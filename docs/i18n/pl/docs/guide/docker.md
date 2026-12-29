---
title: Serwer Minecraft w Dockerze
description: Uruchom serwer Minecraft w Dockerze lub Docker Compose z obrazem Calcite. Ustawienia, dane, aktualizacje, konsola i limity CPU oraz zmienne szablonów dla paneli.
---

# Serwer Minecraft w Dockerze

Obraz Dockera dla Calcite uruchamia serwer Minecraft: Java Edition w jednym kontenerze. Jeśli używasz panelu Pterodactyl lub Pelican, zacznij od [poradnika o szablonie](pterodactyl.md).

## Docker {#docker}

Obraz `ghcr.io/ellipog/calcite` jest dostępny dla x86-64 i ARM64. Uruchom serwer poniższym poleceniem.

```sh
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

To polecenie uruchamia najnowsze nocne wydanie. Aby użyć najnowszego stabilnego, wpisz zamiast tego `ghcr.io/ellipog/calcite:latest`. Wybierz je, jeśli od najnowszych funkcji wolisz wersję, która od pewnego czasu dostaje tylko poprawki ([Nocne i stabilne wydania](start.md#nightlies-and-stable-releases)).

Ustawiając `EULA=true`, akceptujesz [umowę licencyjną Minecrafta](https://aka.ms/MinecraftEULA). Jeśli pominiesz `EULA=true`, serwer odczyta plik `eula.txt`. Gdy w tym pliku nie ma jeszcze zgody na warunki umowy, serwer poprosi o ich akceptację i zakończy działanie. Pierwsze uruchomienie trwa dłużej niż kolejne, ponieważ serwer pobiera dane wersji vanilla z serwerów Mojang.

Aby zatrzymać serwer, wykonaj poniższe polecenie.

```sh
docker stop -t 60 calcite
```

Polecenie `docker stop` wysyła sygnał SIGTERM. Serwer reaguje tak samo jak na polecenie `stop`. Zapisuje świat i dane graczy, a następnie kończy działanie. Domyślnie po 10 sekundach Docker wymusza zakończenie procesu. Zapis dużego świata może potrwać dłużej, dlatego daj serwerowi 60 sekund. Użyj opcji `-t 60` lub dodaj `--stop-timeout 60` do polecenia `docker run` jak w przykładzie powyżej.

### Tagi {#tags}

| Tag | Co oznacza |
| --- | --- |
| `nightly` | Zawsze wskazuje najnowsze opublikowane nocne wydanie z gałęzi `main` |
| `nightly-2026-12-13`, `nightly-2026-12-17` | Konkretne nocne wydanie |
| `latest` | Zawsze wskazuje najnowsze stabilne wydanie |
| `1.0` | Zawsze wskazuje najnowsze stabilne wydanie, którego numer zaczyna się od 1.0 |
| `1.0.0` | Konkretne stabilne wydanie |
| `sha-<commit>` | Wersja z konkretnego commitu Calcite. Podaj pierwsze 7 cyfr szesnastkowych identyfikatora commitu, np. `sha-fb7e603` |

Jeśli procesor hosta x86-64 nie obsługuje zestawu instrukcji x86-64-v3 (w tym AVX2), dodaj do tagu `-legacy`, np. `ghcr.io/ellipog/calcite:nightly-legacy`, `latest-legacy` lub `nightly-2026-12-16-legacy`. Warianty `-legacy` są dostępne wyłącznie dla AMD64 i tylko dla wydań, które mają archiwum Legacy (`x86-64-v2`).

Jeśli gracze już korzystają z serwera, użyj tagu, który zawsze wskazuje to samo wydanie, np. tagu z datą lub `1.0.0`. Dzięki temu sam decydujesz o zmianie. Jeśli zawsze potrzebujesz dokładnie tego samego obrazu, wskaż go za pomocą sumy kontrolnej, np. `ghcr.io/ellipog/calcite@sha256:<digest>`. Przed przejściem na nowe wydanie zrób kopię zapasową świata. Stabilne wydanie może być starsze od nocnego, z którego korzystasz, i może wtedy nie odczytać wszystkiego, co tamto zapisało. Serwer ostrzega, gdy świat był ostatnio otwarty w nowszej wersji.

Aby zaktualizować serwer, zatrzymaj i usuń kontener. Następnie uruchom kontener ponownie, podając nowy tag obrazu i ten sam wolumin.

```sh
docker pull ghcr.io/ellipog/calcite:nightly-2026-12-13
docker stop -t 60 calcite
docker rm calcite
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly-2026-12-13
```

### Ustawienia {#settings}

Przy każdym uruchomieniu serwera poniższe zmienne środowiskowe nadpisują odpowiednie ustawienia w pliku `server.properties`.

| Zmienna | Klucz w pliku `server.properties` |
| --- | --- |
| `MOTD` | `motd` |
| `MAX_PLAYERS` | `max-players` |
| `DIFFICULTY` | `difficulty` |
| `GAMEMODE` | `gamemode` |
| `ONLINE_MODE` | `online-mode` |
| `LEVEL_NAME` | `level-name` |
| `LEVEL_SEED` | `level-seed` |
| `VIEW_DISTANCE` | `view-distance` |
| `SIMULATION_DISTANCE` | `simulation-distance` |
| `SERVER_PORT` | `server-port` |

Ustawienie `EULA=true` zapisuje `eula=true` w pliku `eula.txt`. Jeśli pominiesz tę zmienną, plik `eula.txt` pozostanie bez zmian.

Pozostałe ustawienia podaj w zmiennych `SERVER_PROPERTY_<KEY>` dla pliku `server.properties` i `CALCITE_PROPERTY_<KEY>` dla pliku `calcite.properties`. W nazwie klucza wielkie litery zmienią się na małe, `__` na `.`, a `_` na `-`.

| Zmienna | Ustawienie |
| --- | --- |
| `SERVER_PROPERTY_ENABLE_QUERY=true` | `enable-query=true` w pliku `server.properties` |
| `SERVER_PROPERTY_QUERY__PORT=25565` | `query.port=25565` w pliku `server.properties` |
| `CALCITE_PROPERTY_CHUNK_WORKERS=4` | `chunk-workers=4` w pliku `calcite.properties` |
| `CALCITE_PROPERTY_HOT_RESTART=false` | `hot-restart=false` w pliku `calcite.properties` |

Jeśli nie ustawisz zmiennej dla danego klucza, serwer zachowa wartość z pliku. Możesz więc edytować pliki bezpośrednio na woluminie. Listę ustawień znajdziesz w poradniku [Konfiguracja](configuration.md).

Jeśli zmienisz `SERVER_PORT`, udostępnij nowy port, np. `-e SERVER_PORT=25570 -p 25570:25570`.

Zmienne `SERVER_PROPERTY_*` i `CALCITE_PROPERTY_*` są stosowane po zmiennych wymienionych na początku tej sekcji, więc `SERVER_PROPERTY_SERVER_PORT` ma pierwszeństwo przed `SERVER_PORT`.

### Dane {#data}

W folderze `/data` znajdują się świat, pliki `server.properties`, `calcite.properties` i `eula.txt`, listy graczy oraz folder `logs/`. Serwer działa na koncie `calcite` z identyfikatorami UID 1000 i GID 1000. Jeśli używasz nazwanego woluminu jak w przykładzie powyżej, nie musisz robić nic więcej. Jeśli montujesz w tym miejscu własny folder, nadaj użytkownikowi o UID 1000 prawo do zapisu w nim.

```sh
mkdir data
sudo chown 1000:1000 data
docker run -d -it --name calcite -p 25565:25565 -v "$PWD/data:/data" -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

Serwer zapisuje dane tylko w `/data`, więc kontener działa również z opcją `--read-only`.

### Sprawdzanie stanu serwera {#health}

Wbudowany w obraz test sprawdza stan serwera, łącząc się z jego portem pod adresem `127.0.0.1`. Polecenie `docker ps` wyświetla `health: starting` do chwili, gdy serwer zacznie przyjmować połączenia. Potem zobaczysz `healthy`. Jeśli po pięciu minutach od uruchomienia serwer nadal nie przyjmuje połączeń lub przestanie je przyjmować później, `docker ps` wyświetli `unhealthy`.

### Konsola {#the-console}

Polecenie `docker attach calcite` otwiera konsolę serwera, jeśli kontener działa z opcją `-it` jak w przykładach powyżej. Możesz w niej wpisywać polecenia, np. `op <player>` lub `stop`. Aby wyjść z konsoli i pozostawić serwer włączony, naciśnij Ctrl+P, a potem Ctrl+Q. Ctrl+C zatrzymuje serwer. Bez `-it` możesz śledzić komunikaty za pomocą `docker logs -f calcite`, ale nie możesz wpisywać poleceń. Polecenie `docker exec` uruchamia nowy proces w kontenerze i nie łączy cię z konsolą serwera.

Z opcją `-it` konsola i `docker logs` wyświetlają komunikaty w stylu Calcite. Bez terminala TTY Calcite używa formatu dziennika serwera vanilla. Dzięki ustawieniu `CALCITE_PROPERTY_CONSOLE_STYLE=vanilla` uzyskasz format vanilla także z opcją `-it`.

Możesz też użyć RCON. Obraz nie zawiera klienta RCON, więc uruchom go na hoście i udostępnij port wyłącznie pod adresem pętli zwrotnej hosta.

```sh
docker run -d -it --name calcite -p 25565:25565 -p 127.0.0.1:25575:25575 -v calcite-data:/data \
  -e EULA=true -e SERVER_PROPERTY_ENABLE_RCON=true -e SERVER_PROPERTY_RCON__PASSWORD=change-me \
  --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

## Docker Compose {#docker-compose}

Zapisz poniższą konfigurację w pliku `compose.yaml`. Znajdziesz ją też w repozytorium w pliku [`docker/compose.yaml`](https://github.com/ellipog/calcite/blob/main/docker/compose.yaml).

```yaml
services:
  calcite:
    image: ghcr.io/ellipog/calcite:nightly
    container_name: calcite
    restart: unless-stopped
    ports:
      - "25565:25565"
    volumes:
      - calcite-data:/data
    environment:
      EULA: "true"
    stop_grace_period: 60s
    stdin_open: true
    tty: true

volumes:
  calcite-data:
```

W folderze z plikiem `compose.yaml` wykonaj poniższe polecenia.

```sh
docker compose up -d
docker compose attach calcite
docker compose down
```

Aby zaktualizować serwer, zmień tag w polu `image:`, a następnie wykonaj `docker compose pull` i `docker compose up -d`. W sekcji `environment:` wpisz zmienne opisane w części [Ustawienia](#settings).

## Pterodactyl i Pelican {#pterodactyl-and-pelican}

Każdy panel ma własny szablon (egg).

- Pterodactyl: [`docker/eggs/pterodactyl/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json)
- Pelican: [`docker/eggs/pelican/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json)

Poradnik [Szablon (egg) dla paneli Pterodactyl i Pelican](pterodactyl.md) pokazuje krok po kroku, jak zaimportować szablon i utworzyć z niego serwer. Serwery działają w obrazie `ghcr.io/ellipog/calcite-runtime:bookworm`. Instalator pobiera Calcite z GitHub Releases.

Szablon zaimportowany przed wydaniem 1.0 nie zna stabilnych wydań, więc instalacja z `CALCITE_BUILD=release` się nie powiedzie. Najpierw zaimportuj w jego miejsce nowy szablon.

| Zmienna | Wartość domyślna | Działanie |
| --- | --- | --- |
| `MINECRAFT_VERSION` | `latest` | Wartość `latest` oznacza najnowsze nocne wydanie z gałęzi `main`. Jeśli podasz wersję Minecrafta, dla której są dostępne wydania Calcite, np. `26.3`, instalator wybierze najnowsze z nich. Jeśli nie ma takiego wydania, instalacja zakończy się błędem i zobaczysz listę dostępnych wersji. |
| `CALCITE_BUILD` | `latest` | Tag, np. `1.0.0`, `nightly-2026-12-13` lub `nightly-26.3`, wskazuje konkretne wydanie do zainstalowania niezależnie od wartości `MINECRAFT_VERSION`. Wartość `release` instaluje najnowsze stabilne wydanie. Przy ustawieniu `latest` o wyborze decyduje `MINECRAFT_VERSION`. |
| `CALCITE_CPU` | `auto` | Na x86-64 przy ustawieniu `auto` instalator sprawdza obsługę x86-64-v3 i wybiera wariant Legacy, jeśli host jej nie zapewnia. Ustawienie `standard` wymusza x86-64-v3, a `legacy` wymusza x86-64-v2. Na ARM64 ta zmienna nie ma wpływu na instalację. |

Po zmianie `CALCITE_CPU` zainstaluj serwer ponownie. Jeśli starsze wydanie, np. 26.3, nie ma archiwum Legacy, wybierz wydanie, które je udostępnia. Wariantu `standard` używaj tylko na hoście z obsługą x86-64-v3.

Przy każdym uruchomieniu szablon ustawia `server-ip` na `0.0.0.0`, a w polach `server-port` i `query.port` wpisuje numer portu przydzielonego serwerowi przez panel. Zmiany trafiają do pliku `server.properties`.

Aby zaktualizować serwer, w jego ustawieniach wybierz ponowną instalację. Instalator pobierze wydanie wskazane przez `CALCITE_BUILD` lub najnowsze wydanie dla wersji gry podanej w `MINECRAFT_VERSION`. Zastąpi program serwera, zachowując świat i pliki konfiguracyjne. Jeśli ponowna instalacja się nie powiedzie, na serwerze pozostanie dotychczasowa wersja Calcite. Przed zmianą `MINECRAFT_VERSION` zrób kopię zapasową świata. Minecraft nie obsługuje otwierania świata w wersji starszej od tej, w której ostatnio go zapisano. Wydania dla wersji 26.3 nie zawierają biblioteki `libwasmtime.so` potrzebnej do uruchamiania wtyczek WASM, więc przy przejściu na 26.3 instalator ją usunie.

Przy pierwszym uruchomieniu panel poprosi cię o zaakceptowanie umowy EULA. Jeśli plik `calcite.properties` jeszcze nie istnieje, podczas pierwszej instalacji powstanie plik z poniższymi ustawieniami.

```properties
console-style=vanilla
auto-update=off
```

Ustawienia możesz zmienić w menedżerze plików panelu. Ponowna instalacja je zachowa. [Restarty na gorąco](../hosting.md#hot-restarts), wysyłanie sygnału aktywności i przesyłanie profili pozostają domyślnie włączone, tak jak w Calcite.

Na serwerach zainstalowanych za pomocą starszego szablonu w pliku konfiguracyjnym znajdują się wpisy `heartbeat=false`, `profile-upload=false` i `hot-restart=false`. Ponowna instalacja zachowuje je w pliku `calcite.properties`. W dzienniku instalacji sprawdzisz, które z nich są obecne. Aby włączyć te funkcje, usuń odpowiednie wiersze i uruchom serwer ponownie.

### Restarty na gorąco w panelu {#hot-restarts-on-a-panel}

Polecenie `restart` w konsoli uruchamia serwer ponownie na gorąco. Kontener nadal działa, gracze pozostają połączeni, a konsola i przycisk zatrzymania w panelu sterują nowym procesem. Aby uruchomić nowe wydanie, prześlij plik pod inną nazwą, w menedżerze plików zmień jego nazwę na `calcite`, a następnie wykonaj `restart`. Próba nadpisania działającego programu `calcite` kończy się błędem „Text file busy”. Jeśli podczas przesyłania plik utracił uprawnienie do wykonywania, serwer przywróci je przy restarcie. W starszych wydaniach taki restart się nie powiedzie, a dotychczasowy proces będzie działać dalej.

### Automatyczne aktualizacje w panelu {#auto-update-on-a-panel}

Domyślnie automatyczne aktualizacje są w panelu wyłączone, ponieważ szablon aktualizuje serwer przy ponownej instalacji. Aby je włączyć, ustaw `auto-update=apply` w pliku `calcite.properties` i uruchom serwer ponownie. Calcite pobierze najnowsze nocne wydanie dla swojej wersji Minecrafta lub najnowsze stabilne, jeśli na takim działa, sprawdzi sumę kontrolną SHA-256, zachowa dotychczasowy program i bibliotekę `libwasmtime.so` jako `calcite.prev` i `libwasmtime.so.prev`, a następnie uruchomi nowe wydanie przez restart na gorąco. Przy ustawieniu `auto-update=check` w konsoli pojawi się tylko informacja o dostępności nowego wydania. Wydania dla wersji 26.3 nie obsługują automatycznych aktualizacji.

- Polecenie `update check` w konsoli pokazuje, które wydanie jest uruchomione. W pliku `.calcite-build` pozostaje tag zapisany przy instalacji, więc po aktualizacji wskazuje on starsze wydanie.
- Aktualizacja zastępuje pliki `calcite` i `libwasmtime.so`. Ponowna instalacja zastępuje też pliki z informacjami licencyjnymi.
- Przy ponownej instalacji o wyborze wydania decydują `MINECRAFT_VERSION` i `CALCITE_BUILD`. Pozostaw `CALCITE_BUILD` ustawione na `latest` lub `release`, inaczej ponowna instalacja przywróci wskazane tam wydanie.

## Ograniczenia {#limits}

### Restarty na gorąco i automatyczne aktualizacje {#hot-restart-and-auto-update}

[Restarty na gorąco](../hosting.md#hot-restarts) są włączone zarówno w obrazie, jak i w szablonach. W obrazie właścicielem programu Calcite w `/opt/calcite` jest root, więc serwer nie może zastąpić tego programu. Polecenie `restart` lub `docker kill --signal USR2 calcite` uruchamia ponownie ten sam program. Aby przejść na nowe wydanie bez tworzenia nowego kontenera, umieść je na woluminie i ustaw `CALCITE_PROPERTY_RESTART_BINARY=/data/calcite`. Starsze obrazy zapisywały `hot-restart=false` w pliku `calcite.properties`. Jeśli korzystasz z istniejącego woluminu, ten wpis pozostaje w pliku. Aby włączyć restarty na gorąco, usuń wpis lub uruchom kontener z opcją `-e CALCITE_PROPERTY_HOT_RESTART=true`.

W obrazie i szablonach automatyczne aktualizacje są wyłączone. O wersji decyduje tag obrazu lub zmienne szablonu. Obraz zapisuje `auto-update=off` tylko wtedy, gdy tego ustawienia brakuje w pliku `calcite.properties`, więc podana przez ciebie wartość pozostanie bez zmian. Wydania dla wersji 26.3 nie obsługują automatycznych aktualizacji. W obrazie samo ustawienie `auto-update=apply` powoduje błąd „binary folder /opt/calcite isn't writable”. Aby serwer mógł się sam aktualizować, skopiuj program na wolumin i skonfiguruj restarty tak, żeby korzystały z tej kopii. Wystarczy zrobić to raz.

```sh
docker exec calcite cp /opt/calcite/calcite /opt/calcite/libwasmtime.so /data/
```

Następnie uruchom kontener z opcjami `-e CALCITE_PROPERTY_RESTART_BINARY=/data/calcite -e CALCITE_PROPERTY_AUTO_UPDATE=apply`. Przy każdym uruchomieniu kontenera najpierw startuje program z obrazu. Gdy pojawi się nowsze wydanie, program pobierze z niego plik wykonywalny i bibliotekę `libwasmtime.so` do `/data`, po czym przejdzie na nowe wydanie przez restart na gorąco. Kolejne restarty uruchomią `/data/calcite`, więc zmiana tagu obrazu wpłynie tylko na program uruchamiany jako pierwszy. Jeśli korzystasz z panelu, zobacz [Automatyczne aktualizacje w panelu](#auto-update-on-a-panel).

### Limity CPU {#cpu-limits}

Calcite dobiera rozmiar pul wątków do liczby dostępnych procesorów. Domyślnie korzysta ze wszystkich procesorów hosta. Możesz ograniczyć ich liczbę, ustawiając limit CPU kontenera (`--cpus 4` lub 400% w panelu) albo przypisując mu konkretne procesory (`--cpuset-cpus 0-3`). Calcite zaokrągla ułamkowe limity w górę, więc `--cpus 2.5` liczy się jako 3 procesory. Przy ustalaniu rozmiaru pul Calcite sprawdza limit tylko raz, przy starcie. Jeśli zmienisz limit CPU działającego kontenera, uruchom serwer ponownie, żeby dostosować rozmiar pul. Przy limicie 4 procesorów na każdy wymiar przypadają 3 wątki generujące świat, maksymalnie 3 wątki odczytujące chunki i maksymalnie 3 wątki zapisujące je na dysku. Kodowaniem pakietów zajmują się łącznie najwyżej 3 wątki (1 dla małych partii i do 2 dla większych, a przy limicie 1 lub 2 procesorów tylko 1 wspólny wątek). Przy uruchomieniu serwer zapisuje w dzienniku, ile wątków przydzielił do poszczególnych zadań. Tak wygląda przykładowy wpis po angielsku.

```
Threads for 4 processors: per dimension 3 world generators and up to 3 chunk readers and 3 savers; up to 3 packet encoders; 4 for parallel work
```

Jeśli kontener zbliża się do limitu CPU, wątki generujące świat czekają. Dzięki temu więcej czasu procesora zostaje na ticki, gdy gracze docierają na nowe tereny. Dopóki serwer nadąża, nowy teren powstaje równie szybko jak wcześniej. Gdy serwer jest przeciążony, generowanie zwalnia. W teście z 20 graczami na 4 procesorach, w którym 12 graczy latało, powstało o około jedną czwartą mniej terenu, a serwer wykonywał około 17 ticków na sekundę zamiast 13. Bez limitu wątki nigdy nie czekają. Zmiana limitu w trakcie pracy serwera od razu wpływa na to, kiedy wątki czekają, nawet jeśli rozmiar pul pozostaje taki sam.

Aby nadać pierwszeństwo generowaniu nowego terenu, ustaw `leave-cpu-for-ticks=false` w pliku `calcite.properties` lub użyj zmiennej `CALCITE_PROPERTY_LEAVE_CPU_FOR_TICKS=false`.

Ustawienie `chunk-workers` nadal określa liczbę wątków do generowania świata. Od tej wartości zależy też liczba wątków do odczytu i zapisu chunków, maksymalnie po 10. Starsze wydania dobierają rozmiar pul do liczby procesorów hosta i nie zapisują w dzienniku powyższego komunikatu. W takich wydaniach ustaw `chunk-workers` na wartość o jeden mniejszą od limitu CPU. Przy 4 procesorach użyj `CALCITE_PROPERTY_CHUNK_WORKERS=3`, a w panelu wpisz `chunk-workers=3` w pliku `calcite.properties`.

Jeśli serwer ma do dyspozycji co najmniej 3 procesory, a gracze są daleko od siebie, na kilku wątkach obsługuje też pojawianie się mobów, losowe ticki, deszcz i śnieg. W dzienniku pojawia się wtedy wpis `Równoległe przetwarzanie regionów: włączone`. Aby samodzielnie o tym zdecydować, ustaw `parallel-regions` na `true` lub `false` albo użyj zmiennej `CALCITE_PROPERTY_PARALLEL_REGIONS`.

### Własny obraz {#your-own-image}

Obrazy bazują na Debianie 12 (glibc 2.36). Jeśli wybierzesz inny obraz bazowy, do uruchomienia Calcite z opublikowanych archiwów tar potrzebujesz glibc w wersji 2.34 lub nowszej, libcurl i certyfikatów CA. W poradniku [Pierwsze kroki](start.md#docker) znajdziesz plik `Dockerfile`, który instaluje te zależności.
