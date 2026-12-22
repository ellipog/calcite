---
title: Världar och block
description: Hitta världar, läsa och sätta block och blockentiteter, hela chunksektioner, ljud och partiklar.
---

# Världar och block

En plugin namnger en värld med ett `World`-handtag, ett per inläst dimension. Blockanrop tar en värld och en `BlockPos` i den anropande regionen, och block är blocktillstånds-id:n vid körning, som i [Världsgenerering](worldgen.md).

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

Värden slår upp världar, läser block och höjdkartor i regionanrop, och sätter block i andra regionanrop än en leverantörs för [mob-AI](providers.md#mob-ai), [strid](providers.md#combat) eller [blockregler](providers.md#block-rules). En [behörighetskontroll](providers.md#permission-checks) gör ingetdera, och de anropen returnerar `wrong_phase` där.

## Världar {#worlds}

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `world_by_name(name)` | Den inlästa världen för ett dimensions-id, som `minecraft:the_nether`. | `not_found`. `wrong_phase` där värden inte har någon världslista. |
| `world_name(world)` | Världens dimensions-id. Det fungerar också i världsgenereringsanrop. | `stale_handle` för en värld som inte är inläst. |
| `world_top_y(world, x, z, heightmap)` | Y ovanför det högsta blocket i en kolumn enligt en av vanillas höjdkartor, `HEIGHTMAP_WORLD_SURFACE` och så vidare, från samma block som `block_get` läser. | `bad_argument` för `HEIGHTMAP_WORLD_SURFACE_WG` och `HEIGHTMAP_OCEAN_FLOOR_WG`, som bara en chunk under generering behåller. `out_of_region` för en annan värld eller en kolumn utanför den anropande regionen. `not_found` där kolumnens chunk inte är helt inläst. `stale_handle` för en värld som inte är inläst. `wrong_phase` i en behörighetsleverantörs anrop. |
| `world_play_sound(world, sound, at, volume, pitch)` | Spelar en ljudhändelse för spelarna inom räckhåll. Volym och tonhöjd är 1 för normalt. | |
| `world_particles(world, particle, at, spread, count, speed)` | Visar partiklar för spelarna inom räckhåll, som `/particle` gör. | |
| `world_create(name, settings)` | Ställer en Anvil-värld i kö i pluginens namnrymd. Fråga det returnerade handtaget med `world_name`: `pending`, den färdiga världens namn, eller `io_error`. `settings` är ett NBT-compound: strängen `dimension_type`, strängen `generator` (id för brusinställningar), long `seed`, och valfri sträng `storage` (`anvil`). Bara global instans. | `conflict` för ett namn som redan är inläst eller väntar. |
| `world_open_state(world)` | Returnerar `pending`, `ready` eller `failed`. Världen publiceras vid den första tickgränsen efter en lyckad öppning; den syns inte via namn innan dess. Handtaget kan förbli väntande efter nästa tick medan öppningen fortfarande förbereds. | `stale_handle` |
| `world_unload(world, save)` | Ställer urladdning i kö av en värld som pluginen skapat. Skicka `true` för `save`. Fråga med samma anrop efter `pending`. Framgång kräver en beständig tömning. | `conflict` medan världen är upptagen eller bebodd. Ingen spelare flyttas; teleportera ut dem och försök igen. |

Båda anropen kräver featuren och behörigheten `dynamic_worlds`. En obetrodd plugin behöver ett beviljande i `plugins/capabilities.toml`; en betrodd plugin får behörigheten på begäran. Indataloggar spelar in resultaten av öppning och urladdning. Uppspelning använder de resultaten utan att öppna eller tömma världens lager. Med `rescue-journal=true` (standard) journalför servern dynamiska Anvil-världar och återställer deras lager innan pluginer kan öppna dem igen.

`storage_claim(target, format)` registrerar ett namngivet lagringserbjudande vid laddningen med en formatversion som inte är noll. `anvil` och `memory` är reserverade. Förhandlat leverantörsval är fortfarande avstängt; ett anspråk öppnar inget lager.

I ett återanrop från en låst leverantör använder `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove` och `storage_file_sync` det ogenomskinliga handtaget från öppningsbegäran. De är bara tillgängliga på lagringsarbetaren med den instansens aktiva handtag. Namn är relativa till lagerkatalogen och följer reglerna för pluginens filsandlåda.

För att klona en mall, sätt `world-templates` i `calcite.properties` till en katalog (absolut eller relativ till serverns universum). Lägg en offline Anvil-värld i en namngiven underkatalog och skicka det namnet som den valfria NBT-strängen `source` till `world_create`. Namn använder gemena ASCII-bokstäver, siffror, `_` och `-`. Calcite förbereder `region`, `entities`, `poi` och `data` utanför ticken, och publicerar sedan världen vid en tickbarriär. Befintliga mål öppnas igen, skrivs inte över. Mallens `level.dat` och spelarfiler kopieras inte; skapandeinställningarna avgör fortfarande dimensionen och generatorn.

`world_snapshot(world)` sparar och laddar ur en tom värld, och ersätter sedan dess enda ögonblicksbild. `world_rollback(world)` laddar ur världen och återställer ögonblicksbilden. `world_delete(world)` laddar ur den och tar bort instansen och ögonblicksbilden, inte mallen. De här åtgärderna kräver en dynamisk Anvil-värld och `rescue-journal=false`. Bara världar som värden skapade nya eller klonade från en mall kommer i fråga. Fråga med samma anrop efter `pending`. En befintlig katalog utan värdens ägarmarkör returnerar `conflict`. En bebodd eller upptagen värld returnerar också `conflict`; ingen flyttas. När världen har stängts, öppna den igen via namn med `world_create` för att få ett nytt handtag. Uppspelning använder de inspelade resultaten utan att utföra filåtgärderna.

## Verkliga världsgränser {#real-world-borders}

Anropa `world_border(world)` från en global kontext för att läsa den verkliga gränsens mitt, nuvarande diameter och måldiameter, och återstående tickar av övergången. Med `world_write`, anropa `world_set_border_center(world, x, z)` och `world_set_border_size(world, diameter, ticks)`. För en krympning på 30 sekunder till 40 block, skicka `40.0, 600`; skicka noll tickar för att ändra storlek direkt. Inget av anropen kräver `console`. Sättarna validerar och ställer ändringen i kö; den träder i kraft vid tickbarriären efter ett lyckat pluginanrop, och kastas om anropet kraschar. Bara den världen ändras. Till skillnad från den virtuella gränsen gäller den verkliga gränsen för spelet.

Med `world_write` kan en global plugin också ändra den valda världens PvP (`world_set_pvp`), regel för mobspawning (`world_set_spawning`), svårighetsgrad (`world_set_difficulty`), standardklocka (`world_set_time`) och väder (`world_set_weather`). De här ändringarna tillämpas också vid tickbarriären efter ett lyckat anrop.

`terrain_block_get` och `terrain_top_y` kan granska ett mål utanför den anropande regionen. De returnerar `pending` tills målchunken är färdig och läser aldrig in den. Med `world_write` kan `terrain_request` ställa en kortlivad laddningsbiljett i kö utan att flytta en spelare. Fråga igen i en senare tick i stället för att vänta i ett återanrop.

## Block {#blocks}

Skrivningar tar [`BlockUpdate`](api/types.md#blockupdate)-flaggor, som vanillas `setBlock` gör. Det vanliga värdet är `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Skrivningar kräver `world_write`.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `block_get(world, pos)` | Blocktillståndet på en position, från världen som den är medan anropet körs. I `mob_ai`s `sense` är det som den var innan någon entitet rörde sig den här ticken, i `act` som den är när mobbens tur börjar, med det som tidigare turer ändrade, och i ett `combat`-anrop som den är vid träffen. Ovanför och under världen är det `minecraft:void_air`. | `out_of_region` för en annan värld eller en position utanför den anropande regionen. `not_found` där dess chunk inte är helt inläst. `stale_handle` för en värld som inte är inläst. `wrong_phase` i en behörighetsleverantörs anrop. |
| `block_set(world, pos, state, flags)` | Sätter blocktillståndet på en position, som vanillas `setBlock` gör med `flags`, när anropet har lyckats. Se [När block sätts](#when-blocks-are-set). | `bad_argument` för en position ovanför eller under världen, ett tillstånd som inte finns eller en okänd flagga. `out_of_region` för en annan värld eller en position utanför den anropande regionen. `not_found` där dess chunk inte är helt inläst. `budget_exceeded` efter 32 768 block i ett anrop, dess tjänsters inräknade. `stale_handle` för en värld som inte är inläst. `wrong_phase` i ett `mob_ai`-, `combat`- eller `block_rules`-anrop eller en behörighetsleverantörs anrop. |
| `blocks_read(world, box)` | Varje tillstånd i en `BlockBox`, båda hörnen inräknade, som little-endian `u32` i ordningen Y, sedan Z, sedan X, så att X ändras snabbast. Högst 4 096 block, som en kub på 16 gånger 16 gånger 16. Varje block som `block_get` läser det. | `bad_argument` för mer än 4 096 block eller en sida åt fel håll. `out_of_region` för en annan värld eller en låda som når en chunk utanför den anropande regionen. `not_found`, utan att något läses, där en chunk i lådan inte är helt inläst. `stale_handle` för en värld som inte är inläst. `wrong_phase` i en behörighetsleverantörs anrop. |
| `blocks_write(world, box, states, flags)` | Sätter varje tillstånd i en låda, i samma ordning, vart och ett som `block_set` sätter det. Högst 4 096 block. | `bad_argument` för mer än 4 096 block, en sida åt fel håll eller tillstånd som inte är 4 byte per block. Varje nekande som `block_set` skulle ge ett av blocken nekar hela lådan, och inget sätts. |
| `block_entity_nbt_read(world, pos)` | En blockentitets NBT, som `/data get block` visar den. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Slår ihop NBT med en blockentitet, som `/data merge block` gör, och skickar den till klienter. | `out_of_region`, `not_found`. |
| `container_set_loot_table(world, pos, table, seed)` | Sätter den oslagna loot-tabellen och seeden för en inläst blockbehållare i den här regionen, som `/data merge block` gör. Kräver `world_write`. Ställ den i kö efter `block_set` för att utrusta en nyss placerad behållare i samma anrop. Noll använder den vanliga slumpkällan. | `bad_argument` för ett ogiltigt tabell-id eller ett block som inte behåller en loot-tabell. |

## När block sätts {#when-blocks-are-set}

Ett anrops skrivningar sätts inte medan det körs. Värden kontrollerar var och en när anropet gör den och behåller den med anropet. Bara ett anrop som lyckas sätter sina block: ett som returnerar ett fel, kraschar eller får slut på tid sätter inga, medan ett anrop före det i samma steg ändå sätter sina egna.

Blocken sätts när steget som gjorde anropet slutar. Ett steg är ett kommando, ett paket och händelserna det utlöser, ett förslags svar, en spelare som lämnar, eller ett blocks eller en entitets tick. En spelares anslutning är ett eget steg när hen går in i spelet. En tick kör sina spelares återanrop i tre steg, i den här ordningen: färdig I/O, meddelandena som levereras när ticken startar, eventuell anslutning som inte fått återanrop ännu och `tick_start`; den globala ticken med dess globala meddelanden och uppgifter; sedan de andra meddelandena och uppgifterna som förfaller den ticken. Ett senare steg ser blocken som ett tidigare satte, men en uppgift ser inte blocken som satts av en annan uppgift som förfaller i samma steg. Block sätts i den ordning som anropen gjorde dem, efter det som steget ställde i kö före dem. Det som att sätta dem utlöser kommer därefter, omgång för omgång: grannuppdateringar, blockåteranrop och skrivningarna som de gör. En kedja som är mer än 512 omgångar djup stoppas där, och servern loggar hur många block den hoppade över. Att sätta ett block och återanropet det utlöser tar en omgång var, så ett återanrop som sätter ett block som anropar det igen upprepas ungefär 256 gånger.

`tick_end`-hanterarna utgör ett separat steg efter att världarna och anslutningarna har tickat. Deras köade skrivningar tillämpas tillsammans efter att den globala hanteraren är klar.

Så varken anropet eller hanterarna efter det i samma steg läser dess skrivningar: `block_get` direkt efter `block_set` ger det gamla tillståndet. Värden kan inte visa en skrivning innan den har satts, eftersom det som `setBlock` lämnar kan skilja sig från tillståndet som begärdes. Sand som sätts i luften faller, en fackla utan något under sig lossnar, och ett blocks `onPlace` kan ändra det. Att sätta block först efter att anropet lyckats betyder också att ett anrop som misslyckas halvvägs lämnar världen som den var.

## Återställa ändringar {#restoring-changes}

API 1.5 lägger till `world_restore(world, plan)`, som ångrar en grupp relaterade ändringar, som en bruten kista, föremålen den spillde och vad spelare plockade upp av dem. Den ändrar dem bara om blocken, föremålen och platserna fortfarande håller det planen förväntar sig. Annars rapporterar den en konflikt och ändrar ingenting.

Anropet kräver `world_write` och `action_audit`, som operatören beviljar i `plugins/capabilities.toml`, och en `"world_restore_result"`-hanterare, den enda platsen där utfallet kommer. Gör det från ett regionanrop, som ett kommando eller en uppgift. Hanterarna för [åtgärdsposthändelserna](events.md#blocks-items-and-inventories) kan inte göra det, så spara deras poster med `data_write` och bygg planen utifrån dem senare.

Planen är ett NBT-compound:

| Nyckel | Håller |
| --- | --- |
| `key` | En valfri Long, som ges tillbaka i resultatet. |
| `flags` | Valfria `BlockUpdate`-flaggor för blocken, en Int. De måste inkludera `BLOCK_UPDATE_SUPPRESS_DROPS` och `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`, så att en behållare som planen ersätter inte spiller något. Standardvärdet lägger till `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS`. |
| `blocks` | Blocken som ska sättas. Varje post har `pos` (tre heltal), `expect` (tillståndet som måste finnas där, så som en brytposts `after` skriver det), `state` (tillståndet som ska sättas, så som dess `before` skriver det), en valfri `expect_entity` (blockentiteten som måste finnas där, ingen för ingen) och en valfri `entity` (den nya blockentitetens data, i stället för vad den hade, så att en behållare bara håller de `Items` den anger; ett valv behåller sin `server_data` där denna saknar någon). Utan `entity` lämnas blockentiteten så som placeringen av blocket lämnar den. |
| `items` | Släppta föremål att ta tillbaka. Varje post har `uuid` (föremålsentitetens UUID-sträng, så som `spills` och upplockningsposter ger den), `expect` (stacken den måste hålla, inklusive antal) och en valfri `take` (hur många, 1 till stackens antal; standard är alla). |
| `slots` | Spelarplatser att sätta. Varje post har `player` (en UUID-sträng), `slot` (en menyplats från 9 till 45, numrerad som upplockningsposter numrerar dem), en valfri `expect` (stacken som måste finnas där; utelämna den för en tom plats) och en valfri `set` (stacken att lägga där; utelämna den för att tömma platsen). |

En plan namnger högst 4 096 poster, och ingen två gånger. Värden kontrollerar planen när anropet görs:

* `bad_argument` för en tom eller felaktig plan, ett tillstånd som inte går att tolka, en stack som inte är en stack, en `take` utanför intervallet, en plats vars `set` är dess `expect`, eller `flags` utan `BLOCK_UPDATE_SUPPRESS_DROPS` och `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`. Även för en `entity` vars `Items` inte är var sin stack med en egen `Slot` och ett antal på 1 eller mer, eller som skulle fylla sig själv: en med en `LootTable` eller en `ejecting_loot_table`, eller en `container`- eller `container_loot`-komponent, med eller utan `minecraft:`.
* `conflict` för en plan som skulle lämna mer av något föremål än den hittar. För varje sort av föremål (dess id och komponenter) får det som planens `entity`-taggar håller utöver deras `expect_entity`, plus det som dess `set`-stackar håller utöver deras `expect`, inte överstiga det som dess `items` tar tillbaka. En `entity` håller stackarna i sina `Items`, `Book`, `RecordItem` och `item`, och ett valvs i dess `server_data.items_to_eject`; ett block utan sådan räknas som inget, och detsamma gäller en `expect_entity`s `server_data` där `entity` saknar den, eftersom valvet behåller den. Blocken själva räknas inte, inte heller vad de är gjorda av, som en dekorerad krukas `sherds`, eller föremål inuti andra föremål, som innehållet i en shulkerlåda. Ta alltså tillbaka en bruten behållares eget drop liksom dess innehåll. Kontrollen hindrar en ångring från att kopiera föremål; den begränsar inte vad `world_write` kan skapa i övrigt.
* `out_of_region` för ett block utanför den anropande regionen, och `wrong_phase` och `stale_handle` där `block_set` skulle ge dem. Föremål kan vara var som helst i världen, och platser kan tillhöra vilken inloggad spelare som helst. En plugin utan prenumeration på `"world_restore_result"`, eller ett anrop som inte kan göra en, får också `wrong_phase`.
* `budget_exceeded` för en plan med mer än 4 096 poster eller 1 MiB, eller med 256 återställningar som redan väntar.

Planen körs när nästa tick startar, högst 16 per tick i den ordning de skapades, och högst 256 väntar över alla pluginer, inräknat de som ska köras den här ticken och resultat som ännu inte levererats. Då jämför servern varje post med världen:

* Ett block får konflikt om dess chunk inte är helt inläst (`unloaded`), om dess tillstånd eller blockentitet inte är vad planen förväntar sig (`changed`), om det har en `entity` och dess `state` inte har någon blockentitet som kan ta emot den (`no_block_entity`), eller om en annan plugins box nekar det (`guarded`).
* Ett föremål får konflikt om inget släppt föremål med dess UUID finns i den världen (`missing`), eller om dess stack inte är `expect` (`changed`). Ett föremål som slogs ihop med ett annat, gick in i en tratt eller försvann räknas som saknat.
* En plats får konflikt om dess spelare inte är inloggad (`offline`), eller om platsen inte håller `expect` (`changed`).

Om något får konflikt ändrar servern ingenting. Annars tar den föremålen, sätter platserna och sätter sedan blocken i ordning, vart och ett med sin `entity`. Först när alla är satta, och där flaggorna innehåller `BLOCK_UPDATE_NEIGHBORS`, meddelas deras grannar i samma ordning, så att ett blocks försvinnande inte kan bryta ett annat som planen sätter, som en kolvs bas efter dess huvud. Formuppdateringar körs ändå när varje block sätts, så där en plan tar bort ett block och det som står på det ska det som står på det listas först. I båda fallen får var och en av pluginens `"world_restore_result"`-hanterare ett `record` en gång, en tick senare för en hanterare vars plugins budget inte hade någon tid kvar, med:

| Nyckel | Håller |
| --- | --- |
| `schema` | Int 1. |
| `key` | Planens `key`, om den hade någon. |
| `tick`, `time` | Serverns tick och Unix-tiden i millisekunder. |
| `world` | Dimensions-id:t. Utelämnas om världen laddades ur. |
| `outcome` | `"applied"` eller `"conflict"`. |
| `conflicts` | Ett compound per konflikt: `kind` (`"block"`, `"item"`, `"slot"` eller `"world"`), `index` (dess plats i planens lista), `reason` (`"unloaded"`, `"changed"`, `"missing"`, `"offline"` eller `"no_block_entity"`) och, för `changed`, `found`: tillståndet som text, eller blockentiteten, stacken eller platsen som hittades, ett tomt compound för inget. Tom när den tillämpades. |
| `op` | När den tillämpades, det sessionslokala åtgärdsnumret, från samma räknare som posternas `op`. |
| `failed` | När den tillämpades, ett compound per post som inte tog, med `kind`, `index` och `reason` `"failed"`: ett föremål vars antal inte kunde sättas, eller ett block som inte hade sitt `state` när alla var satta, som TNT som tänds när den placeras, eller vars `entity` inte laddades eller tappade en stack den angav, som en i en plats som behållaren inte har. Utelämnas när varje post tog. |
| `trimmed` | Byte 1 när posten skulle passera händelsegränsen på 1 MiB, så att varje konflikts `found` utelämnas. |

```calx
@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields["record"] else fail AbiError { code: -1 }
    let Tag.String(outcome) = record["outcome"] else fail AbiError { code: -1 }
    try ctx.log(LOG_LEVEL_INFO, "restore {outcome}")
}
```

## Skydda, logga och redigera en värld {#protect-log-and-edit}

API 1.8 har egna anrop för att skydda områden, logga ändringar och göra stora redigeringar. `calcite.world_tools` ger dem typer. Begär `action_audit` för att läsa ändringar och `world_write` för resten. De råa anropen är `world_changes_watch`, `world_changes_read`, `world_guards_set`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_copy`.

`set_guards` ersätter boxarna som pluginen skyddar i en värld. Servern tillämpar dem själv, utan att anropa pluginen, på explosioner, eld, vätskor, kolvar, mobbar, växt och de andra orsakerna i [`world_guards_set`](api/world.md#world_guards_set). Använd `deny_from_outside` för att stoppa vatten eller en kolv vid gränsen utan att röra dem på insidan. Där boxar överlappar gäller den med högst prioritet som nämner orsaken. Boxarna överlever en omladdning och ett fel som stänger av pluginen, så sätt dem igen bara när de ändras. De sparas med världen, så de gäller från första ticken efter en omstart, och boxarna för en plugin som inte är där väntar på den.

Samma boxar hindrar spelare från att förstöra, bygga, öppna behållare, använda dörrar, skada djur och resten av handlingarna, `ACT_BREAK` till `ACT_WARP`; `all_player_acts` samlar de vanliga. `members` väljer vilken av listorna som ges till `set_guards` som får göra dem, `exempt` listar spelare som ingen box nekar, `message` visas för den som nekas och `corners` skär boxen till en polygon.

Boxar kan också neka att gå in (`ACT_ENTER`) och ut (`ACT_LEAVE`), att släppa och plocka upp föremål, enderpärlor och körfrukt, och med `all_commanded` det kommandon och andra plugins ändrar. En plugins egna boxar stoppar den aldrig, och ett kommando eller en redigering som görs för en medlem släpps igenom. Ett kommandos teleportering, att ansluta och att återuppstå kan alltid ta in en spelare, och `/summon` och `/kill` nekas inte. Med `mobs` gäller det en box säger om att mobbar uppstår bara de entitetstyperna. Ge en box ett `tag`, så berättar `"player_boxes_changed"` för pluginen när en spelare går in eller ut, hur det än sker. För att själv avgöra en enskild handling avbryter du `"block_break"`, `"block_place"`, `"player_interact_block"`, `"player_interact_entity"` eller [`"player_attack_entity"`](events.md).

`watch_changes` sparar varje senare ändring av ett block i världen, och av platser i behållare och blockentitetsdata om inte `data` är false. Varje ändring anger sin orsak och, när servern vet dem, spelaren eller entiteten, pluginen och blocket den kom från. Världsgenerering loggas inte. Med `items` sparas också vad som händer med varje föremål på marken: släppt, taget, sammanslaget med ett annat eller förlorat, med dess UUID från `ItemIds.of`. Ett som går genom en portal är förlorat i den ena världen och skapat i den andra. Med `entities` sparas ramar, tavlor, rustningsställ, båtar, gruvvagnar och End-kristaller som sätts upp och går förlorade, med de data som sätter tillbaka dem.

Läs sidor med `read_changes` och spara varje sida innan du läser vidare från dess `next`, som låter servern glömma de tidigare. Är `missed` inte 0 läste pluginen för långsamt och så många ändringar är borta.

`Edit` samlar block för `queue`, som fördelar dem över ticks och laddar de chunkar som behövs. Sätt varje block en gång, för delarna av en stor redigering går sida vid sida. `read_edit` ger förloppet och till sist raderna som ångrar den. `queue_rows` använder dem och lämnar block som ändrats sedan dess. En redigering överlever inte att servern stoppas. En annan plugins boxar kan stoppa block i en redigering, och de räknas som konflikter. `set_line` och `fill` tar lika lite plats som ett block för varje rad österut, `set_biome` sätter biom, och `add_entity` och `remove_entity` lägger till och tar bort entiteter; allt detta kommer tillbaka när du ångrar.

`copy_area` kopierar en box på upp till 268 435 456 block, nära eller långt bort, med blockentiteternas data och, om du ber om det, biomen och entiteterna. Läs raderna med `read_edit` när den är klar och klistra in varje sida med `paste`, flyttad så långt du vill, eller gå via `rows_in` för att vrida eller filtrera dem först. En plugins kopior, redigeringar och ångerrader tar högst 64 MiB i en värld. Att fråga boxarna tar långt under en mikrosekund hur många de än är, bevakning lägger lite till varje blockändring, och inget loggas i en värld som ingen plugin bevakar.

```calx
import calcite.{AbiError, BlockPos, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_PVP, Edit, Guard, all_explosions, all_fire, all_fluids, all_player_acts, mask_of, read_changes, set_guards, watch_changes}

@plugin(id: "keeper")
pub struct Keeper {
    keep: Keep
    floor: Floor
    recent: Recent
}

@command("keep")
pub fn keep(ctx: RegionCtx) ! Text {
    match protect(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn protect(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    try watch_changes(ctx, world)
    try set_guards(ctx, world, [Guard {
        min: BlockPos { x: -64, y: -64, z: -64 },
        max: BlockPos { x: 63, y: 319, z: 63 },
        deny: all_player_acts() | all_explosions() | all_fire() | mask_of([ACT_PVP]),
        deny_from_outside: all_fluids(),
        message: "This is spawn",
    }])
}

@command("floor")
pub fn floor(ctx: RegionCtx) ! Text {
    match lay(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:stone"))
    var edit = Edit.new()
    edit.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 63, y: 80, z: 63 }, stone)
    _ = try edit.queue(ctx, world, rate: 2048)
}

@command("recent")
pub fn recent(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let page = try read_changes(ctx, world, most: 256)
    for change in page.changes {
        let cause = page.causes[change.cause].copy()
        try ctx.log(LOG_LEVEL_INFO, "{change.pos.x} {change.pos.y} {change.pos.z}: cause {cause.kind}")
    }
}
```

## Chunkar {#chunks}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | En hel sektions tillstånd och biomer, som en `ChunkSection`. | `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Ersätter en hel sektion, ljussätter den på nytt och skickar den till klienter. Kräver `world_write`. | `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | Chunken på chunkkoordinater, för dess NBT. | `out_of_region`, `not_found`. |
| `chunk_nbt_read(chunk)` | Chunkens NBT som Anvil sparar den, i en kladdbuffert för `scratch_read`. | `out_of_region`, `not_found`. |

`player_play_sound` och `player_particles` skickar bara till den valda spelaren, utan avståndskontroll på serversidan. Båda partikelanropen godtar bara typer utan alternativ.

Anrop för blockentitets- och chunkdata kräver ett vanligt regionanrop och en färdig chunk i den regionen. Skrivningar träder i kraft först efter ett lyckat anrop; läsningar ser bekräftad data. Ett handtag som returneras av `chunk_at` kan behållas mellan anrop; ett handtag som ges av en chunkhändelse är giltigt bara under dess återanrop. Varje läsning kontrollerar att chunken fortfarande är helt inläst i anroparens region. Läs den okomprimerade Anvil-NBT:n med `scratch_read` och släpp den med `scratch_free`.

## Spegla och vrida ett urval {#mirror-and-rotate-a-selection}

Använd `blocks_transform` för att spegla en låda med blocktillstånd och sedan vrida den. Granska den resulterande bufferten innan du skriver den till världen. Hantera blockentitetsdata separat.

Referens: [world](api/world.md), [block](api/block.md).
