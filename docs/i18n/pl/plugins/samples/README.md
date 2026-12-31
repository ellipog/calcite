---
title: Przykładowe wtyczki
description: Jak za pomocą SDK skompilować wtyczki Homes, Chat filter, Teleport requests, Zombie heart, Supply drops i Keeper.
---

# Przykładowe wtyczki

Za pomocą SDK możesz skompilować każdą z tych sześciu wtyczek do postaci biblioteki natywnej lub modułu WebAssembly. Calcite sprawdza obie wersje na serwerze testowym. Opis użytych atrybutów i wywołań znajdziesz w [dokumentacji API hosta wtyczek](../api/HOST_API.md) i powiązanych poradnikach.

| Wtyczka | Co pokazuje | Plik |
| --- | --- | --- |
| Homes | Polecenia, trwały zapis danych poszczególnych graczy i teleportacja | [`homes/homes.calx`](../../../../../plugins/samples/homes/homes.calx) |
| Chat filter | Obsługa zdarzeń, która pozwala anulować lub zmieniać działania, oraz przetwarzanie tekstu | [`chatfilter/chatfilter.calx`](../../../../../plugins/samples/chatfilter/chatfilter.calx) |
| Zombie heart (własny łup z moba) | Zdarzenia dotyczące bytów i łupów oraz tworzenie przedmiotu | [`zombieheart/zombieheart.calx`](../../../../../plugins/samples/zombieheart/zombieheart.calx) |
| Teleport requests (teleportacja między regionami) | Wiadomości między instancjami regionalnymi i przekazywanie gracza do innego regionu | [`tpa/tpa.calx`](../../../../../plugins/samples/tpa/tpa.calx) |
| Supply drops (cykliczne zdarzenie w świecie) | Planowanie zadań, instancja globalna i wysyłanie wiadomości do wszystkich regionów | [`supplydrop/supplydrop.calx`](../../../../../plugins/samples/supplydrop/supplydrop.calx) |
| Keeper (ochrona, rejestrowanie zmian i edycja) | Ochrona obszarów, dziennik zmian, kolejkowanie zmian w świecie i ich cofanie | [`keeper/keeper.calx`](../../../../../plugins/samples/keeper/keeper.calx) |

Domyślnie wtyczka otrzymuje uprawnienia, o które prosi w manifeście. W poniższych przykładach musisz je przyznać ręcznie tylko przy ustawieniu `require-trusted-plugins=true`. Zobacz [Uprawnienia wtyczek i budżety czasu](../../docs/plugins/capabilities-and-budgets.md).

Do kompilacji wtyczki Homes służy SDK. Jej manifest znajdziesz w pliku [`homes/homes.toml`](../../../../../plugins/samples/homes/homes.toml), a definicję pakietu w [`homes/calx.toml`](../../../../../plugins/samples/homes/calx.toml).

Wtyczka Chat filter korzysta z plików [`chatfilter/chatfilter.toml`](../../../../../plugins/samples/chatfilter/chatfilter.toml) i [`chatfilter/calx.toml`](../../../../../plugins/samples/chatfilter/calx.toml). Skompiluj ją w katalogu `chatfilter/` poleceniem `calx build --plugin chatfilter.calx` lub `calx build --target wasm32 chatfilter.calx`. Zainstaluj plik binarny obok pliku `chatfilter.toml`. Następnie ustaw `words`, `action` (`mask`, `block` lub `strike`), `strikes_to_mute` i `mute_minutes` w pliku `plugins/chatfilter/config.toml`. Domyślnie lista słów jest pusta. Maskowanie zmienia tylko to, co widzą odbiorcy. Podpisany tekst wiadomości dociera do nich bez zmian. Operatorzy mogą używać poleceń `/chatfilter mute <player> [minutes]` i `/chatfilter unmute <player>`.

## Prośby o teleportację {#teleport-requests}

Poleceniem `/tpa <player>` poprosisz innego gracza o zgodę na teleportację do niego. Gracz może kliknąć „Accept” lub „Deny” albo użyć polecenia `/tpaccept [player]` lub `/tpdeny [player]`. Bez nazwy gracza oba polecenia dotyczą najnowszej oczekującej prośby. Wszystkie trzy polecenia wymagają uprawnienia `tpa.use`. Czas ważności prośby określa `expire_ticks` (domyślnie 1200 ticków serwera, czyli około 60 sekund). Miejsce docelowe to pozycja drugiego gracza w chwili, gdy dotrze do ciebie jego zgoda. Jeśli którykolwiek z graczy opuścił serwer, do teleportacji nie dojdzie.

[Manifest](../../../../../plugins/samples/tpa/tpa.toml) · [`calx.toml`](../../../../../plugins/samples/tpa/calx.toml)

Dzięki wtyczce Zombie heart z zombie zabitego przez gracza może wypaść jadalny czerwony barwnik. Szansa na to rośnie, jeśli w chwili śmierci zombie gracz trzyma broń z zaklęciem Grabież. W katalogu `zombieheart/` skompiluj wtyczkę poleceniem `calx build --plugin zombieheart.calx` lub `calx build --target wasm32 zombieheart.calx`, a następnie zainstaluj plik binarny obok pliku [`zombieheart.toml`](../../../../../plugins/samples/zombieheart/zombieheart.toml). Wtyczka wymaga uprawnienia `registries`. Ustaw `chance`, `looting_bonus` i `heal` w pliku `plugins/zombieheart/config.toml`.

Wtyczka Supply drops umieszcza skrzynie z łupami w pobliżu graczy obecnych na serwerze. Po upływie wyznaczonego czasu usuwa skrzynie, których nikt nie otworzył. W katalogu `supplydrop/` skompiluj wtyczkę poleceniem `calx build --plugin supplydrop.calx` lub `calx build --target wasm32 supplydrop.calx`. [Spakuj skompilowaną wtyczkę](../../docs/plugins/packaging.md) z plikiem [`supplydrop.toml`](../../../../../plugins/samples/supplydrop/supplydrop.toml) pod nazwą `plugin.toml`. Do pakietu natywnego dołącz dostarczony katalog `data/`. W obu środowiskach wykonawczych możesz też skopiować go do `plugins/supplydrop/data/`. Przy ustawieniu `require-trusted-plugins=true` serwer ładuje katalog `data/` z pakietu tylko wtedy, gdy wtyczka jest na liście `trusted-plugins`. Podaj `every` i `lifetime` w tickach, minimalną liczbę graczy w `min_players`, promień `radius` w blokach oraz identyfikator tabeli łupów w `loot`. Ustawienia te znajdziesz w pliku `plugins/supplydrop/config.toml`. Jeśli wybrana kolumna bloków jest niedostępna, wtyczka próbuje umieścić skrzynię w kolumnie gracza. Po upływie czasu ważności skrzynia pozostaje na miejscu, dopóki któryś z graczy nie znajdzie się w regionie, który może ją usunąć.

## Keeper {#keeper}

Wtyczka Keeper używa `world_guards_set` do ochrony jednego obszaru w kształcie prostopadłościanu. Jego granice określasz w konfiguracji. Za pomocą `world_changes_watch` i `world_changes_read` wtyczka zapisuje w dzienniku serwera każdą zmianę bloku w tym świecie, wraz z zawartością pojemników i bytów blokowych. Dodaje też do kolejki operację `world_edit` zmieniającą jeden blok. Polecenie `/keeper undo` cofa tę zmianę na podstawie zapisanych wpisów. W katalogu `keeper/` skompiluj wtyczkę poleceniem `calx build --plugin keeper.calx` lub `calx build --target wasm32 keeper.calx`, zainstaluj plik binarny obok pliku [`keeper.toml`](../../../../../plugins/samples/keeper/keeper.toml) i określ granice obszaru w pliku `plugins/keeper/config.toml`. Przyznaj wtyczce uprawnienia `action_audit` i `world_write` w sekcji `[plugins.keeper]` pliku `plugins/capabilities.toml`, jeśli używasz ustawienia `require-trusted-plugins=true`. Polecenia wtyczki wymagają uprawnienia `keeper.admin`. W pliku [`keeper/README.md`](../../../../../plugins/samples/keeper/README.md) znajdziesz opis chronionego obszaru i wpisu w dzienniku oraz informacje o tym, które działania wtyczka blokuje, a na które pozwala.

## Odnośniki do paczek zasobów {#pack-links}

Wtyczka Pack links publikuje paczki zasobów i udostępnia graczom odnośniki do nich. Polecenie `/pack` wyświetla listę paczek. Kliknięcie nazwy paczki rozpoczyna pobieranie w przeglądarce. Polecenie wymaga uprawnienia `packlink.use`.

Skompiluj [`packlink.calx`](../../../../../plugins/samples/packlink/packlink.calx) w katalogu `packlink/` poleceniem `calx build --plugin packlink.calx` lub `calx build --target wasm32 packlink.calx`. Zainstaluj plik binarny obok pliku [`packlink.toml`](../../../../../plugins/samples/packlink/packlink.toml). Umieść gotowe archiwa ZIP lub katalogi z plikiem `pack.mcmeta` w `plugins/packlink/files/` i wpisz ich nazwy w pliku `plugins/packlink/config.toml`, np. `packs = ["blocks.zip", "sounds"]`. Gracze pobierają paczki przez ten sam port, przez który łączą się z grą. Zobacz [Paczki zasobów](../../docs/plugins/resource-packs.md).

## Odnośnik do strony {#web-link}

Wtyczka Web link udostępnia strony programu działającego na tym komputerze pod adresem, przez który gracze dołączają do gry, i podaje graczom odnośnik do nich. Polecenie `/web` wyświetla odnośnik, a kliknięcie otwiera go w przeglądarce. Polecenie wymaga uprawnienia `weblink.use`.

Skompiluj [`weblink.calx`](../../../../../plugins/samples/weblink/weblink.calx) w katalogu `weblink/` poleceniem `calx build --plugin weblink.calx` lub `calx build --target wasm32 weblink.calx`. Zainstaluj plik binarny obok pliku [`weblink.toml`](../../../../../plugins/samples/weblink/weblink.toml). W pliku `plugins/weblink/config.toml` ustaw ścieżkę `path`, np. `"/"`, i adres programu `address`, np. `"127.0.0.1:8000"`. Przy `require-trusted-plugins=true` wtyczka wymaga przyznania uprawnienia `web`. Zobacz [Strony internetowe](../../docs/plugins/web-pages.md).

## Servers {#servers}

Wtyczka Servers przenosi graczy między serwerami [sieci](../../docs/guide/network.md). Na ekranie Esc pojawia się przycisk z listą pozostałych serwerów, `/server` pokazuje tę samą listę, a `/server <id>` przenosi od razu na wybrany. Polecenia wymagają uprawnienia `servers.use`.

Skompiluj [`servers.calx`](../../../../../plugins/samples/servers/servers.calx) w katalogu `servers/` poleceniem `calx build --plugin servers.calx` lub `calx build --target wasm32 servers.calx`. Umieść plik binarny i [`servers.toml`](../../../../../plugins/samples/servers/servers.toml) w `plugins/` sieci, obok `network.toml`: stamtąd trafią na wszystkie serwery. W `plugins/servers/config.toml` ustawienia `button`, `title` i `icon` określają teksty i ikonę przy nich, `icons` przypisuje serwerom ikony, np. `["survival=iron_sword"]`, a `hidden` pomija serwery na liście. Przy `require-trusted-plugins=true` wtyczka potrzebuje zgody na `player_admin` i `virtual`.

## Przykład obsługi klienta z modem {#modded-client-showcase}

Skompiluj [`modded_showcase.calx`](../../../../../plugins/samples/modded_showcase/modded_showcase.calx) w katalogu `modded_showcase/` poleceniem `calx build --plugin modded_showcase.calx` lub `calx build --target wasm32 modded_showcase.calx`. Zainstaluj plik binarny obok pliku [`modded_showcase.toml`](../../../../../plugins/samples/modded_showcase/modded_showcase.toml). Przyznaj wtyczce uprawnienia `registries` i `modded_clients` w sekcji `[plugins.modded_showcase]` pliku `plugins/capabilities.toml`.

Użyj serwera testowego. Klient, który nie zgłosi kanału `modded_showcase:version` w `minecraft:register` przed odpowiedzią na pakiet „Select Known Packs”, nie dołączy do gry. Serwer synchronizuje typ obrażeń `modded_showcase:resonance` i wysyła jednobajtowe zapytanie o wersję (`1`) na kanale `modded_showcase:version`. Klient sprawdza wpis w rejestrze i na tym samym kanale odsyła jeden bajt z numerem obsługiwanej wersji. Tylko wersja `1` pozwala zakończyć konfigurację. Test TCP symuluje takiego klienta. Do przykładu nie dołączono moda dla klienta Fabric ani NeoForge.

## Przykład użycia instancji live {#live-showcase}

Wtyczka [`live_showcase.calx`](../../../../../plugins/samples/live_showcase/live_showcase.calx) dodaje miernik obsługiwany przez [instancję live](../../docs/plugins/live-instance.md). Gdy użyjesz miernika, jego wskazanie i wskazania wszystkich połączonych z nim mierników wzrosną o jeden. Po 15 wartość wraca do 0. Mierniki świecą i co sekundę zmniejszają wskazanie o jeden. Wartość można odczytać komparatorem. Wskazania są zapisywane w bytach blokowych mierników. Aby otrzymać miernik, użyj polecenia `/give @s live_showcase:gauge`.

W katalogu `live_showcase/` skompiluj wtyczkę poleceniem `calx build --plugin --release live_showcase.calx`. Działa ona wyłącznie w trybie natywnym. Zainstaluj bibliotekę obok pliku [`live_showcase.toml`](../../../../../plugins/samples/live_showcase/live_showcase.toml) i skopiuj katalog `data/` do `plugins/live_showcase/data/`, aby udostępnić tabelę łupów wtyczki. Przy ustawieniu `require-trusted-plugins=true` wtyczka wymaga uprawnień `live` i `registries`.

## Przykłady generowania świata, sztucznej inteligencji mobów i walki {#world-generation-and-mob-aicombat-showcases}

- [Generowanie świata](../../../../../plugins/samples/worldgen_showcase/README.md) pokazuje, jak zastąpić teren świata podstawowego granitowymi grzbietami z żyłami diorytu, których przebieg zależy od ziarna świata.
- [Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md) pokazuje, jak wygenerować cały świat podstawowy z zerodowanymi górami, jaskiniami, biomami i wioskami.
- [Sztuczna inteligencja mobów i walka](../../../../../plugins/samples/mob_ai_showcase/README.md) pokazuje, jak sprawić, by zombie polowały na świnie i otrzymywały o połowę mniej obrażeń.

## Wnioski z pierwszych projektów {#what-the-drafts-found}

Gdy powstawały pierwsze szkice pięciu przykładów, nie było jeszcze kompilatora ani hosta. Użyto w nich wstępnej propozycji składni języka Calx (`P0.1`). Poniżej znajdziesz wnioski projektowe z tego etapu. Nazwy i składnia pochodzą z tych szkiców i mogą różnić się od używanych w SDK. Podjęte na tej podstawie decyzje opisano w [`../../docs/decisions.md`](../../../../decisions.md).

1. **Regiony nie przechowują stanu wtyczek (D42).** Regiony dzielą się i łączą (D22). Gdyby stan był przypisany do regionu, wtyczka musiałaby go za każdym razem odpowiednio dzielić i łączyć. Żaden z pięciu przykładów tego nie wymagał. Stan można powiązać z graczami, chunkami i bytami, a wtedy przenosi się razem z nimi. Można go też przechowywać w instancji globalnej lub w konfiguracji. Wartości wyliczone na podstawie konfiguracji są udostępniane tylko do odczytu.
2. **Widoki i uchwyty (D43).** `Player`, `Region`, dane chunków i inne aktywne obiekty to *widoki*. Są to referencje, których nie można zapisać, przechwycić w domknięciu ani przesłać. Zachowują ważność tylko w funkcji obsługi, która je otrzymała. Dzięki temu kompilator może sprawdzić, czy kod przestrzega granic regionów. `PlayerRef` i inne uchwyty (D24) można zapisywać i przesyłać. Widok obiektu uzyskasz z uchwytu tylko w regionie, w którym znajduje się obiekt. W kodzie wtyczki nie musisz określać czasu życia referencji.
3. **Domknięcia wykonywane później przechwytują tylko wartości, które można przesłać.** Zanim rozpocznie się zadanie lub wywołanie zwrotne, gracz może już być w innym regionie. Dlatego kod otrzymuje nowy widok gracza (`p.after(...) |p| { ... }`), zamiast przechwytywać poprzedni. Kompilator sprawdza przechwytywane wartości.
4. **Host dostarcza liczby losowe i wskazania zegara (D44).** Każda wtyczka ma własny strumień liczb losowych w każdym regionie i osobny w instancji globalnej. Nie korzysta ze strumienia serwera Vanilla, więc jej instalacja nie wpływa na wynik kolejnego losowania w grze. Funkcja `server.now()` zwraca czas rzeczywisty odczytany raz na początku ticka i zapisany w dzienniku danych wejściowych. Dzięki temu przy odtwarzaniu nagrania wyniki są takie same (D21).
5. **Filtr czatu maskuje tekst (D45).** Zmiana treści podpisanej wiadomości na czacie unieważnia jej podpis. Filtr zaznacza więc fragmenty tekstu za pomocą maski filtrowania z wersji Vanilla. Klient wyświetla te fragmenty jako `####`. Host przelicza zakresy bajtów UTF-8 na pozycje w UTF-16 używane przez protokół.
6. **Wiadomości mają ściśle określone zasady dostarczania (D46, D50).** Adresat przetwarza wiadomość przy najbliższym uruchomieniu. Jeśli podczas obsługi pakietów region wyśle wiadomość do `global`, instancja globalna obsłuży ją jeszcze w tym samym ticku. Wiadomość od instancji globalnej do regionu zostanie obsłużona w fazie aktualizacji świata tego regionu w tym samym ticku. Wiadomości między regionami trafiają do adresatów w następnym ticku. Wiadomość do gracza podąża za nim niezależnie od jego położenia. Jeśli gracza nie ma na serwerze, wiadomość przepada, chyba że ustawiono `offline: keep`. Wtedy czeka, aż gracz dołączy. Wiadomość wysłana pod konkretne współrzędne trafia do regionu, do którego należy dany chunk w chwili doręczenia. Jeśli chunk nie jest załadowany, nadawca może wybrać `load: true` (załaduj chunk i dostarcz wiadomość) lub `load: false` (poczekaj z doręczeniem do następnego załadowania chunka).
7. **Zdarzenia zawierają migawki danych z innych regionów.** Zombie może zginąć od strzały wystrzelonej z innego regionu. Dlatego zdarzenie `EntityDeath` zawiera uchwyt `PlayerRef` gracza, który zabił zombie, oraz kopię jego broni. Funkcja obsługująca zdarzenie nie musi odczytywać danych z innego regionu.
8. **Serwer rozpatruje żądania teleportacji w punkcie synchronizacji regionów w każdym ticku.** Funkcje `p.teleport(location)` i `p.teleport_to(player_ref)` w razie potrzeby przekazują gracza do innego regionu lub wymiaru, najpierw ładując potrzebne chunki. Funkcja `teleport_to` korzysta z pozycji celu w chwili synchronizacji. Informacja o niepowodzeniu trafia do funkcji zwrotnej w regionie gracza.
9. **Każdy region ma dostęp do spisu graczy.** Na początku każdego ticka serwer zapisuje w stałej kolejności nazwy graczy, ich uchwyty, światy i pozycje. Polecenia korzystają ze spisu, aby ustalić, których graczy wskazują argumenty. Instancja globalna używa go do wybierania graczy.
10. **Rzadsze zdarzenia zmniejszają koszt ich obsługi.** Zdarzenie `PlayerMoveBlock` występuje dopiero wtedy, gdy gracz wejdzie na inny blok. Na innych serwerach to właśnie obsługa ruchu graczy jest najczęstszym źródłem opóźnień powodowanych przez wtyczki.
11. **Atrybuty wymagają mechanizmu generowania kodu w języku Calx.** Niemal wszystkie użyte tu funkcje API hosta mają postać atrybutów (`@command`, `@save`, `@message` i innych). Aby uniknąć wbudowywania API hosta w kompilator, biblioteki musiały mieć możliwość definiowania atrybutów generujących kod podczas kompilacji. Calx już to umożliwia. W ten sposób zdefiniowano atrybuty SDK.
12. **Przegląd systemów globalnych pod kątem zgodności z wersją Vanilla (`P0.4`).** Selektory bytów (`@a[distance=..10]`, `@p`) i argumenty określające nazwy graczy muszą uwzględniać graczy ze wszystkich regionów. Wiadomość rozgłoszeniowa musi dotrzeć do wszystkich regionów w tym samym ticku.
