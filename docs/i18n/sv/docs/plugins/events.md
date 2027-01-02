---
title: Händelser
description: Hantera serverns händelser med @on, ändra och avbryta dem, och definiera en plugins egna händelser.
---

# Händelser

En hanterare är en funktion med `@on` och händelsens namn. Den körs i händelsens omfång, i regionen där händelsen inträffade, i den globala instansen eller, för en anslutnings händelser, på nätverkstråden, och får händelsen som en `Event`: `e.get` och `e.player` läser dess fält, `ctx.event_set_field` ändrar ett föränderligt fält, och `Event.cancel` avbryter en händelse som går att avbryta. Värden skickar bara ut händelser som en aktiverad plugin hanterar: en oanvänd händelse kostar ett bittest.

Den första parametern är kontexten för omfånget händelsen körs i, `RegionCtx`, `GlobalCtx` eller `NetCtx`, eller `u64`, den råa kontexttoken. Med kontexten för ett omfång som händelsen inte körs i byggs inte pluginen. Tre händelser körs i två omfång. En hanterare för `"tick_end"` eller `"resource_pack_status"` med en kontext får bara anropen i sitt eget omfång, och en med `u64` får alla. En hanterare för `"command_preprocess"` måste ta `u64`, så att en plugin som blockerar kommandon inte missar några. SDK:n tillämpar de här reglerna när pluginen byggs. I en plugin som byggts med en äldre SDK får en hanterare alla anrop oavsett kontext, så en hanterare för `"tick_end"` med `GlobalCtx` körs också en gång per aktiv region. När pluginen har byggts om körs den en gång per tick.

## Exempel {#example}

Spelare vars namn börjar med `A` ansluter och lämnar utan meddelande. Alla andra får pluginens eget.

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

Pluginen begär behörigheten `events` i `plugin.toml`, som beviljas på begäran.

## Ordning och avbrott {#order-and-cancelling}

`@on` tar en prioritet: `Priority.Early`, `Priority.Normal` (standard), `Priority.Late` eller `Priority.Observe`. Hanterare körs i den ordningen; inom en prioritet körs pluginer i beroendeordning, sedan efter id. En avbruten händelse går vidare till de senare hanterarna, som kan häva avbrottet. `Observe`-hanterare ser utfallet och kan inte ändra det. Ett veto i `player_break_check` eller `block_break_check` kan inte återkallas.

Det som en hanterare gör, som en teleport eller en ändring av inventariet, bekräftas när den returnerar, även om en senare hanterare avbryter händelsen. En plugin som bara får agera på det som verkligen hände gör det i en `Observe`-hanterare, som ser utfallet.

`ctx.event_flags()` talar om för en hanterare vad den kan göra innan den gör något: `EVENT_FLAG_CANCELLABLE` om den kan avbryta händelsen, `EVENT_FLAG_WRITABLE` om den kan ändra ett fält och `EVENT_FLAG_CANCELLED` om händelsen hittills är avbruten. Läs det före en åtgärd som kräver att händelsen avbryts, eftersom vissa händelser inte alltid kan avbrytas, som en `"block_break"`.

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

Att avbryta `"player_move"` eller `"player_move_block"` avvisar förflyttningen på samma sätt som servern själv avvisar en: spelaren sätts tillbaka där hen var och hastigheten nollställs. En avbruten `"player_move"` vänder också tillbaka hen åt det håll hen var vänd. Båda utlöses bara för en spelares egen förflyttning, så `cause` i `"player_move_block"` är alltid `MOVE_CAUSE_WALK` i dag. Det som förflyttningen orsakade före det, som stegljud eller en nollställning av fallet, finns kvar.

## Flöden {#floods}

En klient kan utlösa vissa händelser så ofta den vill: `"status_ping"`, `"pre_auth"`, `"player_login"`, `"configuration_start"`, `"code_of_conduct"` och `"connection_configured"` genom att ansluta, och `"player_move"`, `"player_move_block"`, `"player_client_tick_end"`, `"tab_complete"` och `"block_break"` i spelet. Deras hanterare, en spelares pluginkommandon och deras förslag, och de råa nätverkskrokarna som en klients paket når körs på pluginens budget för klienter, skild från dess tickbudget, så en klient som skickar så fort den kan inaktiverar aldrig en plugin vars hanterare är snabba. Det gäller även `"configuration_click"`, `"cookie_answer"` och `"query"`, den sista för adressen den kom från.

- Varje anrop får hela tickbudgeten för sig självt, och är en krasch bara om det ensamt överskrider den. En hanterare som är långsam vid varje anrop inaktiveras ändå efter `plugin-fault-limit` krascher.
- I en tick delar anropen utom de råa nätverkskrokarnas ytterligare en tickbudget, och en klients anrop tar högst en fjärdedel av den. En klient är en spelare när hens anslutning konfigureras, och före det adressen som dess anslutningar kommer från, som för inloggningar som väntar.
- En händelsehanterares anrop som skulle starta efter dess klients fjärdedel, eller efter den delade budgeten, körs inte och är ingen krasch. En ping får serverns egen status, en inloggning väntar på en senare tick, förslag förblir som de var och ett kommando misslyckas. En förflyttning eller ett brytande avvisas, som om det avbrutits, där en hanterare som kunde avbryta det inte kördes, så ett flöde kan inte ta sig förbi en kontroll: en avvisad förflyttning skickar tillbaka spelaren.
- Det som en klients anrop överskrider sin fjärdedel med dras från dess fjärdedelar i tickarna efteråt, så en klient vars enda anrop tar större delen av budgeten väntar flera tickar före sitt nästa. En spelares första anrop i en tick körs även när den delade budgeten är förbrukad, om hen inte fortfarande är skyldig tid på det sättet, så andras flöden kan inte hindra att en spelares första händelse i en tick blir hörd. En adress får inget sådant anrop.
- En rå nätverkskroks anrop, för ett paket som en klient skickar, en konfigurationsuppgift, en egen payload eller ett inloggningssvar, körs alltid, eftersom att hoppa över det skulle neka klienten, få den att fastna eller släppa det den skickade förbi kroken okontrollerat. Dess tid räknas mot dess klients fjärdedel, så en klient som översvämmar en krok får sina egna händelsehanterares anrop överhoppade, men inte mot den delade budgeten, så den får ingen annan klients anrop överhoppade. När en kroks anrop tar en klient förbi dess fjärdedel hanterar servern inga av den klientens andra paket förrän nästa tick, och fortsätter sedan där den stannade: varje paket når fortfarande krokarna, i ordning, några tickar senare vid ett flöde, och ticken förblir begränsad. Det som klienten skickar under tiden väntar i serverns minne, så där obetrodda klienter kan nå en plugins kanal, sätt också `rate-limit` i `server.properties`.

En hanterare som måste se varje händelse från en klient, som en anti-fusk-kontroll av förflyttningar, måste ta långt under en fjärdedel av tickbudgeten för alla den klientens händelser i en tick: efter det avvisas klientens förflyttningar till en senare tick. Servern besvarar en begäran om förslag per spelare och tick, som vanilla gör.

## En plugins egna händelser {#a-plugins-own-events}

En struct med `@event` och ett namn är en händelse som pluginen definierar när den laddas. Varje fält skickas till prenumeranter; ett med `@mutable` kan ändras av dem, och resten är skrivskyddade. Ett fält kan inte vara valfritt. `fire` kör prenumeranterna innan den returnerar, i ordningen och med avbrotten ovan, och ger tillbaka om händelsen slutade avbruten och dess fält som de lämnade dem.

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

En annan plugin prenumererar med `@on` och händelsens plugin och namn, och beror på den pluginen så att den laddas först. Laddningen misslyckas om händelsen inte finns; med `optional: true` utelämnas hanteraren i stället. Detsamma gäller en inbyggd händelse som en äldre server inte har.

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

Hanterare körs i utlösarens omfång, och bara de vars kontext passar det: `RegionCtx` i en region, `GlobalCtx` i den globala fasen och `u64` i båda. Var och en körs som ett tjänsteanrop gör, på det som utlösarens anrop har kvar, och tillsammans med tjänsterna som de anropar är de högst 4 anrop djupa. En hanterare som misslyckas ändrar ingenting, och nästa körs. En som stoppas för tid ändrar inte heller något, och som när ett tjänsteanrop förbrukar den dirigerade budgeten körs ingen senare hanterare i den utlösningen; dess nästa anrop körs som förut. En plugin hör inte sina egna händelser. Värden kontrollerar fältnamn och kända NBT-typer vid utlösning, även utan prenumeranter, och kontrollerar kända typer vid fältändringar. Typfel, även i listelement, returnerar `bad_argument`. Egna typnamn beskriver inte sin NBT-layout. Där ingen hanterare sätter ett fält får utlösaren tillbaka bytena den skickade.

En live-omladdning behåller en händelses id och prenumeranter. Den nya versionen kan lägga till fält, men en som tar bort ett fält eller ändrar dess typ eller om det är föränderligt laddas inte om.

## Entitetsfilter {#entity-filters}

Vissa händelser handlar om entiteter, och ofta bryr sig en plugin bara om några få typer. `@entity_filter` på en tom struct säger vilka, och `@on` tar structens namn som sitt `filter`. Hanteraren körs då för de entiteter som går igenom, och de andra kostar inte pluginen något.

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

En entitet måste uppfylla varje argument som anges. `types` är ett eller flera id:n för entitetstyper, där en räcker. `type_tag` är en tagg för entitetstyper, utan `#`. `category` är en mobbkategori, som `monster` eller `creature`; `misc` är det som inte uppstår av sig självt, som föremål, båtar, bybor och spelare. Id:n utan namnrymd är vanillas, och en plugins egna entitetstyper fungerar också. En typ eller tagg som servern inte har matchar ingenting och loggas. Taggar läses om efter `/reload`. `Livestock.has(ctx, entity)` frågar om en entitet i vilket regionanrop som helst.

`filter` fungerar för `"entity_death"`, `"entity_land"`, `"mob_block_contact"`, `"player_attack_entity"`, `"player_spin_contact"`, `"player_interact_entity"`, `"effect_apply"`, `"entity_effect_tick"`, `"sulfur_launch"`, `"projectile_enter_liquid"`, `"projectile_hit"`, `"portal_use"` och `"portal_exit"`. För `"projectile_hit"` och `"projectile_enter_liquid"` tittar det på projektilen, inte på det den träffar. I en plugin har en hanterare med filter sin händelse och prioritet för sig själv, så ge nästa en annan prioritet. En plugin kan skapa upp till 64 filter.

## Anrop {#calls}

Attributen gör de här anropen; en plugin utan SDK:n gör dem själv.

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `event_subscribe` | Prenumererar på en händelse med en prioritet, vid laddningen. `@on` anropar det. | `missing_capability` för en händelse som [kräver en behörighet](#events-that-need-another-capability) som pluginen inte har, `conflict` för en andra prenumeration med samma prioritet, `denied` för pluginens egen händelse, `not_found` för en pluginhändelse som ingen har definierat, `bad_argument` för en inbyggd händelse som den här servern inte har eller en prioritet bortom `Observe`, `wrong_phase` efter laddningen. |
| `event_subscribe_filtered` | Prenumererar på en händelse för de entiteter som ett [filter](#entity-filters) släpper igenom, vid laddningen. `@on` anropar det när det finns ett `filter`. | Som `event_subscribe`, och `bad_argument` för en händelse som inte tar något filter, `bad_handle` eller `stale_handle` för ett filter som inte är pluginens. |
| `event_cancel` | Avbryter eller häver avbrottet av den aktuella händelsen. | `denied` i en `Observe`-hanterare, för en händelse som inte kan avbrytas, eller för att ta tillbaka ett veto mot en `"player_break_check"` eller `"block_break_check"`, `wrong_phase` utanför en händelsehanterare. |
| `event_levels` | Säger på vilka av sex nivåer pluginen hör en inbyggd händelse som den prenumererar på, när som helst. | `bad_argument` för en nivå som inte finns eller en plugins egen händelse. `not_found` för en händelse som pluginen inte prenumererar på. |
| `event_cancelled` | Om den aktuella händelsen hittills är avbruten. | `wrong_phase` utanför en händelsehanterare. |
| `event_flags` | Vad hanteraren kan göra med den aktuella händelsen, som `EVENT_FLAG_`-bitar: om den kan avbryta den eller ändra ett fält, och om den hittills är avbruten. | `wrong_phase` utanför en händelsehanterare. |
| `event_set_field` | Ändrar ett av den aktuella händelsens föränderliga fält, som NBT. Tomma bytes utelämnar ett valfritt fält. | `not_found` för ett fält som händelsen inte har, `denied` för ett som inte är föränderligt eller inte längre kan ändras, eller i en `Observe`-hanterare, `bad_argument` för ett värde av fel typ eller utanför gränserna, eller för ett föremål som är ogiltigt eller inte kan sparas, till exempel ett okänt, `missing_capability` för kommandot i en `"command_preprocess"` från konsolen eller i en `"player_sign_command"` utan `console`. Att ange eller ta bort `velocity` i `portal_exit` utan `world_write` ger `missing_capability`. |
| `event_define` | Definierar en händelse som pluginen själv har, vid laddningen, från en `@event`-struct, och ger dess id. | `bad_argument` för ett felaktigt namn eller schema, `conflict` för ett namn som definierats två gånger i en laddning, `budget_exceeded` efter 256 händelser. |
| `event_lookup` | Hittar en annan plugins händelse via pluginens id och händelsens namn, vid laddningen. `@on` anropar det. | `not_found` där pluginen inte är laddad eller inte har någon sådan händelse. |
| `event_fire` | Utlöser en av pluginens händelser, kör dess prenumeranter i det här omfånget, och ger tillbaka om den slutade avbruten och dess fält. | `denied` för en annan plugins händelse och i `on_unload`, en behörighetsleverantörs anrop eller ett `mob_ai`-anrop, `not_found` för en okänd, `bad_argument` för en payload utan exakt händelsens fält, med ett värde av fel typ, med ett fälts namn två gånger eller i en längre form än nödvändigt eller med en rå nollbyte i en sträng, eller för en över 1 MiB, oavsett om någon prenumererar, `wrong_phase` vid laddningen. |

## Händelser som kräver en behörighet till {#events-that-need-another-capability}

Varje hanterare kräver `events`. De här kräver en till, och att prenumerera utan den returnerar `missing_capability`:

| Händelse | Kräver också |
| --- | --- |
| `"block_break_check"`, `"block_break_committed"`, `"item_pickup_committed"`, `"world_restore_result"` | `action_audit`, även för att observera |
| `"player_break_check"`, utom med `Observe` | `protect_mining` |
| `"player_mined"`, `"player_break_result"` | `mine_as_player` |
| `"service_change"` | `messaging` |
| `"virtual_menu"` | `virtual` |
| `"player_teleport_result"` | `world_write` |
| `"terrain_result"` | `world_write` |
| `"plugin_broadcast"` | `broadcast_filter` |
| `"player_profile_result"` | `net_http` |

Som standard beviljar servern behörigheterna som begärs för dessa händelser om inte operatören nekar dem. Med `require-trusted-plugins=true` behöver `action_audit`, `protect_mining`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `mine_as_player` och `mine_from_origin` var sin `grant` i `plugins/capabilities.toml`, även för en plugin i `trusted-plugins`. Se [behörigheter](capabilities-and-budgets.md#capabilities).

Importera `calcite.broadcasts.{Broadcast}` och använd `var notice = try Broadcast.read(event)` i en global hanterare för `plugin_broadcast`. Servern kontrollerar först behörigheten. Bara spelare i `notice.players` kan få meddelandet. Det skrivskyddade fältet `notice.plugin` visar avsändarens ID. Ett insticksprogram får även sina egna utskick.

`Broadcast.replace` ändrar texten och `Broadcast.to_console` styr kopian till konsolen. Använd `try notice.exclude(ctx, players)` för att utesluta fler spelare utan att ändra tidigare filters val. Om du skriver till `excluded_recipients` direkt med `event_set_field` ersätts hela listan. Ett senare filter kan återkalla ett avbrott. Servern loggar vilket insticksprogram som ändrat vad. Loggposten innehåller varken texten eller mottagarlistan.

Om ett filter misslyckas eller överskrider sin tidsgräns fortsätter leveransen utan filtrets ändringar. Om meddelandet och mottagarlistan tillsammans är för stora för händelsen varnar servern och skickar originalet till konsolen och de behöriga spelarna. Medan händelsen behandlas ger `server_broadcast` svaret `denied` även via en tjänst. En schemalagd uppgift eller ett köat konsolkommando kan fortfarande göra ett utskick senare. Signerad chatt, direktmeddelanden, `/say`, `/tellraw` och meddelanden om inloggningar, utloggningar, dödsfall och framsteg går utanför händelsen.

## Händelser {#events}

Varje fält är en NBT-tagg: ett handtag som `player` är en long, en position en int-array med 3. Ett fält markerat med `*` kan ändras. Ett markerat med `?` kan saknas, så läs det med ett reservvärde. Varje fält finns i [händelsereferensen](api/events.md).

### Anslutningar {#connections}

Dessa körs i nätomfånget, med en `NetCtx`, utom `"resource_pack_status"` i spelet.

| Händelse | Kan avbrytas | Fält |
| --- | --- | --- |
| `"status_ping"` | ja | `connection`, `protocol`*, `motd`*, `online`*, `max_players`*, `version_name`*, `sample`*, `hide_players`*, `icon`*?, `contact`* |
| `"pre_auth"` | ja | `connection`, `name`, `address`, `reason`* |
| `"configuration_start"` | nej | `connection`, `player` |
| `"login_profile"` | ja | `connection`, `player`, `address`, `transferred`, `name`*, `uuid`*, `properties`*, `reason`*, `hold`*, `left` |
| `"player_login"` | ja | `connection`, `player`, `address`, `transferred`, `reason`* |
| `"player_entering"` | ja | `connection`, `player`, `address`, `transferred`, `reason`*, `waived`? |
| `"resource_pack_status"` | nej | `connection`?, `player`?, `pack`, `action` |
| `"code_of_conduct"` | nej | `connection`, `player`, `text`*? |
| `"connection_configured"` | nej | `connection`, `player`, `hold`* |
| `"configuration_click"` | nej | `connection`, `player`, `id`, `payload`? |
| `"cookie_answer"` | nej | `connection`, `player`, `key`, `value`? |

I `"status_ping"` börjar `protocol` som versionen som klienten sade att den talar. Att ändra det ändrar numret i svaret, som avgör om klienten visar servern som kompatibel. Bara en plugin med `api_version` 1.193 eller nyare, eller en som är gjord av en Java-plugin, kan avbryta händelsen. Andra får `denied`.

`"resource_pack_status"` rapporterar vad en klient säger att den gjorde med ett resurspaket: `pack` är paketets UUID och `action` statusen. Medan spelaren konfigureras har den `connection` och körs i nätomfånget. I spelet har den `player` och körs i spelarens region. En hanterare med `NetCtx` får bara det första fallet, och en med `RegionCtx` bara det andra. En med `u64` får båda och tittar på vilket fält som finns. Händelsen ändrar inte vad servern gör med ett obligatoriskt paket.

`"connection_configured"` utlöses när servern inte har mer att fråga en klient under konfigurationen om och bara spelarens plats i världen återstår att förbereda. En hanterare som sätter `hold` håller kvar klienten där, till exempel för att visa den en dialog med `connection_act` och vänta på `"configuration_click"`, tills pluginen anropar `connection_go_on`. En plugin kan bara släppa det den själv håller, och klienten går vidare när ingen plugin håller kvar den. En plugin som stängs av eller laddas om släpper allt den höll. En klient som hålls kvar måste fortfarande svara på keep-alive, är inte online och räknas inte mot `max-players`, som kontrolleras vid inloggningen och igen när spelaren kommer in. Efter 5 minuter står det en gång i loggen vem som hålls kvar och av vilka pluginer. En hot restart ber en klient som hålls kvar att ansluta igen, som den gör med alla klienter under konfigurationen, och en omladdning som ändrar synkroniserade register avvisas så länge det finns en. Om en hanterare inte kördes för att budgeten för klienter var slut tillfrågas alla igen en tick senare.

`"player_login"` utlöses när servern har kontrollerat spelarens bannlysning, vitlistan och om det finns plats. Där servern nekar inloggningen startar händelsen avbruten med serverns orsak, och att häva avbrottet släpper spelaren förbi kontrollen som nekade hen, fast serverns andra kontroller fortfarande gäller. Att avbryta en inloggning som servern släppte in nekar den med `reason`. Spelaren är inte online än, men en hanterare kan fråga `player_op_level` och `permission_check_default` om hen. Servern står stilla för den här händelsen, så ett plugin som får hålla upp den kan fråga en databas eller webben här och vänta på svaret med [`async_wait`](async-io.md#the-calls).

`"player_entering"` är sista chansen att avvisa en spelare. Den utlöses när spelarens konfiguration är klar, precis innan hen går med, och fungerar som `"player_login"`: den börjar avbruten om servern avvisar hen nu, för en bannlysning som gjorts eller en plats som tagits sedan hen loggade in. Om ett plugin släppte hen förbi en av serverns kontroller vid `"player_login"` avvisar den kontrollen inte hen igen, och `waived` har orsaken den skulle ha gett. Händelsen kommer efter resurspaketen och de andra konfigurationsuppgifterna, så ett plugin som väntar på en av dem kan avgöra det här.

`"login_profile"` utlöses före det, när det är avgjort vem en klient är och inget annat har kontrollerats. En hanterare kan ändra `name`, `uuid` och `properties`, och allt efteråt går efter det som den sista lämnade: `"player_login"`, avstängningarna, vitlistan, operatörslistan, vem som redan är inloggad och spelarfilen. Alla plugin kan ändra `properties`, där skinnet finns. Att ändra `name` eller `uuid` kräver `auth`, och loggen säger vilket plugin som släppte in vem som vem. En klient avvisas om den blir kvar med ett namn eller UUID som ingen spelare kan ha, eller om en hanterare misslyckas. Har servern en autentiseringsleverantör svarar den först. En klient som en lokal identitetsleverantör gick i god för behåller sitt namn och UUID. En spelare med ett annat UUID än klientens eget har ingen signerad chatt, eftersom klientens nyckel gäller dess eget. En hanterare som måste vänta på något, till exempel en databas, sätter `hold`. Då väntar bara den här inloggningen, tills pluginen anropar `connection_go_on`, och samma hanterare får händelsen igen med det den lämnade. Hanterarna efter den följer. En inloggning tar högst 30 sekunder, och klienten avvisas efter det, eller om pluginen som håller kvar den stängs av eller laddas om. Om klienten försvinner medan inloggningen hålls får hanterarna ändå händelsen till slutet, med `left` satt, och det de lämnar leder inte till något. Det är slut senast en minut efter att inloggningen började.

En tick utlöser högst 16 `"player_login"`-händelser, och en inloggning utöver det, eller en vars hanterare inte kördes, väntar på en senare tick som vid `"pre_auth"` nedan, en inloggning från en adress i taget.

En tick utlöser högst 16 `"status_ping"`- och 16 `"pre_auth"`-händelser, så en motpart som öppnar anslutning efter anslutning kan inte få hanterarna anropade för var och en. Tickar som servern kör tidigt, som när den kommer ikapp, startar en ny räkning först en halv ticks tid eller mer efter att den förra gjorde det, så en ticks tid utlöser högst dubbelt så många. En ping utöver det får serverns egen status, som utan plugin. En inloggning utöver det väntar på en senare tick, i den ordning anslutningarna kom, och tillfrågas då. En inloggning vars hanterare inte kördes, som när pluginens budget för klienter eller dess adress andel av den är förbrukad, väntar också, och varje hanterare tillfrågas igen, så en `"pre_auth"`-hanterare kan se en inloggning mer än en gång. En inloggning från en adress väntar åt gången: en IPv4-adress, eller en IPv6-adress första 48 bitar, och bakom Velocity adressen som proxyn vidarebefordrar. En annan inloggning från den adressen medan en väntar nekas som ett försök för tidigt, utan att hanterarna tillfrågas. En motpart med många adresser kan ändå fördröja inloggningar på det här sättet: var och en väntar en tick för varje 16 före den, och en inloggning får tidsgräns efter 30 sekunder. Ingen inloggning går vidare innan varje aktiverad plugins hanterare har körts. En inaktiverad plugins hanterare körs inte längre, så när krascher inaktiverar en plugin, till exempel en `"status_ping"`-hanterare som överskrider sin budget vid varje anrop, kontrollerar dess `"pre_auth"`-hanterare inte längre inloggningar. Pingar ensamma, hur många som helst, inaktiverar inte en plugin vars hanterare är snabb: se [Flöden](#floods).

### Spelare {#players}

| Händelse | Kan avbrytas | Fält |
| --- | --- | --- |
| `"player_join_place"` | nej | `connection`, `player`, `world`*, `at`*, `yaw`*, `pitch`*, `first` |
| `"player_arriving"` | nej | `player` |
| `"player_join"` | nej | `player`, `message`*?, `to_player`*? |
| `"hot_restart_adopt"` | nej | `player`, `how`, `connection`, `address`, `transferred` |
| `"player_quit"` | nej | `player`, `message`*?, `cause`, `kicked`? |
| `"player_kick"` | ja | `player`, `reason`*, `by_plugin`, `leave_message`*?, `cause`? |
| `"player_transfer"` | ja | `player`, `host`*, `port`* |
| `"player_change_server"` | ja | `player`, `server`* |
| `"player_move"` | ja | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"player_move_block"` | ja | `player`, `from`, `to`, `cause` |
| `"tab_complete"` | nej | `player`, `command`, `suggestions`*, `from`*, `length`*, `tooltips`* |
| `"player_teleport"` | ja | `player`, `from`, `to`*, `to_world`*, `cause`, `relatives`, `gateway`?, `yaw`*?, `pitch`*? |
| `"player_change_world"` | nej | `player`, `from`, `to` |
| `"player_respawn"` | nej | `player`, `world`*, `at`*, `reason`, `yaw`*, `pitch`*, `kind`, `missing`, `ends`, `asked` |
| `"player_death"` | ja | `player`, `pos`, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `killer`?, `weapon`?, `message`*?, `screen_message`*?, `show_messages`*?, `keep_inventory`*?, `keep_level`*?, `keep_items`*?, `respawn_xp`*?, `respawn_level`*?, `respawn_total_xp`*?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"player_chat"` | ja | `player`, `message`, `filter_mask`*?, `excluded_recipients`*?, `shown`*?, `by_plugin`? |
| `"command_preprocess"` | ja | `player`?, `command`*, `rcon`? |
| `"block_command"` | ja | `world`, `pos`?, `minecart`?, `name`, `command`* |
| `"unknown_command"` | nej | `player`?, `command`, `message`*?, `rcon`?, `world`?, `pos`?, `minecart`?, `name`? |
| `"commands_sent"` | nej | `player`, `commands`*, `trees`* |
| `"player_interact_block"` | ja | `player`, `pos`, `face`, `hand`, `at`, `item`?, `use_block`*, `use_item`* |
| `"player_interact_entity"` | ja | `player`, `entity`, `hand`, `drop_leads`*, `at` |
| `"player_sign_command"` | ja | `player`, `world`, `pos`, `front`, `command`* |
| `"player_sign_change"` | ja | `player`, `world`, `pos`, `front`, `lines`* |
| `"player_book_edit"` | ja | `player`, `slot`, `pages`*, `title`*? |
| `"player_custom_click"` | nej | `player`, `action`, `payload`? |
| `"player_game_mode_change"` | ja | `player`, `old`, `new`, `cause` |
| `"player_bed_enter"` | ja | `player`, `world`, `pos` |
| `"player_bed_leave"` | nej | `player`, `world`, `pos` |
| `"player_attack_block"` | ja | `player`, `world`, `pos`, `face`, `state`, `item`? |
| `"player_attack_entity"` | ja | `player`, `entity`, `aimed`? |
| `"player_block_contact"` | ja | `player`, `world`, `pos`, `state` |
| `"player_spin_contact"` | ja | `player`, `entity` |
| `"player_boxes_changed"` | nej | `player`, `world`, `change` |
| `"player_experience_gain"` | ja | `player`, `amount`*, `reason`, `entity`? |
| `"player_level_change"` | nej | `player`, `old_level`, `new_level` |
| `"player_advancement_criterion"` | ja | `player`, `advancement`, `criterion` |
| `"player_advancement_awarded"` | nej | `player`, `advancement`, `criterion` |
| `"player_use_item"` | ja | `player`, `hand`, `item`, `sneaking`, `handled`*, `cooldown_ticks`*, `after_use`*?, `block`?, `face`?, `at`? |
| `"bucket_use"` | ja | `player`, `world`, `pos`, `clicked`, `face`, `hand`, `fills`, `item`, `result`*, `entity`? |
| `"player_swing"` | ja | `player`, `hand`, `item`?, `sneaking`, `block`?, `face`?, `entity`? |
| `"player_hit_block"` | ja | `player`, `pos`, `face`, `item`?, `instant`*, `stays`? |
| `"player_dig_abort"` | nej | `player`, `pos`, `item`? |
| `"player_release_item"` | nej | `player`, `hand`, `item`, `ticks` |
| `"item_cooldown"` | ja | `player`, `group`, `item`?, `ticks`* |
| `"map_fill"` | nej | `player`, `item`, `map`* |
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
| `"egg_throw"` | nej | `player`, `uuid`, `entity_id`, `nbt`, `hatches`*, `count`* |
| `"sign_open"` | ja | `player`, `pos`, `front`, `cause` |
| `"sign_written"` | ja | `player`, `world`, `pos`, `front`, `lines` |
| `"deep_sleep"` | ja | `player` |
| `"flower_pot"` | ja | `player`, `pos`, `item`, `places` |
| `"move_failed"` | nej | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch`, `reason`, `allowed`*, `logged`* |
| `"player_velocity"` | ja | `player`, `velocity`*, `before`? |
| `"player_riptide"` | ja | `player`, `item`, `velocity` |
| `"advancement_criterion"` | ja | `player`, `advancement`, `criterion`, `granted` |
| `"advancement_done"` | nej | `player`, `advancement`, `message`*? |
| `"block_harvest"` | ja | `player`, `pos`, `hand`, `items`* |
| `"bucket_entity"` | ja | `player`, `entity`, `item`, `result`, `hand` |
| `"recipe_discover"` | ja | `player`, `recipe`, `notify`* |
| `"inventory_slot_change"` | nej | `player`, `slot`, `raw_slot`, `old`?, `item`?, `triggers`* |
| `"player_hide"` | nej | `player`, `uuid`, `hidden` |
| `"player_bed"` | ja | `player`, `world`, `pos`, `what`, `result`, `allows`*, `explodes`*?, `message`*?, `may_sleep`?, `sets_spawn`? |
| `"player_fish"` | ja | `player`, `hook`, `state`, `caught`?, `xp`*, `hand` |
| `"player_food"` | ja | `player`, `food`*, `item`?, `why`, `whole` |
| `"player_exhaustion"` | ja | `player`, `why`, `amount`* |
| `"player_lunge"` | ja | `player`, `power`* |
| `"player_statistic"` | ja | `player`, `kind`, `value`, `was`, `now` |
| `"merchant_trade"` | ja | `player`, `merchant`?, `offer`*, `gives_xp`*, `counts`* |
| `"player_spawn_set"` | ja | `player`, `why`, `world`*, `to`*, `yaw`*, `pitch`*, `forced`*, `tells`*, `message`* |
| `"player_input"` | nej | `player`, `input` |
| `"player_use_unknown"` | nej | `player`, `entity_id`, `attack`, `hand`?, `at`? |
| `"player_toggle"` | ja | `player`, `what`, `on` |
| `"client_payload"` | nej | `player`, `channel`, `payload` |
| `"client_channels"` | nej | `player`, `channels`, `added` |
| `"client_options"` | nej | `player`, `options`, `before` |
| `"player_op_change"` | nej | `player`, `old_level`, `new_level` |
| `"player_loaded"` | nej | `player`, `timeout` |
| `"custom_click"` | nej | `player`, `id`, `payload`? |
| `"player_client_tick_end"` | nej | `player` |
| `"player_slot_change"` | ja | `player`, `old_slot`, `new_slot` |
| `"virtual_interact"` | nej | `player`, `object`, `action`, `hand`?, `hit`?, `secondary`? |
| `"player_respawned"` | nej | `player` |

En spelare som en hot restart förde vidare får `"hot_restart_adopt"` i stället för `"player_join"`, aldrig båda. `how` anger om hen hölls kvar i spelet, skickades genom konfigurationen igen, eller skickades bort med en överföring och kom tillbaka. Ingen får veta att hen anslöt, så det finns inget meddelande.

Varje hanterare för `"player_join"`, `"player_kick"`, `"player_quit"`, `"player_transfer"`, `"player_change_server"` och `"hot_restart_adopt"` får sin egen hela tickbudget. Den debiteras bara den spelaren och hoppas inte över när spelarens andel är förbrukad. En hanterare som överskrider sin egen gräns kan ändå få pluginen att krascha.

I `"player_quit"` kan du fortfarande ändra spelaren som lämnar med `entity_act` och genom inventariet, och det sparas med spelaren. Den som dödas där är död vid nästa besök, och det spelaren bar faller. Teleporteringar, `entity_damage`, `entity_add_effect` och de andra `entity_`-funktionerna som väntar tills anropet är klart når inte längre spelaren.

`"player_kick"` utlöses en gång per inloggat mål för `/kick` före frånkopplingen, och för en plugins `player_kick` när anropet är över, med `by_plugin` satt. Att avbryta håller den spelaren inloggad och utesluter hen från kommandots resultat. En redigerad `reason` visas både på frånkopplingsskärmen och i kommandots återkoppling. Bannlysningar, protokollfel, frånkopplingar via hantering och förlorade anslutningar utlöser inte den här händelsen.

Sedan 1.99 innehåller det skrivskyddade fältet `cause` ett värde av typen `QuitCause`. Läs det med `let cause: u32? = e.get("cause")`. När den andra änden stänger anslutningen eller orsaken är okänd är värdet `disconnected`. En utsparkning eller avstängning ger `kicked`, en passerad tidsgräns `timed_out`, ett paketfel `fault` och andra beslut från servern `server`. Bara när porten släpper vidare spelaren blir värdet `transferred`. Att begära en överföring, avbryta en utsparkning eller påbörja en ny konfiguration utlöser i sig inget avsked. `cause` är oförändrat även om du ändrar eller utelämnar `message`.

En spelare som varit inaktiv för länge ger `idle`, och en vars konto loggade in igen ger `replaced`. Ett plugins `connection_disconnect` räknas som en utsparkning. Efter `/transfer` eller `player_transfer` stänger klienten själv anslutningen, vilket ger `disconnected`. På en äldre server ger `e.get` `none`. Senare versioner kan få fler orsaker, så behandla en du inte känner till som `server`.

`"player_transfer"` utlöses innan `/transfer` eller en plugins `player_transfer`-anrop skickar en spelare till en annan server. Att avbryta den håller kvar spelaren här, och `/transfer` räknar inte hen. En hanterare kan ändra `host` och `port`; en tom värd, eller en port utanför 1 till 65535, behåller den föregående. En hot restarts egna överföringar utlöser den inte.

`"player_change_server"` utlöses innan en plugins `player_change_server`-anrop skickar en spelare till en annan server i [nätverket](../guide/network.md). Att avbryta den håller kvar spelaren här. En hanterare kan ändra `server`; ett ID som inte är en annan server i nätverket behåller det föregående. Den utlöses inte när nätverket skickar tillbaka en spelare till ingångsservern, till exempel efter en utkastning. Dess hanterare kan inte anropa `player_change_server`, `player_transfer` eller `player_kick`.

I `net` lägger `player_kick` begäran i kö. Händelsen utlöses när återanropet har avslutats och anslutningen är tillbaka på sin plats. En hanterare för utkastning kan avbryta den och anropa `player_transfer` för att skicka spelaren till en annan server. Båda hanterarna nekar `player_kick`. Bara hanteraren för överföring nekar `player_transfer`.

`"player_move"` utlöses för varje förflyttningspaket som ändrar var spelaren är eller åt vilket håll hen är vänd, när servern har tagit emot förflyttningen, och före `"player_move_block"`, som inte utlöses om den avbryts. `to_yaw` och `to_pitch` är som servern behåller dem, yaw från -180 till 180 och pitch från -90 till 90. Förflyttningar medan spelaren rider eller sover, eller medan servern väntar på svaret på en teleport, utlöser den inte.

Från och med API 1.96 ger `"player_teleport"` de ursprungliga `TeleportRelative`-flaggorna i `e.get<u32>("relatives")`. Till exempel betyder `TELEPORT_RELATIVE_X` att klienten lägger till en förskjutning till sin nuvarande X-koordinat. `player_move_by` sätter alla nio flaggor. En enderpärla sätter `yaw` och `pitch`. Netherportaler, portaler av typen `end_gateway` och körfrukt sätter även de fyra hastighetsflaggorna. På väg in i End sätts samma flaggor utom `yaw`. På väg ut ur End, vid `/tp` till en entitet och vid andra teleporteringar från pluginer sätts inga. En `/tp` till en annan värld sätter aldrig positionsflaggorna, och en med `facing` vänder spelaren efter förflyttningen. Läs och skriv alltid `to` med absoluta koordinater. Om `to_world` efter den sista hanteraren skiljer sig från den begärda världen tar servern bort de tre positionsflaggorna från paketet som skickas. Alla hanterare ser fortfarande de ursprungliga flaggorna.

`"tab_complete"` utlöses när en spelare ber om ett kommandos förslag. En hanterare kan lägga till, ta bort eller ändra ordning på `suggestions`. Ett förslag som fanns där behåller sitt verktygstips; ett nytt har inget. Servern skickar sedan de första 1000, vart och ett ersätter samma del av kommandot. En hanterare som sätter `tooltips` bestämmer alla, och `from` och `length` ändrar vilken del av kommandot förslagen ersätter.

`"player_chat"` utlöses innan servern sänder vanlig spelarchatt, efter serverns textfilter, på klientens budget. Att avbryta kastar meddelandet för alla. En pluginmask når varje mottagare utom avsändaren, oavsett deras inställning för textfilter. Vanillas mask behåller sitt vanliga beteende där man väljer att delta om pluginen inte sätter en giltig mask. Den signerade texten ändras aldrig. `shown` lägger andra ord bredvid den, egna för varje spelare om du vill, som klienten visar i dess ställe (D3009).

Den valfria `filter_mask` är ett compound med en `type` som är `pass_through`, `fully_filtered` eller `partially_filtered`. För en partiell mask är `mask` en long-array vars bitar markerar UTF-16-kodenheter, minst signifikanta biten först. Servern ignorerar en ogiltig mask.

För att dölja ett meddelande för vissa spelare sätter du `excluded_recipients` till en lista med spelarhandtag, till exempel alla som ignorerar avsändaren. Avsändaren kan också stå i den. En hanterare som sätter listan ersätter den föregående, så läs den först och lägg till i den. Handtag som är inaktuella, upprepade eller inte är en spelares gör ingenting.

`"command_preprocess"` körs före en spelares kommando, i hens region. Den körs också i den globala instansen för konsolkommandon, där `player` saknas. Hanteraren tar `u64` och får båda. Skapa kontexten för anropen från den token: `RegionCtx { token: token }` när `player` finns och `GlobalCtx { token: token }` när den saknas. Att avbryta hoppar över kommandot. Att ändra `command` för konsolen kräver behörigheten `console`. Skriv det utan det `/` som en spelare skriver. Ett `command` som ändrats till att börja med `/` körs bara om en plugins kommando har det namnet, till exempel `//set`. Annars hoppas det över.

`"player_sign_command"` körs i spelarens region före varje `run_command`-åtgärd på den sida av skylten som spelaren klickade på. `front` är sant för framsidan. Skylten måste tillåta operatörsfunktioner. Kommandot körs från skyltens mitt med spelledarens behörighet. Bara ett plugin med `console` får ändra `command`. Samma regler för snedstreck gäller som för `"command_preprocess"`. Om du avbryter stoppas raden och resten av åtgärderna för klicket. Detsamma händer om en hanterare misslyckas, gör slut på sin budget eller lämnar ett kommando som servern avvisar. En senare hanterare kan inte häva avbrottet, och att försöka ger `denied`. Effekterna av tidigare rader och eventuell färg eller vax som redan lagts på finns kvar. En skrivning till spelarens inventarium under anropet ger `conflict`.

`"block_command"` körs i den globala instansen innan ett kommandoblock, eller en gruvvagn med ett, kör sitt kommando. `pos` eller `minecart` säger vilket det är. Den kommer en gång för hela raden, inte igen för det som `execute` kör. Att avbryta gör att kommandot inte körs, och blocket får 0 lyckade körningar. Att ändra `command` kräver `console`, som för konsolens egna. Händelsen utlöses varje gång ett block körs, vilket kan vara varje tick, så håll hanteraren kort.

`"player_bed_enter"` utlöses när inget annat hindrar spelaren från att sova. Avbryt händelsen för att hålla spelaren vaken. Spelet säger inte varför, så skicka ett meddelande. `"player_game_mode_change"` utlöses innan ett spelläge ändras, och `cause` säger vad som ändrar det. En hanterare som vill ha ett annat läge avbryter händelsen och sätter det läget. Ingen tillfrågas om ett läge som en hanterare av den här händelsen sätter med `player_set_game_mode`.

`"player_sign_change"` och `"player_book_edit"` utlöses innan det som en spelare skrev sparas. Ändra `lines`, `pages` eller `title` för att spara något annat. Texten du sätter går inte genom serverns textfilter. De här två och `"player_bed_enter"` använder klientens budget, och inget händer om din hanterare hoppas över på grund av den. Detsamma gäller `"player_game_mode_change"` när `cause` är `client`.

`"player_custom_click"` låter en text eller en dialogknapp anropa ditt plugin. Ge den en `custom`-klickhändelse med ett ID i pluginets namnrymd. En klient kan skicka vilket ID och innehåll som helst när den vill, så kontrollera vad spelaren får göra innan du agerar på det.

Block-, föremåls- och entitetsinteraktioner körs på klientens budget. Att avbryta en block- eller entitetsinteraktion hoppar över dess vanliga åtgärd. I en hanterare för `"player_interact_entity"` läser `entity_snapshot` entiteten som spelaren klickade på.

Från API 1.110 börjar `drop_leads` på `true` för varje `"player_interact_entity"`. Använd `try ctx.event_set_field("drop_leads", to_bytes(Tag.Byte(0)))` för att lossa kopplen utan att de faller som föremål. Klipper du av flera koppel vid samma knut på ett staket slits saxen fortfarande bara en gång. Med `true` gäller de vanliga reglerna. Lossar du ditt eget koppel i kreativt läge släpps fortfarande ingenting. Detta påverkar varken automater eller koppel som går av på grund av avståndet. Att slå på knuten är en attack och inte den här händelsen, så kopplen faller ändå. Det gör även kopplen för en spelare som använder en raket under glidflykt.

`"player_attack_block"` är ett vänsterklick på ett block, innan något händer med det: innan ett notblock spelar, redstonemalm lyser upp eller den första sprickan syns. Den kommer en gång varje gång en spelare börjar på ett block, inte för varje tick som spelaren gräver, och i kreativt läge för varje block som bryts. Använd den till ett verktyg som markerar eller undersöker block, eller för att hindra ett notblock från att spela. För att hindra att ett block bryts avbryter du `"player_break_check"` eller använder en [box](worlds-and-blocks.md#protect-log-and-edit-a-world), eftersom en ändrad klient kan avsluta ett grävande som den aldrig påbörjade. I kreativt läge kommer den också med ett svärd i handen, som inte bryter något där. Att avbryta avslutar grävandet. Spelaren får tillbaka blocket och det som finns i det, och ingen annan ser någon spricka. Spelarens egen klient ritar sprickor så länge knappen hålls nere, vilket en server inte kan stoppa, och när den tror att blocket är brutet börjar den om, så händelsen kommer igen. En åskådare, eller en spelare i äventyrsläge vars verktyg inte kan bryta blocket, skickar inte mer än en `"player_swing"`.

Om du flyttar spelaren utom räckhåll i samma värld stoppas slaget. En flytt till en annan värld sker först efter klicket. Avbryt även händelsen om du vill stoppa slaget.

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

En klient kan skicka `"player_use_item"` för endera handen, även efter att en block- eller entitetsinteraktion passerar. Den garanterar inte att spelaren siktade på luft. Kontrollera `hand`, `item` och `sneaking`. För en egen åtgärd sätter du `handled` till true. Sätt `cooldown_ticks` (0 till 72000), med eller utan `handled`, för att starta en nedkylning för stackens vanliga grupp. Den startar när användningen startar och ersätter föremålets egen nedkylning. Avbrott har företräde och startar ingen nedkylning. En tom hand, en åskådare eller en stack som redan har nedkylning skickar ingen händelse. SDK:ns [föremålsförmågor](inventories.md#item-abilities) gör de här kontrollerna.

Från version 1.57 kan en hanterare med `world_write` använda `after_use` för att förbruka en laddning när den tar över användningen. Behåll föremålets ID och `use_cooldown` och öka inte antalet. En tom sammansatt NBT-tagg tömmer handen. En tom byteföljd drar tillbaka förslaget. `handled` måste vara true när samma hanterare återvänder. `Observe` ser förslaget innan servern kontrollerar handen. Om användningen avbryts eller innehållet i handen ändras slopas både ändringen och nedkylningen. Laddningen förbrukas även om hanteraren teleporterar spelaren.
Med bara `handled` ligger föremålet kvar i spelarens hand. Se [föremålstransaktioner](inventories.md#spending-items-and-giving-rewards) om du vill förbruka det och ge en belöning samtidigt.

`"player_client_tick_end"` utlöses i spelarens region när servern behandlar ett `client_tick_end`-paket, innan den nollställer spelarens rörelseflaggor. Klienten kan skicka flera sådana paket under ett servertick eller inga alls. Om klientens budget tar slut kan hanteraren missa en avisering. Använd `"tick_end"` för att få veta när serverns världsfas är slut.

`"player_swing"` ser en klients begäran om svingning innan servern hanterar den. Den rapporterar huvudhanden, dess föremål om ett hålls, och serverns smygtillstånd. Från API 1.113 kan du avbryta den, och då ser andra spelare inte svingen. Attackstyrkan nollställs ändå. Om en budget hoppar över din hanterare visas svingen. En stöt med spjut och svingen när någon använder ett föremål eller block utlöser inte händelsen. `"player_slot_change"` kan avvisa en annan plats i snabbfältet; servern skickar om den gamla platsen och låter en pågående föremålsanvändning fortsätta. Platserna är 0 till 8.

`"virtual_interact"` talar om för pluginen som spawnade en [entitet som bara finns i paket](virtual-objects.md) att en spelare attackerade eller använde den. `object` är det virtuella objektets handtag. `hand`, `hit` (relativt entiteten) och `secondary` (om spelaren smyger) saknas för en attack, och alla tre är vad klienten påstår, så kontrollera allt som spelar roll.

`"player_respawn"` utlöses innan servern skickar återuppståndelsepaketet, även efter End-eftertexterna. En hanterare kan ändra `world` och `at` för den här återuppståndelsen utan att ändra den sparade spawnpunkten. `"player_change_world"` utlöses efter att spelaren gått in i en annan värld, även vid återuppståndelse.

`"player_bed"` utlöses när en spelare går ur en säng och innan de lägger sig i en, även när sängen inte går att använda. `result` säger då varför. Sätt `allows` till true för att släppa ner dem i den ändå, eller till false för att hålla dem uppe. En säng exploderar i Nether om inte en hanterare sätter `explodes` till false. `message` är vad de får veta. Avbryter du förblir de uppe, utan meddelande och utan explosion.

`"player_death"` utlöses när en spelare håller på att dö, innan någon får veta det och innan något släpps, i regionen där hen är. `source` är skadetypen. `attacker` är den anslutna spelaren som orsakade den dödliga skadan, och `killer` den som servern tillskriver dödandet, vilket kan vara någon annan: en spelare som knuffas ned i lava har en dödare men ingen anfallare. `weapon` är en ögonblicksbild av dödarens vapen i det ögonblicket. `direct` anger om den som orsakade skadan också utdelade den, så det är false för en pil. Alla fem kan saknas.

Avbryter du händelsen lever spelaren vidare med `revive` i hälsa, eller full hälsa om fältet saknas, och inget annat av döden sker. Annars är `message` det alla får veta och det dödsskärmen visar, om inte `screen_message` är satt. `keep_inventory` och `keep_level` börjar som spelregeln `keepInventory` har dem, och de ändrar inte `drops` och `xp`. Ska en spelare behålla allt slår du på båda, tömmer `drops` och sätter `xp` till 0. Ska hen behålla vissa föremål flyttar du dem från `drops` till `keep_items`. Andra hör `sound`, och ingenting om du avbryter händelsen eller tar bort fältet. Det spelaren hade på markören eller i ett tillverkningsrutnät finns inte i `drops`: det faller när spelaren återuppstår eller lämnar servern, och `"item_spill"` frågar om varje bunt, precis som om en bunt du lade till i `drops`. När en hanterare körs är det som faller redan borta ur spelarens inventarium, och det du lägger i det är borta när spelaren återuppstår. En plugin gjord av en Java-plugin hittar fortfarande allt där. Bara en plugin med `api_version` 1.193 eller nyare, eller en som är gjord av en Java-plugin, kan avbryta händelsen. Andra får `denied`.

Den utlöses efter att föremål med Curse of Vanishing är borta och innan något släpps. `drops` är inventariets och utrustningens stackar som är på väg att falla, i platsordning, och `xp` är erfarenheten som är på väg att släppas; med `keepInventory` påslaget (eller för en åskådare) är `drops` tom och `xp` 0. Att ersätta `drops` ändrar vad som hamnar på marken: en tom lista släpper ingenting, vilket en gravplugin kan använda efter att ha lagrat föremålen. Föremål från separata loot-tabeller finns inte i `drops`. Dödsfallet kan inte avbrytas. Servern kan skicka sitt eget dödsmeddelande före eller efter den här händelsen, så räkna inte med ordningen.

### Block, föremål och inventarier {#blocks-items-and-inventories}

| Händelse | Kan avbrytas | Fält |
| --- | --- | --- |
| `"player_break_check"` | ja | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `input_flags`? |
| `"block_break"` | ja | `player`, `pos`, `state`, `drops`*, `xp`*, `input_flags`?, `drop_data`*?, `stays`?, `told`?, `drops_later`*?, `data`? |
| `"player_mined"` | nej | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `xp`, `instant_xp`*, `input_flags`? |
| `"block_place"` | ja | `player`, `pos`, `state`*, `against`, `hand`, `data`*? |
| `"item_drop"` | ja | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |
| `"player_drop_result"` | nej | `player`, `request`, `slot`, `removed`, `emitted`, `entity`?, `reason` |
| `"item_pickup"` | ja | `player`, `entity`, `item`*, `remaining`, `show_pickup`* |
| `"arrow_pickup"` | ja | `player`, `entity`, `item`* |
| `"orb_pickup"` | ja | `player`, `entity` |
| `"block_break_check"` | ja | `player`, `record` |
| `"block_break_committed"` | nej | `player`, `record` |
| `"item_pickup_committed"` | nej | `player`, `record` |
| `"world_restore_result"` | nej | `request`, `world`, `record` |
| `"item_consumed"` | ja | `player`, `item`*, `hand`?, `replacement`*? |
| `"inventory_click"` | ja | `player`, `inventory`, `slot`, `button`, `action`, `carried`?, `reserved_view`?, `reserved_by`?, `loot_prepare`?, `loot_approve`*?, `menu`?, `accepts`?, `gives`?, `most`?, `clicked`?, `info`? |
| `"player_teleport_result"` | nej | `request`, `reason`, `world`?, `position`?, `yaw`?, `pitch`? |
| `"player_profile_result"` | nej | `request`, `cached`, `status`, `profile`? |
| `"recipe_book_place"` | ja | `player`, `inventory`, `recipe`, `all` |
| `"virtual_menu"` | nej | `uuid`, `view`, `key`, `phase`, `size`, `player`?, `slot`?, `button`?, `action`?, `carried`?, `inventory`? |
| `"container_open"` | ja | `player`, `pos`?, `inventory`, `reserved_by`?, `loot_action`*?, `loot_result`?, `info`?, `title`*? |
| `"container_closing"` | nej | `player`, `info`, `reason` |
| `"container_close"` | nej | `player`, `inventory`, `info`?, `reason`? |
| `"craft_item"` | ja | `player`, `recipe`, `result`*, `grid`, `width`, `batch`, `action`, `button` |
| `"player_crafted"` | nej | `player`, `recipe`, `result`, `grid`, `width`, `batch`, `batches`, `action`, `button` |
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
| `"sulfur_launch"` | nej | `entity`, `world`, `pos`, `source`, `velocity`, `motion` |
| `"enchanting_prepare"` | ja | `player`, `pos`?, `item`, `enchantable`, `shelves`, `lapis`, `seed`, `offers`* |
| `"enchanting_apply"` | ja | `player`, `pos`?, `button`, `item`*, `enchantments`*, `clue`?, `clue_level`?, `required_level`, `levels`*, `lapis`* |
| `"player_item_wear"` | nej | `player`, `changes` |
| `"menu_drag"` | ja | `player`, `menu`, `kind`, `slots`, `carried`?, `left`*? |
| `"creative_slot"` | ja | `player`, `slot`, `item`*? |
| `"inventory_close"` | nej | `player` |
| `"swap_hands"` | ja | `player`, `main`*?, `off`*? |
| `"item_break"` | nej | `player`, `item`, `slot` |
| `"menu_result"` | nej | `player`, `info`, `slot`, `result`*?, `recipe`? |
| `"enchant_offers"` | ja | `player`, `info`, `item`, `offers`*, `shelves`, `allowed`*? |
| `"enchant_item"` | ja | `player`, `info`, `item`, `cost`*, `button`, `enchantments`*, `hint`?, `hint_level`? |
| `"trade_select"` | ja | `player`, `info`, `index` |
| `"trade_result"` | nej | `player`, `info`, `index`, `result`? |
| `"bundle_select"` | nej | `player`, `info`, `slot`, `item`, `from`, `to` |
| `"loom_select"` | ja | `player`, `info`, `pattern`* |
| `"stonecutter_select"` | ja | `player`, `info`, `recipe`* |
| `"recipe_place"` | ja | `player`, `info`, `recipe`*, `all`* |
| `"recipe_book_settings"` | nej | `player`, `book`, `open`, `filtering` |
| `"item_spill"` | ja | `player`, `item`*, `uuid`?, `entity_id`?, `nbt`*?, `spawns`*? |

`"sulfur_cube_swallow"` (1.133) En svavelkub har tagit emot ett block från en spelares hand. Avbryt för att låta båda staplarna ligga kvar. Att ändra det föreslagna föremålet kräver `world_write` och lämnar spelarens stapel orörd. `old` saknas när kuben är tom. `item` är ett block. Om det inte ändras går det som vanligt åt ett block, utom i kreativt läge. Ersättningen måste vara obunden, få plats i utrustningsfacket, höra till `#minecraft:sulfur_cube_swallowable` och ha en annan typ än `old`. Om kontrollen eller en hanterare som får avbryta misslyckas ligger båda staplarna kvar. Spelarens inventarium är reserverat under anropet. Upplockning från marken och automater hanteras separat.

`"sulfur_launch"` (1.133) En gejser från kraftfullt svavel har gett en entitet fart uppåt. Varje tillämpad impuls rapporteras, även för spelare. Filtret väljer entiteten som sköts upp. `pos` är blocket och `source` utloppet ovanför vattnet. `velocity` är hastigheten som lades till och `motion` den resulterande hastigheten, båda i block per tick. Enbart en ändring av fallsträckan ger ingen avisering. Anropet hoppas över om plugins inte har någon tid kvar i den ticken.

`"jukebox_playlist_advance"` (1.73) En jukebox ska byta skiva med behållaren ovanför. Ett avbrott lämnar båda staplarna på plats. Markören står kvar på den valda platsen. Om den gamla skivan skulle spelas igen gör den det. En tom jukebox kan försöka igen nästa tick. Inventariet är en skrivskyddad ögonblicksbild för den här hanteraren. Bytet stoppas också om en hanterare som kan avbryta det misslyckas. Observatörer kan inte avbryta. Det en hanterare ändrar i behållaren eller jukeboxen sker efter bytet. Avbryt därför först om du vill flytta skivorna själv, och ge `Edit.set_slot` ett `expect`. Kan du inte avgöra det bör du avbryta i stället för att misslyckas: en plugin som misslyckas gång på gång inaktiveras, och skivorna byts utan den. En tom jukebox frågar upp till 20 gånger i sekunden. För en dubbelkista gäller `inventory` och `slot` bara halvan ovanför jukeboxen. Skivor med för mycket data för en händelse (över 1 MiB) ligger kvar så länge en hanterare som kan avbryta lyssnar, och den anropas inte.

`"player_break_check"`, `"block_break"` och `"player_mined"` innehåller `input_flags` när klienten har rapporterat sin rörelsestyrning. Värdet är det senaste som den rapporterade, läst i den tick då blocket går sönder (inklusive sekundära brytningar): framåt 1, bakåt 2, vänster 4, höger 8, hoppa 16, smyga 32, springa 64. Odefinierade högre bitar nollställs.

`"item_damage"` utlöses precis innan ett av spelarens föremål förlorar hållbarhet. `"mob_item_damage"` gör samma sak för en varelse. `asked` är ursprungskostnaden och `amount` det som återstår efter förtrollningar. Händelsen utlöses inte i kreativt läge, för ett oförstörbart föremål eller när kostnaden sjunker till noll. Avbryt eller sätt `amount` till noll för att skona föremålet. Handlingen fortsätter. Med Multiskott har varje projektil en egen kostnad. En kastad treudd behåller minst en poäng även om en plugin höjer kostnaden.

Utmatare och den kopia av vapnet som projektilen bär med sig utlöser inte dessa händelser. Under ett liveanrop från en plugin utlöses varken de båda slitagehändelserna eller `item_mend`. Inte ens med `whole_world` kan en plugin läsa in en saknad chunk under dessa tre händelser.

`slot` följer numreringen i `inventory_get` (0–40) eller är -1 för föremålet på markören och allt annat utanför inventariet. `equipment` anger utrustningsplatsen. Under `item_damage` och `item_mend` ger `inventory_set` på spelarens inventarium för närvarande `STATUS_CONFLICT`. Använd fälten i händelsen. Anropet går bara igenom medan en plugin med `follows = "paper"` körs. Då ligger stacken där innan föremålet slits eller repareras, och en du lägger på föremålets egen plats förblir som du gav den. Även då ger anropet `STATUS_CONFLICT` medan spelaren äter eller dricker klart. I det här exemplet sparas den sista poängen i en stapel där `heirloom:keep` har heltalsvärdet 1 i `minecraft:custom_data`.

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

`"item_mend"` utlöses för varje reparation som betalas med erfarenhet. Vid erfarenhet från gruvdrift saknas `orb`. Avbryt för att ge spelaren återstående `points`. Sätt `target` till en annan plats i inventariet för att reparera ett annat skadat föremål. Är platsen tom eller föremålet oskadat får spelaren alla poäng. Servern begränsar `amount` till skadan på målet. Sätt `left` mellan noll och `points` för att ändra den vanliga kostnaden. Överbliven erfarenhet kan reparera ett annat föremål. Kedjan avslutas när en ändring gör reparationen gratis eller efter den 64:e händelsen.

`send_to` ändrar målet, men `Mend.amount()` visar fortfarande reparationen av det ursprungliga föremålet tills du anger en mängd. Som standard använder servern hela `worth` på det nya föremålet, upp till skadan på det. Genom att ange `amount` kan du reparera mer än erfarenheten räcker till. Kostnaden avrundas nedåt, så en reparation som kostar mindre än en poäng är gratis.

Under `item_mend` anropar `Mend.proposal(ctx)` funktionen `event_mend_plan` och läser målet `target`, mängden begränsad av skadan `amount`, förbrukningen `spent`, återstoden `left` och avbrottsstatusen `cancelled` efter alla ändringar hittills. Med 7 i `points` och 21 i `worth` kostar en reparation på 11 poäng 3 och lämnar 4 kvar. En uttryckligen angiven återstod har företräde för ett giltigt mål. Vid avbrott eller ogiltigt mål återstår alla poäng. En senare hanterare kan ändra förslaget.

När åtgärden `mending` har utförts läser `MendSettlement.read(e)` fälten `mend_slot`, `xp_spent`, `xp_left` och `xp_source` från `player_action`. Platsen är inventarieindexet när reparationen utfördes eller -1 utanför inventariet. Källan är `orb` eller `mining`. Återstoden registreras före nästa reparation eller `player_experience_gain`. Ett meddelande skickas bara om hållbarheten ökar. Äldre värdar och andra åtgärder ger `none`.

Den här pluginen återbetalar halva kostnaden, avrundad nedåt, när `tinker:discount` har heltalsvärdet 1 i stapeln.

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

Om en plugin lyssnar på någon av de här tre händelserna måste hela händelsen, inklusive stapeln och övriga fält, rymmas i 1 MiB (1 048 576 byte). NBT-avkodaren har en minnesgräns på 2 MiB. Om servern inte kan skriva händelsen eller läsa tillbaka den får pluginen ingenting och ändringen räknas som avbruten. Handlingen fortsätter, föremålet förblir oförändrat och spelaren får återstående erfarenhet. Om ingen lyssnar på händelsen gäller den vanliga kostnaden.

`"player_item_wear"` talar om för en plugin vilka av en spelares föremål som förlorade hållbarhet under en tick. Den utlöses på spelarens nästa speltick, efter förtrollningar och reparationer under samma tick, som Mending, och utelämnar en plats utan nettoförlust. `changes` är en lista med ett compound per plats: `slot` (0 till 45 i spelarens egen meny, eller 46 för markören), `item` (stacken före tickens första ändring av den), `max` och `left` (hållbarhet kvar, 0 när föremålet gick sönder). Den här pluginen varnar när ett verktyg nästan är utslitet:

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

`"craft_item"` körs efter `"inventory_click"` när en spelare kan ta ett resultat från inventariets rutnät eller ett arbetsbord. En förhandsvisning eller ett klick som inte tar något utlöser ingen händelse. Ett shift-klick eller Ctrl+Q erbjuder varje omgång i ordning. `recipe` håller receptets id. Att redigera `result` ändrar vad spelaren får utan att ändra ingredienserna eller deras rester. Uttryckliga kast går sedan genom `"item_drop"`. Att avbryta en omgång eller ett kast, ersätta menyn eller skriva till spelarens inventarium kastar hela det förberedda klicket. Hanterarens egna skrivningar står kvar. Under ett shift-klick kontrollerar servern om det senast godkända resultatet fortfarande skulle få plats när den visade stacken inte längre får plats. Varje omgång kräver ändå ett eget beslut.

Använd `"player_crafted"` för att räkna lyckade tillverkningar. Den rapporterar varje omgång i ordning efter att hela klicket har bekräftats, inklusive eventuella kontroller av släppta föremål. Om den andra omgången får veto rapporteras ingen av omgångarna. Fälten är skrivskyddade. `batch` börjar på 1 och `batches` är totalen för det här klicket. `result` innehåller ändringar från `"craft_item"` och kommer före kartbehandling och ändringar av släppta föremål. Den garanterar inte att stacken nådde inventariet.

`"player_trade"` och `"player_station_take"` körs efter `"inventory_click"`, innan en spelare gör en byteshandel med en bybo eller en kringresande handlare, eller tar resultatet från en stenskärare, en vävstol eller ett kartritningsbord. De utlöses en gång per uttag, innan det förbrukar något. Om ett shift-klick, Ctrl+Q eller dubbelklick gör flera räknar `batch` dem från 1. Ett fullt inventarium, en markör som inte rymmer resultatet eller ett slutsålt erbjudande utlöser ingenting. Inga fält kan ändras. Att avbryta stoppar klicket där: det som redan har tagits står kvar, och spelaren får menyn skickad igen. Detsamma händer om en hanterare ändrar handlarens erbjudanden, det som är valt i blockets meny eller spelarens inventarium, markör, valda snabbfältsplats, meny, värld, spelläge eller position, och det hanteraren gjorde står kvar. Att döda spelaren eller ta bort handlaren eller blocket sker först när hela klicket är klart, så en hanterare som gör det bör också avbryta. Ett resultat som kastas går sedan genom `"item_drop"`. Båda använder klientens budget, och uttaget nekas om din hanterare hoppas över på grund av den. Menyer från `inventory_open_virtual` utlöser ingen av dem.

`"item_pickup"` körs när en spelare kan plocka upp minst ett föremål. `item` är hela stacken som erbjuds. Sedan 1.193 kan en hanterare sätta en annan stack där, som plockas upp i stället. Att avbryta lämnar den på marken för ett nytt försök. Ändringar av inventariet tillämpas före överföringen, så även ett tillåtet försök kan flytta färre föremål eller inga. Om en hanterare ställer en borttagning av entiteten i kö bör den också avbryta upplockningen.

Från API 1.108 uppskattar `remaining` hur många föremål som skulle bli kvar på marken innan den första hanteraren körs. Ändringar i inventariet kan påverka resultatet. Se `"item_pickup_committed"` för antalet som faktiskt lades till. Sätt `show_pickup` till `false` för att dölja animationen för alla som följer föremålet, även spelaren som plockar upp det. Värdet börjar på `true` vid varje försök. I vanliga fall skickas animationen bara när hela stapeln plockas upp. Entiteten tas bort även om animationen döljs. Då hörs inte heller ljudet när föremålet plockas upp, eftersom klienter spelar det med animationen.

API 1.4 lägger till tre händelser för pluginer som behöver en åtgärdspost: `"block_break_check"`, `"block_break_committed"` och `"item_pickup_committed"`. De kräver `events` och `action_audit`. Poster kan avslöja behållares innehåll och privat inventariedata, så en operatör som inte litar på en plugin med det innehållet bör neka den `action_audit`.

`"block_break_check"` följer på en tillåten `"player_break_check"` före simuleringen. Den täcker direkt brytning och brytning som begärts av en plugin. Ett veto eller en misslyckad kontroll förhindrar borttagning. Ett veto kan inte rensas. En inaktiverad vakt fortsätter att blockera brytning tills du åtgärdar eller tar bort den och startar om. Kontrollera startmeddelandena för att se till att vakten laddades. En lyssnare som saknas ger inget skydd.

Alla tre händelserna har en `player` och ett oföränderligt NBT-compound `record`. Hanterare kan läsa anropets metadata, `event_flags`, `event_cancelled`, spelarens namn och UUID, konfiguration och sin egen data, och kan logga. Kontroller kan avbryta. För en bekräftad händelse returnerar `event_cancel` `denied`. Bara bekräftade händelser kan skriva plugindata, med `persistence`. Andra anrop returnerar `STATUS_WRONG_PHASE`.

- Varje post innehåller `schema` (Int 1), sessionslokal `op` (Long), `actor` (UUID-sträng), `name`, `world` (dimensions-id), `tick` och `time` (Unix-millisekunder). Bara bekräftade poster har `sequence`, en sessionslokal räknare som delas av borttagningar och upplockningar. En överhoppad eller för stor notifiering kan lämna en lucka. En sekvens ensam kan inte bevisa fullständig historik.
- Brytposter delar `op`, `origin` och `secondary` med den vanliga brytkontrollen. De inkluderar `pos` (tre heltal), `before` (blocktillstånd) och, om den finns, `before_entity`. En kontroll ser blocket innan loot packas upp. `"block_break_committed"` beskriver borttagningen, inklusive `after` och valfri `after_entity`. Dess `spills`-lista kopplar en behållares `slot` till ett spawnat föremåls `uuid` och `stack`. `complete` täcker bara det spårade behållarinnehållet vid spawn. Det utesluter blockets eget drop, grannblock och senare sammanslagningar.
- `"item_pickup_committed"` utlöses bara när inventariet får föremål. Den inkluderar det släppta föremålets entitets-`uuid`, erbjuden `stack`, faktiskt antal `gained`, antal `remaining` på marken och ändrade `slots`. Varje rad har spelarmenyns `slot`, valfria `before` och `after`. Överflöd i kreativt läge kan ta bort ett drop utan att lägga till något.

API 1.5 lägger till `"world_restore_result"`, utfallet av ett `world_restore`-anrop. Den utlöses i den globala instansen av pluginen som gjorde anropet, och bara där, med anropets `request`-nummer, handtaget `world` och ett NBT-compound `record`. Prenumeration kräver `action_audit`. [Återställa ändringar](worlds-and-blocks.md#restoring-changes) beskriver planen och posten.

Använd `player_teleport_request` för att få veta hur resan gick. Hitta numret i `request` i `"player_teleport_result"`. Ett fel eller ett misslyckat kommando tar bort resan. Servern behandlar upp till 16 begäranden per tick efter vanliga överlämningar. Den begär saknade chunkar via terrängkön och försöker igen upp till 100 gånger. Vid omdirigering måste chunkarna vara klara direkt. Resultatet kommer i ett senare globalt anrop. Omladdning eller inaktivering stoppar leverans till den gamla instansen. `moved` bekräftar att servern satte positionen, även till samma plats. Den väntar inte på klienten. När fler än 16 begäranden väntar prövas var och en mer sällan än en gång per tick. Ett försök då terrängkön är full räknas inte, upp till 1 200 av dem. En begäran kan vänta i flera sekunder, så den kan flytta spelaren från platsen där en nyare teleportering satte dem. En spelare kan ha 8 väntande begäranden och servern 256, alla pluginer inräknade. `unavailable` gäller även en spelare som är död eller inte har återuppstått. När servern stoppas avslutas de väntande utan resultat. Senare versioner kan lägga till orsaker, så räkna en okänd orsak som inte flyttad.

Servern skickar `"player_profile_result"` i ett senare globalt anrop enbart till den instans av pluginen som begärde [profiluppslaget](players.md#account-profiles). Det gäller även vid träff i cachen. Matcha `request` med det positiva `i64`-värde som anropet returnerade. Om du inaktiverar eller läser in pluginen på nytt slutar den instansen att ta emot resultat.

Använd `"player_break_check"` för att skydda ett block före borttagning, även ett brytande som begärts av en plugin. Det första slaget kan redan ha utlöst en blockeffekt. En hanterare kan fråga, logga eller avbryta. När en hanterare har lagt veto mot borttagningen kan en senare hanterare inte ångra det vetot.

En observatör behöver bara `events`. En hanterare som kan lägga veto mot ett brytande behöver också `protect_mining`. Om den hanteraren misslyckas nekar servern brytandet. Om pluginen inaktiveras efter upprepade krascher förblir brytning blockerad tills du åtgärdar eller tar bort pluginen och startar om.

Sedan API 1.47 kan en plugin som inte skyddar något låta brytningen fortsätta utan sin hanterare när den har inaktiverats, med `required: false`:

```calx
@on("player_break_check", required: false)
```

Medan pluginen körs nekar ett misslyckat anrop fortfarande det brytandet. Standardvärdet är `true`, och en plugin som skyddar block bör behålla det. Har en plugin två hanterare med samma prioritet behöver båda `required: false`. På en server äldre än API 1.47 stoppas brytningen fortfarande utan hanteraren. Utan SDK:ns attribut anropar du `event_set_required` under laddningen.

Använd spelarens UUID och en lokal regel i kontrollen. Du kan läsa plugindata eller konfiguration, men du kan inte anropa `permission_check`, inventariefunktioner eller andra tjänster här.

För att begära ett annat block, deklarera `events` och `mine_as_player` i ett manifest för API 1.2. Prenumerera på `"player_mined"` i regionen och `"player_break_result"` globalt.

Sedan API 1.4, sätt `instant_xp` på varje `player_mined`-anrop för att leverera dess köade `xp` direkt. Varje ursprungligt klotvärde går genom Mending först. Andra klot stannar kvar i världen. Ett beslut som saknas, ett bytt verktyg eller en kö som inte är tillgänglig lämnar vanliga drops i fred. En vanlig reparation av samma hållna verktyg bevarar det ursprungliga begäransfönstret.

Vänta på en lyckad skörd i överlevnadsläge med `secondary = false`. Anropa `try_break_as_player(player, world, pos, expected, origin)` i regionen med målets exakta blocktillstånd och det ursprungliga åtgärdsnumret. Bara den senaste direkta skörden kan godkänna begäranden, i upp till 200 tickar. Välj målen och takten i din plugin. Servern kontrollerar på nytt spelaren, världen, regionen, räckvidden, blocket och verktyget i en senare tick.

Normal räckvidd gäller fortfarande när spelaren rör sig. För att avsluta en grupp utanför den räckvidden begär du `mine_as_player` och `mine_from_origin` tillsammans med `events` i ett manifest för API 1.6. Servern godtar då också mål upp till 16 block från det ursprungliga blocket, mätt mellan mittpunkterna i tre dimensioner. Serverägaren kan ändra avståndet för en plugin med `mining-origin-radius` (1 till 64) under `[plugins.<id>]` i `plugins/capabilities.toml`, till exempel `mining-origin-radius = 32`. Inställningen ger inga behörigheter. Andra värden loggas, och 16 används. Fler brytningar flyttar aldrig mittpunkten och förlänger inte de 200 tickarna. Teleportering avbryter serien. Kontroller för inläsning, region, verktyg och skydd gäller fortfarande.

I API 1.6 betyder en `player_break_result` med `reason = "denied"` och `check_failed = true` att en obligatorisk `player_break_check`- eller `block_break_check`-hanterare misslyckades eller inte kunde köras. Ett vanligt veto ensamt lämnar fältet utelämnat. En överhoppad observatör kan inte sätta det. Fältet pekar inte ut en specifik budget.

Skicka begäran från den direkta händelsen, ett regionkommando eller en schemalagd uppgift för den spelaren. Ett trasigt verktyg, ett utgånget ursprung eller ett ändrat mål kan returnera `STATUS_CONFLICT` direkt. Ett mål som ändras efter att det ställts i kö ger `stale`. Servern ställer upp till 256 begäranden i kö och behandlar upp till 16 per tick.

Behåll det returnerade begäransnumret. Bara den begärande pluginen får resultatet. Räkna en skörd bara när `reason` är `mined`. Ett begärt brytande har sin egen `op` och samma `origin`. Ignorera händelser med `secondary = true` när du startar en serie. Kasta utestående id:n vid omladdning eller inaktivering. Om du får slut på budget för återanrop kan du missa ett resultat. Anta aldrig att ett resultat som saknas betyder att blocket fortfarande finns där.

**Observationer av brytning (API 1.9).** Begär `mining_observer` i manifestet. Med `require-trusted-plugins=true` måste operatören uttryckligen tilldela den även till betrodda pluginer. Annars beviljas den om inte `deny` anger den. Behörigheten tillåter bara läsning. Servern sparar historik bara medan en plugin som körs har behörigheten, och glömmer den när ingen har det. Anropa `player_mining_views(player, after)` i spelarens region, först med noll och sedan med `next` för samma session och värld. Varje NBT-sida innehåller upp till 32 av de senaste 128 raderna. Sluta vid en tom sida. Kasta tidigare slutsatser efter en lucka, en ogiltigförklaring eller ett byte av session eller värld.

En rad beskriver en brytning eller en uppdatering i närheten som ställts i kö, högst 6 block bort längs varje axel från där spelaren senast grävde och högst 3 tickar efter. Ett paket som en plugin har översatt, fångat upp eller lagt falska block över läses inte och ger en `invalidated`-rad. Ett paket bevisar varken mottagande, syn eller avsikt. Okända data förblir okända. Ett lockbete kan täcka äkta malm. Bara glesa lockbeten har ett lokalt grupp-id. Bortse från fullt läge, tvetydiga grupper och rättelser utan känd orsak. Läs `mining_visibility_settings()` och `mining_visibility_stats()` globalt eller i en region. Värdena uppdateras var 20:e tick. Statistiken är inte tillgänglig vid inspelning och uppspelning. Med anti-xray på ger även `player_mining_views` och båda profilanropen `not_found` då, eftersom det en spelare fick se beror på tidpunkter som en inspelning inte sparar. Ändrade inställningar kräver omstart.

Fälten i en rad är `tick`, `type`, `pos`, `actor`, `op`, `prior`, `current`, `cause`, `cause_pos`, och varje fält finns bara när servern känner till värdet. `prior` och `current` beskriver en bild som `real`, `concealed`, `fake` eller `unknown`. `cause` är ett av `direct`, `other_player`, `secondary`, `explosion`, `piston`, `ray`, `proximity`, `refresh`, `unknown`. När ett lockbete tas bort ger `prior` dess `state`, ådrans `group`, `underlay = "ground_only"` när inget värdefullt fanns under, och den `tick` då dess chunk ställdes i kö. `kit.read_mining_views` avkodar en sida. `type` är en av `start`, `stop`, `abort`, `mined`, `update`, `invalidated`. Rader har också `seq`, `gamemode`, `secondary`, `origin` och `restored`, som är 1 när något dolt visas som det är. En bild har också `packet`, `tick` och `source`, som är `single`, `section`, `chunk` eller `chunk_repair`, och `chunk_packet` när chunkens paket noterades. En falsk bild har `mode`, `veins` eller `full`, och `underlay`, som är `mixed_or_unknown` när det inte är `ground_only`. Efter en ogiltigförklaring är både `kind` och radens `cause` satta till `invalidated`.

**Strikt strålprofil (API 1.9).** Den separata behörigheten `visibility_control`, som tilldelas på samma sätt, ger tillgång till `player_visibility_profile(player)` och `player_set_visibility_profile(player, revision, profile, ticks)` i spelarens region. Använd den revision du just läst. När `strict_supported` är satt stänger `strict_rays` av förutsägelsen i 1 till 1200 tickar. Läs tillbaka efter nästa beräkning. Ägaren kan ta bort profilen med `ordinary` och noll tickar. Profilen upphör också när spelaren byter värld eller blir åskådare, när dess plugin stängs av eller förlorar behörigheten och när pluginer laddas om. Den delade kodningen av lockbeten ändras inte. Om ändringar överlappar eller underlaget är ofullständigt är `cause` okänd. Dra aldrig slutsatser om vem som gjorde det utifrån tidpunkten.

**Ordnade omgångar (API 1.6).** Deklarera `events` och `mine_as_player`. Prenumerera på `player_mined` i regionen. Omgångar skickar inte `player_break_result`. Efter en direkt skörd använder du `queue_breaks(ctx, player, world, origin, targets, reserve)` från `calcite.kit` eller det råa anropet `break_blocks_as_player`. Spara den returnerade biljetten.

Skicka in 1 till 1024 distinkta `BreakTarget`-poster med en position `pos` och exakt körtidstillstånd `expected`. Sätt `parent` till noll för ett oberoende mål eller till det ettbaserade indexet för en tidigare granne som nuddar via sida, kant eller hörn. Om den grannen misslyckas får barnet `blocked`. Använd `reserve` för att behålla en minsta mängd verktygshållbarhet. Noll tillåter vanligt slitage. En brytning som nekas för att skydda den gränsen får `tool_reserve`.

Servern kan ställa totalt 4096 omgångsmål i kö. En ogiltig lista ställer ingenting i kö. En giltig lista kan ta flera tickar och lyckas bara delvis. Det ursprungliga fönstret på 200 tickar, inlästa chunkar, region, räckvidd, verktyg och skyddskontroller gäller fortfarande för varje mål.

Omgångsplatser delas mellan pluginer. Varje spelare kan ställa upp till 2048 mål i kö åt gången. Servern roterar mellan spelare ett block i taget och håller varje spelares biljetter i ordning. Flera biljetter ger inga extra turer. Om kön är full väntar du innan du skickar en mindre lista. En avvisad inskickning returnerar `budget_exceeded` utan biljett. Att vänta förlänger inte den ursprungliga tidsfristen. En spelares omgångar väntar också medan spelaren gräver på ett annat block, och avslutas om spelaren själv bryter ett block. Enskilda förfrågningar väntar inte.

Servern hanterar upp till 32 begärda brytningar per tick över alla spelare, inklusive upp till 16 enskilda begäranden. Dela upp större jobb över flera biljetter. Föräldraindex är lokala för en biljett, så vänta på ett bekräftat `mined`-resultat innan du fortsätter en gren på en annan biljett. Att skicka in mer arbete startar inte om fönstret på 200 tickar. Pluginer väljer vilka grannar som ska tas med.

Med start nästa tick anropar du `poll_breaks(ctx, ticket, offset)` i en region eller globalt, eller läser `break_batch_result` direkt. Börja `offset` på noll. Varje sida har upp till 64 avgjorda `results` i inskickningsordning. Räkna bara `mined` som framgång, men gå framåt med `results.len()` inklusive misslyckanden. Vid en tom sida behåller du samma offset och väntar till nästa tick. Sluta när `complete()` är true, vilket betyder att sidan slutar vid `count`, det totala antalet som skickades in. Biljetter tillhör plugininstansen och går ut 200 tickar efter slutförandet. En omladdning eller en utgången biljett kan ge `not_found`. Försök aldrig bryta igen bara för att resultatet saknas.

`"inventory_click"` körs på klientens budget. Avbryter du den ligger allt kvar där det var. Klienten har redan flyttat föremålen, så servern skickar tillbaka varje plats som klienten säger att den ändrade, och markören, eller hela menyn när klickets tillstånds-ID är gammalt. Dess inventarium är en skrivskyddad ögonblicksbild i menyns platsordning, giltig bara i den hanteraren. `slot` är -999 för ett klick utanför fönstret, och `carried` är stacken på markören, som saknas när det inte finns någon.

`"recipe_book_place"` körs innan receptboken flyttar en spelares föremål till tillverkningsrutnätet eller ugnen de har öppen, vilket `"inventory_click"` inte får veta. Att avbryta den flyttar ingenting. Den kommer även när spelaren har för få föremål, för då visar boken bara vad som saknas. `all` är true för ett skift-klick, som ber om så många som får plats. `inventory` har den öppna menyns platser, som i `"inventory_click"`. En plugin som håller en spelares föremål på plats behöver båda händelserna. Den körs även innan `crafting_transfer` från en plugin flyttar något, med receptet som föremålen skulle ge.

`"player_attack_entity"` utlöses före en spelares eget slag mot en entitet inom räckhåll, även spelare, ramar, rustningsställ och farkoster. Den utlöses inte för projektiler.

`"player_block_contact"` En spelare vidrör ett av de inbyggda block som står i händelseguiden, till exempel eld eller spindelväv. Senare versioner kan lägga till fler. Avbryt för att hoppa över just det blockets reaktion på den kontakten. Samma block kan fråga igen vid nästa tick. Gäller eld, tända lägereldar, kaktusar, kittlar med innehåll, spindelväv, pudersnö, honungsblock, bubbelkolumner, sötbärsbuskar och witherrosor. Listan gäller bara inbyggda block, inte pluginernas egna, och senare versioner kan utöka den. Om en budget hoppar över din hanterare verkar blocket ändå. Det en hanterare gör med spelaren, till exempel en teleportering, sker efter att alla block i steget har verkat. Servern frågar i rörelsens ordning innan den kombinerar effekterna. Kontakt med vätska, fallregler från taggar och inträde i blocket för framsteg räknas fortfarande. Klienten kan förutsäga rörelser lokalt.
`"player_spin_contact"` Innan en snurrande spelare träffar en annan spelare, en varelse eller ett rustningsställ. Avbryt för att hoppa över det målet. Snurren kan träffa nästa mål under samma tick. En tillåten träff avslutar snurren och vänder rörelsen som vanligt. Klienten kan fortfarande förutse en studs. Så länge ett överhoppat mål är inom räckhåll utlöses händelsen för det igen varje tick. Om en budget hoppar över din hanterare hoppas målet över. Snurrar som startas med `player_spin_attack` utlöser den också. Träffen från själva snurren utlöser inte `"player_attack_entity"`, så en plugin som skyddar entiteter behöver båda händelserna.

`"player_boxes_changed"` utlöses när en spelare går in i eller ut ur en box som denna plugin har märkt i `set_guards`, hur det än sker, högst en gång per tick och efter förflyttningen. `BoxesChanged.of(e)` i `calcite.world_tools` läser märkena. Boxar med samma märke är en plats. Den kan inte avbrytas: neka `ACT_ENTER` eller `ACT_LEAVE` i boxen för det.

`"player_experience_gain"` utlöses när en spelare plockar upp ett klot (`reason` är `orb`) eller får erfarenheten från en skörd med `instant_xp` (`mining`), efter att Lagning tagit sin del. Sätt `amount` till ett heltal på minst 0, till exempel det dubbla för en erfarenhetsbonus. Avbryts den får spelaren inget, men klotet förbrukas ändå. Ändringar en hanterare ber om sker efter det pågående steget. Erfarenhet från kommandon, framsteg och plugins utlöser den inte, så en hanterare kan ge erfarenhet utan att anropas igen.

`"player_level_change"` utlöses när en spelares nivå ändras, oavsett orsak, vid nästa pluginbarriär. Flera ändringar däremellan kommer som en, från `old_level` till `new_level`, så nivåer kan hoppas över. Dör spelaren och förlorar nivåerna utlöses den vid återuppståndelsen. Att ansluta utlöser den inte.

`"anvil_prepare"` utlöses när någon av staplarna i ett städ eller namnet som skrivs där ändras, så länge något finns på den första platsen. När ett namn skrivs utlöses den en gång per tangent. `result` är det vanilla gör, och saknas när det inte gör något. `cost` är nivåerna det kostar, `materials` hur många av den andra stapeln det använder och `limit` kostnaden där det blir för dyrt. En hanterare kan ändra alla fyra, och kan sätta ett `result` där vanilla inte har något. Det den sista hanteraren lämnar efter sig är det menyn visar, det spelaren får genom att ta resultatet och vad det kostar, hur spelaren än tar det. En `cost` på 0 gör det gratis. Den första stapeln går alltid åt helt. Där vanilla inte gör något börjar `materials` som hela den andra stapeln. Avbryts den finns inget att ta.

När vanilla begränsar nivån på en förtrollning anger `uncapped` och `uncapped_cost` föremålet utan gränsen och vad det skulle kosta. `uncapped_cost` kan vara högre än 32767. Metoden `lift_caps` på `AnvilWork` i `calcite.enchanting` väljer det föremålet och begränsar `cost` till 32767. Det här exemplet fördubblar priset och sätter det högsta pris som kan betalas till 60 nivåer.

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

Från 40 nivåer skriver klienten ”För dyrt!” i stället för kostnaden, oavsett vad `limit` är, utom i kreativt läge. Plugins kan inte ändra den texten. En spelare med tillräckligt många nivåer kan ändå ta resultatet, så ett som kostar 40 eller mer får en grå rad med kostnaden sist i sitt verktygstips, bara medan det ligger i menyn. Om texten inte duger får du hålla kostnaden under 40.

`"grindstone_prepare"` utlöses när någon av staplarna i en slipsten ändras, så länge minst en finns där. `xp_min` och `xp_max` är den minsta och största erfarenheten den släpper, och mängden dras mellan dem när resultatet tas. Sätt båda till samma tal för en exakt mängd, eller till 0 för ingen. Båda staplarna går alltid åt helt. `GrindstoneWork` i `calcite.enchanting` läser den här. Båda platserna tar som i vanilla bara emot föremål som kan slitas eller har förtrollningar.

Klienten beräknar själv resultatet från vanilla. Ett klick som skickas innan ett ändrat resultat kommer fram tar ingenting. Om bara en del av stapeln får plats vid Skift-klick släpper spelaren resten endast när en plugin har ändrat själva resultatet eller antalet. En prisändring i sig behåller beteendet från vanilla. En hanterare som misslyckas förlorar sina ändringar. Om det saknas tid att starta den väntar menyn till en senare tick innan den visar ett resultat. När en plugin laddas om eller stängs av uppdateras öppna menyer. Virtuella menyer utlöser inte dessa händelser.

`"smithing_prepare"` utlöses för närvarande bara när ett smidesrecept matchar och ger ett föremål. Både `recipe` och `result` kan saknas. Med `SmithingWork` i `calcite.enchanting` kan en hanterare ersätta resultatet eller ta bort det med `clear_result(ctx)`. Sätt `template_cost` och `addition_cost` mellan noll och antalet på respektive plats. Varje uttag förbrukar ett grundföremål och de bestämda mängderna. Med en lyssnare tar Skift-klick ett resultat och nästa behöver ett nytt beslut. Klienten har ingen etikett för ändrade materialkostnader.

På ett städ, en slipsten eller ett smidesbord kan samma stora stapel förekomma flera gånger i händelsen som förbereder resultatet. De här tre händelserna har extra utrymme för kopiorna. Om händelsen ändå blir för stor hoppar servern över hanterarna, loggar en varning och använder resultatet och kostnaderna från vanilla. Servern loggar varningen en gång per händelsetyp.

`"enchanting_prepare"` utlöses när föremålet eller lapis lazulin i ett förtrollningsbord ändras, så länge det ligger ett föremål där. `offers` har alla tre erbjudandena. Vart och ett har nivån det kräver (`required_level`), allt det ger (`enchantments`) och den enda förtrollning som spelaren får se (`clue` och `clue_level`). Det den sista hanteraren lämnar efter sig är det bordet visar och det varje knapp ger. Ett föremål som vanilla inte förtrollar har `enchantable` satt till false och inga erbjudanden, men en hanterare kan göra några till det. Avbryts den finns inga kvar. Klienten skickar knappens nummer. Om erbjudandena ändras medan knapptryckningen är på väg använder servern det nya erbjudandet på den knappen.

Ledtråden är alltid något som erbjudandet ger. Om en hanterare ändrar `enchantments` och låter ledtråden vara flyttar servern den. En hanterare kan ändå visa en annan förtrollning med flit, eller sätta `clue` till en tom sträng för att inte visa någon. Då visar klienten inget verktygstips för erbjudandet. Klienten kontrollerar också själv att spelaren har 1, 2 eller 3 nivåer och lika mycket lapis lazuli, så ett erbjudande går inte att trycka på med mindre.

`"enchanting_apply"` utlöses när spelaren väljer ett erbjudande som spelaren har råd med. `required_level` anger nivån som krävs för att välja det. `clue` och `clue_level` anger förtrollningen som visas, om det finns någon. En hanterare kan ändra föremålet, vilka `enchantments` det får, hur många nivåer som faktiskt dras (`levels`) och hur mycket lapis lazuli som används (`lapis`). Servern kontrollerar spelaren, den öppna menyn och betalningen igen innan något dras. Ett avbrott eller en misslyckad kontroll stoppar förtrollningen. `TableOffers` och `TableEnchant` i `calcite.enchanting` läser de två händelserna. Den här pluginen lägger Lagning till det sista erbjudandet när minst 30 bokhyllor når bordet och tar 5 nivåer för det erbjudandet.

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

Erbjudandena görs av ett frö som ändras varje gång spelaren förtrollar. `player_enchantment_seed` läser det, och `player_set_enchantment_seed` sätter det och får ett öppet bord att göra om sina erbjudanden. Om en hanterare för `"enchanting_apply"` sätter det blir det fröet kvar i stället för ett nytt. En hanterare som misslyckas förlorar sina ändringar. Om spelarens andel av ticken inte ger tid åt en hanterare har bordet inga erbjudanden förrän den har körts under en senare tick, och att trycka på ett gör ingenting. När en plugin laddas om, eller servern stänger av den, frågas det igen för varje öppet bord.

`"player_advancement_criterion"` utlöses innan servern registrerar ett nytt kriterium, förutom under liveanrop från en plugin. Om du avbryter händelsen hoppas bara det kriteriet över. Spelaren behåller tidigare framsteg och kan uppfylla kriteriet senare. När `/advancement` delar ut ett helt framsteg prövar kommandot alla återstående kriterier och räknar framsteget en gång om minst ett kriterium har tilldelats.

`"player_advancement_awarded"` utlöses när ett kriterium fullbordar ett framsteg, före belöningar och tillkännagivanden, som kan dröja. `advancement` är register-ID:t och `criterion` anger det sista kriteriet. Om framsteget återkallas och sedan fullbordas på nytt utlöses händelsen igen. Den utlöses inte när samma kriterium tilldelas igen eller när ett framsteg fullbordas under ett direkt pluginanrop, till exempel `live_player_grant`.

De vanliga tidsbudgetarna för klienter gäller. Om en budget tar slut kan en hanterare missa aviseringen. Under den här händelsen returnerar `inventory_set` värdet `STATUS_CONFLICT` för inventariet som tillhör spelaren i händelsen. Schemalägg ändringar i inventariet till efter att åtgärden har slutförts.

API 1.4 kan uppdatera knappar utan att öppna skärmen igen. Prenumerera på `"virtual_menu"` med `events` och `virtual`. I återanropet som anropar `inventory_open_virtual`, anropa `inventory_track_virtual(inventory, key)` en gång. Spara den returnerade `view` med spelarens UUID. Olika spelare kan använda samma `key`.

Vänta på `opened`. Vid `click` förblir ögonblicksbilden skrivskyddad. I ett regionåteranrop för samma spelare, använd `inventory_edit_virtual(player, view)` och `inventory_set` med `world_write` för att bara ändra de översta `size` platserna. Servern tillämpar ändringarna tillsammans och behåller fönstret och markörens stack. En misslyckad skrivning eller ett misslyckat återanrop kastar ändringen. En avbruten `inventory_click` förhindrar ägarens klicknotifiering. I en meny där `inventory_set_virtual_interactive` låter spelare flytta föremål kommer `click` när de har flyttats, och `closed` har också ett `inventory`, med det som låg i menyns platser. Bara en ändring eller stängning kan vänta för en vy. Senare hanterare får `STATUS_CONFLICT` tills servern tillämpar den. Om en hanterare misslyckas eller dess ändring kastas kan nästa hanterare försöka igen.

Använd `inventory_close_virtual(player, view)` för att stänga menyn. Glöm vyn vid `closed`, `rejected` eller omladdning. En frånkopplad spelare kan ha bara en `uuid`. Behåll aldrig inventariehandtag mellan återanrop. Kasta sparade vy-id:n när spelaren kopplar från eller du får `"hot_restart_adopt"`. Vy-id:n hör till en serverkörning.

En `"block_break"` kan inte avbrytas när framstegsbelöningarna som den utlöser kör något som servern inte kan ta tillbaka, som ett pluginkommando eller en ändring av en annan spelare: då är blocket borta och belöningen har körts, så `Event.cancel` returnerar `denied`. Inte heller en vars brytande uppdaterar ett block som en plugin gör anspråk på med `"block_rules"`, eftersom servern inte kan fråga den pluginen före brytandet. Dess `drops` och `xp` kan fortfarande ändras, utom en sort som det redan spawnat något av, som en kistas innehåll eller en ugns XP. `ctx.event_flags()` talar om det för hanteraren i förväg. Plugin gjorda för Paper får också veta om ett block som inte kommer att gå sönder: avbrutet från början när det en kreativ spelare håller i inte kan ha sönder det, som ett svärd, och med `stays` när bara spelledare får. Tar något av dem tillbaka avbrottet går det första sönder ändå, och då får alla andra plugin veta det som vanligt. Inget annat plugin får veta om ett som står kvar.

`"block_place"` utlöses efter interaktions- och placeringskontroller, innan servern skriver blocket eller förbrukar föremålet. `pos` är målet och `against` är blocket som spelaren klickade på eller siktade på i vatten. Att avbryta lämnar världen och den hållna stacken oförändrade av placeringen. Ett giltigt ersättnings-`state` placeras i stället för föremålets tillstånd; ogiltiga tillstånd och ändringar av placeringar med flera block som sängar och dörrar lämnar det ursprungliga tillståndet kvar. För ett block med blockentitet är `data` det den kommer att ha, som föremålet ger den. En hanterare kan ändra det, och blocket får det när det är placerat.

`"item_drop"` körs innan en spelare kastar en stack från en hand, en bunt, markören eller en menyplats, inklusive kast i kreativt läge. För klick körs den efter att `"inventory_click"` tillåtit klicket. Att avbryta håller källan intakt och skickar om menyn. Ett kast i kreativt läge skapar ett föremål, så att avbryta det lägger inte till något i inventariet. Att redigera `item` ändrar vad som hamnar på marken. Den ursprungliga mängden lämnar ändå källan. Drops vid död och föremål som returneras när en meny stängs använder separata vägar. Servern avvisar ett inaktuellt kast om en hanterare skriver om källplatsen, även med ett identiskt föremål. För ett menyklick inkluderar detta varje spelarplats som klicket skulle skriva tillbaka.

För vanliga behållare utlöses `"container_open"` efter att en eventuell loot-tabell packats upp, innan menyn öppnas. `pos` saknas för en behållare som inte är ett block, som en gruvvagn med kista. Dess `inventory`-handtag är giltigt bara under den hanteraren. Använd `inventory_size` och `inventory_get` för att läsa det. För blockbehållare, enderkistor och behållarfordon kan hanterare som inte bara observerar också använda `inventory_set` när spelaren inte är åskådare. Senare hanterare ser förberedda skrivningar, men de tillämpas bara om öppningen lyckas. Att avbryta förhindrar att menyn öppnas och synkar om spelarens inventarium utan att ångra lootgenereringen.

**Reserverat byte (API 1.62).** Begär `reserved_loot` på översta nivån i `plugin.toml` och ange 1 till 32 regler. Varje regel kopplar ett blockentitets-ID till en katalog med loot-tabeller som slutar med `/`.

```toml
api_version = "1.62"
capabilities = ["events", "virtual", "world_write", "persistence", "reserved_loot"]
reserved_loot = ["minecraft:chest=minecraft:chests/", "minecraft:barrel=minecraft:chests/"]
```

Reservationen gäller kistor och tunnor som matchar regeln och inte innehåller några lagrade föremål. Trattar och gruvvagnar med tratt kan varken lägga in eller ta ut föremål. Om båda halvorna av en dubbelkista är inlästa och bara den ena matchar förblir kistan gemensam. Vid inläsningen varnar Calcite om två pluginer reserverar överlappande kataloger med loot-tabeller för samma blocktyp eller om ägaren saknar en hanterare för `"container_open"` som kan godkänna öppningen. En hanterare med prioriteten `Observe` kan bara observera. I båda fallen förblir de berörda behållarna stängda.

**Skydda blocket.** Om någon slår sönder en reserverad kista eller tunna eller om den sprängs faller inget byte ut och blockets loot-tabell försvinner för alla. Avbryt `"block_break"` när det går. För att stoppa brytningen innan blocket tas bort kan du använda `"player_break_check"` med `protect_mining`. Vid `"explosion"` tar du bort blocket från `blocks` utan att ändra `power`.

Sedan API 1.62 innehåller `"container_open"` för ett reserverat block både `pos` och ägarens ID i `reserved_by`. Alla hanterare ser ett tomt, skrivskyddat inventarium. Bara ägaren kan ange `loot_action`. Välj `LOOT_ACTION_RESUME` (1) för att återställa en sparad vy eller `LOOT_ACTION_ROLL` (2) för att lotta ut byte till den här spelaren. Ange `LOOT_ACTION_NONE` (0) för att dra tillbaka begäran.

Bara ägaren får ett andra anrop. Både `loot_action` och `loot_result` använder uppräkningstypen `LootAction`. I det andra anropet anger `loot_result` den godkända åtgärden. Det skrivskyddade inventariet är tomt för en sparad vy eller innehåller det nya bytet. Blocket behåller sin tabell. Öppna en spårad virtuell meny i en uppgift för spelaren. Ägaren får aldrig `"container_open"` för sin egen reserverade meny. Vänta på `"virtual_menu"` med värdet `opened` i fältet `phase` för att få bekräftat att menyn har öppnats. Andra pluginer kan fortfarande hindra att menyn öppnas via `"container_open"`. Det anropet saknar `pos` och kräver ingen `loot_action`.

Som standard gäller kontrollen alla ägarens spårade virtuella menyer som bara tillåter uttag (`take` skilt från noll och `put` lika med noll). Begränsa kontrollen till vissa nycklar som du skickar till `inventory_track_virtual` genom att ange `reserved_loot_view = 7` eller `reserved_loot_view = [7, 9]` på översta nivån i `plugin.toml`. Du kan ange 1 till 32 icke-negativa heltalsnycklar.

För att skydda både insättningar och uttag i samma meny måste du ange `reserved_loot_deposits = true` på översta nivån i `plugin.toml` och ange nycklarna i `reserved_loot_view`. Samma kontroller gäller då även spårade menyer med någon av dessa nycklar där maskerna `put` och `take` båda är skilda från noll. Standardvärdet är `false`. Nyckeln kräver `api_version = "1.70"`. En äldre server laddar ändå pluginen, men bortser från nyckeln och släpper igenom insättningar utan att fråga. För att undvika det låter du pluginen misslyckas vid laddningen om `ctx.abi_version()` är lägre än `0x10046`, alltså 1.70.

Vid det privata anropet med `loot_prepare` för en meny som tillåter både insättning och uttag visar `inventory` en skrivskyddad förhandsvisning av de övre platserna efter det föreslagna klicket. Neka klicket om du inte kan spara platserna. Förhandsvisningen bekräftar inte överföringen.

Från och med API 1.62 kontrollerar du `reserved_by` och `reserved_view` vid `"inventory_click"` i dessa menyer. Bara ägaren kan ange `loot_approve = true` och måste göra det i båda anropen. När övriga kontroller har godkänt klicket får bara ägaren ett andra anrop med `loot_prepare = true`. Registrera överföringen som påbörjad innan du godkänner den i det anropet. I båda anropen kan du återkalla godkännandet med `loot_approve = false` innan hanteraren returnerar. Spara platsernas faktiska innehåll från motsvarande `"virtual_menu"`-meddelande innan du tillåter nästa överföring. Om meddelandet uteblir, till exempel för att spelaren teleporterades bort, har det första `"inventory_click"`-anropet för nästa klick de aktuella platserna i `inventory`. Fasen `closed` har de slutliga.

Både när en reserverad behållare öppnas och vid klick stoppas åtgärden om någon säger nej, om godkännandet saknas eller om någon hanterare med vetorätt ger ett fel.

Vid hög belastning kan Calcite skjuta upp öppning av reserverade behållare, klick i deras menyer och engångsuppgifter som det ansvariga tillägget har schemalagt för en spelare. Köade åtgärder behåller sin ordning för varje anslutning. Calcite avvisar skiftklick som bygger på ett inaktuellt menyläge om de skulle flytta föremål från spelarens inventarium till menyn eller hämta dem från en plats i menyn vars innehåll har ändrats.

Ange `inventory_events_actor_only = true` i `plugin.toml` bara om `container_open`, `inventory_click` och `virtual_menu` klarar sig med enbart spelaren som utförde åtgärden i spelarlistan. Vid utskick till flera pluginer behöver bara de aktiverade pluginer som lyssnar på händelsen välja inställningen.

`"container_close"` utlöses en gång när en öppen meny stängs eller ersätts, även virtuella menyer. Vid frånkoppling körs den före `"player_quit"`. Den skrivskyddade ögonblicksbilden `inventory` innehåller bara behållarens platser som menyn stängdes. Den går ut när hanteraren returnerar. Du kan inte avbryta stängningen eller öppna en virtuell meny från den här hanteraren. En nekad öppning och att stänga spelarens eget inventarium utlöser den inte.

`"container_closing"` utlöses före det, medan menyn fortfarande är öppen med allt på platserna och på muspekaren. `menu_info` och `inventory_find` visar den som den är, och `inventory_set` ändrar den. Det en hanterare tar ut får spelaren inte tillbaka, inte heller när de lämnar servern. Du kan inte avbryta stängningen, och en meny som hanteraren öppnar kommer efter den.

### Entiteter {#entities}

| Händelse | Kan avbrytas | Fält |
| --- | --- | --- |
| `"player_natural_spawning"` | ja | `player`, `world`, `radius`* |
| `"entity_construct"` | ja | `entity`, `world`, `blocks`, `states` |
| `"entity_spawn"` | ja | `entity`, `reason`, `parent`?, `orb_source`? |
| `"entity_coming"` | ja | `entity`, `reason`, `why`?, `kind`?, `world`?, `at`?, `placer`?, `on`?, `face`?, `hand`?, `stack`?, `made_of`?, `old_goes`*?, `dropper`?, `bolt`?, `spawner`?, `thrower`?, `spends`*?, `gone`? |
| `"entity_add"` | nej | `entity`, `world` |
| `"player_shear"` | ja | `player`, `entity`, `item`, `hand`, `items`* |
| `"entity_shoot"` | ja | `entity`, `projectile`, `world`, `weapon`, `ammo`, `hand`, `force` |
| `"entity_change_block"` | ja | `entity`, `world`, `pos`, `from`, `state`, `gone`? |
| `"phantom_spawn"` | ja | `player`, `world`, `pos`, `index`, `count`, `abort_group`* |
| `"entity_tame"` | ja | `entity`, `player` |
| `"entity_breed"` | ja | `entity`, `partner`, `player`?, `kind`, `egg` |
| `"entity_shear"` | ja | `entity`, `player`?, `pos`?, `tool`, `equipment`? |
| `"entity_convert"` | ja | `entity`, `kind`, `cause`, `player`? |
| `"entity_remove"` | nej | `entity`, `reason` |
| `"entity_left"` | nej | `entity`, `reason`, `why`?, `body`?, `world`?, `at`? |
| `"entity_damage"` | ja | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `knockback`*, `gone`?, `guards`?, `final`*?, `critical`?, `sweep`?, `context_owner`?, `context`? |
| `"entity_death"` | ja | `entity`, `killer`?, `weapon`?, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `revive`*?, `sound`*?, `sound_category`*?, `sound_volume`*?, `sound_pitch`*?, `by`?, `dealt_by`?, `gone`? |
| `"entity_heal"` | ja | `entity`, `amount`*, `reason`, `source`? |
| `"entity_land"` | ja | `entity`, `world`, `pos`, `state`, `distance`* |
| `"mob_block_contact"` | ja | `entity`, `world`, `pos`, `state` |
| `"entity_effect_tick"` | ja | `entity`, `effect`, `duration`, `amplifier`, `flags`, `player`? |
| `"effect_apply"` | ja | `entity`, `effect`, `duration`*, `amplifier`*, `cause`, `instant`, `player`?, `potion`?, `source_uuid`?, `flags`*, `current_duration`?, `current_amplifier`?, `current_flags`?, `cloud_uuid`? |
| `"player_effect_removed"` | nej | `player`, `effect`, `active_again` |
| `"player_action"` | nej | `player`, `world`, `tick`, `x`, `y`, `z`, `action`, `target`?, `item`?, `weapon`?, `slot`?, `amount`?, `block`?, `mend_slot`?, `xp_spent`?, `xp_left`?, `xp_source`? |
| `"block_placed"` | nej | `player`, `world`, `tick`, `pos`, `against`, `state`, `hand`, `item` |
| `"piston_committed"` | nej | `world`, `pos`, `extending`, `blocks`, `destinations`, `states`, `destroyed` |
| `"player_equipment_changed"` | nej | `player`, `revision`, `initial`, `before`, `after`, `unavailable`? |
| `"falling_block_land"` | nej | `entity`, `world`, `pos`, `state`, `dropped` |
| `"projectile_fired"` | nej | `player`, `hand`, `item`, `ammo`?, `projectile`, `shot`, `index` |
| `"projectile_hit"` | ja | `projectile`, `entity`?, `pos`?, `face`? |
| `"projectile_launch"` | ja | `player`, `projectile`, `shooter`, `item`?, `pos`, `velocity`*, `fishing_max_distance`*? |
| `"projectile_enter_liquid"` | nej | `projectile`, `world`, `pos`, `fluid`, `shooter`? |
| `"fishing_hook_state"` | nej | `hook`, `world`, `before`, `after`, `player`? |
| `"fishing_hook_progress"` | nej | `hook`, `world`, `phase`, `ticks`, `player`? |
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
| `"vehicle_move"` | nej | `entity`, `world`, `from`, `to`, `from_yaw`, `from_pitch`, `yaw`, `pitch` |
| `"hanging_break"` | ja | `entity`, `cause`, `by`?, `direct`?, `source`?, `item`, `gone`? |
| `"entity_leash"` | ja | `entity`, `holder`?, `player`?, `hand`?, `why` |
| `"entity_tamed"` | ja | `entity`, `owner` |
| `"creeper_charge"` | ja | `entity`, `bolt`? |
| `"entity_knockback"` | ja | `entity`, `by`?, `direct`?, `source`?, `why`, `strength`, `push`*, `gone`? |
| `"item_despawn"` | ja | `entity`, `at` |
| `"item_merge"` | ja | `entity`, `target` |
| `"potion_splash"` | ja | `entity`, `world`, `at`, `hit`?, `pos`?, `face`?, `lingering`, `targets`*, `strengths`*, `hurt`*?, `put_out`*?, `refreshed`*?, `cloud`?, `gone`? |
| `"entity_birth"` | ja | `entity`, `mother`, `father`, `breeder`?, `xp`* |
| `"player_totem"` | nej | `player`, `hand`?, `saves`* |
| `"slime_split"` | ja | `body`, `world`, `count`* |
| `"stand_swap"` | ja | `player`, `entity`, `hand`, `slot`, `held`?, `has`? |
| `"entity_air"` | ja | `entity`, `had`, `air`* |
| `"merchant_offer"` | ja | `entity`, `offer`* |
| `"xp_bottle"` | nej | `entity`, `hit`?, `pos`?, `face`?, `xp`*, `shows`*, `gone`? |
| `"cloud_apply"` | ja | `entity`, `targets`* |
| `"entity_moved"` | ja | `entity`, `world`, `from`, `to_world`*, `to`* |
| `"portal_touch"` | ja | `entity`, `world`, `pos`, `kind` |
| `"mob_totem"` | nej | `entity`, `hand`?, `saves`* |
| `"object_damage"` | ja | `entity`, `source`, `attacker`?, `direct`?, `amount`*, `gone`? |
| `"slime_pieces"` | ja | `body`, `world`, `pieces` |
| `"armor_stand_death"` | ja | `entity`, `source`, `attacker`?, `direct`?, `drops`*, `xp`*, `gone`? |
| `"block_fall"` | ja | `world`, `pos`, `state`, `left` |
| `"player_effect_end"` | nej | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all` |
| `"player_effect_give"` | ja | `player`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `source`?, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"player_effect_expire"` | ja | `player`, `effect`, `duration`, `amplifier`, `flags` |
| `"portal_use"` | ja | `entity`, `from`, `to`*, `entry`, `kind`?, `at`*?, `search_radius`*?, `creates`*?, `creation_radius`*?, `gateway_exact`?, `gateway_link`?, `gateway_destination`*? |
| `"portal_exit"` | nej | `entity`, `from`, `to`, `portal`, `destination`, `before`, `proposed`, `velocity`*? |
| `"entity_act"` | ja | `entity`, `world`, `act`, `other`?, `at`?, `word`*, `amount`*, `was`?, `data`*? |
| `"entity_go"` | ja | `entity`, `world`, `act`, `other`?, `at`?, `amount`* |
| `"piglin_barter"` | ja | `entity`, `world`, `item`, `items`* |
| `"vehicle_meet"` | ja | `entity`, `world`, `other`?, `pos`?, `motion`?, `boards` |
| `"mob_move"` | ja | `entity`, `world`, `from`, `to`*, `from_yaw`, `from_pitch`, `yaw`*, `pitch`* |
| `"mob_pickup"` | ja | `mob`, `entity`, `item`, `remaining`, `takes`* |
| `"mob_effect_end"` | ja | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `all`, `gone`? |
| `"mob_effect_give"` | ja | `entity`, `effect`, `duration`, `amplifier`, `flags`, `cause`, `replaces`, `current_duration`?, `current_amplifier`?, `current_flags`? |
| `"mob_target"` | ja | `entity`, `target`*?, `was`?, `why`? |
| `"vehicle_tick"` | nej | `entity`, `world` |
| `"entity_track"` | ja | `player`, `entity`, `on`, `gone`? |
| `"equipment_change"` | nej | `entity`, `world`, `changes` |

`"entity_add"`, `"entity_left"`, `"vehicle_move"` och `"portal_touch"` utlöses när ticken slutar, för det som hände i den. Entiteten i `"entity_left"` är borta då, så läs `body`. Till skillnad från `"entity_coming"` utlöses `"entity_add"` även för det som laddas med sin chunk eller kommer från en annan dimension.

Vid nästa pluginbarriär jämför `"entity_target"` målet före den första ändringen under mobbens tur med det aktuella målet. Om de är lika utlöses ingen händelse. Ett avbrott återställer det tidigare målet om det finns kvar, annars rensas målet. En redan utförd attack kan inte göras ogjord.

Det som gjorde skadan kan vara borta när en händelse nämner det: en snöboll som träffade, en brygd som gick sönder, TNT som small. Då hittar anrop ingenting för handtaget, så läs vad det var i `gone`.

`"player_lunge"` utlöses när en spelares spjut är på väg att knuffa dem, efter det själva stöten gjorde och innan det slits, gör dem hungrigare eller hörs. En stöt som inte knuffar någon, som med för lite mat, utlöser den inte, och det gör inte en mobs stöt heller.

`"entity_air"`, `"vehicle_move"`, `"portal_touch"` och `"player_exhaustion"` kan utlösas varje tick för varje entitet de gäller. Håll de här hanterarna snabba.

`"entity_go"`, `"mob_move"`, `"vehicle_meet"` och `"vehicle_tick"` kan utlösas varje tick för varenda mobb eller farkost, så prenumerera bara där du behöver dem. Alla utom den första utlöses när ticken slutar, och det gör också `"entity_track"`, `"equipment_change"` och `"player_statistic"`. Avbryter du en av dem görs det som hände ogjort, eller så gäller svaret från nästa tick.

`"entity_act"` täcker det som mobbar, spelare och andra entiteter gör och som inte har en egen händelse. `act` säger vad de gör, och vad de andra fälten betyder beror på det. Fält märkta med `*` i den här tabellen kan ändras.

| `act` | Vad som händer | Fält |
| --- | --- | --- |
| `fall_in_love` | En spelare matar ett djur, och det är redo att para sig. | `other`: spelaren. `amount`*: i hur många ticks. |
| `fertilize_egg` | En sköldpadda, en groda eller en sniffare parar sig och ska lägga ägg. | `other`: partnern. `amount`*: erfarenheten det ger. `data`: `breeder`, UUID för spelaren som matade den. |
| `go_home` | En sköldpadda ger sig av till stranden där den lägger ägg. | |
| `dig` | En sköldpadda börjar gräva ett bo. | `at`: var. |
| `lay_eggs` | En sköldpadda lägger sina ägg. | `at`: var. `amount`*: hur många. |
| `regrow_wool` | Ett får som ätit gräs får tillbaka sin ull. | |
| `dye` | En spelare färgar ett får eller ett husdjurs halsband. | `other`: spelaren. `word`*: färgen. |
| `sit_down`, `stand_up` | Ett husdjur, en räv eller en panda sätter sig eller reser sig. | |
| `tell_death` | Ett husdjur dog, och ägaren ska just få veta det. | `other`: ägaren. `data`*: `message`, vad de får veta. |
| `enter_block` | Ett bi går in i sin bikupa. | `at`: bikupan. |
| `change_career` | En bybo får ett yrke eller förlorar det. | `word`*: yrket, `minecraft:none` när det går förlorat. |
| `restock_trade` | En bybo fyller på ett byte. | `data`: bytet. |
| `get_angry` | En zombifierad piglin blir arg. | `other`: på vem. `amount`*: i hur många ticks. |
| `fall_asleep`, `wake_up` | En fladdermus somnar eller vaknar. | |
| `shiver`, `warm_up` | En vandrare blir kall eller varm. | |
| `ready_potion`, `drink_potion` | En häxa tar fram en brygd eller har druckit den. | `data`*: brygden. |
| `throw_potion` | En häxa kastar en brygd. | `other`: på vem. `data`*: brygden. |
| `notice_stare` | En enderman kollar om en spelare stirrar på den. | `other`: spelaren. `amount`*: 1 om den bryr sig, annars 0. |
| `escape` | En enderman har teleporterat sig på egen hand. | `at`: var den var. `word`: varför, en av `runaway`, `stare`, `indirect` och `critical_hit`. |
| `cast_spell` | En frammanare eller en illusionist kastar en besvärjelse. | `word`: besvärjelsen. |
| `ignite` | En spelare tänder en creeper. | `other`: spelaren. `amount`*: hur många ticks tills den exploderar. |
| `puff` | En blåsfisk blåser upp sig eller krymper. | `amount`: hur mycket, från 0 till 2. `was`: hur mycket innan. |
| `choose_container` | En koppargolem väljer en behållare att gå till. | `at`: behållaren. |
| `judge_item` | En koppargolem kollar om föremålet den bär ska ner i en behållare. | `at`: behållaren. `data`: föremålet. `word`*: `yes` eller `no`. |
| `suspect` | En vakts ilska mot någon ändras. | `other`: mot vem. `amount`*: hur arg den är. `was`: hur arg den var. |
| `appear` | En urväktare visar sig på en spelares skärm. | `other`: spelaren. |
| `spring_trap` | En skeletthästs fälla löser ut. | |
| `phase` | Enderdraken går in i en annan fas. | `amount`*: fasens nummer. `was`: den förra. |
| `load_crossbow` | En mobb eller en spelare har laddat ett armborst. | `word`: `mainhand` eller `offhand`. `amount`*: 0 låter dem behålla ammunitionen. `data`: armborstet. |
| `pose` | En mobb eller en spelare har bytt ställning. Det kan inte avbrytas. | `word`: ställningen. `amount`: dess nummer. `was`: den förra. |
| `stick_arrows` | Antalet pilar som sitter fast i en mobb eller en spelare ändras. | `amount`*: hur många. `was`: hur många innan. |
| `damage_item` | Något en mobb har på sig slits. | `word`: platsen. `amount`*: hur mycket. `data`: föremålet. |
| `ride_jump` | En häst eller en kamel hoppar med sin ryttare. | `other`: ryttaren. `amount`: hur kraftigt. |
| `merge_orb` | En erfarenhetsklot tar upp en annan. | `other`: den andra. |
| `explode` | En fyrverkeriraket exploderar. | `at`: var. |
| `name` | En spelare ger en entitet ett namn med en namnskylt. | `other`: entiteten. `data`*: `name`. `amount`*: 0 låter den försvinna av sig själv ändå. |
| `lock_age` | En spelare hindrar ett ungt djur från att växa upp, eller låter det växa igen. | `other`: djuret. `amount`: 1 eller 0. `word`: handen. `data`: föremålet. |
| `change_frame` | En spelare sätter något i en föremålsram, vrider det eller tar ut det. | `other`: ramen. `word`: `place`, `rotate` eller `remove`. `data`*: föremålet. |
| `smash` | En spelare träffar en entitet med en stridsklubba efter ett fall. | `other`: entiteten. `amount`*: 1 om det är en krossattack, annars 0. `data`: stridsklubban. |
| `lower_shield` | Ett slag sätter en spelares sköld ur spel. | `other`: vem som slog. `amount`*: i hur många ticks. |
| `ready_arrow` | En båge eller ett armborst väljer en pil som spelaren bär på. | `data`: pilen. Avbryter du blir det nästa pil. |
| `reset_cooldown` | En spelares attack börjar laddas om efter ett slag. | `other`: vem de slog. `amount`: hur långt den var laddad, från 0 till 1. |
| `wait_for_xp` | En spelare väntar innan de plockar upp nästa klot. | `amount`*: hur många ticks. |
| `spectate`, `stop_spectating` | En åskådare börjar eller slutar se genom en entitets ögon. | `other`: entiteten. |

`"entity_go"` är detsamma för hur mobbar tar sig fram. `act` är `find_path` (`at` är vart vägen leder, `other` vem den är ute efter), `jump`, eller det som ett slem gör: `wander`, `swim`, `chase` (`other` är vem) och `turn` (`amount`* är riktningen i grader).

En del av detta frågar mobbar om gång på gång, som en blick, en besvärjelse eller ett slems väg. Då gäller svaret från deras nästa tick.

`"entity_coming"` utlöses när en entitet kommer in i en värld, innan någon spelare ser den och i tid för att ändra den genom dess handtag. Avbryter du kommer den inte in. En mob som skulle bli en annan förblir då som den är, och föremålet som användes för att placera eller kasta entiteten förbrukas inte. Sätt `spends` till false för att låta spelaren behålla det de kastar. Det som sparats eller genererats med sin chunk eller kommer från en annan dimension utlöser den inte. Det som en plugins anrop skapar direkt utlöser den när anropet är slut. Då finns det redan i världen, och avbryter du tas det bort igen.

`"mob_target"`, `"mob_pickup"`, `"entity_combust"`, `"entity_interact"`, `"creeper_charge"`, `"vehicle_damage"` och `"hanging_break"` utlöses innan det sker, så allt förblir som det är när du avbryter. Samma sak kan komma igen direkt: en mob som står i eld brinner längre för varje tick, och en som inte får ha ett mål letar efter ett igen. En spelare står i elden i en sekund innan de börjar brinna, och `"entity_combust"` utlöses först från och med då. Se till att de här hanterarna är snabba.

`"entity_mount"` och `"entity_leash"` utlöses både när det börjar och när det slutar. Hindrar du en ryttare från att stiga av teleporteras den inte heller. En spelare som dör stiger av när den kommer tillbaka. En mob som dör, en ryttare vars fordon är borta och ett koppel som sträcks för långt lossnar vad en hanterare än säger.

`"entity_knockback"` utlöses innan ett slag eller en explosion knuffar en mob eller en spelare. Ett slag kan knuffa två gånger, en gång för själva slaget och en gång för språng eller en förtrollning, och utlöser den varje gång. Sätt `push` för att ändra det som läggs till rörelsen.

`"entity_damage"` utlöses när en spelare eller en mobb just ska skadas. Den är inte immun mot träffen, och dess sköld, rustning och skadenedkylning har inte gjort något ännu. Om du avbryter är det som om träffen aldrig kom: ingen skada, knuff, inget ljud och ingen nedkylning. `amount` är skadan före sköld och rustning. `knockback` är knuffen som följer med skadan, 0.4 eller 0, utan den extra knuffen från en sprint, en förtrollning eller en explosion. Sätt dem till ett ändligt tal, minst 0. `guards` är det som skölden, rustningen, effekterna och förtrollningarna ska ta av `amount`. Sätt `final` för att få exakt så mycket avdraget i stället. En träff som nedkylningen ignorerar utlöser den inte, så att stå i lava utlöser den inte varje tick. För en starkare träff under nedkylningen är `amount` bara det som går utöver den förra träffen. Senare träffar mäts mot träffen som den kom, vad en hanterare än gjorde av den. Skada som en plugin ger med `entity_damage` utlöser den också, och det gör även skada från en [liveinstans](live-instance.md), men inte hos instansens egen plugin. `/kill` och att falla ur världen utlöser den också, så en hanterare som avbryter alla träffar stoppar även dem. `attacker` är entiteten som orsakade träffen, till exempel skytten för en pil, och hanterare kan läsa den. En pil som ingen har skjutit är sin egen `attacker`. Fältet saknas när ingen orsakade träffen eller när den som gjorde det är borta. Om en plugin gör anspråk på `invulnerability` utlöser en träff på en spelare den även under nedkylningen, eftersom anspråket avgör senare. Rustningsställ, båtar, gruvvagnar, hängande entiteter, endkristaller, föremål och egna entitetstyper utlöser den inte. En egen entitetstyp har ett eget [återanrop `hurt`](registries.md). För att ändra rustning, sköldar eller nedkylningen gör du anspråk på [leverantören `"combat"`](providers.md#combat).

En träff från `entity_damage_with` har även `context_owner`, pluginens ID som servern sätter, och `context`, pluginens sammansatta NBT-tagg. Alla lyssnare kan läsa båda. De kan inte ändras och följer inte med till nästa träff.

`"entity_death"` utlöses när en mobb håller på att dö. `killer` är spelaren som skadade den under de senaste 100 tickarna, och `weapon` det som hen höll när den dog. `source`, `attacker` och `direct` läses som i `"player_death"`. Att ändra `drops` och `xp` ändrar vad som faller. Servern kan skicka sitt eget dödsmeddelande, till exempel det som ett husdjurs ägare får, före eller efter den här händelsen, så räkna inte med ordningen. En spelares död utlöser `"player_death"` i stället. Avbryter du händelsen lever mobben vidare med `revive` i hälsa, och inget släpps, men den som dödade den har redan fått dödandet tillgodoräknat och en plundrare har lämnat sin räd. `sound` är det som hörs av döden, och inget hörs när du avbryter den. Före en död frågar `"player_totem"` eller `"mob_totem"` om en Totem of Undying räddar dem. Sätt `saves` till true för att rädda dem utan en. Bara en plugin med `api_version` 1.193 eller nyare, eller en som är gjord av en Java-plugin, kan avbryta händelsen. Andra får `denied`.

Två par av händelser berättar om det som kommer och går:

- `"entity_spawn"`: Något nytt är på väg in och finns inte där än. Använd den för att hålla saker ute.
- `"entity_coming"`: Samma ögonblick, men du kan använda entiteten som vilken annan som helst och får veta vem som placerade, kastade eller släppte den. Använd den om du behöver det.
- `"entity_remove"`: Något är borta för gott. Använd den för att städa efter en entitet.
- `"entity_left"`: Något lämnade sin värld på något sätt, även när det lästes ur minnet eller gick till en annan värld, med sina sparade data. Använd den om du håller reda på något för varje entitet som är inläst.

`"player_natural_spawning"` körs i `RegionCtx` högst en gång per tick för varje spelare som inte är åskådare, före naturlig spawning och bara när någon sorts mob ligger under sin gräns. Sätt `radius` till ett heltal från 0 till 8 (standard 8). En grupp kan börja i en tillåten chunk om mitten ligger mindre än `16 * radius` block från minst en deltagare i horisontalled. Att avbryta eller ange noll tar bara bort den spelarens bidrag under den här ticken. Grupper kan passera gränsen. Mobgränser, minimiavstånd till spelare, bebodd tid, särskilda spawnrar och spawnerblock förblir oförändrade. Läs `radius` i stället för att utgå från 8, eftersom en senare version kan börja med ett annat värde. En hanterare som misslyckas, eller som servern hoppar över för att pluginen har använt upp sin tid, lämnar radien som hanterarna före den satte den. En spelare som håller på att koppla från tillfrågas inte och räknas med standardradien.

`"entity_construct"` utlöses för snö-, järn- och koppargolemar samt withrar när skyddet tillåter att mönstret ändras. Läs `entity` med `entity_snapshot`. Varje position i `blocks` har sitt körtids-ID för blocktillståndet på samma index i `states`. Listan går nedåt i varje kolumn av mönstret och tar med platser som måste vara luft. Positioner i en annan region ger ingen extra åtkomst. Om du avbryter står blocken kvar och `"entity_spawn"` utlöses inte. Annars kan den händelsen fortfarande neka samma entitet innan några block tas bort. Under händelsen kan den nya entiteten bara läsas med `entity_snapshot`. Anrop som ändrar den, läser dess NBT eller letar efter den i ett område ger `unsupported`. Händelsen utlöses inte när ett anrop från en liveinstans fullbordar mönstret.

`"entity_spawn"` utlöses innan en entitet kommer in i en värld, vad den än kommer av: en mobb, något som släpps, en pil, en båt, ett fallande block eller en blixt. `reason` är en [`SpawnReason`](api/types.md#spawnreason). Entiteten är inte där ännu: bara händelsens hanterare kan läsa den, med `entity_snapshot`, och `entities_in_box` hittar den inte. De kan ändra den som vilken annan som helst, och det görs när den är på plats. För ett fallande block, TNT, en golem eller en wither returnerar `entities_in_box` `unsupported`. Ett riddjur och dess ryttare utlöser var sin. Den utlöses inte för spelare, för det som kommer tillbaka med en sparad chunk eller en spelare, eller för det som går genom en portal. Den utlöses inte heller under ett anrop från en [live-instans](live-instance.md) eller för en chunk som ett pluginanrop laddar.

Sedan 1.114 kan du läsa det valfria fältet `orb_source` med `let source: u32? = e.get("orb_source")`. Det skrivskyddade värdet [`OrbSource`](api/types.md#orbsource) visar om ett nytt erfarenhetsklot kommer från en flaska (`bottle`), handel (`trade`), avel (`breeding`) eller en fiskefångst (`fishing`). `reason` är oförändrat. Fältet saknas annars, även för framkallade klot och belöningar med okänt ursprung. Om du avbryter hindrar du bara det här klotet från att dyka upp. En belöning som läggs direkt till ett befintligt klot utlöser ingen sådan händelse. Senare versioner kan lägga till fler källor och sätta fältet för fler klot, till exempel från dödsfall och brutna block. Behandla ett fält som saknas eller ett värde du inte känner till som okänt.

Avbryter du kommer entiteten inte. Det den kom av ges inte tillbaka: ägget, båten eller pilen är förbrukad, föräldrarna har fått para sig, en spawner väntar sin vanliga tid, och det som släpptes, även erfarenhet, går förlorat. För att ändra vad som släpps använder du `"item_drop"` och `drops` i `"block_break"` och `"entity_death"`. Det entiteten skulle ha blivit till av finns kvar: en mobb som just skulle bli en annan förblir som den är och börjar om sin väntan, och blocken till ett fallande block, TNT, en golem eller en wither står kvar. `/summon` misslyckas. `unstable` TNT som en spelare slår sönder är borta oavsett, en piglin släpper ändå det den bär på, och en nekad plundrare räknas som besegrad.

Från och med 1.91 ingår `parent` i `"entity_spawn"` när en shulker delar sig. Senare versioner kan ta med det för andra entiteter också, så kontrollera entitetens typ. Den nya shulkern har fortfarande orsaken `breeding`. Om du avbryter stannar originalet där det teleporterade sig. Du behöver fortfarande tillgång till dess region för att läsa dess uppgifter.

`"entity_tame"`, `"entity_breed"`, `"entity_shear"` och `"entity_convert"` (1.184) frågar innan en varelse får en ägare, får ungar, förlorar något till en sax eller blir en annan sort. Vanilla har bestämt sig då, och inget av det är gjort ännu. Inga fält kan ändras. Det här blir kvar om du avbryter:

- `"entity_tame"`: ett misslyckat försök. Maten är förbrukad, och en häst som rids kastar av spelaren.
- `"entity_breed"`: ingen unge, inget ägg, ingen erfarenhet och inget framsteg. Djur är inte längre kära och kan matas igen direkt. Bybor beter sig som om ingen säng var ledig.
- `"entity_shear"`: varelsen och saxen som de var. En utskjutare klickar som när den misslyckas.
- `"entity_convert"`: varelsen som den är. En väntan som gått ut, som för en zombie under vatten, börjar om helt. En bybo som dödas av en zombie dör, och blixten skadar en gris eller bybo.

Handlingen faller också bort om en hanterare tar bort eller flyttar varelsen eller den andra föräldern, eller ändrar dess utrustning. När en spelare matar eller klipper gäller detsamma föremålet i handen, den valda platsen i snabbfältet, menyn, världen, spelläget och positionen, och då finns maten kvar. De två går på klientens budget och räknas som avbrutna om din hanterare hoppas över på grund av den. Ungen eller den nya varelsen går sedan genom `"entity_spawn"`. Avbryts bara den blir föräldrarna som om de hade fått ungen. En svampko utlöser `"entity_shear"` och sedan `"entity_convert"` innan något faller. Det plugins gör själva utlöser ingen av dem.

`"phantom_spawn"` (1.91) frågar om varje medlem i en grupp som beror på sömnbrist innan någon av dem skapas. `player` anger spelaren som inte har sovit på länge. Alla delar samma `pos`. `index` börjar på noll och `count` behåller den ursprungliga gruppstorleken. Avbryt för att hoppa över en medlem. Om du också sätter `abort_group` till `true` hoppar servern över resten av den här gruppen. Övriga spelare får fortfarande sin tur. Varje fantom som skapas utlöser fortfarande `"entity_spawn"` med orsaken `natural`. Om en `spawning`-leverantör svarar för `minecraft:phantom` skapar den sin egen grupp, och då körs inte `"phantom_spawn"`.

En entitet som en hanterare spawnar utlöser också händelsen. Det hanterare för vilken händelse som helst ber om på grund av den väntar till nästa tick, som gör högst 256 sådana i varje värld, så hanterare som spawnar något för varje spawning håller inte upp en tick. Efter 16 i rad, eller med 4096 som väntar, hoppas resten över och loggas. Det som händer av sig självt i en senare tick, som sand som faller, räknas på nytt. Det gör också det en hanterare för `"entity_remove"` spawnar, så begränsa det själv.

`"entity_remove"` utlöses när en entitet är borta för gott. `reason` är `killed` när den dödades, även av `/kill`, och `discarded` för allt annat, som en mobb som despawnade, ett föremål som plockades upp eller en mobb som blev en annan. Den utlöses efter mobbarnas turer i den ticken, och bara dess hanterare kan fortfarande läsa entiteten, som den var när den försvann. Den utlöses inte för spelare, för det som laddas ur med sin chunk eller spelare, eller för det som går genom en portal.

`"explosion"` utlöses innan en explosion bryter block och skadar entiteter. Ta bort block ur `blocks` för att skona dem; de du lägger till ignoreras. Ändrar du `power` räknas blocken ut på nytt, och `blocks` ignoreras. Avbryter du den stoppas allt, även ljudet. En explosion som förstör så många block att händelsen inte ryms i 1 MiB, eller i NBT-avkodarens gräns på 2 MiB, inträffar inte så länge en plugin lyssnar. `cause` följer numren i [`world_guards_set`](api/world.md#world_guards_set), som håller explosioner borta från en plats utan ett anrop.

`"falling_block_land"` utlöses när ett fallande block lägger sig på plats, eller blir ett föremål, då `dropped` är true. `state` är blocket som föll. Den fallande entiteten kan fortfarande läsas i hanteraren. En landning som skjuts upp till en senare tick eller ett block som föll för länge utlöser den inte.

Vid nästa spelarbarriär rapporterar `player_action` upp till 64 slutförda handlingar per spelare, i spelarens egen ordning. Ordningen mellan olika spelare är inte garanterad. Avbryt den ursprungliga interaktionen om du vill hindra handlingen. Ett mål-ID är tillfälligt och gäller bara i den världen. Omladdning, död, resor, frånkoppling och budgetgränser kan göra att observationer går förlorade, så se till att belöningar tål upprepning. Matcha nycklarna med `item_triggers.Filter.Action`. Varje projektil och varje stack med fiskefångst räknas för sig.

- `sprint_start`, `sprint_stop`, `sneak_start`, `sneak_stop`, `swim_start`, `swim_stop`, `glide_start`, `glide_stop`, `jump`, `mount`, `dismount`
- `projectile_release`, `riptide`, `shield_block`, `shield_push`, `shield_break`, `shield_disable`
- `fishing_cast`, `fishing_empty`, `fishing_ground`, `fishing_hook_item`, `fishing_hook_entity`, `fishing_loot`, `fishing_no_loot`
- `bucket_fill`, `bucket_empty`, `bucket_capture`, `bucket_milk`, `bucket_evaporate`, `plate_press`, `fertilize`, `brush_complete`, `mending`

Använd `block_placed` för att hitta huvudblocket efter en lyckad placering. Tillståndet kan skilja sig från föremålet. `piston_committed` ger parallella listor med startpositioner, destinationer och tillstånds-ID:n när flytten börjar. Använd `block_instances.Blocks` för att flytta poster tillsammans och bekräfta dem när du har kontrollerat destinationen. Kasta poster vid borttagning, urladdning, överlämning eller luckor. Cachen kan inte bevisa ägarskap efter en ersättning med samma tillstånd.

Använd `BlockIdentity` för ett serienummer som sparas i din egen blockentitet. Välj helst en typ utan synkronisering. Kontrollera med `read` i ett senare återanrop efter `initialize`. En vanlig ersättning saknar serienumret. En säkerhetskopia eller ett kommando kan återställa det, så kontrollera ägarskap separat.

Ge `progression.Track` en stabil nyckel och stigande kumulativa trösklar för sparade framsteg. Anropa `read` och skicka sedan revisionen till `change`. En upprepad revision misslyckas, och saldot kan inte övertrasseras. `unlocked` visar bara nivåer som nås för första gången. Håll externa belöningar åtskilda och säkra att försöka igen.

`"entity_heal"` utlöses när en skadad spelare eller mobb just ska läka. `reason` är `eating` för mat, mättnad och det en spelare ger en mobb, till exempel tackan till en järngolem, `peaceful` för svårighetsgraden Fridfull, `regen` för Regenerering och för en mobb som läker av sig själv, till exempel en wither, en allay, en häst eller en happy ghast, `magic` för omedelbar hälsa, eller `wither` när en witherskalle som den sköt dödar något. Sätt `amount` till ett ändligt antal hälsopoäng, minst 0. Hälsan stannar fortfarande vid det högsta värdet. Att avbryta stoppar bara läkningen: drycken eller maten förbrukas ändå och naturlig läkning kostar fortfarande mättnad eller mat. Ändringar som en hanterare begär görs efter det pågående steget. En plugins eget anrop till `entity_heal` och spelare och mobbar med full hälsa utlöser den inte. Det gör inte heller rustningsställ eller en enderdrake som läks av sina kristaller. Åtgärden `heal` utlöser den för de andra pluginen, med `plugin` som `reason` när pluginen inte anger någon.

Från och med 1.111 kan du läsa `HealSource` med `e.get<u32>("source")`. Värdet kan inte ändras. När `reason` är `regen` skiljer det mellan regenereringseffekten (`regeneration`), en mobb som återfår hälsa på egen hand (`passive`) och en wither som dyker upp (`wither_spawn`). För `eating` betyder `food` att spelaren själv återfår hälsa och `interaction` att spelaren matar eller reparerar en mobb. Äldre värdar utelämnar `source`. Senare versioner kan lägga till fler, så gå efter `reason` för värden du inte känner till.

`"entity_land"` körs en gång vid positiv fallhöjd innan blocket reagerar, även på egna block. Ändra `distance` för att justera höjden som blocket och fallskadan använder. Vid noll kan blocket fortfarande reagera. Avbryt för att hindra reaktionen och skadan. Landningen, rörelsen, dammet och markvibrationen är kvar. En passagerare som bara delar skadan utlöser ingen ny händelse. Andra ändringar som hanteraren ber om sker efter landningen, så avbryt för att stoppa reaktionen. Hanteraren kan inte läsa en mobbs NBT: `entity_nbt_read` returnerar `unsupported`. Utan ett entitetsfilter får den alla levande typer. Varje mobbtyp den får håller mobbar på serverns huvudtråd, så ta bara med de typer du behöver. Ett filter med bara spelare kostar mobbarna ingenting.

`"mob_block_contact"` körs innan ett block i grundspelet kan påverka en mobb, även om mobben är immun. Det gäller eld, tända lägereldar, kaktusar, kittlar med innehåll, spindelnät, pudersnö, honungsblock, bubbelpelare, sötbärsbuskar, witherrosor och ögonblommor. Senare versioner kan lägga till fler block i listan.

Servern utlöser händelsen för ett block i taget. Om den första kaktusen dödar mobben utlöses ingen händelse för nästa kaktus. Avbryt för att hoppa över effekten av just det blocket den här gången. Om en gris rör vid två eldblock och du avbryter det ena kan det andra fortfarande bränna den. En kolv kan skjuta grisen genom samma block igen under samma tick.

Om servern hoppar över en hanterare för att pluginen har förbrukat sin budget påverkar blocket fortfarande mobben, såvida inte en annan hanterare avbryter händelsen. Vätskor, nollställning av fallhöjd, landningar, signaler och portaler följer egna regler.

`filter` väljer mobben. Bara matchande typer behöver serverns huvudtråd för den här händelsen. Det räcker med en enda prenumeration utan filter för att servern ska behandla alla mobbar på huvudtråden. Läs ögonblicksbilden med `entity_snapshot`. Under mobbens tur ger `entity_nbt_read` svaret `unsupported` och andra ändringar väntar tills turen är slut.

`"projectile_hit"` utlöses när en pil, en treudd, ett kastat föremål, ett eldklot, en vindladdning, ett shulkerskott, lamaspott, ett flöte eller en fyrverkeriraket träffar en entitet eller ett block, innan träffen får någon verkan. `entity` är det som träffades och kan vara en spelare. För enderdraken är det själva draken, oavsett vilken del som träffas. Annars är `pos` blocket. Om du avbryter en träff på en entitet flyger projektilen vidare och träffar inte den entiteten igen. Om du avbryter en träff på ett block lämnas blocket som det är. Ett kastat föremål, ett eldklot, ett shulkerskott eller spott försvinner då utan verkan, en pil, treudd eller ett flöte stannar ändå där, och en raket flyger vidare. När ett plugin gjort för Paper avbryter den, som ett konverterat, är det bara blocket som lämnas som det är, och projektilen verkar som alltid. En pil som träffar flera entiteter utlöser händelsen för var och en. Ett flöte som ligger på ett block, eller en raket som trycks mot ett, utlöser den varje tick. Världsgränsen utlöser den inte. Det en hanterare ändrar i världen ändras efter träffen. Det som ett plugin gjort för Paper gör där med entiteter och spelare sker före träffen, så en entitet som det tar bort skadas inte. Det som det gör med projektilen sker efteråt.

`"dragon_cloud"` (1.133) Drakens andedräkt eller ett av drakens eldklot är på väg att bilda ett moln. Ett avbrott hindrar molnet och, för eldklot, partikeleffekten vid träffen. Även efteråt kan `entity_spawn` hindra molnet från att bildas. Läs av mittpunkten för `entity` med `entity_snapshot` i molnets region. När `cause` är `breath` avser `source` den sittande draken. För `fireball` kan du jämföra `source` med `projectile` i `"projectile_hit"`. Träffen har redan skett och eldklotet kan vara borta. Att avbryta molnet ändrar varken träffen eller att eldklotet tas bort.

Bara eldklot anger `targets`. Listan visar upp till 1024 kandidater till mittpunkten i sökordning och kan vara tom. Den första som är närmare än fyra block blir mittpunkt, även om `more` visar att listan är avkortad. Dessa handtag ger ingen åtkomst till andra regioner. Molnet ger effekter först senare.

`"projectile_enter_liquid"` meddelar att en av projektilerna som `"projectile_hit"` gäller för har kommit in i vatten eller lava. Leta efter samma `projectile` i `"projectile_fired"` för att se vilket föremål som användes. Den kommer före en träff i slutet av samma rörelse, men ett flöte och lamaspott träffar först. Ett flöte som flyter utlöser den inte igen, och det gör inte heller en projektil som bara följer det den sitter fast i. Inget rapporteras för en projektil som redan är borta, till exempel en raket som exploderade i samma tick. Det en hanterare ändrar i världen ändras efter träffen. Anropet hoppas över om plugins inte har någon tid kvar i den ticken.

`"fishing_hook_state"` körs i krokens region precis innan tillståndet ändras. Koppla `hook` till `projectile` i `"projectile_fired"`. Läs `before` och `after` som `FishingHookState`. En krok i luften (`flying`) får tillståndet `hooked` när den fastnar i en entitet eller `bobbing` när den träffar vatten. När den lossnar från entiteten är den i luften igen. `player` finns bara med om spelaren som fiskar är kvar i samma värld. Inget meddelande skickas när kroken kastas ut, vevas in eller fortsätter att guppa. Alla fält är skrivskyddade och ändringen kan inte avbrytas. Anropet hoppas över om plugins inte har någon tid kvar i den ticken, och ändringen meddelas inte igen.

`"fishing_hook_progress"` meddelar en förändring medan `hook` flyter i vattnet. Läs `phase` som `FishingHookProgress`. Vid `lured` närmar sig en fisk, vid `bite` kan spelaren veva in den och vid `missed` har den släppt taget. `ticks` är det nya räknarvärdet, 20 till 80 vid `lured`, 20 till 40 vid `bite` och noll vid `missed`. Regn och tak kan ändra hur fort fisken närmar sig. Räknarna stannar utanför vattnet. Krokens region får ett skrivskyddat meddelande per förändring, med `player` endast om fiskaren är kvar i samma värld. Att veva in eller ta bort kroken utlöser inte `missed`. Senare versioner kan lägga till faser, så ignorera värden du inte känner till.

`"thrown_egg_hatch"` (API 1.127) utlöses en gång efter att ett kastat ägg har träffat något, även för ett ägg från en automat och när dragningen gav noll. Den utlöses inte om träffen avbryts eller ett block tar upp ägget. Ägg som kläcks som block, till exempel sköldpaddsägg och snifferägg, ingår inte. Anropa `entity_snapshot` med `projectile` för ägget som det var vid träffen. `shooter` kan saknas. `rolled` är hur många kycklingar ägget drog, från 0 till 4. Med `world_write` kan du sätta `count` från 0 till 4, även när dragningen gav noll, och `kind` till en mobtyp som kan framkallas där. Mobbarna är ungar om typen har en ålder. Avbryter du kläcks ingenting. Varje mob behöver fortfarande plats och går igenom `"entity_spawn"` med `SPAWN_REASON_OTHER` som `reason`.

Avbryt `"projectile_prepare"` för att stoppa hela salvan innan ammunition eller hållbarhet förbrukas. Om servern hoppar över en kontroll som ett tillägg prenumererar på nekas användningen också. För ett armborst är `phase` lika med `load` innan ammunitionen tas och `launch` innan skottet avfyras. Övriga projektiler använder `launch`. Avbryter du `launch` förblir armborstet laddat. Endast bågar anger skottstyrkan i `power`, från 0,1 till 1. Ett enderöga frågar innan sökningen efter ett fäste börjar, även när inget hittas. Att veva in linan och använda Riptide utlöser inte händelsen.

`"projectile_fired"` rapporterar varje projektil som världen godkänner innan förtrollningarna vid skapandet får effekt. Jämför `projectile` i `"projectile_hit"`. Båda händelserna gäller bara spelares handlingar, även kastade treuddar, raketer som avfyras för hand och enderögon.

Alla projektiler i en salva har samma positiva nummer `shot` på spelarens aktuella anslutning. `index` börjar på 0, även vid enstaka skott. Avbrutna och nekade projektiler lämnar luckor. Meddelandet kan utebli om spelarens budget tar slut eller händelsen är för stor. Räkna inte ammunition med hjälp av meddelandena.

Båda händelserna anger handen i `hand` och hela stapeln före användning i `item`, inklusive egna data och hela armborstets laddning. Vid ett kast är det föremålet i handen. När `ammo` finns med innehåller fältet den valda stapeln före uttag, den första laddade projektilen innan armborstet avfyras eller just den pil eller raket som avfyrades. Använd `Filter.Weapon` för föremålet i handen och `Filter.Stack` för den separata ammunitionen. I båda återanropen ger `inventory_set` på spelaren `STATUS_CONFLICT`. Det gäller även tjänster och anpassade händelser som någon av de båda hanterarna anropar.

`"projectile_launch"` utlöses innan en spelare skjuter en pil, avfyrar en raket med armborst, kastar en dryck, en enderpärla, en snöboll, en isboll, ett ägg, en erfarenhetsflaska eller en vindladdning, eller kastar ut en fiskekrok. Du kan avbryta varje skott för sig. Då skapas ingen projektil i världen och förtrollningseffekterna som annars skulle aktiveras då uteblir. Användningen räknas fortfarande, inklusive förbrukning av föremålet och slitage på vapnet. För en båge eller ett armborst kommer `"entity_shoot"` först. Avbryter du den händelsen flyger inte projektilen och vapnet slits inte. Då följer varken `"projectile_launch"` eller `"projectile_fired"`.

När spelaren kastar ut linan anger `fishing_max_distance` hur långt från ägaren kroken får vara, i block. Startvärdet är 32. En handler kan bara ändra det vid utkast, till över 0 och upp till 512, och kan inte ta bort det. Vid gränsen sitter kroken kvar. Avståndet kontrolleras igen vid nästa tick eller när linan vevas in. Klienter visar en krok bara inom ungefär 64 block från spelaren, och linan tar slut när chunken som kroken är i laddas ur. För en längre lina måste den chunken hållas inladdad.

`shooter` är spelarens entitetshandtag. Handtaget `projectile` har ingen ögonblicksbild förrän entiteten kommer in i världen. En fiskekrok har inget `item`. `velocity` kan ändras, i block per tick, varje del från -10 till 10, och sedan API 1.78 även `fishing_max_distance`. Kastade treuddar, enderögon, skott från varelser, automater, raketer som används för hand, frammaning, överföring och inläsning av entiteter utlöser inte händelsen.

De vanliga tidsbudgetarna för klienter gäller. Om en budget tar slut och en hanterare som kunde ha avbrutit skottet hoppas över kan servern stoppa skottet. Användningen av föremålet räknas fortfarande. Under den här händelsen returnerar `inventory_set` värdet `STATUS_CONFLICT` för inventariet som tillhör spelaren i händelsen. Schemalägg ändringar i inventariet till efter att åtgärden har slutförts.

`"portal_use"` utlöses en gång när en spelare eller en annan entitet just ska gå genom en Netherportal, en Endportal eller en Endport, eller när en spelare klickar på en som åskådare. Det sker innan utgången byggs, så om du avbryter skapas varken portal, plattform i End eller utgång från porten. Om du avbryter för en spelare som gick in i portalen måste spelaren gå ut och vänta 10 tick före nästa försök. Andra entiteter måste hålla sig utanför i 300 tick, båtar, gruvvagnar och mobbar som en spelare rider på i 10 och projektiler i 2. Det som rider på en entitet följer med utan en egen händelse, även spelare. Vill du skicka spelaren någon annanstans avbryter du och anropar `player_teleport`, som avslutar resan. För en annan entitet avbryter du och anropar `entity_teleport`. Använd `"player_teleport"` med orsaken `portal` när du behöver den exakta utgången. Eftertexterna och resor som spelregeln `allow_entering_nether_using_portals` stoppar utlöser den inte.

En hanterare kan också ändra `to` och `at` när en spelare eller en annan entitet går genom en Netherportal, och när en spelare går genom en Endportal. En Netherportal letar då efter en utgång där, och en Endportal skickar spelaren till exakt den platsen. Annars svarar ändringen `denied`. En entitet som inte är en spelare kan inte ledas inom världen den är i, och blir kvar där den är.

Från API 1.115 är `entry` (en `BlockPos`) portalblocket i `from` som startade resan. För en åskådare är det blocket som åskådaren klickade på.

Från API 1.125 har en resa genom en End-port tre fält till. `gateway_exact` säger om porten leder rakt till det sparade utgångsblocket, och `gateway_link` är det blocket, om det finns. Utan `gateway_exact` kan den som reser landa i närheten. Med `world_write` kan du sätta `gateway_destination` till de exakta koordinaterna i samma värld där den här resan ska sluta. Servern letar då inte efter och bygger ingen utgång, och länken lämnas orörd. Platsen måste ligga i samma region som resan, annars ger anropet `out_of_region`, och i en chunk som är inläst med sina entiteter, annars `not_found`. För en plats längre bort avbryter du och anropar `player_teleport` eller `entity_teleport`. Ta bort fältet för vanlig landning. Ett avbrott har fortfarande företräde, och för spelare följer `player_teleport` som vanligt.

Från API 1.164 utlöses `"portal_exit"` en gång för entiteten som går genom en Netherportal, en Endportal eller en Endport. Det sker efter `"portal_use"` och eventuella ändringar i `"player_teleport"`, när servern har beräknat landningsplatsen och hastigheten men ännu inte tillämpat dem. Resan kan fortfarande misslyckas. Passagerare, entiteter som följer efter och spelare som tittar på får ingen egen händelse. Kommandon och den senare teleporteringen av en enderpärlas ägare utlöser den inte heller.

`entity` är entiteten som reser från `from`. Filtret väljer den entiteten. Allt utom spelare läser du med `entity_snapshot`. Dess NBT kan inte läsas här, och på väg till en annan värld ger de andra anropen `stale_handle`. Använd `portal_use` för att läsa eller ändra själva entiteten. Det som rider på den är fortfarande kvar i `from`. `portal` behåller den ursprungliga vägen (`nether`, `end` eller `gateway`). `to` och `destination` anger den slutliga världen och koordinaterna. `before` är rörelsen som används i beräkningen. För en spelare använder servern den senaste rörelse den känner till. Ett fordon kan använda förarens rörelse. Den kan skilja sig från den lagrade hastigheten. `proposed` är den vanliga absoluta hastigheten efter en eventuell vridning eller nollställning. Den kan ligga utanför det `velocity` godtar.

Med `world_write` kan du ange `velocity` för resan i block per tick. Varje komponent måste vara ett ändligt tal från och med -10 till och med 10. Fältet saknas från början. Även om du anger värdet i `proposed` blir hastigheten absolut. Om du tar bort fältet behåller servern och klienten den vanliga rörelsen med de relativa flaggorna. Händelsen kan inte avbrytas. Avbryt `portal_use` för att stoppa resan innan utgången byggs. Hastigheten gäller bara vid övergången. Entiteter som måste stå stilla har kvar den begränsningen. Fysiken kan ändra hastigheten efteråt.

Träffar, skador, läkningar och entiteters resor utlöses på serverns tråd, en i taget. Inom en region kommer de i den ordning entiteterna tickar. Förlita dig inte på ordningen mellan regioner.

Hanterare för `"entity_damage"` och `"entity_heal"` körs mitt i ticken, så långsamma hanterare gör den längre. I en mobbs tur läser hanterare spelare som de var när ticken började, men deras inventarier och NBT och de andra entiteterna i världen som de är nu. Den NBT:n har inte med det en spelare rider på eller deras enderpärlor. Mobben är den enda vars NBT de kan läsa. Det en hanterare ändrar ändras efter turen. Fram till dess ser andra hanterare ändringen i en spelares inventarium, men inte i NBT:n. Spelaren som träffas har det en hanterare ger dem under resten av träffen, så en totem i handen räddar dem.

`"entity_effect_tick"` utlöses precis innan en aktiv effekt verkar på en spelare, en mobb eller ett rustningsställ, även om verkan inte ändrar något, som läkning vid full hälsa. `regeneration`, `poison` och `wither` verkar med sina intervall. `hunger`, `absorption`, `bad_omen` och `freezing` verkar varje tick, och `raid_omen` en gång, när ett tick återstår. `instant_health`, `instant_damage` och `saturation` verkar varje tick så länge de är aktiva. Andra effekter utlöser aldrig händelsen, och det gör inte heller den omedelbara dosen från en brygd. Avbryt för att stoppa verkan. Tiden fortsätter att gå, så effekten kan löpa ut eller ge plats åt en svagare effekt. Utan sin verkan finns `absorption` kvar när hjärtana är slut, `bad_omen` blir inte `raid_omen`, och `raid_omen` tar slut utan en räd. `duration` är antalet tick som återstår före verkan, eller -1 om effekten saknar tidsgräns. `player` finns bara för spelare. Andra ändringar som hanteraren ber om sker efter verkan. Under en mobbs tur läser hanterare spelarna som de var när ticket började. Hanteraren kan inte läsa ett rustningsställs NBT: `entity_nbt_read` returnerar `unsupported`. Håll hanterarna korta. Utan ett entitetsfilter får den alla levande typer. Varje mobbtyp den får håller mobbar på serverns huvudtråd, så ta bara med de typer du behöver. Ett filter med bara spelare kostar mobbarna ingenting.

`"effect_apply"` körs en gång per effekt och mål för förbrukade föremål, stänkbrygder, effektmoln (inklusive dröjande brygder) och doppade pilar som träffar spelare eller mobbar. `cause` är `drink`, `consume`, `splash`, `cloud` eller `arrow`. `potion` skiljer på `minecraft:swiftness`, `minecraft:long_swiftness` och `minecraft:strong_swiftness` även om alla ger snabbhet. En egen blandning kan sakna grundbrygd. För `cloud`-doser identifierar `cloud_uuid` molnet och `source_uuid` identifierar dess ägare när den är känd. Om en bonus bara ska gälla en gång per moln spårar du molnet, målet och effekten tillsammans. Två moln kan ha samma ägare.

`"player_effect_removed"` utlöses när en spelares effekt tar slut: dess sista lager löpte ut, ett kommando rensade den eller ett föremål tog bort den. Den kommer fram vid nästa pluginbarriär, i paketordning, och kan inte avbrytas. Ett dolt lager som lyfts fram förblir aktivt. Tysta återställningar vid död och frånkopplingar skickar ingen borttagning. Kontrollera `active_again` innan du stoppar en timer om samma sort kan ha tillämpats igen.

`"player_effect_end"` berättar samma sak med vad effekten hade kvar och varför den är borta, och om effekter som försvinner när en spelare dör.

Använd `"player_effect_give"` för att skydda spelare mot effekter från en beacon, ett kommando eller en varelse. En beacon och en conduit ger sina om och om igen till alla de når, och en sköldpaddshjälm vid varje tick, så håll hanteraren kort. Med `"player_effect_expire"` kan du behålla en effekt som har löpt ut. För mobbar och rustningsställ kommer `"mob_effect_give"` innan ett kommando ger dem en effekt, och `"mob_effect_end"` innan en löper ut eller ett kommando tar den, och när de dör med den.

Vid `"player_equipment_changed"` bygger du om bonusarna från `after`, även vid ögonblicksbilder med `initial`. Utelämnade platser är tomma. Om `unavailable` är true kastar du dina cachade bonusar och väntar på en ny ögonblicksbild. Med `world_write` anropar du `ctx.player_equipment_effects(player, revision, rows)` i samma återanrop. För en godkänd hjälm i `head` kodar du `{"minecraft:night_vision":0}` som ett NBT-compound. Skicka hela uppsättningen på upp till åtta stödda effekter eller ett tomt compound för att rensa dem. Vanliga effekter av samma sort har företräde.

Använd `calcite.item_stats` för att summera bidrag från upp till 64 källor per egenskap. Ge varje plats och setbonus en egen nyckel. Pluginer genomför själva det resulterande beteendet. De här egenskaperna skapar inga vanilla-attribut. För separata åtgärder returnerar `calcite.item_triggers.first_trigger` indexet för den första matchande regeln för en händelse. Den kör varken åtgärden eller slår ihop separata händelser.

För rustningsnivåer använder du `calcite.equipment.set_count` med distinkta platser. Kombinera bonusar med `Bonuses.offer` och skicka in en gång med `apply`. Ett överhoppat återanrop kan orsaka ännu en ögonblicksbild med `initial`. Bygg om tillståndet utan att dela ut belöningar på ögonblicksbilder med `initial`. Det här återanropet har bara spelar- och platsdata för utrustningsbeslut. Schemalägg orelaterade frågor om mobbar separat. För delade laddningar sparar du en `calcite.item_cooldowns.Cooldowns` per spelare i spelarens ägande region. Varje tabell rymmer 64 återhämtande grupper. Kasta den vid utloggning eller när klockan återställs.

`drink` identifierar effekter från `minecraft:potion_contents`. `consume` identifierar `minecraft:apply_effects`-poster i `minecraft:consumable.on_consume_effects` efter att gruppen passerat sin sannolikhetskontroll. Ett enskilt föremål kan utlösa båda. Att avbryta en effekt lämnar resten av gruppen orörd. Totemeffekter är separata. `consume` täcker också misstänksam gryta och olycksbådande flaskor. Att avbryta en effekt förbrukar fortfarande föremålet.

`flags` har samma bitar som `entity_add_effect`: 1 för omgivningseffekt, 2 för partiklar och 4 för ikonen. För en omedelbar effekt kan det inte ändras.

Innan du förlänger en dos läser du `current_duration`, `current_amplifier` och `current_flags`. Dessa tre skrivskyddade fält beskriver den aktiva effekten av samma sort, utan dolda lager. Alla tre saknas när målet inte har någon. En varaktighet på -1 är oändlig. Alla doser från en doppad pil ser samma starteffekter.

Sätt `duration` efter vanillas skalning, i positiva tickar eller `-1` för oändligt. För `instant`-effekter kan bara `amplifier` ändras. Ett veto hoppar bara över den här dosen. Det lämnar flaskan, molnet och andra mål till vanilla. För att stoppa hela drycken avbryter du `"item_consumed"` först. Vanlig sammanslagning av effekter och immunitet gäller fortfarande. För pilar lämnar ett avbrott träffskada och knuff oförändrade. Kommandon och spektralpilar utlöser inte den här händelsen.

### Värld {#world}

| Händelse | Kan avbrytas | Fält |
| --- | --- | --- |
| `"chunk_load"` | nej | `world`, `chunk`, `generated`, `x`?, `z`? |
| `"chunk_unload"` | nej | `world`, `chunk`, `x`?, `z`? |
| `"terrain_result"` | nej | `request`, `world`, `chunks` |
| `"structure_placed"` | nej | `world`, `structure`, `pos`, `min`, `max`, `piece_count` |
| `"brew_start"` | nej | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `ticks`* |
| `"brew"` | ja | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `results`*, `ticks`, `fuel` |
| `"item_move"` | ja | `world`, `from`, `to`, `item`*, `pushes` |
| `"hopper_transfer"` | nej | `world`, `pos`, `from`, `to`, `pushes`, `blocked`* |
| `"hopper_search"` | nej | `world`, `pos`, `pushes`, `search`, `found`* |
| `"hopper_pickup"` | ja | `world`, `pos`, `minecart`?, `entity`, `item` |
| `"furnace_burn"` | ja | `world`, `pos`, `item`, `burn_time`*, `consume`* |
| `"furnace_start"` | nej | `world`, `pos`, `item`, `recipe`, `ticks`* |
| `"furnace_smelt"` | ja | `world`, `pos`, `item`, `result`*, `recipe` |
| `"furnace_extract"` | nej | `player`, `world`, `pos`, `recipe`, `item`, `amount`, `xp`* |
| `"brew_fuel"` | ja | `world`, `pos`, `item`, `power`*, `consume`* |
| `"brew_mix"` | nej | `world`, `pos`, `mix`, `ingredient`, `item`?, `takes`* |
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
| `"redstone_change"` | nej | `world`, `pos`, `old_power`, `new_power`* |
| `"redstone_switch"` | nej | `world`, `pos`, `old_power`, `new_power`* |
| `"piston_move"` | ja | `world`, `pos`, `extending`, `blocks`, `destroyed`, `affected` |
| `"weather_change"` | ja | `world`, `raining`*, `thundering`*, `was_raining`?, `was_thundering`?, `cause`? |
| `"chunk_view"` | nej | `player`, `world`, `sent`, `chunks` |
| `"game_event"` | ja | `world`, `pos`, `at`, `event`, `radius`*, `actor`? |
| `"rule_change"` | ja | `world`, `rule`, `was`, `value`*, `reason`, `actor`? |
| `"time_skip"` | ja | `world`, `clock`, `reason`, `time`, `amount`* |
| `"raid_change"` | ja | `world`, `what`, `raid`, `reason`, `actor`?, `raiders`?, `leader`?, `winners`? |
| `"border_change"` | ja | `world`, `what`, `was`, `size`*, `ticks`*, `from`, `to`* |
| `"structure_locate"` | ja | `world`, `from`, `structures`*, `radius`*, `found`*? |
| `"difficulty_change"` | nej | `world`, `difficulty`, `reason`, `actor`? |
| `"world_load"` | nej | `world`, `name`, `plugin` |
| `"world_unload"` | nej | `world`, `name`, `plugin` |
| `"terrain_wanted"` | nej | `plugin` |
| `"chunk_entities"` | nej | `world`, `x`, `z`, `loaded`, `entities` |
| `"fluid_change"` | ja | `world`, `pos`, `was`, `state`*, `cause`, `source`, `actor`? |
| `"map_ready"` | nej | `map` |
| `"map_wanted"` | nej | `player`, `map`, `whole`, `due` |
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
| `"block_hears"` | nej | `world`, `pos`, `event`, `hears`*, `actor`? |
| `"lock_check"` | nej | `world`, `pos`, `player`, `item`*?, `result`*, `message`*?, `sound`* |
| `"egg_form"` | ja | `world`, `pos`, `was`, `state`* |
| `"block_break_block"` | nej | `world`, `pos`, `state`, `from`, `items`* |
| `"block_act"` | ja | `world`, `pos`, `what`, `effect`*?, `from`?, `charge`*? |
| `"block_can_build"` | nej | `player`, `pos`, `state`, `hand`, `allowed`* |
| `"block_crack"` | nej | `world`, `pos`, `stage`, `player`?, `entity`? |
| `"spawn_change"` | nej | `world`, `was_world`, `was`, `was_yaw`, `was_pitch` |
| `"block_shear"` | ja | `player`, `pos`, `item`, `hand`, `items`* |
| `"dispenser_shear"` | ja | `entity`, `world`, `pos`, `item`, `items`* |
| `"block_uncover"` | ja | `player`, `pos`, `state`, `item`*, `item_data`*? |
| `"beacon_change"` | ja | `player`, `pos`, `primary`*, `secondary`*, `consume`* |
| `"world_state_change"` | nej | `world`, `what`, `cause`, `before`, `after` |
| `"game_rule_change"` | nej | `rule`, `cause`, `before`, `after`, `world`? |

Bara den plugininstans som anropade [`terrain_request_batch`](worlds-and-blocks.md#looking-at-a-place-before-a-teleport) får `"terrain_result"` i ett senare globalt anrop. Använd `TerrainResult.read(e)` från `calcite.terrain`. Jämför `request` med numret du sparade. Handtaget `world` kan redan vara ogiltigt. Varje `TerrainReport` i `chunks` innehåller `x`, `z`, serverns `tick` vid kontrollen och en `status`. Raderna följer ordningen i begäran, även när en chunk förekommer flera gånger. `tick` är samma tid som `ctx.server_tick()`.

`ready` (`TerrainStatus.Ready`) betyder att terrängen var tillgänglig under den ticken. `expired` (`TerrainStatus.Expired`) betyder att väntetiden tog slut. `closed` (`TerrainStatus.Closed`) betyder att världen stängdes. Även om alla rader visar `ready` kan chunkarna ha varit klara vid olika tidpunkter. Kontrollera igen före användning. Rapporten håller ingen chunk inläst och garanterar varken att din region äger chunken eller att entiteterna är klara. Senare versioner kan lägga till fler statusar. De kommer som `TerrainStatus.Other`.

`"structure_placed"` utlöses en gång i regionen för `pos` när `/place structure` är klart med alla chunkar. Läs `calcite.structure_starts.StructurePlacement` med `StructurePlacement.read(e)`. Lådan från `min` till `max`, inklusive gränserna, omsluter de färdiga delarna. Den kan innehålla mellanrum och utelämna ändringar utanför delarna. Fel, ofullständiga placeringar, andra kommandon och naturlig generering utlöser ingen händelse. Kommandot sparar ingen strukturstart.

`"brew_start"` utlöses en gång när ett bryggställ använder en bränsleladdning för en ny omgång. Det initiala `ticks` återspeglar bränslehastigheten. Sätt det till ett heltal från 1 till 32767 för att uppdatera bryggningen och förloppsindikatorn tillsammans. En sparad bryggning fortsätter utan en ny start. Bryggstället kontrollerar de faktiska recepten igen före `"brew"`.

`"brew"` körs en gång i bryggställets region när en omgång är klar. Slå upp samma plats i `bottles`, `recipes` och `results`. Sätt hela `results`-compoundet i ett anrop. Tomma platser och flaskor utan resultat kan inte få utdata. En avvisad ändring lämnar de senast giltiga resultaten orörda.

Att avbryta bevarar alla flaskor och ingrediensen och ger ingen restprodukt. Den ursprungliga bryggningen använde redan sitt bränsle. Ytterligare starter och påfyllningar väntar på en ändrad flaska eller ingrediens, en omladdning av recept, att bryggstället laddas om eller att den sista lyssnaren lämnar. Att bara byta bränsle startar inte om omgången.

För en aktiverad native- eller Wasm-plugin med namnet `kettle` lägger du den här filen i `plugins/kettle/data/kettle/recipe/infusion.json` innan du startar servern. Receptet tar valfri `minecraft:potion` och en ametistskärva. En matchande flaska i plats 0 ger `recipes["0"]` id:t `kettle:infusion`.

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

Kör `/reload` efter att du redigerat filen. Vid en lyckad omladdning behåller en pågående bryggning sin timer och kontrollerar det aktuella receptet vid slutförandet. Ett pausat bryggställ kan starta en ny omgång om dess indata fortfarande matchar och det har bränsle. Omladdning skriver inte om färdiga flaskor.

`"block_form"` körs på tickbudgeten i blockets region när ett block ska bildas av sig självt: kullersten, obsidian, basalt och sten av lava, skör is, is och snölager av kyla, och betong av betongpulver. Sätt `result` till id:t för ett annat blocktillstånd för att ändra vad som bildas, till exempel en malm i en kullerstensgenerator. Alla tillstånd godtas utom en vätskas och, när betongpulver härdar, ett betongpulvers. De misslyckas med `bad_argument`. Avbrott lämnar blocket som det är, utan fräsande, och servern kan fråga igen nästa gång blocket uppdateras. Ett skyddat områdes nekande kommer först och utlöser ingenting. Block som en spelare, en mob, ett kommando eller ett plugin placerar utlöser den inte, alltså inte heller Frostvandrare, snögolemer eller pulver som placeras direkt i vatten. Detsamma gäller block som servern gör klara när den laddar en chunk. För pulver som en kolv har knuffat frågar servern innan det sätts ned, så `block_get` hittar fortfarande den rörliga kolven där.

`"block_physics"` körs på tickbudgeten i det reagerande blockets region, före dess hanterare för grannändring. `source` är positionen som startade notifieringen, även när den vidarebefordrades. Avbrott hoppar över den reaktionen, inte källans ändring eller separata formuppdateringar.

`"block_ignite"`, `"block_burn"`, `"block_spread"`, `"block_formed"`, `"block_fade"`, `"block_grow"` och `"fluid_flow"` körs på tickbudgeten i blockets region, innan det ändras av sig självt. Avbryter du dem blir blocket som det är och släpper ingenting. Ändrar du `state` blir det till det. `cause` följer numren i [`world_guards_set`](api/world.md#world_guards_set). Eld som sprider sig utlöser `"block_ignite"` och sedan `"block_spread"`. En ändring från ett plugin eller ett kommando utlöser ingen av dem, och det gör inte heller det som följer av en ändring bredvid. Medan ett plugin lyssnar på någon av dem körs slumpmässiga tick på en tråd.

`"structure_grow"`, `"portal_create"` och `"sponge_absorb"` körs på tickbudgeten i blockets region, innan något block i `states` ändras. En hanterare kan ta bort block, ändra deras tillstånd eller lägga till fler, och det som är kvar är det som ändras. `"block_dispense"`, `"cauldron_change"`, `"tnt_prime"` och `"sign_change"` körs också där, innan blocket eller föremålet ändras. Medan ett plugin lyssnar på någon av de tre första körs slumpmässiga ticks på en tråd.

Avbryts `"tnt_prime"` blir blocket kvar, så TNT på skyddad mark klarar en eld eller en explosion bredvid. Elden försöker igen, och händelsen utlöses varje gång. TNT som en spelare bryter är borta ändå. Då hindrar avbrottet bara att den tänds.

`"redstone_change"` körs på tickbudgeten i stoftets region, innan någon av trådutvärderarna skriver en strömändring. Ändringar av `new_power` begränsas till intervallet 0 till 15 och påverkar stoft längre fram. Allt annat som redstone slår av och på utlöser `"redstone_switch"` i blockets region innan det ändras. Ett block som bara är av eller på förblir som det är om inte `new_power` fortfarande är det som det skulle bli, och tryckplattor, måltavlor, dagsljussensorer och sculksensorer tar det som sätts. En fällkista ger ändå hur många som har den öppen. Händelsen kommer inte för utskjutare, droppare, trattar, kolvar, crafterblock och skivspelare.

Ett plugin med `whole_world` når blocken och entiteterna i alla världar, och spelares NBT och inventarier, i båda. När en entitet utlöser en av dem på något annat sätt än med en tryckplatta eller snubbeltråd, till exempel en pil i en träknapp eller ett får som äter gräs, kan spelare vara de enda entiteter det kan läsa. Då ger `entities_in_box` `wrong_phase` och läsning med ett handtag `stale_handle`, och spelares NBT har inte med det de rider på eller deras enderpärlor.

`"weather_change"` körs i den globala instansen på serverns tickbudget innan regn eller åska ändras, vare sig det kommer från vädercykeln, ett kommando, en plugins världsinställningar eller sömn. Att avbryta behåller de föregående flaggorna; den naturliga cykeln flyttar ändå fram sina timers och förbrukar samma slumpdragningar. Att redigera `raining` eller `thundering` ändrar flaggorna som tillämpas. Ändringar som bara gäller timers utlöser inte händelsen.

`"rule_change"` och `"time_skip"` körs i den globala instansen på serverns tickbudget, innan regeln eller klockan ändras. Det som ett plugin ändrar självt utlöses när ticken är slut. `"game_event"` och `"fluid_change"` körs på tickbudgeten i blockets region. `"game_event"` utlöses för nästan varje steg och varje block som ändras, så titta på `event` först. `"chunk_view"` utlöses i slutet av en tick för varje spelare vars chunkar ändrades i den. `"chunk_entities"` utlöses när en chunks sparade entiteter är i världen, och igen innan de sparas och lämnar den.

`"raid_change"`, `"border_change"`, `"structure_locate"` och `"difficulty_change"` körs i den globala instansen på serverns tickbudget. En räd kan bara stoppas vid sin `trigger`, och en gräns vid `size` och `center`. Det en plugin själv ändrar av en gräns eller svårighetsgraden utlöses när anropet är över, så gränsen den läser direkt efteråt är fortfarande den som den satte. `"structure_locate"` är för kommandon, delfiner och enderögon, inte för det en plugin själv letar efter. Sökningen håller upp servern, och `found` svarar utan en.

`"loot_generate"`, `"crafter_craft"`, `"block_cook"`, `"block_destroy"` och `"block_ring"` körs på tickbudgeten i blockets region, innan något av det händer. `"block_destroy"` är för block som går sönder av sig själva eller av ett kommando; en spelare som bryter ett utlöser `"block_break"`. `"map_ready"` och `"map_wanted"` körs i den globala instansen i slutet av en tick. `"map_wanted"` utlöses bara för kartor som ett plugin har sagt att det ritar, med `map_change`.

`"beacon_effect"`, `"beacon_change"`, `"anvil_damage"`, `"target_hit"`, `"vault_change"`, `"block_loot"`, `"block_hears"`, `"lock_check"`, `"egg_form"`, `"block_break_block"`, `"dispenser_shear"`, `"block_uncover"` och `"block_shear"` körs på tickbudgeten i blockets region, innan något av det händer. `"block_hears"` kan komma många gånger per tick nära en sensor, så gör lite i den. Den börjar med om blocket skulle höra händelsen, och `hears` ändrar det åt båda hållen, men en vägg av ull stänger den ändå ute. `"beacon_effect"` utlöses för varje spelare inom räckhåll och varje effekt. `"lock_check"` utlöses inte för det en plugin öppnar.

`"block_act"` och `"block_crack"` körs på tickbudgeten i blockets region. `"block_can_build"` utlöses varje gång någon försöker placera ett block, före `"block_place"`, och med `allowed` kan en hanterare låta det stå där servern säger att det inte får plats, eller tvärtom. `"block_crack"` kommer flera gånger medan ett block huggs, så gör lite i den. `"spawn_change"` körs i den globala instansen när punkten har flyttats.

`"world_load"` och `"world_unload"` körs i den globala instansen på serverns tickbudget, när anropet som öppnade eller stängde världen är över, även för pluginen som gjorde det. De utlöses för världar som plugins öppnar och stänger medan servern kör, inte för serverns egna när den startar och stannar. För en värld som stängs igen innan `"world_load"` hann utlösas utlöses ingen av dem. I `"world_unload"` är världen borta, så gå efter `name`: `world_name` svarar fortfarande för `world`, men inget annat gör det.

`/weather` ändrar det delade vädret och rapporterar Övervärlden. Att avbryta det får kommandot att misslyckas utan meddelande om framgång, och `execute store success` lagrar `0`. Om en hanterare ändrar ett tidsbestämt uppehåll till regn eller åska använder det nya vädret den begärda varaktigheten.

API 1.23 lägger till `"world_state_change"` och `"game_rule_change"`, som berättar för en plugin vad som har ändrats i stället för att fråga den först. `"world_state_change"` utlöses när en världs tid flyttas, dess klocka startar eller stannar, eller dess väder, svårighetsgrad, PvP eller mobbar som dyker upp ändras, oavsett anledning. `what` är en `WORLD_STATE_FIELD_`-konstant och säger hur `before` och `after` ska läsas. `cause` är en `STATE_CAUSE_`-konstant: ett kommando, sömn, vädercykeln, en plugin, en operatörs menyer, hanteringsservern eller ett speltest. Ett kommando som når flera världar ger en händelse för var och en av dem.

Båda körs i den globala instansen vid nästa pluginbarriär, i den ordning saker ändrades. En plugin som har gjort slut på sin tickbudget får dem i en senare tick. Ändringar av samma sak däremellan kommer som en händelse, eller ingen om det slutar som det var. Att tiden går, att en regel sätts till värdet den redan har och att en värld läses in eller ut utlöser dem inte. `/gamerule pvp false` utlöser `"game_rule_change"` för regeln och `"world_state_change"` för varje värld utan en egen PvP-inställning. En hanterare kan sätta tillbaka ett värde, vilket kommer som en ny händelse en tick senare. En värld som en plugin har skapat har sina egna `pvp` och `spawn_mobs`, som sätts med `/gamerule` där. Från API 1.193 har händelsen då den världen som `world`. Fältet utelämnas när regeln är serverns. En plugin som inte läser `world` tar en sådan ändring för en av serverns, trots att de andra världarna behåller sitt värde: `world_game_rule` berättar vad varje värld har.

Händelsen `"piston_move"` körs i kolvens region före en utskjutning eller indragning. `blocks` listar de ursprungliga positionerna för blocken som kolven skulle skjuta eller dra, inte block som den skulle bryta. API 1.5 lägger till `destroyed`, blocken som rörelsen skulle bryta, och `affected`, varje position som rörelsen skulle ändra: kolven, dess huvud, var varje flyttat block börjar och slutar, och varje brutet block, listade en gång. När en klibbig kolv dras in medan ett block två steg framför den fortfarande skjuts ut åt samma håll, av den eller av en annan kolv, har `affected` också den positionen, där blocket stannar. Om det som kolven skulle dra ändras mellan händelsen och rörelsen, så att rörelsen skulle ändra en position som `affected` inte listar, går bara huvudet in igen. Block som rörelsens blockuppdateringar ändrar efteråt, som en fackla den lämnar utan stöd, listas inte. En skyddsplugin kontrollerar `affected`, så att en kolv utanför ett skyddat område inte kan skjuta in ett block i det. Att avbryta stoppar rörelsen.

### Server {#server}

| Händelse | Kan avbrytas | Fält |
| --- | --- | --- |
| `"player_initial_spawn"` | ja | `player`, `uuid`, `name`, `first_join`, `world`*, `at`*, `reason`* |
| `"player_admission"` | ja | `player`, `uuid`, `name`, `first_join`, `world`, `at`, `reason`* |
| `"tick_start"` | nej | `tick` |
| `"tick_end"` | nej | `tick`, `took`, `left` |
| `"experience_orb_rules"` | nej | `merge_distance`*, `combine_values`*, `pickup_limit`*, `pickup_delay`* |
| `"player_break_result"` | nej | `request`, `origin`, `op`, `pos`, `reason`, `check_failed`? |
| `"datapack_reload"` | nej | |
| `"server_started"` | nej | `game_port`? |
| `"server_stopping"` | nej | |
| `"restart_handoff"` | nej | |
| `"autosave"` | nej | `world`? |
| `"whitelist_toggled"` | nej | `on` |
| `"whitelist_change"` | ja | `name`, `uuid`, `add` |
| `"query"` | nej | `address`, `full`, `motd`*, `game_version`*, `map`*, `online`*, `max_players`*, `port`*, `host`*, `server_version`*, `players`*, `plugins`* |
| `"log_lines"` | nej | `lines` |
| `"plugin_enabled"` | nej | `plugin` |
| `"plugin_broadcast"` | ja | `plugin`, `message`*, `permission`, `players`, `excluded_recipients`*?, `console`* |
| `"plugin_disabled"` | nej | `plugin`, `reason` |
| `"service_change"` | nej | `plugin`, `name`, `version`, `reason` |

Båda händelserna körs i den globala instansen innan spelaren visas som ansluten. Använd `player` enbart för att kontrollera behörigheter. Välj en säker plats med `world` och `at` i `"player_initial_spawn"` innan servern läser in omgivningen. Servern kontrollerar tillträdesreglerna för det nya målet, men inte underlaget. Vid `"player_admission"` är målet låst. Kontrollera `server_players` igen för att se om det finns plats. Avbryt endera händelsen för att koppla från spelaren med `reason`.

Dessa körs i den globala instansen. `"tick_end"` körs också i varje region: en hanterare med `GlobalCtx` får ett anrop per tick, en med `RegionCtx` ett per aktiv region och en med `u64` alla.

Efter världsfasen och före barriären körs `"tick_end"` en gång per aktiv region i dimensionsordning och sedan efter region-id, följt av ett globalt anrop. Tickande biljetter kan hålla en region aktiv utan spelare. Utan regioner körs bara det globala anropet. En frusen tick kan upprepa samma speltid. Ingen sluthändelse körs under förberedelsen av nivån eller en paus när servern är tom. Alla anrop delar tickens återstående budget. En hanterare kan inte ändra `tick`, avbryta den här händelsen eller utlösa den rekursivt. `took` och `left` läses en gång, före det första av tickens anrop.

Sedan API 1.121 ger `ctx.server_ticking_worlds()` `true` medan servern är mitt i en världs tick, även i tjänster som anropas då. Det kan vara en annan värld än den ditt anrop gäller. Frysta tick och världar utan spelare räknas också. Både `tick_start` och `tick_end` får `false`, och det får allt medan en tom server är pausad. Till och med samma händelse kan ge olika svar, så fråga i varje anrop. För en mob körs `entity_effect_tick` medan världen tickar. För en spelare körs den senare, när servern hanterar anslutningarna. Det som når en annan region körs också senare och får `false`. Frågan kräver inget tillstånd och ändrar inte åtkomsten till regioner.

`"experience_orb_rules"` utlöses en gång per tick i den globala instansen, före `"tick_start"`, och gäller alla världar. De fyra ändringsbara fälten börjar varje tick med värdena från Vanilla. Ett värde utanför intervallet ger `bad_argument` och ändrar ingenting. `merge_distance` är hur många block utanför varje sida av sin begränsningslåda ett klot letar efter andra att slås ihop med (0 till 8, standard 0,5). Det letar var 20:e tick, även genom väggar. Med `combine_values` slås klot med alla värden ihop till ett klot med summan, upp till 32 767 erfarenhetspoäng. Lagning och `"player_experience_gain"` ser då summan som ett klot. Är summan högre gäller fortfarande reglerna från Vanilla. `pickup_limit` är hur många av kloten en spelare rör vid som plockas upp på en gång (1 till 1 024, standard 1). Varje klot i en stapel räknas för sig och går genom Lagning för sig. `pickup_delay` är väntetiden i tick till nästa upplockning (0 till 20, standard 2). Med 0 kan spelaren ta från flera staplar upp till gränsen. Med längre väntetid tas bara från den första stapeln.

`"server_started"` utlöses en gång efter att starten är klar. `"server_stopping"` utlöses innan pluginer laddas ur och före den sista sparningen vid stopp eller avstängning för överföring. En hot restart utlöser `"restart_handoff"` i stället, när servern inte längre kör ticks och innan den sparar, så det en hanterare ändrar i världar och inventarier sparas och följer med. Misslyckas omstarten sedan kör servern vidare, och en plugin med `whole_world` får sin `@on_reload`-funktion anropad med sin egen version. Hanterare för de här två körs från den sist laddade pluginen till den första. `"player_quit"` utlöses inte för spelare som är anslutna när servern stoppas, med eller utan överföring, så spara det du har om dem även i `"server_stopping"` eller `on_unload`. I `"server_stopping"` kan en plugin läsa block, de sista raderna från sina redigeringar och de sista ändringarna den bevakar, men en redigering som den köar där börjar aldrig. Alla tre händelserna använder den globala instansen, och varje hanterare har samma 5 sekunder som `on_load`. `game_port` är porten som Java-klienter ansluter till, och finns bara när servern använder sin lokala identitetsleverantör och känner till porten.

`"chunk_load"` utlöses när en chunk som ägs av en region först blir färdig. `generated` är true för ny terräng och false för en chunk som lästs från disk. `"chunk_unload"` utlöses innan servern släpper en tidigare färdig chunk under spelet, inte när den bara förlorar status som färdig eller när servern stängs av. Båda hanterarna får `world` och `chunk`, kan granska chunken under återanropet och körs på dess regions tickbudget. Chunkar som inte gjorts anspråk på (`GLOBAL`) utlöser ingen av händelserna. Utan lyssnare är chunkhanteringen oförändrad; inspelningar spelar upp återanropen i ordning. Uppslag av spelare fungerar i båda, men de flesta andra anrop på en spelare misslyckas med `out_of_region`, även när spelaren står i chunkens region.

Chunkar som lästs in före den första ägarlayouten, även sparade tvångsinläsningar, utlöser inte `chunk_load`. Händelsens `chunk`-handtag är giltigt bara under dess återanrop; handtag som returneras av `chunk_at` förblir giltiga mellan anrop. Under `chunk_unload` kan den avgående chunken granskas, men skrivningar till den returnerar `not_found`.

`"autosave"` utlöses före en schemalagd sparning och när servern pausar för att den är tom. Den utlöses inte för en manuell sparning eller avstängning. En plugin med `follows = "paper"` får den också vid `/save-all`, och med `world` för en enda värld som en annan sådan plugin sparar. Sparade poster som skrivits med behörigheten `persistence` ingår i den sparningen. `"datapack_reload"` utlöses efter en lyckad `/reload` eller ändring av paketval. Båda är globala notifieringar. De kan slå upp världar och spelare, delar den aktuella tickbudgeten och kan inte avbrytas.

`"whitelist_toggled"` och `"whitelist_change"` utlöses bara när något ändras: inte för en spelare som redan står på vitlistan, och inte när den slås på två gånger.

`"log_lines"` talar om för en plugin med behörigheten `server_log` vad som står i serverns logg. Det behöver till exempel en plugin som visar konsolen i en chatt utanför spelet. `lines` har allt som skrevs under ett varv i serverns loop, så den kommer lite efter det raderna handlar om. `plugin` säger vems en rad är, och en plugin får också sina egna rader. Rader som uppstår på grund av den här händelsen meddelas inte i sin tur, varken till pluginen som skrev dem eller till någon annan. Loggen kan innehålla privata saker, som spelares adresser och lösenord i kommandon, så be bara om behörigheten om du behöver den.

En plugin hör `"plugin_enabled"` för andra pluginer som laddats klart efter den. Den globala hanteraren får pluginens id i `plugin`. Den får inga tidigare notifieringar. Deklarera obligatoriska beroenden i manifestet. För ett beroende som exporterar en tjänst, använd [`service_lookup`](services.md) med `messaging` under laddningen för att kontrollera versionen du behöver.

En bekräftad omladdning skickar `"plugin_disabled"` med `reason` satt till `reload`, sedan `"plugin_enabled"`. En nekad laddning eller ersättning ger ingen notifiering om aktivering eller omladdning. När ett fel inaktiverar en plugin hör observatörer `budget` för en gräns för tid eller bränsle och `faults` för en panik eller misslyckad status. Värden levererar dessa utanför det misslyckade anropet, vid nästa tick eller före en omladdning eller avstängning. Ett lyssnarfel väntar tills den aktuella notifieringen är klar. Den slutliga avstängningen körs i omvänd ordning och rapporterar `unload` bara till lyssnare som fortfarande körs. En reversibel överlämning skickar inga urladdningsnotifieringar.

Med `events` och `messaging` får ett plugin `"service_change"` en gång per tjänst i exportordning efter motsvarande pluginavisering. Bara ändringar från andra plugin efter prenumerationens start tas med. `export` lägger till en registrering. Alla andra orsaker tar bort en. Vid en lyckad omladdning rapporteras de gamla exporterna med `reload` före de nya med `export`, även om handtaget finns kvar. Ett misslyckat byte ger ingen avisering. Om tiden tar slut för en lyssnare försöker servern igen med bara de överhoppade prioriteterna under nästa tick, före nyare ändringar. När servern stängs av är tjänsten redan otillgänglig när `unload` når lyssnaren.

Utlöses i dag: `"advancement_criterion"`, `"advancement_done"`, `"anvil_damage"`, `"anvil_prepare"`, `"armor_stand_death"`, `"arrow_pickup"`, `"autosave"`, `"beacon_change"`, `"beacon_effect"`, `"block_act"`, `"block_break"`, `"block_break_block"`, `"block_break_check"`, `"block_break_committed"`, `"block_burn"`, `"block_can_build"`, `"block_command"`, `"block_cook"`, `"block_crack"`, `"block_destroy"`, `"block_dispense"`, `"block_fade"`, `"block_fall"`, `"block_form"`, `"block_formed"`, `"block_grow"`, `"block_harvest"`, `"block_hears"`, `"block_ignite"`, `"block_loot"`, `"block_physics"`, `"block_place"`, `"block_placed"`, `"block_ring"`, `"block_shear"`, `"block_spread"`, `"block_uncover"`, `"book_edit"`, `"border_change"`, `"brew"`, `"brew_fuel"`, `"brew_mix"`, `"brew_start"`, `"bucket_entity"`, `"bucket_use"`, `"bundle_select"`, `"cauldron_change"`, `"chunk_entities"`, `"chunk_load"`, `"chunk_unload"`, `"chunk_view"`, `"client_channels"`, `"client_options"`, `"client_payload"`, `"cloud_apply"`, `"code_of_conduct"`, `"command_preprocess"`, `"commands_sent"`, `"compost"`, `"configuration_click"`, `"configuration_start"`, `"connection_configured"`, `"container_close"`, `"container_closing"`, `"container_open"`, `"cookie_answer"`, `"craft_item"`, `"crafter_craft"`, `"creative_slot"`, `"creeper_charge"`, `"custom_click"`, `"datapack_reload"`, `"deep_sleep"`, `"difficulty_change"`, `"dispenser_shear"`, `"dragon_cloud"`, `"effect_apply"`, `"egg_form"`, `"egg_throw"`, `"elytra_boost"`, `"enchant_item"`, `"enchant_offers"`, `"enchanting_apply"`, `"enchanting_prepare"`, `"entity_act"`, `"entity_add"`, `"entity_air"`, `"entity_birth"`, `"entity_breed"`, `"entity_change_block"`, `"entity_combust"`, `"entity_coming"`, `"entity_construct"`, `"entity_convert"`, `"entity_damage"`, `"entity_death"`, `"entity_effect_tick"`, `"entity_go"`, `"entity_heal"`, `"entity_interact"`, `"entity_knockback"`, `"entity_land"`, `"entity_leash"`, `"entity_left"`, `"entity_mount"`, `"entity_moved"`, `"entity_remove"`, `"entity_shear"`, `"entity_shoot"`, `"entity_spawn"`, `"entity_tame"`, `"entity_tamed"`, `"entity_target"`, `"entity_track"`, `"equipment_change"`, `"equipment_swap"`, `"experience_orb_rules"`, `"explosion"`, `"explosion_blocks"`, `"falling_block_land"`, `"fishing_hook_progress"`, `"fishing_hook_state"`, `"flower_pot"`, `"fluid_change"`, `"fluid_flow"`, `"furnace_burn"`, `"furnace_extract"`, `"furnace_smelt"`, `"furnace_start"`, `"game_event"`, `"game_rule_change"`, `"grindstone_prepare"`, `"hanging_break"`, `"hopper_pickup"`, `"hopper_search"`, `"hopper_transfer"`, `"hot_restart_adopt"`, `"inventory_click"`, `"inventory_close"`, `"inventory_slot_change"`, `"item_break"`, `"item_consumed"`, `"item_cooldown"`, `"item_damage"`, `"item_despawn"`, `"item_drop"`, `"item_mend"`, `"item_merge"`, `"item_move"`, `"item_pick"`, `"item_pickup"`, `"item_pickup_committed"`, `"item_spill"`, `"jukebox_playlist_advance"`, `"lectern_insert"`, `"lectern_page"`, `"lectern_take"`, `"lock_check"`, `"log_lines"`, `"login_profile"`, `"loom_select"`, `"loot_generate"`, `"map_fill"`, `"map_ready"`, `"map_wanted"`, `"menu_drag"`, `"menu_result"`, `"merchant_offer"`, `"merchant_trade"`, `"mob_block_contact"`, `"mob_effect_end"`, `"mob_effect_give"`, `"mob_item_damage"`, `"mob_move"`, `"mob_pickup"`, `"mob_target"`, `"mob_totem"`, `"move_failed"`, `"object_damage"`, `"orb_pickup"`, `"phantom_spawn"`, `"piglin_barter"`, `"piston_committed"`, `"piston_move"`, `"player_action"`, `"player_admission"`, `"player_advancement_awarded"`, `"player_advancement_criterion"`, `"player_arriving"`, `"player_attack_block"`, `"player_attack_entity"`, `"player_bed"`, `"player_bed_enter"`, `"player_bed_leave"`, `"player_block_contact"`, `"player_book_edit"`, `"player_boxes_changed"`, `"player_break_check"`, `"player_break_result"`, `"player_change_server"`, `"player_change_world"`, `"player_chat"`, `"player_client_tick_end"`, `"player_crafted"`, `"player_custom_click"`, `"player_death"`, `"player_dig_abort"`, `"player_drop_result"`, `"player_effect_end"`, `"player_effect_expire"`, `"player_effect_give"`, `"player_effect_removed"`, `"player_entering"`, `"player_equipment_changed"`, `"player_exhaustion"`, `"player_experience_gain"`, `"player_fish"`, `"player_food"`, `"player_game_mode"`, `"player_game_mode_change"`, `"player_hide"`, `"player_hit_block"`, `"player_input"`, `"player_interact_block"`, `"player_interact_entity"`, `"player_item_wear"`, `"player_initial_spawn"`, `"player_join"`, `"player_join_place"`, `"player_jump"`, `"player_kick"`, `"player_level_change"`, `"player_loaded"`, `"player_login"`, `"player_lunge"`, `"player_mined"`, `"player_move"`, `"player_move_block"`, `"player_natural_spawning"`, `"player_op_change"`, `"player_profile_result"`, `"player_quit"`, `"player_release_item"`, `"player_respawn"`, `"player_respawned"`, `"player_riptide"`, `"player_shear"`, `"player_sign_change"`, `"player_sign_command"`, `"player_slot_change"`, `"player_spawn_set"`, `"player_spin_contact"`, `"player_station_take"`, `"player_statistic"`, `"player_step"`, `"player_swing"`, `"player_teleport"`, `"player_teleport_result"`, `"player_toggle"`, `"player_totem"`, `"player_trade"`, `"player_transfer"`, `"player_use_item"`, `"player_use_unknown"`, `"player_velocity"`, `"plugin_broadcast"`, `"plugin_disabled"`, `"plugin_enabled"`, `"portal_create"`, `"portal_exit"`, `"portal_touch"`, `"portal_use"`, `"potion_splash"`, `"pre_auth"`, `"projectile_enter_liquid"`, `"projectile_fired"`, `"projectile_hit"`, `"projectile_launch"`, `"projectile_prepare"`, `"query"`, `"raid_change"`, `"recipe_book_place"`, `"recipe_book_settings"`, `"recipe_discover"`, `"recipe_place"`, `"redstone_change"`, `"redstone_switch"`, `"resource_pack_status"`, `"restart_handoff"`, `"rule_change"`, `"server_started"`, `"server_stopping"`, `"service_change"`, `"sign_change"`, `"sign_open"`, `"sign_written"`, `"slime_pieces"`, `"slime_split"`, `"smithing_prepare"`, `"spawn_change"`, `"sponge_absorb"`, `"stand_swap"`, `"status_ping"`, `"stonecutter_select"`, `"structure_grow"`, `"structure_locate"`, `"structure_placed"`, `"sulfur_cube_swallow"`, `"sulfur_launch"`, `"swap_hands"`, `"tab_complete"`, `"target_hit"`, `"terrain_result"`, `"terrain_wanted"`, `"thrown_egg_hatch"`, `"tick_end"`, `"tick_start"`, `"time_skip"`, `"tnt_prime"`, `"trade_result"`, `"trade_select"`, `"unknown_command"`, `"vault_change"`, `"vehicle_damage"`, `"vehicle_meet"`, `"vehicle_move"`, `"vehicle_tick"`, `"virtual_interact"`, `"virtual_menu"`, `"weather_change"`, `"whitelist_change"`, `"whitelist_toggled"`, `"world_load"`, `"world_restore_result"`, `"world_state_change"`, `"world_unload"`, `"xp_bottle"`. Servern utlöser inte de andra händelserna ännu.
