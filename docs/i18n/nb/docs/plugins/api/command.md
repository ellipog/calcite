---
title: Kommandoer
description: Funksjonene i gruppen command i calcite_v1.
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
| `spec` | `bytes` | En NBT-compound med `path` (de faste ordene, der det første kan begynne med en egen `/`), `args` (argumentene med tilhørende Brigadier-parsere), `optional_from` (indeksen til det første valgfrie argumentet), `permission` (noden) og `scope` (`region` for spillere, eller `global` hvis konsollen også skal kunne kjøre kommandoen). I tillegg `replace` (en bool, for å ta et navn vanilla har, som krever `whole_world`) og `namespace` (en av pluginens datamapper med små bokstaver, som står foran navnet i stedet for pluginens ID). |

Resultat: [`handle:command`](README.md#handles). Kommandoen.

## command_reply

Svarer den som sendte den aktive kommandoen.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server | ingen | `core` | versjonsuavhengig |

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
| 82 | 1.0 | global, server | `console` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `line` | `str` | Kommandoen uten `/`. |

Returnerer 0 når kallet lykkes.

## command_add

Registrerer en kommando, slik `command_register` gjør, etter at pluginen er lastet inn. Spillerne har den i kommandoene de får neste gang, senest neste tick. Hvis kallet feiler, registreres den ikke. En plugin kan ha 4096 kommandoer.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 301 | 1.21 | global, server | `commands` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_command_add(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `spec` | `bytes` | Kommandoens spesifikasjon, slik `command_register` tar imot den. |

Resultat: [`handle:command`](README.md#handles). Kommandoen.

## command_remove

Tar tilbake en kommando pluginen har registrert. Gir `stale_handle` for en den ikke har.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 302 | 1.21 | global, server | `commands` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_command_remove(uint64_t ctx, uint64_t command);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `command` | [`handle:command`](README.md#handles) | Kommandoen. |

Returnerer 0 når kallet lykkes.

## player_run_command

Kjører en kommando som en spiller, med det spilleren har lov til, ved barrieren. Det er som om spilleren hadde skrevet den, men `command_preprocess` utløses ikke. En kommando som signerer meldingen sin, for eksempel `/msg`, kjøres ikke på en server som krever signaturer. Spilleren har det `player_set_permissions` og operatørlisten ga vedkommende da kommandoen ble bedt om, også om det samme kallet tar det tilbake.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 303 | 1.21 | region, global, server | `player_admin` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_run_command(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `line` | `str` | Kommandoen uten `/`. |

Returnerer 0 når kallet lykkes.

## command_names

Navnene på alle kommandoer som finnes, serverens egne og pluginenes. En plugins kommando er også med etter navnerommet sitt, som `shop:balance`. En kommando dette kallet har lagt til, er med.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 317 | 1.21 | region, global, net, server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-liste med strenger, uten `/`.

## argument_look

Ser på ett argument i en kommando, for en plugin som leser kommandoene sine selv. `read` sier hvor langt Minecrafts leser kommer fra et sted i en tekst og hva den får ut av det, eller hva som er galt og hvor. `suggest` sier hva Minecraft fullfører der, `find` hvilke entiteter, profiler eller hvilket sted det betyr for den som spør, og `test` om et predikat stemmer for en blokk eller en gjenstand. Den endrer ingenting. Om selektorer kan brukes, sier den som kaller, med `selectors` under `by`: serveren sjekker ingen tillatelse. Guiden om kommandoer sier hva du kan spørre om, og hva du får. Returnerer `bad_argument` for et spørsmål eller en type som ikke finnes, `stale_handle` for en entitet eller en verden som er borte, `budget_exceeded` for en tekst på mer enn 32 767 UTF-16-enheter eller en selektor som velger mer enn 65 536 entiteter, og `wrong_phase` der serveren er midt i noe og ikke kan se seg rundt. En native plugin får `unsupported` for `find` av en `game_profile`, som kan måtte vente på svar fra Mojang.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 440 | 1.21 | server | `whole_world` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `ask` | `bytes` | Hva den skal se på, et NBT-compound. |

Resultat: `bytes`. Hva det er, et NBT-compound.
