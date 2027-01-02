---
title: Kommandon och behörigheter
description: Registrera kommandon med @command, läsa deras argument, svara och begränsa dem med behörighetsnoder.
---

# Kommandon och behörigheter

En plugin registrerar sina kommandon medan den laddas. Värden slår ihop dem med vanillas Brigadier-träd, så att klienter kompletterar och kontrollerar deras argument som de gör med vanillas. Ett kommando kan kräva en behörighetsnod: en spelare utan noden får inte kommandot skickat och kan inte köra det. En plugin registrerar också sina noder vid laddningen, var och en med vem som har den som standard.

## Exempel {#example}

`/ping` visar en spelares latens. Alla får kontrollera sin egen, och operatörer på nivå 2 och uppåt får kontrollera vems som helst. Konsolen och RCON kan också köra det, med en namngiven spelare.

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "pinger", name: "Pinger", version: "0.1.0")
pub struct Pinger {
    use_ping: UsePing
    others: PingOthers
    ping: Ping
}

@permission("pinger.use")
pub struct UsePing {}

@permission("pinger.others", default: Access.Op, level: 2)
pub struct PingOthers {}

@command("ping", requires: "pinger.use")
pub fn ping(ctx: GlobalCtx, src: Source, target: Player?) -> Text ! Text {
    var who = src.player()
    if let t = target {
        if let me = src.player() {
            if t.raw != me.raw and not (try PingOthers.check(ctx, me)) {
                fail Text.plain("You can only check your own ping.")
            }
        }
        who = some(t)
    }
    let p = who else fail Text.plain("Name a player.")
    let name = try ctx.player_name(p)
    for info in try ctx.server_players() {
        if info.player == p.raw {
            return Text.plain("{name}: {info.ping_ms} ms")
        }
    }
    fail Text.plain("{name} isn't online.")
}
```

Pluginen begär behörigheten `commands` i `plugin.toml`, som beviljas på begäran.

## Kommandon med @command {#commands-with-command}

`@command("name")` sätts på en funktion och registrerar den som `/name` när pluginen laddas. Dess parametrar anger hur den körs:

- Den första är kontexten. Med `ctx: RegionCtx` kör bara spelare den, i regionen de befinner sig i. Med `ctx: GlobalCtx` körs den i den globala instansen, och konsolen och RCON kan köra den liksom spelare. Med `ctx: ServerCtx` körs den i serveromfånget för en plugin som beviljats `whole_world`, och både spelare, konsolen och RCON kan köra den.
- En valfri `src: Source` därefter anger vem som körde den: `Source.Player(p)`, `Source.Console` eller `Source.Rcon`. `src.player()` ger spelaren, om en spelare körde den.
- Resten är kommandots argument, i ordning. Ett argument vars typ är valfri (`Player?`) eller som har ett standardvärde får utelämnas, och varje argument efter det måste också vara valfritt.
- `requires: "node"` namnger behörighetsnoden som den kräver, och `aliases: "a, b"` registrerar samma kommando under andra namn.
- Ett namn eller alias kan bestå av upp till åtta ord. `@command("trip show", aliases: "journey show, routes", help: "Show a trip.")` registrerar tre sökvägar med samma funktion, argument, förslag och behörighet. `/help trip show` visar bara texten om avsändaren får köra kommandot.
- `@command` kontrollerar hjälptexten när pluginen byggs. Värden kontrollerar den när kommandot registreras.

Funktionen returnerar ingenting eller en `Text`, som avsändaren ser som svaret. Den misslyckas med en `Text`, som avsändaren ser i rött. Ett misslyckat värdanrop inuti den, vidareskickat med `try`, visas som "the server refused it" med statusens namn.

Varje kommando nås som `/<plugin>:<name>`, och som `/<name>` om inte vanilla eller Calcite har det namnet eller en plugin tidigare i plugin-id-ordning tog det.

## Argument {#arguments}

Varje parameters typ väljer dess Brigadier-tolk, så att klienten kontrollerar argumentet innan det skickas:

| Typ | Tolk | Läser |
| --- | --- | --- |
| `bool` | `bool` | `true` eller `false` |
| `i32`, `i64` | `integer`, `long` | Ett heltal |
| `f32`, `f64` | `float`, `double` | Ett tal |
| `String` | `word` | Ett ord |
| `Phrase` | `quoted_string` | Ett ord, eller en fras inom citattecken |
| `Greedy` | `greedy_string` | Resten av raden |
| `Player` | `entity`, en spelare | Ett spelarnamn eller en selektor, som ges till pluginen som spelarens handtag. En som inte matchar någon spelare misslyckas som vanillas gör |
| `BlockPos`, `Vec3` | `block_pos`, `vec3` | Koordinater, där relativa löses mot avsändaren |
| `Uuid` | `uuid` | Ett UUID |
| En typ med `Argument` | `word`, `quoted_string` eller `greedy_string` | Text som pluginen tolkar, med förslag som den ger |

En typ som pluginen själv har implementerar `Argument`: `READS` (`"word"`, `"phrase"` eller `"greedy"`), `parse_arg(raw)`, som returnerar värdet eller varför texten inte är ett, och `suggest_arg(partial)`, som returnerar kompletteringar för det som spelaren har skrivit hittills. Klienter ber servern om de kompletteringarna medan spelaren skriver, och pluginens kommando anropas med begäran i stället för att köras.

`@command` skriver koden som läser argumenten. En plugin som registrerar kommandon själv, som Homes-exemplet gör för att föreslå varje spelares egna hem, läser dem med de här hjälpfunktionerna i SDK:n:

| Hjälpfunktion | Gör |
| --- | --- |
| `CommandInput.read(data)` | Läser ett kommandoanrops indata: `command` (namnet det registrerades under), `label` (namnet som det skrevs, till exempel `shop:balance`), `path` (alla ord i dess sökväg), `sender` (en `Source`), `args` efter namn, och `suggest`, argumentet och den partiella texten i en kompletteringsbegäran. |
| `arg_text(cmd, name)` | Ett `String`-argument, eller ett pluginarguments råa text. |
| `arg_value<T>(cmd, name)` | Ett argument läst som `T`, som `i32`, `BlockPos` eller `Greedy`. |
| `arg_player(cmd, name)` | Ett `Player`-argument. |
| `arg_parsed<T>(cmd, name)` | Ett pluginargument, läst av `T.parse_arg`. |
| `need(value, name)` | Värdet, eller felet "missing argument" för ett obligatoriskt som saknas. |
| `reply(ctx, text, failure)` | Skickar `text` till avsändaren, i rött när `failure` är true. |
| `suggest(ctx, options)` | Besvarar en kompletteringsbegäran. De första 1000 alternativen skickas och ersätter hela argumentet. För att komplettera ett senare ord i ett `greedy`-argument sätter du resultatet till ett compound med `options` och `from`, antalet UTF-16-enheter före det ordet. Ett alternativ där kan självt vara ett compound med sin `text`, ett `tooltip`, som är en textkomponent, och ett `number` som det sorteras efter. |
| `command_spec(path, args, optional_from, permission, scope, replace)` | Bygger specen som `command_register` tar; `replace` är valfri och tar, när den är true, `/<name>` från vanilla, som nyckeln nedan. `arg_spec` bygger varje argument. |
| `command_spec(path, args, optional_from, permission, scope, replace, help)` | Bygger specen som `command_register` tar; `replace` är valfri och tar, när den är true, `/<name>` från vanilla, som nyckeln nedan. `arg_spec` bygger varje argument. |

`arg_`-hjälpfunktionerna returnerar `none` för ett argument som inte angavs, och misslyckas med en `Text` för ett som inte går att läsa som typen.

### Välja tolk {#choosing-a-parser}

Använd `parsers` i `@command` för att välja tolk efter parameternamn. Skilj paren `name=parser` åt med kommatecken. Ange varje parameter högst en gång och använd typen i tabellen. Alias använder samma tolkar.

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{DoubleRange, IntRange, Text}

@plugin(id: "surveyor")
pub struct Surveyor {
    measure: Measure
}

@command("measure", aliases: "sample", parsers: "delay=time, levels=int_range, size=float_range, anchor=entity_anchor")
pub fn measure(_ctx: GlobalCtx, delay: i32, levels: IntRange, size: DoubleRange, anchor: String = "feet") -> Text {
    return Text.plain("{delay} ticks {levels.contains(4)} {size.contains(1.125)} {anchor}")
}
```

Kommandot `/measure 1.25s 2..4 1..2 eyes` ger svaret `25 ticks true true eyes`. Aliaset `/sample 0 4 ..1.125` använder standardvärdet `feet`.

| Typ | Tolk | Indata och resultat |
| --- | --- | --- |
| `i32` | `time` | Tick med `t` eller utan suffix, sekunder med `s` (20 tick) och dagar med `d` (24000 tick). |
| `IntRange` | `int_range` | Heltalsintervall med inkluderade gränsvärden av typen `i32?`. |
| `DoubleRange` | `float_range` | Decimaltalsintervall med inkluderade gränsvärden av typen `f64?`. |
| `String` | `entity_anchor` | `feet`, `eyes` |
| `String` | `heightmap` | `world_surface`, `ocean_floor`, `motion_blocking`, `motion_blocking_no_leaves` |
| `String` | `template_mirror` | `none`, `left_right`, `front_back` |
| `String` | `template_rotation` | `none`, `clockwise_90`, `180`, `counterclockwise_90` |
| `String` | `objective_criteria` | Ett kriterium som `dummy` eller en giltig statistikpost som `minecraft.mined:minecraft.stone`. |
| `i32` | `team_color` | Färgnamn i ID-ordning från 0 till 15 (`black`, `dark_blue`, `dark_green`, `dark_aqua`, `dark_red`, `dark_purple`, `gold`, `gray`, `dark_gray`, `blue`, `green`, `aqua`, `red`, `light_purple`, `yellow`, `white`) |
| `i32` | `scoreboard_slot` | `list` ger 0, `sidebar` ger 1 och `below_name` ger 2. För `sidebar.team.<color>` är värdet färgens ID plus 3. `sidebar.team.gold` ger 9. |

I `CommandInput.args` motsvaras `i32` och `String` av `Tag.Int` respektive `Tag.String`. Varje intervall är en `Tag.Compound` där `min` och `max` har typen `Tag.Int` för heltal eller `Tag.Double` för decimaltal. Ett enda värde anger båda gränserna. `2..` utelämnar den övre gränsen och `..4` den nedre. En utelämnad gräns läses som `none`. Om båda gränserna saknas eller står i fel ordning uppstår ett fel.

### Specen {#the-spec}

Använd en sammansatt NBT-tagg för mer exakta argumentregler, till exempel gränser för tal.

| Nyckel | Innehåller |
| --- | --- |
| `path` | En lista med kommandots literala ord, 1 till 8. Det första får börja med ett `/`, vilket ger ett kommando som `//set`. |
| `args` | En lista med dess argument, upp till 16. |
| `optional_from` | Index för det första argumentet som får utelämnas, eller antalet argument om inget får det. |
| `permission` | Noden som det kräver, eller en tom sträng. |
| `scope` | `"region"` för bara spelare, i deras region, `"global"` för den globala instansen, även för konsolen och RCON, eller `"live"` för samma sak i pluginens [liveinstans](live-instance.md#the-calls-it-gets). |
| `replace` | En bool för en plugin med `whole_world`: ta `/<name>` fast vanilla har namnet, som en Bukkit-plugins kommando gör. Vanillas heter då `/minecraft:<name>`, och funktioner behåller det som förut. |
| `replace_calcite` | Samma sak för ett av Calcites egna namn, som `/health`. Calcites heter då `/calcite:<name>`, och loggen säger till en gång. |
| `blocks` | En bool: kommandoblock och gruvvagnar med ett kommandoblock kör också kommandot, med scope `"global"`. `CommandInput.block` säger vilket det var, och `sender` är `Source.Console`. Tar kommandot namnet på ett av spelets kör kommandoblock också pluginens under det namnet, och spelets efter `minecraft:`. Utan `blocks` är namnet fortfarande spelets där. `block.name` är namnet det går under: namnet det har fått, `@` om det inte har något, eller namnet på entiteten som `execute as` kör kommandot som. |
| `alias` | En bool: namnet är bara ett annat namn på ett kommando. Heter ett annat plugins kommando så får det `/<name>`, oavsett vilket som kommer först. |
| `qualified_only` | En bool: kommandot är bara `/<plugin>:<name>`. `/<name>` stannar hos det andra som heter så, eller är ett okänt kommando. Med `replace` är vanilla-kommandot med det namnet bara `/minecraft:<name>`. |
| `namespace` | En av pluginens [datamappar](data-and-config.md) med små bokstäver, till exempel `shop`: kommandot är då `/shop:<name>` i stället för `/<plugin>:<name>`. Kommandon med samma `path` och olika `namespace` är olika kommandon, och det första får det korta namnet. Kräver behörigheten `data_folder`. Med `whole_world` kan det också vara vilket annat ord som helst, men inte `minecraft`, `calcite` eller ett annat plugins ID eller mapp. |
| `help` | Valfri oformaterad text för `/help` på upp till åtta rader och 2048 byte i UTF-8. Av styrtecknen i C0 och C1 är bara radmatningen LF tillåten. Tabbar, DEL och paragraftecknet (`U+00A7`) som inleder färgkoder är förbjudna. |

Ett kommandoanrop som returnerar `COMMAND_ANSWER_UNKNOWN` säger att kommandot inte finns för avsändaren, som får serverns eget svar på ett okänt kommando.

Varje argument har ett `name`, en `parser`, valfria `props` och, med `suggest: "ask_server"`, kompletteringar från pluginen. Tolkarna är vanillas: `angle`, `block_pos`, `block_state`, `bool`, `column_pos`, `component`, `dimension`, `double`, `entity`, `entity_anchor`, `float`, `float_range`, `game_profile`, `gamemode`, `greedy_string`, `heightmap`, `hex_color`, `int_range`, `integer`, `item_stack`, `long`, `message`, `nbt_compound_tag`, `nbt_tag`, `objective`, `objective_criteria`, `pattern`, `quoted_string`, `resource`, `resource_location`, `rotation`, `scoreboard_slot`, `swizzle`, `team`, `team_color`, `template_mirror`, `template_rotation`, `time`, `uuid`, `vec2`, `vec3` och `word`.

`props` beror på tolken:

- `integer`, `long`, `float` och `double` tar `min` och `max`, av tolkens egen typ. Båda måste vara ändliga, och `min` får inte vara större än `max`. Klienten nekar ett tal utanför dem innan det skickas.
- `time` räknar om till tick och avrundar till närmaste heltal. Mitt emellan två heltal väljs det större. Därefter kontrolleras gränserna `min` och `max` i `props`. Båda ingår i intervallet och har typen `i32` med tecken. De måste ligga inom `-2147483648..2147483647`. Standardintervallet är `0..2147483647`. För att tillåta −20 till 200 tick importerar du `time_arg` från `calcite.kit` och skickar `[time_arg("delay", -20, some(200))]` som `args` till `command_spec`.
- `entity` tar byte-värdena `single` (bara en träff) och `players` (bara spelare).
- `resource` tar `registry`, registret som id:t måste finnas i.
- `pattern` kontrollerar `props.pattern` på klienten och servern. Det valfria fältet `props.error` tar text med formatering på upp till 256 byte i UTF-8. SDK-funktionen `pattern_arg(name, pattern, error, ask_server)` tar en `Text` eller `none` och begär som standard inga förslag. Klienten och servern visar `props.error` när inget matchar i början av argumentet. Om bara den första delen matchar, som i `vault:main!`, visar de Minecrafts eget meddelande om ett saknat mellanslag. Läs träffen med `arg_text` eller konvertera den med `arg_parsed<T>`. Svara på förfrågningar om förslag innan du tolkar ofullständiga indata.

  Både mönstret och den längsta träffen får ha upp till 128 ASCII-tecken. Använd bokstäver, siffror, `_`, `-`, `:`, `/` och `#`. En klass `[...]` tillåter även `.` och stigande intervall inom `a-z`, `A-Z` eller `0-9`. Sätt ett bokstavligt bindestreck sist i klassen. Upprepa ett tecken eller en klass med `{n}` eller `{min,max}` med positiva decimaltal utan inledande nollor, där `min` är högst `max`. Efter en variabel upprepning får nästa tecken eller klass inte ha några gemensamma tecken med den. Exempelvis godtar `[a-z0-9_.-]{1,16}:[a-z0-9_./-]{1,64}` värdet `vault:main/blue-2.0`.

Den här delen registrerar `/kit give <player> <count>`, med ett antal från 1 till 64:

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.kit.{Part, arg_spec, command_spec}
import std.nbt.{Tag}

pub struct KitCommand {}

impl Part for KitCommand {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        var who = LinkedMap<String, Tag>()
        who.insert(String("single"), Tag.Byte(1))
        who.insert(String("players"), Tag.Byte(1))
        var limits = LinkedMap<String, Tag>()
        limits.insert(String("min"), Tag.Int(1))
        limits.insert(String("max"), Tag.Int(64))
        let args: List<Tag> = [arg_spec("player", String("entity"), who, false), arg_spec("count", String("integer"), limits, false)]
        _ = try ctx.command_register(command_spec(["kit", "give"], args, 2, String("kits.give"), "region"))
    }
}
```

Dess `part_call` hanterar sedan anropet, som i Homes-exemplet. `CommandInput.read` ger alla ord i sökvägen i `path`, så att kommandon med samma första ord går att skilja åt. `command` är bara det första ordet. En äldre server skickar inget mer än det, och då har `path` ett enda ord. Jämför i så fall anropets `target` med handtaget som `command_register` returnerade.

Ett kommando som registrerats med sökvägen `["/set"]`, eller med `@command("/set")`, är `//set` i chatten och `/<plugin>:/set` med pluginens id. Konsolen och RCON tar bort ett `/` i början av en rad, så där är det också `//set`. En rad i en funktionsfil kan inte börja med `/`, så skriv `<plugin>:/set` där. `command_run_console` använder raden som den är, så där är det `/set`. En äldre server avvisar ett sådant namn med `bad_layout`.

### Ett argument för sig {#one-argument-by-itself}

En plugin med `whole_world` som läser sina kommandon med egen kod kan låta servern titta på ett argument. Den registrerar kommandot med en `greedy_string` och frågar `argument_look` om varje del av raden. Servern svarar med tolkarna och kompletteringarna för sina egna kommandon, så en väljare, ett block eller ett föremål läses som i vanilla, med samma fel. Det här hittar spelarna som en väljare pekar ut:

```calx
import calcite.{AbiError, Entity, ServerCtx}
import calcite.kit.{to_bytes}
import std.nbt.{Tag, decode_any}

pub fn players_at(ctx: ServerCtx, who: Entity, line: String, at: i32) -> List<Entity> ! AbiError {
    var props = LinkedMap<String, Tag>()
    props.insert(String("players"), Tag.Byte(1))
    var by = LinkedMap<String, Tag>()
    by.insert(String("entity"), Tag.Long(i64.wrap(who.raw)))
    by.insert(String("selectors"), Tag.Byte(1))
    var ask = LinkedMap<String, Tag>()
    ask.insert(String("do"), Tag.String(String("find")))
    ask.insert(String("type"), Tag.String(String("entity")))
    ask.insert(String("props"), Tag.Compound(props))
    ask.insert(String("text"), Tag.String(line.copy()))
    ask.insert(String("at"), Tag.Int(at))
    ask.insert(String("by"), Tag.Compound(by))
    let bytes = try ctx.argument_look(to_bytes(Tag.Compound(ask)))
    var start: usize = 0
    let ok(said) = decode_any(bytes, mut start) else return []
    let Tag.LongArray(found) = said.get("found") ?? Tag.End else return []
    return found.map(|raw| Entity { raw: u64.wrap(raw) })
}
```

Frågan är ett NBT-compound:

| Nyckel | Innehåller |
| --- | --- |
| `do` | `read`, `suggest`, `find` eller `test`. |
| `type` | Argumentets typ: alla vanilla har utom `score_holder`, till exempel `entity` eller `block_predicate`. Brigadiers texter heter `word`, `quoted_string` och `greedy_string`. |
| `props` | Det typen tar, som i en spec. `vec3` och `vec2` tar också byten `center`, 0 för att låta heltal vara som de är och inte flytta dem till mitten av blocket. `time` tar `min`. |
| `text` | Raden, upp till 32 767 UTF-16-enheter. |
| `at` | Var i `text` argumentet börjar, 0 om den utelämnas. |
| `by` | Ett compound med vem som frågar: `entity`, handtaget till en entitet; `world`, `pos` och `turn` (yaw och pitch) om det inte är där entiteten är; och byten `selectors`, 1 om de får använda väljare som `@a`. Servern kontrollerar ingen behörighet för det, så kontrollera den först. Utan `by` är det konsolen, utan väljare. |
| `world`, `pos` | Blocket som ett `block_predicate` prövas på. |
| `item` | Stapeln som ett `item_predicate` prövas på. |
| `about` | Handtaget till entiteten som `*` i poängen i en `component` står för. |

Svaret är också ett compound:

| `do` | Svar |
| --- | --- |
| `read` | `end`, var i `text` argumentet slutar, och `value`, det som står där. Ett argument som pekar ut något som måste hittas har inget `value`. |
| `suggest` | `options`, var och en med sin `text`, ett `tooltip` om den har ett och ett `number` om den är ett tal, och `start` och `end`, den del av `text` som de ersätter. De första 16 384 är med. Finns det fler säger `total` hur många. |
| `find` | `found`: handtagen till entiteterna som en väljare plockar ut, `uuid` och `name` för varje spelare i en `game_profile`, platsen som koordinater pekar på, yaw och pitch för en `rotation`, talet för en `angle`, namnet på en `function` eller namnen på alla i en tagg, texten i ett `message` med namnen som väljarna i det plockar ut, eller en `component` där väljarna, poängen och NBT-datan är utbytta mot det de visar. |
| `test` | `passed`: 1, 0, eller -1 för ett block i en chunk som inte är inläst. |

Går argumentet inte att läsa, eller finns inte den enda entitet det ska peka ut, har svaret bara `error`, vanillas meddelande som en textkomponent, och `cursor`, platsen i `text` eller -1 för ingen. Platser räknas i UTF-16-enheter, som i Brigadier.

### Det en spelare får se {#what-a-player-is-shown}

En klient kompletterar och kontrollerar ett kommando utifrån det kommandoträd som servern skickar den. En plugin som tar en `greedy_string` och läser raden själv kan ändå visa klienten kommandots egentliga argument. Varje gång en spelares klient ska få kommandona utlöses `"commands_sent"` med `trees`, en lista som är tom från början. Lägg till ett compound för varje kommando som ska visas på ett annat sätt, och behåll det som andra plugins har lagt till:

| Nyckel | Innehåller |
| --- | --- |
| `commands` | En lista med handtagen som `command_register` returnerade för kommandona. Ett träd vars noder har `names` behöver ingen. |
| `nodes` | En lista med trädets noder, med själva kommandot först. Är den tom får spelaren inte se kommandot. |

En nod är ett compound:

| Nyckel | Innehåller |
| --- | --- |
| `name` | Ordet, eller argumentets namn. |
| `parser`, `props` | Ett arguments typ och det den tar, som i `argument_look`. `pattern`, `score_holder` och typerna för byte, platskällor och talkällor kan inte visas. En nod utan `parser` är ett ord. |
| `suggest` | `ask_server` för att pluginen ska komplettera argumentet, som i en spec. |
| `runs` | Byten 1 om kommandot kan sluta här. |
| `restricted` | Byten 1 om vissa spelare inte får använda det. Klienten frågar då innan ett klick i chatten kör det. |
| `children` | Indexen i `nodes` för de noder som kan följa. |
| `redirect` | Index för den nod vars barn följer efter den här, eller -1 för alla kommandon som finns, som efter `execute run`. |
| `names` | Namnen på de kommandon som ett ord visas som, så som de står i händelsens `commands`. De kan vara vems som helst. Ett namn som ingen har visas också, men kan inte köras. |
| `adds` | Byten 1 för att lägga nodens `children` bredvid det som kommandona redan har, i stället för att ersätta det. |

Servern läser fortfarande kommandot som det registrerades, så det här avgör inte vem som får köra det. Ett träd som ingen klient kan använda, till exempel ett som går i cirkel eller har en parser som inte finns, utelämnas med en varning i loggen. Spelaren ser då de argument som kommandot registrerades med. Alla träd för en spelare kan ha 8 192 noder tillsammans.

## Behörighetsnoder {#permission-nodes}

`@permission("node")` sätts på en tom struct och registrerar noden vid laddningen. Structen får `node()` och `check(ctx, player)`, som anropar `permission_check`. En nod är 1 till 128 byte gemena bokstäver, siffror, `_` och `-`, i delar åtskilda av punkter, som `homes.use` eller `homes.admin.reload`.

Vem som har en nod som standard är en `PermissionDefault`:

| `@permission` | `PermissionDefault` | Vem som har den |
| --- | --- | --- |
| `default: Access.Everyone` (standard) | `everyone` | Varje spelare. |
| `default: Access.Op, level: n` | `op_level_1` till `op_level_4` | Operatörer på nivå `n` och uppåt. `level` är 1 om inget annat anges. |
| `default: Access.Nobody` | `nobody` | Ingen, tills en behörighetsleverantör beviljar den. |
| Endast `permission_register` | `not_op` | Alla spelare som inte är operatörer. |

En plugin som gör anspråk på behörighetsleverantören kan bevilja eller neka vilken nod som helst för vilken spelare som helst. Med `require-trusted-plugins=true` räknas en behörighetsleverantörs ja till ett av Minecrafts kommandon bara om pluginen också har `session_op`, medan ett nej alltid räknas. Där den inte har någon åsikt gäller standardvärdet. Se [Leverantörer](providers.md). En nod som ingen plugin registrerat innehas bara av operatörer på nivå 4. En leverantör som tillåter Minecrafts kommandon bör be om `session_op` i sin `plugin.toml`.

Ett kommando med `requires` utelämnas ur trädet som skickas till varje spelare som saknar noden, och de kan inte köra det. När det som en spelare får använda ändras, för att en nod registreras, en plugin laddas eller laddas ur, en behörighetsleverantör säger det med `permission_invalidate`, eller spelarens operatörsnivå ändras, skickar servern ett nytt träd till hen. En leverantör vars svar beror på var spelaren är eller på tiden anropar den även när svaren ändras. Annars räknas trädet ut på nytt först efter 30 sekunder. När ett kommando körs eller kompletteras frågas leverantören alltid på nytt. Konsolen och RCON kan köra varje globalt kommando, oavsett dess nod, och inget regionkommando.

Svar cachas i varje region resten av ticken, så att kontrollera samma nod för samma spelare igen är billigt.

### Minecrafts kommandon {#minecrafts-commands}

Med `player_set_permissions` kan en plugin som har `player_admin` även ge spelare Minecrafts egna kommandon, och ta ifrån dem de kommandon som alla har. Noderna heter som i Paper: `minecraft.command.` och kommandot, till exempel `minecraft.command.time`. Det gäller även `minecraft.command.op`: den som får den kan köra `/op` och göra sig själv till operatör. Ge bara `player_admin` till pluginer som du litar på med det. Som standard räcker `player_admin` för alla kommandon, som på Paper. Med `require-trusted-plugins=true` räknas en nod för ett av Minecrafts kommandon, eller `minecraft.commandblock`, som satts till true bara om den kommer från en plugin som också har `session_op`. Att ta ifrån någon ett kommando kräver även då bara `player_admin`, och loggen säger en gång vilken plugin som behöver tilldelningen.

- Ett kommando som kräver en operatörsnivå är för spelare med nivån eller noden. En operatör förlorar ingenting när noden tas bort.
- `/me`, `/msg`, `/teammsg`, `/random`, `/trigger`, `/help` och `/list` kräver ingen nivå. När en plugin säger något om deras nod avgör noden ensam, även för operatörer. `/tell` och `/w` följer `minecraft.command.msg`, och `/help` följer `bukkit.command.help`.
- Efter `execute run` behöver ett kommando sin egen nod. Selektorer som `@a` kräver `minecraft.command.selector`.
- Några få andra noder räknas också, för spelare utan nivån: `minecraft.commandblock` för att ändra och förstöra kommandoblock i kreativt läge, `minecraft.debugstick` för felsökningspinnen där, `minecraft.debugstick.always` för att använda den i alla lägen och `minecraft.nbt.place` för att placera en monsterframkallare med dess data. `minecraft.nbt.copy` gäller att plocka ett block med dess data, vilket alla kan tills det tas ifrån dem. `minecraft.admin.command_feedback` avgör ensam vem som får veta vilka kommandon andra kör.

En spelare som ingen plugin säger något om har de kommandon som operatörsnivån ger. Det en plugin säger gäller från nästa kommando som spelaren skriver. Klienten får inte sina kommandon på nytt för det: det gör [handlingen](entities.md#acts) `commands`.

## Anrop {#calls}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `command_register(spec)` | Registrerar ett kommando från en NBT-spec: dess literala sökväg, dess argument med deras tolkar, det första valfria argumentet, dess behörighetsnod och dess omfång. Returnerar kommandots handtag. `@command` anropar det. Global instans, bara i laddningsfasen. Kräver `commands`. | `bad_layout` för en spec som inte går att läsa, med orsaken i serverloggen: en sökväg med fler än 8 ord, ett ord som inte är 1 till 64 byte eller som har ett mellanslag, ett styrtecken, ett `:` eller en bokstav från `A` till `Z` i sig, fler än 16 argument, två argument med samma namn, ett `message`-argument vars namn är över 16 tecken, gränser som inte passar tolken, eller en tolk som en plugins kommando inte kan använda. `conflict` för en sökväg som pluginen redan registrerat, eller en literal och ett argument med samma namn på ett ställe. `bad_argument` för ett plugin-id med en `.`, som inte kan inleda ett kommando. `missing_capability` när `replace` är true för en plugin utan `whole_world`. `wrong_phase` efter laddningen. |
| `command_reply(text, failure)` | Svarar den som körde det aktuella kommandot, i rött när `failure` är true. `text` är en NBT-textkomponent. Svar skickas i ordning när anropet returnerar, och kastas om det misslyckas. Region, global instans, server och live. | `bad_argument` om `text` inte är en textkomponent eller är över 1 MiB. `budget_exceeded` när anropets köade ändringar passerar 8 MiB. |
| `command_run_console(line)` | Ställer ett kommando, utan `/`, i kö för att köras som konsolen vid barriären. Kommandon som köats av ett misslyckat återanrop kastas. Begärs det i `"player_quit"` körs det medan spelaren fortfarande är kvar, och det som det gör med spelaren sparas. Global instans, server och live. Kräver `console`, som kör vilket kommando som helst, så med `require-trusted-plugins=true` måste en operatör [bevilja den](capabilities-and-budgets.md#capabilities) eller lita på pluginen. | `bad_argument` för en tom rad eller en som innehåller en radbrytning; `budget_exceeded` när anropet får slut på effektbytes. |
| `command_add(spec)` | Registrerar ett kommando efter att pluginen har lästs in, med specen som `command_register` tar. Spelarna har det senast nästa tick. Ett misslyckat återanrop registrerar inget. Global instans. | Som `command_register`, och `budget_exceeded` över 4096 kommandon. |
| `command_remove(command)` | Tar tillbaka ett kommando som pluginen har registrerat. Global instans. | `stale_handle` för ett som den inte har. |
| `argument_look(ask)` | Läser, kompletterar, hittar eller prövar [ett argument för sig](#one-argument-by-itself), som serverns egna kommandon gör. Det ändrar ingenting. Bara i serveromfånget. | `bad_argument` för en fråga eller en typ som inte finns, eller en `at` som inte är i texten. `stale_handle` för en entitet eller en värld som är borta. `budget_exceeded` för en text på över 32 767 UTF-16-enheter, eller en väljare som plockar ut fler än 65 536 entiteter. `wrong_phase` när servern är mitt i något och inte kan se sig omkring. `unsupported` för en native plugin som ber om `find` av en `game_profile`, eftersom Mojang kan behöva tillfrågas. |
| `command_names()` | Namnen på alla kommandon, serverns egna och pluginens, som en NBT-lista med strängar. Ett plugins kommando finns också med efter sin namnrymd, `<namnrymd>:<namn>`. Region, global instans och nät. | `wrong_phase` under laddningen. |
| `player_run_command(player, line)` | Ställer ett kommando, utan `/`, i kö för att köras som spelaren vid barriären, som om spelaren hade skrivit det, men utan `"command_preprocess"`. Spelaren har behörigheterna från när det begärdes, även om samma anrop tar tillbaka dem. Region eller global instans. Kräver `player_admin`. | `bad_argument` för en tom rad eller en med radbrytning. `stale_handle` för en spelare som är borta. |
| `command_run_now(from, line)` | Kör ett kommando innan den returnerar, som konsolen, en entitet eller ett kommandoblock, och ger tillbaka vad som kom av det. Medan ett kommando körs, som i en hanterare för `@command` eller för en händelse som kommandot utlöste, går det i stället in i det kommandots kö, som i spelet, och körs när anropet är över: svaret har då `later` med `command`. Där det inte går, till exempel när en plugin lyssnar på något som kommandot utlöser, läggs det i kö som ovan och svaret har `later` med orsaken. En rad som inte kan läsas körs inte, och svaret har `fault` med vad som är fel med den. Bara i serveromfånget. | Som `command_run_console`, och `stale_handle` när den som kör det är borta. |
| `player_run_command_now(player, line)` | Detsamma som en spelare. | Som `player_run_command`. |
| `command_turn(number)` | Medan ett kommando körs, låter dess kö anropa pluginen tillbaka när den kommer dit: ett anrop för ett kommando vars `CommandInput.turn` är talet. Falskt om inget kommando körs. Bara i serveromfånget. | |
| `command_check(from, line)` | Om den som `from` namnger har kommandot som raden börjar med, i `known`, och vad som är fel med raden, i `fault`, om den inte kan läsas. `from` är som för `command_run_now`, eller har `player`. Bara i serveromfånget. | `stale_handle` när de är borta. |
| `permission_register(node, granted_to)` | Registrerar en nod med dess `PermissionDefault`. Att registrera den igen ändrar dess standardvärde. `@permission` anropar det. Global instans, bara i laddningsfasen. | `bad_argument` för en nod som inte är giltig eller ett standardvärde över 6. `conflict` för en nod som en annan plugin registrerat. `wrong_phase` efter laddningen. |
| `permission_set_default(node, granted_to)` | Samma sak efter att pluginen har lästs in. Det gäller direkt, även för kommandona som spelarna ser, och tas tillbaka om anropet misslyckas. Region, global instans och nät. | Som `permission_register`, men aldrig `wrong_phase`. `budget_exceeded` när servern har 65536 noder. |
| `permission_register_namespace(prefix, granted_to)` | Sätter standardvärdet för varje nod under `prefix`, även sådana som används först senare, som `homes.warp.spawn` under `homes.warp`. Själva prefixet omfattas inte. Det gäller tills pluginen laddas ur. Global instans, bara i laddningsfasen. | `bad_argument` för ett prefix som inte är pluginens id eller under det, ett över 126 byte eller ett standardvärde över 6. `wrong_phase` efter laddningen. |
| `permission_list(in_namespaces, after, limit)` | Listar först registrerade noder och sedan namnrymder, med pluginens id och det deklarerade standardvärdet för varje post. SDK-funktionen `calcite.permissions.registrations` läser upp till 128 rader åt gången i ett globalt anrop, ett serveranrop eller ett live-anrop. Börja med `false` och ett tomt namn. Skicka sedan med `is_namespace` och `name` från den sista raden tills du får en tom sida. Medan pluginerna laddas innehåller listan bara det som har registrerats hittills. | `bad_argument` om gränsen ligger utanför intervallet 1 till 128 eller om ett angivet namn är ogiltigt och inte tomt. |
| `permission_check(player, node)` | Om spelaren har noden: 1 för ja, 0 för nej. Den frågar behörighetsleverantören, om det finns ett anspråk på en, och går annars efter standardvärdet och spelarens operatörsnivå. Region, global instans, nät, server och live. | `bad_handle` för ett handtag som inte är en spelares. `stale_handle` för en spelare som servern inte känner till. `denied` inne i en behörighetsleverantörs egen kontroll. |
| `player_set_permissions(player, nodes)` | Ger en spelare noder eller tar dem från spelaren, vad något annat än säger. `nodes` är en NBT-samling med en byte för varje, 1 eller 0. Den ersätter allt pluginen har sagt om spelaren tidigare, så en tom samling tar tillbaka det. Är pluginer oense gäller det senaste anropet. Det varar tills spelaren lämnar servern eller pluginen laddas om. Region eller global instans. Kräver `player_admin`. | `bad_argument` för en ogiltig nod. `budget_exceeded` vid fler än 4096 noder. `stale_handle` för en spelare som är borta. |
| `permission_answers(on)` | Får servern att fråga pluginen om noder som den inte har sagt något om med `player_set_permissions`, eller att sluta fråga. En annan plugins `permission_check` i global- eller server-omfånget väntar då på svaret, som pluginen ger i ett anrop av typen `provider` med mål 0, på samma sätt som en behörighetsleverantör. En kontroll i en region väntar aldrig. Svaret gäller tills pluginen säger något om spelaren igen. Om flera pluginer anropar den här tillfrågas den sista. Region eller global instans. Kräver `player_admin`. | |
| `permission_nodes(seen)` | Noderna som pluginer har registrerat och de som deras kommandon kräver, var och en med sin `PermissionDefault`, och en `version`. Skickas den som `seen` nästa gång utelämnas noderna om inget har ändrats. Region, global instans och nät. | |

Där flera gäller vinner det som `player_set_permissions` säger om spelaren, sedan svaret från pluginen som anropade `permission_answers`, sedan behörighetsleverantörens, sedan nodens egen registrering, sedan det längsta prefixet.

För att hitta deklarationen för `homes.edit` importerar du `PermissionLookup` från `calcite.permissions` och börjar med `var lookup = try PermissionLookup.new("homes.edit")`. Ogiltiga namn, även namn med versaler, ger `bad_argument`. Anropa `lookup.add(page)` för varje sida med registreringar i samma återanrop. Efter sista sidan ger `lookup.found()` den matchande registreringen eller `none`. En namnrymd gäller enbart namn där prefixet följs av en punkt. Det deklarerade standardvärdet kan skilja sig från spelarens faktiska behörighet. Använd `permission_check` för att avgöra om spelaren har åtkomst.

Referens: [command](api/command.md), [permission](api/permission.md).
