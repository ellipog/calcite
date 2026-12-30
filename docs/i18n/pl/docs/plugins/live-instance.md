---
title: Instancje live
description: Jak zachować w pamięci stan wtyczki natywnej od uruchomienia do wyładowania. Jak od razu zmieniać światy, byty i dane graczy w wątku serwera i na co przy tym uważać.
---

# Instancje live

Wtyczka z uprawnieniem `live` ma jedną instancję live. Jest to wartość zdefiniowana przez wtyczkę, która pozostaje w pamięci między wywołaniami. Serwer wywołuje instancję w swoim głównym wątku. Zmiany wprowadzone za pomocą funkcji `live_*` wchodzą w życie natychmiast, więc już w następnym wierszu kodu możesz odczytać nowy stan bloku, bytu lub stosu przedmiotów. Instancje live przydają się w modach z własnymi maszynami, sieciami lub pojazdami, w których jedna zmiana pociąga za sobą kolejne w tym samym ticku.

Z instancji live mogą korzystać tylko wtyczki natywne zbudowane za pomocą SDK w wersji 1.22 lub nowszej, ponieważ `abi.live_call` wymaga natywnej części SDK. Jeśli uprawnienie `live` otrzyma wtyczka niespełniająca tych warunków, serwer jej nie załaduje.

## Kiedy warto użyć instancji live {#when-to-use-one}

| Zastosowania instancji live | Zastosowania zwykłego API |
| --- | --- |
| Bloki i byty, których stan przechowujesz w strukturach i przeliczasz w każdym ticku. | Polecenia, czat, uprawnienia, ekonomia, ochrona i inne zastosowania, w których wtyczka kończy pracę po obsłużeniu zdarzenia. |
| Zmiany zależne od wyniku poprzednich zmian, na przykład przeniesienie stosu przez pięć pojemników w jednym ticku. | Zmiany, które mogą poczekać do końca wywołania, wprowadzane za pomocą `block_set` lub `blocks_write`. |
| Przechwytywanie akcji, dla których nie ma zdarzeń, na przykład każdego użycia dowolnego bloku, zanim blok zareaguje. | Anulowanie lub modyfikowanie akcji graczy za pomocą [zdarzeń](events.md) i ich priorytetów. |
| Menu z własnymi slotami i klienty gry z twoim modem. | Menu skrzyń i okna dialogowe na klientach bez modów, obsługiwane przez [API ekwipunków](inventories.md). |

Zwykłe API ma też inne zalety.

- Jeśli funkcja obsługi zdarzenia zakończy się błędem, żadna z jej zmian nie wejdzie w życie. W przypadku błędu w wywołaniu live wprowadzone już zmiany pozostają.
- Funkcję obsługi ogranicza budżet czasu na tick, więc serwer przerywa działanie zbyt wolnej wtyczki. Wywołanie live może zablokować serwer na 5 sekund.
- Serwer automatycznie zapisuje rekordy oznaczone atrybutem [`@save`](data-and-config.md). Dane przechowywane w pamięci instancji live przepadną, jeśli instancja sama ich nie zapisze.
- Podczas działania funkcji obsługi serwer w miarę możliwości wykonuje równolegle pozostałe prace w danym ticku. Podczas wywołania live pozostałe prace muszą poczekać.
- Wtyczkę możesz też skompilować do [WebAssembly](wasm.md).

Wtyczka z instancją live nadal może korzystać z większości funkcji [zwykłego API](#the-ordinary-api).

## Przykład {#example}

Po użyciu kryształu wyrasta na nim szklana kolumna o wysokości do 8 bloków. Cała kolumna powstaje w jednym wywołaniu. Instancja pamięta, ile bloków utworzyła od chwili uruchomienia.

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

[Bardziej rozbudowany przykład](../../../../../plugins/samples/live_showcase/live_showcase.calx) pokazuje blok, którego byt blokowy działa w każdym ticku, zapisuje swoją wartość liczbową, przekazuje ją sąsiednim blokom i udostępnia komparatorom.

## Uprawnienie i manifest {#capability-and-manifest}

W pliku `plugins/<id>.toml` (lub `plugin.toml` w przypadku pakietu) dodaj `live` do listy wymaganych uprawnień.

```toml
id = "crystals"
version = "0.1.0"
api_version = "1.22"
capabilities = ["live", "registries"]
```

Uprawnienie `live` obejmuje wszystkie funkcje `live_*`. Pozostałe funkcje wymagają tych samych uprawnień co zwykle. Do rejestrowania bloków i przedmiotów potrzebujesz `registries`. Uprawnienie `modded_clients` pozwala korzystać z bloków i menu rozpoznawanych tylko przez klienta z twoim modem oraz wysyłać do niego dane. Uprawnienie `files` jest potrzebne do korzystania z `async_file`.

Przy ustawieniu `require-trusted-plugins=true` operator musi dodać wtyczkę do `trusted-plugins` lub przyznać jej `live` zgodnie z opisem [uprawnień](capabilities-and-budgets.md#capabilities). Bez tego uprawnienia wtyczka nadal się załaduje, ale serwer nigdy nie wywoła instancji live. Aby móc powiadomić o tym operatora, sprawdź wynik `has_capability(CAP_LIVE)` w `part_load`. Funkcja `has_feature(FEATURE_LIVE)` pozwala ustalić, czy serwer w ogóle obsługuje instancje live. Są dostępne od wersji ABI 1.22.

W pliku `calx.toml` zezwól pakietowi na korzystanie z modułu `calcite.abi`, który udostępnia `LiveInstance` i `live_call`.

```toml
[package]
name = "crystals"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]
```

## Wywołania przekazywane instancji {#the-calls-it-gets}

Funkcja `abi.live_call` przekazuje wywołanie do instancji, a przy pierwszym wywołaniu tworzy ją za pomocą `create`. Wywołania live nie mają własnych atrybutów, więc to metoda `part_call` danego komponentu decyduje, które rodzaje wywołań przekazać instancji. Dla pozostałych zwraca `none`, dzięki czemu trafiają one do innych komponentów wtyczki.

| Rodzaj | Kiedy trafia do instancji | Dostęp do funkcji `live_*` |
| --- | --- | --- |
| `CALL_KIND_LIVE` | Serwer przekazuje informacje każdej instancji live. Celem wywołania jest numer `LIVE_CALL_*`. | Tak |
| `CALL_KIND_CALLBACK` | [Wywołania zwrotne](registries.md#callbacks) bloków, przedmiotów i typów bytów wtyczki. Celem jest wpis danego typu w rejestrze. Dane wejściowe zaczynają się od bitu wywołania zwrotnego zapisanego jako `u32` w porządku little-endian. Dalej są dane w formacie właściwym dla tego wywołania. | Tak |
| `CALL_KIND_COMMAND` | Polecenie zarejestrowane w zakresie `live`. | Tak |
| `CALL_KIND_EVENT`, `CALL_KIND_TASK`, `CALL_KIND_MESSAGE`, `CALL_KIND_ASYNC` i pozostałe | Tak jak w każdej wtyczce. Pamięć instancji jest dostępna, ale wywołanie ma zakres regionalny lub globalny. | Nie, `wrong_scope` |

Wywołania związane z generowaniem świata i obsługą ramek surowych pakietów (`CALL_KIND_FRAME`) są wykonywane gdzie indziej i nie mają dostępu do instancji. Nie przekazuj ich dalej.

Aby polecenie trafiło do instancji live, ustaw zakres `"live"` w [`command_spec`](commands-and-permissions.md), na przykład `command_spec([String("crystals")], [], -1, "", "live")`. Polecenie mogą wykonać zarówno gracze, jak i operator z konsoli. Atrybut `@command` nie daje takiej możliwości.

### Wywołania live {#live-calls}

| Wywołanie | Kiedy następuje | Odpowiedź |
| --- | --- | --- |
| `LIVE_CALL_START` | Serwer otworzył światy lub instancja uruchamia się ponownie. Zawsze jest to pierwsze wywołanie. | |
| `LIVE_CALL_RELOAD` | Serwer ponownie wczytał paczki danych. Odczytaj na nowo tagi i receptury. | |
| `LIVE_CALL_LEVEL_TICK` | Serwer zakończył przetwarzanie bytów blokowych danego świata w bieżącym ticku. | |
| `LIVE_CALL_TICK_END` | Wszystkie światy zakończyły bieżący tick. | |
| `LIVE_CALL_CHUNK_LOAD`, `LIVE_CALL_CHUNK_UNLOAD` | Chunk zawierający byty blokowe wtyczki właśnie osiągnął lub utracił stan pełnego załadowania. | |
| `LIVE_CALL_CHUNK_WATCH` | Klient gracza za chwilę otrzyma taki chunk. | |
| `LIVE_CALL_SAVE`, `LIVE_CALL_STOP` | Serwer za chwilę zapisze wszystkie dane. Przy zatrzymywaniu serwera lub przeładowywaniu wtyczki kolejnym wywołaniem jest `stop`. | |
| `LIVE_CALL_BLOCK_ENTITY_DATA` | Serwer zapisał dane NBT w jednym z bytów blokowych wtyczki. | |
| `LIVE_CALL_BLOCK_ENTITY_READ` | Serwer za chwilę odczyta taki byt blokowy. | |
| `LIVE_CALL_BLOCK_FIT` | Serwer wykonuje polecenie `/setblock` lub `/fill` albo umieszcza strukturę i w ten sposób stawia blok z funkcją zwrotną `shape`. | Stan bloku w tym miejscu. |
| `LIVE_CALL_USE_BLOCK`, `LIVE_CALL_ITEM_USE_ON`, `LIVE_CALL_ITEM_USE`, `LIVE_CALL_USE_ENTITY`, `LIVE_CALL_ATTACK_BLOCK`, `LIVE_CALL_ATTACK_ENTITY` | Gracz kliknął, ale serwer jeszcze nie zareagował. Wywołania `use_block`, `item_use`, `use_entity` i wywołania dotyczące ataków obejmują wszystkie bloki, przedmioty i byty. Wywołanie `item_use_on` dotyczy tylko przedmiotów wtyczki. Jeśli wtyczka nie obsłuży kliknięcia, serwer kontynuuje akcję z tym, co po wywołaniu pozostało w ręce gracza, o ile to nadal ten sam przedmiot. Jeśli przedmiot się zmienił, serwer kończy obsługę kliknięcia. | Bajt o wartości 1, jeśli wtyczka obsłużyła kliknięcie. Dla `use_block` można też zwrócić 2 zgodnie z opisem w dokumentacji API. |
| `LIVE_CALL_BLOCK_MINED`, `LIVE_CALL_ENTITY_HIT` | Gracz zniszczył blok lub uderzył żywy byt. | |
| `LIVE_CALL_PROJECTILE_HIT` | Pocisk trafił w blok. Wywołanie następuje tylko wtedy, gdy któryś z bloków wtyczki ma funkcję zwrotną `projectile`. | |
| `LIVE_CALL_MENU_CLICK`, `LIVE_CALL_MENU_BUTTON`, `LIVE_CALL_MENU_CLOSE` | Gracz skorzystał z menu wtyczki. | |
| `LIVE_CALL_PLAYER_JOIN`, `LIVE_CALL_PLAYER_LEAVE` | Gracz znalazł się w świecie lub za chwilę go opuści. | |
| `LIVE_CALL_PAYLOAD` | Klient wysłał dane kanałem z przestrzeni nazw wtyczki. | |
| `LIVE_CALL_ENTITY_LOAD`, `LIVE_CALL_ENTITY_UNLOAD`, `LIVE_CALL_ENTITY_SAVE`, `LIVE_CALL_ENTITY_SEEN`, `LIVE_CALL_ENTITY_DISMOUNT` | Byt jednego z typów wtyczki został załadowany, został wyładowany, za chwilę zostanie zapisany, pojawił się w polu widzenia gracza lub zsiadł z niego pasażer. | Opis trzech ostatnich wywołań znajdziesz w sekcji [Byty](#entities). |
| `LIVE_CALL_ENTITY_TICK`, `LIVE_CALL_ITEM_COME` | Wystąpiło zdarzenie, o którego śledzenie wtyczka poprosiła za pomocą `live_entity_watch`. | |
| `LIVE_CALL_LIVING_DROPS` | Zginął mob. | Bajt o wartości 1, a po nim stosy przedmiotów, które mają wypaść z moba zamiast zwykłych łupów. |
| `LIVE_CALL_CONTAINER_READ`, `LIVE_CALL_CONTAINER_MAY`, `LIVE_CALL_CONTAINER_FITS`, `LIVE_CALL_CONTAINER_SET` | Lej, podajnik lub wytwarzacz uzyskuje dostęp do bloku wtyczki. | Zobacz [Pojemniki i stosy przedmiotów](#containers-and-stacks). |
| `LIVE_CALL_MAP_MARK_CHECK` | Mapa została ponownie narysowana w miejscu, w którym wtyczka umieściła znacznik. | Zobacz [Znaczniki na mapach](#marks-on-maps). |
| `LIVE_CALL_CRAFT` | Serwer sprawdza, czy układ przedmiotów w siatce wytwarzania pasuje do receptury typu zdefiniowanego przez wtyczkę. | Zobacz [Paczki danych](registries.md#in-a-data-pack). |

Format danych wejściowych każdego wywołania znajdziesz w [dokumentacji API](api/types.md#livecall). Jeśli SDK zawiera odpowiedni rekord, na przykład `BlockUseCall` lub `LiveMenuCall`, odczytaj dane jego metodą `read(input, at)`. Do odczytu pozostałych danych użyj `u32_le` i `u64_le` z modułu `std.bytes`. Gdy wtyczka nie odpowiada, serwer działa dalej tak, jakby jej nie było. Wywołuj więc `invocation_output` tylko wtedy, gdy masz odpowiedź do przekazania. Jeśli odpowiedź zaczyna się od informacji o tym, czy wtyczka obsłużyła wywołanie, informacja ta zajmuje jeden bajt.

W danych wejściowych dotyczących chunka pierwsze 16 bajtów opisuje świat i chunk. Na każdy kolejny byt blokowy przypada po 16 bajtów.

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

## Cykl życia instancji {#the-life-of-an-instance}

1. **Ładowanie.** Funkcja `part_load` korzysta ze zwykłej sterty i uruchamia się, zanim serwer otworzy jakikolwiek świat. To tutaj zarejestruj bloki, przedmioty, polecenia i kanały. Żadne dane pozostawione przez tę funkcję w pamięci nie trafią do instancji.
2. **Uruchamianie.** Po otwarciu światów serwer tworzy instancję i przekazuje jej `start`. Następnie wywołuje `chunk_load` dla każdego załadowanego chunka z bytami blokowymi wtyczki, `entity_load` dla każdego bytu należącego do jednego z jej typów oraz `player_join` dla każdego gracza.
3. **Działanie.** Instancja obsługuje ticki, wywołania zwrotne i pozostałe wywołania.
4. **Zatrzymywanie.** Serwer zamyka otwarte menu wtyczki. Dla każdego z nich wywołuje `menu_close`, żeby przedmioty trzymane na kursorze mogły wrócić do gracza. Następnie, przed ostatnim zapisem, wywołuje kolejno `save` i `stop`. Pamięć instancji zostaje zwolniona wraz z pamięcią serwera.

Przy restarcie poleceniem `/restart` serwer przekazuje świat przygotowanemu wcześniej procesowi. Przed przekazaniem świata stara instancja otrzymuje `save` bez `stop`, a nowy proces uruchamia własną instancję. Jeśli restart się nie powiedzie, stara instancja działa dalej z całą zawartością pamięci. Gracze pozostają w grze, a ci, którzy korzystają z moda wtyczki, zachowują swoje kanały i identyfikatory. Jeśli zmieniły się wpisy rejestrowane przez wtyczki lub dane wysłane przez `pack_registry_send`, wszyscy gracze ponownie przechodzą przez fazę konfiguracji i na chwilę widzą ekran ładowania.

Polecenie `/plugin reload` zastępuje instancję. Tak jak przy zatrzymywaniu serwera stara instancja otrzymuje `menu_close` dla otwartych menu, `entity_save` dla swoich bytów, a następnie `save` i `stop`. Potem na zwykłej stercie, bez dostępu do instancji, wykonuje się `on_unload`. Nowa instancja otrzymuje w zakresie globalnym wywołanie typu `CALL_KIND_RELOAD`, jeśli komponent je przekaże. Następnie, tak jak po restarcie, otrzymuje `start` oraz odpowiednio `chunk_load`, `entity_load` i `player_join` dla wszystkich obecnych chunków, bytów i graczy. Jeśli po zatrzymaniu starej wersji serwer odrzuci nową, zawartość pamięci starej instancji pozostanie nienaruszona. Instancja ponownie otrzyma `start` i kolejne wywołania. Dlatego przy `start` wyczyść cały stan. Wtyczkę rejestrującą bloki możesz przeładować tylko wtedy, gdy pozwalają na to [zasady przeładowywania wtyczek](reloading.md#when-its-refused).

### Ticki {#ticks}

Serwer wywołuje `level_tick` kolejno dla każdego świata, zaraz po przetworzeniu jego bytów blokowych w danym ticku. Pomija to wywołanie, gdy ticki są wstrzymane poleceniem `/tick freeze` lub gdy przez 300 ticków w danym świecie nie było graczy i nic nie wymuszało załadowania chunków. Wywołanie `tick_end` następuje raz na tick, także przy wstrzymanych tickach. Działanie maszyn obsługuj w `level_tick`. Wysyłanie zmian i odbieranie wyników odczytu plików zostaw na `tick_end`.

Nie każdy załadowany chunk jest przetwarzany w każdym ticku. Funkcja `live_chunk_state` zwraca maskę bitową. Bit 1 oznacza w pełni załadowany chunk, bit 2 oznacza przetwarzanie bloków, a bit 4 przetwarzanie bytów. Przed wykonaniem pracy przez byt blokowy sprawdź bit 2, tak jak robi to podstawowa wersja gry.

`live_chunk_pause` zatrzymuje chunk, na przykład czekającą arenę albo działkę, na której nikogo nie ma. Gracze nadal go widzą, mogą po nim chodzić i go zmieniać, a także zsiąść z tego, co pod nimi stoi. Jego byty, byty blokowe, zaplanowane ticki i losowe ticki stoją. Moby nie pojawiają się w nim ani naturalnie, ani jako patrole, fantomy, koty, oblężenia czy wędrowni handlarze. Moby, które już w nim są, nie znikają, ale nadal wliczają się do limitów mobów. Działa to od następnego ticku świata, a w tym czasie `live_chunk_state` zawiera bit 8, niezależnie od tego, która wtyczka go wstrzymała. Ten bit może być ustawiony także dla niezaładowanego chunka, więc aby sprawdzić, czy chunk jest załadowany, użyj bitu 1, a nie porównania wyniku z 0. Aby nic w chunku nie wykonało ani jednego ticku, wstrzymaj go przed załadowaniem.

We wstrzymanym chunku nic poza graczami nie jest popychane, ani przez zderzenia, ani przez eksplozje. Mob zachowuje czas odporności po trafieniu, więc po jednym trafieniu kolejne o tej samej sile nic nie robią, dopóki chunk nie ruszy dalej. Upuszczonego tam przedmiotu nie da się do tego czasu podnieść. Klienty same dalej poruszają spadającymi przedmiotami i strzałami, więc gracze mogą widzieć, jak lecą dalej. Wtyczka może wstrzymać najwyżej 65 536 chunków w każdym świecie, załadowanych lub nie. Przy kolejnym `live_chunk_pause` zwraca `budget_exceeded`.

Gdy chunk rusza dalej, jego zaplanowanym tickom i lejom zostaje tyle czasu, ile miały, więc redstone zachowuje kolejność i odstępy. To, co jest zapisane jako czas gry, biegnie dalej, na przykład czas odnowienia generatorów prób i skarbców. Ochrona ustawiona przez inne wtyczki nie blokuje wstrzymania. Wstrzymania pozostają, gdy wywołanie zawiedzie i instancja zacznie od nowa, a także po przeładowaniu, więc przy `stop` wznów to, czego nowa wersja może już nie chcieć wstrzymywać. Nie są zapisywane, więc ustaw je ponownie przy `start`.

### Chunki {#chunks}

Wywołania `chunk_load` i `chunk_unload` dotyczą wyłącznie chunków zawierających byty blokowe wtyczki. Przy `chunk_load` odczytaj każdy z tych bytów za pomocą `live_block_entity_read`. Ustaw ponownie dane, których serwer nie zapisuje, czyli sygnały z `live_signal_set` i bryły określające kolizje i obrys z `live_block_boxes`. Przy `chunk_unload` zapisz zmiany i usuń dane bytów blokowych z pamięci instancji. W trakcie tego wywołania nadal możesz odczytywać i zapisywać byty blokowe, choć próba odczytu bloków chunka zwraca już `not_found`.

Struktura lub maszyna rozciągająca się na kilka chunków może być załadowana tylko częściowo. Dla chunka, który nie jest w pełni załadowany, funkcje `live_block_get` i `live_blocks_read` zwracają `not_found`. Nie traktuj tego wyniku jak bloku powietrza. Ponów odczyt, gdy chunk się załaduje.

### Zapisywanie danych {#saving}

Serwer nie zapisuje zawartości pamięci instancji. Poszczególne dane możesz utrwalić w następujący sposób.

| Dane | Miejsce i sposób zapisu |
| --- | --- |
| Stan bloku | W jego bycie blokowym za pomocą `live_block_entity_write` |
| Stan bytu | W samym bycie za pomocą `live_entity_keep` |
| Znacznik na mapie | Na mapie za pomocą `live_map_mark` |
| Własne dane wtyczki | W rekordzie za pomocą `data_write` lub w pliku za pomocą `async_file` |

Zapisywanie bytu blokowego w każdym ticku jest kosztowne. Oznacz byt jako zmieniony i zapisz go, gdy serwer poprosi o jego dane przy wywołaniach `save`, `stop`, `chunk_unload`, `chunk_watch` i `block_entity_read`. Dzięki ostatniemu z nich polecenia `/data get block` i `/clone` widzą bieżący stan bytu.

Zapis przez `data_write` jest zatwierdzany tylko wtedy, gdy wywołanie, w którym go zlecono, zakończy się powodzeniem. Przy zatrzymywaniu serwer anuluje trwające operacje na plikach, więc nie odkładaj zapisu pliku do `stop`.

### Awarie {#faults}

W razie paniki lub wyczerpania budżetu czasu serwer przerywa wywołanie i zwalnia pamięć instancji. Zmiany wprowadzone w świecie za pomocą funkcji `live_*` pozostają. Serwer odrzuca operacje zlecone przez zwykłe API i zamyka otwarte menu instancji. Przy kolejnym wywołaniu tworzy nową instancję i uruchamia ją zgodnie z powyższym opisem. Zwykle dzieje się to jeszcze w tym samym ticku, a po wyczerpaniu budżetu czasu w następnym. Instancja obsługuje również zdarzenia i zadania. Awaria podczas ich obsługi tak samo kończy działanie instancji, a jej stan przepada bez wywołania `save`.

Ujemny kod stanu zwrócony przez wywołanie też oznacza awarię, ale serwer zachowuje pamięć instancji. Ta sama instancja ponownie otrzymuje `start`, `chunk_load` i kolejne wywołania. Wyczyść więc cały stan przy `start`, inaczej każdy byt blokowy pojawi się dwukrotnie. Najlepiej w ogóle nie zwracaj ujemnego kodu stanu. Tak jak w przykładzie zapisz błąd w dzienniku i zwróć 0.

Po 5 awariach w ciągu 60 sekund serwer [wyłącza wtyczkę](capabilities-and-budgets.md#faults) do następnego restartu. Przestaje wykonywać jej kod, więc instancja nie otrzymuje ani `save`, ani `stop`. Wszystko, czego nie zdążyła zapisać w bytach blokowych, bytach lub rekordach, przepada. Bloki wtyczki pozostają w świecie, ale przestają działać. Pozostają też jej byty. Jeśli jednak dla ich typu użyto `live_entity_spawn_data`, serwer nie wysyła ich już klientom, które mają odpowiedni mod. Wyjątkiem są klienty, które już je mają, oraz byty, dla których od wczytania podano dane bez `when_seen`.

## Skutki zmian {#what-a-change-sets-off}

Serwer umieszcza w kolejce wywołania zwrotne bloków wtyczki. Wykonuje je po kolei, gdy kończy się krok, który je wywołał, na przykład obsługa pakietu gracza, polecenia lub zaplanowanego ticka. W funkcji każde polecenie stanowi osobny krok. Wywołań live nie można zagnieżdżać, więc na swoją kolej czekają też wywołania zwrotne wynikające ze zmian wprowadzonych przez samą wtyczkę. Masz dwa sposoby ich obsługi.

- Pobierz je za pomocą `live_event` jeszcze w trakcie wywołania, zaraz po zmianie. Funkcja zwraca pierwszy oczekujący wpis. Pierwsze 8 bajtów określa cel, po nich następują dane wejściowe w takim samym formacie jak dla wywołania zwrotnego. Gdy kolejka jest pusta, funkcja nie zwraca żadnych bajtów. Wpisy są pobierane w kolejności światów, a w obrębie świata od najstarszego. Cel równy 0 oznacza, że pasażer zsiadł z bytu wtyczki. Po celu następują `LIVE_CALL_ENTITY_DISMOUNT` i dane wejściowe tego wywołania.
- Zostaw je w kolejce. Po zakończeniu bieżącego wywołania każdy niepobrany wpis trafi do wtyczki jako osobne wywołanie. Tak zawsze dociera `fall_on` w przypadku upadku powodującego obrażenia, ponieważ serwer czeka na odpowiedź.

Wywołanie `drops` poprzedza `remove` danego bloku. Instancja ma więc jeszcze własne dane bytu blokowego, choć serwer usunął już ten byt. Jeśli pobierzesz wywołanie za pomocą `live_event`, nie możesz na nie odpowiedzieć. Wtedy samodzielnie upuść stosy przedmiotów za pomocą `live_item_spawn`. Jeśli otrzymasz osobne wywołanie, zwróć stosy w odpowiedzi.

Pobierając wpisy z kolejki, zachowasz kolejność znaną z podstawowej wersji gry. Gdy `setBlock` kończy działanie, sąsiednie bloki są już powiadomione o zmianie.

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

W obu przypadkach sprawdź blok przed wykonaniem akcji, bo mógł już zniknąć lub zostać zastąpiony innym. Byt wskazany w wywołaniu zwrotnym mógł zniknąć w tym samym ticku. Wtedy jego danych nie da się już odczytać.

Po 512 wywołaniach zwrotnych, które uruchamiają się wzajemnie w jednym świecie, serwer przerywa ich łańcuch i zapisuje ostrzeżenie w dzienniku.

Serwer wykonuje tylko te wywołania zwrotne, które wymieniono w polu `callbacks` definicji bloku. Jeśli brakuje tam `neighbor`, blok nigdy nie otrzyma powiadomień o zmianach u sąsiadów.

Po zakończeniu wywołania, które je spowodowało, przychodzą też `entity_load` i `entity_unload` dla dodanych lub usuniętych bytów, `menu_close` dla menu zamkniętego z innej przyczyny oraz `living_drops` dla zabitego moba. Wtyczka nie dostaje powiadomień o zamknięciu menu przez `live_menu_close` ani o danych zapisanych przez `live_block_entity_write`.

## Bloki {#blocks}

Po uchwycie świata podaj trzy współrzędne typu `i32`. Większość wywołań przekazuje uchwyt świata. Funkcja `live_worlds` zwraca listę światów, a `world_by_name("minecraft:overworld")` wyszukuje konkretny świat.

| Funkcja | Działanie |
| --- | --- |
| `live_block_get`, `live_blocks_read` | Odczyt stanu jednego bloku lub stanów maksymalnie 4096 bloków w prostopadłościennym obszarze. |
| `live_block_set` | Ustawia stan tak jak `setBlock` w podstawowej wersji gry, z uwzględnieniem flag `BLOCK_UPDATE_*`. Zwraca fałsz, jeśli nic się nie zmieniło. |
| `live_block_break` | Niszczy blok z towarzyszącymi temu cząsteczkami i dźwiękiem. Na żądanie upuszcza też przedmioty. |
| `live_block_update` | Zależnie od wartości `LIVE_UPDATE_*` powiadamia o zmianie bloku sąsiednie bloki, komparatory lub klienty gry. |
| `live_block_shape`, `live_survives` | Sprawdzają, jaki stan przyjąłby blok w sąsiedztwie innego bloku i czy mógłby pozostać w danym miejscu. |
| `live_block_boxes` | Pozwala określić za pomocą prostopadłościanów własny kształt kolizji i obrys pojedynczego bloku, jeśli jego definicja zawiera `own_shape`. Jeśli pole `collision` danego stanu jest puste, prostopadłościany określają tylko obrys i przez blok nadal można przechodzić. |
| `live_signal`, `live_signal_set` | Odczyt sygnału redstone i ustawianie sygnałów emitowanych przez blok wtyczki. |
| `live_tick_schedule`, `live_fluid_tick` | Planowanie ticka bloku lub płynu we wskazanym miejscu. Tick bloku można zaplanować najwyżej 72 000 ticków naprzód. |
| `live_block_entity_read`, `live_block_entity_write`, `live_block_entity_client` | Dostęp do zapisanych danych bytu blokowego i danych przekazywanych klientom. |
| `live_sign_editor`, `live_sign_editor_set` | Odczytaj, ustaw lub usuń rezerwację edycji wczytanej tabliczki. Rezerwacja nie otwiera okna i istnieje tylko w pamięci. Serwer nadal sprawdza przesłany tekst. Edytor otwiera się, gdy gracz kliknie tabliczkę lub gdy wtyczka wyśle pakiet przez `raw_packets`. |
| `live_chunk_state`, `live_chunk_watchers` | Sprawdzanie stopnia załadowania chunka i tego, którzy gracze go widzą. |
| `live_chunk_pause` | Zatrzymuje chunk albo pozwala mu działać dalej. |
| `live_drops`, `live_tree` | Sprawdzanie, co wypadłoby z bloku i jakie drzewo wyrosłoby z sadzonki. |
| `live_block_projectile` | Wywołuje reakcję bloku z podstawowej wersji gry na trafienie pociskiem. |
| `live_block_placed` | Wykonuje czynności związane z postawieniem bloku, na przykład umieszcza drugą połowę łóżka. Wywołaj po `live_block_set`. |

Wywołanie `live_block_set` z takim samym stanem, jaki blok już ma, nic nie zmienia. Ustawienie innego stanu tego samego bloku zachowuje byt blokowy i pomija `remove`, ale powoduje wywołanie `place` tak jak `onPlace` w podstawowej wersji gry. Dlatego w `place` sprawdź, czy instancja już zna blok, lub przekaż flagę `BLOCK_UPDATE_SKIP_ON_PLACE`.

Jeśli wywołanie `remove` zawiera flagę `BLOCK_PLACE_FLAG_SKIP_SIDE_EFFECTS` w polu `moved`, nie upuszczaj niczego z zawartości bytu blokowego. W ten sposób usuwają bloki polecenia `/setblock`, `/fill` i `/clone` (z wyjątkiem trybu `destroy`) oraz tłoki. Tak samo działa `live_block_set` z flagą `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`.

Sygnały ustawione przez `live_signal_set` zastępują sygnały wynikające ze stanu bloku. W polach `weak` i `strong` na każdą stronę przypadają 4 bity. Najmniej znaczące bity odpowiadają stronie 0 (spód). Pole `analog` określa odczyt komparatora od 0 do 15, przy czym -1 oznacza brak odczytu. Żeby komparator w ogóle sprawdzał blok, jego definicja musi zawierać `analog: 1b`. Sama funkcja nie wysyła powiadomień, więc potem wywołaj `live_block_update` z flagą `LIVE_UPDATE_NEIGHBORS` lub `LIVE_UPDATE_COMPARATORS`.

### Byty blokowe {#block-entities}

W definicji bloku pole `block_entity` wskazuje typ bytu blokowego, a w definicji typu pole `blocks` wskazuje blok. Serwer tworzy i usuwa byt blokowy razem z blokiem, więc wtyczka nie musi go tworzyć. Dla każdego bytu blokowego instancja przechowuje własną strukturę, którą wyszukuje według świata i położenia.

Funkcja `live_block_entity_write` przyjmuje dane do zapisania oraz dane wysyłane do klientów. Każda z tych części ma postać bezimiennego tagu złożonego w binarnym formacie NBT. Pusty ciąg bajtów pozostawia daną część bez zmian. Każdy zapis zastępuje cały tag, więc zawsze podawaj go w całości. Po włączeniu opcji `send` wszyscy gracze, którzy widzą chunk, od razu dostają część przeznaczoną dla klientów.

```calx
/// Saves a machine, and shows it to those who see it.
fn write_machine(c: LiveCtx, world: World, x: i32, y: i32, z: i32, heat: i32, lit: bool) ! AbiError {
    try c.live_block_entity_write(world, x, y, z, try nbt("\{heat: {heat}\}"), try nbt("\{lit: {lit}\}"), true)
}
```

Polecenia, struktury i przedmioty mogą zapisywać dane NBT w bycie blokowym bez udziału wtyczki. Informuje o tym wywołanie `block_entity_data`, w którym po 24 bajtach opisujących świat, położenie i stan następują dane NBT. Zwykle wywołanie to następuje po `place`, ale polecenia `/setblock` i `/fill` z opcją `strict` pomijają `place`. Dlatego również tutaj obsłuż byt blokowy, którego instancja jeszcze nie zna. Od API 1.173 dotyczy to też `live_block_entity_write` innej wtyczki, a jej `live_block_entity_read` najpierw pyta przez `block_entity_read`. Dzięki temu wtyczka przenosząca bloki zabiera też to, co trzymasz w pamięci.

### Generatory mobów {#spawners}

Od wersji API 1.158 możesz odczytać wczytany generator za pomocą `LiveSpawner.read` (`live_spawner`), a wczytany wagonik z generatorem za pomocą `read_cart` (`live_cart_spawner`). `player_in_range` sprawdza, czy jest gracz spełniający warunki. `spawner_blocks_work` osobno podaje wartość reguły gry. Przykład wydłuża krótkie odliczanie do 200 ticków i pozostawia oczekujący reset bez zmian.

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

Użyj `edit` (`live_spawner_edit`) lub `edit_cart` (`live_cart_spawner_edit`) dla tego samego celu. Obie metody wysyłają tylko zmienione wartości liczbowe i zwracają false, gdy nic się nie zmienia. Jeśli zmienisz `next_spawn` lub `potentials`, `edit` kończy się błędem `bad_argument`.

`LiveSpawner.reset` (`live_spawner_reset`) i `reset_cart` (`live_cart_spawner_reset`) od razu ustawiają opóźnienie. Jeśli co najmniej jedna waga jest dodatnia, reset losuje następnego moba. Wysyła zdarzenie 1 bez próby utworzenia moba. Jeśli ochrona nie pozwala na zmianę lub reset, wywołanie zwraca `conflict`. Wagonik obsługiwany przez inny region też daje `conflict`, nawet przy samym odczycie. Cel, który nie jest wczytany lub nie jest generatorem, daje `not_found`.

`LiveTrialSpawner.read` (`live_trial_spawner`) służy tylko do odczytu generatora prób. Zarówno `normal`, jak i `ominous` zawierają obowiązujące reguły w `rules`, ich źródło w `source` i ewentualny zapisany klucz w `key`. `TrialSource.Missing` oznacza, że przeładowanie usunęło wpis, gdy blok był wczytany, więc obowiązują reguły zastępcze. Nazwa, która nie istniała przy wczytywaniu bloku, ma źródło `Default`. Późniejsze wersje mogą dodać źródła, które odczytasz jako `Other`. `can_spawn` sprawdza tylko poziom trudności i reguły gry. Wszystkie trzy odczyty dają `budget_exceeded` przy ponad 1 MiB danych.

## Byty {#entities}

| Funkcja | Działanie |
| --- | --- |
| `live_entities`, `live_entity` | Odczyt bytów z danego obszaru według rodzajów `LIVE_ENTITIES_*` lub jednego bytu w postaci struktury `LiveEntity`. |
| `live_entity_by_uuid`, `live_entity_numbered` | Wyszukiwanie bytu po UUID lub po identyfikatorze sieciowym z pakietu klienta. |
| `live_player_hook`, `live_hook_pull` | Znajdź haczyk gracza i pociągnij żyłkę bez jej zwijania. Pusty haczyk daje false. |
| `live_hook_retrieve` | Zwiń żyłkę wędką w ręce 0 lub 1. Wywołanie obsługuje zdobycz i zwraca koszt wytrzymałości. Samodzielnie zastosuj ewentualne zużycie. Wywołanie nigdy nie zarzuca wędki ponownie. Nie odtwarza dźwięku. |
| `live_hook_state`, `live_hook_timer_set`, `live_hook_restart`, `live_hook_edit` | Odczytaj rzut, zmień czas do przypłynięcia, brania lub ucieczki ryby, każ mu czekać na rybę od nowa albo wybierz, z czego losowane są późniejsze oczekiwania. Zobacz [rzuty wędką](entities.md#fishing-casts). |
| `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit` | Odczytaj pocisk, zmień strzałę bezpośrednio lub sprawdź możliwy cel. |
| `live_entity_spawn`, `live_item_spawn`, `live_entity_remove` | Dodawanie bytu, upuszczanie stosu przedmiotów i usuwanie bytu. |
| `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_level` | Umieszczanie bytu we wskazanym miejscu, przesuwanie go na tyle, na ile pozwalają bloki, ustawianie jego prędkości i przenoszenie go do innego świata. |
| `live_entity_set` | Ustawia jedną właściwość liczbową wskazaną przez `LIVE_FIELD_*`, na przykład zdrowie w połówkach serca, czas palenia się w tickach lub odległość upadku w blokach. |
| `live_entity_get` | Odczytuje `LIVE_FIELD_FISHING_MAX_DISTANCE` dla haczyka, jedno z poniższych pól ruchu lub [to, co robi mob](entities.md#mob-states). Inne wartości udostępniają `live_entity` i `live_entity_read`. |
| `live_mob_link`, `live_mob_link_set` | Byt, z którym mob jest powiązany lub za którym goni: cel języka żaby, lama z przodu lub z tyłu w karawanie, ryba, za którą płynie ławica, cel moba, cel każdej z głów withera. |
| `live_mob_spot`, `live_mob_spot_set` | Blok, który pamięta mob: szafa grająca otuszka, cel lotu nietoperza, skarb delfina. Typy dla nich znajdziesz w sekcji [Stany mobów](entities.md#mob-states). |
| `live_entity_read`, `live_entity_write` | Odczyt i scalanie zapisanych danych bytu tak jak w poleceniu `/data`. Te funkcje działają wolniej od pozostałych. |
| `live_entity_kept`, `live_entity_keep` | Dostęp do własnych danych wtyczki przechowywanych w dowolnym bycie i zapisywanych razem z nim. |
| `live_entity_hurt`, `live_entity_attacked`, `live_entity_effect`, `live_entity_event`, `live_entity_swing` | Zadawanie obrażeń, stosowanie skutków ataku, dodawanie lub usuwanie efektu, wysyłanie zdarzenia bytu do klientów i wykonywanie zamachu ręką. |
| `live_entity_sounds` | `EntitySounds.read(ctx, who)` z `calcite.sounds` odczytuje ustawienia dźwięku nawet dla wyciszonego bytu. Podaj typ obrażeń jako ostatni argument, aby sprawdzić dźwięk zranienia. `fall(5)` wybiera dźwięk ciężkiego upadku. |
| `live_entity_hurt_animation` | Natychmiast pokazuje trafienie bez obrażeń. Przyjmuje te same argumenty co `entity_hurt_animation`. |
| `live_entity_ride`, `live_entity_riders`, `live_entity_seat`, `live_entity_held` | Obsługa jazdy, sprawdzanie listy pasażerów i ustalanie miejsca, w którym siedzi pasażer. |
| `live_raider`, `live_raider_join`, `live_raider_leave` | Przed użyciem identyfikatora najazdu sprawdź `raid_status`. Przed dołączeniem do innego najazdu opuść obecny. Przekaż false do `live_raider_leave`, aby pobliski najazd nie odzyskał najeźdźcy. Ochrona na pozycji najeźdźcy lub w centrum najazdu może zablokować zmianę. |
| `live_raids`, `live_raid_heroes`, `live_raid_set` | Najazdy w świecie, kto walczył w jednym z nich oraz jego poziom omenu lub liczba fal. `Raids` w `calcite.raids` znajduje najazd według identyfikatora lub miejsca. Reguła ochrony w środku najazdu może odrzucić zmianę. |
| `live_entity_stack`, `live_entity_stack_set` | Dostęp do stosu, który byt trzyma, nosi lub sam reprezentuje. Slot wskazuje `LIVE_SLOT_*`. `LIVE_SLOT_ITEM` odczytuje lub zastępuje cały stos wraz z komponentami. Ramka i mała lub duża kula ognia przyjmują jeden przedmiot. Po wyczyszczeniu kula ognia odzyskuje ognistą kulę, a strzała i trójząb domyślny stos do podniesienia. Wyświetlacz przedmiotów zachowuje pozostałe ustawienia. Ten slot nigdy nie otwiera ekwipunku pojazdu. Przed 1.93 obejmował tylko upuszczone przedmioty i typy wtyczek. Pozostałe dają `bad_argument`, także inne rzucone przedmioty. Trójząb w locie zachowuje lojalność i połysk, z którymi został rzucony. |
| `live_entity_slot`, `live_entity_client`, `live_entity_spawn_data`, `live_entity_extra` | Przekazywanie klientom synchronizowanych wartości, danych potrzebnych, gdy byt staje się widoczny, własnego pakietu moda tworzącego byt oraz synchronizowanych wartości dla bytów spoza wtyczki. |
| `live_entity_box`, `live_entity_through`, `live_entity_block_effects` | Dostęp do bryły ograniczającej bytu, bloku, przez który byt przechodzi, i efektów wywieranych na byt przez bloki, w których się znajduje. |
| `live_entity_watch` | Zgłasza zapotrzebowanie na wywołania `entity_load`, `entity_unload` i `entity_tick` dla bytów określonego typu z podstawowej wersji gry lub na wywołanie `item_come`. |
| `live_watchers` | Zwraca graczy, którzy widzą ten byt. |
| `live_collide`, `live_clip`, `live_clip_hits` | Sprawdzanie, jak daleko można przesunąć prostopadłościan i co przecina dany odcinek. |

`live_clip` nadal zwraca jeden `LiveHit`. `live_clip_hits` zwraca `LiveRayHit` dla każdego trafienia. Pole `fluid` ma wartość 0 dla bloku lub 1 dla płynu. W jednej komórce mogą wystąpić oba trafienia, zaczynając od bliższego. Przy dokładnie równych odległościach pierwsze jest trafienie bloku. Po wyłączeniu płynów trafienia bloków są takie jak wcześniej. Końce odcinka pozostają bez zmian, a niedostępne komórki są pomijane.

`Ray.directed` przyjmuje początek, niezerowy kierunek i skończony zasięg w blokach. `Ray.first_block` przekazuje każde trafienie bloku lub płynu do filtra jako `LiveRayHit` i zwraca pierwsze pasujące trafienie jako `LiveRayHit?`. Przykład `first_water` pomija bloki, nawet ściany.

`Ray.first` sprawdza też bryły zwrócone przez `live_entities` dla podanej maski. Obie listy są odczytywane przed filtrowaniem. Początek wewnątrz bryły bytu oznacza trafienie w punkcie początkowym bez ściany. Odcinek zerowej długości nie ma celu. `padding` od 0 do 4096 powiększa tylko bryły bytów.

Wynikiem może być `RayTarget.Block(LiveRayHit)`, `RayTarget.Fluid(LiveRayHit)` lub `RayTarget.Entity`. Byt ma pierwszeństwo tylko wtedy, gdy jest bliżej niż zaakceptowane trafienie bloku lub płynu o więcej niż `1e-7` bloku. Jeśli promień wychodzi z oczu gracza, wyklucz tego gracza tak jak w `aim`.

`inside` ma wartość 1, gdy punkt w jednej tysięcznej długości pierwotnego odcinka leży wewnątrz kształtu. Wynik zachowuje ten punkt. Tylko przy porównywaniu odległości `Ray.first` przyjmuje dla takiego trafienia odległość zero, jeśli początek leży w trafionej komórce. Komórka obejmuje dolne granice współrzędnych, ale nie górne.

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

`source` wskazuje regulator głośności z `SoundSource`. Zombie ma własny odgłos kroków w `step`. Jeśli brakuje `step`, sprawdź `step_from_block`. U gracza ma ono wartość `true`, więc dźwięk zależy od bloku pod stopami. U pszczoły ma wartość `false`, więc nie ma zwykłego odgłosu kroków. Tylko moby mają `volume` i `ambient_interval`. Odstęp mierzy się w tickach. Manekin nie ma żadnego z tych pól.

`ambient` zależy od bieżącego stanu bytu. Utopiec w wodzie zwraca `minecraft:entity.drowned.ambient_water`. Gdy gra wybrałaby dźwięk losowo, odczyt zwraca zwykły odgłos. Nie zmienia stanu ani nie zużywa liczb losowych. Koń szkielet zwraca `minecraft:entity.skeleton_horse.swim` w polu `swim`. Prawidłowa część ciała smoka ma podstawowe dźwięki pływania i plusku bez odgłosów samego smoka.

Od wersji API 1.130 wywołanie `ctx.live_entity_get(e, LIVE_FIELD_AIR_DRAG)` podaje część prędkości pionowej zachowywaną w powietrzu. `LIVE_FIELD_DEFAULT_GRAVITY` podaje się w blokach na tick do kwadratu i obejmuje bieżące modyfikatory atrybutów. Wagonik ma 0,04, a w wodzie 0,005, natomiast kałamarnice zawsze mają 0,08. `LIVE_FIELD_GRAVITY` to ta sama liczba albo 0, gdy grawitacja jest wyłączona. Te pola tylko do odczytu opisują wartości przed efektami takimi jak powolne opadanie. Same nie wystarczą do przewidzenia następnej prędkości.

Trzy pola są dostępne dla mobów, stojaków na zbroję, upuszczonych przedmiotów, kul doświadczenia, zapalonego TNT, spadających bloków, łodzi, wagoników, strzał, trójzębów i zwykłych pocisków miotanych, w tym śliny lamy. Inne byty, w tym gracze, kule ognia, rakiety, haczyki i własne typy, zwracają `unsupported`. Po usunięciu bytu sprawdź, czy zwrócono `stale_handle`.

`live_entity_swing_animation(entity, hand, kind, duration, to_self)` przyjmuje te same argumenty co `entity_swing` i działa od razu. W pierwszej połowie wymachu nie można rozpocząć kolejnego. Może go też zablokować przedmiot w ręce gracza. `live_entity_swing` nadal stosuje uderzenie trwające sześć ticków.

Własny typ bytu [zarejestruj](registries.md#what-can-be-registered) podczas ładowania wtyczki. Stan bytu przechowuj tak jak stan bytu blokowego. W pamięci trzymaj strukturę, a dane, które mają przetrwać, zapisuj za pomocą `live_entity_keep`. Przy `entity_unload` jest już za późno na zapis. Zapisuj dane na bieżąco przy każdej zmianie albo w odpowiedzi na `entity_save` zwróć dane NBT do zachowania. Serwer wysyła to wywołanie tuż przed zapisem lub odczytem bytu.

```calx
/// Puts a cart of the plugin's at a place, with what it carries kept on it.
fn add_cart(c: LiveCtx, kind: RegistryEntry, world: World, x: f64, y: f64, z: f64, load: i32) -> Entity ! AbiError {
    let cart = try c.live_entity_spawn(world, kind, Location { world: world.raw, x: x, y: y, z: z, yaw: 0.0f32, pitch: 0.0f32 }, [])
    try c.live_entity_keep(cart, try nbt("\{load: {load}\}"))
    return cart
}
```

Uchwyt jest ważny, dopóki byt pozostaje w swoim świecie. Po przeniesieniu do innego świata powstaje tam nowy byt z nowym uchwytem, który zwraca `live_entity_level`. Gracze zachowują swoje uchwyty. Gdy byt zniknie, `live_entity` zwraca `not_found`, a `live_entity_get` zwraca `stale_handle`. To normalna sytuacja, którą trzeba uwzględnić przy każdym wywołaniu.

Wywołanie `entity_dismount` pozwala wtyczce wybrać miejsce, w którym znajdzie się zsiadający pasażer. Zwróć `Vec3` lub pozostaw wybór serwerowi, nie zwracając niczego. Wywołanie `entity_seen` dotyczy tylko bytów, dla których w `live_entity_spawn_data` ustawiono opcję `when_seen`. W odpowiedzi zwróć dane przeznaczone dla danego gracza. Serwer wysyła klientom byt typu zdefiniowanego przez wtyczkę dopiero po jego `entity_load`. Dzięki temu klienci otrzymają na czas wszystko, co tam ustawisz, również dla bytu przywołanego poleceniem `/summon`.

### Pociski {#projectiles}

Użyj `calcite.projectiles` w natywnej instancji z uprawnieniem `live`. `ProjectileState.read` zwraca rodzinę, opcjonalny UUID właściciela i flagi lotu. Rodzina dodana przez późniejszy serwer przychodzi jako `Other` ze swoim numerem. UUID właściciela może składać się z samych zer. Pola, które nie dotyczą pocisku, mają wartość `none`. Liczniki ze znakiem zachowują zapisane wartości. Dla strzał i trójzębów `grounded_ticks` zlicza ticki do zniknięcia i może się wyzerować.

Ten przykład wydłuża czas świecenia po trafieniu widmową strzałą do 120 ticków, jeżeli strzała może teraz trafić w cel. Zmiana pozostaje przypisana do strzały, nawet jeśli trafi ona w inny cel.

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

`ProjectileState.can_hit` sprawdza właściciela, pojazd, drużynę, wcześniejsze kontakty i części smoka. Nie powoduje trafienia, nie wywołuje zdarzenia ani nie nadaje uprawnień. Zasięg, ochrona i obrażenia podlegają osobnej ocenie. `projectile_hit_entity` nadal umieszcza żądanie trafienia w kolejce.

Użyj `ArrowEdit` dla strzał zwykłych i widmowych. Ustaw co najmniej jedno pole. `pickup` przyjmuje 0 (nigdy), 1 (dozwolone) lub 2 (tylko w trybie kreatywnym). `critical` to wartość logiczna, `pierce` mieści się w zakresie od 0 do 127, a `base_damage` musi być liczbą skończoną od 0 do 2147483647 włącznie. Tylko widmowe strzały przyjmują `glow_ticks` o wartości co najmniej 0.

`apply` sprawdza całą zmianę i zachowuje ruch oraz historię kontaktów. Zwraca true po zmianie, a false przy równoważnych wartościach. Późniejszy błąd wtyczki nie cofa zmiany. Nieprawidłowy uchwyt daje `bad_handle`, brak bytu `stale_handle`, a byt zdalny lub w innym świecie `out_of_region`. Zły typ lub nieprawidłowa zmiana daje `bad_argument`, a wstrzymana obsługa kontaktu `conflict`.

## Gracze {#players}

| Funkcja | Działanie |
| --- | --- |
| `live_player` | Zwraca położenie, zasięg, tryb gry, wybrany slot, poziom głodu, poziomy doświadczenia i flagi w postaci struktury `LivePlayer`. |
| `live_player_stack`, `live_player_stacks`, `live_player_stack_set`, `live_player_give` | Dostęp do ekwipunku gracza, od slotu 0 do 40. |
| `live_player_cooldown`, `live_player_using` | Czas do ponownego użycia przedmiotu i stan przytrzymania przycisku użycia. |
| `live_player_stack_cooldown` | Grupa stosu z `use_cooldown` lub identyfikator przedmiotu, jeśli nie ma grupy. |
| `live_player_grant`, `live_player_stat_add`, `live_player_stat_value` | Zaliczanie kryterium postępu, zwiększanie wartości statystyki i jej odczyt. |
| `live_player_revoke` | Cofanie zaliczenia kryterium postępu lub wszystkich kryteriów. [`calcite.advancements`](players.md#advancements) odczytuje je wraz z czasem. |
| `live_player_stat_edit` | Poprawia statystykę bez zmiany punktów. |
| `live_may_build`, `live_may_build_as`, `live_may_use` | Sprawdzanie, czy ochrona miejsca odrodzenia, granica świata, zabezpieczenia innych wtyczek i tryb gry pozwalają graczowi zmienić blok. Można też sprawdzić gracza, który jest poza grą. |
| `live_guarded` | Sprawdza, czy zabezpieczenia innych wtyczek pozwalają samej wtyczce wprowadzać zmiany w danym miejscu. |

Gracz ma dwa uchwyty. Jego własny uchwyt przyjmuje `live_player`, a uchwyt jego bytu, `LivePlayer.entity`, przyjmują funkcje obsługujące byty. Zanim wtyczka zmieni blok w imieniu gracza w sytuacji, w której podstawowa wersja gry sama nie sprawdza jego uprawnień, wywołaj `live_may_build` i `live_may_use`. Serwer nie wykonuje żadnego z tych sprawdzeń przy `live_block_set`. Nadal obowiązuje ochrona przed zmianami ze strony wtyczek ustawiona przez inną wtyczkę za pomocą `world_guards_set`. Próba zmiany bloku, bytu lub pojemnika w chronionym miejscu zwraca `conflict`. Funkcje `live_block_set` i `live_block_break` zwracają wtedy fałsz, a `live_act` nic nie robi. Wtyczka wciąż może modyfikować w tym miejscu własne byty i byty blokowe, ale nie może dodawać nowych.

Gdy wtyczka coś przenosi, w jednym wywołaniu zabiera obiekt, a w drugim umieszcza go w nowym miejscu. Może się zdarzyć, że serwer odrzuci tylko pierwsze wywołanie. Maszyna na skraju chronionego obszaru mogłaby wtedy skopiować stojącą tam skrzynię wraz z zawartością albo co tick kopiować leżący tam przedmiot. Zanim więc cokolwiek zabierzesz lub umieścisz, sprawdź każdą pozycję za pomocą `live_guarded`. Traktuj obiekty w chronionych miejscach tak, jakby ich nie było. Wynik 2 oznacza, że wtyczka nie może nic zmienić w danym miejscu, 1 oznacza, że chronione są tylko inne miejsca, a 0 oznacza brak ochrony w całym świecie. W ostatnim przypadku wystarczy jedno sprawdzenie.

Podczas wywołania live inne wtyczki otrzymują zdarzenia `"entity_damage"` i `"entity_heal"`. Ich funkcje obsługi mogą zmienić lub anulować skutki działania wtyczki wobec gracza lub moba. Gdy anulują uderzenie, `live_entity_hurt` zwraca fałsz, nie dochodzi do odrzutu ani wywołania `entity_hit` i nie wypadają żadne przedmioty. Najpierw serwer sprawdza zabezpieczenia. Jeśli blokują uderzenie, nie pyta już żadnej wtyczki. Podczas własnych wywołań live wtyczka nie obsługuje tych dwóch zdarzeń. Serwer pomija również funkcje obsługi należące do wtyczki, której usługa jest właśnie wykonywana w ramach tego wywołania lub która obsługuje wywołane przez nie zdarzenie. Byt typu zdefiniowanego przez wtyczkę nigdy nie wywołuje tych zdarzeń. Jak zwykle otrzymuje wywołanie zwrotne `hurt`. Zmiany wprowadzone przez funkcje obsługi wchodzą w życie po zakończeniu wywołania live, z wyjątkiem tego, co funkcje te przekazują uderzonemu graczowi. W tym czasie nie mogą ładować chunków ani tworzyć światów, a ich czas wykonania wlicza się do czasu wywołania live. `live_explode_with_source` i `live_explode_at` wywołują `"explosion"` w trakcie wywołania live. Funkcje obsługi wtyczki wywołującej nie są uruchamiane. Czas pozostałych wlicza się do czasu wywołania live.

Wywołania dotyczące kliknięcia trafiają do wtyczki, zanim serwer podejmie jakąkolwiek akcję. Odpowiedź 1 oznacza, że wtyczka obsłużyła kliknięcie. Serwer nie użyje wtedy bloku, nie umieści przedmiotu ani nie zapyta instancji live innych wtyczek. Odpowiadaj tak tylko wtedy, gdy twoja wtyczka rzeczywiście obsługuje dane kliknięcie.

### Statystyki gracza {#player-statistics}

`StatisticKind.Mined` zlicza bloki. `Crafted`, `Used`, `Broken`, `PickedUp` i `Dropped` zliczają przedmioty. `Killed` i `KilledBy` zliczają typy bytów. `from_entry` sprawdza rejestr także wtedy, gdy blok i przedmiot mają tę samą nazwę.

```calx
import calcite.{AbiError, LiveCtx, Player, RegistryEntry}
import calcite.statistics.{StatisticKind}

pub fn award_uses(ctx: LiveCtx, player: Player, item: RegistryEntry) -> i32 ! AbiError {
    let uses = try StatisticKind.Used.from_entry(ctx, item)
    try uses.award(ctx, player, 2)
    return try uses.value(ctx, player)
}
```

`named` przyjmuje krótki identyfikator lub identyfikator z przestrzenią nazw. Wbudowane liczniki wybiera się wyłącznie po nazwie, jak w `StatisticKind.Custom.named("jump")`. Serwer sprawdza nazwę przy każdym odczycie lub zwiększeniu licznika. Nieznana nazwa daje `not_found`. Znana statystyka zaczyna się od zera.

`award` domyślnie dodaje jeden. Zero lub liczba ujemna daje `bad_argument`. Serwer ogranicza wartość licznika do `2147483647` i jak zwykle aktualizuje powiązane cele na tablicy wyników.

`set_count`, `increase` i `decrease` korygują licznik i zwracają nową wartość. Opcjonalna oczekiwana wartość obejmuje przyrosty uzyskane już w tym ticku. Różnica daje `conflict`. Dodawanie i odejmowanie wymagają dodatniej liczby. Wynik spoza zakresu od 0 do 2147483647 daje `bad_argument`. W obu przypadkach błędu licznik pozostaje bez zmian.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.statistics.{StatisticKind}

pub fn undo_jump(ctx: LiveCtx, player: Player, displayed: i32) -> i32 ! AbiError {
    let jumps = StatisticKind.Custom.named("jump")
    return try jumps.decrease(ctx, player, expected: some(displayed))
}
```

`add_objective` tworzy cel na tablicy wyników dla wbudowanej statystyki. Podaj `none`, aby użyć domyślnego tytułu. Istniejący cel pozostaje bez zmian, a wywołanie zwraca `false`. Przyznawanie i zerowanie wpływają na punkty. Korekty zachowują wynik. Może on śledzić inną statystykę. Nowy cel pozostaje po usunięciu wtyczki, więc umieść w nazwie jej ID.

## Pojemniki i stosy przedmiotów {#containers-and-stacks}

Zapis stosu zaczyna się od identyfikatora przedmiotu nadanego w czasie działania serwera, zapisanego jako `u32`, oraz liczby przedmiotów zapisanej jako `i32`. Obie liczby są w porządku little-endian. Dalej następują komponenty przedmiotu w postaci bezimiennego tagu NBT, o ile przedmiot je ma. Pusty ciąg bajtów oznacza pusty stos. Identyfikator przedmiotu to 32 najmniej znaczące bity uchwytu zwracanego przez `id_resolve(REGISTRY_ITEM, ...)`.

| Funkcja | Działanie |
| --- | --- |
| `live_container`, `live_container_read`, `live_container_set` | Sprawdzanie liczby slotów oraz odczyt i ustawianie ich zawartości w skrzyni, piecu lub innym pojemniku we wskazanym miejscu. |
| `live_container_side`, `live_container_may` | Sprawdzanie, które sloty są dostępne z danej strony oraz czy można włożyć lub wyjąć stos. |
| `live_storage_read`, `live_storage_move` | Dostęp przez podaną stronę do magazynu zasobów innej wtyczki, odczytywanego tak jak `Storage<T>` w Transfer API Fabrica: widoki przedmiotów, płynów lub energii, wkładanie i wyjmowanie do podanej ilości albo samo sprawdzenie, ile zostałoby przeniesione. |
| `live_stack_encode`, `live_stack_decode`, `live_stack_json` | Kodowanie stosu w formacie pakietu, odczyt z pakietu lub z pliku JSON receptury. |
| `live_item`, `live_item_info`, `live_burn_time` | Domyślne komponenty przedmiotu, blok, który stawia, i to, czy mieści się w przedmiotach-kontenerach, oraz czas jego spalania. |
| `live_fluid_info` | Jaki jest płyn w danym świecie, jako `calcite.fluids.FluidInfo`: klucz tłumaczenia, blok, wiadro, przepływ i fizyka. |
| `live_craft` | Zwraca wynik wytwarzania dla danego układu przedmiotów w siatce. |
| `live_craft_preview` | Przekaż stosy live wierszami do `calcite.crafting.preview(ctx, world, width, height, grid)`. Otrzymasz `recipe`, `result`, siatkę `matrix` po jednym wytworzeniu oraz `overflow` na przedmioty, które się nie zmieściły, każdy ze swoim `slot`. Wywołanie nie przenosi przedmiotów i nie wywołuje zdarzeń gracza. Dotyczy wytwarzania w siatce gracza lub w stole rzemieślniczym: wytwarzacz wyrzuca wszystko, co zwraca receptura, i nigdy nie używa receptury oznaczonej `player_only`. |
| `live_station_preview` | W `calcite.stations` użyj `cooking` z obiektem `Cooker` z `calcite.recipes` do obróbki cieplnej, `brewing` do sprawdzenia butelki i składnika do warzenia, `stonecutting` do pobrania wszystkich opcji w kolejności z menu lub `smithing` do sprawdzenia szablonu, przedmiotu bazowego i dodatku. Przekaż bajty stosów w formacie Live. Brak szablonu lub dodatku oznacz przez `[]`. Przy obróbce cieplnej, warzeniu i kuciu otrzymasz `none`, gdy żadna receptura nie pasuje. Sprawdź też `result` dla dopasowanej receptury. Przy ponownym nałożeniu tego samego zdobienia zbroi receptura pasuje, ale nie powstaje żaden przedmiot. |
| `live_act`, `live_dispense` | Użycie stosu tak, jak zrobiłby to gracz (bez udziału gracza) lub dozownik. |

Aby leje, podajniki i wytwarzacze mogły korzystać z bloku wtyczki, dodaj `container: 1b` do jego definicji i obsłuż w instancji trzy wywołania. W odpowiedzi na `container_read` zwróć bajt o wartości 1 i sloty dostępne z danej strony. W odpowiedzi na `container_may` podaj, czy można włożyć lub wyjąć stos. Wywołanie `container_set` przekazuje nowy stos dla danego slotu. Obsłuż też `container_fits`, zwracając bajt o wartości 1 i wszystkie sloty, do których wolno włożyć dany stos i w których jest na niego miejsce. Jedno takie wywołanie dla wszystkich slotów zastępuje osobne wywołania `container_may` dla każdego z nich. To jedyne wywołanie, jakie wykonuje lej nad pełnym pojemnikiem. Instancja live innej wtyczki też do niego dotrze tylko wtedy, gdy definicja ma również `container_shared: 1b`; bez tego klucza jej wywołania zwracają `not_found`, a instancja nie jest pytana, choć leje nadal działają.

Instancje innych wtyczek też mają dostęp do bloku przez funkcje `live_container`. Ich wywołania wyglądają jak wywołania leja, a gdy nie pytają przez żadną stronę, strona ma wartość 6. Podczas odpowiadania instancja nie może zaglądać do pojemników trzeciej wtyczki: wynikiem jest wtedy `not_found`, tak samo jak przy pojemniku należącym do samej wtyczki. `budget_exceeded` oznacza, że wyczerpał się czas w ticku na inne wtyczki i właściciel nie został zapytany, więc spróbuj ponownie w późniejszym ticku. `service_failed` oznacza, że został zapytany i zawiódł. Wtyczka z `api_version` poniżej 1.138 w obu przypadkach otrzymuje `not_found`. Właściciele powinni najpierw sprawdzać, a zapisywać na końcu: po `service_failed` z `live_container_set` stos mógł mimo to zostać zapisany. Po wyczerpaniu czasu w ticku można jeszcze coś włożyć tylko do magazynów, a nie do pojemników. Dotarcie do pojemników innej wtyczki jest dostępne od API wtyczek 1.64; starszy serwer zwraca tam `not_found`, więc wywołujący, który obsługuje starsze serwery, powinien najpierw sprawdzić, że `ctx.abi_version()` wynosi co najmniej `0x10040` (1.64).

Aby instancja innej wtyczki miała dostęp do magazynu zasobów tej wtyczki, definicja bloku musi mieć `storage: 1b`, a instancja musi odpowiadać na dwa wywołania, `storage_read` i `storage_move`, tak jak Transfer API Fabrica odczytuje `Storage<T>` oraz wkłada i wyjmuje zasoby. Rodzaj to `StorageKind`: przedmiot, płyn lub energia. Wariant jest pusty, gdy nie ma zasobu, a dla energii zawsze. W pozostałych przypadkach jest to identyfikator zasobu z czasu działania jako `u32`, a po nim, jeśli zasób ma komponenty, nienazwany binarny znacznik złożony NBT. Widok to długość wariantu jako `u32`, wariant oraz ilość i pojemność jako `i64`. Wszystkie liczby są w formacie little-endian. Ilości to liczba przedmiotów, jednostki droplet płynu (81000 na wiadro) lub jednostki energii. `storage_read` nie zwraca niczego, jeśli blok nie ma po tej stronie magazynu tego rodzaju. W przeciwnym razie zwraca bajt 1 i każdy widok dostępny przez tę stronę, poprzedzony jego długością jako `u32`. `storage_move` otrzymuje rodzaj, największą ilość, `take`, `simulate` i wariant, a zwraca ilość, która została przeniesiona lub zostałaby przeniesiona, jako `i64`. Przy `simulate` niczego nie zmienia. Blok bez `storage` daje `not_found` i nie jest pytany. Porównuj komponenty jako NBT, a nie bajt po bajcie, bo ich klucze mogą mieć dowolną kolejność. Bez komponentów nie ma znacznika złożonego, a pusty jest nieprawidłowy.

Instancje innych wtyczek mają dostęp do magazynu przez `live_storage_read` i `live_storage_move`. Gdy nie podają strony, używają wartości 6, a rodzaj określają przez `StorageKind`. Rzeczywiste przeniesienie (`simulate` ma wartość false) w chronionym bloku daje `conflict`, zanim właściciel zostanie zapytany. Odczyt i symulacja nie. Podczas odpowiadania instancja nie może zaglądać do magazynu trzeciej wtyczki: wynikiem jest wtedy `not_found`, tak samo jak przy magazynie należącym do samej wtyczki. `budget_exceeded` oznacza, że wyczerpał się czas w ticku na inne wtyczki i właściciel nie został zapytany, więc spróbuj ponownie w późniejszym ticku. `service_failed` oznacza, że został zapytany i zawiódł. Właściciele powinni najpierw sprawdzać, a zapisywać na końcu: po `service_failed` z rzeczywistego przeniesienia przez `live_storage_move` zasób mógł mimo to zostać przeniesiony i żadna transakcja tego nie cofnie. Dostęp do magazynu innej wtyczki jest możliwy od API wtyczek 1.69. Wywołujący, który obsługuje starsze serwery, powinien najpierw sprawdzić, czy `abi_version()` wynosi co najmniej `0x10045` (1.69).

Wtyczka, która korzysta z magazynu innej wtyczki, może użyć `calcite.transfer` zamiast bajtów. `ItemStorage`, `FluidStorage` i `EnergyStorage` wskazują blok i stronę, a `views`, `insert` i `extract` działają na wartościach z typem. Porównuj warianty przez `same`, bo ich komponenty przychodzą w dowolnej kolejności. Aby przenieść coś z jednego magazynu do drugiego, `move_to` najpierw próbuje na obu końcach, a to, czego drugi nie przyjmie, oddaje z powrotem:

```calx
import calcite.{AbiError, LiveCtx}
import calcite.transfer.{FluidStorage, FluidVariant}

fn pour(ctx: LiveCtx, tank: FluidStorage, into: FluidStorage, fluid: FluidVariant, most: i64) -> i64 ! AbiError {
    let moved = try tank.move_to(ctx, into, fluid, most)
    return moved.amount
}
```

`amount` to ilość, która dotarła. `unconfirmed` to ilość, której żaden koniec nie potwierdza: gdy zawiedzie wtyczka celu, mogła już zapisać zasób, więc nie jest on oddawany, bo mógłby się podwoić. Zasób przepada, gdy samo pobranie zużyło prawie cały czas, jaki zostawia watchdog zawieszeń, bo wtedy nie można już zapytać żadnego końca. Najłatwiej o to w `start` albo przy niskim `crash-hang-seconds`. Gdy inna wtyczka chroni któryś z końców, wynikiem jest `conflict`, zanim cokolwiek zostanie przeniesione. Sama symulacja nie sprawdza ochrony, więc zapytaj o `guarded`, jeśli samodzielnie używasz `extract` i `insert`. `calcite.energy` robi to samo dla energii w formie znanej z Team Reborn Energy.

`slot(n)` zawęża magazyn do jednego z jego slotów lub zbiorników, liczonych od 0 tak, jak podaje je `views`: `tank.slot(1).move_to(...)`. Bez `calcite.transfer` służy do tego `live_storage_slot_move`. Właściciel odpowiada wtedy także na `storage_slot_move`, a jeśli jego magazyn nie ma osobno dostępnych slotów, zwraca bajt 0. Wynikiem jest wtedy `unsupported`, tak samo jak przy symulacji, gdy właściciel w ogóle nie odpowiada. To, czego cel ostatecznie nie przyjmie, wraca do tego samego slotu, więc jeśli nic nie można do niego włożyć, pozostaje w `unconfirmed`.

Przedmioty też mogą coś zawierać, np. zbiornik lub bateria. Ich definicja ma wtedy `storage: 1b`, a instancja odpowiada na `item_storage_read` i `item_storage_move`. Inna wtyczka używa `HeldItems`, `HeldFluids` lub `HeldEnergy` z `calcite.transfer` ze stosem z jednym przedmiotem: `fill_from(ctx, tank, ...)` napełnia go z magazynu bloku, a `empty_into(ctx, tank, ...)` opróżnia go do niego. Gdy się kończą, blok jest już zmieniony, a przedmiot tylko w `stack`. Używaj ich więc tylko z przedmiotem, który wtyczka może zmienić, i zaraz potem odłóż `stack` do slotu. Inaczej to, co przeniesiono, będzie podwojone albo przepadnie. `stack` może być wtedy innym przedmiotem albo być pusty, więc zadbaj o miejsce na to, co wróci. Przedmioty z większego stosu są obsługiwane pojedynczo. Dostępne od API wtyczek 1.172.

## Menu {#menus}

Funkcja `live_menu_open(player, menu, title)` otwiera menu i zwraca numer jego okna. W parametrze `menu` możesz podać dowolny typ menu. Typy z podstawowej wersji gry, na przykład `generic_9x1` z rejestru `REGISTRY_MENU`, działają u każdego klienta. Własny typ wtyczki wymaga klienta z modem. Dla pozostałych klientów funkcja zwraca `unsupported`. Jeśli podasz pusty tytuł, serwer nic nie wyśle. Pozwala to wtyczce otworzyć ekran za pomocą własnego komunikatu.

Serwer wyświetla to, co wskaże wtyczka. Sam nie przechowuje zawartości slotów.

| Funkcja | Działanie |
| --- | --- |
| `live_menu_slots` | Określa zawartość wszystkich slotów, w tym 36 slotów gracza, oraz zawartość kursora. Klient otrzymuje tylko różnice. |
| `live_menu_slot` | Wysyła zawartość jednego slotu. |
| `live_menu_number` | Wysyła jedną z wartości liczbowych menu, na przykład stan paska postępu. |
| `live_menu_close` | Zamyka menu bez wywoływania `menu_close`. |

Każde kliknięcie trafia do wtyczki jako `menu_click` ze strukturą `LiveMenuCall`. Zawiera ona slot, przycisk i rodzaj kliknięcia określony przez `LIVE_MENU_INPUT_*`. Wtyczka przenosi stosy, umieszcza stosy gracza w jego ekwipunku za pomocą `live_player_stack_set` i ponownie wywołuje `live_menu_slots`. Serwer sprawdził już, czy gracz ma otwarte właśnie to menu, czy żyje i czy nie jest w trybie widza. Resztę sprawdź we wtyczce. Upewnij się, że slot istnieje, przycisk jest prawidłowy, gracz nadal jest w pobliżu, a blok wciąż jest na miejscu. Wywołaj `live_menu_slots` również po odrzuceniu kliknięcia, ponieważ klient przeniósł już stos po swojej stronie.

## Klienty gry z modem {#clients-with-the-mod}

Klient zgłasza, które kanały obsługuje. Gdy wysyła dane kanałem z przestrzeni nazw wtyczki, na przykład `crystals:grow` dla wtyczki `crystals`, wtyczka otrzymuje wywołanie `LIVE_CALL_PAYLOAD` bez konieczności rejestrowania kanału. Zawiera ono kolejno uchwyt gracza, długość nazwy kanału, nazwę kanału i dane. Bajty pochodzą od klienta, więc sprawdź wszystkie długości i wartości liczbowe oraz upewnij się, że gracz ma prawo wykonać żądaną czynność.

Aby wysłać dane do klienta, zarejestruj kanał podczas ładowania wtyczki za pomocą `channel_register`, a następnie użyj poniższej funkcji.

```calx
/// Sends a payload to a player's client.
fn send(c: LiveCtx, player: Player, channel: String, data: List<u8>) ! AbiError {
    let now = try c.live_player(player)
    try c.custom_payload_send(Connection { raw: now.connection }, channel, data)
}
```

Do odbierania i wysyłania danych potrzebujesz uprawnienia `modded_clients`. Serwer wysyła dane po zakończeniu wywołania. Jeśli w tym samym wywołaniu po zleceniu wysyłki usuniesz byt, serwer wyśle dane przed informacją o usunięciu bytu, gdy klient jeszcze go zna. Aby dotrzeć do wszystkich graczy, którzy widzą blok lub byt, użyj `live_chunk_watchers` i `live_watchers`. W rozdziale [Surowe pakiety i zmodyfikowane klienty gry](raw-packets.md) znajdziesz identyfikatory z rejestrów potrzebne klientowi z modem oraz opis tego, co w zamian widzą gracze bez moda.

## Świat i otoczenie {#the-world-around}

| Funkcja | Działanie |
| --- | --- |
| `live_worlds`, `live_world` | Odczyt listy otwartych światów oraz czasu, pogody, wysokości, poziomu trudności i flag wybranego świata. |
| `live_light`, `live_biome` | Odczyt poziomu oświetlenia i biomu w danym miejscu. |
| `live_environment`, `live_environment_at` | `calcite.environment.dimension(ctx, world)`, `calcite.environment.at(ctx, world, pos)`. Odczytaj zasady wymiaru same lub z uwzględnieniem biomu bloku. Dla łóżka użyj pozycji wezgłowia. Sen i wybór punktu odrodzenia mogą mieć różne warunki. Odczyt nie losuje wartości ani nie wczytuje chunków. |
| `live_sound`, `live_particles`, `live_level_event`, `live_destroy_progress` | Wysyłanie pobliskim graczom dźwięków, cząsteczek, zdarzeń świata i pęknięć na blokach. |
| `live_game_event`, `live_explode` | Powiadamianie czujników sculku i wywoływanie eksplozji. |
| `live_minecart_explode` | Detonuje wagonik z TNT. Obrażenia przypisuje się `igniter`, a przy `none` temu, kto podpalił lont. `speed` podaje się w blokach na tick, a `-1.0` oznacza własną prędkość poziomą wagonika. Przy wyłączonym `tnt_explodes` wywołanie zwraca false i usuwa tylko wagoniki z zapalonym lontem. Obsługa obrażeń może się wykonać, ale nie wystąpi zagnieżdżone zdarzenie `explosion`. |
| `live_explode_with_source` | Wymaga podania bytu źródłowego i wczytania chunku ze środkiem eksplozji. Z `LIVE_EXPLODE_FLAG_INCLUDE_SOURCE` w `flags` eksplozja może zranić i odrzucić również źródło. W obu przypadkach inne wtyczki mogą w zdarzeniu `explosion` zmienić siłę, oszczędzić bloki lub anulować eksplozję. `entities` w zdarzeniu zawiera źródło, jeśli eksplozja może je trafić, ale nie innych graczy. Wywołanie zwraca false, jeśli nie doszło do eksplozji, zwykle dlatego, że ją anulowano. `live_explode` oszczędza źródło i nie wywołuje `explosion` w trakcie wywołania. |
| `live_explode_at` | Wywołuje eksplozję bez bytu źródłowego. Chunk ze środkiem eksplozji musi być wczytany. W zdarzeniu `explosion` pole `source` jest pustym ciągiem znaków, a pola `actor` nie ma. Inne wtyczki mogą zmienić siłę wybuchu, oszczędzić bloki lub anulować eksplozję. Zwraca `false` po anulowaniu i `true`, jeśli doszło do eksplozji, nawet gdy wybuch niczego nie dosięgnął. |
| `live_loot` | Losuje łup z tabeli łupów. |
| `live_portal_exit` | Wskazuje, dokąd prowadzi portal do Netheru. |
| `live_scores`, `live_score_set`, `live_objective_add` | Obsługa celów tablicy wyników. |
| `live_score_triggerable`, `live_score_set_triggerable` | Sprawdź lub zezwól na jednorazowe użycie `/trigger`. Odblokowanie tworzy brakujący wynik o wartości 0. Istniejący wynik zachowuje wartość, wyświetlaną nazwę i format liczby. Po pomyślnym wykonaniu polecenia wynik znów jest zablokowany. |
| `live_team`, `live_team_of`, `live_team_entry` | Wyszukaj drużynę według nazwy lub wpisu albo pobierz wpis bytu. |
| `live_team_members`, `live_team_edit`, `live_team_move` | Wyświetl listę członków, zmień ustawienia lub przenieś kilka wpisów naraz. |
| `live_objective`, `live_objective_edit` | Odczytuje lub zmienia jeden cel na głównej tablicy wyników. |
| `live_score`, `live_score_edit`, `live_score_reset` | Odczytuje, zmienia lub usuwa wynik jednego wpisu. |
| `live_text_resolve` | Wstawia do tekstu wyniki, wartości selektorów i dane NBT. |
| `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data` | Dostęp do położenia i skali mapy oraz znaczników umieszczonych na niej przez wtyczkę. |

W wywołaniu live funkcja `calcite.explosions.explode(ctx, at, power, blocks)` przyjmuje `Location`, siłę od 0 do 128 jako `f32` i tryb `LIVE_EXPLOSION_*` jako `u32`. Zwraca informację, czy doszło do eksplozji. Pozostałe argumenty mają wartości domyślne `fire = false, source = none, include_source = false, damage = ""`. Podaj `some(entity)` jako `source`, aby użyć `live_explode_with_source`. Jeśli `include_source` ma wartość `true` i pominiesz źródło, otrzymasz `bad_argument`.

W przypadku zapalonego TNT, strzały, pocisku miotanego lub kuli ognia podaj `require_owner: true` jako ostatni argument funkcji `explode`. Bieżący właściciel musi być nadal żywym graczem, mobem lub stojakiem na zbroję wczytanym w tym samym świecie. Obrażenia przypisuje się właścicielowi, a bezpośrednie źródło pozostaje bez zmian. Nieprawidłowy typ bytu lub świat powoduje błąd `bad_argument`, a gdy brakuje właściciela, funkcja zwraca `not_found`. W obu przypadkach eksplozja zostaje odrzucona bez szukania zastępstwa. Opcja `include_source` niezależnie określa, czy eksplozja może trafić źródło.

W regionalnej funkcji obsługi zdarzenia `explosion` przekaż do `calcite.explosions.spare_blocks(ctx, mut event, spared)` listę `List<BlockPos>`. Funkcja usuwa pasujące pozycje z bieżącej listy `blocks` i zwraca ich liczbę jako `usize`. Zmiana `power` powoduje ponowne wyznaczenie bloków w zasięgu wybuchu i odrzucenie zmian na liście. Może to zrobić także inna wtyczka, przed twoją funkcją obsługi lub po niej, więc zwrócona liczba nie gwarantuje, że bloki ocaleją. Jeśli miejsce musi pozostać nienaruszone, użyj [`world_guards_set`](api/world.md#world_guards_set).

Od wersji API 1.97 za pomocą `live_particles` można wysłać wibrację do poruszającej się istoty. W `destination` podaj `{type:'minecraft:entity',source_entity:[I;1,2,3,4]}` z jej UUID, a w `arrival_in_ticks` dodatnią liczbę całkowitą. Domyślnie trafia ona do stóp celu. W `destination` można podać `y_offset`, czyli wysokość od stóp, na przykład 1.62 dla oczu stojącego gracza. Cel musi być w tym świecie. Nawet z `far` lub `only` cząstkę widzą tylko gracze śledzący cel oraz sam gracz docelowy.

Funkcja `live_portal_exit` może wymagać załadowania chunków, co jest niemożliwe w trakcie wywołania. Za pierwszym razem zwraca wtedy `conflict`. Od końca tego ticka przez 100 ticków to samo wywołanie zwraca już wynik. Zapamiętaj więc żądanie i ponów je w następnym ticku.

### Drużyny na tablicy wyników {#scoreboard-teams}

Wywołania na żywo dotyczą istniejących drużyn. Zmiany można odczytać od razu. Zwykłe wywołania tworzące, usuwające lub formatujące drużynę albo przypisujące gracza nadal trafiają do kolejki.

`LiveTeam.named` wyszukuje dokładną nazwę. Dla wpisu bez drużyny `LiveTeam.of` zwraca `none`. Bezpośrednie wywołanie `live_team_of` zwraca wtedy zero bajtów. Klucz `key` łączy nazwę z dodatnim numerem seryjnym. Po ponownym uruchomieniu serwera lub odtworzeniu drużyny pobierz nowy klucz.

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

`key.members(ctx)` odczytuje pełną listę członków. `key.edit` zachowuje pominięte ustawienia i zwraca true tylko w razie zmiany.

`move_members` sprawdza wszystkie wpisy przed przeniesieniem. Podaj od 1 do 256 różnych wpisów. Użyj `none` jako źródła dla wpisów bez drużyny lub jako celu, aby opuścić drużynę. Zmiana przynależności lub numeru seryjnego powoduje błąd `conflict`.

Od API 1.171 `LiveTeam.names(ctx)` podaje nazwy wszystkich drużyn. `LiveTeam.all(ctx)` odczytuje drużyny, których nazwy nie są puste i mieszczą się w limicie 128 bajtów UTF-8 dla `live_team`. `key.add(ctx, holders)` dodaje do drużyny dowolną liczbę wpisów i usuwa je z dotychczasowych drużyn. Jeśli któryś należy do drużyny o dłuższej nazwie, żaden nie jest przenoszony, a wynikiem jest `budget_exceeded`. `key.take_off(ctx, holders)` usuwa te, które do niej należą, a pozostałe pomija. Obie funkcje zwracają liczbę przeniesionych wpisów. Przenoszą do 256 naraz, więc przy błędzie część może być już przeniesiona. `key.all_members(ctx)` odczytuje drużynę dowolnej wielkości, także ponad limity `members`.

W UTF-8 nazwa drużyny może zajmować do 128 bajtów, a wpis do 1 024. Stan drużyny lub zmiana ustawień może zajmować do 256 KiB. Lista członków może zawierać do 4 096 wpisów. Każda lista może zajmować do 1 MiB. Przekroczenie limitu powoduje błąd `budget_exceeded`. Większą drużynę nadal można zmieniać i dodawać do niej członków, dopóki jej nazwa, ustawienia i członkowie zajmują łącznie do 1 MiB.

### Efekty bloków {#block-effects}

`BlockCue` korzysta z `live_level_event`, aby pokazać efekt bez zmieniania świata. Wartość `BlockData` może różnić się od stanu bloku w pozycji `pos`.

```calx
import calcite.{AbiError, BlockPos, LiveCtx, Player, World}
import calcite.block_cues.{BlockCue}
import calcite.block_data.{BlockData}

pub fn preview_log(ctx: LiveCtx, world: World, pos: BlockPos, player: Player) ! AbiError {
    let state = try BlockData.parse(ctx, "minecraft:oak_log[axis=x]")
    try BlockCue.broken(state, silent: true).send(ctx, world, pos, some(player))
}
```

Cząsteczki niszczonego bloku zobaczą wszyscy gracze w tym samym świecie oddaleni o mniej niż 64 bloki, z wyjątkiem `player`. Pomiń `silent`, aby odtworzyć również dźwięk. Pomiń `some(player)`, aby uwzględnić wszystkich w pobliżu. W ten sam sposób wyślesz `BlockCue.brush_complete(state)` i `BlockCue.bone_meal()`. Oba efekty mają też dźwięk. Cząsteczki mączki kostnej zależą od bloku, który klient ma w `pos`: musi to być woda albo blok, na który działa mączka kostna. Pakiet obsługuje wartości `pos.y` od -2048 do 2047.

### Cele i wyniki {#objectives-and-scores}

We wtyczce natywnej z uprawnieniem `live` użyj `calcite.live_scores` w kontekście `LiveCtx`, aby pracować z główną tablicą wyników zapisywaną na serwerze. `LiveObjective.named` zwraca migawkę, a jej `key` odczytuje i zmienia cel oraz jego wyniki. `score` odczytuje tylko jeden wpis i zwraca `none`, gdy wyniku nie ma. Aby zobaczyć zmiany, odczytaj dane ponownie. Dodatni numer seryjny `serial` obowiązuje tylko podczas bieżącego uruchomienia serwera. Brak celu powoduje błąd `not_found`, a zastąpienie go innym celem o tej samej nazwie powoduje błąd `conflict`.

Ten przykład ukrywa liczbę dla celu `points`, w którym można zapisywać wyniki. `edit_score` najpierw porównuje wartość, a `create_score` wymaga, by wynik jeszcze nie istniał. Jeśli liczba jest już ukryta, przykład zwraca false.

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

`edit` przyjmuje `ObjectiveEdit`, a `edit_score` i `create_score` przyjmują `ScoreEdit`. Wszystkie te metody najpierw sprawdzają całą zmianę i zwracają true tylko wtedy, gdy coś się zmieniło. Zmiany obowiązują od razu i pozostają w mocy po późniejszym błędzie w tym samym wywołaniu zwrotnym. Pominięte pola zachowują swoje wartości. Każda zmiana śledzonego celu lub wyniku wysyła najwyżej jedną aktualizację. `reset` usuwa jeden wynik i zwraca false, gdy go nie ma. Z `expected` porównywana jest tylko wartość. Niezgodność lub próba zapisu wartości tylko do odczytu powoduje błąd `conflict`. Wynik tylko do odczytu można usunąć, tak jak robi to `/scoreboard players reset`. Nowy wynik nie ma etykiety, jeśli jej nie podasz. W celu z `auto_update` etykieta staje się nazwą wyświetlaną, gdy polecenie, wyzwalacz lub kryterium zmieni wynik. Nadal można zmieniać etykietę i format liczby dla istniejącego wyniku. Nowe wyniki są początkowo zablokowane. Zmiany wyglądu zachowują stan blokady `/trigger`.

Bezpośrednie wywołania używają bezimiennych znaczników złożonych NBT. Brak wyniku oznacza zero bajtów. Pola `serial`, `value` i `expected` mają typ `Int`. `criterion` jest napisem. `slots` zawiera nazwy miejsc wyświetlania w kolejności identyfikatorów. `hearts`, `auto_update`, `read_only` i `locked` to flagi typu `Byte` o wartości 0 lub 1. `title` i `label` są komponentami tekstowymi w formacie zapisu. Pole `type` w `format` przyjmuje `minecraft:blank`, `minecraft:fixed` z komponentem w `value` albo `minecraft:styled` z polami stylu. Późniejsze wersje mogą dodać pola, miejsca i formaty. Format, którego SDK nie zna, znajdziesz w `other_format`.

Ustaw `clear_label` lub `clear_format` na 1 typu `Byte` i pomiń odpowiadające mu pole. Puste zmiany, nieznane lub powtórzone klucze, sprzeczne pola i błędne typy powodują błąd `bad_argument`. Nazwy celu i wpisu muszą być niepuste. Każda może zajmować najwyżej 32 767 jednostek kodowych UTF-16 i 65 535 bajtów w zmodyfikowanym UTF-8. Odpowiedź lub zmiana NBT większa niż 256 KiB albo zagnieżdżona głębiej niż na 64 poziomy powoduje błąd `budget_exceeded`.

API 1.171 pozwala wyliczyć zawartość tablicy wyników, zmienić to, co pokazują miejsca wyświetlania, i usunąć cel. Ten przykład pokazuje punkty tylko na liście graczy, czyści pasek boczny i usuwa cele z ostatniej rundy:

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

`LiveObjective.names` i `LiveObjective.all` obejmują wszystkie cele albo tylko te z jednym kryterium, na przykład podanym przez `Statistic.criterion()`. `shown_in` znajduje cel w danym miejscu. `show` umieszcza cel w miejscu zamiast poprzedniego, a `show_only` usuwa go też z pozostałych. `DisplaySlot.TeamSidebar(color)` to pasek boczny graczy z drużyny o tym kolorze. Te wywołania zwracają false, jeśli nic się nie zmieniło. `remove` usuwa też wyniki celu. Gra pozwala na cel o pustej nazwie, ale żadne inne wywołanie nie może go odczytać, więc zawiera go tylko `names`.

`score_entries` podaje wszystkie wpisy, `scores_of` odczytuje wszystkie wyniki jednego z nich, a `reset_scores` usuwa wpis wraz z nimi. Wpis, którego ostatni cel usunięto, pozostaje na liście, dopóki nie zostanie wyzerowany. Bezpośrednie wywołania to `live_scoreboard_names` i `live_team_page`, do 4 096 nazw na stronę, `live_display_slot`, `live_objective_remove` i `live_entry_reset`.

### Znaczniki na mapach {#marks-on-maps}

Funkcja `live_map_mark` umieszcza znacznik na mapie. Podaj identyfikator mapy z komponentu `minecraft:map_id` jej stosu oraz własny klucz wtyczki. Ponowne użycie tego samego klucza zmienia istniejący znacznik. O wyglądzie znacznika decyduje typ `minecraft:map_decoration_type` z podstawowej wersji gry lub typ, który wtyczka sama [zarejestrowała](registries.md#what-can-be-registered). Znacznik jest widoczny w odległości do 63 pikseli od środka mapy. Funkcja zwraca informację o tym, czy go widać. W polu `data` wtyczka może umieścić własne bajty, na przykład położenie bloku, który oznacza znacznik. Klient z modem wtyczki otrzyma znacznik typu zarejestrowanego przez wtyczkę dopiero wtedy, gdy wywoła ona `registry_remap` dla `REGISTRY_MAP_DECORATION_TYPE`.

Znaczniki zapisują się razem z mapą. Gdy wtyczka nie jest załadowana, jej znaczniki pozostają zapisane, ale ich nie widać. Inna wtyczka może używać tych samych kluczy. Żadna z wtyczek nie widzi ani nie zmienia znaczników drugiej. Zablokowana kopia mapy również zawiera znaczniki.

W podstawowej wersji gry przy ponownym rysowaniu fragmentu mapy znika z niego sztandar, którego nie ma już w świecie. Wywołanie `map_mark_check` pozwala tak samo obsłużyć znacznik. Po narysowaniu kolumny bloków, w której umieszczono znacznik, wtyczka otrzymuje identyfikator mapy, klucz i `data`. Sprawdź blok w świecie i jeśli się zmienił, wywołaj `live_map_unmark` lub `live_map_mark`. Dane wejściowe mają następujący układ.

| Bajty | |
| --- | --- |
| Od 0 do 7 | Uchwyt świata typu `u64` |
| Od 8 do 11 | Identyfikator mapy typu `i32` |
| Od 12 do 15 | Długość klucza w bajtach jako `u32` |
| Od 16 | Klucz, po nim `data` |

Aby kliknięcie z mapą w ręce dodawało lub usuwało znacznik tak jak w przypadku sztandaru, obsłuż `use_block` dla `minecraft:filled_map`. Wywołaj `live_map_unmark`, jeśli `live_map_mark_data` zwraca takie same dane, jakie miałby nowy znacznik. W przeciwnym razie wywołaj `live_map_mark`, chyba że według `live_map` liczba znaczników oznaczonych jako `counted` przekracza 256.

## Paczki danych {#data-packs}

Katalog `data/` wtyczki to [paczka danych](registries.md#in-a-data-pack) z jej recepturami, tagami, tabelami łupów i postępami. Jeśli obok katalogu umieścisz plik `pack.mcmeta` z ustawieniem `below_world`, własne paczki danych świata będą mogły zmieniać tę zawartość.

| Funkcja | Wynik |
| --- | --- |
| `live_resources` | Identyfikatory plików we wskazanym katalogu wszystkich paczek, na przykład `recipe` lub `recipe/crafting`. Przykładowy identyfikator to `create:recipe/crafting/shaft.json`. |
| `live_resource` | Jeden plik z paczki o najwyższym priorytecie spośród tych, które go zawierają. |
| `live_tag` | Zawartość tagu w postaci identyfikatorów nadanych w czasie działania serwera. |
| `live_data_fix` | Struktura, tekst, stan bloku lub stos przedmiotów ze starszej wersji gry po konwersji do bieżącej wersji. |

Odczytaj potrzebne dane przy `start`, a następnie ponownie przy `reload`. Nie rób tego w każdym ticku. W obu wywołaniach możesz czytać własne pliki wtyczki, których podstawowa wersja gry nie używa, na przykład receptury dla maszyn wtyczki. Jeśli pod daną nazwą nic nie ma, funkcja zwraca `not_found`. Taki błąd łatwo przeoczyć w dzienniku, więc napisz test, który wyszuka każdy tag, dźwięk i postęp wymieniony w kodzie.

W module `calcite.pack_entries` funkcja `pack_files(ctx, "recipe")` wymienia każdy wybrany plik raz, w kolejności identyfikatorów, również w podfolderach. Przekaż pełny identyfikator, np. `probe:recipe/turning/cog.json`, do `ctx.live_resource`, aby odczytać plik z paczki o najwyższym priorytecie, która go zawiera.

`pack_keys(ctx, "recipe")` zwraca prawidłowe klucze wpisów JSON w tej samej kolejności bez odczytywania treści plików. W przykładzie otrzymasz `probe:turning/cog`. Z kolei `pack_keys(ctx, "recipe/turning")` zwraca `probe:cog`. Użyj go w `pack_value(ctx, "recipe/turning", "probe:cog")`. Usuwana jest tylko końcówka `.json`. Pusty folder daje pustą listę.

### Warianty zwierząt {#animal-variants}

Użyj `calcite.variants` dla kotów, kur, krów, żab, świń, wilków i łodzików zombie. Żaby i łodziki zombie mają tylko warianty wyglądu. Dla wilków `Assets.Wolf` przechowuje tekstury dzikiego, oswojonego i rozgniewanego wilka. Zapisz pierwszy wynik JSON pod ścieżką `Animal.Pig.skin_path("farm:reed")`, a drugi pod `Animal.Pig.sound_path("farm:reed")`. Umieść teksturę w paczce zasobów.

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

Aby określić naturalne pojawianie się zwierząt, dodaj wpisy `SpawnRule` do `spawn_conditions`. Reguła bez warunku obowiązuje wszędzie. Przy tworzeniu JSON pominięty wymagany zestaw dla młodych jest kopiowany od dorosłych. Jawnie pusty zestaw dźwięków dla młodych pozostaje pusty. Krowy korzystają z jednego zestawu dźwięków. `SkinVariant.read` i `SoundVariant.read` odczytują JSON. Ich metody `live` odczytują plik z wybranej paczki o najwyższym priorytecie, która go zawiera. Przy odczycie oba zestawy muszą być obecne, jeśli wymaga tego format.

## Zwykłe API {#the-ordinary-api}

Podczas wywołania live działają też funkcje zakresu regionalnego i globalnego, które nie zależą od konkretnego regionu. Są to między innymi `log`, `id_resolve`, `player_send`, `data_read` i `data_write`, `task_schedule`, `message_send`, `async_file` oraz `custom_payload_send`. Można ich użyć dla dowolnego gracza niezależnie od jego położenia. Wymagają tych samych uprawnień co w innych zakresach. Zmiany wchodzą w życie dopiero po pomyślnym zakończeniu wywołania. W razie błędu serwer je odrzuca.

Te zwykłe funkcje są niedostępne w wywołaniu live.

| Niedostępne funkcje | Zwracany błąd | Co zrobić |
| --- | --- | --- |
| `block_get`, `block_set`, `blocks_read`, `blocks_write` | `out_of_region` | `live_block_get`, `live_block_set`, `live_blocks_read` |
| `block_conditions` | `out_of_region` | Wywołaj ją w zakresie regionu lub serwera. |
| `entity_spawn` i inne operacje na bytach w regionie | `wrong_phase` lub `unsupported` | `live_entity_spawn` i pozostałe funkcje tego rodzaju |
| `entity_by_uuid` | `wrong_scope` | `live_entity_by_uuid` |
| `player_teleport_request` | `wrong_phase` | `live_entity_place` |

Polecenie zlecone przez `command_run_console` również wykonuje się po zakończeniu wywołania, więc jego skutków nie da się odczytać w tym samym wywołaniu.

Funkcje służące do rejestracji podczas ładowania wtyczki, takie jak `registry_register`, `command_register` i `event_subscribe`, nie mają odpowiedników wśród metod `LiveCtx`.

Wtyczka może też mieć uprawnienie [`whole_world`](calling-the-host.md#the-whole-world). Przy obsłudze zdarzeń, poleceń i zadań ma wtedy dostęp do całego świata przez zwykłe funkcje oraz do pamięci instancji. Wywołania live działają jak dotychczas. Funkcje `chunk_load` i `player_has_played` zwracają w nich `wrong_scope`. Jeśli wywołanie `chunk_load` przez inną wtyczkę spowoduje załadowanie lub wyładowanie chunków, instancja zostanie o tym powiadomiona po zakończeniu wywołania tej wtyczki.

## Planowanie działań na później {#later}

- **Dla bloku** użyj `live_tick_schedule`. Funkcja ta uruchomi jego wywołanie zwrotne `tick`.
- **Dla dowolnej operacji w instancji** zapisz w strukturze liczbę ticków i odliczaj je w `level_tick` lub `tick_end`. To najczęściej stosowany sposób.
- **Przy użyciu `task_schedule`** zadanie ma dostęp do pamięci instancji, ale działa poza zakresem live. Może więc tylko zapisać informację do późniejszego wykorzystania. To samo dotyczy zdarzeń, wiadomości oraz wyników `async_file` i `async_http`.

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

Aby ten przykład działał, metoda `part_call` musi przekazywać wywołania `CALL_KIND_ASYNC` do instancji. Jeśli wtyczka korzysta też z `@io` lub `kit.file`, musi odróżniać własne operacje od tych, które zleciły te mechanizmy.

## Limity {#limits}

| Limit | |
| --- | --- |
| Czas | Każde wywołanie ma osobny limit czasu, niezależny od budżetu wtyczki na tick. Wynosi 5 sekund lub jedną piątą wartości `crash-hang-seconds` albo `max-tick-time`, jeśli daje to krótszy czas. Dla `start` limit jest dwukrotnie wyższy. Jeśli w ustawieniu `tick-budget-ms` w pliku `plugins/capabilities.toml` podano wyższą wartość, to ona obowiązuje. Limit służy tylko do przerywania wywołań, które się zawiesiły. Na cały tick przypada 50 ms, więc staraj się zmieścić w kilku milisekundach. Limit dotyczy wszystkich wywołań z dostępem do pamięci instancji, także zdarzeń i zadań. Dla usług wtyczki i jej funkcji obsługujących zdarzenia innych wtyczek obowiązuje osobny [budżet czasu na tick](capabilities-and-budgets.md#budgets) dla każdego wywołania. Uprawnienie `hold_tick` tego nie zmienia. W przypadku wtyczek z tym uprawnieniem wywołania live nie obciążają tego budżetu. |
| Pamięć | Obowiązuje wartość `plugin-heap-mb` (domyślnie 256 MiB) lub ustawienie `heap-mb` danej wtyczki w pliku `plugins/capabilities.toml`, maksymalnie 1024 MiB. Limit obejmuje wszystkie dane, które instancja przechowuje w pamięci przez cały czas działania. |
| Dziennik | 128 wierszy lub 64 KiB na wywołanie. |
| `live_blocks_read` | 4096 bloków. |
| `live_clip`, `live_clip_hits` | 4096 bloków wzdłuż każdej osi. |
| `live_collide`, `live_entity_move`, `live_entity_box` | 33 554 432 bloki w obszarze zajmowanym przez bryłę na całej trasie ruchu oraz przesunięcie do 1000 bloków wzdłuż każdej osi. |
| `live_tick_schedule` | 72 000 ticków. |
| Współrzędne | Od środka świata do 30 000 000 bloków wzdłuż osi x i z oraz do 20 000 000 wzdłuż osi y. |
| NBT | 496 poziomów zagnieżdżenia. |

Przekroczenie któregokolwiek z sześciu ostatnich limitów powoduje zwrócenie błędu `bad_argument`.

Zbuduj wtyczkę poleceniem `calx build --plugin --release`. Tak zbudowana wtyczka Create działa około pięciu razy szybciej niż w wersji do debugowania.

## Wątki {#threads}

Serwer wykonuje wszystkie wywołania instancji w swoim wątku, jedno po drugim. Reszta serwera w tym czasie czeka, więc instancja nie potrzebuje blokad. Poza wątkiem serwera odbywają się następujące operacje.

- Etapy generowania świata wykonują się w wątkach roboczych bez dostępu do pamięci instancji.
- Obsługa ramek surowych pakietów korzysta z osobnej pamięci.
- Wyniki operacji na plikach i gniazdach, żądań HTTP oraz zapytań SQL wracają do wtyczki w postaci wywołań.

Trwającego wywołania nie przerwie też wywołanie live innej wtyczki. Gdy dwie wtyczki mają instancje live, serwer wywołuje je po kolei, w takiej kolejności, w jakiej je załadował.

## Typowe pułapki {#pitfalls}

Większość tych problemów pojawiła się podczas przenoszenia moda Create do wtyczki.

- **Wywołanie zwrotne nigdy nie następuje.** W polu `callbacks` definicji brakuje jego nazwy. Serwer o tym nie ostrzega.
- **Po restarcie znikają sygnały redstone lub bryły określające kolizje lub obrys.** Ustawienia `live_signal_set` i `live_block_boxes` obowiązują do usunięcia bloku lub wyładowania jego chunka. Ustaw je ponownie przy `chunk_load`.
- **Po awarii wszystko pojawia się podwójnie.** Podczas `start` nie wyczyszczono poprzedniego stanu. Zobacz [Awarie](#faults).
- **Lista zmienia się w trakcie pętli.** Ustawienie bloku może uruchomić funkcje zwrotne, które dodają lub usuwają byty blokowe. Przechodź po kopii listy i za każdym razem sprawdzaj, czy dany byt blokowy nadal istnieje.
- **Obsługa pierwszego wyniku `live_event` przed pobraniem drugiego.** Podjęte działania wywołują kolejne zdarzenia i zaburzają ich kolejność. Najpierw pobierz wszystkie wyniki, a dopiero potem je obsłuż.
- **Część maszyny znajduje się w niewczytanym chunku.** Próba odczytu drugiego końca maszyny zwraca `not_found`. Pozostaw maszynę bez zmian i przywróć jej prawidłowy stan przy `chunk_load` tego chunka.
- **Zbyt częste wysyłanie danych.** Klient dostaje dane bytu blokowego razem z chunkiem, a tuż przed wysyłką wtyczka otrzymuje `chunk_watch`. Wtedy zapisz wartości, których dalsze zmiany klient może sam obliczyć, na przykład kąt obrotu. Używaj `send` tylko do przesyłania zmian, których klient nie potrafi sam ustalić.
- **Dane, które klient może kazać wtyczce zapamiętać.** Wysłany przez klienta komunikat może wskazywać dowolną pozycję, gracza lub liczbę. Ogranicz ilość danych przechowywanych dla każdego gracza i usuń je przy `player_leave`.
- **Nieaktualny uchwyt.** Po przeniesieniu do innego świata byt ma inny uchwyt. Jeśli odwołanie ma pozostać ważne, zachowaj UUID i wyszukuj byt za pomocą `live_entity_by_uuid`.
- **Odpowiedź na `craft` zależy od danych spoza siatki wytwarzania.** Serwer zapamiętuje każdą odpowiedź.
- **Receptury z procedurą `craft`.** Oba wywołania korzystają z odpowiedzi zachowanych przez serwer. `live_craft` pomija receptury bez odpowiedzi. `live_craft_preview` zatrzymuje się na pierwszej z nich i zwraca `pending`. Zwykłe wytwarzanie dostarcza odpowiedzi, więc `pending` może trwać, dopóki ktoś nie wypróbuje tej siatki. Wywołań live nie można zagnieżdżać. Z tego samego powodu w trakcie wywołania nie pojawia się `entity_save`, a `live_entity_read` zwraca ostatnio zachowane dane.
- **Wtyczka działa w wersji do debugowania.** Zobacz [Limity](#limits).

## Testowanie {#testing}

Instancja live potrzebuje serwera z otwartymi światami, więc [test samego hosta](testing.md#test-the-host-alone) nie wystarczy. Uruchom serwer testowy z osobnym katalogiem świata. Nigdy nie używaj do tego świata, na którym ci zależy. Sprawdź działanie wtyczki poleceniami `/setblock`, `/data get block`, `/execute if block`, `/tick step` i `/forceload`. Polecenie `data get block` pokazuje dane, które zostaną zapisane, więc sprawdza też działanie `block_entity_read`.

Dla każdego bytu blokowego warto wykonać następujące testy.

1. Postaw blok, użyj go i porównaj wynik `/data get block` z oczekiwanym.
2. Wyładuj chunk z tym blokiem i wczytaj go ponownie. Polecenie `/forceload remove` wyładuje chunk tylko wtedy, gdy w promieniu trzech chunków nie ma żadnego chunka z wymuszonym ładowaniem, a w pobliżu nie ma graczy.
3. Zatrzymaj serwer, uruchom go ponownie i jeszcze raz sprawdź stan bloku.
4. Wypróbuj `/setblock` z danymi NBT, `/setblock` z opcją `strict` oraz `/clone`.
5. Celowo wywołaj panikę i sprawdź, czy po niej wszystko nadal działa.

W repozytorium Calcite testy `src/test/plugin_live*.calx` sprawdzają funkcje live za pomocą małej wtyczki i serwera działających w jednym procesie. Środowisko to przygotowuje `src/test/support/live_probe.calx`. Test `src/test/plugin_live_showcase.calx` uruchamia przykładową wtyczkę.

Zobacz też [opis funkcji live](api/live.md) oraz [układy danych i stałe](api/types.md).
