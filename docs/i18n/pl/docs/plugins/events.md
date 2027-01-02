---
title: Zdarzenia
description: Dowiedz się, jak za pomocą @on obsługiwać zdarzenia serwera, zmieniać je i anulować oraz jak definiować własne zdarzenia wtyczki.
---

# Zdarzenia

Aby wskazać funkcję obsługi zdarzenia, oznacz ją atrybutem `@on` z nazwą zdarzenia. Funkcja działa w zakresie danego zdarzenia, czyli w regionie, w którym do niego doszło, w instancji globalnej albo w wątku sieciowym w przypadku zdarzeń związanych z połączeniem. Otrzymuje zdarzenie jako obiekt `Event`. Za pomocą `e.get` i `e.player` odczytasz jego pola, a za pomocą `ctx.event_set_field` zmienisz pole dopuszczające zapis. Jeśli zdarzenie można anulować, zrobisz to za pomocą `Event.cancel`. Host przekazuje zdarzenie tylko wtedy, gdy obsługuje je co najmniej jedna włączona wtyczka. W przeciwnym razie sprawdza tylko jeden bit.

Jako pierwszy parametr podaj kontekst zakresu, w którym występuje zdarzenie (`RegionCtx`, `GlobalCtx` lub `NetCtx`), albo `u64`, czyli sam token kontekstu. Jeśli kontekst nie pasuje do żadnego z zakresów zdarzenia, kompilacja wtyczki się nie powiedzie. Trzy zdarzenia występują w dwóch zakresach. W przypadku `"tick_end"` i `"resource_pack_status"` funkcja z określonym typem kontekstu otrzymuje tylko wywołania ze swojego zakresu, a funkcja z `u64` otrzymuje wszystkie. Funkcja obsługi `"command_preprocess"` musi przyjmować `u64`, aby wtyczka blokująca polecenia nie przeoczyła żadnego z nich. SDK sprawdza te reguły podczas kompilacji wtyczki. We wtyczce skompilowanej za pomocą starszego SDK funkcja otrzymuje wszystkie wywołania niezależnie od kontekstu. Dlatego funkcja obsługi `"tick_end"` z `GlobalCtx` uruchamia się dodatkowo raz na każdy aktywny region. Gdy ponownie skompilujesz wtyczkę, funkcja będzie się uruchamiać raz na tick.

## Przykład {#example}

Gdy gracz o nazwie zaczynającej się od `A` dołącza do gry lub ją opuszcza, nie pojawia się żaden komunikat. Dla pozostałych graczy wtyczka wyświetla własne komunikaty.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    quit: Quit
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "arrived")
}

@on("player_quit")
pub fn quit(ctx: RegionCtx, e: Event) ! AbiError {
    try announce(ctx, e, "left")
}

fn announce(ctx: RegionCtx, e: Event, what: str) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    if name.starts_with("A") {
        try ctx.event_set_field(String("message"), [])
    } else {
        let message = try Text.plain("{name} {what}").component(ctx)
        try ctx.event_set_field(String("message"), message)
    }
}
```

Wtyczka prosi o uprawnienie `events` w pliku `plugin.toml` i otrzymuje je na żądanie.

## Kolejność i anulowanie zdarzeń {#order-and-cancelling}

W `@on` możesz ustawić priorytet `Priority.Early`, `Priority.Normal` (domyślny), `Priority.Late` lub `Priority.Observe`. W tej kolejności serwer uruchamia funkcje obsługi. Przy tym samym priorytecie o kolejności wtyczek decydują najpierw zależności, a następnie identyfikatory. Anulowane zdarzenie trafia do kolejnych funkcji, które mogą cofnąć anulowanie. Funkcje z priorytetem `Observe` widzą ostateczny wynik i nie mogą go zmienić. Sprzeciwu zgłoszonego w `player_break_check` lub `block_break_check` nie można wycofać.

Gdy funkcja obsługi kończy działanie, serwer zatwierdza jej skutki, takie jak teleportacja czy zmiana w ekwipunku, nawet jeśli kolejna funkcja anuluje zdarzenie. Jeśli wtyczka ma reagować wyłącznie na to, co faktycznie się stało, użyj funkcji z priorytetem `Observe`, która widzi ostateczny wynik.

Za pomocą `ctx.event_flags()` sprawdzisz z wyprzedzeniem, co może zrobić funkcja obsługi. Flaga `EVENT_FLAG_CANCELLABLE` oznacza, że możesz anulować zdarzenie, `EVENT_FLAG_WRITABLE` pozwala zmienić pole, a `EVENT_FLAG_CANCELLED` wskazuje, że zdarzenie jest w tej chwili anulowane. Sprawdź flagi przed wykonaniem czynności, która wymaga anulowania zdarzenia. Niektóre zdarzenia, na przykład `"block_break"`, można anulować tylko w określonych sytuacjach.

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event}

@plugin(id: "floor", name: "Floor", version: "0.1.0")
pub struct Floor {
    guard: Guard
}

// Nobody walks down below y 0.
@on("player_move_block", priority: Priority.Early)
pub fn guard(ctx: RegionCtx, e: Event) ! AbiError {
    let to = e.get<BlockPos>("to") else return
    if to.y < 0 {
        try Event.cancel(ctx, true)
    }
}
```

Gdy anulujesz `"player_move"` lub `"player_move_block"`, serwer odrzuca ruch tak samo jak wtedy, gdy sam uzna go za niedozwolony. Przywraca poprzednią pozycję gracza i zeruje jego prędkość. Anulowanie `"player_move"` przywraca też poprzedni kierunek patrzenia. Oba zdarzenia dotyczą tylko samodzielnego ruchu gracza, więc `cause` w `"player_move_block"` ma obecnie zawsze wartość `MOVE_CAUSE_WALK`. Wcześniejsze skutki ruchu, takie jak odgłos kroków czy wyzerowanie odległości spadania, pozostają bez zmian.

## Nadmiar żądań {#floods}

Klient może wywoływać niektóre zdarzenia dowolnie często. Przy nawiązywaniu połączenia są to `"status_ping"`, `"pre_auth"`, `"player_login"` i `"configuration_start"`, a w trakcie gry `"player_move"`, `"player_move_block"`, `"player_client_tick_end"`, `"tab_complete"` i `"block_break"`. Na obsługę tych zdarzeń wtyczka ma osobny budżet czasu dla klientów, niezależny od budżetu na tick. Z tego samego budżetu korzystają polecenia wtyczki wydawane przez gracza, podpowiedzi do nich i funkcje przechwytujące surowe pakiety sieciowe klienta. Dzięki temu nawet klient wysyłający pakiety tak szybko, jak potrafi, nie doprowadzi do wyłączenia wtyczki, której funkcje obsługi działają szybko.

- Każde wywołanie ma do dyspozycji cały budżet na tick. Serwer zalicza błąd tylko wtedy, gdy pojedyncze wywołanie przekroczy ten limit. Jeśli funkcja obsługi za każdym razem działa zbyt długo, serwer wyłączy ją po osiągnięciu limitu błędów `plugin-fault-limit`.
- W każdym ticku wywołania inne niż przechwytywanie surowych pakietów mają do podziału dodatkowy budżet na jeden tick. Na jednego klienta przypada najwyżej jedna czwarta tej puli. Od chwili przejścia połączenia do fazy konfiguracji serwer rozpoznaje klienta po graczu. Wcześniej, tak jak w przypadku oczekujących logowań, rozpoznaje go po adresie źródłowym połączeń.
- Jeśli przed wywołaniem klient wyczerpał już swój przydział lub skończył się wspólny budżet, serwer pomija funkcję obsługi zdarzenia i nie zalicza błędu. Na ping odpowiada własnym statusem, logowanie odkłada na późniejszy tick, podpowiedzi pozostawia bez zmian, a polecenie kończy się niepowodzeniem. Jeśli pominięta funkcja mogła anulować ruch lub zniszczenie bloku, serwer odrzuca tę czynność tak jak przy anulowaniu. Dzięki temu nadmiarem żądań nie da się ominąć kontroli. Po odrzuceniu ruchu gracz wraca na poprzednią pozycję.
- Czas, o który wywołania klienta przekroczą jego limit, serwer odejmuje od jego przydziału w kolejnych tickach. Jeśli więc jedno wywołanie zajmie większość budżetu, klient poczeka kilka ticków na następne. Pierwsze wywołanie gracza w ticku dochodzi do skutku nawet po wyczerpaniu wspólnego budżetu, o ile gracz nie ma jeszcze do rozliczenia nadwyżki z poprzednich ticków. Dzięki temu natłok żądań od innych klientów nie zablokuje obsługi pierwszego zdarzenia gracza w danym ticku. Klientowi rozpoznawanemu po adresie ten wyjątek nie przysługuje.
- Funkcja przechwytująca surowe dane sieciowe zawsze się uruchamia, niezależnie od tego, czy obsługuje pakiet od klienta, zadanie konfiguracji, niestandardowe dane, czy odpowiedź przy logowaniu. Pominięcie jej mogłoby spowodować odrzucenie klienta, wstrzymać jego działanie lub przepuścić dane bez kontroli. Czas takiego wywołania obciąża wyłącznie przydział danego klienta i nie uszczupla wspólnego budżetu. Dlatego gdy klient zasypuje tę funkcję żądaniami, serwer pomija wyłącznie wywołania funkcji obsługi zdarzeń tego klienta. Gdy przechwytywanie danych przekroczy przydział klienta, serwer przestaje przetwarzać jego kolejne pakiety do następnego ticka, a potem wznawia pracę od miejsca, w którym ją przerwał. Każdy pakiet nadal trafia do funkcji przechwytujących we właściwej kolejności, choć przy dużym obciążeniu może to potrwać kilka ticków. Czas pracy w jednym ticku pozostaje ograniczony. Dane nadsyłane w międzyczasie czekają w pamięci serwera, więc jeśli niezaufani klienci mają dostęp do kanału wtyczki, ustaw też `rate-limit` w pliku `server.properties`.

Jeśli twoja funkcja musi otrzymać każde zdarzenie klienta, na przykład gdy sprawdza ruch gracza pod kątem oszustw, obsługa wszystkich zdarzeń tego klienta w jednym ticku powinna zająć wyraźnie mniej niż ćwierć budżetu na tick. Po przekroczeniu limitu serwer odrzuca ruchy klienta do jednego z kolejnych ticków. Tak jak w standardowej wersji gry, serwer odpowiada na jedno żądanie podpowiedzi na gracza w każdym ticku.

## Własne zdarzenia wtyczki {#a-plugins-own-events}

Struktura z atrybutem `@event` i nazwą definiuje zdarzenie podczas ładowania wtyczki. Subskrybenci otrzymują wszystkie pola. Mogą zmieniać pola oznaczone atrybutem `@mutable`, a pozostałe są tylko do odczytu. Żadne pole nie może być opcjonalne. Przed zwróceniem wyniku `fire` wywołuje funkcje subskrybentów zgodnie z opisanymi wyżej zasadami kolejności i anulowania. Zwraca informację o tym, czy zdarzenie ostatecznie zostało anulowane, oraz pola w stanie, w jakim pozostawili je subskrybenci.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{event, plugin}

@plugin(id: "homes", name: "Homes", version: "1.0.0")
pub struct Homes {
    teleport: Teleport
}

@event("teleport")
pub struct Teleport {
    pub player: u64 = 0
    pub home: String = ""
    @mutable
    pub delay: i32 = 0
}

// The ticks to wait before the teleport, or none where a subscriber cancelled it.
pub fn delay(ctx: GlobalCtx, player: u64, home: own String) -> i32? ! AbiError {
    let sent = Teleport { player: player, home: home, delay: 60 }
    let fired = try sent.fire(ctx)
    if fired.cancelled {
        return none
    }
    return some(fired.event.delay)
}
```

Aby zasubskrybować zdarzenie w innej wtyczce, podaj w `@on` identyfikator wtyczki źródłowej i nazwę zdarzenia. Zadeklaruj zależność od wtyczki źródłowej, aby załadowała się pierwsza. Jeśli zdarzenie nie istnieje, ładowanie drugiej wtyczki się nie powiedzie. Gdy ustawisz `optional: true`, serwer pominie tylko funkcję obsługi. Dotyczy to także wbudowanego zdarzenia, którego starszy serwer nie obsługuje.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{Priority, on, plugin}
import calcite.kit.{Event, to_bytes}
import std.nbt.{Tag}

@plugin(id: "quick", name: "Quick", version: "1.0.0")
pub struct Quick {
    faster: Faster
}

// Nobody waits more than a second.
@on("homes:teleport", priority: Priority.Early, optional: true)
pub fn faster(ctx: GlobalCtx, e: Event) ! AbiError {
    let delay: i32? = e.get("delay")
    if (delay ?? 0) > 20 {
        try ctx.event_set_field(String("delay"), to_bytes(Tag.Int(20)))
    }
}
```

Funkcje obsługi działają w zakresie, w którym wtyczka wywołała zdarzenie. Uruchamiają się tylko te z pasującym kontekstem, czyli `RegionCtx` w regionie, `GlobalCtx` w fazie globalnej i `u64` w obu przypadkach. Tak jak przy wywołaniu usługi, każda funkcja korzysta z budżetu pozostałego w wywołaniu źródłowym. Łącznie z wywoływanymi usługami można zagnieździć najwyżej 4 wywołania. Jeśli funkcja zakończy się błędem, jej zmiany przepadają, a serwer uruchamia kolejną. Przekroczenie czasu również powoduje odrzucenie zmian. Serwer pomija wtedy pozostałe funkcje obsługi tego zdarzenia, tak jak przy wyczerpaniu budżetu na wywołania przekazywane do usług. Następne wywołanie przebiega normalnie. Wtyczka nie otrzymuje własnych zdarzeń. Przy wywołaniu zdarzenia host sprawdza nazwy pól i znane typy NBT nawet wtedy, gdy nie ma subskrybentów. Przy zmianie pól sprawdza znane typy. Niezgodność typów, również w elementach listy, powoduje zwrócenie `bad_argument`. Nazwa typu niestandardowego nie określa jego struktury w NBT. Jeśli żadna funkcja nie ustawi wartości pola, wtyczka wywołująca zdarzenie otrzyma z powrotem dokładnie te bajty, które wysłała.

Przeładowanie wtyczki w trakcie pracy serwera zachowuje identyfikator zdarzenia i jego subskrybentów. Nowa wersja może dodawać pola. Jeśli jednak usuwa pole, zmienia jego typ lub zasady zapisu, serwer odrzuci przeładowanie.

## Filtry bytów {#entity-filters}

Niektóre zdarzenia dotyczą bytów, a wtyczkę często interesuje tylko kilka ich typów. Wskaż je atrybutem `@entity_filter` na pustej strukturze i podaj jej nazwę jako `filter` w `@on`. Funkcja obsługi uruchamia się wtedy tylko dla bytów spełniających warunki, a pozostałe nic nie kosztują wtyczki.

```calx
import calcite.{AbiError, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{entity_filter, on, plugin}
import calcite.kit.{Event}

@plugin(id: "ledger", name: "Ledger", version: "0.1.0", api: "1.43")
pub struct Ledger {
    livestock: Livestock
    lost: Lost
}

@entity_filter(types: "cow, sheep, pig")
pub struct Livestock {}

@on("entity_death", filter: "Livestock")
pub fn lost(ctx: RegionCtx, e: Event) ! AbiError {
    let animal = e.entity("entity") else return
    let at = try ctx.entity_snapshot(animal)
    try ctx.log(LOG_LEVEL_INFO, "livestock died at {at.x} {at.y} {at.z}")
}
```

Byt musi spełniać każdy podany warunek. Argument `types` to jeden lub więcej identyfikatorów typów bytów, z których wystarczy dowolny. Argument `type_tag` to tag typów bytów bez znaku `#`. Argument `category` to kategoria mobów, np. `monster` lub `creature`. Kategoria `misc` obejmuje to, co nie pojawia się samo, np. przedmioty, łodzie, osadników i graczy. Identyfikatory bez przestrzeni nazw dotyczą wersji Vanilla. Możesz też podać własne typy bytów wtyczki. Typ lub tag, którego serwer nie ma, do niczego nie pasuje i trafia do dziennika. Po `/reload` serwer ponownie odczytuje tagi. `Livestock.has(ctx, entity)` sprawdza pojedynczy byt w dowolnym wywołaniu regionalnym.

Parametr `filter` działa dla `"entity_death"`, `"entity_land"`, `"mob_block_contact"`, `"player_attack_entity"`, `"player_spin_contact"`, `"player_interact_entity"`, `"effect_apply"`, `"entity_effect_tick"`, `"sulfur_launch"`, `"projectile_enter_liquid"`, `"projectile_hit"`, `"portal_use"` i `"portal_exit"`. W przypadku `"projectile_hit"` i `"projectile_enter_liquid"` filtr dotyczy pocisku, a nie tego, w co pocisk trafia. Funkcja obsługi z filtrem musi być w danej wtyczce jedyną dla swojego zdarzenia i priorytetu, więc drugiej nadaj inny priorytet. Wtyczka może utworzyć do 64 filtrów.

## Wywołania API {#calls}

Gdy korzystasz z atrybutów, SDK wykonuje poniższe wywołania za ciebie. Jeśli piszesz wtyczkę bez SDK, wykonaj je samodzielnie.

| Wywołanie | Działanie lub wartość zwracana | Błędy |
| --- | --- | --- |
| `event_subscribe` | Podczas ładowania wtyczki subskrybuje zdarzenie z podanym priorytetem. Wywołuje je `@on`. | `missing_capability`, gdy wtyczce brakuje [dodatkowego uprawnienia](#events-that-need-another-capability) wymaganego przez zdarzenie. `conflict` przy ponownej subskrypcji z tym samym priorytetem. `denied` dla własnego zdarzenia wtyczki. `not_found`, gdy żadna wtyczka nie zdefiniowała takiego zdarzenia. `bad_argument` dla wbudowanego zdarzenia, którego ten serwer nie obsługuje, lub priorytetu wykraczającego poza `Observe`. `wrong_phase` po zakończeniu ładowania. |
| `event_subscribe_filtered` | Podczas ładowania wtyczki subskrybuje zdarzenie dla bytów spełniających warunki [filtra](#entity-filters). Wywołuje je `@on`, gdy podasz `filter`. | Jak w `event_subscribe`, a także `bad_argument` dla zdarzenia, które nie przyjmuje filtra, oraz `bad_handle` lub `stale_handle` dla filtra, który nie należy do wtyczki. |
| `event_cancel` | Anuluje bieżące zdarzenie lub cofa anulowanie. | `denied` w funkcji z priorytetem `Observe`, przy zdarzeniu, którego nie można anulować, lub przy próbie cofnięcia sprzeciwu w `"player_break_check"` albo `"block_break_check"`. `wrong_phase` poza funkcją obsługi zdarzenia. |
| `event_cancelled` | Informuje, czy bieżące zdarzenie jest w tej chwili anulowane. | `wrong_phase` poza funkcją obsługi zdarzenia. |
| `event_flags` | Zwraca flagi bitowe `EVENT_FLAG_`, które wskazują, czy funkcja obsługi może anulować bieżące zdarzenie lub zmienić pole i czy zdarzenie jest w tej chwili anulowane. | `wrong_phase` poza funkcją obsługi zdarzenia. |
| `event_set_field` | Zmienia jedno z pól bieżącego zdarzenia dopuszczających zapis. Wartość ma format NBT. Pusty ciąg bajtów usuwa pole opcjonalne. | `not_found`, gdy zdarzenie nie ma takiego pola. `denied`, gdy pola nie można zmieniać, gdy jest już na to za późno lub gdy funkcja ma priorytet `Observe`. `bad_argument` dla wartości niewłaściwego typu lub spoza zakresu oraz dla przedmiotu, który jest nieprawidłowy lub którego nie da się zapisać, np. nieznanego przedmiotu. `missing_capability` przy próbie zmiany polecenia konsoli w `"command_preprocess"` lub polecenia w `"player_sign_command"` bez uprawnienia `console`. Ustawienie lub usunięcie `velocity` w `portal_exit` bez `world_write` zwraca `missing_capability`. |
| `event_define` | Podczas ładowania wtyczki definiuje jej własne zdarzenie na podstawie struktury z `@event` i zwraca jego identyfikator. | `bad_argument` dla nieprawidłowej nazwy lub schematu. `conflict` przy dwukrotnym użyciu tej samej nazwy podczas jednego ładowania. `budget_exceeded` po przekroczeniu limitu 256 zdarzeń. |
| `event_lookup` | Podczas ładowania wyszukuje zdarzenie innej wtyczki po jej identyfikatorze i nazwie zdarzenia. Wywołuje je `@on`. | `not_found`, gdy wtyczka nie jest załadowana lub nie definiuje takiego zdarzenia. |
| `event_fire` | Wywołuje własne zdarzenie wtyczki i uruchamia funkcje subskrybentów w bieżącym zakresie. Zwraca końcowy stan anulowania i pola zdarzenia. | `denied` dla zdarzenia innej wtyczki oraz w `on_unload`, w wywołaniu dostawcy uprawnień lub w wywołaniu `mob_ai`. `not_found` dla nieznanego zdarzenia. `bad_argument`, gdy w danych brakuje pola lub jest ich za dużo, wartość ma zły typ, nazwa pola się powtarza lub jest zakodowana w niepotrzebnie długiej postaci, ciąg znaków zawiera surowy bajt zerowy albo rozmiar danych przekracza 1 MiB. Kontrola obowiązuje również bez subskrybentów. `wrong_phase` podczas ładowania. |

## Zdarzenia wymagające dodatkowego uprawnienia {#events-that-need-another-capability}

Każda funkcja obsługi wymaga uprawnienia `events`. Poniższe zdarzenia wymagają jeszcze jednego uprawnienia. Jeśli go brakuje, próba subskrypcji zwraca `missing_capability`.

| Zdarzenie | Dodatkowe uprawnienie |
| --- | --- |
| `"block_break_check"`, `"block_break_committed"`, `"item_pickup_committed"`, `"world_restore_result"` | `action_audit`, nawet do samej obserwacji |
| `"player_break_check"`, z wyjątkiem priorytetu `Observe` | `protect_mining` |
| `"player_mined"`, `"player_break_result"` | `mine_as_player` |
| `"service_change"` | `messaging` |
| `"virtual_menu"` | `virtual` |
| `"player_teleport_result"` | `world_write` |
| `"terrain_result"` | `world_write` |
| `"plugin_broadcast"` | `broadcast_filter` |
| `"player_profile_result"` | `net_http` |

Domyślnie serwer przyznaje uprawnienia wymagane do obsługi tych zdarzeń, chyba że operator ich odmówi. Przy ustawieniu `require-trusted-plugins=true` każde z uprawnień `action_audit`, `protect_mining`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `mine_as_player` i `mine_from_origin` wymaga jawnego wpisu `grant` w pliku `plugins/capabilities.toml`. Dotyczy to również wtyczek z listy `trusted-plugins`. Zobacz [Uprawnienia](capabilities-and-budgets.md#capabilities).

Zaimportuj `calcite.broadcasts.{Broadcast}` i użyj `var notice = try Broadcast.read(event)` w globalnej funkcji obsługi `plugin_broadcast`. Serwer najpierw sprawdza uprawnienia. Wiadomość mogą otrzymać tylko gracze z listy `notice.players`. Pole `notice.plugin` jest tylko do odczytu i zawiera identyfikator nadawcy. Wtyczka otrzymuje również własne ogłoszenia.

`Broadcast.replace` zmienia treść, a `Broadcast.to_console` steruje wysyłką kopii do konsoli. Użyj `try notice.exclude(ctx, players)`, aby dodać graczy do listy wykluczeń z wcześniejszych filtrów. Bezpośredni zapis do `excluded_recipients` przez `event_set_field` zastępuje całą listę. Kolejny filtr może cofnąć anulowanie. Serwer zapisuje w dzienniku, która wtyczka co zmieniła. Ten wpis nie zawiera treści ani listy odbiorców.

Jeśli filtr zgłosi błąd lub przekroczy limit czasu, serwer kontynuuje wysyłkę bez jego zmian. Jeśli wiadomość i lista odbiorców łącznie przekraczają limit zdarzenia, serwer zapisuje ostrzeżenie i wysyła oryginał do konsoli oraz uprawnionych graczy. Podczas obsługi zdarzenia `server_broadcast` zwraca `denied` również przy wywołaniu przez usługę. Zaplanowane zadanie lub polecenie konsoli z kolejki może wysłać ogłoszenie później. Podpisany czat, wiadomości prywatne, `/say`, `/tellraw` i powiadomienia o dołączeniu, wyjściu, śmierci i postępach omijają to zdarzenie.

## Zdarzenia {#events}

Każde pole jest tagiem NBT. Uchwyt, taki jak `player`, ma typ Long, a pozycja to tablica 3 wartości typu Int. Pola oznaczone `*` możesz zmieniać. Pola oznaczone `?` mogą być nieobecne, więc przy odczycie podaj wartość domyślną. Opis wszystkich pól znajdziesz w [dokumentacji zdarzeń](api/events.md).

### Połączenia {#connections}

Te zdarzenia występują w zakresie sieciowym z kontekstem `NetCtx`. Wyjątkiem jest `"resource_pack_status"` w trakcie gry.

| Zdarzenie | Można anulować | Pola |
| --- | --- | --- |
| `"status_ping"` | Nie | `connection`, `protocol`*, `motd`*, `online`*, `max_players`*, `version_name`* |
| `"pre_auth"` | Tak | `connection`, `name`, `address`, `reason`* |
| `"configuration_start"` | Nie | `connection`, `player` |
| `"player_login"` | Tak | `connection`, `player`, `address`, `transferred`, `reason`* |
| `"resource_pack_status"` | Nie | `connection`?, `player`?, `pack`, `action` |

W zdarzeniu `"status_ping"` początkowa wartość `protocol` to wersja protokołu zadeklarowana przez klienta. Zmieniając ją, zmieniasz numer w odpowiedzi, na podstawie którego klient oznacza serwer jako zgodny lub niezgodny.

Zdarzenie `"resource_pack_status"` przekazuje informację od klienta o tym, co zrobił z paczką zasobów. Pole `pack` zawiera UUID paczki, a `action` jej status. Podczas konfiguracji połączenia gracza zdarzenie zawiera `connection` i występuje w zakresie sieciowym. Podczas gry zawiera `player` i występuje w regionie gracza. Funkcja z `NetCtx` otrzymuje tylko pierwszą wersję, a z `RegionCtx` tylko drugą. Funkcja z `u64` otrzymuje obie i może je rozróżnić po obecności odpowiedniego pola. Zdarzenie nie zmienia sposobu, w jaki serwer egzekwuje obowiązek użycia paczki.

Serwer wywołuje `"player_login"` po sprawdzeniu, czy gracz ma bana, czy jest na białej liście i czy jest wolne miejsce. Gdy serwer odmawia logowania, zdarzenie jest od początku anulowane i zawiera powód odmowy. Cofnięcie anulowania pozwala graczowi przejść kontrolę, na której został odrzucony. Pozostałe kontrole nadal obowiązują. Jeśli anulujesz logowanie, na które serwer zezwolił, gracz otrzyma odmowę z powodem podanym w `reason`.

W jednym ticku serwer wywołuje najwyżej 16 zdarzeń `"player_login"`. Kolejne logowania oraz te, dla których nie uruchomiła się funkcja obsługi, czekają na późniejszy tick na zasadach opisanych poniżej dla `"pre_auth"`. Z jednego adresu może czekać tylko jedno logowanie naraz.

W jednym ticku serwer wywołuje najwyżej 16 zdarzeń `"status_ping"` i 16 zdarzeń `"pre_auth"`. Dzięki temu klient otwierający połączenie za połączeniem nie wymusi uruchomienia funkcji obsługi za każdym razem. Jeśli serwer zaczyna ticki wcześniej, na przykład gdy nadrabia opóźnienie, zeruje liczniki najwcześniej po upływie połowy czasu trwania ticka od poprzedniego zerowania. W czasie odpowiadającym jednemu tickowi może więc wywołać najwyżej dwa razy tyle zdarzeń. Na kolejne pingi serwer odpowiada własnym statusem, tak jak bez wtyczki. Kolejne logowania sprawdza w późniejszych tickach w kolejności nawiązywania połączeń. Logowanie czeka również wtedy, gdy funkcja obsługi się nie uruchomiła, na przykład po wyczerpaniu budżetu wtyczki dla klientów lub części przypadającej na dany adres. Serwer ponownie wywołuje wtedy wszystkie funkcje obsługi, więc funkcja obsługująca `"pre_auth"` może otrzymać to samo logowanie wielokrotnie. Z jednego adresu może czekać tylko jedno logowanie naraz. Serwer bierze pod uwagę cały adres IPv4 lub pierwsze 48 bitów adresu IPv6, a za proxy Velocity używa adresu przekazanego przez proxy. Dopóki to logowanie czeka, serwer odrzuca kolejne próby z tego samego adresu jako zbyt wczesne, bez wywoływania funkcji obsługi. Klient dysponujący wieloma adresami może w ten sposób opóźnić inne logowania. Na każde 16 wcześniejszych zgłoszeń w kolejce przypada jeden tick oczekiwania. Po 30 sekundach upływa limit czasu logowania. Logowanie może przejść dalej dopiero wtedy, gdy wykonają się funkcje obsługi wszystkich włączonych wtyczek. Jeśli serwer wyłączy wtyczkę z powodu błędów, na przykład dlatego, że jej funkcja obsługi `"status_ping"` za każdym razem przekracza budżet, jej funkcja obsługi `"pre_auth"` również przestanie sprawdzać logowania. Same pingi, niezależnie od ich liczby, nie doprowadzą do wyłączenia wtyczki, której funkcja działa szybko. Zobacz [Nadmiar żądań](#floods).

### Gracze {#players}

| Zdarzenie | Można anulować | Pola |
| --- | --- | --- |
| `"player_join"` | Nie | `player`, `message`*? |
| `"hot_restart_adopt"` | Nie | `player`, `how` |
| `"player_quit"` | Nie | `player`, `message`*?, `cause` |
| `"player_kick"` | Tak | `player`, `reason`* |
| `"player_transfer"` | Tak | `player`, `host`*, `port`* |
| `"player_change_server"` | Tak | `player`, `server`* |
| `"player_move"` | Tak | `player`, `from`, `to`, `from_yaw`, `from_pitch`, `to_yaw`, `to_pitch` |
| `"player_move_block"` | Tak | `player`, `from`, `to`, `cause` |
| `"tab_complete"` | Nie | `player`, `command`, `suggestions`* |
| `"player_teleport"` | Tak | `player`, `from`, `to`*, `to_world`*, `cause`, `relatives` |
| `"player_change_world"` | Nie | `player`, `from`, `to` |
| `"player_respawn"` | Nie | `player`, `world`*, `at`*, `reason` |
| `"player_death"` | Nie | `player`, `pos`, `drops`*, `xp`*, `source`?, `attacker`?, `direct`?, `killer`?, `weapon`? |
| `"player_chat"` | Tak | `player`, `message`, `filter_mask`*?, `excluded_recipients`*? |
| `"command_preprocess"` | Tak | `player`?, `command`* |
| `"player_sign_command"` | Tak | `player`, `world`, `pos`, `front`, `command`* |
| `"player_sign_change"` | Tak | `player`, `world`, `pos`, `front`, `lines`* |
| `"player_book_edit"` | Tak | `player`, `slot`, `pages`*, `title`*? |
| `"player_custom_click"` | Nie | `player`, `action`, `payload`? |
| `"player_game_mode_change"` | Tak | `player`, `old`, `new`, `cause` |
| `"player_bed_enter"` | Tak | `player`, `world`, `pos` |
| `"player_bed_leave"` | Nie | `player`, `world`, `pos` |
| `"player_interact_block"` | Tak | `player`, `pos`, `face`, `hand`, `item`?, `use_block`*, `use_item`* |
| `"player_interact_entity"` | Tak | `player`, `entity`, `hand`, `drop_leads`* |
| `"player_attack_block"` | Tak | `player`, `world`, `pos`, `face`, `state`, `item`? |
| `"player_attack_entity"` | Tak | `player`, `entity` |
| `"player_block_contact"` | Tak | `player`, `world`, `pos`, `state` |
| `"player_spin_contact"` | Tak | `player`, `entity` |
| `"player_boxes_changed"` | Nie | `player`, `world`, `change` |
| `"player_advancement_criterion"` | Tak | `player`, `advancement`, `criterion` |
| `"player_advancement_awarded"` | Nie | `player`, `advancement`, `criterion` |
| `"player_experience_gain"` | Tak | `player`, `amount`*, `reason` |
| `"player_level_change"` | Nie | `player`, `old_level`, `new_level` |
| `"player_use_item"` | Tak | `player`, `hand`, `item`, `sneaking`, `handled`*, `cooldown_ticks`*, `after_use`*? |
| `"player_client_tick_end"` | Nie | `player` |
| `"player_swing"` | Tak | `player`, `hand`, `item`?, `sneaking` |
| `"player_slot_change"` | Tak | `player`, `old_slot`, `new_slot` |
| `"virtual_interact"` | Nie | `player`, `object`, `action`, `hand`?, `hit`?, `secondary`? |

Dla gracza przeniesionego podczas restartu na gorąco serwer wywołuje `"hot_restart_adopt"` zamiast `"player_join"`. Nigdy nie wywołuje obu zdarzeń. Pole `how` wskazuje, czy gracz pozostał w grze, ponownie przeszedł konfigurację czy wrócił po przeniesieniu na inny serwer. Serwer nikomu nie ogłasza dołączenia gracza, więc zdarzenie nie zawiera komunikatu.

Każda funkcja obsługi `"player_join"`, `"player_kick"`, `"player_quit"`, `"player_transfer"`, `"player_change_server"` i `"hot_restart_adopt"` otrzymuje własny pełny budżet na tick. Jej czas obciąża wyłącznie danego gracza. Serwer wywołuje ją nawet wtedy, gdy gracz wyczerpał już swój przydział. Jeśli funkcja przekroczy własny limit, serwer nadal może zaliczyć wtyczce błąd.

Serwer wywołuje `"player_kick"` przed rozłączeniem, po jednym razie dla każdego gracza online wskazanego w poleceniu `/kick`. Robi to także, zanim wywołanie `player_kick` przez wtyczkę rozłączy gracza. Jeśli anulujesz zdarzenie, gracz pozostanie na serwerze, a polecenie pominie go w wyniku. Żądanie rozłączenia dodane do kolejki przez wtyczkę zostanie wtedy odrzucone. Zmieniona treść `reason` pojawi się zarówno na ekranie rozłączenia, jak i w odpowiedzi na polecenie. Bany, błędy protokołu, rozłączenia z poziomu interfejsu zarządzania i utrata połączenia nie wywołują tego zdarzenia.

W zakresie `net` funkcja `player_kick` dodaje żądanie do kolejki. Serwer wywołuje zdarzenie, gdy funkcja zwrotna się zakończy, a połączenie wróci na swoje miejsce. Funkcja obsługi `"player_kick"` może anulować wyrzucenie i przenieść gracza na inny serwer za pomocą `player_transfer`. W funkcjach obsługi `"player_kick"` i `"player_transfer"` wywołanie `player_kick` zwraca `denied`. Wywołanie `player_transfer` zwraca ten błąd tylko w funkcji obsługi `"player_transfer"`.

Serwer wywołuje `"player_quit"`, gdy gracz opuszcza grę. Nie masz gwarancji, że zmiany wprowadzone wówczas przez funkcję obsługi, np. w ekwipunku lub stanie zdrowia gracza, zostaną zapisane. To, co chcesz zachować, zapisz w danych wtyczki.

Od wersji 1.99 pole `cause` tylko do odczytu ma wartość typu `QuitCause`. Odczytaj ją za pomocą `let cause: u32? = e.get("cause")`. Zamknięcie połączenia przez drugą stronę lub nieznana przyczyna daje `disconnected`. Wyrzucenie gracza lub blokada daje `kicked`, przekroczenie limitu czasu `timed_out`, błąd pakietu `fault`, a inna decyzja serwera `server`. Wartość `transferred` pojawia się dopiero wtedy, gdy brama zwolni gracza. Samo żądanie przeniesienia, anulowanie wyrzucenia lub rozpoczęcie ponownej konfiguracji nie wywołuje zdarzenia wyjścia. Zmiana lub pominięcie `message` nie wpływa na `cause`.

Zbyt długi brak aktywności daje `idle`, a ponowne zalogowanie się na to samo konto `replaced`. Wywołanie `connection_disconnect` przez wtyczkę liczy się jako wyrzucenie. Po `/transfer` lub `player_transfer` klient sam zamyka połączenie, co daje `disconnected`. Na starszym serwerze `e.get` zwraca `none`. Kolejne wersje mogą dodać nowe przyczyny, więc nieznaną traktuj jak `server`.

Serwer wywołuje `"player_transfer"`, zanim polecenie `/transfer` lub wywołanie `player_transfer` przez wtyczkę przeniesie gracza na inny serwer. Jeśli anulujesz zdarzenie, gracz pozostanie na tym serwerze, a `/transfer` nie uwzględni go w wyniku. Funkcja obsługi może zmienić `host` i `port`. Jeśli podasz pustą nazwę hosta lub port spoza zakresu od 1 do 65535, dane pole zachowa poprzednią wartość. Transfery wykonywane przez serwer w ramach restartu na gorąco nie wywołują tego zdarzenia.

Serwer wywołuje `"player_change_server"`, zanim wtyczka przeniesie gracza wywołaniem `player_change_server` na inny serwer [sieci](../guide/network.md). Po anulowaniu gracz pozostaje tutaj. Funkcja obsługi może zmienić `server`. Jeśli ID nie oznacza innego serwera sieci, zostaje poprzednia wartość. Zdarzenie nie zachodzi, gdy sieć odsyła gracza na serwer wejściowy, na przykład po wyrzuceniu. Jego funkcje obsługi nie mogą wywołać `player_change_server`, `player_transfer` ani `player_kick`.

Serwer wywołuje `"player_move"` dla każdego pakietu ruchu, który zmienia pozycję gracza lub kierunek jego patrzenia. Robi to po zaakceptowaniu ruchu, a przed `"player_move_block"`. Jeśli anulujesz pierwsze zdarzenie, drugie nie wystąpi. Pola `to_yaw` i `to_pitch` zawierają kąty w postaci przechowywanej przez serwer. Kąt obrotu w poziomie mieści się w zakresie od -180 do 180, a kąt nachylenia od -90 do 90. Ruch podczas jazdy, snu lub oczekiwania na potwierdzenie teleportacji nie wywołuje tego zdarzenia.

Od wersji API 1.96 w zdarzeniu `"player_teleport"` odczytasz początkowe flagi `TeleportRelative` za pomocą `e.get<u32>("relatives")`. Na przykład `TELEPORT_RELATIVE_X` oznacza, że klient dodaje przesunięcie do swojej bieżącej współrzędnej X. `player_move_by` ustawia wszystkie dziewięć flag. Perła endu ustawia `yaw` i `pitch`. Portale Netheru, bramy Endu i owoc refrenusu ustawiają też cztery flagi prędkości. Wejście do Endu ustawia te same flagi oprócz `yaw`. Wyjście z Endu, `/tp` do bytu i pozostałe teleportacje z wtyczek nie ustawiają żadnej. `/tp` do innego świata nigdy nie ustawia flag położenia, a z `facing` obraca gracza dopiero po przeniesieniu. Zawsze odczytuj i zapisuj `to` we współrzędnych bezwzględnych. Jeśli po zakończeniu obsługi zdarzenia `to_world` różni się od pierwotnego świata docelowego, serwer wyczyści trzy flagi położenia w wysyłanym pakiecie. Wszystkie procedury obsługi nadal widzą początkowe flagi.

Serwer wywołuje `"tab_complete"`, gdy gracz prosi o podpowiedzi do polecenia. W funkcji obsługi możesz dodawać i usuwać elementy listy `suggestions` oraz zmieniać ich kolejność. Dotychczasowe podpowiedzi zachowują opisy wyświetlane po najechaniu kursorem, a nowe ich nie mają. Serwer wysyła pierwszych 1000 podpowiedzi. Każda zastępuje ten sam fragment polecenia.

Serwer wywołuje `"player_chat"` po przefiltrowaniu tekstu, zanim roześle zwykłą wiadomość gracza na czacie. Obsługa zdarzenia obciąża budżet klienta. Jeśli anulujesz zdarzenie, nikt nie otrzyma wiadomości. Maska ustawiona przez wtyczkę obowiązuje wszystkich odbiorców poza nadawcą, niezależnie od ich ustawień filtrowania tekstu. Jeśli wtyczka nie ustawi prawidłowej maski, standardowa maska gry działa jak zwykle tylko u osób, które włączyły filtrowanie. Podpisany tekst nigdy się nie zmienia.

Opcjonalne pole `filter_mask` to tag złożony, w którym `type` ma wartość `pass_through`, `fully_filtered` lub `partially_filtered`. W przypadku maski częściowej `mask` jest tablicą wartości typu Long. Jej bity oznaczają jednostki kodowe UTF-16, począwszy od najmniej znaczącego bitu. Serwer ignoruje nieprawidłową maskę.

Aby ukryć wiadomość przed wybranymi graczami, wpisz w `excluded_recipients` listę ich uchwytów. Możesz na przykład uwzględnić wszystkich, którzy ignorują nadawcę. Na liście może się znaleźć również sam nadawca. Ustawienie listy zastępuje poprzednią, więc najpierw ją odczytaj, a potem uzupełnij. Serwer ignoruje uchwyty nieaktualne, powtórzone i niewskazujące na gracza.

Zdarzenie `"command_preprocess"` występuje w regionie gracza przed wykonaniem jego polecenia. W przypadku poleceń konsoli występuje w instancji globalnej i nie zawiera pola `player`. Funkcja obsługi przyjmuje `u64` i otrzymuje oba rodzaje wywołań. Z tego tokenu utwórz kontekst do dalszych wywołań. Użyj `RegionCtx { token: token }`, gdy pole `player` jest obecne, a `GlobalCtx { token: token }`, gdy go brakuje. Anulowanie zdarzenia pomija polecenie. Zmiana `command` dla konsoli wymaga uprawnienia `console`. Wpisz polecenie bez początkowego `/`, który wpisuje gracz. Jeśli zmienisz `command` tak, że zaczyna się od `/`, serwer wykona polecenie tylko wtedy, gdy wtyczka zarejestrowała polecenie o takiej nazwie, na przykład `//set`. W przeciwnym razie je pominie.

Zdarzenie `"player_sign_command"` występuje w regionie gracza przed każdą akcją `run_command` po klikniętej stronie tabliczki. Pole `front` ma wartość prawdy dla przedniej strony. Tabliczka musi zezwalać na funkcje operatora. Polecenie jest wykonywane ze środka tabliczki z uprawnieniami mistrza gry. Tylko wtyczka z uprawnieniem `console` może zmienić `command`. Ukośnik podlega tym samym regułom co w `"command_preprocess"`. Anulowanie zatrzymuje bieżący wiersz i pozostałe akcje kliknięcia. Tak samo dzieje się, gdy funkcja obsługi zakończy się błędem, wyczerpie budżet lub pozostawi polecenie, które serwer odrzuca. Kolejna funkcja obsługi nie może cofnąć anulowania. Próba zwraca `denied`. Skutki wcześniejszych wierszy oraz nałożony barwnik lub wosk pozostają. Próba zapisu w ekwipunku gracza w trakcie obsługi zwraca `conflict`.

`"player_bed_enter"` występuje, gdy nic innego nie przeszkadza już graczowi zasnąć. Anuluj je, aby gracz nie zasnął. Gra nie podaje mu powodu, więc wyślij mu wiadomość. `"player_game_mode_change"` występuje przed zmianą trybu gry, a `cause` mówi, co go zmienia. Funkcja obsługi, która chce innego trybu, anuluje zdarzenie i ustawia ten tryb. O tryb, który funkcja obsługi tego zdarzenia ustawia przez `player_set_game_mode`, nikt nie jest pytany.

`"player_sign_change"` i `"player_book_edit"` występują przed zapisaniem tego, co napisał gracz. Zmień `lines`, `pages` lub `title`, aby zapisać coś innego. Ustawiony przez ciebie tekst omija filtr tekstu serwera. Te dwa zdarzenia i `"player_bed_enter"` korzystają z budżetu klienta. Jeśli z tego powodu twoja funkcja obsługi zostanie pominięta, nic się nie dzieje. To samo dotyczy `"player_game_mode_change"`, gdy `cause` to `client`.

`"player_custom_click"` pozwala tekstowi lub przyciskowi okna dialogowego wywołać twoją wtyczkę. Dodaj do niego zdarzenie kliknięcia `custom` z ID w przestrzeni nazw wtyczki. Klient może w każdej chwili wysłać dowolne ID i dowolną zawartość, więc przed reakcją sprawdź, co graczowi wolno.

Interakcje z blokami, przedmiotami i bytami obciążają budżet klienta. Jeśli anulujesz interakcję z blokiem lub bytem, serwer pominie domyślną akcję. W funkcji obsługi `"player_interact_entity"` za pomocą `entity_snapshot` odczytasz dane klikniętego bytu.

Od wersji API 1.110 pole `drop_leads` ma na początku każdego zdarzenia `"player_interact_entity"` wartość `true`. Wywołaj `try ctx.event_set_field("drop_leads", to_bytes(Tag.Byte(0)))`, aby odpiąć smycze bez upuszczania ich. Przecięcie kilku smyczy z tego samego węzła na płocie nadal zużywa nożyce tylko raz. Wartość `true` zachowuje zwykłe zasady, więc po odpięciu własnej smyczy w trybie kreatywnym nadal nic nie wypada. Ustawienie nie wpływa na dozowniki ani na smycze zerwane z powodu zbyt dużej odległości. Uderzenie w węzeł to atak, a nie to zdarzenie, więc smycze nadal wypadają. Dotyczy to też gracza, który odpala fajerwerk podczas szybowania.

Zdarzenie `"player_attack_block"` oznacza kliknięcie bloku lewym przyciskiem myszy. Występuje, zanim cokolwiek stanie się z blokiem, czyli zanim zagra blok dźwiękowy, zaświeci się złoże redstone lub pojawi się pierwsze pęknięcie. Serwer wywołuje je raz za każdym razem, gdy gracz zaczyna uderzać w blok, a nie w każdym ticku kopania. W trybie kreatywnym wywołuje je dla każdego niszczonego bloku. Użyj go w narzędziu, które zaznacza lub sprawdza bloki, albo aby blok dźwiękowy nie zagrał. Aby ochronić blok przed zniszczeniem, anuluj `"player_break_check"` lub użyj [obszaru ochrony](worlds-and-blocks.md#protect-log-and-edit-a-world), ponieważ zmodyfikowany klient może dokończyć kopanie, którego nigdy nie rozpoczął. W trybie kreatywnym zdarzenie występuje również wtedy, gdy gracz trzyma miecz, którym nie można tam niczego zniszczyć. Anulowanie przerywa kopanie. Gracz ponownie otrzymuje blok i jego zawartość, a nikt inny nie widzi pęknięć. Klient gracza rysuje pęknięcia tak długo, jak długo gracz trzyma przycisk, i serwer nie może temu zapobiec. Gdy klient uzna blok za zniszczony, zaczyna od nowa, więc zdarzenie występuje ponownie. Widz oraz gracz w trybie przygodowym, którego narzędzie nie może zniszczyć bloku, wywołują co najwyżej `"player_swing"`.

Przeniesienie gracza poza zasięg bloku w tym samym świecie przerywa uderzenie. Przeniesienie do innego świata następuje dopiero po kliknięciu. Jeśli chcesz przerwać uderzenie, anuluj też zdarzenie.

```calx
import calcite.{AbiError, BlockPos, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, str_field}
import std.nbt.{Tag}

@plugin(id: "wand", name: "Wand", version: "0.1.0", api: "1.41")
pub struct Wand {
    corner: Corner
}

// A golden axe marks blocks and breaks none.
@on("player_attack_block")
pub fn corner(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let Tag.Compound(item) = e.fields.find("item") else return
    let ok(id) = str_field(item, ["id"]) else return
    if id != some(String("minecraft:golden_axe")) { return }
    try Event.cancel(ctx, true)
    try ctx.player_send(player, try Text.plain("Corner at {at.x} {at.y} {at.z}").component(ctx), true)
}
```

Klient może wysłać `"player_use_item"` dla każdej z rąk, również wtedy, gdy wcześniejsza interakcja z blokiem lub bytem przekazała akcję do dalszej obsługi. Gracz nie musiał więc celować w powietrze. Sprawdź `hand`, `item` i `sneaking`. Aby wykonać własną akcję, ustaw `handled` na true. Za pomocą `cooldown_ticks` (od 0 do 72000) możesz niezależnie od `handled` ustawić czas odnowienia dla grupy, do której zwykle należy stos. Odliczanie zaczyna się w chwili użycia i zastępuje własny czas odnowienia przedmiotu. Anulowanie ma pierwszeństwo i nie uruchamia odliczania. Zdarzenie nie występuje, gdy ręka jest pusta, gracz jest w trybie widza lub trwa już odnowienie stosu. Te warunki sprawdzają za ciebie [zdolności przedmiotów](inventories.md#item-abilities) w SDK.

Od wersji 1.57 funkcja obsługi z `world_write` może użyć `after_use`, aby zużyć ładunek przy przejęciu obsługi użycia. Zachowaj identyfikator przedmiotu i `use_cooldown` oraz nie zwiększaj liczby sztuk. Pusty tag złożony opróżnia rękę. Pusta sekwencja bajtów wycofuje propozycję. Przy wyjściu z tej samej funkcji `handled` musi mieć wartość true. `Observe` widzi propozycję, zanim serwer sprawdzi zawartość ręki. Anulowanie użycia lub zmiana zawartości ręki odrzuca zmianę i czas odnowienia. Teleportacja gracza przez funkcję obsługi też zużywa ładunek.
Po samym ustawieniu `handled` przedmiot pozostaje w ręce gracza. Aby go zużyć i jednocześnie przyznać nagrodę, zobacz [transakcje przedmiotów](inventories.md#spending-items-and-giving-rewards).

Zdarzenie `"player_client_tick_end"` występuje w regionie gracza, gdy serwer przetwarza pakiet `client_tick_end`, zanim wyzeruje flagi ruchu gracza. W trakcie jednego ticku serwera klient może wysłać kilka takich pakietów albo nie wysłać żadnego. Jeśli budżet klienta się wyczerpie, funkcja obsługi może pominąć powiadomienie. Aby wykryć koniec fazy świata na serwerze, użyj `"tick_end"`.

Zdarzenie `"player_swing"` sygnalizuje żądanie zamachu ręką, zanim serwer je obsłuży. Wskazuje główną rękę, trzymany w niej przedmiot, jeśli jest, oraz to, czy według serwera gracz się skrada. Od API 1.113 możesz je anulować, a wtedy inni gracze nie widzą zamachu. Siła ataku nadal się zeruje. Jeśli budżet pominie twoją funkcję obsługi, zamach jest widoczny. Pchnięcie włócznią oraz zamach przy użyciu przedmiotu lub bloku nie wywołują tego zdarzenia. Za pomocą `"player_slot_change"` możesz odrzucić wybór innego slotu na pasku szybkiego dostępu. Serwer ponownie wysyła wtedy poprzedni slot i nie przerywa używania przedmiotu. Sloty mają numery od 0 do 8.

Zdarzenie `"virtual_interact"` informuje wtyczkę, która utworzyła [byt istniejący jedynie w pakietach](virtual-objects.md), o ataku gracza na ten byt lub interakcji z nim. Pole `object` to uchwyt obiektu wirtualnego. Przy ataku brakuje pól `hand`, `hit` (punkt trafienia względem bytu) i `secondary` (skradanie się). Wszystkie trzy wartości podaje klient, więc sprawdź te, od których zależy działanie wtyczki.

Serwer wywołuje `"player_respawn"` przed wysłaniem pakietu odrodzenia, również po napisach końcowych w Endzie. W funkcji obsługi możesz zmienić `world` i `at` dla tego odrodzenia bez zmiany zapisanego punktu odrodzenia. Zdarzenie `"player_change_world"` występuje po przejściu gracza do innego świata, również przy odrodzeniu.

Zdarzenie `"player_death"` występuje w chwili śmierci gracza w regionie, w którym zginął. Pole `source` określa typ obrażeń. Pole `attacker` wskazuje połączonego z serwerem gracza, który spowodował śmiertelne obrażenia, a `killer` gracza, któremu serwer przypisuje zabójstwo. Mogą to być różne osoby. Na przykład gdy ktoś zepchnie gracza do lawy, serwer odnotuje zabójcę, ale nie odnotuje napastnika. Pole `weapon` przedstawia stan broni zabójcy w chwili śmierci ofiary. Pole `direct` wskazuje, czy sprawca obrażeń zadał je bezpośrednio, więc dla strzały ma wartość false. Wszystkie te pola są opcjonalne.

Zdarzenie występuje po zniknięciu przedmiotów z Klątwą znikania, zanim cokolwiek wypadnie. W `drops` znajdziesz ułożone w kolejności slotów stosy z ekwipunku i wyposażenia, które mają wypaść. Pole `xp` określa, ile punktów doświadczenia wypadnie. Gdy obowiązuje `keepInventory` lub gracz jest widzem, `drops` jest puste, a `xp` wynosi 0. Zastępując `drops`, zmieniasz to, co trafi na ziemię. Jeśli podasz pustą listę, nic nie wypadnie. Wtyczka tworząca groby może tak zrobić po zapisaniu przedmiotów. Przedmioty z osobnych tabel łupów nie trafiają do `drops`. Śmierci nie możesz anulować. Serwer może wysłać własny komunikat o śmierci przed tym zdarzeniem lub po nim, więc nie zakładaj określonej kolejności.

### Bloki, przedmioty i ekwipunki {#blocks-items-and-inventories}

| Zdarzenie | Można anulować | Pola |
| --- | --- | --- |
| `"player_break_check"` | Tak | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `input_flags`? |
| `"block_break"` | Tak | `player`, `pos`, `state`, `drops`*, `xp`*, `input_flags`? |
| `"player_mined"` | Nie | `player`, `world`, `pos`, `state`, `op`, `origin`, `secondary`, `xp`, `instant_xp`*, `input_flags`? |
| `"block_place"` | Tak | `player`, `pos`, `state`*, `against` |
| `"item_drop"` | Tak | `player`, `item`* |
| `"player_drop_result"` | Nie | `player`, `request`, `slot`, `removed`, `emitted`, `entity`?, `reason` |
| `"item_pickup"` | Tak | `player`, `entity`, `item`, `remaining`, `show_pickup`* |
| `"block_break_check"` | Tak | `player`, `record` |
| `"block_break_committed"` | Nie | `player`, `record` |
| `"item_pickup_committed"` | Nie | `player`, `record` |
| `"world_restore_result"` | Nie | `request`, `world`, `record` |
| `"player_teleport_result"` | Nie | `request`, `reason`, `world`?, `position`?, `yaw`?, `pitch`? |
| `"player_profile_result"` | Nie | `request`, `cached`, `status`, `profile`? |
| `"item_consumed"` | Tak | `player`, `item` |
| `"inventory_click"` | Tak | `player`, `inventory`, `slot`, `button`, `action`, `carried`?, `reserved_view`?, `reserved_by`?, `loot_prepare`?, `loot_approve`*? |
| `"recipe_book_place"` | Tak | `player`, `inventory`, `recipe`, `all` |
| `"virtual_menu"` | Nie | `uuid`, `view`, `key`, `phase`, `size`, `player`?, `slot`?, `button`?, `action`?, `carried`?, `inventory`? |
| `"container_open"` | Tak | `player`, `pos`?, `inventory`, `reserved_by`?, `loot_action`*?, `loot_result`? |
| `"container_close"` | Nie | `player`, `inventory` |
| `"craft_item"` | Tak | `player`, `recipe`, `result`*, `grid`, `width`, `batch`, `action`, `button` |
| `"player_crafted"` | Nie | `player`, `recipe`, `result`, `grid`, `width`, `batch`, `batches`, `action`, `button` |
| `"player_trade"` | Tak | `player`, `entity`, `offer`, `cost`, `second_cost`?, `result`, `batch`, `action`, `button` |
| `"player_station_take"` | Tak | `player`, `pos`?, `station`, `recipe`?, `inputs`, `result`, `batch`, `action`, `button` |
| `"item_damage"` | Tak | `player`, `item`, `slot`, `amount`*, `asked`, `entity`, `world`, `equipment`, `left`, `max`, `can_break` |
| `"mob_item_damage"` | Tak | `entity`, `world`, `equipment`, `item`, `amount`*, `asked`, `left`, `max` |
| `"item_mend"` | Tak | `player`, `item`, `slot`, `orb`?, `points`, `amount`*, `world`, `equipment`, `target`*, `worth`, `left`*? |
| `"anvil_prepare"` | Tak | `player`, `pos`?, `first`, `second`?, `name`, `result`*?, `cost`*, `materials`*, `limit`*, `uncapped`?, `uncapped_cost`? |
| `"grindstone_prepare"` | Tak | `player`, `pos`?, `first`?, `second`?, `result`*?, `xp_min`*, `xp_max`* |
| `"smithing_prepare"` | Tak | `player`, `pos`?, `recipe`?, `template`?, `base`, `addition`?, `result`*?, `template_cost`*, `addition_cost`* |
| `"jukebox_playlist_advance"` | Tak | `world`, `pos`, `playlist`, `inventory`, `slot`, `next_disc`, `current_disc`? |
| `"sulfur_cube_swallow"` | Tak | `player`, `entity`, `hand`, `old`?, `item`* |
| `"sulfur_launch"` | Nie | `entity`, `world`, `pos`, `source`, `velocity`, `motion` |
| `"enchanting_prepare"` | Tak | `player`, `pos`?, `item`, `enchantable`, `shelves`, `lapis`, `seed`, `offers`* |
| `"enchanting_apply"` | Tak | `player`, `pos`?, `button`, `item`*, `enchantments`*, `clue`?, `clue_level`?, `required_level`, `levels`*, `lapis`* |
| `"player_item_wear"` | Nie | `player`, `changes` |

`"sulfur_cube_swallow"` (1.133) Kostka siarki przyjęła blok z ręki gracza. Anulowanie pozostawia oba stosy na miejscu. Zmiana proponowanego przedmiotu wymaga `world_write` i pozostawia stos gracza bez zmian. Gdy kostka jest pusta, pole `old` nie występuje. `item` oznacza jeden blok. Bez zmian zużywany jest jak zwykle jeden blok, z wyjątkiem trybu kreatywnego. Zamiennik musi być nieprzypisany, mieścić się w slocie wyposażenia, należeć do `#minecraft:sulfur_cube_swallowable` i mieć inny typ niż `old`. Jeśli sprawdzenie lub obsługa z prawem do anulowania zakończy się błędem, oba stosy pozostaną na miejscu. Podczas wywołania ekwipunek gracza jest zarezerwowany. Podnoszenie z ziemi i dozowniki są obsługiwane osobno.

`"sulfur_launch"` (1.133) Gejzer silnej siarki nadał bytowi prędkość skierowaną w górę. Zdarzenie zgłasza każdy nadany impuls, także w przypadku graczy. Filtr wybiera wyrzucony byt. `pos` oznacza blok, a `source` wylot nad wodą. `velocity` to dodana prędkość, a `motion` to prędkość wynikowa. Obie są podane w blokach na tick. Sama zmiana odległości upadku nie wywołuje powiadomienia. Wywołanie jest pomijane, jeśli wtyczkom nie został już czas w tym ticku.

`"jukebox_playlist_advance"` (1.73) Szafa grająca zaraz wymieni płytę z pojemnikiem nad nią. Anulowanie pozostawia oba stosy na miejscu. Wskaźnik zostaje na wybranym slocie. Jeśli stara płyta miała zagrać ponownie, zagra. Pusta szafa może spróbować ponownie w następnym ticku. Ekwipunek to migawka tylko do odczytu na czas obsługi zdarzenia. Błąd procedury uprawnionej do anulowania wymiany również ją zatrzymuje. Obserwatorzy nie mogą jej anulować. To, co procedura zmieni w pojemniku lub szafie, następuje dopiero po wymianie. Jeśli chcesz przenieść płyty samodzielnie, najpierw anuluj wymianę i podaj `expect` w `Edit.set_slot`. Gdy nie możesz podjąć decyzji, anuluj, zamiast zwracać błąd: wtyczka, która wciąż zawodzi, zostaje wyłączona, a wymiany odbywają się bez niej. Pusta szafa pyta do 20 razy na sekundę. W przypadku podwójnej skrzyni `inventory` i `slot` obejmują tylko połowę nad szafą. Płyty z danymi zbyt dużymi na zdarzenie (ponad 1 MiB) pozostają na miejscu, dopóki nasłuchuje procedura, która może anulować, i nie jest ona wywoływana.

Zdarzenia `"player_break_check"`, `"block_break"` i `"player_mined"` zawierają `input_flags`, jeśli klient zgłosił stan klawiszy ruchu. Serwer odczytuje ostatni zgłoszony stan w ticku, w którym blok zostaje zniszczony. Dotyczy to również kolejnych bloków niszczonych w ramach tej samej serii. Wartości bitów to 1 dla ruchu do przodu, 2 do tyłu, 4 w lewo, 8 w prawo, 16 dla skoku, 32 dla skradania się i 64 dla sprintu. Serwer zeruje niezdefiniowane starsze bity.

Zdarzenie `"item_damage"` występuje tuż przed utratą wytrzymałości przedmiotu gracza, a `"mob_item_damage"` dotyczy przedmiotu stworzenia. `asked` podaje pierwotny koszt, a `amount` koszt po uwzględnieniu zaklęć. Zdarzenie nie występuje w trybie kreatywnym, dla niezniszczalnego przedmiotu ani przy koszcie zmniejszonym do zera. Anuluj zdarzenie lub ustaw `amount` na zero, aby oszczędzić przedmiot. Czynność nadal dochodzi do skutku. Przy Wielostrzałach każdy pocisk ma osobny koszt. Rzucony trójząb zachowuje przynajmniej jeden punkt, nawet gdy wtyczka podniesie koszt.

Dozowniki i kopia broni przechowywana przez pocisk nie wywołują tych zdarzeń. W trakcie wywołania wtyczki w trybie live nie występuje żadne z dwóch zdarzeń zużycia ani `item_mend`. Podczas tych trzech zdarzeń nawet wtyczka z `whole_world` nie może wczytać brakującego chunka.

`slot` stosuje numerację `inventory_get` (0–40) lub ma wartość -1 dla przedmiotu na kursorze i każdego innego poza ekwipunkiem. `equipment` wskazuje miejsce wyposażenia. Podczas `item_damage` i `item_mend` wywołanie `inventory_set` dla ekwipunku gracza zwraca obecnie `STATUS_CONFLICT`. Użyj pól zdarzenia. Ten przykład chroni ostatni punkt stosu, gdy `heirloom:keep` w `minecraft:custom_data` ma wartość całkowitą 1.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{ItemWear}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "heirloom", api: "1.60")
pub struct Heirloom {
    spare: Spare
}

@on("item_damage")
pub fn spare(ctx: RegionCtx, e: Event) ! AbiError {
    var wear = try ItemWear.read(e)
    if not wear.breaks() { return }
    let item = try wear.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "keep")) ?? Tag.End {
        let last = wear.left - 1
        try wear.set_amount(ctx, last)
    }
}
```

Zdarzenie `"item_mend"` występuje przy każdej naprawie opłacanej doświadczeniem. Przy doświadczeniu z wydobycia brakuje pola `orb`. Anulowanie przekazuje graczowi pozostałe `points`. Ustaw `target` na inne miejsce w ekwipunku, aby naprawić inny uszkodzony przedmiot. Gdy miejsce jest puste lub przedmiot jest nieuszkodzony, gracz otrzymuje wszystkie punkty. Serwer ogranicza `amount` do wielkości uszkodzenia. Ustaw `left` od zera do `points`, aby zmienić zwykły koszt. Pozostałe doświadczenie może naprawić kolejny przedmiot. Seria kończy się, gdy zmiana zapewnia darmową naprawę lub po 64. zdarzeniu.

`send_to` zmienia cel, ale do czasu ustawienia wartości `Mend.amount()` nadal podaje wielkość naprawy pierwotnego przedmiotu. Domyślnie serwer wykorzystuje całe `worth` do naprawy nowego przedmiotu, do wysokości jego uszkodzenia. Ustawienie `amount` pozwala naprawić więcej, niż pokrywa doświadczenie. Koszt jest zaokrąglany w dół, więc naprawa za mniej niż jeden punkt jest darmowa.

Podczas `item_mend` wywołanie `Mend.proposal(ctx)` korzysta z `event_mend_plan` i odczytuje po wszystkich dotychczasowych zmianach cel `target`, ilość ograniczoną do uszkodzenia `amount`, koszt `spent`, resztę `left` i stan anulowania `cancelled`. Gdy `points` wynosi 7, a `worth` 21, naprawa 11 punktów kosztuje 3 i pozostawia 4. Przy prawidłowym celu pierwszeństwo ma jawnie ustawiona reszta. Anulowanie lub nieprawidłowy cel pozostawia wszystkie punkty. Kolejna procedura obsługi może zmienić propozycję.

Po wykonaniu akcji `mending` wywołanie `MendSettlement.read(e)` odczytuje pola `mend_slot`, `xp_spent`, `xp_left` i `xp_source` z `player_action`. Miejsce oznacza indeks w ekwipunku w chwili naprawy lub -1 poza ekwipunkiem. Źródłem jest `orb` lub `mining`. Reszta jest zapisywana przed następną naprawą lub zdarzeniem `player_experience_gain`. Powiadomienie pojawia się tylko po zwiększeniu trwałości. Dla starszych hostów i innych akcji wynikiem jest `none`.

Ta wtyczka zwraca połowę kosztu w zaokrągleniu w dół, gdy `tinker:discount` w stosie ma wartość całkowitą 1.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.durability.{Mend}
import calcite.kit.{Event}
import std.nbt.{Tag}

@plugin(id: "tinker", api: "1.137")
pub struct Tinker {
    save: Save
}

@on("item_mend")
pub fn save(ctx: RegionCtx, e: Event) ! AbiError {
    var mend = try Mend.read(e)
    let item = try mend.item(ctx)
    if let Tag.Int(1) = (try item.data_tag(ctx, "discount")) ?? Tag.End {
        let plan = try Mend.proposal(ctx)
        if plan.spent > 1 { try mend.set_left(ctx, plan.left + plan.spent / 2) }
    }
}
```

Jeśli wtyczka nasłuchuje jednego z tych trzech zdarzeń, całe zdarzenie wraz ze stosem i pozostałymi polami musi się zmieścić w 1 MiB (1 048 576 bajtów). Dekoder NBT ma limit pamięci 2 MiB. Gdy serwer nie może zakodować lub ponownie odczytać zdarzenia, wtyczka niczego nie otrzymuje, a zmianę uznaje się za anulowaną. Czynność dochodzi do skutku, przedmiot pozostaje bez zmian, a gracz otrzymuje niewykorzystane doświadczenie. Jeśli żadna wtyczka nie nasłuchuje tego zdarzenia, obowiązuje zwykły koszt.

Zdarzenie `"player_item_wear"` informuje wtyczkę, które przedmioty gracza straciły wytrzymałość w danym ticku. Serwer wywołuje je w następnym ticku gry tego gracza, po uwzględnieniu zaklęć i napraw z tego samego ticka, w tym zaklęcia Naprawa. Pomija sloty, w których ostatecznie nie ubyło wytrzymałości. Lista `changes` zawiera po jednym tagu złożonym na slot. Każdy wpis zawiera `slot` (od 0 do 45 w menu gracza lub 46 dla kursora), `item` (stos przed pierwszą zmianą w danym ticku), `max` (maksymalną wytrzymałość) i `left` (pozostałą wytrzymałość lub 0, jeśli przedmiot się zepsuł). Poniższa wtyczka ostrzega gracza, gdy narzędzie jest już prawie zużyte.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, compound, field, tell}
import std.nbt.{Tag}

@plugin(id: "lastuses", name: "Last uses", version: "0.1.0")
pub struct LastUses {
    warn: Warn
}

@on("player_item_wear")
pub fn warn(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let Tag.List(changes) = e.fields.find("changes") else return
    for change in changes {
        let ok(row) = compound(change) else continue
        let ok(left) = field<i32>(row, ["left"]) else continue
        let uses = left ?? 0
        if uses > 0 and uses <= 10 {
            try tell(ctx, player, Text.plain("{uses} uses left"))
        }
    }
}
```

Zdarzenie `"craft_item"` następuje po `"inventory_click"`, gdy gracz może zabrać wynik z siatki wytwarzania w ekwipunku lub ze stołu rzemieślniczego. Sam podgląd lub kliknięcie, które niczego nie zabiera, nie wywołuje zdarzenia. Przy kliknięciu z Shiftem lub użyciu Ctrl+Q serwer przedstawia do zatwierdzenia każdą partię po kolei. Pole `recipe` zawiera identyfikator receptury. Zmieniając `result`, zmieniasz to, co otrzyma gracz, bez wpływu na składniki i to, co po nich pozostaje. Jeśli gracz celowo wyrzuca przedmioty, serwer wywołuje następnie `"item_drop"`. Anulowanie dowolnej partii lub wyrzucenia, zastąpienie menu albo zapis w ekwipunku gracza powoduje odrzucenie wszystkich przygotowanych skutków kliknięcia. Zmiany wprowadzone przez samą funkcję obsługi pozostają w mocy. Przy kliknięciu z Shiftem, gdy wyświetlany stos już się nie mieści, serwer sprawdza, czy zmieściłby się jeszcze ostatni zatwierdzony wynik. Każda partia nadal wymaga osobnej decyzji.

Aby zliczać udane operacje wytwarzania, użyj `"player_crafted"`. Po zatwierdzeniu całego kliknięcia, w tym wszystkich kontroli wyrzucania przedmiotów, serwer zgłasza każdą partię po kolei. Jeśli druga z dwóch partii zostanie odrzucona, serwer nie zgłosi żadnej. Pola są tylko do odczytu. Numeracja `batch` zaczyna się od 1, a `batches` podaje łączną liczbę partii dla tego kliknięcia. Pole `result` uwzględnia zmiany z `"craft_item"` i pokazuje wynik sprzed przetworzenia map oraz zmian przy wyrzucaniu. Nie gwarantuje, że stos trafił do ekwipunku.

Zdarzenia `"player_trade"` i `"player_station_take"` następują po `"inventory_click"`, zanim gracz dokona wymiany z osadnikiem lub wędrownym handlarzem albo odbierze wynik z przecinarki do kamienia, krosna lub stołu kartograficznego. Zachodzą raz na każdy odbiór, zanim cokolwiek zostanie zużyte. Jeśli Shift+kliknięcie, Ctrl+Q lub podwójne kliknięcie daje kilka odbiorów, `batch` liczy je od 1. Pełny ekwipunek, kursor, na którym wynik się nie zmieści, lub wyprzedana oferta nie wywołują zdarzenia. Żadnego pola nie można zmienić. Anulowanie przerywa kliknięcie w tym miejscu: to, co zostało już odebrane, pozostaje, a gracz ponownie otrzymuje stan menu. To samo dzieje się, gdy funkcja obsługi zmieni oferty handlarza, wybór w menu bloku albo ekwipunek, kursor, wybrany slot paska szybkiego dostępu, menu, świat, tryb gry lub pozycję gracza, a wprowadzone przez nią zmiany pozostają. Zabicie gracza albo usunięcie handlarza lub bloku następuje dopiero po zakończeniu całego kliknięcia, więc funkcja, która to robi, powinna też anulować zdarzenie. Wyrzucany wynik przechodzi następnie przez `"item_drop"`. Oba zdarzenia korzystają z budżetu klienta. Jeśli z tego powodu twoja funkcja obsługi zostanie pominięta, odbiór jest odrzucany. Menu z `inventory_open_virtual` nie wywołują żadnego z nich.

Zdarzenie `"item_pickup"` występuje, gdy gracz może podnieść co najmniej jeden przedmiot. Pole `item` zawiera cały stos dostępny do podniesienia. Jeśli anulujesz zdarzenie, stos pozostanie na ziemi i będzie można ponowić próbę. Zmiany w ekwipunku wchodzą w życie przed przeniesieniem przedmiotów, więc nawet po wyrażeniu zgody do ekwipunku może trafić mniej przedmiotów lub żaden. Jeśli funkcja obsługi dodaje do kolejki usunięcie bytu, powinna też anulować podniesienie.

Od API 1.108 `remaining` określa, ile przedmiotów powinno zostać na ziemi według stanu sprzed uruchomienia pierwszej procedury obsługi. Zmiany w ekwipunku mogą wpłynąć na wynik. Faktyczną liczbę dodanych przedmiotów podaje `"item_pickup_committed"`. Ustaw `show_pickup` na `false`, aby ukryć animację przed wszystkimi graczami śledzącymi przedmiot, także przed graczem, który go podnosi. Każda próba zaczyna się od `true`. Zwykle animacja jest wysyłana tylko po podniesieniu całego stosu. Ukrycie jej nie przeszkadza w usunięciu podniesionej encji. Bez niej nie słychać też dźwięku podnoszenia, ponieważ klient odtwarza go razem z animacją.

W API 1.4 dodano trzy zdarzenia dla wtyczek, które potrzebują zapisu wykonanych czynności. Są to `"block_break_check"`, `"block_break_committed"` i `"item_pickup_committed"`. Wymagają uprawnień `events` i `action_audit`. Rekordy mogą ujawnić zawartość pojemników i prywatne dane ekwipunku. Jeśli jako operator nie chcesz powierzać wtyczce tych danych, odmów jej uprawnienia `action_audit`.

Zdarzenie `"block_break_check"` występuje przed symulacją, po uzyskaniu zgody w `"player_break_check"`. Obejmuje zarówno wydobywanie bezpośrednio przez gracza, jak i zlecone przez wtyczkę. Sprzeciw lub błąd kontroli uniemożliwia usunięcie bloku. Sprzeciwu nie można cofnąć. Wyłączona wtyczka ochronna nadal blokuje wydobywanie, dopóki jej nie naprawisz lub nie usuniesz i nie uruchomisz ponownie serwera. Sprawdź w komunikatach startowych, czy wtyczka ochronna się załadowała. Jeśli żadna funkcja nie nasłuchuje zdarzenia, ochrona nie działa.

Wszystkie trzy zdarzenia zawierają pole `player` i niezmienny tag złożony NBT `record`. Funkcje obsługi mogą odczytywać metadane wywołania, `event_flags`, `event_cancelled`, nazwę i UUID gracza, konfigurację oraz własne dane wtyczki. Mogą też pisać do dziennika. Na etapie kontroli można anulować czynność. Po jej zatwierdzeniu `event_cancel` zwraca `denied`. Tylko przy obsłudze zdarzeń po zatwierdzeniu czynności można zapisywać dane wtyczki i wymaga to uprawnienia `persistence`. Pozostałe wywołania zwracają `STATUS_WRONG_PHASE`.

- Każdy rekord zawiera `schema` (Int o wartości 1), `op` (Long, numer operacji w obrębie sesji), `actor` (UUID w postaci tekstowej), `name`, `world` (identyfikator wymiaru), `tick` i `time` (czas uniksowy w milisekundach). Tylko rekordy zatwierdzonych czynności mają pole `sequence`. To licznik wspólny dla usuwania bloków i podnoszenia przedmiotów w danej sesji. Pominięte lub zbyt duże powiadomienie może pozostawić lukę w numeracji. Sam numer kolejny nie dowodzi kompletności historii.
- Rekordy niszczenia bloku mają te same wartości `op`, `origin` i `secondary` co zwykła kontrola wydobywania. Zawierają `pos` (trzy liczby całkowite), `before` (stan bloku) oraz `before_entity`, jeśli istnieje. Podczas kontroli widzisz blok przed wygenerowaniem łupu. Zdarzenie `"block_break_committed"` opisuje usunięcie bloku i zawiera `after` oraz opcjonalne `after_entity`. Lista `spills` wiąże `slot` pojemnika z polami `uuid` i `stack` przedmiotu, który pojawił się w świecie. Pole `complete` dotyczy wyłącznie śledzonej zawartości pojemnika w chwili pojawienia się przedmiotów. Nie obejmuje łupu z samego bloku, sąsiednich bloków ani późniejszego łączenia stosów.
- Zdarzenie `"item_pickup_committed"` występuje tylko wtedy, gdy w ekwipunku przybyło przedmiotów. Zawiera `uuid` bytu przedmiotu leżącego na ziemi, dostępny do podniesienia stos `stack`, liczbę faktycznie podniesionych przedmiotów `gained`, liczbę pozostałych na ziemi `remaining` i listę `slots` ze zmienionymi slotami. Każdy wpis podaje `slot` w menu gracza oraz opcjonalne pola `before` i `after`. W trybie kreatywnym przy przepełnionym ekwipunku przedmiot może zniknąć z ziemi, choć nic nie trafi do ekwipunku.

W API 1.5 dodano `"world_restore_result"`, które przekazuje wynik wywołania `world_restore`. Zdarzenie trafia wyłącznie do globalnej instancji wtyczki, która wykonała wywołanie. Zawiera numer żądania `request`, uchwyt świata `world` i tag złożony NBT `record`. Subskrypcja wymaga uprawnienia `action_audit`. Opis planu i rekordu znajdziesz w sekcji [Cofanie zmian](worlds-and-blocks.md#restoring-changes).

Użyj `player_teleport_request`, aby poznać wynik podróży. Numer znajdziesz w `request` zdarzenia `"player_teleport_result"`. Błąd lub nieudana komenda odrzuca podróż. Serwer obsługuje do 16 żądań na tick po zwykłych przekazaniach. Zleca wczytanie brakujących chunków w kolejce terenu i ponawia próbę do 100 razy. Po przekierowaniu chunki muszą być gotowe od razu. Wynik przychodzi w późniejszym wywołaniu globalnym. Przeładowanie lub wyłączenie kończy dostarczanie do poprzedniej instancji. `moved` potwierdza ustawienie pozycji przez serwer, nawet w tym samym miejscu. Serwer nie czeka na klienta. Gdy czeka więcej niż 16 żądań, każde z nich jest sprawdzane rzadziej niż raz na tick. Próba przy pełnej kolejce terenu się nie liczy, do 1200 takich prób. Żądanie może czekać kilka sekund, więc może zabrać gracza z miejsca, do którego trafił po nowszej teleportacji. Na jednego gracza może czekać 8 żądań, a na cały serwer 256, łącznie dla wszystkich wtyczek. `unavailable` dotyczy też gracza, który nie żyje lub się odradza. Po zatrzymaniu serwera oczekujące żądania kończą się bez wyniku. Późniejsze wersje mogą dodać powody, więc nieznany powód traktuj jak brak teleportacji.

Serwer wysyła `"player_profile_result"` w późniejszym wywołaniu globalnym tylko do instancji wtyczki, która wysłała [zapytanie o profil](players.md#account-profiles). Dotyczy to także wyników z pamięci podręcznej. Dopasuj `request` do dodatniej wartości `i64` zwróconej przez wywołanie. Wyłączenie lub ponowne wczytanie wtyczki kończy dostarczanie wyników do tej instancji.

Użyj `"player_break_check"`, aby zabezpieczyć blok przed usunięciem, również na żądanie wtyczki. Pierwsze uderzenie mogło już wywołać efekt bloku. Funkcja obsługi może odczytać dane, zapisać wpis w dzienniku lub anulować zniszczenie bloku. Gdy jedna funkcja sprzeciwi się usunięciu bloku, żadna kolejna nie może tego cofnąć.

Do samej obserwacji wystarczy uprawnienie `events`. Funkcja, która może zablokować zniszczenie bloku, potrzebuje też `protect_mining`. Jeśli taka funkcja zakończy się błędem, serwer odmówi zniszczenia bloku. Jeśli po serii błędów serwer wyłączy wtyczkę, wydobywanie pozostanie zablokowane, dopóki nie naprawisz lub nie usuniesz wtyczki i nie uruchomisz ponownie serwera.

Od API 1.47 wtyczka, która niczego nie chroni, może pozwolić na dalsze wydobywanie bez swojej funkcji obsługi, gdy zostanie wyłączona. Służy do tego `required: false`:

```calx
@on("player_break_check", required: false)
```

Dopóki wtyczka działa, nieudane wywołanie nadal odrzuca dane zniszczenie bloku. Wartością domyślną jest `true` i wtyczka chroniąca bloki powinna ją zachować. Jeśli wtyczka ma dwie funkcje obsługi o tym samym priorytecie, obie potrzebują `required: false`. Na serwerze starszym niż API 1.47 wydobywanie bez tej funkcji nadal jest zablokowane. Bez atrybutów SDK wywołaj `event_set_required` podczas ładowania.

Podczas kontroli użyj UUID gracza i lokalnej reguły. Możesz odczytać dane lub konfigurację wtyczki. Nie możesz tu wywołać `permission_check`, funkcji ekwipunku ani innych usług.

Aby zlecić wydobycie kolejnego bloku, zadeklaruj `events` i `mine_as_player` w manifeście dla API 1.2. Zasubskrybuj `"player_mined"` w regionie, a `"player_break_result"` globalnie.

Od API 1.4 możesz ustawić `instant_xp` przy każdym wywołaniu `player_mined`, aby przyznać graczowi bezpośrednio punkty `xp` oczekujące w kolejce. Najpierw punkty z każdej pierwotnej kuli doświadczenia trafiają do mechanizmu zaklęcia Naprawa. Inne kule pozostają w świecie. Jeśli wtyczka nie podejmie decyzji, narzędzie się zmieni lub kolejka będzie niedostępna, doświadczenie wypadnie jak zwykle. Zwykła naprawa tego samego narzędzia w ręce gracza nie zmienia pierwotnego terminu składania żądań.

Poczekaj, aż gracz w trybie przetrwania pomyślnie wydobędzie blok z `secondary = false`. W regionie wywołaj `try_break_as_player(player, world, pos, expected, origin)`, podając dokładny stan bloku docelowego i numer pierwotnej operacji. Tylko ostatnie bezpośrednie wydobycie pozwala składać żądania, przez maksymalnie 200 ticków. We wtyczce wybierz bloki docelowe i tempo wydobywania. W jednym z kolejnych ticków serwer ponownie sprawdzi gracza, świat, region, zasięg, blok i narzędzie.

Gdy gracz się przemieści, nadal obowiązuje jego zwykły zasięg. Aby dokończyć wydobywanie grupy bloków poza tym zasięgiem, w manifeście dla API 1.6 poproś o `mine_as_player` i `mine_from_origin` oprócz `events`. Serwer dopuści wtedy również bloki oddalone od pierwszego bloku o maksymalnie 16 bloków. Mierzy odległość między środkami bloków w trzech wymiarach. Operator może zmienić ten dystans dla konkretnej wtyczki, ustawiając `mining-origin-radius` (od 1 do 64) w sekcji `[plugins.<id>]` pliku `plugins/capabilities.toml`, na przykład `mining-origin-radius = 32`. Samo ustawienie nie przyznaje żadnych uprawnień. Wartość spoza zakresu serwer odnotuje w dzienniku i użyje wartości 16. Wydobycie kolejnych bloków nie przesuwa środka ani nie wydłuża limitu 200 ticków. Teleportacja przerywa serię. Nadal obowiązują kontrole załadowania chunków, regionu, narzędzia i ochrony.

W API 1.6 zdarzenie `player_break_result` z `reason = "denied"` i `check_failed = true` oznacza, że wymagana funkcja obsługi `player_break_check` lub `block_break_check` zakończyła się błędem albo nie mogła się uruchomić. Przy samym sprzeciwie pole to jest nieobecne. Pominięcie obserwatora nie może go ustawić. Pole nie wskazuje, który budżet został wyczerpany.

Wyślij żądanie z funkcji obsługi zdarzenia bezpośredniego wydobycia, z polecenia regionalnego lub z zadania zaplanowanego dla tego gracza. Jeśli narzędzie się zepsuło, upłynął termin liczony od pierwotnej operacji lub zmienił się blok docelowy, wywołanie może od razu zwrócić `STATUS_CONFLICT`. Zmiana celu po dodaniu żądania do kolejki daje wynik `stale`. Kolejka mieści do 256 żądań. Serwer przetwarza do 16 z nich na tick.

Zachowaj zwrócony numer żądania. Wynik otrzyma tylko wtyczka, która je wysłała. Zalicz wydobycie tylko wtedy, gdy `reason` ma wartość `mined`. Każde zlecone zniszczenie bloku ma własny numer `op` i to samo `origin`. Gdy rozpoczynasz serię, ignoruj zdarzenia z `secondary = true`. Po przeładowaniu lub wyłączeniu wtyczki odrzuć identyfikatory oczekujących żądań. Jeśli wyczerpiesz budżet na wywołania zwrotne, wynik może do ciebie nie dotrzeć. Nigdy nie zakładaj, że brak wyniku oznacza, że blok wciąż jest na miejscu.

**Obserwacja wydobywania (API 1.9).** W manifeście poproś o uprawnienie `mining_observer`. Przy ustawieniu `require-trusted-plugins=true` operator musi je jawnie przyznać nawet zaufanej wtyczce. W przeciwnym razie serwer przyznaje je, o ile nie figuruje na liście `deny`. Pozwala ono wyłącznie na odczyt. Serwer przechowuje historię tylko wtedy, gdy przynajmniej jedna działająca wtyczka ma to uprawnienie. Gdy nie ma go już żadna, serwer usuwa historię. W funkcji zwrotnej w regionie gracza wywołaj `player_mining_views(player, after)`, podając za pierwszym razem zero jako drugi argument. W kolejnych wywołaniach dla tej samej sesji i świata używaj `next`. Każda strona danych NBT zawiera do 32 spośród ostatnich 128 wpisów. Zakończ odczyt, gdy otrzymasz pustą stronę. Po wykryciu luki, unieważnieniu danych, zmianie sesji lub świata odrzuć wcześniejsze wnioski.

Wpis opisuje czynność związaną z wydobywaniem albo informację o wyglądzie pobliskiego bloku umieszczoną w kolejce do wysłania. Taki blok musi znajdować się w odległości najwyżej 6 bloków na każdej osi od miejsca, w którym gracz ostatnio kopał, a wpis musi trafić do kolejki najpóźniej 3 ticki później. Jeśli wtyczka przetłumaczyła lub przechwyciła pakiet albo nałożyła na jego zawartość fikcyjne bloki, serwer nie odczytuje pakietu i tworzy wpis `invalidated`. Sam pakiet nie dowodzi, że dotarł do gracza, ani nie świadczy o tym, co gracz widział lub zamierzał zrobić. Nie uzupełniaj nieznanych danych domysłami. Fikcyjny blok może zasłaniać prawdziwą rudę. Tylko rozproszone atrapy mają lokalny identyfikator grupy. Pomijaj tryb pełny, niejednoznaczne grupy i korekty o nieznanej przyczynie. Funkcje `mining_visibility_settings()` i `mining_visibility_stats()` możesz wywołać globalnie lub w regionie. Serwer odświeża próbki co 20 ticków. Podczas nagrywania i odtwarzania statystyki są niedostępne. Gdy działa ochrona przed X-ray, w tych trybach również `player_mining_views` i oba wywołania dotyczące profilu zwracają `not_found`. To, co wyświetliło się graczowi, zależy od dokładnego czasu zdarzeń, którego nagranie nie zachowuje. Zmiana ustawień wymaga restartu.

Wpis zawiera pola `tick`, `type`, `pos`, `actor`, `op`, `prior`, `current`, `cause` i `cause_pos`, o ile serwer zna ich wartości. Pola `prior` i `current` opisują sposób wyświetlania bloku jako `real`, `concealed`, `fake` lub `unknown`. Pole `cause` przyjmuje jedną z wartości `direct`, `other_player`, `secondary`, `explosion`, `piston`, `ray`, `proximity`, `refresh`, `unknown`. Po wycofaniu atrapy w `prior` znajdziesz jej stan `state`, grupę żyły rudy `group`, informację `underlay = "ground_only"`, jeśli pod atrapą nie było nic cennego, oraz `tick`, w którym jej chunk trafił do kolejki. Stronę zdekodujesz za pomocą `kit.read_mining_views`. Pole `type` przyjmuje jedną z wartości `start`, `stop`, `abort`, `mined`, `update`, `invalidated`. Wpisy zawierają również `seq`, `gamemode`, `secondary`, `origin` i `restored`. Ostatnie pole ma wartość 1, gdy wcześniej ukryty blok znów jest widoczny w rzeczywistej postaci. Opis wyświetlania zawiera też `packet`, `tick` i `source` o wartości `single`, `section`, `chunk` lub `chunk_repair`, a także `chunk_packet`, jeśli serwer odnotował pakiet danego chunka. W przypadku atrapy pole `mode` ma wartość `veins` lub `full`, a `underlay` przyjmuje wartość `mixed_or_unknown`, jeśli nie jest to `ground_only`. Po unieważnieniu zarówno rodzaj wyświetlanego bloku, jak i pole `cause` wpisu mają wartość `invalidated`.

**Ścisła kontrola widoczności za pomocą promieni (API 1.9).** Osobne uprawnienie `visibility_control`, przyznawane na tych samych zasadach, pozwala wywoływać `player_visibility_profile(player)` i `player_set_visibility_profile(player, revision, profile, ticks)` w regionie gracza. Użyj właśnie odczytanego numeru rewizji. Gdy ustawiona jest flaga `strict_supported`, profil `strict_rays` wyłącza przewidywanie widoczności na okres od 1 do 1200 ticków. Po następnym kroku obserwacji odczytaj profil ponownie. Wtyczka, która go ustawiła, może go wyłączyć, podając `ordinary` i zero ticków. Profil przestaje też działać, gdy gracz zmieni świat lub przejdzie do trybu widza, gdy wtyczka zostanie wyłączona lub straci uprawnienie oraz przy przeładowaniu wtyczek. Wspólny sposób kodowania atrap pozostaje bez zmian. Jeśli zmiany się nakładają lub brakuje danych, przyczyna korekty `cause` pozostaje nieznana. Nigdy nie wskazuj sprawcy wyłącznie na podstawie czasu zdarzenia.

**Wydobywanie partiami w ustalonej kolejności (API 1.6).** Zadeklaruj `events` i `mine_as_player`. Zasubskrybuj `player_mined` w regionie. Zlecenia zbiorcze nie wywołują `player_break_result`. Po bezpośrednim wydobyciu bloku przez gracza użyj `queue_breaks(ctx, player, world, origin, targets, reserve)` z `calcite.kit` lub wywołaj bezpośrednio `break_blocks_as_player`. Zachowaj zwrócony identyfikator zlecenia.

Przekaż od 1 do 1024 różnych wpisów `BreakTarget` z pozycją `pos` i polem `expected` określającym dokładny stan bloku w chwili wykonania. Dla niezależnego celu ustaw `parent` na zero. W przeciwnym razie podaj indeks wcześniejszego bloku, który styka się z celem ścianą, krawędzią lub wierzchołkiem. Indeksy licz od jednego. Jeśli wydobycie tego sąsiada się nie powiedzie, zależny od niego cel otrzyma wynik `blocked`. Za pomocą `reserve` określ, ile wytrzymałości musi pozostać narzędziu. Zero pozwala na zwykłe zużycie. Jeśli serwer odmówi zniszczenia bloku, aby zachować ten zapas, zwróci `tool_reserve`.

W kolejce zleceń zbiorczych serwer może pomieścić łącznie 4096 celów. Z nieprawidłowej listy nie przyjmie żadnego. Przetwarzanie poprawnej listy może zająć kilka ticków i zakończyć się tylko częściowym powodzeniem. Dla każdego celu nadal obowiązuje pierwotny limit 200 ticków. Serwer sprawdza też załadowanie chunków, region, zasięg, narzędzie i ochronę.

Wszystkie wtyczki korzystają ze wspólnej kolejki zleceń zbiorczych. Na jednego gracza może w niej czekać jednocześnie do 2048 celów. Serwer po każdym bloku przechodzi do kolejnego gracza, zachowując kolejność zleceń każdego z nich. Wysłanie kilku zleceń nie daje dodatkowych tur. Gdy kolejka jest pełna, odczekaj chwilę i prześlij krótszą listę. Jeśli serwer odrzuci zlecenie, otrzymasz `budget_exceeded` bez identyfikatora zlecenia. Czekanie nie wydłuża pierwotnego terminu. Zlecenia gracza czekają również wtedy, gdy kopie on inny blok, a kończą się, gdy sam zniszczy blok. Pojedyncze żądania nie czekają.

W każdym ticku serwer przetwarza żądania zniszczenia maksymalnie 32 bloków łącznie dla wszystkich graczy, w tym do 16 pojedynczych żądań. Większe zadania podziel na kilka zleceń. Indeksy celów nadrzędnych obowiązują tylko w obrębie danego zlecenia. Zanim więc przejdziesz do dalszej części gałęzi w kolejnym zleceniu, poczekaj na potwierdzenie `mined`. Wysłanie kolejnych zleceń nie rozpoczyna od nowa odliczania 200 ticków. To wtyczka wybiera sąsiednie bloki do wydobycia.

Od następnego ticka wywołuj `poll_breaks(ctx, ticket, offset)` w regionie lub globalnie albo odczytuj bezpośrednio `break_batch_result`. Zacznij od wartości zero w `offset`. Każda strona zawiera w `results` do 64 ostatecznych wyników w kolejności zgłoszenia celów. Za sukces uznawaj tylko `mined`, ale zwiększaj przesunięcie o `results.len()`, wliczając też niepowodzenia. Gdy otrzymasz pustą stronę, zachowaj to samo przesunięcie i poczekaj do kolejnego ticka. Zakończ odczyt, gdy `complete()` zwróci true. Oznacza to, że strona kończy się na pozycji `count`, czyli łącznej liczbie zgłoszonych celów. Identyfikatory zleceń należą do instancji wtyczki i wygasają 200 ticków po zakończeniu zlecenia. Po przeładowaniu wtyczki lub wygaśnięciu identyfikatora możesz otrzymać `not_found`. Nigdy nie ponawiaj żądania zniszczenia bloku tylko dlatego, że brakuje wyniku.

Obsługa `"inventory_click"` obciąża budżet klienta. Gdy anulujesz zdarzenie, serwer ponownie wysyła stan menu i kursora, pomijając skutki kliknięcia. Ekwipunek dostępny w tym zdarzeniu to migawka tylko do odczytu, uporządkowana według slotów menu i ważna jedynie podczas działania funkcji obsługi. Przy kliknięciu poza oknem `slot` ma wartość -999. Pole `carried` zawiera stos na kursorze i jest nieobecne, gdy kursor niczego nie trzyma.

Serwer wywołuje `"recipe_book_place"`, zanim księga receptur przeniesie przedmioty gracza do otwartej siatki wytwarzania lub otwartego pieca. Zdarzenie `"inventory_click"` wtedy nie występuje. Po anulowaniu nic nie zostaje przeniesione. Zdarzenie występuje także wtedy, gdy gracz ma za mało przedmiotów, bo księga pokazuje wówczas tylko, czego brakuje. Pole `all` ma wartość `true` przy kliknięciu z Shiftem, które żąda tylu przedmiotów, ile się zmieści. Pole `inventory` zawiera sloty otwartego menu, tak jak w `"inventory_click"`. Wtyczka, która ma utrzymać przedmioty gracza na miejscu, potrzebuje obu zdarzeń. Serwer wywołuje je także, zanim `crafting_transfer` wtyczki cokolwiek przeniesie, i podaje wtedy recepturę, którą utworzyłyby przedmioty.

Serwer wywołuje `"player_attack_entity"` przed bezpośrednim uderzeniem przez gracza dowolnego bytu w zasięgu, w tym innego gracza, ramki na przedmiot, stojaka na zbroję lub pojazdu. Trafienia pociskami nie wywołują tego zdarzenia.

`"player_block_contact"` Gracz dotyka jednego z wbudowanych bloków wymienionych w przewodniku po zdarzeniach, na przykład ognia lub pajęczyny. Późniejsze wersje mogą dodać kolejne. Anulowanie pomija tylko reakcję tego bloku na ten kontakt. Ten sam blok może zapytać ponownie w następnym ticku. Dotyczy ognia, zapalonych ognisk, kaktusów, kotłów z zawartością, pajęczyn, sypkiego śniegu, bloków miodu, kolumn bąbelków, krzewów słodkich jagód i róż Withera. Lista obejmuje tylko wbudowane bloki, a nie bloki wtyczek, i późniejsze wersje mogą ją rozszerzyć. Jeśli budżet pominie twoją funkcję obsługi, blok i tak zadziała. To, co funkcja obsługi zrobi z graczem, na przykład teleportacja, nastąpi po zadziałaniu wszystkich bloków tego kroku. Serwer pyta w kolejności ruchu, zanim połączy efekty. Wciąż liczą się kontakt z płynem, reguły upadku z tagów oraz wejście w blok na potrzeby postępów. Klient może lokalnie przewidzieć ruch.
`"player_spin_contact"` Tuż przed uderzeniem gracza, moba lub stojaka na zbroję przez obracającego się gracza. Anulowanie pomija ten cel. W tym samym ticku można trafić następny. Dozwolone trafienie jak zwykle kończy obrót i odwraca ruch gracza. Klient może nadal przewidzieć odbicie. Dopóki pominięty cel pozostaje w zasięgu, zdarzenie jest dla niego wywoływane ponownie w każdym ticku. Jeśli budżet pominie twoją funkcję obsługi, cel zostanie pominięty. Obroty rozpoczęte przez `player_spin_attack` też je wywołują. Trafienie samego obrotu nie wywołuje `"player_attack_entity"`, więc wtyczka chroniąca byty potrzebuje obu zdarzeń.

Serwer wywołuje `"player_boxes_changed"`, gdy gracz w dowolny sposób znajdzie się w obszarze oznaczonym przez tę wtyczkę w `set_guards` lub go opuści. Zdarzenie występuje po ruchu, najwyżej raz na tick. Znaczniki odczytasz za pomocą `BoxesChanged.of(e)` z `calcite.world_tools`. Obszary o tym samym znaczniku tworzą jedno miejsce. Zdarzenia nie można anulować. Aby zablokować wejście lub wyjście, zabroń w danym obszarze odpowiednio `ACT_ENTER` lub `ACT_LEAVE`.

Serwer wywołuje `"player_experience_gain"`, gdy gracz podnosi kulę doświadczenia (`reason` ma wartość `orb`) lub otrzymuje doświadczenie za wydobycie z `instant_xp` (`mining`). Zdarzenie następuje po odliczeniu punktów wykorzystanych przez zaklęcie Naprawa. Ustaw `amount` na liczbę całkowitą nie mniejszą niż 0. Możesz na przykład podwoić tę wartość w ramach premii. Jeśli anulujesz zdarzenie, gracz nic nie otrzyma, ale kula i tak zostanie zużyta. Serwer zastosuje zmiany zlecone przez funkcję obsługi po zakończeniu bieżącego kroku. Doświadczenie przyznane przez polecenia, postępy i wtyczki nie wywołuje tego zdarzenia, więc możesz przyznać je w funkcji obsługi bez ryzyka ponownego wywołania tej funkcji.

Gdy z dowolnego powodu zmieni się poziom gracza, serwer wywoła `"player_level_change"` w najbliższym punkcie synchronizacji wtyczek. Kilka zmian w tym czasie trafi do wtyczki jako jedna zmiana z `old_level` na `new_level`, więc niektóre poziomy mogą zostać pominięte. Jeśli gracz zginie i straci poziomy, zdarzenie wystąpi przy odrodzeniu. Dołączenie do gry go nie wywołuje.

`"anvil_prepare"` zachodzi, gdy zmienia się zawartość kowadła lub wpisana nazwa, a pierwsze pole zawiera przedmiot. Klient wysyła nazwę po każdym naciśnięciu klawisza. Procedura może zmienić `result` lub podać wynik dla składników, które zwykle go nie dają. Może także ustawić cenę w poziomach (`cost`), liczbę przedmiotów zużywanych z drugiego stosu (`materials`) i próg zbyt wysokiej ceny (`limit`). Pierwszy stos jest zużywany w całości. Przy braku zwykłego wyniku `materials` początkowo obejmuje cały drugi stos. Koszt `cost` równy 0 pozwala na darmowy odbiór. Anulowanie usuwa wynik.

Gdy gra ogranicza poziom zaklęcia, `uncapped` i `uncapped_cost` zawierają przedmiot bez tego ograniczenia i jego cenę. `uncapped_cost` może przekroczyć 32767. Metoda `lift_caps` typu `AnvilWork` z `calcite.enchanting` wybiera ten przedmiot i ogranicza `cost` do 32767. W tym przykładzie cena jest podwojona, a maksymalny koszt możliwy do opłacenia wynosi 60 poziomów.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{AnvilWork}
import calcite.kit.{Event}

@plugin(id: "forge", name: "Forge", version: "0.1.0", api: "1.61")
pub struct Forge {
    anvil: Anvil
}

@on("anvil_prepare")
pub fn anvil(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try AnvilWork.read(e)
    try work.set_limit(ctx, 61)
    if try work.lift_caps(ctx) {
        let cost = (work.cost() * 2).min(32767)
        try work.set_cost(ctx, cost)
    }
}
```

Poza trybem kreatywnym klient wyświetla „Zbyt drogie!” od 40 poziomów. Odbiór pozostaje możliwy, gdy zezwala na niego serwer. W podpowiedzi podglądu pojawia się wtedy szary wiersz z ceną. Po odbiorze wiersz znika.

`"grindstone_prepare"` zachodzi, gdy zmienia się zawartość kamienia szlifierskiego i co najmniej jedno pole jest zajęte. `GrindstoneWork` z `calcite.enchanting` pozwala ustawić wynik i zakres doświadczenia. Przy odbiorze serwer losuje wartość między `xp_min` i `xp_max` i zużywa oba stosy. Równe wartości dają stałą liczbę punktów, a dwa zera wyłączają nagrodę. Oba pola wejściowe nadal przyjmują tylko przedmioty dozwolone przez grę, czyli takie, które mogą się zużywać lub mają zaklęcia.

Klient przewiduje zwykły wynik. Kliknięcie wysłane przed otrzymaniem zmienionego wyniku nic nie pobiera. Gdy po kliknięciu z Shiftem mieści się tylko część stosu, gracz upuszcza resztę wyłącznie wtedy, gdy wtyczka zmieniła wynikowy przedmiot lub jego liczbę. Sama zmiana ceny zachowuje zwykłe działanie gry. Błąd procedury wycofuje jej zmiany. Jeśli zabraknie czasu na jej rozpoczęcie, menu czeka z udostępnieniem wyniku do późniejszego taktu. Przeładowanie lub wyłączenie wtyczek odświeża otwarte menu. Menu wirtualne pomijają te zdarzenia.

`"smithing_prepare"` zachodzi obecnie tylko wtedy, gdy pasująca receptura kowalska daje przedmiot. Pola `recipe` i `result` są opcjonalne. Za pomocą `SmithingWork` z `calcite.enchanting` można zastąpić wynik lub usunąć go, wywołując `clear_result(ctx)`. Wartości `template_cost` i `addition_cost` można ustawić od zera do liczby przedmiotów w danym polu. Każdy odbiór zużywa jeden przedmiot bazowy i ustalone ilości składników. Przy aktywnej procedurze kliknięcie z Shiftem pobiera jeden wynik. Następny wymaga nowej decyzji. Klient nie wyświetla osobnej etykiety zmienionych kosztów.

W zdarzeniach przygotowania wyniku na kowadle, kamieniu szlifierskim i stole kowalskim ten sam duży stos może wystąpić wielokrotnie. Te trzy zdarzenia mają dodatkowe miejsce na kopie. Jeśli zdarzenie nadal jest zbyt duże, serwer pomija procedury, zapisuje ostrzeżenie w dzienniku i stosuje zwykły wynik i koszty gry. Serwer zapisuje ostrzeżenie raz dla każdego typu zdarzenia.

`"enchanting_prepare"` zachodzi po zmianie przedmiotu lub lazurytu w stole do zaklinania, gdy pole przedmiotu jest zajęte. Każdy z trzech wpisów `offers` zawiera wymagany poziom (`required_level`), wszystkie przyznawane zaklęcia (`enchantments`) oraz wskazówkę (`clue` i `clue_level`). Ostatnia procedura decyduje o treści i działaniu przycisków. Można utworzyć oferty także dla przedmiotów z `enchantable` równym false. Anulowanie usuwa wszystkie oferty. Klient przesyła numer przycisku. Jeżeli oferty zmienią się, zanim kliknięcie dotrze do serwera, serwer zastosuje nową ofertę pod tym przyciskiem.

Po zmianie samych zaklęć serwer dobiera wskazówkę z nowej oferty. Procedura może też jawnie ustawić inną wskazówkę lub ukryć podpowiedź, ustawiając pusty ciąg `clue`. Klient wymaga odpowiednio 1, 2 lub 3 poziomów i tylu samo sztuk lazurytu.

`"enchanting_apply"` zachodzi po wybraniu oferty, na którą gracza stać. `required_level` oznacza poziom potrzebny do jej wybrania, a `clue` i `clue_level` opisują wyświetlane zaklęcie, jeśli jest widoczne. Procedura może zmienić przedmiot, `enchantments`, faktycznie pobieraną liczbę poziomów (`levels`) i ilość zużywanego lazurytu (`lapis`). Przed pobraniem opłaty serwer ponownie sprawdza gracza, otwarte menu i warunki płatności. Anulowanie lub nieudana kontrola wstrzymuje zaklinanie. `TableOffers` i `TableEnchant` z `calcite.enchanting` odczytują te zdarzenia. Ta wtyczka dodaje Naprawę do ostatniej oferty przy co najmniej 30 biblioteczkach w zasięgu stołu i pobiera 5 poziomów.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchanting.{TableEnchant, TableOffers}
import calcite.kit.{Event}

@plugin(id: "arcane", name: "Arcane", version: "0.1.0", api: "1.61")
pub struct Arcane {
    offers: Offers
    enchant: Enchant
}

@on("enchanting_prepare")
pub fn offers(ctx: RegionCtx, e: Event) ! AbiError {
    var table = try TableOffers.read(e)
    if not table.enchantable or table.shelves < 30 { return }
    var best = try table.offer(2)
    best.enchant("minecraft:mending", 1)
    try table.set_offer(ctx, 2, best)
}

@on("enchanting_apply")
pub fn enchant(ctx: RegionCtx, e: Event) ! AbiError {
    var work = try TableEnchant.read(e)
    if work.button != 2 { return }
    for (id, _) in work.enchantments() {
        if id == "minecraft:mending" { try work.set_levels(ctx, 5) }
    }
}
```

Ziarno gracza zmienia się po każdym zaklęciu. `player_enchantment_seed` je odczytuje, a `player_set_enchantment_seed` ustawia i odświeża otwarte oferty w następnym takcie. Ziarno ustawione w `"enchanting_apply"` zostaje zachowane. Błąd procedury wycofuje jej zmiany. Jeśli procedura musi zaczekać, oferty pozostają puste lub naciśnięcie przycisku nic nie daje. Przeładowanie lub wyłączenie wtyczek odświeża otwarte stoły.

Serwer wywołuje `"player_advancement_criterion"` przed zapisaniem nowego kryterium, z wyjątkiem wywołań wtyczki w trybie live. Anulowanie zdarzenia pomija tylko to kryterium. Gracz zachowuje dotychczasowe postępy i może spełnić kryterium później. Przy przyznawaniu całego postępu `/advancement` sprawdza wszystkie brakujące kryteria i liczy postęp raz, jeśli przyzna choć jedno z nich.

Serwer wywołuje `"player_advancement_awarded"`, gdy spełnienie kryterium kończy postęp, jeszcze przed nagrodami i ogłoszeniami, które mogą się opóźnić. Pole `advancement` zawiera identyfikator w rejestrze, a `criterion` nazwę ostatniego kryterium. Po odebraniu postępu i ponownym ukończeniu go zdarzenie występuje jeszcze raz. Nie wywołuje go powtórne przyznanie ani ukończenie postępu podczas wywołań live wtyczki, w tym przez `live_player_grant`.

Obowiązują zwykłe budżety klienta. Po wyczerpaniu budżetu powiadomienie może nie dotrzeć do funkcji obsługi. Podczas tego zdarzenia `inventory_set` na ekwipunku gracza, którego ono dotyczy, zwraca `STATUS_CONFLICT`. Zmiany w ekwipunku zaplanuj na czas po zakończeniu akcji.

Od API 1.4 możesz aktualizować przyciski bez ponownego otwierania okna. Zasubskrybuj `"virtual_menu"` z uprawnieniami `events` i `virtual`. W tej samej funkcji zwrotnej, w której wywołujesz `inventory_open_virtual`, wywołaj raz `inventory_track_virtual(inventory, key)`. Zapisz zwróconą wartość `view` wraz z UUID gracza. Różni gracze mogą używać tego samego klucza `key`.

Poczekaj na `opened`. Przy `click` migawka nadal jest tylko do odczytu. W regionalnej funkcji zwrotnej dla tego samego gracza użyj `inventory_edit_virtual(player, view)` i `inventory_set` z uprawnieniem `world_write`. Możesz zmienić tylko górną część menu, obejmującą `size` slotów. Serwer stosuje zmiany łącznie, zachowując otwarte okno i stos na kursorze. Błąd zapisu lub funkcji zwrotnej powoduje odrzucenie zmian. Jeśli anulujesz `inventory_click`, właściciel menu nie otrzyma powiadomienia o kliknięciu. W menu, w którym `inventory_set_virtual_interactive` pozwala graczom przenosić przedmioty, zdarzenie `click` dociera po ich przeniesieniu, a `closed` zawiera też pole `inventory` ze stanem slotów menu. Dla danego widoku może oczekiwać tylko jedna operacja zmiany lub zamknięcia. Kolejne funkcje obsługi otrzymują `STATUS_CONFLICT`, dopóki serwer jej nie wykona. Jeśli funkcja zakończy się błędem lub jej zmiany zostaną odrzucone, następna może spróbować ponownie.

Aby zamknąć menu, użyj `inventory_close_virtual(player, view)`. Usuń widok z pamięci po `closed`, `rejected` lub przeładowaniu wtyczki. Po rozłączeniu gracza dostępne może być tylko pole `uuid`. Nigdy nie przechowuj uchwytów ekwipunku między wywołaniami zwrotnymi. Odrzuć zapisane identyfikatory widoków, gdy gracz się rozłączy lub otrzymasz `"hot_restart_adopt"`. Identyfikatory widoków obowiązują tylko do ponownego uruchomienia serwera.

Zdarzenia `"block_break"` nie możesz już anulować, jeśli przyznanie nagrody za zdobyty w ten sposób postęp spowodowało coś, czego serwer nie potrafi cofnąć, na przykład wykonanie polecenia wtyczki lub zmianę dotyczącą innego gracza. Blok już zniknął, a nagroda została przyznana, więc `Event.cancel` zwraca `denied`. Anulowanie jest też niemożliwe, gdy zniszczenie bloku powoduje aktualizację innego bloku, którego obsługę wtyczka przejęła za pomocą `"block_rules"`. Serwer nie może wcześniej zapytać tej wtyczki o wynik aktualizacji. Nadal możesz zmienić `drops` i `xp`, chyba że część danego rodzaju łupu pojawiła się już w świecie, na przykład zawartość skrzyni lub doświadczenie z pieca. Możesz to sprawdzić z wyprzedzeniem za pomocą `ctx.event_flags()`.

Zdarzenie `"block_place"` następuje po sprawdzeniu interakcji i możliwości postawienia bloku, zanim serwer zapisze blok lub zużyje przedmiot. Pole `pos` wskazuje miejsce docelowe, a `against` blok, który gracz kliknął lub w który wycelował na wodzie. Anulowanie zapobiega zmianom w świecie i w stosie trzymanym przez gracza, które wynikałyby z postawienia bloku. Jeśli podasz prawidłową wartość `state`, serwer użyje jej zamiast stanu wynikającego z przedmiotu. Przy nieprawidłowym stanie lub próbie zmiany konstrukcji wieloblokowej, takiej jak łóżko czy drzwi, zachowa pierwotny stan.

Zdarzenie `"item_drop"` występuje, zanim gracz wyrzuci stos z ręki, sakwy, kursora lub slotu menu, również w trybie kreatywnym. W przypadku kliknięcia następuje po zaakceptowaniu go w `"inventory_click"`. Anulowanie pozostawia źródło bez zmian i powoduje ponowne wysłanie menu. W trybie kreatywnym wyrzucenie tworzy przedmiot, więc anulowanie nie dodaje niczego do ekwipunku. Zmieniając `item`, decydujesz, co trafi na ziemię. Ze źródła nadal ubywa pierwotna liczba przedmiotów. Przedmioty wypadające po śmierci i zwracane przy zamknięciu menu serwer obsługuje osobno. Jeśli funkcja obsługi ponownie zapisze slot źródłowy, choćby z identycznym przedmiotem, serwer uzna żądanie wyrzucenia za nieaktualne i je odrzuci. Przy kliknięciu w menu zasada ta dotyczy każdego slotu gracza, który zostałby zapisany w wyniku kliknięcia.

W przypadku zwykłego pojemnika serwer wywołuje `"container_open"` po wygenerowaniu ewentualnej zawartości z tabeli łupów, zanim otworzy menu. Pole `pos` jest nieobecne w przypadku pojemników, które nie są blokami, takich jak wagonik ze skrzynią. Uchwyt `inventory` jest ważny tylko podczas działania danej funkcji obsługi. Do odczytu użyj `inventory_size` i `inventory_get`. W przypadku pojemników będących blokami, skrzyń Endu i pojazdów z pojemnikami funkcje, które nie ograniczają się do obserwacji, mogą też użyć `inventory_set`, o ile gracz nie jest widzem. Kolejne funkcje widzą przygotowane zmiany, ale serwer zastosuje je tylko wtedy, gdy uda się otworzyć menu. Anulowanie zapobiega otwarciu menu i powoduje ponowną synchronizację ekwipunku gracza. Wygenerowany łup pozostaje w pojemniku.

**Rezerwacja łupów (API 1.62).** Na najwyższym poziomie pliku `plugin.toml` poproś o uprawnienie `reserved_loot` i podaj od 1 do 32 reguł. Każda łączy identyfikator encji bloku z katalogiem tabel łupów o ścieżce zakończonej znakiem `/`.

```toml
api_version = "1.62"
capabilities = ["events", "virtual", "world_write", "persistence", "reserved_loot"]
reserved_loot = ["minecraft:chest=minecraft:chests/", "minecraft:barrel=minecraft:chests/"]
```

Rezerwacja dotyczy pasujących do reguły skrzyń i beczek bez zapisanych przedmiotów. Leje i wagoniki z lejem nie mogą do nich wkładać ani z nich wyjmować przedmiotów. Jeśli wczytano obie połowy dużej skrzyni i tylko jedna pasuje do reguły, skrzynia pozostaje wspólna. Przy wczytywaniu wtyczek Calcite ostrzega, jeśli dwie wtyczki rezerwują pokrywające się katalogi tabel łupów dla tego samego typu bloku lub jeśli właściciel rezerwacji nie ma funkcji obsługi zdarzenia `"container_open"`, która może zezwolić na otwarcie. Funkcja z priorytetem `Observe` może tylko obserwować zdarzenie. W obu przypadkach takie pojemniki pozostają zamknięte.

**Zabezpiecz blok.** Po zniszczeniu zarezerwowanej skrzyni lub beczki przez gracza lub wybuch nie wypadają z niej żadne łupy, a wszyscy gracze tracą dostęp do tabeli łupów tego bloku. Anuluj `"block_break"`, gdy jest to możliwe. Aby zablokować zniszczenie bloku przed jego usunięciem, użyj `"player_break_check"` z uprawnieniem `protect_mining`. W zdarzeniu `"explosion"` usuń blok z listy `blocks`, nie zmieniając `power`.

Od wersji 1.62 API zdarzenie `"container_open"` dla zarezerwowanego bloku zawiera pozycję `pos` i identyfikator właściciela w polu `reserved_by`. Wszystkie funkcje obsługi widzą pusty ekwipunek tylko do odczytu. Tylko właściciel może ustawić `loot_action`. Wybierz `LOOT_ACTION_RESUME` (1), aby przywrócić zapisany widok, lub `LOOT_ACTION_ROLL` (2), aby wylosować łupy dla tego gracza. Ustaw `LOOT_ACTION_NONE` (0), aby wycofać żądanie.

Tylko właściciel otrzymuje drugie wywołanie. Pola `loot_action` i `loot_result` mają typ wyliczeniowy `LootAction`. W drugim wywołaniu `loot_result` wskazuje zatwierdzoną akcję. Ekwipunek tylko do odczytu jest pusty przy przywracaniu widoku lub zawiera nowo wylosowane łupy. Blok zachowuje tabelę. Otwórz śledzone wirtualne menu w zadaniu gracza. Wtyczka nie otrzymuje zdarzenia `"container_open"` dla własnego zarezerwowanego menu. Aby potwierdzić otwarcie menu, poczekaj na zdarzenie `"virtual_menu"` z wartością `opened` w polu `phase`. Inne wtyczki mogą nadal zablokować otwarcie tego menu w zdarzeniu `"container_open"`. To wywołanie nie zawiera `pos` i nie wymaga ustawienia `loot_action`.

Domyślnie kontrola obejmuje wszystkie śledzone wirtualne menu właściciela, z których można tylko wyjmować przedmioty (`take` różne od zera, `put` równe zero). Aby ograniczyć ją do wybranych kluczy przekazanych do `inventory_track_virtual`, ustaw `reserved_loot_view = 7` lub `reserved_loot_view = [7, 9]` na najwyższym poziomie pliku `plugin.toml`. Możesz podać od 1 do 32 kluczy w postaci nieujemnych liczb całkowitych.

Aby objąć ochroną zarówno wkładanie, jak i wyjmowanie przedmiotów w tym samym menu, ustaw `reserved_loot_deposits = true` na najwyższym poziomie pliku `plugin.toml` i podaj klucze w `reserved_loot_view`. Te same kontrole obejmą także śledzone menu z jednym z podanych kluczy, w których obie maski `put` i `take` są różne od zera. Wartość domyślna to `false`. Klucz wymaga `api_version = "1.70"`. Starszy serwer nadal wczyta wtyczkę, ale pominie klucz i pozwoli wkładać przedmioty bez pytania. Aby temu zapobiec, przerwij wczytywanie wtyczki błędem, jeśli `ctx.abi_version()` jest mniejsze niż `0x10046`, czyli 1.70.

W prywatnym wywołaniu z `loot_prepare` dla menu dwukierunkowego `inventory` pokazuje w trybie tylko do odczytu, jak wyglądałyby górne pola po kliknięciu. Odrzuć kliknięcie, jeśli nie możesz ich zapisać. Podgląd nie potwierdza przeniesienia.

Od wersji 1.62 API w zdarzeniu `"inventory_click"` dla tych menu sprawdzaj pola `reserved_by` i `reserved_view`. Tylko właściciel może ustawić `loot_approve = true` i musi to zrobić w obu wywołaniach. Po pomyślnym zakończeniu pozostałych kontroli tylko właściciel otrzymuje drugie wywołanie z `loot_prepare = true`. Przed zatwierdzeniem oznacz przeniesienie przedmiotów jako oczekujące. W obu wywołaniach możesz wycofać zgodę, ustawiając `loot_approve = false` przed powrotem z funkcji. Zanim zezwolisz na kolejne przeniesienie, zapisz faktyczną zawartość pól z odpowiedniego powiadomienia `"virtual_menu"`. Jeśli to powiadomienie nie nadejdzie, na przykład dlatego, że gracz został teleportowany, pierwsze wywołanie `"inventory_click"` dla następnego kliknięcia ma w `inventory` bieżącą zawartość pól. Faza `closed` zawiera ich stan końcowy.

Zarówno przy otwieraniu zarezerwowanego pojemnika, jak i przy kliknięciu sprzeciw, brak zgody lub błąd dowolnej funkcji obsługi z prawem weta blokuje akcję.

Gdy serwer jest obciążony, Calcite może odłożyć otwieranie zarezerwowanych pojemników, kliknięcia w ich menu i jednorazowe zadania gracza zaplanowane przez wtyczkę zarządzającą rezerwacją. Kolejka zachowuje kolejność działań dla każdego połączenia. Calcite odrzuca kliknięcia z klawiszem Shift oparte na nieaktualnym stanie menu, jeśli miałyby przenieść przedmioty z ekwipunku gracza do menu lub wyjąć je z pola menu, którego zawartość się zmieniła.

Ustaw `inventory_events_actor_only = true` w pliku `plugin.toml` tylko wtedy, gdy do obsługi `container_open`, `inventory_click` i `virtual_menu` wystarczy lista graczy zawierająca wyłącznie gracza wykonującego czynność. Przy rozsyłaniu zdarzenia opcję muszą włączyć tylko te aktywne wtyczki, które go nasłuchują.

Serwer wywołuje `"container_close"` raz przy zamknięciu lub zastąpieniu otwartego menu, również wirtualnego. Przy rozłączeniu robi to przed `"player_quit"`. Migawka `inventory` jest tylko do odczytu i zawiera wyłącznie sloty pojemnika w chwili zamknięcia menu. Traci ważność, gdy funkcja obsługi kończy działanie. W tej funkcji nie możesz anulować zamknięcia ani otworzyć wirtualnego menu. Odmowa otwarcia menu i zamknięcie własnego ekwipunku gracza nie wywołują tego zdarzenia.

### Byty {#entities}

| Zdarzenie | Można anulować | Pola |
| --- | --- | --- |
| `"player_natural_spawning"` | Tak | `player`, `world`, `radius`* |
| `"entity_construct"` | Tak | `entity`, `world`, `blocks`, `states` |
| `"entity_spawn"` | Tak | `entity`, `reason`, `parent`?, `orb_source`? |
| `"phantom_spawn"` | Tak | `player`, `world`, `pos`, `index`, `count`, `abort_group`* |
| `"entity_tame"` | Tak | `entity`, `player` |
| `"entity_breed"` | Tak | `entity`, `partner`, `player`?, `kind`, `egg` |
| `"entity_shear"` | Tak | `entity`, `player`?, `pos`?, `tool`, `equipment`? |
| `"entity_convert"` | Tak | `entity`, `kind`, `cause`, `player`? |
| `"entity_leash"` | Tak | `entity`, `holder`?, `player`, `pos`? |
| `"entity_unleash"` | Tak | `entity`, `holder`?, `cause`, `player`?, `pos`? |
| `"entity_equip"` | Tak | `entity`, `slot`, `old`?, `item`, `source`, `player`?, `pos`? |
| `"entity_remove"` | Nie | `entity`, `reason` |
| `"entity_damage"` | Tak | `entity`, `source`, `attacker`?, `amount`*, `knockback`*, `context_owner`?, `context`? |
| `"entity_death"` | Nie | `entity`, `killer`?, `weapon`?, `drops`*, `xp`*, `source`?, `attacker`?, `direct`? |
| `"entity_heal"` | Tak | `entity`, `amount`*, `reason`, `source`? |
| `"entity_land"` | Tak | `entity`, `world`, `pos`, `state`, `distance`* |
| `"mob_block_contact"` | Tak | `entity`, `world`, `pos`, `state` |
| `"entity_effect_tick"` | Tak | `entity`, `effect`, `duration`, `amplifier`, `flags`, `player`? |
| `"effect_apply"` | Tak | `entity`, `effect`, `duration`*, `amplifier`*, `cause`, `instant`, `player`?, `potion`?, `source_uuid`?, `flags`*, `current_duration`?, `current_amplifier`?, `current_flags`?, `cloud_uuid`? |
| `"player_effect_removed"` | Nie | `player`, `effect`, `active_again` |
| `"player_action"` | Nie | `player`, `world`, `tick`, `x`, `y`, `z`, `action`, `target`?, `item`?, `weapon`?, `slot`?, `amount`?, `block`?, `mend_slot`?, `xp_spent`?, `xp_left`?, `xp_source`? |
| `"block_placed"` | Nie | `player`, `world`, `tick`, `pos`, `against`, `state`, `hand`, `item` |
| `"piston_committed"` | Nie | `world`, `pos`, `extending`, `blocks`, `destinations`, `states`, `destroyed` |
| `"player_equipment_changed"` | Nie | `player`, `revision`, `initial`, `before`, `after`, `unavailable`? |
| `"falling_block_land"` | Nie | `entity`, `world`, `pos`, `state`, `dropped` |
| `"projectile_fired"` | Nie | `player`, `hand`, `item`, `ammo`?, `projectile`, `shot`, `index` |
| `"projectile_enter_liquid"` | Nie | `projectile`, `world`, `pos`, `fluid`, `shooter`? |
| `"fishing_hook_state"` | Nie | `hook`, `world`, `before`, `after`, `player`? |
| `"fishing_hook_progress"` | Nie | `hook`, `world`, `phase`, `ticks`, `player`? |
| `"thrown_egg_hatch"` | Tak | `projectile`, `world`, `item`, `shooter`?, `rolled`, `count`*, `kind`* |
| `"projectile_launch"` | Tak | `player`, `projectile`, `shooter`, `item`?, `pos`, `velocity`*, `fishing_max_distance`*? |
| `"projectile_hit"` | Tak | `projectile`, `entity`?, `pos`? |
| `"dragon_cloud"` | Tak | `world`, `entity`, `source`, `cause`, `radius`, `wait_ticks`, `duration`, `targets`?, `more`? |
| `"projectile_prepare"` | Tak | `player`, `hand`, `item`, `ammo`?, `phase`, `power`? |
| `"explosion"` | Tak | `world`, `center`, `power`*, `blocks`*, `entities`, `cause`?, `source`?, `actor`? |
| `"entity_target"` | Tak | `entity`, `target`*? |
| `"portal_use"` | Tak | `entity`, `from`, `to`, `entry`, `gateway_exact`?, `gateway_link`?, `gateway_destination`*? |
| `"portal_exit"` | Nie | `entity`, `from`, `to`, `portal`, `destination`, `before`, `proposed`, `velocity`*? |

Przy następnej barierze wtyczek `"entity_target"` porównuje cel sprzed pierwszej zmiany w turze moba z jego obecnym celem. Jeśli są takie same, serwer nie wywołuje zdarzenia. Anulowanie przywraca poprzedni cel, jeśli jest nadal dostępny, a w przeciwnym razie usuwa cel. Nie cofa ataku, który mob już wykonał.

Serwer wywołuje `"entity_damage"` tuż przed zadaniem obrażeń graczowi lub mobowi. Cel nie jest odporny na trafienie, a tarcza, pancerz i okres nietykalności po otrzymaniu obrażeń jeszcze nie wpłynęły na jego skutki. Jeśli anulujesz zdarzenie, trafienie nie zada obrażeń, nie odepchnie celu, nie wyda dźwięku ani nie rozpocznie okresu nietykalności. Pole `amount` określa obrażenia przed uwzględnieniem tarczy i pancerza. Pole `knockback` to odrzut towarzyszący obrażeniom, równy 0,4 lub 0, bez dodatkowego odrzutu od sprintu, zaklęcia czy wybuchu. Oba pola możesz ustawić na dowolną skończoną liczbę nie mniejszą niż 0. Trafienie zignorowane z powodu nietykalności nie wywołuje zdarzenia, więc gdy gracz stoi w lawie, zdarzenie nie występuje w każdym ticku. Przy silniejszym trafieniu w okresie nietykalności `amount` zawiera tylko nadwyżkę obrażeń względem poprzedniego trafienia. Kolejne trafienia serwer porównuje z pierwotną siłą ciosu, niezależnie od zmian wprowadzonych przez funkcję obsługi. Zdarzenie wywołują też obrażenia zadane przez wtyczkę za pomocą `entity_damage` oraz przez [instancję w trybie live](live-instance.md). W tym drugim przypadku nie otrzymuje go sama wtyczka, do której należy instancja. Zdarzenie wywołują również `/kill` i obrażenia od próżni, więc funkcja anulująca każde trafienie zapobiegnie także tym obrażeniom. Pole `attacker` wskazuje byt, który spowodował trafienie, na przykład łucznika w przypadku strzały. Funkcje obsługi mogą odczytać dane tego bytu. Jeśli nikt nie wystrzelił strzały, pole `attacker` wskazuje na nią samą. Pola brakuje, gdy trafienie nie ma sprawcy lub sprawca już nie istnieje. Gdy wtyczka przejmuje obsługę `invulnerability`, trafienie gracza wywołuje zdarzenie również w okresie nietykalności, ponieważ wtyczka podejmuje decyzję później. Stojaki na zbroję, łódki, wagoniki, wiszące byty, kryształy Endu, przedmioty i niestandardowe byty nie wywołują tego zdarzenia. Niestandardowy byt ma własną [funkcję zwrotną `hurt`](registries.md). Aby zmienić działanie pancerza, tarcz lub okresu nietykalności, przejmij rolę [dostawcy `"combat"`](providers.md#combat).

Trafienie z `entity_damage_with` zawiera też `context_owner`, identyfikator wtyczki ustawiony przez serwer, oraz `context`, jej złożony znacznik NBT. Wszystkie nasłuchujące wtyczki mogą odczytać oba pola. Nie można ich zmienić i nie przechodzą na inne trafienia.

Serwer wywołuje `"entity_death"`, gdy ginie mob. Pole `killer` wskazuje gracza, który zadał mu obrażenia w ciągu ostatnich 100 ticków, a `weapon` przedmiot, który gracz trzymał w chwili śmierci moba. Pola `source`, `attacker` i `direct` mają takie samo znaczenie jak w `"player_death"`. Zmieniając `drops` i `xp`, decydujesz, co wypadnie po śmierci. Serwer może wysłać własny komunikat o śmierci, na przykład do właściciela oswojonego zwierzęcia, przed tym zdarzeniem lub po nim, więc nie zakładaj określonej kolejności. Gdy umiera gracz, serwer wywołuje zamiast tego `"player_death"`.

Serwer wywołuje `"explosion"`, zanim wybuch zniszczy bloki i zada obrażenia bytom. Usuń z `blocks` bloki, które chcesz ocalić. Serwer zignoruje bloki dopisane do listy. Gdy zmienisz `power`, serwer ponownie ustali, które bloki obejmie wybuch, i pominie `blocks`. Anulowanie zdarzenia zapobiega całemu wybuchowi, łącznie z dźwiękiem. Jeśli wybuch niszczy tyle bloków, że zdarzenie nie mieści się w 1 MiB lub w limicie 2 MiB dekodera NBT, nie dochodzi do niego, dopóki nasłuchuje jakaś wtyczka. Pole `cause` korzysta z tej samej numeracji co [`world_guards_set`](api/world.md#world_guards_set), dzięki czemu możesz chronić obszar przed wybuchami bez dodatkowego wywołania.

Zdarzenie `"falling_block_land"` występuje, gdy spadający blok osiada lub zmienia się w przedmiot. W tym drugim przypadku `dropped` ma wartość true. Pole `state` określa stan bloku, który spadł. W funkcji obsługi nadal możesz odczytać dane bytu spadającego bloku. Zdarzenie nie wystąpi, jeśli serwer odłoży lądowanie do późniejszego ticka lub blok spadał zbyt długo.

W najbliższym punkcie synchronizacji graczy `player_action` zgłasza do 64 zatwierdzonych czynności na gracza, w kolejności, w jakiej dany gracz je wykonał. Serwer nie gwarantuje kolejności między graczami. Aby zapobiec czynności, anuluj pierwotną interakcję. Identyfikator celu jest tymczasowy i obowiązuje tylko w danym świecie. Przy przeładowaniu, śmierci, podróży, rozłączeniu lub wyczerpaniu budżetu część powiadomień może zaginąć. Zadbaj o to, by wielokrotne przetworzenie tej samej czynności nie skutkowało wielokrotnym przyznaniem nagrody. Do dopasowywania kluczy czynności użyj `item_triggers.Filter.Action`. Każdy pocisk i każdy stos wyłowionych przedmiotów liczy się osobno.

- `sprint_start`, `sprint_stop`, `sneak_start`, `sneak_stop`, `swim_start`, `swim_stop`, `glide_start`, `glide_stop`, `jump`, `mount`, `dismount`
- `projectile_release`, `riptide`, `shield_block`, `shield_push`, `shield_break`, `shield_disable`
- `fishing_cast`, `fishing_empty`, `fishing_ground`, `fishing_hook_item`, `fishing_hook_entity`, `fishing_loot`, `fishing_no_loot`
- `bucket_fill`, `bucket_empty`, `bucket_capture`, `bucket_milk`, `bucket_evaporate`, `plate_press`, `fertilize`, `brush_complete`, `mending`

Po udanym postawieniu bloku użyj `block_placed`, aby rozpoznać główny blok. Jego stan może się różnić od stanu wynikającego z przedmiotu. Na początku ruchu `piston_committed` przekazuje równoległe tablice pozycji początkowych, pozycji docelowych i identyfikatorów stanów. Za pomocą `block_instances.Blocks` przenieś razem wpisy śledzonych bloków i zatwierdź je po sprawdzeniu miejsc docelowych. Unieważnij je po usunięciu bloku, wyładowaniu danych, przekazaniu regionu lub wykryciu luki w powiadomieniach. Po zamianie bloku na inny o identycznym stanie dane w pamięci podręcznej nie wystarczą do potwierdzenia własności.

Użyj `BlockIdentity`, aby zapisać numer seryjny we własnym niestandardowym bycie bloku. Najlepiej wybierz typ z wyłączoną synchronizacją. Po `initialize` sprawdź wynik `read` w późniejszej funkcji zwrotnej. Po zwykłej wymianie bloku nowy byt początkowo nie ma numeru seryjnego. Kopia zapasowa lub polecenie może przywrócić pierwotne dane, więc własność sprawdzaj osobno.

Aby trwale zapisywać postępy gracza, przekaż do `progression.Track` stały klucz i rosnące progi łącznej liczby punktów. Wywołaj `read`, a następnie przekaż odczytany numer rewizji do `change`. Próba ponownego użycia tej samej rewizji zakończy się niepowodzeniem. Nie możesz wydać więcej punktów, niż wynosi saldo. Pole `unlocked` zgłasza tylko to, co udało się odblokować po raz pierwszy. Nagrody zewnętrzne przyznawaj osobno i zadbaj, by ponowienie próby nie przyznawało ich drugi raz.

Serwer wywołuje `"player_natural_spawning"` w `RegionCtx` najwyżej raz na tick dla każdego gracza poza trybem widza, przed naturalnym pojawianiem się mobów i tylko wtedy, gdy któryś rodzaj mobów jest poniżej swojego limitu. Ustaw `radius` na liczbę całkowitą od 0 do 8 (domyślnie 8). Grupa może zacząć się pojawiać w dozwolonym chunku, jeśli jego środek leży w poziomie bliżej niż `16 * radius` bloków od co najmniej jednego uczestnika. Anulowanie lub ustawienie zera pomija tylko udział tego gracza w tym ticku. Grupy mogą przekraczać granicę. Limity mobów, minimalna odległość od graczy, czas zamieszkania, specjalne mechanizmy generowania i bloki spawnerów pozostają bez zmian. Odczytuj `radius`, zamiast zakładać 8, bo późniejsza wersja może zaczynać od innej wartości. Funkcja obsługi, która zawiedzie albo którą serwer pominie, bo wtyczka zużyła swój czas, zostawia promień ustawiony przez wcześniejsze funkcje. Serwer nie pyta o gracza, który się rozłącza, i liczy go z domyślnym promieniem.

Serwer wywołuje `"entity_construct"` dla golemów ze śniegu, żelaza i miedzi oraz dla withera, gdy reguły ochrony pozwalają zmienić wzór. Odczytaj `entity` za pomocą `entity_snapshot`. Każdej pozycji w `blocks` odpowiada identyfikator stanu bloku pod tym samym indeksem w `states`. Lista biegnie w dół każdej kolumny wzoru i zawiera miejsca, w których musi być powietrze. Pozycje z innego regionu nie dają dodatkowych uprawnień. Anulowanie pozostawia bloki na miejscu i pomija `"entity_spawn"`. W przeciwnym razie to zdarzenie nadal może odrzucić ten sam byt przed usunięciem jakiegokolwiek bloku. Podczas zdarzenia nowy byt można odczytać tylko przez `entity_snapshot`. Wywołania, które go zmieniają, czytają jego NBT lub szukają go w prostopadłościanie, zwracają `unsupported`. Gdy wzór uzupełni wywołanie z instancji live, zdarzenie nie zachodzi.

Serwer wywołuje `"entity_spawn"`, zanim byt pojawi się w świecie, niezależnie od przyczyny. Bytem może być mob, upuszczony przedmiot, strzała, łódka, spadający blok lub błyskawica. Pole `reason` to [`SpawnReason`](api/types.md#spawnreason). Bytu jeszcze nie ma w świecie. Tylko funkcje obsługi tego zdarzenia mogą go odczytać za pomocą `entity_snapshot`, a `entities_in_box` go nie znajdzie. Możesz go zmieniać jak każdy inny, a zmiany zostaną wprowadzone, gdy się pojawi. W przypadku spadającego bloku, TNT, golema lub withera `entities_in_box` zwraca `unsupported`. Wierzchowiec i jeździec wywołują osobne zdarzenia. Zdarzenia nie wywołują gracze, byty wracające z zapisanym chunkiem lub z graczem ani byty przechodzące przez portal. Nie występuje też podczas wywołania [instancji w trybie live](live-instance.md) ani dla chunka wczytywanego przez wywołanie wtyczki.

Od wersji 1.114 opcjonalne pole `orb_source` odczytasz za pomocą `let source: u32? = e.get("orb_source")`. Wartość [`OrbSource`](api/types.md#orbsource) tylko do odczytu wskazuje, czy nowa kula doświadczenia pochodzi z butelki (`bottle`), handlu (`trade`), rozmnażania zwierząt (`breeding`) czy połowu (`fishing`). Pole `reason` pozostaje bez zmian. W pozostałych przypadkach, także przy przywołaniu kuli lub nagrodzie o nieznanym pochodzeniu, pole jest pomijane. Anulowanie blokuje pojawienie się tylko tej kuli. Dodanie nagrody bezpośrednio do istniejącej kuli nie wywołuje zdarzenia pojawienia się bytu. Kolejne wersje mogą dodać źródła i ustawiać pole dla innych kul, na przykład ze śmierci i wykopanych bloków. Brak pola lub nieznaną wartość traktuj jako nieznane pochodzenie.

Jeśli anulujesz zdarzenie, byt się nie pojawi. To, z czego miał powstać, nie zostanie zwrócone. Jajko, łódka lub strzała przepada, rodzice są już po rozmnożeniu, generator mobów czeka tyle co zwykle, a upuszczony przedmiot lub jego doświadczenie znika. Aby zmienić łupy, użyj `"item_drop"` oraz pola `drops` w `"block_break"` i `"entity_death"`. To, w miejsce czego byt miał się pojawić, pozostaje. Mob, który miał się przemienić, nie zmienia się i zaczyna czekać od nowa, a bloki spadającego bloku, TNT, golema lub withera zostają na miejscu. Polecenie `/summon` kończy się niepowodzeniem. TNT ze stanem `unstable` zniszczone przez gracza znika w każdym przypadku, piglin i tak upuszcza to, co niesie, a odrzucony najeźdźca liczy się jako pokonany.

Od wersji 1.91 zdarzenie `"entity_spawn"` zawiera `parent` przy podziale shulkera. Późniejsze wersje mogą ustawiać je także dla innych bytów, więc sprawdź typ bytu. Nowy shulker nadal ma powód `breeding`. Po anulowaniu oryginał pozostaje w miejscu docelowym teleportacji. Do odczytu jego danych nadal potrzebny jest dostęp do jego regionu.

`"entity_tame"`, `"entity_breed"`, `"entity_shear"` i `"entity_convert"` (1.184) pytają, zanim stworzenie zyska właściciela, będzie miało młode, straci coś przez nożyce lub zmieni się w inny rodzaj. Vanilla już wtedy o tym zdecydowała, ale nic z tego się jeszcze nie stało. Żadnego pola nie można zmienić. Anulowanie ma taki skutek:

- `"entity_tame"`: nieudana próba. Jedzenie jest zużyte, a dosiadany koń zrzuca gracza.
- `"entity_breed"`: brak młodego, jaja, doświadczenia i postępu. Zwierzęta nie są już gotowe do rozrodu i można je od razu znów nakarmić. Osadnicy zachowują się tak, jakby żadne łóżko nie było wolne.
- `"entity_shear"`: stworzenie i nożyce pozostają bez zmian. Dozownik klika tak jak przy niepowodzeniu.
- `"entity_convert"`: stworzenie pozostaje, jakie jest. Odliczanie, które dobiegło końca, na przykład u zombie pod wodą, zaczyna się w całości od nowa. Osadnik zabity przez zombie umiera, a piorun rani świnię lub osadnika.

Czynność przepada także wtedy, gdy procedura obsługi usunie lub przeniesie stworzenie albo drugiego rodzica lub zmieni wyposażenie. Gdy gracz karmi lub strzyże, dotyczy to również trzymanego przedmiotu, wybranego pola paska szybkiego dostępu, menu, świata, trybu gry i pozycji, a jedzenie wtedy zostaje. Te dwa przypadki obciążają budżet klienta i liczą się jako odrzucone, jeśli z tego powodu procedura zostanie pominięta. Młode lub nowe stworzenie przechodzi potem przez `"entity_spawn"`. Jeśli anulować tylko je, rodzice są w takim stanie, jakby mieli młode. Grzybowa krowa wywołuje `"entity_shear"`, a potem `"entity_convert"`, zanim cokolwiek wypadnie. Działania samych wtyczek nie wywołują żadnego z tych zdarzeń.

`"entity_leash"` i `"entity_unleash"` (1.193) pytają, zanim stworzenie lub łódź zostanie przywiązane do czegoś nowego i zanim zejdzie ze smyczy i będzie wolne. Vanilla już wtedy o tym zdecydowała, ale nic z tego się jeszcze nie stało. Każdy byt ma własne zdarzenie, więc możesz zatrzymać jedną krowę, a resztę przepuścić. Żadnego pola nie można zmienić. Skutek anulowania `"entity_unleash"` zależy od `cause`, czyli [`UnleashCause`](api/types.md#unleashcause):

- `player` i `shears`: smycz zostaje. Nożyce, które niczego nie przecięły, się nie zużywają, a dozownik klika tak jak przy niepowodzeniu.
- `firework`: smycz zostaje, a fajerwerk zostaje użyty.
- `distance`: smycz zostaje i przyciąga byt z powrotem. Zdarzenie zachodzi ponownie dopiero wtedy, gdy byt znów był w zasięgu.
- `boarding`: stworzenie jedzie na smyczy. Gdy zdarzenie zachodzi, siedzi już w łodzi lub wagoniku.
- `holder_gone`: bez skutku. Smycz i tak schodzi.

Jeśli procedura obsługi usunie lub przeniesie któryś z bytów albo to, co go trzyma, lub zmieni jego wyposażenie, przepada całe użycie, zarówno gracza, jak i dozownika. Przy graczu dotyczy to również trzymanego przedmiotu, wybranego pola paska szybkiego dostępu, menu, świata, trybu gry i pozycji. To, co robi gracz, obciąża budżet klienta i liczy się jako odrzucone, jeśli z tego powodu procedura zostanie pominięta. Działania samych wtyczek nie wywołują żadnego z tych dwóch zdarzeń.

`"entity_equip"` (1.193) pyta, zanim stworzenie założy nowy przedmiot lub weźmie go do ręki. `source` to [`EquipSource`](api/types.md#equipsource): stworzenie podnosi przedmiot, gracz daje mu go ręcznie lub w menu stworzenia albo zakłada go dozownik. Po anulowaniu przedmiot zostaje tam, gdzie jest: na ziemi, u gracza lub w dozowniku. Na przedmiot na ziemi stworzenie nie zwraca potem uwagi przez 30 sekund, zanim wtyczki zostaną zapytane ponownie. Żadnego pola nie można zmienić. Zdarzenia nie wywołują gracze, stojaki na zbroję i manekiny, to, z czym stworzenie się pojawia, to, co jest zdejmowane, ani działania samych wtyczek. Blok, który gracz daje kostce siarki, wywołuje zamiast tego `"sulfur_cube_swallow"`. To, co robi gracz, obciąża budżet klienta, tak jak wyżej.

Zdarzenie `"phantom_spawn"` (1.91) pozwala rozpatrzyć każdego fantoma z grupy wywołanej bezsennością przed utworzeniem pierwszego z nich. Pole `player` wskazuje gracza, który długo nie spał. Cała grupa ma wspólne `pos`. Numer `index` zaczyna się od zera, a `count` zachowuje pierwotną wielkość grupy. Anuluj, aby pominąć jednego fantoma. Jeśli dodatkowo ustawisz `abort_group` na `true`, serwer pominie resztę tej grupy. Pozostali gracze zachowują swoją kolej. Każdy utworzony fantom nadal wywołuje `"entity_spawn"` z powodem `natural`. Jeśli dostawca `spawning` odpowie za `minecraft:phantom`, tworzy własną grupę i `"phantom_spawn"` się nie wywołuje.

Byt przywołany przez funkcję obsługi również wywołuje to zdarzenie. To, czego w jego następstwie zażądają funkcje obsługi dowolnych zdarzeń, czeka na następny tick, w którym serwer wykonuje najwyżej 256 takich operacji w każdym świecie. Dzięki temu funkcje, które przywołują coś przy każdym pojawieniu się bytu, nie wstrzymują ticka. Po 16 takich operacjach z rzędu lub przy 4096 oczekujących serwer pomija resztę i zapisuje to w dzienniku. To, co w późniejszym ticku dzieje się samo, np. spadanie piasku, liczy się od nowa. Tak samo jest z tym, co przywoła funkcja obsługi `"entity_remove"`, więc ogranicz to samodzielnie.

Serwer wywołuje `"entity_remove"`, gdy byt zniknie na dobre. Pole `reason` ma wartość `killed`, jeśli został zabity, także poleceniem `/kill`, a `discarded` we wszystkich innych przypadkach, np. gdy mob zniknął naturalnie, przedmiot został podniesiony lub mob zmienił się w innego. Zdarzenie następuje po turach mobów w danym ticku. Tylko jego funkcje obsługi mogą jeszcze odczytać byt, w stanie z chwili zniknięcia. Zdarzenia nie wywołują gracze, byty usuwane z pamięci wraz z chunkiem lub graczem ani byty przechodzące przez portal.

Zdarzenie `"entity_heal"` występuje, gdy ranny gracz lub mob ma odzyskać zdrowie. Pole `reason` ma wartość `eating` w przypadku jedzenia, nasycenia i przedmiotów podawanych mobom przez gracza, na przykład sztabki żelaza dla żelaznego golema. Wartość `peaceful` oznacza leczenie na pokojowym poziomie trudności, a `regen` efekt Regeneracji lub samoczynne leczenie się moba, na przykład withera, otuszka, konia lub szczęśliwego ghasta. Wartość `magic` oznacza natychmiastowe leczenie, a `wither` leczenie po zabiciu kogoś wystrzeloną przez siebie czaszką withera. W `amount` podaj skończoną liczbę punktów zdrowia nie mniejszą niż 0. Nadal obowiązuje maksymalny poziom zdrowia. Anulowanie zatrzymuje tylko leczenie. Napój lub jedzenie nadal się zużywa, a naturalne leczenie nadal kosztuje punkty nasycenia lub głodu. Serwer stosuje zmiany zlecone przez funkcję obsługi po zakończeniu bieżącego kroku. Wywołanie `entity_heal` przez samą wtyczkę nie wywołuje tego zdarzenia. Nie wywołują go też gracze i moby z pełnym zdrowiem, stojaki na zbroję ani smok Endu leczony przez swoje kryształy.

Od wersji 1.111 `e.get<u32>("source")` zwraca wartość `HealSource` tylko do odczytu. Gdy `reason` ma wartość `regen`, można odróżnić efekt regeneracji (`regeneration`), samoczynne leczenie moba (`passive`) i pojawianie się withera (`wither_spawn`). Dla `eating` wartość `food` oznacza, że zdrowie odzyskuje sam gracz, a `interaction`, że gracz karmi lub naprawia moba. Starsze hosty pomijają `source`. W kolejnych wersjach mogą pojawić się inne, więc przy nieznanej wartości kieruj się polem `reason`.

`"entity_land"` wywołuje się raz na upadek z dodatniej wysokości przed reakcją bloku, również niestandardowego. Zmień `distance`, aby ustawić wysokość dla obliczania obrażeń i reakcji bloku. Przy zerze blok nadal może zareagować. Anulowanie pomija reakcję i obrażenia. Lądowanie, ruch, pył i drgania podłoża pozostają bez zmian. Pasażer, który jedynie dzieli obrażenia, nie wywołuje drugiego zdarzenia. Inne zmiany, o które prosi funkcja obsługi, następują po lądowaniu, więc anuluj zdarzenie, aby zatrzymać reakcję. Funkcja obsługi nie może odczytać NBT moba: `entity_nbt_read` zwraca `unsupported`. Bez filtra bytów otrzymuje wszystkie żywe typy. Każdy typ moba, który otrzymuje, zatrzymuje moby w głównym wątku serwera, więc podaj tylko potrzebne typy. Filtr zawierający tylko graczy nic nie kosztuje mobów.

`"mob_block_contact"` wywołuje się tuż przed tym, jak blok z podstawowej gry zadziała na moba, nawet jeśli mob jest odporny. Obejmuje ogień, zapalone ogniska, kaktusy, kotły z zawartością, pajęczyny, sypki śnieg, bloki miodu, kolumny bąbelków, krzewy słodkich jagód, róże Withera i oczniaki. W kolejnych wersjach na tej liście mogą się pojawić nowe bloki.

Serwer wywołuje zdarzenie osobno dla każdego bloku. Jeśli pierwszy kaktus zabije moba, serwer nie wywoła zdarzenia dla następnego kaktusa. Anuluj zdarzenie, aby tym razem pominąć działanie tego bloku. Gdy świnia dotyka dwóch bloków ognia, po anulowaniu jednego drugi nadal może ją poparzyć. Tłok może przesunąć ją przez ten sam blok ponownie w tym samym ticku.

Jeśli serwer pominie funkcję obsługi, bo wtyczka wyczerpała swój budżet czasu, blok nadal zadziała, chyba że inna funkcja anuluje zdarzenie. Płyny, zerowanie odległości upadku, lądowania, sygnały i portale zachowują własne zasady.

`filter` wybiera moba. Tylko pasujące typy wymagają głównego wątku serwera do obsługi tego zdarzenia. Wystarczy jedna subskrypcja bez filtra, aby serwer przetwarzał wszystkie moby w głównym wątku. Użyj `entity_snapshot`, aby odczytać stan moba. W trakcie jego tury `entity_nbt_read` zwraca `unsupported`, a pozostałe zmiany czekają do końca tury.

Serwer wywołuje `"projectile_hit"`, gdy strzała, trójząb, rzucony przedmiot, kula ognia, ładunek wiatru, pocisk shulkera, ślina lamy, haczyk wędki lub rakieta fajerwerkowa trafia w byt lub blok, zanim wystąpią skutki trafienia. Pole `entity` wskazuje trafiony byt, którym może być również gracz. W przypadku smoka Endu zawsze wskazuje samego smoka, niezależnie od trafionej części ciała. Przy trafieniu w blok `pos` podaje jego pozycję. Jeśli anulujesz trafienie w byt, pocisk poleci dalej i już nie trafi w ten byt. Jeśli anulujesz trafienie w blok, blok pozostanie nienaruszony. Rzucony przedmiot, kula ognia, pocisk shulkera lub ślina znikną wtedy bez efektu. Strzała, trójząb lub haczyk nadal się zatrzymają, a rakieta poleci dalej. Strzała trafiająca kilka bytów wywołuje zdarzenie dla każdego z osobna. Haczyk leżący na bloku lub rakieta dociskana do bloku wywołuje zdarzenie co tick. Granica świata go nie wywołuje. Zmiany w świecie zlecone przez funkcję obsługi wchodzą w życie po trafieniu.

`"dragon_cloud"` (1.133) Smoczy oddech lub smocza kula ognia zaraz utworzy chmurę. Anulowanie zapobiega powstaniu chmury, a w przypadku kuli także efektowi cząsteczkowemu przy trafieniu. Późniejsze zdarzenie `entity_spawn` nadal może odrzucić chmurę. W regionie chmury odczytaj środek `entity` za pomocą `entity_snapshot`. Gdy `cause` ma wartość `breath`, `source` oznacza siedzącego smoka. Dla `fireball` porównaj `source` z polem `projectile` w zdarzeniu `"projectile_hit"`. Trafienie już nastąpiło, a kula mogła już zniknąć. Anulowanie chmury nie cofa trafienia ani nie zapobiega usunięciu kuli.

Tylko kula ognia przekazuje `targets`. Lista obejmuje do 1024 kandydatów do wyznaczenia środka w kolejności wyszukiwania i może być pusta. Środek wyznacza pierwszy kandydat w odległości mniejszej niż cztery bloki, nawet gdy `more` wskazuje na skrócenie listy. Uchwyty nie dają dostępu do innych regionów. Chmura nakłada efekty później.

`"projectile_enter_liquid"` informuje, że jeden z pocisków objętych przez `"projectile_hit"` wpadł do wody lub lawy. Odszukaj ten sam `projectile` w `"projectile_fired"`, aby ustalić, którego przedmiotu użyto. Zdarzenie poprzedza trafienie na końcu tego samego ruchu, ale spławik i plwocina lamy najpierw trafiają. Pływający spławik nie wywołuje go ponownie, podobnie jak pocisk, który tylko podąża za tym, do czego jest przyczepiony. Nic nie jest zgłaszane dla pocisku, którego już nie ma, na przykład dla rakiety, która wybuchła w tym samym ticku. Zmiany w świecie wprowadzone przez funkcję obsługi następują po trafieniu. Wywołanie jest pomijane, jeśli wtyczkom nie został już czas w tym ticku.

`"fishing_hook_state"` jest wywoływane w regionie haczyka tuż przed zmianą jego stanu. Powiąż `hook` z polem `projectile` zdarzenia `"projectile_fired"`. Odczytaj `before` i `after` jako `FishingHookState`. Haczyk w locie (`flying`) przechodzi w stan `hooked`, gdy zaczepi się o byt, lub `bobbing`, gdy dotrze do wody. Po odczepieniu się od bytu wraca do stanu lotu. Pole `player` jest obecne tylko wtedy, gdy łowiący gracz pozostaje w tym świecie. Zarzucenie wędki, zwinięcie żyłki i dalsze unoszenie się na wodzie nie wywołują powiadomienia. Wszystkie pola są tylko do odczytu, a zmiany nie można anulować. Wywołanie jest pomijane, jeśli wtyczkom nie został już czas w tym ticku, a zmiana nie jest zgłaszana ponownie.

`"fishing_hook_progress"` zgłasza zmianę, gdy `hook` unosi się na wodzie. Odczytaj `phase` jako `FishingHookProgress`. Przy `lured` ryba zaczyna się zbliżać, przy `bite` gracz może ją wyciągnąć, a przy `missed` ryba już uciekła. `ticks` to nowa wartość licznika, od 20 do 80 przy `lured`, od 20 do 40 przy `bite` i zero przy `missed`. Deszcz i zadaszenie mogą zmienić tempo zbliżania się ryby. Poza wodą liczniki się zatrzymują. Region haczyka otrzymuje jedno powiadomienie tylko do odczytu na każdą zmianę. Pole `player` występuje tylko wtedy, gdy wędkarz nadal jest w tym świecie. Zwinięcie żyłki ani usunięcie haczyka nie powoduje `missed`. W kolejnych wersjach mogą pojawić się nowe fazy, więc ignoruj nieznane wartości.

`"thrown_egg_hatch"` (API 1.127) występuje raz po uderzeniu rzuconego jajka, także z dozownika i wtedy, gdy wylosowano zero. Nie występuje, jeśli trafienie anulowano lub blok pochłonął jajko. Nie obejmuje jaj, które wykluwają się jako bloki, na przykład żółwich i niuchacza. Wywołaj `entity_snapshot` dla `projectile`, aby odczytać jajko z chwili uderzenia. Pola `shooter` może nie być. `rolled` to wylosowana liczba kurczaków, od 0 do 4. Mając `world_write`, możesz ustawić `count` od 0 do 4, także gdy wylosowano zero, oraz `kind` na typ moba, którego można tam przywołać. Moby są młode, jeśli ich typ ma wiek. Anulowanie zatrzymuje całe wyklucie. Każdy mob nadal potrzebuje miejsca i przechodzi przez `"entity_spawn"` z `SPAWN_REASON_OTHER` jako `reason`.

Anuluj `"projectile_prepare"`, aby zatrzymać całą salwę przed zużyciem amunicji lub wytrzymałości. Jeśli serwer pominie sprawdzenie, które subskrybuje wtyczka, również zablokuje użycie. Dla kuszy `phase` ma wartość `load` przed pobraniem amunicji i `launch` przed strzałem. Pozostałe pociski używają `launch`. Po anulowaniu `launch` kusza pozostaje załadowana. Tylko łuk podaje w `power` siłę strzału od 0,1 do 1. Oko Endera pyta przed rozpoczęciem szukania twierdzy, nawet jeśli jej nie znajdzie. Zwijanie żyłki i użycie Torpedy nie wywołują zdarzenia.

`"projectile_fired"` zgłasza każdy pocisk przyjęty przez świat przed zastosowaniem zaklęć działających przy tworzeniu pocisku. Porównaj `projectile` w `"projectile_hit"`. Oba zdarzenia dotyczą tylko działań graczy, w tym rzucania trójzębami, ręcznego odpalania rakiet i używania oczu Endera.

Wszystkie pociski w salwie mają wspólny dodatni numer `shot` w ramach bieżącego połączenia gracza. `index` zaczyna się od 0, także dla pojedynczego strzału. Anulowane lub odrzucone pociski pozostawiają luki. Gdy gracz wyczerpie budżet lub zdarzenie jest zbyt duże, serwer może pominąć powiadomienie. Nie licz w ten sposób amunicji.

Oba zdarzenia podają użytą rękę w `hand` i cały stos przed użyciem w `item`, w tym własne dane i pełny ładunek kuszy. Przy rzucie jest to przedmiot trzymany w ręce. Opcjonalne pole `ammo` zawiera wybrany stos przed pobraniem, pierwszy załadowany pocisk przed strzałem z kuszy lub dokładną strzałę albo rakietę, która została wystrzelona. Użyj `Filter.Weapon` dla przedmiotu w ręce i `Filter.Stack` dla osobnej amunicji. W obu procedurach `inventory_set` dla gracza zwraca `STATUS_CONFLICT`. Dotyczy to też usług i własnych zdarzeń wywoływanych przez którąkolwiek z tych procedur.

Serwer wywołuje `"projectile_launch"`, zanim gracz wystrzeli lub rzuci strzałę, rakietę z kuszy, miotaną miksturę, perłę Endu, śnieżkę, kulę lodu, jajko, butelkę doświadczenia, ładunek wiatru lub haczyk wędki. Każdy strzał możesz anulować osobno. Pocisk się wtedy nie pojawi, a zaklęcia działające w chwili jego pojawienia się zostaną pominięte. Użycie przedmiotu nadal się liczy, łącznie z jego zużyciem i zużyciem broni.

Przy zarzucaniu wędki `fishing_max_distance` określa, jak daleko od właściciela może być haczyk, w blokach. Początkowa wartość to 32. Handler może ją zmienić tylko przy zarzucaniu wędki, na wartość powyżej 0 i do 512, i nie może jej usunąć. Na samej granicy haczyk pozostaje na żyłce. Odległość jest sprawdzana ponownie w następnym ticku lub przy zwijaniu żyłki. Klienci pokazują haczyk tylko do około 64 bloków od gracza, a żyłka znika, gdy chunk z haczykiem zostanie wyładowany. Przy dłuższej żyłce utrzymuj ten chunk wczytany.

Pole `shooter` to uchwyt bytu gracza. Uchwyt `projectile` nie ma migawki, dopóki byt nie pojawi się w świecie. Haczyk wędki nie ma pola `item`. Zmienić można `velocity`, w blokach na tick, przy czym każda składowa musi mieścić się w zakresie od -10 do 10, a od API 1.78 także `fishing_max_distance`. Zdarzenia nie wywołują rzucone trójzęby, oczy Endu, strzały mobów, dozowniki, rakiety użyte z ręki, przywołania, przeniesienia ani wczytywanie.

Obowiązują zwykłe budżety klienta. Jeśli budżet się wyczerpie i serwer pominie funkcję obsługi, która mogłaby anulować strzał, może zablokować wystrzelenie. Użycie przedmiotu nadal się liczy. Podczas tego zdarzenia `inventory_set` na ekwipunku gracza, którego ono dotyczy, zwraca `STATUS_CONFLICT`. Zmiany w ekwipunku zaplanuj na czas po zakończeniu akcji.

Serwer wywołuje `"portal_use"` jeden raz, gdy gracz lub inny byt ma przejść przez portal do Netheru, portal do Endu lub bramę Endu, a także gdy gracz w trybie widza kliknie taki portal. Zdarzenie następuje przed utworzeniem wyjścia, więc po anulowaniu nie powstanie nowy portal, platforma w Endzie ani wyjście z bramy. Gracz, który wszedł do portalu, po anulowaniu musi z niego wyjść i odczekać 10 ticków przed kolejną próbą. Pozostałe byty muszą spędzić poza portalem 300 ticków. W przypadku łódek, wagoników i mobów dosiadanych przez gracza wystarczy 10 ticków, a dla pocisków 2 ticki. Pasażerowie, w tym gracze, podróżują razem z bytem bez osobnego zdarzenia. Aby wysłać gracza w inne miejsce, anuluj zdarzenie i wywołaj `player_teleport`. To kończy podróż przez portal. W przypadku innego bytu anuluj zdarzenie i wywołaj `entity_teleport`. Jeśli potrzebujesz dokładnej pozycji wyjścia, użyj zdarzenia `"player_teleport"` z przyczyną `portal`. Napisy końcowe i podróże zablokowane przez regułę gry `allow_entering_nether_using_portals` nie wywołują tego zdarzenia.

Od API 1.115 pole `entry` (`BlockPos`) wskazuje blok portalu w świecie `from`, który rozpoczął podróż. W przypadku widza jest to kliknięty blok.

Od API 1.125 podróż przez bramę Endu ma trzy dodatkowe pola. `gateway_exact` mówi, czy brama prowadzi prosto do zapisanego bloku wyjściowego, a `gateway_link` to ten blok, jeśli istnieje. Bez `gateway_exact` podróżujący może wylądować w jego pobliżu. Mając `world_write`, wpisz do `gateway_destination` dokładne współrzędne w tym samym świecie, gdzie ta podróż ma się skończyć. Serwer nie szuka wtedy ani nie buduje wyjścia i zachowuje połączenie. Miejsce musi leżeć w tym samym regionie co podróż, inaczej wywołanie zwróci `out_of_region`, i w chunku wczytanym razem z bytami, inaczej zwróci `not_found`. Dla dalszego miejsca anuluj i wywołaj `player_teleport` lub `entity_teleport`. Usuń pole, aby przywrócić zwykłe lądowanie. Anulowanie nadal ma pierwszeństwo, a w przypadku gracza jak zwykle następuje `player_teleport`.

Od API 1.164 serwer wywołuje `"portal_exit"` raz dla bytu, który przechodzi przez portal do Netheru, portal do Endu lub bramę Endu. Zdarzenie następuje po `"portal_use"` i ewentualnych zmianach w `"player_teleport"`, gdy serwer obliczył już miejsce lądowania i prędkość, ale jeszcze ich nie zastosował. Podróż może się jeszcze nie udać. Pasażerowie, podążające za bytem istoty i obserwujący go gracze nie dostają osobnego zdarzenia. Nie wywołują go też polecenia ani późniejsza teleportacja właściciela perły Endu.

`entity` to podróżujący byt w świecie `from`. Filtr wybiera ten byt. Jeśli to nie gracz, odczytaj go przez `entity_snapshot`. Jego NBT nie da się tu odczytać, a w drodze do innego świata pozostałe wywołania zwracają `stale_handle`. Aby odczytać lub zmienić sam byt, użyj `portal_use`. To, co na nim jedzie, jest jeszcze w `from`. `portal` zachowuje pierwotną drogę (`nether`, `end` lub `gateway`). `to` i `destination` podają ostateczny świat i współrzędne. `before` to ruch użyty do obliczeń. Dla gracza serwer przyjmuje ostatni znany mu ruch. W przypadku pojazdu może to być ruch kierującego. Może się różnić od zapisanej prędkości. `proposed` to domyślna prędkość bezwzględna po ewentualnym obrocie lub wyzerowaniu. Może wykraczać poza zakres, który przyjmuje `velocity`.

Mając `world_write`, możesz ustawić `velocity` na tę podróż w blokach na tick. Każda składowa musi być liczbą skończoną od -10 do 10 włącznie. Początkowo pole jest nieobecne. Nawet wpisanie wartości z `proposed` ustawia prędkość bezwzględną. Jeśli usuniesz pole, serwer i klient zachowają zwykły ruch wraz z flagami względnymi. Tego zdarzenia nie można anulować. Aby zatrzymać podróż przed utworzeniem wyjścia, anuluj `portal_use`. Prędkość obowiązuje tylko w chwili przejścia. Byty, które muszą pozostać nieruchome, nadal podlegają temu ograniczeniu. Później fizyka może zmienić prędkość.

Zdarzenia trafień, obrażeń, leczenia i podróży bytów występują pojedynczo w wątku serwera. W obrębie regionu ich kolejność odpowiada kolejności aktualizacji bytów w ticku. Nie zakładaj określonej kolejności między regionami.

Funkcje obsługi `"entity_damage"` i `"entity_heal"` działają w trakcie ticka, więc jeśli wykonują się długo, wydłużają cały tick. Podczas tury moba funkcje widzą stan graczy z początku ticka, ale ich ekwipunki i dane NBT oraz pozostałe byty w świecie moba odczytują w bieżącym stanie. Dane NBT gracza nie obejmują tego, na czym jedzie, ani jego pereł Endu. Spośród mobów funkcje mogą odczytać dane NBT tylko tego, którego tura właśnie trwa. Serwer wprowadza zmiany zlecone przez funkcję po zakończeniu tury. Do tego czasu inne funkcje widzą już zmiany w ekwipunku gracza, ale jeszcze nie w danych NBT. Przez resztę obsługi trafienia gracz dysponuje przedmiotami, które da mu funkcja obsługi. Dlatego totem włożony mu do ręki może go uratować.

Zdarzenie `"entity_effect_tick"` występuje tuż przed tym, jak aktywny efekt zadziała na gracza, moba lub stojak na zbroję, nawet jeśli działanie niczego nie zmieni, jak leczenie przy pełnym zdrowiu. `regeneration`, `poison` i `wither` działają w swoich odstępach. `hunger`, `absorption`, `bad_omen` i `freezing` działają w każdym ticku, a `raid_omen` raz, gdy został jeden tick. `instant_health`, `instant_damage` i `saturation` działają w każdym ticku, dopóki są aktywne. Inne efekty nigdy nie wywołują tego zdarzenia, podobnie jak natychmiastowa dawka mikstury. Anuluj zdarzenie, aby zatrzymać działanie. Czas nadal upływa, więc efekt może wygasnąć lub ustąpić miejsca słabszemu. Bez swojego działania `absorption` pozostaje po zużyciu serc, `bad_omen` nie zmienia się w `raid_omen`, a `raid_omen` kończy się bez najazdu. `duration` określa liczbę pozostałych ticków przed działaniem, a -1 oznacza efekt bez limitu czasu. Pole `player` występuje tylko dla graczy. Inne zmiany, o które prosi funkcja obsługi, następują po działaniu. W turze moba funkcje obsługi odczytują graczy w stanie z początku ticku. Funkcja obsługi nie może odczytać NBT stojaka na zbroję: `entity_nbt_read` zwraca `unsupported`. Funkcje obsługi powinny być krótkie. Bez filtra bytów funkcja otrzymuje wszystkie żywe typy. Każdy typ moba, który otrzymuje, zatrzymuje moby w głównym wątku serwera, więc podaj tylko potrzebne typy. Filtr zawierający tylko graczy nic nie kosztuje mobów.

Zdarzenie `"effect_apply"` występuje raz dla każdej pary efektu i celu. Dotyczy spożywanych przedmiotów, miotanych mikstur, chmur efektu obszarowego (w tym z trwałych mikstur) i strzał z efektem trafiających graczy lub moby. Pole `cause` ma wartość `drink`, `consume`, `splash`, `cloud` lub `arrow`. Pole `potion` pozwala odróżnić `minecraft:swiftness`, `minecraft:long_swiftness` i `minecraft:strong_swiftness`, choć wszystkie dają efekt szybkości. Własna mieszanka może nie mieć mikstury bazowej. Dla dawek typu `cloud` pole `cloud_uuid` wskazuje chmurę, a `source_uuid` jej właściciela, jeśli jest znany. Jeśli premia ma zadziałać tylko raz na chmurę, śledź łącznie chmurę, cel i efekt. Dwie chmury mogą mieć tego samego właściciela.

Serwer wywołuje `"player_effect_removed"`, gdy kończy się działanie efektu u gracza. Może to nastąpić po wygaśnięciu ostatniej warstwy efektu lub usunięciu go przez polecenie albo przedmiot. Zdarzenia docierają w najbliższym punkcie synchronizacji wtyczek, w kolejności pakietów. Nie możesz ich anulować. Jeśli na miejsce wygasłej warstwy wchodzi warstwa dotąd ukryta, efekt pozostaje aktywny. Ciche resetowanie efektów przy śmierci i rozłączenie nie powodują wysłania powiadomienia o usunięciu. Jeśli gracz mógł ponownie otrzymać efekt tego samego typu, sprawdź `active_again`, zanim zatrzymasz licznik czasu.

Po otrzymaniu `"player_equipment_changed"` przelicz premie na podstawie `after`, również dla początkowych migawek oznaczonych `initial`. Brakujące sloty traktuj jako puste. Jeśli `unavailable` ma wartość true, usuń premie z pamięci podręcznej i poczekaj na nową migawkę. Jeśli masz uprawnienie `world_write`, w tej samej funkcji zwrotnej wywołaj `ctx.player_equipment_effects(player, revision, rows)`. Dla hełmu spełniającego warunki w slocie `head` zakoduj `{"minecraft:night_vision":0}` jako tag złożony NBT. Wyślij cały zestaw obejmujący do ośmiu obsługiwanych efektów lub pusty tag złożony, aby usunąć zestaw. Zwykłe efekty tego samego typu mają pierwszeństwo.

Za pomocą `calcite.item_stats` zsumuj wartości z maksymalnie 64 źródeł dla każdej statystyki. Każdemu slotowi i każdej premii za zestaw nadaj własny klucz. Działanie wynikające ze statystyk implementujesz we wtyczce. Statystyki te nie tworzą atrybutów standardowej gry. W przypadku pojedynczych czynności `calcite.item_triggers.first_trigger` zwraca indeks pierwszej reguły pasującej do danego zdarzenia. Funkcja nie wykonuje czynności ani nie łączy osobnych zdarzeń.

Aby ustalić poziom premii za pancerz, użyj `calcite.equipment.set_count` i podaj różne sloty. Połącz premie za pomocą `Bonuses.offer` i prześlij je jednym wywołaniem `apply`. Jeśli serwer pominie funkcję zwrotną, możesz ponownie otrzymać migawkę początkową. Na podstawie takich migawek odtwarzaj stan bez przyznawania nagród. W tej funkcji zwrotnej dane gracza i slotów służą wyłącznie do podejmowania decyzji dotyczących wyposażenia. Niezwiązane z tym zapytania o moby zaplanuj osobno. Jeśli przedmioty korzystają ze wspólnej puli użyć, przechowuj po jednej instancji `calcite.item_cooldowns.Cooldowns` na gracza w regionie, który go obsługuje. Każda tabela mieści 64 grupy w trakcie odnowienia. Usuń ją po wylogowaniu gracza lub wyzerowaniu zegara.

Wartość `drink` oznacza efekty z `minecraft:potion_contents`. Wartość `consume` wskazuje wpisy `minecraft:apply_effects` w `minecraft:consumable.on_consume_effects`, gdy losowanie dla danej grupy zakończy się powodzeniem. Jeden przedmiot może wywołać oba rodzaje efektów. Anulowanie jednego efektu nie wpływa na resztę grupy. Efekty totemu są obsługiwane osobno. Wartość `consume` obejmuje też podejrzaną potrawkę i złowieszcze butelki. Nawet po anulowaniu efektu przedmiot zostaje zużyty.

Pole `flags` ma takie same bity jak `entity_add_effect`. Wartość 1 oznacza efekt otoczenia, 2 cząsteczki, a 4 ikonę. W przypadku efektu natychmiastowego nie możesz zmienić tego pola.

Zanim wydłużysz działanie dawki, odczytaj `current_duration`, `current_amplifier` i `current_flags`. Te trzy pola tylko do odczytu opisują aktywny efekt tego samego typu, bez ukrytych warstw. Gdy cel nie ma takiego efektu, brakuje wszystkich trzech pól. Czas trwania -1 oznacza działanie bez końca. Wszystkie dawki z jednej strzały z efektem widzą ten sam początkowy zestaw efektów.

Ustaw `duration` po uwzględnieniu standardowego skalowania w grze. Podaj dodatnią liczbę ticków lub `-1`, jeśli efekt ma trwać bez końca. W przypadku efektów `instant` możesz zmienić tylko `amplifier`. Sprzeciw pomija jedynie bieżącą dawkę. Gra obsługuje butelkę, chmurę i pozostałe cele jak zwykle. Aby całkowicie zapobiec wypiciu mikstury, najpierw anuluj `"item_consumed"`. Nadal obowiązują zwykłe zasady łączenia efektów i odporności. W przypadku strzał anulowanie nie wpływa na obrażenia i odrzut po trafieniu. Polecenia i widmowe strzały nie wywołują tego zdarzenia.

### Świat {#world}

| Zdarzenie | Można anulować | Pola |
| --- | --- | --- |
| `"chunk_load"` | Nie | `world`, `chunk`, `generated` |
| `"chunk_unload"` | Nie | `world`, `chunk` |
| `"terrain_result"` | Nie | `request`, `world`, `chunks` |
| `"structure_placed"` | Nie | `world`, `structure`, `pos`, `min`, `max`, `piece_count` |
| `"brew_start"` | Nie | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `ticks`* |
| `"brew"` | Tak | `world`, `pos`, `ingredient`, `bottles`, `recipes`, `results`*, `ticks` |
| `"block_form"` | Tak | `world`, `pos`, `state`, `result`* |
| `"block_physics"` | Tak | `world`, `pos`, `state`, `source` |
| `"redstone_change"` | Nie | `world`, `pos`, `old_power`, `new_power`* |
| `"piston_move"` | Tak | `world`, `pos`, `extending`, `blocks`, `destroyed`, `affected` |
| `"weather_change"` | Tak | `world`, `raining`*, `thundering`* |
| `"world_state_change"` | Nie | `world`, `what`, `cause`, `before`, `after` |
| `"game_rule_change"` | Nie | `rule`, `cause`, `before`, `after` |

Tylko instancja wtyczki, która wywołała [`terrain_request_batch`](worlds-and-blocks.md#looking-at-a-place-before-a-teleport), otrzyma `"terrain_result"` w późniejszym wywołaniu globalnym. Użyj `TerrainResult.read(e)` z modułu `calcite.terrain`. Porównaj `request` z zapisanym numerem. Uchwyt `world` może już być nieważny. Każdy `TerrainReport` na liście `chunks` zawiera `x`, `z`, numer ticka serwera w chwili sprawdzenia (`tick`) i `status`. Kolejność jest taka jak w żądaniu, wraz z powtórzeniami. `tick` to ten sam czas co `ctx.server_tick()`.

`ready` (`TerrainStatus.Ready`) oznacza, że w danym ticku teren był dostępny. `expired` (`TerrainStatus.Expired`) oznacza upływ czasu oczekiwania, a `closed` (`TerrainStatus.Closed`) zamknięcie świata. Nawet jeśli każdy wiersz ma stan `ready`, chunki mogły być dostępne w różnych chwilach. Sprawdź to ponownie przed użyciem. Raport nie utrzymuje chunka w pamięci ani nie gwarantuje, że chunk należy do twojego regionu lub że encje są gotowe. Późniejsze wersje mogą dodać kolejne stany, które przychodzą jako `TerrainStatus.Other`.

`"structure_placed"` występuje raz w regionie `pos`, gdy `/place structure` zakończy pracę we wszystkich chunkach. Odczytaj `calcite.structure_starts.StructurePlacement` za pomocą `StructurePlacement.read(e)`. Obszar od `min` do `max` włącznie obejmuje wszystkie części po umieszczeniu. Może zawierać luki i pomijać zmiany poza częściami. Błędy, niepełne umieszczenie, inne polecenia i naturalne generowanie nie wywołują zdarzenia. Polecenie nie zapisuje początku struktury.

Serwer wywołuje `"brew_start"` raz, gdy statyw alchemiczny zużywa jednostkę paliwa, aby rozpocząć warzenie nowej partii. Początkowa wartość `ticks` uwzględnia szybkość warzenia z danym paliwem. Ustaw ją na liczbę całkowitą od 1 do 32767, aby jednocześnie zmienić czas warzenia i wskazanie paska postępu. Wznowienie zapisanego procesu warzenia nie wywołuje ponownie zdarzenia rozpoczęcia. Przed `"brew"` statyw jeszcze raz sprawdza, które receptury faktycznie pasują.

Zdarzenie `"brew"` występuje raz w regionie statywu, gdy partia jest gotowa. Sprawdź ten sam slot w `bottles`, `recipes` i `results`. Ustaw cały tag złożony `results` w jednym wywołaniu. Nie możesz dodać wyników do pustych slotów ani do butelek, dla których receptura nie przewiduje wyniku. Odrzucenie zmiany pozostawia ostatnie prawidłowe wyniki bez zmian.

Jeśli anulujesz zdarzenie, wszystkie butelki i składnik pozostaną na miejscu i nie powstaną żadne pozostałości. Paliwo zostało już zużyte na warzenie. Statyw wstrzyma rozpoczynanie kolejnych partii i uzupełnianie paliwa do czasu zmiany butelki lub składnika, przeładowania receptur, ponownego załadowania statywu lub rezygnacji ostatniego subskrybenta. Sama zmiana paliwa nie wznawia warzenia.

Jeśli masz włączoną wtyczkę natywną lub Wasm o nazwie `kettle`, przed uruchomieniem serwera zapisz poniższy plik w `plugins/kettle/data/kettle/recipe/infusion.json`. Receptura wymaga dowolnej mikstury `minecraft:potion` i jednego odłamka ametystu. Gdy w slocie 0 znajduje się pasująca butelka, pole `recipes["0"]` otrzymuje identyfikator `kettle:infusion`.

```json
{
  "type": "minecraft:brewing",
  "input": { "item": "minecraft:potion" },
  "reagent": { "item": "minecraft:amethyst_shard" },
  "output": {
    "id": "minecraft:potion",
    "components": { "minecraft:potion_contents": { "potion": "minecraft:healing" } }
  }
}
```

Po edycji pliku wykonaj `/reload`. Jeśli przeładowanie się powiedzie, trwające warzenie zachowa swój licznik czasu, a przy zakończeniu statyw sprawdzi aktualną recepturę. Wstrzymany statyw może rozpocząć nową partię, jeśli składniki nadal pasują i jest paliwo. Przeładowanie nie zmienia zawartości gotowych butelek.

Zdarzenie `"block_form"` występuje w regionie bloku, gdy blok ma powstać samoistnie: bruk, obsydian, bazalt i kamień z lawy, kruchy lód, lód i warstwy śniegu z zimna oraz beton ze swojego proszku. Obsługa obciąża budżet na tick. Ustaw w `result` ID innego stanu bloku, aby zmienić to, co powstaje, na przykład na rudę w generatorze bruku. Dozwolony jest każdy stan oprócz cieczy, a przy twardnieniu proszku betonowego także oprócz proszku betonowego. Takie wartości kończą się błędem `bad_argument`. Anulowanie pozostawia blok bez zmian i bez syku, a serwer może zapytać ponownie przy następnej aktualizacji bloku. Odmowa chronionego obszaru jest sprawdzana najpierw i nie wywołuje zdarzenia. Nie wywołują go bloki stawiane przez gracza, moba, polecenie lub wtyczkę, a więc także Mroźny Piechur, śnieżne golemy ani proszek postawiony wprost w wodzie. Nie wywołują go też bloki, które serwer wykańcza podczas wczytywania chunka. O proszek przesunięty przez tłok serwer pyta przed jego postawieniem, więc `block_get` znajduje tam jeszcze poruszający się tłok.

Zdarzenie `"block_physics"` występuje w regionie reagującego bloku, zanim blok obsłuży zmianę u sąsiada. Obsługa obciąża budżet na tick. Pole `source` wskazuje pozycję, z której pochodzi powiadomienie, nawet jeśli przekazano je dalej. Anulowanie pomija tylko tę reakcję. Pierwotna zmiana i osobne aktualizacje kształtu bloku pozostają w mocy.

Zdarzenie `"redstone_change"` występuje w regionie pyłu redstone, zanim którykolwiek z dwóch algorytmów obliczania sygnału w przewodach zapisze zmianę mocy. Obsługa obciąża budżet na tick. Serwer ogranicza zmienioną wartość `new_power` do zakresu od 0 do 15. Zmiana wpływa na pył w dalszej części obwodu. Inne elementy obwodów redstone nie wywołują tego zdarzenia.

W obu zdarzeniach wtyczka z uprawnieniem `whole_world` ma dostęp do bloków i bytów we wszystkich światach oraz do danych NBT i ekwipunków graczy. Gdy byt wywoła zdarzenie w inny sposób niż za pomocą płytki naciskowej lub nici pułapki, dostęp do danych bytów może się ograniczać do graczy. Dzieje się tak na przykład wtedy, gdy strzała trafi w drewniany przycisk lub owca zje trawę. Wywołanie `entities_in_box` zwraca wtedy `wrong_phase`, próba odczytu innego bytu za pomocą uchwytu zwraca `stale_handle`, a w danych NBT graczy brakuje ich wierzchowców, pojazdów i pereł Endu.

Zdarzenie `"weather_change"` występuje w instancji globalnej i obciąża budżet serwera na tick. Poprzedza zmianę stanu deszczu lub burzy, niezależnie od tego, czy wynika ona z cyklu pogody, polecenia, ustawień świata zmienionych przez wtyczkę czy snu graczy. Anulowanie zachowuje poprzednie flagi. Naturalny cykl pogody nadal aktualizuje liczniki czasu i wykonuje te same losowania. Zmieniając `raining` lub `thundering`, decydujesz, jakie flagi zastosuje serwer. Sama zmiana liczników czasu nie wywołuje zdarzenia.

Polecenie `/weather` zmienia pogodę wspólną dla światów i podaje jej stan w świecie podstawowym. Jeśli anulujesz zdarzenie, polecenie zakończy się niepowodzeniem bez komunikatu o sukcesie, a `execute store success` zapisze `0`. Jeśli funkcja obsługi zamieni bezchmurną pogodę o określonym czasie trwania na deszcz lub burzę, nowa pogoda będzie trwała tyle, ile podano w poleceniu.

W API 1.23 dodano zdarzenia `"world_state_change"` i `"game_rule_change"`, które informują wtyczkę o już wprowadzonych zmianach. Serwer wywołuje `"world_state_change"`, gdy w danym świecie ktoś przestawi czas, zegar ruszy lub się zatrzyma albo zmieni się pogoda, poziom trudności, ustawienie PvP lub zasady pojawiania się mobów. Przyczyna zmiany nie ma znaczenia. Pole `what` zawiera stałą z prefiksem `WORLD_STATE_FIELD_` i określa, jak odczytać `before` i `after`. Pole `cause` zawiera stałą z prefiksem `STATE_CAUSE_` i wskazuje przyczynę zmiany. Może nią być polecenie, sen, cykl pogody, wtyczka, menu operatora, serwer zarządzania lub test gry. Jeśli polecenie obejmuje kilka światów, otrzymasz po jednym zdarzeniu dla każdego z nich.

Oba zdarzenia trafiają do instancji globalnej w najbliższym punkcie synchronizacji wtyczek, w kolejności wprowadzania zmian. Jeśli wtyczka wyczerpała budżet na tick, otrzyma powiadomienie w późniejszym ticku. Kolejne zmiany tej samej wartości w międzyczasie serwer łączy w jedno zdarzenie. Jeśli wartość wróciła do stanu początkowego, nie wysyła żadnego. Zwykły upływ czasu, ustawienie reguły na jej obecną wartość oraz załadowanie lub wyładowanie świata nie wywołują tych zdarzeń. Polecenie `/gamerule pvp false` wywołuje `"game_rule_change"` dla reguły oraz `"world_state_change"` dla każdego świata bez własnego ustawienia PvP. Funkcja obsługi może przywrócić poprzednią wartość. Wtyczka otrzyma wtedy kolejne zdarzenie jeden tick później.

Zdarzenie `"piston_move"` występuje w regionie tłoka przed jego wysunięciem lub cofnięciem. Lista `blocks` zawiera początkowe pozycje bloków, które tłok popchnąłby lub przyciągnął. Pomija bloki, które uległyby zniszczeniu. W API 1.5 dodano `destroyed` z listą bloków, które ruch by zniszczył, oraz `affected` z listą wszystkich pozycji, w których ruch spowodowałby zmianę. Na liście każda pozycja występuje tylko raz. Obejmuje ona tłok, jego głowicę, pozycje początkowe i końcowe każdego przesuwanego bloku oraz wszystkie niszczone bloki. Gdy lepki tłok się cofa, może się zdarzyć, że on sam lub inny tłok nadal wypycha w tym samym kierunku blok znajdujący się dwie pozycje przed cofającym się tłokiem. Wtedy `affected` zawiera też pozycję, w której ten blok się zatrzyma. Jeśli między zdarzeniem a ruchem zmieni się to, co tłok miał przyciągnąć, a ruch objąłby pozycję spoza `affected`, cofnie się tylko głowica. Lista nie obejmuje późniejszych zmian spowodowanych aktualizacjami bloków, na przykład odpadnięcia pochodni, która straciła podparcie. We wtyczce ochronnej sprawdzaj `affected`, aby tłok spoza chronionego obszaru nie mógł wepchnąć do niego bloku. Anulowanie zdarzenia zatrzymuje ruch.

### Serwer {#server}

| Zdarzenie | Można anulować | Pola |
| --- | --- | --- |
| `"player_initial_spawn"` | Tak | `player`, `uuid`, `name`, `first_join`, `world`*, `at`*, `reason`* |
| `"player_admission"` | Tak | `player`, `uuid`, `name`, `first_join`, `world`, `at`, `reason`* |
| `"tick_start"` | Nie | `tick` |
| `"experience_orb_rules"` | Nie | `merge_distance`*, `combine_values`*, `pickup_limit`*, `pickup_delay`* |
| `"tick_end"` | Nie | `tick` |
| `"player_break_result"` | Nie | `request`, `origin`, `op`, `pos`, `reason`, `check_failed`? |
| `"datapack_reload"` | Nie | |
| `"server_started"` | Nie | `game_port`? |
| `"server_stopping"` | Nie | |
| `"autosave"` | Nie | |
| `"plugin_enabled"` | Nie | `plugin` |
| `"plugin_broadcast"` | Tak | `plugin`, `message`*, `permission`, `players`, `excluded_recipients`*?, `console`* |
| `"plugin_disabled"` | Nie | `plugin`, `reason` |
| `"service_change"` | Nie | `plugin`, `name`, `version`, `reason` |

Oba zdarzenia działają w instancji globalnej, zanim gracz pojawi się na liście graczy online. Używaj `player` tylko do sprawdzania uprawnień. W `"player_initial_spawn"` wybierz bezpieczne miejsce za pomocą `world` i `at`, zanim serwer wczyta okoliczne chunki. Serwer sprawdza zakazy wejścia w nowym miejscu, ale nie sprawdza podłoża. W `"player_admission"` cel jest już ustalony. Sprawdź ponownie `server_players`, jeśli w trakcie konfiguracji ktoś mógł zająć ostatnie miejsce. Anulowanie któregokolwiek zdarzenia rozłącza gracza z komunikatem `reason`.

Te zdarzenia występują w instancji globalnej. Zdarzenie `"tick_end"` występuje też w każdym regionie. Funkcja z `GlobalCtx` otrzymuje jedno wywołanie na tick, z `RegionCtx` po jednym na każdy aktywny region, a z `u64` wszystkie wywołania.

Po fazie aktualizacji świata, a przed punktem synchronizacji, serwer wywołuje `"tick_end"` raz dla każdego aktywnego regionu. O kolejności decyduje najpierw wymiar, a potem identyfikator regionu. Na końcu następuje jedno wywołanie globalne. Bilety wymuszające aktualizacje w każdym ticku mogą utrzymywać aktywność regionu nawet bez graczy. Jeśli nie ma aktywnych regionów, następuje tylko wywołanie globalne. Gdy symulacja jest zamrożona, w kolejnych tickach może się powtarzać ten sam czas gry. Podczas przygotowywania świata oraz przerwy w pracy pustego serwera zdarzenie końca ticka nie występuje. Wszystkie wywołania dzielą między siebie pozostały budżet bieżącego ticka. Funkcja obsługi nie może zmienić `tick`, anulować zdarzenia ani wywołać go rekurencyjnie.

Od API 1.121 `ctx.server_ticking_worlds()` zwraca `true`, gdy serwer jest w trakcie ticku świata, także w usługach wywołanych w tym czasie. Może to być inny świat niż ten, którego dotyczy wywołanie. Liczą się też zamrożone ticki i światy bez graczy. W `tick_start` i `tick_end` zwraca `false`, podobnie zawsze wtedy, gdy pusty serwer jest wstrzymany. Nawet dla tego samego zdarzenia wynik może być różny, więc sprawdzaj go w każdym wywołaniu. Dla moba `entity_effect_tick` występuje w trakcie ticku świata, a dla gracza później, gdy serwer obsługuje połączenia. To, co dotyczy innego regionu, też wykonuje się później i widzi `false`. Odczyt nie wymaga uprawnień i nie zmienia dostępu do regionów.

Serwer wywołuje `"experience_orb_rules"` raz na tick w instancji globalnej, przed `"tick_start"`, a ustawienia dotyczą wszystkich światów. Cztery modyfikowalne pola zaczynają każdy tick od wartości z Vanilla. Wartość poza zakresem daje `bad_argument` i niczego nie zmienia. `merge_distance` określa, na ile bloków poza każdy bok swojej obwiedni kula szuka innych do połączenia (od 0 do 8, domyślnie 0,5). Szuka co 20 ticków, także przez ściany. Przy włączonym `combine_values` kule o dowolnych wartościach łączą się w jedną o wartości równej sumie, do 32 767 punktów doświadczenia. Naprawa i `"player_experience_gain"` widzą wtedy tę sumę jako jedną kulę. Gdy suma jest większa, nadal obowiązują zasady z Vanilla. `pickup_limit` określa, ile z dotykanych kul gracz zbiera naraz (od 1 do 1024, domyślnie 1). Każda kula w stosie liczy się osobno i osobno przechodzi przez Naprawę. `pickup_delay` to czas oczekiwania w tickach do następnego zebrania (od 0 do 20, domyślnie 2). Przy 0 gracz może zbierać z wielu stosów aż do limitu. Przy dłuższym czasie zbiera tylko z pierwszego stosu.

Zdarzenie `"server_started"` występuje raz po zakończeniu uruchamiania serwera. Przy zatrzymywaniu serwera, również z transferem graczy, serwer wywołuje `"server_stopping"` przed wyładowaniem wtyczek i końcowym zapisem. Podczas przekazywania sesji na gorąco, w fazie wstrzymania, w której można jeszcze cofnąć operację, serwer nie wywołuje `"server_stopping"`. Dla graczy obecnych na serwerze w chwili jego zatrzymania zdarzenie `"player_quit"` nie wystąpi, niezależnie od tego, czy nastąpi transfer. Zapisuj więc ich dane również w `"server_stopping"` lub `on_unload`. Podczas obsługi `"server_stopping"` wtyczka może odczytać bloki, ostatnie wiersze swoich edycji i ostatnie obserwowane zmiany, ale edycja dodana wtedy do kolejki nigdy się nie rozpocznie. Oba zdarzenia dotyczące uruchamiania i zatrzymywania serwera trafiają do instancji globalnej. Każda funkcja obsługi ma na wykonanie 5 sekund, tak jak `on_load`. Pole `game_port` wskazuje port, z którym łączą się klienci Java Edition. Jest obecne tylko wtedy, gdy serwer korzysta z lokalnego dostawcy tożsamości i zna numer portu.

Serwer wywołuje `"chunk_load"`, gdy chunk przypisany do regionu po raz pierwszy zostanie w pełni załadowany. Pole `generated` ma wartość true dla nowo wygenerowanego terenu i false dla chunka odczytanego z dysku. Serwer wywołuje `"chunk_unload"`, tuż przed usunięciem z pamięci chunka, który wcześniej był w pełni załadowany. Dotyczy to tylko trwającej gry. Sama utrata statusu pełnego załadowania ani zatrzymanie serwera nie wywołują tego zdarzenia. Obie funkcje obsługi otrzymują `world` i `chunk`, mogą sprawdzać zawartość chunka podczas wywołania zwrotnego i korzystają z budżetu jego regionu na tick. Chunki nieprzypisane do regionu (`GLOBAL`) nie wywołują żadnego z tych zdarzeń. Bez subskrybentów przetwarzanie chunków przebiega bez zmian. Podczas odtwarzania nagrań funkcje zwrotne są wywoływane w zarejestrowanej kolejności. W obu możesz wyszukiwać graczy, ale większość innych wywołań dotyczących gracza kończy się błędem `out_of_region`, nawet jeśli stoi on w regionie tego chunka.

Chunki załadowane przed pierwszym przypisaniem do regionów nie wywołują `chunk_load`. Dotyczy to również chunków z zapisanym wymuszeniem ładowania. Uchwyt `chunk` ze zdarzenia jest ważny tylko podczas danego wywołania zwrotnego. Uchwyty zwrócone przez `chunk_at` zachowują ważność między wywołaniami. Podczas `chunk_unload` nadal możesz odczytać dane wyładowywanego chunka, ale próba zapisu zwróci `not_found`.

Serwer wywołuje `"autosave"` przed zaplanowanym zapisem oraz wtedy, gdy wstrzymuje pracę z powodu braku graczy. Ręczny zapis i zatrzymanie serwera nie wywołują tego zdarzenia. Rekordy zapisane z uprawnieniem `persistence` zostaną uwzględnione w tym samym zapisie. Zdarzenie `"datapack_reload"` następuje po udanym wykonaniu `/reload` lub pomyślnej zmianie wyboru paczek danych. Oba zdarzenia są globalnymi powiadomieniami bez danych. Ich funkcje obsługi mogą wyszukiwać światy i graczy oraz korzystają ze wspólnego budżetu bieżącego ticka. Żadnego z tych zdarzeń nie możesz anulować.

Wtyczka otrzymuje `"plugin_enabled"` dla innych wtyczek, które zakończą ładowanie po niej. Globalna funkcja obsługi otrzymuje identyfikator wtyczki w polu `plugin`. Wcześniejsze powiadomienia nie są wysyłane ponownie. Zadeklaruj wymagane zależności w manifeście. Jeśli wtyczka, od której zależysz, udostępnia usługę, podczas ładowania użyj [`service_lookup`](services.md) z uprawnieniem `messaging`, aby sprawdzić dostępność potrzebnej wersji.

Po zatwierdzeniu przeładowania serwer wysyła `"plugin_disabled"` z polem `reason` ustawionym na `reload`, a następnie `"plugin_enabled"`. Jeśli odrzuci próbę załadowania lub zastąpienia wtyczki, nie wyśle powiadomienia o włączeniu ani przeładowaniu. Gdy wtyczka zostanie wyłączona z powodu błędu, obserwatorzy otrzymają `budget` przy przekroczeniu limitu czasu lub paliwa, a `faults` w przypadku paniki lub zwrócenia statusu błędu. Host dostarcza te powiadomienia poza wywołaniem, które zakończyło się błędem, w następnym ticku lub przed przeładowaniem albo zatrzymaniem serwera. Błąd u odbiorcy zgłosi dopiero po zakończeniu obsługi bieżącego powiadomienia. Przy ostatecznym zatrzymaniu serwer wyładowuje wtyczki w odwrotnej kolejności i wysyła `unload` wyłącznie do nadal działających odbiorców. Podczas przekazywania sesji, które można jeszcze cofnąć, nie wysyła powiadomień o wyładowaniu.

Wtyczka z uprawnieniami `events` i `messaging` otrzymuje `"service_change"` raz na usługę, w kolejności eksportowania, po odpowiednim powiadomieniu o wtyczce. Otrzymuje jedynie zmiany innych wtyczek po rozpoczęciu subskrypcji. `export` oznacza rejestrację, a pozostałe powody wyrejestrowanie. Po udanym przeładowaniu najpierw pojawiają się stare eksporty z powodem `reload`, a potem nowe z powodem `export`, nawet gdy uchwyt zostaje zachowany. Nieudana wymiana nie wysyła powiadomień. Jeśli słuchaczowi zabraknie czasu, w następnym ticku serwer ponowi wywołania tylko dla pominiętych priorytetów, zanim zgłosi nowsze zmiany. Przy wyłączaniu serwera usługa jest już niedostępna, gdy dociera powiadomienie `unload`.

Obecnie wywoływane: `"anvil_prepare"`, `"autosave"`, `"block_break"`, `"block_break_check"`, `"block_break_committed"`, `"block_form"`, `"block_physics"`, `"block_place"`, `"block_placed"`, `"brew"`, `"brew_start"`, `"chunk_load"`, `"chunk_unload"`, `"command_preprocess"`, `"configuration_start"`, `"container_close"`, `"container_open"`, `"craft_item"`, `"datapack_reload"`, `"dragon_cloud"`, `"effect_apply"`, `"enchanting_apply"`, `"enchanting_prepare"`, `"entity_breed"`, `"entity_construct"`, `"entity_convert"`, `"entity_damage"`, `"entity_death"`, `"entity_effect_tick"`, `"entity_equip"`, `"entity_heal"`, `"entity_land"`, `"entity_leash"`, `"mob_block_contact"`, `"entity_remove"`, `"entity_shear"`, `"entity_spawn"`, `"entity_tame"`, `"entity_target"`, `"entity_unleash"`, `"experience_orb_rules"`, `"explosion"`, `"falling_block_land"`, `"fishing_hook_progress"`, `"fishing_hook_state"`, `"game_rule_change"`, `"grindstone_prepare"`, `"hot_restart_adopt"`, `"inventory_click"`, `"item_consumed"`, `"item_damage"`, `"item_drop"`, `"item_mend"`, `"item_pickup"`, `"item_pickup_committed"`, `"jukebox_playlist_advance"`, `"mob_block_contact"`, `"mob_item_damage"`, `"phantom_spawn"`, `"piston_committed"`, `"piston_move"`, `"player_action"`, `"player_advancement_awarded"`, `"player_advancement_criterion"`, `"player_attack_block"`, `"player_attack_entity"`, `"player_bed_enter"`, `"player_bed_leave"`, `"player_block_contact"`, `"player_book_edit"`, `"player_boxes_changed"`, `"player_break_check"`, `"player_break_result"`, `"player_change_server"`, `"player_change_world"`, `"player_chat"`, `"player_client_tick_end"`, `"player_crafted"`, `"player_custom_click"`, `"player_death"`, `"player_drop_result"`, `"player_effect_removed"`, `"player_equipment_changed"`, `"player_experience_gain"`, `"player_game_mode_change"`, `"player_interact_block"`, `"player_interact_entity"`, `"player_item_wear"`, `"player_admission"`, `"player_initial_spawn"`, `"player_join"`, `"player_kick"`, `"player_level_change"`, `"player_login"`, `"player_mined"`, `"player_move"`, `"player_move_block"`, `"player_natural_spawning"`, `"player_profile_result"`, `"player_quit"`, `"player_respawn"`, `"player_sign_change"`, `"player_sign_command"`, `"player_slot_change"`, `"player_spin_contact"`, `"player_station_take"`, `"player_swing"`, `"player_teleport"`, `"player_teleport_result"`, `"player_trade"`, `"player_transfer"`, `"player_use_item"`, `"plugin_broadcast"`, `"plugin_disabled"`, `"plugin_enabled"`, `"portal_exit"`, `"portal_use"`, `"pre_auth"`, `"projectile_enter_liquid"`, `"projectile_fired"`, `"projectile_hit"`, `"projectile_launch"`, `"projectile_prepare"`, `"recipe_book_place"`, `"redstone_change"`, `"resource_pack_status"`, `"server_started"`, `"server_stopping"`, `"service_change"`, `"sulfur_cube_swallow"`, `"sulfur_launch"`, `"smithing_prepare"`, `"status_ping"`, `"structure_placed"`, `"tab_complete"`, `"terrain_result"`, `"thrown_egg_hatch"`, `"tick_end"`, `"tick_start"`, `"virtual_interact"`, `"virtual_menu"`, `"weather_change"`, `"world_restore_result"`, `"world_state_change"`.
