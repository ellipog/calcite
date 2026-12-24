/* What `plugin.sql_engine` needs of C (CAL-2839). */
#include <stdint.h>

/* sqlite3_db_config takes what comes after its second argument as `...`, which Calx can't pass. Its
 * address comes from Calx, so a program without SQLite links this too. */
int calcite_sqlite_config(uint64_t config, uint64_t db, int option, int on) {
    int (*set)(void *, int, ...) = (int (*)(void *, int, ...))(uintptr_t)config;
    return set((void *)(uintptr_t)db, option, on, (int *)0);
}

/* How many of SQLite's connections the engine has open, and how many calls go on off the tick. */
static int64_t left[2];

int64_t calcite_sqlite_left(int which, int64_t more) {
    return __atomic_add_fetch(&left[which], more, __ATOMIC_RELAXED);
}
