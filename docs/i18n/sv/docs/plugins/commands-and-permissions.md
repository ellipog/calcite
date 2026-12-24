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

- Den första är kontexten. Med `ctx: RegionCtx` kör bara spelare den, i regionen de befinner sig i. Med `ctx: GlobalCtx` körs den i den globala instansen, och konsolen och RCON kan köra den liksom spelare.
- En valfri `src: Source` därefter anger vem som körde den: `Source.Player(p)`, `Source.Console` eller `Source.Rcon`. `src.player()` ger spelaren, om en spelare körde den.
- Resten är kommandots argument, i ordning. Ett argument vars typ är valfri (`Player?`) eller som har ett standardvärde får utelämnas, och varje argument efter det måste också vara valfritt.
- `requires: "node"` namnger behörighetsnoden som den kräver, och `aliases: "a, b"` registrerar samma kommando under andra namn.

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
| `suggest(ctx, options)` | Besvarar en kompletteringsbegäran. De första 1000 alternativen skickas och ersätter hela argumentet. För att komplettera ett senare ord i ett `greedy`-argument sätter du resultatet till ett compound med `options` och `from`, antalet UTF-16-enheter före det ordet. |
| `command_spec(path, args, optional_from, permission, scope)` | Bygger specen som `command_register` tar. `arg_spec` bygger varje argument. |

`arg_`-hjälpfunktionerna returnerar `none` för ett argument som inte angavs, och misslyckas med en `Text` för ett som inte går att läsa som typen.

### Specen {#the-spec}

En spec ger kommandon mer än vad `@command` kan, som en sökväg med flera ord eller ett tal med gränser. Den är ett NBT-compound:

| Nyckel | Innehåller |
| --- | --- |
| `path` | En lista med kommandots literala ord, 1 till 8. Det första får börja med ett `/`, vilket ger ett kommando som `//set`. |
| `args` | En lista med dess argument, upp till 16. |
| `optional_from` | Index för det första argumentet som får utelämnas, eller antalet argument om inget får det. |
| `permission` | Noden som det kräver, eller en tom sträng. |
| `scope` | `"region"` för bara spelare, i deras region, eller `"global"` för den globala instansen, även för konsolen och RCON. |
| `replace` | En bool för en plugin med `whole_world`: ta `/<name>` fast vanilla har namnet, som en Bukkit-plugins kommando gör. Vanillas heter då `/minecraft:<name>`, och funktioner behåller det som förut. Calcites egna namn kan inte tas. |
| `blocks` | En bool: kommandoblock och gruvvagnar med ett kommandoblock kör också kommandot, med scope `"global"`. `CommandInput.block` säger vilket det var, och `sender` är `Source.Console`. Spelets egna kommandon behåller sina namn där. |
| `namespace` | En av pluginens [datamappar](data-and-config.md) med små bokstäver, till exempel `shop`: kommandot är då `/shop:<name>` i stället för `/<plugin>:<name>`. Kommandon med samma `path` och olika `namespace` är olika kommandon, och det första får det korta namnet. Kräver behörigheten `data_folder`. |

Ett kommandoanrop som returnerar `COMMAND_ANSWER_UNKNOWN` säger att kommandot inte finns för avsändaren, som får serverns eget svar på ett okänt kommando.

Varje argument har ett `name`, en `parser`, valfria `props` och, med `suggest: "ask_server"`, kompletteringar från pluginen. Tolkarna är vanillas: `angle`, `block_pos`, `block_state`, `bool`, `column_pos`, `component`, `dimension`, `double`, `entity`, `float`, `game_profile`, `gamemode`, `greedy_string`, `hex_color`, `integer`, `item_stack`, `long`, `message`, `nbt_compound_tag`, `nbt_tag`, `objective`, `quoted_string`, `resource`, `resource_location`, `rotation`, `swizzle`, `team`, `uuid`, `vec2`, `vec3` och `word`.

`props` beror på tolken:

- `integer`, `long`, `float` och `double` tar `min` och `max`, av tolkens egen typ. Båda måste vara ändliga, och `min` får inte vara större än `max`. Klienten nekar ett tal utanför dem innan det skickas.
- `entity` tar byte-värdena `single` (bara en träff) och `players` (bara spelare).
- `resource` tar `registry`, registret som id:t måste finnas i.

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

En plugin som gör anspråk på behörighetsleverantören kan bevilja eller neka vilken nod som helst för vilken spelare som helst. Där den inte har någon åsikt gäller standardvärdet. Se [Leverantörer](providers.md). En nod som ingen plugin registrerat innehas bara av operatörer på nivå 4.

Ett kommando med `requires` utelämnas ur trädet som skickas till varje spelare som saknar noden, och de kan inte köra det. När det som en spelare får använda ändras, för att en nod registreras, en plugin laddas eller laddas ur, en behörighetsleverantör säger det med `permission_invalidate`, eller spelarens operatörsnivå ändras, skickar servern ett nytt träd till hen. Konsolen och RCON kan köra varje globalt kommando, oavsett dess nod, och inget regionkommando.

Svar cachas i varje region resten av ticken, så att kontrollera samma nod för samma spelare igen är billigt.

## Anrop {#calls}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `command_register(spec)` | Registrerar ett kommando från en NBT-spec: dess literala sökväg, dess argument med deras tolkar, det första valfria argumentet, dess behörighetsnod och dess omfång. Returnerar kommandots handtag. `@command` anropar det. Global instans, bara i laddningsfasen. Kräver `commands`. | `bad_layout` för en spec som inte går att läsa, med orsaken i serverloggen: en sökväg med fler än 8 ord, ett ord som inte är 1 till 64 gemena bokstäver, siffror, `_`, `-` eller `.` (det första får ha ett `/` framför sig), fler än 16 argument, två argument med samma namn, ett `message`-argument vars namn är över 16 tecken, gränser som inte passar tolken, eller en tolk som en plugins kommando inte kan använda. `conflict` för en sökväg som pluginen redan registrerat, eller en literal och ett argument med samma namn på ett ställe. `bad_argument` för ett plugin-id med en `.`, som inte kan inleda ett kommando. `wrong_phase` efter laddningen. |
| `command_reply(text, failure)` | Svarar den som körde det aktuella kommandot, i rött när `failure` är true. `text` är en NBT-textkomponent. Svar skickas i ordning när anropet returnerar, och kastas om det misslyckas. Region eller global instans. | `bad_argument` om `text` inte är en textkomponent eller är över 1 MiB. `budget_exceeded` när anropets köade ändringar passerar 8 MiB. |
| `command_run_console(line)` | Ställer ett kommando, utan `/`, i kö för att köras som konsolen vid barriären. Kommandon som köats av ett misslyckat återanrop kastas. Begärs det i `"player_quit"` körs det medan spelaren fortfarande är kvar, och det som det gör med spelaren sparas. Global instans. Kräver `console`, som kör vilket kommando som helst, så med `require-trusted-plugins=true` måste en operatör [bevilja den](capabilities-and-budgets.md#capabilities) eller lita på pluginen. | `bad_argument` för en tom rad eller en som innehåller en radbrytning; `budget_exceeded` när anropet får slut på effektbytes. |
| `command_add(spec)` | Registrerar ett kommando efter att pluginen har lästs in, med specen som `command_register` tar. Spelarna har det senast nästa tick. Ett misslyckat återanrop registrerar inget. Global instans. | Som `command_register`, och `budget_exceeded` över 4096 kommandon. |
| `command_remove(command)` | Tar tillbaka ett kommando som pluginen har registrerat. Global instans. | `stale_handle` för ett som den inte har. |
| `command_names()` | Namnen på alla kommandon, serverns egna och pluginens, som en NBT-lista med strängar. Ett plugins kommando finns också med efter sin namnrymd, `<namnrymd>:<namn>`. Region, global instans och nät. | `wrong_phase` under laddningen. |
| `player_run_command(player, line)` | Ställer ett kommando, utan `/`, i kö för att köras som spelaren vid barriären, som om spelaren hade skrivit det, men utan `"command_preprocess"`. Spelaren har behörigheterna från när det begärdes, även om samma anrop tar tillbaka dem. Region eller global instans. Kräver `player_admin`. | `bad_argument` för en tom rad eller en med radbrytning. `stale_handle` för en spelare som är borta. |
| `command_run_now(from, line)` | Kör ett kommando innan den returnerar, som konsolen, en entitet eller ett kommandoblock, och ger tillbaka vad som kom av det. Medan ett kommando körs, som i en hanterare för `@command` eller för en händelse som kommandot utlöste, går det i stället in i det kommandots kö, som i spelet, och körs när anropet är över: svaret har då `later` med `command`. Där det inte går, till exempel när en plugin lyssnar på något som kommandot utlöser, läggs det i kö som ovan och svaret har `later` med orsaken. En rad som inte kan läsas körs inte, och svaret har `fault` med vad som är fel med den. Bara i serveromfånget. | Som `command_run_console`, och `stale_handle` när den som kör det är borta. |
| `player_run_command_now(player, line)` | Detsamma som en spelare. | Som `player_run_command`. |
| `command_turn(number)` | Medan ett kommando körs, låter dess kö anropa pluginen tillbaka när den kommer dit: ett anrop för ett kommando vars `CommandInput.turn` är talet. Falskt om inget kommando körs. Bara i serveromfånget. | |
| `command_check(from, line)` | Om den som `from` namnger har kommandot som raden börjar med, i `known`, och vad som är fel med raden, i `fault`, om den inte kan läsas. `from` är som för `command_run_now`, eller har `player`. Bara i serveromfånget. | `stale_handle` när de är borta. |
| `permission_register(node, granted_to)` | Registrerar en nod med dess `PermissionDefault`. Att registrera den igen ändrar dess standardvärde. `@permission` anropar det. Global instans, bara i laddningsfasen. | `bad_argument` för en nod som inte är giltig eller ett standardvärde över 5. `conflict` för en nod som en annan plugin registrerat. `wrong_phase` efter laddningen. |
| `permission_register_namespace(prefix, granted_to)` | Sätter standardvärdet för varje nod under `prefix`, även sådana som används först senare, som `homes.warp.spawn` under `homes.warp`. Själva prefixet omfattas inte. Det gäller tills pluginen laddas ur. Global instans, bara i laddningsfasen. | `bad_argument` för ett prefix som inte är pluginens id eller under det, ett över 126 byte eller ett standardvärde över 5. `wrong_phase` efter laddningen. |
| `permission_check(player, node)` | Om spelaren har noden: 1 för ja, 0 för nej. Den frågar behörighetsleverantören, om det finns ett anspråk på en, och går annars efter standardvärdet och spelarens operatörsnivå. Region, global instans och nät. | `bad_handle` för ett handtag som inte är en spelares. `stale_handle` för en spelare som servern inte känner till. `denied` inne i en behörighetsleverantörs egen kontroll. |
| `player_set_permissions(player, nodes)` | Ger en spelare noder eller tar dem från spelaren, vad något annat än säger. `nodes` är en NBT-samling med en byte för varje, 1 eller 0. Den ersätter allt pluginen har sagt om spelaren tidigare, så en tom samling tar tillbaka det. Är pluginer oense gäller det senaste anropet. Det varar tills spelaren lämnar servern eller pluginen laddas om. Region eller global instans. Kräver `player_admin`. | `bad_argument` för en ogiltig nod. `budget_exceeded` vid fler än 4096 noder. `stale_handle` för en spelare som är borta. |

Där flera gäller vinner det som `player_set_permissions` säger om spelaren, sedan behörighetsleverantörens svar, sedan nodens egen registrering, sedan det längsta prefixet.

Referens: [command](api/command.md), [permission](api/permission.md).
