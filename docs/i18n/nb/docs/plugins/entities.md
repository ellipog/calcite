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

## Kall {#calls}

Alle kall som tar en entitet, kan også gi `stale_handle` for en entitet som er borte, og `bad_handle` for et handle som ikke tilhører en entitet. Kall som endrer noe, krever `world_write`. En entitet som spawnes av et kall, kan endres senere i det samme kallet.

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `entity_snapshot(entity)` | Leser entiteten som beskrevet ovenfor. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Leser gjeldende kilde og den valgfrie stabelen. | `out_of_region`, `bad_argument` for andre typer, `unsupported` eller `wrong_phase` når kallet mangler innsyn, `budget_exceeded` over 1 MiB. Kallet gir `conflict` hvis en annen tråd har ansvaret for enheten. |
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

## For hele serveren {#for-the-whole-server}

En plugin som har fått [`whole_world`](calling-the-host.md#the-whole-world), kan be om mer i kallene sine i serverkonteksten: mer om hva en entitet er, og det meste av det spillet gjør med en. Disse kallene tar en entitet i en hvilken som helst verden, også en spiller, og leser serveren slik den er akkurat nå. Alle andre steder gir de `wrong_phase`.

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `entity_body(entity)` | Det entiteten er som de lagrede dataene ikke sier, som en sammensatt NBT-tagg. Se nedenfor. | `stale_handle`. |
| `entity_attribute(entity, attribute)` | Et attributt som en sammensatt NBT-tagg: `base`, `value`, med alle modifikatorer, og `modifiers`, hver med `id`, `amount` og `operation`. | `not_found` for et attributt entiteten ikke har. |
| `world_entities(world)` | En `EntitySnapshot` av hver entitet som er lastet i verdenen: spillere i innloggingsrekkefølge, deretter de andre sortert etter entitets-ID. | `stale_handle` for en verden som ikke er lastet. |
| `entity_act(entity, act, with)` | Gjør en av [handlingene](#acts) nedenfor med entiteten. | `bad_argument` for en handling som ikke finnes. `denied` for en entitet som `set_guards` beskytter. |
| `world_act(world, act, with)` | Gjør en handling som gjelder en verden. | `bad_argument`. |

`entity_act` og `world_act` krever `world_write`. Denne kommandoen tar to hjerter fra en spiller uansett hva spilleren har på seg, og den som kjører kommandoen, er angriperen:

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

### Hva en entitet er {#what-an-entity-is}

`entity_body` har disse nøklene og utelater dem som ikke gjelder entiteten:

| Nøkkel | Innhold |
| --- | --- |
| `number` | ID-en entiteten har i pakker. |
| `box` | Boksen rundt den: `x`, `y` og `z` for det laveste hjørnet, deretter for det høyeste. |
| `eyes` | Hvor høyt øynene er over føttene. |
| `pose` | Hvordan den står, for eksempel `standing`. |
| `ticks` | Hvor lenge den har levd, i tick. |
| `vehicle`, `passengers` | Hva den rir på, og hva som rir på den, med UUID. |
| `target` | Hvem en mob er ute etter, med UUID. |
| `killer` | Spilleren som sist skadet den og ville fått æren for å ha drept den, med UUID. |
| `camera` | Hva en tilskuer ser ut fra, med UUID. |
| `item`, `hand`, `using`, `used` | Itemet den bruker, hånden, 0 hovedhånd og 1 andre hånd, tickene som gjenstår, og for en spiller tickene som har gått. |
| `last_damage`, `no_damage_ticks` | Hvor hardt den sist ble skadet, og i hvor mange tick et slag som ikke er hardere, ikke gjør noe. |
| `attack_ticks` | Tickene siden en spiller sist slo. Det neste slaget er svakere hvis de er få. |
| `arrows`, `stingers` | Hvor mange som sitter i den. |
| `flags` | En liste over det som stemmer av `water`, `lava`, `rain`, `snow`, `bubbles`, `climbing`, `gliding`, `swimming`, `sneaking`, `sprinting`, `jumping`, `blocking`, `glowing` og `invisible`. |

### Handlinger {#acts}

En handling er et ord og en sammensatt NBT-tagg med det den trenger. Nøklene kan utelates der ikke noe annet står. En entitet i den er handlet som en long, `at` og `to` er lister med tre doubler, `pos` er en int-array med tre tall, og en tekst er NBT-en til en komponent.

En handling utføres med en gang, etter det kallet allerede har lagt i kø for entiteter, så det neste kallet leser, har med resultatet. Den blir stående hvis kallet feiler senere, og pluginer får ingen hendelser om den, bortsett fra at det den satte ut, utløser `"entity_coming"` når kallet er ferdig. Håndterer en annen plugin `"entity_damage"`, venter `hurt` også til da, så den kan stoppe det. Det samme gjør `break_block` når en annen plugin håndterer `"block_break"`. Med `after` i taggen utføres den når kallet er ferdig, og da får pluginer hendelser.

I en håndterer for en hendelse er serveren midt i et steg. Der utføres en handling når steget er ferdig, og svaret er `{later:1b}`. `"server_started"`, `"server_stopping"`, `"restart_handoff"` og `"player_join"` er unntak: Der utføres handlinger med en gang. Det gjelder også `break_block` i en `"block_break"` som fortsatt kan avbrytes, når ingen annen plugin lytter til at blokker ødelegges: Den blokken går først. Handlingene til en native plugin venter alltid til kallet er ferdig.

Disse er for alle entiteter:

| Handling | Hva den gjør | Hva den tar |
| --- | --- | --- |
| `set` | Endrer de lagrede dataene. | `patch`, en sammensatt tagg som flettes inn, og `remove`, en liste over nøkler som fjernes først, så en nøkkel i begge blir erstattet. For en spiller bare det spillet lagrer utenom items, steder og evner, for eksempel `Health`, `Fire`, `Air`, `Tags` og `data`. Med `lasts` 1 blir det `set` endret hos en spiller værende når spilleren respawner, og det gjør også gå- og flyfarten og portalventetiden. |
| `attribute` | Endrer et attributt. | `attribute` og en av `base`, en double, `reset`, `add`, ID-en til en modifikator med `amount` og `operation`, eller `remove`, ID-en til en modifikator. En modifikator som legges til med `keep` 0, lagres ikke. `register` gir entiteten et attributt typen ikke har, med attributtets egen standardverdi. Et den har, begynner på nytt. Med `resend_health` 1 får klienten til en spiller helsen, maten og erfaringen på nytt i det ticket, én gang, også når ingenting er endret. |
| `hurt` | Gir skade. Svarer med `hurt` og `dead`. | `amount`, `type`, en skadetype, `by`, angriperen, `direct`, det som traff, for eksempel en pil, og `at`, hvor det kom fra. `final` er det som trekkes fra til slutt, uansett beskyttelse. Med `told` kjører ikke pluginens egne behandlere av `"entity_damage"`. |
| `kill` | Dreper den. Med `quiet` blir den ikke skadet først, så pluginene får vite om døden og ikke om noen skade. | `type`, og `quiet`, 0 eller 1. |
| `heal` | Gir den helse tilbake. De andre pluginene blir spurt først med `"entity_heal"` og kan endre eller stoppe det. | `amount`, den høyeste helsen den kan ha, `most`, helsen den har, `health`, når den verken er en mob eller en spiller, og en `reason`, som ellers er `plugin`. |
| `teleport` | Flytter noe som ikke er en spiller. De andre pluginene blir spurt først med `"entity_moved"` og kan sende den et annet sted eller stoppe det. `entity_teleport` flytter den uten å spørre. | `to` som tre tall, `world`, `yaw` og `pitch`. |
| `effect`, `remove_effect` | Gir en mob-effekt eller fjerner en. Svarer med `changed`. | `id`, `duration` i tick, `amplifier` og `flags`, som i `entity_add_effect`. `remove_effect` uten `id` fjerner alle. Med `told` blir de andre pluginene spurt først og kan stoppe det: `"player_effect_give"` for en spiller og `"effect_apply"` for en mob. |
| `air` | Setter hvor mye luft den har. De andre pluginene blir spurt først med `"entity_air"` og kan endre eller stoppe det. | `air`, i tick. |
| `ride` | Setter den på noe eller får den av. Gir `conflict` der det ikke går. | `on`, eller ingenting for å gå av. Med `told` blir de andre pluginene spurt først med `"entity_mount"`, også om det den går på rett etterpå, `next`. `leaves` hører til når en spiller går av. Er `leaves` handlet til det de sitter på, og fjernes det i samme kall, blir det først borte når de andre har fått vite om det. Med `quiet` hører ingen plugin om det. Med `free` går den bare på hvis den ikke rir på noe. `goes` er for en spiller som teleporteres rett etter å ha gått av. |
| `state` | Endrer hva den holder på med. | `sneaking`, `sprinting`, `gliding`, `swimming`, `jumping`, `glowing`, `invisible` og `visual_only` for lyn, 0 eller 1, `no_physics` for å gå gjennom blokker, en spiller til sin neste tick, `no_damage_ticks`, `last_damage`, `attack_ticks`, `arrows` og `stingers`, `velocity`, bevegelsen som en liste med tre tall, som et slag legger dyttet sitt til når den settes i slagets hendelse, og ordene under [Tilstander](#states). |
| `swing` | Svinger en hånd. | `hand`, og `kind` og `duration` som i `entity_swing`. |
| `raid` | Merker en angriper for et raid, eller for ingen. Den blir ikke med i noen bølge, så raidets linje og liste over angripere er som før. En angriper som er i en bølge, forlater den først. Gir `conflict` hvis den ikke kan forlate den akkurat nå. | `raid`, nummeret på raidet. Uten det er angriperen ikke merket for noe raid. |
| `sight_range` | Gjør at den ses fra så langt unna, så langt spillerens synsfelt rekker, til chunken dens lastes ut. Uten `blocks` gjelder avstanden for typen igjen. | `blocks`. |
| `event`, `animate`, `hurt_look` | Viser dem som ser den, en entitetshendelse, en animasjon eller den røde rykningen ved skade. | `event`, `action` eller `yaw`. |
| `by_default` | Om spillere ser den når ingen plugin har vist eller skjult den for dem, noe som lagres med den. Gir `changed`, UUID-ene til spillerne som begynte eller sluttet å se den, i rekkefølgen de ble med. | `on`, 0 eller 1. |
| `target`, `attack` | Får en mob til å gå etter noe eller slå det én gang. Med `attack` slår også en spiller til, etter reglene for et eget klikk, men fra hvilken som helst avstand. | `to`. Uten den slipper moben målet ved `target`. |
| `shoot` | Får en mob som skyter eller kaster, til å gjøre det mot noen i sin neste tur. | `entity`, og `power`, hvor langt en bue er spent, 1 om den utelates. |
| `blink` | Får en enderman til å teleportere. Svarer med `moved`. | `entity`, for å komme nær noen, eller ingenting for et sted innen 32 blokker. |
| `burst` | Får en kastet trylledrikk eller en vindladning til å sprekke der den er, og så er den borte. | |
| `arrows` | Setter hvor mange piler som sitter i en mobb eller spiller. Med `told` blir de andre pluginene spurt først med `"entity_act"`. Uten får ingen plugin vite om det. | `count` og `told`, 0 eller 1. |
| `hit` | Får en pil, noe kastet, en ildkule eller en fiskekrok til å treffe en entitet, som om den hadde fløyet inn i den. | `entity`, og `at`, hvor den treffes, tre tall, der prosjektilet er om den utelates. |
| `pull` | Drar det en fiskekrok har fanget, mot den som kastet den ut. Avvises om den ikke har fanget noe. | |
| `retrieve` | Får den som kastet ut en fiskekrok, til å dra den inn. Svarer med `wear`, hvor mye det ville slitt på stangen, som ikke slites av det. | `hand`, hånden med stangen, 0 hovedhånden og 1 den andre, 0 om den utelates. |
| `explode` | Får en gruvevogn med TNT til å eksplodere med en gang. | `power`, hvor kraftig eksplosjonen er, 4 om den utelates. Eller `speed` i blokker per tick, for eksplosjonen vognen selv lager når den treffer noe så fort. |
| `sleep`, `wake` | Får en landsbyboer til å legge seg i en seng, eller stå opp. Svarer `slept` eller `woken`. | `pos`, sengens blokk. |
| `drink` | Får en heks til å drikke en trylledrikk. | `item`. |
| `swallow`, `ignite_cube` | Får en svovelkube til å svelge en gjenstand, eller tenner blokken den bærer. Svarer `did`. | `item`, eller `soon`, 1 for kort lunte. |
| `disturb` | Får en warden som ikke er sint på noen, til å gå og se på en blokk. | `pos`. |
| `rouse` | Får en creaking til å våkne mot en spiller, eller stå stille igjen. | `entity`, eller ingenting. |
| `school` | Får en torsk, laks eller tropisk fisk til å svømme etter en annen, eller slutte med det. | `entity`, eller ingenting. |
| `walk` | Får en mob til å gå et sted. | `to` og `speed`. Uten `to` stopper den. Svarer `goes`, om det finnes en vei. |
| `look` | Får en mob til å se et sted. | `at`, og `turn` og `tilt`, hvor mange grader den snur seg per tick og hvor langt den bøyer hodet på det meste. |
| `use` | Får den til å bruke det den holder. | `do`, som er `start`, `stop` eller `finish`, `hand`, og `ticks`, hvor lenge det er igjen. |
| `wear` | Sliter på det den holder eller har på seg, slik bruk gjør. | `amount` og `slot`: 0 hovedhånd, 1 andre hånd, 2 til 5 føtter til hode, 6 kropp, 7 sal. |
| `pickup` | Viser at den plukker opp en gjenstand, som blir der den er. | `entity`, gjenstanden, og `amount`. |
| `shear` | Klipper en mob, som slipper det den ville sluppet. | |
| `zombify` | Gjør en landsbyboer til en zombielandsbyboer. Svarer med `uuid`-en. | |
| `trades` | Endrer det en landsbyboer selger. Svarer med `added`, hvor mange handler den fikk. | `do`, som er `restock`, `demand` for bare å regne ut prisene på nytt, `add` eller `levels`, og `amount`, hvor mange handler av nivået eller hvor mange nivåer opp. `make` får en landsbyboer eller en vandrende handelsmann som ingen har spurt ennå, til å lage det den selger nå, og `added` er hvor mange handler det ble. |
| `memory` | Får hjernen til en mob som har en, til å huske noe, eller glemme det. | `name`, som `minecraft:home`, `value` slik lagrede data har det, eller ingenting for å glemme, og `ticks`, hvor lenge den husker det, for godt når det er utelatt. |
| `combat` | Endrer skadene en spiller eller en mob husker fra kampen den er i, som dødsmeldingen lages av. | `reset`, 1 for å glemme alle, `entries`, de den skal ha i stedet, og `add`, én til, hver slik `get_combat` har dem. |
| `goals_out` | Tar mål ut av en mob så lenge den er lastet inn: de med et `name`, de som tar en av `controls`, eller alle. | `name`, slik `get_goals` har det, og `controls`: 1 bevege seg, 2 se, 4 hoppe og 8 hvem den er ute etter, lagt sammen. Med `priority` bare de med den prioriteten. |
| `goal` | Holder av en plass blant målene til en mob for et mål pluginen kjører selv. Så lenge det vil kjøre (`wants`) og har kontrollene sine, får ingen mål med et høyere `priority`-tall dem. | `id`, et tall pluginen velger, `priority`, `controls` og `wants`. `gone` gir fra seg plassen. `firm` hindrer andre i å ta kontrollene mens det kjører. Med et `name` er det et av Minecrafts egne, for eksempel `PanicGoal`, som serveren kjører, laget av `speed`, `interval`, `chance`, `distance`, `up`, `within`, `start`, `stop`, `area`, `radius`, `of` og ja eller nei i `level`, `checks_idle`, `follows_unseen`, `alerts` og `must_see`. `of` er en liste over slagene det ser etter, `mobs` for alle. |
| `move` | Flytter en mob med en gang, så langt blokkene i veien lar den. | `by`, tre desimaltall. |
| `travel` | Flytter en mob slik den beveger seg i ticket sitt, gjennom vann og luft og opp trinn, med sin `speed`. | `by`, tre desimaltall: sidelengs, opp og fram. |
| `jump` | Får en mob til å hoppe fra bakken slik arten gjør det, uansett hvor den er. | |
| `run` | Kjører én del av turen til en mob nå, for en plugin som holder AI-en av med `NoAI` og flytter den selv, med `travel` etterpå. | `part`: `navigation`, `moves`, `look`, `jump` eller `body`. Med `as` kjører `moves` som `walking`, `flying` (`tilt` og `hovers`) eller `swimming` (`tilt`, `turn`, `in_water`, `out_of_water` og `held_up`), og `look` som `walking` eller `swimming` (`turn`), i stedet for slik typen gjør det. |
| `gets_about` | Lar en mob finne veien på en annen måte enn typen gjør, til den lastes inn igjen. Den slipper stien den er på. | `way`: `ground`, `flying`, `swimming`, `amphibious` eller `climbing`. `costs`, hva stitypene koster mens den leter etter en sti, for eksempel `{walkable: 0.0f}`. `way` kan også være `own`, den typen dens har igjen. |
| `path_costs` | Endrer hva stitypene koster en mob, til den lastes inn igjen. | `costs`, en compound med stityper, for eksempel `water_border`, og flyttall. Under 0 holder den seg unna dem. |

Disse er for spillere:

| Handling | Hva den gjør | Hva den tar |
| --- | --- | --- |
| `kick` | Kobler spilleren fra. | `reason`. |
| `say` | Sier noe i chatten i spillerens navn, så pluginer får vite om det, med `by_plugin`. Klienter får det som en melding uten avsender, og det teller aldri som spam. Med `told` blir ikke pluginens egne behandlere av `"player_chat"` spurt, og når ingen andre plugins lytter, blir det sagt før kallet går videre. | `text`, opptil 16 384 tegn, `told`, 0 eller 1, og sammen med den `shown` og `excluded_recipients` slik hendelsen har dem. |
| `unknown_command` | Sier fra til spilleren om at kommandoen de ble satt til å skrive, ikke finnes eller bare er halv. Med `told` blir ikke pluginens egne behandlere av `"unknown_command"` spurt, og de andre blir spurt først. | `line`, uten `/`, `told`, 0 eller 1, og `message`, en tekstkomponent, slik `command_check` gir den i `unknown`. Uten den blir ingenting sagt. |
| `respawn` | Får en død spiller til å respawne når kallet er ferdig. For å få det til under kallet bruker du først `ask`: Det finner stedet og svarer med `world`, `at`, `yaw`, `pitch`, `kind` og `missing` slik `player_respawn` har dem, eller `later` hvis det må vente til kallet er ferdig. Deretter får `go` spilleren dit. Da spørres ikke din egen `player_respawn`-behandler, bare andre plugins sine. | `ask` eller `go`. Med `go` også `world`, `at`, `yaw` og `pitch`, for å få spilleren et annet sted. |
| `respawn_point` | Setter hvor spilleren respawner, eller glemmer det. Med `told` blir de andre pluginene spurt først med `"player_spawn_set"`. | `pos`, `dimension`, `yaw`, `pitch`, `forced` og `told`. |
| `sleep`, `wake` | Legger spilleren til sengs eller vekker spilleren. `sleep` svarer med `slept`. | `pos`, og `forced` for å sove uansett når på døgnet det er. |
| `sleep_ignored` | Lar natten gå uten spilleren. | `on`. |
| `open_sign` | Åpner redigeringen av et skilt i spillerens verden, når kallet er ferdig. | `pos`, og `front`, 0 for baksiden. |
| `camera` | Får en tilskuer til å se ut fra noe. | `to`, eller ingenting for egne øyne. |
| `stat` | Setter en statistikk. | `kind`, `value` og `count`. |
| `cooldown` | Setter hvor lenge et item ikke kan brukes. | `group` og `ticks`. |
| `mend` | Reparerer det spilleren har på seg, med erfaring. Svarer med hvor mye som er igjen, `left`. | `amount`. |
| `active` | Regnes som noe spilleren gjorde, for `player-idle-timeout`. | |
| `break_block` | Ødelegger en blokk med det spilleren holder, som om de hadde hakket den ut. Svarer `broke`. Med `told` blir ikke pluginens egne behandlere av `"block_break"` spurt, og når andre plugins lytter, ødelegges blokken idet kallet er over, uten svar. Med `holds` holdes det som faller, tilbake i kallet: svaret har nummeret, `held`, og gjenstandene, `drops`, til `drop_held` eller slutten av kallet. Ødelegges blokken etter kallet, blir pluginens behandlere spurt om det som faller da, med `told` i hendelsen. Med `wears`, 0 eller 1, holdes også slitasjen på verktøyet tilbake: svaret har den som `wear`, før fortryllelser, til `wear_held`. | `pos`, `told`, 0 eller 1, `holds`, 0 eller 1, og `freed`, 1 for å ødelegge den uansett hva spilleren holder, når `get_break` sier at den er `refused`. `drops` og `xp` er det pluginens egne behandlere gjorde av det, og kommer i stedet for det blokken gir. |
| `drop_held` | Lar det `break_block` holdt tilbake, falle. Det som fortsatt holdes tilbake når kallet er over, faller som det var, også erfaringen. | `held`, nummeret, og når det skal være andre, `drops` og `drop_data` slik `"block_break"` har dem. |
| `wear_held` | Sliter verktøyet for en blokk som `break_block` ødela med `wears`, når pluginens egne behandlere har fått si sitt. Andre plugins som lytter til slitasje, blir spurt idet kallet er over, og da slites det. Slitasje som fortsatt holdes tilbake da, kommer etterpå. | `held`, nummeret, og `amount`, det som er igjen av slitasjen, 0 for ingen. |
| `view_distance` | Setter hvor mange chunks unna spilleren får tilsendt, opptil det serveren sender. | `chunks`, eller 0 for like mange som serveren har. |
| `simulation_distance` | Setter hvor mange chunks unna spilleren verden ticker, uansett hva serverens egen avstand er. | `chunks`, fra 2 til 32, eller 0 for like mange som serveren har. |
| `save` | Lagrer spilleren nå. | |
| `commands` | Sender spilleren kommandoene på nytt. | |
| `show_slots` | Forteller klienten med en gang hva som er i plasser i inventaret til spilleren, slik Paper gjør når en plugin setter dem. Det som virkelig er endret, sendes en gang til etter kallet. Gjør ingenting for en plugin som ikke følger Paper. | `slots`, en int-array: 0 til 40, 41 for kroppen, 42 for salen og -1 for musepekeren. Med `open` er det den åpne menyen som forteller det, og ingenting sendes en gang til. |
| `hide` | Skjuler en spiller eller en entitet for spilleren, eller viser den. Det varer til pluginen forsvinner, eller til den som er skjult, går ut eller lastes ut. Med et navn i `by` teller det for en plugin med det navnet, og blir stående når din plugin forsvinner. Gir `changed`, om det endret hva spilleren ser. | `uuid`, `on` og eventuelt `by`. |
| `list` | Holder en spiller utenfor spillerens spillerliste, eller tar med spilleren der. | `uuid` og `on`. |
| `tab_name`, `tab_order` | Setter spillerens navn eller plass i spillerlisten. | `name` eller `order`. |
| `display_name` | Setter navnet som chatten og andre plugins viser spilleren med til spilleren går, eller uten `name` spillerens eget igjen. | `name`, og `end`, `§`-kodene en tekst slutter med. |
| `tab_text` | Setter teksten over og under spillerlisten til spilleren går, én for alle plugins. Mangler én av de to, forsvinner den, eller den blir stående med `keep` 1, og en tom compound tar den bort. Med `again` sendes den bare en gang til, hvis den er satt akkurat så mange ganger. Gir `count`, hvor mange ganger den er satt. | `header` og `footer`, `keep` og `again`. |
| `transfer` | Sender spilleren til en annen server. | `host` og `port`. |
| `store_cookie` | Legger igjen byte hos klienten. | `key` og `value`, opptil 5120 byte. |
| `completions` | Endrer hva chatten foreslår for spilleren. | `action`, 0 legg til, 1 fjern og 2 sett, og `words`. |
| `add_pack`, `remove_pack` | Tilbyr en ressurspakke eller tar en bort. | `id`, `url`, `hash`, `required` og `prompt`. Uten `id` fjernes alle. |

Disse er for spillere en plugin har laget med `player_add`, og som [ikke har noen klient](players.md#players-without-a-client). `bad_argument` for alle andre spillere. Alle unntatt `leave` utføres når kallet er over, i samme rekkefølge som det andre kallet ber om for spilleren, så plugins får hendelsene for det som skjer.

| Handling | Hva den gjør | Hva den tar |
| --- | --- | --- |
| `tick` | En tick for spilleren, det tilkoblingen til en klient gir de andre: spilleren beveger seg, puster, spiser og tar skade. Spilleren venter mens chunken hen er i, ikke er lastet. | Tastene som holdes nede: `forward` og `sideways`, flyttall fra -1 til 1, der venstre er over 0, og `jump`, 0 eller 1. |
| `place` | Spilleren er et annet sted i verdenen sin, eller snudd en annen vei, og beveger seg videre som før. Ingen hendelse. | `at`, tre doubles, `yaw` og `pitch`. Det du utelater, blir som det er. |
| `options` | Det en klient ville sagt om seg selv. Chunkene spilleren holder lastet, følger `view_distance`, som er 2 til du setter den, og serverens egen. En endring utløser `"client_options"`. | `locale`, `view_distance`, `chat_visibility`: `full`, `system` eller `hidden`, `chat_colors`, `skin_parts`, en bit for hver, `main_hand`: `left` eller `right`, `text_filtering`, `server_listing` og `particles`: `all`, `decreased` eller `minimal`. Det du utelater, blir som det er. |
| `click` | Et klikk eller en tast, som om det kom fra klienten til spilleren: samme regler og samme hendelser. En klient prøver begge hendene på det den peker på, og så uten mål, til noe skjer. Be om alle i den rekkefølgen, så hoppes de som kommer etter den første som gjør noe, over. | `do`: `use_block`, `use_item`, `use_entity`, `attack`, `punch` for svingen som hører til, `dig` for å begynne på en blokk, `stop_digging`, `dug` når den er gjennom, `release` for å slippe gjenstanden som brukes, for eksempel en bue, `stop_using`, `swap_hands`, `drop`, `drop_all`, `stab`, eller `loaded`, siden ingenting annet teller de første tre sekundene uten den. `pos` og `face` for en blokk, `cursor`, punktet som klikkes, regnet fra hjørnet av blokken eller føttene til entiteten, `entity`, og `hand`, 1 for den andre hånden. |
| `leave` | Spilleren går og lagres. Ingenting sies i chatten, men `"player_quit"` har meldingen. Kallet finner ikke spilleren lenger, og hendelsen kommer i neste tick. | |

Og disse endrer bare hva spillerens klient viser, til serveren neste gang sender det som er riktig:

| Handling | Hva den viser | Hva den tar |
| --- | --- | --- |
| `show_block`, `show_blocks` | Andre blokker. | `pos` og `state`, eller `blocks`, en int-array med `x`, `y`, `z` og tilstand for hver. |
| `show_tile` | Andre data i en blokkentitet. | `pos`, `type` og `data`. |
| `show_sign` | Redigeringen av et skilt som ikke trenger å være der. Det spilleren skriver, kommer tilbake som `"sign_written"`. | `pos`, og `front`, 0 for baksiden. |
| `show_crack` | En blokk som brytes. | `pos`, `id`, et tall for hver blokk som vises, og `stage`, 0 til 9. |
| `show_level_event` | En nivåhendelse. | `pos`, `event` og `data`, eller `record`, platen som gjenstand der en hendelse tar sangen dens. |
| `show_map` | Det som er på et kart. | `map`, `scale`, `locked`, `icons`, hver med `type`, `x`, `y`, `rotation` og kanskje `name`, og `x`, `y`, `width`, `height` og `colors`, den delen av bildet som endres. |
| `show_experience` | En annen erfaringslinje. | `progress`, `level` og `total`. |
| `show_health` | Andre hjerter og annen mat, eller spillerens egne igjen. | `health`, `food` og `saturation`. |
| `health_scale` | Full helse som så mange poeng, to per hjerte, til spilleren logger ut. | `scale` og `on`. |
| `compass` | Et annet sted kompass skal peke mot. | `pos`, `dimension` og `yaw`. |
| `show_effect` | En effekt, eller ingen med `gone`. | `entity`, `id`, `amplifier`, `duration` og `flags`. |
| `show_event`, `show_hurt` | En entitetshendelse eller rykningen ved skade. | `entity`, og `event` eller `yaw`. |
| `show_sound` | En lyd som følger en entitet. | `entity`, `sound`, ID-en dens, og om du vil `category`, nummerert som i `player_sound`, `volume`, `pitch` og `seed`. Med `at`, tre tall, blir den på det stedet i stedet. |
| `show_equipment` | Hva en entitet holder og har på seg. | `entity` og `slots`, en sammensatt tagg med items. |
| `stop_sound` | Stopper lyder. | `sound` og `category`. |
| `game_event` | En spillhendelse, for eksempel regn. | `event` og `param`. |

`world_act` har to handlinger som gjør noe: `explode`, med `at`, `power`, opptil 128, `fire`, `breaks`, 0 for å la blokkene være, og `source`. Uten `source` slipper hver blokk som ødelegges noe. Med en avgjør spillreglene for TNT eller for mobber, og eksplosjonen skader den ikke med mindre `hurts_source` er 1. Den andre, `save`, lagrer alle verdener slik `save-all flush` gjør, og filene er ferdig skrevet når kallet er over. `forget_uuid`, med `name` til en verden som ikke er åpen, fjerner UUID-en Paper lagret i mappen dens. Den krever også `whole_world`. `put_player`, med `player`, en UUID, og `data`, alt det `get_saved` gir, lagrer det for en spiller som ikke er pålogget. Det kommer etter det som fortsatt lagres fra da spilleren forlot serveren. Det serveren har i filen for egen del, som gjenstander den ennå ikke har gitt tilbake, blir stående slik det er i filen. Den feiler med `conflict` for en som er pålogget eller på vei inn, med `not_found` for en som aldri har vært her, og med `bad_argument` hvis dataene er en annen spillers eller en innlogging ikke kunne lest dem. Den krever også `player_admin`.

### Oppslag {#looks}

En handling som begynner med `get_`, ser bare etter og svarer med det den fant, også i en håndterer for en hendelse. En native plugin får `wrong_phase`.

| Oppslag | Svar | Hva det tar |
| --- | --- | --- |
| `get_data` | De lagrede dataene til entiteten. | `keys`, en liste, for å få bare dem. |
| `get_state` | De av ordene under [Tilstander](#states) som den har. | `of`, en liste med ord. |
| `get_synced` | `values`, en byte-array for hver verdi klientene har av den: ID-en, 1 hvis den ikke er standardverdien eller 0, og så ID-en til serialisereren og verdien slik `set_entity_data` har dem. | |
| `get_sight_range` | Hvor langt unna den ses, i blokker: `blocks` for seg selv, og `reach` med det som rir på den. Tomt når den ikke spores ennå. | |
| `get_path` | Veien en mob går, eller den den ville funnet: `nodes`, en heltalls-array med `x`, `y` og `z` for hvert punkt, `next`, punktet den går mot, og `reached`, om den kommer helt fram. Tom når det ikke er noen. | `to` og `reach`, hvor mange blokker unna som er nært nok. |
| `get_goals` | `goals`, en compound for hvert mål en mob har: `name`, eller `id` for et av pluginens egne, `priority`, `controls` og `running`. `targets` sier om det velger hvem moben er ute etter. Ved siden av dem `chooses`, om mål starter og stopper i neste tick, noe de gjør i annethvert. | |
| `get_dig` | For en sniffer: `can`, om den kan grave der den er, eller `at`, en blokk den kunne gravd i, en ny hver gang og utelatt når den ikke finner noen. | `finds`, 1 for `at`. |
| `get_memory` | `value`, det hjernen til en mob husker under et navn, utelatt når det er ingenting. | `name`. |
| `get_combat` | Kampen en spiller eller en mob er i. `entries` er skadene, eldste først: `type`, en skadetype, `cause` og `direct`, UUID-ene til den som gjorde det og det som traff, `amount`, `distance`, hvor langt den hadde falt, og `fall`, hva den falt fra: `generic`, `ladder`, `vines`, `weeping_vines`, `twisting_vines`, `scaffolding`, `other_climbable` eller `water`. `significant` er plassen til det verste fallet blant dem, `hurting` og `fighting` om kampen fortsatt pågår, og om den er mot noen, `duration`, hvor mange tick den har vart, `last`, hvor gammel den var ved siste skade, og `falling`, hva den ville falt fra nå. | `message`, for også å få den `message` døden ville hatt nå. |
| `get_reward` | `experience`, det en mob ville sluppet nå. Noe av det trekkes hver gang. | |
| `get_hangs` | 1, eller 0 hvis et maleri eller en ramme ville falt ned med dette endret. | `Facing` for en ramme, `facing` eller `variant` for et maleri, slik de lagrer dem. |
| `get_viewers` | `viewers`, UUID-ene til spillerne som har den i klienten, og `by_default`. | |
| `get_guards` | `guards`, hva hver type beskyttelse ville tatt av for en skade. | `type` og `amount`. |
| `get_sees` | 1, eller 0 der en plugin skjuler noe for spilleren. | `uuid`. |
| `get_client` | Det serveren vet om klienten til spilleren, for eksempel `brand`, `address`, `input` og `idle_ms`. `loaded` er 1 når den har verdenen rundt spilleren. `made` finnes, som 1, for en spiller en plugin har laget, og som ikke har noen klient. `display_name` og `display_end` er med så lenge en plugin kaller spilleren noe annet, og med `only` satt til `display_name` svarer den bare med de to. `header` og `footer` er tekstene i spillerlisten og `tab_count` hvor mange ganger de er satt, og med `only` satt til `tab_text` svarer den bare med dem. | `only`. |
| `get_respawn` | Hvor sengen eller ankeret til spilleren ville latt spilleren respawne: `dimension`, `at`, `yaw` og `pitch`. | |
| `get_break` | Hva som ville hindret spilleren i å ødelegge en blokk, hver med 1 og bare når det gjelder: `refused`, at det spilleren holder, ikke kan i kreativ modus, som et sverd, `stays`, at bare spillmestere kan, og `barred`, spillmodusen de er i. Med `xp` også hvor mye erfaring blokken gir, `xp`, funnet ved en prøve når ingenting hindrer spilleren, blokken kan gi noe og serveren ikke er midt i et steg. Med `drops`, i en `"block_break"`, også hva hendelsens egen blokk gir nå, `drops`, når spilleren holder noe annet enn før, som når andre blokker som ble ødelagt i den hendelsen, brukte opp verktøyet. | `pos`, og `xp` og `drops`, 0 eller 1. |
| `get_stat`, `get_cooldown` | `count` eller `ticks`. | `kind` og `value`, eller `group`. |

Og for en verden, med `world_act`:

| Oppslag | Svar | Hva det tar |
| --- | --- | --- |
| `get_ray` | Den første blokken en linje treffer: `at`, `block` og `face`. | `from`, `to`, `solid`, 1 for bare det som hindrer bevegelse, og `fluids`, 1 for kilder og 2 for alle. |
| `get_near` | `entities`, handlene til det som er i en boks, og `boxes`, seks doubler for hver. | `box`, seks doubler. |
| `get_structure` | ID-en til den nærmeste strukturen, `found`, og hvor den er, `at`, eller ingenting. | `pos`, `of`, en liste med struktur-ID-er, `radius`, hvor mange av rutene den plasseres i det skal letes utover, 100 hvis den utelates, og `unexplored`, 1 for en som ingen utforskerkart har ledet til ennå. |
| `get_biome` | ID-en til det nærmeste biomet, `found`, og hvor det er, `at`, eller ingenting. | `pos`, `of`, en liste med biom-ID-er, `radius` i blokker, og stegene det letes i, `across` og `up`, 32 og 64 hvis de utelates. |
| `get_biome` med `natural` | Det verdenens egen generator sier, uansett hva chunkene har: `found`, ID-en til biomet på et sted for `biome` eller en liste over alle den kan lage for `all`, eller `climate`, temperaturen, fuktigheten, kontinentaliteten, erosjonen, dybden og særheten på et sted i titusendeler. For `block` er det hvordan en blokk er uten at chunken lastes: biomet som `found`, hvor cellen på fire blokker som har det biomet begynner, som `at`, `temperature` og `downfall`, og himmelens `light`. | `natural`, en av `biome`, `all`, `climate` og `block`, `pos` for et sted, og for `block` også `of`, en liste med én biom-ID, for å få klimaet i det biomet. |
| `get_poi` | Typene til interessepunktene rundt, `found`, og hvor hvert av dem er, `at`. | `pos`, `of`, en liste med type-ID-er, `radius` i blokker, høyst 4096, og `taken`, 0 for dem med ledig plass og 1 for dem noen holder. |
| `get_attributes` | `attributes`, attributtene entiteter av en type starter med, hver med grunnverdien sin. | `of`, typens ID. |
| `get_burn` | Hvor mange `ticks` en gjenstand brenner som brensel, 0 for en som ikke brenner. En masovn eller en røykovn bruker den opp raskere. | `item`, gjenstanden. |
| `get_left` | Hva en entitet var da den forsvant fra verdenen: det den lagret som `data`, `box`, hvor høyt `eyes` sitter, og hvor mange `ticks` den var der. Ingenting for en som ikke er tatt vare på: serveren tar vare på de siste få tusen som en plugin har spurt om, og bare mens en plugin som følger Paper kjører. | `entity`, håndtaket den hadde. |
| `get_synced_type` | `values`, det klientene har av en mob av en type idet den lages, slik `get_synced` har dem. | `of`, typens ID. |
| `get_path_type` | Hva et sted er for en mob som går, `type`: navnet Minecraft har på det, med små bokstaver, som `walkable`. | `pos`. |
| `get_saved` | De lagrede dataene til en spiller, `data`, tallet i en statistikk, `count`, eller når spilleren først kom, gikk forrige gang, sist logget inn og sist ble sett. Spilleren trenger ikke å være logget inn. Med `stored` 1 er `data` det som står i filen også for en som er pålogget, med lagringer som fortsatt er på vei, og ikke det spilleren har nå. | `uuid`, og `kind` og `value`, eller `times`. |
| `get_player_entity` | `entity` for en spiller. I motsetning til `player_entity` svarer det også for en som er død og ikke har kommet tilbake ennå. Attributtene og dataene kan fortsatt leses. | `player`. |

### Tilstander {#states}

Handlingen `state` endrer disse ordene, og oppslaget `get_state` leser dem. De blir ikke lagret, bortsett fra `aware`, `burns_in_day`, `goes_in_peaceful`, `most_air`, `freeze_locked`, `friction`, `ticks_itself`, `stays_invisible`: når et av dem er endret, lagres entiteten med det, under navnet Paper har for det, som `Bukkit.Aware`. Et ord som entiteten ikke har, blir oversett, og oppslaget utelater det. En spiller som gjenoppstår, beholder `most_air`, `freeze_locked`, `collides`, `most_no_damage_ticks`, `affects_spawning`, `flying_fall_damage`, `stays_invisible`.

Ja eller nei er 1 eller 0. En annen entitet er sitt handle i handlingen, eller 0 for ingen, og sin UUID i oppslaget, som utelater ordet når det ikke er noen.

| For | Ord |
| --- | --- |
| Spillere | `ticks`, hvor lenge de har vært her. `exp_ticks`, hvor lenge til de kan plukke opp erfaring igjen. `affects_spawning`, 0 for at ingenting skal dukke opp på grunn av dem. `flying_fall_damage`, 1 for at fall skal skade dem selv om de kan fly, -1 til en plugin setter det. `floating_ticks`, hvor lenge de har hengt i luften, som de blir koblet fra for. `full_regen_every`, hvor mange tick det går mellom det som leger noen som er mette, vanligvis 10, `regen_every`, det samme for en som ikke er helt mett, vanligvis 80, og `starve_every`, hvor mange til sulten skader dem igjen, vanligvis 80. `hurt_yaw`, hvilken vei det siste slaget kom fra, i grader fra der de så. Bare til å lese: `view_chunks`, det `view_distance` satte, og `simulation_chunks`, det `simulation_distance` satte. `sent_chunks`, også bare til å lese, er chunkene klienten deres har, hver som `z << 32 \| (x & 0xffffffff)`. |
| Spillere, mobs, rustningsstativer | `most_air`, hvor mange tick den kan holde pusten. `collides`, 0 for at andre ikke skal dytte den og prosjektiler skal fly gjennom den. `most_no_damage_ticks`, det `no_damage_ticks` starter på etter et slag, vanligvis 20. `pose_locked` og `freeze_locked`, 1 for å holde posituren, eller hvor frossen den er, som den er. `stays_invisible`, 1 for at den skal forbli usynlig uansett hva effektene og spillmodusen sier, når `invisible` har gjort den usynlig. Bare til å endre: `stance`, nummeret på posituren. `exempt`, en liste med UUID-er som `collides` gjelder motsatt for. Bare til å lese: `slots`, hvilke utstyrsplasser den kan bruke akkurat nå, lagt sammen: hovedhånd 1, venstre hånd 2, føtter 4, bein 8, bryst 16, hode 32, kropp 64, sal 128. |
| Alle unntatt spillere | `ticks`, hvor lenge den har levd. `saved`, 0 for å holde den utenfor lagringen av verdenen. `no_physics`, 1 for å slippe den gjennom blokker. `incendiary`, om eksplosjonen etterlater ild, utelatt til en plugin setter det. `blast_power`, hvor sterk eksplosjonen til en ildkule eller en witherskalle er, utelatt til en plugin setter det. `shot_from`, dispenseren den kom ut av, en int array på tre. `size`, hvor bred og hvor høy den er, to flyttall, som gjelder til noe ved den som bestemmer størrelsen endrer seg; en tom liste gir den vanlige størrelsen tilbake. Bare til å lese: `controller`, hvem som styrer den, `can_be_shot`, om et prosjektil kan treffe den, og `lets_through`, om en ildkule går gjennom den likevel. `ticks_itself`, 0 for at serveren ikke skal ticke den: den blir som den er til en plugin endrer den. `step_height`, hvor høyt den tråkker opp, noe det som lever har fra attributtet sitt i stedet. `friction`, 0 for at verken lufta eller bakken bremser den, 1 for at de alltid gjør det, -1 slik typen har det. En gjenstand beholder bare farten bortover, og en gruvevogn bryr seg ikke om den. `needs_sync`, 1 for at klientene skal få vite i denne ticken hvordan den beveger seg. Bare til å se på: `was_at`, hvor den var da den siste ticken dens begynte, tre double-tall, og `collided`, hva den støtte mot da, lagt sammen: 1 for en vegg, 2 for noe over eller under den, 4 for bakken. Også bare til å se på: `depths`, hvor dypt den er i vann og i lava, to double-tall, og `was_in_snow`, om den var i puddersnø i ticken før. |
| Skapninger | Bare til å lese: `seats`, hvor de som rir på den holdes før den snur seg, en liste med tre desimaltall for hver. `moves_to`, hvor den går i rett linje og hvor fort, fire desimaltall, eller en tom liste for å stoppe. `operation`, 0 mens den venter, 1 på vei dit, 2 mens den går sidelengs og 3 mens den hopper opp på en blokk. `behaviors`, om hjernen har noe å gjøre, 0 for å ta ut alt. Bare til å endre: `behaving`, 0 for å avslutte det hjernen holder på med, til den tenker neste gang, `path_next`, hvilken node på stien den går til nå, `strafes`, hvor langt fram og til siden den går, to flyttall, og `jumps`, 1 for å få den til å hoppe. Bare til å lese: `moves` og `looks`, om den er på vei i rett linje og ser et sted, og `looks_to`, hvor. |
| Mobs, rustningsstativer | `arrow_ticks` og `stinger_ticks`, hvor lenge til den neste faller ut. `body_yaw` og `head_yaw`, hvor kroppen og hodet vender. `uses_portals`, 0 for å holde den unna portaler. `riptiding`, om den spinner slik strømvirvel får noen til, også en spillers. `forwards`, `sideways` og `upwards`, hvordan den styrer, og `speed`, hvor fort den går den veien. `travels`, 0 for at den styrer, men ikke beveger seg selv, for en plugin som flytter den med `travel`. `hurt_ticks`, hvor lenge den fortsatt ser skadet ut. `steps_heard`, 0 for å gjøre skrittene lydløse. Bare til å endre: `step_sound`, en lyd for skrittene. Bare til å lese: `steps`, hvor mange lydløse den har tatt. `fire_immune` og `fall_immune`, om ild og fall ikke gjør den noe. `jumps_itself`, 0 for at den ikke forlater bakken når den ville hoppet, for en plugin som får den til å hoppe med `jump`, og `jumps_tried`, bare til å lese, hvor mange ganger den ville gjort det. `eyes_in_water` og `dismounts_underwater`, om øynene regnes som under vann og om de som rir på den må av der: 1, 0 eller -1 for det vanlige. Bare til å endre: `shown_as`, typen spillere som får se den fra da av tar den for, eller tom tekst for dens egen. En som settes inn med `CalciteShownAs` i dataene, har det fra starten. Bare til å se på: `swims_from`, hvor dyp en væske må være for at den skal svømme i stedet for å gå, et double-tall, og for mobber `head_turn`, hvor langt hodet snur seg fra kroppen, i grader. |
| Mobs | `aware`, 0 for at den ikke skal gjøre noe av seg selv, selv om den fortsatt faller og kan dyttes. `turns_body`, `moves_itself` og `looks_itself`, 0 for å overlate til pluginen hvordan kroppen snur seg, hvordan den beveger seg og hvor den ser, som den gjør med `run`. `aggressive`, om den ser klar ut til å angripe. `idle_ticks`, hvor lenge den ikke har hatt noen spiller i nærheten, som til slutt lar den forsvinne. `burns_in_day`, om dagslys brenner den. `raid_ticks_outside`, hvor lenge den har vært borte fra raidet sitt. Bare til å lese: `stays_in_peaceful`, og `sunlight`, hvor sannsynlig det er at sola tenner den i et tick, om den var en som brenner. `eye_light`, også bare til å lese, hvor lyst det er der øynene er, fra 0 til 1, og alltid 1 for noen få typer. `floats`, `opens_doors` og `passes_doors`, om veiene dens går gjennom vann, lukkede dører og åpne dører. `path_reach`, hvor langt det minst letes etter veier for den, i blokker, når det er mer enn følgerekkevidden. `goes_in_peaceful`, om den forlater verdenen i fredelig modus, -1 for slik typen gjør. Bare til å endre: `ambient_sound`, `hurt_sound` og `death_sound`, ID-ene til lyder i stedet for dens egne, eller en tom tekst for ingen. `synced`, en liste med verdier slik `get_synced` har dem, for artens egne fra 8 og opp utenom helsen, men ikke en som viser til noe annet, som en variant eller en gjenstand. |
| Hester og lignende | `rearing`. `most_temper`, hvor høyt temperamentet går, 100 eller 30 for en lama. |
| Lamaer | `caravan_head` og `caravan_tail`, hvem den følger og hvem som følger den. |
| Griser, stridere | `boost_ticks`, hvor lenge farten varer, og `boosted_ticks`, hvor mye av den som er over. En strider har `shivering` også. |
| Ulver | `interested`, om den legger hodet på skakke. Bare til å lese: `wet`. |
| Rever | `interested`, `pouncing`, `faceplanted` og `defending`. |
| Katter | `lying` og `head_up`. |
| Kameler, kamelhusker | `sitting`, 1 for å sette seg og 0 for å reise seg, med en gang. |
| Ulver, katter, papegøyer, nautiluser | `tame`, uansett hvem som eier den. Uten eier lagres det ikke. |
| Pandaer | `sitting`, `on_back`, `rolling` og `sneezing`. `unhappy`, `sneeze` og `eating`, i tick. Bare til å lese: `thunder`, om den er redd for et uvær. |
| Landsbyboere, omreisende handelsfolk | `unhappy`, hvor mange tick den rister på hodet. |
| Allayer | `dancing` og `can_duplicate`. `keeps_dancing`, 1 for å danse videre uten platespiller. `jukebox`, hvor platespilleren den danser til står, en int-array på tre. |
| Mobs som kan klippes | Bare til å lese: `shearable`, om det er noe å klippe av akkurat nå. |
| Slimer, magmakuber, svovelkuber | `wanders`, 0 for å holde den der den er så lenge den ikke er ute etter noen. |
| Omreisende handelsmenn | `drinks_potions` og `drinks_milk`, 0 for å hindre at den drikker dem. |
| Beltedyr | `pose`: 0 rolig, 1 ruller seg sammen, 2 redd, 3 ruller seg ut. |
| Sniffere | `pose`: 0 rolig, 1 glad, 2 værer, 3 snuser, 4 leter, 5 graver, 6 reiser seg. |
| Kobbergolemer | `pose`: 0 rolig, 1 tar en gjenstand, 2 finner ingen, 3 legger fra seg en gjenstand, 4 legger ikke fra seg noen. |
| Axolotler | `playing_dead`. |
| Flaggermus | `flies_to`, en int-array på tre. |
| Bier | `rolling`, og `sting_ticks`, hvor lenge siden den stakk. `keeps_rolling`, 1 eller 0 for at den skal rulle eller ikke, -1 for å overlate det til bien. |
| Svovelkuber | Bare til å se på: `can_explode`, om den bærer noe som eksploderer og ikke er tent ennå. |
| Fantomer | Bare til å se på: `came_for`, UUID-en til spilleren den kom etter av seg selv. |
| Torsk, laks, tropiske fisker | Bare til å se på: `school_size` og `school_most`, hvor mange som er i stimen og kan være det, og `school_leader`, hvem den svømmer etter. |
| Kameler | `dashing`. |
| Delfiner | `treasure`, en int-array på tre. |
| Frosker | `tongue_target`, hvem tungen er ute etter. |
| Papegøyer | Bare til å lese: `ride_ticks`, hvor lenge den har vært borte fra en skulder. |
| Isbjørner | `standing`. |
| Skilpadder | `laying`. Bare til å lese: `going_home`. |
| Creakinger | `active`. |
| Creepere | `swell`, hvor nær den er å eksplodere: 0 ikke i det hele tatt, 30 framme. `igniter`, UUID-en til den som tente den, slik den lagres. |
| Endermenn | `screaming` og `stared_at`. |
| Ghaster, vexer | `charging`. |
| Guardianer | `moving`, og `beam_target`, hvem strålen er rettet mot. `beam_ticks`, hvor langt strålen er fra å skade, fra -10 til 80, eller 60 for en eldre vokter. |
| Pigliner | `charging_crossbow` og `dancing`. `barter_items` og `loved_items`, lister med ID-er på items den bytter for og er ute etter i tillegg til spillets egne, som lagres med den. Bare til å endre: `dance_ticks`, hvor lenge den danser fra nå av. |
| Zombier | `drowning`, om den skjelver mens den blir til en drowned. |
| Raidere | `celebrating`. |
| Evokere, illusjonister | `spell`: 0 ingen, 1 vexer, 2 kjever, 3 wololo, 4 forsvinner, 5 blindhet. En evoker har `wololo` også, sauen den vil gjøre rød. |
| Hekser | `drinking`, og `using_ticks`, hvor lenge til drikken er tom. |
| Withere | `head_0`, `head_1` og `head_2`, hvem hvert hode er ute etter, det midterste først. `boss_bar`, en sammensatt tagg med bosslinjen, slik `raids` i en verden har den, med `add` og `remove` også. Bare til å lese: `head_turns`, hvilken vei de to hodene på siden ser og så hvor langt ned, fire flyttall. |
| Enderdrager | `podium`, blokken den sirkler rundt og lander på, en int array på tre, 0, 0, 0 når ingen plugin har endret det. Bare til å lese: `parts`, en liste med `id`, `uuid`, `pos`, `width` og `height` for hver del av kroppen, og `gone`. |
| Rustningsstativer | `moves`, 0 for å holde det der det er. `ticks_itself`, 0 for at ingenting skal skje med det. |
| Gjenstander | `mob_pickup`, 0 for å hindre mobs i å plukke den opp. |
| Fallende blokker | `expires`, 0 for å la den falle så lenge det tar. |
| Blokk-, gjenstands- og tekstvisninger | `start_interpolation`, antall tick til den begynner å bevege seg, som aldri lagres. Kan bare leses: endre det med `start_interpolation` i dataene. |
| Gruvevogner | `damage`, hvor nær den er å gå i stykker. `max_speed`, i blokker per tick. `slows_empty`, om den bremser når ingen sitter i den. `in_air` og `derailed`, tre doubler som farten ganges med hvert tick i lufta og utenfor skinnene. |
| Båter | Bare til å lese: `status`: 0 på vann, 1 under vann, 2 under rennende vann, 3 på land, 4 i lufta. |
| Fiskekroker | `hooked`, hvem den har fanget. `wait_ticks`, hvor lenge til det kommer en fisk, og `bite_ticks`, til den biter. `least_wait`, `most_wait`, `least_bite` og `most_bite`, det disse trekkes fra. `least_angle` og `most_angle`, hvor fisken kommer fra. `lures`, `sky` og `rain`, 0 for å se bort fra det Lokk, en dekket himmel og regn gjør med ventetiden. Bare til å lese: `hook_state`, 0 flyr, 1 fanget, 2 dupper, og `bites` og `open_water` og `angler`, UUID-en til den som kastet den ut. `most_distance`, hvor mange blokker fra den som kastet den ut, den kan være, vanligvis 32. |
| Fyrverkeriraketter | `attached`, hvem den trekker med seg. |
| Lyn | `visual_only`, `flashes`, hvor mange som er igjen, `bolt_ticks`, hvor lenge dette varer, og `cause`, spilleren som kalte det ned. |
| Enderøyne | `eye_ticks`, hvor lenge det har fløyet. `drops_item`, om det faller ned som en gjenstand. `target_at`, tre doubler, hvor det flyr. |
| Treforker | `loyalty` og `glint`. |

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
