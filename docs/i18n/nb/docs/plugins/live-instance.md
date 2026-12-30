---
title: Live-instanser
description: Slik beholder en native plugin minnet fra start til den lastes ut, og endrer verdener, entiteter og spillere med en gang på servertråden, og hva du må passe på.
---

# Live-instanser

En plugin med rettigheten `live` har én live-instans: en verdi som pluginen selv eier, og som blir i minnet mellom kall. Serveren kaller den på servertråden, og det den endrer med `live_*`-funksjonene, endres med en gang, så neste linje leser den nye blokken, entiteten eller stabelen. Den er laget for mods med egne maskiner, nettverk eller kjøretøy, der én endring fører til en annen i samme tick.

Bare native plugins bygget med SDK 1.22 eller nyere kan ha en: `abi.live_call` trenger den native delen av SDK-en. Serveren laster ikke andre plugins som har fått `live`.

## Når du bør bruke en {#when-to-use-one}

| Bruk en live-instans til | Bruk det vanlige API-et til |
| --- | --- |
| Blokker og entiteter der du holder tilstanden i structs og regner den ut hver tick. | Kommandoer, chat, tillatelser, økonomi, beskyttelse og andre plugins som reagerer på en hendelse og så er ferdige. |
| Endringer som avhenger av det den forrige endringen gjorde, som å flytte en stabel gjennom fem beholdere på én tick. | Endringer som kan vente til kallet er ferdig, med `block_set` eller `blocks_write`. |
| Tilkoblingspunkter hendelsene ikke har, som all bruk av alle blokker før blokken gjør noe. | Å avbryte eller endre det spillere gjør, med [hendelser](events.md) og prioritetene deres. |
| Menyer med egne plasser, og klienter med moden din. | Kistemenyer og dialoger på vanilla-klienter, med [inventarer](inventories.md). |

Det vanlige API-et er også bedre på dette:

- En behandler som feiler, endrer ingenting. Et live-kall som feiler, har allerede endret det det har endret.
- En behandler har et tick-budsjett, så en treg plugin stoppes. Et live-kall kan holde serveren igjen i et minutt.
- Poster du har med [`@save`](data-and-config.md), lagres for deg. Det en live-instans har i minnet, går tapt hvis den ikke skriver det ut.
- Rundt behandlere fortsetter resten av tickens arbeid der det er mulig. Under et live-kall venter resten av ticken.
- Pluginen kan også bygges som [WebAssembly](wasm.md).

En plugin med en live-instans kan fortsatt bruke det meste av det vanlige API-et: se [det vanlige API-et](#the-ordinary-api).

## Eksempel {#example}

Når du bruker en krystall, vokser det en søyle av glass på den, opptil 8 blokker høy, i ett kall. Instansen husker hvor mange blokker den har latt vokse siden den startet.

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockUseCall, CALL_KIND_CALLBACK, CALL_KIND_LIVE, GlobalCtx, LIVE_CALL_START, LOG_LEVEL_ERROR, LOG_LEVEL_INFO, LiveCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT, World}
import calcite.abi
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "crystals", name: "Crystals", version: "0.1.0", api: "1.22")
pub struct Crystals {
    crystal: Crystal
}

pub struct Crystal {}

impl Part for Crystal {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.registry_register(REGISTRY_BLOCK, String("crystal"), try nbt(#"{shown: "minecraft:amethyst_block", hardness: 1.5f, item: "crystals:crystal", callbacks: ["use"]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("crystal"), try nbt(#"{block: "crystals:crystal", base: "minecraft:amethyst_block"}"#))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_LIVE and kind != CALL_KIND_CALLBACK { return none }
        return some(abi.live_call(token, kind, target, u32.wrap(data.len()), create))
    }
}

fn create() -> dyn abi.LiveInstance { return Grower {} }

/// Stays in memory between calls.
struct Grower {
    air: u32 = 0
    glass: u32 = 0
    grown: i32 = 0
}

impl abi.LiveInstance for Grower {
    fn call(mut self, ctx: u64, kind: u32, target: u64, input_len: u32) -> i32 {
        let c = LiveCtx { token: ctx }
        var input = List<u8>()
        if input_len > 0 {
            let n = abi.invocation_input(ctx, mut input)
            if n < 0 { return n }
        }
        match self.run(c, kind, target, input) {
            ok(handled) => if handled { return abi.invocation_output(ctx, [1]) },
            // A negative status is a fault, so a failed call is only logged.
            err(e) => if let err(_) = c.log(LOG_LEVEL_ERROR, "call {kind} {target}: {e.name()}") {},
        }
        return 0
    }
}

impl Grower {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) -> bool ! AbiError {
        if kind == CALL_KIND_LIVE {
            if u32.wrap(target) == LIVE_CALL_START {
                self.air = try c.block_state_resolve("minecraft:air")
                self.glass = try c.block_state_resolve("minecraft:glass")
            }
            return false
        }
        // The crystal lists one callback, `use`. The input starts with the callback's bit.
        let u = BlockUseCall.read(input, 4)
        let world = World { raw: u.world }
        for y in u.y + 1..u.y + 9 {
            if (try c.live_block_get(world, u.x, y, u.z)) != self.air { break }
            if try c.live_block_set(world, u.x, y, u.z, self.glass, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS) { self.grown += 1 }
        }
        try c.log(LOG_LEVEL_INFO, "{self.grown} blocks grown")
        return true
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

[Eksempelet live showcase](../../../../../plugins/samples/live_showcase/live_showcase.calx) går lenger: en blokk med en blokkentitet som har tick, lagrer tallet sitt, sender det til naboene og viser det til comparatorer.

## Rettighet og manifest {#capability-and-manifest}

`plugins/<id>.toml`, eller `plugin.toml` i en pakke, ber om `live`:

```toml
id = "crystals"
version = "0.1.0"
api_version = "1.22"
capabilities = ["live", "registries"]
```

`live` dekker alle `live_*`-funksjonene. De andre funksjonene trenger sine egne rettigheter som ellers: `registries` for å registrere blokker og items, `modded_clients` for blokker og menyer som bare en klient med moden din kjenner, og for payloads til den, og `files` for `async_file`.

Med `require-trusted-plugins=true` må serverens operatør føre opp pluginen i `trusted-plugins` eller gi den `live` ([rettigheter](capabilities-and-budgets.md#capabilities)). Uten rettigheten lastes pluginen likevel, men serveren kaller aldri en live-instans. For å si fra til operatøren kan du sjekke `has_capability(CAP_LIVE)` i `part_load`. `has_feature(FEATURE_LIVE)` sier om serveren har live-instanser i det hele tatt. De kom med ABI 1.22.

`calx.toml` lar pakken bruke modulen `calcite.abi`, som har `LiveInstance` og `live_call`:

```toml
[package]
name = "crystals"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]
```

## Kallene den får {#the-calls-it-gets}

`abi.live_call` sender et kall videre til instansen, og lager instansen med `create` ved det første. Det finnes ingen attributter for live-kall, så `part_call` i en del velger hvilke typer kall som går dit. Den returnerer `none` for resten, som da når pluginens andre deler.

| Type | Kommer for | `live_*`-funksjoner |
| --- | --- | --- |
| `CALL_KIND_LIVE` | Det serveren forteller alle live-instanser, med et `LIVE_CALL_*`-nummer som mål. | Ja |
| `CALL_KIND_CALLBACK` | [Callbackene](registries.md#callbacks) til pluginens blokker, items og entitetstyper, med registeroppføringen til typen som mål. Inndataene er biten for callbacken som en `u32` i little-endian, og deretter datastrukturen. | Ja |
| `CALL_KIND_COMMAND` | En kommando registrert med scopet `live`. | Ja |
| `CALL_KIND_EVENT`, `CALL_KIND_TASK`, `CALL_KIND_MESSAGE`, `CALL_KIND_ASYNC` og de andre | Som i enhver plugin. Minnet til instansen er der, men kallet er i region-scopet eller det globale scopet. | Nei, `wrong_scope` |

Kall for verdensgenerering og rammer for råpakker (`CALL_KIND_FRAME`) kjører et annet sted og har ikke tilgang til instansen. Ikke send dem videre.

En kommando går til live-instansen når den har scopet `"live"` i sin [`command_spec`](commands-and-permissions.md): `command_spec([String("crystals")], [], -1, "", "live")`. Konsollen og spillere kan kjøre den. `@command` kan ikke gjøre dette.

### Live-kall {#live-calls}

| Kall | Når | Svar |
| --- | --- | --- |
| `LIVE_CALL_START` | Verdenene er åpne, eller instansen starter på nytt. Alltid det første kallet. | |
| `LIVE_CALL_RELOAD` | Datapackene er lest på nytt. Les tagger og oppskrifter på nytt. | |
| `LIVE_CALL_LEVEL_TICK` | Blokkentitetene i en verden har hatt sin tick. | |
| `LIVE_CALL_TICK_END` | Alle verdenene har hatt sin tick. | |
| `LIVE_CALL_CHUNK_LOAD`, `LIVE_CALL_CHUNK_UNLOAD` | En chunk med blokkentiteter fra pluginen er helt lastet, eller er det ikke lenger. | |
| `LIVE_CALL_CHUNK_WATCH` | Klienten til en spiller skal til å få en slik chunk. | |
| `LIVE_CALL_SAVE`, `LIVE_CALL_STOP` | Serveren skal til å lagre alt. Etter det kommer `stop`, hvis serveren stopper eller pluginen lastes på nytt. | |
| `LIVE_CALL_BLOCK_ENTITY_DATA` | Serveren la NBT i en av pluginens blokkentiteter. | |
| `LIVE_CALL_BLOCK_ENTITY_READ` | Serveren skal til å lese en. | |
| `LIVE_CALL_BLOCK_FIT` | `/setblock`, `/fill` eller en struktur setter ned en blokk med callbacken `shape`. | Tilstanden den har der. |
| `LIVE_CALL_USE_BLOCK`, `LIVE_CALL_ITEM_USE_ON`, `LIVE_CALL_ITEM_USE`, `LIVE_CALL_USE_ENTITY`, `LIVE_CALL_ATTACK_BLOCK`, `LIVE_CALL_ATTACK_ENTITY` | Et klikk fra en spiller, før det skjer noe. `use_block`, `item_use`, `use_entity` og angrepene kommer for alle blokker, items og entiteter. `item_use_on` kommer for pluginens egne items. | Byten 1 hvis klikket er håndtert. `use_block` tar også 2, se referansen. |
| `LIVE_CALL_BLOCK_MINED`, `LIVE_CALL_ENTITY_HIT` | En spiller ødela en blokk eller traff en levende entitet. | |
| `LIVE_CALL_PROJECTILE_HIT` | Et prosjektil traff en blokk. Bare når en av pluginens blokker har callbacken `projectile`. | |
| `LIVE_CALL_MENU_CLICK`, `LIVE_CALL_MENU_BUTTON`, `LIVE_CALL_MENU_CLOSE` | En spiller brukte en meny fra pluginen. | |
| `LIVE_CALL_PLAYER_JOIN`, `LIVE_CALL_PLAYER_LEAVE` | En spiller er i verdenen, eller skal til å gå ut. | |
| `LIVE_CALL_PAYLOAD` | En klient sendte en payload på en kanal i pluginens navnerom. | |
| `LIVE_CALL_ENTITY_LOAD`, `LIVE_CALL_ENTITY_UNLOAD`, `LIVE_CALL_ENTITY_SAVE`, `LIVE_CALL_ENTITY_SEEN`, `LIVE_CALL_ENTITY_DISMOUNT` | En entitet av en av pluginens typer kom, forsvant, skal til å lagres, kom innenfor synsfeltet til en spiller eller mistet en rytter. | For de tre siste, se [entiteter](#entities). |
| `LIVE_CALL_ENTITY_TICK`, `LIVE_CALL_ITEM_COME` | Det `live_entity_watch` ba om. | |
| `LIVE_CALL_LIVING_DROPS` | En mob døde. | Byten 1, og så stablene den slipper i stedet for sine egne. |
| `LIVE_CALL_CONTAINER_READ`, `LIVE_CALL_CONTAINER_MAY`, `LIVE_CALL_CONTAINER_FITS`, `LIVE_CALL_CONTAINER_SET` | En hopper, dropper eller crafter bruker en av pluginens blokker. | Se [beholdere](#containers-and-stacks). |
| `LIVE_CALL_MAP_MARK_CHECK` | Et kart ble tegnet på nytt der et av pluginens merker er. | Se [merker på kart](#marks-on-maps). |
| `LIVE_CALL_CRAFT` | Et crafting-rutenett prøves mot en oppskriftstype fra pluginen. | Se [datapacks](registries.md#in-a-data-pack). |

Inndataene til hvert kall står i [referansen](api/types.md#livecall). Inndata med en egen record i SDK-en, som `BlockUseCall` eller `LiveMenuCall`, leses med `read(input, at)` på den. Les de andre med `u32_le` og `u64_le` fra `std.bytes`. Når en plugin ikke svarer, fortsetter serveren som om den ikke var der, så kall bare `invocation_output` når det finnes et svar. Der svaret begynner med om pluginen håndterte kallet, er det én byte.

Inndataene for en chunk har 16 byte for verdenen og chunken, og deretter 16 for hver blokkentitet:

```calx
fn places(input: List<u8>) -> List<(i32, i32, i32)> {
    var all = List<(i32, i32, i32)>()
    var at = 16usize
    while at + 16 <= input.len() {
        all.push((i32.wrap(u32_le(input, at)), i32.wrap(u32_le(input, at + 4)), i32.wrap(u32_le(input, at + 8))))
        at += 16
    }
    return all
}
```

## Livet til en instans {#the-life-of-an-instance}

1. **Innlasting.** `part_load` kjører i den vanlige heapen, før noen verden er åpen. Registrer blokker, items, kommandoer og kanaler her. Ingenting den holder i minnet, når instansen.
2. **Start.** Når verdenene er åpne, lages instansen og får `start`. Så kommer `chunk_load` for hver lastet chunk med blokkentiteter fra pluginen, `entity_load` for hver entitet av typene dens og `player_join` for hver spiller.
3. **Drift.** Tick, callbacks og resten.
4. **Stopp.** De åpne menyene til pluginen lukkes, med `menu_close` for hver, slik at det markøren holder der kan gå tilbake til spilleren. Etterpå kommer `save` og så `stop`, før den siste lagringen. Minnet frigjøres sammen med serveren.

En forvarmet `/restart` gir verdenen videre til en ny prosess. Den gamle instansen får `save` før det, men ikke `stop`, og den nye prosessen starter sin egen. Hvis omstarten mislykkes, fortsetter den gamle instansen med alt den har i minnet. Spillerne blir i spillet, og de som har pluginens mod, beholder kanalene og ID-ene sine. Alle konfigureres på nytt, med et kort lasteskjermbilde, hvis det pluginene registrerer er endret, eller det `pack_registry_send` sendte.

`/plugin reload` bytter ut instansen. Den gamle får `menu_close` for de åpne menyene sine, `entity_save` for entitetene sine, `save` og `stop`, som når serveren stopper. Så kjører `on_unload` i den vanlige heapen, uten instansen. Den nye får kallet med typen `CALL_KIND_RELOAD` i det globale scopet hvis delen sender det videre, deretter `start`, og `chunk_load`, `entity_load` og `player_join` for alt som finnes, som etter en omstart.  Hvis den nye versjonen avvises etter at den gamle har stoppet, er minnet til den gamle der fortsatt, og den får `start` og resten igjen. Tøm derfor alt ved `start`. En plugin som registrerer blokker, kan bare lastes på nytt når [reglene for ny innlasting](reloading.md#when-its-refused) tillater det.

### Tick {#ticks}

`level_tick` kommer for hver verden etter tur, rett etter at blokkentitetene har hatt sin tick. Den kommer ikke mens tickene er frosset med `/tick freeze`, eller i en verden som har vært uten spillere og uten noe som tvinger chunker, i 300 tick. `tick_end` kommer én gang hver tick, frosset eller ikke. Maskiner hører hjemme i `level_tick`. Å sende det som er endret og hente resultatene av fillesing hører hjemme i `tick_end`.

Ikke alle lastede chunker har tick. `live_chunk_state` gir biter: 1 helt lastet, 2 blokkene har tick, 4 entitetene har tick. Sjekk 2 før en blokkentitet gjør arbeidet sitt, slik vanilla gjør.

`live_chunk_pause` får en chunk til å stå stille, for eksempel en arena som venter, eller et område ingen er i. Spillere ser den fortsatt, kan gå i den og endre den, og kan gå av det som står stille under dem. Entitetene, blokkentitetene, de planlagte tickene og de tilfeldige tickene stopper. Ingen mobber dukker opp der, verken naturlig eller som patruljer, phantoms, katter, beleiringer eller vandrende handelsmenn. Mobbene som er der, despawner ikke, men teller fortsatt mot mobbgrensene. Det gjelder fra verdenens neste tick, og så lenge det varer, inneholder `live_chunk_state` bit 8, uansett hvilken plugin som satte den på pause. Den biten kan være satt for en chunk som ikke er lastet, så sjekk bit 1 for å vite om den er det, ikke om svaret er 0. Hvis ingenting i en chunk skal få tick, setter du den på pause før den lastes.

Ingenting i en chunk på pause bortsett fra spillere blir dyttet, verken av det som støter borti det eller av eksplosjoner. En mobb beholder skadenedkjølingen sin, så etter ett treff gjør de neste av samme styrke ingenting før chunken fortsetter. En gjenstand som slippes der, kan ikke plukkes opp før da. Klientene fortsetter å flytte fallende gjenstander og piler på egen hånd, så spillere kan se dem fly videre. En plugin kan ha opptil 65 536 chunker i hver verden på pause, lastet eller ikke. For én til gir `live_chunk_pause` `budget_exceeded`.

Når en chunk fortsetter, har de planlagte tickene og hopperne like lang tid igjen som før, så redstone beholder rekkefølgen og avstanden i tid. Det som er lagret som spilltid, går videre imens, for eksempel nedkjølingen til trial spawnere og vaults. Andre pluginers vern hindrer ikke en pause. Pausene blir værende når et kall feiler og instansen starter på nytt, og gjennom en omlasting, så la det den nye versjonen kanskje ikke vil ha på pause, fortsette ved `stop`. De lagres ikke, så sett dem igjen ved `start`.

### Chunker {#chunks}

`chunk_load` og `chunk_unload` kommer bare for chunker med blokkentiteter fra pluginen. Ved `chunk_load` leser du hver av dem med `live_block_entity_read`. Sett det som ikke lagres, på nytt: signalene fra `live_signal_set` og boksene fra `live_block_boxes`. Ved `chunk_unload` skriver du det som er endret, og glemmer blokkentitetene. Under kallet kan blokkentitetene fortsatt leses og skrives, men blokkene i chunken gir allerede `not_found`.

En struktur eller maskin som er lengre enn en chunk, kan være delvis lastet. `live_block_get` og `live_blocks_read` gir `not_found` for en chunk som ikke er helt lastet. Det er ikke luft: spør igjen når chunken lastes.

### Lagring {#saving}

Minnet lagres ikke. Dette lagres:

| Hva | Hvor |
| --- | --- |
| Tilstanden til en blokk | I blokkentiteten, med `live_block_entity_write` |
| Tilstanden til en entitet | På entiteten, med `live_entity_keep` |
| Et merke på et kart | På kartet, med `live_map_mark` |
| Pluginens eget | I en post med `data_write` eller en fil med `async_file` |

Det er tregt å skrive en blokkentitet hver tick. Merk den som endret, og skriv den når det spørres etter den: ved `save`, `stop`, `chunk_unload`, `chunk_watch` og `block_entity_read`. Det siste gjør at `/data get block` og `/clone` ser tilstanden slik den er nå.

En `data_write` teller bare hvis kallet den er i, ikke feiler. Serveren avbryter filoperasjoner som fortsatt pågår når den stopper, så ikke la en fil vente med å skrives til `stop`.

### Feil {#faults}

Et kall som får panikk eller bruker opp budsjettet, stoppes, og minnet til instansen frigjøres. Det kallet hadde endret i verdenen med `live_*`-funksjoner, blir stående. Det kallet hadde bedt det vanlige API-et om, forkastes. De åpne menyene lukkes. Neste kall lager en ny instans og starter den som ovenfor, som regel i samme tick, eller i neste tick etter et kall som brukte opp budsjettet. Hendelser og oppgaver kjører også i instansen, så en av dem som feiler avslutter den på samme måte, og det den holdt er borte uten en `save`.

Et kall som returnerer en negativ status, er også en feil, men minnet frigjøres ikke: den samme instansen får `start`, `chunk_load` og resten igjen. Tøm derfor alt ved `start`, ellers er hver blokkentitet der to ganger. Det beste er å aldri returnere en negativ status. Logg feilen og returner 0, slik eksempelet gjør.

Etter 5 feil på 60 sekunder [deaktiveres](capabilities-and-budgets.md#faults) pluginen til serveren startes på nytt. Instansen får da verken `save` eller `stop`, siden kallene ikke kjører lenger: det den ikke hadde skrevet i blokkentiteter, entiteter eller poster, går tapt. Blokkene blir stående og gjør ingenting. Entitetene blir også stående, men de av en type som `live_entity_spawn_data` er brukt for, sendes ikke lenger til klienter som har moden, med mindre de har dem fra før eller innholdet ble gitt uten `when_seen` etter at entiteten ble lastet.

## Det en endring setter i gang {#what-a-change-sets-off}

Serveren setter callbackene til pluginens blokker i kø og kaller dem i rekkefølge når trinnet som utløste dem, avsluttes: en pakke fra en spiller, en kommando, en planlagt tick. I en funksjon er hver kommando et trinn. Et live-kall kan ikke gjøres inne i et annet, så det pluginens egne endringer setter i gang, venter også. Det er to måter å få det på:

- Ta det med `live_event` under kallet, rett etter endringen. Den gir det første som venter: 8 byte med målet, så inndataene slik callbacken ville fått dem, og ingenting når det ikke er flere igjen. Verdenene kommer i sin rekkefølge, og innenfor en verden kommer det eldste først. Med 0 som mål er det en rytter som forlot en av pluginens entiteter, `LIVE_CALL_ENTITY_DISMOUNT`, fulgt av inndataene.
- La det være. Det som ikke ble tatt, kommer som egne kall når kallet er ferdig. En `fall_on` for et fall som skader, kommer alltid slik, siden serveren venter på svaret.

`drops` kommer før blokkens `remove`, så instansen har fortsatt det den hadde om blokkentiteten, selv om serverens egen er borte. Når den er tatt med `live_event`, besvares den ikke: slipp stablene selv med `live_item_spawn`. Som et eget kall besvares den med dem.

Når du tar dem, beholdes rekkefølgen fra vanilla: etter `setBlock` i vanilla har naboene allerede fått beskjed.

```calx
/// Sets a block, then deals with what that set off among the plugin's blocks.
fn set_block(c: LiveCtx, world: World, x: i32, y: i32, z: i32, state: u32) ! AbiError {
    _ = try c.live_block_set(world, x, y, z, state, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    var due = List<(u64, List<u8>)>()
    loop {
        let one = try c.live_event()
        if one.is_empty() { break }
        due.push((u64_le(one, 0), one[8..].copy()))
    }
    // Take them all before acting on any, since acting sets off more.
    for (target, input) in due { try happened(c, target, input) }
}
```

Uansett kan blokken være en annen innen da, eller borte, så se etter før du gjør noe med den. En entitet som en callback viser til, kan ha forsvunnet i samme tick og kan da ikke leses.

En kjede av callbacks som utløser hverandre, stopper etter 512 i en verden, med en advarsel i loggen.

Bare callbackene som står i `callbacks` i blokkens definisjon, kommer. En blokk uten `neighbor` der får aldri vite om naboene sine.

Disse kommer også etter kallet som utløste dem: `entity_load` og `entity_unload` for entiteter det la til eller fjernet, `menu_close` for en meny noe annet lukket, og `living_drops` for en mob det drepte. Pluginen får ikke beskjed om `live_menu_close` eller det `live_block_entity_write` skriver.

## Blokker {#blocks}

Posisjoner er tre `i32` etter handlet til verdenen. Verdener følger med de fleste kall. `live_worlds` lister dem opp, og `world_by_name("minecraft:overworld")` finner en.

| Funksjon | Gjør |
| --- | --- |
| `live_block_get`, `live_blocks_read` | Leser én tilstand, eller en boks på opptil 4 096. |
| `live_block_set` | Setter en tilstand som `setBlock` i vanilla, med `BLOCK_UPDATE_*`-flagg. Gir false når ingenting ble endret. |
| `live_block_break` | Ødelegger en blokk med partikler, lyd og, hvis du ber om det, det den slipper. |
| `live_block_update` | Forteller naboer, comparatorer eller klienter at en blokk er endret, etter en `LIVE_UPDATE_*`. |
| `live_block_shape`, `live_survives` | Hva en tilstand ville blitt ved siden av en annen, og om den kunne stått på et sted. |
| `live_block_boxes` | Gir én blokk egne kollisjons- og omrissbokser når definisjonen har `own_shape`. Der `collision` for tilstanden er tom, er de bare omrisset, og ting går fortsatt gjennom den. |
| `live_signal`, `live_signal_set` | Leser et redstone-signal, og setter signalene en av pluginens blokker gir. |
| `live_tick_schedule`, `live_fluid_tick` | Planlegger en tick for blokken eller væsken på et sted, for en blokk høyst 72 000 tick frem. |
| `live_block_entity_read`, `live_block_entity_write`, `live_block_entity_client` | De lagrede dataene til en blokkentitet, og det klienter får av den. |
| `live_sign_editor`, `live_sign_editor_set` | Les, sett eller fjern en reservasjon for å redigere et innlastet skilt. Reservasjonen åpner ingen skjerm og finnes bare i minnet. Serveren sjekker fortsatt teksten som sendes inn. Redigeringen åpnes når spilleren klikker på skiltet, eller når pluginen sender pakken med `raw_packets`. |
| `live_chunk_state`, `live_chunk_watchers` | Hvor langt en chunk er lastet, og hvem som ser den. |
| `live_chunk_pause` | Får en chunk til å stå stille, eller fortsette. |
| `live_drops`, `live_tree` | Hva en blokk ville sluppet, og hva en trespire ville vokst til. |
| `live_block_projectile` | Får en vanilla-blokk til å reagere på et prosjektil. |
| `live_block_placed` | Gjør det en blokk gjør når den er plassert, som den andre halvdelen av en seng. Kall den etter `live_block_set`. |

`live_block_set` med tilstanden som allerede er der, gjør ingenting. En annen tilstand av samme blokk beholder blokkentiteten og kaller ikke `remove`, men `place` kommer, slik `onPlace` gjør i vanilla. Sjekk derfor i `place` om du allerede kjenner blokken, eller send med `BLOCK_UPDATE_SKIP_ON_PLACE`.

Når `remove` kommer med `BLOCK_PLACE_FLAG_SKIP_SIDE_EFFECTS` i kallets `moved`, skal du ikke slippe noe av det blokkentiteten inneholdt. `/setblock`, `/fill`, `/clone` og stempler tar bort blokker slik, unntatt med `destroy`, og det gjør også `live_block_set` med `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`.

Signalene fra `live_signal_set` erstatter dem fra blokkens tilstand. `weak` og `strong` har 4 biter for hver side, med side 0 (ned) i de laveste, og `analog` er det en comparator leser, 0–15 eller -1 for ingenting. For at comparatoren skal se på blokken, må definisjonen ha `analog: 1b`. Funksjonen sier ikke fra til noen: kall `live_block_update` med `LIVE_UPDATE_NEIGHBORS` eller `LIVE_UPDATE_COMPARATORS` etterpå.

### Blokkentiteter {#block-entities}

En blokk oppgir blokkentitetstypen sin i `block_entity`, og typen oppgir blokken i `blocks`. Serveren lager og fjerner blokkentiteten sammen med blokken, så du trenger ikke å opprette noe. Instansen har sin egen struct for hver, etter verden og posisjon.

`live_block_entity_write` tar de lagrede dataene og det klientene får, hver som en navnløs sammensatt verdi i binær NBT. Null byte lar den delen være som den var. Hver skriving erstatter hele den sammensatte verdien, så skriv alt. Med `send` får alle som ser chunken, klientdelen nå.

```calx
/// Saves a machine, and shows it to those who see it.
fn write_machine(c: LiveCtx, world: World, x: i32, y: i32, z: i32, heat: i32, lit: bool) ! AbiError {
    try c.live_block_entity_write(world, x, y, z, try nbt("\{heat: {heat}\}"), try nbt("\{lit: {lit}\}"), true)
}
```

Kommandoer, strukturer og items legger NBT i en blokkentitet uten å spørre. `block_entity_data` sier fra om det, med dataene etter 24 byte med verden, posisjon og tilstand. Det kommer etter `place`, men `/setblock` og `/fill` med `strict` utelater `place`, så ta imot en blokkentitet du ikke kjenner, her også. Fra og med API 1.173 gjelder det også en annen plugins `live_block_entity_write`, og dens `live_block_entity_read` spør først med `block_entity_read`. Slik tar en plugin som flytter blokker, med seg det du har i minnet.

### Skapningsgeneratorer {#spawners}

Fra API 1.158 kan du lese en innlastet generator med `LiveSpawner.read` (`live_spawner`) eller en innlastet gruvevogn med generator via `read_cart` (`live_cart_spawner`). `player_in_range` sjekker om en spiller oppfyller vilkårene. `spawner_blocks_work` viser spillregelen separat. Eksemplet forlenger en kort nedtelling til 200 ticks og lar en ventende nullstilling stå.

```calx
import calcite.{AbiError, BlockPos, LiveCtx, World}
import calcite.spawners.{LiveSpawner}

pub fn slow_spawner(ctx: LiveCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    var spawner = try LiveSpawner.read(ctx, world, pos)
    if spawner.settings.delay >= 0 and spawner.settings.delay < 200 {
        spawner.settings.delay = 200
    }
    return try spawner.edit(ctx, world, pos)
}
```

Bruk `edit` (`live_spawner_edit`) eller `edit_cart` (`live_cart_spawner_edit`) på samme mål. Begge sender bare tallene som er endret, og gir false hvis ingenting endres. Hvis du har endret `next_spawn` eller `potentials`, feiler `edit` med `bad_argument`.

`LiveSpawner.reset` (`live_spawner_reset`) og `reset_cart` (`live_cart_spawner_reset`) setter ventetiden med en gang. Hvis minst én vekt er positiv, trekkes neste skapning ved nullstilling. Nullstillingen sender hendelse 1 uten å prøve å skape noe. Hvis en beskyttelse nekter endringen eller nullstillingen, gir kallet `conflict`. En vogn som en annen region ticker, gir også `conflict`, selv når du bare leser den. Et mål som ikke er lastet inn eller ikke er en generator, gir `not_found`.

`LiveTrialSpawner.read` (`live_trial_spawner`) gir bare lesetilgang til prøvegeneratoren. Både `normal` og `ominous` viser gjeldende regler i `rules`, kilden i `source` og en eventuell lagret nøkkel i `key`. `TrialSource.Missing` betyr at en omlasting fjernet oppføringen mens blokken var lastet inn, så reservereglene gjelder. Et navn som ikke fantes da blokken ble lastet inn, leses som `Default`. Senere versjoner kan legge til kilder, som leses som `Other`. `can_spawn` sjekker bare vanskelighetsgrad og spilleregler. Alle de tre lesekallene gir `budget_exceeded` for mer enn 1 MiB data.

## Entiteter {#entities}

| Funksjon | Gjør |
| --- | --- |
| `live_entities`, `live_entity` | Entitetene i en boks, etter `LIVE_ENTITIES_*`-slag, eller én, som en `LiveEntity`. |
| `live_entity_by_uuid`, `live_entity_numbered` | Finner en etter UUID, eller etter nettverks-ID-en i en pakke fra en klient. |
| `live_player_hook`, `live_hook_pull` | Finn spillerens krok og dra i snøret uten å sveive inn. Tom krok gir false. |
| `live_hook_retrieve` | Sveiv inn kastet med stanga i hånd 0 eller 1. Kallet håndterer fangsten og gir kostnaden i holdbarhet. Legg til eventuell slitasje selv. Det kaster aldri ut på nytt. Det spiller ingen lyd. |
| `live_hook_state`, `live_hook_timer_set`, `live_hook_restart`, `live_hook_edit` | Les et kast, endre hvor lenge det er til en fisk kommer, biter eller slipper taket, la det vente på en fisk på nytt, eller velg hva senere ventetider trekkes fra. Se [kast med fiskestang](entities.md#fishing-casts). |
| `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit` | Les et prosjektil, endre pila direkte eller sjekk et mulig mål. |
| `live_entity_spawn`, `live_item_spawn`, `live_entity_remove` | Legger til en, slipper en stabel, fjerner en. |
| `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_level` | Setter den et sted, flytter den så langt blokkene lar den, setter farten, tar den med til en annen verden. |
| `live_entity_set` | Setter ett tall for den, etter en `LIVE_FIELD_*`: helse i halve hjerter, brann i tick, falldistanse i blokker og så videre. |
| `live_entity_get` | Leser `LIVE_FIELD_FISHING_MAX_DISTANCE` for en fiskekrok, et av bevegelsesfeltene nedenfor eller [hva en mob holder på med](entities.md#mob-states). Se `live_entity` og `live_entity_read` for andre verdier. |
| `live_mob_link`, `live_mob_link_set` | Entiteten en mob holder seg til eller er ute etter: det en frosk sikter på med tungen, lamaen foran eller bak i karavanen, fisken en stim følger, målet til en mob, hvem hvert av hodene på en wither er ute etter. |
| `live_mob_spot`, `live_mob_spot_set` | Blokken en mob husker på: platespilleren til en allay, dit en flaggermus flyr, skatten til en delfin. Du finner typer for dem under [Tilstander for mobs](entities.md#mob-states). |
| `live_entity_read`, `live_entity_write` | De lagrede dataene, lest og flettet slik `/data` gjør. Tregere enn de andre. |
| `live_entity_kept`, `live_entity_keep` | Pluginens egne data på en hvilken som helst entitet, lagret sammen med den. |
| `live_entity_hurt`, `live_entity_attacked`, `live_entity_effect`, `live_entity_event`, `live_entity_swing` | Skader den, gjør det som følger etter et angrep, gir eller fjerner en effekt, sender hendelsen dens til klienter, svinger armen. |
| `live_entity_sounds` | `EntitySounds.read(ctx, who)` i `calcite.sounds` leser lydinnstillingene selv når enheten er lydløs. Oppgi skadetypen som siste argument for å slå opp skadelyden. `fall(5)` velger lyden for et hardt fall. |
| `live_entity_hurt_animation` | Viser treffet med en gang uten å gi skade. Tar de samme argumentene som `entity_hurt_animation`. |
| `live_entity_ride`, `live_entity_riders`, `live_entity_seat`, `live_entity_held` | Å ri, hvem som rir, hvor en rytter sitter. |
| `live_raider`, `live_raider_join`, `live_raider_leave` | Sjekk `raid_status` før du bruker raidets ID. Forlat gjeldende raid før du blir med i et annet. Oppgi false til `live_raider_leave` for at et raid i nærheten ikke skal ta angriperen tilbake. En beskyttelsesregel ved angriperen eller i sentrum av raidet kan hindre endringen. |
| `live_raids`, `live_raid_heroes`, `live_raid_set` | Raidene i en verden, hvem som har kjempet i et av dem, og omen-nivået eller antallet bølger. `Raids` i `calcite.raids` finner et raid etter ID eller sted. En beskyttelsesregel i sentrum av raidet kan avvise en endring. |
| `live_entity_stack`, `live_entity_stack_set` | Det den holder, har på seg eller er, etter en `LIVE_SLOT_*`. `LIVE_SLOT_ITEM` leser eller erstatter hele stabelen med komponenter. En ramme eller en liten eller stor ildkule tar én gjenstand. Tømmes en ildkule, får den en ildladning igjen. For piler og treforker kommer standardstabelen tilbake. En gjenstandsvisning beholder de andre innstillingene. Denne plassen åpner aldri lageret til et kjøretøy. Før 1.93 nådde den bare slupne gjenstander og plugintyper. Andre gir `bad_argument`, også andre kastede gjenstander. En trefork i flukt beholder lojaliteten og glansen den ble kastet med. |
| `live_entity_slot`, `live_entity_client`, `live_entity_spawn_data`, `live_entity_extra` | Det klientene får vite om den: synkroniserte verdier, data når de begynner å se den, en egen spawn-pakke fra moden, synkroniserte verdier på entiteter som ikke er pluginens. |
| `live_entity_box`, `live_entity_through`, `live_entity_block_effects` | Boksen dens, en blokk den går gjennom, og det blokkene den er i, gjør med den. |
| `live_entity_watch` | Ber om `entity_load`, `entity_unload` og `entity_tick` for vanilla-entiteter av en type, eller om `item_come`. |
| `live_watchers` | Spillerne som ser den. |
| `live_collide`, `live_clip`, `live_clip_hits` | Hvor langt en boks kan flytte seg, og hva en linje treffer. |

`live_clip` gir fortsatt ett enkelt `LiveHit`. `live_clip_hits` gir et `LiveRayHit` for hvert treff, med `fluid` lik 0 for en blokk eller 1 for en væske. Samme celle kan gi begge treffene, det nærmeste først. Ved nøyaktig lik avstand kommer blokken først. Når væsker er slått av, er blokktreffene som før. Endepunktene ligger fast, og utilgjengelige celler hoppes over.

`Ray.directed` tar et startpunkt, en retning ulik null og en endelig rekkevidde i blokker. `Ray.first_block` gir filteret hvert treff på en blokk eller væske som et `LiveRayHit` og returnerer første godkjente treff som `LiveRayHit?`. Eksempelet `first_water` ser bort fra blokker, også vegger.

`Ray.first` sjekker også boksene som `live_entities` gir for masken. Begge listene leses før filtrene kjøres. Starter linjen i en enhetsboks, får du startpunktet uten side. En linje uten lengde har ikke noe mål. Sett `padding` fra 0 til 4096 for å utvide bare enhetsboksene.

Resultatet kan være `RayTarget.Block(LiveRayHit)`, `RayTarget.Fluid(LiveRayHit)` eller `RayTarget.Entity`. En enhet vinner bare hvis den er mer enn `1e-7` blokker nærmere enn det godkjente treffet på en blokk eller væske. Når strålen starter i øynene til en spiller, utelater du den spilleren som i `aim`.

`inside` er 1 når formen inneholder punktet en tusendel langs den opprinnelige linjen. Resultatet beholder dette punktet. Bare når avstandene sammenlignes, regner `Ray.first` avstanden til dette treffet som null hvis startpunktet ligger i cellen som ble truffet. Cellen omfatter de nedre grensene, men utelukker de øvre.

```calx
import calcite.{AbiError, LIVE_CLIP_FLUID_WATER, LIVE_ENTITIES_LIVING, LIVE_ENTITIES_PLAYERS, LiveCtx, LiveRayHit, Player, Vec3, World}
import calcite.rays.{Ray, RayTarget}

pub fn first_water(ctx: LiveCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    return try ray.first_block(ctx, world, |hit| hit.fluid == 1)
}

pub fn aim(ctx: LiveCtx, player: Player, look: Vec3) -> RayTarget? ! AbiError {
    let me = try ctx.live_player(player)
    let eye = Vec3 { x: me.x, y: me.eye_y, z: me.z }
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    let kinds = LIVE_ENTITIES_LIVING | LIVE_ENTITIES_PLAYERS
    return try ray.first(ctx, World { raw: me.world }, kinds, |_| true, |other| other.entity != me.entity)
}
```

`source` angir hvilken volumkontroll i `SoundSource` som gjelder. En zombie har sin egen skrittlyd i `step`. Hvis `step` mangler, sjekk `step_from_block`. For en spiller er verdien `true`, og blokken under føttene bestemmer lyden. For en bie er den `false`, og det er ingen vanlig skrittlyd. Bare mobs har `volume` og `ambient_interval`. Intervallet måles i ticks. En utstillingsdukke har ingen av feltene.

`ambient` følger enhetens nåværende tilstand. En druknet zombie i vann gir `minecraft:entity.drowned.ambient_water`. Når spillet ellers ville valgt tilfeldig, gir oppslaget den vanlige lyden. Det endrer ingen tilstand og bruker ingen tilfeldige tall. En skjeletthest gir `minecraft:entity.skeleton_horse.swim` for `swim`. En gyldig del av dragen har de vanlige svømme- og plaskelydene, uten dragens egne rop.

Fra API 1.130 gir `ctx.live_entity_get(e, LIVE_FIELD_AIR_DRAG)` andelen av den loddrette farten som beholdes i lufta. `LIVE_FIELD_DEFAULT_GRAVITY` er i blokker per tick i andre og tar med gjeldende attributtjusteringer. En gruvevogn har 0,04, eller 0,005 i vann, og blekkspruter har alltid 0,08. `LIVE_FIELD_GRAVITY` er det samme tallet, eller 0 så lenge tyngdekraften er slått av. Disse skrivebeskyttede verdiene gjelder før effekter som sakte fall og er ikke nok til å forutsi neste hastighet.

De tre feltene gjelder for mober, rustningsstativer, slupne gjenstander, erfaringskuler, antent TNT, fallende blokker, båter, gruvevogner, piler, treforker og vanlige kastede prosjektiler, også lamaspytt. Andre entiteter, som spillere, ildkuler, raketter, fiskekroker og egne typer, gir `unsupported`. Se etter `stale_handle` etter fjerning.

`live_entity_swing_animation(entity, hand, kind, duration, to_self)` tar de samme argumentene som `entity_swing` og virker straks. Den første halvdelen av en bevegelse hindrer en ny. Gjenstanden i spillerens hånd kan også hindre den. `live_entity_swing` bruker fortsatt et slag på seks tikk.

En entitetstype fra pluginen [registreres](registries.md#what-can-be-registered) ved innlasting. Tilstanden beholdes som for en blokkentitet: en struct i minnet, og `live_entity_keep` for det som skal vare. Ved `entity_unload` er det for sent å ta vare på noe. Ta enten vare på det når det endres, eller svar på `entity_save` med NBT-en som skal beholdes. Det kallet kommer rett før entiteten lagres eller leses.

```calx
/// Puts a cart of the plugin's at a place, with what it carries kept on it.
fn add_cart(c: LiveCtx, kind: RegistryEntry, world: World, x: f64, y: f64, z: f64, load: i32) -> Entity ! AbiError {
    let cart = try c.live_entity_spawn(world, kind, Location { world: world.raw, x: x, y: y, z: z, yaw: 0.0f32, pitch: 0.0f32 }, [])
    try c.live_entity_keep(cart, try nbt("\{load: {load}\}"))
    return cart
}
```

Et handle er gyldig så lenge entiteten er i verdenen sin. En som går til en annen verden, er en annen entitet med et annet handle der, som `live_entity_level` gir. Spillere beholder sitt. Når en entitet er borte, gir `live_entity` resultatet `not_found` og `live_entity_get` gir `stale_handle`. Det er ingen feil, bare noe du må sjekke hver gang.

`entity_dismount` lar pluginen sette ned en rytter: svar med en `Vec3`, eller ingenting for serverens sted. `entity_seen` kommer bare for entiteter der `live_entity_spawn_data` ba om det med `when_seen`, og besvares med payloaden til den spilleren. Klienter får først tilsendt en entitet av pluginens typer etter `entity_load`, så det som settes der, når dem i tide, også for en som `/summon` la til.

### Prosjektiler {#projectiles}

Bruk `calcite.projectiles` i en native instans med tillatelsen `live`. `ProjectileState.read` gir familien, eierens UUID hvis den finnes, og flaggene for flyging. En familie som en senere server legger til, kommer som `Other` med nummeret sitt. Alle bitene i eierens UUID kan være null. Felt som ikke gjelder, gir `none`. Tellere med fortegn beholder de lagrede verdiene. For piler og treforker avgjør `grounded_ticks` når de forsvinner. Telleren kan nullstilles.

Eksemplet øker glødetiden for en spektralpil til 120 ticks hvis den kan treffe målet nå. Endringen følger pila selv om den treffer et annet mål.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.projectiles.{ArrowEdit, ProjectileState}

pub fn prepare_spectral_arrow(ctx: LiveCtx, projectile: Entity, target: Entity) -> bool ! AbiError {
    let state = try ProjectileState.read(ctx, projectile)
    let ticks = state.glow_ticks else return false
    if ticks >= 120 { return false }
    let allowed = try ProjectileState.can_hit(ctx, projectile, target)
    if not allowed { return false }
    let edit = ArrowEdit { glow_ticks: some(120) }
    return try edit.apply(ctx, projectile)
}
```

`ProjectileState.can_hit` sjekker eier, kjøretøy, lag, tidligere kontakter og dragedeler. Kallet utløser ingen treff eller hendelser og gir ingen tillatelser. Rekkevidde, beskyttelse og skade vurderes separat. `projectile_hit_entity` legger fortsatt en forespørsel om treff i kø.

Bruk `ArrowEdit` på vanlige piler og spektralpiler. Angi minst ett felt. `pickup` tar 0 (aldri), 1 (tillatt) eller 2 (bare i kreativ modus). `critical` er en boolsk verdi, `pierce` går fra 0 til 127 og `base_damage` må være et endelig tall fra og med 0 til og med 2147483647. Bare spektralpiler godtar `glow_ticks`, med minst 0 ticks.

`apply` validerer hele endringen og bevarer bevegelse og kontakthistorikk. Den returnerer true ved endring og false ved like verdier. En senere feil i pluginen gjør ikke om endringen. Et ugyldig handle gir `bad_handle`, en entitet som er borte gir `stale_handle` og en ekstern entitet eller en i en annen verden gir `out_of_region`. Feil type eller ugyldig endring gir `bad_argument` og en kontakt på pause gir `conflict`.

## Spillere {#players}

| Funksjon | Gjør |
| --- | --- |
| `live_player` | Posisjon, rekkevidde, spillmodus, valgt plass, mat, nivåer og flagg, som en `LivePlayer`. |
| `live_player_stack`, `live_player_stacks`, `live_player_stack_set`, `live_player_give` | Inventaret, plass 0–40. |
| `live_player_cooldown`, `live_player_using` | Nedkjølingen for et item, og det å holde inne bruk. |
| `live_player_stack_cooldown` | Gruppen fra `use_cooldown` i stabelen, eller gjenstandens ID hvis gruppen mangler. |
| `live_player_grant`, `live_player_stat_add`, `live_player_stat_value` | Gir et kriterium i en advancement, legger til i en statistikk, leser en. |
| `live_player_revoke` | Tar tilbake et kriterium i en advancement, eller alle. [`calcite.advancements`](players.md#advancements) leser dem med tidspunkter. |
| `live_player_stat_edit` | Rett en statistikkverdi uten å endre poengene. |
| `live_may_build`, `live_may_build_as`, `live_may_use` | Om beskyttelsen rundt spawn, verdensgrensen og andre plugins' vern lar spilleren, eller noen som ikke er pålogget, endre en blokk, og om spillmodusen gjør det. |
| `live_guarded` | Om andre plugins' vern lar pluginen selv endre det som er på en posisjon. |

En spiller har to handles: sitt eget, som `live_player` tar, og det til entiteten, `LivePlayer.entity`, som entitetsfunksjonene tar. Før pluginen endrer en blokk for en spiller der vanilla ikke allerede ville ha sjekket, kaller du `live_may_build` og `live_may_use`. Serveren sjekker ingen av dem for `live_block_set`. Det en annen plugin verner mot plugins med `world_guards_set`, forblir likevel som det er: å endre en blokk, en entitet eller en beholder der gir `conflict`, eller false fra `live_block_set` og `live_block_break`, og `live_act` gjør ingenting. Pluginens egne entiteter og blokkentiteter der kan fortsatt endres, men ikke legges til.

En plugin som flytter noe, tar det i ett kall og gir det i et annet, og det kan være at bare det første blir nektet: En maskin ved kanten av et vernet område ville kopiert en kiste der med alt den inneholder, eller et item som ligger der, hver tick. Spør derfor `live_guarded` om hver posisjon før noe tas eller gis, og behandle det som er vernet, som om det ikke er der. Den gir 2 der pluginen ikke kan endre noe, 1 der bare andre posisjoner er vernet, og 0 når ingenting i verdenen er det, og da holder det å spørre én gang.

Av hendelsene til andre plugins er det `"entity_damage"` og `"entity_heal"` som utløses under et live-kall, og behandlerne deres kan endre eller avbryte det kallet gjør med en spiller eller en mob. Avbryter de et treff, gir `live_entity_hurt` false, og det blir ikke noe skyv, ingen `entity_hit` og ingen drops. Vernet kommer først: Et treff det nekter, spør ingen om. Pluginens egne behandlere for de to hendelsene kjører ikke under dens egne live-kall, og det gjør heller ikke behandlerne til en plugin som kallet bruker en tjeneste fra, eller som behandler en hendelse kallet har utløst. En entitet av en plugins type utløser dem aldri, og får `hurt`-callbacken sin som alltid. Det behandlerne endrer, gjelder etter live-kallet, bortsett fra det de gir spilleren som treffes. De kan ikke laste chunks eller opprette verdener da, og tiden deres regnes som live-kallets. `live_explode_with_source` og `live_explode_at` utløser `"explosion"` under et live-kall. Behandlerne til pluginen som gjør kallet, kjører ikke. Tiden de andre bruker, regnes med i live-kallet.

Klikk-kallene kommer før serveren har gjort noe med klikket. Svaret 1 betyr at det er ferdig: ingen blokk brukes, intet item plasseres, og live-instansene til andre plugins blir ikke spurt. Svar det bare for klikk som er dine.

### Spillerstatistikk {#player-statistics}

`StatisticKind.Mined` teller blokker. `Crafted`, `Used`, `Broken`, `PickedUp` og `Dropped` teller gjenstander. `Killed` og `KilledBy` teller enhetstyper. `from_entry` sjekker registeret også når en blokk og en gjenstand har samme navn.

```calx
import calcite.{AbiError, LiveCtx, Player, RegistryEntry}
import calcite.statistics.{StatisticKind}

pub fn award_uses(ctx: LiveCtx, player: Player, item: RegistryEntry) -> i32 ! AbiError {
    let uses = try StatisticKind.Used.from_entry(ctx, item)
    try uses.award(ctx, player, 2)
    return try uses.value(ctx, player)
}
```

`named` tar en kort ID eller en ID med navnerom. Innebygde tellere velges bare med navn, som i `StatisticKind.Custom.named("jump")`. Serveren sjekker navnet hver gang telleren leses eller økes. Et ukjent navn gir `not_found`. En kjent statistikk starter på null.

`award` legger til én som standard. Null eller et negativt tall gir `bad_argument`. Serveren begrenser telleren til `2147483647` og oppdaterer de tilhørende målene på poengtavlen som vanlig.

`set_count`, `increase` og `decrease` retter telleren og gir den nye verdien. Den valgfrie forventede verdien omfatter økninger som allerede er opptjent i dette tikket. Avvik gir `conflict`. Bruk et positivt tall for å legge til eller trekke fra. Et resultat utenfor 0 til 2147483647 gir `bad_argument`. Begge feilene lar telleren stå uendret.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.statistics.{StatisticKind}

pub fn undo_jump(ctx: LiveCtx, player: Player, displayed: i32) -> i32 ! AbiError {
    let jumps = StatisticKind.Custom.named("jump")
    return try jumps.decrease(ctx, player, expected: some(displayed))
}
```

`add_objective` lager et mål på poengtavlen for en innebygd statistikk. Bruk `none` for standardtittelen. Hvis målet finnes, forblir det uendret og kallet gir `false`. Tildeling og nullstilling påvirker poengene. Rettelser lar dem stå uendret. Det kan følge en annen statistikk. Et nytt mål blir stående etter at pluginen er borte, så ta med ID-en til pluginen i navnet.

## Beholdere og stabler {#containers-and-stacks}

En stabel er itemets runtime-ID som en `u32` i little-endian, antallet som en `i32` i little-endian, og så komponentene som navnløs NBT hvis den har noen. Null byte er en tom stabel. Runtime-ID-en til et item er de laveste 32 bitene i handlet `id_resolve(REGISTRY_ITEM, ...)` gir.

| Funksjon | Gjør |
| --- | --- |
| `live_container`, `live_container_read`, `live_container_set` | En kiste, ovn eller annen beholder på en posisjon: hvor mange plasser den har, hva som er i dem, og å sette en. |
| `live_container_side`, `live_container_may` | Plassene en side når, og om en stabel kan inn eller ut. |
| `live_storage_read`, `live_storage_move` | Ressurslageret til en annen plugin gjennom en side, slik `Storage<T>` i Fabrics Transfer API leser det: visninger av gjenstander, væsker eller energi, og å legge inn eller ta ut opptil en mengde, eller bare finne ut hvor mye som ville blitt flyttet. |
| `live_stack_encode`, `live_stack_decode`, `live_stack_json` | En stabel slik pakker skriver den, lest fra en pakke eller lest fra JSON-en til en oppskrift. |
| `live_item`, `live_item_info`, `live_burn_time` | Standardkomponentene til en gjenstand, blokken den plasserer og om den kan ligge i beholdergjenstander, og hvor lenge den brenner. |
| `live_fluid_info` | Hvordan en væske er i en verden, som `calcite.fluids.FluidInfo`: oversettelsesnøkkel, blokk, bøtte, flyt og fysikk. |
| `live_craft` | Hva et crafting-rutenett gir. |
| `live_craft_preview` | Send live-stablene rad for rad til `calcite.crafting.preview(ctx, world, width, height, grid)`. Du får `recipe`, `result`, rutenettet `matrix` etter én crafting og `overflow` for det som ikke fikk plass, hver med sin `slot`. Kallet flytter ingen items og utløser ingen spillerhendelser. Det er en crafting i rutenettet til en spiller eller i et arbeidsbord: en crafter spytter ut alt en oppskrift gir tilbake, og lager aldri en oppskrift som er merket `player_only`. |
| `live_station_preview` | I `calcite.stations` bruker du `cooking` med en `Cooker` fra `calcite.recipes`, `brewing` for en flaske og en ingrediens, `stonecutting` for alle valgene i menyrekkefølge eller `smithing` for en smimal, en grunngjenstand og en tilleggsvare. Send stablene som byte i Live-format. Bruk `[]` der smimalen eller tilleggsvaren mangler. Ved tilberedning, brygging og smiing får du `none` når ingen oppskrift passer. Sjekk også `result` for treffet. Bruker du samme rustningsdekor to ganger, passer oppskriften uten at du får en gjenstand. |
| `live_act`, `live_dispense` | Bruker en stabel slik en spiller ville gjort, uten en spiller, eller slik en dispenser ville gjort. |

For at hoppere, droppere og craftere skal nå pluginens egen blokk, har definisjonen `container: 1b`, og instansen svarer på tre kall: `container_read` med byten 1 og plassene siden når, `container_may` med om en stabel kan inn eller ut, og `container_set` tar imot den nye stabelen for plassen. Svar også på `container_fits`, med byten 1 og alle plassene en stabel kan legges i og som har rom for den: det er ett kall for alle plassene i stedet for en `container_may` for hver, og det eneste kallet en hopper over en full beholder gjør. En annen plugins live-instans når den også bare hvis definisjonen har `container_shared: 1b`; uten den nøkkelen gir kallene `not_found` og instansen blir ikke spurt, mens hoppere virker som før.

Instansene til andre plugins når også blokken med `live_container`-funksjonene. Kallene deres kommer som en hoppers, med 6 som side når de ikke spør gjennom noen. Mens instansen svarer, kan den ikke se i beholderne til en tredje plugin: det gir `not_found`, og det gjør også en av pluginens egne beholdere. `budget_exceeded` betyr at tiden i tikket for andre plugins er brukt opp og at eieren ikke ble spurt, så prøv igjen i et senere tikk. `service_failed` betyr at eieren ble spurt og feilet. En plugin med en `api_version` under 1.138 får `not_found` for begge. Eiere bør sjekke først og skrive sist: Etter `service_failed` fra `live_container_set` kan stabelen likevel være lagret. Bare lagre, ikke beholdere, kan få noe lagt inn etter at tiden i tikket er brukt opp. Å nå en annen plugins beholdere er fra plugin-API 1.64; en eldre server gir `not_found` der, så en kaller som støtter eldre servere, bør først sjekke at `ctx.abi_version()` er minst `0x10040` (1.64).

For at instansen til en annen plugin skal nå pluginens ressurslager, har blokkens definisjon `storage: 1b`, og instansen svarer på to kall, `storage_read` og `storage_move`, slik Fabrics Transfer API leser en `Storage<T>` og legger inn eller tar ut. Typen er en `StorageKind`: gjenstand, væske eller energi. En variant er tom når det ikke er noen ressurs, og alltid for energi. Ellers er den ressursens kjøretids-ID som `u32`, etterfulgt av et navnløst binært NBT-compound hvis den har komponenter. En visning er lengden på varianten som `u32`, varianten, og mengden og kapasiteten som `i64`. Alle tallene er i little-endian-format. Mengder er antall gjenstander, droplets av en væske (81000 i en bøtte) eller energienheter. `storage_read` svarer ingenting når blokken ikke har et lager av den typen på den siden, ellers byten 1 og hver visning siden når, med lengden foran som `u32`. `storage_move` får typen, det meste som skal flyttes, `take`, `simulate` og varianten, og svarer mengden som ble flyttet, eller ville blitt flyttet, som `i64`. Med `simulate` endres ingenting. En blokk uten `storage` gir `not_found` og blir ikke spurt. Sammenlign komponenter som NBT, ikke byte for byte, fordi nøklene kan komme i hvilken som helst rekkefølge. Uten komponenter er det ikke noe compound, og et tomt compound er ugyldig.

Instansene til andre plugins når lageret med `live_storage_read` og `live_storage_move`, med 6 som side når de ikke oppgir noen, og en `StorageKind`. En ekte flytting (`simulate` usann) på en beskyttet blokk gir `conflict` før eieren blir spurt. Lesing og simulering gjør ikke det. Mens instansen svarer, kan den ikke se i lageret til en tredje plugin: Det gir `not_found`, og det gjør også et av pluginens egne lagre. `budget_exceeded` betyr at tiden i tikket for andre plugins er brukt opp og at eieren ikke ble spurt, så prøv igjen i et senere tikk. `service_failed` betyr at eieren ble spurt og feilet. Eiere bør sjekke først og skrive sist: Etter `service_failed` fra en ekte flytting med `live_storage_move` kan ressursen likevel være flyttet, og ingen transaksjon angrer det. Å nå lageret til en annen plugin er mulig fra plugin-API 1.69. En kaller som støtter eldre servere, bør først sjekke at `abi_version()` er minst `0x10045` (1.69).

En plugin som bruker lageret til en annen plugin, kan bruke `calcite.transfer` i stedet for bytene. `ItemStorage`, `FluidStorage` og `EnergyStorage` angir en blokk og en side, og `views`, `insert` og `extract` bruker typede verdier. Sammenlign varianter med `same`, siden komponentene kommer i vilkårlig rekkefølge. For å flytte noe fra ett lager til et annet prøver `move_to` begge endene først og legger tilbake det den andre ikke tar imot:

```calx
import calcite.{AbiError, LiveCtx}
import calcite.transfer.{FluidStorage, FluidVariant}

fn pour(ctx: LiveCtx, tank: FluidStorage, into: FluidStorage, fluid: FluidVariant, most: i64) -> i64 ! AbiError {
    let moved = try tank.move_to(ctx, into, fluid, most)
    return moved.amount
}
```

`amount` er det som kom fram. `unconfirmed` er det ingen av endene svarer for: Feiler pluginen til målet, kan den ha lagret ressursen, så den legges ikke tilbake, for da kunne den blitt doblet. Ressursen går tapt når uttaket brukte opp nesten all tiden hengvakten gir, for da kan ingen av endene spørres igjen. Det er mest sannsynlig i `start` eller med en lav `crash-hang-seconds`. Den gir `conflict` når en annen plugin beskytter en av endene, før noe flyttes. Simulering alene sjekker ikke beskyttelsen, så spør `guarded` når du bruker `extract` og `insert` selv. `calcite.energy` gjør det samme for energi i samme form som Team Reborn Energy.

`slot(n)` begrenser et lager til én av plassene eller tankene, telt fra 0 slik `views` lister dem: `tank.slot(1).move_to(...)`. Uten `calcite.transfer` er det `live_storage_slot_move`. Eieren svarer da også på `storage_slot_move`, eller med byten 0 når lageret ikke har plasser som kan nås. Da blir resultatet `unsupported`, og det blir det også ved simulering når eieren ikke svarer i det hele tatt. Det målet likevel ikke tar imot, går tilbake til samme plass, så hvis ingenting kan legges inn der, blir det stående i `unconfirmed`.

Gjenstander kan også inneholde noe, for eksempel en tank eller et batteri. Da har definisjonen `storage: 1b`, og instansen svarer på `item_storage_read` og `item_storage_move`. En annen plugin bruker `HeldItems`, `HeldFluids` eller `HeldEnergy` fra `calcite.transfer` med en stabel på én: `fill_from(ctx, tank, ...)` fyller den fra lageret til en blokk, og `empty_into(ctx, tank, ...)` tømmer den dit. Når de er ferdige, er blokken allerede endret, men gjenstanden bare i `stack`. Bruk dem derfor bare med en gjenstand pluginen kan endre, og legg `stack` tilbake på plassen sin med en gang. Ellers finnes det som ble flyttet, to ganger, eller det går tapt. `stack` kan da være en annen gjenstand eller tom, så ha en plass til det som kommer tilbake. Gjenstandene i en større stabel behandles én for én. Dette finnes fra plugin-API 1.172.

## Menyer {#menus}

`live_menu_open(player, menu, title)` åpner en meny og gir vindusnummeret. `menu` er en hvilken som helst menytype: de i vanilla, som `generic_9x1` fra `REGISTRY_MENU`, virker for alle klienter. En egen type fra pluginen krever en klient med moden, og er `unsupported` for andre. Med en tom tittel sender serveren ingenting, for en plugin som åpner skjermen med en egen payload.

Serveren viser det den får beskjed om, og har ingen plasser selv:

| Funksjon | Gjør |
| --- | --- |
| `live_menu_slots` | Sier hva som er i hver plass, også spillerens egne 36, og på pekeren. Klienten får det som er forskjellig. |
| `live_menu_slot` | Sender én plass. |
| `live_menu_number` | Sender ett av menyens tall, som det for en fremdriftslinje. |
| `live_menu_close` | Lukker den, uten `menu_close`. |

Hvert klikk kommer som `menu_click` med en `LiveMenuCall`: plassen, knappen og typen klikk, en `LIVE_MENU_INPUT_*`. Pluginen flytter stablene, legger spillerens i inventaret med `live_player_stack_set` og sender `live_menu_slots` igjen. Serveren har kontrollert at menyen er den spilleren har åpen, og at spilleren er i live og ikke er tilskuer. Sjekk resten: at plassen finnes, at knappen passer, at spilleren fortsatt er i nærheten, og at blokken fortsatt er der. Send `live_menu_slots` etter et klikk du avviser også, siden klienten har flyttet stabelen på sin side.

## Klienter med moden {#clients-with-the-mod}

En klient sier hvilke kanaler den kjenner. Det den sender på en kanal i pluginens navnerom, som `crystals:grow` for pluginen `crystals`, kommer som `LIVE_CALL_PAYLOAD` uten at kanalen er registrert: handlet til spilleren, kanalen med lengden foran, og så dataene. Bytene kommer fra klienten, så kontroller hver lengde og hvert tall i dem, og at spilleren har lov til det de ber om.

For å sende en registrerer du kanalen ved innlasting med `channel_register`, og så:

```calx
/// Sends a payload to a player's client.
fn send(c: LiveCtx, player: Player, channel: String, data: List<u8>) ! AbiError {
    let now = try c.live_player(player)
    try c.custom_payload_send(Connection { raw: now.connection }, channel, data)
}
```

Begge deler krever `modded_clients`. Den sendes når kallet er ferdig. Fjerner kallet en entitet etter at du har sendt den, går den ut før entiteten fjernes, så klienten fortsatt har entiteten. For alle som ser en blokk eller en entitet, bruker du `live_chunk_watchers` og `live_watchers`. [Råpakker og moddede klienter](raw-packets.md) har register-ID-ene en klient med moden trenger, og det vanilla-klienter ser i stedet.

## Verdenen rundt {#the-world-around}

| Funksjon | Gjør |
| --- | --- |
| `live_worlds`, `live_world` | De åpne verdenene, og tiden, været, høyden, vanskelighetsgraden og flaggene til en. |
| `live_light`, `live_biome` | Lys og biom på en posisjon. |
| `live_environment`, `live_environment_at` | `calcite.environment.dimension(ctx, world)`, `calcite.environment.at(ctx, world, pos)`. Les reglene i dimensjonen alene eller med biomet ved en blokk. Bruk hodeenden av sengen. Søvn og valg av startsted kan ha ulike vilkår. Oppslaget trekker ingen tilfeldige tall og laster ingen chunks. |
| `live_sound`, `live_particles`, `live_level_event`, `live_destroy_progress` | Lyder, partikler, nivåhendelser og sprekker, for spillerne i nærheten. |
| `live_game_event`, `live_explode` | Sier fra til sculk-sensorer, setter av en eksplosjon. |
| `live_minecart_explode` | Sprenger en TNT-gruvevogn. Skaden tilskrives `igniter`, eller med `none` den som tente lunten. `speed` er i blokker per tikk, og `-1.0` bruker vognens egen vannrette fart. Når `tnt_explodes` er slått av, gir kallet false og fjerner bare vogner med tent lunte. Skadebehandlere kan kjøre, men kallet utløser ingen nestet `explosion`-hendelse. |
| `live_explode_with_source` | Krever en entitet som kilde. Chunken i sentrum må være lastet inn. Med `LIVE_EXPLODE_FLAG_INCLUDE_SOURCE` i `flags` kan eksplosjonen også skade og skyve bort kilden. I begge tilfeller kan andre plugins endre styrken, skåne blokker eller avbryte eksplosjonen i `explosion`. `entities` i hendelsen har med kilden hvis eksplosjonen kan treffe den, men ingen andre spillere. Kallet gir false hvis det ikke ble noen eksplosjon, som oftest fordi den ble avbrutt. `live_explode` skåner kilden og utløser ikke `explosion` under kallet. |
| `live_explode_at` | Utløser en eksplosjon uten en entitet som kilde. Chunken i sentrum må være lastet inn. I `explosion` er `source` en tom streng, og `actor` mangler. Andre plugins kan endre styrken, skåne blokker eller avbryte eksplosjonen. Gir `false` ved avbrudd og `true` hvis det smalt, selv om eksplosjonen ikke traff noe. |
| `live_loot` | Trekker fra en loot table. |
| `live_portal_exit` | Hvor en nether-portal fører. |
| `live_scores`, `live_score_set`, `live_objective_add` | Mål på resultattavlen. |
| `live_score_triggerable`, `live_score_set_triggerable` | Sjekk eller tillat én bruk av `/trigger`. Opplåsing oppretter en manglende poengsum med verdien 0. En eksisterende poengsum beholder verdien, visningsnavnet og tallformatet. Når kommandoen lykkes, låses poengsummen igjen. |
| `live_team`, `live_team_of`, `live_team_entry` | Finn laget ut fra navnet eller en oppføring, eller hent oppføringen til en entitet. |
| `live_team_members`, `live_team_edit`, `live_team_move` | List opp medlemmer, endre innstillinger eller flytt flere oppføringer sammen. |
| `live_objective`, `live_objective_edit` | Les eller endre ett mål på hovedresultattavlen. |
| `live_score`, `live_score_edit`, `live_score_reset` | Les, endre eller fjern poengsummen for én oppføring. |
| `live_text_resolve` | Fyller inn poeng, selektorer og NBT i en tekst. |
| `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data` | Stedet og målestokken til et kart, og pluginens merker på det. |

I et live-kall tar `calcite.explosions.explode(ctx, at, power, blocks)` en `Location`, en styrke fra 0 til 128 som `f32` og en `LIVE_EXPLOSION_*`-modus som `u32`. Den gir svar på om det smalt. De andre argumentene har standardverdiene `fire = false, source = none, include_source = false, damage = ""`. Send `some(entity)` som `source` for å bruke `live_explode_with_source`. Hvis `include_source` er `true` og du utelater kilden, får du `bad_argument`.

For antent TNT, en pil, et kastet prosjektil eller en ildkule kan du sende `require_owner: true` som siste argument til `explode`. Den nåværende eieren må være en spiller, en mob eller et rustningsstativ som fortsatt er i live og lastet inn i samme verden. Skaden tilskrives eieren, og den direkte kilden er uendret. Feil entitetstype eller verden gir `bad_argument`. Mangler eieren, får du `not_found`. I begge tilfeller avvises eksplosjonen uten at en annen eier velges. `include_source` avgjør uavhengig av dette om eksplosjonen kan treffe kilden.

I en regionbehandler for `explosion` sender du en `List<BlockPos>` til `calcite.explosions.spare_blocks(ctx, mut event, spared)`. Funksjonen fjerner treff fra den gjeldende listen i `blocks` og gir antallet som ble fjernet, som `usize`. Endrer du `power`, beregnes det på nytt hvilke blokker som treffes, og endringer i listen går tapt. En annen plugin kan gjøre det før eller etter behandleren din, så antallet garanterer ikke at blokkene blir stående. Bruk [`world_guards_set`](api/world.md#world_guards_set) for et sted som må forbli helt.

Fra og med API 1.97 kan en vibrasjon fra `live_particles` følge en enhet i bevegelse. Bruk `{type:'minecraft:entity',source_entity:[I;1,2,3,4]}` med enhetens UUID i `destination` og et positivt heltall i `arrival_in_ticks`. Den går til føttene. Sett `y_offset` i `destination` for å angi en høyde over dem, for eksempel 1.62 for øynene til en stående spiller. Målet må være i denne verdenen. Også med `far` eller `only` kan bare spillere som sporer enheten og målspilleren selv se partikkelen.

`live_portal_exit` må kanskje laste chunker, og det kan ikke skje under et kall. Første gang gir den `conflict`, og det samme kallet gir svaret fra slutten av den ticken og i 100 tick. Husk derfor ønsket, og spør igjen neste tick.

### Lag på resultattavlen {#scoreboard-teams}

Live-kallene gjelder eksisterende lag. Du kan lese endringene med en gang. Vanlige kall for å opprette, fjerne eller formatere et lag eller tildele en spiller et lag blir fortsatt lagt i kø.

`LiveTeam.named` søker etter det nøyaktige navnet. `LiveTeam.of` gir `none` for en oppføring uten lag. Da gir det direkte kallet `live_team_of` null byte. Nøkkelen `key` består av navnet og et positivt serienummer. Hent en ny nøkkel hvis serveren starter på nytt eller laget opprettes på nytt.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.teams.{LiveTeam, TeamEdit, move_members}

pub fn move_to_team(ctx: LiveCtx, holder: String, name: String) -> i32 ! AbiError {
    let target = try LiveTeam.named(ctx, name)
    let current = try LiveTeam.of(ctx, holder)
    let source = if let team = current { some(team.key.copy()) } else { none }
    return try move_members(ctx, [holder.copy()], source, some(target.key.copy()))
}

pub fn disable_friendly_fire(ctx: LiveCtx, name: String) -> bool ! AbiError {
    let team = try LiveTeam.named(ctx, name)
    return try team.key.edit(ctx, TeamEdit { friendly_fire: some(false) })
}
```

`key.members(ctx)` leser hele medlemslisten. `key.edit` lar utelatte innstillinger stå og gir bare true når noe endres.

`move_members` sjekker alle oppføringene før noen flyttes. Oppgi 1 til 256 forskjellige oppføringer. Bruk `none` som kilde for oppføringer uten lag eller som mål for å forlate laget. Endret lagtilhørighet eller serienummer gir `conflict`.

`LiveTeam.names(ctx)` lister alle lag med API 1.171. `LiveTeam.all(ctx)` leser lag med navn som ikke er tomme og er innenfor grensen på 128 byte i UTF-8 for `live_team`. `key.add(ctx, holders)` setter så mange oppføringer du vil på laget og tar dem av lagene de var på. Er en av dem på et lag med lengre navn, flyttes ingen, og du får `budget_exceeded`. `key.take_off(ctx, holders)` fjerner dem som er på laget og lar resten være. Begge returnerer hvor mange oppføringer som ble flyttet. De flytter opptil 256 om gangen, så ved en feil kan noen alt være flyttet. `key.all_members(ctx)` leser et lag av en hvilken som helst størrelse, også over grensene til `members`.

Lagnavn kan ha opptil 128 byte i UTF-8 og hver oppføring opptil 1 024. Et øyeblikksbilde eller en endring kan bruke 256 KiB. Medlemslisten kan ha opptil 4 096 oppføringer. Hver liste kan bruke 1 MiB. Overskrides en grense, gir kallet `budget_exceeded`. Større lag kan fortsatt endres og få flere medlemmer så lenge navnet, innstillingene og medlemmene tar opptil 1 MiB til sammen.

### Blokkeffekter {#block-effects}

En `BlockCue` bruker `live_level_event` til å vise en effekt uten å endre verden. Du kan velge en annen `BlockData` enn den blokken på `pos` har.

```calx
import calcite.{AbiError, BlockPos, LiveCtx, Player, World}
import calcite.block_cues.{BlockCue}
import calcite.block_data.{BlockData}

pub fn preview_log(ctx: LiveCtx, world: World, pos: BlockPos, player: Player) ! AbiError {
    let state = try BlockData.parse(ctx, "minecraft:oak_log[axis=x]")
    try BlockCue.broken(state, silent: true).send(ctx, world, pos, some(player))
}
```

Alle spillere i samme verden som er mindre enn 64 blokker unna, unntatt `player`, ser partiklene fra en knust blokk. Utelat `silent` for å spille av lyden også. Utelat `some(player)` for å ta med alle i nærheten. Send `BlockCue.brush_complete(state)` og `BlockCue.bone_meal()` på samme måte. Begge har også lyd. Partiklene fra beinmel avhenger av blokken klienten har på `pos`: den må være vann eller en blokk beinmel virker på. Pakken kan angi verdier fra -2048 til 2047 for `pos.y`.

### Mål og poengsummer {#objectives-and-scores}

Bruk `calcite.live_scores` fra `LiveCtx` i en native plugin med rettigheten `live` for å arbeide med hovedresultattavlen som lagres på serveren. `LiveObjective.named` gir et øyeblikksbilde, og med `key` i det leser og endrer du målet og poengsummene. `score` leser bare én oppføring og gir `none` hvis poengsummen mangler. Les på nytt for å se endringer. Det positive serienummeret `serial` gjelder bare til serveren startes på nytt. Mangler målet, får du `not_found`. Er det erstattet av et annet med samme navn, får du `conflict`.

Eksemplet skjuler tallet for det skrivbare målet `points`. `edit_score` sammenligner verdien først, og `create_score` krever at poengsummen mangler. Hvis tallet allerede er skjult, returnerer eksemplet false.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{LiveObjective, ScoreEdit}
import calcite.scoreboards.{ScoreFormat}

pub fn blank_score(ctx: LiveCtx, holder: String) -> bool ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    let blank = ScoreEdit { format: some(ScoreFormat.Blank) }
    if let current = try points.score(ctx, holder) {
        return try points.edit_score(ctx, holder, current.value, blank)
    }
    return try points.create_score(ctx, holder, 0, blank)
}
```

`edit` tar en `ObjectiveEdit`. `edit_score` og `create_score` tar en `ScoreEdit`. Alle sjekker hele endringen på forhånd og returnerer true bare hvis noe ble endret. Endringer gjelder straks og blir stående selv om det oppstår en feil senere i samme tilbakekall. Utelatte felter beholder verdiene sine. Hver endring av et mål eller en poengsum som følges, sender høyst én oppdatering. `reset` fjerner én poengsum og returnerer false hvis den mangler. Bare verdien sammenlignes med `expected`. En annen verdi eller et forsøk på å skrive en skrivebeskyttet verdi gir `conflict`. En skrivebeskyttet poengsum kan fjernes, slik `/scoreboard players reset` gjør. En ny poengsum har ingen etikett hvis du ikke gir den en. På et mål med `auto_update` blir etiketten til visningsnavnet når en kommando, utløser eller et kriterium endrer poengsummen. Du kan fremdeles endre etikett og tallformat for en eksisterende poengsum. Nye poengsummer starter låst. Visningsendringer lar låsen for `/trigger` være i fred.

De direkte kallene bruker navnløse NBT-sammensetninger. En manglende poengsum gir null byte. `serial`, `value` og `expected` har typen `Int`. `criterion` er en streng. `slots` lister navnene på visningsplassene i ID-rekkefølge. `hearts`, `auto_update`, `read_only` og `locked` er `Byte`-flagg med verdien 0 eller 1. `title` og `label` er tekstkomponenter i lagringsformatet. Feltet `type` i `format` kan være `minecraft:blank`, `minecraft:fixed` med en komponent i `value` eller `minecraft:styled` med stilfelter. Senere versjoner kan legge til felter, plasser og formater. SDK-en gir deg et format den ikke kjenner, i `other_format`.

Sett `clear_label` eller `clear_format` til `Byte` 1 og utelat det tilsvarende feltet. Tomme endringer, ukjente eller gjentatte nøkler, motstridende felter og feil typer gir `bad_argument`. Navn på mål og oppføringer må ha innhold. Hvert navn kan ha opptil 32 767 UTF-16-enheter og 65 535 byte i modifisert UTF-8. Et NBT-svar eller en endring på over 256 KiB eller med mer enn 64 nivåer gir `budget_exceeded`.

API 1.171 kan liste resultattavlen, endre hva visningsplassene viser og fjerne et mål. Dette viser poengene bare i spillerlisten, tømmer sidefeltet og fjerner målene fra forrige runde:

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{DisplaySlot, LiveObjective, clear_slot}

pub fn end_round(ctx: LiveCtx) ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    _ = try points.show_only(ctx, some(DisplaySlot.PlayerList))
    _ = try clear_slot(ctx, DisplaySlot.Sidebar)
    for o in try LiveObjective.all(ctx, some(String("dummy"))) {
        if o.key.name.starts_with("round.") { try o.key.remove(ctx) }
    }
}
```

`LiveObjective.names` og `LiveObjective.all` dekker alle mål, eller bare dem med ett kriterium, for eksempel det `Statistic.criterion()` gir. `shown_in` finner målet på en plass. `show` setter et mål på en plass i stedet for det som var der, og `show_only` tar det også bort fra de andre. `DisplaySlot.TeamSidebar(color)` er sidefeltet for spillere på et lag med den fargen. Disse kallene returnerer false hvis ingenting ble endret. `remove` fjerner også målets poengsummer. Spillet tillater et mål med tomt navn, men ingen andre kall kan lese det, så bare `names` tar det med.

`score_entries` lister alle oppføringer, `scores_of` leser alle poengsummene til én og `reset_scores` fjerner oppføringen med alle sammen. En oppføring blir stående etter at det siste målet dens er fjernet, til den nullstilles. De direkte kallene er `live_scoreboard_names` og `live_team_page`, med opptil 4 096 navn per side, `live_display_slot`, `live_objective_remove` og `live_entry_reset`.

### Merker på kart {#marks-on-maps}

`live_map_mark` setter et merke på et kart, etter kartets ID, `minecraft:map_id` på stabelen, og en nøkkel fra pluginen. Den samme nøkkelen igjen endrer det merket. Det ser ut som en `minecraft:map_decoration_type`, fra vanilla eller en pluginen har [registrert](registries.md#what-can-be-registered). Det vises innenfor 63 piksler fra midten av kartet, og funksjonen sier om det gjør det. Bytene i `data` er pluginens egne, for eksempel hvor blokken merket står for, er. En klient med pluginens mod får først tilsendt et merke av en type pluginen har registrert, når pluginen har kalt `registry_remap` for `REGISTRY_MAP_DECORATION_TYPE`.

Merker lagres med kartet. Mens pluginen ikke er lastet, beholdes de uten å vises. Merkene til en annen plugin kan ha de samme nøklene, og ingen av pluginene ser eller endrer den andres. En låst kopi av kartet har også merkene.

Vanilla tar et banner av et kart når kartet tegnes på nytt der og banneret er borte. `map_mark_check` er det samme for et merke: det kommer med kartets ID, nøkkelen og `data` når kolonnen med blokker merket ble satt ved, er tegnet. Se på blokken i verdenen, og kall `live_map_unmark` eller `live_map_mark` hvis den ikke er som den var. Inndataene:

| Byte | |
| --- | --- |
| 0–7 | Handlet til verdenen, en `u64` |
| 8–11 | Kartets ID, en `i32` |
| 12–15 | Hvor mange byte nøkkelen har, en `u32` |
| Fra 16 | Nøkkelen, så `data` |

For at et klikk med et kart skal sette eller fjerne et merke, som med et banner, svarer du på `use_block` for `minecraft:filled_map`: `live_map_unmark` når `live_map_mark_data` gir det samme som merket ville hatt, og ellers `live_map_mark`, med mindre `live_map` sier at mer enn 256 er `counted`.

## Datapacks {#data-packs}

`data/`-mappen til en plugin er en [datapack](registries.md#in-a-data-pack) med oppskriftene, taggene, loot tables og advancements den har. `pack.mcmeta` ved siden av den med `below_world` lar verdenens egne datapacks endre dem.

| Funksjon | Gir |
| --- | --- |
| `live_resources` | Filene i en mappe i alle datapacks, som `recipe` eller `recipe/crafting`: ID-en til hver, som `create:recipe/crafting/shaft.json`. |
| `live_resource` | Én fil, fra den øverste datapacken som har den. |
| `live_tag` | Det som er i en tagg, som runtime-ID-er. |
| `live_data_fix` | Oppdaterer en struktur, en tekst, en blokktilstand eller en stabel fra en eldre versjon av spillet til denne. |

Les det du trenger ved `start` og på nytt ved `reload`, ikke hver tick. De to første kan lese pluginens egne filer som vanilla ikke bruker, som oppskriftene til egne maskiner. Et navn ingenting har, gir `not_found`, og det er lett å logge det og aldri se etter, så ha en test som slår opp hver tagg, lyd og advancement koden nevner.

I `calcite.pack_entries` lister `pack_files(ctx, "recipe")` hver valgte fil én gang i rekkefølge etter fil-ID, også filer i undermapper. Send en fullstendig ID som `probe:recipe/turning/cog.json` til `ctx.live_resource` for å lese filen fra pakken med høyest prioritet som inneholder den.

`pack_keys(ctx, "recipe")` lister gyldige nøkler for JSON-oppføringer i samme rekkefølge uten å lese innholdet. Eksemplet gir `probe:turning/cog`. Med `pack_keys(ctx, "recipe/turning")` blir nøkkelen `probe:cog`. Bruk den i `pack_value(ctx, "recipe/turning", "probe:cog")`. Bare den siste endelsen `.json` fjernes. En tom mappe gir en tom liste.

### Dyrevarianter {#animal-variants}

Bruk `calcite.variants` for katter, høns, kyr, frosker, griser, ulver og zombienautiluser. Frosker og zombienautiluser har bare utseendevarianter. Ulver bruker `Assets.Wolf` med teksturer for ville, tamme og sinte ulver. Lagre den første JSON-verdien under `Animal.Pig.skin_path("farm:reed")` og den andre under `Animal.Pig.sound_path("farm:reed")`. Legg teksturen i ressurspakken.

```calx
import calcite.{AbiError}
import calcite.sounds.{SoundEvent}
import calcite.variants.{Animal, Assets, Cue, Model, SkinVariant, SoundVariant}
import std.json.{Json}

pub fn pig_files() -> (Json, Json) ! AbiError {
    let skin = SkinVariant {
        animal: Animal.Pig,
        assets: Assets.Skin("farm:entity/reed"),
        model: Model.Cold,
    }
    let voice = SoundVariant {
        animal: Animal.Pig,
        adult: [(Cue.Ambient, SoundEvent.Named("minecraft:entity.pig.ambient"))],
    }
    return (try skin.json(), try voice.json())
}
```

Legg til `SpawnRule` i `spawn_conditions` for naturlig spawning. En regel uten vilkår gjelder overalt. Når du lager JSON, brukes verdiene for voksne hvis et påkrevd sett for unger utelates. Et uttrykkelig tomt lydsett for unger forblir tomt. Kyr deler ett lydsett. `SkinVariant.read` og `SoundVariant.read` leser JSON. Metodene `live` leser filen fra den valgte pakken med høyest prioritet som inneholder den. Begge settene må være med ved lesing når formatet krever det.

## Det vanlige API-et {#the-ordinary-api}

I et live-kall virker også funksjonene i region-scopet og det globale scopet som ikke går etter en region: `log`, `id_resolve`, `player_send`, `data_read` og `data_write`, `task_schedule`, `message_send`, `async_file`, `custom_payload_send` og så videre. De virker for alle spillere, uansett hvor de er, og trenger de samme rettighetene som ellers. Det de endrer, skjer når kallet er ferdig, og ikke i det hele tatt hvis det feiler.

Disse vanlige funksjonene er utilgjengelige i et live-kall.

| I stedet for | Som gir | Alternativ |
| --- | --- | --- |
| `block_get`, `block_set`, `blocks_read`, `blocks_write` | `out_of_region` | `live_block_get`, `live_block_set`, `live_blocks_read` |
| `block_conditions` | `out_of_region` | Kall funksjonen fra et region- eller serverkall. |
| `entity_spawn` og andre kall på entitetene i en region | `wrong_phase` eller `unsupported` | `live_entity_spawn` og de andre |
| `entity_by_uuid` | `wrong_scope` | `live_entity_by_uuid` |
| `player_teleport_request` | `wrong_phase` | `live_entity_place` |

En kommando som `command_run_console` kjører, kommer også etter kallet, så virkningen kan ikke leses i samme kall.

Det som registreres ved innlasting, som `registry_register`, `command_register` og `event_subscribe`, har ingen metode på `LiveCtx`.

En plugin kan ha [`whole_world`](calling-the-host.md#the-whole-world) i tillegg. Hendelsene, kommandoene og oppgavene når da hele verdenen med de vanlige funksjonene, og har minnet til instansen. Live-kallene er som før, og `chunk_load` og `player_has_played` gir `wrong_scope` i dem. Når `chunk_load` fra en annen plugin gjør at chunker lastes inn eller ut, får instansen vite det når kallet til den pluginen er ferdig.

## Senere {#later}

- **For en blokk**: `live_tick_schedule`, som kaller callbacken `tick`.
- **For alt i instansen**: et antall tick i structen, telt ned i `level_tick` eller `tick_end`. Det er den vanlige måten.
- **Med `task_schedule`**: kallet til oppgaven har minnet til instansen, men ikke live-scopet, så det kan bare legge igjen en beskjed. Det samme gjelder hendelser, meldinger og resultatene av `async_file` og `async_http`.

```calx
struct Notes {
    /// Results that came in and wait for the end of the tick.
    arrived: List<List<u8>> = List<List<u8>>()
}

impl Notes {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) ! AbiError {
        if kind == CALL_KIND_ASYNC {
            // No `live_*` function works here.
            self.arrived.push(try c.async_result(AsyncOp { raw: u64_le(input, 0) }))
        } else if kind == CALL_KIND_LIVE and u32.wrap(target) == LIVE_CALL_TICK_END {
            for one in self.arrived.copy() { try use_result(c, one) }
            self.arrived.clear()
        }
    }
}
```

`part_call` må sende `CALL_KIND_ASYNC` videre for dette, og en plugin som også bruker `@io` eller `kit.file`, må da skille sine egne operasjoner fra dem.

## Grenser {#limits}

| Grense | |
| --- | --- |
| Tid | 5 sekunder for hvert kall, eller en femtedel av `crash-hang-seconds` eller `max-tick-time` hvis det er mindre, uavhengig av pluginens tick-budsjett. `start` har dobbelt så lenge. Hvis `tick-budget-ms` i `plugins/capabilities.toml` er høyere, gjelder den i stedet. Det stopper bare et kall som henger. En tick har 50 ms til alt, så sikt på noen få. Dette gjelder alle kall som har minnet til instansen, også hendelser og oppgaver, men ikke tjenestene og håndtererne av hendelser fra andre plugins, som har [tick-budsjettet](capabilities-and-budgets.md#budgets) for hvert kall. `hold_tick` endrer ikke på det, og live-kall teller ikke med for plugins som har det. |
| Minne | `plugin-heap-mb`, 256 MiB som standard, eller pluginens egen `heap-mb` i `plugins/capabilities.toml`, opptil 1024. Det rommer alt instansen beholder så lenge den kjører. |
| Logg | 128 linjer eller 64 KiB i ett kall. |
| `live_blocks_read` | 4 096 blokker. |
| `live_clip`, `live_clip_hits` | 4 096 blokker langs hver akse. |
| `live_collide`, `live_entity_move`, `live_entity_box` | 33 554 432 blokker som boksen og veien dens går over, og en vei på 1 000 langs hver akse. |
| `live_tick_schedule` | 72 000 tick. |
| Posisjoner | 30 000 000 blokker fra midten langs x og z, og 20 000 000 langs y. |
| NBT | 496 nivåer dypt. |

Det som går over en av de siste seks, gir `bad_argument`.

Bygg med `calx build --plugin --release`. Create-pluginen kjører omtrent fem ganger så raskt slik som i et debug-bygg.

## Tråder {#threads}

Alt instansen får, kjører på servertråden, ett kall om gangen, og resten av serveren venter. Den trenger ingen låser. Utenfor den tråden er:

- trinnene i verdensgenereringen, som kjører på arbeidertråder uten minnet til instansen,
- rammer for råpakker, som har sitt eget,
- arbeid med filer, HTTP, SQL og sockets, der resultatene kommer tilbake som kall.

Et live-kall til en annen plugin kan heller ikke komme imellom. To plugins med live-instanser går etter tur, i innlastingsrekkefølge.

## Fallgruver {#pitfalls}

De fleste av disse dukket opp da Create-moden ble gjort om til en plugin.

- **En callback som aldri kommer.** Navnet står ikke i `callbacks` i definisjonen. Ingenting sier fra om det.
- **Redstone eller bokser borte etter en omstart.** `live_signal_set` og `live_block_boxes` varer til blokken eller chunken forsvinner. Sett dem på nytt ved `chunk_load`.
- **Alt dobbelt etter en feil.** `start` tømte ikke det som var der. Se [feil](#faults).
- **En liste som endres under en løkke.** Å sette en blokk kan gi callbacks som legger til og fjerner blokkentiteter. Gå gjennom en kopi, og sjekk at hver av dem fortsatt er der.
- **Å handle på den første `live_event` før du tar den neste.** Det du gjør da, setter i gang mer, og rekkefølgen går tapt. Ta alle, og handle så.
- **En maskin delt i to av en chunk som ikke er lastet.** Den andre enden leses som `not_found`. La den være som den er, og rett den opp ved `chunk_load` for den chunken.
- **Data som sendes for ofte.** En klient får dataene til en blokkentitet sammen med chunken, og `chunk_watch` kommer rett før det. Skriv det som går av seg selv, som en vinkel, der, og bruk `send` bare for endringer en klient ikke kan regne ut.
- **Det klienter kan få pluginen til å huske.** En payload kan oppgi en hvilken som helst posisjon, spiller eller et hvilket som helst tall. Begrens hvor mye som beholdes for hver spiller, og kast det ved `player_leave`.
- **Et gammelt handle.** En entitet i en annen verden har et annet handle. Ta vare på UUID-er for det som skal vare, og slå dem opp med `live_entity_by_uuid`.
- **Et svar på `craft` som avhenger av mer enn rutenettet.** Serveren beholder hvert svar.
- **Oppskrifter med en `craft`-behandler.** Begge kallene bruker svar som serveren har lagret. `live_craft` hopper over ubesvarte oppskrifter. `live_craft_preview` stopper ved den første og gir `pending`. Vanlig crafting gir svaret, så det kan fortsette å være `pending` til noen prøver det rutenettet. Et live-kall kan ikke starte et annet. Av samme grunn kommer ikke `entity_save` under et kall: `live_entity_read` gir det som sist ble tatt vare på.
- **Et debug-bygg i bruk.** Se [grenser](#limits).

## Testing {#testing}

En live-instans trenger en server med verdener, så [en test av bare hosten](testing.md#test-the-host-alone) er ikke nok. Start en testserver på en egen verdensmappe, aldri på en du bryr deg om, og kontroller med kommandoer: `/setblock`, `/data get block`, `/execute if block`, `/tick step` og `/forceload`. Det `data get block` viser, er det som lagres, så det tester også `block_entity_read`.

Tester det er verdt å ha for hver blokkentitet:

1. Plasser den, bruk den, og sammenlign `/data get block` med det du forventer.
2. Last ut chunken og last den inn igjen. `/forceload remove` laster bare ut en chunk hvis det ikke er noen tvunget chunk innenfor tre, og ingen er i nærheten.
3. Stopp serveren, start den, og se igjen.
4. `/setblock` med NBT, `/setblock` med `strict`, og `/clone`.
5. En panikk med vilje, og at alt fortsetter etterpå.

I kildekoden til Calcite tester `src/test/plugin_live*.calx` live-funksjonene med en liten plugin og en server i én prosess, og `src/test/support/live_probe.calx` setter det opp. `src/test/plugin_live_showcase.calx` kjører eksempelet.

Se referansen for [live](api/live.md) og [datastrukturer og konstanter](api/types.md).
