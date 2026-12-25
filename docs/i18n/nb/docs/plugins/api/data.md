---
title: Varige data og øktdata
description: Lagre data for en spiller, en entitet, en chunk, en verden eller hele serveren, og les dem igjen etter en omstart.
---

# Varige data og øktdata

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

NBT-poster som hosten eier per spiller, entitet, chunk, verden eller global instans. De lagres ved siden av verdenen og i rescue-journalen (D36).

## data_read

Leser en lagret post. Hosten eier bytene, så de følger eieren mellom regioner og bevares ved ny innlasting.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 85 | 1.0 | region, global, server, live | `persistence` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_data_read(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | Hva posten tilhører. |
| `key` | `u64` | Eierens handle, eller 0 for den globale instansen. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Varige data eller øktdata. |
| `name` | `str` | Navnet på posten, for eksempel typen som inneholder den. |

Resultat: `bytes`. Posten som en NBT-compound, eller tomt hvis ingen post er lagret ennå.

## data_write

Skriver en post som lagres når verdenen lagres automatisk, og føres i rescue-journalen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 86 | 1.0 | region, global, server, live | `persistence` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_data_write(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | Hva posten tilhører. |
| `key` | `u64` | Eierens handle, eller 0 for den globale instansen. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Varige data eller øktdata. |
| `name` | `str` | Navnet på posten. |
| `nbt` | `bytes` | Posten som en NBT-compound. |

Returnerer 0 når kallet lykkes.

## data_remove

Fjerner en lagret post.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 87 | 1.0 | region, global, server, live | `persistence` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_data_remove(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | Hva posten tilhører. |
| `key` | `u64` | Eierens handle, eller 0 for den globale instansen. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Varige data eller øktdata. |
| `name` | `str` | Navnet på posten. |

Returnerer 0 når kallet lykkes.

## player_data_read

Leser den kallende pluginens lagrede spillerpost uten at spilleren trenger å være pålogget. Leser ikke øktdata.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 178 | 1.0 | global, server, live | `persistence` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_data_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Spillerens UUID. |
| `name` | `str` | Navnet på posten. |

Resultat: `bytes`. Posten som en NBT-compound, eller tomt hvis den ikke finnes.

## player_data_write

Skriver den kallende pluginens lagrede spillerpost, også for en UUID som aldri har vært pålogget. Oppretter verken spillerprofil eller økt.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 179 | 1.0 | global, server, live | `persistence` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_data_write(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Spillerens UUID. |
| `name` | `str` | Navnet på posten. |
| `nbt` | `bytes` | Posten som en NBT-compound. |

Returnerer 0 når kallet lykkes.
