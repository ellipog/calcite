---
title: Virtuelle objekter
description: Vis hologrammer, falske blokker og andre objekter til utvalgte spillere uten å endre verdenen.
---

# Virtuelle objekter

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Objekter som bare finnes som pakker og vises til utvalgte spillere.

## virtual_create

Oppretter et objekt som bare finnes som pakker. Ingen ser det ennå. Gir `not_found` for en verden serveren ikke har, `wrong_phase` i et `mob_ai`-kall, og `denied` når pluginen har brukt opp sine 4096 objekter eller alle plugins til sammen har brukt opp de 128 MiB de deler.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 110 | 1.0 | region, global, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_virtual_create(uint64_t ctx, uint32_t kind, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `kind` | [`enum:VirtualKind`](types.md#virtualkind) | Objekttypen. |
| `spec` | `bytes` | Innholdet som en NBT-compound i formatet som guiden for virtuelle objekter angir for denne typen. |

Resultat: [`handle:virtual_object`](README.md#handles). Objektet.

## virtual_update

Endrer et objekt som bare finnes som pakker, og sender det på nytt til spillerne som ser det. Felt du utelater, beholder verdien sin. Unntaket er dialoger, der hele spesifikasjonen erstattes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 111 | 1.0 | region, global, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_virtual_update(uint64_t ctx, uint64_t object, const uint8_t* spec_ptr, size_t spec_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Objektet. |
| `spec` | `bytes` | De endrede feltene som en NBT-compound. |

Returnerer 0 når kallet lykkes.

## virtual_show

Viser en spiller et objekt som bare finnes som pakker. Å vise det på nytt har ingen virkning. Gir `denied` når grensen for hva én spiller kan se, er nådd, eller for en dialog en annen spiller ser på.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 112 | 1.0 | region, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_virtual_show(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Objektet. |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Returnerer 0 når kallet lykkes.

## virtual_hide

Skjuler et objekt som bare finnes som pakker, for en spiller.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 113 | 1.0 | region, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_virtual_hide(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Objektet. |
| `player` | [`handle:player`](README.md#handles) | Spilleren i denne regionen. |

Returnerer 0 når kallet lykkes.

## virtual_destroy

Ødelegger et objekt som bare finnes som pakker, og fjerner det for alle spillere som ser det.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 114 | 1.0 | region, global, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_virtual_destroy(uint64_t ctx, uint64_t object);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Objektet. |

Returnerer 0 når kallet lykkes.

## pause_dialog_set

Angir dialogen denne pluginen viser fra pauseskjermen for spillere som blir med fra nå av, eller fjerner den. Klienten åpner den selv, fra en knapp med dialogens `external_title` eller med hurtighandlingstasten. Er det andre dialoger der, fra datapakker eller andre pluginer, fører én knapp til alle. Angi den i `server_started`, før noen kan bli med, og på nytt etter en direkte omlasting, som fjerner den. Returnerer `bad_argument` for en dialog vanilla ikke kan lese, og `wrong_phase` mens serveren starter, før verdenen har registrene sine.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 512 | 1.136 | global, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_pause_dialog_set(uint64_t ctx, const uint8_t* dialog_ptr, size_t dialog_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `dialog` | `bytes` | Dialogen, som et NBT-compound uten navn med feltene en dialog i en datapakke har, eller tom for ingen. |

Returnerer 0 når kallet lykkes.

## dialog_show

Viser en spiller en dialog slik vanilla har dem, i stedet for en som allerede er åpen. Pluginen får ikke vite hva spilleren klikker på: Knappene gjør det dialogen sier, som å kjøre en kommando som spilleren. Bruk en `dialog` fra `virtual_create` for å få svar. Returnerer `bad_argument` for en dialog vanilla ikke kan lese.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 513 | 1.136 | region, server, live | `virtual` | `virtual` | versjonsuavhengig |

```c
int32_t calcite_v1_dialog_show(uint64_t ctx, uint64_t player, const uint8_t* dialog_ptr, size_t dialog_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren, i denne regionen. |
| `dialog` | `bytes` | Dialogen, som et NBT-compound uten navn med feltene en dialog i en datapakke har. |

Returnerer 0 når kallet lykkes.
