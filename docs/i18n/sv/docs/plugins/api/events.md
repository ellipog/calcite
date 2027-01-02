---
title: Händelser
description: Alla händelser en plugin kan hantera, till exempel att en spelare ansluter eller ett block slås sönder, med fälten och om de kan avbrytas.
---

# Händelser

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Prenumerera en gång per händelse och prioritet med `event_subscribe`. För `CallKind.event` är återanropets mål händelsens id. Om pluginen prenumererar på händelsen med flera prioriteter håller de låga 32 bitarna fortfarande id:t och de höga 32 bitarna prioriteten plus ett. Inom en prioritet körs pluginer i beroendeordning, och sedan efter id. SDK:n kör matchande hanterare i ordningen för pluginens fält.

Hanteraren läser fälten med `invocation_input`, en NBT-compound med fältnamn som nycklar, ändrar ändringsbara fält med `event_set_field`, och avbryter en händelse som kan avbrytas med `event_cancel`. Ett avbrott stoppar inte utskicket. Senare hanterare kan ångra det fram till `observe`, som är skrivskyddad.

Fälttyper motsvarar NBT-taggar: heltal, flyttal och bools motsvarar sina taggar (en bool som en byte), handtag motsvarar longs, `str` en sträng, `text` en textkomponent, `item` en compound för en föremålsstack, `nbt` en compound, `block_pos` en int-array med 3, `vec3` en lista med 3 doubles, och `list:` en lista. Ett valfritt fält utelämnas när det saknar värde.

## status_ping

En klient pingade serverlistan. Att ändra fälten ändrar svaret, och sedan 1.193 stänger avbrytning anslutningen utan svar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nej | Anslutningen som pingar. |
| `protocol` | `u32` | ja | Protokollversionen som klienten sa att den talar; att ändra den sätter protokollnumret i statussvaret. |
| `motd` | `text` | ja | Dagens meddelande. |
| `online` | `i32` | ja | Antalet spelare som visas. |
| `max_players` | `i32` | ja | Det maximala antalet som visas. |
| `version_name` | `str` | ja | Versionsnamnet som visas. |
| `sample` | `list:str` | ja | Namnen som en klient visar under pekaren på spelarantalet. De första 100 skickas, på upp till 256 byte var. |
| `hide_players` | `bool` | ja | Om antalen och namnen ska utelämnas, så att klienterna visar `???`. |
| `icon` | `str` | ja | En ikon som visas i stället för serverns egen: en PNG på 64 × 64 i base64. Den utelämnas tills en hanterare ger en. En tom visar ingen, och en som inte är base64 eller är över 64 KiB ändrar ingenting. Valfritt. |
| `contact` | `str` | ja | Hur man når dem som driver servern, `status-contact-details` i `server.properties`. Tom för ingen, och en på över 1 KiB ändrar inget. Tillagt i Calcite 1.193. |

## pre_auth

En klient började logga in, före autentiseringen. Att avbryta avvisar den med orsaken.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | net | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nej | Anslutningen. |
| `name` | `str` | nej | Namnet som klienten angav. |
| `address` | `str` | nej | Klientens adress, eller den vidarebefordrade bakom en proxy. |
| `reason` | `text` | ja | Varför den avvisas, om den är avbruten. |

## configuration_start

En anslutning gick in i konfigurationstillståndet, efter inloggning eller när den skickades tillbaka dit.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | net | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nej | Anslutningen. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |

## player_join

En spelare anslöt och är i världen. Spelare som förts över av en hot restart får `hot_restart_adopt` i stället.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `message` | `text` | ja | Anslutningsmeddelandet, utelämnat för att inte skicka något. Valfritt. |
| `to_player` | `bool` | ja | Skickas aldrig. Sätt den till true för att meddelandet också ska gå till spelaren som anslöt, som annars inte får det, som i vanilla. Sedan 1.193. Valfritt. |

## player_quit

En spelare lämnade.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `message` | `text` | ja | Meddelandet om att spelaren lämnat, utelämnat för att inte skicka något. Valfritt. |
| `cause` | [`enum:QuitCause`](types.md#quitcause) | nej | Varför sessionen avslutades. Sedan 1.99. |
| `kicked` | `bool` | nej | Om spelaren lämnar för att någon sparkade ut spelaren. Utelämnas annars. Sedan 1.193. Valfritt. |

## player_kick

En spelare sparkas ut. Att avbryta behåller spelaren.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `reason` | `text` | ja | Orsaken som spelaren ser. |
| `by_plugin` | `bool` | nej | Om en plugin bad om det med `player_kick`, och inte `/kick`. Sedan 1.193. |
| `leave_message` | `text` | ja | Det alla andra får veta när spelaren lämnar. Medan en plugin som följer Paper körs är namnet i den utan något att klicka på, som där. Utelämnas det får ingen veta något. Sedan 1.193. Valfritt. |
| `cause` | `str` | nej | Varför: `command` för `/kick`, `plugin`, `ban` för `/ban`, `ip_ban` för `/ban-ip`, `whitelist` när de inte står på en vitlista som upprätthålls, `idle` när de inte har gjort något på för länge, eller `flying`, när servern sparkar ut någon som svävar för länge. Alla utom de två första kommer bara medan en plugin med `whole_world` är laddad. Sedan 1.193. Valfritt. |

## player_move_block

En spelare rörde sig in i ett annat block. Lyssnarna tillfrågas bara om förflyttningar som servern godtar. Att avbryta får servern att avvisa förflyttningen på samma sätt som den själv avvisar en: spelaren korrigeras tillbaka, hastigheten nollställs, och det förflyttningen redan orsakat före avvisningen (omskickat stöd, stegljud, spelhändelser, hopp, nollställt fall, chunkar som lästs in för att kontrollera den) står kvar, som för varje avvisad förflyttning.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `from` | `block_pos` | nej | Blocket spelaren lämnade. |
| `to` | `block_pos` | nej | Blocket spelaren gick in i. |
| `cause` | [`enum:MoveCause`](types.md#movecause) | nej | Varför spelaren rörde sig. |

## player_teleport

En spelare ska just teleporteras.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `from` | `vec3` | nej | Var spelaren är. |
| `to` | `vec3` | ja | Vart spelaren är på väg. |
| `to_world` | [`handle:world`](README.md#handles) | ja | Världen spelaren är på väg till. |
| `cause` | [`enum:TeleportCause`](types.md#teleportcause) | nej | Varför spelaren teleporteras. |
| `relatives` | [`enum:TeleportRelative`](types.md#teleportrelative) | nej | De ursprungliga flaggorna för relativa värden. Koordinaterna i `to` är alltid absoluta. |
| `gateway` | `block_pos` | nej | Endporten som skickar dem, i världen de är i. Skickas av värdar från 1.193. Valfritt. |
| `yaw` | `f32` | ja | Åt vilket håll de kommer att titta, i grader. Med `facing` i `/tp` vänder de sig först när de är framme, så då är det hållet de tittar åt innan dess. Skickas av värdar från 1.193. Valfritt. |
| `pitch` | `f32` | ja | Hur långt upp eller ner de kommer att titta, i grader. Skickas av värdar från 1.193. Valfritt. |

## player_change_world

En spelare kom fram till en annan värld.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `from` | [`handle:world`](README.md#handles) | nej | Världen spelaren lämnade. |
| `to` | [`handle:world`](README.md#handles) | nej | Världen spelaren är i nu. |

## player_respawn

En spelare återuppstår.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | ja | Världen spelaren återuppstår i. |
| `at` | `vec3` | ja | Var spelaren återuppstår. |
| `reason` | `str` | nej | Ursprunglig orsak (`bed`, `anchor`, `forced`, `default`, `end`). |
| `yaw` | `f32` | ja | Åt vilket håll de kommer att titta. Sedan 1.193. |
| `pitch` | `f32` | ja | Hur långt upp eller ner. Sedan 1.193. |
| `kind` | `str` | nej | Vad de kommer tillbaka vid: `bed`, `anchor`, `forced` för en plats som ett kommando eller en plugin gav dem, eller `world`. Sedan 1.193. |
| `missing` | `bool` | nej | Om deras säng eller ankare är borta. Sedan 1.193. |
| `ends` | `bool` | nej | Om de kommer från eftertexterna i End och inte från döden. Sedan 1.193. |
| `asked` | `bool` | nej | Om det är ett plugin som låter spelaren återuppstå, och inte klienten. Sedan 1.193. |

## player_chat

En spelare skickade ett signerat chattmeddelande. Det kan avbrytas eller maskeras med vanillas filtermask, men aldrig ändras, så att signaturen håller (D45).

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `message` | `str` | nej | Meddelandet. |
| `filter_mask` | `nbt` | ja | Vanillas filtermask: `type`, och `mask` som en long-array för en partiell mask. Valfritt. |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | ja | Spelarhandtag som inte får ta emot meddelandet. Saknas eller tom utesluter ingen. Att ersätta listan ersätter tidigare uteslutningar. Avsändaren kan uteslutas. Dubbletter, inaktuella handtag och handtag som inte är spelare har ingen effekt. Valfritt. |
| `shown` | `nbt` | ja | Det som visas i stället för texten, som ändå skickas med så som avsändaren signerade den. `lines` är en lista med compounds med `to`, en lista med spelarhandtag, och `text`, en textkomponent. Med `whole` satt till 1 är `text` hela raden, annars det som kommer efter avsändarens namn. `console` är textkomponenten som konsolen får. En tom loggas inte. Den som inte finns på någon rad får meddelandet som det är. Sedan 1.193. Valfritt. |
| `by_plugin` | `bool` | nej | Om ett plugin lät spelaren säga det. Utelämnas när spelaren skrev det själv. Valfritt. |

## command_preprocess

Ett kommando ska just köras, från en spelare i spelarens region eller från konsolen vid barriären. Att ändra konsolens `command` kräver `console`, och returnerar `missing_capability` utan den.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som skickade det, utelämnad för konsolen. Valfritt. |
| `command` | `str` | ja | Kommandot, utan det `/` som en spelare skriver. Ett som ändrats till att börja med `/` körs bara om en plugins kommando har det namnet, till exempel `//set`. Annars kastas det. |
| `rcon` | `bool` | nej | Om det kom över RCON. Utelämnas annars. Valfritt. |

## player_interact_block

En spelare använde ett föremål på ett block, eller klickade på det med tom hand.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Blocket. |
| `face` | [`enum:Face`](types.md#face) | nej | Sidan som klickades. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som användes. |
| `item` | `item` | nej | Föremålet i den handen, utelämnat om den är tom. Valfritt. |
| `use_block` | `bool` | ja | Låter det klickade blocket reagera, till exempel öppna en meny. Förvalt värde är `true`. Om klicket fortsätter kan en aktiv instans fortfarande hantera det och öppna sin egen meny. |
| `use_item` | `bool` | ja | Låter blocket använda föremålet i handen och föremålet verka eller placeras. Förvalt värde är `true`. |
| `at` | `vec3` | nej | Var på blocket spelaren klickade, som en plats i världen. Sedan 1.193. |

## player_interact_entity

En spelare använde ett föremål på en entitet, eller klickade på den med tom hand.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som användes. |
| `drop_leads` | `bool` | ja | Om koppel som lossas med detta klick släpps som föremål. Standardvärdet är `true`. Ange `false` för att hindra detta utan att avbryta klicket. Från 1.110. |
| `at` | `vec3` | nej | Var på entiteten spelaren klickade, räknat från dess fötter. Sedan 1.193. |

## block_break

En spelare bröt ett block. Att avbryta behåller blocket. Ett brytande som uppdaterar ett block som en plugin gör anspråk på med `block_rules` kan inte avbrytas. Ett brytande kan inte heller avbrytas när de framstegsbelöningar det utlöser kör något som servern inte kan ta tillbaka, som ett pluginkommando eller en ändring av en annan spelare eller entitet: då är blocket redan borta och belöningsfunktionen har körts, så `event_cancel` returnerar `denied`. Dess `drops` och `xp` kan fortfarande ändras, utom en sort som delvis redan har spawnat, som en kistas innehåll eller en ugns XP: `event_set_field` returnerar `denied` för den.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Blocket. |
| `state` | `u32` | nej | Dess blocktillstånds-id vid körning. |
| `drops` | `list:item` | ja | Vad det släpper. |
| `xp` | `i32` | ja | Erfarenheten det släpper. |
| `input_flags` | `i32` | nej | Senaste rörelsestyrning som klienten rapporterade på brytningens körningstick (inklusive sekundära brytningar): framåt 1, bakåt 2, vänster 4, höger 8, hoppa 16, smyga 32, springa 64. Odefinierade högre bitar nollställs. Det här är indata, inte fysiska tangentkoder eller bevis på rörelse. Valfritt. |
| `drop_data` | `list:nbt` | ja | Det ett plugin har gett föremålsentiteterna som faller, en compound för varje i `drops`, i samma ordning. Var och en slås ihop med sitt föremål när det spawnar, som `nbt` i `item_drop`, och föremålet får dess `UUID`. Saknas tills ett plugin sätter det. En lista med en annan längd än `drops` gör ingenting. Tillagt i Calcite 1.193. Valfritt. |
| `stays` | `bool` | nej | Om blocket står kvar vad som än händer med händelsen, som ett kommandoblock för en spelare utan behörighet. Bara plugin gjorda för Paper får veta det; utelämnas annars. Sedan 1.193. Valfritt. |
| `told` | `bool` | nej | Om det bara gäller det som faller, för att pluginen redan vet att blocket går sönder: Den lät spelaren ha sönder blocket med `break_block`, eller så kommer händelsen en gång till som `drops_later` bad om. Utelämnas annars. Sedan 1.193. Valfritt. |
| `drops_later` | `i32` | ja | Är 1 när plugin med `follows = "paper"` kan få veta senare vad som faller. Sätter ett av dem 2 får alla dessa händelsen en gång till, med `told`, när blocket är borta och verktyget har slitits. Då är `drops` det som är på väg att falla. Med 0 får ingen veta det, och tillsammans med `told` gör 0 att inget föremål faller. Utelämnas annars. Sedan 1.193. Valfritt. |
| `data` | `nbt` | nej | Blockentiteten som den var, när händelsen kommer en gång till som `drops_later` bad om. Utelämnas annars. Sedan 1.193. Valfritt. |

## block_place

En spelare håller på att placera ett block. Händelsen utlöses innan servern skriver blocket eller använder föremålet, så att avbryta lämnar världen och den hållna stacken oförändrade. Ett plugin med `follows = "paper"` får den också när en spelare ändrar ett block genom att använda ett föremål på det, som när ett ljus tänds. Inga andra plugin får den då.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Var det placerades. |
| `state` | `u32` | ja | Dess blocktillstånds-id vid körning. |
| `against` | `block_pos` | nej | Blocket det placerades mot. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som håller blocket. Sedan 1.193. |
| `data` | `nbt` | ja | Vad dess blockentitet kommer att ha, som föremålet ger den och som `block_entity_nbt_read` skulle visa den. Saknas för ett block utan en. Det en hanterare sätter får den när blocket är placerat. Dess `id`, `x`, `y` och `z` går inte att ändra. Sedan 1.193. Valfritt. |

## item_drop

En spelare håller på att släppa ett föremål. Att avbryta behåller det där det var. När en spelare i kreativt läge släpper något skapas ett nytt föremål, så att avbryta det lägger inte till något i spelarens inventarium. När det kastas från handen finner ett plugin med `follows = "paper"` föremålet redan ute ur sin plats. Det som läggs där blir kvar, och föremålet faller ändå eller hamnar på en annan plats om det avbryts. Andra plugin finner platsen som den var. Det är likadant när något kastas från ett fönster, men bara så länge inget annat plugin lyssnar på händelsen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `item` | `item` | ja | Stacken som släpptes. |
| `uuid` | `str` | nej | UUID:t som föremålsentiteten kommer att ha. Den är inte i världen än. Valfritt. |
| `entity_id` | `i32` | nej | Numret som klienterna kommer att känna den under. Valfritt. |
| `nbt` | `nbt` | ja | Det som entiteten kommer att spara, så som `entity_nbt_read` skulle ge det, men utan stapeln. Ändringar vävs in i den när den kommer till världen. `id`, `UUID` och `Pos` kan inte ändras. Valfritt. |
| `spawns` | `bool` | ja | Sätt till falskt för att låta stapeln försvinna: den lämnar inventariet, och ingenting kommer till världen. Avbrytande går före. Valfritt. |

## item_pickup

En spelare ska just plocka upp en föremålsentitet.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Föremålsentiteten. |
| `item` | `item` | ja | Dess stack. En annan som sätts här plockas upp i stället. Kan ändras sedan 1.193. |
| `remaining` | `i32` | nej | Hur många föremål som skulle bli kvar på marken med det inventarium som spelaren hade innan hanterarna kördes. Från 1.108. |
| `show_pickup` | `bool` | ja | Om spelare som följer föremålet ska få animationen när hela stapeln plockas upp. Börjar som true. Klienter spelar ljudet när föremålet plockas upp tillsammans med animationen. Från 1.108. |

## item_consumed

En spelare har ätit eller druckit upp ett föremål. Att avbryta behåller föremålet och ger ingen effekt. Ett plugin med `follows = "paper"` får den också när en spelare har använt en borste, en kikare, ett gethorn eller ett knyte så länge det går på en gång. Inga andra plugin får den då.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `item` | `item` | ja | Stapeln. En annan äts i dess ställe, och det som är kvar av den hamnar i handen. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen den är i. Valfritt. |
| `replacement` | `item` | ja | Det som är i den handen efteråt, om det ska vara något annat än vanligt. Valfritt. |

## inventory_click

En spelare klickade i en öppen behållare eller sitt inventarium, även i en virtuell behållare.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 19 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `inventory` | [`handle:inventory`](README.md#handles) | nej | Det öppna inventariet. |
| `slot` | `i32` | nej | Platsen, eller -999 för utanför fönstret. |
| `button` | `i32` | nej | Musknappen eller snabbfältstangenten. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nej | Vad klicket gör. |
| `carried` | `item` | nej | Stacken på markören, utelämnad om den är tom. Valfritt. |
| `reserved_view` | `i64` | nej | Vynumret för den reserverade menyn. Från och med 1.62. Valfritt. |
| `reserved_by` | `str` | nej | Insticksprogrammet som äger den reserverade vyn. Från och med 1.62. Valfritt. |
| `loot_prepare` | `bool` | nej | Är `true` vid det andra anropet, som bara ägaren får när de övriga kontrollerna har godkänt klicket. Från och med 1.62. Valfritt. |
| `loot_approve` | `bool` | ja | Bara ägaren kan godkänna klicket. Ägaren måste ange `true` i båda anropen och kan återkalla godkännandet med `false`. Från och med 1.62. Valfritt. |
| `menu` | `i64` | nej | Menyns tal, så som `menu_info` ger det. Valfritt. |
| `accepts` | `bool` | nej | Om platsen tar emot det som klicket skulle lägga där: det på muspekaren eller, vid ett byte, det i den andra platsen. Utelämnas utanför fönstret. Valfritt. |
| `gives` | `bool` | nej | Om spelaren får ta det som ligger i platsen. Valfritt. |
| `most` | `i32` | nej | Hur många av det som klicket skulle lägga där platsen rymmer. Valfritt. |
| `clicked` | `item` | nej | Det som låg i platsen vid klicket, utelämnat om den var tom. En hanterare som kördes tidigare kan ha lagt något annat där sedan dess. Tillagt i Calcite 1.193. Valfritt. |
| `info` | `nbt` | nej | Det `menu_info` sade om menyn vid klicket. En hanterare som kördes tidigare kan ha stängt den sedan dess. Tillagt i Calcite 1.193. Valfritt. |

## container_open

En spelare håller på att öppna en behållare.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 20 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Behållarens block, utelämnat för en behållare utan block, som en entitets. Valfritt. |
| `inventory` | [`handle:inventory`](README.md#handles) | nej | Behållarens inventarium. |
| `reserved_by` | `str` | nej | Insticksprogrammet som reserverade den här oöppnade behållaren. Från och med 1.62. Valfritt. |
| `loot_action` | [`enum:LootAction`](types.md#lootaction) | ja | Bara ägaren kan begära `roll` (nytt byte) eller `resume` (återuppta en sparad vy). Med `none` drar ägaren tillbaka sin begäran. Från och med 1.62. Valfritt. |
| `loot_result` | [`enum:LootAction`](types.md#lootaction) | nej | Bara ägaren får resultatet. Vid `resume` är inventariet tomt och vid `roll` innehåller det det nya bytet. Från och med 1.62. Valfritt. |
| `info` | `nbt` | nej | Det `menu_info` kommer att säga om menyn, utelämnat för en virtuell. Valfritt. |
| `title` | `text` | ja | Titeln som spelaren ser. Bara ett plugin med `api_version` 1.193 eller senare kan ändra den. Valfritt. |

## container_close

En spelare stängde en behållare.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `inventory` | [`handle:inventory`](README.md#handles) | nej | Behållarens inventarium. |
| `info` | `nbt` | nej | Det `menu_info` sade om menyn. Valfritt. |
| `reason` | `str` | nej | Varför den stängdes: `player`, `open_new` för en annan meny, `plugin`, `cant_use`, `death`, `teleport`, `disconnect` eller `unknown`. Valfritt. |

## craft_item

En spelare tar ett tillverkningsresultat.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 22 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `recipe` | `str` | nej | Receptets id. |
| `result` | `item` | ja | Resultatet. |
| `grid` | `nbt` | nej | Indatastackar i början av den här omgången, med nollbaserad plats i radordning som nyckel. Tomma platser utelämnas. |
| `width` | `i32` | nej | Rutnätets bredd, 2 för inventariet eller 3 för ett arbetsbord. |
| `batch` | `i32` | nej | Omgångens nummer i det här klicket, från ett. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nej | Vad klicket gör. |
| `button` | `i32` | nej | Musknappen eller tangenten för snabbfältet. |

## entity_spawn

En entitet är på väg in i en värld, vad den än kommer av. Att avbryta håller den borta. Den är inte där ännu: bara händelsens hanterare kan läsa den, och det de ber om görs när den är på plats. Det som kommer tillbaka med en sparad chunk eller en spelare, det som går genom en portal och spelare utlöser den inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 23 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | nej | Varför den spawnar. |
| `parent` | [`handle:entity`](README.md#handles) | nej | Satt när en shulker delar sig: den ursprungliga shulkern, som redan har teleporterat sig. Om du avbryter skapas ingen kopia och originalet stannar på målplatsen. Senare versioner kan ta med det för andra entiteter också, så kontrollera entitetens typ. Valfritt. |
| `orb_source` | [`enum:OrbSource`](types.md#orbsource) | nej | Vad som gav det nya erfarenhetsklotet, om det är känt. Sedan 1.114. Senare versioner kan sätta det för andra klot, så behandla ett fält som saknas som okänt. Valfritt. |

## entity_remove

En entitet är borta för gott: dödad, kasserad eller despawnad. Händelsen utlöses efter mobbarnas turer i den ticken, och bara dess hanterare kan fortfarande läsa entiteten, som den var när den försvann. Det som laddas ur med sin chunk eller spelare, det som går genom en portal och spelare utlöser den inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 24 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `reason` | `str` | nej | Vanillas orsak till borttagningen: `killed`, även med `/kill`, eller `discarded` för allt annat. |

## entity_damage

En spelare eller en mobb ska just skadas. Om du avbryter är det som om träffen aldrig kom.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 25 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `source` | [`handle:registry_entry`](README.md#handles) | nej | Skadetypen. |
| `attacker` | [`handle:entity`](README.md#handles) | nej | Den anfallande entiteten, om någon. Valfritt. |
| `amount` | `f32` | ja | Skadan före sköld och rustning, och under skadenedkylningen bara det som går utöver den förra träffen. Ett ändligt tal, minst 0. |
| `knockback` | `f64` | ja | Styrkan hos knuffen som följer med skadan. Ett ändligt tal, minst 0. |
| `context_owner` | `str` | nej | ID för insticksprogrammet som angav sammanhanget. Valfritt. |
| `context` | `nbt` | nej | Den sammansatta tagg som programmet angav för träffen. Valfritt. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Skickas av värdar från 1.193. Valfritt. |
| `guards` | `nbt` | nej | Det som skyddar den, varje del en double som saknas när den inte gör något. Det som ännu ska dras från `amount`, i den här ordningen: `shield`, delen en höjd sköld tar, `armor` och `toughness`, poängen, `resistance` och `enchantments`, delen var och en tar, och `absorption`, poängen. Det som redan ingår i `amount`: `last`, det som den förra träffen täcker, `cold`, hur mycket mer kyla skadar den, och `hat`, delen hjälmen tar. Tillagt i Calcite 1.193. Valfritt. |
| `final` | `f32` | ja | Skickas aldrig. Sätt det för att få exakt så mycket avdraget, vad som än skyddar, men absorption tar fortfarande sin del först. Ett ändligt tal, minst 0. Tillagt i Calcite 1.193. Valfritt. |
| `critical` | `bool` | nej | Om det är en kritisk träff från en spelare. Tillagt i Calcite 1.193. Valfritt. |
| `sweep` | `bool` | nej | Om en spelares svepattack når den bredvid den som träffades. Tillagt i Calcite 1.193. Valfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nej | Det som träffade, när det inte är `attacker`, till exempel pilen. Skickas av värdar från 1.193. Valfritt. |

## entity_death

En mobb håller på att dö. Om händelsen avbryts lever den vidare med `revive` i hälsa, och inget släpps (tillagt i Calcite 1.193). Då har den som dödade den redan fått dödandet tillgodoräknat, och en plundrare har lämnat sin räd.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `killer` | [`handle:player`](README.md#handles) | nej | Spelaren som skadade den under de senaste 100 tickarna, om någon. Valfritt. |
| `weapon` | `item` | nej | Dödarens vapen vid dödsögonblicket, som en ögonblicksbild. Valfritt. |
| `drops` | `list:item` | ja | Vad den släpper. |
| `xp` | `i32` | ja | Erfarenheten den släpper. |
| `source` | [`handle:registry_entry`](README.md#handles) | nej | Skadetypen som dödade offret, när den är känd. Valfritt. |
| `attacker` | [`handle:player`](README.md#handles) | nej | Ansluten spelare som orsakade den dödliga skadan, om känd. Vem som tillskrivs dödandet kan skilja sig. Valfritt. |
| `direct` | `bool` | nej | Om entiteten som orsakade skadan delade ut den själv, när båda entiteterna är kända. Valfritt. |
| `revive` | `f32` | ja | Hälsan den har kvar om döden avbryts, mer än 0 och högst dess högsta. Saknas fältet får den full hälsa. Tillagt i Calcite 1.193. Valfritt. |
| `sound` | `str` | ja | ID:t för ljudet den dör med, till exempel `minecraft:entity.zombie.death`. Saknas fältet hörs ingenting. Tillagt i Calcite 1.193. Valfritt. |
| `sound_category` | `str` | ja | Vad ljudet spelas som, med namnet `/playsound` har för det, till exempel `hostile`. Tillagt i Calcite 1.193. Valfritt. |
| `sound_volume` | `f32` | ja | Ljudstyrkan, 1 är normalt. Tillagt i Calcite 1.193. Valfritt. |
| `sound_pitch` | `f32` | ja | Tonhöjden, 1 är normalt. Tillagt i Calcite 1.193. Valfritt. |
| `by` | [`handle:entity`](README.md#handles) | nej | Den som orsakade den dödliga skadan, spelare eller inte, om känd. Tillagt i Calcite 1.193. Valfritt. |
| `dealt_by` | [`handle:entity`](README.md#handles) | nej | Det som delade ut den, till exempel pilen eller TNT:n, om känt. Samma som `by` om den som orsakade skadan gjorde det själv. Tillagt i Calcite 1.193. Valfritt. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Skickas av värdar från 1.193. Valfritt. |

## entity_heal

En spelare eller en mobb ska just läka.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `amount` | `f32` | ja | Hälsopoäng, ändligt och minst 0. |
| `reason` | `str` | nej | Orsaken: `eating`, `peaceful`, `regen`, `magic`, `wither` eller `plugin`. |
| `source` | [`enum:HealSource`](types.md#healsource) | nej | Det som återställer hälsan. Sedan 1.111. Äldre värdar anger orsaken bara i `reason`. Valfritt. |

## effect_apply

Innan en effekt från en brygd eller ett förbrukningsföremål når ett mål. Att avbryta hoppar bara över den här dosen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 28 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nej | Effekten. |
| `duration` | `i32` | ja | Tickar efter vanillas skalning, eller -1 för oändligt. Ange ett positivt värde eller -1. Skrivskyddat när `instant` är true. |
| `amplifier` | `i32` | ja | Nivån minus ett, från 0 till 255. |
| `cause` | `str` | nej | Hur den levererades. En av `drink`, `consume`, `splash`, `cloud`, `arrow` eller `plugin`, det sista för det ett plugin ger en mobb med `told` i sin `entity_act`. |
| `instant` | `bool` | nej | Om den här dosen tillämpas direkt i stället för att läggas till som en aktiv effekt. När true är `duration` och `flags` skrivskyddade. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som får effekten, utelämnas för mobbar. Valfritt. |
| `potion` | `str` | nej | Grundbrygdens id med namnrymd, inklusive eventuellt prefix `long_` eller `strong_`. Saknas för egna effekter utan grundbrygd. Valfritt. |
| `source_uuid` | `str` | nej | UUID för den som förbrukade, kastade, äger molnet eller sköt pilen, om känt. Valfritt. |
| `flags` | `u32` | ja | Samma bitar som `entity_add_effect`. Lägg till 1 för omgivningseffekt, 2 för partiklar och 4 för ikonen. Skrivskyddat när `instant` är true. |
| `current_duration` | `i32` | nej | Tickar kvar på den aktiva effekten av den här sorten vid utskicket, eller -1 för oändligt. Saknas om målet inte har någon. Valfritt. |
| `current_amplifier` | `i32` | nej | Förstärkaren för den aktiva effekten. Dolda effekter är uteslutna. Valfritt. |
| `current_flags` | `u32` | nej | Visningsflaggor för den aktiva effekten, med samma bitar som `flags`. Valfritt. |
| `cloud_uuid` | `str` | nej | Effektmolnets UUID. Upprepade doser från samma moln delar det här värdet. Finns bara för doser från moln. Valfritt. |

## projectile_hit

En projektil är på väg att träffa en entitet eller ett block. Om du avbryter en träff på en entitet flyger den vidare förbi den. Om du avbryter en träff på ett block lämnas blocket som det är, och projektilen gör inte det den annars skulle ha gjort där.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 29 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | nej | Projektilen. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten som träffades, om någon. Valfritt. |
| `pos` | `block_pos` | nej | Blocket som träffades, om något. Valfritt. |
| `face` | [`enum:Face`](types.md#face) | nej | Sidan av det blocket. Tillagt i Calcite 1.193. Valfritt. |

## explosion

En explosion ska just bryta block och skada entiteter. Avbryts den stoppas allt, även ljudet. En creeper vars explosion avbryts blir kvar och är inte längre tänd. En hanterare kan ta bort block ur `blocks`; de den lägger till ignoreras. Ändras `power` räknas blocken ut på nytt, och `blocks` ignoreras. `world_guards_set` håller explosioner borta från en plats utan ett anrop.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 30 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `center` | `vec3` | nej | Dess mittpunkt. |
| `power` | `f32` | ja | Dess styrka. |
| `blocks` | `list:block_pos` | ja | Blocken den bryter. |
| `entities` | [`list:handle:entity`](README.md#handles) | nej | Entiteterna den når. |
| `cause` | `i32` | nej | Vilken sorts explosion det är, med orsaksnumren i `world_guards_set`: 4 för TNT, 5 för creeper, 6 för eldklot, 7 för wither och 8 för alla andra. Skickas av värdar från 1.11. Valfritt. |
| `source` | `str` | nej | Typen på entiteten som exploderade, till exempel `minecraft:tnt`, eller tom utan någon, som med en säng. Skickas av värdar från 1.11. Valfritt. |
| `actor` | `nbt` | nej | Den som utlöste den, som en compound med `uuid` i fyra heltal, när servern vet det. Skickas av värdar från 1.11. Valfritt. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten som exploderade, om den fortfarande är i världen. Tänd TNT och enderkristaller är borta då. Skickas av värdar från 1.193. Valfritt. |
| `uuid` | `str` | nej | UUID:t för entiteten som exploderade, borta eller inte, när servern vet det. Skickas av värdar från 1.193. Valfritt. |
| `fire` | `bool` | ja | Om den lämnar eld där den förstör block. Skickas av värdar från 1.193. Valfritt. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Skickas av värdar från 1.193. Valfritt. |

## entity_target

En mobb väljer ett nytt mål.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 31 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Mobben. |
| `target` | [`handle:entity`](README.md#handles) | ja | Det nya målet, utelämnat för inget. Valfritt. |

## portal_use

En spelare eller en annan entitet ska just gå genom en portal, innan utgången byggs.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 32 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `from` | [`handle:world`](README.md#handles) | nej | Världen den lämnar. |
| `to` | [`handle:world`](README.md#handles) | ja | Världen den går till. Den kan ändras för en Netherportal, och när en spelare går genom en Endportal. Annars svarar ändringen `denied`. Bara en spelare kan ledas inom världen de är i: en annan entitet blir kvar där den är. |
| `entry` | `block_pos` | nej | Portalblocket i `from` som startade resan. För en åskådare är det blocket som åskådaren klickade på. Från 1.115. |
| `gateway_exact` | `bool` | nej | Endast för en End-port. Anger om porten använder exakt det länkade blocket. Valfritt. |
| `gateway_link` | `block_pos` | nej | Det sparade utgångsblocket, om det finns. Sökningen kan ge en annan landningsplats. Valfritt. |
| `gateway_destination` | `vec3` | ja | Exakt landningsplats för den här resan i samma värld. Kräver `world_write`. Valfritt. |
| `kind` | `str` | nej | Vilket slag: `nether`, `end` eller `gateway`. Skickas av värdar från 1.193. Valfritt. |
| `at` | `vec3` | ja | Vart den skickar dem, innan en utgång har hittats där. Kan ändras för en Netherportal, och när en spelare går genom en Endportal, som då skickar dem till exakt den platsen. Skickas av värdar från 1.193. Valfritt. |
| `search_radius` | `i32` | ja | Hur långt bort den letar efter en portal där, i block, högst 256. Bara för en Netherportal, sedan 1.193. Valfritt. |
| `creates` | `bool` | ja | Om en portal byggs när ingen finns. Utan en går de ingenstans. Bara för en Netherportal, sedan 1.193. Valfritt. |
| `creation_radius` | `i32` | ja | Hur långt bort den letar efter plats att bygga en, högst 64. Bara för en Netherportal, sedan 1.193. Valfritt. |

## chunk_load

En chunk lästes in i regionen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 33 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `chunk` | [`handle:chunk`](README.md#handles) | nej | Chunken. |
| `generated` | `bool` | nej | Om den genererades just nu. |
| `x` | `i32` | nej | Dess X, i chunkar. Skickas av värdar från 1.193. Valfritt. |
| `z` | `i32` | nej | Dess Z, i chunkar. Skickas av värdar från 1.193. Valfritt. |

## chunk_unload

En chunk ska just laddas ur.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `chunk` | [`handle:chunk`](README.md#handles) | nej | Chunken. |
| `x` | `i32` | nej | Dess X, i chunkar. Skickas av värdar från 1.193. Valfritt. |
| `z` | `i32` | nej | Dess Z, i chunkar. Skickas av värdar från 1.193. Valfritt. |

## block_physics

Ett block ska just reagera på en grannes ändring. Att avbryta hoppar över uppdateringen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 35 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket som uppdaterades. |
| `state` | `u32` | nej | Dess blocktillstånds-id vid körning. |
| `source` | `block_pos` | nej | Grannen som ändrades. |

## redstone_change

Strömmen i redstonestoft ändras. Andra komponenter utlöser inte den här händelsen. Ett ändrat `new_power` begränsas till intervallet 0 till 15.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 36 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Komponenten. |
| `old_power` | `i32` | nej | Dess ström före. |
| `new_power` | `i32` | ja | Dess ström efter. |

## piston_move

En kolv ska just skjutas ut eller dras in.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 37 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Kolven. |
| `extending` | `bool` | nej | Om den skjuts ut. |
| `blocks` | `list:block_pos` | nej | Blocken den flyttar. |
| `destroyed` | `list:block_pos` | nej | Blocken den bryter. Sedan 1.5. |
| `affected` | `list:block_pos` | nej | Varje position som rörelsen skulle ändra, en gång var: kolven, dess huvud, de flyttade blockens gamla och nya positioner, de brutna blocken och där en klibbig kolvs indragning stoppar ett block som fortfarande rör sig. Sedan 1.5. |

## weather_change

En världs väder ändras.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 38 | 1.0 | global | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `raining` | `bool` | ja | Om det regnar. |
| `thundering` | `bool` | ja | Om det åskar. |
| `was_raining` | `bool` | nej | Om det regnade innan. Skickas av värdar från 1.193. Valfritt. |
| `was_thundering` | `bool` | nej | Om det åskade innan. Skickas av värdar från 1.193. Valfritt. |
| `cause` | `i32` | nej | Vad som ändrar det: 0 för vädret självt, 1 för en natt som sovits igenom, 2 för ett plugin och 3 för ett kommando. Skickas av värdar från 1.193. Valfritt. |

## tick_start

En tick börjar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 39 | 1.0 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `tick` | `i64` | nej | Speltiden. |

## tick_end

En ticks världsfas är klar, i varje region och i den globala fasen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 40 | 1.0 | region, global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `tick` | `i64` | nej | Speltiden. |
| `took` | `i64` | nej | Hur länge ticken har pågått hittills, i nanosekunder. Tillagt i Calcite 1.193. |
| `left` | `i64` | nej | Hur länge det är tills nästa tick ska starta, i nanosekunder. Under 0 om den är försenad. Tillagt i Calcite 1.193. |

## datapack_reload

Datapaketen lästes in igen, med `/reload` eller genom att ändra vilka paket som är valda. Uppslagna taggar kan ha ändrats.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 41 | 1.0 | global | nej | `core` |

## server_started

Servern har startat färdigt och lyssnar efter spelare.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 42 | 1.0 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `game_port` | `i32` | nej | Java-TCP-porten vid start. Finns bara när porten är känd och den konfigurerade lokala identitetsleverantören är aktiv. Valfritt. |

## server_stopping

Servern stoppas, innan den sparar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 43 | 1.0 | global | nej | `core` |

## autosave

En autosparning börjar. Plugindata sparas med den.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 44 | 1.0 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen, när en plugin gjord för Paper lät spara bara den här. Bara andra plugins med `follows = "paper"` får veta det. Utelämnas när det är alla världar. Valfritt. |

## plugin_enabled

En annan plugin har laddats färdigt.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 45 | 1.0 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `plugin` | `str` | nej | Dess id. |

## plugin_disabled

En annan plugin inaktiverades eller laddades ur.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 46 | 1.0 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `plugin` | `str` | nej | Dess id. |
| `reason` | `str` | nej | Varför: `unload`, `reload`, `faults` eller `budget`. |

## player_login

En klient loggade in och servern kontrollerade dess bannlysning, vitlistan och om det finns plats för den. Den börjar avbruten, med serverns orsak, där servern avvisar den. Att avbryta avvisar den med orsaken; att häva avbrottet släpper den förbi kontrollen som avvisade den, och serverns andra kontroller gäller fortfarande. Servern står stilla för hanterarna, så de kan fråga en databas eller webben och vänta på svaret med `async_wait`. Ingen annan händelse i en inloggning tillåter det.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 47 | 1.0 | net | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nej | Anslutningen. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `address` | `str` | nej | Klientens adress, eller den vidarebefordrade bakom en proxy. |
| `transferred` | `bool` | nej | Om den kom genom en överföring. |
| `reason` | `text` | ja | Varför den avvisas, om den är avbruten. |

## player_transfer

En spelare ska just skickas till en annan server, med `/transfer` eller `player_transfer`. Att avbryta behåller spelaren här. En hot restarts egna överföringar utlöser den inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 48 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `host` | `str` | ja | Serverns värdnamn eller adress. En tom behåller den tidigare. |
| `port` | `i32` | ja | Serverns port. En utanför 1 till 65535 behåller den tidigare. |

## hot_restart_adopt

En hot restart förde över en spelare till den här processen. Den kommer i stället för `player_join`, utan anslutningsmeddelande.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 49 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `how` | [`enum:Adoption`](types.md#adoption) | nej | Hur spelaren kom över. |
| `connection` | [`handle:connection`](README.md#handles) | nej | Anslutningen. |
| `address` | `str` | nej | Klientens adress, eller den vidarebefordrade bakom en proxy. |
| `transferred` | `bool` | nej | Om den kom genom en överföring. |

## player_move

En spelare rörde sig eller vände sig själv, före `player_move_block`. Att avbryta skickar tillbaka spelaren, vänd åt samma håll som förut.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 50 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `from` | `vec3` | nej | Var spelaren var. |
| `to` | `vec3` | nej | Vart spelaren är på väg. |
| `from_yaw` | `f32` | nej | Spelarens yaw före. |
| `from_pitch` | `f32` | nej | Spelarens pitch före. |
| `to_yaw` | `f32` | nej | Spelarens yaw efter. |
| `to_pitch` | `f32` | nej | Spelarens pitch efter. |

## tab_complete

En spelare bad om ett kommandos förslag. Värden skickar de första 1000 som finns kvar efter hanterarna.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 51 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `command` | `str` | nej | Det spelaren skrev, utan snedstrecket. |
| `suggestions` | `list:str` | ja | Förslagen, som vart och ett ersätter samma del av kommandot. |
| `from` | `i32` | ja | Var den delen börjar i `command`, räknat i UTF-16-enheter. Den hålls inom kommandot. Tillagt i Calcite 1.193. |
| `length` | `i32` | ja | Hur lång den delen är, i UTF-16-enheter. Tillagt i Calcite 1.193. |
| `tooltips` | `list:nbt` | ja | Det klienten visar om ett förslag under pekaren: en lista med compounds, var och en med förslaget som `text` och en textkomponent som `tooltip`. Förslag utan en sådan text är inte med. Tillagt i Calcite 1.193. |

## virtual_interact

En spelare attackerade eller använde en spawnad falsk entitet. Bara pluginen som äger den får händelsen, på klientbudgeten. Det finns ingen vanilla-åtgärd för entiteten. Fälten för hand, träff och sekundär kommer från klienten.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 52 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `object` | [`handle:virtual_object`](README.md#handles) | nej | Den levande falska entitetens virtuella objekt, inte dess nätverks-id. |
| `action` | [`enum:VirtualInteractAction`](types.md#virtualinteractaction) | nej | Attack eller interaktion. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som användes, utelämnad för en attack. Valfritt. |
| `hit` | `vec3` | nej | Träffens position i förhållande till entiteten, utelämnad för en attack. Valfritt. |
| `secondary` | `bool` | nej | Om spelaren höll inne smygknappen, utelämnad för en attack. Valfritt. |

## player_death

En spelare håller på att dö, innan någon får veta det och innan något släpps. Om händelsen avbryts lever spelaren vidare med `revive` i hälsa, och inget annat av döden sker (tillagt i Calcite 1.193). Med `keepInventory` på (eller för en åskådare) är `drops` tom och `xp` 0. Föremål med Curse of Vanishing och separata loot-tabeller finns inte i `drops`.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Var spelaren dog. |
| `drops` | `list:item` | ja | Staplarna från inventariet och utrustningen som spelaren släpper, i platsordning. |
| `xp` | `i32` | ja | Erfarenheten spelaren släpper. |
| `source` | [`handle:registry_entry`](README.md#handles) | nej | Skadetypen som dödade offret, när den är känd. Valfritt. |
| `attacker` | [`handle:player`](README.md#handles) | nej | Ansluten spelare som orsakade den dödliga skadan, om känd. Vem som tillskrivs dödandet kan skilja sig. Valfritt. |
| `direct` | `bool` | nej | Om entiteten som orsakade skadan delade ut den själv, när båda entiteterna är kända. Valfritt. |
| `killer` | [`handle:player`](README.md#handles) | nej | Ansluten spelare som får dödandet tillgodoräknat, om det finns någon. Valfritt. |
| `weapon` | `item` | nej | Den tillgodoräknade spelarens vapen vid dödsfallet, som en ögonblicksbild. Valfritt. |
| `message` | `text` | ja | Det alla får veta och som dödsskärmen visar. Saknas fältet får ingen veta något, och skärmen ger inget skäl. Tillagt i Calcite 1.193. Valfritt. |
| `screen_message` | `text` | ja | Det dödsskärmen visar i stället för `message`. Tillagt i Calcite 1.193. Valfritt. |
| `show_messages` | `bool` | ja | Om `message` visas alls, som `showDeathMessages` säger om ingen hanterare ändrar det. Tillagt i Calcite 1.193. Valfritt. |
| `keep_inventory` | `bool` | ja | Om spelaren behåller det de bär, som `keepInventory` säger om ingen hanterare ändrar det. `drops` släpps i vilket fall. Tillagt i Calcite 1.193. Valfritt. |
| `keep_level` | `bool` | ja | Om spelaren behåller sin erfarenhet, som `keepInventory` säger om ingen hanterare ändrar det. `xp` släpps i vilket fall. Tillagt i Calcite 1.193. Valfritt. |
| `keep_items` | `list:item` | ja | Föremål som spelaren har kvar när de förlorar resten. Ta bort dem ur `drops`, annars blir det två av varje. Tillagt i Calcite 1.193. Valfritt. |
| `respawn_xp` | `i32` | ja | Erfarenhetspoäng spelaren får när de återuppstår, om inte `keep_level` är på. Tillagt i Calcite 1.193. Valfritt. |
| `respawn_level` | `i32` | ja | Nivån spelaren återuppstår med, innan `respawn_xp` läggs till, om inte `keep_level` är på. Tillagt i Calcite 1.193. Valfritt. |
| `respawn_total_xp` | `i32` | ja | Den sammanlagda erfarenheten spelaren återuppstår med, innan `respawn_xp` läggs till, om inte `keep_level` är på. Tillagt i Calcite 1.193. Valfritt. |
| `revive` | `f32` | ja | Hälsan spelaren har kvar om döden avbryts, mer än 0 och högst deras högsta. Saknas fältet får de full hälsa. Tillagt i Calcite 1.193. Valfritt. |
| `sound` | `str` | ja | ID:t för ljudet andra hör när spelaren dör, till exempel `minecraft:entity.player.death`. Saknas fältet hörs ingenting. Tillagt i Calcite 1.193. Valfritt. |
| `sound_category` | `str` | ja | Vad ljudet spelas som, med namnet `/playsound` har för det, till exempel `player`. Tillagt i Calcite 1.193. Valfritt. |
| `sound_volume` | `f32` | ja | Ljudstyrkan, 1 är normalt. Tillagt i Calcite 1.193. Valfritt. |
| `sound_pitch` | `f32` | ja | Tonhöjden, 1 är normalt. Tillagt i Calcite 1.193. Valfritt. |
| `by` | [`handle:entity`](README.md#handles) | nej | Den som orsakade den dödliga skadan, spelare eller inte, om känd. Tillagt i Calcite 1.193. Valfritt. |
| `dealt_by` | [`handle:entity`](README.md#handles) | nej | Det som delade ut den, till exempel pilen eller TNT:n, om känt. Samma som `by` om den som orsakade skadan gjorde det själv. Tillagt i Calcite 1.193. Valfritt. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Skickas av värdar från 1.193. Valfritt. |

## player_swing

Klienten bad om en sving med huvudhanden. Om du avbryter den ser andra spelare den inte. Attackstyrkan nollställs ändå. Kan avbrytas från 1.113.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 54 | 1.1 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Huvudhanden. |
| `item` | `item` | nej | Stacken i huvudhanden, utelämnad när den är tom. Valfritt. |
| `sneaking` | `bool` | nej | Om servern ser spelaren smyga. |
| `block` | `block_pos` | nej | Blocket som spelaren tittar på, om ett är inom räckhåll och ingen entitet är framför det. Sedan 1.193. Valfritt. |
| `face` | [`enum:Face`](types.md#face) | nej | Sidan av det som spelaren tittar på. Sedan 1.193. Valfritt. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten spelaren tittar på, om en finns inom räckhåll och inget block är framför den. Sedan 1.193. Valfritt. |

## player_slot_change

En klient begärde en annan plats i snabbfältet. Att avbryta behåller den gamla platsen och skickar den till klienten igen, utan att stoppa användningen av föremålet.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 55 | 1.1 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `old_slot` | `i32` | nej | Den nuvarande platsen i snabbfältet, från 0 till 8. |
| `new_slot` | `i32` | nej | Den begärda platsen i snabbfältet, från 0 till 8. |

## falling_block_land

Ett fallande block landade eller kommer att släppa ett föremål i stället. Den utlöses inte för en uppskjuten landning eller en entitet som gått ut.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 56 | 1.1 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Den fallande blockentiteten, läsbar under händelsen. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där det landade. |
| `pos` | `block_pos` | nej | Landningens blockposition. |
| `state` | `u32` | nej | Blocktillståndet som landade eller föll. |
| `dropped` | `bool` | nej | Om det släpps som ett föremål i stället för att landa. |

## resource_pack_status

En klient rapporterade en status för ett resurspaket. Svar under konfigurationen använder nätomfånget, och svar under spelet använder regionomfånget. Det ändrar inte hanteringen av obligatoriska paket.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 57 | 1.1 | net, region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nej | Anslutningen under konfigurationen. Valfritt. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren i spelet. Valfritt. |
| `pack` | `str` | nej | Paketets UUID i dess vanliga form med bindestreck. |
| `action` | [`enum:ResourcePackAction`](types.md#resourcepackaction) | nej | Statusen som klienten rapporterade. |

## player_break_check

En spelare ska just bryta ett block. Att avbryta förhindrar brytningen innan blocket, verktyget, det som släpps eller framstegsbelöningarna ändras.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 58 | 1.2 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket. |
| `state` | `u32` | nej | Dess blocktillstånds-id vid körning före brytningen. |
| `op` | `i64` | nej | Åtgärdens nummer i den här serversessionen. |
| `origin` | `i64` | nej | Den direkta brytningens åtgärdsnummer, lika med `op` för direkta brytningar. |
| `secondary` | `bool` | nej | Om en plugin begärde den här brytningen. |
| `input_flags` | `i32` | nej | Senaste rörelsestyrning som klienten rapporterade på brytningens körningstick (inklusive sekundära brytningar): framåt 1, bakåt 2, vänster 4, höger 8, hoppa 16, smyga 32, springa 64. Odefinierade högre bitar nollställs. Det här är indata, inte fysiska tangentkoder eller bevis på rörelse. Valfritt. |

## player_mined

En spelare i överlevnad skördade ett block. Bara en direkt brytning kan starta en ny serie förfrågningar. Kräver `mine_as_player`.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 59 | 1.2 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket. |
| `state` | `u32` | nej | Dess blocktillstånds-id vid körning före brytningen. |
| `op` | `i64` | nej | Åtgärdens nummer i den här serversessionen. |
| `origin` | `i64` | nej | Den direkta brytningens åtgärdsnummer, lika med `op` för direkta brytningar. |
| `secondary` | `bool` | nej | Om en plugin begärde den här brytningen. |
| `xp` | `i32` | nej | Slutlig direkt erfarenhet som fortfarande står i kö för den här skörden efter ändringar av det som släpps. Noll om den inte finns. |
| `instant_xp` | `bool` | ja | Sätt till true för att begära omedelbar insamling för den här skörden. Standard är false. Servern reparerar berättigad utrustning innan den ger brytaren resten. |
| `input_flags` | `i32` | nej | Senaste rörelsestyrning som klienten rapporterade på brytningens körningstick (inklusive sekundära brytningar): framåt 1, bakåt 2, vänster 4, höger 8, hoppa 16, smyga 32, springa 64. Odefinierade högre bitar nollställs. Det här är indata, inte fysiska tangentkoder eller bevis på rörelse. Valfritt. |

## player_break_result

Resultatet av `try_break_as_player`, levererat bara till den plugin som begärde det medan den fortfarande är aktiverad. Kräver `mine_as_player`.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 60 | 1.2 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `request` | `i64` | nej | Förfrågans nummer. |
| `origin` | `i64` | nej | Den ursprungliga direkta brytningens åtgärdsnummer. |
| `op` | `i64` | nej | Det försökta brytandets åtgärdsnummer, eller noll om det avvisades före brytkontrollen. |
| `pos` | `block_pos` | nej | Det begärda blocket. |
| `reason` | `str` | nej | `mined` vid framgång. Annars `denied`, `offline`, `interrupted`, `wrong_world`, `wrong_region`, `out_of_reach`, `unloaded`, `stale`, `tool_changed` eller `not_harvestable`. |
| `check_failed` | `bool` | nej | Sant bara om en obligatorisk brytkontroll misslyckades eller inte kunde köras. Orsaken förblir `denied`. Ett veto ensamt sätter inte det här fältet. Valfritt. |

## virtual_menu

Ett skrivskyddat besked till ägaren av en meny som följs. De vanliga hanterarna för `container_open` och `inventory_click` kan fortfarande avbryta åtgärden.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 61 | 1.4 | region | nej | `virtual` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `uuid` | `str` | nej | Spelarens UUID med små bokstäver och bindestreck, även efter frånkoppling. |
| `view` | `i64` | nej | Vynumret som `inventory_track_virtual` returnerade. |
| `key` | `i64` | nej | Numret som pluginen angav när den började följa menyn. |
| `phase` | [`enum:VirtualMenuPhase`](types.md#virtualmenuphase) | nej | Vad som hände med den här vyn. |
| `size` | `i32` | nej | Antalet visningsplatser ovanför spelarens inventarium. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren, bara medan spelaren är ansluten. Valfritt. |
| `slot` | `i32` | nej | Platsen, eller -999 för utanför fönstret. Valfritt. |
| `button` | `i32` | nej | Musknappen eller snabbfältstangenten. Valfritt. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nej | Vad klicket gör. Valfritt. |
| `carried` | `item` | nej | Stacken på markören, utelämnad om den är tom. Valfritt. |
| `inventory` | [`handle:inventory`](README.md#handles) | nej | En skrivskyddad ögonblicksbild i menyns platsordning, giltig bara under det här återanropet. Vid `click` kommer menyns platser först och sedan spelarens. Vid `closed` är det bara menyns egna, och bara om spelare kunde flytta föremål i den. Valfritt. |

## block_break_check

Innan en spelares brytning av ett block simuleras, med målets blockentitetsdata. Kräver `action_audit`. Ett veto kan inte tas bort. Bara läsning, loggning och avbrott är tillåtna.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 62 | 1.4 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `record` | `nbt` | nej | Den oföränderliga åtgärdsposten. Se guiden om händelser för dess fält. |

## block_break_committed

Efter att en spelare tagit bort ett block. Kräver `action_audit`. Posten beskriver målet och eventuella föremål som släppts och spårats till dess behållare. Den beskriver inte hela ticken.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 63 | 1.4 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `record` | `nbt` | nej | Den oföränderliga åtgärdsposten. Se guiden om händelser för dess fält. |

## item_pickup_committed

Efter att ett släppt föremål ändrat en spelares inventarium, även vid en delvis upplockning. Kräver `action_audit`. Ett matchande föremåls-UUID ensamt bevisar inte att en stack aldrig slogs ihop.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 64 | 1.4 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `record` | `nbt` | nej | Den oföränderliga åtgärdsposten. Se guiden om händelser för dess fält. |

## world_restore_result

Resultatet av `world_restore`, levererat bara till den begärande pluginen medan den förblir aktiverad. Kräver `action_audit`. En konflikt ändrar ingenting.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 65 | 1.5 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `request` | `i64` | nej | Begäransnumret. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `record` | `nbt` | nej | Utfallet, planens `key` och eventuella konflikter. Se guiden för världar och block för dess fält. |

## brew

På sista ticken av en giltig bryggning, innan ingrediensen förbrukas. Att avbryta behåller indata och pausar omgången.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 66 | 1.6 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Bryggställets värld. |
| `pos` | `block_pos` | nej | Bryggstället. |
| `ingredient` | `item` | nej | Ingrediensstacken innan bryggstället tar en. |
| `bottles` | `nbt` | nej | Indatastackar med upptagen flaskplats (`0`, `1`, `2`) som nyckel. |
| `recipes` | `nbt` | nej | Matchade recept-id:n per flaskplats. |
| `results` | `nbt` | ja | Resultatstackar per flaskplats. Ersätt hela compoundet i en ändring, med samma nycklar och ett föremål per ändrad plats. |
| `ticks` | `i32` | nej | Omgångens totala bryggtid i tickar. |
| `fuel` | `i32` | nej | Hur många brygder till bränslet räcker till. |

## brew_start

Efter att bryggstället har förbrukat en bränsleladdning för att starta en ny omgång. En sparad bryggning startar inte om vid inläsning.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 67 | 1.6 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Bryggställets värld. |
| `pos` | `block_pos` | nej | Bryggstället. |
| `ingredient` | `item` | nej | Ingrediensstacken innan bryggstället tar en. |
| `bottles` | `nbt` | nej | Indatastackar med upptagen flaskplats (`0`, `1`, `2`) som nyckel. |
| `recipes` | `nbt` | nej | Matchade recept-id:n per flaskplats. |
| `ticks` | `i32` | ja | Den beräknade bryggtiden. Sätt 1 till 32767 tickar för att ändra både återstående och total tid. |

## player_use_item

Innan en spelare använder en hållen stack utan en riktad block- eller entitetsinteraktion. En klient kan begära detta efter att en interaktion har passerat. Att avbryta förhindrar både normal användning och ersättningsnedkylningen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 68 | 1.6 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som användes. |
| `item` | `item` | nej | Den hållna stacken. |
| `sneaking` | `bool` | nej | Om servern ser spelaren som smygande. |
| `handled` | `bool` | ja | Sätt true för att ersätta normal användning. En begärd nedkylning gäller det ursprungliga föremålet. Föremålet blir kvar i handen om varken `after_use` eller en transaktion ändrar det. |
| `cooldown_ticks` | `i32` | ja | 1 till 72000 startar en nedkylning på så många tickar för stackens vanliga grupp, oavsett om användningen ersätts. Den startar när användningen startar och ersätter föremålets egen nedkylning. 0 startar ingen, och en normal användning behåller föremålets egen. |
| `after_use` | `item` | ja | Föreslagen stapel. Kräver `world_write`. En tom sammansatt NBT-tagg tömmer handen. En tom byteföljd drar tillbaka förslaget. Ogiltiga staplar, staplar som inte kan sparas, ökat antal och ändringar av föremålets ID eller gällande `use_cooldown` ger `bad_argument`. Efter en transaktion i samma användning blir svaret `conflict`. Förslaget slopas om `handled` är false när hanteraren återvänder. `Observe` ser förslaget innan det tillämpas. Om användningen avbryts eller innehållet i handen ändras slopas både ändringen och nedkylningen. Valfritt. |
| `block` | `block_pos` | nej | Blocket inom räckhåll som spelaren tittar på, bakom en eventuell entitet. Sedan 1.193. Valfritt. |
| `face` | [`enum:Face`](types.md#face) | nej | Sidan av det som spelaren tittar på. Sedan 1.193. Valfritt. |
| `at` | `vec3` | nej | Var på det spelaren tittar, som en plats i världen. Sedan 1.193. Valfritt. |

## player_crafted

En omgång av en spelares tillverkning, rapporterad i ordning efter att hela klicket har bekräftats. Ett avvisat klick skickar inga notifieringar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 69 | 1.6 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `recipe` | `str` | nej | Receptets id. |
| `result` | `item` | nej | Det godkända receptresultatet före kartbehandling eller ändringar av ett kastat föremål. |
| `grid` | `nbt` | nej | Indatastackar i början av den här omgången, med nollbaserad plats i radordning som nyckel. Tomma platser utelämnas. |
| `width` | `i32` | nej | Rutnätets bredd, 2 för inventariet eller 3 för ett arbetsbord. |
| `batch` | `i32` | nej | Omgångens nummer i det här klicket, från ett. |
| `batches` | `i32` | nej | Totalt antal bekräftade omgångar i det här klicket. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nej | Vad klicket gör. |
| `button` | `i32` | nej | Musknappen eller tangenten för snabbfältet. |

## player_effect_removed

En effekt lämnade en ansluten spelares aktiva lista. Levereras i borttagningsordning vid nästa pluginbarriär. Att lyfta fram en dold effekt är en uppdatering. Tysta återställningar vid död eller frånkoppling utlöser inte den här händelsen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 70 | 1.6 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nej | Den borttagna mobbeffekten. |
| `active_again` | `bool` | nej | Om samma effekttyp är aktiv igen när notifieringen körs. |

## player_item_wear

Nettoförlust av hållbarhet efter förtrollningar och reparationer under samma tick, som Mending, grupperad per spelare på nästa speltick med en post per sliten plats.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 71 | 1.6 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `changes` | `nbt` | nej | Lista med compounds med `slot` (spelarmenyns index 0-45, eller 46 för den öppna menyns markör), `item` (stacken före det föremålets första hållbarhetsändring under ticken), `max` och `left` (återstående hållbarhet, 0 när det gått sönder). |

## player_equipment_changed

En spelares slutliga utrustning vid pluginbarriären. Den första observationen, återuppståndelse och omladdning av pluginen börjar med en ny ögonblicksbild. Senare notifieringar slår ihop ändringar, inklusive antal och komponenter. Tomma platser utelämnas.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 72 | 1.7 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som bär eller håller föremålen. |
| `revision` | `i64` | nej | Positivt observationsnummer för den här anslutningen. En nyare revision ersätter hela den tidigare ögonblicksbilden. |
| `initial` | `bool` | nej | Sant vid en ny ögonblicksbild, även när varje plats är tom. |
| `before` | `nbt` | nej | Tidigare utrustning per plats, eller ett tomt compound vid en ny ögonblicksbild. |
| `after` | `nbt` | nej | Aktuella stackar med nycklarna mainhand, offhand, feet, legs, chest, head, body och saddle. |
| `unavailable` | `bool` | nej | Sant om den aktuella utrustningen inte får plats i en händelse. Båda compounden är tomma. Kasta tidigare bonusar och vänta på en ny ögonblicksbild. Valfritt. |

## player_action

En slutförd spelarhandling som inte kan avbrytas. Valfria fält gäller bara den här handlingen. Ett mål-ID är en ögonblicksbild för världen, aldrig ett varaktigt handtag.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 73 | 1.10 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som handlade. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där det hände. |
| `action` | `str` | nej | Handlingens nyckel. Se händelseguiden för de värden som stöds. |
| `tick` | `i64` | nej | Servertick för handlingen. |
| `x` | `f64` | nej | Spelarens x-koordinat. |
| `y` | `f64` | nej | Spelarens y-koordinat. |
| `z` | `f64` | nej | Spelarens z-koordinat. |
| `target` | `i32` | nej | Entitetens ID vid handlingen. Valfritt. |
| `item` | `str` | nej | Registernyckeln för föremålet i handlingen. Valfritt. |
| `weapon` | `str` | nej | Registernyckeln för bågen eller armborstet som sköt projektilen, om den är känd. Valfritt. |
| `slot` | `str` | nej | Utrustningsplatsen för det reparerade föremålet. Valfritt. |
| `amount` | `i32` | nej | Hållbarhetspoäng som reparationen gav tillbaka. Valfritt. |
| `block` | `block_pos` | nej | Målblocket, om åtgärden har ett. Valfritt. |
| `mend_slot` | `i32` | nej | Föremålets plats i inventariet när det reparerades, eller -1 utanför inventariet. Endast för `mending`. Valfritt. |
| `xp_spent` | `i32` | nej | Erfarenhet som förbrukades i detta steg av `mending`. En gratis reparation ger värdet noll. Valfritt. |
| `xp_left` | `i32` | nej | Erfarenhet som fanns kvar direkt efter detta steg av `mending`, före nästa reparation eller händelsen för mottagen erfarenhet. Valfritt. |
| `xp_source` | `str` | nej | Källan till erfarenheten för `mending`, antingen `orb` eller `mining`. Valfritt. |

## block_placed

Ett blockföremål har placerat sitt huvudblock. Visar tillståndet efter placeringens återanrop. Använd block_place för att avbryta före skrivningen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 74 | 1.10 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som handlade. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där det hände. |
| `pos` | `block_pos` | nej | Huvudblockets position. |
| `state` | `u32` | nej | Blockets tillstånds-ID efter placeringen. |
| `against` | `block_pos` | nej | Blocket som spelaren klickade på. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som användes. |
| `item` | `str` | nej | Det ursprungliga föremålets registernyckel. |
| `tick` | `i64` | nej | Servertick för handlingen. |

## piston_committed

En kolv har börjat flytta block. Destinationerna kan innehålla rörliga block tills flytten är klar. Kontrollera sluttillståndet innan du aktiverar en anordning.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 75 | 1.10 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där det hände. |
| `pos` | `block_pos` | nej | Kolven. |
| `extending` | `bool` | nej | Om kolven skjuts ut. |
| `blocks` | `list:block_pos` | nej | Startpositioner i flyttordning. |
| `destinations` | `list:block_pos` | nej | Destinationen för varje startposition. |
| `states` | `nbt` | nej | Int-array med ursprungliga tillstånds-ID:n i samma ordning. |
| `destroyed` | `list:block_pos` | nej | Positioner som förstördes av flytten. |

## player_attack_entity

En spelare är på väg att slå en entitet inom räckhåll med egen hand: en mobb, en annan spelare, en ram, en tavla, ett rustningsställ, en farkost eller något annat som kan slås. Ett svep och en stöt frågar en gång för varje entitet de träffar. Avbryts det förblir entiteten som den är, utan skada, knuff eller eld. Projektiler frågar inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 76 | 1.11 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten, som också kan vara en spelare. |
| `aimed` | `bool` | nej | Om det är själva slaget, och inte ett svep som också når entiteten. En stöt med spjut är det för varje entitet den träffar, precis innan den skadas. Tillagt i Calcite 1.193. Valfritt. |

## player_boxes_changed

En spelare är i andra märkta boxar från denna plugins egen `world_guards_set` än för en tick sedan: de gick, red, teleporterades, bytte värld eller anslöt, eller så ändrades boxarna själva. Bara pluginen som äger boxarna får veta det, högst en gång per tick och efter förflyttningen. Att en spelare som lämnar servern går ut ur boxar berättas inte; det gör `player_quit`. För att hålla dem inne eller ute nekar du 45 eller 46 i boxen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 77 | 1.11 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen de är i nu, där boxarna de gick in i finns. |
| `change` | `nbt` | nej | En compound med två heltalsarrayer av märken: `entered` och `left`. Boxarna i `left` kan vara i världen de var i tidigare. |

## player_experience_gain

En spelare ska just få erfarenhet från ett klot eller från en skörd med `instant_xp`, efter att Lagning tagit sin del. Avbryts den får spelaren inget, men klotet förbrukas ändå. Kommandon, framsteg och plugins utlöser den inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 78 | 1.15 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `amount` | `i32` | ja | Erfarenhetspoäng, minst 0. |
| `reason` | `str` | nej | Var de kommer från: `orb` eller `mining`. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Erfarenhetsklotet, om poängen kommer från ett. Tillagt i Calcite 1.193. Valfritt. |

## player_level_change

En spelares nivå är inte längre den som plugins senast kände till, oavsett orsak: erfarenhet, förtrollning, ett städ, ett kommando, ett plugin eller att återuppstå utan den. Levereras vid nästa pluginbarriär, med ändringar däremellan sammanslagna till en. Att ansluta utlöser den inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 79 | 1.15 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `old_level` | `i32` | nej | Nivån innan. |
| `new_level` | `i32` | nej | Nivån nu. |

## world_state_change

En världs tid flyttades, dess klocka startade eller stannade, eller dess väder, svårighetsgrad, PvP eller mobbar som dyker upp är inte längre som förut, vad som än ändrade det. Att tiden går utlöser den inte. Levereras vid nästa pluginbarriär i den ordning saker ändrades, en händelse för varje värld och fält, med ändringar däremellan sammanslagna till en. `weather_change` kan neka vädret i förväg.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 80 | 1.23 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `what` | [`enum:WorldStateField`](types.md#worldstatefield) | nej | Vad som ändrades. |
| `cause` | [`enum:StateCause`](types.md#statecause) | nej | Vad som ändrade det, det sista där det var flera. |
| `before` | `i64` | nej | Värdet före, så som `what` anger. |
| `after` | `i64` | nej | Värdet det ändrades till. En klocka som går kan ha gått vidare sedan dess. |

## game_rule_change

En spelregel har fått ett nytt värde. Levereras vid nästa pluginbarriär, i ordning tillsammans med `world_state_change`, med ändringar däremellan sammanslagna till en. Att sätta en regel till värdet den redan har utlöser den inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 81 | 1.23 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `rule` | `str` | nej | Regelns ID, till exempel `minecraft:keep_inventory`. |
| `cause` | [`enum:StateCause`](types.md#statecause) | nej | Vad som ändrade den, det sista där det var flera. |
| `before` | `str` | nej | Värdet före: `true`, `false` eller ett heltal. |
| `after` | `str` | nej | Värdet nu. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen som har regeln för sig själv, en som en plugin har skapat. Utelämnas för en av serverns regler, som de andra världarna delar. Skickas av värdar från 1.193. Valfritt. |

## player_advancement_awarded

Händelsen anger vilket kriterium som fick spelaren att slutföra ett framsteg. Den utlöses före belöningar och tillkännagivanden, som kan dröja. Om framsteget återkallas och spelaren slutför det igen kommer en ny avisering. Att ge samma kriterium två gånger har ingen effekt. Händelsen utlöses inte om spelaren slutför framsteget under ett liveanrop från ett plugin, även om kriteriet ges med `live_player_grant`.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 82 | 1.27 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som slutförde framsteget. |
| `advancement` | `str` | nej | Framstegets register-id, till exempel `minecraft:story/root`. |
| `criterion` | `str` | nej | Kriteriet som gjorde framsteget komplett när spelaren fick det. |

## projectile_launch

Händelsen utlöses innan en spelare skjuter en pil, avfyrar en raket med armborst, kastar en dryck, enderpärla, snöboll, isboll, ett ägg, en erfarenhetsflaska eller vindladdning, eller kastar ut en fiskekrok. Varje skott kan avbrytas för sig. Då skapas ingen projektil och de förtrollningar som annars skulle aktiveras när den skapas uteblir. Föremålet räknas fortfarande som använt, med vanlig förbrukning och vanligt slitage på vapnet. Bara `velocity` kan ändras. Handtaget `projectile` saknar ögonblicksbild tills entiteten kommer in i världen. En fiskekrok saknar `item`. Ett kast med treudd utlöser inte händelsen och både inventariet och projektilen fungerar som vanligt. Händelsen utlöses inte heller av skott från mobbar eller automater, raketer som används för hand eller entiteter som frammanas, överförs eller läses in.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 83 | 1.27 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som avfyrar projektilen. |
| `projectile` | [`handle:entity`](README.md#handles) | nej | Projektilen som ska avfyras. Den får sitt handtag innan den kommer in i världen. |
| `shooter` | [`handle:entity`](README.md#handles) | nej | Entitetshandtaget för spelaren som avfyrar projektilen. |
| `item` | `str` | nej | Register-id för projektilens föremål eller för stapeln den skapades från, till exempel `minecraft:arrow`. Saknas för fiskekrokar. Valfritt. |
| `pos` | `vec3` | nej | Startpositionen i block. |
| `velocity` | `vec3` | ja | Begynnelsehastigheten i block per tick. Varje ändrad komponent måste vara ett ändligt tal från och med -10 till och med 10. |
| `fishing_max_distance` | `f64` | ja | Bara vid kast med fiskespö. Hur långt från ägaren kroken får vara, i block, 32 från början. En handler kan sätta det till över 0 och upp till 512, och kan inte ta bort det. Valfritt. |

## recipe_book_place

En spelare valde ett recept i receptboken, så servern ska just flytta deras föremål till tillverkningsrutnätet eller ugnen de har öppen. Den kommer även när de har för få föremål och bara skulle se vad som saknas. Att avbryta flyttar ingenting. Inget `inventory_click` kommer för det. Den kommer även för `crafting_transfer`, när spelaren har föremålen och de ger ett recept.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 84 | 1.30 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `inventory` | [`handle:inventory`](README.md#handles) | nej | Det öppna inventariet. |
| `recipe` | `str` | nej | Receptets ID. |
| `all` | `bool` | nej | Om de bad om så många som får plats, med skift-klick. |

## player_attack_block

En spelare vänsterklickade på ett block: spelaren börjar gräva i det, eller bryter det direkt i kreativt läge eller där det går av en enda träff. Den tillfrågas innan något händer med det, alltså innan ett notblock spelar, redstonemalm lyser upp eller ett verktygs träffeffekter körs, och före `player_break_check`. Att avbryta lämnar blocket som det är och avslutar grävandet, så det bryts inte heller av att knappen hålls nere. Blocket och det som finns i det, som en skylts text, skickas till spelaren igen. Den tillfrågas inte för ett block utom räckhåll, i skyddet runt spawn eller utanför världsgränsen, för ett som en skyddsbox hindrar spelaren från att bryta eller som är dolt för spelaren, eller där äventyrsläget inte låter spelaren bryta det.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 85 | 1.41 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen de är i. |
| `pos` | `block_pos` | nej | Blocket. |
| `face` | [`enum:Face`](types.md#face) | nej | Sidan som klickades. |
| `state` | `u32` | nej | Dess blocktillstånds-id vid körning. |
| `item` | `item` | nej | Föremålet i huvudhanden, utelämnat om den är tom. Valfritt. |

## projectile_prepare

Utlöses en gång innan en spelare laddar ett armborst, skjuter en salva, kastar ett föremål, kastar ut fiskelinan, skickar i väg ett enderöga eller använder en raket. Avbryt för att behålla ammunition, laddning och hållbarhet. Laddning och avfyrning är separata handlingar. Att veva in linan och använda Riptide utlöser inte händelsen. Om frågan hoppas över nekas också användningen. Ett enderöga frågar innan sökningen efter ett fäste börjar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 86 | 1.59 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som använder föremålet. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som används. |
| `item` | `item` | nej | Hela stapeln i handen före användning, inklusive alla laddade projektiler. |
| `ammo` | `item` | nej | Den valda ammunitionsstapeln före uttag eller den första laddade projektilen när ett armborst avfyras. Utelämnas utan separat ammunition. Valfritt. |
| `phase` | [`enum:ProjectilePhase`](types.md#projectilephase) | nej | Om spelaren laddar eller skjuter. |
| `power` | `f32` | nej | Bågens skottstyrka från 0,1 till 1. Saknas för andra föremål. Valfritt. |

## projectile_fired

Utlöses en gång per spelarprojektil som världen godkänner, även kastade treuddar, raketer som avfyras för hand och enderögon. Uteblir om avfyrningen avbryts eller projektilen nekas inträde i världen. Körs före de förtrollningar som verkar när projektilen skapas. Meddelandet kan utebli om spelarens budget tar slut eller händelsen är för stor. Räkna inte ammunition med hjälp av meddelandena.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 87 | 1.59 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som använder föremålet. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som används. |
| `item` | `item` | nej | Hela stapeln i handen före användning, inklusive alla laddade projektiler. |
| `ammo` | `item` | nej | Exakt den pil eller raket som vapnet avfyrade. Utelämnas utan separat ammunition. Valfritt. |
| `projectile` | [`handle:entity`](README.md#handles) | nej | Den godkända projektilen. Känn igen den på det här handtaget i `projectile_hit`. |
| `shot` | `i64` | nej | Ett positivt skottnummer för spelarens aktuella anslutning. Alla projektiler i en salva har samma nummer. |
| `index` | `i32` | nej | Platsen i salvan räknat från 0, alltid 0 för ett enskilt skott. Avbrutna, nekade eller överhoppade projektiler lämnar luckor. |

## item_damage

Ett föremål som en spelare använder eller bär är på väg att förlora hållbarhet. Avbryt för att skona föremålet. Handlingen fortsätter.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 88 | 1.60 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `item` | `item` | nej | Stapeln före ändringen. |
| `slot` | `i32` | nej | Ursprunglig inventarieplats eller -1 för ett föremål på markören eller utanför inventariet. |
| `amount` | `i32` | ja | Förlust av hållbarhet efter förtrollningar. Ange noll för att undvika förlusten. |
| `asked` | `i32` | nej | Kostnad i hållbarhet före förtrollningar. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten som använder eller bär föremålet. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där entiteten finns. |
| `equipment` | `str` | nej | Utrustningsplatsen, till exempel mainhand eller chest. |
| `left` | `i32` | nej | Återstående hållbarhet före ändringen. |
| `max` | `i32` | nej | Maximal hållbarhet. |
| `can_break` | `bool` | nej | Om denna användning kan förstöra föremålet. |

## mob_item_damage

En varelses utrustning är på väg att förlora hållbarhet. Avbryt för att skona föremålet.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 89 | 1.60 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten som använder eller bär föremålet. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där entiteten finns. |
| `equipment` | `str` | nej | Utrustningsplatsen, till exempel mainhand eller chest. |
| `item` | `item` | nej | Stapeln före ändringen. |
| `amount` | `i32` | ja | Förlust av hållbarhet efter förtrollningar. Ange noll för att undvika förlusten. |
| `asked` | `i32` | nej | Kostnad i hållbarhet före förtrollningar. |
| `left` | `i32` | nej | Återstående hållbarhet före ändringen. |
| `max` | `i32` | nej | Maximal hållbarhet. |

## item_mend

Erfarenhet ska reparera ett föremål. Avbryt för att lämna föremålet som det är och ge spelaren den återstående erfarenheten.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 90 | 1.60 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `item` | `item` | nej | Stapeln före ändringen. |
| `slot` | `i32` | nej | Ursprunglig inventarieplats eller -1 för ett föremål på markören eller utanför inventariet. |
| `orb` | [`handle:entity`](README.md#handles) | nej | Erfarenhetsklotet. Utelämnas för erfarenhet från gruvdrift. Valfritt. |
| `points` | `i32` | nej | Erfarenhet som fortfarande är tillgänglig. |
| `amount` | `i32` | ja | Hållbarhet som ska återställas. Kan överstiga worth upp till skadan på målet. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där entiteten finns. |
| `equipment` | `str` | nej | Utrustningsplatsen, till exempel mainhand eller chest. |
| `target` | `i32` | ja | Platsen med föremålet som ska repareras. Ange ett inventarieindex från 0 till 40. |
| `worth` | `i32` | nej | Hållbarhet som den tillgängliga erfarenheten skulle kunna återställa. |
| `left` | `i32` | ja | Erfarenhet att behålla, från noll till points. Den vanliga kostnaden avrundas nedåt och kan bli noll. Valfritt. |

## anvil_prepare

Ett städ räknar ut vad dess staplar ger efter att någon av dem eller namnet har ändrats. Den utlöses inte när den första platsen är tom. Det hanterarna lämnar efter sig är det menyn visar, det spelaren får genom att ta resultatet och vad det kostar. Avbryts den finns inget att ta. Att ta resultatet tömmer den första platsen, använder `materials` av den andra och `cost` nivåer, och kan skada städet. En spelare i kreativt läge betalar inget och har ingen `limit`. Om staplarna inte ryms i händelsen loggar servern en varning och använder resultatet från vanilla.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 91 | 1.61 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Städet. Utelämnas om menyn öppnades utan ett block. Valfritt. |
| `first` | `item` | nej | Stapeln på den första platsen. |
| `second` | `item` | nej | Stapeln på den andra platsen. Utelämnas om den är tom. Valfritt. |
| `name` | `str` | nej | Namnet som skrivits, högst 50 tecken, tomt om det inte finns något. Klienten skickar ett för varje tangenttryckning. |
| `result` | `item` | ja | Det som blir till. Utelämnas om det inte blir något. Det finns med även när det är för dyrt för att erbjudas. Sätt det för att göra något som vanilla inte gör. Valfritt. |
| `cost` | `i32` | ja | Nivåerna det kostar, 0 till 32767. 0 gör det gratis. |
| `materials` | `i32` | ja | Hur många av den andra stapeln som används, högst så många som finns. |
| `limit` | `i32` | ja | Kostnaden där det blir för dyrt, 40 i vanilla och minst 1. Att bara byta namn är aldrig för dyrt. Klienten visar ”För dyrt!” från 40 oavsett vad det här är, men resultatet går att ta. |
| `uncapped` | `item` | nej | Det som skulle bli till utan att någon förtrollning hålls till sin högsta nivå. Utelämnas om det inte är någon skillnad. Valfritt. |
| `uncapped_cost` | `i32` | nej | Vad `uncapped` skulle kosta. Det kan vara mer än 32767. En hanterare kan sätta `cost` till högst 32767. Valfritt. |

## grindstone_prepare

En slipsten räknar ut vad dess staplar ger efter att någon av dem har ändrats. Den utlöses inte när båda platserna är tomma. Det hanterarna lämnar efter sig är det menyn visar och det spelaren får genom att ta resultatet. Avbryts den finns inget att ta. Att ta resultatet tömmer båda platserna. Båda platserna tar som i vanilla bara emot föremål som kan slitas eller har förtrollningar. Om staplarna inte ryms i händelsen loggar servern en varning och använder resultatet från vanilla.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 92 | 1.61 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Slipstenen. Utelämnas om menyn öppnades utan ett block. Valfritt. |
| `first` | `item` | nej | Stapeln på den övre platsen. Utelämnas om den är tom. Valfritt. |
| `second` | `item` | nej | Stapeln på den nedre platsen. Utelämnas om den är tom. Valfritt. |
| `result` | `item` | ja | Det som blir till. Utelämnas om det inte blir något. Sätt det för att göra något som vanilla inte gör. Valfritt. |
| `xp_min` | `i32` | ja | Den minsta erfarenheten den släpper, 0 till 1000000. |
| `xp_max` | `i32` | ja | Den största erfarenheten den släpper, 0 till 1000000. Mängden dras mellan de två när resultatet tas. Under `xp_min` räknas den som `xp_min`. |

## enchanting_prepare

Ett förtrollningsbord räknar ut sina tre erbjudanden efter att dess föremål eller lapis lazuli har ändrats. Den utlöses för alla föremål, men inte utan något. Det hanterarna lämnar efter sig är det menyn visar och det varje knapp ger. Avbryts den finns inga erbjudanden. Fröet förblir detsamma.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 93 | 1.61 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Bordet. Utelämnas om menyn öppnades utan ett block. Valfritt. |
| `item` | `item` | nej | Föremålet. |
| `enchantable` | `bool` | nej | Om vanilla förtrollar föremålet vid ett bord. Vanilla gör inga erbjudanden för annat, men det kan en hanterare. |
| `shelves` | `i32` | nej | Bokhyllor som når bordet, 0 till 32. Vanilla räknar högst 15. |
| `lapis` | `i32` | nej | Lapis lazuli i bordet. |
| `seed` | `i32` | nej | Fröet som erbjudandena görs av. |
| `offers` | `list:nbt` | ja | De tre erbjudandena uppifrån och ned, vart och ett ett compound med `required_level`, nivån det kräver från 0 till 32767, där 0 är inget erbjudande, `enchantments`, allt det ger, som nivåer från 1 till 255 efter ID, och `clue` och `clue_level`, den förtrollning spelaren får se. Saknas `clue` väljer servern en av dem erbjudandet ger, och är den tom visas ingen. Det första tar 1 nivå och 1 lapis lazuli, det andra 2 och det tredje 3. Ändras det ett erbjudande ger flyttas ledtråden till något det fortfarande ger, om inte ledtråden ändras samtidigt. |

## enchanting_apply

En spelare är på väg att förtrolla ett föremål vid ett förtrollningsbord. Spelaren har nivån och den lapis lazuli som erbjudandet kräver, utom i kreativt läge. Avbryts den tas ingenting, och erbjudandena och fröet är som förut. Den utlöses inte för ett erbjudande som inte ger något.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 94 | 1.61 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Bordet. Utelämnas om menyn öppnades utan ett block. Valfritt. |
| `button` | `i32` | nej | Erbjudandet, 0 till 2 uppifrån och ned. |
| `item` | `item` | ja | Föremålet innan det förtrollas. Sätt det för att förtrolla ett annat i stället. En bok blir en förtrollad bok efteråt. |
| `enchantments` | `nbt` | ja | Det som det är på väg att få, som nivåer från 1 till 255 efter ID. En förtrollning som föremålet har på en högre nivå behåller den nivån. Ett tomt compound lägger inte till någon, men resten händer ändå. |
| `clue` | `str` | nej | Förtrollningen spelaren fick se. Utelämnas om det inte var någon. Valfritt. |
| `clue_level` | `i32` | nej | Nivån på `clue`. Valfritt. |
| `required_level` | `i32` | nej | Nivån erbjudandet kräver. |
| `levels` | `i32` | ja | Nivåer det tar, 1 till 3 i vanilla och minst 0. En spelare i kreativt läge betalar dem också. Har någon annan färre händer ingenting. |
| `lapis` | `i32` | ja | Lapis lazuli det tar, 1 till 3 i vanilla och minst 0. En spelare i kreativt läge betalar ingen. Finns det färre i bordet händer ingenting. |

## smithing_prepare

Smidesbordet har ett resultat för de aktuella ingredienserna. Hanterare kan ändra resultatet och hur många smidesmallar och tillsatser som används. Det går alltid åt ett grundföremål. Vid avbrott finns inget att hämta. Varje nytt resultat kräver ett nytt beslut även med staplade föremål. Om staplarna inte ryms i händelsen loggar servern en varning och använder resultatet från vanilla.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 95 | 1.61 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Smidesbordet, utelämnat om det öppnades utan ett block. Valfritt. |
| `recipe` | `str` | nej | ID för det matchande receptet, om det finns något. Händelsen utlöses för närvarande bara när ett recept matchar. Valfritt. |
| `template` | `item` | nej | Stapeln med smidesmallar, utelämnad om tom. Valfritt. |
| `base` | `item` | nej | Stapeln med grundföremål. |
| `addition` | `item` | nej | Stapeln med tillsatser, utelämnad om tom. Valfritt. |
| `result` | `item` | ja | Resultatet som spelaren får, utelämnat när inget finns att ta. Ange en tom byteföljd för att ta bort resultatet. Valfritt. |
| `template_cost` | `i32` | ja | Antalet smidesmallar som används, från noll till antalet på platsen. |
| `addition_cost` | `i32` | ja | Antalet tillsatser som används, från noll till antalet på platsen. |

## projectile_enter_liquid

En projektil kom in i vatten eller lava. Varje gång projektilen kommer in i vätskan rapporteras det, även i vattenfyllda block. Det räknas inte om den startar eller stannar kvar i vätskan. Servern undersöker högst 256 block per rörelsesegment. Händelsen kan inte avbrytas.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 96 | 1.71 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | nej | Projektilen. Matcha den mot `projectile_fired` för att hitta föremålet som sköt iväg den. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där projektilen finns. |
| `pos` | `block_pos` | nej | Det första blocket i den här sammanhängande sträckan med vätska. |
| `fluid` | `str` | nej | `minecraft:water` eller `minecraft:lava`. |
| `shooter` | [`handle:entity`](README.md#handles) | nej | Den levande entitet som äger projektilen, om den finns tillgänglig i den här världen. Valfritt. |

## jukebox_playlist_advance

En jukebox ska byta skiva med behållaren ovanför. Ett avbrott lämnar båda staplarna på plats. Markören står kvar på den valda platsen. Om den gamla skivan skulle spelas igen gör den det. En tom jukebox kan försöka igen nästa tick.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 97 | 1.73 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Jukeboxen. |
| `playlist` | `block_pos` | nej | Behållaren ovanför. |
| `inventory` | [`handle:inventory`](README.md#handles) | nej | En skrivskyddad ögonblicksbild av spellistan, endast giltig i den här hanteraren. För en dubbelkista bara halvan ovanför jukeboxen. |
| `slot` | `i32` | nej | Den valda platsen i spellistan, räknat från noll. |
| `next_disc` | `item` | nej | Skivan på den platsen. |
| `current_disc` | `item` | nej | Skivan i jukeboxen, utelämnad om den är tom. Valfritt. |

## experience_orb_rules

Bestämmer hur erfarenhetsklot slås ihop och plockas upp i alla världar under detta tick. Varje tick börjar med standardvärdena från Vanilla.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 98 | 1.75 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `merge_distance` | `f64` | ja | Hur många block utanför varje sida av sin begränsningslåda ett klot letar efter andra att slås ihop med, från 0 till 8. Standard är 0,5. |
| `combine_values` | `bool` | ja | Om klot med alla värden slås ihop till ett med summan, upp till 32 767 erfarenhetspoäng. Standard är false, och då slås bara samma klot ihop som i Vanilla. |
| `pickup_limit` | `i32` | ja | Hur många klot en spelare plockar upp på en gång, från 1 till 1 024. Standard är 1. Med väntetid 0 kan de komma från flera staplar, annars bara från den första. |
| `pickup_delay` | `i32` | ja | Tick till nästa upplockning, från 0 till 20. Standard är 2. |

## player_client_tick_end

Servern behandlar ett `client_tick_end`-paket innan den nollställer spelarens rörelseflaggor. Klienten kan skicka flera sådana paket under ett servertick eller inga alls.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 99 | 1.76 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |

## player_sign_command

Utlöses före varje kommando på den sida som spelaren klickade på, om skylten får köra kommandon. Om du avbryter stoppas kommandot och resten av åtgärderna för klicket. Bara ett plugin med `console` kan ändra kommandot.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 100 | 1.76 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som klickade på skylten. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där skylten står. |
| `pos` | `block_pos` | nej | Skyltens blockposition. |
| `front` | `bool` | nej | Sant för skyltens framsida och falskt för baksidan. |
| `command` | `str` | ja | Kommandot utan den första inledande `/`, om det finns en. |

## player_natural_spawning

Anropas högst en gång per tick för varje spelare som inte är åskådare, före naturlig spawning och bara när någon sorts mob ligger under sin gräns. En spelare som håller på att koppla från tillfrågas inte och räknas med standardradien. Om händelsen avbryts utgår spelarens bidrag för den här ticken. En annan spelare kan fortfarande tillåta samma chunk.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 101 | 1.82 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren, även i kreativt läge. |
| `world` | [`handle:world`](README.md#handles) | nej | Spelarens värld. |
| `radius` | `i32` | ja | Radien i chunkar, från början 8. Heltal från 0 till 8 godtas. Noll bidrar inte med några chunkar. En grupp kan bara börja i en tillåten chunk där det horisontella avståndet till mitten i block är mindre än 16 gånger radien. |

## fishing_hook_state

En fiskekrok är på väg att byta tillstånd. Ändringen kan inte avbrytas. Inget meddelande skickas när kroken kastas ut eller tas bort.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 102 | 1.87 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | nej | Fiskekroken. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där kroken finns. |
| `before` | [`enum:FishingHookState`](types.md#fishinghookstate) | nej | Det aktuella tillståndet. |
| `after` | [`enum:FishingHookState`](types.md#fishinghookstate) | nej | Nästa tillstånd. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som fiskar, om spelaren fortfarande är i den här världen. Valfritt. |

## entity_land

En spelare eller levande entitet har fallit på ett block. Avbryt för att hindra blockets reaktion på fallet och skadan.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 103 | 1.88 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten som landade. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket under entiteten. |
| `state` | `u32` | nej | Blocktillståndets ID under körning. |
| `distance` | `f64` | ja | Fallhöjden i block, ändlig och minst noll. |

## player_teleport_result

Bara den plugininstans som anropade `player_teleport_request` får resultatet. Kräver `world_write`. Målet följer bara med efter en genomförd flytt.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 104 | 1.89 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `request` | `i64` | nej | Numret som anropet gav. |
| `reason` | `str` | nej | `moved` vid genomförd flytt, `unavailable` om spelaren har lämnat, är död eller inte har återuppstått, eller om världen saknas, `unloaded` om chunkar saknas eller `denied` vid avslag. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen efter flytten. Valfritt. |
| `position` | `vec3` | nej | Fötternas position efter omdirigeringar. Valfritt. |
| `yaw` | `f32` | nej | Den slutliga horisontella vinkeln i grader. Valfritt. |
| `pitch` | `f32` | nej | Den slutliga vertikala vinkeln i grader. Valfritt. |

## phantom_spawn

Servern har hittat en plats för en grupp fantomer på grund av sömnbrist. Den frågar en gång per medlem innan gruppen skapas. Avbryt för att hoppa över en medlem. Varje fantom som skapas utlöser fortfarande entity_spawn.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 105 | 1.91 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren vars sömnbrist gav upphov till gruppen. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Det föreslagna blocket som är gemensamt för hela gruppen. |
| `index` | `i32` | nej | Medlemmens plats i den ursprungliga gruppen, räknat från noll. |
| `count` | `i32` | nej | Antalet fantomer som lottades fram före eventuella avbrott. |
| `abort_group` | `bool` | ja | Sätt till true och avbryt för att hoppa över resten av den här spelarens grupp. Standardvärdet är false. Övriga spelare får fortfarande sin tur. |

## entity_effect_tick

En aktiv effekt ska precis verka. Om du avbryter hoppas bara den här gången över. Tiden fortsätter att gå.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 106 | 1.95 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Spelaren, varelsen eller rustningsstället som påverkas. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nej | Den aktiva statuseffekten. |
| `duration` | `i32` | nej | Återstående tick före den här verkan, eller -1 för en effekt utan tidsgräns. |
| `amplifier` | `i32` | nej | Effektens nivå minus ett. |
| `flags` | `u32` | nej | Lägg till 1 för omgivningseffekt, 2 för partiklar och 4 för ikonen. |
| `player` | [`handle:player`](README.md#handles) | nej | Finns bara när den berörda entiteten är en spelare. Valfritt. |

## fishing_hook_progress

En fisk har börjat närma sig, nappat eller släppt taget. Meddelandet kan inte avbrytas.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 107 | 1.109 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | nej | Fiskekroken. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där kroken finns. |
| `phase` | [`enum:FishingHookProgress`](types.md#fishinghookprogress) | nej | Det som just hände vid kroken. |
| `ticks` | `i32` | nej | Den nya räknaren för närmandet eller nappet, noll om fisken släppte taget. Regn och tak påverkar hur fort fisken närmar sig. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som fiskar, om spelaren fortfarande är i den här världen. Valfritt. |

## player_block_contact

En spelare vidrör ett av de inbyggda block som står i händelseguiden, till exempel eld eller spindelväv. Senare versioner kan lägga till fler. Avbryt för att hoppa över just det blockets reaktion på den kontakten. Samma block kan fråga igen vid nästa tick.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 108 | 1.116 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket som spelaren vidrörde. |
| `state` | `u32` | nej | Blocktillståndets ID under körning. |

## player_spin_contact

Innan en snurrande spelare träffar en annan spelare, en varelse eller ett rustningsställ. Avbryt för att hoppa över det målet. Snurren kan träffa nästa mål under samma tick. En tillåten träff avslutar snurren och vänder rörelsen som vanligt. Klienten kan fortfarande förutse en studs.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 109 | 1.117 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten, som också kan vara en spelare. |

## thrown_egg_hatch

Ett kastat ägg har träffat något. Om du avbryter kläcks inget ur ägget. Ägg som kläcks som block, till exempel sköldpaddsägg, ingår inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 110 | 1.127 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | nej | Ägget vid träffen. Du kan läsa dess ögonblicksbild under anropet. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där ägget träffade något. |
| `item` | `item` | nej | Föremålsstapeln som ägget bar med sig. |
| `shooter` | [`handle:entity`](README.md#handles) | nej | Den levande entitet som kastade ägget, om den fortfarande finns tillgänglig i den här världen. Valfritt. |
| `rolled` | `i32` | nej | Hur många kycklingar ägget drog, från 0 till 4. Påverkas inte när `count` ändras. |
| `count` | `i32` | ja | Antalet mobbar som servern försöker kläcka, från 0 till 4. Ändringar kräver `world_write`. |
| `kind` | [`handle:registry_entry`](README.md#handles) | ja | Mobtypen som kan framkallas, från början `minecraft:chicken`. Ändringar kräver `world_write`. |

## entity_construct

Ett färdigt mönster håller på att bli en golem eller en wither. Avbryt för att lämna mönstret orört.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 111 | 1.131 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Den föreslagna entiteten. Läs ögonblicksbilden under anropet. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen som innehåller mönstret. |
| `blocks` | `list:block_pos` | nej | Positionerna i mönstret i den ordning de rensas, inklusive platser som måste vara luft. |
| `states` | `nbt` | nej | En heltalsvektor med körtids-ID:n för blocktillstånden i samma ordning som `blocks`. |

## sulfur_cube_swallow

En svavelkub har tagit emot ett block från en spelares hand. Avbryt för att låta båda staplarna ligga kvar. Att ändra det föreslagna föremålet kräver `world_write` och lämnar spelarens stapel orörd.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 112 | 1.133 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Svavelkuben. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som användes. |
| `old` | `item` | nej | Blocket som kuben skulle spotta ut, om den har ett. Valfritt. |
| `item` | `item` | ja | Ett block att svälja. Det slutliga blocket måste gå att svälja och ha en annan typ än det förra. |

## sulfur_launch

En gejser från kraftfullt svavel har gett en entitet fart uppåt. Varje tillämpad impuls rapporteras, även för spelare. Filtret väljer entiteten som sköts upp. Anropet hoppas över om plugins inte har någon tid kvar i den ticken.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 113 | 1.133 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket av kraftfullt svavel. |
| `source` | `block_pos` | nej | Platsen där gejsern bryter fram ovanför vattnet. |
| `velocity` | `vec3` | nej | Hastigheten som impulsen tillförde, i block per tick. |
| `motion` | `vec3` | nej | Hastigheten direkt efter impulsen, i block per tick. |

## dragon_cloud

Drakens andedräkt eller ett av drakens eldklot är på väg att bilda ett moln. Ett avbrott hindrar molnet och, för eldklot, partikeleffekten vid träffen. Även efteråt kan `entity_spawn` hindra molnet från att bildas.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 114 | 1.133 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Molnet innan det bildas. Läs av mittpunkten med `entity_snapshot`. |
| `source` | [`handle:entity`](README.md#handles) | nej | Draken eller eldklotet. Jämför eldklotet med `projectile` i `projectile_hit` även om det redan har försvunnit. |
| `cause` | `str` | nej | `breath` för en sittande drakes andedräkt, `fireball` för ett eldklot som träffar något. |
| `radius` | `f32` | nej | Ursprunglig radie i block. |
| `wait_ticks` | `i32` | nej | Antal tick innan molnet börjar ge effekter. |
| `duration` | `i32` | nej | Antal aktiva tick efter väntetiden om molnet inte tas bort tidigare. |
| `targets` | [`list:handle:entity`](README.md#handles) | nej | För ett eldklot, upp till 1024 kandidater till mittpunkten i sökordning. Listan kan vara tom. Alla kandidater behöver inte träffas. Valfritt. |
| `more` | `bool` | nej | För ett eldklot, sant om någon kandidat utelämnades. Valfritt. |

## player_change_server

En spelare ska just skickas till en annan server i nätverket med `player_change_server`. Att avbryta behåller spelaren här. Händelsen utlöses inte när nätverket skickar tillbaka en spelare till ingångsservern, till exempel efter en utkastning.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 115 | 1.136 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `server` | `str` | ja | Den andra serverns ID. Är det inte en annan server i nätverket behålls det tidigare. |

## mob_block_contact

En mobb rörde vid ett block som kan påverka den. Avbryt för att hoppa över effekten av just det blocket den här gången. Andra block och vätskor verkar fortfarande. Filtret väljer mobben.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 116 | 1.139 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Mobben. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket som mobben rörde vid. |
| `state` | `u32` | nej | Blocktillståndets ID under körning vid kontakten. |

## structure_placed

Ett `/place structure`-kommando slutförde placeringen i alla chunkar utan fel. Händelsen utlöses en gång i regionen för den angivna positionen. Naturlig generering och andra placeringskommandon ingår inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 117 | 1.141 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där kommandot kördes. |
| `structure` | `str` | nej | Strukturens id med namnrymd. |
| `pos` | `block_pos` | nej | Den angivna blockpositionen. |
| `min` | `block_pos` | nej | Delarnas lägsta koordinater efter placeringen, inklusive gränserna. |
| `max` | `block_pos` | nej | Delarnas högsta koordinater efter placeringen, inklusive gränserna. |
| `piece_count` | `i32` | nej | Antalet delar i den slutliga strukturstarten. |

## plugin_broadcast

Ett tilläggs systemmeddelande är klart vid barriären. Kräver `broadcast_filter`. Om händelsen avbryts skickas meddelandet varken till spelarna eller konsolen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 118 | 1.146 | global | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `plugin` | `str` | nej | ID för insticksprogrammet som skickade meddelandet. Ett insticksprogram tar även emot sina egna meddelanden. |
| `message` | `text` | ja | Textkomponenten som ska skickas. |
| `permission` | `str` | nej | Den ursprungliga behörighetsnoden eller en tom sträng för alla. |
| `players` | [`list:handle:player`](README.md#handles) | nej | Anslutna spelare med behörighet i den ordning de anslöt. Ingen hanterare kan lägga till spelare. |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | ja | Hoppa över dessa spelare. Den nya listan ersätter tidigare undantag. Okända eller upprepade handtag har ingen effekt. Valfritt. |
| `console` | `bool` | ja | Om konsolen ska få en kopia. Startvärdet är sant. |

## service_change

Ett annat plugin började eller slutade exportera en tjänst. Kräver `events` och `messaging`.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 119 | 1.149 | global | nej | `services` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `plugin` | `str` | nej | Id för det plugin som exporterar tjänsten. |
| `name` | `str` | nej | Tjänstens publika namn utan prefixet `live:`. |
| `version` | `str` | nej | Den exporterade versionen utan metadata om bygget. |
| `reason` | `str` | nej | `export` lägger till en registrering. Aviseringarna `reload`, `unload`, `faults` och `budget` tar bort en registrering. |

## terrain_result

Skickar resultaten till den plugininstans som begärde dem. Varje rad beskriver en tidigare kontroll. Kontrollera chunken igen innan du använder den.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 120 | 1.154 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `request` | `i64` | nej | Det positiva nummer som `terrain_request_batch` returnerar. |
| `world` | [`handle:world`](README.md#handles) | nej | Den begärda världen. Handtaget kan ha blivit ogiltigt. |
| `chunks` | `nbt` | nej | I begärans ordning, inklusive dubbletter. Varje sammansatt tagg innehåller chunkkoordinaterna `x` och `z`, serverns `tick` och en `status` som är `ready`, `expired` eller `closed`. `tick` är tidpunkten för kontrollen så som `server_tick` anger den. Senare versioner kan lägga till fler statusar. |

## player_profile_result

Resultatet skickas till den instans av pluginen som frågade. Kräver `net_http`. Leveransen upphör när pluginen läses in på nytt eller inaktiveras. Pågående tjänsteanrop tar upp plats tills servern har hämtat svaren.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 121 | 1.160 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `request` | `i64` | nej | Det positiva nummer som uppslaget gav tillbaka. Om ett kommando svarar med ett fel kastar servern de uppslag som kommandot köade. |
| `cached` | `bool` | nej | Träff i den delade profilcachen med begränsat utrymme. Även sparade negativa svar räknas. |
| `status` | `i32` | nej | `ok` för en profil, `not_found` om inget konto stämmer eller ett uppslag enbart i cachen inte hittar något, `io_error` om kontotjänsterna misslyckades eller har paus efter fel, `budget_exceeded` om profilen är för stor. |
| `profile` | `nbt` | nej | UUID, namn och egenskaper med eventuella signaturer. Servern kan gruppera egenskaperna efter namn när händelsen skapas. Valfritt. |

## portal_exit

Utlöses en gång för entiteten som går genom portalen när landningsplatsen och hastigheten är kända, efter `portal_use` och eventuella ändringar i `player_teleport`. Filtret väljer den entiteten. Resan kan fortfarande misslyckas. Det krävs `world_write` för att ange eller ta bort `velocity`. Händelsen kan inte avbrytas. Avbryt `portal_use` för att stoppa en resa.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 122 | 1.164 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten som reser, i världen den ger sig av från. Allt utom spelare läser du med `entity_snapshot`. Dess NBT kan inte läsas här, och på väg till en annan värld ger de andra anropen `stale_handle`. |
| `from` | [`handle:world`](README.md#handles) | nej | Världen den lämnar. |
| `to` | [`handle:world`](README.md#handles) | nej | Målvärlden efter eventuella ändringar. |
| `portal` | `str` | nej | Den ursprungliga vägen, `nether`, `end` eller `gateway`. |
| `destination` | `vec3` | nej | De slutliga koordinaterna för landningen i `to`. |
| `before` | `vec3` | nej | Rörelsen som används i beräkningen. För en spelare är det den senaste rörelse som servern känner till. Ett fordon kan använda förarens rörelse. Den kan skilja sig från den lagrade hastigheten. |
| `proposed` | `vec3` | nej | Den vanliga absoluta hastigheten efter en eventuell vridning eller nollställning, i block per tick. Den kan ligga utanför det `velocity` godtar. |
| `velocity` | `vec3` | ja | Absolut hastighet för den här resan. Fältet saknas från början. Varje komponent måste vara ett ändligt tal från och med -10 till och med 10 block per tick. Även värdet i `proposed` ger absolut hastighet när du anger det. Ta bort fältet för att behålla de vanliga relativa flaggorna. Valfritt. |

## player_drop_result

Resultatet av det köade kastet. Kräver `world_write`. Bara den plugininstans som begärde kastet får resultatet, och bara medan både den och spelarens session är aktiva. Om kommandot misslyckas förkastas begäran.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 123 | 1.169 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som körde kommandot. |
| `request` | `i64` | nej | Talet som skickades med anropet. |
| `slot` | `i32` | nej | Platsen föremålen kom från eller -1 om pluginen angav stapeln. |
| `removed` | `i32` | nej | Antalet som togs ur inventariet. Noll om kastet nekades eller om pluginen angav stapeln. |
| `emitted` | `i32` | nej | Antalet som dök upp i världen efter eventuella ändringar. Noll om kastet nekades. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Den nya föremålsentiteten, bara om kastet lyckades. Valfritt. |
| `reason` | `str` | nej | `dropped` om kastet lyckades, `denied` om det nekades eller `changed` om villkoren inte längre var uppfyllda. `vanished` om en hanterare av `item_drop` satte `spawns` till false: Stacken är borta från inventariet och inget föremål dök upp. |

## player_bed_enter

En spelare ska just somna i en säng, efter att alla kontroller har godkänts. Spelarens återuppståndelsepunkt är redan satt. Om du avbryter förblir spelaren vaken och får inget meddelande.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 124 | 1.180 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där sängen står. |
| `pos` | `block_pos` | nej | Sängens huvudände. |

## player_bed_leave

En spelare har stigit upp ur sängen på morgonen, med knappen, av en träff eller en teleportering. Lämnar spelaren servern sovande utlöses bara `player_quit`. Väcks spelaren av ett live-anrop från ett plugin utlöses inget.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 125 | 1.180 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där sängen står. |
| `pos` | `block_pos` | nej | Sängens huvudände. En halmsäng är redan borta. |

## player_game_mode_change

En spelares spelläge ska just ändras till ett annat. Om du avbryter behåller spelaren det gamla. En ändring som en hanterare av den här händelsen gör utlöser den inte igen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 126 | 1.180 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `old` | [`enum:GameMode`](types.md#gamemode) | nej | Läget spelaren är i. |
| `new` | [`enum:GameMode`](types.md#gamemode) | nej | Läget spelaren skulle hamna i. |
| `cause` | [`enum:GameModeCause`](types.md#gamemodecause) | nej | Varför det ändras. Senare versioner kan lägga till fler. |

## player_sign_change

En spelare har skrivit klart på en skylt som de får redigera. Om du avbryter förblir skylten som den var, och spelaren måste öppna den igen för att skriva.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 127 | 1.180 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där skylten står. |
| `pos` | `block_pos` | nej | Skyltens blockposition. |
| `front` | `bool` | nej | Sant för skyltens framsida och falskt för baksidan. |
| `lines` | `list:str` | ja | De fyra raderna som ren text, före textfiltret. En lista som sätts här måste ha fyra rader, var och en på högst 384 UTF-16-enheter och utan styrtecken eller `§`. En ändrad rad filtreras inte. |

## player_book_edit

En spelare sparar eller signerar en bok med fjäderpenna som de håller. Om du avbryter förblir boken som den var, och spelaren ser det. Det en hanterare ändrar i inventariet sker efter att boken har sparats.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 128 | 1.180 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `slot` | `i32` | nej | Inventarieplatsen där boken ligger, 0 till 8 eller 40 för andra handen. |
| `pages` | `list:str` | ja | Sidorna som ren text, före textfiltret. Högst 100, var och en på högst 1024 UTF-16-enheter. En ändrad sida filtreras inte. |
| `title` | `str` | ja | Titeln, bara när boken signeras. Den kan ändras till en annan på 1 till 32 UTF-16-enheter, men inte läggas till eller utelämnas. Valfritt. |

## player_custom_click

En spelares klient skickade en anpassad klickåtgärd, från en `custom`-klickhändelse i en text eller en dialogknapp. En klient kan när som helst skicka vilket ID och innehåll som helst, så kontrollera båda. Knappar i en `dialog` från `virtual_create` utlöser den inte, eftersom svaret går till dialogens egen hanterare.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 129 | 1.180 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `action` | `str` | nej | Åtgärdens ID, till exempel `shop:buy`. |
| `payload` | `nbt` | nej | Det som följde med. Det kan vara vilken NBT-tagg som helst, inte bara en compound. Valfritt. |

## player_trade

En spelare ska just göra en byteshandel med en bybo eller en kringresande handlare. Händelsen utlöses en gång per byte, innan något har betalats, och bara om bytet skulle gå igenom. Shift-klick och Ctrl+Q gör ett byte i taget. Om du avbryter ett stoppas klicket, och bytena före det står kvar. Inga fält kan ändras. Bytet faller också bort om en hanterare ändrar handlarens erbjudanden eller spelarens inventarium, markör, valda snabbfältsplats, meny, värld, spelläge eller position. Att döda spelaren eller ta bort handlaren sker först när hela klicket är klart, så avbryt också.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 130 | 1.182 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Bybon eller den kringresande handlaren. |
| `offer` | `i32` | nej | Erbjudandets plats i handlarens lista, från noll. |
| `cost` | `item` | nej | Vad bytet tar av det första föremålet det kräver, med eventuell rabatt. |
| `second_cost` | `item` | nej | Vad det tar av det andra föremålet, om det kräver ett. Valfritt. |
| `result` | `item` | nej | Vad bytet ger. |
| `batch` | `i32` | nej | Bytets nummer i det här klicket, från ett. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nej | Vad klicket gör. |
| `button` | `i32` | nej | Musknappen eller tangenten för snabbfältet. |

## player_station_take

En spelare ska just ta resultatet från en stenskärare, en vävstol eller ett kartritningsbord. Händelsen utlöses en gång per uttag, innan något har förbrukats, och bara om uttaget skulle gå igenom. Shift-klick, Ctrl+Q och dubbelklick tar ett resultat i taget. Om du avbryter ett uttag stoppas klicket, och uttagen före det står kvar. Inga fält kan ändras. Uttaget faller också bort om en hanterare ändrar det som är valt i menyn eller spelarens inventarium, markör, valda snabbfältsplats, meny, värld, spelläge eller position. Att döda spelaren eller ta bort blocket sker först när hela klicket är klart, så avbryt också. Menyer från `inventory_open_virtual` utlöser den inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 131 | 1.182 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Blocket i spelarens värld. Utelämnas för en meny som öppnades utan ett block. Valfritt. |
| `station` | [`enum:Station`](types.md#station) | nej | Vilket block det är. Senare versioner kan lägga till fler. |
| `recipe` | `str` | nej | Receptets id, bara för en stenskärare. Valfritt. |
| `inputs` | `nbt` | nej | Hela indatastackarna före det här uttaget, med platsen som nyckel. En stenskärare har bara `0`. En vävstol har baneret i `0`, färgämnet i `1` och ett eventuellt mönster i `2`. Ett kartritningsbord har kartan i `0` och det som läggs till i `1`. Tomma platser utelämnas. |
| `result` | `item` | nej | Resultatet som menyn visar det. En karta som förstoras eller låses får sitt nya id efter händelsen. |
| `batch` | `i32` | nej | Uttagets nummer i det här klicket, från ett. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nej | Vad klicket gör. |
| `button` | `i32` | nej | Musknappen eller tangenten för snabbfältet. |

## entity_tame

En varelse ska just få en spelare som ägare, för att spelaren matade den eller för att hästen de rider ger med sig. Händelsen utlöses innan något av det sker, och aldrig för ett försök som misslyckas. Om du avbryter blir det ett misslyckat försök: maten är förbrukad, och en häst som rids kastar av spelaren. Inga fält kan ändras. Vid matning händer ingenting och maten finns kvar om en hanterare tar bort eller flyttar varelsen, ändrar dess utrustning, eller ändrar spelarens föremål i handen, valda plats i snabbfältet, meny, värld, spelläge eller position. För en häst som rids räknas det som att avbryta om en hanterare flyttar spelaren eller hästen, tar bort hästen eller ändrar dess utrustning. Den utlöses inte när en räv eller ozelot börjar lita på en spelare, för ungar som föds tama, eller för kommandon och det plugins gör.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 132 | 1.184 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Varelsen. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som skulle bli ägaren. |

## entity_breed

Två varelser ska just få ungar. Händelsen utlöses innan ungen finns och innan någon av föräldrarna ändras, även för bybor som har hittat en ledig säng och för sköldpaddor, grodor och snifflare, som lägger ägg. Om du avbryter blir det ingen unge, inget ägg, ingen erfarenhet och inget framsteg. Djur är då inte längre kära och kan matas igen direkt. Bybor beter sig som om de inte hittade någon säng, och maten de åt kommer inte tillbaka. Det räknas som att avbryta om en hanterare tar bort eller flyttar en förälder eller ändrar dess utrustning. Inga fält kan ändras. Sedan följer `entity_spawn` med orsaken `breeding` för ungen. Avbryts bara den blir föräldrarna som om de hade fått ungen. Den utlöses inte för ett spawnägg som används på en varelse, för ägg som kläcks eller när en allay eller shulker blir två.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 133 | 1.184 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Föräldern som är i tur. |
| `partner` | [`handle:entity`](README.md#handles) | nej | Den andra föräldern. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som matade `entity`, annars den som matade `partner`. Saknas om ingen av dem är online, och för bybor. Valfritt. |
| `kind` | [`handle:registry_entry`](README.md#handles) | nej | Entitetstypen för ungen, eller för det som kommer ur äggen. |
| `egg` | `bool` | nej | Om de lägger ägg i stället. |

## entity_shear

En sax ska just ta något från en varelse: ull, svampar, en pumpa, en koppargolems blomma, blocket i en svavelkub, eller en sadel, matta, sele eller vargrustning. Händelsen utlöses för både spelare och utskjutare, innan något faller och innan saxen slits. Om du avbryter förblir varelsen och saxen som de var, och en utskjutare klickar som när den misslyckas. Inga fält kan ändras. Samma sak händer om en hanterare tar bort eller flyttar varelsen, ändrar dess utrustning, eller ändrar spelarens föremål i handen, valda plats i snabbfältet, meny, värld, spelläge eller position. För en svampko följer `entity_convert` innan något faller. Den utlöses inte för ett koppel som klipps av, för bikupor eller för det plugins gör.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 134 | 1.184 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Varelsen. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren med saxen. Valfritt. |
| `pos` | `block_pos` | nej | Utskjutaren, i varelsens värld. Valfritt. |
| `tool` | `item` | nej | Saxen. |
| `equipment` | `item` | nej | Det varelsen bär eller håller som skulle falla av. Saknas för ull, svampar och en pumpa. Valfritt. |

## entity_convert

En varelse ska just bli en annan sort. Inget av den nya finns ännu. Om du avbryter förblir den som den är, och en väntan som gått ut börjar om helt, så om en zombie i vatten frågas det inte igen förrän efter den. En bybozombie måste botas på nytt, och ett grodyngel börjar växa från början. En bybo som dödas av en zombie dör som av vilket annat slag som helst, blixten skadar en gris eller bybo som den skadar andra, och en svampko klipps inte. Det räknas som att avbryta om en hanterare tar bort eller flyttar varelsen eller ändrar dess utrustning. Annat som en hanterare gör med varelsen, som skada eller en effekt, kan komma efter förvandlingen och gå förlorat, så avbryt också om det måste räknas. Inga fält kan ändras. Sedan följer `entity_spawn` med orsaken `conversion` för den nya. Den utlöses inte för slem som delar sig, för en koppargolem som blir en staty, för varelser i en chunk som laddas eller för det plugins gör.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 135 | 1.184 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Varelsen som den är nu. |
| `kind` | [`handle:registry_entry`](README.md#handles) | nej | Entitetstypen den blir. |
| `cause` | [`enum:ConversionCause`](types.md#conversioncause) | nej | Orsaken. Senare versioner kan lägga till fler. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som klipper en svampko. Saknas annars. Valfritt. |

## block_form

Ett block ska just bildas av sig självt: kullersten, obsidian, basalt eller sten där lava möter något, skör is eller is av vatten, ett lager snö, eller betong av betongpulver. Händelsen utlöses innan blocket ändras, och inte för en ändring som ett skyddat område nekar. Att avbryta lämnar blocket som det är, och servern kan fråga igen nästa gång blocket uppdateras. Det som en spelare, en mob, ett kommando eller ett plugin placerar utlöser den inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 136 | 1.185 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket. |
| `state` | `u32` | nej | Id vid körning för blocktillståndet det har nu. |
| `result` | `u32` | ja | Id vid körning för blocktillståndet det får. Det kan ändras till vilket block som helst utom en vätska och, när `state` är ett betongpulver, ett betongpulver. |

## player_initial_spawn

Innan servern laddar området där spelaren ska börja. Välj värld och position tillsammans. Servern kontrollerar inte underlaget. Avbrott kopplar från spelaren. Gäller inte vid varm omstart eller återfödelse.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 137 | 1.187 | global | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren är ännu inte online. Endast för behörighetskontroller. |
| `uuid` | `str` | nej | UUID med gemener och bindestreck. |
| `name` | `str` | nej | Profilnamn. |
| `first_join` | `bool` | nej | Inga sparade spelardata eller tidigare besök. |
| `world` | [`handle:world`](README.md#handles) | ja | Inläst målvärld. |
| `at` | `vec3` | ja | Målposition. |
| `reason` | `text` | ja | Meddelande vid avbrott. |

## player_admission

Efter konfigurationen, precis före anslutning. Målet är bestämt. Avbryt för att neka tillträde.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 138 | 1.187 | global | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren är ännu inte online. Endast för behörighetskontroller. |
| `uuid` | `str` | nej | UUID med gemener och bindestreck. |
| `name` | `str` | nej | Profilnamn. |
| `first_join` | `bool` | nej | Inga sparade spelardata eller tidigare besök. |
| `world` | [`handle:world`](README.md#handles) | nej | Inläst målvärld. |
| `at` | `vec3` | nej | Målposition. |
| `reason` | `text` | ja | Meddelande vid avbrott. |

## player_advancement_criterion

Innan ett nytt kriterium uppfylls utanför ett direktanrop. Avbrott lämnar framstegen oförändrade.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 139 | 1.191 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelare. |
| `advancement` | `str` | nej | Framstegets ID. |
| `criterion` | `str` | nej | Kriteriets namn. |

## entity_change_block

En entitet ska just ändra ett block: en enderman tar eller ställer ner ett, ett fallande block landar, ett får betar, en zombie slår sönder en dörr, en mobb eller en spelare trampar ner åkerjord, en spelare äter av en tårta, sätter ett ljus på en, fyller en kompost, bearbetar ett block med hacka, spade eller yxa, vaxar koppar, sätter ett enderöga i en ram, häller vatten på jord, borstar misstänkt sand eller grus, plockar lysbär, får redstonemalm att lysa, smälter pudersnö eller tippar ett stort droppblad, en brinnande pil tänder TNT, en kastad vattenflaska släcker en eld, en ravager eller en wither krossar det som står i vägen, eller en båt ett näckrosblad. Att avbryta låter blocket vara. Ett fallande block som nekas försvinner och släpper inget.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket. |
| `from` | `u32` | nej | Tillståndet det har nu. |
| `state` | `u32` | nej | Tillståndet det får. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Valfritt. |

## entity_shoot

En spelare eller en mobb ska just skjuta med en pilbåge eller ett armborst. Utlöses före `entity_coming` för det som skjuts. Att avbryta håller projektilen utanför världen. Ammunitionen går åt ändå. `entity_coming` kommer inte för en projektil som en plugin tar bort här.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Den som skjuter. |
| `projectile` | [`handle:entity`](README.md#handles) | nej | Det som skjuts. Det kan läsas och ändras som vilken annan entitet som helst. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `weapon` | `item` | nej | Pilbågen eller armborstet. |
| `ammo` | `item` | nej | Det den skjuter med. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som håller vapnet. |
| `force` | `f32` | nej | Hur långt bågen spändes, från 0 till 1, eller en tredjedel av farten ett armborst eller en mobb skjuter med. |

## player_toggle

En spelare ska just börja eller sluta smyga, springa, flyga, glidflyga eller simma, så som klienten eller rörelsen säger. Att avbryta låter spelaren vara som förut, och klienten får veta det.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `what` | `str` | nej | `sneak`, `sprint`, `fly`, `glide` eller `swim`. |
| `on` | `bool` | nej | Om spelaren börjar. |

## player_food

En spelares mat ska just ändras för att spelaren äter, blir hungrig eller har en mättnadseffekt. Att avbryta låter mat och mättnad vara som de är.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 143 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `food` | `i32` | ja | Maten efteråt. Ett ändrat värde hålls mellan 0 och 20. |
| `item` | `item` | nej | Det spelaren äter. Valfritt. |
| `why` | `str` | nej | `eat`, `hunger` eller `effect`. |
| `whole` | `i32` | nej | Vad `food` skulle vara om inget höll det till 20. |

## entity_combust

En mobb, en spelare, ett tappat föremål eller en erfarenhetskula har fattat eld, innan det börjar brinna. Att avbryta ger tillbaka elden som fanns innan, oftast ingen. På en server med ett plugin gjort för Paper kommer den även för båtar, gruvvagnar, rustningsställ, projektiler och eldklot, varje gång eld tänder dem.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 144 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Den som brinner. |
| `seconds` | `f32` | ja | Hur länge, innan rustningen gör det kortare. |
| `by` | [`handle:entity`](README.md#handles) | nej | Entiteten som gjorde det, till exempel en brinnande zombie, en pil eller en blixt. Valfritt. |
| `why` | `str` | nej | `entity`, `fire`, `lava` eller `sun`. `other` är ett eldklots egen eld, eller ett rustningsställ som tänds av det som skadar det. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Valfritt. |

## player_fish

En spelare kastar ut ett fiskespö eller drar in det, eller en fisk kommer, nappar på kroken eller kommer undan. Att avbryta ett kast håller kroken utanför världen, att avbryta ett napp får fisken att försvinna innan någon ser eller hör den, och att avbryta resten låter kroken vara där den är. Att en fisk kommer eller kommer undan går inte att avbryta.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 145 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `hook` | [`handle:entity`](README.md#handles) | nej | Kroken. |
| `state` | `str` | nej | `fishing` vid kastet, `caught_fish`, `caught_entity`, `in_ground`, `reel_in`, eller `bite` när en fisk nappar, `lured` när en kommer och `failed_attempt` när en kom undan. |
| `caught` | [`handle:entity`](README.md#handles) | nej | Entiteten som dras in, eller föremålet som fångades, som inte är i världen än och kan ändras. Valfritt. |
| `xp` | `i32` | ja | Erfarenheten en fångst ger. Inte under 0. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som håller spöet. |

## player_shear

En spelare ska just klippa en mobb, och det är avgjort vad som kommer av. Att avbryta låter mobben och saxen vara som de är. `entity_shear` frågar före det och kommer först. Den gäller också för en sadel och annat som en mobb bär.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 146 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Mobben. |
| `item` | `item` | nej | Saxen. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som håller den. |
| `items` | `list:item` | ja | Det som klipps av. |

## player_bed

En spelare ska just lägga sig i en säng, försökte lägga sig i en som inte går att använda, eller går ur en. Avbryter du förblir de uppe, och för en säng som inte går att använda uteblir även meddelandet och explosionen. Att de går ur kan inte avbrytas.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 147 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Sängen. |
| `what` | `str` | nej | `enter` eller `leave`. |
| `result` | `str` | nej | Om de får sova: `ok`, `not_possible_now`, `not_possible_here`, `not_safe`, `too_far_away`, `obstructed` eller `explosion`. |
| `allows` | `bool` | ja | Om de får lägga sig. True för `ok` och false för de andra, om inte en hanterare ändrar det. |
| `explodes` | `bool` | ja | Om sängen exploderar, eller en halmsäng går sönder. Saknas där den inte skulle göra det. Valfritt. |
| `message` | `text` | ja | Vad de får veta om en säng som inte går att använda. Valfritt. |
| `may_sleep` | `bool` | nej | Med `enter`: om det går att sova i en sådan säng där nu, vad som än är i vägen. En säng kan vara för långt bort även på dagen. Valfritt. |
| `sets_spawn` | `str` | nej | Med `enter`: om sängen sätter återuppståndelsepunkten där nu. `yes`, `too_light` när det måste vara mörkt, eller `never`. Valfritt. |

## player_hide

En plugin dolde en spelare eller entitet för en spelare, eller visar den för dem igen. Det berättas i slutet av samma tick. Så länge en plugin lyssnar på detta visas en spelare som ansluter inte för någon, och ingen för dem, förrän pluginerna har hört `player_join`. Den som döljs där har alltså aldrig synts.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 148 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren den döljs för. |
| `uuid` | `str` | nej | UUID för den eller det som döljs, med små bokstäver och bindestreck. |
| `hidden` | `bool` | nej | Om de inte längre kan se den. |

## entity_interact

En entitet som inte är en spelare ska just utlösa ett block genom att vara på det, i det eller vid det. Att avbryta låter blocket vara.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 149 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket. |
| `how` | `str` | nej | Vad den gör: trampar på en tryckplatta (`plate`), trycker in en träknapp (`button`), drar i en snubbeltråd (`tripwire`), tippar ett droppblad (`dripleaf`), får malm att lysa (`ore`), öppnar en dörr (`door`), trampar ner åkerjord (`trample`) eller trampar på ett ägg (`egg`). |

## entity_mount

En entitet eller en spelare sätter sig på en annan entitet, eller kliver av den. Att avbryta hindrar det om `asked` är sant. Annars händer det ändå, eller har redan hänt.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 150 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Den som rider. |
| `vehicle` | [`handle:entity`](README.md#handles) | nej | Det den rider på. |
| `on` | `bool` | nej | Om den sätter sig på. |
| `asked` | `bool` | nej | Om det hindras genom att avbryta. |
| `gone` | `nbt` | nej | Det den satt på, om det redan är borta, till exempel en gruvvagn som togs bort. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Valfritt. |

## vehicle_damage

En båt eller en gruvvagn ska just skadas av ett anfall, en projektil eller en explosion. Går den sönder av det kommer händelsen en gång till med `breaks`, och avbryts den förblir den hel.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 151 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Båten eller gruvvagnen. |
| `source` | [`handle:registry_entry`](README.md#handles) | nej | Skadetypen. |
| `attacker` | [`handle:entity`](README.md#handles) | nej | Den som gjorde det. Valfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nej | Det som träffade, när det inte är `attacker`, till exempel pilen. Valfritt. |
| `amount` | `f32` | ja | Skadan. Ändras den när `breaks` är sant har det ingen verkan. |
| `breaks` | `bool` | nej | Om den är på väg att gå sönder. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Valfritt. |

## hanging_break

En målning, en ram, en koppelknut eller en kudde ska just gå sönder, eller föremålet i en ram slås ut. Att avbryta låter det vara som det är.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 152 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Det som hänger där. |
| `cause` | `str` | nej | `physics` när inget håller det längre, `obstruction` när något är i vägen, `entity`, `explosion` eller `default`. |
| `by` | [`handle:entity`](README.md#handles) | nej | Den eller det som har sönder det. Valfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nej | Det som träffade, när det inte är `by`, till exempel pilen. Valfritt. |
| `source` | [`handle:registry_entry`](README.md#handles) | nej | Skadetypen, när det skadas. Valfritt. |
| `item` | `bool` | nej | Om bare föremålet i en ram slås ut, och ramen blir kvar. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Valfritt. |

## entity_air

En spelares eller mobbs luft ska just ändras: mindre under vatten, mer ovanför, eller det ett plugin sätter med handlingen `air`. Att avbryta låter den vara som den är.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 153 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Spelaren eller mobben. |
| `had` | `i32` | nej | Vad den har nu, i ticks. |
| `air` | `i32` | ja | Vad den ska få. Vid -20 skadas den och har 0 igen. |

## entity_leash

En entitets koppel ska just knytas fast vid något, eller lossnar. Att avbryta hindrar det när en spelare gör det. Annars har det redan hänt.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 154 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten i kopplet. |
| `holder` | [`handle:entity`](README.md#handles) | nej | Den eller det som kopplet knyts fast vid, en spelare eller knuten på ett staket. Utelämnas när kopplet lossnar. Valfritt. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som gör det. Valfritt. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som används. Valfritt. |
| `why` | `str` | nej | `tie`, eller när det lossnar `player`, `distance` eller `holder_gone`. |

## entity_tamed

En spelare är på väg att tämja en mobb. Den är fortfarande vild när en hanterare får veta det. Att avbryta håller den vild, som om försöket hade misslyckats. `entity_tame` frågar först, och om det avbryts utlöses inte det här.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 155 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Mobben. |
| `owner` | [`handle:player`](README.md#handles) | nej | Spelaren. |

## creeper_charge

En blixt ska just ladda en creeper. Att avbryta låter den vara som den är, men den skadas ändå.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 156 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Creepern. |
| `bolt` | [`handle:entity`](README.md#handles) | nej | Blixten. Valfritt. |

## entity_knockback

En träff eller en explosion ska just knuffa en mobb eller en spelare. Att avbryta låter rörelsen vara som den är. Utlöses inte av en knuff som inte ändrar något, till exempel en som motstås, och inte för rustningsställ.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 157 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Den som knuffas. |
| `by` | [`handle:entity`](README.md#handles) | nej | Den som orsakade det: den som slog, eller den som sköt det som träffade. Valfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nej | Det som träffade, när det inte är `by`, till exempel pilen. Valfritt. |
| `source` | [`handle:registry_entry`](README.md#handles) | nej | Skadetypen för träffen den är en del av. Valfritt. |
| `why` | `str` | nej | `hurt` för knuffen som varje träff ger, `attack` för den som språng eller en förtrollning lägger till, `sweep`, `shield`, `projectile` för en pils egen, eller `explosion`. |
| `strength` | `f64` | nej | Hur stark den är, före motståndet. |
| `push` | `vec3` | ja | Det som läggs till rörelsen, i block per tick. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Valfritt. |

## client_payload

En klient i spel skickade ett eget datapaket på en kanal som plugins har öppnat med `channel_open` eller `channel_open_quietly`. Alla plugins hör det, vem som än öppnade kanalen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 158 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `channel` | `str` | nej | Kanalens ID. |
| `payload` | `nbt` | nej | Innehållet, en rad byte. |

## client_channels

En klient i spel anmälde kanaler för egna datapaket som den inte hade, eller tog tillbaka några.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 159 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `channels` | `list:str` | nej | Kanalernas ID:n, i den ordning klienten nämnde dem. |
| `added` | `bool` | nej | Om den har dem nu. |

## unknown_command

En spelare, konsolen, RCON, ett kommandoblock eller en gruvvagn med ett gav ett kommando som ingen känner till, eller bara början på ett, och är på väg att få veta det. Ändras meddelandet får de det i stället för serverns eget, och utelämnas det får de inget.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 160 | 1.193 | region, global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren, utelämnad för alla andra. Valfritt. |
| `command` | `str` | nej | Kommandot utan `/`. |
| `message` | `text` | ja | Det de får veta. Valfritt. |
| `rcon` | `bool` | nej | Om det kom över RCON. Utelämnas annars. Valfritt. |
| `world` | [`handle:world`](README.md#handles) | nej | Kommandoblockets eller gruvvagnens värld. Utelämnas för alla andra. Valfritt. |
| `pos` | `block_pos` | nej | Kommandoblocket. Valfritt. |
| `minecart` | [`handle:entity`](README.md#handles) | nej | Gruvvagnen med ett kommandoblock. Valfritt. |
| `name` | `str` | nej | Namnet det går under: namnet det har fått, eller `@`. Valfritt. |

## commands_sent

En spelares klient är på väg att få kommandona som den visar och kompletterar. Ett namn som tas bort från listan visas inte, men fungerar fortfarande för en spelare som skriver det och får det. Namn som inte fanns där läggs inte till.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 161 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `commands` | `list:str` | ja | Kommandonas namn, utan `/`. |
| `trees` | `list:nbt` | ja | Argumenten som klienten visar för dina kommandon i stället för dem de registrerades med: en lista, tom från början, där du lägger till compounds med `commands`, deras handtag, och `nodes`. Utan noder visar klienten inget av dem. En nod med `names` visas som kommandona med de namnen, vems de än är och vare sig de finns eller inte. Servern läser fortfarande ett kommando så som det registrerades. |

## client_options

En spelare i spelet ändrade inställningarna i sin klient.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 162 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `options` | `nbt` | nej | Inställningarna, som `connection_info` ger dem. |
| `before` | `nbt` | nej | Vad de var. |

## bucket_use

En spelare är på väg att fylla en hink från ett block, eller tömma en.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 163 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket som töms, eller där det hälls. |
| `clicked` | `block_pos` | nej | Blocket som spelaren klickade på. |
| `face` | [`enum:Face`](types.md#face) | nej | Sidan som spelaren klickade på. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen den är i. |
| `fills` | `bool` | nej | Om den fylls, och inte töms. |
| `item` | `item` | nej | Hinken. |
| `result` | `item` | ja | Det spelaren får för den. En spelare i kreativt läge behåller den som töms. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Kon, svampkon eller geten som mjölkas. Den finns bara med då, och det sker på en server med ett plugin gjort för Paper. `pos` och `clicked` är då platsen där den står. Valfritt. |

## player_hit_block

En spelare klickade på ett block för att gräva det. Sker en gång per klick, innan blocket får veta det och före `player_break_check`. Avbryts den blir blocket kvar. Block som spelaren inte kan gräva, till exempel under spawnskyddet, meddelas inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 164 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Blocket. |
| `face` | [`enum:Face`](types.md#face) | nej | Sidan som klickades. |
| `item` | `item` | nej | Föremålet i huvudhanden, utelämnat om den är tom. Valfritt. |
| `instant` | `bool` | ja | Om blocket går sönder direkt, som gräs gör, och alla block i kreativt läge. Sätt den till true för att ha sönder ett som annars inte skulle gå sönder. False har ingen effekt. |
| `stays` | `bool` | nej | Om spelaren inte kan bryta det, som i äventyrsläge, så att det bara är ett klick. Bara plugin gjorda för Paper får veta det; utelämnas annars. Valfritt. |

## player_dig_abort

En spelare släppte ett block inom räckhåll innan det gick sönder, även ett som spelaren inte fick gräva i.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 165 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Blocket. |
| `item` | `item` | nej | Föremålet i huvudhanden, utelämnas om den är tom. Valfritt. |

## player_release_item

En spelare släppte ett föremål som användes, som en båge eller en sköld, innan det gör det som sker då. Ett föremål som förbrukas, som mat, släpps inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 166 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen det är i. |
| `item` | `item` | nej | Föremålet. |
| `ticks` | `i32` | nej | Hur många tick det användes. |

## player_step

En spelares steg är på väg att trycka ner en tryckplatta, trampa ner åkermark, krossa ett sköldpaddsägg eller tippa ett stort droppblad, eller är på redstonemalm. Avbryts händelsen förblir blocket som det är, och för en platta som spelaren står kvar på kommer frågan igen varje tick. Ett steg på en snubbeltråd meddelas inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 167 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Blocket. |

## restart_handoff

En hot restart är på väg att spara världen och lämna över spelarna till den nya processen. `on_unload` kommer efter att den sista pluginens hanterare är klar. Det en hanterare ändrar sparas och följer med. Hanterarna körs från den senast laddade pluginen till den första. Om omstarten misslyckas fortsätter den här processen, och en plugin som har fått `whole_world` får `on_reload` med sin egen version.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 168 | 1.193 | global | nej | `core` |

## item_despawn

Ett föremål har legat där i fem minuter och ska just försvinna. Att avbryta låter det ligga kvar lika länge till.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 169 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Föremålet. |
| `at` | `vec3` | nej | Var det ligger. |

## potion_splash

En kastad brygd gick sönder, innan den gör något med någon. Att avbryta hindrar både effekterna och vattnet, och en dröjande brygd lämnar inget moln. Eld på platsen den träffade är redan släckt.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 170 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Brygden. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen den är i. |
| `at` | `vec3` | nej | Var den är. |
| `hit` | [`handle:entity`](README.md#handles) | nej | Entiteten den träffade. Valfritt. |
| `pos` | `block_pos` | nej | Blocket den träffade. Valfritt. |
| `face` | [`enum:Face`](types.md#face) | nej | Sidan av det blocket. Valfritt. |
| `lingering` | `bool` | nej | Om det är en dröjande brygd. |
| `targets` | [`list:handle:entity`](README.md#handles) | ja | De som får effekterna, om den har några: mobbar och spelare i närheten. En hanterare kan lägga till andra i samma värld. Tom för en dröjande brygd. |
| `strengths` | `list:f64` | ja | En lista med decimaltal, ett för var och en av `targets`: hur starkt den når dem, upp till 1. De med 0 får ingenting. |
| `hurt` | [`list:handle:entity`](README.md#handles) | ja | De som vattnet skadar. En hanterare kan ta bort några och lägga till andra mobbar. Valfritt. |
| `put_out` | [`list:handle:entity`](README.md#handles) | ja | De som brinner och släcks av vattnet. Valfritt. |
| `refreshed` | [`list:handle:entity`](README.md#handles) | ja | Axolotlarna som får luft av vattnet. Valfritt. |
| `cloud` | [`handle:entity`](README.md#handles) | nej | Molnet som en dröjande brygd lämnar. Det finns inte i världen än, och en hanterare kan ändra det. Valfritt. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Valfritt. |

## entity_birth

Två djur eller bybor ska just få en unge, som redan är gjord, med allt den har från dem. Att avbryta hindrar att den föds. `entity_breed` frågar innan den finns och kommer först. `entity_coming` kommer efteråt. Skickas inte för dem som lägger ägg eller rom: sköldpaddor, grodor och sniffare.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 171 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Ungen. Den finns inte i världen än, och en hanterare kan ändra den. |
| `mother` | [`handle:entity`](README.md#handles) | nej | Den som får den. |
| `father` | [`handle:entity`](README.md#handles) | nej | Den andra. |
| `breeder` | [`handle:player`](README.md#handles) | nej | Spelaren som matade dem. Valfritt. |
| `xp` | `i32` | ja | Erfarenheten det ger, 0 för ingen. |

## player_totem

En spelare är på väg att dö om inte en odödlighetstotem räddar dem. Skickas vare sig de håller en eller inte, men inte för det som en totem aldrig räddar någon från, som tomrummet och `/kill`.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 172 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som håller totemen, utelämnad när ingen av dem gör det. Valfritt. |
| `saves` | `bool` | ja | Om de överlever, vilket förbrukar totemen. En hanterare kan rädda dem utan en också. |

## slime_split

Ett slem, en magmakub eller en svavelkub dog och ska just dela sig i mindre. Att avbryta gör att det inte blir några.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 173 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `body` | `nbt` | nej | Vad den var, så som `entity_body` har det, utan allt den bar eller gjorde. Den är redan borta. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen den var i. |
| `count` | `i32` | ja | Hur många den delar sig i, upp till 1024. |

## stand_swap

En spelare ska just ge ett rustningsställ något, ta något från det, eller båda. Att avbryta låter båda vara som de är.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 174 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Rustningsstället. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som används. |
| `slot` | `str` | nej | Var på stället: `mainhand`, `offhand`, `feet`, `legs`, `chest` eller `head`. |
| `held` | `item` | nej | Det de håller. Valfritt. |
| `has` | `item` | nej | Det som stället har där. Valfritt. |

## vehicle_move

En båt eller en gruvvagn flyttade sig eller vände sig. Utlöses en gång när ticken slutar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 175 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Båten eller gruvvagnen. |
| `world` | [`handle:world`](README.md#handles) | nej | Dess värld. |
| `from` | `vec3` | nej | Var den var. |
| `to` | `vec3` | nej | Var den är. |
| `from_yaw` | `f32` | nej | Vart den var vänd. |
| `from_pitch` | `f32` | nej | Hur långt upp eller ner den pekade. |
| `yaw` | `f32` | nej | Vart den är vänd. |
| `pitch` | `f32` | nej | Hur långt upp eller ner den pekar. |

## menu_drag

En spelare släppte efter att ha dragit en stapel över platserna i en meny, innan den läggs i dem. En enda plats räknas också.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 176 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `menu` | `i64` | nej | Menyns tal, så som `menu_info` ger det. |
| `kind` | `i32` | nej | 0 för att fördela den jämnt, 1 för ett i varje, 2 för en full stapel i varje i kreativt läge. |
| `slots` | `nbt` | nej | Det varje plats skulle ha, efter dess nummer i menyn. |
| `carried` | `item` | nej | Stapeln på muspekaren. Valfritt. |
| `left` | `item` | ja | Det som blir kvar på muspekaren, utelämnat för ingenting. Valfritt. |

## creative_slot

En spelare i kreativt läge lägger en stapel i sitt inventarie, eller släpper en, från den kreativa menyn.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 177 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `slot` | `i32` | nej | Platsen i inventariets meny, eller -1 för att släppa den. |
| `item` | `item` | ja | Stapeln, utelämnad för att tömma platsen. Valfritt. |

## inventory_close

En spelare stängde sitt eget inventarie, innan det som ligger i tillverkningsrutnätet läggs tillbaka.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 178 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |

## swap_hands

En spelare byter det de håller med det i andra handen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 179 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `main` | `item` | ja | Det som hamnar i huvudhanden, utelämnat för ingenting. Valfritt. |
| `off` | `item` | ja | Det som hamnar i andra handen, utelämnat för ingenting. Valfritt. |

## item_break

Ett föremål som en spelare använder eller bär är utslitet och på väg att gå sönder.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 180 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `item` | `item` | nej | Stapeln. |
| `slot` | `i32` | nej | Platsen i spelarens inventarie, eller -1 för muspekaren. |

## menu_result

Det som ligger i ett tillverkningsrutnät, ett städ, ett smidesbord, en slipsten, ett kartritarbord, en vävstol eller en stensåg har ändrats, eller så har namnet i ett städ det, och resultatet räknas ut på nytt. När ett klick tillverkar flera kommer den före var och en. `menu_info` och menyns platser visar den som den är nu.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 181 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `info` | `nbt` | nej | Vad `menu_info` säger om menyn. |
| `slot` | `i32` | nej | Resultatets plats i menyn. |
| `result` | `item` | ja | Vad den ger, utelämnat för ingenting. Valfritt. |
| `recipe` | `str` | nej | Receptets ID, för ett tillverkningsrutnät eller ett smidesbord som ger något. Valfritt. |

## item_move

En tratt, en gruvvagn med tratt, en utmatare eller en tillverkningsmaskin är på väg att flytta ett föremål från en behållare till en annan. Att avbryta låter det ligga kvar, och en tratt väntar innan den försöker igen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 182 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `from` | `nbt` | nej | Behållaren det lämnar: `pos` för ett block, den första halvan för en stor kista, eller en `entity`. |
| `to` | `nbt` | nej | Behållaren det går in i, på samma sätt. |
| `item` | `item` | ja | Det som flyttas. Något annat som sätts här går in i stället, och behållaren det skulle ha lämnat behåller sitt. På en server med ett plugin gjort för Paper förbrukas trattens eget ändå, som där. |
| `pushes` | `bool` | nej | Om det är behållaren det lämnar som flyttar det, och inte den det går in i. |

## hopper_pickup

En tratt eller en gruvvagn med en är på väg att ta in ett föremål som ligger på den eller ovanför den. Att avbryta låter föremålet ligga, och tratten frågar igen nästa gång den försöker.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 183 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Tratten, eller blocket som gruvvagnen är i. |
| `minecart` | [`handle:entity`](README.md#handles) | nej | Gruvvagnen med en tratt, där det inte är ett block. Valfritt. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Föremålsentiteten. |
| `item` | `item` | nej | Dess stapel. |

## furnace_burn

En ugn, en masugn eller en rökugn är på väg att elda bränsle. Att avbryta låter bränslet ligga, och ugnen frågar igen nästa tick.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 184 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Ugnen. |
| `item` | `item` | nej | Bränslet, innan den tar ett. |
| `burn_time` | `i32` | ja | Hur många tick det brinner. |
| `consume` | `bool` | ja | Om den tar ett av bränslet. |

## furnace_start

En ugn, en masugn eller en rökugn börjar på ett föremål.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 185 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Ugnen. |
| `item` | `item` | nej | Vad den tillagar. |
| `recipe` | `str` | nej | Receptets ID. |
| `ticks` | `i32` | ja | Hur många tick det tar. |

## furnace_smelt

En ugn, en masugn eller en rökugn är klar med ett föremål. Att avbryta låter föremålet ligga, och ugnen börjar på det igen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 186 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Ugnen. |
| `item` | `item` | nej | Vad den tillagade, innan den tar ett. |
| `result` | `item` | ja | Vad det blir av det. Om det inte får plats med det som redan ligger i ugnen blir det ingenting. |
| `recipe` | `str` | nej | Receptets ID. |

## furnace_extract

En spelare tog det en ugn har gjort och får erfarenheten för det. Den kommer en gång för varje recept som användes.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 187 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Ugnen. |
| `recipe` | `str` | nej | Receptets ID. |
| `item` | `item` | nej | Det som togs, allt. |
| `amount` | `i32` | nej | Hur många som togs. |
| `xp` | `i32` | ja | Erfarenheten. |

## brew_fuel

Ett brygdställ är på väg att ta bränsle. Att avbryta låter bränslet ligga, och stället frågar igen nästa tick.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 188 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Brygdstället. |
| `item` | `item` | nej | Bränslet, innan det tar ett. |
| `power` | `i32` | ja | Hur många brygder det räcker till. |
| `consume` | `bool` | ja | Om det tar ett av bränslet. |

## enchant_offers

Ett förtrollningsbord är på väg att visa en spelare vad det kan göra med ett föremål. Att avbryta visar inga erbjudanden.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 189 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `info` | `nbt` | nej | Vad `menu_info` säger om menyn. |
| `item` | `item` | nej | Föremålet på bordet. |
| `offers` | `nbt` | ja | `offers`, en lista med tre sammansättningar med `enchantment`, dess ID, `level` och `cost`, erfarenhetsnivån som krävs. En tom sammansättning är inget erbjudande. |
| `shelves` | `i32` | nej | Hur många bokhyllor bordet har. |
| `allowed` | `bool` | ja | Om bordet ger erbjudanden för föremålet. Kommer bara på en server med en plugin gjord för Paper, och bara för ett föremål som bordet inte tar emot, till exempel ett som redan är förtrollat. Då är det falskt: `offers` är de erbjudanden det skulle ge, och det visar inget av dem förrän en hanterare sätter det till sant. Valfritt. |

## enchant_item

En spelare förtrollar ett föremål vid ett förtrollningsbord. Att avbryta lämnar föremålet, nivåerna och lapis lazulin orörda.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 190 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `info` | `nbt` | nej | Vad `menu_info` säger om menyn. |
| `item` | `item` | nej | Föremålet. |
| `cost` | `i32` | ja | Erfarenhetsnivån som krävs. Färre går åt. |
| `button` | `i32` | nej | Erbjudandet de valde, 0 till 2. |
| `enchantments` | `nbt` | ja | Nivån på varje förtrollning det får, efter ID. |
| `hint` | `str` | nej | Förtrollningen erbjudandet visade. Valfritt. |
| `hint_level` | `i32` | nej | Nivån det visade. Valfritt. |

## trade_select

En spelare väljer ett erbjudande i en köpmans meny, vilket flyttar in betalningen från inventariet. Att avbryta låter den ligga kvar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 191 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `info` | `nbt` | nej | Vad `menu_info` säger om menyn. |
| `index` | `i32` | nej | Erbjudandets plats, från 0. Det kan vara ett som inte finns. |

## entity_add

En entitet kom in i sin värld: den spawnade, laddades med sin chunk eller kom från en annan värld. Utlöses när ticken slutar, för dem som är kvar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 192 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nej | Dess värld. |

## merchant_offer

En bybo eller en kringvandrande handlare ska just få en sak till att handla med. Att avbryta utelämnar den.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 193 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Bybon eller handlaren. |
| `offer` | `nbt` | ja | Erbjudandet som spelet sparar det: `buy`, `buyB`, `sell` och resten. |

## xp_bottle

En förtrollarflaska gick sönder och ska just ge sin erfarenhet.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 194 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Flaskan. |
| `hit` | [`handle:entity`](README.md#handles) | nej | Entiteten den träffade. Valfritt. |
| `pos` | `block_pos` | nej | Blocket den träffade. Valfritt. |
| `face` | [`enum:Face`](types.md#face) | nej | Sidan av det blocket. Valfritt. |
| `xp` | `i32` | ja | Erfarenheten, 0 för ingen. |
| `shows` | `bool` | ja | Om dess stänk syns och hörs. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Valfritt. |

## item_merge

Ett föremål som ligger där ska just slås ihop med ett annat av samma slag. Att avbryta håller isär dem, och frågan kommer igen så länge de ligger nära varandra.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 195 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Föremålet som går in i det andra. |
| `target` | [`handle:entity`](README.md#handles) | nej | Det andra föremålet. |

## cloud_apply

Ett moln av effekter, till exempel från en dröjande brygd, ska just ge dem till dem som är i det.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 196 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Molnet. |
| `targets` | [`list:handle:entity`](README.md#handles) | ja | De som får effekterna. En hanterare kan ta bort några och lägga till andra i samma värld. Tom när ingen av dem som är i den får dem. |

## entity_moved

En entitet som inte är en spelare ska just vara någon annanstans på en gång: med `/teleport`, eller för att en enderman, en shulker eller ett husdjur gör det själv. Utlöses inte för portaler och för det som plugins teleporterar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 197 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen den är i. |
| `from` | `vec3` | nej | Var den är. |
| `to_world` | [`handle:world`](README.md#handles) | ja | Världen den ska till. |
| `to` | `vec3` | ja | Var i den. |

## portal_touch

En spelare eller en annan entitet är i en portal. Utlöses när varje tick slutar så länge de är där, med ett av dess block. Att avbryta gör att den tiden inte räknas mot att gå igenom.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 198 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Spelaren eller entiteten. |
| `world` | [`handle:world`](README.md#handles) | nej | Dess värld. |
| `pos` | `block_pos` | nej | Portalens block. |
| `kind` | `str` | nej | `nether`, `end` eller `gateway`. |

## arrow_pickup

En spelare ska just plocka upp en pil eller en treudd. Att avbryta låter den ligga kvar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 199 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Pilen eller treudden. |
| `item` | `item` | ja | Vad de får. |

## player_exhaustion

Något en spelare gjorde, eller som hände dem, ska just göra dem hungrigare.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 200 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `why` | `str` | nej | `mined`, `hunger`, `hurt`, `attack`, `jump`, `sprint_jump`, `swim`, `under_water`, `on_water`, `sprint`, `sneak`, `walk`, `healing`, `enchantment` eller `unknown`. |
| `amount` | `f32` | ja | Hur mycket. Vid 4 förlorar de en poäng mättnad eller mat. |

## orb_pickup

En spelare ska just ta en erfarenhetskula. Att avbryta låter den vara där den är.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 201 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Kulan. |

## block_ignite

Eld är på väg att tändas där det inte fanns någon, eller en spelare är på väg att tända ett ljus eller en lägereld. Det ett plugin eller ett kommando sätter dit utlöser den inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 202 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket som ändras. |
| `state` | `u32` | ja | Det körande blocktillståndets ID som det får. |
| `was` | `u32` | nej | Det körande blocktillståndets ID som det har nu. |
| `cause` | `i32` | nej | Vad som gör det, med orsaksnumren i `world_guards_set`. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |
| `from` | `block_pos` | nej | Blocket det kommer från, om det finns något. Valfritt. |
| `item` | `str` | nej | Det en spelare tänder det med, till exempel `minecraft:flint_and_steel`. Valfritt. |

## block_burn

Eld är på väg att bränna upp ett block.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 203 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket som ändras. |
| `was` | `u32` | nej | Det körande blocktillståndets ID som det har nu. |
| `cause` | `i32` | nej | Vad som gör det, med orsaksnumren i `world_guards_set`. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |
| `from` | `block_pos` | nej | Blocket det kommer från, om det finns något. Valfritt. |

## block_spread

Ett block är på väg att sprida sig till en annan plats, som eld, gräs och svampar gör.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 204 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket som ändras. |
| `state` | `u32` | ja | Det körande blocktillståndets ID som det får. |
| `was` | `u32` | nej | Det körande blocktillståndets ID som det har nu. |
| `cause` | `i32` | nej | Vad som gör det, med orsaksnumren i `world_guards_set`. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |
| `from` | `block_pos` | nej | Blocket det kommer från, om det finns något. Valfritt. |

## block_formed

Ett block är på väg att bildas: snö och is i kylan, sten där lava och vatten möts, betong, äldre koppar, och det en snögolem eller frostvandrare lämnar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 205 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket som ändras. |
| `state` | `u32` | ja | Det körande blocktillståndets ID som det får. |
| `was` | `u32` | nej | Det körande blocktillståndets ID som det har nu. |
| `cause` | `i32` | nej | Vad som gör det, med orsaksnumren i `world_guards_set`. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |
| `from` | `block_pos` | nej | Blocket det kommer från, om det finns något. Valfritt. |

## block_fade

Ett block är på väg att smälta, dö, torka ut eller slockna: is och snö, gräs, koraller, åkerjord, löv och eld.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 206 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket som ändras. |
| `state` | `u32` | ja | Det körande blocktillståndets ID som det får. |
| `was` | `u32` | nej | Det körande blocktillståndets ID som det har nu. |
| `cause` | `i32` | nej | Vad som gör det, med orsaksnumren i `world_guards_set`. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |
| `from` | `block_pos` | nej | Blocket det kommer från, om det finns något. Valfritt. |

## block_grow

En växt är på väg att växa ett steg eller ett block. Träd och annat som växer många block på en gång utlöser den inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 207 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket som ändras. |
| `state` | `u32` | ja | Det körande blocktillståndets ID som det får. |
| `was` | `u32` | nej | Det körande blocktillståndets ID som det har nu. |
| `cause` | `i32` | nej | Vad som gör det, med orsaksnumren i `world_guards_set`. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |
| `from` | `block_pos` | nej | Blocket det kommer från, om det finns något. Valfritt. |

## fluid_flow

Vatten eller lava är på väg att flöda från ett block till nästa.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 208 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket som ändras. |
| `was` | `u32` | nej | Det körande blocktillståndets ID som det har nu. |
| `cause` | `i32` | nej | Vad som gör det, med orsaksnumren i `world_guards_set`. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |
| `from` | `block_pos` | nej | Blocket det kommer från, om det finns något. Valfritt. |

## structure_grow

Något är på väg att växa många block på en gång: ett träd, en jättesvamp, eller det benmjöl ger. Inget av dem är där än.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 209 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket som växer. |
| `feature` | `str` | nej | Den feature det är, till exempel `minecraft:fancy_oak`, eller tom utan någon. |
| `meal` | `bool` | nej | Om benmjöl gör det. |
| `states` | `nbt` | ja | `blocks`, fyra heltal för varje block som ändras: dess x, y och z och det körande blocktillståndets ID som det får. Det en hanterare tar bort blir som det är. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |

## block_dispense

En dispenser eller dropper är på väg att göra något med ett föremål. Avbryts den blir föremålet kvar. Det en dropper flyttar till en behållare utlöser `item_move` i stället.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 210 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Dispensern eller droppern. |
| `item` | `item` | ja | En av föremålet den drog. Ett annat som gör samma sak används i stället, för en av det som drogs. Ett som gör något annat används för sig självt: händelsen utlöses igen för det, och inget går åt. |
| `slot` | `i32` | nej | Platsen det ligger på, 0 till 8. |
| `count` | `i32` | nej | Hur många av den som finns i platsen. |
| `behavior` | `str` | nej | Vad som görs med den, till exempel `minecraft:shoot_projectile` eller `minecraft:drop_item`. |
| `to` | `block_pos` | nej | Blocket framför den. |
| `dropper` | `bool` | nej | Om det är en dropper. |
| `velocity` | `vec3` | ja | Hur fort föremålet far, bara när det släpps. Valfritt. |
| `wearer` | `nbt` | nej | Den som skulle ta på sig det, bara när någon gör det, som en compound med `uuid` i fyra heltal. Valfritt. |

## sign_change

En spelare är på väg att skriva på en skylt. Avbryts den blir texten som den var.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 211 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Skylten. |
| `front` | `bool` | nej | Om det är skyltens framsida. |
| `lines` | `nbt` | ja | `lines`, dess fyra rader uppifrån, var och en en textkomponent som NBT. |

## portal_create

En portal är på väg att bildas: tänd i sin ram, byggd dit en annan leder, eller plattformen i End. Den som skulle ha gått genom en som inte byggs stannar där den är.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 212 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Det lägsta hörnet inuti en netherportal, eller mitten av plattformen. |
| `reason` | `str` | nej | `fire`, `nether_pair` eller `end_platform`. |
| `states` | `nbt` | ja | `blocks`, fyra heltal för varje block som ändras: dess x, y och z och det körande blocktillståndets ID som det får. Det en hanterare tar bort blir som det är. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |

## sponge_absorb

En tvättsvamp är på väg att suga upp vattnet runt sig. Avbryts den blir vattnet kvar och svampen torr.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 213 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Tvättsvampen. |
| `states` | `nbt` | ja | `blocks`, fyra heltal för varje block som ändras: dess x, y och z och det körande blocktillståndets ID som det får. Det en hanterare tar bort blir som det är. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |

## cauldron_change

En kittel är på väg att fyllas eller tömmas. Avbryts den blir den som den är, och även föremålet som användes på den.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 214 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Kitteln. |
| `was` | `u32` | nej | Det körande blocktillståndets ID som den har nu. |
| `state` | `u32` | ja | Det körande blocktillståndets ID som den får. |
| `reason` | `str` | nej | `bucket_fill`, `bucket_empty`, `bottle_fill`, `bottle_empty`, `banner_wash`, `armor_wash`, `shulker_wash`, `extinguish` för den som brann i den, eller `natural_fill`. Det är hinken eller flaskan som fylls eller töms, inte kitteln. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |

## tnt_prime

Ett TNT-block är på väg att tändas. Avbryts den blir blocket kvar, även när en eld eller en explosion annars hade tagit det. Elden försöker igen och utlöser händelsen varje gång. Bryter en spelare blocket är det borta ändå, och bara TNT:n förblir otänd.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 215 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | TNT:n. |
| `reason` | `str` | nej | `fire`, `redstone`, `player`, `explosion`, `projectile`, `block_break` eller `dispenser`. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |
| `from` | `block_pos` | nej | Dispensern eller elden som tände den, om det var någon av dem. Valfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nej | Entiteten som själv tände den, till exempel en pil eller annan TNT som small. Valfritt. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Valfritt. |

## chunk_view

En spelare fick chunkar skickade, eller lämnade några som klienten glömmer. Den kommer i slutet av ticken, så det som ett plugin då skickar självt kommer efter dem.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 216 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen som chunkarna är i. |
| `sent` | `bool` | nej | Om de skickades, och inte lämnades. |
| `chunks` | `nbt` | nej | `chunks`, två heltal för varje: dess X och dess Z, i chunkar. |

## game_event

Något hände som sculksensorer, wardens och allays kan höra, till exempel ett steg eller ett block som placeras. Avbryts det hör ingen av dem det, och det som hände förblir som det är. Det kommer mycket ofta, så gör lite i den.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 217 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket det är i. |
| `at` | `vec3` | nej | Var exakt. |
| `event` | `str` | nej | Spelhändelsen, till exempel `minecraft:step`. |
| `radius` | `i32` | ja | Hur långt det hörs, i block. Högst 128. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |

## rule_change

Ett kommando, en spelare eller ett plugin är på väg att ändra en spelregel. Avbryts det förblir den som den är. Det som plugin ändrar utlöses när ticken är slut.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 218 | 1.193 | global | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen för den som ändrar den. Regeln ändras i alla världar, men `pvp` och `spawn_mobs` bara i den om en plugin har skapat den. |
| `rule` | `str` | nej | Regeln, till exempel `keep_inventory`. |
| `was` | `i32` | nej | Vad den är nu. En av/på-regel är 1 eller 0. |
| `value` | `i32` | ja | Vad den ska bli. Ett värde som regeln inte kan ha blir det närmaste den kan ha. |
| `reason` | `str` | nej | `command`, `screen` för regelskärmen i en klient, eller `plugin`. |
| `actor` | `nbt` | nej | Spelaren eller entiteten som ändrar den, som en compound med `uuid` i fyra heltal. Valfritt. |

## time_skip

En världs klocka är på väg att hoppa, på grund av ett kommando, ett plugin eller att alla sov. Avbryts det förblir klockan som den är. Det som plugin ändrar utlöses när ticken är slut.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 219 | 1.193 | global | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen där spelarna sov eller som ett plugin ändrar, eller världen för den som körde kommandot. |
| `clock` | `str` | nej | Klockan, till exempel `minecraft:overworld`. |
| `reason` | `str` | nej | `command`, `sleep` eller `plugin`. |
| `time` | `i64` | nej | De tick som klockan har nu. |
| `amount` | `i64` | ja | Hur många tick den hoppar, bakåt när det är under 0. |

## chunk_entities

En chunks entiteter kom in i världen, eller är på väg att sparas och lämna den med sin chunk. De kan komma några tick efter `chunk_load`, och den utlöses även för en chunk utan några.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 220 | 1.193 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `x` | `i32` | nej | Chunkens X, i chunkar. |
| `z` | `i32` | nej | Chunkens Z, i chunkar. |
| `loaded` | `bool` | nej | Om de kom, och inte försvinner. |
| `entities` | [`list:handle:entity`](README.md#handles) | nej | Entiteterna i den. |

## fluid_change

Vatten eller lava som inte fylls på längre är på väg att sjunka eller torka upp. Avbryts det förblir den så hög som den är.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 221 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Vätskan. |
| `was` | `u32` | nej | Dess körande blocktillstånds ID. |
| `state` | `u32` | ja | Det körande blocktillståndets ID som den får. |
| `cause` | `i32` | nej | Vad som gör det, med orsaksnumren i `world_guards_set`. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |

## world_load

En värld öppnades medan servern kör. Händelsen utlöses när anropet som öppnade den är över, även för pluginen som gjorde det. Är världen stängd igen vid det laget utlöses varken den här eller `world_unload`.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 222 | 1.193 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `name` | `str` | nej | Dess id. |
| `plugin` | `str` | nej | Id för pluginen som öppnade den. |

## world_unload

En värld stängdes medan servern kör, och finns inte längre. Händelsen utlöses när anropet som stängde den är över, även för pluginen som gjorde det.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 223 | 1.193 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Handtaget den hade. |
| `name` | `str` | nej | Dess id. |
| `plugin` | `str` | nej | Id för pluginen som stängde den. |

## terrain_wanted

Chunkar i världar som ett plugin öppnade med `made` väntar på det. Pluginet hämtar dem med `terrain_next` och svarar på var och en med `terrain_make`. Händelsen kommer mellan tickarna, och mitt i en när servern inte kommer vidare utan chunken. Ett plugin som låter chunkar vänta får frågan om dem igen en sekund senare.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 224 | 1.193 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `plugin` | `str` | nej | Id:t för pluginet de väntar på. |

## map_ready

En karta gjordes, eller lästes för första gången sedan servern startade. Den kommer i slutet av ticken.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 225 | 1.193 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `map` | `i32` | nej | Kartans nummer. |

## map_wanted

En spelare har en karta som en plugin ritar, i sitt inventarium eller i en ram i närheten. Den kommer i slutet av varje tick för var och en av dem, och var tionde för en i en ram.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 226 | 1.193 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `map` | `i32` | nej | Kartans nummer. |
| `whole` | `bool` | nej | Om de aldrig har fått den. |
| `due` | `bool` | nej | Om det är deras tur att få det som är på den, var femte gång. |

## loot_generate

Looten i en kista, en annan behållare eller ett kistfordon har dragits ur sin loot table, när någon öppnar det eller något tittar i det, och är på väg att läggas i. Avbryts den blir det tomt.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 227 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Behållaren, eller blocket ett fordon är i. |
| `at` | `vec3` | nej | Platsen looten görs för: behållarens mitt, eller där fordonet är. |
| `table` | `str` | nej | Loot tablen, till exempel `minecraft:chests/simple_dungeon`. |
| `items` | `list:item` | ja | Det som kom ur den, innan det delas upp och sprids över platserna. |
| `luck` | `f32` | nej | Turen den drogs med. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Fordonet, där det är ett. Valfritt. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |

## crafter_craft

En crafter är på väg att tillverka något. Avbryts den blir det som är i den kvar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 228 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Craftern. |
| `recipe` | `str` | nej | Receptet. |
| `result` | `item` | ja | Det den gör. |

## block_cook

Mat börjar tillagas på en lägereld eller är klar där, eller ett bryggställ börjar brygga. Avbryts den blir mat som är klar kvar på lägerelden, där den frågas om igen nästa tick, och för det som börjar händer inget. Ugnar har `furnace_start` och `furnace_smelt`.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 229 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Lägerelden eller bryggstället. |
| `what` | `str` | nej | `campfire_start`, `campfire` för mat som är klar, eller `brewing_start`. |
| `item` | `item` | nej | Maten, eller ingrediensen i det som bryggs. |
| `result` | `item` | ja | Det som maten som är klar blir till. Valfritt. |
| `recipe` | `str` | nej | Receptet, eller tom för ett bryggställ. |
| `slot` | `i32` | nej | Platsen på lägerelden eller i bryggstället den är på. |
| `ticks` | `i32` | ja | Hur många ticks det tar från nu, för det som börjar. |
| `total` | `i32` | ja | Hur många ticks pilen i ett bryggställ räknar som det hela. |
| `source` | `str` | nej | Typen på entiteten som lade mat på en lägereld, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som lade den där, som en compound med `uuid` i fyra heltal. Valfritt. |

## block_destroy

Ett block är på väg att gå sönder utan att någon bryter det, till exempel en fackla vars vägg är borta, en växt vattnet når, eller ett som ett kommando förstör. Avbryts den står blocket kvar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 230 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket. |
| `was` | `u32` | nej | Det körande blocktillståndets ID som den har nu. |
| `state` | `u32` | nej | Det körande blocktillståndets ID som det lämnar efter sig: luft, eller vattnet det stod i. |
| `effect` | `u32` | ja | Det körande blocktillståndets ID för blocket vars partiklar och ljud spelas. Luft har inga. |
| `drops` | `bool` | ja | Om det släpper sina föremål. |
| `source` | `str` | nej | Typen på entiteten bakom det, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ligger bakom, som en compound med `uuid` i fyra heltal. Valfritt. |

## block_ring

Ett notblock är på väg att spela eller en klocka att ringa, eller en klocka som har ringt visar plundrarna i närheten. Avbryts den är de två första tysta.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 231 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket. |
| `what` | `str` | nej | `note`, `bell`, eller `resonate` för plundrarna. |
| `instrument` | `str` | ja | Notblockets instrument, så som blocktillståndet kallar det, till exempel `harp`. Valfritt. |
| `note` | `i32` | ja | Dess not, från 0 till 24. Valfritt. |
| `side` | [`enum:Face`](types.md#face) | nej | Sidan en klocka träffas på. Valfritt. |
| `entities` | [`list:handle:entity`](README.md#handles) | ja | Plundrarna som ska lysa. Bara de som redan är bland dem kan bli kvar. Valfritt. |
| `source` | `str` | nej | Typen på entiteten som ringer en klocka, till exempel `minecraft:player`, eller tom utan någon. |
| `actor` | `nbt` | nej | Den som ringer den, som en compound med `uuid` i fyra heltal. Valfritt. |

## lectern_take

En spelare är på väg att ta boken ur en läspulpet. Avbryts händelsen ligger den kvar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 232 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Läspulpeten. |
| `item` | `item` | nej | Boken. |

## book_edit

En spelare har skrivit i en bok eller signerat den, och servern är på väg att spara det. Avbryts händelsen blir boken som den var.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 233 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `slot` | `i32` | nej | Platsen i snabbfältet där boken ligger, från 0, eller 40 för den andra handen. |
| `before` | `item` | nej | Boken som den är. |
| `after` | `item` | ja | Boken som den blir. |
| `signing` | `bool` | nej | Om spelaren signerade den, vilket gör den till en skriven bok. |

## player_game_mode

En spelares spelläge är på väg att ändras. Avbryts händelsen stannar spelaren i det nuvarande.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 234 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `from` | [`enum:GameMode`](types.md#gamemode) | nej | Spelläget spelaren är i. |
| `to` | [`enum:GameMode`](types.md#gamemode) | nej | Spelläget spelaren är på väg att få. |
| `cause` | `str` | nej | Varför: `command`, `switcher` för klientens egen meny, `default` för ett spelläge som servern sätter alla i, `hardcore` för en död i hardcore, eller `plugin`. |
| `message` | `text` | ja | Det den som gav kommandot får veta om händelsen avbryts. Utan det får de inget veta. Valfritt. |

## player_jump

En spelare hoppade, före `player_move` för samma rörelse. Avbryts händelsen skickas spelaren tillbaka och tittar åt samma håll som förut.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 235 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `from` | `vec3` | nej | Var spelaren var. |
| `to` | `vec3` | nej | Vart spelaren är på väg. |
| `from_yaw` | `f32` | nej | Spelarens yaw före. |
| `from_pitch` | `f32` | nej | Spelarens pitch före. |
| `to_yaw` | `f32` | nej | Spelarens yaw efter. |
| `to_pitch` | `f32` | nej | Spelarens pitch efter. |

## elytra_boost

En spelare som glidflyger är på väg att använda en fyrverkeriraket för att få mer fart. Avbryts händelsen fortsätter spelaren som förut med raketen kvar i handen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 236 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `item` | `item` | nej | Stapeln som raketen kommer från. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som håller den. |
| `uuid` | `str` | nej | Det UUID som raketen får som entitet. Den finns inte i världen än. |
| `entity_id` | `i32` | nej | Numret som klienterna kommer att känna den under. |
| `nbt` | `nbt` | nej | Det som raketen kommer att spara. |
| `spends` | `bool` | ja | Om raketen tas från stapeln. |

## egg_throw

Ett ägg som en spelare kastade träffade något, vare sig det kläcks eller inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 237 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Den som kastade det. |
| `uuid` | `str` | nej | Det UUID som ägget har som entitet. |
| `entity_id` | `i32` | nej | Numret som klienterna kände det under. |
| `nbt` | `nbt` | nej | Det som ägget sparar. |
| `hatches` | `bool` | ja | Om något kläcks. |
| `count` | `i32` | ja | Hur många som kläcks, högst 127. |

## sign_open

En spelare är på väg att redigera en skylt, och klienten att öppna redigeraren för den. Avbryts händelsen öppnas den inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 238 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Skylten. |
| `front` | `bool` | nej | Om det är framsidan som det skrivs på. |
| `cause` | `str` | nej | Varför: `place` för en skylt som spelaren just satte upp, `use` för en som klickades på, eller `plugin` för en som en plugin öppnade. |

## deep_sleep

En spelare har sovit länge nog för att hjälpa natten att gå. Avbryts händelsen räknas inte spelaren förrän hen har gått upp och lagt sig igen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 239 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |

## flower_pot

En spelare är på väg att sätta en växt i en blomkruka eller ta ut en. Avbryts händelsen förblir krukan och det som spelaren håller som de är.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 240 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Krukan. |
| `item` | `item` | nej | Växten. |
| `places` | `bool` | nej | Om den sätts i, och inte tas ut. |

## move_failed

Servern är på väg att neka en spelares rörelse och skicka tillbaka spelaren.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 241 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `from` | `vec3` | nej | Var spelaren var. |
| `to` | `vec3` | nej | Vart spelaren är på väg. |
| `from_yaw` | `f32` | nej | Spelarens yaw före. |
| `from_pitch` | `f32` | nej | Spelarens pitch före. |
| `to_yaw` | `f32` | nej | Spelarens yaw efter. |
| `to_pitch` | `f32` | nej | Spelarens pitch efter. |
| `reason` | `str` | nej | Varför: `too_quickly`, `wrongly` när servern hamnar någon annanstans än klienten, eller `into_block`. |
| `allowed` | `bool` | ja | Sätt den till true för att godta rörelsen ändå. |
| `logged` | `bool` | ja | Om servern loggar sin varning. Den har ingen för `into_block`. |

## player_velocity

Servern är på väg att tala om för spelarens klient hur spelaren rör sig, till exempel efter ett slag, en explosion eller en knuff från en plugin. Avbryts händelsen får klienten inte veta det och fortsätter som förut. Servern behåller rörelsen och frågar igen varje tick med det som är kvar av den, tills den inte avbryts.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 242 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `velocity` | `vec3` | ja | Rörelsen, i block per tick. |
| `before` | `vec3` | nej | Vad den var före slaget detta gäller. Utelämnas för allt annat. Valfritt. |

## player_riptide

En spelare släpper en treudd med Strömdrag och är på väg att kastas iväg. Klienten har redan börjat på egen hand, så avbryts händelsen är det bara servern som låter bli.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 243 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `item` | `item` | nej | Treudden. |
| `velocity` | `vec3` | nej | Det som läggs till rörelsen, i block per tick. |

## advancement_done

En spelare har slutfört ett framsteg. Sedan får spelaren belöningarna, och därefter får alla veta det. Framsteg som bara ger recept kommer också hit.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 244 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `advancement` | `str` | nej | Framstegets id. |
| `message` | `text` | ja | Det alla får veta. Utelämnas om framsteget inte tillkännages. Fältet finns även när spelregeln `show_advancement_messages` är av, och då får ingen veta något. Valfritt. |

## advancement_criterion

En spelare fick ett av kriterierna i ett framsteg, eller blev av med det. Avbryts händelsen görs det ogjort, innan framsteget som kriteriet skulle ha slutfört slutförs.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 245 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `advancement` | `str` | nej | Framstegets id. |
| `criterion` | `str` | nej | Kriteriets namn. |
| `granted` | `bool` | nej | Om spelaren fick det. Falskt när det tas tillbaka. |

## block_harvest

En spelare är på väg att plocka bären av en sötbärsbuske eller grottrankor, som står kvar. Avbryts händelsen sitter bären kvar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 246 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Busken eller rankan. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen spelaren använder. |
| `items` | `list:item` | ja | Det som plockas av. |

## bucket_entity

En spelare är på väg att ta upp en fisk, en axolotl, ett grodyngel eller en svavelkub i en hink. Avbryts händelsen stannar den där den är, och hinken är som förut.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 247 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Moben. |
| `item` | `item` | nej | Hinken spelaren håller. |
| `result` | `item` | nej | Hinken med moben i. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som håller hinken. |

## recipe_discover

En spelare är på väg att få ett recept i receptboken som de inte hade. Avbryts händelsen kommer det inte in.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 248 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `recipe` | `str` | nej | Receptets id. |
| `notify` | `bool` | ja | Om klienten visar det för spelaren. |

## inventory_slot_change

Det som en plats i en spelares inventarium innehåller har ändrats, oavsett vad som ändrade det. Servern märker det när den uppdaterar spelarens klient, så en plats som ändras två gånger innan dess kommer en gång.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 249 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `slot` | `i32` | nej | Platsen, så som inventarieanropen räknar dem. |
| `raw_slot` | `i32` | nej | Platsen i menyn som spelaren har öppen, eller i menyn för det egna inventariet. |
| `old` | `item` | nej | Det platsen innehöll. Utelämnas om den var tom. Valfritt. |
| `item` | `item` | nej | Det platsen innehåller nu. Utelämnas om den är tom. Valfritt. |
| `triggers` | `bool` | ja | Om framsteg som tittar på inventariet får veta det. |

## container_closing

Menyn en spelare har öppen är på väg att stängas, med allt kvar på platserna och på muspekaren. Det en hanterare tar ut ur den får spelaren inte tillbaka.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 250 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `info` | `nbt` | nej | Det `menu_info` säger om menyn. |
| `reason` | `str` | nej | Varför den stängs, som i `container_close`. |

## player_op_change

Operatörsnivån för en spelare som är online är en annan, vad som än ändrade den. Servern har glömt det den fått svar på om spelarens behörigheter, och det en hanterare säger med `player_set_permissions` gäller för kommandona som spelaren skickas nu och för om spelaren får höra om kommandot som gjorde det. Om ett anrop från en plugin körde kommandot kommer det här när anropet är över.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 251 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `old_level` | `i32` | nej | Nivån spelaren hade, 0 för ingen. |
| `new_level` | `i32` | nej | Nivån spelaren har nu, 0 för ingen. |

## player_arriving

En spelare som är på väg in är på väg att få sin första lista med kommandon. Spelaren är inloggad nu, men ingen annan har hört om det än, och `player_join` kommer senare. Det en hanterare säger med `player_set_permissions` gäller för den listan, som skickas en gång. Den utlöses också för en spelare som en varm omstart tog med sig.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 252 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |

## entity_act

En mobb, en spelare eller en annan entitet ska just göra något eller har precis börjat. `act` säger vad, och guiden om händelser listar alla med vad de andra fälten betyder. Avbryter du händer det inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 253 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen den är i. |
| `act` | `str` | nej | Vad den gör, till exempel `fall_in_love` eller `cast_spell`. |
| `other` | [`handle:entity`](README.md#handles) | nej | Den andra entiteten i det, till exempel spelaren som matade den. Valfritt. |
| `at` | `vec3` | nej | Var, när det har en plats. Valfritt. |
| `word` | `str` | ja | Ett ord som hör till, till exempel en bybos nya yrke. Tomt när det inte finns något. |
| `amount` | `f64` | ja | Ett tal som hör till, till exempel i hur många ticks. 0 när det inte finns något. |
| `was` | `f64` | nej | Vad talet var innan, när det ändras, till exempel hur arg en vakt är. Valfritt. |
| `data` | `nbt` | ja | Föremålet, bytet eller texten det gäller, som det sparas. Valfritt. |

## entity_go

En mobb ska just förflytta sig. `act` säger hur: `find_path`, `jump`, eller `wander`, `swim`, `chase` eller `turn` för ett slem. Avbryter du låter den bli. Mobbar gör detta hela tiden, så lyssna bara där du behöver det.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 254 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Mobben. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen den är i. |
| `act` | `str` | nej | Vad den gör. |
| `other` | [`handle:entity`](README.md#handles) | nej | Vem den är ute efter, för en väg eller när ett slem jagar någon. Valfritt. |
| `at` | `vec3` | nej | Vart en väg leder. Valfritt. |
| `amount` | `f64` | ja | Riktningen ett slem vänder sig åt, i grader. 0 för de andra. |

## player_statistic

En av en spelares statistikvärden gick upp i den senaste ticken. Tider och avstånd, som går upp hela tiden, utlöser den inte. Avbryter du görs det ogjort.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 255 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `kind` | `str` | nej | Vilken sorts statistik, till exempel `minecraft:mined` eller `minecraft:custom`. |
| `value` | `str` | nej | Vad som räknas, till exempel `minecraft:stone` eller `minecraft:jump`. |
| `was` | `i32` | nej | Hur många det var. |
| `now` | `i32` | nej | Hur många det är. |

## piglin_barter

En piglin ska just kasta det den ger i ett byte. Avbryter du ger den ingenting, och föremålet den fick är borta.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 256 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Piglinen. |
| `world` | [`handle:world`](README.md#handles) | nej | Dess värld. |
| `item` | `item` | nej | Vad den fick. |
| `items` | `list:item` | ja | Vad den ger för det. |

## merchant_trade

En spelare ska just ta det ett byte ger i en handlares meny. Ett skiftklick utlöser den en gång för varje byte. Avbryter du blir bytet och det de betalar med som de är. Till skillnad från `player_trade` utlöses den även för en handlare som ett plugin har skapat, och en hanterare kan ändra bytet. Den kommer först.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 257 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `merchant` | [`handle:entity`](README.md#handles) | nej | Bybon eller den vandrande byteshandlaren. Saknas för en handlare som ett plugin har skapat. Valfritt. |
| `offer` | `nbt` | ja | Bytet, som en bybo sparar det. Ändrar du det ändras det som betalas, inte det som ges. |
| `gives_xp` | `bool` | ja | Om det ger erfarenhet, även till handlaren. |
| `counts` | `bool` | ja | Om bytet räknas som använt. |

## player_spawn_set

En spelares återuppståndelsepunkt ska just sättas, av en säng, ett återuppståndelseankare, `/spawnpoint` eller ett annat plugin. Avbryter du blir den där den var.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 258 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `why` | `str` | nej | Vad som sätter den: `bed`, `anchor`, `command` eller `plugin`. |
| `world` | [`handle:world`](README.md#handles) | ja | Världen den är i. |
| `to` | `vec3` | ja | Blocket. |
| `yaw` | `f32` | ja | Den yaw de återuppstår med. |
| `pitch` | `f32` | ja | Den pitch de återuppstår med. |
| `forced` | `bool` | ja | Om de återuppstår där utan säng eller ankare. |
| `tells` | `bool` | ja | Om de får veta det. |
| `message` | `text` | ja | Vad de får veta. |

## vehicle_meet

En båt eller en gruvvagn körde på en entitet eller ett block i den senaste ticken, eller en entitet gick på den. Den utlöses varje tick de rör vid varandra. Avbryter du knuffar de två inte varandra i nästa tick, och en mobb kommer inte upp i en gruvvagn. Det släpper inte en farkost genom ett block.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 259 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Båten eller gruvvagnen. |
| `world` | [`handle:world`](README.md#handles) | nej | Dess värld. |
| `other` | [`handle:entity`](README.md#handles) | nej | Den andra entiteten, som också kan vara en spelare. Valfritt. |
| `pos` | `block_pos` | nej | Blocket, när det är ett. Valfritt. |
| `motion` | `vec3` | nej | Hur den rörde sig när den körde på blocket. Valfritt. |
| `boards` | `bool` | nej | Om den andra entiteten skulle gå ombord. |

## mob_move

En mobb eller ett rustningsställ flyttade eller vände sig i den senaste ticken. Avbryter du sätts den tillbaka där den var. Den utlöses varje tick för varje mobb som rör sig, så lyssna bara där du behöver det.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 260 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Mobben eller rustningsstället. |
| `world` | [`handle:world`](README.md#handles) | nej | Dess värld. |
| `from` | `vec3` | nej | Var den var. |
| `to` | `vec3` | ja | Var den är nu. |
| `from_yaw` | `f32` | nej | Den yaw den hade. |
| `from_pitch` | `f32` | nej | Den pitch den hade. |
| `yaw` | `f32` | ja | Den yaw den har nu. |
| `pitch` | `f32` | ja | Den pitch den har nu. |

## vehicle_tick

En båt eller en gruvvagn hade sin tick, vare sig den rörde sig eller inte. Den utlöses varje tick för varenda en, så lyssna bara där du behöver det.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 261 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Båten eller gruvvagnen. |
| `world` | [`handle:world`](README.md#handles) | nej | Dess värld. |

## entity_track

En entitet kom så nära att en spelare kan se den, eller försvann ur deras synhåll. Utlöses när ticken är över, och det de får se visas då. Avbryter du det första döljs den för dem tills de har varit utom synhåll för den. Det andra kan inte avbrytas. Det utlöses också för en som doldes så och för en som är borta från världen, men inte när spelaren själv lämnar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 262 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten, som också kan vara en spelare. |
| `on` | `bool` | nej | True när de just ska få se den, false när de inte längre gör det. |
| `gone` | `nbt` | nej | Vad entiteten var, om den är borta från världen: en lista med ett compound, med `entity`, `world` och `body`, dess sparade data. Valfritt. |

## equipment_change

Det en mobb, ett rustningsställ eller en spelare håller i eller har på sig ändrades i den senaste ticken, eller så kom den in i världen med något. Slitage på ett föremål är också en ändring.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 263 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Vem det gäller, som också kan vara en spelare. |
| `world` | [`handle:world`](README.md#handles) | nej | Dess värld. |
| `changes` | `nbt` | nej | En lista över det som ändrades. Var och en har `slot`, till exempel `mainhand` eller `chest`, föremålet `from` och föremålet `to`. Ett föremål saknas där platsen var eller är tom. |

## player_input

En spelare tryckte på eller släppte en rörelsetangent. `player_state` ger fortfarande det de tryckte på innan.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 264 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `input` | `i32` | nej | Vad de trycker på nu, en bit för varje: 1 framåt, 2 bakåt, 4 vänster, 8 höger, 16 hopp, 32 smyg, 64 språng. |

## player_use_unknown

En spelare klickade på en entitet som servern inte har, till exempel en som ett plugin bara skickat i paket. Virtuella objekt utlöser `virtual_interact` i stället.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 265 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity_id` | `i32` | nej | Numret som deras klient känner den under. |
| `attack` | `bool` | nej | Om de slog den i stället för att använda den. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen de använde. Saknas för ett slag. Valfritt. |
| `at` | `vec3` | nej | Var de klickade, räknat från entiteten. Saknas för ett slag. Valfritt. |

## mob_totem

En mobb håller på att dö, om inte en Totem of Undying räddar den. Händelsen kommer vare sig den håller i en eller inte, men inte för det som en totem aldrig räddar från, som tomrummet och `/kill`.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 266 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Mobben. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som håller i totemen. Saknas om ingen av dem gör det. Valfritt. |
| `saves` | `bool` | ja | Om den överlever, vilket förbrukar totemen. En hanterare kan rädda den även utan en. |

## object_damage

En entitet som inte lever, till exempel ett tappat föremål, en erfarenhetskula, en ändkristall, en shulkerprojektil eller ett rustningsställ, ska just skadas. Båtar och gruvvagnar utlöser `vehicle_damage`, det som hänger utlöser `hanging_break`, och mobbar och spelare utlöser `entity_damage`. Ett rustningsställ utlöser den även för skada som inte gör det något, men inte för `/kill` eller tomrummet. Avbryts den skadas den inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 267 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Det som skadas. |
| `source` | [`handle:registry_entry`](README.md#handles) | nej | Skadetypen. |
| `attacker` | [`handle:entity`](README.md#handles) | nej | Den som gjorde det. Valfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nej | Det som träffade, när det inte är `attacker`, till exempel pilen. Valfritt. |
| `amount` | `f32` | ja | Skadan. En ändkristall eller en shulkerprojektil försvinner hur stor den än är. För ett rustningsställ spelar det bara roll om den är 0, och då händer det ingenting med det. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Valfritt. |

## slime_pieces

De mindre som ett slem, en magmakub eller en svavelkub delar sig i är skapade och ska just komma in i världen, efter `slime_split`. Det en hanterare ändrar på dem kommer de med. Att avbryta gör att det inte blir några.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 268 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `body` | `nbt` | nej | Vad den som delade sig var, så som `entity_body` har det, utan allt den bar eller gjorde. Den är redan borta. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen den var i. |
| `pieces` | [`list:handle:entity`](README.md#handles) | nej | De mindre. |

## item_spill

Ett föremål är på väg att falla från en spelare som dog, utan att spelaren släpper det: det som fanns på pekaren eller i ett tillverkningsrutnät när spelaren tas ur världen, eller en stapel som en hanterare lade till i `drops` i `player_death`. Att avbryta ger tillbaka det till spelaren.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 269 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `item` | `item` | ja | Stapeln. |
| `uuid` | `str` | nej | UUID:t som föremålsentiteten kommer att ha. Den är inte i världen än. Valfritt. |
| `entity_id` | `i32` | nej | Numret som klienterna kommer att känna den under. Valfritt. |
| `nbt` | `nbt` | ja | Det som entiteten kommer att spara, så som `item_drop` har det. Valfritt. |
| `spawns` | `bool` | ja | Sätt till falskt för att låta stapeln försvinna. Avbrytande går före. Valfritt. |

## armor_stand_death

Ett rustningsställ ska just gå sönder eller dödas. Det har fortfarande på sig det det bär. Avbryts händelsen står det kvar som det var.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 270 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Rustningsstället. |
| `source` | [`handle:registry_entry`](README.md#handles) | nej | Skadetypen. |
| `attacker` | [`handle:entity`](README.md#handles) | nej | Den som gjorde det. Valfritt. |
| `direct` | [`handle:entity`](README.md#handles) | nej | Det som träffade, när det inte är `attacker`, till exempel pilen. Valfritt. |
| `drops` | `list:item` | ja | Det som faller: själva stället när en spelare eller en pil slår sönder det, sedan det det bär. Tom när det dödas eller när en spelare i kreativt läge slår sönder det. Det som loot-tabellen har faller därutöver. |
| `xp` | `i32` | ja | Erfarenheten det lämnar efter sig, 0 om ingen hanterare sätter den. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Valfritt. |

## block_fall

Ett block ska just falla: sand, grus, ett städ, en byggnadsställning, en stalaktit och liknande. Det fallande blocket som det blir finns inte än, och `entity_coming` berättar om det. Avbryts det blir blocket som det är, tills något bredvid det ändras. `entity_change_block` berättar när det landar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 271 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket. |
| `state` | `u32` | nej | Körtids-ID:t för blocktillståndet som faller. |
| `left` | `u32` | nej | Körtids-ID:t för blocktillståndet det lämnar efter sig, luft eller vatten. |

## player_respawned

En spelare har återuppstått och är där spelaren ska vara. I en hardcore-värld sätts spelaren i åskådarläge direkt efteråt.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 272 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |

## player_join_place

Var en spelare som är på väg in kommer in i spelet, innan chunkarna där har laddats. De är inte inloggade än, men handtaget ger deras namn och UUID så länge. Den utlöses inte för en spelare som en varm omstart tog med sig.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 273 | 1.193 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nej | Deras anslutning. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | ja | Världen de kommer in i. |
| `at` | `vec3` | ja | Var i den. En plats utanför världens gränser ändrar ingenting. |
| `yaw` | `f32` | ja | Åt vilket håll de kommer att titta. |
| `pitch` | `f32` | ja | Hur långt upp eller ner. |
| `first` | `bool` | nej | Om de inte har några sparade data här, så att det är en plats vid världens startpunkt. |

## login_profile

Det är avgjort vem en klient är, av sessionsservern, autentiseringsleverantören, en proxy eller, i offlineläge, klientens eget namn, och inget annat har kontrollerats. Avbryts händelsen avvisas klienten med skälet. Profilen kan ändras, och då går avstängningarna, vitlistan, platsen, operatörslistan, spelarfilen och `player_login` efter den nya. En klient avvisas också om en hanterare misslyckas, eller lämnar ett namn eller UUID som ingen spelare kan ha. En hanterare som måste vänta på något, till exempel en databas, sätter `hold`: Då väntar den här inloggningen, och inget annat, tills pluginen anropar `connection_go_on`. Sedan får samma hanterare händelsen igen, med det den lämnade första gången, och de efter den följer. Den kan hålla kvar den igen. En inloggning tar högst 30 sekunder, och klienten avvisas efter det, eller om pluginen som håller kvar den stängs av eller laddas om.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 274 | 1.193 | net | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nej | Anslutningen. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. Handtaget ger namnet och UUID som de kom med. |
| `address` | `str` | nej | Klientens adress, eller den vidarebefordrade bakom en proxy. |
| `transferred` | `bool` | nej | Om den kom genom en överföring. |
| `name` | `str` | ja | Namnet, 1 till 16 utskrivbara ASCII-tecken utan blanksteg. Bara ett plugin med `auth` kan ändra det. |
| `uuid` | `str` | ja | UUID som text. Bara ett plugin med `auth` kan ändra det. |
| `properties` | `list:nbt` | ja | Det sessionsservern säger om dem, en lista med compounds med `name`, `value` och, om den är signerad, `signature`. Skinnet finns i den som heter `textures`. |
| `reason` | `text` | ja | Varför den avvisas, om händelsen avbryts. |
| `hold` | `bool` | ja | Om den här pluginen håller kvar inloggningen. Varje anrop börjar med false. |
| `left` | `bool` | nej | Om klienten försvann medan ett plugin höll inloggningen. Hanterarna får ändå händelsen till slutet, i upp till en minut efter att inloggningen började, och det de lämnar leder inte till något. |

## sign_written

En klient skickade det spelaren skrev i redigeraren för en skylt. Den utlöses innan något har kontrollerats, så det behöver inte finnas någon skylt där, som när bara klienten visades en. Avbryts händelsen händer inget mer med texten, och `sign_change` utlöses inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 275 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen spelaren är i. |
| `pos` | `block_pos` | nej | Var skylten är, enligt klienten. |
| `front` | `bool` | nej | Om det är skyltens framsida. |
| `lines` | `nbt` | nej | `lines`, de fyra raderna uppifrån, var och en en textkomponent som NBT. |

## player_entering

En spelares konfiguration är klar och hen är på väg att gå med. Händelsen börjar avbruten, med serverns orsak, där servern avvisar hen nu: för en bannlysning som gjorts eller en plats som tagits sedan hen loggade in. Att avbryta avvisar hen med orsaken; att häva avbrottet släpper hen förbi kontrollen som avvisade hen, och serverns andra kontroller gäller fortfarande. Hen avvisas också om en hanterare inte hann köras. Den utlöses inte för en spelare som en varm omstart tog med sig.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 276 | 1.193 | net | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nej | Anslutningen. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `address` | `str` | nej | Klientens adress, eller den vidarebefordrade bakom en proxy. |
| `transferred` | `bool` | nej | Om den kom genom en överföring. |
| `reason` | `text` | ja | Varför hen avvisas, om den är avbruten. |
| `waived` | `text` | nej | Varför servern skulle ha avvisat hen om inte ett plugin hade släppt hen förbi den kontrollen vid `player_login`. Valfritt. |

## block_command

Ett kommandoblock, eller en gruvvagn med ett, är på väg att köra sitt kommando. Att avbryta gör att det inte körs, med 0 lyckade körningar. Att ändra `command` kräver `console` och ger `missing_capability` utan det.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 277 | 1.193 | global | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen det är i. |
| `pos` | `block_pos` | nej | Kommandoblocket. Valfritt. |
| `minecart` | [`handle:entity`](README.md#handles) | nej | Gruvvagnen med ett kommandoblock. Valfritt. |
| `name` | `str` | nej | Namnet det går under: namnet det har fått, eller `@`. |
| `command` | `str` | ja | Kommandot som det är skrivet, med eller utan ett `/` först. |

## player_lunge

En spelare är på väg att göra ett utfall med sitt spjut, efter det själva stöten gjorde. Avbryter du stannar de där de är, utan utfallets slitage, utmattning och ljud.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 278 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `power` | `i32` | ja | Hur kraftigt det är: nivån på spjutets förtrollning. Knuffen och utmattningen ökar med den. Vilket tal som helst går bra: 0 knuffar dem inte, och ett tal under det knuffar dem bakåt. |

## player_effect_end

En spelare har inte längre en effekt. Vid död kommer den när spelaren tas ur världen, innan det som finns i markören och tillverkningsrutnätet faller, och annars vid nästa pluginbarriär. En bonus från det spelaren bär räknas inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 279 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nej | Effekten. |
| `duration` | `i32` | nej | Tickarna den hade kvar, -1 för oändligt. |
| `amplifier` | `i32` | nej | Förstärkningen, 0 för första nivån. |
| `flags` | `i32` | nej | 1 för omgivningseffekt, 2 för partiklar och 4 för ikonen, ihopräknade. |
| `cause` | `str` | nej | Varför den är borta: `expired`, `death`, `totem`, `consume`, `command`, `plugin` eller `other`. |
| `all` | `bool` | nej | Om alla effekter försvann på en gång, som med mjölk. |

## player_effect_give

Servern är på väg att ge en spelare en effekt: från ett kommando, en beacon, en conduit, en totem eller en varelse. Avbryts den förblir effekterna som de är. Brygder, mat, moln och pilar med brygd har `effect_apply` i stället, och det ett plugin ger har den här bara med `told` i sin `entity_act`.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 280 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nej | Effekten. |
| `duration` | `i32` | nej | Antal tickar, -1 för oändligt. |
| `amplifier` | `i32` | nej | Förstärkningen, 0 för första nivån. |
| `flags` | `i32` | nej | 1 för omgivningseffekt, 2 för partiklar och 4 för ikonen, ihopräknade. |
| `cause` | `str` | nej | Vad som ger den: `command`, `beacon`, `conduit`, `totem`, `attack`, `arrow` (en spektralpil), `axolotl`, `dolphin`, `illusioner`, `nautilus`, `turtle_helmet`, `warden`, `wither_rose`, `plugin` eller `other`. |
| `replaces` | `bool` | nej | Om den ändrar det spelaren har. Falskt när effekten spelaren har av denna typ är starkare eller varar längre. |
| `source` | [`handle:entity`](README.md#handles) | nej | Entiteten den kommer från, om det finns någon. Valfritt. |
| `current_duration` | `i32` | nej | Tickarna som är kvar av effekten spelaren har av denna typ. Valfritt. |
| `current_amplifier` | `i32` | nej | Förstärkningen för effekten spelaren har av denna typ. Valfritt. |
| `current_flags` | `i32` | nej | Flaggorna för effekten spelaren har av denna typ. Valfritt. |

## player_effect_expire

En spelares effekt har löpt ut och är på väg att försvinna. Avbryts den stannar effekten utan tickar kvar och gör ingenting, och händelsen kommer igen vid nästa tick tills den får försvinna. En effekt som döljer en längre av samma typ ger plats åt den utan den här händelsen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 281 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nej | Effekten. |
| `duration` | `i32` | nej | Tickarna som är kvar: 0, eller fler när den slutar i förtid, som absorption gör när den är förbrukad. |
| `amplifier` | `i32` | nej | Förstärkningen, 0 för första nivån. |
| `flags` | `i32` | nej | 1 för omgivningseffekt, 2 för partiklar och 4 för ikonen, ihopräknade. |

## block_shear

En spelare är på väg att använda sax på ett block: för att snida en pumpa, ta vaxkakor ur en bikupa eller hindra en växt från att växa.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 282 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Blocket. |
| `item` | `item` | nej | Saxen. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som håller den. |
| `items` | `list:item` | ja | Det som faller. |

## structure_locate

Servern är på väg att leta efter den närmaste strukturen, åt ett kommando, en delfin eller ett enderöga. Att avbryta hittar inget.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 283 | 1.193 | global | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `from` | `block_pos` | nej | Varifrån den letar. |
| `structures` | `list:str` | ja | Strukturerna den letar efter, som en lista av ID:n. |
| `radius` | `i32` | ja | Hur långt ut den letar, i celler av strukturernas placering, var och en så bred som deras `spacing`. Ett kommando går vidare förbi den om den inte ändras. |
| `found` | `nbt` | ja | Ett svar som tas utan att leta: `structure`, och `pos` som tre heltal. Valfritt. |

## difficulty_change

Svårighetsgraden ändrades. Den kommer för varje värld.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 284 | 1.193 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `difficulty` | `i32` | nej | Svårighetsgraden: 0 fredlig, 1 lätt, 2 normal, 3 svår. |
| `reason` | `str` | nej | `command`, `player` för en operatörs egen meny, eller `plugin`. |
| `actor` | `nbt` | nej | Den som ändrade den, som en compound med `uuid` i fyra heltal. Valfritt. |

## beacon_change

En spelare är på väg att betala en fyr för effekterna den ger. Att avbryta lämnar fyren och betalningen som de är.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 285 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Fyren. |
| `primary` | `str` | ja | Den första effekten, till exempel `minecraft:speed`, eller tom för ingen. |
| `secondary` | `str` | ja | Den andra effekten, eller tom för ingen. |
| `consume` | `bool` | ja | Om betalningen förbrukas. |

## raid_change

En räd är på väg att börja eller bli värre, skickade en våg eller tog slut. Att avbryta gör bara något för det första, och spelaren blir av med rädomenet.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 286 | 1.193 | global | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `what` | `str` | nej | `trigger` för en spelares rädomen, `wave`, `finish` för en som är vunnen eller förlorad, eller `stop` för en som är över och försvinner. |
| `raid` | `nbt` | nej | Räden, så som `raids` i `world_look` har den. |
| `reason` | `str` | nej | Varför den slutar: `peace`, `timeout`, `finished`, `unspawnable`, `not_in_village` eller `rule` för spelregeln. Tom för de andra. |
| `actor` | `nbt` | nej | Spelaren med omenet, som en compound med `uuid` i fyra heltal. Valfritt. |
| `raiders` | [`list:handle:entity`](README.md#handles) | nej | Rädens angripare i vågen. Valfritt. |
| `leader` | [`handle:entity`](README.md#handles) | nej | Vilken av dem som bär fanan. Valfritt. |
| `winners` | `nbt` | nej | Spelarna som vann den, som en lista av UUID:n, vart och ett i fyra heltal. Tom för en förlorad räd. Valfritt. |

## border_change

Ett kommando eller en plugin är på väg att ändra en världs gräns, eller så har gränsen vuxit eller krympt klart. Att avbryta de två första lämnar den som den är.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 287 | 1.193 | global | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `what` | `str` | nej | `size`, `center`, eller `finish` när den är klar. |
| `was` | `f64` | nej | Hur bred den är nu, eller var innan den flyttade sig. |
| `size` | `f64` | ja | Hur bred den blir. Hålls mellan 1 och 59999968. |
| `ticks` | `i64` | ja | Över hur många tick, eller 0 på en gång. |
| `from` | `vec3` | nej | Dess mitt nu, med `y` satt till 0. |
| `to` | `vec3` | ja | Mitten den får. |

## beacon_effect

En fyr är på väg att ge en spelare en effekt, som den gör var fjärde sekund.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 288 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Fyren. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `effect` | `nbt` | ja | Effekten, så som en entitets sparade data har den: `id`, `amplifier`, `duration`, `ambient`, `show_particles` och `show_icon`. |
| `primary` | `bool` | nej | Om det är fyrens första effekt och inte den andra. |

## anvil_damage

Ett städ är på väg att slitas av det en spelare gjorde på det. Att avbryta lämnar det som det är.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 289 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Städet. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `was` | `u32` | nej | Blocktillstånds-ID:t vid körning som det har nu. |
| `state` | `u32` | ja | Blocktillstånds-ID:t vid körning som det får. Luft där det går sönder. |

## target_hit

Något kastat eller skjutet träffade en måltavla, som är på väg att ge sin signal. Att avbryta håller den tyst.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 290 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Måltavlan. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Det som träffade den. |
| `side` | [`enum:Face`](types.md#face) | nej | Sidan det träffade. |
| `signal` | `i32` | ja | Hur stark signalen är, från 0 till 15. |

## vault_change

Ett valv är på väg att byta tillstånd eller visa ett annat föremål. Att avbryta lämnar det som det är.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 291 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Valvet. |
| `what` | `str` | nej | `state` eller `display`. |
| `was` | `str` | nej | Dess tillstånd nu, till exempel `inactive`. |
| `state` | `str` | nej | Tillståndet det får. |
| `item` | `item` | ja | Föremålet det är på väg att visa. Valfritt. |
| `actor` | `nbt` | nej | Spelaren som satte in sin nyckel, som en compound med `uuid` i fyra heltal. Valfritt. |

## block_loot

Bytet som ett valv eller en prövningsspawner ger är draget och på väg att komma ut. Att avbryta lämnar inget av det.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 292 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket. |
| `table` | `str` | nej | Bytestabellen, till exempel `minecraft:chests/trial_chambers/reward`. |
| `items` | `list:item` | ja | Det som kom av den. |
| `actor` | `nbt` | nej | Spelaren som öppnade ett valv, som en compound med `uuid` i fyra heltal. Valfritt. |

## block_hears

En spelhändelse når en sculksensor, en sculkskrikare, en warden eller en allay som inte är upptagen med en annan. Den kommer innan det kollas om det finns en vägg emellan.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 293 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Sensorn eller skrikaren, eller blocket som ögonen på en warden eller en allay är i. |
| `event` | `str` | nej | Spelhändelsen, till exempel `minecraft:step`. |
| `hears` | `bool` | ja | Om den hör det. |
| `actor` | `nbt` | nej | Den som orsakade det, som en compound med `uuid` i fyra heltal. Valfritt. |

## lock_check

En spelare är på väg att öppna ett block som kan ha lås, till exempel en kista, en ugn eller en fyr. Den kommer innan låset och föremålet de håller kollas, en gång för varje halva av en stor kista.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 294 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Behållaren. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `item` | `item` | ja | Det som prövas som nyckel, där den har lås. Valfritt. |
| `result` | `i32` | ja | Om den öppnas: 0 efter låset och nyckeln, 1 i vilket fall som helst, 2 inte alls. |
| `message` | `text` | ja | Texten de får där den förblir stängd, eller ingen. Valfritt. |
| `sound` | `str` | ja | Ljudet de hör då, eller tomt för inget. |

## egg_form

Drakägget är på väg att dyka upp, när den första draken dör.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 295 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Platsen. |
| `was` | `u32` | nej | Blocktillstånds-ID:t vid körning som det har nu. |
| `state` | `u32` | ja | Blocktillstånds-ID:t vid körning som det får. |

## block_break_block

Vatten som rinner in eller en kolv har sönder ett block, och det som blocket släpper är på väg att komma ut.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 296 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket som går sönder. |
| `state` | `u32` | nej | Dess blocktillstånds-ID vid körning. |
| `from` | `block_pos` | nej | Vattnet eller kolven som har sönder det. |
| `items` | `list:item` | ja | Det som det släpper. |

## block_act

Ett block gör något av sig självt som ingen annan händelse berättar om. Bara `bloom` kan avbrytas.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 297 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket, eller för `bloom` platsen som laddningen utgår från. |
| `what` | `str` | nej | `beacon_on` och `beacon_off` när en fyr börjar och slutar fungera, `dispense_fail` för en tom utmatare eller utkastare, eller `bloom` för en sculkkatalysator som tar upp en laddning. |
| `effect` | `bool` | ja | Om klicket från `dispense_fail` hörs. Valfritt. |
| `from` | `block_pos` | nej | Katalysatorn för `bloom`. Valfritt. |
| `charge` | `i32` | ja | Laddningen för `bloom`, högst 1000. Valfritt. |

## block_can_build

En spelare försöker placera ett block, och servern har räknat ut om det får plats. Den utlöses före `block_place`, och även när blocket inte får plats.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 298 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Var det ska stå. |
| `state` | `u32` | nej | Dess blocktillstånds-ID under körning. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som håller blocket. |
| `allowed` | `bool` | ja | Om det får stå där. |

## block_crack

Sprickorna i ett block som någon hugger på, eller i en dörr som en zombie har sönder, ändras.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 299 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket. |
| `stage` | `i32` | nej | Hur långt det har kommit, från 0 till 10, eller -1 när sprickorna försvinner. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som hugger. Valfritt. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Varelsen som har sönder det. Valfritt. |

## spawn_change

En världs startpunkt har flyttats, eller så satte en plugin den där den redan var.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 300 | 1.193 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen den är i nu. |
| `was_world` | [`handle:world`](README.md#handles) | nej | Världen den var i. |
| `was` | `block_pos` | nej | Var den var. |
| `was_yaw` | `f32` | nej | Åt vilket håll den vände. |
| `was_pitch` | `f32` | nej | Hur långt upp eller ned den vände. |

## brew_mix

Frågar om en stapel i ett bryggställ, för en blandning som `brew_mix_add` fick med `calcite:asks`. Ett svar gäller den sortens stapel i det stället i en sekund.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 301 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Bryggstället. |
| `mix` | `str` | nej | Blandningens ID. Låt andra plugins blandningar vara. |
| `ingredient` | `bool` | nej | Om den ligger i ingrediensens plats, och inte i en för flaskor. |
| `item` | `item` | nej | Stapeln. Den saknas för en plats utan flaska, som en bryggning som blir klar också fyller om blandningen tar den. Valfritt. |
| `takes` | `bool` | ja | Om blandningen tar den. Till en början är det falskt. |

## custom_click

En klient i spel klickade på en text eller en knapp i en dialog med ett klick av typen `custom`. Klienten skickar själv ID:t och innehållet, så inget av dem bevisar vad spelaren fick se. Klick i virtuella dialoger meddelas inte, och inte heller de som en klient skickar medan den konfigureras, innan spelaren kommer in.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 302 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `id` | `str` | nej | Klickets ID. |
| `payload` | `nbt` | nej | Det klicket har med sig, en tagg av vilken typ som helst. Det som fyllts i i en dialog kommer som en compound. Valfritt. |

## whitelist_toggled

Vitlistan är på väg att slås på eller av, med `/whitelist`, från hanteringsservern eller av en plugin.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 303 | 1.193 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `on` | `bool` | nej | Om den är på efteråt. |

## whitelist_change

En spelare är på väg att sättas upp på vitlistan eller tas bort från den, med `/whitelist`, från hanteringsservern eller av en plugin. Avbryter du blir vitlistan som den är. Den utlöses inte när filen läses om eller hela listan töms.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 304 | 1.193 | global | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `name` | `str` | nej | Deras namn, tomt om det inte är känt. |
| `uuid` | `str` | nej | Deras UUID, med små bokstäver och bindestreck. |
| `add` | `bool` | nej | True om de sätts upp på den, false om de tas bort. |

## query

Ett program bad om serverns status över GameSpy4-query, som slås på med `enable-query`. Ändrar du fälten ändras svaret. En tick utlöser högst 16, och en förfrågan utöver det får serverns eget svar. Den fullständiga statusen behålls i 5 sekunder, så som Minecraft gör, och skickas igen utan att fråga.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 305 | 1.193 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `address` | `str` | nej | Adressen den kom från. |
| `full` | `bool` | nej | Om den bad om den fullständiga statusen. Den enkla har inte med `game_version`, `server_version`, `players` och `plugins`. |
| `motd` | `str` | ja | Dagens meddelande. |
| `game_version` | `str` | ja | Minecraft-versionen. |
| `map` | `str` | ja | Världens namn. |
| `online` | `i32` | ja | Antalet spelare. |
| `max_players` | `i32` | ja | Hur många spelare det finns plats för. |
| `port` | `i32` | ja | Serverns port. |
| `host` | `str` | ja | Serverns adress. |
| `server_version` | `str` | ja | Serverprogrammet och dess version. Tom om `query-plugins` är av eller det inte finns några pluginer. |
| `players` | `list:str` | ja | Spelarnas namn. |
| `plugins` | `list:str` | ja | Pluginerna, var och en med namn, ett mellanslag och versionen. |

## connection_configured

En klient är klar med konfigurationen, förutom spelarens plats i världen, som förbereds härnäst. En plugin som sätter `hold` håller kvar klienten här tills den anropar `connection_go_on`. Håller flera pluginer den går den vidare när alla har släppt den. En plugin som stängs av eller laddas om släpper alla anslutningar den höll. Servern skickar fortfarande keep-alive och kopplar från en klient som inte svarar. En klient som hålls kvar är inte online och räknas inte mot `max-players`, som kontrolleras vid inloggningen och igen när spelaren kommer in. Hålls en klient kvar i 5 minuter står det en gång i loggen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 306 | 1.193 | net | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nej | Anslutningen, under konfigurationen. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som loggar in. De är inte online ännu. |
| `hold` | `bool` | ja | Om den här pluginen håller kvar anslutningen. Varje plugin får false till att börja med. |

## configuration_click

En klient under konfigurationen klickade på en knapp i en dialog med ett klick av typen `custom`. I spel är det `custom_click`. Klienten skickar själv ID:t och innehållet, så inget av dem bevisar vad spelaren fick se.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 307 | 1.193 | net | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nej | Anslutningen, under konfigurationen. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som loggar in. De är inte online ännu. |
| `id` | `str` | nej | Klickets ID. |
| `payload` | `nbt` | nej | Det klicket har med sig, en tagg av vilken typ som helst. Det som fyllts i i en dialog kommer som en compound. Valfritt. |

## cookie_answer

En klient svarade om en kaka som den här pluginen frågade efter med `connection_act`. Inga andra pluginer hör det.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 308 | 1.193 | net | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nej | Anslutningen, under konfigurationen eller i spel. |
| `player` | [`handle:player`](README.md#handles) | nej | Anslutningens spelare. Under konfigurationen är de inte online ännu. |
| `key` | `str` | nej | Kakans nyckel. |
| `value` | `nbt` | nej | Kakans innehåll, en rad byte. Saknas om klienten inte har den. Valfritt. |

## code_of_conduct

En klient under konfigurationen är på väg att få uppförandekoden, som spelaren måste godta för att komma in. Den utlöses också när servern inte har någon, så att en hanterare kan ge en.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 309 | 1.193 | net | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nej | Anslutningen, under konfigurationen. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som loggar in. De är inte online ännu. |
| `text` | `str` | ja | Texten, på klientens språk om servern har den. Saknas om servern inte har någon. En tom ber inte om något, och en på över 32767 tecken ändrar inget. Valfritt. |

## player_loaded

En spelares klient säger att den har läst in världen runt spelaren, eller har inte sagt det inom 60 ticks efter att spelaren kom in eller återuppstod. Fram till dess bortser servern från hur spelaren rör sig och vad spelaren gör. Händelsen kommer också när klienten har läst in en annan värld som spelaren har rest till, och det väntar servern inte på.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 310 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `timeout` | `bool` | nej | Om de 60 ticken har gått utan att klienten har sagt det. |

## bundle_select

En spelare gick till ett annat föremål i en bunt i menyn som är öppen eller i sitt inventarium. Det kommer ut först.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 311 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `info` | `nbt` | nej | Vad `menu_info` säger om menyn. |
| `slot` | `i32` | nej | Buntens plats i menyn. |
| `item` | `item` | nej | Bunten. |
| `from` | `i32` | nej | Platsen för föremålet som var valt innan, från 0, eller -1 för inget. |
| `to` | `i32` | nej | Platsen för det som är valt nu, på samma sätt. |

## trade_result

Det en handelsman ger för betalningen i sin meny räknades ut på nytt, eftersom en betalning eller det valda erbjudandet ändrades.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 312 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som handlar. |
| `info` | `nbt` | nej | Vad `menu_info` säger om menyn. |
| `index` | `i32` | nej | Platsen för erbjudandet som betalningen köper, från 0, eller -1 för inget. |
| `result` | `item` | nej | Det den ger. Det saknas när betalningen inte köper något. Valfritt. |

## hopper_transfer

En tratt eller en gruvvagn med tratt är på väg att leta igenom en behållare efter ett föremål att flytta. Den kommer före `item_move`, en gång för alla behållarens platser.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 313 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Tratten, eller blocket gruvvagnen är i. |
| `from` | `nbt` | nej | Behållaren den letar igenom, som i `item_move`. |
| `to` | `nbt` | nej | Behållaren föremålet skulle gå in i, på samma sätt. |
| `pushes` | `bool` | nej | Om det är den första behållaren som flyttar det, och inte den andra. |
| `blocked` | `list:i32` | ja | Platserna i den första behållaren som inget får lämna. Till att börja med är den tom. |

## hopper_search

En tratt eller en gruvvagn med tratt letar efter en behållare att ta ur eller lägga i. Den kommer vid varje försök, så gör lite här.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 314 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Tratten, eller blocket gruvvagnen är i. |
| `pushes` | `bool` | nej | Om den letar efter en att lägga i, och inte en att ta ur. |
| `search` | `block_pos` | nej | Var den letar. |
| `found` | `nbt` | ja | Behållaren som finns där, som i `item_move`, eller en tom compound för ingen. Ett block i den här världen som sätts här används i stället. |

## item_cooldown

Föremål hos en spelare är på väg att kylas ner. Att avbryta låter dem vara redo att användas.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 315 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `group` | `str` | nej | Gruppen av föremål som kyls ner: det id föremålen anger, eller föremålets eget. |
| `item` | `str` | nej | Föremålet som användes. Det saknas när bara en grupp angavs. Valfritt. |
| `ticks` | `i32` | ja | I hur många ticks. |

## loom_select

En spelare väljer ett mönster i en vävstol. Att avbryta låter det som var valt innan stå kvar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 316 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `info` | `nbt` | nej | Vad `menu_info` säger om menyn. |
| `pattern` | `str` | ja | Mönstrets id. Ett annat som sätts här vävs i stället. |

## stonecutter_select

En spelare väljer ett recept i en stensåg. Att avbryta låter det som var valt innan stå kvar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 317 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `info` | `nbt` | nej | Vad `menu_info` säger om menyn. |
| `recipe` | `str` | ja | Receptets id. Ett annat för samma föremål som sätts här väljs i stället. |

## lectern_page

En spelare bläddrar i en bok på en läspulpet. Att avbryta låter sidan vara.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 318 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Läspulpeten. |
| `item` | `item` | nej | Boken. |
| `from` | `i32` | nej | Sidan den är öppen på, från 0. |
| `to` | `i32` | ja | Sidan den blir öppen på. |
| `jump` | `bool` | nej | Om spelaren valde sidan, och inte bläddrade till nästa eller föregående. |

## lectern_insert

En spelare lägger en bok på en läspulpet. Att avbryta låter den vara kvar i handen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 319 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Läspulpeten. |
| `item` | `item` | ja | Boken. En annan som sätts här läggs på läspulpeten i stället. |

## map_fill

En spelare använde en tom karta, och en ny karta gjordes.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 320 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `item` | `item` | nej | Den tomma kartan, som den var. |
| `map` | `item` | ja | Den nya kartan. Ett annat föremål som sätts här får spelaren i stället. |

## item_pick

En spelare plockar ett block eller en varelse med mittenknappen på musen, för att få föremålet. Att avbryta låter inventariet vara.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 321 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Blocket. Valfritt. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Varelsen. Valfritt. |
| `item` | `item` | nej | Föremålet det plockas som. |
| `data` | `bool` | nej | Om spelaren också bad om det blocket innehåller. |
| `to` | `i32` | ja | Platsen i snabbfältet det hamnar på, från 0 till 8. |
| `from` | `i32` | ja | Platsen i inventariet det kommer från, eller -1 när spelaren inte har det. |

## equipment_swap

En spelare tar på sig det som är i handen genom att använda det. Att avbryta låter det vara kvar i handen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 322 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `item` | `item` | nej | Det som är i handen. |
| `slot` | `str` | nej | Var det hamnar: `head`, `chest`, `legs`, `feet`, `body`, `saddle` eller `offhand`. |
| `worn` | `item` | nej | Det spelaren har på sig där. Valfritt. |

## recipe_place

En spelare klickade på ett recept i receptboken, som lägger ingredienserna i rutnätet. Att avbryta låter rutnätet vara.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 323 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `info` | `nbt` | nej | Vad `menu_info` säger om menyn. |
| `recipe` | `str` | ja | Receptets id. Ett annat som sätts här används i stället. |
| `all` | `bool` | ja | Om så många som får plats går in, och inte en till av varje. |

## recipe_book_settings

En spelare öppnade eller stängde en receptbok, eller ändrade om den bara visar det spelaren kan tillverka.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 324 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `book` | `str` | nej | Vilken: `crafting`, `furnace`, `blast_furnace` eller `smoker`. |
| `open` | `bool` | nej | Om den är öppen. |
| `filtering` | `bool` | nej | Om den bara visar det spelaren kan tillverka. |

## compost

Ett föremål är på väg in i en kompost, från en spelare eller en tratt. Att avbryta låter föremålet och komposten vara. Det som kommer från en tratt kan inte avbrytas, för då har föremålet redan lämnat den. Det en bonde lägger i meddelas inte.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 325 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Komposten. |
| `item` | `item` | nej | Föremålet. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren det kommer från. Valfritt. |
| `levels` | `i32` | ja | Hur många lager det lägger till. Med 0 försvinner föremålet, och komposten förblir som den är. |

## dispenser_shear

En dispenser ska just klippa en mobb framför sig. Att avbryta låter mobben och saxen vara som de är.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 326 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Mobben. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Dispensern. |
| `item` | `item` | nej | Saxen. |
| `items` | `list:item` | ja | Det som klipps av. |

## entity_coming

En entitet ska just komma in i sin värld. Att avbryta håller den utanför, och det gör det också att ta bort den. En hanterare kan läsa och ändra den genom handtaget som vilken annan entitet som helst, och ingen ser den förrän alla har kört. Utlöses inte för det som är sparat eller genererat med en chunk eller en spelare, för det som kommer från en annan dimension eller för det ett plugin spawnar mitt i sitt eget anrop.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 327 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | nej | Varför den spawnar. |
| `why` | `str` | nej | Varför den spawnar, noggrannare än `reason`: ett ord som `natural`, `spawner`, `trial_spawner`, `spawner_egg`, `breeding`, `raid`, `slime_split`, `reinforcements`, `build_wither`, `lightning`, `command`, `custom` för ett plugins, eller `default` när inget av dem passar. Fler kan tillkomma. Valfritt. |
| `kind` | `str` | nej | Dess typ, till exempel `minecraft:zombie`. Valfritt. |
| `world` | [`handle:world`](README.md#handles) | nej | Dess värld. Valfritt. |
| `at` | `vec3` | nej | Var den kommer. Valfritt. |
| `placer` | [`handle:player`](README.md#handles) | nej | Spelaren som ställer ner den, för det som ställs ner från ett föremål: en målning, en ram, en koppelknut, en båt, en gruvvagn, ett rustningsställ, en enderkristall eller en kudde. Valfritt. |
| `on` | `block_pos` | nej | Blocket som `placer` ställer ner den vid. Valfritt. |
| `face` | [`enum:Face`](types.md#face) | nej | Sidan av det blocket. Valfritt. |
| `hand` | [`enum:Hand`](types.md#hand) | nej | Handen som `placer` använder. Valfritt. |
| `stack` | `item` | nej | Föremålet som `placer` håller. Valfritt. |
| `made_of` | [`handle:entity`](README.md#handles) | nej | Entiteten som förvandlas till den här. `why` säger hur: `infection`, `cured`, `drowned`, `frozen`, `piglin_zombified`, `lightning`, `metamorphosis` eller `sheared`. Den finns kvar, och blir kvar om detta avbryts. Valfritt. |
| `old_goes` | `bool` | ja | Om `made_of` försvinner även om detta avbryts, så att det inte blir någon av dem. Falskt från början, och finns bara tillsammans med `made_of`. Valfritt. |
| `dropper` | [`handle:entity`](README.md#handles) | nej | Entiteten som släpper det, för ett föremål. Valfritt. |
| `bolt` | [`handle:entity`](README.md#handles) | nej | Blixten som förvandlar `made_of` till den här. Valfritt. |
| `spawner` | `block_pos` | nej | Spawnern eller prövningsspawnern den kommer från, när det är ett block. Valfritt. |
| `thrower` | [`handle:player`](README.md#handles) | nej | Spelaren som kastar den, för det som kastas från ett föremål: en snöboll, ett ägg, en enderpärla, en brygd, en förtrollarflaska, en vindladdning, en treudd eller en fyrverkeriraket. `hand` och `stack` är då deras. Valfritt. |
| `spends` | `bool` | ja | Om kastet förbrukar ett av `stack`. Valfritt. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Valfritt. |

## entity_left

En entitet försvann ur sin värld: dödad, kasserad, despawnad, utladdad eller på väg till en annan värld. Utlöses när ticken slutar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 328 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. Den är borta, så bara `body` säger vad den var. |
| `reason` | `str` | nej | Vanillas borttagningsorsak: `killed`, `discarded`, `unloaded_to_chunk` eller `changed_dimension`. |
| `why` | `str` | nej | Varför den försvann, noggrannare än `reason`: `death`, `despawn`, `drop`, `explode`, `hit`, `merge`, `out_of_world`, `pickup`, `plugin`, `transformation`, `unload`, `world` eller `discard`. Valfritt. |
| `body` | `nbt` | nej | Vad den var: dess sparade data med `id` och `UUID`. Valfritt. |
| `world` | [`handle:world`](README.md#handles) | nej | Världen den var i. Valfritt. |
| `at` | `vec3` | nej | Var den var. Valfritt. |

## mob_target

En mobb ska just välja ett mål, eller ger upp det den har. Att avbryta låter det vara som förut, och en hanterare kan ge den ett annat. Mobbar som styrs av minnen, till exempel piglins och bybor, meddelas inte. Händelsen kommer också innan en mobb följer efter maten i en spelares hand, varje gång den letar efter en, vartannat tick eller, för en som styrs av minnen, vart tjugonde, och innan en erfarenhetskula rör sig mot en spelare och när den har tappat bort spelaren. En mobb med minnen som redan följer efter fortsätter när det avbryts, och andra stannar.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 329 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Mobben eller erfarenhetskulan. |
| `target` | [`handle:entity`](README.md#handles) | ja | Det nya målet, utelämnat för inget. Valfritt. |
| `was` | [`handle:entity`](README.md#handles) | nej | Målet den har, utelämnat för inget. Valfritt. |
| `why` | `str` | nej | Varför: `closest_player`, `closest_entity`, `target_attacked_entity`, `target_attacked_nearby_entity`, `target_attacked_owner`, `owner_attacked_target`, `defend_village`, `collision`, `reinforcement_target` eller `tempt`, för mat, eller `forgot_target` eller `target_died` när den ger upp ett. Valfritt. |

## explosion_blocks

En explosion har skadat och knuffat det den nådde och ska just bryta block. Att avbryta låter dem vara, och explosionen varken syns eller hörs. För att stoppa hela, avbryt `explosion`, som kommer innan någon skadas.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 330 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `center` | `vec3` | nej | Dess mittpunkt. |
| `power` | `f32` | nej | Dess styrka. |
| `blocks` | `list:block_pos` | ja | Blocken den bryter, utan luft. En hanterare kan ta bort några och lägga till andra. |
| `effect` | `str` | nej | Vad den gör med dem: `destroy`, `destroy_with_decay`, där en del av det de släpper går förlorat, eller `trigger`, så som en vindladdning öppnar dörrar. |
| `yield` | `f32` | ja | Hur mycket av det blocken släpper som blir kvar, från 0 för inget till 1 för allt. Med `destroy_with_decay` är det 1 delat med styrkan. Ett ändligt tal, minst 0. |
| `source` | `str` | nej | Typen på entiteten som exploderade, eller tom utan någon. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten som exploderade, om den fortfarande är i världen. Valfritt. |
| `uuid` | `str` | nej | UUID:t för entiteten som exploderade, borta eller inte, när servern vet det. Valfritt. |
| `actor` | `nbt` | nej | Den som utlöste den, som en compound med `uuid` i fyra heltal, när servern vet det. Valfritt. |
| `gone` | `nbt` | nej | Det händelsen nämner som redan är borta, till exempel en snöboll som träffade eller TNT som small. En lista med compounds: handtagen `entity` och `world`, och `body`, dess sparade data med `id` och `UUID`. Valfritt. |

## log_lines

Servern har skrivit något i loggen: egna rader, som vem som kom in, vad som sägs i chatten och varningar, och plugins rader. Kräver behörigheten `server_log`. Händelsen kommer när ett varv i serverns loop är över, med alla rader som skrevs under det, alltså lite efter det de handlar om. Rader som uppstår på grund av den här händelsen, som en som en hanterare skriver, meddelas inte i sin tur. När ingen plugin lyssnar kostar det ingenting.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 331 | 1.193 | global | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `lines` | `list:nbt` | nej | Raderna, den äldsta först. Var och en är en compound med `level`, talet för en `LogLevel`, `text`, `thread`, trådens namn, och `time`, i millisekunder sedan 1970. En rad från en plugin har också `plugin`, pluginens ID, och `name`, det som står inom hakparentes före texten i loggen. En plugin får också sina egna rader. Varje kommando en spelare kör är en rad som `Alex issued server command: /home`, som inte står i själva loggen. En text på mer än 32 000 byte kortas av. |

## redstone_switch

Redstone är på väg att slå av eller på ett block, eller ge det en annan ström. Stoft har `redstone_change` i stället. Händelsen kommer för spakar, knappar, tryckplattor, snubbeltrådskrokar, repeterare, jämförare, observatörer, lampor, facklor, räls, kommandoblock, måltavlor, dagsljussensorer, klockor, dörrar, luckor, grindar, notblock, kopparlampor, hyllor, drakhuvuden, fällkistor, åskledare, läspulpeter och sculksensorer. Den kommer inte för utskjutare, droppare, trattar, kolvar, crafterblock och skivspelare.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 332 | 1.193 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `pos` | `block_pos` | nej | Blocket. |
| `old_power` | `i32` | nej | Strömmen det har nu: 0 eller 15 för ett block som bara är av eller på. |
| `new_power` | `i32` | ja | Strömmen det ska få, från 0 till 15. Tryckplattor, måltavlor, dagsljussensorer och sculksensorer tar det som sätts här. Alla andra block förblir som de är när detta inte längre är strömmen de skulle få. En fällkista ger hur många som har den öppen, vad som än sätts. |

## block_uncover

En spelares borste är på väg att frilägga föremålet i misstänksam sand eller misstänksamt grus, som sedan blir vanlig sand eller vanligt grus. Den kommer inte för ett block utan något i. Avbryts den faller inte föremålet, och det är förlorat.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 333 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Blocket. |
| `state` | `u32` | nej | Det körande blocktillståndets ID som det har nu. |
| `item` | `item` | ja | Det som faller. Med en tom stapel faller inget. |
| `item_data` | `nbt` | ja | Det ett plugin har gett föremålsentiteten som faller. Det slås ihop med föremålet när det spawnar, som `nbt` i `item_drop`, och föremålet får dess `UUID`. Saknas tills ett plugin sätter det. Valfritt. |

## mob_pickup

En mob är på väg att plocka upp en föremålsentitet. Den har fortfarande det den hade, och föremålet ligger där helt. Avbryts det ligger föremålet kvar, och moben försöker igen nästa tick så länge det är inom räckhåll, med den här händelsen varje gång. Den kommer inte medan spelregeln `mob_griefing` är av, eftersom mobbar då inte plockar upp något.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 334 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `mob` | [`handle:entity`](README.md#handles) | nej | Moben. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Föremålsentiteten. |
| `item` | `item` | nej | Dess stapel. |
| `remaining` | `i32` | nej | Hur många av dem som ligger kvar. |
| `takes` | `bool` | ja | Om moben tar det av sig själv. Falskt för något den skulle låta ligga, till exempel ett sämre svärd än sitt eget eller det en panda inte äter. Händelsen kommer varje tick för sådant också, och moben tar föremålet om du sätter det till sant. |

## mob_effect_end

En effekt på en mob eller ett rustningsställ är på väg att försvinna: den har löpt ut, ett kommando tar den, eller den går med döden. Avbryts den stannar effekten. En som har löpt ut har då inga tickar kvar och gör ingenting, och händelsen kommer igen vid nästa tick tills den får försvinna. Vid död kommer händelsen när kroppen tas ur världen, och då gör det ingenting att avbryta. En effekt som döljer en längre av samma typ ger plats åt den utan den här händelsen.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 335 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Moben eller rustningsstället. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nej | Effekten. |
| `duration` | `i32` | nej | Tickarna som är kvar, 0 när den har löpt ut och -1 för oändligt. |
| `amplifier` | `i32` | nej | Förstärkningen, 0 för första nivån. |
| `flags` | `i32` | nej | 1 för omgivningseffekt, 2 för partiklar och 4 för ikonen, ihopräknade. |
| `cause` | `str` | nej | Varför den försvinner: `expired`, `command` eller `death`. |
| `all` | `bool` | nej | Om alla effekter försvinner på en gång, som vid död. |
| `gone` | `nbt` | nej | Vad den var, om en död redan har tagit den ur världen: en lista med en compound, med `entity`, `world` och `body`, dess sparade data. Valfritt. |

## mob_effect_give

Ett kommando är på väg att ge en mob eller ett rustningsställ en effekt. Avbryts den förblir effekterna som de är. Brygder, moln och pilar med brygd har `effect_apply` i stället.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 336 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Moben eller rustningsstället. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nej | Effekten. |
| `duration` | `i32` | nej | Antal tickar, -1 för oändligt. |
| `amplifier` | `i32` | nej | Förstärkningen, 0 för första nivån. |
| `flags` | `i32` | nej | 1 för omgivningseffekt, 2 för partiklar och 4 för ikonen, ihopräknade. |
| `cause` | `str` | nej | Vad som ger den. Än så länge är det alltid `command`. |
| `replaces` | `bool` | nej | Om den ändrar det entiteten har. Falskt när effekten den har av denna typ är starkare eller varar längre. |
| `current_duration` | `i32` | nej | Tickarna som är kvar av effekten entiteten har av denna typ. Valfritt. |
| `current_amplifier` | `i32` | nej | Förstärkningen för effekten entiteten har av denna typ. Valfritt. |
| `current_flags` | `i32` | nej | Flaggorna för effekten entiteten har av denna typ. Valfritt. |
