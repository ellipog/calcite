---
title: Spelare
description: Hitta spelare, läsa var de är, och skicka meddelanden till, teleportera och ändra dem.
---

# Spelare

En plugin namnger en spelare med ett `Player`-handtag. Hanterare får ett från händelsen (`e.player("player")`), och `server_players`, `player_by_name` och `player_by_uuid` slår upp spelare. Ett handtag står för en session: när spelaren lämnar säger `player_online` nej och de andra anropen misslyckas med `stale_handle`.

En spelare på dödsskärmen är fortfarande online. Inventariet, maten, erfarenheten och framstegen går att läsa, men anrop som ändrar dem eller använder spelarens entitet misslyckas med `stale_handle` tills spelaren återuppstår. Äldre versioner av Calcite nekar även läsningarna.

Importera `calcite.player_history.{PlayerHistory}` och anropa `try PlayerHistory.read(ctx, player)` i en region-, server- eller livehanterare för att läsa data om en levande spelare. Du får poängen på dödsskärmen, sovtid, utmattning, föregående spelläge om det är känt, om spelaren har sett eftertexterna och varningarna från sculkskrikare. Både den senaste dödsplatsen och den valda återuppståndelseplatsen kan saknas. Dimensionens ID och blockets position säger inget om det är säkert att återuppstå där.

Anropet läser hela entitetens NBT-objekt en gång, med samma gränser för region och 1 MiB som `entity_nbt_read`. Återanvänd resultatet under anropet. Använd `PlayerHistory.from_nbt(tag)` om du redan har objektet.

```calx
import calcite.{AbiError, GAME_MODE_ADVENTURE, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell, to_bytes}
import std.nbt.{Tag}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    join: Join
}

// Everyone joins in adventure mode, on the lobby team, with bread in the
// first hotbar slot if it's empty.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if try ctx.player_game_mode(player) != GAME_MODE_ADVENTURE {
        try ctx.player_set_game_mode(player, GAME_MODE_ADVENTURE)
    }
    try ctx.team_create(String("lobby"))
    try ctx.player_set_team(player, String("lobby"))
    let bag = try ctx.player_inventory(player)
    if (try ctx.inventory_get(bag, 0)).is_empty() {
        var bread = LinkedMap<String, Tag>()
        bread.insert(String("id"), Tag.String(String("minecraft:bread")))
        bread.insert(String("count"), Tag.Int(3))
        try ctx.inventory_set(bag, 0, to_bytes(Tag.Compound(bread)))
    }
    let name = try ctx.player_name(player)
    try tell(ctx, player, Text.plain("Welcome, {name}"))
}
```

Pluginen begär `events`, `player_admin` och `world_write` i `plugin.toml`, som beviljas på begäran.

Ändringar ställs i kö och tillämpas i ordning när hanteraren returnerar. Senare läsningar i samma anrop ser redan de flesta av dem, så `player_game_mode` returnerar det nya läget direkt efter `player_set_game_mode`. Undantagen, som erfarenhet, prefix, suffix och skins, anges nedan.

## Regioner {#regions}

De flesta anrop fungerar bara på en spelare i den anropande regionen, och misslyckas med `out_of_region` för en spelare någon annanstans. En hanterare för en händelse om en spelare körs i den spelarens region. Uppslag (`player_by_name`, `player_by_uuid`, `player_online`, `player_name`, `player_uuid`) fungerar i alla regioner, i den globala instansen och på nätverkstråden.

## Hitta spelare {#finding-players}

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `player_by_uuid(uuid)` | Den inloggade spelaren med det UUID:t, eller annars en spelare som servern har sett tidigare. | `not_found`. `wrong_phase` under laddningen. |
| `player_by_name(name)` | Detsamma, efter namn, utan hänsyn till skiftläge. | `not_found`. `wrong_phase` under laddningen. |
| `player_online(player)` | Om spelaren är inloggad, som vid tickens start. Ett handtag från en tidigare session är offline. | `wrong_phase` under laddningen. |
| `player_name(player)` | Spelarens namn. | `stale_handle` för en spelare som servern inte känner till. |
| `player_uuid(player)` | Spelarens UUID. | `stale_handle`. |
| `player_locale(player)` | Språket som klienten är inställd på, som `en_us`. Det fungerar också på nätverkstråden, för alla inloggade spelare. | `stale_handle`. `out_of_region` i en region eller den globala instansen för en spelare i en annan region. |

Ett handtag för en spelare som är offline men har setts tidigare fungerar bara med `player_name`, `player_uuid` och `player_online`.

## Kontoprofiler {#account-profiles}

Från API 1.160 kan du bara köa uppslag med `player_profile_by_name` eller `player_profile_by_uuid` från `GlobalCtx` eller från `ServerCtx` med `whole_world`. Begär först `events` och `net_http` och prenumerera på `"player_profile_result"`. Namn får innehålla 1 till 16 ASCII-bokstäver, siffror eller understreck.

Uppslag kan inte köas av leverantörer, tjänstehanterare, kod för kommandoförslag eller liveinstanser, vid `server_stopping` eller när pluginen laddas ur. Om ett kommando svarar med ett fel kastar servern de uppslag som kommandot köade.

Varje godkänd begäran ger ett positivt `i64`-värde som motsvarar `request` i händelsen. Servern tar upp till 4 förfrågningar ur kön per tick och skickar högst 1 till kontotjänsterna. Varje begäran räknas mot gränserna på 8 per plugin och 64 för hela servern tills resultatet har levererats. En full kö ger `budget_exceeded`.

Leveransen upphör när pluginen läses in på nytt eller inaktiveras. Pågående tjänsteanrop tar upp plats tills servern har hämtat svaren.

Uppslagen och `/fetchprofile` använder samma profilcache med begränsat utrymme. Ett namnuppslag kan läsa en giltig koppling till ett UUID. Det skapar inga offlineidentiteter och ändrar varken sparade användare eller deras ordning efter senaste användning. Använd `cache_only: true` för att undvika nätverksanrop.

Läs händelsen med `ProfileResult.read(e)`. Vid `ok` innehåller `profile` UUID, namn och egenskaper med eventuella signaturer. Egenskaperna följer ordningen i händelsen, som kan skilja sig från ordningen i tjänstens svar. `cached` gäller även för sparade negativa svar. `not_found` betyder att inget konto stämmer, eller med `cache_only` att cachen saknar det. `io_error` betyder att kontotjänsterna misslyckades, vilket inte säger något om kontot. När de avvisar en förfrågan för att det var för många skickar servern inga uppslag till dem på 60 sekunder, och efter tre fel i rad inga på 30 sekunder. Ett uppslag som behöver dem får `io_error` direkt under den tiden. I händelsen betyder `budget_exceeded` att profilen var för stor för att skickas.

Exemplet behöver även `commands`. Den som kör kommandot får förfrågans nummer. Servern loggar antalet egenskaper eller resultatets status.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}
import calcite.profiles.{ProfileResult}

@plugin(id: "profilecheck", api: "1.160")
pub struct ProfileCheck {
    lookup: Lookup
    ready: Ready
}

@command("cachedprofile")
pub fn lookup(ctx: GlobalCtx, name: String) -> Text ! Text {
    let request = try ctx.player_profile_by_name(name, cache_only: true)
    return Text.plain("Queued request {request}")
}

@on("player_profile_result")
pub fn ready(ctx: GlobalCtx, e: Event) ! AbiError {
    let result = try ProfileResult.read(e)
    if let profile = result.profile {
        let count = profile.properties.len()
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned {count} properties")
    } else {
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned status {result.status}")
    }
}
```

## Läsa en spelare {#reading-a-player}

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `player_location(player)` | En `Location`: världens handtag, `x`, `y`, `z`, `yaw` och `pitch`. | `out_of_region`, `stale_handle`. |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`, `GAME_MODE_CREATIVE`, `GAME_MODE_ADVENTURE` eller `GAME_MODE_SPECTATOR`. | `out_of_region`, `stale_handle`. |
| `player_abilities(player)` | En `Abilities`: `flags` (1 osårbar, 2 flyger, 4 får flyga, 8 kreativ: bryter block direkt och förbrukar inga föremål), `fly_speed` och `walk_speed`. | `out_of_region`, `stale_handle`. |
| `player_experience(player)` | En `ExperienceStatus` med bekräftad `level`, mätarandel `progress` och lagrad `total` (`XpTotal`) när återanropet började. Väntande ändringar från `player_give_experience` är uteslutna. | `wrong_phase` om ögonblicksbilden inte är tillgänglig. `out_of_region`, `stale_handle`. |
| `player_enchantment_seed(player)` | Fröet som ett förtrollningsbord gör den här spelarens erbjudanden av, som det var när återanropet började. | `wrong_phase` om ögonblicksbilden inte är tillgänglig. `out_of_region`, `stale_handle`. |
| `player_advancement_done(player, id)` | Om spelaren har slutfört ett framsteg som `minecraft:story/root`. Bara ett känt, ofullständigt framsteg returnerar `false`. | `bad_argument` för ett ogiltigt id, `not_found` för ett okänt framsteg. `wrong_phase` om ögonblicksbilden inte är tillgänglig. `out_of_region`, `stale_handle`. |
| `player_advancement(player, id)` | Hur långt spelaren har kommit i ett framsteg, med tidpunkten för varje kriterium. `AdvancementProgress.read` tolkar det: se [Framsteg](#advancements). | `bad_argument`, `not_found`, `budget_exceeded`, `unsupported`, `out_of_region`, `stale_handle`. |
| `player_entity(player)` | Spelarens `Entity`, för `entity_snapshot`. Att återuppstå, byta värld eller lämna gör den inaktuell. | `unsupported` innan spelarens entitet finns. `out_of_region`, `stale_handle`. |
| `player_inventory(player)` | Spelarens inventarium, för det här anropet. Se [Inventarier](inventories.md). | `out_of_region`, `stale_handle`. |
| `player_selected_slot(player)` | Index för spelarens valda plats i snabbfältet, `0` till `8` (motsvarar snabbfältets platser i `player_inventory`). | `out_of_region`, `stale_handle`. |
| `player_merchant(player)` | En `Merchant` för handelsmenyn som spelaren har öppen: handlarens `entity`, en bybos handels-`xp` och `level`, och `flags` (1 en bybo, inte en vandrande handlare; 2 den har en arbetsplats). En vandrande handlares `xp` och `level` är 0. | `not_found` när ingen handelsmeny är öppen. `out_of_region`, `stale_handle`. |

Använd `player_chunk_sent(player, chunk_x, chunk_z)` för en chunk. För flera anropar du `player_sent_chunks(player)` en gång och använder `contains(x, z)`, `contains_key(key)` eller `next()`. En chunk som väntar på sin första sändning saknas även om servern redan spårar entiteterna där. Inget anrop läser in chunks eller väntar på klienten. Ögonblicksbilden ändras inte. En chunk som måste skickas på nytt räknas inte som skickad medan den väntar. I `chunk_watch` i en live-instans räknas de chunks som är på väg ut inte ännu.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.sent_chunks.{SentChunks}

pub fn visible(ctx: RegionCtx, p: Player) -> i32 ! AbiError {
    var chunks = try SentChunks.read(try ctx.player_sent_chunks(p))
    var count = 0
    while let chunk = chunks.next() {
        if chunk.z < 0 { count += 1 }
    }
    return count
}
```

Varje resultat från `next()` har en värld, X och Z. `key()` lagrar X i de lägsta 32 bitarna och Z i de högsta. Börja om med `rewind()`. Ger `stale_handle` för en spelare som har lämnat eller som dog och inte är i någon värld, `out_of_region` för en i en annan region, `wrong_phase` medan klienten konfigureras om eller spelaren byter värld, `not_found` medan vyn hålls tillbaka vid inspelning eller uppspelning, och `unsupported` i ett anrop som inte når anslutningen.

## Receptbok {#recipe-book}

Använd `RecipeBook.read(ctx, player)` i ett region-, server- eller liveanrop som kan läsa spelarens entitet. Anropet läser hela den sammansatta taggen på en gång. Gränsen på 1 MiB för `entity_nbt_read` gäller. Har du redan taggen kan du använda `RecipeBook.from_nbt(tag)`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.recipe_book.{RecipeBook}

pub fn highlighted(ctx: RegionCtx, player: Player, id: String) -> bool? ! AbiError {
    let book = (try RecipeBook.read(ctx, player)) else return none
    return some(book.highlighted.contains(id))
}
```

Om `recipeBook` saknas blir resultatet `none`. En tom bok har två tomma mängder. `known` innehåller recepten som spelaren har lärt sig och `highlighted` de som fortfarande är markerade för visning. Båda bevarar den sparade ordningen på ID:n med namnrymd. Efter en omladdning kan båda innehålla ID:n för borttagna recept. Att spelaren kan ett recept innebär inte att spelaren kan tillverka föremålet.

För `crafting`, `furnace`, `blast_furnace` och `smoker` visar `open` och `filtering` om fliken är öppen och om spelaren har valt att bara visa recept som går att använda nu.

## Framsteg {#advancements}

`calcite.advancements` läser de framsteg som servern har laddat, efter att alla datapaket har tillämpats, och hur långt en spelare har kommit i ett av dem. Använd det i ett region-, server- eller liveanrop med API 1.171.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.advancements.{Advancement, AdvancementProgress}

pub fn to_go(ctx: RegionCtx, player: Player) -> String ! AbiError {
    let goal = try Advancement.read(ctx, "minecraft:adventure/adventuring_time")
    let progress = try AdvancementProgress.read(ctx, player, goal.id)
    if progress.done { return String("Done") }
    return "{progress.remaining().len()} of {goal.criteria.len()} criteria to go"
}
```

`Advancement.ids(ctx)` listar id:t för varje laddat framsteg, även receptens. `Advancement.read` ger framstegets `name` så som chatten visar det, dess `criteria` och dess plats i trädet med `parent`, `root` och direkta `children`. `requirements` har grupper av kriterier, och spelaren behöver ett ur varje. `display` är `none` om framsteget aldrig visas. `root` är `none` om en föregångare inte är laddad.

`AdvancementProgress.read` anger med `done` om spelaren är klar. `awarded()` och `remaining()` delar upp kriterierna, och `obtained(criterion)` ger tidpunkten i millisekunder sedan 1970 UTC. Spelet sparar hela sekunder, så millisekunderna försvinner när spelaren ansluter igen eller datapaketen laddas om. Båda resultaten är kopior. Läs dem igen efter en ändring.

Ett okänt framsteg ger `not_found` och ett felaktigt id ger `bad_argument`. Ett resultat över 1 MiB ger `budget_exceeded`, och ett anrop som inte når serverns data eller spelarens anslutning ger `unsupported`. Anropen bakom detta är `advancement_list`, `advancement_info` och `player_advancement`.

En native plugin kan också ändra läget i sin [liveinstans](live-instance.md#players). Där ger `progress.award(ctx, criterion)` spelaren ett kriterium och `progress.revoke(ctx, criterion)` tar tillbaka det. Båda returnerar om något ändrades. Belöningar finns kvar när ett kriterium tas tillbaka.

## Ändra en spelare {#changing-a-player}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `player_send(player, text, overlay)` | Skickar ett systemmeddelande, eller en rad ovanför snabbfältet när `overlay` är true. `text` är en NBT-textkomponent, som `Text.component` skapar. `tell` omsluter det. | `bad_layout` om `text` inte är NBT, `bad_argument` om det inte är en textkomponent eller är över 1 MiB. `stale_handle` för en spelare som håller på att lämna. |
| `player_teleport(player, to)` | Flyttar spelaren till en `Location`. Inom regionen sker det direkt. Annars lämnas spelaren över till målets region efter att dess chunkar har lästs in. Kräver `world_write`. | `bad_argument` om en koordinat, yaw eller pitch inte är ändlig, om X eller Z inte är från -30 000 000 upp till men inte med 30 000 000, eller om Y inte är från -20 000 000 upp till men inte med 20 000 000. `bad_handle` om `to.world` inte är en värld. `stale_handle` för en värld som inte är inläst, eller för en spelare som är död, håller på att återuppstå eller lämnar. `denied` i en `"player_teleport"`-hanterare, där händelsens eget `to` ändras i stället. |
| `player_teleport_request(player, to)` | Begär att en spelare teleporteras när målområdets chunkar är klara. Kräver en prenumeration på `player_teleport_result`. Begäran väntar på barriären även inom en region. Ger `wrong_phase` utanför det egna anropet eller utan prenumeration och `budget_exceeded` när 8 resor väntar för den här spelaren eller 256 på servern, alla pluginer inräknade. | Samma kontroll av spelare och mål som i `player_teleport`. Kräver `world_write`. |
| `player_move_by(player, by)` | Flyttar spelaren en sträcka i världen de är i, som `/tp @s ~100 ~ ~` gör. Deras spel lägger till den där de är just då, så de fortsätter att gå och se sig omkring, vilket `player_teleport` avbryter. Använd den mellan två platser som ser likadana ut. Kräver `world_write`. | Samma fel som `player_teleport`, med `bad_argument` om någon del av sträckan inte är ändlig eller om den leder utanför de gränserna. |
| `player_teleport_cost(player, to, levels)` | Ställer en förflyttning i kö för `levels` erfarenhetsnivåer. Kräver `world_write`. Noll fungerar som `player_teleport`. En betald förflyttning kontrollerar saldot igen och drar bara vid ankomst. Att ändra koordinater inom den begärda världen är tillåtet. Avbrott, omdirigering av värld, en oinläst målchunk eller för få nivåer vid förflyttningen kostar ingenting. | Felen från `player_teleport`, plus `bad_argument` för en negativ kostnad, `denied` för för få nivåer vid begäran och `wrong_phase` om erfarenhetens ögonblicksbild inte är tillgänglig. |
| `player_teleport_cost_points(player, to, points)` | Ställer en förflyttning i kö för `points` erfarenhetspoäng, som är värda lika mycket på alla nivåer. Poängen upp till spelarens nivå och dem i mätaren räknas, inte `total`. I övrigt som `player_teleport_cost`: drar bara vid ankomst och kräver `world_write`. | Felen från `player_teleport_cost`, med `denied` för för få poäng vid begäran. |
| `player_set_game_mode(player, mode)` | Ändrar spelläget, som `/gamemode` gör. Kräver `player_admin`. | `bad_argument` för ett okänt läge. |
| `player_heal(player, amount)` | Läker en levande spelare i den här regionen efter ett lyckat anrop, upp till hens nuvarande maximum. Kräver `world_write`. Det vanliga hälsopaketet rapporterar ändringen. Det kan anropas från `item_consumed`. | `bad_argument` för en negativ eller icke-ändlig mängd. Det återupplivar inte en död spelare. |
| `player_spin_attack(player, ticks, damage, item)` | Startar en snurrattack på 1 till 1200 tick för en levande spelare efter ett lyckat anrop. En ny snurr ersätter den förra, även en från en treudd, och 0 tick avslutar den. Använd en ändlig, icke-negativ grundskada. Skicka en NBT-stack eller en tom byteföljd för att attackera utan vapen. Kopian sliter inte på föremålen i händerna. En yxa som skickas så här slår inte ut en sköld, och i en snurr utan vapen kan ett svärd i huvudhanden fortfarande ge ett svepande slag. Anropet ger ingen knuff, inget lyft och inget ljud. Snurren slutar vid kollision, när tiden går ut eller när spelaren blir åskådare. Kräver `world_write`. | `denied` för åskådare och spelare som rider, utom med 0 tick. `bad_argument` vid ogiltiga värden, `bad_layout` för byte som inte är NBT. `stale_handle` för en spelare som är död eller på väg ut, `out_of_region` för en som inte är här, `unsupported` för en utan entitet. `wrong_phase` om servern inte kan läsa en stack än. Begäran förkastas om anropet misslyckas eller spelaren återuppstår eller byter värld. |
| `player_give_experience(player, points)` | Ger en levande spelare i den här regionen erfarenhetspoäng efter ett lyckat anrop, som `/xp add <player> <points> points` gör: nivån, mätaren och summan uppdateras och skickas till klienten igen. Negativa `points` tar bort poäng, ned till 0. Kräver `world_write`. | `stale_handle` eller `out_of_region` för en spelare som inte är här eller saknar entitet. |
| `player_give_levels(player, levels)` | Ger hela nivåer efter ett lyckat anrop, som `/xp add <player> <levels> levels`. Mätaren är lika full som förut. Negativa `levels` tar bort nivåer, ned till nivå 0 och en tom mätare. Kräver `world_write`. | `stale_handle` eller `out_of_region` för en spelare som inte är här eller saknar entitet. |
| `player_set_experience(player, experience)` | Ersätter nivån, mätaren och den lagrade summan. Skicka en `ExperienceStatus` du läste tidigare för att återställa den exakt, till exempel efter ett minispel. Spelar inget nivåljud. Kräver `world_write`. | `bad_argument` för en nivå utanför 0 till 238609311, en andel som inte är från 0 och under 1, eller en negativ summa. |
| `player_show_experience(player, level, progress)` | Visar en annan nivå och mätare bara i spelarens klient, till exempel en nedräkning. Spelarens erfarenhet ändras inte. Det ligger kvar tills den verkliga erfarenheten skickas nästa gång. Visa det `player_experience` läser för att återställa den. | `bad_argument` för en negativ nivå eller en andel utanför 0 till 1. |
| `player_set_enchantment_seed(player, seed)` | Sätter det fröet efter ett lyckat anrop. Ett bord som spelaren har öppet gör om sina erbjudanden vid nästa tick. Samma föremål, frö och bokhyllor ger alltid samma erbjudanden. Kräver `world_write`. | `stale_handle` eller `out_of_region` för en spelare som inte är här eller saknar entitet. |
| `player_merchant_reset(player)` | Drar nya erbjudanden för bybon vars handelsmeny spelaren har öppen, som vanilla drar en bybos första erbjudanden för dess yrke och nivå, och visar dem för spelaren med deras priser. Tillämpas när anropet returnerar, om menyn fortfarande är öppen. Kräver `world_write`. Vilka bybor som får återställas avgör pluginen: läs `player_merchant` först. | `not_found` när ingen handelsmeny är öppen. `bad_argument` för en vandrande handlares. |
| `player_merchant_preview(player, channel)` | `world_write`, `modded_clients`. Reserverar framtida erbjudanden och skickar en förhandsvisning om samma bybos meny är öppen och klienten har annonserat kanalen. Nyttolasten innehåller 0 för en tom lista, annars 1 följt av erbjudandena i vanilla-format. Erbjudandena sparas och blir tillgängliga vid nivåökning. Utan `protocol` i `plugin.toml` returneras `unsupported`. Erbjudandena dras där bybon står vid förhandsvisningen. Priserna tar inte hänsyn till rykte eller Byns hjälte. Vid återställning kan utforskarkartor från grundspelet dras om tills nivån låses upp. Då söker servern i bakgrunden från bybons nuvarande plats. Karterbjudandena visas när kartorna är klara. Om servern inte hittar något mål prövar den ett annat oanvänt erbjudande ur samma uppsättning. Bara grundspelets kartmodifierare med efterföljande kasseringsfilter skjuts upp. Andra datapaket kan fortfarande söka under samma tick. Grupper med redan skapade kartor behålls. För stora nyttolaster utelämnas utan felmeddelande. Begär en ny förhandsvisning efter återställning eller nivåökning. | `not_found` utan öppen meny eller registrerad kanal. `bad_argument` för en vandrande handlare. `denied` om pluginen inte får använda kanalen. |
| `player_set_abilities(player, abilities)` | Ändrar förmågorna och skickar dem till klienten. Kräver `player_admin`. | `bad_argument` för flaggor över 15, flygning utan får flyga, eller en hastighet utanför 0 till 1. |
| `player_kick(player, reason)` | Kopplar från en spelare med en orsak, som `/kick` gör. Frånkopplingen ställs i kö: när hanteraren eller återanropet som gjorde anropet returnerar utlöses `player_kick` som för `/kick`, och ett avbrott behåller spelaren här. Anroparen ser utfallet i sin egen hanterare för `player_kick`. Kräver `player_admin`. | `bad_argument` eller `bad_layout` om orsaken inte är en NBT-textkomponent. `denied` i en hanterare för `"player_kick"` eller `"player_transfer"`. `stale_handle` om spelaren är på väg ut. |
| `player_transfer(player, server, port)` | Skickar spelaren till en annan server, som `/transfer` gör. Sändningen ställs i kö: när hanteraren eller återanropet som gjorde anropet returnerar utlöses `"player_transfer"` som för `/transfer`, och ett avbrott kastar sändningen. Anroparen ser utfallet i sin egen `"player_transfer"`-hanterare. Kräver `player_admin`. | `bad_argument` för en tom `server` eller en över 32767 byte, eller en port utanför 1 till 65535. `denied` i en `"player_transfer"`-hanterare. `stale_handle` för en spelare som håller på att lämna. |
| `player_change_server(player, server)` | Skickar spelaren till en annan server i [nätverket](../guide/network.md), med dess ID i `network.toml`, på anslutningen spelaren redan har. Flytten ställs i kö: när hanteraren eller återanropet som gjorde anropet returnerar utlöses `"player_change_server"`, och ett avbrott kastar flytten. Spelaren spelar vidare här tills den andra servern har plats. Har den inte det stannar spelaren och får veta varför i chatten. Kräver `player_admin`. | `not_found` för en server som inte ingår i nätverket. `bad_argument` för den här servern. `denied` i en `"player_change_server"`- eller `"player_transfer"`-hanterare. `stale_handle` för en spelare som håller på att lämna. |
| `player_connection(player)` | Spelarens anslutning, för [egna payloads och råa paket](raw-packets.md). I hanterare för `player_login` och `configuration_start` även spelaren som händelsen gäller, som inte är inloggad ännu. | `stale_handle` för en spelare som inte är inloggad eller håller på att lämna. |
| `connection_player(connection)` | Det omvända, på nätverkstråden: spelaren på anslutningen som det aktuella anropet gäller, till exempel den som skickade en egen payload. | `wrong_phase` utanför ett nätanrop, eller innan anslutningen är i spelet. |

`calcite.experience` räknar åt dig. `spendable(xp)` ger poängen en spelare kan använda, `to_reach(level)` poängen som krävs för att nå en nivå, `needed(level)` poängen från en nivå till nästa och `from_points(points)` den `ExperienceStatus` de motsvarar. `spend(ctx, player, points)` drar poängen bara om spelaren har råd och säger om den gjorde det. Anropa den en gång per spelare i varje anrop, eftersom den inte ser ändringar som fortfarande väntar. `drop_points(ctx, world, at, points)` släpper klot värda så mycket.

En teleport utlöser `"player_teleport"` med sin `cause`: ett kommando, en enderpärla, en chorusfrukt, en portal eller en plugin.

## Räknare och senaste dödsplats {#counters-and-last-death}

`player_counters(player)` läser allt som servern räknar för en spelare på en gång. En `CounterEdit` från `calcite.player_counters` ändrar det. Båda kräver API 1.177.

| Fält | Vad det räknar | Kan ändras till |
| --- | --- | --- |
| `idle_ms` | Millisekunder sedan spelaren senast gjorde något, så som `player-idle-timeout` räknar dem. | 0, med `mark_active`. |
| `attack_ticks`, `attack_period` | Ticks sedan attackstyrkan senast började om och ticks till en full attack med spelarens attackhastighet. `attack_strength(counters)` ger den andel nästa attack får, från 0 till 1. | 0 ticks, med `restart_attack`. |
| `experience_cooldown` | Ticks tills spelaren kan ta ett nytt erfarenhetsklot. | Ett negativt värde hindrar spelaren från att plocka upp klot tills det ändras. Det blir 0 igen när spelaren återuppstår (även efter eftertexterna), vid anslutning och efter en hot restart. |
| `exhaustion` | Utmattning från hunger. Över 4 drar nästa tick av 4 och förbrukar en mättnadspoäng, eller en matpoäng när mättnaden är slut. | 0 till 40. |
| `food_timer` | Ticks mot nästa gång mat läker eller hunger skadar spelaren. | Endast läsning. |
| `warning_level`, `since_warning`, `warning_cooldown` | Varningar från sculkskrikare, ticks sedan den senaste och ticks tills nästa kan räknas. Efter 12 000 ticks utan någon sjunker nivån med 1. | 0 till 4 för nivån, 0 eller mer för ticks. `warn` lägger till en varning som en sculkskrikare gör. |

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_counters.{CounterEdit, attack_strength}

// In `player_attack_entity`, a parry costs the attacker their attack strength and leaves them hungrier.
pub fn parried(ctx: RegionCtx, attacker: Player) -> bool ! AbiError {
    let now = try ctx.player_counters(attacker)
    if attack_strength(now) < 0.9f32 { return false }
    let tired = (now.exhaustion + 2.0f32).min(40.0f32)
    try CounterEdit { restart_attack: true, exhaustion: some(tired) }.apply(ctx, attacker)
    return true
}
```

Anropa `parried` från `"player_attack_entity"`, som utlöses före slaget. Vid `"entity_damage"` har slaget redan nollställt attackstyrkan, och `parried` ger `false`. Ändringen görs också före slaget, så `restart_attack` försvagar samma slag.

En ändring kräver `world_write`. När anropet har lyckats gör servern hela ändringen så snart händelsen eller [steget](worlds-and-blocks.md#when-blocks-are-set) är över. Fram till dess läser samma anrop och senare hanterare fortfarande de gamla värdena. Om två av dem ökar samma räknare gäller därför bara den sista ändringen. En tom ändring eller ett värde utanför intervallet ger `bad_argument`. En spelare i en annan region ger `out_of_region`, och en som har lämnat, eller som dog och inte är i någon värld, ger `stale_handle`. Klienten får inte veta det, och dess attackmätare räknar själv. Utan SDK:t tar `player_counters_edit` samma ändringar som en post med en bit för varje.

`player_food_rates(player)` läser hur ofta mat läker en spelare och hunger skadar spelaren. `player_set_food_rates(player, rates)` ändrar det bara för den spelaren.

| Fält | Ticks mellan | Normalt |
| --- | --- | --- |
| `saturated_heal_period` | Läkningar vid 20 mat så länge det finns mättnad kvar. | 10 |
| `heal_period` | Andra läkningar, som kräver 18 mat eller mer. | 80 |
| `starve_period` | Skador vid 0 mat. | 80 |

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_counters.{normal_food_rates}

// Food heals someone resting at an inn twice as often, until they leave it.
pub fn rest(ctx: RegionCtx, player: Player, resting: bool) ! AbiError {
    var rates = normal_food_rates()
    if resting { rates.heal_period = 40 }
    try ctx.player_set_food_rates(player, rates)
}
```

Ändringar kräver `world_write`. När anropet har lyckats ändras alla tre värdena samtidigt så snart händelsen eller steget är över. Samma anrop och senare hanterare läser de nya värdena direkt. Läs dem därför först om du vill ändra ett och behålla de andra. Ett värde under 1 misslyckas med `bad_argument` och ändrar inget. Det som `food_timer` har räknat finns kvar, så en kortare period kan vara slut vid nästa tick. Hur kort `starve_period` än är går det minst 10 ticks mellan gångerna hunger skadar en spelare. Den egna läkningen i fredlig svårighetsgrad och spelregeln `natural_health_regeneration` fungerar som förut.

Värdena finns kvar när spelaren byter värld, lämnar End eller går tillbaka till konfigurationen, och när pluginen stängs av. Efter en död, vid anslutning och efter en hot restart har spelaren de normala igen, som `normal_food_rates()` ger. De sparas aldrig.

Använd `"player_join"` och `"hot_restart_adopt"` för att sätta värdena eller en negativ `experience_cooldown` igen. `"player_respawn"` utlöses innan den nya spelaren finns, så det du sätter där misslyckas med `stale_handle` eller går förlorat. Schemalägg i stället en [uppgift för spelaren](tasks-and-messages.md#tasks) där, med en `delay` på 1.

`player_set_last_death(player, world, pos)` ändrar platsen i `PlayerHistory` där en spelare senast dog. Skicka `none` och `BlockPos {}` för att glömma den. Klienten får veta det nästa gång spelaren ansluter, återuppstår eller byter värld, och därefter pekar en tillbakahittande kompass dit. Världen måste vara laddad och Y från -2048 till 2047. Kräver `world_write`.

## Spelarbannlysningar {#player-bans}

Dessa kräver `moderation`, och körs bara i den globala instansens kommandon och schemalagda återanrop (`wrong_phase` på andra ställen). De läser och ändrar samma bannlysningar som `/ban` och `/pardon`, via UUID, så spelaren kan vara offline.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `player_ban_create(uuid, name, expires, reason)` | Bannlyser en spelare när anropet har returnerat. `expires` är Unix-millisekunder, avrundade uppåt till en hel sekund, eller 0 för gott. En tom `reason` använder serverns egen. | `bad_argument` för ett namn som inte är ett spelarnamn, en orsak över 4096 byte, eller ett `expires` som har passerat eller ligger efter år 9999. `conflict` när spelaren redan är bannlyst eller en annan ändring av hens bannlysning väntar. |
| `player_ban_read(uuid)` | Den aktiva bannlysningen som ett NBT-compound: `entry`, `name`, `source`, `created`, och `expires` och `reason` där den har dem. Ändringar som gjorts i det här anropet är inte med. | `not_found` när spelaren inte är bannlyst. |
| `player_ban_pardon(uuid, entry)` | Häver bannlysningen vars `entry`-token `player_ban_read` gav, så att en plugin inte kan häva en bannlysning den inte har sett. En token gäller tills servern startas om. | `not_found` när spelaren inte är bannlyst. `conflict` för en annan post, eller när en annan ändring väntar. |

Den första inloggningen efter att en tillfällig bannlysning har gått ut går vidare till de andra kontrollerna, som vitlistan.

`/tempban` bannlyser någon i ett antal minuter:

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text, now_millis}

@plugin(id: "tempban", name: "Temporary bans", version: "0.1.0")
pub struct TempBan {
    use_tempban: UseTempBan
    tempban: Tempban
}

@permission("tempban.use", default: Access.Op, level: 3)
pub struct UseTempBan {}

@command("tempban", requires: "tempban.use")
pub fn tempban(ctx: GlobalCtx, who: Player, minutes: i32) -> Text ! Text {
    if minutes < 1 { fail Text.plain("Give at least one minute.") }
    let name = try ctx.player_name(who)
    let until = (try now_millis(ctx)) + i64(minutes) * 60000
    try ctx.player_ban_create(try ctx.player_uuid(who), name.copy(), until, String("Take a break."))
    return Text.plain("Banned {name} for {minutes} minutes.")
}
```

En spelare som är inloggad kopplas från med vanillas bannlysningsmeddelande.

## Lag, prefix och operatörsnivåer {#teams-prefixes-and-operator-levels}

Dessa fungerar i en region eller den globala instansen, på alla inloggade spelare.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `team_create(team)` | Skapar ett lag i poängtavlan, sparat med världen, om det inte finns något. Kräver `world_write`. | `bad_argument` om inte namnet är 1 till 16 ASCII-bokstäver, siffror, punkter, understreck eller bindestreck. |
| `team_remove(team)` | Tar bort ett lag och dess medlemskap. Kräver `world_write`. | `bad_argument` för ett ogiltigt namn. |
| `team_format(team, color, prefix, suffix)` | Sätter ett lags färg (0 till 15, eller -1 för att återställa) och markeringen före och efter medlemmarnas namn. Andra lagalternativ finns kvar. Ett lag som saknas ignoreras. Kräver `world_write`. | `bad_argument` för ett ogiltigt namn, en färg utanför intervallet eller ett prefix eller suffix över 256 byte. |
| `player_set_team(player, team)` | Flyttar spelaren till ett lag, eller ut ur sitt lag för `""`. Ett lag som saknas ignoreras. Kräver `world_write`. | `bad_argument` för ett ogiltigt namn. `stale_handle` för en spelare som inte är inloggad. |
| `player_set_prefix(player, prefix)` | Visar markering före spelarens namn i chatten, i tab-listan och i en etikett ovanför hens huvud, tills den rensas med `""`. Den ändrar varken lag eller signerad chatt. Kräver `virtual`. | `bad_argument` över 256 byte. `stale_handle`. |
| `player_set_prefix_layer(player, prefix)` | Detsamma för ett tillfälligt prefix som `[AFK]`, hållet skilt från grundprefixet. Det nyaste lagret hamnar före äldre lager och grundprefixet. Att uppdatera ett lager behåller dess plats, och `""` rensar bara den här pluginens. Lager försvinner när spelaren kopplar från eller pluginen laddas ur eller laddas om. Kräver `virtual`. | `bad_argument` över 256 byte. `stale_handle`. |
| `player_prefix(player)` | Prefixet som pluginer ger spelaren, lager inräknade, som en NBT-textkomponent. Lag och ändringar som fortfarande står i kö är inte med. | `stale_handle`. |
| `player_set_suffix(player, suffix)` | Visar markering efter spelarens namn i chatten och i tab-listan, efter det som spelarens lag lägger till. Etiketten ovanför huvudet är en egen rad över namnet, så där står det efter prefixet. Den ändrar varken lag eller signerad chatt. Bara en plugins suffix visas åt gången: den sista som sätter ett ersätter en annan plugins, och `""` rensar bara den här pluginens. Kräver `virtual`. | `bad_argument` över 256 byte, eller med ett kontrolltecken som en radbrytning. `stale_handle`. |
| `player_suffix(player)` | Suffixet som pluginer har gett spelaren, som en NBT-textkomponent. Lag och ändringar som fortfarande är i kö ingår inte. | `stale_handle`. |
| `player_set_op_level(player, level)` | Ger spelaren en operatörsnivå från 0 till 4 tills den rensas, hen kopplar från eller pluginen laddas ur. `ops.json` ändras inte. Kräver `session_op`. | `bad_argument` utanför 0 till 4. `stale_handle`. |
| `player_clear_op_level(player)` | Tar bort pluginens operatörsnivå, tillbaka till spelarens sparade. Kräver `session_op`. | `stale_handle`. |

`session_op` beviljas när manifestet ber om den, såvida inte operatören nekar den. Med `require-trusted-plugins=true` behöver den en `grant` i `plugins/capabilities.toml`, även för en plugin i `trusted-plugins`. Se [behörigheter](capabilities-and-budgets.md#capabilities).

Ett prefix och ett suffix finns kvar tills de rensas, spelaren lämnar eller pluginen stängs av, och de överlever en omladdning av pluginen. En hot restart tar också bort dem, och `"player_join"` utlöses inte efter en. Sätt därför båda när en spelare ansluter, vid `"hot_restart_adopt"` och varje gång spelarens rang ändras. Att sätta det som redan finns skickar inget.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.attrs.{Access, on, permission, plugin}
import calcite.kit.{Event, has_permission}

@plugin(id: "badges", name: "Badges", version: "0.1.0", api: "1.26")
pub struct Badges {
    staff: Staff
    member: Member
    join: Join
    back: Back
}

@permission("badges.staff", default: Access.Op)
pub struct Staff {}

@permission("badges.member", default: Access.Everyone)
pub struct Member {}

// `[Staff] Steve *` in chat and the tab list. Call it again when a rank changes.
fn show(ctx: RegionCtx, player: Player) ! AbiError {
    let staff = try has_permission(ctx, player, "badges.staff")
    let member = try has_permission(ctx, player, "badges.member")
    try ctx.player_set_prefix(player, if staff { "<red>[Staff]</red> " } else { "" })
    try ctx.player_set_suffix(player, if member { " <gold>*</gold>" } else { "" })
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}

// A hot restart brought them along without a join.
@on("hot_restart_adopt")
pub fn back(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}
```

## Tillfälliga allierade {#temporary-allies}

Från API 1.112 kan en plugin med `world_write` ge en spelare i sin region vapenvila med ett lag på resultattavlan. Till exempel låter `ctx.player_set_ally_rule(player, "camp:visit", "keepers")` en besökare passera vakterna. Lagets varelser och rustningsställ räknas som allierade när spelet kontrollerar det, bland annat vid val av mål och svepattacker. De flesta mobbar som redan är ute efter spelaren ger upp. De slår inte tillbaka om spelaren skadar dem, och spelarens husdjur omfattas inte av vapenvilan. Spelarens lag, PvP och reglerna för direkt skada är oförändrade. Saknas laget får regeln effekt först när det finns ett lag med det namnet.

Använd en nyckel på högst 128 byte i pluginens namnrymd. Samma nyckel ersätter regeln. En spelare kan ha fyra regler samtidigt, alla plugins inräknade. En femte ger `budget_exceeded`. Senare versioner kan tillåta fler. `player_ally_rules(player)` returnerar dina regler i en sammansatt NBT-tagg i nätverksformat, till exempel `{"camp:visit": {team: "keepers"}}`, inklusive väntande ändringar i anropet. Senare versioner kan lägga till fält. `player_remove_ally_rule(player, key)` tar bort en regel. Ett misslyckat anrop förlorar sina ändringar. Reglerna upphör när spelaren kopplar från, pluginen stoppas eller läses in på nytt eller servern startas om.

## Dölja spelare och entiteter {#hiding-players-and-entities}

Från API 1.177 kan en plugin ange vad en spelares klient visar av en annan spelare eller en entitet. Inget annat ändras. En dold spelare rör sig, kolliderar, slår och blir slagen som förut, och kommandon och selektorer hittar fortfarande spelaren.

| Anrop | Verkan | Misslyckas med |
| --- | --- | --- |
| `player_set_view(player, target, view)` | Anger ett `PlayerView` för handtaget till en spelare eller en entitet. `hidden` visar ingenting, och en spelare är också borta från tab-listan och lokaliseringsfältet. `unlisted` håller bara en spelare borta från tab-listan. `shown` avslutar den här pluginens vy. Kräver `virtual`. | `bad_argument` för spelaren själv, eller för `unlisted` med en entitet. `out_of_region` om spelaren eller entiteten inte är i den här regionen. `budget_exceeded` över 1024 mål. |
| `player_view(player, target)` | Läser vyn som spelaren får i bit 0 till 7 och den här pluginens egen i bit 8 till 15. Kräver `virtual`. | `out_of_region`. `stale_handle`. |
| `player_set_list_order(player, order)` | Sätter en spelare på en plats i allas tab-lista. Högre tal kommer först och alla börjar på 0. Kräver `virtual`. | `bad_argument` under 0. `out_of_region`. |
| `player_list_order(player)` | Läser platsen. | `out_of_region`. `stale_handle`. |

`calcite.visibility` kapslar in de här anropen. Den här funktionen döljer någon eller visar dem igen, och returnerar om åskådaren kan se dem nu:

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.visibility.{hide_player, show_player, view_of_player}

pub fn toggle(ctx: RegionCtx, viewer: Player, other: Player) -> bool ! AbiError {
    if (try view_of_player(ctx, viewer, other)).can_see() {
        try hide_player(ctx, viewer, other)
    } else {
        try show_player(ctx, viewer, other)
    }
    return (try view_of_player(ctx, viewer, other)).can_see()
}
```

I `calcite.visibility` ändrar `hide_player` och `show_player` synligheten i världen. `unlist_player` och `list_player` styr spelarlistan separat. Med båda begränsningarna är `ours` lika med `HiddenUnlisted` och klienten ser `Hidden`. Spelaren står fortfarande utanför listan när den visas igen.

Varje plugin har en egen vy och spelaren får den som visar minst. Avslutar du din är någon ändå dold så länge en annan plugin döljer dem. Ett `HiddenPlayers`-objekt räknas också och håller en spelare borta från tab-listan oavsett vy. En läsning har med det som samma anrop har angett.

Att dölja går före [att visa något en enda gång](virtual-objects.md#showing-something-once). Medan en spelare eller entitet är dold når utrustning, effekter, händelser och sprickor som någon plugin visar för den inte fram till åskådaren, och åskådarens klient kan inte göra något med den via dess ID. När den visas igen får åskådaren den som den är då.

Åskådaren måste vara i regionen som anropar, och det måste en entitet också. En annan spelare kan vara var som helst. För att dölja någon för alla anger du det för varje åskådare från regionen som åskådaren är i.

En vy tar slut när pluginen stoppas eller laddas om, när någon av spelarna lämnar, eller när entiteten är borta eller har laddats ur. En hot restart visar också alla igen. Den som kommer in syns tills en plugin döljer dem, så dölj dem på nytt i `"player_join"`. Det som åskådaren rider på syns tills de kliver av.

Det en dold spelare säger i chatten kommer fortfarande fram, men utan den signerade profilen. Ljud, partiklar, projektiler, ändringar av block och markeringar på delade kartor kan fortfarande märkas. Lita inte enbart på att dölja för att bevara en hemlighet.

## Titlar, mat och böcker {#titles-food-and-books}

Dessa kräver ett manifest för API 1.1 och fungerar på en spelare i den anropande regionen.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `player_send_title(player, title, subtitle, fade_in, stay, fade_out)` | Skickar tidsinställningarna, i tickar, sedan underrubriken och titeln. Raderna är NBT-textkomponenter. Tomma bytes lämnar en rad som den var. | `bad_argument` för en negativ tidsinställning, tidsinställningar som tillsammans är mer än 2 147 483 647 eller en rad som inte är en textkomponent. |
| `player_clear_title(player, reset)` | Rensar båda raderna, och återställer tidsinställningarna till klientens egna när `reset` är true. | `out_of_region`, `stale_handle`. |
| `player_set_time(player, mode, ticks)` | Visar den här spelaren en egen tid på dygnet: 1 håller den vid `ticks`, 2 håller den `ticks` före världens och 0 går tillbaka till världens. Det varar tills spelaren lämnar, servern startar om eller pluginen laddas om. | `bad_argument` för ett annat läge, eller `ticks` under 0 i läge 1. `out_of_region`, `stale_handle`. |
| `player_set_weather(player, weather)` | Visar den här spelaren ett eget väder: 0 klart, 1 regn, 2 åska eller -1 för världens. Det varar lika länge. | `bad_argument` för allt annat. `out_of_region`, `stale_handle`. |
| `player_food(player)` | En `FoodStatus`: `food` (0 till 20) och `saturation` (0 upp till `food`), med ändringar som gjorts tidigare i det här anropet. | `out_of_region`, `stale_handle`. |
| `player_set_food(player, food, saturation)` | Sätter båda och meddelar klienten. Utmattningen ändras inte. Kräver `world_write`. | `bad_argument` utanför de intervallen. |
| `player_open_book(player, book)` | Öppnar en skriven bok på spelarens skärm utan att ge den till hen. `book` är en NBT-föremålsstack. Klienten säger inte till när en sida vänds eller boken stängs, så använd en [dialog](virtual-objects.md) för att bekräfta något. Kräver `virtual`. | `bad_argument` om stacken inte är en `minecraft:written_book` med `written_book_content`, eller är över 1 MiB. |

Med `WritableBook` och `WrittenBook` från `calcite.books` redigerar du en fristående kopia. Här skapar `.signed` en signerad kopia. Utkastet har fortfarande en sida och spelaren ser två. För att öppna boken krävs `virtual`. Klienten meddelar inte när spelaren bläddrar.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.books.{BookPage, BookText, WritableBook}
import calcite.kit.{Text}

pub fn show_guide(ctx: RegionCtx, player: Player) ! AbiError {
    var draft = WritableBook {}
    try draft.add_page(BookText.plain("Welcome"))
    var guide = try draft.signed(BookText.plain("Guide"), "Ridge")
    try guide.add_page(try BookPage.from_text(ctx, Text.parse("<gold>Follow the trail"), none))
    try ctx.player_open_book(player, try guide.build(ctx))
}
```

Båda typerna använder `.read(ctx, item)` för att kopiera bokdata från en `ItemEdit`. `.write(ctx, mut item)` kontrollerar boken innan den ändrar innehållet i redigeraren. `.build(ctx)` skapar en ny bokstapel. Om du vill signera spelarens egen bok och fjäderpenna anropar du `.sign(ctx, mut item)` på `WrittenBook`. Föremålet blir en skriven bok och behåller namnet, beskrivningen och andra data. `.write` på en bok och fjäderpenna ger `bad_argument`. Sidnumren för `.set_page` börjar på 1.

`BookText` innehåller den ursprungliga strängen `raw` och den valfria filtrerade strängen `filtered`. `BookPage` använder NBT-textkomponenter i båda fälten. En osignerad bok kan ha högst 100 sidor med upp till 1024 UTF-16-kodenheter per sida. Titeln på en signerad bok får ha högst 32 kodenheter och `generation` går från 0 till 3. Servern kontrollerar formaterade sidor i signerade böcker.

`player_post_effects` läser den ordnade listan över shaders som klienten använder på världen. `player_set_post_effects` tar en lista med ID:n och `player_change_post_effect` tar ett ID och en flagga. Båda anger om listan ändrades. En tom lista tar bort alla effekter. Ändringar når normalt klienten i slutet av tickningen. `player_resend_post_effects` begär ett nytt paket när anropet lyckas. Ändring eller omsändning kräver `world_write`.

Använd en namnlös NBT-lista med strängar, högst 1 024 ID:n och 1 MiB före och efter att namnrymder fyllts i. Ett fullständigt ID får vara högst 32 767 ASCII-byte. Felaktig NBT ger `bad_layout`, ett ogiltigt ID eller en för stor lista ger `bad_argument`. Om en sparad lista överskrider gränserna ger läsning, ändring av en post och omsändning `budget_exceeded`. Du kan fortfarande ersätta eller tömma listan.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "titles", name: "Titles", version: "0.1.0")
pub struct Titles {
    arrive: Arrive
}

// Half a second in, three seconds on screen, one second out.
@on("player_join")
pub fn arrive(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let title = try Text.parse("<gold>Welcome</gold>").component(ctx)
    let below = try Text.plain("Type /help to get started").component(ctx)
    try ctx.player_send_title(player, title, below, 10, 60, 20)
}
```

## Ljud och partiklar för en spelare {#sounds-and-particles-for-one-player}

`player_play_sound(player, sound, at, volume, pitch)` och `player_particles(player, particle, at, spread, count, speed)` skickar till bara den spelaren, på en punkt i hens värld, hur långt bort den än är. `world_play_sound` och `world_particles` i [Världar och block](worlds-and-blocks.md#sounds-and-particles) skickar till alla nära en punkt, och felen står där. För en partikel med alternativ, som färgat damm, ger du spelaren till `particle_show`.

## Utrustningsbonusar {#gear-bonuses}

`player_equipment_effects(player, revision, rows)` ger en spelare effekter för det hen har på sig. Det fungerar bara i en `"player_equipment_changed"`-hanterare och kräver `world_write`. `rows` är ett NBT-compound med effekt-id:n och förstärkare från 0 till 255, och det ersätter det som pluginen gav tidigare. Ett tomt tar bort bonusarna.

- Högst åtta effekter, från `speed`, `haste`, `strength`, `jump_boost`, `resistance`, `fire_resistance`, `water_breathing`, `night_vision`, `slow_falling` och `dolphins_grace`, var och en med `minecraft:` framför.
- De upphör när utrustningen ändras, vid död eller frånkoppling, och när pluginen laddas om. De sparas aldrig.
- `wrong_phase` i en annan hanterare, `denied` för en annan spelare än händelsens, `conflict` för en gammal `revision` eller där händelsen har `unavailable`, `bad_argument` för en annan effekt eller förstärkare.

SDK:ns [hjälpfunktioner för utrustning](inventories.md#equipment-sets-and-stats) bygger `rows` från setbonusar.

## Tillfälliga skins {#temporary-skins}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `player_skin(player)` | Skinnet som andra ser, som ett NBT-compound med en sträng `value` och kanske en `signature`, eller ett tomt för standardskinnet. Ändringar som fortfarande står i kö är inte med. | `stale_handle`. |
| `player_set_skin(player, skin)` | Visar ett annat skin, angivet på samma sätt. Varje plugin har ett lager, och det nyaste läggs överst. Kräver `virtual`. | `bad_argument` för ett `value` över 8192 byte eller en `signature` över 1024, ett som inte är en base64-kodad texturegenskap med en `SKIN`, eller en textur som inte ligger på `textures.minecraft.net`. |
| `player_reset_skin(player)` | Tar bara bort den här pluginens lager. Kräver `virtual`. | `stale_handle`. |

Kontot ändras inte, och ett lager försvinner när spelaren kopplar från eller pluginen laddas ur eller laddas om. Andra ser ett nytt skin en stund senare, eftersom servern begränsar hur ofta den skickar om ett. Spelaren ser det efter att ha återuppstått eller bytt dimension. En klient kan neka en textur vars signatur inte stämmer.

`kit.player_head(ctx, player)` returnerar ett spelarhuvud med skinnet som andra ser, som en föremålsstacks NBT.

I en [liveinstans](live-instance.md#players) fungerar de här anropen för varje spelare, och `live_player` med flera verkar direkt.

## Texturer och huvuden {#textures-and-heads}

`ProfileTextures` från `calcite.profiles` läser skin, mantel och elytra i en lista med profilegenskaper, till exempel dem i en `PlayerProfile`. Ändra fälten och skriv tillbaka dem med `write`. Andra egenskaper lämnas som de är. `read` misslyckas med `bad_layout` om texturerna är felaktiga.

En `Texture` är hashen som den heter på spelets texturserver, 40 till 64 hexadecimala siffror med gemener. `Texture.at` tar hela adressen och nekar alla andra servrar. Inget hämtas, så en hash utan textur märks inte.

En signatur gäller bara texturerna den kom med. Efter en ändring gör `write` en egenskap utan signatur och tid. Klienter visar då standardskinnet på en spelare, medan huvuden inte behöver någon signatur. Samma texturer lämnar egenskapen som den var. Servern skickar signaturer vidare utan att kontrollera dem, så att det finns en bevisar ingenting.

`HeadProfile` är profilen för ett spelarhuvud. `of_item` läser den från en föremålsstack och `put_on` sätter den, även med det som ett resurspaket lägger till. Med bara ett namn eller ett ID slår spelet upp spelaren. Så här görs ett huvud av en hash:

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{new_item}
import calcite.profiles.{HeadProfile, ProfileTextures, Skin, Texture}

fn trophy(ctx: RegionCtx, hash: String) -> List<u8> ! AbiError {
    var head = HeadProfile {}
    ProfileTextures { skin: some(Skin { texture: try Texture.of(hash) }) }.write(mut head.properties)
    var item = try new_item("player_head")
    try head.put_on(mut item)
    return try item.build(ctx)
}
```

`text()` ger huvudet för en textrad, och `item_hover(ctx, item)` ger det `hover_event` som visar en föremålsstack. `visible_skin(ctx, player)` läser skinnet som andra ser som en egenskap, och `skin()` gör om en egenskap till bytena för `player_set_skin`.

Referens: [player](api/player.md).
