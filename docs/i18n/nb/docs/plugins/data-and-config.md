---
title: Data og konfigurasjon
description: Lagre data for en spiller, entitet, chunk, verden eller plugin med @save og @session, og les pluginens config.toml med @config.
---

# Data og konfigurasjon

Hosten tar vare på pluginens data som NBT-poster knyttet til en spiller, en entitet, en chunk, en verden eller pluginens globale instans. Posten følger eieren mellom regioner. Varige poster lagres ved siden av verdenen når den lagres. En native plugin beholder ingen egen tilstand mellom kall, unntatt i en [live-instans](live-instance.md), så alt den må huske, hører hjemme her. Innstillingene ligger i `plugins/<id>/config.toml`. Hosten leser filen, og pluginen fyller inn standardverdiene.

## Eksempel {#example}

Hver spiller får en hilsen med antall ganger de har logget inn. Hilsenen hentes fra konfigurasjonen.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{Owner, config, on, plugin, save}
import calcite.kit.{Event, Text, tell}

@plugin(id: "visits", name: "Visits", version: "0.1.0")
pub struct Visits {
    config: Config
    tally: Tally
    join: Join
}

@config
pub struct Config {
    /// Shown before the number of visits.
    pub greeting: String = "Welcome back"
}

@save(per: Owner.Player)
pub struct Tally {
    pub visits: i64 = 0
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    var tally = try Tally.of(ctx, player)
    tally.visits += 1
    try tally.put(ctx, player)
    let cfg = try Config.get(ctx)
    try tell(ctx, player, Text.plain("{cfg.greeting}, visit {tally.visits}"))
}
```

Pluginen ber om `events` og `persistence` i `plugin.toml`. Begge gis på forespørsel. Første gang skriver hosten `plugins/visits/config.toml` med standardverdien.

```toml
# Shown before the number of visits.
greeting = "Welcome back"
```

## Eiere og levetid {#owners-and-lifetimes}

En post identifiseres av eier, levetid og navn. Eieren angis med en `DataOwner` og en nøkkel.

| Eier | Nøkkel | Knyttet til |
| --- | --- | --- |
| `global` | 0 | Pluginen. |
| `player` | Spillerhandle | Spillerens UUID. Posten er der igjen neste gang spilleren logger inn. |
| `entity` | Entitetshandle | Entitetens UUID. |
| `chunk` | Chunkhandle | Verdenen og posisjonen til chunken. Posten følger chunken når regioner deles eller slås sammen. |
| `world` | Verdenshandle | Navnet på verdenen. |

En `entity`-nøkkel er handlet til en entitet i en hvilken som helst verden, eller til en som det samme kallet nettopp har spawnet. Entiteten til en spiller regnes som spilleren, og en del av en enderdrage som dragen. De varige postene til en entitet fjernes når den er borte for godt, altså drept, despawnet eller forkastet, enten pluginen er lastet inn da eller ikke. Hvis verdenen avviser en entitet som et kall har spawnet, fjernes de varige postene etter 30 sekunder. De blir værende når den lastes ut sammen med chunken sin eller bytter dimensjon. En papegøye som setter seg på skulderen til en spiller, forkastes, så postene fjernes. En chunknøkkel er et handle fra [`chunk_at`](worlds-and-blocks.md#chunks) eller en chunkhendelse.

Levetiden angis med `Lifetime`.

| Levetid | Varighet |
| --- | --- |
| `saved` | Til posten fjernes. Skrives ved siden av verdenen ved hver autolagring og når serveren stopper. Posten føres også i rescue-journalen, så den alltid følger verdenen ved et krasj. |
| `session` | I minnet til eieren forsvinner (en spiller logger ut, en entitet er borte eller lastes ut, eller en chunk eller verden lastes ut) eller serveren stopper. Posten blir med gjennom en hot restart. En post for en entitet eller chunk som ikke er lastet inn da, fjernes etter 30 sekunder hvis entiteten eller chunken fortsatt ikke er lastet inn. |

Varige poster ligger i `plugins-data/<id>/` ved siden av verdensmappen, aldri inni den. Dermed forblir filene til verdenen slik vanilla skriver dem.

## Når endringene blir synlige {#when-writes-are-seen}

Et kall kan lese det det selv skriver, med en gang. Senere kall i samme region ser endringene ut ticken. Bare i to tilfeller ser andre regioner dem før barrieren. En øktpost som skrives i et kall for spilleren den tilhører, følger spillerens handle. Spillerens varige poster følger spilleren fra én kommando til den neste. Ved barrieren på slutten av ticken trer endringene i kraft i stigende regionrekkefølge. Da ser alle regioner og den globale instansen dem. I dag kjører serveren verdenen som én region. Endringer fra den globale instansen trer i kraft når kallet returnerer. Hvis kallet gir feil, forkastes endringene.

## Poster med @save og @session {#records-with-save-and-session}

Med `@save(per: Owner.Player)` på en struktur får du én varig post per eier. `@session` gir en øktpost. `per` kan være `Owner.Global`, `Owner.Player`, `Owner.Entity`, `Owner.Chunk` eller `Owner.World`. Hvert felt trenger en standardverdi fordi en post som ikke finnes ennå, leses som en tom post.

Strukturen får tre metoder. For `Owner.Global` utelates eierparameteren.

| Metode | Hva den gjør |
| --- | --- |
| `of(ctx, owner)` | Henter posten eller en tom post hvis den mangler. |
| `put(ctx, owner)` | Lagrer posten. |
| `clear(ctx, owner)` | Fjerner posten. |

Metodene pakker inn SDK-funksjonene `load`, `save` og `forget`. De tar en hvilken som helst type som implementerer `Stored`, og en `Per`, for eksempel `load<RegionCtx, Tally>(ctx, Per.Player(player))`. Navnet på posten er typenavnet. Endrer du navnet på strukturen, får du en ny post.

Øk `version` når feltene endres, for eksempel `@save(per: Owner.Player, version: 2, migrator: "upgrade")`. Før en eldre post leses, sendes den til `@migrate`-funksjonen `upgrade(from: i32, m: mut LinkedMap<String, Tag>) ! String`. Med `@was("old")` kan et felt som har fått nytt navn, fortsatt lese det gamle. En post med nyere versjon enn pluginen kan ikke leses. `of` logger årsaken og gir feilen `bad_layout`.

## Varige data etter nøkkel {#persistent-data-by-key}

Bruk `calcite.persistent_data` når nøklene varierer under kjøring. `PersistentData.new()` lager en tom beholder. `load(ctx, per)` og `save(ctx, per)` bruker én lagret post per programtillegg og eier, adskilt fra `@save`. Send inn en `Per` fra `calcite.kit`. Dette krever `persistence` og har en grense på 1 MiB per post. I den globale instansen bruker `load_player` og `save_player` en UUID og fungerer også for frakoblede spillere.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.kit.{Per}
import calcite.persistent_data.{PersistentData}

pub fn mark_rank(ctx: RegionCtx, player: Player, item: mut ItemEdit) ! AbiError {
    let profile = try PersistentData.load(ctx, Per.Player(player))
    let rank = try profile.get_or("craft/rank", 0i32)
    var data = try PersistentData.from_item(ctx, item)
    try data.set("made_at_rank", rank)
    try data.write_item(ctx, mut item)
}
```

Bruk stier som `craft/rank` med små ASCII-bokstaver, sifre, `_`, `-`, `.` eller `/`. På gjenstander erstatter `write_item` de gyldige stiene i navnerommet til programtillegget ditt i `custom_data`. Andre nøkler beholdes. Nøkler programtillegget ditt satte på gjenstanden etter `from_item`, også med `put_data`, blir fjernet. Bygg den [redigerte gjenstanden](inventories.md) før du skriver den til en plass. Klienter kan se disse dataene. Behold verdiene som avgjør utfallet, på serveren.

`set` og `get<T>` bruker `Nbt`, også for lister og nøstede beholdere. Bruk `set_string` og `get_string` for strenger, `set_tag` og `tag` for tabeller og andre rå tagger. `keys()` gir et øyeblikksbilde. `has` sjekker om stien finnes, og `has_type` sjekker lagret `DataKind`. Mangler stien, får du `none` eller standardverdien du ga til `get_or`. Feil type, selv om bare bredden på et heltall er forskjellig, gir `bad_layout`. Inne i en `@nbt`-post utvides et mindre heltall, som ellers.

`copy_to(mut target, false)` beholder eksisterende verdier. Send inn `true` for å overskrive verdier med samme nøkkel. `bytes()` koder én navnløs NBT-sammensetning med relative stier. `read_bytes(bytes)` erstatter innholdet, og `read_bytes(bytes, false)` slår sammen dataene og bruker de innleste verdiene ved konflikt. Grensen er 64 nøstede beholdere og 2 MiB for både kodede data og beregnet minnebruk. Hvis importen mislykkes, er innholdet uendret.

### Data på en egen blokkenhet {#data-on-a-custom-block-entity}

Bruk `BlockIdentity` med en type som pluginen din har registrert. Kall `initialize` med et nytt positivt serienummer når blokken plasseres. I et senere regionkall sjekker `load_data(ctx, serial)` typen, verdenen, posisjonen og serienummeret. Du får en tom `PersistentData` hvis det ikke er lagret noen post ennå.

`save_data` krever `world_write` og erstatter hele posten når kallet har lyktes. Fram til da gir `load_data` den gamle, så last inn én gang, endre posten og lagre den. Den siste lagringen i et kall gjelder. Bruk `remove` eller `clear` for å fjerne nøkler. Hele blokkenheten må få plass i 1 MiB, ellers mislykkes lagringen med `budget_exceeded`. En blokk som tar plassen til denne, begynner med en tom post. En post som ikke kan leses, gir `bad_layout`, og du nullstiller den ved å lagre en tom `PersistentData`.

Synkronisering er på som standard. Registrer typen med `sync:0b` for å holde posten utenfor vanlige klientoppdateringer. Kommandoer og sikkerhetskopier kan kopiere dataene. Oppbevar hemmeligheter og kontroller eierskap separat.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.block_instances.{BlockIdentity}

pub fn set_enabled(ctx: RegionCtx, machine: BlockIdentity, serial: i64, enabled: bool) ! AbiError {
    var data = try machine.load_data(ctx, serial)
    if enabled { try data.set("enabled", true) } else { try data.remove("enabled") }
    try machine.save_data(ctx, serial, data)
}
```

## Datakall {#data-calls}

Disse virker i en region og i den globale instansen og krever `persistence`.

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `data_read(owner, key, lifetime, name)` | Henter posten som en NBT-compound eller en tom bytesekvens hvis den mangler. | `bad_argument` for ukjent eier eller en `global`-nøkkel som ikke er 0. `bad_handle` for feil type handle for eieren. `stale_handle` for en spiller, entitet, chunk eller verden serveren ikke kjenner. |
| `data_write(owner, key, lifetime, name, nbt)` | Lagrer posten. | Som `data_read`, i tillegg `bad_argument` for tomt navn, navn over 256 byte, post over 1 MiB eller ukjent levetid. `bad_layout` hvis `nbt` ikke er én NBT-compound, hvis en ny skriving gir en nøkkel eller streng over 65 535 byte eller en post over 1 MiB, eller hvis en varig post er nøstet for dypt til å lagres. `io_error` hvis eierens lagringsfil finnes, men ikke kan leses. |
| `data_remove(owner, key, lifetime, name)` | Fjerner posten. | Som `data_read`, i tillegg `bad_argument` for ukjent levetid. `io_error` som for `data_write`. I den globale instansen gis `not_found` hvis posten mangler. I en region lykkes det å fjerne en post som mangler. |

`player_data_read(uuid, name)` og `player_data_write(uuid, name, nbt)` leser og skriver de varige postene til en spiller etter UUID, også mens spilleren er frakoblet, men bare fra den globale instansen. Det er de samme postene du får med `Owner.Player` og `saved`, og kallene gir de samme feilene som `data_read` og `data_write`. En manglende post gir en tom bytesekvens. Skriver du data for en spiller som aldri har logget inn, opprettes verken profil eller økt. Øktposter krever at spilleren er pålogget.

## Konfigurasjon {#config}

Sett `@config` på en struktur der feltene er innstillingene til pluginen, hver med sin standardverdi. Feltets `///`-kommentar skrives over nøkkelen. Feltene kan være `bool`, heltall, `f32`, `f64`, `String`, `List<String>` og `List<i64>`. Felt merket `@derived` utelates fra filen og settes av strukturens egen `derive(mut self)` etter at de andre feltene er lest.

Ved innlasting kaller strukturen `write_default_config`. Første gang skrives standardverdiene til `plugins/<id>/config.toml`. Senere legges manglende nøkler til uten å endre operatørens verdier og kommentarer. `Config.get(ctx)` gir konfigurasjonen for denne ticken. Manglende nøkler får standardverdiene sine. Hvis en verdi i filen har feil type, logger `get` årsaken og returnerer alle standardverdiene. En struktur som implementerer `Configured`, kan i stedet leses med SDK-ets `config<C, T>(ctx)`.

Hosten leser filen ved innlasting og på nytt når en [omlasting under drift](reloading.md) laster den nye versjonen. Den kan klargjøre en omlasting av bare filen. Den trer i kraft ved barrieren, slik at alle regioner og den globale instansen ser samme konfigurasjon gjennom hele ticken. Foreløpig kan ikke serveren starte en slik omlasting. Ellers trer endringer i filen i kraft ved neste omstart.

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `config_read()` | Henter teksten i `config.toml` for denne ticken. Regional eller global instans. | |
| `config_write_default(toml)` | Skriver `toml` som konfigurasjon hvis filen ikke finnes, ellers legges manglende nøkler til. Filen skrives når innlastingen lykkes. Kalles av `@config`. Bare i den globale instansen ved innlasting. | `bad_argument` hvis `toml` ikke er TOML. `io_error` hvis den eksisterende filen ikke kan leses. Skrivefeil logges. `wrong_phase` etter innlasting. |

## Deler av konfigurasjonen {#config-sections}

Bruk `calcite.configuration` for nøstede innstillinger eller nøkler som først blir kjent når programmet kjører. Stier følger reglene for anførselstegn i TOML. `quote` gjør et hvilket som helst navn til én del av stien, også når det inneholder et punktum eller et anførselstegn. Bare når innstillingen mangler, brukes verdien 3. Ugyldig sti, feil type eller en verdi utenfor intervallet gir en feil.

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{Section, quote}

fn home_limit(ctx: RegionCtx, world: String) -> i64 ! AbiError {
    let settings = try Section.read(ctx)
    match settings.get_int("worlds.{quote(world)}.homes", 1, 32) {
        ok(limit) => return limit ?? 3,
        err(e) => {
            try ctx.log(LOG_LEVEL_WARN, "config.toml: {e}")
            fail AbiError { code: STATUS_BAD_ARGUMENT }
        },
    }
}
```

`keys()` viser navnene i en del, og `paths()` viser stien til hver nøkkel på alle nivåer. `set_defaults` og `add_default` angir reserveverdier. `is_set` ser bort fra dem, og `has` tar dem med. `section` gir en egen kopi. `set` og `remove` endrer kopien i minnet. `encode()` gir kontrollert TOML uten kommentarer eller reserveverdier. Under innlasting legger `write_defaults` til de verdiene i delen som mangler i `config.toml`, også reserveverdiene.

Behold en `SectionPath` mellom omlastinger og gi `read` eller `defaults` de nyeste innstillingene. Start med `SectionPath.root()` eller les en TOML-sti. `child` legger til én bokstavelig nøkkel, så `north.east` er navnet på én gruppe her. Bruk `parent` for å gå opp ett nivå eller `relative_to` for å hente stien fra en overordnet del. `install` legger en tabell med en kopi av de eksplisitte verdiene på stien og erstatter enhver lokal verdi der, også en som ikke er en tabell. Standardverdiene i målet og filen forblir uendret.

```calx
import calcite.configuration.{Section, SectionPath}

fn store_group(settings: mut Section, name: String, values: Section) -> String ! String {
    let groups = try SectionPath.parse("groups")
    let target = try groups.child(name)
    try target.install(mut settings, values)
    return target.path()
}
```

En `SectionPath` virker også direkte på innstillingene dine. `section(settings, path)` finner en del under den og gir ellers `none`. `create` lager en med en kopi av verdiene i en annen del, eller en tom med `Section.new()`. `set` og `remove` endrer en innstilling i delen, og `at` gir hele stien til innstillingen for de andre metodene i `settings`, for eksempel `get_int`, `set_typed` eller `add_default`. Den overordnede delen og alle andre stier ser en endring med en gang. Alle disse kallene mislykkes hvis stien ikke lenger fører til en del. Når `create` erstatter en del, fører eldre stier til den nye.

```calx
import calcite.configuration.{SavedLocation, Section, SectionPath, quote}
import std.toml.{Toml}

fn add_arena(settings: mut Section, name: String, exit: SavedLocation) -> SectionPath ! String {
    let arena = try SectionPath.root().create(mut settings, "arenas.{quote(name)}", try Section.parse("players = 8"))
    try arena.set(mut settings, "open", Toml.Bool(true))
    let key = try arena.at(settings, "exit")
    try settings.set_typed(key, exit)
    return arena
}
```

For stier med et annet skilletegn, for eksempel `groups/north.east` fra en kommando, tar `SectionPath.split(text, '/')` hvert navn slik det står. `join('/')` setter dem sammen igjen og mislykkes hvis et navn inneholder `/`.

`get_bools` leser en liste med boolske verdier og `get_numbers` en liste med heltall eller flyttall. Én verdi av feil type gjør at lesingen mislykkes. `fill_defaults` fyller inn manglende standardverdier, også i tabeller. Eksisterende lister beholdes som de er. For å legge standardverdier i lag kaller du `set_defaults` med dem som skal gjelde først, og så `fill_defaults` med de neste. `get_defaults()` gir en egen kopi av standardverdiene, også dem som innstillingene overstyrer.

Én feil verdi trenger ikke å ødelegge for resten. Angi standardverdiene og kall deretter `drop_mistyped()`. Kallet fjerner hver innstilling som har en annen type enn standardverdien, slik at standardverdien gjelder i stedet, og gir en melding om hver av dem. Et heltall er greit der standardverdien er et flyttall, og en liste må inneholde samme type som standardlisten. `set_vector` og `set_location` skriver flyttall, så bruk desimalpunktum i standardverdiene deres, som i `y = 64.0`. [Innstillinger med type](#typed-settings) blir ikke kontrollert. Innstillinger uten standardverdi blir stående, og filen endres ikke. En verdi kan ha riktig type og likevel gi feil, for eksempel et tall utenfor intervallet. Fjern den da med `remove` og les på nytt for å få standardverdien.

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx}
import calcite.configuration.{Section}

fn checked_settings(ctx: RegionCtx, defaults: Section) -> Section ! AbiError {
    var settings = try Section.read(ctx)
    settings.set_defaults(defaults)
    for problem in settings.drop_mistyped() {
        try ctx.log(LOG_LEVEL_WARN, "config.toml: {problem}")
    }
    return settings
}
```

For en blandet liste velger `array(path)` hele lista fra fila, selv om den er tom. Hvis nøkkelen mangler eller verdien har feil type, brukes standardlista eller `none` hvis det ikke finnes noen. `array_or(path, fallback)` bruker lista du oppgir i stedet for standardverdiene i konfigurasjonen. Utelater du den, brukes `[]`. `is_array(path)` sjekker standardverdiene bare når nøkkelen mangler i fila. Ugyldige stier og stier gjennom skalarer gir fortsatt feil.

Eksemplet beholder bølgestørrelser fra 1 til 64. Med `waves.sizes = [4, "8", false, 0, 4]` får du `[4, 8, 4]`.

```calx
import calcite.configuration.{Section}

fn wave_sizes(settings: Section) -> List<i64> ! String {
    let values = try settings.array("waves.sizes") else return []
    return values.i64s().filter(|n| n >= 1 and n <= 64)
}
```

Metodene på `ConfigArray` hopper over verdier som ikke passer, beholder rekkefølgen og duplikatene og prøver ikke standardverdiene på nytt. `strings()` tar med strenger, tall og boolske verdier. `bools()` godtar boolske verdier og nøyaktig strengene `"true"` og `"false"`. `sections()` tar bare med tabeller.

`i8s()`, `i16s()`, `i32s()` og `i64s()` sjekker området for desimaltall i tekst, også med sifre fra Unicode-planet BMP. Når et heltall får færre biter, beholdes de laveste. I `i8s()` blir 128 til −128, mens `"128"` hoppes over. Flyttall avkortes mot null og begrenses til ytterverdiene. NaN gir null. For 8 og 16 biter konverteres flyttall først til `i32`, så beholdes de laveste bitene. `f32s()` og `f64s()` godtar tall som tekst, NaN og uendelige verdier. Sjekk at tallene er endelige hvis det kreves.

`utf16_units()` tar med strenger på nøyaktig én UTF-16-enhet og de 16 laveste bitene av tall som er konvertert til `i32`. Resultatet har verdier av typen `u16`. Rediger den separate lista `items` og skriv den tilbake til øyeblikksbildet med `settings.set(path, Toml.Array(values.items))`.

Bruk `get_rgb` for å lese en 24-biters farge som heltall. I en tabell med `x`, `y` og `z` krever `get_block_pos` 32-biters heltall med fortegn, mens `get_vector` godtar endelige tall. `get_location` krever også et verdensnavn i `world`. Vinklene `yaw` og `pitch` er i grader og har null som standard. Standardverdier kan fylle ut enkeltfelt. En manglende innstilling gir `none`. En ufullstendig innstilling eller feil type gir en feil.

```toml
tint = 0x34abde
origin = { x = 2, y = 64, z = -8 }
offset = { x = -0.5, y = 1, z = 0 }
reward = '{id:"minecraft:emerald",count:3}'

[gates.'north.east']
world = "minecraft:overworld"
x = -2
y = 64.25
z = 0.5
yaw = 90
```

Lagre hele dimensjons-ID-en i `world`. Oppslaget krever at navnet stemmer nøyaktig. For oververdenen bruker du `minecraft:overworld`. Kortformen `overworld` gir ingen treff. Bruk `NamedLocation.capture(ctx, at)` for å hente den og `resolve(ctx)` for å finne den innlastede verdenen når du trenger posisjonen. Oppslaget laster aldri inn en verden. I det samme øyeblikksbildet erstatter `set_rgb`, `set_block_pos`, `set_vector` og `set_location` hver sin innstilling i sin helhet i minnet.

```calx
import calcite.configuration.{NamedLocation, Section, quote}

fn destination(settings: Section, name: String) -> NamedLocation? ! String {
    return try settings.get_location("gates.{quote(name)}")
}
```

`get_argb` leser en farge med dekkevnen først, så `0x80ff0000` er en halvgjennomsiktig rødfarge. `get_uuid` leser en UUID med eller uten bindestreker. `get_timestamp` leser dato og klokkeslett med avvik fra UTC, for eksempel `2027-01-05T18:00:00Z`, og gir millisekunder siden 1970, slik `now_millis` i `calcite.kit` gjør. Uten avviket blir det en feil. Skriv dem med `set_argb`, `set_uuid` og `set_timestamp`.

Når gjenstandsregistrene er tilgjengelige, leser `settings.get_item(ctx, "reward")` en hel stabel fra én SNBT-streng. `settings.set_item(ctx, "reward", item)` sjekker at stabelen er den samme etter skriving og ny lesing før øyeblikksbildet endres. Begge kallene bruker vertens gjenstandskontroller og begrenser SNBT-teksten til 2 MiB. Ingen av dem endrer inventaret.

Mangler innstillingen for gjenstanden, gir lesingen `none`. Feil av typen `String` angir stien og hva som gikk galt under tolkingen eller valideringen. Grensen på 64 nivåer med nøstede beholdere gjelder hele stabelen, inkludert roten og komponentene.

```calx
import calcite.{RegionCtx}
import calcite.configuration.{Section}

fn set_reward_count(ctx: RegionCtx, settings: mut Section, path: String, count: i32) ! String {
    var item = try settings.get_item(ctx, path) else return
    item.set_amount(count)
    try settings.set_item(ctx, path, item)
}
```

`get_text` leser en tekstkomponent fra én SNBT-streng, skrevet som for `/tellraw`. `set_text` lagrer hele komponenten, også det som skjer når noen klikker på teksten eller holder pekeren over den. I begge tilfeller sjekker verten at det er en komponent, og grensene er de samme som for en stabel. Resultatet er NBT for kall som `player_send`. Ren tekst trenger egne anførselstegn, slik `goodbye` viser. For [formatering](calling-the-host.md#ids-and-text) som `<gold>Hello` leser du en streng og gir den til `Text.parse`.

```toml
welcome = '{text:"Welcome back",color:"gold",hover_event:{action:"show_text",value:"Type /help"}}'
goodbye = '"See you soon"'
starter = ['{id:"minecraft:bread",count:16}', '{id:"minecraft:stone_pickaxe"}']
```

`get_items` og `get_texts` leser en liste med slike strenger, og `set_items` og `set_texts` skriver en. Én ugyldig verdi gjør at hele kallet mislykkes. Feilen sier hvilken, for eksempel `starter[1]` for den andre. `sections(path)` gir hver tabell i en liste med tabeller som en egen del, og `set_sections` skriver dem tilbake uten standardverdiene.

`copy_to(mut target, replace)` fører verdiene i én del inn i en annen, tabell for tabell. Med `false` beholder målet verdiene sine, og med `true` gjelder de kopierte. En innstilling med type blir alltid beholdt eller erstattet i sin helhet. Standardverdiene blir ikke med. Vil du gjøre dem eksplisitte, kopierer du delen som `get_defaults()` gir.

For en lagret post eller en melding gir `snapshot()` en `SectionSnapshot` med verdiene som er satt. Kallet mislykkes hvis en verdi ikke ville blitt bevart i TOML, for eksempel 30. februar, og posten blir som den var. `section()` gir verdiene tilbake så du kan lese og endre dem, uten standardverdiene. Her går valgene til hver spiller foran innstillingene i filen.

```calx
import calcite.{AbiError, Player, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.attrs.{Owner, save}
import calcite.configuration.{Section, SectionSnapshot}

@save(per: Owner.Player)
pub struct Preferences {
    pub chosen: SectionSnapshot = SectionSnapshot {}
}

fn preferences(ctx: RegionCtx, player: Player) -> Section ! AbiError {
    let saved = try Preferences.of(ctx, player)
    var settings = saved.chosen.section()
    settings.set_defaults(try Section.read(ctx))
    return settings
}

fn choose(ctx: RegionCtx, player: Player, settings: Section) ! AbiError {
    let ok(chosen) = settings.snapshot() else fail AbiError { code: STATUS_BAD_ARGUMENT }
    try Preferences { chosen: chosen }.put(ctx, player)
}
```

## Innstillinger med type {#typed-settings}

Når en innstilling kan inneholde ulike ting, lagrer du typen sammen med den. `set_typed` skriver en tabell med navnet på typen, og `typed` leser en verdi bare som den typen. Har filen en annen type eller ingenting, får du standardverdien hvis den har riktig type, ellers `none`. `typed_or(path, fallback)` bruker verdien du oppgir, i stedet for standardverdien i konfigurasjonen. En verdi tas alltid i sin helhet, så standardverdier fyller ikke ut enkeltfelt. Det gjør derimot `write_defaults`, som legger til alle nøkler som mangler i filen. Riktig `type` med et ugyldig felt gir en feil.

| Type | `type` i filen | Felt |
| --- | --- | --- |
| `SavedLocation` | `location` | `x`, `y` og `z`, og ved behov `world`, `yaw` og `pitch` |
| `Direction` | `direction` | `yaw` og `pitch` |
| `Vec3` | `vector` | `x`, `y` og `z` |
| `Color` | `color` | `argb` |
| `PlayerRef` | `player` | `uuid` |
| `SavedItem` | `item` | `snbt` |

```toml
[arena.exit]
type = "location"
world = ""
x = 0.5
y = 64
z = -8.5
yaw = 90

[arena.owner]
type = "player"
uuid = "069a79f4-44e9-4726-a5be-fca90e38aaf5"
```

`capture(ctx, value)` lager en `SavedLocation`, `PlayerRef` eller `SavedItem`, og `resolve(ctx)` finner originalen igjen: en innlastet verden, en spiller serveren har sett, eller en gjenstand i registrene. Finnes den ikke, mislykkes `resolve`. `Direction.toward(vector)` og `vector()` gjør om mellom vektorer og retninger. En tom `world` betyr ingen verden, så posisjonen over får verden 0. Behold linjen, for `write_defaults` fyller inn en manglende `world` fra standardverdien. Eksempelet plasserer posisjonen i verdenen til arenaen.

```calx
import calcite.{AbiError, Location, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{SavedLocation, Section}

fn arena_exit(ctx: RegionCtx, settings: Section, arena: Location) -> Location ! AbiError {
    let ok(saved) = settings.typed<SavedLocation>("arena.exit") else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let place = saved else return arena
    var at = try place.resolve(ctx)
    if at.world == 0 { at.world = arena.world }
    return at
}
```

For en egen type implementerer du `Setting` med et navn som begynner med ID-en til pluginen. `@toml` fra `std.toml` skriver konverteringen. `set_typed` leser tabellen tilbake og mislykkes hvis noe har gått tapt.

```calx
import calcite.configuration.{Setting}
import std.toml.{Toml, toml}

@toml
pub struct Kit {
    pub cooldown: i64 = 300
    pub items: List<String> = []
}

impl Setting for Kit {
    const TYPE = "kits:kit"

    fn to_setting(self) -> Toml ! String {
        return self.to_toml()
    }

    fn from_setting(value: Toml, path: String) -> Kit ! String {
        return match Kit.from_toml_at(value, path) {
            ok(kit) => kit,
            err(e) => fail e.message,
        }
    }
}
```

## Serverens innstillinger for å skjule malm {#server-ore-settings}

Be om `commands` og `ore_settings` i `plugin.toml` (`api_version = "1.68"`), og be eieren om å [gi rettigheten uttrykkelig](../guide/configuration.md#anti-xray). La bare administratorer bruke kommandoen. Bruk `try ctx.ore_setting("hide-ores", "true")` i en kommandobehandler for en region, den globale instansen eller serveren. Oppgi hver nøkkel høyst én gang per kommando.

`hide-ores` og `hide-ores-raycast` tar `true` eller `false`. `hide-ores-decoys` tar `false`, `veins`, `true` (samme som `veins`) eller `full`. `hide-ores-extra-blocks` tar opptil 64 registrerte blokk-ID-er skilt med komma, som `vault,trial_spawner`. En tom streng tømmer listen. Grensen er 4096 byte med navnerom.

Et vellykket kall legger endringen i kø. Hvis behandleren fullfører uten feil eller feilsvar, lagrer Calcite endringene samlet utenfor tick-tråden til neste start. Sjekk loggen for gamle og nye verdier eller en skrivefeil.

En gjentatt nøkkel eller en pågående skriving gir `conflict`. En ugyldig nøkkel eller verdi gir `bad_argument`, en ukjent blokk gir `not_found` og kall utenfor en kommando, også ved kommandoforslag, gir `wrong_phase`. Under opptak, avspilling og avslutning eller når skriving er slått av, får du `denied`. Serveren avviser innstillinger styrt av miljøvariabler og tvetydige oppføringer i filen.

## Datamappen {#the-data-folder}

En plugin som var en Java-plugin, har filene sine i `plugins/<Name>/` og leser og skriver dem midt i koden sin. Den kan fortsette med begge deler. `data_folder` i `plugin.toml` navngir én mappe i `plugins/`, og kallene under virker i den og svarer med én gang, også i `on_load`:

```toml
id = "sethome"
version = "1.0.0"
api_version = "1.0"
capabilities = ["data_folder"]
data_folder = "SetHome"
```

En plugin som er skrevet for Calcite, er bedre tjent med postene og konfigurasjonen over, eller med [`async_file`](async-io.md), som ikke holder igjen ticken.

Navnet er 1 til 64 bokstaver, sifre, `_`, `-` og `.`, skrevet slik mappen heter. En plugin lastes ikke inn hvis mappen tilhører en annen plugin eller inneholder kildekoden til en plugin, uansett store og små bokstaver. Hvis to plugins navngir samme mappe, lastes ingen av dem inn. Fjern en av dem, eller sett `data_folder` under `deny` for en av dem i `plugins/capabilities.toml`. Med `require-trusted-plugins=true` må operatøren gi rettigheten eller klarere pluginen. Calcite legger en fil som heter `.calcite-owner` i mappen, med ID-en til pluginen. Pluginen kan verken se eller endre den. Konsollen sier én gang hvilken mappe en plugin får.

En plugin lastes heller ikke inn hvis `plugins/<id>/` har `.calcite-owner` fra en annen plugin, fordi den ville tatt filene til den pluginen for sin egen konfigurasjon og datapakke. Flytt eller slett mappen. Skal den nye pluginen ha filene, sletter du bare `.calcite-owner`.

`data_folder` kan også være en liste, for eksempel `["Vault", "Shop"]`, for en plugin som var flere Java-pluginer. Hvert navn følger de samme reglene, og en sti begynner da med navnet på mappen: `Vault/config.yml`. `data_folder_rename` kan flytte en fil fra én mappe til en annen. En logglinje som begynner med `[Vault] `, vises med det navnet i stedet for pluginens ID, og en kommando kan ha navnet på en mappe foran seg: se [kommandoer](commands-and-permissions.md).

| Kall | Hva det gjør |
| --- | --- |
| `data_folder_read(path)` | Leser en hel fil på opptil 16 MiB. |
| `data_folder_read_part(path, from, length)` | Leser opptil 16 MiB av en fil fra en byte og utover, siden 1.900. Færre byte, eller ingen, ved slutten. For en fil over 16 MiB. |
| `data_folder_write(path, data)` | Erstatter eller lager en fil på opptil 16 MiB. Innholdet skrives ved siden av filen og får så navnet dens, slik at et serverkrasj etterlater enten den gamle filen eller den nye. |
| `data_folder_append(path, data)` | Legger til på slutten av en fil, eller lager den. |
| `data_folder_stat(path)` | En `DataFolderStat`: fil eller mappe, størrelse og når den sist ble endret. |
| `data_folder_list(path)` | Navnene i en mappe, sortert, med en nullbyte mellom seg. |
| `data_folder_make(path)` | Lager en mappe og dem som mangler på veien. 1 hvis den ble laget, 0 hvis den var der. |
| `data_folder_remove(path)` | Fjerner en fil eller en tom mappe. |
| `data_folder_rename(from, to)` | Flytter en fil eller mappe. En fil erstatter en fil. |
| `data_folder_space(path)` | En `DataFolderSpace`: hvor stor disken er, hvor mye av den som er ledig, og hvor mye serveren kan fylle. |
| `data_folder_set_modified(path, modified)` | Setter når en fil eller mappe sist ble endret, i millisekunder siden 1970. |

De virker i en region, i den globale instansen og i `NetCtx`. En sti er relativ til mappen, har `/` mellom navnene og er på høyst 512 byte. En tom sti er selve mappen, for `stat`, `list`, `make` og `space`. `write`, `append` og `rename` lager ikke mappen en fil skal ligge i. Når et kall mislykkes, sier `last_error` hvorfor, for eksempel `plugins/SetHome/homes.yml: not found`:

| Status | Når |
| --- | --- |
| `not_found` | Filen, eller en mappe på veien til den, finnes ikke. |
| `denied` | Stien går ut av mappen eller gjennom en lenke, systemet nekter, filen er skrivebeskyttet, eller det er `plugin.toml` rett i mappen. |
| `io_error` | Alt annet: full disk, en mappe der det skal være en fil, en mappe som ikke er tom, eller en fil over 16 MiB som leses hel. |
| `budget_exceeded` | Pluginen har gjort 4096 kall eller flyttet 64 MiB i denne ticken, eller ticken har ventet 15 sekunder på filene og [chunkene](calling-the-host.md) til pluginene, alle til sammen. Det er mindre når `crash-hang-seconds` eller `max-tick-time` er under 25 sekunder. I `on_load` og `on_unload`, og i hver tick for en plugin med [`hold_tick`](capabilities-and-budgets.md), er grensen 65 536 kall og 1 GiB. Innlasting og avslutning har ingen tidsgrense mens serveren starter og stopper. |

Siden 1.900 sier `world_folder_stat(path)` og `world_folder_list(path)` det samme om serverens verdensmappe, for en plugin som leter etter verdener der: `dimensions/minecraft/the_nether` er mappen til Nether. En åpen verden har mappene `region`, `entities`, `poi` og `data` før noe er lagret i dem. De gir navn, størrelser og tidspunkter, aldri det som står i en fil, og utenfor `dimensions` bare det som ligger rett i verdensmappen.

Med rettigheten `world_files` ser en plugin, for eksempel en som tar sikkerhetskopier, hele verdensmappen og kan lese den: `world_file_open(path)` gir et tall, `world_file_read(file, from, length, wait)` deler av filen, og `world_file_close(file)` slipper den. Det den leser, er en kopi serveren lager, så en regionfil er hel uansett hvor lang tid pluginen bruker og hva som lagres imens ([D3000](../../../../decisions/D3000.md)). Til kopien er der, gir en lesing `pending`, eller venter på den med `wait`, som holder ticken igjen. Hver fil er hel for seg. For en sikkerhetskopi der alle filene er fra samme øyeblikk, bruk `save-off` og `save-all flush` før og `save-on` etter. En plugin har høyst 16 filer åpne. Kopiene tar til sammen høyst 1 GiB, bortsett fra én som er åpen alene, og lar alltid 1 GiB av disken være ledig. Verdenens hemmelighet for `seed-protection`, `worldgen_secret.dat`, vises ikke: den som har den, kan regne ut hvor malmen er. Ta selv vare på en kopi av den sammen med sikkerhetskopiene. Et opptak har hvor mange byte som ble lest og sjekksummen deres, ikke innholdet, så en avspilling som kommer til en lesing, er ikke lenger lik derfra.

Serveren venter på disken, slik Paper gjør, så en treg disk gir en treg tick. Pluginen belastes ikke for den tiden: Den teller ikke mot [budsjettene](capabilities-and-budgets.md#what-a-budget-measures) og kan ikke få et kall til å feile.

Det et kall skriver, blir værende selv om kallet deretter mislykkes. Mens en [omlasting](reloading.md) laster inn en ny versjon, eller den nye prosessen i en hot restart er på prøve, holdes endringene i minnet, der pluginens egne kall ser dem. De skrives når versjonen har overtatt. Et opptak tar vare på resultatet av hvert kall, også filinnhold bortsett fra det i en verdens filer, og en avspilling verken leser eller skriver noe.

Hvis mappen heter det samme som pluginens egen ID, uansett store og små bokstaver, leses det ingen datapack fra `plugins/<id>/data/`.

Siden 1.900 gir den samme tillatelsen en plugin SQLite-databaser i datamappen, som `homes.db` den hadde på Paper, med [databasekallene](api/database.md). De er for kode som har med sin egen databasedriver. En plugin skrevet for Calcite er bedre tjent med [`async_sql`](async-io.md). De følger mappens regler for stier og grensene for byte og tid, men telles ikke blant kallene. En setning som fortsatt kjører når tiden i ticken er brukt opp, ender med `interrupted` fra SQLite, og en i `on_load` eller `on_unload` mens serveren starter eller stopper, har 10 minutter. Et kall med `later` holder ticken igjen i høyst 5 ms, som alle plugins deler, og fortsetter så utenfor den. SQLite skriver filen selv, så det en ny versjon endrer mens den lastes inn eller er på prøve, holdes ikke i minnet: Det står i filen med en gang, også hvis den versjonen ikke overtar. Databasene til den gamle versjonen lukkes når den nye overtar.

| Kall | Hva det gjør |
| --- | --- |
| `database_open(path, flags)` | Åpner en fil, eller en database i minnet når stien er tom. |
| `database_run(database, sql, later)` | Kjører alle setningene i teksten, uten å gi radene deres. |
| `database_prepare(database, sql)` | Kompilerer en setning og sier hvilke parametere og kolonner den har. |
| `database_step(statement, start, values, most, later)` | Kjører en setning videre og gir de neste radene. |
| `database_result(call, wait)` | Gir svaret på et kall som fortsatte utenfor ticken. |
| `database_columns(statement)` | Sier hvilken tabell og type hver kolonne har. |
| `database_reset(statement, drop)` | Lar en setning begynne på nytt, eller fjerner den. |
| `database_set(database, setting, value)` | Bestemmer hvor lenge den venter på en lås, eller en av grensene i SQLite, eller stopper det som pågår. |
| `database_copy(database, name, path, restore)` | Kopierer en database til en fil, eller en fil over den. |
| `database_close(database)` | Lukker en database. |

Plugindata lagres separat fra chunkene i verdenen. En plugin kan også lagre chunkene i verdener som er laget med `world_create`. Se [å opprette verdener](worlds-and-blocks.md#storage) og [kontrakten for lagring av verdener](../../../../../docs/plugins/STORAGE.md).

Se referansen for [data](api/data.md), [konfigurasjon](api/config.md) og [datamappen](api/data_folder.md).
