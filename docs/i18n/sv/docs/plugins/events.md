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

En klient kan utlösa vissa händelser så ofta den vill: `"status_ping"`, `"pre_auth"`, `"player_login"` och `"configuration_start"` genom att ansluta, och `"player_move"`, `"player_move_block"`, `"player_client_tick_end"`, `"tab_complete"` och `"block_break"` i spelet. Deras hanterare, en spelares pluginkommandon och deras förslag, och de råa nätverkskrokarna som en klients paket når körs på pluginens budget för klienter, skild från dess tickbudget, så en klient som skickar så fort den kan inaktiverar aldrig en plugin vars hanterare är snabba.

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
| `"status_ping"` | nej | `connection`, `protocol`*, `motd`*, `online`*, `max_players`*, `version_name`* |
| `"pre_auth"` | ja | `connection`, `name`, `address`, `reason`* |
| `"configuration_start"` | nej | `connection`, `player` |
| `"player_login"` | ja | `connection`, `player`, `address`, `transferred`, `reason`* |
| `"resource_pack_status"` | nej | `connection`?, `player`?, `pack`, `action` |

I `"status_ping"` börjar `protocol` som versionen som klienten sade att den talar. Att ändra det ändrar numret i svaret, som avgör om klienten visar servern som kompatibel.

`"resource_pack_status"` rapporterar vad en klient säger att den gjorde med ett resurspaket: `pack` är paketets UUID och `action` statusen. Medan spelaren konfigureras har den `connection` och körs i nätomfånget. I spelet har den `player` och körs i spelarens region. En hanterare med `NetCtx` får bara det första fallet, och en med `RegionCtx` bara det andra. En med `u64` får båda och tittar på vilket fält som finns. Händelsen ändrar inte vad servern gör med ett obligatoriskt paket.

`"player_login"` utlöses när servern har kontrollerat spelarens bannlysning, vitlistan och om det finns plats. Där servern nekar inloggningen startar händelsen avbruten med serverns orsak, och att häva avbrottet släpper spelaren förbi kontrollen som nekade hen, fast serverns andra kontroller fortfarande gäller. Att avbryta en inloggning som servern släppte in nekar den med `reason`.

En tick utlöser högst 16 `"player_login"`-händelser, och en inloggning utöver det, eller en vars hanterare inte kördes, väntar på en senare tick som vid `"pre_auth"` nedan, en inloggning från en adress i taget.

En tick utlöser högst 16 `"status_ping"`- och 16 `"pre_auth"`-händelser, så en motpart som öppnar anslutning efter anslutning kan inte få hanterarna anropade för var och en. Tickar som servern kör tidigt, som när den kommer ikapp, startar en ny räkning först en halv ticks tid eller mer efter att den förra gjorde det, så en ticks tid utlöser högst dubbelt så många. En ping utöver det får serverns egen status, som utan plugin. En inloggning utöver det väntar på en senare tick, i den ordning anslutningarna kom, och tillfrågas då. En inloggning vars hanterare inte kördes, som när pluginens budget för klienter eller dess adress andel av den är förbrukad, väntar också, och varje hanterare tillfrågas igen, så en `"pre_auth"`-hanterare kan se en inloggning mer än en gång. En inloggning från en adress väntar åt gången: en IPv4-adress, eller en IPv6-adress första 48 bitar, och bakom Velocity adressen som proxyn vidarebefordrar. En annan inloggning från den adressen medan en väntar nekas som ett försök för tidigt, utan att hanterarna tillfrågas. En motpart med många adresser kan ändå fördröja inloggningar på det här sättet: var och en väntar en tick för varje 16 före den, och en inloggning får tidsgräns efter 30 sekunder. Ingen inloggning går vidare innan varje aktiverad plugins hanterare har körts. En inaktiverad plugins hanterare körs inte längre, så när krascher inaktiverar en plugin, till exempel en `"status_ping"`-hanterare som överskrider sin budget vid varje anrop, kontrollerar dess `"pre_auth"`-hanterare inte längre inloggningar. Pingar ensamma, hur många som helst, inaktiverar inte en plugin vars hanterare är snabb: se [Flöden](#floods).

### Spelare {#players}

| Händelse | Kan avbrytas | Fält |
| --- | --- | --- |
| `"player_join"` | nej | `player`, `message`*? |
| `"hot_restart_adopt"` | nej | `player`, `how` |
| `"player_quit"` | nej | `player`, `message`*?, `cause` |
| `"player_kick"` | ja | `player`, `reason`* |
| `"player_transfer"` | ja | `player`, `host`*, `port`* |
| `"player_change_server"` | ja | `player`, `server`* |
| `"player_move"` | ja | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"player_move_block"` | ja | `player`, `from`, `to`, `cause` |
| `"tab_complete"` | nej | `player`, `command`, `suggestions`* |
| `"player_teleport"` | ja | `player`, `from`, `to`*, `to_world`*, `cause`, `relatives` |
| `"player_change_world"` | nej | `player`, `from`, `to` |
| `"player_respawn"` | nej | `player`, `world`*, `at`*, `reason` |
| `"player_death"` | nej | `player`, `pos`, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `killer`?, `weapon`? |
| `"player_chat"` | ja | `player`, `message`, `filter_mask`*?, `excluded_recipients`*? |
| `"command_preprocess"` | ja | `player`?, `command`* |
| `"player_sign_command"` | ja | `player`, `world`, `pos`, `front`, `command`* |
| `"player_sign_change"` | ja | `player`, `world`, `pos`, `front`, `lines`* |
| `"player_book_edit"` | ja | `player`, `slot`, `pages`*, `title`*? |
| `"player_custom_click"` | nej | `player`, `action`, `payload`? |
| `"player_game_mode_change"` | ja | `player`, `old`, `new`, `cause` |
| `"player_bed_enter"` | ja | `player`, `world`, `pos` |
| `"player_bed_leave"` | nej | `player`, `world`, `pos` |
| `"player_interact_block"` | ja | `player`, `pos`, `face`, `hand`, `item`?, `use_block`*, `use_item`* |
| `"player_interact_entity"` | ja | `player`, `entity`, `hand`, `drop_leads`* |
| `"player_attack_block"` | ja | `player`, `world`, `pos`, `face`, `state`, `item`? |
| `"player_attack_entity"` | ja | `player`, `entity` |
| `"player_block_contact"` | ja | `player`, `world`, `pos`, `state` |
| `"player_spin_contact"` | ja | `player`, `entity` |
| `"player_boxes_changed"` | nej | `player`, `world`, `change` |
| `"player_experience_gain"` | ja | `player`, `amount`*, `reason` |
| `"player_level_change"` | nej | `player`, `old_level`, `new_level` |
| `"player_advancement_criterion"` | ja | `player`, `advancement`, `criterion` |
| `"player_advancement_awarded"` | nej | `player`, `advancement`, `criterion` |
| `"player_use_item"` | ja | `player`, `hand`, `item`, `sneaking`, `handled`*, `cooldown_ticks`*, `after_use`*? |
| `"player_client_tick_end"` | nej | `player` |
| `"player_swing"` | ja | `player`, `hand`, `item`?, `sneaking` |
| `"player_slot_change"` | ja | `player`, `old_slot`, `new_slot` |
| `"virtual_interact"` | nej | `player`, `object`, `action`, `hand`?, `hit`?, `secondary`? |

En spelare som en hot restart förde vidare får `"hot_restart_adopt"` i stället för `"player_join"`, aldrig båda. `how` anger om hen hölls kvar i spelet, skickades genom konfigurationen igen, eller skickades bort med en överföring och kom tillbaka. Ingen får veta att hen anslöt, så det finns inget meddelande.

Varje hanterare för `"player_join"`, `"player_kick"`, `"player_quit"`, `"player_transfer"`, `"player_change_server"` och `"hot_restart_adopt"` får sin egen hela tickbudget. Den debiteras bara den spelaren och hoppas inte över när spelarens andel är förbrukad. En hanterare som överskrider sin egen gräns kan ändå få pluginen att krascha.

`"player_kick"` utlöses före frånkopplingen en gång för varje inloggad spelare som `/kick` riktas mot. Händelsen utlöses också innan en plugin kopplar från en spelare med `player_kick`. Om du avbryter händelsen förblir spelaren inloggad och räknas inte med i resultatet av `/kick`. Om en plugin har lagt en begäran om frånkoppling i kö stryks den. Ett ändrat värde på `reason` visas både på frånkopplingsskärmen och i kommandosvaret. Avstängningar, protokollfel, frånkopplingar via administrationsgränssnittet och förlorade anslutningar utlöser inte händelsen.

`"player_quit"` utlöses när en spelare lämnar servern. Ändringar som en hanterare gör på den spelaren, till exempel i inventariet eller hälsan, kanske sparas och kanske inte, så räkna inte med dem. Spara det som måste finnas kvar i pluginens egna data.

Sedan 1.99 innehåller det skrivskyddade fältet `cause` ett värde av typen `QuitCause`. Läs det med `let cause: u32? = e.get("cause")`. När den andra änden stänger anslutningen eller orsaken är okänd är värdet `disconnected`. En utsparkning eller avstängning ger `kicked`, en passerad tidsgräns `timed_out`, ett paketfel `fault` och andra beslut från servern `server`. Bara när porten släpper vidare spelaren blir värdet `transferred`. Att begära en överföring, avbryta en utsparkning eller påbörja en ny konfiguration utlöser i sig inget avsked. `cause` är oförändrat även om du ändrar eller utelämnar `message`.

En spelare som varit inaktiv för länge ger `idle`, och en vars konto loggade in igen ger `replaced`. Ett plugins `connection_disconnect` räknas som en utsparkning. Efter `/transfer` eller `player_transfer` stänger klienten själv anslutningen, vilket ger `disconnected`. På en äldre server ger `e.get` `none`. Senare versioner kan få fler orsaker, så behandla en du inte känner till som `server`.

`"player_transfer"` utlöses innan `/transfer` eller en plugins `player_transfer`-anrop skickar en spelare till en annan server. Att avbryta den håller kvar spelaren här, och `/transfer` räknar inte hen. En hanterare kan ändra `host` och `port`; en tom värd, eller en port utanför 1 till 65535, behåller den föregående. En hot restarts egna överföringar utlöser den inte.

`"player_change_server"` utlöses innan en plugins `player_change_server`-anrop skickar en spelare till en annan server i [nätverket](../guide/network.md). Att avbryta den håller kvar spelaren här. En hanterare kan ändra `server`; ett ID som inte är en annan server i nätverket behåller det föregående. Den utlöses inte när nätverket skickar tillbaka en spelare till ingångsservern, till exempel efter en utkastning. Dess hanterare kan inte anropa `player_change_server`, `player_transfer` eller `player_kick`.

I `net` lägger `player_kick` begäran i kö. Händelsen utlöses när återanropet har avslutats och anslutningen är tillbaka på sin plats. En hanterare för utkastning kan avbryta den och anropa `player_transfer` för att skicka spelaren till en annan server. Båda hanterarna nekar `player_kick`. Bara hanteraren för överföring nekar `player_transfer`.

`"player_move"` utlöses för varje förflyttningspaket som ändrar var spelaren är eller åt vilket håll hen är vänd, när servern har tagit emot förflyttningen, och före `"player_move_block"`, som inte utlöses om den avbryts. `to_yaw` och `to_pitch` är som servern behåller dem, yaw från -180 till 180 och pitch från -90 till 90. Förflyttningar medan spelaren rider eller sover, eller medan servern väntar på svaret på en teleport, utlöser den inte.

Från och med API 1.96 ger `"player_teleport"` de ursprungliga `TeleportRelative`-flaggorna i `e.get<u32>("relatives")`. Till exempel betyder `TELEPORT_RELATIVE_X` att klienten lägger till en förskjutning till sin nuvarande X-koordinat. `player_move_by` sätter alla nio flaggor. En enderpärla sätter `yaw` och `pitch`. Netherportaler, portaler av typen `end_gateway` och körfrukt sätter även de fyra hastighetsflaggorna. På väg in i End sätts samma flaggor utom `yaw`. På väg ut ur End, vid `/tp` till en entitet och vid andra teleporteringar från pluginer sätts inga. En `/tp` till en annan värld sätter aldrig positionsflaggorna, och en med `facing` vänder spelaren efter förflyttningen. Läs och skriv alltid `to` med absoluta koordinater. Om `to_world` efter den sista hanteraren skiljer sig från den begärda världen tar servern bort de tre positionsflaggorna från paketet som skickas. Alla hanterare ser fortfarande de ursprungliga flaggorna.

`"tab_complete"` utlöses när en spelare ber om ett kommandos förslag. En hanterare kan lägga till, ta bort eller ändra ordning på `suggestions`. Ett förslag som fanns där behåller sitt verktygstips; ett nytt har inget. Servern skickar sedan de första 1000, vart och ett ersätter samma del av kommandot.

`"player_chat"` utlöses innan servern sänder vanlig spelarchatt, efter serverns textfilter, på klientens budget. Att avbryta kastar meddelandet för alla. En pluginmask når varje mottagare utom avsändaren, oavsett deras inställning för textfilter. Vanillas mask behåller sitt vanliga beteende där man väljer att delta om pluginen inte sätter en giltig mask. Den signerade texten ändras aldrig.

Den valfria `filter_mask` är ett compound med en `type` som är `pass_through`, `fully_filtered` eller `partially_filtered`. För en partiell mask är `mask` en long-array vars bitar markerar UTF-16-kodenheter, minst signifikanta biten först. Servern ignorerar en ogiltig mask.

För att dölja ett meddelande för vissa spelare sätter du `excluded_recipients` till en lista med spelarhandtag, till exempel alla som ignorerar avsändaren. Avsändaren kan också stå i den. En hanterare som sätter listan ersätter den föregående, så läs den först och lägg till i den. Handtag som är inaktuella, upprepade eller inte är en spelares gör ingenting.

`"command_preprocess"` körs före en spelares kommando, i hens region. Den körs också i den globala instansen för konsolkommandon, där `player` saknas. Hanteraren tar `u64` och får båda. Skapa kontexten för anropen från den token: `RegionCtx { token: token }` när `player` finns och `GlobalCtx { token: token }` när den saknas. Att avbryta hoppar över kommandot. Att ändra `command` för konsolen kräver behörigheten `console`. Skriv det utan det `/` som en spelare skriver. Ett `command` som ändrats till att börja med `/` körs bara om en plugins kommando har det namnet, till exempel `//set`. Annars hoppas det över.

`"player_sign_command"` körs i spelarens region före varje `run_command`-åtgärd på den sida av skylten som spelaren klickade på. `front` är sant för framsidan. Skylten måste tillåta operatörsfunktioner. Kommandot körs från skyltens mitt med spelledarens behörighet. Bara ett plugin med `console` får ändra `command`. Samma regler för snedstreck gäller som för `"command_preprocess"`. Om du avbryter stoppas raden och resten av åtgärderna för klicket. Detsamma händer om en hanterare misslyckas, gör slut på sin budget eller lämnar ett kommando som servern avvisar. En senare hanterare kan inte häva avbrottet, och att försöka ger `denied`. Effekterna av tidigare rader och eventuell färg eller vax som redan lagts på finns kvar. En skrivning till spelarens inventarium under anropet ger `conflict`.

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

`"player_death"` utlöses när en spelare dör, i regionen där hen dog. `source` är skadetypen. `attacker` är den anslutna spelaren som orsakade den dödliga skadan, och `killer` den som servern tillskriver dödandet, vilket kan vara någon annan: en spelare som knuffas ned i lava har en dödare men ingen anfallare. `weapon` är en ögonblicksbild av dödarens vapen i det ögonblicket. `direct` anger om den som orsakade skadan också utdelade den, så det är false för en pil. Alla fem kan saknas.

Den utlöses efter att föremål med Curse of Vanishing är borta och innan något släpps. `drops` är inventariets och utrustningens stackar som är på väg att falla, i platsordning, och `xp` är erfarenheten som är på väg att släppas; med `keepInventory` påslaget (eller för en åskådare) är `drops` tom och `xp` 0. Att ersätta `drops` ändrar vad som hamnar på marken: en tom lista släpper ingenting, vilket en gravplugin kan använda efter att ha lagrat föremålen. Föremål från separata loot-tabeller finns inte i `drops`. Dödsfallet kan inte avbrytas. Servern kan skicka sitt eget dödsmeddelande före eller efter den här händelsen, så räkna inte med ordningen.

### Block, föremål och inventarier {#blocks-items-and-inventories}

| Händelse | Kan avbrytas | Fält |
| --- | --- | --- |
| `"player_break_check"` | ja | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `input_flags`? |
| `"block_break"` | ja | `player`, `pos`, `state`, `drops`*, `xp`*, `input_flags`? |
| `"player_mined"` | nej | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `xp`, `instant_xp`*, `input_flags`? |
| `"block_place"` | ja | `player`, `pos`, `state`*, `against` |
| `"item_drop"` | ja | `player`, `item`* |
| `"player_drop_result"` | nej | `player`, `request`, `slot`, `removed`, `emitted`, `entity`?, `reason` |
| `"item_pickup"` | ja | `player`, `entity`, `item`, `remaining`, `show_pickup`* |
| `"block_break_check"` | ja | `player`, `record` |
| `"block_break_committed"` | nej | `player`, `record` |
| `"item_pickup_committed"` | nej | `player`, `record` |
| `"world_restore_result"` | nej | `request`, `world`, `record` |
| `"player_teleport_result"` | nej | `request`, `reason`, `world`?, `position`?, `yaw`?, `pitch`? |
| `"player_profile_result"` | nej | `request`, `cached`, `status`, `profile`? |
| `"item_consumed"` | ja | `player`, `item` |
| `"inventory_click"` | ja | `player`, `inventory`, `slot`, `button`, `action`, `carried`?, `reserved_view`?, `reserved_by`?, `loot_prepare`?, `loot_approve`*? |
| `"recipe_book_place"` | ja | `player`, `inventory`, `recipe`, `all` |
| `"virtual_menu"` | nej | `uuid`, `view`, `key`, `phase`, `size`, `player`?, `slot`?, `button`?, `action`?, `carried`?, `inventory`? |
| `"container_open"` | ja | `player`, `pos`?, `inventory`, `reserved_by`?, `loot_action`*?, `loot_result`? |
| `"container_close"` | nej | `player`, `inventory` |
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

`"sulfur_cube_swallow"` (1.133) En svavelkub har tagit emot ett block från en spelares hand. Avbryt för att låta båda staplarna ligga kvar. Att ändra det föreslagna föremålet kräver `world_write` och lämnar spelarens stapel orörd. `old` saknas när kuben är tom. `item` är ett block. Om det inte ändras går det som vanligt åt ett block, utom i kreativt läge. Ersättningen måste vara obunden, få plats i utrustningsfacket, höra till `#minecraft:sulfur_cube_swallowable` och ha en annan typ än `old`. Om kontrollen eller en hanterare som får avbryta misslyckas ligger båda staplarna kvar. Spelarens inventarium är reserverat under anropet. Upplockning från marken och automater hanteras separat.

`"sulfur_launch"` (1.133) En gejser från kraftfullt svavel har gett en entitet fart uppåt. Varje tillämpad impuls rapporteras, även för spelare. Filtret väljer entiteten som sköts upp. `pos` är blocket och `source` utloppet ovanför vattnet. `velocity` är hastigheten som lades till och `motion` den resulterande hastigheten, båda i block per tick. Enbart en ändring av fallsträckan ger ingen avisering. Anropet hoppas över om plugins inte har någon tid kvar i den ticken.

`"jukebox_playlist_advance"` (1.73) En jukebox ska byta skiva med behållaren ovanför. Ett avbrott lämnar båda staplarna på plats. Markören står kvar på den valda platsen. Om den gamla skivan skulle spelas igen gör den det. En tom jukebox kan försöka igen nästa tick. Inventariet är en skrivskyddad ögonblicksbild för den här hanteraren. Bytet stoppas också om en hanterare som kan avbryta det misslyckas. Observatörer kan inte avbryta. Det en hanterare ändrar i behållaren eller jukeboxen sker efter bytet. Avbryt därför först om du vill flytta skivorna själv, och ge `Edit.set_slot` ett `expect`. Kan du inte avgöra det bör du avbryta i stället för att misslyckas: en plugin som misslyckas gång på gång inaktiveras, och skivorna byts utan den. En tom jukebox frågar upp till 20 gånger i sekunden. För en dubbelkista gäller `inventory` och `slot` bara halvan ovanför jukeboxen. Skivor med för mycket data för en händelse (över 1 MiB) ligger kvar så länge en hanterare som kan avbryta lyssnar, och den anropas inte.

`"player_break_check"`, `"block_break"` och `"player_mined"` innehåller `input_flags` när klienten har rapporterat sin rörelsestyrning. Värdet är det senaste som den rapporterade, läst i den tick då blocket går sönder (inklusive sekundära brytningar): framåt 1, bakåt 2, vänster 4, höger 8, hoppa 16, smyga 32, springa 64. Odefinierade högre bitar nollställs.

`"item_damage"` utlöses precis innan ett av spelarens föremål förlorar hållbarhet. `"mob_item_damage"` gör samma sak för en varelse. `asked` är ursprungskostnaden och `amount` det som återstår efter förtrollningar. Händelsen utlöses inte i kreativt läge, för ett oförstörbart föremål eller när kostnaden sjunker till noll. Avbryt eller sätt `amount` till noll för att skona föremålet. Handlingen fortsätter. Med Multiskott har varje projektil en egen kostnad. En kastad treudd behåller minst en poäng även om en plugin höjer kostnaden.

Utmatare och den kopia av vapnet som projektilen bär med sig utlöser inte dessa händelser. Under ett liveanrop från en plugin utlöses varken de båda slitagehändelserna eller `item_mend`. Inte ens med `whole_world` kan en plugin läsa in en saknad chunk under dessa tre händelser.

`slot` följer numreringen i `inventory_get` (0–40) eller är -1 för föremålet på markören och allt annat utanför inventariet. `equipment` anger utrustningsplatsen. Under `item_damage` och `item_mend` ger `inventory_set` på spelarens inventarium för närvarande `STATUS_CONFLICT`. Använd fälten i händelsen. I det här exemplet sparas den sista poängen i en stapel där `heirloom:keep` har heltalsvärdet 1 i `minecraft:custom_data`.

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

`"item_pickup"` körs när en spelare kan plocka upp minst ett föremål. `item` är hela stacken som erbjuds. Att avbryta lämnar den på marken för ett nytt försök. Ändringar av inventariet tillämpas före överföringen, så även ett tillåtet försök kan flytta färre föremål eller inga. Om en hanterare ställer en borttagning av entiteten i kö bör den också avbryta upplockningen.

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

`"inventory_click"` körs på klientens budget. Att avbryta den skickar om menyn och markören utan att tillämpa klicket. Dess inventarium är en skrivskyddad ögonblicksbild i menyns platsordning, giltig bara i den hanteraren. `slot` är -999 för ett klick utanför fönstret, och `carried` är stacken på markören, som saknas när det inte finns någon.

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

En `"block_break"` kan inte avbrytas när framstegsbelöningarna som den utlöser kör något som servern inte kan ta tillbaka, som ett pluginkommando eller en ändring av en annan spelare: då är blocket borta och belöningen har körts, så `Event.cancel` returnerar `denied`. Inte heller en vars brytande uppdaterar ett block som en plugin gör anspråk på med `"block_rules"`, eftersom servern inte kan fråga den pluginen före brytandet. Dess `drops` och `xp` kan fortfarande ändras, utom en sort som det redan spawnat något av, som en kistas innehåll eller en ugns XP. `ctx.event_flags()` talar om det för hanteraren i förväg.

`"block_place"` utlöses efter interaktions- och placeringskontroller, innan servern skriver blocket eller förbrukar föremålet. `pos` är målet och `against` är blocket som spelaren klickade på eller siktade på i vatten. Att avbryta lämnar världen och den hållna stacken oförändrade av placeringen. Ett giltigt ersättnings-`state` placeras i stället för föremålets tillstånd; ogiltiga tillstånd och ändringar av placeringar med flera block som sängar och dörrar lämnar det ursprungliga tillståndet kvar.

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

### Entiteter {#entities}

| Händelse | Kan avbrytas | Fält |
| --- | --- | --- |
| `"player_natural_spawning"` | ja | `player`, `world`, `radius`* |
| `"entity_construct"` | ja | `entity`, `world`, `blocks`, `states` |
| `"entity_spawn"` | ja | `entity`, `reason`, `parent`?, `orb_source`? |
| `"phantom_spawn"` | ja | `player`, `world`, `pos`, `index`, `count`, `abort_group`* |
| `"entity_tame"` | ja | `entity`, `player` |
| `"entity_breed"` | ja | `entity`, `partner`, `player`?, `kind`, `egg` |
| `"entity_shear"` | ja | `entity`, `player`?, `pos`?, `tool`, `equipment`? |
| `"entity_convert"` | ja | `entity`, `kind`, `cause`, `player`? |
| `"entity_leash"` | ja | `entity`, `holder`?, `player`, `pos`? |
| `"entity_unleash"` | ja | `entity`, `holder`?, `cause`, `player`?, `pos`? |
| `"entity_equip"` | ja | `entity`, `slot`, `old`?, `item`, `source`, `player`?, `pos`? |
| `"entity_remove"` | nej | `entity`, `reason` |
| `"entity_damage"` | ja | `entity`, `source`, `attacker`?, `amount`*, `knockback`*, `context_owner`?, `context`? |
| `"entity_death"` | nej | `entity`, `killer`?, `weapon`?, `drops`*, `xp`*, `source`?, `attacker`?, `direct`? |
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
| `"projectile_enter_liquid"` | nej | `projectile`, `world`, `pos`, `fluid`, `shooter`? |
| `"fishing_hook_state"` | nej | `hook`, `world`, `before`, `after`, `player`? |
| `"fishing_hook_progress"` | nej | `hook`, `world`, `phase`, `ticks`, `player`? |
| `"thrown_egg_hatch"` | ja | `projectile`, `world`, `item`, `shooter`?, `rolled`, `count`*, `kind`* |
| `"projectile_hit"` | ja | `projectile`, `entity`?, `pos`? |
| `"dragon_cloud"` | ja | `world`, `entity`, `source`, `cause`, `radius`, `wait_ticks`, `duration`, `targets`?, `more`? |
| `"projectile_launch"` | ja | `player`, `projectile`, `shooter`, `item`?, `pos`, `velocity`*, `fishing_max_distance`*? |
| `"projectile_prepare"` | ja | `player`, `hand`, `item`, `ammo`?, `phase`, `power`? |
| `"explosion"` | ja | `world`, `center`, `power`*, `blocks`*, `entities`, `cause`?, `source`?, `actor`? |
| `"entity_target"` | ja | `entity`, `target`*? |
| `"portal_use"` | ja | `entity`, `from`, `to`, `entry`, `gateway_exact`?, `gateway_link`?, `gateway_destination`*? |
| `"portal_exit"` | nej | `entity`, `from`, `to`, `portal`, `destination`, `before`, `proposed`, `velocity`*? |

Vid nästa pluginbarriär jämför `"entity_target"` målet före den första ändringen under mobbens tur med det aktuella målet. Om de är lika utlöses ingen händelse. Ett avbrott återställer det tidigare målet om det finns kvar, annars rensas målet. En redan utförd attack kan inte göras ogjord.

`"entity_damage"` utlöses när en spelare eller en mobb just ska skadas. Den är inte immun mot träffen, och dess sköld, rustning och skadenedkylning har inte gjort något ännu. Om du avbryter är det som om träffen aldrig kom: ingen skada, knuff, inget ljud och ingen nedkylning. `amount` är skadan före sköld och rustning. `knockback` är knuffen som följer med skadan, 0.4 eller 0, utan den extra knuffen från en sprint, en förtrollning eller en explosion. Sätt dem till ett ändligt tal, minst 0. En träff som nedkylningen ignorerar utlöser den inte, så att stå i lava utlöser den inte varje tick. För en starkare träff under nedkylningen är `amount` bara det som går utöver den förra träffen. Senare träffar mäts mot träffen som den kom, vad en hanterare än gjorde av den. Skada som en plugin ger med `entity_damage` utlöser den också, och det gör även skada från en [liveinstans](live-instance.md), men inte hos instansens egen plugin. `/kill` och att falla ur världen utlöser den också, så en hanterare som avbryter alla träffar stoppar även dem. `attacker` är entiteten som orsakade träffen, till exempel skytten för en pil, och hanterare kan läsa den. En pil som ingen har skjutit är sin egen `attacker`. Fältet saknas när ingen orsakade träffen eller när den som gjorde det är borta. Om en plugin gör anspråk på `invulnerability` utlöser en träff på en spelare den även under nedkylningen, eftersom anspråket avgör senare. Rustningsställ, båtar, gruvvagnar, hängande entiteter, endkristaller, föremål och egna entitetstyper utlöser den inte. En egen entitetstyp har ett eget [återanrop `hurt`](registries.md). För att ändra rustning, sköldar eller nedkylningen gör du anspråk på [leverantören `"combat"`](providers.md#combat).

En träff från `entity_damage_with` har även `context_owner`, pluginens ID som servern sätter, och `context`, pluginens sammansatta NBT-tagg. Alla lyssnare kan läsa båda. De kan inte ändras och följer inte med till nästa träff.

`"entity_death"` utlöses när en mobb dör. `killer` är spelaren som skadade den under de senaste 100 tickarna, och `weapon` det som hen höll när den dog. `source`, `attacker` och `direct` läses som i `"player_death"`. Att ändra `drops` och `xp` ändrar vad som faller. Servern kan skicka sitt eget dödsmeddelande, till exempel det som ett husdjurs ägare får, före eller efter den här händelsen, så räkna inte med ordningen. En spelares död utlöser `"player_death"` i stället.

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

`"entity_leash"` och `"entity_unleash"` (1.193) frågar innan en varelse eller en båt binds vid något nytt, och innan den kommer loss från kopplet och blir fri. Vanilla har bestämt sig då, och inget av det är gjort ännu. Varje entitet har sin egen händelse, så du kan hålla kvar en ko och släppa igenom resten. Inga fält kan ändras. Vad som händer om du avbryter `"entity_unleash"` beror på `cause`, en [`UnleashCause`](api/types.md#unleashcause):

- `player` och `shears`: kopplet sitter kvar. En sax som inte klipper något slits inte, och en utskjutare klickar som när den misslyckas.
- `firework`: kopplet sitter kvar och raketen används.
- `distance`: kopplet sitter kvar och drar tillbaka entiteten. Händelsen utlöses inte igen förrän entiteten har varit inom räckhåll.
- `boarding`: varelsen åker med i kopplet. Den sitter redan i båten eller gruvvagnen när händelsen utlöses.
- `holder_gone`: ingenting. Kopplet lossnar ändå.

Om en hanterare tar bort eller flyttar en av entiteterna eller det som håller den, eller ändrar dess utrustning, faller hela användningen bort, både för en spelare och en utskjutare. För en spelare gäller detsamma föremålet i handen, den valda platsen i snabbfältet, menyn, världen, spelläget och positionen. Det en spelare gör går på klientens budget och räknas som avbrutet om din hanterare hoppas över på grund av den. Det plugins gör själva utlöser ingen av dem.

`"entity_equip"` (1.193) frågar innan en varelse tar på sig ett nytt föremål eller tar det i handen. `source` är en [`EquipSource`](api/types.md#equipsource): varelsen plockar upp det, en spelare ger det för hand eller i varelsens meny, eller en utskjutare sätter på det. Om du avbryter stannar föremålet där det är: på marken, hos spelaren eller i utskjutaren. Ett föremål på marken låter varelsen då vara i 30 sekunder innan det frågas igen. Inga fält kan ändras. Den utlöses inte för spelare, rustningsställ och skyltdockor, för det en varelse dyker upp med, för det som tas av eller för det plugins gör själva. Ett block som en spelare ger en svavelkub utlöser `"sulfur_cube_swallow"` i stället. Det en spelare gör går på klientens budget, som ovan.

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

`"entity_heal"` utlöses när en skadad spelare eller mobb just ska läka. `reason` är `eating` för mat, mättnad och det en spelare ger en mobb, till exempel tackan till en järngolem, `peaceful` för svårighetsgraden Fridfull, `regen` för Regenerering och för en mobb som läker av sig själv, till exempel en wither, en allay, en häst eller en happy ghast, `magic` för omedelbar hälsa, eller `wither` när en witherskalle som den sköt dödar något. Sätt `amount` till ett ändligt antal hälsopoäng, minst 0. Hälsan stannar fortfarande vid det högsta värdet. Att avbryta stoppar bara läkningen: drycken eller maten förbrukas ändå och naturlig läkning kostar fortfarande mättnad eller mat. Ändringar som en hanterare begär görs efter det pågående steget. En plugins eget anrop till `entity_heal` och spelare och mobbar med full hälsa utlöser den inte. Det gör inte heller rustningsställ eller en enderdrake som läks av sina kristaller.

Från och med 1.111 kan du läsa `HealSource` med `e.get<u32>("source")`. Värdet kan inte ändras. När `reason` är `regen` skiljer det mellan regenereringseffekten (`regeneration`), en mobb som återfår hälsa på egen hand (`passive`) och en wither som dyker upp (`wither_spawn`). För `eating` betyder `food` att spelaren själv återfår hälsa och `interaction` att spelaren matar eller reparerar en mobb. Äldre värdar utelämnar `source`. Senare versioner kan lägga till fler, så gå efter `reason` för värden du inte känner till.

`"entity_land"` körs en gång vid positiv fallhöjd innan blocket reagerar, även på egna block. Ändra `distance` för att justera höjden som blocket och fallskadan använder. Vid noll kan blocket fortfarande reagera. Avbryt för att hindra reaktionen och skadan. Landningen, rörelsen, dammet och markvibrationen är kvar. En passagerare som bara delar skadan utlöser ingen ny händelse. Andra ändringar som hanteraren ber om sker efter landningen, så avbryt för att stoppa reaktionen. Hanteraren kan inte läsa en mobbs NBT: `entity_nbt_read` returnerar `unsupported`. Utan ett entitetsfilter får den alla levande typer. Varje mobbtyp den får håller mobbar på serverns huvudtråd, så ta bara med de typer du behöver. Ett filter med bara spelare kostar mobbarna ingenting.

`"mob_block_contact"` körs innan ett block i grundspelet kan påverka en mobb, även om mobben är immun. Det gäller eld, tända lägereldar, kaktusar, kittlar med innehåll, spindelnät, pudersnö, honungsblock, bubbelpelare, sötbärsbuskar, witherrosor och ögonblommor. Senare versioner kan lägga till fler block i listan.

Servern utlöser händelsen för ett block i taget. Om den första kaktusen dödar mobben utlöses ingen händelse för nästa kaktus. Avbryt för att hoppa över effekten av just det blocket den här gången. Om en gris rör vid två eldblock och du avbryter det ena kan det andra fortfarande bränna den. En kolv kan skjuta grisen genom samma block igen under samma tick.

Om servern hoppar över en hanterare för att pluginen har förbrukat sin budget påverkar blocket fortfarande mobben, såvida inte en annan hanterare avbryter händelsen. Vätskor, nollställning av fallhöjd, landningar, signaler och portaler följer egna regler.

`filter` väljer mobben. Bara matchande typer behöver serverns huvudtråd för den här händelsen. Det räcker med en enda prenumeration utan filter för att servern ska behandla alla mobbar på huvudtråden. Läs ögonblicksbilden med `entity_snapshot`. Under mobbens tur ger `entity_nbt_read` svaret `unsupported` och andra ändringar väntar tills turen är slut.

`"projectile_hit"` utlöses när en pil, en treudd, ett kastat föremål, ett eldklot, en vindladdning, ett shulkerskott, lamaspott, ett flöte eller en fyrverkeriraket träffar en entitet eller ett block, innan träffen får någon verkan. `entity` är det som träffades och kan vara en spelare. För enderdraken är det själva draken, oavsett vilken del som träffas. Annars är `pos` blocket. Om du avbryter en träff på en entitet flyger projektilen vidare och träffar inte den entiteten igen. Om du avbryter en träff på ett block lämnas blocket som det är. Ett kastat föremål, ett eldklot, ett shulkerskott eller spott försvinner då utan verkan, en pil, treudd eller ett flöte stannar ändå där, och en raket flyger vidare. En pil som träffar flera entiteter utlöser händelsen för var och en. Ett flöte som ligger på ett block, eller en raket som trycks mot ett, utlöser den varje tick. Världsgränsen utlöser den inte. Det en hanterare ändrar i världen ändras efter träffen.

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

`"projectile_launch"` utlöses innan en spelare skjuter en pil, avfyrar en raket med armborst, kastar en dryck, en enderpärla, en snöboll, en isboll, ett ägg, en erfarenhetsflaska eller en vindladdning, eller kastar ut en fiskekrok. Du kan avbryta varje skott för sig. Då skapas ingen projektil i världen och förtrollningseffekterna som annars skulle aktiveras då uteblir. Användningen räknas fortfarande, inklusive förbrukning av föremålet och slitage på vapnet.

När spelaren kastar ut linan anger `fishing_max_distance` hur långt från ägaren kroken får vara, i block. Startvärdet är 32. En handler kan bara ändra det vid utkast, till över 0 och upp till 512, och kan inte ta bort det. Vid gränsen sitter kroken kvar. Avståndet kontrolleras igen vid nästa tick eller när linan vevas in. Klienter visar en krok bara inom ungefär 64 block från spelaren, och linan tar slut när chunken som kroken är i laddas ur. För en längre lina måste den chunken hållas inladdad.

`shooter` är spelarens entitetshandtag. Handtaget `projectile` har ingen ögonblicksbild förrän entiteten kommer in i världen. En fiskekrok har inget `item`. `velocity` kan ändras, i block per tick, varje del från -10 till 10, och sedan API 1.78 även `fishing_max_distance`. Kastade treuddar, enderögon, skott från varelser, automater, raketer som används för hand, frammaning, överföring och inläsning av entiteter utlöser inte händelsen.

De vanliga tidsbudgetarna för klienter gäller. Om en budget tar slut och en hanterare som kunde ha avbrutit skottet hoppas över kan servern stoppa skottet. Användningen av föremålet räknas fortfarande. Under den här händelsen returnerar `inventory_set` värdet `STATUS_CONFLICT` för inventariet som tillhör spelaren i händelsen. Schemalägg ändringar i inventariet till efter att åtgärden har slutförts.

`"portal_use"` utlöses en gång när en spelare eller en annan entitet just ska gå genom en Netherportal, en Endportal eller en Endport, eller när en spelare klickar på en som åskådare. Det sker innan utgången byggs, så om du avbryter skapas varken portal, plattform i End eller utgång från porten. Om du avbryter för en spelare som gick in i portalen måste spelaren gå ut och vänta 10 tick före nästa försök. Andra entiteter måste hålla sig utanför i 300 tick, båtar, gruvvagnar och mobbar som en spelare rider på i 10 och projektiler i 2. Det som rider på en entitet följer med utan en egen händelse, även spelare. Vill du skicka spelaren någon annanstans avbryter du och anropar `player_teleport`, som avslutar resan. För en annan entitet avbryter du och anropar `entity_teleport`. Använd `"player_teleport"` med orsaken `portal` när du behöver den exakta utgången. Eftertexterna och resor som spelregeln `allow_entering_nether_using_portals` stoppar utlöser den inte.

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
| `"chunk_load"` | nej | `world`, `chunk`, `generated` |
| `"chunk_unload"` | nej | `world`, `chunk` |
| `"terrain_result"` | nej | `request`, `world`, `chunks` |
| `"structure_placed"` | nej | `world`, `structure`, `pos`, `min`, `max`, `piece_count` |
| `"brew_start"` | nej | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `ticks`* |
| `"brew"` | ja | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `results`*, `ticks` |
| `"block_form"` | ja | `world`, `pos`, `state`, `result`* |
| `"block_physics"` | ja | `world`, `pos`, `state`, `source` |
| `"redstone_change"` | nej | `world`, `pos`, `old_power`, `new_power`* |
| `"piston_move"` | ja | `world`, `pos`, `extending`, `blocks`, `destroyed`, `affected` |
| `"weather_change"` | ja | `world`, `raining`*, `thundering`* |
| `"world_state_change"` | nej | `world`, `what`, `cause`, `before`, `after` |
| `"game_rule_change"` | nej | `rule`, `cause`, `before`, `after` |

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

`"redstone_change"` körs på tickbudgeten i stoftets region, innan någon av trådutvärderarna skriver en strömändring. Ändringar av `new_power` begränsas till intervallet 0 till 15 och påverkar stoft längre fram. Andra redstonekomponenter utlöser inte den här händelsen.

Ett plugin med `whole_world` når blocken och entiteterna i alla världar, och spelares NBT och inventarier, i båda. När en entitet utlöser en av dem på något annat sätt än med en tryckplatta eller snubbeltråd, till exempel en pil i en träknapp eller ett får som äter gräs, kan spelare vara de enda entiteter det kan läsa. Då ger `entities_in_box` `wrong_phase` och läsning med ett handtag `stale_handle`, och spelares NBT har inte med det de rider på eller deras enderpärlor.

`"weather_change"` körs i den globala instansen på serverns tickbudget innan regn eller åska ändras, vare sig det kommer från vädercykeln, ett kommando, en plugins världsinställningar eller sömn. Att avbryta behåller de föregående flaggorna; den naturliga cykeln flyttar ändå fram sina timers och förbrukar samma slumpdragningar. Att redigera `raining` eller `thundering` ändrar flaggorna som tillämpas. Ändringar som bara gäller timers utlöser inte händelsen.

`/weather` ändrar det delade vädret och rapporterar Övervärlden. Att avbryta det får kommandot att misslyckas utan meddelande om framgång, och `execute store success` lagrar `0`. Om en hanterare ändrar ett tidsbestämt uppehåll till regn eller åska använder det nya vädret den begärda varaktigheten.

API 1.23 lägger till `"world_state_change"` och `"game_rule_change"`, som berättar för en plugin vad som har ändrats i stället för att fråga den först. `"world_state_change"` utlöses när en världs tid flyttas, dess klocka startar eller stannar, eller dess väder, svårighetsgrad, PvP eller mobbar som dyker upp ändras, oavsett anledning. `what` är en `WORLD_STATE_FIELD_`-konstant och säger hur `before` och `after` ska läsas. `cause` är en `STATE_CAUSE_`-konstant: ett kommando, sömn, vädercykeln, en plugin, en operatörs menyer, hanteringsservern eller ett speltest. Ett kommando som når flera världar ger en händelse för var och en av dem.

Båda körs i den globala instansen vid nästa pluginbarriär, i den ordning saker ändrades. En plugin som har gjort slut på sin tickbudget får dem i en senare tick. Ändringar av samma sak däremellan kommer som en händelse, eller ingen om det slutar som det var. Att tiden går, att en regel sätts till värdet den redan har och att en värld läses in eller ut utlöser dem inte. `/gamerule pvp false` utlöser `"game_rule_change"` för regeln och `"world_state_change"` för varje värld utan en egen PvP-inställning. En hanterare kan sätta tillbaka ett värde, vilket kommer som en ny händelse en tick senare.

Händelsen `"piston_move"` körs i kolvens region före en utskjutning eller indragning. `blocks` listar de ursprungliga positionerna för blocken som kolven skulle skjuta eller dra, inte block som den skulle bryta. API 1.5 lägger till `destroyed`, blocken som rörelsen skulle bryta, och `affected`, varje position som rörelsen skulle ändra: kolven, dess huvud, var varje flyttat block börjar och slutar, och varje brutet block, listade en gång. När en klibbig kolv dras in medan ett block två steg framför den fortfarande skjuts ut åt samma håll, av den eller av en annan kolv, har `affected` också den positionen, där blocket stannar. Om det som kolven skulle dra ändras mellan händelsen och rörelsen, så att rörelsen skulle ändra en position som `affected` inte listar, går bara huvudet in igen. Block som rörelsens blockuppdateringar ändrar efteråt, som en fackla den lämnar utan stöd, listas inte. En skyddsplugin kontrollerar `affected`, så att en kolv utanför ett skyddat område inte kan skjuta in ett block i det. Att avbryta stoppar rörelsen.

### Server {#server}

| Händelse | Kan avbrytas | Fält |
| --- | --- | --- |
| `"player_initial_spawn"` | ja | `player`, `uuid`, `name`, `first_join`, `world`*, `at`*, `reason`* |
| `"player_admission"` | ja | `player`, `uuid`, `name`, `first_join`, `world`, `at`, `reason`* |
| `"tick_start"` | nej | `tick` |
| `"experience_orb_rules"` | nej | `merge_distance`*, `combine_values`*, `pickup_limit`*, `pickup_delay`* |
| `"tick_end"` | nej | `tick` |
| `"player_break_result"` | nej | `request`, `origin`, `op`, `pos`, `reason`, `check_failed`? |
| `"datapack_reload"` | nej | |
| `"server_started"` | nej | `game_port`? |
| `"server_stopping"` | nej | |
| `"autosave"` | nej | |
| `"plugin_enabled"` | nej | `plugin` |
| `"plugin_broadcast"` | ja | `plugin`, `message`*, `permission`, `players`, `excluded_recipients`*?, `console`* |
| `"plugin_disabled"` | nej | `plugin`, `reason` |
| `"service_change"` | nej | `plugin`, `name`, `version`, `reason` |

Båda händelserna körs i den globala instansen innan spelaren visas som ansluten. Använd `player` enbart för att kontrollera behörigheter. Välj en säker plats med `world` och `at` i `"player_initial_spawn"` innan servern läser in omgivningen. Servern kontrollerar tillträdesreglerna för det nya målet, men inte underlaget. Vid `"player_admission"` är målet låst. Kontrollera `server_players` igen för att se om det finns plats. Avbryt endera händelsen för att koppla från spelaren med `reason`.

Dessa körs i den globala instansen. `"tick_end"` körs också i varje region: en hanterare med `GlobalCtx` får ett anrop per tick, en med `RegionCtx` ett per aktiv region och en med `u64` alla.

Efter världsfasen och före barriären körs `"tick_end"` en gång per aktiv region i dimensionsordning och sedan efter region-id, följt av ett globalt anrop. Tickande biljetter kan hålla en region aktiv utan spelare. Utan regioner körs bara det globala anropet. En frusen tick kan upprepa samma speltid. Ingen sluthändelse körs under förberedelsen av nivån eller en paus när servern är tom. Alla anrop delar tickens återstående budget. En hanterare kan inte ändra `tick`, avbryta den här händelsen eller utlösa den rekursivt.

Sedan API 1.121 ger `ctx.server_ticking_worlds()` `true` medan servern är mitt i en världs tick, även i tjänster som anropas då. Det kan vara en annan värld än den ditt anrop gäller. Frysta tick och världar utan spelare räknas också. Både `tick_start` och `tick_end` får `false`, och det får allt medan en tom server är pausad. Till och med samma händelse kan ge olika svar, så fråga i varje anrop. För en mob körs `entity_effect_tick` medan världen tickar. För en spelare körs den senare, när servern hanterar anslutningarna. Det som når en annan region körs också senare och får `false`. Frågan kräver inget tillstånd och ändrar inte åtkomsten till regioner.

`"experience_orb_rules"` utlöses en gång per tick i den globala instansen, före `"tick_start"`, och gäller alla världar. De fyra ändringsbara fälten börjar varje tick med värdena från Vanilla. Ett värde utanför intervallet ger `bad_argument` och ändrar ingenting. `merge_distance` är hur många block utanför varje sida av sin begränsningslåda ett klot letar efter andra att slås ihop med (0 till 8, standard 0,5). Det letar var 20:e tick, även genom väggar. Med `combine_values` slås klot med alla värden ihop till ett klot med summan, upp till 32 767 erfarenhetspoäng. Lagning och `"player_experience_gain"` ser då summan som ett klot. Är summan högre gäller fortfarande reglerna från Vanilla. `pickup_limit` är hur många av kloten en spelare rör vid som plockas upp på en gång (1 till 1 024, standard 1). Varje klot i en stapel räknas för sig och går genom Lagning för sig. `pickup_delay` är väntetiden i tick till nästa upplockning (0 till 20, standard 2). Med 0 kan spelaren ta från flera staplar upp till gränsen. Med längre väntetid tas bara från den första stapeln.

`"server_started"` utlöses en gång efter att starten är klar. `"server_stopping"` utlöses innan pluginer laddas ur och före den sista sparningen vid stopp eller avstängning för överföring. En het överlämning utlöser inte `"server_stopping"` under sin reversibla frysning. `"player_quit"` utlöses inte för spelare som är anslutna när servern stoppas, med eller utan överföring, så spara det du har om dem även i `"server_stopping"` eller `on_unload`. I `"server_stopping"` kan en plugin läsa block, de sista raderna från sina redigeringar och de sista ändringarna den bevakar, men en redigering som den köar där börjar aldrig. Båda händelserna använder den globala instansen, och varje hanterare har samma 5 sekunder som `on_load`. `game_port` är porten som Java-klienter ansluter till, och finns bara när servern använder sin lokala identitetsleverantör och känner till porten.

`"chunk_load"` utlöses när en chunk som ägs av en region först blir färdig. `generated` är true för ny terräng och false för en chunk som lästs från disk. `"chunk_unload"` utlöses innan servern släpper en tidigare färdig chunk under spelet, inte när den bara förlorar status som färdig eller när servern stängs av. Båda hanterarna får `world` och `chunk`, kan granska chunken under återanropet och körs på dess regions tickbudget. Chunkar som inte gjorts anspråk på (`GLOBAL`) utlöser ingen av händelserna. Utan lyssnare är chunkhanteringen oförändrad; inspelningar spelar upp återanropen i ordning. Uppslag av spelare fungerar i båda, men de flesta andra anrop på en spelare misslyckas med `out_of_region`, även när spelaren står i chunkens region.

Chunkar som lästs in före den första ägarlayouten, även sparade tvångsinläsningar, utlöser inte `chunk_load`. Händelsens `chunk`-handtag är giltigt bara under dess återanrop; handtag som returneras av `chunk_at` förblir giltiga mellan anrop. Under `chunk_unload` kan den avgående chunken granskas, men skrivningar till den returnerar `not_found`.

`"autosave"` utlöses före en schemalagd sparning och när servern pausar för att den är tom. Den utlöses inte för en manuell sparning eller avstängning. Sparade poster som skrivits med behörigheten `persistence` ingår i den sparningen. `"datapack_reload"` utlöses efter en lyckad `/reload` eller ändring av paketval. Båda är globala notifieringar med tom payload. De kan slå upp världar och spelare, delar den aktuella tickbudgeten och kan inte avbrytas.

En plugin hör `"plugin_enabled"` för andra pluginer som laddats klart efter den. Den globala hanteraren får pluginens id i `plugin`. Den får inga tidigare notifieringar. Deklarera obligatoriska beroenden i manifestet. För ett beroende som exporterar en tjänst, använd [`service_lookup`](services.md) med `messaging` under laddningen för att kontrollera versionen du behöver.

En bekräftad omladdning skickar `"plugin_disabled"` med `reason` satt till `reload`, sedan `"plugin_enabled"`. En nekad laddning eller ersättning ger ingen notifiering om aktivering eller omladdning. När ett fel inaktiverar en plugin hör observatörer `budget` för en gräns för tid eller bränsle och `faults` för en panik eller misslyckad status. Värden levererar dessa utanför det misslyckade anropet, vid nästa tick eller före en omladdning eller avstängning. Ett lyssnarfel väntar tills den aktuella notifieringen är klar. Den slutliga avstängningen körs i omvänd ordning och rapporterar `unload` bara till lyssnare som fortfarande körs. En reversibel överlämning skickar inga urladdningsnotifieringar.

Med `events` och `messaging` får ett plugin `"service_change"` en gång per tjänst i exportordning efter motsvarande pluginavisering. Bara ändringar från andra plugin efter prenumerationens start tas med. `export` lägger till en registrering. Alla andra orsaker tar bort en. Vid en lyckad omladdning rapporteras de gamla exporterna med `reload` före de nya med `export`, även om handtaget finns kvar. Ett misslyckat byte ger ingen avisering. Om tiden tar slut för en lyssnare försöker servern igen med bara de överhoppade prioriteterna under nästa tick, före nyare ändringar. När servern stängs av är tjänsten redan otillgänglig när `unload` når lyssnaren.

Utlöses i dag: `"anvil_prepare"`, `"autosave"`, `"block_break"`, `"block_break_check"`, `"block_break_committed"`, `"block_form"`, `"block_physics"`, `"block_place"`, `"block_placed"`, `"brew"`, `"brew_start"`, `"chunk_load"`, `"chunk_unload"`, `"command_preprocess"`, `"configuration_start"`, `"container_close"`, `"container_open"`, `"craft_item"`, `"datapack_reload"`, `"dragon_cloud"`, `"effect_apply"`, `"enchanting_apply"`, `"enchanting_prepare"`, `"entity_breed"`, `"entity_construct"`, `"entity_convert"`, `"entity_damage"`, `"entity_death"`, `"entity_effect_tick"`, `"entity_equip"`, `"entity_heal"`, `"entity_land"`, `"entity_leash"`, `"mob_block_contact"`, `"entity_remove"`, `"entity_shear"`, `"entity_spawn"`, `"entity_tame"`, `"entity_target"`, `"entity_unleash"`, `"experience_orb_rules"`, `"explosion"`, `"falling_block_land"`, `"fishing_hook_progress"`, `"fishing_hook_state"`, `"game_rule_change"`, `"grindstone_prepare"`, `"hot_restart_adopt"`, `"inventory_click"`, `"item_consumed"`, `"item_damage"`, `"item_drop"`, `"item_mend"`, `"item_pickup"`, `"item_pickup_committed"`, `"jukebox_playlist_advance"`, `"mob_block_contact"`, `"mob_item_damage"`, `"phantom_spawn"`, `"piston_committed"`, `"piston_move"`, `"player_action"`, `"player_advancement_awarded"`, `"player_advancement_criterion"`, `"player_attack_block"`, `"player_attack_entity"`, `"player_bed_enter"`, `"player_bed_leave"`, `"player_block_contact"`, `"player_book_edit"`, `"player_boxes_changed"`, `"player_break_check"`, `"player_break_result"`, `"player_change_server"`, `"player_change_world"`, `"player_chat"`, `"player_client_tick_end"`, `"player_crafted"`, `"player_custom_click"`, `"player_death"`, `"player_drop_result"`, `"player_effect_removed"`, `"player_equipment_changed"`, `"player_experience_gain"`, `"player_game_mode_change"`, `"player_interact_block"`, `"player_interact_entity"`, `"player_item_wear"`, `"player_admission"`, `"player_initial_spawn"`, `"player_join"`, `"player_kick"`, `"player_level_change"`, `"player_login"`, `"player_mined"`, `"player_move"`, `"player_move_block"`, `"player_natural_spawning"`, `"player_profile_result"`, `"player_quit"`, `"player_respawn"`, `"player_sign_change"`, `"player_sign_command"`, `"player_slot_change"`, `"player_spin_contact"`, `"player_station_take"`, `"player_swing"`, `"player_teleport"`, `"player_teleport_result"`, `"player_trade"`, `"player_transfer"`, `"player_use_item"`, `"plugin_broadcast"`, `"plugin_disabled"`, `"plugin_enabled"`, `"portal_exit"`, `"portal_use"`, `"pre_auth"`, `"projectile_enter_liquid"`, `"projectile_fired"`, `"projectile_hit"`, `"projectile_launch"`, `"projectile_prepare"`, `"recipe_book_place"`, `"redstone_change"`, `"resource_pack_status"`, `"server_started"`, `"server_stopping"`, `"service_change"`, `"sulfur_cube_swallow"`, `"sulfur_launch"`, `"smithing_prepare"`, `"status_ping"`, `"structure_placed"`, `"tab_complete"`, `"terrain_result"`, `"thrown_egg_hatch"`, `"tick_end"`, `"tick_start"`, `"virtual_interact"`, `"virtual_menu"`, `"weather_change"`, `"world_restore_result"`, `"world_state_change"`.
