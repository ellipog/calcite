---
title: Kommandon
description: Funktionerna i calcite_v1 i gruppen command.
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
| `spec` | `bytes` | En NBT-compound: `path`, de literala orden, där det första får börja med ett eget `/`; `args`, argumenten med deras Brigadier-tolkar; `optional_from`, index för det första valfria; `permission`, noden; och `scope`, `region` för spelare eller `global` även för konsolen. Dessutom `replace` (en bool, för att ta ett namn som vanilla har, vilket kräver `whole_world`) och `namespace` (en av pluginens datamappar med små bokstäver, som står före namnet i stället för pluginens id). |

Resultat: [`handle:command`](README.md#handles). Kommandot.

## command_reply

Svarar avsändaren av det aktuella kommandot.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server | ingen | `core` | versionstålig |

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
| 82 | 1.0 | global, server | `console` | `core` | versionstålig |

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
| 301 | 1.21 | global, server | `commands` | `core` | versionstålig |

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
| 302 | 1.21 | global, server | `commands` | `core` | versionstålig |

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
| 303 | 1.21 | region, global, server | `player_admin` | `core` | versionstålig |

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
| 317 | 1.21 | region, global, net, server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultat: `bytes`. En NBT-lista med strängar, utan `/`.

## argument_look

Tittar på ett argument i ett kommando, för en plugin som läser sina kommandon själv. `read` säger hur långt Minecrafts läsare kommer från en plats i en text och vad den får ut av det, eller vad som är fel och var. `suggest` säger vad Minecraft fyller i där, `find` vilka entiteter, profiler eller vilken plats det betyder för den som frågar, och `test` om ett predikat stämmer för ett block eller ett föremål. Den ändrar ingenting. Om selektorer får användas säger den som anropar, med `selectors` under `by`: servern kontrollerar ingen behörighet. Guiden om kommandon säger vad du kan fråga om och vad du får. Returnerar `bad_argument` för en fråga eller en typ som inte finns, `stale_handle` för en entitet eller en värld som är borta, `budget_exceeded` för en text på mer än 32 767 UTF-16-enheter eller en selektor som väljer mer än 65 536 entiteter, och `wrong_phase` där servern är mitt i något och inte kan se sig om. En native plugin får `unsupported` för `find` av en `game_profile`, som kan behöva vänta på svar från Mojang.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 440 | 1.21 | server | `whole_world` | `core` | versionstålig |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `ask` | `bytes` | Vad den ska titta på, en NBT-compound. |

Resultat: `bytes`. Vad det är, en NBT-compound.
