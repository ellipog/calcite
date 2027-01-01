---
title: Kommandoer og tillatelser
description: Registrer kommandoer med @command, les argumentene, svar og styr tilgangen med tillatelsesnoder.
---

# Kommandoer og tillatelser

En plugin registrerer kommandoene sine ved innlasting. Hosten fletter dem inn i Brigadier-treet til vanilla. Dermed kan klientene fullføre og kontrollere argumenter som for kommandoer i vanilla. Hvis en kommando krever en tillatelsesnode, får ikke spillere uten noden tilsendt kommandoen og kan heller ikke kjøre den. Pluginen registrerer også nodene ved innlasting og angir hvem som har dem som standard.

## Eksempel {#example}

`/ping` viser forsinkelsen til en spiller. Alle kan sjekke sin egen. Operatører fra nivå 2 kan sjekke hvem som helst. Konsollen og RCON kan også kjøre kommandoen ved å oppgi en spiller.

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

Pluginen ber om rettigheten `commands` i `plugin.toml`. Den gis på forespørsel.

## Kommandoer med @command {#commands-with-command}

Sett `@command("name")` på en funksjon for å registrere den som `/name` når pluginen lastes inn. Parameterne bestemmer hvordan den kjøres.

- Først kommer konteksten. Med `ctx: RegionCtx` kan bare spillere kjøre kommandoen, i regionen de befinner seg i. Med `ctx: GlobalCtx` kjøres den i den globale instansen, og både spillere, konsollen og RCON kan kjøre den. Med `ctx: ServerCtx` kjøres den i serverkonteksten for en plugin som har fått `whole_world`, og både spillere, konsollen og RCON kan kjøre den.
- Deretter kan du ta med `src: Source` for å se hvem som kjørte kommandoen. Verdien er `Source.Player(p)`, `Source.Console` eller `Source.Rcon`. `src.player()` gir deg spilleren hvis det var en spiller.
- Resten er kommandoens argumenter i rekkefølge. Argumenter med valgfri type (`Player?`) eller standardverdi kan utelates. Alle etterfølgende argumenter må også være valgfrie.
- `requires: "node"` angir hvilken tillatelsesnode som kreves, og `aliases: "a, b"` registrerer samme kommando under flere navn.
- Et navn eller alias kan ha opptil åtte ord. `@command("trip show", aliases: "journey show, routes", help: "Show a trip.")` registrerer tre stier med samme funksjon, argumenter, forslag og tillatelse. `/help trip show` viser teksten bare hvis avsenderen kan kjøre kommandoen.
- `@command` sjekker hjelpeteksten når pluginen bygges. Verten sjekker den når kommandoen registreres.

Funksjonen returnerer ingenting eller en `Text` som avsenderen får som svar. Ved feil gir den en `Text` som avsenderen ser i rødt. Sender du en feil fra et host-kall videre med `try`, vises «the server refused it» sammen med navnet på statusen.

Du kan alltid bruke `/<plugin>:<name>`. Den korte formen `/<name>` virker også hvis navnet er ledig i vanilla og Calcite og ingen plugin med en ID som kommer tidligere i sorteringsrekkefølgen, har tatt det.

## Argumenter {#arguments}

Parametertypen velger hvilken Brigadier-parser som skal brukes. Dermed kan klienten kontrollere argumentet før det sendes.

| Type | Parser | Leser |
| --- | --- | --- |
| `bool` | `bool` | `true` eller `false` |
| `i32`, `i64` | `integer`, `long` | Et heltall |
| `f32`, `f64` | `float`, `double` | Et tall |
| `String` | `word` | Ett ord |
| `Phrase` | `quoted_string` | Ett ord eller en frase i anførselstegn |
| `Greedy` | `greedy_string` | Resten av linjen |
| `Player` | `entity`, én spiller | Spillernavn eller velger. Pluginen får spillerens handle. Ingen treff gir feil som i vanilla. |
| `BlockPos`, `Vec3` | `block_pos`, `vec3` | Koordinater. Relative koordinater beregnes ut fra avsenderen. |
| `Uuid` | `uuid` | En UUID |
| En type med `Argument` | `word`, `quoted_string` eller `greedy_string` | Tekst som pluginen tolker og foreslår fullføringer for |

En egendefinert type implementerer `Argument`. Den angir `READS` (`"word"`, `"phrase"` eller `"greedy"`), `parse_arg(raw)` som gir verdien eller forklarer hvorfor teksten er ugyldig, og `suggest_arg(partial)` som foreslår fullføringer for det spilleren har skrevet. Klienten ber serveren om forslag mens spilleren skriver. Pluginens kommando får forespørselen i stedet for å bli kjørt som vanlig.

`@command` genererer koden som leser argumentene. En plugin som registrerer kommandoer selv, som eksempelet Homes for å foreslå spillerens egne hjem, leser dem med disse hjelpefunksjonene fra SDK-et.

| Hjelpefunksjon | Hva den gjør |
| --- | --- |
| `CommandInput.read(data)` | Leser inndataene til et kommandokall. `command` er navnet kommandoen ble registrert med, `path` er alle ordene i stien, `sender` er avsenderen (en `Source`), `args` gir argumentene etter navn og `suggest` gir argumentet og den uferdige teksten i en forespørsel om fullføring. |
| `arg_text(cmd, name)` | Et `String`-argument eller råteksten i et egendefinert argument. |
| `arg_value<T>(cmd, name)` | Et argument lest som `T`, for eksempel `i32`, `BlockPos` eller `Greedy`. |
| `arg_player(cmd, name)` | Et `Player`-argument. |
| `arg_parsed<T>(cmd, name)` | Et egendefinert argument lest med `T.parse_arg`. |
| `need(value, name)` | Verdien eller feilen «missing argument» hvis et obligatorisk argument mangler. |
| `reply(ctx, text, failure)` | Sender `text` til avsenderen, i rødt når `failure` er true. |
| `suggest(ctx, options)` | Svarer på en forespørsel om fullføring. De første 256 forslagene sendes og erstatter hele argumentet. For å fullføre et senere ord i et `greedy`-argument setter du resultatet til en compound med `options` og `from`, antallet UTF-16-enheter før det ordet. |
| `command_spec(path, args, optional_from, permission, scope, replace, help)` | Bygger spesifikasjonen som `command_register` tar imot; `replace` er valgfri og tar, når den er true, `/<name>` fra vanilla, som nøkkelen lenger ned. `arg_spec` bygger hvert argument. |

Hjelpefunksjonene med prefikset `arg_` gir `none` for et utelatt argument og en feil av typen `Text` hvis argumentet ikke kan leses som den angitte typen.

### Velg parser {#choosing-a-parser}

Bruk `parsers` i `@command` for å velge parser etter parameternavn. Skill parene `name=parser` med komma. Oppgi hver parameter høyst én gang og bruk typen i tabellen. Aliasene bruker de samme parserne.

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

Kommandoen `/measure 1.25s 2..4 1..2 eyes` gir svaret `25 ticks true true eyes`. Aliaset `/sample 0 4 ..1.125` bruker standardverdien `feet`.

| Type | Parser | Inndata og resultat |
| --- | --- | --- |
| `i32` | `time` | Ticks med `t` eller uten suffiks, sekunder med `s` (20 ticks) og dager med `d` (24000 ticks). |
| `IntRange` | `int_range` | Heltallsintervall med inklusive grenser av typen `i32?`. |
| `DoubleRange` | `float_range` | Desimaltallsintervall med inklusive grenser av typen `f64?`. |
| `String` | `entity_anchor` | `feet`, `eyes` |
| `String` | `heightmap` | `world_surface`, `ocean_floor`, `motion_blocking`, `motion_blocking_no_leaves` |
| `String` | `template_mirror` | `none`, `left_right`, `front_back` |
| `String` | `template_rotation` | `none`, `clockwise_90`, `180`, `counterclockwise_90` |
| `String` | `objective_criteria` | Et kriterium som `dummy` eller en gyldig statistikk som `minecraft.mined:minecraft.stone`. |
| `i32` | `team_color` | Fargenavn i rekkefølge etter ID fra 0 til 15 (`black`, `dark_blue`, `dark_green`, `dark_aqua`, `dark_red`, `dark_purple`, `gold`, `gray`, `dark_gray`, `blue`, `green`, `aqua`, `red`, `light_purple`, `yellow`, `white`) |
| `i32` | `scoreboard_slot` | `list` gir 0, `sidebar` gir 1 og `below_name` gir 2. For `sidebar.team.<color>` legger du 3 til fargens ID. `sidebar.team.gold` gir 9. |

I `CommandInput.args` bruker `i32` og `String` henholdsvis `Tag.Int` og `Tag.String`. Hvert intervall er en `Tag.Compound` der `min` og `max` har typen `Tag.Int` for heltall eller `Tag.Double` for desimaltall. Én verdi setter begge grensene. `2..` utelater øvre grense og `..4` nedre grense. En utelatt grense leses som `none`. Det er feil å utelate begge grensene eller bytte om på dem.

### Spesifikasjonen {#the-spec}

Bruk en sammensatt NBT-tagg for mer presise regler for argumenter, for eksempel tallgrenser.

| Nøkkel | Innhold |
| --- | --- |
| `path` | En liste med de faste ordene i kommandoen, 1 til 8. Det første kan begynne med en `/`, som gir en kommando som `//set`. |
| `args` | En liste med argumentene, opptil 16. |
| `optional_from` | Indeksen til det første argumentet som kan utelates, eller antallet argumenter hvis ingen kan utelates. |
| `permission` | Noden kommandoen krever, eller en tom streng. |
| `scope` | `"region"` hvis bare spillere skal kunne kjøre kommandoen, i regionen de er i. `"global"` hvis den skal kjøre i den globale instansen, også fra konsollen og RCON. `"live"` for det samme i pluginens [live-instans](live-instance.md#the-calls-it-gets). |
| `replace` | En bool for en plugin med `whole_world`: ta `/<name>` selv om vanilla har navnet, slik kommandoen til en Bukkit-plugin gjør. Vanillas heter da `/minecraft:<name>`, og funksjoner beholder den som før. Calcites egne navn kan ikke tas. |
| `help` | Valgfri ren tekst for `/help` på opptil åtte linjer og 2048 byte i UTF-8. Av kontrolltegnene i C0 og C1 er bare linjeskiftet LF tillatt. Tabulatortegn, DEL og paragraftegnet (`U+00A7`) som innleder fargekoder, er forbudt. |

Et kommandokall som returnerer `COMMAND_ANSWER_UNKNOWN`, sier at kommandoen ikke finnes for avsenderen, som får serverens eget svar på en ukjent kommando.

Hvert argument har `name`, `parser`, eventuelt `props` og, med `suggest: "ask_server"`, forslag fra pluginen. Parserne er de samme som i vanilla: `angle`, `block_pos`, `block_state`, `bool`, `column_pos`, `component`, `dimension`, `double`, `entity`, `entity_anchor`, `float`, `float_range`, `game_profile`, `gamemode`, `greedy_string`, `heightmap`, `hex_color`, `int_range`, `integer`, `item_stack`, `long`, `message`, `nbt_compound_tag`, `nbt_tag`, `objective`, `objective_criteria`, `pattern`, `quoted_string`, `resource`, `resource_location`, `rotation`, `scoreboard_slot`, `swizzle`, `team`, `team_color`, `template_mirror`, `template_rotation`, `time`, `uuid`, `vec2`, `vec3` og `word`.

`props` avhenger av parseren:

- `integer`, `long`, `float` og `double` tar `min` og `max` i samme type som parseren. Begge må være endelige, og `min` kan ikke være større enn `max`. Klienten avviser et tall utenfor grensene før det sendes.
- `time` regner om til ticks og runder av til nærmeste heltall. Midt mellom to heltall velges det største. Deretter sjekkes grensene `min` og `max` i `props`. Begge er inklusive og har typen `i32` med fortegn. De må ligge i `-2147483648..2147483647`. Standardintervallet er `0..2147483647`. For å tillate fra −20 til 200 ticks importerer du `time_arg` fra `calcite.kit` og sender `[time_arg("delay", -20, some(200))]` som `args` til `command_spec`.
- `entity` tar bytene `single` (bare ett treff) og `players` (bare spillere).
- `resource` tar `registry`, registeret ID-en må finnes i.
- `pattern` kontrollerer `props.pattern` på klienten og serveren. Det valgfrie feltet `props.error` tar tekst med formatering på opptil 256 UTF-8-byte. SDK-funksjonen `pattern_arg(name, pattern, error, ask_server)` tar en `Text` eller `none` og ber som standard ikke om forslag. Klienten og serveren viser `props.error` når ingenting passer i starten av argumentet. Passer bare den første delen, som i `vault:main!`, viser de Minecrafts egen melding om et manglende mellomrom. Les treffet med `arg_text` eller konverter det med `arg_parsed<T>`. Svar på forespørsler om forslag før du tolker ufullstendig inndata.

  Både mønsteret og det lengste treffet kan ha opptil 128 ASCII-tegn. Bruk bokstaver, sifre, `_`, `-`, `:`, `/` og `#`. En klasse `[...]` tillater også `.` og stigende intervaller innenfor `a-z`, `A-Z` eller `0-9`. Sett en bokstavelig bindestrek sist i klassen. Gjenta et tegn eller en klasse med `{n}` eller `{min,max}`. Bruk positive desimaltall uten innledende nuller, der `min` er høyst `max`. Etter en variabel gjentakelse kan ikke det neste tegnet eller den neste klassen ha tegn til felles med den. For eksempel godtar `[a-z0-9_.-]{1,16}:[a-z0-9_./-]{1,64}` verdien `vault:main/blue-2.0`.

Denne delen registrerer `/kit give <player> <count>`, med et antall fra 1 til 64:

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

`part_call` i samme del håndterer deretter kallet, som i eksempelet Homes. `CommandInput.read` gir alle ordene i stien i `path`, så kommandoer med samme første ord kan skilles fra hverandre. `command` er bare det første ordet. En eldre server sender ikke mer enn det, og da har `path` ett ord. Sammenlign i så fall `target` i kallet med handlet som `command_register` returnerte.

En kommando som er registrert med stien `["/set"]`, eller med `@command("/set")`, er `//set` i chatten og `/<plugin>:/set` med pluginens ID. Konsollen og RCON fjerner én `/` fra starten av en linje, så der er den også `//set`. En linje i en funksjonsfil kan ikke begynne med `/`, så skriv `<plugin>:/set` der. `command_run_console` bruker linjen som den er, så der er den `/set`. En eldre server avviser et slikt navn med `bad_layout`.

## Tillatelsesnoder {#permission-nodes}

Sett `@permission("node")` på en tom struktur for å registrere noden ved innlasting. Strukturen får `node()` og `check(ctx, player)`, som kaller `permission_check`. En node er på 1 til 128 byte og består av små bokstaver, tall, `_` og `-` i deler skilt med punktum, for eksempel `homes.use` eller `homes.admin.reload`.

En `PermissionDefault` avgjør hvem som har noden som standard.

| `@permission` | `PermissionDefault` | Hvem har noden |
| --- | --- | --- |
| `default: Access.Everyone` (standard) | `everyone` | Alle spillere. |
| `default: Access.Op, level: n` | `op_level_1` til `op_level_4` | Operatører fra og med nivå `n`. Utelater du `level`, brukes 1. |
| `default: Access.Nobody` | `nobody` | Ingen før en tillatelsesleverandør gir tilgang. |
| Bare `permission_register` | `not_op` | Alle spillere som ikke er operatører. |

En plugin som tar rollen som tillatelsesleverandør, kan gi eller nekte enhver spiller tilgang til enhver node. Med `require-trusted-plugins=true` gjelder et ja fra en tillatelsesleverandør til en av Minecrafts kommandoer bare hvis pluginen også har `session_op`, mens et nei alltid gjelder. Tar den ikke stilling, gjelder standarden. Se [Leverandører](providers.md). Bare operatører på nivå 4 har noder som ingen plugin har registrert. En leverandør som tillater Minecrafts kommandoer, bør be om `session_op` i `plugin.toml`.

En kommando med `requires` utelates fra treet som sendes til en spiller uten noden, og spilleren kan ikke kjøre den. Serveren sender et nytt tre når tilgangen endres. Det skjer når en node registreres, når en plugin lastes inn eller ut, når en tillatelsesleverandør melder fra med `permission_invalidate` eller når operatørnivået endres. En leverandør som svarer etter hvor spilleren er eller etter tiden, kaller den også når svarene endres. Ellers regnes treet først ut på nytt etter 30 sekunder. Når en kommando kjøres eller fullføres, spørres leverandøren alltid på nytt. Konsollen og RCON kan kjøre alle globale kommandoer uansett node, men ingen regionkommandoer.

Svarene mellomlagres i hver region ut ticken, så det koster lite å sjekke samme node for samme spiller igjen.

## Kall {#calls}

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `command_register(spec)` | Registrerer en kommando fra en NBT-spesifikasjon med fast kommandosti, argumenter og parsere, første valgfrie argument, tillatelsesnode og virkeområde. Returnerer kommandoens handle. Kalles av `@command`. Bare i den globale instansen ved innlasting. Krever `commands`. | `bad_layout` for en ugyldig spesifikasjon. Serverloggen viser årsaken. Stien kan ha opptil 8 ord på 1 til 64 tegn, med små bokstaver, tall, `_`, `-` eller `.`, og det første kan ha en `/` foran. Det kan være opptil 16 argumenter med ulike navn, og navnet på et `message`-argument kan ha opptil 16 tegn. Grenser må passe til parseren, og parserne må være tillatt for pluginkommandoer. `conflict` for en sti pluginen allerede har registrert, eller en fast tekst og et argument med samme navn på samme sted. `bad_argument` for plugin-ID-er med `.`, som ikke kan brukes som kommandoprefiks. `missing_capability` når `replace` er true for en plugin uten `whole_world`. `wrong_phase` etter innlasting. |
| `command_reply(text, failure)` | Svarer den som kjørte kommandoen, i rødt når `failure` er true. `text` er en tekstkomponent i NBT. Svar sendes i rekkefølge når kallet returnerer, og forkastes ved feil. Regional instans, global instans, server og live. | `bad_argument` hvis `text` ikke er en tekstkomponent eller er større enn 1 MiB. `budget_exceeded` når endringene kallet har lagt i kø, overstiger 8 MiB. |
| `command_run_console(line)` | Legger en kommando uten `/` i kø. Den kjøres som konsollen ved barrieren. Kommandoer fra en callback som gir feil, forkastes. Global instans, server og live. Krever `console`, som lar pluginen kjøre alle kommandoer som finnes. Med `require-trusted-plugins=true` må derfor en operatør [gi rettigheten](capabilities-and-budgets.md#capabilities) eller klarere pluginen. | `bad_argument` for tom linje eller linjeskift i kommandoen. `budget_exceeded` når kallet har brukt opp bytebudsjettet for effekter. |
| `permission_register(node, granted_to)` | Registrerer en node med tilhørende `PermissionDefault`. Ny registrering endrer standarden. Kalles av `@permission`. Bare i den globale instansen ved innlasting. | `bad_argument` for ugyldig node eller standardverdi over 6. `conflict` for en node en annen plugin har registrert. `wrong_phase` etter innlasting. |
| `permission_register_namespace(prefix, granted_to)` | Angir standarden for alle noder under `prefix`, også noder som først tas i bruk senere, for eksempel `homes.warp.spawn` under `homes.warp`. Selve prefikset er ikke med. Standarden gjelder til pluginen lastes ut. Bare i den globale instansen ved innlasting. | `bad_argument` for et prefiks som ikke er plugin-ID-en eller ligger under den, et prefiks over 126 byte eller en standardverdi over 6. `wrong_phase` etter innlasting. |
| `permission_list(in_namespaces, after, limit)` | Lister først opp registrerte noder og deretter navnerom, med plugin-ID og oppgitt standardverdi for hver oppføring. SDK-funksjonen `calcite.permissions.registrations` leser opptil 128 rader om gangen i et globalt kall, et serverkall eller et live-kall. Begynn med `false` og et tomt navn. Send deretter inn `is_namespace` og `name` fra den siste raden til du får en tom side. Mens pluginene lastes inn, har listen bare det som er registrert så langt. | `bad_argument` hvis grensen er utenfor området fra 1 til 128 eller du oppgir et ugyldig navn som ikke er tomt. |
| `permission_check(player, node)` | Sjekker om spilleren har noden. 1 betyr ja og 0 betyr nei. Spør en eventuell tillatelsesleverandør, ellers brukes standarden og spillerens operatørnivå. Regional instans, global instans, nettverk, server og live. | `bad_handle` når handlet ikke tilhører en spiller. `stale_handle` for en spiller serveren ikke kjenner. `denied` i tillatelsesleverandørens egen sjekk. |

Når flere av disse gjelder, har svaret fra tillatelsesleverandøren forrang. Deretter kommer registreringen av selve noden, og så det lengste prefikset.

For å finne deklarasjonen for `homes.edit` importerer du `PermissionLookup` fra `calcite.permissions` og starter med `var lookup = try PermissionLookup.new("homes.edit")`. Ugyldige navn, blant annet navn med store bokstaver, gir `bad_argument`. Kall `lookup.add(page)` for hver side med registreringer i samme tilbakekall. Etter siste side gir `lookup.found()` den tilhørende registreringen eller `none`. Et navnerom gjelder bare for navn der prefikset følges av et punktum. Den oppgitte standardverdien kan avvike fra spillerens faktiske tillatelse. Bruk `permission_check` for å avgjøre om spilleren har tilgang.

Se referansen for [kommandoer](api/command.md) og [tillatelser](api/permission.md).
