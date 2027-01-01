---
title: Usługi
description: Jak udostępniać funkcje innym wtyczkom pod określoną nazwą i w określonej wersji oraz dodawać metody do serwera zarządzania.
---

# Usługi

Usługa to zestaw funkcji, które jedna wtyczka udostępnia innym. Każda z tych wtyczek może działać natywnie lub w WebAssembly. Podczas ładowania wtyczka eksportuje usługę, podając jej nazwę i numer wersji zgodny z zasadami wersjonowania semantycznego. Inna wtyczka wyszukuje usługę według identyfikatora wtyczki eksportującej, nazwy usługi i wymagań dotyczących wersji, a następnie wywołuje funkcje według indeksu. Każde wywołanie przyjmuje i zwraca ciąg bajtów. W usługach typowanych SDK przekształca te bajty w strukturę argumentów i odpowiedź określonego typu.

Wywołania wymagają funkcji `services` i uprawnienia `messaging`, które wtyczka otrzymuje na żądanie.

## Usługi typowane {#typed-services}

Każdą funkcję usługi typowanej deklarujesz raz, w postaci struktury jej argumentów. Wtyczka eksportująca usługę i wtyczki, które z niej korzystają, przechowują własne kopie potrzebnych deklaracji. SDK generuje kod, który zamienia argumenty i odpowiedź na bajty oraz kieruje wywołanie do odpowiedniej funkcji.

- Oznacz strukturę argumentów funkcji atrybutem `@service_fn(service:, version:, index:, answer:)`. Parametr `service` określa nazwę usługi, `version` wskazuje wersję usługi, z której pochodzi deklaracja, `index` to numer funkcji w usłudze, a `answer` to nazwa typu odpowiedzi. Może to być `String`, typ liczbowy, `bool` lub struktura `@nbt`. Listę, mapę lub odpowiedź opcjonalną umieść w strukturze `@nbt`. Jeśli funkcja nic nie zwraca, pomiń `answer`. Struktura zyskuje dwie metody. Metoda `lookup(ctx, plugin)` wyszukuje we wtyczce o podanym identyfikatorze usługę w dowolnej wersji zgodnej z wersją główną z deklaracji. Metoda `call(ctx, service)` wywołuje funkcję, przekazując pola struktury jako argumenty, i zwraca odpowiedź.
- Oznacz implementację funkcji atrybutem `@export_fn`. Użyj sygnatury `fn(ctx, args: T) -> A` lub, jeśli chcesz znać identyfikator wtyczki wywołującej, `fn(ctx, caller: String, args: T) -> A`. Typ `T` to struktura `@service_fn`, a `A` to typ odpowiedzi. Jeśli funkcja nic nie zwraca, pomiń typ wyniku. Kontekst musi odpowiadać temu, z którego pochodzi wywołanie. Może to być `RegionCtx`, `GlobalCtx` lub `NetCtx`. Funkcja może zakończyć się błędem `AbiError`. Jeśli typ wyniku nie zgadza się z typem odpowiedzi zadeklarowanym w `T`, kompilacja się nie powiedzie.
- Oznacz atrybutem `@export_service(name:, version:)` strukturę, której pola odpowiadają funkcjom usługi. Typem każdego pola jest komponent funkcji oznaczonej `@export_fn`, czyli struktura o nazwie utworzonej z nazwy funkcji zgodnie z konwencją UpperCamelCase, np. `ServeDeposit` dla `serve_deposit`. W strukturze `@plugin` umieść strukturę `@export_service` zamiast poszczególnych funkcji. Jeśli funkcja `@export_fn` nie występuje w żadnej strukturze `@export_service` i wtyczka nie wskazuje jej komponentu w innym miejscu, kompilacja się nie powiedzie. O tym, do której funkcji trafi wywołanie, decyduje indeks, niezależnie od kolejności pól.

Jeśli dwie funkcje usługi mają ten sam indeks albo deklaracja `@service_fn` którejś funkcji dotyczy innej usługi lub innej wersji głównej, wtyczka się nie załaduje. Przyczynę znajdziesz w dzienniku.

W tym przykładzie bank eksportuje usługę z dwiema funkcjami. Tylko sklep może wpłacać monety za pomocą `deposit`, a saldo sprawdzisz za pomocą `balance`.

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

Sklep korzysta z kopii deklaracji wywoływanej funkcji. Gdy gracz wpisze `/sell`, sklep wpłaca 5 monet.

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

### Wersje {#versions}

Zarówno w `@service_fn`, jak i w `@export_service` podaj numer wersji wydanej w postaci trzech liczb, np. `1.2.0`. Wyszukiwanie według wersji głównej pomija wersje przedpremierowe. Metoda `lookup` szuka wersji głównej z deklaracji. Dzięki temu wtyczka skompilowana z jedną wersją poboczną usługi może korzystać z dowolnej wersji pobocznej w ramach tej samej wersji głównej. Poniższe zasady zapewniają zgodność w obu kierunkach.

- Wtyczka eksportująca usługę ignoruje nieznane pola. Jeśli nowsza wtyczka wywołująca doda pole, starsza wtyczka eksportująca potraktuje wywołanie tak, jakby tego pola nie wysłano.
- Brakujące pole przyjmuje wartość domyślną lub `none`, jeśli jest opcjonalne. Gdy starsza wtyczka wywoła nowszą usługę, dodane pole otrzyma więc wartość domyślną. Pole wymagane bez wartości domyślnej musi być obecne, inaczej wywołanie zwróci `bad_argument`.
- Jeśli dodajesz pole w nowej wersji pobocznej, nadaj mu wartość domyślną lub oznacz je jako opcjonalne.
- Funkcji dodanej w nowej wersji pobocznej przypisz osobny indeks. Starsza wtyczka eksportująca usługę odpowie na jej wywołanie kodem `not_found`.

Pozostałe zmiany powodują utratę zgodności z wtyczkami wywołującymi i wymagają nowej wersji głównej. Dotyczy to usunięcia pola, zmiany jego nazwy lub typu, dodania pola bez wartości domyślnej, zmiany pola opcjonalnego na wymagane, zmiany indeksu funkcji lub typu jej odpowiedzi oraz usunięcia funkcji. Pod daną nazwą wtyczka eksportuje tylko jedną wersję usługi. Gdy udostępni nową wersję główną, wtyczki skompilowane z poprzednią wersją otrzymają `not_found` z metody `lookup`.

### Odpowiedzi i błędy {#answers-and-errors}

Wszystkie argumenty trafiają do jednego znacznika NBT typu compound. Kluczem każdego pola jest jego nazwa. Odpowiedź to pojedynczy znacznik NBT. W obu przypadkach obowiązuje format NBT z ABI, czyli rodzaj znacznika, a po nim wartość, bez nazwy. Typ wartości określa rodzaj znacznika, np. int dla `i32`, byte dla `bool`, list dla `List` i compound dla struktury `@nbt`. Wartość możesz odczytać z takiego samego znacznika lub z węższego, jeśli nie grozi to utratą danych. Typy `i16`, `i32` i `i64` można odczytać z węższego typu całkowitego, np. byte, a `f64` z typu float. Każdy inny znacznik oznacza niezgodność typów. Funkcja bez wyniku nie wysyła żadnych bajtów. Wtyczka napisana w innym języku może wywoływać lub udostępniać usługę typowaną, przesyłając te same bajty przez `service_call` i obsługując własne wywołania `service`.

Do wywołań typowanych mają zastosowanie kody błędów `service_call` opisane w sekcji [Wywołania](#calls) oraz poniższe reguły.

| Status | Kiedy występuje |
| --- | --- |
| `not_found` | Metoda `lookup` zwraca ten kod, gdy wtyczka nie jest załadowana lub nie eksportuje usługi o podanej nazwie w zadeklarowanej wersji głównej. Metoda `call` zwraca go, gdy pod danym indeksem nie ma funkcji, np. dlatego, że dodano ją w późniejszej wersji pobocznej. |
| `bad_argument` | Wtyczka eksportująca nie mogła odczytać argumentów zgodnie z deklaracją. Dane nie składają się z dokładnie jednego znacznika typu compound, brakuje pola bez wartości domyślnej lub pole ma inny typ. Funkcja nie została uruchomiona. |
| `bad_layout` | Odpowiedź nie jest pojedynczym znacznikiem typu zadeklarowanego przez wtyczkę wywołującą albo zawiera dane, choć nie zadeklarowano wyniku. Funkcja już się wykonała, więc jej zmiany pozostaną w mocy, chyba że nie powiedzie się wywołanie, w ramach którego ją uruchomiono. |
| Status funkcji | Funkcja zakończyła się błędem `AbiError`. Wtyczka wywołująca otrzymuje jego status bez zmian. Wszystkie skutki działania funkcji zostają wycofane. |

## Eksportowanie usług {#exporting}

Zarówno w przypadku `@export_fn`, jak i `@export_service` wywołuj funkcję obsługi tylko z zakresu zgodnego z zadeklarowanym kontekstem `RegionCtx`, `GlobalCtx` lub `NetCtx`. Jako autor usługi poinformuj innych twórców wtyczek, którego zakresu mają użyć. SDK nie odrzuca wywołania przy niezgodności zakresów, ale host sprawdza każdą operację w rzeczywistym zakresie wtyczki wywołującej.

Atrybutem `@export_service(name:, version:)` możesz też oznaczyć funkcję, która przyjmuje i zwraca bajty. Ma ona sygnaturę `fn(ctx, caller: String, input: List<u8>) -> List<u8>` i może zakończyć się błędem `AbiError`. Wtyczka eksportuje usługę podczas ładowania. Przy każdym wywołaniu funkcja działa w zakresie wtyczki wywołującej, otrzymuje jej identyfikator w parametrze `caller` i argumenty w parametrze `input`. Wartość zwrócona przez funkcję staje się wynikiem wywołania. Domyślna wartość `version` to `1.0.0`. Jeśli usługa nie potrzebuje informacji o wtyczce wywołującej, możesz pominąć `caller` i użyć sygnatury `fn(ctx, input: List<u8>) -> List<u8>`.

Każda załadowana wtyczka może wyszukać i wywołać usługę. Wartość `caller` ustala host, więc wtyczka nie może podszyć się pod inną. Jeśli usługa działa w imieniu wtyczki wywołującej lub ufa przekazanym danym, najpierw sprawdź `caller` i odrzuć wywołania z nieznanych wtyczek.

Jeśli usługa wymaga danych wejściowych spoza nagrania, użyj `@export_service("live:bank", version: "1.2.0")` lub przekaż `live:bank` do `service_export`. Przedrostek `live:` stosuj tylko przy eksporcie. Nazwy `bank` używaj w `@service_fn` i `service_lookup`. Próba wyeksportowania zarówno `bank`, jak i `live:bank` z tej samej wtyczki zwraca `conflict`. Wyszukiwanie `live:bank` zwraca `bad_argument`. Host odrzuca eksport takich usług, gdy włączono `record-inputs` lub trwa odtwarzanie nagrania.

Wtyczka może wyeksportować do 256 usług. Nazwa publiczna zajmuje od 1 do 128 bajtów bez przedrostka `live:`. Twórz ją z niepustych segmentów oddzielonych kropkami. Używaj małych liter `a-z`, cyfr `0-9` oraz znaków `_` i `-`. Numer eksportowanej wersji może zajmować do 128 bajtów, a wymagania dotyczące wersji przy wyszukiwaniu do 256 bajtów.

W tym przykładzie bank przechowuje łączną liczbę monet i udostępnia usługę wpłat wyłącznie sklepowi. Usługa dodaje wpłaconą kwotę do salda i zwraca nowe saldo w postaci tekstu.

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

Żądanie skierowane do wyeksportowanej usługi dociera do wtyczki jako wywołanie `service`. Jego celem jest uchwyt usługi. Dane wejściowe zaczynają się od indeksu funkcji zapisanego na 4 bajtach w kolejności little-endian. Następnie na 1 bajcie zapisana jest długość identyfikatora wtyczki wywołującej. Dalej następują bajty tego identyfikatora, a po nich argumenty. Funkcja `service_input` z `calcite.kit` rozdziela te dane na `function`, `caller` i `args`. Gdy oznaczysz funkcję atrybutem `@export_service`, usługa udostępni tylko tę funkcję pod indeksem 0. Dla każdego innego indeksu zwróci `not_found`. Jeśli wtyczka sama obsługuje wywołania `service`, może udostępnić kilka funkcji w jednej usłudze, podobnie jak w przypadku struktury z atrybutem `@export_service`.

## Wywoływanie usług {#calling}

Wyszukaj usługę podczas ładowania wtyczki. Do śledzenia dalszych zmian użyj `@on("service_change")` z `GlobalCtx`, `events` i `messaging`. Sprawdź zarówno `plugin`, jak i `name`. Powiadomienie opisuje rejestrację i nie przekazuje uchwytu. Aby znaleźć aktualną usługę, wywołaj `service_lookup` z wymaganiami dotyczącymi wersji.

Użyj `ServiceChange.read(e)` z `calcite.services`, aby pobrać dostawcę, nazwę, wersję i przyczynę. Przed wywołaniem `lookup` sprawdź zgodność przez `matches`. Przy przeładowaniu `lookup` sprawdza już nową rejestrację, nawet gdy otrzymujesz powiadomienie o usunięciu starej. Jeśli dostawca nie udostępnia już usługi o tej nazwie lub wersja nie spełnia wymagań, wywołanie zwraca `not_found`. Obsłuż ten przypadek, by serwer nie zaliczył go jako błędu.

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

Funkcja `service_lookup` wyszukuje usługę, a `service_call` wywołuje jedną z jej funkcji. Z tych samych operacji korzystają wewnętrznie wywołania typowane. Gdy gracz wpisze `/sell`, sklep z poniższego przykładu wpłaci 5 monet do banku z poprzedniego przykładu.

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

Usługa działa w ramach wywołania, które ją uruchomiło, i w tym samym zakresie. Jej działania stają się częścią tego wywołania. Gdy najbardziej zewnętrzne wywołanie się powiedzie, serwer zatwierdza też zmiany wprowadzone przez wszystkie wywołane po drodze usługi. W razie niepowodzenia lub awarii wycofuje wszystko, łącznie z zapisem danych przez usługi, wiadomościami, zadaniami i zmianami dotyczącymi graczy. W ramach jednego wywołania zewnętrznego usługa widzi dane zapisane przy jej wcześniejszym wywołaniu. Wiadomości trafiają do odbiorców w kolejności wysłania. Jeśli wtyczka wyśle wiadomość, a potem wywoła usługę, która wyśle kolejną, odbiorca najpierw dostanie wiadomość wtyczki.

Wycofanie obejmuje działania zlecone hostowi. Pamięć wtyczki udostępniającej usługę, jej wpisy w dzienniku, stan jej generatora liczb losowych po losowaniach i jej metryki pozostają bez zmian. Jeśli usługa przechowuje stan w pamięci, odtwarzaj go na podstawie zapisanych danych zamiast zliczać wywołania. Dzięki temu stan pozostanie poprawny po wycofaniu wywołania.

Wpisz nazwy eksportowanych usług w `service_undo = ["bank"]` w pliku `plugin.toml`, aby przy każdym wycofanym wywołaniu otrzymać jedno powiadomienie `CALL_KIND_SERVICE_UNDO`. Po zakończeniu najbardziej zewnętrznego wywołania host wysyła je w tym samym zakresie, z pierwotnym uchwytem i danymi wejściowymi. Podczas obsługi powiadomienia nie możesz wywoływać innych usług.

Jeśli usługa zwróci błąd lub ulegnie awarii, host wycofa jej działania i działania wszystkich wywołanych przez nią funkcji. Wtyczka wywołująca otrzyma status i będzie mogła kontynuować pracę. Awaria obciąża wyłącznie usługę, w której wystąpiła. Po przekroczeniu limitu awarii host wyłącza udostępniającą ją wtyczkę na takich samych zasadach jak inne wtyczki. Po pułapce w WebAssembly usługa otrzymuje przy następnym wywołaniu [nową instancję](capabilities-and-budgets.md#faults), a jeśli jej wtyczka prosi o `hold_tick`, zostaje zamiast tego uruchomiona ponownie. Po wyłączeniu wtyczki wywołania zwracają `stale_handle`.

Jeśli usługa wprowadza zmianę dotyczącą gracza, np. dodaje prefiks, host przypisuje tę zmianę wtyczce udostępniającej usługę. Ta wtyczka może cofnąć zmianę. Zmiana znika też po wyłączeniu tej wtyczki.

Wtyczka nie może wywoływać własnych usług ani usług wtyczki, która już działa w tym samym łańcuchu wywołań. Jeśli na przykład wtyczka A wywołała B, a B wywołała C, to C nie może wywołać ani B, ani A. Maksymalna głębokość łańcucha to 4 wywołania.

Po [przeładowaniu wtyczki bez zatrzymywania serwera](reloading.md#services) uchwyt pozostaje ważny, jeśli nowa wersja wtyczki ponownie eksportuje usługę w wersji spełniającej wszystkie wymagania podane przy jej wyszukiwaniu. Kolejne wywołania trafiają wtedy do nowej wersji. W przeciwnym razie uchwyt traci ważność.

Jeśli wtyczka zarządza zasobem przez cały czas działania procesu, ustaw `reloadable = false` na najwyższym poziomie pliku `plugin.toml`. Wartość domyślna to `true`. Jeśli w którejkolwiek z dwóch wersji ustawiono `false`, wymiana wtyczki wymaga ponownego uruchomienia serwera. Zmiana aktywnego [dostawcy tożsamości lokalnej](providers.md#authentication) zawsze wymaga ponownego uruchomienia serwera.

W pliku `plugin.toml` podaj nazwy eksportowanych usług w `query_services = ["lookup"]`, aby w ramach `mob_ai` można było je wywoływać z `sense` i `act`. Zapytania mogą odczytywać dane i zwracać bajty. Próby zmiany stanu hosta, losowania, zagnieżdżania wywołań i wydawania poleceń mobom zwracają `wrong_phase`. WASM korzysta z jednorazowej instancji z rejestracjami z czasu ładowania, bez dostępu do bieżącej pamięci modułu. Zaufany kod natywny nie może zmieniać trwałego stanu poza ABI hosta. Podczas odtwarzania host zwraca zapisany status i bajty bez uruchamiania usługi. Dotyczy to również odmów z powodu wyczerpania budżetu i wyników uzyskanych po czasie.

Usługę eksportowaną pod nazwą wymienioną w `act_services = ["write"]` możesz też wywołać w ramach `mob_ai` z `act`. Z `sense` jest ona niedostępna. Takie wywołanie może odczytywać dane przez interfejs zapytań, zapisywać lub usuwać rekordy własnej wtyczki i dodawać do kolejki polecenia dla moba, którego tura trwa. Nie może bezpośrednio zmieniać świata, wywoływać innych usług, losować liczb ani wykonywać zewnętrznych operacji wejścia i wyjścia. Host zatwierdza zmiany w rekordach i polecenia tylko wtedy, gdy `act` zakończy się powodzeniem. Awaria lub wyczerpanie budżetu powoduje ich wycofanie. Podczas odtwarzania host zwraca zapisany status i bajty oraz przygotowuje zapisane zmiany do zatwierdzenia bez uruchamiania usługi. Transakcja nie obejmuje zmiennych globalnych ani pamięci na stercie modułu.

## Czas wykonania {#time}

Każde wywołanie usługi dostaje własny budżet na tick w pełnej wysokości `tick_ms`. Serwer rozlicza go oddzielnie od czasu, który wtyczka udostępniająca usługę zużywa na własne wywołania w tym ticku. Przekroczenie budżetu przez usługę liczy się jako awaria, tak jak przy każdym innym wywołaniu.

Wywołanie usługi zużywa też czas wtyczki wywołującej. Obowiązuje niższy z dwóch limitów, zarówno dla czasu, jak i dla paliwa. Pierwszy to budżet samej usługi, a drugi to pozostały budżet wtyczki wywołującej pomniejszony o 1 ms. Wtyczka zachowuje tę rezerwę 1 ms na dalszą pracę po powrocie z wywołania. W przypadku wtyczki WebAssembly dostępne paliwo to ilość pozostała w jej własnym wywołaniu. Jeśli poza rezerwą nic nie zostało, wywołanie się nie rozpocznie.

Po osiągnięciu limitu host zatrzymuje usługę natywną, gdy wyczerpie się paliwo, a usługę WebAssembly, gdy wyczerpie się paliwo lub czas. Przy kolejnym wywołaniu usługa WebAssembly dostaje wówczas nową instancję. Jeśli host zatrzyma wywołanie po osiągnięciu limitu lub wywołanie zakończy się po czasie, host wycofa jego skutki i zwróci wtyczce wywołującej status `budget_exceeded`. Jeśli wtyczka miała do dyspozycji więcej czasu niż usługa, limitem był budżet samej usługi. W takim przypadku zatrzymanie usługi po osiągnięciu limitu lub zakończenie ponad 2 ms po jego przekroczeniu zwraca `service_failed`. Dzięki temu wtyczka może odróżnić wyczerpanie własnego budżetu od wyczerpania budżetu usługi. We wtyczce wywołującej działającej w WebAssembly nie dochodzi do pułapki. Po wyczerpaniu budżetu przeznaczonego na wywołania usług każde kolejne wywołanie usługi w ramach tego samego najbardziej zewnętrznego wywołania zwraca `budget_exceeded` bez uruchamiania usługi, niezależnie od głębokości zagnieżdżenia.

Host obciąża wtyczkę wywołującą czasem wywołania najwyżej do ustalonego limitu. Nawet po zatrzymaniu usługi lub otrzymaniu spóźnionej odpowiedzi wtyczka zachowuje więc rezerwę. Jeśli w trakcie dalszej pracy przekroczy własny budżet, liczy się to jak zwykle jako awaria. Zatrzymanie wywołania na granicy limitu lub zakończenie do 2 ms po jego przekroczeniu (18 ms dla usługi WebAssembly w systemie Windows) nie obciąża nikogo awarią. Dłuższe opóźnienie obciąża wyłącznie usługę, nawet jeśli mieści się ona we własnym budżecie. Przykładowo wyczerpanie paliwa nie zatrzyma uśpionej usługi natywnej. Gdy w usłudze dojdzie do awarii, cały czas wywołania, łącznie z przygotowaniem raportu, obciąża wyłącznie usługę. Dotyczy to zarówno czasu rzeczywistego, jak i czasu procesora.

Na tych samych zasadach usługa pokrywa z własnego budżetu czas usług, które sama wywołuje. Na każdym kolejnym poziomie łańcucha zostaje mniej czasu, bo każdy poziom zachowuje 1 ms rezerwy. Tick czeka jednak na zatrzymanie usługi, nawet jeśli przekroczyła już limit. Zużycie paliwa zależy od liczby iteracji pętli i wywołań. Im wolniej wykonuje się kod natywny przy danym zużyciu paliwa, tym później host go zatrzyma. Jeśli usługa czeka, np. jest uśpiona, host może ją zatrzymać dopiero po zakończeniu oczekiwania. Usługę WebAssembly zatrzymuje też limit czasu, zwykle w ciągu około 1 ms od jego przekroczenia. W systemie Windows trwa to około 16 ms, bo zegar systemowy odmierza czas w odstępach po 15,6 ms.

Nagranie zachowuje decyzje podjęte na podstawie pomiaru czasu każdego wywołania. Podczas odtwarzania host podejmuje te same decyzje niezależnie od aktualnych pomiarów. Usługa działa z zapisanym limitem paliwa i bez kontroli czasu według bieżącego zegara. Wtyczka wywołująca ponosi koszt czasowy najwyżej taki jak w nagraniu.

## Metody RPC serwera zarządzania {#management-rpc-methods}

Wtyczka może też dodawać metody do interfejsu JSON-RPC serwera zarządzania. Klienci wywołują je, korzystając z klucza dostępu do tego serwera. Nazwa każdej metody ma postać `plugin:<id>/<name>` i zawiera identyfikator wtyczki, więc wtyczka nie może zająć nazwy innej wtyczki ani metody z wersji Vanilla. Rejestracja wymaga funkcji i uprawnienia `management_rpc`. Przy ustawieniu `require-trusted-plugins=true` samo żądanie uprawnienia nie wystarczy. Operator może je przyznać, dodając wtyczkę do `trusted-plugins` lub wpisując je w pliku `plugins/capabilities.toml`.

```toml
[plugins.clock]
grant = ["management_rpc"]
```

Oznacz atrybutem `@rpc_method(name, description:)` funkcję o sygnaturze `fn(ctx: GlobalCtx, params: String) -> String`. Funkcja może też zgłosić błąd typu `String` lub `AbiError`. Rejestracja metody następuje podczas ładowania wtyczki, więc bez wymaganego uprawnienia wtyczka się nie załaduje. Każde wywołanie uruchamia funkcję w wątku serwera, w zakresie globalnym. Podobnie jak polecenie gracza korzysta ono z budżetu wtyczki na obsługę klientów. Ma do dyspozycji osobny budżet na tick, niezależny od własnych wywołań wtyczki. Gdy wywołania na rzecz klientów wyczerpią przypadającą na nie część ticka, serwer pominie kolejne w tym ticku. Parametr `params` zawiera pole `params` żądania w postaci tekstu JSON lub pusty ciąg, jeśli tego pola nie ma. Funkcja zwraca wynik jako tekst JSON, przy czym pusty ciąg oznacza `null`. Błąd typu `String` daje w odpowiedzi kod -32603, a jego tekst trafia do pola `data` błędu. Serwer skraca tekst do najwyżej 1 KiB, zachowując pełne znaki. Błąd typu `AbiError` daje ten sam kod bez pola `data`. Żaden z tych błędów nie liczy się jako awaria.

W tym przykładzie zegar w odpowiedzi na `plugin:clock/tick` zwraca numer bieżącego ticka serwera.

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

Klient wysyła `{"jsonrpc":"2.0","id":1,"method":"plugin:clock/tick"}` i otrzymuje `{"jsonrpc":"2.0","id":1,"result":1234}`.

W razie paniki, zatrzymania z powodu wyczerpania budżetu, pominięcia wywołania lub zwrócenia wyniku spoza formatu JSON serwer odpowiada kodem -32603 bez pola `data`. Szczegóły znajdziesz w dzienniku. Tak jak w innych wywołaniach, panika i zatrzymanie z powodu wyczerpania budżetu powodują też zapisanie raportu i liczą się jako awarie. Gdy metoda otrzyma nieprawidłowe `String`, zgłoś błąd typu `params` zamiast wywoływać panikę. Klient, który wielokrotnie wysyła żądanie wywołujące panikę, może doprowadzić do wyłączenia wtyczki. Metody wtyczek, tak jak metody wersji Vanilla, odpowiadają dopiero po uruchomieniu serwera. Po wyłączeniu lub usunięciu wtyczki z pamięci jej metody znikają, a próba ich wywołania zwraca błąd -32601 oznaczający brak metody. Przy przeładowaniu wtyczki bez zatrzymywania serwera metody starej wersji znikają, a nowa wersja rejestruje własne. Jeśli przeładowanie się nie powiedzie, poprzednia wersja zachowuje swoje metody.

Metoda `calcite:plugins` wyświetla metody każdej wtyczki wraz z opisami. Metoda `rpc.discover` je pomija, dzięki czemu zwracany dokument pozostaje zgodny z wersją Vanilla. W statystykach czasu wykonania wtyczki wywołania jej metod mają osobny wiersz `rpc`. Żądania są nagrywane wraz z pozostałymi danymi wejściowymi serwera, więc podczas odtwarzania każda metoda wykonuje się ponownie.

## Wywołania {#calls}

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `service_export(name, version)` | Eksportuje usługę i zwraca jej uchwyt. Dostępne w instancji globalnej podczas ładowania wtyczki. | `bad_argument` przy nieprawidłowej nazwie lub wersji, `conflict` gdy wtyczka już eksportuje usługę o tej nazwie. `denied` przy eksporcie usługi korzystającej z nienagrywanych danych podczas nagrywania lub odtwarzania. `budget_exceeded` po osiągnięciu limitu usług lub uchwytów. |
| `plugin_services(plugin)` | Wyświetla usługi aktywnej wtyczki w kolejności eksportu. Odczyt nie pobiera uchwytu ani nie zapisuje wymagań dotyczących wersji. Podczas przeładowania widać poprzednie usługi, dopóki nowa wersja nie przejmie działania. Jedna para `name version` w wierszu, bez metadanych kompilacji. Pusty wynik, gdy wtyczka nie eksportuje usług. Odczytuje ją `ServiceList` z `calcite.plugins`. Dostępne w regionie, instancji globalnej i wątku sieciowym. | `bad_argument` przy błędnym identyfikatorze, `not_found` przy nieaktywnej wtyczce. |
| `service_lookup(plugin, name, version)` | Wyszukuje usługę innej wtyczki w wersji spełniającej podane wymagania, np. `^1.2`, i zwraca jej uchwyt. Dostępne w regionie, instancji globalnej i wątku sieciowym. | `not_found` gdy wtyczka nie jest załadowana lub nie eksportuje takiej usługi, `bad_argument` przy błędnym formacie identyfikatora, nazwy lub wymagań dotyczących wersji. |
| `service_call(service, function, input)` | Wywołuje funkcję usługi według indeksu w zakresie wtyczki wywołującej i zwraca jej wynik. Usługa określa zawartość `input` i wyniku. Dostępne w regionie, instancji globalnej i wątku sieciowym. | Kody opisane w tabeli poniżej. |
| `rpc_register(name, description)` | Rejestruje metodę RPC serwera zarządzania o nazwie `plugin:<id>/<name>` i zwraca jej uchwyt. Dostępne w instancji globalnej podczas ładowania wtyczki. | `bad_argument` gdy nazwa nie ma od 1 do 64 znaków ze zbioru `a-z`, `0-9`, `_`, `-`, `.` i `/`, zaczyna się lub kończy znakiem `/` albo opis przekracza 256 bajtów. `conflict` gdy wtyczka już zarejestrowała tę nazwę. `missing_capability` przy braku uprawnienia `management_rpc`. |

Wywołanie `service_call` może zwrócić następujące błędy.

| Status | Kiedy występuje |
| --- | --- |
| `stale_handle` | Od czasu wyszukania usługi jej wtyczkę wyłączono, usunięto z pamięci lub przeładowano. W ostatnim przypadku nowa wtyczka nie eksportuje usługi w wersji spełniającej wymagania wszystkich dotychczasowych wyszukiwań. |
| `denied` | Wtyczka wywołuje własną usługę, wtyczka udostępniająca usługę już działa w tym łańcuchu wywołań lub korzysta ze środowiska innego niż natywne lub WebAssembly, łańcuch osiągnął głębokość 4 wywołań albo wywołanie tej usługi z `"mob_ai"` jest niedozwolone. |
| `service_failed` | W usłudze doszło do paniki lub pułapki, odpowiedź przekroczyła 1 MiB albo usługa wyczerpała własny budżet. W tym ostatnim przypadku wtyczka wywołująca miała większy zapas, a host zatrzymał usługę po wyczerpaniu jej budżetu lub usługa zakończyła pracę ponad 2 ms po jego przekroczeniu (18 ms dla usługi WebAssembly w systemie Windows). Host wycofuje wszystkie działania usługi. Każdy z tych przypadków poza odpowiedzią przekraczającą 1 MiB liczy się jako awaria usługi. |
| `budget_exceeded` | Na początku wywołania wtyczce wywołującej nie zostało czasu lub paliwa poza rezerwą 1 ms albo wcześniejsze wywołanie w ramach tego samego najbardziej zewnętrznego wywołania wyczerpało budżet na usługi. Kod ten pojawia się też, gdy host zatrzyma usługę na granicy limitu czasu lub paliwa wtyczki wywołującej, usługa przekroczy ten limit, usługa korzystająca z własnego budżetu przekroczy go o najwyżej 2 ms lub jej zmiany spowodowałyby przekroczenie limitu zmian w kolejce wtyczki wywołującej. Host wycofuje wszystkie działania usługi. Awaria obciąża usługę tylko wtedy, gdy zakończyła pracę ponad 2 ms po przekroczeniu limitu (18 ms dla usługi WebAssembly w systemie Windows). |
| `bad_argument` | Rozmiar `input` przekracza 1 MiB. |
| Status usługi | Usługa zakończyła się błędem z ujemnym kodem statusu. Wtyczka wywołująca otrzymuje ten kod bez zmian. Host wycofuje wszystkie działania usługi. |

Szczegóły znajdziesz w dokumentacji [usług](api/service.md) i [RPC](api/rpc.md).
