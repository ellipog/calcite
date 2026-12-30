---
title: Virtuella objekt
description: Objekt som bara finns i paket, som hologram, bossmätare och falska block, som visas för spelarna som en plugin väljer.
---

# Virtuella objekt

Ett virtuellt objekt finns bara i paketen som vissa spelare får skickade: block som visas i stället för de verkliga, entiteter, svävande text, bossmätare och så vidare. Servern behåller inget block eller någon entitet för det, och bara spelarna som det visas för ser det.

Falska block, falska entiteter, hologram, bossmätare, sidopaneler, lag, poster i tab-listan, dialoger, kameror och gränser per spelare fungerar. Se tabellen över [sorter](#kinds). Kontrollera `has_feature(FEATURE_VIRTUAL)` innan du förlitar dig på något av det.

## Anrop {#calls}

Ett objekt skapas dolt, visas för spelare en i taget och förstörs för alla på en gång. Anropen kräver behörigheten `virtual`, som beviljas på begäran.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `virtual_create(kind, spec)` | Skapar ett objekt av en `VIRTUAL_KIND_*`-sort från ett NBT-compound, som inte visas för någon ännu. Region eller global instans. | `unsupported` för en sort som inte är byggd, `bad_layout` om `spec` inte går att avkoda, `bad_argument` om den bryter mot sortens regler, `denied` efter pluginens 4096 objekt eller de 128 MiB som alla pluginers objekt delar, `not_found` för en värld som servern inte har, `wrong_phase` i ett `mob_ai`-anrop. |
| `virtual_update(object, spec)` | Ändrar fälten som `spec` anger och skickar om objektet till spelarna som ser det. Region eller global instans. | `bad_layout`, `bad_argument`, `not_found` för en värld som servern inte har, `denied` efter en spelares gräns eller de 128 MiB som alla pluginers objekt delar. |
| `virtual_show(object, player)` | Visar objektet för en spelare i den anropande regionen. Att visa det igen gör ingenting. | `stale_handle` om spelaren har lämnat, `out_of_region` för en spelare någon annanstans, `denied` efter hens gräns eller de 128 MiB som alla pluginers objekt delar, eller för en dialog som en annan spelare tittar på. |
| `virtual_hide(object, player)` | Döljer objektet för en spelare i den anropande regionen. Att dölja det igen gör ingenting. | `stale_handle` om spelaren har lämnat, `out_of_region` för en spelare någon annanstans. |
| `virtual_destroy(object)` | Tar bort objektet från varje spelare som ser det. Region eller global instans. | |

Varje anrop misslyckas också med `bad_handle` för ett handtag som inte är ett av pluginens objekt, och `stale_handle` för ett som redan förstörts.

Ett anrop (en hanterare, uppgift eller ett kommando) får göra högst 16384 ändringar av sina objekt, och de får röra högst 1048576 falska block totalt: en specs block räknas en gång, och igen för varje spelare som får dem skickade när ett objekt visas, döljs, ändras eller förstörs. En ändring utöver någon av dem misslyckas med `denied`, utom ett anrops första ändring, som går igenom hur många block den än rör, så att ett objekt som visas för många spelare alltid kan ändras eller förstöras.

Alla pluginers objekt delar en total på 128 MiB, så en plugins objekt kan lämna utan plats för en annans. Ett objekt räknar det som en hot restart för vidare av det: 16 byte för varje falskt block, en falsk entitets eller ett holograms fält (samma bytes som dess gräns på 256 KiB räknar), fälten i en bossmätare, poängtavla, post i tab-listan eller dialog, 64 byte för en gräns, 16 byte för varje spelare det visas för, och 32 byte med dess världs och plugins namn. Ett skapande, en visning eller en uppdatering som får ett objekt att ta mer misslyckas med `denied` efter totalen, och servern loggar en varning som namnger pluginen, högst en gång i minuten för varje plugin. En förstörelse, ett döljande eller en uppdatering som får ett objekt att ta mindre ger tillbaka utrymmet.

Ett anrops ändringar träder i kraft när det returnerar, och spelarna får dem skickade i slutet av ticken. Senare anrop i samma körning ser dem redan, så ett objekt kan skapas, visas och förstöras i ett kommando. Om körningen kraschar står inga av dess ändringar kvar.

## Sorter {#kinds}

| Sort | Är |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | [Block](#fake-blocks) som visas i stället för de verkliga. |
| `VIRTUAL_KIND_FAKE_ENTITY` | En [entitet](#fake-entities-and-holograms), visningsentiteter och [falska spelare](#fake-players) inräknade. |
| `VIRTUAL_KIND_HOLOGRAM` | [Textrader](#fake-entities-and-holograms) som svävar på en position. |
| `VIRTUAL_KIND_BOSS_BAR` | En [bossmätare](#virtual-hud). |
| `VIRTUAL_KIND_SCOREBOARD` | En [sidopanel, ett lag eller poäng](#virtual-hud) i tab-listan eller under namn. |
| `VIRTUAL_KIND_TAB_LIST` | En post, ett sidhuvud och en sidfot i [tab-listan](#virtual-hud), eller dolda spelare. |
| `VIRTUAL_KIND_DIALOG` | En [dialogskärm](#dialogs). |
| `VIRTUAL_KIND_CAMERA` | En [kameraposition](#camera-and-border) som spelaren ser från. |
| `VIRTUAL_KIND_WORLD_BORDER` | En [världsgräns](#camera-and-border) som bara den spelaren ser. |

## Dialoger {#dialogs}

Bygg en dialog med `calcite.kit.Dialog.notice`, `Dialog.confirmation`, eller en `Dialog` med upp till åtta knappar. Skicka `dialog.spec()` till `virtual_create(VIRTUAL_KIND_DIALOG, ...)` och anropa `virtual_show` för en spelare. Använd `virtual_hide` innan du visar samma objekt för en annan spelare. Att uppdatera en dialog ersätter hela dess spec.

Titeln och varje etikett är 1 till 1024 byte vanlig text. `kind` är `notice` (en knapp), `confirmation` (två) eller `multi_action`.

En dialog har upp till 16 fält, som visas i den ordning du lägger till dem:

| Metod | Fält | I svaret |
| --- | --- | --- |
| `text(name, label, max_length: 32, lines: 1, initial: "")` | Ett textfält. | Texten, i `fields`. |
| `checkbox(name, label, initial: false)` | En kryssruta. | Om den är ikryssad, i `flags`. |
| `choice(name, label, options, initial: "")` | En knapp som växlar mellan upp till 64 alternativ. `options` kopplar varje alternativs ID till dess etikett. Den börjar på `initial`, eller på det första alternativet. | Det valda ID:t, i `fields`. |
| `number(name, label, start, end, step: 0.0, initial: none)` | Ett skjutreglage från `start` till `end`. Det börjar på `initial`, eller på `start`. Med `step` stannar det bara på hela steg därifrån. | Talet, i `numbers`. |

Namn och ID:n är 1 till 32 gemena bokstäver, siffror och `_`, och två fält kan inte ha samma namn. Ett textfält har upp till 64 rader, och textfälten i en dialog rymmer 8192 tecken tillsammans. I ett fält med flera rader räknas även rader som bryts automatiskt, med ungefär 32 tecken på varje, och en `initial`-text som behöver fler rader än fältet har gör att det är tomt. `fields` är ett kortare sätt att lägga till upp till åtta textfält på 32 tecken. Det kopplar varje namn till en etikett, och fälten kommer före de andra.

Ett skjutreglages `start` är mindre än dess `end`, `initial` ligger mellan dem och `step` är inte större än avståndet mellan dem. Reglaget stannar bara på `end` om det är ett helt antal steg dit.

`paragraph(text)` och `item(stack, description: "", tooltip: true, decorations: true)` lägger till upp till 16 texter och items under meddelandet. `stack` är det som `item_make` returnerar, `description` visas bredvid, och `decorations` är antalet och hållbarhetsmätaren.

En plugin som själv skriver specens NBT anger `inputs`, en lista med compounds som har `kind` (`text`, `checkbox`, `choice` eller `number`), `name`, `label` och argumenten ovan med samma namn. Där är `options` en lista med `{id, label}`. `body` är en lista med `{text}` och `{item, description, tooltip, decorations}`. `max_length` och `lines` är int, ett skjutreglages värden float, och det som är av eller på byte. En server från före `inputs` och `body` returnerar `bad_argument` för en spec som har någon av dem. Alla servrar där `abi_version` är 1.18 eller nyare tar emot båda.

Lägg till en hanterare `@on_dialog fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError` och ta med dess del i `@plugin`. Svaret ger objektet, spelaren, ett knappindex räknat från noll och värdena efter fältets namn. Värdena kommer från klienten, så lita inte på texten i dem: den kan ha tecken som ingen kan skriva i fältet, till exempel `§`. Ett svar som dialogen inte kan ha gett, till exempel med ett alternativ den inte har eller en text som är för lång, når aldrig pluginen. En nyare dialog ersätter den föregående. Varje visning godtar högst ett svar. Omladdning ogiltigförklarar den gamla visningen, och dialoger överlever inte en hot restart.

`/nick` frågar efter ett smeknamn och visar det före spelarens namn:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx, VIRTUAL_KIND_DIALOG}
import calcite.attrs.{command, on_dialog, permission, plugin}
import calcite.kit.{Dialog, DialogAnswer, Source, Text}

@plugin(id: "nick", name: "Nicknames", version: "0.1.0")
pub struct Nicknames {
    use_nick: UseNick
    nick: Nick
    answered: Answered
}

@permission("nick.use")
pub struct UseNick {}

@command("nick", requires: "nick.use")
pub fn nick(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    var ask = Dialog { title: "Nickname", buttons: ["Save", "Cancel"] }
    ask.fields.insert("nickname", "What should people call you?")
    try ctx.virtual_show(try ctx.virtual_create(VIRTUAL_KIND_DIALOG, ask.spec()), player)
}

@on_dialog
pub fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError {
    try ctx.virtual_destroy(answer.object)
    if answer.button != 0 { return }
    let given = if let text = answer.fields.find("nickname") { text.copy() } else { String() }
    // The text comes from the client, so nothing but letters gets into the markup.
    var clean = String()
    for b in given.to_bytes() {
        if (b >= 65 and b <= 90) or (b >= 97 and b <= 122) { clean.push_str(String.from_utf8([b]) ?? String()) }
    }
    try ctx.player_set_prefix(answer.player, if clean.is_empty() { String() } else { "[{clean}] " })
}
```

Det här formuläret frågar efter en färg och ett tal:

```calx
var form = Dialog { title: "Order wool", buttons: ["Order", "Cancel"] }
let wool = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:white_wool")
try form.item(try ctx.item_make(wool, 1, []), description: "Sheared today")
var colours = LinkedMap<String, String>()
colours.insert("white", "White")
colours.insert("red", "Red")
form.choice("colour", "Colour", colours)
form.number("count", "How many", 1.0, 64.0, step: 1.0)
form.checkbox("gift", "Wrap it")
```

### Dialoger på pausskärmen {#pause-screen-dialogs}

`pause_dialog_set(dialog)` lägger en knapp på spelarnas Esc-skärm som öppnar en dialog från din plugin, och `dialog_show(player, dialog)` visar en spelare en dialog direkt. Båda tar dialogen så som den står i ett datapaket, som NBT, och kräver `virtual`. Klienten gör själv det som knapparna säger, som att köra ett kommando som spelaren, så ingen `@on_dialog`-hanterare anropas.

- `pause_dialog_set` gäller spelare som ansluter från och med då. Anropa den i `"server_started"`, innan någon kan ansluta, och i `@on_reload`, eftersom en direkt omladdning tar bort dialogen. Ett tomt värde tar också bort den.
- Knappens text är dialogens `external_title`. Dess `title` står ovanför dialogen.
- Båda returnerar `bad_argument` för en dialog som vanilla inte kan läsa. `pause_dialog_set` returnerar `wrong_phase` medan servern startar.

[Exemplet Servers](../../plugins/samples/README.md#servers) använder båda.

## Kamera och gräns {#camera-and-border}

Kameran tar `world`, `pos` (tre double) och valfri `rotation` (yaw och pitch, två float). Den fungerar i åskådarens värld, inom räckhåll och i en chunk som redan skickats till åskådaren. Gränsen tar valfria `center` (två double), `size` (double), `warning_blocks` och `warning_time` (icke-negativa heltal, tid i sekunder). Utelämnade fält använder vanillas standardvärden. Det högsta handtaget vinner; att dölja det återställer nästa vy eller spelets egen. Den verkliga gränsen ändras inte.

## Virtuell HUD {#virtual-hud}

Bossmätare, sidopaneler, lag och poster i tab-listan skickas bara till sina åskådare, i vilken dimension som helst. Att avsluta kastar den spelarens vy; omladdning tar bort pluginens objekt. Där sidopaneler eller lagmedlemskap överlappar vinner det högsta objekthandtaget. Att ta bort det återställer nästa överlägg eller den aktuella världens poängtavla.

Textfält tar strängar eller textkomponenter. Uppdateringar kan utelämna oförändrade fält men kan inte byta poängtavlans läge.

- `VIRTUAL_KIND_BOSS_BAR`: `title` är obligatorisk. `progress` är en float från 0 till 1 (standard 1). Heltalen `color`, `overlay` och `flags` har standardvärdet 0 och godtar 0 till 6, 0 till 4 respektive 0 till 7.
- `VIRTUAL_KIND_SCOREBOARD`: Standardläget `mode: sidebar` tar `title` och upp till 15 text-`lines`. `mode: team` tar `title`, valfria `prefix` och `suffix`, heltalet `color` (-1 för ingen, eller 0 till 15), och upp till 64 olika namn på poänginnehavare i `members` (40 byte vardera). `mode: list` och `mode: below_name` tar `title` och ett `scores`-compound med upp till 64 namn på poänginnehavare (upp till 40 byte vardera) mappade till NBT-int. Det högsta handtaget vinner oberoende per visningsplats. Att ta bort det återställer nästa överlägg eller den aktuella världens mål.
- När du skapar en post (`mode: entry`) med `VIRTUAL_KIND_TAB_LIST` krävs `label`. Heltalen `latency` (millisekunder) och `order` är icke-negativa och har standardvärdet 0. Poster med högre `order` kommer först. `mode: header_footer` tar `header` och `footer`. Det högsta handtaget vinner. Att ta bort det återställer nästa överlägg eller rensar båda fälten.

`mode: sidebar` godtar också upp till 15 `entries` i stället för `lines`. Varje compound har en text-`label`, en NBT-int `score` (negativa värden tillåtna) och ett valfritt `number_format`: `{mode:"blank"}` döljer talet, `{mode:"styled",style:{bold:1b}}` stilsätter det, och `{mode:"fixed",text:"Points"}` ersätter det med text. Utan format visas talet som ett vanligt heltal. En uppdatering som sätter `entries` ersätter `lines`, och tvärtom.

`mode: team` godtar också `name_tag_visibility` (`always`, `never`, `hideForOtherTeams`, `hideForOwnTeam`), `collision_rule` (`always`, `never`, `pushOtherTeams`, `pushOwnTeam`), och NBT-bytebooleanerna `friendly_fire` och `see_friendly_invisibles` (`0b` eller `1b`). Standardvärdena är `always`, `always` och `0b` för båda flaggorna. De här inställningarna skickas bara till åskådaren och ändrar inte kollisioner eller strid på serversidan.

Med behörigheten `virtual` kan du använda `calcite.boss_bars` för att visa en bossmätare för utvalda spelare. Ange titeln med `BossBar.named` eller sätt `title` till en textkomponent. Som standard är mätaren full, rosa och utan indelning. Alla effekter är avstängda.

```calx
import calcite.{AbiError, Player, RegionCtx, VIRTUAL_KIND_BOSS_BAR, VirtualObject}
import calcite.boss_bars.{BarColor, BarFlags, BarOverlay, BossBar}

pub fn charge(ctx: RegionCtx, player: Player) -> VirtualObject ! AbiError {
    var bar = BossBar.named("Charge")
    bar.color = some(BarColor.Blue)
    bar.overlay = some(BarOverlay.Notched10)
    bar.flags = some(BarFlags { darken_screen: true })
    let handle = try ctx.virtual_create(VIRTUAL_KIND_BOSS_BAR, try bar.spec())
    try ctx.virtual_show(handle, player)
    return handle
}

pub fn halfway(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = BossBar { progress: some(0.5f32) }
    try ctx.virtual_update(handle, try patch.spec())
}
```

Fält som du utelämnar vid en uppdatering behåller sina värden. `progress` måste vara ett ändligt tal från och med 0 till och med 1. Om du anger `flags` ersätts `darken_screen`, `play_music` och `create_fog` samtidigt. Använd `some(BarFlags {})` för att stänga av alla tre. `virtual_hide` döljer mätaren för en spelare och `virtual_destroy` tar bort den för alla.

Bygg en resultattavla med `calcite.scoreboards`. Använd `Sidebar.plain` för enkla rader eller `SidebarRows.Entries` för att ange poäng och talformat för varje rad. Använd `ScoreView` med `ScoreSlot.PlayerList` eller `ScoreSlot.BelowName` för att visa poäng vid spelarnas namn.

Börja med `var team = TeamView.named("Blue")` för att skapa ett lag och ange `team.members = some(["Alex"])`. Skicka `VIRTUAL_KIND_SCOREBOARD` och `try team.spec()` till `virtual_create`. Visa laget för en spelare med `virtual_show`. Dölj namnskyltarna genom att definiera `let patch = TeamView { name_tag_visibility: some(NameTagVisibility.Never) }` och skicka handtaget och `try patch.spec()` till `virtual_update`. Om du utelämnar `members` är Alex kvar i laget. Med `members: some(List<String>())` tar du bort alla medlemmar ur det virtuella laget.

Med behörigheten `virtual` kan du använda `calcite.tab_list` för att anpassa spelarlistan som en viss spelare ser. Skapa ett separat objekt för varje läge med `VIRTUAL_KIND_TAB_LIST` och `.spec()`. Använd `TabEntry` för en post, `TabHeader` för sidhuvud och sidfot och `HiddenPlayers` för de spelare du vill dölja. Du kan inte byta läge när du uppdaterar objektet.

```calx
import calcite.{AbiError, Player, RegionCtx, Uuid, VIRTUAL_KIND_TAB_LIST, VirtualObject}
import calcite.tab_list.{HiddenPlayers, TabEntry, TabHeader}
import std.nbt.{Tag}

pub fn show_tab_entry(ctx: RegionCtx, viewer: Player) -> VirtualObject ! AbiError {
    var entry = TabEntry.named("Blue team")
    entry.latency = some(35)
    entry.order = some(2)
    let handle = try ctx.virtual_create(VIRTUAL_KIND_TAB_LIST, try entry.spec())
    try ctx.virtual_show(handle, viewer)
    return handle
}

pub fn clear_tab_footer(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = TabHeader { footer: some(Tag.String("")) }
    try ctx.virtual_update(handle, try patch.spec())
}

pub fn set_hidden_players(ctx: RegionCtx, handle: VirtualObject, players: own List<Uuid>) ! AbiError {
    let hidden = HiddenPlayers { players: players }
    try ctx.virtual_update(handle, try hidden.spec())
}
```

Skicka handtaget för ett `TabHeader`-objekt till `clear_tab_footer`. Utelämna `header` för att behålla sidhuvudet. Ange `some(Tag.String(""))` för det fält du vill tömma. Till `set_hidden_players` skickar du handtaget för ett `HiddenPlayers`-objekt och högst 64 olika `calcite.Uuid`-värden (`most` och `least`). Varje uppdatering ersätter hela listan. Med en tom lista visas åter alla spelare som bara det här objektet dolde. `hidden.spec()` skriver varje UUID som en sträng.

`mode: hidden_players` tar `players`, en lista med upp till 64 olika spelar-UUID som strängar. Varje UUID förblir olistat för den här åskådaren medan något visat objekt döljer det, även när den spelaren återansluter. Att dölja en post i tab-listan tar inte bort profilen och påverkar inte entiteten eller dess skin. Att dölja eller förstöra det sista sådana objektet, eller ladda om dess plugin, återställer posten. En hot restart behåller döljandena från inlästa pluginer och återställer poster som bara dolts av pluginer som inte laddades.

## Falska block {#fake-blocks}

Ett falskt blockobjekt är en mängd blocktillstånd i en värld:

| Fält | Typ | Är |
| --- | --- | --- |
| `world` | String | Världen, som `"overworld"` eller `"minecraft:the_nether"`. Obligatoriskt vid skapande. |
| `blocks` | Lista med compounds | Vart och ett en `pos`, en `IntArray` med x, y och z, och ett `state`, ett blocktillstånds-id som `Int`. |

En uppdatering kan ange vilket fält som helst, och behåller det som den inte anger. Inga andra fält tillåts, en position får förekomma en gång, och ett tillstånd måste vara ett som servern har. Ett objekt håller högst 4096 block, en spec högst 256 KiB, och varje spelare ser högst 65536 falska block över alla pluginers objekt.

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_FAKE_BLOCK, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command a row of `state` blocks only they see.
fn row_for(ctx: RegionCtx, src: Source, x: i32, y: i32, z: i32, state: i32) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var blocks = List<Tag>()
    for i in 0..5 {
        var b = LinkedMap<String, Tag>()
        b.insert(String("pos"), Tag.IntArray([x + i, y, z]))
        b.insert(String("state"), Tag.Int(state))
        blocks.push(Tag.Compound(b))
    }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("blocks"), Tag.List(blocks))
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_BLOCK, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

Där två objekt som visas för en spelare täcker samma position vinner det som skapades sist. Att dölja eller förstöra det visar det andra igen, eller det verkliga blocket där inget finns kvar.

Bara klienten ser ett falskt block. Servern fortsätter att använda det verkliga för allt den avgör:

- Ljus kommer från det verkliga blocket. Klienten ljussätter det falska som den skulle göra med vilket block som helst som den fått skickat.
- Klienten kolliderar med det falska blocket och servern gör det inte. En spelare som står på ett falskt golv över luft svävar för servern, som sparkar ut hen för flygning efter 80 tickar som den skulle göra med en spelare på ett block som bara hens klient har. När klienten säger att den är på marken med ingenting under sig skickar servern blocken under spelaren igen, och de visar det falska golvet.
- Ett falskt block döljer det verkliga blockets blockentitet: dess data skickas inte medan det falska blocket visas, och skickas igen när det döljs. En falsk kista eller skylt får ingen blockentitet, så den visas tom eller blank.

## Falska entiteter och hologram {#fake-entities-and-holograms}

Ett falskt entitetsobjekt är en entitet av vilken typ som helst som en klient kan få skickad, utom en enderdrake. Ett hologram är en textvisning som vänder sig mot den som tittar på den, med sin text gjord av rader.

| Fält | Typ | Är |
| --- | --- | --- |
| `world` | String | Världen. Obligatoriskt vid skapande. |
| `pos` | Lista med 3 double | Var den är: x, y och z. Obligatoriskt vid skapande. |
| `rotation` | Lista med 2 float | Dess yaw och pitch, i grader. 0 och 0 om inget anges. |
| `range` | Int | Hur många block bort, i sidled, en spelare ser den från, 1 upp till dess typs egen räckvidd, som också är standard. |
| `type` | String | Bara falsk entitet. Dess entitetstyp, som `"zombie"` eller `"minecraft:block_display"`. Obligatoriskt vid skapande. |
| `data` | Int | Bara falsk entitet. Spawnpaketets data, som ett fallande blocks tillstånds-id, som varje klient får skickat som den numrerar det tillståndet, som för ett verkligt fallande block. 0 om inget anges. |
| `invisible` | Byte | Bara falsk entitet. 1 för osynlig, 0 om inte. |
| `pose` | String | Bara falsk entitet. Dess pose, med sitt namn i gemener, som `"crouching"` eller `"sleeping"`. |
| `name` | String | Bara [falsk spelare](#fake-players). Dess namn, 1 till 16 tecken. En falsk spelare måste ha ett. |
| `skin` | Compound | Bara [falsk spelare](#fake-players). Dess skin, som `player_skin` ger det. Ett tomt är standardskinnet, som också används om inget anges. |
| `equipment` | Compound | Bara falsk entitet av en levande typ. Det den håller och bär, som `item_make` ger det, per plats: `mainhand`, `offhand`, `head`, `chest`, `legs`, `feet`, `body` och `saddle`. En tom compound tömmer platsen. Kräver API 1.65. |
| `look_range` | Int | Bara falsk entitet av en levande typ. Hur många block bort en spelare får vara för att den ska titta på spelaren, 0 till 64. Varje spelare ser att den tittar på just dem, och spelare längre bort ser den vänd enligt `rotation`. 0 om det inte anges, alltså aldrig. Kräver API 1.65. |
| `lines` | Lista | Bara hologram. Varje rad en sträng eller en textkomponent, högst 256. |
| `nbt` | Compound | Värden som entitetens sparade data har dem, från listan nedan. |

`nbt` kan ange `CustomName`, `CustomNameVisible`, `Silent`, `NoGravity`, `Glowing` och `TicksFrozen` för alla typer. En block-, föremåls- eller textvisning kan också ange sina visningsfält (`transformation`, `billboard`, `brightness`, `view_range`, `shadow_radius`, `shadow_strength`, `width`, `height`, `glow_color_override`, `interpolation_duration`, `start_interpolation`, `teleport_duration`), och sina egna: `block_state`; `item` och `item_display`; eller `text`, `line_width`, `text_opacity`, `background`, `shadow`, `see_through`, `default_background` och `alignment`. En interaktion kan ange `width`, `height` och `response`. Ett värde läses som entitetens egen inläsning läser det, så ett som den inte kan läsa lämnas med sitt standardvärde. Ett holograms text kommer från dess `lines`, inte `nbt`.

En uppdatering kan ange vilka av dessa fält som helst och behåller resten. Värden i `nbt` läggs till de som angetts tidigare. En ny `type` tar den typens räckvidd om inte `range` anges, och behåller bara de `nbt`-värden som alla typer kan ha. En falsk spelares `name` och `skin` försvinner också, liksom `equipment` och `look_range`. I en uppdatering ändrar `equipment` bara de platser som anges. Varje spelare ser högst 4096 falska entiteter över alla pluginers objekt. Ett objekts fält, med dess rader och varje uppdaterings `nbt`-värden, tar högst 256 KiB, dess strängar högst 65535 byte vardera i Modified UTF-8, och dess listor och compounds högst 512 nivåer djupt som en hot restart för dem vidare, där en rad ligger fyra nivåer in och ett `nbt`-värde två. De räknas mot ett anrops 1048576 falska block som ett, och ett till för varje 16 byte. En uppdatering som bara ger `pos`, `rotation` eller båda räknas som ett, och ett till för varje spelare den visas för, så utelämna de andra fälten när du flyttar en entitet. En plugins falska entiteter och hologram tar högst 32 MiB totalt, och ett skapande eller en uppdatering utöver det ger `denied`.

En uppdatering kan också ge `animation`, som en falsk entitet av en levande typ gör en gång: `swing_main_hand`, `swing_off_hand` eller `hurt`. Handen svingar som föremålet i den gör, och `hurt` låter inte. Bara spelare som har entiteten inom räckvidd just då ser den, och inget av den sparas. Ange den ensam eller med `pos` och `rotation`, som tillsammans inte räknas som mer än en förflyttning. Kräver API 1.65.

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_HOLOGRAM, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command two lines of text only they see.
fn sign_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("pos"), Tag.List([Tag.Double(x), Tag.Double(y), Tag.Double(z)]))
    spec.insert(String("lines"), Tag.List([Tag.String(String("Welcome")), Tag.String(String("to the shop"))]))
    let o = try ctx.virtual_create(VIRTUAL_KIND_HOLOGRAM, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

En spelare får en falsk entitet som hen visas skickad när den är i en chunk som hens klient har, och inte längre bort i sidled än sin räckvidd eller hens renderingsavstånd, vilket som är minst, som för en verklig entitet. Den tas bort när den hamnar utanför det, och skickas igen när den kommer tillbaka. En förflyttning eller en ändring av dess värden skickas som sådan, och ett byte av typ, värld, namn eller skin tar bort den och skickar den igen.

Bara klienten ser en falsk entitet. Den rör sig inte, faller inte och låter inte av sig själv. Dess nätverks-id är negativt, så den tar aldrig eller delar ett med en verklig entitet. Om en plugins råa paket spawnar en verklig entitet med en falsk entitets id på en klient flyttas den falska till ett annat id på den klienten.

Prenumerera på `virtual_interact` för att få attacker och användningar på dina egna spawnade falska entiteter. Händelsen ger spelaren, det virtuella objektets handtag och åtgärden. En användning inkluderar också handen, träffpositionen relativt entiteten och om spelaren höll smyg nedtryckt. De här tre värdena kommer från klienten. Ingen vanilla-åtgärd körs, och klick på en falsk entitet som tagits bort av en pluginomladdning ignoreras.

## Falska spelare {#fake-players}

En falsk entitet av typen `player` är en falsk spelare, till exempel en butiksägare. Det kräver API 1.65. En äldre server svarar med `bad_argument`.

`calcite.kit.FakeEntity` bygger specifikationen. Börja med en tom för en uppdatering och ange bara det som ändras.

```calx
import calcite.{AbiError, REGISTRY_ITEM, RegionCtx, VIRTUAL_KIND_FAKE_ENTITY, VirtualObject}
import calcite.kit.{FakeEntity, Source}

// Shows the player who ran the command a guard only they see, with their own skin and a sword.
fn guard_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var guard = FakeEntity.player("Guard")
    guard.place(x, y, z, "overworld")
    guard.look(16)
    try guard.skin(try ctx.player_skin(player))
    let sword = try ctx.item_make(try ctx.id_resolve(REGISTRY_ITEM, "minecraft:iron_sword"), 1, [])
    try guard.wear("mainhand", sword)
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_ENTITY, guard.bytes())
    try ctx.virtual_show(o, player)
    return o
}

// Has the guard step to a place and swing its sword.
fn strike(ctx: RegionCtx, guard: VirtualObject, x: f64, y: f64, z: f64) ! AbiError {
    var step = FakeEntity {}
    step.place(x, y, z)
    step.animate("swing_main_hand")
    try ctx.virtual_update(guard, step.bytes())
}
```

Den fungerar som andra falska entiteter, även när någon klickar på den. Den finns inte i tab-listan, och servern räknar den inte som en spelare. Klienten föreslår ändå namnet när någon skriver i chatten.

Texten ovanför huvudet är dess `name`, inte `CustomName`. Vill du färga eller dölja texten, eller lägga till något före eller efter, skapar du ett [lag](#virtual-hud) med namnet i `members` och visar det för samma spelare. En falsk spelare med samma namn som en riktig delar lag med den, så ett prefix eller en färg på den ena syns även på den andra.

Klienten visar bara skin som Mojang har signerat, så ange även `signature`. Utan den visas standardskinnet.

## Visa något en enda gång {#showing-something-once}

Sex anrop ändrar vad en enskild spelare ser och lämnar inget att dölja eller förstöra efteråt. Världen, entiteten och det alla andra ser förblir som de är. Även de kräver behörigheten `virtual`.

| Anrop | Visar | Varar tills |
| --- | --- | --- |
| `player_show_blocks` | Upp till 4096 andra block. | Klienten får blocket skickat igen. |
| `player_show_block_entity` | Andra data i en blockentitet, som texten på en skylt. | Klienten får andra data eller ett annat block där, eller spelaren tar sönder det. |
| `player_show_destroy_progress` | Sprickor i ett block. | Du tar bort dem, eller 20 sekunder har gått. |
| `player_show_equipment` | Annan utrustning på en spelare, mobb eller ett rustningsställ. | Det som verkligen finns på platsen ändras, eller klienten tappar entiteten ur sikte. |
| `player_show_effect` | En effekt på en levande entitet. | Du visar den som borta. |
| `player_show_entity_event` | En entitets händelse, som en totem som används. | Den har spelats upp. |

Servern sparar inget om vad den har visat. Den skickar ett block igen när blocket ändras, dess chunk skickas igen eller spelaren använder det, och även så snart spelaren står på det utan att något egentligen finns där. Ett golv som visas så här försvinner alltså under spelaren. Att ta sönder ett visat block där inget egentligen finns tar inte bort det, eftersom klienten sätter tillbaka det. Använd ett [falskt block](#fake-blocks) eller en [falsk entitet](#fake-entities-and-holograms) för allt som ska ligga kvar.

`calcite.illusions` bygger det anropen behöver och återställer saker. Här går en boss vapen sönder mot ett block som bara `viewer` ser, tills `mend` visar vad som verkligen finns där:

```calx
import calcite.{AbiError, BlockPos, Entity, Player, RegionCtx}
import calcite.equipment.{Slot}
import calcite.illusions.{ShownBlocks, ShownGear, break_event, crack_stage, restore_gear}

fn shatter(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos, state: u32) ! AbiError {
    var block = ShownBlocks {}
    block.put(at, state)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, try crack_stage(0.5f32))
    var gear = ShownGear {}
    try gear.wear(Slot.MainHand, [])
    try gear.send(ctx, viewer, boss)
    try ctx.player_show_entity_event(viewer, boss, break_event(Slot.MainHand))
}

fn mend(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos) ! AbiError {
    var block = ShownBlocks {}
    block.restore(at)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, -1)
    try restore_gear(ctx, viewer, boss)
}
```

Det klienten inte har utelämnas utan fel: block i chunkar som den inte har fått och entiteter som är för långt bort för den eller [dolda för den](players.md#hiding-players-and-entities). Några saker att känna till:

- En effekt som spelaren ser på sig själv verkar på spelarens egen klient. Levitation lyfter spelaren, och servern sparkar ut spelaren för flygning.
- En klient avslutar aldrig en effekt själv. `hide_effect` visar den som borta, och `restore_effect` visar spelare det de verkligen har.
- Sprickor hör till den som gör dem och visas i ett block åt gången. För sprickor som ingen gör anger du ett tal under 0 i stället för entiteten. Alla plugins delar på de talen.
- En liveinstans kan göra de tre första anropen, med ett tal för sprickorna. De andra letar efter en entitet i en region och misslyckas där med `unsupported`.

## Omladdningar och omstarter {#reloads-and-restarts}

En omladdning tar bort den gamla versionens objekt från varje spelare när den nya versionen har laddats, och de gamla handtagen är inaktuella från och med då. Om omladdningen misslyckas behåller den gamla versionen sina objekt. Att ladda ur en plugin, eller inaktivera den efter en krasch, tar bort dess objekt.

En hot restart för vidare varje objekt utom dialoger, med dess handtag och vem som ser det. En spelare som stannar i spelet fortsätter att se det hen såg, och en som skickas genom konfigurationen igen får sina chunkar skickade med de falska blocken i. Falska entiteter tas bort och skickas igen när spelaren tas över. Om en plugin inte laddas i den nya processen tas dess objekt bort och de verkliga blocken skickas igen. Om det som förs vidare överskrider en gräns, som totalen på 128 MiB, tas objekten som inte får plats, i den ordning de skapades, bort på samma sätt.

En spelare som lämnar ser ingenting när hen återansluter. Visa objekten för hen igen.

En behållarskärm utan något block bakom är `inventory_open_virtual`, under [Inventarier](inventories.md). `player_set_prefix` och `player_set_suffix`, under [Spelare](players.md), använder också behörigheten `virtual`.

Referens: [virtual](api/virtual.md).
