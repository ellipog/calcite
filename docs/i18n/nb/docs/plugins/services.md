---
title: Tjenester
description: Eksporter funksjoner med navn og versjon som andre plugins kan kalle, og legg til metoder på administrasjonsserveren.
---

# Tjenester

En tjeneste er en samling funksjoner som en plugin eksporterer slik at andre plugins kan kalle dem. Begge sider kan bruke enten native kode eller WebAssembly. Ved innlasting eksporterer pluginen tjenesten med navn og semantisk versjon. En annen plugin slår den opp med leverandørens plugin-ID, navnet og et versjonskrav, og kaller så funksjonene etter indeks. Kallene sender og mottar byte. De typede tjenestene i SDK-et gjør bytene om til en struktur med argumenter og et svar.

Kallene krever funksjonen `services` og rettigheten `messaging`, som innvilges på forespørsel.

## Typede tjenester {#typed-services}

Funksjonene til en typet tjeneste deklareres én gang, hver som en struktur med argumentene sine. Både leverandøren og pluginene som kaller tjenesten, har en kopi av deklarasjonene de bruker. SDK-et lager koden som konverterer argumenter og svar til byte og velger hvilken funksjon som skal kalles.

- Sett `@service_fn(service:, version:, index:, answer:)` på funksjonens argumentstruktur. `service` er navnet på tjenesten, `version` er versjonen av tjenesten deklarasjonen kommer fra, `index` er funksjonsnummeret i tjenesten og `answer` er navnet på svartypen. Det kan være `String`, en talltype, `bool` eller en `@nbt`-struktur. Legg lister, nøkkelverditabeller og valgfrie svar i en `@nbt`-struktur. Utelat `answer` hvis funksjonen ikke returnerer noe. Strukturen får `lookup(ctx, plugin)`, som finner tjenesten i pluginen med angitt ID i en hvilken som helst versjon med samme hovedversjon som deklarasjonen, og `call(ctx, service)`, som kaller funksjonen med feltene i strukturen som argumenter og returnerer svaret.
- Sett `@export_fn` på funksjonen som implementerer tjenestefunksjonen. Bruk `fn(ctx, args: T) -> A` eller `fn(ctx, caller: String, args: T) -> A` for også å få ID-en til pluginen som kaller. Her er `T` en `@service_fn`-struktur og `A` svaret. Utelat resultatet når funksjonen ikke svarer med noe. Konteksten er den samme som kallet kom fra, altså `RegionCtx`, `GlobalCtx` eller `NetCtx`. Funksjonen kan feile med `AbiError`. Hvis resultatet avviker fra svaret som er deklarert i `T`, feiler bygget.
- Sett `@export_service(name:, version:)` på en struktur som lister opp funksjonene i tjenesten som felt. Hvert felt er delen som hører til en `@export_fn`, altså en struktur med funksjonsnavnet i UpperCamelCase, for eksempel `ServeDeposit` for `serve_deposit`. I `@plugin`-strukturen oppgir du `@export_service`-strukturen i stedet for funksjonene enkeltvis. Hvis pluginen ikke angir delen et annet sted, feiler bygget når en `@export_fn` mangler i alle `@export_service`-strukturer. Kall går til funksjonen med angitt indeks uansett rekkefølgen på feltene.

Hvis to funksjoner har samme indeks i en tjeneste, eller en funksjons `@service_fn` tilhører en annen tjeneste eller hovedversjon, lastes ikke pluginen inn. Loggen viser hvilken som er feil.

Denne banken eksporterer en tjeneste med to funksjoner, `deposit` som bare butikken får bruke, og `balance`.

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

Butikken kopierer deklarasjonen den bruker og setter inn 5 mynter når en spiller kjører `/sell`.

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

### Versjoner {#versions}

Versjonen av en typet tjeneste i både `@service_fn` og `@export_service` er en utgitt versjon med tre tall, for eksempel `1.2.0`. Oppslag etter hovedversjon finner ingen forhåndsversjoner. `lookup` ber om hovedversjonen fra deklarasjonen. En plugin bygget for én underversjon kan dermed kalle en tjeneste med en hvilken som helst underversjon av samme hovedversjon. Innenfor en hovedversjon skal alle endringer fungere begge veier.

- Leverandøren ignorerer ukjente felt. Et felt lagt til av en nyere klient behandles dermed av en eldre leverandør som om det aldri ble sendt.
- Et manglende felt får standardverdien eller `none` hvis feltet er valgfritt. Dermed leser en nyere leverandør et kall fra en eldre klient med standardverdien i det nye feltet. Et felt uten noen av delene må være med, ellers gir kallet `bad_argument`.
- Et felt som legges til i en underversjon, må derfor ha en standardverdi eller være valgfritt.
- En funksjon som legges til i en underversjon, får sin egen indeks. En eldre leverandør svarer med `not_found` ved kall til den.

Andre endringer bryter kompatibiliteten og krever en ny hovedversjon. Det gjelder fjerning av felt, endring av feltnavn eller felttype, nye felt uten standardverdi, å gjøre valgfrie felt obligatoriske, endring av funksjonsindeks eller svartype og fjerning av funksjoner. En plugin eksporterer hvert tjenestenavn i én versjon. Når den nye hovedversjonen eksporteres, får klienter bygget for den gamle hovedversjonen `not_found` fra `lookup`.

### Svar og feil {#answers-and-errors}

Argumentene sendes som én sammensatt NBT-verdi med feltnavnene som nøkler. Svaret er én NBT-tagg. Begge bruker samme NBT-format som ABI-et med taggtypen fulgt av verdien uten navn. Hver verdi sendes med taggen som svarer til typen, for eksempel int for `i32`, byte for `bool`, liste for `List` og en sammensatt verdi for en `@nbt`-struktur. Verdien leses fra denne taggen eller fra en smalere type hvis det kan gjøres uten tap. `i16`, `i32` og `i64` kan leses fra et smalere heltall, for eksempel en byte, og `f64` fra en float. Andre tagger regnes som en annen type. En funksjon uten svar sender ingen byte. En plugin skrevet i et annet språk kan kalle eller levere en typet tjeneste med de samme bytene via `service_call` og egne `service`-kall.

Et typet kall kan feile med statusene for `service_call` [nedenfor](#calls) og med følgende statuser.

| Status | Når |
| --- | --- |
| `not_found` | Fra `lookup` hvis pluginen ikke er lastet inn eller ikke eksporterer en tjeneste med dette navnet i hovedversjonen fra deklarasjonen. Fra `call` hvis leverandøren mangler funksjonen med denne indeksen, for eksempel en som ble lagt til i en senere underversjon. |
| `bad_argument` | Leverandøren kunne ikke lese argumentene i henhold til deklarasjonen. Dataene er ikke nøyaktig én sammensatt verdi uten etterfølgende byte, et felt uten standardverdi mangler eller et felt har feil type. Funksjonen kjørte ikke. |
| `bad_layout` | Svaret er ikke nøyaktig én tagg av typen som er deklarert hos klienten, eller svaret er ikke tomt der ingen svartype er oppgitt. Funksjonen kjørte. Endringene beholdes med mindre klientens eget kall feiler. |
| Funksjonens status | Funksjonen ga en `AbiError`. Klienten får statusen uendret. Alle endringene forkastes. |

## Eksport {#exporting}

Både for `@export_fn` og `@export_service` må en håndterer som deklarerer `RegionCtx`, `GlobalCtx` eller `NetCtx`, bare kalles fra samme virkeområde. Den som lager tjenesten, må fortelle brukerne hvilket virkeområde de skal bruke. SDK-et avviser ikke avviket før håndtereren kalles, men hosten kontrollerer fortsatt hver operasjon mot det faktiske virkeområdet til den som kaller.

Du kan også sette `@export_service(name:, version:)` på en funksjon som tar imot og returnerer byte, `fn(ctx, caller: String, input: List<u8>) -> List<u8>`, og som kan feile med `AbiError`. Tjenesten eksporteres ved innlasting av pluginen. For hvert kall kjører funksjonen i virkeområdet til den som kaller, med ID-en til pluginen som gjorde kallet i `caller` og argumentene i `input`. Returverdien blir resultatet av kallet. Standardverdien for `version` er `1.0.0`. Hvis tjenesten ikke trenger å vite hvem som kaller, kan den utelate `caller` og bruke `fn(ctx, input: List<u8>) -> List<u8>`.

Alle innlastede plugins kan slå opp og kalle en tjeneste. Hosten angir `caller`, så en plugin kan ikke utgi seg for å være en annen. En tjeneste som handler på vegne av en annen plugin eller stoler på dataene den mottar, bør først sjekke `caller` og avvise ukjente plugins.

For en tjeneste som trenger inndata som ikke tas opp, bruker du `@export_service("live:bank", version: "1.2.0")` eller sender `live:bank` til `service_export`. Bare eksporten bruker `live:`. Bruk `bank` i `@service_fn` og `service_lookup`. Å eksportere både `bank` og `live:bank` fra samme plugin gir `conflict`. Å slå opp `live:bank` gir `bad_argument`. Hosten avviser live-eksporter når `record-inputs` er på eller under avspilling.

En plugin kan eksportere opptil 256 tjenester. Det offentlige navnet er 1–128 byte, uten `live:`. Bruk små bokstaver `a-z`, `0-9`, `_` og `-` i ikke-tomme deler skilt med punktum. Den eksporterte versjonen kan være på høyst 128 byte og oppslagskravet på høyst 256 byte.

Denne banken holder oversikt over antallet mynter og eksporterer en innskuddstjeneste bare for butikken. Den legger til mynter og svarer med den nye saldoen som tekst.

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

Et kall til en eksportert tjeneste kommer som et `service`-kall med tjenestens handle som mål. Inndataene begynner med funksjonsindeksen som 4 byte i little-endian-format. Så kommer ID-en til pluginen som gjorde kallet, med lengden i én byte etterfulgt av så mange byte, og til slutt argumentene. `service_input` fra `calcite.kit` deler dette opp i `function`, `caller` og `args`. Med `@export_service` på en funksjon får tjenesten én funksjon med indeks 0 og svarer med `not_found` for alle andre indekser. En plugin som selv håndterer `service`-kall, kan gi en tjeneste flere funksjoner, slik `@export_service` på en struktur gjør.

## Kall til tjenester {#calling}

Slå opp tjenesten når pluginen lastes. Følg senere endringer med `@on("service_change")` sammen med `GlobalCtx`, `events` og `messaging`. Sjekk både `plugin` og `name`. Varselet beskriver en registrering og gir ikke noe handle. Kall `service_lookup` med versjonskravet ditt for å finne gjeldende tjeneste.

Bruk `ServiceChange.read(e)` fra `calcite.services` for å hente leverandør, navn, versjon og årsak. Sjekk med `matches` før du kaller `lookup`. Ved omlasting søker `lookup` i de nye registreringene selv når du får beskjed om at den gamle er fjernet. Hvis tilbyderen ikke lenger tilbyr samme navn eller versjonen ikke passer, får du `not_found`. Håndter dette slik at tjeneren ikke teller det som en feil.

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

`service_lookup` finner tjenesten, og `service_call` kaller en av funksjonene. Typede kall bruker de samme funksjonene internt. Denne butikken setter inn 5 mynter i banken ovenfor når en spiller kjører `/sell`.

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

Tjenesten kjører som en del av kallet som startet den, i samme virkeområde. Når det ytterste kallet lykkes, beholdes også alle endringene fra tjenestene det brukte. Ved feil eller krasj angres alt, inkludert tjenestenes dataskriving, meldinger, oppgaver og spillerendringer. Innenfor ett ytre kall kan en tjeneste lese det et tidligere kall til den skrev. Meldinger fra kallet og tjenestene sendes i samme rekkefølge som de ble opprettet. Sender en plugin en melding før den kaller en tjeneste som sender en ny melding, leveres pluginens egen melding først.

Ved angreoperasjonen tilbakestilles det kallet ba hosten om å gjøre. Tjenestepluginens minne, logglinjer, uttak fra strømmen av tilfeldige tall og måledata beholdes. Hvis en tjeneste holder tilstand i minnet, bør den beregne tilstanden fra lagrede data i stedet for å telle kall. Da blir tilstanden riktig også når et kall angres.

Før opp eksporterte navn i `service_undo = ["bank"]` i `plugin.toml` for å motta `CALL_KIND_SERVICE_UNDO` én gang per kjøring som angres. Når det ytterste kallet er ferdig, sender hosten varselet i samme virkeområde med opprinnelig handle og inndata. Varselet kan ikke videresende kall til andre tjenester.

En tjeneste som feiler eller krasjer, får angret sitt eget arbeid og alt den kalte. Den som kalte tjenesten, får statusen og fortsetter. En kjørefeil belastes alltid tjenesten der den oppsto. Nok slike feil deaktiverer pluginen som for andre plugins. En WebAssembly-tjeneste som utløser en felle, får en [ny instans](capabilities-and-budgets.md#faults) ved neste kall. Ber pluginen om `hold_tick`, startes den på nytt i stedet. Når pluginen er deaktivert, gir kallene `stale_handle`.

En spillerendring som tjenesten gjør, for eksempel et prefiks, tilhører tjenestepluginen. Den kan oppheve endringen, og endringen forsvinner når den deaktiveres.

En plugin kan ikke kalle egne tjenester eller en plugin som allerede kjører i kallkjeden, heller ikke en som startet et tidligere kall i kjeden. Kjeden kan være høyst 4 kall dyp.

Ved [ny innlasting under drift](reloading.md#services) beholder tjenesten handlet hvis pluginen eksporterer tjenesten på nytt med en versjon som oppfyller alle kravene som ble brukt ved oppslag. Da fortsetter kallene til den nye versjonen. Ellers blir handlet ugyldig.

Hvis en plugin eier en ressurs så lenge prosessen kjører, setter du `reloadable = false` på øverste nivå i `plugin.toml`. Standardverdien er `true`. Hvis én av versjonene setter den til `false`, krever utskifting av pluginen en omstart. Den aktive [leverandøren for lokale identiteter](providers.md#authentication) krever alltid omstart.

I `plugin.toml` fører du opp eksporterte navn i `query_services = ["lookup"]` for å tillate kall fra `mob_ai` i `sense` og `act`. Spørringer kan lese og returnere byte. Endringer i hosten, trekking av tilfeldige tall, nestede kall og ordrer til mobs gir `wrong_phase`. WASM bruker en engangsinstans med registreringene fra innlastingen og uten det aktive gjesteminnet. Klarert native kode må ikke endre varig tilstand utenfor hostens ABI. Ved avspilling returneres den registrerte statusen og bytene uten å kjøre tjenesten, også ved avvisninger på grunn av budsjettet og forsinkede resultater.

En eksportert tjeneste som er oppført i `act_services = ["write"]`, kan også kalles fra `act` i `mob_ai`, men ikke fra `sense`. Tjenesten kan lese via spørrings-API-et, skrive eller slette poster som tilhører dens egen plugin og legge ordrer i kø for moben som handler. Den kan ikke endre verden direkte, kalle andre tjenester, trekke tilfeldige tall eller utføre ekstern I/O. Endringer i postene og ordrer trer først i kraft når `act` lykkes. Ved feil eller oppbrukt budsjett forkastes begge deler. Ved avspilling returneres den registrerte statusen og bytene, og de registrerte endringene klargjøres uten å kjøre tjenesten på nytt. Gjestens globale variabler og heapminne inngår ikke i transaksjonen.

## Tidsbruk {#time}

Hvert tjenestekall får hele tjenestens eget tick-budsjett, `tick_ms`, uavhengig av tiden tjenestepluginen bruker på egne kall i samme tick. Hvis tjenesten overskrider budsjettet, regnes det som en kjørefeil som for andre kall.

Kallet belaster også tiden til den som kaller. Grensen er den laveste av tjenestens eget budsjett og det som er igjen hos den som kaller, minus 1 ms, målt i både tid og drivstoff. Den siste millisekunden er en reserve som kan brukes når kallet returnerer. En WebAssembly-klient har drivstoffet som gjenstår i dens eget kall. Hvis ingenting gjenstår utover reserven, starter ikke kallet.

Tjenesten stoppes ved grensen. En native tjeneste stopper når drivstoffet tar slutt. En WebAssembly-tjeneste stopper når drivstoffet eller tiden tar slutt og får en ny instans ved neste kall. Hvis et kall stoppes ved grensen eller fullføres etter den, angres det og den som kalte, får statusen `budget_exceeded`. Hvis grensen var tjenestens eget budsjett fordi den som kalte hadde mer igjen, gir stopp ved grensen eller avslutning mer enn 2 ms etter grensen i stedet `service_failed`. Dermed kan den som kaller, skille mellom eget og tjenestens budsjett. En WebAssembly-klient utløser ingen felle. Når et kall bruker opp det videresendte budsjettet, returnerer alle senere tjenestekall innenfor samme ytterste kall `budget_exceeded` uten å starte, uansett dybde.

Den som kaller, belastes høyst for tiden fram til grensen og har fortsatt reserven etter et stoppet eller forsinket kall. Hvis den deretter overskrider eget budsjett, regnes det som en kjørefeil som vanlig. Ingen belastes med feil for et kall som stopper ved grensen eller avsluttes inntil 2 ms etter den (18 ms for en WebAssembly-tjeneste på Windows). Ved lengre forsinkelse belastes tjenesten med feilen, selv om den er innenfor eget budsjett. En native tjeneste som sover, stoppes for eksempel ikke av drivstoffgrensen. Ved kjørefeil belastes tjenesten selv for hele tiden, inkludert rapporten. Verken medgått tid eller CPU-tid belastes den som kalte.

En tjeneste betaler på samme måte for tjenestene den kaller. Tiden deres teller som dens egen, så hvert nivå i en kjede får mindre tid og beholder sin egen reserve på 1 ms. Ticken venter likevel til tjenesten stopper, også etter grensen. Drivstoff teller løkkerunder og kall, ikke tid. Jo tregere den native koden kjører for samme mengde drivstoff, desto senere stopper tjenesten. En tjeneste som venter, for eksempel i en hvilefunksjon, stoppes først når den returnerer. En WebAssembly-tjeneste stoppes også på tid, innen omtrent 1 ms etter grensen eller omtrent 16 ms på Windows, der systemklokken går i trinn på 15,6 ms.

Et opptak lagrer utfallet av tidskontrollen for hvert kall, og avspilling bruker samme avgjørelse uansett faktisk tidsbruk. Tjenesten kjører med det registrerte drivstoffet under avspilling, uavhengig av egen klokke. Den som kaller, belastes ikke med mer tid enn i opptaket.

## RPC-metoder for administrasjon {#management-rpc-methods}

En plugin kan også legge til metoder i JSON-RPC-API-et til administrasjonsserveren. Klientene kaller dem med administrasjonshemmeligheten. Navnet er `plugin:<id>/<name>` med pluginens ID, slik at metoden ikke kan ta et navn fra en annen plugin eller fra vanilla. Registrering krever funksjonen og rettigheten `management_rpc`. Med `require-trusted-plugins=true` gis ikke rettigheten automatisk på forespørsel. Da må operatøren gi pluginen tillit i `trusted-plugins` eller tildele rettigheten i `plugins/capabilities.toml`.

```toml
[plugins.clock]
grant = ["management_rpc"]
```

Sett `@rpc_method(name, description:)` på `fn(ctx: GlobalCtx, params: String) -> String`, som også kan feile med `String` eller `AbiError`. Metoden registreres når pluginen lastes inn. Uten rettigheten feiler innlastingen. Hvert kall kjører funksjonen på servertråden i det globale virkeområdet med pluginens klientbudsjett, som en spillerkommando. Kallet har tick-budsjettet for seg selv uavhengig av pluginens egne kall. Når klientkallene har brukt sin del av en tick, hoppes resten av kallene i den ticken over. `params` er forespørselens `params` som JSON-tekst eller tom hvis feltet mangler. Returverdien er resultatet som JSON-tekst, med tom tekst for `null`. En feil av typen `String` gir feil −32603 med teksten i feilens `data`, avkortet til høyst 1 KiB ved en tegngrense. En feil av typen `AbiError` gir samme feil uten `data`. Ingen av delene teller som kjørefeil.

Denne klokken svarer på `plugin:clock/tick` med serverens tick.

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

En klient sender `{"jsonrpc":"2.0","id":1,"method":"plugin:clock/tick"}` og får `{"jsonrpc":"2.0","id":1,"result":1234}`.

Panikk, budsjettstopp, overhoppede kall og resultater som ikke er JSON, gir −32603 uten `data`. Detaljene står i loggen. Panikk og budsjettstopp gir også en krasjrapport og teller som kjørefeil som ved andre kall. Metoden bør derfor feile med en `String` ved ugyldige `params`. Hvis en klient gjentar en forespørsel som utløser panikk, deaktiveres pluginen. Pluginmetoder svarer først når serveren har startet, som i vanilla. Når pluginen deaktiveres eller lastes ut, fjernes metoden og senere kall gir −32601 for ukjent metode. Ved ny innlasting under drift fjernes metodene til den gamle versjonen, og den nye registrerer sine egne. Hvis innlastingen mislykkes, beholder den gamle versjonen metodene.

`calcite:plugins` viser metodene til hver plugin med beskrivelser. `rpc.discover` utelater dem for å beholde vanilla-dokumentet uendret. Metodekallene har sin egen rad, `rpc`, i tidsmålingene til pluginen. Opptak lagrer forespørslene sammen med serverens øvrige inndata, så avspilling kjører hver metode på nytt.

## Kall {#calls}

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `service_export(name, version)` | Eksporterer en tjeneste og returnerer handlet. Global instans mens pluginen lastes inn. | `bad_argument` ved ugyldig navn eller versjon, `conflict` hvis pluginen allerede eksporterer navnet. `denied` ved en live-eksport under opptak eller avspilling. `budget_exceeded` når tjeneste- eller handlegrensen er nådd. |
| `plugin_services(plugin)` | Viser tjenestene til en aktiv plugin i eksportrekkefølge. Lesingen henter ikke noe handle og registrerer ingen versjonskrav. Under ny innlasting vises de gamle tjenestene til den nye versjonen tar over. Ett par `name version` per linje, uten byggmetadata. Tom hvis pluginen ikke eksporterer tjenester. `ServiceList` i `calcite.plugins` leser den. Region, global instans og nettverkstråd. | `bad_argument` ved ugyldig ID, `not_found` hvis pluginen ikke er aktiv. |
| `service_lookup(plugin, name, version)` | Finner en annen plugins tjeneste med en versjon som oppfyller et krav som `^1.2`, og returnerer handlet. Region, global instans og nettverkstråd. | `not_found` hvis pluginen ikke er lastet inn eller ikke eksporterer en slik tjeneste, `bad_argument` ved ugyldig ID, navn eller krav. |
| `service_call(service, function, input)` | Kaller en funksjon etter indeks i tjenesten i samme virkeområde som den som kaller, og returnerer resultatet. Tjenesten definerer innholdet i `input` og resultatet. Region, global instans og nettverkstråd. | Statusene nedenfor. |
| `rpc_register(name, description)` | Registrerer en RPC-metode for administrasjon, `plugin:<id>/<name>`, og returnerer handlet. Global instans mens pluginen lastes inn. | `bad_argument` hvis navnet ikke består av 1–64 tegn blant `a-z`, `0-9`, `_`, `-`, `.` og `/`, begynner eller slutter med `/` eller beskrivelsen er over 256 byte. `conflict` hvis pluginen allerede har registrert navnet. `missing_capability` uten `management_rpc`. |

Mulige feil fra `service_call`

| Status | Når |
| --- | --- |
| `stale_handle` | Tjenestepluginen ble deaktivert eller lastet ut etter oppslaget, eller den nye versjonen etter innlasting under drift eksporterer ikke tjenesten i en versjon som alle oppslag godtar. |
| `denied` | Tjenesten tilhører den som kaller, pluginen kjører allerede i samme kallkjede eller bruker et annet kjøremiljø enn native eller WebAssembly, kjeden er 4 kall dyp eller en `"mob_ai"`-klient mangler tilgang til tjenesten. |
| `service_failed` | Tjenesten utløste panikk eller en felle, svarte med mer enn 1 MiB eller brukte opp sitt eget budsjett. I siste tilfelle hadde den som kalte, mer tid igjen, og tjenesten ble stoppet ved budsjettgrensen eller avsluttet mer enn 2 ms etter den (18 ms for en WebAssembly-tjeneste på Windows). Alle endringene forkastes. Hvert tilfelle regnes som en kjørefeil for tjenesten, unntatt et svar på over 1 MiB. |
| `budget_exceeded` | Den som kalte, hadde ingen tid eller drivstoff igjen utover reserven på 1 ms ved start, et tidligere kall i samme ytterste kall brukte opp det videresendte budsjettet, tjenesten stoppet ved eller fullførte etter grensen for tiden eller drivstoffet til den som kalte, en tjeneste på eget budsjett avsluttet inntil 2 ms etter grensen, eller endringene ville overskredet grensen for endringer i kø hos den som kalte. Alle tjenestens endringer forkastes. Tjenesten belastes bare med en kjørefeil hvis den avsluttet mer enn 2 ms etter grensen (18 ms for en WebAssembly-tjeneste på Windows). |
| `bad_argument` | `input` er større enn 1 MiB. |
| Tjenestens egen status | Tjenesten ga en negativ status, og den som kalte, får den uendret. Alle endringene forkastes. |

Se [tjenester](api/service.md) og [RPC](api/rpc.md).
