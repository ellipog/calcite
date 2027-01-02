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
| `CommandInput.read(data)` | Läser ett kommandoanrops indata: `command` (namnet det registrerades under), `path` (alla ord i dess sökväg), `sender` (en `Source`), `args` efter namn, och `suggest`, argumentet och den partiella texten i en kompletteringsbegäran. |
| `arg_text(cmd, name)` | Ett `String`-argument, eller ett pluginarguments råa text. |
| `arg_value<T>(cmd, name)` | Ett argument läst som `T`, som `i32`, `BlockPos` eller `Greedy`. |
| `arg_player(cmd, name)` | Ett `Player`-argument. |
| `arg_parsed<T>(cmd, name)` | Ett pluginargument, läst av `T.parse_arg`. |
| `need(value, name)` | Värdet, eller felet "missing argument" för ett obligatoriskt som saknas. |
| `reply(ctx, text, failure)` | Skickar `text` till avsändaren, i rött när `failure` är true. |
| `suggest(ctx, options)` | Besvarar en kompletteringsbegäran. De första 256 alternativen skickas och ersätter hela argumentet. För att komplettera ett senare ord i ett `greedy`-argument sätter du resultatet till ett compound med `options` och `from`, antalet UTF-16-enheter före det ordet. |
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
| `replace` | En bool för en plugin med `whole_world`: ta `/<name>` fast vanilla har namnet, som en Bukkit-plugins kommando gör. Vanillas heter då `/minecraft:<name>`, och funktioner behåller det som förut. Calcites egna namn kan inte tas. |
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

## Anrop {#calls}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `command_register(spec)` | Registrerar ett kommando från en NBT-spec: dess literala sökväg, dess argument med deras tolkar, det första valfria argumentet, dess behörighetsnod och dess omfång. Returnerar kommandots handtag. `@command` anropar det. Global instans, bara i laddningsfasen. Kräver `commands`. | `bad_layout` för en spec som inte går att läsa, med orsaken i serverloggen: en sökväg med fler än 8 ord, ett ord som inte är 1 till 64 gemena bokstäver, siffror, `_`, `-` eller `.` (det första får ha ett `/` framför sig), fler än 16 argument, två argument med samma namn, ett `message`-argument vars namn är över 16 tecken, gränser som inte passar tolken, eller en tolk som en plugins kommando inte kan använda. `conflict` för en sökväg som pluginen redan registrerat, eller en literal och ett argument med samma namn på ett ställe. `bad_argument` för ett plugin-id med en `.`, som inte kan inleda ett kommando. `missing_capability` när `replace` är true för en plugin utan `whole_world`. `wrong_phase` efter laddningen. |
| `command_reply(text, failure)` | Svarar den som körde det aktuella kommandot, i rött när `failure` är true. `text` är en NBT-textkomponent. Svar skickas i ordning när anropet returnerar, och kastas om det misslyckas. Region, global instans, server och live. | `bad_argument` om `text` inte är en textkomponent eller är över 1 MiB. `budget_exceeded` när anropets köade ändringar passerar 8 MiB. |
| `command_run_console(line)` | Ställer ett kommando, utan `/`, i kö för att köras som konsolen vid barriären. Kommandon som köats av ett misslyckat återanrop kastas. Global instans, server och live. Kräver `console`, som kör vilket kommando som helst, så med `require-trusted-plugins=true` måste en operatör [bevilja den](capabilities-and-budgets.md#capabilities) eller lita på pluginen. | `bad_argument` för en tom rad eller en som innehåller en radbrytning; `budget_exceeded` när anropet får slut på effektbytes. |
| `permission_register(node, granted_to)` | Registrerar en nod med dess `PermissionDefault`. Att registrera den igen ändrar dess standardvärde. `@permission` anropar det. Global instans, bara i laddningsfasen. | `bad_argument` för en nod som inte är giltig eller ett standardvärde över 6. `conflict` för en nod som en annan plugin registrerat. `wrong_phase` efter laddningen. |
| `permission_register_namespace(prefix, granted_to)` | Sätter standardvärdet för varje nod under `prefix`, även sådana som används först senare, som `homes.warp.spawn` under `homes.warp`. Själva prefixet omfattas inte. Det gäller tills pluginen laddas ur. Global instans, bara i laddningsfasen. | `bad_argument` för ett prefix som inte är pluginens id eller under det, ett över 126 byte eller ett standardvärde över 6. `wrong_phase` efter laddningen. |
| `permission_list(in_namespaces, after, limit)` | Listar först registrerade noder och sedan namnrymder, med pluginens id och det deklarerade standardvärdet för varje post. SDK-funktionen `calcite.permissions.registrations` läser upp till 128 rader åt gången i ett globalt anrop, ett serveranrop eller ett live-anrop. Börja med `false` och ett tomt namn. Skicka sedan med `is_namespace` och `name` från den sista raden tills du får en tom sida. Medan pluginerna laddas innehåller listan bara det som har registrerats hittills. | `bad_argument` om gränsen ligger utanför intervallet 1 till 128 eller om ett angivet namn är ogiltigt och inte tomt. |
| `permission_check(player, node)` | Om spelaren har noden: 1 för ja, 0 för nej. Den frågar behörighetsleverantören, om det finns ett anspråk på en, och går annars efter standardvärdet och spelarens operatörsnivå. Region, global instans, nät, server och live. | `bad_handle` för ett handtag som inte är en spelares. `stale_handle` för en spelare som servern inte känner till. `denied` inne i en behörighetsleverantörs egen kontroll. |

Där flera gäller vinner behörighetsleverantörens svar, sedan nodens egen registrering, sedan det längsta prefixet.

För att hitta deklarationen för `homes.edit` importerar du `PermissionLookup` från `calcite.permissions` och börjar med `var lookup = try PermissionLookup.new("homes.edit")`. Ogiltiga namn, även namn med versaler, ger `bad_argument`. Anropa `lookup.add(page)` för varje sida med registreringar i samma återanrop. Efter sista sidan ger `lookup.found()` den matchande registreringen eller `none`. En namnrymd gäller enbart namn där prefixet följs av en punkt. Det deklarerade standardvärdet kan skilja sig från spelarens faktiska behörighet. Använd `permission_check` för att avgöra om spelaren har åtkomst.

Referens: [command](api/command.md), [permission](api/permission.md).
