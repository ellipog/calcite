---
title: Liveinstanser
description: Hur en native plugin behåller sitt minne från start till att den laddas ur, ändrar världar, entiteter och spelare direkt på servertråden, och vad du ska se upp med.
---

# Liveinstanser

En plugin med behörigheten `live` har en liveinstans: ett eget värde från pluginen som stannar i minnet mellan anrop. Servern anropar den på servertråden, och det som den ändrar med `live_*`-funktionerna ändras direkt, så nästa rad läser det nya blocket, den nya entiteten eller den nya stacken. Den är till för moddar med egna maskiner, nätverk eller fordon, där en ändring leder till en annan inom samma tick.

Bara native pluginer som är byggda med SDK 1.22 eller senare kan ha en: `abi.live_call` behöver SDK:ns native del. Servern laddar ingen annan plugin som har beviljats `live`.

## När du ska använda en {#when-to-use-one}

| Använd en liveinstans för | Använd det vanliga API:et för |
| --- | --- |
| Block och entiteter vars tillstånd du håller som structar och räknar ut varje tick. | Kommandon, chatt, rättigheter, ekonomi, skydd och andra pluginer som reagerar på en händelse och sedan är klara. |
| Ändringar som beror på vad ändringen före dem gjorde, som att flytta en stack genom fem behållare på en tick. | Ändringar som kan vänta till anropets slut, med `block_set` eller `blocks_write`. |
| Krokar som händelserna inte har, som varje användning av varje block innan blocket gör något. | Att avbryta eller ändra vad spelare gör, med [händelser](events.md) och deras prioriteter. |
| Menyer med egna platser, och klienter med din modd. | Kistmenyer och dialoger på vanilla-klienter, med [inventarier](inventories.md). |

Det vanliga API:et gör också det här bättre:

- En hanterare som misslyckas ändrar ingenting. Ett liveanrop som misslyckas har redan ändrat det som det har ändrat.
- En hanterare har en tickbudget, så en långsam plugin stoppas. Ett liveanrop kan hålla upp servern i en minut.
- Poster som du håller med [`@save`](data-and-config.md) sparas åt dig. Det som en liveinstans har i minnet går förlorat om den inte skriver ut det.
- Runt hanterare fortsätter tickens övriga arbete där det går. Under ett liveanrop väntar resten av ticken.
- Pluginen kan också byggas som [WebAssembly](wasm.md).

En plugin med en liveinstans kan fortfarande använda det mesta av det vanliga API:et: se [det vanliga API:et](#the-ordinary-api).

## Exempel {#example}

När en kristall används växer en pelare av glas på den, upp till 8 block hög, i ett anrop. Instansen minns hur många block den har låtit växa sedan den startade.

```calx
import calcite.{AbiError, BLOCK_UPDATE_CLIENTS, BLOCK_UPDATE_NEIGHBORS, BlockUseCall, CALL_KIND_CALLBACK, CALL_KIND_LIVE, GlobalCtx, LIVE_CALL_START, LOG_LEVEL_ERROR, LOG_LEVEL_INFO, LiveCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT, World}
import calcite.abi
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "crystals", name: "Crystals", version: "0.1.0", api: "1.22")
pub struct Crystals {
    crystal: Crystal
}

pub struct Crystal {}

impl Part for Crystal {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.registry_register(REGISTRY_BLOCK, String("crystal"), try nbt(#"{shown: "minecraft:amethyst_block", hardness: 1.5f, item: "crystals:crystal", callbacks: ["use"]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("crystal"), try nbt(#"{block: "crystals:crystal", base: "minecraft:amethyst_block"}"#))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_LIVE and kind != CALL_KIND_CALLBACK { return none }
        return some(abi.live_call(token, kind, target, u32.wrap(data.len()), create))
    }
}

fn create() -> dyn abi.LiveInstance { return Grower {} }

/// Stays in memory between calls.
struct Grower {
    air: u32 = 0
    glass: u32 = 0
    grown: i32 = 0
}

impl abi.LiveInstance for Grower {
    fn call(mut self, ctx: u64, kind: u32, target: u64, input_len: u32) -> i32 {
        let c = LiveCtx { token: ctx }
        var input = List<u8>()
        if input_len > 0 {
            let n = abi.invocation_input(ctx, mut input)
            if n < 0 { return n }
        }
        match self.run(c, kind, target, input) {
            ok(handled) => if handled { return abi.invocation_output(ctx, [1]) },
            // A negative status is a fault, so a failed call is only logged.
            err(e) => if let err(_) = c.log(LOG_LEVEL_ERROR, "call {kind} {target}: {e.name()}") {},
        }
        return 0
    }
}

impl Grower {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) -> bool ! AbiError {
        if kind == CALL_KIND_LIVE {
            if u32.wrap(target) == LIVE_CALL_START {
                self.air = try c.block_state_resolve("minecraft:air")
                self.glass = try c.block_state_resolve("minecraft:glass")
            }
            return false
        }
        // The crystal lists one callback, `use`. The input starts with the callback's bit.
        let u = BlockUseCall.read(input, 4)
        let world = World { raw: u.world }
        for y in u.y + 1..u.y + 9 {
            if (try c.live_block_get(world, u.x, y, u.z)) != self.air { break }
            if try c.live_block_set(world, u.x, y, u.z, self.glass, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS) { self.grown += 1 }
        }
        try c.log(LOG_LEVEL_INFO, "{self.grown} blocks grown")
        return true
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

[Exemplet live showcase](../../../../../plugins/samples/live_showcase/live_showcase.calx) går längre: ett block med en blockentitet som tickar, sparar sitt tal, skickar det till sina grannar och visar det för komparatorer.

## Behörighet och manifest {#capability-and-manifest}

`plugins/<id>.toml`, eller `plugin.toml` i ett paket, begär `live`:

```toml
id = "crystals"
version = "0.1.0"
api_version = "1.22"
capabilities = ["live", "registries"]
```

`live` täcker varje `live_*`-funktion. De andra funktionerna behöver sina egna behörigheter som alltid: `registries` för att registrera block och föremål, `modded_clients` för block och menyer som bara en klient med din modd känner till och för payloads till den, `files` för `async_file`.

Med `require-trusted-plugins=true` måste operatören lista pluginen i `trusted-plugins` eller bevilja `live` ([behörigheter](capabilities-and-budgets.md#capabilities)). Utan behörigheten laddas pluginen ändå, men servern anropar aldrig en liveinstans. För att tala om det för operatören, fråga `has_capability(CAP_LIVE)` i `part_load`. `has_feature(FEATURE_LIVE)` säger om servern alls har liveinstanser, vilka kom med ABI 1.22.

`calx.toml` låter paketet använda modulen `calcite.abi`, som har `LiveInstance` och `live_call`:

```toml
[package]
name = "crystals"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]
```

## Anropen den får {#the-calls-it-gets}

`abi.live_call` skickar ett anrop vidare till instansen och skapar instansen med `create` vid det första. Det finns inga attribut för liveanrop, så en dels `part_call` väljer vilka typer av anrop som går dit. Den returnerar `none` för resten, som då når pluginens andra delar.

| Typ | Kommer för | `live_*`-funktioner |
| --- | --- | --- |
| `CALL_KIND_LIVE` | Det som servern berättar för varje liveinstans, med ett `LIVE_CALL_*`-nummer som mål. | Ja |
| `CALL_KIND_CALLBACK` | [Återanropen](registries.md#callbacks) för pluginens block, föremål och entitetstyper, med typens registerpost som mål. Indata är återanropets bit som en little-endian `u32`, sedan dess layout. | Ja |
| `CALL_KIND_COMMAND` | Ett kommando som registrerats med scopet `live`. | Ja |
| `CALL_KIND_EVENT`, `CALL_KIND_TASK`, `CALL_KIND_MESSAGE`, `CALL_KIND_ASYNC` och de andra | Som i vilken plugin som helst. Instansens minne finns där, men anropet är i region- eller det globala scopet. | Nej, `wrong_scope` |

Världsgenereringsanrop och råa paketramar (`CALL_KIND_FRAME`) körs någon annanstans och kommer inte åt instansen. Skicka dem inte vidare.

Ett kommando går till liveinstansen med scopet `"live"` i sin [`command_spec`](commands-and-permissions.md): `command_spec([String("crystals")], [], -1, "", "live")`. Konsolen och spelare kan köra det. `@command` kan inte göra det här.

### Liveanrop {#live-calls}

| Anrop | När | Svar |
| --- | --- | --- |
| `LIVE_CALL_START` | Världarna är öppna, eller instansen startar igen. Alltid det första anropet. | |
| `LIVE_CALL_RELOAD` | Datapaketen har lästs igen. Läs taggar och recept på nytt. | |
| `LIVE_CALL_LEVEL_TICK` | En världs blockentiteter har tickat. | |
| `LIVE_CALL_TICK_END` | Varje värld har tickat. | |
| `LIVE_CALL_CHUNK_LOAD`, `LIVE_CALL_CHUNK_UNLOAD` | En chunk med blockentiteter från pluginen är helt laddad, eller är det inte längre. | |
| `LIVE_CALL_CHUNK_WATCH` | En spelares klient är på väg att få en sådan chunk. | |
| `LIVE_CALL_SAVE`, `LIVE_CALL_STOP` | Servern är på väg att spara allt. Efter det kommer `stop`, där servern stannar eller pluginen laddas om. | |
| `LIVE_CALL_BLOCK_ENTITY_DATA` | Servern lade NBT i en av pluginens blockentiteter. | |
| `LIVE_CALL_BLOCK_ENTITY_READ` | Servern är på väg att läsa en. | |
| `LIVE_CALL_BLOCK_FIT` | `/setblock`, `/fill` eller en struktur sätter ner ett block med återanropet `shape`. | Tillståndet det har där. |
| `LIVE_CALL_USE_BLOCK`, `LIVE_CALL_ITEM_USE_ON`, `LIVE_CALL_ITEM_USE`, `LIVE_CALL_USE_ENTITY`, `LIVE_CALL_ATTACK_BLOCK`, `LIVE_CALL_ATTACK_ENTITY` | En spelares klick, innan det blir något av det. `use_block`, `item_use`, `use_entity` och attackerna kommer för alla block, föremål och entiteter. `item_use_on` kommer för pluginens egna föremål. | Byten 1 om det är hanterat. `use_block` tar också 2, se referensen. |
| `LIVE_CALL_BLOCK_MINED`, `LIVE_CALL_ENTITY_HIT` | En spelare bröt ett block, eller träffade en levande entitet. | |
| `LIVE_CALL_PROJECTILE_HIT` | En projektil träffade ett block. Bara där ett av pluginens block har återanropet `projectile`. | |
| `LIVE_CALL_MENU_CLICK`, `LIVE_CALL_MENU_BUTTON`, `LIVE_CALL_MENU_CLOSE` | En spelare använde en av pluginens menyer. | |
| `LIVE_CALL_PLAYER_JOIN`, `LIVE_CALL_PLAYER_LEAVE` | En spelare är i världen, eller på väg att lämna. | |
| `LIVE_CALL_PAYLOAD` | En klient skickade en payload på en kanal i pluginens namnrymd. | |
| `LIVE_CALL_ENTITY_LOAD`, `LIVE_CALL_ENTITY_UNLOAD`, `LIVE_CALL_ENTITY_SAVE`, `LIVE_CALL_ENTITY_SEEN`, `LIVE_CALL_ENTITY_DISMOUNT` | En entitet av en av pluginens typer kom, försvann, är på väg att sparas, kom i en spelares synfält eller förlorade en ryttare. | För de tre sista, se [entiteter](#entities). |
| `LIVE_CALL_ENTITY_TICK`, `LIVE_CALL_ITEM_COME` | Det som `live_entity_watch` bad om. | |
| `LIVE_CALL_LIVING_DROPS` | En mobb dog. | Byten 1, sedan stackarna som den släpper i stället för sina egna. |
| `LIVE_CALL_CONTAINER_READ`, `LIVE_CALL_CONTAINER_MAY`, `LIVE_CALL_CONTAINER_FITS`, `LIVE_CALL_CONTAINER_SET` | En tratt, utmatare eller tillverkare når ett av pluginens block. | Se [behållare](#containers-and-stacks). |
| `LIVE_CALL_MAP_MARK_CHECK` | En karta ritades om där ett av pluginens märken är. | Se [märken på kartor](#marks-on-maps). |
| `LIVE_CALL_CRAFT` | Ett tillverkningsrutnät prövas mot en recepttyp från pluginen. | Se [datapaket](registries.md#in-a-data-pack). |

Varje anrops indata finns i [referensen](api/types.md#livecall). Indata med en post i SDK:n, som `BlockUseCall` eller `LiveMenuCall`, läses med dess `read(input, at)`. Läs de andra med `u32_le` och `u64_le` från `std.bytes`. Där en plugin inte svarar något fortsätter servern som om den inte fanns, så anropa `invocation_output` bara där det finns ett svar. Där svaret börjar med om pluginen hanterade anropet är det en byte.

En chunks indata har 16 byte för världen och chunken, sedan 16 för varje blockentitet:

```calx
fn places(input: List<u8>) -> List<(i32, i32, i32)> {
    var all = List<(i32, i32, i32)>()
    var at = 16usize
    while at + 16 <= input.len() {
        all.push((i32.wrap(u32_le(input, at)), i32.wrap(u32_le(input, at + 4)), i32.wrap(u32_le(input, at + 8))))
        at += 16
    }
    return all
}
```

## En instans liv {#the-life-of-an-instance}

1. **Laddning.** `part_load` körs i den vanliga heapen, innan någon värld är öppen. Registrera block, föremål, kommandon och kanaler här. Inget som den håller i minnet når instansen.
2. **Start.** När världarna är öppna skapas instansen och får `start`. Sedan kommer `chunk_load` för varje laddad chunk med blockentiteter från pluginen, `entity_load` för varje entitet av dess typer och `player_join` för varje spelare.
3. **Drift.** Tickar, återanrop och resten.
4. **Stopp.** Pluginets öppna menyer stängs, med `menu_close` för var och en, så det som markören håller där kan gå tillbaka till sin spelare. Efter det kommer `save` och sedan `stop`, före den sista sparningen. Minnet frigörs med servern.

En förvärmd `/restart` lämnar över världen till en ny process. Den gamla instansen får `save` före det, inte `stop`, och den nya processen startar en egen. Om omstarten misslyckas fortsätter den gamla instansen med allt den har i minnet. Spelarna stannar i spelet, och de som har pluginens mod behåller sina kanaler och id:n. Alla konfigureras om, med en kort laddningsskärm, om det som pluginer registrerar har ändrats, eller det som `pack_registry_send` skickade.

`/plugin reload` byter ut instansen. Den gamla får `menu_close` för sina öppna menyer, `entity_save` för sina entiteter, `save` och `stop`, som när servern stannar. Sedan körs `on_unload` i den vanliga heapen, utan instansen. Den nya får anropet med typen `CALL_KIND_RELOAD` i det globala scopet om delen skickar det vidare, sedan `start`, och `chunk_load`, `entity_load` och `player_join` för allt som finns, som efter en omstart.  Om den nya versionen nekas efter att den gamla har stoppats finns den gamlas minne kvar, och den får `start` och resten igen. Rensa därför allt vid `start`. En plugin som registrerar block kan bara laddas om där [reglerna för omladdning](reloading.md#when-its-refused) tillåter det.

### Tickar {#ticks}

`level_tick` kommer för varje värld i tur och ordning, direkt efter att dess blockentiteter har tickat. Det kommer inte medan tickarna är frysta med `/tick freeze`, eller i en värld som har varit utan spelare och utan något som tvingar chunkar i 300 tickar. `tick_end` kommer en gång varje tick, fryst eller inte. Maskiner hör hemma i `level_tick`. Att skicka det som har ändrats och hämta resultat av filläsningar hör hemma i `tick_end`.

Inte varje laddad chunk tickar. `live_chunk_state` ger bitar: 1 helt laddad, 2 dess block tickar, 4 dess entiteter tickar. Fråga efter 2 innan en blockentitet gör sitt arbete, som vanilla gör.

`live_chunk_pause` får en chunk att stå stilla, till exempel en arena som väntar eller ett område där ingen är. Spelare ser den fortfarande, kan gå i den och ändra den och kan kliva av det som står stilla under dem. Dess entiteter, blockentiteter, schemalagda tickar och slumpmässiga tickar stannar. Inga mobbar dyker upp där, varken naturligt eller som patruller, phantoms, katter, belägringar eller vandrande handlare. Mobbarna som finns där despawnar inte, men räknas fortfarande mot mobbtaken. Det gäller från världens nästa tick, och så länge det varar innehåller `live_chunk_state` bit 8, oavsett vilken plugin som pausade den. Den biten kan vara satt för en chunk som inte är laddad, så kontrollera bit 1 för att veta om den är det, inte om svaret är 0. Om inget i en chunk ska få ticka pausar du den innan den laddas.

Inget i en pausad chunk förutom spelare knuffas, varken av det som stöter i det eller av explosioner. En mobb behåller sin skadenedkylning, så efter en träff gör de följande av samma styrka ingenting förrän chunken fortsätter. Ett föremål som släpps där går inte att plocka upp förrän dess. Klienterna fortsätter att flytta fallande föremål och pilar på egen hand, så spelare kan se dem flyga vidare. En plugin kan ha upp till 65 536 chunkar i varje värld pausade, laddade eller inte. För en till ger `live_chunk_pause` `budget_exceeded`.

När en chunk fortsätter har dess schemalagda tickar och trattar lika lång tid kvar som förut, så redstone behåller sin ordning och sina mellanrum. Det som sparas som en speltid går vidare under tiden, till exempel nedkylningen för trial spawners och valv. Andra pluginers skydd hindrar inte en paus. Pauserna finns kvar när ett anrop misslyckas och instansen startar om, och genom en omladdning, så låt det som den nya versionen kanske inte vill ha pausat fortsätta vid `stop`. De sparas inte, så sätt dem igen vid `start`.

### Chunkar {#chunks}

`chunk_load` och `chunk_unload` kommer bara för chunkar som har blockentiteter från pluginen. Läs var och en med `live_block_entity_read` vid `chunk_load`. Sätt det som inte sparas igen: signalerna från `live_signal_set` och lådorna från `live_block_boxes`. Skriv det som har ändrats och glöm blockentiteterna vid `chunk_unload`. Under anropet kan blockentiteterna fortfarande läsas och skrivas, men chunkens block ger redan `not_found`.

En struktur eller maskin som är längre än en chunk kan vara delvis laddad. `live_block_get` och `live_blocks_read` ger `not_found` för en chunk som inte är helt laddad. Det är inte luft: fråga igen när chunken laddas.

### Sparning {#saving}

Minnet sparas inte. Det här sparas:

| Vad | Var |
| --- | --- |
| Ett blocks tillstånd | I dess blockentitet, med `live_block_entity_write` |
| En entitets tillstånd | På entiteten, med `live_entity_keep` |
| Ett märke på en karta | På kartan, med `live_map_mark` |
| Pluginens eget | I en post med `data_write`, eller en fil med `async_file` |

Att skriva en blockentitet varje tick är långsamt. Markera den som ändrad och skriv den när den efterfrågas: vid `save`, `stop`, `chunk_unload`, `chunk_watch` och `block_entity_read`. Det sista är det som gör att `/data get block` och `/clone` ser tillståndet som det är nu.

En `data_write` räknas bara om anropet som den är i inte misslyckas. Servern avbryter filoperationer som fortfarande pågår när den stannar, så lämna inte en fil till att skrivas vid `stop`.

### Krascher {#faults}

Ett anrop som får panik eller gör slut på sin budget stoppas, och instansens minne frigörs. Det som det hade ändrat i världen med `live_*`-funktioner är kvar. Det som det hade bett det vanliga API:et om kastas. Dess öppna menyer stängs. Nästa anrop skapar en ny instans och startar den som ovan, oftast inom samma tick, eller i nästa tick efter ett anrop som gjorde slut på sin budget. Händelser och uppgifter körs också i instansen, så en av dem som misslyckas avslutar den på samma sätt, och det den höll är borta utan en `save`.

Ett anrop som returnerar en negativ status är också en krasch, men minnet frigörs inte: samma instans får `start`, `chunk_load` och resten igen. Rensa därför allt vid `start`, annars finns varje blockentitet där två gånger. Bäst är att aldrig returnera en negativ status. Logga felet och returnera 0, som exemplet gör.

Efter 5 krascher på 60 sekunder [stängs](capabilities-and-budgets.md#faults) pluginen av tills servern startas om. Dess instans får då varken `save` eller `stop`, eftersom dess anrop inte längre körs: det som den inte hade skrivit i blockentiteter, entiteter eller poster går förlorat. Dess block är kvar och gör ingenting. Dess entiteter är också kvar, men de av en typ som `live_entity_spawn_data` har använts för skickas inte längre till klienter som har dess mod, om de inte redan har dem eller innehållet gavs utan `when_seen` sedan entiteten laddades.

## Vad en ändring sätter igång {#what-a-change-sets-off}

Servern ställer återanropen för pluginens block i kö och anropar dem i ordning när steget som orsakade dem slutar: en spelares paket, ett kommando, en schemalagd tick. I en funktion är varje kommando ett steg. Ett liveanrop kan inte göras inuti ett annat, så det som pluginens egna ändringar sätter igång väntar också. Det finns två sätt att få det:

- Ta det med `live_event` under anropet, direkt efter ändringen. Den ger det första som väntar: 8 byte mål, sedan indata som återanropet skulle ha den, och ingenting när inget är kvar. Världarna kommer i sin ordning, och inom en kommer det äldsta först. Med 0 som mål är det en ryttare som lämnade en av pluginens entiteter, `LIVE_CALL_ENTITY_DISMOUNT`, sedan dess indata.
- Lämna det. Det som inte togs kommer som egna anrop när anropet är slut. En `fall_on` för ett fall som skadar kommer alltid så, eftersom servern väntar på svaret.

`drops` kommer före blockets `remove`, så instansen har fortfarande det som den höll om blockentiteten, även om serverns egen är borta. När det tas med `live_event` besvaras det inte: släpp stackarna själv, med `live_item_spawn`. Som ett eget anrop besvaras det med dem.

Att ta dem behåller vanillas ordning: efter `setBlock` i vanilla har grannarna redan fått veta det.

```calx
/// Sets a block, then deals with what that set off among the plugin's blocks.
fn set_block(c: LiveCtx, world: World, x: i32, y: i32, z: i32, state: u32) ! AbiError {
    _ = try c.live_block_set(world, x, y, z, state, BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS)
    var due = List<(u64, List<u8>)>()
    loop {
        let one = try c.live_event()
        if one.is_empty() { break }
        due.push((u64_le(one, 0), one[8..].copy()))
    }
    // Take them all before acting on any, since acting sets off more.
    for (target, input) in due { try happened(c, target, input) }
}
```

I båda fallen kan blocket vara ett annat då, eller borta, så titta innan du gör något med det. En entitet som ett återanrop anger kan ha försvunnit i samma tick och kan då inte läsas.

En kedja av återanrop som sätter igång varandra stannar efter 512 i en värld, med en varning i loggen.

Bara de återanrop som blockets definition listar i `callbacks` kommer. Ett block utan `neighbor` där får aldrig veta något om sina grannar.

De här kommer också efter anropet som orsakade dem: `entity_load` och `entity_unload` för entiteter som det lade till eller tog bort, `menu_close` för en meny som något annat stängde, och `living_drops` för en mobb som det dödade. `live_menu_close` och det som `live_block_entity_write` skriver berättas inte för pluginen.

## Block {#blocks}

Positioner är tre `i32` efter världens handtag. Världar följer med de flesta anrop. `live_worlds` listar dem, och `world_by_name("minecraft:overworld")` hittar en.

| Funktion | Gör |
| --- | --- |
| `live_block_get`, `live_blocks_read` | Läser ett tillstånd, eller en låda på upp till 4 096. |
| `live_block_set` | Sätter ett tillstånd som vanillas `setBlock`, med `BLOCK_UPDATE_*`-flaggor. Ger false där inget ändrades. |
| `live_block_break` | Bryter ett block med dess partiklar, ljud och, om du ber om det, det som det släpper. |
| `live_block_update` | Berättar för grannar, komparatorer eller klienter att ett block har ändrats, enligt en `LIVE_UPDATE_*`. |
| `live_block_shape`, `live_survives` | Vad ett tillstånd skulle bli bredvid ett annat, och om det kunde stå på en plats. |
| `live_block_boxes` | Ger ett block egna kollisions- och konturlådor, där dess definition har `own_shape`. Där dess tillstånds `collision` är tom är de bara dess kontur, och saker går fortfarande igenom det. |
| `live_signal`, `live_signal_set` | Läser en redstonesignal, och sätter dem som ett av pluginens block ger. |
| `live_tick_schedule`, `live_fluid_tick` | Schemalägger en tick för blocket eller vätskan på en plats, ett blocks högst 72 000 tickar framåt. |
| `live_block_entity_read`, `live_block_entity_write`, `live_block_entity_client` | En blockentitets sparade data, och det som klienter får av den. |
| `live_sign_editor`, `live_sign_editor_set` | Läs, ange eller ta bort en reservation för att redigera en inläst skylt. Reservationen öppnar inget fönster och finns bara i minnet. Servern kontrollerar fortfarande texten som skickas in. Redigeringen öppnas när spelaren klickar på skylten eller när pluginen skickar paketet med `raw_packets`. |
| `live_chunk_state`, `live_chunk_watchers` | Hur långt en chunk är laddad, och vem som ser den. |
| `live_chunk_pause` | Får en chunk att stå stilla, eller fortsätta. |
| `live_drops`, `live_tree` | Vad ett block skulle släppa, och vad en planta skulle växa till. |
| `live_block_projectile` | Får ett vanilla-block att reagera på en projektil. |
| `live_block_placed` | Gör det som ett block gör när det har placerats, som en sängs andra halva. Anropa den efter `live_block_set`. |

`live_block_set` med tillståndet som redan finns där gör ingenting. Ett annat tillstånd av samma block behåller blockentiteten och anropar inte `remove`, men `place` kommer, som vanillas `onPlace` gör. Kontrollera därför i `place` om du redan känner till blocket, eller skicka med `BLOCK_UPDATE_SKIP_ON_PLACE`.

När `remove` kommer med `BLOCK_PLACE_FLAG_SKIP_SIDE_EFFECTS` i anropets `moved` ska du inte släppa något av det som blockentiteten höll. `/setblock`, `/fill`, `/clone` och kolvar tar bort block på det sättet, utom med `destroy`, och det gör också `live_block_set` med `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`.

Signalerna från `live_signal_set` ersätter dem från blockets tillstånd. `weak` och `strong` har 4 bitar för varje sida, med sida 0 (ner) i de lägsta, och `analog` är det som en komparator läser, 0 till 15 eller -1 för ingenting. För att komparatorn alls ska titta på blocket behöver dess definition `analog: 1b`. Funktionen berättar det inte för någon: anropa `live_block_update` med `LIVE_UPDATE_NEIGHBORS` eller `LIVE_UPDATE_COMPARATORS` efteråt.

### Blockentiteter {#block-entities}

Ett block anger sin blockentitetstyp i `block_entity`, och typen anger blocket i `blocks`. Servern skapar och tar bort blockentiteten med blocket, så det finns inget att skapa. Instansen håller sin egen struct för var och en, efter värld och position.

`live_block_entity_write` tar den sparade datan och det som klienter får, var och en ett namnlöst binärt NBT-compound. Tomma byte lämnar den delen som den var. Varje skrivning ersätter hela compoundet, så skriv allt. Med `send` får alla som ser chunken klientdelen nu.

```calx
/// Saves a machine, and shows it to those who see it.
fn write_machine(c: LiveCtx, world: World, x: i32, y: i32, z: i32, heat: i32, lit: bool) ! AbiError {
    try c.live_block_entity_write(world, x, y, z, try nbt("\{heat: {heat}\}"), try nbt("\{lit: {lit}\}"), true)
}
```

Kommandon, strukturer och föremål lägger NBT i en blockentitet utan att fråga. `block_entity_data` säger det, med datan efter 24 byte värld, position och tillstånd. Det kommer efter `place`, men `/setblock` och `/fill` med `strict` utelämnar `place`, så ta emot en blockentitet som du inte känner till där också. Sedan API 1.173 gäller det också en annan plugins `live_block_entity_write`, och dess `live_block_entity_read` frågar först med `block_entity_read`. Så tar en plugin som flyttar block med sig det du har i minnet.

### Monstergeneratorer {#spawners}

Från API 1.158 kan du läsa en inläst generator med `LiveSpawner.read` (`live_spawner`). Använd `read_cart` (`live_cart_spawner`) för en inläst gruvvagn med generator. `player_in_range` kontrollerar om någon spelare uppfyller villkoren. `spawner_blocks_work` visar spelregeln separat. Exemplet förlänger en kort nedräkning till 200 tick och låter en väntande återställning ligga kvar.

```calx
import calcite.{AbiError, BlockPos, LiveCtx, World}
import calcite.spawners.{LiveSpawner}

pub fn slow_spawner(ctx: LiveCtx, world: World, pos: BlockPos) -> bool ! AbiError {
    var spawner = try LiveSpawner.read(ctx, world, pos)
    if spawner.settings.delay >= 0 and spawner.settings.delay < 200 {
        spawner.settings.delay = 200
    }
    return try spawner.edit(ctx, world, pos)
}
```

Använd `edit` (`live_spawner_edit`) eller `edit_cart` (`live_cart_spawner_edit`) på samma mål. Båda skickar bara de tal som ändrats och returnerar false om inget ändras. Om du har ändrat `next_spawn` eller `potentials` misslyckas `edit` med `bad_argument`.

`LiveSpawner.reset` (`live_spawner_reset`) och `reset_cart` (`live_cart_spawner_reset`) ställer in väntetiden direkt. Om någon vikt är positiv lottas nästa varelse fram vid återställningen. Återställningen skickar händelse 1 utan att försöka skapa varelsen. Om ett skydd hindrar ändringen eller återställningen returneras `conflict`. En vagn som en annan region tickar ger också `conflict`, även när du bara läser den. Ett mål som inte är inläst eller inte är en generator ger `not_found`.

`LiveTrialSpawner.read` (`live_trial_spawner`) ger bara läsåtkomst till prövningsgeneratorn. Både `normal` och `ominous` anger gällande regler i `rules`, källan i `source` och en eventuell sparad nyckel i `key`. `TrialSource.Missing` betyder att en omladdning tog bort posten medan blocket var inläst, så reservreglerna gäller. Ett namn som inte fanns när blocket lästes in visas som `Default`. Senare versioner kan lägga till källor, som visas som `Other`. `can_spawn` kontrollerar bara svårighetsgrad och spelregler. Alla tre läsningarna ger `budget_exceeded` för mer än 1 MiB data.

## Entiteter {#entities}

| Funktion | Gör |
| --- | --- |
| `live_entities`, `live_entity` | Entiteterna i en låda, efter `LIVE_ENTITIES_*`-slag, eller en, som en `LiveEntity`. |
| `live_entity_by_uuid`, `live_entity_numbered` | Hittar en efter UUID, eller efter nätverks-id:t som en klients paket anger. |
| `live_player_hook`, `live_hook_pull` | Hitta spelarens krok och dra i linan utan att veva in. En tom krok ger false. |
| `live_hook_retrieve` | Veva in kastet med spöet i hand 0 eller 1. Anropet hanterar fångsten och ger kostnaden i hållbarhet. Lägg till eventuellt slitage själv. Det kastar aldrig ut igen. Det spelar inget ljud. |
| `live_hook_state`, `live_hook_timer_set`, `live_hook_restart`, `live_hook_edit` | Läs ett kast, ändra hur lång tid det är kvar tills en fisk kommer, nappar eller släpper taget, låt det vänta på en fisk på nytt eller välj vad senare väntetider dras ur. Se [kast med fiskespö](entities.md#fishing-casts). |
| `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit` | Läs en projektil, ändra pilen direkt eller kontrollera ett möjligt mål. |
| `live_entity_spawn`, `live_item_spawn`, `live_entity_remove` | Lägger till en, släpper en stack, tar bort en. |
| `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_level` | Sätter den någonstans, flyttar den så långt som block låter den, sätter dess hastighet, tar den till en annan värld. |
| `live_entity_set` | Sätter ett tal för den, efter en `LIVE_FIELD_*`: hälsa i halva hjärtan, eld i tickar, fallsträcka i block och så vidare. |
| `live_entity_get` | Läser `LIVE_FIELD_FISHING_MAX_DISTANCE` för en fiskekrok, ett av rörelsefälten nedan eller [vad en mobb håller på med](entities.md#mob-states). Se `live_entity` och `live_entity_read` för andra värden. |
| `live_mob_link`, `live_mob_link_set` | Entiteten som en mobb håller sig till eller är ute efter: det en groda siktar på med tungan, laman före eller efter i karavanen, fisken som ett stim följer, en mobbs mål, vem vart och ett av en withers huvuden är ute efter. |
| `live_mob_spot`, `live_mob_spot_set` | Blocket som en mobb har i minnet: en allays jukebox, dit en fladdermus flyger, en delfins skatt. Du hittar typer för dem under [Mobbars tillstånd](entities.md#mob-states). |
| `live_entity_read`, `live_entity_write` | Dess sparade data, läst och sammanfogad som `/data` gör. Långsammare än de andra. |
| `live_entity_kept`, `live_entity_keep` | Pluginens egen data på en entitet, vilken som helst, sparad med den. |
| `live_entity_hurt`, `live_entity_attacked`, `live_entity_effect`, `live_entity_event`, `live_entity_swing` | Skadar den, gör det som följer på en attack, ger eller tar bort en effekt, skickar dess händelse till klienter, svingar dess arm. |
| `live_entity_sounds` | `EntitySounds.read(ctx, who)` i `calcite.sounds` läser ljudinställningarna även om entiteten är tyst. Ange skadetypen som sista argument för att slå upp skadeljudet. `fall(5)` väljer ljudet för ett hårt fall. |
| `live_entity_hurt_animation` | Visar träffen direkt utan att orsaka skada. Tar samma argument som `entity_hurt_animation`. |
| `live_entity_ride`, `live_entity_riders`, `live_entity_seat`, `live_entity_held` | Att rida, vem som rider, var en ryttare sitter. |
| `live_raider`, `live_raider_join`, `live_raider_leave` | Kontrollera `raid_status` innan du använder rädens id. Lämna den nuvarande räden innan du går med i en annan. Ange false till `live_raider_leave` för att en räd i närheten inte ska ta tillbaka angriparen. En skyddsregel vid angriparen eller rädens mitt kan hindra ändringen. |
| `live_raids`, `live_raid_heroes`, `live_raid_set` | Räderna i en värld, vilka som har stridit i en av dem och dess omennivå eller antal vågor. `Raids` i `calcite.raids` hittar en räd efter id eller plats. En skyddsregel vid rädens mitt kan neka en ändring. |
| `live_entity_stack`, `live_entity_stack_set` | Det som den håller, bär eller är, efter en `LIVE_SLOT_*`. `LIVE_SLOT_ITEM` läser eller ersätter hela stapeln med komponenter. En ram eller ett litet eller stort eldklot tar ett föremål. Vid tömning får eldklotet tillbaka en eldladdning. För pilar och treuddar återställs standardstapeln för upplockning. Föremålsvisningen behåller sina andra inställningar. Den här platsen öppnar aldrig ett fordons förråd. Före 1.93 nådde den bara släppta föremål och plugintyper. Andra ger `bad_argument`, även andra kastade föremål. En treudd i luften behåller den lojalitet och glans som den kastades med. |
| `live_entity_slot`, `live_entity_client`, `live_entity_spawn_data`, `live_entity_extra` | Det som klienter får veta om den: synkade värden, data när de börjar se den, ett eget spawnpaket från modden, synkade värden på entiteter som inte är pluginens. |
| `live_entity_box`, `live_entity_through`, `live_entity_block_effects` | Dess låda, ett block som den går igenom, och vad blocken som den är i gör med den. |
| `live_entity_watch` | Ber om `entity_load`, `entity_unload` och `entity_tick` för vanillas entiteter av en typ, eller om `item_come`. |
| `live_watchers` | Spelarna som ser den. |
| `live_collide`, `live_clip`, `live_clip_hits` | Hur långt en låda kan flytta sig, och vad en linje möter. |

`live_clip` ger fortfarande en enda `LiveHit`. `live_clip_hits` ger en `LiveRayHit` per träff med `fluid` satt till 0 för ett block eller 1 för en vätska. Samma cell kan ge båda träffarna, den närmaste först. Vid exakt samma avstånd kommer blocket först. När vätskor är avstängda är blockträffarna oförändrade. Ändpunkterna ligger kvar och otillgängliga celler hoppas över.

`Ray.directed` tar en startpunkt, en riktning skild från noll och en ändlig räckvidd i block. `Ray.first_block` skickar varje träff på ett block eller en vätska till filtret som en `LiveRayHit` och returnerar den första godkända träffen som `LiveRayHit?`. Exemplet `first_water` bortser från block, även väggar.

`Ray.first` testar även boxarna som `live_entities` ger för masken. Båda listorna läses innan filtren körs. Om linjen börjar i en entitetsbox får du startpunkten utan sida. En linje med längden noll saknar mål. Ange `padding` från 0 till 4096 för att enbart utöka entitetsboxarna.

Resultatet kan vara `RayTarget.Block(LiveRayHit)`, `RayTarget.Fluid(LiveRayHit)` eller `RayTarget.Entity`. En entitet vinner bara om den är mer än `1e-7` block närmare än den godkända träffen på ett block eller en vätska. Utgå från spelarens ögon och uteslut spelaren själv som i `aim`.

`inside` är 1 när formen innehåller punkten en tusendel längs den ursprungliga linjen. Resultatet behåller den punkten. Bara när avstånden jämförs räknar `Ray.first` avståndet till träffen som noll om startpunkten ligger i den träffade cellen. Cellen omfattar de nedre gränserna men utesluter de övre.

```calx
import calcite.{AbiError, LIVE_CLIP_FLUID_WATER, LIVE_ENTITIES_LIVING, LIVE_ENTITIES_PLAYERS, LiveCtx, LiveRayHit, Player, Vec3, World}
import calcite.rays.{Ray, RayTarget}

pub fn first_water(ctx: LiveCtx, world: World, eye: Vec3, look: Vec3) -> LiveRayHit? ! AbiError {
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    return try ray.first_block(ctx, world, |hit| hit.fluid == 1)
}

pub fn aim(ctx: LiveCtx, player: Player, look: Vec3) -> RayTarget? ! AbiError {
    let me = try ctx.live_player(player)
    let eye = Vec3 { x: me.x, y: me.eye_y, z: me.z }
    var ray = try Ray.directed(eye, look, 24.0)
    ray.fluids = LIVE_CLIP_FLUID_WATER
    let kinds = LIVE_ENTITIES_LIVING | LIVE_ENTITIES_PLAYERS
    return try ray.first(ctx, World { raw: me.world }, kinds, |_| true, |other| other.entity != me.entity)
}
```

`source` anger vilket volymreglage i `SoundSource` som gäller. En zombie har ett eget stegljud i `step`. Om `step` saknas, kontrollera `step_from_block`. För en spelare är värdet `true` och blocket under fötterna avgör ljudet. För ett bi är värdet `false` och det finns inget vanligt stegljud. Bara mobbar har `volume` och `ambient_interval`. Intervallet mäts i tick. En skyltdocka har inget av fälten.

`ambient` följer entitetens aktuella tillstånd. En drunknad zombie i vatten ger `minecraft:entity.drowned.ambient_water`. Om spelet annars skulle välja slumpmässigt ger uppslaget det vanliga ljudet. Det ändrar inget tillstånd och förbrukar inga slumptal. En skeletthäst ger `minecraft:entity.skeleton_horse.swim` för `swim`. En giltig del av draken har de vanliga sim- och plaskljuden utan drakens egna läten.

Från API 1.130 ger `ctx.live_entity_get(e, LIVE_FIELD_AIR_DRAG)` den andel av den lodräta hastigheten som behålls i luften. `LIVE_FIELD_DEFAULT_GRAVITY` anges i block per tick i kvadrat och inkluderar aktuella attributmodifierare. En gruvvagn har 0,04, eller 0,005 i vatten, och bläckfiskar har alltid 0,08. `LIVE_FIELD_GRAVITY` är samma tal, eller 0 så länge tyngdkraften är avstängd. Dessa skrivskyddade värden gäller före effekter som långsamt fall och räcker inte för att förutsäga nästa hastighet.

De tre fälten gäller för mobbar, rustningsställ, tappade föremål, erfarenhetsklot, antänd TNT, fallande block, båtar, gruvvagnar, pilar, treuddar och vanliga kastade projektiler, inklusive lamaspott. Andra entiteter, till exempel spelare, eldklot, raketer, fiskekrokar och egna typer, ger `unsupported`. Kontrollera om du får `stale_handle` efter borttagning.

`live_entity_swing_animation(entity, hand, kind, duration, to_self)` tar samma argument som `entity_swing` och verkar genast. Första halvan av en sving hindrar nästa sving. Föremålet i spelarens hand kan också hindra den. `live_entity_swing` använder fortfarande ett slag på sex tick.

En entitetstyp från pluginen [registreras](registries.md#what-can-be-registered) vid laddningen. Dess tillstånd hålls som en blockentitets: en struct i minnet, och `live_entity_keep` för det som ska vara. Vid `entity_unload` är det för sent att behålla något. Behåll det antingen när det ändras, eller svara på `entity_save` med den NBT som ska behållas, vilket kommer precis innan entiteten sparas eller läses.

```calx
/// Puts a cart of the plugin's at a place, with what it carries kept on it.
fn add_cart(c: LiveCtx, kind: RegistryEntry, world: World, x: f64, y: f64, z: f64, load: i32) -> Entity ! AbiError {
    let cart = try c.live_entity_spawn(world, kind, Location { world: world.raw, x: x, y: y, z: z, yaw: 0.0f32, pitch: 0.0f32 }, [])
    try c.live_entity_keep(cart, try nbt("\{load: {load}\}"))
    return cart
}
```

Handtag är giltiga så länge entiteten är i sin värld. En som går till en annan värld är en annan entitet med ett annat handtag där, som `live_entity_level` ger. Spelare behåller sitt. När en entitet är borta ger `live_entity` svaret `not_found` och `live_entity_get` ger `stale_handle`. Det är inget fel, bara något att kontrollera varje gång.

`entity_dismount` låter pluginen sätta ner en ryttare: svara med en `Vec3`, eller ingenting för serverns plats. `entity_seen` kommer bara för entiteter vars `live_entity_spawn_data` bad om det med `when_seen`, och besvaras med payloaden för den spelaren. Klienter skickas en entitet av pluginens typer först efter dess `entity_load`, så det som sätts där når dem i tid, även för en som `/summon` lade till.

### Projektiler {#projectiles}

Använd `calcite.projectiles` i en native-instans med behörigheten `live`. `ProjectileState.read` ger familjen, ägarens UUID om det finns och flaggorna för flykten. En familj som en senare server lägger till kommer som `Other` med sitt nummer. Alla bitar i ägarens UUID kan vara noll. Fält som inte är tillämpliga ger `none`. Räknare med tecken behåller de lagrade värdena. För pilar och treuddar räknar `grounded_ticks` tiden tills de försvinner. Räknaren kan nollställas.

Exemplet ökar glödtiden för en spektralpil till 120 tick om den kan träffa målet nu. Ändringen följer pilen även om den träffar ett annat mål.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.projectiles.{ArrowEdit, ProjectileState}

pub fn prepare_spectral_arrow(ctx: LiveCtx, projectile: Entity, target: Entity) -> bool ! AbiError {
    let state = try ProjectileState.read(ctx, projectile)
    let ticks = state.glow_ticks else return false
    if ticks >= 120 { return false }
    let allowed = try ProjectileState.can_hit(ctx, projectile, target)
    if not allowed { return false }
    let edit = ArrowEdit { glow_ticks: some(120) }
    return try edit.apply(ctx, projectile)
}
```

`ProjectileState.can_hit` kontrollerar ägare, fordon, lag, tidigare kontakter och drakdelar. Anropet orsakar ingen träff, utlöser ingen händelse och ger ingen behörighet. Räckvidd, skydd och skada bedöms separat. `projectile_hit_entity` köar fortfarande en begäran om en träff.

Använd `ArrowEdit` på vanliga pilar och spektralpilar. Ange minst ett fält. `pickup` tar 0 (aldrig), 1 (tillåten) eller 2 (bara i kreativt läge). `critical` är ett booleskt värde, `pierce` går från 0 till 127 och `base_damage` måste vara ett ändligt tal från och med 0 till och med 2147483647. Bara spektralpilar godtar `glow_ticks`, med minst 0 tick.

`apply` validerar hela ändringen och bevarar rörelse och kontakthistorik. Metoden returnerar true vid ändring och false vid likvärdiga värden. Ett senare fel i pluginen ångrar inte ändringen. Ett ogiltigt handtag ger `bad_handle`, en försvunnen entitet ger `stale_handle` och en fjärrentitet eller en entitet i en annan värld ger `out_of_region`. Fel typ eller en ogiltig ändring ger `bad_argument` och en pausad kontakt ger `conflict`.

## Spelare {#players}

| Funktion | Gör |
| --- | --- |
| `live_player` | Position, räckvidd, spelläge, vald plats, mat, nivåer och flaggor, som en `LivePlayer`. |
| `live_player_stack`, `live_player_stacks`, `live_player_stack_set`, `live_player_give` | Deras inventarie, plats 0 till 40. |
| `live_player_cooldown`, `live_player_using` | Ett föremåls nedkylning, och att hålla inne användning. |
| `live_player_stack_cooldown` | Gruppen i stapelns `use_cooldown` eller föremålets ID om gruppen saknas. |
| `live_player_grant`, `live_player_stat_add`, `live_player_stat_value` | Ger ett framstegs kriterium, lägger till i en statistik, läser en. |
| `live_player_revoke` | Tar tillbaka ett kriterium i ett framsteg, eller alla. [`calcite.advancements`](players.md#advancements) läser dem med tidpunkter. |
| `live_player_stat_edit` | Rätta en statistikräknare utan att ändra poängen. |
| `live_may_build`, `live_may_build_as`, `live_may_use` | Om skyddet runt spawn, världsgränsen och andra pluginers skydd låter dem, eller någon som inte är inloggad, ändra ett block, och om deras spelläge gör det. |
| `live_guarded` | Om andra pluginers skydd låter pluginen själv ändra det som finns på en position. |

En spelare har två handtag: sitt eget, som `live_player` tar, och det för sin entitet, `LivePlayer.entity`, som entitetsfunktionerna tar. Innan pluginen ändrar ett block åt en spelare där vanilla inte redan skulle ha frågat, anropa `live_may_build` och `live_may_use`. Servern kontrollerar ingen av dem för `live_block_set`. Det som en annan plugin skyddar mot pluginer med `world_guards_set` förblir däremot som det är: att ändra ett block, en entitet eller en behållare där ger `conflict`, eller false från `live_block_set` och `live_block_break`, och `live_act` gör ingenting. Pluginens egna entiteter och blockentiteter där kan fortfarande ändras, men inte läggas till.

En plugin som flyttar något tar det i ett anrop och ger det i ett annat, och det kan vara att bara det första nekas: En maskin vid kanten av ett skyddat område skulle kopiera en kista där med allt som den innehåller, eller ett föremål som ligger där, varje tick. Fråga därför `live_guarded` om varje position innan något tas eller ges, och behandla det som är skyddat som om det inte fanns där. Den ger 2 där pluginen inte får ändra något, 1 där bara andra positioner är skyddade, och 0 när inget i världen är det, och då räcker det att fråga en gång.

Av andra pluginers händelser utlöses `"entity_damage"` och `"entity_heal"` under ett liveanrop, och deras hanterare kan ändra eller avbryta det som anropet gör med en spelare eller en mobb. Om de avbryter en träff ger `live_entity_hurt` false, och det blir ingen knuff, ingen `entity_hit` och inga drops. Skydden kommer först: En träff som de nekar frågas ingen om. Pluginens egna hanterare för de två händelserna körs inte under dess egna liveanrop, och det gör inte heller hanterarna i en plugin vars tjänst anropet använder eller som hanterar en händelse som anropet har utlöst. En entitet av en plugins typ utlöser dem aldrig, utan får sitt återanrop `hurt` som alltid. Det som hanterarna ändrar gäller efter liveanropet, utom det som de ger spelaren som träffas. De kan inte ladda chunkar eller skapa världar då, och deras tid räknas som liveanropets. `live_explode_with_source` och `live_explode_at` utlöser `"explosion"` under ett liveanrop. Hanterarna i den anropande pluginen körs inte. Tiden för de andra hanterarna räknas in i liveanropet.

Klickanropen kommer innan servern har gjort något med klicket. Svaret 1 betyder att det är klart: inget block används, inget föremål placeras, och ingen annan plugins liveinstans tillfrågas. Svara det bara för klick som är dina.

### Spelarstatistik {#player-statistics}

`StatisticKind.Mined` räknar block. `Crafted`, `Used`, `Broken`, `PickedUp` och `Dropped` räknar föremål. `Killed` och `KilledBy` räknar entitetstyper. `from_entry` kontrollerar registret även när ett block och ett föremål har samma namn.

```calx
import calcite.{AbiError, LiveCtx, Player, RegistryEntry}
import calcite.statistics.{StatisticKind}

pub fn award_uses(ctx: LiveCtx, player: Player, item: RegistryEntry) -> i32 ! AbiError {
    let uses = try StatisticKind.Used.from_entry(ctx, item)
    try uses.award(ctx, player, 2)
    return try uses.value(ctx, player)
}
```

`named` tar ett kort ID eller ett ID med namnrymd. Inbyggda räknare väljs bara med namn, som i `StatisticKind.Custom.named("jump")`. Servern kontrollerar namnet varje gång räknaren läses eller ökas. Ett okänt namn ger `not_found`. En känd statistik börjar på noll.

`award` lägger till ett som standard. Noll eller ett negativt tal ger `bad_argument`. Servern begränsar räknaren till `2147483647` och uppdaterar motsvarande mål på poängtavlan som vanligt.

`set_count`, `increase` och `decrease` rättar räknaren och ger det nya värdet. Det valfria förväntade värdet omfattar ökningar som redan tjänats in under denna tick. En avvikelse ger `conflict`. Använd ett positivt tal för att lägga till eller dra ifrån. Ett resultat utanför 0 till 2147483647 ger `bad_argument`. Båda felen lämnar värdet oförändrat.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.statistics.{StatisticKind}

pub fn undo_jump(ctx: LiveCtx, player: Player, displayed: i32) -> i32 ! AbiError {
    let jumps = StatisticKind.Custom.named("jump")
    return try jumps.decrease(ctx, player, expected: some(displayed))
}
```

`add_objective` skapar ett mål på poängtavlan för en inbyggd statistikräknare. Ange `none` för standardrubriken. Ett befintligt mål lämnas orört och anropet ger `false`. Tilldelning och nollställning påverkar poängen. Rättelser lämnar dem orörda. Det kan följa en annan statistik. Ett nytt mål finns kvar när pluginen är borta, så ta med pluginens ID i namnet.

## Behållare och stackar {#containers-and-stacks}

En stack är dess föremåls körnings-id som en little-endian `u32`, antalet som en little-endian `i32`, sedan dess komponenter som namnlös NBT där den har några. Inga byte är en tom stack. Ett föremåls körnings-id är de låga 32 bitarna i handtaget som `id_resolve(REGISTRY_ITEM, ...)` ger.

| Funktion | Gör |
| --- | --- |
| `live_container`, `live_container_read`, `live_container_set` | En kista, ugn eller annan behållare på en position: hur många platser den har, vad som är i dem, att sätta en. |
| `live_container_side`, `live_container_may` | Platserna som en sida når, och om en stack får gå in eller ut. |
| `live_storage_read`, `live_storage_move` | En annan plugins resurslager genom en sida, så som `Storage<T>` i Fabrics Transfer API läser det: vyer av föremål, vätskor eller energi, och att lägga in eller ta ut upp till en mängd, eller bara ta reda på hur mycket som skulle flyttas. |
| `live_stack_encode`, `live_stack_decode`, `live_stack_json` | En stack som paket skriver den, läst från ett paket, eller läst från ett recepts JSON. |
| `live_item`, `live_item_info`, `live_burn_time` | Ett föremåls standardkomponenter, blocket det placerar och om det kan ligga i behållarföremål, och hur länge det brinner. |
| `live_fluid_info` | Hur en vätska är i en värld, som `calcite.fluids.FluidInfo`: dess översättningsnyckel, block, hink, flöde och fysik. |
| `live_craft` | Vad ett tillverkningsrutnät ger. |
| `live_craft_preview` | Skicka livestackarna rad för rad till `calcite.crafting.preview(ctx, world, width, height, grid)`. Du får `recipe`, `result`, rutnätet `matrix` efter en tillverkning och `overflow` för föremål som inte fick plats, vart och ett med sin `slot`. Inga föremål flyttas och inga spelarhändelser utlöses. Det är en tillverkning i en spelares rutnät eller i ett arbetsbord: en tillverkare matar ut allt som ett recept ger tillbaka och gör aldrig ett recept som är märkt `player_only`. |
| `live_station_preview` | I `calcite.stations` använder du `cooking` med en `Cooker` från `calcite.recipes`, `brewing` för en flaska och en ingrediens, `stonecutting` för alla alternativ i menyordning eller `smithing` för en smidesmall, ett grundföremål och en tillsats. Skicka staplarna som byte i Live-format. Använd `[]` om smidesmallen eller tillsatsen saknas. Vid tillagning, bryggning och smide får du `none` när inget recept matchar. Kontrollera också `result` för träffen. Om du applicerar samma rustningsdekoration två gånger matchar receptet utan att ge något föremål. |
| `live_act`, `live_dispense` | Använder en stack som en spelare skulle, utan en spelare, eller som en dispenser skulle. |

För att trattar, utmatare och tillverkare ska nå pluginens eget block har dess definition `container: 1b` och instansen svarar på tre anrop: `container_read` med byten 1 och platserna som sidan når, `container_may` med om en stack får gå in eller ut, och `container_set` tar emot platsens nya stack. Svara också på `container_fits`, med byten 1 och varje plats som en stack får gå in i och som har rum för den: det är ett anrop för alla platser i stället för ett `container_may` för var och en, och det enda som en tratt över en full behållare gör. En annan plugins live-instans når den också bara om definitionen har `container_shared: 1b`; utan nyckeln ger dess anrop `not_found` och instansen tillfrågas inte, medan trattar fungerar som förut.

Andra plugins instanser når också blocket med `live_container`-funktionerna. Deras anrop kommer som en tratts, med 6 som sida när de inte frågar genom någon. Medan instansen svarar kan den inte titta i en tredje plugins behållare: det ger `not_found`, och det gör även pluginens egna behållare. `budget_exceeded` betyder att tiden i ticken för andra plugins är slut och att ägaren inte tillfrågades, så försök igen i en senare tick. `service_failed` betyder att ägaren tillfrågades och misslyckades. En plugin med en `api_version` under 1.138 får `not_found` för båda. Ägare bör kontrollera först och skriva sist: efter `service_failed` från `live_container_set` kan stacken ändå ha lagrats. Bara i lager, inte i behållare, får något läggas in efter att tiden i ticken är slut. Att nå en annan plugins behållare finns från plugin-API 1.64; en äldre server ger `not_found` där, så en anropare som stöder äldre servrar bör först kontrollera att `ctx.abi_version()` är minst `0x10040` (1.64).

För att en annan plugins instans ska nå pluginens resurslager har blockets definition `storage: 1b`, och instansen svarar på två anrop, `storage_read` och `storage_move`, så som Fabrics Transfer API läser en `Storage<T>` och lägger in eller tar ut. Typen är en `StorageKind`: föremål, vätska eller energi. En variant är tom när det inte finns någon resurs, och alltid för energi. Annars är den resursens körtids-ID som `u32`, följt av en namnlös binär NBT-compound om den har komponenter. En vy är variantens längd som `u32`, varianten, och mängden och kapaciteten som `i64`. Alla talen är little-endian. Mängder är antal föremål, droplets av en vätska (81000 per hink) eller energienheter. `storage_read` svarar ingenting när blocket inte har ett lager av den typen på den sidan, annars byten 1 och varje vy som sidan når, med dess längd före som `u32`. `storage_move` får typen, det mesta som ska flyttas, `take`, `simulate` och varianten, och svarar med mängden som flyttades, eller skulle flyttas, som `i64`. Med `simulate` ändras ingenting. Ett block utan `storage` ger `not_found` och tillfrågas inte. Jämför komponenter som NBT och inte byte för byte, eftersom nycklarna kan komma i vilken ordning som helst. Utan komponenter finns ingen compound, och en tom compound är ogiltig.

Andra plugins instanser når lagret med `live_storage_read` och `live_storage_move`, med 6 som sida när de inte anger någon och en `StorageKind`. En verklig flytt (`simulate` falskt) på ett skyddat block ger `conflict` innan ägaren tillfrågas. Läsning och simulering gör inte det. Medan instansen svarar kan den inte titta i en tredje plugins lager: det ger `not_found`, och det gör även pluginens egna lager. `budget_exceeded` betyder att tiden i ticken för andra plugins är slut och att ägaren inte tillfrågades, så försök igen i en senare tick. `service_failed` betyder att ägaren tillfrågades och misslyckades. Ägare bör kontrollera först och skriva sist: efter `service_failed` från en verklig flytt med `live_storage_move` kan resursen ändå ha flyttats, och ingen transaktion ångrar det. Att nå en annan plugins lager går från plugin-API 1.69. En anropare som stöder äldre servrar bör först kontrollera att `abi_version()` är minst `0x10045` (1.69).

Ett plugin som använder ett annat plugins lager kan använda `calcite.transfer` i stället för bytena. `ItemStorage`, `FluidStorage` och `EnergyStorage` anger ett block och en sida, och `views`, `insert` och `extract` använder typade värden. Jämför varianter med `same`, eftersom deras komponenter kommer i valfri ordning. För att flytta något från ett lager till ett annat provar `move_to` båda ändarna först och lägger tillbaka det som den andra inte tar emot:

```calx
import calcite.{AbiError, LiveCtx}
import calcite.transfer.{FluidStorage, FluidVariant}

fn pour(ctx: LiveCtx, tank: FluidStorage, into: FluidStorage, fluid: FluidVariant, most: i64) -> i64 ! AbiError {
    let moved = try tank.move_to(ctx, into, fluid, most)
    return moved.amount
}
```

`amount` är det som kom fram. `unconfirmed` är det som ingen av ändarna svarar för: misslyckas målets plugin kan den ha lagrat resursen, så den läggs inte tillbaka, eftersom den då kunde dubbleras. Resursen går förlorad när uttaget förbrukade nästan all tid som hängvakten lämnar, för då kan ingen av ändarna tillfrågas igen. Det är troligast i `start` eller med ett lågt `crash-hang-seconds`. Den ger `conflict` när en annan plugin skyddar någon av ändarna, innan något flyttas. Enbart simulering kontrollerar inte skyddet, så fråga `guarded` om du använder `extract` och `insert` själv. `calcite.energy` gör samma sak för energi i samma form som Team Reborn Energy.

`slot(n)` begränsar ett lager till en av dess platser eller tankar, räknade från 0 så som `views` listar dem: `tank.slot(1).move_to(...)`. Utan `calcite.transfer` är det `live_storage_slot_move`. Ägaren svarar då även på `storage_slot_move`, eller med byten 0 när lagret inte har platser som går att nå. Då blir resultatet `unsupported`, och det blir det även vid simulering när ägaren inte svarar alls. Det som målet ändå inte tar emot går tillbaka till samma plats, så om inget kan läggas in där blir det kvar i `unconfirmed`.

Föremål kan också innehålla något, till exempel en tank eller ett batteri. Då har deras definition `storage: 1b`, och instansen svarar på `item_storage_read` och `item_storage_move`. En annan plugin använder `HeldItems`, `HeldFluids` eller `HeldEnergy` från `calcite.transfer` med en stack med ett föremål: `fill_from(ctx, tank, ...)` fyller det från ett blocks lager, och `empty_into(ctx, tank, ...)` tömmer det dit. När de är klara har blocket redan ändrats, men föremålet bara i `stack`. Använd dem därför bara med ett föremål som pluginen får ändra, och lägg tillbaka `stack` på sin plats direkt efteråt. Annars finns det som flyttades två gånger, eller så går det förlorat. `stack` kan då vara ett annat föremål eller tom, så ha en plats för det som kommer tillbaka. Föremålen i en större stack hanteras ett i taget. Det finns från plugin-API 1.172.

## Menyer {#menus}

`live_menu_open(player, menu, title)` öppnar en meny och ger dess fönsternummer. `menu` är vilken menytyp som helst: vanillas, som `generic_9x1` från `REGISTRY_MENU`, fungerar för varje klient. En egen typ från pluginen kräver en klient med modden, och är `unsupported` för andra. Med en tom titel skickar servern ingenting, för en plugin som öppnar skärmen med en egen payload.

Servern visar det som den får veta och håller själv inga platser:

| Funktion | Gör |
| --- | --- |
| `live_menu_slots` | Säger vad som är i varje plats, spelarens egna 36 inräknade, och på markören. Klienten får det som skiljer. |
| `live_menu_slot` | Skickar en plats. |
| `live_menu_number` | Skickar ett av menyns tal, som en förloppsindikators. |
| `live_menu_close` | Stänger den, utan `menu_close`. |

Varje klick kommer som `menu_click` med en `LiveMenuCall`: platsen, knappen och slaget av klick, en `LIVE_MENU_INPUT_*`. Pluginen flyttar stackarna, lägger spelarens i deras inventarie med `live_player_stack_set`, och skickar `live_menu_slots` igen. Servern har kontrollerat att menyn är den som de har öppen och att de lever och inte är åskådare. Kontrollera resten: att platsen finns, att knappen passar, att de fortfarande är nära och att blocket fortfarande finns där. Skicka `live_menu_slots` efter ett klick som du nekar också, eftersom klienten har flyttat stacken på sin sida.

## Klienter med modden {#clients-with-the-mod}

En klient säger vilka kanaler den känner till. Det som den skickar på en kanal i pluginens namnrymd, som `crystals:grow` för pluginen `crystals`, kommer som `LIVE_CALL_PAYLOAD` utan att kanalen registreras: spelarens handtag, kanalen med sin längd före, sedan datan. Byten kommer från klienten, så kontrollera varje längd och tal i dem, och att spelaren får göra det som de ber om.

För att skicka en, registrera kanalen vid laddningen med `channel_register`, och sedan:

```calx
/// Sends a payload to a player's client.
fn send(c: LiveCtx, player: Player, channel: String, data: List<u8>) ! AbiError {
    let now = try c.live_player(player)
    try c.custom_payload_send(Connection { raw: now.connection }, channel, data)
}
```

Båda kräver `modded_clients`. Den går ut när anropet är slut. Om anropet tar bort en entitet efter att du har skickat den går den ut före borttagningen, så att klienten har entiteten kvar. För alla som ser ett block eller en entitet, använd `live_chunk_watchers` och `live_watchers`. [Råa paket och moddade klienter](raw-packets.md) har register-id:na som en klient med modden behöver, och vad vanilla-klienter får se i stället.

## Världen runt om {#the-world-around}

| Funktion | Gör |
| --- | --- |
| `live_worlds`, `live_world` | De öppna världarna, och ens tid, väder, höjd, svårighetsgrad och flaggor. |
| `live_light`, `live_biome` | Ljus och biom på en position. |
| `live_environment`, `live_environment_at` | `calcite.environment.dimension(ctx, world)`, `calcite.environment.at(ctx, world, pos)`. Läs dimensionens regler eller ta med biomen vid ett block. Använd sängens huvudända. Sömn och val av återfödelseplats kan ha olika villkor. Frågan drar inga slumptal och laddar inga chunks. |
| `live_sound`, `live_particles`, `live_level_event`, `live_destroy_progress` | Ljud, partiklar, nivåhändelser och sprickor, för spelarna i närheten. |
| `live_game_event`, `live_explode` | Säger till sculk-sensorer, utlöser en explosion. |
| `live_minecart_explode` | Spränger en TNT-gruvvagn. Skadan tillskrivs `igniter`, eller med `none` den som tände stubinen. `speed` anges i block per tick, och `-1.0` använder vagnens egen horisontella hastighet. När `tnt_explodes` är avstängd ger anropet false och tar bara bort vagnar med tänd stubin. Skadehanterare kan köras men ingen nästlad `explosion`-händelse utlöses. |
| `live_explode_with_source` | Kräver en entitet som källa. Chunken i mitten måste vara inläst. Med `LIVE_EXPLODE_FLAG_INCLUDE_SOURCE` i `flags` kan explosionen också skada och knuffa undan källan. I båda fallen kan andra pluginer ändra styrkan, skona block eller avbryta explosionen i `explosion`. `entities` i händelsen har med källan om explosionen kan träffa den, men inga andra spelare. Anropet ger false om det inte blev någon explosion, oftast för att den avbröts. `live_explode` skonar källan och utlöser inte `explosion` under anropet. |
| `live_explode_at` | Utlöser en explosion utan en entitet som källa. Chunken i mitten måste vara inläst. I `explosion` är `source` en tom sträng och `actor` saknas. Andra pluginer kan ändra styrkan, skona block eller avbryta explosionen. Ger `false` om explosionen avbryts och `true` om den gick av, även om den inte träffade något. |
| `live_loot` | Slår en loot table. |
| `live_portal_exit` | Vart en netherportal leder. |
| `live_scores`, `live_score_set`, `live_objective_add` | Mål på resultattavlan. |
| `live_score_triggerable`, `live_score_set_triggerable` | Kontrollera eller tillåt en användning av `/trigger`. Upplåsning skapar en poängpost med värdet 0 om den saknas. En befintlig post behåller värdet, visningsnamnet och talformatet. När kommandot lyckas låses posten igen. |
| `live_team`, `live_team_of`, `live_team_entry` | Hämta ett lag utifrån namn eller post, eller hämta en entitets post. |
| `live_team_members`, `live_team_edit`, `live_team_move` | Lista medlemmar, ändra inställningar eller flytta flera poster samtidigt. |
| `live_objective`, `live_objective_edit` | Läs eller ändra ett mål på huvudresultattavlan. |
| `live_score`, `live_score_edit`, `live_score_reset` | Läs, ändra eller ta bort poängen för en post. |
| `live_text_resolve` | Fyller i poängen, väljarna och NBT i en text. |
| `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data` | En kartas plats och skala, och pluginens märken på den. |

I ett liveanrop tar `calcite.explosions.explode(ctx, at, power, blocks)` en `Location`, en styrka från 0 till 128 som `f32` och ett `LIVE_EXPLOSION_*`-läge som `u32`. Funktionen anger om explosionen gick av. Övriga argument har standardvärdena `fire = false, source = none, include_source = false, damage = ""`. Ange `some(entity)` som `source` för att använda `live_explode_with_source`. Om `include_source` är `true` och du utelämnar källan får du `bad_argument`.

För antänd TNT, en pil, en kastad projektil eller ett eldklot kan du ange `require_owner: true` som sista argument till `explode`. Den nuvarande ägaren måste vara en spelare, en mob eller ett rustningsställ som fortfarande är vid liv och inläst i samma värld. Skadan tillskrivs ägaren och den direkta källan förblir densamma. Fel entitetstyp eller värld ger `bad_argument`. Om ägaren saknas får du `not_found`. I båda fallen nekas explosionen utan att någon annan ägare väljs. `include_source` styr separat om explosionen kan träffa källan.

I en regionhanterare för `explosion` skickar du en `List<BlockPos>` till `calcite.explosions.spare_blocks(ctx, mut event, spared)`. Funktionen tar bort matchande positioner ur den aktuella listan i `blocks` och ger antalet borttagna positioner som `usize`. Om du ändrar `power` räknas de berörda blocken ut på nytt och ändringar i listan går förlorade. En annan plugin kan göra det före eller efter din hanterare, så antalet garanterar inte att blocken klarar sig. Använd [`world_guards_set`](api/world.md#world_guards_set) för en plats som måste förbli hel.

Från och med API 1.97 kan en vibration från `live_particles` följa en entitet i rörelse. Ange `{type:'minecraft:entity',source_entity:[I;1,2,3,4]}` med dess UUID i `destination` och ett positivt heltal i `arrival_in_ticks`. Den går till fötterna. Ange `y_offset` i `destination` för en höjd över dem, till exempel 1.62 för ögonen på en stående spelare. Målet måste vara i den här världen. Även med `far` eller `only` kan bara spelare som spårar entiteten och målspelaren själv se partikeln.

`live_portal_exit` kan behöva ladda chunkar, vilket inte kan ske under ett anrop. Första gången ger den `conflict`, och samma anrop ger svaret från slutet av den ticken, i 100 tickar. Behåll därför önskemålet och fråga igen nästa tick.

### Lag på resultattavlan {#scoreboard-teams}

Live-anropen gäller befintliga lag. Du kan läsa ändringarna direkt. Vanliga anrop för att skapa, ta bort eller formatera ett lag eller tilldela en spelare ett lag läggs fortfarande i kö.

`LiveTeam.named` söker efter det exakta namnet. `LiveTeam.of` ger `none` för en post utan lag. Då ger ett direkt anrop till `live_team_of` noll byte. Nyckeln `key` består av namnet och ett positivt serienummer. Hämta en ny nyckel om servern startas om eller laget skapas på nytt.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.teams.{LiveTeam, TeamEdit, move_members}

pub fn move_to_team(ctx: LiveCtx, holder: String, name: String) -> i32 ! AbiError {
    let target = try LiveTeam.named(ctx, name)
    let current = try LiveTeam.of(ctx, holder)
    let source = if let team = current { some(team.key.copy()) } else { none }
    return try move_members(ctx, [holder.copy()], source, some(target.key.copy()))
}

pub fn disable_friendly_fire(ctx: LiveCtx, name: String) -> bool ! AbiError {
    let team = try LiveTeam.named(ctx, name)
    return try team.key.edit(ctx, TeamEdit { friendly_fire: some(false) })
}
```

`key.members(ctx)` läser hela medlemslistan. `key.edit` lämnar utelämnade inställningar orörda och returnerar true bara när något ändras.

`move_members` kontrollerar alla poster innan någon flyttas. Ange 1 till 256 olika poster. Använd `none` som källa för poster utan lag eller som mål för att lämna laget. Ändrad lagtillhörighet eller ändrat serienummer ger `conflict`.

`LiveTeam.names(ctx)` listar alla lag med API 1.171. `LiveTeam.all(ctx)` läser de lag vars namn inte är tomma och ryms inom gränsen på 128 byte i UTF-8 för `live_team`. `key.add(ctx, holders)` lägger hur många poster som helst i laget och tar bort dem från lagen de var i. Om någon av dem är i ett lag med längre namn flyttas ingen, och du får `budget_exceeded`. `key.take_off(ctx, holders)` tar bort dem som är i laget och lämnar resten i fred. Båda returnerar hur många poster som flyttades. De flyttar högst 256 åt gången, så vid ett fel kan några redan vara flyttade. `key.all_members(ctx)` läser ett lag av valfri storlek, även över gränserna för `members`.

Lagnamn får ta högst 128 byte i UTF-8 och varje post högst 1 024. En ögonblicksbild eller ändring får ta högst 256 KiB. Medlemslistan får innehålla högst 4 096 poster. Varje lista får ta högst 1 MiB. En överskriden gräns ger `budget_exceeded`. Ett större lag kan fortfarande ändras och få fler medlemmar så länge namnet, inställningarna och medlemmarna tar högst 1 MiB tillsammans.

### Blockeffekter {#block-effects}

En `BlockCue` använder `live_level_event` för att visa en effekt utan att ändra världen. Dess `BlockData` kan skilja sig från tillståndet hos blocket på `pos`.

```calx
import calcite.{AbiError, BlockPos, LiveCtx, Player, World}
import calcite.block_cues.{BlockCue}
import calcite.block_data.{BlockData}

pub fn preview_log(ctx: LiveCtx, world: World, pos: BlockPos, player: Player) ! AbiError {
    let state = try BlockData.parse(ctx, "minecraft:oak_log[axis=x]")
    try BlockCue.broken(state, silent: true).send(ctx, world, pos, some(player))
}
```

Alla spelare i samma värld som är mindre än 64 block bort, utom `player`, ser partiklarna från ett block som går sönder. Utelämna `silent` för att även spela upp ljudet. Utelämna `some(player)` för att inkludera alla i närheten. Skicka `BlockCue.brush_complete(state)` och `BlockCue.bone_meal()` på samma sätt. Båda har också ljud. Benmjölets partiklar beror på blocket som klienten har vid `pos`: det måste vara vatten eller ett block som benmjöl fungerar på. Paketet kan ange värden från -2048 till 2047 för `pos.y`.

### Mål och poäng {#objectives-and-scores}

Använd `calcite.live_scores` från `LiveCtx` i en native plugin med behörigheten `live` för att arbeta med huvudresultattavlan som sparas på servern. `LiveObjective.named` ger en ögonblicksbild, och med dess `key` läser och ändrar du målet och poängen. `score` läser en enda post och ger `none` om poängen saknas. Läs igen för att se ändringar. Det positiva serienumret `serial` gäller bara under den här serverkörningen. Om målet saknas får du `not_found`. Om det har ersatts av ett annat med samma namn får du `conflict`.

Exemplet döljer talet på det skrivbara målet `points`. `edit_score` jämför värdet först och `create_score` kräver att poängposten saknas. Om talet redan är dolt returnerar exemplet false.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{LiveObjective, ScoreEdit}
import calcite.scoreboards.{ScoreFormat}

pub fn blank_score(ctx: LiveCtx, holder: String) -> bool ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    let blank = ScoreEdit { format: some(ScoreFormat.Blank) }
    if let current = try points.score(ctx, holder) {
        return try points.edit_score(ctx, holder, current.value, blank)
    }
    return try points.create_score(ctx, holder, 0, blank)
}
```

`edit` tar en `ObjectiveEdit`. `edit_score` och `create_score` tar en `ScoreEdit`. Alla kontrollerar hela ändringen i förväg och returnerar true bara om något ändrades. Ändringarna gäller direkt och står kvar även om ett fel uppstår senare i samma återanrop. Utelämnade fält behåller sina värden. Varje ändring av ett mål eller en poängpost som följs skickar högst en uppdatering. `reset` tar bort en poängpost och returnerar false om den saknas. Bara värdet jämförs med `expected`. Ett annat värde eller ett försök att skriva ett skrivskyddat värde ger `conflict`. En skrivskyddad poängpost kan tas bort, som `/scoreboard players reset` gör. En ny poängpost har ingen etikett om du inte ger den en. På ett mål med `auto_update` blir etiketten visningsnamnet när ett kommando, en utlösare eller ett kriterium ändrar poängen. Du kan fortfarande ändra etikett och talformat för en befintlig poängpost. Nya poängposter är låsta från början. Visningsändringar påverkar inte låset för `/trigger`.

De direkta anropen använder namnlösa NBT-sammansättningar. En saknad poängpost ger noll byte. `serial`, `value` och `expected` har typen `Int`. `criterion` är en sträng. `slots` listar visningsplatsernas namn i ID-ordning. `hearts`, `auto_update`, `read_only` och `locked` är `Byte`-flaggor med värdet 0 eller 1. `title` och `label` är textkomponenter i lagringsformatet. Fältet `type` i `format` kan vara `minecraft:blank`, `minecraft:fixed` med en komponent i `value` eller `minecraft:styled` med stilfält. Senare versioner kan lägga till fält, platser och format. SDK:n ger dig ett format den inte känner till i `other_format`.

Sätt `clear_label` eller `clear_format` till `Byte` 1 och utelämna motsvarande fält. Tomma ändringar, okända eller upprepade nycklar, motstridiga fält och felaktiga typer ger `bad_argument`. Namnen på mål och poster måste ha innehåll. Varje namn får omfatta högst 32 767 UTF-16-kodenheter och 65 535 byte i modifierad UTF-8. NBT-svar och ändringar över 256 KiB eller med fler än 64 nivåer ger `budget_exceeded`.

API 1.171 kan lista resultattavlan, ändra vad visningsplatserna visar och ta bort ett mål. Det här visar poängen bara i spelarlistan, tömmer sidofältet och tar bort förra rundans mål:

```calx
import calcite.{AbiError, LiveCtx}
import calcite.live_scores.{DisplaySlot, LiveObjective, clear_slot}

pub fn end_round(ctx: LiveCtx) ! AbiError {
    let points = (try LiveObjective.named(ctx, "points")).key
    _ = try points.show_only(ctx, some(DisplaySlot.PlayerList))
    _ = try clear_slot(ctx, DisplaySlot.Sidebar)
    for o in try LiveObjective.all(ctx, some(String("dummy"))) {
        if o.key.name.starts_with("round.") { try o.key.remove(ctx) }
    }
}
```

`LiveObjective.names` och `LiveObjective.all` omfattar alla mål, eller bara dem med ett visst kriterium, till exempel det som `Statistic.criterion()` ger. `shown_in` hittar målet på en plats. `show` sätter ett mål på en plats i stället för det som var där, och `show_only` tar även bort det från de andra. `DisplaySlot.TeamSidebar(color)` är sidofältet för spelare i ett lag med den färgen. De här anropen returnerar false om inget ändrades. `remove` tar även bort målets poäng. Spelet tillåter ett mål med tomt namn, men inga andra anrop kan läsa det, så bara `names` tar med det.

`score_entries` listar alla poster, `scores_of` läser alla poäng för en och `reset_scores` tar bort posten med alla poängen. En post vars sista mål har tagits bort står kvar tills den nollställs. De direkta anropen är `live_scoreboard_names` och `live_team_page`, med högst 4 096 namn per sida, `live_display_slot`, `live_objective_remove` och `live_entry_reset`.

### Märken på kartor {#marks-on-maps}

`live_map_mark` sätter ett märke på en karta, efter kartans id, `minecraft:map_id` på dess stack, och en nyckel från pluginen. Samma nyckel igen ändrar det märket. Det ser ut som en `minecraft:map_decoration_type`, vanillas eller en som pluginen har [registrerat](registries.md#what-can-be-registered). Det visas inom 63 pixlar från kartans mitt, och funktionen säger om det gör det. Byten i `data` är pluginens egna, som var blocket är som märket står för. En klient med pluginens modd skickas ett märke av en typ som pluginen har registrerat först när pluginen har anropat `registry_remap` för `REGISTRY_MAP_DECORATION_TYPE`.

Märken sparas med kartan. Medan pluginen inte är laddad behålls de och visas inte. En annan plugins märken kan ha samma nycklar, och ingen av pluginerna ser eller ändrar den andras. En låst kopia av kartan har också märkena.

Vanilla tar bort en fana från en karta när kartan ritas om där och fanan är borta. `map_mark_check` är detsamma för ett märke: det kommer med kartans id, nyckeln och `data` när kolumnen av block som märket sattes vid har ritats. Titta på blocket i världen, och anropa `live_map_unmark` eller `live_map_mark` om det inte är som det var. Indata:

| Byte | |
| --- | --- |
| 0 till 7 | Världens handtag, en `u64` |
| 8 till 11 | Kartans id, en `i32` |
| 12 till 15 | Hur många byte nyckeln har, en `u32` |
| Från 16 | Nyckeln, sedan `data` |

För att ett klick med en karta ska sätta dit eller ta bort ett märke, som med en fana, svara på `use_block` för `minecraft:filled_map`: `live_map_unmark` där `live_map_mark_data` ger samma som märket skulle ha, eller annars `live_map_mark`, om inte `live_map` säger att mer än 256 är `counted`.

## Datapaket {#data-packs}

En plugins mapp `data/` är ett [datapaket](registries.md#in-a-data-pack) med dess recept, taggar, loot tables och framsteg. `pack.mcmeta` bredvid den med `below_world` låter en världs egna paket ändra dem.

| Funktion | Ger |
| --- | --- |
| `live_resources` | Filerna i en mapp i varje paket, som `recipe` eller `recipe/crafting`: id:t för var och en, som `create:recipe/crafting/shaft.json`. |
| `live_resource` | En fil, från det högsta paketet som har den. |
| `live_tag` | Det som är i en tagg, som körnings-id:n. |
| `live_data_fix` | Uppdaterar en struktur, en text, ett blocktillstånd eller en stack från en äldre version av spelet till den här. |

Läs det du behöver vid `start` och igen vid `reload`, inte varje tick. De två första kan läsa pluginens egna filer som vanilla inte använder, som recept för dess egna maskiner. Ett namn som inget har ger `not_found`, och det är lätt att logga det och aldrig titta, så ha ett test som slår upp varje tagg, ljud och framsteg som koden anger.

I `calcite.pack_entries` listar `pack_files(ctx, "recipe")` varje vald fil en gång i filernas ID-ordning, även i undermappar. Skicka ett fullständigt ID som `probe:recipe/turning/cog.json` till `ctx.live_resource` för att läsa filen från det paket som har högst prioritet och innehåller den.

`pack_keys(ctx, "recipe")` listar giltiga nycklar för JSON-poster i samma ordning utan att läsa innehållet. Exemplet ger `probe:turning/cog`. Med `pack_keys(ctx, "recipe/turning")` blir nyckeln `probe:cog`. Använd den i `pack_value(ctx, "recipe/turning", "probe:cog")`. Bara det avslutande `.json` tas bort. En tom mapp ger en tom lista.

### Djurvarianter {#animal-variants}

Använd `calcite.variants` för katter, höns, kor, grodor, grisar, vargar och zombienautilus. Grodor och zombienautilus har bara utseendevarianter. Vargar använder `Assets.Wolf` med texturer för vilda, tama och arga vargar. Spara det första JSON-värdet under `Animal.Pig.skin_path("farm:reed")` och det andra under `Animal.Pig.sound_path("farm:reed")`. Lägg texturen i resurspaketet.

```calx
import calcite.{AbiError}
import calcite.sounds.{SoundEvent}
import calcite.variants.{Animal, Assets, Cue, Model, SkinVariant, SoundVariant}
import std.json.{Json}

pub fn pig_files() -> (Json, Json) ! AbiError {
    let skin = SkinVariant {
        animal: Animal.Pig,
        assets: Assets.Skin("farm:entity/reed"),
        model: Model.Cold,
    }
    let voice = SoundVariant {
        animal: Animal.Pig,
        adult: [(Cue.Ambient, SoundEvent.Named("minecraft:entity.pig.ambient"))],
    }
    return (try skin.json(), try voice.json())
}
```

Lägg till `SpawnRule` i `spawn_conditions` för att djuren ska dyka upp naturligt. En regel utan villkor gäller överallt. När du skapar JSON kopieras de vuxna djurens värden om en obligatorisk uppsättning för ungar saknas. En uttryckligen tom ljuduppsättning för ungar förblir tom. Kor delar en ljuduppsättning. `SkinVariant.read` och `SoundVariant.read` läser JSON. Deras `live`-metoder läser filen från det valda paket med högst prioritet som innehåller den. Vid inläsning krävs båda uppsättningarna om formatet kräver det.

## Det vanliga API:et {#the-ordinary-api}

I ett liveanrop fungerar också funktioner i region- och det globala scopet som inte går efter en region: `log`, `id_resolve`, `player_send`, `data_read` och `data_write`, `task_schedule`, `message_send`, `async_file`, `custom_payload_send` och så vidare. De fungerar för vilken spelare som helst, var de än är, och kräver samma behörigheter som annars. Det som de ändrar händer när anropet är slut, och inte alls om det misslyckas.

De här vanliga funktionerna är inte tillgängliga i ett liveanrop.

| I stället för | Som ger | Alternativ |
| --- | --- | --- |
| `block_get`, `block_set`, `blocks_read`, `blocks_write` | `out_of_region` | `live_block_get`, `live_block_set`, `live_blocks_read` |
| `block_conditions` | `out_of_region` | Anropa funktionen i region- eller serveromfång. |
| `entity_spawn` och andra anrop på en regions entiteter | `wrong_phase` eller `unsupported` | `live_entity_spawn` och de andra |
| `entity_by_uuid` | `wrong_scope` | `live_entity_by_uuid` |
| `player_teleport_request` | `wrong_phase` | `live_entity_place` |

Ett kommando som `command_run_console` kör kommer också efter anropet, så dess effekt kan inte läsas i samma anrop.

Det som registreras vid laddningen, som `registry_register`, `command_register` och `event_subscribe`, har ingen metod på `LiveCtx`.

En plugin kan ha [`whole_world`](calling-the-host.md#the-whole-world) också. Dess händelser, kommandon och uppgifter når då hela världen med de vanliga funktionerna, och har instansens minne. Liveanropen är som förut, och `chunk_load` och `player_has_played` ger `wrong_scope` i dem. När en annan plugins `chunk_load` gör att chunkar laddas in eller ur får instansen veta det när den pluginens anrop är klart.

## Senare {#later}

- **För ett block**: `live_tick_schedule`, som anropar dess återanrop `tick`.
- **För vad som helst i instansen**: ett antal tickar i structen, som räknas ner i `level_tick` eller `tick_end`. Det är det vanliga sättet.
- **Med `task_schedule`**: uppgiftens anrop har instansens minne men inte livescopet, så det kan bara lämna en anteckning. Detsamma gäller händelser, meddelanden och resultaten av `async_file` och `async_http`.

```calx
struct Notes {
    /// Results that came in and wait for the end of the tick.
    arrived: List<List<u8>> = List<List<u8>>()
}

impl Notes {
    fn run(mut self, c: LiveCtx, kind: u32, target: u64, input: List<u8>) ! AbiError {
        if kind == CALL_KIND_ASYNC {
            // No `live_*` function works here.
            self.arrived.push(try c.async_result(AsyncOp { raw: u64_le(input, 0) }))
        } else if kind == CALL_KIND_LIVE and u32.wrap(target) == LIVE_CALL_TICK_END {
            for one in self.arrived.copy() { try use_result(c, one) }
            self.arrived.clear()
        }
    }
}
```

`part_call` måste skicka `CALL_KIND_ASYNC` vidare för det här, och en plugin som också använder `@io` eller `kit.file` behöver då skilja sina egna operationer från de operationerna.

## Gränser {#limits}

| Gräns | |
| --- | --- |
| Tid | 5 sekunder för varje anrop, eller en femtedel av `crash-hang-seconds` eller `max-tick-time` om det är mindre, skilt från pluginens tickbudget. `start` har dubbelt så länge. Om `tick-budget-ms` i `plugins/capabilities.toml` är högre gäller den i stället. Det stoppar bara ett anrop som hänger sig. En tick har 50 ms för allt, så sikta på några få. Det gäller alla anrop som har instansens minne, även händelser och uppgifter, men inte dess tjänster och dess hanterare av andra pluginers händelser, som har [tickbudgeten](capabilities-and-budgets.md#budgets) för varje anrop. `hold_tick` ändrar inget av det, och liveanrop räknas inte in för plugins som har det. |
| Minne | `plugin-heap-mb`, 256 MiB som standard, eller pluginens egen `heap-mb` i `plugins/capabilities.toml`, upp till 1024. Det rymmer allt som instansen håller, så länge den kör. |
| Logg | 128 rader eller 64 KiB i ett anrop. |
| `live_blocks_read` | 4 096 block. |
| `live_clip`, `live_clip_hits` | 4 096 block längs varje axel. |
| `live_collide`, `live_entity_move`, `live_entity_box` | 33 554 432 block som lådan och dess väg går över, och en väg på 1 000 längs varje axel. |
| `live_tick_schedule` | 72 000 tickar. |
| Positioner | 30 000 000 block från mitten längs x och z, och 20 000 000 längs y. |
| NBT | 496 nivåer djupt. |

Det som går över en av de sex sista ger `bad_argument`.

Bygg med `calx build --plugin --release`. Create-pluginen kör ungefär fem gånger så snabbt så som i ett debugbygge.

## Trådar {#threads}

Allt som instansen får körs på servertråden, ett anrop i taget, och resten av servern väntar. Den behöver inga lås. Utanför den tråden finns:

- världsgenereringens steg, som körs på arbetare utan instansens minne,
- råa paketramar, som har sitt eget,
- fil-, HTTP-, SQL- och socketarbete, vars resultat kommer tillbaka som anrop.

Ett liveanrop från en annan plugin kan inte heller komma emellan. Två pluginer med liveinstanser turas om, i laddningsordning.

## Fallgropar {#pitfalls}

De flesta av de här dök upp när Create-modden gjordes om till en plugin.

- **Ett återanrop som aldrig kommer.** Dess namn finns inte i definitionens `callbacks`. Inget säger det.
- **Redstone eller lådor borta efter en omstart.** `live_signal_set` och `live_block_boxes` varar tills blocket eller dess chunk försvinner. Sätt dem igen vid `chunk_load`.
- **Allt dubbelt efter en krasch.** `start` rensade inte det som fanns. Se [krascher](#faults).
- **En lista som ändras under en loop.** Att sätta ett block kan ge återanrop som lägger till och tar bort blockentiteter. Loopa över en kopia, och kontrollera att var och en fortfarande finns.
- **Att agera på det första `live_event` innan du tar det andra.** Det som du gör då sätter igång mer, och ordningen går förlorad. Ta alla, agera sedan.
- **En maskin delad på mitten av en chunk som inte är laddad.** Dess andra ände läses som `not_found`. Lämna den som den är, och rätta till den vid den chunkens `chunk_load`.
- **Data som skickas för ofta.** En klient får en blockentitets data med chunken, och `chunk_watch` kommer precis före det. Skriv det som går av sig självt, som en vinkel, där, och använd `send` bara för ändringar som en klient inte kan räkna ut.
- **Vad klienter kan få pluginen att minnas.** En payload kan ange vilken position, spelare eller vilket tal som helst. Begränsa hur mycket som behålls för varje spelare, och kasta det vid `player_leave`.
- **Ett gammalt handtag.** En entitet i en annan värld har ett annat handtag. Behåll UUID:n för det som måste vara, och slå upp dem med `live_entity_by_uuid`.
- **Ett svar på `craft` som beror på mer än rutnätet.** Servern behåller varje svar.
- **Recept med en `craft`-hanterare.** Båda anropen använder svar som servern sparat. `live_craft` hoppar över obesvarade recept. `live_craft_preview` stannar vid det första och ger `pending`. Vanlig tillverkning ger svaret, så det kan fortsätta vara `pending` tills någon provar det rutnätet. Ett liveanrop kan inte starta ett annat. Av samma skäl kommer inte `entity_save` under ett anrop: `live_entity_read` ger det som senast behölls.
- **Ett debugbygge i bruk.** Se [gränser](#limits).

## Testning {#testing}

En liveinstans behöver en server med världar, så [ett test av bara värden](testing.md#test-the-host-alone) räcker inte. Starta en testserver på en egen världsmapp, aldrig på en som du bryr dig om, och kontrollera med kommandon: `/setblock`, `/data get block`, `/execute if block`, `/tick step` och `/forceload`. Det som `data get block` visar är det som sparas, så det testar också `block_entity_read`.

Tester som är värda att ha för varje blockentitet:

1. Placera den, använd den, och jämför `/data get block` med vad du förväntar dig.
2. Ladda ur dess chunk och ladda den igen. `/forceload remove` laddar bara ur en chunk om ingen tvingad chunk är inom tre och ingen är i närheten.
3. Stoppa servern, starta den, och titta igen.
4. `/setblock` med NBT, `/setblock` med `strict`, och `/clone`.
5. En panik med flit, och att allt fortsätter efter den.

I Calcites kodförråd testar `src/test/plugin_live*.calx` livefunktionerna med en liten plugin och en server i en process, och `src/test/support/live_probe.calx` ställer i ordning det. `src/test/plugin_live_showcase.calx` kör exemplet.

Referens: [live](api/live.md), [layouter och konstanter](api/types.md).
