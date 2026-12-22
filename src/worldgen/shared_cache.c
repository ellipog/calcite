#ifndef _WIN32
#define _GNU_SOURCE
#endif
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

#if defined(_WIN32)
#include <windows.h>
#else
#include <pthread.h>
#include <time.h>
#endif

// The bytes the workers of a generator's claim share (CAL-2663): a hash table with the least
// lately read entry dropped first. A reader holds the entry it copies, so the copy itself waits
// for no one.
//
// The first call to miss a key works its bytes out, and the others that want it wait until it has
// put them or ends. A call that waits on itself through others is told to work them out too.

enum { BUCKETS = 4096 };
// The longest a call waits for one key, in seconds, should the call that has it never end.
enum { LONGEST_WAIT = 30 };

extern uint64_t cx_clock_ns(void);

typedef struct Entry {
    struct Entry *next;
    struct Entry *newer, *older;
    uint64_t hash;
    uint64_t key_len, len;
    unsigned refs;
    unsigned char bytes[];
} Entry;

// A key the call `owner` is working the bytes out for.
typedef struct Flight {
    struct Flight *next;
    uint64_t owner, hash, key_len;
    unsigned char key[];
} Flight;

// A call waiting for one, none once it's over.
typedef struct Waiter {
    struct Waiter *next;
    uint64_t owner;
    const Flight *flight;
} Waiter;

typedef struct Cache {
#if defined(_WIN32)
    SRWLOCK lock;
    CONDITION_VARIABLE over;
#else
    pthread_mutex_t lock;
    pthread_cond_t over;
#endif
    Flight *flights;
    Waiter *waiters;
    uint64_t limit, held;
    Entry *newest, *oldest;
    Entry *buckets[BUCKETS];
} Cache;

static void lock(Cache *c) {
#if defined(_WIN32)
    AcquireSRWLockExclusive(&c->lock);
#else
    pthread_mutex_lock(&c->lock);
#endif
}

static void unlock(Cache *c) {
#if defined(_WIN32)
    ReleaseSRWLockExclusive(&c->lock);
#else
    pthread_mutex_unlock(&c->lock);
#endif
}

static void wake(Cache *c) {
#if defined(_WIN32)
    WakeAllConditionVariable(&c->over);
#else
    pthread_cond_broadcast(&c->over);
#endif
}

// Waits a second at most for a flight to be over.
static void wait_a_second(Cache *c) {
#if defined(_WIN32)
    SleepConditionVariableSRW(&c->over, &c->lock, 1000, 0);
#else
    struct timespec until;
    clock_gettime(CLOCK_REALTIME, &until);
    until.tv_sec += 1;
    pthread_cond_timedwait(&c->over, &c->lock, &until);
#endif
}

static uint64_t hash_of(const unsigned char *key, uint64_t len) {
    uint64_t h = 0xcbf29ce484222325u;
    for (uint64_t i = 0; i < len; i++) h = (h ^ key[i]) * 0x100000001b3u;
    return h ^ (h >> 29);
}

static uint64_t cost(const Entry *e) {
    return sizeof(Entry) + e->key_len + e->len;
}

static void release(Entry *e) {
    if (__atomic_sub_fetch(&e->refs, 1, __ATOMIC_ACQ_REL) == 0) free(e);
}

static Entry *find(const Cache *c, uint64_t hash, const unsigned char *key, uint64_t key_len) {
    for (Entry *e = c->buckets[hash % BUCKETS]; e; e = e->next)
        if (e->hash == hash && e->key_len == key_len && !memcmp(e->bytes, key, key_len)) return e;
    return NULL;
}

static Flight *flight_of(const Cache *c, uint64_t hash, const unsigned char *key, uint64_t key_len) {
    for (Flight *f = c->flights; f; f = f->next)
        if (f->hash == hash && f->key_len == key_len && !memcmp(f->key, key, key_len)) return f;
    return NULL;
}

// Whether what `f` waits for comes back to the call `owner`, which would then wait for ever.
static int waits_on(const Cache *c, const Flight *f, uint64_t owner) {
    while (f) {
        if (f->owner == owner) return 1;
        const Waiter *w = c->waiters;
        while (w && w->owner != f->owner) w = w->next;
        f = w ? w->flight : NULL;
    }
    return 0;
}

static void land(Cache *c, Flight **at) {
    Flight *f = *at;
    *at = f->next;
    for (Waiter *w = c->waiters; w; w = w->next)
        if (w->flight == f) w->flight = NULL;
    free(f);
}

static void take_off(Cache *c, uint64_t owner, uint64_t hash, const unsigned char *key, uint64_t key_len) {
    Flight *f = malloc(sizeof(Flight) + key_len);
    // Without one, others work it out too.
    if (!f) return;
    *f = (Flight){ .next = c->flights, .owner = owner, .hash = hash, .key_len = key_len };
    memcpy(f->key, key, key_len);
    c->flights = f;
}

static void unlink_age(Cache *c, Entry *e) {
    if (e->newer) e->newer->older = e->older;
    else c->newest = e->older;
    if (e->older) e->older->newer = e->newer;
    else c->oldest = e->newer;
    e->newer = e->older = NULL;
}

static void link_newest(Cache *c, Entry *e) {
    e->older = c->newest;
    if (c->newest) c->newest->newer = e;
    c->newest = e;
    if (!c->oldest) c->oldest = e;
}

static void drop_oldest(Cache *c) {
    Entry *e = c->oldest;
    Entry **at = &c->buckets[e->hash % BUCKETS];
    while (*at != e) at = &(*at)->next;
    *at = e->next;
    unlink_age(c, e);
    c->held -= cost(e);
    release(e);
}

uint64_t calcite_shared_cache_new(uint64_t limit) {
    Cache *c = calloc(1, sizeof *c);
    if (!c) abort();
#if defined(_WIN32)
    InitializeSRWLock(&c->lock);
    InitializeConditionVariable(&c->over);
#else
    if (pthread_mutex_init(&c->lock, NULL) || pthread_cond_init(&c->over, NULL)) abort();
#endif
    c->limit = limit;
    return (uint64_t)(uintptr_t)c;
}

void calcite_shared_cache_free(uint64_t cache) {
    Cache *c = (Cache *)(uintptr_t)cache;
    while (c->oldest) drop_oldest(c);
    while (c->flights) land(c, &c->flights);
#if !defined(_WIN32)
    pthread_cond_destroy(&c->over);
    pthread_mutex_destroy(&c->lock);
#endif
    free(c);
}

void calcite_shared_cache_put(uint64_t cache, const unsigned char *key, uint64_t key_len, const unsigned char *value, uint64_t len) {
    Cache *c = (Cache *)(uintptr_t)cache;
    uint64_t hash = hash_of(key, key_len);
    // One too large to keep, or that there's no memory for, is still over.
    Entry *e = sizeof(Entry) + key_len + len > c->limit ? NULL : malloc(sizeof(Entry) + key_len + len);
    if (e) {
        *e = (Entry){ .hash = hash, .key_len = key_len, .len = len, .refs = 1 };
        memcpy(e->bytes, key, key_len);
        if (len) memcpy(e->bytes + key_len, value, len);
    }
    lock(c);
    Flight **at = &c->flights;
    while (*at && !((*at)->hash == hash && (*at)->key_len == key_len && !memcmp((*at)->key, key, key_len))) at = &(*at)->next;
    if (*at) {
        land(c, at);
        wake(c);
    }
    if (!e || find(c, hash, key, key_len)) {
        unlock(c);
        free(e);
        return;
    }
    e->next = c->buckets[hash % BUCKETS];
    c->buckets[hash % BUCKETS] = e;
    link_newest(c, e);
    c->held += cost(e);
    while (c->held > c->limit) drop_oldest(c);
    unlock(c);
}

// Ends the call `owner`: what it was working out and didn't put is anyone's again.
void calcite_shared_cache_leave(uint64_t cache, uint64_t owner) {
    Cache *c = (Cache *)(uintptr_t)cache;
    int over = 0;
    lock(c);
    for (Flight **at = &c->flights; *at;) {
        if ((*at)->owner != owner) {
            at = &(*at)->next;
            continue;
        }
        land(c, at);
        over = 1;
    }
    if (over) wake(c);
    unlock(c);
}

// The entry of `key`, waiting for the call that's working it out. With none, the call `owner` is
// to work it out, unless it's 0.
uint64_t calcite_shared_cache_take(uint64_t cache, uint64_t owner, const unsigned char *key, uint64_t key_len, uint64_t *len) {
    Cache *c = (Cache *)(uintptr_t)cache;
    uint64_t hash = hash_of(key, key_len);
    lock(c);
    Entry *e = find(c, hash, key, key_len);
    uint64_t began = !e && owner ? cx_clock_ns() : 0;
    while (!e && owner) {
        const Flight *f = flight_of(c, hash, key, key_len);
        if (!f) {
            take_off(c, owner, hash, key, key_len);
            break;
        }
        if (cx_clock_ns() - began >= LONGEST_WAIT * UINT64_C(1000000000) || waits_on(c, f, owner)) break;
        Waiter self = { .next = c->waiters, .owner = owner, .flight = f };
        c->waiters = &self;
        wait_a_second(c);
        Waiter **at = &c->waiters;
        while (*at != &self) at = &(*at)->next;
        *at = self.next;
        e = find(c, hash, key, key_len);
    }
    if (e) {
        __atomic_add_fetch(&e->refs, 1, __ATOMIC_RELAXED);
        unlink_age(c, e);
        link_newest(c, e);
        *len = e->len;
    }
    unlock(c);
    return (uint64_t)(uintptr_t)e;
}

void calcite_shared_cache_read(uint64_t held, unsigned char *into) {
    Entry *e = (Entry *)(uintptr_t)held;
    if (e->len) memcpy(into, e->bytes + e->key_len, e->len);
    release(e);
}
