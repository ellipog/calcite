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
| `spec` | `bytes` | En NBT-compound med `path` (de faste ordene, der det første kan begynne med en egen `/`), `args` (argumentene med tilhørende Brigadier-parsere), `optional_from` (indeksen til det første valgfrie argumentet), `permission` (noden) og `scope` (`region` for spillere, `global` hvis konsollen også skal kunne kjøre kommandoen, eller `live` for begge, kjørt av pluginens live-instans). I tillegg `replace` (en bool, for å ta et navn vanilla har), `replace_calcite` (det samme for et av Calcites egne; begge krever `whole_world`) og `namespace` (en av pluginens datamapper med små bokstaver, som står foran navnet i stedet for pluginens ID). Fra 1.900 også `joins`, en bool, for en del av en kommando som vanilla eller en annen plugin har: med stien `team` og `shop` er `/team shop` pluginens, og resten av `/team` er som før, for de samme folkene. Det krever også `whole_world`. Du kan også ta med `help`, valgfri ren tekst for `/help` på opptil åtte linjer og 2048 byte i UTF-8. Av kontrolltegnene i C0 og C1 er bare linjeskiftet LF tillatt. Tabulatortegn, DEL og paragraftegnet (`U+00A7`) som innleder fargekoder, er forbudt. `@command` sjekker hjelpeteksten når pluginen bygges. Verten sjekker den når kommandoen registreres. |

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

## command_add

Registrerer en kommando, slik `command_register` gjør, etter at pluginen er lastet inn. Spillerne har den i kommandoene de får neste gang, senest neste tick. Hvis kallet feiler, registreres den ikke. En plugin kan ha 4096 kommandoer.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1501 | 1.900 | global, server, live | `commands` | `core` | versjonsuavhengig |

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
| 1502 | 1.900 | global, server, live | `commands` | `core` | versjonsuavhengig |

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
| 1503 | 1.900 | region, global, server, live | `player_admin` | `core` | versjonsuavhengig |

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
| 1517 | 1.900 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-liste med strenger, uten `/`.

## command_run_now

Kjører en kommando som konsollen, en entitet eller en kommandoblokk før funksjonen returnerer, etter alt kallet har gjort så langt, slik at neste kall leser det som kom av den. Det blir stående selv om kallet feiler etterpå. `command_preprocess` utløses ikke. Mens en kommando kjører, som i en av pluginens egne eller i en hendelse den utløste, går denne inn i køen til den, som i spillet: Den kjører når kallet og det som ble gitt før den, er over, `later` er `command`, og `known` sier om det er en kommando de har. Med `hears` venter den ikke på det. Ellers: Kan den ikke kjøre ennå, legges den i kø slik `command_run_console` gjør, og `later` sier hvorfor: `heard`, en plugin lytter til noe kommandoen kan utløse, og serveren kaller ingen plugin mens kallet til en annen pågår; `before`, en kommando gitt før den venter fortsatt; `packets`, en plugin fanger opp det klientene sendes; `busy`, serveren er midt i noe; `plugin`, kommandoen er en annen plugins; eller `native`, den som kaller, er en native plugin. En linje som ikke kan leses, kjøres ikke, ingen får vite noe, og `fault` sier hva som er galt med den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1522 | 1.900 | server | `console` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_command_run_now(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `from` | `bytes` | Hvem som kjører den, et NBT-compound. Tomt er konsollen. `entity`, et håndtak, er en entitet, og en gruvevogn med kommandoblokk kjører den som en slik. `block`, en posisjon, og `world`, et håndtak, er en kommandoblokk. `at`, tre doubler, `yaw`, `pitch`, `world` og `level`, 0 til 4, endrer hvor konsollen eller en entitet kjører den og hva den har lov til. Med `hears` 1 kommer det kommandoen sier, tilbake i `said`, og ingen andre får det. Fra 1.900 kjører en linje med `/function` funksjonen slik spillets egen kode kaller en, når `as_is` er 1: ingen spør om de får bruke `/function`, kommandoene kjører uansett hva de får gjøre selv, og de får vite hva kommandoene sier, men en `@` i en av dem virker bare hvis de får bruke den. |
| `line` | `str` | Kommandoen uten `/`. |

Resultat: `bytes`. Et NBT-compound. `fault` hvis linjen ikke kan leses, spillets egne ord på engelsk og hvor i linjen det er, med `known` 1. `later` hvis den er lagt i kø, og `known` sammen med den hvis den er `command`. Ellers `known`, om det er en kommando de har, `success` og `result`, det som kom av den, og med `hears` også `said`, en liste over tekstkomponenter.

## player_run_command_now

Kjører en kommando som en spiller, med det spilleren har lov til, før funksjonen returnerer, slik `command_run_now` gjør for konsollen. Kan den ikke kjøre ennå, legges den i kø slik `player_run_command` gjør, og `later` sier hvorfor.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1523 | 1.900 | server | `player_admin` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_run_command_now(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `line` | `str` | Kommandoen uten `/`. |

Resultat: `bytes`. Som for `command_run_now`, uten `said`.

## argument_look

Ser på ett argument i en kommando, for en plugin som leser kommandoene sine selv. `read` sier hvor langt Minecrafts leser kommer fra et sted i en tekst og hva den får ut av det, eller hva som er galt og hvor. `suggest` sier hva Minecraft fullfører der, `find` hvilke entiteter, profiler eller hvilket sted det betyr for den som spør, og `test` om et predikat stemmer for en blokk eller en gjenstand. Den endrer ingenting. Om selektorer kan brukes, sier den som kaller, med `selectors` under `by`: serveren sjekker ingen tillatelse. Guiden om kommandoer sier hva du kan spørre om, og hva du får. Returnerer `bad_argument` for et spørsmål eller en type som ikke finnes, `stale_handle` for en entitet eller en verden som er borte, `budget_exceeded` for en tekst på mer enn 32 767 UTF-16-enheter eller en selektor som velger mer enn 65 536 entiteter, og `wrong_phase` der serveren er midt i noe og ikke kan se seg rundt. En native plugin får `unsupported` for `find` av en `game_profile`, som kan måtte vente på svar fra Mojang.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1640 | 1.900 | server | `whole_world` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `ask` | `bytes` | Hva den skal se på, et NBT-compound. |

Resultat: `bytes`. Hva det er, et NBT-compound.

## command_turn

Mens en kommando kjører, får køen til å kalle pluginen tilbake når den kommer dit, etter det som ble gitt før: et kall for en kommando der input har `turn`, tallet, og `command` er tom. Slik holder en plugin som kjører sin egen kommando, spillets rekkefølge. Usant hvis ingen kommando kjører, og da skjer ingenting.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1660 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_command_turn(uint64_t ctx, int64_t number, uint32_t* out);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `number` | `i64` | Det kallet får, som pluginen kjenner det igjen på. |

Resultat: `bool`. Om en kommando kjører og har det nå.

## command_check

Om en linje kunne vært kjørt: om den som ville kjørt den, har kommandoen det første ordet er navnet på, og hva som er galt med resten, slik `command_run_now` ville sett det. Ingenting kjøres, og ingen får vite noe.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 1661 | 1.900 | server | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_command_check(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `from` | `bytes` | Hvem som ville kjørt den, som for `command_run_now`, eller `player`, et håndtak, for en spiller. |
| `line` | `str` | Kommandoen uten `/`. |

Resultat: `bytes`. Et NBT-compound: `known`, om de har den, og `fault`, hva som er galt med linjen, hvis den ikke kan leses. Finnes ikke kommandoen, eller er den bare halv, er `unknown` tekstkomponenten de ville fått.
