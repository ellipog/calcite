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
| `spec` | `bytes` | En NBT-compound: `path`, de literala orden, där det första får börja med ett eget `/`; `args`, argumenten med deras Brigadier-tolkar; `optional_from`, index för det första valfria; `permission`, noden; och `scope`, `region` för spelare, `global` även för konsolen, eller `live` för båda, körd av pluginens liveinstans. Dessutom `replace` (en bool, för att ta ett namn som vanilla har, vilket kräver `whole_world`). Du kan också ange `help`, valfri oformaterad text för `/help` på upp till åtta rader och 2048 byte i UTF-8. Av styrtecknen i C0 och C1 är bara radmatningen LF tillåten. Tabbar, DEL och paragraftecknet (`U+00A7`) som inleder färgkoder är förbjudna. `@command` kontrollerar hjälptexten när pluginen byggs. Värden kontrollerar den när kommandot registreras. |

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
