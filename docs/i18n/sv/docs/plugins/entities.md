---
title: Entiteter
description: Läsa entiteters position, rörelse och tillstånd, samt spawna, flytta, skada och ändra dem.
---

# Entiteter

En plugin namnger en entitet med ett `Entity`-handtag och läser den som en `EntitySnapshot`. Entitetsanrop körs i en region och arbetar med entiteter i den regionen. En [liveinstans](live-instance.md#entities) har egna anrop, för varje entitet på servern.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "nosprint", name: "No sprinting", version: "0.1.0")
pub struct NoSprint {
    walk: Walk
}

// Players can't sprint into a new block: the move is rejected.
@on("player_move_block")
pub fn walk(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let me = try ctx.entity_snapshot(try ctx.player_entity(player))
    if me.flags & 4 != 0 {
        try Event.cancel(ctx, true)
    }
}
```

Vanliga regionhändelser, uppgifter som följer en spelare och regionkommandon kan fråga efter lokala entiteter och ställa ändringar i kö med `world_write`. Läsningar visar det aktuella återanropets ögonblicksbild, inte dess köade skrivningar. Lyckade skrivningar tillämpas i ordning i slutet av steget; en krasch kastar anropets skrivningar. [Mobb-AI](providers.md#mob-ai) och [strid](providers.md#combat) behåller sina leverantörsspecifika regler.

## Ögonblicksbilder {#snapshots}

`entity_snapshot(entity)` returnerar en `EntitySnapshot`:

| Fält | Innehåller |
| --- | --- |
| `entity` | Entitetens handtag. |
| `kind` | Entitetstypens registerpost, för `id_name`. |
| `uuid_most`, `uuid_least` | UUID:t. |
| `x`, `y`, `z` | Positionen. |
| `vx`, `vy`, `vz` | Rörelsen, i block per tick. |
| `yaw`, `pitch` | Åt vilket håll den är vänd. |
| `health` | Hälsa, eller 0 för en entitet som inte är levande. |
| `flags` | 1 på marken, 2 smyger, 4 springer, 8 brinner, 16 osynlig, 32 glöder, 64 levande, 128 en spelare. |

Den misslyckas med `stale_handle` för en entitet den inte hittar, och `out_of_region` för en i en annan region.

## Åtkomst till chunkar och sökning efter entiteter {#chunk-access-and-entity-queries}

Från API 1.154 kontrollerar `ctx.region_owns_chunks(world, min_x, min_z, max_x, max_z)` alla chunkar mellan de två hörnen, inklusive båda hörnen. Omvända gränser, fler än 1024 chunkar eller en chunk utanför intervallet för blockkoordinater av typen `i32` ger `bad_argument`. Ett inaktuellt världshandtag ger `stale_handle`.

En region ger bara sant om den äger alla chunkar. Chunkar som lånats ut för det här anropet räknas också. För ett giltigt område ger serverkontexten med `whole_world` sant. Global kontext och livekontext ger falskt. Resultatet visar ingen ägare och garanterar varken att chunkarna är inlästa, att du får skriva eller att du har åtkomst vid nästa anrop.

I `calcite.regions` kontrollerar `owns_chunk`, `owns_block` och `owns_location` en kvadrat med en radie på 0 till 15 chunkar. Standardvärdet är 0. `owns_entity` ger falskt vid `out_of_region` och skickar andra fel vidare.

`ctx.entities_in_box_filtered(world, box, filter)` tar en `BlockBox` och ett `Filter` som tillägget registrerade när det senast lästes in. Positionstestet, ögonblicksbilden och ordningen är desamma som för `entities_in_box`. Filtret ger ingen utökad åtkomst.

SDK-funktionerna `entities` och `nearest` tar ett valfritt filter. De testar exakta positioner i en `Aabb` där de nedre gränserna ingår och de övre är uteslutna. `nearest` tar en punkt av typen `Vec3` och väljer den första träffen vid lika avstånd. Använd positiv längd längs varje axel och en punkt med ändliga koordinater.

`count_in_block` ger `none` utanför regionen och `some(0)` för ett åtkomligt block utan träffar.

```calx
import calcite.{AbiError, BlockPos, Filter, RegionCtx, World}
import calcite.geometry.{block_bounds}
import calcite.regions.{entities, owns_block}

pub fn count_in_block(ctx: RegionCtx, world: World, at: BlockPos, wanted: Filter) -> usize? ! AbiError {
    if not (try owns_block(ctx, world, at)) { return none }
    let matches = try entities(ctx, world, block_bounds(at), filter: some(wanted))
    return some(matches.len())
}
```

## Vapen vid attacker {#attack-weapons}

Använd `AttackWeapon.read(ctx, entity)` i en region eller med `whole_world`. För en spelare skickar du in resultatet från `ctx.player_entity(player)`. I en live-instans använder du `AttackWeapon.live(ctx, entity)` (`live_entity_weapon`). Anropet läser den aktuella stapeln. Köade ändringar träder i kraft när de har bekräftats.

Fältet `source` är av typen `WeaponSource`. För spelare prioriteras handen som utför en stöt, sedan en pågående snurrattack och sist huvudhanden. En snurrattack kan vara obeväpnad även när spelaren håller ett föremål. Varelser och rustningsställ använder huvudhanden. Det valfria fältet `item` är en fristående `ItemEdit`. Redigering av kopian påverkar inte entiteten.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.weapons.{AttackWeapon, SavedLauncher}

pub fn saved_crossbow(ctx: RegionCtx, arrow: Entity) -> ItemEdit? ! AbiError {
    let hit = try AttackWeapon.read(ctx, arrow)
    if let SavedLauncher.Crossbow = hit.saved_launcher() { return hit.item.copy() }
    return none
}
```

Vanliga pilar och spektralpilar sparar vapnet separat från föremålet som kan plockas upp. `saved_launcher()` känner igen båge och armborst på sparat ID och bevarar andra ID:n som `SavedLauncher.Other(id)`. Ett kommando kan ange stapeln och träffar kan slita ut vapnet. Enbart ID:t visar inte hur pilen avfyrades. Treuddar, snöbollar och isklot använder sin egen stapel. SDK:t bevarar en okänd källa som `WeaponSource.Other(name)`. Fyrverkeriraketer saknar vapenplats.

## Föremål som används {#active-item-use}

`ActiveUse.read(ctx, entity)` läser föremålet som en spelare, levande varelse eller ett rustningsställ använde vid den senaste uppdateringen. `ActiveUse.player(ctx, player)` hämtar entiteten med `player_entity`. Båda använder `entity_active_item` i `RegionCtx` eller `ServerCtx`. Återanropet måste ha tillgång till den lokala entiteten. Ingen extra behörighet behövs. I `LiveCtx` använder `ActiveUse.live(ctx, entity)` anropet `live_entity_active_item` med behörigheten `live`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.active_items.{ActiveUse}

pub fn using_player_item(ctx: RegionCtx, player: Player) -> String? ! AbiError {
    let active = try ActiveUse.player(ctx, player) else return none
    return some("{active.item.item_id()} {active.elapsed()}/{active.duration}")
}
```

Avläsningen ändrar ingenting och bortser från väntande ändringar av inventarieplatser. Om inget föremål används eller det saknas en användbar stack är den namnlösa NBT-taggen av typen Compound tom och resultatet blir `none`. Annars är `hand` en Int (`HAND_MAIN` = 0 eller `HAND_OFF` = 1) och `item` en Compound som läses som en separat `ItemEdit`. Använd `item_id()` och `amount()` på stacken.

`duration`, `remaining` och det valfria fältet `block_delay` är värden av typen Int som anger antal tick med tecken. Bara `remaining` kan vara negativt. `elapsed()` drar av `remaining` från `duration` i `i64`. Bara spelare kan ha en fördröjning före blockering. Beräkningen tar hänsyn till standardvärden, åsidosättningar och borttagningar. `blocking()` ger true om fördröjningen finns och har löpt ut. Det förutsäger varken träff eller skada. För spelare är `duration` den tid som användningen började med. För mobbar räknas den ut från stapeln de använder nu.

Avläsningen misslyckas om handtaget är inaktuellt, entiteten inte är levande, bindningen saknas, regionen är fel eller svaret överstiger 1 MiB. I `entity_land` och `mob_item_damage` kan händelsens egen mob inte läsas och ger `wrong_phase`.

## Styrning av entiteter {#actor-controls}

I en `LiveCtx` använder `ActorControls.read(ctx, entity)` från `calcite.actor_controls` anropet `live_actor_controls` med behörigheten `live`. Du får alltid `horizontal_collision` och `vertical_collision`. Om det saknas uppgifter om terrängen eller blocken är `climbing` lika med `none`. Anropet begär aldrig chunkar.

För spelare är `source` en `ControlSource.Player` med den senaste tangentstatusen i `PlayerKeys`. Bitarna i `input_flags` motsvarar `forward()` (1), `backward()` (2), `left()` (4), `right()` (8), `jump()` (16), `sneak()` (32) och `sprint()` (64). Vänster ger ett positivt värde på `sideways_axis()` och framåt på `forward_axis()`. Motsatta riktningar tar ut varandra. Anropet uppskattar varken spelarens vridvinkel eller styrsignal uppåt.

För mobbar och rustningsställ innehåller `ControlSource.Mob` en `MobControls` med `body_yaw`, `sideways`, `upward`, `forward` och `jumping`. Anropet mäter ingen förflyttning och förutser ingen rörelse. Det misslyckas om handtaget är inaktuellt, entiteten är en fjärrentitet eller inte är levande, eller svaret överstiger 1024 byte.

## Tappade föremål {#dropped-items}

Använd `calcite.dropped_items` för ett `minecraft:item` i en region eller med `whole_world`. De två valfria UUID:na har olika roller. `owner` gör att bara en viss spelare kan plocka upp föremålet. `thrower` anger vem som kastade det. `ready_for` kontrollerar bara ägaren och väntetiden. Stapelns bindning, skydd, händelser och plats i förrådet spelar också roll. Trattar bryr sig varken om ägaren eller väntetiden, och mobbar bryr sig inte om ägaren.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.dropped_items.{DropEdit, DropState}

pub fn reserve(ctx: RegionCtx, item: Entity, player: Uuid) ! AbiError {
    let state = try DropState.read(ctx, item)
    if state.owner != none or state.pickup_delay != 0 { return }
    let edit = DropEdit { owner: some(player), pickup_delay: some(20) }
    try edit.apply(ctx, item)
}
```

`DropEdit.apply` köar en enda ändring med `world_write`. Utelämnade fält behåller sina värden. `clear_owner` och `clear_thrower` tar bort ett UUID. Ett föremål som skapades i samma anrop kan inte ändras än, så ange fälten i dess NBT när du skapar det. En läsning hämtar entitetens alla NBT-data och en ändring läser in stapeln på nytt. Undvik att göra detta varje tick.

`health` sätter det tappade föremålets återstående hälsa till mellan 1 och 32767. Stapelns hållbarhet ändras inte.

`age` kan vara mellan -32768 och 32767. Föremålet försvinner efter 6000 tick. `FROZEN_AGE` stoppar åldrandet. `pickup_delay` kan vara mellan 0 och 32767 tick. Vissa mobbar kontrollerar också väntetiden. `NEVER_PICKUP` stoppar nedräkningen. Båda specialvärdena hindrar sammanslagning. Sätt motsvarande fält till 0 för att starta om livslängden eller avsluta väntetiden. En liveinstans kan ändra tiderna direkt med `live_set_age` och `live_set_pickup_delay`.

Använd `DropEdit.spawn` för en exakt position med `Vec3` eller `DropEdit.scatter` för en slumpvis vald punkt i blocket som `BlockPos` anger. Det senare anropet hämtar tre värden från pluginens slumptalsström med `random_float`, väljer en punkt i den mittersta halvan av varje axel och sänker Y med 0.125 block, halva föremålets höjd.

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx, Uuid, World}
import calcite.dropped_items.{DropEdit}
import calcite.items.{new_item}

pub fn drop_reward(ctx: RegionCtx, world: World, pos: BlockPos, player: Uuid) -> Entity ! AbiError {
    let item = try new_item("minecraft:emerald")
    let edit = DropEdit { owner: some(player) }
    return try edit.scatter(ctx, world, pos, item)
}
```

Ange `owner` och `thrower` vid behov. Du kan inte använda `clear_owner` eller `clear_thrower` när föremålet skapas. Som standard kan det plockas upp efter 10 tick.

Båda anropen kräver `world_write`. Innan ett ID reserveras kontrollerar `world_drop_item` att stapeln kan sparas och att varken den eller innehållet är bundet. Reglerna för skydd och avbrott i `entity_spawn` gäller fortfarande, så handtaget du får tillbaka är preliminärt. Inga föremål dras från någon spelare och inget kvitto utfärdas. Varken `item_drop` eller `player_drop_result` utlöses.

## Moln med områdeseffekt {#area-effect-clouds}

Använd `CloudState.read` på en befintlig `minecraft:area_effect_cloud` i en region eller med `whole_world`. Anropet läser entitetens alla NBT-data. Ägarens UUID är skrivskyddat här. De sparade effekternas varaktighet anges före skalning. `custom_color` visar bara en uttryckligen angiven färg.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEffect}
import calcite.potions.{CloudEdit, CloudState}

pub fn slow_cloud(ctx: RegionCtx, cloud: Entity) ! AbiError {
    let state = try CloudState.read(ctx, cloud)
    var mix = state.contents.copy()
    let dose = ItemEffect { id: "slowness", ticks: 80 }
    if not (try mix.put_custom(dose)) { return }
    let edit = CloudEdit { radius: some(2.0f32), custom_effects: some(mix.custom_effects.copy()) }
    try edit.apply(ctx, cloud)
}
```

`duration` räknar tick efter väntetiden. `-1` stänger av tidsgränsen. En ändring bevarar molnets ålder. Radien måste vara ändlig och ligga mellan 0 och 32. Väntetiden och tiden mellan appliceringar får inte vara negativa. Använd endast inbyggda drycker och effekter. Ett krympande moln med en radie under `0.5` försvinner vid nästa aktiva tick.

`put_custom` hoppar som standard över en befintlig typ. `replace: true` ersätter den första träffen. `remove_custom` tar bort alla träffar. `CloudEdit.apply` köar en enda sammanslagning med `world_write`. Utelämnade fält förblir oförändrade. `custom_effects` ersätter hela listan, så samla ändringarna innan du tillämpar dem. En tom lista rensar den. Läs igen vid ett senare återanrop för att kontrollera resultatet.

I `CloudEdit` behåller `none` det nuvarande värdet för `base` eller `custom_color`. Inget av värdena går att ta bort på det sättet. Om två pluginer läser samma effektlista och lägger till varsin effekt kan båda anropen lyckas och den andra listan ersätter den första.

## Bybors skvaller {#villager-gossip}

Läs uppgifter om en bybo eller zombiebybo i en region eller med `whole_world`. En liveinstans kan använda `VillagerGossip.live(ctx, entity)`. Båda anropen läser entitetens hela NBT-struktur en gång. Spara resultatet för att slå upp flera UUID:n.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.gossip.{VillagerGossip}

pub fn reputation(ctx: RegionCtx, villager: Entity, subject: Uuid) -> i64 ! AbiError {
    let saved = (try VillagerGossip.read(ctx, villager)) else return 0
    let points = saved.by_target.get(subject) else return 0
    return points.weighted()
}
```

`VillagerGossip.from_nbt(tag)` tar emot en sparad NBT-struktur som du redan läst. Om fältet `Gossips` saknas blir resultatet `none`. En tom lista ger en tom `by_target`-tabell. Felaktiga poster ger `bad_layout`. Skvallertyper som ditt SDK inte känner till hoppas över. Läsanropen ger `budget_exceeded` vid mer än 1 MiB.

Varje `Reputation` innehåller de ursprungliga poängen. `weighted()` viktar `major_negative` med −5, `minor_negative` med −1, `minor_positive` med 1, `major_positive` med 5 och `trading` med 1. Summan har typen `i64`. Priserna påverkas även av erbjudandet och andra effekter.

## Omvandling av varelser {#mob-conversions}

Använd `calcite.conversions` i en native plugin med `live`. Målet måste vara en levande, lokal varelse från grundspelet i en helt inläst chunk. `live_conversion_state` läser en typ av omvandling utan att flytta räknaren eller dra slumptal. `live_conversion_edit` tillämpar ändringen direkt och returnerar `true` bara om något ändrades. Skydd kan hindra ändringen. Ett upptaget mål ger `conflict`. När servern behandlar entiteter på flera trådar är alla mål upptagna under `LIVE_CALL_ENTITY_TICK`. Använd då `LIVE_CALL_TICK_END`.

Exemplet begränsar tiden som återstår för att bota en bybo till 100 tick och behåller spelarens UUID.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.conversions.{Conversion, ConversionTrack}

pub fn adjust_conversion(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let cure = try Conversion.read(ctx, entity, ConversionTrack.Cure)
    let left = cure.remaining else return false
    if left <= 100 { return false }
    return try Conversion.retime_cure(ctx, entity, 100)
}
```

Vid inaktiv nedräkning och zombifiering är `remaining` lika med `none`. Ange bara noll eller fler tick i SDK-anropen. När nedräkningen är på noll försöker spelet genomföra omvandlingen vid nästa tick som uppfyller villkoren. De vanliga reglerna för att skapa varelser gäller fortfarande.

`water` kontrollerar om `zombie`, `husk` eller `frostbite` har ögonen under vatten. `powder_snow` kontrollerar om `skeleton`, `zombie`, `husk` eller `drowned` befinner sig i pudersnö utan utrustning som hindrar frysning. Ange `none` för att stoppa nedräkningen och nollställa exponeringen. När AI är avstängd pausas båda. När exponeringen upphör nollställs förloppet vid nästa AI-tick. Det gäller också en omvandling som du startar på en mob som inte är exponerad.

`cure` börjar bota en `zombie_villager` eller justerar tiden som återstår. Botandet fortsätter även med avstängd AI. Bara starten tar bort Svaghet och ger Styrka. Använd `quiet` för att stänga av startljudet. Styrka har en egen varaktighet. Om varelsen läses in igen under kuren får den starteffekterna på nytt och Styrka kan vara längre.

`credit` ändrar vilken spelare som får äran för ett pågående botande. För både `cure` och `credit` tar `none` bort kopplingen till spelaren. Ett UUID med bara nollor räknas som angivet. `retime_cure` behåller spelaren eller börjar bota utan att ange någon. `stop_cure` avbryter botandet och tar också bort kopplingen.

För `piglin`, `piglin_brute` och `hoglin` kan `zombification` ange hur många tick som gått (0 till 300), immunitet eller båda. `running` beror på biomen vid varelsens fötter, AI och immunitet. Vid 300 utlöses omvandlingen vid nästa tick som uppfyller villkoren. En säker biom eller immunitet nollställer räknaren vid nästa AI-tick.

## Tidtagare för varelser {#mob-timers}

`calcite.mob_timers` följer samma regler för `live`-åtkomst och skydd som omvandlingar. Alla valda fält uppdateras direkt i en enda ändring. Anropet returnerar bara `true` om något ändras. Exemplet släcker en stubin som tänts för hand och nollställer tiden som gått.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_timers.{CreeperFuse, FuseEdit}

pub fn adjust_fuse(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let fuse = try CreeperFuse.read(ctx, entity)
    if not fuse.ignited { return false }
    let edit = FuseEdit { elapsed: some(0), ignited: some(false) }
    return try edit.apply(ctx, entity)
}
```

Om du bara stänger av `ignited` börjar creepern krympa. AI kan få den att svälla igen. Stubinen brinner även med AI avstängd. Explosionen utlöses vid ett vanligt tick. `elapsed` får inte överstiga det nya värdet på `duration` (1 till 32767 tick). Varken förloppet eller riktningen sparas. Klienterna får inte veta förloppet eller längden, så svällningen de visar kan skilja sig från en ändrad stubin. En laddning fördubblar grundradien (0 till 64).

Ange `none` i `MobTimer.limit_vex` för att ta bort livstidsgränsen. `age_endermite` anger hur många tick en endermite har levt. Bara beständighet pausar räknaren. Vid 2400 tas varelsen bort vid nästa tick även om den är beständig eller har AI avstängd. I `cooldown_allay` hindrar -1 kopiering och 0 tillåter det. `reset_allay` ställer in väntetiden på 6000 tick.

Använd `BeeTimers.read` och `BeeEdit` för bin. Om du sätter `nectar` till `true` nollställs `without_nectar`. Värdet får inte vara positivt om biet har nektar. När du nollställer `anger_ticks` upphör ilskan, och ett bi med AI släpper sitt mål vid nästa tick. AI kan göra biet argt igen. `since_sting` sparas inte. Med AI avstängd pausas räknarna för tid sedan sticket och tid utan nektar. Väntetiden vid kupan fortsätter att minska. Om ilskan varar mer än noll tick måste även sluttiden i spelet vara positiv och få plats i en `i64`.

| SDK-typ | Läs | Ändra |
| --- | --- | --- |
| `CreeperFuse` | `live_creeper_fuse` | `live_creeper_fuse_edit` |
| `MobTimer` | `live_mob_timer` | `live_mob_timer_set` |
| `BeeTimers` | `live_bee_timers` | `live_bee_timers_edit` |

## Mobbars tillstånd {#mob-states}

Från och med API 1.175 kan `calcite.mob_states` läsa och ändra vad mobbar håller på med. Åtkomst och skydd fungerar som för [tidtagare](#mob-timers). En ändring verkar direkt, som om mobbens egen AI hade gjort den. Med AI på kan nästa tick ändra den igen. En mobb med `NoAI` behåller sin ställning, men dess räknare går vidare. I det här exemplet sätter sig en panda och nyser ungefär en halv sekund senare.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_states.{PandaEdit, PandaState}

pub fn sneeze_soon(ctx: LiveCtx, panda: Entity) ! AbiError {
    let now = try PandaState.read(ctx, panda)
    if now.rolling or now.sneezing { return }
    let edit = PandaEdit { sitting: some(true), sneezing: some(true), sneeze_ticks: some(10) }
    try edit.apply(ctx, panda)
}
```

`PandaEdit` och `FoxEdit` ändrar bara de fält du väljer. Ge `MobState` en `LIVE_FIELD_*` från tabellen. `MobState.turn(ctx, cat, LIVE_FIELD_LYING, true)` får till exempel en katt att lägga sig. `is_on` läser om något är på, och `count` läser ett tal.

| Mobb | Läsa och ändra | Bara läsa |
| --- | --- | --- |
| Panda | `PandaState`, `PandaEdit` | |
| Räv | `FoxState`, `FoxEdit` | |
| Sniffer | `SnifferState` | |
| Koppargolem | `GolemState` | `LIVE_FIELD_SHEARABLE` |
| Lama | `Caravan` | `LIVE_FIELD_MAX_TEMPER` |
| Allay | `AllayDance` | |
| Fladdermus | `bat_flight`, `fly_bat`, `LIVE_FIELD_RESTING` | |
| Delfin | `dolphin_treasure`, `lead_dolphin` | |
| Groda | `frog_tongue`, `aim_frog_tongue` | |
| Katt | `LIVE_FIELD_LYING`, `LIVE_FIELD_HEAD_UP` | |
| Varg | `LIVE_FIELD_INTERESTED` | `LIVE_FIELD_WET` |
| Häst, åsna, mula, odöd häst | `LIVE_FIELD_REARING` | `LIVE_FIELD_MAX_TEMPER` |
| Isbjörn | `LIVE_FIELD_REARING` | |
| Kamel | `LIVE_FIELD_DASHING` | `LIVE_FIELD_MAX_TEMPER` |
| Nautilus | `LIVE_FIELD_DASHING` | |
| Axolotl | `LIVE_FIELD_PLAYING_DEAD` | |
| Strider | `LIVE_FIELD_SHIVERING` | |
| Sköldpadda | | `LIVE_FIELD_GOING_HOME`, `LIVE_FIELD_LAYING_EGG` |
| Torsk, lax, tropisk fisk | | `School` |
| Får, mooshroom, bogged, snögolem | | `LIVE_FIELD_SHEARABLE` |
| Svavelkub | | `LIVE_FIELD_SHEARABLE`, `LIVE_FIELD_CAN_EXPLODE` |
| Alla mobbar | `LIVE_FIELD_AGGRESSIVE` | `mob_target`, `LIVE_FIELD_GONE_IN_PEACEFUL` |
| Enderman | `LIVE_FIELD_SCREAMING`, `LIVE_FIELD_STARED_AT` | |
| Guardian | `Laser` | `LIVE_FIELD_MOVING` |
| Evoker | `Spell`, `wololo_target`, `set_wololo_target` | |
| Illusioner | `Spell` | |
| Häxa | `LIVE_FIELD_DRINKING_TICKS` | `LIVE_FIELD_DRINKING` |
| Häxa, illagers, ravager | `LIVE_FIELD_CELEBRATING`, `LIVE_FIELD_TICKS_OUTSIDE_RAID` | |
| Piglin | `dance_piglin`, `stop_piglin`, `LIVE_FIELD_DANCE_TICKS`, `LIVE_FIELD_CHARGING` | |
| Pillager, vex, ghast | `LIVE_FIELD_CHARGING` | |
| Wither | `WitherHead`, `LIVE_FIELD_PORTALS` | |
| Creaking | | `LIVE_FIELD_ACTIVE` |

En panda slutar rulla efter 32 tick och äter bara medan den sitter och håller i något. En räv med AI och utan ett levande mål slutar huka sig och lägga huvudet på sned vid nästa tick. En axolotl med AI spelar död i 200 tick. En häst står kvar på bakbenen tills du stänger av `LIVE_FIELD_REARING`, någon sätter sig på den eller den stegrar sig av sig själv. När du slår på `LIVE_FIELD_DASHING` börjar väntetiden, men djuret får ingen knuff. Den ger du med `live_entity_motion`. Med `SnifferState.Digging` kommer ett frö efter 120 tick. `GolemState` rör bara en koppargolems armar, inte föremålen.

För att dansa behöver en allay sin AI och en jukebox mindre än 10 block bort. Jukeboxen behöver inte spela. `AllayDance.start` ger `bad_argument` för alla andra block och `conflict` för en allay utan AI eller i panik. Allayen slutar av sig själv när jukeboxen slutar spela, förstörs eller är för långt bort.

`Caravan.join` tar en lama ur dess karavan och ställer den direkt bakom en annan. Du får `conflict` om det redan står en lama där och `bad_argument` om karavanen skulle bli en ring. Om någon av lamorna som ändras är skyddad händer ingenting. En lama börjar inte gå av att ansluta. En som redan följer en karavan går vidare bakom den nya så länge den främsta laman är kopplad.

En fladdermus väljer ofta ett annat block av sig själv, så anropa `fly_bat` varje tick för att leda den. `aim_frog_tongue` riktar bara tungan och äter ingenting. En delfin som får mat letar efter en ny skatt när den ger sig av.

En guardians anfall räknas från -10. Lasern slås på vid 0 och träffar vid 80, eller vid 60 för en elder guardian. `Laser.set_ticks` flyttar anfallet framåt eller bakåt, och `Laser.turn` visar eller döljer bara lasern. Utan ett mål ger det `conflict` att ställa in tickarna eller slå på lasern. `LIVE_FIELD_DRINKING_TICKS` för en häxa kan bara ändras medan den dricker.

`Spell.show` höjer en illagers armar i trollformelns färg och kastar ingenting. `set_wololo_target` tar ett levande får och räknas bara medan evokern kastar den trollformeln. En piglin slutar dansa tidigare om den hittar något att slåss mot. Sidohuvudena på en wither skjuter på den du riktar dem mot så länge den syns inom 30 block. Det mittersta huvudet går tillbaka till witherns eget mål vid nästa tick.

`mob_target` ger none för ett mål som mobben inte längre kan anfalla, som en spelare som har bytt till kreativt läge. En wither går bara genom portaler när du har slagit på `LIVE_FIELD_PORTALS`. Det sparas inte, så det är av igen när withern kommer ut på andra sidan.

## Anrop {#calls}

Varje anrop som tar en entitet kan också misslyckas med `stale_handle` för en som är borta och `bad_handle` för ett handtag som inte är en entitets. Anropen som ändrar något kräver `world_write`, och en entitet som ett anrop spawnar kan ändras senare i samma anrop.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `entity_snapshot(entity)` | Läser entiteten, som ovan. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Läser aktuell källa och valfri stapel. | `out_of_region`, `bad_argument` för andra typer, `unsupported` eller `wrong_phase` när anropet saknar åtkomst till vyn, `budget_exceeded` över 1 MiB. Anropet ger `conflict` om en annan tråd har hand om entiteten. |
| `entities_in_box(world, box)` | Spelare i anslutningsordning, sedan icke-spelare i ordning efter entitets-id. | `out_of_region` där någon av lådans chunkar ligger utanför regionen. `bad_argument` för en låda som är vänd åt fel håll eller över 1024 chunkar. `stale_handle` för en värld som inte är inläst. |
| `entity_filter(spec)` | Filtret för det som `spec` ber om, ett NBT-compound med `types`, `type_tag` och `category`, alla valfria. Samma `spec` ger alltid samma filter. [`@entity_filter`](events.md#entity-filters) anropar det. | `bad_argument` för en okänd nyckel eller kategori eller ett värde av fel typ. `bad_layout` för byte som inte är ett NBT-compound. `budget_exceeded` vid fler än 64 filter i en plugin. `not_found` efter laddningen för ett filter som pluginen aldrig skapade. |
| `entity_matches(entity, filter)` | Om en entitet, spelare eller inte, går igenom ett filter. | `bad_handle` eller `stale_handle` för ett filter som inte är pluginens. `out_of_region`. |
| `entity_spawn(world, kind, at, nbt)` | Ställer en framkallning i kö i den här regionen, som `/summon` gör, och returnerar dess handtag. `nbt` är ett NBT-compound med extra data, eller tomt. | `denied` för en typ som inte kan framkallas, eller en som den fredliga svårighetsgraden inte tillåter. `bad_argument` för en position utanför världen, `nbt` med `Passengers` eller en tagg som inte är ett compound. `bad_layout` för bytes som inte är en enda NBT-tagg. `bad_handle` för en `kind` som inte är en entitetstyp. `stale_handle` för en värld som inte är inläst. `out_of_region`. `wrong_phase` i ett `mob_ai`-anrop, och i en `"player_death"`-hanterare när dödsfallet sker under entiteternas tick. |
| `entity_remove(entity)` | Tar bort en icke-spelare utan att döda den eller släppa föremål. | `denied` för en spelare. `out_of_region`. |
| `entity_teleport(entity, to)` | Teleporterar en lokal entitet. En spelares teleport ut ur regionen passerar genom barriären. | `bad_argument` för en position utanför världen eller en vinkel som inte är ändlig. `bad_handle` eller `stale_handle` för världen. `denied` i en `"player_teleport"`-hanterare. `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | Sätter hastigheten, i block per tick. | `bad_argument` för en axel som inte är ändlig eller är över 10 åt någotdera hållet. `out_of_region`. |
| `entity_swing(entity, hand, kind, duration, to_self)` | Köar en sving utan att nollställa anfallsstyrkan. Huvudhanden är 0 och den andra är 1. Typ 0 utan rörelse, 1 för slag, 2 för stick. Tid i tick. Använd `to_self` så att även spelaren ser rörelsen. Anropet lyckas utan sving under första halvan av en tidigare sving, eller om föremålet i spelarens hand inte kan svingas. En sving kan inte avslutas i förtid, så en lång döljer entitetens andra svingar under halva sin tid. | `bad_argument` om entiteten inte är levande, handen eller typen är okänd eller tiden är negativ. `out_of_region`. |
| `projectile_hit_entity(projectile, target, use_point, at)` | Ber en projektil träffa en annan entitet. Före `projectile_hit` kontrollerar servern båda entiteterna, deras chunkar, regionen och skyddet på nytt. Om träffen avbryts passerar projektilen målet. Inget händer när projektilen inte kunde ha träffat målet i luften: ett föremål eller en markör, en spelare som ägaren inte får skada, en pil som sitter fast i ett block eller en treudd som redan har gjort sin skada. Punkten anger var spelhändelsen för nedslaget sker utan att flytta projektilen eller ge den ett extra tidssteg. | `bad_argument` om det inte är en projektil, om den träffar sig själv eller om punkten är ogiltig. `out_of_region` för olika världar eller en punkt utanför regionen. |
| `entity_damage(entity, amount, source, attacker)` | Tilldelar skada enligt serverns skaderegler, som `/damage` gör. `source` är en skadetyp och `attacker` en mobb i den här regionen, eller nollhandtaget för ingen. Ingen spelare krediteras, fast en mobb som en spelare skadade under de senaste 100 tickarna räknas ändå som spelarens dödande. | `bad_argument` för en mängd som är negativ eller inte ändlig, en `source` som inte är en skadetyp, eller en anfallare som är en spelare eller ett tämjt djur med en ägare. `out_of_region`. |
| `entity_damage_with(entity, amount, source, context)` | Köar en träff med `DamageSource`. Sätt `damage_type` till skadetypens handtag. Ange direkt entitet i `direct`, angriparen i `attacker` och position med flagga 512. Övriga flaggor och `reserved` måste vara noll. Skicka en sammansatt NBT-tagg i nätverksformat på högst 4096 byte. Träffen räknas även om `direct` eller `attacker` är borta då, som en snöboll efter sin egen träff. API 1.128. | `bad_argument` för ogiltig källa, mängd eller längd. `bad_layout` för ogiltig NBT. `out_of_region`. Inte tillgängligt under mobbens egen tur. |
| `entity_hurt_animation(entity, yaw, viewer, to_self)` | Köar en synlig träff utan skada eller knuff. Välj en mottagare per anrop eller använd `none` för alla spelare som följer entiteten. Spelare följer inte sig själva, så slå på `to_self` för att visa träffen även för den träffade spelaren. `yaw` är riktningen som träffen kommer från, i grader medurs från rakt fram. Den lutar den träffade spelarens kamera, och alla andra ser samma animation oavsett vinkel. | `bad_argument` om entiteten inte är levande eller vinkeln inte är ändlig. `stale_handle` för en mottagare som har lämnat eller är död. `out_of_region` om entiteten eller mottagaren är utanför regionen. |
| `entity_heal(entity, amount)` | Läker upp till maximal hälsa. | `bad_argument` för en mängd som är negativ eller inte ändlig. `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Lägger till en mobbeffekt. `duration` är tickar, eller -1 för utan slut. `flags`: 1 omgivningseffekt, 2 visa partiklar, 4 visa ikonen. | `bad_argument` för en varaktighet på 0 eller under -1, en förstärkare utanför 0 till 255 eller en annan flagga. `out_of_region`. |
| `entity_remove_effect(entity, effect)` | Tar bort en mobbeffekt. | `bad_argument` för något som inte är en mobbeffekt. `out_of_region`. |
| `entity_nbt_read(entity)` | Entitetens NBT, som `/data get entity` visar den. | `out_of_region`. `budget_exceeded` över 1 MiB. |
| `entity_nbt_merge(entity, nbt)` | Slår ihop NBT med entiteten, som `/data merge entity` gör. | `denied` för en spelare. `bad_layout` för bytes som inte är en enda NBT-tagg, `bad_argument` för en som inte är ett compound. `out_of_region`. `budget_exceeded` över 1 MiB. |
| `entity_nbt_remove(entity, name)` | Tar bort ett fält när ändringen genomförs. `CustomName` tar till exempel bort namnet. Punkter ingår i namnet. Om fältet saknas händer inget. Entiteten kan skriva ett standardvärde nästa gång den sparas. Tar du bort `Item` från ett tappat föremål försvinner det. | `denied` för en spelare eller för `id`, `UUID` eller `Pos`. `bad_argument` om namnet är tomt eller längre än 65535 byte. `out_of_region`. |

Ändringarna returnerar också `wrong_phase` där ett anrop inte kan ändra entiteter, som i en behörighetskontroll. I ett `"mob_ai"`-anrop fungerar de som gäller en entitet som redan finns bara på mobben som agerar ([Mobb-AI](providers.md#mob-ai)).

Läsningar inkluderar spelares NBT och egna entiteters bevarade nycklar. Sammanslagningar bevarar entitetens UUID och kan, liksom kommandot, inte ändra spelare. Selektorer godtar registrerade typer, till exempel `@e[type=my_plugin:wisp]`. En bevarad nyckel med samma namn som en egen dataplats ger den platsens värde om den matchar platsens codec.

Den här pluginen får varje mobb inom 8 block från en klocka att glöda när en spelare klickar på klockan:

```calx
import calcite.{AbiError, BlockBox, BlockPos, Entity, REGISTRY_MOB_EFFECT, RegionCtx, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "bellglow", name: "Bell glow", version: "0.1.0")
pub struct BellGlow {
    ring: Ring
}

const LIVING: u32 = 64
const PLAYER: u32 = 128

@on("player_interact_block")
pub fn ring(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let here = try ctx.player_location(player)
    let world = World { raw: here.world }
    let clicked = try ctx.block_state_name(try ctx.block_get(world, at))
    if not clicked.starts_with("minecraft:bell") { return }
    let glowing = try ctx.id_resolve(REGISTRY_MOB_EFFECT, String("minecraft:glowing"))
    let box = BlockBox { min_x: at.x - 8, min_y: at.y - 8, min_z: at.z - 8, max_x: at.x + 8, max_y: at.y + 8, max_z: at.z + 8 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & LIVING == 0 or near.flags & PLAYER != 0 { continue }
        try ctx.entity_add_effect(Entity { raw: near.entity }, glowing, 200, 0, 0)
    }
}
```

Den kräver `events` och `world_write`. Nära kanten av en region kan lådan nå utanför den, och då misslyckas `entities_in_box` med `out_of_region`.

## Entitetsmallar {#entity-templates}

`EntityTemplate.parse(ctx, text)` läser upp till 64 KiB SNBT med högst 64 nivåers nästling. Använd `EntityTemplate.from_nbt(ctx, tag)` om du redan har en sammansatt tagg. Båda slår upp strängen `id` som en entitetstyp. `id()` ger det fullständiga namnet och `nbt()` ger en ny kopia. Du kan spara mallen mellan anrop.

```calx
import calcite.{AbiError, Entity, RegionCtx, Vec3, World}
import calcite.entity_templates.{EntityTemplate}

pub fn pig(ctx: RegionCtx, world: World, at: Vec3) -> Entity ! AbiError {
    let pet = try EntityTemplate.parse(ctx, #"{id:pig,Tags:['pet']}"#)
    return try pet.spawn(ctx, world, at)
}
```

Ange positionen när entiteten skapas. Mallar avvisar `Pos`, `leash` och `RaidId` på rotnivå och reserverar `UUID`, `UUIDMost`, `UUIDLeast`, `Passengers`, `Riding` och `RootVehicle` på alla nivåer, även i egna data. Andra referenser, som en ägare, ett lag eller hjärnans minnen, kopieras som de är.

`spawn` slår upp namnet på nytt och anropar `entity_spawn` i en region, eller på servern med `whole_world`. Det kräver `world_write`. Om du bara anger ett ID används de vanliga standardvärdena. Vid inläsningen kontrolleras inte om typen kan framkallas. Varje godkänd begäran reserverar ett nytt handtag. Världen kan fortfarande neka att entiteten skapas efter anropet.

## Visnings- och interaktionsentiteter {#displays-and-interactions}

`calcite.displays` ändrar sparade entiteter för alla som ser dem. Använd `RegionCtx` eller `ServerCtx` med `whole_world`. Att skapa och ändra entiteter kräver `world_write` och ändringarna träder i kraft när steget tar slut. Använd ett virtuellt objekt om bara en spelare ska se det.

`DisplayState.read` ger transformationen, ljuset och innehållet. Visningsentitetens bredd och höjd styr när klienten slutar rita den. För en interaktion ändrar måtten träffytan. `Interaction.read` ger även det senaste angreppet och den senaste användningen om de finns, båda med spelarens UUID och tidpunkten i speltick.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayContent, DisplayEdit, DisplayState, InteractionEdit}
import calcite.kit.{Text}

pub fn label(ctx: RegionCtx, panel: Entity, button: Entity, name: String) ! AbiError {
    let current = try DisplayState.read(ctx, panel)
    let DisplayContent.Text(_, previous) = current.content else return
    var style = previous.copy()
    style.shadow = true
    try DisplayEdit { text: some(Text.plain(name)), style: some(style) }.apply(ctx, panel, 0)
    try InteractionEdit { response: some(true) }.apply(ctx, button)
}
```

Det sista argumentet till `DisplayEdit.apply` anger en ny fördröjning i tick innan interpoleringen börjar. Servern skickar den till alla som ser entiteten men sparar den inte. `teleport_duration` tar 0 till 59 tick. `Brightness` anger blockljus och himmelsljus från 0 till 15 vardera. `clear_brightness` tar bort inställningen, så att världen lyser upp entiteten igen. Redigeraren avvisar negativa mått och varaktigheter, transformationer med icke-ändliga värden och rotationskvaternioner med längden noll.

`DisplayEdit.update` använder `entity_display_update` för att köa inställningar för en befintlig visningsentitet utan att läsa in innehållet igen. Det kräver `world_write`. Exemplet returnerar den tidigare startfördröjningen och ersätter transformationen med skalfaktorn 2 längs alla axlar.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayEdit, interpolation_delay}

pub fn resize_display(ctx: RegionCtx, panel: Entity) -> i32 ! AbiError {
    let previous = try interpolation_delay(ctx, panel)
    let matrix: [f32; 16] = [
        2.0, 0.0, 0.0, 0.0,
        0.0, 2.0, 0.0, 0.0,
        0.0, 0.0, 2.0, 0.0,
        0.0, 0.0, 0.0, 1.0,
    ]
    let edit = DisplayEdit { interpolation_duration: some(10) }
    try edit.update(ctx, panel, some(0), some(matrix))
    return previous
}
```

Ange minst en inställning. Utelämna `text`, `block`, `style` och `item_display`. Om du använder `matrix` anger du 16 `f32`-värden rad för rad och utelämnar `transformation`. Använd `clear_brightness` för att återgå till världens ljus och sätt `glow_color_override` till `some(-1)` för att ta bort den valda glödfärgen.

`interpolation_delay` anropar `entity_display_delay` för att läsa den startfördröjning servern registrerat, i tick med tecken. Den visar inte hur mycket tid som återstår på klienten. Om du utelämnar `start_interpolation` behåller klienten starttiden. Då påverkar ändringar av `width`, `height`, `view_range`, `glow_color_override` och `teleport_duration` inte en pågående animation. Ändrar du transformationen, `billboard`, `brightness`, skugginställningarna eller `interpolation_duration` hoppar animationen. Om du vill ändra dem under animationen anger du `some(0)` som fördröjning och sätter `interpolation_duration` till antalet tick som återstår. `DisplayEdit.update` fungerar också på en visningsentitet som samma anrop har skapat, eller en som en `entity_spawn`-hanterare får veta om. Anger du en fördröjning startar interpoleringen om även om du anger noll igen. När du har angett `teleport_duration` väntar du på nästa spårningsuppdatering innan du flyttar visningsentiteten.

`entity_display_update` tar en namnlös sammansatt NBT-tagg på högst 4096 byte. Använd fältnamnen från sparade data och vid behov heltalet `start_interpolation`. `interpolation_duration`, `teleport_duration` och `glow_color_override` är heltal. `billboard` är en sträng. `view_range`, `shadow_radius`, `shadow_strength`, `width` och `height` är ändliga, icke-negativa värden av typen float. För `brightness` skickar du en sammansatt tagg med heltalen `block` och `sky` eller bytevärdet `0b` för att ta bort inställningen. `transformation` tar en lista med 16 float-värden rad för rad eller en sammansatt tagg med fyra listor med float-värden. `translation` och `scale` har 3 värden var, `left_rotation` och `right_rotation` har 4 var.

Använd `DisplayEdit.spawn` med `DisplayKind.Item(some(stack))` för en `ItemEdit`. Senare ändringar kan byta `item_display` och behålla stapeln. Att slå samman föremålskomponenter ersätter inte säkert hela stapeln. För en blockvisning anger du ett uppslaget `BlockData`.

## För hela servern {#for-the-whole-server}

En plugin som har beviljats [`whole_world`](calling-the-host.md#the-whole-world) kan be om mer i sina anrop i serveromfånget: mer av vad en entitet är, och det mesta av det spelet gör med en. De här anropen tar en entitet i vilken värld som helst, även en spelare, och läser servern som den är just nu. På alla andra ställen returnerar de `wrong_phase`.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `entity_body(entity)` | Det entiteten är som dess sparade data inte säger, som ett NBT-compound, se nedan. | `stale_handle`. |
| `entity_attribute(entity, attribute)` | Ett attribut som ett NBT-compound: `base`, `value`, med alla modifierare, och `modifiers`, var och en med `id`, `amount` och `operation`. | `not_found` för ett som entiteten inte har. |
| `world_entities(world)` | En `EntitySnapshot` av varje entitet som är laddad i världen: spelare i anslutningsordning, sedan de andra i entitets-id-ordning. | `stale_handle` för en värld som inte är laddad. |
| `entity_act(entity, act, with)` | Gör en av [handlingarna](#acts) nedan med entiteten. | `bad_argument` för en handling som inte finns. `denied` för en entitet som `set_guards` skyddar. |
| `world_act(world, act, with)` | Gör en som gäller en värld. | `bad_argument`. |

`entity_act` och `world_act` kräver `world_write`. Det här kommandot tar två hjärtan från en spelare oavsett vad spelaren har på sig, och den som kör det är angriparen:

```calx
import calcite.{Player, ServerCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text, from_bytes, to_bytes}
import std.nbt.{Tag}

@plugin(id: "strike", name: "Strike", version: "0.1.0", api: "1.193")
pub struct StrikePlugin {
    strike: Strike
}

@command("strike")
pub fn strike(ctx: ServerCtx, src: Source, target: Player) -> Text ! Text {
    let me = src.player() else fail Text.plain("Only players can strike.")
    var with = LinkedMap<String, Tag>()
    with.insert(String("type"), Tag.String(String("minecraft:player_attack")))
    with.insert(String("amount"), Tag.Float(4.0f32))
    with.insert(String("final"), Tag.Float(4.0f32))
    with.insert(String("by"), Tag.Long(i64.wrap((try ctx.player_entity(me)).raw)))
    let answer = try ctx.entity_act(try ctx.player_entity(target), String("hurt"), to_bytes(Tag.Compound(with)))
    let name = try ctx.player_name(target)
    if let Tag.Compound(said) = try from_bytes(answer) {
        if let Tag.Byte(1) = said["dead"] { return Text.plain("{name} is dead.") }
    }
    return Text.plain("{name} was struck.")
}
```

### Vad en entitet är {#what-an-entity-is}

`entity_body` har de här nycklarna och utelämnar dem som inte gäller entiteten:

| Nyckel | Innehåller |
| --- | --- |
| `number` | Id:t den har i paket. |
| `box` | Dess gränslåda: det lägsta hörnets `x`, `y` och `z`, sedan det högstas. |
| `eyes` | Hur högt ögonen sitter över fötterna. |
| `pose` | Dess ställning, som `standing`. |
| `ticks` | Hur länge den har levt, i tickar. |
| `vehicle`, `passengers` | Vad den rider på och vad som rider på den, med UUID. |
| `target` | Vem en mobb är ute efter, med UUID. |
| `killer` | Spelaren som skadade den senast och skulle krediteras för dess död, med UUID. |
| `camera` | Vad en åskådare ser ut från, med UUID. |
| `item`, `hand`, `using`, `used` | Föremålet den använder, handen, 0 huvudhand och 1 andra handen, tickarna som är kvar och, för en spelare, tickarna som gått. |
| `last_damage`, `no_damage_ticks` | Hur hårt den skadades senast, och hur många tickar ett slag som inte är hårdare inte gör något. |
| `attack_ticks` | Tickarna sedan en spelare senast slog. Nästa slag är svagare om de är få. |
| `arrows`, `stingers` | Hur många som sitter i den. |
| `flags` | En lista över det som stämmer av `water`, `lava`, `rain`, `snow`, `bubbles`, `climbing`, `gliding`, `swimming`, `sneaking`, `sprinting`, `jumping`, `blocking`, `glowing` och `invisible`. |

### Handlingar {#acts}

En handling är ett ord och ett NBT-compound med det den behöver, vars nycklar kan utelämnas där inget annat sägs. En entitet i det är dess handtag som en long, `at` och `to` är listor med tre double-värden, `pos` är en int-array med tre tal och en text är en komponents NBT.

En handling görs direkt, efter det som anropet redan har köat för entiteter, så att det anropet läser härnäst har med resultatet. Den står kvar om anropet misslyckas senare, och plugins får inga händelser om den, förutom att det den skapade utlöser `"entity_coming"` när anropet är slut. Hanterar en annan plugin `"entity_damage"` väntar även `hurt` till dess, så att den kan stoppa det. Detsamma gör `break_block` om en annan plugin hanterar `"block_break"`. Med `after` i compoundet görs den när anropet är slut, och då får plugins händelser.

I en händelses hanterare är servern mitt i ett steg, så där görs en handling när steget är slut och svaret är `{later:1b}`. `"server_started"`, `"server_stopping"`, `"restart_handoff"` och `"player_join"` är undantag: där görs handlingar direkt. Det gäller även `break_block` i en `"block_break"` som fortfarande kan avbrytas, när inget annat plugin lyssnar på att block förstörs: det blocket går först. En native-plugins handlingar väntar alltid tills dess anrop är slut.

De här är för alla entiteter:

| Handling | Gör | Tar |
| --- | --- | --- |
| `set` | Ändrar dess sparade data. | `patch`, ett compound som slås ihop med dem, och `remove`, en lista över nycklar som tas bort först, så en nyckel i båda byts ut. För en spelare bara det spelet sparar utöver föremål, platser och förmågor, som `Health`, `Fire`, `Air`, `Tags` och `data`. Med `lasts` 1 finns det `set` ändrade hos en spelare kvar när spelaren återuppstår, liksom gång- och flyghastigheten och portalväntetiden. |
| `attribute` | Ändrar ett attribut. | `attribute` och en av `base`, ett double-värde, `reset`, `add`, en modifierares id med `amount` och `operation`, eller `remove`, en modifierares id. En modifierare som läggs till med `keep` 0 sparas inte. `register` ger entiteten ett attribut som dess typ inte har, med attributets eget standardvärde. Ett den har börjar om från början. Med `resend_health` 1 får en spelares klient hälsan, maten och erfarenheten igen under det ticket, en gång, även om inget har ändrats. |
| `hurt` | Tilldelar skada. Svarar med `hurt` och `dead`. | `amount`, `type`, en skadetyp, `by`, angriparen, `direct`, det som träffade, som en pil, och `at`, var det kom ifrån. `final` är det som dras av till slut, vad som än skyddar. Med `told` körs inte pluginens egna hanterare av `"entity_damage"`. |
| `kill` | Dödar den. Med `quiet` skadas den inte först, så pluginen får veta om döden men inte om någon skada. | `type`, och `quiet`, 0 eller 1. |
| `heal` | Ger den hälsa tillbaka. De andra pluginen tillfrågas först med `"entity_heal"` och kan ändra eller stoppa det. | `amount`, den högsta hälsa den kan ha, `most`, hälsan den har, `health`, när den varken är en mobb eller en spelare, och en `reason`, som annars är `plugin`. |
| `teleport` | Flyttar något som inte är en spelare. De andra pluginen tillfrågas först med `"entity_moved"` och kan skicka den någon annanstans eller stoppa det. `entity_teleport` flyttar den utan att fråga. | `to` som tre tal, `world`, `yaw` och `pitch`. |
| `effect`, `remove_effect` | Ger en mobbeffekt eller tar bort en. Svarar med `changed`. | `id`, `duration` i tickar, `amplifier` och `flags`, som i `entity_add_effect`. `remove_effect` utan `id` tar bort alla. Med `told` tillfrågas de andra pluginen först och kan stoppa det: `"player_effect_give"` för en spelare och `"effect_apply"` för en mobb. |
| `air` | Sätter hur mycket luft den har. De andra pluginen tillfrågas först med `"entity_air"` och kan ändra eller stoppa det. | `air`, i tickar. |
| `ride` | Sätter den på något eller får av den. Returnerar `conflict` där det inte går. | `on`, eller inget för att kliva av. Med `told` tillfrågas de andra pluginerna först med `"entity_mount"`, även om det den kliver på direkt efteråt, `next`. `leaves` hör till när en spelare kliver av. Är `leaves` handtaget till det de sitter på, och tas det bort i samma anrop, försvinner det först när de andra har fått veta det. Med `quiet` får ingen plugin höra om det. Med `free` kliver den bara på om den inte rider på något. `goes` är för en spelare som teleporteras direkt efter att ha klivit av. |
| `state` | Ändrar vad den håller på med. | `sneaking`, `sprinting`, `gliding`, `swimming`, `jumping`, `glowing`, `invisible` och en blixts `visual_only`, 0 eller 1, `no_physics` för att gå genom block, en spelare till sin nästa tick, `no_damage_ticks`, `last_damage`, `attack_ticks`, `arrows` och `stingers`, `velocity`, dess rörelse som en lista med tre tal, som ett slag lägger sin knuff till när den sätts i slagets händelse, och orden under [Tillstånd](#states). |
| `swing` | Svingar en hand. | `hand`, samt `kind` och `duration` som i `entity_swing`. |
| `raid` | Märker en angripare för en räd, eller för ingen. Den går inte med i någon våg, så rädens mätare och lista över angripare är som förut. En angripare som är i en våg lämnar den först. Ger `conflict` om den inte kan lämna den just nu. | `raid`, rädens nummer. Utan det är angriparen inte märkt för någon räd. |
| `sight_range` | Gör att den syns från så långt håll, så långt spelarens synfält räcker, tills dess chunk laddas ur. Utan `blocks` gäller typens avstånd igen. | `blocks`. |
| `event`, `animate`, `hurt_look` | Visar dem som ser den en entitetshändelse, en animation eller det röda rycket vid skada. | `event`, `action` eller `yaw`. |
| `by_default` | Om spelare ser den som ingen plugin har visat eller dolt den för, vilket sparas med den. Ger `changed`, UUID:n för spelarna som började eller slutade se den, i den ordning de gick med. | `on`, 0 eller 1. |
| `target`, `attack` | Får en mobb att ge sig på något eller slå det en gång. Med `attack` slår även en spelare till, enligt reglerna för ett eget klick men på vilket avstånd som helst. | `to`. Utan den släpper mobben sitt mål vid `target`. |
| `shoot` | Får en mob som skjuter eller kastar att göra det mot någon i sin nästa tur. | `entity`, och `power`, hur långt en båge är spänd, 1 om den utelämnas. |
| `blink` | Får en enderman att teleportera. Svarar med `moved`. | `entity`, för att komma nära någon, eller inget för någonstans inom 32 block. |
| `burst` | Får en kastad brygd eller en vindladdning att spricka där den är, och sedan är den borta. | |
| `arrows` | Anger hur många pilar som sitter i en mobb eller spelare. Med `told` tillfrågas de andra pluginen först med `"entity_act"`. Utan får inget plugin veta det. | `count` och `told`, 0 eller 1. |
| `hit` | Får en pil, något kastat, ett eldklot eller en fiskekrok att träffa en entitet, som om den hade flugit in i den. | `entity`, och `at`, var den träffas, tre tal, där projektilen är om den utelämnas. |
| `pull` | Drar det en fiskekrok har fångat mot den som kastade ut den. Avvisas om den inte har fångat något. | |
| `retrieve` | Får den som kastade ut en fiskekrok att dra in den. Svarar med `wear`, hur mycket det skulle slita på spöet, som inte slits av det. | `hand`, handen med spöet, 0 huvudhanden och 1 den andra, 0 om den utelämnas. |
| `explode` | Får en gruvvagn med TNT att explodera direkt. | `power`, hur kraftig explosionen är, 4 om den utelämnas. Eller `speed` i block per tick, för den explosion vagnen själv gör när den kör in i något så fort. |
| `sleep`, `wake` | Får en bybo att lägga sig i en säng, eller stiga upp. Svarar `slept` eller `woken`. | `pos`, sängens block. |
| `drink` | Får en häxa att dricka en brygd. | `item`. |
| `swallow`, `ignite_cube` | Får en svavelkub att svälja ett föremål, eller tänder blocket den bär. Svarar `did`. | `item`, eller `soon`, 1 för en kort stubin. |
| `disturb` | Får en warden som inte är arg på någon att gå och titta på ett block. | `pos`. |
| `rouse` | Får en creaking att vakna mot en spelare, eller stå still igen. | `entity`, eller ingenting. |
| `school` | Får en torsk, lax eller tropisk fisk att simma efter en annan, eller sluta med det. | `entity`, eller ingenting. |
| `walk` | Får en mobb att gå någonstans. | `to` och `speed`. Utan `to` stannar den. Svarar `goes`, om det finns en väg. |
| `look` | Får en mobb att titta någonstans. | `at`, och `turn` och `tilt`, hur många grader den vrider sig per tick och hur långt den lutar huvudet som mest. |
| `use` | Får den att använda det den håller i. | `do`, som är `start`, `stop` eller `finish`, `hand`, och `ticks`, hur länge det är kvar. |
| `wear` | Sliter på det den håller i eller har på sig, som när det används. | `amount` och `slot`: 0 huvudhand, 1 andra handen, 2 till 5 fötter till huvud, 6 kropp, 7 sadel. |
| `pickup` | Visar att den plockar upp ett föremål, som ligger kvar. | `entity`, föremålet, och `amount`. |
| `shear` | Klipper en mobb, som släpper det den skulle släppa. | |
| `zombify` | Gör en bybo till en zombiebybo. Svarar med dess `uuid`. | |
| `trades` | Ändrar vad en bybo säljer. Svarar med `added`, hur många byten den fick. | `do`, som är `restock`, `demand` för att bara räkna om priserna, `add` eller `levels`, och `amount`, hur många byten av nivån eller hur många nivåer upp. `make` får en bybo eller en vandrande handlare som ingen har frågat än att skapa det den säljer nu, och `added` är hur många byten det blev. |
| `memory` | Får hjärnan hos en mobb som har en att minnas något, eller glömma det. | `name`, som `minecraft:home`, `value` som sparade data har det, eller inget för att glömma, och `ticks`, hur länge den minns det, för gott när det utelämnas. |
| `combat` | Ändrar skadorna en spelare eller en mobb minns från striden den är i, som dödsmeddelandet görs av. | `reset`, 1 för att glömma alla, `entries`, de den ska ha i stället, och `add`, en till, var och en som `get_combat` har dem. |
| `goals_out` | Tar bort mål från en mobb så länge den är inläst: de med ett `name`, de som tar en av `controls`, eller alla. | `name`, som `get_goals` har det, och `controls`: 1 röra sig, 2 titta, 4 hoppa och 8 vem den är ute efter, summerade. Med `priority` bara de med den prioriteten. |
| `goal` | Håller en plats bland en mobbs mål åt ett som pluginen kör själv. Så länge det vill köra (`wants`) och har sina kontroller får inget mål med ett högre `priority`-tal dem. | `id`, ett tal som pluginen väljer, `priority`, `controls` och `wants`. `gone` ger upp platsen. `firm` hindrar andra från att ta kontrollerna medan det kör. Med ett `name` är det ett av Minecrafts egna, till exempel `PanicGoal`, som servern kör, gjort av `speed`, `interval`, `chance`, `distance`, `up`, `within`, `start`, `stop`, `area`, `radius`, `of` och ja eller nej i `level`, `checks_idle`, `follows_unseen`, `alerts` och `must_see`. `of` är en lista över sorterna det letar efter, `mobs` för alla. |
| `move` | Flyttar en mobb direkt, så långt blocken i vägen låter den. | `by`, tre decimaltal. |
| `travel` | Flyttar en mobb så som den rör sig i sitt tick, genom vatten och luft och uppför trappsteg, med sin `speed`. | `by`, tre decimaltal: i sidled, uppåt och framåt. |
| `jump` | Får en mobb att hoppa från marken så som dess art gör, var den än är. | |
| `run` | Kör en del av en mobbs tur nu, för ett plugin som håller dess AI avstängd med `NoAI` och flyttar den själv, med `travel` efteråt. | `part`: `navigation`, `moves`, `look`, `jump` eller `body`. Med `as` körs `moves` som `walking`, `flying` (`tilt` och `hovers`) eller `swimming` (`tilt`, `turn`, `in_water`, `out_of_water` och `held_up`), och `look` som `walking` eller `swimming` (`turn`), i stället för så som dess typ gör. |
| `gets_about` | Låter en mobb hitta vägen på ett annat sätt än dess typ gör, tills den läses in igen. Den släpper vägen den är på. | `way`: `ground`, `flying`, `swimming`, `amphibious` eller `climbing`. `costs`, vad stigtyperna kostar medan den letar efter en stig, till exempel `{walkable: 0.0f}`. `way` kan också vara `own`, sättet dess typ har. |
| `path_costs` | Ändrar vad stigtyperna kostar en mobb, tills den läses in igen. | `costs`, en compound med stigtyper, till exempel `water_border`, och flyttal. Under 0 håller den sig borta från dem. |

De här är för spelare:

| Handling | Gör | Tar |
| --- | --- | --- |
| `kick` | Kopplar från spelaren. | `reason`. |
| `say` | Säger något i chatten i spelarens namn, så plugins får veta det, med `by_plugin`. Klienter får det som ett meddelande utan avsändare, och det räknas aldrig som skräp. Med `told` tillfrågas inte pluginens egna hanterare av `"player_chat"`, och när inget annat plugin lyssnar sägs det innan anropet går vidare. | `text`, upp till 16 384 tecken, `told`, 0 eller 1, och med den `shown` och `excluded_recipients` så som händelsen har dem. |
| `unknown_command` | Säger till spelaren att kommandot de fick skriva inte finns eller bara är halvt. Med `told` tillfrågas inte pluginens egna hanterare av `"unknown_command"`, och de andra tillfrågas först. | `line`, utan `/`, `told`, 0 eller 1, och `message`, en textkomponent, så som `command_check` ger den i `unknown`. Utan den sägs inget. |
| `respawn` | Får en död spelare att återuppstå när anropet är klart. För att det ska ske under anropet använder du först `ask`: Det hittar platsen och svarar med `world`, `at`, `yaw`, `pitch`, `kind` och `missing` som `player_respawn` har dem, eller `later` om det måste vänta tills anropet är klart. Sedan placerar `go` spelaren där. Då tillfrågas inte din egen `player_respawn`-hanterare, bara andra plugins. | `ask` eller `go`. Med `go` även `world`, `at`, `yaw` och `pitch`, för att placera spelaren någon annanstans. |
| `respawn_point` | Sätter var spelaren återuppstår, eller glömmer det. Med `told` tillfrågas de andra pluginen först med `"player_spawn_set"`. | `pos`, `dimension`, `yaw`, `pitch`, `forced` och `told`. |
| `sleep`, `wake` | Lägger spelaren i en säng eller väcker spelaren. `sleep` svarar med `slept`. | `pos`, och `forced` för att sova vad klockan än är. |
| `sleep_ignored` | Låter natten gå utan spelaren. | `on`. |
| `open_sign` | Öppnar redigeraren för en skylt i spelarens värld, när anropet är klart. | `pos`, och `front`, 0 för baksidan. |
| `camera` | Får en åskådare att se ut från något. | `to`, eller inget för de egna ögonen. |
| `stat` | Sätter en statistik. | `kind`, `value` och `count`. |
| `cooldown` | Sätter hur länge ett föremål inte kan användas. | `group` och `ticks`. |
| `mend` | Lagar det spelaren har på sig med erfarenhet. Svarar med hur mycket som är kvar, `left`. | `amount`. |
| `active` | Räknas som något spelaren gjorde, för `player-idle-timeout`. | |
| `break_block` | Har sönder ett block med det spelaren håller i, som om de hade brutit det. Svarar `broke`. Med `told` tillfrågas inte pluginens egna hanterare av `"block_break"`, och när andra plugin lyssnar går blocket sönder när anropet är över, utan svar. Med `holds` hålls det som faller tillbaka i anropet: svaret har numret, `held`, och föremålen, `drops`, till `drop_held` eller slutet av anropet. Går blocket sönder efter anropet tillfrågas pluginens hanterare om det som faller då, med `told` i händelsen. Med `wears`, 0 eller 1, hålls även slitaget på verktyget tillbaka: svaret har det som `wear`, före förtrollningar, till `wear_held`. | `pos`, `told`, 0 eller 1, `holds`, 0 eller 1, och `freed`, 1 för att ha sönder det vad spelaren än håller i, när `get_break` säger att det är `refused`. `drops` och `xp` är vad pluginens egna hanterare gjorde av det, och kommer i stället för det blocket ger. |
| `drop_held` | Låter det som `break_block` höll tillbaka falla. Det som fortfarande hålls tillbaka när anropet är över faller som det var, även erfarenheten. | `held`, numret, och när det ska vara andra, `drops` och `drop_data` så som `"block_break"` har dem. |
| `wear_held` | Sliter verktyget för ett block som `break_block` hade sönder med `wears`, när pluginens egna hanterare har fått säga sitt. Andra plugin som lyssnar på slitage tillfrågas när anropet är över, och då slits det. Slitage som fortfarande hålls tillbaka då kommer efteråt. | `held`, numret, och `amount`, det som är kvar av slitaget, 0 för inget. |
| `view_distance` | Anger hur många chunkar bort spelaren får skickade, upp till vad servern skickar. | `chunks`, eller 0 för lika många som servern har. |
| `simulation_distance` | Anger hur många chunkar bort från spelaren världen tickar, oavsett serverns eget avstånd. | `chunks`, från 2 till 32, eller 0 för lika många som servern har. |
| `save` | Sparar spelaren nu. | |
| `commands` | Skickar spelaren kommandona igen. | |
| `show_slots` | Säger genast till spelarens klient vad som finns i platser i inventariet, som Paper gör när ett plugin sätter dem. Det som verkligen ändrats skickas en gång till efter anropet. Gör inget för ett plugin som inte följer Paper. | `slots`, en int-array: 0 till 40, 41 för kroppen, 42 för sadeln och -1 för muspekaren. Med `open` är det den öppna menyn som säger det, och inget skickas en gång till. |
| `hide` | Döljer en spelare eller en entitet för spelaren, eller visar den. Det varar tills pluginen försvinner, eller tills den som är dold lämnar eller laddas ur. Med ett namn i `by` räknas det för en plugin med det namnet, och ligger kvar när din plugin försvinner. Ger `changed`, om det ändrade vad spelaren ser. | `uuid`, `on` och eventuellt `by`. |
| `list` | Håller en spelare utanför spelarens spelarlista, eller sätter dit den. | `uuid` och `on`. |
| `tab_name`, `tab_order` | Sätter spelarens namn eller plats i spelarlistan. | `name` eller `order`. |
| `display_name` | Sätter namnet som chatten och andra pluginer visar spelaren med tills spelaren lämnar, eller utan `name` spelarens eget igen. | `name`, och `end`, `§`-koderna som en text slutar med. |
| `tab_text` | Sätter texten ovanför och under spelarlistan tills spelaren går, en för alla plugins. Saknas en av de två försvinner den, eller så står den kvar med `keep` 1, och en tom compound tar bort den. Med `again` skickas den bara en gång till, om den har satts precis så många gånger. Ger `count`, hur många gånger den har satts. | `header` och `footer`, `keep` och `again`. |
| `transfer` | Skickar spelaren till en annan server. | `host` och `port`. |
| `store_cookie` | Lämnar bytes hos klienten. | `key` och `value`, upp till 5120 bytes. |
| `completions` | Ändrar vad chatten föreslår för spelaren. | `action`, 0 lägg till, 1 ta bort och 2 sätt, och `words`. |
| `add_pack`, `remove_pack` | Erbjuder ett resurspaket eller tar bort ett. | `id`, `url`, `hash`, `required` och `prompt`. Utan `id` tas alla bort. |

De här gäller spelare som en plugin har skapat med `player_add` och som [inte har någon klient](players.md#players-without-a-client). `bad_argument` för alla andra spelare. Alla utom `leave` utförs när anropet är över, i samma ordning som det andra anropet ber om för spelaren, så plugins får händelserna för det som sker.

| Handling | Gör | Tar |
| --- | --- | --- |
| `tick` | En tick för spelaren, det som en klients anslutning ger de andra: spelaren rör sig, andas, äter och tar skada. Spelaren väntar medan den chunk hen är i inte är laddad. | Tangenterna som hålls ned: `forward` och `sideways`, flyttal från -1 till 1, där vänster är över 0, och `jump`, 0 eller 1. |
| `place` | Spelaren är någon annanstans i sin värld, eller vänd åt ett annat håll, och rör sig vidare som förut. Ingen händelse. | `at`, tre doubles, `yaw` och `pitch`. Det som utelämnas förblir som det är. |
| `options` | Det en klient skulle säga om sig själv. De chunks spelaren håller laddade beror på `view_distance`, 2 tills du sätter det, och på serverns eget. En ändring utlöser `"client_options"`. | `locale`, `view_distance`, `chat_visibility`: `full`, `system` eller `hidden`, `chat_colors`, `skin_parts`, en bit för varje, `main_hand`: `left` eller `right`, `text_filtering`, `server_listing` och `particles`: `all`, `decreased` eller `minimal`. Det som utelämnas förblir som det är. |
| `click` | Ett klick eller en tangent, som om det kom från spelarens klient: samma regler och samma händelser. En klient provar båda händerna på det den pekar på, och sedan utan mål, tills något händer. Be om alla i den ordningen, så hoppas de som kommer efter den första som gör något över. | `do`: `use_block`, `use_item`, `use_entity`, `attack`, `punch` för svingen som hör till, `dig` för att börja på ett block, `stop_digging`, `dug` när det är klart, `release` för att släppa det som används, till exempel en båge, `stop_using`, `swap_hands`, `drop`, `drop_all`, `stab`, eller `loaded`, eftersom inget annat räknas under de första tre sekunderna utan det. `pos` och `face` för ett block, `cursor`, punkten som klickas, räknat från blockets hörn eller entitetens fötter, `entity`, och `hand`, 1 för den andra handen. |
| `leave` | Spelaren lämnar och sparas. Inget sägs i chatten, men `"player_quit"` har meddelandet. Anropet hittar inte längre spelaren, och händelsen kommer i nästa tick. | |

Och de här ändrar bara vad spelarens klient visar, tills servern nästa gång skickar det som är rätt:

| Handling | Visar | Tar |
| --- | --- | --- |
| `show_block`, `show_blocks` | Andra block. | `pos` och `state`, eller `blocks`, en int-array med `x`, `y`, `z` och tillstånd för vart och ett. |
| `show_tile` | Andra data i en blockentitet. | `pos`, `type` och `data`. |
| `show_sign` | Redigeraren för en skylt som inte behöver finnas. Det spelaren skriver kommer tillbaka som `"sign_written"`. | `pos`, och `front`, 0 för baksidan. |
| `show_crack` | Ett block som bryts. | `pos`, `id`, ett tal för varje block som visas, och `stage`, 0 till 9. |
| `show_level_event` | En nivåhändelse. | `pos`, `event` och `data`, eller `record`, skivan som föremål där en händelse tar dess låt. |
| `show_map` | Det som är på en karta. | `map`, `scale`, `locked`, `icons`, var och en med `type`, `x`, `y`, `rotation` och kanske `name`, och `x`, `y`, `width`, `height` och `colors`, den del av bilden som ändras. |
| `show_experience` | En annan erfarenhetsmätare. | `progress`, `level` och `total`. |
| `show_health` | Andra hjärtan och annan mat, eller spelarens egna igen. | `health`, `food` och `saturation`. |
| `health_scale` | Full hälsa som så många poäng, två per hjärta, tills spelaren lämnar. | `scale` och `on`. |
| `compass` | En annan plats för kompasser att peka mot. | `pos`, `dimension` och `yaw`. |
| `show_effect` | En effekt, eller med `gone` ingen. | `entity`, `id`, `amplifier`, `duration` och `flags`. |
| `show_event`, `show_hurt` | En entitetshändelse eller rycket vid skada. | `entity`, och `event` eller `yaw`. |
| `show_sound` | Ett ljud som följer en entitet. | `entity`, `sound`, dess ID, och om du vill `category`, numrerad som i `player_sound`, `volume`, `pitch` och `seed`. Med `at`, tre tal, stannar det på den platsen i stället. |
| `show_equipment` | Vad en entitet håller och har på sig. | `entity` och `slots`, ett compound med föremål. |
| `stop_sound` | Stoppar ljud. | `sound` och `category`. |
| `game_event` | En spelhändelse, som regn. | `event` och `param`. |

`world_act` har två som gör något: `explode`, med `at`, `power`, upp till 128, `fire`, `breaks`, 0 för att lämna blocken i fred, och `source`. Utan `source` släpper varje block som förstörs något. Med en avgör spelreglerna för TNT eller för mobbar, och explosionen skadar den inte om inte `hurts_source` är 1. Den andra, `save`, sparar alla världar som `save-all flush` gör, och filerna är färdigskrivna när anropet är klart. `forget_uuid`, med `name` för en värld som inte är öppen, tar bort det UUID som Paper sparade i dess mapp. Det kräver också `whole_world`. `put_player`, med `player`, ett UUID, och `data`, allt som `get_saved` ger, sparar det för en spelare som inte är online. Det kommer efter det som fortfarande sparas från när spelaren lämnade. Det servern har i filen för egen del, som föremål den ännu inte har lämnat tillbaka, förblir som det är i filen. Det misslyckas med `conflict` för en som är online eller på väg in, med `not_found` för en som aldrig har varit här, och med `bad_argument` om datan är en annan spelares eller en inloggning inte skulle kunna läsa den. Det kräver också `player_admin`.

### Uppslag {#looks}

En handling vars namn börjar med `get_` bara tittar och svarar med det den fann, även i en händelses hanterare. För en native-plugin returnerar de `wrong_phase`.

| Uppslag | Svarar | Tar |
| --- | --- | --- |
| `get_data` | Entitetens sparade data. | `keys`, en lista, för bara dem. |
| `get_state` | De av orden under [Tillstånd](#states) som den har. | `of`, en lista med ord. |
| `get_synced` | `values`, en byte-array för varje värde klienterna har av den: dess ID, 1 om det inte är standardvärdet eller 0, och sedan serialiserarens ID och värdet så som `set_entity_data` har dem. | |
| `get_sight_range` | Hur långt ifrån den syns, i block: `blocks` för sig själv, och `reach` med det som rider på den. Tomt när den inte spåras än. | |
| `get_path` | Vägen en mobb går, eller den den skulle hitta: `nodes`, en heltals-array med `x`, `y` och `z` för varje punkt, `next`, punkten den går mot, och `reached`, om den kommer ända fram. Tom när det inte finns någon. | `to` och `reach`, hur många block bort som är nära nog. |
| `get_goals` | `goals`, en compound för varje mål en mobb har: `name`, eller `id` för ett av pluginens egna, `priority`, `controls` och `running`. `targets` säger om det väljer vem mobben är ute efter. Bredvid dem `chooses`, om mål startar och slutar i nästa tick, vilket de gör i vartannat. | |
| `get_dig` | För en sniffer: `can`, om den får gräva där den är, eller `at`, ett block den skulle kunna gräva i, ett nytt varje gång och utelämnat när den inte hittar något. | `finds`, 1 för `at`. |
| `get_memory` | `value`, det en mobbs hjärna minns under ett namn, utelämnat när det är inget. | `name`. |
| `get_combat` | Striden en spelare eller en mobb är i. `entries` är skadorna, äldst först: `type`, en skadetyp, `cause` och `direct`, UUID:n för den som gjorde det och det som träffade, `amount`, `distance`, hur långt den hade fallit, och `fall`, vad den föll från: `generic`, `ladder`, `vines`, `weeping_vines`, `twisting_vines`, `scaffolding`, `other_climbable` eller `water`. `significant` är platsen för det värsta fallet bland dem, `hurting` och `fighting` om striden fortfarande pågår, och om den är mot någon, `duration`, hur många tickar den har varat, `last`, hur gammal den var vid senaste skadan, och `falling`, vad den skulle falla från nu. | `message`, för att även få det `message` döden skulle ha nu. |
| `get_reward` | `experience`, det en mobb skulle släppa nu. En del av det dras varje gång. | |
| `get_hangs` | 1, eller 0 om en tavla eller en ram skulle falla ner med detta ändrat. | `Facing` för en ram, `facing` eller `variant` för en tavla, så som de sparar dem. |
| `get_viewers` | `viewers`, UUID:n för spelarna vars klienter har den, och `by_default`. | |
| `get_guards` | `guards`, vad varje sorts skydd skulle dra av från en skada. | `type` och `amount`. |
| `get_sees` | 1, eller 0 där en plugin döljer något för spelaren. | `uuid`. |
| `get_client` | Vad servern vet om spelarens klient, som `brand`, `address`, `input` och `idle_ms`. `loaded` är 1 när den har världen runt spelaren. `made` finns, som 1, för en spelare som en plugin har skapat och som inte har någon klient. `display_name` och `display_end` finns med så länge en plugin kallar spelaren något annat, och med `only` satt till `display_name` svarar den bara med de två. `header` och `footer` är spelarlistans texter och `tab_count` hur många gånger de har satts, och med `only` satt till `tab_text` svarar den bara med dem. | `only`. |
| `get_respawn` | Var spelarens säng eller ankare skulle låta spelaren återuppstå: `dimension`, `at`, `yaw` och `pitch`. | |
| `get_break` | Vad som skulle hindra spelaren från att ha sönder ett block, vart och ett med 1 och bara när det gäller: `refused`, att det spelaren håller i inte kan i kreativt läge, som ett svärd, `stays`, att bara spelledare får, och `barred`, spelläget de är i. Med `xp` även hur mycket erfarenhet blocket ger, `xp`, funnet genom ett prov när inget hindrar spelaren, blocket kan ge någon och servern inte är mitt i ett steg. Med `drops`, i en `"block_break"`, även vad händelsens eget block ger nu, `drops`, när spelaren håller i något annat än förut, som när andra block som gick sönder i den händelsen förbrukade verktyget. | `pos`, samt `xp` och `drops`, 0 eller 1. |
| `get_stat`, `get_cooldown` | `count` eller `ticks`. | `kind` och `value`, eller `group`. |

Och för en värld, med `world_act`:

| Uppslag | Svarar | Tar |
| --- | --- | --- |
| `get_ray` | Det första blocket en linje träffar: `at`, `block` och `face`. | `from`, `to`, `solid`, 1 för bara det som är i vägen för rörelse, och `fluids`, 1 för källor och 2 för alla. |
| `get_near` | `entities`, handtagen för det som är i en låda, och `boxes`, sex double-värden för vart och ett. | `box`, sex double-värden. |
| `get_structure` | ID:t för den närmaste strukturen, `found`, och var den är, `at`, eller inget. | `pos`, `of`, en lista med struktur-ID:n, `radius`, hur många av rutorna den placeras i det ska letas utåt, 100 om den utelämnas, och `unexplored`, 1 för en som ingen utforskarkarta har lett till än. |
| `get_biome` | ID:t för det närmaste biomet, `found`, och var det är, `at`, eller inget. | `pos`, `of`, en lista med biom-ID:n, `radius` i block, och stegen det letas i, `across` och `up`, 32 och 64 om de utelämnas. |
| `get_biome` med `natural` | Vad världens egen generator säger, vad dess chunkar än har: `found`, ID:t för biomet på en plats för `biome` eller en lista över alla den kan göra för `all`, eller `climate`, temperaturen, fuktigheten, kontinentaliteten, erosionen, djupet och märkligheten på en plats i tiotusendelar. För `block` är det hur ett block är utan att dess chunk laddas: biomet som `found`, var cellen på fyra block som har det biomet börjar som `at`, `temperature` och `downfall`, och himlens `light`. | `natural`, en av `biome`, `all`, `climate` och `block`, `pos` för en plats, och för `block` även `of`, en lista med ett biom-ID, för att få klimatet i det biomet. |
| `get_poi` | Typerna för intressepunkterna runt omkring, `found`, och var var och en är, `at`. | `pos`, `of`, en lista med typ-ID:n, `radius` i block, högst 4096, och `taken`, 0 för dem med plats kvar och 1 för dem någon håller. |
| `get_attributes` | `attributes`, attributen som entiteter av en typ börjar med, vart och ett med sitt grundvärde. | `of`, typens ID. |
| `get_burn` | Hur många `ticks` ett föremål brinner som bränsle, 0 för ett som inte brinner. En masugn eller en rökugn förbrukar det snabbare. | `item`, föremålet. |
| `get_left` | Vad en entitet var när den försvann från världen: det den sparade som `data`, dess `box`, hur högt dess `eyes` sitter och hur många `ticks` den fanns. Ingenting för en som inte sparats: servern behåller de senaste få tusen som en plugin frågat om, och bara medan en plugin som följer Paper körs. | `entity`, handtaget den hade. |
| `get_synced_type` | `values`, det klienterna har av en mobb av en typ när den skapas, så som `get_synced` har dem. | `of`, typens ID. |
| `get_path_type` | Vad en plats är för en mobb som går, `type`: Minecrafts namn på den med små bokstäver, som `walkable`. | `pos`. |
| `get_saved` | En spelares sparade `data`, en statistiks `count`, eller när spelaren först kom, lämnade förra gången, senast loggade in och senast sågs. Spelaren behöver inte vara ansluten. Med `stored` 1 är `data` det som står i filen även för en som är online, med det som fortfarande är på väg att sparas, och inte det spelaren har nu. | `uuid`, och `kind` och `value`, eller `times`. |
| `get_player_entity` | `entity` för en spelare. Till skillnad från `player_entity` svarar det också för den som har dött och inte återuppstått än. Attributen och datan kan fortfarande läsas. | `player`. |

### Tillstånd {#states}

Handlingen `state` ändrar de här orden och uppslaget `get_state` läser dem. De sparas inte, utom `aware`, `burns_in_day`, `goes_in_peaceful`, `most_air`, `freeze_locked`, `friction`, `ticks_itself`, `stays_invisible`: när ett av dem har ändrats sparas entiteten med det, under namnet Paper har för det, som `Bukkit.Aware`. Ett ord som entiteten inte har förbises, och uppslaget utelämnar det. En spelare som återuppstår behåller `most_air`, `freeze_locked`, `collides`, `most_no_damage_ticks`, `affects_spawning`, `flying_fall_damage`, `stays_invisible`.

Ja eller nej är 1 eller 0. En annan entitet är sitt handtag i handlingen, eller 0 för ingen, och sitt UUID i uppslaget, som utelämnar ordet när det inte finns någon.

| För | Ord |
| --- | --- |
| Spelare | `ticks`, hur länge de har varit här. `exp_ticks`, hur länge tills de kan plocka upp erfarenhet igen. `affects_spawning`, 0 för att inget ska dyka upp för deras skull. `flying_fall_damage`, 1 för att fall ska skada dem även om de får flyga, -1 tills en plugin ställer in det. `floating_ticks`, hur länge de har hängt i luften, vilket de kopplas från för. `full_regen_every`, hur många tick det går mellan det som läker någon som är mätt, vanligtvis 10, `regen_every`, detsamma för en som inte är helt mätt, vanligtvis 80, och `starve_every`, hur många tills hungern skadar dem igen, vanligtvis 80. `hurt_yaw`, från vilket håll det senaste slaget kom, i grader från dit de tittade. Bara för läsning: `view_chunks`, det `view_distance` satte, och `simulation_chunks`, det `simulation_distance` satte. `sent_chunks`, också bara för läsning, är de chunkar som deras klient har, var och en som `z << 32 \| (x & 0xffffffff)`. |
| Spelare, mobbar, rustningsställ | `most_air`, hur många tickar den kan hålla andan. `collides`, 0 för att andra inte ska knuffa den och projektiler ska flyga genom den. `most_no_damage_ticks`, det som `no_damage_ticks` börjar på efter ett slag, vanligen 20. `pose_locked` och `freeze_locked`, 1 för att hålla ställningen, eller hur frusen den är, som den är. `stays_invisible`, 1 för att den ska förbli osynlig vad effekterna och spelläget än säger, när `invisible` har gjort den osynlig. Bara för ändring: `stance`, ställningens nummer. `exempt`, en lista med UUID:n som `collides` gäller tvärtom för. Bara för läsning: `slots`, vilka utrustningsplatser den kan använda just nu, hopräknade: huvudhand 1, andra handen 2, fötter 4, ben 8, bröst 16, huvud 32, kropp 64, sadel 128. |
| Alla utom spelare | `ticks`, hur länge den har levt. `saved`, 0 för att hålla den utanför världens sparning. `no_physics`, 1 för att släppa den genom block. `incendiary`, om explosionen lämnar eld, utelämnat tills en plugin sätter det. `blast_power`, hur stark ett eldklots eller en witherskalles explosion är, utelämnat tills en plugin sätter det. `shot_from`, dispensern den kom ut ur, en int array på tre. `size`, hur bred och hur hög den är, två flyttal, som gäller tills något hos den som avgör storleken ändras; en tom lista ger tillbaka den vanliga storleken. Bara att läsa: `controller`, vem som styr den, `can_be_shot`, om en projektil kan träffa den, och `lets_through`, om ett eldklot går igenom den ändå. `ticks_itself`, 0 för att servern inte ska ticka den: den förblir som den är tills ett plugin ändrar den. `step_height`, hur högt den kliver upp, vilket det som lever i stället har från sitt attribut. `friction`, 0 för att varken luften eller marken ska bromsa den, 1 för att de alltid ska göra det, -1 som dess sort har det. Ett föremål behåller bara farten i sidled, och en gruvvagn bryr sig inte om den. `needs_sync`, 1 för att klienterna ska få veta i denna tick hur den rör sig. Bara att titta på: `was_at`, var den var när dess senaste tick började, tre double-tal, och `collided`, vad den stötte emot då, hoplagt: 1 för en vägg, 2 för något över eller under den, 4 för marken. Också bara att titta på: `depths`, hur djupt den är i vatten och i lava, två double-tal, och `was_in_snow`, om den var i pudersnö i ticken innan. |
| Varelser | Bara att läsa: `seats`, var de som rider på den hålls innan den vänder sig, en lista med tre decimaltal för varje. `moves_to`, vart den går i rak linje och hur fort, fyra decimaltal, eller en tom lista för att stanna. `operation`, 0 medan den väntar, 1 på väg dit, 2 medan den går i sidled och 3 medan den hoppar upp på ett block. `behaviors`, om hjärnan har något att göra, 0 för att ta bort allt. Bara att ändra: `behaving`, 0 för att avsluta det hjärnan håller på med, tills den tänker nästa gång, `path_next`, vilken nod på stigen den går till nu, `strafes`, hur långt framåt och åt sidan den går, två flyttal, och `jumps`, 1 för att få den att hoppa. Bara att läsa: `moves` och `looks`, om den är på väg i rak linje och tittar någonstans, och `looks_to`, vart. |
| Mobbar, rustningsställ | `arrow_ticks` och `stinger_ticks`, hur länge tills nästa faller ut. `body_yaw` och `head_yaw`, vart kroppen och huvudet är vända. `uses_portals`, 0 för att hålla den borta från portaler. `riptiding`, om den snurrar som med vattenström, även en spelares. `forwards`, `sideways` och `upwards`, hur den styr, och `speed`, hur fort den går åt det hållet. `travels`, 0 för att den ska styra men inte röra sig själv, för ett plugin som flyttar den med `travel`. `hurt_ticks`, hur länge den fortfarande ser skadad ut. `steps_heard`, 0 för att göra stegen ljudlösa. Bara att ändra: `step_sound`, ett ljud för stegen. Bara för läsning: `steps`, hur många ljudlösa den har tagit. `fire_immune` och `fall_immune`, om eld och fall inte gör den något. `jumps_itself`, 0 för att den inte ska lämna marken när den skulle ha hoppat, för ett plugin som får den att hoppa med `jump`, och `jumps_tried`, bara för läsning, hur många gånger den skulle ha gjort det. `eyes_in_water` och `dismounts_underwater`, om ögonen räknas som under vatten och om de som rider på den måste av där: 1, 0 eller -1 för det vanliga. Bara att ändra: `shown_as`, typen som spelare som får se den från och med då tar den för, eller tom text för dess egen. En som skapas med `CalciteShownAs` i sina data har det från början. Bara att titta på: `swims_from`, hur djup en vätska måste vara för att den ska simma i stället för att gå, ett double-tal, och för mobbar `head_turn`, hur långt huvudet vrids från kroppen, i grader. |
| Mobbar | `aware`, 0 för att den inte ska göra något av sig själv, även om den fortfarande faller och kan knuffas. `turns_body`, `moves_itself` och `looks_itself`, 0 för att låta pluginet bestämma hur kroppen vrids, hur den rör sig och vart den tittar, vilket det gör med `run`. `aggressive`, om den ser redo ut att anfalla. `idle_ticks`, hur länge den inte har haft någon spelare i närheten, vilket till slut låter den försvinna. `burns_in_day`, om dagsljus bränner den. `raid_ticks_outside`, hur länge den har varit borta från sin räd. Bara för läsning: `stays_in_peaceful`, och `sunlight`, hur troligt det är att solen tänder den under ett tick, om den vore en som brinner. `eye_light`, också bara för läsning, hur ljust det är där ögonen är, från 0 till 1, och alltid 1 för några få typer. `floats`, `opens_doors` och `passes_doors`, om dess vägar går genom vatten, stängda dörrar och öppna dörrar. `path_reach`, hur långt det minst letas efter vägar för den, i block, när det är mer än följräckvidden. `goes_in_peaceful`, om den lämnar världen i fredligt läge, -1 för som dess typ gör. Bara att ändra: `ambient_sound`, `hurt_sound` och `death_sound`, ID:n för ljud i stället för dess egna, eller en tom text för inget. `synced`, en lista med värden så som `get_synced` har dem, för artens egna från 8 och uppåt utom hälsan, men inte ett som pekar på något annat, som en variant eller ett föremål. |
| Hästar och liknande | `rearing`. `most_temper`, hur högt temperamentet går, 100 eller 30 för en lama. |
| Lamadjur | `caravan_head` och `caravan_tail`, vem den följer och vem som följer den. |
| Grisar, striders | `boost_ticks`, hur länge farten varar, och `boosted_ticks`, hur mycket av den som är över. En strider har `shivering` också. |
| Vargar | `interested`, om den lägger huvudet på sned. Bara för läsning: `wet`. |
| Rävar | `interested`, `pouncing`, `faceplanted` och `defending`. |
| Katter | `lying` och `head_up`. |
| Kameler, kamelhuskar | `sitting`, 1 för att sätta sig och 0 för att resa sig, genast. |
| Vargar, katter, papegojor, nautilusar | `tame`, vem som än äger den. Utan ägare sparas det inte. |
| Pandor | `sitting`, `on_back`, `rolling` och `sneezing`. `unhappy`, `sneeze` och `eating`, i tickar. Bara för läsning: `thunder`, om den är rädd för ett oväder. |
| Bybor, kringresande handlare | `unhappy`, hur många tickar den skakar på huvudet. |
| Allays | `dancing` och `can_duplicate`. `keeps_dancing`, 1 för att dansa vidare utan jukebox. `jukebox`, var jukeboxen den dansar till står, en int-array på tre. |
| Mobbar som kan klippas | Bara för läsning: `shearable`, om det finns något att klippa av just nu. |
| Slemmar, magmakuber, svavelkuber | `wanders`, 0 för att hålla den där den är så länge den inte är ute efter någon. |
| Vandrande handlare | `drinks_potions` och `drinks_milk`, 0 för att hindra den från att dricka dem. |
| Bältdjur | `pose`: 0 lugn, 1 rullar ihop sig, 2 rädd, 3 rullar ut sig. |
| Sniffers | `pose`: 0 lugn, 1 glad, 2 vädrar, 3 sniffar, 4 letar, 5 gräver, 6 reser sig. |
| Koppargolems | `pose`: 0 lugn, 1 tar ett föremål, 2 hittar inget, 3 lämnar ett föremål, 4 lämnar inget. |
| Axolotlar | `playing_dead`. |
| Fladdermöss | `flies_to`, en int-array på tre. |
| Bin | `rolling`, och `sting_ticks`, hur länge sedan det stack. `keeps_rolling`, 1 eller 0 för att den ska rulla eller inte, -1 för att överlåta det åt biet. |
| Svavelkuber | Bara att titta på: `can_explode`, om den bär något som exploderar och inte är tänt än. |
| Fantomer | Bara att titta på: `came_for`, UUID för spelaren den kom efter av sig själv. |
| Torskar, laxar, tropiska fiskar | Bara att titta på: `school_size` och `school_most`, hur många som är i stimmet och får plats, och `school_leader`, vem den simmar efter. |
| Kameler | `dashing`. |
| Delfiner | `treasure`, en int-array på tre. |
| Grodor | `tongue_target`, vem tungan är ute efter. |
| Papegojor | Bara för läsning: `ride_ticks`, hur länge den har varit borta från en axel. |
| Isbjörnar | `standing`. |
| Sköldpaddor | `laying`. Bara för läsning: `going_home`. |
| Creakings | `active`. |
| Creepers | `swell`, hur nära den är att explodera: 0 inte alls, 30 framme. `igniter`, UUID:t för den som tände den, så som det sparas. |
| Endermän | `screaming` och `stared_at`. |
| Ghaster, vexer | `charging`. |
| Guardians | `moving`, och `beam_target`, vem strålen är riktad mot. `beam_ticks`, hur långt strålen är från att skada, från -10 till 80, eller 60 för en äldre väktare. |
| Pigliner | `charging_crossbow` och `dancing`. `barter_items` och `loved_items`, listor med ID:n på föremål den byter för och är ute efter utöver spelets egna, som sparas med den. Bara för ändring: `dance_ticks`, hur länge den dansar från och med nu. |
| Zombier | `drowning`, om den skakar medan den blir en drowned. |
| Rädare | `celebrating`. |
| Evokers, illusionister | `spell`: 0 ingen, 1 vexer, 2 käftar, 3 wololo, 4 försvinner, 5 blindhet. En evoker har `wololo` också, fåret den vill göra rött. |
| Häxor | `drinking`, och `using_ticks`, hur länge tills drycken är tom. |
| Withers | `head_0`, `head_1` och `head_2`, vem varje huvud är ute efter, det mittersta först. `boss_bar`, ett compound med dess bossmätare, som `raids` i en värld har den, med `add` och `remove` också. Bara att läsa: `head_turns`, åt vilket håll de två huvudena på sidan ser och sedan hur långt ner, fyra flyttal. |
| Enderdrakar | `podium`, blocket den cirklar kring och landar på, en int array på tre, 0, 0, 0 när ingen plugin har ändrat det. Bara för läsning: `parts`, en lista med `id`, `uuid`, `pos`, `width` och `height` för varje del av kroppen, och `gone`. |
| Rustningsställ | `moves`, 0 för att hålla det där det är. `ticks_itself`, 0 för att inget ska hända med det. |
| Föremål | `mob_pickup`, 0 för att hindra mobbar från att plocka upp det. |
| Fallande block | `expires`, 0 för att låta det falla så länge det tar. |
| Block-, föremåls- och textvisningar | `start_interpolation`, antalet tick tills den börjar röra sig, som aldrig sparas. Kan bara läsas: ändra det med `start_interpolation` i dess data. |
| Gruvvagnar | `damage`, hur nära den är att gå sönder. `max_speed`, i block per tick. `slows_empty`, om den saktar in när ingen sitter i den. `in_air` och `derailed`, tre double-värden som farten multipliceras med varje tick i luften och utanför rälsen. |
| Båtar | Bara för läsning: `status`: 0 på vatten, 1 under vatten, 2 under rinnande vatten, 3 på land, 4 i luften. |
| Fiskekrokar | `hooked`, vem den har fångat. `wait_ticks`, hur länge tills det kommer en fisk, och `bite_ticks`, tills den nappar. `least_wait`, `most_wait`, `least_bite` och `most_bite`, det som de dras från. `least_angle` och `most_angle`, varifrån fisken kommer. `lures`, `sky` och `rain`, 0 för att bortse från vad Lockelse, en täckt himmel och regn gör med väntetiden. Bara för läsning: `hook_state`, 0 flyger, 1 fångat, 2 guppar, och `bites` och `open_water` och `angler`, UUID för den som kastade ut den. `most_distance`, hur många block från den som kastade ut den den får vara, vanligtvis 32. |
| Fyrverkeriraketer | `attached`, vem den drar med sig. |
| Blixtar | `visual_only`, `flashes`, hur många som är kvar, `bolt_ticks`, hur länge den här varar, och `cause`, spelaren som kallade ner den. |
| Enderögon | `eye_ticks`, hur länge det har flugit. `drops_item`, om det faller som ett föremål. `target_at`, tre double-värden, vart det flyger. |
| Treuddar | `loyalty` och `glint`. |

## Order till mobbar {#mob-orders}

En plugin kan säga åt en mobb vad den ska göra utan att ersätta dess AI. `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` och `mob_attack` fungerar på vilken mobb som helst i regionen från händelser, uppgifter och kommandon, med behörigheten `providers` på värdar från 1.45. Den här pluginen skickar järngolemer efter en spelare som attackerar en annan:

```calx
import calcite.{AbiError, BlockBox, Entity, RegionCtx, RegistryEntry, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "golemguard", name: "Golem guard", version: "0.1.0", api: "1.45")
pub struct GolemGuard {
    attacked: Attacked
}

const PLAYER: u32 = 128

// Iron golems within 16 blocks go after a player who hits another player. Ones a player built don't.
@on("player_attack_entity")
pub fn attacked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let hit = e.get<i64>("entity") else return
    let victim = try ctx.entity_snapshot(Entity { raw: u64.wrap(hit) })
    if victim.flags & PLAYER == 0 { return }
    let world = World { raw: (try ctx.player_location(player)).world }
    let (x, y, z) = (i32.saturate(victim.x), i32.saturate(victim.y), i32.saturate(victim.z))
    let box = BlockBox { min_x: x - 16, min_y: y - 16, min_z: z - 16, max_x: x + 16, max_y: y + 16, max_z: z + 16 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & PLAYER != 0 or try ctx.id_name(RegistryEntry { raw: near.kind }) != "minecraft:iron_golem" { continue }
        try ctx.mob_set_target(Entity { raw: near.entity }, some(try ctx.player_entity(player)))
    }
}
```

Mobben följer en order en gång, nästa gång den tänker. Dess egna mål eller Brain fortsätter att köras och kan ändra dess väg eller mål efter det, så ge ordern igen för att hålla mobben till den. Den sista ordern av varje sort räknas. Om en [`"mob_ai"`-leverantör](providers.md#mob-ai) ersätter eller omsluter typen går det som dess `act` beordrar före en order av samma sort som ges här.

En order släpps om mobben inte tänker under sin nästa tur, som med `NoAI`, eller om dess chunk inte tickar entiteter. Den väntar medan `/tick freeze` är på. Det som inte är en mobb returnerar `unsupported`, liksom en enderdrake och en skyltdocka. En mobb i en annan region returnerar `out_of_region`. Vilka mål en mobb tar och vad `mob_attack` kan träffa är samma som i [Mobb-AI](providers.md#mob-ai).

## Utrustning på varelser {#mob-equipment}

`WornEquipment.read` läser utrustningen för en levande entitet som inte är en spelare, även rustningsställ och skyltdockor. Använd `live` i en liveinstans. Föremålen är separata kopior. `ItemEquipment.read` tar med ändringar i stapeln. Använd `ItemEquipment.defaults(ctx, id)` för ett nytt föremål. Om ingen plats anges väljer `preferred_slot()` huvudhanden. Exemplet räknar matchande modifierare, även dolda. Antalet anger inget rustningsvärde. Listan visar även modifierare som inte får effekt: en senare med samma attribut och ID ersätter en tidigare, och ett trasigt föremål ger inga.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{ItemEquipment, Slot, WornEquipment}

pub fn boot_modifiers(ctx: RegionCtx, entity: Entity) -> usize ! AbiError {
    let gear = try WornEquipment.read(ctx, entity)
    let boots = try gear.item(ctx, Slot.Feet) else return 0
    let stats = try ItemEquipment.read(ctx, boots)
    return stats.for_attribute("minecraft:armor", some(Slot.Feet)).len()
}
```

Använd `ModifierEdits` för att ändra flera modifierare i en fristående `ItemEdit`. Exemplet tar bort en tidigare rustningsbonus om den finns och lägger till en rustningspoäng på platsen för fötterna. Det misslyckas om `trail:boots` redan finns för `armor`. Skriv tillbaka föremålet separat för att ändra inventariet.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.equipment.{EquipmentModifier, ModifierDisplay, ModifierEdits}
import calcite.items.{ItemEdit, Modifier}

pub fn upgrade_boot_bonus(ctx: RegionCtx, item: mut ItemEdit) -> bool ! AbiError {
    let bonus = Modifier { attribute: "armor", id: "trail:boots", amount: 1.0, slot: "feet" }
    let edits = ModifierEdits {
        remove: [(String("armor"), String("trail:old_boots"))],
        insert: [EquipmentModifier { modifier: bonus, display: ModifierDisplay.Default }],
    }
    return try edits.apply(ctx, mut item)
}
```

Attributet och modifierarens ID bildar ett par som identifierar en post. Namn utan namnrymd och namn som börjar med `:` använder `minecraft`. Samma ID kan förekomma på olika attribut. `insert` lägger till nya poster sist i angiven ordning. `update` kräver att paret finns och ändrar mängd, operation och utrustningsplats. Visningen och positionen i listan behålls. `ItemEdit.modifier` kan fortfarande lägga till eller uppdatera en post.

`remove` tar emot par. `remove_slots` tar bort hela posten om den gäller någon av de valda platserna. `any` omfattar alla platser, `hand` båda händerna och `armor` omfattar kroppen men lämnar sadeln utanför. Övriga poster behåller sin ordning. Enskilda ändringar avvisas om det finns dubbla par, om en post som tas bort via utrustningsplats också uppdateras eller om en väntande post eller dess visning har ett okänt fält. Använd `replace` ensamt för att ange en ordnad lista, ta bort dubbletter eller rensa alla modifierare med `some([])`. Välj `Default`, `Hidden` eller `Override(Tag)` för egen text med valfri formatering.

`apply` kontrollerar först hela det redigerade föremålet. Vid fel lämnas de ursprungliga ändringarna orörda. Du får true bara när den gällande listan ändras. En tom ändring, borttagning utan träff eller en likvärdig lista ger false och bevarar ärvda värden och väntande ändringar.

`MobEquipment.read(ctx, mob)` ger en ögonblicksbild av varelsens sparade utrustning och grundchanserna att släppa den. Använd `RegionCtx` eller `ServerCtx` med `whole_world`. Entitetens data måste rymmas inom 1 MiB. Den här lottningen gäller inte spelare, rustningsställ eller skyltdockor. `occupied()` listar upptagna platser i spelets ordning, först händerna, sedan rustning från fötter till huvud, kroppsrustning och sadel. `item(ctx, slot)` ger en fristående kopia av föremålet eller `none`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{MobEquipment, Slot}

pub fn keep_sword(ctx: RegionCtx, mob: Entity) ! AbiError {
    var gear = try MobEquipment.read(ctx, mob)
    let hand = try gear.item(ctx, Slot.MainHand) else return
    if hand.item_id() != "minecraft:iron_sword" { return }
    try gear.set_drop_chance(Slot.MainHand, 2.0f32)
    try gear.apply(ctx)
}
```

En grundchans på `0` hoppar över den vanliga lottningen av utrustning. Till och med `1` måste en spelare tillgodoräknas dödandet och föremålet kan ta skada. Över `1` försvinner spelarkravet och föremålet behåller sitt befintliga slitage. Förtrollningar, försvinnandets förbannelse och varelsens egna bytesregler kan fortfarande påverka resultatet. Chansen avgör också om en varelse släpper sitt gamla föremål när den plockar upp ett bättre. Vid `0` förstörs det gamla föremålet.

Använd ändliga, icke-negativa värden. `set_drop_chance(slot)` återställer standardvärdet `0.085`. Den sista ändringen per plats gäller. `apply(ctx)` köar en enda sammanslagning med `world_write` som bara innehåller ändrade chanser. Läs igen i ett senare återanrop för att se resultatet. En liveinstans använder `MobEquipment.live(ctx, mob)` och `apply_live(ctx)` för att göra ändringen direkt.

Båda anropen läser varelsens uppgifter på nytt. Om föremålet, antalet eller komponenterna har ändrats på någon av de redigerade platserna avvisas hela ändringen med `STATUS_CONFLICT`. I en region kan utrustningen fortfarande ändras mellan kontrollen och den köade sammanslagningen.

`EquipmentEdit.live(ctx, entity)` sparar värld, UUID, typ och lagrad utrustning för en levande entitet som inte är en spelare. Här får en vakt hjälm och svärd i samma steg.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.equipment.{EquipmentEdit, Slot}
import calcite.items.{new_item}

pub fn equip_guard(ctx: LiveCtx, guard: Entity) -> bool ! AbiError {
    var gear = try EquipmentEdit.live(ctx, guard)
    gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    gear.set(Slot.MainHand, some(try new_item("minecraft:iron_sword")))
    return try gear.apply(ctx, true)
}
```

Använd `set` för att ändra valfri plats av de åtta. Skicka `none` för att tömma den. `replace_armor` tar en `ArmorContents` och ersätter innehållet på de fyra platserna från fötterna till huvudet. `clear_armor()` tömmer de fyra och `clear()` tömmer alla åtta.

`apply` (`live_equipment_apply`) kontrollerar att värld, UUID och typ fortfarande stämmer. Bara de sparade föremålen på de platser du redigerat jämförs. En konflikt eller en stapel som inte stöds ger ett fel. Antingen genomförs alla ändringar direkt och samtidigt eller så genomförs ingen. Du får `true` om något ändrades och `false` om allt redan stämde.

`quiet` är `false` som standard. Med `true` tystar du bara de ljud som skulle uppstå när utrustningen tas på i den här ändringen. De vanliga kommandoreglerna avgör vad som passar på varje plats. Det är inte säkert att varelsen använder föremålet. Chansen att den släpper det är oförändrad.

## Rustningsställ {#armor-stands}

`ArmorStand.read(ctx, stand)` ger de sex rotationerna, inklusive standardvärdena som skiljer sig från noll för armar och ben, och flaggorna `small`, `arms`, `base_plate`, `visible` och `marker`. Använd en `RegionCtx` eller en `ServerCtx` med `whole_world`. Ändringar kräver `world_write`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.armor_stands.{StandEdit, StandLock, StandRotation}
import calcite.equipment.{Slot}

pub fn raise_arm(ctx: RegionCtx, stand: Entity) ! AbiError {
    var edit = StandEdit { arms: some(true), right_arm: some(StandRotation { x: -75.0 }) }
    try edit.set_lock(Slot.MainHand, StandLock.RemoveOrReplace, true)
    try edit.apply(ctx, stand)
}
```

Ange ändliga vinkelvärden i grader. Alla tre vinklar ställs in för varje kroppsdel som du anger. Utelämnade axlar får värdet noll. Övriga kroppsdelar och utrustningen förblir oförändrade. Använd `edit.spawn(ctx, world, at)` för att skapa ett nytt ställ. Läs eller redigera det i ett senare anrop. Hela varv tas bort, så 405 läses som 45.

`state.locked(slot, lock)` kontrollerar ett uttryckligt lås på en hand- eller rustningsplats. Med `Disabled` hoppas platsen över när spelet väljer var ett föremål ska placeras. `Add` hindrar att en tom plats fylls och `RemoveOrReplace` skyddar en upptagen plats. Dolda armar och markörläget påverkar också hur spelare kan använda stället. Kommandon kan fortfarande ändra utrustningen. Utskjutare kontrollerar bara `Disabled`, som inte håller kvar ett föremål i huvudhanden: använd `RemoveOrReplace` till det. Skicka `false` till `set_lock` för att ta bort ett lås. Samla alla låsändringar i en redigering eftersom de lagras i samma tal. En andra redigering i samma anrop utgår från de gamla låsen och upphäver låsändringarna från den första.

## Egna entitetstyper {#custom-entity-types}

En entitetstyp som en plugin [registrerar](registries.md) spawnas av `entity_spawn`, och av `/summon` där den är `summonable`. Dess entitet har en position, en rotation, taggar och resten som varje entitet har, i typens storlek, som kan vara 0 gånger 0. Den stannar där den är om inte typen har ett [`physics`-återanrop](registries.md#callbacks), som flyttar den varje tick. När den sparas behåller den varje nyckel som servern inte läser, som pluginens egna.

En klient som känner till den egna typen genom sin [ommappning](raw-packets.md#registry-remapping) får den typen. Andra klienter ser vanilla-`template` i `add_entity`, eller ingen entitet om den utelämnas. Utan `modded_clients` måste `width`, `height` och `eye_height` vara lika med mallens, annars returnerar registreringen `bad_argument`. En egen `data`-plats inom mallens layout måste använda samma serialiserare på det indexet; platser bortom mallen skickas inte till vanilla-klienter. Sparningar behåller den egna typens id.

### Mobbar {#mobs}

En typ vars definition har nyckeln `mob` är en mobb: en av vanillas, med egen typ, egna värden och eget byte. Den går, slåss, förökar sig, får effekter, bär rustning och sparas som mobben den bygger på.

```calx
import calcite.attrs.{entity, plugin}

@plugin(id: "brutes", name: "Brutes", version: "0.1.0")
pub struct Brutes {
    brute: Brute
}

@entity("brutes:brute")
pub struct Brute {
    pub mob: String = #"{base:'minecraft:zombie',attributes:{'minecraft:max_health':100.0d,'minecraft:scale':1.5d},experience:40,name:'Brute'}"#
}
```

`/summon brutes:brute` skapar en, och det gör `entity_spawn` också. `mob` kom med API 1.48. En äldre server laddar ändå pluginen, men bortser från `mob` och skapar en vanlig entitet. Om din plugin inte klarar sig med det kontrollerar du vid laddningen att `ctx.abi_version()` är minst `0x10030`, alltså 1.48.

| Nyckel i `mob` | Vad den är |
| --- | --- |
| `base` | Mobben den bygger på: `minecraft:zombie`, `minecraft:skeleton`, `minecraft:spider`, `minecraft:cow`, `minecraft:pig` eller från API 1.51 `minecraft:sheep`, `minecraft:chicken`, `minecraft:wolf`, `minecraft:creeper`, `minecraft:enderman` eller `minecraft:iron_golem`. Från API 1.55 även `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex`, `minecraft:squid`, `minecraft:glow_squid`, `minecraft:dolphin` och `minecraft:guardian`. |
| `attributes` | Grundvärden per attribut (standard är basens). En mobb börjar med full hälsa. `minecraft:scale` ger den en annan storlek, som vanilla-klienter också visar. Ett attribut som varken basen eller ett mål i `goals` ger den, eller ett värde utanför dess intervall, avvisas. |
| `experience` | Vad den ger när en spelare dödar den, upp till 1 000 000 (standard är basens). |
| `name` | Vad den heter när en klient saknar översättning för typen. |
| `goals` | Vad den gör: `'base'` (standard), `'none'` eller en [lista med mål](#goals-of-its-own). |
| `sounds` | Hur den låter: `ambient`, `hurt`, `death` och `step`, var och en ID:t för ett ljud eller `'none'` (standard är basens), och `ambient_interval`, hur många tick den minst är tyst efter ett omgivningsljud. Ett ID som inte är `minecraft:` hörs av spelare vars resurspaket har det. Från API 1.51. |
| `spawns` | Var den [spawnar av sig själv](#spawning-by-itself) (standard är ingenstans). Från API 1.53. |

Utöver `mob` kan en sådan typ ha `callbacks` (enbart `interact`), `category`, `summonable`, samma `width`, `height` och `eye_height` som basen samt [`template` och `data`](#what-its-shown-as). Att registrera den med en annan nyckel, även inuti `mob`, returnerar `bad_argument`.

- **Vad den räknas som:** sin bas. En järngolem anfaller en som bygger på en zombie, och en bybo som den dödar kan bli en zombiebybo. Den finns i alla entitetstypstaggar som basen finns i, och ett datapaket kan lägga till den i fler.
- **Selektorer och predikat** går efter dess egen typ: `@e[type=zombie]` hittar inte en som bygger på en zombie.
- **Mål, vägar och AI:** [`goal_add`, `goal_remove`, `goal_move`](providers.md#mob-goals), [`path_malus_set`](providers.md#path-costs) och anspråk på `"mob_ai"`, `"pathfinding"` och `"combat"` tar dess ID, men det gör inte anspråk på `"physics"`. Typen måste vara registrerad först, så dess del ska stå före dessa i din plugin. Det som ändras för basen ändrar inte den.
- **När en spelare använder den** gör den det basen gör, om inte dess [`interact`-återanrop](registries.md#callbacks) hanterar användningen. Ett klick kan anropa det för huvudhanden och sedan för den andra handen, så kontrollera `hand`.
- **Bytet** kommer från loot-tabellen `<namespace>:entities/<path>` när pluginens eller världens datapaket har den, annars från basens.
- **Den förblir vad den är.** Vatten, pudersnö och blixtar gör den inte till en annan mobb, den kallar inte på förstärkning och rider inte på en annan mobb när den dyker upp. Den förökar sig bara med sin egen typ.
- **Mobbgränserna** räknar den i dess `category` (standard är basens). Den spawnar av sig själv bara där [`spawns`](#spawning-by-itself) säger det.
- **Klienter** ser dess [`template`](#what-its-shown-as) (standard är basen), om de inte känner till typen genom sin ommappning.

Anrop och anspråk som tar dess ID, och återanropet `interact`, kom med API 1.49.

Attribut sparas med varje mobb, så en ändrad definition gäller bara dem som skapas efteråt.

### Egna mål {#goals-of-its-own}

`goals` kan lista vanilla-mål. Då har mobben dem och inga av basens:

```calx
@entity("brutes:bull")
pub struct Bull {
    pub mob: String = #"{base:'minecraft:cow',goals:[
        {goal:'FloatGoal',priority:0},
        {goal:'MeleeAttackGoal',priority:1,speed:1.5d},
        {goal:'WaterAvoidingRandomStrollGoal',priority:5},
        {goal:'HurtByTargetGoal',priority:1},
        {goal:'NearestAttackableTargetGoal',priority:2}
    ]}"#
}
```

Varje mål har en `priority` från 0 till 1 000, där den lägsta går först, och dessa nycklar:

| Mål | Nycklar och standardvärden |
| --- | --- |
| `FloatGoal`, `RandomLookAroundGoal` | Inga. Utan `FloatGoal` sjunker mobben. |
| `WaterAvoidingRandomStrollGoal` | `speed` 1; `chance` 0.001, hur ofta den går till vilken plats som helst i stället för en på land |
| `LookAtPlayerGoal` | `distance` 8; `chance` 0.02 |
| `PanicGoal` | `speed` 1.25 |
| `MeleeAttackGoal` | `speed` 1; `follow_unseen` false. Det ger mobben `minecraft:attack_damage`, 2 om basen saknar det. Inte på en creeper, vars slag inte gör något. |
| `AvoidEntityGoal` | `target` `minecraft:player`; `distance` 6; `speed` 1; `near_speed` 1.2, farten inom 7 block |
| `TemptGoal` | `items`, en tagg med det som vanilla-mobbar följer eller äter, till exempel `#minecraft:wolf_food` (standard är det basen äter, om den är ett djur); `speed` 1.2. Det ger mobben `minecraft:tempt_range`, 10 om basen saknar det. |
| `BreedGoal` | `speed` 1. Bara på en ko, gris, får, höna eller varg. |
| `FollowParentGoal` | `speed` 1.1. Bara på en ko, gris, får, höna eller varg. |
| `HurtByTargetGoal` | `alert` false, om andra av samma slag hjälper till |
| `NearestAttackableTargetGoal` | `target` `minecraft:player`; `interval` 10; `must_see` true |

`target` är `minecraft:player` eller en av vanilla-mobbarna och gäller aldrig mobbens egen typ. Farterna multipliceras med dess rörelsefart och är högst 3. Målen körs utan anrop till din plugin, och `goal_add`, `goal_remove` och `goal_move` fungerar tillsammans med dem, med namnen här. `goals` kom med API 1.50.

Gränserna: `distance` är 1 till 64, `interval` 0 till 1 200 tick och `chance` 0 till 1, och en typ kan ha högst 32 mål. En typ som går över någon av dem registreras inte: `bad_argument`.

En mobb som bygger på en vex, phantom, ghast, bläckfisk eller lysande bläckfisk rör sig bara med basens egna mål, så dess `goals` är `'base'` eller `'none'`. En som bygger på en delfin eller guardian kan inte ha `FloatGoal`, `WaterAvoidingRandomStrollGoal` eller `PanicGoal`, som är till för mobbar som går.

### Hur klienter ser den {#what-its-shown-as}

En klient som inte känner till typen ser dess `template`: basen eller en annan vanilla-mobb som du anger.

```calx
@entity("brutes:lurker")
pub struct Lurker {
    pub mob: String = #"{base:'minecraft:guardian'}"#
    pub template: String = "minecraft:zombie"
}
```

För servern är den fortfarande sin bas och har basens storlek, så välj en som är ungefär lika stor. Klienten ser namn, hälsa, effekter, eld, utrustning och död, och att den är en unge när båda kan vara det. Den ser inte det som bara basen har, som en vargs halsband eller en guardians stråle. En enderdrake kan inte vara `template`, och inte heller något som inte är en mobb.

`data` ger den egna värden, som bara skickas till klienter som känner till typen. De skrivs som i [exemplet på en vanlig typ](registries.md#callbacks), men deras `index` fortsätter efter basens sista:

| Bas | Första `index` |
| --- | --- |
| `minecraft:skeleton`, `minecraft:spider`, `minecraft:iron_golem`, `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex` | 17 |
| `minecraft:squid`, `minecraft:guardian` | 18 |
| `minecraft:sheep`, `minecraft:creeper`, `minecraft:enderman`, `minecraft:glow_squid` | 19 |
| `minecraft:zombie`, `minecraft:cow`, `minecraft:chicken`, `minecraft:dolphin` | 20 |
| `minecraft:pig` | 21 |
| `minecraft:wolf` | 25 |

Mobben sparar dem efter namn under `calcite:data` i sin NBT. `entity_nbt_merge` med `{"calcite:data":{"brutes:mood":2}}` ändrar ett av dem. Ett värde som saknas eller inte passar sin codec räknas som standardvärdet. Codecar som behöver serverns register, som `item` och `text`, nekas.

`data` och en annan `template` än basen kom med API 1.55.

### Att spawna av sig själv {#spawning-by-itself}

`spawns` listar de biom där mobben kommer av sig själv, som vanillas mobbar gör:

```calx
@entity("brutes:boar")
pub struct Boar {
    pub mob: String = #"{base:'minecraft:pig',spawns:[
        {biomes:'#minecraft:is_forest',weight:10,min:2,max:4},
        {biomes:['minecraft:plains','minecraft:meadow'],weight:3}
    ]}"#
}
```

| Nyckel | Vad den är |
| --- | --- |
| `biomes` | Ett biom, en biomtagg med `#` framför eller en lista med sådana. Det som inte finns i världen hoppas över. |
| `weight` | Hur ofta den väljs bland mobbarna i sin `category` där, från 1 till 10 000. Vanillas gris har 10 på slätterna. |
| `min`, `max` | Hur många som kommer i en flock, från 1 till 64 (standard är 1, och för `max` samma som `min`). Utanför nya chunkar slutar en flock vid det mesta basen kommer i, oftast 4. |

- **Ljus, mark och plats** är som för basen: en som är gjord på en zombie behöver mörker, och en som är gjord på en ko behöver gräs och ljus. Dess `scale` räknas inte med.
- **Dess `category`** avgör hur ofta det prövas. Ett `monster` kan komma varje tick, medan en `creature` kommer i nya chunkar och sedan var 400:e tick. Inget i `misc`, järngolemens, spawnar av sig själv, så en typ gjord på den behöver en annan `category`. Är den en annan än basens avgör den också vilka som stannar: en `creature` blir kvar, och alla andra försvinner när ingen spelare är i närheten.
- **Byggnadsverk** med egna mobbar, till exempel en netherfästning, får bara dem.

En typ har högst 32 poster. En med ett värde utanför sitt område, eller som inte är `summonable`, registreras inte: `bad_argument`. `spawns` kom med API 1.53.

### Spawnägg och spawners {#spawn-eggs-and-spawners}

Spawnägg, spawners och prövningsspawners tar ID:t för din plugins `summonable`-typer som de tar en vanillatyps, från Calcite 1.2. En som inte är `summonable` kommer inte.

```
/give @s pig_spawn_egg[entity_data={id:"brutes:brute"}]
/setblock ~ ~ ~ spawner{SpawnData:{entity:{id:"brutes:brute"}}}
```

- **En mobb** kommer där dess bas skulle: en som är gjord på en zombie behöver mörker vid en spawner, och dess ägg gör ingenting på fredligt. Alla andra typer behöver bara plats för sin storlek.
- **`MaxNearbyEntities`** räknar entiteter av dess egen typ, inte av basens.
- **Den mittersta musknappen** ger en spelare i kreativt läge basens ägg med mobbens eget ID.
- **Vanillaklienter** får basen eller `template`, eller `minecraft:marker` utan någon av dem. Ett ägg har då typens ID i `custom_data` som `"calcite:entity"`. Den nyckeln är serverns, så sätt den inte själv.
- **Utan din plugin** behåller en spawner typen och väntar, medan ett ägg förlorar den och är ett vanligt ägg från och med då.

### Medan pluginen inte är laddad {#while-the-plugin-isnt-loaded}

Om din plugin inte är laddad, oavsett varför, ligger de sparade entiteterna av dess typer kvar i världens sparfiler. De finns inte i världen: spelarna ser dem inte, selektorer hittar dem inte och mobbgränserna räknar dem inte. De kommer tillbaka när pluginen gör det, med allt de hade.

- **Ryttare:** det som rider på en sådan entitet kommer tillbaka på den. Om entiteten själv red på något annat kommer den tillbaka bredvid.
- **Ändrade typer:** varje entitet blir det som din plugin då registrerar under dess id. En mobb behåller sin sparade hälsa och sina attribut, och en vanlig entitet behåller alla sina nycklar. Entiteter med ett id som du inte längre registrerar ligger kvar i sparfilerna.

Referens: [entity](api/entity.md).
