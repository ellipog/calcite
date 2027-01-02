---
title: Hendelser
description: Håndter serverens hendelser med @on, endre og avbryt dem og definer egne hendelser for pluginen.
---

# Hendelser

En håndterer er en funksjon med `@on` og hendelsesnavnet. Den kjører i hendelsens virkeområde, enten i regionen der hendelsen inntraff, i den globale instansen eller på nettverkstråden for tilkoblingshendelser. Den mottar hendelsen som en `Event`. `e.get` og `e.player` leser feltene, `ctx.event_set_field` endrer et skrivbart felt og `Event.cancel` avbryter en hendelse som kan avbrytes. Hosten sender bare ut hendelser som en aktiv plugin håndterer. En ubrukt hendelse koster én bittest.

Den første parameteren er konteksten for virkeområdet hendelsen kjører i, `RegionCtx`, `GlobalCtx` eller `NetCtx`, eller `u64`, den rå kontekstverdien. Med konteksten for et virkeområde hendelsen ikke kjører i, bygges ikke pluginen. Tre hendelser kjører i to virkeområder. En håndterer for `"tick_end"` eller `"resource_pack_status"` med en kontekst får bare kallene i sitt eget virkeområde, og en med `u64` får alle. En håndterer for `"command_preprocess"` må ta `u64`, slik at en plugin som blokkerer kommandoer, ikke går glipp av noen. SDK-en bruker disse reglene når pluginen bygges. I en plugin som er bygd med en eldre SDK, får en håndterer alle kall uansett kontekst, så en håndterer for `"tick_end"` med `GlobalCtx` kjører også én gang per aktiv region. Når pluginen er bygd på nytt, kjører den én gang per tick.

## Eksempel {#example}

Spillere med navn som begynner på `A`, kommer og går uten melding. Alle andre får pluginens egen melding.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    quit: Quit
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "arrived")
}

@on("player_quit")
pub fn quit(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "left")
}

fn announce(ctx: RegionCtx, e: Event, what: str) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    if name.starts_with("A") {
        try ctx.event_set_field(String("message"), [])
    } else {
        let message = try Text.plain("{name} {what}").component(ctx)
        try ctx.event_set_field(String("message"), message)
    }
}
```

Pluginen ber om rettigheten `events` i `plugin.toml`. Den innvilges på forespørsel.

## Rekkefølge og avbrudd {#order-and-cancelling}

`@on` tar en prioritet som kan være `Priority.Early`, `Priority.Normal` (standard), `Priority.Late` eller `Priority.Observe`. Håndtererne kjører i denne rekkefølgen. Innenfor hver prioritet kjører plugins i avhengighetsrekkefølge og deretter etter ID. En avbrutt hendelse går videre til senere håndterere, som kan oppheve avbruddet. Håndterere med `Observe` ser utfallet og kan ikke endre det. Et veto i `player_break_check` eller `block_break_check` kan ikke oppheves.

Handlingene til en håndterer, for eksempel teleportering eller endring av inventar, trer i kraft når den returnerer, selv om en senere håndterer avbryter hendelsen. Bruk en `Observe`-håndterer hvis pluginen bare skal reagere på det som faktisk skjedde. Den ser utfallet.

`ctx.event_flags()` forteller en håndterer hva den kan gjøre, før den gjør noe: `EVENT_FLAG_CANCELLABLE` hvis den kan avbryte hendelsen, `EVENT_FLAG_WRITABLE` hvis den kan endre et felt, og `EVENT_FLAG_CANCELLED` hvis hendelsen foreløpig er avbrutt. Les dette før en handling som forutsetter at hendelsen avbrytes, siden noen hendelser ikke alltid kan avbrytes, for eksempel en `"block_break"`.

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event}

@plugin(id: "floor", name: "Floor", version: "0.1.0")
pub struct Floor {
    guard: Guard
}

// Nobody walks down below y 0.
@on("player_move_block", priority: Priority.Early)
pub fn guard(ctx: RegionCtx, e: Event) ! AbiError {
    let to = e.get<BlockPos>("to") else return
    if to.y < 0 {
        try Event.cancel(ctx, true)
    }
}
```

Når du avbryter `"player_move"` eller `"player_move_block"`, avvises bevegelsen på samme måte som når serveren selv avviser den. Spilleren flyttes tilbake og hastigheten nullstilles. Avbrudd av `"player_move"` gjenoppretter også retningen spilleren så i. Begge utløses bare av spillerens egne bevegelser, så `cause` i `"player_move_block"` er foreløpig alltid `MOVE_CAUSE_WALK`. Tidligere følger av bevegelsen, som skrittlyder eller nullstilling av fallavstand, beholdes.

## Mange hendelser på kort tid {#floods}

En klient kan utløse noen hendelser så ofte den vil. Ved tilkobling gjelder det `"status_ping"`, `"pre_auth"`, `"player_login"`, `"configuration_start"`, `"code_of_conduct"` og `"connection_configured"`, og i spillet `"player_move"`, `"player_move_block"`, `"player_client_tick_end"`, `"tab_complete"` og `"block_break"`. Håndtererne for disse hendelsene, spillerens pluginkommandoer med forslag og rå nettverkskroker som mottar klientens pakker, bruker pluginens eget klientbudsjett. Dette er atskilt fra tick-budsjettet. Dermed kan ikke en klient deaktivere en plugin med raske håndterere ved å sende så fort den kan. Det samme gjelder `"configuration_click"`, `"cookie_answer"` og `"query"`, den siste for adressen den kom fra.

- Hvert kall får hele tick-budsjettet for seg selv. Det teller bare som en feil hvis kallet alene overskrider dette. En håndterer som er for treg ved hvert kall, blir fortsatt deaktivert etter `plugin-fault-limit` feil.
- I hver tick deler alle kall unntatt rå nettverkskroker ett ekstra tick-budsjett. Én klient kan bruke høyst en firedel. Når tilkoblingen konfigureres, regnes spilleren som klient. Før det brukes adressen tilkoblingene kommer fra, som for pålogginger som venter.
- Hvis klientens firedel eller fellesbudsjettet er brukt opp før et kall til en hendelseshåndterer skal starte, hoppes kallet over uten at det regnes som feil. Ping får serverens egen status, pålogging venter til en senere tick, forslag beholdes og kommandoer feiler. Hvis en håndterer som kunne avbrutt en bevegelse eller ødeleggelse av en blokk, ikke kjørte, avvises handlingen som ved avbrudd. Dermed kan ingen omgå en kontroll ved å sende mange pakker. En avvist bevegelse sender spilleren tilbake.
- Tiden en klient bruker utover sin firedel, trekkes fra i påfølgende tick. Hvis ett kall bruker nesten hele budsjettet, må klienten derfor vente flere tick før neste kall. Spillerens første kall i hver tick kjører selv om fellesbudsjettet er brukt opp, med mindre spilleren fortsatt skylder tid. Dermed kan ikke andre klienters trafikk hindre at spillerens første hendelse i en tick blir behandlet. Adresser har ingen slik garanti.
- En rå nettverkskrok kjører alltid for en klientpakke, konfigurasjonsoppgave, egendefinerte data eller et påloggingssvar. Å hoppe over den kunne avvist klienten, stoppet den eller sluppet data forbi uten kontroll. Tiden belastes klientens firedel, slik at en klient med stor trafikk til en krok får hoppet over egne hendelseshåndterere. Den belastes ikke fellesbudsjettet og påvirker dermed ingen andre klienter. Når krokene har brukt opp klientens firedel, venter serveren til neste tick med å behandle flere pakker fra den klienten. Så fortsetter den der den slapp. Alle pakker når dermed krokene i rekkefølge, om nødvendig noen tick senere, uten at ticken blir for lang. Det klienten sender i mellomtiden, venter i serverminnet. Hvis klienter du ikke stoler på, har tilgang til en pluginkanal, bør du derfor også angi `rate-limit` i `server.properties`.

En håndterer som må se alle hendelsene fra en klient, for eksempel en bevegelseskontroll mot juks, må bruke klart mindre enn en firedel av tick-budsjettet på alle klientens hendelser i én tick. Ellers blir bevegelsene avvist til en senere tick. Serveren besvarer én forespørsel om forslag per spiller per tick, som i vanilla.

## Pluginens egne hendelser {#a-plugins-own-events}

En struktur med `@event` og et navn definerer en hendelse når pluginen lastes inn. Hvert felt sendes til abonnentene. De kan endre felt med `@mutable`. Resten er skrivebeskyttet. Felt kan ikke være valgfrie. `fire` kjører abonnentene før den returnerer, med rekkefølgen og avbruddsreglene ovenfor. Den returnerer om hendelsen endte som avbrutt, og feltene slik abonnentene etterlot dem.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{event, plugin}

@plugin(id: "homes", name: "Homes", version: "1.0.0")
pub struct Homes {
    teleport: Teleport
}

@event("teleport")
pub struct Teleport {
    pub player: u64 = 0
    pub home: String = ""
    @mutable
    pub delay: i32 = 0
}

// The ticks to wait before the teleport, or none where a subscriber cancelled it.
pub fn delay(ctx: GlobalCtx, player: u64, home: own String) -> i32? ! AbiError {
    let sent = Teleport { player: player, home: home, delay: 60 }
    let fired = try sent.fire(ctx)
    if fired.cancelled {
        return none
    }
    return some(fired.event.delay)
}
```

En annen plugin abonnerer med `@on` og pluginen og navnet til hendelsen. Den angir pluginen som en avhengighet slik at den lastes inn først. Hvis hendelsen mangler, feiler innlastingen. Med `optional: true` utelates håndtereren i stedet. Det samme gjelder en innebygd hendelse som en eldre server ikke har.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event, to_bytes}
import std.nbt.{Tag}

@plugin(id: "quick", name: "Quick", version: "1.0.0")
pub struct Quick {
    faster: Faster
}

// Nobody waits more than a second.
@on("homes:teleport", priority: Priority.Early, optional: true)
pub fn faster(ctx: GlobalCtx, e: Event) ! AbiError {
    let delay: i32? = e.get("delay")
    if (delay ?? 0) > 20 {
        try ctx.event_set_field(String("delay"), to_bytes(Tag.Int(20)))
    }
}
```

Håndtererne kjører i virkeområdet til den som utløser hendelsen. Bare håndterere med passende kontekst kjører. Det betyr `RegionCtx` i en region, `GlobalCtx` i den globale fasen og `u64` i begge. Som ved tjenestekall bruker hver håndterer resten av budsjettet til kallet som utløste hendelsen. Sammen med tjenestene de kaller, kan de ha en kallestakk på høyst 4 nivåer. En håndterer som feiler, endrer ingenting, og neste håndterer kjører. Ved tidsavbrudd blir det heller ingen endringer. Som når et tjenestekall bruker opp det tildelte budsjettet, kjøres da ingen flere håndterere for denne utløsningen. Neste kall går som før. En plugin mottar ikke egne hendelser. Hosten kontrollerer feltnavn og kjente NBT-typer ved utløsning, også uten abonnenter, og kjente typer ved feltendringer. Typefeil, også i listeelementer, gir `bad_argument`. Egendefinerte typenavn beskriver ikke NBT-formatet. Når ingen håndterer endrer et felt, får avsenderen tilbake de samme bytene som den sendte.

Ved ny innlasting under drift beholdes hendelsens ID og abonnenter. Den nye versjonen kan legge til felt, men avvises hvis den fjerner et felt eller endrer typen eller om det kan endres.

## Entitetsfiltre {#entity-filters}

Noen hendelser handler om entiteter, og ofte er det bare noen få typer en plugin bryr seg om. `@entity_filter` på en tom struct sier hvilke, og `@on` tar navnet på structen som `filter`. Håndtereren kjører da for entitetene som slipper gjennom, og de andre koster ikke pluginen noe.

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{entity_filter, on, plugin}
import calcite.kit.{Event}

@plugin(id: "ledger", name: "Ledger", version: "0.1.0", api: "1.43")
pub struct Ledger {
    livestock: Livestock
    lost: Lost
}

@entity_filter(types: "cow, sheep, pig")
pub struct Livestock {}

@on("entity_death", filter: "Livestock")
pub fn lost(ctx: RegionCtx, e: Event) ! AbiError {
    let animal = e.entity("entity") else return
    let at = try ctx.entity_snapshot(animal)
    try ctx.log(LOG_LEVEL_INFO, "livestock died at {at.x} {at.y} {at.z}")
}
```

En entitet må oppfylle hvert argument som er gitt. `types` er én eller flere ID-er for entitetstyper, der én holder. `type_tag` er en tagg for entitetstyper, uten `#`. `category` er en mob-kategori, for eksempel `monster` eller `creature`. `misc` er det som ikke spawner av seg selv, som items, båter, landsbyboere og spillere. ID-er uten navnerom er vanillas, og en plugins egne entitetstyper virker også. En type eller tagg serveren ikke har, treffer ingenting og logges. Tagger leses på nytt etter `/reload`. `Livestock.has(ctx, entity)` spør om én entitet i et hvilket som helst regionkall.

`filter` virker for `"entity_death"`, `"entity_land"`, `"mob_block_contact"`, `"player_attack_entity"`, `"player_spin_contact"`, `"player_interact_entity"`, `"effect_apply"`, `"entity_effect_tick"`, `"sulfur_launch"`, `"projectile_enter_liquid"`, `"projectile_hit"`, `"portal_use"` og `"portal_exit"`. For `"projectile_hit"` og `"projectile_enter_liquid"` ser det på prosjektilet, ikke på det det treffer. I en plugin har en håndterer med filter hendelsen og prioriteten for seg selv, så gi den neste en annen prioritet. En plugin kan lage opptil 64 filtre.

## Kall {#calls}

Attributtene utfører disse kallene. En plugin uten SDK-et må gjøre dem selv.

| Kall | Returverdi | Mulige feil |
| --- | --- | --- |
| `event_subscribe` | Abonnerer på en hendelse med en prioritet ved innlasting. Kalles av `@on`. | `missing_capability` for en hendelse som [krever en rettighet](#events-that-need-another-capability) pluginen ikke har, `conflict` ved nytt abonnement med samme prioritet, `denied` for pluginens egen hendelse, `not_found` for en pluginhendelse ingen har definert, `bad_argument` for en innebygd hendelse denne serveren ikke har, eller en prioritet over `Observe`, `wrong_phase` etter innlasting. |
| `event_subscribe_filtered` | Abonnerer på en hendelse for entitetene et [filter](#entity-filters) slipper gjennom, ved innlasting. Kalles av `@on` når den har et `filter`. | Som `event_subscribe`, og `bad_argument` for en hendelse som ikke tar filter, `bad_handle` eller `stale_handle` for et filter som ikke er pluginens. |
| `event_cancel` | Avbryter den gjeldende hendelsen eller opphever avbruddet. | `denied` i en `Observe`-håndterer, for en hendelse som ikke kan avbrytes, eller for å oppheve et veto i `"player_break_check"` eller `"block_break_check"`, `wrong_phase` utenfor en hendelseshåndterer. |
| `event_levels` | Sier på hvilke av seks nivåer pluginen hører en innebygd hendelse den abonnerer på, når som helst. | `bad_argument` for et nivå som ikke finnes, eller en plugins egen hendelse. `not_found` for en hendelse pluginen ikke abonnerer på. |
| `event_cancelled` | Om gjeldende hendelse foreløpig er avbrutt. | `wrong_phase` utenfor en hendelseshåndterer. |
| `event_flags` | Hva håndtereren kan gjøre med gjeldende hendelse, som `EVENT_FLAG_`-biter: om den kan avbryte den eller endre et felt, og om hendelsen foreløpig er avbrutt. | `wrong_phase` utenfor en hendelseshåndterer. |
| `event_set_field` | Endrer et skrivbart felt i gjeldende hendelse som NBT. En tom bytesekvens utelater et valgfritt felt. | `not_found` for et ukjent felt, `denied` for et skrivebeskyttet felt, et felt som ikke lenger kan endres eller i en `Observe`-håndterer, `bad_argument` for en verdi av feil type eller utenfor grensene, eller for et item som er ugyldig eller ikke kan lagres, for eksempel et ukjent item, `missing_capability` for kommandoen i en `"command_preprocess"` fra konsollen eller i en `"player_sign_command"` uten `console`. Å angi eller fjerne `velocity` i `portal_exit` uten `world_write` gir `missing_capability`. |
| `event_define` | Definerer pluginens egen hendelse fra en `@event`-struktur ved innlasting og returnerer ID-en. | `bad_argument` ved ugyldig navn eller skjema, `conflict` ved samme navn to ganger under én innlasting, `budget_exceeded` ved mer enn 256 hendelser. |
| `event_lookup` | Finner en annen plugins hendelse etter plugin-ID og hendelsesnavn ved innlasting. Kalles av `@on`. | `not_found` hvis pluginen ikke er lastet inn eller mangler hendelsen. |
| `event_fire` | Utløser en av pluginens hendelser, kjører abonnentene i dette virkeområdet og returnerer om hendelsen ble avbrutt, samt feltene. | `denied` for en annen plugins hendelse og i `on_unload`, kall fra en tillatelsesleverandør eller `mob_ai`-kall. `not_found` for ukjent hendelse. `bad_argument` hvis dataene ikke inneholder nøyaktig hendelsens felt, en verdi har feil type, et feltnavn forekommer to ganger eller er kodet lengre enn nødvendig, en streng inneholder en rå nullbyte eller dataene er over 1 MiB, også uten abonnenter. `wrong_phase` ved innlasting. |

## Hendelser som krever enda en rettighet {#events-that-need-another-capability}

Alle håndterere krever `events`. Hendelsene nedenfor krever én rettighet til, og et abonnement uten den gir `missing_capability`:

| Hendelse | Krever også |
| --- | --- |
| `"block_break_check"`, `"block_break_committed"`, `"item_pickup_committed"`, `"world_restore_result"` | `action_audit`, også bare for å observere |
| `"player_break_check"`, unntatt med `Observe` | `protect_mining` |
| `"player_mined"`, `"player_break_result"` | `mine_as_player` |
| `"service_change"` | `messaging` |
| `"virtual_menu"` | `virtual` |
| `"player_teleport_result"` | `world_write` |
| `"terrain_result"` | `world_write` |
| `"plugin_broadcast"` | `broadcast_filter` |
| `"player_profile_result"` | `net_http` |

Som standard gir serveren rettighetene pluginen ber om for disse hendelsene, med mindre operatøren nekter dem. Med `require-trusted-plugins=true` må `action_audit`, `protect_mining`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `mine_as_player` og `mine_from_origin` hver ha en `grant` i `plugins/capabilities.toml`, også for en plugin i `trusted-plugins`. Se [rettigheter](capabilities-and-budgets.md#capabilities).

Importer `calcite.broadcasts.{Broadcast}` og bruk `var notice = try Broadcast.read(event)` i en global behandler for `plugin_broadcast`. Serveren sjekker rettigheten først. Bare spillere i `notice.players` kan få meldingen. Skrivebeskyttede `notice.plugin` viser ID-en til avsenderen. Tillegget får også sine egne kunngjøringer.

`Broadcast.replace` endrer teksten, og `Broadcast.to_console` styrer kopien til konsollen. Bruk `try notice.exclude(ctx, players)` for å utelate flere spillere uten å oppheve tidligere filtre. Skriver du direkte til `excluded_recipients` med `event_set_field`, erstatter du hele listen. Et senere filter kan oppheve en avbrytelse. Serveren logger hvilket tillegg som endret hva. Denne oppføringen inneholder verken teksten eller mottakerlisten.

Hvis et filter feiler eller bruker opp tiden sin, fortsetter leveringen uten endringene fra det filteret. Hvis meldingen og mottakerlisten til sammen er for store for hendelsen, varsler serveren og sender originalen til konsollen og spillerne med rettighet. Mens hendelsen behandles, gir `server_broadcast` svaret `denied` også via en tjeneste. En planlagt oppgave eller en konsollkommando i kø kan fortsatt sende en ny melding senere. Signert nettprat, direktemeldinger, `/say`, `/tellraw` og meldinger om innlogging, utlogging, dødsfall og fremskritt går utenom hendelsen.

## Hendelser {#events}

Hvert felt er en NBT-tagg. Et handle som `player` er av typen long, og en posisjon er en tabell med tre heltall. Felt merket med `*` kan endres. Felt merket med `?` kan mangle, så ha en reserveverdi klar når du leser dem. Alle feltene står i [hendelsesreferansen](api/events.md).

### Tilkoblinger {#connections}

Disse kjører i nettverkets virkeområde med en `NetCtx`, unntatt `"resource_pack_status"` under spill.

| Hendelse | Kan avbrytes | Felt |
| --- | --- | --- |
| `"status_ping"` | ja | `connection`, `protocol`*, `motd`*, `online`*, `max_players`*, `version_name`*, `sample`*, `hide_players`*, `icon`*?, `contact`* |
| `"pre_auth"` | ja | `connection`, `name`, `address`, `reason`* |
| `"configuration_start"` | nei | `connection`, `player` |
| `"login_profile"` | ja | `connection`, `player`, `address`, `transferred`, `name`*, `uuid`*, `properties`*, `reason`*, `hold`*, `left` |
| `"player_login"` | ja | `connection`, `player`, `address`, `transferred`, `reason`* |
| `"player_entering"` | ja | `connection`, `player`, `address`, `transferred`, `reason`*, `waived`? |
| `"resource_pack_status"` | nei | `connection`?, `player`?, `pack`, `action` |
| `"code_of_conduct"` | nei | `connection`, `player`, `text`*? |
| `"connection_configured"` | nei | `connection`, `player`, `hold`* |
| `"configuration_click"` | nei | `connection`, `player`, `id`, `payload`? |
| `"cookie_answer"` | nei | `connection`, `player`, `key`, `value`? |

I `"status_ping"` er `protocol` først den versjonen klienten sier at den bruker. Endrer du feltet, endres tallet i svaret. Det tallet avgjør om klienten viser serveren som kompatibel. Bare en plugin med `api_version` 1.193 eller nyere, eller en som er laget av en Java-plugin, kan avbryte hendelsen. Andre får `denied`.

`"resource_pack_status"` melder hva klienten sier at den gjorde med en resource pack. `pack` er UUID-en til pakken, og `action` er statusen. Under konfigureringen har hendelsen `connection` og kjører i nettverkets virkeområde. Under spill har den `player` og kjører i spillerens region. En håndterer med `NetCtx` får bare det første tilfellet, og en med `RegionCtx` bare det andre. En med `u64` får begge og ser etter hvilket av feltene som finnes. Hendelsen endrer ikke hva serveren gjør med en påkrevd resource pack.

`"connection_configured"` utløses når serveren ikke har mer å spørre en klient under konfigurering om, og bare plassen til spilleren i verdenen gjenstår å gjøre klar. En håndterer som setter `hold`, holder klienten der, for eksempel for å vise den en dialog med `connection_act` og vente på `"configuration_click"`, til pluginen kaller `connection_go_on`. En plugin kan bare slippe det den selv holder, og klienten går videre når ingen plugin holder den. En plugin som slås av eller lastes på nytt, slipper alt den holdt. En klient som holdes, må fortsatt svare på keep-alive, er ikke pålogget og regnes ikke med i `max-players`, som sjekkes ved innlogging og igjen når spilleren kommer inn. Etter 5 minutter står det én gang i loggen hvem som holdes, og av hvilke plugins. En hot restart ber en klient som holdes, om å koble til igjen, slik den gjør med alle klienter under konfigurering, og en reload som endrer synkroniserte registre, avvises så lenge det er en. Hvis en håndterer ikke ble kjørt fordi budsjettet for klienter var brukt opp, spørres alle på nytt en tick senere.

`"player_login"` utløses når serveren har kontrollert utestengelse, hvitelisten og ledig plass. Hvis serveren avviser påloggingen, starter hendelsen som avbrutt med serverens begrunnelse. Å oppheve avbruddet slipper spilleren forbi kontrollen som avviste påloggingen. Serverens øvrige kontroller gjelder fortsatt. Hvis du avbryter en pålogging som serveren godtok, avvises den med `reason`. Spilleren er ikke pålogget ennå, men en håndterer kan spørre `player_op_level` og `permission_check_default` om spilleren. Serveren står stille for denne hendelsen, så en plugin som kan holde den igjen, kan spørre en database eller nettet her og vente på svaret med [`async_wait`](async-io.md#the-calls).

`"player_entering"` er siste sjanse til å avvise en spiller. Den utløses når konfigurasjonen er ferdig, rett før de blir med, og virker som `"player_login"`: Den starter som avbrutt hvis serveren avviser dem nå, for en utestengelse som er gitt eller en plass som er tatt etter at de logget inn. Hvis en plugin slapp dem forbi en av serverens kontroller ved `"player_login"`, avviser ikke den kontrollen dem igjen, og `waived` har begrunnelsen den ville ha gitt. Hendelsen kommer etter ressurspakkene og de andre konfigurasjonsoppgavene, så en plugin som venter på en av dem, kan avgjøre det her.

`"login_profile"` utløses før det, når det er avgjort hvem en klient er og ingenting annet er sjekket. En behandler kan endre `name`, `uuid` og `properties`, og alt etterpå går etter det den siste etterlot: `"player_login"`, utestengelsene, hvitelisten, operatørlisten, hvem som allerede er pålogget, og spillerfilen. Alle plugins kan endre `properties`, der skinnet er. Å endre `name` eller `uuid` krever `auth`, og loggen sier hvilken plugin som slapp inn hvem som hvem. En klient avvises hvis den sitter igjen med et navn eller en UUID ingen spiller kan ha, eller hvis en behandler feiler. Har serveren en autentiseringsleverandør, svarer den først. En klient som en lokal identitetsleverandør gikk god for, beholder navnet og UUID-en sin. En spiller med en annen UUID enn klientens egen har ingen signert chat, siden klientens nøkkel gjelder dens egen. En håndterer som må vente på noe, for eksempel en database, setter `hold`. Da venter bare denne innloggingen, til pluginen kaller `connection_go_on`, og den samme håndtereren får hendelsen igjen med det den etterlot. Håndtererne etter den følger på. En innlogging varer i høyst 30 sekunder, og klienten avvises etter det, eller hvis pluginen som holder den, slås av eller lastes på nytt. Forsvinner klienten mens innloggingen holdes, får behandlerne likevel hendelsen helt til slutt, med `left` satt, og det de etterlater, fører ikke til noe. Det er slutt senest et minutt etter at innloggingen begynte.

En tick utløser opptil 16 `"player_login"`-hendelser. Flere pålogginger og pålogginger der håndtereren ikke kjørte, venter til en senere tick som for `"pre_auth"` nedenfor, med én pålogging per adresse om gangen.

Hver tick utløser opptil 16 `"status_ping"`- og 16 `"pre_auth"`-hendelser. En klient som åpner stadig nye tilkoblinger, kan dermed ikke få håndtererne kalt for hver av dem. Når serveren kjører tick tidlig, for eksempel for å ta igjen etterslep, starter en ny telling først når minst en halv tick har gått siden forrige telling startet. I løpet av én normal tick-periode utløses dermed høyst dobbelt så mange hendelser. Flere ping får serverens egen status som uten en plugin. Flere pålogginger venter i tilkoblingsrekkefølge til en senere tick og kontrolleres da. En pålogging der en håndterer ikke kjørte, for eksempel fordi pluginens klientbudsjett eller adressens andel var brukt opp, venter også. Alle håndterere spørres på nytt, så en `"pre_auth"`-håndterer kan se samme pålogging flere ganger. Bare én pålogging per adresse kan vente om gangen. Adressen er en IPv4-adresse eller de første 48 bitene i en IPv6-adresse. Bak Velocity brukes adressen proxyen videresender. Nye forsøk fra samme adresse mens en pålogging venter, avvises som for tidlige uten at håndtererne spørres. En klient med mange adresser kan fortsatt forsinke pålogginger. Hver pålogging venter én tick per 16 foran seg og får tidsavbrudd etter 30 sekunder. Ingen pålogging fortsetter før håndtererne i alle aktive plugins har kjørt. Hvis en plugin deaktiveres på grunn av feil, for eksempel fordi en `"status_ping"`-håndterer overskrider budsjettet ved hvert kall, kontrollerer heller ikke `"pre_auth"`-håndtereren pålogginger lenger. Ping alene kan uansett antall ikke deaktivere en plugin med en rask håndterer. Se [Mange hendelser på kort tid](#floods).

### Spillere {#players}

| Hendelse | Kan avbrytes | Felt |
| --- | --- | --- |
| `"player_join_place"` | nei | `connection`, `player`, `world`*, `at`*, `yaw`*, `pitch`*, `first` |
| `"player_arriving"` | nei | `player` |
| `"player_join"` | nei | `player`, `message`*?, `to_player`*? |
| `"hot_restart_adopt"` | nei | `player`, `how`, `connection`, `address`, `transferred` |
| `"player_quit"` | nei | `player`, `message`*?, `cause`, `kicked`? |
| `"player_kick"` | ja | `player`, `reason`*, `by_plugin`, `leave_message`*?, `cause`? |
| `"player_transfer"` | ja | `player`, `host`*, `port`* |
| `"player_change_server"` | ja | `player`, `server`* |
| `"player_move"` | ja | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"player_move_block"` | ja | `player`, `from`, `to`, `cause` |
| `"tab_complete"` | nei | `player`, `command`, `suggestions`*, `from`*, `length`*, `tooltips`* |
| `"player_teleport"` | ja | `player`, `from`, `to`*, `to_world`*, `cause`, `relatives`, `gateway`?, `yaw`*?, `pitch`*? |
| `"player_change_world"` | nei | `player`, `from`, `to` |
| `"player_respawn"` | nei | `player`, `world`*, `at`*, `reason`, `yaw`*, `pitch`*, `kind`, `missing`, `ends`, `asked` |
| `"player_death"` | ja | `player`, `pos`, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `killer`?, `weapon`?, `message`*?, `screen_message`*?, `show_messages`*?, `keep_inventory`*?, `keep_level`*?, `keep_items`*?, `respawn_xp`*?, `respawn_level`*?, `respawn_total_xp`*?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"player_chat"` | ja | `player`, `message`, `filter_mask`*?, `excluded_recipients`*?, `shown`*?, `by_plugin`? |
| `"command_preprocess"` | ja | `player`?, `command`*, `rcon`? |
| `"block_command"` | ja | `world`, `pos`?, `minecart`?, `name`, `command`* |
| `"unknown_command"` | nei | `player`?, `command`, `message`*?, `rcon`?, `world`?, `pos`?, `minecart`?, `name`? |
| `"commands_sent"` | nei | `player`, `commands`*, `trees`* |
| `"player_interact_block"` | ja | `player`, `pos`, `face`, `hand`, `at`, `item`?, `use_block`*, `use_item`* |
| `"player_interact_entity"` | ja | `player`, `entity`, `hand`, `drop_leads`*, `at` |
| `"player_sign_command"` | ja | `player`, `world`, `pos`, `front`, `command`* |
| `"player_sign_change"` | ja | `player`, `world`, `pos`, `front`, `lines`* |
| `"player_book_edit"` | ja | `player`, `slot`, `pages`*, `title`*? |
| `"player_custom_click"` | nei | `player`, `action`, `payload`? |
| `"player_game_mode_change"` | ja | `player`, `old`, `new`, `cause` |
| `"player_bed_enter"` | ja | `player`, `world`, `pos` |
| `"player_bed_leave"` | nei | `player`, `world`, `pos` |
| `"player_attack_block"` | ja | `player`, `world`, `pos`, `face`, `state`, `item`? |
| `"player_attack_entity"` | ja | `player`, `entity`, `aimed`? |
| `"player_block_contact"` | ja | `player`, `world`, `pos`, `state` |
| `"player_spin_contact"` | ja | `player`, `entity` |
| `"player_boxes_changed"` | nei | `player`, `world`, `change` |
| `"player_experience_gain"` | ja | `player`, `amount`*, `reason`, `entity`? |
| `"player_level_change"` | nei | `player`, `old_level`, `new_level` |
| `"player_advancement_criterion"` | ja | `player`, `advancement`, `criterion` |
| `"player_advancement_awarded"` | nei | `player`, `advancement`, `criterion` |
| `"player_use_item"` | ja | `player`, `hand`, `item`, `sneaking`, `handled`*, `cooldown_ticks`*, `after_use`*?, `block`?, `face`?, `at`? |
| `"bucket_use"` | ja | `player`, `world`, `pos`, `clicked`, `face`, `hand`, `fills`, `item`, `result`*, `entity`? |
| `"player_swing"` | ja | `player`, `hand`, `item`?, `sneaking`, `block`?, `face`?, `entity`? |
| `"player_hit_block"` | ja | `player`, `pos`, `face`, `item`?, `instant`*, `stays`? |
| `"player_dig_abort"` | nei | `player`, `pos`, `item`? |
| `"player_release_item"` | nei | `player`, `hand`, `item`, `ticks` |
| `"item_cooldown"` | ja | `player`, `group`, `item`?, `ticks`* |
| `"map_fill"` | nei | `player`, `item`, `map`* |
| `"item_pick"` | ja | `player`, `pos`?, `entity`?, `item`, `data`, `to`*, `from`* |
| `"equipment_swap"` | ja | `player`, `item`, `slot`, `worn`? |
| `"player_step"` | ja | `player`, `pos` |
| `"lectern_take"` | ja | `player`, `pos`, `item` |
| `"lectern_page"` | ja | `player`, `pos`, `item`, `from`, `to`*, `jump` |
| `"lectern_insert"` | ja | `player`, `pos`, `item`* |
| `"book_edit"` | ja | `player`, `slot`, `before`, `after`*, `signing` |
| `"player_game_mode"` | ja | `player`, `from`, `to`, `cause`, `message`*? |
| `"player_jump"` | ja | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"elytra_boost"` | ja | `player`, `item`, `hand`, `uuid`, `entity_id`, `nbt`, `spends`* |
| `"egg_throw"` | nei | `player`, `uuid`, `entity_id`, `nbt`, `hatches`*, `count`* |
| `"sign_open"` | ja | `player`, `pos`, `front`, `cause` |
| `"sign_written"` | ja | `player`, `world`, `pos`, `front`, `lines` |
| `"deep_sleep"` | ja | `player` |
| `"flower_pot"` | ja | `player`, `pos`, `item`, `places` |
| `"move_failed"` | nei | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch`, `reason`, `allowed`*, `logged`* |
| `"player_velocity"` | ja | `player`, `velocity`*, `before`? |
| `"player_riptide"` | ja | `player`, `item`, `velocity` |
| `"advancement_criterion"` | ja | `player`, `advancement`, `criterion`, `granted` |
| `"advancement_done"` | nei | `player`, `advancement`, `message`*? |
| `"block_harvest"` | ja | `player`, `pos`, `hand`, `items`* |
| `"bucket_entity"` | ja | `player`, `entity`, `item`, `result`, `hand` |
| `"recipe_discover"` | ja | `player`, `recipe`, `notify`* |
| `"inventory_slot_change"` | nei | `player`, `slot`, `raw_slot`, `old`?, `item`?, `triggers`* |
| `"player_hide"` | nei | `player`, `uuid`, `hidden` |
| `"player_bed"` | ja | `player`, `world`, `pos`, `what`, `result`, `allows`*, `explodes`*?, `message`*?, `may_sleep`?, `sets_spawn`? |
| `"player_fish"` | ja | `player`, `hook`, `state`, `caught`?, `xp`*, `hand` |
| `"player_food"` | ja | `player`, `food`*, `item`?, `why`, `whole` |
| `"player_exhaustion"` | ja | `player`, `why`, `amount`* |
| `"player_lunge"` | ja | `player`, `power`* |
| `"player_statistic"` | ja | `player`, `kind`, `value`, `was`, `now` |
| `"merchant_trade"` | ja | `player`, `merchant`?, `offer`*, `gives_xp`*, `counts`* |
| `"player_spawn_set"` | ja | `player`, `why`, `world`*, `to`*, `yaw`*, `pitch`*, `forced`*, `tells`*, `message`* |
| `"player_input"` | nei | `player`, `input` |
| `"player_use_unknown"` | nei | `player`, `entity_id`, `attack`, `hand`?, `at`? |
| `"player_toggle"` | ja | `player`, `what`, `on` |
| `"client_payload"` | nei | `player`, `channel`, `payload` |
| `"client_channels"` | nei | `player`, `channels`, `added` |
| `"client_options"` | nei | `player`, `options`, `before` |
| `"player_op_change"` | nei | `player`, `old_level`, `new_level` |
| `"player_loaded"` | nei | `player`, `timeout` |
| `"custom_click"` | nei | `player`, `id`, `payload`? |
| `"player_client_tick_end"` | nei | `player` |
| `"player_slot_change"` | ja | `player`, `old_slot`, `new_slot` |
| `"virtual_interact"` | nei | `player`, `object`, `action`, `hand`?, `hit`?, `secondary`? |
| `"player_respawned"` | nei | `player` |

En spiller som ble overført ved hot restart, får `"hot_restart_adopt"` i stedet for `"player_join"`, aldri begge. `how` angir om spilleren ble værende i spillet, gikk gjennom konfigureringen på nytt eller ble sendt bort ved overføring og kom tilbake. Ingen får beskjed om at spilleren kom inn, så det vises ingen melding.

Hver håndterer for `"player_join"`, `"player_kick"`, `"player_quit"`, `"player_transfer"`, `"player_change_server"` og `"hot_restart_adopt"` får sitt eget fulle tick-budsjett. Tiden belastes bare den aktuelle spilleren, og håndtereren hoppes ikke over når spillerens andel er brukt opp. En håndterer som overskrider sin egen grense, kan fortsatt gi pluginen en feil.

I `"player_quit"` kan du fortsatt endre spilleren som forlater spillet med `entity_act` og gjennom inventaret, og det lagres med spilleren. En som blir drept der, er død ved neste besøk, og det spilleren bar, faller. Teleporteringer, `entity_damage`, `entity_add_effect` og de andre `entity_`-funksjonene som venter til kallet er ferdig, når ikke lenger spilleren.

`"player_kick"` utløses én gang per tilkoblet spiller som `/kick` retter seg mot, før frakobling, og for en plugins `player_kick` når kallet er over, med `by_plugin` satt. Hvis du avbryter hendelsen, forblir spilleren tilkoblet og telles ikke med i resultatet av kommandoen. En endret `reason` vises både på frakoblingsskjermen og i svaret på kommandoen. Utestengelser, protokollfeil, frakoblinger via administrasjonsgrensesnittet og tapte tilkoblinger utløser ikke hendelsen.

Fra 1.99 har det skrivebeskyttede feltet `cause` en verdi av typen `QuitCause`. Les den med `let cause: u32? = e.get("cause")`. Når den andre enden lukker forbindelsen eller årsaken er ukjent, er verdien `disconnected`. Utvisning eller utestengelse gir `kicked`, en utløpt frist `timed_out`, en pakkefeil `fault` og andre avgjørelser fra serveren `server`. Bare når porten slipper spilleren videre, blir verdien `transferred`. Å be om en overføring, avbryte en utvisning eller starte en ny konfigurasjon utløser i seg selv ingen avgang. `cause` er uendret selv om du endrer eller utelater `message`.

En spiller som har vært inaktiv for lenge, gir `idle`, og en spiller der kontoen logget inn igjen, gir `replaced`. En plugins `connection_disconnect` regnes som en utvisning. Etter `/transfer` eller `player_transfer` lukker klienten selv forbindelsen, og det gir `disconnected`. På en eldre server gir `e.get` `none`. Senere versjoner kan få flere årsaker, så behandle en du ikke kjenner som `server`.

`"player_transfer"` utløses før `/transfer` eller en plugins kall til `player_transfer` sender en spiller til en annen server. Ved avbrudd blir spilleren her, og `/transfer` teller ikke spilleren. En håndterer kan endre `host` og `port`. Ved tomt vertsnavn eller port utenfor intervallet 1–65 535 beholdes forrige verdi. Overføringer ved hot restart utløser ikke hendelsen.

`"player_change_server"` utløses før en plugins kall til `player_change_server` sender en spiller til en annen server i [nettverket](../guide/network.md). Ved avbrudd blir spilleren her. En håndterer kan endre `server`. Er ID-en ikke en annen server i nettverket, beholdes forrige verdi. Hendelsen utløses ikke når nettverket sender en spiller tilbake til inngangsserveren, for eksempel etter en utkastelse. Håndtererne kan ikke kalle `player_change_server`, `player_transfer` eller `player_kick`.

I `net` legger `player_kick` forespørselen i kø. Hendelsen utløses når tilbakekallet er ferdig og forbindelsen er tilbake på plass. En håndterer for utkastelse kan avbryte den og kalle `player_transfer` for å sende spilleren til en annen server. Begge håndtererne avviser `player_kick`. Bare håndtereren for overføring avviser `player_transfer`.

`"player_move"` utløses for hver bevegelsespakke som endrer spillerens posisjon eller synsretning, etter at serveren har godtatt bevegelsen og før `"player_move_block"`, som utelates ved avbrudd. `to_yaw` og `to_pitch` følger serverens verdier med horisontal vinkel fra −180 til 180 og vertikal vinkel fra −90 til 90. Hendelsen utløses ikke når spilleren rir, sover eller serveren venter på svar på en teleportering.

Fra og med API 1.96 gir `"player_teleport"` de opprinnelige `TeleportRelative`-flaggene i `e.get<u32>("relatives")`. For eksempel betyr `TELEPORT_RELATIVE_X` at klienten legger en forskyvning til sin nåværende X-koordinat. `player_move_by` setter alle ni flaggene. En enderperle setter `yaw` og `pitch`. Netherportaler, endeportaler av typen `end_gateway` og chorusfrukt setter også de fire fartsflaggene. På vei inn i End settes de samme flaggene, unntatt `yaw`. På vei ut av End, ved `/tp` til en entitet og ved andre teleporteringer fra pluginer settes ingen. En `/tp` til en annen verden setter aldri posisjonsflaggene, og en med `facing` snur spilleren etter flyttingen. Les og skriv alltid `to` med absolutte koordinater. Hvis `to_world` etter siste behandler er en annen verden enn den forespurte, fjerner serveren de tre posisjonsflaggene fra pakken den sender. Alle behandlere ser fortsatt de opprinnelige flaggene.

`"tab_complete"` utløses når en spiller ber om kommandoforslag. En håndterer kan legge til, fjerne eller endre rekkefølgen på `suggestions`. Eksisterende forslag beholder verktøytipsene sine. Nye forslag har ingen. Serveren sender de første 1 000, som alle erstatter samme del av kommandoen. En håndterer som setter `tooltips`, bestemmer alle, og `from` og `length` endrer hvilken del av kommandoen forslagene erstatter.

`"player_chat"` utløses etter serverens tekstfilter og før serveren kringkaster vanlig spillerchat. Den bruker klientbudsjettet. Avbrudd forkaster meldingen for alle. En maske fra en plugin gjelder alle mottakere unntatt avsenderen uavhengig av innstillingen for tekstfiltrering. Hvis pluginen ikke angir en gyldig maske, gjelder vanilla-masken som vanlig for dem som har valgt den. Den signerte teksten endres aldri. `shown` legger andre ord ved siden av den, egne for hver spiller om du vil, og klienten viser dem i stedet (D3009).

Det valgfrie feltet `filter_mask` er en sammensatt verdi med `type` satt til `pass_through`, `fully_filtered` eller `partially_filtered`. For en delvis maske er `mask` en tabell av typen long der bitene markerer UTF-16-kodeenheter, med minst signifikante bit først. Serveren ignorerer en ugyldig maske.

Vil du skjule en melding for noen av spillerne, setter du `excluded_recipients` til en liste med spillerhandles, for eksempel alle som ignorerer avsenderen. Avsenderen kan også stå på listen. En håndterer som setter listen, erstatter den som var der. Les den derfor først, og legg til i den. Handles som er ugyldige, står flere ganger eller ikke tilhører en spiller, har ingen virkning.

`"command_preprocess"` kjører før kommandoen til en spiller, i spillerens region. Den kjører også i den globale instansen for konsollkommandoer, og da mangler `player`. Håndtereren tar `u64` og får begge deler. Lag konteksten for kallene av den verdien: `RegionCtx { token: token }` når `player` finnes, og `GlobalCtx { token: token }` når den mangler. Ved avbrudd kjøres ikke kommandoen. For å endre `command` for konsollen trenger pluginen rettigheten `console`. Skriv den uten den `/`-en en spiller taster inn. En `command` som er endret til å begynne med `/`, kjøres bare hvis en plugin har en kommando med det navnet, for eksempel `//set`. Ellers kjøres den ikke.

`"player_sign_command"` kjører i spillerens region før hver `run_command`-handling på den siden av skiltet spilleren klikket på. `front` er sann for forsiden. Skiltet må tillate operatørfunksjoner. Kommandoen kjøres fra midten av skiltet med spillmesterens rettigheter. Bare en plugin med `console` kan endre `command`. Skråstreken følger de samme reglene som for `"command_preprocess"`. Avbryter du, stoppes denne linjen og resten av handlingene for klikket. Det samme skjer hvis en håndterer feiler, bruker opp budsjettet sitt eller etterlater en kommando som serveren avviser. En senere håndterer kan ikke oppheve avbrytelsen, og et forsøk gir `denied`. Tidligere linjer og eventuell farge eller voks som alt er påført, blir stående. Skriving til spillerens inventar under kallet gir `conflict`.

`"block_command"` kjører i den globale instansen før en kommandoblokk, eller en gruvevogn med en, kjører kommandoen sin. `pos` eller `minecart` sier hvilken det er. Den kommer én gang for hele linjen, ikke på nytt for det `execute` kjører. Avbryter du, kjøres ikke kommandoen, og blokken får 0 vellykkede kjøringer. Å endre `command` krever `console`, som for konsollens egne. Hendelsen utløses hver gang en blokk kjører, og det kan være hver tick, så hold håndtereren kort.

`"player_bed_enter"` utløses når ingenting annet hindrer spilleren i å sove. Avbryt hendelsen for å holde spilleren våken. Spillet sier ikke hvorfor, så send en melding. `"player_game_mode_change"` utløses før en spillmodus endres, og `cause` sier hva som endrer den. En behandler som vil ha en annen modus, avbryter hendelsen og setter den. Ingen blir spurt om en modus som en behandler for denne hendelsen setter med `player_set_game_mode`.

`"player_sign_change"` og `"player_book_edit"` utløses før det spilleren skrev, blir lagret. Endre `lines`, `pages` eller `title` for å lagre noe annet. Teksten du setter, går ikke gjennom serverens tekstfilter. Disse to og `"player_bed_enter"` bruker klientens budsjett, og ingenting skjer hvis behandleren din blir hoppet over av den grunn. Det samme gjelder `"player_game_mode_change"` når `cause` er `client`.

`"player_custom_click"` lar en tekst eller en dialogknapp kalle pluginen din. Gi den en `custom`-klikkhendelse med en ID i pluginens navnerom. En klient kan sende hvilken som helst ID og hvilket som helst innhold når den vil, så sjekk hva spilleren har lov til før du handler på det.

Samhandling med blokker, items og entiteter bruker klientbudsjettet. Ved avbrudd av samhandling med en blokk eller entitet hoppes den vanlige handlingen over. I en håndterer for `"player_interact_entity"` leser `entity_snapshot` entiteten spilleren klikket på.

Fra API 1.110 starter `drop_leads` på `true` ved hver `"player_interact_entity"`. Bruk `try ctx.event_set_field("drop_leads", to_bytes(Tag.Byte(0)))` for å løsne båndene uten at de faller som gjenstander. Når du klipper flere bånd fra samme knute på et gjerde, slites saksa fortsatt bare én gang. Med `true` gjelder de vanlige reglene. Løsner du ditt eget bånd i kreativ modus, faller det fortsatt ingenting. Dette påvirker ikke dispensere eller bånd som ryker på grunn av avstand. Å slå på knuten er et angrep og ikke denne hendelsen, så båndene faller fortsatt. Det gjør også båndene til en spiller som bruker en rakett under glideflukt.

`"player_attack_block"` er et venstreklikk på en blokk, før noe skjer med den: før en noteblokk spiller, redstone-malm lyser opp eller den første sprekken vises. Den kommer én gang hver gang en spiller begynner på en blokk, ikke for hver tick spilleren graver, og i kreativ modus for hver blokk som brytes. Bruk den til et verktøy som markerer eller undersøker blokker, eller for å hindre at en noteblokk spiller. For å hindre at en blokk brytes, avbryter du `"player_break_check"` eller bruker en [boks](worlds-and-blocks.md#protect-log-and-edit-a-world), siden en endret klient kan fullføre en graving den aldri startet. I kreativ modus kommer den også med et sverd i hånden, som ikke bryter noe der. Å avbryte den avslutter gravingen. Spilleren får blokken og det som er i den, tilbake, og ingen andre ser en sprekk. Spillerens egen klient tegner sprekker så lenge knappen holdes inne, noe en server ikke kan stoppe, og når den tror at blokken er brutt, begynner den på nytt, så hendelsen kommer igjen. En tilskuer, eller en spiller i eventyrmodus med et verktøy som ikke kan bryte blokken, sender ikke mer enn en `"player_swing"`.

Flytter du spilleren utenfor rekkevidde i samme verden, stopper slaget. En flytting til en annen verden skjer først etter klikket. Avbryt også hendelsen hvis du vil stoppe slaget.

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, str_field}
import std.nbt.{Tag}

@plugin(id: "wand", name: "Wand", version: "0.1.0", api: "1.41")
pub struct Wand {
    corner: Corner
}

// A golden axe marks blocks and breaks none.
@on("player_attack_block")
pub fn corner(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let Tag.Compound(item) = e.fields.find("item") else return
    let ok(id) = str_field(item, ["id"]) else return
    if id != some(String("minecraft:golden_axe")) { return }
    try Event.cancel(ctx, true)
    try ctx.player_send(player, try Text.plain("Corner at {at.x} {at.y} {at.z}").component(ctx), true)
}
```

Klienten kan sende `"player_use_item"` for begge hender, også etter at en samhandling med en blokk eller entitet ikke gjorde noe. Spilleren sikter ikke nødvendigvis i luften. Sjekk `hand`, `item` og `sneaking`. For en egen handling setter du `handled` til true. Sett `cooldown_ticks` (0 til 72000), med eller uten `handled`, for å starte en ventetid for den vanlige gruppen til itemet. Den starter når bruken starter, og erstatter itemets egen ventetid. Avbrudd har forrang og starter ingen ventetid. En tom hånd, en spiller i spectator eller en stabel som allerede har ventetid, gir ingen hendelse. SDK-et har [item-evner](inventories.md#item-abilities) som gjør disse sjekkene for deg.

Fra 1.57 kan en behandler med `world_write` bruke `after_use` til å bruke opp en ladning når den overtar bruken. Behold gjenstandens ID og `use_cooldown`, og ikke øk antallet. En tom sammensatt NBT-verdi tømmer hånden. En tom bytesekvens trekker forslaget tilbake. `handled` må være true når den samme behandleren returnerer. `Observe` ser forslaget før serveren sjekker hånden. Hvis bruken avbrytes eller innholdet i hånden endres, faller både endringen og nedkjølingen bort. Ladningen brukes også når behandleren teleporterer spilleren.
Med `handled` alene blir gjenstanden i hånden til spilleren. Se [gjenstandstransaksjoner](inventories.md#spending-items-and-giving-rewards) for å bruke den opp og gi en belønning samtidig.

`"player_client_tick_end"` utløses i spillerens region når serveren behandler en `client_tick_end`-pakke, før den nullstiller spillerens bevegelsesflagg. Klienten kan sende flere slike pakker i løpet av ett servertick, eller ingen. Hvis klientens budsjett er brukt opp, kan håndtereren gå glipp av et varsel. Bruk `"tick_end"` for å få beskjed når serverens verdensfase er over.

`"player_swing"` ser klientens forespørsel om å svinge armen før serveren behandler den. Hendelsen oppgir hovedhånden, eventuelt item i hånden og om spilleren sniker ifølge serveren. Fra API 1.113 kan du avbryte den, og da ser ikke andre spillere svinget. Angrepsstyrken nullstilles likevel. Hvis et budsjett hopper over behandleren din, vises svinget. Et støt med spyd og svinget når noen bruker en gjenstand eller blokk, utløser ikke hendelsen. `"player_slot_change"` kan avvise bytte til en annen plass på hotbaren. Serveren sender den gamle plassen på nytt og lar eventuell bruk av et item fortsette. Plassene går fra 0 til 8.

`"virtual_interact"` forteller pluginen som spawnet en [entitet som bare finnes i pakker](virtual-objects.md), at en spiller angrep eller brukte den. `object` er handlet til det virtuelle objektet. `hand`, `hit` (i forhold til entiteten) og `secondary` (om spilleren sniker) mangler ved angrep. Alle tre er bare det klienten påstår, så kontroller alt som har noe å si.

`"player_respawn"` utløses før serveren sender respawnpakken, også etter rulleteksten i Enden. En håndterer kan endre `world` og `at` for denne gangen uten å endre lagret spawnpunkt. `"player_change_world"` utløses etter at spilleren går inn i en annen verden, også ved respawn.

`"player_bed"` utløses når en spiller går ut av en seng, og før de legger seg i en, også når sengen ikke kan brukes. `result` sier da hvorfor. Sett `allows` til true for å slippe dem ned i den likevel, eller til false for å holde dem oppe. En seng eksploderer i Nether med mindre en håndterer setter `explodes` til false. `message` er det de får beskjed om. Avbryter du, blir de stående, uten beskjed og uten eksplosjon.

`"player_death"` utløses når en spiller er i ferd med å dø, før noen får vite det og før noe slippes, i regionen der spilleren er. `source` er skadetypen. `attacker` er den påloggede spilleren som forårsaket den dødelige skaden, og `killer` er spilleren serveren gir æren for drapet. Det kan være to forskjellige: En spiller som blir dyttet ut i lava, har en `killer`, men ingen `attacker`. `weapon` er et øyeblikksbilde av våpenet `killer` hadde da det skjedde. `direct` forteller om den som forårsaket skaden, også påførte den selv, så verdien er usann for en pil. Alle fem kan mangle.

Avbryter du hendelsen, lever spilleren videre med `revive` i helse, eller full helse hvis feltet mangler, og resten av døden skjer ikke. Ellers er `message` det alle får vite og det dødsskjermen viser, med mindre `screen_message` er satt. `keep_inventory` og `keep_level` begynner slik spillregelen `keepInventory` har dem, og de endrer ikke `drops` og `xp`. Skal en spiller beholde alt, slår du på begge, tømmer `drops` og setter `xp` til 0. Skal de beholde noen items, flytter du dem fra `drops` til `keep_items`. Andre hører `sound`, og ingenting hvis du avbryter hendelsen eller fjerner feltet. Det spilleren hadde på pekeren eller i et arbeidsrutenett, er ikke i `drops`: det faller når spilleren kommer tilbake eller forlater serveren, og `"item_spill"` spør om hver stabel, slik den også gjør om en stabel du la til i `drops`. Når en behandler kjører, er det som faller, alt ute av inventaret til spilleren, og det du legger i det, er borte når spilleren kommer tilbake. En plugin laget av en Java-plugin finner fortsatt alt der. Bare en plugin med `api_version` 1.193 eller nyere, eller en som er laget av en Java-plugin, kan avbryte hendelsen. Andre får `denied`.

Hendelsen utløses etter at items med Curse of Vanishing er borte og før noe slippes. `drops` inneholder stablene fra inventar og utstyr som er i ferd med å falle, i plassrekkefølge. `xp` er erfaringspoengene som skal slippes. Med `keepInventory` på eller for en spiller i spectator er `drops` tom og `xp` er 0. Erstatt `drops` for å endre hva som havner på bakken. En tom liste slipper ingenting. En gravplugin kan bruke dette etter å ha lagret itemene. Items fra egne loot tables inngår ikke i `drops`. Dødsfallet kan ikke avbrytes. Serveren kan sende sin egen dødsmelding før eller etter denne hendelsen, så ikke regn med rekkefølgen.

### Blokker, items og inventarer {#blocks-items-and-inventories}

| Hendelse | Kan avbrytes | Felt |
| --- | --- | --- |
| `"player_break_check"` | ja | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `input_flags`? |
| `"block_break"` | ja | `player`, `pos`, `state`, `drops`*, `xp`*, `input_flags`?, `drop_data`*?, `stays`?, `told`?, `drops_later`*?, `data`? |
| `"player_mined"` | nei | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `xp`, `instant_xp`*, `input_flags`? |
| `"block_place"` | ja | `player`, `pos`, `state`*, `against`, `hand`, `data`*? |
| `"item_drop"` | ja | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |
| `"player_drop_result"` | nei | `player`, `request`, `slot`, `removed`, `emitted`, `entity`?, `reason` |
| `"item_pickup"` | ja | `player`, `entity`, `item`*, `remaining`, `show_pickup`* |
| `"arrow_pickup"` | ja | `player`, `entity`, `item`* |
| `"orb_pickup"` | ja | `player`, `entity` |
| `"block_break_check"` | ja | `player`, `record` |
| `"block_break_committed"` | nei | `player`, `record` |
| `"item_pickup_committed"` | nei | `player`, `record` |
| `"world_restore_result"` | nei | `request`, `world`, `record` |
| `"item_consumed"` | ja | `player`, `item`*, `hand`?, `replacement`*? |
| `"inventory_click"` | ja | `player`, `inventory`, `slot`, `button`, `action`, `carried`?, `reserved_view`?, `reserved_by`?, `loot_prepare`?, `loot_approve`*?, `menu`?, `accepts`?, `gives`?, `most`?, `clicked`?, `info`? |
| `"player_teleport_result"` | nei | `request`, `reason`, `world`?, `position`?, `yaw`?, `pitch`? |
| `"player_profile_result"` | nei | `request`, `cached`, `status`, `profile`? |
| `"recipe_book_place"` | ja | `player`, `inventory`, `recipe`, `all` |
| `"virtual_menu"` | nei | `uuid`, `view`, `key`, `phase`, `size`, `player`?, `slot`?, `button`?, `action`?, `carried`?, `inventory`? |
| `"container_open"` | ja | `player`, `pos`?, `inventory`, `reserved_by`?, `loot_action`*?, `loot_result`?, `info`?, `title`*? |
| `"container_closing"` | nei | `player`, `info`, `reason` |
| `"container_close"` | nei | `player`, `inventory`, `info`?, `reason`? |
| `"craft_item"` | ja | `player`, `recipe`, `result`*, `grid`, `width`, `batch`, `action`, `button` |
| `"player_crafted"` | nei | `player`, `recipe`, `result`, `grid`, `width`, `batch`, `batches`, `action`, `button` |
| `"player_trade"` | ja | `player`, `entity`, `offer`, `cost`, `second_cost`?, `result`, `batch`, `action`, `button` |
| `"player_station_take"` | ja | `player`, `pos`?, `station`, `recipe`?, `inputs`, `result`, `batch`, `action`, `button` |
| `"item_damage"` | ja | `player`, `item`, `slot`, `amount`*, `asked`, `entity`, `world`, `equipment`, `left`, `max`, `can_break` |
| `"mob_item_damage"` | ja | `entity`, `world`, `equipment`, `item`, `amount`*, `asked`, `left`, `max` |
| `"item_mend"` | ja | `player`, `item`, `slot`, `orb`?, `points`, `amount`*, `world`, `equipment`, `target`*, `worth`, `left`*? |
| `"anvil_prepare"` | ja | `player`, `pos`?, `first`, `second`?, `name`, `result`*?, `cost`*, `materials`*, `limit`*, `uncapped`?, `uncapped_cost`? |
| `"grindstone_prepare"` | ja | `player`, `pos`?, `first`?, `second`?, `result`*?, `xp_min`*, `xp_max`* |
| `"smithing_prepare"` | ja | `player`, `pos`?, `recipe`?, `template`?, `base`, `addition`?, `result`*?, `template_cost`*, `addition_cost`* |
| `"jukebox_playlist_advance"` | ja | `world`, `pos`, `playlist`, `inventory`, `slot`, `next_disc`, `current_disc`? |
| `"sulfur_cube_swallow"` | ja | `player`, `entity`, `hand`, `old`?, `item`* |
| `"sulfur_launch"` | nei | `entity`, `world`, `pos`, `source`, `velocity`, `motion` |
| `"enchanting_prepare"` | ja | `player`, `pos`?, `item`, `enchantable`, `shelves`, `lapis`, `seed`, `offers`* |
| `"enchanting_apply"` | ja | `player`, `pos`?, `button`, `item`*, `enchantments`*, `clue`?, `clue_level`?, `required_level`, `levels`*, `lapis`* |
| `"player_item_wear"` | nei | `player`, `changes` |
| `"menu_drag"` | ja | `player`, `menu`, `kind`, `slots`, `carried`?, `left`*? |
| `"creative_slot"` | ja | `player`, `slot`, `item`*? |
| `"inventory_close"` | nei | `player` |
| `"swap_hands"` | ja | `player`, `main`*?, `off`*? |
| `"item_break"` | nei | `player`, `item`, `slot` |
| `"menu_result"` | nei | `player`, `info`, `slot`, `result`*?, `recipe`? |
| `"enchant_offers"` | ja | `player`, `info`, `item`, `offers`*, `shelves`, `allowed`*? |
| `"enchant_item"` | ja | `player`, `info`, `item`, `cost`*, `button`, `enchantments`*, `hint`?, `hint_level`? |
| `"trade_select"` | ja | `player`, `info`, `index` |
| `"trade_result"` | nei | `player`, `info`, `index`, `result`? |
| `"bundle_select"` | nei | `player`, `info`, `slot`, `item`, `from`, `to` |
| `"loom_select"` | ja | `player`, `info`, `pattern`* |
| `"stonecutter_select"` | ja | `player`, `info`, `recipe`* |
| `"recipe_place"` | ja | `player`, `info`, `recipe`*, `all`* |
| `"recipe_book_settings"` | nei | `player`, `book`, `open`, `filtering` |
| `"item_spill"` | ja | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |

`"sulfur_cube_swallow"` (1.133) En svovelkube har godtatt en blokk fra hånden til en spiller. Avbryt for å la begge stablene ligge. Å endre den foreslåtte gjenstanden krever `world_write` og lar spillerens stabel være urørt. `old` mangler når kuben er tom. `item` er én blokk. Hvis den ikke endres, brukes én som vanlig, unntatt i kreativ modus. Erstatningen må være ubundet, få plass i utstyrsplassen, tilhøre `#minecraft:sulfur_cube_swallowable` og ha en annen type enn `old`. Hvis kontrollen eller en behandler som kan avbryte mislykkes, blir begge stablene liggende. Spillerens inventar er reservert under kallet. Opplukking fra bakken og dispensere behandles separat.

`"sulfur_launch"` (1.133) En geysir fra kraftig svovel har gitt en entitet fart oppover. Hver påført impuls blir rapportert, også for spillere. Filteret velger entiteten som ble skutt opp. `pos` er blokken og `source` er utløpet over vannet. `velocity` er hastigheten som ble lagt til og `motion` er den resulterende hastigheten, begge i blokker per tick. En endring i fallavstanden alene gir ingen melding. Kallet hoppes over hvis plugins ikke har mer tid igjen i den ticken.

`"jukebox_playlist_advance"` (1.73) En jukeboks skal bytte plate med beholderen over. Ved avbrudd blir begge stablene liggende. Pekeren blir på den valgte plassen. Skulle den gamle platen spilles igjen, blir den det. En tom jukeboks kan prøve på nytt neste tikk. Inventaret er et skrivebeskyttet øyeblikksbilde for denne behandleren. Byttet stopper også hvis en behandler som kan avbryte det, feiler. Observatører kan ikke avbryte. Det en behandler endrer i beholderen eller jukeboksen, skjer etter byttet. Avbryt derfor først hvis du vil flytte platene selv, og gi `Edit.set_slot` en `expect`. Kan du ikke avgjøre det, bør du avbryte i stedet for å feile: En plugin som feiler gang på gang, blir deaktivert, og platene byttes uten den. En tom jukeboks spør opptil 20 ganger i sekundet. For en dobbeltkiste gjelder `inventory` og `slot` bare halvdelen over jukeboksen. Plater med for mye data til en hendelse (over 1 MiB) blir liggende så lenge en behandler som kan avbryte, lytter, og den blir ikke kalt.

`"player_break_check"`, `"block_break"` og `"player_mined"` har med `input_flags` når klienten har meldt hvilke bevegelsestaster spilleren holder inne. Verdien er den siste klienten meldte, lest i ticken der blokken ødelegges (også ved sekundære brudd): fremover 1, bakover 2, venstre 4, høyre 8, hopp 16, snik 32, sprint 64. Udefinerte høyere biter nullstilles.

`"item_damage"` utløses rett før et av spillerens items mister holdbarhet. `"mob_item_damage"` gjør det samme for en mob. `asked` er den opprinnelige kostnaden og `amount` det som gjenstår etter fortryllelser. Hendelsen utløses ikke i kreativ modus, for et uknuselig item eller hvis kostnaden blir null. Avbryt eller sett `amount` til null for å skåne itemet. Handlingen fortsetter. Med Multiskudd har hvert prosjektil sin egen kostnad. En kastet trefork beholder minst ett poeng selv om en plugin øker kostnaden.

Dispensere og kopien av våpenet som prosjektilet har med seg, utløser ikke disse hendelsene. Under et live-kall fra en plugin utløses verken de to slitasjehendelsene eller `item_mend`. Selv med `whole_world` kan ingen laste inn en manglende chunk under disse tre hendelsene.

`slot` bruker nummereringen til `inventory_get` (0–40) eller -1 for itemet på markøren og alt annet utenfor inventaret. `equipment` angir utstyrsplassen. Under `item_damage` og `item_mend` gir `inventory_set` på spillerens inventar foreløpig `STATUS_CONFLICT`. Bruk feltene i hendelsen. Kallet går bare gjennom mens en plugin med `follows = "paper"` kjører. Da ligger stabelen der før gjenstanden slites eller repareres, og en du legger på gjenstandens egen plass, blir slik du ga den. Selv da gir kallet `STATUS_CONFLICT` mens spilleren gjør seg ferdig med å spise eller drikke. Dette eksemplet sparer det siste poenget i en stabel der `heirloom:keep` har heltallsverdien 1 i `minecraft:custom_data`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{ItemWear}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "heirloom", api: "1.60")
pub struct Heirloom {
    spare: Spare
}

@on("item_damage")
pub fn spare(ctx: RegionCtx, e: Event) ! AbiError {
    var wear = try ItemWear.read(e)
    if not wear.breaks() { return }
    let item = try wear.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "keep")) ?? Tag.End {
        let last = wear.left - 1
        try wear.set_amount(ctx, last)
    }
}
```

`"item_mend"` utløses for hver reparasjon som betales med erfaring. Ved erfaring fra gruvedrift mangler `orb`. Avbryt for å gi spilleren resten av `points`. Sett `target` til en annen plass i inventaret for å reparere et annet skadet item. Er plassen tom eller itemet uskadet, får spilleren alle poengene. Serveren begrenser `amount` til skaden på målet. Sett `left` fra null til `points` for å endre den vanlige kostnaden. Erfaring som er igjen, kan reparere et annet item. Kjeden stopper når en endring gjør reparasjonen gratis, eller etter den 64. hendelsen.

`send_to` endrer målet, men `Mend.amount()` viser fortsatt reparasjonen av det opprinnelige itemet til du angir et beløp. Som standard bruker serveren hele `worth` på det nye itemet, begrenset av skaden på det. En angitt `amount` kan reparere mer enn erfaringen dekker. Kostnaden rundes ned, så en reparasjon som koster under ett poeng, er gratis.

Under `item_mend` kaller `Mend.proposal(ctx)` opp `event_mend_plan` og leser målet `target`, mengden begrenset av skaden `amount`, forbruket `spent`, resten `left` og avbruddsstatusen `cancelled` etter alle endringer så langt. Med 7 i `points` og 21 i `worth` koster en reparasjon på 11 poeng 3 og lar 4 være igjen. Et uttrykkelig angitt restbeløp har forrang for et gyldig mål. Ved avbrudd eller ugyldig mål er alle poengene igjen. En senere behandler kan endre forslaget.

Når handlingen `mending` er utført, leser `MendSettlement.read(e)` feltene `mend_slot`, `xp_spent`, `xp_left` og `xp_source` fra `player_action`. Plassen er inventarindeksen da reparasjonen skjedde, eller -1 utenfor inventaret. Kilden er `orb` eller `mining`. Resten registreres før neste reparasjon eller `player_experience_gain`. Det kommer bare et varsel når holdbarheten øker. Eldre verter og andre handlinger gir `none`.

Denne pluginen gir tilbake halve kostnaden, avrundet nedover, når `tinker:discount` har heltallsverdien 1 i stabelen.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{Mend}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "tinker", api: "1.137")
pub struct Tinker {
    save: Save
}

@on("item_mend")
pub fn save(ctx: RegionCtx, e: Event) ! AbiError {
    var mend = try Mend.read(e)
    let item = try mend.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "discount")) ?? Tag.End {
        let plan = try Mend.proposal(ctx)
        if plan.spent > 1 { try mend.set_left(ctx, plan.left + plan.spent / 2) }
    }
}
```

Hvis en plugin lytter til en av disse tre hendelsene, må hele hendelsen med stabelen og alle andre felt få plass i 1 MiB (1 048 576 byte). NBT-dekoderen har en minnegrense på 2 MiB. Hvis serveren ikke kan skrive hendelsen eller lese den tilbake, får pluginen ingenting, og endringen regnes som avbrutt. Handlingen fortsetter, itemet forblir uendret og spilleren får resten av erfaringen. Hvis ingen lytter til hendelsen, gjelder vanlig kostnad.

`"player_item_wear"` forteller pluginen hvilke av spillerens items som mistet holdbarhet i løpet av en tick. Hendelsen utløses i spillerens neste tick i spillet, etter enchantments og reparasjoner i samme tick, som Mending, og utelater plasser uten netto tap. `changes` er en liste med én sammensatt verdi per plass: `slot` (0 til 45 i spillerens egen meny, eller 46 for markøren), `item` (stabelen før den første endringen i ticken), `max` og `left` (holdbarheten som er igjen, 0 når itemet gikk i stykker). Denne pluginen sier fra når et verktøy snart er oppbrukt:

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, compound, field, tell}
import std.nbt.{Tag}

@plugin(id: "lastuses", name: "Last uses", version: "0.1.0")
pub struct LastUses {
    warn: Warn
}

@on("player_item_wear")
pub fn warn(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let Tag.List(changes) = e.fields.find("changes") else return
    for change in changes {
        let ok(row) = compound(change) else continue
        let ok(left) = field<i32>(row, ["left"]) else continue
        let uses = left ?? 0
        if uses > 0 and uses <= 10 {
            try tell(ctx, player, Text.plain("{uses} uses left"))
        }
    }
}
```

`"craft_item"` utløses etter `"inventory_click"` når en spiller kan ta et resultat fra rutenettet i inventaret eller fra en arbeidsbenk. En forhåndsvisning eller et klikk som ikke tar noe, utløser ingen hendelse. Ved Skift+klikk eller Ctrl+Q behandles hvert parti i rekkefølge. `recipe` inneholder oppskrifts-ID-en. Endring av `result` påvirker det spilleren får, uten å endre ingrediensene eller restene. Items som spilleren kaster, går deretter gjennom `"item_drop"`. Avbrytes et parti eller et kast, byttes menyen ut eller skrives det til spillerens inventar, forkastes hele det ventende klikket. Håndtererens egne endringer blir stående. Når du bruker Skift og klikker, sjekker serveren om det sist godkjente resultatet fortsatt får plass når den viste stabelen ikke lenger gjør det. Hver omgang må godkjennes på nytt.

Bruk `"player_crafted"` for å telle fullførte oppskrifter. Hver runde rapporteres i rekkefølge når hele klikket er gjennomført og eventuelle kast er godkjent. Avvises den andre runden, rapporteres ingen av dem. Feltene kan bare leses. `batch` starter på 1 og `batches` er antall runder i klikket. `result` inkluderer endringer fra `"craft_item"` før kart behandles og kastede items endres. Det er ingen garanti for at itemet havner i inventaret.

`"player_trade"` og `"player_station_take"` kjøres etter `"inventory_click"`, før en spiller gjør en byttehandel med en landsbyboer eller en omreisende handelsmann, eller tar resultatet fra en steinkutter, en vevstol eller et kartbord. De utløses én gang per uttak, før det bruker opp noe. Hvis Skift+klikk, Ctrl+Q eller et dobbeltklikk gjør flere, teller `batch` dem fra 1. Et fullt inventar, en markør som ikke har plass til resultatet, eller et utsolgt tilbud utløser ingenting. Ingen felter kan endres. Avbryter du, stopper klikket der: Det som allerede er tatt, blir stående, og spilleren får menyen tilsendt på nytt. Det samme skjer hvis en håndterer endrer tilbudene til handelsmannen, det som er valgt i menyen til blokken, eller inventaret, markøren, den valgte hurtigplassen, menyen, verdenen, spillmodusen eller posisjonen til spilleren, og det håndtereren gjorde, blir stående. Å drepe spilleren eller fjerne handelsmannen eller blokken skjer først når hele klikket er ferdig, så en håndterer som gjør det, bør avbryte også. Et resultat som kastes, går deretter gjennom `"item_drop"`. Begge bruker klientens budsjett, og uttaket avvises hvis håndtereren din blir hoppet over av den grunn. Menyer fra `inventory_open_virtual` utløser ingen av dem.

`"item_pickup"` utløses når spilleren kan plukke opp minst ett item. `item` er hele stabelen. Siden 1.193 kan en håndterer sette en annen stabel der, som plukkes opp i stedet. Ved avbryting blir den liggende på bakken til neste forsøk. Endringer i inventaret skjer før overføringen, så spilleren kan få færre eller ingen items selv med tillatelse. En håndterer som ber om å fjerne entiteten, bør også avbryte opptaket.

Fra API 1.108 anslår `remaining` hvor mange gjenstander som vil bli liggende på bakken før den første behandleren kjører. Endringer i inventaret kan påvirke resultatet. Se `"item_pickup_committed"` for antallet som faktisk kom inn i inventaret. Sett `show_pickup` til `false` for å skjule animasjonen for alle som følger gjenstanden, også spilleren som plukker den opp. Hvert forsøk starter med `true`. Vanligvis sendes animasjonen bare når hele stabelen plukkes opp. Entiteten fjernes selv om animasjonen er skjult. Da høres heller ikke lyden av at den plukkes opp, for klienter spiller den sammen med animasjonen.

API 1.4 legger til tre hendelser for plugins som trenger en handlingslogg: `"block_break_check"`, `"block_break_committed"` og `"item_pickup_committed"`. De krever `events` og `action_audit`. Oppføringene kan vise innholdet i beholdere og private inventardata. En operatør som ikke vil at en plugin skal kunne se dette, bør nekte den `action_audit`.

`"block_break_check"` utløses etter godkjent `"player_break_check"` og før simulering, både ved direkte utvinning og ved forespørsler fra plugins. Et veto eller en feil hindrer at blokken fjernes. Vetoet kan ikke oppheves. Deaktiveres beskyttelsen etter feil, forblir utvinning sperret til du retter eller fjerner pluginen og starter serveren på nytt. Sjekk ved oppstart at den er lastet inn. Uten en håndterer er det ingen beskyttelse.

Alle tre hendelsene har `player` og en skrivebeskyttet NBT-sammensetning `record`. Håndtereren kan lese metadata om kallet, `event_flags`, `event_cancelled`, spillerens navn og UUID, konfigurasjon og egne data og skrive til loggen. Kontroller kan avbryte. For en bekreftet hendelse gir `event_cancel` `denied`. Bare bekreftede hendelser kan skrive plugindata med `persistence`. Andre kall returnerer `STATUS_WRONG_PHASE`.

- Hver oppføring inneholder `schema` (Int 1), `op` (Long for økten), `actor` (UUID som tekst), `name`, `world` (dimensjons-ID), `tick` og `time` (Unix-millisekunder). Bare bekreftede handlinger får `sequence`, en felles teller for blokkbrudd og opptak i økten. Utelatte eller for store meldinger kan gi hull. Telleren garanterer ingen fullstendig historikk.
- Blokkbrudd deler `op`, `origin` og `secondary` med den vanlige kontrollen. De har `pos` (tre heltall), `before` (blokktilstand) og eventuelt `before_entity`. Kontrollen skjer før loot genereres. `"block_break_committed"` viser tilstanden ved fjerning med `after` og eventuelt `after_entity`. `spills` knytter beholderens `slot` til `uuid` og `stack` for itemet som oppstår. `complete` gjelder bare innhold som ble sporet da det oppsto. Selve blokken, naboer og senere sammenslåinger er utelatt.
- `"item_pickup_committed"` utløses bare når inventaret får flere items. Feltene er `uuid`, tilbudt `stack`, faktisk antall mottatt `gained`, antall igjen på bakken `remaining` og endrede `slots`. Hver rad har `slot` i spillermenyen, eventuelt `before` og alltid `after`. I creative kan itemet forsvinne uten at spilleren får noe.

API 1.5 legger til `"world_restore_result"`, utfallet av et `world_restore`-kall. Den utløses bare i den globale instansen til pluginen som gjorde kallet, med kallets `request`-nummer, `world`-handlet og en NBT-sammensetning `record`. Abonnement krever `action_audit`. [Gjenopprette endringer](worlds-and-blocks.md#restoring-changes) beskriver planen og oppføringen.

Bruk `player_teleport_request` for å få vite hvordan reisen gikk. Finn nummeret i `request` i `"player_teleport_result"`. Feil og mislykkede kommandoer forkaster reisen. Serveren behandler opptil 16 forespørsler per tick etter vanlige overføringer. Den ber terrengkøen om manglende chunker og prøver på nytt opptil 100 ganger. Ved omdirigering må chunkene være klare straks. Resultatet kommer i et senere globalt kall. Omlasting eller deaktivering avslutter leveringen til den gamle instansen. `moved` bekrefter at serveren satte posisjonen, også til samme sted. Den venter ikke på klienten. Når mer enn 16 forespørsler venter, prøves hver av dem sjeldnere enn én gang per tick. Et forsøk der terrengkøen er full, teller ikke, opptil 1200 av dem. En forespørsel kan vente i flere sekunder, så den kan flytte spilleren bort fra der en nyere teleportering satte vedkommende. Én spiller kan ha 8 ventende forespørsler og serveren 256, alle plugins medregnet. `unavailable` gjelder også en spiller som er død eller ikke har respawnet. Når serveren stopper, avsluttes de ventende uten resultat. Senere versjoner kan legge til årsaker, så regn en ukjent årsak som ikke flyttet.

Serveren sender `"player_profile_result"` i et senere globalt kall bare til instansen av pluginen som ba om [profiloppslaget](players.md#account-profiles). Det gjelder også ved treff i mellomlageret. Koble `request` til den positive `i64`-verdien som kallet returnerte. Hvis du deaktiverer eller laster inn pluginen på nytt, slutter denne instansen å motta resultater.

Bruk `"player_break_check"` for å beskytte en blokk før den fjernes, også når en plugin har bedt om å få den ødelagt. Det første slaget kan allerede ha utløst en effekt i blokken. En håndterer kan lese data, logge eller avbryte. Senere håndterere kan ikke oppheve et veto.

En observatør trenger bare `events`. En håndterer som kan legge ned veto, krever også `protect_mining`. Hvis håndtereren feiler, nekter serveren spilleren å ødelegge blokken. Hvis pluginen deaktiveres etter flere feil, er utvinning blokkert til du retter eller fjerner pluginen og starter serveren på nytt.

Siden API 1.47 kan en plugin som ikke beskytter noe, la utvinningen fortsette uten håndtereren når den er deaktivert, med `required: false`:

```calx
@on("player_break_check", required: false)
```

Mens pluginen kjører, nekter et mislykket kall fortsatt spilleren å ødelegge den blokken. Standardverdien er `true`, og en plugin som beskytter blokker, bør beholde den. Har en plugin to håndterere med samme prioritet, trenger begge `required: false`. På en server eldre enn API 1.47 stopper utvinningen fortsatt uten håndtereren. Uten SDK-ens attributter kaller du `event_set_required` under lastingen.

Bruk spillerens UUID og en lokal regel i sjekken. Du kan lese data eller innstillinger for pluginen. Her kan du ikke kalle `permission_check`, funksjoner for inventaret eller andre tjenester.

For å be om en blokk til må du oppgi `events` og `mine_as_player` i et manifest for API 1.2. Abonner på `"player_mined"` i regionen og `"player_break_result"` i den globale instansen.

Fra API 1.4 kan du sette `instant_xp` i hvert kall til `player_mined` for å motta `xp` fra køen direkte. Hver erfaringskule brukes til reparasjon først. Andre kuler blir i verdenen. Mangler valget, er verktøyet byttet eller er køen utilgjengelig, faller kulene som vanlig. Reparasjon av samme verktøy i hånden beholder den opprinnelige fristen.

Vent til spilleren har utvunnet en blokk i survival med `secondary = false`. Kall `try_break_as_player(player, world, pos, expected, origin)` i regionen med nøyaktig blokktilstand på målposisjonen og det opprinnelige operasjonsnummeret. Bare den siste blokken spilleren selv utvant, gir adgang til å sende forespørsler i opptil 200 tick. Pluginen velger målene og tempoet. Serveren kontrollerer spiller, verden, region, rekkevidde, blokk og verktøy på nytt i en senere tick.

Vanlig rekkevidde gjelder fortsatt når spilleren beveger seg. For å fullføre en gruppe utenfor rekkevidden ber du om `mine_as_player` og `mine_from_origin` sammen med `events` i et manifest for API 1.6. Da godtar serveren også mål inntil 16 blokker fra den opprinnelige blokken, målt mellom sentrene i tre dimensjoner. Servereieren kan endre avstanden for én plugin med `mining-origin-radius` (1 til 64) under `[plugins.<id>]` i `plugins/capabilities.toml`, for eksempel `mining-origin-radius = 32`. Innstillingen gir ingen rettigheter. Andre verdier havner i loggen, og 16 brukes. Flere brudd flytter ikke sentrum eller forlenger fristen på 200 tick. Teleportering avbryter serien. Kontrollene av innlasting, region, verktøy og beskyttelse gjelder fortsatt.

I API 1.6 betyr `player_break_result` med `reason = "denied"` og `check_failed = true` at en påkrevd håndterer for `player_break_check` eller `block_break_check` mislyktes eller ikke kunne kjøre. Et veto alene gir ikke feltet. En observatør som hoppes over, kan ikke sette det. Feltet angir ikke et bestemt budsjett.

Send forespørselen fra den direkte hendelsen, en regionkommando eller en planlagt oppgave for spilleren. Hvis verktøyet går i stykker, opphavet utløper eller blokken endres, kan du få `STATUS_CONFLICT` med en gang. Hvis blokken endres etter at forespørselen er lagt i kø, blir resultatet `stale`. Serveren har plass til 256 forespørsler i køen og behandler opptil 16 per tick.

Ta vare på forespørselsnummeret du får tilbake. Bare pluginen som spurte, mottar resultatet. Tell blokken som utvunnet bare når `reason` er `mined`. Hver forespurt handling får sin egen `op`, men beholder samme `origin`. Hopp over hendelser med `secondary = true` når du starter en ny serie. Forkast utestående numre når pluginen lastes på nytt eller deaktiveres. Du kan gå glipp av et resultat hvis du bruker opp budsjettet for callbacks. Et manglende svar garanterer ikke at blokken fortsatt er der.

**Observasjon av gruvedrift (API 1.9).** Be om `mining_observer` i manifestet. Med `require-trusted-plugins=true` må operatøren gi uttrykkelig tilgang også til klarerte plugins. Ellers gis den med mindre `deny` nevner den. Tilgangen er skrivebeskyttet. Serveren tar vare på historikk bare mens en plugin som kjører har tilgangen, og glemmer den når ingen har det. Kall `player_mining_views(player, after)` i spillerens region, først med null og deretter med `next` for samme økt og verden. Hver NBT-side inneholder opptil 32 av de siste 128 radene. Stopp ved en tom side. Forkast tidligere slutninger ved hull, ugyldiggjøring eller bytte av økt eller verden.

Hver rad viser en gruvehandling eller en oppdatering i nærheten som er lagt i kø, høyst 6 blokker unna på hver akse fra der spilleren sist gravde og høyst 3 tick etter. En pakke som en plugin har oversatt, fanget opp eller lagt falske blokker over, blir ikke lest og gir en `invalidated`-rad. En pakke beviser verken mottak, syn eller hensikt. Ukjente data forblir ukjente. En lokkeblokk kan dekke ekte malm. Bare spredte lokkeblokker har en lokal gruppe-ID. Se bort fra full modus, tvetydige grupper og rettelser uten kjent årsak. Les `mining_visibility_settings()` og `mining_visibility_stats()` globalt eller i en region. Målingene oppdateres hver 20. tick. Statistikken er utilgjengelig under opptak og avspilling. Med anti-xray på gir også `player_mining_views` og begge profilkallene `not_found` da, siden det en spiller fikk se, avhenger av tidspunkter et opptak ikke tar vare på. Endringer i innstillingene krever omstart.

Feltene i en rad er `tick`, `type`, `pos`, `actor`, `op`, `prior`, `current`, `cause`, `cause_pos`, og hvert felt finnes bare når serveren kjenner verdien. `prior` og `current` beskriver et bilde som `real`, `concealed`, `fake` eller `unknown`. `cause` er en av `direct`, `other_player`, `secondary`, `explosion`, `piston`, `ray`, `proximity`, `refresh`, `unknown`. Når en lokkeblokk fjernes, gir `prior` dens `state`, åreens `group`, `underlay = "ground_only"` når det ikke lå noe verdifullt under, og `tick` da chunken ble lagt i kø. `kit.read_mining_views` dekoder en side. `type` er en av `start`, `stop`, `abort`, `mined`, `update`, `invalidated`. Radene har også `seq`, `gamemode`, `secondary`, `origin` og `restored`, som er 1 når noe skjult vises som det er. Et bilde har også `packet`, `tick` og `source`, som er `single`, `section`, `chunk` eller `chunk_repair`, og `chunk_packet` når pakken til chunken ble notert. Et falskt bilde har `mode`, `veins` eller `full`, og `underlay`, som er `mixed_or_unknown` når det ikke er `ground_only`. Etter en ugyldiggjøring er både `kind` og radens `cause` lik `invalidated`.

**Streng stråleprofil (API 1.9).** Den egne rettigheten `visibility_control`, som gis på samme måte, gir tilgang til `player_visibility_profile(player)` og `player_set_visibility_profile(player, revision, profile, ticks)` i spillerens region. Bruk sist leste revisjon. Når `strict_supported` er satt, slår `strict_rays` av prediksjon i 1 til 1200 tick. Les på nytt etter neste beregning. Eieren kan fjerne profilen med `ordinary` og null tick. Profilen slutter også når spilleren bytter verden eller går over til spectator, når pluginen slås av eller mister rettigheten, og når plugins lastes på nytt. Den delte kodingen av lokkeblokker forblir uendret. Ved overlappende endringer eller manglende bevis er `cause` ukjent. Ikke utled aktør fra tidspunktet.

**Grupper i fast rekkefølge (API 1.6).** Oppgi `events` og `mine_as_player`. Abonner på `player_mined` i regionen. Grupper sender ikke `player_break_result`. Når spilleren selv har utvunnet en blokk, bruker du `queue_breaks(ctx, player, world, origin, targets, reserve)` fra `calcite.kit` eller kaller `break_blocks_as_player` direkte. Ta vare på ID-en du får tilbake.

Send 1 til 1024 ulike `BreakTarget`-oppføringer med posisjon `pos` og nøyaktig tilstand ved kjøring `expected`. Sett `parent` til null for en uavhengig blokk eller til indeksen, regnet fra én, til en tidligere nabo som deler en flate, kant eller et hjørne. Hvis naboen mislykkes, får den avhengige blokken `blocked`. Bruk `reserve` for å bevare en minste holdbarhet på verktøyet. Null gir vanlig slitasje. Et avslag for å bevare denne grensen gir `tool_reserve`.

Serveren har plass til 4096 mål totalt i gruppekøen. En ugyldig liste avvises i sin helhet. En gyldig liste kan ta flere tick, og bare noen av blokkene blir kanskje utvunnet. Den opprinnelige fristen på 200 tick, innlastede chunker, region, rekkevidde, verktøy og beskyttelse gjelder fortsatt for hvert mål.

Pluginene deler køen. Hver spiller kan ha opptil 2048 mål i kø samtidig. Serveren bytter spiller etter hver blokk og beholder rekkefølgen på hver spillers grupper. Flere grupper gir ingen ekstra turer. Hvis køen er full, vent før du sender en kortere liste. Et avvist kall gir `budget_exceeded` uten billett. Ventetiden forlenger ikke den opprinnelige fristen. Gruppene til en spiller venter også mens spilleren graver på en annen blokk, og avsluttes hvis spilleren selv knuser en blokk. Enkeltforespørsler venter ikke.

Serveren behandler opptil 32 blokkbrytinger per tick for alle spillere til sammen, inkludert opptil 16 enkeltforespørsler. Del større jobber i flere grupper. Foreldreindekser gjelder bare i samme gruppe. Vent på resultatet `mined` før du fortsetter en gren i en annen gruppe. Flere forespørsler starter ikke fristen på 200 tick på nytt. Pluginen velger hvilke naboblokker som skal med.

Fra neste tick kan du kalle `poll_breaks(ctx, ticket, offset)` i en region eller globalt, eller lese `break_batch_result` direkte. Start med `offset` lik null. Hver side inneholder opptil 64 ferdige oppføringer i `results`, i innsendt rekkefølge. Bare `mined` betyr at utvinningen lyktes, men gå fram `results.len()` plasser, også ved feil. Hvis siden er tom, behold posisjonen og vent til neste tick. Stopp når `complete()` er sann, altså når siden slutter ved `count`, det totale antallet innsendte mål. ID-en tilhører plugininstansen og utløper 200 tick etter at gruppen er ferdig. Ny innlasting eller utløpt ID kan gi `not_found`. Ikke gjenta utvinning bare fordi et resultat mangler.

`"inventory_click"` bruker klientbudsjettet. Avbryter du den, blir alt liggende der det var. Klienten har allerede flyttet tingene, så serveren sender tilbake hver plass klienten sier den endret, og markøren, eller hele menyen når klikkets tilstands-ID er gammel. Inventaret er et skrivebeskyttet øyeblikksbilde i menyens plassrekkefølge og er bare gyldig i håndtereren. `slot` er -999 for et klikk utenfor vinduet. `carried` er stabelen på markøren og mangler når markøren er tom.

`"recipe_book_place"` kjøres før oppskriftsboken flytter en spillers gjenstander til craftingrutenettet eller ovnen de har åpen, noe `"inventory_click"` ikke får vite om. Avbryter du den, flyttes ingenting. Den kommer også når spilleren har for få gjenstander, for da viser boken bare hva som mangler. `all` er true for et shift-klikk, som ber om så mange som får plass. `inventory` har plassene i den åpne menyen, som i `"inventory_click"`. En plugin som holder en spillers gjenstander på plass, trenger begge hendelsene. Den kjøres også før `crafting_transfer` fra en plugin flytter noe, med oppskriften gjenstandene ville gitt.

`"player_attack_entity"` utløses før en spillers eget slag mot en entitet innen rekkevidde, også spillere, rammer, rustningsstativer og fartøyer. Den utløses ikke for prosjektiler.

`"player_block_contact"` En spiller berører en av de innebygde blokkene som står i hendelsesguiden, for eksempel ild eller spindelvev. Senere versjoner kan legge til flere. Avbryt for å hoppe over bare denne blokkens reaksjon på denne kontakten. Samme blokk kan spørre igjen neste tikk. Gjelder ild, tente bål, kaktuser, gryter med innhold, spindelvev, løssnø, honningblokker, boblesøyler, søtbærbusker og witherroser. Listen gjelder bare innebygde blokker, ikke pluginenes egne, og senere versjoner kan utvide den. Hvis et budsjett hopper over behandleren din, virker blokken likevel. Det en behandler gjør med spilleren, for eksempel en teleportering, skjer etter at alle blokkene i steget har virket. Serveren spør i bevegelsesrekkefølge før den kombinerer virkningene. Kontakt med væske, fallregler fra tagger og det å gå inn i blokken for fremskritt teller fortsatt. Klienten kan forutsi bevegelsen lokalt.
`"player_spin_contact"` Før en spiller i spinn treffer en annen spiller, en skapning eller et rustningsstativ. Avbryt for å hoppe over dette målet. Spinnet kan treffe neste mål i samme tikk. Et tillatt treff avslutter spinnet og snur bevegelsen som vanlig. Klienten kan fortsatt forutsi et tilbakesprett. Så lenge et mål som er hoppet over er innen rekkevidde, utløses hendelsen for det igjen hvert tikk. Hvis et budsjett hopper over behandleren din, hoppes målet over. Spinn startet med `player_spin_attack` utløser den også. Treffet fra selve spinnet utløser ikke `"player_attack_entity"`, så en plugin som beskytter entiteter trenger begge hendelsene.

`"player_boxes_changed"` utløses når en spiller går inn i eller ut av en boks denne pluginen har merket i `set_guards`, uansett hvordan, høyst én gang per tick og etter flyttingen. `BoxesChanged.of(e)` i `calcite.world_tools` leser merkene. Bokser med samme merke er ett sted. Den kan ikke avbrytes: avvis `ACT_ENTER` eller `ACT_LEAVE` i boksen for det.

`"player_experience_gain"` utløses når en spiller plukker opp en kule (`reason` er `orb`) eller får erfaringen fra en blokk høstet med `instant_xp` (`mining`), etter at Mending har tatt sin del. Sett `amount` til et heltall på minst 0, for eksempel det dobbelte for en erfaringsbonus. Avbrytes den, får spilleren ingenting, men kulen brukes opp likevel. Endringer en behandler ber om, skjer etter det pågående steget. Erfaring fra kommandoer, advancements og plugins utløser den ikke, så en behandler kan gi erfaring uten å bli kalt igjen.

`"player_level_change"` utløses når nivået til en spiller endres, uansett årsak, ved neste plugin-barriere. Flere endringer i mellomtiden kommer som én, fra `old_level` til `new_level`, så nivåer kan hoppes over. Dør spilleren og mister nivåene, utløses den ved gjenoppstandelsen. Å bli med på serveren utløser den ikke.

`"anvil_prepare"` utløses når en av stablene i en ambolt eller navnet som skrives der, endres, så lenge det er noe i den første plassen. Når et navn skrives, utløses den én gang per tast. `result` er det vanilla lager, og mangler når det ikke lager noe. `cost` er nivåene det koster, `materials` hvor mange av den andre stabelen det bruker, og `limit` kostnaden der det blir for dyrt. En behandler kan endre alle fire, og kan sette et `result` der vanilla ikke har noe. Det den siste behandleren etterlater, er det menyen viser, det spilleren får ved å ta resultatet, og det det koster, uansett hvordan spilleren tar det. En `cost` på 0 gjør det gratis. Den første stabelen brukes alltid opp. Der vanilla ikke lager noe, starter `materials` som hele den andre stabelen. Avbrytes den, er det ingenting å ta.

Når vanilla begrenser nivået på en fortryllelse, viser `uncapped` og `uncapped_cost` gjenstanden uten grensen og hva den ville kostet. `uncapped_cost` kan være høyere enn 32767. Metoden `lift_caps` på `AnvilWork` i `calcite.enchanting` velger denne gjenstanden og begrenser `cost` til 32767. Dette eksemplet dobler prisen og setter den høyeste betalbare prisen til 60 nivåer.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{AnvilWork}
import calcite.kit.{Event}

@plugin(id: "forge", name: "Forge", version: "0.1.0", api: "1.61")
pub struct Forge {
    anvil: Anvil
}

@on("anvil_prepare")
pub fn anvil(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try AnvilWork.read(e)
    try work.set_limit(ctx, 61)
    if try work.lift_caps(ctx) {
        let cost = (work.cost() * 2).min(32767)
        try work.set_cost(ctx, cost)
    }
}
```

Fra 40 nivåer skriver klienten «For dyrt!» i stedet for kostnaden, uansett hva `limit` er, unntatt i kreativ modus. Plugins kan ikke endre den teksten. En spiller med nok nivåer kan likevel ta resultatet, så et som koster 40 eller mer, får en grå linje med kostnaden nederst i verktøytipset, bare mens det er i menyen. Passer ikke teksten, må du holde kostnaden under 40.

`"grindstone_prepare"` utløses når en av stablene i en slipestein endres, så lenge det er minst én der. `xp_min` og `xp_max` er den minste og største erfaringen den slipper, og mengden trekkes mellom dem når resultatet tas. Sett begge til samme tall for en nøyaktig mengde, eller til 0 for ingen. Begge stablene brukes alltid opp. `GrindstoneWork` i `calcite.enchanting` leser denne. Begge plassene tar fortsatt bare imot gjenstander vanilla tillater, altså de som kan slites eller har fortryllelser.

Klienten beregner selv resultatet fra vanilla. Et klikk sendt før et endret resultat kommer fram, tar ingenting. Hvis bare en del av stabelen får plass ved Skift-klikk, slipper spilleren resten bare når en plugin har endret selve resultatet eller antallet. En prisendring alene beholder oppførselen fra vanilla. En behandler som feiler, mister endringene sine. Er det ikke tid til å starte den, venter menyen til et senere tick før den tilbyr et resultat. Når en plugin lastes inn på nytt eller slås av, oppdateres åpne menyer. Virtuelle menyer utløser ikke disse hendelsene.

`"smithing_prepare"` utløses foreløpig bare når en oppskrift på smibordet passer og gir en gjenstand. Både `recipe` og `result` kan mangle. Med `SmithingWork` i `calcite.enchanting` kan en behandler erstatte resultatet eller fjerne det med `clear_result(ctx)`. Sett `template_cost` og `addition_cost` fra null til antallet på hver plass. Hvert uttak bruker én grunngjenstand og de avtalte mengdene. Med en lytter tar Skift-klikk ett resultat, og det neste trenger en ny avgjørelse. Klienten har ingen etikett for endrede materialkostnader.

På en ambolt, slipestein eller et smibord kan samme store stabel forekomme flere ganger i hendelsen som forbereder resultatet. Disse tre hendelsene har mer plass til kopiene. Er hendelsen likevel for stor, hopper serveren over behandlerne, logger en advarsel og bruker resultatet og kostnadene fra vanilla. Serveren logger advarselen én gang per hendelsestype.

`"enchanting_prepare"` utløses når gjenstanden eller lasursteinen i et trolldomsbord endres, så lenge det ligger en gjenstand der. `offers` har alle tre tilbudene. Hvert av dem har nivået det krever (`required_level`), alt det gir (`enchantments`) og den ene fortryllelsen spilleren får se (`clue` og `clue_level`). Det den siste behandleren etterlater, er det bordet viser og det hver knapp gir. En gjenstand vanilla ikke fortryller, har `enchantable` satt til false og ingen tilbud, men en behandler kan lage noen til den. Avbrytes den, er det ingen igjen. Klienten sender nummeret på knappen. Hvis tilbudene endres mens knappetrykket er på vei, bruker serveren det nye tilbudet på den knappen.

Hintet er alltid noe tilbudet gir. Hvis en behandler endrer `enchantments` og lar hintet være, flytter serveren det. En behandler kan likevel vise en annen fortryllelse med vilje, eller sette `clue` til en tom streng for å ikke vise noen. Da viser klienten ikke noe verktøytips for tilbudet. Klienten sjekker også selv at spilleren har 1, 2 eller 3 nivåer og like mye lasurstein, så et tilbud kan ikke trykkes på med mindre.

`"enchanting_apply"` utløses når spilleren velger et tilbud vedkommende har råd til. `required_level` angir nivået som kreves for å velge tilbudet. `clue` og `clue_level` angir fortryllelsen som vises, hvis det finnes en. En behandler kan endre gjenstanden, hvilke `enchantments` den får, hvor mange nivåer den faktisk koster (`levels`), og hvor mye lasurstein som brukes (`lapis`). Serveren kontrollerer spilleren, den åpne menyen og betalingen igjen før noe trekkes. Avbrudd eller en mislykket kontroll stopper fortryllelsen. `TableOffers` og `TableEnchant` i `calcite.enchanting` leser de to hendelsene. Denne pluginen legger Bøting til det siste tilbudet når minst 30 bokhyller når bordet, og tar 5 nivåer for tilbudet.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{TableEnchant, TableOffers}
import calcite.kit.{Event}

@plugin(id: "arcane", name: "Arcane", version: "0.1.0", api: "1.61")
pub struct Arcane {
    offers: Offers
    enchant: Enchant
}

@on("enchanting_prepare")
pub fn offers(ctx: RegionCtx, e: Event) ! AbiError {
    var table = try TableOffers.read(e)
    if not table.enchantable or table.shelves < 30 { return }
    var best = try table.offer(2)
    best.enchant("minecraft:mending", 1)
    try table.set_offer(ctx, 2, best)
}

@on("enchanting_apply")
pub fn enchant(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try TableEnchant.read(e)
    if work.button != 2 { return }
    for (id, _) in work.enchantments() {
        if id == "minecraft:mending" { try work.set_levels(ctx, 5) }
    }
}
```

Tilbudene lages fra et frø som endres hver gang spilleren fortryller. `player_enchantment_seed` leser det, og `player_set_enchantment_seed` setter det og får et åpent bord til å lage tilbudene på nytt. Hvis en behandler for `"enchanting_apply"` setter det, blir det frøet værende i stedet for et nytt. En behandler som feiler, mister endringene sine. Hvis spillerens andel av ticket ikke gir tid til en behandler, har bordet ingen tilbud før den har kjørt i et senere tick, og å trykke på et gjør ingenting. Når en plugin lastes inn på nytt, eller serveren slår den av, spørres det igjen for hvert åpent bord.

`"player_advancement_criterion"` utløses før serveren registrerer et nytt kriterium, unntatt under live-kall fra en plugin. Avbryter du hendelsen, hopper serveren bare over dette kriteriet. Spilleren beholder tidligere fremgang og kan oppfylle kriteriet senere. Når `/advancement` gir et helt fremskritt, prøver kommandoen alle manglende kriterier og teller fremskrittet én gang hvis minst ett kriterium ble tildelt.

`"player_advancement_awarded"` utløses når et kriterium fullfører et fremskritt, før belønninger og kunngjøringer, som kan bli forsinket. `advancement` er register-ID-en og `criterion` angir det siste kriteriet. Hvis fremskrittet trekkes tilbake og fullføres på nytt, utløses hendelsen igjen. Den utløses ikke når samme kriterium tildeles på nytt eller når fremskrittet fullføres under et direkte pluginkall, for eksempel `live_player_grant`.

De vanlige tidsbudsjettene for klienter gjelder. Hvis et budsjett er brukt opp, kan en behandler gå glipp av varselet. Under denne hendelsen returnerer `inventory_set` verdien `STATUS_CONFLICT` for inventaret til spilleren i hendelsen. Planlegg endringer i inventaret til etter at handlingen er fullført.

Fra API 1.4 kan du endre knapper uten å åpne vinduet på nytt. Abonner på `"virtual_menu"` med `events` og `virtual`. Kall `inventory_track_virtual(inventory, key)` én gang i samme callback som `inventory_open_virtual`. Lagre `view` sammen med spillerens UUID. Flere spillere kan bruke samme `key`.

Vent på `opened`. Øyeblikksbildet ved `click` er skrivebeskyttet. I en regional callback for samme spiller kan du bruke `inventory_edit_virtual(player, view)` og `inventory_set` med `world_write` for å endre de `size` øverste plassene. Serveren bruker endringene samlet og beholder vinduet og stabelen på pekeren. Hvis skriving eller callbacken feiler, forkastes endringen. Avbryter du `inventory_click`, får eieren ingen klikkmelding. I en meny der `inventory_set_virtual_interactive` lar spillere flytte items, kommer `click` når de er flyttet, og `closed` har også et `inventory`, med det som lå i menyens plasser. En visning kan bare ha én ventende endring eller lukking. Senere håndterere får `STATUS_CONFLICT` til serveren har utført handlingen. Hvis en håndterer feiler eller endringen forkastes, kan den neste prøve igjen.

Lukk menyen med `inventory_close_virtual(player, view)`. Glem visningen ved `closed`, `rejected` eller omlasting. Etter frakobling kan du ha bare `uuid`. Ikke behold inventarreferanser mellom callbacks. Slett lagrede visnings-ID-er når spilleren kobler fra eller du mottar `"hot_restart_adopt"`. ID-ene gjelder bare til serveren starter på nytt.

En `"block_break"` kan ikke avbrytes etter at en belønning for et advancement har utløst noe serveren ikke kan angre, for eksempel en pluginkommando eller en endring hos en annen spiller. Da er blokken allerede borte og belønningen gitt, så `Event.cancel` returnerer `denied`. Hendelsen kan heller ikke avbrytes hvis ødeleggelsen oppdaterer en blokk en plugin har reservert med `"block_rules"`. Serveren kan ikke spørre pluginen før blokken ødelegges. Du kan fortsatt endre `drops` og `xp`, unntatt hvis noe av samme slag allerede har spawnet, for eksempel innholdet i en kiste eller XP fra en ovn. `ctx.event_flags()` forteller håndtereren dette på forhånd. Plugins laget for Paper får også vite om en blokk som ikke kommer til å bli ødelagt: avbrutt fra starten når det en kreativ spiller holder, ikke kan ødelegge den, som et sverd, og med `stays` når bare spillmestere kan. Tar en av dem avbruddet tilbake, blir den første ødelagt likevel, og da får alle andre plugins vite om det som ellers. Ingen andre plugins får vite om en som blir stående.

`"block_place"` utløses etter kontrollene for samhandling og plassering, før serveren setter blokken eller bruker opp itemet. `pos` er målposisjonen, og `against` er blokken spilleren klikket på eller siktet mot på vannet. Ved avbrudd påvirker ikke plasseringen verdenen eller stabelen i hånden. En gyldig erstatning i `state` brukes i stedet for tilstanden fra itemet. Ved ugyldige tilstander og endringer i plasseringer med flere blokker, som senger og dører, beholdes den opprinnelige tilstanden. For en blokk med blokkentitet er `data` det den kommer til å ha, slik itemet gir den det. En behandler kan endre det, og blokken får det når den er plassert.

`"item_drop"` utløses før en spiller kaster en stabel fra hånden, en bunt, markøren eller et menyspor, også i creative. Ved klikk skjer dette etter at `"inventory_click"` har tillatt klikket. Hvis hendelsen avbrytes, beholdes kilden og menyen sendes på nytt. I creative opprettes et nytt item, så en avbrutt handling legger ingenting i inventaret. Endringer i `item` påvirker det som faller på bakken. Det opprinnelige antallet fjernes fra kilden. Hendelsen gjelder ikke bytte ved død eller items som gis tilbake når en meny lukkes. Serveren avviser et ventende kast hvis en håndterer skriver til kildesporet, selv om itemet er identisk. For et menyklikk gjelder dette alle spillerens spor som klikket ville skrevet tilbake.

For vanlige beholdere utløses `"container_open"` etter at en eventuell loot-tabell er pakket ut og før menyen åpnes. `pos` mangler for en beholder som ikke er en blokk, for eksempel en gruvevogn med kiste. Handlet `inventory` er bare gyldig i denne håndtereren. Les det med `inventory_size` og `inventory_get`. For blokker med inventar, enderkister og kjøretøy med inventar kan håndterere som ikke bare observerer, også bruke `inventory_set` når spilleren ikke er i spectator. Senere håndterere ser endringene, men de lagres bare hvis menyen åpnes. Avbrudd hindrer at menyen åpnes og synkroniserer spillerens inventar på nytt uten å angre genereringen av loot.

**Reservert bytte (API 1.62).** Be om `reserved_loot` på øverste nivå i `plugin.toml` og oppgi 1 til 32 regler. Hver regel kobler en blokkentitets-ID til en mappe for loot-tabeller med `/` til slutt.

```toml
api_version = "1.62"
capabilities = ["events", "virtual", "world_write", "persistence", "reserved_loot"]
reserved_loot = ["minecraft:chest=minecraft:chests/", "minecraft:barrel=minecraft:chests/"]
```

Reservasjonen gjelder kister og tønner som passer til regelen og ikke har lagrede gjenstander. Trakter og gruvevogner med trakt kan verken legge inn eller hente ut noe. Er begge halvdelene av en dobbeltkiste lastet inn og bare én passer til regelen, er kisten fortsatt felles. Ved innlasting varsler Calcite hvis to plugins reserverer overlappende mapper med loot-tabeller for samme blokktype eller hvis eieren mangler en håndterer for `"container_open"` som kan godkjenne åpningen. En håndterer med prioritet `Observe` kan bare følge med. I begge tilfeller forblir de berørte beholderne stengt.

**Beskytt blokken.** Hvis noen knuser en reservert kiste eller tønne eller den sprenges, faller ingenting av byttet ut, og blokkens loot-tabell går tapt for alle. Avbryt `"block_break"` når det er mulig. For å stanse spilleren før blokken fjernes kan du bruke `"player_break_check"` med `protect_mining`. Ved `"explosion"` tar du blokken ut av `blocks` uten å endre `power`.

Fra API 1.62 inneholder `"container_open"` for en reservert blokk både `pos` og eierens ID i `reserved_by`. Alle håndterere ser et tomt, skrivebeskyttet inventar. Bare eieren kan sette `loot_action`. Velg `LOOT_ACTION_RESUME` (1) for å hente en lagret visning eller `LOOT_ACTION_ROLL` (2) for å trekke nytt bytte til denne spilleren. Sett `LOOT_ACTION_NONE` (0) for å trekke forespørselen tilbake.

Bare eieren får et nytt kall. Både `loot_action` og `loot_result` bruker opplistingstypen `LootAction`. I det andre kallet angir `loot_result` den godkjente handlingen. Det skrivebeskyttede inventaret er tomt for en lagret visning eller inneholder det nye byttet. Blokken beholder tabellen. Åpne en sporet virtuell meny i en oppgave for spilleren. Eieren får aldri `"container_open"` for sin egen reserverte meny. Vent på `"virtual_menu"` med verdien `opened` i feltet `phase` for å få bekreftet at menyen er åpnet. Andre plugins kan fortsatt hindre at menyen åpnes via `"container_open"`. Dette kallet utelater `pos` og krever ingen `loot_action`.

Som standard gjelder kontrollen alle eierens sporede virtuelle menyer som bare tillater uttak (`take` ulik null og `put` lik null). Hvis du vil begrense den til enkelte nøkler du sender til `inventory_track_virtual`, setter du `reserved_loot_view = 7` eller `reserved_loot_view = [7, 9]` på øverste nivå i `plugin.toml`. Du kan angi 1 til 32 ikke-negative heltallsnøkler.

For å beskytte både innskudd og uttak i samme meny må du sette `reserved_loot_deposits = true` på øverste nivå i `plugin.toml` og angi nøklene i `reserved_loot_view`. De samme kontrollene gjelder da også sporede menyer med en av disse nøklene der både `put`- og `take`-masken er ulik null. Standardverdien er `false`. Nøkkelen krever `api_version = "1.70"`. En eldre server laster likevel inn pluginen, men overser nøkkelen og slipper innskudd gjennom uten å spørre. For å unngå det lar du pluginen feile ved innlasting hvis `ctx.abi_version()` er under `0x10046`, altså 1.70.

I det private kallet med `loot_prepare` for en meny med både innskudd og uttak viser `inventory` en skrivebeskyttet forhåndsvisning av de øvre plassene slik de ville sett ut etter klikket. Avvis klikket hvis du ikke kan lagre dem. Forhåndsvisningen bekrefter ikke overføringen.

Fra API 1.62 sjekker du `reserved_by` og `reserved_view` i `"inventory_click"` for disse menyene. Bare eieren kan sette `loot_approve = true` og må gjøre det i begge kallene. Når de andre kontrollene har godkjent klikket, får bare eieren et nytt kall med `loot_prepare = true`. Registrer overføringen som påbegynt før du godkjenner den i dette kallet. I begge kallene kan du trekke godkjenningen tilbake med `loot_approve = false` før håndtereren returnerer. Lagre det faktiske innholdet i plassene fra den tilhørende `"virtual_menu"`-meldingen før du tillater en ny overføring. Hvis meldingen uteblir, for eksempel fordi spilleren ble teleportert bort, har det første `"inventory_click"`-kallet for neste klikk de gjeldende plassene i `inventory`. Fasen `closed` har de endelige.

Både ved åpning av reserverte beholdere og ved klikk stoppes handlingen hvis noen sier nei, hvis godkjenningen mangler eller hvis en håndterer med vetorett gir en feil.

Ved høy belastning kan Calcite utsette åpning av reserverte beholdere, klikk i menyene deres og engangsoppgaver eierprogramtillegget har planlagt for en spiller. Handlingene i køen beholder rekkefølgen per tilkobling. Calcite avviser Shift-klikk basert på en utdatert menytilstand hvis de ville ha flyttet gjenstander fra spillerens inventar til menyen eller hentet dem fra en menyplass som har endret seg.

Sett `inventory_events_actor_only = true` i `plugin.toml` bare hvis `container_open`, `inventory_click` og `virtual_menu` kan nøye seg med den aktuelle spilleren i spillerlisten. Ved utsending til flere plugins trenger bare de aktiverte pluginene som lytter til hendelsen, å velge denne innstillingen.

`"container_close"` utløses når en åpen meny lukkes eller erstattes, også for virtuelle menyer. Ved frakobling skjer det før `"player_quit"`. Det skrivebeskyttede øyeblikksbildet `inventory` inneholder bare beholderens spor slik de var ved lukking. Det utløper når håndtereren returnerer. Du kan verken avbryte lukkingen eller åpne en virtuell meny fra denne håndtereren. Et avvist forsøk på å åpne en meny og lukking av spillerens eget inventar gir ingen hendelse.

`"container_closing"` utløses før det, mens menyen fortsatt er åpen med alt i plassene og på pekeren. `menu_info` og `inventory_find` viser den slik den er, og `inventory_set` endrer den. Det en håndterer tar ut, får ikke spilleren tilbake, heller ikke når de forlater serveren. Du kan ikke avbryte lukkingen, og en meny håndtereren åpner, kommer etter den.

### Entiteter {#entities}

| Hendelse | Kan avbrytes | Felt |
| --- | --- | --- |
| `"player_natural_spawning"` | ja | `player`, `world`, `radius`* |
| `"entity_construct"` | ja | `entity`, `world`, `blocks`, `states` |
| `"entity_spawn"` | ja | `entity`, `reason`, `parent`?, `orb_source`? |
| `"entity_coming"` | ja | `entity`, `reason`, `why`?, `kind`?, `world`?, `at`?, `placer`?, `on`?, `face`?, `hand`?, `stack`?, `made_of`?, `old_goes`*?, `dropper`?, `bolt`?, `spawner`?, `thrower`?, `spends`*?, `gone`? |
| `"entity_add"` | nei | `entity`, `world` |
| `"player_shear"` | ja | `player`, `entity`, `item`, `hand`, `items`* |
| `"entity_shoot"` | ja | `entity`, `projectile`, `world`, `weapon`, `ammo`, `hand`, `force` |
| `"entity_change_block"` | ja | `entity`, `world`, `pos`, `from`, `state`, `gone`? |
| `"phantom_spawn"` | ja | `player`, `world`, `pos`, `index`, `count`, `abort_group`* |
| `"entity_tame"` | ja | `entity`, `player` |
| `"entity_breed"` | ja | `entity`, `partner`, `player`?, `kind`, `egg` |
| `"entity_shear"` | ja | `entity`, `player`?, `pos`?, `tool`, `equipment`? |
| `"entity_convert"` | ja | `entity`, `kind`, `cause`, `player`? |
| `"entity_remove"` | nei | `entity`, `reason` |
| `"entity_left"` | nei | `entity`, `reason`, `why`?, `body`?, `world`?, `at`? |
| `"entity_damage"` | ja | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `knockback`*, `gone`?, `guards`?, `final`*?, `critical`?, `sweep`?, `context_owner`?, `context`? |
| `"entity_death"` | ja | `entity`, `killer`?, `weapon`?, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"entity_heal"` | ja | `entity`, `amount`*, `reason`, `source`? |
| `"entity_land"` | ja | `entity`, `world`, `pos`, `state`, `distance`* |
| `"mob_block_contact"` | ja | `entity`, `world`, `pos`, `state` |
| `"entity_effect_tick"` | ja | `entity`, `effect`, `duration`, `amplifier`, `flags`, `player`? |
| `"effect_apply"` | ja | `entity`, `effect`, `duration`*, `amplifier`*, `cause`, `instant`, `player`?, `potion`?, `source_uuid`?, `flags`*, `current_duration`?, `current_amplifier`?, `current_flags`?, `cloud_uuid`? |
| `"player_effect_removed"` | nei | `player`, `effect`, `active_again` |
| `"player_action"` | nei | `player`, `world`, `tick`, `x`, `y`, `z`, `action`, `target`?, `item`?, `weapon`?, `slot`?, `amount`?, `block`?, `mend_slot`?, `xp_spent`?, `xp_left`?, `xp_source`? |
| `"block_placed"` | nei | `player`, `world`, `tick`, `pos`, `against`, `state`, `hand`, `item` |
| `"piston_committed"` | nei | `world`, `pos`, `extending`, `blocks`, `destinations`, `states`, `destroyed` |
| `"player_equipment_changed"` | nei | `player`, `revision`, `initial`, `before`, `after`, `unavailable`? |
| `"falling_block_land"` | nei | `entity`, `world`, `pos`, `state`, `dropped` |
| `"projectile_fired"` | nei | `player`, `hand`, `item`, `ammo`?, `projectile`, `shot`, `index` |
| `"projectile_hit"` | ja | `projectile`, `entity`?, `pos`?, `face`? |
| `"projectile_launch"` | ja | `player`, `projectile`, `shooter`, `item`?, `pos`, `velocity`*, `fishing_max_distance`*? |
| `"projectile_enter_liquid"` | nei | `projectile`, `world`, `pos`, `fluid`, `shooter`? |
| `"fishing_hook_state"` | nei | `hook`, `world`, `before`, `after`, `player`? |
| `"fishing_hook_progress"` | nei | `hook`, `world`, `phase`, `ticks`, `player`? |
| `"thrown_egg_hatch"` | ja | `projectile`, `world`, `item`, `shooter`?, `rolled`, `count`*, `kind`* |
| `"dragon_cloud"` | ja | `world`, `entity`, `source`, `cause`, `radius`, `wait_ticks`, `duration`, `targets`?, `more`? |
| `"projectile_prepare"` | ja | `player`, `hand`, `item`, `ammo`?, `phase`, `power`? |
| `"explosion"` | ja | `world`, `center`, `power`*, `blocks`*, `entities`, `cause`?, `source`?, `actor`?, `entity`?, `uuid`?, `fire`*?, `gone`? |
| `"explosion_blocks"` | ja | `world`, `center`, `power`, `blocks`*, `effect`, `yield`*, `source`, `entity`?, `uuid`?, `actor`?, `gone`? |
| `"entity_target"` | ja | `entity`, `target`*? |
| `"entity_combust"` | ja | `entity`, `seconds`*, `by`?, `why`, `gone`? |
| `"entity_interact"` | ja | `entity`, `world`, `pos`, `how` |
| `"entity_mount"` | ja | `entity`, `vehicle`, `on`, `asked`, `gone`? |
| `"vehicle_damage"` | ja | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `breaks`, `gone`? |
| `"vehicle_move"` | nei | `entity`, `world`, `from`, `to`, `from_yaw`, `from_pitch`, `yaw`, `pitch` |
| `"hanging_break"` | ja | `entity`, `cause`, `by`?, `direct`?, `source`?, `item`, `gone`? |
| `"entity_leash"` | ja | `entity`, `holder`?, `player`?, `hand`?, `why` |
| `"entity_tamed"` | ja | `entity`, `owner` |
| `"creeper_charge"` | ja | `entity`, `bolt`? |
| `"entity_knockback"` | ja | `entity`, `by`?, `direct`?, `source`?, `why`, `strength`, `push`*, `gone`? |
| `"item_despawn"` | ja | `entity`, `at` |
| `"item_merge"` | ja | `entity`, `target` |
| `"potion_splash"` | ja | `entity`, `world`, `at`, `hit`?, `pos`?, `face`?, `lingering`, `targets`*, `strengths`*, `hurt`*?, `put_out`*?, `refreshed`*?, `cloud`?, `gone`? |
| `"entity_birth"` | ja | `entity`, `mother`, `father`, `breeder`?, `xp`* |
| `"player_totem"` | nei | `player`, `hand`?, `saves`* |
| `"slime_split"` | ja | `body`, `world`, `count`* |
| `"stand_swap"` | ja | `player`, `entity`, `hand`, `slot`, `held`?, `has`? |
| `"entity_air"` | ja | `entity`, `had`, `air`* |
| `"merchant_offer"` | ja | `entity`, `offer`* |
| `"xp_bottle"` | nei | `entity`, `hit`?, `pos`?, `face`?, `xp`*, `shows`*, `gone`? |
| `"cloud_apply"` | ja | `entity`, `targets`* |
| `"entity_moved"` | ja | `entity`, `world`, `from`, `to_world`*, `to`* |
| `"portal_touch"` | ja | `entity`, `world`, `pos`, `kind` |
| `"mob_totem"` | nei | `entity`, `hand`?, `saves`* |
| `"object_damage"` | ja | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `gone`? |
| `"slime_pieces"` | ja | `body`, `world`, `pieces` |
| `"armor_stand_death"` | ja | `entity`, `source`, `attacker`?, `direct`?, `drops`*, `xp`*, `gone`? |
| `"block_fall"` | ja | `world`, `pos`, `state`, `left` |
| `"player_effect_end"` | nei | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all` |
| `"player_effect_give"` | ja | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `source`?, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"player_effect_expire"` | ja | `player`, `effect`, `duration`, `amplifier`, `flags` |
| `"portal_use"` | ja | `entity`, `from`, `to`*, `entry`, `kind`?, `at`*?, `search_radius`*?, `creates`*?, `creation_radius`*?, `gateway_exact`?, `gateway_link`?, `gateway_destination`*? |
| `"portal_exit"` | nei | `entity`, `from`, `to`, `portal`, `destination`, `before`, `proposed`, `velocity`*? |
| `"entity_act"` | ja | `entity`, `world`, `act`, `other`?, `at`?, `word`*, `amount`*, `was`?, `data`*? |
| `"entity_go"` | ja | `entity`, `world`, `act`, `other`?, `at`?, `amount`* |
| `"piglin_barter"` | ja | `entity`, `world`, `item`, `items`* |
| `"vehicle_meet"` | ja | `entity`, `world`, `other`?, `pos`?, `motion`?, `boards` |
| `"mob_move"` | ja | `entity`, `world`, `from`, `to`*, `from_yaw`, `from_pitch`, `yaw`*, `pitch`* |
| `"mob_pickup"` | ja | `mob`, `entity`, `item`, `remaining`, `takes`* |
| `"mob_effect_end"` | ja | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all`, `gone`? |
| `"mob_effect_give"` | ja | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"mob_target"` | ja | `entity`, `target`*?, `was`?, `why`? |
| `"vehicle_tick"` | nei | `entity`, `world` |
| `"entity_track"` | ja | `player`, `entity`, `on`, `gone`? |
| `"equipment_change"` | nei | `entity`, `world`, `changes` |

`"entity_add"`, `"entity_left"`, `"vehicle_move"` og `"portal_touch"` utløses når ticken slutter, for det som skjedde i den. Entiteten i `"entity_left"` er borte da, så les `body`. I motsetning til `"entity_coming"` utløses `"entity_add"` også for det som lastes inn med chunken sin eller kommer fra en annen dimensjon.

Ved neste pluginbarriere sammenligner `"entity_target"` målet før den første endringen i mobbens tur med det nåværende målet. Er de like, utløses ingen hendelse. Avbrudd gjenoppretter det gamle målet hvis det fortsatt er tilgjengelig, ellers fjernes målet. Et angrep som allerede har skjedd, kan ikke angres.

Det som gjorde skaden, kan være borte når en hendelse nevner det: en snøball som traff, en eliksir som gikk i stykker, TNT som gikk av. Da finner kall ingenting for handlen, så les hva det var i `gone`.

`"player_lunge"` utløses når spydet til en spiller er i ferd med å dytte dem, etter det selve støtet gjorde og før det slites, gjør dem mer sultne eller høres. Et støt som ikke dytter noen, som med for lite mat, utløser den ikke, og det gjør heller ikke støtet til en mob.

`"entity_air"`, `"vehicle_move"`, `"portal_touch"` og `"player_exhaustion"` kan utløses hver tick for hver entitet de gjelder. Hold disse håndtererne raske.

`"entity_go"`, `"mob_move"`, `"vehicle_meet"` og `"vehicle_tick"` kan utløses hver tick for hver eneste mob eller hvert eneste fartøy, så abonner bare der du trenger dem. Alle unntatt den første utløses når ticken slutter, og det gjør også `"entity_track"`, `"equipment_change"` og `"player_statistic"`. Avbryter du en av disse, blir det som skjedde, gjort om, eller svaret gjelder fra neste tick.

`"entity_act"` dekker det mobber, spillere og andre entiteter gjør som ikke har en egen hendelse. `act` sier hva de gjør, og hva de andre feltene betyr, avhenger av den. Felt merket med `*` i denne tabellen kan endres.

| `act` | Hva som skjer | Felt |
| --- | --- | --- |
| `fall_in_love` | En spiller mater et dyr, og det er klart til å få unger. | `other`: spilleren. `amount`*: i hvor mange ticks. |
| `fertilize_egg` | En skilpadde, en frosk eller en snufser parer seg og skal legge egg. | `other`: partneren. `amount`*: erfaringen det gir. `data`: `breeder`, UUID-en til spilleren som matet den. |
| `go_home` | En skilpadde legger i vei til stranden der den legger egg. | |
| `dig` | En skilpadde begynner å grave et rede. | `at`: hvor. |
| `lay_eggs` | En skilpadde legger eggene sine. | `at`: hvor. `amount`*: hvor mange. |
| `regrow_wool` | En sau som har spist gress, får tilbake ullen. | |
| `dye` | En spiller farger en sau eller halsbåndet til et kjæledyr. | `other`: spilleren. `word`*: fargen. |
| `sit_down`, `stand_up` | Et kjæledyr, en rev eller en panda setter seg eller reiser seg. | |
| `tell_death` | Et kjæledyr døde, og eieren skal til å få beskjed. | `other`: eieren. `data`*: `message`, det de får beskjed om. |
| `enter_block` | En bie går inn i bikuben sin. | `at`: bikuben. |
| `change_career` | En bygding får et yrke eller mister det. | `word`*: yrket, `minecraft:none` når den mister det. |
| `restock_trade` | En bygding fyller på en byttehandel. | `data`: byttehandelen. |
| `get_angry` | En zombiepiglin blir sint. | `other`: på hvem. `amount`*: i hvor mange ticks. |
| `fall_asleep`, `wake_up` | En flaggermus sovner eller våkner. | |
| `shiver`, `warm_up` | En lavavandrer blir kald eller varm. | |
| `ready_potion`, `drink_potion` | En heks tar fram en eliksir eller har drukket den. | `data`*: eliksiren. |
| `throw_potion` | En heks kaster en eliksir. | `other`: på hvem. `data`*: eliksiren. |
| `notice_stare` | En endermann sjekker om en spiller stirrer på den. | `other`: spilleren. `amount`*: 1 hvis den bryr seg, ellers 0. |
| `escape` | En endermann har teleportert av seg selv. | `at`: hvor den var. `word`: hvorfor, en av `runaway`, `stare`, `indirect` og `critical_hit`. |
| `cast_spell` | En åndemaner eller en illusjonist kaster en trylleformel. | `word`: trylleformelen. |
| `ignite` | En spiller tenner en creeper. | `other`: spilleren. `amount`*: hvor mange ticks til den eksploderer. |
| `puff` | En kulefisk blåser seg opp eller krymper. | `amount`: hvor mye, fra 0 til 2. `was`: hvor mye før. |
| `choose_container` | En kobbergubbe velger en beholder å gå til. | `at`: beholderen. |
| `judge_item` | En kobbergubbe sjekker om gjenstanden den har, skal ned i en beholder. | `at`: beholderen. `data`: gjenstanden. `word`*: `yes` eller `no`. |
| `suspect` | En forvarer blir mer eller mindre sint på noen. | `other`: på hvem. `amount`*: hvor sint den er. `was`: hvor sint den var. |
| `appear` | En urvokter dukker opp på skjermen til en spiller. | `other`: spilleren. |
| `spring_trap` | Fellen til en skjeletthest går av. | |
| `phase` | Enderdragen går over i en annen fase. | `amount`*: nummeret på fasen. `was`: den forrige. |
| `load_crossbow` | En mob eller en spiller har ladd en armbrøst. | `word`: `mainhand` eller `offhand`. `amount`*: 0 lar dem beholde ammunisjonen. `data`: armbrøsten. |
| `pose` | En mob eller en spiller har skiftet stilling. Det kan ikke avbrytes. | `word`: stillingen. `amount`: nummeret på den. `was`: den forrige. |
| `stick_arrows` | Antallet piler som sitter fast i en mob eller en spiller, endrer seg. | `amount`*: hvor mange. `was`: hvor mange før. |
| `damage_item` | Noe en mob har på seg, blir slitt. | `word`: plassen. `amount`*: hvor mye. `data`: gjenstanden. |
| `ride_jump` | En hest eller en dromedar hopper med rytteren sin. | `other`: rytteren. `amount`: hvor kraftig. |
| `merge_orb` | En erfaringskule tar opp i seg en annen. | `other`: den andre kulen. |
| `explode` | Et fyrverkeri eksploderer. | `at`: hvor. |
| `name` | En spiller gir en entitet navn med en navnelapp. | `other`: entiteten. `data`*: `name`. `amount`*: 0 lar den forsvinne av seg selv likevel. |
| `lock_age` | En spiller hindrer et ungt dyr i å vokse opp, eller lar det vokse igjen. | `other`: dyret. `amount`: 1 eller 0. `word`: hånden. `data`: gjenstanden. |
| `change_frame` | En spiller legger noe i en ramme, snur det eller tar det ut. | `other`: rammen. `word`: `place`, `rotate` eller `remove`. `data`*: gjenstanden. |
| `smash` | En spiller treffer en entitet med en stridsklubbe etter et fall. | `other`: entiteten. `amount`*: 1 hvis det er et knuseangrep, ellers 0. `data`: stridsklubben. |
| `lower_shield` | Et slag setter skjoldet til en spiller ut av spill. | `other`: hvem som slo. `amount`*: i hvor mange ticks. |
| `ready_arrow` | En bue eller en armbrøst velger en pil spilleren har med seg. | `data`: pilen. Avbryter du, blir det den neste. |
| `reset_cooldown` | Angrepet til en spiller begynner å lades på nytt etter et slag. | `other`: hvem de slo. `amount`: hvor langt det var ladd, fra 0 til 1. |
| `wait_for_xp` | En spiller venter før de plukker opp neste kule. | `amount`*: hvor mange ticks. |
| `spectate`, `stop_spectating` | En tilskuer begynner eller slutter å se gjennom øynene til en entitet. | `other`: entiteten. |

`"entity_go"` er det samme for hvordan mobber beveger seg. `act` er `find_path` (`at` er hvor veien fører, `other` hvem den er ute etter), `jump`, eller det en slim gjør: `wander`, `swim`, `chase` (`other` er hvem) og `turn` (`amount`* er retningen i grader).

Noe av dette spør mobber om igjen og igjen, som et blikk, en trylleformel eller veien til en slim. Da gjelder svaret fra den neste ticken deres.

`"entity_coming"` utløses når en entitet kommer inn i en verden, før noen spiller ser den, og tidsnok til å endre den gjennom håndtaket. Avbryter du, kommer den ikke inn. En mob som skulle bli til en annen, forblir da som den er, og gjenstanden som ble brukt til å sette ut eller kaste entiteten, brukes ikke opp. Sett `spends` til false for å la spilleren beholde det de kaster. Det som er lagret eller generert med chunken sin, eller som kommer fra en annen dimensjon, utløser den ikke. Det kallet til en plugin setter ut med en gang, utløser den når kallet er ferdig. Da er det alt i verdenen, og avbryter du, tas det ut igjen.

`"mob_target"`, `"mob_pickup"`, `"entity_combust"`, `"entity_interact"`, `"creeper_charge"`, `"vehicle_damage"` og `"hanging_break"` utløses før det skjer, så alt forblir som det er når du avbryter. Det samme kan komme igjen med en gang: en mob som står i ild, brenner lenger for hvert tick, og en som ikke får ha et mål, leter etter et nytt. En spiller står i ilden i et sekund før de begynner å brenne, og `"entity_combust"` utløses først fra da av. Sørg for at disse behandlerne er raske.

`"entity_mount"` og `"entity_leash"` utløses både når det begynner, og når det slutter. Hindrer du en rytter i å gå av, blir den heller ikke teleportert. En spiller som dør, går av når den kommer tilbake. En mob som dør, en rytter som har mistet det den rir på, og et bånd som strekkes for langt, løsner uansett hva en behandler sier.

`"entity_knockback"` utløses før et slag eller en eksplosjon dytter en mob eller en spiller. Ett slag kan dytte to ganger, én gang for selve slaget og én gang for sprint eller en fortryllelse, og utløser den hver gang. Sett `push` for å endre det som legges til bevegelsen.

`"entity_damage"` utløses når en spiller eller en mob er i ferd med å bli skadet. Den er ikke immun mot treffet, og skjoldet, rustningen og ventetiden mellom skader har ikke gjort noe ennå. Avbryter du, er det som om treffet aldri kom: ingen skade, skyv, lyd eller ventetid. `amount` er det treffet gjør av skade før skjold og rustning. `knockback` er skyvet som følger med skaden, 0.4 eller 0, uten det ekstra skyvet fra en sprint, en enchantment eller en eksplosjon. Sett dem til et endelig tall, minst 0. `guards` er det skjoldet, rustningen, effektene og enchantmentene skal ta av `amount`. Sett `final` for å få trukket fra akkurat så mye i stedet. Et treff som ventetiden ignorerer, utløser den ikke, så det å stå i lava utløser den ikke hver tick. For et sterkere treff i ventetiden er `amount` bare det som overstiger forrige treff. Senere treff måles mot treffet slik det kom, uansett hva en behandler gjorde med det. Skade en plugin gir med `entity_damage`, utløser den også, og det gjør også skade fra en [live-instans](live-instance.md), men ikke hos instansens egen plugin. `/kill` og det å falle ut av verden utløser den også, så en behandler som avbryter alle treff, stopper også dem. `attacker` er entiteten som forårsaket treffet, for eksempel skytteren for en pil, og behandlere kan lese den. En pil ingen har skutt, er sin egen `attacker`. Feltet mangler når ingen forårsaket treffet, eller når den som gjorde det, er borte. Har en plugin registrert `invulnerability`, utløses den også i ventetiden når en spiller treffes, fordi registreringen avgjør det senere. Rustningsstativer, båter, gruvevogner, hengende entiteter, endekrystaller, items og egendefinerte entiteter utløser den ikke. En egendefinert entitet har sin egen [`hurt`-callback](registries.md). Vil du endre rustning, skjold eller ventetiden, tar du rollen som [`"combat"`-leverandør](providers.md#combat).

Et treff fra `entity_damage_with` har også `context_owner`, plugin-ID-en serveren setter, og `context`, pluginens sammensatte NBT-tagg. Alle lyttere kan lese begge. De kan ikke endres og følger ikke med til neste treff.

`"entity_death"` utløses når en mob er i ferd med å dø. `killer` er spilleren som skadet den i løpet av de siste 100 tickene, og `weapon` er det spilleren holdt i hånden da moben døde. `source`, `attacker` og `direct` betyr det samme som i `"player_death"`. Endrer du `drops` og `xp`, endrer du hva som slippes. Serveren kan sende sin egen dødsmelding, for eksempel den eieren av et kjæledyr får, før eller etter denne hendelsen, så ikke regn med rekkefølgen. Når en spiller dør, utløses `"player_death"` i stedet. Avbryter du hendelsen, lever moben videre med `revive` i helse, og ingenting slippes, men den som drepte moben, har alt fått æren, og en raider har forlatt raidet sitt. `sound` er det som høres av døden, og ingenting høres når du avbryter den. Før et dødsfall spør `"player_totem"` eller `"mob_totem"` om en Totem of Undying redder dem. Sett `saves` til true for å redde dem uten et totem. Bare en plugin med `api_version` 1.193 eller nyere, eller en som er laget av en Java-plugin, kan avbryte hendelsen. Andre får `denied`.

To par med hendelser forteller om det som kommer og går:

- `"entity_spawn"`: Noe nytt er på vei inn, og er ikke der ennå. Bruk den til å holde ting ute.
- `"entity_coming"`: Samme øyeblikk, men du kan bruke entiteten som enhver annen, og du får vite hvem som plasserte, kastet eller slapp den. Bruk den hvis du trenger det.
- `"entity_remove"`: Noe er borte for godt. Bruk den til å rydde opp etter en entitet.
- `"entity_left"`: Noe forlot verdenen sin på en eller annen måte, også når det ble lastet ut eller dro til en annen verden, med de lagrede dataene. Bruk den hvis du tar vare på noe for hver entitet som er lastet inn.

`"player_natural_spawning"` kjøres i `RegionCtx` høyst én gang per tikk for hver spiller som ikke er tilskuer, før naturlig spawning, og bare når en type mob er under grensen sin. Sett `radius` til et heltall fra 0 til 8 (standard 8). En gruppe kan begynne i en tillatt chunk dersom midten er mindre enn `16 * radius` blokker unna minst én deltaker i vannrett retning. Avbrudd eller null fjerner bare denne spillerens bidrag for dette tikket. Grupper kan krysse grensen. Mobgrenser, minsteavstand til spillere, bebodd tid, spesielle spawnere og spawnerblokker forblir uendret. Les `radius` i stedet for å gå ut fra 8, for en senere versjon kan starte med en annen verdi. En behandler som feiler, eller som serveren hopper over fordi pluginen har brukt opp tiden sin, lar radien stå slik behandlerne før den satte den. En spiller som er i ferd med å koble fra, blir ikke spurt og teller med standardradien.

`"entity_construct"` utløses for snø-, jern- og kobbergolemer og withere når vernet tillater endringer i mønsteret. Les `entity` med `entity_snapshot`. Hver posisjon i `blocks` har sin kjøretids-ID for blokktilstanden på samme indeks i `states`. Listen går nedover hver kolonne i mønsteret og tar med steder som må være luft. Posisjoner i en annen region gir ingen ekstra tilgang. Avbryter du, blir blokkene stående og `"entity_spawn"` utløses ikke. Ellers kan denne hendelsen fortsatt avvise den samme entiteten før noen blokker fjernes. Under hendelsen kan den nye entiteten bare leses med `entity_snapshot`. Kall som endrer den, leser NBT-en eller leter etter den i et område, gir `unsupported`. Hendelsen utløses ikke når et kall fra en live-instans fullfører mønsteret.

`"entity_spawn"` utløses før en entitet kommer inn i en verden, uansett hva den kommer av: en mob, noe som slippes, en pil, en båt, en fallende blokk eller et lyn. `reason` er en [`SpawnReason`](api/types.md#spawnreason). Entiteten er ikke der ennå: Bare hendelsens handlere kan lese den, med `entity_snapshot`, og `entities_in_box` finner den ikke. De kan endre den som en hvilken som helst annen, og det gjøres når den er på plass. For en fallende blokk, TNT, en golem eller en wither returnerer `entities_in_box` `unsupported`. Et ridedyr og rytteren utløser hver sin. Den utløses ikke for spillere, for det som kommer tilbake med en lagret chunk eller en spiller, eller for det som går gjennom en portal. Den utløses heller ikke under et kall fra en [live-instans](live-instance.md) eller for en chunk som et plugin-kall laster inn.

Fra 1.114 kan du lese det valgfrie feltet `orb_source` med `let source: u32? = e.get("orb_source")`. Den skrivebeskyttede verdien [`OrbSource`](api/types.md#orbsource) viser om en ny erfaringskule kommer fra en flaske (`bottle`), handel (`trade`), avl (`breeding`) eller en fiskefangst (`fishing`). `reason` er uendret. Ellers mangler feltet, også for tilkalte kuler og belønninger av ukjent opphav. Avbryter du hendelsen, hindrer du bare denne kulen i å dukke opp. En belønning som legges direkte til en eksisterende kule, utløser ingen slik hendelse. Senere versjoner kan legge til flere kilder og sette feltet for flere kuler, for eksempel fra dødsfall og utvunnede blokker. Regn et manglende felt eller en ukjent verdi som ukjent.

Avbryter du, kommer ikke entiteten. Det den kom av, gis ikke tilbake: egget, båten eller pilen er brukt opp, foreldrene har fått avlet, en spawner venter så lenge den pleier, og det som ble sluppet, også erfaring, går tapt. Vil du endre hva som slippes, bruker du `"item_drop"` og `drops` i `"block_break"` og `"entity_death"`. Det entiteten skulle blitt til av, blir værende: En mob som var i ferd med å bli til en annen, forblir som den er og begynner ventetiden på nytt, og blokkene til en fallende blokk, TNT, en golem eller en wither blir stående. `/summon` mislykkes. `unstable` TNT som en spiller knuser, er borte uansett, en piglin slipper likevel det den bærer, og en avvist plyndrer regnes som slått.

Fra og med 1.91 har `"entity_spawn"` med `parent` når en shulker deler seg. Senere versjoner kan ta det med for andre entiteter også, så sjekk typen til entiteten. Den nye shulkeren har fortsatt årsaken `breeding`. Hvis du avbryter, blir originalen der den teleporterte seg til. Du trenger fortsatt tilgang til regionen dens for å lese om den.

`"entity_tame"`, `"entity_breed"`, `"entity_shear"` og `"entity_convert"` (1.184) spør før et vesen får en eier, får unger, mister noe til en saks eller blir til en annen art. Vanilla har bestemt seg da, og ingenting av det er gjort ennå. Ingen felter kan endres. Dette er igjen når du avbryter:

- `"entity_tame"`: et mislykket forsøk. Maten er brukt opp, og en hest som ris, kaster av spilleren.
- `"entity_breed"`: ingen unge, egg, erfaring eller fremskritt. Dyr er ikke lenger forelsket og kan mates igjen med en gang. Landsbyboere oppfører seg som om ingen seng var ledig.
- `"entity_shear"`: vesenet og saksen som de var. En utskyter klikker slik den gjør når den mislykkes.
- `"entity_convert"`: vesenet som det er. En ventetid som gikk ut, som for en zombie under vann, starter helt på nytt. En landsbyboer som drepes av en zombie, dør, og lynet skader en gris eller en landsbyboer.

Handlingen faller også bort hvis en handler fjerner eller flytter vesenet eller den andre forelderen, eller endrer utstyret dens. Når en spiller mater eller klipper, gjelder det samme for gjenstanden i hånden, den valgte hurtigplassen, menyen, verdenen, spillmodusen og posisjonen, og da blir maten igjen. Disse to går av klientens budsjett og regnes som avbrutt hvis handleren din hoppes over på grunn av det. Ungen eller det nye vesenet går deretter gjennom `"entity_spawn"`. Avbryter du bare den, blir foreldrene som om de hadde fått ungen. En soppku utløser `"entity_shear"` og så `"entity_convert"` før noe faller. Det plugins gjør selv, utløser ingen av dem.

`"phantom_spawn"` (1.91) spør om hvert medlem av en gruppe som skyldes søvnmangel, før noen av dem opprettes. `player` viser hvilken spiller som ikke har sovet på lenge. Alle deler samme `pos`. `index` starter på null, og `count` beholder den opprinnelige gruppestørrelsen. Avbryt for å hoppe over ett medlem. Setter du også `abort_group` til `true`, hopper serveren over resten av denne gruppen. De andre spillerne får fortsatt sin tur. Hvert fantom som opprettes, utløser fortsatt `"entity_spawn"` med årsak `natural`. Hvis en `spawning`-leverandør svarer for `minecraft:phantom`, lager den sin egen gruppe, og da kjøres ikke `"phantom_spawn"`.

En entitet som en handler spawner, utløser også hendelsen. Det handlere for en hvilken som helst hendelse ber om på grunn av den, venter til neste tick, som utfører høyst 256 slike i hver verden. Handlere som spawner noe hver gang noe spawner, holder dermed ikke igjen en tick. Etter 16 på rad, eller når 4096 venter, hoppes resten over og logges. Det som skjer av seg selv i en senere tick, som sand som faller, teller på nytt. Det gjør også det en handler for `"entity_remove"` spawner, så begrens det selv.

`"entity_remove"` utløses når en entitet er borte for godt. `reason` er `killed` når den ble drept, også av `/kill`, og `discarded` for alt annet, for eksempel en mob som despawnet, en gjenstand som ble plukket opp, eller en mob som ble til en annen. Den utløses etter mobenes turer i ticken, og bare handlerne kan fortsatt lese entiteten, slik den var da den forsvant. Den utløses ikke for spillere, for det som lastes ut med chunken eller spilleren sin, eller for det som går gjennom en portal.

`"explosion"` utløses før en eksplosjon ødelegger blokker og skader entiteter. Ta blokker ut av `blocks` for å spare dem; de du legger til, ignoreres. Endrer du `power`, regnes blokkene ut på nytt, og `blocks` ignoreres. Avbryter du den, stoppes alt, også lyden. En eksplosjon som ødelegger så mange blokker at hendelsen ikke får plass i 1 MiB, eller i NBT-dekoderens grense på 2 MiB, skjer ikke så lenge en plugin lytter. `cause` følger numrene i [`world_guards_set`](api/world.md#world_guards_set), som holder eksplosjoner unna et sted uten et kall.

`"falling_block_land"` utløses når en fallende blokk legger seg, eller når den blir til et item. I det siste tilfellet er `dropped` sann. `state` er blokken som falt. Den fallende entiteten kan fortsatt leses i håndtereren. En landing som utsettes til en senere tick, eller en blokk som har falt for lenge, utløser ikke hendelsen.

Ved neste spillerbarriere melder `player_action` om fullførte handlinger i rekkefølge, opptil 64 per spiller. Avbryt den opprinnelige handlingen for å hindre den. Mål-ID-en er midlertidig og lokal for verdenen. Omlasting, død, reise, frakobling og tidsgrenser kan gi tapte hendelser. Unngå doble belønninger. Filtrer nøklene med `item_triggers.Filter.Action`. Hvert prosjektil og hver stabel med fiskebytte telles separat.

- `sprint_start`, `sprint_stop`, `sneak_start`, `sneak_stop`, `swim_start`, `swim_stop`, `glide_start`, `glide_stop`, `jump`, `mount`, `dismount`
- `projectile_release`, `riptide`, `shield_block`, `shield_push`, `shield_break`, `shield_disable`
- `fishing_cast`, `fishing_empty`, `fishing_ground`, `fishing_hook_item`, `fishing_hook_entity`, `fishing_loot`, `fishing_no_loot`
- `bucket_fill`, `bucket_empty`, `bucket_capture`, `bucket_milk`, `bucket_evaporate`, `plate_press`, `fertilize`, `brush_complete`, `mending`

Bruk `block_placed` for å finne hovedblokken etter vellykket plassering. Tilstanden kan avvike fra itemet. `piston_committed` gir parallelle lister med startposisjoner, mål og tilstander når flyttingen starter. Bruk `block_instances.Blocks` for å flytte oppføringene samlet og bekrefte dem etter kontroll av målet. Forkast ved fjerning, utlasting, eierskifte eller hull i hendelsene. Mellomlageret beviser ikke eierskap ved erstatning med samme tilstand.

Bruk `BlockIdentity` for å lagre et serienummer i en egen blokkenhet. Velg helst en type uten synkronisering. Bekreft med `read` i et senere kall etter `initialize`. En vanlig erstatning mangler nummeret. En sikkerhetskopi eller kommando kan gjenopprette det. Kontroller eierskap separat.

Bruk `progression.Track` med en stabil nøkkel og stigende kumulative grenser for lagret spillerprogresjon. Send revisjonen fra `read` til `change`. Gjentatte revisjoner og overtrekk avvises. `unlocked` viser bare nye nivåer. Unngå doble belønninger ved nye forsøk.

`"entity_heal"` utløses når en skadet spiller eller mob er i ferd med å få tilbake helse. `reason` er `eating` for mat, metthet og det en spiller gir en mob, for eksempel jernbarren til en jerngolem, `peaceful` for vanskelighetsgraden Fredelig, `regen` for Regenerering og for en mob som får tilbake helse av seg selv, for eksempel en wither, en allay, en hest eller en happy ghast, `magic` for øyeblikkelig helse, eller `wither` når en witherskalle den skjøt, dreper noe. Sett `amount` til et endelig antall helsepoeng, minst 0. Helsen stopper fortsatt ved maksimum. Avbryter du, stoppes bare helbredelsen: Drikken eller maten brukes likevel opp, og naturlig helbredelse koster fortsatt metthet eller mat. Endringer en behandler ber om, gjennomføres etter det pågående steget. En plugins eget kall til `entity_heal` og spillere og mober med full helse utløser den ikke. Det gjør heller ikke rustningsstativer eller en enderdrage som krystallene helbreder. Handlingen `heal` utløser den for de andre pluginene, med `plugin` som `reason` når pluginen ikke oppgir noen.

Fra 1.111 kan du lese `HealSource` med `e.get<u32>("source")`. Verdien kan ikke endres. Når `reason` er `regen`, skiller den mellom regenereringseffekten (`regeneration`), en mob som får helse tilbake av seg selv (`passive`), og en wither som dukker opp (`wither_spawn`). For `eating` betyr `food` at spilleren selv får helse tilbake, og `interaction` at spilleren mater eller reparerer en mob. Eldre verter utelater `source`. Senere versjoner kan legge til flere, så gå etter `reason` for verdier du ikke kjenner.

`"entity_land"` kjøres én gang ved positiv fallavstand før blokken reagerer, også på egne blokker. Endre `distance` for å justere avstanden blokken og fallskaden bruker. Ved null kan blokken fortsatt reagere. Avbryt for å hindre reaksjonen og skaden. Landingen, bevegelsen, støvet og vibrasjonen i bakken blir som før. En passasjer som bare deler skaden, utløser ingen ny hendelse. Andre endringer behandleren ber om, skjer etter landingen, så avbryt for å stoppe reaksjonen. Behandleren kan ikke lese NBT-en til en mobb: `entity_nbt_read` returnerer `unsupported`. Uten et entitetsfilter får den alle levende typer. Hver mobbtype den får, holder mobber på hovedtråden til serveren, så ta bare med typene du trenger. Et filter med bare spillere koster ikke mobbene noe.

`"mob_block_contact"` kjøres før en blokk i grunnspillet kan påvirke en mobb, selv når mobben er immun. Det gjelder ild, tente bål, kaktuser, gryter med innhold, spindelvev, puddersnø, honningblokker, boblesøyler, søtbærbusker, witherroser og øyeblomster. Senere versjoner kan legge til flere blokker i listen.

Serveren utløser hendelsen for én blokk om gangen. Hvis den første kaktusen dreper mobben, utløses ikke hendelsen for den neste kaktusen. Avbryt for å hoppe over virkningen av denne blokken denne gangen. Berører en gris to ildblokker og du avbryter den ene, kan den andre fortsatt brenne den. Et stempel kan skyve den gjennom den samme blokken igjen i samme tikk.

Hvis serveren hopper over en håndterer fordi pluginen har brukt opp budsjettet sitt, virker blokken fortsatt med mindre en annen håndterer avbryter hendelsen. Væsker, nullstilling av fallavstand, landinger, signaler og portaler følger sine egne regler.

`filter` velger mobben. Bare typene som passer må kjøre på serverens hovedtråd for denne hendelsen. Ett eneste abonnement uten filter gjør at serveren behandler alle mobber på hovedtråden. Les øyeblikksbildet med `entity_snapshot`. Mens mobben har tur, gir `entity_nbt_read` svaret `unsupported` og andre endringer venter til turen er slutt.

`"projectile_hit"` utløses når en pil, en trefork, et kastet item, en ildkule, en vindkule, en shulkerkule, lamaspytt, en fiskedupp eller en fyrverkerirakett treffer en entitet eller en blokk, før treffet får noen virkning. `entity` er det som ble truffet, og kan være en spiller. For enderdragen er det dragen selv, uansett hvilken del som treffes. Ellers er `pos` blokken. Avbryter du et treff på en entitet, flyr prosjektilet videre og treffer ikke den entiteten igjen. Avbryter du et treff på en blokk, forblir blokken som den er. Et kastet item, en ildkule, en shulkerkule eller spytt forsvinner da uten virkning, en pil, trefork eller dupp stopper der likevel, og en rakett flyr videre. Når en plugin laget for Paper avbryter det, som en konvertert, er det bare blokken som forblir som den er, og prosjektilet virker som alltid. En pil som treffer flere entiteter, utløser hendelsen for hver av dem. En dupp som ligger på en blokk, eller en rakett som presses mot en, utløser den hver tick. World border utløser den ikke. Det en håndterer endrer i verdenen, endres etter treffet. Det en plugin laget for Paper gjør der med entiteter og spillere, skjer før treffet, så en entitet den fjerner, tar ikke skade. Det den gjør med prosjektilet, skjer etterpå.

`"dragon_cloud"` (1.133) Pusten til en drage eller en ildkule fra en drage er i ferd med å danne en sky. Avbryter du, uteblir skyen og, for en ildkule, partikkeleffekten ved treff. Etterpå kan `entity_spawn` fortsatt avvise skyen. Les av midtpunktet til `entity` med `entity_snapshot` i skyens region. Når `cause` er `breath`, er `source` den sittende dragen. For `fireball` kan du sammenligne `source` med `projectile` i `"projectile_hit"`. Treffet har allerede skjedd, og ildkulen kan være borte. Å avbryte skyen endrer verken treffet eller at ildkulen fjernes.

Bare ildkuler oppgir `targets`. Listen viser opptil 1024 kandidater til midtpunktet i søkerekkefølge og kan være tom. Den første som er nærmere enn fire blokker, avgjør midtpunktet selv når `more` viser at listen er forkortet. Handlene gir ikke tilgang til andre regioner. Skyen gir effekter først senere.

`"projectile_enter_liquid"` melder at et av prosjektilene `"projectile_hit"` gjelder for, har gått inn i vann eller lava. Finn samme `projectile` i `"projectile_fired"` for å se hvilken gjenstand som ble brukt. Den kommer før et treff på slutten av samme bevegelse, men en fiskedupp og lamaspytt treffer først. En dupp som flyter, utløser den ikke på nytt, og det gjør heller ikke et prosjektil som bare følger det det sitter fast i. Det meldes ingenting for et prosjektil som alt er borte, for eksempel en rakett som eksploderte i samme tick. Det en håndterer endrer i verdenen, endres etter treffet. Kallet hoppes over hvis plugins ikke har tid igjen i den ticken.

`"fishing_hook_state"` kjøres i regionen til kroken like før tilstanden endres. Knytt `hook` til `projectile` i `"projectile_fired"`. Les `before` og `after` som `FishingHookState`. En krok i lufta (`flying`) får tilstanden `hooked` når den fester seg i en entitet, eller `bobbing` når den treffer vann. Når den slipper taket i entiteten, er den i lufta igjen. `player` finnes bare hvis spilleren som fisker, fortsatt er i samme verden. Det kommer ikke noe varsel når kroken kastes ut, sveives inn eller blir liggende og flyte. Alle feltene er skrivebeskyttet, og endringen kan ikke avbrytes. Kallet hoppes over hvis plugins ikke har tid igjen i den ticken, og endringen meldes ikke på nytt.

`"fishing_hook_progress"` varsler om endringer mens `hook` flyter i vannet. Les `phase` som `FishingHookProgress`. Ved `lured` nærmer en fisk seg, ved `bite` kan spilleren sveive den inn, og ved `missed` har fisken sluppet taket. `ticks` er den nye telleren, 20 til 80 ved `lured`, 20 til 40 ved `bite` og null ved `missed`. Regn og tak kan endre hvor fort fisken nærmer seg. Tellerne stanser utenfor vannet. Regionen til kroken får ett skrivebeskyttet varsel per endring, med `player` bare hvis fiskeren fortsatt er i samme verden. Å sveive inn eller fjerne kroken utløser ikke `missed`. Senere versjoner kan legge til faser, så ignorer verdier du ikke kjenner.

`"thrown_egg_hatch"` (API 1.127) utløses én gang etter at et kastet egg har truffet noe, også for et egg fra en dispenser og når trekningen ga null. Den utløses ikke hvis treffet avbrytes eller en blokk tar opp egget. Egg som klekkes som blokker, som skilpadde- og snifferegg, er ikke med. Kall `entity_snapshot` med `projectile` for egget slik det var da det traff. `shooter` kan mangle. `rolled` er hvor mange kyllinger egget trakk, fra 0 til 4. Med `world_write` kan du sette `count` fra 0 til 4, også når trekningen ga null, og `kind` til en mobtype som kan tilkalles der. Mobene er unger hvis typen har en alder. Avbryter du, klekkes ingenting. Hver mob trenger fortsatt plass og går gjennom `"entity_spawn"` med `SPAWN_REASON_OTHER` som `reason`.

Avbryt `"projectile_prepare"` for å stoppe hele salven før spilleren bruker ammunisjon eller holdbarhet. Hvis serveren hopper over en sjekk som et programtillegg abonnerer på, avviser den også bruken. For en armbrøst er `phase` lik `load` før ammunisjonen tas og `launch` før skuddet går. Alle andre prosjektiler bruker `launch`. Avbryter du `launch`, forblir armbrøsten ladd. Bare buer oppgir skuddstyrken i `power`, fra 0,1 til 1. Et enderøye spør før det leter etter en festning, også når det ikke finner noen. Å sveive inn snøret og å bruke Riptide utløser ikke hendelsen.

`"projectile_fired"` melder fra om hvert prosjektil verden godtar før fortryllelsene ved opprettelsen virker. Sammenlign `projectile` i `"projectile_hit"`. Begge hendelsene gjelder bare spilleres handlinger, også kastede treforker, håndavfyrte raketter og enderøyne.

Alle prosjektilene i en salve har samme positive nummer `shot` på spillerens gjeldende forbindelse. `index` starter på 0, også ved enkeltskudd. Avbrutte og avviste prosjektiler gir hull i rekken. Meldingen kan utebli hvis spillerens budsjett er brukt opp eller hendelsen er for stor. Ikke bruk meldingene til å telle ammunisjon.

Begge hendelsene oppgir hånden i `hand` og hele stabelen før bruk i `item`, inkludert egendefinerte data og hele ladningen i armbrøsten. Ved kast er det gjenstanden i hånden. Når `ammo` er med, inneholder feltet den valgte stabelen før uttak, det første ladde prosjektilet før armbrøsten avfyres, eller den faktiske pilen eller raketten som ble skutt ut. Bruk `Filter.Weapon` for gjenstanden i hånden og `Filter.Stack` for egen ammunisjon. I begge tilbakekall gir `inventory_set` på spilleren `STATUS_CONFLICT`. Dette gjelder også tjenester og egendefinerte hendelser som en av de to behandlerne kaller.

`"projectile_launch"` utløses før en spiller skyter en pil, avfyrer en rakett med armbrøst, kaster en trylledrikk, en enderperle, en snøball, en iskule, et egg, en erfaringsflaske eller en vindkule, eller kaster ut en fiskekrok. Du kan avbryte hvert skudd for seg. Da dukker ikke prosjektilet opp, og fortryllelsene som ellers ville virket i det øyeblikket, aktiveres ikke. Bruken av itemet teller fortsatt, inkludert forbruk av itemet og slitasje på våpenet. For en bue eller armbrøst kommer `"entity_shoot"` først. Avbryter du den hendelsen, flyr ikke prosjektilet og våpenet slites ikke. Da følger verken `"projectile_launch"` eller `"projectile_fired"`.

Når spilleren kaster ut snøret, angir `fishing_max_distance` hvor langt kroken kan være fra eieren, i blokker. Startverdien er 32. En handler kan bare endre den ved utkast, til over 0 og opptil 512, og kan ikke slette den. Ved grensen sitter kroken fortsatt på. Avstanden kontrolleres igjen ved neste tick eller når snøret sveives inn. Klienter viser en krok bare innenfor omtrent 64 blokker fra spilleren, og snøret ryker når chunken kroken er i, lastes ut. For et lengre snøre må den chunken holdes lastet.

`shooter` er spillerens entitetshandle. Handlet `projectile` har ikke noe øyeblikksbilde før entiteten kommer inn i verdenen. En fiskekrok har ikke `item`. `velocity` kan endres, målt i blokker per tick, hver del fra -10 til 10, og fra og med API 1.78 også `fishing_max_distance`. Kastede treforker, enderøyne, skudd fra mobs, dispensere, raketter brukt for hånd, tilkalling, overføring og innlasting av entiteter utløser ikke hendelsen.

De vanlige tidsbudsjettene for klienter gjelder. Hvis et budsjett er brukt opp og en behandler som kunne avbrutt skuddet, blir hoppet over, kan serveren stoppe skuddet. Bruken av itemet teller fortsatt. Under denne hendelsen returnerer `inventory_set` verdien `STATUS_CONFLICT` for inventaret til spilleren i hendelsen. Planlegg endringer i inventaret til etter at handlingen er fullført.

`"portal_use"` utløses én gang når en spiller eller en annen entitet er i ferd med å gå gjennom en Nether-portal, en Ende-portal eller en Ende-port, eller når en spiller klikker på en i spectator. Det skjer før utgangen bygges, så avbryter du, blir det verken laget portal, plattform i Enden eller utgang fra porten. Avbrytes en spiller som gikk inn i portalen, må spilleren gå ut igjen og vente 10 tick før et nytt forsøk. Andre entiteter må holde seg utenfor i 300 tick, båter, gruvevogner og mobs som en spiller rir på, i 10, og prosjektiler i 2. Det som rir på en entitet, blir med uten en egen hendelse, også spillere. Vil du sende spilleren et annet sted, avbryter du og kaller `player_teleport`, som avslutter turen. For en annen entitet avbryter du og kaller `entity_teleport`. Bruk `"player_teleport"` med årsaken `portal` når du trenger den nøyaktige utgangen. Rulleteksten og turer som gamerulen `allow_entering_nether_using_portals` stopper, utløser den ikke.

En behandler kan også endre `to` og `at` når en spiller eller en annen entitet går gjennom en Nether-portal, og når en spiller går gjennom en Ende-portal. En Nether-portal leter da etter en utgang der, og en Ende-portal sender spilleren til akkurat det stedet. Ellers svarer endringen `denied`. En entitet som ikke er en spiller, kan ikke ledes innenfor verdenen den er i, og blir der den er.

Fra API 1.115 er `entry` (en `BlockPos`) portalblokken i `from` som startet reisen. For en tilskuer er det blokken de klikket på.

Fra API 1.125 har en reise gjennom en End-port tre felt til. `gateway_exact` sier om porten fører rett til den lagrede utgangsblokken, og `gateway_link` er den blokken, hvis den finnes. Uten `gateway_exact` kan den reisende lande i nærheten. Med `world_write` kan du sette `gateway_destination` til de nøyaktige koordinatene i samme verden der denne reisen skal ende. Serveren leter da ikke etter og bygger ingen utgang, og koblingen blir stående. Stedet må være i samme region som reisen, ellers gir kallet `out_of_region`, og i en chunk som er lastet med entitetene sine, ellers `not_found`. For et sted lenger unna avbryter du og kaller `player_teleport` eller `entity_teleport`. Fjern feltet for vanlig landing. Avbrudd har fortsatt forrang, og for spillere følger `player_teleport` som vanlig.

Fra API 1.164 utløses `"portal_exit"` én gang for entiteten som går gjennom en Nether-portal, en Ende-portal eller en Ende-port. Det skjer etter `"portal_use"` og eventuelle endringer i `"player_teleport"`, når serveren har beregnet landingsstedet og hastigheten, før den tar dem i bruk. Reisen kan fortsatt mislykkes. Passasjerer, entiteter som følger etter, og spillere som ser på, får ingen egen hendelse. Kommandoer og den senere teleporteringen av eieren av en enderperle, utløser den heller ikke.

`entity` er entiteten som reiser fra `from`. Filteret velger denne entiteten. Alt annet enn spillere leser du med `entity_snapshot`. NBT-en kan ikke leses her, og på vei til en annen verden gir de andre kallene `stale_handle`. Bruk `portal_use` for å lese eller endre selve entiteten. Det som rir på den, er fortsatt i `from`. `portal` beholder den opprinnelige ruten (`nether`, `end` eller `gateway`). `to` og `destination` gir endelig verden og koordinater. `before` er bevegelsen som brukes i beregningen. For en spiller bruker serveren den siste bevegelsen den kjenner til. Et kjøretøy kan bruke førerens bevegelse. Den kan avvike fra den lagrede hastigheten. `proposed` er den vanlige absolutte hastigheten etter en eventuell dreining eller nullstilling. Den kan være utenfor det `velocity` godtar.

Med `world_write` kan du angi `velocity` for denne reisen i blokker per tick. Hver komponent må være endelig og ligge mellom -10 og 10, med begge grensene inkludert. Feltet mangler i utgangspunktet. Selv om du bruker verdien i `proposed`, blir hastigheten absolutt. Fjerner du feltet, beholder serveren og klienten den vanlige bevegelsen med de relative flaggene. Hendelsen kan ikke avbrytes. Avbryt `portal_use` for å stoppe reisen før utgangen bygges. Hastigheten gjelder bare i overgangsøyeblikket. Entiteter som må stå stille, har fortsatt den begrensningen. Fysikken kan endre hastigheten etterpå.

Treff, skader, helbredelser og entiteters turer utløses på serverens tråd, én om gangen. Innenfor en region kommer de i den rekkefølgen entitetene tikker. Ikke stol på rekkefølgen mellom regioner.

Behandlere for `"entity_damage"` og `"entity_heal"` kjører midt i ticken, så trege behandlere gjør den lengre. I en mobs tur leser behandlere spillere slik de var da ticken begynte, men inventarene og NBT-en deres og de andre entitetene i verdenen slik de er nå. Den NBT-en har ikke med det en spiller rir på, eller enderperlene deres. Moben er den eneste de kan lese NBT for. Det en behandler endrer, endres etter turen. Fram til da ser andre behandlere endringen i inventaret til en spiller, men ikke i NBT-en. Spilleren som blir truffet, har det en behandler gir dem, i resten av treffet, så en totem i hånden redder dem.

`"entity_effect_tick"` utløses like før en aktiv effekt virker på en spiller, en mobb eller et rustningsstativ, også når virkningen ikke endrer noe, som helbredelse ved full helse. `regeneration`, `poison` og `wither` virker med sine faste mellomrom. `hunger`, `absorption`, `bad_omen` og `freezing` virker hvert tick, og `raid_omen` én gang, når det er ett tick igjen. `instant_health`, `instant_damage` og `saturation` virker hvert tick så lenge de er aktive. Andre effekter utløser aldri hendelsen, og det gjør heller ikke den umiddelbare dosen fra en eliksir. Avbryt for å stoppe virkningen. Tiden fortsetter å gå, så effekten kan utløpe eller gi plass til en svakere effekt. Uten virkningen blir `absorption` værende etter at hjertene er brukt opp, `bad_omen` blir ikke til `raid_omen`, og `raid_omen` slutter uten et raid. `duration` er antall tick som gjenstår før virkningen, eller -1 hvis effekten mangler tidsgrense. `player` finnes bare for spillere. Andre endringer behandleren ber om, skjer etter virkningen. I turen til en mobb leser behandlere spillerne slik de var da ticket begynte. Behandleren kan ikke lese NBT-en til et rustningsstativ: `entity_nbt_read` returnerer `unsupported`. Hold behandlerne korte. Uten et entitetsfilter får den alle levende typer. Hver mobbtype den får, holder mobber på hovedtråden til serveren, så ta bare med typene du trenger. Et filter med bare spillere koster ikke mobbene noe.

`"effect_apply"` utløses én gang per effekt og mottaker når et item forbrukes, ved kasteeliksirer, ved effektskyer (også fra vedvarende eliksirer) og når en pil med effekt treffer en spiller eller en mob. `cause` er `drink`, `consume`, `splash`, `cloud` eller `arrow`. `potion` skiller `minecraft:swiftness`, `minecraft:long_swiftness` og `minecraft:strong_swiftness`, selv om alle gir fart. En tilpasset blanding kan mangle grunneliksir. For doser av typen `cloud` identifiserer `cloud_uuid` skyen og `source_uuid` eieren hvis den er kjent. Registrer sky, mål og effekt sammen for å gi en bonus bare én gang per sky. Flere skyer kan ha samme eier.

`"player_effect_removed"` utløses når en effekt på en spiller tar slutt, enten fordi det siste laget utløp, eller fordi en kommando eller et item fjernet den. Hendelsen kommer ved neste plugin-barriere, i samme rekkefølge som pakkene, og kan ikke avbrytes. Når et skjult lag tar over, er effekten fortsatt aktiv. Stille nullstilling etter død og frakobling gir ingen hendelse. Sjekk `active_again` før du stopper en tidtaker hvis samme effekt kan ha blitt gitt på nytt.

`"player_effect_end"` forteller det samme med hva effekten hadde igjen og hvorfor den er borte, og om effekter som forsvinner når en spiller dør.

Bruk `"player_effect_give"` til å verne spillere mot effekter fra et beacon, en kommando eller et vesen. Et beacon og en conduit gir sine om og om igjen til alle de når, og en skilpaddehjelm på hvert tick, så hold håndtereren kort. Med `"player_effect_expire"` kan du beholde en effekt som har løpt ut. For mobber og rustningsstativer kommer `"mob_effect_give"` før en kommando gir dem en effekt, og `"mob_effect_end"` før en løper ut eller en kommando tar den, og når de dør med den.

Ved `"player_equipment_changed"` beregner du bonusene på nytt fra `after`, også når `initial` er sann. Utelatte plasser er tomme. Hvis `unavailable` er sann, forkaster du mellomlagrede bonuser og venter på et nytt øyeblikksbilde. Med `world_write` kan du kalle `ctx.player_equipment_effects(player, revision, rows)` i samme håndterer. Hvis hjelmen i `head` oppfyller kravene, koder du `{"minecraft:night_vision":0}` som en sammensatt NBT-tagg. Send hele settet med opptil åtte støttede effekter eller en tom tagg for å fjerne dem. Vanlige effekter av samme type har forrang.

Bruk `calcite.item_stats` for å summere bidrag fra opptil 64 kilder per egenskap. Gi hver plass og settbonus sin egen nøkkel. Pluginen bruker resultatet uten å opprette nye vanilla-attributter. For andre handlinger gir `calcite.item_triggers.first_trigger` indeksen til den første regelen som passer i én hendelse. Funksjonen utfører ingen handling og slår ikke sammen hendelser.

Tell deler i ulike plasser med `calcite.equipment.set_count`. Samle bonuser med `Bonuses.offer` og kall `apply` én gang. Etter et utelatt kall kan du få et nytt startbilde. Bygg opp tilstanden uten å gi belønninger. Bruk spillerdata og utstyrsplasser her og planlegg søk etter andre mobs separat. Ha én `calcite.item_cooldowns.Cooldowns` per spiller i spillerens region, med opptil 64 grupper under opplading. Fjern den ved utlogging eller når klokken nullstilles.

`drink` gjelder effekter fra `minecraft:potion_contents`. `consume` gjelder `minecraft:apply_effects` i `minecraft:consumable.on_consume_effects` når gruppen er trukket ut. Ett item kan utløse begge. Å avbryte én effekt påvirker ikke resten av gruppen. Totemer behandles separat. `consume` gjelder også mistenkelig stuing og illevarslende flasker. Itemet forbrukes selv om en effekt avbrytes.

`flags` har de samme bitene som `entity_add_effect`: 1 for omgivelseseffekt, 2 for partikler og 4 for ikonet. For en øyeblikkelig effekt kan feltet ikke endres.

Les `current_duration`, `current_amplifier` og `current_flags` før du forlenger en dose. Disse skrivebeskyttede feltene beskriver den aktive effekten av samme type, uten skjulte lag. Alle tre utelates hvis målet ikke har effekten. Varigheten -1 betyr uendelig. Alle dosene fra én pil med effekt ser de samme effektene som ved treffet.

Sett `duration` etter spillets skalering til et positivt antall tick eller `-1` for ubegrenset varighet. Hvis `instant` er sann, kan bare `amplifier` endres. Avbryt for å hoppe over denne dosen. Spillet håndterer flasken, skyen og de andre mottakerne som vanlig. Avbryt `"item_consumed"` først for å hindre at spilleren drikker. Vanlige regler for kombinasjon og immunitet gjelder fortsatt. Å avbryte endrer ikke skaden eller tilbakeslaget fra pilen. Kommandoer og spektralpiler utløser ikke hendelsen.

### Verden {#world}

| Hendelse | Kan avbrytes | Felt |
| --- | --- | --- |
| `"chunk_load"` | nei | `world`, `chunk`, `generated`, `x`?, `z`? |
| `"chunk_unload"` | nei | `world`, `chunk`, `x`?, `z`? |
| `"terrain_result"` | nei | `request`, `world`, `chunks` |
| `"structure_placed"` | nei | `world`, `structure`, `pos`, `min`, `max`, `piece_count` |
| `"brew_start"` | nei | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `ticks`* |
| `"brew"` | ja | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `results`*, `ticks`, `fuel` |
| `"item_move"` | ja | `world`, `from`, `to`, `item`*, `pushes` |
| `"hopper_transfer"` | nei | `world`, `pos`, `from`, `to`, `pushes`, `blocked`* |
| `"hopper_search"` | nei | `world`, `pos`, `pushes`, `search`, `found`* |
| `"hopper_pickup"` | ja | `world`, `pos`, `minecart`?, `entity`, `item` |
| `"furnace_burn"` | ja | `world`, `pos`, `item`, `burn_time`*, `consume`* |
| `"furnace_start"` | nei | `world`, `pos`, `item`, `recipe`, `ticks`* |
| `"furnace_smelt"` | ja | `world`, `pos`, `item`, `result`*, `recipe` |
| `"furnace_extract"` | nei | `player`, `world`, `pos`, `recipe`, `item`, `amount`, `xp`* |
| `"brew_fuel"` | ja | `world`, `pos`, `item`, `power`*, `consume`* |
| `"brew_mix"` | nei | `world`, `pos`, `mix`, `ingredient`, `item`?, `takes`* |
| `"compost"` | ja | `world`, `pos`, `item`, `player`?, `levels`* |
| `"block_form"` | ja | `world`, `pos`, `state`, `result`* |
| `"block_physics"` | ja | `world`, `pos`, `state`, `source` |
| `"block_ignite"` | ja | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`?, `item`? |
| `"block_burn"` | ja | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_spread"` | ja | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_formed"` | ja | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_fade"` | ja | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"block_grow"` | ja | `world`, `pos`, `state`*, `was`, `cause`, `source`, `actor`?, `from`? |
| `"fluid_flow"` | ja | `world`, `pos`, `was`, `cause`, `source`, `actor`?, `from`? |
| `"structure_grow"` | ja | `world`, `pos`, `feature`, `meal`, `states`*, `source`, `actor`? |
| `"block_dispense"` | ja | `world`, `pos`, `item`*, `slot`, `count`, `behavior`, `to`, `dropper`, `velocity`*?, `wearer`? |
| `"sign_change"` | ja | `player`, `world`, `pos`, `front`, `lines`* |
| `"portal_create"` | ja | `world`, `pos`, `reason`, `states`*, `source`, `actor`? |
| `"sponge_absorb"` | ja | `world`, `pos`, `states`*, `source`, `actor`? |
| `"cauldron_change"` | ja | `world`, `pos`, `was`, `state`*, `reason`, `source`, `actor`? |
| `"tnt_prime"` | ja | `world`, `pos`, `reason`, `source`, `actor`?, `from`?, `direct`?, `gone`? |
| `"redstone_change"` | nei | `world`, `pos`, `old_power`, `new_power`* |
| `"redstone_switch"` | nei | `world`, `pos`, `old_power`, `new_power`* |
| `"piston_move"` | ja | `world`, `pos`, `extending`, `blocks`, `destroyed`, `affected` |
| `"weather_change"` | ja | `world`, `raining`*, `thundering`*, `was_raining`?, `was_thundering`?, `cause`? |
| `"chunk_view"` | nei | `player`, `world`, `sent`, `chunks` |
| `"game_event"` | ja | `world`, `pos`, `at`, `event`, `radius`*, `actor`? |
| `"rule_change"` | ja | `world`, `rule`, `was`, `value`*, `reason`, `actor`? |
| `"time_skip"` | ja | `world`, `clock`, `reason`, `time`, `amount`* |
| `"raid_change"` | ja | `world`, `what`, `raid`, `reason`, `actor`?, `raiders`?, `leader`?, `winners`? |
| `"border_change"` | ja | `world`, `what`, `was`, `size`*, `ticks`*, `from`, `to`* |
| `"structure_locate"` | ja | `world`, `from`, `structures`*, `radius`*, `found`*? |
| `"difficulty_change"` | nei | `world`, `difficulty`, `reason`, `actor`? |
| `"world_load"` | nei | `world`, `name`, `plugin` |
| `"world_unload"` | nei | `world`, `name`, `plugin` |
| `"terrain_wanted"` | nei | `plugin` |
| `"chunk_entities"` | nei | `world`, `x`, `z`, `loaded`, `entities` |
| `"fluid_change"` | ja | `world`, `pos`, `was`, `state`*, `cause`, `source`, `actor`? |
| `"map_ready"` | nei | `map` |
| `"map_wanted"` | nei | `player`, `map`, `whole`, `due` |
| `"loot_generate"` | ja | `world`, `pos`, `at`, `table`, `items`*, `luck`, `entity`?, `source`, `actor`? |
| `"crafter_craft"` | ja | `world`, `pos`, `recipe`, `result`* |
| `"block_cook"` | ja | `world`, `pos`, `what`, `item`, `result`*?, `recipe`, `slot`, `ticks`*, `total`*, `source`, `actor`? |
| `"block_destroy"` | ja | `world`, `pos`, `was`, `state`, `effect`*, `drops`*, `source`, `actor`? |
| `"block_ring"` | ja | `world`, `pos`, `what`, `instrument`*?, `note`*?, `side`?, `entities`*?, `source`, `actor`? |
| `"beacon_effect"` | ja | `world`, `pos`, `player`, `effect`*, `primary` |
| `"anvil_damage"` | ja | `world`, `pos`, `player`, `was`, `state`* |
| `"target_hit"` | ja | `world`, `pos`, `entity`, `side`, `signal`* |
| `"vault_change"` | ja | `world`, `pos`, `what`, `was`, `state`, `item`*?, `actor`? |
| `"block_loot"` | ja | `world`, `pos`, `table`, `items`*, `actor`? |
| `"block_hears"` | nei | `world`, `pos`, `event`, `hears`*, `actor`? |
| `"lock_check"` | nei | `world`, `pos`, `player`, `item`*?, `result`*, `message`*?, `sound`* |
| `"egg_form"` | ja | `world`, `pos`, `was`, `state`* |
| `"block_break_block"` | nei | `world`, `pos`, `state`, `from`, `items`* |
| `"block_act"` | ja | `world`, `pos`, `what`, `effect`*?, `from`?, `charge`*? |
| `"block_can_build"` | nei | `player`, `pos`, `state`, `hand`, `allowed`* |
| `"block_crack"` | nei | `world`, `pos`, `stage`, `player`?, `entity`? |
| `"spawn_change"` | nei | `world`, `was_world`, `was`, `was_yaw`, `was_pitch` |
| `"block_shear"` | ja | `player`, `pos`, `item`, `hand`, `items`* |
| `"dispenser_shear"` | ja | `entity`, `world`, `pos`, `item`, `items`* |
| `"block_uncover"` | ja | `player`, `pos`, `state`, `item`*, `item_data`*? |
| `"beacon_change"` | ja | `player`, `pos`, `primary`*, `secondary`*, `consume`* |
| `"world_state_change"` | nei | `world`, `what`, `cause`, `before`, `after` |
| `"game_rule_change"` | nei | `rule`, `cause`, `before`, `after`, `world`? |

Bare plugininstansen som kalte [`terrain_request_batch`](worlds-and-blocks.md#looking-at-a-place-before-a-teleport), får `"terrain_result"` i et senere globalt kall. Bruk `TerrainResult.read(e)` fra `calcite.terrain`. Sammenlign `request` med nummeret du tok vare på. Handlet `world` kan ha utløpt. Hver `TerrainReport` i `chunks` inneholder `x`, `z`, serverens `tick` da sjekken ble gjort og en `status`. Radene følger rekkefølgen i forespørselen, også når en chunk er med flere ganger. `tick` er samme tid som `ctx.server_tick()`.

`ready` (`TerrainStatus.Ready`) betyr at terrenget var tilgjengelig i den ticken. `expired` (`TerrainStatus.Expired`) betyr at ventetiden gikk ut. `closed` (`TerrainStatus.Closed`) betyr at verdenen ble stengt. Selv om alle radene viser `ready`, kan chunkene ha blitt klare på ulike tidspunkter. Sjekk på nytt før bruk. Rapporten holder ingen chunk innlastet og garanterer verken at regionen din eier chunken eller at entitetene er klare. Senere versjoner kan legge til flere statuser. De kommer som `TerrainStatus.Other`.

`"structure_placed"` utløses én gang i regionen til `pos` når `/place structure` er ferdig med alle chunkene. Les `calcite.structure_starts.StructurePlacement` med `StructurePlacement.read(e)`. Boksen fra `min` til `max`, begge inkludert, omslutter de ferdige delene. Den kan ha mellomrom og utelate endringer utenfor delene. Feil, ufullstendige plasseringer, andre kommandoer og naturlig generering utløser ingen hendelse. Kommandoen lagrer ingen strukturstart.

`"brew_start"` kjøres én gang når stativet bruker brensel på en ny omgang. Startverdien i `ticks` tar høyde for brenselets hastighet. Bruk et heltall fra 1 til 32767 for å endre bryggetiden og fremdriftslinjen samtidig. En lagret omgang fortsetter uten en ny start. Stativet sjekker oppskriftene igjen før `"brew"`.

`"brew"` kjøres én gang i stativets region når en omgang er klar. Slå opp samme plass i `bottles`, `recipes` og `results`. Sett hele `results` i ett kall. Tomme plasser og flasker uten resultat kan ikke få nye resultater. En avvist endring bevarer de siste gyldige resultatene.

Et avbrudd bevarer både flaskene og ingrediensen uten å gi restprodukter. Bryggingen har allerede brukt brenselet. Ny brygging og påfyll venter til en flaske eller ingrediensen endres, oppskriftene eller stativet lastes på nytt, eller den siste lytteren fjernes. Det holder ikke å endre brenselet.

Hvis `kettle` er en aktivert native plugin eller Wasm-plugin, legger du denne filen i `plugins/kettle/data/kettle/recipe/infusion.json` før serveren starter. Oppskriften bruker en valgfri `minecraft:potion` og ett ametystskår. Hvis flasken på plass 0 passer, inneholder `recipes["0"]` ID-en `kettle:infusion`.

```json
{
  "type": "minecraft:brewing",
  "input": { "item": "minecraft:potion" },
  "reagent": { "item": "minecraft:amethyst_shard" },
  "output": {
    "id": "minecraft:potion",
    "components": { "minecraft:potion_contents": { "potion": "minecraft:healing" } }
  }
}
```

Kjør `/reload` etter at du har endret filen. Ved vellykket omlasting beholder en pågående brygging tiden sin og sjekker gjeldende oppskrift når den er ferdig. Et stativ på pause kan starte en ny omgang hvis innholdet fortsatt passer og det har brensel. Omlasting endrer ikke ferdige flasker.

`"block_form"` kjører på tick-budsjettet i blokkens region når en blokk skal dannes av seg selv: brostein, obsidian, basalt og stein av lava, sprø is, is og snølag av kulde, og betong av betongpulver. Sett `result` til ID-en til en annen blokktilstand for å endre hva som dannes, for eksempel en malm i en brosteinsgenerator. Alle tilstander godtas unntatt en væskes og, når betongpulver herder, et betongpulvers. De feiler med `bad_argument`. Avbrudd lar blokken være som den er, uten fresing, og serveren kan spørre igjen neste gang blokken oppdateres. Et beskyttet områdes avslag kommer først og utløser ingenting. Blokker som en spiller, en mob, en kommando eller en plugin plasserer, utløser den ikke. Det gjelder også Frostvandrer, snøgolemer og pulver plassert rett i vann, og blokker serveren gjør ferdig når den laster en chunk. For pulver som et stempel har skjøvet, spør serveren før det settes ned, så `block_get` finner fortsatt stempelet i bevegelse der.

`"block_physics"` kjører på tick-budsjettet i regionen til blokken som reagerer, før håndtereren for naboendringer. `source` er posisjonen som startet varslingen, også når den ble videresendt. Avbrudd hopper over denne reaksjonen. Kildeendringen og separate formoppdateringer påvirkes ikke.

`"block_ignite"`, `"block_burn"`, `"block_spread"`, `"block_formed"`, `"block_fade"`, `"block_grow"` og `"fluid_flow"` kjører på tick-budsjettet i blokkens region, før den endrer seg av seg selv. Avbryter du dem, blir blokken som den er og slipper ingenting. Endrer du `state`, blir den til det. `cause` følger numrene i [`world_guards_set`](api/world.md#world_guards_set). Ild som sprer seg, utløser `"block_ignite"` og deretter `"block_spread"`. En endring fra en plugin eller en kommando utløser ingen av dem, og det gjør heller ikke det som følger av en endring ved siden av. Så lenge en plugin lytter til noen av dem, kjører tilfeldige tikk på én tråd.

`"structure_grow"`, `"portal_create"` og `"sponge_absorb"` kjører på tick-budsjettet i blokkens region, før noen av blokkene i `states` endres. En handler kan ta ut blokker, endre tilstandene deres eller legge til flere, og det som er igjen, er det som endres. `"block_dispense"`, `"cauldron_change"`, `"tnt_prime"` og `"sign_change"` kjører også der, før blokken eller gjenstanden endres. Mens en plugin lytter på en av de tre første, kjører tilfeldige ticks på én tråd.

Avbrytes `"tnt_prime"`, blir blokken stående, så TNT på beskyttet område overlever en ild eller en eksplosjon ved siden av. Ilden prøver igjen, og hendelsen utløses hver gang. TNT som en spiller bryter, er borte uansett. Da hindrer avbrytingen bare at den tennes.

`"redstone_change"` kjører på tick-budsjettet i regionen med redstone-støvet før noen av de to ledningsberegningene skriver en ny signalstyrke. Endringer i `new_power` holdes innenfor 0 til 15 og påvirker støv lenger ute i kretsen. Alt annet som redstone slår av og på, utløser `"redstone_switch"` i blokkens region før det endres. En blokk som bare er av eller på, forblir som den er med mindre `new_power` fortsatt er det den skulle bli, og trykkplater, blinker, dagslyssensorer og sculk-sensorer tar det som settes. En fellekiste gir uansett hvor mange som har den åpen. Hendelsen kommer ikke for utskytere, droppere, trakter, stempler, crafterblokker og platespillere.

En plugin med `whole_world` når blokkene og entitetene i alle verdener, og NBT-en og inventaret til spillere, i begge. Når en entitet utløser en av dem på en annen måte enn med en trykkplate eller snubletråd, for eksempel en pil i en treknapp eller en sau som spiser gress, kan det være at spillere er de eneste entitetene den kan lese. Da gir `entities_in_box` `wrong_phase` og lesing med et handle `stale_handle`, og NBT-en til spillere har ikke med det de rir på, eller enderperlene deres.

`"weather_change"` kjører i den globale instansen med serverens tick-budsjett, før regn eller torden slås av eller på. Dette gjelder endringer fra værsyklusen, en kommando, en plugins verdensinnstillinger eller søvn. Håndtereren kan endre begge flaggene eller avbryte for å beholde de forrige verdiene. Avbrudd spoler ikke tilbake værtellere eller tilfeldige trekk. Endringer som bare gjelder en teller, utløser ikke hendelsen.

`"rule_change"` og `"time_skip"` kjører i den globale instansen med serverens tick-budsjett, før regelen eller klokken endres. Det en plugin endrer selv, utløses når ticken er over. `"game_event"` og `"fluid_change"` kjører på tick-budsjettet i blokkens region. `"game_event"` utløses for nesten hvert skritt og hver blokk som endres, så se på `event` først. `"chunk_view"` utløses på slutten av en tick for hver spiller som fikk endret chunkene sine i den. `"chunk_entities"` utløses når de lagrede entitetene i en chunk er i verdenen, og igjen før de lagres og forlater den.

`"raid_change"`, `"border_change"`, `"structure_locate"` og `"difficulty_change"` kjører i den globale instansen med serverens tick-budsjett. Et raid kan bare stoppes ved `trigger`, og en grense ved `size` og `center`. Det en plugin selv endrer av en grense eller vanskelighetsgraden, utløses når kallet er over, så grensen den leser rett etterpå er fortsatt den den satte. `"structure_locate"` er for kommandoer, delfiner og enderøyne, ikke for det en plugin selv leter etter. Letingen holder serveren igjen, og `found` svarer uten å lete.

`"loot_generate"`, `"crafter_craft"`, `"block_cook"`, `"block_destroy"` og `"block_ring"` kjører på tick-budsjettet i blokkens region, før noe av det skjer. `"block_destroy"` er for blokker som ryker av seg selv eller av en kommando; en spiller som hakker ut en, utløser `"block_break"`. `"map_ready"` og `"map_wanted"` kjører i den globale instansen på slutten av en tick. `"map_wanted"` utløses bare for kart en plugin har sagt at den tegner, med `map_change`.

`"beacon_effect"`, `"beacon_change"`, `"anvil_damage"`, `"target_hit"`, `"vault_change"`, `"block_loot"`, `"block_hears"`, `"lock_check"`, `"egg_form"`, `"block_break_block"`, `"dispenser_shear"`, `"block_uncover"` og `"block_shear"` kjører med tick-budsjettet i blokkens region, før noe av det skjer. `"block_hears"` kan komme mange ganger i ticket nær en sensor, så gjør lite i den. Den starter med om blokken ville hørt hendelsen, og `hears` endrer det begge veier, men en vegg av ull holder den fortsatt ute. `"beacon_effect"` utløses for hver spiller innen rekkevidde og hver effekt. `"lock_check"` utløses ikke for det en plugin åpner.

`"block_act"` og `"block_crack"` kjører på tick-budsjettet i blokkens region. `"block_can_build"` utløses hver gang noen prøver å plassere en blokk, før `"block_place"`, og med `allowed` kan en håndterer la den stå der serveren sier at den ikke får plass, eller omvendt. `"block_crack"` kommer flere ganger mens en blokk hogges, så gjør lite i den. `"spawn_change"` kjører i den globale instansen når punktet er flyttet.

`"world_load"` og `"world_unload"` kjører i den globale instansen med serverens tick-budsjett, når kallet som åpnet eller lukket verdenen, er over, også for pluginen som gjorde det. De utløses for verdener som plugins åpner og lukker mens serveren kjører, ikke for serverens egne når den starter og stopper. For en verden som lukkes igjen før `"world_load"` rakk å utløses, utløses ingen av dem. I `"world_unload"` er verdenen borte, så gå etter `name`: `world_name` svarer fortsatt for `world`, men ingenting annet gjør det.

`/weather` endrer det delte været, og hendelsen oppgir Oververdenen. Ved avbrudd mislykkes kommandoen uten en suksessmelding, og `execute store success` lagrer `0`. Endres tidsbestemt klarvær til regn eller torden, bruker det nye været den angitte varigheten.

API 1.23 legger til `"world_state_change"` og `"game_rule_change"`, som forteller en plugin hva som er endret, i stedet for å spørre den først. `"world_state_change"` utløses når tiden i en verden blir flyttet, klokken starter eller stopper, eller været, vanskelighetsgraden, PvP eller mobbene som dukker opp endres, uansett grunn. `what` er en `WORLD_STATE_FIELD_`-konstant og sier hvordan `before` og `after` skal leses. `cause` er en `STATE_CAUSE_`-konstant: en kommando, søvn, værsyklusen, en plugin, en operatørs menyer, administrasjonsserveren eller en spilltest. En kommando som når flere verdener, gir én hendelse for hver av dem.

Begge kjører i den globale instansen ved neste plugin-barriere, i den rekkefølgen ting ble endret. En plugin som har brukt opp tick-budsjettet sitt, får dem i en senere tick. Endringer av det samme i mellomtiden kommer som én hendelse, eller ingen hvis det ender som det var. At tiden går, at en regel settes til verdien den allerede har, og at en verden lastes inn eller ut, utløser dem ikke. `/gamerule pvp false` utløser `"game_rule_change"` for regelen og `"world_state_change"` for hver verden uten en egen PvP-innstilling. En håndterer kan sette en verdi tilbake, og det kommer som en ny hendelse én tick senere. En verden som en plugin har laget, har sin egen `pvp` og `spawn_mobs`, som settes med `/gamerule` der. Fra API 1.193 har hendelsen da den verdenen som `world`. Feltet er utelatt når regelen er serverens. En plugin som ikke leser `world`, tar en slik endring for en av serverens, selv om de andre verdenene beholder sin verdi: `world_game_rule` forteller hva hver verden har.

`"piston_move"` kjører i regionen til stempelet før det skyves ut eller trekkes inn. `blocks` lister opp de opprinnelige posisjonene til blokkene stempelet vil skyve eller trekke. Blokker som vil bli ødelagt, utelates. API 1.5 legger til `destroyed`, blokkene bevegelsen vil ødelegge, og `affected`, hver posisjon bevegelsen vil endre: stempelet, stempelhodet, hvor hver flyttet blokk starter og ender, og hver ødelagt blokk, én gang hver. Når et klebrig stempel trekkes inn mens en blokk to foran det fortsatt skyves ut i samme retning, av det eller et annet stempel, har `affected` også den posisjonen, der blokken stopper. Hvis det stempelet ville trekke, endrer seg mellom hendelsen og bevegelsen, så bevegelsen ville endret en posisjon `affected` ikke lister opp, går bare stempelhodet tilbake. Blokker som bevegelsens blokkoppdateringer endrer etterpå, som en fakkel som mister støtten sin, listes ikke opp. En beskyttelsesplugin sjekker `affected`, så et stempel utenfor et beskyttet område ikke kan skyve en blokk inn i det. Avbrudd stopper bevegelsen.

### Server {#server}

| Hendelse | Kan avbrytes | Felt |
| --- | --- | --- |
| `"player_initial_spawn"` | ja | `player`, `uuid`, `name`, `first_join`, `world`*, `at`*, `reason`* |
| `"player_admission"` | ja | `player`, `uuid`, `name`, `first_join`, `world`, `at`, `reason`* |
| `"tick_start"` | nei | `tick` |
| `"tick_end"` | nei | `tick`, `took`, `left` |
| `"experience_orb_rules"` | nei | `merge_distance`*, `combine_values`*, `pickup_limit`*, `pickup_delay`* |
| `"player_break_result"` | nei | `request`, `origin`, `op`, `pos`, `reason`, `check_failed`? |
| `"datapack_reload"` | nei | |
| `"server_started"` | nei | `game_port`? |
| `"server_stopping"` | nei | |
| `"restart_handoff"` | nei | |
| `"autosave"` | nei | `world`? |
| `"whitelist_toggled"` | nei | `on` |
| `"whitelist_change"` | ja | `name`, `uuid`, `add` |
| `"query"` | nei | `address`, `full`, `motd`*, `game_version`*, `map`*, `online`*, `max_players`*, `port`*, `host`*, `server_version`*, `players`*, `plugins`* |
| `"log_lines"` | nei | `lines` |
| `"plugin_enabled"` | nei | `plugin` |
| `"plugin_broadcast"` | ja | `plugin`, `message`*, `permission`, `players`, `excluded_recipients`*?, `console`* |
| `"plugin_disabled"` | nei | `plugin`, `reason` |
| `"service_change"` | nei | `plugin`, `name`, `version`, `reason` |

Begge hendelsene kjører i den globale instansen før spilleren vises på nett. Bruk `player` bare til å sjekke rettigheter. Velg et trygt sted med `world` og `at` i `"player_initial_spawn"` før serveren laster områdene rundt. Serveren sjekker adgangsreglene for det nye målet, men ikke underlaget. I `"player_admission"` er målet låst. Sjekk `server_players` på nytt for å se om det er plass. Avbryt en av hendelsene for å koble fra spilleren med `reason`.

Disse kjører i den globale instansen. `"tick_end"` kjører også i hver region. En håndterer med `GlobalCtx` får ett kall per tick, en med `RegionCtx` ett kall per aktiv region, og en med `u64` får alle.

Etter verdensfasen og før barrieren kjøres `"tick_end"` én gang per aktiv region, først sortert etter dimensjon og så etter region-ID. Til slutt kjøres hendelsen én gang globalt. Billetter som holder simuleringen i gang kan holde en region aktiv uten spillere. Uten regioner kjøres bare det globale kallet. Når simuleringen er fryst, kan samme spilltid forekomme flere ganger. Hendelsen utløses ikke under klargjøring av verdener eller når en tom server er satt på pause. Kallene deler det gjenværende budsjettet for ticken. En håndterer kan ikke endre `tick`, avbryte hendelsen eller utløse den rekursivt. `took` og `left` leses én gang, før det første av kallene i en tick.

Siden API 1.121 gir `ctx.server_ticking_worlds()` `true` mens serveren er midt i tikket til en verden, også i tjenester som kalles da. Det kan være en annen verden enn den kallet ditt gjelder. Fryste tikk og verdener uten spillere teller også. Både `tick_start` og `tick_end` får `false`, og det gjør alt mens en tom server er satt på pause. Selv samme hendelse kan gi ulike svar, så spør i hvert kall. For en mob kjører `entity_effect_tick` mens verden tikker. For en spiller kjører den senere, når serveren behandler tilkoblingene. Det som når en annen region, kjører også senere og får `false`. Oppslaget krever ingen tillatelse og endrer ikke tilgangen til regioner.

`"experience_orb_rules"` utløses én gang per tikk i den globale instansen, før `"tick_start"`, og gjelder alle verdener. De fire feltene som kan endres, starter hvert tikk med verdiene fra Vanilla. En verdi utenfor intervallet gir `bad_argument` og endrer ingenting. `merge_distance` er hvor mange blokker utenfor hver side av avgrensningsboksen en kule leter etter andre å slå seg sammen med (0 til 8, standard 0,5). Den leter hvert 20. tikk, også gjennom vegger. Med `combine_values` slås kuler med alle verdier sammen til én kule med summen, opptil 32 767 erfaringspoeng. Mending og `"player_experience_gain"` ser da summen som én kule. Er summen høyere, gjelder fortsatt reglene fra Vanilla. `pickup_limit` er hvor mange av kulene en spiller berører som plukkes opp på én gang (1 til 1024, standard 1). Hver kule i en stabel teller for seg og går gjennom Mending for seg. `pickup_delay` er ventetiden i tikk før neste opptak (0 til 20, standard 2). Med 0 kan spilleren ta fra flere stabler opp til grensen. Med lengre ventetid tas det bare fra den første stabelen.

`"server_started"` utløses én gang når oppstarten er ferdig. `"server_stopping"` utløses før plugins lastes ut og før siste lagring ved stopp eller avslutning med overføring. En hot restart utløser `"restart_handoff"` i stedet, når serveren ikke lenger kjører ticks og før den lagrer, så det en handler endrer i verdener og inventarer, blir lagret og tatt med videre. Mislykkes omstarten etterpå, kjører serveren videre, og en plugin med `whole_world` får `@on_reload`-funksjonen sin kalt med sin egen versjon. Handlere for disse to kjører fra den sist lastede pluginen til den første. `"player_quit"` utløses ikke for spillere som er tilkoblet når serveren stopper, med eller uten overføring, så lagre det du tar vare på for dem i `"server_stopping"` eller `on_unload` også. I `"server_stopping"` kan en plugin lese blokker, de siste radene fra redigeringene sine og de siste endringene den overvåker, men en redigering den legger i kø der, starter aldri. Alle tre hendelsene bruker den globale instansen, og hver handler har de samme 5 sekundene som `on_load`. `game_port` er porten Java-klienter kobler til. Feltet er bare med når serveren bruker sin lokale identitetsleverandør og kjenner porten.

`"chunk_load"` utløses når en regioneid chunk får full status for første gang. `generated` er sann for nygenerert terreng og usann når chunken er lest fra disk. `"chunk_unload"` utløses før serveren fjerner en tidligere full chunk under spilling, ikke når den bare mister full status eller når serveren stopper. Begge hendelsene gir håndtereren `world` og `chunk` og kjører med regionens tick-budsjett. Håndtereren kan inspisere chunken mens den kjører. Chunker uten regioneier (`GLOBAL`) utløser ingen av hendelsene. Uten lyttere er chunkbehandlingen uendret. Ved avspilling kjører håndtererne i opptakets rekkefølge. Oppslag av spillere virker i begge, men de fleste andre kall på en spiller gir `out_of_region`, også når spilleren står i chunkens region.

Chunker som lastes før den første fordelingen av regioneierskap, inkludert lagrede tvangslastede chunker, utløser ikke `chunk_load`. Hendelsens `chunk`-handle gjelder bare under callbacken. Handles fra `chunk_at` gjelder på tvers av kall. Under `chunk_unload` kan chunken inspiseres, men skriving til den gir `not_found`.

`"autosave"` utløses før en planlagt lagring og når serveren settes på pause fordi den er tom. Det utløses ikke ved manuell lagring eller avslutning. En plugin med `follows = "paper"` får den også ved `/save-all`, og med `world` for én verden som en annen slik plugin lagrer. Data skrevet med `persistence` for varig lagring tas med i denne lagringen. `"datapack_reload"` utløses etter en vellykket `/reload` eller endring av valgte pakker. Begge er globale varsler. De kan slå opp verdener og spillere, deler budsjettet for gjeldende tick og kan ikke avbrytes.

`"whitelist_toggled"` og `"whitelist_change"` utløses bare når noe endres: ikke for en spiller som allerede står på hvitelisten, og ikke når den slås på to ganger.

`"log_lines"` forteller en plugin med rettigheten `server_log` hva som står i serverens logg. Det trenger for eksempel en plugin som viser konsollen i en chat utenfor spillet. `lines` har alt en runde i serverens løkke skrev, og kommer derfor litt etter det linjene handler om. `plugin` sier hvem en linje er fra, og en plugin får også sine egne linjer. Linjer som oppstår på grunn av denne hendelsen, meldes ikke videre, verken til pluginen som skrev dem, eller til andre. Loggen kan inneholde private ting, som adressene til spillere og passord i kommandoer, så be bare om rettigheten hvis du trenger den.

Når en annen plugin er ferdig med å laste, får en plugin som allerede lytter, hendelsen `"plugin_enabled"`. Den globale håndtereren får ID-en i `plugin`. Tidligere hendelser sendes ikke på nytt. Oppgi nødvendige avhengigheter i manifestet. Hvis en avhengighet tilbyr en tjeneste, kan du bruke [`service_lookup`](services.md) med `messaging` under innlasting for å sjekke at versjonen passer.

En vellykket omlasting gir `"plugin_disabled"` med `reload` i `reason`, deretter `"plugin_enabled"`. Hvis innlastingen eller utskiftingen blir avvist, sendes det ikke varsel om aktivering eller omlasting. Hvis en plugin deaktiveres, er årsaken `budget` ved overskredet tids- eller drivstoffgrense og `faults` ved panikk eller feilstatus. Hosten varsler etter at det mislykkede kallet er avsluttet, ved neste tick eller før omlasting eller avslutning. Hvis en lytter feiler, venter varslet om det til alle har fått det pågående varslet. Ved endelig avslutning lastes pluginene ut i omvendt rekkefølge, og bare gjenværende lyttere får `unload`. En overlevering som kan reverseres, sender ingen slike varsler.

Med `events` og `messaging` får pluginen `"service_change"` én gang per tjeneste i eksportrekkefølge etter det tilhørende pluginvarselet. Den får bare endringer fra andre pluginer etter at abonnementet starter. `export` legger til en registrering. Alle andre grunner fjerner en. Ved vellykket omlasting kommer de gamle eksportene med `reload` før de nye med `export`, selv om handlet beholdes. En mislykket utskifting gir ikke noe varsel. Går en lytter tom for tid, prøver tjeneren bare de prioritetene den hoppet over, på nytt i neste tikk før nyere endringer. Når tjeneren stenges, er tjenesten allerede utilgjengelig når du får `unload`.

Utløses nå: `"advancement_criterion"`, `"advancement_done"`, `"anvil_damage"`, `"anvil_prepare"`, `"armor_stand_death"`, `"arrow_pickup"`, `"autosave"`, `"beacon_change"`, `"beacon_effect"`, `"block_act"`, `"block_break"`, `"block_break_block"`, `"block_break_check"`, `"block_break_committed"`, `"block_burn"`, `"block_can_build"`, `"block_command"`, `"block_cook"`, `"block_crack"`, `"block_destroy"`, `"block_dispense"`, `"block_fade"`, `"block_fall"`, `"block_form"`, `"block_formed"`, `"block_grow"`, `"block_harvest"`, `"block_hears"`, `"block_ignite"`, `"block_loot"`, `"block_physics"`, `"block_place"`, `"block_placed"`, `"block_ring"`, `"block_shear"`, `"block_spread"`, `"block_uncover"`, `"book_edit"`, `"border_change"`, `"brew"`, `"brew_fuel"`, `"brew_mix"`, `"brew_start"`, `"bucket_entity"`, `"bucket_use"`, `"bundle_select"`, `"cauldron_change"`, `"chunk_entities"`, `"chunk_load"`, `"chunk_unload"`, `"chunk_view"`, `"client_channels"`, `"client_options"`, `"client_payload"`, `"cloud_apply"`, `"code_of_conduct"`, `"command_preprocess"`, `"commands_sent"`, `"compost"`, `"configuration_click"`, `"configuration_start"`, `"connection_configured"`, `"container_close"`, `"container_closing"`, `"container_open"`, `"cookie_answer"`, `"craft_item"`, `"crafter_craft"`, `"creative_slot"`, `"creeper_charge"`, `"custom_click"`, `"datapack_reload"`, `"deep_sleep"`, `"difficulty_change"`, `"dispenser_shear"`, `"dragon_cloud"`, `"effect_apply"`, `"egg_form"`, `"egg_throw"`, `"elytra_boost"`, `"enchant_item"`, `"enchant_offers"`, `"enchanting_apply"`, `"enchanting_prepare"`, `"entity_act"`, `"entity_add"`, `"entity_air"`, `"entity_birth"`, `"entity_breed"`, `"entity_change_block"`, `"entity_combust"`, `"entity_coming"`, `"entity_construct"`, `"entity_convert"`, `"entity_damage"`, `"entity_death"`, `"entity_effect_tick"`, `"entity_go"`, `"entity_heal"`, `"entity_interact"`, `"entity_knockback"`, `"entity_land"`, `"entity_leash"`, `"entity_left"`, `"entity_mount"`, `"entity_moved"`, `"entity_remove"`, `"entity_shear"`, `"entity_shoot"`, `"entity_spawn"`, `"entity_tame"`, `"entity_tamed"`, `"entity_target"`, `"entity_track"`, `"equipment_change"`, `"equipment_swap"`, `"experience_orb_rules"`, `"explosion"`, `"explosion_blocks"`, `"falling_block_land"`, `"fishing_hook_progress"`, `"fishing_hook_state"`, `"flower_pot"`, `"fluid_change"`, `"fluid_flow"`, `"furnace_burn"`, `"furnace_extract"`, `"furnace_smelt"`, `"furnace_start"`, `"game_event"`, `"game_rule_change"`, `"grindstone_prepare"`, `"hanging_break"`, `"hopper_pickup"`, `"hopper_search"`, `"hopper_transfer"`, `"hot_restart_adopt"`, `"inventory_click"`, `"inventory_close"`, `"inventory_slot_change"`, `"item_break"`, `"item_consumed"`, `"item_cooldown"`, `"item_damage"`, `"item_despawn"`, `"item_drop"`, `"item_mend"`, `"item_merge"`, `"item_move"`, `"item_pick"`, `"item_pickup"`, `"item_pickup_committed"`, `"item_spill"`, `"jukebox_playlist_advance"`, `"lectern_insert"`, `"lectern_page"`, `"lectern_take"`, `"lock_check"`, `"log_lines"`, `"login_profile"`, `"loom_select"`, `"loot_generate"`, `"map_fill"`, `"map_ready"`, `"map_wanted"`, `"menu_drag"`, `"menu_result"`, `"merchant_offer"`, `"merchant_trade"`, `"mob_block_contact"`, `"mob_effect_end"`, `"mob_effect_give"`, `"mob_item_damage"`, `"mob_move"`, `"mob_pickup"`, `"mob_target"`, `"mob_totem"`, `"move_failed"`, `"object_damage"`, `"orb_pickup"`, `"phantom_spawn"`, `"piglin_barter"`, `"piston_committed"`, `"piston_move"`, `"player_action"`, `"player_admission"`, `"player_advancement_awarded"`, `"player_advancement_criterion"`, `"player_arriving"`, `"player_attack_block"`, `"player_attack_entity"`, `"player_bed"`, `"player_bed_enter"`, `"player_bed_leave"`, `"player_block_contact"`, `"player_book_edit"`, `"player_boxes_changed"`, `"player_break_check"`, `"player_break_result"`, `"player_change_server"`, `"player_change_world"`, `"player_chat"`, `"player_client_tick_end"`, `"player_crafted"`, `"player_custom_click"`, `"player_death"`, `"player_dig_abort"`, `"player_drop_result"`, `"player_effect_end"`, `"player_effect_expire"`, `"player_effect_give"`, `"player_effect_removed"`, `"player_entering"`, `"player_equipment_changed"`, `"player_exhaustion"`, `"player_experience_gain"`, `"player_fish"`, `"player_food"`, `"player_game_mode"`, `"player_game_mode_change"`, `"player_hide"`, `"player_hit_block"`, `"player_input"`, `"player_interact_block"`, `"player_interact_entity"`, `"player_item_wear"`, `"player_initial_spawn"`, `"player_join"`, `"player_join_place"`, `"player_jump"`, `"player_kick"`, `"player_level_change"`, `"player_loaded"`, `"player_login"`, `"player_lunge"`, `"player_mined"`, `"player_move"`, `"player_move_block"`, `"player_natural_spawning"`, `"player_op_change"`, `"player_profile_result"`, `"player_quit"`, `"player_release_item"`, `"player_respawn"`, `"player_respawned"`, `"player_riptide"`, `"player_shear"`, `"player_sign_change"`, `"player_sign_command"`, `"player_slot_change"`, `"player_spawn_set"`, `"player_spin_contact"`, `"player_station_take"`, `"player_statistic"`, `"player_step"`, `"player_swing"`, `"player_teleport"`, `"player_teleport_result"`, `"player_toggle"`, `"player_totem"`, `"player_trade"`, `"player_transfer"`, `"player_use_item"`, `"player_use_unknown"`, `"player_velocity"`, `"plugin_broadcast"`, `"plugin_disabled"`, `"plugin_enabled"`, `"portal_create"`, `"portal_exit"`, `"portal_touch"`, `"portal_use"`, `"potion_splash"`, `"pre_auth"`, `"projectile_enter_liquid"`, `"projectile_fired"`, `"projectile_hit"`, `"projectile_launch"`, `"projectile_prepare"`, `"query"`, `"raid_change"`, `"recipe_book_place"`, `"recipe_book_settings"`, `"recipe_discover"`, `"recipe_place"`, `"redstone_change"`, `"redstone_switch"`, `"resource_pack_status"`, `"restart_handoff"`, `"rule_change"`, `"server_started"`, `"server_stopping"`, `"service_change"`, `"sign_change"`, `"sign_open"`, `"sign_written"`, `"slime_pieces"`, `"slime_split"`, `"smithing_prepare"`, `"spawn_change"`, `"sponge_absorb"`, `"stand_swap"`, `"status_ping"`, `"stonecutter_select"`, `"structure_grow"`, `"structure_locate"`, `"structure_placed"`, `"sulfur_cube_swallow"`, `"sulfur_launch"`, `"swap_hands"`, `"tab_complete"`, `"target_hit"`, `"terrain_result"`, `"terrain_wanted"`, `"thrown_egg_hatch"`, `"tick_end"`, `"tick_start"`, `"time_skip"`, `"tnt_prime"`, `"trade_result"`, `"trade_select"`, `"unknown_command"`, `"vault_change"`, `"vehicle_damage"`, `"vehicle_meet"`, `"vehicle_move"`, `"vehicle_tick"`, `"virtual_interact"`, `"virtual_menu"`, `"weather_change"`, `"whitelist_change"`, `"whitelist_toggled"`, `"world_load"`, `"world_restore_result"`, `"world_state_change"`, `"world_unload"`, `"xp_bottle"`. Serveren utløser ikke de øvrige hendelsene ennå.
