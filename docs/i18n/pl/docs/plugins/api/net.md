---
title: Protokół i połączenia
description: Odczytuj, modyfikuj i wysyłaj surowe pakiety, korzystaj z własnych kanałów danych i decyduj, kto może się zalogować.
---

# Protokół i połączenia

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Surowe pakiety, uzgadnianie połączenia, własne kanały danych, zadania konfiguracyjne, zmiana mapowania rejestrów i decyzje o logowaniu. Funkcje obsługujące surowe pakiety są powiązane z wersją protokołu.

## packet_intercept

Przechwytuje pakiety określonego typu wysyłane lub odbierane przez klienta. Wtyczka otrzymuje je jako wywołania `packet` w kontekście net. Funkcja zwraca `unsupported` w fazie logowania i `denied` dla pakietów zastrzeżonych przez Calcite.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 122 | 1.0 | global, tylko w fazie wczytywania | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_packet_intercept(uint64_t ctx, uint32_t state, uint32_t direction, uint32_t packet, uint32_t priority, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | Stan połączenia. |
| `direction` | [`enum:Direction`](types.md#direction) | Kierunek przesyłania pakietu. |
| `packet` | `u32` | Identyfikator pakietu w tej wersji protokołu. |
| `priority` | [`enum:Priority`](types.md#priority) | Priorytet określający kolejność wywoływania funkcji obsługi. |

Wynik: [`handle:subscription`](README.md#handles). Subskrypcja.

## packet_read

Treść przechwyconego pakietu bez długości i identyfikatora.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 123 | 1.0 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_packet_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Treść pakietu.

## packet_replace

Zastępuje treść przechwyconego pakietu. W przypadku pakietu wysyłanego przez serwer zwraca `denied`, gdy klient w odpowiedzi wskazuje pozycje na listach z tego pakietu, a `bad_argument`, gdy treść przekracza 1 MiB.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 124 | 1.0 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_packet_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `data` | `bytes` | Nowa treść pakietu. |

W razie powodzenia zwraca 0.

## packet_cancel

Odrzuca przechwycony pakiet. Zwraca `denied` dla pakietu uzgadniania połączenia oraz dla pakietów wysłanych przez serwer, których treść Calcite zachowuje na potrzeby połączenia lub na które oczekuje odpowiedzi klienta.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 125 | 1.0 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_packet_cancel(uint64_t ctx);
```

W razie powodzenia zwraca 0.

## packet_send

Wysyła przez wskazane połączenie pakiet utworzony przez wtyczkę. W zakresie server wychodzi on w kolejności z wiadomościami, tytułami i menu z tego samego wywołania, a z regionu lub instancji globalnej na początku następnego ticka.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 126 | 1.0 | region, global, net, server, live | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_packet_send(uint64_t ctx, uint64_t connection, uint32_t state, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie. |
| `state` | [`enum:ProtocolState`](types.md#protocolstate) | Stan, dla którego przeznaczony jest pakiet. Musi odpowiadać stanowi połączenia. |
| `packet` | `u32` | Identyfikator pakietu. |
| `data` | `bytes` | Treść pakietu. |

W razie powodzenia zwraca 0.

## handshake_read

Pakiet uzgadniania bieżącego połączenia w postaci wysłanej przez klienta.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 127 | 1.0 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_handshake_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Treść pakietu uzgadniania połączenia.

## handshake_replace

Zastępuje pakiet uzgadniania bieżącego połączenia, zanim Calcite go odczyta, tak jak przy przekazywaniu połączenia przez serwer proxy.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 128 | 1.0 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_handshake_replace(uint64_t ctx, const uint8_t* data_ptr, size_t data_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `data` | `bytes` | Nowa treść pakietu. |

W razie powodzenia zwraca 0.

## channel_register

Rejestruje kanał danych niestandardowych i ogłasza go w `minecraft:register`. Dane z tego kanału trafiają na wejście wywołania.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 129 | 1.0 | global, tylko w fazie wczytywania | `modded_clients` | `modded_clients` | odporne na zmiany wersji |

```c
int32_t calcite_v1_channel_register(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t states);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `channel` | `str` | ID kanału. |
| `states` | `u32` | Stany, w których kanał jest otwarty, po jednym bicie na każdą wartość `ProtocolState`. |

W razie powodzenia zwraca 0.

## custom_payload_send

Wysyła dane niestandardowe przez zarejestrowany kanał. W wywołaniach regionalnych i globalnych powodzenie oznacza przyjęcie do kolejki, bez gwarancji dostarczenia. Po udanym wywołaniu warstwa sieciowa odrzuca dane, jeśli połączenie jest już nieaktualne, protokół przeszedł w stan nieobsługiwany przez kanał lub klient nie ogłosił kanału w fazie gry.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 130 | 1.0 | region, global, net, server, live | `modded_clients` | `modded_clients` | odporne na zmiany wersji |

```c
int32_t calcite_v1_custom_payload_send(uint64_t ctx, uint64_t connection, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie. |
| `channel` | `str` | ID kanału. |
| `payload` | `bytes` | Dane do wysłania. |

W razie powodzenia zwraca 0.

## config_task_register

Rejestruje zadanie konfiguracyjne wykonywane dla każdego połączenia przed zakończeniem konfiguracji. Może ono służyć do wykrywania modów, sprawdzania dopuszczalnej wersji lub synchronizacji rejestrów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 131 | 1.0 | global, tylko w fazie wczytywania | `modded_clients` | `modded_clients` | odporne na zmiany wersji |

```c
int32_t calcite_v1_config_task_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Nazwa zadania w przestrzeni nazw wtyczki. |

Wynik: [`handle:config_task`](README.md#handles). Zadanie.

## config_task_finish

Kończy zadanie konfiguracyjne dla połączenia, umożliwiając dalszą konfigurację lub rozłączając klienta.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 132 | 1.0 | net | `modded_clients` | `modded_clients` | odporne na zmiany wersji |

```c
int32_t calcite_v1_config_task_finish(uint64_t ctx, uint64_t connection, uint64_t task, uint32_t accept, const uint8_t* reason_ptr, size_t reason_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie. |
| `task` | [`handle:config_task`](README.md#handles) | Zadanie. |
| `accept` | `bool` | Zezwala klientowi na kontynuowanie konfiguracji. |
| `reason` | `bytes` | Powód odmowy w postaci komponentu tekstowego NBT lub pusta wartość. |

W razie powodzenia zwraca 0.

## registry_remap

Zmienia mapowanie sieciowych identyfikatorów rejestru dla jednego połączenia z klientem, którego mody inaczej numerują wpisy.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 133 | 1.0 | net | `modded_clients` | `modded_clients` | odporne na zmiany wersji |

```c
int32_t calcite_v1_registry_remap(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie. |
| `registry` | [`enum:Registry`](types.md#registry) | Rejestr. |
| `mapping` | `bytes` | Pary liczb `u32` w porządku little-endian. Najpierw identyfikator serwera, potem identyfikator klienta. |

W razie powodzenia zwraca 0.

## auth_complete

Rozstrzyga o przyjęciu lub odrzuceniu logowania obsługiwanego przez dostawcę uwierzytelniania. W wywołaniu dostawcy użyj uchwytu połączenia. W późniejszym globalnym wywołaniu zwrotnym użyj tokenu logowania z wywołania dostawcy. Decyzja obowiązuje tylko wtedy, gdy wywołanie zwrotne zakończy się pomyślnie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 134 | 1.0 | net, global, server, live | `auth` | `providers` | odporne na zmiany wersji |

```c
int32_t calcite_v1_auth_complete(uint64_t ctx, uint64_t connection, uint32_t accept, const uint8_t* profile_ptr, size_t profile_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Bieżące połączenie w zakresie net lub token odroczonego logowania w zakresie global. |
| `accept` | `bool` | Zezwól na dołączenie. |
| `profile` | `bytes` | Bezimienny znacznik złożony NBT z polami `uuid` (tablica czterech liczb typu int), `name` (ciąg znaków) oraz `properties` (lista znaczników złożonych z polami tekstowymi `name`, `value` i opcjonalnym `signature`) lub komponent tekstowy z powodem odmowy pod kluczem `reason`. |

W razie powodzenia zwraca 0.

## packet_intercept_for

Włącza lub wyłącza jedną z reguł wtyczki dotyczących przechwytywania pakietów wysyłanych do klienta. Można zmienić ustawienie dla jednego połączenia lub dla wszystkich, w tym przyszłych. Zmiana dla wszystkich połączeń usuwa też ustawienia indywidualne. Początkowo przechwytywanie jest włączone dla wszystkich połączeń. Podczas ładowania można ustawić stan początkowy wyłącznie dla wszystkich połączeń naraz. W kontekście net zmiana obejmuje pakiety wysłane po zakończeniu wywołania, w zakresie server to, co w kolejności wywołania wysłano po niej, a w pozostałych kontekstach obowiązuje od początku następnego ticka. Funkcja zwraca `bad_handle`, jeśli subskrypcja nie dotyczy przechwytywania przez tę wtyczkę pakietów kierowanych do klienta lub klucz nie jest uchwytem połączenia. Jeśli połączenie już nie istnieje, zwraca `stale_handle`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 160 | 1.0 | global, region, net, server, live | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_packet_intercept_for(uint64_t ctx, uint64_t subscription, uint64_t connection, uint32_t on);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `subscription` | [`handle:subscription`](README.md#handles) | Subskrypcja przechwytywania pakietów kierowanych do klienta uzyskana z `packet_intercept`. |
| `connection` | `u64` | Uchwyt połączenia lub 0 dla wszystkich połączeń. |
| `on` | `bool` | Czy przechwytywać pakiety objęte tą regułą. |

W razie powodzenia zwraca 0.

## connection_translate

Podczas obsługi pakietu uzgadniania przyznaje tej wtyczce wyłączność na translację surowych ramek bieżącego połączenia. Po przejęciu połączenia każda ramka przychodząca w fazie sprawdzania statusu, logowania, konfiguracji lub gry trafia do wtyczki w wywołaniu `frame`, zanim Calcite ją zdekoduje. Każda ramka wychodząca z Calcite trafia do wtyczki w wywołaniu `frame` po zakodowaniu. Dotyczy to również pakietów przeznaczonych wyłącznie do obserwacji i pakietów zmiany stanu. Funkcja zwraca `denied` w `PRIORITY_OBSERVE`, `wrong_phase` poza obsługą pakietu uzgadniania, `bad_argument` dla niedodatniego numeru protokołu lub nieznanego bitu flagi, `conflict`, jeśli inna wtyczka przejęła już połączenie, oraz `stale_handle` dla innego połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 206 | 1.3 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_connection_translate(uint64_t ctx, uint64_t connection, int32_t client_protocol, uint32_t flags);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Bieżące połączenie. |
| `client_protocol` | `i32` | Wersja protokołu używana przez klienta (liczba dodatnia). |
| `flags` | [`enum:TranslateFlag`](types.md#translateflag) | Maska bitowa opcji `TranslateFlag` (0 oznacza standardową translację). |

W razie powodzenia zwraca 0.

## frame_replace

Zastępuje zarówno ID, jak i treść pakietu z bieżącego wywołania `frame`. Calcite dekoduje zmieniony pakiet przychodzący jako pakiet serverbound z nowym ID. Zmieniony pakiet wychodzący trafia bezpośrednio do klienta bez ograniczeń dotyczących pakietów przeznaczonych tylko do obserwacji lub ID pakietów serwera. Funkcja zwraca `wrong_phase` poza wywołaniem `frame` w kierunku serverbound lub clientbound, `bad_argument` dla ID pakietu powyżej `0x7FFFFFFF` lub treści większej niż 2 MiB oraz `budget_exceeded` po przekroczeniu limitu 8 MiB zmian na wywołanie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 207 | 1.3 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_frame_replace(uint64_t ctx, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `packet` | `u32` | Nowe ID pakietu w protokole sieciowym. |
| `data` | `bytes` | Nowa treść pakietu bez długości i ID pakietu. |

W razie powodzenia zwraca 0.

## frame_emit

Wysyła surową ramkę protokołu przez połączenie przejęte przez tę wtyczkę za pomocą `connection_translate`. Ramki `clientbound` trafiają bezpośrednio do klienta zgodnie z kolejnością wywołań tej funkcji, `connection_set_encryption` i `connection_set_compression`. Ramki `serverbound` trafiają bezpośrednio do procedury obsługi pakietów przychodzących w Calcite bez ponownego wywoływania `frame`. W zakresie `global` ramkę przetwarza wątek sieciowy. Funkcja zwraca `denied`, jeśli ta wtyczka nie przejęła połączenia lub działa w `PRIORITY_OBSERVE`, `wrong_phase` w wywołaniach `closed` i dostawcy uwierzytelniania lub dla ramki `serverbound` w `accepted`, `bad_argument` dla nieprawidłowego kierunku, ID pakietu powyżej `0x7FFFFFFF` lub treści większej niż 2 MiB, `stale_handle`, jeśli połączenie już nie istnieje, oraz `budget_exceeded` po przekroczeniu limitu 8 MiB zmian na wywołanie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 208 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_frame_emit(uint64_t ctx, uint64_t connection, uint32_t direction, uint32_t packet, const uint8_t* data_ptr, size_t data_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Przejęte połączenie. |
| `direction` | [`enum:Direction`](types.md#direction) | Kierunek przesyłania ramki. Wartość serverbound przekazuje ją do Calcite, a clientbound wysyła ją do klienta. |
| `packet` | `u32` | ID pakietu w protokole sieciowym. |
| `data` | `bytes` | Treść pakietu bez długości i ID pakietu. |

W razie powodzenia zwraca 0.

## connection_state_read

Odczytuje prywatny bufor bajtów tej wtyczki zapisany dla połączenia `connection`. Jeśli wtyczka niczego jeszcze nie zapisała, zwraca pusty ciąg bajtów. Każda wtyczka ma oddzielny stan, który jest automatycznie zwalniany po zamknięciu połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 209 | 1.3 | net, region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_connection_state_read(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie. |

Wynik: `bytes`. Zapisane bajty lub pusty ciąg, jeśli niczego nie zapisano.

## connection_state_write

Zapisuje prywatny bufor bajtów tej wtyczki dla połączenia `connection` (do 256 KiB, pusty ciąg czyści bufor). Kolejne odczyty w tym samym wywołaniu od razu widzą zmianę. Dane pozostają dostępne między wywołaniami dla tego połączenia aż do rozłączenia. Funkcja zwraca `wrong_phase` w wywołaniach `closed` lub dostawcy uwierzytelniania.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 210 | 1.3 | net, region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_connection_state_write(uint64_t ctx, uint64_t connection, const uint8_t* data_ptr, size_t data_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie. |
| `data` | `bytes` | Bajty do zapisania (maksymalnie 256 KiB, pusty ciąg czyści bufor). |

W razie powodzenia zwraca 0.

## connection_protocol_set

Ustawia zapisaną dla bieżącego połączenia wersję protokołu klienta. Wersję tę zwraca `connection_info`. W trybie online służy ona do wyprowadzania klucza sesji X25519 podczas logowania. Funkcja zwraca `denied` w `PRIORITY_OBSERVE` lub jeśli inna wtyczka przejęła połączenie przez `connection_translate`, `bad_argument` dla niedodatniego numeru protokołu, `wrong_phase` w wywołaniach `closed`, `accepted` i dostawcy uwierzytelniania, po rozpoczęciu szyfrowania podczas logowania lub w fazie konfiguracji albo gry oraz `stale_handle` dla innego połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 211 | 1.3 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_connection_protocol_set(uint64_t ctx, uint64_t connection, int32_t protocol);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Bieżące połączenie. |
| `protocol` | `i32` | Wersja protokołu klienta (liczba dodatnia). |

W razie powodzenia zwraca 0.

## connection_info

Zwraca metadane połączenia `connection` w postaci bezimiennego złożonego znacznika NBT w formacie binarnym. Zawiera on pola `handle` (Long, uchwyt aktywnego połączenia), `protocol` (Int, protokół klienta), `server_protocol` (Int), `server_version` (String), `state` (Int, `ProtocolState`), `online_mode` (Byte), `velocity_forwarding` (Byte), `compression_threshold` (Int, próg skonfigurowany na serwerze lub -1 przy wyłączonej kompresji), `encrypted` (Byte), `compressed` (Byte), `translated` (Byte), `host` (String, adres, z którym połączył się klient), `typed_host` (String, adres wpisany przez gracza, różniący się od `host` w przypadku przekierowania przez rekord SRV, zgłaszany tylko przez klientów od wersji 26.4, a w pozostałych przypadkach równy `host`), `port` (Int), `peer_ip` (String), `peer_port` (Int), a od wersji 1.900 także `transferred` (Byte, czy klienta przysłał tu inny serwer), `brand` (String, jak przedstawia się klient, pole nie występuje, dopóki tego nie zgłosi), `channels` (List wartości String, kanały niestandardowych danych zgłoszone przez klienta) i `options` (Compound, własne opcje klienta): `locale` (String), `view_distance` (Int), `chat_visibility` (String: `full`, `system` lub `hidden`), `chat_colors` (Byte), `skin_parts` (Int, po jednym bicie), `main_hand` (String: `left` lub `right`), `text_filtering` (Byte), `server_listing` (Byte) i `particles` (String: `all`, `decreased` lub `minimal`) oraz, dopóki wtyczka nazywa gracza inaczej, `display_name`, komponent tekstowy, i `display_end` (String), kody `§`, którymi się kończy. Gdy wtyczka je ustawi, `header` i `footer`, komponenty tekstowe, to tekst nad i pod listą gracza, a `tab_count` (Int) mówi, ile razy go ustawiono.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 212 | 1.3 | net, region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_connection_info(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie. |

Wynik: `bytes`. Bezimienny złożony znacznik NBT w formacie binarnym z metadanymi połączenia i protokołu serwera.

## connection_disconnect

Prawidłowo zamyka połączenie `connection` z podaniem powodu `reason`. Wysyła pakiet rozłączenia odpowiedni dla bieżącego stanu (`login_disconnect` podczas uzgadniania połączenia w celu logowania lub przeniesienia oraz podczas logowania, `disconnect` podczas konfiguracji lub gry). W fazie sprawdzania statusu lub przed otrzymaniem pakietu uzgadniania zamyka połączenie bez wysyłania pakietu. Umożliwia wtyczkom zastąpienie domyślnej odpowiedzi Calcite odrzucającej klienta z niezgodną wersją. Zwraca `denied` w `PRIORITY_OBSERVE` oraz `wrong_phase` w wywołaniach `closed` i dostawcy uwierzytelniania lub podczas trwającej już translacji pakietu rozłączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 213 | 1.3 | net, global, server, live | `raw_packets` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_connection_disconnect(uint64_t ctx, uint64_t connection, const uint8_t* reason_ptr, size_t reason_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie do zamknięcia. |
| `reason` | `bytes` | Powód rozłączenia w postaci komponentu tekstowego NBT lub pusta wartość, aby użyć domyślnego komunikatu o rozłączeniu. |

W razie powodzenia zwraca 0.

## connection_set_encryption

Włącza szyfrowanie transmisji AES-128-CFB8 dla połączenia przejętego przez tę wtyczkę za pomocą `connection_translate`. Zmiana następuje ściśle według kolejności wywołań tej funkcji i `frame_emit`. Podaj 16 bajtów dla szyfrowania symetrycznego sprzed wersji 26.4 (`in_key = in_iv = out_key = out_iv = secret`) lub 64 bajty (`in_key[16] || in_iv[16] || out_key[16] || out_iv[16]`) dla szyfrowania z oddzielnymi kluczami w wersjach 26.4+. Funkcja zwraca `denied`, jeśli ta wtyczka nie przejęła połączenia, `bad_argument` dla każdej innej długości oraz `wrong_phase` poza fazą logowania lub gdy szyfrowanie jest już aktywne.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 214 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_connection_set_encryption(uint64_t ctx, uint64_t connection, const uint8_t* keys_ptr, size_t keys_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Przejęte połączenie. |
| `keys` | `bytes` | 16 bajtów (wspólny sekret) lub 64 bajty (`in_key`, `in_iv`, `out_key`, `out_iv`). |

W razie powodzenia zwraca 0.

## connection_set_compression

Ustawia kompresję zlib przesyłanych danych dla połączenia przejętego przez tę wtyczkę za pomocą `connection_translate`. Zmiana następuje ściśle według kolejności wywołań tej funkcji i `frame_emit`. Podaj nieujemny próg w bajtach, aby włączyć kompresję, lub -1, aby ją wyłączyć. Funkcja zwraca `denied`, jeśli ta wtyczka nie przejęła połączenia, oraz `bad_argument` dla progu poniżej -1.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 215 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_connection_set_compression(uint64_t ctx, uint64_t connection, int32_t threshold);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Przejęte połączenie. |
| `threshold` | `i32` | Próg kompresji w bajtach lub -1, aby wyłączyć kompresję. |

W razie powodzenia zwraca 0.

## connection_login_complete

Kończy logowanie dla połączenia przejętego przez tę wtyczkę za pomocą `connection_translate` i `TRANSLATE_FLAG_OWN_LOGIN`. Calcite przeprowadza standardowe kontrole dostępu (`pre_auth`, blokady, biała lista, limit graczy, zdarzenie `player_login` i obsługa powtórnego logowania) bez wysyłania pakietów logowania wersji 26.4.1. Następnie domyślnie przechodzi od razu do konfiguracji lub czeka w stanie `ProtocolSwitching` na `login_acknowledged`, jeśli `enter_configuration` ma wartość 0. Funkcja zwraca `denied`, jeśli ta wtyczka nie przejęła połączenia z opcją `own_login` lub działa w `PRIORITY_OBSERVE`, `wrong_phase` poza fazą logowania, w wywołaniu `closed` lub jeśli rozpoczęto już kończenie logowania, a także `bad_argument` w przypadku nieprawidłowego znacznika złożonego profilu (rozmiar powyżej 1 MiB, nieprawidłowa nazwa użytkownika, ponad 16 właściwości lub pola `name`/`value`/`signature` właściwości dłuższe niż odpowiednio 64/32767/1024 jednostki kodowe UTF-16).

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 216 | 1.3 | net, global, server, live | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_connection_login_complete(uint64_t ctx, uint64_t connection, const uint8_t* profile_ptr, size_t profile_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Przejęte połączenie. |
| `profile` | `bytes` | Bezimienny złożony znacznik NBT w formacie binarnym z wymaganym polem `name` (String) i opcjonalnymi polami `uuid` (String z łącznikami lub złożony z 32 cyfr szesnastkowych albo 4-elementowa tablica IntArray), `properties` (List zawierająca do 16 znaczników złożonych `{name, value, signature?}`) oraz `enter_configuration` (Byte lub Int, domyślnie 1). |

W razie powodzenia zwraca 0.

## registry_remap_fallback

Ustawia dla jednego rejestru w bieżącym połączeniu zastępcze mapowanie typu wiele do jednego dla danych wychodzących. Kilka identyfikatorów serwera może odpowiadać jednemu identyfikatorowi klienta, np. nowsze bloki można zastąpić kamieniem. Zastępuje dotychczasowe mapowanie wzajemnie jednoznaczne lub zastępcze tego rejestru. Dla `block` pary mają postać `(server_block_state_id, client_block_state_id)`, a dla pozostałych rejestrów `(server_id, client_id)`. Puste mapowanie usuwa aktywne mapowanie zastępcze, zachowując wzajemnie jednoznaczne mapowanie `registry_remap`. Funkcja zwraca `denied` przy priorytecie `PRIORITY_OBSERVE` oraz `wrong_phase` w funkcjach przechwytujących pakiety poza fazą uzgadniania połączenia, w wywołaniach `closed` i `accepted` oraz w wywołaniach dostawcy uwierzytelniania. Zwraca `bad_argument` dla nieznanego rejestru, długości niepodzielnej przez 8, powtórzonego identyfikatora serwera lub identyfikatora klienta spoza zakresu, a `stale_handle` dla innego połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 217 | 1.3 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_registry_remap_fallback(uint64_t ctx, uint64_t connection, uint32_t registry, const uint8_t* mapping_ptr, size_t mapping_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Bieżące połączenie. |
| `registry` | [`enum:Registry`](types.md#registry) | Rejestr. |
| `mapping` | `bytes` | Pary liczb `u32` w porządku little-endian. Najpierw identyfikator serwera (dla `block` identyfikator stanu bloku), potem zastępczy identyfikator klienta. |

W razie powodzenia zwraca 0.

## custom_payload_channel

Wskazuje kanał bieżących danych niestandardowych. Numeryczny identyfikator celu i bajty danych pozostają bez zmian. Funkcja zwraca `wrong_phase` poza sieciowym wywołaniem zwrotnym `message` dla kanału należącego do tej wtyczki, w tym podczas zadania konfiguracyjnego.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 240 | 1.6 | net | `modded_clients` | `modded_clients` | odporne na zmiany wersji |

```c
int32_t calcite_v1_custom_payload_channel(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `str`. Pełne ID kanału wraz z przestrzenią nazw.

## connection_server_steers

Określa, czy serwer ma obliczać ruch wierzchowca lub pojazdu, którym steruje gracz na połączeniu `connection`. Opcja jest przeznaczona dla klientów z translacją protokołu z wersji, w których klient jeszcze nie obliczał tego ruchu samodzielnie. Po jej włączeniu serwer porusza koniem, wielbłądem, świnią, magmołazem, łodzikiem, szczęśliwym ghastem, łodzią lub tratwą tak jak współczesny klient, na podstawie klawiszy z ostatniego pakietu `player_input`, kierunku patrzenia gracza i jego poleceń skoku na wierzchowcu. Przesyła ruch graczowi tak samo jak pozostałym obserwatorom i ignoruje jego pakiety `move_vehicle` dotyczące tego wierzchowca lub pojazdu. Opcja jest domyślnie wyłączona. Ustawienie obowiązuje do następnej zmiany lub zamknięcia połączenia. Funkcja zwraca `denied` w `PRIORITY_OBSERVE` lub jeśli ta wtyczka nie przejęła połączenia przez `connection_translate`, `wrong_phase` poza fazą gry oraz w wywołaniach `closed`, `accepted` i dostawcy uwierzytelniania, a także `stale_handle` dla innego połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 267 | 1.12 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_connection_server_steers(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Bieżące połączenie przejęte przez tę wtyczkę. |
| `on` | `bool` | Czy serwer ma obliczać ruch wierzchowca lub pojazdu, którym steruje gracz. |

W razie powodzenia zwraca 0.

## connection_clicks_by_item

Określa, czy stos, dla którego `container_click` na połączeniu `connection` nie podaje żadnych komponentów, ma być porównywany wyłącznie według rodzaju i liczby przedmiotów. Opcja jest przeznaczona dla klientów z translacją protokołu, którzy nie mogą przekazać komponentów w formacie serwera. Calcite porównuje stan zgłoszony przez klienta przy kliknięciu ze stanem na serwerze i wysyła różnice. Po włączeniu tej opcji `no components` oznacza `not known` zamiast `none`, więc serwer nie wysyła ponownie stosu z zaklęciem lub własną nazwą po każdym kliknięciu. Jeśli klient zgłosi ustawienie lub usunięcie choć jednego komponentu, porównanie nadal obejmuje cały stos. Niezależnie od ustawienia kliknięcia przenoszą stosy przechowywane na serwerze, a nieaktualne ID stanu powoduje ponowne wysłanie całości. Opcja jest domyślnie wyłączona. Ustawienie obowiązuje do następnej zmiany lub zamknięcia połączenia. Funkcja zwraca `denied` w `PRIORITY_OBSERVE` lub jeśli ta wtyczka nie przejęła połączenia przez `connection_translate`, `wrong_phase` poza fazą gry oraz w wywołaniach `closed`, `accepted` i dostawcy uwierzytelniania, a także `stale_handle` dla innego połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 268 | 1.13 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_connection_clicks_by_item(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Bieżące połączenie przejęte przez tę wtyczkę. |
| `on` | `bool` | Czy stosy bez komponentów mają być porównywane wyłącznie według rodzaju i liczby przedmiotów. |

W razie powodzenia zwraca 0.

## connection_use_once

Określa, czy jedno kliknięcie klienta z translacją protokołu może skutkować tylko jednym użyciem. Na kliknięcie przypadają maksymalnie cztery próby w następującej kolejności. Najpierw gracz używa głównej ręki na bloku lub bycie, potem samej głównej ręki, następnie drugiej ręki na tym samym celu i wreszcie samej drugiej ręki. Klient w wersji zgodnej z serwerem kończy na pierwszej obsłużonej próbie lub pierwszym niepowodzeniu na bloku. Starszy klient, któremu zamiast nieznanego bloku lub przedmiotu pokazano inny, może błędnie ocenić wynik i próbować dalej. Po włączeniu opcji dalsze próby w ramach zakończonego kliknięcia nie mają skutku. Serwer potwierdza ich numery sekwencyjne i ponownie wysyła ekwipunek oraz kliknięte bloki. Jeśli próba pozostaje bez rozstrzygnięcia, serwer rozpatruje następną. Próby należą do tego samego kliknięcia, jeśli następują w tym samym lub następnym ticku, a między nimi wystąpiły co najwyżej zamachy ręką, odpowiedzi na pakiety podtrzymujące połączenie i pingi oraz potwierdzenia odbioru partii chunków. Przed `use_item` dopuszczalny jest też jeden pakiet `move_player_pos_rot` z bieżącą pozycją gracza lub dowolną pozycją podczas jazdy, wraz z odpowiadającym mu `client_tick_end`. Po próbie na bloku lub bycie liczy się to przez 10 ticków, jeśli w międzyczasie nie było nawet zamachu ręką, bo pakiet zgubiony po drodze jest wysyłany ponownie później. Dotyczy to tylko wtyczki skompilowanej dla API 1.179 lub nowszego, niezależnie od tego, co deklaruje jej `plugin.toml`. Jeśli pomijasz zamach ręką, wyślij w jego miejscu `client_tick_end`, bo to zamach mówi, że gra klienta sama przyjęła kliknięcie. Próba anulowana przez wtyczkę nie liczy się jako obsłużona. Opcja jest domyślnie wyłączona. Ustawienie obowiązuje do następnej zmiany lub zamknięcia połączenia. Funkcja zwraca `denied` w `PRIORITY_OBSERVE` lub jeśli ta wtyczka nie przejęła połączenia przez `connection_translate`, `wrong_phase` poza fazą gry oraz w wywołaniach `closed`, `accepted` i dostawcy uwierzytelniania, a także `stale_handle` dla innego połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 269 | 1.14 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_connection_use_once(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Bieżące połączenie przejęte przez tę wtyczkę. |
| `on` | `bool` | Czy do końca kliknięcia pomijać dalsze próby po pierwszym obsłużonym użyciu. |

W razie powodzenia zwraca 0.

## connection_resend

Ponownie wysyła klientowi z translacją protokołu te chunki i przedmioty, które klient już ma, gdy od tej chwili mają wyglądać inaczej, np. po przyjęciu paczki zasobów. Po udanym wywołaniu serwer wysyła najpierw najbliższe chunki, w tempie, w jakim klient je odbiera, wykorzystując przepustowość pozostałą po wysłaniu nowych chunków. Przedmioty z ekwipunku i otwartego menu wysyła od razu. Każdy chunk trafia do wtyczki jak każda inna ramka, w postaci pakietu `level_chunk_with_light` z zawartością chunku w chwili wysyłania. Klient zachowuje w tym czasie swoje chunki, więc serwer nadal przesyła zmiany i ruch w ich obrębie. Nie wysyła ponownie chunków oddalonych od gracza o więcej niż 33 chunki wzdłuż którejkolwiek osi. Ponowne wywołanie przed końcem wysyłania rozpoczyna cały proces od nowa. Funkcja zwraca `denied` w `PRIORITY_OBSERVE` lub jeśli ta wtyczka nie przejęła połączenia przez `connection_translate`, `wrong_phase` poza fazą gry oraz w wywołaniach `closed`, `accepted` i dostawcy uwierzytelniania, a także `stale_handle` dla innego połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 274 | 1.16 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_connection_resend(uint64_t ctx, uint64_t connection);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Bieżące połączenie przejęte przez tę wtyczkę. |

W razie powodzenia zwraca 0.

## pack_registry_send

W fazie konfiguracji wysyła klientowi rejestr z paczek danych, którego mod klienta oczekuje od każdego serwera. Chodzi o rejestr dodawany przez mod do `RegistryDataLoader.SYNCHRONIZED_REGISTRIES`. Wpisami rejestru są pliki `.json` z folderu `data/<namespace>/<folder>/` i jego podfolderów we włączonych paczkach danych. ID pliku ma postać `<namespace>:<path>` bez rozszerzenia `.json`. Dla każdego ID obowiązuje plik z ostatniej paczki, która go zawiera. Klient otrzymuje wpisy posortowane według ID, z danymi JSON w formacie NBT. Pola o wartości null są pomijane. Jeśli pliku nie można wysłać, serwer odnotowuje to w dzienniku i pomija plik. Dotyczy to plików w formacie innym niż JSON, zawierających null na liście lub większych niż 1 MiB. Jeśli nie ma żadnych plików, klient otrzymuje pusty rejestr. Wysyłka następuje po zakończeniu wywołania, z zachowaniem kolejności względem niestandardowych danych wysyłanych w tym samym wywołaniu. Rejestr jest wysyłany tylko raz na konfigurację, niezależnie od liczby wywołań. Funkcja zwraca `bad_argument` dla nieprawidłowej nazwy lub folderu, `wrong_phase` poza fazą konfiguracji i `denied` dla rejestru, który serwer wysyła samodzielnie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 420 | 1.22 | net | `modded_clients` | `modded_clients` | odporne na zmiany wersji |

```c
int32_t calcite_v1_pack_registry_send(uint64_t ctx, uint64_t connection, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* folder_ptr, size_t folder_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie. |
| `registry` | `str` | Nazwa rejestru, np. `mymod:gem_type`. |
| `folder` | `str` | Folder w każdej przestrzeni nazw, np. `mymod/gem_type`. |

W razie powodzenia zwraca 0.

## connection_resend_chunk

Ponownie wysyła klientowi z translacją protokołu jeden z chunków, które klient już ma. Przydaje się, gdy klient lepiej sobie radzi z całym chunkiem niż z listą zmian. Na przykład w wersjach do 1.13.2 włącznie gra samodzielnie oblicza oświetlenie każdego bloku z `section_blocks_update` i zawiesza się przy dużej podłodze wysoko nad ziemią. Po udanym wywołaniu serwer wysyła chunk przed chunkami z kolejki `connection_resend`, wykorzystując przepustowość pozostałą po wysłaniu nowych chunków. Robi to, gdy tylko obliczenia oświetlenia uwzględnią zmiany sprzed wywołania, zwykle w ciągu kilku ticków. Pakiet `level_chunk_with_light` zawiera stan chunku w chwili wysyłania i trafia do wtyczki jak każda inna ramka. Klient zachowuje w tym czasie chunk, więc serwer nadal przesyła zmiany i ruch w jego obrębie. Jeśli żądanie zostanie ponowione w trakcie oczekiwania, serwer wyśle chunk najwyżej dwa razy, za ostatnim razem z uwzględnieniem wszystkich zmian sprzed ostatniego wywołania. Gdy w kolejce czekają już 1,024 chunki, kolejne żądanie powoduje ponowne wysłanie wszystkich chunków, które klient ma, tak jak w `connection_resend`. Serwer niczego nie wysyła, jeśli klient nie ma danego chunku lub jeśli jest on oddalony od gracza o więcej niż 33 chunki wzdłuż którejkolwiek osi. Funkcja zwraca `bad_argument` dla chunku poza granicami świata, `denied` w `PRIORITY_OBSERVE` lub jeśli ta wtyczka nie przejęła połączenia przez `connection_translate`, `wrong_phase` poza fazą gry oraz w wywołaniach `closed`, `accepted` i dostawcy uwierzytelniania, a także `stale_handle` dla innego połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 426 | 1.26 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_connection_resend_chunk(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Bieżące połączenie przejęte przez tę wtyczkę. |
| `chunk_x` | `i32` | Współrzędna X chunku, czyli współrzędna X bloku podzielona przez 16 i zaokrąglona w dół. |
| `chunk_z` | `i32` | Współrzędna Z chunku. |

W razie powodzenia zwraca 0.

## connection_resend_light

Ponownie wysyła klientowi z translacją protokołu oświetlenie kilku sekcji chunku, który klient już ma. Przydaje się, gdy klient widzi inny blok w miejscu bloku, którego nie zna. Klient samodzielnie oblicza światło wokół zmienionego bloku na podstawie tego, który widzi, więc lampa pokazana jako blok bez światła pozostaje ciemna. Po udanym wywołaniu klient otrzymuje `light_update` ze światłem nieba i bloków w tych sekcjach, gdy tylko obliczenia oświetlenia uwzględnią wszystkie zmiany sprzed wywołania, zwykle w następnym ticku. Pakiet trafia do wtyczki jak każda inna ramka. Kolejne wywołania dla tego samego chunku do tego czasu są łączone w jedno i obejmują wszystkie sekcje od najniższej do najwyższej z żądanych. To, o co wtyczka poprosi, gdy trwają już obliczenia dla pierwszego żądania, serwer wysyła po nim jako jeszcze jeden pakiet. Gdy na oświetlenie czekają już 1,024 chunki, kolejne żądanie powoduje ponowne wysłanie wszystkich chunków, które klient ma, tak jak w `connection_resend`. Serwer niczego nie wysyła, jeśli klient nie ma danego chunku lub jeśli jest on oddalony od gracza o więcej niż 33 chunki wzdłuż którejkolwiek osi. Funkcja zwraca `bad_argument` dla chunku poza granicami świata lub gdy `highest_section` jest niżej niż `lowest_section`, `denied` w `PRIORITY_OBSERVE` lub jeśli ta wtyczka nie przejęła połączenia przez `connection_translate`, `wrong_phase` poza fazą gry oraz w wywołaniach `closed`, `accepted` i dostawcy uwierzytelniania, a także `stale_handle` dla innego połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 434 | 1.38 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_connection_resend_light(uint64_t ctx, uint64_t connection, int32_t chunk_x, int32_t chunk_z, int32_t lowest_section, int32_t highest_section);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Bieżące połączenie przejęte przez tę wtyczkę. |
| `chunk_x` | `i32` | Współrzędna X chunku, czyli współrzędna X bloku podzielona przez 16 i zaokrąglona w dół. |
| `chunk_z` | `i32` | Współrzędna Z chunku. |
| `lowest_section` | `i32` | Współrzędna Y najniższej sekcji, czyli współrzędna Y bloku podzielona przez 16 i zaokrąglona w dół. Sekcja tuż pod światem też ma oświetlenie, a wszystko poniżej jest pomijane. |
| `highest_section` | `i32` | Współrzędna Y najwyższej sekcji. Sekcja tuż nad światem też ma oświetlenie, a wszystko powyżej jest pomijane. |

W razie powodzenia zwraca 0.

## net_payload_kind

Określa dane wejściowe bieżącego wywołania `config_task` lub `message`. Zachowuje cel i bajty wejściowe. Zwraca `wrong_phase` poza wywołaniami dla własnych kanałów lub zadań wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 531 | 1.150 | net | `modded_clients` | `modded_clients` | odporne na zmiany wersji |

```c
int32_t calcite_v1_net_payload_kind(uint64_t ctx, uint32_t* out);
```

Wynik: [`enum:NetPayloadKind`](types.md#netpayloadkind). Rodzaj danych wejściowych tego wywołania.

## frame_next

Przechodzi w tym samym wywołaniu `frame` do następnego pakietu czekającego na tłumacza. Calcite zatrzymuje pakiety gry wysyłane klientowi przejętemu z flagą `batch_frames` i przekazuje je razem, najpóźniej z końcem ticku, więc jedno wywołanie może odpowiedzieć na wiele z nich. To, co wywołanie zrobiło dla poprzedniego pakietu, pozostaje odpowiedzią na niego. Od tej chwili `packet_read`, `packet_replace`, `packet_cancel`, `frame_replace` i `frame_emit` dotyczą następnego, który znów ma cały limit zmian 8 MiB. Daje 0, gdy w tym wywołaniu nie ma już nic do wzięcia: to, co nadal czeka, przychodzi w osobnym wywołaniu. Status to długość treści pakietu. `connection_frames` z SDK wywołuje ją samo. Zwraca `wrong_phase` poza wywołaniem `frame` serverbound lub clientbound.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 613 | 1.181 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_frame_next(uint64_t ctx, uint64_t* out);
```

Wynik: `u64`. Cel pakietu, spakowany tak jak cel wywołania `frame`, albo 0, gdy żadnego nie ma.

## connection_loads_pack

Informuje, że klient z translacją protokołu zaczyna wczytywać paczkę zasobów, a przy wyłączonym `on`, że znów odpowiada. Dotyczy każdej paczki, której Calcite nie oferuje samo, niezależnie od tego, czy oferuje ją ta wtyczka, czy inna przez `packet_send`. Gra do wersji 1.12.2 włącznie zatrzymuje się na czas wczytywania paczki. Nic nie odczytuje i nie odpowiada na pakiety keep-alive, więc wolny komputer zostałby z tego powodu rozłączony. Po włączeniu klient może nie odpowiadać przez liczbę sekund z ustawienia `resource-pack-load-seconds` w `calcite.properties`, domyślnie 120, licząc od wywołania. Włącz to, gdy klient przyjmuje paczkę, i ponownie, gdy zgłasza, że ją pobrał. Dopiero wtedy stara gra zaczyna ją wczytywać. Ponowne włączenie nic nie daje, jeśli od poprzedniego razu nic nie odczytano od klienta. Wyłącz to, gdy tylko klient znów odpowiada, bo inaczej ten, który potem zniknie, zajmuje miejsce do końca czasu. Kończy to czas wszystkich wczytywanych paczek. Gdy paczkę oferuje Calcite grze do wersji 1.12.2 włącznie, samo odczytuje odpowiedzi klienta. Zwraca `denied` w `PRIORITY_OBSERVE` lub gdy ta wtyczka nie przejęła połączenia przez `connection_translate`, `wrong_phase` poza konfiguracją i rozgrywką oraz w wywołaniach `closed`, `accepted` i dostawców uwierzytelniania, a `stale_handle` dla innego połączenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 614 | 1.183 | net | `raw_packets` | `raw_packets` | zależne od wersji protokołu |

```c
int32_t calcite_v1_connection_loads_pack(uint64_t ctx, uint64_t connection, uint32_t on);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Bieżące połączenie przejęte przez tę wtyczkę. |
| `on` | `bool` | Czy klient zaczyna wczytywać paczkę, czy znów odpowiada. |

W razie powodzenia zwraca 0.

## channel_open

Otwiera w dowolnym momencie kanał niestandardowych danych w fazie gry, po zakończeniu wywołania. W odróżnieniu od kanału z `channel_register` może go mieć otwartego dowolna liczba wtyczek. Klienci, zarówno obecni w grze, jak i dołączający, dowiadują się o nim z `minecraft:register`, a to, co nim wyślą, wywołuje `client_payload`. Wyłączona lub przeładowana wtyczka zwalnia swoje kanały. Zwraca `conflict` dla kanału zarejestrowanego przez wtyczkę podczas wczytywania, `minecraft:register`, `minecraft:unregister` i kanałów Velocity.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1504 | 1.900 | global, server, live | `modded_clients` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_channel_open(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `channel` | `str` | ID kanału. |

W razie powodzenia zwraca 0.

## channel_close

Zwalnia kanał otwarty przez wtyczkę za pomocą `channel_open`. Klienci dowiadują się o tym, gdy żadna wtyczka nie ma go już otwartego, chyba że jakaś otworzyła go przez `channel_open_quietly` z `at_join`. Zwalnia też kanał z `channel_open_quietly`, o czym żaden klient się nie dowiaduje. Kanał, który nie jest otwarty, niczego nie zmienia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1505 | 1.900 | global, server, live | `modded_clients` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_channel_close(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `channel` | `str` | ID kanału. |

W razie powodzenia zwraca 0.

## player_send_payload

Po zakończeniu wywołania wysyła graczowi niestandardowe dane kanałem otwartym przez wtyczkę za pomocą `channel_open`. Zostają pominięte, jeśli według `connection_info` klient nie zgłosił kanału lub wtyczka nie ma go wtedy otwartego.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1506 | 1.900 | region, global, server, live | `modded_clients` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_send_payload(uint64_t ctx, uint64_t player, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `channel` | `str` | ID kanału. |
| `payload` | `bytes` | Dane do 1 MiB. |

W razie powodzenia zwraca 0.

## connection_go_on

Na początku następnego ticka zwalnia połączenie, które ta wtyczka wstrzymuje od `connection_configured` lub `login_profile`. Klient przechodzi dalej, gdy nie wstrzymuje go żadna inna wtyczka, a po `login_profile` funkcja obsługi, która go wstrzymała, otrzymuje zdarzenie ponownie. Nie robi nic z połączeniem, którego ta wtyczka nie wstrzymuje.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1642 | 1.900 | region, global, net, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_connection_go_on(uint64_t ctx, uint64_t connection);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie. |

W razie powodzenia zwraca 0.

## connection_act

Wykonuje czynność na połączeniu w fazie konfiguracji lub gry, na początku następnego ticka, w kolejności wywołań. `show_dialog` przyjmuje `dialog`, czyli ID okna dialogowego serwera albo całe okno, a bez niego zamyka otwarte. `store_cookie` przyjmuje `key` i `value`, czyli tablicę do 5120 bajtów. `ask_cookie` przyjmuje `key`, a odpowiedź przychodzi jako `cookie_answer`. `show_links` przyjmuje `links`, każdy z `type` od 0 do 9 lub `name` oraz z `url`. `report_details` przyjmuje `details`, czyli do 32 tekstów według tytułów, do raportów o awariach klienta. `transfer` przyjmuje `host` i `port` i nie wywołuje `player_transfer`. `disconnect` przyjmuje `reason`, czyli komponent tekstowy, i nie wywołuje `player_kick`. `payload` przyjmuje `channel`, otwarty przez wtyczkę za pomocą `channel_open`, i `payload`, czyli tablicę bajtów, i jest pomijane, jeśli klient nie zgłosił kanału. `reset_chat` każe klientowi w fazie konfiguracji zapomnieć podpisany czat. `add_pack` przyjmuje `id` paczki zasobów, czyli UUID jako cztery liczby całkowite, jej `url` oraz opcjonalnie `hash`, `required` i `prompt`, a to, co zrobi z nią klient, przychodzi jako `resource_pack_status`. `remove_pack` przyjmuje `id`, a bez niego usuwa wszystkie paczki. `transfer` i `disconnect` wymagają też `player_admin`, a `payload` wymaga `modded_clients`. Czynność, której jednak nie da się wykonać, np. z oknem, którego serwer nie ma, jest zapisywana w dzienniku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1643 | 1.900 | region, global, net, server, live | `world_write` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_connection_act(uint64_t ctx, uint64_t connection, const uint8_t* act_ptr, size_t act_len, const uint8_t* with_ptr, size_t with_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie. |
| `act` | `str` | Co zrobić. Inne słowo zwraca `bad_argument`. |
| `with` | `bytes` | Dane dla tej czynności, złożony tag NBT. |

W razie powodzenia zwraca 0.

## connection_mods

Zwraca mody, które według własnej deklaracji ma klient połączenia `connection`, jako bezimienną binarną listę NBT złożonych tagów z `id` (String) i `properties` (Compound), w którym każda wartość to String pod swoim ID. Klienci od wersji 26.4 wysyłają je na początku konfiguracji. Lista jest pusta dla klienta, który żadnych nie wysłał, co nie znaczy, że ich nie ma.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1644 | 1.900 | net, region, global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_connection_mods(uint64_t ctx, uint64_t connection, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Połączenie. |

Wynik: `bytes`. Bezimienna binarna lista NBT złożonych tagów.

## channel_open_quietly

Otwiera kanał tak jak `channel_open`, ale informuje o nim klientów tylko tak, jak robi to Paper. Przy otwieraniu i zamykaniu nikt nie jest powiadamiany. Z `at_join` każdy klient dowiaduje się przy dołączaniu, w jednym `minecraft:register` zaraz po marce w fazie konfiguracji i jednym zaraz po zalogowaniu w fazie gry. Paper robi tak dla kanałów, których słuchają jego wtyczki. Bez tego żaden klient nie jest informowany, tak jak dla kanału, którym wtyczka tylko wysyła. Wywołanie dla kanału, który wtyczka ma już otwarty dzięki jednej z tych funkcji, zmienia sposób informowania klientów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1663 | 1.900 | global, server, live | `modded_clients` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_channel_open_quietly(uint64_t ctx, const uint8_t* channel_ptr, size_t channel_len, uint32_t at_join);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `channel` | `str` | ID kanału. |
| `at_join` | `bool` | Czy klienci dowiadują się o nim przy dołączaniu. |

W razie powodzenia zwraca 0.
