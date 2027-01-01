---
title: Råa paket och moddade klienter
description: Fånga upp paketen som en klient skickar och får, kanaler för egna payloads, konfigurationsuppgifter och ommappning av register för moddade klienter.
---

# Råa paket och moddade klienter

De här anropen arbetar med en klients anslutning före och utanför ticken: paketen som en klient skickar och de som den får, egna payloads, konfigurationsuppgifter som körs innan en spelare ansluter, och id:na som en klient får. Serverportar av klientmoddar använder dem för att upptäcka en mod, kontrollera dess version och synka dess register. Anrop för råa paket namnger paket efter deras nummer i en protokollversion, så en plugin som använder dem är låst till den versionen. Med ingenting registrerat beter sig nätverket exakt som vanillas.

## Exempel {#example}

En klient som anmäler `hello_mod:version` måste skicka tillbaka serverns versionsbyte på samma kanal. Övriga klienter kan ansluta direkt.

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

Pluginen begär `modded_clients` i `plugin.toml`. Med `require-trusted-plugins=true` måste operatören också bevilja den i `plugins/capabilities.toml`.

Skicka de ursprungliga byten från `Part.part_call` till `NetPayload.from_input(ctx, data)` eller läs dem från värden med `NetPayload.read(ctx)`. Samma byteföljd kan vara en kanallista eller ett svar. Använd bara `current_connection()` under nätverksanropet.

## Nätomfånget {#the-net-scope}

Anrop för paket, konfigurationsuppgifter och egna payloads körs i nätomfånget, med en `NetCtx`, på nätverkstråden medan den hanterar anslutningen. De ligger utanför varje region: ett anrop vars referens inte listar nätomfånget, som varje block- eller inventarieanrop, misslyckas med `wrong_scope`. Spelaruppslag fungerar, mot spelarna som är inloggade vid tickens start.

Ett paketanrop från en plugin med `whole_world` kan också läsa entiteterna i alla världar: `entity_by_uuid`, `entity_snapshot`, `entity_world`, `entity_body`, `entity_attribute`, `entity_nbt_read`, `world_entities`, `player_entity`, och `entity_act` med `get_data`, `get_state` eller `get_synced`. För alla andra plugins misslyckas de med `wrong_scope`. Anropet läser en entitet som den är när anropet körs, men ögonblicksbilden av en spelare är från tickens start. Det kan inte ändra något. För att varje entitet ska vara på sin plats då väntar ett paket som servern skickar i speltillståndet, om en sådan plugin fångar upp det, tills servern nästa gång tömmer sina anslutningar, i samma tick. Allt som skickas till anslutningen efter det väntar bakom det. Entiteten kan ha ändrats sedan paketet skapades, eller vara borta.

I ett nätanrop namnger handtaget `Connection { raw: 0x0900000000000000 }` anslutningen som anropet gäller. Dess eget aktiva handtag fungerar också. Varje annan anslutning misslyckas med `stale_handle`.

Ersättningar, sändningar, slutförda uppgifter och ommappningar samlas under anropet och tillämpas på anslutningen när det returnerar. Om anropet returnerar en negativ status eller kraschar tillämpas inga av dem, och en konfigurationsuppgifts klient nekas.

Ett nätanrop körs för varje paket som dess klient skickar. Det körs på pluginens budget för klienter i stället för dess tickbudget, och är en krasch bara om det ensamt överskrider tickbudgeten. Dess tid räknas mot det som den klienten får ta i ticken, och när klientens anrop passerar det väntar dess andra paket, i ordning, på en senare tick: se [Flöden](events.md#floods). Ett anrop för ett paket som servern skickar har en egen [budget](#budget).

## Behörigheter och features {#capabilities-and-features}

| Anrop | Behörighet | Feature |
| --- | --- | --- |
| `packet_intercept`, `packet_intercept_for`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace` | `raw_packets` | `raw_packets` |
| `channel_register`, `channel_open`, `channel_close`, `player_send_payload`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `net_payload_kind`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `player_reconfigure` | `player_admin`, `modded_clients` | `modded_clients` |

`connection_player` kräver ingen behörighet. [Referensen](api/net.md) anger behörigheten för varje anslutnings- och ramanrop som en protokollöversättare använder.

Med `require-trusted-plugins=true` beviljas ingen av behörigheterna på begäran. Ett anrop utan sin behörighet misslyckas med `missing_capability`. Värden erbjuder featuren `raw_packets` bara till en plugin vars `plugin.toml` listar protokollen den är byggd för, så utan den listan misslyckas anropen för råa paket med `unsupported`.

## Paket-id:n och protokollversioner {#packet-ids-and-protocol-versions}

Ett paket-id är paketets nummer i dess protokolltillstånds paketlista, och numren flyttas mellan Minecraft-versioner: samma id namnger ett annat paket i en annan version. Calcite talar protokoll 779, Minecraft 26.4.1. En plugin som läser, ersätter eller bygger paket listar protokollen som den hanterar:

```toml
protocol = [779]
```

Värden kontrollerar den listan vid laddningen: en plugin vars lista inte innehåller 779 nekas och laddas inte. En plugin utan lista laddas, men utan featuren `raw_packets`. Kanaler, konfigurationsuppgifter och ommappning av register namnger saker via id med namnrymd, så de behöver ingen `protocol`-lista och fortsätter att fungera över versioner.

## Fånga upp paket {#intercepting-packets}

`packet_intercept(state, direction, packet, priority)` prenumererar vid laddningen på en typ av paket, i ett protokolltillstånd: handskakningen (`PROTOCOL_STATE_HANDSHAKE` och paket 0, vars id är detsamma i varje version), eller ett paket som en klient skickar eller får i status, konfiguration eller spel, efter dess id i den här protokollversionen. Inloggning, där inloggningens paket finns, misslyckas med `unsupported`. Paketen som servern skickar finns under [Paket som servern skickar](#packets-the-server-sends). Vissa paket som en klient skickar förblir Calcites:

| Paket | Att fånga upp dem |
| --- | --- |
| Konfigurationens `finish_configuration` och spelets `configuration_acknowledged` | Misslyckas med `denied`. De flyttar klienten till ett annat tillstånd, vilket ändrar hur resten av det som den skickar läses. |
| `keep_alive` och `pong` i konfiguration och spel, och `ping_request` i status och spel | Fungerar bara med `PRIORITY_OBSERVE`, och misslyckas med `denied` med alla andra prioriteter. Servern tar tid på anslutningen med dem. |

Varje paket som en klient skickar går till varje uppfångning av dess typ som ett `CALL_KIND_PACKET`-anrop i nätomfånget, vars mål är prenumerationen. Anropen körs på nätverkstråden, i den ordning som klienten skickade sina paket, innan Calcite läser paketet, och i samma ordning hur många regionarbetare servern än kör. De körs efter prioritet, sedan i pluginernas laddningsordning, och var och en ser paketet som den föregående lämnade det. Ett avbrott kastar paketet: Calcite läser det aldrig, och ingen uppfångning efteråt ser det. En uppfångning med `PRIORITY_OBSERVE` ser paketet men kan inte ändra det. Det som ett anrop skickar går ut när det returnerar, innan Calcite svarar på paketet.

En ersättning av ett paket som en klient skickar måste läsas som exakt ett paket av dess typ, som Calcite läser det. En som inte gör det ignoreras, paketet går vidare som det var, och serverloggen säger det första gången varje uppfångning gör det. Ett spelpaket som Calcite inte läser ännu tar vilken kropp som helst.

Ersättningar i spelet passerar också de vanliga codec-kontrollerna för paketet, inklusive de för behållarklick och stackar i det kreativa inventariet. Senare uppfångningar ser den senast godtagna kroppen.

För handskakningen delar Calcite sedan upp värdnamnet vid NUL-bytes, där Forge- och NeoForge-klienter lägger till markörer som `FML3`, och tar bort anslutningsegenskaperna som klienter från och med 26.4 sätter efter ett `?`. `connection_info` ger resten som `host`, och värden som spelaren skrev in som `typed_host`. `packet_read` ger värdnamnet som klienten skickade det. En klient kan skicka vilket namn som helst, så använd det inte för att avgöra vem som får gå med. Velocitys moderna vidarebefordran kommer senare, i inloggningen, och de här anropen rör den inte.

Uppfångningar av det som en klient skickar körs på pluginens budget för klienter, som varje nätanrop för en klient gör. Deras tid räknas mot det som deras klient får ta i ticken, så en långsam uppfångning får den klientens senare paket att vänta på en senare tick, fortfarande i den ordning den skickade dem, och lämnar andra klienters paket i fred.

Om en plugin fångar upp handskakningar kör Calcite uppfångningskedjan för högst 16 handskakningar per speltick, över alla motparter. När gränsen nås väntar återstående handskakningar och paketen som följer dem. I senare tickar körs väntande handskakningar i den ordning deras anslutningar godtogs. Utan uppfångning av handskakningar gäller inte den här gränsen.

För virtuella värdar kan du använda `calcite.handshake` när du fångar upp handskakningen med `raw_packets` och har låst pluginen till rätt protokollversion. `server_hostname(ctx)` läser namnet före frågesträngen eller den första markören. `set_server_hostname(ctx, name)` ändrar bara det namnet och bevarar frågesträngen, markörerna, protokollet, porten och syftet med anslutningen. Klientens adress, identitet och session förblir oförändrade. Observatörer kan inte ändra namnet.

`server_hostname` ger adressen som klienten anslöt till. Om domänen har en SRV-post är det postens mål, och `typed_host` från `connection_info` är namnet som spelaren skrev. `typed_host` ändras inte när du ändrar namnet. Stora och små bokstäver och en punkt i slutet är som klienten skickade dem, så bortse från båda när du jämför. `set_server_hostname` utgår från handskakningen som anropet tog emot den och ersätter ett tidigare `handshake_replace` i samma anrop.

Namnet får inte vara tomt och får bara innehålla Unicode-bokstäver och -tal, `.`, `-` eller `_`. Hela fältet inklusive det befintliga suffixet får omfatta högst 1024 UTF-16-kodenheter. Ett ogiltigt nytt namn ger `bad_argument` och en felaktigt formaterad handskakning ger `bad_layout`.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `packet_intercept(state, direction, packet, priority)` | Prenumererar på en pakettyp, vid laddningen. Returnerar prenumerationen. | `unsupported` i inloggning. `bad_argument` för ett tillstånd eller en riktning som inte finns, ett id bortom tillståndets paket i den riktningen, eller en prioritet bortom `PRIORITY_OBSERVE`. `denied` för paketen ovan, och paketen som servern skickar som [förblir Calcites](#what-an-interception-may-change). `wrong_phase` efter laddningen. |
| `packet_intercept_for(subscription, connection, on)` | Slår på eller av en uppfångning av ett paket som servern skickar för en anslutning, eller, med `connection` 0, för varje anslutning, vilket också rensar det som satts för enskilda anslutningar. Vid laddningen bara för varje anslutning. | `bad_handle` för en prenumeration som inte är en av pluginens uppfångningar av ett paket som servern skickar, eller en nyckel som inte är ett anslutningshandtag. `stale_handle` för en enskild anslutning vid laddningen, en annan anslutning i ett nätanrop, och från en region eller den globala instansen, en anslutning som inte är en inloggad spelares. `wrong_phase` i en mobb-AI-leverantörs anrop. |
| `handshake_read()` | Handskakningens kropp, utan dess längd och id: protokollversionen, värdnamnet, porten och avsikten, som klienten skrev dem eller den senaste uppfångningen lämnade dem. | `wrong_phase` utanför ett paketanrop för handskakningen. |
| `handshake_replace(data)` | Ersätter handskakningens kropp, som en proxys vidarebefordran gör. En kropp som inte läses som exakt en handskakning ignoreras, och så gör varje ersättning med `PRIORITY_OBSERVE`. | `wrong_phase` utanför ett paketanrop för handskakningen. `budget_exceeded` när anropets köade ändringar passerar 8 MiB. |
| `packet_read()` | Det uppfångade paketets kropp, utan dess längd och id, som klienten skrev den eller Calcite byggde den, eller som den senaste uppfångningen lämnade den. | `wrong_phase` utanför ett paketanrop. |
| `packet_replace(data)` | Ersätter det uppfångade paketets kropp. För ett paket som en klient skickar ignoreras en kropp som inte läses som exakt ett paket av dess typ. Varje ersättning med `PRIORITY_OBSERVE` ignoreras. | `wrong_phase` utanför ett paketanrop. `budget_exceeded` när anropets köade ändringar passerar 8 MiB. För ett paket som servern skickar, `bad_argument` för en kropp över 1 MiB, och `denied` där det [inte tar någon ersättning](#what-an-interception-may-change). |
| `packet_cancel()` | Kastar det uppfångade paketet. Ignoreras med `PRIORITY_OBSERVE`. | `wrong_phase` utanför ett paketanrop. `denied` för handskakningen, och för ett paket som servern skickar som [inte kan kastas](#what-an-interception-may-change). |
| `packet_send(connection, state, packet, data)` | Skickar ett paket som pluginen byggt: se [Skicka paket](#sending-packets). | Se nedan. |

## Paket som servern skickar {#packets-the-server-sends}

En uppfångning av ett paket som servern skickar ser varje paket av dess typ som Calcite skickar till en anslutning i status, konfiguration eller spel: svar, världen och dess chunkar, entiteter, falska block, och det som Calcite skickar igen när något döljs eller visas. Bara det som en plugin skickar själv, med `packet_send` eller `custom_payload_send`, hoppar över uppfångningarna.

Varje paket går till varje uppfångning av dess typ som är påslagen för anslutningen, som ett `CALL_KIND_PACKET`-anrop i nätomfånget för den anslutningen, vars mål är prenumerationen. Anropen körs på nätverkstråden när paketet skickas, i den ordning som Calcite skickar den anslutningen dess paket, och i samma ordning hur många regionarbetare servern än kör. De körs efter prioritet, sedan i pluginernas laddningsordning, och var och en ser paketet som den föregående lämnade det. Ett avbrott kastar paketet, och ingen uppfångning efteråt ser det. En uppfångning med `PRIORITY_OBSERVE` ser paketet men kan inte ändra det. Det som ett anrop skickar går ut direkt efter paketet, eller i dess ställe om anropet kastade det. Om ett pluginanrop pågår när paketet skickas väntar det tills anropet är klart, och allt som skickas till anslutningen efter det väntar bakom det.

Pluginernas falska block läggs över ett paket först, sedan körs uppfångningarna, och sedan sätter anslutningens [ommappning av register](#registry-remapping) in klientens id:n, så en uppfångning läser och skriver serverns id:n. En ersättning går ut som den angavs, upp till 1 MiB. Calcite läser den inte, så en kropp som klienten inte kan läsa kopplar från den klienten, som med `packet_send`. På en anslutning med ommappning av register går en ersättning som ommappningen inte kan läsa ut som paketet var före den, och serverloggen säger det första gången varje uppfångning gör det.

Tre undantag finns redan i klientens id-rymd när uppfångningen körs: partiklarna och ljudet i `explode`, blocktillståndet i ett fallande blocks `add_entity`, och förtrollnings- och fyreffekt-id:na i `container_set_data`. Använd klientens id:n när du ersätter de fälten.

Varje uppfångning av ett paket som servern skickar startar påslagen för varje anslutning. `packet_intercept_for` slår av eller på den för varje anslutning eller för en, så att en plugin kan fånga upp bara anslutningarna som den behöver. Från ett nätanrop gäller ändringen paketen som skickas efter att anropet returnerat, från [serveromfånget](calling-the-host.md) det som skickas efter den i anropets ordning, och från en region eller den globala instansen från början av nästa tick. En omladdning startar varje uppfångning igen som den nya versionens laddning sätter den, för varje anslutning.

Calcite förbereder chunkar på andra trådar i förväg, men en anslutning med en påslagen uppfångning av `level_chunk_with_light` får sina chunkar förberedda på nätverkstråden när de skickas, så de kostar mer att skicka.

### Vad en uppfångning får ändra {#what-an-interception-may-change}

Vissa paket som servern skickar förblir Calcites, eller behåller fälten som Calcite och klienten båda förlitar sig på:

| Paket | Uppfångning |
| --- | --- |
| Spelets `bundle_delimiter`, `start_configuration`, `chunk_batch_start` och `chunk_batch_finished`, och konfigurationens `finish_configuration` | `packet_intercept` misslyckas med `denied`. De ramar in paketen runt dem, eller flyttar klienten till ett annat tillstånd. |
| Statusens `pong_response`. Konfigurationens `keep_alive`, `ping`, `registry_data`, `update_tags` och `update_enabled_features`. Spelets `keep_alive`, `ping`, `pong_response`, `respawn`, `player_position`, `set_chunk_cache_center`, `set_chunk_cache_radius`, `forget_level_chunk`, `block_changed_ack`, `set_held_slot`, `player_abilities`, `set_camera`, `commands`, `update_tags`, `game_event`, `mount_screen_open`, `container_close`, `open_sign_editor`, `set_passengers` och `move_vehicle` | Bara med `PRIORITY_OBSERVE`. `packet_intercept` misslyckas med `denied` med alla andra prioriteter. Servern tar tid på anslutningen med dem, väntar på att klienten ska svara på dem, eller behåller en kopia av det som de talar om för klienten, som ett avbrott eller en ändring skulle lämna i otakt: nivån och dimensionen, spelarens plats, vy, hållna plats, förmågor och kamera, blockbekräftelser, kommandoträdet, Calcites egna skärmar och fordonet. Registren, taggarna och features anger hur klienten läser varje register-id som skickas efter dem. |
| Konfigurationens `select_known_packs` och `code_of_conduct`. Spelets `set_cursor_item`, `player_info_update`, `set_time`, `map_item_data`, `set_health`, `set_experience`, `container_set_data`, `player_rotation` och `player_look_at` | `packet_cancel` misslyckas med `denied`. Servern väntar på att klienten ska svara på dem, eller behåller det som de talar om för den. |
| Spelets `login` | Inget avbrott, och en ersättning behåller spelarens entitets-id, listan över världar i valfri ordning, typen och id:t för världen spelaren är i samt nuvarande och föregående spelläge. |
| Spelets `player_chat` | Ett avbrutet meddelande räknas som aldrig skickat till den klienten. En ersättning behåller det som är signerat och räknat: meddelandets plats, avsändare, signatur, text, tid, salt och senast sedda signaturer. Innehållet som visas i stället för texten, filtermasken och chattypen kan ändras. |
| Spelets `level_chunk_with_light` | Inget avbrott, och en ersättning behåller chunkens koordinater, som servern markerar som skickade. |
| Konfigurationens `resource_pack_push` | Inget avbrott, och en ersättning behåller paketets UUID, som klienten svarar med. |
| Spelets `open_screen` och `container_set_content` | Inget avbrott, och en ersättning behåller sina två första fält: behållar-id:t, sedan menytypen eller tillstånds-id:t. Klienten skickar tillbaka dem med varje klick. |
| Spelets `container_set_slot` | Inget avbrott, och en ersättning behåller behållar-id:t, tillstånds-id:t och platsen. |
| Spelets `set_player_inventory` och `player_combat_kill` | Inget avbrott, och en ersättning behåller platsen, eller spelarens entitets-id. |
| Spelets `boss_event` | Inget avbrott, och en ersättning behåller mätarens UUID och åtgärden. |
| Spelets `set_player_team` och `set_objective` | Inget avbrott, och en ersättning behåller namnet och metoden. |
| Spelets `add_entity` | En ersättning behåller entitets-id:t, dess UUID och dess typ. |
| Spelets `merchant_offers`, `update_recipes`, `recipe_book_add` och `recipe_book_remove` | `packet_replace` misslyckas med `denied`. Klienten svarar med platser i deras listor, som servern läser mot sina egna. |

En ersättning som ändrar ett fält som den måste behålla ignoreras, paketet går vidare som det var, och serverloggen säger det första gången varje uppfångning gör det.

### Budget {#budget}

En plugins anrop för paket som servern skickar delar en egen budget i varje tick, lika lång som dess tickbudget (`plugin-tick-budget-ms`), skild från dess andra anrop, så att de inte kan förbruka dess tickhanterares tid. Den räknar processortid, med samma gräns i verklig tid som varje budget ([vad en budget mäter](capabilities-and-budgets.md#what-a-budget-measures)). Anropet som överskrider den är en krasch, och pluginens uppfångningar hoppas över resten av ticken, och deras paket går som de var. Serverloggen säger det första gången. Hur många paket en tick än skickar lägger en plugins uppfångningar till högst dess tickbudget, eller gränsen i verklig tid, och ett anrop till ticken, och tillräckligt många krascher (`plugin-fault-limit`, 5 inom 60 sekunder som standard) inaktiverar pluginen, vilket avslutar dess uppfångningar. Ett native anrop som lägger sin tid i värdens anrop upptäcks ha överskridit den först när det returnerar ([hur ett anrop stoppas](capabilities-and-budgets.md#how-a-call-is-stopped)).

## Skicka paket {#sending-packets}

`packet_send(connection, state, packet, data)` skickar klienten ett paket som pluginen byggt. `packet` är dess id i `state` i den här protokollversionen, och `data` är dess kropp, utan dess längd och id. Calcite läser inte kroppen, så en kropp som klienten inte kan läsa kopplar från den klienten, som varje dåligt paket gör. Det går ut på samma sätt som Calcites egna paket, komprimerat och krypterat med dem, och en anslutnings ommappning av register gäller också för det. Tre delar når klienten som de skrevs: partiklarna och ljudet i `explode`, blocktillståndet i ett fallande blocks `add_entity`, och värdena i `container_set_data`.

Från ett nätanrop går det till anropets egen anslutning, i anslutningens aktuella tillstånd, när anropet returnerar, i ordning med anropets egna payloads. Från en region eller den globala instansen går det till en anslutning i spelet, genom det aktiva handtaget som `player_connection` ger. Framgång betyder att det har ställts i kö: nätverket skickar det när nästa tick startar, eller kastar det om anslutningen då är borta eller har lämnat spelet. Från [serveromfånget](calling-the-host.md) väntar det inte på nästa tick. Det ett sådant anrop skickar till en spelare, dess meddelanden, titlar, menyer, paket och payloads, går ut när anropet är klart, i den ordning som anropet bad om det.

| Misslyckas med | När |
| --- | --- |
| `unsupported` | `state` är inloggning. |
| `bad_argument` | `state` har inget klientriktat paket med det id:t (handskakning och status har inga här), eller kroppen är över 1 MiB. |
| `denied` | Paketet är spelets `bundle_delimiter` eller `start_configuration`, eller konfigurationens `finish_configuration`. De ändrar hur klienten läser det som följer, så bara Calcite skickar dem. |
| `wrong_phase` | I ett nätanrop är `state` inte anslutningens tillstånd. Från en region eller den globala instansen är `state` inte spel. I en mobb-AI-leverantörs anrop. |
| `stale_handle` | I ett nätanrop, en annan anslutning. Från en region eller den globala instansen, handtaget för den aktuella anslutningen, eller en spelare som har lämnat eller håller på att lämna. |
| `bad_handle` | `connection` är inte ett anslutningshandtag. |
| `budget_exceeded` | Anropets köade ändringar passerar 8 MiB. |

### Rita på en karta {#drawing-on-a-map}

Med `calcite.maps` kan du skicka en rektangel med pixlar till en anslutning. Det kräver `raw_packets` och protokoll 779. `Patch.send` behåller alltid markeringarna. Den sparade kartan förblir oförändrad. Senare uppdateringar från servern kan täcka teckningen. `filled_map(id)` skapar ett föremål för ett befintligt ID. `map_id(ctx, item)` läser det. Hämta skalan och låsstatusen med `live_map` i en liveinstans.

Använd `send_markers` för att bara skicka markeringar. Om även pixlarna ska skickas i samma uppdatering anger du `markers: list` i `Patch.send_with_markers`. Båda listorna ersätter alla markeringar den här spelaren ser på kartan, även serverns. En tom lista tar bort dem. Senare kartuppdateringar kan ersätta dem igen. Använd `live_map_mark` för en sparad markering.

`MarkerKind.named` godtar de 40 nycklar från grundspelet som `marker_names()` returnerar som en `List<String>`. Koordinaterna `x` och `y` för en `Marker` mäts i halva pixlar från mitten och går från -128 till 127. Positivt `x` pekar åt höger och positivt `y` nedåt. På varje axel motsvarar pixel `p` på ritytan markeringens koordinat `2 * p - 128`. `rotation` går från 0 till 15 i sextondels varv. Det valfria fältet `label` är vanlig text. SDK:n tillåter högst 256 markeringar och totalt 65 535 byte i modifierad UTF-8 för alla etiketter. Ogiltiga värden ger `bad_argument` innan någon del av uppdateringen skickas.

Använd ett eget `Canvas` för varje vy som skiljer sig. `Canvas.new()` börjar genomskinlig. `Canvas.new(base)` tar 16 384 byte i radordning. `put` och `fill` visar bakgrunden när du anger `none`. Bytevärdena 0–3 ritar genomskinliga pixlar och 248–255 är ogiltiga. `draw` kontrollerar hela källan innan bilden beskärs till koordinaterna 0–127. `packed` kombinerar ett blocks `map_color` med en nyans från 0 till 3. Ge `Palette.from_rgb` dina 244 färger i ordning för bytevärdena 4–247. `nearest` kontrollerar högst 244 färger och returnerar 0 för alfa under 128.

Om du har den ljusa nyansen av varje grundfärg ger du `Palette.from_bases` 61 värden i formatet `0xRRGGBB` i ordning från grundfärg 1 till 61. Då får du alla fyra nyanserna. För pixlar i formatet `0xAARRGGBB` använder `nearest_argb`, `pack_argb` och `draw_argb` som standard samma fasta RGB-vikter som `nearest` (`ColorMatch.Fixed`). Välj `ColorMatch.RedMean` för att anpassa vikterna för rött och blått efter det genomsnittliga rödvärdet i varje färgpar. Vid lika avstånd vinner det lägre bytevärdet.

Även med cache kan omvandlingen av en detaljrik bild på 128 gånger 128 pixlar med många olika färger överskrida pluginens tickbudget. Omvandla bilden i `on_load` om du kan spara resultatet, eller dela upp bilden i remsor och omvandla dem under flera tick.

Båda operationerna som tar listor godtar upp till 16 384 pixlar. För att rita krävs positiva mått och exakt en pixel per position i radordning, även utanför ritytan. Alfa under 128 döljer bakgrunden med bytevärdet 0. `Palette.argb` och `Patch.argb` exporterar bytevärdena 0–3 som noll och ogenomskinliga färger med alfa 255. Förhandsvisningen nedan placerar en ikon på 8 × 8 pixlar mitt på en hel karta.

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

`snapshot()` ger hela vyn. Skicka den först, även när ritytan har en bakgrund. `changes()` ger en rektangel som också innehåller pixlarna mellan ändringarna. Ritytan känner inte till den sparade kartans pixlar, så utan en bakgrund är de genomskinliga. Anropa `acknowledge(patch)` när alla avsedda sändningar av rektangeln har köats. Pixlar som ändras efter `changes()` väntar fortfarande på att skickas.

En rityta ligger kvar i minnet bara i en liveinstans eller i en `Global` i en Wasm-plugin. Minnet i en vanlig native plugin töms efter varje anrop. Bygg upp ritytan på nytt där och skicka `snapshot()`.

## Kanaler för egna payloads {#custom-payload-channels}

`channel_register(channel, states)` registrerar en kanal vid laddningen, öppen i protokolltillstånden som `states` namnger, en bit per tillstånd: `1u32 << PROTOCOL_STATE_LOGIN`, `PROTOCOL_STATE_CONFIGURATION` eller `PROTOCOL_STATE_PLAY`. Calcite annonserar kanalerna som är öppna i konfiguration och i spel för varje klient i `minecraft:register` när den går in i de tillstånden, och behåller kanalerna som varje klient annonserar (upp till 256, på upp till 128 byte var).

En payload som klienten skickar på pluginens kanal, i ett tillstånd som kanalen är öppen i, kommer som ett `CALL_KIND_MESSAGE`-anrop i nätomfånget med payloaden som indata. Medan pluginens egen konfigurationsuppgift körs går den till uppgiften i stället (se nedan). Payloads på kanaler som ingen registrerat kastas, som vanilla kastar dem.

Vid inloggning skickar servern data som en fråga. Om klienten avböjer får du `NetPayload.LoginDeclined`. Ett svar ger `NetPayload.LoginReply` även om det innehåller noll byte. Båda innehåller kanalnamnet.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `channel_register(channel, states)` | Registrerar en kanal, vid laddningen. Ett namn utan namnrymd får `minecraft:`. Att registrera samma kanal igen med samma tillstånd gör ingenting. | `bad_argument` för ett namn som inte är ett id med namnrymd, inga tillstånd, eller ett annat tillstånd än inloggning, konfiguration och spel. `conflict` för en annan plugins kanal, samma kanal med andra tillstånd, `minecraft:register`, `minecraft:unregister`, `minecraft:brand` och `velocity:player_info`. `wrong_phase` efter laddningen. |
| `custom_payload_channel()` | Läs det fullständiga kanalnamnet för den aktuella inkommande payloaden. Dess numeriska mål och bytes förblir oförändrade. | `wrong_phase` utanför ett nätverksmeddelande på den här pluginens egen kanal. |
| `net_payload_kind()` | Skiljer mellan start och svar för en uppgift, svar vid inloggning och meddelanden under konfiguration eller spel utan att ändra indata. | `wrong_phase` utanför en uppgift eller ett meddelande för den egna pluginen. |
| `custom_payload_send(connection, channel, payload)` | Skickar en payload på en av pluginens kanaler. I ett nätanrop går den ut när anropet returnerar. | `bad_argument` över 1 MiB. `not_found` för en kanal som ingen plugin registrerat. `denied` för en annan plugins kanal. I ett nätanrop, `wrong_phase` för en kanal som inte är öppen i anslutningens tillstånd, och `stale_handle` för en annan anslutning. |
| `connection_player(connection)` | Spelaren på den aktuella anslutningen, i spelet, som den som skickade en payload. | `wrong_phase` utanför spelet. `stale_handle` för en annan anslutning. |
| `channel_open(channel)` | Öppnar en kanal i spel när som helst, som Bukkits pluginmeddelanden gör. Hur många plugins som helst kan ha samma öppen. Klienterna får veta om den, och det de skickar utlöser `"client_payload"` i spelarens region. En plugin som inaktiveras eller laddas om släpper sina kanaler. | `bad_argument` för ett namn som inte är ett ID. `conflict` för en kanal som en plugin registrerade vid inläsningen, `minecraft:register`, `minecraft:unregister` och `velocity:player_info`. |
| `channel_close(channel)` | Släpper en kanal som pluginen öppnade. Klienterna får veta det när ingen har den öppen längre. En från `channel_open_quietly` försvinner utan att någon får veta det. | Som `channel_open`. |
| `channel_open_quietly(channel, at_join)` | Öppnar en kanal som `channel_open`, men klienterna får bara veta om den så som Paper gör det, för en plugin som följer Paper. Ingen får veta när den öppnas eller stängs. Med `at_join` får varje klient veta om den när den ansluter: i en `minecraft:register` direkt efter märkesnamnet i konfigurationen och i en direkt efter inloggningen i spel, med en NUL-byte efter varje ID. Utan den får ingen klient veta om den. | Som `channel_open`. |
| `player_send_payload(player, channel, payload)` | Skickar en spelare innehåll på en kanal som pluginen öppnade, när anropet är över. Det kastas om klienten inte har anmält kanalen. | `bad_argument` över 1 MiB. `stale_handle` för en spelare som har lämnat. |

Från en region eller den globala instansen betyder framgång att payloaden har ställts i kö. Nätverket skickar den efter anropet, eller kastar den om anslutningen är borta, dess tillstånd inte är ett som kanalen är öppen i, eller, i spelet, klienten inte har annonserat kanalen. De anropen behöver anslutningens aktiva handtag, som `player_connection` ger för en inloggad spelare. Handtaget för den aktuella anslutningen misslyckas med `stale_handle` där.

Ett nätanrop kan inte röra världen. För att agera på en payload i spelet hämtar en hanterare dess avsändare med `connection_player` och skickar ett meddelande till den spelarens region med `message_send` (se [Uppgifter och meddelanden](tasks-and-messages.md)). Meddelandet går ut bara om anropet lyckas, och regionen får det vid nästa barriär. En `@message`-structs NBT och kanal fungerar som payloaden: `ctx.message_send(MESSAGE_TARGET_PLAYER, player.raw, M.channel(), to_bytes(m.to_nbt()), 0)`.

### Läsa och skriva fält {#reading-and-writing-fields}

`calcite.payloads` läser och skriver fälten i en payload som Minecrafts `FriendlyByteBuf` (`PacketByteBuf` med Yarns namn) gör, så att en plugin kan prata med klientdelen av en modd. Använd fälten i samma ordning som i moddens codec.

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

Ett fält som saknas eller är felaktigt misslyckas med `bad_layout`, och text som inte är UTF-8 med `bad_utf8`. En klient kan skicka vad som helst, så fånga felen i hanteraren, släng payloaden och returnera 0. En negativ status räknas som en krasch, och för många krascher stänger av pluginen. `count` avvisar en lista som är längre än vad de återstående byten rymmer. Ange det minsta antalet byte ett element tar, till exempel `count(8)` för long-värden. `finish` misslyckas om det finns byte kvar. Den råa indatan i senare anrop till en konfigurationsuppgift börjar med kanalens namn, som `text` läser. `NetPayload.TaskReply` har redan kanalen och innehållet var för sig. Här finns ingen läsning av föremålstravar, textkomponenter eller registerposter.

Läs en namnlös NBT-tagg med `try r.nbt()` och skriv den med `try w.nbt(value)`. Värdet har typen `std.nbt.Tag?`, och `none` är en ensam nolla. I modden tar `FriendlyByteBuf.readNbt()` bara emot en sammansatt tagg eller `none`, medan `ByteBufCodecs.TAG` tar emot alla taggar men inte `none`. Varje fält tillåter 65536 byte, 4096 taggar och 32 nivåer av behållare, inklusive omslagen i blandade listor. Om en tagg är felaktig eller går över gränserna misslyckas `r.nbt()` med `bad_layout`, och läsaren står kvar där den var. Om en tagg inte kan skrivas misslyckas `w.nbt` med `bad_argument` utan att något läggs till.

## Konfigurationsuppgifter {#configuration-tasks}

`config_task_register(name)` registrerar en uppgift vid laddningen. Vid inloggning kör anslutningen alla uppgifter i registreringsordning efter registersynkroniseringen och väntar tills var och en är klar.

För att upprepa en uppgift för en spelare som redan är i spelet anropar du `player_reconfigure(player, task)` från spelarens region eller serverns omfång med både `player_admin` och `modded_clients`. Välj en uppgift som din plugin registrerade. Ett lyckat anrop köar begäran, och uppgiftens eget anrop visar att den genomfördes. En upptagen spelare ger `conflict`: en som sover, har en meny öppen, har föremål på markören eller i tillverkningsrutorna, eller nyss har anslutit eller teleporterats. Fråga igen lite senare. En klient som en plugin översätter eller som kom via en gateway ger `unsupported`, och det gör även alla begäranden medan servern spelar in eller spelar upp. Tickbarriären kan fortfarande släppa en begäran om spelaren blev upptagen i samma tick, en annan plugin frågade först eller servern stoppas, startas om eller byter register.

Spelaren är kvar i världen och andra kan ansluta. När klienten har bekräftat bytet och synkroniserat registren körs bara den valda uppgiften. Använd `connection_state_write` och `connection_state_read` för att minnas en tidigare körning. Svara med `config_task_finish` i uppgiftens återanrop. Ett godkännande inleder den sista handskakningen med klienten. Spelaren kopplas från vid avslag, fel, om ägarens plugin inaktiveras eller byts ut eller om hela utbytet tar längre än 30 sekunder. De vanliga tidsgränserna för klientens bekräftelser gäller fortfarande. Under tiden kan spelaren inte göra något men fortfarande ta skada, så välj ett säkert ögonblick.

En uppgift startar som ett `CALL_KIND_CONFIG_TASK`-anrop i nätomfånget, vars mål är uppgiftens handtag och vars indata är kanalerna som klienten har annonserat hittills, sammanfogade med NUL-bytes. Uppgiften kan slutföras i det anropet, eller vänta på klienten: medan den väntar kommer varje payload som klienten skickar på en av pluginens kanaler till uppgiften som ytterligare ett anrop, vars indata är kanalnamnet som en protokollsträng (dess längd som en VarInt, sedan UTF-8), sedan payloaden.

En uppgift som inte slutförs inom 30 sekunder, eller vars plugin inaktiveras medan den väntar, kopplar från klienten med vanillas meddelande om inkompatibel klient.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `config_task_register(name)` | Registrerar en uppgift, vid laddningen, och returnerar dess handtag. Ett namn utan namnrymd får pluginens id som en. | `bad_argument` för ett namn i en annan namnrymd eller ett som inte är ett id. `conflict` för ett namn som är upptaget. `wrong_phase` efter laddningen. |
| `config_task_finish(connection, task, accept, reason)` | Slutför uppgiften för anslutningen. `accept` låter konfigurationen gå vidare till nästa uppgift. Annars kopplas klienten från med `reason`, en NBT-textkomponent, eller vanillas meddelande om inkompatibel klient när `reason` är tom. | `bad_handle` för en `connection` eller `task` som inte är ett handtag av den sorten. `wrong_phase` utanför den här uppgiftens eget anrop, för varje uppgift utom den som anropet gäller, eller för en andra slutföring i samma anrop. `stale_handle` för en annan anslutning. `budget_exceeded` när anropets köade ändringar passerar 8 MiB. |

## Ommappning av register {#registry-remapping}

En klient vars moddar lägger till registerposter kan numrera dem annorlunda än servern. `registry_remap(connection, registry, mapping)` talar om för Calcite hur den anslutningens klient numrerar ett register, och från och med då översätts id:na som servern skickar till den klienten. `mapping` är par av little-endian `u32`, serverns id och sedan klientens. Id:n som den inte listar går ut oförändrade. En tom mappning tar bort anslutningens ommappning för det registret. När en konfigurationsuppgift mappar om ett register som har taggar får klienten taggarna en gång till när uppgifterna är klara, med pluginernas egna block om den nu känner till dem.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `registry_remap(connection, registry, mapping)` | Mappar om ett registers nätverks-id:n för en anslutning. Fungerar i varje nätanrop utom ett paketanrop. | `bad_argument` för ett okänt register, en längd som inte är en multipel av 8, ett server-id som listas två gånger, två server-id:n mappade till ett klient-id, ett klient-id utanför intervallet, eller ett datadrivet register vars par inte byter id:n sinsemellan. För block också `bad_argument` för ett id som inte är ett block, ett annat block än luft mappat till luft (0), eller ett block mappat på ett med ett annat antal tillstånd, om inte blocken byter id:n i en cykel. `wrong_phase` i ett paketanrop. `stale_handle` för en annan anslutning. |
| `registry_remap_fallback(connection, registry, mapping)` | Sätter en utgående reservmappning, många till en, för en anslutning (till exempel att mappa nyare blocktillstånd till sten). Kräver `raw_packets`. För `block` är paren `(server_block_state_id, client_block_state_id)`; för andra register `(server_id, client_id)`. Tom rensar den. | `bad_argument` för ett okänt register, en längd som inte är delbar med 8, ett dubblerat server-id eller ett klient-id utanför intervallet. `stale_handle` för en annan anslutning. |

## Datapaketsregister {#data-pack-registries}

En modd kan lägga till ett eget datapaketsregister som servern skickar till varje klient, som vanilla gör med biomer och förtrollningar. På Fabric och NeoForge är det ett register som modden synkroniserar. En sådan klient väntar sig registret från vilken server som helst, och misslyckas med det första id den slår upp i ett register som den aldrig fick. `pack_registry_send(connection, registry, folder)` skickar det från de aktiverade datapaketen, även från pluginens egen [`data`-mapp](packaging.md). Anropa den i en konfigurationsuppgift, för en klient vars kanaler visar att den har modden.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `pack_registry_send(connection, registry, folder)` | Skickar registret `registry`, till exempel `mymod:gem_type`, när anropet är klart, i ordning med anropets egna payloads. Posterna är `.json`-filerna i `data/<namespace>/<folder>/` och mapparna under den. Att anropa den igen för samma register i samma konfiguration gör ingenting. | `bad_argument` för ett register eller en mapp som inte kan vara ett namn. `denied` för ett register som servern själv skickar. `wrong_phase` utanför konfigurationen. `stale_handle` för en annan anslutning. `budget_exceeded` när anropets köade ändringar överstiger 8 MiB. |

En posts id är `<namespace>:<path>`, utan mappen och `.json`. När flera paket har samma fil gäller det sista paketets. Posterna sorteras efter id, och klienten numrerar dem i samma ordning. Var och en är filens JSON som NBT: heltal i den minsta typ som rymmer dem, `true` och `false` som byte, och utan fält som är null. En modds codec läser det som den skulle ha läst filen. En fil som inte är JSON, har null i en lista eller är över 1 MiB utelämnas, och serverloggen säger varför. Ett register utan filer skickas tomt.

Servern läser filerna för den första klienten och igen vid varje `/reload`. Klienter som är anslutna behåller det de fick tills de går igenom konfigurationen igen.

## Protokollöversättning och anslutningstillstånd {#protocol-translation-and-connection-state}

En plugin för protokollöversättning kan göra anspråk på en anslutning under dess handskakningspakets anrop med `connection_translate(connection, client_protocol, flags)` (kräver `raw_packets`). När anspråket är gjort:

- Varje inkommande ram i status, inloggning, konfiguration och spel kommer som ett `CALL_KIND_FRAME`-anrop innan Calcite avkodar den, och varje utgående ram som Calcite skickar kommer som ett `CALL_KIND_FRAME`-anrop efter kodningen (inklusive paket som bara får observeras och paket som byter tillstånd).
- `target` packar `state = target & 0xFF`, `direction = (target >> 8) & 0xFF` (`FrameDirection`: 0 serverriktad, 1 klientriktad, 2 stängd, 3 godkänd; `closed`-anrop är skrivskyddade) och `packet_id = target >> 16`. Om ett `CALL_KIND_FRAME`-anrop misslyckas stänger Calcite säkert och kopplar från klienten.
- `packet_read()` returnerar paketets kropp; `packet_cancel()` kastar ramen; `packet_replace(data)` ersätter kroppen med samma id; `frame_replace(packet, data)` ersätter både id och kropp; `frame_emit(connection, direction, packet, data)` skickar extra ramar åt båda hållen (även från det globala omfånget).
- En översättare som gör anspråk på anslutningen med `TRANSLATE_FLAG_BATCH_FRAMES` får paketen till klienten i spel tillsammans (underversion 181): när ticken slutar, eller tidigare där något måste komma efter dem, som ett paket från klienten. Ett anrop kan svara på många. `frame_next()` går vidare till nästa paket och returnerar dess mål, och det som anropet gjorde innan dess förblir svaret på paketet före. Det returnerar 0 när inget är kvar, och när en tiondel av tiden ett anrop har är använd, så att resten kommer i ett eget anrop. Calx-pluginer skickar vidare ramar med `calcite.abi.connection_frames`, som gör detta åt en `ConnectionFrames`-hanterare. Det ett anrop gör utöver sitt svar gäller senare än utan flaggan. `registry_remap` och `packet_intercept_for` påverkar inte paketen som redan väntar, det `packet_send` skickar går bakom dem, och andra anrop läser det `connection_state_write` sparar först när de har lämnats över. En äldre server svarar `bad_argument` på flaggan, så kontrollera `abi_version()` innan du använder den.
- Härledningen av sessionsnyckeln med X25519 i onlineläge använder klientens ursprungliga handskakningsprotokoll (eller värdet som satts av `connection_translate` / `connection_protocol_set`), så att klienter för 26.4 (778) kan ansluta i onlineläge efter att handskakningen skrivits om.
- Under inloggningens `CALL_KIND_FRAME`-anrop (utom `closed` och `accepted`) får en översättningsplugin starta `async_http`- och `async_sql`-åtgärder. Att skicka `TRANSLATE_FLAG_OWN_LOGIN` lämnar hela inloggningens utbyte på tråden till pluginen: Calcite vidarebefordrar inloggningsramar till `CALL_KIND_FRAME` och låter pluginen styra `connection_set_encryption`, `connection_set_compression` (tillämpas i exakt anropsordning med `frame_emit`) och `connection_login_complete`.
- För att skicka inloggningsbekräftelse först efter åtkomstkontroll gör du anspråk med både `TRANSLATE_FLAG_OWN_LOGIN` och `TRANSLATE_FLAG_NOTIFY_ACCEPTED`. Anropa `connection_login_complete` med den föreslagna profilen. När åtkomstkontrollerna har gått igenom och en eventuell tidigare session har lämnat anropar Calcite översättaren en gång med `FRAME_DIRECTION_ACCEPTED`, inloggningstillstånd och paket-id noll. Läs den färdiga profilen med `packet_read()` (namnlös NBT med `name`, `uuid` som fyra int och valfria `properties`). Skicka svaret med `clientbound` `frame_emit` innan Calcite startar konfigurationen eller väntar på klientens bekräftelse. Det här är ett besked utan underliggande paket (`serverbound` `frame_emit`, `packet_cancel`, `packet_replace` och `frame_replace` returnerar `wrong_phase`). Ett avslag eller en frånkoppling under åtkomstkontrollen skickar aldrig detta besked. Flaggan ändrar varken autentisering eller åtkomstkontroller.
- För utgåvor från 1.8 till och med 26.3 kan en översättare begära `TRANSLATE_FLAG_LEGACY_LOGIN` vid inloggningens handskakning. Det begärda protokollet måste stämma överens med klientens ursprungliga handskakning. I onlineläge sköter Calcite nyckelutbyte, kryptering och sessionskontroll. Släpp igenom båda `key`-paketen oförändrade. För 1.19 till och med 1.19.2 läser Calcite inloggningsuppgifterna innan `hello` översätts och kontrollerar signerade utmaningar och certifikat. Översättaren hanterar fortfarande komprimeringsbytet och konverterar svaret vid godkänd inloggning. Den här flaggan kan inte kombineras med `own_login`. Med `velocity-forwarding=true` sker inget nyckelutbyte. Calcite frågar proxyn om spelaren med en `custom_query` på `velocity:player_info`, som för en vanlig klient, så släpp igenom den och svaret oförändrade. Klienter från före 1.13 saknar paketet och avvisas vid handskakningen.
- Med `TRANSLATE_FLAG_RESUME` förblir spelaren ansluten genom en hot restart (underversion 21). Den gamla pluginen fortsätter översätta tills den nya processen tar över, även efter sin `on_unload`. Den nya processen visar sedan klientens ursprungliga handskakning för sina egna pluginer, och den som gör anspråk på anslutningen med flaggan tar över. De första ramarna går till klienten i `play` och tar bort bossmätarna (`boss_event`) och spelarlistan (`player_info_remove`), och sedan kommer `start_configuration`. Allt pluginen vet om det som var innan är det som pluginen med samma ID senast sparade med `connection_state_write` i den gamla processen: `connection_state_read` ger det från och med `handshake`-anropet. Det kan komma från en annan version av pluginen. Sedan följer konfiguration, `login` och världen som för en spelare som ansluter. För en klient från före 1.20.2, som saknar konfiguration, svarar pluginen själv på `start_configuration` och det som följer, och måste få klienten att börja om vid den nya `login`. Om ingen plugin gör anspråk på anslutningen stängs den. Utan flaggan ombeds spelaren ansluta igen när servern fryser. En krasch stänger en anslutning som en plugin gjort anspråk på i båda fallen, och spelaren kan ansluta igen.
- `connection_state_read` och `connection_state_write` lagrar upp till 256 KiB privat plugintillstånd per anslutning mellan anrop (frigörs vid frånkoppling), `connection_info` returnerar metadata om anslutningen och serverns protokoll (inklusive det aktiva anslutningshandtaget), `connection_mods` returnerar de moddar som klienten säger att den har, `connection_disconnect` skickar ett frånkopplingspaket som passar tillståndet (inklusive egna nekanden i handskakningen), `config_read` fungerar i nätomfånget, och `status_ping` kan ändra sitt `protocol`-fält.
- Vissa äldre klienter, som 1.8, låter servern flytta det de rider på, medan en nuvarande klient flyttar det själv och skickar `move_vehicle`. `connection_server_steers(connection, true)` låter Calcite göra det för en övertagen anslutning: hästen, kamelen, grisen, stridern, nautilusen, den glada ghasten, båten eller flotten som spelaren styr flyttas efter tangenterna i den senaste `player_input`, blicken och ridhoppen (`player_command`), så som en nuvarande klient skulle ha flyttat den. Spelaren får rörelserna som alla andra som ser den, och `move_vehicle` från spelaren ignoreras för den. Anropa den i play, till exempel från ramen för clientbound `login`. Den är av tills den anges, och behålls tills den anges igen eller anslutningen stängs. Inga andra anslutningar påverkas.
- `connection_clicks_by_item(connection, true)` är för en övertagen klient som inte kan beskriva föremålens komponenter som servern gör. En `container_click` säger vad klienten har på varje plats den ändrade, och Calcite skickar varje plats som skiljer sig på nytt. Med detta på jämförs en stapel i ett klick utan komponenter, varken satta eller borttagna, bara på föremål och antal, så en förtrollad eller namngiven stapel skickas inte på nytt efter varje klick. Skicka vidare hasharna för en stapels komponenter där de stämmer, och utelämna alla där de inte kan det: en stapel med någon jämförs fortfarande i sin helhet. Servern flyttar i vilket fall sina egna staplar, och ett klick med ett gammalt tillstånds-ID får fortfarande tillbaka hela menyn. Anropa den i play. Den är av tills den anges, och behålls tills den anges igen eller anslutningen stängs.
- `connection_use_once(connection, true)` är för en övertagen klient som får se ett annat block eller föremål i stället för ett den inte känner till. Ett klick är upp till fyra användningar: huvudhanden på blocket eller entiteten, huvudhanden för sig och sedan den andra handen på samma sätt. En klient på serverns version stannar vid den första som tas emot. En äldre klient som tror att inget hände fortsätter, så en pärla som läggs i en dekorerad kruka följs av en som kastas, och en vaxkaka som vaxade koppar av facklan i den andra handen. Med detta på gör användningarna bakom den som togs emot ingenting, och klienten får sitt inventarie och de klickade blocken på nytt. Medan en meny är öppen kommer den andra handens plats som `set_player_inventory`. Togs inget emot är det nästa användnings tur. Skicka vidare allt som klienten skickar det, även rörelser och slutet på varje tick: allt annat än en armrörelse eller ett svar till servern avslutar klicket, och det gör också mer än en tick, eller mer än 10 om det inte ens kom en armrörelse bakom en användning på ett block eller en entitet och din plugin är byggd för API 1.179 eller senare. Det enda undantaget är en rörelse som bara upprepar positionen, eller som anger vilken som helst medan spelaren sitter i eller på något, precis före en `use_item`, som klienter från 1.17 till 1.20.6 skickar. Utelämnar du en armrörelse, skicka en `client_tick_end` på dess plats, för det är den som säger att klientens eget spel tog emot klicket. Anropa den i play. Den är av tills den anges, och behålls tills den anges igen eller anslutningen stängs.
- `connection_loads_pack(connection, on)` är för en övertagen klient som läser in ett resurspaket som Calcite inte erbjuder självt. Ett spel till och med 1.12.2 står stilla medan det läser in det och svarar inte på keep-alive. Slå på den när klienten säger att den tar emot resurspaketet och en gång till när den säger att den har hämtat det. Då får den låta bli att svara så länge som `resource-pack-load-seconds` anger. Slå av den så fort den svarar igen. För resurspaket som Calcite erbjuder sådana spel behövs det inte.
- `connection_resend(connection)` är för en övertagen klient som får se samma block och föremål annorlunda från och med nu, till exempel när den har tagit emot ett resurspaket medan spelaren var inne. Calcite skickar de chunkar den har en gång till, närmaste först, i den takt den tar emot dem och efter dem den ännu inte har fått. Var och en kommer som en frame som alla andra, så översätt den som det ska vara nu. Klienten behåller sina chunkar under tiden, och det som ändras och rör sig i dem skickas som förut, så tills en chunk kommer kan klienten se block i den som är översatta på båda sätten. Föremålen i dess inventarie och i en meny den har öppen går med en gång. Entiteter skickas inte igen. Anropa den i play, en gång för varje ändring, eftersom ett anrop medan några fortfarande återstår börjar om.
- `connection_resend_chunk(connection, chunk_x, chunk_z)` är för en övertagen klient som är bättre betjänt av en hel chunk än av listan över det som ändrades i den. Ett spel till och med 1.13.2 räknar ut ljuset för varje block i en `section_blocks_update` självt, så ett stort golv högt över marken får det att stå stilla i flera sekunder, medan en chunk har ljuset med sig. Avbryt ändringen, anropa den här och översätt chunken när den kommer, oftast inom några få ticks, eftersom den väntar på ljuset av det som ändrades före anropet. Den innehåller allt som har ändrats tills den skickas.
- `connection_resend_light(connection, chunk_x, chunk_z, lowest_section, highest_section)` är för en övertagen klient som får se ett annat block i stället för ett den inte känner till. En klient räknar själv ut ljuset runt ett block som ändras, så en lampa som visas som ett block utan ljus förblir mörk tills chunken kommer på nytt. Anropa den här när du översätter en sådan ändring, för varje chunk som ljuset når, även de bredvid, med sektionerna som ljuset når, så får klienten en `light_update` med serverns ljus så snart det är uträknat, oftast i nästa tick. Det finns inget att avbryta.
- Att skicka `TRANSLATE_FLAG_CONNECTION_HEAP` (bara native Calx SDK-pluginer; andra körmiljöer och C-pluginer utan `calcite_sdk_frame_root` får `unsupported`) kör varje anslutnings `CALL_KIND_FRAME`-anrop i en beständig heap per anslutning, begränsad av pluginens `heap-mb`-budget. Skicka vidare ramar genom `calcite.abi.connection_frame` med en `ConnectionFrames`-hanterare; SDK:t skapar hanteraren vid den första ramen, återanvänder den mellan ramar och frigör anslutningens heap vid stängning, krasch eller när pluginen laddas ur eller inaktiveras. Att stänga en anslutning som aldrig körde en ram allokerar ingen anslutningsheap. Så många beständiga anslutningsheapar kan vara aktiva över hela servern som spelporten släpper in anslutningar, `max-players` + 256, men högst 768, så att världsgenerering och andra plugins har några kvar; överskjutande anslutningar stänger säkert med en varning i loggen utan att pluginen kraschar eller inaktiveras. Den första loggas direkt, och de som kommer under nästa minut samlas på en rad med antalet.

Serversidan av en modd med egna block, menyer och payloads behöver oftast en [liveinstans](live-instance.md#clients-with-the-mod), som också får det som klienter skickar på varje kanal i pluginens namnrymd.

Referens: [net](api/net.md).
