---
title: Inventarer og items
description: Funksjonene i gruppen inventory i calcite_v1.
---

# Inventarer og items

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Inventarer via handles, virtuelle beholdere og stabler med items i NBT-format.

## inventory_size

Hvor mange plasser et inventar har.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventaret. |

Returnerer antallet. Antall plasser i inventaret.

## inventory_get

Itemstabelen på en plass.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventaret. |
| `slot` | `u32` | Plassen. |

Resultat: `bytes`. Itemstabelen som NBT, eller tomt for en ledig plass.

## inventory_set

Legger en itemstabel på en plass.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region | `world_write` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventaret. |
| `slot` | `u32` | Plassen. |
| `item` | `bytes` | Itemstabelen som NBT, eller tomt for å tømme plassen. |

Returnerer 0 når kallet lykkes.

## inventory_open_virtual

Legger åpning av en virtuell kiste, ambolt eller trakt i kø. Det trengs ingen fysisk blokk. Klikk utløser `inventory_click` uten å flytte items.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |
| `menu` | [`handle:registry_entry`](README.md#handles) | Menytypen. |
| `title` | `bytes` | Tittelen som en NBT-tekstkomponent. |

Resultat: [`handle:inventory`](README.md#handles). Beholderens inventar. Du kan skrive til det under dette kallet.

## item_make

Lager en itemstabel og sjekker datakomponentene mot de tilhørende kodekene.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net, storage | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | Itemet. |
| `count` | `i32` | Størrelsen på stabelen. |
| `components` | `bytes` | En NBT-compound med endringer i datakomponentene, eller tomt. |

Resultat: `bytes`. Itemstabelen som NBT.

## item_component

Én datakomponent i en itemstabel. Bruker standardverdien til itemet hvis stabelen ikke endrer komponenten.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net, storage | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `stack` | `bytes` | Itemstabelen som NBT. |
| `component` | [`handle:registry_entry`](README.md#handles) | Typen datakomponent. |

Resultat: `bytes`. Verdien til komponenten som NBT, eller tomt hvis komponenten mangler i stabelen.

## inventory_track_virtual

Begynn å følge en virtuell meny én gang i kallet som åpner den. Bare eieren mottar varsler fra `virtual_menu`. Vent på `opened` før du redigerer eller lukker visningen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 218 | 1.4 | region | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_track_virtual(uint64_t ctx, uint64_t inventory, int64_t key, int64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventaret som `inventory_open_virtual` returnerte. |
| `key` | `i64` | Et tall som programtillegget velger. Det kan være null eller større. |

Resultat: `i64`. Et positivt visningsnummer for denne spilleren, bare gyldig til serveren stopper.

## inventory_edit_virtual

Rediger en kopi av plassene som vises i den åpne menyen din. Endringene trer i kraft samlet hvis kallet lykkes og samme visning fortsatt er åpen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 219 | 1.4 | region | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_edit_virtual(uint64_t ctx, uint64_t player, int64_t view, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som ser på menyen i denne regionen. |
| `view` | `i64` | Visningsnummeret som `inventory_track_virtual` returnerte. |

Resultat: [`handle:inventory`](README.md#handles). En redigerbar kopi som bare er gyldig under dette kallet. Skriving med `inventory_set` krever `world_write`.

## inventory_close_virtual

Legger en forespørsel om å lukke den åpne menyen din i kø. Menyen lukkes bare hvis kallet lykkes og samme visning fortsatt er åpen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 220 | 1.4 | region | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_inventory_close_virtual(uint64_t ctx, uint64_t player, int64_t view);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren som ser på menyen i denne regionen. |
| `view` | `i64` | Visningsnummeret som `inventory_track_virtual` returnerte. |

Returnerer 0 når kallet lykkes.
