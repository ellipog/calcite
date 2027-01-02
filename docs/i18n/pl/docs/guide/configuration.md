---
title: Konfiguracja
description: Pliki server.properties i calcite.properties, ikona serwera i listy dostępu.
---

# Konfiguracja

Folder serwera Calcite ma taki sam układ jak folder serwera Vanilla. Calcite odczytuje też jego pliki w ten sam sposób, więc możesz przenieść cały folder bez zmian. Własne ustawienia Calcite znajdziesz w osobnym pliku `calcite.properties`.

## server.properties {#serverproperties}

Calcite odczytuje ten plik tak samo jak serwer Vanilla. Najpierw próbuje kodowania UTF-8, a jeśli plik jest zapisany w innym kodowaniu, przyjmuje ISO-8859-1. Stosuje reguły Javy dotyczące sekwencji specjalnych, kontynuacji wierszy i komentarzy. Jeśli brakuje ustawienia lub nie da się odczytać jego wartości, serwer używa wartości domyślnej.

Przy uruchomieniu serwer zapisuje plik na nowo, tak jak w wersji Vanilla. Nowy serwer otrzymuje więc plik ze wszystkimi ustawieniami serwera Vanilla i ich wartościami domyślnymi. Jedynym wyjątkiem jest `white-list`. Na serwerze Vanilla ma wartość `true`, a w Calcite `false` ([dlaczego](../../../../../rig/differences/properties-whitelist-default.md)). Klucze, których serwer Vanilla nie odczytuje, pozostają bez zmian.

[Generator server.properties](https://calcitemc.com/pl/server-properties-generator) tworzy plik dla nowego serwera, a [edytor MOTD](https://calcitemc.com/pl/minecraft-motd-editor) wiersz `motd` i ikonę.

Poniższa tabela opisuje poszczególne ustawienia.

| Ustawienie | Działanie |
| --- | --- |
| `server-ip`, `server-port` | Adres i port, na których nasłuchuje serwer. Pozostaw `server-ip` puste, aby używać wszystkich adresów IPv4 i IPv6. Domyślny port to 25565 |
| `online-mode` | Sprawdza konta graczy w usłudze Mojang. Domyślnie włączone |
| `motd`, `max-players`, `enable-status`, `hide-online-players` | Określają, co widać na liście serwerów |
| `enable-legacy-status`, `status-contact-details` | Określają, czy serwer odpowiada na zapytania z listy serwerów w klientach starszych niż 1.7 (domyślnie tak) i jakie dane kontaktowe wysyła wraz ze statusem |
| `white-list` | Wpuszcza tylko graczy z listy w pliku `whitelist.json` oraz operatorów. Domyślnie wyłączone |
| `enforce-whitelist` | Po włączeniu lub ponownym wczytaniu białej listy albo usunięciu kogoś z niej wyrzuca z serwera także tych graczy, którzy już grają, a nie ma ich na liście. Domyślnie wyłączone |
| `level-name`, `level-seed`, `level-type`, `generate-structures` | Określają folder świata i sposób generowania nowego świata |
| `generator-settings` | Warstwy i biom nowego płaskiego świata w formacie JSON przy ustawieniu `level-type=minecraft:flat` |
| `initial-enabled-packs`, `initial-disabled-packs` | Identyfikatory paczek danych włączonych i wyłączonych przy tworzeniu świata. Oddziel je przecinkami |
| `max-world-size` | Maksymalna odległość granicy świata od punktu 0, 0 w blokach. Domyślnie 29999984, czyli największa dozwolona wartość |
| `gamemode`, `difficulty`, `hardcore` | Podaj nazwę, np. `creative`, lub numer z wersji Vanilla |
| `force-gamemode` | Przy każdym dołączeniu gracza ustawia mu tryb gry określony przez `gamemode`. Domyślnie wyłączone |
| `spawn-protection` | Promień obszaru wokół punktu odrodzenia, w którym budować mogą tylko operatorzy, podany w blokach. Ochrona działa, gdy serwer ma co najmniej jednego operatora. Domyślnie 16, wartość 0 wyłącza ochronę |
| `allow-flight` | Gdy włączysz tę opcję, serwer nie wyrzuci gracza za latanie w trybie przetrwania. Domyślnie wyłączone |
| `player-idle-timeout` | Po tylu minutach bezczynności serwer wyrzuca gracza. Domyślna wartość 0 wyłącza limit |
| `op-permission-level`, `function-permission-level` | Poziom uprawnień nowych operatorów (domyślnie 4) oraz funkcji z paczek danych (domyślnie 2) |
| `broadcast-console-to-ops`, `broadcast-rcon-to-ops` | Informują operatorów o wynikach poleceń wydanych z konsoli i przez RCON. Domyślnie włączone |
| `pause-when-empty-seconds` | Wstrzymuje symulację świata po tylu sekundach od wyjścia ostatniego gracza. Domyślnie 60, wartość 0 lub mniejsza wyłącza tę funkcję. [Głębokie uśpienie](../hosting.md#deep-sleep) wyłącza cały serwer |
| `max-chained-neighbor-updates` | Liczba aktualizacji bloków, które może wywołać jedna zmiana. Domyślnie 1000000, wartość poniżej 0 znosi limit |
| `view-distance`, `simulation-distance` | Zasięg widzenia graczy i zasięg symulacji świata w chunkach |
| `network-compression-threshold`, `rate-limit` | Serwer kompresuje pakiety większe niż podany próg. Jeśli gracz wysyła w ciągu sekundy więcej pakietów, niż określa `rate-limit`, serwer go wyrzuca |
| `enforce-secure-profile`, `prevent-proxy-connections`, `accepts-transfers` | Podpisywanie wiadomości na czacie, wykrywanie połączeń przez proxy i transfery graczy, jak w wersji Vanilla |
| `chat-spam-threshold-seconds`, `command-spam-threshold-seconds` | Ograniczają liczbę wiadomości na czacie i poleceń, które gracz może wysłać w krótkim czasie |
| `log-ips` | Przy wartości `false` w dzienniku zamiast każdego adresu widnieje `IP hidden` |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `require-resource-pack`, `resource-pack-prompt` | Ustawienia paczki zasobów proponowanej graczom |
| `enable-code-of-conduct` | Wyświetla każdemu graczowi regulamin w jego języku z plików `.txt` w `codeofconduct/`. Gracz musi go zaakceptować przed dołączeniem |
| `bug-report-link` | Link do zgłaszania błędów w menu pauzy w grze |
| `region-file-compression`, `sync-chunk-writes` | Sposób zapisywania plików regionów |
| `entity-broadcast-range-percentage` | Odległość, z jakiej gracze widzą byty, wyrażona w procentach zasięgu właściwego dla danego typu bytu |
| `max-tick-time` | Jeśli pojedynczy tick przekroczy przewidziany czas o tyle milisekund, serwer zatrzyma się i zapisze raport o awarii w `crash-reports/`. Samo opóźnienie serwera nie powoduje zatrzymania. Domyślnie 60000, wartość `-1` wyłącza limit |
| `enable-rcon`, `rcon.port`, `rcon.password` | Zdalna konsola na porcie 25575. Domyślnie wyłączona. Pozostaje wyłączona, dopóki hasło jest puste |
| `enable-query`, `query.port` | Odpowiedzi na zapytania GameSpy 4 przez UDP na porcie 25565. Domyślnie wyłączone. Ustawienie `query-plugins` w `calcite.properties` określa, czy odpowiedzi zawierają listę wtyczek |
| `management-server-enabled`, `management-server-host`, `management-server-port`, `management-server-secret`, `management-server-allowed-origins`, `status-heartbeat-interval` | Serwer zarządzania jest domyślnie wyłączony. Ustawisz tu adres (domyślnie `localhost`), port (0 wybiera wolny port), klucz logowania klienta złożony z 40 liter i cyfr, dozwolone źródła żądań z przeglądarki oraz odstęp w sekundach między powiadomieniami o stanie serwera (0 wyłącza powiadomienia). Klucz powstaje przy pierwszym zapisie pliku |
| `management-server-tls-enabled`, `management-server-tls-keystore`, `management-server-tls-keystore-password` | Serwer zarządzania domyślnie używa TLS z magazynem kluczy PKCS #12. Hasło możesz też podać w zmiennej środowiskowej `MINECRAFT_MANAGEMENT_TLS_KEYSTORE_PASSWORD`. Obsługiwana jest tylko wersja TLS 1.3 ([dlaczego](../../../../../rig/differences/management-server-tls.md)) |
| `text-filtering-config`, `text-filtering-version` | Usługa filtrowania tekstu na czacie, tabliczkach i w książkach. Domyślna wersja 0 działa. W wersji 1 (Player Safety Service) logowanie jeszcze nie działa |
| `allowed-connection-ids` | Serwer przyjmuje połączenie tylko wtedy, gdy adres zawiera jedną z podanych wartości `_id`. Oddziel je przecinkami. Pusta lista zezwala na wszystkie połączenia |
| `key-rotation-period-seconds` | Określa, co ile sekund serwer zmienia klucz szyfrujący dane logowania. Domyślnie 60, przy wartości 0 zmienia go przy każdym logowaniu |
| `use-native-transport`, `enable-jmx-monitoring` | W Calcite nie mają żadnego efektu. Służą do konfiguracji maszyny JVM serwera Vanilla |

Aby chronić się przed zalewem połączeń, Calcite obsługuje jednocześnie najwyżej `max-players` + 256 połączeń z grą, 32 połączenia RCON i 32 klientów serwera zarządzania. Kolejne połączenia zamyka.

## calcite.properties {#calciteproperties}

Ten plik zawiera ustawienia Calcite. Ma taki sam format jak poprzedni plik i serwer odczytuje go w ten sam sposób. Jeśli pliku brakuje, serwer go tworzy. Przy każdym ustawieniu wpisuje wartość domyślną i dodaje komentarz z opisem działania.

<!-- calcite.properties -->

Jeśli ustawienie uniemożliwia uruchomienie serwera, np. gdy włączysz przekazywanie danych przez proxy bez podania klucza, w dzienniku pojawi się wpis `Failed to start the minecraft server: ...`.

## Ikona serwera {#the-server-icon}

Plik `server-icon.png` obok `server.properties` zawiera ikonę widoczną na liście serwerów. Tak jak w wersji Vanilla musi to być obraz PNG o wymiarach 64 × 64 piksele.

## Kto może dołączyć {#who-may-join}

Przy uruchomieniu Calcite odczytuje listy w formacie, w którym zapisuje je serwer Vanilla. Jeśli którejś listy brakuje, tworzy pustą.

| Plik | Zawartość |
| --- | --- |
| `whitelist.json` | Gracze, którzy mogą dołączyć przy ustawieniu `white-list=true`, wraz z ich identyfikatorami UUID i nazwami |
| `ops.json` | Operatorzy, ich poziom uprawnień (`level`) i informacja, czy mogą dołączyć do pełnego serwera (`bypassesPlayerLimit`) |
| `banned-players.json` | Zablokowani gracze, powody blokad i daty ich wygaśnięcia, jeśli blokady są tymczasowe |
| `banned-ips.json` | Zablokowane adresy IP |

Gracze otrzymują takie same komunikaty jak w wersji Vanilla. Dowiadują się o blokadzie, jej przyczynie i terminie wygaśnięcia, o braku wpisu na białej liście lub o tym, że serwer jest pełny. Polecenia `ban`, `pardon`, `whitelist`, `op` i `deop` zmieniają i zapisują listy tak jak na serwerze Vanilla. Po ręcznej edycji listy serwer wczyta ją ponownie przy następnym uruchomieniu. Białą listę możesz też wczytać poleceniem `whitelist reload`.

## Próby logowania {#tries-to-log-in}

Serwer Vanilla pozwala na dowolnie częste próby logowania z tego samego adresu. Na serwerze publicznym możesz ustawić `login-throttle=4000` w pliku `calcite.properties`. Jeśli od poprzedniej próby z danego adresu upłynęło mniej niż 4 sekundy, serwer odrzuci kolejną próbę i poprosi gracza, by chwilę zaczekał.

Z jednego adresu mogą być też otwarte najwyżej 32 połączenia, w ramach których gracze jeszcze nie dołączyli do gry. Wliczają się w to zapytania o stan serwera. Kolejne połączenia serwer zamyka od razu i odnotowuje to w dzienniku najwyżej raz na minutę dla każdego adresu. Adresy IPv6 z tym samym prefiksem /48 mają wspólny limit. Gracze, którzy już dołączyli, nie wliczają się do limitu, więc z jednego adresu może grać dowolna liczba osób. Limit ustawisz za pomocą `pending-connections-per-address`. Wartość `0` znosi ograniczenie, tak jak w wersji Vanilla.

Limit nie obejmuje adresu `127.0.0.1` ani adresów sieci prywatnych, w tym zakresu `100.64.0.0/10` używanego przez Tailscale. Twoje proxy lub tunel mogą bowiem przypisywać wszystkim graczom jeden z tych adresów. Po włączeniu `velocity-forwarding` limit nie obowiązuje dla żadnego adresu. Jeśli zewnętrzne proxy lub tunel przypisuje wszystkim graczom ten sam publiczny adres IP, zwiększ limit.

## Wolno wczytywane paczki zasobów {#slow-resource-packs}

Gra do wersji 1.12.2 włącznie, którą wpuszcza plugin taki jak [Refract](older-versions.md#calcite), zatrzymuje się na czas wczytywania paczki zasobów i nie odpowiada, dopóki nie skończy. Na wolnym komputerze może to potrwać dłużej niż 15 do 30 sekund, przez które vanilla czeka na odpowiedź. Dlatego Calcite dłużej czeka na gracza z jedną z tych wersji, któremu zaproponowano paczkę.

| Ustawienie | Domyślnie | Działanie |
| --- | --- | --- |
| `resource-pack-load-seconds` | `120` | Przez ile sekund Minecraft 1.12.2 i starsze, jeśli wpuszcza je wtyczka, mogą nie odpowiadać podczas wczytywania paczki zasobów, od 0 do 600. Pozostałych dotyczy czas z vanilli, a przy `0` także ich |

Jeśli w tym czasie zerwie się połączenie, gracz może przez tyle sekund nadal wyglądać na obecnego. Od 1.13 gry odpowiadają podczas wczytywania, więc nie dostają dodatkowego czasu.

## Spóźnione ruchy {#late-moves}

Gdy serwer lub połączenie gracza na chwilę się zatnie, kilka ruchów gracza dociera naraz. Vanilla cofa wtedy szybkich graczy, na przykład z trójzębem z torpedą lub z elytrą. Calcite przyjmuje te ruchy, jeśli nie ma ich więcej, niż gracz zdążyłby wykonać, a żaden nie jest dłuższy, niż może być pojedynczy ruch.

| Ustawienie | Domyślnie | Działanie |
| --- | --- | --- |
| `late-move-ticks` | `10` | Z ilu ticków spóźnione ruchy są przyjmowane naraz, od 0 do 20. Wyższa wartość ułatwia grę osobom ze słabym połączeniem, ale pozwala zmodyfikowanym klientom przemieścić się dalej za jednym razem. Wartość `0` sprawdza ruchy dokładnie tak jak Vanilla |

## Niepodpisany czat {#unsigned-chat}

Przy `enforce-secure-profile=true` każda wiadomość na czacie musi być podpisana przez grę gracza. Gracze z wersją 1.19.2 i starszymi, których wpuszcza plugin taki jak [Refract](older-versions.md#calcite), nie umieją podpisywać tak, by dało się to sprawdzić, więc ich wiadomości są odrzucane.

| Ustawienie | Domyślnie | Działanie |
| --- | --- | --- |
| `unsigned-chat-for-older-versions` | `false` | Pozwala graczom z wersją 1.19.2 i starszymi pisać na czacie bez podpisu. Wszyscy inni nadal muszą podpisywać |

Z czego rezygnujesz:

- Każdy gracz może z tego skorzystać, jeśli dołączy ze starszą wersją albo ze zmienioną grą, która się za nią podaje. Po włączeniu tego ustawienia to gracz decyduje, czy podpisuje wiadomości.
- Ich wiadomości nie można zgłosić do Mojang ani ukryć na ekranie interakcji społecznych w grze. Widzą je też gracze, którzy wybrali „Tylko bezpieczny czat” albo mają konto pozwalające na czat tylko ze znajomymi. Bany, `/msg` i pluginy czatu działają tak jak u innych.
- Tylko logowanie na serwerze pokazuje, kto je napisał. W logu ich czat i `/me` mają oznaczenie `[Not Secure]`. Szeptów i wiadomości drużynowych w logu nie ma.

Przy `enforce-secure-profile=false` lub `online-mode=false` nikt nie musi podpisywać i to ustawienie nic nie robi.

## Ochrona przed X-ray {#anti-xray}

Klient z funkcją X-ray nie wyświetla kamienia, więc gracz widzi wszystkie rudy i zakopane skrzynie, o których serwer wysyła informacje. Po włączeniu ochrony przed X-ray Calcite przestaje wysyłać klientowi informacje o blokach, których gracz nie może zobaczyć. Domyślnie jest wyłączona. Każdą warstwę ochrony włączysz osobno w `calcite.properties`. Wszystkie dodatkowe warstwy wymagają ustawienia `hide-ores=true`.

- Przy `hide-ores=true` serwer ukrywa cenne bloki, np. rudy, skrzynie, inne pojemniki i generatory mobów, jeśli ze wszystkich sześciu stron otaczają je pełne, nieprzezroczyste bloki. Klient dostaje w ich miejsce zwykłą skałę danego wymiaru, np. kamień w miejscu rudy w granicie albo łupek w miejscu rudy poniżej y 0 w świecie podstawowym. Pozostałe bloki serwer wysyła bez zmian. Gdy sąsiedni blok zostanie zniszczony, spłonie, wybuchnie lub zostanie odsunięty, serwer jeszcze w tym samym ticku wysyła prawdziwy blok, więc gracz od razu widzi go poprawnie. Serwer pomija też dane bytu blokowego ukrytej skrzyni, a paleta sekcji nie zdradza typów ukrytych bloków.
- `hide-ores-decoys=veins` dodaje gdzieniegdzie w głębi skały atrapy niewielkich żył rud, które występują na danej wysokości. Przy ustawieniu `full` serwer przedstawia każdy dostatecznie głęboko położony blok skały jako rudę. Prawdziwe rudy giną wśród atrap, a gracz z X-ray widzi ścianę rud. W promieniu 5 bloków od powietrza, płynu lub bloku, przez który gracz może patrzeć, nigdy nie ma atrap. Kiedy gracz kopie w ich stronę, serwer wysyła prawdziwe bloki, zanim gracz do nich dotrze. Podczas kopania nie widać więc żadnych atrap.
- `hide-ores-raycast=true` ukrywa te same rodzaje bloków również na ścianach jaskiń, do których nie dociera światło dzienne. W promieniu 3 sekcji (48 bloków) od sekcji gracza serwer wysyła mu te bloki tylko wtedy, gdy nic nie zasłania ich na linii wzroku. Dalej, aż do granicy widoczności, wysyła bloki w jaskiniach połączonych z jaskinią gracza. Dwa wątki w tle sprawdzają to dla każdego gracza w każdym ticku, więc ta warstwa najbardziej obciąża serwer.
- W `hide-ores-extra-blocks` możesz podać identyfikatory dodatkowych bloków do ukrycia. Oddziel je przecinkami.

O tym, co jest ukryte w chunku, decydują wyłącznie jego bloki, niezależnie od tego, kto na nie patrzy. Wątki odpowiedzialne za kodowanie pakietów przygotowują więc pakiet chunka tylko raz i serwer wysyła go wszystkim graczom, którzy mają go otrzymać. Po wyłączeniu ochrony przed X-ray każdy pakiet jest identyczny co do bajtu z pakietem sprzed wprowadzenia tej funkcji.

| Ustawienie | Domyślnie | Działanie |
| --- | --- | --- |
| `hide-ores` | `false` | Zastępuje otoczone ze wszystkich stron rudy, skrzynie, generatory mobów i podobne bloki otaczającą je skałą w danych wysyłanych graczom |
| `hide-ores-decoys` | `false` | Wartości `false`, `veins` i `full` sterują wyświetlaniem atrap rud w głębi skały. Serwer odczytuje `true` jako `veins` |
| `hide-ores-raycast` | `false` | Ukrywa bloki także na ciemnych ścianach jaskiń, dopóki gracz nie będzie mógł ich zobaczyć |
| `hide-ores-extra-blocks` | puste | Identyfikatory dodatkowych bloków do ukrycia, oddzielone przecinkami, np. `vault,trial_spawner` |

Zmiany wchodzą w życie przy następnym uruchomieniu serwera. Przy starcie serwer podaje, które warstwy ochrony są włączone. Gdy ochrona przed X-ray jest aktywna, w wynikach `/mspt` znajdziesz wiersz z czasem jej działania.

Wtyczka może zmienić tylko te cztery ustawienia w pliku `calcite.properties`. Musi poprosić o `ore_settings` w `plugin.toml`, a właściciel musi je przyznać w `plugins/capabilities.toml` nawet przy `require-trusted-plugins=false` lub dla zaufanej wtyczki. Zastąp `oretools` identyfikatorem wtyczki.

```toml
[plugins.oretools]
grant = ["ore_settings"]
```

Jeśli uprawnienie jest też w `deny`, serwer go odmówi. Uruchom serwer ponownie, aby nadać uprawnienie. W dzienniku sprawdź identyfikator wtyczki i poprzednie oraz nowe wartości lub błąd zapisu. Zapisane zmiany wchodzą w życie przy następnym uruchomieniu. Plik `calcite.properties` musi istnieć, mieć kodowanie UTF-8, pozwalać na zapis i mieć najwyżej 256 KiB. Każdy zmieniany klucz zdefiniuj tylko raz i w jednym wierszu.

## Ochrona przed wykorzystaniem ziarna świata {#seed-cracking}

Ziarno świata decyduje o rozmieszczeniu rud, struktur i łupów. Każdy, kto zna ziarno lub ustali je na podstawie tego, co widzi klient gry, może poza serwerem sporządzić mapę całego świata i trafić prosto do diamentów, twierdz i pradawnych miast. Kod źródłowy Calcite jest otwarty, więc sposób generowania świata na podstawie ziarna również jest znany.

Gdy ustawisz `seed-protection=true` w `calcite.properties`, Calcite użyje tajnego klucza do rozmieszczania rud (w tym dużych żył żelaza i miedzi), innych elementów świata, struktur oraz pomieszczeń i skarbów w ich wnętrzu. Klucz posłuży też do losowania łupów, które nie mają własnego ziarna, takich jak nagrody ze skarbców, zdobycze z wędkowania i przedmioty wypadające z mobów. Ukształtowanie terenu, biomy i jaskinie nadal zależą od ziarna świata, więc gracze nie zauważą zmian w wyglądzie świata ani w rozgrywce. Nawet jeśli ktoś pozna lub odtworzy ziarno, przewidzi jedynie, gdzie są wzgórza. Położenie cennych zasobów pozostanie tajemnicą. Ta funkcja nie chroni przed X-ray.

- Przy pierwszym uruchomieniu z włączoną ochroną serwer tworzy klucz i od razu zapisuje go w folderze świata jako `data/calcite/worldgen_secret.dat`. Nigdy nie wysyła go graczom, nie zapisuje w dzienniku ani nie wyświetla. Rób kopie zapasowe klucza razem ze światem, ale pomijaj go w kopiach świata, które udostępniasz innym. Każdy, kto ma klucz, może ponownie ustalić rozmieszczenie zasobów.
- Ochrona obejmuje tylko chunki wygenerowane w czasie, gdy jest włączona. Jeśli włączysz ją w istniejącym świecie, już wygenerowane chunki pozostaną bez zmian. Na granicy starego i nowego chunka żyła rudy lub drzewo mogą się urywać, jak przy każdej zmianie ziarna. Polecenie `/locate` i oczy Endu odnajdują tylko struktury rozmieszczone za pomocą klucza, więc nie wskażą już np. wioski wygenerowanej wcześniej na zbadanym terenie.
- Gdy wyłączysz ochronę, nowe chunki znów będą powstawać na podstawie ziarna. Gdy ponownie ją włączysz, serwer użyje tego samego klucza.
- Jeśli plik z kluczem zaginie, przy następnym uruchomieniu z włączoną ochroną serwer utworzy nowy klucz. Rozmieszczenie zasobów w nowych chunkach będzie wtedy niezależne od ich rozmieszczenia w starych. Jeśli plik istnieje, ale nie da się go odczytać, serwer nie uruchomi się i poprosi o przywrócenie pliku z kopii zapasowej lub usunięcie go.
- Świat zachowuje standardowy format. Serwer Vanilla otworzy go, zignoruje plik z kluczem i wygeneruje nowe chunki na podstawie ziarna.
- Polecenie `/seed` nadal pokazuje operatorom ziarno świata.
- Ochrona kosztuje kilka mikrosekund na chunk i tylko podczas generowania chunków.

## Duże eksplozje TNT {#big-tnt-explosions}

Gdy jednocześnie wybuchają tysiące bloków TNT, serwer Vanilla oblicza skutki każdej eksplozji w ticku, w którym ma do niej dojść. Do końca obliczeń serwer stoi w miejscu. Aby mógł pracować dalej, ustaw `tnt-max-tick-time=20` w `calcite.properties`. Gdy od początku ticka minie 20 milisekund, pozostałe bloki TNT zaczekają do następnego ticku.

- Wszystkie bloki TNT ostatecznie wybuchną. Eksplozje nadal odrzucają bloki TNT, które czekają na swoją kolej. Do ostatniego wybuchu mija więcej czasu, a gracze widzą oczekujące bloki TNT zawieszone w powietrzu.
- Każdy blok TNT czeka tyle samo ticków co pozostałe. Na obsługę TNT zawsze przypada co najmniej 5 milisekund w każdym ticku.
- Pozostałe zadania w danym ticku serwer wykonuje po obsłużeniu TNT, więc tick trwa dłużej, niż wynikałoby z ustawienia. Dlatego na większości serwerów lepiej sprawdzi się wartość 20 niż 50.
- Dopóki na obsługę całego TNT wystarcza czasu, każdy blok wybucha w tym samym ticku co w wersji Vanilla. Po przekroczeniu limitu działo TNT może chybić. Jeśli celność jest dla ciebie ważniejsza niż ograniczenie opóźnień, pozostaw tę funkcję wyłączoną.

Domyślnie funkcja jest wyłączona. Nie działa też podczas nagrywania danych wejściowych serwera.

## Maszyny lagujące {#lag-machines}

Niektóre maszyny powstają po to, by spowolnić serwer, a niektóre farmy robią to przypadkiem. Dwa ustawienia w `calcite.properties` ograniczają to, czego Vanilla nie ogranicza. Oba są domyślnie wyłączone.

| Ustawienie | Domyślnie | Działanie |
| --- | --- | --- |
| `vehicle-crowd-limit` | `0` | Ile innych wagoników i łodzi popycha każdy z nich w jednym ticku. W wersji Vanilla w stosie każdy popycha wszystkie pozostałe, więc dwa razy większa liczba zajmuje cztery razy więcej czasu. Na większości serwerów sprawdzi się `24`. `0` znosi limit |
| `falling-block-limit` | `0` | Ile bloków, takich jak piasek, żwir i kowadła, może jednocześnie spadać w jednym wymiarze. Pozostałe czekają na swoim miejscu, aż inne wylądują. Na większości serwerów sprawdzi się `5000`. `0` znosi limit |

- Przy ustawionym `vehicle-crowd-limit` wagoniki i łodzie ponad limit w danym ticku przenikają przez siebie. Mniejsze skupiska zachowują się jak w wersji Vanilla.
- Przy ustawionym `falling-block-limit` cały piasek i tak spadnie, tylko później. Do osiągnięcia limitu bloki spadają jak w wersji Vanilla. Stalaktyt spadający po osiągnięciu limitu może rozpaść się na kawałki, a z każdego wypadnie przedmiot.

## Wielowątkowość {#multithreading}

Osobne wątki generują, oświetlają, wczytują i zapisują chunki oraz kodują i kompresują pakiety. Gdy serwer ma co najmniej trzy procesory, rozkłada też część każdego ticka na kilka wątków w wymiarze, w którym gracze są daleko od siebie, czyli o około 30 chunków lub więcej. Dotyczy to naturalnego pojawiania się mobów, losowych ticków, np. wzrostu upraw, oraz deszczu i śniegu. Byty w obu przypadkach obsługuje jeden wątek, więc dopóki wszyscy są w jednym miejscu, nic się nie zmienia.

Moby pojawiają się wtedy, a uprawy rosną, według zasad i w tempie gry vanilla, ale nie dokładnie w tych miejscach, które wybrałby serwer vanilla.

Aby to wyłączyć, ustaw `parallel-regions=false` w pliku `calcite.properties` i uruchom serwer ponownie. Domyślna wartość `auto` zależy od tego, z ilu procesorów serwer może korzystać, a `true` włącza tę funkcję także przy jednym lub dwóch. Przy uruchamianiu serwer wpisuje do dziennika `Równoległe przetwarzanie regionów: włączone` lub `Równoległe przetwarzanie regionów: wyłączone`.

## Język {#language}

Własne polecenia Calcite, powiadomienia w grze (komunikaty nad paskiem szybkiego dostępu przy restarcie i awarii, powody ponownego dołączenia i aktualizacji oraz postęp wstępnego generowania chunków), interfejs konsoli w stylu Calcite i dzienniki serwera są dostępne w językach angielskim (`en`), chińskim uproszczonym (`zh`), japońskim (`ja`), hiszpańskim (`es`), portugalskim w odmianie brazylijskiej (`pt`), norweskim bokmål (`nb`), szwedzkim (`sv`), niemieckim (`de`) i polskim (`pl`).

Domyślne ustawienie to `language=auto` w pliku `calcite.properties`.

- Każdy gracz widzi w grze komunikaty Calcite w języku swojego klienta Minecrafta. Jeśli Calcite jeszcze go nie obsługuje, wyświetla komunikaty po angielsku.
- W terminalach interaktywnych Calcite wykrywa język systemu na podstawie zmiennych `LC_ALL`, `LC_MESSAGES` i `LANG`. W potokach, panelach hostingowych i pliku `logs/latest.log` zachowuje format zgodny z serwerem Vanilla.
- Aby samodzielnie wybrać język serwera, ustaw `language=zh` lub jako wartość podaj `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl` albo `en`. Możesz też użyć oznaczeń takich jak `zh-CN`, `pt-BR`, `nb-NO` i `sv-SE`.
- Jako operator lub z poziomu konsoli możesz w trakcie pracy serwera zmienić język poleceniem `/language [auto|en|zh|ja|es|pt|nb|sv|de|pl]`.
- Jeśli wpiszesz własny komunikat o restarcie lub awarii w `calcite.properties`, Calcite wyświetli go dokładnie w podanym brzmieniu, bez tłumaczenia.

## Sygnał aktywności {#heartbeat}

Calcite zlicza aktywne serwery bez zbierania danych pomiarowych. W tym celu każdy serwer wysyła niewielkie żądanie POST przez HTTPS na adres `https://calcitemc.com/api/heartbeat` po 3 minutach od uruchomienia, a następnie co godzinę. Treść żądania zawiera tylko losowy identyfikator UUID danej instalacji zapisany w `cache/heartbeat-id`.

```json
{"id":"123e4567-e89b-42d3-a456-426614174000"}
```

Serwer nie wysyła niczego więcej. W żądaniu nie ma informacji o systemie operacyjnym ani sprzęcie, liczby ani nazw graczy, nazwy świata, MOTD, portu ani adresu. Odbiorca wyłącza rejestrowanie żądań HTTP, usuwa nagłówki z przekazanymi adresami IP i zapisuje tylko parę `(id, last_seen)`, aby policzyć unikalne serwery aktywne w ciągu ostatnich 90 minut. Zapisuje też najwyższą liczbę z każdego dnia. Obie liczby widać na [stronie głównej](https://calcitemc.com/pl).

Wysyłanie sygnału odbywa się w osobnym wątku z krótkimi limitami czasu. Gdy nie ma połączenia z siecią, serwer pomija błąd bez komunikatu. Nigdy nie wysyła sygnału w trybie `--replay` ani podczas pracy w środowisku testowym. Aby wyłączyć tę funkcję, ustaw `heartbeat=false` w `calcite.properties`.

## Aktualizacje Calcite i Minecrafta {#updates-and-upgrades}

Calcite ma osobne polecenia do aktualizacji serwera w ramach tej samej wersji Minecrafta i do przejścia na nowszą wersję gry.

- `update` pobiera najnowsze nocne wydanie Calcite dla używanej wersji Minecrafta lub najnowsze stabilne wydanie, jeśli serwer korzysta ze stabilnych, i porównuje jego sumę kontrolną SHA-256 bezpośrednio z wartością z `https://github.com/ellipog/calcite/releases/download/<tag>/SHA256SUMS`. Zachowuje bieżący plik wykonywalny i towarzyszącą mu bibliotekę Wasmtime jako `calcite.prev` i `libwasmtime.so.prev` (w systemie Windows kopie biblioteki i symboli to `wasmtime.dll.prev` i `calcite.pdb.prev`, a w macOS kopia biblioteki to `libwasmtime.dylib.prev`). Następnie podmienia oba pliki razem. W systemach Linux i macOS serwer wykonuje restart bez rozłączania graczy. W systemie Windows zmienia nazwę uruchomionego pliku `.exe` i uruchamia się ponownie po zatrzymaniu. Jeśli wydanie nie zawiera biblioteki Wasmtime, jak w przypadku wydań dla 26.3, biblioteka obok pliku serwera pozostaje bez zmian. Poleceniem `update check` sprawdzisz dostępność aktualizacji bez jej instalowania, poleceniem `update <tag>` zainstalujesz konkretne wydanie, np. `update 1.0.0`, a poleceniem `update rollback` przywrócisz poprzedni plik wykonywalny i bibliotekę. Po przerwaniu i wycofaniu aktualizacji serwer już korzysta z poprzednich plików, więc `update rollback` informuje, że nie ma aktualizacji do cofnięcia, i pozostawia pliki bez zmian. Jeśli ostatnia zmiana obejmowała wtyczki, `update rollback` przy restarcie przywraca również foldery `plugins/` i `plugins-data/`. Jeśli dotyczyła tylko wtyczek, plik wykonywalny pozostaje bez zmian (zobacz [Wtyczki przy aktualizacji i przywracaniu poprzedniej wersji](../hosting.md#plugins-across-upgrades-and-rollbacks)). Polecenie `update --plugins` aktualizuje także zainstalowane wtyczki. Najpierw sprawdza katalog wtyczek wskazany w `calcite.properties` (zobacz [Katalog wtyczek](#the-plugin-directory)). Jeśli weryfikacja się nie powiedzie, przerywa aktualizację.
- `update channel` pokazuje, czy serwer korzysta z nocnych, czy ze stabilnych wydań, a `update channel release` i `update channel nightly` to zmieniają. Polecenia te zapisują `update-channel` w pliku `calcite.properties`. Domyślna wartość `auto` oznacza nocne wydania na serwerze z nocnym wydaniem i stabilne na serwerze ze stabilnym. Sama zmiana niczego nie instaluje. Jeśli serwer działa na nocnym wydaniu ze zmianami, których nie ma najnowsze stabilne, `update` informuje o tym i niczego nie instaluje, chyba że dodasz `--force` ([Nocne i stabilne wydania](start.md#nightlies-and-stable-releases)).
- `upgrade` (lub `upgrade <version>`) pozwala przejść na nowszą wersję Minecrafta. Próba przejścia na starszą wersję zostanie odrzucona. Zanim serwer utworzy kopię zapasową lub cokolwiek pobierze, sprawdza zgodność każdej wtyczki z `plugins/` z wersją docelową. Porównuje główny numer wersji API wtyczek w `api_version` oraz wymagane przez wtyczkę wartości `mc_version` i `protocol`, jeśli je podano. Wyświetla listę niezgodnych wtyczek wraz z przyczynami. W osobnych wierszach wymienia wtyczki, których nie może sprawdzić, bo nie zna wersji API wtyczek lub protokołu wydania docelowego. W obu przypadkach przerywa aktualizację. Starsze wydania, z czasów gdy `releases.json` nie zawierał jeszcze numeru protokołu, nie mają podanego numeru. Przy przejściu na takie wydanie wtyczka wymagająca konkretnej wartości `protocol` zawsze zatrzyma aktualizację. Za pomocą `upgrade <version> --force` możesz kontynuować mimo to. Opcja `--no-plugins` nie pomija kontroli zgodności. Jeśli wtyczki działają w trybie WASM, serwer następnie pobiera wydanie i sprawdza, czy każdą z nich nadal da się skompilować za pomocą dołączonej biblioteki Wasmtime. Jeśli choć jednej nie da się skompilować, aktualizacja zostaje przerwana nawet przy użyciu `--force`. Domyślnie serwer tworzy następnie migawkę folderu świata w `backups/pre-upgrade-<from>-<timestamp>/`. Jeśli masz wtyczki, tworzy też migawkę folderów `plugins/` i `plugins-data/` w `backups/pre-upgrade-<from>-<timestamp>-plugins/` (opcja `--no-backup` pomija obie kopie). Na koniec rozłącza graczy z komunikatem o nowej wersji i uruchamia zaktualizowany program. Przejście na nowszą wersję gry na razie nie obejmuje aktualizacji wtyczek. Aby wyświetlić listę nowszych wersji Minecrafta, użyj `upgrade check`.

Jeśli używasz wariantu Legacy dla x86-64-v2 (zobacz [Pobieranie nocnego wydania](start.md#download-a-nightly)), oba rodzaje aktualizacji zachowają wariant Legacy. Jeśli dla wybranego wydania brakuje archiwum Legacy, `update` i `upgrade` wyświetlą komunikat i zakończą działanie przed utworzeniem kopii lub pobraniem plików. Nigdy nie zainstalują wariantu Standard dla x86-64-v3, który wymaga AVX2.

Serwer pobiera listę wydań z `https://calcitemc.com/api/releases.json`, dzięki czemu serwery na hostingu ze wspólnym adresem IP unikają limitu zapytań do API GitHuba. Wszystkie archiwa i sumy kontrolne pobiera bezpośrednio z GitHub Releases.

Tylko `upgrade` zmienia wersję Minecrafta na nowszą. Polecenie `update` może działać automatycznie. Decydują o tym dwa ustawienia w `calcite.properties`.

- Domyślna wartość `auto-update` to `check`. W konsoli zobaczysz informację o dostępnym nowym wydaniu. Wartość `apply` włącza automatyczną instalację, a `off` wyłącza zarówno sprawdzanie, jak i instalowanie aktualizacji. Serwer sprawdza dostępność wydań 15 sekund po uruchomieniu, a następnie co 6 godzin. Jeśli jest ustawiona zmienna środowiskowa `CI` lub `GITHUB_ACTIONS`, automatyczne aktualizacje są wyłączone.
- Domyślna wartość `auto-update-when` to `anytime`. Jeśli wybierzesz `empty`, tryb `apply` zaczeka z instalacją, aż na serwerze nie będzie żadnego gracza.

Aby wykonać przez RCON polecenia `update` i `upgrade`, ustaw `restart-into-from-rcon=true`. Polecenia `update check`, `upgrade check` i `update channel` bez dalszych argumentów tego nie wymagają.

## Wtyczki {#plugins}

Wtyczki mogą pokazywać wybranym graczom wirtualne elementy interfejsu (HUD) bez zmieniania tablicy wyników świata.

Przy domyślnym ustawieniu `plugin-reload-registry-policy=refuse` zmiana w synchronizowanych rejestrach wymaga użycia `/restart`. Ustaw `reconfigure`, aby zezwolić na dodawanie wpisów i [zgodne zmiany przedmiotów](../plugins/registries.md#items-on-vanilla-clients) bez rozłączania graczy. Istniejące identyfikatory, zakresy stanów bloków i uchwyty pozostaną bez zmian. Wtyczka może też zastępować, wycofywać i przywracać własne przedmioty oparte na przedmiotach z vanilla. Pozostałe zmiany istniejących wpisów, z wyjątkiem własnych receptur wtyczki, oraz zmiany funkcji przechwytujących ruch sieciowy nadal wymagają `/restart`. Podczas nagrywania lub odtwarzania serwer odmawia ponownego wczytania wtyczek.

Ustawienie `reconfigure` pozwala wtyczce dodawać, zmieniać i usuwać własne [receptury](../plugins/registries.md#recipes) podczas `/plugin reload`. Jeśli zmieniają się tylko receptury, gracze kontynuują grę bez ponownej konfiguracji klienta.

Jeśli wtyczka udostępnia usługi innym wtyczkom, przy [ponownym wczytywaniu podczas pracy serwera](../plugins/reloading.md#services) Calcite sprawdza też, czy nowa wersja może zachować uchwyty używane przez wtyczki wywołujące te usługi.

Poleceniem `/plugin install <id>` zainstalujesz wtyczkę ze sklepu (zobacz [Instalowanie wtyczek](installing-plugins.md)). Aby dodać ją ręcznie, umieść ją w folderze `plugins/` obok pliku `server.properties`.

| Plik lub folder | Jak serwer go wczytuje |
| --- | --- |
| `name.calcite` | Archiwum ZIP z plikiem `plugin.toml` i co najmniej jedną postacią wtyczki. Może to być `plugin.wasm`, biblioteki natywne w `native/` lub kod źródłowy w `src/`. Foldery `data/` i `assets/` są opcjonalne |
| `name.wasm` | Samodzielny moduł WASM, obok którego możesz umieścić manifest `name.toml` |
| `name.so`, `name.dll`, `name.dylib` | Biblioteka natywna. Jeśli ma manifest `plugin.toml`, umieść go obok niej pod nazwą `name.toml` |
| Folder z plikami `plugin.toml` i `calx.toml` | Zaufany kod źródłowy, który serwer kompiluje po włączeniu `compile-source-plugins` lub uruchomieniu z opcją `--dev`. Wynik kompilacji zapisuje w pamięci podręcznej w `cache/plugins/` |

Wtyczkę WASM instaluj **tylko na jeden sposób**. Możesz utworzyć archiwum `plugins/hello.calcite` zawierające w katalogu głównym wyłącznie `plugin.toml` i `plugin.wasm` albo umieścić obok siebie pliki `plugins/hello.wasm` i `plugins/hello.toml`.

Jeśli wtyczki nie ma na liście `trusted-plugins`, serwer domyślnie uruchamia jej moduł `plugin.wasm`, a jeśli go brakuje, zgodną wersję natywną. W przypadku wtyczki z listy pierwszeństwo ma wersja natywna dla systemu operacyjnego i procesora serwera (np. `native/linux-x64.so`). Jeśli nie ma zgodnej wersji natywnej, serwer używa `plugin.wasm`, o ile ten plik jest dostępny.

Ustaw `require-trusted-plugins=true`, aby włączyć tryb ścisły. Serwer odrzuca wtedy gotowe biblioteki natywne wtyczek spoza listy, wymaga jawnego przyznania rozszerzonych uprawnień w `plugins/capabilities.toml` i wczytuje dołączone paczki danych z `data/` tylko z zaufanych wtyczek natywnych. W tym trybie serwer odrzuca pakiet spoza listy, który zawiera zgodną wersję natywną, nawet jeśli jest w nim również `plugin.wasm`. Wyjątkiem są wtyczki, dla których ustawienie `wasm-plugins` wymusza WASM.

Jeśli chcesz uruchamiać moduł `plugin.wasm` danej wtyczki, dodaj jej identyfikator do listy `wasm-plugins`. Kolejne identyfikatory oddzielaj przecinkami. Wtyczka będzie działać w trybie WASM nawet wtedy, gdy ma wersję natywną lub nie ma jej na liście `trusted-plugins`. Wtyczki wymienionej z nazwy serwer nie wczyta, jeśli brakuje jej pliku `plugin.wasm`. Ustawienie `wasm-plugins=*` wybiera WASM dla każdej wtyczki zawierającej `plugin.wasm`. Wtyczki bez tego pliku serwer wczytuje na zwykłych zasadach. Jeśli uruchomi wersję natywną, w konsoli pojawi się jednorazowe ostrzeżenie. Możesz łączyć `*` z identyfikatorami. Jeśli jawnie podasz identyfikator wtyczki bez `plugin.wasm`, serwer nadal ją odrzuci.

Wymuszenie trybu WASM nie zmienia uprawnień wtyczki. Przy `require-trusted-plugins=true` zaufana wtyczka, tak jak w trybie natywnym, otrzymuje na żądanie wszystkie uprawnienia poza `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player` i `protect_mining`. Każde z nich działa też w trybie WASM. Serwer pomija paczkę danych wtyczki z `data/`, ponieważ tylko wtyczki natywne mogą wczytywać dołączoną paczkę z `data/`. Tryb WASM ma też kilka innych cech.

- Typy `usize` i `isize` mają po 32 bity zamiast 64.
- Limit `plugin-heap-mb` dotyczy całej pamięci każdej instancji wtyczki, a nie tylko pamięci zajętej przez pojedyncze wywołanie. Przydzielona pamięć pozostaje dostępna między wywołaniami i nigdy się nie zmniejsza. Wszystkie wywołania korzystają z jednej instancji, a wtyczka generująca teren może mieć jeszcze do 16 instancji na potrzeby poszczególnych etapów generowania świata.
- Gdy wywołanie przekroczy limit czasu, serwer przerywa je w miejscu, do którego doszło, około 1 ms po przekroczeniu limitu (16 ms w systemie Windows). Wywołanie natywne serwer przerywa dopiero po wyczerpaniu paliwa i tylko wtedy, gdy przy kompilacji włączono zliczanie jego zużycia. Jeśli wywołanie zakończy się po czasie, serwer zaliczy je jako błąd.
- Po panice, pułapce lub przerwaniu wywołania z powodu przekroczenia limitu czasu następne wywołanie wtyczki odbywa się w nowej instancji. Wtyczka traci więc wszystko, co przechowywała we własnej pamięci. Serwer zachowuje to, czym sam zarządza w jej imieniu, np. dane i zadania. Wtyczka, która prosi o `hold_tick`, jak te przekonwertowane z Javy, jest pod koniec ticku uruchamiana od początku i traci to, czego nie zapisała.

Przy odtwarzaniu nagrania serwer uruchamia wtyczki z `plugins/` z bieżącymi ustawieniami z `calcite.properties`, niezależnie od tego, czego użyto podczas nagrywania. Jeśli zmienisz ustawienie `wasm-plugins`, wynik odtwarzania będzie zgodny z nagraniem tylko wtedy, gdy obie wersje wtyczki działają tak samo.

Wasmtime to biblioteka współdzielona, niezależna od manifestu wtyczki. Przy wczytywaniu pierwszej wtyczki WASM serwer sprawdza plik wskazany przez `CALCITE_WASMTIME`, a następnie szuka pliku `libwasmtime.so`, `wasmtime.dll` lub `libwasmtime.dylib` obok pliku wykonywalnego serwera. Nie pobiera Wasmtime automatycznie.

Nazwy wpisów w pakiecie muszą być unikalne. Rozmiar pakietu zarówno na dysku, jak i po rozpakowaniu nie może przekroczyć 512 MiB. Limit pojedynczego wpisu po rozpakowaniu to 128 MiB, a dla `plugin.wasm` wynosi 256 MiB i dla `plugin.toml` 1 MiB. Wtyczka natywna może podczas jednego wywołania zapisać w dzienniku najwyżej 128 wierszy i 64 KiB tekstu. Do limitu wliczają się też podziały wierszy wewnątrz komunikatów.

Przy uruchomieniu serwer odczytuje wtyczki równolegle, a następnie wczytuje je w kolejności wynikającej z ich zależności. W konsoli zobaczysz, ile czasu zajęło wczytanie każdej wtyczki. Jeśli wywołanie wtyczki zakończy się paniką lub przekroczy `plugin-tick-budget-ms`, serwer przerywa wywołanie, zapisuje raport w `crash-reports/plugin-<time>-<id>.txt` i działa dalej. Gdy liczba takich błędów osiągnie `plugin-fault-limit` w ciągu `plugin-fault-window-seconds` sekund, serwer wyłączy wtyczkę i powiadomi operatorów na czacie. Przy ustawieniu `plugin-fault-limit=0` serwer nigdy nie wyłącza wtyczek z powodu błędów. Za pomocą `fault-limit` w `plugins/capabilities.toml` możesz ustawić limit dla pojedynczej wtyczki ([Awarie](../plugins/capabilities-and-budgets.md#faults)). Jeśli serwer wyłączy dostawcę uprawnień, tylko operatorzy poziomu 4 zachowają dostępne uprawnienia wtyczek do czasu jego ponownego wczytania lub przejęcia tej funkcji przez inną wtyczkę. Ustawienie `plugin-permission-fallback=true` przywraca wartości domyślne. Gracze mogą wtedy uzyskać uprawnienia, których wcześniej im odmówiono. Ta sama zasada obowiązuje, gdy `permissions` w pliku `plugins/overrides.toml` wskazuje poprawny identyfikator wtyczki, ale żadna wtyczka nie zarządza uprawnieniami. Jeśli zdarzy się to przy uruchamianiu serwera, Calcite zapisze ostrzeżenie w dzienniku. Po poprawieniu przypisania uruchom serwer ponownie. Calcite sprawdza ten wpis przy starcie i wtedy, gdy ponownie wczytywana wtyczka przejmuje, zachowuje lub oddaje tę funkcję.

Do budżetu wtyczki wlicza się czas procesora zużyty przez jej wywołania w danym wątku. Czas, który komputer poświęca na inne zadania, np. przy przeciążeniu lub przenoszeniu stron pamięci na dysk, nie obciąża wtyczki. Obowiązuje też limit czasu rzeczywistego równy czterokrotności budżetu, ale nie krótszy niż limit oczekiwania. Po jego przekroczeniu serwer uznaje budżet za wyczerpany niezależnie od zużytego czasu procesora. Limit oczekiwania wynosi domyślnie 1000 ms; ustawia go `plugin-call-wait-ms` (od 50 do 10000) w `calcite.properties` oraz `wait-ms` w sekcji `[plugins.<id>]` pliku `plugins/capabilities.toml`. Wtyczki, którym wolno wstrzymywać tick, i instancje live zachowują dłuższy limit. Pozwala to wykryć wtyczkę, która usypia wątek albo czeka na blokadę lub operację wejścia i wyjścia. W systemach Linux i Windows od czasu rzeczywistego odejmuje się czas, przez który system nie dopuszczał wątku do procesora, np. gdy wszystkie procesory były zajęte albo kontener wyczerpał swój limit czasu procesora. W systemie Windows opóźnienie to jednak się liczy, jeśli w podobnym czasie wątek również był uśpiony lub na coś czekał. W systemie macOS liczy się zawsze. W tych przypadkach system nie podaje, jak długo trwało opóźnienie. Jeśli serwer przerwie wywołanie przed wyczerpaniem budżetu wtyczki, aby zdążyć zakończyć własny tick, odrzuci skutki wywołania, ale nie zaliczy go jako błędu. `plugin-worldgen-budget-ms` (domyślnie 500) określa budżet na każdy etap generowania chunka przez wtyczkę.

`plugin-terrain-tickets` ogranicza łączną liczbę oczekujących i aktywnych [biletów wczytywania terenu](../plugins/api/world.md#terrain_request) wszystkich wtyczek. Wartość domyślna to 16, a minimalna 1. Każdy bilet czeka do 100 ticków na pełne wczytanie chunka. Od tej chwili o czasie, przez jaki bilet pozostaje aktywny, decyduje `plugin-terrain-ready-ticks` (domyślnie 100, co najmniej 1). Wartości do 100 włącznie ograniczają pozostały czas ważności biletu, ale go nie wydłużają. Przy wartości powyżej 100 serwer utrzymuje gotowy chunk w pamięci przez podaną liczbę ticków. Krótki czas ważności dobrze sprawdza się przy generowaniu w tle, ale serwer może wtedy usunąć chunk z pamięci, zanim wtyczka go odczyta. Zwiększenie dowolnego z tych ustawień pozwala jednocześnie przechowywać w pamięci lub generować więcej chunków, co może zwiększyć zużycie pamięci i rozmiar świata.

Domyślnie (`require-trusted-plugins=false`) Calcite przyznaje znane uprawnienia z pliku `plugin.toml` z wyjątkiem `ore_settings`, `pause_hold` i uprawnień wymienionych w `deny`. Przy uruchomieniu Calcite zapisuje w dzienniku przyznane uprawnienia rozszerzone. Przy ustawieniu `require-trusted-plugins=true` uprawnienia rozszerzone przyznajesz w pliku `plugins/capabilities.toml`. Możesz w nim też odebrać uprawnienia lub przydzielić wtyczce indywidualne budżety. Jeśli plik istnieje, ale nie da się go odczytać lub ma nieprawidłowy format, serwer nie wczyta żadnej wtyczki, dopóki nie poprawisz pliku.

```toml
[plugins.homes]
grant = ["console"]
deny = ["files"]
tick-budget-ms = 20
heap-mb = 512
```

Wtyczka udostępniająca usługi działa w ramach wywołań innych wtyczek. Każda wtyczka może wywołać jej usługę. Limit wywołania to mniejsza z dwóch wartości, czyli budżet usługi na tick lub pozostały budżet wtyczki wywołującej pomniejszony o 1 ms. Po osiągnięciu limitu serwer zatrzymuje wywołanie i obciąża wtyczkę wywołującą najwyżej do tego limitu. Jeśli usługa przekroczy limit czasu procesora o więcej niż 2 ms (18 ms w przypadku usługi WebAssembly w systemie Windows), serwer przypisze błąd samej usłudze. Tak samo postąpi, jeśli czas rzeczywisty przekroczy czterokrotność limitu i wyniesie co najmniej limit oczekiwania. Do czasu rzeczywistego wlicza się też czas usług wywołanych przez tę usługę. Górną granicą jest to, co pozostało z limitu czasu rzeczywistego wtyczki wywołującej (czterokrotności budżetu na tick albo limitu oczekiwania, jeśli jest większy) po odliczeniu czasu rzeczywistego jej wcześniejszych wywołań usług. Dolna granica to limit wywołania powiększony o 2 ms. Gdy wtyczka wywołująca wyczerpie cały dostępny czas, serwer odrzuci jej kolejne wywołania usług. Tick musi jednak zaczekać na zatrzymanie usługi. Usługę WebAssembly serwer zatrzymuje w ciągu około 1 ms od przekroczenia limitu lub 16 ms w systemie Windows, gdzie zegar systemowy odmierza czas co 15,6 ms. Usługę natywną zatrzymuje po wyczerpaniu paliwa. Im wolniej kod zużywa paliwo, tym dłużej to trwa. Jeśli usługa przekracza limit na tyle, że serwer zalicza jej błąd, np. gdy usługa natywna usypia wątek, każde takie wywołanie wydłuża tick. Trwa to do wyłączenia usługi z powodu błędów, domyślnie po 5 błędach w ciągu minuty.

Już samo otwarcie gotowej biblioteki natywnej może uruchomić kod, zanim Calcite zdąży go sprawdzić. Kod natywny działa w procesie serwera bez izolacji, nawet jeśli wtyczki nie ma na liście zaufanych. Calcite ostrzega przy wczytywaniu biblioteki natywnej spoza listy i zapisuje w dzienniku wszystkie uprawnienia rozszerzone przyznane automatycznie przy `require-trusted-plugins=false`. Dodaj identyfikator do `trusted-plugins` tylko wtedy, gdy ufasz plikowi binarnemu wtyczki. W trybie ścisłym (`require-trusted-plugins=true`) wtyczki spoza listy mogą dostać tylko 9 uprawnień przyznawanych na żądanie oraz uprawnienia przyznane im wprost w `plugins/capabilities.toml`. Wtyczki z listy otrzymują wszystkie uprawnienia, o które proszą, z wyjątkiem `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `ore_settings`, `pause_hold`, `mine_as_player` i `protect_mining`. Te uprawnienia musisz przyznać wprost w `plugins/capabilities.toml`.

Podczas prac nad wtyczkami dodawaj do `trusted-source-plugins` tylko identyfikatory wtyczek, których kodowi źródłowemu ufasz. Oddzielaj je przecinkami. Pozwala to na kompilację z opcją `--safe-only` bez przyznawania dodatkowych uprawnień hosta ani zezwalania na użycie gotowych bibliotek. Ta opcja nie zapewnia izolacji. Nawet moduł pomocniczy może zapisywać pliki lub zatrzymać serwer. Kod używający `unsafe`, `extern`, języka C (`[c]`) lub dodatkowych zależności wymaga wpisu w `trusted-plugins`.

Ani `--dev`, ani `compile-source-plugins` nie nadają wtyczkom statusu zaufanych. Calcite sprawdza zaufanie do wtyczek w folderach, kodu źródłowego w pakietach i wyników kompilacji w pamięci podręcznej. Sprawdza też zgodność bibliotek z pamięci podręcznej z zapisem przebiegu kompilacji. Dopilnuj, aby foldery `plugins/` i `cache/plugins/` pozostawały pod kontrolą serwera. Folder `cache/plugins/compiled/` zawiera skompilowany kod wtyczek WebAssembly, dzięki czemu nie są one kompilowane ponownie przy każdym uruchomieniu. Zajmuje do trzech razy więcej miejsca niż ich pliki `.wasm` i można go usunąć, gdy serwer jest zatrzymany. Wtyczka, która spowoduje awarię serwera, pozostaje w kwarantannie, dopóki nie wykonasz `quarantine release <id>`.

[Kamery i granice świata](../plugins/virtual-objects.md#camera-and-border) ustawia się osobno dla każdego gracza. [Dźwięki i cząsteczki](../plugins/worlds-and-blocks.md) można wysłać jednemu graczowi lub graczom w pobliżu.

### Paczki zasobów wtyczek {#plugin-resource-packs}

Wtyczki mogą udostępniać graczom paczki zasobów na dwa sposoby. W obu przypadkach gracze pobierają je przez port gry, więc nie musisz niczego konfigurować.

**Paczkę utworzoną z folderów `assets/` wtyczek** serwer proponuje każdemu dołączającemu graczowi, niezależnie od paczki serwera określonej przez `resource-pack`. Gracz może ją odrzucić. Calcite łączy zawartość folderów `assets/` z pakietów lub folderów źródłowych włączonych wtyczek. Jeśli dwie wtyczki udostępniają plik pod tą samą ścieżką, pierwszeństwo ma ostatnia wczytana wtyczka, a Calcite odnotowuje konflikt w dzienniku. Po ponownym wczytaniu wtyczki lub restarcie bez rozłączania graczy gracze obecni na serwerze otrzymują nową paczkę tylko wtedy, gdy zmieniła się jej zawartość. Polecenie `/reload` z wersji Vanilla nie tworzy paczki na nowo. Aby wyłączyć tę paczkę, ustaw `plugin-resource-pack-assets` na `false`.

**Paczki publikowane przez wtyczkę** w trakcie pracy serwera trafiają do graczy, którym wtyczka poda ich adres. Jeśli tworzysz wtyczki, zajrzyj do poradnika [Paczki zasobów](../plugins/resource-packs.md).

Calcite przechowuje kopię każdej paczki udostępnianej przez port gry w `cache/plugins/packs/`. Usuwa ją po zastąpieniu lub wycofaniu paczki, zakończeniu pracy wtyczki lub zatrzymaniu serwera. Dzięki temu po usunięciu wtyczki nie zostają jej paczki. W pliku `calcite.properties` znajdziesz ustawienia tych paczek.

| Ustawienie | Domyślnie | Działanie |
| --- | --- | --- |
| `plugin-resource-pack-assets` | `true` | Określa, czy serwer proponuje graczom paczkę utworzoną z folderów `assets/` wtyczek |
| `plugin-resource-pack-url` | puste | Wspólna początkowa część adresów wszystkich paczek. Podaj ją, jeśli gracze nie mogą pobierać paczek z adresu, pod którym dołączają do gry. Żądania pod tym adresem obsługuje port gry lub osobny adres wskazany w `plugin-resource-pack-bind`, jeśli go ustawisz |
| `plugin-resource-pack-bind` | puste | Osobny adres i port do pobierania paczek, np. `127.0.0.1:8660`, na który serwer WWW lub odwrotne proxy przekazuje żądania. Ustaw też `plugin-resource-pack-url` na adres dostępny dla graczy. Proxy musi zachować ścieżkę w adresie URL bez zmian |
| `plugin-resource-pack-downloads-per-address` | `16` | Liczba paczek, które można pobierać jednocześnie z portu gry z jednego adresu IP. Wartość `0` znosi limit |

- Jeśli używasz **Velocity**, klienci graczy łączą się z proxy, które nie może udostępniać paczek. Dopóki nie ustawisz `plugin-resource-pack-url`, serwer nie zaproponuje graczom paczki z folderów `assets/`, a wtyczki nie dostaną adresów swoich paczek. Podaj adres prowadzący bezpośrednio do tego serwera, np. `http://203.0.113.5:25566/`, lub adres serwera WWW, który przekazuje mu żądania.
- **Tunele i inne serwery proxy TCP** nie wymagają konfiguracji, jeśli przekazują połączenia bez zmian. Jeśli wszyscy gracze są widoczni pod jednym adresem IP, zwiększ `plugin-resource-pack-downloads-per-address` lub ustaw tę wartość na `0`. Jeśli tunel lub proxy przepuszcza tylko ruch Minecrafta, pobieranie się nie powiedzie i trzeba ustawić `plugin-resource-pack-url`.
- **Przepustowość łącza** jest wspólna dla gry i pobierania paczek. Wszystkie pobrania łącznie mogą wykorzystywać do 80 MiB na sekundę, a jednocześnie może trwać najwyżej 256 pobrań. Te limity chronią serwer. Limit na adres zapobiega jedynie zajęciu wszystkich miejsc przez jednego klienta.
- **Restart bez rozłączania graczy** przy włączonym `crash-keep-players` nie przerywa pobierania. Gdy ta opcja jest wyłączona, pobieranie zostaje przerwane i gracz musi zacząć od nowa.
- **Dostęp do paczki** ma każdy, kto zna jej adres. Port gry udostępnia paczki przez nieszyfrowany protokół HTTP.

### Wtyczki przekonwertowane z Javy {#plugins-converted-from-java}

Wtyczka powstała z wtyczki Javy dla Paper ma w `plugin.toml` wpis `follows = "paper"`, dodawany przez konwerter. Dopóki taka wtyczka działa, serwer robi następujące rzeczy tak jak Paper:

| Co | W grze | Tak jak w Paper |
| --- | --- | --- |
| Co widzą inni, gdy gracz zostaje wyrzucony | Nazwę można kliknąć | Nazwa jest zwykłym tekstem |
| Nazwa gracza, który pisze na czacie | Nazwę można kliknąć | Nazwa jest zwykłym tekstem |
| Kiedy gracz dołączył po raz pierwszy i kiedy ostatnio się zalogował | Nie jest zapisywane | Zapisywane w pliku gracza, w `bukkit` i `Paper` |
| Slot paska szybkiego dostępu trzymany przez gracza po śmierci i odrodzeniu | Pierwszy | Ten, który trzymał |
| Droga gracza od ostatniego odgłosu kroku, po śmierci i odrodzeniu | Liczona od zera | Liczona dalej |
| Co klient gracza otrzymuje wraz z ekwipunkiem po odrodzeniu lub zmianie świata | Bez atrybutów | Także atrybuty gracza |
| Przedmioty zachowane przez gracza po śmierci dzięki `keepInventory`, przy postępach dotyczących zawartości ekwipunku | Po odrodzeniu liczą się jako nowe | Nie liczą się jako nowe |
| Selektory, wyniki i dane w książce, gdy jest otwierana lub kładziona na pulpicie | Zostają uzupełnione, a książka jest oznaczana jako gotowa | Książka pozostaje bez zmian |
| Co zmieniają `/time` i sen w świecie, któremu wtyczka nadała własny czas | Czas tego świata i ten wspólny dla wszystkich pozostałych światów | Tylko czas tego świata |
| Jazda na graczu | Nic nie może tego robić | Wtyczka może posadzić na nim gracza lub byt |
| Potwór przywołany przez taką wtyczkę w trybie pokojowym | Nie można go przywołać | Pojawia się i po jednym ticku znika |
| Gdzie trafia gracz po zejściu z tego, na czym jedzie | Wtyczki się o tym nie dowiadują | Wtyczki dowiadują się o tym jako o teleportacji i mogą ją odrzucić lub wybrać inne miejsce |
| Co gracz widzi, gdy polecenia nie da się odczytać | Dwie wiadomości | Jedna wiadomość z oboma wierszami |
| Podpowiedzi do polecenia, gdy żadnych nie ma | Pusta odpowiedź | Brak odpowiedzi |
| Gracz, który zginął i jeszcze się nie odrodził | Może pisać na czacie i używać poleceń | Nie może |
| Co najpierw pojawia się w świecie, gdy ginie mob | Jego przedmioty | Jego doświadczenie |
| Co następuje najpierw, gdy ginie gracz | Wiadomość, a potem wypadają jego przedmioty | Wypadają jego przedmioty, a potem wiadomość |
| Menu otwarte w chwili śmierci gracza | Pozostaje otwarte, dopóki sekundę później nie zniknie ciało | Zamyka się od razu, a to, co jest na kursorze lub w siatce wytwarzania, zostaje wyrzucone |
| Obrażenia rzuconego trójzębu z zapisaną własną wartością `damage` | 8, przed zaklęciami | Zapisana wartość, przed zaklęciami |
| Kto dostaje uprawnienia, gdy `/op` wskazuje kogoś, kto jeszcze nie dołączył, na serwerze bez sprawdzania kont | Osoba o tej nazwie zapisanej małymi literami | Osoba o nazwie zapisanej dokładnie tak, jak ją wpisano |
| Gdzie inni słyszą stawianie bloku | Przy nowym bloku | Przy klikniętym bloku |
| UUID nowego świata tworzonego przez taką wtyczkę | Zawsze ten sam dla świata o tej nazwie | Losowy, zapisany w folderze świata |
| Kopia folderu otwartego świata, która wciąż ma UUID tego świata | Wtyczka może ją otworzyć | Nie zostaje otwarta, a konsola podaje powód |
| To, co wtyczka wkłada graczowi do ręki lub z niej zabiera, gdy blok ma zaraz zostać zniszczony | Zmienia się po zniszczeniu bloku | Zmienia się wcześniej: od tego, co jest wtedy w ręce, zależy, co wypadnie z bloku, i to się zużywa |
| To, co wtyczka umieszcza w ekwipunku gracza, gdy jego przedmiot się zużywa lub jest naprawiany | Nie może wtedy niczego umieścić | Trafia tam, zanim przedmiot się zużyje lub zostanie naprawiony |
| Co robi przy bloku rzucony przedmiot, kula ognia, pocisk shulkera lub rakieta, gdy taka wtyczka anuluje trafienie | Znika bez efektu, a rakieta leci dalej | Działa jak zawsze, a nienaruszony pozostaje tylko blok |
| Czasy pieca lub statywu alchemicznego, które wtyczka ustawia przez menu otwarte przez gracza | Są tylko pokazywane, dopóki tick później blok nie wyśle własnych | Są ustawiane w bloku, który działa dalej od tego miejsca |
| Co inni gracze otrzymują o shulkerowej skrzyni, skrzyni, sakwie lub naładowanej kuszy, którą ktoś trzyma lub nosi albo która leży na ziemi lub wisi w ramce | Całą zawartość | Pustą skrzynię, sakwę z taką ilością papieru, jak bardzo jest pełna, oraz kuszę ze zwykłą strzałą lub rakietą. Kto ma ten przedmiot w ekwipunku, widzi wszystko |
| Co otrzymuje klient gracza, gdy przy otwartym menu zmieni się zbroja lub przedmiot w drugiej ręce | Nic, dopóki menu się nie zamknie | Każdą zmianę, tick później |
| Nazwa, pod którą widać gracza | Ta, z którą dołączył | Wtyczka może ją zmienić do czasu wyjścia gracza. Uprawnienia i zapisane dane nadal należą do jego własnego konta |

Wszystko inne pozostaje takie jak w grze, a na serwerze bez takiej wtyczki dotyczy to też powyższych rzeczy. Aby i one pozostały takie jak w grze, ustaw `follow-paper=false` w `calcite.properties`. Wartość domyślna to `true`. Przekonwertowana wtyczka, która na którejś z nich polega, może wtedy działać inaczej niż w Paper.

Niektóre wtyczki potrzebują siebie nawzajem. Jedne używają klas innej wtyczki, a inne pytają pozostałe, zanim same coś zrobią. Wtyczka ścinająca całe drzewa pyta o każdy blok, żeby wtyczka chroniąca teren mogła odmówić. W Calcite jedno i drugie działa tylko w obrębie jednego pakietu, więc po osobnej konwersji pierwsza z nich niszczy bloki na chronionym terenie. Aby przekonwertować wszystkie wtyczki serwera, umieść ich pliki jar w jednym folderze i uruchom `calx tools/jar2calcite.calx FOLDER --each plugins`. Wtyczki, które potrzebują siebie nawzajem, trafiają wtedy do jednego pakietu, a każda z pozostałych otrzymuje własny. Konwerter podaje, które wtyczki trafiają razem i dlaczego oraz które nadal nie są o coś pytane. Te ostatnie wymienia też dziennik serwera.

Aby zaktualizować wtyczkę, która jest w pakiecie z innymi, zastąp jej stary plik jar nowym i ponownie uruchom to samo polecenie, ponieważ wszystkie wtyczki z pakietu trzeba konwertować razem. Wywołanie, które trwa zbyt długo, kończy się błędem w dzienniku, a wtyczki działają dalej. Domyślnie dzieje się to po 12,5 sekundy, czyli po połowie czasu z `crash-hang-seconds`. Na wolnym komputerze z ciężkimi wtyczkami ustaw `crash-hang-seconds=60` w `calcite.properties`, a wywołanie będzie mogło trwać 30 sekund. Gracze, których klient nie otrzyma niczego przez 30 sekund, i tak stracą połączenie. Jeśli jedna z nich ulegnie awarii albo jej wywołanie nawet wtedy się nie skończy, przestają działać wszystkie z tego pakietu, dopóki go nie przeładujesz. W pakiecie mieści się najwyżej 256 MiB kodu. Jeśli nie zmieszczą się wszystkie wtyczki, które pytają się nawzajem, razem pozostają najpierw te, które pytają o bloki, a potem te, które pytają o obrażenia i teleportację. Po dodaniu `--apart` wspólny pakiet mają tylko wtyczki, które potrzebują nawzajem swoich klas. Aby umieścić wszystkie wtyczki w jednym pakiecie, uruchom `calx tools/jar2calcite.calx FOLDER plugins/converted.calcite`. Taki pakiet zajmuje więcej pamięci i dłużej się wczytuje.

Pierwsze uruchomienie z nową lub zaktualizowaną wtyczką ją kompiluje, co trwa dłużej i wymaga więcej pamięci niż późniejsze uruchomienia. Sześć wtyczek na i9-13900K z 8 wątkami wymagało około 30 sekund i, gdy każda miała własny pakiet, najwyżej 0,8 GiB. W jednym pakiecie wymagały około 40 sekund i 2 GiB. Późniejsze uruchomienia trwały mniej niż sekundę i wymagały najwyżej 0,4 GiB. Dziennik ostrzega, zanim serwer zacznie kompilować wtyczkę, która wymaga więcej pamięci, niż jest wolne.

Jeśli dziennik informuje, że wtyczkę przekonwertowano starszym konwerterem, przekonwertuj jej plik jar ponownie.

### Strony internetowe wtyczek {#plugin-web-pages}

Wtyczki z uprawnieniem `web` mogą udostępniać strony internetowe, np. mapę, pod adresem, przez który gracze dołączają do gry: `http://play.example.com:25565`. Strony działają na porcie gry, więc nie trzeba otwierać kolejnego. Autorzy wtyczek znajdą szczegóły w rozdziale [Strony internetowe](../plugins/web-pages.md).

| Ustawienie | Domyślnie | Działanie |
| --- | --- | --- |
| `plugin-web` | `true` | Określa, czy wtyczki mogą udostępniać strony internetowe |
| `plugin-web-url` | puste | Adres, pod którym przeglądarki znajdą strony, gdy nie mogą użyć adresu dołączania do gry. Zaczynają się nim odnośniki podawane przez wtyczki. Jeśli adres zawiera ścieżkę, serwer pośredniczący musi ją usuwać z przekazywanych żądań |
| `plugin-web-bind` | puste | Osobny adres i port dla stron, np. `0.0.0.0:8100`. Gdy wartość jest pusta, strony działają na porcie gry. Jeśli adres jest dostępny tylko z tego komputera, ustaw też `plugin-web-url` |
| `plugin-web-connections-per-address` | `32` | Maksymalna liczba jednoczesnych połączeń ze stronami z jednego publicznego adresu IP. `0` znosi limit |

- **HTTPS:** Strony są przesyłane zwykłym HTTP, więc każdy po drodze może je odczytać, łącznie z danymi logowania. Aby korzystać z HTTPS, umieść przed serwerem serwer WWW, np. Caddy lub nginx. Skonfiguruj go tak, aby przekazywał żądania na port gry lub na adres z `plugin-web-bind` i nie zmieniał nagłówka `Host`, a w `plugin-web-url` podaj jego adres `https://`. Wszyscy odwiedzający będą wtedy wyglądać tak, jakby łączyli się z serwera WWW.
- **Velocity:** Przeglądarki nie dotrą do stron przez proxy. Ustaw `plugin-web-url` na adres prowadzący bezpośrednio do tego serwera lub na serwer WWW, który przekazuje do niego żądania.
- **Bezpieczeństwo:** Wtyczka z uprawnieniem `web` wybiera program na tym komputerze, do którego odwiedzający uzyskują dostęp. Przy `require-trusted-plugins=true` uprawnienie to otrzymują tylko wtyczki z listy `trusted-plugins` i te, którym je przyznasz.
- **Obciążenie:** Strony mają własny wątek, więc odwiedzający nie spowalniają gry, ale korzystają z tego samego łącza co serwer. Wszystkie strony łącznie mogą mieć najwyżej 1000 połączeń i 64 MiB pamięci na dane czekające na wysłanie. W systemach Linux i macOS każde połączenie zajmuje dwa deskryptory plików. Calcite podnosi dla nich własny limit, ale jeśli `ulimit -Hn` wynosi mniej niż 2512, połączeń zmieści się mniej.
- **Restarty:** Gdy `crash-keep-players` jest włączone, w systemach Linux i macOS strony działają dalej podczas awarii i restartu na gorąco. W przeciwnym razie otwarte strony tracą połączenie i przeglądarki muszą połączyć się ponownie.
- **Windows:** Długi tick może wstrzymać strony na porcie gry. Przy użyciu `plugin-web-bind` to się nie zdarza.

### Agenci AI {#ai-agents}

Po ustawieniu `agent-tools=true` agenci AI, tacy jak Claude Code i Codex, mogą korzystać z serwera przez MCP, każdy z własnym kluczem. Domyślnie ta funkcja jest wyłączona.

1. Ustaw `agent-tools=true` i uruchom serwer ponownie. W logu zobaczysz adres dla agentów: `http://localhost:25585/mcp` lub z portem z `management-server-port`, jeśli go ustawisz.
2. Wpisz w konsoli `agents add <name> <level>`. Klucz zostanie zapisany w pliku `agents/<name>.key`.
3. Podaj agentowi adres oraz klucz jako bearer token: `Authorization: Bearer <key>`.

Poziom to `look`, `play` lub `full`. Każdy ma też narzędzia poprzednich poziomów.

- **`look`** pokazuje stan serwera i graczy online, czasy ticków, pamięć i obciążenie przez każdą wtyczkę, log i ustawienia oraz bloki, byty i mapę wybranego obszaru. Niczego nie zmienia.
- **`play`** ma też własnego gracza o nazwie `AI-<name>`, który dołącza, rozgląda się, chodzi, pisze na czacie, niszczy i stawia bloki, używa przedmiotów, walczy, otwiera pojemniki i wytwarza przedmioty. Nie potrzebuje konta Minecraft i nie jest sprawdzany na białej liście, ale możesz go wyrzucić i zbanować. Nie zajmuje miejsca żadnemu graczowi i nie trzeba czekać, aż zaśnie. Naraz gra najwyżej 8. Każdy agent ma jednego gracza, więc aby mieć drugiego, dodaj kolejnego agenta. Wychodzi, gdy agent nie używa go przez 10 minut oraz gdy serwer uruchamia się ponownie lub wraca do momentu. Gracz nie widzi przez ściany, ale narzędzia poziomu `look` już tak.
- **`full`** wykonuje polecenia tak jak konsola, zmienia ustawienia i uruchamia ticki. Daj go tylko agentowi, któremu powierzysz konsolę. Operatorzy widzą, co robią jego polecenia. Agent nie może używać `/agents`. Tak jak przez RCON, może aktualizować Calcite i zmieniać wtyczki tylko z `restart-into-from-rcon=true`. Może też [zapisać moment](#moments) serwera i do niego wrócić.
- **Wtyczki:** Z poziomem `full` agent może też pisać wtyczki w Calx, budować je i umieszczać na serwerze. Wymaga to [Calx](https://calxlang.com) na komputerze serwera. Wtyczka może zmienić w grze wszystko, więc dawaj `full` tylko agentowi, któremu powierzysz cały serwer. Wtyczki agentów działają jako WebAssembly w piaskownicy, a ich kod źródłowy jest w `agents/plugins/`. Nowa wtyczka uruchamia się przy następnym restarcie. Te narzędzia nie ruszają pozostałych wtyczek. Nie wymaga to `restart-into-from-rcon`.

- **Kto może się połączyć:** Tylko programy na tym komputerze. Aby dopuścić inne, ustaw `management-server-host` na adres, do którego mają dostęp, a `management-server-tls-keystore` na swój certyfikat. Bez TLS agenci nie połączą się pod tym adresem.
- **Przy włączonym serwerze zarządzania:** Agenci używają jego adresu i portu. Ustaw `management-server-port`, bo 0 oznacza nowy port przy każdym uruchomieniu.
- **Log:** Działania każdego agenta są zapisywane w `logs/agents/<name>.log`.
- **Dane poufne:** Agenci nigdy nie widzą haseł ani kluczy. Tekst napisany przez graczy jest odpowiednio oznaczony, więc agent odróżni go od Twojego. Resztę logu i ustawień widzą, na przykład adresy IP graczy i ziarno świata.
- **Usuwanie:** `agents remove <name>`. Klucz natychmiast przestaje działać.

### Momenty {#moments}

`/moment save <name>` zapisuje cały serwer w obecnym stanie: wszystkie wymiary, graczy i to, co przechowują wtyczki. `/moment back <name>` przywraca serwer do tego stanu, a gracze pozostają połączeni i widzą ekran ładowania. Służy to do wypróbowania czegoś i cofnięcia zmian. Wymaga uprawnień poziomu 4 lub konsoli.

- **Po powrocie:** Gra jest zamrożona do `/tick unfreeze`. Aby ruszyła od razu, użyj `/moment back <name> run`.
- **Co zostaje bez zmian:** Calcite, wtyczki i ich `config.toml`, ustawienia, operatorzy, biała lista, bany i agenci.
- **Cofnięcie powrotu:** Serwer sprzed powrotu zostaje jako moment `before-going-back`. Następny powrót go zastępuje.
- **Czego nie da się cofnąć:** Tego, co wtyczka zrobiła przez sieć, oraz plików, które natywna wtyczka przechowuje sama. `save_moment` i `list_moments` mówią agentowi, które wtyczki mogły to zrobić.
- **Co zaczyna się od nowa:** Cel moba, otwarta skrzynia lub do połowy zniszczony blok, tak jak po ponownym uruchomieniu.
- **Miejsce:** Momenty są w folderze `moments`, najwyżej 10, a do tego `before-going-back`. Niezmienione pliki są między nimi współdzielone, jeśli dysk to umożliwia. Musi zostać 1 GB wolnego miejsca.
- **Kiedy serwer odmawia:** Świat serwera przechowuje wtyczka magazynu, dane wejściowe są nagrywane, na dysku jest za mało miejsca albo folder do przeniesienia zawiera dowiązanie lub jest osobnym dyskiem. Powrót jest też niemożliwy, gdy moment pochodzi z innego świata lub innej wersji Minecrafta albo brakuje wtyczki, która wygenerowała jego teren.
- **W systemie Windows oraz z `hot-restart=false`:** Serwer zatrzymuje się i uruchamia ponownie, aby wrócić, więc gracze muszą dołączyć jeszcze raz. Z `crash-guard=false` nie jest to możliwe.

Momenty nie są kopiami zapasowymi, bo znajdują się na tym samym dysku co świat.

### Katalog wtyczek {#the-plugin-directory}

Polecenie `update --plugins` pobiera z katalogu wtyczek podpisaną listę kluczy i podpisany indeks. Aktualizuje zainstalowane pakiety `.calcite` ujęte w indeksie do nowszych zatwierdzonych wydań, nawet jeśli sam serwer jest już aktualny. Przed instalacją sprawdza, czy identyfikator, wersja i suma kontrolna SHA-256 dokładnie odpowiadają zatwierdzonemu wydaniu. Nawet `--force` nie pozwala pominąć tej kontroli. Jeśli zainstalowane wydanie zostało w międzyczasie wycofane z katalogu, serwer informuje o tym i pozostawia je na miejscu. Działające wtyczki wczytuje ponownie w trakcie pracy, o ile to możliwe. W przeciwnym razie dotychczasowa wersja działa do następnego restartu. Serwer sam uruchamia się ponownie tylko wtedy, gdy aktualizacja obejmuje również Calcite. Zaplanowane aktualizacje nigdy nie instalują wtyczek. Polecenie [`/plugin`](installing-plugins.md) instaluje wtyczki wyłącznie z oficjalnego katalogu.

Katalog wybierzesz za pomocą trzech ustawień w `calcite.properties`.

| Ustawienie | Domyślnie | Działanie |
| --- | --- | --- |
| `plugin-directory-url` | `https://plugins.calcitemc.com/` | Adres, z którego serwer pobiera `keys.json`, `index.json` i `blobs/`. Musi zaczynać się od `https://` i kończyć znakiem `/`. Tylko na tym samym komputerze możesz użyć `http://` |
| `plugin-directory-id` | `official` | Identyfikator podany w podpisach katalogu |
| `plugin-directory-root-keys` | puste | Klucze główne katalogu innego niż oficjalny. Dla każdego klucza podaj identyfikator, spację i klucz publiczny w postaci 64 cyfr szesnastkowych z małymi literami. Wpisy oddziel przecinkami |

W przypadku oficjalnego katalogu `official` Calcite ufa wyłącznie wbudowanym kluczom głównym. Nie możesz dodać do nich kolejnego klucza w ustawieniach. Jeśli podasz własne klucze główne dla tego katalogu, `update --plugins` przerwie działanie. Jeśli zmienisz adres, Calcite potraktuje go jako adres kopii lustrzanej i sprawdzi ją za pomocą tych samych wbudowanych kluczy.

Własny katalog wymaga odrębnego identyfikatora, adresu i co najmniej jednego klucza głównego. Polecenie `calx src/directory/keys.calx public ROOT.pem` wyświetla publiczną część klucza głównego. Serwer odrzuca identyfikatory różniące się od `official` jedynie wielkością liter, np. `Official`.

Błędne ustawienia katalogu nie blokują startu serwera. Przy uruchomieniu serwer zapisuje przyczynę błędu w dzienniku. Dopóki nie poprawisz ustawień, polecenie `update --plugins` zakończy się z tym samym komunikatem i nie zaktualizuje Calcite. Informacje zebrane o każdym katalogu serwer przechowuje według jego identyfikatora w folderze `plugin-directory/` obok folderu świata.

#### Podpisywanie statycznego katalogu {#signing-a-static-directory}

Własny katalog możesz udostępnić jako zwykłe pliki na hostingu statycznym. Przygotujesz je z folderu pakietów `.calcite` i podpiszesz poleceniem `keys.calx sign-index`.

1. Utwórz klucze. Polecenie `calx src/directory/keys.calx dev --dir DIR` tworzy w `DIR` tymczasowy zestaw do testów złożony z klucza głównego, klucza online i listy kluczy. Wyświetla też identyfikator katalogu (`dev`) oraz klucz główny do wpisania w `plugin-directory-root-keys`. Na potrzeby docelowego katalogu utwórz oba klucze za pomocą `keys.calx new`, przechowuj klucz główny poza siecią i podpisz listę kluczy za pomocą `keys.calx sign-keys`. Opis opcji znajdziesz na początku pliku `src/directory/keys.calx`.
2. Podpisz indeks poniższym poleceniem.

   ```sh
   calx src/directory/keys.calx sign-index --online ONLINE.pem --online-id ID --keys keys.json \
       --directory ID --bundles BUNDLES --state STATE --out OUT
   ```

   Narzędzie sprawdza każdy nowy pakiet z `BUNDLES` tak samo jak oficjalny katalog przy przyjmowaniu plików, a następnie dodaje go do indeksu. W `OUT` zapisuje `keys.json`, `index.json` i `blobs/`.
3. Prześlij zawartość `OUT` bez zmian na serwer. W `plugin-directory-url` wpisz adres katalogu, w `plugin-directory-id` jego identyfikator, a w `plugin-directory-root-keys` klucz główny.

Zachowaj `STATE` i nie udostępniaj go na serwerze WWW. Każdy indeks otrzymuje kolejny numer po ostatnim podpisanym indeksie. Calcite odrzuca starsze indeksy oraz inne indeksy o tym samym numerze. Jeśli utracisz `STATE`, podpisz kluczem głównym nową listę kluczy, ustawiając `--index-floor` na wartość wyższą niż numer ostatniego indeksu. Indeks jest ważny przez 7 dni. Opcją `--days` możesz skrócić ten okres. Indeks traci ważność najpóźniej z chwilą wygaśnięcia klucza online wskazaną na liście kluczy. Pamiętaj, aby podpisać go ponownie, zanim straci ważność. Nowe pakiety trafiają do indeksu w kolejności nazw plików. Za najnowsze wydanie danej wtyczki Calcite uznaje ostatni wpis dotyczący tej wtyczki. Po usunięciu pakietu z `BUNDLES` wydanie pozostaje w indeksie, dopóki nie wycofasz go na stałe opcją `--withdraw SHA256`. Opcja `--reason TEXT` zapisuje w `STATE` powód wycofania przy każdym wycofanym wydaniu. Polecenie `sign-index` niczego nie zapisze w `OUT`, jeśli któryś pakiet zostanie odrzucony lub figuruje w tamtejszym indeksie jako wycofany, lista kluczy jest starsza od zapisanej tam listy, numer nowego indeksu byłby niższy od dotychczasowego lub mu równy albo w `OUT` znajdują się pliki spoza katalogu wtyczek.

### Przenoszenie plików wtyczek {#migrating-plugin-files}

Jeśli aktualizujesz Calcite z wersji, w której API plików wtyczek korzystało bezpośrednio z `plugins/<id>/`, musisz samodzielnie przenieść istniejące pliki.

1. Zatrzymaj serwer i utwórz kopię zapasową folderu `plugins/`.
2. Przenieś do `plugins/<id>/files/` tylko pliki danych, z których wtyczka korzysta przez API plików. Pozostaw na miejscu manifesty (`plugin.toml`), pliki binarne, konfigurację (`config.toml`) i bazy danych SQLite (`plugin.sqlite`).
3. Zachowaj wszystkie ścieżki względne. Na przykład utwórz w razie potrzeby folder `plugins/maps/files/tiles/` i przenieś plik z `plugins/maps/tiles/spawn.json` do `plugins/maps/files/tiles/spawn.json`. Jeśli plik docelowy już istnieje, nie nadpisuj go. Przed ponownym uruchomieniem serwera porównaj obie kopie i rozstrzygnij, które zmiany zachować.
