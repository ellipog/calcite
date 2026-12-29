---
title: Strony internetowe
description: Udostępnianie stron z programu na komputerze serwera pod adresem, przez który gracze dołączają do gry.
---

# Strony internetowe

Wtyczka może udostępniać strony internetowe pod adresem, przez który gracze dołączają do gry, np. `http://play.example.org:25565/`. Właściciel serwera nie musi otwierać kolejnego portu. Calcite przekazuje każde żądanie do programu na tym samym komputerze i odsyła jego odpowiedź. Program może uruchamiać sama wtyczka lub może to być program, z którego właściciel już korzysta.

Wywołania wtyczki są zbyt krótkie, aby odpowiadać na żądania, dlatego strony zawsze pochodzą z osobnego programu. Zanim skorzystasz z tej funkcji, sprawdź `has_feature(FEATURE_WEB)`, bo właściciel serwera może ją wyłączyć.

Poniższa wtyczka udostępnia strony programu pod `/stats/` i podaje graczowi ich adres.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Part, Source, Text}

@plugin(id: "stats", name: "Stats", version: "0.1.0")
pub struct Stats {
    pages: Pages
    stats: StatsLink
}

pub struct Pages {}

impl Part for Pages {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.web_route(String("/stats/"), String("127.0.0.1:8000"))
    }
}

@command("stats")
pub fn stats_link(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can get a link.")
    let url = try ctx.web_url(try ctx.player_connection(p), String("/stats/"))
    return Text.plain("Your stats: {url}")
}
```

Przykład wymaga uprawnień `commands` i `web`. Przy `require-trusted-plugins=true` uprawnienie `web` wymaga wpisania wtyczki do `trusted-plugins` lub osobnego przyznania, ponieważ każdy, kto może połączyć się z serwerem, dociera wtedy do programu, który wcześniej był dostępny tylko z tego komputera.

[Przykład Web link](../../plugins/samples/README.md#web-link) odczytuje ścieżkę i adres z konfiguracji i wyświetla odnośnik tak, aby gracz mógł go kliknąć.

## Trasy {#routes}

Wywołanie `ctx.web_route(path, address)` sprawia, że od tej chwili żądania pod `path` trafiają do `address`. Działa w globalnych funkcjach zwrotnych, także w `part_load`.

- **Ścieżka** zaczyna się i kończy znakiem `/`, np. `/` lub `/stats/`. Jeśli do żądania pasuje kilka tras, wygrywa najdłuższa ścieżka. Program otrzymuje całą ścieżkę, łącznie z `/stats/`.
- **Adres** to `127.0.0.1:<port>` lub `[::1]:<port>`. Serwer nie przyjmuje adresów spoza tego komputera ani nazw takich jak `localhost`.
- **Nic spoza trasy się nie przedostanie.** Żądanie otrzymuje kod 400 i nigdy nie dociera do programu, jeśli część jego ścieżki to `.` lub `..`. Dotyczy to też zapisu z `\` zamiast `/`, zapisu `%2e`, `%2f`, `%5c` lub `%3b` oraz dodatkowych znaków po `;`. To, co zakodowano podwójnie, np. `%252e`, przechodzi bez zmian, bo po jednym odkodowaniu jest tylko nazwą ze znakiem `%`. Nie odkodowuj więc ścieżki więcej niż raz.
- **Inna wtyczka może mieć ścieżkę wewnątrz twojej.** Jeśli masz `/` lub `/map/`, inna wtyczka nadal może zająć `/map/admin/`, a żądania pod tą ścieżką trafią do jej programu. Z kodem `conflict` odrzucana jest tylko dokładnie ta sama ścieżka.
- **Ponowne ustawienie tej samej ścieżki** zmienia jej adres. Pusty adres oznacza rezygnację ze ścieżki.
- **Trasa kończy się**, gdy jej wtyczka zostanie wyłączona lub usunięta z pamięci. Po przeładowaniu nowa wersja ustawia własną, więc rób to w `part_load`. Otwarte strony pozostają otwarte, jeśli ścieżka i adres się nie zmienią.

| Błąd | Przyczyna |
| --- | --- |
| `bad_argument` | Ścieżka lub adres są niedozwolone |
| `conflict` | Ścieżkę zajmuje inna wtyczka |
| `budget_exceeded` | Wtyczka ma już 32 trasy |

Jeśli pod adresem nic nie odpowiada, Calcite ponawia próby przez 2 sekundy. Potem odwiedzający otrzymują kod 503 i wiersz z informacją, że strona nie jest jeszcze dostępna. Przeglądarka otwierająca stronę dostaje zamiast tego małą stronę z tą samą informacją, która sama próbuje ponownie. Wtyczka może więc ustawić trasę, zanim jej program będzie gotowy, a szybkiego restartu nikt nie zauważy. Calcite wysyła ponownie tylko żądania, które niczego nie zmieniają: `GET`, `HEAD` i `OPTIONS` bez treści.

Program, który przyjmuje żądanie i zamyka połączenie bez odpowiedzi, jest uznawany za działający, więc czeka tylko ten odwiedzający. Calcite wysyła żądanie jeszcze najwyżej 3 razy w ciągu około 1,5 sekundy. Potem odwiedzający otrzymuje kod 502 lub to samo co powyżej, jeśli program nie odpowiedział nikomu, odkąd ostatnio był niedostępny.

To samo dotyczy osób, które wchodzą na stronę, gdy liczba połączeń osiągnęła maksimum. Obiekt `EventSource` na stronie po otrzymaniu kodu 503 rezygnuje na stałe, więc niech strona po kilku sekundach otworzy nowy.

Jeśli program odpowie kodem statusu spoza zakresu od 100 do 599, odwiedzający otrzyma zamiast niego kod 502.

[Paczki zasobów](resource-packs.md) działają na tym samym porcie i mają pierwszeństwo. Klienty pobierają je według SHA-1, więc nie kolidują ze stronami.

## Co otrzymuje program {#what-the-program-gets}

Program używa zwykłego HTTP/1.1. Jednym połączeniem może przyjść kilka żądań. Działają żądania z treścią, strumienie zdarzeń i WebSocket. Nic z tego nie odbywa się w ticku serwera, a wolny program nie spowalnia gry.

Calcite utrzymuje otwarte połączenia z programem i współdzieli je między odwiedzającymi, więc program nie może wiązać z połączeniem żadnych informacji, np. o tym, kto jest zalogowany. Niech również utrzymuje otwarte połączenia. Każde nowe zajmuje na pewien czas jeden z portów wychodzących komputera, których potrzebuje też gra. Dlatego po pierwszych 64 Calcite otwiera najwyżej 100 połączeń na sekundę, a kolejne żądania czekają na swoją kolej. Program, który zamyka połączenie po każdej odpowiedzi, nie udzieli więcej niż około 100 odpowiedzi na sekundę.

Calcite usuwa to, co klient podaje o swoim pochodzeniu, i dodaje własne nagłówki.

| Nagłówek | Zawartość |
| --- | --- |
| `X-Forwarded-For`, `X-Real-IP` | Adres, z którego połączył się odwiedzający |
| `X-Forwarded-Host` | Host i port z paska adresu odwiedzającego |
| `X-Forwarded-Proto` | `http` lub `https`, jeśli `plugin-web-url` to adres `https://`, a odwiedzający użył jego hosta |
| `Forwarded` | Te same informacje w zapisie zgodnym z RFC 7239 |

Zawiera je każde żądanie przechodzące przez Calcite, a odwiedzający nie może ich sfałszować ani pominąć. Żądanie bez nich pochodzi z tego komputera, np. od samej wtyczki. Dzięki temu program może zarezerwować niektóre ścieżki tylko dla swojej wtyczki. Użyj dodatkowo tajnego klucza, bo żądania mogą wysyłać też inne programy na tym komputerze.

Wszystkie inne nagłówki docierają w postaci wysłanej przez odwiedzającego. Nigdy nie ufaj nagłówkom, w których niektóre serwery proxy podają adres odwiedzającego, takim jak `True-Client-IP`, `CF-Connecting-IP` czy `X-Client-IP`, bo każdy może w nich wpisać, co zechce. Sprawdź, który nagłówek odczytuje twój framework.

Calcite odrzuca żądania, które można odczytać na więcej niż jeden sposób, np. z dwiema długościami. Nie przekazuje pól `Trailer`, nagłówka `Expect` ani żadnego `Upgrade` poza przejściem na WebSocket. Żądanie z treścią przychodzi z nagłówkiem `Connection: close`, aby żadna część treści nie mogła uchodzić za żądanie.

## Adres {#the-address}

Wywołanie `ctx.web_url(connection, path)` podaje adres strony dla jednego gracza. Zawiera on host, który ten gracz wpisał, aby dołączyć do gry, bo wiadomo, że prowadzi on do serwera. Pobieraj adres osobno dla każdego gracza i go nie zapisuj. Ścieżka może kończyć się zapytaniem i fragmentem, np. `/stats/me?tab=kills#top`. Wywołanie działa w funkcjach zwrotnych regionalnych, globalnych i sieciowych.

Jeśli właściciel serwera ustawił `plugin-web-url`, każdy adres zaczyna się od tej wartości.

| Błąd | Przyczyna |
| --- | --- |
| `bad_argument` | Ścieżka nie może być ścieżką strony: nie zaczyna się od `/`, zaczyna się od `//`, zawiera w ścieżce część `.` lub `..` (nawet zakodowaną), ma ponad 2048 bajtów albo zawiera znak sterujący, znak spoza ASCII lub zabroniony znak, np. spację lub ukośnik odwrotny |
| `not_found` | Ścieżka nie leży pod żadną z tras wtyczki |
| `denied` | Nie można ustalić adresu: serwer działa za przekazywaniem Velocity, klient wysłał host, który nie jest zwykłą nazwą ani adresem IP, lub adres z `plugin-web-bind` jest dostępny tylko z tego komputera. Właściciel musi ustawić `plugin-web-url` |

Strony na porcie gry są przesyłane zwykłym HTTP. Każdy po drodze może je odczytać, łącznie z plikami cookie. Tajną wartość przeznaczoną dla jednego gracza umieść po znaku `#`, bo tej części przeglądarki nie wysyłają, i pozwól użyć jej tylko raz.

## Limity {#limits}

| Co | Limit |
| --- | --- |
| Jednoczesne połączenia | Łącznie 1000 oraz `plugin-web-connections-per-address` z jednego publicznego adresu |
| Nowe połączenia z programami | 100 na sekundę dla wszystkich wtyczek razem, po pierwszych 64. Żądanie czeka na połączenie najwyżej 15 sekund |
| Nagłówki żądania | 16 KiB, w ciągu 10 sekund |
| Treść żądania | Co najmniej 1 KiB na sekundę, mierzone w ciągu minuty |
| Żądania wysłane z wyprzedzeniem | 64 KiB na jednym połączeniu, gdy trwa odpowiadanie na poprzednie |
| Początek odpowiedzi | 2 minuty |
| Cisza w strumieniu zdarzeń lub WebSockecie | 1 godzina. Co pewien czas coś wyślij |
| Odwiedzający, który niczego nie odbiera | 1 minuta |
| Odwiedzający, którzy nie nadążają | 256 naraz, gdy coś czeka na nich ponad sekundę. Najpierw rozłączany jest ten, kto nie nadąża najdłużej |
| Pamięć na dane czekające na wysłanie | 64 MiB dla wszystkich stron razem, 16 MiB dla jednego publicznego adresu i 8 MiB dla jednego połączenia |

Jeśli odwiedzający czyta powoli, program musi czekać, a duży plik i tak dociera w całości. W systemie Windows Calcite nie może kazać programowi czekać, więc rozłącza odwiedzającego, który ma ponad 8 MiB zaległości. Strony na porcie gry mogą tam też czekać na zakończenie trwającego ticka. Przy użyciu `plugin-web-bind` to się nie zdarza.

Ustawienia dla właściciela serwera opisano w sekcji [Strony internetowe wtyczek](../guide/configuration.md#plugin-web-pages).

Dokumentacja API: [Strony internetowe](api/web.md).
