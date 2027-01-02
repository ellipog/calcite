---
title: Restarty, awarie i hosting
description: Restarty na gorąco, odzyskiwanie danych po awarii, dziennik ratunkowy i hosting.
---

# Hosting serwera Calcite

Calcite to projekt o otwartym kodzie źródłowym, udostępniany na [licencji MIT](../../../../LICENSE). Każdy może uruchamiać serwery Calcite i oferować je innym. Dotyczy to również firm hostingowych i dostawców paneli administracyjnych. Nie potrzebujesz do tego osobnej licencji ani rejestracji. Zgodnie z wymogami licencji MIT do rozpowszechnianych kopii dołącz pliki `LICENSE` i `NOTICE`.

Informacje o katalogu wtyczek i serwisie do ich publikowania znajdziesz w [instrukcji obsługi sklepu](../../../store-operations.md) (po angielsku).

## Restarty na gorąco {#hot-restarts}

Podczas restartu na gorąco nowy proces przejmuje obsługę działającego serwera. Może to być ta sama lub nowa wersja programu. Gracze pozostają połączeni i nie widzą ekranu wczytywania. Serwer wysyła im chunki ponownie tylko wtedy, gdy włączone są atrapy rud (`hide-ores-decoys`). Świat zatrzymuje się na chwilę, jak przy krótkim skoku opóźnienia, po czym gra toczy się dalej.

Jak możesz zrestartować serwer?

- Wpisz `restart` w konsoli lub `/restart` w grze jako operator z uprawnieniami poziomu 4.
- Wpisz w konsoli `restart into <path>`, aby uruchomić program ze wskazanej ścieżki zamiast programu z ustawienia `restart-binary`. Przez RCON możesz użyć tego polecenia tylko przy `restart-into-from-rcon=true`. Gracze nie mają do niego dostępu.
- Użyj `restart transfer`, aby przenieść graczy do nowego procesu za pomocą transferu. Tak samo dzieje się, gdy nie można przejąć ich połączeń (patrz niżej).
- Wyślij sygnał SIGUSR2, np. poleceniem `kill -USR2 <pid>` lub `docker kill --signal USR2 <container>`.

Sygnały SIGTERM, SIGINT i SIGHUP nadal zatrzymują serwer.

Restarty na gorąco wymagają Linuksa lub macOS. Testujemy je na Linuksie. W systemie Windows oraz podczas rejestrowania danych wejściowych serwera (`record-inputs`) polecenie `restart` zatrzymuje serwer, a następnie uruchamia go ponownie (zobacz [Restarty z zatrzymaniem serwera](#restarts-that-stop-first)). Jeśli gracz łączy się przez wtyczkę, która tłumaczy jego wersję protokołu, zachowa połączenie, o ile wtyczka potrafi je wznowić. W przeciwnym razie zobaczy prośbę o ponowne dołączenie.

### Przebieg restartu {#what-happens}

1. Przy restarcie na gorąco bez transferu dotychczasowy serwer od razu uruchamia nowy program jako proces potomny z opcją `--prewarm` i nadal wykonuje ticki. Proces potomny dziedziczy gniazdo nasłuchujące, gniazda wszystkich graczy w świecie, kanał procesu podtrzymującego i prywatny kanał sterujący. Przed uruchomieniem tego procesu serwer tworzy migawki plików, które sam może modyfikować, a które odczyta proces potomny (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` i `usercache.json`). Proces potomny otwiera folder świata bez zakładania blokady, pozostawia `server.properties` bez zmian i wstrzymuje zapisywanie komunikatów w logu. Wczytuje tylko to, co nie zmieni się w trakcie pracy dotychczasowego serwera (paczki danych, rejestry, generatory świata, informacje o blokach i mobach, kodeki przedmiotów i tabele łupów). Następnie zgłasza przez kanał sterujący, że zakończył przygotowania, i czeka. W tym czasie dotychczasowy serwer poświęca do 15 sekund na zapisanie chunków zmienionych od ostatniego zapisu. Dzięki temu po wstrzymaniu gry zostanie mniej do zapisania. Polecenie `stop` wydane w trakcie przygotowań przerywa je i zatrzymuje proces potomny. Kolejne polecenie `restart` czeka na swoją kolej.
2. Gdy proces potomny zgłosi zakończenie przygotowań i dobiegnie końca zapis chunków, dotychczasowy serwer wstrzymuje grę. Jeśli włączysz `restart-messages`, gracze zobaczą nad paskiem szybkiego dostępu komunikat „Restarting… back in a moment”. Domyślnie nie dostają żadnego powiadomienia o restarcie na gorąco. Serwer przestaje wykonywać ticki i odczytywać dane wysyłane przez graczy. Dane te czekają w buforach systemowych. Serwer najpierw przetwarza to, co już odczytał, a czego jeszcze nie obsłużył, tak jak zrobiłby to w następnym ticku. Wysyła też zmiany bloków od ostatniego ticku. Przestaje przyjmować połączenia, więc nowe czekają w kolejce systemowej na proces, który będzie kontynuował pracę. Serwer zamyka otwarte okna graczy, a przedmioty trzymane kursorem i umieszczone w siatce wytwarzania wracają do ekwipunku. Gracze, u których trwa jeszcze logowanie lub konfiguracja, dostają prośbę o ponowne dołączenie za chwilę.
3. Serwer zapisuje świat tak jak po wydaniu polecenia `stop`, ale pozostawia wszystko w pamięci. Zapis obejmuje graczy, chunki, byty, punkty zainteresowania, dane świata i plik `level.dat`. Serwer czeka do 30 sekund, aż wszystkie dane znajdą się na dysku. W tym czasie co 10 sekund wysyła klientom informację o czasie w grze, żeby przy powolnym zapisie nie upłynął limit czasu połączenia. Na koniec wysyła tę informację jeszcze raz. Od tej chwili dotychczasowy serwer, w tym jego generator świata, nie odczytuje ani nie zapisuje plików świata. Jeśli restart się nie powiedzie i serwer wznowi pracę, odczyta je od nowa. Najpierw serwer usuwa swój dziennik ratunkowy, tak jak przy prawidłowym wyłączeniu. Nowy proces tworzy własny dziennik, a jeśli dotychczasowy serwer wznowi pracę, ponownie założy swój. Następnie dotychczasowy serwer zwalnia blokadę świata.
4. Zanim dotychczasowy serwer przekaże cokolwiek przygotowanemu procesowi potomnemu, sprawdza, czy na początku przygotowań przekazał mu gniazda wszystkich graczy obecnych teraz w świecie i czy od tego czasu nie zmienił się żaden z plików objętych migawką. Jeśli ktoś wyszedł z gry w trakcie przygotowań, serwer najpierw wskazuje procesowi potomnemu gniazdo tego gracza do zamknięcia. Następnie przez kanał sterujący przekazuje stan połączenia każdego gracza. Obejmuje on bieżący stan szyfrowania strumienia w obu kierunkach, próg kompresji, odebrane, ale jeszcze nieodczytane pakiety oraz bajty skierowane już do połączenia gracza, których system jeszcze nie przyjął. Proces potomny wysyła te bajty w pierwszej kolejności. Serwer przekazuje też stan mechanizmu podtrzymywania połączenia, identyfikator bytu gracza, listę chunków, które ma klient, oczekujące potwierdzenia teleportacji i zmian bloków, informację o aktualnie niszczonym bloku, identyfikatory kontenerów, sesję czatu i łańcuch podpisów, podpisy wiadomości czatu przechowywane przez klienta oraz czasy odnowienia przedmiotów.
5. Po odebraniu danych proces potomny zamyka gniazda graczy, którzy wyszli z gry, zapisuje zaległe komunikaty w logu oraz plik `server.properties`, zakłada blokadę świata i ponownie odczytuje `level.dat` w stanie z chwili wstrzymania gry. Jeśli od rozpoczęcia przygotowań zmieniły się listy włączonych lub wyłączonych paczek danych świata, włączone funkcje bądź ustawienia generatora, proces podaje przyczynę i kończy pracę. Dotychczasowy serwer działa wtedy dalej. Dopiero po tej kontroli proces potomny odczytuje zapisane dane świata (reguły gry, tablicę wyników, najazdy i pozostałe dane) oraz graczy. Dzięki temu uwzględnia wszystkie zmiany zapisane podczas przerwy w grze. Przygotowuje chunki i postępy każdego gracza, po czym zgłasza gotowość. Jeśli nie może kontynuować pracy, np. z powodu błędnych ustawień serwera zarządzania lub konieczności aktualizacji plików świata, podaje przyczynę, zanim cokolwiek zapisze w plikach świata. Dopóki proces potomny nie otrzyma sygnału do przejęcia obsługi, tylko dotychczasowy serwer odczytuje dane z gniazd graczy i wysyła przez nie dane.
6. Dotychczasowy serwer wyłącza RCON, nasłuch zapytań Query i serwer zarządzania, aby proces potomny mógł nasłuchiwać na ich portach. Następnie daje mu sygnał do przejęcia obsługi. Proces potomny przejmuje gniazda i wprowadza graczy do gry w stanie znanym już ich klientom, bez powtórnego wysyłania danych, które już mają. Klient dostaje aktualne dane o pobliskich bytach, paskach bossów, drzewie poleceń i ekwipunku oraz o tym, co zmieniło się od dołączenia do gry (patrz niżej). Serwer odczytuje dane wysłane przez gracza dopiero po wczytaniu otaczających go chunków. Dzięki temu żadna akcja gracza nie trafi do chunka, którego serwer jeszcze nie wczytał. Jeśli włączysz `restart-messages`, gracze zobaczą komunikat „Back! (restart took 312 ms)”.
7. Po 3 sekundach pracy proces potomny potwierdza, że działa. Do tego czasu dotychczasowy serwer czeka, nie wykonując ticków. Nadal odczytuje konsolę i przekazuje procesowi potomnemu do wykonania wpisane polecenia, również te z czasu zapisu. Proces potomny sam zaczyna odczytywać konsolę dopiero wtedy, gdy dotychczasowy serwer przestanie to robić. Nigdy nie odczytują jej jednocześnie. Żądanie restartu zgłoszone w ciągu tych kilku sekund czeka, aż dotychczasowy serwer zakończy pracę. Żądanie zatrzymania serwera zatrzymuje proces potomny, a dotychczasowy serwer kończy obsługę.

Co się dzieje, gdy nie można użyć wstępnie przygotowanego procesu?

- Jeśli proces potomny nie zgłosi zakończenia przygotowań w czasie określonym w sekundach przez `restart-timeout`, dotychczasowy serwer przerywa restart i wymusza zakończenie tego procesu. Zapisuje przyczynę w logu w wierszu zaczynającym się od `**** RESTART FAILED` i działa dalej z połączonymi graczami, ani na chwilę nie wstrzymując gry. Jeśli włączysz `restart-messages`, gracze zobaczą komunikat „Restart failed, the server runs on”.
- Jeśli proces potomny przedwcześnie zakończy pracę lub zamiast potwierdzenia zakończenia przygotowań wyśle inną odpowiedź (np. starsza wersja bez obsługi `--prewarm`), dotychczasowy serwer przerywa przygotowania i wymusza zakończenie procesu potomnego. Tak samo postępuje, jeśli w trakcie przygotowań dołączy gracz, nawet gdy dostanie numer gniazda używany wcześniej przez gracza, który wyszedł z gry. Serwer wykonuje wtedy restart bez wstępnych przygotowań. Wstrzymuje grę, zapisuje dane i dopiero wtedy uruchamia nowy program od początku.
- Jeśli nowego programu w ogóle nie uda się uruchomić do wstępnych przygotowań, dotychczasowy serwer zapisuje w logu ostrzeżenie z przyczyną podaną przez system. Przeprowadza restart bez wstępnych przygotowań, więc po wstrzymaniu gry ponownie próbuje uruchomić program.
- Jeśli gracz dołączy w czasie przerwy w grze albo podczas przygotowań lub przerwy zmieni się któryś z plików objętych migawką (`server.properties`, `calcite.properties`, `ops.json`, `whitelist.json`, `banned-players.json`, `banned-ips.json` lub `usercache.json`), dotychczasowy serwer przerywa procedurę i wymusza zakończenie przygotowanego procesu potomnego. Jeszcze raz uruchamia nowy program i przekazuje mu serwer z już wstrzymaną grą.

Po wstrzymaniu gry proces potomny może zgłosić, że nie może kontynuować pracy, nie potwierdzić gotowości na czas, przedwcześnie zakończyć pracę lub w ogóle się nie uruchomić. W każdym z tych przypadków, a także gdy zapis nie zakończy się w ciągu 30 sekund, dotychczasowy serwer wymusza zakończenie procesu potomnego, ponownie zakłada blokadę świata i wznawia pracę. Wszyscy gracze pozostają połączeni. W konsoli pojawia się przyczyna w wierszu zaczynającym się od `**** RESTART FAILED`, a jeśli włączysz `restart-messages`, gracze zobaczą komunikat „Restart failed, the server runs on”. Czas na zgłoszenie gotowości określa `restart-timeout` w sekundach od wysłania danych po zakończeniu zapisu. Żeby klienci nie utracili połączenia, serwer nigdy nie czeka dłużej niż 27 sekund od wysłania im ostatniej informacji o czasie w grze.

Jeśli prześlesz program bez ustawionego bitu wykonywania, serwer przywróci go przed uruchomieniem programu przy restarcie. Jeśli system nadal nie może uruchomić nowego programu, w wierszu `**** RESTART FAILED` znajdziesz błąd systemowy i wskazówki, co zrobić.

| Błąd | Typowa przyczyna |
|---|---|
| `EACCES` | Serwer nie mógł nadać plikowi uprawnień do wykonywania, użytkownik serwera nie może otworzyć któregoś z folderów na ścieżce lub dysk zamontowano z opcją `noexec` |
| `ENOEXEC` | System nie może uruchomić tego programu. Może to być wersja na inny system lub procesor, skrypt bez wiersza `#!` albo plik przesłany tylko częściowo |
| `ENOENT` | Plik istnieje, ale brakuje składnika niezbędnego do jego uruchomienia, np. interpretera wskazanego w wierszu `#!` skryptu albo programu ładującego lub biblioteki C wymaganej przez wersję na inny system |
| `EPERM` | Uruchomienie blokują atrybuty pliku lub reguły zabezpieczeń, np. SELinux, AppArmor albo profil seccomp kontenera |
| `ETXTBSY` | Plik jest nadal otwarty do zapisu, np. w trakcie przesyłania |

Jeśli po otrzymaniu sygnału do przejęcia obsługi proces potomny zakończy pracę lub w ciągu 60 sekund nie potwierdzi, że działa, dotychczasowy serwer odzyskuje kontrolę. Wymusza zakończenie procesu potomnego, ponownie zakłada blokadę świata, wznawia nasłuch i ponownie uruchamia RCON oraz nasłuch zapytań Query. Serwer zarządzania pozostaje wyłączony do następnego restartu. Ponieważ proces potomny zdążył już obsłużyć kolejne dane na połączeniach graczy, dotychczasowy serwer nie może przejąć ich w tym stanie i je zamyka. Gracze mogą od razu dołączyć ponownie. Jeśli połączenia utrzymuje proces nadzorujący (zobacz [Połączenia graczy podczas awarii](#players-through-a-crash)), pozostają one otwarte. Proces nadzorujący podtrzymuje je tak jak podczas awarii, a dotychczasowy serwer ponownie przeprowadza konfigurację i loguje graczy. Zamyka tylko połączenia graczy, których wersję protokołu tłumaczy wtyczka. W konsoli pojawia się przyczyna w wierszu zaczynającym się od `**** RESTART FAILED after the new process took over`.

Po przekazaniu obsługi dotychczasowy serwer kończy pracę. Jeśli program, który uruchomił Calcite, czeka na zakończenie właśnie tego procesu, przejmuje on rolę procesu podtrzymującego (patrz niżej). Nowy proces kontynuuje zapis w tym samym pliku `logs/latest.log`. Jeśli nowa wersja ulegnie awarii po potwierdzeniu, że działa, obowiązują zwykłe zasady opisane w sekcji [Połączenia graczy podczas awarii](#players-through-a-crash).

### Czas trwania restartu {#how-long-it-takes}

Nowy proces uruchamia się w trakcie pracy dotychczasowego serwera. Serwer wstrzymuje grę dopiero wtedy, gdy nowy proces zgłosi zakończenie przygotowań ([D2268](../../../decisions.md)). Gracze czekają więc tylko na zapis i przekazanie obsługi.

Pomiary wykonano za pomocą `src/rig/hot_restart.calx` na serwerze skompilowanym w trybie release dla Linuksa. Test uruchomiono w kontenerze Dockera pod WSL 2. Maszyna miała 16 wątków i poza testem była bezczynna. W teście uczestniczyło 2 graczy w trybie online, z włączonym szyfrowaniem i kompresją. Grali w nowym płaskim świecie z zasięgiem widzenia 4. Kolumna „Od wstrzymania gry do przejęcia obsługi” podaje medianę z 6 prób. To czas z logu serwera od chwili, gdy dotychczasowy serwer przestał wykonywać ticki, do chwili, gdy nowy proces przejął obsługę graczy.

| Gracze | Scenariusz | Od wstrzymania gry do przejęcia obsługi |
| --- | --- | --- |
| 2 | `restart` | 142 ms |
| 2 | SIGUSR2 przez proces podtrzymujący | 140 ms |
| 2 | Jeden gracz nie odczytuje danych | 147 ms |
| 2 | Po zmianie `view-distance`, `simulation-distance` i `difficulty`, z zastosowaniem zmian w grze | 143 ms |
| 2 | Po zmianie ustawień, których dotychczasowe wartości zachowują już połączeni gracze | 146 ms |
| 2 | Po zmianie rejestrów przez paczkę danych, z ponowną konfiguracją obu graczy | 140 ms |
| 2 | Przejście na inną wersję programu | 143 ms |

Przed wprowadzeniem D2268 nowy proces uruchamiał się dopiero po wstrzymaniu gry. W tych samych siedmiu scenariuszach przerwa trwała od 386 do 871 ms. Przy powolnym zapisie gra nadal czeka na jego zakończenie. Gdy celowo wydłużono zapis do 25 s (pomiar sprzed D2268), przerwa trwała 25,3 s. W tym czasie serwer co 10 sekund wysyłał klientom informację o czasie w grze. Klient zrywa połączenie po 30 sekundach ciszy ze strony serwera. Dlatego czas oczekiwania na nowy proces liczy się od ostatniej informacji o czasie w grze, wysłanej klientom po zakończeniu zapisu.

Gdy nowy proces wczytuje świat, dotychczasowy nadal trzyma w pamięci własną kopię. Przez tych kilka sekund maszyna potrzebuje więc pamięci na dwa serwery. Jeśli kontener ma limit pamięci, zostaw miejsce na oba, bo w przeciwnym razie mechanizm OOM killer w jądrze systemu może zakończyć jeden z procesów. Jeśli zakończy nowy proces, dotychczasowy serwer będzie działał dalej z połączonymi graczami. Jeśli najpierw zakończy dotychczasowy proces, gracze stracą połączenie.

### Ustawienia restartu na gorąco {#hot-restart-settings}

Te ustawienia znajdziesz w pliku calcite.properties.

| Ustawienie | Wartość domyślna | Działanie |
| --- | --- | --- |
| `hot-restart` | `true` | Przy wartości `false` polecenie `restart` przenosi graczy do nowego procesu za pomocą transferu |
| `restart-binary` | pusta | Program uruchamiany przy restarcie. Serwer odczytuje to ustawienie przy każdym restarcie. Przy pustej wartości uruchamia program z tej samej ścieżki, z której uruchomiono serwer |
| `restart-into-from-rcon` | `false` | Zezwala na używanie poleceń `restart into <path>`, `update` i `upgrade` przez RCON. Serwer odczytuje to ustawienie przy uruchomieniu |
| `restart-messages` | `false` | Wyświetla graczom nad paskiem szybkiego dostępu poniższe komunikaty o rozpoczęciu restartu, powrocie serwera i czasie trwania restartu lub o jego niepowodzeniu |
| `restart-message-start` | `Restarting… back in a moment` | Komunikat w chwili wstrzymania gry. Pusta wartość wyłącza komunikat |
| `restart-message-back` | `Back! (restart took {ms} ms)` | Komunikat po przejęciu obsługi graczy przez nowy proces. `{ms}` oznacza czas trwania restartu. Pusta wartość wyłącza komunikat |
| `restart-message-failed` | `Restart failed, the server runs on` | Komunikat, gdy restart się nie uda, a serwer działa dalej. Pusta wartość wyłącza komunikat |
| `restart-message-missing` | `Restart failed: the new build isn't there` | Komunikat, gdy brakuje programu, który ma się uruchomić przy restarcie. Pusta wartość wyłącza komunikat |
| `restart-rejoin-message` | `The server is restarting. Join again in a moment.` | Powód rozłączenia wyświetlany graczowi, gdy restart nie pozwala zachować połączenia i trzeba ponownie dołączyć do gry. Komunikat pojawia się zawsze. Pusta wartość przywraca domyślną treść |
| `restart-timeout` | 15 | Czas w sekundach, przez jaki serwer czeka na gotowość nowego procesu, zanim z powrotem przejmie obsługę graczy. Zakres od 1 do 25 |

Odpowiedź „Restarting the server” na polecenie `restart` to komunikat o wykonaniu polecenia, podobnie jak „Stopping the server” w przypadku `stop`. Gracz, który wydał polecenie, widzi odpowiedź, jeśli pozwala na to reguła gry `send_command_feedback`. Pozostali operatorzy widzą „[Name: Restarting the server]”. Tak samo standardowy serwer Minecraft (vanilla) informuje ich o poleceniach innych operatorów, a przy włączonym `broadcast-console-to-ops` również o poleceniach z konsoli.

### Aktualizacja {#upgrading}

Umieść nową wersję programu pod ścieżką, z której uruchomiono serwer, lub pod ścieżką wskazaną przez `restart-binary`, a następnie wydaj polecenie `restart`. Linux nie pozwala nadpisać działającego programu („Text file busy”), więc skopiuj nową wersję do tego samego katalogu pod inną nazwą, a potem zmień jej nazwę na docelową poleceniem `cp calcite-new /srv/mc/calcite.tmp && mv /srv/mc/calcite.tmp /srv/mc/calcite`. Jeśli nowy plik nie ma ustawionego bitu wykonywania, np. po przesłaniu przez SFTP lub menedżer plików w panelu, serwer przy restarcie nada właścicielowi pliku uprawnienie do jego wykonywania. Działający proces nadal ma otwarty stary plik, a przy restarcie uruchamia się nowy. Przy każdym restarcie serwer od nowa ustala, do którego pliku prowadzi ścieżka, więc możesz też zmienić cel dowiązania na nową wersję. Aby wypróbować wersję bez podmieniania plików, użyj `restart into /path/to/calcite`. Jeśli nie uda się jej uruchomić, dotychczasowy serwer będzie działał dalej.

Jeśli nowa wersja wymaga aktualizacji plików świata na dysku, nie może przejąć obsługi, dopóki dotychczasowy serwer ma te pliki otwarte. Serwer poinformuje cię o tym i będzie działał dalej. Zatrzymaj go i uruchom nową wersję.

### Zmiany od chwili dołączenia graczy {#what-changed-since-the-players-joined}

Jeśli przed restartem zmienisz ustawienie lub wersję programu, dane, które nowy proces przekazałby klientom, mogą się różnić od tych, które otrzymali przy dołączaniu do gry. Proces wymienia zmiany w wierszu zaczynającym się od `Changed since the clients joined`. Każdą ze zmian wprowadza na jeden z trzech sposobów. Żaden z nich nie wymaga rozłączenia graczy.

**W trakcie gry.** Nowy proces wysyła takie same pakiety, jakie wysłałby serwer vanilla po wprowadzeniu tej zmiany w trakcie gry.

| Co się zmieniło | Co otrzymują gracze |
| --- | --- |
| `view-distance`, `force-view-distance` | Nowy promień widzenia. Po zwiększeniu zasięgu klient otrzymuje dodatkowe chunki, a po zmniejszeniu usuwa te poza zasięgiem |
| `simulation-distance` | Nowy zasięg symulacji |
| `difficulty` | Nowy poziom trudności |
| `op-permission-level`, lista operatorów | Poziom uprawnień gracza i drzewo poleceń |
| Reguły gry `reduced_debug_info`, `immediate_respawn` i `limited_crafting` | Odpowiednie zdarzenie dotyczące bytu gracza i zdarzenia gry |
| `motd`, `server-icon.png` | Dane serwera |
| `bug-report-link` | Odnośniki serwera |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `resource-pack-prompt`, `require-resource-pack` | Serwer usuwa starą paczkę i proponuje nową. Odrzucenie wymaganej paczki powoduje rozłączenie, tak jak przy logowaniu |
| Paczka utworzona z folderów `assets/` wtyczek, `plugin-resource-pack-assets` | Jeśli zawartość paczki się zmieniła, serwer usuwa starą i proponuje nową. W przeciwnym razie gracze zachowują dotychczasową paczkę |
| `max-world-size`, granica świata | Granica świata |
| `hide-ores`, `hide-ores-decoys`, `hide-ores-raycast`, `hide-ores-extra-blocks` | Ponownie wszystkie swoje chunki, od najbliższego. To tyle samo danych co przy dołączaniu do gry. Przy włączonym `hide-ores-decoys` dzieje się tak przy każdym restarcie na gorąco, bo każdy proces sam rozmieszcza atrapy rud |
| Tagi, receptury i postępy z paczek danych lub nowej wersji programu | Tagi, receptury, księga receptur i postępy |
| Kanały rejestrowane przez wtyczki | Nowa lista kanałów |
| Inne zmiany w grze | Serwer ponownie wysyła listę graczy wyświetlaną klawiszem Tab, czas, pogodę, punkt odrodzenia, częstotliwość ticków, zdrowie, doświadczenie, efekty, atrybuty, paski bossów, polecenia i ekwipunek |

Od chwili uruchomienia nowego procesu bez powiadamiania klientów obowiązują ustawienia `allow-flight`, `allowed-connection-ids`, `broadcast-console-to-ops`, `broadcast-rcon-to-ops`, `chat-spam-threshold-seconds`, `command-spam-threshold-seconds`, `enable-legacy-status`, `enable-status`, `entity-broadcast-range-percentage`, `function-permission-level`, `hide-online-players`, `key-rotation-period-seconds`, `log-ips`, `max-chained-neighbor-updates`, `max-tick-time`, `pause-when-empty-seconds`, `player-idle-timeout`, `rate-limit`, `region-file-compression`, `spawn-protection`, `status-contact-details`, `sync-chunk-writes`, `text-filtering-config`, `text-filtering-version`. Dotyczy to również ustawień nasłuchu (`enable-query`, `query.port`, `enable-rcon`, `rcon.port`, `rcon.password`, `management-server-*`, `status-heartbeat-interval`) oraz wszystkich ustawień w pliku calcite.properties, których nie wymieniono w pozostałych tabelach w tej sekcji. Ustawienia `crash-guard` i `crash-keep-players` są odczytywane tylko przy starcie procesu, który uruchamiasz bezpośrednio, więc restart nie zmienia ich wartości.

**Zachowanie dotychczasowych wartości dla połączonych graczy.** Każde połączenie zachowuje wartości otrzymane przy logowaniu. Nowe wartości obowiązują dopiero przy kolejnych logowaniach.

| Co się zmieniło | Wpływ na już połączonych graczy |
| --- | --- |
| `network-compression-threshold` | Każdy zachowuje otrzymany próg kompresji |
| `enforce-secure-profile` | Każdy zachowuje wartość z chwili logowania. Według niej serwer weryfikuje wiadomości gracza na czacie |
| `online-mode`, `prevent-proxy-connections`, `velocity-forwarding`, `velocity-secret`, `login-throttle`, `pending-connections-per-address`, `accepts-transfers` | Bez zmian, bo gracze są już zalogowani |
| `max-players` | Serwer nie rozłącza żadnego gracza |
| `white-list`, `enforce-whitelist` | Serwer nie rozłącza żadnego gracza |
| `gamemode`, `force-gamemode` | Bez zmian. Ustawienia obowiązują przy dołączaniu do gry |
| `enable-code-of-conduct` i treść zasad postępowania | Bez zmian. Obowiązują przy dołączaniu do gry |
| `server-ip`, `server-port` | Gracze pozostają połączeni. Nowe połączenia trafiają na nowy adres i port |
| Para kluczy serwera generowana przy każdym uruchomieniu | Każde połączenie zachowuje uzgodnione szyfrowanie |
| Identyfikator serwera z nazwą wersji programu | Nową wartość widzą na ekranie debugowania gracze, którzy dołączą później lub ponownie przejdą konfigurację |

**Ponowna konfiguracja.** Niektóre dane klient może otrzymać tylko podczas konfiguracji i ponownego logowania. Serwer prosi każdego gracza o powrót do etapu konfiguracji. Klient na tym samym połączeniu przechodzi ją jeszcze raz z danymi z nowego procesu, po czym ponownie się loguje. Na chwilę pojawia się ekran wczytywania. Połączenie pozostaje aktywne i nikt nie widzi komunikatów o wyjściu z gry ani o dołączeniu. Gracz wraca w to samo miejsce, z tym samym ekwipunkiem i w tym samym pojeździe, zgodnie ze stanem zapisanym przez dotychczasowy serwer w chwili wstrzymania gry. Jak przy każdym restarcie na gorąco serwer zamyka otwarte okno gracza.

| Co się zmieniło |
| --- |
| `hardcore` |
| Wymiary, np. po dodaniu lub usunięciu wymiaru przez paczkę danych |
| Rejestry, np. po zmianie wariantu obrazu, biomu lub typu wymiaru przez paczkę danych albo po przejściu na wersję programu z innymi rejestrami |
| Włączone funkcje, np. po dodaniu paczki funkcji |
| Bloki, przedmioty, byty i inne elementy rejestrowane przez wtyczki, np. po dodaniu, usunięciu lub aktualizacji wtyczki |
| Rejestr paczki danych wysyłany przez wtyczkę klientom, którzy mają zainstalowany jej mod |
| `level-name`, czyli przejście do innego świata |
| Dane, które poprzednia wersja programu przekazywała klientom, a których obecna wersja nie rozpoznaje |

Ustawienia `level-seed`, `level-type`, `generator-settings`, `generate-structures`, `initial-enabled-packs` i `initial-disabled-packs` mają zastosowanie tylko podczas tworzenia świata, więc niczego nie zmieniają w istniejącym świecie. Ustawienia `use-native-transport` i `enable-jmx-monitoring` nie mają w Calcite żadnego efektu.

Gracze muszą opuścić serwer tylko wtedy, gdy nowy proces nie może przejąć ich połączeń. Przyczyną może być nieobsługiwany protokół klientów (nowa wersja gry), nieczytelny format przekazanych danych, użycie polecenia `restart transfer`, oczekujące odzyskiwanie świata przechowywanego przez wtyczkę, brak pewności, czy wszystkie zapisane dane trafiły na dysk, zapisywanie świata bez dziennika ratunkowego, praca serwera w systemie Windows lub rejestrowanie danych wejściowych (`record-inputs`). Przyczynę znajdziesz w konsoli we wpisach dotyczących restartu. Gracze wracają na serwer przez transfer, a jeśli `accepts-transfers` jest wyłączone, dostają prośbę o ponowne dołączenie (patrz niżej). Starsze wersje programu często nie potrafią odczytać danych przekazanych przez nowsze, dlatego przy powrocie do starszej wersji gracze zwykle muszą opuścić serwer.

### Restarty z zatrzymaniem serwera {#restarts-that-stop-first}

Czasami nowy proces nie może przejąć obsługi, dopóki dotychczasowy serwer działa. Polecenie `restart` zatrzymuje wtedy serwer tak jak `stop` i uruchamia go ponownie, gdy tylko zwolni on blokadę świata. Tak samo przebiega aktualizacja. Dotyczy to następujących przypadków.

- Serwer działa w systemie Windows.
- Serwer rejestruje dane wejściowe (`record-inputs`).
- Za przechowywanie własnego świata serwera odpowiada wtyczka.
- Świat utworzony przez wtyczkę nadal czeka na odzyskanie.
- Przy ustawieniu `sync-chunk-writes=false` nie udało się zapisać pliku regionu na dysku.
- Świat jest zapisywany bez dziennika ratunkowego, ponieważ nie można go było zapisać.

Gracze wracają przez transfer lub dostają prośbę o ponowne dołączenie, zgodnie z opisem w sekcji [Restart z transferem](#restarting-by-transfer).

Proces, który uruchamiasz, działa aż do zatrzymania ostatniego serwera. Dzięki temu kontener, usługa, panel hostingowy czy terminal nie wykrywa zakończenia procesu i nie uruchamia drugiego serwera. Jeśli w międzyczasie zażądasz zatrzymania serwera poleceniem `stop`, skrótem Ctrl+C lub sygnałem, serwer pozostanie wyłączony. W Linuksie i macOS proces nadzorujący ponownie uruchamia serwer, a przy `crash-guard=false` nowy program zajmuje miejsce poprzedniego z tym samym identyfikatorem procesu.

W systemie Windows proces, który uruchamiasz, tworzy drugi proces `calcite.exe` dla serwera i czeka na jego zakończenie. Dlatego w Menedżerze zadań widzisz dwa procesy. Pierwszy zajmuje około 5 MB pamięci, pozostawia konsolę do dyspozycji serwera i kończy pracę z jego kodem wyjścia. To jego identyfikator trafia do pliku wskazanego przez `--pidFile`. Zakończenie któregokolwiek z tych procesów w Menedżerze zadań zatrzymuje serwer bez zapisu. Przy `crash-guard=false` działa tylko jeden proces. Polecenie `restart` zatrzymuje wtedy serwer bez ponownego uruchamiania, a aktualizacja uruchamia nowy serwer jako osobny proces.

### Proces podtrzymujący {#the-holder}

Gdy `crash-guard` jest włączone, czyli domyślnie w Linuksie i macOS, rolę procesu podtrzymującego od początku pełni proces nadzorujący (zobacz [Ponowne uruchamianie po awarii](#starting-again-after-a-crash)). Przekazuje sygnały, odbiera statusy zakończonych procesów i kończy pracę wraz z ostatnim serwerem. Opisany poniżej mechanizm jest wtedy zbędny.

Przy `crash-guard=false` podczas pierwszego restartu na gorąco dotychczasowy serwer nie może po prostu zakończyć pracy, jeśli na zakończenie jego procesu czeka PID 1 w kontenerze, usługa systemd lub powłoka, z której uruchomiono go w terminalu. Zastępuje go więc niewielki proces o tym samym identyfikatorze PID. Proces ten pełni kilka funkcji.

- Przekazuje sygnały SIGTERM, SIGINT, SIGHUP i SIGUSR2 do bieżącego serwera. Dzięki temu `docker stop`, `systemctl stop` i Ctrl+C nadal zatrzymują serwer, a SIGUSR2 go restartuje.
- Przekazuje też sygnał zatrzymania, który nadejdzie podczas przekazywania obsługi przy restarcie. Jeśli sygnał dotrze najpierw do dotychczasowego serwera, trafi do nowego wraz z przekazywanymi danymi. Jeśli nadejdzie w chwili, gdy proces podtrzymujący zajmuje miejsce dotychczasowego serwera, poczeka na ten proces.
- Odbiera statusy zakończonych procesów, co należy do obowiązków procesu o PID 1.
- Kończy pracę wraz z ostatnim serwerem i zwraca ten sam kod wyjścia.

Proces podtrzymujący zajmuje około 6 MB pamięci, nie otwiera logu i niczego nie zapisuje. Kolejne restarty korzystają z tego samego procesu, więc zawsze działa tylko jeden. Jeśli wymusisz jego zakończenie, serwer wykryje zamknięcie kanału i prawidłowo się wyłączy.

### Docker {#docker}

Jeśli Calcite działa w kontenerze jako PID 1 z ustawieniem `restart: unless-stopped`, nie musisz wprowadzać dodatkowych zmian.

- Proces podtrzymujący zachowuje PID 1 między restartami i przekazuje do serwera żądanie `docker stop`.
- Przy restarcie serwer zapisuje tylko to, co przy zwykłym uruchomieniu, i wyłącznie we własnym folderze. Główny system plików może więc być dostępny tylko do odczytu.
- Jeśli program znajduje się na woluminie, np. `restart-binary=/data/calcite`, skopiuj tam nową wersję i wykonaj `docker kill --signal USR2 calcite`.
- Tak jak dotychczas daj serwerowi czas na zapis przy `docker stop`, ustawiając `--stop-timeout 60`.

### Bezpieczeństwo {#security}

Kanał sterujący to para gniazd bez pliku i bez nazwy, więc żaden inny proces nie może się do niego podłączyć. Przekazywane dane, w tym klucze połączeń, nigdy nie trafiają na dysk. Serwer nie zapisuje w logu żadnych kluczy, w tym kluczy czatu, ani stanu szyfrowania. Gniazda klientów są otwarte tylko w dotychczasowym serwerze i w nowym procesie. Proces podtrzymujący zachowuje tylko własny kanał. Polecenie `restart into` uruchamia program ze wskazanej ścieżki z uprawnieniami użytkownika serwera. Dlatego możesz go użyć tylko z konsoli, a przez RCON wyłącznie przy `restart-into-from-rcon=true`. Przed sprawdzeniem pliku serwer przekształca ścieżkę względną w bezwzględną na podstawie folderu serwera. Dzięki temu uruchamia dokładnie ten plik, który sprawdził.

### Czego nie zachowuje restart na gorąco {#what-a-hot-restart-doesnt-carry-over}

- Otwarte kontenery zamykają się jak przy każdym rozłączeniu. Ich zawartość zostaje zapisana.
- Tak jak przy zatrzymaniu i ponownym uruchomieniu serwera przepada stan, którego serwer vanilla nie zapisuje. Dotyczy to trwającego użycia przedmiotu, np. napinania łuku czy jedzenia, a także `/tick freeze`. Klienci otrzymują informację o częstotliwości ticków nowego procesu i o tym, że ich wykonywanie nie jest wstrzymane.
- Ponieważ świat jest wczytywany od nowa, wszystkie byty poza graczami dostają nowe identyfikatory. Serwer ponownie wysyła je klientom. Byty mogą nagle przeskoczyć na swoje dokładne pozycje.
- Gracze w trakcie logowania lub konfiguracji dostają prośbę o ponowne dołączenie.
- Gracz połączony przez wtyczkę tłumaczącą jego wersję protokołu przez chwilę widzi ponowne wczytywanie świata. Informacje wtyczki o połączeniu pozostają w poprzednim procesie, więc nowy proces ponownie przeprowadza klienta przez konfigurację i przywraca gracza w tym samym miejscu. Gracz loguje się ponownie, więc zmiana `unsigned-chat-for-older-versions` obejmuje go od razu.
- Wymaga to wtyczki, która potrafi przejąć trwające połączenie. Jeśli wtyczka tego nie potrafi, gracz dostaje prośbę o ponowne dołączenie. Opuszcza grę w chwili jej wstrzymania, a serwer zapisuje jego dane jak przy każdym rozłączeniu. Nawet jeśli restart się potem nie powiedzie, gracz musi ponownie dołączyć.

## Restart z transferem {#restarting-by-transfer}

Gdy przy restarcie nie można przekazać połączeń graczy nowemu procesowi, Calcite używa standardowego pakietu transferu z Minecrafta, aby skierować każdego gracza z powrotem na serwer bez zwykłego rozłączania. Dzieje się tak, gdy przy restarcie na gorąco nowa wersja nie potrafi odczytać stanu poprzedniej lub nie obsługuje protokołu klientów, a także przy `restart transfer`, w systemie Windows i podczas rejestrowania danych wejściowych. Pozostałe zmiany serwer wprowadza z zachowaniem połączeń graczy (patrz wyżej). Jeśli nowy proces ulegnie awarii lub nie uda się go uruchomić, nie dochodzi do transferu. Dotychczasowy serwer z powrotem przejmuje obsługę graczy i działa dalej. Przy restarcie na gorąco dotychczasowy serwer wysyła graczy do nowego procesu dopiero po 3 sekundach jego pracy. Jeśli nowy proces zawiedzie wcześniej, gracze nadal są na dotychczasowym serwerze. Gracze przez chwilę widzą ekran „Connecting to the server” i wracają w to samo miejsce. Ani oni, ani pozostali gracze nie widzą komunikatów „joined the game” czy „left the game”.

Jak przebiega transfer?

1. Serwer zamyka otwarte okno każdego gracza tak, jakby gracz sam je zamknął. Przedmioty trzymane kursorem i umieszczone w siatce wytwarzania wracają do ekwipunku. Śpiący gracze się budzą.
2. Przy restarcie na gorąco serwer zapisuje świat przed uruchomieniem nowego procesu. Jeśli nie ma nowego procesu, zapis odbywa się w ramach samego restartu.
3. Każdy gracz obecny w świecie lub jeszcze w trakcie konfiguracji otrzymuje ciasteczko `calcite:restart`, a następnie pakiet transferu na adres i port, z którymi się połączył, lub na adres wskazany przez `restart-transfer-address`, jeśli go ustawisz. Serwer utrzymuje każde połączenie do chwili, gdy klient odczyta pakiet transferu i zamknie połączenie, jednak nie dłużej niż 5 sekund. W tym czasie odczytuje i odrzuca dane wysyłane przez klienta. Zamknięcie połączenia z nieodczytanymi danymi wejściowymi spowodowałoby jego zresetowanie, przez co pakiet transferu mógłby zaginąć, zanim klient go odczyta.
4. Gracze łączą się ponownie i przechodzą zwykłe uwierzytelnianie. Następnie podczas logowania serwer prosi o ciasteczko. Jeśli jest ono prawidłowe, gracz dołącza bez komunikatu, wraca w to samo miejsce, patrzy w tę samą stronę i znów dosiada swojego wierzchowca lub zajmuje miejsce w pojeździe.

Co jest potrzebne do transferu?

- Ustaw `accepts-transfers=true` w pliku server.properties. Gdy ta opcja jest wyłączona, serwer odrzucałby graczy wracających przez transfer. Dlatego zamiast pakietu transferu wysyła każdemu prośbę o ponowne dołączenie o treści określonej przez `restart-rejoin-message`.
- W chwili wysłania pakietu transferu adres docelowy musi już przyjmować połączenia. Klient vanilla od razu podejmuje jedną próbę połączenia. Jeśli nie otrzyma odpowiedzi, wyświetla „Failed to connect to the server”. Przy restarcie na gorąco nowy proces ma już wtedy gniazdo nasłuchujące. Przy restarcie, który [najpierw zatrzymuje serwer](#restarts-that-stop-first), do transferu dochodzi tylko wtedy, gdy `restart-transfer-address` wskazuje serwer, który odpowiada. W przeciwnym razie gracze otrzymują opisaną wyżej prośbę.

Kto zamiast pakietu transferu dostaje prośbę o ponowne dołączenie?

- Gracze w trakcie logowania, bo protokół logowania nie przewiduje pakietu transferu.
- Gracze korzystający z wersji starszej niż 1.20.5 i połączeni przez wtyczkę tłumaczącą protokół, bo w tych wersjach nie ma pakietu transferu.
- Przy przejęciu obsługi przez nowy proces również gracze połączeni przez wtyczkę, która tłumaczy ich wersję protokołu, ale nie potrafi wznowić połączenia. Opuszczają grę w chwili jej wstrzymania, zanim serwer wyśle jakikolwiek pakiet transferu.
- Wszyscy gracze, jeśli `accepts-transfers` jest wyłączone.
- Wszyscy gracze za serwerem proxy Velocity (`velocity-forwarding=true`), bo transfer ominąłby proxy.

### restart-transfer-address {#restart-transfer-address}

Ustawienie `restart-transfer-address` w pliku calcite.properties określa, dokąd serwer ma skierować graczy zamiast na adres, z którym się połączyli. Podaj `host` lub `host:port`. Domyślny port to 25565. Adres IPv6 umieść w nawiasach kwadratowych, np. `[2001:db8::1]:25565`. Użyj tej opcji, gdy na czas restartu chcesz przenieść graczy na inny serwer, np. do lobby, albo gdy serwer nie może skierować ich z powrotem na adres, który wpisali. Przy restarcie, który [najpierw zatrzymuje serwer](#restarts-that-stop-first), przed wysłaniem graczy na wskazany adres serwer przerywa nasłuch, a następnie sprawdza, czy adres docelowy przyjmuje połączenia. Dzięki temu adres wskazujący na wyłączany właśnie serwer nie przejdzie testu. Serwer uruchomi się ponownie w dotychczasowym miejscu niezależnie od tego, czy gracze trafili pod wskazany adres. Jeśli chcesz przenieść serwer na stałe, użyj `stop`.

Aby gracze dołączali bez komunikatu, serwer docelowy musi mieć ten sam plik `calcite-restart.secret`. Bez niego dołączą w zwykły sposób. Dopilnuj, aby zegary obu maszyn różniły się najwyżej o kilka sekund.

### Ciasteczko i tajny klucz {#the-cookie-and-the-secret}

Ciasteczko zawiera token z następującymi danymi.

- UUID gracza.
- Czas utworzenia tokenu i czas wygaśnięcia (60 sekund później).
- Losowa wartość jednorazowa (nonce).
- Dane o położeniu gracza, czyli wymiar, pozycja, kierunek patrzenia i UUID bytu, na którym gracz siedział.

Serwer podpisuje token za pomocą HMAC-SHA256 z użyciem 32-bajtowego tajnego klucza z pliku `calcite-restart.secret` w folderze serwera. Tworzy ten plik przy pierwszym restarcie, który go wymaga, i zachowuje go na przyszłość. Tylko użytkownik serwera może go odczytać (tryb 0600). Calcite odmawia użycia pliku z kluczem, jeśli mogą go odczytać inni użytkownicy. Informuje o tym w logu. Jeśli usuniesz plik, przy następnym restarcie powstanie nowy. Ani klucz, ani token nigdy nie trafiają do logu. Przy włączonym `record-inputs` zapis danych wejściowych zawiera wysłane tokeny, a także klucz prywatny serwera. Chroń go równie starannie jak tajny klucz.

Podczas logowania serwer prosi o ciasteczko tylko wtedy, gdy gracz trafił na niego przez transfer, a serwer ma tajny klucz. Serwer odrzuca ciasteczko w następujących przypadkach.

- Podpis się nie zgadza.
- Token wygasł lub podany czas jego utworzenia wyprzedza bieżący czas o ponad 5 sekund.
- Token wystawiono dla innego gracza.
- Token został już użyty. Każdy token działa tylko raz, a przy restarcie na gorąco nowy proces przejmuje informacje o wykorzystanych tokenach.
- Zawartość ciasteczka w ogóle nie jest tokenem.

Jeśli serwer odrzuci ciasteczko, zapisuje przyczynę w logu, a gracz dołącza w zwykły sposób. Ciasteczko nigdy nie zastępuje uwierzytelniania. W trybie online serwer nadal weryfikuje każdego gracza na serwerze sesji Mojang, a UUID z ciasteczka musi się zgadzać z UUID uwierzytelnionego profilu. Ciasteczko decyduje tylko o tym, czy gracz dołączy bez komunikatu i gdzie się pojawi, jeśli w zapisanych danych brakuje jego pozycji. Ekwipunek i wszystkie pozostałe informacje pochodzą z zapisanych danych gracza.

## Wtyczki przy aktualizacji i przywracaniu poprzedniej wersji {#plugins-across-upgrades-and-rollbacks}

Jeśli przerwano aktualizację pliku wykonywalnego lub przywracanie jego poprzedniej wersji, nie podmieniaj go ręcznie na starszą wersję. Może ona nie rozpoznawać dziennika wymiany plików i odmówić uruchomienia. Zanim wrócisz do starszej wersji, pozwól wersji obsługującej dziennik dokończyć odzyskiwanie. Nie usuwaj dziennika, bo plik wykonywalny i biblioteka Wasmtime mogą do siebie nie pasować.

Polecenie `upgrade` po utworzeniu kopii zapasowej świata, a przed wymianą programu, kopiuje foldery `plugins/` i `plugins-data/` do `backups/pre-upgrade-<from>-<timestamp>-plugins/`. Jeśli wtyczki działają jako moduły WASM, na tym etapie nowe wydanie jest już pobrane, aby można było sprawdzić ich zgodność z dołączoną biblioteką Wasmtime. Po zapisaniu każdego pliku Calcite ponownie go odczytuje i sprawdza jego sumę SHA-256. W pliku `plugin-set.txt` w folderze kopii znajdziesz listę wszystkich plików wraz z ich sumami SHA-256 i rozmiarami. Podobnie jak kopia świata, kopia wtyczek powstaje w trakcie pracy serwera. Własna baza danych każdej wtyczki, `plugins/<id>/plugin.sqlite`, oraz każda baza danych SQLite otwarta przez wtyczkę w jej folderze danych są kopiowane w całości ze wszystkim, co wtyczka do tej pory zapisała. Inny plik, do którego wtyczka w tym czasie zapisuje dane, może się skopiować tylko częściowo. Jeśli kopiowanie się nie powiedzie, aktualizacja zostanie przerwana bez zmian w działającym serwerze.

Kopie zapasowe utworzone przy aktualizacji nie są przywracane automatycznie. Aby wrócić do poprzedniej wersji, zatrzymaj serwer i ręcznie przywróć razem kopię świata i kopię wtyczek. Przywróć folder świata z `backups/pre-upgrade-<from>-<timestamp>/`, a foldery `plugins` i `plugins-data` z `backups/pre-upgrade-<from>-<timestamp>-plugins/` umieść w miejscu `plugins/` i `plugins-data/` (najpierw przenieś obecne foldery gdzie indziej). Jeśli przywrócisz tylko jedną z tych kopii, dane wtyczek nie będą pasować do świata. Polecenie `upgrade` podaje lokalizacje obu folderów przy tworzeniu kopii.

Każda instalacja, aktualizacja i dezinstalacja wtyczki poleceniem `plugin` (zobacz [Instalowanie wtyczek](guide/installing-plugins.md)) oraz każda aktualizacja wtyczek poleceniem `update --plugins` tworzy w `backups/` punkt przywracania w miejsce poprzedniego. Poleceniem `plugin rollback confirm` lub, jeśli od tego czasu nie aktualizowano osobno Calcite, poleceniem `update rollback` przywrócisz razem foldery `plugins/` i `plugins-data/` przy restarcie, zanim załaduje się jakakolwiek wtyczka. Calcite najpierw sprawdza kopię zapasową na podstawie `plugin-set.txt` i odrzuca ją, jeśli jest uszkodzona. Przy restarcie kopiuje bieżącą zawartość obu folderów do `backups/plugins-replaced-<time>/`, sprawdza tę kopię i dopiero wtedy podmienia oba foldery. Jeśli dotychczasowy proces nadal ma otwarty plik w którymś z nich, Calcite czeka do 20 sekund na jego zamknięcie. Jeśli uruchamianie zostanie przerwane po przeniesieniu folderu w inne miejsce, w logu znajdziesz jego ścieżkę. Dopóki folder nie wróci na miejsce, żadna wtyczka się nie załaduje. Przywracanie nigdy nie nadpisuje starszego folderu `plugins-replaced`. Nowy proces nie przejmuje stanu wtyczek z poprzedniego procesu. Jeśli coś pójdzie nie tak, zanim oba foldery znajdą się na miejscu, Calcite cofa wykonane przeniesienia i zapisuje przyczynę w logu, a serwer uruchamia się z dotychczasowymi wtyczkami. Jeśli nie uda się potem usunąć wpisu o przywracaniu, podczas tego uruchomienia nie załaduje się żadna wtyczka. Calcite ponowi próbę przy następnym pełnym uruchomieniu. Jeśli nie uda się przenieść folderów z powrotem, Calcite zapisze w logu lokalizację kopii. Aż do następnego pełnego uruchomienia nie załaduje żadnej wtyczki, nawet po restarcie na gorąco. Przy następnym pełnym uruchomieniu dokończy operację lub ją cofnie. Wersja programu uruchamiana po przywróceniu musi obsługiwać ten mechanizm. Starsza wersja zostawi operację do następnego uruchomienia wersji, która ją obsługuje.

Jeśli zaplanujesz przywrócenie wtyczek, na każdym systemie nastąpi pełny restart. Serwer rozłączy graczy i uruchomi się ponownie. Przy restarcie na gorąco poprzedni proces mógłby odzyskać kontrolę nad serwerem i kontynuować pracę z podmienionymi w międzyczasie folderami. Dlatego jeśli restart na gorąco rozpocznie się przed pełnym restartem, przywracanie poczeka, a serwer cię o tym poinformuje. Przed zmianą jakiegokolwiek pliku wtyczki Calcite zapisuje punkt przywracania. Nawet jeśli w trakcie operacji proces serwera zostanie nagle zakończony, `plugin rollback` przywróci zestaw wtyczek sprzed zmiany. Opisaną wyżej kopię zapasową z aktualizacji programu przywracasz ręcznie.

Dane zapisane przez wtyczki po utworzeniu kopii zapasowej pozostają w folderze `plugins-replaced`. Calcite nie łączy ich z przywróconym zestawem. Aby odzyskać część tych danych, zatrzymaj serwer, skopiuj potrzebne pliki z `backups/plugins-replaced-<time>/plugins-data/<plugin>/` do `plugins-data/<plugin>/` i uruchom serwer. Kopiuj tylko pliki, które przywrócona wersja wtyczki potrafi odczytać, ponieważ format zapisu danych może się różnić między wersjami.

## Po awarii {#after-a-crash}

### Skutki awarii dla gracza {#what-a-crash-costs-a-player}

Co się dzieje z graczem obecnym w świecie w chwili awarii serwera przy domyślnych ustawieniach w Linuksie i macOS?

1. Gracz widzi w grze ekran „Reconfiguring”. [Proces nadzorujący](#the-supervisor-holds-the-connections) utrzymuje otwarte połączenie, a historia czatu zostaje zachowana.
2. Po mniej więcej sekundzie wraca do świata w miejscu, w którym według serwera znajdował się tuż przed awarią.
3. Traci co najwyżej około ćwierć sekundy postępu. Żaden przedmiot nie znika ani nie pojawia się w dwóch egzemplarzach.

Nikt nie musi ponownie dołączać do gry, uruchamiać serwera ani naprawiać świata. Raport o awarii znajdziesz w `crash-reports/`. To, co spowodowało awarię, nie wróci do świata, dopóki operator na to nie zezwoli.

Powrót do gry trwa dłużej, jeśli gracze właśnie odkryli duży obszar nowego terenu. Serwer musi najpierw zapisać w świecie każdy chunk z dziennika i sprawdzić poprawność zapisu. Do tego czasu gracze pozostają połączeni i widzą ekran „Reconfiguring”. W jednym teście przywrócenie 26 592 chunków i 45 598 chunków z danymi bytów zajęło od 18 do 27 sekund. W innym przywrócenie 25 355 chunków i 50 128 chunków z danymi bytów zajęło od 19 do 37 sekund. Oba testy przeprowadzono na czterech rdzeniach procesora Core i9-13900K z systemem plików btrfs. Jeśli do przywrócenia jest co najmniej 500 chunków, w konsoli zobaczysz ich liczbę, a następnie mniej więcej co 5 sekund informację o postępie. Poczekaj na zakończenie operacji. Jeśli ją przerwiesz, przy następnym uruchomieniu rozpocznie się od nowa.

Do pomiarów użyto `src/rig/crash_guard.calx --shipped`. Trzech graczy stawiało bloki, chodziło, napełniało skrzynię, zmieniało imię zwierzaka i wyrzucało przedmioty. Z konsoli ustawiano wynik i czas. Po upływie od 22 do 31 sekund wywoływano awarię serwera. Każdy scenariusz powtórzono 10 razy. Ostatnia kolumna przedstawia wyniki działania polecenia kill -9 przy wyłączonym procesie nadzorującym i dzienniku. Wykonano 20 prób. W tej konfiguracji serwer zapisuje dane tak jak serwer vanilla. Od ostatniego zapisu do przerwania pracy mijało od 20 do 35 sekund. Serwer vanilla zapisuje dane automatycznie co 5 minut, więc tyle postępu można stracić. W tabeli podano medianę i najgorszy wynik w sekundach, oddzielone ukośnikiem.

| | Błąd panic w wątku serwera | Błąd panic w trakcie ticku moba | Zakończenie serwera przez kill -9 | kill -9 przy zapisie jak na serwerze vanilla |
| --- | --- | --- | --- | --- |
| Powrót do gry | 0,93 / 1,54 | 1,02 / 1,76 | 0,64 / 0,93 | Rozłączenie |
| Wznowienie pracy serwera | 0,55 / 0,95 | 0,63 / 1,12 | 0,26 / 0,45 | Po uruchomieniu z zewnątrz |
| Najdłuższa przerwa między pakietami | 0,41 / 0,61 | 0,55 / 0,81 | 0,45 / 0,75 | |
| **Utracony czas gry** | | | | |
| Postawione bloki | 0,0 / 0,2 | 0,1 / 0,2 | 0,0 / 0,1 | 7,5 / 9,4 |
| Zawartość skrzyni napełnianej przez gracza | 0,0 / 0,2 | 0,0 / 0,2 | 0,0 / 0,0 | 6,5 / 9,7 |
| Pozycja gracza | 0,1 / 0,2 | 0,2 / 0,2 | 0,2 / 0,3 | 28,2 / 34,6 |
| Ekwipunek gracza | 0,0 / 0,2 | 0,0 / 0,2 | 0,0 / 0,0 | 27,7 / 34,2 |
| Imię zwierzaka | 0,0 / 0,0 | 0,0 / 0,1 | 0,0 / 0,0 | 27,5 / 34,0 |
| Wyrzucone przedmioty | 0,0 / 0,0 | 0,0 / 0,0 | 0,0 / 0,0 | 27,3 / 33,8 |
| Wynik | 0,0 / 0,0 | 0,0 / 0,0 | 0,0 / 0,1 | 28,1 / 34,6 |
| Czas w grze | 0,0 / 0,0 | 0,0 / 0,0 | 0,0 / 0,0 | 25,7 / 32,2 |
| Powielone lub utracone przedmioty | Brak | Brak | Brak | Powielono od 15 do 25 z 36 |

Utracony czas gry liczy się od chwili, gdy gracz zobaczył efekt cofniętej czynności (pojawienie się bloku, zapełnienie miejsca w skrzyni, zmianę imienia zwierzaka, odpowiedź w konsoli), do awarii. Czynności, o których informacja w chwili awarii była jeszcze w drodze do serwera, nie dały widocznego efektu, więc nie wliczono ich do pomiaru. W każdej próbie z włączonymi zabezpieczeniami wszyscy trzej gracze zachowali połączenie, `calcite --check-world` nie wykryło żadnych problemów i powstał raport o awarii. W próbach z mobem serwer odtworzył go z dziennika, a nowy proces usunął go podczas wczytywania.

W pliku calcite.properties możesz skonfigurować poszczególne zabezpieczenia. Tabela opisuje ich działanie i sposób wyłączania.

| Zabezpieczenie | Działanie | Wyłączanie |
| --- | --- | --- |
| [Proces nadzorujący](#starting-again-after-a-crash) | Ponownie uruchamia serwer po awarii i sporządza raport po wymuszonym zakończeniu procesu lub zawieszeniu serwera | Przy `crash-guard=false` awaria kończy proces tak jak na serwerze vanilla. Przestają też działać wymienione niżej funkcje wymagające procesu nadzorującego |
| [Utrzymywanie połączeń graczy](#players-through-a-crash) | Zachowuje połączenie każdego gracza podczas awarii | Przy `crash-keep-players=false` wszyscy tracą połączenie i muszą ponownie dołączyć, gdy serwer wznowi pracę |
| [Dziennik ratunkowy](#the-rescue-journal) | Zapisuje stan gry co ćwierć sekundy | Przy `rescue-journal=false` awaria powoduje taką samą utratę postępu jak na serwerze vanilla |
| [Ochrona przed zawieszeniem](#hangs) | Wymusza zakończenie procesu serwera, który przestał wykonywać ticki, i uruchamia go ponownie | `crash-hang-seconds=0` |
| [Ochrona przed pętlą awarii](#crash-loops) | Po 3 awariach w ciągu 10 minut pozostawia serwer wyłączony | Nie można jej wyłączyć. Najwyższy dostępny limit to `crash-loop-limit=100` |
| [Kwarantanna](#the-crash-report-and-the-quarantine) | Nie dopuszcza do świata tego, co spowodowało awarię | Brak ustawienia. Poleceniem `quarantine release <id>` zwolnisz z kwarantanny pojedynczy wpis |
| Komunikaty | Informują graczy, że serwer podtrzymuje ich połączenia i dlaczego wrócili do gry | Domyślnie wyłączone. Aby je włączyć, ustaw `crash-messages=true` |

Czym Calcite różni się od serwera vanilla?

| | Serwer vanilla | Calcite |
| --- | --- | --- |
| Po awarii | Proces kończy pracę. Trzeba go uruchomić ponownie z zewnątrz | Proces nadzorujący uruchamia serwer ponownie w około sekundę |
| Gracze | Tracą połączenie. Dołączają ponownie, gdy serwer wznowi pracę | Zachowują połączenie i wracają do gry po około sekundzie |
| Utrata postępu po kill -9 lub zakończeniu procesu przez OOM killer z powodu braku pamięci | Około 10 sekund zmian bloków, a w pozostałych przypadkach wszystko od ostatniego automatycznego zapisu, do 5 minut | Około ćwierć sekundy |
| Utrata postępu po wyjątku w wątku serwera | Brak. Po wystąpieniu wyjątku serwer zapisuje świat w takim stanie, w jakim pozostawił go wyjątek | Około ćwierć sekundy. Serwer niczego nie zapisuje ze świata modyfikowanego przez wątek, który uległ awarii |
| Przedmioty przeniesione do skrzyni przed kill -9 | Pojawiają się w obu miejscach | Pojawiają się tylko raz, tam, gdzie były |
| Przyczyna awarii | Przy następnym uruchomieniu serwer ponownie wczytuje element, który spowodował awarię, co często prowadzi do kolejnej awarii | Element trafia do kwarantanny |

### Dziennik ratunkowy {#the-rescue-journal}

Calcite prowadzi dziennik ratunkowy. Dzięki niemu w razie awarii tracisz ułamek sekundy gry zamiast całego postępu od ostatniego automatycznego zapisu. Przedmioty nie pojawiają się w dwóch miejscach naraz ani nie znikają. To celowe usprawnienie względem serwera vanilla.

Co ćwierć sekundy, na koniec ticku, serwer zapisuje zmiany w `rescue/<level-name>/` w folderze serwera, obok folderu świata. Jeśli `level-name` jest ścieżką, kończy się znakiem `.` lub spacją albo zawiera znak niedozwolony w nazwach plików w systemie Windows, np. `:`, serwer używa folderu `rescue-paths/<SHA-256 of level-name>/`. W przypadku takiego świata wszystkie dalsze odwołania do `rescue/<level-name>/` oznaczają właśnie ten folder. Poniższe dane są zapisywane według stanu na koniec tego samego ticku.

- Dane graczy, czyli pozycja, ekwipunek, skrzynia Endu, doświadczenie, efekty oraz pojazdy i wierzchowce. Co 30 sekund także postępy i statystyki.
- Plik `level.dat` i zmienione dane zapisu, m.in. wyniki, mapy, dane przechowywane przez polecenia, najazdy, granica świata i czas.
- Każdy chunk zmieniony podczas gry, w tym postawione lub zniszczone bloki oraz zmiany w skrzyniach i innych bytach blokowych.
- Byty w pobliżu każdego gracza, byty, które przeniosły się między chunkami, a co 10 sekund wszystkie wczytane byty.

Każdy zapis tworzy jedną partię danych z sumą kontrolną, którą serwer synchronizuje z dyskiem. Dane gracza trafiają do tej samej partii co dane skrzyni, do której włożył przedmioty, lub dane przedmiotów, które wyrzucił. Dzięki temu po awarii serwer odtwarza je razem. Przy dużym obciążeniu serwera lub powolnym dysku zapis może się opóźnić o kilka sekund, aż wszystkie potrzebne dane będzie można ująć w jednej partii. Przy każdym zwykłym zapisie dane gracza lub świata trafiają do dziennika przed zapisaniem do pliku. Dane bytów z każdego wymiaru również trafiają najpierw do osobnego dziennika. Dzięki temu dziennik nigdy nie jest starszy od świata. Sam folder świata serwer zapisuje dokładnie tak jak serwer vanilla. Przy prawidłowym wyłączeniu serwer usuwa dziennik. Robi to też przy restarcie na gorąco, gdy zapis trafi już na dysk. Jeśli czegoś nie uda się zapisać, serwer przy wyłączaniu zachowa dziennik i odnotuje to w logu, a przy następnym uruchomieniu odzyska z niego dane. Przy `sync-chunk-writes=false` chunk pozostaje w dzienniku, dopóki plik regionu, w którym go zapisano, nie trafi na dysk. Jeśli zapis tego pliku na dysku się nie uda, w logu pojawi się informacja o błędzie, a dziennik pozostanie na miejscu. Jeśli serwer wykryje ten błąd dopiero po wstrzymaniu gry, restart na gorąco się nie powiedzie. W pozostałych przypadkach restart [najpierw zatrzymuje serwer](#restarts-that-stop-first), a przy uruchamianiu serwer odtwarza dane z dziennika. Przed restartem sprawdź dysk.

Przy następnym uruchomieniu, jeszcze przed wczytaniem świata, serwer odtwarza w nim dane z dziennika, o ile uda się prawidłowo odczytać każdą partię. Sprawdza sumy kontrolne, poprawność struktury wszystkich plików i chunków, zgodność pliku każdego gracza z jego właścicielem, zgodność pozycji każdego chunka z zapisanymi współrzędnymi i zgodność wersji danych z wersją serwera. Sprawdza też, czy plik `level.dat` świata jest znany dziennikowi, żeby nie nadpisać świata przywróconego z kopii zapasowej. Jeśli awaria przerwała zapis ostatniej partii, serwer ją pomija. Jeśli nie uda się odczytać lub zapisać pliku, np. z powodu braku miejsca na dysku, otwarcia pliku w innym programie w systemie Windows lub braku uprawnień, serwer cofa wprowadzone zmiany i przez pięć sekund ponawia próby. Gdy w systemie Windows plik jest otwarty w innym programie, serwer ponawia próby przez minutę i od razu podaje w logu, na który plik czeka. Wystarczy zamknąć ten program. Po wyczerpaniu czasu serwer się zatrzymuje, a dziennik pozostaje na miejscu. W logu znajdziesz nazwę pliku i przyczynę błędu, a jeśli dysk jest pełny, także przybliżoną liczbę brakujących MB. Masz dwie możliwości. Zwolnij miejsce lub usuń inną przeszkodę i ponownie uruchom serwer, aby odzyskać wszystkie dane. Możesz też, jeśli log potwierdza, że świat jest w stanie z ostatniego zapisu, przenieść `rescue/<level-name>/` w inne miejsce i uruchomić serwer bez dziennika. Stracisz wtedy postęp od ostatniego pełnego zapisu. Pliku o nazwie zbyt długiej dla danego systemu plików nie dałoby się zapisać również w świecie. Serwer pomija taki plik, podaje jego nazwę w logu i przywraca pozostałe dane. Podobnie postępuje z chunkiem zawierającym ponad 128 MiB danych, bo nie potrafi odczytać tak dużego chunka. Przywraca go z wcześniejszego wpisu w dzienniku, a jeśli nie ma takiego wpisu lub ostatni zapis jest nowszy, pozostawia chunk w stanie z ostatniego zapisu. Byty zawsze odtwarza z wpisu w dzienniku, bo ich zapis nie zawiera znacznika czasu. W logu znajdziesz informację, z którego źródła przywrócono dane. Jeśli pliku `level.dat` nie da się już odczytać, zastąp go starszą kopią, np. z kopii zapasowej. Dziennik jest zwykle nowszy od takiej kopii, więc serwer przeniesie go w inne miejsce zgodnie z opisem poniżej, a postęp od ostatniego zapisu przepadnie. Jeśli sam dziennik jest uszkodzony lub odczytane dane nie zgadzają się z zapisanymi, a przy żadnym wcześniejszym uruchomieniu nie rozpoczęto jeszcze odtwarzania danych z dziennika (patrz niżej), serwer przenosi cały dziennik do `rescue/<level-name>/refused-<time>/`, zapisuje błąd w logu i uruchamia świat w stanie z ostatniego zapisu. Najpierw cofa wszystkie zmiany, które zdążył wprowadzić. Jeśli nie da się czegoś cofnąć, np. z powodu braku miejsca na dysku, lub uruchamianie zostanie przerwane, np. przez kolejną awarię, dziennik pozostaje na miejscu. Przy następnym uruchomieniu serwer wznowi odzyskiwanie. Serwer nie uruchomi się, dopóki nie odtworzy całego dziennika, więc jeśli dysk jest pełny, zwolnij miejsce i ponownie uruchom serwer. Zostaw wtedy folder ratunkowy na miejscu, bo bez niego świat może być niekompletny. Jeśli katalog świata jest pusty, serwer także przenosi dziennik do `refused-<time>/` i tworzy nowy świat. Jeśli dysk z tym katalogiem nie był zamontowany, poprzedni świat nadal się na nim znajduje. Zatrzymaj serwer i zamontuj dysk. Jeśli bezpośrednio w `rescue/<level-name>/` są pliki `.bin`, należą do nowego świata: najpierw przenieś je w inne miejsce. Potem przenieś pliki z `refused-<time>/` z powrotem do `rescue/<level-name>/` i uruchom serwer ponownie. Zanim serwer zastąpi pliki, w tym pliki regionów, danymi z dziennika, kopiuje je do podfolderu `replaced/` w `rescue/<level-name>/recovering-<id>/`. Po zakończeniu odzyskiwania ten ostatni folder zmienia nazwę na `rescue/<level-name>/applied-<time>/`. Serwer zachowuje 3 ostatnio zastosowane dzienniki. Chunki są przywracane bez danych o oświetleniu. Serwer oblicza je na nowo przy wczytywaniu chunków. W logu znajdziesz podsumowanie odzyskanych danych.

```
Po nieprawidłowym zamknięciu serwera odzyskano z dziennika ratunkowego: dane 3 graczy, level.dat, 7 plików z zapisanymi danymi, 3 pliki z postępami i statystykami, 9 chunków i 105 chunków z danymi bytów (stan na tick 800). Zastąpione dane znajdują się w ./rescue/world/applied-2026-12-05_16-19-52/replaced
```

Jeśli serwer zapisał chunk już po ostatniej partii danych, przywraca go do stanu z tej partii, żeby odpowiadał danym graczy. Gdy serwer uruchamia ponownie [proces nadzorujący](#starting-again-after-a-crash), ten sam wiersz wskazuje również raport o awarii.

Jeśli wtyczka przechowuje chunki lub byty świata we własnym magazynie danych, serwer odtwarza tam dane z dziennika etapami. Dzięki temu przy kolejnym uruchomieniu może dokończyć operację. Przed pierwszą zmianą serwer zapisuje plik `rescue/<level-name>/recovering-<id>/attempt.bin`. Podaje w nim nazwę poziomu i świata, zaznacza dla każdego folderu regionów, czy obsługuje go magazyn wtyczki, i wymienia wszystkie odtwarzane dzienniki wraz z ich rozmiarami i sumami SHA-256. Przed każdą zmianą kopiuje zastępowane dane do sąsiedniego folderu `replaced/`. Jeśli nie uda się otworzyć magazynu, zapisać danych, opróżnić buforów lub ponownie odczytać danych, serwer nie cofa zmian. Dziennik i kopie pozostają na miejscu. W logu pojawia się informacja, że nie udało się odtworzyć całego dziennika, wraz z przyczyną. Serwer celowo nie rozpoczyna pracy, żeby gracze nie trafili do świata przywróconego tylko częściowo ze stanu ostatniego zapisu do stanu z dziennika. Sprawdź, czy wtyczka jest zainstalowana i poprawnie się ładuje oraz czy jej magazyn danych jest dostępny. Następnie uruchom serwer ponownie, aby jeszcze raz odtworzył dane z dziennika. Odzyskiwanie może być kontynuowane tylko z użyciem tego samego magazynu. Próba uruchomienia bez tej wtyczki niczego nie zmieni i serwer również się nie uruchomi. Jeśli magazyn nie potrafi odczytać rekordu chunka lub bytu, serwer tak jak w przypadku czytelnego rekordu nadpisze go danymi z dziennika, ale nie zachowa kopii. W logu wskaże ten rekord. Gdy uda się ponownie odczytać wszystkie dane, folder `recovering-<id>/` zmieni nazwę na `applied-<time>/`.

Nie edytuj rekordów w takim magazynie ani podczas pracy serwera, ani po jego zatrzymaniu, jeśli pozostał dziennik. Jeśli coś innego niż serwer zmieni rekord, np. ręcznie zmodyfikujesz go w bazie danych, serwer go nie nadpisze. Własne zmiany serwera dotyczące tego rekordu pozostaną w dzienniku. W logu znajdziesz nazwę świata i wskazanie rekordu. Dopóki te zmiany są w dzienniku, serwer nie może się ponownie uruchomić. Log z nieudanej próby uruchomienia również wskaże ten rekord. Masz dwa wyjścia. Jeśli chcesz zachować zmiany serwera, przywróć poprzedni stan rekordu wraz z jego numerem rewizji. Działający serwer ponowi próbę w ciągu około 30 sekund, a zatrzymany przy następnym uruchomieniu. Jeśli chcesz zachować zmianę z zewnątrz, zatrzymaj serwer i przenieś `rescue/<level-name>/` w inne miejsce. Po prawidłowym zatrzymaniu stracisz tylko te dane, których magazyn nie zdążył przyjąć. Po awarii stracisz wszystko od ostatniego zapisu.

Jeśli taki magazyn jest dostępny, ale przy każdym uruchomieniu odrzuca zapis jakiegoś rekordu, serwer się nie uruchomi i nic nie przepadnie. W logu znajdziesz wskazanie rekordu, przyczynę odrzucenia i ścieżkę pliku. Jeśli to możliwe, spraw, aby wtyczka przyjęła rekord, i uruchom serwer ponownie. Jeśli nie, utwórz pusty plik `leave-out-refused` w `rescue/<level-name>/` i uruchom serwer. Będzie wtedy działać bez rekordów, które wtyczka odrzuca, odtworzy wszystko inne i wskaże w logu każdy pominięty rekord. To, co dziennik o nich zawiera, pozostanie w `rescue/<level-name>/left-out-<time>/`, ale nic nie przywróci tego później. Chunk, byty lub punkty zainteresowania z takiego rekordu pozostaną w świecie w stanie, w jakim magazyn miał je ostatnio, więc zabraknie ich nowszych zmian. Jeśli magazyn nigdy ich nie miał, zaczną od nowa: chunk zostanie wygenerowany ponownie, bez niczego, co w nim zbudowano. Chunk może być wtedy starszy niż gracze i byty wokół niego, a przedmioty mogą się powielić lub zniknąć. Plik działa przy jednym uruchomieniu: serwer usuwa go po zakończeniu odzyskiwania, nawet jeśli niczego nie pominął. Serwer nadal się nie uruchomi, niczego nie pominie i zachowa plik, jeśli wtyczka odrzuci więcej niż 64 rekordy, ulegnie awarii lub nie odpowie, jeśli coś innego zmieniło odrzucony rekord albo jeśli nie da się zapisać folderu `left-out-<time>/`.

Jeśli przy wcześniejszym uruchomieniu serwer zaczął już odtwarzać dane z dziennika, mógł częściowo zmienić świat. Dalsze odzyskiwanie może być niemożliwe, jeśli któryś z dzienników zniknął lub się zmienił, plik `level.dat` świata nie jest znany dziennikowi albo zmieniła się wersja danych serwera. Również wtedy serwer niczego nie przenosi ani nie odkłada na bok, a w logu podaje przyczynę problemu. Aby uruchomić serwer, przywróć w niezmienionej postaci dzienniki używane przy tamtym uruchomieniu albo odtwórz z jednej kopii zapasowej folder świata, magazyn wtyczki i `rescue/<level-name>/`. Pozostaw `recovering-<id>/` na miejscu. To dzięki niemu przy następnym uruchomieniu serwer rozpozna, że świat może być częściowo odtworzony z dziennika. Folder ratunkowy przenieś w inne miejsce tylko wtedy, gdy kopia zapasowa nie zawiera `rescue/<level-name>/` i przywracasz z niej cały świat oraz magazyn wtyczki. Wtedy w świecie nie ma już częściowo odtworzonych danych.

Najnowszy wpis dotyczący danego chunka może się znajdować w dowolnym dzienniku z zestawu, dlatego serwer kończy korzystanie ze wszystkich dzienników jednocześnie. Przed przeniesieniem pierwszego zapisuje plik `rescue/<level-name>/retiring.bin` z listą dzienników, ich rozmiarami, sumami SHA-256 i miejscem docelowym. Usuwa ten plik po przeniesieniu ostatniego dziennika. Jeśli przy uruchamianiu znajdzie ten plik, w pierwszej kolejności dokończy przenoszenie dzienników i odnotuje to w logu. Dziennik, który w międzyczasie się zmienił, zachowa i odtworzy z niego dane tak jak z każdego innego. Jeśli dziennika nie da się przenieść, serwer go usunie i odnotuje to w logu. Jeśli nie uda się odczytać `retiring.bin` lub plik należy do innego świata, serwer się nie uruchomi i niczego nie przeniesie. Serwer nie uruchomi się też, jeśli któregoś z wymienionych dzienników nie da się odczytać albo nie da się go ani przenieść, ani usunąć. Przeniesione już dzienniki pozostaną w nowym miejscu, plik `retiring.bin` zostanie zachowany, a przy następnym uruchomieniu serwer dokończy operację. W obu przypadkach w logu znajdziesz wskazówki, co zrobić.

Niezależnie od tego, czy świat korzysta z takiej wtyczki, jeśli `rescue/<level-name>/` istnieje, ale nie da się go odczytać, serwer nie uruchomi się i niczego nie zmieni. Dzięki temu nigdy nie uzna, że brakuje dziennika, który znajduje się w tym folderze. Upewnij się, że pod tą ścieżką jest folder, który serwer może odczytać, i uruchom serwer ponownie. Serwer nie uruchomi się też, jeśli w tym folderze znajduje się katalog `recovering-<id>/` utworzony podczas odzyskiwania innego świata, np. po skopiowaniu folderu z innego serwera. Uruchom najpierw tamten świat, aby dokończyć jego odzyskiwanie, albo przywróć z jednej kopii zapasowej folder bieżącego świata wraz z jego magazynem danych i `rescue/<level-name>/`.

W logu z uruchamiania poszukaj komunikatu „The rescue journal in … couldn't be applied in full”. Przed kolejną próbą sprawdź, czy wartość `level-name` i wersja serwera są takie same jak podczas zapisywania dziennika. Jeśli zamiast tego log informuje, że wszystko, co dało się odzyskać, jest już w świecie, ale ostatni krok się nie powiódł, uruchom serwer jeszcze raz.

Jeśli pierwotny magazyn danych przepadł bezpowrotnie, przywróć zgodną kopię zapasową, o ile ją masz. W ostateczności, przy zatrzymanym serwerze, wykonaj kopię zapasową świata i pozostałych danych w magazynach wtyczek, a następnie przenieś w inne miejsce cały folder ratunkowy wskazany w logu (zwykle `rescue/<level-name>/`). W ten sposób pominiesz odzyskiwanie. Brakujący dostawca magazynu nadal się nie załaduje. Jeśli świat da się otworzyć bez dziennika, może się uruchomić w stanie pośrednim między ostatnim zapisem a stanem z dziennika. Gdy gracze zaczną grać w takim świecie, przeniesienie folderu z powrotem nie cofnie skutków tej decyzji.

| Ustawienie (calcite.properties) | Wartość domyślna | Działanie |
| --- | --- | --- |
| `rescue-journal` | `true` | Wartość `false` wyłącza dziennik. Awaria powoduje wtedy taką samą utratę postępu jak na serwerze vanilla |
| `rescue-interval-ticks` | 5 | Liczba ticków między zapisami do dziennika, od 1 do 1200. 5 ticków to ćwierć sekundy |
| `rescue-journal-max-mb` | 256 | Rozmiar w MiB, po którego przekroczeniu serwer zmniejsza dziennik, zachowując tylko ostatnią kopię każdego pliku i chunka. Zakres od 16 do 65536. Do zakończenia operacji dziennik może zajmować na dysku około dwa razy tyle miejsca, a w razie niepowodzenia jeszcze więcej |

Jeśli przez pewien czas nie da się zapisać dziennika na dysku, np. z braku miejsca, serwer działa dalej i podaje przyczynę w logu. Przechowuje niezapisane dane w pamięci i ponawia próby zapisu, początkowo po sekundzie, a docelowo co 30 sekund. Gdy zapis się powiedzie, informuje o tym w logu. Do tego czasu nie zapisuje też w świecie chunków ani plików graczy. W razie awarii przepadną więc zmiany od chwili wystąpienia problemu, a polecenie `save-all` zgłosi, że zapis się nie udał. Jeśli nie da się zapisać pliku konkretnego gracza, serwer ponawia próby w ten sam sposób, nie wstrzymując pozostałych zapisów.

Jeśli w tym czasie zatrzymasz serwer, zapisze on świat bez dziennika. Najpierw utworzy w folderze świata pusty plik `rescue-past-…`. Dzięki niemu przy następnym uruchomieniu rozpozna, że dziennik jest starszy od świata. Zostaw ten plik na miejscu. Serwer sam usunie go przy następnym uruchomieniu.

Jeśli przez 5 minut dziennik niczego nie przyjął, choć czekają na niego zmiany, albo czeka ich już 256 MiB, serwer przestaje na niego czekać i zapisuje świat bez niego, jak przy `rescue-journal=false`. W razie awarii przepada wtedy to, czego jeszcze nie zapisano. W folderze świata powstaje ten sam pusty plik, a stary dziennik pozostaje do czasu zapisania całego świata. Potem nowy dziennik rozpoczyna się sam. Każdy z tych kroków trafia do logu. Jeśli nie da się zapisać także świata, np. z powodu pełnego dysku, jego chunki i byty czekają w pamięci, a serwer ponawia próby. Po przekroczeniu łącznie 512 MiB najstarsze przepadają, a log wymienia każdy z nich, więc wcześniej zwolnij miejsce. Jeśli jakieś chunki przepadły i nigdy nie zapisano ich ponownie, nowy dziennik rozpocznie się dopiero po zatrzymaniu i uruchomieniu serwera. Dopóki się nie rozpocznie, restart [najpierw zatrzymuje serwer](#restarts-that-stop-first).

Koszt prowadzenia dziennika zmierzono przy 20 poruszających się botach i zmianach w kilku chunkach na sekundę. Przy domyślnym odstępie ćwierć sekundy serwer zapisywał około 110 KiB/s i wykonywał 3,5 synchronizacji z dyskiem na sekundę. Przy odstępie jednej sekundy (`rescue-interval-ticks=20`) zapisywał około 45 KiB/s i wykonywał 1 synchronizację na sekundę. Przy 20 graczach każdy zapis zajmował około milisekundy z czasu ticku przy ustawieniach domyślnych i około 5 milisekund przy odstępie sekundowym, gdy do zapisania było więcej danych. Przy 100 graczach w 8 miejscach i ustawieniach domyślnych serwer zapisywał około 2,8 MiB/s i wykonywał 4 synchronizacje na sekundę. Każdy zapis zajmował około 3 milisekund z czasu ticku. Serwer zapisuje chunki w świecie w tych samych momentach co serwer vanilla. Każdy chunk trafia na dysk wraz z następnym zapisem dziennika, zwykle w ciągu ćwierć sekundy, więc stan świata nigdy nie wyprzedza dziennika.

### Ile postępu można stracić w razie awarii {#what-a-crash-loses}

| Dane | Maksymalna utrata postępu przy awarii |
| --- | --- |
| Dane graczy, w tym pozycja, ekwipunek, skrzynia Endu, doświadczenie i efekty | około ćwierć sekundy |
| Postępy i statystyki | 30 sekund |
| `level.dat` i dane zapisu | około ćwierć sekundy |
| Bloki i byty blokowe zmienione w trakcie gry, w tym zawartość skrzyń | około ćwierć sekundy |
| Byty w pobliżu gracza lub takie, które przemieściły się między chunkami, np. zwierzaki, wyrzucone przedmioty, ramki na przedmioty i wagoniki | około ćwierć sekundy |
| Pozycja i stan pozostałych bytów, np. moba wędrującego w obrębie swojego chunka | 10 sekund |

Zapis się opóźnia, gdy zmieniło się więcej chunków, niż serwer zdąży skopiować w jednym ticku, albo gdy dwa poprzednie zapisy nie trafiły jeszcze na dysk. Przy 100 graczach 99 na 100 zapisów następowało w ciągu 6 ticków (0,3 sekundy) od poprzedniego, a gdy wszyscy dołączali do gry, w ciągu 8 ticków (0,4 sekundy). Najdłuższe przerwy wynikają z pracy dysku. Na maszynie obciążonej innymi zadaniami jeden zapis trwał 3 sekundy. Automatyczny zapis świata prawie nie wydłuża przerw, bo w trakcie zapisywania plików świata dziennik nadal działa. Po skróceniu czasu dostępnego na kopiowanie do jednej trzeciej, aby zasymulować wolniejszą maszynę, 99 na 100 zapisów następowało w ciągu 7 ticków, a podczas dołączania graczy w ciągu 10 ticków. Najdłuższa przerwa trwała 17 ticków.

Przy `rescue-journal=false` w razie awarii tracisz tyle samo postępu co na serwerze vanilla. W przypadku bloków to około 10 sekund, a w pozostałych przypadkach cały czas od ostatniego automatycznego zapisu (do 5 minut). Przedmioty przeniesione w ostatnich minutach do skrzyni pojawiają się w obu miejscach. Wyniki pomiarów z włączonym i wyłączonym dziennikiem znajdziesz w sekcji [Skutki awarii dla gracza](#what-a-crash-costs-a-player).

### Raport o awarii i kwarantanna {#the-crash-report-and-the-quarantine}

Jeśli na serwerze wystąpi błąd panic lub sygnał taki jak SIGSEGV czy SIGABRT spowoduje awarię, przed zakończeniem procesu osobny wątek serwera wykonuje następujące czynności.

1. Zapisuje raport w pliku `crash-reports/crash-<time>-server.txt` w formacie serwera vanilla i dodaje do logu wpis `This crash report has been saved to: <path>`. Z opisu i kategorii dowiesz się, co robił serwer w chwili awarii. Może to być „Ticking entity” z UUID i pozycją bytu, „Ticking block entity” z pozycją bytu blokowego, „Executing command block”, tick bloku lub płynu, losowy tick, funkcja albo polecenie z informacją, kto je wykonał i na jakim poziomie. W sekcji wyjątku znajdziesz komunikat błędu panic i stos wywołań Calx w postaci wierszy `at`, jak w Javie.
2. Daje wątkom zapisu do 7 sekund na dokończenie zadań, które serwer już im przekazał (gracze, `level.dat`, dane zapisu, chunki, byty i punkty zainteresowania). Nie zapisuje niczego ze świata, który modyfikował wątek dotknięty awarią, bo zmiany mogą być niekompletne. Serwer vanilla po awarii zapisuje cały świat. Calcite celowo pomija ten zapis.
3. Umieszcza w kwarantannie element wskazany w raporcie. Serwer kończy pracę z kodem 101.

Przy następnym uruchomieniu standardowy serwer Minecraft ponownie wczytuje element, który spowodował awarię, i znów ulega awarii. Calcite izoluje ten element.

| Przyczyna awarii | Przy następnym uruchomieniu |
| --- | --- |
| Byt | Serwer go nie wczytuje. Zapisuje jego dane w `debug/quarantine/entity-<uuid>.nbt` i odnotowuje usunięcie w logu |
| Byt blokowy | Serwer go wczytuje, ale nie wykonuje jego ticków |
| Tick bloku lub płynu albo losowy tick | Serwer pomija ten tick w danym miejscu |
| Blok poleceń | Serwer nie wykonuje jego polecenia |
| Funkcja | Serwer jej nie wykonuje |

Listę znajdziesz w pliku `calcite-quarantine.json` obok `server.properties`. Wpisy pozostają na liście po restartach i zmianach wersji, dopóki nie zwolnisz ich z kwarantanny.

- `quarantine list` wyświetla listę wpisów wraz z ich numerami.
- `quarantine release <id>` usuwa wpis z listy. Gdy serwer wczyta odpowiedni chunk (po użyciu `forceload add` lub gdy w pobliżu znajdzie się gracz), odtworzy zwolniony byt z zapisanych danych.

Oba polecenia wymagają uprawnień poziomu 4, tak jak `stop`. Polecenie wpisane przez gracza lub w konsoli nie trafia do kwarantanny. W raporcie znajdziesz informację, kto je wydał.

Jeśli proces zakończy się wskutek kill -9 lub działania mechanizmu OOM killer albo do awarii dojdzie przed rozpoczęciem wczytywania świata, ten wątek się nie uruchomi. Serwer uruchomiony z opcją `--after-crash <report>`, tak jak robi to proces nadzorujący, umieszcza w kwarantannie elementy wskazane w wierszach `while:` raportu.

### Sprawdzanie plików świata {#checking-the-worlds-files}

```
calcite --check-world <folder>
```

To polecenie odczytuje wszystkie pliki świata w folderze `<folder>`, czyli tym, który zawiera `level.dat`. Wyświetla po jednym wierszu dla każdego pliku, którego nie udało się odczytać, a na końcu podsumowanie. Zwraca kod 1, jeśli odczyt choć jednego pliku się nie powiódł, lub 0, jeśli udało się odczytać wszystkie. Kontrola obejmuje następujące dane.

- Pliki regionów, bytów i punktów zainteresowania (POI). Polecenie sprawdza nagłówek i położenie każdego chunka, upewnia się, że żadne dwa chunki nie zajmują tego samego miejsca i że każdy chunk daje się odczytać, a jego współrzędne zgadzają się z położeniem.
- Plik `level.dat`, dane graczy i dane zapisu, w tym kopie `.dat_old`.
- Pliki postępów i statystyk.

Polecenie niczego nie zmienia i nie blokuje świata. Uruchom je przy zatrzymanym serwerze, bo plik, do którego serwer właśnie zapisuje dane, może zostać uznany za brakujący. Polecenie zlicza pliki tymczasowe pozostałe po zapisie (`*.tmp`), ale nie traktuje ich jako błędów.

### Naprawianie plików regionów świata {#repairing-the-worlds-region-files}

```
calcite --repair-world <folder>
```

naprawia pliki regionów, bytów i punktów zainteresowania świata w folderze `<folder>`, zawierającym `level.dat` lub `level.dat_old`. Uruchom je przy zatrzymanym serwerze, jako użytkownik, który uruchamia serwer: zmienione pliki należą do tego, kto wykonuje polecenie.

**Co robi.** Przez cały czas działania blokuje `session.lock` świata i zatrzymuje się, jeśli trzyma go inny serwer. Odrzuca folder bez `level.dat` ani `level.dat_old` oraz świat utrzymywany przez wtyczkę magazynującą, podając jej nazwę. Pomija `datapacks/`, `storage/`, `dimensions/<namespace>/<name>/storage/anvil/` (gdzie konwersja magazynu zachowuje stare pliki), własny folder `repair-backups/`, który `--check-world` też pomija, oraz linki do plików i folderów, wypisując wiersz dla każdego pominiętego linku. Zachowane chunki zachowują czas zapisu i są zapisywane od nowa od pierwszego sektora po nagłówku, co zagęszcza wspólne sektory i nieużywaną przestrzeń. Chunk, którego bajty są w pliku `c.X.Z.mcc`, zachowuje ten plik, a jego stub jest zapisywany od nowa; plik `c.X.Z.mcc` regionu, którego nie używa żaden zachowany chunk, jest usuwany.

**Co usuwa.** Usuwa chunk, którego wpis nagłówka wskazuje do nagłówka, poza plik lub na żaden sektor, którego strumień jest ucięty lub się nie rozpakowuje, którego kompresja jest nieznana lub którego nie da się odczytać jako NBT jego rodzaju. Chunk twierdzący, że należy gdzie indziej, jest usuwany tylko wtedy, gdy chunk, którym twierdzi być, także jest w pliku i ma te same dane; jeśli dane się różnią, zostaje zachowany z ostrzeżeniem.

**Co zachowuje.** Czytelny chunk z błędną lub brakującą zapisaną pozycją zostaje zachowany z ostrzeżeniem. Chunk większy niż 128 MiB zostaje zachowany z ostrzeżeniem.

**Gdzie jest kopia zapasowa.** Przed zapisem, który usuwa chunk lub plik zewnętrzny, oryginalny plik regionu i każdy usuwany plik `.mcc` są kopiowane, synchronizowane i zapisywane w folderze z datą w `repair-backups/`, a polecenie wypisuje ścieżkę tego folderu. Zmienione pliki regionów są podmieniane w jednym kroku i zachowują tryb pliku.

**Jak przywrócić kopię zapasową.** Zatrzymaj serwer. Skopiuj plik regionu z `<folder>/repair-backups/<date>/` z powrotem na jego dawną ścieżkę w `<folder>` (na przykład `dimensions/minecraft/overworld/region/r.0.0.mca`) i skopiuj z powrotem pliki `.mcc` z tego samego folderu. Przywrócenie pliku regionu cofa też wszystko, co zbudowano w tym regionie od naprawy. Następnie uruchom serwer ponownie.

Polecenie wypisuje wiersz dla każdego usuniętego lub zachowanego z ostrzeżeniem chunka, usuniętego pliku, pominiętego linku, folderu kopii zapasowej, naprawionego lub zagęszczonego pliku i błędu, a potem podsumowanie liczące osobno pliki naprawione i zagęszczone. Kończy się kodem 1, jeśli pliku nie udało się odczytać, wylistować lub zapisać, nie nazywa się `r.X.Z.mca`, folder nie jest światem lub jest zablokowany albo wtyczka magazynująca utrzymuje świat, a w przeciwnym razie kodem 0.

## Ponowne uruchamianie po awarii {#starting-again-after-a-crash}

Po awarii serwer vanilla kończy pracę i wymaga ponownego uruchomienia z zewnątrz. Calcite wznawia pracę samodzielnie. Przy `crash-guard=true`, czyli domyślnie w Linuksie i macOS, uruchamiasz proces nadzorujący. Uruchamia on serwer w osobnym procesie i wznawia jego pracę po awarii. Przez cały czas zachowuje swój identyfikator procesu, więc PID 1 w kontenerze, usługa systemd lub terminal nadal czeka na jego zakończenie. Przy restartach na gorąco pełni on rolę [procesu podtrzymującego](#the-holder).

W systemie Windows nie ma procesu nadzorującego. Awaria kończy uruchomiony przez ciebie proces i trzeba go ponownie uruchomić z zewnątrz. Ustawienie `crash-guard=true` zapewnia tam jedynie ponowne uruchomienie serwera [po zatrzymaniu w ramach restartu](#restarts-that-stop-first).

- **Sygnały** przechodzą przez proces nadzorujący. SIGTERM, SIGINT i SIGHUP zatrzymują serwer, a SIGUSR2 go restartuje. Proces nadzorujący kończy pracę z tym samym kodem wyjścia co serwer.
- **Konsola** nadal należy do serwera. Proces nadzorujący przekazuje standardowy strumień błędów serwera do własnego strumienia błędów i zachowuje ostatnie 256 KB.
- **`--pidFile`** zapisuje identyfikator procesu nadzorującego, bo to on pozostaje bez zmian.
- **Pełne restarty** wywołane przez `upgrade`, `update --plugins` i `plugin rollback` również obsługuje proces nadzorujący. Zachowuje port, czeka na zakończenie pracy dotychczasowego serwera i uruchamia nowy, a gracze ponownie dołączają do gry.

### Gdy serwer ulegnie awarii {#when-the-server-crashes}

Za awarię uznaje się zakończenie pracy serwera bez polecenia `stop` lub sygnału zatrzymania. Przyczyną może być błąd panic, przerwanie procesu przez abort, polecenie kill -9, mechanizm OOM killer lub [ochrona przed zawieszeniem](#hangs). Proces nadzorujący wykonuje wtedy następujące czynności.

1. Zapisuje raport o awarii w pliku `crash-reports/crash-<time>-server.txt` w formacie serwera vanilla i dodaje do logu wpis `This crash report has been saved to: <path>`. W przypadku błędu panic raport zawiera komunikat błędu i stos wywołań Calx w postaci wierszy `at`, jak w Javie. Znajdziesz je zarówno w sekcji wyjątku, jak i w części `-- Head --`. Jeśli przyczyną był sygnał, raport podaje jego nazwę i ostatnich 20 wierszy ze standardowego strumienia błędów serwera. W obu przypadkach zawiera ostatnie informacje, które serwer przesyła co 5 sekund, czyli liczbę graczy, paczki danych, flagi funkcji i ziarno świata. Gdy serwer sam sporządził raport, proces nadzorujący korzysta z niego bez zmian. Wątek obsługi awarii serwera sporządza taki raport przy błędzie panic lub awarii wywołanej przechwyconym sygnałem (zobacz [Raport o awarii i kwarantanna](#the-crash-report-and-the-quarantine)), a mechanizm watchdog przy przekroczeniu `max-tick-time`.
2. Dodaje do logu wpis `**** The server crashed (<how>). The crash report is at <path>` wraz z dotychczasową liczbą awarii.
3. Ponownie uruchamia serwer. Nowy serwer odnotowuje w logu, że uruchomił się po awarii, i wskazuje lokalizację raportu.

Przez cały ten czas gracze pozostają połączeni (zobacz [Połączenia graczy podczas awarii](#players-through-a-crash)). Przy `crash-keep-players=false` tracą połączenie i mogą dołączyć ponownie, gdy tylko serwer wznowi pracę. Przy `crash-messages=true` każdy gracz, który dołączy w ciągu 2 minut po restarcie, otrzyma na czacie komunikat `crash-message-back`. Jeśli do awarii dojdzie podczas wyłączania serwera, serwer nie uruchomi się ponownie. Proces nadzorujący zapisze raport i zakończy pracę z kodem 1. To samo dotyczy awarii lub zawieszenia po wpisaniu w konsoli `stop` lub `/stop`, zanim serwer wykona polecenie. Może się tak zdarzyć, gdy panel hostingowy wyśle `stop` do zawieszonego serwera. Po wpisaniu `stop` ochrona przed zawieszeniem działa nawet wtedy, gdy w grze nie ma graczy. Jeśli serwer jeszcze się uruchamia, czas liczy się od wpisania `stop` lub od ostatniego postępu w uruchamianiu, zależnie od tego, co nastąpiło później. Dzięki temu nawet powolny rozruch, który nadal posuwa się naprzód, może się zakończyć, a serwer wykona wtedy polecenie zatrzymania. Przy następnym uruchomieniu odtworzy świat z dziennika ratunkowego, tak jak po każdej awarii.

Zanim nowy serwer wczyta świat, odtwarza dane z [dziennika ratunkowego](#the-rescue-journal), dzięki czemu gracze tracą tylko ułamek sekundy gry.

### Błędy panic, które nie powodują awarii serwera {#panics-that-dont-crash-it}

Niektóre błędy panic przerywają tylko operację, w której wystąpiły, a serwer działa dalej. Dzieje się tak, gdy kod, w którym wystąpił błąd, nie mógł zmienić niczego poza tą operacją.

| Gdzie wystąpił błąd | Co się dzieje |
| --- | --- |
| Odczyt chunka z pliku regionu | Serwer kopiuje bajty chunka do `debug/quarantine/<dimension>/<x>.<z>.chunk` i zachowuje je w pliku regionu. W jego miejscu generuje nowy chunk, ale do końca pracy serwera nie nadpisuje nim oryginału. Serwer vanilla nadpisuje nieczytelny chunk nowo wygenerowanym. |
| Kodowanie chunka do zapisu | Serwer pomija ten chunk przy bieżącym zapisie i zapisuje go przy następnym |
| Generowanie chunka | Serwer ponawia małe zadania jeden raz. W pozostałych przypadkach chunki objęte zadaniem zawierają tylko powietrze i nie są zapisywane, więc przy następnym uruchomieniu serwer wygeneruje je od nowa |
| Odczyt pakietu od gracza | Serwer rozłącza tego gracza z komunikatem `Internal Exception` |
| Kodowanie pakietów dla gracza | Serwer zamyka połączenie tego gracza |
| Analiza składni polecenia | Osoba, która wydała polecenie, widzi komunikat „An unexpected error occurred while trying to execute that command” |
| Obliczanie oświetlenia chunków | Serwer ponownie uruchamia mechanizm oświetlenia w danym wymiarze i od nowa oblicza oświetlenie wszystkich wczytanych chunków. Do tego czasu chunki zachowują dotychczasowe oświetlenie. Chunki zapisane w międzyczasie trafiają na dysk bez danych o oświetleniu. Serwer obliczy je ponownie przy następnym wczytaniu. |
| Konsultowanie trafienia lub leczenia z wtyczkami w trakcie [wywołania live](plugins/live-instance.md) | Serwer obsługuje trafienie lub leczenie tak, jakby nie pytał żadnej wtyczki |
| Sterowanie graczem agenta AI | Gracz opuszcza grę, a jego agent dostaje o tym informację. Po 20 takich przypadkach gracze agentów nie mogą dołączyć do ponownego uruchomienia serwera |

Dla każdego takiego błędu serwer zapisuje raport w `crash-reports/contained-<time>-<where>.txt`, a w przypadku chunka w `debug/`. Lokalizację raportu podaje w logu. Ponad 20 takich błędów w ciągu minuty w jednym miejscu lub ponad 3 w mechanizmie oświetlenia oznacza awarię serwera. Błąd panic w każdym innym miejscu również powoduje awarię.

### Proces nadzorujący utrzymuje połączenia {#the-supervisor-holds-the-connections}

Przy domyślnym ustawieniu `crash-keep-players=true` proces nadzorujący utrzymuje również port serwera i połączenia wszystkich graczy. Przyjmuje każde połączenie i przekazuje je serwerowi przez prywatne gniazdo lokalne, a dane z serwera przesyła z powrotem do klienta. Za szyfrowanie i kompresję nadal odpowiada serwer. Proces nadzorujący odczytuje kopię niewielkiej ilości danych wysyłanych przez każdego klienta. Dzięki temu zna granice pakietów i bieżący stan szyfrowania w obu kierunkach. Nigdy nie odszyfrowuje danych wysyłanych przez serwer. RCON, port zapytań Query i serwer zarządzania nadal obsługuje bezpośrednio serwer gry.

Koszt jest niewielki. Przy 8 graczach poruszających się z zasięgiem widzenia 10 proces nadzorujący zużywał około 0,12% mocy jednego rdzenia na gracza, a odpowiedź na zapytanie z listy serwerów trwała o 13–17 µs dłużej.

Restarty na gorąco również odbywają się za pośrednictwem procesu nadzorującego. Dotychczasowy serwer przekazuje nowemu połączenia lokalne tak samo, jak wcześniej przekazywał gniazda. Jeśli w trakcie restartu klient przestanie odczytywać dane, wysyłane do niego dane czekają w procesie nadzorującym zamiast na serwerze. Jeśli nowy proces odmówi przejęcia obsługi, gracze wracają przez transfer na port procesu nadzorującego lub dostają prośbę o ponowne dołączenie.

Przy `crash-keep-players=false` serwer sam nasłuchuje na porcie, a awaria rozłącza wszystkich graczy. Utrzymywanie połączeń jest też wyłączone podczas rejestrowania danych wejściowych serwera (`record-inputs`) oraz zawsze wtedy, gdy `crash-guard` jest wyłączone.

### Połączenia graczy podczas awarii {#players-through-a-crash}

Ponieważ to proces nadzorujący utrzymuje połączenia, awaria serwera nie zrywa żadnego z nich. Serwer vanilla nie ma takiej możliwości i przy awarii rozłącza wszystkich. Gdy serwer ulegnie awarii, proces nadzorujący wykonuje następujące czynności.

1. Prosi każdego gracza będącego w grze o powrót do etapu konfiguracji, tak jak robi to serwer, gdy chce wysłać nowe rejestry. Klient wyświetla ekran „Reconfiguring”, usuwa z pamięci wczytany świat i zachowuje historię czatu. Jeśli system zapisuje zrzut pamięci serwera, proces nadzorujący zaczyna podtrzymywać połączenia graczy już w chwili rozpoczęcia zapisu.
2. Wysyła klientom pakiety podtrzymujące połączenie tak długo, jak trwa sporządzanie raportu i ponowne uruchamianie serwera.
3. Gdy nowy serwer wykona pierwszy tick, przekazuje mu połączenie każdego gracza. Nowy serwer ponownie przeprowadza konfigurację i loguje graczy na podstawie zapisanych danych, bez komunikatów o dołączeniu do gry i wyjściu z niej.

Gracze widzą ekran wczytywania mniej więcej przez czas potrzebny na uruchomienie serwera, a potem wracają do świata w miejscu ostatniego zapisu ich pozycji. Przy `crash-messages=true` w trakcie oczekiwania widzą też nad paskiem szybkiego dostępu komunikat `crash-message-held`, a po powrocie na czacie pojawia się `crash-message-back`. W teście z dwoma graczami w płaskim świecie powrót do gry zajmował 0,8 sekundy po kill -9, 1,3 sekundy po błędzie panic i 2,2 sekundy po przerwaniu procesu przez abort. Po zawieszeniu trwa to dłużej, bo po sygnale SIGQUIT wysłanym przez mechanizm ochrony przed zawieszeniem system najpierw zapisuje zrzut pamięci. W tym teście na obciążonej maszynie zajęło to od 23 do 53 sekund. W tym czasie klienci co 10 sekund otrzymywali pakiet podtrzymujący połączenie.

Niektórych połączeń nie da się utrzymać, ponieważ klient jest w trakcie operacji, której nie można rozpocząć od nowa.

| Stan połączenia | Co się dzieje |
| --- | --- |
| Gracz jest w grze | Proces nadzorujący utrzymuje połączenie, a następnie serwer ponownie loguje gracza |
| Trwa logowanie lub konfiguracja, serwer jeszcze nie odpowiedział | Połączenie trafia do nowego serwera jako nowe |
| Trwa logowanie lub konfiguracja, serwer już odpowiedział | Gracz otrzymuje komunikat `crash-message-rejoin`, po czym połączenie się zamyka. Może od razu dołączyć ponownie |
| Połączenie przez wtyczkę tłumaczącą wersję protokołu klienta, serwer już odpowiedział | Połączenie zamyka się bez komunikatu, bo proces nadzorujący nie zna pakietów tej wersji. Gracz może od razu dołączyć ponownie |
| Zapytanie z listy serwerów | Dopóki serwer nie działa, proces nadzorujący odpowiada na podstawie ostatniego stanu przesłanego przez serwer |
| Próba połączenia, gdy serwer nie działa | Gracz czeka na ekranie logowania klienta, aż serwer się uruchomi |

Jeśli liczba awarii osiągnie limit `crash-loop-limit` i serwer pozostanie wyłączony, wszyscy gracze, których połączenia są podtrzymywane, otrzymają komunikat `crash-loop-message` i zostaną rozłączeni. Proces nadzorujący rozłącza też gracza, który przetrwał na tym samym połączeniu 3 awarie bez powrotu do gry.

Zawieszenie również liczy się jako awaria. Mechanizm ochrony przed zawieszeniem wymusza zakończenie pracy serwera po upływie liczby sekund określonej przez `crash-hang-seconds`, domyślnie 25. Przez cały ten czas klienci nie otrzymują od serwera żadnych danych, a po 30 sekundach zrywają połączenie. Ustaw więc wartość mniejszą niż 28. Tylko wolny komputer z ciężkimi wtyczkami przekonwertowanymi z Paper może wymagać wartości 60, aby ponowne uruchomienie nie przerwało długiego zapisu, choć gracze mogą w tym czasie stracić połączenie.

Jeśli podczas restartu na gorąco nowy proces przestanie działać po przejęciu obsługi graczy, proces nadzorujący w ten sam sposób podtrzyma ich połączenia. Dotychczasowy serwer odzyska kontrolę, ponownie przeprowadzi konfigurację i zaloguje graczy. Również w tym przypadku gracze, których wersję protokołu tłumaczy wtyczka, zostaną rozłączeni.

### Pętle awarii {#crash-loops}

Gdy liczba awarii osiągnie limit `crash-loop-limit` w przedziale czasu określonym w minutach przez `crash-loop-minutes`, proces nadzorujący przestaje uruchamiać serwer. Domyślnie wystarczą 3 awarie w ciągu 10 minut. Sam proces nadal działa, dzięki czemu ani kontener, ani menedżer usług nie uruchamia go w pętli. Co wtedy robi proces nadzorujący?

- Zapisuje plik `crash-reports/crash-loop-<time>.txt` z listą raportów.
- Nasłuchuje na porcie serwera. Na liście serwerów wyświetla się komunikat `crash-loop-message` i z tym samym komunikatem odrzucana jest każda próba logowania. Możesz zmienić domyślną treść „The server crashed 3 times in 10 minutes and has stopped. The crash reports are in crash-reports/.”, ale nie możesz wyłączyć komunikatu, bo w tym stanie nikt nie może dołączyć do gry.
- Po otrzymaniu SIGUSR2 (`kill -USR2 <pid>`, `docker kill --signal USR2 <container>`) zeruje licznik i ponownie uruchamia serwer.
- Po otrzymaniu SIGTERM, SIGINT lub SIGHUP kończy pracę z kodem 1.

### Zawieszenia serwera {#hangs}

Gdy na serwerze są aktywni gracze, ustawienie `crash-hang-seconds` określa, ile sekund serwer może nie wykonywać ticków (domyślnie 25). Po przekroczeniu tego czasu proces nadzorujący wymusza zakończenie pracy serwera. Najpierw wysyła SIGQUIT, aby system mógł zapisać zrzut pamięci, a po 2 sekundach SIGKILL. Jeśli system zapisuje zrzut, przed wysłaniem SIGKILL proces nadzorujący czeka do minuty. Raport nosi tytuł „Watching Server”, tak samo jak raport mechanizmu watchdog. Serwer uruchamia się ponownie jak po każdej awarii. Sekundę przed wysłaniem SIGQUIT proces nadzorujący pyta serwer, co aktualnie robi, aby umieścić tę informację w raporcie. Jeśli w chwili rozpoczęcia nadzoru upłynął już czas na wysłanie SIGQUIT, np. gdy wpiszesz `stop` na zawieszonym serwerze bez graczy w grze, proces zadaje pytanie od razu i wstrzymuje wysłanie SIGQUIT na maksymalnie sekundę, czekając na odpowiedź. Klienci zrywają połączenie po 30 sekundach ciszy ze strony serwera. Przy restarcie na gorąco serwer informuje proces nadzorujący, że operacja może potrwać do 150 sekund. Dzięki temu powolny zapis nie zostanie uznany za zawieszenie. Tak samo jest przy `save-all flush` i przy zapisywaniu świata wtyczki przed usunięciem go z pamięci lub utworzeniem jego migawki. Nadal jednak obowiązuje limit `max-tick-time` dla ticku, w którym odbywa się zapis, domyślnie 60 sekund. Gdy w grze nie ma graczy lub przy `crash-hang-seconds=0`, za wykrywanie zawieszeń odpowiada tylko `max-tick-time`, tak jak na serwerze vanilla. Po wpisaniu w konsoli `stop` lub `/stop` zawieszenie powoduje zakończenie pracy procesu nadzorującego, nawet gdy w grze nie ma graczy (zobacz [Gdy serwer ulegnie awarii](#when-the-server-crashes)).

Raport wskazuje, gdzie utknął serwer. Te same informacje zawiera raport powstający po przekroczeniu `max-tick-time`.

- Za opisem wyjątku znajdziesz wywołania aktywne w wątku serwera, począwszy od najbardziej zagnieżdżonego. Przy każdym podano plik i numer wiersza. Lista obejmuje też wywołania wtyczek.
- W sekcji „Server thread” sprawdzisz, czym zajmował się wątek (np. bytem, poleceniem lub wtyczką) i ile czasu procesora zużył podczas obserwacji. Zużycie bliskie zeru oznacza, że wątek czekał.
- Sekcje „Chunk generator” i „Light and entities” pokazują, jakie zadania pozostały wątkom poszczególnych wymiarów i na co czekały operacje odczytu i zapisu chunków.
- W sekcji „Calcite” znajdziesz wersję i oznaczenie kompilacji, informacje o pamięci, wątkach, ustawieniach wpływających na wydajność, zasięgach i zmienionych chunkach, a także listę graczy z ich pozycjami oraz listę wtyczek.
- Sekcja „Thread Dump” zawiera wywołania wszystkich wątków.

Raport możesz opublikować. Calcite nie umieszcza w nim adresów graczy ani ścieżek spoza folderu serwera, a z wpisanych poleceń podaje tylko ich nazwy. Tak jak raporty serwera vanilla zawiera on jednak nazwy graczy, ich pozycje i ziarno świata. Raport procesu nadzorującego zawiera też ostatnie wiersze, które serwer lub wtyczka wysłały do standardowego strumienia błędów. Jeśli w ciągu sekundy nie uda się uzyskać nazw wywołań, dla wątku serwera raport podaje w ich miejsce lokalizacje w plikach Calcite oraz identyfikator kompilacji potrzebny do ustalenia nazw.

### Ustawienia obsługi awarii {#crash-settings}

Serwer odczytuje te ustawienia z pliku calcite.properties przy uruchomieniu oraz przed każdym ponownym uruchomieniem po awarii.

| Ustawienie | Wartość domyślna | Działanie |
| --- | --- | --- |
| `crash-guard` | `true` | Przy `false` serwer działa bezpośrednio w uruchomionym przez ciebie procesie, tak jak serwer vanilla. Po awarii nie uruchamia się ponownie. W systemie Windows polecenie `restart` zatrzymuje wtedy serwer bez ponownego uruchamiania. Ustawienie odczytywane tylko przy starcie procesu |
| `crash-loop-limit` | 3 | Liczba awarii w okresie określonym przez `crash-loop-minutes`, po której serwer przestaje się ponownie uruchamiać. Zakres od 1 do 100 |
| `crash-loop-minutes` | 10 | Długość okresu zliczania awarii w minutach, od 1 do 1440 |
| `crash-hang-seconds` | 25 | Ile sekund bez wykonania ticku może upłynąć, gdy w grze są gracze, zanim proces nadzorujący wymusi zakończenie pracy serwera i uruchomi go ponownie. Zakres od 3 do 600. Wartość 0 wyłącza tę funkcję |
| `crash-messages` | `false` | Informuje o restarcie po awarii każdego gracza, który dołączy w ciągu 2 minut od ponownego uruchomienia serwera po awarii lub zawieszeniu |
| `crash-message-back` | `The server restarted after a crash.` | Treść komunikatu wyświetlanego po włączeniu `crash-messages` |
| `crash-loop-message` | `The server crashed {count} times in {minutes} minutes and has stopped. The crash reports are in crash-reports/.` | Komunikat na liście serwerów i przy próbie logowania, gdy serwer pozostaje wyłączony. Serwer wstawia liczbę awarii w miejsce `{count}` i liczbę minut w miejsce `{minutes}` |
| `crash-keep-players` | `true` | Proces nadzorujący utrzymuje port i połączenia graczy, dzięki czemu gracze pozostają połączeni podczas awarii (zobacz [opis powyżej](#players-through-a-crash)). Ustawienie odczytywane tylko przy starcie procesu |
| `crash-message-held` | `Back in a moment` | Przy włączonym `crash-messages` gracze widzą ten komunikat nad paskiem szybkiego dostępu, gdy proces nadzorujący podtrzymuje ich połączenia podczas awarii |
| `crash-message-rejoin` | `The server restarted. Join again.` | Komunikat dla gracza, który w chwili awarii dopiero dołączał do gry. Wyświetla się zawsze |

### Docker i systemd {#docker-and-systemd}

Zachowaj ustawienie `restart: unless-stopped` lub `Restart=on-failure`. Proces nadzorujący sam obsługuje awarie. Kończy pracę dopiero przy zatrzymaniu serwera i zwraca ten sam kod wyjścia co serwer. Jeśli po serii awarii pozostawił serwer wyłączony i sam otrzyma żądanie zatrzymania, zwróci kod 1. Tak jak dotychczas daj serwerowi czas na zapis przy `docker stop`, ustawiając `--stop-timeout 60`.

Podobnie jak Java, Calcite podnosi limit otwartych plików do najwyższej wartości dozwolonej przez system. Jeśli nadal wynosi ona mniej niż 4096, przy uruchamianiu serwera w logu pojawi się ostrzeżenie. Podnieś limit za pomocą `LimitNOFILE=` w pliku jednostki systemd lub poleceniem `docker run --ulimit nofile=`.

## Kilka serwerów za jednym portem {#several-servers-behind-one-port}

Jeśli obok leży plik `network.toml`, uruchomiony przez ciebie proces prowadzi kilka serwerów za jednym portem ([Jak działa sieć serwerów](../../../network-design.md), po angielsku). Utrzymuje port i uruchamia dla każdego serwera proces nadzorujący, więc to, co opisuje ta strona, dotyczy każdego z nich osobno. Różnice są takie:

- **SIGUSR2** wysłany do uruchomionego przez ciebie procesu robi to samo co `restart` w jego konsoli: wszystkie działające serwery uruchamiają się ponownie, po kolei. Uruchamia też te, które zakończyły się same, na przykład po zbyt wielu awariach. Serwer, który zatrzymasz, pozostaje zatrzymany, a uśpiony śpi dalej. SIGUSR1 nic nie robi.
- **SIGTERM, SIGINT i SIGHUP** zatrzymują wszystkie serwery. Proces kończy się, gdy wszystkie się zatrzymają.
- **Serwer, który ulega awarii zbyt często,** kończy się, a pozostałe działają dalej. `start SERVER`, `restart` lub SIGUSR2 uruchamia go ponownie. Jeśli to serwer wejściowy, dołączający do tego czasu dowiadują się, że serwer jest zamknięty.
- **Serwer, który musi [najpierw się zatrzymać](#restarts-that-stop-first),** aby się zrestartować, jest ponownie uruchamiany przez swój proces nadzorujący. Jego gracze trafiają na serwer wejściowy. Jeśli to sam serwer wejściowy, dostają prośbę o ponowne dołączenie, a kto dołącza w tym czasie, czeka, aż serwer zacznie działać.
- **`update`** instaluje nową kompilację dla wszystkich serwerów, bo mają wspólny program. Wpisane w konsoli sieci trafia do serwera wejściowego, a gdy on nie działa, do pierwszego działającego. Wpisane na serwerze lub w grze trafia do tego serwera. Ten serwer restartuje się pierwszy, a gdy działa już na nowej kompilacji, po kolei restartują się pozostałe. Jeśli nowa kompilacja się nie uruchomi, zostają przy tej, którą mają. Uruchomiony przez ciebie proces, który utrzymuje port, przechodzi na nową kompilację na końcu. Pozostaje tym samym procesem i nikt nie zostaje rozłączony. Jeśli nowa kompilacja nie może go przejąć, log o tym informuje, a proces pozostaje przy starej, dopóki nie zatrzymasz sieci i nie uruchomisz jej ponownie.
- **`upgrade`** także zmienia program dla wszystkich serwerów, ale sprawdza wtyczki i tworzy kopię zapasową świata tylko dla serwera, na którym wpiszesz to polecenie. Najpierw zrób kopię zapasową pozostałych. Potem zatrzymaj sieć i uruchom ją ponownie, aby wszystkie przeszły na nową wersję Minecrafta.
- **`auto-update=apply`** jest odrzucane w sieci, bo jeden serwer zmieniałby program pozostałym.
- **Log.** To, co zgłasza sama sieć, na przykład awaria lub restart, trafia do `logs/latest.log` obok `network.toml`. Każdy serwer ma własny log w swoim folderze.
- **Kod wyjścia** po zatrzymaniu wynosi 0. Jeśli serwery zakończyły się same, jest to kod ostatniego z nich, a jeśli żadnego nie udało się uruchomić, wynosi 1.

## Przechowywanie świata we wtyczce {#keeping-the-world-in-a-storage-plugin}

Chunki, byty i punkty zainteresowania znajdują się w plikach regionów znanych z vanilla, chyba że przechowuje je wtyczka. Umieść wtyczkę w `plugins/` i przyznaj jej uprawnienia `providers` i `dynamic_worlds` w pliku `plugins/capabilities.toml`. Następnie utwórz z nią nowy świat lub przenieś obecny.

| Ustawienie (calcite.properties) | Domyślnie | Działanie |
| --- | --- | --- |
| `world-storage` | `anvil` | Miejsce przechowywania świata tworzonego przy tym uruchomieniu: `anvil`, czyli pliki regionów vanilla, lub identyfikator wtyczki przechowującej dane. Istniejący świat pozostaje tam, gdzie jest. Jeśli to inne miejsce niż w ustawieniu, serwer wyświetla ostrzeżenie |

Aby przenieść świat, zatrzymaj serwer, zrób kopię zapasową i uruchom go raz z opcją `--convert-storage <plugin ID>`. Opcja `--convert-storage anvil` przenosi świat z powrotem. Serwer kopiuje każdy rekord, odczytuje wszystkie ponownie i je porównuje. Dopiero wtedy zaczyna korzystać z nowych. Jeśli przerwie pracę wcześniej, świat pozostaje bez zmian, a następne uruchomienie z tą opcją zaczyna od początku. Postęp i wynik znajdziesz w logu.

- Potrzebujesz miejsca na dwie kopie świata. Stare pliki pozostają w katalogu `storage/` każdego wymiaru, a pliki Anvil w `storage/anvil/`. Usuń je, gdy upewnisz się, że ze światem wszystko w porządku.
- Światy utworzone przez wtyczki pozostają na swoim miejscu.
- Ta wersja musiała już wcześniej otworzyć ten świat, a `rescue-journal` musi pozostać włączone.
- Uszkodzone rekordy serwer pomija, a log podaje, które to są i ile ich jest. Jeśli odczyt się nie powiedzie albo nie da się otworzyć pliku regionu, konwersja zostaje przerwana.
- Dopóki świat przechowuje wtyczka, każdy restart jest pełny: gracze zostają rozłączeni, a serwer uruchamia się tylko z tą wtyczką. Vanilla i narzędzia czytające pliki regionów nie widzą chunków, dopóki nie przeniesiesz ich z powrotem.
- Zanim wrócisz do starszego Calcite, zatrzymaj serwer w zwykły sposób i sprawdź, czy log nie informuje, że w dzienniku ratunkowym zostały jeszcze zapisy. Jeśli zostały, wersja sprzed 1.2 może zatrzymać się przy uruchamianiu i zgłosić `truncated section value`. Nic nie jest wtedy uszkodzone. Zachowaj folder `rescue/` i ponownie uruchom nowszą wersję.

## Głębokie uśpienie {#deep-sleep}

Jeśli ustawisz `deep-sleep=true` w pliku `calcite.properties`, serwer wyłączy się, gdy nikt nie będzie połączony, i uruchomi się ponownie, gdy ktoś dołączy. Domyślnie ta funkcja jest wyłączona. Przydaje się na maszynach obsługujących wiele serwerów. W teście z nowym światem serwer z samą pauzą (`pause-when-empty-seconds`) zajmował około 120 MB pamięci, a uśpiony serwer w Linuksie poniżej 0,1 MB. W Linuksie uśpiony serwer w ogóle nie zużywa czasu procesora, dopóki ktoś się nie połączy. Jeśli `execveat` jest niedostępne, Calcite próbuje uruchomić się ponownie przez `/proc/self/exe`. W macOS oraz na systemach, które blokują ponowne uruchomienie lub użycie `memfd_create`, cały proces nadzorujący pozostaje w pamięci. W Linuksie zajmuje wtedy około 11 MB.

Ustawienie `deep-sleep-after-seconds` określa, po ilu sekundach bez graczy serwer zapisze dane i się zatrzyma, tak jak po wydaniu polecenia `stop`. [Proces nadzorujący](#when-the-server-crashes) działa dalej z tym samym identyfikatorem procesu, więc z perspektywy panelu hostingowego lub kontenera serwer nadal działa. W czasie uśpienia serwera proces nadzorujący wykonuje następujące zadania.

- Na zapytania z listy serwerów odpowiada ostatnim stanem serwera. Dzięki temu serwer jest widoczny jako dostępny, z zerową liczbą graczy.
- Uruchamia serwer, gdy gracz dołącza do gry. Gracz czeka na ekranie logowania, aż serwer będzie gotowy. W małym płaskim świecie trwa to mniej niż sekundę, a w większym tyle, ile zwykle zajmuje uruchomienie serwera.
- Uruchamia serwer, gdy wpiszesz coś w konsoli, a następnie wykonuje wpisane polecenie. Uruchamia serwer również po otrzymaniu SIGUSR2.
- Po otrzymaniu SIGTERM, SIGINT lub SIGHUP kończy pracę z kodem 0.

Samo wyświetlenie serwera na liście nie wybudza go. Nie robi tego również test dostępności, który tylko nawiązuje połączenie. Serwer wybudza każda próba logowania, również przez bota lub gracza spoza białej listy.

Zanim włączysz głębokie uśpienie, pamiętaj o kilku rzeczach.

- **Świat się zatrzymuje.** Nic nie rośnie ani się nie porusza, tak jak podczas pauzy.
- **Wtyczki również przestają działać.** Przy przejściu w stan uśpienia serwer usuwa je z pamięci, a przy wybudzaniu ładuje ponownie. W międzyczasie wtyczki niczego nie wykonują, a serwer nie sprawdza dostępności aktualizacji. Jeśli wtyczka zmienia informacje na liście serwerów, gracze widzą jej ostatnią odpowiedź z chwili, gdy nikt nie był połączony.
- **Żadna wtyczka nie może udostępniać [stron internetowych](plugins/web-pages.md)**, bo podczas uśpienia nic by na nich nie odpowiadało. Dopóki któraś to robi, serwer nie zasypia i informuje o tym w logu. Ustawienie `plugin-web=false` je wyłącza.
- **RCON, usługa Query, serwer zarządzania i `agent-tools` muszą być wyłączone**, bo podczas uśpienia nic nie odpowiadałoby na ich żądania. Jeśli którakolwiek z tych usług jest włączona, serwer nie zasypia i informuje o tym w logu. Nie zasypia też, dopóki wtyczka ma otwarty port TCP, np. na potrzeby mapy internetowej lub głosowania.
- **Proces nadzorujący musi utrzymywać połączenia.** Wymaga to Linuksa lub macOS, włączonych ustawień `crash-guard` i `crash-keep-players` oraz wyłączonego `record-inputs`. Jeśli te warunki nie są spełnione, serwer nie zasypia i informuje o tym w logu.
- Polecenie wpisane w trakcie zapisu przed uśpieniem przepada. Wyjątkiem jest `stop`.
- Serwer nie zasypia w trakcie sprawdzania dostępności aktualizacji ani jej pobierania. Jeśli po 10 minutach od rozpoczęcia wyłączania nadal się nie zatrzymał, proces nadzorujący wymusza jego zakończenie i uruchamia go ponownie jak po [awarii](#when-the-server-crashes). Ustawienie `crash-hang-seconds=0` wyłącza ten limit.

Oba ustawienia znajdziesz w pliku calcite.properties. Serwer odczytuje je przy uruchomieniu.

| Ustawienie | Wartość domyślna | Działanie |
| --- | --- | --- |
| `deep-sleep` | `false` | Przy `true` serwer wyłącza się, gdy nikt nie jest połączony, i uruchamia się ponownie, gdy ktoś dołącza |
| `deep-sleep-after-seconds` | 60 | Liczba sekund bez połączonych graczy, po której serwer przechodzi w stan uśpienia. Wartość minimalna to 1 |
