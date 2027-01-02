---
title: Surowe pakiety i klienci z modami
description: Przechwytywanie pakietów wysyłanych i odbieranych przez klienta, kanały własnych danych, zadania konfiguracyjne i mapowanie identyfikatorów rejestrów dla klientów z modami.
---

# Surowe pakiety i klienci z modami

Te wywołania pozwalają obsługiwać połączenie klienta przed rozpoczęciem ticka i poza nim. Obejmują pakiety wysyłane i odbierane przez klienta, własne dane, zadania konfiguracyjne wykonywane przed dołączeniem gracza oraz identyfikatory wysyłane do klienta. Serwerowe wersje modów klienckich korzystają z nich, aby wykryć mod, sprawdzić jego wersję i zsynchronizować rejestry. Wywołania operujące na surowych pakietach rozpoznają je po numerach z konkretnej wersji protokołu, co wiąże wtyczkę z tą wersją. Jeśli niczego nie zarejestrujesz, obsługa sieci działa dokładnie tak jak w grze bez modyfikacji.

## Przykład {#example}

Klient zgłaszający `hello_mod:version` musi odesłać bajt wersji serwera tym samym kanałem. Pozostali mogą dołączyć od razu.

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

Wtyczka prosi o uprawnienie `modded_clients` w pliku `plugin.toml`. Jeśli obowiązuje ustawienie `require-trusted-plugins=true`, operator musi jej dodatkowo przyznać to uprawnienie w pliku `plugins/capabilities.toml`.

Przekaż oryginalne bajty z `Part.part_call` do `NetPayload.from_input(ctx, data)` lub odczytaj je z hosta za pomocą `NetPayload.read(ctx)`. Te same bajty mogą oznaczać listę kanałów lub odpowiedź. Używaj `current_connection()` tylko w trakcie wywołania sieciowego.

## Zakres sieciowy {#the-net-scope}

Wywołania dotyczące pakietów, zadań konfiguracyjnych i własnych danych działają w zakresie sieciowym z kontekstem `NetCtx`. Wykonuje je wątek sieciowy podczas obsługi połączenia. Są poza wszystkimi regionami. Jeśli dokumentacja wywołania nie wymienia zakresu sieciowego, wywołanie kończy się błędem `wrong_scope`. Dotyczy to między innymi wszystkich operacji na blokach i ekwipunku. Możesz wyszukiwać graczy spośród tych, którzy byli online na początku ticka.

Wywołanie dotyczące pakietu we wtyczce z uprawnieniem `whole_world` może też odczytywać byty ze wszystkich światów: `entity_by_uuid`, `entity_snapshot`, `entity_world`, `entity_body`, `entity_attribute`, `entity_nbt_read`, `player_entity`, `world_entities` oraz `entity_act` z `get_data`, `get_state` lub `get_synced`. W każdej innej wtyczce kończą się one błędem `wrong_scope`. Wywołanie odczytuje byt w stanie z chwili wywołania, ale migawka gracza pochodzi z początku ticka. Nie może niczego zmienić. Aby każdy byt był wtedy na swoim miejscu, pakiet wysyłany przez serwer w stanie gry, który przechwytuje taka wtyczka, czeka, aż serwer następnym razem opróżni bufory połączeń, jeszcze w tym samym ticku. Wszystko, co później jest wysyłane do tego połączenia, czeka za nim. Od utworzenia pakietu byt mógł się zmienić lub zniknąć.

W wywołaniu sieciowym uchwyt `Connection { raw: 0x0900000000000000 }` wskazuje połączenie, którego dotyczy wywołanie. Możesz też użyć aktualnego uchwytu tego połączenia. Próba użycia innego połączenia kończy się błędem `stale_handle`.

W trakcie wywołania Calcite gromadzi podmiany, dane do wysłania, informacje o zakończonych zadaniach i mapowania identyfikatorów. Stosuje je do połączenia po powrocie z wywołania. Jeśli wywołanie zwróci ujemny kod stanu lub zakończy się awarią, Calcite pomija wszystkie te zmiany, a w przypadku zadania konfiguracyjnego odrzuca połączenie klienta.

Każdy pakiet wysłany przez klienta powoduje wywołanie sieciowe. Czas wywołania obciąża budżet wtyczki na obsługę klientów. Calcite liczy przekroczenie czasu jako awarię tylko wtedy, gdy samo to wywołanie przekroczy cały budżet wtyczki na tick. Czas wywołania wlicza się też do limitu danego klienta w tym ticku. Po przekroczeniu limitu kolejne pakiety klienta czekają w kolejności wysłania na późniejszy tick. Więcej informacji znajdziesz w sekcji [Nadmiar żądań](events.md#floods). Wywołania dotyczące pakietów wysyłanych przez serwer mają osobny [budżet](#budget).

## Uprawnienia i funkcje {#capabilities-and-features}

| Wywołania | Uprawnienie | Funkcja |
| --- | --- | --- |
| `packet_intercept`, `packet_intercept_for`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace` | `raw_packets` | `raw_packets` |
| `channel_register`, `channel_open`, `channel_close`, `player_send_payload`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`, `custom_payload_channel`, `net_payload_kind`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `player_reconfigure` | `player_admin`, `modded_clients` | `modded_clients` |

Wywołanie `connection_player` nie wymaga uprawnień. W [dokumentacji API](api/net.md) znajdziesz wymagane uprawnienia dla poszczególnych operacji na połączeniach i ramkach, z których korzysta translator protokołu.

Przy ustawieniu `require-trusted-plugins=true` sama prośba wtyczki nie wystarczy do uzyskania któregokolwiek z tych uprawnień. Bez wymaganego uprawnienia wywołanie kończy się błędem `missing_capability`. Host udostępnia funkcję `raw_packets` tylko wtyczkom, które w pliku `plugin.toml` wymieniają obsługiwane wersje protokołu. Bez tej listy próby operowania na surowych pakietach kończą się błędem `unsupported`.

## Identyfikatory pakietów i wersje protokołu {#packet-ids-and-protocol-versions}

Identyfikator pakietu to jego numer na liście pakietów dla danego stanu protokołu. Numeracja zmienia się między wersjami Minecrafta, więc ten sam identyfikator może w innej wersji oznaczać inny pakiet. Calcite używa protokołu 779 z Minecrafta 26.4.1. Wtyczka, która odczytuje, zastępuje lub tworzy pakiety, podaje listę obsługiwanych wersji protokołu.

```toml
protocol = [779]
```

Host sprawdza listę podczas ładowania. Jeśli brakuje na niej wersji 779, odmawia załadowania wtyczki. Wtyczkę bez listy ładuje, ale nie udostępnia jej funkcji `raw_packets`. Kanały, zadania konfiguracyjne i mapowania rejestrów korzystają z identyfikatorów z przestrzenią nazw, więc nie wymagają listy `protocol` i działają w różnych wersjach.

## Przechwytywanie pakietów {#intercepting-packets}

Wywołanie `packet_intercept(state, direction, packet, priority)` podczas ładowania wtyczki rejestruje subskrypcję jednego typu pakietu w jednym stanie protokołu. Może to być pakiet uzgadniania połączenia (`PROTOCOL_STATE_HANDSHAKE` i pakiet 0, którego identyfikator jest taki sam w każdej wersji) albo pakiet wysyłany lub odbierany przez klienta w stanie statusu, konfiguracji lub gry. Podaj identyfikator pakietu z używanej wersji protokołu. W stanie logowania, w którym odbywa się uwierzytelnianie, wywołanie zwraca błąd `unsupported`. Pakiety wychodzące opisano w sekcji [Pakiety wysyłane przez serwer](#packets-the-server-sends). Obsługę części pakietów od klienta Calcite zastrzega dla siebie.

| Pakiety | Zasady przechwytywania |
| --- | --- |
| `finish_configuration` podczas konfiguracji i `configuration_acknowledged` w grze | Próba przechwycenia kończy się błędem `denied`. Pakiety te zmieniają stan klienta, a wraz z nim sposób odczytywania kolejnych danych od klienta. |
| `keep_alive` i `pong` podczas konfiguracji i w grze oraz `ping_request` w stanie statusu i w grze | Przechwytywanie działa tylko z priorytetem `PRIORITY_OBSERVE`. Każdy inny priorytet powoduje błąd `denied`. Serwer używa tych pakietów do pomiaru czasu odpowiedzi. |

Każdy pakiet od klienta trafia do wszystkich funkcji przechwytujących pakiety danego typu. Każda z nich otrzymuje w zakresie sieciowym wywołanie `CALL_KIND_PACKET`, którego celem jest subskrypcja. Wątek sieciowy wykonuje je przed odczytaniem pakietu przez Calcite, w kolejności wysyłania pakietów przez klienta, niezależnie od liczby wątków obsługujących regiony. O kolejności funkcji decyduje najpierw priorytet, a następnie kolejność ładowania wtyczek. Każda funkcja widzi pakiet w postaci pozostawionej przez poprzednią. Anulowanie odrzuca pakiet. Calcite go nie odczyta, a kolejne funkcje go nie zobaczą. Funkcja z priorytetem `PRIORITY_OBSERVE` może tylko odczytać pakiet. Dane wysyłane przez funkcję trafiają do sieci po jej zakończeniu, zanim Calcite odpowie na pakiet.

Po podmianie pakietu od klienta Calcite musi móc odczytać dokładnie jeden pakiet tego samego typu. W przeciwnym razie ignoruje podmianę i przekazuje pakiet dalej bez zmian. Serwer zapisuje w dzienniku pierwszy taki przypadek dla każdej funkcji przechwytującej. Pakiet w stanie gry, którego Calcite jeszcze nie odczytuje, może mieć dowolną treść.

Podmienione pakiety w stanie gry przechodzą też zwykłą weryfikację przez kodek danego pakietu. Obejmuje ona między innymi kliknięcia w kontenerach i stosy przedmiotów w ekwipunku w trybie kreatywnym. Kolejne funkcje przechwytujące widzą ostatnią zaakceptowaną treść.

Po przechwyceniu pakietu uzgadniania połączenia Calcite dzieli nazwę hosta w miejscach występowania bajtów NUL. Tam klienci Forge i NeoForge dodają znaczniki takie jak `FML3`. Calcite usuwa też właściwości połączenia, które od wersji 26.4 klienci umieszczają po znaku `?`. Wywołanie `connection_info` zwraca pozostałą część jako `host`, a host wpisany przez gracza jako `typed_host`. Wywołanie `packet_read` zwraca nazwę hosta w postaci wysłanej przez klienta. Klient może podać dowolną nazwę, więc nie decyduj na jej podstawie, kto może dołączyć do gry. Mechanizm przekazywania danych w trybie modern w Velocity działa później, podczas logowania. Te wywołania nie mają na niego wpływu.

Podobnie jak inne wywołania sieciowe dotyczące klienta, przechwytywanie jego pakietów obciąża budżet wtyczki na obsługę klientów. Czas przechwytywania wlicza się do limitu danego klienta w tym ticku. Jeśli funkcja działa zbyt długo, kolejne pakiety tego klienta czekają na późniejszy tick w kolejności wysłania. Nie wpływa to na pakiety innych klientów.

Jeśli wtyczka przechwytuje pakiety uzgadniania połączenia, Calcite uruchamia łańcuch funkcji przechwytujących dla najwyżej 16 takich pakietów na tick gry, łącznie dla wszystkich połączeń. Po osiągnięciu limitu pozostałe pakiety uzgadniania i następujące po nich pakiety muszą poczekać. W kolejnych tickach Calcite obsługuje oczekujące pakiety uzgadniania w kolejności przyjmowania połączeń. Gdy żadna wtyczka nie przechwytuje tych pakietów, limit nie obowiązuje.

Aby wybrać wirtualny host, użyj `calcite.handshake` podczas przechwytywania pakietu uzgadniania połączenia z uprawnieniem `raw_packets` i ustaloną odpowiednią wersją protokołu. `server_hostname(ctx)` odczytuje nazwę przed zapytaniem lub pierwszym znacznikiem. `set_server_hostname(ctx, name)` zmienia tylko tę nazwę, zachowując zapytanie, znaczniki, protokół, port i cel połączenia. Adres klienta, jego tożsamość i sesja pozostają bez zmian. Obserwatorzy nie mogą zmieniać nazwy.

`server_hostname` zwraca adres, z którym połączył się klient. Jeśli domena ma rekord SRV, jest to cel tego rekordu, a nazwę wpisaną przez gracza podaje `typed_host` z `connection_info`. Zmiana nazwy nie zmienia `typed_host`. Wielkość liter i kropka na końcu są takie, jakie wysłał klient, więc pomijaj obie przy porównywaniu. `set_server_hostname` wychodzi od pakietu uzgadniania w postaci, w jakiej otrzymało go wywołanie, i zastępuje wcześniejsze `handshake_replace` z tego samego wywołania.

Nazwa nie może być pusta i może zawierać tylko litery i liczby Unicode oraz `.`, `-` lub `_`. Całe pole wraz z istniejącym przyrostkiem może mieć najwyżej 1024 jednostki kodowe UTF-16. Nieprawidłowa nowa nazwa powoduje zwrócenie `bad_argument`, a błędny format pakietu uzgadniania połączenia zwraca `bad_layout`.

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `packet_intercept(state, direction, packet, priority)` | Podczas ładowania rejestruje i zwraca subskrypcję danego typu pakietu. | `unsupported` przy logowaniu. `bad_argument` przy nieprawidłowym stanie lub kierunku, identyfikatorze poza zakresem pakietów dla tego stanu i kierunku albo priorytecie wyższym niż `PRIORITY_OBSERVE`. `denied` dla pakietów wymienionych powyżej oraz pakietów serwera [zastrzeżonych dla Calcite](#what-an-interception-may-change). `wrong_phase` po załadowaniu wtyczki. |
| `packet_intercept_for(subscription, connection, on)` | Włącza lub wyłącza przechwytywanie pakietów serwera dla jednego połączenia. Wartość 0 w argumencie `connection` stosuje ustawienie do wszystkich połączeń i usuwa ustawienia indywidualne. Podczas ładowania można zmienić ustawienie tylko dla wszystkich połączeń naraz. | `bad_handle`, jeśli subskrypcja nie dotyczy przechwytywania pakietów serwera przez tę wtyczkę lub klucz nie jest uchwytem połączenia. `stale_handle` przy wskazaniu pojedynczego połączenia podczas ładowania, innego połączenia w wywołaniu sieciowym lub, z regionu albo instancji globalnej, połączenia nienależącego do gracza online. `wrong_phase` w wywołaniu dostawcy AI mobów. |
| `handshake_read()` | Zwraca treść pakietu uzgadniania bez długości i identyfikatora. Zawiera ona wersję protokołu, nazwę hosta, port i cel połączenia w postaci wysłanej przez klienta lub pozostawionej przez ostatnią funkcję przechwytującą. | `wrong_phase` poza wywołaniem obsługującym pakiet uzgadniania. |
| `handshake_replace(data)` | Zastępuje treść pakietu uzgadniania, podobnie jak przy przekazywaniu połączenia przez serwer proxy. Calcite ignoruje treść, której nie da się odczytać jako dokładnie jednego pakietu uzgadniania, oraz każdą podmianę z priorytetem `PRIORITY_OBSERVE`. | `wrong_phase` poza wywołaniem obsługującym pakiet uzgadniania. `budget_exceeded`, gdy zmiany zakolejkowane w tym wywołaniu przekroczą 8 MiB. |
| `packet_read()` | Zwraca treść przechwyconego pakietu bez długości i identyfikatora, w postaci wysłanej przez klienta, przygotowanej przez Calcite lub pozostawionej przez ostatnią funkcję przechwytującą. | `wrong_phase` poza wywołaniem obsługującym pakiet. |
| `packet_replace(data)` | Zastępuje treść przechwyconego pakietu. W przypadku pakietu od klienta Calcite ignoruje treść, której nie da się odczytać jako dokładnie jednego pakietu tego samego typu. Ignoruje też każdą podmianę z priorytetem `PRIORITY_OBSERVE`. | `wrong_phase` poza wywołaniem obsługującym pakiet. `budget_exceeded`, gdy zmiany zakolejkowane w tym wywołaniu przekroczą 8 MiB. Dla pakietów serwera także `bad_argument`, gdy treść przekracza 1 MiB, oraz `denied`, gdy [podmiana jest niedozwolona](#what-an-interception-may-change). |
| `packet_cancel()` | Odrzuca przechwycony pakiet. Nie ma skutku przy priorytecie `PRIORITY_OBSERVE`. | `wrong_phase` poza wywołaniem obsługującym pakiet. `denied` dla pakietu uzgadniania i pakietów serwera, których [nie wolno odrzucić](#what-an-interception-may-change). |
| `packet_send(connection, state, packet, data)` | Wysyła pakiet utworzony przez wtyczkę. Zobacz [Wysyłanie pakietów](#sending-packets). | Zobacz poniżej. |

## Pakiety wysyłane przez serwer {#packets-the-server-sends}

Funkcja przechwytująca pakiety serwera widzi każdy pakiet danego typu, który Calcite wysyła przez połączenie w stanie statusu, konfiguracji lub gry. Dotyczy to odpowiedzi, danych świata i jego chunków, bytów, wirtualnych bloków oraz danych, które Calcite wysyła ponownie po ukryciu lub pokazaniu czegoś. Przechwytywanie omijają tylko pakiety wysyłane bezpośrednio przez wtyczkę za pomocą `packet_send` lub `custom_payload_send`.

Każdy pakiet trafia do wszystkich funkcji przechwytujących dany typ pakietu, które są włączone dla tego połączenia. Każda z nich otrzymuje w zakresie sieciowym połączenia wywołanie `CALL_KIND_PACKET`, którego celem jest subskrypcja. Wątek sieciowy wykonuje je podczas wysyłania pakietów w kolejności, w jakiej Calcite wysyła je przez dane połączenie, niezależnie od liczby wątków obsługujących regiony. O kolejności funkcji decyduje najpierw priorytet, a następnie kolejność ładowania wtyczek. Każda funkcja widzi pakiet w postaci pozostawionej przez poprzednią. Anulowanie odrzuca pakiet, więc kolejne funkcje go nie zobaczą. Funkcja z priorytetem `PRIORITY_OBSERVE` może tylko odczytać pakiet. Dane wysyłane przez funkcję trafiają do sieci zaraz po pakiecie lub zamiast niego, jeśli funkcja go odrzuciła. Jeśli w chwili wysyłania trwa wywołanie wtyczki, pakiet czeka na jego zakończenie, a wszystko, co później jest wysyłane do tego połączenia, czeka za nim.

Najpierw Calcite nanosi na pakiet wirtualne bloki wtyczek, następnie uruchamia funkcje przechwytujące, a dopiero potem wstawia identyfikatory klienta zgodnie z [mapowaniem rejestrów](#registry-remapping) dla połączenia. Dlatego funkcje przechwytujące odczytują i zapisują identyfikatory serwera. Calcite wysyła podmienioną treść o rozmiarze do 1 MiB w podanej postaci. Nie odczytuje jej, więc jeśli klient nie zdoła jej odczytać, połączenie zostanie zerwane, tak jak przy `packet_send`. Jeśli w połączeniu z mapowaniem rejestrów mechanizm mapowania nie zdoła odczytać nowej treści, Calcite wyśle pakiet w postaci sprzed podmiany. Serwer zapisuje w dzienniku pierwszy taki przypadek dla każdej funkcji przechwytującej.

W trzech przypadkach pakiet już w chwili przechwycenia zawiera identyfikatory klienta. Są to cząsteczki i dźwięk w `explode`, stan bloku w `add_entity` dla spadającego bloku oraz identyfikatory zaklęć i efektów magicznej latarni w `container_set_data`. Przy podmianie tych pól używaj identyfikatorów klienta.

Początkowo każda funkcja przechwytująca pakiety serwera jest włączona dla wszystkich połączeń. Za pomocą `packet_intercept_for` możesz ją wyłączyć lub włączyć dla wszystkich połączeń albo dla jednego z nich. Dzięki temu wtyczka może przechwytywać tylko potrzebne połączenia. Zmiana wprowadzona w wywołaniu sieciowym dotyczy pakietów wysyłanych po jego zakończeniu. Zmiana wprowadzona w [zakresie serwera](calling-the-host.md) dotyczy tego, co w kolejności wywołania zostanie wysłane po niej. Zmiana wprowadzona z regionu lub instancji globalnej obowiązuje od początku następnego ticka. Po przeładowaniu wtyczki dla wszystkich połączeń obowiązują ustawienia przechwytywania określone podczas ładowania nowej wersji.

Calcite przygotowuje chunki z wyprzedzeniem w innych wątkach. Jeśli dla połączenia włączono przechwytywanie `level_chunk_with_light`, chunki dla niego przygotowuje wątek sieciowy dopiero w chwili wysyłania. Zwiększa to koszt ich wysyłki.

### Co można zmienić w przechwyconym pakiecie {#what-an-interception-may-change}

Calcite zastrzega dla siebie obsługę niektórych pakietów serwera. W innych wymaga zachowania pól, z których korzystają zarówno Calcite, jak i klient.

| Pakiety | Zasady przechwytywania |
| --- | --- |
| W grze `bundle_delimiter`, `start_configuration`, `chunk_batch_start` i `chunk_batch_finished`, a podczas konfiguracji `finish_configuration` | Wywołanie `packet_intercept` kończy się błędem `denied`. Te pakiety wyznaczają granice grup pakietów lub zmieniają stan klienta. |
| W stanie statusu `pong_response`. Podczas konfiguracji `keep_alive`, `ping`, `registry_data`, `update_tags` i `update_enabled_features`. W grze `keep_alive`, `ping`, `pong_response`, `respawn`, `player_position`, `set_chunk_cache_center`, `set_chunk_cache_radius`, `forget_level_chunk`, `block_changed_ack`, `set_held_slot`, `player_abilities`, `set_camera`, `commands`, `update_tags`, `game_event`, `mount_screen_open`, `container_close`, `open_sign_editor`, `set_passengers` i `move_vehicle` | Dozwolony jest tylko priorytet `PRIORITY_OBSERVE`. Przy innym priorytecie `packet_intercept` zwraca błąd `denied`. Serwer za pomocą tych pakietów mierzy czas odpowiedzi, czeka na odpowiedź klienta lub zachowuje kopię przekazanych mu danych. Odrzucenie lub zmiana pakietu mogłyby zaburzyć synchronizację świata i wymiaru, pozycji gracza, widoku, wybranego slotu, umiejętności i kamery, potwierdzeń zmian bloków, drzewa poleceń, ekranów Calcite i pojazdu. Rejestry, tagi i włączone funkcje określają sposób odczytywania przez klienta wszystkich kolejnych identyfikatorów rejestrów. |
| Podczas konfiguracji `select_known_packs` i `code_of_conduct`. W grze `set_cursor_item`, `player_info_update`, `set_time`, `map_item_data`, `set_health`, `set_experience`, `container_set_data`, `player_rotation` i `player_look_at` | Wywołanie `packet_cancel` zwraca błąd `denied`. Serwer czeka na odpowiedź klienta lub zachowuje przesłane mu dane. |
| `login` w grze | Nie można go anulować, a pakiet zastępczy zachowuje ID bytu gracza, listę światów w dowolnej kolejności, typ i ID świata, w którym jest gracz, oraz jego obecny i poprzedni tryb gry. |
| `player_chat` w grze | Anulowana wiadomość liczy się jako nigdy niewysłana do tego klienta. Pakiet zastępczy zachowuje to, co jest podpisane i liczone: miejsce wiadomości, nadawcę, podpis, tekst, czas, sól i ostatnio widziane podpisy. Mogą się zmienić treść pokazywana zamiast tekstu, maska filtra i typ czatu. |
| W grze `level_chunk_with_light` | Nie można odrzucić pakietu. Przy podmianie zachowaj współrzędne chunka, które serwer oznacza jako wysłane. |
| Podczas konfiguracji `resource_pack_push` | Nie można odrzucić pakietu. Przy podmianie zachowaj UUID paczki, który klient odsyła w odpowiedzi. |
| W grze `open_screen` i `container_set_content` | Nie można odrzucić pakietu. Przy podmianie zachowaj dwa pierwsze pola, czyli identyfikator kontenera oraz typ menu lub identyfikator stanu. Klient odsyła je przy każdym kliknięciu. |
| W grze `container_set_slot` | Nie można odrzucić pakietu. Przy podmianie zachowaj identyfikator kontenera, identyfikator stanu i slot. |
| W grze `set_player_inventory` i `player_combat_kill` | Nie można odrzucić pakietu. Przy podmianie zachowaj odpowiednio slot lub identyfikator bytu gracza. |
| W grze `boss_event` | Nie można odrzucić pakietu. Przy podmianie zachowaj UUID paska i rodzaj operacji. |
| W grze `set_player_team` i `set_objective` | Nie można odrzucić pakietu. Przy podmianie zachowaj nazwę i metodę. |
| W grze `add_entity` | Przy podmianie zachowaj identyfikator bytu, jego UUID i typ. |
| W grze `merchant_offers`, `update_recipes`, `recipe_book_add` i `recipe_book_remove` | Wywołanie `packet_replace` zwraca błąd `denied`. Klient podaje w odpowiedzi pozycje na listach, a serwer odczytuje je na podstawie własnych list. |

Jeśli podmiana zmienia pole, które musi pozostać bez zmian, Calcite ignoruje ją i przekazuje pakiet w dotychczasowej postaci. Serwer zapisuje w dzienniku pierwszy taki przypadek dla każdej funkcji przechwytującej.

### Budżet czasowy {#budget}

W każdym ticku wywołania wtyczki dotyczące pakietów serwera dzielą osobny budżet równy budżetowi wtyczki na tick (`plugin-tick-budget-ms`). Dzięki temu nie zużywają czasu przeznaczonego na obsługę ticka przez wtyczkę. Budżet obejmuje czas procesora i podlega temu samemu ograniczeniu czasu rzeczywistego co inne budżety (zobacz [Jak serwer mierzy czas](capabilities-and-budgets.md#what-a-budget-measures)). Przekroczenie limitu przez wywołanie liczy się jako awaria. Do końca ticka serwer pomija funkcje przechwytujące tej wtyczki i wysyła pakiety bez zmian. Pierwszy taki przypadek zapisuje w dzienniku. Niezależnie od liczby pakietów wysłanych w ticku przechwytywanie przez jedną wtyczkę może wydłużyć tick najwyżej o jej budżet na tick lub limit czasu rzeczywistego oraz czas jednego wywołania. Po osiągnięciu limitu awarii (`plugin-fault-limit`, domyślnie 5 w ciągu 60 sekund) serwer wyłącza wtyczkę i kończy przechwytywanie przez nią pakietów. Jeśli podczas wywołania natywnego czas upływa w funkcjach hosta, serwer wykryje przekroczenie limitu dopiero po powrocie z wywołania (zobacz [Jak serwer przerywa wywołanie](capabilities-and-budgets.md#how-a-call-is-stopped)).

## Wysyłanie pakietów {#sending-packets}

Wywołanie `packet_send(connection, state, packet, data)` wysyła klientowi pakiet utworzony przez wtyczkę. Argument `packet` to identyfikator pakietu w stanie `state` w używanej wersji protokołu, a `data` to treść pakietu bez długości i identyfikatora. Calcite nie odczytuje treści. Jeśli klient nie zdoła jej odczytać, zostanie rozłączony tak jak przy każdym błędnym pakiecie. Calcite kompresuje i szyfruje pakiet razem z własnymi pakietami i stosuje do niego mapowanie rejestrów dla połączenia. Trzy rodzaje danych docierają do klienta bez zmian. Są to cząsteczki i dźwięk w `explode`, stan bloku w `add_entity` dla spadającego bloku oraz wartości w `container_set_data`.

Po zakończeniu wywołania sieciowego pakiet jest wysyłany przez połączenie, którego dotyczyło wywołanie, w jego aktualnym stanie. Kolejność wysyłania pakietów i własnych danych z tego wywołania zostaje zachowana. Z regionu lub instancji globalnej możesz wysłać pakiet do połączenia w stanie gry za pomocą aktualnego uchwytu zwróconego przez `player_connection`. Powodzenie oznacza dodanie pakietu do kolejki. Wątek sieciowy wysyła go na początku następnego ticka lub odrzuca, jeśli do tego czasu połączenie się zakończyło albo wyszło ze stanu gry. W [zakresie serwera](calling-the-host.md) pakiet nie czeka na następny tick. To, co takie wywołanie wysyła graczowi, czyli wiadomości, tytuły, menu, pakiety i dane, wychodzi na jego końcu, w kolejności zlecenia.

| Błąd | Kiedy występuje |
| --- | --- |
| `unsupported` | `state` oznacza logowanie. |
| `bad_argument` | W stanie `state` nie ma pakietu o tym identyfikatorze wysyłanego do klienta (dla uzgadniania i statusu nie ma tu żadnych) lub treść przekracza 1 MiB. |
| `denied` | Pakiet to `bundle_delimiter` lub `start_configuration` w grze albo `finish_configuration` podczas konfiguracji. Pakiety te zmieniają sposób odczytywania kolejnych danych przez klienta, więc wysyła je tylko Calcite. |
| `wrong_phase` | W wywołaniu sieciowym `state` nie odpowiada stanowi połączenia. Przy wywołaniu z regionu lub instancji globalnej `state` nie oznacza gry. Błąd występuje też w wywołaniu dostawcy AI mobów. |
| `stale_handle` | W wywołaniu sieciowym wskazano inne połączenie. Z regionu lub instancji globalnej użyto uchwytu bieżącego połączenia lub wskazano gracza, który opuścił grę albo właśnie ją opuszcza. |
| `bad_handle` | `connection` nie jest uchwytem połączenia. |
| `budget_exceeded` | Zmiany zakolejkowane w tym wywołaniu przekroczyły 8 MiB. |

### Rysowanie na mapie {#drawing-on-a-map}

Za pomocą `calcite.maps` wyślesz prostokąt pikseli do jednego połączenia. Wysyłanie wymaga `raw_packets` i protokołu 779. `Patch.send` zawsze zachowuje znaczniki. Zapisana mapa pozostaje bez zmian. Kolejne aktualizacje z serwera mogą zakryć rysunek. `filled_map(id)` tworzy przedmiot dla istniejącego identyfikatora. `map_id(ctx, item)` go odczytuje. Pobierz skalę i stan blokady przez `live_map` w aktywnej instancji.

Użyj `send_markers`, aby wysłać same znaczniki. Aby przesłać je razem z pikselami, przekaż `markers: list` do `Patch.send_with_markers`. Obie listy zastępują wszystkie znaczniki widoczne dla tego gracza na mapie, również te z serwera. Pusta lista je usuwa. Kolejna aktualizacja mapy może znów je zastąpić. Do zapisania znacznika użyj `live_map_mark`.

`MarkerKind.named` przyjmuje 40 kluczy z podstawowej wersji gry, które `marker_names()` zwraca jako `List<String>`. Współrzędne `x` i `y` obiektu `Marker` liczy się w połówkach piksela od środka mapy, w zakresie od -128 do 127. Dodatnie wartości `x` wskazują w prawo, a dodatnie wartości `y` w dół. Na każdej osi pikselowi `p` na płótnie odpowiada współrzędna znacznika `2 * p - 128`. `rotation` ma wartość od 0 do 15 w jednostkach jednej szesnastej obrotu. Opcjonalne pole `label` zawiera zwykły tekst. SDK dopuszcza do 256 znaczników i łącznie 65 535 bajtów w zmodyfikowanym UTF-8 dla wszystkich etykiet. Nieprawidłowe dane powodują zwrócenie `bad_argument` przed wysłaniem jakiejkolwiek części aktualizacji.

Każdy odmienny widok wymaga osobnego `Canvas`. `Canvas.new()` zaczyna od przezroczystego tła. `Canvas.new(base)` przyjmuje 16 384 bajty w kolejności wierszy. W `put` i `fill` wartość `none` odsłania tło. Bajty 0–3 rysują przezroczyste piksele, a wartości 248–255 są nieprawidłowe. `draw` sprawdza całe źródło przed przycięciem do współrzędnych 0–127. `packed` łączy `map_color` bloku z odcieniem od 0 do 3. Przekaż do `Palette.from_rgb` swoje 244 kolory w kolejności bajtów 4–247. `nearest` sprawdza co najwyżej 244 kolory i zwraca 0 dla wartości alfa poniżej 128.

Jeśli masz jasny odcień każdego koloru bazowego, przekaż do `Palette.from_bases` 61 wartości w formacie `0xRRGGBB` w kolejności od koloru bazowego 1 do 61. W ten sposób uzyskasz wszystkie cztery odcienie. Dla pikseli `0xAARRGGBB` funkcje `nearest_argb`, `pack_argb` i `draw_argb` domyślnie używają tych samych stałych wag RGB co `nearest` (`ColorMatch.Fixed`). Wybierz `ColorMatch.RedMean`, aby dostosować wagi czerwieni i błękitu do średniej wartości czerwieni w każdej parze kolorów. Przy równej odległości wygrywa mniejsza wartość bajtu.

Nawet przy użyciu pamięci podręcznej konwersja szczegółowego obrazu o wymiarach 128 na 128 pikseli z wieloma różnymi kolorami może przekroczyć budżet wtyczki na jeden tick. Jeśli możesz zachować wynik, wykonaj konwersję w `on_load`. Możesz też podzielić obraz na pasy i przetwarzać je przez kilka ticków.

Obie operacje na listach przyjmują do 16 384 pikseli. Rysowanie wymaga dodatnich wymiarów i dokładnie jednego piksela na pozycję w kolejności wierszy, także poza płótnem. Wartość alfa poniżej 128 zasłania tło bajtem 0. `Palette.argb` i `Patch.argb` eksportują bajty 0–3 jako zero, a kolory nieprzezroczyste z wartością alfa 255. Poniższy podgląd umieszcza ikonę o wymiarach 8 × 8 na środku całej mapy.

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

`snapshot()` zwraca cały widok. Wyślij go najpierw, także gdy płótno ma tło. `changes()` zwraca jeden prostokąt, który obejmuje też piksele między zmianami. Płótno nie zna pikseli zapisanej mapy, więc bez tła są one przezroczyste. Wywołaj `acknowledge(patch)` po dodaniu do kolejki wszystkich zamierzonych wysyłek tego prostokąta. Piksele zmienione po `changes()` nadal czekają na wysłanie.

Płótno pozostaje w pamięci tylko w aktywnej instancji albo w `Global` wtyczki Wasm. Pamięć zwykłej wtyczki natywnej jest czyszczona po każdym wywołaniu. Zbuduj tam płótno od nowa i wyślij `snapshot()`.

## Kanały do przesyłania własnych danych {#custom-payload-channels}

Wywołanie `channel_register(channel, states)` rejestruje kanał podczas ładowania wtyczki. Kanał jest otwarty w stanach protokołu wskazanych przez maskę `states`. Każdemu stanowi odpowiada jeden bit, jak w wyrażeniu `1u32 << PROTOCOL_STATE_LOGIN` lub analogicznie dla `PROTOCOL_STATE_CONFIGURATION` i `PROTOCOL_STATE_PLAY`. Gdy klient przechodzi do konfiguracji lub gry, Calcite zgłasza mu w `minecraft:register` kanały otwarte w danym stanie. Zapamiętuje też kanały zgłoszone przez każdego klienta (do 256 kanałów po maksymalnie 128 bajtów).

Jeśli w bieżącym stanie kanał wtyczki jest otwarty, wysłanie nim danych przez klienta powoduje wywołanie `CALL_KIND_MESSAGE` w zakresie sieciowym. Przesłana zawartość stanowi dane wejściowe wywołania. Jeśli trwa zadanie konfiguracyjne tej wtyczki, dane trafiają do niego (zobacz poniżej). Calcite odrzuca dane z niezarejestrowanych kanałów, tak jak w grze bez modyfikacji.

Przy logowaniu serwer wysyła dane jako zapytanie. Jeśli klient odmówi, otrzymasz `NetPayload.LoginDeclined`. Odpowiedź, nawet o długości zero bajtów, daje `NetPayload.LoginReply`. Oba warianty zawierają nazwę kanału.

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `channel_register(channel, states)` | Rejestruje kanał podczas ładowania. Nazwa bez przestrzeni nazw otrzymuje przedrostek `minecraft:`. Ponowna rejestracja tego samego kanału z tymi samymi stanami niczego nie zmienia. | `bad_argument`, jeśli nazwa nie jest prawidłowym identyfikatorem z przestrzenią nazw, nie podano stanów lub wskazano stan inny niż logowanie, konfiguracja lub gra. `conflict` dla kanału innej wtyczki, tego samego kanału z innymi stanami oraz kanałów `minecraft:register`, `minecraft:unregister`, `minecraft:brand` i `velocity:player_info`. `wrong_phase` po załadowaniu wtyczki. |
| `custom_payload_channel()` | Odczytuje pełną nazwę kanału, którym nadeszły bieżące dane. Liczbowa wartość celu i bajty danych pozostają bez zmian. | `wrong_phase` poza obsługą wiadomości sieciowej na własnym kanale tej wtyczki. |
| `net_payload_kind()` | Rozróżnia początek zadania, odpowiedź w zadaniu, wynik zapytania przy logowaniu i wiadomości podczas konfiguracji lub gry. Nie zmienia danych wejściowych. | `wrong_phase` poza zadaniem lub wiadomością dla danej wtyczki. |
| `custom_payload_send(connection, channel, payload)` | Wysyła dane na jednym z kanałów wtyczki. W przypadku wywołania sieciowego dane trafiają do sieci po jego zakończeniu. | `bad_argument` powyżej 1 MiB. `not_found`, jeśli żadna wtyczka nie zarejestrowała kanału. `denied` dla kanału innej wtyczki. W wywołaniu sieciowym także `wrong_phase`, jeśli kanał nie jest otwarty w bieżącym stanie połączenia, oraz `stale_handle` dla innego połączenia. |
| `connection_player(connection)` | W stanie gry zwraca gracza korzystającego z bieżącego połączenia, na przykład nadawcę danych. | `wrong_phase` poza stanem gry. `stale_handle` dla innego połączenia. |
| `channel_open(channel)` | Otwiera w dowolnej chwili kanał w fazie gry, tak jak wiadomości wtyczek w Bukkit. Ten sam kanał może mieć otwarty dowolna liczba wtyczek. Klienci są o tym informowani, a to, co wysyłają, wywołuje `"client_payload"` w regionie gracza. Wyłączona lub przeładowana wtyczka zwalnia swoje kanały. | `bad_argument` dla nazwy, która nie jest ID. `conflict` dla kanału zarejestrowanego przez wtyczkę podczas wczytywania oraz dla `minecraft:register`, `minecraft:unregister` i `velocity:player_info`. |
| `channel_close(channel)` | Zwalnia kanał otwarty przez wtyczkę. Klienci są informowani, gdy nikt nie ma go już otwartego. Kanał z `channel_open_quietly` znika bez powiadomienia. | Tak jak `channel_open`. |
| `channel_open_quietly(channel, at_join)` | Otwiera kanał tak jak `channel_open`, ale informuje o nim klientów tylko tak, jak robi to Paper, dla wtyczki, która działa jak w Paper. Przy otwieraniu i zamykaniu nikt nie jest powiadamiany. Z `at_join` każdy klient dowiaduje się przy dołączaniu: w jednym `minecraft:register` zaraz po marce w fazie konfiguracji i w jednym zaraz po zalogowaniu w fazie gry, z bajtem NUL po każdym ID. Bez tego żaden klient nie jest informowany. | Tak jak `channel_open`. |
| `player_send_payload(player, channel, payload)` | Po zakończeniu wywołania wysyła graczowi dane kanałem otwartym przez wtyczkę. Zostają pominięte, jeśli klient nie zgłosił kanału. | `bad_argument` powyżej 1 MiB. `stale_handle` dla gracza, który wyszedł. |

Przy wysyłaniu z regionu lub instancji globalnej powodzenie oznacza dodanie danych do kolejki. Po zakończeniu wywołania wątek sieciowy wysyła dane. Odrzuca je, jeśli połączenie już nie istnieje, kanał nie jest otwarty w bieżącym stanie połączenia lub klient w stanie gry nie zgłosił tego kanału. Takie wywołania wymagają aktualnego uchwytu połączenia, który dla gracza online zwraca `player_connection`. Użycie uchwytu bieżącego połączenia powoduje tu błąd `stale_handle`.

Wywołanie sieciowe nie ma dostępu do świata. Aby zareagować w grze na odebrane dane, ustal nadawcę za pomocą `connection_player` i wyślij wiadomość do regionu gracza za pomocą `message_send` (zobacz [Zadania i wiadomości](tasks-and-messages.md)). Wiadomość zostanie wysłana tylko wtedy, gdy wywołanie się powiedzie. Region otrzyma ją w następnym punkcie synchronizacji. Do przesłania danych możesz użyć formatu NBT i kanału struktury `@message`, na przykład `ctx.message_send(MESSAGE_TARGET_PLAYER, player.raw, M.channel(), to_bytes(m.to_nbt()), 0)`.

### Odczyt i zapis pól {#reading-and-writing-fields}

`calcite.payloads` odczytuje i zapisuje pola danych tak jak `FriendlyByteBuf` w Minecrafcie (`PacketByteBuf` w nazwach Yarn), dzięki czemu wtyczka może komunikować się z kliencką częścią moda. Używaj pól w tej samej kolejności co kodek moda.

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

Brakujące lub nieprawidłowe pole powoduje błąd `bad_layout`, a tekst niebędący UTF-8 błąd `bad_utf8`. Klient może wysłać cokolwiek, więc przechwyć te błędy w funkcji obsługi, odrzuć dane i zwróć 0. Ujemny status liczy się jako awaria, a zbyt wiele awarii wyłącza wtyczkę. `count` odrzuca listę, która nie zmieściłaby się w pozostałych bajtach. Podaj najmniejszą liczbę bajtów zajmowaną przez element, np. `count(8)` dla wartości long. `finish` zgłasza błąd, jeśli pozostały jakieś bajty. Surowe dane późniejszych wywołań zadania konfiguracyjnego zaczynają się od nazwy kanału, którą odczytuje `text`. `NetPayload.TaskReply` ma już oddzielony kanał od treści. Nie ma tu odczytu stosów przedmiotów, komponentów tekstowych ani wpisów rejestru.

Odczytaj nienazwany znacznik NBT za pomocą `try r.nbt()`, a zapisz go za pomocą `try w.nbt(value)`. Wartość ma typ `std.nbt.Tag?`, a `none` to pojedyncze zero. W modzie `FriendlyByteBuf.readNbt()` przyjmuje tylko znacznik złożony lub `none`, a `ByteBufCodecs.TAG` przyjmuje każdy znacznik, ale nie `none`. Każde pole może zawierać 65536 bajtów, 4096 znaczników i 32 poziomy zagnieżdżenia kontenerów, wliczając opakowania elementów list mieszanych. Jeśli znacznik jest nieprawidłowy lub przekracza te limity, `r.nbt()` zgłasza błąd `bad_layout`, a pozycja odczytu się nie zmienia. Jeśli znacznika nie da się zapisać, `w.nbt` zgłasza błąd `bad_argument` i niczego nie dopisuje.

## Zadania konfiguracyjne {#configuration-tasks}

Wywołanie `config_task_register(name)` rejestruje zadanie podczas ładowania wtyczki. Podczas logowania połączenie uruchamia wszystkie zadania w kolejności ich rejestracji po synchronizacji rejestrów i czeka na zakończenie każdego z nich.

Aby powtórzyć jedno zadanie gracza, który już jest w grze, wywołaj `player_reconfigure(player, task)` w zakresie regionu gracza lub serwera z uprawnieniami `player_admin` i `modded_clients`. Użyj zadania zarejestrowanego przez swoją wtyczkę. Powodzenie oznacza umieszczenie żądania w kolejce, a o jego wykonaniu świadczy wywołanie samego zadania. Zajęty gracz daje `conflict`: taki, który śpi, ma otwarte menu, trzyma przedmioty na kursorze albo w siatce wytwarzania lub dopiero co dołączył albo został teleportowany. Spróbuj ponownie nieco później. Klient tłumaczony przez wtyczkę lub połączony przez bramę daje `unsupported`, podobnie jak każde żądanie podczas nagrywania lub odtwarzania. W punkcie synchronizacji ticku żądanie nadal może zostać odrzucone, jeśli gracz stał się zajęty w tym samym ticku, inna wtyczka poprosiła wcześniej albo serwer się zatrzymuje, uruchamia ponownie lub zmienia rejestry.

Gracz pozostaje w świecie, a inni mogą dołączyć. Po potwierdzeniu zmiany przez klienta i synchronizacji rejestrów uruchamia się tylko wybrane zadanie. Za pomocą `connection_state_write` i `connection_state_read` możesz zapamiętać poprzednie wykonanie. Odpowiedz przez `config_task_finish` w wywołaniu zwrotnym zadania. Akceptacja rozpoczyna końcowe uzgadnianie z klientem. Odmowa, błąd, wyłączenie lub wymiana wtyczki będącej właścicielem zadania albo przekroczenie 30 sekund na całą wymianę powoduje rozłączenie gracza. Nadal obowiązują zwykłe terminy potwierdzeń klienta. W tym czasie gracz nie może działać, ale nadal może odnieść obrażenia, więc wybierz bezpieczny moment.

Zadanie rozpoczyna się od wywołania `CALL_KIND_CONFIG_TASK` w zakresie sieciowym. Celem jest uchwyt zadania, a danymi wejściowymi są nazwy kanałów zgłoszonych dotychczas przez klienta, rozdzielone bajtami NUL. Zadanie może zakończyć się w tym wywołaniu lub poczekać na klienta. W trakcie oczekiwania każda wiadomość wysłana przez klienta na jednym z kanałów wtyczki trafia do zadania jako kolejne wywołanie. Jego dane wejściowe zaczynają się od nazwy kanału zapisanej w formacie tekstowym protokołu (długość jako VarInt, a następnie tekst w UTF-8). Po nazwie następuje treść wiadomości.

Jeśli zadanie nie zakończy się w ciągu 30 sekund lub wtyczka zostanie wyłączona w trakcie oczekiwania, serwer rozłączy klienta, wyświetlając standardowy komunikat gry o niezgodności klienta.

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `config_task_register(name)` | Rejestruje zadanie podczas ładowania i zwraca jego uchwyt. Jeśli nazwa nie zawiera przestrzeni nazw, Calcite używa w tym celu identyfikatora wtyczki. | `bad_argument`, jeśli nazwa należy do innej przestrzeni nazw lub nie jest identyfikatorem. `conflict`, jeśli nazwa jest zajęta. `wrong_phase` po załadowaniu wtyczki. |
| `config_task_finish(connection, task, accept, reason)` | Kończy zadanie dla danego połączenia. Jeśli `accept` ma wartość prawda, konfiguracja przechodzi do kolejnego zadania. W przeciwnym razie serwer rozłącza klienta i wyświetla powód z komponentu tekstowego NBT `reason`. Jeśli `reason` jest pusty, wyświetla standardowy komunikat gry o niezgodności klienta. | `bad_handle`, jeśli `connection` lub `task` nie jest uchwytem odpowiedniego rodzaju. `wrong_phase` poza wywołaniem danego zadania, przy próbie zakończenia innego zadania lub ponownego zakończenia zadania w tym samym wywołaniu. `stale_handle` dla innego połączenia. `budget_exceeded`, gdy zmiany zakolejkowane w tym wywołaniu przekroczą 8 MiB. |

## Mapowanie identyfikatorów rejestrów {#registry-remapping}

Klient z modami dodającymi wpisy do rejestrów może numerować je inaczej niż serwer. Wywołanie `registry_remap(connection, registry, mapping)` przekazuje Calcite numerację jednego rejestru u klienta korzystającego z danego połączenia. Od tej chwili Calcite przelicza identyfikatory wysyłane do tego klienta. Argument `mapping` zawiera pary liczb `u32` w formacie little-endian. W każdej parze najpierw jest identyfikator serwera, potem klienta. Identyfikatory spoza listy trafiają do klienta bez zmian. Puste mapowanie usuwa mapowanie tego rejestru dla danego połączenia. Jeśli zadanie konfiguracyjne zmieni mapowanie rejestru z tagami, po zakończeniu zadań klient ponownie otrzyma tagi, tym razem także z blokami wtyczek, które już rozpoznaje.

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `registry_remap(connection, registry, mapping)` | Zmienia mapowanie identyfikatorów sieciowych rejestru dla jednego połączenia. Działa w każdym wywołaniu sieciowym z wyjątkiem obsługi pakietu. | `bad_argument` dla nieznanego rejestru, długości niepodzielnej przez 8, powtórzonego identyfikatora serwera, dwóch identyfikatorów serwera przypisanych do jednego identyfikatora klienta, identyfikatora klienta poza zakresem lub rejestru definiowanego przez dane, w którym pary nie zamieniają między sobą identyfikatorów. Dla bloków błąd `bad_argument` występuje też wtedy, gdy identyfikator nie wskazuje bloku, blok inny niż powietrze przypisano do powietrza (0) lub blok przypisano do bloku o innej liczbie stanów, chyba że bloki wymieniają się identyfikatorami w cyklu. `wrong_phase` podczas obsługi pakietu. `stale_handle` dla innego połączenia. |
| `registry_remap_fallback(connection, registry, mapping)` | Ustawia dla jednego połączenia zastępcze mapowanie wielu identyfikatorów wychodzących na jeden, na przykład nowszych stanów bloków na kamień. Wymaga `raw_packets`. Dla `block` pary mają postać `(server_block_state_id, client_block_state_id)`, a dla pozostałych rejestrów `(server_id, client_id)`. Pusta lista usuwa mapowanie. | `bad_argument` dla nieznanego rejestru, długości niepodzielnej przez 8, powtórzonego identyfikatora serwera lub identyfikatora klienta poza zakresem. `stale_handle` dla innego połączenia. |

## Rejestry z paczek danych {#data-pack-registries}

Mod może dodać własny rejestr z paczek danych, który serwer wysyła wszystkim klientom, tak jak w podstawowej grze wysyła rejestry biomów i zaklęć. Na platformach Fabric i NeoForge synchronizacją takiego rejestru zajmuje się mod. Klient z tym modem oczekuje, że każdy serwer wyśle mu ten rejestr. Jeśli go nie otrzyma, już pierwsza próba wyszukania w nim identyfikatora zakończy się błędem. Wywołanie `pack_registry_send(connection, registry, folder)` wysyła rejestr z aktywnych paczek danych, w tym z [folderu `data` wtyczki](packaging.md). Użyj go w zadaniu konfiguracyjnym, gdy kanały zgłoszone przez klienta wskazują, że ma on ten mod.

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `pack_registry_send(connection, registry, folder)` | Po zakończeniu wywołania wysyła rejestr `registry`, na przykład `mymod:gem_type`, zachowując kolejność względem własnych danych wysyłanych w tym wywołaniu. Wpisy pochodzą z plików `.json` w katalogu `data/<namespace>/<folder>/` i jego podkatalogach. Ponowne wywołanie dla tego samego rejestru w trakcie jednej konfiguracji niczego nie zmienia. | `bad_argument` dla nieprawidłowej nazwy rejestru lub folderu. `denied` dla rejestru, który serwer wysyła samodzielnie. `wrong_phase` poza konfiguracją. `stale_handle` dla innego połączenia. `budget_exceeded`, gdy zmiany zakolejkowane w tym wywołaniu przekroczą 8 MiB. |

Identyfikator wpisu ma postać `<namespace>:<path>` bez nazwy folderu i rozszerzenia `.json`. Jeśli plik występuje w kilku paczkach, liczy się wersja z ostatniej z nich. Wpisy są posortowane według identyfikatorów i w tej kolejności klient je numeruje. Każdy wpis zawiera dane JSON z pliku przekształcone do formatu NBT. Liczby całkowite otrzymują najmniejszy typ, w którym się mieszczą, wartości `true` i `false` są zapisane jako bajty, a pola o wartości null są pomijane. Kodek moda odczytuje te dane tak samo jak plik. Jeśli plik nie zawiera poprawnego JSON, zawiera wartość null na liście lub przekracza 1 MiB, serwer pomija go i zapisuje przyczynę w dzienniku. Rejestr bez plików jest wysyłany jako pusty.

Serwer odczytuje pliki dla pierwszego klienta i ponownie po każdym `/reload`. Połączeni klienci zachowują raz otrzymane dane do czasu ponownej konfiguracji.

## Tłumaczenie protokołu i stan połączenia {#protocol-translation-and-connection-state}

Wtyczka tłumacząca protokół może przejąć obsługę połączenia w wywołaniu dotyczącym pakietu uzgadniania. Służy do tego `connection_translate(connection, client_protocol, flags)` (wymaga `raw_packets`). Poniższe zasady dotyczą przejętego połączenia.

- W stanach statusu, logowania, konfiguracji i gry każda ramka przychodząca trafia do wtyczki jako wywołanie `CALL_KIND_FRAME`, zanim Calcite ją zdekoduje. Każda ramka wychodząca z Calcite trafia do wtyczki jako wywołanie `CALL_KIND_FRAME` po zakodowaniu. Dotyczy to również pakietów, które można tylko obserwować, i pakietów zmieniających stan.
- Wartość `target` zawiera stan `state = target & 0xFF`, kierunek `direction = (target >> 8) & 0xFF` i identyfikator pakietu `packet_id = target >> 16`. W typie `FrameDirection` wartość 0 oznacza kierunek do serwera, 1 do klienta, 2 zamknięcie połączenia, a 3 przyjęcie gracza. Wywołania `closed` pozwalają tylko na odczyt. Jeśli wywołanie `CALL_KIND_FRAME` się nie powiedzie, Calcite dla bezpieczeństwa rozłącza klienta.
- Funkcja `packet_read()` zwraca treść pakietu, `packet_cancel()` odrzuca ramkę, `packet_replace(data)` zastępuje treść z zachowaniem identyfikatora, a `frame_replace(packet, data)` zastępuje identyfikator i treść. Za pomocą `frame_emit(connection, direction, packet, data)` możesz wysyłać dodatkowe ramki w obu kierunkach, także z zakresu globalnego.
- Wtyczka tłumacząca, która przejmuje połączenie z flagą `TRANSLATE_FLAG_BATCH_FRAMES`, dostaje pakiety do klienta w stanie gry razem (wersja podrzędna 181): na koniec ticku albo wcześniej, gdy coś musi iść po nich, na przykład pakiet od klienta. Jedno wywołanie może odpowiedzieć na wiele pakietów. `frame_next()` przechodzi do następnego pakietu i zwraca jego cel, a to, co wywołanie zrobiło wcześniej, pozostaje odpowiedzią na poprzedni pakiet. Zwraca 0, gdy nie ma już żadnego oraz gdy zużyto jedną dziesiątą czasu wywołania. Reszta przychodzi wtedy w osobnym wywołaniu. Wtyczki w Calx przekazują ramki przez `calcite.abi.connection_frames`, które robi to za obiekt obsługi `ConnectionFrames`. To, co wywołanie robi poza odpowiedzią, działa później niż bez tej flagi. `registry_remap` i `packet_intercept_for` nie obejmują pakietów, które już czekają, to, co wysyła `packet_send`, trafia za nie, a inne wywołania odczytują dane zapisane przez `connection_state_write` dopiero po ich przekazaniu. Starszy serwer odpowiada na tę flagę `bad_argument`, więc przed jej ustawieniem sprawdź `abi_version()`.
- W trybie online do wyprowadzenia klucza sesji X25519 służy wersja protokołu z pierwotnego pakietu uzgadniania klienta lub wartość ustawiona przez `connection_translate` albo `connection_protocol_set`. Dzięki temu klienci w wersji 26.4 (778) mogą dołączyć do gry w trybie online po przepisaniu pakietu uzgadniania.
- Podczas logowania w wywołaniach `CALL_KIND_FRAME` (z wyjątkiem `closed` i `accepted`) wtyczka tłumacząca protokół może rozpoczynać operacje `async_http` i `async_sql`. Flaga `TRANSLATE_FLAG_OWN_LOGIN` przekazuje wtyczce całą obsługę wymiany danych podczas logowania. Calcite kieruje ramki logowania do `CALL_KIND_FRAME` i oddaje wtyczce kontrolę nad `connection_set_encryption`, `connection_set_compression` (zmiany te są stosowane w dokładnej kolejności wywołań, z uwzględnieniem `frame_emit`) oraz `connection_login_complete`.
- Aby wysłać potwierdzenie logowania dopiero po przyjęciu gracza, przejmij połączenie z obiema flagami `TRANSLATE_FLAG_OWN_LOGIN` i `TRANSLATE_FLAG_NOTIFY_ACCEPTED`. Wywołaj `connection_login_complete` z proponowanym profilem. Gdy gracz przejdzie kontrolę dostępu, a ewentualna poprzednia sesja się zakończy, Calcite wywoła translator raz, z kierunkiem `FRAME_DIRECTION_ACCEPTED`, stanem logowania i identyfikatorem pakietu równym zero. Odczytaj ustalony profil za pomocą `packet_read()` (bezimienny znacznik NBT z polami `name`, `uuid` w postaci czterech liczb całkowitych i opcjonalnym `properties`). Wyślij odpowiedź przez `frame_emit` w kierunku `clientbound`, zanim Calcite rozpocznie konfigurację lub zacznie czekać na potwierdzenie klienta. Jest to powiadomienie bez rzeczywistego pakietu, więc `frame_emit` w kierunku `serverbound` oraz `packet_cancel`, `packet_replace` i `frame_replace` zwracają `wrong_phase`. W razie odmowy dostępu lub rozłączenia podczas przyjmowania gracza powiadomienie nie jest wysyłane. Flaga nie wpływa na uwierzytelnianie ani kontrolę dostępu.
- Dla wersji od 1.8 do 26.3 translator może ustawić flagę `TRANSLATE_FLAG_LEGACY_LOGIN` podczas uzgadniania połączenia do logowania. Podana wersja protokołu musi odpowiadać wersji z pierwotnego pakietu uzgadniania klienta. W trybie online Calcite obsługuje wymianę kluczy, szyfrowanie i weryfikację sesji. Przekaż oba pakiety `key` bez zmian. Dla wersji od 1.19 do 1.19.2 Calcite odczytuje dane uwierzytelniające przed przetłumaczeniem pakietu hello oraz sprawdza podpisane wyzwania i certyfikaty. Translator nadal odpowiada za włączenie kompresji i konwersję potwierdzenia logowania. Tej flagi nie można łączyć z `own_login`. Przy ustawieniu `velocity-forwarding=true` nie dochodzi do wymiany kluczy. Tak jak w przypadku klienta obsługiwanego bezpośrednio, Calcite pyta serwer proxy o dane gracza za pomocą `custom_query` na kanale `velocity:player_info`. Przekaż zapytanie i odpowiedź bez zmian. Klienci sprzed wersji 1.13 nie obsługują tego pakietu, więc serwer odrzuca ich połączenia już podczas uzgadniania.
- Dzięki fladze `TRANSLATE_FLAG_RESUME` gracz zachowuje połączenie podczas restartu na gorąco (wersja podrzędna 21). Stara wtyczka tłumaczy protokół do chwili przejęcia połączenia przez nowy proces, nawet po wywołaniu jej funkcji `on_unload`. Nowy proces pokazuje własnym wtyczkom pierwotny pakiet uzgadniania klienta. Obsługę przejmuje wtyczka, która zgłosi się z tą flagą. Jej pierwsze ramki są kierowane do klienta w stanie `play` i usuwają paski bossów (`boss_event`) oraz listę graczy pod klawiszem Tab (`player_info_remove`). Po nich następuje `start_configuration`. Jedyne dostępne dane o wcześniejszym stanie połączenia to ostatni zapis wykonany przez wtyczkę o tym samym identyfikatorze w poprzednim procesie za pomocą `connection_state_write`. Funkcja `connection_state_read` zwraca te dane już od wywołania `handshake`. Mogą pochodzić z innej wersji wtyczki. Następnie odbywa się konfiguracja, po której klient otrzymuje `login` i dane świata, tak jak przy dołączaniu do gry. W przypadku klienta sprzed wersji 1.20.2, który nie obsługuje konfiguracji, wtyczka sama odpowiada na `start_configuration` i kolejne pakiety. Przy nowym pakiecie `login` musi też skłonić klienta do rozpoczęcia gry od nowa. Jeśli żadna wtyczka nie przejmie połączenia, zostanie ono zamknięte. Bez tej flagi w chwili wstrzymania pracy serwera gracz otrzymuje prośbę o ponowne dołączenie. Awaria zamyka przejęte połączenie niezależnie od flagi. Gracz może wtedy dołączyć ponownie.
- Funkcje `connection_state_read` i `connection_state_write` pozwalają zachować między wywołaniami do 256 KiB prywatnych danych wtyczki na połączenie. Pamięć jest zwalniana po rozłączeniu. Funkcja `connection_info` zwraca metadane połączenia i protokołu serwera, w tym aktualny uchwyt połączenia. Funkcja `connection_mods` zwraca mody, które klient deklaruje. Funkcja `connection_disconnect` wysyła pakiet rozłączenia odpowiedni do stanu, także z własnym komunikatem odmowy na etapie uzgadniania. Funkcja `config_read` działa w zakresie sieciowym, a w `status_ping` można zmienić pole `protocol`.
- Niektórzy starsi klienci, na przykład w wersji 1.8, pozostawiają serwerowi obsługę ruchu wierzchowca lub pojazdu gracza. Współczesny klient sam oblicza ruch i wysyła `move_vehicle`. Wywołanie `connection_server_steers(connection, true)` powierza to zadanie Calcite dla przejętego połączenia. Calcite steruje koniem, wielbłądem, świnią, magmołazem, łodzikiem, szczęśliwym ghastem, łodzią lub tratwą tak, jak zrobiłby to współczesny klient. Korzysta z klawiszy podanych w ostatnim `player_input`, kierunku patrzenia gracza i poleceń skoku podczas jazdy (`player_command`). Gracz dostaje informacje o ruchu tak jak wszyscy, którzy go widzą, a serwer ignoruje wysyłane przez niego pakiety `move_vehicle` dotyczące tego pojazdu lub wierzchowca. Wywołaj tę funkcję w stanie gry, na przykład podczas obsługi ramki `login` wysyłanej do klienta. Opcja jest domyślnie wyłączona. Ustawienie obowiązuje do następnej zmiany lub zamknięcia połączenia i nie wpływa na inne połączenia.
- Wywołanie `connection_clicks_by_item(connection, true)` przydaje się, gdy klient, którego połączenie przejął translator, nie może opisać komponentów przedmiotów w taki sam sposób jak serwer. Pakiet `container_click` wskazuje, co klient ma w każdym zmienionym slocie. Calcite ponownie wysyła zawartość każdego slotu, w którym wykryje różnicę. Po włączeniu tej opcji, jeśli dane kliknięcia dla danego stosu nie zawierają żadnych ustawionych ani usuniętych komponentów, Calcite porównuje tylko rodzaj i liczbę przedmiotów. Dzięki temu nie wysyła po każdym kliknięciu stosu z zaklęciem lub własną nazwą. Jeśli skróty komponentów stosu są poprawne, przekaż je dalej. Jeśli nie da się ich podać poprawnie, pomiń wszystkie. Wystarczy jeden, aby Calcite porównał cały stos. W obu przypadkach serwer przenosi własne stosy, a po kliknięciu z nieaktualnym identyfikatorem stanu ponownie wysyła całe menu. Wywołaj tę funkcję w stanie gry. Opcja jest domyślnie wyłączona. Ustawienie obowiązuje do następnej zmiany lub zamknięcia połączenia.
- Użyj `connection_use_once(connection, true)`, jeśli klientowi, którego połączenie przejął translator, pokazujesz inny blok lub przedmiot w miejsce takiego, którego nie rozpoznaje. Jedno kliknięcie może oznaczać do czterech prób użycia. Najpierw gracz używa głównej ręki na bloku lub bycie, potem samej głównej ręki, a następnie powtarza obie próby drugą ręką. Klient w wersji serwera kończy na pierwszej udanej próbie. Starszy klient, który uzna, że nic się nie stało, próbuje dalej. W efekcie po włożeniu perły do zdobionego garnka gracz rzuca kolejną, a po nawoskowaniu miedzi plastrem miodu stawia pochodnię z drugiej ręki. Po włączeniu tej opcji próby następujące po pierwszej udanej nie mają skutku, a klient ponownie otrzymuje dane ekwipunku i klikniętych bloków. Gdy menu jest otwarte, slot drugiej ręki trafia do klienta w pakiecie `set_player_inventory`. Jeśli próba nie przyniosła skutku, kolejna może się odbyć. Przekazuj wszystkie pakiety w postaci wysłanej przez klienta, także pakiety ruchu i końca ticka. Kliknięcie kończy każdy pakiet poza wymachem ręki i odpowiedzią serwerowi, a także upływ więcej niż jednego ticka, lub więcej niż 10, jeśli po próbie na bloku lub bycie nie było nawet wymachu ręką, a twoja wtyczka jest skompilowana dla API 1.179 lub nowszego. Wyjątkiem jest pakiet ruchu wysłany tuż przed `use_item`, który powtarza pozycję gracza lub podaje dowolną pozycję podczas jazdy. Takie pakiety wysyłają klienci w wersjach od 1.17 do 1.20.6. Jeśli pomijasz wymach ręki, wyślij w jego miejscu `client_tick_end`, bo to wymach mówi, że gra klienta sama przyjęła kliknięcie. Wywołaj tę funkcję w stanie gry. Opcja jest domyślnie wyłączona. Ustawienie obowiązuje do następnej zmiany lub zamknięcia połączenia.
- `connection_loads_pack(connection, on)` jest dla przejętego klienta, który wczytuje paczkę zasobów nieoferowaną przez samo Calcite. Gra do wersji 1.12.2 włącznie zatrzymuje się na czas jej wczytywania i nie odpowiada na pakiety keep-alive. Włącz to, gdy klient przyjmuje paczkę, i jeszcze raz, gdy zgłasza, że ją pobrał. Może wtedy nie odpowiadać przez czas z ustawienia `resource-pack-load-seconds`. Wyłącz to, gdy tylko znów odpowiada. W przypadku paczek, które Calcite oferuje takim grom, nie jest to potrzebne.
- Użyj `connection_resend(connection)`, gdy klientowi, którego połączenie przejął translator, trzeba od teraz inaczej pokazywać te same bloki i przedmioty, na przykład po przyjęciu paczki zasobów w trakcie gry. Calcite najpierw wysyła brakujące chunki, a następnie ponownie wysyła te, które klient już ma, zaczynając od najbliższych i dostosowując tempo do klienta. Każdy chunk trafia do wtyczki jako zwykła ramka. Przetłumacz ją według nowych zasad. W międzyczasie klient zachowuje swoje chunki i nadal dostaje informacje o zmianach i ruchu w ich obrębie. Zanim ponownie otrzyma dany chunk, może więc widzieć w nim bloki przetłumaczone na oba sposoby. Przedmioty z ekwipunku i otwartego menu są wysyłane od razu. Serwer nie wysyła ponownie bytów. Wywołaj tę funkcję w stanie gry raz na zmianę. Kolejne wywołanie przed zakończeniem wysyłki rozpoczyna ją od nowa.
- Użyj `connection_resend_chunk(connection, chunk_x, chunk_z)`, jeśli klient, którego połączenie przejął translator, sprawniej przetwarza cały chunk niż listę zmian w nim. Gra w wersjach do 1.13.2 włącznie samodzielnie oblicza oświetlenie każdego bloku z pakietu `section_blocks_update`, więc duża podłoga wysoko nad ziemią może ją zatrzymać na kilka sekund. Cały chunk zawiera już dane oświetlenia. Anuluj pakiet zmian, wywołaj tę funkcję i przetłumacz chunk, gdy nadejdzie, zwykle po kilku tickach. Przed wysłaniem chunka serwer czeka na obliczenie oświetlenia dla zmian sprzed wywołania. Chunk zawiera wszystkie zmiany aż do chwili wysłania.
- Użyj `connection_resend_light(connection, chunk_x, chunk_z, lowest_section, highest_section)`, jeśli klient, którego połączenie przejął translator, widzi inny blok w miejscu bloku, którego nie zna. Klient samodzielnie oblicza światło wokół zmienionego bloku, więc lampa pokazana jako blok bez światła pozostaje ciemna, dopóki chunk nie nadejdzie ponownie. Wywołaj tę funkcję podczas tłumaczenia takiej zmiany dla każdego chunku, do którego dociera światło, także dla sąsiednich, i podaj sekcje, do których dociera światło. Klient otrzyma `light_update` z oświetleniem serwera, gdy tylko zostanie ono obliczone, zwykle w następnym ticku. Nie musisz niczego anulować.
- Flaga `TRANSLATE_FLAG_CONNECTION_HEAP` jest dostępna tylko dla natywnych wtyczek korzystających z SDK Calx. Inne środowiska wykonawcze oraz wtyczki w C bez `calcite_sdk_frame_root` otrzymują błąd `unsupported`. Z tą flagą wywołania `CALL_KIND_FRAME` każdego przejętego połączenia korzystają z osobnej sterty zachowywanej między wywołaniami. Jej rozmiar ogranicza budżet `heap-mb` wtyczki. Przekazuj ramki przez `calcite.abi.connection_frame` do obiektu obsługi typu `ConnectionFrames`. SDK tworzy ten obiekt przy pierwszej ramce i używa go przy kolejnych. Zwalnia stertę po zamknięciu połączenia, awarii, wyładowaniu lub wyłączeniu wtyczki. Zamknięcie połączenia, dla którego nie obsłużono żadnej ramki, nie powoduje przydzielenia sterty. Na całym serwerze może być aktywnych tyle takich stert, ile połączeń przyjmuje port gry, czyli `max-players` + 256, ale najwyżej 768, aby zostało ich trochę dla generowania świata i innych wtyczek. Po przekroczeniu limitu serwer zamyka kolejne połączenia i zapisuje ostrzeżenie w dzienniku. Nie zalicza tego jako awarii wtyczki ani jej nie wyłącza. Pierwszy przypadek zapisuje od razu, a przypadki z następnej minuty podsumowuje w jednym wierszu, podając ich liczbę.

Serwerowa część moda z własnymi blokami, menu i kanałami danych zwykle wymaga [instancji live](live-instance.md#clients-with-the-mod). Trafiają do niej także dane wysyłane przez klientów na dowolnym kanale w przestrzeni nazw wtyczki.

Zobacz też [opis funkcji sieciowych API](api/net.md).
