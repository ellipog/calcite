---
title: Anropa värden
description: Anropen som varje plugin använder: loggning, anropets indata och utdata, speltid, slump, id:n med namnrymd och text.
---

# Anropa värden

Varje kontext har bara de anrop som dess omfång godtar. Tabellerna anger vilka omfång ett anrop utelämnar, och var det misslyckas i ett omfång där det finns. Vart och ett är en metod på kontexten, med samma namn som funktionen: `ctx.server_tick()`, `ctx.id_resolve(...)`.

## Exempel {#example}

En gång i minuten loggar den globala instansen speltiden och antalet inloggade spelare, och väljer sedan en av dem slumpmässigt ur pluginens egen slumpström.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, Player, REGISTRY_ITEM}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    let tick = try ctx.server_tick()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} online at tick {tick}")
    if players.is_empty() {
        return
    }
    let pick = try ctx.random_u64()
    let lucky = players[usize.wrap(pick % u64(players.len()))].player
    let name = try ctx.player_name(Player { raw: lucky })
    let prize = try ctx.id_resolve(REGISTRY_ITEM, String("minecraft:cake"))
    let item = try ctx.id_name(prize)
    try ctx.log(LOG_LEVEL_INFO, "{name} wins {item}")
}
```

`random_u64` läser en ström som värden seedar deterministiskt, så `--replay` väljer samma spelare. Använd den, inte systemets slump, för allt som ändrar spelet.

## Kärna {#core}

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `abi_version` | Värdens ABI-version, `major << 16 \| minor`. | |
| `has_feature` | Om värden erbjuder en feature, som `FEATURE_ASYNC_IO`. | |
| `has_capability` | Om pluginen har beviljats en behörighet, som `CAP_FILES`. | |
| `plugin_limits` | Hur mycket minne pluginen får ha och hur mycket av stacken ett anrop får använda, båda i byte. Stacken är 0 för en native plugin. | |
| `late_mark` | Får servern att markera ett tal i pluginets minne när ett anrop har använt upp sin tid, så att pluginet kan avsluta anropet självt. För WebAssembly-plugins gjorda för Paper med `hold_tick`. | `unsupported` för alla andra plugins. |
| `last_error` | Varför det senaste misslyckade anropet i den här hanteraren misslyckades, i ord, eller en tom sträng. | |
| `log` | Skriver en rad till serverloggen under pluginens id, på en `LOG_LEVEL_*`. | `budget_exceeded` efter 128 rader eller 64 KiB i en hanterare. |
| `console_send` | Skriver ett meddelande till konsolen som det är, med färger och utan pluginens id. Loggfilen får texten. Använd `command_reply` för att svara på ett kommando. | Som `log`, och `bad_argument` om det inte är en textkomponent. |
| `plugin_id` | Pluginens id från `plugin.toml`. | |
| `invocation_input` | Bytena som värden skickade till det här anropet. Attributen läser dem åt dig. | |
| `invocation_output` | Sätter det här anropets resultat, som en leverantörsåtgärds svar. Attributen sätter det åt dig. | |
| `scratch_read` | En del av pluginens enda kladdbuffert, måltabellen som SDK:n publicerar vid laddningen. Den är skrivskyddad och behålls tills pluginen laddas ur. SDK:n läser den. | `bad_handle` för alla andra buffertar. |
| `scratch_free` | Frigör en kladdbuffert innan hanteraren slutar. | |
| `take_result` | Ett resultat som var längre än bufferten som anropet fick. SDK:n anropar det och förstorar bufferten. | `not_found` när inget behålls. |

## Tid och slump {#time-and-randomness}

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `server_tick` | Tickar sedan världen skapades, vanillas speltid. | `unsupported` på världsgenereringens arbetare. |
| `server_now_millis` | Millisekunder sedan Unix-epoken, läst en gång i början av ticken och inspelad, så att varje anropare i ticken ser samma tid. Inte i världsgenereringen. | |
| `server_time_zone` | Namnet på tidszonen som serverns maskin är i, så som tz-databasen har det, till exempel `Europe/Oslo`. `UTC` när maskinen inte säger något. | |
| `server_players` | En `PlayerInfo` för varje inloggad spelare som vid tickens start, i en fast ordning. Inte i världsgenereringen. | `wrong_phase` där värden inte har någon spelarkatalog, som under laddningen. |
| `server_broadcast` | Köar ett systemmeddelande till alla inloggade spelare eller bara dem med en viss behörighet. Konsolen får normalt en kopia. Kan användas i omfången region, global och server. | `bad_argument` om bytena inte är en textkomponent, meddelandet är över 1 MiB eller behörigheten inte är en giltig nod. `budget_exceeded` när anropet använder upp effektbytena. `denied` under `plugin_broadcast`, även i tjänster som hanteraren anropar. |
| `server_protocol` | Protokollversionen som servern talar. | |
| `server_game_version` | Minecraft-versionen, som `26.4.1`. | |
| `server_build` | Läs serverns utgivningskanal, versioner och eventuella bygguppgifter. | |
| `server_plugins` | Aktiva pluginer i inläsningsordning, ett par `id version` per rad utan byggmetadata. Utanför världsgenereringen. Kräver `messaging`. | `budget_exceeded` över 1 MiB. |
| `server_data_version` | Numret som spelet ger formatet på sina sparade data, som ökar med varje version: 5141 för 26.4.1. | |
| `server_data_packs` | Datapaketen servern har hittat och vilka av dem som är på, som NBT. Med `refresh` letar den igen först, och det går bara i server-scopet. | `wrong_scope` för `refresh` i ett annat scope, `wrong_phase` medan servern inte är redo för det. |
| `plugin_description` | Läs angiven API-version, visningsnamn och beroenden med `messaging`. | Ett ogiltigt ID ger `bad_argument`. Ett tillägg som saknas eller är inaktiverat ger `not_found`. |
| `random_u64` | 64 bitar från pluginens egen ström i den här regionen, den globala instansen eller det här chunksteget. Inte i nätomfånget. | |
| `random_bytes` | `len` byte från samma ström. Inte i nätomfånget. | `bad_argument` över 65 536 byte. |

`PluginList` i `calcite.plugins` läser en ögonblicksbild. `entries` behåller ordningen, `enabled` söker efter ett exakt id och `version` ger `none` för en plugin som saknas. I `on_load` har pluginens eget id från `plugin_id` ännu ingen version, eller den gamla vid omladdning. Om bytet misslyckas fortsätter den gamla versionen att köras. Läs igen efter `plugin_enabled` eller `plugin_disabled`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{PluginList}

pub fn enabled_version(ctx: GlobalCtx, id: String) -> String? ! AbiError {
    let active = try PluginList.decode(try ctx.server_plugins())
    return active.version(id)
}
```

`[soft-dependencies]` bestämmer ordningen för kompatibla pluginer som finns på plats. En plugin på listan behöver inte erbjuda en tjänst. Läs versionerna med `plugin_services`. Hämta ett handtag med `service_lookup` när du vill använda en tjänst.

`PluginDescription.lookup` ger en ögonblicksbild. `reloadable` är inställningen i manifestet. Ett beroende kan saknas, ha en inkompatibel version eller stämma. En matchning ger inget tjänstehandtag. Läs beskrivningen igen efter en ändring. I `on_load` ser en plugin fortfarande sin gamla beskrivning, eller ingen vid första inläsningen. Senare versioner kan lägga till tillstånd för beroenden. De kommer som `DependencyState.Other`.

`ServerBuild.read` kräver inget tillstånd. `commit_time` och `base_time` anger tidpunkterna för den ändring som bygget utgår från och den senaste ändringen från main som ingår. `pins_match` kontrollerar angiven huvudversion av API:t och eventuell låst Minecraft-version. Kontrollera behörigheter och stöd för enskilda anrop separat. `channel` är `release`, `nightly`, `maintenance`, `custom` eller `dev`, och senare versioner kan lägga till fler. En server som byggts från källkoden är `dev` och har varken tagg, commit eller datum.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.plugins.{DependencyState, PluginDescription, ServerBuild}

pub fn accepts_shop(ctx: GlobalCtx, id: String) -> bool ! AbiError {
    let plugin = try PluginDescription.lookup(ctx, id)
    let server = try ServerBuild.read(ctx)
    if not plugin.pins_match(server) { return false }
    let shop = plugin.dependency("shop") else return false
    return shop.soft and shop.state == DependencyState.Matched
}
```

Beskrivningen tillåter upp till 128 beroenden och 512 versionsjämförelser. Granskad text och resultat har var sin gräns på 64 KiB. Om en gräns överskrids returneras `budget_exceeded`. `server_plugins` är fortfarande tillgänglig.

## Id:n och text {#ids-and-text}

Register namnges med `REGISTRY_*`-konstanter, eller med sitt eget namn, som `minecraft:enchantment`, i de anrop som når alla register servern har. Ett handtag från `id_resolve` förblir giltigt under serverns körning; slå upp namn vid laddningen och behåll handtagen.

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `id_resolve` | Ett handtag för ett id med namnrymd, som `minecraft:stone`, i ett register. | `not_found` |
| `id_name` | Ett handtags id med namnrymd. | `bad_handle` |
| `id_in_tag` | Om en post finns i en tagg, som datapaket definierar den nu. Ett [återanrop för `"feature"`](worldgen.md#feature-types) kontrollerar bara block i ögonblicksbilden av registret på placeringsplatsen. En okänd tagg ger `0`. | `bad_handle` för en ogiltig post och `wrong_phase` under inläsning. I återanropet ger andra poster än block `unsupported`. Annars ger `loot_table` och `dimension` `unsupported`, ogiltigt tagg-ID ger `bad_argument` och okänd tagg ger `not_found`. |
| `entity_type_flags` | Om entiteter av en typ kan spawnas med `/summon`, tål eld, spawnar långt från spelare och kan finnas i en fredlig värld. | `not_found` |
| `registry_names` | Id:na i vilket register som helst, eller id:na för dess taggar. | `not_found` |
| `registry_read` | Det filen i ett datapaket säger om en post, som en förtrollning, i NBT. Både datapakets egna poster och Minecrafts finns med. | `not_found`. `unsupported` för det spelet definierar i kod, som föremål. |
| `tag_entries` | Id:na i en tagg i vilket register som helst, som datapaket definierar den nu. | `not_found` |
| `block_state_resolve` | Körnings-id:t för ett blocktillstånd skrivet som kommandon skriver det, som `minecraft:oak_stairs[facing=east]`. Utelämnade egenskaper får sina standardvärden. | `not_found` för ett block som inte finns. `bad_argument` för text som inte går att läsa. `wrong_phase` vid laddningen för ett eget block vars tillstånd inte har angetts ännu. |
| `block_state_name` | Ett blocktillstånd utskrivet med varje egenskap, som `minecraft:chest[facing=north,type=single,waterlogged=false]`. | `bad_argument` efter det sista tillståndet. |
| `text_parse` | En textkomponent, som NBT, från markering som `<green>Hi <bold>{name}`. `kit.Text.parse` omsluter den. | `unsupported` på världsgenereringens arbetare. |
| `text_plain` | En komponents vanliga text, med översättningar på engelska som servern loggar dem. En nyckel som vanilla inte har ger komponentens reservtext, eller själva nyckeln. Medan pluginer laddas vid starten är vanillas texter inte inlästa än, så en översättning ger alltid sin reservtext eller nyckel. | `bad_argument` om bytena inte är en textkomponent. `unsupported` på världsgenereringens arbetare. |

## Vektorer och lådor {#vectors-and-boxes}

Med `calcite.geometry` kan du räkna med `Vec3`, `Location` och `Aabb` utan att anropa servern. `rotate` tar vinklar i radianer. `direction` läser vridning och lutning i grader. `location_distance` ger `none` för olika världar.

```calx
import calcite.{Aabb, Location}
import calcite.geometry.{RayHit, direction, position, ray_trace}

fn aim(eyes: Location, target: Aabb) -> RayHit? {
    return ray_trace(target, position(eyes), direction(eyes), 6.0)
}
```

`contains` räknar med sidorna vid de lägsta koordinaterna och utesluter dem vid de högsta. `ray_trace` ger den första sidan inom räckhåll, eller utgångssidan om strålen börjar inne i lådan. Vid en miss eller en nollvektor som riktning blir svaret `none`. Bara den angivna lådan testas. Block i vägen stoppar inte strålen. `player_location` är vid spelarens fötter, så höj `y` till ögonen innan du siktar, med 1,62 block för en spelare som står.

`block_path(start, end, limit)` går genom hela block, inklusive blocken i båda ändarna. En ogiltig koordinat eller en väg med fler än `limit` block ger `none`. Gå igenom den med `for`, eller anropa `next()` för varje position. `remaining()` ger antalet som återstår. Om linjen korsar flera sidor samtidigt går den först längs Z, sedan Y och sist X. En punkt på en sida hör till blocket på sidan med högst koordinat. En väg som slutar där `live_clip` träffade en öst-, syd- eller ovansida tar därför inte med det träffade blocket. Den läser inga block och laddar inga chunks.

## Hela världen {#the-whole-world}

En plugins anrop körs i en region, eller i det globala omfånget utan region, och når resten av servern genom [meddelanden](tasks-and-messages.md#messages). Kod som är skriven för en server med en enda tråd, som en konverterad Bukkit-plugin, behöver nå alla spelare, block och entiteter från alla anrop. Då begär den `whole_world` i `plugin.toml`:

```toml
api_version = "1.20"
capabilities = ["commands", "events", "world_write", "whole_world"]
```

Dess händelser, kommandon, uppgifter, meddelanden, asynkrona resultat, dialoger, återanrop och RPC-metoder körs då i serveromfånget och tar en `ServerCtx`, som har anropen från både `RegionCtx` och `GlobalCtx`. Där referensen säger "i den här regionen" duger vilken region och värld som helst. Laddning, urladdning, leverantörer och tjänster behåller sina vanliga omfång. Anropen körs på serverns tråd medan ingen region tickar, och regionerna tickar fortfarande parallellt mellan dem.

```calx
import calcite.{AbiError, Location, Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "visit", name: "Visit", version: "0.1.0", api: "1.20")
pub struct VisitPlugin {
    visit: Visit
}

@command("visit")
pub fn visit(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can visit.")
    let entity = try ctx.player_entity(target)
    let there = try ctx.entity_snapshot(entity)
    let world = try ctx.entity_world(entity)
    try ctx.player_teleport(me, Location { world: world.raw, x: there.x, y: there.y, z: there.z, yaw: there.yaw, pitch: there.pitch })
    return Text.plain("Visiting {try ctx.player_name(target)} in {try ctx.world_name(world)}.")
}
```

Ett anrop ser sina egna ändringar direkt: spelare och entiteter där det flyttade dem, block det satte, entiteter det skapade eller tog bort, och föremålen, spellägena, förmågorna, maten och erfarenheten det satte. Skada, läkning, effekter, blockentitetsdata och höjdkartor syns i senare anrop. I ett `whole_world`-anrop räknar höjdfrågor däremot med blocken som satts före dem. Värden gör ändringarna när anropet har returnerat, om det lyckades, och flyttar spelare i slutet av ticken efter att ha läst in chunkarna de kommer till.

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `server_worlds` | En `WorldInfo` för varje inläst värld: dess handtag, lägsta Y och höjd. Finns även i region- och global-omfånget. | `wrong_phase` under laddningen. |
| `chunk_loaded` | Om en chunk är inläst, i vilken värld som helst. Finns även i region- och global-omfånget. [`terrain_request`](worlds-and-blocks.md) begär en som inte är det. Den kommer några tickar senare. | `bad_argument` för en chunkkoordinat utanför -134217728 till 134217727. `stale_handle` för en värld som inte är inläst. |
| `chunk_entities_loaded` | Om chunken är helt laddad och dess entiteter är redo. Även en pausad eller tom chunk kan vara redo. Anropet laddar inte chunken och startar ingen läsning. Det fungerar i vilken värld som helst, även i region- och global-omfånget. Svaret förblir falskt för en chunk vars sparade entiteter inte kan läsas. Entiteterna kan också försvinna och läsas in på nytt medan chunken är kvar, så kontrollera och sök i samma anrop. | `bad_argument` för en chunkkoordinat utanför -134217728 till 134217727. `stale_handle` för en värld som inte är inläst. |
| `entity_world` | Världen en entitet är i. Finns även i regionomfånget. | `stale_handle` |
| `entity_by_uuid` | En inläst entitet, eller en onlinespelares, efter dess UUID. Bara i serveromfånget. | `not_found` |
| `player_has_played` | Om en spelare har varit på servern förut. Finns även i nätomfånget. | |
| `players_known` | Alla med sparade data på servern, och när de senast sparades. Anropet läser filernas namn, så inte varje tick. Bara i serveromfånget. | |
| `chunk_load` | Läser in en chunk innan anropet returnerar, och skapar den om den inte finns. Servern väntar på den, utan att det räknas mot pluginets budgetar. 0 när den inte kan vänta, till exempel mitt i en entitets tick, eller när ticken har väntat 15 sekunder på pluginernas [filer](data-and-config.md) och chunkar. Chunken kan finnas där i en senare tick. Kräver `world_write`. Bara i serveromfånget. | `stale_handle` för en värld som inte är inläst. `bad_argument` bortom världens kant. `unsupported` i en native plugin, för en chunk som inte är inläst. |
| `chunks_load` | Läser in upp till 4096 chunkar så som `chunk_load` läser in en, och skapar de nya sida vid sida. Ger hur många av dem som är inlästa då. | Som `chunk_load`, men alltid `unsupported` i en native plugin. `budget_exceeded` för fler. |
| `world_uuid` | En världs eget UUID, detsamma efter en omstart. Det kommer från Bukkits `uid.dat` i världens mapp när filen finns. Finns även i region- och global-omfånget. | `wrong_phase` under laddningen. `stale_handle` |
| `player_op_level` | En operatörs nivå efter UUID, online eller inte, och 0 för alla andra. Finns även i region-, global- och nätomfånget. | `wrong_phase` under laddningen. |
| `player_sound`, `world_sound` | Spelar ett ljud med samma namn som i `/playsound`, under ett `SOUND_CATEGORY_*`-reglage. Finns även i regionomfånget. | `bad_argument` för ett namn som inte är ett ID eller ett okänt reglage. |
| `player_sound_with`, `world_sound_with` | Lägger till `SoundOptions` sist i motsvarande ljudanrop. Tillgängliga i `RegionCtx`, `ServerCtx` och `LiveCtx`. | `bad_argument` för ogiltiga flaggor, ogiltig räckvidd eller fel värden i oanvända fält. |
| `permission_check_default` | `permission_check`, med anroparens standard för en nod som inget plugin har registrerat. Finns även i region-, global- och nätomfånget. | `bad_handle` för ett handtag som inte är en spelares. `stale_handle` för en spelare som servern inte känner till. `bad_argument` för ett standardvärde över 6. `denied` inne i en behörighetsleverantörs egen kontroll. |
| `server_online_mode`, `server_max_players`, `server_level_name` | `online-mode`, `max-players` och `level-name`. Finns även i region-, global- och nätomfånget. | `wrong_phase` under laddningen. |
| `network_servers` | Servrarna i [nätverket](../guide/network.md) som den här ingår i, den själv inräknad, som en NBT-lista. SDK:ns `servers(ctx)` läser den. Tom för en server utan nätverk. Finns även i region- och global-omfånget. | `wrong_phase` under laddningen. |

## Positionsbundna ljud {#positional-sounds}

Använd `calcite.sounds.SoundEvent` i `RegionCtx` eller `ServerCtx`. `play_to` låter en spelare förhandslyssna utan att servern kontrollerar avståndet. Positionen `at` avser spelarens värld. `play_at` skickar klockljudet till spelare i `world` som är mindre än 24 block bort. Räckvidden avgör vilka som får ljudet. Klienten tonar sedan ut det över `16 × max(1, volume)` block, om inte paketet anger en annan `attenuation_distance`. Därför har klockan volymen 1,5, så att den hörs så långt bort.

```calx
import calcite.{AbiError, Player, RegionCtx, SOUND_CATEGORY_BLOCK, Vec3, World}
import calcite.sounds.{SoundEvent}

pub fn ring_bell(ctx: RegionCtx, world: World, at: Vec3, preview: Player? = none) ! AbiError {
    let bell = SoundEvent.Inline("minecraft:block.bell.use", some(24.0f32))
    if let player = preview {
        try bell.play_to(ctx, player, SOUND_CATEGORY_BLOCK, at, seed: some(0i64))
    } else {
        try bell.play_at(ctx, world, SOUND_CATEGORY_BLOCK, at, 1.5f32, seed: some(0i64))
    }
}
```

Standardradien för `SoundEvent.Named` och direktdefinierade ljud utan fast räckvidd är `16 × max(1, volume)` block. Ett ljud som pluginen har registrerat med en räckvidd använder den. Med `SoundEvent.Inline` kan du ange en fast radie även för ett inbyggt ljud. Volym och tonhöjd har standardvärdet 1. Ett angivet slumpfrö av typen `i64`, även noll, låter klienten upprepa en variant utan att förbruka slumptal från världen. Om du utelämnar fröet drar servern ett slumptal per ljud.

Vid direkta anrop kombinerar du bitarna från `SoundFlag` i `SoundOptions.flags` (`u32`). Ange `1` för ett uttryckligt `seed`, `2` för ett direktdefinierat ljud och `4` för en fast räckvidd `range` i block (ett ändligt, icke-negativt `f32`-värde). Bit `4` kräver `2`. Låt oanvända fält och bitar vara noll.

Signaturer, omfång och layouter finns i referensen: [Kärna](api/core.md), [Server, tid och slump](api/server.md), [Id:n med namnrymd](api/id.md) och [Text](api/text.md).
