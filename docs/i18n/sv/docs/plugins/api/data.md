---
title: Varaktig data och sessionsdata
description: Spara data för en spelare, en entitet, en chunk, en värld eller hela servern och läs tillbaka dem efter en omstart.
---

# Varaktig data och sessionsdata

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

NBT-poster som värden äger per spelare, entitet, chunk, värld eller den globala instansen, sparade bredvid världen och i rescue-journalen (D36).

## data_read

Läser en sparad post. Värden äger bytena, så de flyttar med sin ägare mellan regioner och överlever omladdningar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 85 | 1.0 | region, global, server, live | `persistence` | `core` | versionstålig |

```c
int32_t calcite_v1_data_read(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | Vad den tillhör. |
| `key` | `u64` | Ägarens handtag, eller 0 för den globala instansen. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Sparad data eller sessionsdata. |
| `name` | `str` | Postens namn, som typen som håller den. |

Resultat: `bytes`. Posten som en NBT-compound, tom om det inte finns någon ännu.

## data_write

Skriver en sparad post, som sparas med världens autosparning och journalförs i rescue-journalen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 86 | 1.0 | region, global, server, live | `persistence` | `core` | versionstålig |

```c
int32_t calcite_v1_data_write(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | Vad den tillhör. |
| `key` | `u64` | Ägarens handtag, eller 0 för den globala instansen. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Sparad data eller sessionsdata. |
| `name` | `str` | Postens namn. |
| `nbt` | `bytes` | Posten som en NBT-compound. |

Returnerar 0 vid framgång.

## data_remove

Tar bort en sparad post.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 87 | 1.0 | region, global, server, live | `persistence` | `core` | versionstålig |

```c
int32_t calcite_v1_data_remove(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | Vad den tillhör. |
| `key` | `u64` | Ägarens handtag, eller 0 för den globala instansen. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Sparad data eller sessionsdata. |
| `name` | `str` | Postens namn. |

Returnerar 0 vid framgång.

## player_data_read

Läser den anropande pluginens sparade spelarpost utan att kräva en levande spelare. Läser inte sessionsdata.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 178 | 1.0 | global, server, live | `persistence` | `core` | versionstålig |

```c
int32_t calcite_v1_player_data_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Spelarens UUID. |
| `name` | `str` | Postens namn. |

Resultat: `bytes`. Posten som en NBT-compound, tom om den inte finns.

## player_data_write

Skriver den anropande pluginens sparade spelarpost, även för ett UUID som aldrig har anslutit. Skapar ingen spelarprofil eller session.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 179 | 1.0 | global, server, live | `persistence` | `core` | versionstålig |

```c
int32_t calcite_v1_player_data_write(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Spelarens UUID. |
| `name` | `str` | Postens namn. |
| `nbt` | `bytes` | Posten som en NBT-compound. |

Returnerar 0 vid framgång.
