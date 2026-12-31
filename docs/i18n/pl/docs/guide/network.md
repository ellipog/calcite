---
title: Kilka serwerów na jednym porcie
description: Uruchom lobby i inne serwery Minecraft w jednym Calcite za pomocą pliku network.toml. Profile, serwery zatrzymywane, gdy są puste, przechodzenie graczy między serwerami, konsola i co zrobić, gdy coś nie działa.
---

# Kilka serwerów na jednym porcie

Jeden Calcite może obsługiwać na jednym porcie kilka serwerów, np. lobby i świat przetrwania. Wymieniasz je w pliku `network.toml` i uruchamiasz wszystkie jednym poleceniem. Gracze przechodzą z jednego na drugi bez rozłączania i nie potrzebują do tego modów ani proxy.

Działa to w systemach Linux i macOS.

## Tworzenie sieci {#make-a-network}

1. Umieść program `calcite` w nowym, pustym folderze.
2. Obok niego utwórz plik o nazwie `network.toml`:

   ```toml
   entry = "lobby"

   [servers.lobby]
   [servers.survival]
   ```

3. Uruchom sieć poleceniem `./calcite nogui`. Za pierwszym razem zatrzyma się i poprosi o akceptację umowy licencyjnej Minecrafta (EULA). Przeczytaj ją, ustaw `eula=true` w pliku `eula.txt` i uruchom sieć ponownie.
4. Dołącz pod adresem komputera. Jesteś na serwerze `lobby`. Na `survival` przenosi graczy [wtyczka](#let-players-change-server).

Każdy serwer dostaje własny folder ze swoim światem, graczami i ustawieniami:

```text
calcite
eula.txt
network.toml
servers/
  lobby/
  survival/
```

Jeśli masz już serwer, przenieś jego pliki do `servers/survival/` albo do folderu o innej wybranej nazwie.

## Jak działa plik {#how-the-file-works}

| Część | Do czego służy |
| --- | --- |
| Początek pliku | Sama sieć: port, serwer dla nowych graczy i to, co widać na liście serwerów |
| `[defaults]` | Ustawienia wszystkich serwerów |
| `[profiles.NAME]` | Ustawienia serwerów, które wskażą ten profil. Nazwę wybierasz ty, a z jednego profilu może korzystać dowolna liczba serwerów |
| `[servers.ID]` | Jeden serwer. ID to nazwa jego folderu, której używają też polecenia i wtyczki |

Ustawienie serwera ma pierwszeństwo przed ustawieniem jego profilu, a ustawienie profilu przed `[defaults]`. Dotyczy to każdego ustawienia z osobna, więc serwer może zmienić jedno ustawienie z profilu i zachować resztę.

ID ma od 1 do 32 znaków spośród `a-z`, `0-9`, `_` i `-`. Nie może to być `network`.

## Przykład {#an-example}

```toml
entry = "lobby"
motd = "Nasza sieć"
icon = "icon.png"

[defaults]
view-distance = 10

[profiles.hub]
idle = true
tick-rate = 10
gamemode = "adventure"
difficulty = "peaceful"
rules = { pvp = false, fall_damage = false }

[servers.lobby]
name = "Lobby"
profile = "hub"

[servers.lobby2]
name = "Drugie lobby"
profile = "hub"
max-players = 50

[servers.survival]
name = "Przetrwanie"
difficulty = "hard"
rules = { keep_inventory = true }
deep-sleep = true
deep-sleep-after-seconds = 300
```

## Ustawienia sieci {#the-networks-settings}

Wpisz je na początku pliku, przed pierwszym wierszem w `[nawiasach kwadratowych]`.

| Ustawienie | Działanie |
| --- | --- |
| `entry` | Serwer wejściowy. Trafiają na niego nowi gracze oraz ci, których odesłał inny serwer. To ustawienie jest wymagane |
| `port` | Port, na którym dołączają gracze. Domyślnie 25565 |
| `ip` | Adres, na którym sieć nasłuchuje. Domyślnie wszystkie adresy |
| `online-mode` | Sprawdza konta graczy w usłudze Mojang, dla wszystkich serwerów. Domyślnie włączone |
| `motd` | Tekst na liście serwerów. Domyślnie `motd` serwera wejściowego |
| `icon` | Obraz na liście serwerów, czyli plik PNG o wymiarach 64 × 64 piksele. Podaj ścieżkę względem `network.toml`. Domyślnie `server-icon.png` serwera wejściowego |

## Ustawienia serwera {#a-servers-settings}

Tych ustawień możesz użyć w `[defaults]`, w profilu i w serwerze:

| Ustawienie | Działanie |
| --- | --- |
| Dowolne z `server.properties` | Np. `gamemode`, `difficulty`, `max-players` lub `level-seed`, pod tą samą nazwą. Zobacz [listę](configuration.md#serverproperties) |
| Dowolne z `calcite.properties` | Np. `heartbeat` lub `hide-ores`, pod tą samą nazwą. Zobacz [opis pliku](configuration.md#calciteproperties) |
| `rules` | Reguły gry, np. `rules = { keep_inventory = true, random_tick_speed = 3 }` |
| `idle` | `true` zatrzymuje świat, tak jak `/tick freeze`: moby, wzrost roślin, czas i pogodę. Gracze nadal mogą się poruszać, pisać na czacie i używać poleceń |
| `tick-rate` | Liczba ticków na sekundę, od 1 do 10000. Domyślnie 20 |

Te ustawienia dotyczą tylko jednego serwera:

| Ustawienie | Działanie |
| --- | --- |
| `name` | Nazwa, którą widzą gracze. Domyślnie ID |
| `profile` | Profil, z którego korzysta serwer |

`server-port`, `server-ip` i `online-mode` należą do sieci, więc serwer nie może mieć własnych. Nie może też mieć ustawień `velocity-forwarding`, `velocity-secret`, `crash-guard`, `crash-keep-players` ani `record-inputs`.

## Jak pozwolić graczom zmieniać serwer {#let-players-change-server}

Graczy przenosi z serwera na serwer wtyczka. [Przykład Servers](../../plugins/samples/README.md#servers) ma do tego listę i polecenie. Skompiluj go, umieść w folderze `plugins` obok `network.toml` i uruchom sieć ponownie:

```text
network.toml
plugins/
  servers.toml
  servers.so
  servers/
    config.toml
servers/
```

W systemie macOS plik programu nazywa się `servers.dylib`.

| Co robią gracze | Co się dzieje |
| --- | --- |
| Naciskają Esc i wybierają **Serwery** | Pojawiają się pozostałe serwery. Wybór przenosi na dany serwer |
| Wpisują `/server` | Pojawia się ta sama lista |
| Wpisują `/server survival` | Przechodzą na `survival` |

Ustawienia wpisz w pliku `plugins/servers/config.toml`:

```toml
button = "Zmień serwer"
title = "Dokąd?"
icon = "compass"
icons = ["lobby=nether_star", "survival=iron_sword"]
hidden = ["lobby2"]
```

`button` to tekst na ekranie Esc, `title` to tekst nad listą, a `icon` pojawia się przy obu. Ikoną może być przedmiot, ściana bloku, np. `block/grass_block_side`, albo głowa gracza, np. `player:Notch`. `hidden` pomija serwery na liście, ale `/server` nadal na nie przenosi.

Jeśli chcesz napisać do tego własną wtyczkę, zobacz `player_change_server` na stronie [Gracze](../plugins/players.md).

## Wtyczki dla wszystkich serwerów {#plugins-for-every-server}

Zawartość folderu `plugins` obok `network.toml` jest dla wszystkich serwerów. Przy starcie sieci Calcite kopiuje ją do folderu `plugins` każdego serwera.

- **Wtyczkę dla jednego serwera** umieść w `servers/ID/plugins/`. Serwer, który ma własną kopię wtyczki, zachowuje ją razem z jej ustawieniami.
- **Zmiana** wtyczki lub jej ustawień we wspólnym folderze trafia na wszystkie serwery przy następnym starcie. Jeśli kopia na serwerze też była zmieniona, zostaje obok nowej jako `config.toml.old`.
- **Usunięcie wtyczki** ze wspólnego folderu usuwa ją ze wszystkich serwerów przy następnym starcie. To, co zapisała, zostaje.
- **To, co zapisuje wtyczka**, na przykład domy graczy, każdy serwer ma osobno.
- **Plik `capabilities.toml`** we wspólnym folderze jest dla serwerów, które nie mają własnego. Te pliki nie są łączone, więc nowy wpis `deny` we wspólnym nie dociera do serwera z własnym plikiem. Dodaj go także tam.

## Typowe konfiguracje {#common-setups}

### Lobby, które mało obciąża komputer {#a-lobby-that-costs-little}

`idle` zatrzymuje świat, a przy niższych wartościach `tick-rate` i `simulation-distance` serwer ma mniej do zrobienia:

```toml
[profiles.hub]
idle = true
tick-rate = 10
view-distance = 6
simulation-distance = 3
gamemode = "adventure"
spawn-protection = 0

[servers.lobby]
profile = "hub"
```

### Serwery, które zatrzymują się, gdy są puste {#servers-that-stop-while-empty}

Z `deep-sleep` serwer, który od pewnego czasu jest pusty, zapisuje świat, zatrzymuje się i zwalnia pamięć:

```toml
[servers.survival]
deep-sleep = true
deep-sleep-after-seconds = 300
```

Uruchamia się znowu, gdy ktoś na niego przechodzi. Gracz dostaje wiadomość, że serwer się uruchamia, i gra dalej tam, gdzie jest, dopóki serwer nie będzie gotowy. Serwer wejściowy zawsze uruchamia się razem z siecią. RCON, usługa Query i serwer zarządzania nie pozwalają serwerowi zasnąć. Zobacz [Głębokie uśpienie](../hosting.md#deep-sleep).

### Własny świat {#your-own-world}

Zatrzymaj sieć i umieść świat w `servers/ID/world/`, tak aby plik `level.dat` był bezpośrednio w `world`. Jeśli go tam nie ma, Calcite tworzy nowy świat. Więcej o światach z innych serwerów przeczytasz w poradniku [Przejście z serwera vanilla lub Paper](vanilla.md).

### RCON na więcej niż jednym serwerze {#rcon-on-more-than-one-server}

Każdy serwer potrzebuje własnego portu:

```toml
[defaults]
enable-rcon = true
rcon.password = "wybierz jakieś długie"

[servers.lobby]
rcon.port = 25575

[servers.survival]
rcon.port = 25576
```

## Co widzą gracze {#what-players-see}

- **Zmiana serwera.** Gracze używają [wtyczki](#let-players-change-server) i przez chwilę widzą ekran wczytywania gry. Jeśli drugi serwer jest pełny albo ich nie wpuszcza, zostają tam, gdzie są, i dowiadują się dlaczego.
- **Odesłanie z serwera.** Gracz, który został wyrzucony lub zablokowany na serwerze albo którego serwer zatrzymał się lub uległ awarii, trafia na serwer wejściowy i dowiaduje się dlaczego. Wyrzucenie z serwera wejściowego oznacza rozłączenie.
- **Lista serwerów.** Pokazuje graczy ze wszystkich serwerów, a jako limit sumę ich `max-players`.
- **Jedno połączenie na konto.** Gdy gracz dołącza jeszcze raz z tego samego konta, jego pierwsze połączenie zostaje zamknięte bez względu na to, na którym jest serwerze.

Poza tym serwery niczego nie współdzielą. Każdy ma własne ekwipunki, operatorów, blokady i białą listę.

## Konsola {#the-console}

Każdy wiersz zaczyna się od serwera, z którego pochodzi, np. `[survival]`. To, co wpisujesz, trafia do sieci, dopóki nie wybierzesz serwera.

| Polecenie | Działanie |
| --- | --- |
| `servers` | Wyświetla listę serwerów i stan każdego z nich |
| `use survival` | Od tej chwili to, co wpisujesz, trafia do `survival` |
| `use network` | Wraca do sieci |
| `start survival`, `stop survival` | Uruchamia lub zatrzymuje jeden serwer. Zatrzymany nie działa, dopóki go znowu nie uruchomisz |
| `restart survival`, `restart` | Restartuje jeden serwer albo wszystkie po kolei. Gracze zostają na swoim serwerze |
| `update` | Instaluje najnowszą wersję Calcite. Najpierw działa na niej jeden serwer, a potem po kolei restartują się pozostałe. Gracze zostają na swoich serwerach |
| `stop` | Zatrzymuje wszystko |

Aby nadać sobie uprawnienia operatora na `survival`, wpisz `use survival`, a potem `op TwojaNazwa`.

`update` działa tak samo, gdy wpiszesz je na jednym serwerze albo jako `/update` w grze. Jeśli nowa kompilacja się nie uruchomi, pozostałe serwery zostają przy tej, którą mają. Sama sieć, która utrzymuje port, przechodzi na nową kompilację na końcu i nikt nie zostaje rozłączony. Resztę, na przykład `update check` i `update rollback`, opisują [aktualizacje](configuration.md#updates-and-upgrades).

`upgrade`, które przechodzi na nowszą wersję Minecrafta, i `update --plugins` dotyczą jednego serwera, więc najpierw wybierz go przez `use`. `upgrade` też podmienia program dla wszystkich: przedtem zrób kopię zapasową pozostałych serwerów, a potem zatrzymaj sieć poleceniem `stop` i uruchom ją ponownie.

## Zmiany w pliku {#changing-the-file}

Calcite odczytuje `network.toml` przy uruchamianiu sieci, więc wpisz `stop` i uruchom ją ponownie. `restart` nie odczytuje tego pliku.

- **Usunięcie ustawienia** z pliku go nie cofa. Serwer zachowuje ostatnią wartość. Zamiast tego wpisz wartość, której chcesz.
- **Usunięcie serwera** z pliku nigdy nie kasuje jego folderu.

## Gdy sieć się nie uruchamia {#when-it-doesnt-start}

Calcite najpierw sprawdza cały plik. Jeśli coś jest nie tak, niczego nie zmienia, niczego nie uruchamia i wypisuje wszystkie błędy razem z miejscem, w którym są:

```text
network.toml: servers.lobby.idel: there's no such setting here.
```

| Komunikat | Co zrobić |
| --- | --- |
| `there's no such setting here` | Sprawdź pisownię. Dalej w tym samym wierszu są ustawienia, które istnieją |
| `it's a game rule. Put it in rules` | Zapisz ją jako `rules = { pvp = false }` |
| `it's the network's` | Przenieś ustawienie na początek pliku, pod nazwą podaną w komunikacie |
| `there's no [servers.lobby]` | `entry` wskazuje serwer, którego nie ma w pliku |
| `port 25575 is lobby's rcon.port already` | Daj każdemu serwerowi własny port |
| `icon.png has to be a PNG of 64 by 64 pixels` | Zmień rozmiar obrazu albo zapisz go jako PNG |
