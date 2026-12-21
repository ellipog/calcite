---
title: Exempeltillägg
description: Homes, Chat filter, Teleport requests, Zombie heart och Supply drops byggs med plugin-SDK:n (API 1.0).
---

# Exempeltillägg

De här fem pluginerna skissades först i påhittad Calx-syntax (`P0.1`). Alla fem byggs nu som native bibliotek eller som WebAssembly med plugin-SDK:n (API 1.0). Calcite testar båda byggena på en testserver.

| Tillägg | Belastar | Fil |
| --- | --- | --- |
| Homes | Kommandon, beständig data per spelare, teleportering | [`homes/homes.calx`](../../../../../plugins/samples/homes/homes.calx) |
| Chat filter | Händelser som kan avbryta eller ändra det som händer, stränghantering | [`chatfilter/chatfilter.calx`](../../../../../plugins/samples/chatfilter/chatfilter.calx) |
| Zombie heart (eget mobdrop) | Entitets- och loothändelser, skapa ett föremål | [`zombieheart/zombieheart.calx`](../../../../../plugins/samples/zombieheart/zombieheart.calx) |
| Teleport requests (teleport mellan regioner) | Meddelanden mellan regioninstanser, lämna över en spelare till en annan region | [`tpa/tpa.calx`](../../../../../plugins/samples/tpa/tpa.calx) |
| Supply drops (tidsstyrd världshändelse) | Schemaläggare, den globala instansen, sändning till varje region | [`supplydrop/supplydrop.calx`](../../../../../plugins/samples/supplydrop/supplydrop.calx) |

Homes byggs mot SDK:n, med sitt manifest i [`homes/homes.toml`](../../../../../plugins/samples/homes/homes.toml) och sitt paket i [`homes/calx.toml`](../../../../../plugins/samples/homes/calx.toml).

Chat filter använder [`chatfilter/chatfilter.toml`](../../../../../plugins/samples/chatfilter/chatfilter.toml) och [`chatfilter/calx.toml`](../../../../../plugins/samples/chatfilter/calx.toml). Bygg från `chatfilter/` med `calx build --plugin chatfilter.calx` eller `calx build --target wasm32 chatfilter.calx`. Installera binären bredvid `chatfilter.toml`, och sätt sedan `words`, `action` (`mask`, `block` eller `strike`), `strikes_to_mute` och `mute_minutes` i `plugins/chatfilter/config.toml`. Ordlistan är tom som standard. En mask ändrar vad mottagarna ser, inte den signerade texten de får. Operatörer kan köra `/chatfilter mute <player> [minutes]` och `/chatfilter unmute <player>`.

## Teleport requests {#teleport-requests}

`/tpa <player>` ber om att teleportera till en annan spelare. Mottagaren kan klicka på Accept eller Deny, eller använda `/tpaccept [player]` och `/tpdeny [player]`. Utan namn använder de här kommandona den senaste väntande begäran. Alla tre använder `tpa.use`. Begäranden går ut efter `expire_ticks` (standard: 1200 servertickar, ungefär 60 sekunder). Teleporten använder mottagarens senaste position när godkännandet levereras. Om någon av spelarna har lämnat sker ingen teleport.

[Manifest](../../../../../plugins/samples/tpa/tpa.toml) · [`calx.toml`](../../../../../plugins/samples/tpa/calx.toml)

Zombie heart lägger till ett ätbart föremål av röd färg i dropsen från zombier som dödats av spelare. Plundring på vapnet som hölls vid döden förbättrar oddsen. Bygg från `zombieheart/` med `calx build --plugin zombieheart.calx` eller `calx build --target wasm32 zombieheart.calx`, och installera sedan binären bredvid [`zombieheart.toml`](../../../../../plugins/samples/zombieheart/zombieheart.toml). Bevilja `registries` och `world_write`. Sätt `chance`, `looting_bonus` och `heal` i `plugins/zombieheart/config.toml`.

Supply drops placerar lootkistor nära inloggade spelare och tar bort utgångna kistor som ingen öppnade. Bygg från `supplydrop/` med `calx build --plugin supplydrop.calx` eller `calx build --target wasm32 supplydrop.calx`. [Paketera bygget](../../docs/plugins/packaging.md) med [`supplydrop.toml`](../../../../../plugins/samples/supplydrop/supplydrop.toml) som `plugin.toml`. Ta med den medföljande `data/`-katalogen i ett betrott native paket, eller kopiera den till `plugins/supplydrop/data/` för båda körmiljöerna. Bevilja `persistence` och `world_write`. Sätt `every` och `lifetime` i tickar, `min_players`, `radius` i block och `loot` i `plugins/supplydrop/config.toml`. Ett drop försöker med spelarens kolumn om den valda kolumnen inte är tillgänglig. En utgången låda väntar tills en spelare är i en region som kan redigera den.

## Pack links {#pack-links}

Pack links publicerar resurspaket och ger spelarna länkar till dem. `/pack` listar paketen, och ett klick laddar ner paketet i webbläsaren. Kommandot använder `packlink.use`.

Bygg [`packlink.calx`](../../../../../plugins/samples/packlink/packlink.calx) i `packlink/` med `calx build --plugin packlink.calx` eller `calx build --target wasm32 packlink.calx`. Lägg binärfilen bredvid [`packlink.toml`](../../../../../plugins/samples/packlink/packlink.toml). Lägg färdiga zip-filer, eller mappar med en `pack.mcmeta`, i `plugins/packlink/files/`, och skriv namnen i `plugins/packlink/config.toml`, till exempel `packs = ["blocks.zip", "sounds"]`. Spelarna laddar ner från spelets egen port. Se [Resurspaket](../../docs/plugins/resource-packs.md).

## Exempel med moddad klient {#modded-client-showcase}

Bygg [`modded_showcase.calx`](../../../../../plugins/samples/modded_showcase/modded_showcase.calx) från `modded_showcase/` med `calx build --plugin modded_showcase.calx` eller `calx build --target wasm32 modded_showcase.calx`. Installera binären bredvid [`modded_showcase.toml`](../../../../../plugins/samples/modded_showcase/modded_showcase.toml). Bevilja `registries` och `modded_clients` till `[plugins.modded_showcase]` i `plugins/capabilities.toml`.

Använd en testserver: klienter som inte annonserar `modded_showcase:version` i `minecraft:register` innan de svarar på Select Known Packs kan inte ansluta. Servern synkar skadetypen `modded_showcase:resonance` och skickar en versionsutmaning på en byte (`1`) på `modded_showcase:version`. En klient kontrollerar registerposten och svarar på samma kanal med sin stödda version som en byte. Bara version `1` låter konfigurationen slutföras. TCP-testet simulerar den här klienten; ingen klientmod för Fabric eller NeoForge ingår.

## Exempel på världsgenerering och mob-AI/strid {#world-generation-and-mob-aicombat-showcases}

- [Världsgenerering](../../../../../plugins/samples/worldgen_showcase/README.md) (på engelska): Ersätt Overworlds terräng med granitåsar och seedade dioritådror.
- [Mob-AI och strid](../../../../../plugins/samples/mob_ai_showcase/README.md) (på engelska): Få zombier att jaga grisar och ta halv skada.

## Hur en plugin är uppbyggd {#how-a-plugin-is-laid-out}

En plugin är en modul med en `@plugin(...)`-deklaration. Dess kod hamnar på tre sorters ställen:

- **`region { ... }`** håller hanterare som körs inne i en region: händelser, spelarkommandon och meddelanden som skickas till en spelare eller en position. Det finns en kopia per region (D16), men den har inga fält. Inuti den är `region` den aktuella regionen.
- **`global { ... }`** håller den globala instansen: timers, världsomfattande tillstånd och meddelanden som skickas till `global`. Det finns exakt en. Inuti den är `global` själva instansen.
- **Översta nivån** håller typer, konfiguration, behörigheter, föremål och funktioner som fungerar var som helst. Ett kommando som konsolen kan köra finns också här, eftersom en spelares kommando körs i hens region och konsolens körs i den globala instansen, så dess kropp kan bara använda det som båda har.

Tre namn är alltid tillgängliga: `config` (pluginens konfiguration, densamma för varje region under en tick), `server` (spelarkatalogen, sändningar och tid) och pluginens egna deklarationer.

## Syntax som används i skisserna {#syntax-used-in-the-drafts}

| Syntax | Betydelse |
| --- | --- |
| `let x = ...`, `var x = ...` | En oföränderlig eller en föränderlig bindning |
| `T?`, `none`, `if let x = opt { }` | Ett valfritt värde. Det finns ingen null (D23) |
| `let x = opt else <return, fail or similar>` | Packar upp ett valfritt värde eller lämnar funktionen |
| `a ?? b` | `a` om det har ett värde, annars `b` |
| `fn f() -> T ! E`, `fail e` | En funktion som kan misslyckas med ett `E` i stället för att returnera ett `T` |
| `t"<green>Hi {name}"` | En textkomponent. Taggar kontrolleras vid kompilering, och interpolerade strängar escapas, så en spelares namn kan inte injicera formatering. Interpolerade `Text`-värden infogas som komponenter |
| `\|p\| { ... }`, `p.after(ticks: n) \|p\| { ... }` | En closure, och en closure som skickas som sista argument |
| `@attribute(args)` | Ett attribut som värd-API:t ger betydelse, som `@command` eller `@save` |
| `send target Msg { ... }` | Skickar ett meddelande till en spelare, `global` eller `region_at(world, pos)` |
| `struct Name(String)`, `name.0` | En omslutningstyp med ett fält |
| `Item.red_dye`, `EntityKind.zombie` | En konstant som genererats från vanillas data, namngiven efter sitt vanilla-id. Handskrivna enums, som `MoveCause.Walk`, använder versaler |

### Attribut som värd-API:t definierar {#attributes-the-host-api-defines}

| Attribut | På | Betydelse |
| --- | --- | --- |
| `@plugin(id:, name:, version:, api:)` | modulen | Pluginens metadata. `api` är värd-API:ts huvudversion (D35) |
| `@config` | en struct | Läses från `plugins/<id>/config.toml`, där fältens standardvärden fyller luckor. En omladdning träder i kraft vid tickbarriären |
| `@derived` | ett konfigurationsfält | Beräknas från de andra fälten varje gång konfigurationen läses in, och delas sedan skrivskyddat |
| `@permission(node, default:)` | en `const` | Deklarerar en behörighetsnod, med `everyone` eller `op` som standard |
| `@save(per: Player \| Chunk \| Entity)` | en struct | Beständig data kopplad till det objektet, i Calcites filer bredvid världen (D36) |
| `@session(per: Player)` | en struct | Data kopplad till en inloggad spelare, sparas aldrig |
| `@save var` | ett globalt fält | Beständigt globalt tillstånd |
| `@message` | en struct | En typ som kan skickas mellan instanser |
| `@item(id)` | en `const` | Ett eget föremål, gjort av ett vanilla-föremål och datakomponenter |
| `@command(path, permission:)` | en funktion | Ett kommando. Sökvägen och parametrarna bildar Brigadier-trädet |
| `@on(Event, priority:)` | en funktion | En händelsehanterare |
| `@receive` | en funktion | Hanterar ett meddelande, valt efter meddelandetypen |
| `@every(ticks:)` | en global funktion | En timer i den globala fasen |

## Vad skisserna visade {#what-the-drafts-found}

Detta är designresultaten. De som nu är beslut loggas i [`../../docs/decisions.md`](../../../../decisions.md) (på engelska).

1. **Regioner behåller inget plugintillstånd (D42).** Regioner delas och slås ihop (D22), så tillstånd som behålls per region skulle kräva pluginkod för att dela och slå ihop det. Ingen av de fem behövde det. Tillstånd finns på spelare, chunkar och entiteter (och flyttar med dem), i den globala instansen eller i konfigurationen, vars härledda värden delas skrivskyddat.
2. **Vyer och handtag (D43).** `Player`, `Region`, chunkdata och andra levande objekt är *vyer*: referenser som inte kan lagras, fångas av en closure eller skickas. De är giltiga bara i hanteraren som fick dem, vilket är det som gör regionavgränsningen till en kontroll vid kompilering. `PlayerRef` och andra handtag (D24) kan lagras och skickas, och att slå upp ett ger en vy bara i regionen där objektet finns. Pluginkod skriver aldrig en livstid.
3. **Closures som körs senare fångar bara värden som kan skickas.** En uppgift eller ett återanrop kan utlösas efter att spelaren har flyttat till en annan region, så den får tillbaka spelaren som en ny vy (`p.after(...) |p| { ... }`) i stället för att fånga den gamla. Kompilatorn kontrollerar fångsterna.
4. **Slump och tid kommer från värden (D44).** Varje plugin har sin egen slumpström per region och en i den globala instansen, aldrig vanillas, så att installera en plugin ändrar inte vad vanilla slår härnäst. `server.now()` är väggklockans tid som fångas en gång i början av ticken och spelas in i indataloggen, så att uppspelningar matchar (D21).
5. **Chatt filtreras genom maskering (D45).** Att ändra ett signerat chattmeddelande bryter dess signatur. Filtret maskerar intervall med vanillas egen filtermask, som klienten visar som `####`. Värden konverterar UTF-8-byteintervall till UTF-16-positionerna som protokollet använder.
6. **Meddelanden har uttryckliga leveransregler (D46, D50).** Ett meddelande hanteras nästa gång dess mål körs: en regions meddelande till `global` som skickas under pakethanteringen hanteras senare i samma tick, en global instans meddelande till en region hanteras i den regionens världsfas i samma tick, och ett meddelande mellan regioner hanteras i nästa tick. Till en spelare går det dit hen är, och om hen är offline kastas det, eller behålls tills hen ansluter med `offline: keep`. Till en position går det till den region som äger den chunken vid leveransen, och om chunken inte är inläst väljer avsändaren `load: true` (läs in den och leverera sedan) eller `load: false` (leverera när den läses in nästa gång).
7. **Händelser bär ögonblicksbilder av fakta från andra regioner.** En zombie kan dö av en pil som skjutits från en annan region, så `EntityDeath` bär dödaren som en `PlayerRef` och en kopia av vapnet, i stället för att hanteraren sträcker sig över regioner.
8. **Teleportering är en begäran som avgörs vid tickbarriären.** `p.teleport(location)` och `p.teleport_to(player_ref)` lämnar över spelaren till en annan region eller dimension vid behov, och läser in chunkar först. `teleport_to` använder målets position vid barriären. Misslyckanden kommer tillbaka till ett återanrop i spelarens region.
9. **Varje region kan läsa en spelarkatalog.** Namn, handtag, världar och positioner, som ögonblicksbild i början av varje tick, i en fast ordning. Kommandon använder den för att lösa upp spelarargument, och den globala instansen använder den för att välja spelare.
10. **Grova händelser håller hanterare billiga.** `PlayerMoveBlock` utlöses bara när en spelare går in i ett nytt block. Rörelsehanterare är den vanligaste källan till pluginlagg på andra servrar.
11. **Attribut kräver en mekanism för kodgenerering i Calx.** Nästan varje feature i värd-API:t här är ett attribut (`@command`, `@save`, `@message` och resten). Calx behöver ett sätt för ett bibliotek att definiera attribut som genererar kod vid kompilering, samma mekanism som paketkodgenereringen (`P4.1`) behöver, så att värd-API:t inte hårdkodas in i kompilatorn.
12. **Problem med vanilla-paritet för inventeringen av globala system (`P0.4`).** Entitetsselektorer (`@a[distance=..10]`, `@p`) och spelarnamnsargument måste se spelare i varje region, och sändningar måste nå varje region i samma tick.

## Vad Calx behöver (för `CALX_SPEC.md` v0) {#what-calx-needs-for-calxspecmd-v0}

- Moduler och importer, fria funktioner, namngivna argument och standardvärden för parametrar
- Structar med standardvärden för fält, omslutningsstructar med ett fält, enums, och `match` med mönster för enums och valfria värden
- Likhet, hashning och ordning utarbetade för enkla typer, så att ett `HomeName` kan vara en map-nyckel
- Ett sätt för en typ att ange hur den visas i text, så att `{config.mute_for}` kan interpoleras
- Gränssnitt med associerade konstanter (`Argument`s `parser`), och generics (`List<T>`, `Map<K, V>`, `SortedMap`, `LinkedMap`)
- Valfria värden med `if let`, `let ... else`, `??` och `map`/`or`, och att jämföra en `T?` med en `T`
- Feltyper (`! E`, `fail`), så att ett kommando kan misslyckas med ett meddelande
- Closures, syntax för avslutande closures, och en fångstkontroll för closures som körs senare
- Vyer som andra klassens referenser, så att pluginkod inte behöver några livstider
- En egenskap "kan skickas" som kompilatorn räknar ut för varje typ: enkel data och handtag ja, vyer och closures nej
- `send` som en del av regionaktörer, med mål som biblioteket anger
- Biblioteksdefinierade attribut och kodgenerering vid kompilering, och biblioteksdefinierade prefix för strängliteraler som `t"..."` som kontrolleras vid kompilering
- `let`/`var`, `+=`, `and`/`or`/`not`, `for ... in`, och uttryckliga talkonverteringar som `f64(x)`

## Vad värd-API:t behöver (för `HOST_API.md`) {#what-the-host-api-needs-for-hostapimd}

- **Plugin och konfiguration:** metadata, TOML-konfiguration med standardvärden, omladdning vid tickbarriären, härledda konfigurationsvärden
- **Behörigheter:** noder, standardvärdena `everyone`/`op`, `has`
- **Data:** sparad data per spelare, chunk och entitet, sessionsdata per spelare, sparat globalt tillstånd, och att lägga till fält utan att bryta gammal data
- **Kommandon:** literala sökvägar, typade argument med standardvärden, gränssnittet `Argument` (klienttolk, tolkning, förslag), spelar- och konsolavsändare, felmeddelanden, `PlayerRef`-argument för inloggade eller offline-spelare
- **Text:** taggade literaler, klick- och hovringsåtgärder, sammanfogning och tillägg
- **Spelare:** `send`, `name`, `ref`, `location`, `block_position`, `eye_position`, `has`, `heal`, `teleport`, `teleport_to`, `after`, `data`
- **Uppgifter:** fördröjda uppgifter per spelare som flyttar med spelaren och kan avbrytas, och globala timers
- **Händelser:** `PlayerMoveBlock` med sin orsak, `PlayerChat` (avbryta, maskera), `EntityDeath` (sort, spelardödande, ögonblicksbild av vapnet, drops), `ItemConsumed`, `ContainerOpen`, med prioriteter
- **Föremål:** egna föremål från vanilla-föremål och datakomponenter, `is`, `stack`
- **Värld:** `top_y` per höjdkarta, `block`, `set_block` (med eller utan drops), typad `block_entity`, `chunk_at`, `play_sound`, `particles`
- **Loot:** loot-tabeller och seeds på behållare, och pluginers datapaket
- **Meddelanden:** till en spelare (kasta eller behåll när offline), till `global`, till en position (läs in eller vänta), `@receive`-hanterare
- **Server:** spelarkatalogen, `broadcast` (valfritt till en behörighet), `broadcast_sound`, `now`, `tick`
- **Slump:** `region.random()`, `global.random()`
- **Register:** typade konstanter för entitetssorter, föremål, block, förtrollningar, ljud, partiklar och höjdkartor, genererade från vanillas data (fas 2)

## Öppna frågor {#open-questions}

- **Vänta över tickar.** Flödet för teleportbegäranden är utspritt över fem hanterare. Något som `await` över tickar skulle låta det läsas uppifrån och ned. Återkom till det när fas 7 visar hur ofta pluginer behöver det.
- **Regioncacher.** Om en verklig plugin behöver tillstånd per region, lägg till en cache som värden får kasta vid varje delning eller sammanslagning. Inget av exemplen behövde en.
- **Meddelanden som inte kan levereras.** Ett meddelande till en spelare som loggat ut kastas tyst. En plugin kanske vill veta det.
- **Behållna meddelanden och pluginuppdateringar.** Ett meddelande som behålls för en chunk som inte är inläst eller en offline-spelare kan överleva pluginversionen som skickade det, så meddelandetyper behöver samma regler för att lägga till fält som sparad data.
- **Byta namn på sparade fält.** Att lägga till ett fält är säkert. Att byta namn på ett kräver ett sätt att ange vad det hette tidigare.
