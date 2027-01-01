---
title: Data och konfiguration
description: Behålla poster per spelare, entitet, chunk, värld eller för pluginen med @save och @session, och läsa pluginens config.toml med @config.
---

# Data och konfiguration

Värden förvarar en plugins data åt den: NBT-poster som hör till en spelare, en entitet, en chunk, en värld eller pluginens globala instans. En post flyttar med sin ägare från region till region, och sparade poster skrivs bredvid världen med dess sparningar. En native plugin behåller inget eget tillstånd mellan anrop, utom i en [liveinstans](live-instance.md), så allt som den måste komma ihåg hamnar här. Dess inställningar ligger i `plugins/<id>/config.toml`, som värden läser och pluginen fyller med sina standardvärden.

## Exempel {#example}

Varje spelare hälsas med hur många gånger hen har anslutit. Hälsningen kommer från konfigurationen.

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

Pluginen begär `events` och `persistence` i `plugin.toml`, som beviljas på begäran. Vid första körningen skriver värden `plugins/visits/config.toml` med standardvärdet:

```toml
# Shown before the number of visits.
greeting = "Welcome back"
```

## Ägare och livslängder {#owners-and-lifetimes}

En post hittas via sin ägare, sin livslängd och sitt namn. Ägaren är en `DataOwner` och en nyckel:

| Ägare | Nyckel | Behålls via |
| --- | --- | --- |
| `global` | 0 | Pluginen. |
| `player` | Ett spelarhandtag | Spelarens UUID, så den finns där igen när hen återansluter. |
| `entity` | Ett entitetshandtag | Entitetens UUID. |
| `chunk` | Ett chunkhandtag | Chunkens värld och position. Den flyttar med chunken när regioner delas och slås ihop. |
| `world` | Ett världshandtag | Världens namn. |

En `entity`-nyckel är handtaget för en entitet i vilken värld som helst, eller för en som samma anrop nyss har spawnat. En spelares entitet räknas som spelaren, och en del av en enderdrake som draken. En entitets sparade poster tas bort när den är borta för gott: dödad, despawnad eller kasserad, oavsett om pluginen är inläst just då. Om världen avvisar en entitet som ett anrop har spawnat tas dess sparade poster bort efter 30 sekunder. De finns kvar när den laddas ur med sin chunk eller byter dimension. En papegoja som sätter sig på en spelares axel kasseras, så dess poster tas bort. En chunknyckel är ett handtag från [`chunk_at`](worlds-and-blocks.md#chunks) eller en chunkhändelse.

Livslängden är en `Lifetime`:

| Livslängd | Varar |
| --- | --- |
| `saved` | Tills den tas bort. Skrivs bredvid världen vid varje autosparning och vid avstängning, och genom rescue-journalen, så en krasch lämnar den aldrig i otakt med världen. |
| `session` | I minnet tills dess ägare försvinner (en spelare loggar ut, en entitet är borta eller laddas ur, eller en chunk eller värld laddas ur) eller servern stoppas. En hot restart för den vidare. En post för en entitet eller chunk som inte är inläst då försvinner efter 30 sekunder om entiteten eller chunken fortfarande inte är det. |

Sparade poster ligger i `plugins-data/<id>/` bredvid världens katalog, aldrig inuti den, så att världens egna filer förblir som vanilla skriver dem.

## När skrivningar syns {#when-writes-are-seen}

Ett anrops egna läsningar ser dess skrivningar direkt. I en region ser senare anrop i den regionen dem resten av ticken. En annan region ser dem före barriären i bara två fall: en spelares sessionspost, skriven i ett anrop för den spelaren, följer spelarens handtag, och en spelares sparade poster följer hen från ett av hens kommandon till nästa. Barriären i slutet av ticken tillämpar varje regions skrivningar i stigande regionordning, varefter varje region och den globala instansen ser dem. Servern kör i dag världen som en region. Skrivningar från den globala instansen tillämpas när dess anrop returnerar. Ett anrop som misslyckas kastar sina skrivningar.

## Poster med @save och @session {#records-with-save-and-session}

`@save(per: Owner.Player)` sätts på en struct och gör den till en sparad post, en per ägare. `@session` gör en sessionspost. `per` är `Owner.Global`, `Owner.Player`, `Owner.Entity`, `Owner.Chunk` eller `Owner.World`. Varje fält behöver ett standardvärde, eftersom en post som inte finns ännu läses som en tom.

Structen får tre metoder. Ägarparametern utelämnas för `Owner.Global`:

| Metod | Gör |
| --- | --- |
| `of(ctx, owner)` | Posten, eller en tom där det inte finns någon. |
| `put(ctx, owner)` | Lagrar posten. |
| `clear(ctx, owner)` | Tar bort den. |

De omsluter SDK:ns `load`, `save` och `forget`, som tar vilken typ som helst som implementerar `Stored` och en `Per`, som `load<RegionCtx, Tally>(ctx, Per.Player(player))`. En posts namn är dess typs namn, så att byta namn på structen startar en ny post.

När fälten ändras, höj `version`: `@save(per: Owner.Player, version: 2, migrator: "upgrade")`. En post som lagrats med en äldre version skickas till `@migrate`-funktionen `upgrade(from: i32, m: mut LinkedMap<String, Tag>) ! String` innan den läses. Ett fält som bytt namn kan fortsätta läsa sitt gamla namn med `@was("old")`. En post som lagrats med en nyare version än pluginens läses inte: `of` loggar varför och misslyckas med `bad_layout`.

## Beständiga data per nyckel {#persistent-data-by-key}

Använd `calcite.persistent_data` när nycklarna varierar under körning. `PersistentData.new()` skapar en tom behållare. `load(ctx, per)` och `save(ctx, per)` använder en sparad post per insticksprogram och ägare, separat från `@save`. Skicka in ett `Per` från `calcite.kit`. Det kräver `persistence` och gränsen är 1 MiB per post. I den globala instansen använder `load_player` och `save_player` ett UUID och fungerar även för frånkopplade spelare.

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

Använd sökvägar som `craft/rank` med små ASCII-bokstäver, siffror, `_`, `-`, `.` eller `/`. På föremål ersätter `write_item` de giltiga sökvägarna i insticksprogrammets namnrymd i `custom_data`. Övriga nycklar finns kvar. Nycklar som insticksprogrammet satte på föremålet efter `from_item`, även med `put_data`, tas bort. Bygg det [redigerade föremålet](inventories.md) innan du skriver det till en plats. Klienter kan se dessa data. Behåll de värden som styr spelet på servern.

`set` och `get<T>` använder `Nbt`, även för listor och nästlade behållare. Använd `set_string` och `get_string` för strängar, `set_tag` och `tag` för arrayer och andra råa taggar. `keys()` ger en ögonblicksbild. `has` kontrollerar om sökvägen finns och `has_type` kontrollerar lagrad `DataKind`. Om sökvägen saknas får du `none` eller standardvärdet som skickades till `get_or`. Fel typ ger `bad_layout` även om bara heltalsbredden skiljer sig. Inuti en `@nbt`-post breddas ett mindre heltal, som överallt annars.

`copy_to(mut target, false)` behåller befintliga värden. Skicka in `true` för att skriva över värden med samma nyckel. `bytes()` kodar en namnlös sammansatt NBT-tagg med relativa sökvägar. `read_bytes(bytes)` ersätter innehållet och `read_bytes(bytes, false)` slår ihop data och väljer de inlästa värdena vid konflikter. Gränsen är 64 nästlade behållare och 2 MiB för både kodade data och beräknad minnesanvändning. Om importen misslyckas förblir innehållet oförändrat.

### Data på en egen blockentitet {#data-on-a-custom-block-entity}

Använd `BlockIdentity` med en typ som din plugin har registrerat. Anropa `initialize` med ett nytt positivt serienummer när blocket placeras. Vid ett senare regionanrop kontrollerar `load_data(ctx, serial)` typen, världen, positionen och serienumret. Om ingen post har sparats än får du ett tomt `PersistentData`.

`save_data` kräver `world_write` och ersätter hela posten när anropet har lyckats. Fram till dess ger `load_data` den gamla, så läs in en gång, ändra posten och spara den. Den sista sparningen i ett anrop gäller. Använd `remove` eller `clear` för att ta bort nycklar. Hela blockentiteten måste rymmas inom 1 MiB, annars misslyckas sparningen med `budget_exceeded`. Ett block som tar det här blockets plats börjar med en tom post. En post som inte går att läsa ger `bad_layout`, och du återställer den genom att spara ett tomt `PersistentData`.

Synkronisering är aktiverad som standard. Registrera typen med `sync:0b` för att utelämna posten från vanliga klientuppdateringar. Kommandon och säkerhetskopior kan kopiera data. Förvara hemligheter och kontrollera ägarskap separat.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.block_instances.{BlockIdentity}

pub fn set_enabled(ctx: RegionCtx, machine: BlockIdentity, serial: i64, enabled: bool) ! AbiError {
    var data = try machine.load_data(ctx, serial)
    if enabled { try data.set("enabled", true) } else { try data.remove("enabled") }
    try machine.save_data(ctx, serial, data)
}
```

## Dataanrop {#data-calls}

Dessa fungerar i en region och i den globala instansen, och kräver `persistence`.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `data_read(owner, key, lifetime, name)` | Posten som ett NBT-compound, eller tomma bytes om det inte finns någon. | `bad_argument` för en okänd ägare, eller en `global`-nyckel som inte är 0. `bad_handle` för en nyckel som inte är ägarens sorts handtag. `stale_handle` för en spelare, entitet, chunk eller värld som servern inte känner till. |
| `data_write(owner, key, lifetime, name, nbt)` | Lagrar posten. | Som `data_read`, och `bad_argument` för ett namn som är tomt eller över 256 byte, en post över 1 MiB eller en okänd livslängd. `bad_layout` om `nbt` inte är ett NBT-compound, om att skriva ut det igen skulle göra en nyckel eller sträng över 65535 byte eller posten över 1 MiB, eller om en sparad post är nästlad för djupt för att sparas. `io_error` om ägarens sparade fil finns men inte kan läsas. |
| `data_remove(owner, key, lifetime, name)` | Tar bort posten. | Som `data_read`, och `bad_argument` för en okänd livslängd. `io_error` som för `data_write`. Från den globala instansen, `not_found` om det inte finns någon post. I en region lyckas borttagning av en post som saknas. |

`player_data_read(uuid, name)` och `player_data_write(uuid, name, nbt)` når en spelares sparade poster via UUID, även när hen är offline, men bara från den globala instansen. De är samma poster som `Owner.Player` med `saved` ger, och misslyckas som `data_read` och `data_write` gör. En post som saknas läses som tomma bytes. Att skriva för en spelare som aldrig har anslutit skapar ingen profil eller session. Sessionsposter kräver att spelaren är inloggad.

## Konfiguration {#config}

`@config` sätts på en struct vars fält är pluginens inställningar, var och en med sitt standardvärde. Ett fälts `///`-kommentar skrivs ovanför dess nyckel. Fält kan vara `bool`, heltal, `f32`, `f64`, `String`, `List<String>` och `List<i64>`. Ett fält märkt `@derived` finns inte i filen, och structens egen `derive(mut self)` sätter det efter att resten har lästs.

Vid laddningen anropar structen `write_default_config`: första gången skriver den standardvärdena till `plugins/<id>/config.toml`, och senare lägger den till varje nyckel som filen saknar, och behåller operatörens värden och kommentarer. `Config.get(ctx)` returnerar konfigurationen som den är den här ticken. Nycklar som filen saknar har sina standardvärden. Om filen har ett värde av fel typ loggar `get` varför och returnerar alla standardvärden. En struct som implementerar `Configured` kan läsas med SDK:ns `config<C, T>(ctx)` i stället.

Värden läser filen när pluginen laddas, och igen när en [live-omladdning](reloading.md) laddar dess nya version. Den kan förbereda en omladdning av bara filen, som träder i kraft vid barriären så att varje region och den globala instansen ser samma konfiguration under en hel tick, men ingenting i servern startar en sådan ännu: annars träder en ändring i filen i kraft när servern startas om.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `config_read()` | Texten i `config.toml` som den är den här ticken. Region eller global instans. | |
| `config_write_default(toml)` | Skriver `toml` som konfigurationen om det inte finns någon fil ännu, eller lägger till nycklarna från den som filen saknar. Filen skrivs när laddningen lyckas. `@config` anropar det. Global instans, bara i laddningsfasen. | `bad_argument` om `toml` inte är TOML. `io_error` om den befintliga filen inte kan läsas. En fil som inte kan skrivas loggas. `wrong_phase` efter laddningen. |

## Konfigurationsavsnitt {#config-sections}

Använd `calcite.configuration` för nästlade inställningar eller nycklar som blir kända först när programmet körs. Sökvägar följer TOML:s regler för citattecken. `quote` gör vilket namn som helst till en enda del av sökvägen, även om det innehåller en punkt eller ett citattecken. Värdet 3 används bara om inställningen saknas. Ogiltig sökväg, fel typ eller ett värde utanför intervallet ger ett fel.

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

`keys()` listar namnen i ett avsnitt och `paths()` sökvägen till varje nyckel på alla nivåer. `set_defaults` och `add_default` anger reservvärden. `is_set` bortser från dem och `has` räknar med dem. `section` ger en fristående kopia. `set` och `remove` ändrar kopian i minnet. `encode()` ger kontrollerad TOML utan kommentarer och reservvärden. Vid inläsning lägger `write_defaults` till de av avsnittets värden som saknas i `config.toml`, även reservvärdena.

Behåll en `SectionPath` mellan omladdningar och skicka de senaste inställningarna till `read` eller `defaults`. Börja med `SectionPath.root()` eller läs in en TOML-sökväg. `child` lägger till en enda nyckel precis som den skrivs. Här är `north.east` alltså namnet på en grupp. Använd `parent` för att gå upp en nivå eller `relative_to` för att få sökvägen från ett överordnat avsnitt. `install` lägger en tabell med en kopia av de uttryckligen angivna värdena på sökvägen och ersätter alla lokala värden där, även ett som inte är en tabell. Målets standardvärden och filen förblir oförändrade.

```calx
import calcite.configuration.{Section, SectionPath}

fn store_group(settings: mut Section, name: String, values: Section) -> String ! String {
    let groups = try SectionPath.parse("groups")
    let target = try groups.child(name)
    try target.install(mut settings, values)
    return target.path()
}
```

En `SectionPath` arbetar också direkt med dina inställningar. `section(settings, path)` hittar ett avsnitt under den och ger annars `none`. `create` skapar ett med en kopia av ett annat avsnitts värden, eller ett tomt med `Section.new()`. `set` och `remove` ändrar en inställning i avsnittet, och `at` ger inställningens hela sökväg för de andra metoderna i `settings`, till exempel `get_int`, `set_typed` eller `add_default`. Det överordnade avsnittet och alla andra sökvägar ser en ändring direkt. Alla dessa anrop misslyckas om sökvägen inte längre leder till ett avsnitt. När `create` ersätter ett leder äldre sökvägar till det nya.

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

För sökvägar med ett annat skiljetecken, till exempel `groups/north.east` från ett kommando, tar `SectionPath.split(text, '/')` varje namn som det står. `join('/')` sätter ihop dem igen och misslyckas om ett namn innehåller `/`.

`get_bools` läser en lista med booleska värden och `get_numbers` en lista med heltal eller flyttal. Ett enda värde av fel typ gör att läsningen misslyckas. `fill_defaults` fyller i standardvärden som saknas, även i tabeller. Befintliga listor lämnas orörda. För att lägga standardvärden i lager anropar du `set_defaults` med dem som ska gälla först och sedan `fill_defaults` med nästa. `get_defaults()` ger en separat kopia av standardvärdena, även de som inställningarna åsidosätter.

Ett felaktigt värde behöver inte förstöra resten. Ange standardvärdena och anropa sedan `drop_mistyped()`. Den tar bort varje inställning som har en annan typ än sitt standardvärde, så att standardvärdet gäller i stället, och ger ett meddelande om var och en. Ett heltal går bra där standardvärdet är ett flyttal, och en lista måste innehålla samma typ som standardlistan. `set_vector` och `set_location` skriver flyttal, så använd decimalpunkt i deras standardvärden, som i `y = 64.0`. [Inställningar med typ](#typed-settings) kontrolleras inte. Inställningar utan standardvärde blir kvar, och filen ändras inte. Ett värde kan ha rätt typ och ändå ge fel, till exempel ett tal utanför intervallet. Ta då bort det med `remove` och läs igen för att få standardvärdet.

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

För en blandad lista väljer `array(path)` hela listan i filen, även om den är tom. Om nyckeln saknas eller värdet har fel typ används standardlistan, eller `none` om det inte finns någon. `array_or(path, fallback)` använder den angivna listan i stället för konfigurationens standardvärden. Utelämnar du den används `[]`. `is_array(path)` kontrollerar bara standardvärdena när nyckeln saknas i filen. Ogiltiga sökvägar och sökvägar genom skalärer ger fortfarande fel.

Exemplet behåller vågstorlekar från 1 till 64. Med `waves.sizes = [4, "8", false, 0, 4]` får du `[4, 8, 4]`.

```calx
import calcite.configuration.{Section}

fn wave_sizes(settings: Section) -> List<i64> ! String {
    let values = try settings.array("waves.sizes") else return []
    return values.i64s().filter(|n| n >= 1 and n <= 64)
}
```

Metoderna i `ConfigArray` hoppar över värden som inte passar, behåller ordning och dubbletter och försöker inte med standardvärdena igen. `strings()` tar med strängar, tal och booleska värden. `bools()` godtar booleska värden och exakt strängarna `"true"` och `"false"`. `sections()` tar bara med tabeller.

`i8s()`, `i16s()`, `i32s()` och `i64s()` kontrollerar intervallet för decimaltal i text, även med siffror från Unicode-planet BMP. När ett heltal får färre bitar behålls de lägsta. I `i8s()` blir 128 till −128 och `"128"` hoppas över. Flyttal trunkeras mot noll och begränsas till intervallets ändpunkter. NaN ger noll. För 8 och 16 bitar omvandlas flyttal först till `i32` och sedan behålls de lägsta bitarna. `f32s()` och `f64s()` godtar tal i text, NaN och oändliga värden. Kontrollera att talen är ändliga vid behov.

`utf16_units()` tar med strängar med exakt en UTF-16-kodenhet och de 16 lägsta bitarna av tal som konverterats till `i32`. Resultatet har värden av typen `u16`. Redigera den fristående listan `items` och skriv tillbaka den till ögonblicksbilden med `settings.set(path, Toml.Array(values.items))`.

Använd `get_rgb` för att läsa en 24-bitarsfärg som ett heltal. I en tabell med `x`, `y` och `z` kräver `get_block_pos` 32-bitars heltal med tecken och `get_vector` godtar ändliga tal. `get_location` kräver också ett världsnamn i `world`. Vinklarna `yaw` och `pitch` anges i grader och är som standard noll. Standardvärden kan fylla i enskilda fält. Om inställningen saknas får du `none`. En ofullständig inställning eller fel typ ger ett fel.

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

Spara hela dimensions-ID:t i `world`. Sökningen kräver en exakt matchning. Använd `minecraft:overworld` för övervärlden. Kortformen `overworld` ger ingen träff. Använd `NamedLocation.capture(ctx, at)` för att hämta det och `resolve(ctx)` för att hitta den inlästa världen när du behöver platsen. Sökningen läser aldrig in en värld. I samma ögonblicksbild ersätter `set_rgb`, `set_block_pos`, `set_vector` och `set_location` hela den berörda inställningen i minnet.

```calx
import calcite.configuration.{NamedLocation, Section, quote}

fn destination(settings: Section, name: String) -> NamedLocation? ! String {
    return try settings.get_location("gates.{quote(name)}")
}
```

`get_argb` läser en färg med opaciteten först, så `0x80ff0000` är en halvgenomskinlig röd färg. `get_uuid` läser ett UUID med eller utan bindestreck. `get_timestamp` läser datum och tid med förskjutning från UTC, till exempel `2027-01-05T18:00:00Z`, och ger millisekunder sedan 1970 precis som `now_millis` i `calcite.kit`. Utan förskjutning blir det fel. Skriv dem med `set_argb`, `set_uuid` och `set_timestamp`.

När föremålsregistren är tillgängliga läser `settings.get_item(ctx, "reward")` en hel stapel ur en SNBT-sträng. Innan `settings.set_item(ctx, "reward", item)` ändrar ögonblicksbilden kontrollerar den att stapeln bevaras när den skrivs och läses tillbaka. Båda anropen använder värdens föremålskontroller och begränsar SNBT-texten till 2 MiB. Inget av dem ändrar inventariet.

Om inställningen för föremålet saknas ger läsningen `none`. Fel av typen `String` anger sökvägen och vad som gick fel vid tolkningen eller valideringen. Gränsen på 64 nivåer med nästlade behållare gäller hela stapeln, inklusive roten och komponenterna.

```calx
import calcite.{RegionCtx}
import calcite.configuration.{Section}

fn set_reward_count(ctx: RegionCtx, settings: mut Section, path: String, count: i32) ! String {
    var item = try settings.get_item(ctx, path) else return
    item.set_amount(count)
    try settings.set_item(ctx, path, item)
}
```

`get_text` läser en textkomponent från en SNBT-sträng, skriven som för `/tellraw`. `set_text` sparar en komponent i sin helhet, med det som händer när man klickar på texten eller håller pekaren över den. I båda fallen kontrollerar värden att det är en komponent, och gränserna är desamma som för en stapel. Resultatet är NBT för anrop som `player_send`. Vanlig text behöver egna citattecken, som `goodbye` visar. För [markering](calling-the-host.md#ids-and-text) som `<gold>Hello` läser du en sträng och skickar den till `Text.parse`.

```toml
welcome = '{text:"Welcome back",color:"gold",hover_event:{action:"show_text",value:"Type /help"}}'
goodbye = '"See you soon"'
starter = ['{id:"minecraft:bread",count:16}', '{id:"minecraft:stone_pickaxe"}']
```

`get_items` och `get_texts` läser en lista med sådana strängar, och `set_items` och `set_texts` skriver en. Ett enda ogiltigt värde gör att hela anropet misslyckas. Felet anger vilket, till exempel `starter[1]` för det andra. `sections(path)` ger varje tabell i en lista med tabeller som ett avsnitt, och `set_sections` skriver tillbaka dem utan deras standardvärden.

`copy_to(mut target, replace)` för in ett avsnitts värden i ett annat, tabell för tabell. Med `false` behåller målet sina värden, och med `true` gäller de kopierade. En inställning med typ behålls eller ersätts alltid i sin helhet. Standardvärdena följer inte med. Vill du göra dem uttryckliga kopierar du avsnittet som `get_defaults()` ger.

För en sparad post eller ett meddelande ger `snapshot()` en `SectionSnapshot` med värdena som har angetts. Anropet misslyckas om ett värde inte skulle bevaras i TOML, till exempel den 30 februari, och posten förblir som den var. `section()` ger tillbaka värdena så att du kan läsa och ändra dem, utan standardvärden. Här går varje spelares egna val före inställningarna i filen.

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

## Inställningar med typ {#typed-settings}

Om en inställning kan innehålla olika saker sparar du typen med den. `set_typed` skriver en tabell med namnet på typen, och `typed` läser ett värde bara som den typen. Har filen en annan typ eller ingenting alls får du standardvärdet om det har rätt typ, annars `none`. `typed_or(path, fallback)` använder det angivna värdet i stället för konfigurationens standardvärde. Ett värde tas alltid i sin helhet, så standardvärden fyller inte i enskilda fält. Det gör däremot `write_defaults`, som lägger till varje nyckel som saknas i filen. Rätt `type` med ett ogiltigt fält ger ett fel.

| Typ | `type` i filen | Fält |
| --- | --- | --- |
| `SavedLocation` | `location` | `x`, `y` och `z`, och vid behov `world`, `yaw` och `pitch` |
| `Direction` | `direction` | `yaw` och `pitch` |
| `Vec3` | `vector` | `x`, `y` och `z` |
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

`capture(ctx, value)` skapar en `SavedLocation`, `PlayerRef` eller `SavedItem`, och `resolve(ctx)` hittar originalet igen: en inläst värld, en spelare som servern har sett eller ett föremål i registren. Finns det inte misslyckas `resolve`. `Direction.toward(vector)` och `vector()` omvandlar mellan vektorer och riktningar. Ett tomt `world` betyder ingen värld, så platsen ovan får världen 0. Behåll raden, för `write_defaults` fyller i ett `world` som saknas från standardvärdet. Exemplet placerar platsen i arenans värld.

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

För en egen typ implementerar du `Setting` med ett namn som börjar med din plugins id. `@toml` från `std.toml` skriver omvandlingen. `set_typed` läser tillbaka tabellen och misslyckas om något har gått förlorat.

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

## Serverns inställningar för att dölja malm {#server-ore-settings}

Begär `commands` och `ore_settings` i `plugin.toml` (`api_version = "1.68"`) och be ägaren [bevilja behörigheten uttryckligen](../guide/configuration.md#anti-xray). Låt bara administratörer använda kommandot. Använd `try ctx.ore_setting("hide-ores", "true")` i en kommandohanterare för en region, den globala instansen eller servern. Ange varje nyckel högst en gång per kommando.

`hide-ores` och `hide-ores-raycast` tar `true` eller `false`. `hide-ores-decoys` tar `false`, `veins`, `true` (samma som `veins`) eller `full`. `hide-ores-extra-blocks` tar upp till 64 registrerade block-id:n avgränsade med kommatecken, som `vault,trial_spawner`. En tom sträng tömmer listan. Gränsen är 4096 byte inklusive namnrymder.

Ett lyckat anrop köar ändringen. Om hanteraren slutförs utan fel eller felsvar sparar Calcite ändringarna tillsammans utanför ticktråden till nästa start. Kontrollera loggen för gamla och nya värden eller ett skrivfel.

En upprepad nyckel eller en pågående skrivning ger `conflict`. En ogiltig nyckel eller ett ogiltigt värde ger `bad_argument`, ett okänt block ger `not_found` och anrop utanför ett kommando, även vid kommandoförslag, ger `wrong_phase`. Vid inspelning, uppspelning och avstängning eller när skrivning är inaktiverad får du `denied`. Servern nekar ändringar av inställningar som styrs av miljövariabler och tvetydiga poster i filen.

## Datamappen {#the-data-folder}

En plugin som var en Java-plugin har sina filer i `plugins/<Name>/` och läser och skriver dem mitt i sin kod. Den kan fortsätta med båda. `data_folder` i `plugin.toml` anger en mapp i `plugins/`, och anropen nedan arbetar i den och svarar direkt, även i `on_load`:

```toml
id = "sethome"
version = "1.0.0"
api_version = "1.0"
capabilities = ["data_folder"]
data_folder = "SetHome"
```

En plugin som är skriven för Calcite klarar sig bättre med posterna och konfigurationen ovan, eller med [`async_file`](async-io.md), som inte håller upp ticken.

Namnet är 1 till 64 bokstäver, siffror, `_`, `-` och `.`, stavat som mappen heter. En plugin läses inte in om mappen tillhör en annan plugin eller innehåller en plugins källkod, oavsett stora och små bokstäver. Om två pluginer anger samma mapp läses ingen av dem in. Ta bort en av dem, eller lägg `data_folder` under `deny` för en av dem i `plugins/capabilities.toml`. Med `require-trusted-plugins=true` måste operatören bevilja behörigheten eller lita på pluginen. Calcite lägger en fil som heter `.calcite-owner` i mappen, med pluginens ID. Pluginen kan varken se eller ändra den. Konsolen säger en gång vilken mapp en plugin får.

En plugin läses inte heller in om `plugins/<id>/` har en annan plugins `.calcite-owner`, eftersom den skulle ta den pluginens filer för sin egen konfiguration och sitt eget datapaket. Flytta eller ta bort mappen. Ska den nya pluginen ha filerna tar du bara bort `.calcite-owner`.

`data_folder` kan också vara en lista, till exempel `["Vault", "Shop"]`, för en plugin som var flera Java-pluginer. Varje namn följer samma regler, och en sökväg börjar då med mappens namn: `Vault/config.yml`. `data_folder_rename` kan flytta en fil från en mapp till en annan. En loggrad som börjar med `[Vault] ` visas med det namnet i stället för pluginens id, och ett kommando kan ha en mapps namn framför sig: se [kommandon](commands-and-permissions.md).

| Anrop | Gör |
| --- | --- |
| `data_folder_read(path)` | Läser en hel fil på upp till 16 MiB. |
| `data_folder_read_part(path, from, length)` | Läser upp till 16 MiB av en fil från en byte och framåt, sedan 1.900. Färre byte, eller inga, vid slutet. För en fil över 16 MiB. |
| `data_folder_write(path, data)` | Ersätter eller skapar en fil på upp till 16 MiB. Innehållet skrivs bredvid filen och byter sedan namn över den, så en serverkrasch lämnar kvar den gamla filen eller den nya. |
| `data_folder_append(path, data)` | Lägger till i slutet av en fil, eller skapar den. |
| `data_folder_stat(path)` | En `DataFolderStat`: fil eller mapp, storlek och när den senast ändrades. |
| `data_folder_list(path)` | Namnen i en mapp, sorterade, med en nollbyte emellan. |
| `data_folder_make(path)` | Skapar en mapp och de som saknas på vägen. 1 om den skapades, 0 om den fanns. |
| `data_folder_remove(path)` | Tar bort en fil eller en tom mapp. |
| `data_folder_rename(from, to)` | Flyttar en fil eller mapp. En fil ersätter en fil. |
| `data_folder_space(path)` | En `DataFolderSpace`: hur stor disken är, hur mycket av den som är ledigt och hur mycket servern kan fylla. |
| `data_folder_set_modified(path, modified)` | Sätter när en fil eller mapp senast ändrades, i millisekunder sedan 1970. |

De fungerar i en region, i den globala instansen och i `NetCtx`. En sökväg är relativ till mappen, har `/` mellan namnen och är högst 512 byte. En tom sökväg är själva mappen, för `stat`, `list`, `make` och `space`. `write`, `append` och `rename` skapar inte mappen som en fil ska ligga i. När ett anrop misslyckas säger `last_error` varför, till exempel `plugins/SetHome/homes.yml: not found`:

| Status | När |
| --- | --- |
| `not_found` | Filen, eller en mapp på vägen dit, finns inte. |
| `denied` | Sökvägen lämnar mappen eller går genom en länk, systemet nekar, filen är skrivskyddad, eller så är det `plugin.toml` direkt i mappen. |
| `io_error` | Allt annat: en full disk, en mapp där det ska vara en fil, en mapp som inte är tom eller en fil över 16 MiB som läses hel. |
| `budget_exceeded` | Pluginen har gjort 4 096 anrop eller flyttat 64 MiB i den här ticken, eller så har ticken väntat 15 sekunder på pluginernas filer och [chunkar](calling-the-host.md), alla tillsammans. Det är mindre när `crash-hang-seconds` eller `max-tick-time` är under 25 sekunder. I `on_load` och `on_unload`, och i varje tick för en plugin med [`hold_tick`](capabilities-and-budgets.md), är gränsen 65 536 anrop och 1 GiB. Inläsning och avslutning har ingen tidsgräns medan servern startar och stannar. |

Sedan 1.900 säger `world_folder_stat(path)` och `world_folder_list(path)` detsamma om serverns världsmapp, för en plugin som letar efter världar där: `dimensions/minecraft/the_nether` är mappen för Nether. En öppen värld har sina mappar `region`, `entities`, `poi` och `data` innan något har sparats i dem. De ger namn, storlekar och tider, aldrig det som står i en fil, och utanför `dimensions` bara det som ligger direkt i världsmappen.

Med behörigheten `world_files` ser en plugin, till exempel en som gör säkerhetskopior, hela världsmappen och kan läsa den: `world_file_open(path)` ger ett nummer, `world_file_read(file, from, length, wait)` delar av filen, och `world_file_close(file)` släpper den. Det den läser är en kopia som servern gör, så en regionfil är hel hur lång tid pluginen än tar och vad som än sparas under tiden ([D3000](../../../../decisions/D3000.md)). Tills kopian finns ger en läsning `pending`, eller väntar på den med `wait`, som håller upp ticken. Varje fil är hel för sig. För en säkerhetskopia där alla filer är från samma ögonblick, använd `save-off` och `save-all flush` före och `save-on` efter. En plugin har högst 16 filer öppna. Kopiorna tar tillsammans högst 1 GiB, utom en som är öppen ensam, och lämnar alltid 1 GiB av disken ledig. Världens hemlighet för `seed-protection`, `worldgen_secret.dat`, visas inte: den som har den kan räkna ut var malmerna är. Spara själv en kopia av den med dina säkerhetskopior. En inspelning har hur många byte som lästes och deras kontrollsumma, inte innehållet, så en uppspelning som kommer till en läsning är inte längre densamma därifrån.

Servern väntar på disken, som Paper gör, så en långsam disk ger en långsam tick. Pluginen belastas inte för den tiden: den räknas inte mot dess [budgetar](capabilities-and-budgets.md#what-a-budget-measures) och kan inte få ett anrop att fallera.

Det ett anrop skriver finns kvar även om anropet sedan misslyckas. Medan en [omladdning](reloading.md) läser in en ny version, eller den nya processen i en hot restart är på prov, hålls ändringarna i minnet, där pluginens egna anrop ser dem. De skrivs när versionen har tagit över. En inspelning sparar vad varje anrop gav, även filinnehåll utom det i en världs filer, och en uppspelning varken läser eller skriver något.

Om mappen heter som pluginens eget id, oavsett stora och små bokstäver, läses inget datapaket från `plugins/<id>/data/`.

Sedan 1.900 ger samma behörighet en plugin SQLite-databaser i datamappen, som den `homes.db` den hade på Paper, med [databasanropen](api/database.md). De är till för kod som har med sig en egen databasdrivrutin: en plugin skriven för Calcite har mer nytta av [`async_sql`](async-io.md). De följer mappens regler för sökvägar och dess gränser för byte och tid, men räknas inte bland anropen. En sats som fortfarande körs när tickens tid är slut avbryts med SQLites `interrupted`, och en i `on_load` eller `on_unload` medan servern startar eller stannar har 10 minuter. Ett anrop med `later` håller upp ticken i högst 5 ms, som alla plugins delar på, och fortsätter sedan utanför den. SQLite skriver filen själv, så det en ny version ändrar medan den läses in eller är på prov hålls inte i minnet: det står i filen direkt, även om den versionen inte tar över. Den gamla versionens databaser stängs när den nya tar över.

| Anrop | Gör |
| --- | --- |
| `database_open(path, flags)` | Öppnar en fil, eller en databas i minnet när sökvägen är tom. |
| `database_run(database, sql, later)` | Kör alla satser i texten, utan att ge deras rader. |
| `database_prepare(database, sql)` | Kompilerar en sats och säger vilka parametrar och kolumner den har. |
| `database_step(statement, start, values, most, later)` | Kör en sats vidare och ger dess nästa rader. |
| `database_result(call, wait)` | Ger svaret på ett anrop som fortsatte utanför ticken. |
| `database_columns(statement)` | Säger vilken tabell och typ varje kolumn har. |
| `database_reset(statement, drop)` | Låter en sats börja om, eller tar bort den. |
| `database_set(database, setting, value)` | Bestämmer hur länge den väntar på ett lås, eller en av SQLites gränser, eller stoppar det som pågår. |
| `database_copy(database, name, path, restore)` | Kopierar en databas till en fil, eller en fil över den. |
| `database_close(database)` | Stänger en databas. |

Plugindata är skild från var världens chunkar förvaras. En plugin kan också lagra chunkarna i världar som skapats med `world_create`: se [skapa världar](worlds-and-blocks.md#storage) och [kontraktet för leverantörer av världslagring](../../../../../docs/plugins/STORAGE.md) (på engelska).

Referens: [data](api/data.md), [config](api/config.md), [datamapp](api/data_folder.md).
