#ifndef _WIN32
#define _GNU_SOURCE
#endif
#include <stdint.h>
#include <stdlib.h>

#if defined(_WIN32)
#include <windows.h>
#elif defined(__APPLE__)
#include <mach/mach.h>
#include <pthread.h>
#else
#include <pthread.h>
#include <sys/syscall.h>
#include <time.h>
#include <unistd.h>
#endif

extern uint64_t cx_clock_ns(void);
extern uint64_t cx_clock_thread_cpu_ns(void);

typedef struct Watch Watch;

enum TraceEvent { HIGH_RES_WAIT = 1, FALLBACK_WAIT, WAKE, POLL_LOCK, POLL_ACQUIRED };
enum { TRACE_EVENTS = 256, TRACE_HEADER = 6 };

// How long the machine has held one thread back while it could run, in nanoseconds: `held`, what's
// been taken off the clock its plugin calls are timed on, and `wait`, all of it when that was last
// read, just after the real clock said `wall` and the thread's CPU time was `cpu`. `looked` is when it
// last looked whether to read it. Only the thread writes them. Windows has no such total, so `wait`
// stays 0 there, `calcite_waits_switches`.
typedef struct Waits {
    uint64_t held, wait, wall, cpu, looked;
} Waits;

typedef struct Deadline {
    struct Deadline *next;
    struct Deadline *outer;
    Watch *watch;
    uint32_t interrupted;
    uint32_t paused;
    uint64_t began_wall, began_cpu, limit, cpu_limit, backstop, hard_limit, tick_cutoff, nested, nested_faulted;
    // On the real clock, when the call is over whatever held it up, 0 for never.
    uint64_t real_end;
    // Whether that stays where it is, whatever the call waits for.
    int end_stays;
    const uint64_t *clock;
    const uint64_t *service_clock;
    uint64_t *timing, last_poll;
    uint64_t *trace, trace_start;
    const Waits *waits;
    int tid;
#if defined(_WIN32)
    HANDLE thread;
    double ns_per_cycle;
    // The ticker's last look at the thread, on the real clock and its CPU clock, and how long it found
    // it asleep or waiting on something so far. `switched` is how often the thread had left its processor
    // by then, where `seen` says a look has asked.
    uint64_t looked, looked_cpu, asleep;
    uint32_t switched;
    int seen;
#elif defined(__APPLE__)
    mach_port_t thread;
#else
    clockid_t thread;
#endif
    int cpu_clock;
} Deadline;

struct Watch {
#ifdef _WIN32
    SRWLOCK lock;
    HANDLE timer;
    int high_res_wait;
#else
    pthread_mutex_t lock;
#endif
    // What a thread of this process has waited for a processor so far, by its ID, and whether it could
    // run now, on a processor or in line for one.
    uint64_t (*waited)(int);
    int (*can_run)(int);
    Deadline *head;
    uint32_t traced;
    uint32_t trace_active, wait_path;
    uint64_t ticker_entry, trace_head;
    uint64_t trace_events[TRACE_EVENTS];
};

static _Thread_local Waits waits;
static _Thread_local Deadline *active;
static _Thread_local unsigned char storage_thread;
static _Thread_local uint64_t terrain_cache;

uint64_t calcite_terrain_cache(void) {
    return terrain_cache;
}

void calcite_set_terrain_cache(uint64_t cache) {
    terrain_cache = cache;
}

uint64_t calcite_storage_thread(void) {
    return (uint64_t)(uintptr_t)&storage_thread;
}

typedef struct ReportNode {
    struct ReportNode *next;
    uint64_t work;
} ReportNode;

typedef struct ReportInbox {
#ifdef _WIN32
    SRWLOCK lock;
    CONDITION_VARIABLE ready;
#else
    pthread_mutex_t lock;
    pthread_cond_t ready;
#endif
    ReportNode *first, *last;
    unsigned refs;
    int closed;
} ReportInbox;

uint64_t calcite_report_inbox_new(void) {
    ReportInbox *q = calloc(1, sizeof *q);
    if (!q) abort();
    q->refs = 2;
#ifdef _WIN32
    InitializeSRWLock(&q->lock);
    InitializeConditionVariable(&q->ready);
#else
    if (pthread_mutex_init(&q->lock, NULL) || pthread_cond_init(&q->ready, NULL)) abort();
#endif
    return (uint64_t)(uintptr_t)q;
}

static void report_lock(ReportInbox *q) {
#ifdef _WIN32
    AcquireSRWLockExclusive(&q->lock);
#else
    pthread_mutex_lock(&q->lock);
#endif
}

static void report_unlock(ReportInbox *q) {
#ifdef _WIN32
    ReleaseSRWLockExclusive(&q->lock);
#else
    pthread_mutex_unlock(&q->lock);
#endif
}

static void report_wake(ReportInbox *q) {
#ifdef _WIN32
    WakeConditionVariable(&q->ready);
#else
    pthread_cond_signal(&q->ready);
#endif
}

int calcite_report_inbox_send(uint64_t inbox, uint64_t work) {
    ReportInbox *q = (ReportInbox *)(uintptr_t)inbox;
    report_lock(q);
    if (q->closed) {
        report_unlock(q);
        return 0;
    }
    ReportNode *node = malloc(sizeof *node);
    if (!node) abort();
    *node = (ReportNode){ .work = work };
    if (q->last) q->last->next = node;
    else q->first = node;
    q->last = node;
    report_wake(q);
    report_unlock(q);
    return 1;
}

uint64_t calcite_report_inbox_take(uint64_t inbox) {
    ReportInbox *q = (ReportInbox *)(uintptr_t)inbox;
    report_lock(q);
#ifdef _WIN32
    while (!q->first && !q->closed) SleepConditionVariableSRW(&q->ready, &q->lock, INFINITE, 0);
#else
    while (!q->first && !q->closed) pthread_cond_wait(&q->ready, &q->lock);
#endif
    ReportNode *node = q->first;
    if (!node) {
        report_unlock(q);
        return 0;
    }
    q->first = node->next;
    if (!q->first) q->last = NULL;
    report_unlock(q);
    uint64_t work = node->work;
    free(node);
    return work;
}

void calcite_report_inbox_close(uint64_t inbox) {
    ReportInbox *q = (ReportInbox *)(uintptr_t)inbox;
    report_lock(q);
    q->closed = 1;
    report_wake(q);
    report_unlock(q);
}

void calcite_report_inbox_release(uint64_t inbox) {
    ReportInbox *q = (ReportInbox *)(uintptr_t)inbox;
    if (__atomic_sub_fetch(&q->refs, 1, __ATOMIC_ACQ_REL)) return;
    if (q->first) abort();
#ifndef _WIN32
    pthread_cond_destroy(&q->ready);
    pthread_mutex_destroy(&q->lock);
#endif
    free(q);
}

/* A word one thread sets once and every thread reads, with what it points at. */
uint64_t calcite_once_load(uint64_t at) {
    return __atomic_load_n((uint64_t *)(uintptr_t)at, __ATOMIC_ACQUIRE);
}

/* Sets the word if it's still 0, and gives what it had. */
uint64_t calcite_once_keep(uint64_t at, uint64_t value) {
    uint64_t had = 0;
    __atomic_compare_exchange_n((uint64_t *)(uintptr_t)at, &had, value, 0, __ATOMIC_ACQ_REL, __ATOMIC_ACQUIRE);
    return had;
}

uint64_t calcite_next_report(void) {
    static uint64_t next;
    return __atomic_add_fetch(&next, 1, __ATOMIC_RELAXED);
}

static uint64_t connection_heaps;

int calcite_connection_heap_try_acquire(uint64_t limit) {
    uint64_t cur = __atomic_load_n(&connection_heaps, __ATOMIC_RELAXED);
    while (cur < limit) {
        if (__atomic_compare_exchange_n(&connection_heaps, &cur, cur + 1, 1, __ATOMIC_ACQ_REL, __ATOMIC_RELAXED))
            return 1;
    }
    return 0;
}

// Stays at 0 where more are given back than were taken, as a count wrapped round would refuse every
// connection from then on.
void calcite_connection_heap_release(uint64_t count) {
    uint64_t cur = __atomic_load_n(&connection_heaps, __ATOMIC_RELAXED);
    while (!__atomic_compare_exchange_n(&connection_heaps, &cur, cur > count ? cur - count : 0, 1, __ATOMIC_ACQ_REL, __ATOMIC_RELAXED)) {
    }
}

uint64_t calcite_connection_heap_count(void) {
    return __atomic_load_n(&connection_heaps, __ATOMIC_ACQUIRE);
}

static void lock(Watch *w) {
#ifdef _WIN32
    AcquireSRWLockExclusive(&w->lock);
#else
    pthread_mutex_lock(&w->lock);
#endif
}

static void unlock(Watch *w) {
#ifdef _WIN32
    ReleaseSRWLockExclusive(&w->lock);
#else
    pthread_mutex_unlock(&w->lock);
#endif
}

// The clock plugin calls are timed on, on the calling thread: it stands still while the machine holds
// the thread back, once that's been read (CAL-3082).
uint64_t calcite_call_clock_ns(void) {
    return cx_clock_ns() - waits.held;
}

// Whether the calling thread looked within the last `least` whether to read its waits, which leaves
// less than that to find.
int calcite_waits_looked(uint64_t least) {
    return waits.looked && cx_clock_ns() - waits.looked < least;
}

// Whether the calling thread, whose CPU time is `cpu`, has been off its processor for `least` or more
// since its waits were last read, or they never were.
int calcite_waits_due(uint64_t cpu, uint64_t least) {
    waits.looked = cx_clock_ns();
    return !waits.wall || (int64_t)(waits.looked - waits.wall - (cpu - waits.cpu)) >= (int64_t)least;
}

// Takes what the calling thread, whose CPU time is `cpu`, has waited for a processor since that was
// last read off its clock, where it's `wait` so far: whether that moved the clock.
int calcite_waits_read(uint64_t cpu, uint64_t wait) {
    uint64_t wall = cx_clock_ns();
    int64_t off = (int64_t)(wall - waits.wall - (cpu - waits.cpu));
    // A reading that failed is 0.
    if (wait < waits.wait) wait = waits.wait;
    uint64_t more = waits.wall && off > 0 ? wait - waits.wait : 0;
    if (more > (uint64_t)off) more = (uint64_t)off;
    // From before `wait` was read, so `calcite_waits_due` finds a wait that came with the reading.
    waits.wall = waits.looked;
    waits.cpu = cpu;
    // In this order, so the ticker counts a wait twice for a moment rather than not at all.
    __atomic_store_n(&waits.held, waits.held + more, __ATOMIC_RELAXED);
    __atomic_store_n(&waits.wait, wait, __ATOMIC_RELEASE);
    return more != 0;
}

#ifdef _WIN32
// The reasons for a context switch, KWAIT_REASON's, of a thread that could have run on: its time slice
// was over, another thread or an interrupt came first, or it let others go. A CPU limit on the process's
// job shows as these too, or as its own, WrCpuRateControl, 24.
static const uint64_t HELD_BACK_REASONS =
    1ull << 24 | 1ull << 30 | 1ull << 31 | 1ull << 32 | 1ull << 33 | 1ull << 38;

static _Thread_local HANDLE switches;
static _Thread_local int switches_asked;
static DWORD switches_slot = FLS_OUT_OF_INDEXES;
static INIT_ONCE switches_once = INIT_ONCE_STATIC_INIT;

static void WINAPI end_switches(void *handle) {
    if (handle) DisableThreadProfiling(handle);
    switches = NULL;
}

static BOOL CALLBACK make_switches_slot(INIT_ONCE *once, void *arg, void **out) {
    (void)once, (void)arg, (void)out;
    switches_slot = FlsAlloc(end_switches);
    return TRUE;
}

// The reasons for the calling thread's context switches since this was last asked, a bit each, and 0
// where there were none or Windows doesn't say. The first time, it only begins to keep them.
static uint64_t switch_reasons(void) {
    if (!switches_asked) {
        switches_asked = 1;
        if (EnableThreadProfiling(GetCurrentThread(), THREAD_PROFILING_FLAG_DISPATCH, 0, &switches) != ERROR_SUCCESS)
            switches = NULL;
        InitOnceExecuteOnce(&switches_once, make_switches_slot, NULL, NULL);
        // Let go of as the thread ends.
        if (switches && switches_slot != FLS_OUT_OF_INDEXES) FlsSetValue(switches_slot, switches);
        return 0;
    }
    PERFORMANCE_DATA data = { .Size = sizeof data, .Version = PERFORMANCE_DATA_VERSION };
    if (!switches || ReadThreadProfilingData(switches, READ_THREAD_PROFILING_FLAG_DISPATCHING, &data) != ERROR_SUCCESS)
        return 0;
    return data.ContextSwitchCount ? data.WaitReasonBitMap : 0;
}
#endif

// Tests only: takes `ns` off the calling thread's clock, as if the machine had held it back for so long.
void calcite_waits_hold_for_test(uint64_t ns) {
    __atomic_store_n(&waits.held, waits.held + ns, __ATOMIC_RELAXED);
}

// On Windows, takes the time the calling thread was off its processor since this was last asked off its
// clock, if it could have run all along: whether that moved the clock (CAL-3090). Windows says why a
// thread was off, not for how long each time, so with a sleep or a wait among the reasons nothing comes
// off.
int calcite_waits_switches(void) {
#ifdef _WIN32
    uint64_t wall, cpu, why = 0;
    int tries = 0;
    // The three belong together, so they're read again where the thread was held back between them.
    do {
        wall = cx_clock_ns();
        cpu = cx_clock_thread_cpu_ns();
        why |= switch_reasons();
    } while (cx_clock_ns() - wall > 100000 && ++tries < 8);
    int64_t off = (int64_t)(wall - waits.wall - (cpu - waits.cpu));
    int held = waits.wall && off > 0 && why && !(why & ~HELD_BACK_REASONS);
    waits.wall = waits.looked = wall;
    waits.cpu = cpu;
    if (held) __atomic_store_n(&waits.held, waits.held + (uint64_t)off, __ATOMIC_RELAXED);
    return held;
#else
    return 0;
#endif
}

static uint64_t cpu_ns(const Deadline *d) {
    if (!d->cpu_clock) return 0;
#if defined(_WIN32)
    ULONG64 cycles;
    if (d->ns_per_cycle != 0 && QueryThreadCycleTime(d->thread, &cycles))
        return (uint64_t)(cycles * d->ns_per_cycle);
    FILETIME made, ended, kernel, user;
    if (!GetThreadTimes(d->thread, &made, &ended, &kernel, &user)) return 0;
    uint64_t k = (uint64_t)kernel.dwHighDateTime << 32 | kernel.dwLowDateTime;
    uint64_t u = (uint64_t)user.dwHighDateTime << 32 | user.dwLowDateTime;
    return (k + u) * 100;
#elif defined(__APPLE__)
    thread_basic_info_data_t info;
    mach_msg_type_number_t count = THREAD_BASIC_INFO_COUNT;
    if (thread_info(d->thread, THREAD_BASIC_INFO, (thread_info_t)&info, &count) != KERN_SUCCESS)
        return 0;
    return ((uint64_t)info.user_time.seconds + info.system_time.seconds) * 1000000000 +
        ((uint64_t)info.user_time.microseconds + info.system_time.microseconds) * 1000;
#else
    struct timespec t;
    if (clock_gettime(d->thread, &t) != 0) return 0;
    return (uint64_t)t.tv_sec * 1000000000 + (uint64_t)t.tv_nsec;
#endif
}

// Whether a call's CPU time is counted from the runtime's own reading as it began. Only where that's
// of the clock the ticker reads: on the others it's counted from a reading taken here.
#if defined(_WIN32) || defined(__APPLE__)
enum { RUNTIME_READINGS = 0 };
#else
enum { RUNTIME_READINGS = 1 };
#endif

// Counts the calling thread's CPU time from `reading`, one of its CPU clock no later than now, and
// holds it to `limit` from there, or from a reading taken here to the call's own limit.
static void begin_cpu(Deadline *d, uint64_t reading, uint64_t limit) {
#if defined(_WIN32)
    HANDLE self = GetCurrentThread();
    d->cpu_clock = DuplicateHandle(GetCurrentProcess(), self, GetCurrentProcess(),
        &d->thread, 0, FALSE, DUPLICATE_SAME_ACCESS);
    // Like the runtime's thread CPU clock, prefer cycles to Windows' coarse thread times.
    ULONG64 before, after;
    if (d->cpu_clock && QueryThreadCycleTime(self, &before)) {
        uint64_t ns = cx_clock_thread_cpu_ns();
        if (QueryThreadCycleTime(self, &after) && after > 0 && ns > 0)
            d->ns_per_cycle = (double)ns / (before + (after - before) / 2.0);
    }
#elif defined(__APPLE__)
    d->thread = mach_thread_self();
    d->cpu_clock = d->thread != MACH_PORT_NULL;
#else
    d->cpu_clock = pthread_getcpuclockid(pthread_self(), &d->thread) == 0;
#endif
    d->began_cpu = RUNTIME_READINGS ? reading : cpu_ns(d);
    d->cpu_limit = RUNTIME_READINGS ? limit : d->limit;
}

#ifdef _WIN32
// Whether the call's thread sleeps or waits on something now, and not for a processor, or did so last if
// it left its processor since the last look. 1 where Windows doesn't say, as all of a call's time is its
// own then.
static int thread_asleep(Deadline *d) {
    typedef LONG(WINAPI * Query)(HANDLE, int, void *, ULONG, ULONG *);
    // Only the tickers ask, and each would find the same.
    static Query query;
    Query ask = __atomic_load_n(&query, __ATOMIC_RELAXED);
    if (!ask) {
        HMODULE nt = GetModuleHandleW(L"ntdll.dll");
        ask = nt ? (Query)(void *)GetProcAddress(nt, "NtQueryInformationThread") : NULL;
        if (!ask) return 1;
        __atomic_store_n(&query, ask, __ATOMIC_RELAXED);
    }
    // ThreadSystemThreadInformation, a SYSTEM_THREAD_INFORMATION: its ContextSwitches are at byte 64, its
    // ThreadState at 68, where 5 is Waiting, and its WaitReason at 72, which stays once the wait is over.
    uint64_t info[10] = { 0 };
    if (ask(d->thread, 40, info, sizeof info, NULL) < 0) return 1;
    uint32_t switched = (uint32_t)info[8], state = (uint32_t)(info[8] >> 32), why = (uint32_t)info[9];
    // Before the first look, what it waited for last may be from before the call.
    int left = d->seen && switched != d->switched;
    d->seen = 1;
    d->switched = switched;
    return (state == 5 || left) && !(why < 64 && HELD_BACK_REASONS >> why & 1);
}

// Looks at the call's thread, another one, each millisecond: if it sleeps, or did last, all its time off
// its processor since the last look was the call's own.
static void look(Deadline *d, uint64_t now) {
    if (d->cpu_clock <= 0 || now < d->looked + 1000000) return;
    uint64_t cpu = cpu_ns(d);
    uint64_t ran = cpu > d->looked_cpu ? cpu - d->looked_cpu : 0;
    uint64_t went = now - d->looked;
    if (thread_asleep(d) && went > ran) d->asleep += went - ran;
    d->looked = now;
    d->looked_cpu = cpu;
}
#endif

// The calling thread's ID on Linux, asked for once a thread, and 0 elsewhere, where nothing says what
// a thread waited.
static int thread_id(void) {
#ifdef __linux__
    static _Thread_local int tid;
    if (!tid) tid = (int)syscall(SYS_gettid);
    return tid;
#else
    return 0;
#endif
}

// Whether the machine is holding the call's thread, another one, back right now: it could run, and its
// CPU time stands still. `waited` has a wait only once it's over, so till then nobody can say how much
// of the time was the call's.
static int held_back(const Deadline *d) {
    if (!d->tid || d->tid == thread_id() || d->cpu_clock <= 0) return 0;
    uint64_t cpu = cpu_ns(d);
    return cpu && d->watch->can_run(d->tid) && cpu_ns(d) == cpu;
}

uint64_t calcite_deadline_clock_load(uint64_t at) {
    return __atomic_load_n((const uint64_t *)(uintptr_t)at, __ATOMIC_RELAXED);
}

static uint64_t faulted_ns(const uint64_t *clock) {
    if (!clock) return 0;
    uint64_t reports = __atomic_load_n(clock, __ATOMIC_RELAXED);
    uint64_t stalls = __atomic_load_n(clock + 3, __ATOMIC_RELAXED);
    return reports > stalls ? reports - stalls : 0;
}

static int hard_expired(const Deadline *d, uint64_t wall) {
    return d->hard_limit && wall - d->began_wall >= d->hard_limit;
}

enum Expiry { NOT_EXPIRED, HARD_LIMIT, WALL_BACKSTOP, WALL_LIMIT, CPU_LIMIT, TICK_CUTOFF };

static enum Expiry wall_expiry(const Deadline *d, uint64_t wall) {
    if (__atomic_load_n(&d->paused, __ATOMIC_RELAXED)) return NOT_EXPIRED;
    if (hard_expired(d, wall)) return HARD_LIMIT;
    uint64_t faulted = faulted_ns(d->service_clock);
    uint64_t wall_credit = faulted > d->nested_faulted ? faulted - d->nested_faulted : 0;
    if (wall >= d->backstop && wall - d->backstop >= wall_credit) return WALL_BACKSTOP;
    return NOT_EXPIRED;
}

// The time of its own service calls that the call isn't charged.
static uint64_t credit_ns(const Deadline *d) {
    uint64_t clock = d->clock ? __atomic_load_n(d->clock, __ATOMIC_RELAXED) : 0;
    return clock >= d->nested ? clock - d->nested : 0;
}

static enum Expiry cpu_expiry(const Deadline *d, uint64_t credit) {
    uint64_t cpu = cpu_ns(d);
    // A runtime's reading past the thread's own time is another thread's, which leaves the call its
    // wall time.
    if (cpu < d->began_cpu) return cpu && RUNTIME_READINGS ? WALL_LIMIT : NOT_EXPIRED;
    return cpu - d->began_cpu >= d->cpu_limit + credit ? CPU_LIMIT : NOT_EXPIRED;
}

static enum Expiry budget_expiry(const Deadline *d, uint64_t wall) {
    enum Expiry why = wall_expiry(d, wall);
    if (why) return why;
    uint64_t elapsed = wall - d->began_wall;
    if (elapsed < d->limit || d->cpu_clock < 0) return NOT_EXPIRED;
    uint64_t credit = credit_ns(d);
    if (elapsed - d->limit < credit) return NOT_EXPIRED;
    return d->cpu_clock ? cpu_expiry(d, credit) : WALL_LIMIT;
}

// `now` on the clock the call is timed on. With `fresh`, what its thread waited for a processor since
// it last read that is off it too, which reads a file, so only a call that's over asks for it. On
// Windows that's what's left once the thread's CPU time and the time it was found asleep are taken away.
// The call's own thread asks for its reasons there instead.
static uint64_t call_time(const Deadline *d, uint64_t now, int fresh) {
    uint64_t seen = __atomic_load_n(&d->waits->wait, __ATOMIC_ACQUIRE);
    uint64_t wall = now - __atomic_load_n(&d->waits->held, __ATOMIC_RELAXED);
    if (wall < d->began_wall) wall = d->began_wall;
    if (!fresh) return wall;
    uint64_t took = wall - d->began_wall;
#ifdef _WIN32
    (void)seen;
    if (d->waits == &waits) {
        calcite_waits_switches();
        wall = now - waits.held;
        return wall < d->began_wall ? d->began_wall : wall;
    }
    if (d->cpu_clock <= 0) return wall;
    uint64_t cpu = cpu_ns(d);
    if (cpu < d->began_cpu) return wall;
    uint64_t own = cpu - d->began_cpu + d->asleep;
    return own < took ? d->began_wall + own : wall;
#else
    uint64_t waited = d->watch->waited(d->tid);
    uint64_t more = waited > seen ? waited - seen : 0;
    return wall - (more < took ? more : took);
#endif
}

static int over_on_the_wall(enum Expiry why) {
    return why == HARD_LIMIT || why == WALL_BACKSTOP || why == WALL_LIMIT;
}

static enum Expiry expired(const Deadline *d, uint64_t now) {
    if (__atomic_load_n(&d->paused, __ATOMIC_RELAXED)) return NOT_EXPIRED;
    if (d->real_end && now >= d->real_end) return WALL_BACKSTOP;
    enum Expiry budget = budget_expiry(d, call_time(d, now, 0));
    if (over_on_the_wall(budget)) {
        // A wait that neither of these sees began after `now`, so it isn't in the time they judge.
        if (!held_back(d)) {
            budget = budget_expiry(d, call_time(d, now, 1));
        } else if (cpu_expiry(d, credit_ns(d)) == CPU_LIMIT) {
            // On one processor each look finds the thread held back, by the watchdog itself. The CPU
            // time a call took is its own whatever it waited.
            budget = CPU_LIMIT;
        } else {
            // A stop from a look that could tell stands till the thread, once it runs, sees it.
            budget = __atomic_load_n(&d->interrupted, __ATOMIC_RELAXED);
        }
    }
    if (budget) return budget;
    // The tick is late whoever held it up.
    return d->tick_cutoff && now >= d->tick_cutoff ? TICK_CUTOFF : NOT_EXPIRED;
}

static void set_expiry(Deadline *d, enum Expiry why) {
    uint32_t prior = __atomic_load_n(&d->interrupted, __ATOMIC_RELAXED);
    if (prior != TICK_CUTOFF)
        __atomic_store_n(&d->interrupted, why, __ATOMIC_RELAXED);
}

void calcite_deadline_clock_store(uint64_t at, uint64_t ns) {
    uint64_t *clock = (uint64_t *)(uintptr_t)at;
    __atomic_store_n(clock, ns, __ATOMIC_RELAXED);
    for (Deadline *d = active; d; d = d->outer) {
        if (__atomic_load_n(&d->paused, __ATOMIC_RELAXED) ||
            (d->clock != clock &&
                (!d->service_clock || (d->service_clock != clock &&
                    d->service_clock + 1 != clock && d->service_clock + 3 != clock))))
            continue;
        lock(d->watch);
        uint64_t now = cx_clock_ns();
        if (hard_expired(d, call_time(d, now, 0)) || (d->tick_cutoff && now >= d->tick_cutoff) ||
            __atomic_load_n(&d->interrupted, __ATOMIC_RELAXED))
            set_expiry(d, expired(d, now));
        unlock(d->watch);
    }
}

// The call just armed ends at its `real_end` whatever it waits for.
void calcite_deadline_end_stays(void) {
    if (!active) return;
    lock(active->watch);
    active->end_stays = 1;
    unlock(active->watch);
}

// The host just took `adjusted_ns` on the adjusted clock and `raw_ns` on the raw one, which no
// call pays for: moves the limits they reach, and takes back an interrupt set only for that time.
void calcite_deadline_hold_times(uint64_t adjusted_ns, uint64_t raw_ns) {
    for (Deadline *d = active; d; d = d->outer) {
        lock(d->watch);
        if (d->hard_limit) d->hard_limit += adjusted_ns;
        if (d->tick_cutoff) d->tick_cutoff += adjusted_ns;
        if (d->real_end && !d->end_stays) d->real_end += raw_ns;
        __atomic_store_n(&d->interrupted, expired(d, cx_clock_ns()), __ATOMIC_RELAXED);
        unlock(d->watch);
    }
}

// Keeps the deadlines active now from expiring, or refusing a routed call, until resumed.
void calcite_deadline_pause(void) {
    for (Deadline *d = active; d; d = d->outer) {
        lock(d->watch);
        __atomic_store_n(&d->paused, 1, __ATOMIC_RELAXED);
        unlock(d->watch);
    }
}

// Lets the deadlines paused go on, judging them as the clocks now say.
void calcite_deadline_resume(void) {
    for (Deadline *d = active; d; d = d->outer) {
        lock(d->watch);
        if (!__atomic_load_n(&d->paused, __ATOMIC_RELAXED)) {
            unlock(d->watch);
            continue;
        }
        __atomic_store_n(&d->paused, 0, __ATOMIC_RELAXED);
        __atomic_store_n(&d->interrupted, expired(d, cx_clock_ns()), __ATOMIC_RELAXED);
        unlock(d->watch);
    }
}

int calcite_deadline_routes_expired(void) {
    uint64_t now = 0;
    for (Deadline *d = active; d; d = d->outer) {
        if (__atomic_load_n(&d->paused, __ATOMIC_RELAXED) || (!d->hard_limit && !d->tick_cutoff)) continue;
        if (!now) now = cx_clock_ns();
        int hard = hard_expired(d, call_time(d, now, 0)) && hard_expired(d, call_time(d, now, 1));
        if (!hard && !(d->tick_cutoff && now >= d->tick_cutoff)) continue;
        lock(d->watch);
        set_expiry(d, expired(d, now));
        unlock(d->watch);
        return 1;
    }
    return 0;
}

uint64_t calcite_deadline_watch_new(uint64_t (*waited)(int), int (*can_run)(int)) {
    Watch *w = calloc(1, sizeof(*w));
    if (!w) abort();
    w->waited = waited;
    w->can_run = can_run;
#ifdef _WIN32
    InitializeSRWLock(&w->lock);
    w->timer = CreateWaitableTimerExW(NULL, NULL, CREATE_WAITABLE_TIMER_HIGH_RESOLUTION,
                                      TIMER_MODIFY_STATE | SYNCHRONIZE);
#else
    if (pthread_mutex_init(&w->lock, NULL)) abort();
#endif
    return (uint64_t)(uintptr_t)w;
}

static void trace_event(Watch *w, enum TraceEvent kind) {
    if (!__atomic_load_n(&w->trace_active, __ATOMIC_RELAXED)) return;
    uint64_t index = __atomic_load_n(&w->trace_head, __ATOMIC_RELAXED);
    // One ticker writes the ring. Timestamp and kind are published together so disarm can
    // see a wake or lock attempt even if the ticker never acquires the watchdog lock.
    uint64_t turn = (index / TRACE_EVENTS) & 1;
    uint64_t entry = ((cx_clock_ns() / 1000) << 4) | (turn << 3) | kind;
    __atomic_store_n(&w->trace_events[index % TRACE_EVENTS], entry, __ATOMIC_RELAXED);
    __atomic_store_n(&w->trace_head, index + 1, __ATOMIC_RELEASE);
}

static void trace_wait(Watch *w, enum TraceEvent path) {
    __atomic_store_n(&w->wait_path, path, __ATOMIC_RELAXED);
    trace_event(w, path);
}

void calcite_deadline_watch_enter(uint64_t watch) {
    Watch *w = (Watch *)(uintptr_t)watch;
    __atomic_store_n(&w->ticker_entry, cx_clock_ns(), __ATOMIC_RELAXED);
}

void calcite_deadline_watch_woke(uint64_t watch) {
    Watch *w = (Watch *)(uintptr_t)watch;
    trace_event(w, WAKE);
    __atomic_store_n(&w->wait_path, 0, __ATOMIC_RELAXED);
}

int calcite_deadline_watch_wait(uint64_t watch) {
    Watch *w = (Watch *)(uintptr_t)watch;
#ifdef _WIN32
    // A one-millisecond condition-variable timeout can span a Windows scheduler tick.
    LARGE_INTEGER due;
    due.QuadPart = -10000;
    w->high_res_wait = 0;
    if (w->timer && SetWaitableTimer(w->timer, &due, 0, NULL, NULL, FALSE)) {
        trace_wait(w, HIGH_RES_WAIT);
        w->high_res_wait = WaitForSingleObject(w->timer, INFINITE) == WAIT_OBJECT_0;
        if (w->high_res_wait) return 1;
    }
#endif
    trace_wait(w, FALLBACK_WAIT);
    return 0;
}

uint64_t calcite_deadline_watch_due(uint64_t watch, uint64_t interval) {
    Watch *w = (Watch *)(uintptr_t)watch;
    return __atomic_load_n(&w->traced, __ATOMIC_RELAXED) ? cx_clock_ns() + interval : 0;
}

void calcite_deadline_watch_poll(uint64_t watch, uint64_t due) {
    Watch *w = (Watch *)(uintptr_t)watch;
    uint64_t woke = due ? cx_clock_ns() : 0;
    // Zero marks a wait that started before tracing was enabled.
    uint64_t wake_late = due ? 1 + (woke > due ? woke - due : 0) : 0;
    trace_event(w, POLL_LOCK);
    lock(w);
    trace_event(w, POLL_ACQUIRED);
    if (w->head) {
        uint64_t wall = cx_clock_ns();
        for (Deadline *d = w->head; d; d = d->next) {
#ifdef _WIN32
            look(d, wall);
#endif
            enum Expiry why = expired(d, wall);
            if (d->timing) {
                uint64_t gap = wall - d->last_poll;
                d->last_poll = wall;
                if (!d->timing[2]) {
                    if (gap > d->timing[5]) d->timing[5] = gap;
                    if (wake_late > d->timing[7]) d->timing[7] = wake_late;
                    if (why) {
                        d->timing[3] = gap;
#ifdef _WIN32
                        d->timing[4] = w->high_res_wait;
#endif
                        d->timing[6] = why;
                        d->timing[7] = wake_late;
                        d->timing[2] = call_time(d, cx_clock_ns(), 0) - d->began_wall;
                    }
                }
            }
            set_expiry(d, why);
        }
    }
    unlock(w);
}

void calcite_deadline_watch_free(uint64_t watch) {
    Watch *w = (Watch *)(uintptr_t)watch;
    if (w->head) abort();
#ifdef _WIN32
    if (w->timer) CloseHandle(w->timer);
#else
    pthread_mutex_destroy(&w->lock);
#endif
    free(w);
}

uint64_t calcite_deadline_arm(uint64_t watch, uint64_t began, uint64_t began_cpu, uint64_t limit,
                              uint64_t cpu_limit, uint64_t backstop, uint64_t hard_limit, uint64_t tick_cutoff,
                              uint64_t real_end, uint64_t clock, uint64_t nested,
                              uint64_t service_clock, int wall, uint64_t timing_addr, uint64_t trace_addr) {
    Watch *w = (Watch *)(uintptr_t)watch;
    uint64_t *timing = (uint64_t *)(uintptr_t)timing_addr;
    Deadline *d = calloc(1, sizeof(*d));
    if (!d) abort();
    d->watch = w;
    d->outer = active;
    active = d;
    d->began_wall = began;
    d->limit = limit;
    d->backstop = backstop;
    d->hard_limit = hard_limit;
    d->tick_cutoff = tick_cutoff;
    d->real_end = real_end;
    d->clock = (const uint64_t *)(uintptr_t)clock;
    d->nested = nested;
    d->service_clock = (const uint64_t *)(uintptr_t)service_clock;
    d->nested_faulted = faulted_ns(d->service_clock);
    d->waits = &waits;
    d->tid = thread_id();
    if (!wall) {
        begin_cpu(d, began_cpu, cpu_limit);
        if (!d->cpu_clock) d->cpu_clock = -1;
#ifdef _WIN32
        d->looked = cx_clock_ns();
        d->looked_cpu = d->began_cpu;
#endif
    }
    lock(w);
    if (timing) {
        d->timing = timing;
        d->last_poll = cx_clock_ns();
        timing[0] = limit;
        timing[1] = backstop - began;
        __atomic_add_fetch(&w->traced, 1, __ATOMIC_RELAXED);
    }
    if (trace_addr) {
        d->trace = (uint64_t *)(uintptr_t)trace_addr;
        d->trace[0] = cx_clock_ns() / 1000;
        d->trace_start = __atomic_load_n(&w->trace_head, __ATOMIC_ACQUIRE);
        __atomic_add_fetch(&w->trace_active, 1, __ATOMIC_RELAXED);
        d->trace[2] = __atomic_load_n(&w->wait_path, __ATOMIC_RELAXED);
    }
    d->next = w->head;
    w->head = d;
    unlock(w);
    return (uint64_t)(uintptr_t)d;
}

int calcite_deadline_interrupted(uint64_t deadline) {
    Deadline *d = (Deadline *)(uintptr_t)deadline;
    return __atomic_load_n(&d->interrupted, __ATOMIC_RELAXED);
}

int calcite_deadline_wall_expired(uint64_t deadline, uint64_t now) {
    const Deadline *d = (Deadline *)(uintptr_t)deadline;
    return wall_expiry(d, call_time(d, now, 0)) && wall_expiry(d, call_time(d, now, 1));
}

int calcite_deadline_tick_cutoff(uint64_t deadline) {
    return calcite_deadline_interrupted(deadline) == TICK_CUTOFF;
}

const uint32_t *calcite_deadline_flag(uint64_t deadline) {
    Deadline *d = (Deadline *)(uintptr_t)deadline;
    return d ? &d->interrupted : NULL;
}

void calcite_deadline_disarm(uint64_t watch, uint64_t deadline) {
    Watch *w = (Watch *)(uintptr_t)watch;
    Deadline *d = (Deadline *)(uintptr_t)deadline;
    if (active != d) abort();
    active = d->outer;
    lock(w);
    Deadline **at = &w->head;
    while (*at != d) at = &(*at)->next;
    *at = d->next;
    if (d->timing) {
        if (!d->timing[2]) d->timing[8] = cx_clock_ns() - d->last_poll;
        __atomic_sub_fetch(&w->traced, 1, __ATOMIC_RELAXED);
    }
    if (d->trace) {
        const uint64_t end = cx_clock_ns() / 1000;
        const uint64_t head = __atomic_load_n(&w->trace_head, __ATOMIC_ACQUIRE);
        uint64_t start = d->trace_start;
        d->trace[1] = __atomic_load_n(&w->ticker_entry, __ATOMIC_RELAXED) / 1000;
        d->trace[5] = end;
        if (head - start > TRACE_EVENTS) {
            start = head - TRACE_EVENTS;
            d->trace[3] = start - d->trace_start;
        }
        uint64_t n = 0;
        for (uint64_t i = start; i < head; ++i) {
            uint64_t event = __atomic_load_n(&w->trace_events[i % TRACE_EVENTS], __ATOMIC_RELAXED);
            // The ticker can write its next wake or lock attempt while we copy the ring.
            if (((event >> 3) & 1) != ((i / TRACE_EVENTS) & 1)) {
                d->trace[3]++;
                continue;
            }
            uint64_t at = event >> 4;
            if (at >= d->trace[0] && at <= end)
                d->trace[TRACE_HEADER + n++] = event;
        }
        d->trace[4] = n;
        __atomic_sub_fetch(&w->trace_active, 1, __ATOMIC_RELAXED);
    }
    unlock(w);
#if defined(_WIN32)
    if (d->thread) CloseHandle(d->thread);
#elif defined(__APPLE__)
    if (d->thread) mach_port_deallocate(mach_task_self(), d->thread);
#endif
    free(d);
}
