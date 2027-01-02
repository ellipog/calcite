---
title: Konsola
description: Style konsoli, pasek stanu, polecenia i pliki dziennika.
---

# Konsola

Konsola Calcite działa tak jak konsola serwera Vanilla. Dzięki temu panele hostingowe i inne narzędzia, które odczytują komunikaty serwera Vanilla, rozpoznają też komunikaty Calcite. W terminalu możesz wybrać własny styl Calcite.

## Dwa style {#two-styles}

Styl wybierzesz za pomocą ustawienia `console-style` w pliku `calcite.properties`.

- **`auto`** to ustawienie domyślne. W terminalu Calcite używa własnego stylu. Do pliku, potoku lub panelu hostingowego wysyła dokładnie takie same wiersze jak serwer Vanilla. Panele Pterodactyl i Pelican rozpoznaje po zmiennej `P_SERVER_UUID`. Panele i narzędzia takie jak Pterodactyl, Pelican, AMP i Crafty odczytują m.in. wiersze z tekstem `Done (...)! For help`.
- **`calcite`** lub **`vanilla`** wymusza wybrany styl we wszystkich przypadkach.

W pliku `logs/latest.log` wpisy zawsze mają format serwera Vanilla.

Wiersz `Done (...)! For help` pojawia się, gdy gracze mogą już dołączyć. Jeśli serwer ma pluginy, następuje to dopiero po ich przygotowaniu. Podany czas liczy się od `Preparing level`, więc obejmuje też pluginy.

Jeśli wybierzesz styl Calcite, po uruchomieniu serwera zobaczysz kartę z podsumowaniem. Zastępuje ona wiersze od `Starting minecraft server version` do `Done` znane z serwera Vanilla. Każdy kolejny wiersz zawiera godzinę, symbol zdarzenia i treść komunikatu. `→` oznacza dołączenie gracza, `←` jego wyjście lub odrzucenie połączenia, `▲` ostrzeżenie, a `×` błąd. Calcite pomija komunikaty, które nie wnoszą nic nowego dla administratora, takie jak `Loading properties`. Za pomocą `NO_COLOR` wyłączysz kolory, zachowując układ tekstu.

## Pasek stanu {#the-dashboard}

Ustaw `console-dashboard=bottom` lub `top`, aby przypiąć pasek stanu do dolnej lub górnej krawędzi terminala. Pasek odświeża się co sekundę, a dziennik przewija się na bieżąco. Poniższy przykład pochodzi z konsoli w języku angielskim.

```text
            ›  stop
    calcite    20.0 TPS · 1.4 MSPT · 3.2% CPU · 214 MB / 16 GB RAM · 1/20 players · 441 chunks · up 12m 4s
```

- **TPS** to liczba ticków na sekundę obliczona na podstawie ostatnich 100 ticków, a **MSPT** to średni czas trwania tych ticków w milisekundach. Wskaźnik TPS zmienia kolor na bursztynowy poniżej 19,5, a na czerwony poniżej 15. Wskaźnik MSPT zmienia kolor na bursztynowy powyżej 40, a na czerwony powyżej 50.
- **CPU** pokazuje, jaką część łącznej mocy procesorów wykorzystał proces serwera w ostatniej sekundzie. **RAM** pokazuje, ile pamięci zajmuje ten proces i ile ma do dyspozycji. Górną granicą jest pojemność pamięci komputera lub limit kontenera.
- W polskiej wersji paska w miejscu **players** zobaczysz liczbę graczy i limit miejsc, np. „1/20 graczy”. **chunks** oznacza liczbę chunków w zasięgu widzenia graczy, a **up** to czas działania serwera.
- Jeśli włączysz wtyczki, zobaczysz ich liczbę i czas, jaki zajmują w każdym ticku. Od 20 ms wskaźnik jest bursztynowy, a od 40 ms czerwony. Gdy działa `pregen`, widzisz postęp i liczbę chunków generowanych na sekundę.

Wskaźnik CPU zmienia kolor na bursztynowy od 80% obciążenia, a na czerwony od 95%. Dla pamięci RAM progi te wynoszą odpowiednio 80% i 90% dostępnej pamięci. Jeśli terminal jest zbyt wąski, pasek zajmuje dwa wiersze.

Polecenia wpisujesz obok paska, za znakiem `›`. Tak jak w powłoce możesz przesuwać kursor strzałkami i klawiszami Home i End, a skrótami Ctrl+← i Ctrl+→ przeskakiwać o całe słowa. Strzałkami w górę i w dół przeglądasz historię poleceń. Skróty Ctrl+A, Ctrl+E, Ctrl+U, Ctrl+K i Ctrl+W działają tak jak w powłoce. Ctrl+C zatrzymuje serwer. Ponowne naciśnięcie tego skrótu natychmiast kończy jego pracę.

Pasek pojawia się tylko w terminalu, który podaje swoje wymiary i obsługuje odczyt klawiszy w trybie surowym. Do plików, potoków i paneli hostingowych trafia sam dziennik.

## Polecenia {#commands}

Konsola przyjmuje te same polecenia co serwer Vanilla i wykonuje je między tickami. Dzięki temu działa też `stop` z panelu hostingowego. Calcite odczytuje z drzewa poleceń gry wszystkie polecenia dedykowanego serwera Vanilla. Argumenty, błędy, komunikaty i wyniki są takie same jak w wersji Vanilla. Dotyczy to zarówno konsoli, jak i graczy z odpowiednim poziomem uprawnień. Na nieznane polecenia Calcite odpowiada tak jak serwer Vanilla.

Kilka poleceń działa w Calcite inaczej.

- **`locate`** znajduje najbliższą strukturę, najbliższy biom lub najbliższy punkt zainteresowania. Przeszukuje właściwy wymiar bez względu na odległość. Serwer Vanilla kończy wyszukiwanie po pierwszym trafieniu ([locate structure](../../../../../rig/differences/locate-nearest.md), [locate biome](../../../../../rig/differences/locate-biome-nearest.md), [locate poi](../../../../../rig/differences/locate-poi-anywhere.md)). Długie wyszukiwanie nie wstrzymuje ticka. Odpowiedź dostaniesz po zakończeniu wyszukiwania.
- **`jfr`** kończy się błędem jak na maszynie JVM bez narzędzia Flight Recorder, ponieważ Calcite działa bez JVM ([jfr](../../../../../rig/differences/no-flight-recorder.md)). Polecenia `perf` i `debug` rejestrują dane, które Calcite może zebrać.
- **`test`** uruchamia oba rodzaje testów z wersji Vanilla, czyli testy funkcji i testy oparte na blokach. Inne testy kończą się błędem z informacją, że Calcite jeszcze ich nie obsługuje.
- **`version`** wyświetla na końcu dodatkowy wiersz z numerem wydania Calcite lub informacją o wersji rozwojowej oraz identyfikatorem commitu i nazwą platformy.

Po poleceniach z wersji Vanilla na liście pojawiają się polecenia Calcite. Do użycia `gmc` i pozostałych skrótów do zmiany trybu gry oraz `flyspeed`, `dimension`, `language`, `tps`, `mspt` i `health` potrzebujesz uprawnień poziomu 2. Polecenie `profile` wymaga poziomu 3, a `diag`, `pregen`, `restart`, `update`, `upgrade`, `quarantine`, `agents`, `moment` i `plugin` wymagają poziomu 4.

| Polecenie | Działanie |
| --- | --- |
| `gmc`, `gms`, `gma`, `gmsp` `[<player>]` | Skróty do zmiany trybu gry, odpowiednio `gamemode creative`, `survival`, `adventure` i `spectator` |
| `tps` | Pokazuje bieżące TPS z ostatnich 5 s, 10 s, 1 min, 5 min i 15 min, MSPT z ostatnich 10 s oraz użycie procesora i pamięci RAM |
| `mspt` | Pokazuje czas trwania ticków (średnią, p50, p95, p99 i maksimum) z ostatnich 10 s, 1 min i 5 min oraz najbardziej czasochłonne fazy ticka |
| `health` | Pokazuje aktualny stan serwera, w tym TPS, MSPT, CPU, RAM, statystyki poszczególnych wymiarów, kolejki wątków roboczych i skoki opóźnienia |
| `profile ...` | Uruchamia wbudowany profiler z opcjami `start`, `stop`, `status`, `cancel`, `spikes`, `entities`, `chunks`, `plugins`, `xray` i `monitor` ([Profilowanie lagów na serwerze](profiling.md)) |
| `diag [full]` | Zapisuje w jednym pliku dane potrzebne do diagnozy problemu, w tym wersję, informacje o komputerze, ustawienia, dane o tickach, ostatnie raporty o awariach, końcówkę dziennika i profil ([Plik diagnostyczny do przekazania](profiling.md#a-file-to-hand-over)) |
| `pregen ...` | Generuje teren z wyprzedzeniem ([Jak wstępnie wygenerować chunki](../pregen.md)) |
| `restart`, `restart transfer`, `restart into <path>` | Uruchamia serwer ponownie i w miarę możliwości zachowuje połączenia graczy. Polecenia `restart into` możesz użyć tylko w konsoli, a przy ustawieniu `restart-into-from-rcon=true` również przez RCON ([Restarty bez rozłączania graczy](../hosting.md#hot-restarts)) |
| `update [check\|rollback\|<tag>] [--plugins] [--force]` | Instaluje najnowsze wydanie Calcite dla tej samej wersji Minecrafta, sprawdza jego dostępność lub przywraca poprzednie wydanie ([Aktualizacje Calcite i Minecrafta](configuration.md#updates-and-upgrades)) |
| `update channel [release\|nightly]` | Pokazuje, czy serwer korzysta z nocnych, czy ze stabilnych wydań, lub to zmienia |
| `upgrade [check\|<version>] [--no-backup] [--no-plugins] [--force]` | Przechodzi na nowszą wersję Minecrafta lub wyświetla listę nowszych wersji ([Aktualizacje Calcite i Minecrafta](configuration.md#updates-and-upgrades)) |
| `quarantine list`, `quarantine release <id>` | Wyświetla listę elementów odizolowanych od świata po tym, jak spowodowały awarię serwera, lub przywraca jeden z nich ([Kwarantanna](../hosting.md#the-crash-report-and-the-quarantine)) |
| `agents [list]`, `agents add <name> <level>`, `agents remove <name>` | Wyświetla listę agentów AI, którzy mogą korzystać z serwera, nadaje agentowi klucz lub go odbiera ([Agenci AI](configuration.md#ai-agents)) |
| `moment [list]`, `moment save <name>`, `moment back <name> [run]`, `moment delete <name>` | Wyświetla zapisane momenty serwera, zapisuje moment, wraca do niego lub go usuwa ([Momenty](configuration.md#moments)) |
| `plugin ...` | Wyszukuje, instaluje, aktualizuje, usuwa i ponownie wczytuje wtyczki ([Instalowanie wtyczek](installing-plugins.md)) |
| `flyspeed [<speed>]` | Pozwala na potrzeby testów ustawić prędkość lotu gracza jako wielokrotność prędkości z wersji Vanilla. Maksymalny mnożnik to 1000. Limit odległości, jaką gracz może pokonać w jednym ruchu podczas lotu, rośnie proporcjonalnie, dzięki czemu serwer nie cofa gracza przy szybkim locie |
| `dimension <dimension> [<player>]` | Przenosi gracza do innego wymiaru na potrzeby testów |
| `language [auto\|en\|zh\|ja\|es\|pt\|nb\|sv\|de\|pl]` | Pokazuje lub zmienia język poleceń Calcite i komunikatów w grze. W konsoli ustawienie obejmuje też interfejs konsoli w stylu Calcite i dzienniki serwera |

Wtyczka stworzona dla Paper może przejąć nazwę jednego z tych poleceń, np. `/health`, tak jak tam. Dziennik informuje o tym raz przy uruchomieniu. Polecenie Calcite nazywa się wtedy `/calcite:health`. Ta nazwa działa zawsze, więc używaj jej w skryptach.

## Na czacie {#in-chat}

Gdy gracz użyje jednego z poleceń Calcite, odpowiedź pojawia się obok kolorowej krawędzi, więc widać, gdzie się zaczyna i kończy. Kolor mówi, jak poszło:

| Krawędź | Znaczenie | Przykład |
| --- | --- | --- |
| Niebieska | Odpowiedź, zmienione ustawienie albo coś, co się właśnie zaczęło | `tps`, `flyspeed` albo strona sklepu z wtyczkami |
| Zielona | Gotowe albo nie było już nic do zrobienia | Kopia zapasowa jest zapisana albo masz już najnowszą kompilację |
| Żółta | Coś czeka na ciebie albo wynik jest inny niż w poleceniu | Nowa kompilacja albo wtyczka, która czeka na restart |
| Czerwona | Nie udało się, wraz z powodem | Nieudane pobieranie |

Gdy serwer coś sprawdza lub pobiera, informuje o tym nad paskiem szybkiego dostępu. Gdy zaczyna pobierać nową kompilację lub tworzyć kopię zapasową, pisze o tym także na czacie. Wskaż nazwę wtyczki lub skrócony tekst, aby zobaczyć resztę, i kliknij słowa w nawiasach, na przykład `[Zainstaluj]`, aby przejść dalej. Konsola, RCON i bloki poleceń dostają te same odpowiedzi jako zwykły tekst.

## Dzienniki {#logs}

Każdy wpis trafia do konsoli i do pliku `logs/latest.log` w formacie Mojang, np. `[12:04:31] [Server thread/INFO]: ...`. Calcite archiwizuje dziennik przy uruchomieniu i przy pierwszym wpisie każdego dnia, tak jak serwer Vanilla. Archiwa zapisuje jako `logs/<day>-<N>.log.gz` i przechowuje ich najwyżej siedem na dzień. Zapis, archiwizacja i kompresja odbywają się poza głównym wątkiem serwera, więc wolny dysk nie opóźnia ticków.
