#include <stdint.h>
#include <stdlib.h>
#include <string.h>

#if defined(_WIN32)
#include <windows.h>
#else
#include <pthread.h>
#endif

// The bytes the workers of a generator's claim share (CAL-2663): a hash table with the least
// lately read entry dropped first. A reader holds the entry it copies, so the copy itself waits
// for no one.

enum { BUCKETS = 4096 };

typedef struct Entry {
    struct Entry *next;
    struct Entry *newer, *older;
    uint64_t hash;
    uint64_t key_len, len;
    unsigned refs;
    unsigned char bytes[];
} Entry;

typedef struct Cache {
#if defined(_WIN32)
    SRWLOCK lock;
#else
    pthread_mutex_t lock;
#endif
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
#else
    if (pthread_mutex_init(&c->lock, NULL)) abort();
#endif
    c->limit = limit;
    return (uint64_t)(uintptr_t)c;
}

void calcite_shared_cache_free(uint64_t cache) {
    Cache *c = (Cache *)(uintptr_t)cache;
    while (c->oldest) drop_oldest(c);
#if !defined(_WIN32)
    pthread_mutex_destroy(&c->lock);
#endif
    free(c);
}

void calcite_shared_cache_put(uint64_t cache, const unsigned char *key, uint64_t key_len, const unsigned char *value, uint64_t len) {
    Cache *c = (Cache *)(uintptr_t)cache;
    if (sizeof(Entry) + key_len + len > c->limit) return;
    Entry *e = malloc(sizeof(Entry) + key_len + len);
    if (!e) return;
    *e = (Entry){ .hash = hash_of(key, key_len), .key_len = key_len, .len = len, .refs = 1 };
    memcpy(e->bytes, key, key_len);
    if (len) memcpy(e->bytes + key_len, value, len);
    lock(c);
    if (find(c, e->hash, key, key_len)) {
        unlock(c);
        free(e);
        return;
    }
    e->next = c->buckets[e->hash % BUCKETS];
    c->buckets[e->hash % BUCKETS] = e;
    link_newest(c, e);
    c->held += cost(e);
    while (c->held > c->limit) drop_oldest(c);
    unlock(c);
}

uint64_t calcite_shared_cache_take(uint64_t cache, const unsigned char *key, uint64_t key_len, uint64_t *len) {
    Cache *c = (Cache *)(uintptr_t)cache;
    uint64_t hash = hash_of(key, key_len);
    lock(c);
    Entry *e = find(c, hash, key, key_len);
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
