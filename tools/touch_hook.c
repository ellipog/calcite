// The coverage hook a program built by rig/runner/touch_map.calx calls on each function entry
// (clang's -fsanitize-coverage=func,trace-pc-guard, CAL-669). On first entry to any instrumented
// function, its guard is cleared atomically and its return address is appended to a lock-free
// table; every subsequent call is a single relaxed load and branch. At exit (atexit, destructor,
// or SIGTERM/SIGINT when the program left the default handler), the hook writes the executable
// path and each hit call-site offset relative to the executable's load base to $TOUCH_OUT:
//
//     exe /abs/path/to/program
//     0x12345
//     ...
//
// This file is compiled without coverage instrumentation so it never calls itself.
#define _GNU_SOURCE
#include <fcntl.h>
#include <link.h>
#include <signal.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

#define MAX_HITS 524288
#define MAX_SEGS 32
#define MAX_GUARD_TABLES 64

typedef struct {
    uintptr_t start;
    uintptr_t end;
} Seg;

static uintptr_t hit_pcs[MAX_HITS];
static size_t hit_count = 0;
static int flushed = 0;

static uint32_t *guard_tables[MAX_GUARD_TABLES];
static size_t guard_table_count = 0;

static uintptr_t exe_slide = 0;
static Seg exe_segs[MAX_SEGS];
static size_t exe_seg_count = 0;
static char exe_path[4096];
static char out_path[4096];

static int phdr_cb(struct dl_phdr_info *info, size_t size, void *data) {
    (void)size;
    (void)data;
    if (info->dlpi_name && info->dlpi_name[0] != '\0') {
        return 0;
    }
    exe_slide = (uintptr_t)info->dlpi_addr;
    for (int i = 0; i < info->dlpi_phnum && exe_seg_count < MAX_SEGS; i++) {
        if (info->dlpi_phdr[i].p_type == PT_LOAD) {
            uintptr_t s = exe_slide + (uintptr_t)info->dlpi_phdr[i].p_vaddr;
            uintptr_t e = s + (uintptr_t)info->dlpi_phdr[i].p_memsz;
            exe_segs[exe_seg_count].start = s;
            exe_segs[exe_seg_count].end = e;
            exe_seg_count++;
        }
    }
    return 1;
}

static int in_exe(uintptr_t addr) {
    if (exe_seg_count == 0) {
        return 1;
    }
    for (size_t i = 0; i < exe_seg_count; i++) {
        if (addr >= exe_segs[i].start && addr < exe_segs[i].end) {
            return 1;
        }
    }
    return 0;
}

static void write_all(int fd, const char *buf, size_t len) {
    size_t off = 0;
    while (off < len) {
        ssize_t n = write(fd, buf + off, len - off);
        if (n <= 0) {
            break;
        }
        off += (size_t)n;
    }
}

static size_t fmt_hex_line(char *dst, uintptr_t v) {
    static const char digits[] = "0123456789abcdef";
    char tmp[32];
    size_t n = 0;
    if (v == 0) {
        tmp[n++] = '0';
    } else {
        while (v != 0) {
            tmp[n++] = digits[v & 0xf];
            v >>= 4;
        }
    }
    dst[0] = '0';
    dst[1] = 'x';
    for (size_t i = 0; i < n; i++) {
        dst[2 + i] = tmp[n - 1 - i];
    }
    dst[2 + n] = '\n';
    return 3 + n;
}

static size_t fmt_dec(char *dst, size_t v) {
    char tmp[32];
    size_t n = 0;
    if (v == 0) {
        tmp[n++] = '0';
    } else {
        while (v != 0) {
            tmp[n++] = (char)('0' + (v % 10));
            v /= 10;
        }
    }
    for (size_t i = 0; i < n; i++) {
        dst[i] = tmp[n - 1 - i];
    }
    return n;
}

// Async-signal-safe: uses only stack buffers, atomics, and raw syscalls.
static void touch_hook_flush(void) {
    if (out_path[0] == '\0') {
        return;
    }
    if (__atomic_exchange_n(&flushed, 1, __ATOMIC_ACQ_REL) != 0) {
        return;
    }
    int fd = open(out_path, O_WRONLY | O_CREAT | O_TRUNC, 0644);
    if (fd < 0) {
        return;
    }
    char buf[8192];
    size_t pos = 0;
    if (exe_path[0] != '\0') {
        write_all(fd, "exe ", 4);
        write_all(fd, exe_path, strlen(exe_path));
        write_all(fd, "\n", 1);
    }
    size_t total = __atomic_load_n(&hit_count, __ATOMIC_ACQUIRE);
    size_t cap = total < MAX_HITS ? total : MAX_HITS;
    for (size_t i = 0; i < cap; i++) {
        uintptr_t pc = __atomic_load_n(&hit_pcs[i], __ATOMIC_ACQUIRE);
        if (pc == 0) {
            continue;
        }
        uintptr_t call_pc = pc - 1;
        if (!in_exe(call_pc)) {
            continue;
        }
        uintptr_t off = call_pc - exe_slide;
        if (pos + 40 > sizeof(buf)) {
            write_all(fd, buf, pos);
            pos = 0;
        }
        pos += fmt_hex_line(buf + pos, off);
    }
    if (pos > 0) {
        write_all(fd, buf, pos);
    }
    if (total > MAX_HITS) {
        char warn[64];
        size_t wlen = 0;
        const char *prefix = "# overflow ";
        size_t plen = strlen(prefix);
        memcpy(warn, prefix, plen);
        wlen += plen;
        wlen += fmt_dec(warn + wlen, total);
        warn[wlen++] = '\n';
        write_all(fd, warn, wlen);
    }
    close(fd);
}

static void touch_signal_handler(int sig) {
    touch_hook_flush();
    struct sigaction dfl;
    memset(&dfl, 0, sizeof(dfl));
    dfl.sa_handler = SIG_DFL;
    sigemptyset(&dfl.sa_mask);
    sigaction(sig, &dfl, NULL);
    raise(sig);
}

static void cache_out_path(void) {
    if (out_path[0] != '\0') {
        return;
    }
    const char *env = getenv("TOUCH_OUT");
    if (env && *env) {
        size_t len = strlen(env);
        if (len < sizeof(out_path)) {
            memcpy(out_path, env, len + 1);
        }
    }
}

__attribute__((constructor)) static void touch_hook_init(void) {
    cache_out_path();
    ssize_t n = readlink("/proc/self/exe", exe_path, sizeof(exe_path) - 1);
    exe_path[n > 0 ? n : 0] = '\0';
    dl_iterate_phdr(phdr_cb, NULL);
    atexit(touch_hook_flush);

    struct sigaction prev;
    struct sigaction sa;
    memset(&sa, 0, sizeof(sa));
    sa.sa_handler = touch_signal_handler;
    sigemptyset(&sa.sa_mask);
    if (sigaction(SIGTERM, NULL, &prev) == 0 && prev.sa_handler == SIG_DFL) {
        sigaction(SIGTERM, &sa, NULL);
    }
    if (sigaction(SIGINT, NULL, &prev) == 0 && prev.sa_handler == SIG_DFL) {
        sigaction(SIGINT, &sa, NULL);
    }
}

__attribute__((destructor)) static void touch_hook_fini(void) {
    cache_out_path();
    touch_hook_flush();
}

void __sanitizer_cov_trace_pc_guard_init(uint32_t *start, uint32_t *stop) {
    if (start == stop) {
        return;
    }
    for (size_t i = 0; i < guard_table_count; i++) {
        if (guard_tables[i] == start) {
            return;
        }
    }
    if (guard_table_count < MAX_GUARD_TABLES) {
        guard_tables[guard_table_count++] = start;
    }
    for (uint32_t *x = start; x < stop; x++) {
        __atomic_store_n(x, 1, __ATOMIC_RELAXED);
    }
}

void __sanitizer_cov_trace_pc_guard(uint32_t *guard) {
    if (__atomic_load_n(guard, __ATOMIC_RELAXED) == 0) {
        return;
    }
    if (__atomic_exchange_n(guard, 0, __ATOMIC_RELAXED) == 0) {
        return;
    }
    uintptr_t pc = (uintptr_t)__builtin_return_address(0);
    size_t idx = __atomic_fetch_add(&hit_count, 1, __ATOMIC_RELAXED);
    if (idx < MAX_HITS) {
        __atomic_store_n(&hit_pcs[idx], pc, __ATOMIC_RELEASE);
    }
}
