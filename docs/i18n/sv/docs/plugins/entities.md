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

## Kast med fiskespö {#fishing-casts}

`Cast` i `calcite.fishing` är en ögonblicksbild av ett kast med fiskespöet. Den har fiskarens UUID, vad kroken gör, entiteten på den, hur många tick det är kvar tills en fisk kommer, nappar eller släpper taget, om vattnet räknas som öppet, vilken tur och hur mycket Bete spöet hade vid kastet och vad senare väntetider dras ur. Läsningen testar inget vatten, drar inga slumptal och läser inte in någon chunk.

`Cast.read(ctx, hook)` fungerar i en region eller med `whole_world`. Använd den på `hook` från [`"fishing_hook_state"` och `"fishing_hook_progress"`](events.md#entities). I det första har kroken fortfarande det tillstånd den är på väg ur, men det den fångade sitter redan på den. En liveinstans använder `Cast.live(ctx, hook)`, eller `Cast.of(ctx, player)` för spelarens eget kast. `of` ger `none` när spelaren inte har linan ute i sin värld.

En krok som flyter har bara en nedräkning åt gången. `timer` är `Wait` tills en fisk börjar närma sig, `Approach` tills den nappar och sedan `Bite` tills den släpper taget, var och en med de tick som är kvar. Vid `none` drar spelet nästa väntetid vid nästa tick då kroken är i vattnet. Utanför vattnet står nedräkningen still. Regn kan göra en väntan eller ett närmande snabbare och ett tak kan göra dem långsammare, så gå efter meddelandena och inte klockan.

Bara en liveinstans kan ändra ett kast. Det här exemplet kortar en längre väntetid till 100 tick.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastTimer}

pub fn hurry(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let CastTimer.Wait(left) = cast.timer else return false
    if left <= 100 { return false }
    return try cast.retime(ctx, 100)
}
```

`retime` sätter nedräkningen till så många tick och returnerar `true` bara om det ändrade den. En väntetid tar vilket tal som helst från 1, ett närmande 1 till 80 och ett napp högst så många som det har kvar. `restart` avslutar ett närmande eller ett napp och drar en ny väntetid. Båda verkar direkt. Resten sköter krokens nästa tick, med de vanliga ljuden, partiklarna och meddelandena. `restart` meddelar inget missat napp. Med Bete kan dragningen ge noll eller mindre, och då står `timer` kvar på `none` till nästa tick då kroken är i vattnet.

Båda jämför först ögonblicksbilden med kroken. Om en annan nedräkning pågår nu eller om den har ett annat antal tick kvar ändrar de ingenting och ger `conflict`. Läs kastet på nytt vid varje tick och efter varje ändring. Fiskaren måste kunna fiska med kastet: vara vid liv, inte vara åskådare, ha ett fiskespö i någon av händerna och vara inom linans längd. Ett kast som är borta, ersatt eller kvar i en annan värld ger `stale_handle`, en chunk som inte är helt inläst ger `not_found` och skydd vid kroken eller fiskaren ger `conflict`. En upptagen krok ger också `conflict`. När servern behandlar entiteter på flera trådar är alla krokar upptagna under `LIVE_CALL_ENTITY_TICK`. Använd då `LIVE_CALL_TICK_END`.

`CastEdit` väljer vad ett kast drar senare väntetider och närmanden ur. Använd den i samma tick som kastet, så gäller den även den första väntetiden. I det här exemplet börjar varje fisk i ett kast närma sig efter 40 till 80 tick i vattnet, oavsett spö och väder.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastEdit}

pub fn steady(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let edit = CastEdit { wait: some((40, 80)), lure: some(false), rain: some(false), sky: some(false) }
    return try edit.apply(ctx, cast.hook)
}
```

| `CastEdit` | I `Cast` | Spelets eget värde | Vad den väljer |
| --- | --- | --- | --- |
| `wait` | `wait_range` | 100 till 600 | Antal tick tills en fisk börjar närma sig, före Bete. Minst 1. |
| `approach` | `approach_range` | 20 till 80 | Antal tick tills den nappar, från 1 till 80. |
| `angle` | `angle_range` | 0 till 360 | Var den börjar, i grader från -360 till 360. 0 är söder om kroken och 90 är öster. Därifrån viker den av efter hand. |
| `lure` | `lure_counts` | `true` | Om spöets Bete kortar väntetiderna. |
| `rain` | `rain_counts` | `true` | Om regn gör en fisk snabbare. |
| `sky` | `sky_counts` | `true` | Om ett tak gör den långsammare. |

Det du utelämnar förblir som det är. `apply` kontrollerar hela ändringen först och returnerar `true` bara om något ändrades. Den kräver en fiskare som kan fiska med kastet, som ovan, men fungerar vad kroken än gör. Nedräkningen som pågår fortsätter, så anropa `restart` för att dra ur det nya intervallet direkt. Om Bete räknas måste den längsta väntetiden vara mer än `cast.lure`. Annars skulle det aldrig komma någon fisk, och `apply` ger `bad_argument`.

Inställningarna gäller varje fisk i det kastet och följer med om kroken hamnar i en annan värld. Nästa kast börjar med spelets egna värden. Ett kast som ingen ändrar drar samma slumptal som utan plugin. Ingen plugin kan starta ett närmande eller ett napp, välja hur länge ett nytt napp varar eller sätta en entitet på kroken, och `"projectile_launch"` kan inte välja de här inställningarna.

`open_water` är det som loot-tabellen går efter. Spelet testar vattnet bara medan en fisk närmar sig eller nappar, och ett misslyckat test gäller tills den fisken är borta. Resten av tiden är värdet `true`, hur vattnet än ser ut. `attached` utan `caught` betyder att entiteten är i en annan region eller borta, vilket kroken märker vid nästa tick. Varken nedräkningarna eller inställningarna sparas.

| SDK | Funktion |
| --- | --- |
| `Cast.read` | `entity_fishing_hook` |
| `Cast.live` | `live_hook_state` |
| `retime` | `live_hook_timer_set` |
| `restart` | `live_hook_restart` |
| `CastEdit.apply` | `live_hook_edit` |

En liveinstans kan också [dra i linan eller veva in den](live-instance.md#entities).

## Anrop {#calls}

Varje anrop som tar en entitet kan också misslyckas med `stale_handle` för en som är borta och `bad_handle` för ett handtag som inte är en entitets. Anropen som ändrar något kräver `world_write`, och en entitet som ett anrop spawnar kan ändras senare i samma anrop.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `entity_snapshot(entity)` | Läser entiteten, som ovan. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Läser aktuell källa och valfri stapel. | `out_of_region`, `bad_argument` för andra typer, `unsupported` eller `wrong_phase` när anropet saknar åtkomst till vyn, `budget_exceeded` över 1 MiB. Anropet ger `conflict` om en annan tråd har hand om entiteten. |
| `entity_fishing_hook(hook)` | Läser en fiskekrok, som [`Cast.read`](#fishing-casts). | `bad_argument` för en annan entitet. `out_of_region`. |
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

## Skada och återhämtning {#damage-and-recovery}

Anropa `explain_hit` i en hanterare för `entity_damage` för att undersöka en träff. Händelsens `amount` anger skadan innan hänsyn tas till sköld och rustning. Under nedkylningen kan värdet vara bara den del som överstiger tröskeln från förra träffen.

```calx
import calcite.{AbiError, LOG_LEVEL_DEBUG, RegionCtx}
import calcite.hits.{HitDetails}
import calcite.kit.{Event}

pub fn explain_hit(ctx: RegionCtx, e: Event) ! AbiError {
    let amount = e.get<f32>("amount") else return
    let hit = try HitDetails.read(ctx)
    try ctx.log(LOG_LEVEL_DEBUG, "amount={amount} projectile={hit.projectile()} bypasses_armor={hit.bypasses_armor()}")
}
```

`HitDetails.read(ctx)` fungerar också i `entity_death` och `player_death`. Den synliga positionen i `origin` kan komma från entiteten som träffade direkt. `explicit_origin()` returnerar bara en punkt som uttryckligen angavs för träffen. Båda utelämnar positioner utanför din region.

Använd `HitRequest.queue(ctx, target, amount)` med en registrerad `damage_type` för att köa en träff med `world_write`. Om du anger `attacker` måste du också ange en entitet i `direct`. Ingen av dem får vara en spelare eller ett djur med ägare. Servern tillämpar skadereglerna och träffen kan fortfarande avbrytas.

Använd `Recovery.read(ctx, entity)` i ett region- eller serveranrop och `Recovery.live(ctx, entity)` i ett liveanrop. För spelare, mobbar och rustningsställ är `last_hurt` tröskeln för nästa träff. Den kan skilja sig från den hälsa som gick förlorad.

Om du bara ändrar antalet fortsätter nedräkningen. Nollställ båda i ett liveanrop för att genast ta bort pilar och gaddar som sitter i kroppen. Det lämnar `damage_cooldown` och `last_hurt` oförändrade och returnerar true bara om något har ändrats.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.hits.{RecoveryEdit}

pub fn clear_marks(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let edit = RecoveryEdit {
        arrows: some(0), arrow_ticks: some(0),
        stingers: some(0), stinger_ticks: some(0),
    }
    return try edit.apply(ctx, entity)
}
```

| SDK | ABI |
|---|---|
| `HitDetails.read` | `event_damage_details` |
| `Recovery.read` | `entity_recovery` |
| `Recovery.live` | `live_entity_recovery` |
| `RecoveryEdit.apply` | `live_entity_recovery_edit` |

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

### Mobbars rutter {#mob-routes}

`Route.find` ger rutten en mobb skulle ta till ett block, med sin egen storlek, sina vägkostnader och sina gränser. Inget flyttas. `Route.current` ger rutten som mobben är på, och `follow` skickar den längs en rutt. Den här funktionen skickar en mobb till en port bara om den kan komma inom 2 block från porten över högst 24 block:

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx}
import calcite.routes.{Route}

pub fn send_to_gate(ctx: RegionCtx, mob: Entity, gate: BlockPos) -> bool ! AbiError {
    let route = try Route.find(ctx, mob, gate, reach: 2) else return false
    if not route.arrives or route.nodes.len() > 24 { return false }
    try route.follow(ctx, mob, speed: 1.25)
    return true
}
```

En sökning börjar där mobben är. En mobb som går måste stå på marken, vara i en vätska eller rida på något. Sökningen läser bara inladdade chunkar och besöker högst `most_nodes` block, som mobbens egna sökningar. Om målet inte går att nå är `arrives` false och rutten slutar så nära som sökningen kom. Du får `none` om det inte finns någon rutt, om mobben inte kan söka efter en nu eller om målet ligger utanför världsgränsen eller i en chunk som inte är inladdad. För en rutt till en entitet anger du blocket den står i. Varje sökning kostar lika mycket som en av mobbens egna, så kör inte en för varje mobb i varje tick.

En rutt är en ögonblicksbild. Block ändras och mobben rör sig, så den söker efter rutten igen när den ger sig av och går bara om den fortfarande slutar vid samma block. Annars fortsätter den som förut. En order ger inget resultat, så läs `Route.current` i en senare tick för att se om mobben gick. `follow` är en order av samma sort som `mob_navigate` och `mob_stop`.

`Route.start` söker och skickar iväg mobben i ett anrop, och returnerar om den går. Mobben tar rutten när anropet returnerar, så svaret håller om inte samma anrop också ändrar världen längs vägen. Det är false om det inte finns någon rutt, om målet ligger utanför världsgränsen eller i en chunk som inte är inladdad eller om mobben inte kan ge sig av nu, till exempel med `NoAI`. Sedan kan dess egna mål ändra rutten igen, som efter vilken order som helst.

`RouteRules.read` ger hur mobben tar sig fram, dess gränser och vad dess rutter får göra. `RouteEdit` ändrar vad de får göra. Med `floats` går rutterna längs vattenytan i stället för botten. Med `opens_doors` går de genom stängda trädörrar, och med `passes_doors` genom öppna dörrar. Så här håller du en mobbs rutter borta från alla dörrar:

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.routes.{RouteEdit, RouteRules}

pub fn avoid_doors(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    let rules = try RouteRules.read(ctx, mob)
    if not rules.passes_doors { return false }
    try RouteEdit { passes_doors: some(false) }.apply(ctx, mob)
    return true
}
```

En ändring gäller när anropet returnerar, från nästa rutt som mobben söker efter. En rutt genom en stängd dörr öppnar den inte. Då måste mobben ha en AI som gör det, som en bybo har. En ko blir stående framför dörren. Inställningarna gäller så länge mobben är inladdad och sparas inte. Spelet ställer in en del självt, som dörrarna för en vindicator under en räd, och det ersätter dina.

| Funktion | SDK | Fungerar i |
| --- | --- | --- |
| `mob_route` | `Route.current` | anrop i `region` och `server` |
| `mob_find_route` | `Route.find` | anrop i `region` och `server` |
| `mob_navigation` | `RouteRules.read` | anrop i `region` och `server` |
| `mob_start_route` | `Route.start` | anrop i `region`, med `providers` |
| `mob_follow_route` | `Route.follow` | anrop i `region`, med `providers` |
| `mob_set_navigation` | `RouteEdit.apply` | anrop i `region`, med `providers` |

De här funktionerna kom i API 1.177. Det som inte kan följa `mob_navigate` returnerar `unsupported`. Det gör även `mob_find_route` om en plugin [hittar vägarna](providers.md#pathfinding) för mobbens typ, och en sådan mobb följer inte heller någon rutt. I en leverantörs anrop, som `mob_ai`, returnerar läsningarna och `mob_start_route` `wrong_phase`. I en händelse mitt i en mobbs tur, som skada den gör, kan de returnera `conflict`. Fråga då från en uppgift i nästa tick.

### Mobbars beteende {#mob-behavior}

`Behavior.read` berättar om en mobb agerar på egen hand, om den försvinner på fredlig, om den står i dagsljus och hur den vrider huvudet. `BehaviorEdit` ändrar de två första. Så här parkerar du en mobb och behåller den på fredlig:

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.mob_behavior.{Behavior, BehaviorEdit, Peaceful}

pub fn park(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    if not (try Behavior.read(ctx, mob)).acts { return false }
    try BehaviorEdit { acts: some(false), peaceful: some(Peaceful.Stays) }.apply(ctx, mob)
    return true
}
```

En mobb som inte agerar kör inga mål, följer inga order och söker inga vägar. Den rör sig fortfarande när den knuffas, träffas eller faller, vilket en mobb med `NoAI` inte gör, och den flyter om dess mål skulle göra det. Båda valen sparas med mobben och gäller tills en plugin tar tillbaka dem. `Peaceful.ByType` återgår till vad dess typ gör.

`in_daylight` är testet som spelet använder för att tända eld på odöda: ljust vid mobbens ögon, under bar himmel, torrt och utanför pudersnö. Det utelämnar slumpen i varje tick och gäller alla mobbar som står där, även en som aldrig brinner.

`mob_look` är `mob_look_at` med din egen hastighet. `turn` är hur många grader huvudet vrids per tick och `tilt` hur många det går upp eller ned som mest, båda från 0 till 180. `head_turn` och `head_tilt` är vad mobben själv använder.

| Funktion | SDK | Fungerar i |
| --- | --- | --- |
| `mob_behavior` | `Behavior.read` | anrop i `region` och `server` |
| `mob_set_behavior` | `BehaviorEdit.apply` | anrop i `region`, med `providers` |
| `mob_look` | `ctx.mob_look` | anrop i `region`, med `providers` |

Även dessa kom i API 1.177. Det som inte är en mobb returnerar `unsupported`, liksom en enderdrake och en skyltdocka. I en leverantörs anrop returnerar `mob_behavior` `wrong_phase`.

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
