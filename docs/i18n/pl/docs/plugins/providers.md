---
title: Dostawcy
description: Jak wtyczka przejmuje obsługę wybranego systemu gry, np. sprawdzania uprawnień lub generowania terenu w określonym wymiarze.
---

# Dostawcy

Dostawca odpowiada za system gry, którego obsługę może przejąć wtyczka, np. za sprawdzanie uprawnień, generowanie terenu czy sztuczną inteligencję mobów. Wtyczka rejestruje się jako dostawca za pomocą funkcji oznaczonej `@override`. Serwer wywołuje tę funkcję przy każdej operacji systemu, przekazuje identyfikator operacji i dane wejściowe w postaci bajtów, a następnie korzysta ze zwróconych bajtów.

```calx
import calcite.{RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "ranks")
pub struct Ranks {
    check: Check
}

// Builders may use builders.* nodes and nobody may use /gamemode. Every other
// node keeps its default.
@override("permissions", replace: true)
pub fn check(_ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> {
    if op != 0 or input.len() < 8 { return [2] }
    let node = String.from_utf8(input[8..]) else return [2]
    if node.starts_with("builders.") { return [1] }
    if node == "minecraft.command.gamemode" { return [0] }
    return [2]
}
```

Atrybutem `@override("name", target:, replace:, priority:, ops:, stages:)` oznacz funkcję o sygnaturze `fn(ctx, op: u32, input: List<u8>) -> List<u8>`. Funkcja może też zgłosić błąd `AbiError`. Parametr `op` to identyfikator operacji z poniższej tabeli, a `input` to pozostałe dane wejściowe. Parametr `target` wskazuje, czego dotyczy rejestracja, np. `minecraft:overworld`. Domyślna wartość `*` oznacza wszystko. Ustawienie `replace: true` zastępuje system. Bez niego wtyczka rejestruje funkcję opakowującą, która działa przed systemem i przekazuje każdą operację dalej za pomocą `provider_call_next`. Dostawcy `"permissions"` i `"auth"` nie obsługują funkcji opakowujących, a `"worldgen"` dopuszcza je tylko na etapach generowania chunka wskazanych w `stages:`. Szczegóły znajdziesz w sekcji [Generowanie świata](worldgen.md). Próba rejestracji niedozwolonej funkcji opakowującej kończy się błędem i wtyczka się nie ładuje. Za pomocą `ops:` możesz ograniczyć rejestrację dla `"combat"`, `"block_rules"`, `"fluid_rules"`, `"loot"`, `"pathfinding"`, `"spawning"` lub `"trades"` do wybranych operacji. Zobacz sekcję [Walka](#combat).

Rejestracja dostawcy wymaga uprawnienia `providers`. Jeśli obowiązuje ustawienie `require-trusted-plugins=true`, operator musi oznaczyć wtyczkę jako zaufaną lub przyznać jej to uprawnienie.

```toml
# plugins/capabilities.toml
[plugins.ranks]
grant = ["providers"]
```

## Która wtyczka ma pierwszeństwo? {#who-wins}

Jeśli kilka wtyczek rejestruje się do obsługi tego samego systemu dla tego samego celu, pierwszeństwo ma wtyczka o najwyższej wartości `priority`. Przy remisie wygrywa ta, która załadowała się jako pierwsza. Dla `"permissions"`, `"worldgen"`, `"mob_ai"`, `"combat"` i `"block_rules"` operator może wskazać konkretną wtyczkę w pliku `plugins/overrides.toml`.

```toml
permissions = "ranks"

[worldgen]
"*" = "terrain"
"minecraft:overworld" = "alpine"
```

Przypisanie do konkretnego wymiaru ma pierwszeństwo przed przypisaniem do `*`. Jeśli wskazana wtyczka nie zarejestrowała się do obsługi danego celu, serwer odnotuje to w dzienniku i zignoruje przypisanie. Jest jeden wyjątek. Jeśli `permissions` zawiera poprawny identyfikator, ale żadna wtyczka nie przejmuje obsługi uprawnień, Calcite stosuje te same ograniczenia co po wyłączeniu dostawcy. Jeśli zdarzy się to przy uruchamianiu serwera, Calcite zapisze ostrzeżenie w dzienniku. Po poprawieniu przypisania uruchom serwer ponownie. Jeśli zgłoszą się inne wtyczki, o wyborze nadal decyduje priorytet. Calcite sprawdza ten wpis przy starcie i wtedy, gdy ponownie wczytywana wtyczka przejmuje, zachowuje lub oddaje tę funkcję.

Rejestracja `"worldgen"`, która zastąpiła już część chunków świata, ma pierwszeństwo przed rejestracją o wyższym priorytecie. Jeśli `plugins/overrides.toml` wybiera tam inną wtyczkę, serwer nie uruchomi się, dopóki lista generatorów tego świata nie zostanie wyczyszczona. Zobacz [Generowanie świata](worldgen.md).

## Wywołania {#calls}

| Wywołanie | Zwracana wartość | Błędy |
| --- | --- | --- |
| `provider_claim(provider, target, mode, priority)` | Uchwyt rejestracji. Atrybut `@override` automatycznie rejestruje dostawcę podczas ładowania wtyczki. | `missing_capability` przy braku uprawnienia `providers`. Kod `unsupported` oznacza, że host nie obsługuje dostawcy lub że zachodzi jeden z poniższych przypadków. Rejestrujesz `"worldgen"` bez funkcji `worldgen` albo `"feature"` bez funkcji `feature_types`. Dla `"feature"` wskazujesz typ z wersji Vanilla. Dla `"mob_ai"` wskazujesz `*` lub typ bez selektora celów i bez mechanizmu Brain. Dla `"pathfinding"` lub `"physics"` wskazujesz `*` albo typ inny niż mob. Dla `"combat"` wskazujesz cel inny niż `*`, `minecraft:player` lub typ moba. Dla `"block_rules"` wskazujesz `*`. Dla `"loot"` wskazujesz `*` albo tabelę, o którą serwer nigdy nie pyta. Dla `"spawning"`, `"fluid_rules"`, `"recipes"` lub `"trades"` wskazujesz cel niewymieniony w odpowiedniej sekcji. Kod `denied` dotyczy `"auth"` bez uprawnienia `auth` lub rejestracji `local:identity` przez wtyczkę, której operator do tego nie skonfigurował. Kod `bad_argument` oznacza próbę rejestracji funkcji opakowującej dla `"permissions"`, `"auth"`, `"worldgen"` lub `"feature"` albo nieprawidłowy cel. Dla `"feature"` musisz podać identyfikator z przestrzenią nazw, dla `"permissions"` wybrać wszystko, a dla `"auth"` wybrać wszystko lub `local:identity`. Dla `"worldgen"` i `"combat"` podaj `*` lub identyfikator z przestrzenią nazw. Dla `"mob_ai"`, `"pathfinding"`, `"physics"`, `"block_rules"`, `"loot"` i `"recipes"` wymagany jest identyfikator z przestrzenią nazw. Kod `conflict` oznacza powtórną rejestrację dla tego samego celu lub próbę rejestracji `"auth"`, gdy dostawcą jest już inna wtyczka. Po zakończeniu ładowania otrzymasz `wrong_phase`. |
| `worldgen_claim(target, mode, priority, stages)` | Uchwyt rejestracji. Opakowuje etapy generowania świata wskazane w masce `stages` lub zastępuje te etapy. Parametr `stages:` atrybutu `@override` rejestruje je automatycznie. | Zobacz [Generowanie świata](worldgen.md#when-it-runs). |
| `provider_call_next(provider, input)` | Wynik bieżącej operacji wykonanej przez następną warstwę z danymi `input`. Parametr `provider` wskazuje rejestrację, do której trafiło wywołanie. Zobacz [Funkcje opakowujące](#wraps). | `wrong_phase` poza wywołaniami danej rejestracji, w ramach `"mob_ai"` podczas wywołania `goal` lub przy drugim wywołaniu w tej samej operacji. W operacjach `"mob_ai"` i `"block_rules"` możesz wywołać zarówno `provider_call_next`, jak i `provider_call_vanilla` po jednym razie. U pozostałych dostawców możesz wywołać tylko jedną z tych funkcji, jeden raz. Kod `stale_handle` oznacza użycie uchwytu innej rejestracji lub wyłączenie wtyczki następnej warstwy. Kod `unsupported` dotyczy rejestracji `"permissions"`, `"auth"` lub magazynu danych. Kod `bad_layout` oznacza niekompletne dane wejściowe operacji. Dostawcy `"loot"`, `"pathfinding"`, `"recipes"`, `"spawning"`, `"trades"` i `"worldgen"` przyjmują tylko oryginalne dane wejściowe operacji bez zmian. Po przekroczeniu limitu głębokości otrzymasz `denied`. Możliwe są też `budget_exceeded` lub `service_failed` zgodnie z opisem w sekcji [Funkcje opakowujące](#wraps) oraz błąd zwrócony przez następną warstwę. |
| `provider_call_vanilla(provider, input)` | Wynik bieżącej operacji z wersji Vanilla, z pominięciem reszty łańcucha. | Jak dla `provider_call_next`, z wyjątkiem błędów następnej warstwy. |
| `provider_claim_ops(provider, ops)` | Nic. Ogranicza rejestrację dla `"combat"`, `"block_rules"`, `"fluid_rules"`, `"loot"`, `"pathfinding"`, `"recipes"`, `"spawning"`, `"trades"` lub `"worldgen"` do operacji wskazanych w masce `ops`. Każdej z nich odpowiada bit `1 << op` zgodnie z opisem w sekcji [Walka](#combat). Parametr `ops:` atrybutu `@override` wykonuje to wywołanie automatycznie. Wyjątkiem jest `"worldgen"`, gdzie musisz wywołać funkcję samodzielnie. | `unsupported` dla rejestracji innego rodzaju dostawcy. `bad_handle` dla uchwytu, który nie wskazuje rejestracji. `bad_argument` dla wartości 0 lub bitu operacji, której dostawca nie obsługuje. `stale_handle` dla rejestracji innej wtyczki. `wrong_phase` po zakończeniu ładowania. |
| `permission_invalidate()` | Nic. Unieważnia wszystkie wyniki sprawdzania uprawnień w pamięci podręcznej i wysyła graczom online aktualne drzewa poleceń. Wywołaj tę funkcję po zmianie rang gracza. | `denied` jeśli wtyczka nie jest aktywnym dostawcą uprawnień lub wywołuje funkcję podczas sprawdzania uprawnień. |
| `goal_remove(target, selector, goal, priority)` | Nic. Usuwa cel z listy celów danego typu moba. Zobacz [Cele mobów](#mob-goals). | `missing_capability` przy braku uprawnienia `providers`. `not_found` jeśli żaden cel z wersji Vanilla nie ma podanej nazwy. `unsupported` jeśli typ nie jest mobem sterowanym przez cele, np. w przypadku osadnika. `bad_argument` dla selektora innego niż 0 lub 1, wartości `*` lub celu bez identyfikatora z przestrzenią nazw albo priorytetu poniżej -1. `conflict` jeśli wcześniejsza zmiana obejmuje już ten cel. `wrong_phase` po zakończeniu ładowania. |
| `goal_move(target, selector, goal, priority, to)` | Nic. Nadaje celowi priorytet `to`. | Jak dla `goal_remove`, a dodatkowo `bad_argument` dla wartości `to` poniżej 0. |
| `goal_add(target, selector, priority, flags, every_tick)` | Uchwyt celu, do którego trafiają wywołania `goal`. Atrybut `@goal` automatycznie tworzy go podczas ładowania wtyczki. | Jak dla `goal_remove` z wyjątkiem `not_found`, a dodatkowo `bad_argument` dla priorytetu poniżej 0 lub flag spoza kombinacji bitów 1, 2, 4 i 8. |
| `path_malus_set(target, path_type, malus)` | Nic. Ustawia dodatkowy koszt danego typu ścieżki dla wybranego typu moba. Zobacz [Koszty ścieżek](#path-costs). | `missing_capability` przy braku uprawnienia `providers`. `unsupported` dla typu innego niż mob. `bad_argument` dla `*` lub celu bez identyfikatora z przestrzenią nazw, nieprawidłowego typu ścieżki albo kosztu, który nie jest liczbą skończoną lub jest mniejszy niż -1. `conflict` jeśli koszt ustalono już we wcześniejszej zmianie. `wrong_phase` po zakończeniu ładowania. |
| `path_block_type_set(state, path_type)` | Nic. Przypisuje typ ścieżki do stanu bloku. | `missing_capability` przy braku uprawnienia `providers`. `bad_argument` dla stanu, którego nie ma żaden blok, lub typu ścieżki, którego blok nie może mieć sam z siebie. `conflict` jeśli we wcześniejszej zmianie przypisano już typ do tego stanu. `wrong_phase` po zakończeniu ładowania. |

## Uwierzytelnianie {#authentication}

Tylko jedna wtyczka z uprawnieniami `providers` i `auth` może zarejestrować się jako dostawca `auth` w trybie zastępowania. Pusty cel lub `*` obejmuje wyłącznie bezpośrednie logowanie w trybie offline. Dla mostu, który uwierzytelnia graczy na tej samej maszynie, użyj `local:identity`.

Aby włączyć most, dodaj identyfikator wtyczki do `trusted-plugins` i przypisz ten sam identyfikator ustawieniu `local-identity-provider` w pliku `calcite.properties`. Pusta wartość wyłącza most. Zachowaj ustawienie `velocity-forwarding=false` w `calcite.properties`. Ustaw `online-mode=true` w `server.properties`. Pozostaw `server-ip` puste lub wpisz `127.0.0.1` albo `0.0.0.0`. Calcite musi samodzielnie otworzyć port nasłuchu, bez serwera proxy, bramy ani przekazywania połączeń. Gdy dostawca jest aktywny, a port znany, zdarzenie `server_started` zawiera numer portu TCP dla klientów Java w polu `game_port`.

Calcite kieruje logowanie do mostu tylko wtedy, gdy nazwa gracza zaczyna się od kropki (`.`), klient łączy się z adresu `127.0.0.1` lub odpowiadającego mu adresu IPv4 odwzorowanego w IPv6, a port źródłowy jest różny od zera. Przy zwykłym logowaniu z klienta Java nadal działa uwierzytelnianie Mojang. Przy logowaniu lokalnym operacja `login` dodaje `bridge=1`, `bridge_id` i `peer_port`. Porównaj jednorazowy identyfikator `bridge_id`, nazwę gracza i port źródłowy z danymi sesji uwierzytelnionej przez most. Sam adres pętli zwrotnej nie potwierdza tożsamości.

Przed powrotem z funkcji wywołaj [`auth_complete`](api/net.md#auth_complete) z parametrem `connection` lub zwróć 1 i użyj `token` w późniejszym globalnym wywołaniu zwrotnym. Aby zatwierdzić logowanie, przekaż nienazwany znacznik NBT typu compound z polami `name`, `uuid` (cztery liczby typu int) i listą `properties`. Profil lokalny musi zachować nazwę podaną przy logowaniu dokładnie w tej samej postaci. W jego UUID 64 starsze bity muszą być zerowe, a wartość 64 młodszych bitów musi być różna od zera. W razie odmowy serwer wysyła podany powód `reason`. Brak decyzji, awaria lub przekroczenie limitu czasu powoduje odmowę w obu trybach logowania. Logowanie lokalne nie powiedzie się też, jeśli dostawca jest niedostępny. Serwer nadal sprawdza blokady, białą listę, limit graczy i powtórne logowania.

Ustawienie `plugin-auth-timeout-ticks` w pliku `calcite.properties` ma domyślną wartość 100 ticków (pięć sekund przy 20 TPS). Odroczenie decyzji nie wydłuża zwykłego limitu czasu logowania.

Jeśli biała lista zablokuje zweryfikowane logowanie lokalne, Calcite może podpowiedzieć polecenie `/whitelist add .Guest#0123456789abcdef` w konsoli i graczom z uprawnieniem do dodawania nazw. Kliknij podpowiedź, aby wstawić polecenie. Sprawdź nazwę gracza i wyślij polecenie. Nadal obowiązują zwykłe uprawnienia i `command_preprocess`. Po zatwierdzeniu poproś gracza o ponowne połączenie.

Nazwa w zgłoszeniu musi zaczynać się od kropki (`.`), po której następuje od 1 do 15 znaków ASCII. Dozwolone są litery, cyfry, podkreślenia i łączniki. Serwer przechowuje w pamięci do 64 zgłoszeń, każde przez pięć minut. Przyrostek identyfikuje jedno zgłoszenie. Polecenie `/whitelist add .Guest` działa też wtedy, gdy do nazwy pasuje dokładnie jedno aktualne zgłoszenie lub gdy zweryfikowany gość jest połączony z serwerem. Sama nazwa w pamięci podręcznej nie wystarczy. Polecenie `/whitelist remove .Guest` dopasowuje jedną pełną nazwę z listy, ignorując wielkość liter i traktując znaki interpunkcyjne dosłownie. Niejednoznaczne dopasowanie kończy się błędem.

Tylko uwierzytelniony most lokalny bez sesji czatu Java może wysyłać kanałem `calcite:local_chat_v1` zwykły tekst UTF-8 o długości od 1 do 256 jednostek kodowych UTF-16. Tekst musi zawierać co najmniej jeden znak inny niż biały. Most nie może przekazać polecenia, nadawcy ani podpisu. Obowiązują zwykłe zasady odrzucania i filtrowania wiadomości, obsługa `player_chat` oraz kontrole spamu. Wiadomości przekazane przez most domyślnie mają etykietę `[Bridge]`. Aby ją ukryć, ustaw `local-identity-chat-tag=false` w `calcite.properties`. Takie wiadomości nie mają podpisu gracza Java.

## Sprawdzanie uprawnień {#permission-checks}

Dostawca `"permissions"` odpowiada na każde wywołanie `permission_check` pochodzące z wtyczek i poleceń wersji Vanilla. Operacja 0 (`check`) otrzymuje uchwyt gracza jako `u64` w kolejności little-endian, a po nim nazwę węzła uprawnień w UTF-8. Zwraca jeden bajt. Wartość 1 oznacza przyznanie uprawnienia, 0 oznacza odmowę, a 2 pozostawia decyzję ustawieniu domyślnemu węzła.

Podczas sprawdzania uprawnień dostawca może odczytać dane tylko tego gracza, którego dotyczy sprawdzenie. Funkcje `player_location` i `player_game_mode` zwracają dane tego gracza, a dla uchwytów innych graczy zwracają `stale_handle`. Region przechowuje wynik w pamięci podręcznej do końca ticka. Jeśli dostawca zużył już 90% budżetu na tick lub sprawdzenie się nie powiodło, odmawia dostępu bez względu na wartość domyślną węzła. Po wyłączeniu dostawcy lub w razie braku zgłoszeń mimo poprawnego przypisania tylko operatorzy poziomu 4 zachowują dostępne uprawnienia do czasu ponownego uruchomienia serwera lub przejęcia tej funkcji przez inną wtyczkę. Przy ustawieniu `plugin-permission-fallback=true` w pliku `calcite.properties` obowiązują wartości domyślne. Nikt nie otrzyma węzła o wartości domyślnej `nobody`.

## Sztuczna inteligencja mobów {#mob-ai}

Dostawca `"mob_ai"` zastępuje sztuczną inteligencję jednego typu moba lub dodaje do niej funkcję opakowującą zgodnie z opisem w sekcji [Funkcje opakowujące](#wraps). Jako cel podaj identyfikator typu, np. `minecraft:zombie`. W przypadku moba sterowanego przez cele dostawca obsługuje te cele, a w przypadku moba korzystającego z mechanizmu Brain, np. osadnika lub piglina, obsługuje tick mechanizmu Brain. Wszędzie tam, gdzie na tej stronie mowa o wykonywaniu celów moba, u mobów z mechanizmem Brain działa ten mechanizm. Podstawowa logika gry nadal odpowiada za ruch moba, sterowanie jego pojazdem i postrzeganie otoczenia u mobów sterowanych przez cele. Nie możesz przejąć sterowania smokiem Endu.

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "homing")
pub struct Homing {
    zombies: Zombies
}

// Zombies walk to the middle of the world and wait there, looking at it.
@override("mob_ai", target: "minecraft:zombie", replace: true)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    if op != 1 or input.len() < ENTITY_SNAPSHOT_SIZE { return [] }
    let me = EntitySnapshot.read(input, 0)
    let mob = Entity { raw: me.entity }
    let dx = me.x - 0.5
    let dz = me.z - 0.5
    if dx * dx + dz * dz < 4.0 {
        try ctx.mob_stop(mob)
    } else {
        try ctx.mob_navigate(mob, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    try ctx.mob_look_at(mob, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    return []
}
```

W każdym ticku serwer dwukrotnie wywołuje dostawcę dla każdego moba, którym ten steruje.

- Operacja `sense` (0) wykonuje się, zanim poruszy się jakikolwiek byt. Otrzymuje `EntitySnapshot` moba i ma dostęp tylko do odczytu. Widzi moby w takim stanie, w jakim były na początku wywołań `sense` w tym ticku. Funkcje wprowadzające zmiany zwracają `wrong_phase`. Wynik o rozmiarze do 4 KiB trafia do `act`. W środowisku Wasmtime lub po kompilacji ze źródeł w piaskownicy `sense` może działać w wątku roboczym we własnej instancji lub na osobnej stercie utworzonej z rejestracjami z czasu ładowania, bez dostępu do bieżącej pamięci wtyczki. W wyniku przekaż więc wszystko, czego potrzebuje `act`. Do losowania używaj `random_u64` zamiast generatora wbudowanego w język.
- Operacja `act` (1) wykonuje się na początku tury moba. Otrzymuje migawkę jego stanu z tej chwili, a po niej wynik `sense`. Serwer wykona opisane poniżej polecenia tylko wtedy, gdy wywołanie się powiedzie. Liczy się tylko ostatnie polecenie każdego rodzaju. Jeśli po `mob_stop` wywołasz `mob_navigate` w ramach tego samego `act`, zadziała tylko `mob_navigate`.

Jeśli wywołanie `sense` zakończy się błędem, zostanie pominięte lub zwróci ponad 4 KiB albo jeśli mob po nim zginie, serwer pominie `act` dla tego moba w tym ticku. W obu wywołaniach `entity_snapshot` i `entities_in_box` pozwalają odczytywać dane mobów, a `random_u64` losuje z własnego strumienia wtyczki, niezależnego od losowań wersji Vanilla. Dzięki temu odtworzenie nagrania daje te same wyniki. W sekcji `[mob_ai]` pliku `plugins/overrides.toml` możesz przypisać typ moba do wtyczki, np. `"minecraft:zombie" = "homing"`. Rejestracje zmieniają się tylko między tickami. Po wyłączeniu aktywnej wtyczki moby pozostają do niej przypisane bez nowych poleceń do następnego ticka. Wtedy sterowanie danym typem przejmuje kolejny dostawca albo moby wracają do własnych celów.

W obu wywołaniach możesz odczytywać bloki za pomocą `block_get`, `blocks_read` i `world_top_y` w regionie świata moba, z którego pochodzi wywołanie. W `sense` widzisz stan bloków sprzed ruchu pierwszego bytu, a w `act` stan z początku tury moba, z uwzględnieniem zmian z wcześniejszych tur. Funkcja `blocks_read` odczytuje najwyżej 4096 bloków, np. sześcian o wymiarach 16 × 16 × 16. Poza regionem te funkcje zwracają `out_of_region`, a jeśli chunk nie jest w pełni załadowany, zwracają `not_found`. Zobacz [Światy i bloki](worlds-and-blocks.md#blocks).

Wszystkie poniższe polecenia dotyczą moba, dla którego serwer wywołał dostawcę.

| Polecenie | Działanie | Moment wykonania |
| --- | --- | --- |
| `mob_navigate` lub `mob_stop` | Mob idzie do wskazanego punktu lub porzuca ścieżkę. | Gdy normalnie wykonywałyby się cele moba. |
| `mob_look_at` | Mob obraca głowę w stronę wskazanego punktu. | Gdy normalnie wykonywałyby się cele moba. |
| `entity_set_velocity` | Ustawia wektor prędkości moba. | Gdy normalnie wykonywałyby się cele moba. |
| `mob_set_target` | Ustawia lub usuwa cel ataku. Jeśli mob nie może zaatakować wskazanego bytu, pozostaje bez celu. Dotyczy to martwych bytów, graczy w trybie kreatywnym lub obserwatora, ghastów, bytów, których żelazny golem nie atakuje, oraz właściciela oswojonego moba. Mob mający właściciela wybiera cele na takich samych zasadach jak oswojony wilk broniący właściciela. Nie wybierze swojego właściciela, creepera, ghasta, oswojonego wilka tego samego właściciela, żadnego innego oswojonego zwierzęcia ani oswojonego konia, a także gracza, któremu właściciel nie może zadać obrażeń. Gdy właściciel jest offline, mob nie wybierze żadnego gracza. Wskazanie niedozwolonego celu nadal zwraca `ok` i pozostawia moba bez celu. Jeśli wskażesz creeperowi kozę, zachowa on poprzedni cel, tak jak w wersji Vanilla. | Gdy normalnie wykonywałyby się cele moba. |
| `mob_attack` | Tak jak przy walce wręcz mob uderza byt, który mógłby obrać za cel, jeśli go widzi i ma w zasięgu. Jeśli byt jest niedozwolonym celem, znajduje się poza zasięgiem lub go nie widać, wywołanie nadal zwraca `ok`, ale cios nie trafia. Host nie wymusza przerwy między ciosami. Jeśli typ moba nie ma atrybutu obrażeń od ataku, jak krowa lub koń, otrzymasz `unsupported`. To samo dotyczy najmniejszego szlama, który nie zadaje obrażeń. Mob z tym atrybutem, który w wersji Vanilla nie walczy wręcz, np. strażnik, przywoływacz, iluzjoner, wiedźma, wither, papuga lub królik, zadaje obrażenia równe wartości atrybutu. Szlam i kostka magmy zadają obrażenia równe swojemu rozmiarowi. Creeper wykonuje zamach bez zadawania obrażeń. Przy ciosie na polecenie kostka magmy nie dolicza 2 punktów obrażeń, które zwykle dodaje przy kontakcie. | Gdy normalnie wykonywałyby się cele moba. |
| `entity_damage` | Zadaje mobowi obrażenia jak `/damage`. Jeśli podasz atakującego moba, to on jest ich źródłem. | Przy powrocie z wywołania. |
| `entity_heal` | Leczy moba. | Przy powrocie z wywołania. |
| `entity_add_effect` lub `entity_remove_effect` | Nadaje mobowi efekt jak `/effect give` lub usuwa efekt. Każdy efekt liczy się jako osobny rodzaj polecenia. | Przy powrocie z wywołania. |

Polecenia wykonywane przy powrocie z wywołania działają w kolejności ich ostatnich wywołań. Gdy jedno z nich zabije moba, serwer pomija pozostałe. Celem lub atakującym może być mob albo gracz z tego samego regionu. Wskazanie bytu z innego regionu zwraca `out_of_region`, nieistniejącego już bytu `stale_handle`, a samego moba jako celu `bad_argument`. Serwer nie przypisuje graczom obrażeń zadanych przez wtyczkę ani zleconych przez nią trafień. Wskazanie jako atakującego gracza, oswojonego zwierzęcia lub konia z właścicielem zwraca `bad_argument`. Jeśli wtyczka zastępuje sztuczną inteligencję oswojonego wilka, żadne zadane przez niego obrażenia nie idą na konto właściciela. Jeśli działają tylko funkcje opakowujące, dotyczy to wyłącznie zleconych przez nie trafień. Gdy gracz zranił moba w ciągu ostatnich 100 ticków, serwer nadal zalicza mu zabicie tego moba, tak jak przy `/damage` w wersji Vanilla.

Zdarzenia, zadania i polecenia serwera też mogą wydać mobowi `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` i `mob_attack`, nawet gdy wtyczka zastępuje jego sztuczną inteligencję. Jeśli oba źródła wydadzą polecenie tego samego rodzaju, obowiązuje polecenie dostawcy. Zobacz [Polecenia dla mobów](entities.md#mob-orders).

Gdy żadna wtyczka już nie zastępuje sztucznej inteligencji danego typu lub sterowanie przejmuje inna wtyczka, moby tracą wyznaczony przez poprzednią wtyczkę cel na początku następnego ticka. Do tego czasu wtyczka wyłączona w trakcie ticka zachowuje rejestrację, ale nie wydaje poleceń. Sama zmiana funkcji opakowujących nie usuwa celu, ponieważ cele moba nadal się wykonują. Efekty nadane przez wtyczkę pozostają aktywne, tak jak po `/effect give`.

Z `sense` możesz wywoływać [usługi obsługujące wyłącznie zapytania](services.md). Z `act` możesz też wywoływać usługi wymienione w `act_services`. Serwer zatwierdza zmiany rekordów i polecenia dla moba dopiero po pomyślnym zakończeniu `act`.

### Funkcje opakowujące {#wraps}

Gdy rejestrujesz dostawcę `"mob_ai"` bez `replace: true`, dodajesz funkcję opakowującą do sztucznej inteligencji danego typu. W każdym ticku wszystkie rejestracje dla tego typu tworzą jeden łańcuch. Najpierw działają funkcje opakowujące w kolejności od najwyższej wartości `priority`, a przy remisie według kolejności ładowania wtyczek. Potem działa wtyczka zastępująca wybrana według reguł z sekcji [Która wtyczka ma pierwszeństwo?](#who-wins), a na końcu sztuczna inteligencja z wersji Vanilla. Przypisanie w `[mob_ai]` wybiera wtyczkę zastępującą i nie wpływa na funkcje opakowujące. Host wywołuje pierwszą warstwę. W każdej warstwie operacje `sense` i `act` mogą przekazać wywołanie dalej.

- `provider_call_next(claim, input)` uruchamia tę samą operację w następnej warstwie z danymi `input` i zwraca jej wynik. Parametr `claim` wskazuje rejestrację, do której trafiło wywołanie, a `input` zawiera komplet danych wejściowych z identyfikatorem operacji na początku. Możesz przekazać otrzymane dane bez zmian lub je zmodyfikować.
- `provider_call_vanilla(claim, input)` pomija resztę łańcucha i uruchamia logikę wersji Vanilla.
- W wersji Vanilla `sense` nic nie zwraca, a `act` uruchamia cele moba.

Host przekazuje dane wejściowe i wyjściowe bez zmian. W ramach jednej operacji każdą z dwóch funkcji możesz wywołać raz. Kolejne wywołanie tej samej funkcji zwraca `wrong_phase`. Jeśli warstwa nie wywoła żadnej z nich, łańcuch się na niej kończy.

Gdy używasz `@override`, komponent dostawcy udostępnia obie funkcje. Przyjmują one identyfikator operacji i pozostałe dane wejściowe w takiej postaci, w jakiej otrzymała je funkcja wtyczki.

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "watchers")
pub struct Watchers {
    zombies: Zombies
}

// Zombies keep their goals, but look at the middle of the world.
@override("mob_ai", target: "minecraft:zombie")
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let out = try Zombies.call_next(ctx, op, input)
    if op == 1 and input.len() >= ENTITY_SNAPSHOT_SIZE {
        let me = EntitySnapshot.read(input, 0)
        try ctx.mob_look_at(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    }
    return out
}
```

Gdy łańcuch dotrze do logiki Vanilla, serwer wykonuje cele moba. Polecenia wydane wcześniej działają przed wykonaniem celów, a późniejsze po ich wykonaniu. Na przykład `mob_set_target` przed `provider_call_next` wyznacza cel, którego użyje wbudowany mechanizm walki wręcz, a późniejsze `mob_look_at` ma pierwszeństwo przed `LookAtPlayerGoal`. Przed wykonaniem celów i po nim liczy się tylko ostatnie polecenie każdego rodzaju w danej części sekwencji. Obrażenia, leczenie i efekty działają przy powrocie z `act` pierwszej warstwy, niezależnie od miejsca wydania polecenia. Jeśli łańcuch nie dotrze do logiki Vanilla, w tym ticku nie wykona się żaden cel. Już uruchomione cele zachowają stan bez aktualizacji ani zatrzymania. Cele dodane przez wtyczki za pomocą `goal_add` wykonują się razem z celami danego typu.

Tak jak przy wywołaniu usługi, czas dostępny dla warstwy zależy od czasu pozostałego warstwie wywołującej. Obowiązują reguły opisane w sekcji [Usługi](services.md#time). Wywołanie rozpocznie się tylko wtedy, gdy warstwie wywołującej zostało więcej niż 1 ms rezerwy. Limitem jest mniejsza z dwóch wartości, czyli własny budżet warstwy lub czas pozostały warstwie wywołującej po odjęciu rezerwy. Jeśli host zatrzyma wywołanie lub zakończy się ono za późno, host wycofa jego skutki i zwróci `budget_exceeded` albo `service_failed`. Różnica polega na tym, że czas wykonania warstwy obciąża wyłącznie jej własny budżet na tick. Awaria obciąża tylko warstwę, która przekroczyła limit. Jeśli warstwa wewnętrzna zakończyła pracę na czas, późniejsze przekroczenie limitu przez warstwę zewnętrzną nie obciąża warstwy wewnętrznej.

Jeśli wywołanie warstwy zakończy się błędem, awarią lub przekroczeniem limitu czasu, host odrzuci jej polecenia i przekaże status warstwie, która ją wywołała. Ta może kontynuować pracę, np. za pomocą `provider_call_vanilla`. Tak jak w przypadku usług maksymalna głębokość łańcucha to 4 wywołania. Jeśli łańcuch ma więcej niż 5 warstw, próba przekazania wywołania dalej z piątej warstwy zwraca `denied`.

Jeśli serwer wyłączy wtyczkę w trakcie ticka, wywołania docierające do jej warstwy zwrócą `stale_handle`. Od następnego ticka łańcuch działa bez tej warstwy, tak jak po wyłączeniu wtyczki zastępującej.

Dostawca uprawnień też może być jedną z warstw. Czasami nie może odpowiedzieć na pytanie o uprawnienie, ponieważ już działa wyżej w łańcuchu albo sam pyta o uprawnienie z własnej operacji `act`. Obowiązuje wtedy wartość domyślna węzła, którą serwer, jak każdą odpowiedź, przechowuje w pamięci podręcznej do końca ticka. Jeśli dostawca potrzebuje w tej sytuacji własnych odpowiedzi, przechowuj je w jego stanie zamiast pytać hosta.

## Harmonogramy mechanizmu Brain {#brain-schedules}

Podczas ładowania wtyczki użyj `brain_sensor_edit` i `brain_behavior_edit`, aby usunąć wbudowane wpisy lub zmienić ich kolejność u mobów korzystających z mechanizmu Brain, np. u osadników. Nie musisz rejestrować dostawcy sztucznej inteligencji. Pozycję zachowania określasz względem aktywności, do której ono należy.

## Cele mobów {#mob-goals}

Możesz zmieniać cele typu moba sterowanego przez cele bez przejmowania jego sztucznej inteligencji. Funkcja `goal_remove` usuwa cel z wersji Vanilla, `goal_move` zmienia jego priorytet, a `goal_add` dodaje własny cel wtyczki. Tę ostatnią funkcję wywołuje za ciebie atrybut `@goal`. Wszystkie trzy wymagają uprawnienia `providers` i działają tylko podczas ładowania wtyczki. Każda zmiana obejmuje wszystkie moby danego typu, zarówno te utworzone od tej chwili, jak i już załadowane, w ich przypadku od następnego ticka.

```calx
import calcite.{AbiError, Entity, EntitySnapshot, GOAL_PHASE_CAN_CONTINUE, GOAL_PHASE_CAN_USE, GOAL_PHASE_START, GOAL_SELECTOR_GOALS, GlobalCtx, RegionCtx, Vec3}
import calcite.attrs.{goal, plugin}
import calcite.kit.{Part}

@plugin(id: "homebound")
pub struct Homebound {
    edits: Edits
    go_home: GoHome
}

// Zombies don't break doors, and look around before they stroll.
pub struct Edits {}

impl Part for Edits {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.goal_remove(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("BreakDoorGoal"), -1)
        try ctx.goal_move(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("RandomLookAroundGoal"), 8, 6)
    }
}

// A zombie more than 32 blocks from the middle of the world walks back, unless a goal
// with a lower number, such as its attack at 2, holds its legs.
@goal("minecraft:zombie", priority: 4, flags: 1)
pub fn go_home(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool ! AbiError {
    let far = me.x * me.x + me.z * me.z > 1024.0
    if phase == GOAL_PHASE_CAN_USE or phase == GOAL_PHASE_CAN_CONTINUE {
        return far
    }
    if phase == GOAL_PHASE_START {
        try ctx.mob_navigate(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    return false
}
```

Użyj nazwy klasy celu z wersji Vanilla bez nazwy pakietu, np. `RandomStrollGoal`. Wybierz listę zwykłych celów danego typu (`GOAL_SELECTOR_GOALS`, 0) albo listę celów służących do wyboru obiektu ataku (`GOAL_SELECTOR_TARGETS`, 1). Podaj priorytet, z którym dany typ dodaje cel, lub -1, aby uwzględnić wszystkie priorytety.

- Jeśli żaden cel w wersji Vanilla nie ma podanej nazwy, serwer uzna ją za literówkę i zwróci `not_found`.
- Serwer przyjmie nazwę celu, którego dany typ nie dodaje lub dodaje tylko w pewnych stanach. Na przykład zombie dodaje `BreakDoorGoal` tylko wtedy, gdy potrafi wyważać drzwi. Zmiana obowiązuje za każdym razem, gdy mob danego typu dodaje cel, również później, gdy doda go ponownie po zmianie broni lub poziomu trudności.
- Jeśli ta lub inna wtyczka już zmieniła ten sam cel z tym samym priorytetem albo w którejkolwiek ze zmian podano -1, kolejna próba zwraca `conflict`. Pierwszeństwo ma więc wtyczka załadowana jako pierwsza. Dwie zmiany tego samego celu nigdy się nie łączą.
- Po nadaniu celowi priorytetu zajętego przez inny cel zachowuje on swoje miejsce w kolejności dodawania celów przez dany typ. W tej kolejności selektor sprawdza cele. Przy równym priorytecie najpierw sprawdzi więc cel dodany wcześniej. Tak jak w wersji Vanilla cel może przejąć sterowanie od aktywnego celu tylko wtedy, gdy ma niższy numer priorytetu. Cele o równym priorytecie nie zastępują się nawzajem.

Usunięty cel pozostaje na liście, ale nigdy się nie uruchamia i nie losuje liczb. Pozostałe cele działają więc tak, jakby go nie było. Jeśli w chwili wprowadzenia zmiany cel jest aktywny, zatrzyma się przez własne wywołanie `stop` przy następnym pełnym ticku celów moba.

Atrybutem `@goal(target, priority:, flags:, targets:, every_tick:)` oznacz funkcję o sygnaturze `fn(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool`. Funkcja może też zgłosić błąd `AbiError`. Atrybut dodaje cel za własnymi celami danego typu z priorytetem `priority` równym co najmniej 0. W `flags` podaj sumę wartości odpowiadających czynnościom, którymi cel ma sterować. Ruch ma wartość 1, patrzenie 2, skok 4, a wybór celu ataku 8. Ustawienie `targets: true` dodaje cel do listy celów wyboru obiektu ataku. Przy `every_tick: true` cel aktualizuje się w każdym ticku, podczas gdy większość celów w wersji Vanilla aktualizuje się co drugi tick. Jeśli kilka wtyczek dodaje cele do jednego typu moba, o ich kolejności decyduje kolejność ładowania wtyczek.

Selektor wywołuje funkcję za pośrednictwem operacji 2 dostawcy `"mob_ai"` o nazwie `goal`. Adresatem wywołania jest uchwyt celu. Nie musisz rejestrować dostawcy `"mob_ai"`. Parametr `phase` przyjmuje jedną z poniższych wartości, a `me` opisuje stan moba w chwili wywołania.

| Faza | Wartość | Kiedy następuje wywołanie | Znaczenie odpowiedzi |
| --- | --- | --- | --- |
| `GOAL_PHASE_CAN_USE` | 0 | W każdym pełnym ticku celów, czyli co drugi tick, jeśli cel nie jest aktywny, a każda z wymaganych czynności jest wolna lub steruje nią aktywny cel o wyższym numerze priorytetu. | Czy uruchomić cel. |
| `GOAL_PHASE_CAN_CONTINUE` | 1 | W każdym pełnym ticku celów, gdy cel jest aktywny. | Czy kontynuować wykonywanie celu. |
| `GOAL_PHASE_START` | 2 | Przy uruchomieniu celu. | Serwer pomija odpowiedź. |
| `GOAL_PHASE_STOP` | 3 | Przy zatrzymaniu celu, gdy cel odmówił kontynuacji, inny cel przejął sterowanie lub sterowanie zostało wyłączone, np. gdy mob dosiada innego bytu. | Serwer pomija odpowiedź. |
| `GOAL_PHASE_TICK` | 4 | Gdy cel jest aktywny, co drugi tick lub przy ustawieniu `every_tick` w każdym ticku. | Serwer pomija odpowiedź. |

Wywołania działają w wątku serwera w trakcie tury moba. Dostępne operacje zależą od fazy.

- Fazy `can_use` i `can_continue` pozwalają tylko na odczyt, tak jak `sense`. Dostępne są `block_get`, `blocks_read`, `world_top_y`, `entities_in_box`, `entity_snapshot` i `random_u64`. Funkcje wprowadzające zmiany zwracają `wrong_phase`.
- W fazach `start`, `stop` i `tick` możesz też sterować mobem za pomocą `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` i `mob_attack`. Polecenia wchodzą w życie przy powrocie z wywołania. Tak jak w `act` liczy się tylko ostatnie polecenie każdego rodzaju. Funkcje `entity_damage`, `entity_heal`, `entity_add_effect` i `entity_remove_effect` zwracają `wrong_phase`.
- W `mob_set_target` i `mob_attack` możesz wskazać dowolnego moba w zasięgu śledzenia sterowanego moba. Z wyjątkiem bieżącego celu ataku, moba, który zranił sterowanego moba, i mobów, na które dany typ poluje, odczytujesz stan sprzed ruchu pierwszego bytu w tym ticku, tak jak w `entities_in_box`. Jeśli wskażesz moba poza zasięgiem, `mob_set_target` usunie cel, a `mob_attack` nie zrobi nic.
- W każdej fazie odczytujesz bieżący stan bloków z uwzględnieniem zmian wprowadzonych we wcześniejszych turach tego ticka. Z kolei `entities_in_box` i uchwyty innych mobów pokazują ich stan sprzed ruchu pierwszego bytu w tym ticku. Funkcje `goal_remove`, `goal_move` i `goal_add` zwracają `wrong_scope`, funkcje zmieniające stan graczy lub wysyłające dane zwracają `wrong_phase`, a `service_call` zwraca `denied`.

W razie awarii, przekroczenia limitu czasu lub zwrócenia błędu serwer przyjmuje odpowiedź przeczącą w fazach `can_use` i `can_continue`, a w pozostałych fazach wywołanie nie ma skutków. Jeśli wtyczka nie może odpowiedzieć na `stop`, mob porzuca ścieżkę, gdy cel sterował ruchem, i traci cel ataku, gdy cel odpowiadał za jego wybór. Do końca ticka serwer nie wywołuje już wyłączonej wtyczki i przyjmuje odpowiedź przeczącą. W następnym ticku cofa jej zmiany. Przywraca usunięte cele i pierwotne priorytety, a cele dodane przez wtyczkę usuwa bez wywoływania `stop`. Jeśli taki cel był aktywny, mob porzuca ścieżkę i traci cel ataku na opisanych wyżej zasadach. Gdy dla danego typu zarejestrowano dostawców `"mob_ai"`, jego cele, w tym cele wtyczek, działają tylko wtedy, gdy łańcuch dotrze do logiki Vanilla zgodnie z opisem w sekcji [Funkcje opakowujące](#wraps). Wtyczka zastępująca, która nie wywołuje tej logiki, wyklucza więc wykonywanie celów.

Moby, którym wtyczka dodała cel na poziomie typu, są aktualizowane wyłącznie w wątku serwera. Nie trafiają do wątków roboczych, ponieważ cele wywołują wtyczkę w trakcie tury każdego moba. Takie cele wydłużają tick. W teście z 200 zombie z jednym celem wtyczki, który odpowiadał natychmiast, i 400 innymi mobami czas ticka wzrósł o 3,7 ms w jednym regionie i o 1,9 ms przy rozłożeniu mobów na cztery regiony. Usuwanie celów i zmiana ich priorytetów nie wykluczają aktualizacji danego typu w wątkach roboczych.

## Koszty ścieżek {#path-costs}

Możesz zmienić koszt poruszania się mobów po ścieżkach bez przejmowania ich wyznaczania. Funkcja `path_malus_set` ustawia dodatkowy koszt danego [typu ścieżki](api/types.md#pathtype) dla wybranego typu moba, tak jak `setPathfindingMalus` w wersji Vanilla. Funkcja `path_block_type_set` określa, jaki typ ścieżki algorytm przypisze danemu stanowi bloku. Obie funkcje wymagają uprawnienia `providers` i działają tylko podczas ładowania wtyczki.

```calx
import calcite.{AbiError, GlobalCtx, PATH_TYPE_DAMAGING, PATH_TYPE_WATER, REGISTRY_BLOCK, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "thorns")
pub struct Thorns {
    paths: Paths
}

// Zombies keep out of water, and every mob's paths keep a block away from thorns.
pub struct Paths {}

impl Part for Paths {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.path_malus_set(String("minecraft:zombie"), PATH_TYPE_WATER, -1.0f32)
        let thorns = try ctx.registry_register(REGISTRY_BLOCK, String("thorns"), try nbt(#"{template: "minecraft:dead_bush"}"#))
        let state = try ctx.block_states_register(thorns, try nbt(#"{}"#))
        try ctx.path_block_type_set(state, PATH_TYPE_DAMAGING)
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Do rejestracji bloku potrzebujesz też uprawnienia `registries`.

- Dodatkowy koszt obowiązuje wszystkie moby danego typu. Dla nowo utworzonych mobów działa od razu, a dla już załadowanych od następnego ticka. Ma pierwszeństwo przed kosztem wbudowanym w dany typ i przed późniejszymi zmianami wprowadzanymi przez cele lub nawigację moba, np. zmianą kosztu wejścia do wody u wilka podążającego za właścicielem. Wartość -1 wyklucza ze ścieżki bloki danego typu, 0 nie zwiększa kosztu, a wartość dodatnia zwiększa o tyle koszt każdego kroku na taki blok.
- Typ ścieżki przypisany do stanu bloku obowiązuje wszystkie moby od następnego ticka. Wpływa na typy otaczających go otwartych bloków tak jak w wersji Vanilla. Obok stanu `damaging` otrzymują one typ `damaging_in_neighbor` o koszcie 8, o ile nie zmienisz dodatkowego kosztu. Stanowi możesz przypisać tylko taki typ, który blok może mieć niezależnie od sąsiadów. Dozwolone są `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` i `damage_cautious`.
- Identyfikator stanu bloku z wersji Vanilla uzyskasz za pomocą `block_state_resolve`, podając np. `minecraft:short_grass`. Identyfikatory stanów własnych bloków wtyczki zwraca `block_states_register`.
- Ponowne ustawienie dodatkowego kosztu dla tej samej pary typu moba i typu ścieżki lub przypisanie drugiego typu ścieżki do tego samego stanu zwraca `conflict`, niezależnie od tego, która wtyczka wprowadziła pierwszą zmianę. Pierwszeństwo ma więc wtyczka załadowana jako pierwsza.
- Wyznaczanie ścieżek nie wymaga wywołań wtyczki, więc nadal odbywa się w wątkach roboczych i daje ten sam wynik przy odtwarzaniu nagrania.
- Mob zachowuje znalezioną ścieżkę, dopóki nie zacznie szukać kolejnej. Zarówno wprowadzenie zmiany, jak i jej cofnięcie wpływa więc tylko na ścieżki wyznaczone od tego momentu.

Jeśli wyłączysz wtyczkę lub przeładujesz ją do wersji, która już nie wprowadza danej zmiany, serwer cofnie zmianę w następnym ticku. Przywróci mobom dodatkowe koszty właściwe dla ich typu z uwzględnieniem zmian wprowadzonych przez ich cele, a stanom bloków ich własne typy ścieżek.

## Walka {#combat}

Dostawca `"combat"` oblicza skutki trafienia. Określa, ile obrażeń pozostaje po uwzględnieniu zbroi, efektu Odporność, zaklęć i odporności wiedźmy, jak trafienie wpływa na okres niewrażliwości ofiary na obrażenia i jak ją odrzuca. Jako cel podaj typ trafionego bytu, np. `minecraft:zombie` lub `minecraft:player`, albo `*` dla wszystkich typów. Jeśli wtyczka rejestruje się osobno dla konkretnego typu, ta rejestracja zastępuje dla niego jej własną rejestrację `*`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{override, plugin}
import std.bytes.{f32_le, put_f32_le}

@plugin(id: "tough")
pub struct Tough {
    zombies: Zombies
}

// Zombies take half the damage vanilla leaves them.
@override("combat", target: "minecraft:zombie", replace: true, ops: 1)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let vanilla = try Zombies.call_vanilla(ctx, op, input)
    var out = List<u8>()
    put_f32_le(mut out, f32_le(vanilla, 0) / 2.0f32)
    return out
}
```

Przy trafieniu serwer korzysta z trzech operacji.

- Operacja `invulnerability` (2) działa, gdy serwer sprawdza okres niewrażliwości ofiary na obrażenia. Zwraca `CooldownOut`. Trafienie może zostać pominięte, zadać tylko nadwyżkę obrażeń ponad poprzednie trafienie albo zadać pełne obrażenia i rozpocząć nowy okres niewrażliwości.
- Operacja `damage` (0) działa po uznaniu trafienia. Zwraca obrażenia pozostałe do odjęcia od punktów absorpcji i zdrowia jako `f32` w kolejności little-endian.
- Operacja `knockback` (3) działa za każdym razem, gdy trafienie odrzuca ofiarę. Dotyczy to odrzutu od samych obrażeń, dodatkowego odrzutu od ataku, odrzutu od ataku zamaszystego, odrzutu pocisku wynikającego z użytej broni oraz odrzutu gracza po częściowym zablokowaniu trafienia tarczą. Wybuch również wywołuje tę operację dla każdego odrzucanego żywego bytu. Struktura wejściowa `KnockbackIn` określa rodzaj, siłę i kierunek odrzutu oraz odporność ofiary na odrzut. Jeśli gra losuje kierunek, w danych znajduje się już wynik losowania. Operacja zwraca nowy wektor prędkości ofiary jako `Vec3`.

Operacja `attack_strength` (1) działa przy atakach wręcz graczy i mobów, zanim serwer zacznie przetwarzać obrażenia ofiary. O wyborze łańcucha decyduje typ atakującego. Pole `damage` zastępuje wyliczone wcześniej obrażenia podstawowe. Osobny składnik obrażeń pochodzący z zaklęć pozostaje zgodny z wersją Vanilla. U graczy pola `sweep` i `critical` zastępują wcześniejsze decyzje o ataku zamaszystym i trafieniu krytycznym. Obrażenia od ataku zamaszystego są obliczane z uwzględnieniem nowej wartości podstawowej. U mobów obie decyzje są niedostępne, więc oba pola wejściowe mają wartość zero, a serwer ignoruje ich wartości w odpowiedzi. Format bajtowy danych wejściowych i wyjściowych każdej operacji znajdziesz w [dokumentacji dostawców](api/providers.md#combat).

Operacja `sweep` (5) działa w łańcuchu atakującego dla każdego dodatkowego celu spełniającego warunki ataku zamaszystego, w kolejności zgodnej z wersją Vanilla. Może pominąć cel lub zastąpić podstawowe obrażenia od tego ataku przed uwzględnieniem zaklęć i przeskalowaniem obrażeń według siły ataku. Nie może dodawać celów, omijać zasad PvP ani reguł drużynowych czy zmieniać odrzutu. W przypadku stojaków na zbroję liczy się tylko decyzja o trafieniu.

Operacja `shield` (4) korzysta z łańcucha gracza blokującego cios po sprawdzeniu warunków blokowania, a przed naliczeniem zużycia tarczy. Może zmienić ilość obrażeń blokowanych przez tarczę i podstawowy czas, na jaki broń atakującego ją unieszkodliwia. Serwer nadal odpowiada za zużycie tarczy, reakcję atakującego, odrzuty, czas odnowienia i dźwięki.

Dla trafionego typu każda operacja uruchamia łańcuch. Najpierw działają funkcje opakowujące zarejestrowane dla tego typu i dla `*`, od najwyższej wartości `priority`, a przy remisie według kolejności ładowania wtyczek. Potem działa jedna wtyczka zastępująca. Jeśli dla danego typu zarejestrowano obsługę tej operacji, serwer wybiera spośród tych rejestracji, a w przeciwnym razie spośród rejestracji `*`, zgodnie z regułami z sekcji [Która wtyczka ma pierwszeństwo?](#who-wins). Na końcu działa logika Vanilla. W sekcji `[combat]` pliku `plugins/overrides.toml` możesz wskazać wtyczkę zastępującą dla wybranego typu lub dla `*`, np. `"minecraft:zombie" = "tough"`. Jeśli żadna wtyczka nie zarejestrowała się dla konkretnego typu, przypisanie dla niego wybiera spośród rejestracji `*`. Przypisanie dla `*` pomija typy, dla których wskazana wtyczka zarejestrowała się osobno. Warstwa może przekazać operację dalej tylko raz, wywołując w swoim komponencie albo `call_next`, albo `call_vanilla` z kompletem oryginalnych lub zmienionych danych wejściowych. Drugie wywołanie zwraca `wrong_phase`. Wynik logiki Vanilla zależy wyłącznie od przekazanych danych, więc funkcja opakowująca może zmienić skutki trafienia, zmieniając te dane. Parametr `ops:` atrybutu `@override` lub funkcja `provider_claim_ops` ogranicza rejestrację do wybranych operacji. Każdej odpowiada bit `1 << op`. Przy pozostałych operacjach łańcuch działa tak, jakby tej rejestracji nie było.

Operacje działają w wątku serwera podczas obsługi trafienia i mają dostęp tylko do odczytu. Funkcje wprowadzające zmiany zwracają `wrong_phase`, a `service_call` i `event_fire` zwracają `denied`. Przekazane w danych wejściowych `EntitySnapshot` ofiary i `DamageSource` zawierają aktualne dane z chwili trafienia. Pozostałe odczyty bytów dotyczą wcześniejszego stanu. Funkcje `entity_snapshot` i `entities_in_box` oraz odczyty danych graczy pokazują świat ofiary z początku ticka, sprzed obsługi pakietów. Jeśli do trafienia doszło w zadaniu między tickami, np. w wyniku polecenia RCON, odczyty dotyczą początku tego zadania. Jeśli trafienie wywołały zmiany wtyczek między tickami poza zadaniem, odczyty dotyczą chwili wprowadzania tych zmian. Jeśli atakujący poruszył się wcześniej w tym ticku, odczytasz jego poprzednią pozycję, a pocisku nie znajdziesz. Jeśli od tego czasu atakujący się odrodził, zmienił wymiar lub dołączył do gry, `DamageSource` zawiera jego aktualny uchwyt, którego `entity_snapshot` jeszcze nie zna, więc zwraca `stale_handle`. Jeśli w tym ticku nastąpiło przeładowanie, odczyty bytów dotyczą chwili jego zakończenia. Stan bloków odczytujesz na bieżąco w chwili trafienia, tak jak w sekcji [Cele mobów](#mob-goals). Funkcja `random_u64` losuje z własnego strumienia wtyczki, niezależnego od losowań wersji Vanilla. Dzięki temu odtworzenie nagrania daje te same wyniki.

W razie awarii, przekroczenia limitu czasu, zwrócenia błędu lub odpowiedzi spoza dozwolonego zakresu serwer użyje dla tego trafienia wyniku z wersji Vanilla. Tak samo postąpi, jeśli w trakcie ticka wyłączono wtyczkę pierwszej warstwy. Jeśli zawiedzie dalsza warstwa, warstwa przekazująca jej operację otrzyma sam status bez odpowiedzi. Kod `service_failed` oznacza awarię, odpowiedź spoza zakresu lub przekroczenie własnego limitu czasu przez wywołaną warstwę. Kod `budget_exceeded` oznacza wyczerpanie czasu warstwy przekazującej, a `stale_handle` wyłączenie wtyczki wywołanej warstwy podczas ticka. W innych przypadkach przekazywany jest błąd zwrócony przez wywołaną warstwę. Warstwa przekazująca sama zwraca następnie odpowiedź lub błąd. Odpowiedź `damage` jest poza zakresem, jeśli nie ma 4 bajtów lub zawiera wartość ujemną, NaN bądź nieskończoność. Odpowiedź `invulnerability` jest poza zakresem, jeśli nie ma formatu `CooldownOut`, zawiera nieznany wynik, wskazuje `full` z okresem niewrażliwości poza zakresem od 0 do 1200 ticków lub wskazuje `excess` dla obrażeń nieprzekraczających `last_hurt`. Odpowiedź `knockback` jest poza zakresem, jeśli nie ma formatu `Vec3` lub którakolwiek składowa jest wartością NaN, nieskończonością albo liczbą o wartości bezwzględnej większej niż 10.

Jeśli rejestracja obejmuje dla danego typu moba operacje `damage`, `invulnerability` lub `knockback`, serwer aktualizuje moby tego typu wyłącznie w wątku serwera. Przy otrzymywaniu obrażeń mob wywołuje bowiem wtyczkę w trakcie swojej tury. Rejestracja `*` obejmująca takie operacje przenosi więc do wątku serwera wszystkie żywe moby z wyjątkiem typów, dla których ta sama wtyczka zarejestrowała się osobno bez żadnej z tych operacji. Podczas ładowania serwer dodaje do dziennika wpis dla każdej wtyczki z taką rejestracją. Rejestruj się tylko dla typów, które zmieniasz, lub ogranicz rejestrację `*` za pomocą `ops:` do operacji, które nie wymagają aktualizacji mobów w wątku serwera. Rejestracja dla `minecraft:player` nie przenosi tam żadnego moba.

Po przeniesieniu mobów do wątku serwera skutki ich działań, np. przydzielanie identyfikatorów i ziaren upuszczanym przedmiotom, mogą wystąpić w innej kolejności względem działań mobów w pozostałych regionach. Pakiety mogą więc różnić się od tych z rozgrywki bez wtyczki, nawet gdy każda warstwa przekazuje wszystkie operacje bez zmian, a każde trafienie daje wynik z wersji Vanilla. Pakiety są takie same przy jednym i wielu wątkach roboczych oraz przy odtwarzaniu nagrania. Rejestracje `mob_ai` przenoszą moby w ten sam sposób.

## Reguły bloków {#block-rules}

Dostawca `"block_rules"` przejmuje obsługę zachowania bloku z wersji Vanilla lub bloku dodanego przez wtyczkę. Jako cel podaj identyfikator bloku, np. `minecraft:redstone_lamp` albo identyfikator własnego bloku. Próba użycia `*` zwraca `unsupported`, ponieważ rejestracja dla wszystkich bloków wymagałaby wywołania wtyczki przy każdej aktualizacji sąsiada. Wtyczka może przejąć obsługę bloku dodanego przez inną wtyczkę, nawet jeśli ta załaduje się później. Jeśli po załadowaniu wszystkich wtyczek podany identyfikator nie wskazuje żadnego bloku, rejestracja nie ma skutku.

```calx
import calcite.{AbiError, BLOCK_RULE_ACTION_KEEP, BlockRuleAnswer, RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "steady")
pub struct Steady {
    lamps: Lamps
}

// Redstone lamps stay as they are when a block beside them changes.
@override("block_rules", target: "minecraft:redstone_lamp", replace: true, ops: 1)
pub fn lamps(_ctx: RegionCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    return BlockRuleAnswer { action: BLOCK_RULE_ACTION_KEEP }.encode()
}
```

Operacja `neighbor_changed` (0) uruchamia się w miejscu, w którym wersja Vanilla wywołałaby `neighborChanged`, czyli po zmianie bloku sąsiadującego z blokiem objętym rejestracją. Działa przy każdym rodzaju aktualizacji sąsiada, również dla bloków takich jak kamień, które optymalizacje wersji Vanilla zwykle pomijają. Na wejściu otrzymuje `BlockNeighborCall`, a w odpowiedzi zwraca `BlockRuleAnswer` z jedną z poniższych akcji.

- Po wybraniu `vanilla` wykona się własny kod bloku, tak jak bez rejestracji. Dla bloku dodanego przez wtyczkę najpierw wykona się kod jego szablonu, a potem funkcja zwrotna `neighbor`.
- Po wybraniu `keep` żaden kod się nie wykona, a blok pozostanie bez zmian. Dotyczy to także funkcji zwrotnej `neighbor` bloku dodanego przez wtyczkę.
- Po wybraniu `set` blok przyjmie stan podany w odpowiedzi, tak jak po wywołaniu `setBlock` z wartością flag 3. Nie wykona się żaden dodatkowy kod, nawet funkcja zwrotna.

Operacja `random_tick` (1) przyjmuje `BlockTickCall` i zwraca taką samą odpowiedź `BlockRuleAnswer`. Działa tylko dla stanów, które już otrzymują losowe ticki. W przypadku bloku dodanego przez wtyczkę tylko `vanilla` uruchamia kod szablonu, a po nim funkcję zwrotną `random_tick`. Płyn nadal otrzymuje osobny losowy tick na podstawie stanu z chwili wylosowania bloku.

Operacja `redstone_power` (2) działa, gdy świat pyta blok objęty rejestracją o słaby lub bezpośredni sygnał redstone. Na wejściu otrzymuje `BlockPowerCall`. Pole `face` wskazuje zgodnie z konwencją Vanilla kierunek od miejsca odczytu do bloku, a `direct` ma wartość 0 dla słabego sygnału lub 1 dla bezpośredniego. Zwróć jedną liczbę `i32` od 0 do 15 w kolejności little-endian. Rejestracja nie zmienia tego, czy blok jest źródłem sygnału ani czy go przewodzi. Podczas generowania świata serwer nigdy nie wywołuje tej operacji. Aby zarejestrować się tylko dla niej, podaj `ops: 4` albo podczas ładowania wywołaj `provider_claim_ops` z maską 4.

W [dokumentacji dostawców](api/providers.md#block_rules) znajdziesz format bajtowy danych wejściowych i wyjściowych każdej operacji.

Każda operacja uruchamia łańcuch danego bloku. Najpierw działają funkcje opakowujące w kolejności od najwyższej wartości `priority`, a przy remisie według kolejności ładowania wtyczek. Następnie działa jedna wtyczka zastępująca wybrana zgodnie z regułami z sekcji [Która wtyczka ma pierwszeństwo?](#who-wins), a na końcu logika Vanilla. W sekcji `[block_rules]` pliku `plugins/overrides.toml` możesz przypisać wtyczkę zastępującą do bloku, np. `"minecraft:redstone_lamp" = "steady"`. Każda warstwa może wywołać funkcje `call_next` i `call_vanilla` swojego komponentu najwyżej po jednym razie. W przypadku aktualizacji sąsiada logika Vanilla zwraca `vanilla`, co uruchamia kod bloku po zakończeniu całego łańcucha. Przy odczycie sygnału zwraca jego bieżącą siłę zgodną z wersją Vanilla bez ponownego przechodzenia przez łańcuch. Łańcuch, który tylko przekazuje wszystkie operacje dalej, niczego nie zmienia. W danym ticku działają rejestracje wtyczek włączonych na jego początku.

Operacje działają w wątku serwera w trakcie aktualizacji i mają dostęp tylko do odczytu. Funkcje wprowadzające zmiany zwracają `wrong_phase`, a `service_call` i `event_fire` zwracają `denied`. Odczyty bloków pokazują bieżący stan świata w chwili aktualizacji. Funkcja `random_u64` losuje z własnego strumienia wtyczki, niezależnego od losowań wersji Vanilla. Dzięki temu odtworzenie nagrania daje te same wyniki.

W razie awarii, przekroczenia limitu czasu, zwrócenia błędu lub odpowiedzi spoza dozwolonego zakresu serwer użyje dla tej aktualizacji lub odczytu sygnału wyniku z wersji Vanilla. Przy aktualizacji sąsiada odpowiedź spoza zakresu to nieprawidłowa struktura `BlockRuleAnswer`, nieznana akcja lub akcja `set` ze stanem, którego serwer nie zna. Przy odczycie sygnału prawidłowa odpowiedź to dokładnie jedna liczba `i32` z zakresu od 0 do 15. Jeśli wtyczka wyczerpie budżet na tick, obwód może wrócić do siły sygnału z wersji Vanilla jeszcze w trakcie tego ticka.

## Reguły płynów {#fluid-rules}

Zarejestruj dostawcę dla `minecraft:water` lub `minecraft:lava`. Rejestracja obejmuje też wodę w zalanych blokach. Możesz opakować lub zastąpić każdą z dwóch operacji. Użyj maski `1` dla `scheduled_tick`, `2` dla `spread` lub `3` dla obu. Wywołania mogą odczytywać bieżący stan świata, ale nie mogą go zmieniać.

Operacja `scheduled_tick` działa tylko wtedy, gdy zaplanowany tick nadal dotyczy płynu znajdującego się w danym miejscu. Możesz wybrać logikę Vanilla, pozostawić to miejsce bez zmian w tym ticku albo zmienić spadek poziomu płynu, zasięg wyszukiwania spadku terenu, podstawowe opóźnienie i regułę tworzenia źródeł. Operacja `spread` działa tuż przed umieszczeniem płynu w każdym wybranym miejscu. Jeśli odmówisz, serwer pominie to miejsce bez szukania innego.

Przekazanie operacji do logiki Vanilla zwraca znacznik bez wprowadzania zmian. Serwer stosuje ostateczną odpowiedź tylko raz, a w razie błędu lub nieprawidłowej odpowiedzi korzysta z logiki Vanilla. Końcowe przetwarzanie chunków, kolumny bąbelków, losowe ticki lawy i oddziaływanie prądów płynu na byty nie wywołują tego dostawcy.

## Wyznaczanie ścieżek {#pathfinding}

Zarejestruj dostawcę `pathfinding` dla danego typu moba w trybie zastępowania lub opakowywania. Za pomocą `provider_claim_ops` wybierz `find_path`, `node_cost` lub obie operacje. Operacja `find_path` otrzymuje jeden lub więcej kolejnych punktów docelowych typu `BlockPos` bez pola z ich liczbą. Format danych dla jednego celu pozostaje bez zmian. Gdy zwrócisz własną ścieżkę, serwer wybierze cel najbliższy jej ostatniemu punktowi według odległości Manhattan. Przy remisie decyduje kolejność celów w danych wejściowych. Operacja `node_cost` nadal dotyczy tylko wyszukiwań z jednym celem.

Operacja `find_path` zwraca uporządkowaną listę punktów ścieżki typu `BlockPos` lub pustą odpowiedź, jeśli nie ma ścieżki. Aby przekazać operację kolejnemu dostawcy, przekaż oryginalne dane wejściowe do `provider_call_next`. Funkcja `provider_call_vanilla` oraz funkcja `provider_call_next` wywołana po ostatnim dostawcy zwracają zamiast ścieżki jeden bajt o wartości zero, czyli znacznik wersji Vanilla. Wtyczki mogą przekazać znacznik dalej lub go zastąpić, ale nie mogą odczytać ani zmienić ścieżki wyznaczonej przez grę. Jeśli ostateczną odpowiedzią jest znacznik, wywołanie ulegnie awarii lub odpowiedź jest nieprawidłowa, po zakończeniu łańcucha serwer raz wyznaczy ścieżkę według reguł Vanilla bez wyceny węzłów przez wtyczkę. Gdy zwrócisz prawidłową ścieżkę zastępczą, serwer nie szuka kolejnej. Operacja `node_cost` wycenia węzły tylko wtedy, gdy wyszukiwania nie przejęła operacja `find_path`. Zastępuje domyślny dodatkowy koszt rozpatrywanego węzła. Wynik ujemny blokuje węzeł.

## Przegląd dostawców {#providers}

W tabeli znajdziesz funkcję wymaganą przez każdego dostawcę. Zanim z niej skorzystasz, możesz sprawdzić jej dostępność za pomocą `has_feature`.

| Dostawca | Wymagana funkcja | Operacje | Zakres |
| --- | --- | --- | --- |
| `"worldgen"` | `worldgen` | 0 `stage`, 1 `spawn_position`, 2 `locate_structure`, 3 `init`, 4 `shutdown`, 5 `locate_biome`, 6 `base_height` | Generowanie chunków w danym wymiarze w całości lub etapami. Zobacz [Generowanie świata](worldgen.md). |
| `"chunk_storage"` | `dynamic_worlds` | 0 `load`, 1 `save`, 2 `flush` | Starsze operacje zapisu i odczytu całych chunków, których nie można przejąć. Do obsługi przechowywania danych świata użyj `storage_claim`. Pliki magazynu obsługują `storage_file_read_at`, `storage_file_write_at` i `storage_file_size`. Funkcja `storage_current_handle` zwraca uchwyt magazynu przy każdym wywołaniu dotyczącym przechowywania danych. Zobacz [Przechowywanie chunków](../../../../plugins/STORAGE.md). |
| `"mob_ai"` | `providers` | 0 `sense`, 1 `act`, 2 `goal` | Sztuczna inteligencja danego typu moba z fazą tylko do odczytu i fazą wprowadzania zmian oraz cele dodawane przez wtyczki. |
| `"pathfinding"` | `providers` | 0 `find_path`, 1 `node_cost` | Wyznaczanie ścieżek i koszty węzłów dla mobów. |
| `"spawning"` | `providers` | 0 `natural`, 1 `special`, 2 `spawner_block`, 3 `trial_spawner`, 4 `caps`, 5 `raid_wave`, 6 `spawner_minecart` | Naturalne i specjalne mechanizmy pojawiania się mobów. |
| `"combat"` | `providers` | 0 `damage`, 1 `attack_strength`, 2 `invulnerability`, 3 `knockback`, 4 `shield`, 5 `sweep` | Obrażenia, zbroja, zaklęcia, odrzut, ataki zamaszyste, tarcze i okres niewrażliwości na obrażenia. Zobacz [Walka](#combat). |
| `"physics"` | `providers` | 0 `move` | Ruch mobów objętych rejestracją i sterowanych przez serwer przed uwzględnieniem kolizji. |
| `"block_rules"` | `providers` | 0 `neighbor_changed`, 1 `random_tick`, 2 `redstone_power` | Zachowanie bloków dodanych przez wtyczki i bloków z wersji Vanilla. Zobacz [Reguły bloków](#block-rules). |
| `"fluid_rules"` | `providers` | 0 `scheduled_tick`, 1 `spread` | Rozlewanie się wody i lawy w zaplanowanych tickach. Zobacz [Reguły płynów](#fluid-rules). |
| `"loot"` | `providers` | 0 `roll` | Losowania z tabel łupów. Zobacz [Łupy](#loot). |
| `"recipes"` | `providers` | 0 `match` | Dopasowywanie receptur i ich wyniki. Zobacz [Receptury](#recipes). |
| `"trades"` | `providers` | 0 `offers` | Oferty osadników i wędrownych handlarzy. |
| `"auth"` | `providers`, `auth` | 0 `login` | [Bezpośrednie logowanie w trybie offline i zaufane tożsamości lokalne](#authentication). |
| `"permissions"` | `providers` | 0 `check` | Sprawdzanie uprawnień. |
| `"view"` | `providers` | 0 `chunk`, 1 `entity` | Dane wysyłane do poszczególnych graczy, dzięki którym każdy może widzieć inne bloki i przebrania. |
| `"feature"` | `feature_types` | 0 `place` | Własny typ elementu terenu udostępniany przez wtyczkę na potrzeby paczek danych. Zobacz [Typy elementów terenu](worldgen.md#feature-types). |

W [dokumentacji dostawców](api/providers.md) znajdziesz format bajtowy danych wejściowych i wyjściowych każdej operacji.

Obecnie obsługiwane: `"auth"`, `"block_rules"`, `"combat"`, `"feature"`, `"fluid_rules"`, `"loot"`, `"mob_ai"`, `"pathfinding"`, `"permissions"`, `"physics"`, `"recipes"`, `"spawning"`, `"trades"`, `"worldgen"`. Próba zarejestrowania innego dostawcy zwraca `unsupported`, więc wtyczka z odpowiadającym mu atrybutem `@override` się nie załaduje. Serwer wywołuje wszystkie operacje wymienionych dostawców. Rejestracja `"worldgen"` bez `stages:` obejmuje tylko etap `terrain`.

Zarejestruj dostawcę `spawning` dla kategorii mobów z przestrzenią nazw, np. `minecraft:monster`, aby obsłużyć operację `natural`. W przypadku mechanizmów specjalnych wybierz `minecraft:phantom`, `minecraft:patrol`, `minecraft:cat`, `minecraft:zombie_siege` lub `minecraft:wandering_trader` i użyj `special`. Obie operacje zwracają binarną listę NBT (pustą, aby zablokować pojawienie się mobów) lub bajt `0` dla logiki Vanilla. Użyj `provider_claim_ops`, aby włączyć `caps` dla danej kategorii i zmienić jej limit globalny, regionalny lub lokalny. Zarejestruj się dla `minecraft:spawner` lub `minecraft:trial_spawner`, aby w bieżącym cyklu lub przy bieżącej próbie przekazać obsługę danych SpawnData dalej, pominąć je lub zastąpić. Dostawca nie obsługuje pojawiania się mobów podczas generowania chunków.

Zarejestruj osobno `minecraft:spawner_minecart` dla operacji `spawner_minecart` (6, API 1.126). Serwer pyta raz przed rozpoczęciem prób określonych przez `SpawnCount` w danym cyklu. Użyj `cart`, aby podczas wywołania rozróżnić wagoniki, nawet gdy zajmują ten sam blok. Uchwyt nie daje dostępu do bytu. Nie zapisuj go. `world` wskazuje wymiar, a `pos` blok zajmowany przez wagonik. Zwróć bajt `0`, aby użyć `spawn_data`, bajt `1`, aby pominąć wszystkie próby bez ponownego ustawiania czasu oczekiwania, albo nowy tag złożony SpawnData na ten cykl. Jeśli odpowiedź jest błędna lub typ bytu jest nieznany albo wskazuje gracza, serwer używa pierwotnych danych.

Zarejestruj się dla `minecraft:raid`, aby obsłużyć `raid_wave`. Serwer wywołuje tę operację raz, po wybraniu bloku, w którym pojawi się fala, a przed wylosowaniem jej składu. Przekazanie operacji dalej zwraca znacznik wersji Vanilla bez listy wylosowanych mobów. Pominięcie fali przesuwa licznik o jedną falę i zachowuje zwykłe odliczanie. Serwer sprawdza cały proponowany skład względem limitów wersji Vanilla dla każdego typu, poziomu trudności i numeru fali, z uwzględnieniem tego, czy jest to fala dodatkowa. Wlicza też jeźdźców, których standardowo dodaje i umieszcza na wierzchowcach. Pozycje pozostają w obrębie wybranego bloku na wysokości ustalonej przez grę. Host nadal zarządza stanem najazdu, paskiem bossa, efektem omenu i kapitanami, śledzi najeźdźców i zlicza fale.

Jeśli zastąpisz skład patrolu, poprowadzi go pierwszy zaakceptowany rozbójnik. Serwer przygotuje rozbójników do patrolu tak jak w wersji Vanilla. Jeśli zastąpisz wędrownych handlarzy, dla każdego zaakceptowanego handlarza serwer ustawi miejsce zamieszkania, poszuka miejsc dla dwóch lam na smyczach i zresetuje szansę na pojawienie się handlarza.

Dostawca `"physics"` uruchamia `move` podczas ruchu moba objętego rejestracją i sterowanego przez serwer, przed sprawdzeniem kolizji. Zarejestruj się dla konkretnego typu moba z wersji Vanilla. Funkcje opakowujące działają według priorytetu, a przy remisie według kolejności ładowania. Po nich działa wybrana wtyczka zastępująca. Wywołanie ma dostęp tylko do odczytu i otrzymuje aktualną migawkę stanu moba oraz zamierzone przesunięcie. Zwróć wektor o skończonych składowych, najwyżej 10 bloków wzdłuż każdej osi, lub przekaż pierwotny ruch dalej bez zmian. Przy nieprawidłowej odpowiedzi serwer stosuje logikę Vanilla. Kolizje, obrażenia od upadku, działanie bloków oraz ruch graczy, pojazdów i pocisków pozostają zgodne z wersją Vanilla.

## Łupy {#loot}

Dla dostawcy 8 serwer wywołuje operację 0 (`roll`) po wylosowaniu łupów z tabeli objętej rejestracją wtyczki. Zarejestruj się dla jednej tabeli, podając jej pełny identyfikator, np. `minecraft:gameplay/piglin_bartering` lub `minecraft:entities/blaze`. Funkcje opakowujące działają w kolejności malejącego priorytetu, a przy remisie według kolejności ładowania. Po nich działa wybrana wtyczka zastępująca.

Serwer losuje łupy z tabeli przed wywołaniem dostawcy, więc rejestracja nigdy nie zmienia samego losowania w wersji Vanilla. Możesz przekazać operację dalej raz, z oryginalnymi danymi wejściowymi. Funkcja `provider_call_next` przechodzi do kolejnej warstwy lub do logiki Vanilla, a `provider_call_vanilla` zwraca już wylosowane stosy przedmiotów.

Po dodaniu `import calcite.loot_roll.{LootRoll}` użyj `try LootRoll.read(op, input)` w funkcji `@override` lub `try LootRoll.from_input(input)` dla całego bufora z `invocation_input`. W migawce zarówno zapisane narzędzie `tool`, jak i każda rola bytu są opcjonalne. Może na przykład brakować `attacking_player`, a jego profil `player` też jest opcjonalny. Nieznane pola są pomijane. Niewłaściwa operacja, błędne pola lub dodatkowe bajty na końcu powodują błąd `bad_layout`. Przekaż dalej oryginalne bajty bez zmian.

Dane wejściowe zaczynają się od identyfikatora operacji typu `u32` zapisanego w kolejności little-endian. Po nim następuje nienazwany znacznik NBT typu compound. Jeśli dane pole nie dotyczy danego losowania, serwer je pomija.

| Pole | Typ | Znaczenie |
| --- | --- | --- |
| `table` | string | Identyfikator tabeli. |
| `seed` | long | Własne ziarno losowania lub 0, jeśli losowanie korzysta z sekwencji liczb losowych tabeli lub generatora liczb losowych świata. |
| `world` | long | Uchwyt świata. |
| `luck` | float | Wartość szczęścia użyta przy losowaniu. |
| `origin` | lista trzech wartości typu double | Miejsce losowania. |
| `tool` | compound | Narzędzie w postaci zapisanego stosu przedmiotów. |
| `state` | int | Identyfikator stanu bloku w postaci zwracanej przez `block_get`. |
| `damage_type` | string | Rodzaj obrażeń, które zabiły byt, np. `minecraft:player_attack`. |
| `this`, `attacker`, `direct_attacker`, `attacking_player`, `interacting_entity`, `target_entity` | compound | Byty pod nazwami używanymi w wersji Vanilla. |

Każdy byt ma pole tekstowe `type` oraz, jeśli dane są znane, pola `pos` (trzy wartości typu double) i `entity` (uchwyt bytu typu long). Gracz ma też pole `player` z uchwytem gracza typu long oraz pola tekstowe `uuid` i `name`. Przy śmierci moba `this` oznacza tego moba, a `attacking_player` gracza, któremu zaliczono zabicie.

Zwróć nienazwaną listę NBT zapisanych stosów przedmiotów (`id`, `count`, `components`). Pusta lista oznacza brak łupów. Serwer użyje stosów z wersji Vanilla, jeśli wywołanie się nie powiedzie, nie da się odczytać któregoś stosu, stos przekracza limit dla danego przedmiotu lub lista zawiera ponad 1024 stosy. Wywołanie nie może zmieniać świata, a wszystkie dostępne informacje o losowaniu pochodzą z danych wejściowych. Użyj uchwytów, aby rozpoznać byty i graczy znanych ze zdarzeń, albo zachowaj je do późniejszego wywołania. Funkcja `random_u64` losuje z własnego strumienia wtyczki.

Serwer wywołuje dostawcę przy śmierci moba lub gracza, zniszczeniu stojaka na zbroję, handlu wymiennym z piglinami, łowieniu ryb, strzyżeniu, szczotkowaniu, zbieraniu jagód, wycinaniu dyń i uprawie ziemi. Dotyczy to też prezentów i przedmiotów pozostawianych przez moby, wyposażenia mobów, spawnerów prób, skarbców, nagród za postępy oraz polecenia `/loot` ze wskazaną tabelą.

W poniższych przypadkach serwer nie wywołuje dostawcy.

- Przedmioty wypadające z bloków, również przy użyciu `/loot mine`. Zmienisz je za pomocą pola `drops` w zdarzeniu `block_break`.
- Skrzynie, inne pojemniki i pojazdy ze skrzyniami.
- Przedmioty uzyskane przez dozownik po użyciu przedmiotu na bloku, np. po użyciu nożyc na ulu.
- Tabela zagnieżdżona w innej tabeli. Zarejestruj się dla tabeli zewnętrznej.
- Tabela zdefiniowana bezpośrednio w miejscu użycia i przedmiot wyświetlany przez skarbiec.
- Łupy wylosowane przez [instancję live](live-instance.md) lub pochodzące z bytów, które zabiła w ramach własnych wywołań.

Aby dodać pule do tabeli, także jednej z powyższych, użyj [`loot_table_add`](registries.md#loot-tables).

Próba rejestracji dla tabeli z wersji Vanilla w `blocks/`, `chests/`, `barrels/`, `dispensers/` lub `pots/` zwraca `unsupported`. Wyjątkiem są nagrody ze skarbców `minecraft:chests/trial_chambers/reward` i `minecraft:chests/trial_chambers/reward_ominous`. Serwer nie wie, gdzie paczka danych korzysta z własnych tabel, więc rejestracja dla takiej tabeli powiedzie się, nawet jeśli serwer nigdy nie zapyta o nią dostawcy.

## Receptury {#recipes}

Dla dostawcy 9 serwer wywołuje operację 0 (`match`), gdy szuka receptury pasującej do danych przedmiotów. Zarejestruj się dla jednego typu receptur: `minecraft:crafting`, `minecraft:smithing`, `minecraft:smelting`, `minecraft:blasting`, `minecraft:smoking` lub `minecraft:campfire_cooking`. Każdy inny typ zwraca `unsupported`. Funkcje opakowujące działają w kolejności malejącego priorytetu, a przy remisie według kolejności ładowania. Po nich działa wybrana wtyczka zastępująca.

Serwer szuka receptury z wersji Vanilla, zanim zapyta dostawcę. Możesz przekazać operację dalej raz, z oryginalnymi danymi wejściowymi. Funkcja `provider_call_next` przechodzi do kolejnej warstwy lub do logiki Vanilla, a `provider_call_vanilla` zwraca już znalezioną recepturę.

Dane wejściowe zaczynają się od identyfikatora operacji typu `u32` zapisanego w kolejności little-endian. Po nim następuje nienazwany znacznik NBT typu compound.

| Pole | Typ | Znaczenie |
| --- | --- | --- |
| `type` | string | Typ receptury. |
| `world` | string | Identyfikator świata, w którym się to dzieje, np. `minecraft:the_nether`. |
| `inputs` | lista znaczników compound | Zapisany stos przedmiotów dla każdego miejsca, zawsze o liczbie 1, lub pusty znacznik compound dla pustego miejsca. Przy kowalstwie są to szablon, przedmiot bazowy i dodatek. Przy pieczeniu jest to jeden przedmiot. |
| `width`, `height` | int | Tylko przy wytwarzaniu: rozmiar siatki bez pustych wierszy i kolumn na brzegach. |
| `crafter` | byte | Tylko przy wytwarzaniu: 1, jeśli pyta wytwarzacz. |

Jeśli żadna receptura nie pasuje, nie zwracaj żadnych bajtów. W przeciwnym razie zwróć nienazwany znacznik NBT typu compound.

| Pole | Typ | Znaczenie |
| --- | --- | --- |
| `recipe` | string | Identyfikator istniejącej receptury tego typu. |
| `result` | compound | Opcjonalne. Powstający stos przedmiotów, z dowolnymi komponentami. Bez tego pola powstaje to, co z tych przedmiotów daje sama receptura. |
| `remaining` | lista znaczników compound | Opcjonalne, tylko przy wytwarzaniu: co pozostaje w każdym miejscu, w kolejności `inputs`, lub pusty znacznik compound, jeśli nic. Bez tego pola każdy przedmiot pozostawia to samo co w wersji Vanilla. |

Odpowiadaj wyłącznie na podstawie danych wejściowych. Serwer zachowuje odpowiedź dla każdego świata, dopóki nie zmienią się receptury lub rejestracje, i nie podaje, kto wytwarza. Piec lub ognisko pyta ponownie po 20 tickach.

Receptura dodana przez `recipe_add`, w której `calcite:by_claim` ma wartość true, pasuje tylko tam, gdzie wskaże ją rejestracja.

Jeśli wywołanie ulegnie awarii, przekroczy czas, zwróci błąd lub odpowiedź, której nie da się odczytać, informuje o tym dziennik, a obowiązuje receptura z wersji Vanilla. Receptura z `calcite:by_claim` wtedy nie pasuje. Przy następnej zmianie przedmiotów serwer pyta ponownie.

`recipe_match` i tabele łupów, które przetapiają przedmiot, nie pytają dostawcy.

## Handel {#trades}

Dla dostawcy 10 serwer wywołuje operację 0 (`offers`) tylko przy losowaniu nowych ofert. Zarejestruj się dla `minecraft:villager` lub `minecraft:wandering_trader`. Funkcje opakowujące działają w kolejności malejącego priorytetu, a przy remisie według kolejności ładowania. Po nich działa wybrana wtyczka zastępująca. Możesz przekazać operację dalej raz, z oryginalnymi danymi wejściowymi. Funkcja `provider_call_next` przechodzi do kolejnej warstwy lub do logiki Vanilla, a `provider_call_vanilla` zwraca ten sam zestaw ofert z wersji Vanilla bez ponownego losowania.

Po identyfikatorze operacji typu `u32` zapisanym w kolejności little-endian następuje przesyłany bez nazwy znacznik NBT typu compound z polami tekstowymi `trader` i `profession` oraz polem `level` typu int. Wędrowni handlarze mają profesję `minecraft:none` i poziom 1. Zwróć nienazwaną listę NBT zawierającą zapisane oferty w postaci znaczników typu compound z polami `buy`, `sell`, opcjonalnym `buyB` oraz zapisanymi polami ceny, zapasów i punktów doświadczenia. Pusta lista usuwa cały zestaw ofert. W razie awarii lub nieprawidłowej listy serwer użyje ofert z wersji Vanilla. Serwer nadal odpowiada za uzupełnianie zapasów, ceny, płatności i punkty doświadczenia.

W `@override` przekaż `op` i `input` do `TradeDraw.read`. Przy bezpośrednim wywołaniu użyj `TradeDraw.from_input` z danymi zawierającymi identyfikator operacji. Ta funkcja pobiera odpowiedź z `call_next` i dodaje książkę na końcu listy ofert bibliotekarza na poziomie 2.

```calx
import calcite.{AbiError}
import calcite.trade_offers.{TradeDraw, TradeItem, TradeOffer, read_offers, write_offers}

fn add_book(op: u32, input: List<u8>, delegated: List<u8>) -> List<u8> ! AbiError {
    let draw = try TradeDraw.read(op, input)
    if draw.profession != "minecraft:librarian" or draw.level != 2 { return delegated.copy() }
    var offers = try read_offers(delegated)
    var book = TradeOffer.new(TradeItem.new("minecraft:emerald"), TradeItem.new("minecraft:book"))
    book.buy_b = some(TradeItem.new("minecraft:leather", 2))
    book.xp = 3
    offers.push(book)
    return try write_offers(offers)
}
```

`read_offers` zwraca niezależne kopie w kolejności losowania. Każdy `TradeItem` obejmuje od 1 do 99 sztuk. Składniki wskazane dla przedmiotów użytych do zapłaty muszą być dokładnie zgodne. Tylko w wyniku można usunąć składnik za pomocą pustego znacznika złożonego pod kluczem rozpoczynającym się od `!`. `write_offers` sprawdza zapisane liczby i stosuje limit 1 MiB osobno dla rozmiaru po zakodowaniu oraz naliczonego zużycia pamięci. Serwer sprawdza nazwy przedmiotów i składników oraz oblicza cenę dla klienta.

W tej ofercie klient płaci cztery szmaragdy za kompas z własną nazwą i połyskiem zaklęcia.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.trade_offers.{TradeCosts, TradeItem, TradeOffer}

pub fn custom_trade(ctx: RegionCtx) -> TradeOffer ! AbiError {
    var compass: ItemEdit = try new_item("minecraft:compass")
    try compass.named("North Star")
    try compass.glint(true)
    let emeralds = try new_item("minecraft:emerald", 4)
    var costs = TradeCosts.new()
    try costs.add(try TradeItem.cost(ctx, emeralds))
    return try costs.offer(try TradeItem.result(ctx, compass))
}
```

Przy zapłacie musi się zgadzać wartość każdego jawnie ustawionego składnika, nawet jeśli jest to domyślna wartość przedmiotu. Użyj `reset`, aby pominąć ten składnik w cenie. Użyj `item.edit(ctx)`, aby zamienić przedmiot użyty do zapłaty lub wynik z powrotem w `ItemEdit`. Nie uda się to dla kosztu, którego liczba przekracza limit stosu. Koszt nie może usuwać składników. Po `remove_data` wywołaj też `reset("custom_data")`. Konwersja odrzuca `calcite:inactive_enchantments` na najwyższym poziomie oraz dodatkowe pola zapisanych danych.

`TradeCosts.new()` zaczyna od pustej listy. `offer.costs()` pobiera koszty z oferty. `add` dopisuje koszt na końcu, a `replace` zastępuje listę. `items()` zwraca kopię w tej samej kolejności. `remove(0)` usuwa pierwszy koszt i go zwraca. `costs.offer(sell)` i `offer.with_costs(costs)` wymagają jednego lub dwóch kosztów.

`offer.adjust_item(ctx, item)` kopiuje prawidłowy stos i zmienia tylko liczbę przedmiotów zgodnie z zapisanymi warunkami oferty i limitem tego stosu. Zapasy i dane klienta pozostają bez zmian. Wywołuje `trade_price`, dostępne od API 1.140.

`offer.adjusted_buy(ctx)` podaje pierwszy koszt z zapisaną korektą, a `offer.villager_buy(ctx, 10, some(0))` liczy go dla klienta z reputacją 10 i efektem Bohater wioski I. Pomiń ostatni argument, jeśli nie ma efektu. Obie metody zwracają kopię z uwzględnieniem popytu i limitu stosu. Nie zmieniają drugiego kosztu, nie sprawdzają zapasów ani nie otwierają menu. Obie metody wywołują `trade_price` dla jednej oferty.

Ustaw `offer.keep_special_price = true`, aby zachować `special_price` przy zmianie klienta i uzupełnianiu zapasów. Reputacja i efekt Bohater wioski nie dadzą wtedy zniżek ani dopłat. Popyt nadal może zmienić cenę. Ustaw mnożnik na zero, aby go też pominąć.

Zanim użyjesz `keep_special_price` lub `trade_price`, sprawdź, czy `ctx.abi_version()` zwraca co najmniej `0x1008c` (API `1.140`). Starsze serwery akceptują `api_version` z tym samym numerem wersji głównej. Odrzucają flagę już podczas losowania oferty, więc następny klient może zmienić cenę specjalną bez ostrzeżenia. Vanilla również ignoruje tę flagę.

Aby obliczyć cenę w regionie, przekaż wartość `i64` z `weighted()` bezpośrednio do `villager_buy`. Ten przykład zakłada, że klient nie ma efektu Bohater wioski. Jeśli brakuje plotek lub wpisu dla klienta, reputacja wynosi zero. Błędy odczytu są przekazywane dalej.

```calx
import calcite.{AbiError, Entity, RegionCtx, STATUS_UNSUPPORTED, Uuid}
import calcite.gossip.{VillagerGossip}
import calcite.trade_offers.{TradeItem, TradeOffer}

pub fn customer_quote(ctx: RegionCtx, villager: Entity, customer: Uuid, offer: TradeOffer) -> TradeItem ! AbiError {
    if (try ctx.abi_version()) < 0x1008c { fail AbiError { code: STATUS_UNSUPPORTED } }
    var reputation: i64 = 0
    if let saved = try VillagerGossip.read(ctx, villager) {
        if let points = saved.by_target.get(customer) { reputation = points.weighted() }
    }
    return try offer.villager_buy(ctx, reputation)
}
```

Szczegóły znajdziesz w dokumentacji [funkcji dostawców](api/provider.md) i [dostawców](api/providers.md).
