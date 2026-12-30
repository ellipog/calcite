---
title: Kommandoer
description: Legg til kommandoer med argumenter, svar den som skrev dem, og kjør konsollkommandoer.
---

# Kommandoer

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Brigadier-kommandotrær registrert ved innlasting, svar til avsendere og konsollkommandoer.

## command_register

Registrerer et kommandotre. Hosten sender det til klientene som en del av vanillas tre, filtrert etter tillatelser. Det gir samme fullføring og argumentkontroll som i vanilla.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, bare i innlastingsfasen | `commands` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `spec` | `bytes` | En NBT-compound med `path` (de faste ordene, der det første kan begynne med en egen `/`), `args` (argumentene med tilhørende Brigadier-parsere), `optional_from` (indeksen til det første valgfrie argumentet), `permission` (noden) og `scope` (`region` for spillere, `global` hvis konsollen også skal kunne kjøre kommandoen, eller `live` for begge, kjørt av pluginens live-instans). I tillegg `replace` (en bool, for å ta et navn vanilla har, som krever `whole_world`). Du kan også ta med `help`, valgfri ren tekst for `/help` på opptil åtte linjer og 2048 byte i UTF-8. Av kontrolltegnene i C0 og C1 er bare linjeskiftet LF tillatt. Tabulatortegn, DEL og paragraftegnet (`U+00A7`) som innleder fargekoder, er forbudt. `@command` sjekker hjelpeteksten når pluginen bygges. Verten sjekker den når kommandoen registreres. |

Resultat: [`handle:command`](README.md#handles). Kommandoen.

## command_reply

Svarer den som sendte den aktive kommandoen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `text` | `bytes` | Svaret som en NBT-tekstkomponent. |
| `failure` | `bool` | Vis svaret som en feil i rødt, slik vanilla viser feil. |

Returnerer 0 når kallet lykkes.

## command_run_console

Kjører en kommando som konsollen ved barrieren.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global, server, live | `console` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `line` | `str` | Kommandoen uten `/`. |

Returnerer 0 når kallet lykkes.
