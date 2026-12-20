---
title: Protokoll og tilkoblinger
description: Funksjonene i gruppen net i calcite_v1.
---

# Protokoll og tilkoblinger

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Råpakker, håndtrykk, egendefinerte datakanaler, konfigurasjonsoppgaver, omtilordning av register-ID-er og avgjørelser ved innlogging. Råpakkefunksjoner er bundet til protokollversjonen.

## packet_intercept

Fanger opp en pakketype som klienten sender eller mottar. Pakkene kommer som `packet`-kall i en net-kontekst. Under innlogging får du `unsupported`. For pakker Calcite håndterer selv, får du `denied`.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 122 | 1.0 | global, bare i innlastingsfasen | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_packet_intercept(uint64_t ctx, uint32_t state, uint32_t direction, uint32_t packet, uint32_t priority, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | Tilkoblingstilstanden. |
| `direction` | [`enum:Direction`](types.md#direction) | Retningen pakken sendes i. |
| `packet` | `u32` | Pakkens ID i denne protokollversjonen. |
| `priority` | [`enum:Priority`](types.md#priority) | Når håndtereren kjører. |

Resultat: [`handle:subscription`](README.md#handles). Abonnementet.

## packet_read

Innholdet i den oppfangede pakken uten lengde og ID.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 123 | 1.0 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_packet_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Innholdet.

## packet_replace

Erstatter innholdet i den oppfangede pakken. For pakker fra serveren får du `denied` hvis klienten svarer med posisjoner i pakkens lister, og `bad_argument` hvis innholdet er større enn 1 MiB.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 124 | 1.0 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_packet_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `data` | `bytes` | Det nye innholdet. |

Returnerer 0 når kallet lykkes.

## packet_cancel

Forkaster den oppfangede pakken. Gir `denied` for håndtrykket og for pakker fra serveren hvis Calcite lagrer innholdet for tilkoblingen eller venter på svar fra klienten.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 125 | 1.0 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_packet_cancel(uint64_t ctx);
```

Returnerer 0 når kallet lykkes.

## packet_send

Sender en pakke pluginen har laget, over en tilkobling.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_packet_send(uint64_t ctx, uint64_t connection, uint32_t state, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | Tilstanden pakken gjelder for. Den må samsvare med tilstanden til tilkoblingen. |
| `packet` | `u32` | Pakkens ID. |
| `data` | `bytes` | Innholdet. |

Returnerer 0 når kallet lykkes.

## handshake_read

Håndtrykket for den aktive tilkoblingen slik klienten sendte det.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 127 | 1.0 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_handshake_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. Innholdet i håndtrykkspakken.

## handshake_replace

Erstatter håndtrykket for den aktive tilkoblingen før Calcite leser det, slik en proxy gjør ved videresending.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 128 | 1.0 | net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_handshake_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `data` | `bytes` | Det nye innholdet. |

Returnerer 0 når kallet lykkes.

## channel_register

Registrerer en egendefinert datakanal som kunngjøres i `minecraft:register`. Nyttelastene på kanalen blir inndata til kallet.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 129 | 1.0 | global, bare i innlastingsfasen | `modded_clients` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_channel_register(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t states);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `channel` | `str` | Kanalens ID. |
| `states` | `u32` | Tilstandene der kanalen er åpen, én bit per `ProtocolState`-verdi. |

Returnerer 0 når kallet lykkes.

## custom_payload_send

Sender en egendefinert nyttelast på en registrert kanal. I regionale og globale kall betyr et vellykket svar at nyttelasten står i kø. Etter et vellykket kall forkaster nettverkslaget nyttelasten hvis tilkoblingen er utdatert, protokolltilstanden er endret til en kanalen ikke støtter, eller klienten ikke har kunngjort kanalen i spilltilstanden.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 130 | 1.0 | region, global, net | `modded_clients` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_custom_payload_send(uint64_t ctx, uint64_t connection, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |
| `channel` | `str` | Kanalens ID. |
| `payload` | `bytes` | Nyttelasten. |

Returnerer 0 når kallet lykkes.

## config_task_register

Registrerer en konfigurasjonsoppgave som alle tilkoblinger kjører før konfigurasjonen avsluttes. Den kan oppdage mods, kontrollere versjoner eller synkronisere registre.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 131 | 1.0 | global, bare i innlastingsfasen | `modded_clients` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_config_task_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `name` | `str` | Oppgavens navn i pluginens navnerom. |

Resultat: [`handle:config_task`](README.md#handles). Oppgaven.

## config_task_finish

Fullfører en konfigurasjonsoppgave for en tilkobling og lar konfigurasjonen fortsette eller kobler fra klienten.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 132 | 1.0 | net | `modded_clients` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_config_task_finish(uint64_t ctx, uint64_t connection, uint64_t task, uint32_t accept, const uint8_t* reason_ptr, size_t reason_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |
| `task` | [`handle:config_task`](README.md#handles) | Oppgaven. |
| `accept` | `bool` | La klienten fortsette. |
| `reason` | `bytes` | Årsaken til avvisningen som en NBT-tekstkomponent, eller tomt. |

Returnerer 0 når kallet lykkes.

## registry_remap

Omtilordner nettverks-ID-ene i et register for én tilkobling når klientens mods nummererer oppføringene annerledes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 133 | 1.0 | net | `modded_clients` | `modded_clients` | versjonsuavhengig |

```c
int32_t calcite_v1_registry_remap(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Tilkoblingen. |
| `registry` | [`enum:Registry`](types.md#registry) | Registeret. |
| `mapping` | `bytes` | Par av `u32`-verdier i little-endian-format med serverens ID først og deretter klientens. |

Returnerer 0 når kallet lykkes.

## auth_complete

Avgjør en innlogging håndtert av en autentiseringsleverandør. Bruk tilkoblingens handle i leverandørkallet. I en senere global callback bruker du innloggingstokenet fra leverandørkallet. Avgjørelsen gjelder bare hvis callbacken lykkes.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 134 | 1.0 | net, global | `auth` | `providers` | versjonsuavhengig |

```c
int32_t calcite_v1_auth_complete(uint64_t ctx, uint64_t connection, uint32_t accept, const uint8_t* profile_ptr, size_t profile_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Den aktive tilkoblingen i net-konteksten eller tokenet for utsatt innlogging i global kontekst. |
| `accept` | `bool` | Slipp spilleren inn. |
| `profile` | `bytes` | En navnløs NBT-compound med `uuid` (tabell med fire heltall), `name` (streng) og `properties` (liste over compounder med strengene `name`, `value` og eventuelt `signature`), eller avvisningens tekstkomponent under `reason`. |

Returnerer 0 når kallet lykkes.

## packet_intercept_for

Slår av eller på én av pluginens avlyttinger av pakker til klienten. Endringen kan gjelde én tilkobling eller alle, også fremtidige. Velger du alle, nullstilles innstillingene per tilkobling. Avlytting er i utgangspunktet på for alle. Under innlasting kan du bare angi startinnstillingen for alle tilkoblinger samlet. I et net-kall gjelder endringen for pakker sendt etter at kallet returnerer, ellers fra starten av neste tick. Gir `bad_handle` hvis abonnementet ikke gjelder pluginens egen avlytting av pakker til klienten eller nøkkelen ikke er et tilkoblingshandle, og `stale_handle` hvis tilkoblingen er borte.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net | `raw_packets` | `raw_packets` | bundet til protokollversjonen |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | En avlytting av pakker til klienten fra `packet_intercept`. |
| `connection` | `u64` | Tilkoblingens handle, eller 0 for alle tilkoblinger. |
| `on` | `bool` | Om pakkene skal fanges opp. |

Returnerer 0 når kallet lykkes.
