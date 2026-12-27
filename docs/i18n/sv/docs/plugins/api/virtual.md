---
title: Virtuella objekt
description: Visa hologram, falska block och andra objekt för utvalda spelare utan att ändra världen.
---

# Virtuella objekt

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Objekt som bara finns i paket och visas för utvalda spelare.

## virtual_create

Skapar ett objekt som bara finns i paket, och som inte visas för någon ännu. Returnerar `not_found` för en värld som servern inte har, `wrong_phase` i ett `mob_ai`-anrop, och `denied` utöver pluginens 4096 objekt eller de 128 MiB som alla pluginers objekt delar.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 110 | 1.0 | region, global, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_virtual_create(uint64_t ctx, uint32_t kind, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `kind` | [`enum:VirtualKind`](types.md#virtualkind) | Vad det är. |
| `spec` | `bytes` | Dess innehåll som en NBT-compound, i den form som guiden om virtuella objekt anger för dess typ. |

Resultat: [`handle:virtual_object`](README.md#handles). Objektet.

## virtual_update

Ändrar ett objekt som bara finns i paket, och skickar det igen till de spelare som ser det. Fält som utelämnas förblir som de var, utom för en dialog, vars hela spec ersätts.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 111 | 1.0 | region, global, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_virtual_update(uint64_t ctx, uint64_t object, const uint8_t* spec_ptr, size_t spec_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Objektet. |
| `spec` | `bytes` | De ändrade fälten, som en NBT-compound. |

Returnerar 0 vid framgång.

## virtual_show

Visar ett objekt som bara finns i paket för en spelare. Att visa det igen gör ingenting. Returnerar `denied` utöver vad en spelare får se, eller för en dialog som en annan spelare tittar på.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 112 | 1.0 | region, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_virtual_show(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Objektet. |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Returnerar 0 vid framgång.

## virtual_hide

Döljer ett objekt som bara finns i paket för en spelare.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 113 | 1.0 | region, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_virtual_hide(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Objektet. |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |

Returnerar 0 vid framgång.

## virtual_destroy

Förstör ett objekt som bara finns i paket, och tar bort det från varje spelare som ser det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 114 | 1.0 | region, global, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_virtual_destroy(uint64_t ctx, uint64_t object);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Objektet. |

Returnerar 0 vid framgång.
