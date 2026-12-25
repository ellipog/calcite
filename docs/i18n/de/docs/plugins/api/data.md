---
title: Dauerhafte Daten und Sitzungsdaten
description: Daten für einzelne Spieler, Entitäten, Chunks, Welten oder den gesamten Server speichern und nach einem Neustart wieder lesen.
---

# Dauerhafte Daten und Sitzungsdaten

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Vom Host verwaltete NBT-Datensätze pro Spieler, Entität, Chunk, Welt oder globaler Instanz. Sie werden zusammen mit der Welt und im Wiederherstellungsjournal gespeichert (D36).

## data_read

Liest einen gespeicherten Datensatz. Der Host verwaltet die Daten, sodass sie ihrem Besitzer über Regionsgrenzen hinweg folgen und beim Neuladen erhalten bleiben.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 85 | 1.0 | region, global, server, live | `persistence` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_data_read(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | Die Zuordnung. |
| `key` | `u64` | Das Handle des Besitzers oder 0 für die globale Instanz. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Dauerhafte Daten oder Sitzungsdaten. |
| `name` | `str` | Der Name des Datensatzes, etwa der Name des Typs, der ihn enthält. |

Ergebnis: `bytes`. Der Datensatz als NBT-Compound. Das Ergebnis ist leer, wenn noch kein Datensatz vorliegt.

## data_write

Schreibt einen Datensatz. Er wird bei der automatischen Speicherung der Welt mitgespeichert und im Wiederherstellungsjournal protokolliert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 86 | 1.0 | region, global, server, live | `persistence` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_data_write(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | Die Zuordnung. |
| `key` | `u64` | Das Handle des Besitzers oder 0 für die globale Instanz. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Dauerhafte Daten oder Sitzungsdaten. |
| `name` | `str` | Der Name des Datensatzes. |
| `nbt` | `bytes` | Der Datensatz als NBT-Compound. |

Gibt bei Erfolg 0 zurück.

## data_remove

Entfernt einen gespeicherten Datensatz.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 87 | 1.0 | region, global, server, live | `persistence` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_data_remove(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | Die Zuordnung. |
| `key` | `u64` | Das Handle des Besitzers oder 0 für die globale Instanz. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Dauerhafte Daten oder Sitzungsdaten. |
| `name` | `str` | Der Name des Datensatzes. |

Gibt bei Erfolg 0 zurück.

## player_data_read

Liest den gespeicherten Spielerdatensatz des aufrufenden Plugins auch für abgemeldete Spieler. Sitzungsdaten bleiben unberücksichtigt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 178 | 1.0 | global, server, live | `persistence` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_data_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Die UUID des Spielers. |
| `name` | `str` | Der Name des Datensatzes. |

Ergebnis: `bytes`. Der Datensatz als NBT-Compound, leer, wenn er nicht existiert.

## player_data_write

Schreibt den Spielerdatensatz des aufrufenden Plugins auch für eine UUID, mit der noch nie jemand beigetreten ist. Legt weder ein Spielerprofil noch eine Sitzung an.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 179 | 1.0 | global, server, live | `persistence` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_data_write(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Die UUID des Spielers. |
| `name` | `str` | Der Name des Datensatzes. |
| `nbt` | `bytes` | Der Datensatz als NBT-Compound. |

Gibt bei Erfolg 0 zurück.
