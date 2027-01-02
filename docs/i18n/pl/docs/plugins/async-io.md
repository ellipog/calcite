---
title: Asynchroniczne operacje wejścia i wyjścia
description: Jak obsługiwać żądania HTTP, pliki, SQLite i gniazda poza wątkiem ticków oraz zapisywać wyniki do późniejszego odtworzenia.
---

# Asynchroniczne operacje wejścia i wyjścia

Na początku każdego ticka gry serwer zbiera wyniki zakończonych operacji i wywołuje funkcje `@io` w kolejności uchwytów, jeszcze przed `tick_start`. Włącz `record-inputs`, aby móc później odtworzyć wyniki.

Poproś o potrzebne uprawnienie, dodając `capabilities = ["files"]` do pliku `plugin.toml`. ABI wymaga uprawnienia `files` (`CAP_FILES`). Zapisz tekst `hello` w pliku `plugins/notes/files/note.txt`. Wszystkie ścieżki są względne wobec katalogu `plugins/<id>/files/`. Przy odczycie nie wysyłasz żadnych bajtów, stąd `[]` w przykładzie.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN}
import calcite.attrs.{every, io, plugin}
import calcite.kit
import calcite.kit.{FileOp, IoResult}

@plugin(id: "notes", name: "Notes", version: "0.1.0")
pub struct Notes {
    refresh: Refresh
    loaded: Loaded
}

@every(ticks: 1200)
pub fn refresh(ctx: GlobalCtx) ! AbiError {
    _ = try kit.file(ctx, FileOp.Read, String("note.txt"), [], Loaded.callback())
}

@io
pub fn loaded(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if r.ok {
        try kit.log(ctx, LOG_LEVEL_INFO, "Read {r.data.len()} bytes")
    } else {
        try kit.log(ctx, LOG_LEVEL_WARN, String("Read failed"))
    }
}
```

## Zlecanie operacji i odbieranie wyniku {#submission-and-completion}

Co 1200 ticków funkcja `refresh` zleca odczyt pliku. Operator `try` od razu przekazuje błąd `AbiError` do funkcji wywołującej, jeśli wtyczka nie ma uprawnienia lub ścieżka jest nieprawidłowa (np. `../note.txt`). Po odrzuceniu zlecenia host nie uruchamia funkcji zwrotnej.

Po przyjęciu zlecenia otrzymujesz uchwyt `AsyncOp`. Na same bajty musisz poczekać. Atrybut `@io` generuje `Loaded.callback()` na podstawie funkcji `loaded`. Uwzględnij oba składniki w strukturze `Notes`. Tak jak w przykładzie użyj `GlobalCtx` w obu funkcjach albo zleć operację z regionu i obsłuż wynik za pomocą funkcji z parametrem `RegionCtx`. Zlecenia z regionów czekają w kolejce do bariery synchronizacyjnej.

Plik odczytuje osobny wątek roboczy. Po zakończeniu odczytu sprawdź `r.ok`, zanim skorzystasz z `r.data`. Jeśli plik nie istnieje lub ma więcej niż 16 MiB, warunek `r.ok == false` jest spełniony, a przyczynę znajdziesz w `r.error`. Odczyt pustego pliku może się powieść.

Regionalna funkcja zwrotna jest powiązana z sesją gracza, który zainicjował operację. Jeśli gracz opuści serwer, funkcja nadal otrzyma wynik, ale straci lokalny dostęp do gracza.

Aby móc anulować operację, zachowaj jej uchwyt i w tej samej wtyczce wywołaj `try kit.cancel_io(ctx, op)`. Od chwili anulowania host odrzuca spóźnione wyniki. Nie może cofnąć już wykonanych czynności. Uchwyt zakończonego odczytu wygasa, gdy serwer po raz kolejny zbiera wyniki.

## Wywołania API {#the-calls}

Każdej funkcji, która rozpoczyna operację, przekazujesz numer funkcji zwrotnej, np. `Loaded.callback()`. Od razu otrzymujesz `AsyncOp`. Na początku jednego z kolejnych ticków host wywołuje odpowiednią funkcję `@io` i przekazuje jej wynik w postaci złożonego tagu NBT z polem `ok`. Dla HTTP wynik zawiera też `status`, `headers` i `body`, dla plików i wiadomości z gniazd pole `data`, a dla SQL pole `rows`. W razie błędu pole `error` zawiera przyczynę, a `ok` ma wartość fałsz. Typ `IoResult` odczytuje wynik i udostępnia treść odpowiedzi w `data`. Wyniki, które nadejdą w ticku, gdy wtyczka nie ma już czasu, czekają do następnego ticka i mają pierwszeństwo przed nowszymi. W przypadku gniazd na serwerze może tak czekać do 1024 wiadomości o łącznym rozmiarze do 8 MiB. Nadmiar host odrzuca i zapisuje o tym w dzienniku. W tabeli znajdziesz też funkcję z modułu `kit`, która obsługuje dane wywołanie.

Tylko instancja globalna może uruchomić `async_udp_listen`. Pozostałe wywołania są dostępne zarówno w globalnych, jak i w regionalnych funkcjach zwrotnych. Przy braku wymaganego uprawnienia próba rozpoczęcia operacji zwraca `missing_capability`. Jeśli wtyczka ma już 256 operacji w toku, otrzymasz `denied`. Nawet przy ustawieniu `require-trusted-plugins=true` wtyczka otrzymuje uprawnienia `files` i `sqlite` na żądanie. Uprawnienia `net_http`, `sockets` i `udp_listen` musi jej przyznać operator w pliku `plugins/capabilities.toml`.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `async_http(request, callback)` | Wysyła żądanie HTTP lub HTTPS. Złożony tag NBT opisujący żądanie zawiera `method` (domyślnie `GET`), `url`, listę `headers`, na której każdy nagłówek jest złożonym tagiem z polami `name` i `value`, oraz `body`. Funkcja `kit.http` buduje ten tag na podstawie wartości typu `Request`. Pole `redirects` określa maksymalną liczbę przekierowań (domyślnie 10). Przy wartości 0 otrzymasz w odpowiedzi samo przekierowanie. Limit czasu żądania wynosi 30 sekund lub mniej, jeśli ustawisz krótszy czas w `timeout_ms`. Treść odpowiedzi większa niż 16 MiB powoduje błąd. Wymaga `net_http`. | `bad_argument`, jeśli adres URL nie zaczyna się od `http://` ani `https://` lub zawiera spację. Ten sam błąd wystąpi, jeśli użyjesz metody `CONNECT`, podasz treść żądania przy `GET` lub `HEAD` albo ustawisz któryś z nagłówków `Host`, `Content-Length`, `Transfer-Encoding` lub `Connection`. Te nagłówki ustawia sam host. |
| `async_file(op, path, data, callback)` | Zależnie od wartości `FileOp` odczytuje, zapisuje lub usuwa plik, dopisuje do niego dane albo zwraca listę pozycji w katalogu. Wszystkie ścieżki są względne wobec `plugins/<id>/files/`. Zapis zastępuje cały plik. Przy zapisie i dopisywaniu powstają brakujące katalogi. Lista zawiera posortowane nazwy, po jednej w wierszu. W trybie `entries` przed każdą nazwą widnieją rozmiar w bajtach (−1 dla katalogu) i czas ostatniej modyfikacji w milisekundach od początku 1970 roku, np. `1532 1766390400000 house.nbt`. Lista pomija dowiązania. W SDK służy do tego funkcja `kit.file`. Wymaga `files`. | `bad_argument` przy nieznanej operacji lub danych większych niż 16 MiB. `denied`, jeśli ścieżka jest pusta, bezwzględna, dłuższa niż 512 bajtów albo zawiera pusty element, element kończący się `.` lub spacją, element `.` lub `..`, nazwę urządzenia Windows taką jak `NUL`, znak NUL bądź znak `\` lub `:`. Jeśli ścieżka prowadzi przez dowiązanie symboliczne, błąd pojawi się dopiero w wyniku operacji. Dotyczy to też nazw złożonych z prefiksu `.calcite-write-` i 32 cyfr szesnastkowych zapisanych małymi literami. Serwer najpierw zapisuje dane do takiego pliku i pomija go na liście. |
| `async_sql(sql, params, callback)` | Wykonuje jedną instrukcję z parametrami oznaczonymi przez `?` w bazie danych wtyczki w pliku `plugins/<id>/plugin.sqlite`. Pole `params` to lista złożonych tagów NBT. Każdy zawiera jedno z pól `int`, `real`, `text` lub `blob`, a pusty tag oznacza NULL. Pusty ciąg bajtów lub tag końcowy NBT oznacza brak parametrów. Pole `rows` zawiera tagi w tym samym formacie, a `last_insert_id` identyfikator ostatnio wstawionego wiersza. Funkcja `kit.sql` przyjmuje wartości typu `SqlValue`. Wymaga `sqlite`. | `bad_argument`, jeśli instrukcja jest pusta lub przekracza 1 MiB, rozmiar `params` przekracza 16 MiB albo parametrów jest więcej niż 1024. `bad_layout`, jeśli `params` nie jest ani pustym ciągiem bajtów, ani listą NBT, ani tagiem końcowym. |
| `async_socket(kind, address, callback)` | Nawiązuje połączenie TCP, UDP lub WebSocket (`kit.Socket`) z adresem `host:port` lub adresem URL zaczynającym się od `ws://` lub `wss://`. Każda odebrana wiadomość daje kolejny wynik tej samej operacji. Dane TCP przychodzą w częściach do 16 MiB, datagramy UDP pojedynczo z adresu podanego przy otwieraniu gniazda, a wiadomości WebSocket w całości. Wiadomość WebSocket większa niż 16 MiB powoduje zamknięcie gniazda z błędem. W przypadku TCP samo nawiązanie połączenia również daje wynik, bez danych. Po zamknięciu gniazda lub wystąpieniu błędu pole `ok` w ostatnim wyniku ma wartość fałsz. W SDK służy do tego funkcja `kit.socket`. Wymaga `sockets`. | `bad_argument`, jeśli nie można zinterpretować adresu lub jako host UDP podano coś innego niż adres IP albo `localhost`. |
| `async_udp_listen(address, callback)` | Nasłuchuje datagramów UDP. Wywołaj tę funkcję z globalnej funkcji zwrotnej na działającym serwerze. Wymaga `udp_listen`. Pierwszy pomyślny wynik potwierdza powiązanie gniazda z adresem. Kolejne partie wiadomości dekoduj za pomocą `kit.udp_messages`, a odpowiedzi wysyłaj za pomocą `kit.udp_reply`. Wpis nadawcy wygasa po około 1200 cyklach zbierania wyników bez datagramu od tego nadawcy. Graczy uwierzytelniaj osobno. Każde gniazdo nasłuchujące pamięta do 1024 ostatnich nadawców. Datagram może zawierać do 4096 bajtów. W jednym cyklu serwer przyjmuje do 256 wiadomości o łącznym rozmiarze do 262 144 bajtów, w tym po 10 bajtów narzutu na wiadomość. Nadmiarowe datagramy odrzuca bez wywoływania funkcji zwrotnej. | `denied` podczas nagrywania lub odtwarzania oraz przy próbie otwarcia więcej niż 4 gniazd nasłuchujących na wtyczkę. `bad_argument`, jeśli adres nie jest lokalnym adresem IP podanym wprost ani nazwą `localhost` lub port jest spoza zakresu od 1024 do 65535. |
| `async_send(op, data)` | Wysyła bajty przez otwarte gniazdo. W SDK służy do tego funkcja `kit.send_bytes`. | `bad_handle`, jeśli operacja nie odpowiada otwartemu gniazdu. `stale_handle`, jeśli uchwyt wygasł. `not_found`, jeśli operacja należy do innej wtyczki. `bad_argument`, jeśli dane dla gniazda nasłuchującego UDP nie mają formatu odpowiedzi generowanej przez `kit.udp_reply`. |
| `async_result(op)` | Zwraca wynik zapisany w dzienniku danych wejściowych. Funkcja `@io` odczytuje go za ciebie. Wynik jednorazowej operacji jest dostępny do następnego cyklu zbierania wyników, a wynik z gniazda do następnej wiadomości. W SDK służy do tego funkcja `kit.result`. | `pending`, jeśli wynik nie jest jeszcze gotowy. `stale_handle`, jeśli uchwyt wygasł. `not_found`, jeśli operacja należy do innej wtyczki. |
| `async_cancel(op)` | Anuluje operację lub zamyka gniazdo. Host odrzuca wyniki, które nadejdą później. W SDK służy do tego funkcja `kit.cancel_io`. | `stale_handle`, jeśli uchwyt wygasł. `not_found`, jeśli operacja należy do innej wtyczki. |

Wszystkie wtyczki wykonują instrukcje SQL w jednym wspólnym wątku. Dlatego jedna instrukcja może wykorzystać do 500 ms czasu procesora, a jej wykonanie może trwać łącznie do 5 sekund. Przekroczenie któregokolwiek z tych limitów powoduje błąd `interrupted`. Jeśli trwa transakcja, jako następną instrukcję wyślij `ROLLBACK`. Jeśli SQLite już wycofał transakcję, ta instrukcja również zwróci błąd, ale nie będzie to miało żadnych konsekwencji.

Wtyczka może wykonywać operacje SQL tylko na własnym pliku bazy danych, dlatego instrukcje `ATTACH`, `VACUUM` i dyrektywy PRAGMA kończą się błędem. Jedynym wyjątkiem jest instrukcja `PRAGMA journal_mode = WAL` wysłana osobno, bez parametrów. Włącza ona dziennik zapisu z wyprzedzeniem (WAL), który znacznie przyspiesza zapisywanie niewielkich porcji danych. W odpowiedzi otrzymasz jeden wiersz z wartością `wal`. Baza zachowuje to ustawienie, więc wystarczy włączyć je raz. Ponowne wykonanie instrukcji jest bezpieczne. Wtyczka nie może wyłączyć tego trybu. W razie utraty zasilania ostatnie zmiany mogą przepaść, ale baza nie ulegnie uszkodzeniu. Jeśli trwa transakcja lub inny program korzysta z pliku, instrukcja kończy się błędem, a baza działa jak dotąd. Starsze wersje serwera zawsze odrzucają tę instrukcję.

Po włączeniu dziennika najnowsze zmiany pozostają w pliku `plugin.sqlite-wal`, dopóki SQLite nie przeniesie ich do `plugin.sqlite`. Po dużej transakcji rozmiar pliku dziennika nie zmniejsza się aż do wyładowania wtyczki lub zatrzymania serwera. Zatrzymaj serwer, zanim ręcznie skopiujesz bazę danych lub otworzysz ją w innym programie. Kopie obu plików wykonane w różnych momentach mogą być ze sobą niespójne, a inny program może usunąć dziennik, gdy serwer wciąż do niego zapisuje. Po awarii skopiuj oba pliki, bo dziennik może zawierać ostatnie zmiany.

Funkcje `async_send`, `async_result` i `async_cancel` zgłaszają wymienione błędy od razu, również w regionie. Wszystkie trzy zwracają `bad_handle`, jeśli uchwyt nie wskazuje na operację. Host realizuje zlecenia z regionu dopiero na barierze synchronizacyjnej, ale wtyczka widzi ich skutki już w bieżącym wywołaniu, a jeśli się ono powiedzie, także w każdym następnym. Operacja rozpoczęta w tym ticku ma stan `pending`. Przez właśnie otwarte gniazdo możesz już wysyłać dane, a próba użycia uchwytu anulowanej operacji zwraca `stale_handle`. Jeśli do czasu synchronizacji gniazdo zostanie zamknięte, serwer odrzuci dane oczekujące na wysłanie i zapisze ostrzeżenie w dzienniku.

## Nagrywanie i odtwarzanie {#recording-and-replay}

Jeśli podczas zbierania wyników (`ServiceHost.cut`) choć jedna operacja jest w toku, `Link` zapisuje w nagraniu partię `PLUGIN_IO`. Robi to w każdym takim cyklu, nawet gdy partia jest pusta. Wpisy są uporządkowane według uchwytów. Każdy zawiera uchwyt operacji, zakodowany wynik i znacznik końca operacji. Podczas odtwarzania host dopasowuje operacje według uchwytów i zwraca partie wyników w tych samych momentach, bez ponownego odczytywania pliku.

Chroń nagrania przed nieuprawnionym dostępem. Mogą zawierać pełną treść plików i komunikaty o błędach, nawet jeśli wtyczka zapisuje w dzienniku tylko liczbę bajtów.

Zobacz [dokumentację API asynchronicznych operacji wejścia i wyjścia](api/async.md).
