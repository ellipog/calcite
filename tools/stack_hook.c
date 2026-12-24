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
// A function a caught panic jumps out of never says it ended. So each function is kept with its
// frame's address, and as the next one starts or ends, those above its caller's frame are dropped:
// they're gone, and would count as if they were still running (CAL-3158). tools/stack_cc.calx has
// each function keep a frame pointer for this.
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

static __thread Track* track;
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
    t->high = (char*)UINTPTR_MAX;
    if (pthread_getattr_np(pthread_self(), &attr) == 0) {
        if (pthread_attr_getstack(&attr, &low, &size) == 0) {
            t->low = (char*)low;
            t->high = (char*)low + size;
        }
        pthread_attr_destroy(&attr);
    }
}

// Drops the functions that have ended without saying so, as `fn` starts in `frame`, called from the
// function whose frame is `caller`.
static __attribute__((noinline)) void drop_ended(Track* t, void* fn, void* site, char* frame, char* caller, size_t used) {
    if (t->depth == 0) {
        return;
    }
    Entry* top = &t->on[t->depth - 1];
    // One the compiler put inside the function above it shares its frame.
    if (top->frame == frame && top->site == site && top->used == used && top->fn != fn) {
        return;
    }
    while (t->depth > 0 && t->on[t->depth - 1].frame <= frame) {
        t->depth--;
    }
    // Its caller isn't among them where it was called from a library built without the hooks.
    int at = t->depth - 1;
    while (at >= 0 && t->on[at].frame < caller) {
        at--;
    }
    if (at >= 0 && t->on[at].frame == caller) {
        t->depth = at + 1;
    }
}

void __cyg_profile_func_enter(void* fn, void* site) {
    char* sp = (char*)__builtin_frame_address(0);
    // The function's own frame, whose first word is its caller's.
    char* frame = *(char**)sp;
    char* caller = *(char**)frame;
    Track* t = track;
    if (__builtin_expect(!t, 0)) {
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
    if (sp < t->low || sp >= t->high) {
        return;
    }
    size_t used = sp > t->base ? 0 : (size_t)(t->base - sp);
    if (__builtin_expect(t->depth == 0 || t->on[t->depth - 1].frame != caller, 0)) {
        drop_ended(t, fn, site, frame, caller, used);
    }
    if (t->depth < MAX_DEPTH) {
        // Taken before it's filled in, so a signal in between uses the places after it.
        Entry* at = &t->on[t->depth++];
        atomic_signal_fence(memory_order_seq_cst);
        *at = (Entry){fn, site, frame, used};
    }
    if (__builtin_expect(used > best_used, 0) && !on_signal_stack()) {
        pthread_mutex_lock(&lock);
        if (used > best_used) {
            best_used = used;
            best_depth = t->depth;
            memcpy(best_on, t->on, (size_t)best_depth * sizeof(Entry));
        }
        pthread_mutex_unlock(&lock);
    }
}

void __cyg_profile_func_exit(void* fn, void* site) {
    (void)site;
    char* sp = (char*)__builtin_frame_address(0);
    char* frame = *(char**)sp;
    Track* t = track;
    if (!t || sp < t->low || sp >= t->high) {
        return;
    }
    while (t->depth > 0) {
        Entry top = t->on[t->depth - 1];
        if (top.frame > frame) {
            return;
        }
        t->depth--;
        if (top.frame == frame && top.fn == fn) {
            return;
        }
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
