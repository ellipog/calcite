---
title: Råpakker og modifiserte klienter
description: Fang opp pakker til og fra klienten, bruk egne datakanaler og konfigurasjonsoppgaver og tilordne register-ID-er for modifiserte klienter.
---

# Råpakker og modifiserte klienter

Disse kallene arbeider på klientens tilkobling før og utenfor ticken. De håndterer pakker til og fra klienten, egendefinerte data, konfigurasjonsoppgaver før spilleren kommer inn og ID-ene som sendes til klienten. Serverutgaver av klientmodifikasjoner bruker dem til å oppdage en mod, kontrollere versjonen og synkronisere registrene. Råpakkekall identifiserer pakker etter nummer i én protokollversjon. En plugin som bruker dem, er derfor bundet til den versjonen. Uten registreringer fungerer nettverket akkurat som i vanilla.

## Eksempel {#example}

En klient som melder fra om `hello_mod:version`, må sende serverens versjonsbyte tilbake på samme kanal. Andre klienter kan bli med med én gang.

```calx
import calcite.{AbiError, CALL_KIND_CONFIG_TASK, ConfigTask, GlobalCtx, NetCtx, PROTOCOL_STATE_CONFIGURATION}
import calcite.attrs.{plugin}
import calcite.kit.{Part}
import calcite.negotiation.{NetPayload, current_connection}

@plugin(id: "hello_mod", api: "1.150", name: "Hello mod", version: "0.1.0")
pub struct HelloMod {
    hello: Hello
}

pub struct Hello {}

impl Part for Hello {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.channel_register(String("hello_mod:version"), 1u32 << PROTOCOL_STATE_CONFIGURATION)
        _ = try ctx.config_task_register(String("greet"))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_CONFIG_TASK { return none }
        let ctx = NetCtx { token: token }
        let payload = match NetPayload.from_input(ctx, data) {
            ok(step) => step,
            err(e) => return some(e.code),
        }
        let current = current_connection()
        let accept = match payload {
            NetPayload.TaskStart(names) => {
                if names.any(|name| name == "hello_mod:version") {
                    if let err(e) = ctx.custom_payload_send(current, String("hello_mod:version"), [1]) {
                        return some(e.code)
                    }
                    // Leave the task open for the client's reply.
                    return some(0)
                }
                true
            },
            NetPayload.TaskReply(channel, body) => channel == "hello_mod:version" and body == [1u8],
            _ => return none,
        }
        if let err(e) = ctx.config_task_finish(current, ConfigTask { raw: target }, accept, []) {
            return some(e.code)
        }
        return some(0)
    }
}
```

Pluginen ber om `modded_clients` i `plugin.toml`. Med `require-trusted-plugins=true` må operatøren også gi rettigheten i `plugins/capabilities.toml`.

Send de opprinnelige bytene fra `Part.part_call` til `NetPayload.from_input(ctx, data)` eller les dem fra verten med `NetPayload.read(ctx)`. De samme bytene kan være en kanalliste eller et svar. Bruk `current_connection()` bare under nettverkskallet.

## Nettverkets virkeområde {#the-net-scope}

Kall for pakker, konfigurasjonsoppgaver og egendefinerte data kjører i nettverkets virkeområde med en `NetCtx` på nettverkstråden mens den håndterer tilkoblingen. De kjører utenfor alle regioner. Hvis nettverkets virkeområde ikke er oppført i referansen for et kall, feiler det med `wrong_scope`. Dette gjelder blant annet alle kall for blokker og inventarer. Spilleroppslag fungerer og bruker spillerne som var pålogget ved starten av ticken.

Et pakkekall fra en plugin med `whole_world` kan også lese entitetene i alle verdener: `entity_by_uuid`, `entity_snapshot`, `entity_world`, `entity_body`, `entity_attribute`, `entity_nbt_read`, `world_entities`, `player_entity`, og `entity_act` med `get_data`, `get_state` eller `get_synced`. For alle andre plugins feiler disse med `wrong_scope`. Kallet leser en entitet slik den er når kallet kjører, men øyeblikksbildet av en spiller er fra starten av ticken. Det kan ikke endre noe. For at alle entiteter skal være på plass da, venter en pakke serveren sender i spilltilstanden, til serveren tømmer tilkoblingene neste gang, i samme tick, hvis en slik plugin har en krok for den. Alt som sendes til tilkoblingen etterpå, venter bak den. Entiteten kan ha endret seg siden pakken ble laget, eller være borte.

I et nettverkskall viser handlet `Connection { raw: 0x0900000000000000 }` til tilkoblingen kallet gjelder. Tilkoblingens eget aktive handle fungerer også. Alle andre tilkoblinger gir `stale_handle`.

Erstatninger, sendinger, fullførte oppgaver og ID-tilordninger samles opp under kallet og brukes på tilkoblingen når kallet returnerer. Hvis kallet returnerer en negativ status eller krasjer, forkastes alt. Ved en konfigurasjonsoppgave avvises også klienten.

Et nettverkskall kjører for hver pakke klienten sender. Det bruker pluginens klientbudsjett og regnes bare som en kjørefeil hvis det alene overskrider tick-budsjettet. Tiden teller mot klientens andel av ticken. Når klienten har brukt opp sin andel, venter resten av pakkene i rekkefølge til en senere tick. Se [Mange hendelser på kort tid](events.md#floods). Kall for pakker serveren sender, har et eget [budsjett](#budget).

## Rettigheter og funksjoner {#capabilities-and-features}

| Kall | Rettighet | Funksjon |
| --- | --- | --- |
| `packet_intercept`, `packet_intercept_for`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace` | `raw_packets` | `raw_packets` |
| `channel_register`, `channel_open`, `channel_close`, `player_send_payload`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `net_payload_kind`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `player_reconfigure` | `player_admin`, `modded_clients` | `modded_clients` |

`connection_player` krever ingen rettighet. [Referansen](api/net.md) viser hvilken rettighet hvert av tilkoblings- og rammekallene til en protokolloversetter krever.

Med `require-trusted-plugins=true` gis ingen av rettighetene automatisk på forespørsel. Et kall uten nødvendig rettighet feiler med `missing_capability`. Hosten tilbyr bare funksjonen `raw_packets` til plugins som lister opp protokollene de er bygget for i `plugin.toml`. Uten listen feiler råpakkekallene med `unsupported`.

## Pakke-ID-er og protokollversjoner {#packet-ids-and-protocol-versions}

En pakke-ID er pakkenummeret i pakkelisten for protokolltilstanden. Numrene endres mellom Minecraft-versjoner, så samme ID kan vise til en annen pakke i en annen versjon. Calcite bruker protokoll 779 for Minecraft 26.4.1. En plugin som leser, erstatter eller lager pakker, lister opp protokollene den håndterer.

```toml
protocol = [779]
```

Hosten kontrollerer listen ved innlasting. En plugin med en liste som mangler 779, avvises. En plugin uten liste lastes inn uten funksjonen `raw_packets`. Kanaler, konfigurasjonsoppgaver og tilordning av register-ID-er bruker ID-er med navnerom. De trenger derfor ingen `protocol`-liste og fungerer på tvers av versjoner.

## Fange opp pakker {#intercepting-packets}

`packet_intercept(state, direction, packet, priority)` abonnerer ved innlasting på én pakketype i én protokolltilstand. Det kan være håndtrykket (`PROTOCOL_STATE_HANDSHAKE` og pakke 0, med samme ID i alle versjoner) eller en pakke klienten sender eller mottar under status, konfigurering eller spill, angitt med ID-en i denne protokollversjonen. Påloggingstilstanden med pakkene for innlogging gir `unsupported`. Se [Pakker serveren sender](#packets-the-server-sends) for utgående pakker. Calcite beholder kontrollen over enkelte pakker klienten sender.

| Pakker | Regler for oppfanging |
| --- | --- |
| `finish_configuration` under konfigurering og `configuration_acknowledged` under spill | Feiler med `denied`. Pakkene flytter klienten til en annen tilstand, som endrer hvordan resten av dataene den sender, leses. |
| `keep_alive` og `pong` under konfigurering og spill, og `ping_request` under status og spill | Fungerer bare med `PRIORITY_OBSERVE` og gir `denied` ved andre prioriteter. Serveren bruker pakkene til å måle tid på tilkoblingen. |

Hver pakke klienten sender, går til alle registrerte kroker for pakketypen som et `CALL_KIND_PACKET`-kall i nettverkets virkeområde med abonnementet som mål. Kallene kjører på nettverkstråden før Calcite leser pakken, i samme rekkefølge som klienten sendte pakkene, uansett antall regiontråder. Krokene kjører etter prioritet og deretter i pluginenes innlastingsrekkefølge. Hver krok ser pakken slik den forrige etterlot den. Ved avbrudd forkastes pakken. Calcite leser den aldri, og ingen senere kroker ser den. En krok med `PRIORITY_OBSERVE` kan se pakken uten å kunne endre den. Det kallet sender, går ut når kallet returnerer og før Calcite svarer på pakken.

En erstatning for en pakke fra klienten må kunne leses av Calcite som nøyaktig én pakke av samme type. Ellers ignoreres erstatningen, pakken fortsetter uendret og serveren logger dette første gang hver krok gjør det. En spillpakke Calcite ennå ikke leser, kan ha vilkårlig innhold.

Erstatninger under spill må også bestå pakkens vanlige kodekkontroller, inkludert kontrollene for klikk i beholdere og stabler i creative-inventaret. Senere kroker ser det siste godkjente innholdet.

Ved håndtrykk deler Calcite deretter vertsnavnet ved NUL-byte, der Forge- og NeoForge-klienter legger inn markører som `FML3`, og fjerner tilkoblingsegenskapene som klienter fra og med 26.4 setter etter et `?`. `connection_info` gir resten som `host`, og verten spilleren skrev inn som `typed_host`. `packet_read` gir vertsnavnet slik klienten sendte det. En klient kan sende hvilket som helst navn, så ikke bruk det til å avgjøre hvem som får bli med. Moderne videresending fra Velocity skjer senere under pålogging og påvirkes ikke av disse kallene.

Kroker for klientpakker bruker pluginens klientbudsjett som alle andre nettverkskall for en klient. Tiden belastes klientens andel av ticken. En treg krok gjør dermed at senere pakker fra samme klient må vente til en senere tick, fortsatt i samme rekkefølge. Pakker fra andre klienter påvirkes ikke.

Hvis en plugin fanger opp håndtrykk, kjører Calcite krokene for høyst 16 håndtrykk per spill-tick til sammen for alle tilkoblinger. Når grensen er nådd, venter resten av håndtrykkene og de påfølgende pakkene. I senere tick behandles ventende håndtrykk i rekkefølgen tilkoblingene ble godtatt. Uten kroker for håndtrykk gjelder ikke grensen.

For virtuelle verter kan du bruke `calcite.handshake` når du fanger opp håndtrykket med `raw_packets` og har låst pluginen til riktig protokollversjon. `server_hostname(ctx)` leser navnet før spørringen eller den første markøren. `set_server_hostname(ctx, name)` endrer bare dette navnet og bevarer spørringen, markørene, protokollen, porten og formålet med tilkoblingen. Klientens adresse, identitet og økt forblir uendret. Observatører kan ikke endre navnet.

`server_hostname` gir adressen klienten koblet til. Har domenet en SRV-oppføring, er det målet for oppføringen, og `typed_host` fra `connection_info` er navnet spilleren skrev inn. `typed_host` endres ikke når du endrer navnet. Store og små bokstaver og et punktum på slutten er slik klienten sendte dem, så se bort fra begge når du sammenligner. `set_server_hostname` går ut fra håndtrykket slik kallet mottok det, og erstatter en tidligere `handshake_replace` i samme kall.

Navnet må ha minst ett tegn og kan bare inneholde Unicode-bokstaver og -tall, `.`, `-` eller `_`. Hele feltet, med det eksisterende suffikset, kan være på høyst 1024 UTF-16-kodeenheter. Et ugyldig nytt navn gir `bad_argument` og et feilformatert håndtrykk gir `bad_layout`.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `packet_intercept(state, direction, packet, priority)` | Abonnerer på en pakketype ved innlasting. Returnerer abonnementet. | `unsupported` under pålogging. `bad_argument` ved ugyldig tilstand eller retning, en ID utenfor pakkelisten for tilstanden og retningen eller en prioritet over `PRIORITY_OBSERVE`. `denied` for pakkene ovenfor og pakker fra serveren som [Calcite beholder kontrollen over](#what-an-interception-may-change). `wrong_phase` etter innlasting. |
| `packet_intercept_for(subscription, connection, on)` | Slår en krok for pakker fra serveren av eller på for én tilkobling, eller for alle med `connection` satt til 0. Sistnevnte nullstiller også alle enkeltinnstillinger. Ved innlasting kan du bare velge alle tilkoblinger. | `bad_handle` hvis abonnementet ikke er en av pluginens kroker for serverpakker eller nøkkelen ikke er et tilkoblingshandle. `stale_handle` ved valg av én tilkobling under innlasting, en annen tilkobling i et nettverkskall eller en tilkobling uten en pålogget spiller i en region eller den globale instansen. `wrong_phase` i kall fra en leverandør av mob-KI. |
| `handshake_read()` | Innholdet i håndtrykket uten lengde og ID. Det består av protokollversjon, vertsnavn, port og hensikt slik klienten skrev dem eller siste krok etterlot dem. | `wrong_phase` utenfor et pakkekall for håndtrykket. |
| `handshake_replace(data)` | Erstatter innholdet i håndtrykket som ved videresending fra en proxy. Innhold som ikke kan leses som nøyaktig ett håndtrykk, ignoreres. Alle erstatninger ved `PRIORITY_OBSERVE` ignoreres også. | `wrong_phase` utenfor et pakkekall for håndtrykket. `budget_exceeded` når endringene i kø for kallet overstiger 8 MiB. |
| `packet_read()` | Innholdet i pakken som ble fanget opp, uten lengde og ID, slik klienten skrev det, Calcite laget det eller siste krok etterlot det. | `wrong_phase` utenfor et pakkekall. |
| `packet_replace(data)` | Erstatter innholdet i pakken som ble fanget opp. For klientpakker ignoreres innhold som ikke kan leses som nøyaktig én pakke av samme type. Alle erstatninger ved `PRIORITY_OBSERVE` ignoreres. | `wrong_phase` utenfor et pakkekall. `budget_exceeded` når endringene i kø for kallet overstiger 8 MiB. For serverpakker gir innhold over 1 MiB `bad_argument` og `denied` hvis pakken [ikke kan erstattes](#what-an-interception-may-change). |
| `packet_cancel()` | Forkaster pakken som ble fanget opp. Ignoreres ved `PRIORITY_OBSERVE`. | `wrong_phase` utenfor et pakkekall. `denied` for håndtrykket og for serverpakker som [ikke kan forkastes](#what-an-interception-may-change). |
| `packet_send(connection, state, packet, data)` | Sender en pakke pluginen har laget. Se [Sende pakker](#sending-packets). | Se nedenfor. |

## Pakker serveren sender {#packets-the-server-sends}

En krok for serverpakker ser hver pakke av sin type som Calcite sender på en tilkobling under status, konfigurering eller spill. Det omfatter svar, verdenen med chunker, entiteter, falske blokker og det Calcite sender på nytt når noe skjules eller vises. Bare det en plugin sender selv med `packet_send` eller `custom_payload_send`, går utenom krokene.

Hver pakke går til alle aktiverte kroker for denne pakketypen på tilkoblingen som et `CALL_KIND_PACKET`-kall i tilkoblingens nettverksvirkeområde med abonnementet som mål. Kallene kjører på nettverkstråden under sending i samme rekkefølge som Calcite sender pakkene til tilkoblingen, uansett antall regiontråder. Krokene kjører etter prioritet og deretter i pluginenes innlastingsrekkefølge. Hver krok ser pakken slik den forrige etterlot den. Ved avbrudd forkastes pakken, og senere kroker ser den ikke. En krok med `PRIORITY_OBSERVE` ser pakken uten å kunne endre den. Det kallet sender, går ut rett etter pakken eller i stedet for den hvis kallet forkastet den. Pågår det et pluginkall idet pakken sendes, venter den til kallet er ferdig, og alt som sendes til tilkoblingen etterpå, venter bak den.

Først legges pluginenes falske blokker inn i pakken, så kjører krokene, og til slutt setter tilkoblingens [tilordning av register-ID-er](#registry-remapping) inn klientens ID-er. Krokene leser og skriver dermed serverens ID-er. Erstatninger på opptil 1 MiB sendes som angitt. Calcite leser dem ikke. Uleselig innhold kobler derfor fra klienten, som ved `packet_send`. Hvis tilordningen av register-ID-er på en tilkobling ikke kan lese en erstatning, sendes pakken slik den var før erstatningen. Serveren logger dette første gang hver krok gjør det.

Tre unntak bruker allerede klientens ID-er når kroken kjører: partiklene og lyden i `explode`, blokktilstanden i `add_entity` for en fallende blokk, og ID-ene for enchantments og fyrlyseffekter i `container_set_data`. Bruk klientens ID-er når du erstatter disse feltene.

Alle kroker for serverpakker er i utgangspunktet på for alle tilkoblinger. `packet_intercept_for` slår en krok av eller på for alle eller én tilkobling, slik at pluginen bare trenger å fange opp pakker for aktuelle tilkoblinger. Fra et nettverkskall gjelder endringen pakker som sendes etter at kallet returnerer. Fra [servervirkeområdet](calling-the-host.md) gjelder den det som sendes etter den i kallets rekkefølge. Fra en region eller den globale instansen gjelder den fra starten av neste tick. Ved ny innlasting får hver krok innstillingen fra den nye versjonen for hver tilkobling.

Calcite klargjør vanligvis chunker på andre tråder på forhånd. Hvis en krok for `level_chunk_with_light` er på for en tilkobling, klargjøres chunkene i stedet på nettverkstråden under sending. Da koster de mer å sende.

### Dette kan en krok endre {#what-an-interception-may-change}

Calcite beholder kontrollen over enkelte serverpakker eller beskytter feltene som både Calcite og klienten er avhengige av.

| Pakker | Regler for oppfanging |
| --- | --- |
| `bundle_delimiter`, `start_configuration`, `chunk_batch_start` og `chunk_batch_finished` under spill og `finish_configuration` under konfigurering | `packet_intercept` feiler med `denied`. Pakkene rammer inn andre pakker eller flytter klienten til en annen tilstand. |
| `pong_response` under status. `keep_alive`, `ping`, `registry_data`, `update_tags` og `update_enabled_features` under konfigurering. `keep_alive`, `ping`, `pong_response`, `respawn`, `player_position`, `set_chunk_cache_center`, `set_chunk_cache_radius`, `forget_level_chunk`, `block_changed_ack`, `set_held_slot`, `player_abilities`, `set_camera`, `commands`, `update_tags`, `game_event`, `mount_screen_open`, `container_close`, `open_sign_editor`, `set_passengers` og `move_vehicle` under spill | Bare ved `PRIORITY_OBSERVE`. `packet_intercept` feiler med `denied` ved andre prioriteter. Serveren bruker pakkene til tidsmåling, venter på svar eller lagrer en kopi av opplysningene den sender. Avbrudd eller endringer ville gitt avvik i verden og dimensjon, spillerens posisjon, synsfelt, valgt plass, evner og kamera, blokkbekreftelser, kommandotreet, Calcites egne skjermbilder og kjøretøyet. Registre, tagger og funksjoner avgjør hvordan klienten leser alle påfølgende register-ID-er. |
| `select_known_packs` og `code_of_conduct` under konfigurering. `set_cursor_item`, `player_info_update`, `set_time`, `map_item_data`, `set_health`, `set_experience`, `container_set_data`, `player_rotation` og `player_look_at` under spill | `packet_cancel` feiler med `denied`. Serveren venter på svar fra klienten eller lagrer opplysningene den sender. |
| `login` under spill | Kan ikke avbrytes. En erstatning må beholde spillerens entitets-ID, listen over verdener i valgfri rekkefølge, typen og ID-en til verdenen spilleren er i, og nåværende og forrige spillmodus. |
| `player_chat` under spill | En avbrutt melding regnes som aldri sendt til den klienten. En erstatning må beholde det som er signert og telt: meldingens plass, avsender, signatur, tekst, tidspunkt, salt og sist sette signaturer. Innholdet som vises i stedet for teksten, filtermasken og chattypen kan endres. |
| `level_chunk_with_light` under spill | Kan ikke avbrytes. En erstatning må beholde chunkkoordinatene, som serveren registrerer som sendt. |
| `resource_pack_push` under konfigurering | Kan ikke avbrytes. En erstatning må beholde pakkens UUID, som klienten bruker i svaret. |
| `open_screen` og `container_set_content` under spill | Kan ikke avbrytes. En erstatning må beholde de to første feltene, beholder-ID-en og deretter menytypen eller tilstands-ID-en. Klienten sender dem tilbake ved hvert klikk. |
| `container_set_slot` under spill | Kan ikke avbrytes. En erstatning må beholde beholder-ID-en, tilstands-ID-en og plassen. |
| `set_player_inventory` og `player_combat_kill` under spill | Kan ikke avbrytes. En erstatning må beholde plassen eller spillerens entitets-ID. |
| `boss_event` under spill | Kan ikke avbrytes. En erstatning må beholde linjens UUID og operasjonen. |
| `set_player_team` og `set_objective` under spill | Kan ikke avbrytes. En erstatning må beholde navnet og metoden. |
| `add_entity` under spill | En erstatning må beholde entitetens ID, UUID og type. |
| `merchant_offers`, `update_recipes`, `recipe_book_add` og `recipe_book_remove` under spill | `packet_replace` feiler med `denied`. Klienten svarer med posisjoner i listene, som serveren leser mot sine egne lister. |

Hvis en erstatning endrer et beskyttet felt, ignoreres den og pakken fortsetter uendret. Serveren logger dette første gang hver krok gjør det.

### Budsjett {#budget}

I hver tick deler pluginens kall for serverpakker et eget budsjett på størrelse med tick-budsjettet (`plugin-tick-budget-ms`). Det er atskilt fra andre kall, slik at krokene ikke kan bruke opp tiden til tick-håndtererne. Det teller CPU-tid med samme grense for faktisk tid som andre budsjetter. Se [Hva budsjettet måler](capabilities-and-budgets.md#what-a-budget-measures). Kallet som overskrider budsjettet, regnes som en kjørefeil. Resten av ticken hoppes pluginens kroker over og pakkene sendes uendret. Serveren logger dette første gang. Uansett hvor mange pakker som sendes i én tick, kan krokene til én plugin høyst forlenge ticken med tick-budsjettet eller grensen for faktisk tid, pluss ett kall. Nok feil (`plugin-fault-limit`, som standard 5 i løpet av 60 sekunder) deaktiverer pluginen og dermed krokene. Hvis et native kall bruker tiden i hostens kall, oppdages overskridelsen først når det returnerer. Se [Hvordan et kall stoppes](capabilities-and-budgets.md#how-a-call-is-stopped).

## Sende pakker {#sending-packets}

`packet_send(connection, state, packet, data)` sender klienten en pakke pluginen har laget. `packet` er ID-en i `state` i denne protokollversjonen, og `data` er innholdet uten lengde og ID. Calcite leser ikke innholdet. Innhold klienten ikke kan lese, kobler derfor fra klienten som andre ugyldige pakker. Pakken sendes sammen med Calcites egne pakker med samme komprimering og kryptering. Tilkoblingens tilordning av register-ID-er gjelder også her. Tre deler når klienten uendret. Det er partikler og lyd i `explode`, blokktilstanden i `add_entity` for en fallende blokk og verdiene i `container_set_data`.

Fra et nettverkskall sendes pakken til samme tilkobling i gjeldende tilstand når kallet returnerer, i rekkefølge med kallets egendefinerte data. Fra en region eller den globale instansen sendes den til en tilkobling i spill via det aktive handlet fra `player_connection`. Et vellykket kall betyr at pakken står i kø. Nettverket sender den ved starten av neste tick eller forkaster den hvis tilkoblingen er borte eller har forlatt spilltilstanden. Fra [servervirkeområdet](calling-the-host.md) venter den ikke på neste tick. Det et slikt kall sender en spiller, altså meldinger, titler, menyer, pakker og egendefinerte data, går ut når kallet er ferdig, i den rekkefølgen kallet ba om det.

| Feil | Når |
| --- | --- |
| `unsupported` | `state` er pålogging. |
| `bad_argument` | `state` har ingen pakke til klienten med den ID-en (håndtrykk og status har ingen her), eller innholdet overstiger 1 MiB. |
| `denied` | Pakken er `bundle_delimiter` eller `start_configuration` under spill eller `finish_configuration` under konfigurering. Disse pakkene endrer hvordan klienten leser det som følger, så bare Calcite sender dem. |
| `wrong_phase` | I nettverkskall samsvarer ikke `state` med tilkoblingens tilstand. Fra en region eller den globale instansen er `state` en annen tilstand enn spill. Gjelder også kall fra en leverandør av mob-KI. |
| `stale_handle` | I et nettverkskall gjelder det en annen tilkobling. Fra en region eller den globale instansen gjelder det handlet for gjeldende tilkobling eller en spiller som har gått ut eller er på vei ut. |
| `bad_handle` | `connection` er ikke et tilkoblingshandle. |
| `budget_exceeded` | Endringene i kø for kallet overstiger 8 MiB. |

### Tegn på et kart {#drawing-on-a-map}

Bruk `calcite.maps` for å sende et rektangel med piksler til én tilkobling. Sending krever `raw_packets` og protokoll 779. `Patch.send` beholder alltid markørene. Det lagrede kartet er uendret. Senere oppdateringer fra serveren kan dekke tegningen. `filled_map(id)` lager en gjenstand for en eksisterende ID. `map_id(ctx, item)` leser den. Hent målestokk og låsestatus med `live_map` i en aktiv instans.

Bruk `send_markers` for å sende bare markører. For å sende pikslene samtidig gir du `markers: list` til `Patch.send_with_markers`. Begge listene erstatter alle markører denne spilleren ser på kartet, også serverens. En tom liste fjerner dem. Senere kartoppdateringer kan erstatte dem igjen. Bruk `live_map_mark` for et lagret merke.

`MarkerKind.named` godtar de 40 nøklene fra grunnspillet som `marker_names()` returnerer som en `List<String>`. Koordinatene `x` og `y` for en `Marker` måles i halve piksler fra midten og går fra -128 til 127. Positiv `x` peker mot høyre og positiv `y` nedover. På hver akse svarer piksel `p` på lerretet til markørkoordinaten `2 * p - 128`. `rotation` går fra 0 til 15 i sekstendeler av en omdreining. Valgfrie `label` er ren tekst. SDK-en godtar opptil 256 markører og til sammen 65 535 byte i modifisert UTF-8 for alle etikettene. Ugyldige verdier gir `bad_argument` før noen del av oppdateringen sendes.

Bruk et eget `Canvas` for hver visning som er forskjellig. `Canvas.new()` starter gjennomsiktig. `Canvas.new(base)` tar 16 384 byte i radrekkefølge. `put` og `fill` viser bakgrunnen når du gir dem `none`. Byteverdiene 0–3 tegner gjennomsiktige piksler, og 248–255 er ugyldige. `draw` kontrollerer hele kilden før bildet beskjæres til koordinatene 0–127. `packed` kombinerer blokkens `map_color` med en nyanse fra 0 til 3. Gi `Palette.from_rgb` dine 244 farger i rekkefølgen til byteverdiene 4–247. `nearest` sjekker høyst 244 farger og returnerer 0 for alfa under 128.

Har du den lyse nyansen av hver grunnfarge, gir du `Palette.from_bases` 61 verdier i formatet `0xRRGGBB` i rekkefølge fra grunnfarge 1 til 61. Da får du alle fire nyansene. For piksler i formatet `0xAARRGGBB` bruker `nearest_argb`, `pack_argb` og `draw_argb` som standard de samme faste RGB-vektene som `nearest` (`ColorMatch.Fixed`). Velg `ColorMatch.RedMean` for å justere vektene for rødt og blått ut fra gjennomsnittlig rødverdi i hvert fargepar. Ved lik avstand vinner den laveste byteverdien.

Selv med mellomlagring kan det å konvertere et detaljert bilde på 128 ganger 128 piksler med mange ulike farger overskride pluginens budsjett for én tick. Konverter bildet i `on_load` hvis du kan beholde resultatet, eller konverter det stripe for stripe over flere ticks.

Begge operasjonene som tar lister, godtar opptil 16 384 piksler. Tegning krever positiv bredde og høyde og nøyaktig én piksel per posisjon i radrekkefølge, også utenfor tegneflaten. Alfa under 128 skjuler bakgrunnen med byteverdien 0. `Palette.argb` og `Patch.argb` eksporterer byteverdiene 0–3 som null og ugjennomsiktige farger med alfa 255. Forhåndsvisningen nedenfor plasserer et ikon på 8 × 8 piksler midt på et helt kart.

```calx
import calcite.{AbiError, LiveCtx, LiveMap, Player}
import calcite.maps.{Canvas, ColorMatch, HIGH, Marker, MarkerKind, Palette, packed, send_markers}

pub fn preview(bases: List<u32>, icon: List<u32>) -> List<u32> ! AbiError {
    let palette = try Palette.from_bases(bases)
    var canvas = try Canvas.new()
    _ = try canvas.draw_argb(60, 60, 8, 8, icon, palette, ColorMatch.RedMean)
    return try canvas.snapshot().argb(palette)
}

pub fn highlight(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    _ = try canvas.fill(60, 60, 8, 8, some(try packed(4, HIGH)))
    let patch = canvas.changes() else return
    try patch.send(ctx, try ctx.player_connection(viewer), id, view.scale, (view.flags & 1) != 0)
    canvas.acknowledge(patch)
}

pub fn guidepost(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    let connection = try ctx.player_connection(viewer)
    let locked = (view.flags & 1) != 0
    let kind = try MarkerKind.named("minecraft:red_x")
    let pins: List<Marker> = [Marker { kind: kind, x: -8, y: 24, rotation: 4, label: some(String("Depot")) }]
    if let patch = canvas.changes() {
        try patch.send_with_markers(ctx, connection, id, view.scale, locked, markers: pins)
        canvas.acknowledge(patch)
    } else {
        try send_markers(ctx, connection, id, view.scale, locked, pins)
    }
}
```

`snapshot()` gir hele visningen. Send den først, også når lerretet har en bakgrunn. `changes()` gir ett rektangel som også inneholder pikslene mellom endringene. Lerretet kjenner ikke pikslene i det lagrede kartet, så uten en bakgrunn er de gjennomsiktige. Kall `acknowledge(patch)` når alle de planlagte sendingene av rektangelet står i kø. Piksler som endres etter `changes()`, venter fortsatt på å bli sendt.

Et lerret blir bare liggende i minnet i en aktiv instans eller i en `Global` i en Wasm-plugin. Minnet til en vanlig native plugin tømmes etter hvert kall. Bygg lerretet på nytt der og send `snapshot()`.

## Kanaler for egendefinerte data {#custom-payload-channels}

`channel_register(channel, states)` registrerer en kanal ved innlasting. Den er åpen i protokolltilstandene angitt i `states` med én bit per tilstand, som `1u32 << PROTOCOL_STATE_LOGIN`, `PROTOCOL_STATE_CONFIGURATION` eller `PROTOCOL_STATE_PLAY`. Calcite annonserer åpne kanaler under konfigurering og spill til hver klient i `minecraft:register` når den går inn i tilstanden. Calcite lagrer kanalene hver klient annonserer, opptil 256 kanaler på høyst 128 byte hver.

Data klienten sender på pluginens kanal i en tilstand der kanalen er åpen, kommer som et `CALL_KIND_MESSAGE`-kall i nettverkets virkeområde med dataene som inndata. Mens pluginens egen konfigurasjonsoppgave kjører, går de i stedet til oppgaven (se nedenfor). Data på kanaler ingen har registrert, forkastes som i vanilla.

Ved innlogging sender serveren data som en forespørsel. Hvis klienten avslår, får du `NetPayload.LoginDeclined`. Et svar gir `NetPayload.LoginReply` selv om det inneholder null byte. Begge har med kanalnavnet.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `channel_register(channel, states)` | Registrerer en kanal ved innlasting. Navn uten navnerom får `minecraft:`. Gjentatt registrering av samme kanal med samme tilstander har ingen virkning. | `bad_argument` ved ugyldig ID med navnerom, ingen tilstander eller en annen tilstand enn pålogging, konfigurering eller spill. `conflict` for en annen plugins kanal, samme kanal med andre tilstander, `minecraft:register`, `minecraft:unregister`, `minecraft:brand` og `velocity:player_info`. `wrong_phase` etter innlasting. |
| `custom_payload_channel()` | Les hele kanalnavnet til den innkommende meldingen. Tallet som angir målet og bytene er uendret. | `wrong_phase` utenfor nettverksmeldinger på pluginens egen kanal. |
| `net_payload_kind()` | Skiller mellom start og svar på en oppgave, svar ved innlogging og meldinger under konfigurasjon eller spill uten å endre inndataene. | `wrong_phase` utenfor en oppgave eller melding for denne pluginen. |
| `custom_payload_send(connection, channel, payload)` | Sender data på en av pluginens kanaler. I et nettverkskall sendes dataene når kallet returnerer. | `bad_argument` ved mer enn 1 MiB. `not_found` for en uregistrert kanal. `denied` for en annen plugins kanal. I et nettverkskall gir en kanal som er lukket i gjeldende tilstand, `wrong_phase` og en annen tilkobling gir `stale_handle`. |
| `connection_player(connection)` | Spilleren på gjeldende tilkobling under spill, for eksempel den som sendte dataene. | `wrong_phase` utenfor spill. `stale_handle` for en annen tilkobling. |
| `channel_open(channel)` | Åpner en kanal i spill når som helst, slik Bukkits pluginmeldinger gjør. Så mange plugins som helst kan ha den samme åpen. Klientene får vite om den, og det de sender, utløser `"client_payload"` i spillerens region. En plugin som deaktiveres eller lastes på nytt, gir slipp på kanalene sine. | `bad_argument` for et navn som ikke er en ID. `conflict` for en kanal en plugin registrerte ved innlasting, `minecraft:register`, `minecraft:unregister` og `velocity:player_info`. |
| `channel_close(channel)` | Gir slipp på en kanal pluginen åpnet. Klientene får vite det når ingen har den åpen lenger. En fra `channel_open_quietly` forsvinner uten at noen får beskjed. | Som `channel_open`. |
| `channel_open_quietly(channel, at_join)` | Åpner en kanal som `channel_open`, men klientene får bare vite om den slik Paper gjør det, for en plugin som følger Paper. Ingen får beskjed når den åpnes eller lukkes. Med `at_join` får hver klient vite om den når den blir med: i én `minecraft:register` rett etter merkenavnet i konfigurasjonen og i én rett etter innloggingen i spill, med en NUL-byte etter hver ID. Uten får ingen klient vite om den. | Som `channel_open`. |
| `player_send_payload(player, channel, payload)` | Sender en spiller innhold på en kanal pluginen åpnet, når kallet er over. Det forkastes hvis klienten ikke har meldt fra om kanalen. | `bad_argument` over 1 MiB. `stale_handle` for en spiller som har gått. |

Fra en region eller den globale instansen betyr et vellykket kall at dataene står i kø. Nettverket sender dem etter kallet eller forkaster dem hvis tilkoblingen er borte, kanalen er lukket i gjeldende tilstand eller klienten ikke har annonsert kanalen under spill. Kallene krever tilkoblingens aktive handle, som `player_connection` gir for en pålogget spiller. Handlet for gjeldende tilkobling gir `stale_handle` her.

Et nettverkskall har ikke tilgang til verdenen. For å bruke dataene i spillet henter håndtereren avsenderen med `connection_player` og sender en melding til spillerens region med `message_send`. Se [Oppgaver og meldinger](tasks-and-messages.md). Meldingen sendes bare hvis kallet lykkes, og regionen mottar den ved neste barriere. Bruk NBT-dataene og kanalen til en `@message`-struktur som i `ctx.message_send(MESSAGE_TARGET_PLAYER, player.raw, M.channel(), to_bytes(m.to_nbt()), 0)`.

### Lese og skrive felt {#reading-and-writing-fields}

`calcite.payloads` leser og skriver feltene i dataene slik `FriendlyByteBuf` i Minecraft (`PacketByteBuf` med navnene fra Yarn) gjør, så en plugin kan snakke med klientdelen av en mod. Bruk feltene i samme rekkefølge som i modens kodek.

```calx
import calcite.{AbiError}
import calcite.payloads.{PayloadReader, PayloadWriter}

// Reads what the client's mod sent: a mode, a name and a list of numbers.
fn read_settings(data: own List<u8>) -> (i32, String, List<i32>) ! AbiError {
    var r = PayloadReader.new(data)
    let mode = try r.var_int()
    let name = try r.text(64)
    var numbers = List<i32>()
    for _ in 0..try r.count() {
        numbers.push(try r.var_int())
    }
    try r.finish()
    return (mode, name, numbers)
}

// Makes the answer: whether it was accepted, and why.
fn answer(accepted: bool, why: String) -> List<u8> ! AbiError {
    var w = PayloadWriter.new()
    w.bool(accepted)
    try w.text(why)
    return w.bytes
}
```

Et felt som mangler eller er ugyldig, gir `bad_layout`, og tekst som ikke er UTF-8, gir `bad_utf8`. En klient kan sende hva som helst, så fang opp disse feilene i behandleren, forkast dataene og returner 0. En negativ status regnes som en krasj, og for mange krasj slår av pluginen. `count` avviser en liste som er lengre enn de gjenværende bytene har plass til. Oppgi det minste antallet byte et element bruker, for eksempel `count(8)` for long-verdier. `finish` feiler hvis det er byte igjen. De rå dataene i senere kall til en konfigurasjonsoppgave starter med navnet på kanalen, som `text` leser. `NetPayload.TaskReply` har allerede skilt kanalen fra innholdet. Det finnes ingen lesing av gjenstandsstabler, tekstkomponenter eller registeroppføringer her.

Les en navnløs NBT-tagg med `try r.nbt()` og skriv den med `try w.nbt(value)`. Verdien har typen `std.nbt.Tag?`, og `none` er en enkelt null. I moden tar `FriendlyByteBuf.readNbt()` bare imot en sammensatt tagg eller `none`, mens `ByteBufCodecs.TAG` tar imot alle tagger, men ikke `none`. Hvert felt tillater 65536 byte, 4096 tagger og 32 nivåer med beholdere, inkludert omslagene i blandede lister. Hvis en tagg er ugyldig eller går over disse grensene, feiler `r.nbt()` med `bad_layout`, og leseren blir stående der den var. Hvis en tagg ikke kan skrives, feiler `w.nbt` med `bad_argument` uten at noe legges til.

## Konfigurasjonsoppgaver {#configuration-tasks}

`config_task_register(name)` registrerer en oppgave ved innlasting. Ved innlogging kjører tilkoblingen alle oppgavene i registreringsrekkefølge etter at registrene er synkronisert, og venter på at hver oppgave blir ferdig.

Du kan gjenta én oppgave for en spiller som allerede er i spill, ved å kalle `player_reconfigure(player, task)` fra spillerens region eller serverens virkeområde med både `player_admin` og `modded_clients`. Bruk en oppgave som pluginen din registrerte. Et vellykket kall legger forespørselen i kø, og oppgavens eget kall viser at den ble utført. En opptatt spiller gir `conflict`: en som sover, har en meny åpen, har gjenstander på markøren eller i håndverksrutene, eller nettopp har koblet til eller teleportert. Spør igjen litt senere. En klient som en plugin oversetter, eller som kom gjennom en gateway, gir `unsupported`, og det gjør også alle forespørsler mens serveren tar opp eller spiller av. Tickbarrieren kan fortsatt forkaste en forespørsel hvis spilleren ble opptatt i samme tick, en annen plugin spurte først, eller serveren stopper, starter på nytt eller bytter registre.

Spilleren blir i verden, og andre kan koble seg til. Når klienten har bekreftet byttet og synkronisert registrene, kjøres bare den valgte oppgaven. Bruk `connection_state_write` og `connection_state_read` for å huske en tidligere kjøring. Svar med `config_task_finish` i oppgavens tilbakekall. Godkjenning starter det siste håndtrykket med klienten. Spilleren kobles fra ved avslag eller feil, hvis eierens programtillegg deaktiveres eller erstattes, eller hvis hele utvekslingen tar mer enn 30 sekunder. De vanlige fristene for klientens bekreftelser gjelder fortsatt. I mellomtiden kan spilleren ikke gjøre noe, men fortsatt ta skade, så velg et trygt øyeblikk.

En oppgave starter som et `CALL_KIND_CONFIG_TASK`-kall i nettverkets virkeområde med oppgavens handle som mål. Inndataene er kanalene klienten har annonsert så langt, atskilt med NUL-byte. Oppgaven kan fullføres i det kallet eller vente på klienten. Mens den venter, kommer hver sending fra klienten på en av pluginens kanaler til oppgaven som et nytt kall. Inndataene er kanalnavnet som en protokollstreng (lengden som VarInt og deretter UTF-8) etterfulgt av dataene.

Hvis oppgaven ikke fullføres innen 30 sekunder eller pluginen deaktiveres mens oppgaven venter, kobles klienten fra med standardmeldingen i vanilla om inkompatibel klient.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `config_task_register(name)` | Registrerer en oppgave ved innlasting og returnerer handlet. Navn uten navnerom får pluginens ID som navnerom. | `bad_argument` ved navn i et annet navnerom eller ugyldig ID. `conflict` hvis navnet er i bruk. `wrong_phase` etter innlasting. |
| `config_task_finish(connection, task, accept, reason)` | Fullfører oppgaven for tilkoblingen. `accept` lar konfigureringen gå videre til neste oppgave. Ellers kobles klienten fra med `reason`, en NBT-tekstkomponent, eller standardmeldingen i vanilla om inkompatibel klient hvis `reason` er tom. | `bad_handle` hvis `connection` eller `task` er et handle av feil type. `wrong_phase` utenfor oppgavens eget kall, for andre oppgaver enn den kallet gjelder eller ved ny fullføring i samme kall. `stale_handle` for en annen tilkobling. `budget_exceeded` når endringene i kø for kallet overstiger 8 MiB. |

## Tilordning av register-ID-er {#registry-remapping}

En klient med mods som legger til registeroppføringer, kan nummerere dem annerledes enn serveren. `registry_remap(connection, registry, mapping)` forteller Calcite hvordan klienten på den tilkoblingen nummererer ett register. Deretter oversettes ID-ene serveren sender til klienten. `mapping` er par av `u32`-verdier i little-endian-format med serverens ID først og deretter klientens. ID-er som ikke er oppført, sendes uendret. En tom tilordning fjerner tilkoblingens tilordning for registeret. Når en konfigurasjonsoppgave tilordner et register som har tagger, får klienten taggene én gang til når oppgavene er ferdige, med pluginenes egne blokker hvis den nå kjenner dem.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `registry_remap(connection, registry, mapping)` | Tilordner nye nettverks-ID-er i et register for én tilkobling. Fungerer i alle nettverkskall unntatt pakkekall. | `bad_argument` for et ukjent register, en lengde som ikke er delelig med 8, en gjentatt server-ID, to server-ID-er tilordnet samme klient-ID, en klient-ID utenfor området eller et datadrevet register der parene ikke bytter ID-er seg imellom. For blokker gis også `bad_argument` for en ID som ikke viser til en blokk, en annen blokk enn luft tilordnet luft (0) eller en blokk tilordnet en med et annet antall tilstander, med mindre blokkene bytter ID-er i en syklus. `wrong_phase` i et pakkekall. `stale_handle` for en annen tilkobling. |
| `registry_remap_fallback(connection, registry, mapping)` | Setter en utgående mange-til-en-reservetilordning for én tilkobling (for eksempel nyere blokktilstander til stein). Krever `raw_packets`. For `block` er parene `(server_block_state_id, client_block_state_id)`; for andre registre `(server_id, client_id)`. Tomt fjerner den. | `bad_argument` for et ukjent register, en lengde som ikke er delelig med 8, en gjentatt server-ID eller en klient-ID utenfor området. `stale_handle` for en annen tilkobling. |

## Datapack-registre {#data-pack-registries}

En mod kan legge til et eget datapack-register som serveren sender til alle klienter, slik vanilla gjør med biomer og enchantments. På Fabric og NeoForge er det et register moden synkroniserer. En slik klient venter å få registeret fra enhver server, og feiler på den første ID-en den slår opp i et register den aldri fikk. `pack_registry_send(connection, registry, folder)` sender det fra datapackene som er slått på, også fra pluginens egen [`data`-mappe](packaging.md). Kall den i en konfigurasjonsoppgave, for en klient med kanaler som viser at den har moden.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `pack_registry_send(connection, registry, folder)` | Sender registeret `registry`, for eksempel `mymod:gem_type`, når kallet er ferdig, i rekkefølge med de egendefinerte dataene fra kallet. Oppføringene er `.json`-filene i `data/<namespace>/<folder>/` og mappene under den. Å kalle den igjen for samme register i samme konfigurasjon gjør ingenting. | `bad_argument` for et register eller en mappe som ikke kan være et navn. `denied` for et register serveren sender selv. `wrong_phase` utenfor konfigurasjonen. `stale_handle` for en annen tilkobling. `budget_exceeded` når endringene kallet har i kø, går over 8 MiB. |

ID-en til en oppføring er `<namespace>:<path>`, uten mappen og `.json`. Når flere pakker har samme fil, gjelder den siste pakkens. Oppføringene er sortert etter ID, og klienten nummererer dem i samme rekkefølge. Hver av dem er JSON-en i filen som NBT: heltall i den minste typen som rommer dem, `true` og `false` som byte, og uten felter som er null. Kodeken til en mod leser dette slik den ville lest filen. En fil som ikke er JSON, har null i en liste eller er over 1 MiB, utelates, og serverloggen forteller hvorfor. Et register uten filer sendes tomt.

Serveren leser filene for den første klienten og på nytt ved hver `/reload`. Klienter som er tilkoblet, beholder det de fikk, til de går gjennom konfigurasjonen igjen.

## Protokolloversettelse og tilkoblingstilstand {#protocol-translation-and-connection-state}

En plugin for protokolloversettelse kan overta en tilkobling under handshake-pakkekallet med `connection_translate(connection, client_protocol, flags)` (krever `raw_packets`). Etter overtakelse:

- Hver innkommende ramme i status, login, configuration og play kommer som et `CALL_KIND_FRAME`-kall før Calcite dekoder den, og hver utgående ramme fra Calcite kommer som et `CALL_KIND_FRAME`-kall etter koding (inkludert kun-observasjon-pakker og tilstandsoverganger).
- `target` pakker `state = target & 0xFF`, `direction = (target >> 8) & 0xFF` (`FrameDirection`: 0 mot server, 1 mot klient, 2 lukket, 3 godkjent; `closed`-kall er skrivebeskyttet) og `packet_id = target >> 16`. Hvis et `CALL_KIND_FRAME`-kall feiler, feiler Calcite lukket og kobler fra klienten.
- `packet_read()` leser pakkekroppen, `packet_cancel()` forkaster rammen, `packet_replace(data)` bytter kroppen med samme ID, `frame_replace(packet, data)` bytter både ID og kropp, og `frame_emit(connection, direction, packet, data)` sender ekstra rammer i begge retninger (også fra globalt omfang).
- En oversetter som tar over tilkoblingen med `TRANSLATE_FLAG_BATCH_FRAMES`, får pakkene til klienten i play samlet (underversjon 181): når ticken slutter, eller før det der noe må komme etter dem, som en pakke fra klienten. Ett kall kan svare på mange. `frame_next()` går videre til neste pakke og returnerer målet dens, og det kallet gjorde før det, blir stående som svaret på pakken før. Den returnerer 0 når det ikke er flere igjen, og når en tidel av tiden et kall har, er brukt, så resten kommer i et eget kall. Calx-pluginer sender rammer via `calcite.abi.connection_frames`, som gjør dette for en `ConnectionFrames`-håndterer. Det et kall gjør utenom svaret, gjelder senere enn uten valget. `registry_remap` og `packet_intercept_for` virker ikke på pakkene som alt venter, det `packet_send` sender, går bak dem, og andre kall leser det `connection_state_write` lagrer, først når de er levert. En eldre server svarer `bad_argument` på valget, så sjekk `abi_version()` før du bruker det.
- Utledning av X25519-sesjonsnøkler i online-modus bruker klientens opprinnelige handshake-protokoll (eller verdien satt med `connection_translate` / `connection_protocol_set`), slik at 26.4 (778)-klienter kan koble til i online-modus etter omskriving av handshake.
- Under login-`CALL_KIND_FRAME`-kall (unntatt `closed` og `accepted`) kan en oversetter-plugin starte `async_http`- og `async_sql`-operasjoner. Med `TRANSLATE_FLAG_OWN_LOGIN` overlates hele login-utvekslingen til pluginen: Calcite videresender login-rammer til `CALL_KIND_FRAME` og lar pluginen styre `connection_set_encryption`, `connection_set_compression` (utført i nøyaktig kallrekkefølge med `frame_emit`) og `connection_login_complete`.
- Kombiner `TRANSLATE_FLAG_OWN_LOGIN` og `TRANSLATE_FLAG_NOTIFY_ACCEPTED` for å vente med innloggingssvaret. Etter `connection_login_complete`, alle kontroller og eventuell venting på en tidligere økt får pluginen ett kall med `FRAME_DIRECTION_ACCEPTED` i innloggingsfasen, med pakke-ID null. Les den endelige profilen med `packet_read()` (navnløs NBT med `name`, `uuid` som fire heltall og eventuelle `properties`). Send svaret med `clientbound` `frame_emit` før konfigurasjon eller venting på bekreftelse. Varselet har ingen underliggende pakke (`serverbound` `frame_emit`, `packet_cancel`, `packet_replace` og `frame_replace` gir `wrong_phase`) og uteblir ved avslag eller avbrutt innlogging.
- For utgitte versjoner fra 1.8 til og med 26.3 kan oversetteren velge `TRANSLATE_FLAG_LEGACY_LOGIN` ved innlogging. Protokollen må stemme med klientens opprinnelige håndtrykk. I nettmodus tar Calcite seg av nøkkelutvekslingen, krypteringen og øktkontrollen. Send begge `key`-pakkene uendret. Fra 1.19 til og med 1.19.2 leser Calcite nøkkelopplysningene før `hello` oversettes og kontrollerer signerte utfordringer og sertifikater. Oversetteren håndterer fortsatt komprimering og tilpasser svaret ved godkjent innlogging. Dette valget kan ikke kombineres med `own_login`. Med `velocity-forwarding=true` er det ingen nøkkelutveksling. Calcite spør proxyen om spilleren med en `custom_query` på `velocity:player_info`, som for en vanlig klient, så send den og svaret uendret videre. Klienter fra før 1.13 har ikke denne pakken og blir avvist ved håndtrykket.
- Med `TRANSLATE_FLAG_RESUME` forblir spilleren tilkoblet gjennom en hot restart (underversjon 21). Den gamle pluginen fortsetter å oversette til den nye prosessen tar over, også etter `on_unload`. Den nye prosessen viser så klientens opprinnelige håndtrykk til sine egne plugins, og den som gjør krav på tilkoblingen med dette valget, tar over. De første rammene går til klienten i `play` og fjerner bosslinjene (`boss_event`) og spillerlisten (`player_info_remove`), og så kommer `start_configuration`. Alt pluginen vet om det som var før, er det pluginen med samme ID sist lagret med `connection_state_write` i den gamle prosessen: `connection_state_read` gir det fra og med `handshake`-kallet. Det kan komme fra en annen versjon av pluginen. Så følger konfigurasjon, `login` og verdenen som for en spiller som kobler til. For en klient fra før 1.20.2, som ikke har noen konfigurasjon, svarer pluginen selv på `start_configuration` og det som følger, og må få klienten til å begynne på nytt ved den nye `login`. Hvis ingen plugin gjør krav på tilkoblingen, blir den lukket. Uten valget får spilleren beskjed om å koble til igjen når serveren fryser. Et krasj lukker en tilkobling som en plugin har gjort krav på, uansett, og spilleren kan koble til igjen.
- `connection_state_read` og `connection_state_write` lagrer opptil 256 KiB privat plugintilstand per tilkobling mellom kall (frigjøres ved frakobling), `connection_info` returnerer tilkoblings- og serverprotokollmetadata (inkludert tilkoblingens aktive handle), `connection_mods` returnerer moddene klienten sier den har, `connection_disconnect` sender en tilstandstilpasset frakoblingspakke (inkludert egendefinerte avslag i handshake), `config_read` fungerer i net-omfang, og `status_ping` kan endre feltet `protocol`.
- Noen eldre klienter, som 1.8, overlater til serveren å flytte det de rir på, mens en nåværende klient flytter det selv og sender `move_vehicle`. `connection_server_steers(connection, true)` lar Calcite gjøre det for en overtatt tilkobling: hesten, kamelen, grisen, strideren, nautilusen, den glade ghasten, båten eller flåten spilleren styrer, flyttes etter tastene i den siste `player_input`, blikket og ridehoppene (`player_command`), slik en nåværende klient ville ha flyttet den. Spilleren får bevegelsene som alle andre som ser den, og `move_vehicle` fra spilleren ignoreres for den. Kall den i play, for eksempel fra rammen til clientbound `login`. Den er av til den settes, og beholdes til den settes igjen eller tilkoblingen lukkes. Ingen andre tilkoblinger påvirkes.
- `connection_clicks_by_item(connection, true)` er for en overtatt klient som ikke kan beskrive komponentene på items slik serveren gjør. En `container_click` sier hva klienten har i hver plass den endret, og Calcite sender hver plass som er forskjellig på nytt. Med dette på sammenlignes en stabel i et klikk uten komponenter, verken satt eller fjernet, bare på item og antall, så en enchantet eller navngitt stabel ikke sendes på nytt etter hvert klikk. Send hashene til komponentene videre der de stemmer, og utelat alle der de ikke kan det: en stabel med noen sammenlignes fortsatt i sin helhet. Serveren flytter uansett sine egne stabler, og et klikk med en gammel tilstands-ID får fortsatt hele menyen tilbake. Kall den i play. Den er av til den settes, og beholdes til den settes igjen eller tilkoblingen lukkes.
- `connection_use_once(connection, true)` er for en overtatt klient som får vist en annen blokk eller et annet item i stedet for noe den ikke kjenner. Ett klikk er opptil fire bruk: hovedhånden på blokken eller entiteten, hovedhånden alene, og så den andre hånden på samme måte. En klient på serverens versjon stopper ved den første som blir tatt imot. En eldre klient som tror at ingenting skjedde, går videre, så en perle lagt i en dekorert krukke følges av en som kastes, og en vokskake som vokset kobber følges av fakkelen i den andre hånden. Med dette på gjør brukene bak den som ble tatt imot ingenting, og klienten får inventaret sitt og de klikkede blokkene på nytt. Mens en meny er åpen, kommer plassen til den andre hånden som `set_player_inventory`. Ble ingenting tatt imot, er det neste bruk sin tur. Send alt videre slik klienten sender det, også bevegelser og slutten på hver tick: alt annet enn en armbevegelse eller et svar til serveren avslutter klikket, og det gjør også mer enn én tick, eller mer enn 10 når det ikke engang kom en armbevegelse bak en bruk på en blokk eller en entitet og pluginen din er bygd for API 1.179 eller nyere. Det eneste unntaket er en bevegelse som bare gjentar posisjonen, eller som oppgir en hvilken som helst mens spilleren sitter i eller på noe, rett før en `use_item`, slik klienter fra 1.17 til 1.20.6 sender. Utelater du en armbevegelse, send en `client_tick_end` i stedet på samme plass, for det er den som forteller at klientens eget spill tok imot klikket. Kall den i play. Den er av til den settes, og beholdes til den settes igjen eller tilkoblingen lukkes.
- `connection_loads_pack(connection, on)` er for en overtatt klient som laster en ressurspakke Calcite ikke tilbyr selv. Et spill til og med 1.12.2 står stille mens det laster den, og svarer ikke på keep-alive. Slå den på når klienten sier at den tar imot ressurspakken, og en gang til når den sier at den har lastet den ned. Da kan den la være å svare så lenge `resource-pack-load-seconds` sier. Slå den av så snart den svarer igjen. For ressurspakker Calcite tilbyr slike spill, trengs det ikke.
- `connection_resend(connection)` er for en overtatt klient som får se de samme blokkene og tingene annerledes fra nå av, for eksempel når den har tatt imot en resource pack mens spilleren var inne. Calcite sender den chunkene den har én gang til, nærmeste først, i det tempoet den tar imot dem, og etter dem den ennå ikke har fått. Hver kommer som en frame som alle andre, så oversett den slik det skal være nå. Klienten beholder chunkene sine imens, og det som endrer og beveger seg i dem, sendes som før, så til en chunk kommer, kan klienten se blokker i den som er oversatt på begge måter. Tingene i inventaret og i en meny den har åpen, går med en gang. Enheter sendes ikke på nytt. Kall den i play, én gang for hver endring, siden et kall mens noen fortsatt gjenstår, begynner forfra.
- `connection_resend_chunk(connection, chunk_x, chunk_z)` er for en overtatt klient som er bedre tjent med en hel chunk enn med listen over det som endret seg i den. Et spill til og med 1.13.2 regner ut lyset for hver blokk i en `section_blocks_update` selv, så et stort gulv høyt over bakken får det til å stå stille i flere sekunder, mens en chunk har lyset med seg. Avbryt endringen, kall denne, og oversett chunken når den kommer, som oftest innen noen få ticks, siden den venter på lyset av det som endret seg før kallet. Den inneholder alt som har endret seg til den sendes.
- `connection_resend_light(connection, chunk_x, chunk_z, lowest_section, highest_section)` er for en overtatt klient som får se en annen blokk i stedet for en den ikke kjenner. En klient regner selv ut lyset rundt en blokk som endrer seg, så en lampe som vises som en blokk uten lys, forblir mørk til chunken kommer på nytt. Kall denne når du oversetter en slik endring, for hver chunk lyset når, også de ved siden av, med seksjonene lyset når, så får klienten en `light_update` med serverens lys så snart det er regnet ut, som oftest i neste tick. Det er ingenting å avbryte.
- Med `TRANSLATE_FLAG_CONNECTION_HEAP` (bare native Calx-SDK-plugins; andre kjøremiljøer og C-plugins uten `calcite_sdk_frame_root` får `unsupported`) kjøres `CALL_KIND_FRAME`-kall for hver overtatt tilkobling i en vedvarende heap per tilkobling begrenset av pluginens `heap-mb`-budsjett. Send rammer via `calcite.abi.connection_frame` med en `ConnectionFrames`-håndterer: SDK-et oppretter håndtereren på første ramme, gjenbruker den mellom rammer og frigjør tilkoblingens heap ved lukking, feil eller avlasting eller deaktivering av pluginen. Lukking av en tilkobling som aldri kjørte en ramme, allokerer ikke en tilkoblingsheap. Så mange vedvarende tilkoblingsheaper kan være aktive samtidig på hele serveren som spillporten slipper inn tilkoblinger, `max-players` + 256, men høyst 768, slik at verdensgenerering og andre plugins har noen igjen; overskytende tilkoblinger feiler lukket med en advarsel i loggen uten å telle som feil eller deaktivere pluginen. Den første logges med en gang, og de som kommer det neste minuttet, samles i én linje med antallet.

Serversiden av en mod med egne blokker, menyer og payloads trenger som regel en [live-instans](live-instance.md#clients-with-the-mod), som også får det klientene sender på alle kanaler i pluginens navnerom.

Se [nettverk](api/net.md).
