---
title: Leverantörer
description: Hur en plugin tar över ett spelsystem, som behörighetskontroller eller terräng, för ett mål.
---

# Leverantörer

En leverantör är ett spelsystem som en plugin kan ta över: behörighetskontroller, terränggenerering, mobb-AI och så vidare. En plugin gör anspråk på en med en `@override`-funktion. Servern anropar sedan den funktionen för varje åtgärd som systemet gör, med åtgärdens id och dess indata som bytes, och använder bytena som den returnerar.

```calx
import calcite.{RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "ranks")
pub struct Ranks {
    check: Check
}

// Builders may use builders.* nodes and nobody may use /gamemode. Every other
// node keeps its default.
@override("permissions", replace: true)
pub fn check(_ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> {
    if op != 0 or input.len() < 8 { return [2] }
    let node = String.from_utf8(input[8..]) else return [2]
    if node.starts_with("builders.") { return [1] }
    if node == "minecraft.command.gamemode" { return [0] }
    return [2]
}
```

`@override("name", target:, replace:, priority:, ops:, stages:)` sätts på `fn(ctx, op: u32, input: List<u8>) -> List<u8>`, som också kan misslyckas med `AbiError`. `op` är åtgärdens id från tabellen nedan och `input` är resten av dess indata. `target` är vad anspråket täcker, som `minecraft:overworld`, och har standardvärdet `*`, allt. `replace: true` ersätter systemet. Utan det är anspråket en omslutning, som körs före systemet och skickar vidare varje åtgärd med `provider_call_next`. `"permissions"` och `"auth"` tar inga omslutningar, och `"worldgen"` tar dem bara för chunkstegen som namnges i `stages:`, som [Världsgenerering](worldgen.md) säger. En omslutning som inte är tillåten misslyckas, så pluginen laddas inte. `ops:` begränsar ett `"combat"`-, `"block_rules"`-, `"fluid_rules"`-, `"loot"`-, `"pathfinding"`-, `"spawning"`- eller `"trades"`-anspråk till vissa åtgärder, som [Strid](#combat) säger.

Att göra anspråk på en leverantör kräver behörigheten `providers`. Med `require-trusted-plugins=true` måste operatören lita på pluginen eller bevilja behörigheten:

```toml
# plugins/capabilities.toml
[plugins.ranks]
grant = ["providers"]
```

## Vem som vinner {#who-wins}

När flera pluginer gör anspråk på samma system och mål vinner den högsta `priority`, sedan pluginen som laddades först. För `"permissions"`, `"worldgen"`, `"mob_ai"`, `"combat"` och `"block_rules"` kan operatören välja vinnaren i `plugins/overrides.toml`:

```toml
permissions = "ranks"

[worldgen]
"*" = "terrain"
"minecraft:overworld" = "alpine"
```

En låsning för en dimension slår `*`-låsningen. En låsning som namnger en plugin som inte har något anspråk loggas och ignoreras. Det finns ett undantag. Om `permissions` anger ett giltigt id och ingen plugin tar hand om behörigheterna använder Calcite samma begränsningar som när leverantören är inaktiverad. Om det händer vid start skriver Calcite en varning i loggen. Starta om servern när du har rättat valet. Om andra anmäler sig avgör fortfarande prioriteten. Calcite kontrollerar valet vid start och när en plugin tar över, behåller eller lämnar ifrån sig ansvaret vid omladdning.

Ett `"worldgen"`-anspråk som redan har ersatt en del av en världs chunkar går före ett med högre prioritet. Om en låsning väljer en annan där startar servern inte förrän världens lista över generatorer har rensats. Se [Världsgenerering](worldgen.md).

## Anrop {#calls}

| Anrop | Returnerar | Misslyckas med |
| --- | --- | --- |
| `provider_claim(provider, target, mode, priority)` | Anspråket. `@override` gör det åt dig, medan pluginen laddas. | `missing_capability` utan `providers`. `unsupported` för en leverantör som värden inte dirigerar, `"worldgen"` utan featuren `worldgen`, `"feature"` utan featuren `feature_types`, ett `"feature"`-anspråk på en av vanillas typer, ett `"mob_ai"`-anspråk på `*` eller på en typ utan målväljare eller Brain, ett `"pathfinding"`- eller `"physics"`-anspråk på `*` eller på en typ som inte är en mobb, ett `"combat"`-anspråk på ett annat mål än `*`, `minecraft:player` eller en mobbtyp, ett `"block_rules"`-anspråk på `*`, ett `"loot"`-anspråk på `*` eller på en tabell som servern aldrig frågar om, eller ett `"spawning"`-, `"fluid_rules"`-, `"recipes"`- eller `"trades"`-anspråk på ett mål som dess avsnitt inte namnger. `denied` för `"auth"` utan behörigheten `auth`, eller för `local:identity` från en plugin som operatören inte har ställt in för det. `bad_argument` för en omslutning av `"permissions"`, `"auth"`, `"worldgen"` eller `"feature"`, ett `"feature"`-mål som inte är ett id med namnrymd, ett `"permissions"`-mål som inte är allt, ett `"auth"`-mål som inte är allt eller `local:identity`, ett `"worldgen"`- eller `"combat"`-mål som inte är `*` eller ett id med namnrymd, eller ett `"mob_ai"`-, `"pathfinding"`-, `"physics"`-, `"block_rules"`-, `"loot"`- eller `"recipes"`-mål som inte är ett id med namnrymd. `conflict` för ett andra anspråk på samma mål, eller för `"auth"` när en plugin redan har det. `wrong_phase` efter laddningen. |
| `worldgen_claim(target, mode, priority, stages)` | Anspråket. Omsluter eller ersätter världsgenereringsstegen i masken `stages`. `stages:` på `@override` gör det åt dig. | Se [Världsgenerering](worldgen.md#when-it-runs). |
| `provider_call_next(provider, input)` | Nästa lagers utdata för den aktuella åtgärden, körd med `input`. `provider` är anspråket som anropet kom för. Se [Omslutningar](#wraps). | `wrong_phase` utanför anspråkets egna anrop, i ett `goal`-anrop för `"mob_ai"`, eller för ett andra anrop i en åtgärd. I åtgärder för `"mob_ai"` och `"block_rules"` körs `provider_call_next` och `provider_call_vanilla` en gång var. I de andra leverantörernas åtgärder körs bara en av de två, en gång. `stale_handle` i ett anrop för något annat anspråk än dess eget, eller för ett nästa lager vars plugin inaktiverats. `unsupported` för ett `"permissions"`-, `"auth"`- eller lagringsanspråk. `bad_layout` för en indata som inte är en hel indata för åtgärden. `"loot"`, `"pathfinding"`, `"recipes"`, `"spawning"`, `"trades"` och `"worldgen"` tar bara åtgärdens egen indata, oförändrad. `denied` efter djupgränsen. `budget_exceeded` eller `service_failed` som [Omslutningar](#wraps) säger, och nästa lagers eget fel. |
| `provider_call_vanilla(provider, input)` | Vanillas utdata för den aktuella åtgärden, och hoppar över resten av kedjan. | Som `provider_call_next`, utan felen från ett nästa lager. |
| `provider_claim_ops(provider, ops)` | Ingenting. Begränsar ett `"combat"`-, `"block_rules"`-, `"fluid_rules"`-, `"loot"`-, `"pathfinding"`-, `"recipes"`-, `"spawning"`-, `"trades"`- eller `"worldgen"`-anspråk till åtgärderna som `ops` namnger, `1 << op` för var och en, som [Strid](#combat) säger. `ops:` på `@override` gör anropet åt dig, utom för `"worldgen"`, där du gör det själv. | `unsupported` för en annan leverantörs anspråk. `bad_handle` för ett handtag som inte är ett anspråk. `bad_argument` för 0 eller en bit för en åtgärd som leverantören inte har. `stale_handle` för en annan plugins anspråk. `wrong_phase` efter laddningen. |
| `permission_invalidate()` | Ingenting. Varje cachat behörighetssvar går ut och inloggade spelare får nya kommandoträd. Anropa det efter att en spelares rang ändrats. | `denied` om inte den här pluginen är behörighetsleverantören som används, eller när det anropas under en behörighetskontroll. |
| `goal_remove(target, selector, goal, priority)` | Ingenting. Tar bort ett mål ur en mobbtyps mål, som [Mobbmål](#mob-goals) säger. | `missing_capability` utan `providers`. `not_found` för ett namn som inget vanilla-mål har. `unsupported` för en typ som inte är en måldriven mobb, som en bybo. `bad_argument` för en väljare som inte är 0 eller 1, `*` eller ett mål som inte är ett id med namnrymd, eller en prioritet under -1. `conflict` för ett mål som en tidigare ändring täcker. `wrong_phase` efter laddningen. |
| `goal_move(target, selector, goal, priority, to)` | Ingenting. Ger målet prioriteten `to`. | Som `goal_remove`, och `bad_argument` för en `to` under 0. |
| `goal_add(target, selector, priority, flags, every_tick)` | Målets handtag, målet för dess `goal`-anrop. `@goal` gör det åt dig, medan pluginen laddas. | Som `goal_remove` utan `not_found`, och `bad_argument` för en prioritet under 0 eller flaggor som inte är 1, 2, 4 och 8 adderade. |
| `path_malus_set(target, path_type, malus)` | Ingenting. Sätter en mobbtyps straff för en vägtyp, som [Vägkostnader](#path-costs) säger. | `missing_capability` utan `providers`. `unsupported` för en typ som inte är en mobb. `bad_argument` för `*` eller ett mål som inte är ett id med namnrymd, en vägtyp som inte finns, eller ett straff som inte är ändligt eller är under -1. `conflict` för ett straff som en tidigare ändring satte. `wrong_phase` efter laddningen. |
| `path_block_type_set(state, path_type)` | Ingenting. Ger ett blocktillstånd en vägtyp. | `missing_capability` utan `providers`. `bad_argument` för ett tillstånd som inget block har, eller en vägtyp som ett block inte kan ha av sig självt. `conflict` för ett tillstånd som en tidigare ändring gett en typ. `wrong_phase` efter laddningen. |

## Autentisering {#authentication}

En plugin med `providers` och `auth` får göra anspråk på `auth` i ersättningsläge. Ett tomt mål eller `*` hanterar bara direkta offline-inloggningar. Använd `local:identity` för en brygga som autentiserar spelare på samma maskin.

För att välja det, lägg till plugin-id:t i `trusted-plugins` och sätt `local-identity-provider` till det id:t i `calcite.properties`. En tom inställning stänger av bryggan. Behåll `velocity-forwarding=false` i `calcite.properties`. Sätt `online-mode=true` i `server.properties`. Lämna `server-ip` tom eller sätt den till `127.0.0.1` eller `0.0.0.0`. Calcite måste öppna lyssnaren direkt, utan proxy, grind eller överlämning. När leverantören är aktiv och porten är känd inkluderar `server_started` Javas TCP-port i `game_port`.

Calcite dirigerar en inloggning till bryggan bara om namnet börjar med en punkt (`.`), motparten är `127.0.0.1` eller dess IPv4-mappade adress, och källporten inte är noll. Vanliga Java-inloggningar använder fortfarande Mojangs autentisering. För en lokal inloggning lägger `login` till `bridge=1`, `bridge_id` och `peer_port`. Kontrollera engångs-`bridge_id`, namnet och källporten mot en session som bryggan har autentiserat. En loopback-adress ensam bevisar ingen identitet.

Anropa [`auth_complete`](api/net.md#auth_complete) med `connection` innan du returnerar, eller returnera 1 och använd `token` i ett senare globalt återanrop. För att godkänna, ange ett namnlöst NBT-compound med `name`, `uuid` (fyra int) och en `properties`-lista. En lokal profil måste behålla exakt inloggningsnamnet och ha ett UUID med nollställda höga 64 bitar och låga 64 bitar som inte är noll. Ett nekande skickar angiven `reason`. Ett beslut som saknas, en krasch eller en tidsgräns nekar båda sorternas inloggning. Lokala inloggningar misslyckas också om leverantören inte är tillgänglig. Bannlysningar, vitlistan, kapacitet och dubblettkontroller gäller fortfarande.

`plugin-auth-timeout-ticks` i `calcite.properties` har standardvärdet 100 tickar (fem sekunder vid 20 TPS). Att skjuta upp förlänger aldrig den vanliga tidsgränsen för inloggning.

Om vitlistan blockerar en verifierad lokal inloggning kan Calcite föreslå `/whitelist add .Guest#0123456789abcdef` i konsolen och för spelare som får lägga till namn. Klicka för att fylla i kommandot, kontrollera namnet och skicka det sedan. De vanliga behörigheterna och `command_preprocess` gäller fortfarande. Be spelaren ansluta igen efter godkännandet.

Begäranden kräver `.` följt av 1–15 ASCII-bokstäver, siffror, understreck eller bindestreck. Upp till 64 begäranden stannar i minnet i fem minuter var. Suffixet identifierar en begäran. `/whitelist add .Guest` godtar också en unik aktuell begäran eller en ansluten, verifierad gäst. Ett cachat namn ensamt räcker inte. `/whitelist remove .Guest` matchar ett fullständigt listat namn, utan hänsyn till skiftläge och med skiljetecken tolkade bokstavligt. Tvetydiga matchningar misslyckas.

Bara en autentiserad lokal brygga utan Java-chattsession kan skicka icke-tom literal UTF-8-text på `calcite:local_chat_v1` (1–256 UTF-16-kodenheter). Den kan inte ange ett kommando, en avsändare eller en signatur. Det vanliga nekandet av chatt, filtrering, `player_chat` och spamkontroller gäller. Översatt chatt har etiketten `[Bridge]` som standard (sätt `local-identity-chat-tag=false` i `calcite.properties` för att dölja den) och har ingen Java-spelarsignatur.

## Behörighetskontroller {#permission-checks}

En `"permissions"`-leverantör besvarar varje `permission_check`, från pluginer och från vanillas kommandon. Åtgärd 0, `check`, får spelarens handtag som en little-endian `u64` och sedan noden i UTF-8. Den returnerar en byte: 1 beviljad, 0 nekad, 2 ingen åsikt, så att nodens standardvärde gäller.

Under en kontroll får leverantören bara läsa spelaren som kontrolleras: `player_location` och `player_game_mode` svarar för den spelaren, och andra spelares handtag är `stale_handle`. Ett kontrollresultat cachas i regionen resten av ticken. Om leverantören har använt 90 % av sin tickbudget, eller om kontrollen misslyckas, nekas noden i stället för att följa standardvärdet. Om leverantören inaktiveras eller ett giltigt id har angetts utan att någon har anmält sig behåller bara operatörer på nivå 4 de tillgängliga noderna tills servern startas om eller en annan plugin tar över. Med `plugin-permission-fallback=true` i `calcite.properties` gäller varje nods standardvärde. Ingen får en nod med standardvärdet `nobody`.

## Mobb-AI {#mob-ai}

En `"mob_ai"`-leverantör ersätter AI:n för en mobbtyp, eller omsluter den som [Omslutningar](#wraps) säger. Målet är typens id, som `minecraft:zombie`. För en måldriven mobb är AI:n dess mål, och för en Brain-mobb, som en bybo eller en piglin, dess Brain-tick. Där den här sidan säger att en mobbs mål körs gäller det en Brain-mobbs Brain. Vanilla flyttar fortfarande mobben, styr dess fordon och kör en måldriven mobbs sinnen. Det går inte att göra anspråk på enderdraken.

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "homing")
pub struct Homing {
    zombies: Zombies
}

// Zombies walk to the middle of the world and wait there, looking at it.
@override("mob_ai", target: "minecraft:zombie", replace: true)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    if op != 1 or input.len() < ENTITY_SNAPSHOT_SIZE { return [] }
    let me = EntitySnapshot.read(input, 0)
    let mob = Entity { raw: me.entity }
    let dx = me.x - 0.5
    let dz = me.z - 0.5
    if dx * dx + dz * dz < 4.0 {
        try ctx.mob_stop(mob)
    } else {
        try ctx.mob_navigate(mob, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    try ctx.mob_look_at(mob, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    return []
}
```

Varje tick får leverantören två anrop för varje mobb som den gör anspråk på:

- `sense`, åtgärd 0, innan någon entitet rör sig, med mobbens `EntitySnapshot`. Den bara läser: mobbarna den ser är som de var när tickens `sense`-anrop började, och funktioner som ändrar något returnerar `wrong_phase`. Det som den returnerar, upp till 4 KiB, lämnas till `act`. På Wasmtime, eller byggd från källkod i sandlådan, kan `sense` köras på en arbetare i en egen instans eller heap skapad med laddningens registreringar, inte i pluginens levande minne, så allt som `act` behöver från den måste finnas i det som den returnerar, och dess slump måste komma från `random_u64`, inte språkets egen.
- `act`, åtgärd 1, i början av mobbens egen tur, med dess ögonblicksbild som den är då, följd av det som `sense` returnerade. Dess order, nedan, gäller bara om anropet lyckas, och bara den sista av varje sort räknas, så en `mob_stop` följd av en `mob_navigate` i en `act` räknas som `mob_navigate`.

En mobb vars `sense` misslyckas, hoppas över eller returnerar mer än 4 KiB, eller som dör efteråt, får ingen `act` den ticken. I båda anropen läser `entity_snapshot` och `entities_in_box` mobbar, och `random_u64` drar från en egen ström för pluginen, skild från vanillas slump, så att en inspelning spelas upp likadant. `[mob_ai]` i `plugins/overrides.toml` låser en typ till en plugin, som `"minecraft:zombie" = "homing"`. Anspråk ändras bara mellan tickar: när pluginen som används inaktiveras behåller dess mobbar dess anspråk, utan order, till nästa tick, och sedan tar nästa anspråk över typen, eller så går de tillbaka till sina mål.

Båda anropen läser block med `block_get`, `blocks_read` och `world_top_y`, i den anropande regionen i mobbens värld. I `sense` är blocken som de var innan någon entitet rörde sig; i `act` är de som de är när mobbens tur börjar, med det som tidigare turer ändrade. `blocks_read` tar högst 4 096 block, som en kub på 16 gånger 16 gånger 16. Utanför regionen returnerar de `out_of_region`, och där en chunk inte är helt inläst `not_found`. Se [Världar och block](worlds-and-blocks.md#blocks).

Ordrarna, alla på mobben själv:

| Order | Gör | Gäller |
| --- | --- | --- |
| `mob_navigate` eller `mob_stop` | Går till en punkt, eller släpper sin väg. | Där dess mål skulle köras. |
| `mob_look_at` | Vänder huvudet mot en punkt. | Där dess mål skulle köras. |
| `entity_set_velocity` | Sätter dess rörelse. | Där dess mål skulle köras. |
| `mob_set_target` | Tar upp ett mål, eller släpper det. Ett mål som den inte kan attackera lämnar den utan mål: en död entitet, en spelare i kreativt läge eller åskådarläge, en ghast, en som en järngolem inte attackerar, eller en tämjd mobbs ägare. En mobb med en ägare tar bara upp det som en tämjd varg skulle för sin ägare: inte sin ägare, en creeper, en ghast, en tämjd varg med samma ägare, något annat tämjt djur eller tämjd häst, eller en spelare som dess ägare inte kan skada, och ingen spelare medan dess ägare är offline. Ett mål som den inte får ta returnerar ändå `ok`, och lämnar den utan mål. En creeper som beordras att ta en get behåller målet den hade, som i vanilla. | Där dess mål skulle köras. |
| `mob_attack` | Slår en entitet som den kunde ta som mål, inom sin räckvidd och synhåll, som ett närstridsmål gör. En entitet som den inte får ta, eller en utom räckvidd eller synhåll, returnerar ändå `ok`, och inget träffas. Värden lägger inte till någon nedkylning mellan slag. En mobb vars typ inte har någon attackskada, som en ko eller en häst, får `unsupported`, liksom en pytteliten slime, som inte skadar något. En mobb med attackskada men ingen närstridsattack i vanilla, som en guardian, en evoker, en illusioner, en häxa, en wither, en papegoja eller en kanin, slår med den skadan, och en slime eller magmakub med sin storlek; en creeper svingar och gör ingenting. En magmakubs beordrade slag gör sin storlek, utan de 2 som dess beröring lägger till. | Där dess mål skulle köras. |
| `entity_damage` | Skadar den som `/damage` gör, av den anfallande mobben om en anges. | När anropet returnerar. |
| `entity_heal` | Läker den. | När anropet returnerar. |
| `entity_add_effect` eller `entity_remove_effect` | Ger den en effekt som `/effect give` gör, eller tar bort en. Varje effekt är sin egen sort. | När anropet returnerar. |

Order som gäller när anropet returnerar går i ordningen för sina sista anrop, och när en dödar mobben gäller inga av dess andra order. Ett mål eller en anfallare är en mobb eller spelare i regionen: en i en annan region är `out_of_region`, en som är borta är `stale_handle`, och mobben själv som mål är `bad_argument`. Ingen spelare krediteras en plugins skada eller ett slag som den beordrar: en anfallare som är en spelare, eller ett tämjt djur eller en häst med en ägare, är `bad_argument`, och en tämjd varg vars typ en plugin ersätter ger sin ägare ingenting för det den tilldelar. Under bara omslutningar ger bara slagen som dess order tilldelar dess ägare ingenting. En mobb som en spelare skadat de senaste 100 tickarna räknas ändå som den spelarens dödande, som med `/damage` i vanilla.

Händelser, uppgifter och kommandon kan också ge `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` och `mob_attack` till en mobb även om ett plugin ersätter dess AI. Om båda ger en order av samma typ gäller leverantörens order. Se [Order till mobbar](entities.md#mob-orders).

När ingen plugin längre ersätter en typ, eller en annan plugin tar över den, släpper dess mobbar målet som pluginen gav dem när nästa tick börjar; till dess behåller en plugin som inaktiverats under ticken sitt anspråk, utan order. En ändring av bara en typs omslutningar släpper ingenting, eftersom dess mål fortfarande körs. Effekter som en plugin gav finns kvar, som `/effect give` lämnar dem.

`sense` kan anropa [tjänster som bara frågar](services.md). `act` kan också anropa tjänster som listas i `act_services`, med poster och order för den agerande mobben förberedda tills `act` lyckas.

### Omslutningar {#wraps}

Ett `"mob_ai"`-anspråk utan `replace: true` omsluter typens AI i stället för att ersätta den. Varje tick körs en typs anspråk som en kedja: dess omslutningar, högsta `priority` först och sedan pluginen som laddades först, sedan ersättningen som vinner som [Vem som vinner](#who-wins) säger, sedan vanillas AI. En `[mob_ai]`-låsning väljer ersättningen och lämnar omslutningarna i fred. Värden anropar det första lagret, och varje lagers `sense` och `act` kan skicka anropet vidare:

- `provider_call_next(claim, input)` kör nästa lagers samma åtgärd med `input` och returnerar dess utdata. `claim` är anspråket som anropet kom för, och `input` är hela indata, med åtgärden först, som lagret fick den eller ändrade den.
- `provider_call_vanilla(claim, input)` hoppar över resten av kedjan och kör vanillas.
- Vanillas `sense` returnerar ingenting, och vanillas `act` kör mobbens mål.

Värden skickar indata och utdata vidare som de är. Var och en av de två funktionerna körs en gång i en åtgärd: ett andra anrop returnerar `wrong_phase`. Ett lager som inte anropar någon av dem avslutar kedjan där.

Med `@override` har anspråkets del båda som funktioner som tar åtgärden och resten av indata som funktionen fick dem:

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "watchers")
pub struct Watchers {
    zombies: Zombies
}

// Zombies keep their goals, but look at the middle of the world.
@override("mob_ai", target: "minecraft:zombie")
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let out = try Zombies.call_next(ctx, op, input)
    if op == 1 and input.len() >= ENTITY_SNAPSHOT_SIZE {
        let me = EntitySnapshot.read(input, 0)
        try ctx.mob_look_at(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    }
    return out
}
```

Målen körs där kedjan nådde vanilla bland lagrens order. Order som getts före det gäller innan målen körs, och order som getts efter det gäller efter dem: en `mob_set_target` före `provider_call_next` är målet som vanillas närstridsmål fortsätter med, och en `mob_look_at` efter det vinner över `LookAtPlayerGoal`. Bara den sista av varje sort räknas på varje sida. Skada, läkning och effekter gäller när det första lagrets `act` returnerar, var de än kom ifrån. Där kedjan aldrig når vanilla körs inga mål den ticken, och mål som körs förblir som de var, utan att ticka eller stoppa. Mål som pluginer lagt till med `goal_add` körs med typens mål.

Ett lagers anrop körs på sin anropares tid som en tjänsts anrop gör, enligt reglerna i [Tjänster](services.md#time): det startar bara medan dess anropare har mer än sin reserv på 1 ms kvar, dess tak är det minsta av dess egen budget och det som dess anropare har kvar minus den reserven, och ett som stoppas eller slutar sent ångras med `budget_exceeded` eller `service_failed`. Skillnaden är att ett lagers tid är dess egen, ur dess egen tickbudget, och debiteras inte dess anropare. Bara lagret som överskred bär skulden: ett inre lager som slutade i tid skuldbeläggs inte när ett yttre överskrider efter det.

Ett lager vars anrop misslyckas, kraschar eller får slut på tid lämnar den statusen till lagret som anropade det, och dess order kastas. Det lagret kan fortsätta, till exempel med `provider_call_vanilla`. En anropskedja går högst 4 nivåer djupt, som tjänsters gör: i en kedja med fler än 5 lager returnerar det femtes anrop vidare `denied`.

När ett lagers plugin inaktiveras under en tick returnerar anropen som når det `stale_handle`. Från nästa tick körs kedjan utan det, som med en ersättning.

En behörighetsleverantör kan också vara ett lager. En kontroll som den inte kan besvara nu, för att den körs uppåt i kedjan eller är pluginen som frågar inifrån sin egen `act`, får nodens standardvärde, som cachas för ticken som varje svar. En leverantör som behöver sina egna svar där bör behålla dem i sitt eget tillstånd, inte fråga värden.

## Brain-scheman {#brain-schedules}

Använd `brain_sensor_edit` och `brain_behavior_edit` vid laddningen för att ta bort eller ändra ordning på inbyggda poster för Brain-mobbar som bybor. Inget AI-anspråk behövs. En beteendeposition är relativ till sin aktivitet.

## Mobbmål {#mob-goals}

En plugin kan ändra en måldriven mobbtyps mål utan att ta över dess AI: ta bort ett vanilla-mål med `goal_remove`, ge ett en annan prioritet med `goal_move`, eller lägga till ett eget mål med `goal_add`, som `@goal` anropar åt dig. Dessa kräver behörigheten `providers` och fungerar bara medan pluginen laddas. Var och en gäller varje mobb av typen: de som skapas från och med då, och de som redan är inlästa från nästa tick.

```calx
import calcite.{AbiError, Entity, EntitySnapshot, GOAL_PHASE_CAN_CONTINUE, GOAL_PHASE_CAN_USE, GOAL_PHASE_START, GOAL_SELECTOR_GOALS, GlobalCtx, RegionCtx, Vec3}
import calcite.attrs.{goal, plugin}
import calcite.kit.{Part}

@plugin(id: "homebound")
pub struct Homebound {
    edits: Edits
    go_home: GoHome
}

// Zombies don't break doors, and look around before they stroll.
pub struct Edits {}

impl Part for Edits {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.goal_remove(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("BreakDoorGoal"), -1)
        try ctx.goal_move(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("RandomLookAroundGoal"), 8, 6)
    }
}

// A zombie more than 32 blocks from the middle of the world walks back, unless a goal
// with a lower number, such as its attack at 2, holds its legs.
@goal("minecraft:zombie", priority: 4, flags: 1)
pub fn go_home(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool ! AbiError {
    let far = me.x * me.x + me.z * me.z > 1024.0
    if phase == GOAL_PHASE_CAN_USE or phase == GOAL_PHASE_CAN_CONTINUE {
        return far
    }
    if phase == GOAL_PHASE_START {
        try ctx.mob_navigate(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    return false
}
```

Mål namnges efter sitt vanilla-klassnamn utan paket, som `RandomStrollGoal`, i typens mål (`GOAL_SELECTOR_GOALS`, 0) eller dess målmål (`GOAL_SELECTOR_TARGETS`, 1), på prioriteten som typen lägger till dem med, eller -1 för varje prioritet.

- Ett namn som inget vanilla-mål har returnerar `not_found`, eftersom det är ett stavfel.
- Ett namn som typen inte lägger till, eller bara lägger till i vissa tillstånd, som `BreakDoorGoal`, som en zombie bara lägger till när den kan bryta dörrar, godtas. Det gäller varhelst typen lägger till målet, även senare, när ett vapen eller svårighetsgraden ändras och mobben lägger till målet igen.
- En ändring av ett mål som en tidigare ändring redan täcker, av den här pluginen eller en annan, på samma prioritet eller med någon av dem på -1, returnerar `conflict`, så att pluginen som laddades först behåller målet. Två ändringar av ett mål kombineras aldrig.
- Ett mål som flyttas till en prioritet som ett annat mål har behåller sin plats i den ordning som typen lägger till sina mål, vilket är ordningen som väljaren frågar dem i: av två mål med samma prioritet frågas det som typen lägger till först först. Som i vanilla tar ett mål kontrollerna från ett mål som körs bara när dess prioritetsnummer är lägre, så mål med samma prioritet ersätter inte varandra.

Ett borttaget mål stannar i listan men startar aldrig, och drar ingen slump, så resten av målen körs som de skulle utan det. Ett som körs när ändringen tillämpas stoppas vid mobbens nästa fullständiga måltick genom sin egen `stop`.

`@goal(target, priority:, flags:, targets:, every_tick:)` sätts på `fn(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool`, som också kan misslyckas med `AbiError`. Den lägger till målet efter typens egna, på `priority`, 0 eller mer. `flags` är kontrollerna som det tar, adderade: 1 rörelse, 2 blick, 4 hopp, 8 mål. `targets: true` lägger till det bland målmålen. `every_tick: true` tickar det varje tick, där de flesta vanilla-mål tickar varannan tick. Mål som flera pluginer lägger till en typ kommer i laddningsordning.

Målets väljare anropar funktionen genom `"mob_ai"`s åtgärd 2, `goal`, med målets handtag som mål. Inget `"mob_ai"`-anspråk behövs. `phase` är en av dessa, och `me` är mobben som den är vid anropet:

| Fas | Värde | Frågas | Svar |
| --- | --- | --- | --- |
| `GOAL_PHASE_CAN_USE` | 0 | Vid varje fullständig måltick, varannan tick, medan det inte körs och var och en av dess kontroller är fri eller hålls av ett mål som körs med ett högre nummer. | Om det startar. |
| `GOAL_PHASE_CAN_CONTINUE` | 1 | Vid varje fullständig måltick medan det körs. | Om det fortsätter. |
| `GOAL_PHASE_START` | 2 | När det startar. | Läses inte. |
| `GOAL_PHASE_STOP` | 3 | När det stoppas: det sa nej, ett mål tog dess kontroller, eller dess kontroller inaktiverades, som när mobben rider. | Läses inte. |
| `GOAL_PHASE_TICK` | 4 | Medan det körs, varannan tick, eller varje tick med `every_tick`. | Läses inte. |

Anropen körs på serverns tråd mitt i mobbens tur, och vad de får göra beror på fasen:

- `can_use` och `can_continue` bara läser, som `sense` gör. `block_get`, `blocks_read`, `world_top_y`, `entities_in_box`, `entity_snapshot` och `random_u64` fungerar. Funktioner som ändrar något returnerar `wrong_phase`.
- `start`, `stop` och `tick` kan också styra mobben med `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` och `mob_attack`. Dessa gäller när anropet returnerar, bara den sista av varje sort, som en `act`s order gör. `entity_damage`, `entity_heal`, `entity_add_effect` och `entity_remove_effect` returnerar `wrong_phase`.
- `mob_set_target` och `mob_attack` kan namnge vilken mobb som helst inom mobbens följavstånd. En annan mobb än dess mål, mobben som skadade den och mobbarna som dess typ jagar läses som den var innan någon entitet rörde sig den här ticken, som `entities_in_box` visar den. `mob_set_target` med en mobb utom räckvidd rensar målet, och `mob_attack` med en gör ingenting.
- I varje fas läses block som de är vid anropet, med det som tidigare turer den här ticken ändrade, medan `entities_in_box` och andra mobbars handtag ser mobbarna som de var innan någon entitet rörde sig den här ticken. `goal_remove`, `goal_move` och `goal_add` returnerar `wrong_scope`, funktioner som ändrar spelare eller skickar payloads returnerar `wrong_phase`, och `service_call` returnerar `denied`.

Ett anrop som kraschar, får slut på tid eller returnerar ett fel svarar nej i `can_use` och `can_continue`, och gör ingenting i de andra faserna. En `stop` som dess plugin inte kan besvara släpper mobbens väg där målet håller rörelsekontrollen, och dess mål där det håller målkontrollen. En plugin som inaktiveras under en tick tillfrågas inte om något mer och svarar nej till nästa tick. Då ångras dess ändringar: borttagna mål kommer tillbaka, flyttade mål går tillbaka till sina prioriteter, och dess egna mål tas bort utan ett `stop`-anrop, där en mobb som ett av dem kördes i släpper sin väg och sitt mål som ovan. En typ med `"mob_ai"`-anspråk kör sina mål, pluginmål inräknade, bara där dess anspråkskedja når vanilla, som [Omslutningar](#wraps) säger, så aldrig under en ersättning som inte anropar vanilla.

En typ med ett pluginmål tickar bara på serverns tråd, aldrig på arbetartrådar, eftersom dess mål anropar pluginen mitt i varje mobbs tur. Ett pluginmål kostar ticktid: 200 zombier med ett som svarar direkt, bredvid 400 andra mobbar, lade till 3,7 ms per tick i en region och 1,9 ms över fyra. Att ta bort eller flytta mål tar inte bort en typ från arbetartrådar.

## Vägkostnader {#path-costs}

En plugin kan ändra vad mobbars vägar kostar utan att ta över vägsökningen. `path_malus_set` sätter en mobbtyps straff för en [vägtyp](api/types.md#pathtype), vanillas `setPathfindingMalus`, och `path_block_type_set` ger ett blocktillstånd vägtypen som vägsökningen ger det. Dessa kräver behörigheten `providers` och fungerar bara medan pluginen laddas.

```calx
import calcite.{AbiError, GlobalCtx, PATH_TYPE_DAMAGING, PATH_TYPE_WATER, REGISTRY_BLOCK, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "thorns")
pub struct Thorns {
    paths: Paths
}

// Zombies keep out of water, and every mob's paths keep a block away from thorns.
pub struct Paths {}

impl Part for Paths {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.path_malus_set(String("minecraft:zombie"), PATH_TYPE_WATER, -1.0f32)
        let thorns = try ctx.registry_register(REGISTRY_BLOCK, String("thorns"), try nbt(#"{template: "minecraft:dead_bush"}"#))
        let state = try ctx.block_states_register(thorns, try nbt(#"{}"#))
        try ctx.path_block_type_set(state, PATH_TYPE_DAMAGING)
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Att registrera blocket kräver också behörigheten `registries`.

- Ett straff gäller varje mobb av typen: de som skapas från och med då, och de som redan är inlästa från nästa tick. Det gäller över typens eget straff och över varje ändring som mobbens mål eller navigering gör av det senare, som en vargs vattenstraff medan den följer sin ägare. -1 håller vägar borta från block av den vägtypen, 0 lägger inte till något, och ett större värde lägger till så mycket för varje steg in i ett.
- Ett blocktillstånds vägtyp gäller varje mobb från nästa tick. De öppna blocken runt det får sina typer från det som i vanilla: bredvid ett `damaging`-tillstånd är de `damaging_in_neighbor`, som kostar 8 om inte ett straff ändrar det. Ett tillstånd kan bara få en typ som ett block kan ha av sig självt: `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` eller `damage_cautious`.
- Ett vanilla-tillstånds id kommer från `block_state_resolve`, som `minecraft:short_grass`, och id:na för pluginens egna blocks tillstånd från `block_states_register`.
- Ett andra straff för samma typ och vägtyp, eller en andra vägtyp för samma tillstånd, från den här pluginen eller en annan, returnerar `conflict`, så att pluginen som laddades först behåller det.
- Ingen vägsökning anropar pluginen, så mobbar fortsätter att söka på arbetartrådar, och en inspelning spelas upp likadant.
- En mobb behåller en väg som den redan har hittat tills den letar efter en annan, så en ändring, och dess ångrande, ändrar bara vägarna som mobbar hittar från och med då.

När pluginen inaktiveras, eller laddas om till en version som inte längre gör en ändring, ångras ändringen vid nästa tick: mobbar går tillbaka till sin typs straff, med eventuell ändring som deras mål gjort, och tillstånd till sina egna vägtyper.

## Strid {#combat}

En `"combat"`-leverantör räknar ut en träffs siffror: vad rustning, Motstånd, förtrollningar och en häxas motstånd lämnar av dess skada, vad den gör mot offrets skadenedkylning, och hur den knuffar sitt offer. Målet är typen för entiteten som träffas, som `minecraft:zombie` eller `minecraft:player`, eller `*` för varje typ. En plugins anspråk på en typ ersätter dess eget `*`-anspråk för den typen.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{override, plugin}
import std.bytes.{f32_le, put_f32_le}

@plugin(id: "tough")
pub struct Tough {
    zombies: Zombies
}

// Zombies take half the damage vanilla leaves them.
@override("combat", target: "minecraft:zombie", replace: true, ops: 1)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let vanilla = try Zombies.call_vanilla(ctx, op, input)
    var out = List<u8>()
    put_f32_le(mut out, f32_le(vanilla, 0) / 2.0f32)
    return out
}
```

En träff frågar tre åtgärder:

- `invulnerability`, åtgärd 2, när träffen möter offrets skadenedkylning. Den svarar med en `CooldownOut`: träffen ignoreras, räknas för skadan utöver den förra träffens, eller räknas hel och startar en ny nedkylning.
- `damage`, åtgärd 0, när träffen räknas. Den svarar med skadan som återstår för absorption och hälsa, som en little-endian `f32`.
- `knockback`, åtgärd 3, varje gång träffen knuffar sitt offer: skadans egen knuff, en attacks extra knuff, ett sveps, en projektils från dess vapen, och en spelares knuff från en träff som deras sköld blockerar en del av. En explosion frågar den också, för varje levande entitet som den knuffar. Indatans `KnockbackIn` anger vilken knuff det är, hur hård, vad offret motstår av den och dess riktning, med varje riktning som vanilla slumpar redan slumpad. Den svarar med offrets nya hastighet, som en `Vec3`.

`attack_strength`, åtgärd 1, körs för spelares och mobbars närstrid före målets skadeflöde. Den använder anfallarens typ, inte offrets, för att välja kedjan. `damage` ersätter den förberedda grundskadan; förtrollningarnas separata bidrag förblir vanillas. För spelare åsidosätter `sweep` och `critical` de förberedda besluten, och svepskadan använder den ersatta grunden. Mobbar har inget av besluten: båda fälten är noll i indata, och deras värden i svaret ignoreras. [Leverantörsreferensen](api/providers.md#combat) ger varje åtgärds indata- och utdatabytes.

`sweep`, åtgärd 5, körs för varje berättigat sekundärt mål i vanillas ordning på anfallarens kedja. Den kan utelämna ett mål eller ersätta dess grundsvepskada före förtrollningar och skalning efter attackstyrka. Den kan inte lägga till mål, gå förbi PvP- eller lagregler eller ändra knuffen. Rustningsställ använder bara träffbeslutet.

`shield`, åtgärd 4, använder den blockerande spelarens kedja efter behörighetskontrollerna och före slitaget. Den kan ändra hur mycket skada skölden blockerar och grundtiden som det anfallande vapnet inaktiverar den. Servern tillämpar fortfarande slitage, anfallarens svar, knuffar, nedkylning och ljud.

Varje åtgärd kör kedjan för typen som träffas: dess omslutningar, på typen och på `*`, högsta `priority` först och sedan pluginen som laddades först; sedan en ersättning, ett anspråk på själva typen där ett täcker åtgärden och annars ett `*`-anspråk, vald som [Vem som vinner](#who-wins) säger; sedan vanilla. `[combat]` i `plugins/overrides.toml` låser ersättningen för en typ eller för `*`, som `"minecraft:zombie" = "tough"`. En typs låsning väljer bland `*`-anspråken där ingen plugin gör anspråk på själva typen, och en `*`-låsning går förbi en typ som dess plugin gör anspråk på separat. Ett lager skickar vidare åtgärden en gång, med sin dels `call_next` eller dess `call_vanilla` men inte båda, och med åtgärdens hela indata, ändrad eller inte. Ett andra anrop får `wrong_phase`. Vanillas svar räknas ut från den indatan ensam, så en omslutning kan ändra en träff genom att ändra det som den skickar vidare. `ops:` på `@override`, eller `provider_claim_ops`, begränsar ett anspråk till vissa åtgärder, `1 << op` för var och en. För de andra körs kedjan som om anspråket inte fanns.

Åtgärder körs på serverns tråd mitt i träffen, och bara läser: funktioner som ändrar något returnerar `wrong_phase`, och `service_call` och `event_fire` returnerar `denied`. Offrets `EntitySnapshot` och `DamageSource` i indata är träffens egna, aktuella. Andra entitetsläsningar är inte aktuella. `entity_snapshot`, `entities_in_box` och spelarläsningarna ser offrets nivå som den var när ticken började, före dess paket, eller, för en träff i en uppgift mellan tickar som ett RCON-kommandos, när den uppgiften började, eller, för en som pluginers ändringar mellan tickar utanför en uppgift orsakar, när de ändringarna tillämpas. En anfallare som flyttade tidigare i ticken läses där den var då, och en projektil hittas inte. En anfallare som återuppstod, bytte dimension eller anslöt sedan dess namnges i `DamageSource` med handtaget hen har nu, som `entity_snapshot` inte känner till ännu, så den ger `stale_handle`. Efter en omladdning i ticken läses entiteter som de var när omladdningen slutade. Blockläsningar är aktuella vid träffen, som i [Mobbmål](#mob-goals). `random_u64` drar från en egen ström för pluginen, skild från vanillas slump, så att en inspelning spelas upp likadant.

Ett anrop som kraschar, får slut på tid, returnerar ett fel eller svarar utanför intervallet får vanillas svar för den träffen, liksom åtgärden när dess första lagers plugin inaktiverades under ticken. Där ett senare lager misslyckas får lagret som gav det åtgärden inget svar utan en status: `service_failed` där det kraschade, svarade utanför intervallet eller överskred sin egen tid, `budget_exceeded` där det överlämnande lagrets tid tog slut, `stale_handle` där dess plugin inaktiverades under ticken, eller annars felet det returnerade. Det överlämnande lagret svarar eller misslyckas sedan på egen hand. Utanför intervallet är ett `damage`-svar som inte är 4 byte, eller är negativt, NaN eller oändligt; eller ett `invulnerability`-svar som inte är en `CooldownOut`, har ett okänt utfall, är `full` med en nedkylning utanför 0 till 1200 tickar, eller är `excess` för skada som inte är större än `last_hurt`; eller ett `knockback`-svar som inte är en `Vec3`, eller har en del som är NaN, oändlig eller mer än 10 åt något håll.

En mobb vars typ ett anspråk täcker för `damage`, `invulnerability` eller `knockback` tickar på serverns tråd, aldrig på en arbetartråd, eftersom dess skador anropar pluginen mitt i dess tur. Ett `*`-anspråk som täcker de åtgärderna håller därför varje levande mobb på serverns tråd, utom typerna som dess plugin gör anspråk på separat för ingen av de åtgärderna, och servern loggar en rad vid laddningen för varje plugin som gör ett sådant. Gör anspråk på typerna du ändrar i stället, eller begränsa ett `*`-anspråk med `ops:` till åtgärder som inte håller kvar mobbar där. Ett `minecraft:player`-anspråk håller ingen mobb där.

Att flytta mobbar till serverns tråd kan ordna deras effekter, som id:n och seeds för deras drops, annorlunda mot mobbar i andra regioner, så paketen kan skilja sig från en körning utan plugin, även där varje lager skickar vidare varje åtgärd oförändrad och varje träff får vanillas svar. De är desamma på en arbetare eller många och vid en uppspelning. `mob_ai`-anspråk flyttar mobbar på samma sätt.

## Blockregler {#block-rules}

En `"block_rules"`-leverantör tar över vad ett block gör, vanilla eller eget. Målet är blockets id, som `minecraft:redstone_lamp`, eller ett eget blocks. `*` misslyckas med `unsupported`, eftersom ett anspråk på varje block skulle göra varje grannuppdatering till ett pluginanrop. En plugin kan göra anspråk på ett eget block som en annan plugin lägger till, även en som laddas efter den. Ett mål som inte namnger något block när alla pluginer har laddats gör inte anspråk på något.

```calx
import calcite.{AbiError, BLOCK_RULE_ACTION_KEEP, BlockRuleAnswer, RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "steady")
pub struct Steady {
    lamps: Lamps
}

// Redstone lamps stay as they are when a block beside them changes.
@override("block_rules", target: "minecraft:redstone_lamp", replace: true, ops: 1)
pub fn lamps(_ctx: RegionCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    return BlockRuleAnswer { action: BLOCK_RULE_ACTION_KEEP }.encode()
}
```

`neighbor_changed`, åtgärd 0, körs där vanillas `neighborChanged` skulle: när ett block bredvid blocket med anspråk ändras, för varje sorts grannuppdatering, och också för block som sten som vanillas snabba vägar hoppar över. Dess indata är en `BlockNeighborCall`, och den svarar med en `BlockRuleAnswer`:

- `vanilla`: blockets egen kod körs, som utan anspråk. För ett eget block är det dess malls kod och sedan dess `neighbor`-återanrop.
- `keep`: ingenting körs, och blocket förblir som det är. Ett eget blocks `neighbor`-återanrop körs inte heller.
- `set`: blocket blir svarets tillstånd, som `setBlock` gör med flaggorna 3, och inget annat körs, återanropet inräknat.

`random_tick`, åtgärd 1, tar en `BlockTickCall` och returnerar samma `BlockRuleAnswer`. Den körs bara för tillstånd som redan tickar slumpmässigt. För ett eget block kör bara `vanilla` dess mall och sedan dess `random_tick`-återanrop. Vätskan får fortfarande sin separata slumpmässiga tick baserad på tillståndet vid träffen.

`redstone_power`, åtgärd 2, körs när nivån frågar ett block med anspråk efter svag eller direkt ström. Dess indata är en `BlockPowerCall`: `face` är vanillas riktning från läsaren mot blocket, och `direct` är 0 för svag ström eller 1 för direkt ström. Returnera en little-endian `i32` från 0 till 15. Ett anspråk ändrar varken om blocket är en signalkälla eller om det leder, och körs aldrig i världsgenereringen. För att bara göra anspråk på den här åtgärden, ange `ops: 4` eller anropa `provider_claim_ops` med masken 4 vid laddningen.

[Leverantörsreferensen](api/providers.md#block_rules) ger varje åtgärds indata- och utdatabytes.

Varje åtgärd kör blockets kedja: dess omslutningar, högsta `priority` först och sedan pluginen som laddades först; sedan en ersättning, vald som [Vem som vinner](#who-wins) säger; sedan vanilla. `[block_rules]` i `plugins/overrides.toml` låser ersättningen för ett block, som `"minecraft:redstone_lamp" = "steady"`. Ett lager kan anropa sin dels `call_next` och `call_vanilla` högst en gång var. Vanillas grannsvar är `vanilla`, som kör blockets kod efter att kedjan returnerat. Dess strömsvar läser blockets aktuella vanilla-ström utan att gå in i kedjan igen. En kedja som skickar vidare varje åtgärd ändrar ingenting. En tick kör anspråken från pluginerna som är aktiverade när den startar.

Åtgärder körs på serverns tråd mitt i uppdateringen, och bara läser: funktioner som ändrar något returnerar `wrong_phase`, och `service_call` och `event_fire` returnerar `denied`. Blockläsningar är aktuella, som nivån är vid uppdateringen. `random_u64` drar från en egen ström för pluginen, skild från vanillas slump, så att en inspelning spelas upp likadant.

Ett anrop som kraschar, får slut på tid, returnerar ett fel eller svarar utanför intervallet får vanillas svar för den uppdateringen eller strömläsningen. För grannar är utanför intervallet en felformad `BlockRuleAnswer`, en okänd åtgärd, eller `set` med ett tillstånd som servern inte har. För ström är det allt annat än en `i32` från 0 till 15. En krets kan falla tillbaka på vanilla-ström mitt i en tick om dess plugin får slut på tickbudget.

## Vätskeregler {#fluid-rules}

Gör anspråk på `minecraft:water` eller `minecraft:lava`, inklusive vatten i vattenfyllda block. Anspråk kan omsluta eller ersätta endera åtgärden med masken `1` för `scheduled_tick`, `2` för `spread`, eller `3` för båda. Anrop kan läsa den aktuella världen men inte ändra den.

`scheduled_tick` körs bara om en schemalagd tick fortfarande matchar den aktiva vätskan. Svara med vanilla, behåll cellen oförändrad den här ticken, eller åsidosätt förlusten per block, lutningsavståndet, grundfördröjningen och källomvandlingen. `spread` körs precis före varje vald placering. Ett veto hoppar över den placeringen utan att söka efter ett annat mål.

Delegering till vanilla returnerar en markör utan att tillämpa ändringar. Servern tillämpar det slutliga svaret en gång och använder vanilla vid ett misslyckat eller ogiltigt svar. Efterbearbetning av chunkar, bubbelpelare, slumpmässiga lavatickar och entitetsströmmar anropar inte den här leverantören.

## Vägsökning {#pathfinding}

Gör anspråk på `pathfinding` för en mobbtyp i ersättnings- eller omslutningsläge. `provider_claim_ops` väljer `find_path`, `node_cost` eller båda. `find_path` får ett eller flera på varandra följande `BlockPos`-mål utan antal; layouten för ett mål är oförändrad. En ersättningsväg använder målet som ligger närmast dess sista vägpunkt enligt Manhattanavstånd, och lika avstånd avgörs i indatans ordning. `node_cost` gäller fortfarande bara sökningar med ett mål.

`find_path` returnerar ordnade `BlockPos`-vägpunkter, eller ett tomt svar för ingen väg. Skicka den ursprungliga indatan till `provider_call_next` för att lämna över till nästa anspråk. `provider_call_vanilla`, eller `provider_call_next` efter det sista anspråket, returnerar en enda nollbyte som en vanilla-markör, inte en väg. Pluginer kan skicka markören vidare eller ersätta den, men kan inte granska eller ändra vanilla-vägen. När kedjan returnerar kör servern en vanilla-sökning utan kostnad om det slutliga svaret är markören, anropet kraschar eller svaret är ogiltigt. En giltig ersättning kör ingen sökning. `node_cost` prissätter bara sökningar som inte fångas upp av `find_path`. Den ersätter kandidatens vanilla-straff; ett negativt svar blockerar noden.

## Leverantörer {#providers}

Varje leverantör namnger featuren som den behöver. En plugin kan kontrollera en feature med `has_feature` innan den förlitar sig på den.

| Leverantör | Feature | Åtgärder | Vad den täcker |
| --- | --- | --- | --- |
| `"worldgen"` | `worldgen` | 0 `stage`, 1 `spawn_position`, 2 `locate_structure`, 3 `init`, 4 `shutdown`, 5 `locate_biome`, 6 `base_height` | Chunkgenerering för en dimension, hel eller per steg. Se [Världsgenerering](worldgen.md). |
| `"chunk_storage"` | `dynamic_worlds` | 0 `load`, 1 `save`, 2 `flush` | De äldre lagringsåtgärderna för hela chunkar, som det inte går att göra anspråk på. En plugin erbjuder en världs lagring med `storage_claim` i stället. Dess lagerfiler stöder `storage_file_read_at`, `storage_file_write_at` och `storage_file_size`. `storage_current_handle` returnerar lagringshandtaget i alla lagringsanrop. Se [chunklagring](../../../../../docs/plugins/STORAGE.md) (på engelska). |
| `"mob_ai"` | `providers` | 0 `sense`, 1 `act`, 2 `goal` | En mobbtyps AI, i en skrivskyddad fas och en ändrande fas, och målen som pluginer lägger till. |
| `"pathfinding"` | `providers` | 0 `find_path`, 1 `node_cost` | Vägsökningar och nodkostnader för mobbar. |
| `"spawning"` | `providers` | 0 `natural`, 1 `special`, 2 `spawner_block`, 3 `trial_spawner`, 4 `caps`, 5 `raid_wave`, 6 `spawner_minecart` | Naturliga och särskilda spawners. |
| `"combat"` | `providers` | 0 `damage`, 1 `attack_strength`, 2 `invulnerability`, 3 `knockback`, 4 `shield`, 5 `sweep` | Skada, rustning, förtrollningar, knuff, svep, sköldar och skadenedkylningen. Se [Strid](#combat). |
| `"physics"` | `providers` | 0 `move` | Förflyttning före kollision för serverstyrda mobbar med anspråk. |
| `"block_rules"` | `providers` | 0 `neighbor_changed`, 1 `random_tick`, 2 `redstone_power` | Blockbeteende, för egna och vanilla-block. Se [Blockregler](#block-rules). |
| `"fluid_rules"` | `providers` | 0 `scheduled_tick`, 1 `spread` | Schemalagd spridning av vatten och lava. Se [Vätskeregler](#fluid-rules). |
| `"loot"` | `providers` | 0 `roll` | Slag i loot-tabeller. Se [Loot](#loot). |
| `"recipes"` | `providers` | 0 `match` | Receptmatchning och resultat. Se [Recept](#recipes). |
| `"trades"` | `providers` | 0 `offers` | Erbjudanden från bybor och vandrande handlare. |
| `"auth"` | `providers`, `auth` | 0 `login` | [Direkta offline-inloggningar och betrodda lokala identiteter](#authentication). |
| `"permissions"` | `providers` | 0 `check` | Behörighetskontroller. |
| `"view"` | `providers` | 0 `chunk`, 1 `entity` | Vad varje spelare får skickat, för block och förklädnader per spelare. |
| `"feature"` | `feature_types` | 0 `place` | En featuretyp från pluginen, för datapakets features. Se [Featuretyper](worldgen.md#feature-types). |

[Leverantörsreferensen](api/providers.md) ger varje åtgärds indata- och utdatabytes.

Routas i dag: `"auth"`, `"block_rules"`, `"combat"`, `"feature"`, `"fluid_rules"`, `"loot"`, `"mob_ai"`, `"pathfinding"`, `"permissions"`, `"physics"`, `"recipes"`, `"spawning"`, `"trades"`, `"worldgen"`. Att göra anspråk på någon annan leverantör misslyckas med `unsupported`, så en plugin med en `@override` för den laddas inte. Varje åtgärd för de här leverantörerna anropas. Ett `"worldgen"`-anspråk som görs utan `stages:` täcker bara steget `terrain`.

Gör anspråk på `spawning` på en mobbkategori med namnrymd som `minecraft:monster` för `natural`, eller på `minecraft:phantom`, `minecraft:patrol`, `minecraft:cat`, `minecraft:zombie_siege` eller `minecraft:wandering_trader` för `special`. Båda åtgärderna returnerar en binär NBT-lista (tom för att undertrycka) eller byte `0` för vanilla. Använd `provider_claim_ops` för att aktivera `caps` på en kategori och åsidosätta dess globala, regionala eller lokala gräns. Gör anspråk på `minecraft:spawner` eller `minecraft:trial_spawner` för att delegera, hoppa över eller ersätta SpawnData för en förfallen cykel eller ett förfallet försök. Spawning under chunkgenerering dirigeras inte.

Gör ett separat anspråk på `minecraft:spawner_minecart` för `spawner_minecart` (åtgärd 6, API 1.126). Servern frågar en gång före de försök som `SpawnCount` anger för varje aktuell cykel. Använd `cart` för att skilja vagnarna åt under anropet även om de står i samma block. Handtaget ger ingen åtkomst till entiteten. Spara det inte. `world` anger dimensionen och `pos` blocket där vagnen står. Returnera byte `0` för att använda `spawn_data`, byte `1` för att hoppa över alla försök utan att starta om väntetiden eller ett nytt SpawnData-compound som bara gäller denna cykel. Vid ogiltiga svar, okända entitetstyper eller spelartypen används ursprungliga data.

Gör anspråk på `minecraft:raid` för `raid_wave`. Servern anropar den en gång efter att vågens block valts, innan sammansättningen slumpas. Delegering returnerar vanilla-markören, inte de slumpade mobbarna. Att hoppa över flyttar fram en våg och behåller den vanliga nedräkningen. Servern validerar hela ersättningen mot vanillas maxvärden för varje typ, svårighetsgrad, våg och bonusstatus, inklusive de vanliga ryttarna som den lägger till och sätter upp. Positioner stannar inom det valda blocket på vanilla-höjd. Värden behåller rädens tillstånd, bossmätaren, omenet, kaptenerna, spårningen av plundrare och räkningen av vågor.

För en ersättning av en patrull leder den första godtagna pillagern patrullen; servern tillämpar vanillas patrulluppsättning på pillagerna. För varje godtagen vandrande handlare i en ersättning av handlare sätter servern dess hem, letar efter platser för dess två kopplade lamor och återställer chansen att handlare spawnar.

`"physics"` kör `move` före kollision under en serverstyrd mobbs egen förflyttning när det finns anspråk på den. Gör anspråk på en konkret vanilla-mobbtyp; omslutningar körs efter prioritet, sedan laddningsordning, följt av den vinnande ersättningen. Det skrivskyddade anropet får subjektets aktuella ögonblicksbild och den önskade förflyttningen. Returnera en ändlig vektor upp till 10 block på varje axel eller skicka vidare den ursprungliga rörelsen oförändrad. Ogiltiga svar använder vanilla. Kollision, fallskada, blockeffekter och rörelsen för spelare, fordon och projektiler förblir vanillas.

## Loot {#loot}

Leverantör 8, åtgärd 0 (`roll`), körs efter att servern har slagit i en loot-tabell som en plugin gör anspråk på. Gör anspråk på en tabell med dess hela id, till exempel `minecraft:gameplay/piglin_bartering` eller `minecraft:entities/blaze`. Omslutningar körs efter fallande prioritet, sedan laddningsordning, följt av den vinnande ersättningen.

Servern slår innan den frågar, så ett anspråk ändrar aldrig vad vanilla drar. Delegera en gång med den ursprungliga indatan. `provider_call_next` går till nästa lager eller till vanilla, och `provider_call_vanilla` returnerar stackarna som redan har dragits.

Efter `import calcite.loot_roll.{LootRoll}` använder du `try LootRoll.read(op, input)` i en `@override`-hanterare eller `try LootRoll.from_input(input)` för hela bufferten från `invocation_input`. Både det sparade verktyget `tool` och varje entitetsroll är valfria i ögonblicksbilden. Exempelvis kan `attacking_player` saknas, och även profilen `player` är valfri. Okända fält ignoreras. Fel åtgärd, felaktiga fält eller extra byte på slutet ger `bad_layout`. Skicka vidare de ursprungliga bytevärdena utan ändringar.

Indatan är åtgärdens id som en little-endian `u32`, sedan ett namnlöst NBT-compound. Fält som slaget inte har utelämnas.

| Fält | Typ | Vad det är |
| --- | --- | --- |
| `table` | sträng | Tabellens id. |
| `seed` | long | Slagets eget frö, eller 0 om det drar från tabellens slumpsekvens eller världens slump. |
| `world` | long | Världens handtag. |
| `luck` | float | Turen som slaget använde. |
| `origin` | lista med tre doubles | Var slaget sker. |
| `tool` | compound | Verktyget, som en sparad föremålsstack. |
| `state` | int | Blocktillståndets id, som `block_get` ger det. |
| `damage_type` | sträng | Vad som dödade entiteten, till exempel `minecraft:player_attack`. |
| `this`, `attacker`, `direct_attacker`, `attacking_player`, `interacting_entity`, `target_entity` | compound | Entiteterna, med de namn vanilla ger dem. |

Varje entitet har strängen `type` och, när de är kända, `pos` (tre doubles) och `entity`, dess handtag som en long. En spelare har också `player`, sitt handtag som en long, och strängarna `uuid` och `name`. När en mobb dör är `this` mobben och `attacking_player` spelaren som får äran för dödandet.

Returnera en namnlös NBT-lista med sparade föremålsstackar (`id`, `count`, `components`). En tom lista släpper ingenting. Servern använder vanillas stackar om anropet misslyckas, om en stack inte går att läsa eller är större än föremålet tillåter, eller om listan har över 1024 stackar. Anrop kan inte ändra världen, och indatan är allt de får läsa om slaget. Använd handtagen för att känna igen entiteter och spelare från händelser, eller spara dem till ett senare anrop. `random_u64` drar från pluginens egen ström.

Servern frågar när mobbar, spelare och rustningsställ dör, och vid byteshandel med pigliner, fiske, klippning, borstning, bärplockning, pumpasnidning, jordbearbetning med hacka, gåvor och föremål som mobbar lämnar efter sig, mobbars utrustning, trial spawners, valv, belöningar för framsteg och `/loot` med en namngiven tabell.

Den frågar inte om dessa slag:

- Det som block släpper, även med `/loot mine`. Ändra det med `drops` i händelsen `block_break`.
- Kistor, andra behållare och fordon med kista.
- Det som en utmatare får när den använder ett föremål på ett block, till exempel när den klipper en bikupa.
- En tabell inuti en annan tabell. Gör anspråk på den yttre.
- En tabell som skrivs direkt på plats, och föremålet som ett valv visar upp.
- Det som en [liveinstans](live-instance.md) slår fram eller dödar i sina egna anrop.

Använd [`loot_table_add`](registries.md#loot-tables) för att lägga till pooler i en tabell, även i dessa.

Ett anspråk på en vanilla-tabell under `blocks/`, `chests/`, `barrels/`, `dispensers/` eller `pots/` misslyckas med `unsupported`, utom valvbelöningarna `minecraft:chests/trial_chambers/reward` och `minecraft:chests/trial_chambers/reward_ominous`. Servern kan inte veta var ett datapaket slår i sina egna tabeller, så ett anspråk på en av dem laddas även om servern aldrig frågar om den.

## Recept {#recipes}

Leverantör 9, åtgärd 0 (`match`), körs när servern letar efter receptet som passar några föremål. Gör anspråk på en recepttyp: `minecraft:crafting`, `minecraft:smithing`, `minecraft:smelting`, `minecraft:blasting`, `minecraft:smoking` eller `minecraft:campfire_cooking`. Alla andra typer misslyckas med `unsupported`. Omslutningar körs efter fallande prioritet, sedan laddningsordning, följt av den vinnande ersättningen.

Servern hittar vanillas träff innan den frågar. Delegera en gång med den ursprungliga indatan. `provider_call_next` går till nästa lager eller till vanilla, och `provider_call_vanilla` returnerar träffen som redan har hittats.

Indatan är åtgärdens id som en little-endian `u32`, sedan ett namnlöst NBT-compound.

| Fält | Typ | Vad det är |
| --- | --- | --- |
| `type` | sträng | Recepttypen. |
| `world` | sträng | ID för världen det sker i, till exempel `minecraft:the_nether`. |
| `inputs` | lista med compounds | En sparad föremålsstack för varje plats, alltid med antalet 1, eller ett tomt compound för en tom plats. Smide har mallen, basen och tillägget. Tillagning har ett föremål. |
| `width`, `height` | int | Bara vid tillverkning: rutnätets storlek, utan tomma rader och kolumner längs kanterna. |
| `crafter` | byte | Bara vid tillverkning: 1 om en crafter frågar. |

Returnera inga byte om inget recept passar. Returnera annars ett namnlöst NBT-compound.

| Fält | Typ | Vad det är |
| --- | --- | --- |
| `recipe` | sträng | Id för ett recept som finns och har den här typen. |
| `result` | compound | Valfritt. Föremålsstacken som det ger, med vilka komponenter som helst. Utan den gäller det som receptet självt gör av de här föremålen. |
| `remaining` | lista med compounds | Valfritt, bara vid tillverkning: det som blir kvar på varje plats, i samma ordning som `inputs`, eller ett tomt compound för ingenting. Utan fältet lämnar varje föremål samma sak som i vanilla. |

Svara bara utifrån indatan. Servern behåller ett svar för varje värld tills recepten eller anspråken ändras, och den säger inte vem som tillverkar något. En ugn eller en lägereld frågar igen efter 20 ticks.

Ett recept som har lagts till med `recipe_add` och har `calcite:by_claim` satt till sant passar bara där ett anspråk namnger det.

Om ett anrop kraschar, får slut på tid, returnerar ett fel eller ger ett svar som inte går att läsa står det i loggen, och vanillas träff gäller. Ett recept med `calcite:by_claim` passar inte då. Nästa ändring av föremålen frågar igen.

`recipe_match` och loot-tabeller som smälter ett föremål frågar inte.

## Handel {#trades}

Leverantör 10, åtgärd 0 (`offers`), körs bara när servern drar nya erbjudanden. Gör anspråk på `minecraft:villager` eller `minecraft:wandering_trader`. Omslutningar körs efter fallande prioritet, sedan laddningsordning, följt av den vinnande ersättningen. Delegera en gång med den ursprungliga indatan: `provider_call_next` går till nästa lager eller till vanilla; `provider_call_vanilla` returnerar samma vanilla-omgång utan att dra igen.

Åtgärdens id som en little-endian `u32` föregår ett NBT-compound som är namnlöst på tråden med strängarna `trader` och `profession` och en int `level`. Vandrande handlare använder `minecraft:none` och nivå 1. Returnera en namnlös NBT-lista med sparade erbjudande-compounds (`buy`, `sell`, valfri `buyB`, och sparade fält för pris, lager och XP). En tom lista undertrycker omgången; en krasch eller ogiltig lista faller tillbaka på vanilla. Servern äger fortfarande påfyllning, priser, betalningar och XP.

I en `@override` skickar du `op` och `input` till `TradeDraw.read`. Vid ett direkt anrop använder du `TradeDraw.from_input` med operations-id:t kvar i indata. Den här funktionen tar emot svaret från `call_next` och lägger till en bok sist bland erbjudandena från en bibliotekarie på nivå 2.

```calx
import calcite.{AbiError}
import calcite.trade_offers.{TradeDraw, TradeItem, TradeOffer, read_offers, write_offers}

fn add_book(op: u32, input: List<u8>, delegated: List<u8>) -> List<u8> ! AbiError {
    let draw = try TradeDraw.read(op, input)
    if draw.profession != "minecraft:librarian" or draw.level != 2 { return delegated.copy() }
    var offers = try read_offers(delegated)
    var book = TradeOffer.new(TradeItem.new("minecraft:emerald"), TradeItem.new("minecraft:book"))
    book.buy_b = some(TradeItem.new("minecraft:leather", 2))
    book.xp = 3
    offers.push(book)
    return try write_offers(offers)
}
```

`read_offers` ger oberoende kopior i den ordning erbjudandena drogs. Antalet för varje `TradeItem` är 1 till 99. De komponenter som anges för betalningen måste stämma exakt. Endast i resultatet kan du ta bort en komponent med en tom sammansatt tagg under en nyckel som börjar med `!`. `write_offers` kontrollerar de sparade talen och begränsar både kodad storlek och beräknad minnesåtgång till 1 MiB vardera. Servern kontrollerar föremålens och komponenternas namn och beräknar priset för kunden.

Här betalar kunden fyra smaragder för en kompass med eget namn och förtrollningsglans.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.trade_offers.{TradeCosts, TradeItem, TradeOffer}

pub fn custom_trade(ctx: RegionCtx) -> TradeOffer ! AbiError {
    var compass: ItemEdit = try new_item("minecraft:compass")
    try compass.named("North Star")
    try compass.glint(true)
    let emeralds = try new_item("minecraft:emerald", 4)
    var costs = TradeCosts.new()
    try costs.add(try TradeItem.cost(ctx, emeralds))
    return try costs.offer(try TradeItem.result(ctx, compass))
}
```

Betalningen måste matcha varje komponent som du har angett uttryckligen, även om värdet är detsamma som föremålets standardvärde. Använd `reset` för att utelämna komponenten ur priset. Använd `item.edit(ctx)` för att få tillbaka betalningen eller resultatet som en `ItemEdit`. Det misslyckas för en kostnad med ett antal över stapelgränsen. En kostnad kan inte ta bort komponenter. Efter `remove_data` anropar du också `reset("custom_data")`. Konverteringarna avvisar `calcite:inactive_enchantments` på rotnivå och extra fält i sparade data.

`TradeCosts.new()` börjar med en tom lista. `offer.costs()` hämtar kostnaderna från ett erbjudande. `add` lägger till en kostnad sist och `replace` ersätter listan. `items()` ger en kopia i samma ordning. `remove(0)` tar bort den första kostnaden och returnerar den. `costs.offer(sell)` och `offer.with_costs(costs)` kräver en eller två kostnader.

`offer.adjust_item(ctx, item)` kopierar en giltig stapel och ändrar bara antalet utifrån erbjudandets sparade villkor och stapelns egen gräns. Lager och kunduppgifter förblir oförändrade. Anropet använder `trade_price` från API 1.140.

Använd `offer.adjusted_buy(ctx)` för den första kostnaden med den sparade justeringen eller `offer.villager_buy(ctx, 10, some(0))` för en kund med anseende 10 och Byns hjälte I. Utelämna det sista argumentet om kunden saknar effekten. Båda ger en kopia som tar hänsyn till efterfrågan och stapelgränsen. De ändrar inte den andra kostnaden, kontrollerar inte lagret och öppnar ingen meny. Båda anropar `trade_price` med ett erbjudande.

Sätt `offer.keep_special_price = true` för att behålla `special_price` vid kundbyte och påfyllning. Anseende och Byns hjälte ger då varken rabatt eller tillägg. Efterfrågan kan fortfarande ändra priset. Sätt multiplikatorn till noll för att bortse från den också.

Innan du förlitar dig på `keep_special_price` eller `trade_price` måste du kontrollera att `ctx.abi_version()` returnerar minst `0x1008c` (API `1.140`). Äldre servrar godtar en `api_version` med samma huvudversion. De slänger flaggan redan när de drar erbjudandet, så nästa kund kan ändra specialpriset utan förvarning. Vanilla ignorerar också flaggan.

För att beräkna ett pris i en region skickar du `i64`-värdet från `weighted()` direkt till `villager_buy`. Exemplet utgår från att kunden saknar effekten Byns hjälte. Om skvaller eller en post för kunden saknas blir anseendet noll. Läsfel skickas vidare.

```calx
import calcite.{AbiError, Entity, RegionCtx, STATUS_UNSUPPORTED, Uuid}
import calcite.gossip.{VillagerGossip}
import calcite.trade_offers.{TradeItem, TradeOffer}

pub fn customer_quote(ctx: RegionCtx, villager: Entity, customer: Uuid, offer: TradeOffer) -> TradeItem ! AbiError {
    if (try ctx.abi_version()) < 0x1008c { fail AbiError { code: STATUS_UNSUPPORTED } }
    var reputation: i64 = 0
    if let saved = try VillagerGossip.read(ctx, villager) {
        if let points = saved.by_target.get(customer) { reputation = points.weighted() }
    }
    return try offer.villager_buy(ctx, reputation)
}
```

Referens: [provider](api/provider.md), [providers](api/providers.md).
