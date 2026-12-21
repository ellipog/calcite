---
title: Spillere
description: Finn spillere, se hvor de er, send meldinger, teleporter dem og endre egenskapene deres.
---

# Spillere

En plugin viser til en spiller med et handle av typen `Player`. Håndterere får et slikt handle fra hendelsen (`e.player("player")`), og du kan slå opp spillere med `server_players`, `player_by_name` og `player_by_uuid`. Et handle gjelder én økt. Når spilleren logger ut, svarer `player_online` nei, og de andre kallene gir feilen `stale_handle`.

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

Pluginen ber om `events`, `player_admin` og `world_write` i `plugin.toml`. Disse rettighetene gis på forespørsel.

Endringer legges i kø og utføres i rekkefølge når håndtereren returnerer. Senere lesinger i samme kall ser dem med en gang. Derfor gir `player_game_mode` den nye spillmodusen rett etter `player_set_game_mode`.

## Regioner {#regions}

De fleste kall virker bare på spillere i regionen kallet kommer fra. For andre spillere får du `out_of_region`. Håndtereren for en hendelse som gjelder en spiller, kjører i spillerens region. Oppslag (`player_by_name`, `player_by_uuid`, `player_online`, `player_name`, `player_uuid`) virker i alle regioner, i den globale instansen og på nettverkstråden.

## Finn spillere {#finding-players}

| Kall | Resultat | Mulige feil |
| --- | --- | --- |
| `player_by_uuid(uuid)` | Den påloggede spilleren med oppgitt UUID, ellers en spiller serveren har sett før. | `not_found`. `wrong_phase` ved innlasting. |
| `player_by_name(name)` | Samme oppslag etter navn, uten forskjell på store og små bokstaver. | `not_found`. `wrong_phase` ved innlasting. |
| `player_online(player)` | Om spilleren var pålogget ved starten av ticken. Et handle fra en tidligere økt regnes som frakoblet. | `wrong_phase` ved innlasting. |
| `player_name(player)` | Spillernavnet. | `stale_handle` for en spiller serveren ikke kjenner. |
| `player_uuid(player)` | Spillerens UUID. | `stale_handle`. |
| `player_locale(player)` | Språket klienten bruker, for eksempel `en_us`. Virker også på nettverkstråden for alle påloggede spillere. | `stale_handle`. `out_of_region` i en region eller den globale instansen for en spiller i en annen region. |

Et handle for en frakoblet spiller som serveren har sett før, virker bare med `player_name`, `player_uuid` og `player_online`.

## Les spillerdata {#reading-a-player}

| Kall | Resultat | Mulige feil |
| --- | --- | --- |
| `player_location(player)` | En `Location` med handlet til verdenen, `x`, `y`, `z`, `yaw` og `pitch`. | `out_of_region`, `stale_handle`. |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`, `GAME_MODE_CREATIVE`, `GAME_MODE_ADVENTURE` eller `GAME_MODE_SPECTATOR`. | `out_of_region`, `stale_handle`. |
| `player_abilities(player)` | En `Abilities` med `flags` (1 usårbar, 2 flyr, 4 kan fly, 8 creative med øyeblikkelig knusing av blokker og uten å bruke opp items), `fly_speed` og `walk_speed`. | `out_of_region`, `stale_handle`. |
| `player_experience(player)` | En `ExperienceStatus` med nivået `level`, andelen av måleren som er fylt `progress` og den lagrede totalsummen `total` (`XpTotal`) ved starten av tilbakekallet. Ventende endringer fra `player_give_experience` er utelatt. | `wrong_phase` hvis øyeblikksbildet mangler. `out_of_region`, `stale_handle`. |
| `player_advancement_done(player, id)` | Om spilleren har fullført et fremskritt som `minecraft:story/root`. Bare et kjent, ufullført fremskritt gir `false`. | `bad_argument` ved ugyldig ID og `not_found` ved ukjent fremskritt. `wrong_phase` hvis øyeblikksbildet mangler. `out_of_region`, `stale_handle`. |
| `player_entity(player)` | Spillerens `Entity` til bruk med `entity_snapshot`. Den blir ugyldig når spilleren respawner, bytter verden eller logger ut. | `unsupported` før spillerens entitet finnes. `out_of_region`, `stale_handle`. |
| `player_inventory(player)` | Spillerens inventar for dette kallet. Se [Inventar](inventories.md). | `out_of_region`, `stale_handle`. |
| `player_selected_slot(player)` | Indeksen til spillerens valgte plass på hotbaren, fra `0` til `8` (som plassene på hotbaren i `player_inventory`). | `out_of_region`, `stale_handle`. |
| `player_merchant(player)` | En `Merchant` for den åpne handelsmenyen med selgerens `entity`, landsbyboerens `xp` og `level` for handel samt `flags` (1 landsbyboer i stedet for vandrende handelsmann, 2 har en arbeidsplass). For en vandrende handelsmann er `xp` og `level` lik 0. | `not_found` når ingen handelsmeny er åpen. `out_of_region`, `stale_handle`. |

## Endre en spiller {#changing-a-player}

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `player_send(player, text, overlay)` | Sender en systemmelding eller en linje over hotbaren når `overlay` er true. `text` er en NBT-tekstkomponent laget med `Text.component`. `tell` pakker inn kallet. | `bad_layout` hvis `text` ikke er NBT, `bad_argument` hvis den ikke er en tekstkomponent eller er over 1 MiB. `stale_handle` hvis spilleren er på vei ut. |
| `player_teleport(player, to)` | Flytter spilleren til en `Location`. Innenfor regionen skjer det straks. Ellers overføres spilleren til målregionen når chunkene der er lastet inn. Krever `world_write`. | `bad_argument` hvis en koordinat eller vinkel ikke er endelig, hvis X eller Z ligger utenfor [−30 000 000, 30 000 000), eller hvis Y ligger utenfor [−20 000 000, 20 000 000). `bad_handle` hvis `to.world` ikke er en verden. `stale_handle` for en verden som ikke er lastet inn. |
| `player_teleport_cost(player, to, levels)` | Legger en teleportering i kø til en pris av `levels` erfaringsnivåer. Krever `world_write`. Null fungerer som `player_teleport`. En betalt reise sjekker saldoen på nytt og trekker nivåer først ved ankomst. Koordinatene i ønsket verden kan endres. Avbrutt reise, endret målverden, en ulastet målchunk eller for få nivåer ved avreise gir ingen trekk. | Feilene fra `player_teleport` pluss `bad_argument` ved negativ pris, `denied` ved for få nivåer når reisen bestilles og `wrong_phase` hvis øyeblikksbildet av erfaringen mangler. |
| `player_set_game_mode(player, mode)` | Endrer spillmodusen som med `/gamemode`. Krever `player_admin`. | `bad_argument` for ukjent spillmodus. |
| `player_heal(player, amount)` | Helbreder en levende spiller i regionen opptil gjeldende maksimal helse når kallet lykkes. Krever `world_write`. Den vanlige helsepakken melder fra om endringen. Kan kalles fra `item_consumed`. | `bad_argument` for en negativ eller ikke-endelig verdi. Gjenoppliver ikke døde spillere. |
| `player_give_experience(player, points)` | Gir en levende spiller i regionen erfaringspoeng når kallet lykkes, som med `/xp add <player> <points> points`. Nivået, erfaringslinjen og totalsummen oppdateres og sendes til klienten igjen. Negativ `points` trekker fra poeng ned til 0. Krever `world_write`. | `stale_handle` eller `not_found` hvis spilleren ikke er her eller mangler en entitet. |
| `player_merchant_reset(player)` | Trekker nye tilbud for landsbyboeren spilleren handler med, slik vanilla trekker de første tilbudene for yrket og nivået. Tilbudene og prisene vises når kallet returnerer hvis menyen fortsatt er åpen. Krever `world_write`. Pluginen bestemmer hvilke landsbyboere som kan nullstilles. Les `player_merchant` først. | `not_found` hvis ingen handelsmeny er åpen. `bad_argument` for menyen til en vandrende handelsmann. |
| `player_set_abilities(player, abilities)` | Endrer evnene og sender dem til klienten. Krever `player_admin`. | `bad_argument` for flagg over 15, flyging uten flygetillatelse eller hastighet utenfor 0 til 1. |
| `player_kick(player, reason)` | Kobler fra spilleren med en begrunnelse. | `unsupported`. |
| `player_transfer(player, server, port)` | Sender spilleren til en annen server som med `/transfer`. Overføringen legges i kø. Når håndtereren eller tilbakekallet som ba om overføringen, returnerer, utløses `"player_transfer"` som ved `/transfer`. En avbrytelse stopper overføringen. Den som kaller, ser resultatet i sin egen håndterer for `"player_transfer"`. Krever `player_admin`. | `bad_argument` for tom `server`, lengde over 32 767 byte eller port utenfor 1 til 65 535. `denied` i en håndterer for `"player_transfer"`. `stale_handle` for en spiller på vei ut. |
| `player_connection(player)` | Henter spillerens tilkobling for [egendefinerte nyttelaster og råpakker](raw-packets.md). I håndterere for `player_login` og `configuration_start` virker det også for spilleren hendelsen gjelder, selv om spilleren ennå ikke er pålogget. | `stale_handle` når spilleren er frakoblet eller på vei ut. |

Mangler fortsatt i hosten: `player_kick`. Kallet returnerer `unsupported`.

## Banne spillere {#player-bans}

I globale kommandoer og planlagte tilbakekall lar `moderation` plugins bruke `player_ban_create` til å banne en spiller etter UUID. Når en midlertidig utestengelse utløper, går neste innlogging videre til resten av tilgangskontrollene. Les den aktive utestengelsen med `player_ban_read` og bruk `player_ban_pardon` med oppføringens token for å fjerne den bare hvis det fortsatt er samme utestengelse.

## Lag, prefikser og operatørnivåer {#teams-prefixes-and-operator-levels}

Disse kallene virker i en region eller den globale instansen for alle påloggede spillere.

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `team_create(team)` | Oppretter et lag på poengtavlen hvis det ikke finnes. Laget lagres med verdenen. Krever `world_write`. | `bad_argument` med mindre navnet har 1 til 16 ASCII-tegn bestående av bokstaver, tall, punktum, understrek eller bindestrek. |
| `team_remove(team)` | Fjerner laget og alle medlemskapene. Krever `world_write`. | `bad_argument` for ugyldig navn. |
| `team_format(team, color, prefix, suffix)` | Setter lagfarge (0 til 15, eller −1 for å tilbakestille) og formateringen før og etter medlemmenes navn. Andre laginnstillinger beholdes. Et lag som ikke finnes, ignoreres. Krever `world_write`. | `bad_argument` for ugyldig navn eller farge eller et prefiks eller suffiks over 256 byte. |
| `player_set_team(player, team)` | Flytter spilleren til et lag eller ut av laget ved `""`. Et lag som ikke finnes, ignoreres. Krever `world_write`. | `bad_argument` for ugyldig navn. `stale_handle` for en frakoblet spiller. |
| `player_set_prefix(player, prefix)` | Viser formatert tekst foran spillernavnet i chatten, i spillerlisten og over hodet til du fjerner den med `""`. Verken lag eller signert chat endres. Krever `virtual`. | `bad_argument` ved mer enn 256 byte. `stale_handle`. |

Bruk `player_prefix(player)` for å lese det gjeldende pluginprefikset fra spillerens øyeblikksbilde som en NBT-tekstkomponent. Lag på poengtavlen og endringer som fortsatt står i kø, er utelatt. For et midlertidig prefiks som `[AFK]` bruker du `player_set_prefix_layer(player, prefix)` med `virtual`. Det nyeste laget står før eldre lag og grunnprefikset. Et oppdatert lag beholder plassen sin. Sender du `""`, fjernes bare ditt lag. Lagene fjernes når spilleren kobler fra eller pluginen lastes ut eller lastes inn på nytt uten feil.
| `player_set_op_level(player, level)` | Gir spilleren et operatørnivå fra 0 til 4 til det fjernes, spilleren kobler fra eller pluginen lastes ut. `ops.json` endres ikke. Krever `session_op`. | `bad_argument` utenfor 0 til 4. `stale_handle`. |
| `player_clear_op_level(player)` | Fjerner operatørnivået fra pluginen og gjenoppretter spillerens lagrede nivå. Krever `session_op`. | `stale_handle`. |

`session_op` gis aldri automatisk på forespørsel, heller ikke til betrodde plugins. Operatøren gir rettigheten i `plugins/capabilities.toml`.

## Titler, mat og bøker

Med ABI 1.1 sender `player_send_title` tidsverdiene i tick, deretter undertittelen og tittelen. Send tekstkomponenter i NBT eller en tom bytesekvens for å la en linje stå uendret. `player_clear_title` tømmer begge linjene og kan tilbakestille tidene til klientens standardverdier.

`player_food` gir matnivået (0 til 20) og metningen (0 til matnivået), inkludert ventende endringer fra dette kallet. `player_set_food` krever `world_write`, synkroniserer klienten og lar utmattelsen være uendret.

Med `virtual` åpner `player_open_book` en ferdigskrevet bok som du sender som en stabel med items i NBT-format. Spillerens inventar endres ikke. Klienten melder ikke fra når spilleren blar eller lukker boken. Bruk en [dialog](virtual-objects.md) hvis du trenger bekreftelse på en handling.

## Midlertidige utseender

Bruk `player_skin` for å lese teksturen som var synlig i det siste øyeblikksbildet, og `player_set_skin` for å endre utseendet midlertidig. Spilleren må kanskje gjenoppstå eller bytte dimensjon for å se endringen. `player_reset_skin` fjerner bare laget fra din egen utvidelse.

Se referansen for [spillere](../../../../../docs/plugins/api/player.md).
