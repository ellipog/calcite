---
title: Przejście z serwera vanilla lub Paper
description: Przenieś świat Minecraft z serwera vanilla lub Paper i z powrotem, sprawdź, czym zastąpić wtyczki do Paper, i zobacz, jak sprawdzamy zgodność Calcite z wersją vanilla.
---

# Przejście z serwera vanilla lub Paper

Calcite odczytuje i zapisuje światy w formacie vanilla, w tym pliki regionów, plik `level.dat`, dane graczy i wszystkie pozostałe pliki. Możesz więc przenieść świat z serwera vanilla lub Paper do Calcite i z powrotem.

## Przenoszenie świata {#moving-a-world}

### Do Calcite {#to-calcite}

1. Zatrzymaj stary serwer i skopiuj cały jego folder w bezpieczne miejsce.
2. [Zainstaluj Calcite](start.md) w nowym folderze, uruchom go raz i zatrzymaj.
3. Usuń nowy świat, czyli folder `world` w folderze Calcite, i skopiuj w jego miejsce stary. Jeśli ma inną nazwę, wpisz ją w `level-name` w pliku `server.properties`.
4. Aby zachować ustawienia i listy graczy, skopiuj też `server.properties`, `ops.json`, `whitelist.json`, `banned-players.json` i `banned-ips.json`.
5. Uruchom Calcite.

Jeśli Calcite zainstalowano w Linuksie jako root lub używasz Dockera, skopiowane pliki muszą należeć do użytkownika, na którego koncie działa serwer. W przypadku instalatora jest to `calcite`, a w [obrazie Dockera](docker.md#data) użytkownik o UID 1000.

Przy przejściu z serwera Paper:

- Wtyczki do serwerów Bukkit, Spigot i Paper nie działają w Calcite. Calcite nie odczytuje też ich danych ani własnych ustawień Paper. Zobacz, [czego użyć zamiast nich](#plugins-to-use-instead-of-papers).
- Dane, które wtyczki zapisały przy graczach, mobach i innych bytach, chunkach oraz blokach takich jak skrzynie i tabliczki, nadal są zapisywane razem z nimi: `BukkitValues`, `ChunkBukkitValues` i `PublicBukkitValues` z Paper. Odczytują je wtyczki [przekonwertowane z Javy](configuration.md#plugins-converted-from-java). To, co zmienią, jest zapisywane w `plugins-data/bukkit/`, a w przypadku bloków w świecie. Jeśli świat wróci na Paper, tamtejsze wtyczki znajdą to, co Paper zapisał jako ostatnie.
- Świat z serwera Paper 26.4.1 możesz otworzyć bez żadnych zmian. Paper zapisuje ziarno świata, reguły gry, pogodę, czas, dane wędrownego handlarza i zaplanowane funkcje osobno w folderze każdego wymiaru. Calcite stosuje dane z wymiaru podstawowego do całego świata. Pliki specyficzne dla Paper pozostają bez zmian.
- Wtyczka [przekonwertowana z Javy](configuration.md#plugins-converted-from-java) odnajdzie dane, które zapisała dla każdego świata, na przykład domy graczy. UUID świata pochodzi z pliku Papera `data/paper/metadata.dat` w folderze wymiaru, więc skopiuj też ten plik.
- Paper w wersjach starszych niż 26.1 przechowuje Nether i End poza folderem świata. Zanim Calcite po raz pierwszy otworzy świat, skopiuj do jego folderu `world_nether/DIM-1` i `world_the_end/DIM1` jako `DIM-1` i `DIM1`. Bez nich Calcite utworzy nowy Nether i End.
- Jeśli Calcite otworzył już taki świat, a w nowym Netherze i Endzie nikogo jeszcze nie było, zatrzymaj serwer. Skopiuj istniejące foldery spośród `region`, `entities` i `poi` z `world_nether/DIM-1` do `world/dimensions/minecraft/the_nether` oraz z `world_the_end/DIM1` do `world/dimensions/minecraft/the_end`. W ten sposób nie przeniesiesz chunków wczytanych na stałe ani granic świata.

### Z powrotem na serwer vanilla lub Paper {#back-to-vanilla-or-paper}

1. Zatrzymaj Calcite poleceniem `stop`. Jeśli uległ awarii, uruchom go ponownie i dopiero wtedy zatrzymaj, bo przy uruchamianiu przywraca w świecie ostatnie chwile sprzed awarii.
2. Skopiuj cały jego folder w bezpieczne miejsce.
3. Skopiuj folder świata na drugi serwer w miejsce jego świata. Serwer ten musi używać tej samej wersji Minecrafta co Calcite lub nowszej.

Nie będzie tam bloków dodanych przez wtyczki Calcite.

Świat pochodzący z serwera Paper 26.4.1 zachowa tam reguły gry, czas, pogodę i zaplanowane funkcje, które Paper zapisał jako ostatnie. Zmiany wprowadzone w nich w Calcite nie zostaną przeniesione.

### Starsze światy {#older-worlds}

Calcite aktualizuje starsze światy tak samo jak serwer vanilla, stosując poprawki do danych wprowadzone w Minecrafcie od wersji 1.9. Podobnie jak serwer vanilla traktuje wcześniejsze dane tak, jakby pochodziły z wersji 1.9. Nie otwiera światów sprzed wersji 1.2, które nadal są zapisane w formacie McRegion. Zaktualizowanego świata nie otworzysz już w starszej wersji.

## Czym zastąpić wtyczki do Paper {#plugins-to-use-instead-of-papers}

Wtyczki do serwerów Bukkit, Spigot i Paper nie działają w Calcite. Wtyczki z tabeli robią to samo lub część tego. Zainstaluj wybraną poleceniem `/plugin install` z nazwą z tabeli, a potem użyj `/restart` ([Instalowanie wtyczek](installing-plugins.md)).

| Na serwerze Paper | W Calcite | Działanie |
| --- | --- | --- |
| Chunky | Wbudowane: [`/pregen`](../pregen.md) | Generuje chunki, zanim dotrą do nich gracze, z podpoleceniami moda Chunky |
| spark | Wbudowane: [`/profile`](profiling.md) | Pokazuje, co zajmuje czas, gdy serwer laguje |
| Ochrona przed X-ray w Paper, Orebfuscator | Wbudowane: [`hide-ores`](configuration.md#anti-xray) | Ukrywa rudy i skrzynie przed graczami, dopóki nie mogą ich zobaczyć |
| EssentialsX | [`calcentials`](https://calcitemc.com/pl/plugins/calcentials) | Domy, warpy, spawn, `/back`, prośby o teleportację, poczta, pieniądze, zestawy, więzienia, wyciszanie i AFK |
| LuckPerms | [`luxperms`](https://calcitemc.com/pl/plugins/luxperms) | Rangi, uprawnienia, prefiksy i sufiksy, w grze lub w edytorze w przeglądarce. Importuje dane wyeksportowane z LuckPerms. Wymaga Calcite 1.2 |
| WorldEdit | [`caledit`](https://calcitemc.com/pl/plugins/caledit) | Zaznacza, ustawia, zamienia, kopiuje, wkleja i cofa zmiany, ma pędzle i obsługuje pliki `.schem` z WorldEdit. Polecenia mają jeden ukośnik: `/set`, a nie `//set` |
| ViaVersion, ViaBackwards | [`refract`](https://calcitemc.com/pl/plugins/refract) | Pozwala dołączyć graczom z Java Edition 1.8 i nowszą |
| Geyser, Floodgate | [`bedrock`](https://calcitemc.com/pl/plugins/bedrock), [`bedrock_identity`](https://calcitemc.com/pl/plugins/bedrock_identity) | Pozwala dołączyć graczom Bedrock. Serwer wymaga do tego Javy 21 oraz systemu Windows lub Linux z procesorem x86-64. To wersja zapoznawcza, która wymaga `hot-restart=false` w `calcite.properties` |
| dynmap, BlueMap, squaremap | [`atlas`](https://calcitemc.com/pl/plugins/atlas) | Mapa świata z graczami w przeglądarce na komputerze, na którym działa serwer |
| dynmap, BlueMap, squaremap | [`sunstone`](https://calcitemc.com/pl/plugins/sunstone) | Mapa 3D w przeglądarce pod adresem, przez który dołączają gracze. Wymaga Calcite 1.2 |
| AuctionHouse, QuickShop | [`mercato`](https://calcitemc.com/pl/plugins/mercato) | Aukcje, sklepy w skrzyniach i wymiana między graczami |
| PlaceholderAPI | [`placeholderapi`](https://calcitemc.com/pl/plugins/placeholderapi) | Znaczniki takie jak `%player_name%` dla wtyczek Calcite. Rozszerzenia do Paper nie działają |
| SkinsRestorer | [`calskins`](https://calcitemc.com/pl/plugins/calskins) | Zmienia skiny graczy |
| Wtyczki, które chowają przedmioty zmarłego gracza w grobie | [`universal_graves`](https://calcitemc.com/pl/plugins/universal_graves) | Przechowuje przedmioty i XP w grobie w miejscu śmierci gracza |
| GriefPrevention | [`chunkclaim`](https://calcitemc.com/pl/plugins/chunkclaim) | Pozwala graczom zajmować chunki, żeby inni nie mogli tam budować. Tylko Windows |
| DecentHolograms, FancyHolograms | [`fancyholograms`](https://calcitemc.com/pl/plugins/fancyholograms) | Unoszące się napisy, przedmioty i bloki. Tylko Windows |
| Citizens, FancyNpcs | [`fancynpcs`](https://calcitemc.com/pl/plugins/fancynpcs) | Postacie, które stoją w świecie i po kliknięciu wykonują polecenia. Tylko Windows |
| InvSee++ | [`invseeplusplus`](https://calcitemc.com/pl/plugins/invseeplusplus) | Otwiera ekwipunek i skrzynię Endu innego gracza. Tylko Windows |
| TAB, MiniMOTD | [`tabmotd`](https://calcitemc.com/pl/plugins/tabmotd) | Tekst nad listą graczy i pod nią oraz opis serwera na liście serwerów. Tylko Windows |

W sklepie nie ma wtyczki do chronionych obszarów (jak WorldGuard), dziennika zmian bloków z możliwością ich cofnięcia (CoreProtect) ani dodatkowych światów (Multiverse).

[Silniki serwera Minecraft](https://calcitemc.com/pl/minecraft-server-software) to porównanie Calcite z Paper i innymi serwerami.

## Jak sprawdzamy zgodność {#how-its-checked}

Wszędzie tam, gdzie różnicę mógłby zauważyć gracz lub gdzie mogłaby ona wpłynąć na działanie farmy albo paczki danych, Calcite zapewnia pełną zgodność z wersją vanilla, co do bitu. Wyjątkiem są wymienione poniżej [celowe różnice](#deliberate-differences), takie jak błędy i luki w wersji vanilla, które Calcite naprawia i dokumentuje.

System testowy przekazuje te same dane wejściowe do kodu serwera vanilla i do kodu Calcite, a następnie porównuje wyniki bit po bicie. W przypadku liczb zmiennoprzecinkowych porównuje ich zapis binarny, więc nawet najmniejsza różnica oznacza błąd. Wyniki serwera vanilla rejestrujemy raz, a ich sumy kontrolne zapisujemy w repozytorium. Po każdej zmianie porównujemy z nimi wyniki Calcite. Testy obejmują między innymi następujące obszary.

- **Generowanie świata.** Dla wszystkich ziaren z zestawu testowego świat podstawowy, Nether i End są zgodne z wersją vanilla blok po bloku. W testach z paczkami Terralith i Terratonic sprawdziliśmy 264 chunki. W każdym z nich zgadzają się wszystkie bloki, których położenie wersja vanilla określa jednoznacznie. Różnice dotyczą tylko bloków, których rozmieszczenie zależy od kolejności dekorowania chunków. Również serwer vanilla nie ustala tej kolejności z góry.
- **Oświetlenie.** We wszystkich testach poziom światła (od 0 do 15) dla każdego bloku jest taki sam jak w wersji vanilla.
- **Symulacja i rozgrywka.** Ponad tysiąc sesji botów protokołowych uruchamia tryb przetrwania, redstone, płyny, moby i ich AI, walkę, wytwarzanie, handel, zaklinanie, najazdy, bossów, postępy, polecenia oraz paczki danych zarówno na serwerze vanilla, jak i na Calcite, porównując każdy pakiet, ślad bytów i każde losowanie.
- **Protokół.** Logowanie, konfiguracja i rozgrywka są identyczne z wersją vanilla pakiet po pakiecie, a w oficjalnym kliencie Mojang możesz dołączyć do serwera, chodzić po świecie, pisać na czacie i podróżować między wymiarami.
- **Zapis świata.** Świat utworzony w wersji vanilla, a następnie wczytany i zapisany przez Calcite, możesz ponownie otworzyć w wersji vanilla.
- **Zgodność niezależnie od liczby wątków.** Gdy odtworzysz na jednym wątku sesję nagraną na wielu wątkach, otrzymasz te same pakiety i wpisy w dzienniku.

W [pliku README systemu testowego](../../../../../rig/README.md) znajdziesz opis jego działania i instrukcję uruchamiania.

## Paczki danych {#data-packs}

Paczki danych znajdują się w folderze `datapacks` w katalogu świata. Calcite wczytuje je wraz z nakładkami i filtrami tak samo jak serwer vanilla. Paczki do generowania świata, takie jak Terralith i Terratonic, również generują taki sam teren jak w wersji vanilla. Dane z oryginalnej gry pochodzą z pliku JAR klienta Minecrafta. Calcite odczytuje je z zainstalowanej gry lub pobiera przy pierwszym uruchomieniu. Sam Calcite nie zawiera kodu ani zasobów firmy Mojang.

## Celowe różnice {#deliberate-differences}

Calcite zapewnia pełną zgodność z wersją vanilla. To, co celowo działa inaczej, jest na poniższej liście. Większość z niej dotyczy bezpieczeństwa, awarii, zapisu, logów i systemu, na którym działa serwer. Nic na niej nie zmienia redstone’u, walki ani AI mobów. Każda inna różnica to błąd, więc [zgłoś ją](https://github.com/ellipog/calcite/issues/new?template=parity.yml).

### Co zmienia się w grze {#what-changes-in-the-game}

Te różnice mogą zmienić coś w samej grze:

| Co | Domyślnie | Jak w vanilla |
| --- | --- | --- |
| Naturalne pojawianie się mobów, losowe ticki (np. wzrost upraw), deszcz i śnieg działają na kilku wątkach, gdy gracze są daleko od siebie. Zasady są takie jak w vanilla, ale losowanie daje inne wyniki, a każdy obszar w trakcie ticku sam liczy limit mobów, więc może ich być więcej, niż limit pozwala. Zobacz [pojawianie się mobów](../../../../../rig/differences/split-natural-spawning.md), [losowe ticki](../../../../../rig/differences/split-random-ticks.md) i [zatłoczone obszary](../../../../../rig/differences/split-hot-regions.md) | Włączone od 3 procesorów | `parallel-regions=false` |
| Chunki [wczytują się i są wysyłane szybciej](../../../../../rig/differences/chunk-sending.md), więc któryś może zacząć działać wcześniej lub później | Włączone | `player-chunk-loads=4`, `chunk-send-cap=64`, `chunk-send-boost=1` i `chunk-send-batches=1` |
| `/locate` znajduje najbliższą [strukturę](../../../../../rig/differences/locate-nearest.md), najbliższy [biom](../../../../../rig/differences/locate-biome-nearest.md) lub [punkt zainteresowania](../../../../../rig/differences/locate-poi-anywhere.md) w dowolnej odległości, także w innych wymiarach. Oczy Endera i delfiny szukają jak w vanilla | Włączone | Brak ustawienia |
| Pokrywa skrzyni [nie zostaje w złym położeniu](../../../../../rig/differences/container-viewers.md), gdy gracz, który ma ją otwartą, zostanie przeteleportowany | Włączone | Brak ustawienia |
| Szybki gracz, np. z zaklęciem Riptide, [nie jest cofany](../../../../../rig/differences/moves-after-hitch.md), gdy jego ruchy docierają razem po przycięciu, a w logu jest mniej wpisów o zbyt szybkich ruchach | Włączone | `late-move-ticks=0` sprawdza ruchy jak vanilla |
| Gracz z wersją 1.12.2 lub starszą, którego wpuszcza wtyczka, podczas wczytywania paczki zasobów [ma więcej czasu na odpowiedź](../../../../../rig/differences/resource-pack-load-seconds.md), zanim serwer go rozłączy | Włączone | `resource-pack-load-seconds=0` |
| Gdy naraz wybucha dużo TNT, [można to rozłożyć na kilka ticków](../../../../../rig/differences/tnt-max-tick-time.md) | Wyłączone | `tnt-max-tick-time=0`, wartość domyślna |
| W stosach wagoników i łodzi [każdy pojazd może popychać mniej innych](../../../../../rig/differences/vehicle-crowd-limit.md) | Wyłączone | `vehicle-crowd-limit=0`, wartość domyślna |
| Gdy naraz spada dużo bloków, [mogą na siebie czekać](../../../../../rig/differences/falling-block-limit.md) | Wyłączone | `falling-block-limit=0`, wartość domyślna |
| Gracze z wersją 1.19.2 i starszymi, których wpuszcza plugin, [mogą pisać na czacie bez podpisu](../../../../../rig/differences/unsigned-chat-for-older-versions.md), nawet gdy bezpieczny czat jest wymagany | Wyłączone | `unsigned-chat-for-older-versions=false`, wartość domyślna |

Ustawienia są w pliku `calcite.properties`. Po ich zmianie uruchom serwer ponownie. Tam, gdzie nakładają się drzewa, rudy lub struktury sąsiednich chunków, [bloki też mogą się różnić](../../../../../rig/differences/chunk-generation-pipeline.md), tak jak między dwoma serwerami vanilla z tym samym ziarnem.

### Cała lista {#the-whole-list}

Każdą celową różnicę względem wersji vanilla dokumentujemy wraz z przypadkami testowymi, których dotyczy. Dzięki temu poprawka nie ukryje błędu, a błędu nie uznamy za poprawkę. Każda różnica ma swoją kategorię. Calcite naprawia błąd wersji vanilla (`bug`), usuwa lukę, którą można wykorzystać w grze (`exploit`), oferuje dodatkową funkcję (`feature`), przedstawia się jako Calcite (`identity`) lub stosuje optymalizację zauważalną tylko dla systemu testowego (`performance`). Do kategorii `platform` należą przypadki, w których działanie serwera vanilla zależy od maszyny wirtualnej Javy lub systemu operacyjnego.

<!-- differences -->

Listę różnic wraz z przypadkami testowymi znajdziesz w katalogu [`rig/differences/`](../../../../../rig/differences/README.md).
