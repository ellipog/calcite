---
title: Entiteter
description: Les posisjon, bevegelse og tilstand, og spawn, flytt, skad eller endre entiteter.
---

# Entiteter

En plugin bruker et handle av typen `Entity` for å vise til en entitet og leser den som et `EntitySnapshot`. Entitetskall kjøres i en region og gjelder entitetene der. En [live-instans](live-instance.md#entities) har egne kall for alle entiteter på serveren.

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

Vanlige regionhendelser, oppgaver som følger en spiller og regionkommandoer kan spørre etter lokale entiteter og legge endringer i kø med `world_write`. Ved lesing får du øyeblikksbildet fra den aktive callbacken. Endringer i kø er ikke med. Vellykkede endringer utføres i rekkefølge ved slutten av trinnet. Ved feil forkastes endringene fra kallet. For [mob-AI](providers.md#mob-ai) og [kamp](providers.md#combat) gjelder fortsatt egne leverandørregler.

## Øyeblikksbilder {#snapshots}

`entity_snapshot(entity)` returnerer et `EntitySnapshot`.

| Felt | Innhold |
| --- | --- |
| `entity` | Entitetens handle. |
| `kind` | Registeroppføringen for entitetstypen, til bruk med `id_name`. |
| `uuid_most`, `uuid_least` | UUID-en. |
| `x`, `y`, `z` | Posisjonen. |
| `vx`, `vy`, `vz` | Bevegelsen i blokker per tick. |
| `yaw`, `pitch` | Hvilken vei entiteten ser. |
| `health` | Helse, eller 0 hvis entiteten ikke er av en levende type. |
| `flags` | 1 på bakken, 2 sniker, 4 sprinter, 8 brenner, 16 usynlig, 32 gløder, 64 levende, 128 spiller. |

Kallet gir `stale_handle` hvis entiteten ikke finnes, og `out_of_region` hvis den er i en annen region.

## Tilgang til chunker og søk etter entiteter {#chunk-access-and-entity-queries}

Fra API 1.154 sjekker `ctx.region_owns_chunks(world, min_x, min_z, max_x, max_z)` alle chunkene mellom de to hjørnene, med begge hjørnene inkludert. Omvendte grenser, mer enn 1024 chunker eller en chunk utenfor `i32`-området for blokkkoordinater gir `bad_argument`. Et utdatert verdenshandle gir `stale_handle`.

En region gir bare sann hvis den eier alle chunkene. Chunker lånt ut til dette kallet teller med. For et gyldig område gir serverkonteksten med `whole_world` sann. Global kontekst og live-kontekst gir usann. Resultatet sier ikke hvem som eier chunkene og garanterer verken at de er lastet inn, at du kan skrive eller at du har tilgang ved neste kall.

I `calcite.regions` sjekker `owns_chunk`, `owns_block` og `owns_location` et kvadrat med radius fra 0 til 15 chunker. Standardverdien er 0. `owns_entity` gir usann ved `out_of_region` og sender andre feil videre.

`ctx.entities_in_box_filtered(world, box, filter)` tar en `BlockBox` og et `Filter` som programtillegget registrerte da det sist ble lastet inn. Posisjonstesten, øyeblikksbildet og rekkefølgen er de samme som for `entities_in_box`. Filteret utvider ikke tilgangen.

SDK-funksjonene `entities` og `nearest` tar et valgfritt filter. De tester nøyaktige posisjoner i en `Aabb` med nedre grenser inkludert og øvre grenser utelatt. `nearest` tar et punkt av typen `Vec3` og velger første treff ved lik avstand. Bruk positiv lengde langs hver akse og et punkt med endelige koordinater.

`count_in_block` gir `none` utenfor regionen og `some(0)` for en tilgjengelig blokk uten treff.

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

## Våpen i angrep {#attack-weapons}

Bruk `AttackWeapon.read(ctx, entity)` i en region eller med `whole_world`. For en spiller sender du inn resultatet fra `ctx.player_entity(player)`. I en live-instans bruker du `AttackWeapon.live(ctx, entity)` (`live_entity_weapon`). Kallet leser stabelen slik den er nå. Endringer i kø får virkning når de er gjennomført.

Feltet `source` har typen `WeaponSource`. For spillere har hånden som utfører et støt førsteprioritet, deretter et aktivt spinnangrep og til slutt hovedhånden. Spinnangrepet kan være ubevæpnet selv om spilleren holder en gjenstand. Skapninger og rustningsstativer bruker hovedhånden. Det valgfrie feltet `item` er en frittstående `ItemEdit`. Endringer i kopien påvirker ikke enheten.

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

Vanlige piler og spektralpiler lagrer våpenet og gjenstanden som kan plukkes opp, hver for seg. `saved_launcher()` kjenner igjen bue og armbrøst på den lagrede ID-en og beholder andre ID-er som `SavedLauncher.Other(id)`. En kommando kan angi stabelen, og treff kan slite ut våpenet. ID-en alene sier ikke hvordan pilen ble skutt. Treforker, snøballer og iskuler bruker sin egen stabel. SDK-et beholder ukjente kilder som `WeaponSource.Other(name)`. Fyrverkeriraketter har ingen våpenplass.

## Gjenstand i bruk {#active-item-use}

`ActiveUse.read(ctx, entity)` leser gjenstanden en spiller, en levende skapning eller et rustningsstativ brukte ved siste oppdatering. `ActiveUse.player(ctx, player)` finner entiteten med `player_entity`. Begge bruker `entity_active_item` i `RegionCtx` eller `ServerCtx`. Tilbakekallet må ha tilgang til den lokale entiteten. Det kreves ingen ekstra tillatelse. I `LiveCtx` bruker `ActiveUse.live(ctx, entity)` kallet `live_entity_active_item` med tillatelsen `live`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.active_items.{ActiveUse}

pub fn using_player_item(ctx: RegionCtx, player: Player) -> String? ! AbiError {
    let active = try ActiveUse.player(ctx, player) else return none
    return some("{active.item.item_id()} {active.elapsed()}/{active.duration}")
}
```

Lesingen endrer ingenting og ser bort fra ventende endringer i inventarplassene. Hvis ingen gjenstand er i bruk eller det mangler en brukbar stabel, er den navnløse NBT-sammensetningen tom og resultatet blir `none`. Ellers er `hand` en Int (`HAND_MAIN` = 0 eller `HAND_OFF` = 1) og `item` en Compound som leses som en egen `ItemEdit`. Bruk `item_id()` og `amount()` på stabelen.

`duration`, `remaining` og det valgfrie feltet `block_delay` er antall tikk med fortegn av typen Int. Bare `remaining` kan være negativ. `elapsed()` trekker `remaining` fra `duration` i `i64`. Bare spillere kan ha en forsinkelse før blokkering. Den tar hensyn til standardverdier, overstyringer og fjerning. `blocking()` gir true hvis forsinkelsen finnes og har gått ut. Det sier ingenting om treff eller skade. For spillere er `duration` varigheten bruken startet med. For mobber regnes den ut fra stabelen de bruker nå.

Lesingen mislykkes hvis handlet er utdatert, entiteten ikke er levende, bindingen mangler, regionen er feil eller svaret er større enn 1 MiB. I `entity_land` og `mob_item_damage` kan ikke hendelsens egen mob leses, og du får `wrong_phase`.

## Styring av entiteter {#actor-controls}

I en `LiveCtx` bruker `ActorControls.read(ctx, entity)` fra `calcite.actor_controls` kallet `live_actor_controls` med tillatelsen `live`. Du får alltid `horizontal_collision` og `vertical_collision`. Hvis det mangler data om terrenget eller blokkene, er `climbing` lik `none`. Kallet ber aldri om chunker.

For spillere er `source` en `ControlSource.Player` med siste tastestatus i `PlayerKeys`. Bitene i `input_flags` svarer til `forward()` (1), `backward()` (2), `left()` (4), `right()` (8), `jump()` (16), `sneak()` (32) og `sprint()` (64). Venstre gir positiv verdi på `sideways_axis()` og framover på `forward_axis()`. Motsatte retninger opphever hverandre. Kallet anslår verken spillerens dreievinkel eller styresignal oppover.

For mobber og rustningsstativer inneholder `ControlSource.Mob` en `MobControls` med `body_yaw`, `sideways`, `upward`, `forward` og `jumping`. Kallet måler ingen forflytning og forutsier ingen bevegelse. Det mislykkes hvis handlet er utdatert, entiteten er ekstern eller ikke er levende, eller svaret overstiger 1024 byte.

## Gjenstander på bakken {#dropped-items}

Bruk `calcite.dropped_items` med et `minecraft:item` i en region eller med `whole_world`. De to valgfrie UUID-ene har ulike roller. `owner` begrenser hvem som kan plukke opp gjenstanden, til én spiller. `thrower` registrerer hvem som kastet den. `ready_for` sjekker bare eieren og ventetiden. Bindingen til stabelen, beskyttelse, hendelser og plass i inventaret spiller også inn. Trakter ser bort fra både eieren og ventetiden, og mobber ser bort fra eieren.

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

`DropEdit.apply` legger én endring i kø med `world_write`. Felt som utelates, beholder verdien. `clear_owner` og `clear_thrower` fjerner en UUID. En gjenstand som ble opprettet i samme kall, kan ikke endres ennå, så legg feltene i NBT-dataene når du oppretter den. En lesing henter alle NBT-dataene til enheten, og en endring laster stabelen på nytt. Unngå å gjøre dette hvert tikk.

`health` setter den gjenværende helsen til den slupne gjenstanden fra 1 til 32767. Slitestyrken til stabelen endres ikke.

`age` kan være fra -32768 til 32767. Etter 6000 tikk forsvinner gjenstanden. `FROZEN_AGE` stanser aldringen. `pickup_delay` kan være fra 0 til 32767 tikk. Noen mobber sjekker også denne ventetiden. Med `NEVER_PICKUP` teller ventetiden ikke ned. Begge spesialverdiene hindrer sammenslåing. Sett det aktuelle feltet til 0 for å starte levetiden på nytt eller avslutte ventetiden. En live-instans kan endre tidene straks med `live_set_age` og `live_set_pickup_delay`.

Bruk `DropEdit.spawn` for en nøyaktig posisjon med `Vec3` eller `DropEdit.scatter` for et tilfeldig punkt i blokken som `BlockPos` angir. Sistnevnte henter tre verdier fra pluginens strøm av tilfeldige tall med `random_float`, velger et punkt i den midtre halvdelen av hver akse og senker Y med 0.125 blokker, halve høyden på gjenstanden.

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

Angi `owner` og `thrower` etter behov. Du kan ikke bruke `clear_owner` eller `clear_thrower` når du oppretter gjenstanden. Som standard kan den plukkes opp etter 10 tikk.

Begge kallene krever `world_write`. Før en ID reserveres, sjekker `world_drop_item` at stabelen kan lagres og at verken den eller innholdet er bundet. Reglene for beskyttelse og avbrudd i `entity_spawn` gjelder fortsatt. Du får derfor bare et foreløpig handle. Ingen spiller mister gjenstander, og det utstedes ingen kvittering. Verken `item_drop` eller `player_drop_result` utløses.

## Områdeskyer med effekter {#area-effect-clouds}

Bruk `CloudState.read` på en eksisterende `minecraft:area_effect_cloud` i en region eller med `whole_world`. Kallet leser alle NBT-dataene til entiteten. Eierens UUID kan bare leses her. De lagrede effektene har varigheten fra før skalering. `custom_color` viser bare en farge som er satt eksplisitt.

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

`duration` teller tikk etter ventetiden. `-1` slår av tidsgrensen. En endring beholder alderen. Radien må være endelig og ligge mellom 0 og 32. Ventetiden og tiden mellom påføringer kan ikke være negative. Bruk bare innebygde brygg og effekter. En krympende sky med radius under `0.5` forsvinner ved neste aktive tikk.

`put_custom` hopper som standard over en type som allerede finnes. `replace: true` erstatter første treff. `remove_custom` fjerner alle treff. `CloudEdit.apply` legger én sammenslåing med `world_write` i kø. Utelatte felt beholdes. `custom_effects` erstatter hele listen, så samle endringene før du bruker dem. En tom liste tømmer den. Les på nytt i et senere tilbakekall for å kontrollere resultatet.

I `CloudEdit` beholder `none` den nåværende verdien av `base` eller `custom_color`. Ingen av dem kan fjernes på denne måten. Hvis to pluginer redigerer hver sin kopi av den samme effektlisten, kan begge kallene lykkes, og den andre listen erstatter den første.

## Sladder blant landsbyboere {#villager-gossip}

Les dataene til en landsbyboer eller zombielandsbyboer i en region eller med `whole_world`. En live-instans kan bruke `VillagerGossip.live(ctx, entity)`. Begge kallene leser hele NBT-strukturen til entiteten én gang. Ta vare på resultatet for å slå opp flere UUID-er.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.gossip.{VillagerGossip}

pub fn reputation(ctx: RegionCtx, villager: Entity, subject: Uuid) -> i64 ! AbiError {
    let saved = (try VillagerGossip.read(ctx, villager)) else return 0
    let points = saved.by_target.get(subject) else return 0
    return points.weighted()
}
```

`VillagerGossip.from_nbt(tag)` tar imot en lagret NBT-struktur du allerede har lest. Mangler feltet `Gossips`, får du `none`. En tom liste gir en tom `by_target`-tabell. Ugyldige oppføringer gir `bad_layout`. Sladdertyper som SDK-en din ikke kjenner, hoppes over. Lesekallene gir `budget_exceeded` ved mer enn 1 MiB.

Hver `Reputation` inneholder de opprinnelige poengene. `weighted()` vekter `major_negative` med −5, `minor_negative` med −1, `minor_positive` med 1, `major_positive` med 5 og `trading` med 1. Summen er en `i64`. Prisene avhenger også av handelstilbudet og andre effekter.

## Omdanning av skapninger {#mob-conversions}

Bruk `calcite.conversions` i en native plugin med `live`. Målet må være en levende, lokal skapning fra grunnspillet i en helt innlastet chunk. `live_conversion_state` leser én type omdanning uten å flytte telleren eller trekke tilfeldige tall. `live_conversion_edit` gjør endringen straks og returnerer `true` bare hvis noe ble endret. Beskyttelse kan hindre endringen. Et opptatt mål gir `conflict`. Når serveren behandler entiteter på flere tråder, er alle mål opptatt under `LIVE_CALL_ENTITY_TICK`. Bruk `LIVE_CALL_TICK_END` i stedet.

Eksemplet begrenser gjenstående tid for en pågående kur til 100 tikk og beholder spillerens UUID.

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

Ved inaktiv nedtelling og zombifisering er `remaining` lik `none`. SDK-en tar imot tikk fra null og oppover. Null på nedtellingen betyr at spillet forsøker å omdanne skapningen ved neste tikk som oppfyller vilkårene. De vanlige reglene for spawning gjelder fortsatt.

`water` sjekker om `zombie`, `husk` eller `frostbite` har øynene under vann. `powder_snow` sjekker om `skeleton`, `zombie`, `husk` eller `drowned` er i puddersnø uten utstyr som hindrer frysing. Send `none` for å stoppe nedtellingen og nullstille eksponeringen. Uten KI settes begge på pause. Når eksponeringen opphører, nullstilles fremdriften ved neste KI-tikk. Det gjelder også hvis du starter en omdanning på en mob som ikke er eksponert.

`cure` starter en kur for `zombie_villager` eller justerer tiden som gjenstår. Kuren fortsetter selv med KI slått av. Bare starten fjerner Svakhet og gir Styrke. Bruk `quiet` for å slå av startlyden. Styrke har sin egen varighet. Når en skapning lastes inn på nytt under kuren, får den starteffektene igjen, og Styrke kan vare lenger.

`credit` endrer hvilken spiller som får æren for en pågående kur. For både `cure` og `credit` fjerner `none` spilleren fra kuren. En UUID med bare nuller teller som angitt. `retime_cure` beholder spilleren eller starter en kur uten spiller. `stop_cure` stanser kuren og fjerner også spilleren fra den.

For `piglin`, `piglin_brute` og `hoglin` kan `zombification` angi antall tikk som har gått (0 til 300), immunitet eller begge deler. `running` avhenger av biomet ved føttene til skapningen, KI og immunitet. Ved 300 utløses omdanningen på neste tikk som oppfyller vilkårene. Et trygt biom eller immunitet nullstiller telleren ved neste KI-tikk.

## Tidtakere for skapninger {#mob-timers}

`calcite.mob_timers` følger de samme reglene for `live`-tilgang og beskyttelse som omdanninger. Alle valgte felt endres samlet med en gang. Kallet returnerer bare `true` hvis noe ble endret. Eksemplet slukker en lunte som er tent for hånd, og nullstiller tiden som har gått.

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

Slår du bare av `ignited`, begynner creeperen å krympe. KI kan få den til å blåse seg opp igjen. Lunta brenner selv med KI av. Eksplosjonen utløses på et vanlig tikk. `elapsed` kan ikke overstige den nye verdien for `duration` (1 til 32767 tikk). Verken fremdrift eller retning lagres. Klientene får ikke vite fremdriften eller varigheten, så oppblåsingen de viser, kan avvike fra en endret lunte. Ladning dobler grunnradiusen (0 til 64).

Send `none` til `MobTimer.limit_vex` for å fjerne levetidsgrensen. `age_endermite` angir hvor mange tikk en endermite har levd. Bare varig lagring setter telleren på pause. Ved 2400 fjernes skapningen på neste tikk, selv med varig lagring eller KI av. I `cooldown_allay` hindrer -1 kopiering, og 0 tillater det. `reset_allay` setter ventetiden til 6000 tikk.

Bruk `BeeTimers.read` og `BeeEdit` for bier. Setter du `nectar` til `true`, nullstilles `without_nectar`. Med nektar kan verdien ikke være positiv. Nullstiller du `anger_ticks`, tar sinnet slutt, og en bie med KI gir opp målet ved neste tikk. KI kan gjøre bien sint igjen. `since_sting` lagres ikke. Med KI av stopper tellerne for tid siden stikket og tid uten nektar. Ventetiden ved kuben fortsetter å gå. Hvis sinnet varer i mer enn null tikk, må også sluttiden i spillet være positiv og få plass i en `i64`.

| SDK-type | Les | Endre |
| --- | --- | --- |
| `CreeperFuse` | `live_creeper_fuse` | `live_creeper_fuse_edit` |
| `MobTimer` | `live_mob_timer` | `live_mob_timer_set` |
| `BeeTimers` | `live_bee_timers` | `live_bee_timers_edit` |

## Tilstander for mobs {#mob-states}

Fra og med API 1.175 kan `calcite.mob_states` lese og endre hva mobs holder på med. Tilgang og beskyttelse virker som for [tidtakere](#mob-timers). En endring virker med en gang, som om mobens egen KI hadde gjort den. Med KI på kan neste tick endre den igjen. En mob med `NoAI` beholder stillingen, men tellerne går videre. I dette eksempelet setter en panda seg ned og nyser omtrent et halvt sekund senere.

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

`PandaEdit` og `FoxEdit` endrer bare feltene du velger. Gi `MobState` en `LIVE_FIELD_*` fra tabellen. `MobState.turn(ctx, cat, LIVE_FIELD_LYING, true)` får for eksempel en katt til å legge seg. `is_on` leser om noe er på, og `count` leser et tall.

| Mob | Les og endre | Bare les |
| --- | --- | --- |
| Panda | `PandaState`, `PandaEdit` | |
| Rev | `FoxState`, `FoxEdit` | |
| Sniffer | `SnifferState` | |
| Kobbergolem | `GolemState` | `LIVE_FIELD_SHEARABLE` |
| Lama | `Caravan` | `LIVE_FIELD_MAX_TEMPER` |
| Allay | `AllayDance` | |
| Flaggermus | `bat_flight`, `fly_bat`, `LIVE_FIELD_RESTING` | |
| Delfin | `dolphin_treasure`, `lead_dolphin` | |
| Frosk | `frog_tongue`, `aim_frog_tongue` | |
| Katt | `LIVE_FIELD_LYING`, `LIVE_FIELD_HEAD_UP` | |
| Ulv | `LIVE_FIELD_INTERESTED` | `LIVE_FIELD_WET` |
| Hest, esel, muldyr, udød hest | `LIVE_FIELD_REARING` | `LIVE_FIELD_MAX_TEMPER` |
| Isbjørn | `LIVE_FIELD_REARING` | |
| Kamel | `LIVE_FIELD_DASHING` | `LIVE_FIELD_MAX_TEMPER` |
| Nautilus | `LIVE_FIELD_DASHING` | |
| Axolotl | `LIVE_FIELD_PLAYING_DEAD` | |
| Strider | `LIVE_FIELD_SHIVERING` | |
| Skilpadde | | `LIVE_FIELD_GOING_HOME`, `LIVE_FIELD_LAYING_EGG` |
| Torsk, laks, tropisk fisk | | `School` |
| Sau, mooshroom, bogged, snøgolem | | `LIVE_FIELD_SHEARABLE` |
| Svovelkube | | `LIVE_FIELD_SHEARABLE`, `LIVE_FIELD_CAN_EXPLODE` |
| Alle mobs | `LIVE_FIELD_AGGRESSIVE` | `mob_target`, `LIVE_FIELD_GONE_IN_PEACEFUL` |
| Enderman | `LIVE_FIELD_SCREAMING`, `LIVE_FIELD_STARED_AT` | |
| Guardian | `Laser` | `LIVE_FIELD_MOVING` |
| Evoker | `Spell`, `wololo_target`, `set_wololo_target` | |
| Illusioner | `Spell` | |
| Heks | `LIVE_FIELD_DRINKING_TICKS` | `LIVE_FIELD_DRINKING` |
| Heks, illagere, ravager | `LIVE_FIELD_CELEBRATING`, `LIVE_FIELD_TICKS_OUTSIDE_RAID` | |
| Piglin | `dance_piglin`, `stop_piglin`, `LIVE_FIELD_DANCE_TICKS`, `LIVE_FIELD_CHARGING` | |
| Pillager, vex, ghast | `LIVE_FIELD_CHARGING` | |
| Wither | `WitherHead`, `LIVE_FIELD_PORTALS` | |
| Creaking | | `LIVE_FIELD_ACTIVE` |

En panda slutter å rulle etter 32 tick, og den spiser bare så lenge den sitter og holder noe. En rev med KI og uten et levende mål slutter å huke seg ned og legge hodet på skakke i neste tick. En axolotl med KI spiller død i 200 tick. En hest blir stående på bakbeina til du slår av `LIVE_FIELD_REARING`, noen setter seg på den eller den steiler av seg selv. Slår du på `LIVE_FIELD_DASHING`, begynner ventetiden, men dyret får ikke noe dytt. Det gir du med `live_entity_motion`. Med `SnifferState.Digging` kommer det et frø etter 120 tick. `GolemState` beveger bare armene til en kobbergolem, ikke itemene.

For å danse trenger en allay KI-en sin og en platespiller mindre enn 10 blokker unna. Platespilleren trenger ikke å spille. `AllayDance.start` gir `bad_argument` for alle andre blokker og `conflict` for en allay uten KI eller i panikk. Allayen slutter av seg selv når platespilleren slutter å spille, blir ødelagt eller er for langt unna.

`Caravan.join` tar en lama ut av karavanen den er i, og setter den rett bak en annen. Du får `conflict` hvis det står en lama der fra før, og `bad_argument` hvis karavanen ville blitt en ring. Er en av lamaene som endres, beskyttet, skjer det ingenting. En lama begynner ikke å gå av å bli med. En som allerede følger en karavane, går videre bak den nye så lenge den fremste lamaen er i bånd.

En flaggermus velger ofte en annen blokk av seg selv, så kall `fly_bat` hver tick for å lede den. `aim_frog_tongue` retter bare tungen og spiser ingenting. En delfin som får mat, leter etter en ny skatt når den legger i vei.

Angrepet til en guardian teller fra -10. Laseren slår seg på ved 0 og treffer ved 80, eller ved 60 for en elder guardian. `Laser.set_ticks` flytter angrepet fram eller tilbake, og `Laser.turn` viser eller skjuler bare laseren. Uten et mål gir det `conflict` å stille tickene eller slå på laseren. `LIVE_FIELD_DRINKING_TICKS` for en heks kan bare endres mens den drikker.

`Spell.show` løfter armene til en illager i fargen til trylleformelen og kaster ingenting. `set_wololo_target` tar en levende sau og teller bare mens evokeren kaster den trylleformelen. En piglin slutter å danse tidligere hvis den finner noe å slåss mot. Sidehodene på en wither skyter på den du sikter dem mot, så lenge den er synlig innen 30 blokker. Det midterste hodet går tilbake til witherens eget mål i neste tick.

`mob_target` gir none for et mål moben ikke lenger kan angripe, som en spiller som har byttet til creative. En wither går bare gjennom portaler når du har slått på `LIVE_FIELD_PORTALS`. Det lagres ikke, så det er av igjen når witheren kommer ut på den andre siden.

## Kast med fiskestang {#fishing-casts}

`Cast` i `calcite.fishing` er et øyeblikksbilde av ett kast med fiskestanga. Det har UUID-en til fiskeren, hva kroken gjør, entiteten på den, hvor mange tick det er til en fisk kommer, biter eller slipper taket, om vannet regnes som åpent, hvilket hell og hvor mye Agn stanga hadde da den ble kastet ut, og hva senere ventetider trekkes fra. Lesingen sjekker ikke vannet, trekker ingen tilfeldige tall og laster ingen chunk.

`Cast.read(ctx, hook)` fungerer i en region eller med `whole_world`. Bruk den på `hook` fra [`"fishing_hook_state"` og `"fishing_hook_progress"`](events.md#entities). I det første har kroken fortsatt tilstanden den er på vei ut av, men det den fanget, henger der allerede. En live-instans bruker `Cast.live(ctx, hook)`, eller `Cast.of(ctx, player)` for spillerens eget kast. `of` gir `none` når spilleren ikke har snøret ute i verdenen sin.

En krok som flyter, har bare én nedtelling om gangen. `timer` er `Wait` til en fisk begynner å nærme seg, `Approach` til den biter, og deretter `Bite` til den slipper taket, hver med antall tick som gjenstår. Ved `none` trekker spillet neste ventetid i neste tick der kroken er i vannet. Utenfor vannet står nedtellingen stille. Regn kan gjøre ventingen eller tilnærmingen raskere, og et tak kan gjøre den tregere, så følg varslene og ikke klokka.

Bare en live-instans kan endre et kast. Dette eksemplet korter ned en lengre ventetid til 100 tick.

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

`retime` setter nedtellingen til så mange tick og returnerer `true` bare hvis det endret den. En ventetid kan være et hvilket som helst tall fra 1, en tilnærming 1 til 80 og et bitt ikke mer enn det har igjen. `restart` avslutter en tilnærming eller et bitt og trekker en ny ventetid. Begge virker med en gang. Resten skjer i de neste tickene til kroken, med de vanlige lydene, partiklene og varslene. `restart` varsler ikke om et tapt bitt. Med Agn kan trekningen gi null eller mindre, og da blir `timer` stående på `none` til neste tick der kroken er i vannet.

Begge sammenligner først øyeblikksbildet med kroken. Hvis en annen nedtelling går nå, eller den har et annet antall tick igjen, endrer de ingenting og gir `conflict`. Les kastet på nytt i hver tick og etter hver endring. Fiskeren må kunne fiske med kastet: være i live, ikke være tilskuer, ha ei fiskestang i en av hendene og være innenfor lengden på snøret. Et kast som er borte, erstattet eller etterlatt i en annen verden, gir `stale_handle`, en chunk som ikke er helt innlastet, gir `not_found`, og vern ved kroken eller fiskeren gir `conflict`. En opptatt krok gir også `conflict`. Når serveren behandler entiteter på flere tråder, er alle kroker opptatt under `LIVE_CALL_ENTITY_TICK`. Bruk `LIVE_CALL_TICK_END` i stedet.

`CastEdit` velger hva et kast trekker senere ventetider og tilnærminger fra. Bruk den i samme tick som kastet, så gjelder den også den første ventetiden. I dette eksemplet begynner hver fisk i et kast å nærme seg etter 40 til 80 tick i vannet, uansett stang og vær.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastEdit}

pub fn steady(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let edit = CastEdit { wait: some((40, 80)), lure: some(false), rain: some(false), sky: some(false) }
    return try edit.apply(ctx, cast.hook)
}
```

| `CastEdit` | I `Cast` | Spillets egen verdi | Hva den velger |
| --- | --- | --- | --- |
| `wait` | `wait_range` | 100 til 600 | Antall tick til en fisk begynner å nærme seg, før Agn. Minst 1. |
| `approach` | `approach_range` | 20 til 80 | Antall tick til den biter, fra 1 til 80. |
| `angle` | `angle_range` | 0 til 360 | Hvor den starter, i grader fra -360 til 360. 0 er sør for kroken, og 90 er øst. Derfra viker den litt etter litt av. |
| `lure` | `lure_counts` | `true` | Om Agn på stanga korter ned ventetidene. |
| `rain` | `rain_counts` | `true` | Om regn gjør en fisk raskere. |
| `sky` | `sky_counts` | `true` | Om et tak gjør den tregere. |

Det du utelater, forblir som det er. `apply` sjekker hele endringen først og returnerer `true` bare hvis noe ble endret. Den krever en fisker som kan fiske med kastet, som over, men virker uansett hva kroken gjør. Nedtellingen som er i gang, fortsetter, så kall `restart` for å trekke fra det nye området med en gang. Hvis Agn teller, må den lengste ventetiden være mer enn `cast.lure`. Ellers ville det aldri komme noen fisk, og `apply` gir `bad_argument`.

Innstillingene gjelder for hver fisk i dette kastet og følger med hvis kroken havner i en annen verden. Neste kast starter med spillets egne verdier. Et kast som ingen endrer, trekker de samme tilfeldige tallene som uten plugin. Ingen plugin kan starte en tilnærming eller et bitt, velge hvor lenge et nytt bitt varer, eller feste en entitet på kroken, og `"projectile_launch"` kan ikke velge disse innstillingene.

`open_water` er det loot-tabellen går etter. Spillet sjekker vannet bare mens en fisk nærmer seg eller biter, og én mislykket sjekk gjelder til den fisken er borte. Resten av tiden er verdien `true`, uansett hvordan vannet er. `attached` uten `caught` betyr at entiteten er i en annen region eller borte, noe kroken oppdager i neste tick. Verken nedtellingene eller innstillingene lagres.

| SDK | Funksjon |
| --- | --- |
| `Cast.read` | `entity_fishing_hook` |
| `Cast.live` | `live_hook_state` |
| `retime` | `live_hook_timer_set` |
| `restart` | `live_hook_restart` |
| `CastEdit.apply` | `live_hook_edit` |

En live-instans kan også [dra i snøret eller sveive det inn](live-instance.md#entities).

## Kall {#calls}

Alle kall som tar en entitet, kan også gi `stale_handle` for en entitet som er borte, og `bad_handle` for et handle som ikke tilhører en entitet. Kall som endrer noe, krever `world_write`. En entitet som spawnes av et kall, kan endres senere i det samme kallet.

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `entity_snapshot(entity)` | Leser entiteten som beskrevet ovenfor. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Leser gjeldende kilde og den valgfrie stabelen. | `out_of_region`, `bad_argument` for andre typer, `unsupported` eller `wrong_phase` når kallet mangler innsyn, `budget_exceeded` over 1 MiB. Kallet gir `conflict` hvis en annen tråd har ansvaret for enheten. |
| `entity_fishing_hook(hook)` | Leser en fiskekrok, som [`Cast.read`](#fishing-casts). | `bad_argument` for en annen entitet. `out_of_region`. |
| `entities_in_box(world, box)` | Gir spillere i innloggingsrekkefølge, deretter andre entiteter sortert etter entitets-ID. | `out_of_region` hvis en av chunkene i boksen ligger utenfor regionen. `bad_argument` for en boks der hjørnene er byttet om, eller som dekker over 1024 chunker. `stale_handle` hvis verdenen ikke er lastet inn. |
| `entity_filter(spec)` | Filteret for det `spec` ber om, en sammensatt NBT-tagg med `types`, `type_tag` og `category`, alle valgfrie. Samme `spec` gir alltid samme filter. Kalles av [`@entity_filter`](events.md#entity-filters). | `bad_argument` for en ukjent nøkkel eller kategori eller en verdi av feil type. `bad_layout` for byte som ikke er en sammensatt NBT-tagg. `budget_exceeded` ved mer enn 64 filtre i én plugin. `not_found` etter innlasting for et filter pluginen aldri laget. |
| `entity_matches(entity, filter)` | Om en entitet, spiller eller ikke, slipper gjennom et filter. | `bad_handle` eller `stale_handle` for et filter som ikke er pluginens. `out_of_region`. |
| `entity_spawn(world, kind, at, nbt)` | Legger en forespørsel om å summone en entitet i denne regionen i kø, som med `/summon`, og returnerer handlet. `nbt` er en sammensatt NBT-tagg med ekstra data, eller tom. | `denied` for en type som ikke kan summones, eller som ikke er tillatt på vanskelighetsgraden fredelig. `bad_argument` for en posisjon utenfor verdenen, `nbt` med `Passengers` eller en tagg som ikke er sammensatt. `bad_layout` for byte som ikke er én NBT-tagg. `bad_handle` for en `kind` som ikke er en enhetstype. `stale_handle` hvis verdenen ikke er lastet inn. `out_of_region`. `wrong_phase` i et `mob_ai`-kall, og i en håndterer for `"player_death"` når spilleren dør mens entitetene kjører ticken sin. |
| `entity_remove(entity)` | Fjerner en entitet som ikke er en spiller, uten å drepe den eller slippe items. | `denied` for en spiller. `out_of_region`. |
| `entity_teleport(entity, to)` | Teleporterer en lokal entitet. En spiller som teleporteres ut av regionen, går via barrieren. | `bad_argument` for en posisjon utenfor verdenen eller en vinkel som ikke er endelig. `bad_handle` eller `stale_handle` for verdenen. `denied` i en håndterer for `"player_teleport"`. `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | Setter hastigheten, i blokker per tick. | `bad_argument` hvis en av aksene ikke er endelig eller er over 10 i en av retningene. `out_of_region`. |
| `entity_swing(entity, hand, kind, duration, to_self)` | Legger en bevegelse i kø uten å nullstille angrepsstyrken. Hovedhånden er 0, den andre er 1. Type 0 uten bevegelse, 1 for et slag og 2 for et stikk. Varighet i tikk. Bruk `to_self` for å vise den til spilleren selv. Kallet lykkes uten bevegelse i den første halvdelen av en tidligere bevegelse, eller hvis gjenstanden i spillerens hånd ikke kan svinges. En bevegelse kan ikke avsluttes før tiden, så en lang skjuler figurens andre bevegelser i halve sin varighet. | `bad_argument` for en ikke-levende figur, ukjent hånd eller type eller negativ varighet. `out_of_region`. |
| `projectile_hit_entity(projectile, target, use_point, at)` | Ber et prosjektil treffe en annen entitet. Før `projectile_hit` sjekker serveren begge entitetene, chunkene, regionen og beskyttelsen på nytt. Avbrytes treffet, passerer prosjektilet målet. Ingenting skjer når prosjektilet ikke kunne ha truffet målet i lufta: en gjenstand eller en markør, en spiller eieren ikke får skade, en pil som sitter fast i en blokk, eller en trefork som allerede har gjort skaden sin. Punktet angir hvor spillhendelsen for nedslaget skjer uten å flytte prosjektilet eller gi det et ekstra tidssteg. | `bad_argument` hvis det ikke er et prosjektil, det treffer seg selv eller punktet er ugyldig. `out_of_region` for ulike verdener eller et punkt utenfor regionen. |
| `entity_damage(entity, amount, source, attacker)` | Gir skade etter serverens skaderegler, som `/damage`. `source` er en skadetype, og `attacker` er en mob i denne regionen, eller null-handlet hvis ingen angriper. Ingen spiller får æren for skaden, men en mob som en spiller har skadet i løpet av de siste 100 tickene, regnes fortsatt som drept av spilleren. | `bad_argument` for en skade som er negativ eller ikke endelig, en `source` som ikke er en skadetype, eller en angriper som er en spiller eller et tamt dyr med eier. `out_of_region`. |
| `entity_damage_with(entity, amount, source, context)` | Legger et treff med `DamageSource` i kø. Sett `damage_type` til handle for skadetypen. Angi direkte entitet i `direct`, angriperen i `attacker` og posisjon med flagg 512. Andre flagg og `reserved` må være null. Send en sammensatt NBT-tagg i nettverksformat på opptil 4096 byte. Treffet teller selv om `direct` eller `attacker` er borte da, som en snøball etter sitt eget treff. API 1.128. | `bad_argument` for ugyldig kilde, mengde eller lengde. `bad_layout` for ugyldig NBT. `out_of_region`. Utilgjengelig under mobbens egen tur. |
| `entity_hurt_animation(entity, yaw, viewer, to_self)` | Legger et synlig treff i kø uten skade eller tilbakeslag. Velg én mottaker per kall eller bruk `none` for alle spillere som følger entiteten. Spillere følger ikke seg selv, så slå på `to_self` for å vise treffet også til spilleren som treffes. `yaw` er retningen treffet kommer fra, i grader med klokken fra rett fram. Den vipper kameraet til spilleren som treffes, og alle andre ser den samme animasjonen uansett vinkel. | `bad_argument` hvis entiteten ikke er levende eller vinkelen ikke er endelig. `stale_handle` for en mottaker som har dratt eller er død. `out_of_region` hvis entiteten eller mottakeren er utenfor regionen. |
| `entity_heal(entity, amount)` | Helbreder opptil maksimal helse. | `bad_argument` for en verdi som er negativ eller ikke endelig. `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Legger til en mob-effekt. `duration` er i tick, eller -1 for ubegrenset varighet. `flags` er 1 for omgivelseseffekt, 2 for å vise partikler og 4 for å vise ikonet. | `bad_argument` for en varighet på 0 eller under -1, en forsterker utenfor 0 til 255 eller et annet flagg. `out_of_region`. |
| `entity_remove_effect(entity, effect)` | Fjerner en mob-effekt. | `bad_argument` for noe som ikke er en mob-effekt. `out_of_region`. |
| `entity_nbt_read(entity)` | Entitetens NBT slik `/data get entity` viser den. | `out_of_region`. `budget_exceeded` over 1 MiB. |
| `entity_nbt_merge(entity, nbt)` | Fletter NBT inn i entiteten som med `/data merge entity`. | `denied` for en spiller. `bad_layout` for byte som ikke er én NBT-tagg, `bad_argument` for en tagg som ikke er sammensatt. `out_of_region`. `budget_exceeded` over 1 MiB. |
| `entity_nbt_remove(entity, name)` | Fjerner ett felt når endringen utføres. `CustomName` tar for eksempel bort navnet. Punktum er en del av navnet. Hvis feltet mangler, skjer ingenting. Entiteten kan lagre en standardverdi neste gang. Fjerner du `Item` fra en gjenstand på bakken, forsvinner den. | `denied` for en spiller eller for `id`, `UUID` eller `Pos`. `bad_argument` hvis navnet er tomt eller lengre enn 65535 byte. `out_of_region`. |

Kallene som endrer noe, gir også `wrong_phase` der det ikke er lov å endre entiteter, for eksempel i en tillatelsessjekk. I et `"mob_ai"`-kall virker endringer av entiteter som allerede finnes, bare på moben som handler ([mob-AI](providers.md#mob-ai)).

Ved lesing får du med spillernes NBT og nøklene som er bevart for egendefinerte entiteter. Fletting bevarer entitetens UUID og kan i likhet med kommandoen ikke endre spillere. Velgere godtar registrerte typer, for eksempel `@e[type=my_plugin:wisp]`. En bevart nøkkel med samme navn som et egendefinert datafelt angir verdien i feltet hvis den passer med feltets kodek.

Denne pluginen får alle mobs innenfor 8 blokker fra en bjelle til å gløde når en spiller klikker på bjellen:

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

Den trenger `events` og `world_write`. Nær kanten av en region kan boksen stikke utenfor, og da gir `entities_in_box` feilen `out_of_region`.

## Skade og restitusjon {#damage-and-recovery}

Kall `explain_hit` fra en behandler for `entity_damage` for å undersøke ett treff. Hendelsens `amount` er skaden før skjold og rustning tas med i beregningen. Under nedkjølingen kan verdien være bare den delen som overstiger terskelen fra forrige treff.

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

`HitDetails.read(ctx)` fungerer også i `entity_death` og `player_death`. Den synlige posisjonen i `origin` kan komme fra entiteten som traff direkte. `explicit_origin()` gir bare et punkt som ble angitt uttrykkelig for treffet. Begge utelater posisjoner utenfor regionen din.

Bruk `HitRequest.queue(ctx, target, amount)` med en registrert `damage_type` for å legge et treff i kø med `world_write`. Angir du `attacker`, må du også angi en entitet i `direct`. Ingen av dem kan være en spiller eller et dyr med eier. Tjeneren bruker skadereglene, og treffet kan fortsatt avbrytes.

Bruk `Recovery.read(ctx, entity)` i et region- eller serverkall og `Recovery.live(ctx, entity)` i et live-kall. For spillere, mobber og rustningsstativer er `last_hurt` terskelen for neste treff. Den kan avvike fra helsen som gikk tapt.

Hvis du bare endrer antallet, fortsetter nedtellingen. Nullstill begge i et live-kall for å fjerne piler og brodder fra kroppen med en gang. Dette lar `damage_cooldown` og `last_hurt` stå uendret og returnerer true bare hvis noe ble endret.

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

## Entitetsmaler {#entity-templates}

`EntityTemplate.parse(ctx, text)` leser opptil 64 KiB SNBT med høyst 64 nivåer av nøsting. Bruk `EntityTemplate.from_nbt(ctx, tag)` hvis du allerede har en sammensatt tagg. Begge slår opp strengen `id` som en entitetstype. `id()` gir det fullstendige navnet, og `nbt()` gir en ny kopi. Du kan beholde malen mellom kall.

```calx
import calcite.{AbiError, Entity, RegionCtx, Vec3, World}
import calcite.entity_templates.{EntityTemplate}

pub fn pig(ctx: RegionCtx, world: World, at: Vec3) -> Entity ! AbiError {
    let pet = try EntityTemplate.parse(ctx, #"{id:pig,Tags:['pet']}"#)
    return try pet.spawn(ctx, world, at)
}
```

Oppgi posisjonen når du oppretter entiteten. Maler avviser `Pos`, `leash` og `RaidId` på rotnivå og reserverer `UUID`, `UUIDMost`, `UUIDLeast`, `Passengers`, `Riding` og `RootVehicle` på alle nivåer, også i egne data. Andre referanser, som en eier, et lag eller minnene i hjernen, kopieres som de er.

`spawn` slår opp navnet på nytt og kaller `entity_spawn` i en region, eller på serveren med `whole_world`. Det krever `world_write`. Oppgir du bare en ID, brukes de vanlige standardverdiene. Innlesingen sjekker ikke om typen kan tilkalles. Hver forespørsel som godtas, reserverer et nytt handle. Verdenen kan fortsatt avvise opprettelsen etter kallet.

## Visnings- og interaksjonsentiteter {#displays-and-interactions}

`calcite.displays` endrer lagrede entiteter for alle som ser dem. Bruk `RegionCtx` eller `ServerCtx` med `whole_world`. Oppretting og endring krever `world_write` og trer i kraft ved slutten av steget. Bruk et virtuelt objekt når bare én spiller skal se det.

`DisplayState.read` gir transformasjonen, belysningen og innholdet. Bredden og høyden på en visning styrer når klienten slutter å tegne den. På en interaksjon endrer de treffboksen. `Interaction.read` gir også siste angrep og siste bruk hvis de finnes, begge med spillerens UUID og tidspunktet i spilltikk.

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

Det siste argumentet til `DisplayEdit.apply` angir en ny forsinkelse i tikk før interpolasjonen starter. Serveren sender den til alle som ser visningen, og utelater den ved lagring. `teleport_duration` godtar 0 til 59 tikk. `Brightness` setter blokklys og himmellys fra 0 til 15 hver. `clear_brightness` fjerner overstyringen, slik at verden lyser opp visningen igjen. Redigereren avviser negative mål og varigheter, transformasjoner med ikke-endelige verdier og rotasjonskvaternioner med lengde null.

`DisplayEdit.update` bruker `entity_display_update` til å legge nye innstillinger for én eksisterende visningsentitet i kø uten å laste innholdet på nytt. Det krever `world_write`. Eksempelet gir tilbake den forrige startforsinkelsen og erstatter transformasjonen med en skalering på 2 langs alle akser.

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

Angi minst én innstilling. Utelat `text`, `block`, `style` og `item_display`. Bruker du `matrix`, oppgir du 16 `f32`-verdier rad for rad og utelater `transformation`. Bruk `clear_brightness` for å få tilbake lyset fra verden og sett `glow_color_override` til `some(-1)` for å fjerne den valgte glødefargen.

`interpolation_delay` kaller `entity_display_delay` for å lese startforsinkelsen som serveren holder rede på, i tikk med fortegn. Den sier ikke hvor mye tid som gjenstår hos klienten. Utelater du `start_interpolation`, beholder klienten starttidspunktet. Da påvirker ikke endringer i `width`, `height`, `view_range`, `glow_color_override` og `teleport_duration` en animasjon som er i gang. Endrer du transformasjonen, `billboard`, `brightness`, skyggeinnstillingene eller `interpolation_duration`, hopper animasjonen. Skal du endre disse underveis, angir du `some(0)` som forsinkelse og setter `interpolation_duration` til antall tikk som gjenstår. `DisplayEdit.update` virker også på en visningsentitet det samme kallet har opprettet, eller en som en `entity_spawn`-behandler får beskjed om. Angir du en forsinkelse, starter interpolasjonen på nytt selv om du oppgir null en gang til. Angi `teleport_duration` og vent på neste sporingsoppdatering før du flytter visningsentiteten.

`entity_display_update` tar en navnløs NBT-compound på opptil 4096 byte. Bruk feltnavnene fra lagringen og eventuelt heltallet `start_interpolation`. `interpolation_duration`, `teleport_duration` og `glow_color_override` er heltall. `billboard` er en streng. `view_range`, `shadow_radius`, `shadow_strength`, `width` og `height` er endelige, ikke-negative verdier av typen float. For `brightness` sender du en compound med heltallene `block` og `sky` eller byteverdien `0b` for å fjerne overstyringen. `transformation` tar en liste med 16 float-verdier rad for rad eller en compound med fire lister med float-verdier. `translation` og `scale` har 3 verdier hver, `left_rotation` og `right_rotation` har 4 hver.

Bruk `DisplayEdit.spawn` med `DisplayKind.Item(some(stack))` for en `ItemEdit`. Senere kan du endre `item_display` og beholde stabelen. Sammenslåing av gjenstandskomponenter erstatter ikke nødvendigvis hele stabelen. For en blokkvisning gir du en ferdig oppslått `BlockData`.

## Ordrer til mobs {#mob-orders}

En plugin kan si hva en mob skal gjøre uten å erstatte AI-en. `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` og `mob_attack` virker på alle mobs i regionen fra hendelser, oppgaver og kommandoer. Det krever rettigheten `providers` og en vert fra 1.45. Denne pluginen sender jerngolemer etter en spiller som angriper en annen:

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

Moben følger en ordre én gang, neste gang den tenker. Målene eller hjernen til moben kjører fortsatt og kan endre sti eller angrepsmål etterpå. Gi ordren på nytt hvis moben skal holde på den. Den siste ordren av hver type teller. Hvis en [`"mob_ai"`-leverandør](providers.md#mob-ai) erstatter typen eller legger et lag rundt den, går ordrene fra `act` foran en ordre av samme type gitt her.

En ordre faller bort hvis moben ikke tenker når det blir dens tur, som med `NoAI`, eller hvis chunken ikke oppdaterer entiteter. Den venter mens `/tick freeze` er på. Det som ikke er en mob, gir `unsupported`. Det gjelder også en enderdrage og en mannequin. En mob i en annen region gir `out_of_region`. Hvilke angrepsmål en mob velger, og hva `mob_attack` kan treffe, er det samme som for [mob-AI](providers.md#mob-ai).

### Ruter for mobs {#mob-routes}

`Route.find` gir ruten en mob ville tatt til en blokk, med sin egen størrelse, sine stikostnader og sine grenser. Ingenting flyttes. `Route.current` gir ruten moben er på, og `follow` sender den langs en rute. Denne funksjonen sender en mob til en port bare hvis den kan komme innen 2 blokker fra porten over høyst 24 blokker:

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

Et søk starter der moben er. En mob som går, må stå på bakken, være i en væske eller ri på noe. Søket leser bare innlastede chunker og besøker høyst `most_nodes` blokker, slik mobens egne søk gjør. Hvis målet ikke kan nås, er `arrives` false, og ruten slutter så nær som søket kom. Du får `none` hvis det ikke finnes noen rute, hvis moben ikke kan lete etter en nå, eller hvis målet ligger utenfor verdensgrensen eller i en chunk som ikke er lastet inn. For en rute til en entitet sender du inn blokken den står i. Hvert søk koster like mye som et av mobens egne, så ikke kjør et søk for hver mob i hver tick.

En rute er et øyeblikksbilde. Blokker endrer seg og moben flytter seg, så den leter etter ruten på nytt når den setter av gårde, og går bare hvis den fortsatt slutter ved samme blokk. Ellers fortsetter den som før. En ordre gir ikke noe resultat, så les `Route.current` i en senere tick for å se om moben gikk. `follow` er en ordre av samme type som `mob_navigate` og `mob_stop`.

`Route.start` søker og sender moben av gårde i ett kall, og returnerer om den går. Moben tar ruten når kallet returnerer, så svaret holder med mindre det samme kallet også endrer verdenen på veien. Det er false hvis det ikke finnes noen rute, hvis målet ligger utenfor verdensgrensen eller i en chunk som ikke er lastet inn, eller hvis moben ikke kan sette av gårde nå, for eksempel med `NoAI`. Etterpå kan dens egne mål endre ruten igjen, som etter enhver ordre.

`RouteRules.read` gir hvordan moben tar seg fram, grensene dens og hva rutene kan gjøre. `RouteEdit` endrer hva de kan gjøre. Med `floats` går rutene langs vannflaten i stedet for bunnen. Med `opens_doors` går de gjennom lukkede tredører, og med `passes_doors` gjennom åpne dører. Slik holder du rutene til en mob unna alle dører:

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

En endring gjelder når kallet returnerer, fra den neste ruten moben leter etter. En rute gjennom en lukket dør åpner den ikke. Da må moben ha en AI som gjør det, slik en landsbyboer har. En ku blir stående foran døren. Innstillingene varer så lenge moben er lastet inn, og lagres ikke. Spillet setter noen selv, som dørene til en vindicator under et raid, og det erstatter dine.

| Funksjon | SDK | Virker i |
| --- | --- | --- |
| `mob_route` | `Route.current` | kall i `region` og `server` |
| `mob_find_route` | `Route.find` | kall i `region` og `server` |
| `mob_navigation` | `RouteRules.read` | kall i `region` og `server` |
| `mob_start_route` | `Route.start` | kall i `region`, med `providers` |
| `mob_follow_route` | `Route.follow` | kall i `region`, med `providers` |
| `mob_set_navigation` | `RouteEdit.apply` | kall i `region`, med `providers` |

Disse funksjonene kom i API 1.177. Det som ikke kan følge `mob_navigate`, gir `unsupported`. Det gjør også `mob_find_route` hvis en plugin [finner stiene](providers.md#pathfinding) for mobens type, og en slik mob følger heller ingen rute. I kallene til en leverandør, som `mob_ai`, gir lesingene og `mob_start_route` `wrong_phase`. I en hendelse midt i turen til en mob, som skade den gjør, kan de gi `conflict`. Spør da fra en oppgave i neste tick.

### Oppførselen til mobs {#mob-behavior}

`Behavior.read` forteller om en mob handler på egen hånd, om den forsvinner på fredelig, om den står i dagslys, og hvordan den vender hodet. `BehaviorEdit` endrer de to første. Slik parkerer du en mob og beholder den på fredelig:

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.mob_behavior.{Behavior, BehaviorEdit, Peaceful}

pub fn park(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    if not (try Behavior.read(ctx, mob)).acts { return false }
    try BehaviorEdit { acts: some(false), peaceful: some(Peaceful.Stays) }.apply(ctx, mob)
    return true
}
```

En mob som ikke handler, kjører ingen mål, følger ingen ordrer og leter ikke etter stier. Den beveger seg fortsatt når den blir dyttet, truffet eller faller, noe en mob med `NoAI` ikke gjør, og den flyter hvis målene dens ville gjort det. Begge valgene lagres med moben og varer til en plugin tar dem tilbake. `Peaceful.ByType` går tilbake til det typen gjør.

`in_daylight` er testen spillet bruker for å tenne på vandøde: lyst ved øynene til moben, under åpen himmel, tørt og utenfor puddersnø. Den utelater tilfeldigheten i hver tick og gjelder enhver mob som står der, også en som aldri brenner.

`mob_look` er `mob_look_at` med din egen fart. `turn` er hvor mange grader hodet vender seg per tick, og `tilt` hvor mange det går opp eller ned på det meste, begge fra 0 til 180. `head_turn` og `head_tilt` er det moben bruker selv.

| Funksjon | SDK | Virker i |
| --- | --- | --- |
| `mob_behavior` | `Behavior.read` | kall i `region` og `server` |
| `mob_set_behavior` | `BehaviorEdit.apply` | kall i `region`, med `providers` |
| `mob_look` | `ctx.mob_look` | kall i `region`, med `providers` |

Også disse kom i API 1.177. Det som ikke er en mob, gir `unsupported`, og det gjør også en enderdrage og en mannequin. I kallene til en leverandør gir `mob_behavior` `wrong_phase`.

## Utstyr på skapninger {#mob-equipment}

`WornEquipment.read` leser utstyret til en levende entitet som ikke er en spiller, også rustningsstativer og utstillingsdukker. Bruk `live` i en live-instans. Gjenstandene er egne kopier. `ItemEquipment.read` tar med endringer i stabelen. Bruk `ItemEquipment.defaults(ctx, id)` for en ny gjenstand. Uten en foretrukket plass velger `preferred_slot()` hovedhånden. Eksemplet teller modifikatorer som passer, også skjulte. Antallet angir ingen rustningsverdi. Listen viser også modifikatorer som ikke får virkning: en senere med samme attributt og ID erstatter en tidligere, og en ødelagt gjenstand gir ingen.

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

Bruk `ModifierEdits` for å endre flere modifikatorer i en frittstående `ItemEdit`. Eksemplet fjerner en gammel rustningsbonus hvis den finnes, og legger til ett rustningspoeng på plassen for føttene. Det mislykkes hvis `trail:boots` allerede finnes for `armor`. Skriv gjenstanden tilbake separat for å oppdatere inventaret.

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

Hver oppføring kjennes igjen på paret av attributt og modifikator-ID. Navn uten navnerom og navn som starter med `:`, bruker `minecraft`. Samme ID kan brukes på ulike attributter. `insert` legger til nye oppføringer sist i angitt rekkefølge. `update` krever at paret finnes, og endrer mengde, operasjon og utstyrsplass uten å endre visningen eller plasseringen i lista. `ItemEdit.modifier` kan fortsatt legge til eller oppdatere én oppføring.

`remove` tar imot par. `remove_slots` fjerner hele oppføringen hvis den gjelder minst én av de valgte plassene. `any` dekker alle plasser, `hand` begge hender, og `armor` omfatter kroppen og utelater salen. De andre oppføringene beholder rekkefølgen. Enkeltendringer avvises ved duplikate par, ved oppdatering av en oppføring som fjernes etter plass, eller hvis en ventende oppføring eller visningen av den har et ukjent felt. Bruk `replace` alene for å angi en ordnet liste, rydde opp i duplikater eller fjerne alle modifikatorer med `some([])`. Visningen kan være `Default`, `Hidden` eller `Override(Tag)` for egen tekst med valgfri formatering.

`apply` sjekker hele den redigerte gjenstanden først. Ved feil forblir de opprinnelige endringene urørt. Du får true bare når den gjeldende lista endres. En tom endring, fjerning uten treff eller en likeverdig liste gir false og bevarer arvede verdier og ventende endringer.

`MobEquipment.read(ctx, mob)` gir et øyeblikksbilde av skapningens lagrede utstyr og grunnsjansene for å slippe det. Bruk `RegionCtx` eller `ServerCtx` med `whole_world`. Enhetsdataene må få plass i 1 MiB. Denne trekningen gjelder ikke spillere, rustningsstativer eller utstillingsdukker. `occupied()` viser plassene som er i bruk, i spillets rekkefølge, først hendene, så rustning fra føtter til hode, kroppsrustning og sal. `item(ctx, slot)` gir en frittstående kopi av gjenstanden eller `none`.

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

En grunnsjanse på `0` hopper over den vanlige utstyrstrekningen. Til og med `1` må en spiller få æren for drapet, og gjenstanden kan ta skade. Over `1` faller spillerkravet bort, og gjenstanden beholder slitasjen den hadde. Fortryllelser, forsvinningsforbannelsen og skapningens egne bytteregler kan fortsatt påvirke resultatet. Sjansen avgjør også om en skapning slipper den gamle gjenstanden når den plukker opp en bedre. Ved `0` blir den gamle gjenstanden ødelagt.

Bruk endelige, ikke-negative verdier. `set_drop_chance(slot)` gjenoppretter standardverdien `0.085`. Den siste endringen per plass gjelder. `apply(ctx)` legger én sammenslåing med `world_write` i køen med bare de endrede sjansene. Les på nytt i et senere tilbakekall for å se resultatet. En live-instans kan bruke `MobEquipment.live(ctx, mob)` og `apply_live(ctx)` for å gjøre endringen straks.

Begge kallene leser skapningens data på nytt. Hvis gjenstanden, antallet eller komponentene har endret seg på en av plassene du redigerer, avvises hele endringen med `STATUS_CONFLICT`. I en region kan utstyret fortsatt endre seg mellom denne kontrollen og sammenslåingen som ligger i kø.

`EquipmentEdit.live(ctx, entity)` registrerer verden, UUID, type og lagret utstyr for en levende entitet som ikke er en spiller. Her får en vakt hjelm og sverd i samme operasjon.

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

Bruk `set` for å endre en av de åtte plassene. Send inn `none` for å tømme den. `replace_armor` tar en `ArmorContents` og erstatter innholdet på de fire plassene fra føttene til hodet. `clear_armor()` tømmer disse fire og `clear()` tømmer alle åtte.

`apply` (`live_equipment_apply`) sjekker at verden, UUID og type fortsatt stemmer. Bare de lagrede gjenstandene på plassene du har redigert, blir sammenlignet. En konflikt eller en stabel som ikke støttes, gir en feil. Alle endringene utføres straks i én operasjon, ellers blir utstyret stående uendret. Du får `true` hvis noe ble endret og `false` hvis alt allerede stemte.

`quiet` er `false` som standard. Med `true` demper du bare lydene som ville oppstått når utstyret ble tatt på i denne operasjonen. De vanlige kommandoreglene avgjør hva som passer på hver plass. Det er ikke sikkert at skapningen bruker gjenstanden. Sjansen for å slippe den er uendret.

## Rustningsstativer {#armor-stands}

`ArmorStand.read(ctx, stand)` gir de seks rotasjonene, inkludert standardverdiene som er ulike null for armer og bein, og flaggene `small`, `arms`, `base_plate`, `visible` og `marker`. Bruk en `RegionCtx` eller en `ServerCtx` med `whole_world`. Endringer krever `world_write`.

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

Oppgi endelige vinkelverdier i grader. Hver kroppsdel du angir, får alle tre vinklene. Utelatte akser får verdien null. Andre kroppsdeler og utstyret forblir uendret. Bruk `edit.spawn(ctx, world, at)` til å lage et nytt stativ. Les eller rediger det i et senere kall. Hele omdreininger fjernes, så 405 leses som 45.

`state.locked(slot, lock)` sjekker om det er satt en bestemt lås på en hånd- eller rustningsplass. Med `Disabled` hoppes plassen over når spillet velger hvor en gjenstand skal plasseres. `Add` hindrer at en tom plass fylles, og `RemoveOrReplace` beskytter en opptatt plass. Skjulte armer og markører påvirker også hvordan spillere kan bruke stativet. Kommandoer kan fremdeles endre utstyret. Utskytere sjekker bare `Disabled`, som ikke holder på en gjenstand i hovedhånden: bruk `RemoveOrReplace` til det. Send `false` til `set_lock` for å fjerne en lås. Samle alle låsendringer i én redigering siden de lagres i ett og samme tall. En ny redigering i samme kall tar utgangspunkt i de gamle låsene og opphever låsendringene fra den første.

## Egendefinerte entitetstyper {#custom-entity-types}

En entitetstype som en plugin [registrerer](registries.md), kan spawnes med `entity_spawn` og med `/summon` hvis typen er `summonable`. Entiteten har posisjon, rotasjon, tagger og alt annet entiteter har. Størrelsen bestemmes av typen og kan være 0 × 0. Entiteten blir stående der den er, med mindre typen har en [`physics`-callback](registries.md#callbacks), som flytter den i hver tick. Ved lagring beholdes alle nøkler serveren ikke leser, for eksempel pluginens egne.

En klient som kjenner den egendefinerte typen gjennom [ID-tilordningen](raw-packets.md#registry-remapping) sin, mottar denne typen. Andre klienter ser vanilla-typen angitt som `template` i `add_entity`, eller ingenting hvis den er utelatt. Uten `modded_clients` må `width`, `height` og `eye_height` være lik verdiene i malen, ellers gir registreringen `bad_argument`. Et egendefinert `data`-felt innenfor oppsettet til malen må bruke samme serialisering på den indeksen. Felt utenfor malen sendes ikke til vanilla-klienter. Ved lagring beholdes den egendefinerte type-ID-en.

### Mobber {#mobs}

En type med nøkkelen `mob` i definisjonen er en mob: en av vanilla sine, med egen type, egne verdier og egen loot. Den går, slåss, formerer seg, får effekter, bruker rustning og lagres som mobben den bygger på.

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

`/summon brutes:brute` lager en, og det gjør `entity_spawn` også. `mob` kom med API 1.48. En eldre server laster likevel inn pluginen, men overser `mob` og lager en vanlig entitet. Hvis pluginen din ikke klarer seg med det, sjekker du ved innlasting at `ctx.abi_version()` er minst `0x10030`, altså 1.48.

| Nøkkel i `mob` | Hva den er |
| --- | --- |
| `base` | Mobben den bygger på: `minecraft:zombie`, `minecraft:skeleton`, `minecraft:spider`, `minecraft:cow`, `minecraft:pig` eller fra API 1.51 `minecraft:sheep`, `minecraft:chicken`, `minecraft:wolf`, `minecraft:creeper`, `minecraft:enderman` eller `minecraft:iron_golem`. Fra API 1.55 også `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex`, `minecraft:squid`, `minecraft:glow_squid`, `minecraft:dolphin` og `minecraft:guardian`. |
| `attributes` | Grunnverdier for hvert attributt (standard er de samme som i basen). En mob starter med full helse. `minecraft:scale` gir den en annen størrelse, som vanilla-klienter også viser. Et attributt som verken basen eller et mål i `goals` gir den, eller en verdi utenfor området, blir avvist. |
| `experience` | Erfaringen den gir når en spiller dreper den, opptil 1 000 000 (standard er det samme som basen). |
| `name` | Hva den heter når klienten ikke har noen oversettelse av typen. |
| `goals` | Hva den gjør: `'base'` (standard), `'none'` eller en [liste med mål](#goals-of-its-own). |
| `sounds` | Hvordan den høres ut: `ambient`, `hurt`, `death` og `step`, hver med ID-en til en lyd eller `'none'` (standard er lydene til basen), og `ambient_interval`, hvor mange ticks den minst er stille etter en omgivelseslyd. En ID som ikke er `minecraft:`, høres av spillere som har den i ressurspakken sin. Fra API 1.51. |
| `spawns` | Hvor den [spawner av seg selv](#spawning-by-itself) (standard er ingen steder). Fra API 1.53. |

Ved siden av `mob` kan en slik type ha `callbacks` (bare `interact`), `category`, `summonable`, de samme verdiene som basen for `width`, `height` og `eye_height`, og [`template` og `data`](#what-its-shown-as). Registrering med en annen nøkkel, også inne i `mob`, gir `bad_argument`.

- **Hva den regnes som:** basen. En jerngolem angriper en som bygger på en zombie, og en landsbyboer den dreper, kan bli en zombielandsbyboer. Den er med i alle entitetstype-tagger basen er med i, og en datapakke kan legge den til i flere.
- **Selektorer og predikater** går etter dens egen type: `@e[type=zombie]` finner ikke en som bygger på en zombie.
- **Mål, stier og KI:** [`goal_add`, `goal_remove`, `goal_move`](providers.md#mob-goals), [`path_malus_set`](providers.md#path-costs) og registreringer for `"mob_ai"`, `"pathfinding"` og `"combat"` tar ID-en dens, men det gjør ikke registreringer for `"physics"`. Typen må være registrert først, så delen dens må stå før disse i pluginen din. Det som endres for basen, endrer ikke den.
- **Når en spiller bruker den,** gjør den det basen gjør, med mindre [`interact`-callbacken](registries.md#callbacks) dens håndterer bruken. Ett klikk kan kalle den for hovedhånden og så for den andre hånden, så sjekk `hand`.
- **Loot** kommer fra loot-tabellen `<namespace>:entities/<path>` når datapakken til pluginen eller verdenen har den, ellers fra basens.
- **Den forblir det den er.** Vann, puddersnø og lyn gjør den ikke om til en annen mob, den tilkaller ikke forsterkninger, og den rir ikke på en annen mob når den dukker opp. Den formerer seg bare med sin egen type.
- **Mobgrensene** teller den i sin `category` (standard er den samme som basen). Den spawner bare av seg selv der [`spawns`](#spawning-by-itself) sier det.
- **Klienter** ser [`template`](#what-its-shown-as) (standard er basen), med mindre de kjenner typen gjennom ID-tilordningen sin.

Kall og registreringer som tar ID-en dens, og `interact`-callbacken kom med API 1.49.

Attributter lagres med hver mob, så en endret definisjon gjelder bare for dem som lages etterpå.

### Egne mål {#goals-of-its-own}

`goals` kan liste vanilla-mål. Da har mobben dem, og ingen av basens:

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

Hvert mål har en `priority` fra 0 til 1000, der den laveste går først, og disse nøklene:

| Mål | Nøkler og standardverdier |
| --- | --- |
| `FloatGoal`, `RandomLookAroundGoal` | Ingen. Uten `FloatGoal` synker mobben. |
| `WaterAvoidingRandomStrollGoal` | `speed` 1; `chance` 0.001, hvor ofte den går til et hvilket som helst sted i stedet for ett på land |
| `LookAtPlayerGoal` | `distance` 8; `chance` 0.02 |
| `PanicGoal` | `speed` 1.25 |
| `MeleeAttackGoal` | `speed` 1; `follow_unseen` false. Det gir mobben `minecraft:attack_damage`, 2 når basen ikke har det. Ikke på en creeper, som ikke gjør skade når den slår. |
| `AvoidEntityGoal` | `target` `minecraft:player`; `distance` 6; `speed` 1; `near_speed` 1.2, farten innenfor 7 blokker |
| `TemptGoal` | `items`, en tagg med det vanilla-mobber følger eller spiser, for eksempel `#minecraft:wolf_food` (standard er det basen spiser, hvis den er et dyr); `speed` 1.2. Det gir mobben `minecraft:tempt_range`, 10 når basen ikke har det. |
| `BreedGoal` | `speed` 1. Bare på en ku, gris, sau, høne eller ulv. |
| `FollowParentGoal` | `speed` 1.1. Bare på en ku, gris, sau, høne eller ulv. |
| `HurtByTargetGoal` | `alert` false, om andre av samme slag blir med |
| `NearestAttackableTargetGoal` | `target` `minecraft:player`; `interval` 10; `must_see` true |

`target` er `minecraft:player` eller en av vanilla-mobbene, og gjelder aldri mobbens egen type. Fartene ganges med bevegelsesfarten og er høyst 3. Målene kjører uten kall til pluginen din, og `goal_add`, `goal_remove` og `goal_move` virker ved siden av dem, med navnene her. `goals` kom med API 1.50.

Grensene: `distance` er 1 til 64, `interval` 0 til 1200 ticks og `chance` 0 til 1, og en type kan ha høyst 32 mål. En type som går over en av dem, blir ikke registrert: `bad_argument`.

En mob som bygger på en vex, phantom, ghast, blekksprut eller glødeblekksprut, beveger seg bare med målene til basen, så `goals` er `'base'` eller `'none'` for den. En som bygger på en delfin eller guardian, kan ikke ha `FloatGoal`, `WaterAvoidingRandomStrollGoal` eller `PanicGoal`, som er for mobber som går.

### Slik ser klientene den {#what-its-shown-as}

En klient som ikke kjenner typen, ser `template`: basen, eller en annen vanilla-mob du oppgir.

```calx
@entity("brutes:lurker")
pub struct Lurker {
    pub mob: String = #"{base:'minecraft:guardian'}"#
    pub template: String = "minecraft:zombie"
}
```

For serveren er den fortsatt basen og har størrelsen til basen, så velg en som er omtrent like stor. Klienten ser navn, helse, effekter, ild, utstyr og død, og at den er en unge når begge kan være det. Den ser ikke det bare basen har, som halsbåndet til en ulv eller strålen til en guardian. En enderdrage kan ikke være `template`, og heller ikke noe som ikke er en mob.

`data` gir den egne verdier, som bare sendes til klienter som kjenner typen. De skrives som i [eksempelet på en vanlig type](registries.md#callbacks), men `index` fortsetter etter den siste i basen:

| Base | Første `index` |
| --- | --- |
| `minecraft:skeleton`, `minecraft:spider`, `minecraft:iron_golem`, `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex` | 17 |
| `minecraft:squid`, `minecraft:guardian` | 18 |
| `minecraft:sheep`, `minecraft:creeper`, `minecraft:enderman`, `minecraft:glow_squid` | 19 |
| `minecraft:zombie`, `minecraft:cow`, `minecraft:chicken`, `minecraft:dolphin` | 20 |
| `minecraft:pig` | 21 |
| `minecraft:wolf` | 25 |

Mobben lagrer dem etter navn under `calcite:data` i NBT-dataene sine. `entity_nbt_merge` med `{"calcite:data":{"brutes:mood":2}}` endrer én. Mangler en verdi, eller passer den ikke til codecen, gjelder standardverdien. Codecer som trenger registrene til serveren, som `item` og `text`, blir avvist.

`data` og en annen `template` enn basen kom med API 1.55.

### Å spawne av seg selv {#spawning-by-itself}

`spawns` lister biomene der mobben kommer av seg selv, slik mobbene i vanilla gjør:

```calx
@entity("brutes:boar")
pub struct Boar {
    pub mob: String = #"{base:'minecraft:pig',spawns:[
        {biomes:'#minecraft:is_forest',weight:10,min:2,max:4},
        {biomes:['minecraft:plains','minecraft:meadow'],weight:3}
    ]}"#
}
```

| Nøkkel | Hva den er |
| --- | --- |
| `biomes` | Et biom, en biomtagg med `#` foran, eller en liste med slike. Det som ikke finnes i verdenen, hoppes over. |
| `weight` | Hvor ofte den blir valgt blant mobbene i sin `category` der, fra 1 til 10 000. Grisen i vanilla har 10 på slettene. |
| `min`, `max` | Hvor mange som kommer i en flokk, fra 1 til 64 (standard er 1, og for `max` det samme som `min`). Utenfor nye chunker stopper en flokk ved det meste basen kommer i, som oftest 4. |

- **Lys, underlag og plass** er som for basen: En som er laget på en zombie, trenger mørke, og en som er laget på en ku, trenger gress og lys. Dens `scale` regnes ikke med.
- **Dens `category`** avgjør hvor ofte det blir prøvd. Et `monster` kan komme hvert tick, mens en `creature` kommer i nye chunker og deretter hvert 400. tick. Ingenting i `misc`, som jerngolemen er i, spawner av seg selv, så en type laget på den trenger en annen `category`. Er den en annen enn basens, avgjør den også hvem som blir: En `creature` blir værende, og alle andre forsvinner når ingen spiller er i nærheten.
- **Byggverk** med egne mobber, for eksempel en netherfestning, får bare dem.

En type har høyst 32 oppføringer. En med en verdi utenfor området, eller som ikke er `summonable`, blir ikke registrert: `bad_argument`. `spawns` kom med API 1.53.

### Spawnegg og spawnere {#spawn-eggs-and-spawners}

Spawnegg, spawnere og prøvelsesspawnere tar ID-en til de `summonable` typene i pluginen din slik de tar en vanilla-type, fra Calcite 1.2. En type som ikke er `summonable`, kommer ikke.

```
/give @s pig_spawn_egg[entity_data={id:"brutes:brute"}]
/setblock ~ ~ ~ spawner{SpawnData:{entity:{id:"brutes:brute"}}}
```

- **En mob** kommer der basen ville kommet: En som er laget på en zombie, trenger mørke ved en spawner, og egget gjør ingenting på fredelig. Alle andre typer trenger bare plass til størrelsen sin.
- **`MaxNearbyEntities`** teller entiteter av dens egen type, ikke av basens.
- **Den midterste museknappen** gir en spiller i kreativ modus egget til basen med mobens egen ID.
- **Vanilla-klienter** får basen eller `template`, eller `minecraft:marker` uten noen av dem. Et egg har da ID-en til typen i `custom_data` som `"calcite:entity"`. Den nøkkelen er serverens, så ikke sett den selv.
- **Uten pluginen din** beholder en spawner typen og venter, mens et egg mister den og er et vanlig egg fra da av.

### Mens pluginen ikke er lastet inn {#while-the-plugin-isnt-loaded}

Hvis pluginen din ikke er lastet inn, uansett grunn, blir de lagrede entitetene av typene dens liggende i verdenens lagring. De er ikke i verdenen: Spillerne ser dem ikke, selektorer finner dem ikke, og mobgrensene teller dem ikke. De kommer tilbake når pluginen gjør det, med alt de hadde.

- **Ryttere:** Det som rir på en slik entitet, kommer tilbake på den. Red entiteten selv på noe annet, kommer den tilbake ved siden av.
- **Endrede typer:** Hver entitet blir det pluginen din registrerer under ID-en dens da. En mob beholder helsen og attributtene den ble lagret med, og en vanlig entitet beholder alle nøklene sine. Entiteter med en ID du ikke lenger registrerer, blir liggende i lagringen.

Se referansen for [entiteter](api/entity.md).
