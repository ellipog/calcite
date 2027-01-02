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

En klient pingade serverlistan. Att ändra fälten ändrar svaret.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nej | Anslutningen som pingar. |
| `protocol` | `u32` | ja | Protokollversionen som klienten sa att den talar; att ändra den sätter protokollnumret i statussvaret. |
| `motd` | `text` | ja | Dagens meddelande. |
| `online` | `i32` | ja | Antalet spelare som visas. |
| `max_players` | `i32` | ja | Det maximala antalet som visas. |
| `version_name` | `str` | ja | Versionsnamnet som visas. |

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

## player_kick

En spelare sparkas ut. Att avbryta behåller spelaren.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `reason` | `text` | ja | Orsaken som spelaren ser. |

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

## command_preprocess

Ett kommando ska just köras, från en spelare i spelarens region eller från konsolen vid barriären. Att ändra konsolens `command` kräver `console`, och returnerar `missing_capability` utan den.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som skickade det, utelämnad för konsolen. Valfritt. |
| `command` | `str` | ja | Kommandot, utan det `/` som en spelare skriver. Ett som ändrats till att börja med `/` körs bara om en plugins kommando har det namnet, till exempel `//set`. Annars kastas det. |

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

## block_place

En spelare håller på att placera ett block. Händelsen utlöses innan servern skriver blocket eller använder föremålet, så att avbryta lämnar världen och den hållna stacken oförändrade.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `pos` | `block_pos` | nej | Var det placerades. |
| `state` | `u32` | ja | Dess blocktillstånds-id vid körning. |
| `against` | `block_pos` | nej | Blocket det placerades mot. |

## item_drop

En spelare håller på att släppa ett föremål. Att avbryta behåller det där det var. När en spelare i kreativt läge släpper något skapas ett nytt föremål, så att avbryta det lägger inte till något i spelarens inventarium.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `item` | `item` | ja | Stacken som släpptes. |

## item_pickup

En spelare ska just plocka upp en föremålsentitet.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `entity` | [`handle:entity`](README.md#handles) | nej | Föremålsentiteten. |
| `item` | `item` | nej | Dess stack. |
| `remaining` | `i32` | nej | Hur många föremål som skulle bli kvar på marken med det inventarium som spelaren hade innan hanterarna kördes. Från 1.108. |
| `show_pickup` | `bool` | ja | Om spelare som följer föremålet ska få animationen när hela stapeln plockas upp. Börjar som true. Klienter spelar ljudet när föremålet plockas upp tillsammans med animationen. Från 1.108. |

## item_consumed

En spelare har ätit eller druckit upp ett föremål. Att avbryta behåller föremålet och ger ingen effekt.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `item` | `item` | nej | Stacken. |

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

## container_close

En spelare stängde en behållare.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren. |
| `inventory` | [`handle:inventory`](README.md#handles) | nej | Behållarens inventarium. |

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

## entity_death

En mobb dog.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | nej | `core` |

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

## entity_heal

En spelare eller en mobb ska just läka.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Entiteten. |
| `amount` | `f32` | ja | Hälsopoäng, ändligt och minst 0. |
| `reason` | `str` | nej | Orsaken: `eating`, `peaceful`, `regen`, `magic` eller `wither`. |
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
| `cause` | `str` | nej | Hur den levererades. En av `drink`, `consume`, `splash`, `cloud` eller `arrow`. |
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

## explosion

En explosion ska just bryta block och skada entiteter. Avbryts den stoppas allt, även ljudet. En hanterare kan ta bort block ur `blocks`; de den lägger till ignoreras. Ändras `power` räknas blocken ut på nytt, och `blocks` ignoreras. `world_guards_set` håller explosioner borta från en plats utan ett anrop.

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
| `to` | [`handle:world`](README.md#handles) | nej | Världen den går till. |
| `entry` | `block_pos` | nej | Portalblocket i `from` som startade resan. För en åskådare är det blocket som åskådaren klickade på. Från 1.115. |
| `gateway_exact` | `bool` | nej | Endast för en End-port. Anger om porten använder exakt det länkade blocket. Valfritt. |
| `gateway_link` | `block_pos` | nej | Det sparade utgångsblocket, om det finns. Sökningen kan ge en annan landningsplats. Valfritt. |
| `gateway_destination` | `vec3` | ja | Exakt landningsplats för den här resan i samma värld. Kräver `world_write`. Valfritt. |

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

## chunk_unload

En chunk ska just laddas ur.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | nej | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nej | Världen. |
| `chunk` | [`handle:chunk`](README.md#handles) | nej | Chunken. |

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

En klient loggade in och servern kontrollerade dess bannlysning, vitlistan och om det finns plats för den. Den börjar avbruten, med serverns orsak, där servern avvisar den. Att avbryta avvisar den med orsaken; att häva avbrottet släpper den förbi kontrollen som avvisade den, och serverns andra kontroller gäller fortfarande.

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

En spelare dog, efter att föremål med Curse of Vanishing är borta och innan något släpps. Med `keepInventory` på (eller för en åskådare) är `drops` tom och `xp` 0. Separata loot-tabeller finns inte i `drops`.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | nej | `core` |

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
| `reason` | `str` | nej | `dropped` om kastet lyckades, `denied` om det nekades eller `changed` om villkoren inte längre var uppfyllda. |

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

## entity_leash

En spelare ska just binda en entitet vid något nytt: med ett koppel som används på en varelse eller en båt, genom att binda det de leder vid ett staket eller en annan entitet, eller genom att ta tillbaka det från ett staket. Händelsen utlöses en gång för varje entitet, innan ett koppel förbrukas, en knut dyker upp eller kopplet den redan har lossnar. Om du avbryter förblir den entiteten som den var, och användningen slutar där om ingen finns kvar att binda. Inga fält kan ändras. Ingenting binds om en hanterare tar bort eller flyttar en av dem eller det som skulle hålla dem, ändrar deras utrustning, eller ändrar spelarens föremål i handen, valda plats i snabbfältet, meny, värld, spelläge eller position. Den utlöses inte för en kringresande handlares lamor, för en varelse som blir en annan och behåller sitt koppel, för ett koppel som laddas med sin chunk, eller för kommandon och det plugins gör.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Varelsen eller båten som binds. |
| `holder` | [`handle:entity`](README.md#handles) | nej | Det som skulle hålla den: en spelare, en varelse, en båt eller knuten på ett staket. Saknas om staketet inte har någon knut ännu. Valfritt. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som gör det. |
| `pos` | `block_pos` | nej | Staketet, i entitetens värld. Saknas om den inte binds vid ett staket. Valfritt. |

## entity_unleash

En entitet ska just komma loss från kopplet och bli fri. Händelsen utlöses en gång för varje entitet, innan ett koppel faller och innan en sax slits. Om du avbryter sitter kopplet kvar, utom med orsaken `holder_gone`, där inget finns kvar som kan hålla den och det inte gör något att avbryta. Med `distance` dras den sedan tillbaka, och händelsen utlöses inte igen förrän entiteten har varit inom räckhåll. Med `boarding` utlöses den i varelsens nästa tick, när den redan åker med, och om du avbryter åker den med i kopplet. Om alla koppel sitter kvar slits inte saxen och en utskjutare klickar som när den misslyckas, men en fyrverkeriraket används som vanligt. Inga fält kan ändras. När det är en spelare eller en utskjutare som gör det lossnar ingenting om en hanterare tar bort eller flyttar en av entiteterna, ändrar dess utrustning, eller ändrar spelarens föremål i handen, valda plats i snabbfältet, meny, värld, spelläge eller position. Den utlöses inte för en entitet som binds vid något nytt, för det är `entity_leash`, för en som dör, tas bort, hamnar i en hink eller bikupa, byter värld eller blir en annan, eller för kommandon och det plugins gör.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Varelsen eller båten i kopplet. |
| `holder` | [`handle:entity`](README.md#handles) | nej | Det som håller den: en spelare, en varelse, en båt eller knuten på ett staket. Saknas med orsaken `holder_gone`. Valfritt. |
| `cause` | [`enum:UnleashCause`](types.md#unleashcause) | nej | Orsaken. Senare versioner kan lägga till fler. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som gör det. Saknas om ingen spelare gör det. Valfritt. |
| `pos` | `block_pos` | nej | Utskjutaren som klipper av det, i entitetens värld. Valfritt. |

## entity_equip

En varelse ska just ta på sig ett nytt föremål eller ta det i handen: ett som den plockar upp från marken, ett som en spelare ger den eller ett från en utskjutare. Händelsen utlöses innan något byter ägare. Samma föremål med annat slitage är också ett nytt. Om du avbryter förblir varelsen som den var. Ett föremål på marken ligger kvar, och varelsen låter det vara i 30 sekunder. En spelare behåller föremålet, och en utskjutare klickar som när den misslyckas. Inga fält kan ändras. Samma sak händer om en hanterare tar bort eller flyttar varelsen, ändrar dess utrustning, tar bort föremålet på marken, eller ändrar spelarens föremål i handen, inventarie, valda plats i snabbfältet, meny, värld, spelläge eller position. Den utlöses inte för det en varelse dyker upp eller laddas med, för nytt antal av samma föremål, för det som tas av, eller för det en varelse själv tillverkar, flyttar eller förbrukar. Den utlöses inte heller för det som hamnar i en bybos eller allays inventarie, för spelare, rustningsställ och skyltdockor, eller för kommandon och det plugins gör. Ett block som en spelare ger en svavelkub utlöser `sulfur_cube_swallow` i stället.

| Id | Sedan | Omfång | Kan avbrytas | Funktion |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | ja | `core` |

| Fält | Typ | Ändringsbart | Beskrivning |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nej | Varelsen. |
| `slot` | `str` | nej | Utrustningsplatsen, till exempel mainhand eller chest. |
| `old` | `item` | nej | Det som finns på platsen nu. Saknas om den är tom. Valfritt. |
| `item` | `item` | nej | Det som hamnar på platsen. |
| `source` | [`enum:EquipSource`](types.md#equipsource) | nej | Hur varelsen får det. Senare versioner kan lägga till fler. |
| `player` | [`handle:player`](README.md#handles) | nej | Spelaren som ger det. Saknas om ingen spelare gör det. Valfritt. |
| `pos` | `block_pos` | nej | Utskjutaren, i varelsens värld. Valfritt. |
