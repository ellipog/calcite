---
title: Världar och block
description: Hitta och skapa världar, ändra deras gränser och regler, läsa och sätta block, hela chunksektioner, ljud och partiklar.
---

# Världar och block

En plugin namnger en värld med ett `World`-handtag, ett per inläst dimension. Blockanrop tar en värld och en `BlockPos` i den anropande regionen, och block är blocktillstånds-id:n vid körning, som i [Världsgenerering](worldgen.md). För maskiner vars ändringar beror på varandra inom en tick kan en native plugin ha en [liveinstans](live-instance.md), som ändrar block i vilken värld som helst direkt.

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

Värden slår upp världar, läser block och höjdkartor i regionanrop, och sätter block i andra regionanrop än en leverantörs för [mobb-AI](providers.md#mob-ai), [strid](providers.md#combat) eller [blockregler](providers.md#block-rules). En [behörighetskontroll](providers.md#permission-checks) gör ingetdera, och de anropen returnerar `wrong_phase` där.

## Världar {#worlds}

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `world_by_name(name)` | Den inlästa världen för ett dimensions-id, som `minecraft:the_nether`. | `not_found`. `wrong_phase` där värden inte har någon världslista. |
| `world_name(world)` | Världens dimensions-id. Det fungerar också i världsgenereringsanrop. | `stale_handle` för en värld som inte är inläst. |
| `world_top_y(world, x, z, heightmap)` | Y ovanför det högsta blocket i en kolumn enligt en av vanillas höjdkartor, `HEIGHTMAP_WORLD_SURFACE` och så vidare, från samma block som `block_get` läser. | `bad_argument` för `HEIGHTMAP_WORLD_SURFACE_WG` och `HEIGHTMAP_OCEAN_FLOOR_WG`, som bara en chunk under generering behåller. `out_of_region` för en annan värld eller en kolumn utanför den anropande regionen. `not_found` där kolumnens chunk inte är helt inläst. `stale_handle` för en värld som inte är inläst. `wrong_phase` i en behörighetsleverantörs anrop. |

## Skapa världar {#creating-worlds}

En plugin kan skapa världar medan servern körs, klona dem från en mall, och spara, återställa eller ta bort dem. De här anropen körs i den globala instansen och kräver behörigheten `dynamic_worlds`, som beviljas när manifestet ber om den om inte operatören nekar den. Med `require-trusted-plugins=true` krävs en `grant`, eller att pluginen står i `trusted-plugins` ([behörigheter](capabilities-and-budgets.md#capabilities)).

Varje anrop ställer bara arbetet i kö, och det görs utanför ticken. Behåll `World`-handtaget och fråga igen i en senare tick.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `world_create(name, settings)` | Skapar en värld i pluginens namnrymd, eller öppnar den som redan är sparad under det namnet. Returnerar ett handtag som börjar som väntande. | `denied` för en annan plugins namnrymd. `bad_argument` för ett namn över 255 byte eller ett som inte kan vara en mapp, inställningar som inte är ett NBT-compound, inställningar där en nyckel saknas eller har fel typ, eller `like` tillsammans med `dimension_type`, `generator` eller `seed`. `bad_layout` för inställningar som inte är en enda NBT-tagg. `not_found` för en `like` som inte namnger någon inläst värld. `conflict` för en värld som är inläst eller på väg. `unsupported` för en `source` med en annan `storage`. `wrong_phase` under laddningen, i ett tjänsteanrop eller i en händelsehanterare som körs under ett [liveanrop](live-instance.md). |
| `world_open_state(world)` | `WORLD_OPEN_STATE_PENDING`, `WORLD_OPEN_STATE_READY` eller `WORLD_OPEN_STATE_FAILED`, som det var vid den senaste tickgränsen. Orsaken till ett misslyckande står i serverloggen. En värld som inte är klar går inte att hitta via namn. | `stale_handle` för ett handtag som inte är ett av de här eller en värld som är borta. |
| `world_unload(world, save)` | Sparar och laddar ur en värld som pluginen har skapat. `save` måste vara true. Det misslyckas med `pending` tills det är klart: anropa det igen i senare tickar. | `conflict` medan en spelare är i världen eller den fortfarande läser in eller sparar chunkar. Ingen flyttas, så teleportera ut dem och anropa det igen. `bad_argument` när `save` är false. `denied` för en annan plugins värld. `io_error` när den inte kunde sparas. |
| `world_snapshot(world)` | Sparar och laddar ur världen, och behåller sedan en kopia av den i stället för den förra. | Som `world_unload`, och se nedan. |
| `world_regenerate(world)` | Ersätter ögonblicksbilden innan den tomma världen skapas på nytt med samma inställningar. Kontrollera som vid `world_snapshot`. | Som för `world_snapshot`. En extra räddningsjournal ger `conflict`. Om återställningen misslyckas efter att den nya ögonblicksbilden har sparats finns den kvar. |
| `world_rollback(world)` | Laddar ur världen och lägger tillbaka ögonblicksbilden. | Samma. |
| `world_delete(world)` | Laddar ur världen och tar bort den och dess ögonblicksbild. Mallen finns kvar. | Samma. |
| `world_open(name, settings)` | Öppnar en värld i vilken namnrymd som helst medan anropet väntar, och skapar den om den inte finns. Handtaget fungerar direkt. | `conflict` för en värld som är öppen eller på väg. `bad_argument` som för `world_create`. `io_error` när den inte kunde skapas eller läsas. `wrong_phase` under inläsning, i ett tjänsteanrop och mitt i annat arbete med världarna, som i en händelse om ett block som ändras av sig självt. `unsupported` i ett native plugin, och medan indata spelas in eller spelas upp. |
| `world_close(world, save)` | Stänger en värld som ett plugin har öppnat, medan anropet väntar. Utan `save` kastas det som har ändrats i den sedan den senast sparades. Spelare som samma anrop skickade till en annan värld är ute ur den först. | `conflict` medan en spelare är i världen. `denied` för Övervärlden, och för serverns egen Nether eller End när pluginen saknar `whole_world`. `io_error` när den inte kunde sparas. Annars som `world_open`. |
| `world_remove(name)` | Tar bort mappen för en värld som inte är öppen, medan anropet väntar. | `conflict` för en värld som är öppen eller på väg, eller med en annan värld eller en länk i mappen. `denied` för Övervärlden, och för en mapp som servern inte gjorde när pluginen saknar `whole_world`. `not_found` när den inte finns. `io_error` när disken fallerar. Annars som `world_open`. |
| `world_move_out(name, path)` | Flyttar mappen för en värld som inte är öppen till pluginens datamapp medan anropet väntar, för en plugin som behåller den gamla världen när den gör en ny. | `conflict` när det redan finns något på sökvägen. `not_found` när världen inte finns eller mappen ovanför sökvägen saknas. Annars som `world_remove` och `data_folder_make`. |
| `world_clone(from, to)` | Kopierar en värld till ett nytt namn medan anropet väntar, med dess chunkar, varelser, data och inställningar. `world_open` öppnar kopian. En öppen värld sparas först. | `conflict` när det nya namnet är upptaget. Annars som `world_remove`. |

`settings` är ett NBT-compound:

| Nyckel | Håller |
| --- | --- |
| `dimension_type` | En dimensionstyps id, som `minecraft:overworld` eller [pluginets egen](registries.md#biomes-and-dimension-types). |
| `generator` | Ett id för brusinställningar (som `minecraft:overworld`) eller `minecraft:flat`. |
| `seed` | En long. |
| `like` | Från API 1.11, i stället för de tre ovan. Namnet på en laddad värld. Den nya genereras som den, utan att pluginen får veta fröet. |
| `flat` | Krävs för `minecraft:flat`, till exempel `{biome:"minecraft:desert",layers:[{block:"minecraft:sandstone",height:4}]}` |
| `biome` | Valfri fast biom för brusgenerering, som `minecraft:desert`. |
| `structures` | Valfritt. `0b` stänger av strukturer och `1b` aktiverar dem. |
| `storage` | Valfri. `anvil`, som är standard, eller namnet på en plugins [lagringsanspråk](../../../../../docs/plugins/STORAGE.md) (på engelska). |
| `source` | Valfri, bara med `anvil`. Namnet på en mall att kopiera när världen inte finns ännu. |
| `snapshot` | Kräver API 1.188. Äldre värdar ignorerar fältet. Kopierar en ögonblicksbild till en ny Anvil-värld i samma namnrymd med samma inställningar och utan låsta leverantörer. `snapshot:"vault:arena"` |
| `seamless` | Valfri. Byten 1 låter spelare gå in och ut utan laddningsskärm när båda världarna har samma dimensionstyp: klienten får inte veta att det är en annan värld, utan får bara andra chunkar och entiteter. Den sparas inte med världen, så ange den varje gång. En server som inte känner till den än bortser från den, och spelarna får laddningsskärmen. |

Utelämna `flat`, `biome` och `structures` med `like`. Använd annars samma värden varje gång du öppnar världen.

`world_open` är för kod som behöver världen i samma anrop, som ett plugin konverterat från Java, och håller upp ticken under tiden. Den tar varken `storage` eller `source`, en värld som redan är sparad behåller sina inställningar vad som än anges, och den känner till åtta nycklar till. Inställningarna finns i världens `data/minecraft/world_gen_settings.dat`, så det ett plugin ändrar där medan världen är stängd gäller. Med `minecraft:flat` som `generator` har compounden `flat` samma innehåll som `generator_settings` i `server.properties`, och `minecraft:debug` gör världen med alla blocktillstånd. `biome` är id:t för den enda biomen i en värld med brusinställningar. `stem` är en compound med världens `type` och `generator` så som en dimension i ett datapaket har dem, i stället för `dimension_type`, `generator` och `flat`. `structures` är en byte, 0 för en värld utan strukturer. `temporary` är en byte, 1 för en värld som raderas när den stängs, eller vid nästa start efter en krasch, och som `world_load` och `world_unload` inte säger till om. `made` och `without` är för en värld vars terräng pluginet [gör självt](worldgen.md#in-the-running-plugin). `rules` är en compound med en byte, 1 eller 0, för `pvp`, `spawn_mobs` eller båda, som en ny värld då har för sig själv. En som redan finns eller är kopierad från en äldre behåller det den har. `older` är namnet på en värld som ett plugin gjorde på en Bukkit-server från före 26.1, med mappen bredvid serverns värld. Har `name` ingen mapp än kopierar servern den först, och ändrar den aldrig. Det kräver `whole_world`. En ny värld får sin spawn där vanilla skulle lägga en ny världs, om inte pluginet gör en del av terrängen, och `world_look` har den som `spawn`.

En värld som redan är sparad öppnas bara med den `dimension_type`, `generator`, `seed` och `storage` som den skapades med. Spelare och terräng i en skapad värld fungerar som i vilken annan som helst, och efter en omstart är den borta från listan tills pluginen skapar den igen, med sina sparade chunkar.

`/duel` öppnar en kopia av mallen `duel`, och när den är klar ger pluginen den en liten gräns:

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN, WORLD_OPEN_STATE_FAILED, WORLD_OPEN_STATE_READY, World}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, session}
import calcite.kit.{Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "arenas", name: "Arenas", version: "0.1.0")
pub struct Arenas {
    open_arena: OpenArena
    opening: Opening
    duel: Duel
    watch: Watch
}

@permission("arenas.open", default: Access.Op, level: 2)
pub struct OpenArena {}

// The world on its way, or 0.
@session(per: Owner.Global)
pub struct Opening {
    pub world: u64 = 0
}

@command("duel", requires: "arenas.open")
pub fn duel(ctx: GlobalCtx) -> Text ! Text {
    var settings = LinkedMap<String, Tag>()
    settings.insert(String("dimension_type"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("generator"), Tag.String(String("minecraft:overworld")))
    settings.insert(String("seed"), Tag.Long(0))
    settings.insert(String("source"), Tag.String(String("duel")))
    let world = try ctx.world_create(String("arenas:duel"), to_bytes(Tag.Compound(settings)))
    try (Opening { world: world.raw }).put(ctx)
    return Text.plain("Opening the arena.")
}

@every(ticks: 10)
pub fn watch(ctx: GlobalCtx) ! AbiError {
    let opening = try Opening.of(ctx)
    if opening.world == 0 { return }
    let world = World { raw: opening.world }
    let state = try ctx.world_open_state(world)
    if state == WORLD_OPEN_STATE_READY {
        try ctx.world_set_border_size(world, 60.0, 0)
        try ctx.log(LOG_LEVEL_INFO, String("The arena is ready."))
        try Opening.clear(ctx)
    } else if state == WORLD_OPEN_STATE_FAILED {
        try ctx.log(LOG_LEVEL_WARN, String("The arena didn't open."))
        try Opening.clear(ctx)
    }
}
```

Den begär `commands`, `dynamic_worlds`, `persistence` och `world_write`.

### Mallar {#templates}

För att klona en mall, sätt `world-templates` i `calcite.properties` till en katalog (absolut eller relativ till serverns universum). Lägg en offline Anvil-värld i en namngiven underkatalog och skicka det namnet som den valfria NBT-strängen `source` till `world_create`. Namn använder gemena ASCII-bokstäver, siffror, `_` och `-`. Calcite förbereder `region`, `entities`, `poi` och `data` utanför ticken, och publicerar sedan världen vid en tickbarriär. Befintliga mål öppnas igen, skrivs inte över. Mallens `level.dat` och spelarfiler kopieras inte; skapandeinställningarna avgör fortfarande dimensionen och generatorn.

För att återställa från en säkerhetskopia kan ägaren ha daterade kopior av en dimensions mapp där, till exempel `daily-2026-12-30`. Från API 1.186 ger `world_template_list` deras namn och tidpunkter, och `source_area` i inställningarna kopierar bara regionfilerna runt det område som önskas, så en stor säkerhetskopia öppnas snabbt. Öppna kopian med `like` och `source`, läs området med `copy_area`, klistra in det i den riktiga världen som en redigering som kan ångras och ta bort kopian med `world_delete`. En chunk som säkerhetskopian saknar genereras, så kontrollera att området var utforskat då. Kopiera först in under ett annat namn och byt namn på mappen när den är komplett, för en mapp som fortfarande kopieras listas också. Tidpunkten är när filer senast lades till i eller togs bort från mappen `region`, så en säkerhetskopia som uppdateras på plats behåller den gamla. Finns världen redan ignoreras `source` och `source_area`, så ta bort en gammal kopia först eller öppna den nya under ett annat namn.

### Ögonblicksbilder, återställning och borttagning {#snapshots-rollback-and-deletion}

`world_snapshot`, `world_rollback` och `world_delete` misslyckas med `unsupported` för en värld i en plugins lagring. Världen måste vara en som servern har skapat, ny eller från en mall: en mapp som fanns där innan misslyckas med `conflict`. Detsamma gäller en bebodd eller upptagen värld, eller en där en annan av de här åtgärderna eller en urladdning väntar.

Vart och ett misslyckas med `pending` tills det är klart, så gör samma anrop igen i senare tickar. Efteråt går handtaget inte att använda längre. Öppna världen igen via namn med `world_create` för att få ett nytt.

Vid `io_error` går inget förlorat. En värld som inte kunde sparas är fortfarande öppen. En värld vars filer inte kunde ändras är som den var, men stängd, så öppna den via namn för att fortsätta använda den. Orsaken står i serverloggen. Så länge servern inte kan skriva något den har sparat tidigare, till exempel när disken är full, ger de här anropen `io_error`, tills den kan det. Det gör de också så länge en [lagringsplugin](../../../../../docs/plugins/STORAGE.md) nekar en sparning, tills den tar emot den.

De är säkra att använda med `rescue-journal=true`, som är standard. Innan en värld tas bort eller återställs rensas det journalen har om den, så en senare krasch kan inte få tillbaka världen eller lägga in nyare chunkar i den. En krasch innan världens filer har ändrats lämnar världen som den var när den stängdes. Om servern inte har kunnat ta bort en äldre journalfil misslyckas `world_delete` och `world_rollback` med `conflict` och lämnar världen öppen. Vid nästa fullständiga sparning försöker servern ta bort filen igen.

För att göra det skriver servern om journalen utan den världen, utanför ticken. På maskinen där det mättes tog det upp till en kvarts sekund för en journal på 32 MiB, ungefär en sekund för 256 MiB, storleken då dess filer slås ihop som standard, och två till tre sekunder för 500 MiB, ungefär det mesta den innehåller. När processorn och disken är upptagna kan det ta flera gånger så lång tid. Tills det är klart får ticken vänta om en annan värld laddas ur eller om något av de här anropen görs för den. Om du ska rensa flera världar, vänta tills en är klar innan du börjar med nästa.

En ögonblicksbild sparar även vilka plugins som genererade världen, och efter en återställning fortsätter de med den. Om någon av dem inte längre passar, till exempel för att den saknas eller har en version som inte fortsätter från den gamla, misslyckas `world_rollback` med `conflict` och lämnar världen öppen. Orsaken står i serverloggen. Se [Världsgenerering](worldgen.md#when-it-runs).

En plugins egna [sparade poster](data-and-config.md) tas varken bort eller återställs med världen. Posterna för världen och dess chunkar behålls under världens namn, så en ny värld med samma namn får dem. Ta bort dem du inte vill ha innan du tar bort världen, eller när den nya är öppen.

### Lagring {#storage}

Med `rescue-journal=true` journalför servern dynamiska Anvil-världar, och återställer deras filer efter en krasch innan en plugin kan öppna dem igen. En värld i en plugins lagring behöver journalen och öppnas inte utan den. Indataloggar spelar in vad varje öppning, urladdning och filåtgärd gav, och en uppspelning använder de resultaten utan att röra filerna.

En plugin som lagrar världar själv anropar `storage_claim(target, format)` när den laddas, med ett namn och en formatversion över 0. `anvil` och `memory` är upptagna. En `world_create` vars `storage` är det namnet använder pluginens lagring. Medan servern kör ett av pluginens lagringsanrop ger `storage_current_handle` det öppna lagret, och `storage_file_read`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_size` och `storage_file_sync` fungerar på filer i dess mapp och ingen annanstans. [Leverantörer av världslagring](../../../../../docs/plugins/STORAGE.md) (på engelska) har kontraktet.

## Verkliga världsgränser {#real-world-borders}

De här körs i den globala instansen på vilken inläst värld som helst, och ändrar bara den världen. Ändringarna kräver `world_write`. De kontrolleras direkt, tillämpas vid tickbarriären efter att anropet har lyckats, och kastas om det misslyckas.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `world_border(world)` | Ett `WorldBorderState`: mitten, diametern just nu, `target` som den är på väg mot och `remaining_ticks`. Ändringar som ställts i kö tidigare i anropet är med. | `stale_handle` för en värld som inte är inläst. |
| `world_set_border_center(world, x, z)` | Flyttar mitten. | `bad_argument` bortom 29 999 984 åt något håll. |
| `world_set_border_size(world, diameter, ticks)` | Ändrar gränsens storlek under `ticks`, eller direkt för 0. `40.0, 600` krymper den till 40 block på 30 sekunder. | `bad_argument` för en diameter utanför 1 till 59 999 968 eller ett negativt antal tickar. |

Till skillnad från den [virtuella gränsen](virtual-objects.md#camera-and-border) stoppar och skadar den verkliga spelare.

## Spelfunktioner {#game-features}

`world_game_features(world)` (API 1.135)

Listar spelfunktionerna som är aktiverade i en inläst värld. Använd `calcite.worlds.game_features(ctx, world)` för att se om ett experiment som `minecraft:minecart_improvements` är aktivt. `has_feature` kontrollerar vad värden stöder. Anropet har samma räckvidd och fel som `world_state`.

## Regler, tid och väder {#rules-time-and-weather}

De här läser vilken inläst värld som helst, från en region eller den globala instansen, och kräver ingen kapabilitet. De kom med API 1.23.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `world_state(world)` | En `WorldState`: klockans `time`, dagen den är på (`day`), dagens längd (`day_length`), månfasen (`moon_phase`), svårighetsgraden (`difficulty`) och `WORLD_FLAG_`-bitar för regn, åska, PvP, mobbar som dyker upp och mer. | `stale_handle` för en värld som inte är inläst, `pending` för en som fortfarande öppnas och `io_error` för en som inte kunde öppnas. `bad_handle` för ett handtag som inte är en världs. `wrong_phase` medan pluginen laddas. |
| `world_game_rule(world, rule)` | Regelns värde så som `/gamerule` visar det: `true`, `false` eller ett tal. `pvp`, `spawn_mobs` och `natural_health_regeneration` är världens egna där en plugin har satt dem, eller `/gamerule` har gjort det i en värld som en plugin har skapat. | Detsamma, och `not_found` för en regel som servern inte har. |

Båda visar redan det som samma anrop har ändrat med anropen nedan, utom månen, som följer en ny tid först när den har tillämpats. `WORLD_FLAG_TIME_RUNNING` förblir satt under `/tick freeze`. `calcite.worlds` svarar på de vanliga frågorna utifrån dem:

```calx
import calcite.{AbiError, GlobalCtx, World}
import calcite.worlds.{is_night, rule_on}

fn dark_and_dangerous(ctx: GlobalCtx, world: World) -> bool ! AbiError {
    let state = try ctx.world_state(world)
    return is_night(state) and state.difficulty != 0 and try rule_on(ctx, world, "spawn_mobs")
}
```

[`"world_state_change"` och `"game_rule_change"`](events.md#world) säger till en plugin när något av detta ändras.

Anropen som ändrar dem körs i den globala instansen på vilken inläst värld som helst, kräver `world_write` och tillämpas vid tickbarriären efter att anropet har lyckats:

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `world_set_pvp(world, enabled)` | Om spelare kan skada varandra där. | `stale_handle`. |
| `world_set_game_rule(world, "natural_health_regeneration", value)` | Ändra naturlig läkning. Tomt värde återställer arv. | `not_found`, `bad_argument` |
| `world_set_border_effects(world, distance, ticks, buffer, damage)` | Ange varningsavstånd, varningstid, marginal och skada per block. | `bad_argument` |
| `world_set_spawning(world, enabled)` | Om mobbar spawnar där. | `stale_handle`. |
| `world_set_difficulty(world, difficulty)` | 0 fredlig, 1 lätt, 2 normal eller 3 svår. | `bad_argument` för ett annat tal. |
| `world_set_time(world, ticks)` | Ställer världens standardklocka. Därefter har världen en egen tid, som `/time` kört i den också flyttar. | `bad_argument` för ett negativt antal tickar. `unsupported` för en värld utan klocka. |
| `world_set_weather(world, weather, ticks)` | 0 klart, 1 regn eller 2 åska, så länge. Utlöser `"weather_change"`. | `bad_argument` för ett annat tal eller en längd under 1. `unsupported` för en värld utan väder. |
| `world_set_biome_remap(world, pairs)` | Sedan API 1.178: visar spelare andra biomer utan att ändra sparade chunks. `pairs` är little-endian `u32`-par, ett bioms ID och det som visas i stället, högst 65 536 byte. En ny tabell ersätter världens gamla, även en annan plugins. Kräver `virtual`, inte `world_write`. | `bad_argument` för fel längd, för många byte eller ett ID utanför intervallet. |
| `world_clear_biome_remap(world)` | Sedan API 1.178: visar de riktiga biomerna igen om det var den här pluginen som satte tabellen. Kräver `virtual`, inte `world_write`. | |

### Skada från tomrummet {#void-damage}

Från API 1.148 kan du läsa regeln med `world_void_damage(world)` och ändra den med `world_set_void_damage(world, enabled, amount, offset)`. Bara den globala instansen eller instansen för hela världen med `world_write` får ändra regeln. Ändringen gäller från tickgränsen tills världen läses ur.

Skadegränsen är den lägsta bygghöjden plus `offset`. Ett negativt värde placerar gränsen under bygghöjden. Standardvärdet är `-64`. Levande varelser tar som standard 4 i skada när de befinner sig under gränsen. En träff som ger skada förstör fortfarande ett rustningsställ. Ange ändliga värden och en skada på minst noll. De andra värdena behålls om du stänger av skadan. Regeln ändrar inte när föremål eller projektiler försvinner.

```calx
import calcite.{AbiError, GlobalCtx, World, WorldInfo}
import calcite.worlds.{void_damage_at}

fn suspend_void(ctx: GlobalCtx, world: World) ! AbiError {
    let rule = try ctx.world_void_damage(world)
    try ctx.world_set_void_damage(world, false, rule.amount, rule.offset)
}

fn base_damage(ctx: GlobalCtx, info: WorldInfo, y: f64) -> f32 ! AbiError {
    let rule = try ctx.world_void_damage(World { raw: info.world })
    return void_damage_at(rule, info, y)
}
```

### Klockor och tidslinjer {#clocks-and-timelines}

Använd `calcite.clocks` för att skapa filer till ett datapaket. Spara det första JSON-värdet som `data/market/world_clock/bell.json` och det andra som `data/market/timeline/day.json`. Klockfilen innehåller ett tomt objekt. Servern håller reda på tiden som går. Det sista argumentet till `add_marker` gör att `market:open` visas i kommandoförslagen.

```calx
import calcite.{AbiError}
import calcite.clocks.{Timeline, WorldClock}
import std.json.{Json}

pub fn market_day() -> (Json, Json) ! AbiError {
    let clock = WorldClock { id: "market:bell" }
    var day = Timeline { clock: clock.id.copy(), period_ticks: some(1200) }
    try day.add_marker("market:open", 100, true)
    try day.add_marker("market:close", 900)
    return (try clock.json(), try day.json())
}
```

`WorldClock.live` och `Timeline.live` läser filerna från valda paket. Använd `Timeline.read` för JSON du redan har. Markörernas nycklar måste vara unika för varje klocka. Markörerna måste ligga före periodens slut, medan spårets sista nyckelbild får ligga precis på gränsen. Sätt `period_ticks` till `none` för engångsmarkörer. Skicka antalet tick från klockan som styr tidslinjen till `occurs_at` och `resolve_to`. Använd `WorldState.time` enbart för världens standardklocka. Vid en återkommande markör går `resolve_to` en hel period framåt.

När paketet har lästs in skickar du det andra JSON-värdet från `market_day()` som `file`. `Timeline.sample` läser av `market:bell` i den här världen även om en annan klocka är standard. Vid tick 100 returnerar exemplet 1300, det absoluta tickvärdet för nästa öppning. Pauser och ändrad hastighet påverkar hur lång tid det tar att nå dit.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.clocks.{Timeline}
import std.json.{Json}

pub fn next_market_open(ctx: RegionCtx, world: World, file: Json) -> i64 ! AbiError {
    let day = try Timeline.read(file)
    let bell = try day.sample(ctx, world)
    return try day.resolve_to("market:open", bell.ticks)
}
```

I `RegionCtx`, `ServerCtx`, `GlobalCtx` eller `LiveCtx` returnerar `default_clock(ctx, world)` (ABI `world_clock`) värdet `none` om världen saknar en standardklocka. `WorldClock.state` och `Timeline.sample` ger felet `not_found` om den namngivna klockan saknas. `ClockState` innehåller namnet `name`, hela tick (`ticks`) och andelen av ett tick (`fraction`). `is_default` anger om klockan är standard och `own_clocks` om världen har en egen uppsättning klockor. `rate` är den inställda hastigheten. `shown_rate()` ger noll när `paused` är sant eller `advance_time` är falskt.

Använd `PlayerSky.read(ctx, player)` (ABI `player_sky`) i `RegionCtx` för en spelare i regionen, eller i `ServerCtx` eller `LiveCtx`. Resultatet innehåller spelarens gällande inställningar och de ändringar som den här återanropsfunktionen redan har köat. Bara standardklockan kan låsas vid en tidpunkt eller förskjutas med `mode` och `ticks`. `clock` innehåller de värden servern skulle skicka, eller `none` om standardklockan saknas. Klienten styr visningen. `weather` anger spelarens väderinställning (`-1` följer världen) och `has_weather` visar om världen har stöd för väder.

## Titta på en plats före en teleport {#looking-at-a-place-before-a-teleport}

`block_get` ser bara den anropande regionen. De här ser vilken inläst värld som helst, från en region eller den globala instansen, så en plugin kan hitta en säker plats innan den teleporterar någon:

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `terrain_request(world, x, z)` | Ber servern läsa in chunken med blocket `x`, `z`, när anropet har lyckats. Ingen flyttas. Att be om samma chunk igen kostar ingenting. Kräver `world_write`. | `budget_exceeded` när pluginerna tillsammans håller `plugin-terrain-tickets` chunkar (16 som standard). `wrong_phase` under laddningen eller i ett tjänsteanrop. |
| `terrain_request_batch(world, chunks)` | Begär 1 till 16 chunkar, inklusive upprepningar. Servern godtar hela begäran eller avvisar den. Inläsningen kan generera terräng. | `bad_argument` om antalet eller någon koordinat är ogiltig. `budget_exceeded` om de nya biljetterna eller begäran skulle överskrida gränsen. |
| `terrain_top_y(world, x, z, heightmap)` | Y ovanför det högsta blocket i kolumnen. | `pending` tills chunken är helt inläst. `bad_argument` för de två höjdkartorna som bara en chunk under generering har. |
| `terrain_block_get(world, pos)` | Blocktillståndet där. | `pending` tills chunken är helt inläst. `bad_argument` ovanför eller under världen. |

Be om chunken i en tick och läs i en senare. Vänta aldrig inne i ett anrop. Servern släpper en chunk `plugin-terrain-ready-ticks` tickar efter att den har lästs in (100 som standard). Båda inställningarna finns i `calcite.properties`. X och Z går från -30 000 000 upp till men inte med 30 000 000.

Från och med API 1.154 behöver du ange `world_write` och `events` och först prenumerera på [`"terrain_result"`](events.md#world). Skicka begäran under en tick i ett regionalt, globalt eller serveromfattande anrop. Använd **chunkkoordinater** från och med `-1875000` till och med `1874999` på båda axlarna. I `calcite.terrain` tar `request` en lista med koordinatpar av typen `TerrainChunk`. `request_area` tar med båda hörnen och går igenom varje rad i stigande X-ordning innan Z ökar. Så här begär du nio chunkar runt origo.

```calx
import calcite.{AbiError, RegionCtx, World}
import calcite.terrain.{request_area}

pub fn request_square(ctx: RegionCtx, world: World) -> i64 ! AbiError {
    return try request_area(ctx, world, -1, -1, 1, 1)
}
```

Spara det positiva numret på begäran. Biljetterna delar gräns med `terrain_request`. För en ny biljett kontrollerar servern terrängen upp till 101 gånger. När världen är pausad kan flera kontroller ha samma ticknummer. En ny begäran använder normalt återstående tid. Ange `renew: true` i `request` eller `request_area` för att starta om `plugin-terrain-ready-ticks` för färdiga chunkar. Tidsgränsen för inläsning ändras inte. Över biljettgränsen förnyas inga biljetter. Äldre servrar svarar med `bad_argument` för det här alternativet. Upp till 8 grupper per plugin och 256 på hela servern kan vänta på att resultatet ska levereras. En värld som fortfarande öppnas ger `pending`. Om den inte gick att öppna ger anropet `io_error`. Biljettgränsen gäller hela servern, så en enda plugin kan förbruka den. Begär få chunkar åt gången och försök igen efter `budget_exceeded`. En klar chunk förblir inläst tills resultatet har levererats och normalt 20 tick därefter. Om pluginen laddas om innan dess kommer inget resultat. Begär då chunkarna igen.

Du får `wrong_phase` utan prenumeration, under inläsning och avstängning samt i liveanrop eller anrop till leverantörer, tjänster eller förslagsfunktioner. Om ett kommando rapporterar att det misslyckades kasseras hela begäran, även om du redan har fått ett nummer.

## Block {#blocks}

Skrivningar tar [`BlockUpdate`](api/types.md#blockupdate)-flaggor, som vanillas `setBlock` gör. Det vanliga värdet är `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Skrivningar kräver `world_write`.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `block_get(world, pos)` | Blocktillståndet på en position, från världen som den är medan anropet körs. I `mob_ai`s `sense` är det som den var innan någon entitet rörde sig den här ticken, i `act` som den är när mobbens tur börjar, med det som tidigare turer ändrade, och i ett `combat`-anrop som den är vid träffen. Ovanför och under världen är det `minecraft:void_air`. | `out_of_region` för en annan värld eller en position utanför den anropande regionen. `not_found` där dess chunk inte är helt inläst. `stale_handle` för en värld som inte är inläst. `wrong_phase` i en behörighetsleverantörs anrop. |
| `block_set(world, pos, state, flags)` | Sätter blocktillståndet på en position, som vanillas `setBlock` gör med `flags`, när anropet har lyckats. Se [När block sätts](#when-blocks-are-set). | `bad_argument` för en position ovanför eller under världen, ett tillstånd som inte finns eller en okänd flagga. `out_of_region` för en annan värld eller en position utanför den anropande regionen. `not_found` där dess chunk inte är helt inläst. `budget_exceeded` efter 32 768 block i ett anrop, dess tjänsters inräknade, eller 262 144 i omfånget `server`. `stale_handle` för en värld som inte är inläst. `wrong_phase` i ett `mob_ai`-, `combat`- eller `block_rules`-anrop eller en behörighetsleverantörs anrop. |
| `block_conditions(world, pos)` | Blocktillstånd, biom, temperatur, nederbördsvärde och kvävningsregel på den här positionen. | `bad_argument`, `out_of_region`, `not_found`, `conflict`, `wrong_phase`, `stale_handle`, `unsupported`. |
| `block_decay_leaves(world, pos, state)` | Köar ett naturligt tick för löv med persistent=false och avstånd 7. Samma kontroller, budget och ordning som `block_set`. Ett lyckat anrop köar bara begäran. Ändrade tillstånd, andra block, löv med stöd, permanenta löv och skyddade platser hoppas över. Vanliga tickregler och föremålsdroppar gäller. Begärs det medan chunkarna får sina slumpmässiga tick körs det efter dem. | Samma som `block_set`. |
| `blocks_read(world, box)` | Varje tillstånd i en `BlockBox`, båda hörnen inräknade, som little-endian `u32` i ordningen Y, sedan Z, sedan X, så att X ändras snabbast. Högst 4 096 block, som en kub på 16 gånger 16 gånger 16. Varje block som `block_get` läser det. | `bad_argument` för mer än 4 096 block eller en sida åt fel håll. `out_of_region` för en annan värld eller en låda som når en chunk utanför den anropande regionen. `not_found`, utan att något läses, där en chunk i lådan inte är helt inläst. `stale_handle` för en värld som inte är inläst. `wrong_phase` i en behörighetsleverantörs anrop. |
| `blocks_write(world, box, states, flags)` | Sätter varje tillstånd i en låda, i samma ordning, vart och ett som `block_set` sätter det. Högst 4 096 block. | `bad_argument` för mer än 4 096 block, en sida åt fel håll eller tillstånd som inte är 4 byte per block. Varje nekande som `block_set` skulle ge ett av blocken nekar hela lådan, och inget sätts. |
| `block_entity_nbt_read(world, pos)` | En blockentitets NBT, som `/data get block` visar den. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Slår ihop NBT med en blockentitet, som `/data merge block` gör, och skickar den till klienter. | `out_of_region`. `not_found` där det inte finns någon blockentitet. `bad_layout` för bytes som inte är en NBT-tagg, `bad_argument` för en som inte är ett compound. `denied` utan `console` för blocken som vanilla bara låter operatörer sätta data på: kommandoblock, läspulpeter, skyltar, hängande skyltar, spawners och trial spawners. `budget_exceeded` över 1 MiB. |
| `container_set_loot_table(world, pos, table, seed)` | Sätter den oslagna loot-tabellen och seeden för en inläst blockbehållare i den här regionen, som `/data merge block` gör. Kräver `world_write`. Ställ den i kö efter `block_set` för att utrusta en nyss placerad behållare i samma anrop. Noll använder den vanliga slumpkällan. | `bad_argument` för ett ogiltigt tabell-id eller ett block som inte behåller en loot-tabell. |

### Biom, klimat och kvävning vid ett block {#biome-climate-and-suffocation-at-a-block}

Från och med API 1.144 kan `RegionCtx` och `ServerCtx` läsa [`BlockConditions`](api/types.md#blockconditions) från en helt inläst chunk. `ChunkView.biome` läser vart fjärde block längs varje axel. `block_conditions` läser det biom som fastställts för de exakta koordinaterna, inklusive ändringar från `fillbiome`. Ett regionanrop ser det aktuella blocket tills väntande ändringar träder i kraft.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, RegistryEntry, World}

fn biome_name(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let here = try ctx.block_conditions(world, pos)
    return try ctx.id_name(RegistryEntry { raw: here.biome })
}
```

`temperature` tar hänsyn till havsnivån i den här världen. `downfall` kan vara noll även när läsningen lyckas. Saknade klimatdata ger `not_found`. `suffocating` följer blockets aktuella regel, inklusive hur locket på en shulkerlåda står. Om en entitet tar skada beror också på position och immunitet. Om ett serveranrop får `conflict` efter en skrivning, läs på nytt när ändringen har trätt i kraft.

### Placerade fanor {#placed-banners}

`placed_banner_layers` läser listan med `BannerLayer` i ordning från en fana på marken eller väggen. En fana utan mönster ger en tom lista. `set_placed_banner_layers` kräver `world_write` och ersätter bara mönstren. Skicka in `[]` för att ta bort dem. Namn, grundfärg och riktning bevaras.

Innan SDK:t köar `block_entity_nbt_merge` kontrollerar det hela listan med föremålskodeken om listan har lager. Det gäller även namngivna mönster från datapaket. Inventariet ändras inte. Hela fanan måste fortfarande rymmas inom läsgränsen på 1 MiB. I ett regionanrop läser du fortfarande de gamla lagren tills anropet har slutförts utan fel. En senare ersättning kan skriva över din ändring. En fana som placerats med `block_set` kan målas från och med nästa anrop. Utan en blockentitet där får du `not_found`, och med en av en annan typ `bad_argument`. Om en annan fana tar platsen innan skrivningen körs får den mönstren.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{BannerLayer, BannerPatternRef, placed_banner_layers, set_placed_banner_layers}

pub fn add_border(ctx: RegionCtx, world: World, pos: BlockPos) ! AbiError {
    var layers = try placed_banner_layers(ctx, world, pos)
    layers.push(BannerLayer { pattern: BannerPatternRef.Named("border"), color: "cyan" })
    try set_placed_banner_layers(ctx, world, pos, layers)
}
```

## Blockdata och sidor {#block-data-and-faces}

`BlockFace.relative` räknar steg i blockrutnätet och ger `none` om en koordinat hamnar utanför intervallet. Bara blockets sex sidor har en axel (`axis()`) och ett ID (`id()`). Här fylls ektrappan ovanför ett block med vatten utan att trappan ändrar form eller riktning.

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockPos, RegionCtx, World}
import calcite.block_data.{BlockData}
import calcite.blocks.{BlockFace}

fn waterlog(ctx: RegionCtx, world: World, at: BlockPos) ! AbiError {
    let above = BlockFace.Up.relative(at) else return
    let stairs = try BlockData.at(ctx, world, above)
    let dry = try BlockData.parse(ctx, "oak_stairs[waterlogged=false]")
    if not stairs.matches(dry) { return }
    let wet = try stairs.with_property(ctx, "waterlogged", "true")
    try wet.place(ctx, world, above, BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_NEIGHBORS)
}
```

Med `BlockData.parse` fyller servern i standardvärdena. `matches` kontrollerar bara egenskaperna som står i mönstret. `merge` tillämpar bara dessa egenskaper och kräver ett mönster som lästs in från text för samma blocktyp. `text(true)` utelämnar standardvärden du inte angav. Ett block som lästs från världen, ändrats, slagits ihop eller transformerats är inte längre ett mönster: det matchar bara exakt sitt eget tillstånd, och `merge` nekar det. `transform` använder `blocks_transform` på ett enda tillstånd. Bara `place` ändrar världen och kräver `world_write` precis som `block_set`.

## Beacon {#beacons}

`Beacon.read` tar en ögonblicksbild i den aktuella regionen eller på servern med `whole_world`. Menyn och betalningen förblir orörda. `tier` är pyramidens senast uppmätta nivå, från 0 till 4. En nyinläst beacon börjar på noll. Om strålen blockeras kan den tidigare nivån stå kvar. `primary` och `secondary` innehåller de valda `BeaconPower`-värdena även om pyramiden sedan dess har blivit mindre. En saknad blockentitet ger `not_found` och en annan typ ger `bad_argument`.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.beacons.{Beacon}

pub fn beacon_label(ctx: RegionCtx, world: World, pos: BlockPos) -> String ! AbiError {
    let beacon = try Beacon.read(ctx, world, pos)
    var label = "{beacon.tier}"
    for effect in beacon.pulse_effects() {
        label.push_str(" {effect.power.id()} {effect.amplifier + 1} ({effect.ticks})")
    }
    return label
}
```

`pulse_effects()` visar vilka effekter en puls skulle ge. Funktionen anger varken om strålen har fri väg eller vem som fick en effekt. Nivå noll eller en saknad primäreffekt ger en tom lista. Det andra valet räknas bara på nivå fyra. Om primäreffekten väljs igen höjs `amplifier` från 0 till 1. En annan sekundäreffekt följer efter primäreffekten. Varje effekt varar i `ticks` speltick. `Beacon.decode(bytes)` läser en sparad sammansatt NBT-tagg av typen `minecraft:beacon` på högst 1 MiB. Saknade eller okända krafter ger `none`. Om `Levels` saknas används noll. En ogiltig nivå ger `bad_layout`.

## Sparat maskintillstånd {#saved-machine-state}

`Machine.read` läser en sparad blockentitet i den aktuella regionen eller på servern med `whole_world`. Menyn och förrådet lämnas orörda.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.machines.{FurnaceProgress, Machine}

pub fn furnace_progress(ctx: RegionCtx, world: World, pos: BlockPos) -> FurnaceProgress? ! AbiError {
    let Machine.Furnace(furnace) = try Machine.read(ctx, world, pos) else return none
    return some(furnace.progress)
}
```

- `Furnace` omfattar ugnar, masugnar och rökar. `progress` innehåller återstående brinntid, förfluten tillagningstid och båda totaltiderna i tick. `fuel_speed` gäller det aktuella bränslet. `recipes_used` räknar användningar per recept-ID tills resultatet tas ut. En sparad nolla skiljer sig från en saknad nyckel.
- `HopperState.cooldown` fördröjer överföringar så länge värdet är positivt. En ny tratt kan ha värdet −1. `Crafter` anger återstående animationstick, aktiveringsflaggan och spärrarna för de nio platserna i radordning. Endast värdet 1 aktiverar `triggered`. Upprepade index eller index utanför intervallet i `disabled_slots` saknar effekt. Platser med föremål förblir aktiva.
- `Jukebox` sparar skivans ID och platsen i spellistan (−1 om den saknas). `elapsed` är det sparade antalet tick. Noll anger låtens början. När uppspelningen stoppas kan skivan ligga kvar utan någon tidsräknare. Utan skiva ignoreras `ticks_since_song_started`.
- `Hive` innehåller alla sparade invånare i en bikupa eller ett bisbo, deras entitets-ID:n och tider samt blommans position om den finns. Minimitiden avgör inte ensam när ett bi flyger ut. `flower_pos` tar emot en lista eller en array med tal.

`Machine.decode(bytes)` läser en sparad sammansatt NBT-tagg på upp till 1 MiB. En blockentitet som inte stöds ger `bad_argument`, ogiltiga fält ger `bad_layout` och för stora data ger `budget_exceeded`. Senare versioner kan lägga till fler varianter av `Machine`.

## Hur ett block är {#what-a-block-is-like}

De här säger hur ett blocktillstånd är var det än placeras, för vanillas block och plugins egna. De kom med API 1.39, behöver varken värld eller kapabilitet och fungerar i varje scope när plugins har laddats. Bara ett lagringsanrop, `init` och `shutdown` hos en världsgenereringsleverantör och hanterarna för [åtgärdsposthändelserna](events.md#blocks-items-and-inventories) får `wrong_phase`.

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `block_info(state)` | En [`BlockInfo`](api/types.md#blockinfo): blocket, dess hårdhet och explosionsmotstånd, ljuset det ger och tar, dess vätska och blockentitet, hur det brinner, dess stadiga sidor, vad en kolv gör med det, föremålet som placerar det, hur halt det är, dess färg på en karta, och `BLOCK_FLAG_`-bitar som solitt, ersättningsbart, fallande eller kräver verktyg. | `bad_argument` för ett tal som inte är ett tillstånd. `wrong_phase` under laddningen. |
| `block_shape(state, kind)` | Lådorna i dess kollision, för `BLOCK_SHAPE_KIND_COLLISION`, eller i konturen en spelare pekar på, för `BLOCK_SHAPE_KIND_OUTLINE`. 48 byte var, och inga för en tom form. | Detsamma, och `bad_argument` för en annan sorts form. |
| `block_traits(state)` | Sedan API 1.176: vad ett block ber en kolv om, dess ljud och vilka sidor som håller uppe en lykta eller en räls. | Detsamma som `block_info`, och `wrong_phase` tills datapaketen har lästs. |

`calcite.blocks` läser svaren åt dig. `breakable`, `burns`, `waterlogged`, `pushable`, `has(info, flags)` och `sturdy(info, face)` tar en `BlockInfo`. `collision(ctx, state)` och `outline(ctx, state)` ger en lista med `ShapeBox`, och `top(boxes)` hur högt de når.

Eld och lava är olika frågor. `catches_fire(info)` säger om eld kan sprida sig till ett block, och `burns_away(info)` om den kan förstöra blocket. Med ett vattenfyllt block händer ingetdera. `lit_by_lava(info)` säger om lava i närheten kan sätta eld på det. Lava antänder en kista, som eld inte sprider sig till, men inte en höbal, som brinner.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.blocks.{breakable, collision, top}

fn drills(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    let state = try ctx.block_get(world, pos)
    let info = try ctx.block_info(state)
    return breakable(info) and info.hardness <= 1.5f32
}

// How high someone stands on the block there, none for one they'd fall through.
fn floor_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f64? ! AbiError {
    let high = top(try collision(ctx, try ctx.block_get(world, pos))) else return none
    return some(f64(pos.y) + high)
}
```

`BlockTraits.read(ctx, state)` läser `block_info` och `block_traits` tillsammans. `reaction` är vad blocket ber en kolv om och `info.push` vad en kolv gör med det. En kista ber inte om något särskilt och står ändå kvar, på grund av sin blockentitet. `supports(face, support)` säger om en sida håller uppe en spak, en lykta eller en räls. `sounds` har blockets ljud så som de inlästa datapaketen ger dem.

Formen är blockets egen, utan hänsyn till det som finns runt om. I världen står blommor, bambu, spetsig droppsten och några få till lite vid sidan av mitten, och shulkerlådor, kolvar i rörelse, byggnadsställningar och pudersnö ändrar form efter vad de innehåller eller vem som frågar. Formen på plats beskrivs under [Ett block där det står](#a-block-where-it-stands).

Det första av de här anropen får servern att räkna ut alla tillstånd, en enda gång. Den tiden räknas inte in i en plugins tickbudget.

### Blocknamn {#block-names}

`block_name(ctx, state)` i `calcite.item_names` ger namnet som spelarna känner ett block under, som text som varje klient visar på sitt eget språk. Det kräver API 1.176.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{block_name}
import calcite.kit.{to_bytes}

pub fn show_block(ctx: RegionCtx, player: Player, state: u32) ! AbiError {
    try ctx.player_send(player, to_bytes(try block_name(ctx, state)), true)
}
```

Bygg inte översättningsnyckeln av blockets ID. En fackla, en skylt, ett huvud eller en fana på en vägg har den ståendes namn, och klienter har ingen text alls för en fana på en vägg. [`id_translation_key`](api/id.md#id_translation_key) ger rätt nyckel för ett block, ett föremål eller en entitetstyp.

En plugins block får en nyckel i pluginens namnrymd, `block.smith.deco.lamp` för `smith:deco/lamp`, som ditt resurspaket kan översätta. Utan översättning ser spelarna sökvägen med stor bokstav i varje ord, `Deco Lamp`.

### Intressepunkter {#points-of-interest}

Från API 1.120 ger `point_of_interest(ctx, state)` i `calcite.blocks` en `PointOfInterest` eller `none`. Huvudänden av en röd säng har `kind` lika med `minecraft:home`. Fotänden och en halmsäng saknar intressepunkt. Ett block från en plugin har ingen i dag, vad mallen än har. Senare versioner kan ge det en.

För en klocka är `kind` lika med `minecraft:meeting`, `max_tickets` är 32 och `valid_range` är 6 block. Gränsen är densamma när varelser tar platser. En bikupa har en intressepunkt med gränsen noll. Funktionen omvandlar `not_found` från `block_poi(state)` till `none` och skickar övriga fel vidare. Precis som `block_info` kräver den varken värld eller behörighet.

### Vätskehöjd {#fluid-height}

`FluidState.of(info)` läser ett `BlockInfo` utan att anropa servern. I ett torrt block är `entry` lika med `none` och `amount` lika med 0. Både en källa (`source`) och en fallande vätska har mängden 8. Använd `is_falling()` för att se om vätskan faller.

`own_height()` anger mängden i niondelar av ett block. `height(above)` ger 1 om blocket direkt ovanför innehåller samma vätska, annars vätskans egen höjd i blocket. Källan och vätskans flödande tillstånd delar en post i registret. Vatten i ett vattenfyllt block räknas också som vatten.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, STATUS_BAD_ARGUMENT, World}
import calcite.blocks.{BlockFace, FluidState}

pub fn fluid_height(ctx: RegionCtx, world: World, pos: BlockPos) -> f32 ! AbiError {
    let here = FluidState.of(try ctx.block_info(try ctx.block_get(world, pos)))
    if here.entry == none { return 0.0f32 }
    let up = BlockFace.Up.relative(pos) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let above = FluidState.of(try ctx.block_info(try ctx.block_get(world, up)))
    return here.height(above)
}
```

### Ström i en vätska {#fluid-current}

Sedan API 1.119 ger `block_fluid_current(world, pos, state)` riktningen som en vätska strömmar i på en plats, alltså åt vilket håll den knuffar entiteter. Det är en vektor med längden 1, eller noll för ett torrt block eller stillastående vätska, och den säger inget om hur hårt vätskan knuffar. Använd resultatet från `block_get` för strömmen som är där nu, eller ett annat tillstånd för att pröva det. En kant kan leda strömmen åt sidan och en vägg styra fallande vatten nedåt.

Bara genomförda ändringar hos grannarna räknas. I serveromfånget visar `block_get` ett block som anropet just har satt, men strömmen är fortfarande den från innan.

Funktionen ger `bad_argument` för ogiltigt tillstånd eller ogiltig höjd, `out_of_region` över en regiongräns, `not_found` om en grannchunk inte är inläst eller håller på att laddas ur, och `wrong_phase` i anropet till en leverantör eller i en behörighetskontroll.

### Ett block där det står {#a-block-where-it-stands}

Sedan API 1.176 läser de här anropen ett block på dess position, i en region eller i serveromfånget. De läser aldrig in en chunk och tar aldrig en som saknas för luft. I en behörighetskontroll eller ett `mob_ai`-anrop ger de `wrong_phase`.

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `block_shape_at(world, pos, state, kind)` | Lådorna som `state` skulle ha där, i samma format som `block_shape`. Blommor står vid sidan av mitten, och en shulkerlåda är lika öppen som den som står där. | `bad_argument` för ett tillstånd, en sort eller en höjd som inte finns. `not_found` där chunken inte är helt inläst eller är på väg ut. `out_of_region` utanför den anropande regionen. |
| `block_ray(world, pos, from, to, blocks, fluids)` | Var en linje träffar just det här blocket och dess vätska, det närmaste först, och på vilken sida. Block emellan stoppar den inte. | Detsamma, och `conflict` för ett block som det här serveranropet just har satt. |
| `block_signals(world, pos)` | Redstonesignalerna på dess sex sidor, som [`BlockSignals`](api/types.md#blocksignals). | `not_found` eller `out_of_region` för varje chunk inom 3 block. `conflict` där `block_rules` i en plugin avgör styrkan i närheten. |
| `block_check(world, pos, state)` | [`BlockCheck`](api/types.md#blockcheck)-bitar: om `state` kunde stå kvar där, och om det skulle kväva någon. | `not_found` eller `out_of_region` för varje chunk inom 1 block. |

```calx
import calcite.{AbiError, BlockPos, LIVE_CLIP_OUTLINE, LiveRayHit, RegionCtx, Vec3, World}
import calcite.placed_blocks.{Signals, fit, passable}
import calcite.rays.{Ray}

pub fn has_room(ctx: RegionCtx, world: World, pos: BlockPos, state: u32) -> bool ! AbiError {
    return (try passable(ctx, world, pos)) and (try fit(ctx, world, pos, state)).survives
}

pub fn looked_at(ctx: RegionCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 5.0)
    ray.blocks = LIVE_CLIP_OUTLINE
    return try ray.first_loaded(ctx, world, |_hit| true)
}

pub fn would_light(ctx: RegionCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    return (try Signals.read(ctx, world, pos)).powered()
}
```

`passable` går efter kollisionen och `bounding_box` efter konturen. En öppen grind har en låda men stoppar ingen. `collision_at` och `outline_at` ger alla lådor i världskoordinater.

För varje sida har `Signals` vad blocket där ger det här (`received`), vad det driver det direkt med (`direct`), vad det här ger åt den sidan (`given`) och styrkan hos redstonedammet där (`dust`). `power()` är det starkaste dammet som ger blocket en signal, eller 15 om bara något annat gör det. Block som satts tidigare i samma anrop räknas inte ännu, inte heller för `block_check`.

`Ray.on_block` testar ett block. `Ray.first_loaded` går igenom högst `limit` block, 256 som standard, och misslyckas vid det första det inte kan läsa, så en träff ligger aldrig bakom en lucka. En linje som korsar fler än `limit` block misslyckas med `bad_argument` innan den läser något. Liveinstanser använder `Ray.first_block` och `Signals.live` i stället. I serverkontexten går strålen genom block som det här anropet har tagit bort. Vid ett block som anropet satt till något annat än luft stannar sökningen med `conflict` tills ändringen träder i kraft.

## Läsa skyltar {#reading-signs}

`Sign.read(ctx, world, pos)` läser en inläst skylt eller hängande skylt i den aktuella regionen. På servernivå krävs `whole_world`. `Sign.decode(ctx, bytes)` läser en enda sparad sammansatt tagg på högst 1 MiB i valfri `Ctx`. Ögonblicksbilden innehåller `hanging`, `waxed` och `allow_op_features`. Både framsidan `front` och baksidan `back` har en färg `color`, en glödinställning `glowing`, fyra rader i `messages` och ibland även `filtered_messages`. Varje rad behåller den ursprungliga komponenten `component` och oformaterad text i `plain`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.kit.{Event}
import calcite.signs.{SignView}

pub fn filtered_first_line(ctx: RegionCtx, e: Event) -> String? ! AbiError {
    let side = (try SignView.for_command(ctx, e)) else return none
    return some(side.filtered_lines[0].copy())
}
```

I `player_sign_command` läser `SignView.for_command` den klickade sidan på nytt före varje kommando. Ett tidigare kommando kan ha ändrat skylten. Om det tog bort skylten returnerar anropet `none` och resten av kommandona kan fortfarande köras. Händelsen innehåller inte spelarens filterinställning. De sparade flaggorna ger inga rättigheter. Det krävs fortfarande `console` för att ändra kommandot.

`Sign.filtered_side(front)` ger samma vy från en ögonblicksbild. `filtered_lines` innehåller alltid fyra rader. `has_filtered_copy` är bara sant när den här sidan har en giltig lista i `filtered_messages`. Om listan saknas eller har fel format hämtas alla fyra raderna från `messages` på samma sida.

## Lägereldar {#campfires}

`Campfire.read` läser en vanlig lägereld eller en själslägereld en gång i den aktuella regionen eller på servern med `whole_world`. Föremålskodeken kontrollerar varje stapel. Använd `slots` för att se alla fyra platserna eller `slot(index)` för att kontrollera ett index från 0 till 3. En tom plats har `item == none` men kan ha kvar tickvärden i `elapsed` och `total`. Ändringar i en `ItemEdit` i ögonblicksbilden lämnar blocket orört.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.campfires.{Campfire}

pub fn cooking(ctx: RegionCtx, world: World, pos: BlockPos, index: i32) -> String? ! AbiError {
    let fire = try Campfire.read(ctx, world, pos)
    let part = try fire.slot(index)
    let stack = part.item else return none
    return some("{stack.item_id()} {part.elapsed}/{part.total}")
}
```

`Campfire.decode(ctx, bytes)` tar emot en sparad sammansatt NBT-tagg av typen `minecraft:campfire` på högst 1 MiB. `Items` kan saknas eller innehålla enbart upptagna platser. Varje stapel måste ha ett eget `Slot` av typen byte från 0 till 3. Värden som saknas i `CookingTimes` och `CookingTotalTimes` börjar på noll. Bara de fyra första heltalen i varje array räknas. En annan typ av blockentitet ger `bad_argument`. Felaktigt formaterade platser eller tider ger `bad_layout`. Fel från blocket och föremålen skickas vidare.

## Bryggställ {#brewing-stands}

`BrewingStand.read(ctx, world, pos)` läser av menyns fyra räknare på en gång i den aktuella regionen eller på servern med `whole_world`. Det första paret visar återstående tid och total tid i tick. Det andra visar återstående laddningar och hur många den senaste påfyllningen gav. Det kan fortfarande finnas oanvänt bränsle i bränslefacket.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.brewing_stands.{BrewingStand}
import calcite.kit.{Event}

pub fn brew_status(ctx: RegionCtx, event: Event) -> String ! AbiError {
    let stand = try BrewingStand.from_event(ctx, event)
    return "{stand.ticks_left}/{stand.total_ticks} {stand.fuel}/{stand.total_fuel}"
}
```

Vid `brew_start` har bryggstället redan använt en laddning. Ändringar av den föreslagna tiden får effekt när alla hanterare är klara. Vid `brew` återstår ett tick, före eventuell påfyllning under samma tick och innan ingrediensen förbrukas.

`BrewingStand.decode(bytes)` tar emot en sparad sammansatt tagg för `minecraft:brewing_stand` på högst 1 MiB. Om värden för `ticks_left` (`BrewTime`), `total_ticks` (`total_brew_time`), `fuel` (`Fuel`) och `total_fuel` saknas används 0, 400, 0 respektive 20. Ett nytt ställ sparar 0 för båda totalerna fram till den första brygden och påfyllningen, så kontrollera dem innan du dividerar. Ett värde som inte är ett tal ger `bad_layout`. En annan blockentitet ger `bad_argument`.

## När block sätts {#when-blocks-are-set}

Ett anrops skrivningar sätts inte medan det körs. Värden kontrollerar var och en när anropet gör den och behåller den med anropet. Bara ett anrop som lyckas sätter sina block: ett som returnerar ett fel, kraschar eller får slut på tid sätter inga, medan ett anrop före det i samma steg ändå sätter sina egna.

Blocken sätts när steget som gjorde anropet slutar. Ett steg är ett kommando, ett paket och händelserna det utlöser, ett förslags svar, en spelare som lämnar, eller ett blocks eller en entitets tick. En spelares anslutning är ett eget steg när hen går in i spelet. En tick kör sina spelares återanrop i tre steg, i den här ordningen: färdig I/O, meddelandena som levereras när ticken startar, eventuell anslutning som inte fått återanrop ännu och `tick_start`; den globala ticken med dess globala meddelanden och uppgifter; sedan de andra meddelandena och uppgifterna som förfaller den ticken. Ett senare steg ser blocken som ett tidigare satte, men en uppgift ser inte blocken som satts av en annan uppgift som förfaller i samma steg. Block sätts i den ordning som anropen gjorde dem, efter det som steget ställde i kö före dem. Det som att sätta dem utlöser kommer därefter, omgång för omgång: grannuppdateringar, blockåteranrop och skrivningarna som de gör. En kedja som är mer än 512 omgångar djup stoppas där, och servern loggar hur många block den hoppade över. Att sätta ett block och återanropet det utlöser tar en omgång var, så ett återanrop som sätter ett block som anropar det igen upprepas ungefär 256 gånger.

`tick_end`-hanterarna utgör ett separat steg efter att världarna och anslutningarna har tickat. Deras köade skrivningar tillämpas tillsammans efter att den globala hanteraren är klar.

Det som hanterarna av en händelse om ett block gör med block är på plats innan servern går vidare med händelsen. Det gäller `block_break`, `explosion_blocks`, `sign_change`, `player_interact_block`, `player_hit_block`, `bucket_use` och `block_harvest`. Sätter en hanterare av `block_break` ett annat block där det som bryts står, är det det nya som bryts och släpper föremål. Sätter den luft släpps ingenting.

Så varken anropet eller hanterarna efter det i samma steg läser dess skrivningar: `block_get` direkt efter `block_set` ger det gamla tillståndet. Värden kan inte visa en skrivning innan den har satts, eftersom det som `setBlock` lämnar kan skilja sig från tillståndet som begärdes. Sand som sätts i luften faller, en fackla utan något under sig lossnar, och ett blocks `onPlace` kan ändra det. Att sätta block först efter att anropet lyckats betyder också att ett anrop som misslyckas halvvägs lämnar världen som den var.

## Trial spawners och valv {#trial-spawners-and-vaults}

`TrialSpawner.read` och `Vault.read` läser var sitt inläst block och dess sparade blockentitet i den aktuella regionen eller på servern med `whole_world`. Blocket ger `phase` och `ominous`. Ögonblicksbilderna innehåller bara dessa värden, tider och räckvidder. Spelarlistor och belöningar ingår inte.

`cooldown_ends_at`, `next_mob_spawns_at` och valvets `state_updating_resumes_at` är absoluta speltick. Noll betyder att ingen tid har angetts. Skicka samma värde från `server_tick()` till `ticks_until` för alla tidsgränser. Om tiden har gått ut blir resultatet noll. Tiden i sig säger inte när en varelse dyker upp eller en belöning delas ut.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.trials.{TrialPhase, TrialSpawner, Vault, ticks_until}

pub fn timers(ctx: RegionCtx, world: World, spawner: BlockPos, vault: BlockPos) -> (i64, i64) ! AbiError {
    let trial = try TrialSpawner.read(ctx, world, spawner)
    let lock = try Vault.read(ctx, world, vault)
    let now = try ctx.server_tick()
    let cooldown = if trial.phase == TrialPhase.Cooldown { ticks_until(now, trial.cooldown_ends_at) } else { 0i64 }
    return (cooldown, ticks_until(now, lock.state_updating_resumes_at))
}
```

För spawnern är standardvärdet för `target_cooldown_length` 36 000 tick och för `required_player_range` 14 block (1–128). För valvet är `activation_range` och `deactivation_range` som standard 4 och 4,5 block. Använd `decode(state, bytes)` med motsvarande `BlockData` och hela den sparade taggen från samma tick, upp till 1 MiB. Om typerna inte stämmer överens får du `bad_argument`. Ogiltiga tider eller räckvidder ger `bad_layout`.

### Inställningar för spawners {#spawner-settings}

Använd `calcite.spawners` för att redigera en ögonblicksbild. `SpawnerSettings.read` läser en vanlig spawner. `decode(bytes)` förväntar sig hela den sparade taggen med ID `minecraft:mob_spawner`. En fördröjning på `-1` begär en ny dragning. Med spelarräckvidden `0` aktiveras inte spawnern. Ett negativt värde stänger av avståndskontrollen.

`TrialSettings.read` håller isär `normal` och `ominous`. `TrialConfig.Named` behåller registernyckeln. `TrialConfig.Inline` innehåller regler för spawning och viktade belöningar. `targets(additional_players)` avrundar nedåt efter att spelarna utöver den första har räknats med. Exemplet förbereder en ändring endast när den illavarslande varianten är angiven direkt.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.spawners.{TrialConfig, TrialSettings}

pub fn wave_delay(ctx: RegionCtx, world: World, pos: BlockPos) -> List<u8>? ! AbiError {
    var settings = try TrialSettings.read(ctx, world, pos)
    let TrialConfig.Inline(current) = settings.ominous.copy() else return none
    var wave = current
    wave.ticks_between_spawn = 80
    settings.ominous = TrialConfig.Inline(wave)
    return some(try settings.patch())
}
```

Vid läsning kontrolleras fälttyperna så att du kan rätta ovanliga sparade värden. `patch()` kontrollerar och returnerar bara de fält som skiljer sig från den ursprungliga avläsningen. Utan ändringar får du en tom sammansatt tagg. En ändrad lista ersätter hela listan och behåller extra fält i de poster du tar med dig.

Använd `block_entity_nbt_merge` i samma återanrop på blocket du läste för att köa ändringen. Både `world_write` och `console` krävs. Servern kontrollerar blocket och tillämpar sina egna sparregler. Läs blocket på nytt efter varje sammanfogning innan du redigerar det igen.

På båda typerna av spawners behålls den mobb som redan valts när du ändrar `potentials`. En sammanfogning kan inte radera nycklar. Om du skulle förlora regler, utrustning eller andra data genom att ersätta `next_spawn` på en vanlig spawner ger `patch()` felet `bad_argument`. Ersätt `potentials` och ange `delay = -1` för en ny dragning vid aktivering. `SpawnPotential.of` kontrollerar hur ID:t är skrivet utan att slå upp mobben. För en trial spawner kan du bara läsa nedkylningstiden och spelarräckvidden.

## Återställa ändringar {#restoring-changes}

API 1.5 lägger till `world_restore(world, plan)`, som ångrar en grupp relaterade ändringar, som en bruten kista, föremålen den spillde och vad spelare plockade upp av dem. Den ändrar dem bara om blocken, föremålen och platserna fortfarande håller det planen förväntar sig. Annars rapporterar den en konflikt och ändrar ingenting.

Vid [återställning med tillståndskontroll](inventories.md#inventory-recovery) använder du `Recovery.world` med `Recovery.set_block`, `Recovery.held` med `Recovery.set_held` eller `Recovery.entity` med `Recovery.invert_entity`. Skicka hela ögonblicksbilden. Servern kan avvisa ett mål som inte lästs in eller en osäker omvänd åtgärd. Kontrollera `status` och `durability` på varje blockkvitto. Rader i olika världar bekräftas oberoende av varandra.

Anropet kräver `world_write` och `action_audit`, som operatören måste [bevilja](events.md#events-that-need-another-capability) med `require-trusted-plugins=true`, och en `"world_restore_result"`-hanterare, den enda platsen där utfallet kommer. Gör det från ett regionanrop, som ett kommando eller en uppgift. Hanterarna för [åtgärdsposthändelserna](events.md#blocks-items-and-inventories) kan inte göra det, så spara deras poster med `data_write` och bygg planen utifrån dem senare.

Planen är ett NBT-compound:

| Nyckel | Håller |
| --- | --- |
| `key` | En valfri Long, som ges tillbaka i resultatet. |
| `flags` | Valfria `BlockUpdate`-flaggor för blocken, en Int. De måste inkludera `BLOCK_UPDATE_SUPPRESS_DROPS` och `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`, så att en behållare som planen ersätter inte spiller något. Standardvärdet lägger till `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS`. |
| `blocks` | Blocken som ska sättas. Varje post har `pos` (tre heltal), `expect` (tillståndet som måste finnas där, så som en brytposts `after` skriver det), `state` (tillståndet som ska sättas, så som dess `before` skriver det), en valfri `expect_entity` (blockentiteten som måste finnas där, ingen för ingen) och en valfri `entity` (den nya blockentitetens data, i stället för vad den hade, så att en behållare bara håller de `Items` den anger; ett valv behåller sin `server_data` där denna saknar någon). Utan `entity` lämnas blockentiteten så som placeringen av blocket lämnar den. |
| `items` | Släppta föremål att ta tillbaka. Varje post har `uuid` (föremålsentitetens UUID-sträng, så som `spills` och upplockningsposter ger den), `expect` (stacken den måste hålla, inklusive antal) och en valfri `take` (hur många, 1 till stackens antal; standard är alla). |
| `slots` | Spelarplatser att sätta. Varje post har `player` (en UUID-sträng), `slot` (en menyplats från 9 till 45, numrerad som upplockningsposter numrerar dem), en valfri `expect` (stacken som måste finnas där; utelämna den för en tom plats) och en valfri `set` (stacken att lägga där; utelämna den för att tömma platsen). |

En plan namnger högst 4 096 poster, och ingen två gånger. Värden kontrollerar planen när anropet görs:

- `bad_argument` för en tom eller felaktig plan, ett tillstånd som inte går att tolka, en stack som inte är en stack, en `take` utanför intervallet, en plats vars `set` är dess `expect`, eller `flags` utan `BLOCK_UPDATE_SUPPRESS_DROPS` och `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`. Även för en `entity` vars `Items` inte är var sin stack med en egen `Slot` och ett antal på 1 eller mer, eller som skulle fylla sig själv: en med en `LootTable` eller en `ejecting_loot_table`, eller en `container`- eller `container_loot`-komponent, med eller utan `minecraft:`.
- `conflict` för en plan som skulle lämna mer av något föremål än den hittar. För varje sort av föremål (dess id och komponenter) får det som planens `entity`-taggar håller utöver deras `expect_entity`, plus det som dess `set`-stackar håller utöver deras `expect`, inte överstiga det som dess `items` tar tillbaka. En `entity` håller stackarna i sina `Items`, `Book`, `RecordItem` och `item`, och ett valvs i dess `server_data.items_to_eject`; ett block utan sådan räknas som inget, och detsamma gäller en `expect_entity`s `server_data` där `entity` saknar den, eftersom valvet behåller den. Blocken själva räknas inte, inte heller vad de är gjorda av, som en dekorerad krukas `sherds`, eller föremål inuti andra föremål, som innehållet i en shulkerlåda. Ta alltså tillbaka en bruten behållares eget drop liksom dess innehåll. Kontrollen hindrar en ångring från att kopiera föremål; den begränsar inte vad `world_write` kan skapa i övrigt.
- `out_of_region` för ett block utanför den anropande regionen, och `wrong_phase` och `stale_handle` där `block_set` skulle ge dem. Föremål kan vara var som helst i världen, och platser kan tillhöra vilken inloggad spelare som helst. En plugin utan prenumeration på `"world_restore_result"`, eller ett anrop som inte kan göra en, får också `wrong_phase`.
- `budget_exceeded` för en plan med mer än 4 096 poster eller 1 MiB, eller med 256 återställningar som redan väntar.

Planen körs när nästa tick startar, högst 16 per tick i den ordning de skapades, och högst 256 väntar över alla pluginer, inräknat de som ska köras den här ticken och resultat som ännu inte levererats. Då jämför servern varje post med världen:

- Ett block får konflikt om dess chunk inte är helt inläst (`unloaded`), om dess tillstånd eller blockentitet inte är vad planen förväntar sig (`changed`), om det har en `entity` och dess `state` inte har någon blockentitet som kan ta emot den (`no_block_entity`), eller om en annan plugins box nekar det (`guarded`).
- Ett föremål får konflikt om inget släppt föremål med dess UUID finns i den världen (`missing`), om dess stack inte är `expect` (`changed`), eller om en annan plugins box nekar det (`guarded`). Ett föremål som slogs ihop med ett annat, gick in i en tratt eller försvann räknas som saknat.
- En plats får konflikt om dess spelare inte är inloggad (`offline`), eller om platsen inte håller `expect` (`changed`). Ett dubblerat spelar-UUID ger `ambiguous`.

Om något får konflikt ändrar servern ingenting. Annars tar den föremålen, sätter platserna och sätter sedan blocken i ordning, vart och ett med sin `entity`. Först när alla är satta, och där flaggorna innehåller `BLOCK_UPDATE_NEIGHBORS`, meddelas deras grannar i samma ordning, så att ett blocks försvinnande inte kan bryta ett annat som planen sätter, som en kolvs bas efter dess huvud. Formuppdateringar körs ändå när varje block sätts, så där en plan tar bort ett block och det som står på det ska det som står på det listas först. I båda fallen får var och en av pluginens `"world_restore_result"`-hanterare ett `record` en gång, en tick senare för en hanterare vars plugins budget inte hade någon tid kvar, med:

| Nyckel | Håller |
| --- | --- |
| `schema` | Int 1. |
| `key` | Planens `key`, om den hade någon. |
| `tick`, `time` | Serverns tick och Unix-tiden i millisekunder. |
| `world` | Dimensions-id:t. Utelämnas om världen laddades ur. |
| `outcome` | `"applied"` eller `"conflict"`. |
| `status` | Sedan 1.192 är värdet `applied`, `partial`, `failed` eller `conflict`. Det äldre fältet `outcome` kan fortfarande visa `applied` när rader misslyckas. |
| `entries`, `failed_count`, `complete` | Totalt antal poster och antal misslyckade poster, båda Int. `complete` är Byte 1 bara när allt lyckades. |
| `conflicts` | Ett compound per konflikt: `kind` (`"block"`, `"item"`, `"slot"` eller `"world"`), `index` (dess plats i planens lista), `reason` (`"unloaded"`, `"changed"`, `"missing"`, `"offline"`, `"ambiguous"`, `"no_block_entity"` eller `"guarded"`) och, för `changed`, `found`: tillståndet som text, eller blockentiteten, stacken eller platsen som hittades, ett tomt compound för inget. Tom när den tillämpades. |
| `op` | När den tillämpades, det sessionslokala åtgärdsnumret, från samma räknare som posternas `op`. |
| `failed` | När den tillämpades, ett compound per post som inte tog, med `kind`, `index` och `reason` `"failed"` eller `"not_applied"`: ett föremål vars antal inte kunde sättas, eller ett block som inte hade sitt `state` när alla var satta, som TNT som tänds när den placeras, eller vars `entity` inte laddades eller tappade en stack den angav, som en i en plats som behållaren inte har. Utelämnas när varje post tog. Om det inte går att ta bort föremål får överhoppade rader orsaken `not_applied`. |
| `trimmed` | Byte 1 när posten skulle passera händelsegränsen på 1 MiB, så att varje konflikts `found` utelämnas. |

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "undo", name: "Undo", version: "0.1.0")
pub struct Undo {
    restored: Restored
}

@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields.find("record") else return
    let Tag.String(status) = record.find("status") else return
    let Tag.Byte(complete) = record.find("complete") else return
    let Tag.Int(failures) = record.find("failed_count") else return
    let request: i64? = e.get("request")
    try ctx.log(LOG_LEVEL_INFO, "Restore {request ?? 0} {status}, complete={complete}, failed={failures}")
}
```

## Skydda, logga och redigera en värld {#protect-log-and-edit-a-world}

API 1.11 har egna anrop för att skydda områden, logga ändringar och göra stora redigeringar. `calcite.world_tools` ger dem typer. Begär `action_audit` för att läsa ändringar och `world_write` för resten. De råa anropen är `world_changes_watch`, `world_changes_read`, `world_guards_set`, `world_guards_read`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_feature_preview`, `world_copy`.

`set_guards` ersätter boxarna som pluginen skyddar i en värld. Servern tillämpar dem själv, utan att anropa pluginen, på explosioner, eld, vätskor, kolvar, mobbar, växt och de andra orsakerna i [`world_guards_set`](api/world.md#world_guards_set). Använd `deny_from_outside` för att stoppa vatten eller en kolv vid gränsen utan att röra dem på insidan. Där boxar överlappar gäller den med högst prioritet som nämner orsaken. Boxarna överlever en omladdning och ett fel som stänger av pluginen, så sätt dem igen bara när de ändras. De sparas med världen, så de gäller från första ticken efter en omstart, och boxarna för en plugin som inte är där väntar på den. Om filen de ligger i, `data/calcite/guards.dat` i dimensionens mapp, skadas skyddar de inget förrän pluginen sätter dem igen. Då anger serverns logg världen, och filen finns kvar som `guards.dat_old`.

Samma boxar hindrar spelare från att förstöra, bygga, öppna behållare, använda dörrar, skada djur och resten av handlingarna, `ACT_BREAK` till `ACT_WARP`; `all_player_acts` samlar de vanliga. `members` väljer vilken av listorna som ges till `set_guards` som får göra dem, `exempt` listar spelare som ingen box nekar, `message`, högst 65 535 byte, visas för den som nekas och `corners` skär boxen till en polygon.

Boxar kan också neka att gå in (`ACT_ENTER`) och ut (`ACT_LEAVE`), att släppa och plocka upp föremål, enderpärlor och körfrukt, och med `all_commanded` det kommandon och andra plugins ändrar. En plugins egna boxar stoppar den aldrig, och ett kommando eller en redigering som görs för en medlem släpps igenom. Det omfattar entiteterna de lägger till, ändrar eller tar bort, som `/summon` och `/kill` gör. `ACT_ARRIVE` nekar att komma dit med ett kommandos teleportering, genom att ansluta eller genom att återuppstå, och den som skulle ansluta eller återuppstå där hamnar vid världens startpunkt. `ACT_HEAL` och `ACT_HUNGER` stoppar naturlig läkning och hunger, även för medlemmar. Med `mobs` gäller det en box säger om att mobbar uppstår bara de entitetstyperna. Ge en box ett `tag`, så berättar `"player_boxes_changed"` för pluginen när en spelare går in eller ut, hur det än sker. För att själv avgöra en enskild handling avbryter du `"block_break"`, `"block_place"`, `"player_interact_block"`, `"player_interact_entity"` eller [`"player_attack_entity"`](events.md).

Från API 1.40 kan en box gälla bara vissa saker. `types` nämner block, entitetstyper och föremål, eller taggar med dem efter ett `#`, också pluginens egna, och allt som boxen säger gäller då dem, eller med `all_but` allt annat. Boxar med lägre prioritet avgör resten. Så en tomt som nekar byggande kan ändå låta vem som helst sätta upp facklor, med en andra box över den, som `Guard.about` gör av den första. Det som en mobb eller en explosion gör handlar om entiteten bakom det. Det som världen gör handlar om blocket som växer, sprider sig, förmultnar eller smälter, eller det som dess plats blir till. Det som en spelare bygger med, sätter ner eller ändrar handlar om föremålet och om blocket eller entiteten, och det räcker att ett av dem finns i `types`. Där föremålet inte har någon del i det, som när någon ställer en repeterare, vrider det som är i en ram eller sätter sig på en kudde, handlar det bara om blocket eller entiteten, och det gäller också att bryta, slå, öppna och använda. En tom lista gäller inget. `all_typed` har orsakerna som en sådan box får nämna, och `set_guards` misslyckas med `bad_argument` för andra. Ett namn som servern inte har gäller inget, och en tagg följer `/reload`.

Använd `types` för att skydda en plugins egna mobbar mot angrepp från spelare. Precis som i 1.0 skyddar boxar utan `types` fortfarande objekt med `pickable` mot direkta slag och projektiler med `ACT_BREAK` och `ACT_PLACED_HURT`. Taggar och namn som `:bat` ger bara träff i `types`. Den gamla listan `mobs` använder fortfarande bara ID:n för entitetstyper när mobbar uppstår. Bara listor som `types` använder räknas mot gränsen på 65 536 namn per anrop, och varje delad lista räknas en gång.

Några av flaggorna som en regionplugin brukar ha, som boxar:

| Flagga | Orsak | `types` |
| --- | --- | --- |
| `enderman-grief` | `CAUSE_MOB` | `minecraft:enderman` |
| `snowman-trails` | `CAUSE_MOB` | `minecraft:snow_golem` |
| `snow-fall` | `CAUSE_FREEZE` | `minecraft:snow`, `minecraft:powder_snow_cauldron` |
| `ice-form` | `CAUSE_FREEZE` | `minecraft:ice` |
| `leaf-decay` | `CAUSE_DECAY` | `#minecraft:leaves` |
| `crop-growth` | `CAUSE_GROWTH` | `#minecraft:crops` |
| `sleep` | `ACT_USE` | `#minecraft:beds` |
| `lighter` | `ACT_BUILD` | `minecraft:flint_and_steel`, `minecraft:fire_charge` |
| `item-frame-rotation` | `ACT_BUILD` | `minecraft:item_frame`, `minecraft:glow_item_frame` |
| `enderpearl` | `ACT_WARP` | `minecraft:ender_pearl` |
| `chorus-fruit-teleport` | `ACT_WARP` | `minecraft:chorus_fruit` |

En box tillfrågas om blocket som en spelare bryter eller sätter ner, med dess andra halva, och inte om det som följer med det. En som bevarar skyltar, facklor eller räls låter någon gräva ut blocket de sitter på, så att de faller av, och en som bevarar kort gräs, snö eller vatten låter någon bygga in i dem. Nämn det som de står på också, eller avbryt `"block_break"` och `"block_place"`. Det frågas inte på nytt om det som en annan plugin gör ett block till i `"block_place"`. Att tända på en creeper är `ACT_USE_ENTITY`, om creepern, så `lighter` stoppar det inte. Golemar och withrar är undantaget: om en box nekar ändringen av ett block i mönstret, eller kistan som en koppargolem lämnar, byggs ingenting och alla block står kvar.

Att sätta ett föremål i en ram och att vrida det där är samma handling, och det är också att rida en mobb och att mata den. En box som hindrar `#minecraft:logs` från att växa lämnar ett träd utan stam, så nämn trädplantan för att stoppa hela trädet. Sängar och återuppståndelseankare exploderar utan någon entitet bakom sig, så bara en box med `all_but` eller utan `types` stoppar dem.

`joined` gör boxar med samma nummer till en enda plats för `deny_from_outside`: vatten, lava och kolvar går från den ena till den andra, men fortfarande inte in från något annat håll. Det är för tomter som består av flera boxar. En annan plugins boxar med det numret är skilda från dina.

`message` är ren text. För färger, översättningar eller text när muspekaren hålls över ger du `text` en komponent i stället, som `try Text.parse("<red>This plot is taken").component(ctx)`. En `translate` med en `fallback` visar varje spelare det egna språket när ett resurspaket har det. Den skickas igen för varje klick som nekas, så håll den kort. `set_guards` misslyckas med `bad_argument` för en `text` på över 64 KiB.

`read_guards` ger tillbaka den här pluginens boxar så som `set_guards` tar dem, med högst prioritet först. Det är för att kontrollera vad en värld fortfarande har efter en omstart, eller för en plugin som inte sparar något själv. Den ger det som gäller nu, alltså inte det som samma anrop just har satt, och den läser alla boxar varje gång, så anropa den inte varje tick.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{read_guards, set_guards}

@plugin(id: "signs", name: "Signs", version: "0.1.0", api: "1.40")
pub struct Signs {
    sign: Sign
}

@command("sign")
pub fn sign(ctx: RegionCtx) -> Text ! Text {
    let count = match repaint(ctx) { ok(n) => n, err(e) => fail Text.plain("failed {e.code}") }
    return Text.plain("{count} boxes")
}

// Puts one message on every box this plugin has in the world.
fn repaint(ctx: RegionCtx) -> usize ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    var mine = try read_guards(ctx, world)
    let text = try Text.parse("<red>This plot is taken").component(ctx)
    for i in 0..mine.guards.len() { mine.guards[i].text = text.copy() }
    try set_guards(ctx, world, mine.guards, mine.members, mine.exempt)
    return mine.guards.len()
}
```

Boxar skiljer inte mellan olika sorters skada. Det gör [`"entity_damage"`](events.md), så avbryt den händelsen i stället. Det här exemplet lägger ut en tomt med två boxar och två undantag:

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_BUILD, ACT_USE, CAUSE_MOB, Guard, all_fluids, all_player_acts, mask_of, set_guards}

@plugin(id: "plots", name: "Plots", version: "0.1.0", api: "1.40")
pub struct Plots {
    plot: Plot
}

@command("plot")
pub fn plot(ctx: RegionCtx) ! Text {
    match lay_out(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay_out(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let house = Guard {
        min: BlockPos { x: 0, y: -64, z: 0 },
        max: BlockPos { x: 31, y: 319, z: 31 },
        deny: all_player_acts(),
        deny_from_outside: all_fluids(),
        message: "This plot is taken",
        joined: 1,
    }
    // Water may run from the house into the garden, but not in from the street.
    var garden = house.copy()
    garden.min.x = 32
    garden.max.x = 47
    // Anyone may put down torches and beds in the house, and sleep there.
    var guests = house.about(["minecraft:torch", "#minecraft:beds"], allow: mask_of([ACT_BUILD, ACT_USE]))
    guests.priority = 1
    // Endermen leave the garden alone. A snow golem still leaves its trail.
    let endermen = garden.about(["minecraft:enderman"], deny: mask_of([CAUSE_MOB]))
    try set_guards(ctx, world, [house, garden, guests, endermen])
}
```

`watch_changes` sparar varje senare ändring av ett block i världen, och av platser i behållare och blockentitetsdata om inte `data` är false. Varje ändring anger sin orsak och, när servern vet dem, spelaren eller entiteten, pluginen och blocket den kom från. Ett kommandos ändring anger spelaren som körde det. Världsgenerering loggas inte. Med `items` sparas också vad som händer med varje föremål på marken: släppt, taget, sammanslaget med ett annat eller förlorat, med dess UUID från `ItemIds.of`. Det en spelare kastar har spelaren som orsak, och det har också det som faller från ett block de bryter eller en mobb de dödar i närstrid. Bara ett föremål som kastats har en `thrower` i sin `ItemIds`: spelaren eller mobben som kastade det. Är orsaken en annan spelare än `thrower` var det en mobb som kastade det på grund av spelaren, som en allay eller en koppargolem kan göra. Ett som går genom en portal är förlorat i den ena världen och skapat i den andra, båda med `CAUSE_PORTAL`, och behåller sin `thrower`. Tas det dit av ett kommando eller en plugin är det orsaken. Med `entities` sparas ramar, tavlor, rustningsställ, båtar, gruvvagnar och End-kristaller som sätts upp och går förlorade, med de data som sätter tillbaka dem.

Med `held`, från API 1.42, sparas också varje plats som ändras i en ram, ett rustningsställ, en båt med kista, en gruvvagn med kista eller tratt och en spelares enderkista. `HeldChange.of` läser en sådan ändring: entitetens UUID eller enderkistans ägare, platsen, stapeln före och efter och hur mycket en rams föremål är vridet. Den slår också på `entities`, eftersom en som sätts upp eller går förlorad med föremål i ger en enda ändring, med allt den innehåller i sina data. En chunk som laddas in eller ut ändrar inget. När en stapel går mellan en entitet och ett block eller ett föremål på marken kan entitetens ändring komma efter den andra. En enderkistas ändring är där ägaren är, i världen som ägaren är i. Åsnor och andra djur med kistor, och det som mobbar har på sig, sparas inte. En äldre server nekar `held` med `bad_argument`.

För att lägga tillbaka en sådan stapel tittar du först om platsen fortfarande har det som ändringen lämnade i den, eftersom inget av de här anropen gör det.

- En ram: `entity_nbt_merge` med `Item` och `ItemRotation`. Ett `Item` som är `minecraft:air` tömmer den.
- En båt med kista eller en gruvvagn: `entity_nbt_merge` med `Items`, som ersätter hela listan. Ta listan från `entity_nbt_read` och ändra platsen i den.
- En som är borta: `Edit.add_entity` med de data som finns i dess `CHANGE_ENTITY_GONE`, som har allt den innehöll.
- En enderkista, medan ägaren är online: `item replace entity <name> enderchest.<slot> with <item>`, kört med `command_run_console`.

Läs sidor med `read_changes` och spara varje sida innan du läser vidare från dess `next`, som låter servern glömma de tidigare. Är `missed` inte 0 läste pluginen för långsamt och så många ändringar är borta. `MISSED_UNKNOWN` är inget antal, utan står för ett nummer från en tidigare logg.

Varje värld har sin egen ändringslogg med egna nummer, och den sparas inte på disk. En ny börjar när servern startar, även vid en hot restart, när världen laddas in igen och när en plugin börjar bevaka en värld som ingen bevakade. Ett `next` från en tidigare logg ger en sida från den äldsta ändringen som finns kvar, med `missed` satt till `MISSED_UNKNOWN`, även om pluginen hade läst allt. En omladdning av en plugin börjar inte en ny logg. `"server_stopping"` kan fortfarande läsa loggen, så läs den till slutet där, och även i `"tick_end"` om inget får gå förlorat vid en krasch. `on_unload` kan det inte. Spara med varje sida om dess `waiting` var 0. Efter en omstart visar det om pluginen låg efter. Det som ändrades efter den sista läsningen, medan spelarna lämnade servern och den stoppades, finns inte kvar för någon plugin.

`Edit` samlar block för `queue`, som fördelar dem över ticks och laddar de chunkar som behövs. Sätt varje block en gång, för delarna av en stor redigering går sida vid sida. `read_edit` ger förloppet och till sist raderna som ångrar den. `queue_rows` använder dem och lämnar block som ändrats sedan dess. Om en redigering satte några block två gånger och ångringen tar mer än en sida, köar du varje sida när redigeringen för den förra är klar, annars blir några av de blocken kvar som de är. En redigering överlever inte att servern stoppas. Block som skyddas av en annan plugins box räknas som konflikter. Från API 1.31 räknar `refused` dessa konflikter bara med `stream: true` och är annars noll. `set_line` och `fill` tar lika lite plats som ett block för varje rad österut, `set_biome` sätter biom, och `add_entity` och `remove_entity` lägger till och tar bort entiteter; allt detta kommer tillbaka när du ångrar. En cell med flera biom får bara tillbaka biomet i det lägsta hörnet. En redigering som sparar ångerrader lämnar blocket kvar och räknar ett fel i `failed` om den inte kan skriva blockentitetens NBT. Bara med `stream: true` hoppar den också över ett block eller en entitet och räknar ett fel om ångerraden och sidhuvudet på 64 byte tillsammans skulle överskrida 1 MiB. Det som går sönder bredvid en redigering finns inte i dess ångring, som en fackla på en vägg som den tog bort eller den andra halvan av en dörr. Skicka med `flags: BLOCK_UPDATE_CLIENTS | BLOCK_UPDATE_KNOWN_SHAPE` så blir de kvar som de är.

`copy_area` kopierar en box på upp till 268 435 456 block, nära eller långt bort, med blockentiteternas data och, om du ber om det, biomen och entiteterna. Läs raderna med `read_edit` när den är klar och klistra in varje sida med `paste`, flyttad så långt du vill, eller gå via `rows_in` för att vrida eller filtrera dem först. Medan en redigering eller kopiering pågår i en värld faller inte tavlor och ramar där ned om väggen saknas, så de kan klistras in före den. En plugins kopior, redigeringar och ångerrader tar högst 64 MiB i en värld, och en som inte hittar mer plats stannar där med `EDIT_STOPPED`, eller väntar med `stream: true` på att dess rader läses. Med `stream: true` stannar kopieringen före en rad som tillsammans med sidhuvudet på 64 byte skulle överskrida 1 MiB. Att fråga boxarna tar långt under en mikrosekund hur många de än är, bevakning lägger lite till varje blockändring, och inget loggas i en värld som ingen plugin bevakar.

Från API 1.186 provar `preview_feature` en feature som `minecraft:oak` på en plats utan att ändra världen, även features från datapaket och pluginer. Följ den med `read_edit`, vars rader är blocken den skulle sätta, och placera dem med `queue_rows`, eller med `paste` för att flytta eller vrida dem. De respekterar andra pluginers boxar och kan ångras som vilken redigering som helst, och samma seed ger samma rader så länge världen där är oförändrad. `failed` räknar entiteterna som featuren skulle lägga till. De är inte med i raderna, och det är inte heller blocktick och grannuppdateringar. En förhandsvisning som slutar med `EDIT_STOPPED` har -1 i `failed` när featuren inte finns och -2 när den misslyckades halvvägs. Med 0 eller mer räckte inte platsen, och raderna är ofullständiga. En plugin kan ha 64 förhandsvisningar som väntar i en värld.

Behåll en rad från `rows_in` med `edit.row(row)` eller hoppa över den. Hoppa över `ROW_ADD_ENTITY` för att utelämna en kopierad entitet. På en rad med minst fem block behåller `edit.row(try row.block_span(3, 2))` det fjärde och femte blocket, räknat österut före rotationen. Ersätt det fjärde med `edit.row(try row.block_span(3, 1, some(stone)))`. Ett enskilt block har förskjutningen 0. Resultatet behåller `expect` och tar bara bort blockentitetens data om tillståndet ändras. För att vända en kista och behålla innehållet lägger du tillbaka datan med `data: row.data.copy()`.

`tree_rows(bytes, origin)` i `calcite.world_tools` läser ett befintligt resultat från `live_tree` i ordning, inklusive luft. Ange plantans position som `origin` för världskoordinater eller utelämna den för relativa positioner. Ett anrop till `live_tree` flyttar fram världens slumptalsgenerator. Att läsa raderna påverkar den inte. Raderna innehåller bara blocktillstånd, så ett bibo blir tomt.

För att återställa ett område som det genererades öppnar du en tillfällig värld med `world_like`, som sätter `like` i inställningarna ovan, och använder `copy_area` på den med samma box. Klistra in raderna i den riktiga världen utan att flytta dem och ta bort den tillfälliga världen med `world_delete`. Det kräver behörigheten `dynamic_worlds`.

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

Den här säger vem som tog vad ur båtar med kista, gruvvagnar, ramar, ställ och enderkistor:

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{HeldChange, read_changes, watch_changes}

@plugin(id: "carts")
pub struct Carts {
    watch: Watch
    held: Held
}

@command("cartwatch")
pub fn watch(ctx: RegionCtx) ! Text {
    match start(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn start(ctx: RegionCtx) ! AbiError {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), held: true)
}

@command("carts")
pub fn held(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let page = try read_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")), most: 100)
    for change in page.changes {
        let was = HeldChange.of(change) else continue
        if was.before.is_empty() { continue }
        let who = page.causes[change.cause].actor else continue
        try ctx.log(LOG_LEVEL_INFO, "{who.most} {who.least} changed slot {was.slot} of a {was.entity}")
    }
}
```

### Lägg tillbaka föremål i en behållare {#put-items-back-into-a-container}

`Edit.set_slot`, från API 1.33, sätter en plats i en behållare, nära eller långt bort, och låter resten vara. Ge den det som ska finnas på platsen vid det laget som `expect`, eller `none` för vad som helst, så blir en plats som någon har använt sedan dess kvar som den är och räknas som en konflikt. `undo_slot` gör detta för en ändring som `read_changes` gav: den lägger tillbaka det som fanns på platsen, eller texten på en skylt och skivan i en jukebox, om det som ersatte det fortfarande är där.

- En stapel är NBT utan plats, som en loggad ändring har den, och tom för inget.
- Platserna är blockentitetens egna, så varje halva av en dubbelkista har 0 till 26.
- Servern läser och skriver allt som en behållare innehåller, även för en enda plats. Därför räknas varje rad mot `rate` som ett block för varje plats, och ett till för var åttonde byte av behållarens data. Det gör också att ta bort eller sätta ett helt block med data, eller en entitet. En kista full av fyllda shulkerlådor kan räknas som över 10 000 block.
- Själva blocket blir kvar som det är, utom en mejslad bokhylla, en jukebox och en läspulpet, som visar i sitt tillstånd om något finns i dem.
- En behållare vars loot inte har slumpats fram än nekar allt som konflikter. Ett föremål som servern inte kan läsa, en plats som behållaren inte har eller en loot-tabell räknas i `failed`, och det som fanns där blir kvar. Så en kista vars loot har slumpats fram kan tömmas igen, men inte återgå till hur den var före det.
- En öppen meny visar den nya stapeln i samma tick. En spelare som tog stapeln först behåller den, och redigeringen hittar då en konflikt, så inget dubbleras.
- Ångringen av en sådan redigering läses och köas som vilken annan som helst.

Om du vill granska ändringarna innan du ångrar dem anropar du `row.slots()` för varje rad från `rows_in`. Varje `SlotEdit` anger platsen, stapeln som ska läggas tillbaka och det förväntade innehållet. Plats `-1` innehåller blockentitetens övriga data. En tom `stack` tömmer platsen. För `expect` tillåter `none` vilket innehåll som helst, medan `some([])` kräver en tom plats. Andra typer av rader ger en tom lista.

Behåll varje ångerrad intakt, inklusive den valfria kontrollen av blockentiteten. `rows_in` skiljer kontrollen från `EditRow.data`. Skicka raden till `Edit.row` för att behålla båda delarna.

`/guard_chests` börjar logga, och `/give_back` ångrar det som flyttats sedan dess. En plats som ändrades flera gånger sätts en gång, eftersom delarna av en stor redigering går sida vid sida:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{CHANGE_DATA, CHANGE_SLOT, Change, Edit, read_changes, watch_changes}

@plugin(id: "give_back", name: "Give back", version: "0.1.0")
pub struct GiveBack {
    use_it: UseIt
    guard_chests: GuardChests
    give_back: GiveBackCommand
}

@permission("give_back.use", default: Access.Op, level: 2)
pub struct UseIt {}

@command("guard_chests", requires: "give_back.use")
pub fn guard_chests(ctx: GlobalCtx) -> Text ! Text {
    try watch_changes(ctx, try ctx.world_by_name(String("minecraft:overworld")))
    return Text.plain("Logging.")
}

@command("give_back", requires: "give_back.use")
pub fn give_back_command(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    // What each slot held before the first of its changes and after the last.
    var slots = LinkedMap<String, Change>()
    var from = 0i64
    loop {
        // Reading on lets the server forget the page before.
        let page = try read_changes(ctx, world, from: from)
        if page.changes.is_empty() { break }
        for change in page.changes {
            // Not what this command put back earlier, or it would take that out again.
            if page.causes[change.cause].plugin == "give_back" { continue }
            if change.kind != CHANGE_SLOT and change.kind != CHANGE_DATA { continue }
            let key = "{change.pos.x} {change.pos.y} {change.pos.z} {change.slot}"
            var whole = change.copy()
            if let first = slots.find(key) { whole.before = first.before.copy() }
            slots.insert(key, whole)
        }
        from = page.next
    }
    var edit = Edit.new()
    for (_, change) in slots { _ = try edit.undo_slot(change) }
    if edit.len() > 0 { _ = try edit.queue(ctx, world) }
    return Text.plain("Putting back {edit.len()} changes.")
}
```

Den begär `action_audit`, `commands`, `permissions` och `world_write`.

### Klistra in en kopia speglad eller vriden {#paste-a-copy-mirrored-or-turned}

Ge `paste` en `turn`, från API 1.34, så placerar servern raderna: speglade, sedan vridna runt blocket `about` och därefter flyttade med `by`. Pluginen skickar varje sida vidare så som den läste den, vad den än innehåller.

- `mirror` och `rotation` är samma som i [`blocks_transform`](#mirror-and-rotate-a-selection), även `BLOCK_MIRROR_UPSIDE_DOWN`, och block vrids som de gör där. Kistor behåller sina föremål och skyltar sin text.
- Ramar och tavlor vrids med sin vägg, och andra entiteter med det som rider på dem. Upp och ner förblir de senare upprätta, lika högt upp i sitt block som förut.
- Hänvisningar till andra platser i data, som `hive_pos` för ett bi eller `exit_portal` för en Endport, behåller sina ursprungliga koordinater.
- `Turn {}` flyttar bara raderna. Det är snabbare än `paste` utan den, som går igenom varje rad i pluginen.
- `Turn.place` säger vart ett block hamnar, för att hitta hörnen på området som en inklistring kommer att täcka.
- Biom kommer i celler på 4 block åt varje håll. De passar ihop där hörnet på en vriden cell hamnar på hörnet av en annan, och går annars till cellen som det hamnar i.
- `Edit.turn` gör detsamma för raderna som du lägger till i en `Edit` efter den. Ett tillstånd som de förväntar sig jämförs så som du gav det, inte vridet.
- En redigering som skulle sätta ett block ovanför eller under världen nekas i sin helhet, med `bad_argument`.

`/copy_house` kopierar ett område, och `/paste_house` sätter ner det vridet ett kvarts varv med hörnet där du säger:

```calx
import calcite.{BLOCK_ROTATION_CLOCKWISE_90, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, permission, plugin, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Turn, copy_area, paste, read_edit}

@plugin(id: "house", name: "House", version: "0.1.0")
pub struct House {
    use_it: UseHouse
    copied: Copied
    copy_house: CopyHouse
    paste_house: PasteHouse
}

@permission("house.use", default: Access.Op, level: 2)
pub struct UseHouse {}

@session(per: Owner.Global)
pub struct Copied {
    pub number: i64 = 0
}

@command("copy_house", requires: "house.use")
pub fn copy_house(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = try copy_area(ctx, world, BlockPos { x: 0, y: 64, z: 0 }, BlockPos { x: 15, y: 79, z: 15 }, entities: true)
    try (Copied { number: number }).put(ctx)
    return Text.plain("Copying.")
}

@command("paste_house", requires: "house.use")
pub fn paste_house(ctx: GlobalCtx, x: i32, y: i32, z: i32) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let number = (try Copied.of(ctx)).number
    if (try read_edit(ctx, world, number)).phase != EDIT_DONE { return Text.plain("Copy it first, and wait until that's done.") }
    let turn = Turn { rotation: BLOCK_ROTATION_CLOCKWISE_90, about: BlockPos { x: 0, y: 64, z: 0 } }
    // The corner of the house then is where its south-west one goes.
    let corner = turn.place(BlockPos { x: 0, y: 64, z: 15 })
    var next = 0i64
    loop {
        let page = try read_edit(ctx, world, number, next, 65536)
        if page.undo.is_empty() { break }
        _ = try paste(ctx, world, page.undo, BlockPos { x: x - corner.x, y: y - corner.y, z: z - corner.z }, turn: some(turn))
        next = page.next
    }
    return Text.plain("Pasting.")
}
```

Den begär `commands`, `permissions`, `persistence` och `world_write`.

### Ersätt och blanda block i ett stort område {#replace-and-mix-blocks-in-a-large-area}

`Edit.fill_box`, från API 1.32, är en enda rad i en redigering oavsett storlek, så pluginen gör samma arbete för tio block som för tio miljoner. `states` nämner blocken som den får ersätta och `mix` dem som den sätter där, och servern väljer för varje block.

- `states` tar intervall av tillstånds-ID:n. `states_of` ger ett blocks, hur det än är vridet. Med `except: true` är det alla tillstånd utom de.
- Block som mängden utelämnar blir kvar och är inte konflikter. Alla redigeringar i en värld ändrar tillsammans högst 65 536 block per tick, och åtta block som en redigering lämnar som de var räknas som ett av dem, även mot dess `rate`. En låda på 100 gånger 100 gånger 100 block tar minst 16 tickar om allt ändras, och 2 om inget gör det.
- `mix` tar tillstånd med hur mycket vart och ett väger. Samma blandning och seed ger en plats samma block varje gång, så ett område kan göras i delar, eller på nytt.
- Det som `states` och `mix` ger gäller bara i den `Edit` som de anropades på, för block, linjer och lådor som läggs till efter det. En redigering har högst 64 av varje.
- En låda har högst 268 435 456 block i en rad, och `fill_box` delar upp en större.
- Att ångra en blandning tar ungefär 24 byte per block, så en på mer än 2,8 miljoner block når de 64 MiB. Köa den med `stream: true` och läs dess rader medan den körs, som visas nedan, eller med `undo: false`.

`/weather_walls` gör stenen i ett område till en blandning som ser gammal ut, och lämnar allt annat:

```calx
import calcite.{BlockPos, GlobalCtx}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{Edit, states_of}

@plugin(id: "weathering", name: "Weathering", version: "0.1.0")
pub struct Weathering {
    use_it: UseWeathering
    weather: WeatherWalls
}

@permission("weathering.use", default: Access.Op, level: 2)
pub struct UseWeathering {}

@command("weather_walls", requires: "weathering.use")
pub fn weather_walls(ctx: GlobalCtx) -> Text ! Text {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let whole = try ctx.block_state_resolve(String("minecraft:stone_bricks"))
    let cracked = try ctx.block_state_resolve(String("minecraft:cracked_stone_bricks"))
    let mossy = try ctx.block_state_resolve(String("minecraft:mossy_stone_bricks"))
    var edit = Edit.new()
    let stone = try edit.states([try states_of(ctx, String("minecraft:stone")), try states_of(ctx, String("minecraft:stone_bricks"))])
    let old = try edit.mix([(whole, 6), (cracked, 3), (mossy, 1)], seed: 42)
    edit.fill_box(BlockPos { x: 0, y: 60, z: 0 }, BlockPos { x: 199, y: 99, z: 199 }, old, expect: some(stone))
    _ = try edit.queue(ctx, world, rate: 16384)
    return Text.plain("Weathering {edit.len()} blocks.")
}
```

Den begär `commands`, `permissions` och `world_write`.

### Behåll en redigerings ångring genom en krasch {#keep-an-edits-undo-through-a-crash}

Rader som läses när en redigering är klar går förlorade om servern stannar eller kraschar före det, medan blocken som den hade ändrat blir kvar. Köa redigeringen med `stream: true`, från API 1.31, så ger `read_edit` raderna medan den körs. Läs dem varje tick och spara varje sida med `save_rows` i samma anrop. Block ändras innan `@every` och `tick_start` körs, och rescue-journalen sparar en ticks block och poster tillsammans, så en server som dödats kommer tillbaka med båda eller ingetdera. Ett vanligt stopp sparar också båda.

- Strömmade rader kommer i den ordning som blocken ändrades. Ångra med den sista sidan först, varje sida vänd med `last_first` och köad när redigeringen före den är klar.
- Att läsa vidare från `next` talar om för servern att du har raderna före den, som den då glömmer. Det frigör deras del av de 64 MiB, så en redigerings ångring kan vara hur stor som helst. Raderna som den köades med räknas fortfarande tills de är gjorda. En läsning från före dem som den fortfarande har ger inga rader, och `next` är då den första som den har.
- Rader som en plugin inte har sparat går förlorade om servern kraschar. Det gör också de från den sista ticken om dess anrop i den misslyckades, eller hoppades över eller stoppades för att [tiden tog slut](capabilities-and-budgets.md). Före ett stopp kan `"server_stopping"` läsa och spara de sista.
- Om pluginen ligger efter och de 64 MiB är fulla väntar redigeringen på att den läser vidare, och stannar efter 1 200 tickar utan plats. Den stannar direkt om pluginen inte har några strömmade rader kvar att läsa, och när pluginen stängs av. Medan en strömmad redigering eller kopia från en plugin pågår i en värld väntar de som den köade senare så fort de lämnar mindre än 32 MiB ledigt, så att den kan läsa dem en efter en.
- Att läsa och spara en sida tar av din plugins tid, 10 ms per tick om inte serverns ägare ger den mer. En plugin som överskrider den fem gånger på en minut stängs av, och dess strömmade redigeringar stannar där de är. Block som skiljer sig från dem bredvid tar var sin rad, så håll en sådan redigering på en `rate` på 8192 eller mindre.
- En strömmad redigering väntar medan servern är pausad utan någon online, eftersom ingen plugin körs då.
- Ordningen på de två sparningarna håller med rescue-journalen, som är på som standard. Med `rescue-journal=false` kan en krasch lämna block utan deras rader.
- Alla poster i en värld är en enda fil, som skrivs på nytt varje gång en av dem ändras. För mer än några få MiB med rader skriver du varje sida till en [fil](async-io.md) också, en i taget, och använder `forget_rows` när `@io` säger att den är skriven, aldrig före.

En redigerings nummer gäller bara tills servern stannar. Spara det i en `@session`-post, och det som behövs för att ångra den i sparade poster.

`/pave` lägger ett golv och sparar det som fanns där, och `/unpave` lägger tillbaka det, också efter en krasch mitt i `/pave`:

```calx
import calcite.{AbiError, BlockPos, GlobalCtx}
import calcite.attrs.{Access, Owner, command, every, permission, plugin, save, session}
import calcite.kit.{Text}
import calcite.world_tools.{EDIT_DONE, Edit, forget_rows, last_first, queue_rows, read_edit, save_rows, saved_rows}

@plugin(id: "paver", name: "Paver", version: "0.1.0")
pub struct Paver {
    use_paver: UsePaver
    kept: Kept
    work: Work
    pave: Pave
    unpave: Unpave
    go_on: GoOn
}

@permission("paver.use", default: Access.Op, level: 2)
pub struct UsePaver {}

// How many pages undo the floor.
@save(per: Owner.Global)
pub struct Kept {
    pub pages: i32 = 0
}

// The edit that's running, and the next of its rows to keep.
@session(per: Owner.Global)
pub struct Work {
    pub edit: i64 = 0
    pub next: i64 = 0
    pub undoing: bool = false
}

@command("pave", requires: "paver.use")
pub fn pave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).undoing or (try Work.of(ctx)).edit != 0 or (try Kept.of(ctx)).pages > 0 { fail Text.plain("Use /unpave first.") }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:smooth_stone"))
    var floor = Edit.new()
    floor.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 255, y: 80, z: 255 }, stone)
    let numbers = try floor.queue(ctx, world, rate: 2048, stream: true)
    try (Work { edit: numbers[0] }).put(ctx)
    return Text.plain("Paving.")
}

@command("unpave", requires: "paver.use")
pub fn unpave(ctx: GlobalCtx) -> Text ! Text {
    if (try Work.of(ctx)).edit != 0 { fail Text.plain("Wait until it's done.") }
    try (Work { undoing: true }).put(ctx)
    return Text.plain("Putting it back.")
}

@every(ticks: 1)
pub fn go_on(ctx: GlobalCtx) ! AbiError {
    var work = try Work.of(ctx)
    var kept = try Kept.of(ctx)
    if work.edit == 0 and not work.undoing { return }
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    if work.undoing {
        if work.edit != 0 and (try read_edit(ctx, world, work.edit)).phase < EDIT_DONE { return }
        if work.edit != 0 {
            kept.pages -= 1
            try forget_rows(ctx, world, "floor {kept.pages}")
            try kept.put(ctx)
        }
        work.edit = 0
        if kept.pages == 0 {
            work.undoing = false
        } else {
            let rows = try saved_rows(ctx, world, "floor {kept.pages - 1}")
            work.edit = try queue_rows(ctx, world, try last_first(rows))
        }
    } else {
        let page = try read_edit(ctx, world, work.edit, work.next, 65536)
        if not page.undo.is_empty() {
            try save_rows(ctx, world, "floor {kept.pages}", page.undo)
            kept.pages += 1
            try kept.put(ctx)
            work.next = page.next
        } else if page.phase >= EDIT_DONE {
            work.edit = 0
        }
    }
    try work.put(ctx)
}
```

Den begär `commands`, `permissions`, `persistence` och `world_write`.

## Chunkar {#chunks}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | En hel sektions tillstånd och biomer, som en `ChunkSection`. | `bad_argument` för en chunkkoordinat utanför -134217728 till 134217727 eller en sektion ovanför eller under världen. `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Ersätter en hel sektion, ljussätter den på nytt och skickar den till klienter. Kräver `world_write`. | `bad_argument` för en chunkkoordinat utanför -134217728 till 134217727, en sektion ovanför eller under världen eller ett nummer på ett blocktillstånd eller en biom som inte finns. `bad_layout` om `states` eller `biomes` har fel längd eller `reserved` inte är 0. `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | Chunken på chunkkoordinater, för dess NBT, dess [poster](data-and-config.md#owners-and-lifetimes) och dess uppgifter. | `bad_argument` för en chunkkoordinat utanför -134217728 till 134217727. `out_of_region`, `not_found`. `budget_exceeded` när servern har slut på chunkhandtag. |
| `chunk_nbt_read(chunk)` | Chunkens NBT som Anvil sparar den, i en kladdbuffert för `scratch_read`. | `out_of_region`, `not_found`. `stale_handle` för ett chunkhandtag som inte gäller längre. `budget_exceeded` med för många kladdbuffertar. |
| `chunk_structure_starts(chunk)` | Indexerade strukturer som börjar i den här chunken. | `out_of_region`, `not_found`, `stale_handle`, `budget_exceeded` över 65536 byte. |

Importera `ChunkStarts` från `calcite.structure_starts`. Skicka handtaget från `chunk_at` eller den aktuella händelsen `"chunk_load"` till `ChunkStarts.read(try ctx.chunk_structure_starts(chunk))`. Ögonblicksbilden innehåller chunkens koordinater `chunk_x` och `chunk_z` samt `starts` i sparad ordning. Varje start har ett id i `structure`, antalet referenser i `references`, gränserna inräknade i `bounds` och fältet `pieces` av typen `List<StartPiece>`. Varje del har ett fält `kind` som är tomt om typen saknas och ett fält `bounds` av typen `BlockBox` där gränserna ingår. Anropet hoppar över starter utan lådor, läser inte in några chunkar och följer inga referenser. Delarna kan sträcka sig in i andra chunkar. Indexet i sig visar inte vilka block som placerades.

När du skriver en `ChunkSection` får varje block sitt eget värde från `states`. Var och en av de 64 posterna i `biomes` läser biomet i hörnet med lägst X, Y och Z i en cell på 4×4×4 block. `/fillbiome` kan ändra ett enda block så att cellen innehåller flera biom. När du skriver en sektion eller en köad biomändring träder i kraft fylls hela cellen bara om värdet i hörnet ändras. I oförändrade eller skyddade celler behåller varje block sitt biom. Raden som ångrar en köad ändring sparar bara det gamla hörnvärdet och kan inte återställa blandningen.

Anrop för blockentitets- och chunkdata kräver ett vanligt regionanrop och en färdig chunk i den regionen. Skrivningar träder i kraft först efter ett lyckat anrop; läsningar ser bekräftad data. Ett handtag som returneras av `chunk_at` kan behållas mellan anrop; ett handtag som ges av en chunkhändelse är giltigt bara under dess återanrop. Varje läsning kontrollerar att chunken fortfarande är helt inläst i anroparens region. Läs den okomprimerade Anvil-NBT:n med `scratch_read` och släpp den med `scratch_free`.

I ett regionanrop eller ett `whole_world`-anrop sparar `calcite.chunk_view.ChunkView` en kopia av en inläst chunk. Använd `ChunkView.section(ctx, world, cx, sy, cz)` för en sektion där `sy = y >> 4`. `ChunkView.capture(ctx, world, cx, cz)` läser alla sektioner i tur och ordning. Inget av anropen läser in terräng. Om en läsning misslyckas avbryts kopieringen.

`state(x, y, z)` och `biome(x, y, z)` tar lokala X- och Z-koordinater från 0 till 15 och världens Y-koordinat. De ger `none` utanför kopian. `section_non_air(sy)` räknar block i sektionen som inte är luft. `contains_state` och `contains_biome` söker i kopian. Dessa anrop läser aldrig från världen igen.

För att få kolumnhöjder anger du `some(HEIGHTMAP_WORLD_SURFACE)` som sista argument till `capture`. Det ger 256 extra läsningar. `top_y(x, z)` ger Y-koordinaten precis ovanför det högsta matchande blocket, eller `none` om höjdkartan saknas eller kolumnen ligger utanför chunken.

## Mer om block, chunkar och världar {#more-about-blocks-chunks-and-worlds}

Sedan API 1.193. Varje anrops referens säger vad det tar, vad det ger och vad det misslyckas med.

| Anrop | Gör |
| --- | --- |
| [`block_table()`](api/id.md#block_table) | Alla block med sina tillstånd och egenskaper, att läsa en gång: med dem kan ett tillägg räkna med tillståndsnummer självt. |
| [`block_facts()`](api/id.md#block_facts) | Hur varje blocktillstånd är, var det än står, att läsa en gång. |
| [`block_look(world, pos, state)`](api/block.md#block_look) | Ett blocks biom, ljus, redstonesignaler och klimat, och om ett tillstånd skulle kunna stå där. |
| [`block_outline(state, x, z)`](api/block.md#block_outline) | Konturen av ett blocktillstånd, så som en spelare som tittar på det ser den. |
| [`block_drops(world, pos, state, how)`](api/block.md#block_drops) | Vad ett block skulle släppa om det slogs sönder, utan att slå sönder det. |
| [`block_act(world, pos, act)`](api/block.md#block_act) | Gör något med ett block så som spelet gör det, när steget som gjorde anropet är klart, i tur och ordning med blocken anropet sätter. |
| [`block_update(world, pos, flags)`](api/block.md#block_update) | Gör det som att sätta ett block som redan står där skulle göra, utan att sätta det: säger till grannarna, klienterna eller båda. |
| [`feature_look(world, pos, feature, is_placed)`](api/world.md#feature_look) | Vad en feature, som ett träd, skulle sätta på en plats, utan att sätta det. |
| [`structure_look(world, pos, structure, chunk_x, chunk_z)`](api/world.md#structure_look) | Vad en struktur gjord på en plats skulle sätta i en chunk, utan att sätta det. |
| [`loot_look(world, roll)`](api/world.md#loot_look) | Vad en loot table ger, draget ur pluginens egen slump, utan att lägga det någonstans. |
| [`template_read(name)`](api/world.md#template_read) | Läser en strukturmall så som filen har den: en från datapaketen eller från världens `generated`-mapp. |
| [`template_look(world, template)`](api/world.md#template_look) | Vad en strukturmall skulle sätta på en plats, utan att sätta det. |
| [`data_upgrade(kind, data, version)`](api/world.md#data_upgrade) | En bit av en äldre värld, som ett blocktillstånd eller en entitet, så som den här versionen sparar den. |
| [`map_look(map, part)`](api/world.md#map_look) | Läser en del av en karta. |
| [`map_change(act)`](api/world.md#map_change) | Gör en karta eller ändrar en, på en gång. |
| [`chunk_look(world, chunk_x, chunk_z, part)`](api/world.md#chunk_look) | Läser en del av hur en chunk är just nu, utan att läsa in den. |
| [`chunk_layer(world, chunk_x, chunk_z, layer)`](api/world.md#chunk_layer) | Blocken, biomen eller ljuset i en hel inläst chunk i ett anrop. |
| [`world_look(world, part)`](api/world.md#world_look) | Läser en del av en inläst värld, med det som det här anropet och de före det gjort med den medräknat. |
| [`world_change(world, act)`](api/world.md#world_change) | Ändrar något hos en inläst värld vid tickbarriären efter ett lyckat anrop. |

## Spegla och vrida ett urval {#mirror-and-rotate-a-selection}

`blocks_transform(box, states, mirror, rotation)` tar bytes som `blocks_read` gav för en låda, speglar dem, vrider dem sedan och ger tillbaka bytes för `blocks_write`. Trappor, dörrar och liknande vrids med lådan, som i vanillas strukturer. Anropet ändrar inga block. Blockentiteter och entiteter finns inte med i dessa bytes, så en kista blir tom.

- `mirror` är `BLOCK_MIRROR_NONE`, `BLOCK_MIRROR_LEFT_RIGHT` eller `BLOCK_MIRROR_FRONT_BACK`, och `rotation` är `BLOCK_ROTATION_NONE`, `BLOCK_ROTATION_CLOCKWISE_90`, `BLOCK_ROTATION_CLOCKWISE_180` eller `BLOCK_ROTATION_COUNTERCLOCKWISE_90`.
- `BLOCK_MIRROR_UPSIDE_DOWN` vänder lådan upp och ner, och `BLOCK_MIRROR_UPSIDE_DOWN_LEFT_RIGHT` och `BLOCK_MIRROR_UPSIDE_DOWN_FRONT_BACK` speglar den i sidled också. Plattor, trappor, falluckor, dörrar och höga växter, droppsten, ringklockor, lyktor, tillverkare, pusselbitsblock, knappar, spakar och slipstenar, och det som är vänt uppåt eller nedåt vänds med den, och det gör också över- och undersidorna på svampblock, körplantor och sådant som självlysande lav. Ett block utan ett sådant tillstånd, som en räls, en klätterväxt, en fackla eller en tratt, behåller sitt eget, och ett som inte kan sitta kvar där det hamnar går sönder som vanligt om du skriver det med blockuppdateringar. De tre är från API 1.34. En äldre server returnerar `bad_argument` för dem.
- Bara storleken på `box` räknas, högst 4 096 block. Ett kvarts varv byter plats på dess storlek i X och Z, så lådan som du skriver måste också ha dem ombytta.
- Det misslyckas med `bad_argument` för en låda, ett antal bytes, ett tillstånd, en spegling eller en vridning som inte stämmer, och med `wrong_phase` utanför en region.

`/turned` kopierar de 5 gånger 5 gånger 5 blocken runt spelaren till en plats 8 block österut, vridna ett kvarts varv:

```calx
import calcite.{BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockBox, RegionCtx, World}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "turner", name: "Turner", version: "0.1.0")
pub struct Turner {
    use_turned: UseTurned
    turned: Turned
}

@permission("turner.use", default: Access.Op, level: 2)
pub struct UseTurned {}

@command("turned", requires: "turner.use")
pub fn turned(ctx: RegionCtx, src: Source) -> Text ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let at = try ctx.player_location(player)
    let world = World { raw: at.world }
    let (x, y, z) = (i32.saturate(at.x.floor()), i32.saturate(at.y.floor()), i32.saturate(at.z.floor()))
    let from = BlockBox { min_x: x - 2, min_y: y, min_z: z - 2, max_x: x + 2, max_y: y + 4, max_z: z + 2 }
    let to = BlockBox { min_x: x + 6, min_y: y, min_z: z - 2, max_x: x + 10, max_y: y + 4, max_z: z + 2 }
    let states = try ctx.blocks_transform(from, try ctx.blocks_read(world, from), BLOCK_MIRROR_NONE, BLOCK_ROTATION_CLOCKWISE_90)
    try ctx.blocks_write(world, to, states, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    return Text.plain("Copied.")
}
```

## Ljud och partiklar {#sounds-and-particles}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `world_play_sound(world, sound, at, volume, pitch)` | Spelar en ljudhändelse för spelarna inom vanillas räckvidd för den. Volym och tonhöjd är 1 för normalt. | `bad_argument` för en volym eller tonhöjd som är negativ eller inte ändlig, eller en position utanför världen. `bad_handle` för något som inte är en ljudhändelse. `out_of_region`. |
| `world_particles(world, particle, at, spread, count, speed)` | Visar partiklar för spelarna inom 32 block. | `bad_argument` för ett negativt antal eller en negativ hastighet, eller en position utanför världen. `bad_handle` för något som inte är en partikeltyp. `out_of_region`. `unsupported` för en partikel som behöver alternativ. |
| `particle_show(world, particle, at, spread, count, speed, flags, player)` | Visar en partikel med dess alternativ för spelarna inom 32 block, eller för en enda `player`. Med `PARTICLE_FLAG_FORCE` i `flags` visas den upp till 512 block bort, även för spelare som har dragit ner på partiklar, som `/particle` med `force`. Utan den visar en klient inga som är över 32 block bort. | `bad_argument` för en typ eller alternativ som vanilla inte kan läsa, ett föremål som inte kan skickas, en partikel på över 1 MiB, en okänd flagga, ett negativt antal, en negativ hastighet, en position utanför världen eller en `world` som inte är den `player` är i. `bad_layout` för trasig NBT. `out_of_region`, även för en `player` i en annan region eller värld. `stale_handle` för en `player` som har lämnat eller dött. `unsupported` för en partikeltyp som ett plugin har registrerat. |

`player_play_sound(player, sound, at, volume, pitch)` och `player_particles(player, particle, at, spread, count, speed)` skickar till en spelare, hur långt bort punkten än är, och misslyckas på samma sätt. Positionen är i spelarens värld.

Partiklarna med alternativ är `block`, `block_marker`, `falling_dust`, `dust_pillar`, `block_crumble`, `dust`, `dust_color_transition`, `effect`, `instant_effect`, `entity_effect`, `tinted_leaves`, `flash`, `item`, `vibration`, `trail`, `shriek`, `sculk_charge`, `dragon_breath`, `current_down`, `bubble_column_up` och de fyra `geyser`-partiklarna. Bara `particle_show` kan visa dem. `particle` är ett NBT-compound med `type` och dess alternativ, med samma namn som i `/particle`. `calcite.kit.Particle` skapar det:

| Metod | Partikel |
| --- | --- |
| `Particle.dust(color, scale: 1.0)` | Damm i färgen `0xRRGGBB`, i en skala från 0.01 till 4. |
| `Particle.dust_transition(from, to, scale: 1.0)` | Damm som går från en färg till en annan. |
| `Particle.block(state, name: "minecraft:block")` | Bitar av ett block, med tillståndet skrivet som `block_state_name` ger det. `name` väljer en annan av partiklarna som är gjorda av ett block. |
| `Particle.item(stack)` | Bitar av ett föremål, som `item_make` ger det. |
| `Particle.of(name)` | Vilken typ som helst. `set(option, value)` ger den ett alternativ. |

Det här visar orange damm runt spelaren, för alla i närheten:

```calx
@command("glow")
pub fn glow(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let here = try ctx.player_location(player)
    let at = Vec3 { x: here.x, y: here.y + 1.0, z: here.z }
    let spread = Vec3 { x: 0.3, y: 0.5, z: 0.3 }
    let dust = Particle.dust(0xff8000)
    try ctx.particle_show(World { raw: here.world }, dust.bytes(), at, spread, 20, 0.0, 0, none)
}
```

`particle_show` kom med API 1.18. En äldre server laddar ändå pluginen, vare sig den är native eller WASM, men där returnerar anropet `unsupported` och visar ingenting. En partikeltyp som ett plugin har registrerat ger också `unsupported`, så kontrollera först att `ctx.abi_version()` är minst `0x10012`, vilket är 1.18.

Referens: [world](api/world.md), [block](api/block.md).
