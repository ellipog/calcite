---
title: Tjänster
description: Funktioner som en plugin exporterar under ett namn och en version för andra pluginer att anropa, och metoder som den lägger till i hanteringsservern.
---

# Tjänster

En tjänst är en mängd funktioner som en plugin exporterar för andra att anropa, oavsett om varje plugin är native eller WebAssembly. En plugin exporterar en tjänst via namn och semantisk version medan den laddas, och en annan slår upp den via den exporterande pluginens id, namnet och ett versionskrav, och anropar sedan dess funktioner via index. Varje anrop är bytes in och bytes ut, och SDK:ns typade tjänster gör om de bytena till en struct med argument och ett svar.

Anropen kräver featuren `services` och behörigheten `messaging`, som beviljas på begäran.

## Typade tjänster {#typed-services}

En typad tjänsts funktioner deklareras en gång, var och en som en struct med sina argument, och den exporterande pluginen och dess anropare behåller var sin kopia av deklarationerna de använder. SDK:n skriver hur argumenten och svaret går som bytes, och vilken funktion ett anrop når:

- `@service_fn(service:, version:, index:, answer:)` sätts på en funktions struct med argument. `service` är tjänstens namn, `version` den version av tjänsten som deklarationen kommer från, `index` funktionens nummer i tjänsten, och `answer` namnet på typen den svarar med: `String`, en taltyp, `bool` eller en `@nbt`-struct. En lista, en map eller ett valfritt svar läggs i en `@nbt`-struct. En funktion som inte svarar något utelämnar `answer`. Structen får `lookup(ctx, plugin)`, som hittar tjänsten i pluginen med det id:t i vilken version som helst med deklarationens huvudversion, och `call(ctx, service)`, som anropar funktionen med structens fält som argument och ger dess svar.
- `@export_fn` sätts på funktionen som implementerar en: `fn(ctx, args: T) -> A`, eller `fn(ctx, caller: String, args: T) -> A` för att få veta den anropande pluginens id, där `T` är `@service_fn`-structen och `A` dess svar, eller inget resultat där den inte svarar något. Kontexten är den som dess anropare anropar från, en `RegionCtx`, `GlobalCtx` eller `NetCtx`, och funktionen kan misslyckas med `AbiError`. Bygget misslyckas där resultatet inte är svaret som `T` deklarerar.
- `@export_service(name:, version:)` sätts på en struct som listar tjänstens funktioner som sina fält, var och en delen för en `@export_fn`: en struct namngiven efter funktionen i UpperCamelCase, som `ServeDeposit` för `serve_deposit`. `@plugin`-structen listar `@export_service`-structen, inte funktionerna. Om inte pluginen namnger dess del någon annanstans misslyckas bygget vid en `@export_fn` som ingen `@export_service`-struct listar. Ett anrop går till funktionen med dess index, oavsett fältens ordning.

En plugin vars tjänst listar två funktioner på samma index, eller en funktion vars `@service_fn` tillhör en annan tjänst eller en annan huvudversion, laddas inte, och loggar vilken.

Den här banken exporterar en tjänst med två funktioner: `deposit`, bara för butiken, och `balance`.

```calx
import calcite.{AbiError, GlobalCtx, STATUS_DENIED}
import calcite.attrs.{Owner, export_fn, export_service, nbt, plugin, save, service_fn}

@plugin(id: "bank", name: "Bank", version: "1.2.0")
pub struct Bank {
    vault: Vault
    service: BankService
}

@save(per: Owner.Global)
pub struct Vault {
    pub coins: i32 = 0
    pub deposits: i32 = 0
}

// The service's declarations, which its callers copy.
@nbt
pub struct Totals {
    pub coins: i32 = 0
    pub deposits: i32 = 0
}

@service_fn(service: "bank", version: "1.2.0", index: 0, answer: "i32")
pub struct Deposit {
    pub coins: i32
    pub note: String = ""
}

@service_fn(service: "bank", version: "1.2.0", index: 1, answer: "Totals")
pub struct Balance {}

@export_service("bank", version: "1.2.0")
pub struct BankService {
    deposit: ServeDeposit
    balance: ServeBalance
}

@export_fn
pub fn serve_deposit(ctx: GlobalCtx, caller: String, d: Deposit) -> i32 ! AbiError {
    if caller != "shop" { fail AbiError { code: STATUS_DENIED } }
    var v = try Vault.of(ctx)
    v.coins += d.coins
    v.deposits += 1
    try v.put(ctx)
    return v.coins
}

@export_fn
pub fn serve_balance(ctx: GlobalCtx, _: Balance) -> Totals ! AbiError {
    let v = try Vault.of(ctx)
    return Totals { coins: v.coins, deposits: v.deposits }
}
```

Butiken kopierar deklarationen som den anropar, och sätter in 5 mynt när en spelare kör `/sell`:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin, service_fn}
import calcite.kit.{Source, Text}

@plugin(id: "shop", name: "Shop", version: "1.0.0")
pub struct Shop {
    sell: Sell
}

@service_fn(service: "bank", version: "1.2.0", index: 0, answer: "i32")
pub struct Deposit {
    pub coins: i32
    pub note: String = ""
}

@command("sell")
pub fn sell(ctx: GlobalCtx, src: Source) -> Text ! Text {
    _ = src
    let bank = match Deposit.lookup(ctx, String("bank")) {
        ok(s) => s,
        err(_) => fail Text.plain("The bank isn't open."),
    }
    let sale = Deposit { coins: 5, note: String("sale") }
    let total = match sale.call(ctx, bank) {
        ok(n) => n,
        err(e) => fail Text.plain("The bank refused: {e.name()}."),
    }
    return Text.plain("Sold. The bank holds {total} coins.")
}
```

### Versioner {#versions}

En typad tjänsts version, i `@service_fn` och `@export_service` likaså, är en utgåveversion, tre tal som `1.2.0`, eftersom ett uppslag via huvudversion inte hittar någon förhandsversion. `lookup` ber om deklarationens huvudversion, så en anropare som byggts mot en minorversion av en tjänst anropar en exportör med vilken minorversion som helst av samma huvudversion. Inom en huvudversion fortsätter varje ändring att fungera åt båda hållen:

- Exportören ignorerar ett fält som den inte känner till, så ett fält som en nyare anropare lägger till når en äldre exportör som om det inte hade skickats.
- Ett fält som saknas får sitt standardvärde, eller `none` där det är valfritt, så en nyare exportör läser en äldre anropares anrop med det tillagda fältet på sitt standardvärde. Ett fält utan något av dem måste finnas, annars får anropet `bad_argument`.
- Så ett fält som läggs till i en minorversion har ett standardvärde eller är valfritt.
- En funktion som läggs till i en minorversion tar ett eget index. En äldre exportör svarar på ett anrop till den med `not_found`.

Varje annan ändring bryter anropare och kräver en ny huvudversion: att ta bort, byta namn på eller byta typ på ett fält, lägga till ett fält utan standardvärde, göra ett valfritt fält obligatoriskt, ändra en funktions index eller dess svars typ, och ta bort en funktion. En plugin exporterar varje tjänstnamn i en version, så när den exporterar den nya huvudversionen får anropare som byggts mot den gamla `not_found` från `lookup`.

### Svar och fel {#answers-and-errors}

Argumenten går som ett NBT-compound med en nyckel per fält, efter fältets namn, och svaret som en NBT-tagg, var och en i den form som ABI:t skickar NBT: taggens sort, sedan dess värde, utan namn. Varje värde går som taggen som dess typ tar, som en int för en `i32`, en byte för en `bool`, en lista för en `List` och ett compound för en `@nbt`-struct, och läses från den taggen eller, där inget går förlorat, en smalare: en `i16`, `i32` eller `i64` från ett smalare heltal, som en byte, och en `f64` från en float. Varje annan tagg är en annan typ. En funktion som inte svarar något skickar inga bytes. En plugin i ett annat språk anropar en typad tjänst, eller tillhandahåller en, med samma bytes genom `service_call` och sina egna `service`-anrop.

Ett typat anrop misslyckas med statusarna som `service_call` gör, [nedan](#calls), och med dessa:

| Status | När |
| --- | --- |
| `not_found` | Från `lookup`: pluginen är inte laddad, eller exporterar ingen tjänst med det namnet i deklarationens huvudversion. Från `call`: exportören har ingen funktion på indexet, som en som en senare minorversion lade till. |
| `bad_argument` | Exportören kunde inte läsa argumenten som sin deklaration: de är inte ett compound utan något efter det, ett fält utan standardvärde saknas, eller ett fält håller en annan typ. Funktionen kördes inte. |
| `bad_layout` | Svaret är inte en tagg av typen som anroparens deklaration namnger, eller är inte tomt där den inte namnger någon. Funktionen kördes, så det den gjorde står kvar om inte anroparens eget anrop misslyckas. |
| Funktionens status | Funktionen misslyckades med `AbiError`, vars status anroparen får oförändrad. Inget den gjorde står kvar. |

## Exportera {#exporting}

För både `@export_fn` och `@export_service`, anropa en hanterare som deklarerar `RegionCtx`, `GlobalCtx` eller `NetCtx` bara från samma omfång. Tjänstens författare måste tala om för anropare vilket omfång de ska använda. SDK:n avvisar inte felmatchningen innan hanteraren anropas, men värden kontrollerar ändå varje åtgärd mot anroparens faktiska omfång.

`@export_service(name:, version:)` sätts också på en funktion med bytes in och ut, `fn(ctx, caller: String, input: List<u8>) -> List<u8>`, som också kan misslyckas med `AbiError`. Den exporterar tjänsten när pluginen laddas, och kör funktionen för varje anrop, i anroparens omfång, med den anropande pluginens id som `caller` och argumenten som `input`; det som den returnerar är anroparens resultat. `version` har standardvärdet `1.0.0`. En tjänst som inte behöver sin anropare kan utelämna `caller`: `fn(ctx, input: List<u8>) -> List<u8>`.

Varje laddad plugin kan slå upp en tjänst och anropa den. Värden sätter `caller`, så en plugin kan inte anropa som en annan, och en tjänst som agerar för sin anropare, eller litar på det den får höra, kontrollerar `caller` först och nekar pluginer som den inte känner till.

För en tjänst som behöver oinspelad indata, använd `@export_service("live:bank", version: "1.2.0")` eller skicka `live:bank` till `service_export`. Bara exporten tar `live:`. Använd `bank` i `@service_fn` och `service_lookup`. Att exportera både `bank` och `live:bank` från en plugin returnerar `conflict`. Att slå upp `live:bank` returnerar `bad_argument`. Värden nekar live-exporter när `record-inputs` är aktiverat eller under uppspelning.

En plugin kan exportera upp till 256 tjänster. Det offentliga namnet tar 1–128 byte, utan `live:`. Använd gemena `a-z`, `0-9`, `_` och `-` i icke-tomma segment åtskilda av punkter. Den exporterade versionen tar högst 128 byte och uppslagskravet högst 256 byte.

Den här banken behåller en summa mynt och exporterar en insättningstjänst, bara för butiken, som lägger till i den och svarar med den nya summan som text:

```calx
import calcite.{AbiError, GlobalCtx, STATUS_BAD_ARGUMENT, STATUS_DENIED}
import calcite.attrs.{Owner, export_service, plugin, save}

@plugin(id: "bank", name: "Bank", version: "1.0.0")
pub struct Bank {
    vault: Vault
    deposit: Deposit
}

@save(per: Owner.Global)
pub struct Vault {
    pub coins: i32 = 0
}

@export_service("bank.deposit", version: "1.1.0")
pub fn deposit(ctx: GlobalCtx, caller: String, input: List<u8>) -> List<u8> ! AbiError {
    if caller != "shop" { fail AbiError { code: STATUS_DENIED } }
    if input.len() != 1 { fail AbiError { code: STATUS_BAD_ARGUMENT } }
    var v = try Vault.of(ctx)
    v.coins += i32(input[0])
    try v.put(ctx)
    return "{v.coins}".to_bytes()
}
```

Ett anrop till en exporterad tjänst kommer som ett `service`-anrop: dess mål är tjänstens handtag, och dess indata är funktionens index, i 4 byte, little-endian, sedan anroparens id, som dess längd i 1 byte och så många byte, sedan argumenten. `service_input` från `calcite.kit` delar upp det i `function`, `caller` och `args`. `@export_service` på en funktion ger dess tjänst den enda funktionen, på index 0, och svarar på ett anrop till något annat index med `not_found`. En plugin som hanterar `service`-anrop själv kan ge en tjänst flera, som `@export_service` på en struct gör.

## Anropa {#calling}

Slå upp tjänsten när ditt plugin laddas. Följ senare ändringar med `@on("service_change")` tillsammans med `GlobalCtx`, `events` och `messaging`. Kontrollera både `plugin` och `name`. Aviseringen beskriver en registrering och ger inget handtag. Anropa `service_lookup` med ditt versionskrav för att hitta den aktuella tjänsten.

Använd `ServiceChange.read(e)` från `calcite.services` för att få leverantör, namn, version och orsak. Kontrollera med `matches` före anropet till `lookup`. Vid omladdning söker `lookup` i den nya registreringen även när du får besked om att den gamla har tagits bort. Om leverantören inte längre erbjuder samma namn eller versionen inte uppfyller kravet får du `not_found`. Hantera det fallet så att servern inte räknar det som ett fel.

```calx
import calcite.{AbiError, GlobalCtx, Service, STATUS_NOT_FOUND}
import calcite.services.{ServiceChange}

fn bank_service(ctx: GlobalCtx, change: ServiceChange) -> Service? ! AbiError {
    if not change.matches("bank", "bank.deposit") { return none }
    return match change.lookup(ctx, "^1.1") {
        ok(bank) => some(bank),
        err(problem) => {
            if problem.code != STATUS_NOT_FOUND { fail problem }
            none
        },
    }
}
```

`service_lookup` hittar tjänsten och `service_call` anropar en av dess funktioner, som ett typat anrop gör under ytan. Den här butiken sätter in 5 mynt i banken ovan när en spelare kör `/sell`:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "shop", name: "Shop", version: "1.0.0")
pub struct Shop {
    sell: Sell
}

@command("sell")
pub fn sell(ctx: GlobalCtx, src: Source) -> Text ! Text {
    _ = src
    let bank = match ctx.service_lookup("bank", "bank.deposit", "^1.1") {
        ok(s) => s,
        err(_) => fail Text.plain("The bank isn't open."),
    }
    let total = match ctx.service_call(bank, 0, [5]) {
        ok(out) => String.from_utf8(out) ?? String("?"),
        err(e) => fail Text.plain("The bank refused: {e.name()}."),
    }
    return Text.plain("Sold. The bank holds {total} coins.")
}
```

En tjänst körs inne i sin anropares anrop, i anroparens omfång, och det som den gör blir en del av det anropet. När det yttersta anropet lyckas står det som varje tjänst det nådde gjorde kvar med det. När det anropet misslyckas eller kraschar ångras allt: tjänsternas dataskrivningar, meddelanden, uppgifter och ändringar av spelare inräknade. Inom ett yttre anrop läser en tjänst det som ett tidigare anrop till den skrev. Meddelandena som anropet och dess tjänster skickar går ut i den ordning de skickades: en anropare som skickar ett meddelande och sedan anropar en tjänst som skickar ett annat levererar sitt eget först.

Att ångra ett anrop når det som det bad värden göra, inte själva tjänstepluginen: dess minne, raderna den loggade, dragningarna ur dess slumpström och dess mätvärden finns kvar. En tjänst som behåller tillstånd i minnet härleder det från sin lagrade data i stället för att räkna anrop, så att ett ångrat anrop lämnar det rätt.

Lista exporterade namn i `service_undo = ["bank"]` i `plugin.toml` för att få `CALL_KIND_SERVICE_UNDO` en gång per ångrat anrop. När det yttersta anropet har slutat skickar värden det i samma omfång med det ursprungliga handtaget och indata. Notifieringen kan inte dirigera andra tjänster.

En tjänst som misslyckas eller kraschar ångrar sitt eget arbete och det som den anropade, och dess anropare får statusen och fortsätter. En krasch räknas mot tjänsten som hade den, aldrig dess anropare, och tillräckligt många av dem inaktiverar tjänstens plugin som de skulle göra med vilken plugin som helst. En WebAssembly-tjänst som fångas (trap) får en [ny instans](capabilities-and-budgets.md#faults) för nästa anrop, eller så startas dess plugin om ifall den begär `hold_tick`. När dess plugin har inaktiverats får anrop `stale_handle`.

En ändring som en tjänst gör av en spelare, som ett prefix, tillhör tjänstens plugin, inte dess anropare: den pluginen kan ångra den, och den försvinner när den pluginen inaktiveras.

En plugin kan inte anropa sina egna tjänster, eller en plugin som redan körs i anropskedjan, dess anropares anropare inräknad. En anropskedja går högst 4 nivåer djupt.

En [live-omladdning](reloading.md#services) av tjänstens plugin behåller handtaget där dess nya version exporterar tjänsten igen med en version som uppfyller varje krav som dess anropare slog upp den med, så att dess anropare fortsätter att anropa den nya versionen. Annars blir handtaget inaktuellt.

Om en plugin äger en resurs under hela processens livstid, sätt `reloadable = false` på översta nivån i `plugin.toml`. Standardvärdet är `true`. Om någon av versionerna sätter det till `false` kräver det en omstart att ersätta pluginen. Den aktiva [leverantören av lokal identitet](providers.md#authentication) kräver alltid en omstart.

I `plugin.toml`, lista exporterade namn i `query_services = ["lookup"]` för att låta `mob_ai`s `sense` och `act` anropa dem. Frågor kan läsa och returnera bytes; värdändringar, slumpdragningar, nästlade anrop och mobbordrar returnerar `wrong_phase`. WASM använder en engångsinstans med laddningens registreringar, inte levande gästminne. Betrodd native kod får inte ändra beständigt tillstånd utanför värd-ABI:t. Uppspelning returnerar den inspelade statusen och bytena, inklusive budgetnekanden och sena utfall, utan att köra tjänsten.

En exporterad tjänst som listas i `act_services = ["write"]` får också anropas från `mob_ai`s `act`, men inte från `sense`. Ett sådant anrop kan läsa genom fråge-API:t, skriva eller ta bort sin egen plugins poster och ställa order i kö för den agerande mobben. Det kan inte ändra världen direkt, anropa andra tjänster, dra slumptal eller utföra extern I/O. Posterna och ordrarna bekräftas bara när `act` lyckas. En krasch eller en förbrukad budget rullar tillbaka dem. Uppspelning returnerar den inspelade statusen och bytena och förbereder de inspelade effekterna utan att köra tjänsten. Gästens globaler och heapminne ingår inte i transaktionen.

## Tid {#time}

Varje anrop till en tjänst får tjänstens egen tickbudget, hela `tick_ms`, skild från tiden som tjänstens plugin lägger på sina egna anrop i ticken. En tjänst som överskrider den kraschar, som varje anrop som överskrider sin budget gör.

Ett anrop körs också på sin anropares tid. Dess tak är det minsta av tjänstens egen budget och det som anroparen har kvar minus 1 ms, i tid och i bränsle: 1 ms är anroparens reserv, att fortsätta med när anropet returnerar. En WebAssembly-anropares bränsle är det som dess eget anrop har kvar. När inget finns kvar utöver reserven startar inte anropet.

Tjänsten stoppas vid sitt tak: en native när bränslet tar slut, en WebAssembly när bränslet eller tiden gör det, vilket ger den en ny instans för nästa anrop. Ett anrop som stoppas vid sitt tak eller slutar efter det ångras, och anroparen får `budget_exceeded` som status. När taket var tjänstens egen budget, eftersom anroparen hade mer kvar, får en tjänst som stoppas på den eller slutar mer än 2 ms efter den `service_failed` i stället, som en tjänst som får slut på sin egen budget gör: anroparen kan skilja tjänstens budget som tar slut från sin egen. En WebAssembly-anropare fångas inte, och när ett anrop förbrukar den dirigerade budgeten returnerar varje senare tjänsteanrop i samma yttersta anrop `budget_exceeded` utan att starta, på vilket djup som helst.

Anroparen betalar för anropets tid upp till taket och aldrig mer, så efter ett anrop som stoppats eller är sent har den fortfarande sin reserv. En anropare som sedan fortsätter förbi sin egen budget kraschar som vanligt. Ingen bär skulden för ett anrop som stoppas vid sitt tak eller slutar inom 2 ms efter det (18 ms för en WebAssembly-tjänst på Windows). En tjänst som slutar senare än så bär skulden, inte dess anropare, även inom sin egen budget: en native tjänst som sover, till exempel, stoppas inte på bränsle. Ett anrop där tjänsten kraschar är tjänstens tid, rapporten inräknad, och debiteras inte anroparen. Undantaget gäller både förfluten tid och processortid.

En tjänst betalar för tjänsterna som den anropar på samma sätt: deras tid är dess egen, så varje nivå i en kedja får mindre och behåller sin egen 1 ms. Ticken väntar dock på en tjänst tills den stoppas, vilket kan vara efter dess tak. Bränsle räknar loopvarv och anrop, inte tid, så en native tjänst stoppas senare ju långsammare dess kod körs för sitt bränsle, och en som väntar, som i en sömn, stoppas inte förrän den returnerar. En WebAssembly-tjänst stoppas också på tid, inom ungefär 1 ms efter sitt tak, eller ungefär 16 ms på Windows, där systemets timer går i steg om 15,6 ms.

En inspelning behåller vad klockan avgjorde för varje anrop, och en uppspelning avgör varje anrop på samma sätt, oavsett sin egen tidtagning. En uppspelad tjänst körs på det inspelade bränslet, inte på sin egen klocka, och dess anropare debiteras inte mer av dess tid än inspelningen debiterade.

## RPC-metoder för hantering {#management-rpc-methods}

En plugin kan också lägga till metoder i hanteringsserverns JSON-RPC-API, som dess klienter anropar med hanteringshemligheten. Var och en heter `plugin:<id>/<name>` efter pluginens id, så den kan inte ta en annan plugins namn eller vanillas. Att registrera en kräver featuren och behörigheten `management_rpc`. Med `require-trusted-plugins=true` beviljas behörigheten inte på begäran: operatören beviljar den genom att lita på pluginen i `trusted-plugins`, eller i `plugins/capabilities.toml`:

```toml
[plugins.clock]
grant = ["management_rpc"]
```

`@rpc_method(name, description:)` sätts på `fn(ctx: GlobalCtx, params: String) -> String`, som också kan misslyckas med `String` eller `AbiError`. Den registrerar metoden när pluginen laddas, så en plugin som inte beviljas behörigheten laddas inte. Varje anrop kör funktionen på servertråden, i det globala omfånget, på pluginens budget för klienter, som en spelares kommando gör: anropet har tickbudgeten för sig självt, skilt från pluginens egna anrop, och när anrop för klienter har använt sin del av en tick hoppas ytterligare anrop i den ticken över. `params` är begärans `params` som JSON-text, tom när den inte har några, och det som funktionen returnerar är resultatet, som JSON-text, tom för `null`. Ett misslyckande med `String` svarar fel -32603 med texten som felets `data`, avkortad till högst 1 KiB vid en teckengräns. Ett misslyckande med `AbiError` svarar samma fel utan `data`. Inget av dem räknas som en krasch.

Den här klockan svarar på `plugin:clock/tick` med serverns tick:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{plugin, rpc_method}

@plugin(id: "clock", name: "Clock", version: "1.0.0")
pub struct Clock {
    tick: Tick
}

@rpc_method("tick", description: "The server's tick")
pub fn tick(ctx: GlobalCtx, params: String) -> String ! String {
    if not params.is_empty() and params != "[]" { fail String("tick takes no params") }
    return match ctx.server_tick() {
        ok(t) => "{t}",
        err(e) => fail "server_tick failed: {e.name()}",
    }
}
```

En klient skickar `{"jsonrpc":"2.0","id":1,"method":"plugin:clock/tick"}` och får `{"jsonrpc":"2.0","id":1,"result":1234}`.

En panik, ett budgetstopp, ett överhoppat anrop eller ett resultat som inte är JSON svarar -32603 utan `data`, med detaljerna i loggen. En panik eller ett budgetstopp skriver också en kraschrapport och räknas som en krasch, som i varje anrop, så en metod bör misslyckas med en `String` vid felaktiga `params` i stället för att få panik: en klient som fortsätter att skicka en begäran som orsakar panik får pluginen inaktiverad. Pluginmetoder svarar först när servern har startat, som vanillas gör. En metod försvinner när dess plugin inaktiveras eller laddas ur, och ett anrop till den svarar då -32601, method not found. En live-omladdning kastar den gamla versionens metoder och den nya versionen registrerar sina egna; när omladdningen misslyckas behåller den gamla versionen dem.

`calcite:plugins` listar varje plugins metoder med deras beskrivningar. `rpc.discover` listar dem inte, så dess dokument förblir vanillas. En plugins metodanrop har en egen rad, `rpc`, i dess tidtagningar. En inspelning behåller begärandena med serverns andra indata, så en uppspelning kör varje metod igen.

## Anrop {#calls}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `service_export(name, version)` | Exporterar en tjänst och returnerar dess handtag. Global instans, medan pluginen laddas. | `bad_argument` för ett namn eller en version som inte är giltig, `conflict` när pluginen redan exporterar det namnet. `denied` för en live-export under inspelning eller uppspelning. `budget_exceeded` vid gränsen för tjänster eller handtag. |
| `plugin_services(plugin)` | Visar en aktiv plugins tjänster i exportordning. Läsningen hämtar inget handtag och registrerar inga versionskrav. Vid omladdning visas de gamla tjänsterna tills den nya versionen tar över. Ett par `name version` per rad, utan byggmetadata. Tomt om pluginen inte exporterar några tjänster. `ServiceList` i `calcite.plugins` läser den. Region, global instans och nätverkstråd. | `bad_argument` vid ogiltigt ID, `not_found` om pluginen inte är aktiv. |
| `service_lookup(plugin, name, version)` | Hittar en annan plugins tjänst vars version uppfyller ett krav, som `^1.2`, och returnerar dess handtag. Region, global instans och nätverkstråd. | `not_found` när pluginen inte är laddad eller inte exporterar någon sådan tjänst, `bad_argument` för ett felformat id, namn eller krav. |
| `service_call(service, function, input)` | Anropar en funktion i en tjänst, via dess index, i anroparens omfång, och returnerar dess resultat. Tjänsten definierar vad `input` och resultatet håller. Region, global instans och nätverkstråd. | Statusarna nedan. |
| `rpc_register(name, description)` | Registrerar en RPC-metod för hantering, `plugin:<id>/<name>`, och returnerar dess handtag. Global instans, medan pluginen laddas. | `bad_argument` för ett namn som inte är 1 till 64 av `a-z`, `0-9`, `_`, `-`, `.` och `/`, eller börjar eller slutar med `/`, eller en beskrivning över 256 byte; `conflict` när pluginen redan registrerat det namnet; `missing_capability` utan `management_rpc`. |

Vad `service_call` misslyckas med:

| Status | När |
| --- | --- |
| `stale_handle` | Tjänstens plugin har inaktiverats eller laddats ur sedan uppslaget, eller en live-omladdning satte in en version av den som inte exporterar tjänsten i en version som varje uppslag av den godtar. |
| `denied` | Tjänsten är anroparens egen, dess plugin körs redan i den här anropskedjan eller körs i en annan körmiljö än native eller WebAssembly, kedjan är 4 anrop djup, eller en `"mob_ai"`-anropare får inte anropa den här tjänsten. |
| `service_failed` | Tjänsten fick panik, fångades eller svarade med mer än 1 MiB, eller dess egen budget tog slut: anroparen hade mer kvar, och tjänsten stoppades på sin budget eller slutade mer än 2 ms efter den (18 ms för en WebAssembly-tjänst på Windows). Inget den gjorde står kvar. Var och en av dessa räknar en krasch mot tjänsten, utom ett svar över 1 MiB, som inte räknar någon. |
| `budget_exceeded` | Anroparen hade inget kvar utöver sin reserv på 1 ms tid eller bränsle när anropet startade, ett tidigare anrop i samma yttersta anrop förbrukade den dirigerade budgeten, tjänsten stoppades vid taket som anroparens tid eller bränsle satte eller slutade efter det, en tjänst på sin egen budget slutade upp till 2 ms efter den, eller det som tjänsten ändrade skulle ta anroparens köade ändringar förbi sin gräns. Inget som tjänsten gjorde står kvar. Tjänsten bär skulden bara när den slutade mer än 2 ms efter sitt tak (18 ms för en WebAssembly-tjänst på Windows). |
| `bad_argument` | `input` är över 1 MiB. |
| Tjänstens egen status | Tjänsten misslyckades med en negativ status, som anroparen får oförändrad. Inget den gjorde står kvar. |

Referens: [service](api/service.md), [rpc](api/rpc.md).
