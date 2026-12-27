---
title: Pierwsze kroki
description: Zainstaluj nocne lub stabilne wydanie Calcite albo skompiluj program ze źródeł, uruchom serwer i dołącz do niego w Minecrafcie.
---

# Pierwsze kroki

Zainstaluj [nocne lub stabilne wydanie](#nightlies-and-stable-releases) albo samodzielnie skompiluj Calcite z kodu źródłowego. Po zainstalowaniu Calx wystarczy do tego jedno polecenie.

## Instalacja jednym poleceniem {#install-it-with-one-command}

W systemie Windows otwórz PowerShell z menu Start i wklej poniższe polecenie.

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

W Linuksie wykonaj w terminalu poniższe polecenie.

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

Tak zainstalujesz najnowsze nocne wydanie. Aby zainstalować najnowsze stabilne, dodaj `-Release` w systemie Windows lub `--release` w Linuksie.

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Release
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --release
```

Wybierz stabilne wydanie, jeśli od najnowszych funkcji wolisz wersję, która od pewnego czasu dostaje tylko poprawki. W sekcji [Nocne i stabilne wydania](#nightlies-and-stable-releases) przeczytasz, jak później zmienić ten wybór.

Instalator pobierze wydanie dla twojego procesora i sprawdzi jego sumę kontrolną SHA-256. Zapyta o folder instalacji, wybór między nocnymi a stabilnymi wydaniami, nazwę serwera i twoją nazwę gracza w Minecrafcie. Wskażesz też, kto może dołączyć do serwera i czy akceptujesz umowę licencyjną Minecrafta (EULA). Naciśnij Enter, żeby przyjąć proponowaną odpowiedź. Jeśli zdecydujesz się przejść do dodatkowych ustawień, możesz też wybrać tryb gry, poziom trudności, typ i ziarno świata, limit graczy, zasięg widzenia oraz port. Jeśli inny serwer zajmuje już port 25565, instalator zaproponuje kolejny wolny port. Na koniec wyświetli adres serwera albo wyjaśni, dlaczego nie udało się go uruchomić. Za pasek u dołu okna serwera odpowiada ustawienie [`console-dashboard`](console.md#the-dashboard). W poradniku [Serwer Minecraft dla znajomych](friends.md) znajdziesz instrukcje dla osób, które chcą dołączyć do serwera.

- W systemie Windows instalator umieszcza serwer w folderze `calcite` w twoim katalogu użytkownika. Tworzy też skróty na pulpicie i w menu Start. Nie potrzebujesz uprawnień administratora.
- W Linuksie serwer trafia do folderu `~/calcite`. Dzięki systemd może działać w tle i uruchamiać się razem z systemem. Za pomocą `~/calcite/manage` możesz uruchamiać i zatrzymywać serwer, śledzić dziennik i wykonywać polecenia konsoli. Jeśli uruchomisz instalator jako root, utworzy on dla serwera osobne konto `calcite` i usługę systemową, a pliki umieści w `/opt/calcite`. Do zarządzania serwerem służy wtedy polecenie `sudo /usr/local/bin/calcite`.

Aby zaktualizować Calcite, wykonaj ponownie to samo polecenie instalacyjne. W systemie Windows najpierw zatrzymaj serwer. Instalator zachowa świat, ustawienia, listy graczy i wtyczki. Możesz też wpisać `update` w konsoli serwera. Jeśli włączysz automatyczne aktualizacje, Calcite będzie instalować nowe wydania dla tej samej wersji Minecrafta, gdy na serwerze nikogo nie będzie. Calcite nigdy nie przechodzi automatycznie na nową wersję Minecrafta, bo wtyczki i paczki danych mogą z nią nie działać. Do zmiany wersji gry służy polecenie `upgrade` (zobacz [Aktualizacje Calcite i Minecrafta](configuration.md#updates-and-upgrades)).

Za pomocą opcji możesz przeprowadzić instalację bez pytań i podać dowolne ustawienia z pliku `server.properties`. Użycie `-AcceptEula` lub `--accept-eula` oznacza, że akceptujesz [umowę licencyjną Minecrafta](https://aka.ms/MinecraftEULA). W Linuksie listę opcji wyświetlisz za pomocą `--help`, a w systemie Windows znajdziesz ją na początku [skryptu instalacyjnego](https://calcitemc.com/install.ps1).

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Yes -AcceptEula -Dir D:\server -Set max-players=8,gamemode=creative
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --yes --accept-eula --dir ~/server --set max-players=8 --set gamemode=creative
```

Aby odinstalować serwer w Linuksie, wykonaj `~/calcite/manage uninstall` lub `sudo /usr/local/bin/calcite uninstall`, jeśli instalacja odbyła się z konta root. W systemie Windows zatrzymaj serwer i otwórz `uninstall.cmd` w jego folderze albo wykonaj poniższe polecenie. Jeśli serwer jest w innym folderze niż domyślny, dodaj opcję `-Dir` i ścieżkę do tego folderu.

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Uninstall
```

W obu systemach pojawi się pytanie, czy usunąć też świat, ustawienia i wtyczki. Zostaną zachowane, chyba że wpiszesz `delete`.

## Nocne i stabilne wydania {#nightlies-and-stable-releases}

- **Nocne wydanie** powstaje co noc z najnowszego commitu z gałęzi `main`, który przeszedł testy, więc zawiera najnowsze funkcje i poprawki. Ma w nazwie datę, np. `nightly-2026-12-24`, i jest dostępne przez 30 dni.
- **Stabilne wydanie** ma numer wersji, np. Calcite 1.0.0. Wersje, które zaczynają się od tych samych dwóch liczb, np. 1.0.1, dodają do niego tylko poprawki.

Nowe stabilne wydania ukazują się w soboty. Tydzień wcześniej powstaje dla nich osobna gałąź z `main`, która w tym tygodniu dostaje tylko poprawki. Wersja taka jak 1.0.1 ukazuje się w międzyczasie tylko z powodu awarii, utraty danych lub luki w zabezpieczeniach i tylko dla najnowszego stabilnego wydania.

Dla nowej wersji Minecrafta najpierw pojawia się nocne wydanie, zwykle w ciągu kilku godzin. Stabilne ukazuje się kilka dni później, w dowolny dzień tygodnia, gdy Calcite jest zgodny z nową wersją, stare światy aktualizują się bez problemów, a gracze przez dwa lub trzy dni używali nocnego wydania bez awarii i utraty świata. Ostatnie stabilne wydanie dla starej wersji Minecrafta można nadal pobrać, ale nie dostaje już aktualizacji.

Polecenie `update` i automatyczne aktualizacje instalują nowsze nocne wydania na serwerze z nocnym wydaniem, a nowsze stabilne na serwerze ze stabilnym. Aby przejść z nocnych wydań na stabilne, zrób kopię zapasową świata, a potem wpisz w konsoli lub w grze jako operator z poziomem 4:

```text
update channel release
update
```

Polecenie `update channel nightly` przywraca nocne wydania, a `update channel` pokazuje, z których korzysta serwer. Sama zmiana niczego nie instaluje. Robi to dopiero `update`. Ustawienie nazywa się `update-channel` i znajduje się w pliku `calcite.properties` ([Aktualizacje Calcite i Minecrafta](configuration.md#updates-and-upgrades)).

- Nocne wydanie sprzed 1.0 nie zna jeszcze stabilnych wydań. Najpierw wpisz `update`, aby zainstalować nowsze nocne.
- Nocne wydanie często zawiera zmiany, których nie ma jeszcze żadne stabilne. Polecenie `update` informuje wtedy o tym i niczego nie instaluje, a serwer dostanie pierwsze stabilne wydanie, które zawiera wszystkie te zmiany.
- Polecenie `update --force` mimo to instaluje najnowsze stabilne wydanie. Jest ono starsze od nocnego i może nie odczytać wszystkiego, co tamto zapisało. Serwer ostrzega, gdy świat był ostatnio otwarty w nowszej wersji.

Aby wybrać konkretne wydanie, użyj `update 1.0.0` lub `update nightly-2026-12-24`. Instalator ma do tego opcje `--build 1.0.0` i `-Build 1.0.0`. W Dockerze i panelach hostingowych służą do tego [tagi](docker.md#tags) i [zmienne](docker.md#pterodactyl-and-pelican).

## Pobieranie nocnego wydania {#download-a-nightly}

Co noc powstają wersje Calcite dla systemów Windows, Linux i macOS (x86-64 i ARM64). Podstawą jest najnowszy commit z gałęzi `main`, który przeszedł testy. Każde wydanie testowe ma w nazwie datę (`nightly-YYYY-MM-DD`), zawiera automatycznie wygenerowaną listę zmian i jest dostępne przez 30 dni. Na stronie [calcitemc.com/pl/download](https://calcitemc.com/pl/download) znajdziesz ostatnie nocne wydania i wydania stabilne. W serwisie [GitHub Releases](https://github.com/ellipog/calcite/releases) sprawdzisz commit, listę zmian i sumy kontrolne każdego wydania. Poniższe adresy są stałe i zawsze prowadzą do najnowszego nocnego wydania.

- [Windows (x86-64)](https://calcitemc.com/download/archive/calcite-windows-x64.zip)
- [Windows (ARM64)](https://calcitemc.com/download/archive/calcite-windows-arm64.zip)
- [Linux (x86-64)](https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz)
- [Linux (ARM64)](https://calcitemc.com/download/archive/calcite-linux-arm64.tar.gz)
- [macOS (Apple Silicon)](https://calcitemc.com/download/archive/calcite-macos-arm64.tar.gz)

Najnowsze stabilne wydanie znajduje się w `release/`, np. <https://calcitemc.com/download/archive/release/calcite-linux-x64.tar.gz>, a konkretne wydanie pod swoim tagiem, np. <https://calcitemc.com/download/archive/v1.0.0/calcite-linux-x64.tar.gz>. Pliki mają te same nazwy.

Powyższe wersje dla x86-64 wymagają procesora z obsługą AVX2 (x86-64-v3, czyli Intel Haswell z 2013 r., AMD Excavator z 2015 r. lub nowsze). Na starszym procesorze, np. w laptopie z układem Ivy Bridge, serwer od razu zakończy działanie z błędem niedozwolonej instrukcji. W takim przypadku wybierz wariant Legacy dla x86-64-v2.

- [Windows (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-windows-x64-v2.zip)
- [Linux (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-linux-x64-v2.tar.gz)

W Linuksie polecenie `grep -c avx2 /proc/cpuinfo` zwróci `0`, jeśli procesor nie obsługuje AVX2. Na serwerze w wariancie Legacy polecenia `update` i `upgrade` instalują wyłącznie wydania Legacy.

Zanim otworzysz świat w nowym wydaniu, zrób jego kopię zapasową. Po rozpakowaniu archiwum otrzymasz folder `calcite`. Znajdziesz w nim serwer, bibliotekę Wasmtime do uruchamiania wtyczek WASM (`libwasmtime.so`, `wasmtime.dll` lub `libwasmtime.dylib`), pliki `LICENSE`, `NOTICE` i `THIRD_PARTY.txt`, krótką instrukcję, a w systemie Windows także plik `start.cmd`. Pozostaw bibliotekę Wasmtime w tym samym folderze co program serwera. Wydania dla wersji 26.3 nie obsługują wtyczek WASM, więc nie zawierają tej biblioteki. Uruchom serwer w rozpakowanym folderze lub skopiuj go tam, gdzie chcesz przechowywać pliki serwera. Dalej postępuj zgodnie z instrukcją w sekcji [Uruchamianie serwera](#start-it).

Na stronie pobierania możesz też [wcześniej skonfigurować serwer](https://calcitemc.com/pl/download#setup). Wybierz gotowy zestaw ustawień, np. grę ze znajomymi w trybie przetrwania lub płaski świat w trybie kreatywnym. Dostosuj ustawienia i wskaż graczy, którzy mogą dołączyć. Przeglądarka przygotuje archiwum z plikami `server.properties`, `whitelist.json`, `ops.json`, `calcite.properties` i `server-icon.png`. Po rozpakowaniu otrzymasz folder o nazwie serwera.

Przed uruchomieniem serwera w Linuksie sprawdź, czy masz zainstalowane poniższe biblioteki i certyfikaty.

- Biblioteka glibc w wersji podanej w opisie wydania lub nowszej.
- Biblioteka libcurl (`libcurl.so.4`) i systemowe certyfikaty CA. Calcite używa libcurl do wysyłania żądań HTTPS. Przy pierwszym uruchomieniu pobiera w ten sposób dane wersji vanilla, a w trybie online łączy się z serwerami sesji Mojang. Bez tej biblioteki pierwsze uruchomienie kończy się komunikatem „there's no HTTP client on this system for the request; on Linux, install libcurl”.

| System | Polecenie instalacji |
| --- | --- |
| Ubuntu 24.04 i nowsze, Debian 13 | `apt install libcurl4t64 ca-certificates` |
| Ubuntu 22.04, Debian 12 | `apt install libcurl4 ca-certificates` |
| Fedora, RHEL, Rocky, Alma | `dnf install libcurl ca-certificates` |
| Arch | `pacman -S curl ca-certificates` |

W systemach ze środowiskiem graficznym i w większości obrazów serwerowych libcurl i certyfikaty są już dostępne. W minimalnych obrazach kontenerów, takich jak `ubuntu` i `debian`, trzeba je doinstalować. Zobacz sekcję [Docker](#docker).

Wersja dla macOS (Apple Silicon) ma podpis ad hoc. Jeśli archiwum zostało pobrane przez przeglądarkę, przed uruchomieniem serwera usuń atrybut kwarantanny.

```sh
xattr -dr com.apple.quarantine calcite
```

## Co jest potrzebne do kompilacji {#what-you-need-to-build-it}

- Windows lub Linux (x86-64 lub ARM64) albo macOS na komputerze z procesorem Apple Silicon.
- [Calx](https://calxlang.com) oraz clang i lld z pakietu LLVM w wersji 18 lub nowszej. Instalator Calx zawiera oba narzędzia. W macOS korzysta też z pakietu Command Line Tools firmy Apple. Szczegóły znajdziesz w [instrukcji instalacji Calx](https://calxlang.com/guide/install/).
- Git.
- Minecraft: Java Edition, żeby dołączyć do serwera.

## Instalacja Calx {#install-calx}

W systemie Windows wykonaj poniższe polecenie w PowerShell.

```powershell
irm https://calxlang.com/install.ps1 | iex
```

W Linuksie lub macOS użyj poniższego polecenia.

```sh
curl -fsSL https://calxlang.com/install.sh | sh
```

## Kompilacja Calcite {#build-calcite}

```sh
git clone https://github.com/ellipog/calcite
cd calcite
calx build --release src/calcite.calx -o server/calcite
```

W systemie Windows jako nazwę pliku podaj `server/calcite.exe`. Do gry używaj wersji skompilowanej w trybie release. Wersja debug działa wielokrotnie wolniej.

Jeśli chcesz śledzić przebieg kompilacji, dodaj opcję `--verbose`, żeby zobaczyć wywołania kompilatora clang i konsolidatora, lub `--timings`, żeby sprawdzić, ile czasu zajął każdy etap.

## Uruchamianie serwera {#start-it}

Podobnie jak serwer vanilla, Calcite odczytuje i zapisuje pliki w folderze, z którego go uruchomisz.

```sh
cd server
./calcite
```

W systemie Windows uruchom skrypt `.\start.cmd` z archiwum zamiast pliku `calcite.exe`. Trzymaj oba pliki w tym samym folderze, żeby skrypt mógł przywrócić plik wykonywalny po przerwanej aktualizacji. Jeśli usługa lub panel hostingowy wymaga pliku wykonywalnego, uruchom skrypt przez `cmd.exe /c`. Jeśli masz już zainstalowany serwer, skopiuj skrypt z nowszego archiwum dla systemu Windows. Wbudowany mechanizm aktualizacji serwera nie instaluje tego skryptu.

Na nowym serwerze skrypt `start.cmd` najpierw zadaje te same pytania co instalator, w tym pytanie o umowę EULA, a następnie uruchamia serwer. Jeśli podasz argumenty lub skrypt nie ma dostępu do klawiatury, np. gdy działa jako usługa lub w panelu hostingowym, pominie pytania. Gdy uruchomisz skrypt dwukrotnym kliknięciem, okno pozostanie otwarte jeszcze przez minutę po zatrzymaniu serwera, żeby dać ci czas na odczytanie przyczyny.

Jeśli uruchomisz serwer w inny sposób, przy pierwszym starcie Calcite utworzy plik `server.properties` ze wszystkimi ustawieniami serwera vanilla i ich wartościami domyślnymi. Wyjątkiem jest `white-list`, czyli biała lista, która w Calcite jest wyłączona. Serwer utworzy też plik `eula.txt` i zakończy działanie tak jak serwer vanilla. Jeśli akceptujesz [umowę licencyjną Minecrafta](https://aka.ms/MinecraftEULA), ustaw `eula=true` w pliku `eula.txt` i uruchom serwer ponownie. Tym razem Calcite wykona następujące czynności.

- Zapisze własne ustawienia w pliku `calcite.properties` (zobacz [Konfiguracja](configuration.md)).
- Odczyta dane wersji vanilla z pliku JAR klienta Minecrafta. Jeśli grę zainstalowano za pomocą programu uruchamiającego Mojang, Prism Launcher lub Modrinth App, Calcite skorzysta z lokalnego pliku. W przeciwnym razie pobierze z serwerów Mojang tylko część pliku JAR zawierającą te dane (5,6 MB), sprawdzi ją na podstawie zapisanej w programie sumy kontrolnej i umieści w `cache/`.
- Utworzy puste pliki `banned-players.json`, `banned-ips.json`, `ops.json` i `whitelist.json`.
- Utworzy świat w folderze `world/` lub w folderze wskazanym przez `level-name`, zgodnie z ustawieniami `level-seed` i `level-type`.

Gdy serwer będzie gotowy, w terminalu zobaczysz podsumowanie. Tak wygląda przykładowy komunikat w języku angielskim przy jednym z kolejnych uruchomień.

```text
   calcite   Minecraft 26.4.1 · ready in 4.8 ms

  ›  Address    localhost:25565
  ›  Accounts   checked with Mojang
  ›  World      Default, 10 chunks in view, 10 simulated
  ›  Players    up to 20
```

Jeśli wyjście serwera jest przekierowane do pliku lub potoku, tak jak w panelach hostingowych, Calcite wypisuje dokładnie te same wiersze co serwer vanilla (zobacz [Konsola](console.md)). Przy pierwszym uruchomieniu Calcite tworzy pamięć podręczną rozruchu w pliku `cache/boot.bin`. Zajmuje to dodatkowo około jednej dziesiątej sekundy, a wraz z pobieraniem danych około pół sekundy. Przy kolejnych uruchomieniach serwer odczytuje ten plik i w ciągu jednej dziesiątej sekundy zaczyna przyjmować połączenia.

## Kto może dołączyć {#let-players-in}

Domyślnie biała lista jest wyłączona (`white-list=false`), więc każdy może od razu dołączyć do serwera. Dostęp możesz ograniczyć do wybranych graczy na trzy sposoby.

- Wpisz w konsoli serwera `whitelist on` i `whitelist add <name>`. Poleceniem `op <name>` nadasz graczowi uprawnienia operatora.
- Wpisz nazwy graczy podczas [konfigurowania serwera na stronie pobierania](https://calcitemc.com/pl/download#setup). Strona sprawdzi każdą nazwę gracza w serwisie Mojang i utworzy plik `whitelist.json`. Graczy oznaczonych jako operatorzy zapisze w `ops.json`.
- Ustaw `white-list=true` w pliku `server.properties` i dodaj każdego gracza do `whitelist.json` w formacie używanym przez serwer vanilla.

  ```json
  [{ "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5", "name": "Notch" }]
  ```

Polecenia konsoli od razu zapisują zmiany na listach. Jeśli edytujesz `whitelist.json` ręcznie, wykonaj potem `whitelist reload` lub uruchom serwer ponownie. Operatorów wpisujesz tak samo do pliku `ops.json`, podając dodatkowo poziom uprawnień w polu `level`. Polecenie `pregen` wymaga uprawnień poziomu 4 lub dostępu do konsoli.

Z poradnika [Serwer Minecraft dla znajomych](friends.md) dowiesz się, jak połączyć się z serwerem z innego komputera w domu i jak udostępnić go znajomym przez internet.

## Dołączanie do serwera {#join}

W Minecrafcie wybierz „Tryb wieloosobowy”, a następnie „Dodaj serwer”. Jeśli grasz na komputerze, na którym działa serwer, wpisz `localhost`. Jeśli grasz na innym komputerze, podaj adres komputera z serwerem. Calcite nasłuchuje na porcie 25565, chyba że w ustawieniu `server-port` podasz inny port.

Aby zatrzymać serwer, wpisz `stop` w konsoli lub naciśnij Ctrl+C. Tak samo działają sygnały SIGTERM (wysyłany przez `docker stop`, `systemctl stop` i `kill`), SIGINT i SIGHUP. Serwer zapisuje świat i dane graczy, a następnie kończy działanie z kodem 0. Podczas zatrzymywania serwer ignoruje kolejne sygnały, żeby zawsze dokończyć zapis.

## Docker {#docker}

Calcite ma własny obraz `ghcr.io/ellipog/calcite` oraz szablony (eggs) dla paneli Pterodactyl i Pelican. Szczegóły znajdziesz w poradnikach [Serwer Minecraft w Dockerze](docker.md) i [Szablon (egg) dla paneli Pterodactyl i Pelican](pterodactyl.md). Możesz też samodzielnie przygotować obraz na innej bazie.

Do minimalnego obrazu musisz dodać libcurl i certyfikaty CA. Poniższy plik `Dockerfile` pozwala uruchomić najnowsze nocne wydanie z plikami serwera w `/data` lub najnowsze stabilne, jeśli przed nazwą pliku dodasz `release/`. Skrypt wybiera archiwum `calcite-linux-x64.tar.gz` lub `calcite-linux-arm64.tar.gz` na podstawie wartości `TARGETARCH` przekazanej przez Dockera. Dzięki temu ten sam plik działa na x86-64 i ARM64.

```dockerfile
FROM ubuntu:26.04
ARG TARGETARCH
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl libcurl4t64 \
 && rm -rf /var/lib/apt/lists/* \
 && arch=$([ "$TARGETARCH" = "arm64" ] && echo arm64 || echo x64) \
 && curl -fsSL "https://calcitemc.com/download/archive/calcite-linux-$arch.tar.gz" \
    | tar -xz -C /opt
WORKDIR /data
EXPOSE 25565
CMD ["/opt/calcite/calcite"]
```

```sh
docker build -t calcite .
docker run -d --name calcite -p 25565:25565 -v "$PWD/data:/data" --stop-timeout 60 calcite
```

Przy pierwszym uruchomieniu serwer zatrzyma się i poprosi o akceptację umowy EULA, tak jak w każdym innym systemie. Jeśli ją akceptujesz, ustaw `eula=true` w pliku `data/eula.txt` i ponownie uruchom kontener. Polecenie `docker stop` wysyła sygnał SIGTERM i domyślnie czeka 10 sekund, zanim wymusi zakończenie pracy serwera. Zapis dużego świata może potrwać dłużej, dlatego w tym przykładzie opcja `--stop-timeout` daje serwerowi minutę.

## Co dalej {#next}

- [Konfiguracja](configuration.md) wyjaśnia, co i jak możesz ustawić.
- [Jak wstępnie wygenerować chunki](../pregen.md) pokazuje, jak wygenerować chunki, zanim dotrą do nich gracze.
- [Serwer za proxy](proxies.md) opisuje, jak uruchomić Calcite za serwerem Velocity.
- [Przejście z serwera vanilla lub Paper](vanilla.md): jak przenieść świat, który już masz.
- [Serwer Minecraft w Dockerze](docker.md): obraz, Docker Compose i ustawienia.
- [Szablon (egg) dla paneli Pterodactyl i Pelican](pterodactyl.md): jak uruchomić serwer w panelu hostingowym.
