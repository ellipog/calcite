// What stands in for a server that sleeps, in as little memory as a process can have (D2663,
// `server.doze`). The supervisor's own is some 11 MB, most of it the program's pages and what the
// loader wrote into them as it started, which a process can't give back and go on using. So the
// supervisor puts itself in its own place with `execveat`, and before this new start of it does
// anything, it unmaps all it has but this file's loop, its stack and two pages, and waits there.
// It's the same process throughout, with its ID, its standard streams and the server's port. When
// somebody joins, or anything else wakes it, it puts the whole program in its place again, which
// takes the port and the connections over and starts the server.
//
// What runs once the rest is unmapped is in a section of its own, `calcite_doze`, and may use
// nothing outside it: no library, not even `memcpy`, which a compiler calls on its own, no constant
// and no table of jumps. So it's compiled as it's written (`optnone`), sets no structure in one go,
// and makes its own system calls.
//
// Linux only, on x86-64 and arm64, and built by Clang, which Calx brings: another compiler may not
// heed `optnone`. Elsewhere the supervisor waits as it is.
#if defined(__linux__)
#define _GNU_SOURCE
#endif
#include <stdint.h>

#if defined(__linux__) && defined(__clang__) && (defined(__x86_64__) || defined(__aarch64__))
#include <errno.h>
#include <fcntl.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/epoll.h>
#include <sys/ioctl.h>
#include <sys/mman.h>
#include <sys/prctl.h>
#include <sys/signalfd.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/syscall.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

#if defined(__x86_64__) && defined(__LP64__) && defined(__GLIBC__) && __has_include(<sys/rseq.h>)
#include <asm/prctl.h>
#include <linux/futex.h>
#include <sys/auxv.h>
#include <sys/rseq.h>
#if defined(ARCH_SHSTK_STATUS) && defined(F_SEAL_FUTURE_WRITE) && defined(SYS_rseq)
#define CAN_PARK
// The ordinary listener still works with a loader from before glibc 2.35.
#pragma weak __rseq_offset
#pragma weak __rseq_size
#endif
#endif

// `no_instrument_function`, as a build with hooks in each function, such as tools/stack_depth.calx makes,
// would call them where they're unmapped.
#define DOZE __attribute__((section("calcite_doze"), noinline, optnone, no_stack_protector, no_instrument_function)) static

extern char **environ;

enum {
    // The connections it has at once. One more takes the place of the oldest.
    MOST = 48,
    // As long as a connection that hasn't come to play may take, as the gate's `STRAY_MS`.
    STRAY_MS = 30000,
    // The most it looks at of what a client sent: more than the longest handshake there is.
    LOOK = 4096,
    PARK_PAGE = 4096,
    MAGIC = 0x455a4f44,
};

// Why it woke, as `server.doze` reads it: a signal by its number, or one of these.
enum { WOKE_LOST = 0, WOKE_JOIN = 100, WOKE_INPUT = 101 };

// Where a connection is: nothing of it taken yet, so all it sent is still there to read, or it
// asked for the server list, or it's being sent the status.
enum { NEW = 0, LIST = 1, SENDING = 2 };

// What a client's bytes begin with.
enum { MORE = 0, BAD, JOIN, ASKS_LIST, REQUEST, PING, OTHER };

typedef struct Client {
    int32_t fd;
    uint32_t stage;
    uint32_t since;
    uint32_t sent;
} Client;

// What passes from one start of the program to the next, at the front of the file `state`. The
// status, a whole packet, is after it, then what the supervisor keeps.
typedef struct Passed {
    uint32_t magic;
    int32_t why;
    int32_t listener;
    uint32_t clients;
    uint64_t status_len, kept_len;
    char name[16];
    Client client[MOST];
} Passed;

typedef struct Doze {
    Passed passed;
    int32_t poll, signals, input, exe, state, maps;
    // The letter in the environment that says which start of the program this is.
    char *letter;
    char **argv, **envp;
    uintptr_t code, code_end, page;
    int64_t status_at;
    // Room for a call that wants a place to write, or to read from.
    union {
        struct epoll_event event;
        struct timespec time;
        struct signalfd_siginfo signal;
        uint64_t action[8];
        int64_t at;
        int32_t n;
        uint8_t pong[16];
    } u;
    uint8_t *look;
#ifdef CAN_PARK
    // Only the packed listener can discard its stack. All its persistent data,
    // including the argument strings, then lives in the shared handoff page.
    Passed *shared;
    uintptr_t low, high, top, vdso, rseq;
    unsigned int rseq_size;
#endif
} Doze;

DOZE long call(long n, long a, long b, long c, long d, long e, long f) {
#if defined(__x86_64__)
    long out;
    register long r10 __asm__("r10") = d;
    register long r8 __asm__("r8") = e;
    register long r9 __asm__("r9") = f;
    __asm__ volatile("syscall" : "=a"(out) : "a"(n), "D"(a), "S"(b), "d"(c), "r"(r10), "r"(r8), "r"(r9) : "rcx", "r11", "memory");
    return out;
#else
    register long x8 __asm__("x8") = n;
    register long x0 __asm__("x0") = a;
    register long x1 __asm__("x1") = b;
    register long x2 __asm__("x2") = c;
    register long x3 __asm__("x3") = d;
    register long x4 __asm__("x4") = e;
    register long x5 __asm__("x5") = f;
    __asm__ volatile("svc 0" : "+r"(x0) : "r"(x8), "r"(x1), "r"(x2), "r"(x3), "r"(x4), "r"(x5) : "memory");
    return x0;
#endif
}

// In ms, which begins again after 49 days, so only how long it is between two of them says something.
DOZE uint32_t now_ms(Doze *d) {
    call(SYS_clock_gettime, CLOCK_MONOTONIC, (long)&d->u.time, 0, 0, 0, 0);
    return (uint32_t)((uint64_t)d->u.time.tv_sec * 1000 + (uint64_t)d->u.time.tv_nsec / 1000000);
}

DOZE void rest_ms(Doze *d, long ms) {
    d->u.time.tv_sec = ms / 1000;
    d->u.time.tv_nsec = ms % 1000 * 1000000;
    call(SYS_nanosleep, (long)&d->u.time, 0, 0, 0, 0, 0);
}

// Unmaps `from` to `to`, but for the pages from `keep` to `keep_end`.
DOZE void unmap(uintptr_t from, uintptr_t to, uintptr_t keep, uintptr_t keep_end) {
    if (keep >= to || keep_end <= from) {
        call(SYS_munmap, (long)from, (long)(to - from), 0, 0, 0, 0);
        return;
    }
    if (keep > from) call(SYS_munmap, (long)from, (long)(keep - from), 0, 0, 0, 0);
    if (keep_end < to) call(SYS_munmap, (long)keep_end, (long)(to - keep_end), 0, 0, 0, 0);
}

#ifdef CAN_PARK
// Only the single-threaded sleep image gets here. After the last call into
// libc, detach the kernel's references before giving up the thread mapping.
DOZE int release_thread(Doze *d) {
    struct robust_list_head *head;
    size_t size;
    if (call(SYS_get_robust_list, 0, (long)&head, (long)&size, 0, 0, 0) != 0) return 0;
    if (size != sizeof *head || !head || head->list.next != &head->list || head->list_op_pending) return 0;
    if (call(SYS_rseq, (long)d->rseq, d->rseq_size, RSEQ_FLAG_UNREGISTER, RSEQ_SIG, 0, 0) != 0) return 0;
    if (call(SYS_set_robust_list, 0, size, 0, 0, 0, 0) != 0) return 0;
    return call(SYS_set_tid_address, 0, 0, 0, 0, 0, 0) > 0;
}
#endif

// Gives back all the memory the process has but the loop's code, `d`, the stack, and what's at the
// thread pointer, where the system itself still writes (restartable sequences). It goes by the
// system's own list of what's mapped, a line each: `FROM-TO`, both in hex, then the rest, where a
// name that starts with `[v` is the system's own.
DOZE void shed(Doze *d) {
    uintptr_t thread, page = d->page;
    uintptr_t stack = (uintptr_t)__builtin_frame_address(0);
#if defined(__x86_64__)
    __asm__("movq %%fs:0, %0" : "=r"(thread));
#ifdef CAN_PARK
    if (d->shared && release_thread(d)) thread = 0;
#endif
#else
    __asm__("mrs %0, tpidr_el0" : "=r"(thread));
#endif
    uintptr_t from = 0, to = 0;
    int part = 0, own = 0;
    char last = 0;
    for (;;) {
        long n = call(SYS_read, d->maps, (long)d->look, LOOK, 0, 0, 0);
        if (n == -EINTR) continue;
        if (n <= 0) break;
        for (long i = 0; i < n; i++) {
            char c = (char)d->look[i];
            if (c == '\n') {
#ifdef CAN_PARK
                // The loop needs neither the vDSO nor the preceding vvar pages.
                // Still protect our text if a pathname happens to contain "[v".
                if (d->shared && from <= d->vdso) own = 0;
#endif
                if (stack >= from && stack < to) {
#ifdef CAN_PARK
                    if (d->shared && d->top > stack && d->top < to) {
                        d->low = from;
                        d->high = to;
                    }
#endif
                    // What it used of the stack as it started is given back, and grows no more.
                    uintptr_t low = (stack - 4 * page) & ~(page - 1);
                    if (low > from) call(SYS_madvise, (long)from, (long)(low - from), MADV_DONTNEED, 0, 0, 0);
                } else if (!own && !(thread >= from && thread < to) && !((uintptr_t)d >= from && (uintptr_t)d < to)) {
                    unmap(from, to, d->code, d->code_end);
                }
                from = to = 0;
                part = own = 0;
            } else if (part == 0 && c == '-') {
                part = 1;
            } else if (part == 1 && c == ' ') {
                part = 2;
            } else if (part < 2) {
                uintptr_t digit = c >= 'a' ? (uintptr_t)(c - 'a' + 10) : (uintptr_t)(c - '0');
                if (part == 0) from = from << 4 | digit;
                else to = to << 4 | digit;
            } else if (c == 'v' && last == '[') {
                own = 1;
            }
            last = c;
        }
    }
    call(SYS_close, d->maps, 0, 0, 0, 0, 0);
    d->maps = -1;
}

// The VarInt at `*at` of the `n` bytes at `p`: 1 and past it, 0 where it isn't all there, or -1 where
// it's longer than 5 bytes, which is no VarInt.
DOZE int varint(const uint8_t *p, uint32_t n, uint32_t *at, int32_t *out) {
    uint32_t v = 0;
    for (uint32_t k = 0; k < 5; k++) {
        if (*at >= n) return 0;
        uint8_t b = p[*at];
        *at += 1;
        v |= (uint32_t)(b & 0x7F) << (7 * k);
        if (b < 0x80) {
            *out = (int32_t)v;
            return 1;
        }
    }
    return -1;
}

// What the `n` bytes a client sent begin with, and in `*used` how many of them that is, as the gate
// reads them (`proxy.Inbound`): a frame, its length in up to 3 bytes. The first says what it came
// for, and those after it, from one that came for the server list, are what it asks.
DOZE int what(const uint8_t *p, uint32_t n, int list, uint32_t *used) {
    uint32_t at = 0;
    int32_t length = 0, id = 0, v = 0;
    *used = 0;
    if (n == 0) return MORE;
    // The server list's ping from before 1.7, which isn't framed and gets no answer.
    if (!list && p[0] == 0xFE && (n == 1 || (p[1] == 1 && (n == 2 || p[2] == 0xFA)))) return BAD;
    for (uint32_t k = 0;; k++) {
        if (k == 3) return BAD;
        if (at >= n) return MORE;
        uint8_t b = p[at];
        at += 1;
        length |= (int32_t)(b & 0x7F) << (7 * k);
        if (b < 0x80) break;
    }
    if (length == 0 || length > LOOK - 3) return BAD;
    if (n - at < (uint32_t)length) return MORE;
    uint32_t end = at + (uint32_t)length;
    *used = end;
    if (varint(p, end, &at, &id) != 1) return BAD;
    if (list) return id == 0 ? REQUEST : id == 1 ? PING : OTHER;
    // The handshake: its version, the address it was told, a port, and what it came for.
    if (id != 0 || varint(p, end, &at, &v) != 1 || varint(p, end, &at, &v) != 1) return BAD;
    if (v < 0 || v > 1024 * 3 || (uint32_t)v + 2 > end - at) return BAD;
    at += (uint32_t)v + 2;
    if (varint(p, end, &at, &v) != 1) return BAD;
    return v == 1 ? ASKS_LIST : v == 2 || v == 3 ? JOIN : BAD;
}

DOZE void drop(Doze *d, Client *c) {
    call(SYS_close, c->fd, 0, 0, 0, 0, 0);
    c->fd = -1;
    d->passed.clients -= 1;
}

// Sends what's left of the status. False where the client's gone.
DOZE int send_status(Doze *d, Client *c, uint32_t at) {
    uint32_t len = (uint32_t)d->passed.status_len;
    while (c->sent < len) {
        d->u.at = d->status_at + c->sent;
        long n = call(SYS_sendfile, c->fd, d->state, (long)&d->u.at, len - c->sent, 0, 0);
        if (n == -EINTR) continue;
        if (n == -EAGAIN) {
            // It reads slowly: the rest once there's room.
            d->u.event.events = EPOLLIN | EPOLLOUT | EPOLLET;
            d->u.event.data.u64 = at;
            return call(SYS_epoll_ctl, d->poll, EPOLL_CTL_MOD, c->fd, (long)&d->u.event, 0, 0) == 0;
        }
        if (n <= 0) return 0;
        c->sent += (uint32_t)n;
    }
    c->stage = LIST;
    return 1;
}

// Reads what the client at `at` sent, and answers it. Nothing is taken from its connection before
// it's known to have come for the server list, so one that came to play is passed on as it came.
// True where one did.
DOZE int serve(Doze *d, uint32_t at) {
    Client *c = &d->passed.client[at];
    for (;;) {
        if (c->stage == SENDING) {
            if (!send_status(d, c, at)) break;
            if (c->stage == SENDING) return 0;
        }
        long n = call(SYS_recvfrom, c->fd, (long)d->look, LOOK, MSG_PEEK | MSG_DONTWAIT, 0, 0);
        if (n == -EINTR) continue;
        if (n == -EAGAIN) return 0;
        if (n <= 0) break;
        uint32_t took = 0;
        int got = MORE, over = 0;
        while (!over) {
            uint32_t used = 0;
            got = what(d->look + took, (uint32_t)n - took, c->stage == LIST, &used);
            if (got == JOIN) return 1;
            if (got == PING) {
                // The time it sent, sent back, at the end of the frame.
                d->u.pong[0] = 9;
                d->u.pong[1] = 1;
                for (uint32_t k = 0; k < 8; k++) d->u.pong[2 + k] = used >= 10 ? d->look[took + used - 8 + k] : 0;
            }
            if (got == ASKS_LIST) c->stage = LIST;
            took += used;
            over = got != ASKS_LIST && got != OTHER;
        }
        // Left unread, it would make closing the connection reset it, and lose what was sent on it.
        if (got == BAD) took = (uint32_t)n;
        if (took > 0) call(SYS_recvfrom, c->fd, (long)d->look, took, MSG_TRUNC | MSG_DONTWAIT, 0, 0);
        if (got == BAD) break;
        if (got == PING) {
            call(SYS_sendto, c->fd, (long)d->u.pong, 10, MSG_NOSIGNAL | MSG_DONTWAIT, 0, 0);
            break;
        }
        if (got == REQUEST) {
            // Answered once, as the server answers it: one that asks again is closed.
            if (d->passed.status_len == 0 || c->sent > 0) break;
            c->stage = SENDING;
            continue;
        }
        // All that came is looked at, and what comes next is heard of.
        if (n < LOOK) return 0;
        if (took == 0) break;
    }
    drop(d, c);
    return 0;
}

// Takes the next connection. False where there can't be another, as the port is lost.
DOZE int take(Doze *d, uint32_t *at) {
    *at = MOST;
    long fd = call(SYS_accept4, d->passed.listener, 0, 0, SOCK_NONBLOCK | SOCK_CLOEXEC, 0, 0);
    if (fd < 0) {
        if (fd == -EBADF || fd == -EINVAL || fd == -ENOTSOCK || fd == -EOPNOTSUPP) return 0;
        // Out of files or memory, for now.
        if (fd == -EMFILE || fd == -ENFILE || fd == -ENOBUFS || fd == -ENOMEM) rest_ms(d, 100);
        return 1;
    }
    uint32_t slot = MOST, oldest = 0, now = now_ms(d);
    for (uint32_t i = 0; i < MOST; i++) {
        if (d->passed.client[i].fd < 0) {
            slot = i;
            break;
        }
        if (now - d->passed.client[i].since > now - d->passed.client[oldest].since) oldest = i;
    }
    if (slot == MOST) {
        slot = oldest;
        drop(d, &d->passed.client[slot]);
    }
    Client *c = &d->passed.client[slot];
    c->fd = (int32_t)fd;
    c->stage = NEW;
    c->sent = 0;
    c->since = now;
    d->passed.clients += 1;
    d->u.n = 1;
    call(SYS_setsockopt, fd, IPPROTO_TCP, TCP_NODELAY, (long)&d->u.n, 4, 0);
    d->u.event.events = EPOLLIN | EPOLLET;
    d->u.event.data.u64 = slot;
    if (call(SYS_epoll_ctl, d->poll, EPOLL_CTL_ADD, fd, (long)&d->u.event, 0, 0) != 0) {
        drop(d, c);
        return 1;
    }
    *at = slot;
    return 1;
}

// Waits till there's a reason to wake, and gives it. With no connection it waits for as long as it
// takes, and nothing runs. `u.event`'s number is a connection's, or one of these.
enum { OF_LISTENER = MOST, OF_SIGNALS, OF_INPUT };

#ifdef CAN_PARK
// Enter with no clients. The kernel writes the event into the handoff page
// when the wait ends. Keep just this page of text resident in the meantime.
// Each wake starts a fresh call chain below the old argument strings.
DOZE __attribute__((noreturn, aligned(PARK_PAGE))) void park(Doze *d) {
    uintptr_t here = (uintptr_t)park;
    for (int i = 0; i < 2; i++) {
        uintptr_t start = i ? here + PARK_PAGE : d->code;
        uintptr_t end = i ? d->code_end : here;
        if (start >= end) continue;
        // Calling the regular stub here would fault its page back in.
        long nr = SYS_madvise;
        __asm__ volatile("syscall" : "+a"(nr) : "D"(start), "S"(end - start), "d"(MADV_DONTNEED) : "rcx", "r11", "memory");
    }
    // No stack access from MADV_DONTNEED until the new call. The syscall
    // instruction clobbers rcx and r11. All other live inputs stay in registers.
    __asm__ volatile(
        "mov %[top], %%rsp\n\t"
        "syscall\n\t"
        "mov %[file], %%rdi\n\t"
        "mov %[size], %%esi\n\t"
        "mov %[advise], %%eax\n\t"
        "syscall\n\t"
        "mov %[poll], %%rdi\n\t"
        "mov %[event], %%rsi\n\t"
        "mov $1, %%edx\n\t"
        "mov $-1, %%r10d\n\t"
        "xor %%r8d, %%r8d\n\t"
        "mov $8, %%r9d\n\t"
        "mov %[wait], %%eax\n\t"
        "syscall\n\t"
        "mov %[state], %%rdi\n\t"
        "mov %%rax, %%rsi\n\t"
        "call doze\n\t"
        "ud2"
        :
        : "a"((long)SYS_madvise), "D"(d->low), "S"(d->high - d->low), "d"((long)MADV_DONTNEED),
          [top] "r"(d->top), [file] "r"(d->shared), [poll] "r"((long)d->poll),
          [event] "r"(&d->u.event), [state] "r"(d),
          [size] "i"(PARK_PAGE), [advise] "i"(SYS_madvise), [wait] "i"(SYS_epoll_pwait)
        : "rcx", "r8", "r9", "r10", "r11", "memory");
    __builtin_unreachable();
}
#endif

DOZE int wait_for_it(Doze *d, long n) {
    if (n != 0) goto received;
    for (;;) {
        long most = -1;
        if (d->passed.clients > 0) {
            uint32_t now = now_ms(d);
            for (uint32_t i = 0; i < MOST; i++) {
                Client *c = &d->passed.client[i];
                if (c->fd < 0) continue;
                uint32_t had = now - c->since;
                if (had >= STRAY_MS) {
                    drop(d, c);
                    continue;
                }
                long left = (long)(STRAY_MS - had);
                if (most < 0 || left < most) most = left;
            }
        }
#ifdef CAN_PARK
        if (most < 0 && d->low) park(d);
#endif
        n = call(SYS_epoll_pwait, d->poll, (long)&d->u.event, 1, most, 0, 8);
received:
        if (n == 0 || n == -EINTR) continue;
        if (n < 0) return WOKE_LOST;
        uint32_t of = (uint32_t)d->u.event.data.u64;
        if (of == OF_LISTENER) {
            if (!take(d, &of)) return WOKE_LOST;
            // What it sent has often come with it.
            if (of < MOST && serve(d, of)) return WOKE_JOIN;
        } else if (of == OF_SIGNALS) {
            n = call(SYS_read, d->signals, (long)&d->u.signal, sizeof d->u.signal, 0, 0, 0);
            if (n != (long)sizeof d->u.signal) continue;
            int s = (int)d->u.signal.ssi_signo;
            if (s == SIGCHLD) {
                while (call(SYS_wait4, -1, 0, WNOHANG, 0, 0, 0) > 0) {}
            } else if (s != SIGUSR1) {
                return s;
            }
        } else if (of == OF_INPUT) {
            // Told once for each time something's typed, and left for the server to read.
            d->u.n = 0;
            if (call(SYS_ioctl, d->input, FIONREAD, (long)&d->u.n, 0, 0, 0) == 0 && d->u.n > 0) return WOKE_INPUT;
        } else if (of < MOST && d->passed.client[of].fd >= 0) {
            if (serve(d, of)) return WOKE_JOIN;
        }
    }
}

// Puts the whole program in this process's place, with the port, and the connections it has.
DOZE void wake(Doze *d, int why) {
    d->passed.why = why;
    for (uint32_t i = 0; i < MOST; i++) {
        Client *c = &d->passed.client[i];
        // One that has part of the status can't be told the rest.
        if (c->fd >= 0 && c->stage == SENDING) drop(d, c);
        if (c->fd >= 0) call(SYS_fcntl, c->fd, F_SETFD, 0, 0, 0, 0);
    }
#ifdef CAN_PARK
    if (d->shared) {
        // Sealing prevents write(2). This mapping predates the seal.
        for (size_t i = 0; i < sizeof(Passed); i++)
            ((uint8_t *)d->shared)[i] = ((uint8_t *)&d->passed)[i];
    } else
#endif
        call(SYS_pwrite64, d->state, (long)&d->passed, sizeof d->passed, 0, 0, 0);
    *d->letter = 'w';
    // Another program would start with it ignored, as this one's runtime has it.
    for (uint32_t i = 0; i < 8; i++) d->u.action[i] = 0;
    call(SYS_rt_sigaction, SIGPIPE, (long)d->u.action, 0, 8, 0, 0);
    // What it's put in place of can't be gone back to, so where there's no memory for it just now it
    // tries for a while.
    d->look[0] = 0;
    for (uint32_t i = 0; i < 200; i++) {
        call(SYS_execveat, d->exe, (long)d->look, (long)d->argv, (long)d->envp, AT_EMPTY_PATH, 0);
        rest_ms(d, 100);
    }
    for (;;) call(SYS_exit_group, 1, 0, 0, 0, 0, 0);
}

// park enters here again with the result of epoll_pwait and a fresh stack.
// The packet scratch space never has to survive a wait without clients.
DOZE __attribute__((used, noreturn)) void doze(Doze *d, long n) {
    uint8_t look[LOOK];
    d->look = look;
    if (d->maps >= 0) shed(d);
    wake(d, wait_for_it(d, n));
    __builtin_unreachable();
}

// The section's ends, which the linker gives.
extern const char __start_calcite_doze[] __attribute__((visibility("hidden")));
extern const char __stop_calcite_doze[] __attribute__((visibility("hidden")));

static const char STAGE[] = "CALCITE_DOZE";

// What the program was started with, which the system leaves at the top of the stack.
static char **first_argv;

__attribute__((constructor)) static void keep_argv(int argc, char **argv) {
    (void)argc;
    first_argv = argv;
}

// This process's program, opened by itself, so it's this very build even where another has taken its
// place on disk since.
static int open_own(void) { return open("/proc/self/exe", O_PATH | O_CLOEXEC); }

static void quiet_signals(sigset_t *set) {
    static const int each[] = {SIGTERM, SIGINT, SIGHUP, SIGUSR1, SIGUSR2, SIGCHLD};
    sigemptyset(set);
    for (unsigned i = 0; i < sizeof each / sizeof *each; i++) {
        // One the program was started ignoring, as nohup has it, stays ignored.
        struct sigaction a;
        if (sigaction(each[i], NULL, &a) == 0 && !(a.sa_flags & SA_SIGINFO) && a.sa_handler == SIG_IGN) continue;
        sigaddset(set, each[i]);
    }
}

static int whole_write(int fd, const uint8_t *p, uint64_t n) {
    while (n > 0) {
        ssize_t k = write(fd, p, n);
        if (k < 0 && errno == EINTR) continue;
        if (k <= 0) return 0;
        p += k;
        n -= (uint64_t)k;
    }
    return 1;
}

// A place for a `Doze`, with no connections yet.
static Doze *doze_new(void) {
    Doze *d = mmap(NULL, sizeof *d, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (d == MAP_FAILED) return NULL;
    for (int i = 0; i < MOST; i++) d->passed.client[i].fd = -1;
    d->poll = d->signals = d->input = d->exe = d->state = d->maps = -1;
    return d;
}

// Has it wait for what comes on the listener, `signals` and `input`, where there are those. An input
// that can't be waited on, as /dev/null or a file, has nothing more to say.
static int doze_watch(Doze *d) {
    d->poll = epoll_create1(EPOLL_CLOEXEC);
    if (d->poll < 0) return 0;
    struct epoll_event e = {.events = EPOLLIN, .data.u64 = OF_LISTENER};
    if (epoll_ctl(d->poll, EPOLL_CTL_ADD, d->passed.listener, &e) != 0) return 0;
    e.data.u64 = OF_SIGNALS;
    if (d->signals >= 0 && epoll_ctl(d->poll, EPOLL_CTL_ADD, d->signals, &e) != 0) return 0;
    e.events = EPOLLIN | EPOLLET;
    e.data.u64 = OF_INPUT;
    if (d->input >= 0) epoll_ctl(d->poll, EPOLL_CTL_ADD, d->input, &e);
    return 1;
}

int32_t calcite_doze_can(void) { return first_argv != NULL; }

// Holds back the signals the supervisor hears, so that what comes from now on is there for whoever
// has this process next, and lets them through again.
void calcite_doze_hold(int32_t on) {
    sigset_t set;
    quiet_signals(&set);
    sigprocmask(on ? SIG_BLOCK : SIG_UNBLOCK, &set, NULL);
}

#ifdef CAN_PARK
static int one_page(void) {
    const char *one = getenv("CALCITE_ONE_PAGE");
    return one && strcmp(one, "1") == 0;
}
#endif

// Puts this program in its own place, to wait for the server to be wanted on the listening socket
// `listener`, answering the server list with the packet `status`, none where it's empty, and to have
// `kept` once it wakes. It returns only if it can't, and nothing's changed then.
void calcite_doze_enter(int64_t listener, const uint8_t *status, uint64_t status_len, const uint8_t *kept, uint64_t kept_len) {
    unsigned flags = MFD_CLOEXEC;
#ifdef CAN_PARK
    if (one_page()) flags |= MFD_ALLOW_SEALING;
#endif
    // 8 is MFD_NOEXEC_SEAL, which a kernel from before 6.3 doesn't know.
    int state = (int)syscall(SYS_memfd_create, "calcite-doze", flags | 8);
    if (state < 0) state = (int)syscall(SYS_memfd_create, "calcite-doze", flags);
    int exe = open_own();
    int port = (int)listener;
    char **envp = NULL;
    Passed p;
    memset(&p, 0, sizeof p);
    if (state < 0 || exe < 0) goto done;
    p.magic = MAGIC;
    p.listener = port;
    p.status_len = status_len;
    p.kept_len = kept_len;
    prctl(PR_GET_NAME, p.name);
    if (!whole_write(state, (const uint8_t *)&p, sizeof p) || !whole_write(state, status, status_len) || !whole_write(state, kept, kept_len)) goto done;
    size_t n = 0;
    while (environ[n]) n++;
    envp = malloc((n + 2) * sizeof *envp);
    if (!envp) goto done;
    char stage[40];
    snprintf(stage, sizeof stage, "%s=d%d", STAGE, state);
    for (size_t i = 0; i < n; i++) envp[i] = environ[i];
    envp[n] = stage;
    envp[n + 1] = NULL;
    fflush(NULL);
    if (fcntl(state, F_SETFD, 0) == 0 && fcntl(port, F_SETFD, 0) == 0) {
        syscall(SYS_execveat, exe, "", first_argv, envp, AT_EMPTY_PATH);
        fcntl(port, F_SETFD, FD_CLOEXEC);
    }
done:
    free(envp);
    if (exe >= 0) close(exe);
    if (state >= 0) close(state);
}

// The file passed from the start of the program before this one, where the environment says it's in
// `stage`, or -1.
static int passed_from(char stage, Passed *p, char **letter) {
    char *said = getenv(STAGE);
    if (!said || said[0] != stage) return -1;
    char *end;
    long fd = strtol(said + 1, &end, 10);
    if (end == said + 1 || *end || fd < 3 || fd > 0x7FFFFFFF) return -1;
    if (pread((int)fd, p, sizeof *p, 0) != (ssize_t)sizeof *p || p->magic != MAGIC) return -1;
    if (letter) *letter = said;
    return (int)fd;
}

// Where it can't wait, and has all its memory still: this start of the program goes on as the one after.
static void go_on(Doze *d) {
    d->passed.why = WOKE_LOST;
    if (pwrite(d->state, &d->passed, sizeof d->passed, 0) == (ssize_t)sizeof d->passed) *d->letter = 'w';
    if (d->exe >= 0) close(d->exe);
    if (d->signals >= 0) close(d->signals);
    if (d->poll >= 0) close(d->poll);
    munmap(d, sizeof *d);
}

#ifdef CAN_PARK
// Use only the unused tail of the existing handoff page. Leave the file's
// status and saved data in place, followed by Doze, the two vectors and their
// strings. If any of it doesn't fit, keep the ordinary listener.
static Doze *pack(Doze *d) {
    if (!one_page() || d->page != PARK_PAGE || !d->argv || !d->envp) return d;
    if (!&__rseq_offset || !&__rseq_size || !__rseq_size) return d;
    // Discarding frames would leave unmatched calls on a hardware shadow stack.
    unsigned long features = 0;
    if (syscall(SYS_arch_prctl, ARCH_SHSTK_STATUS, &features) == 0) {
        if (features & ARCH_SHSTK_SHSTK) return d;
    } else if (errno != EINVAL) return d;
    int fd = d->state;
    struct stat saved;
    if (fstat(fd, &saved) != 0 || saved.st_nlink || saved.st_size < (off_t)sizeof(Passed) || saved.st_size > PARK_PAGE) return d;
    size_t offset = __builtin_align_up((size_t)saved.st_size, _Alignof(Doze));
    size_t used = offset + sizeof(Doze) + 2 * sizeof(char *);
    if (used > PARK_PAGE) return d;
    char **vectors[] = {d->argv, d->envp};
    char **stage = NULL;
    size_t count = 2;
    for (int i = 0; i < 2; i++) {
        for (char **s = vectors[i]; *s; s++) {
            size_t len = strlen(*s) + 1;
            if (i == 1 && len > sizeof STAGE && *s + sizeof STAGE == d->letter) stage = s;
            used += sizeof(char *) + len;
            if (used > PARK_PAGE) return d;
            count++;
        }
    }
    if (!stage || fcntl(fd, F_GET_SEALS) < 0 || fchmod(fd, 0600) != 0 || ftruncate(fd, PARK_PAGE) != 0) return d;
    // A hint at the far end of the stack's 2 MiB window lets both share a
    // leaf page table. Leave address selection and guard checks to Linux.
    const uintptr_t span = 2 * 1024 * 1024;
    uintptr_t top = (uintptr_t)d->argv;
    uintptr_t hint = top & ~(span - 1);
    if (top - hint < span * 3 / 4) hint += span - PARK_PAGE;
    uint8_t *page = mmap((void *)hint, PARK_PAGE, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);
    if (page == MAP_FAILED) return d;
    if (fcntl(fd, F_ADD_SEALS, F_SEAL_GROW | F_SEAL_SHRINK | F_SEAL_FUTURE_WRITE | F_SEAL_SEAL) != 0) {
        munmap(page, PARK_PAGE);
        return d;
    }
    // From here on only the shared mapping can return the clients to the
    // supervisor. No pointers into the original stack may survive a wait.
    Doze *copy = (Doze *)(page + offset);
    *copy = *d;
    copy->shared = (Passed *)page;
    copy->top = top & ~(uintptr_t)15;
    char **out = (char **)(copy + 1);
    char *text = (char *)(out + count);
    for (int i = 0; i < 2; i++) {
        if (i == 0) copy->argv = out;
        else copy->envp = out;
        for (char **s = vectors[i]; *s; s++) {
            size_t len = strlen(*s) + 1;
            if (s == stage) copy->letter = text + sizeof STAGE;
            *out++ = text;
            memcpy(text, *s, len);
            text += len;
        }
        *out++ = NULL;
    }
    copy->vdso = getauxval(AT_SYSINFO_EHDR);
    copy->rseq = (uintptr_t)__builtin_thread_pointer() + __rseq_offset;
    copy->rseq_size = __rseq_size;
    // glibc may report only the used prefix of the 32-byte registration.
    if (copy->rseq_size < 32) copy->rseq_size = 32;
    return copy;
}
#endif

// Where this start of the program is the one that waits, waits, and returns only if it can't.
void calcite_doze_stage(void) {
    Doze *d = doze_new();
    if (!d) return;
    d->state = passed_from('d', &d->passed, &d->letter);
    if (d->state < 0) {
        munmap(d, sizeof *d);
        return;
    }
    for (int i = 0; i < MOST; i++) d->passed.client[i].fd = -1;
    d->passed.clients = 0;
    prctl(PR_SET_NAME, d->passed.name);
    d->argv = first_argv;
    d->envp = environ;
    d->status_at = (int64_t)sizeof d->passed;
    d->input = 0;
    d->exe = open_own();
    fcntl(d->passed.listener, F_SETFL, fcntl(d->passed.listener, F_GETFL) | O_NONBLOCK);
    sigset_t set;
    quiet_signals(&set);
    sigprocmask(SIG_BLOCK, &set, NULL);
    d->signals = signalfd(-1, &set, SFD_NONBLOCK | SFD_CLOEXEC);
    if (d->exe < 0 || d->signals < 0 || !doze_watch(d)) {
        go_on(d);
        return;
    }
    // The runtime's handlers go with the rest of the program, so none may be called from here on.
    signal(SIGPIPE, SIG_IGN);
    for (int s = 1; s < NSIG; s++) {
        struct sigaction a;
        if (s == SIGKILL || s == SIGSTOP || sigaction(s, NULL, &a) != 0) continue;
        if (!(a.sa_flags & SA_SIGINFO) && (a.sa_handler == SIG_IGN || a.sa_handler == SIG_DFL)) continue;
        a.sa_handler = SIG_DFL;
        a.sa_flags = 0;
        sigaction(s, &a, NULL);
    }
    stack_t none = {.ss_flags = SS_DISABLE};
    sigaltstack(&none, NULL);
    // Those that ended while the program was being put in place, which nothing says again.
    while (waitpid(-1, NULL, WNOHANG) > 0) {}
    long page = sysconf(_SC_PAGESIZE);
    d->page = (uintptr_t)page;
    d->code = (uintptr_t)__start_calcite_doze & ~((uintptr_t)page - 1);
    d->code_end = ((uintptr_t)__stop_calcite_doze + (uintptr_t)page - 1) & ~((uintptr_t)page - 1);
    // Another thread would lose its memory too. None has been started, or it keeps all it has.
    struct stat tasks;
    if (stat("/proc/self/task", &tasks) == 0 && tasks.st_nlink == 3) d->maps = open("/proc/self/maps", O_RDONLY | O_CLOEXEC);
#ifdef CAN_PARK
    if (d->maps >= 0) d = pack(d);
#endif
    doze(d, 0);
}

// Where this start of the program is the one after it waited: why it woke, the listening socket, and
// the connections it had, `room` at most: each socket's number, and 0, or 1 where it came for the
// server list, or 2 where it's been answered it. How long the status and what was kept are, for `calcite_doze_kept`. 0 where it isn't.
static int woken_state = -1;
static Passed woken;

int32_t calcite_doze_woken(int32_t *why, int64_t *listener, int64_t *sockets, uint8_t *listing, uint32_t room, uint32_t *clients, uint64_t *status_len, uint64_t *kept_len) {
    woken_state = passed_from('w', &woken, NULL);
    unsetenv(STAGE);
    if (woken_state < 0) return 0;
    fcntl(woken_state, F_SETFD, FD_CLOEXEC);
    // The rest are let through once the program handles them, which this one never is.
    sigset_t ended;
    sigemptyset(&ended);
    sigaddset(&ended, SIGCHLD);
    sigprocmask(SIG_UNBLOCK, &ended, NULL);
    prctl(PR_SET_NAME, woken.name);
    *why = woken.why;
    *listener = woken.listener;
    *clients = 0;
    for (int i = 0; i < MOST; i++) {
        if (woken.client[i].fd < 0 || *clients >= room) continue;
        sockets[*clients] = woken.client[i].fd;
        listing[*clients] = woken.client[i].stage == NEW ? 0 : woken.client[i].sent == 0 ? 1 : 2;
        *clients += 1;
    }
    *status_len = woken.status_len;
    *kept_len = woken.kept_len;
    return 1;
}

// The status, then what was kept, into `to`, and the file they were in is let go. False if they can't
// be read.
int32_t calcite_doze_kept(uint8_t *to) {
    uint64_t left = woken.status_len + woken.kept_len;
    int64_t at = sizeof woken;
    while (left > 0) {
        ssize_t n = pread(woken_state, to, left, at);
        if (n < 0 && errno == EINTR) continue;
        if (n <= 0) break;
        to += n;
        at += n;
        left -= (uint64_t)n;
    }
    close(woken_state);
    woken_state = -1;
    return left == 0;
}

// For a test: what `what` makes of `n` bytes.
int32_t calcite_doze_reads(const uint8_t *p, uint32_t n, int32_t list, uint32_t *used) { return what(p, n, list, used); }

// For a test: waits as it does, in this process and with all its memory, till there's a reason to
// wake, which it gives, with how many connections it has then in `*clients`. They're closed.
int32_t calcite_doze_waits(int64_t listener, int64_t input, const uint8_t *status, uint64_t status_len, uint32_t *clients) {
    Doze *d = doze_new();
    if (!d) return -1;
    uint8_t look[LOOK];
    d->look = look;
    d->passed.listener = (int32_t)listener;
    d->input = (int32_t)input;
    d->state = memfd_create("calcite-doze-test", MFD_CLOEXEC);
    d->passed.status_len = status_len;
    int why = -1;
    if (d->state >= 0 && whole_write(d->state, status, status_len) && doze_watch(d)) why = wait_for_it(d, 0);
    *clients = d->passed.clients;
    for (int i = 0; i < MOST; i++) {
        if (d->passed.client[i].fd >= 0) drop(d, &d->passed.client[i]);
    }
    if (d->poll >= 0) close(d->poll);
    if (d->state >= 0) close(d->state);
    munmap(d, sizeof *d);
    return why;
}

#else

int32_t calcite_doze_can(void) { return 0; }
void calcite_doze_hold(int32_t on) { (void)on; }
void calcite_doze_enter(int64_t listener, const uint8_t *status, uint64_t status_len, const uint8_t *kept, uint64_t kept_len) {
    (void)listener, (void)status, (void)status_len, (void)kept, (void)kept_len;
}
void calcite_doze_stage(void) {}
int32_t calcite_doze_woken(int32_t *why, int64_t *listener, int64_t *sockets, uint8_t *listing, uint32_t room, uint32_t *clients, uint64_t *status_len, uint64_t *kept_len) {
    (void)why, (void)listener, (void)sockets, (void)listing, (void)room, (void)clients, (void)status_len, (void)kept_len;
    return 0;
}
int32_t calcite_doze_kept(uint8_t *to) {
    (void)to;
    return 0;
}
int32_t calcite_doze_reads(const uint8_t *p, uint32_t n, int32_t list, uint32_t *used) {
    (void)p, (void)n, (void)list, (void)used;
    return -1;
}
int32_t calcite_doze_waits(int64_t listener, int64_t input, const uint8_t *status, uint64_t status_len, uint32_t *clients) {
    (void)listener, (void)input, (void)status, (void)status_len, (void)clients;
    return -1;
}

#endif
