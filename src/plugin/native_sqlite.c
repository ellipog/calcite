/* sqlite3_db_config takes what comes after its second argument as `...`, which Calx can't pass
 * (CAL-2839). Its address comes from Calx, so a program without SQLite links this too. */
#include <stdint.h>

int calcite_sqlite_config(uint64_t config, uint64_t db, int option, int on) {
    int (*set)(void *, int, ...) = (int (*)(void *, int, ...))(uintptr_t)config;
    return set((void *)(uintptr_t)db, option, on, (int *)0);
}
