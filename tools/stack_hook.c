// The hooks a program built by tools/stack_depth.calx calls as each function starts and ends
// (clang's -finstrument-functions, CAL-1379). They keep the deepest stack any thread of the
// process reached, measured from the first instrumented function on that thread, and the
// functions on it at that moment. At exit they write it to STACK_REPORT_DIR/PID.txt:
//
//     args TEST...
//     exe PROGRAM
//     size BYTES
//     used BYTES depth N
//     OFFSET DEPTH_AT_ENTRY
//     ...
//
// one line per function, outermost first: its address less the program's load address, for
// llvm-symbolizer, and the stack in use as it started, past its own frame, since the call to the
// hook comes after the function's prologue. A function's frame is its line's bytes less the
// line before's. This file is built without the instrumentation, so it never calls itself.
//
// A function a caught panic jumps out of never says it ended, and would count as if it were still
// running (CAL-3158). So each function is kept with its frame's address, and at a new deepest point
// the frame pointers, which tools/stack_cc.calx has each function keep, say which are still there.
// Those still running are all among those kept, since as one ends it takes off the last, which is
// itself or one that has ended after it started.
//
// The hooks run at every call, where a few more steps make the whole suite a third slower. So all
// that's rare is in functions of its own, which leaves the hooks no registers to save.
//
// A signal handler that runs on a stack of its own, as the one that reads another thread's calls
// does, isn't counted: how far that stack is from the thread's says nothing of either's depth.
#define _GNU_SOURCE
#include <dlfcn.h>
#include <pthread.h>
#include <signal.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

#define MAX_DEPTH 16384

typedef struct {
    void* fn;
    void* site;
    // Its frame pointer, lower the deeper it is.
    char* frame;
    size_t used;
} Entry;

typedef struct {
    char* base;
    // The thread's stack, from its lowest address to its highest.
    char* low;
    char* high;
    int depth;
    Entry on[MAX_DEPTH];
} Track;

static __thread Track* track __attribute__((tls_model("initial-exec")));
static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
static volatile size_t best_used;
static int best_depth;
static Entry best_on[MAX_DEPTH];

static int on_signal_stack(void) {
    stack_t now;
    return sigaltstack(NULL, &now) == 0 && (now.ss_flags & SS_ONSTACK) != 0;
}

static void find_stack(Track* t) {
    pthread_attr_t attr;
    void* low = NULL;
    size_t size = 0;
    t->high = t->base;
    if (pthread_getattr_np(pthread_self(), &attr) == 0) {
        if (pthread_attr_getstack(&attr, &low, &size) == 0) {
            t->low = (char*)low;
            t->high = (char*)low + size;
        }
        pthread_attr_destroy(&attr);
    }
}

// The frame of the function that called the one in `frame`, or of the first above it that's among
// those kept up to `at`, where some in between have no hooks. NULL where a library that keeps no
// frame pointer hides it.
static char* caller_of(const Track* t, char* frame, int at) {
    for (;;) {
        // A frame's first word is its caller's.
        char* up = *(char**)frame;
        if (up <= frame || up >= t->high || ((uintptr_t)up & 15) != 0) {
            return NULL;
        }
        // Those started later are deeper.
        while (at >= 0 && t->on[at].frame < up) {
            at--;
        }
        if (at < 0) {
            return NULL;
        }
        if (t->on[at].frame == up) {
            return up;
        }
        frame = up;
    }
}

// Drops the functions that have ended without saying so from the first `count` kept, called by the
// one in `now`, and gives how many are left.
static int drop_ended(Track* t, Entry now, int count) {
    // Those still running move to the end, the deepest first.
    int left = count;
    // Where the ones that share the last one's frame begin: `now` is the only one so far.
    int same = count;
    char* caller = caller_of(t, now.frame, count - 1);
    for (int i = count - 1; i >= 0; i--) {
        Entry e = t->on[i];
        Entry last = left < count ? t->on[left] : now;
        if (e.frame < last.frame || (e.frame > last.frame && e.frame < caller)) {
            continue;
        }
        if (e.frame == last.frame) {
            // Still running where the compiler put the last one inside it. Otherwise it had the
            // same place on the stack before.
            int inside = e.site == last.site && e.used <= last.used;
            if (now.frame == e.frame && now.fn == e.fn) {
                inside = 0;
            }
            for (int k = left; k < same; k++) {
                if (t->on[k].fn == e.fn) {
                    inside = 0;
                }
            }
            if (!inside) {
                continue;
            }
        } else {
            same = left;
            caller = caller_of(t, e.frame, i - 1);
        }
        t->on[--left] = e;
    }
    memmove(t->on, t->on + left, (size_t)(count - left) * sizeof(Entry));
    return count - left;
}

// Keeps the path to the last one started, if it's the deepest yet.
static __attribute__((noinline)) void keep_best(Track* t, char* sp, size_t used) {
    if (sp < t->low || sp >= t->high || on_signal_stack()) {
        return;
    }
    pthread_mutex_lock(&lock);
    if (used > best_used) {
        if (t->depth <= MAX_DEPTH) {
            Entry now = t->on[t->depth - 1];
            int left = drop_ended(t, now, t->depth - 1);
            t->on[left] = now;
            t->depth = left + 1;
        }
        best_used = used;
        best_depth = t->depth < MAX_DEPTH ? t->depth : MAX_DEPTH;
        memcpy(best_on, t->on, (size_t)best_depth * sizeof(Entry));
    }
    pthread_mutex_unlock(&lock);
}

// Starts the thread's first function with the hooks, from where its stack is measured, or one there's
// no room left for: those that have ended make some. One without a place still counts, as it takes
// itself off when it ends.
static __attribute__((noinline)) void start_rare(char* sp, void* fn, void* site, char* frame) {
    Track* t = track;
    if (!t) {
        if (on_signal_stack()) {
            return;
        }
        t = (Track*)calloc(1, sizeof(Track));
        if (!t) {
            return;
        }
        t->base = sp;
        find_stack(t);
        track = t;
    }
    Entry now = {fn, site, frame, sp > t->base ? 0 : (size_t)(t->base - sp)};
    if (t->depth == MAX_DEPTH && sp >= t->low && sp < t->high) {
        t->depth = drop_ended(t, now, MAX_DEPTH);
    }
    int at = t->depth++;
    atomic_signal_fence(memory_order_seq_cst);
    if (at < MAX_DEPTH) {
        t->on[at] = now;
    }
    if (now.used > best_used) {
        keep_best(t, sp, now.used);
    }
}

void __cyg_profile_func_enter(void* fn, void* site) {
    char* sp = (char*)__builtin_frame_address(0);
    // The word at the hook's own frame is the frame of the function that called it.
    char* frame = *(char**)sp;
    Track* t = track;
    if (__builtin_expect(!t || t->depth >= MAX_DEPTH, 0)) {
        start_rare(sp, fn, site, frame);
        return;
    }
    size_t used = sp > t->base ? 0 : (size_t)(t->base - sp);
    // Taken before it's filled in, so a signal in between uses the places after it.
    Entry* now = &t->on[t->depth++];
    atomic_signal_fence(memory_order_seq_cst);
    now->fn = fn;
    now->site = site;
    now->frame = frame;
    now->used = used;
    if (__builtin_expect(used > best_used, 0)) {
        keep_best(t, sp, used);
    }
}

void __cyg_profile_func_exit(void* fn, void* site) {
    (void)fn;
    (void)site;
    Track* t = track;
    if (t && t->depth > 0) {
        t->depth--;
    }
}

__attribute__((destructor)) static void stack_hook_report(void) {
    const char* dir = getenv("STACK_REPORT_DIR");
    if (!dir || !*dir) {
        return;
    }
    char path[4096];
    snprintf(path, sizeof path, "%s/%ld.txt", dir, (long)getpid());
    pthread_mutex_lock(&lock);
    FILE* f = fopen(path, "w");
    if (f) {
        // The tests the process ran: its arguments after the program's name.
        fputs("args", f);
        FILE* cmd = fopen("/proc/self/cmdline", "rb");
        if (cmd) {
            // Each argument ends with a zero byte; the first is the program.
            int c;
            int arg = 0;
            int fresh = 1;
            while ((c = fgetc(cmd)) != EOF) {
                if (c == 0) {
                    arg++;
                    fresh = 1;
                } else if (arg > 0) {
                    if (fresh) {
                        fputc(' ', f);
                        fresh = 0;
                    }
                    fputc(c, f);
                }
            }
            fclose(cmd);
        }
        fputc('\n', f);
        // The program, for llvm-symbolizer to read the functions' names from.
        char exe[4096];
        ssize_t n = readlink("/proc/self/exe", exe, sizeof exe - 1);
        exe[n > 0 ? n : 0] = 0;
        fprintf(f, "exe %s\n", exe);
        // Its size, to know it by where a test ran a copy and has removed it since. The link
        // still leads to the program then.
        struct stat program;
        long long size = stat("/proc/self/exe", &program) == 0 ? (long long)program.st_size : 0;
        fprintf(f, "size %lld\n", size);
        fprintf(f, "used %zu depth %d\n", (size_t)best_used, best_depth);
        for (int i = 0; i < best_depth; i++) {
            Dl_info info;
            uintptr_t at = (uintptr_t)best_on[i].fn;
            if (dladdr(best_on[i].fn, &info) && info.dli_fbase) {
                at -= (uintptr_t)info.dli_fbase;
            }
            fprintf(f, "0x%lx %zu\n", (unsigned long)at, best_on[i].used);
        }
        fclose(f);
    }
    pthread_mutex_unlock(&lock);
}
