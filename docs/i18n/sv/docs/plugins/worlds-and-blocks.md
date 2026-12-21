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

## Chunkar {#chunks}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | En hel sektions tillstånd och biomer, som en `ChunkSection`. | `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Ersätter en hel sektion, ljussätter den på nytt och skickar den till klienter. Kräver `world_write`. | `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | Chunken på chunkkoordinater, för dess NBT. | `out_of_region`, `not_found`. |
| `chunk_nbt_read(chunk)` | Chunkens NBT som Anvil sparar den, i en kladdbuffert för `scratch_read`. | `out_of_region`, `not_found`. |

`player_play_sound` och `player_particles` skickar bara till den valda spelaren, utan avståndskontroll på serversidan. Båda partikelanropen godtar bara typer utan alternativ.

Anrop för blockentitets- och chunkdata kräver ett vanligt regionanrop och en färdig chunk i den regionen. Skrivningar träder i kraft först efter ett lyckat anrop; läsningar ser bekräftad data. Ett handtag som returneras av `chunk_at` kan behållas mellan anrop; ett handtag som ges av en chunkhändelse är giltigt bara under dess återanrop. Varje läsning kontrollerar att chunken fortfarande är helt inläst i anroparens region. Läs den okomprimerade Anvil-NBT:n med `scratch_read` och släpp den med `scratch_free`.

Referens: [world](api/world.md), [block](api/block.md).
