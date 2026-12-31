---
title: Kommandon
description: Lägg till kommandon med argument, svara den som skrev dem och kör konsolkommandon.
---

# Kommandon

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Brigadier-kommandoträd som registreras vid laddningen, svar till avsändare och konsolkommandon.

## command_register

Registrerar ett kommandoträd. Värden skickar det till klienterna inuti vanillas träd, filtrerat efter behörighet, så att det kompletterar och kontrollerar argument som vanillas gör.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, bara laddningsfasen | `commands` | `core` | versionstålig |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `spec` | `bytes` | En NBT-compound: `path`, de literala orden, där det första får börja med ett eget `/`; `args`, argumenten med deras Brigadier-tolkar; `optional_from`, index för det första valfria; `permission`, noden; och `scope`, `region` för spelare, `global` även för konsolen, eller `live` för båda, körd av pluginens liveinstans. Dessutom `replace` (en bool, för att ta ett namn som vanilla har), `replace_calcite` (samma sak för ett av Calcites egna; båda kräver `whole_world`) och `namespace` (en av pluginens datamappar med små bokstäver, som står före namnet i stället för pluginens id). Från 1.900 också `joins`, en bool, för en del av ett kommando som vanilla eller en annan plugin har: med sökvägen `team` och `shop` är `/team shop` pluginens, och resten av `/team` är som förut, för samma personer. Det kräver också `whole_world`. Du kan också ange `help`, valfri oformaterad text för `/help` på upp till åtta rader och 2048 byte i UTF-8. Av styrtecknen i C0 och C1 är bara radmatningen LF tillåten. Tabbar, DEL och paragraftecknet (`U+00A7`) som inleder färgkoder är förbjudna. `@command` kontrollerar hjälptexten när pluginen byggs. Värden kontrollerar den när kommandot registreras. |

Resultat: [`handle:command`](README.md#handles). Kommandot.

## command_reply

Svarar avsändaren av det aktuella kommandot.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `text` | `bytes` | Svaret, som en NBT-textkomponent. |
| `failure` | `bool` | Visa det som ett misslyckande, i rött, som vanillas fel. |

Returnerar 0 vid framgång.

## command_run_console

Kör ett kommando som konsolen, vid barriären.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global, server, live | `console` | `core` | versionstålig |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `line` | `str` | Kommandot, utan `/`. |

Returnerar 0 vid framgång.

## command_add

Registrerar ett kommando, som `command_register` gör, efter att pluginen har lästs in. Spelarna har det i kommandona de skickas nästa gång, senast nästa tick. Om anropet kraschar registreras det inte. En plugin kan ha 4096 kommandon.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1501 | 1.900 | global, server, live | `commands` | `core` | versionstålig |

```c
int32_t calcite_v1_command_add(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `spec` | `bytes` | Kommandots spec, som `command_register` tar den. |

Resultat: [`handle:command`](README.md#handles). Kommandot.

## command_remove

Tar tillbaka ett kommando som pluginen har registrerat. Ger `stale_handle` för ett som den inte har.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1502 | 1.900 | global, server, live | `commands` | `core` | versionstålig |

```c
int32_t calcite_v1_command_remove(uint64_t ctx, uint64_t command);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `command` | [`handle:command`](README.md#handles) | Kommandot. |

Returnerar 0 vid framgång.

## player_run_command

Kör ett kommando som en spelare, med det spelaren får göra, vid barriären. Det är som om spelaren hade skrivit det, men `command_preprocess` utlöses inte. Ett kommando som signerar sitt meddelande, till exempel `/msg`, körs inte på en server som kräver signaturer. Spelaren har det som `player_set_permissions` och operatörslistan gav när kommandot begärdes, även om samma anrop tar tillbaka det.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1503 | 1.900 | region, global, server, live | `player_admin` | `core` | versionstålig |

```c
int32_t calcite_v1_player_run_command(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `line` | `str` | Kommandot, utan `/`. |

Returnerar 0 vid framgång.

## command_names

Namnen på alla kommandon som finns, serverns egna och pluginens. Ett plugins kommando finns också med efter sin namnrymd, som `shop:balance`. Ett kommando som det här anropet har lagt till är med.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1517 | 1.900 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-lista med strängar, utan `/`.

## command_run_now

Kör ett kommando som konsolen, en entitet eller ett kommandoblock innan funktionen returnerar, efter allt anropet har gjort hittills, så att nästa anrop läser vad som kom av det. Det står kvar även om anropet misslyckas efteråt. `command_preprocess` utlöses inte. Medan ett kommando körs, som i ett av pluginens egna eller i en händelse som det utlöste, går detta in i dess kö, som i spelet: det körs när anropet och det som gavs före det är över, `later` är `command`, och `known` säger om det är ett kommando de har. Med `hears` väntar det inte på det. Annars: Kan det inte köras än läggs det i kö som `command_run_console` gör, och `later` säger varför: `heard`, en plugin lyssnar på något som kommandot kan utlösa, och servern anropar ingen plugin medan en annans anrop pågår; `before`, ett kommando som gavs före det väntar fortfarande; `packets`, en plugin fångar upp det klienterna skickas; `busy`, servern är mitt i något; `plugin`, kommandot är en annan plugins; eller `native`, den som anropar är en native plugin. En rad som inte kan läsas körs inte, ingen får veta något, och `fault` säger vad som är fel med den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1522 | 1.900 | server | `console` | `core` | versionstålig |

```c
int32_t calcite_v1_command_run_now(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `from` | `bytes` | Vem som kör det, en NBT-compound. Tom är konsolen. `entity`, ett handtag, är en entitet, och en gruvvagn med kommandoblock kör det som en sådan. `block`, en position, och `world`, ett handtag, är ett kommandoblock. `at`, tre doubler, `yaw`, `pitch`, `world` och `level`, 0 till 4, ändrar var konsolen eller en entitet kör det och vad den får göra. Med `hears` 1 kommer det kommandot säger tillbaka i `said`, och ingen annan får det. Från 1.900 kör en rad med `/function` funktionen så som spelets egen kod anropar en när `as_is` är 1: ingen frågar om de får använda `/function`, funktionens kommandon körs oavsett vad de själva får göra, och de får veta vad kommandona säger, men ett `@` i ett av dem fungerar bara om de får använda det. |
| `line` | `str` | Kommandot, utan `/`. |

Resultat: `bytes`. En NBT-compound. `fault` om raden inte kan läsas, spelets egna ord på engelska och var i raden det är, med `known` 1. `later` om det ligger i kö, och med den `known` om den är `command`. Annars `known`, om det är ett kommando de har, `success` och `result`, vad som kom av det, och med `hears` även `said`, en lista med textkomponenter.

## player_run_command_now

Kör ett kommando som en spelare, med det spelaren får göra, innan funktionen returnerar, som `command_run_now` gör för konsolen. Kan det inte köras än läggs det i kö som `player_run_command` gör, och `later` säger varför.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1523 | 1.900 | server | `player_admin` | `core` | versionstålig |

```c
int32_t calcite_v1_player_run_command_now(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `line` | `str` | Kommandot, utan `/`. |

Resultat: `bytes`. Som för `command_run_now`, utan `said`.

## argument_look

Tittar på ett argument i ett kommando, för en plugin som läser sina kommandon själv. `read` säger hur långt Minecrafts läsare kommer från en plats i en text och vad den får ut av det, eller vad som är fel och var. `suggest` säger vad Minecraft fyller i där, `find` vilka entiteter, profiler eller vilken plats det betyder för den som frågar, och `test` om ett predikat stämmer för ett block eller ett föremål. Den ändrar ingenting. Om selektorer får användas säger den som anropar, med `selectors` under `by`: servern kontrollerar ingen behörighet. Guiden om kommandon säger vad du kan fråga om och vad du får. Returnerar `bad_argument` för en fråga eller en typ som inte finns, `stale_handle` för en entitet eller en värld som är borta, `budget_exceeded` för en text på mer än 32 767 UTF-16-enheter eller en selektor som väljer mer än 65 536 entiteter, och `wrong_phase` där servern är mitt i något och inte kan se sig om. En native plugin får `unsupported` för `find` av en `game_profile`, som kan behöva vänta på svar från Mojang.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1640 | 1.900 | server | `whole_world` | `core` | versionstålig |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `ask` | `bytes` | Vad den ska titta på, en NBT-compound. |

Resultat: `bytes`. Vad det är, en NBT-compound.

## command_turn

Medan ett kommando körs, låter dess kö anropa pluginen tillbaka när den kommer dit, efter det som gavs före: ett anrop för ett kommando vars input har `turn`, talet, och en tom `command`. Så håller en plugin som kör ett eget kommando spelets ordning. Falskt om inget kommando körs, och då händer inget.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1660 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_command_turn(uint64_t ctx, int64_t number, uint32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `number` | `i64` | Det anropet får, som pluginen känner igen det på. |

Resultat: `bool`. Om ett kommando körs och har det nu.

## command_check

Om en rad skulle kunna köras: om den som skulle köra den har kommandot som det första ordet är namnet på, och vad som är fel med resten, som `command_run_now` skulle se det. Inget körs och ingen får veta något.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1661 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_command_check(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `from` | `bytes` | Vem som skulle köra det, som för `command_run_now`, eller `player`, ett handtag, för en spelare. |
| `line` | `str` | Kommandot, utan `/`. |

Resultat: `bytes`. En NBT-compound: `known`, om de har det, och `fault`, vad som är fel med raden, om den inte kan läsas. Finns inte kommandot, eller är det bara halvt, är `unknown` textkomponenten de skulle få.
