---
title: Leverandører
description: Slik lar du en plugin overta et spillsystem, som tilgangskontroll eller terrenggenerering, for et bestemt mål.
---

# Leverandører

En leverandør er et spillsystem en plugin kan overta, for eksempel tilgangskontroll, terrenggenerering eller mob-AI. Pluginen registrerer seg for systemet med en `@override`-funksjon. Serveren kaller så funksjonen for hver operasjon i systemet. Den sender med ID-en til operasjonen og inndataene som byte og bruker bytene funksjonen returnerer.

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

Sett `@override("name", target:, replace:, priority:, ops:, stages:)` på `fn(ctx, op: u32, input: List<u8>) -> List<u8>`. Funksjonen kan også returnere en feil av typen `AbiError`. `op` er ID-en til operasjonen fra tabellen nedenfor, og `input` er resten av inndataene. `target` angir hva registreringen gjelder, for eksempel `minecraft:overworld`. Standardverdien `*` betyr alt. Med `replace: true` erstatter du systemet. Uten dette blir pluginen et lag som kjører før systemet og sender hver operasjon videre med `provider_call_next`. `"permissions"` og `"auth"` støtter ikke slike lag, og `"worldgen"` støtter dem bare for chunktrinnene du oppgir i `stages:`. Se [Verdensgenerering](worldgen.md). Forsøker du å legge et lag som ikke er tillatt, blir registreringen avvist og pluginen lastes ikke inn. `ops:` begrenser en `"combat"`-, `"block_rules"`-, `"fluid_rules"`-, `"loot"`-, `"pathfinding"`-, `"spawning"`- eller `"trades"`-registrering til enkelte operasjoner. Se [Kamp](#combat).

For å registrere en leverandør trenger du rettigheten `providers`. Med `require-trusted-plugins=true` må operatøren legge pluginen i `trusted-plugins` eller gi den rettigheten.

```toml
# plugins/capabilities.toml
[plugins.ranks]
grant = ["providers"]
```

## Hvem vinner? {#who-wins}

Når flere plugins registrerer seg for samme system og mål, vinner den med høyest `priority`. Ved lik prioritet vinner pluginen som ble lastet inn først. For `"permissions"`, `"worldgen"`, `"mob_ai"`, `"combat"` og `"block_rules"` kan operatøren velge vinneren i `plugins/overrides.toml`.

```toml
permissions = "ranks"

[worldgen]
"*" = "terrain"
"minecraft:overworld" = "alpine"
```

Et eksplisitt valg for en dimensjon går foran valget for `*`. Hvis du velger en plugin som ikke har registrert seg, logges og ignoreres valget. Det er ett unntak. Hvis `permissions` angir en gyldig ID og ingen plugin tar ansvar for tillatelsene, bruker Calcite de samme begrensningene som når leverandøren er deaktivert. Hvis dette skjer ved oppstart, skriver Calcite en advarsel i loggen. Start serveren på nytt etter at du har rettet valget. Hvis andre melder seg, avgjør prioriteten fortsatt. Calcite sjekker valget ved oppstart og når en plugin overtar, beholder eller gir fra seg ansvaret ved ny innlasting.

En `"worldgen"`-registrering som alt har erstattet en del av chunkene i en verden, går foran en med høyere prioritet. Velger `plugins/overrides.toml` en annen der, starter ikke serveren før verdenens liste over generatorer er tømt. Se [Verdensgenerering](worldgen.md).

## Kall {#calls}

| Kall | Returnerer | Mulige feil |
| --- | --- | --- |
| `provider_claim(provider, target, mode, priority)` | Registreringen. `@override` oppretter den for deg når pluginen lastes inn. | `missing_capability` uten `providers`. `unsupported` for en leverandør hosten ikke ruter, `"worldgen"` uten funksjonen `worldgen`, `"feature"` uten funksjonen `feature_types`, en `"feature"`-registrering for en av typene i vanilla, en `"mob_ai"`-registrering for `*` eller en type uten målvelger eller hjerne, en `"pathfinding"`- eller `"physics"`-registrering for `*` eller en type som ikke er en mob, en `"combat"`-registrering for noe annet enn `*`, `minecraft:player` eller en mobtype, en `"block_rules"`-registrering for `*`, en `"loot"`-registrering for `*` eller for en tabell serveren aldri spør om, eller en `"spawning"`-, `"fluid_rules"`-, `"recipes"`- eller `"trades"`-registrering for et mål som ikke er nevnt i avsnittet om leverandøren. `denied` for `"auth"` uten rettigheten `auth`, eller for `local:identity` fra en plugin operatøren ikke har satt opp for det. `bad_argument` for et lag rundt `"permissions"`, `"auth"`, `"worldgen"` eller `"feature"`, et `"feature"`-mål uten ID med navnerom, et `"permissions"`-mål som ikke dekker alt, et `"auth"`-mål som verken dekker alt eller er `local:identity`, et `"worldgen"`- eller `"combat"`-mål som verken er `*` eller en ID med navnerom, eller et `"mob_ai"`-, `"pathfinding"`-, `"physics"`-, `"block_rules"`-, `"loot"`- eller `"recipes"`-mål uten ID med navnerom. `conflict` ved ny registrering for samme mål, eller for `"auth"` når en plugin allerede har den. `wrong_phase` etter innlasting. |
| `worldgen_claim(target, mode, priority, stages)` | Registreringen. Legger et lag rundt eller erstatter trinnene i verdensgenereringen som er angitt i masken `stages`. `stages:` på `@override` oppretter den for deg. | Se [Verdensgenerering](worldgen.md#when-it-runs). |
| `provider_call_next(provider, input)` | Resultatet fra neste lag for gjeldende operasjon, kjørt med `input`. `provider` er registreringen som mottok kallet. Se [Lag](#wraps). | `wrong_phase` utenfor registreringens egne kall, i et `goal`-kall for `"mob_ai"` eller ved et nytt kall i samme operasjon. I operasjonene for `"mob_ai"` og `"block_rules"` kan `provider_call_next` og `provider_call_vanilla` kjøre én gang hver. I operasjonene for de andre leverandørene kan bare én av de to kjøre, og bare én gang. `stale_handle` i et kall for en annen registrering enn lagets egen, eller hvis pluginen til neste lag ble deaktivert. `unsupported` for en `"permissions"`-, `"auth"`- eller lagringsregistrering. `bad_layout` hvis inndataene ikke er komplette for operasjonen. `"loot"`, `"pathfinding"`, `"recipes"`, `"spawning"`, `"trades"` og `"worldgen"` godtar bare operasjonens egne inndata, uendret. `denied` når dybdegrensen er overskredet. `budget_exceeded` eller `service_failed` som beskrevet i [Lag](#wraps), og eventuelle feil fra neste lag. |
| `provider_call_vanilla(provider, input)` | Resultatet fra vanilla for gjeldende operasjon. Hopper over resten av kjeden. | Som `provider_call_next`, uten feil fra neste lag. |
| `provider_claim_ops(provider, ops)` | Ingenting. Begrenser en `"combat"`-, `"block_rules"`-, `"fluid_rules"`-, `"loot"`-, `"pathfinding"`-, `"recipes"`-, `"spawning"`-, `"trades"`- eller `"worldgen"`-registrering til operasjonene angitt i `ops`, med `1 << op` for hver av dem. Se [Kamp](#combat). `ops:` på `@override` gjør kallet for deg, unntatt for `"worldgen"`, der du må gjøre det selv. | `unsupported` for registreringen til en annen leverandør. `bad_handle` for et handle som ikke viser til en registrering. `bad_argument` for 0 eller en bit som viser til en operasjon leverandøren ikke har. `stale_handle` for registreringen til en annen plugin. `wrong_phase` etter innlasting. |
| `permission_invalidate()` | Ingenting. Alle mellomlagrede svar på tilgangssjekker utløper. Påloggede spillere får nye kommandotrær. Kall funksjonen når en spiller bytter rang. | `denied` hvis denne pluginen ikke er den aktive tilgangsleverandøren, eller hvis du kaller funksjonen under en tilgangssjekk. |
| `goal_remove(target, selector, goal, priority)` | Ingenting. Fjerner et mål fra målene til en mobtype. Se [Mål for mobs](#mob-goals). | `missing_capability` uten `providers`. `not_found` for et navn som ingen mål i vanilla har. `unsupported` for en type som ikke er en målstyrt mob, for eksempel en villager. `bad_argument` når velgeren er noe annet enn 0 eller 1, ved `*` eller et mål uten ID med navnerom, eller når prioriteten er lavere enn -1. `conflict` hvis en tidligere endring allerede dekker målet. `wrong_phase` etter innlasting. |
| `goal_move(target, selector, goal, priority, to)` | Ingenting. Gir målet prioriteten `to`. | Som `goal_remove`, i tillegg til `bad_argument` for en `to` under 0. |
| `goal_add(target, selector, priority, flags, every_tick)` | Handlet til målet som mottar `goal`-kallene. `@goal` oppretter det for deg når pluginen lastes inn. | Som `goal_remove` uten `not_found`, i tillegg til `bad_argument` ved negativ prioritet eller hvis flaggene ikke er en sum av 1, 2, 4 og 8. |
| `path_malus_set(target, path_type, malus)` | Ingenting. Angir hvor stor tilleggskostnad en mobtype får for en stitype. Se [Stikostnader](#path-costs). | `missing_capability` uten `providers`. `unsupported` hvis typen ikke er en mob. `bad_argument` for `*`, et mål uten ID med navnerom, en ugyldig stitype eller en tilleggskostnad som ikke er et endelig tall eller er under -1. `conflict` hvis en tidligere endring allerede satte tilleggskostnaden. `wrong_phase` etter innlasting. |
| `path_block_type_set(state, path_type)` | Ingenting. Gir en blokktilstand en stitype. | `missing_capability` uten `providers`. `bad_argument` hvis ingen blokk har tilstanden, eller hvis blokken ikke kan ha denne stitypen i seg selv. `conflict` hvis en tidligere endring allerede satte stitypen for tilstanden. `wrong_phase` etter innlasting. |

## Autentisering {#authentication}

Én plugin med `providers` og `auth` kan registrere seg for `auth` i erstatningsmodus. Et tomt mål eller `*` håndterer bare direkte innlogginger i offline-modus. Bruk `local:identity` for en bro som autentiserer spillere på samme maskin.

For å aktivere dette legger du plugin-ID-en i `trusted-plugins` og setter `local-identity-provider` til den samme ID-en i `calcite.properties`. En tom verdi slår av broen. Behold `velocity-forwarding=false` i `calcite.properties`, og sett `online-mode=true` i `server.properties`. La `server-ip` stå tom, eller sett den til `127.0.0.1` eller `0.0.0.0`. Calcite må åpne lytteren direkte, uten proxy, gateway eller overlevering. Når leverandøren er aktiv og porten er kjent, inneholder `server_started` Java-TCP-porten i `game_port`.

Calcite ruter en innlogging til broen bare hvis navnet starter med punktum (`.`), klientadressen er `127.0.0.1` eller den IPv4-tilordnede formen av adressen, og kildeporten ikke er null. Vanlige Java-innlogginger bruker fortsatt Mojang-autentisering. For en lokal innlogging legger `login` til `bridge=1`, `bridge_id` og `peer_port`. Kontroller engangsverdien `bridge_id`, navnet og kildeporten mot en økt broen har autentisert. En loopback-adresse alene beviser ingen identitet.

Kall [`auth_complete`](api/net.md#auth_complete) med `connection` før du returnerer, eller returner 1 og bruk `token` i en senere global callback. For å godkjenne sender du en navnløs NBT-compound med `name`, `uuid` (fire heltall) og en `properties`-liste. En lokal profil må beholde det nøyaktige innloggingsnavnet og ha en UUID der de øvre 64 bitene er null og de nedre 64 bitene ikke er null. Ved avslag får spilleren begrunnelsen i `reason`. Manglende avgjørelse, feil eller tidsavbrudd avviser begge typer innlogging. Lokale innlogginger avvises også hvis leverandøren ikke er tilgjengelig. Utestengelser, hviteliste, kapasitet og duplikatsjekker gjelder fortsatt.

Standardverdien for `plugin-auth-timeout-ticks` i `calcite.properties` er 100 tick (fem sekunder ved 20 TPS). Utsettelse forlenger aldri den vanlige tidsfristen for innlogging.

Hvis hvitelisten avviser en bekreftet lokal spiller, kan Calcite foreslå `/whitelist add .Guest#0123456789abcdef` i konsollen og for spillere med tillatelse til å legge til navn. Klikk for å fylle ut kommandoen, sjekk navnet og send den. Vanlige tillatelser og `command_preprocess` gjelder fortsatt. Be spilleren koble til på nytt etter godkjenning.

Navnet i en forespørsel må begynne med `.` etterfulgt av 1–15 ASCII-bokstaver, sifre, understreker eller bindestreker. Opptil 64 forespørsler lagres i minnet i fem minutter hver. Endelsen identifiserer én forespørsel. `/whitelist add .Guest` godtar også en entydig, gyldig forespørsel eller en tilkoblet, bekreftet gjest. Et hurtigbufret navn alene er ikke nok. `/whitelist remove .Guest` sammenligner hele navnet på listen, inkludert tegnsetting, uten å skille mellom store og små bokstaver. Flere treff gjør at kommandoen mislykkes.

Bare en autentisert lokal bro uten Java-chatøkt kan sende ikke-blank ren UTF-8-tekst på `calcite:local_chat_v1` (1–256 UTF-16-kodeenheter). Den kan ikke sende kommando, avsender eller signatur. Vanlige chatavslag, filtrering, `player_chat` og spamsjekker gjelder. Oversatt chat får `[Bro]`-merket som standard (sett `local-identity-chat-tag=false` i `calcite.properties` for å skjule det) og har ingen signatur fra en Java-spiller.

## Tilgangssjekker {#permission-checks}

En `"permissions"`-leverandør svarer på alle `permission_check` fra både plugins og kommandoene i vanilla. Operasjon 0, `check`, mottar først spillerens handle som en `u64` i little-endian-rekkefølge og deretter noden i UTF-8. Den returnerer én byte. 1 gir tilgang, 0 gir avslag, og 2 betyr at leverandøren ikke tar stilling, slik at standardverdien for noden gjelder.

Under sjekken kan leverandøren bare lese data om spilleren som sjekkes. `player_location` og `player_game_mode` svarer for denne spilleren, mens andre spilleres handles gir `stale_handle`. Regionen mellomlagrer resultatet ut ticken. Hvis leverandøren har brukt 90 % av tickbudsjettet sitt, eller sjekken feiler, avslås noden i stedet for å følge standardverdien. Hvis leverandøren slås av eller en gyldig ID er angitt uten at noen har meldt seg, beholder bare operatører på nivå 4 de tilgjengelige nodene til serveren starter på nytt eller en annen plugin tar over. Med `plugin-permission-fallback=true` i `calcite.properties` gjelder standardverdien for hver node. Ingen får en node med standardverdien `nobody`.

## Mob-AI {#mob-ai}

En `"mob_ai"`-leverandør erstatter AI-en til én mobtype eller legger et lag rundt den som beskrevet i [Lag](#wraps). Målet for registreringen er ID-en til typen, for eksempel `minecraft:zombie`. AI-en til en målstyrt mob er målene dens. AI-en til en hjernestyrt mob, for eksempel en villager eller en piglin, er det hjernen gjør i hver tick. Når det står på denne siden at målene til en mob kjører, er det hjernen som kjører hos en hjernestyrt mob. Vanilla tar fortsatt hånd om bevegelse, styring av kjøretøy og sanseinntrykkene til målstyrte mobs. Du kan ikke registrere deg for enderdragen.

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

Hver tick får leverandøren to kall for hver mob den styrer.

- `sense`, operasjon 0, før noen entitet beveger seg. Kallet får mobens `EntitySnapshot` og kan bare lese. Mobbene har tilstanden de hadde da `sense`-kallene i ticken startet. Funksjoner som endrer noe, returnerer `wrong_phase`. Returverdien på opptil 4 KiB sendes til `act`. Med Wasmtime, eller når pluginen er bygd fra kildekode i sandboxen, kan `sense` kjøre på en arbeidstråd i en egen instans eller heap laget med registreringene fra innlastingen, ikke i minnet pluginen bruker. Alt `act` trenger fra kallet, må derfor ligge i returverdien, og tilfeldige tall må komme fra `random_u64`, ikke fra språkets egne.
- `act`, operasjon 1, når det blir mobens tur. Kallet får et øyeblikksbilde av moben slik den er da, etterfulgt av returverdien fra `sense`. Ordrene nedenfor utføres bare hvis kallet lykkes. Bare den siste ordren av hver type teller. En `mob_stop` etterfulgt av en `mob_navigate` i samme `act` teller altså som `mob_navigate`.

Hvis `sense` mislykkes, hoppes over eller returnerer mer enn 4 KiB, eller hvis moben dør etterpå, får moben ikke noe `act`-kall den ticken. I begge kall leser `entity_snapshot` og `entities_in_box` data om mobs. `random_u64` henter tilfeldige tall fra pluginens egen strøm, uavhengig av tallene til vanilla. Dermed blir avspillingen lik opptaket. Med `[mob_ai]` i `plugins/overrides.toml` knytter du en type til en bestemt plugin, for eksempel `"minecraft:zombie" = "homing"`. Registreringer endres bare mellom tick. Hvis den aktive pluginen deaktiveres, beholder den ansvaret for mobene uten å gi ordrer fram til neste tick. Da overtar neste registrerte plugin, eller mobene går tilbake til målene sine.

Begge kall leser blokker med `block_get`, `blocks_read` og `world_top_y` i regionen kallet kommer fra i mobens verden. I `sense` er blokkene slik de var før noen entitet beveget seg. I `act` er de slik de er når moben får sin tur, inkludert endringene fra tidligere turer. `blocks_read` tar høyst 4 096 blokker, for eksempel en kube på 16 × 16 × 16. Utenfor regionen returnerer funksjonene `out_of_region`. I en chunk som ikke er ferdig lastet inn, returnerer de `not_found`. Se [Verdener og blokker](worlds-and-blocks.md#blocks).

Alle ordrene gjelder selve moben.

| Ordre | Hva skjer? | Når? |
| --- | --- | --- |
| `mob_navigate` eller `mob_stop` | Går til et punkt eller gir opp stien. | Når målene ellers ville blitt kjørt. |
| `mob_look_at` | Vender hodet mot et punkt. | Når målene ellers ville blitt kjørt. |
| `entity_set_velocity` | Angir bevegelsen. | Når målene ellers ville blitt kjørt. |
| `mob_set_target` | Velger et angrepsmål eller slipper det. Hvis moben ikke kan angripe målet, blir den stående uten mål. Det gjelder døde entiteter, spillere i creative eller spectator, ghaster, mål en jerngolem ikke vil angripe, og eieren av en tam mob. En mob med eier velger bare mål som en tam ulv ville valgt for eieren sin. Den angriper aldri eieren, en creeper, en ghast, en tam ulv med samme eier, andre tamme dyr eller hester, eller en spiller eieren ikke kan skade. Når eieren er frakoblet, angriper den ingen spillere. Selv et mål den ikke får velge, gir `ok` og etterlater moben uten mål. En creeper som får ordre om å angripe en geit, beholder det forrige målet, som i vanilla. | Når målene ellers ville blitt kjørt. |
| `mob_attack` | Slår en entitet den kan velge som mål, dersom den er innen rekkevidde og synlig, som ved et nærkampmål. En entitet den ikke får velge, eller som er utenfor rekkevidde eller synsfelt, gir fortsatt `ok`, og slaget treffer ingenting. Hosten legger ikke inn ventetid mellom slagene. En mobtype uten angrepsskade, som ku eller hest, får `unsupported`. Det samme gjelder en bitteliten slime, som ikke kan skade noe. En mob med angrepsskade uten nærkampangrep i vanilla, for eksempel en guardian, evoker, illusioner, heks, wither, papegøye eller kanin, gjør den angitte skaden. En slime eller magmakube gjør skade etter størrelsen, mens en creeper slår uten å gjøre skade. En magmakube som slår på kommando, gjør skade lik størrelsen uten de 2 ekstra skadepoengene den gir ved berøring. | Når målene ellers ville blitt kjørt. |
| `entity_damage` | Skader moben som `/damage`, med en angripende mob hvis du har angitt en. | Når kallet returnerer. |
| `entity_heal` | Helbreder moben. | Når kallet returnerer. |
| `entity_add_effect` eller `entity_remove_effect` | Gir moben en effekt som `/effect give`, eller fjerner en effekt. Hver effekt regnes som en egen type. | Når kallet returnerer. |

Ordrer som utføres når kallet returnerer, kjøres i rekkefølgen de sist ble kalt. Hvis en ordre dreper moben, faller resten bort. Målet eller angriperen er en mob eller spiller i regionen. En i en annen region gir `out_of_region`, en som er borte gir `stale_handle`, og moben selv som mål gir `bad_argument`. Ingen spiller får æren for skade en plugin gjør eller et slag den bestiller. En angriper som er en spiller eller et tamt dyr eller en hest med eier, gir `bad_argument`. Når en plugin erstatter typen til en tam ulv, får ikke eieren æren for skaden ulven gjør. Hvis typen bare har lag, gjelder dette bare slag lagene gir ordre om. En mob som en spiller har skadet i løpet av de siste 100 tickene, regnes fortsatt som drept av spilleren, som med `/damage` i vanilla.

Hendelser, oppgaver og kommandoer kan også gi `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` og `mob_attack` til en mob selv om en plugin erstatter AI-en. Hvis begge gir en ordre av samme type, gjelder leverandørens ordre. Se [Ordrer til mobs](entities.md#mob-orders).

Når ingen plugin lenger erstatter en type, eller en annen plugin overtar den, slipper mobene angrepsmålet pluginen ga dem ved starten av neste tick. Inntil da beholder en plugin som deaktiveres i løpet av ticken, registreringen uten å gi ordrer. En endring bare i lagene til typen fjerner ingenting, siden målene fortsatt kjører. Effekter en plugin har gitt, blir værende slik `/effect give` etterlater dem.

`sense` kan kalle [tjenester som bare leser](services.md). `act` kan også kalle tjenester som er oppført i `act_services`. Endringer i pluginens poster og ordrer til moben som handler, lagres midlertidig og trer først i kraft når `act` lykkes.

### Lag {#wraps}

En `"mob_ai"`-registrering uten `replace: true` legger et lag rundt AI-en til typen. Hver tick kjøres registreringene for en type som en kjede. Først kjører lagene, sortert etter høyeste `priority` og deretter etter hvilken plugin som ble lastet inn først. Så kommer erstatningen som vinner etter reglene i [Hvem vinner?](#who-wins), og til slutt AI-en i vanilla. Et valg i `[mob_ai]` velger erstatningen uten å påvirke lagene. Hosten kaller det første laget. Både `sense` og `act` i hvert lag kan sende kallet videre.

- `provider_call_next(claim, input)` kjører samme operasjon i neste lag med `input` og returnerer resultatet. `claim` er registreringen som mottok kallet. `input` er alle inndataene med operasjonen først, slik laget fikk dem eller slik laget har endret dem.
- `provider_call_vanilla(claim, input)` hopper over resten av kjeden og kjører operasjonen i vanilla.
- I vanilla returnerer `sense` ingenting, mens `act` kjører mobens mål.

Hosten sender inndata og utdata videre uendret. Hver av de to funksjonene kan kjøre én gang per operasjon. Et nytt kall returnerer `wrong_phase`. Hvis et lag ikke kaller noen av dem, stopper kjeden der.

Med `@override` får registreringen begge som funksjoner som tar operasjonen og resten av inndataene slik funksjonen mottok dem.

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

Målene kjøres der kjeden når vanilla i rekken av ordrer fra lagene. Ordrer gitt før dette utføres før målene, og ordrer gitt etterpå utføres etter målene. En `mob_set_target` før `provider_call_next` angir for eksempel angrepsmålet som nærkampmålet i vanilla fortsetter med. En `mob_look_at` etterpå overstyrer `LookAtPlayerGoal`. Bare den siste ordren av hver type teller på hver side. Skade, helbredelse og effekter trer i kraft når `act` i det første laget returnerer, uansett hvilket lag de kom fra. Når kjeden ikke når vanilla, kjøres ingen mål den ticken. Aktive mål blir stående som de var, uten å få en tick eller bli stoppet. Mål som plugins har lagt til med `goal_add`, kjører sammen med typens egne mål.

Som ved tjenestekall må et lag rekke å kjøre innen tidsfristen til den som kaller det. Reglene står i [Tjenester](services.md#time). Laget starter bare hvis den som kaller, har mer igjen enn reserven på 1 ms. Tidsgrensen er det minste av lagets eget budsjett og tiden som er igjen hos den som kaller, minus reserven. Hvis laget stoppes eller blir ferdig for sent, angres endringene med `budget_exceeded` eller `service_failed`. Laget bruker derimot av sitt eget tick-budsjett. Tiden belastes ikke den som kaller. Bare laget som overskrider fristen, får en feil. Hvis et indre lag blir ferdig i tide og et ytre lag deretter bruker for lang tid, får det indre laget ingen feil.

Hvis et kall i et lag mislykkes, utløser en feil eller går tomt for tid, får laget som kalte det, den statusen. Ordrene fra laget med feilen forkastes. Laget som kalte det, kan fortsette, for eksempel med `provider_call_vanilla`. Som for tjenester kan kjeden være høyst fire kall dyp. I en kjede med mer enn fem lag returnerer forsøket på å kalle videre fra det femte laget `denied`.

Hvis pluginen til et lag deaktiveres i løpet av en tick, returnerer kall som når laget, `stale_handle`. Fra neste tick kjører kjeden uten laget, slik den også gjør for en erstatning.

En tilgangsleverandør kan også være et lag. Hvis den ikke kan svare akkurat nå fordi den kjører høyere i kjeden eller fordi pluginen spør fra sin egen `act`, får sjekken nodens standardverdi. Svaret mellomlagres for resten av ticken som alle andre svar. En leverandør som trenger sine egne svar i denne situasjonen, bør lagre dem selv og la være å spørre hosten.

## Planer for hjernestyrte mobs {#brain-schedules}

Bruk `brain_sensor_edit` og `brain_behavior_edit` under innlasting for å fjerne eller flytte innebygde oppføringer hos hjernestyrte mobs som landsbyboere. Du trenger ikke å overta AI-en. Atferdens posisjon er relativ til aktiviteten.

## Mål for mobs {#mob-goals}

En plugin kan endre målene til en målstyrt mobtype uten å overta AI-en. Du kan fjerne et mål fra vanilla med `goal_remove`, endre prioriteten med `goal_move` eller legge til et eget mål med `goal_add`, som `@goal` kaller for deg. Disse kallene krever rettigheten `providers` og fungerer bare mens pluginen lastes inn. Endringene gjelder alle mobs av typen, både nye og fra neste tick også dem som allerede er lastet inn.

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

Et mål har navnet på klassen i vanilla uten pakkenavnet, for eksempel `RandomStrollGoal`. Angi om det er blant typens vanlige mål (`GOAL_SELECTOR_GOALS`, 0) eller angrepsmål (`GOAL_SELECTOR_TARGETS`, 1), og bruk prioriteten typen gir målet når det legges til. Bruk -1 for alle prioriteter.

- Et navn som ingen mål i vanilla har, regnes som en skrivefeil og gir `not_found`.
- Et navn godtas selv om typen ikke legger til målet eller bare gjør det i enkelte tilstander. For eksempel legger en zombie bare til `BreakDoorGoal` når den kan knuse dører. Endringen gjelder hver gang typen legger til målet, også senere når våpen eller vanskelighetsgrad endres og moben legger til målet igjen.
- Hvis denne eller en annen plugin allerede har endret samme mål med samme prioritet, eller hvis én av prioritetene er -1, returnerer neste endring `conflict`. Pluginen som ble lastet inn først, beholder dermed målet. To endringer av samme mål slås aldri sammen.
- Et mål som flyttes til en prioritet et annet mål har, beholder plassen sin i rekkefølgen typen legger til målene. Velgeren spør målene i samme rekkefølge. Har to mål samme prioritet, får det som ble lagt til først, spørsmålet først. Som i vanilla overtar et mål styringen fra et aktivt mål bare hvis det har et lavere prioritetstall. Mål med lik prioritet erstatter derfor ikke hverandre.

Et fjernet mål står fortsatt på listen, men starter aldri og trekker ingen tilfeldige tall. Resten av målene kjører dermed som om det ikke var der. Hvis målet kjører når endringen trer i kraft, stopper det via sitt eget `stop` ved mobens neste fulle mål-tick.

Sett `@goal(target, priority:, flags:, targets:, every_tick:)` på `fn(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool`. Funksjonen kan også returnere en feil av typen `AbiError`. Den legger til målet etter typens egne mål med `priority` på 0 eller høyere. `flags` er summen av styringsfunksjonene målet overtar. Bruk 1 for bevegelse, 2 for blikk, 4 for hopp og 8 for angrepsmål. Med `targets: true` legges det til blant angrepsmålene. Med `every_tick: true` får det en tick hver gang, mens de fleste målene i vanilla bare får annenhver tick. Hvis flere plugins legger til mål for samme type, kommer målene i innlastingsrekkefølge.

Målvelgeren kaller funksjonen via operasjon 2 i `"mob_ai"`, `goal`, med målets handle som mottaker. Du trenger ingen `"mob_ai"`-registrering. `phase` er en av fasene nedenfor, og `me` er moben slik den er når kallet skjer.

| Fase | Verdi | Når spør velgeren? | Svar |
| --- | --- | --- | --- |
| `GOAL_PHASE_CAN_USE` | 0 | Hver fulle mål-tick, altså annenhver tick, når målet ikke kjører og hver styringsfunksjon enten er ledig eller brukes av et aktivt mål med høyere tall. | Om målet skal starte. |
| `GOAL_PHASE_CAN_CONTINUE` | 1 | Hver fulle mål-tick mens målet kjører. | Om målet skal fortsette. |
| `GOAL_PHASE_START` | 2 | Når målet starter. | Leses ikke. |
| `GOAL_PHASE_STOP` | 3 | Når målet stopper fordi det svarte nei, et annet mål overtok styringen eller styringsfunksjonene ble slått av, for eksempel når moben rir. | Leses ikke. |
| `GOAL_PHASE_TICK` | 4 | Mens målet kjører, annenhver tick eller hver tick med `every_tick`. | Leses ikke. |

Kallene kjører på servertråden midt i mobens tur. Hva de kan gjøre, avhenger av fasen.

- `can_use` og `can_continue` kan bare lese, som `sense`. `block_get`, `blocks_read`, `world_top_y`, `entities_in_box`, `entity_snapshot` og `random_u64` fungerer. Funksjoner som endrer noe, returnerer `wrong_phase`.
- `start`, `stop` og `tick` kan også styre moben med `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` og `mob_attack`. Ordrene utføres når kallet returnerer. Bare den siste av hver type teller, som for ordrene i `act`. `entity_damage`, `entity_heal`, `entity_add_effect` og `entity_remove_effect` returnerer `wrong_phase`.
- `mob_set_target` og `mob_attack` kan vise til en hvilken som helst mob innenfor avstanden moben kan følge etter andre. Andre mobs enn angrepsmålet, moben som skadet den og mobene typen jakter på, leses slik de var før noen entitet beveget seg denne ticken, slik `entities_in_box` viser dem. Hvis moben er utenfor rekkevidde, fjerner `mob_set_target` angrepsmålet, mens `mob_attack` ikke gjør noe.
- I alle fasene leses blokkene slik de er når kallet skjer, med endringer fra tidligere turer samme tick. `entities_in_box` og handles til andre mobs ser mobene slik de var før noen entitet beveget seg denne ticken. `goal_remove`, `goal_move` og `goal_add` returnerer `wrong_scope`. Funksjoner som endrer spillere eller sender nyttelast, returnerer `wrong_phase`. `service_call` returnerer `denied`.

Et kall som utløser en feil, går tomt for tid eller returnerer en feil, svarer nei i `can_use` og `can_continue`. I de andre fasene gjør det ingenting. Hvis pluginen ikke kan svare på `stop`, mister moben stien sin dersom målet styrer bevegelse, og angrepsmålet dersom det styrer valg av angrepsmål. Hvis en plugin deaktiveres i løpet av en tick, får den ingen flere spørsmål og svarer nei ut ticken. Ved neste tick angres endringene. Mål som ble fjernet, kommer tilbake, flyttede mål får tilbake prioriteten sin, og pluginens egne mål fjernes uten et `stop`-kall. En mob som kjørte et slikt mål, mister stien og angrepsmålet som beskrevet ovenfor. En type med `"mob_ai"`-registreringer kjører bare målene sine, inkludert pluginmålene, når kjeden når vanilla. Se [Lag](#wraps). En erstatning som ikke kaller vanilla, kjører dermed aldri målene.

En type med et pluginmål kjører bare på servertråden, aldri på arbeidstråder. Grunnen er at målene kaller pluginen midt i turen til hver mob. Et pluginmål koster tick-tid. Med 200 zombier med et mål som svarer straks, i tillegg til 400 andre mobs, økte tiden med 3,7 ms per tick i én region og 1,9 ms fordelt på fire. Typen kan fortsatt kjøre på arbeidstråder når du bare fjerner eller flytter mål.

## Stikostnader {#path-costs}

En plugin kan endre hva stiene til mobs koster, uten å overta stifinningen. `path_malus_set` angir tilleggskostnaden en mobtype får for en [stitype](api/types.md#pathtype), som vanilla kaller `setPathfindingMalus`. `path_block_type_set` angir hvilken stitype stifinningen skal gi en blokktilstand. Kallene krever rettigheten `providers` og fungerer bare mens pluginen lastes inn.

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

For å registrere blokken trenger du også rettigheten `registries`.

- En tilleggskostnad gjelder alle mobs av typen, både nye og fra neste tick også dem som allerede er lastet inn. Den overstyrer typens egen verdi og senere endringer fra mobens mål eller navigasjon, for eksempel en ulvs tilleggskostnad for vann når den følger eieren. Med -1 unngår stiene blokker av denne stitypen. 0 legger ikke til noe, og en høyere verdi legges til for hvert skritt inn i en slik blokk.
- Stitypen til en blokktilstand gjelder alle mobs fra neste tick. Som i vanilla får de åpne blokkene rundt den stitype ut fra denne tilstanden. Ved siden av en `damaging`-tilstand får de `damaging_in_neighbor`, som koster 8 hvis ingen tilleggskostnad endrer det. En tilstand kan bare få en type som en blokk kan ha i seg selv. De gyldige typene er `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` og `damage_cautious`.
- ID-en til en tilstand i vanilla kommer fra `block_state_resolve`, for eksempel `minecraft:short_grass`. Tilstands-ID-ene til pluginens egne blokker kommer fra `block_states_register`.
- Hvis samme eller en annen plugin angir en ny tilleggskostnad for samme mobtype og stitype, eller en ny stitype for samme tilstand, returnerer kallet `conflict`. Pluginen som ble lastet inn først, beholder dermed endringen.
- Stisøk kaller aldri pluginen. Mobs kan derfor fortsette å søke på arbeidstråder, og opptak spilles av på samme måte hver gang.
- En mob beholder stien den har funnet til den ser etter en ny. Endringer og omgjøring av endringer påvirker derfor bare stier som blir funnet etterpå.

Hvis pluginen deaktiveres eller lastes inn på nytt med en versjon som ikke lenger gjør endringen, angres den ved neste tick. Mobs får tilbake typens tilleggskostnader med eventuelle endringer fra målene, og blokktilstander får tilbake sine egne stityper.

## Kamp {#combat}

En `"combat"`-leverandør beregner hva som skjer når et slag treffer. Den regner ut hvor mye skade som gjenstår etter rustning, Resistance, enchantments og heksens motstand, hvordan ventetiden mellom skader påvirker slaget, og hvordan den som treffes, skyves. Målet er typen til entiteten som treffes, for eksempel `minecraft:zombie` eller `minecraft:player`. Bruk `*` for alle typer. For en bestemt type går pluginens egen registrering for typen foran dens `*`-registrering.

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

Et treff fører til tre operasjoner.

- `invulnerability`, operasjon 2, når slaget sjekkes mot ventetiden mellom skader. Svaret er en `CooldownOut`. Enten ignoreres slaget, bare skaden utover det forrige slaget teller, eller hele slaget teller og starter en ny ventetid.
- `damage`, operasjon 0, når slaget teller. Svaret er skaden som gjenstår for absorpsjon og helse, som en `f32` i little-endian-rekkefølge.
- `knockback`, operasjon 3, hver gang treffet skyver offeret. Dette gjelder skyvet fra selve skaden, et ekstra skyv fra et angrep, et sveip, et prosjektil med skyv fra våpenet og skyvet en spiller får når skjoldet blokkerer deler av et slag. En eksplosjon bruker også operasjonen for hver levende entitet den skyver. `KnockbackIn` i inndataene angir hva slags skyv det er, styrken, hvor mye offeret motstår og retningen. Hvis vanilla velger retningen tilfeldig, er den allerede valgt. Svaret er offerets nye hastighetsvektor som en `Vec3`.

`attack_strength`, operasjon 1, kjører for spillere og mobs i nærkamp, før målet behandler skaden. Den bruker kjeden til angriperens type, ikke typen til den som treffes. `damage` erstatter beregnet grunnskade. Vanilla beregner fortsatt bidraget fra enchantments separat. For spillere overstyrer `sweep` og `critical` de beregnede avgjørelsene, og sveip bruker den nye grunnskaden. For mobs er begge feltene null i inndataene og ignoreres i svaret. I [referansen for leverandører](api/providers.md#combat) finner du bytene hver operasjon tar imot og returnerer.

`sweep`, operasjon 5, kjører for hvert kvalifisert sekundærmål i vanillas rekkefølge og i angriperens kjede. Den kan hoppe over et mål eller erstatte grunnskaden før enchantments og skalering etter angrepsstyrke. Den kan ikke legge til mål, omgå PvP- eller lagregler eller endre knockback. For rustningsstativer brukes bare avgjørelsen om å treffe.

`shield`, operasjon 4, bruker kjeden til spilleren som blokkerer, etter at serveren har sjekket om spilleren kan blokkere og før den beregner slitasje. Den kan endre hvor mye skade skjoldet blokkerer og hvor lenge angrepsvåpenet i utgangspunktet setter skjoldet ut av spill. Serveren håndterer fortsatt slitasje, angriperens reaksjon, skyv, ventetid og lyder.

Hver operasjon kjører kjeden til typen som treffes. Først kommer lagene for typen og for `*`, sortert etter høyeste `priority` og deretter etter hvilken plugin som ble lastet inn først. Så kommer én erstatning. En registrering for selve typen brukes hvis den dekker operasjonen, ellers en `*`-registrering. Se [Hvem vinner?](#who-wins). Til slutt kommer vanilla. Med `[combat]` i `plugins/overrides.toml` velger du erstatning for en type eller for `*`, for eksempel `"minecraft:zombie" = "tough"`. Hvis ingen plugin har registrert seg for selve typen, velger du mellom `*`-registreringene. Et valg for `*` hopper over en type som pluginen har registrert særskilt. Et lag sender operasjonen videre én gang med enten `call_next` eller `call_vanilla` i sin del, aldri begge. Send med alle inndataene til operasjonen, endret eller uendret. Et nytt kall får `wrong_phase`. Vanilla beregner svaret utelukkende fra disse inndataene, så et lag kan endre et treff ved å endre det som sendes videre. Med `ops:` på `@override` eller med `provider_claim_ops` kan du begrense en registrering til enkelte operasjoner, med `1 << op` for hver. For alle andre operasjoner kjører kjeden som om registreringen ikke fantes.

Operasjonene kjører på servertråden mens treffet behandles, og kan bare lese. Funksjoner som endrer noe, returnerer `wrong_phase`, og `service_call` og `event_fire` returnerer `denied`. Offerets `EntitySnapshot` og `DamageSource` i inndataene viser tilstanden akkurat da treffet skjedde. Andre lesinger av entiteter bruker et øyeblikksbilde. `entity_snapshot`, `entities_in_box` og funksjoner som leser spillerdata, ser offerets verden slik den var ved starten av ticken, før pakkene ble behandlet. Hvis treffet skjer i en oppgave mellom tick, for eksempel en RCON-kommando, brukes tilstanden ved starten av oppgaven. Skyldes treffet endringer en plugin gjør mellom tick utenfor en oppgave, brukes tilstanden når endringene utføres. En angriper som flyttet seg tidligere i ticken, blir lest på den tidligere posisjonen, og et prosjektil blir ikke funnet. Hvis angriperen har spawnet på nytt, byttet dimensjon eller koblet til siden da, bruker `DamageSource` angriperens nåværende handle. `entity_snapshot` kjenner ikke det handlet ennå og gir derfor `stale_handle`. Hvis noe lastes inn på nytt i løpet av ticken, leses entiteter slik de var da innlastingen ble ferdig. Blokker leses slik de er ved treffet, som i [Mål for mobs](#mob-goals). `random_u64` henter tilfeldige tall fra pluginens egen strøm, uavhengig av vanilla. Dermed blir avspillingen lik opptaket.

Hvis kallet utløser en feil, går tomt for tid, returnerer en feil eller gir et ugyldig svar, brukes svaret fra vanilla for treffet. Det samme gjelder hvis pluginen til det første laget ble deaktivert i løpet av ticken. Hvis et senere lag mislykkes, får laget som sendte operasjonen videre, en status i stedet for et svar. Det får `service_failed` hvis laget utløste en feil, svarte med en ugyldig verdi eller overskred sin egen frist, `budget_exceeded` hvis laget som sendte videre gikk tomt for tid, `stale_handle` hvis pluginen ble deaktivert i løpet av ticken, og ellers feilen som ble returnert. Laget som sendte videre, svarer eller returnerer så en egen feil. Et `damage`-svar er ugyldig hvis det ikke er på 4 byte eller er negativt, NaN eller uendelig. Et `invulnerability`-svar er ugyldig hvis det ikke er en `CooldownOut`, har et ukjent utfall, er `full` med en ventetid utenfor 0 til 1 200 tick eller er `excess` ved skade som ikke overstiger `last_hurt`. Et `knockback`-svar er ugyldig hvis det ikke er en `Vec3` eller har en komponent som er NaN, uendelig, mindre enn -10 eller større enn 10.

Hvis en registrering dekker `damage`, `invulnerability` eller `knockback` for en mobtype, kjører mobene på servertråden og aldri på en arbeidstråd. Skadebehandlingen kaller nemlig pluginen midt i turen til moben. En `*`-registrering for disse operasjonene holder derfor alle levende mobs på servertråden. Unntaket er typer som pluginen har registrert særskilt uten noen av disse operasjonene. Serveren logger en linje ved innlasting for hver plugin med en slik registrering. Registrer heller typene du endrer, eller begrens en `*`-registrering med `ops:` til operasjoner som ikke binder mobs til servertråden. En `minecraft:player`-registrering binder ingen mobs til servertråden.

Når du flytter mobs til servertråden, kan rekkefølgen på det de utløser, endre seg i forhold til det mobs i andre regioner utløser. Dette gjelder blant annet ID-er og seed for det de slipper. Pakkene kan derfor avvike fra en kjøring uten plugin selv om hvert lag sender alle operasjoner videre uendret og hvert treff får svaret fra vanilla. Pakkene er like med én eller flere arbeidstråder og ved avspilling av opptak. `mob_ai`-registreringer flytter mobs på samme måte.

## Blokkregler {#block-rules}

En `"block_rules"`-leverandør overtar oppførselen til en blokk, enten den er fra vanilla eller egendefinert. Målet er ID-en til blokken, for eksempel `minecraft:redstone_lamp` eller ID-en til en egendefinert blokk. `*` gir feilen `unsupported` fordi en registrering for alle blokker ville kalt pluginen ved hver nabooppdatering. En plugin kan registrere seg for en egendefinert blokk som legges til av en annen plugin, også en som lastes inn senere. Hvis ingen blokk har ID-en når alle pluginene er lastet inn, gjelder registreringen ingen blokker.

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

`neighbor_changed`, operasjon 0, kjører der `neighborChanged` i vanilla ville kjørt, altså når en blokk ved siden av den registrerte blokken endres. Dette gjelder alle slags nabooppdateringer, også for blokker som stein som vanilla hopper over ved optimalisert behandling. Operasjonen får en `BlockNeighborCall` og returnerer en `BlockRuleAnswer`.

- `vanilla` kjører blokkens egen kode som om den ikke var registrert. For en egendefinert blokk kjøres først koden fra malen og så callbacken `neighbor`.
- `keep` kjører ingenting, og blokken blir stående uendret. Callbacken `neighbor` for en egendefinert blokk kjøres heller ikke.
- `set` setter blokken til tilstanden i svaret, slik `setBlock` gjør med flaggverdien 3. Ingenting annet kjøres, heller ikke callbacken.

`random_tick`, operasjon 1, tar en `BlockTickCall` og returnerer samme `BlockRuleAnswer`. Den kjøres bare for tilstander som allerede får tilfeldige tick. For en egendefinert blokk er det bare `vanilla` som kjører malen og deretter callbacken `random_tick`. Væsken får fortsatt sin egen tilfeldige tick ut fra tilstanden idet blokken velges.

`redstone_power`, operasjon 2, kjører når verdenen spør en registrert blokk om svak eller direkte strøm. Inndataene er en `BlockPowerCall`. `face` er retningen vanilla bruker fra den som leser, mot blokken. `direct` er 0 for svak strøm og 1 for direkte strøm. Returner én `i32` i little-endian-rekkefølge med en verdi fra 0 til 15. Registreringen endrer verken om blokken er en signalkilde eller om den leder strøm, og kjøres aldri under verdensgenerering. Hvis du bare vil registrere denne operasjonen, oppgir du `ops: 4` eller kaller `provider_claim_ops` med maske 4 under innlasting.

I [referansen for leverandører](api/providers.md#block_rules) finner du bytene hver operasjon tar imot og returnerer.

Hver operasjon kjører blokkens kjede. Først kommer lagene, sortert etter høyeste `priority` og deretter etter hvilken plugin som ble lastet inn først. Så kommer én erstatning, valgt som beskrevet i [Hvem vinner?](#who-wins), og til slutt vanilla. Med `[block_rules]` i `plugins/overrides.toml` velger du erstatning for en blokk, for eksempel `"minecraft:redstone_lamp" = "steady"`. Et lag kan kalle `call_next` og `call_vanilla` i sin del høyst én gang hver. Svaret fra vanilla ved nabooppdatering er `vanilla`. Det kjører blokkens kode etter at kjeden har returnert. For strøm leses den gjeldende signalstyrken i vanilla uten å gå inn i kjeden igjen. En kjede som sender alle operasjoner videre, endrer ingenting. Hver tick bruker registreringene til de pluginene som er aktive når ticken starter.

Operasjonene kjører på servertråden under oppdateringen og kan bare lese. Funksjoner som endrer noe, returnerer `wrong_phase`, og `service_call` og `event_fire` returnerer `denied`. Blokker leses slik de er i verdenen under oppdateringen. `random_u64` henter tilfeldige tall fra pluginens egen strøm, uavhengig av vanilla. Dermed blir avspillingen lik opptaket.

Hvis et kall utløser en feil, går tomt for tid, returnerer en feil eller gir et ugyldig svar, brukes svaret fra vanilla for oppdateringen eller avlesningen av strøm. For naboer er svaret ugyldig hvis `BlockRuleAnswer` har feil format, handlingen er ukjent eller `set` angir en tilstand serveren ikke har. For strøm må svaret være én `i32` fra 0 til 15. En krets kan gå tilbake til strømverdiene i vanilla midt i en tick hvis pluginen bruker opp tick-budsjettet.

## Væskeregler {#fluid-rules}

Registrer deg for `minecraft:water` eller `minecraft:lava`. Dette inkluderer vann i vannfylte blokker. Du kan legge et lag rundt eller erstatte hver operasjon med masken `1` for `scheduled_tick`, `2` for `spread` eller `3` for begge. Kallene kan lese den gjeldende tilstanden i verdenen, men kan ikke endre den.

`scheduled_tick` kjører bare hvis en planlagt tick fortsatt stemmer med væsken i verdenen. Du kan velge svaret fra vanilla, la cellen være uendret denne ticken eller overstyre nivåfallet, avstanden for søk etter helning, grunnforsinkelsen og omdanningen til kildeblokker. `spread` kjører rett før hver valgt plassering. Et veto hopper over plasseringen uten å lete etter et annet sted.

Ved delegering til vanilla returneres en markør uten at noe endres. Serveren bruker det endelige svaret én gang og faller tilbake på vanilla ved feil eller ugyldig svar. Etterbehandling av chunker, boblekolonner, tilfeldige lava-tick og strøm som påvirker entiteter, kaller ikke denne leverandøren.

## Stifinning {#pathfinding}

Registrer deg for `pathfinding` for en mobtype som erstatning eller lag. `provider_claim_ops` velger `find_path`, `node_cost` eller begge. `find_path` mottar ett eller flere `BlockPos`-mål etter hverandre uten antallsfelt. Formatet for ett mål er uendret. En erstatningssti bruker målet som ligger nærmest siste veipunkt målt i Manhattan-avstand. Ved lik avstand vinner det første i inndataene. `node_cost` gjelder fortsatt bare søk med ett mål.

`find_path` returnerer en ordnet liste med `BlockPos`-veipunkter eller et tomt svar hvis det ikke finnes noen sti. Send de opprinnelige inndataene til `provider_call_next` for å gi neste registrering oppgaven. `provider_call_vanilla` eller `provider_call_next` etter siste registrering returnerer én nullbyte som markør for vanilla. Det er ingen sti. Plugins kan sende markøren videre eller erstatte den, men de kan ikke lese eller endre stien fra vanilla. Når kjeden har returnert, kjører serveren ett vanlig søk i vanilla uten egendefinert prising hvis det endelige svaret er markøren, kallet utløser en feil eller svaret er ugyldig. En gyldig erstatning gir ingen søk. `node_cost` beregner bare priser for søk som ikke fanges opp av `find_path`. Det erstatter tilleggskostnaden vanilla gir kandidaten. En negativ verdi blokkerer noden.

## Leverandører {#providers}

Hver leverandør oppgir hvilken funksjon den krever. En plugin kan sjekke om funksjonen finnes med `has_feature` før den bruker den.

| Leverandør | Funksjon | Operasjoner | Hva de dekker |
| --- | --- | --- | --- |
| `"worldgen"` | `worldgen` | 0 `stage`, 1 `spawn_position`, 2 `locate_structure`, 3 `init`, 4 `shutdown`, 5 `locate_biome`, 6 `base_height` | Generering av chunker i en dimensjon, samlet eller trinnvis. Se [Verdensgenerering](worldgen.md). |
| `"chunk_storage"` | `dynamic_worlds` | 0 `load`, 1 `save`, 2 `flush` | De eldre lagringsoperasjonene for hele chunker. Du kan ikke registrere deg for dem. En plugin bruker i stedet `storage_claim` for å tilby lagring av en verden. Lagerfilene støtter `storage_file_read_at`, `storage_file_write_at` og `storage_file_size`. `storage_current_handle` returnerer lagerhandlet i alle lagringskall. Se [lagring av chunker](../../../../../docs/plugins/STORAGE.md). |
| `"mob_ai"` | `providers` | 0 `sense`, 1 `act`, 2 `goal` | AI-en til en mobtype, med én fase som bare leser og én som kan endre, samt mål lagt til av plugins. |
| `"pathfinding"` | `providers` | 0 `find_path`, 1 `node_cost` | Stisøk og nodekostnader for mobs. |
| `"spawning"` | `providers` | 0 `natural`, 1 `special`, 2 `spawner_block`, 3 `trial_spawner`, 4 `caps`, 5 `raid_wave`, 6 `spawner_minecart` | Naturlig spawning og spesielle spawnere. |
| `"combat"` | `providers` | 0 `damage`, 1 `attack_strength`, 2 `invulnerability`, 3 `knockback`, 4 `shield`, 5 `sweep` | Skade, rustning, enchantments, knockback, sveip, skjold og ventetid mellom skader. Se [Kamp](#combat). |
| `"physics"` | `providers` | 0 `move` | Bevegelse før kollisjon for serverstyrte mobs med registrert leverandør. |
| `"block_rules"` | `providers` | 0 `neighbor_changed`, 1 `random_tick`, 2 `redstone_power` | Oppførselen til både egendefinerte blokker og blokker i vanilla. Se [Blokkregler](#block-rules). |
| `"fluid_rules"` | `providers` | 0 `scheduled_tick`, 1 `spread` | Planlagt spredning av vann og lava. Se [Væskeregler](#fluid-rules). |
| `"loot"` | `providers` | 0 `roll` | Trekninger fra loot tables. Se [Loot](#loot). |
| `"recipes"` | `providers` | 0 `match` | Søk etter passende oppskrifter og resultatene de gir. Se [Oppskrifter](#recipes). |
| `"trades"` | `providers` | 0 `offers` | Handelstilbud fra villagers og vandrende handelsmenn. |
| `"auth"` | `providers`, `auth` | 0 `login` | [Direkte innlogginger i offline-modus og klarerte lokale identiteter](#authentication). |
| `"permissions"` | `providers` | 0 `check` | Tilgangssjekker. |
| `"view"` | `providers` | 0 `chunk`, 1 `entity` | Hva som sendes til hver spiller, for spillertilpassede blokker og forkledninger. |
| `"feature"` | `feature_types` | 0 `place` | En feature-type fra pluginen, til features i datapacks. Se [Feature-typer](worldgen.md#feature-types). |

I [referansen for leverandører](api/providers.md) finner du bytene hver operasjon tar imot og returnerer.

Rutes nå: `"auth"`, `"block_rules"`, `"combat"`, `"feature"`, `"fluid_rules"`, `"loot"`, `"mob_ai"`, `"pathfinding"`, `"permissions"`, `"physics"`, `"recipes"`, `"spawning"`, `"trades"`, `"worldgen"`. Registrering for andre leverandører gir feilen `unsupported`, så en plugin med `@override` for en av dem lastes ikke inn. Alle operasjonene til leverandørene som rutes, blir kalt. En `"worldgen"`-registrering uten `stages:` dekker bare trinnet `terrain`.

Registrer `spawning` for en mobkategori med navnerom, som `minecraft:monster` for `natural`, eller for `minecraft:phantom`, `minecraft:patrol`, `minecraft:cat`, `minecraft:zombie_siege` eller `minecraft:wandering_trader` for `special`. Begge operasjonene returnerer en binær NBT-liste (en tom liste hindrer spawning) eller byten `0` for vanilla. Bruk `provider_claim_ops` for å aktivere `caps` for en kategori og overstyre den globale, regionale eller lokale grensen. Registrer `minecraft:spawner` eller `minecraft:trial_spawner` for å delegere, hoppe over eller erstatte SpawnData for en syklus eller et forsøk som står for tur. Spawning under generering av chunker rutes ikke.

Registrer `minecraft:spawner_minecart` separat for `spawner_minecart` (operasjon 6, API 1.126). Serveren spør én gang før de `SpawnCount` forsøkene i hver syklus som står for tur. Bruk `cart` til å skille vognene under kallet, selv når de står i samme blokk. Handlet gir ingen tilgang til entiteten. Ikke lagre det. `world` angir dimensjonen og `pos` blokken vognen er i. Returner byte `0` for å bruke `spawn_data`, byte `1` for å hoppe over alle forsøkene uten å starte ventetiden på nytt, eller en ny SpawnData-compound for denne syklusen. Ved ugyldig svar, ukjent entitetstype eller spillertype brukes de opprinnelige dataene.

Registrer `minecraft:raid` for `raid_wave`. Serveren kaller operasjonen én gang etter at den har valgt blokken for bølgen, men før den trekker hvilke mobs som blir med. Delegering returnerer markøren for vanilla uten å returnere mobene som trekkes. Hvis du hopper over bølgen, går telleren fram én bølge og den vanlige nedtellingen fortsetter. Serveren kontrollerer hele erstatningen mot grensene i vanilla for hver type, vanskelighetsgrad, bølge og bonusstatus. Kontrollen inkluderer de vanlige rytterne som serveren legger til og setter på ridedyr. Posisjonene holder seg innenfor den valgte blokken i samme høyde som i vanilla. Hosten styrer fortsatt tilstanden til raidet, bossbaren, varsler, kapteiner, sporing av angripere og telling av bølger.

Ved erstatning av en patrulje leder den første godkjente pillageren patruljen. Serveren setter opp pillagerne som i vanilla. For hver godkjente vandrende handelsmann i en erstatning setter serveren hjemstedet, leter etter plasser til de to lamaene i bånd og nullstiller sannsynligheten for å spawne en handelsmann.

`"physics"` kjører `move` før kollisjon under bevegelsen til en serverstyrt mob med registrert leverandør. Registrer en bestemt mobtype fra vanilla. Lagene kjører etter prioritet og deretter innlastingsrekkefølge, fulgt av erstatningen som vinner. Kallet kan bare lese og får et øyeblikksbilde av mobens nåværende tilstand og ønsket forskyvning. Returner en vektor med endelige verdier på opptil 10 blokker langs hver akse, eller send den opprinnelige bevegelsen videre uendret. Ved ugyldig svar brukes vanilla. Kollisjon, fallskade, blokkeffekter og bevegelse for spillere, kjøretøy og prosjektiler følger fortsatt vanilla.

## Loot {#loot}

Leverandør 8, operasjon 0 (`roll`), kjører etter at serveren har trukket fra en loot table som en plugin har registrert seg for. Registrer én tabell med hele ID-en, for eksempel `minecraft:gameplay/piglin_bartering` eller `minecraft:entities/blaze`. Lagene kjører i synkende prioritetsrekkefølge og deretter i innlastingsrekkefølge, fulgt av erstatningen som vinner.

Serveren trekker før den spør, så en registrering endrer aldri trekningene i vanilla. Deleger én gang med de opprinnelige inndataene. `provider_call_next` går til neste lag eller til vanilla, og `provider_call_vanilla` returnerer stablene som allerede er trukket.

Etter `import calcite.loot_roll.{LootRoll}` bruker du `try LootRoll.read(op, input)` i en `@override`-behandler eller `try LootRoll.from_input(input)` for hele bufferen fra `invocation_input`. Både det lagrede verktøyet `tool` og hver entitetsrolle er valgfrie i øyeblikksbildet. For eksempel kan `attacking_player` mangle, og profilen `player` kan også mangle. Ukjente felt blir ignorert. Feil operasjon, ugyldige felt eller ekstra byte på slutten gir `bad_layout`. Send de opprinnelige bytene uendret videre.

Inndataene er operasjons-ID-en som en `u32` i little-endian-rekkefølge, fulgt av en navnløs NBT-compound. Felter som trekningen ikke har, er utelatt.

| Felt | Type | Hva det er |
| --- | --- | --- |
| `table` | streng | ID-en til tabellen. |
| `seed` | long | Trekningens eget seed, eller 0 hvis den bruker tabellens tilfeldige sekvens eller verdenens tilfeldighet. |
| `world` | long | Handle for verdenen. |
| `luck` | float | Flaksen som ble brukt i trekningen. |
| `origin` | liste med tre doubles | Hvor trekningen skjer. |
| `tool` | compound | Verktøyet, som en lagret itemstabel. |
| `state` | int | ID-en til blokktilstanden, slik `block_get` gir den. |
| `damage_type` | streng | Hva som drepte entiteten, for eksempel `minecraft:player_attack`. |
| `this`, `attacker`, `direct_attacker`, `attacking_player`, `interacting_entity`, `target_entity` | compound | Entitetene, med navnene de har i vanilla. |

Hver entitet har strengen `type` og, når de er kjent, `pos` (tre doubles) og `entity`, som er handlen som en long. En spiller har også `player`, handlen som en long, og strengene `uuid` og `name`. Når en mob dør, er `this` moben og `attacking_player` spilleren som får æren for drapet.

Returner en navnløs NBT-liste med lagrede itemstabler (`id`, `count`, `components`). En tom liste gir ingen ting. Serveren bruker stablene fra vanilla hvis kallet feiler, hvis en stabel ikke kan leses eller er større enn itemet tillater, eller hvis listen har over 1024 stabler. Kall kan ikke endre verdenen, og inndataene er alt de får lese om trekningen. Bruk handlene til å kjenne igjen entiteter og spillere fra hendelser, eller ta vare på dem til et senere kall. `random_u64` trekker fra pluginens egen strøm.

Serveren spør når mobs, spillere og armor stands dør, og ved byttehandel med pigliner, fiske, klipping, børsting, plukking av bær, utskjæring av gresskar, bearbeiding av jord med hakke, gaver og ting mobs legger igjen, utstyr til mobs, trial spawners, vaults, belønninger for advancements og `/loot` med en navngitt tabell.

Den spør ikke om disse trekningene:

- Det blokker slipper, også med `/loot mine`. Endre det med `drops` i hendelsen `block_break`.
- Kister, andre beholdere og kjøretøy med kiste.
- Det en dispenser får ved å bruke et item på en blokk, for eksempel når den klipper en bikube.
- En tabell inne i en annen tabell. Registrer den ytterste.
- En tabell som er skrevet direkte på stedet, og itemet en vault viser fram.
- Det en [live-instans](live-instance.md) trekker eller dreper i sine egne kall.

Bruk [`loot_table_add`](registries.md#loot-tables) for å legge puljer til en tabell, også disse.

Registrering av en vanilla-tabell under `blocks/`, `chests/`, `barrels/`, `dispensers/` eller `pots/` gir feilen `unsupported`, bortsett fra vault-belønningene `minecraft:chests/trial_chambers/reward` og `minecraft:chests/trial_chambers/reward_ominous`. Serveren kan ikke vite hvor en datapack trekker fra sine egne tabeller, så en registrering for en av dem lastes inn selv om serveren aldri spør om den.

## Oppskrifter {#recipes}

Leverandør 9, operasjon 0 (`match`), kjører når serveren leter etter oppskriften som passer til noen items. Registrer én oppskriftstype: `minecraft:crafting`, `minecraft:smithing`, `minecraft:smelting`, `minecraft:blasting`, `minecraft:smoking` eller `minecraft:campfire_cooking`. Alle andre typer gir feilen `unsupported`. Lagene kjører i synkende prioritetsrekkefølge og deretter i innlastingsrekkefølge, fulgt av erstatningen som vinner.

Serveren finner treffet i vanilla før den spør. Deleger én gang med de opprinnelige inndataene. `provider_call_next` går til neste lag eller til vanilla, og `provider_call_vanilla` returnerer treffet som allerede er funnet.

Inndataene er operasjons-ID-en som en `u32` i little-endian-rekkefølge, fulgt av en navnløs NBT-compound.

| Felt | Type | Hva det er |
| --- | --- | --- |
| `type` | streng | Oppskriftstypen. |
| `world` | streng | ID-en til verdenen det skjer i, for eksempel `minecraft:the_nether`. |
| `inputs` | liste med compounds | En lagret itemstabel for hver plass, alltid med antall 1, eller en tom compound for en tom plass. Smiing har malen, grunnlaget og tillegget. Steking har ett item. |
| `width`, `height` | int | Bare ved crafting: størrelsen på rutenettet, uten tomme rader og kolonner langs kantene. |
| `crafter` | byte | Bare ved crafting: 1 hvis en crafter spør. |

Returner ingen byte hvis ingen oppskrift passer. Ellers returnerer du en navnløs NBT-compound.

| Felt | Type | Hva det er |
| --- | --- | --- |
| `recipe` | streng | ID-en til en oppskrift som finnes og har denne typen. |
| `result` | compound | Valgfritt. Itemstabelen den lager, med hvilke komponenter som helst. Uten den gjelder det oppskriften selv lager av disse itemene. |
| `remaining` | liste med compounds | Valgfritt, bare ved crafting: det som blir igjen på hver plass, i samme rekkefølge som `inputs`, eller en tom compound for ingenting. Uten feltet etterlater hvert item det samme som i vanilla. |

Svar bare ut fra inndataene. Serveren beholder et svar for hver verden til oppskriftene eller registreringene endres, og den sier ikke hvem som lager noe. En ovn eller et leirbål spør på nytt etter 20 ticks.

En oppskrift som er lagt til med `recipe_add` og har `calcite:by_claim` satt til sann, passer bare der en registrering navngir den.

Hvis et kall krasjer, går tom for tid, returnerer en feil eller gir et svar som ikke kan leses, står det i loggen, og treffet i vanilla gjelder. En oppskrift med `calcite:by_claim` passer ikke da. Neste endring av itemene spør på nytt.

`recipe_match` og loot tables som smelter et item, spør ikke.

## Handel {#trades}

Leverandør 10, operasjon 0 (`offers`), kjører bare når serveren trekker nye tilbud. Registrer `minecraft:villager` eller `minecraft:wandering_trader`. Lagene kjører i synkende prioritetsrekkefølge og deretter i innlastingsrekkefølge, fulgt av erstatningen som vinner. Deleger én gang med de opprinnelige inndataene. `provider_call_next` går til neste lag eller til vanilla. `provider_call_vanilla` returnerer de samme tilbudene fra vanilla uten ny trekning.

Først kommer operasjons-ID-en som en `u32` i little-endian-rekkefølge. Deretter kommer en NBT-compound uten navn i overføringen, med strengene `trader` og `profession` og heltallet `level`. Vandrende handelsmenn bruker `minecraft:none` og nivå 1. Returner en navnløs NBT-liste med lagrede tilbud som compounds. Ta med `buy`, `sell`, eventuelt `buyB` og de lagrede feltene for pris, beholdning og XP. En tom liste fjerner hele utvalget. Ved feil eller ugyldig liste brukes vanilla. Serveren håndterer fortsatt påfyll, priser, betaling og XP.

I en `@override` sender du `op` og `input` til `TradeDraw.read`. Ved direkte kall bruker du `TradeDraw.from_input` med operasjons-ID-en inkludert. Denne funksjonen tar imot svaret fra `call_next` og føyer en bok til tilbudene fra en bibliotekar på nivå 2.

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

`read_offers` gir uavhengige kopier i den rekkefølgen tilbudene ble trukket. Hver `TradeItem` har et antall fra 1 til 99. Komponentene som er oppgitt for betalingen, må stemme nøyaktig. Bare i resultatet kan du fjerne en komponent med en tom sammensatt tagg under en nøkkel som begynner med `!`. `write_offers` kontrollerer de lagrede tallene og begrenser både kodet størrelse og beregnet minnebruk til 1 MiB hver. Serveren kontrollerer navnene på gjenstander og komponenter og beregner prisen for kunden.

Her betaler kunden fire smaragder for et kompass med eget navn og fortryllelsesglans.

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

Betalingen må samsvare med hver komponent du har angitt uttrykkelig, selv om verdien er den samme som gjenstandens standardverdi. Bruk `reset` for å utelate komponenten fra prisen. Bruk `item.edit(ctx)` for å få betalingen eller resultatet tilbake som en `ItemEdit`. Det feiler for en kostnad med et antall over stabelgrensen. En kostnad kan ikke fjerne komponenter. Etter `remove_data` må du også kalle `reset("custom_data")`. Konverteringene avviser `calcite:inactive_enchantments` på rotnivå og ekstra felt i de lagrede dataene.

`TradeCosts.new()` starter med en tom liste. `offer.costs()` henter kostnadene fra et tilbud. `add` legger til en kostnad til slutt, og `replace` erstatter listen. `items()` gir en kopi i samme rekkefølge. `remove(0)` tar ut den første kostnaden og gir den tilbake. `costs.offer(sell)` og `offer.with_costs(costs)` krever én eller to kostnader.

`offer.adjust_item(ctx, item)` kopierer en gyldig stabel og endrer bare antallet ut fra de lagrede vilkårene i tilbudet og grensen for den stabelen. Lager og kundedata forblir uendret. Kallet bruker `trade_price` fra API 1.140.

Bruk `offer.adjusted_buy(ctx)` for den første kostnaden med den lagrede justeringen eller `offer.villager_buy(ctx, 10, some(0))` for en kunde med omdømme 10 og Landsbyens helt I. Utelat siste argument uten effekt. Begge gir en kopi som tar hensyn til etterspørselen og stabelgrensen. De endrer ikke den andre kostnaden, sjekker ikke lageret og åpner ingen meny. Begge kaller `trade_price` med ett tilbud.

Sett `offer.keep_special_price = true` for å beholde `special_price` ved kundebytte og påfyll. Omdømme og Landsbyens helt gir da verken rabatt eller tillegg. Etterspørselen kan fortsatt endre prisen. Sett multiplikatoren til null for å se bort fra den også.

Før du stoler på `keep_special_price` eller `trade_price`, må du sjekke at `ctx.abi_version()` returnerer minst `0x1008c` (API `1.140`). Eldre servere godtar en `api_version` med samme hovedversjon. De forkaster flagget allerede når de trekker tilbudet, slik at neste kunde kan endre spesialprisen uten varsel. Vanilla ignorerer også flagget.

For å beregne en pris i en region sender du `i64`-verdien fra `weighted()` direkte til `villager_buy`. Eksemplet forutsetter at kunden ikke har effekten Landsbyens helt. Hvis det mangler sladder eller en oppføring for kunden, blir omdømmet null. Lesefeil sendes videre.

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

Referanse: [leverandør](api/provider.md), [leverandører](api/providers.md).
