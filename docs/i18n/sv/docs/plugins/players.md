---
title: Spelare
description: Hitta spelare, läsa var de är, och skicka meddelanden till, teleportera och ändra dem.
---

# Spelare

En plugin namnger en spelare med ett `Player`-handtag. Hanterare får ett från händelsen (`e.player("player")`), och `server_players`, `player_by_name` och `player_by_uuid` slår upp spelare. Ett handtag står för en session: när spelaren lämnar säger `player_online` nej och de andra anropen misslyckas med `stale_handle`.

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

Ändringar ställs i kö och tillämpas i ordning när hanteraren returnerar. Senare läsningar i samma anrop ser dem redan, så `player_game_mode` returnerar det nya läget direkt efter `player_set_game_mode`.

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

## Läsa en spelare {#reading-a-player}

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `player_location(player)` | En `Location`: världens handtag, `x`, `y`, `z`, `yaw` och `pitch`. | `out_of_region`, `stale_handle`. |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`, `GAME_MODE_CREATIVE`, `GAME_MODE_ADVENTURE` eller `GAME_MODE_SPECTATOR`. | `out_of_region`, `stale_handle`. |
| `player_abilities(player)` | En `Abilities`: `flags` (1 osårbar, 2 flyger, 4 får flyga, 8 kreativ: bryter block direkt och förbrukar inga föremål), `fly_speed` och `walk_speed`. | `out_of_region`, `stale_handle`. |
| `player_experience(player)` | En `ExperienceStatus` med bekräftad `level`, mätarandel `progress` och lagrad `total` (`XpTotal`) när återanropet började. Väntande ändringar från `player_give_experience` är uteslutna. | `wrong_phase` om ögonblicksbilden inte är tillgänglig. `out_of_region`, `stale_handle`. |
| `player_advancement_done(player, id)` | Om spelaren har slutfört ett framsteg som `minecraft:story/root`. Bara ett känt, ofullständigt framsteg returnerar `false`. | `bad_argument` för ett ogiltigt id, `not_found` för ett okänt framsteg. `wrong_phase` om ögonblicksbilden inte är tillgänglig. `out_of_region`, `stale_handle`. |
| `player_entity(player)` | Spelarens `Entity`, för `entity_snapshot`. Att återuppstå, byta värld eller lämna gör den inaktuell. | `unsupported` innan spelarens entitet finns. `out_of_region`, `stale_handle`. |
| `player_inventory(player)` | Spelarens inventarium, för det här anropet. Se [Inventarier](inventories.md). | `out_of_region`, `stale_handle`. |
| `player_selected_slot(player)` | Index för spelarens valda plats i snabbfältet, `0` till `8` (motsvarar snabbfältets platser i `player_inventory`). | `out_of_region`, `stale_handle`. |
| `player_merchant(player)` | En `Merchant` för handelsmenyn som spelaren har öppen: handlarens `entity`, en bybos handels-`xp` och `level`, och `flags` (1 en bybo, inte en vandrande handlare; 2 den har en arbetsplats). En vandrande handlares `xp` och `level` är 0. | `not_found` när ingen handelsmeny är öppen. `out_of_region`, `stale_handle`. |

## Ändra en spelare {#changing-a-player}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `player_send(player, text, overlay)` | Skickar ett systemmeddelande, eller en rad ovanför snabbfältet när `overlay` är true. `text` är en NBT-textkomponent, som `Text.component` skapar. `tell` omsluter det. | `bad_layout` om `text` inte är NBT, `bad_argument` om det inte är en textkomponent eller är över 1 MiB. `stale_handle` för en spelare som håller på att lämna. |
| `player_teleport(player, to)` | Flyttar spelaren till en `Location`. Inom regionen sker det direkt. Annars lämnas spelaren över till målets region efter att dess chunkar har lästs in. Kräver `world_write`. | `bad_argument` om en koordinat, yaw eller pitch inte är ändlig, om X eller Z inte är från -30 000 000 upp till men inte med 30 000 000, eller om Y inte är från -20 000 000 upp till men inte med 20 000 000. `bad_handle` om `to.world` inte är en värld. `stale_handle` för en värld som inte är inläst. |
| `player_teleport_cost(player, to, levels)` | Ställer en förflyttning i kö för `levels` erfarenhetsnivåer. Kräver `world_write`. Noll fungerar som `player_teleport`. En betald förflyttning kontrollerar saldot igen och drar bara vid ankomst. Att ändra koordinater inom den begärda världen är tillåtet. Avbrott, omdirigering av värld, en oinläst målchunk eller för få nivåer vid förflyttningen kostar ingenting. | Felen från `player_teleport`, plus `bad_argument` för en negativ kostnad, `denied` för för få nivåer vid begäran och `wrong_phase` om erfarenhetens ögonblicksbild inte är tillgänglig. |
| `player_set_game_mode(player, mode)` | Ändrar spelläget, som `/gamemode` gör. Kräver `player_admin`. | `bad_argument` för ett okänt läge. |
| `player_heal(player, amount)` | Läker en levande spelare i den här regionen efter ett lyckat anrop, upp till hens nuvarande maximum. Kräver `world_write`. Det vanliga hälsopaketet rapporterar ändringen. Det kan anropas från `item_consumed`. | `bad_argument` för en negativ eller icke-ändlig mängd. Det återupplivar inte en död spelare. |
| `player_give_experience(player, points)` | Ger en levande spelare i den här regionen erfarenhetspoäng efter ett lyckat anrop, som `/xp add <player> <points> points` gör: nivån, mätaren och summan uppdateras och skickas till klienten igen. Negativa `points` tar bort poäng, ned till 0. Kräver `world_write`. | `stale_handle` eller `not_found` för en spelare som inte är här eller saknar entitet. |
| `player_merchant_reset(player)` | Drar nya erbjudanden för bybon vars handelsmeny spelaren har öppen, som vanilla drar en bybos första erbjudanden för dess yrke och nivå, och visar dem för spelaren med deras priser. Tillämpas när anropet returnerar, om menyn fortfarande är öppen. Kräver `world_write`. Vilka bybor som får återställas avgör pluginen: läs `player_merchant` först. | `not_found` när ingen handelsmeny är öppen. `bad_argument` för en vandrande handlares. |
| `player_set_abilities(player, abilities)` | Ändrar förmågorna och skickar dem till klienten. Kräver `player_admin`. | `bad_argument` för flaggor över 15, flygning utan får flyga, eller en hastighet utanför 0 till 1. |
| `player_kick(player, reason)` | Kopplar från spelaren med en orsak. | `unsupported`. |
| `player_transfer(player, server, port)` | Skickar spelaren till en annan server, som `/transfer` gör. Sändningen ställs i kö: när hanteraren eller återanropet som gjorde anropet returnerar utlöses `"player_transfer"` som för `/transfer`, och ett avbrott kastar sändningen. Anroparen ser utfallet i sin egen `"player_transfer"`-hanterare. Kräver `player_admin`. | `bad_argument` för en tom `server` eller en över 32767 byte, eller en port utanför 1 till 65535. `denied` i en `"player_transfer"`-hanterare. `stale_handle` för en spelare som håller på att lämna. |
| `player_connection(player)` | Spelarens anslutning, för [egna payloads och råa paket](raw-packets.md). I hanterare för `player_login` och `configuration_start` även spelaren som händelsen gäller, som inte är inloggad ännu. | `stale_handle` för en spelare som inte är inloggad eller håller på att lämna. |

Saknas ännu i värden: `player_kick`. Den returnerar `unsupported`.

## Spelarbannlysningar {#player-bans}

I globala kommandon och schemalagda återanrop låter `moderation` pluginer använda `player_ban_create` för att bannlysa en spelare via UUID. En tillfällig bannlysning låter den första inloggningen efter att den gått ut gå vidare till de återstående åtkomstkontrollerna. Använd `player_ban_read` för att läsa den aktiva bannlysningen och `player_ban_pardon` med dess posttoken för att ta bort den bara om det fortfarande är samma bannlysning.

## Lag, prefix och operatörsnivåer {#teams-prefixes-and-operator-levels}

Dessa fungerar i en region eller den globala instansen, på alla inloggade spelare.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `team_create(team)` | Skapar ett lag i poängtavlan, sparat med världen, om det inte finns något. Kräver `world_write`. | `bad_argument` om inte namnet är 1 till 16 ASCII-bokstäver, siffror, punkter, understreck eller bindestreck. |
| `team_remove(team)` | Tar bort ett lag och dess medlemskap. Kräver `world_write`. | `bad_argument` för ett ogiltigt namn. |
| `team_format(team, color, prefix, suffix)` | Sätter ett lags färg (0 till 15, eller -1 för att återställa) och markeringen före och efter medlemmarnas namn. Andra lagalternativ finns kvar. Ett lag som saknas ignoreras. Kräver `world_write`. | `bad_argument` för ett ogiltigt namn, en färg utanför intervallet eller ett prefix eller suffix över 256 byte. |
| `player_set_team(player, team)` | Flyttar spelaren till ett lag, eller ut ur sitt lag för `""`. Ett lag som saknas ignoreras. Kräver `world_write`. | `bad_argument` för ett ogiltigt namn. `stale_handle` för en spelare som inte är inloggad. |
| `player_set_prefix(player, prefix)` | Visar markering före spelarens namn i chatten, i tab-listan och i en etikett ovanför hens huvud, tills den rensas med `""`. Den ändrar varken lag eller signerad chatt. Kräver `virtual`. | `bad_argument` över 256 byte. `stale_handle`. |

Använd `player_prefix(player)` för att läsa det gällande pluginprefixet från spelarens ögonblicksbild som en NBT-textkomponent. Det utesluter poängtavlans lag och ändringar som fortfarande står i kö. För ett tillfälligt prefix som `[AFK]`, använd `player_set_prefix_layer(player, prefix)` med `virtual`. Det nyaste lagret hamnar före äldre lager och grundprefixet. Att uppdatera ett lager behåller dess position; att skicka `""` rensar bara ditt lager. Lager tas bort vid frånkoppling, urladdning av pluginen eller lyckad omladdning.
| `player_set_op_level(player, level)` | Ger spelaren en operatörsnivå från 0 till 4 tills den rensas, hen kopplar från eller pluginen laddas ur. `ops.json` ändras inte. Kräver `session_op`. | `bad_argument` utanför 0 till 4. `stale_handle`. |
| `player_clear_op_level(player)` | Tar bort pluginens operatörsnivå, tillbaka till spelarens sparade. Kräver `session_op`. | `stale_handle`. |

`session_op` beviljas aldrig på begäran, inte ens till en betrodd plugin. Operatören beviljar den i `plugins/capabilities.toml`.

## Titlar, mat och böcker {#titles-food-and-books}

Med ABI 1.1 skickar `player_send_title` tidsinställningarna i tickar, sedan underrubriken och titeln. Skicka NBT-textkomponenter, eller tomma bytes för att lämna en rad oförändrad. `player_clear_title` rensar båda raderna och kan återställa tidsinställningarna till klientens standard.

`player_food` returnerar matnivån (0 till 20) och mättnaden (0 upp till matnivån), inklusive ändringar som förberetts av det aktuella anropet. `player_set_food` kräver `world_write`, synkroniserar klienten och lämnar utmattningen orörd.

Med `virtual` öppnar `player_open_book` en skriven bok som skickas som en NBT-föremålsstack utan att ändra spelarens inventarium. Klienten rapporterar inte sidvändningar eller att boken stängs. Använd en [dialog](virtual-objects.md) om du behöver bekräfta en åtgärd.

## Tillfälliga skins {#temporary-skins}

Läs den senast synliga texturen med `player_skin`. För att prova ett annat utseende anropar du `player_set_skin`. Spelaren kan behöva återuppstå eller byta dimension för att se det. `player_reset_skin` tar bara bort din plugins lager.

Referens: [player](api/player.md).
