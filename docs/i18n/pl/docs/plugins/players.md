---
title: Gracze
description: Jak wyszukiwać graczy, sprawdzać ich położenie, wysyłać im wiadomości, teleportować ich i zmieniać ich stan.
---

# Gracze

Wtyczka odwołuje się do gracza za pomocą uchwytu `Player`. Funkcja obsługi zdarzenia pobiera go z samego zdarzenia (`e.player("player")`). Do wyszukiwania graczy służą funkcje `server_players`, `player_by_name` i `player_by_uuid`. Uchwyt jest ważny przez jedną sesję. Gdy gracz opuści serwer, `player_online` zwraca fałsz, a pozostałe wywołania kończą się błędem `stale_handle`.

Gracz na ekranie śmierci jest nadal online. Można odczytać jego ekwipunek, głód, doświadczenie i postępy, ale wywołania, które je zmieniają lub używają encji gracza, kończą się błędem `stale_handle`, dopóki gracz się nie odrodzi. Starsze wersje Calcite odrzucają także odczyty.

Aby odczytać stan żywego gracza, zaimportuj `calcite.player_history.{PlayerHistory}` i wywołaj `try PlayerHistory.read(ctx, player)` w funkcji obsługi regionu, serwera lub live. Otrzymasz wynik z ekranu śmierci, czas snu, wyczerpanie, poprzedni tryb gry, jeśli jest znany, informację o obejrzeniu napisów końcowych oraz ostrzeżenia od sculkowych wrzeszczyków. Miejsce ostatniej śmierci i wybrany punkt odrodzenia mogą być nieznane. Identyfikator wymiaru i pozycja bloku nie gwarantują bezpiecznego odrodzenia.

Wywołanie odczytuje raz cały złożony znacznik NBT bytu. Obowiązują te same ograniczenia regionu i limit 1 MiB co w `entity_nbt_read`. W ramach wywołania używaj ponownie wyniku. Jeśli masz już znacznik, użyj `PlayerHistory.from_nbt(tag)`.

```calx
import calcite.{AbiError, GAME_MODE_ADVENTURE, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell, to_bytes}
import std.nbt.{Tag}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    join: Join
}

// Everyone joins in adventure mode, on the lobby team, with bread in the
// first hotbar slot if it's empty.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if try ctx.player_game_mode(player) != GAME_MODE_ADVENTURE {
        try ctx.player_set_game_mode(player, GAME_MODE_ADVENTURE)
    }
    try ctx.team_create(String("lobby"))
    try ctx.player_set_team(player, String("lobby"))
    let bag = try ctx.player_inventory(player)
    if (try ctx.inventory_get(bag, 0)).is_empty() {
        var bread = LinkedMap<String, Tag>()
        bread.insert(String("id"), Tag.String(String("minecraft:bread")))
        bread.insert(String("count"), Tag.Int(3))
        try ctx.inventory_set(bag, 0, to_bytes(Tag.Compound(bread)))
    }
    let name = try ctx.player_name(player)
    try tell(ctx, player, Text.plain("Welcome, {name}"))
}
```

Wtyczka prosi o uprawnienia `events`, `player_admin` i `world_write` w pliku `plugin.toml`. Serwer przyznaje je na żądanie.

Serwer umieszcza zmiany w kolejce. Po zakończeniu obsługi zdarzenia wprowadza je w kolejności zgłoszeń. Kolejne odczyty w tym samym wywołaniu uwzględniają już większość zmian. Na przykład `player_game_mode` zwraca nowy tryb gry od razu po wywołaniu `player_set_game_mode`. Wyjątki dotyczą m.in. doświadczenia, prefiksów, sufiksów i skórek. Opisano je poniżej.

## Regiony {#regions}

Większość funkcji działa tylko na graczach w regionie, z którego pochodzi wywołanie. W przypadku gracza spoza tego regionu zwracają błąd `out_of_region`. Zdarzenie dotyczące gracza jest obsługiwane w jego regionie. Funkcje wyszukiwania i sprawdzania danych gracza (`player_by_name`, `player_by_uuid`, `player_online`, `player_name`, `player_uuid`) działają w dowolnym regionie, w instancji globalnej i w wątku sieciowym.

## Wyszukiwanie graczy {#finding-players}

| Wywołanie | Wynik | Możliwe błędy |
| --- | --- | --- |
| `player_by_uuid(uuid)` | Gracz o podanym UUID. Jeśli nie ma go na serwerze, funkcja szuka go wśród graczy znanych z wcześniejszych sesji. | `not_found`. `wrong_phase` podczas ładowania wtyczki. |
| `player_by_name(name)` | Jak wyżej, ale wyszukuje gracza po nazwie bez rozróżniania wielkości liter. | `not_found`. `wrong_phase` podczas ładowania wtyczki. |
| `player_online(player)` | Czy gracz był na serwerze na początku ticka. Dla uchwytu z wcześniejszej sesji funkcja zawsze zwraca fałsz. | `wrong_phase` podczas ładowania wtyczki. |
| `player_name(player)` | Nazwa gracza. | `stale_handle`, jeśli serwer nie zna gracza. |
| `player_uuid(player)` | UUID gracza. | `stale_handle`. |
| `player_locale(player)` | Język ustawiony w kliencie, np. `en_us`. W wątku sieciowym funkcja działa dla każdego gracza obecnego na serwerze. | `stale_handle`. `out_of_region` przy wywołaniu z regionu lub instancji globalnej, jeśli gracz jest w innym regionie. |

Uchwyt gracza, który był już kiedyś na serwerze, ale teraz nie jest połączony, działa tylko z funkcjami `player_name`, `player_uuid` i `player_online`.

## Profile kont {#account-profiles}

Od wersji API 1.160 zapytania przez `player_profile_by_name` lub `player_profile_by_uuid` możesz dodawać do kolejki tylko z `GlobalCtx` lub z `ServerCtx` z uprawnieniem `whole_world`. Najpierw poproś o `events` i `net_http` i zasubskrybuj `"player_profile_result"`. Nazwa może zawierać od 1 do 16 liter ASCII, cyfr lub znaków podkreślenia.

Zapytania są niedostępne w dostawcach, obsłudze usług, podpowiedziach poleceń, instancjach live i `server_stopping` oraz podczas wyładowywania wtyczki. Jeśli polecenie odpowie błędem, serwer odrzuci zapytania dodane przez nie do kolejki.

Każde przyjęte zapytanie zwraca dodatnią wartość `i64` odpowiadającą polu `request` w zdarzeniu. Serwer pobiera z kolejki do 4 zapytań na tick i wysyła najwyżej 1 do usług kont. Każde zapytanie wlicza się do limitu 8 na wtyczkę i 64 na cały serwer aż do zakończenia dostarczania wyniku. Pełna kolejka powoduje zwrócenie `budget_exceeded`.

Przeładowanie lub wyłączenie wtyczki kończy dostarczanie wyników. Trwające wywołania usług zajmują miejsca do chwili odebrania odpowiedzi przez serwer.

Zapytania korzystają z tej samej pamięci podręcznej profili o ograniczonej pojemności co `/fetchprofile`. Wyszukiwanie po nazwie może odczytać ważne powiązanie z UUID. Nie tworzy tożsamości offline ani nie zmienia zapisanych użytkowników czy ich kolejności według ostatniego użycia. Użyj `cache_only: true`, aby uniknąć zapytań sieciowych.

Odczytaj zdarzenie za pomocą `ProfileResult.read(e)`. Przy statusie `ok` pole `profile` zawiera UUID, nazwę i właściwości z opcjonalnymi podpisami. Właściwości mają kolejność ze zdarzenia, która może się różnić od kolejności w odpowiedzi usługi. `cached` obejmuje też zapisane odpowiedzi negatywne. `not_found` oznacza, że żadne konto nie pasuje, a przy `cache_only`, że nie ma go w pamięci podręcznej. `io_error` oznacza, że usługi kont zawiodły, co nic nie mówi o koncie. Gdy odrzucą zapytanie, bo było ich zbyt wiele, serwer przez 60 sekund nie wysyła do nich zapytań, a po trzech błędach z rzędu przez 30 sekund. W tym czasie zapytanie, które ich potrzebuje, od razu otrzymuje `io_error`. W zdarzeniu `budget_exceeded` oznacza, że profil był za duży do wysłania.

Ten przykład wymaga też `commands`. Osoba wykonująca polecenie otrzymuje numer zapytania. Serwer zapisuje w dzienniku liczbę właściwości lub status wyniku.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}
import calcite.profiles.{ProfileResult}

@plugin(id: "profilecheck", api: "1.160")
pub struct ProfileCheck {
    lookup: Lookup
    ready: Ready
}

@command("cachedprofile")
pub fn lookup(ctx: GlobalCtx, name: String) -> Text ! Text {
    let request = try ctx.player_profile_by_name(name, cache_only: true)
    return Text.plain("Queued request {request}")
}

@on("player_profile_result")
pub fn ready(ctx: GlobalCtx, e: Event) ! AbiError {
    let result = try ProfileResult.read(e)
    if let profile = result.profile {
        let count = profile.properties.len()
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned {count} properties")
    } else {
        try ctx.log(LOG_LEVEL_INFO, "Request {result.request} returned status {result.status}")
    }
}
```

## Odczytywanie danych gracza {#reading-a-player}

| Wywołanie | Wynik | Możliwe błędy |
| --- | --- | --- |
| `player_location(player)` | Struktura `Location` zawierająca uchwyt świata, współrzędne `x`, `y`, `z` oraz kąty `yaw` i `pitch`. | `out_of_region`, `stale_handle`. |
| `player_game_mode(player)` | `GAME_MODE_SURVIVAL`, `GAME_MODE_CREATIVE`, `GAME_MODE_ADVENTURE` lub `GAME_MODE_SPECTATOR`. | `out_of_region`, `stale_handle`. |
| `player_abilities(player)` | Struktura `Abilities` z polem `flags` (1 – niewrażliwość na obrażenia, 2 – lot, 4 – możliwość latania, 8 – tryb kreatywny z natychmiastowym niszczeniem bloków i bez zużywania przedmiotów) oraz polami `fly_speed` i `walk_speed`. | `out_of_region`, `stale_handle`. |
| `player_experience(player)` | Struktura `ExperienceStatus` ze stanem z początku wywołania funkcji zwrotnej. Zawiera zatwierdzony poziom `level`, stopień wypełnienia paska `progress` i zapisaną sumę punktów `total` (`XpTotal`). Nie uwzględnia oczekujących zmian z `player_give_experience`. | `wrong_phase`, jeśli migawka jest niedostępna. `out_of_region`, `stale_handle`. |
| `player_enchantment_seed(player)` | Odczytuje ziarno stołu do zaklinania gracza z początku wywołania. | `wrong_phase` przy braku migawki. `out_of_region`, `stale_handle`. |
| `player_advancement_done(player, id)` | Czy gracz zdobył dany postęp, np. `minecraft:story/root`. Funkcja zwraca `false` tylko dla znanego postępu, którego gracz jeszcze nie zdobył. | `bad_argument` dla nieprawidłowego identyfikatora, `not_found` dla nieznanego postępu. `wrong_phase`, jeśli migawka jest niedostępna. `out_of_region`, `stale_handle`. |
| `player_advancement(player, id)` | Stan gracza w jednym postępie z czasem zaliczenia każdego kryterium. Interpretuje go `AdvancementProgress.read`: zobacz [Postępy](#advancements). | `bad_argument`, `not_found`, `budget_exceeded`, `unsupported`, `out_of_region`, `stale_handle`. |
| `advancement_ids()`, `advancement_read(id)` | ID wszystkich postępów oraz dane jednego z nich: nazwa, kryteria i wymagania, miejsce w drzewie i sposób wyświetlania. Zakres serwera z `whole_world`. W regionie to samo podają `advancement_list` i `advancement_info`: zobacz [Postępy](#advancements). | `not_found` dla nieistniejącego postępu, `wrong_phase` w każdym innym zakresie. |
| `advancement_load(id, json, keep)`, `advancement_remove(id)` | Dodawanie postępu podczas działania serwera i usuwanie go z tego, co zachowuje świat. Jest dostępny od razu, więc jedno wywołanie może go dodać, przyznać i znów usunąć, a gracz zobaczy powiadomienie. Znika po `/reload` lub ponownym uruchomieniu, chyba że `keep` zachowało go w świecie. Zakres serwera z `whole_world` i `world_write`. | `conflict`, jeśli ID jest zajęte, `bad_argument`, jeśli nie jest to postęp, `wrong_phase` w każdym innym zakresie. |
| `player_advancement_read(player, id)`, `player_advancement_change(player, id, criterion, grant)` | Jak daleko gracz jest z postępem i kiedy spełnił każde kryterium, a także przyznanie lub odebranie kryterium. Zakres serwera z `whole_world`. | `not_found` dla nieistniejącego postępu, `stale_handle`, `wrong_phase` w każdym innym zakresie. |
| `player_entity(player)` | Uchwyt `Entity` bytu gracza, który można przekazać do `entity_snapshot`. Traci ważność po odrodzeniu gracza, zmianie świata lub opuszczeniu serwera. | `unsupported`, jeśli byt gracza jeszcze nie istnieje. `out_of_region`, `stale_handle`. |
| `player_inventory(player)` | Ekwipunek gracza dostępny na czas tego wywołania. Zobacz [Ekwipunki](inventories.md). | `out_of_region`, `stale_handle`. |
| `player_selected_slot(player)` | Indeks slotu wybranego na pasku szybkiego dostępu, od `0` do `8`. Numeracja odpowiada slotom paska w `player_inventory`. | `out_of_region`, `stale_handle`. |
| `player_merchant(player)` | Struktura `Merchant` opisująca otwarte okno handlu. Zawiera uchwyt `entity` handlarza, doświadczenie handlowe `xp` i poziom `level` osadnika oraz pole `flags` (1 – osadnik, a nie wędrowny handlarz, 2 – ma stanowisko pracy). U wędrownego handlarza `xp` i `level` wynoszą 0. | `not_found`, jeśli gracz nie ma otwartego okna handlu. `out_of_region`, `stale_handle`. |

Dla jednego chunka użyj `player_chunk_sent(player, chunk_x, chunk_z)`. Dla kilku wywołaj raz `player_sent_chunks(player)` i użyj `contains(x, z)`, `contains_key(key)` lub `next()`. Chunk oczekujący na pierwszą wysyłkę jest pomijany, nawet jeśli serwer już śledzi jego byty. Wywołania nie wczytują chunków ani nie czekają na klienta. Migawka pozostaje bez zmian. Chunk, który trzeba wysłać ponownie, nie liczy się jako wysłany, dopóki czeka. W `chunk_watch` instancji na żywo chunki, które zaraz zostaną wysłane, jeszcze się nie liczą.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.sent_chunks.{SentChunks}

pub fn visible(ctx: RegionCtx, p: Player) -> i32 ! AbiError {
    var chunks = try SentChunks.read(try ctx.player_sent_chunks(p))
    var count = 0
    while let chunk = chunks.next() {
        if chunk.z < 0 { count += 1 }
    }
    return count
}
```

Każdy wynik `next()` zawiera świat, X i Z. `key()` zapisuje X w dolnych 32 bitach, a Z w górnych. `rewind()` wraca na początek. Zwraca `stale_handle` dla gracza, który wyszedł albo zginął i nie jest w żadnym świecie, `out_of_region` dla gracza w innym regionie, `wrong_phase`, gdy klient jest ponownie konfigurowany lub gracz zmienia świat, `not_found`, gdy widok jest ukryty podczas zapisu lub odtwarzania, oraz `unsupported` w wywołaniu, które nie ma dostępu do połączenia.

## Książka receptur {#recipe-book}

Użyj `RecipeBook.read(ctx, player)` w wywołaniu regionalnym, serwerowym lub na żywo, które pozwala odczytać encję gracza. Funkcja odczytuje cały tag złożony za jednym razem. Obowiązuje limit 1 MiB z `entity_nbt_read`. Jeśli masz już ten tag, użyj `RecipeBook.from_nbt(tag)`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.recipe_book.{RecipeBook}

pub fn highlighted(ctx: RegionCtx, player: Player, id: String) -> bool? ! AbiError {
    let book = (try RecipeBook.read(ctx, player)) else return none
    return some(book.highlighted.contains(id))
}
```

Gdy brakuje `recipeBook`, wynikiem jest `none`. Pusta książka zawiera dwa puste zbiory. `known` zawiera poznane receptury, a `highlighted` te nadal oznaczone do wyświetlenia. Każdy zbiór zachowuje zapisaną kolejność identyfikatorów z przestrzenią nazw. Po ponownym wczytaniu w obu zbiorach mogą pozostać identyfikatory usuniętych receptur. Znajomość receptury nie oznacza, że gracz może wytworzyć przedmiot.

Dla `crafting`, `furnace`, `blast_furnace` i `smoker` pola `open` i `filtering` informują, czy dana karta jest otwarta i czy gracz włączył filtr receptur, z których może teraz skorzystać.

## Postępy {#advancements}

`calcite.advancements` odczytuje postępy wczytane przez serwer po zastosowaniu wszystkich paczek danych oraz stan gracza w jednym z nich. Używaj go w wywołaniu regionalnym, serwerowym lub na żywo z API 1.171.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.advancements.{Advancement, AdvancementProgress}

pub fn to_go(ctx: RegionCtx, player: Player) -> String ! AbiError {
    let goal = try Advancement.read(ctx, "minecraft:adventure/adventuring_time")
    let progress = try AdvancementProgress.read(ctx, player, goal.id)
    if progress.done { return String("Done") }
    return "{progress.remaining().len()} of {goal.criteria.len()} criteria to go"
}
```

`Advancement.ids(ctx)` podaje identyfikatory wszystkich wczytanych postępów, także tych od receptur. `Advancement.read` daje `name` postępu w postaci wyświetlanej na czacie, jego `criteria` i miejsce w drzewie: `parent`, `root` i bezpośrednie `children`. `requirements` zawiera grupy kryteriów, a gracz potrzebuje jednego z każdej grupy. `display` ma wartość `none`, jeśli postęp nigdy nie jest wyświetlany. `root` ma wartość `none`, jeśli któryś przodek nie jest wczytany.

`AdvancementProgress.read` podaje w `done`, czy gracz zdobył postęp. `awarded()` i `remaining()` dzielą kryteria, a `obtained(criterion)` podaje czas w milisekundach od 1970 roku UTC. Gra zapisuje pełne sekundy, więc milisekundy znikają, gdy gracz dołączy ponownie lub paczki danych zostaną przeładowane. Oba wyniki są kopiami. Po zmianie odczytaj je ponownie.

Nieznany postęp daje `not_found`, a błędnie sformatowany identyfikator `bad_argument`. Wynik powyżej 1 MiB daje `budget_exceeded`, a wywołanie bez dostępu do danych serwera lub połączenia gracza `unsupported`. Używane są tu wywołania `advancement_list`, `advancement_info` i `player_advancement`.

Natywna wtyczka może też zmieniać stan w swojej [instancji live](live-instance.md#players). `progress.award(ctx, criterion)` zalicza w niej graczowi kryterium, a `progress.revoke(ctx, criterion)` je cofa. Obie funkcje zwracają, czy coś się zmieniło. Po cofnięciu nagrody pozostają.

## Zmiana stanu gracza {#changing-a-player}

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `player_send(player, text, overlay)` | Wysyła wiadomość systemową. Jeśli włączysz opcję `overlay`, wyświetla tekst nad paskiem szybkiego dostępu. Parametr `text` to komponent tekstowy NBT, który tworzy `Text.component`. Funkcja pomocnicza `tell` upraszcza wysyłanie wiadomości. | `bad_layout`, jeśli `text` nie jest w formacie NBT, `bad_argument`, jeśli nie jest komponentem tekstowym lub zajmuje ponad 1 MiB. `stale_handle`, jeśli gracz właśnie opuszcza serwer. |
| `player_send_to(uuid, text, overlay)` | Czy gracz jest online. Od wersji 1.186 API wysyła to samo na podstawie UUID, z dowolnego regionu lub instancji globalnej. Funkcja pomocnicza `kit.tell_uuid` upraszcza wywołanie. | 0 zamiast błędu, jeśli gracz nie jest online lub właśnie wychodzi. `bad_layout` i `bad_argument` tak jak w `player_send`. |
| `player_teleport(player, to)` | Przenosi gracza do miejsca określonego przez `Location`. W obrębie regionu teleportacja następuje natychmiast. W przeciwnym razie serwer przekazuje gracza do regionu docelowego po wczytaniu jego chunków. Wymaga `world_write`. | `bad_argument`, jeśli dowolna współrzędna, kąt obrotu lub kąt nachylenia nie jest liczbą skończoną albo współrzędne wykraczają poza dozwolony zakres. Dla X i Z zakres wynosi od -30 000 000 włącznie do 30 000 000 wyłącznie, a dla Y od -20 000 000 włącznie do 20 000 000 wyłącznie. `bad_handle`, jeśli `to.world` nie wskazuje świata. `stale_handle`, jeśli świat nie jest wczytany lub gracz nie żyje, odradza się albo opuszcza serwer. `denied` podczas obsługi `"player_teleport"`. W tej sytuacji zmień pole `to` samego zdarzenia. |
| `player_teleport_request(player, to)` | Zleca teleportację gracza, gdy docelowe chunki będą gotowe. Wymaga subskrypcji `player_teleport_result`. Żądanie czeka na barierę także w tym samym regionie. Poza własnym wywołaniem lub bez subskrypcji zwraca `wrong_phase`, a przy 8 podróżach oczekujących dla tego gracza lub 256 na serwerze (łącznie dla wszystkich wtyczek) `budget_exceeded`. | Te same kontrole gracza i celu co w `player_teleport`. Wymaga `world_write`. |
| `player_move_by(player, by)` | Przesuwa gracza o podany wektor w bieżącym świecie, tak jak `/tp @s ~100 ~ ~`. Klient dodaje przesunięcie do aktualnego położenia gracza, więc gracz może dalej iść i się rozglądać. Zwykłe wywołanie `player_teleport` przerywa te czynności. Użyj tej funkcji do przenoszenia gracza między podobnie wyglądającymi miejscami. Wymaga `world_write`. | Te same błędy co w `player_teleport`. Funkcja zwraca `bad_argument`, jeśli któraś ze składowych przesunięcia nie jest liczbą skończoną lub wynik wykracza poza podane granice. |
| `player_teleport_cost(player, to, levels)` | Dodaje do kolejki żądanie teleportacji za `levels` poziomów doświadczenia. Wymaga `world_write`. Przy koszcie zerowym działa jak `player_teleport`. Przy płatnej teleportacji serwer ponownie sprawdza liczbę poziomów i pobiera opłatę dopiero po dotarciu gracza na miejsce. Można zmienić współrzędne w obrębie wskazanego świata. Serwer nie pobiera opłaty, jeśli teleportację anulowano, przekierowano gracza do innego świata, docelowy chunk nie jest wczytany lub w chwili teleportacji gracz ma za mało poziomów. | Te same błędy co w `player_teleport`, a także `bad_argument` przy ujemnym koszcie, `denied`, jeśli w chwili zgłoszenia gracz ma za mało poziomów, i `wrong_phase`, jeśli migawka doświadczenia jest niedostępna. |
| `player_teleport_cost_points(player, to, points)` | Dodaje do kolejki żądanie teleportacji za `points` punktów doświadczenia. Każdy punkt ma tę samą wartość niezależnie od poziomu. Liczą się punkty potrzebne do osiągnięcia bieżącego poziomu oraz punkty na pasku. Pole `total` nie jest brane pod uwagę. Poza tym funkcja działa jak `player_teleport_cost`. Pobiera opłatę dopiero po dotarciu na miejsce i wymaga `world_write`. | Te same błędy co w `player_teleport_cost`. Funkcja zwraca `denied`, jeśli w chwili zgłoszenia gracz ma za mało punktów. |
| `player_set_game_mode(player, mode)` | Zmienia tryb gry tak jak `/gamemode`. Wymaga `player_admin`. | `bad_argument` dla nieznanego trybu. |
| `player_heal(player, amount)` | Po pomyślnym zakończeniu wywołania przywraca żywemu graczowi w tym regionie podaną liczbę punktów zdrowia, nie przekraczając aktualnego maksimum. Wymaga `world_write`. Klient otrzymuje informację o zmianie w standardowym pakiecie stanu zdrowia. Funkcję można wywołać podczas obsługi `item_consumed`. | `bad_argument`, jeśli podana wartość jest ujemna lub nie jest liczbą skończoną. Funkcja nie wskrzesza gracza. |
| `player_spin_attack(player, ticks, damage, item)` | Po udanym wywołaniu żywy gracz rozpoczyna atak obrotowy na 1 do 1200 ticków. Nowy atak zastępuje poprzedni, także ten z trójzębu, a 0 ticków go kończy. Podaj skończone, nieujemne obrażenia podstawowe. Przekaż stos NBT lub pusty ciąg bajtów dla ataku bez broni. Kopia nie zużywa przedmiotów w rękach. Przekazany w ten sposób topór nie wyłącza tarczy, a w ataku bez broni miecz w głównej ręce nadal może wykonać zamaszysty cios. Wywołanie nie daje pędu, nie unosi i nie odtwarza dźwięku. Obrót kończy się po zderzeniu, po upływie czasu lub gdy gracz staje się obserwatorem. Wymaga `world_write`. | `denied` dla obserwatora lub gracza, który na czymś jedzie, z wyjątkiem 0 ticków. `bad_argument` dla błędnych wartości, `bad_layout` dla bajtów, które nie są NBT. `stale_handle` dla gracza martwego lub wychodzącego, `out_of_region` dla gracza, którego tu nie ma, `unsupported` dla gracza bez bytu. `wrong_phase`, jeśli serwer nie może jeszcze odczytać stosu. Nieudane wywołanie, odrodzenie lub zmiana świata odrzuca żądanie. |
| `player_give_experience(player, points)` | Po pomyślnym zakończeniu wywołania przyznaje żywemu graczowi w tym regionie punkty doświadczenia, tak jak `/xp add <player> <points> points`. Serwer aktualizuje poziom, pasek i sumę punktów, po czym ponownie wysyła je do klienta. Ujemna wartość `points` odejmuje punkty. Ich liczba nie spadnie poniżej 0. Wymaga `world_write`. | `stale_handle` lub `out_of_region`, jeśli gracza nie ma w tym regionie lub nie ma on bytu. |
| `player_give_levels(player, levels)` | Po pomyślnym zakończeniu wywołania przyznaje pełne poziomy, tak jak `/xp add <player> <levels> levels`. Stopień wypełnienia paska pozostaje bez zmian. Ujemna wartość `levels` odejmuje poziomy. Dolną granicą jest poziom 0 z pustym paskiem. Wymaga `world_write`. | `stale_handle` lub `out_of_region`, jeśli gracza nie ma w tym regionie lub nie ma on bytu. |
| `player_set_experience(player, experience)` | Zastępuje poziom, stan paska i zapisaną sumę punktów. Aby dokładnie odtworzyć poprzedni stan, np. po minigrze, przekaż odczytaną wcześniej strukturę `ExperienceStatus`. Funkcja nie odtwarza dźwięku awansu. Wymaga `world_write`. | `bad_argument`, jeśli poziom wykracza poza zakres od 0 do 238609311, stopień wypełnienia paska jest mniejszy od 0 lub większy bądź równy 1 albo suma jest ujemna. |
| `player_show_experience(player, level, progress)` | Wyświetla inny poziom i stan paska tylko w kliencie danego gracza, np. na potrzeby odliczania. Nie zmienia doświadczenia gracza. Efekt utrzymuje się do następnego wysłania rzeczywistego stanu doświadczenia. Aby go przywrócić wcześniej, wyświetl wartości odczytane przez `player_experience`. | `bad_argument`, jeśli poziom jest ujemny lub stopień wypełnienia paska wykracza poza zakres od 0 do 1. |
| `player_set_enchantment_seed(player, seed)` | Ustawia ziarno po udanym wywołaniu. Otwarty stół odświeża oferty w następnym takcie. Ten sam przedmiot, ziarno i biblioteczki dają te same oferty. Wymaga `world_write`. | `stale_handle` lub `out_of_region`, gdy gracz jest nieobecny lub nie ma bytu. |
| `player_merchant_reset(player)` | Losuje nowe oferty osadnika, z którym gracz właśnie handluje, i wyświetla je wraz z cenami. Stosuje te same zasady co podstawowa wersja gry przy losowaniu pierwszych ofert dla danego zawodu i poziomu osadnika. Zmiana następuje po zakończeniu wywołania, o ile okno jest nadal otwarte. Wymaga `world_write`. Wtyczka decyduje, którym osadnikom można zmienić oferty, więc najpierw sprawdź wynik `player_merchant`. | `not_found`, jeśli gracz nie ma otwartego okna handlu. `bad_argument`, jeśli handluje z wędrownym handlarzem. |
| `player_merchant_preview(player, channel)` | `world_write`, `modded_clients`. Rezerwuje przyszłe oferty i wysyła podgląd, jeśli menu tego samego osadnika jest nadal otwarte, a klient zgłosił kanał. Dane zawierają 0 dla pustej listy lub 1 i oferty zapisane w formacie podstawowej gry. Oferty są zapisywane i odblokowywane przy awansie. Brak `protocol` w `plugin.toml` powoduje zwrócenie `unsupported`. Oferty są losowane w miejscu pobytu osadnika w chwili podglądu. Ceny pomijają reputację i efekt Bohater wioski. Reset pozwala ponownie wylosować mapy odkrywcy z podstawowej gry do chwili odblokowania poziomu. Wtedy serwer szuka celów w tle z bieżącej pozycji osadnika. Oferty pojawiają się, gdy mapy są gotowe. Jeśli serwer nie znajdzie celu, próbuje innej niewykorzystanej oferty z tego samego zestawu. Odroczenie dotyczy tylko modyfikatora mapy odkrywcy z filtrem odrzucającym z podstawowej gry. Przy innym układzie pakietu danych wyszukiwanie może odbywać się w trakcie tego samego ticka. Zestawy z już utworzonymi mapami pozostają bez zmian. Zbyt duże pakiety są pomijane bez błędu. Po resecie lub awansie ponownie poproś o podgląd. | `not_found` bez otwartego menu lub zarejestrowanego kanału. `bad_argument` dla wędrownego handlarza. `denied` przy braku uprawnień do kanału. |
| `player_set_abilities(player, abilities)` | Zmienia zdolności gracza i wysyła je do klienta. Wymaga `player_admin`. | `bad_argument`, jeśli wartość flag przekracza 15, włączono lot bez zezwolenia na latanie lub prędkość wykracza poza zakres od 0 do 1. |
| `player_kick(player, reason)` | Rozłącza gracza i podaje powód, tak jak `/kick`. Żądanie trafia do kolejki. Po zakończeniu procedury obsługi lub funkcji zwrotnej, która je zgłosiła, serwer wywołuje zdarzenie `"player_kick"` tak jak przy `/kick`. Po anulowaniu zdarzenia gracz pozostaje na serwerze. Wtyczka może sprawdzić wynik we własnej funkcji obsługi `"player_kick"`. Wymaga `player_admin`. | `bad_argument` lub `bad_layout`, jeśli powód nie jest komponentem tekstowym NBT. `denied` w funkcji obsługi `"player_kick"` lub `"player_transfer"`. `stale_handle`, jeśli gracz opuszcza serwer. |
| `player_transfer(player, server, port)` | Przenosi gracza na inny serwer, tak jak `/transfer`. Żądanie trafia do kolejki. Po zakończeniu procedury obsługi lub funkcji zwrotnej, która je zgłosiła, serwer wywołuje zdarzenie `"player_transfer"` tak jak przy `/transfer`. Anulowanie zdarzenia zatrzymuje przenoszenie. Wtyczka może sprawdzić wynik we własnej funkcji obsługi `"player_transfer"`. Wymaga `player_admin`. | `bad_argument`, jeśli `server` jest pusty lub zajmuje ponad 32767 bajtów albo numer portu wykracza poza zakres od 1 do 65535. `denied` podczas obsługi `"player_transfer"`. `stale_handle`, jeśli gracz opuszcza serwer. |
| `player_change_server(player, server)` | Przenosi gracza na inny serwer [sieci](../guide/network.md), podany przez ID z `network.toml`, w ramach istniejącego połączenia. Żądanie trafia do kolejki. Po zakończeniu procedury obsługi lub funkcji zwrotnej, która je zgłosiła, serwer wywołuje zdarzenie `"player_change_server"`. Anulowanie zatrzymuje przenoszenie. Gracz gra tutaj dalej, dopóki drugi serwer nie ma dla niego miejsca. Jeśli go nie ma, gracz zostaje i dowiaduje się z czatu dlaczego. Wymaga `player_admin`. | `not_found` dla serwera spoza sieci. `bad_argument` dla tego serwera. `denied` podczas obsługi `"player_change_server"` lub `"player_transfer"`. `stale_handle`, jeśli gracz opuszcza serwer. |
| `player_connection(player)` | Zwraca połączenie gracza na potrzeby [własnych danych i surowych pakietów](raw-packets.md). Podczas obsługi `player_login` i `configuration_start` działa także dla gracza, którego dotyczy zdarzenie, choć nie dołączył on jeszcze do gry. | `stale_handle`, jeśli gracz nie jest połączony lub opuszcza serwer. |
| `connection_player(connection)` | Wykonuje odwrotną operację w wątku sieciowym. Zwraca gracza korzystającego z połączenia, którego dotyczy bieżące wywołanie, np. nadawcę własnych danych. | `wrong_phase` poza wywołaniem sieciowym lub zanim połączenie przejdzie do fazy gry. |

Do obliczania poziomów i punktów doświadczenia służy moduł `calcite.experience`. Funkcja `spendable(xp)` zwraca liczbę punktów, które gracz może wydać, `to_reach(level)` liczbę punktów potrzebnych do osiągnięcia danego poziomu, a `needed(level)` liczbę punktów potrzebnych do przejścia z danego poziomu na następny. Funkcja `from_points(points)` zwraca strukturę `ExperienceStatus` odpowiadającą podanej liczbie punktów. Funkcja `spend(ctx, player, points)` pobiera punkty tylko wtedy, gdy gracz ma ich wystarczająco dużo, i zwraca informację, czy się to udało. Używaj jej tylko raz na gracza w ramach jednego wywołania wtyczki, bo nie widzi jeszcze zmian oczekujących w kolejce. Funkcja `drop_points(ctx, world, at, points)` tworzy we wskazanym miejscu kule doświadczenia o podanej łącznej wartości.

Teleportacja wywołuje zdarzenie `"player_teleport"`. Pole `cause` wskazuje jej przyczynę. Może to być polecenie, enderperła, owoc refrenusu, portal lub wtyczka.

## Gracze bez klienta {#players-without-a-client}

`player_add(world, uuid, name, with)` tworzy gracza, którym nikt nie gra, dla wtyczki z `whole_world` i `world_write`. `with` to złożony tag NBT: `at`, czyli miejsce jako trzy wartości double, oraz w razie potrzeby `yaw`, `pitch`, `textures` i `signature` skórki, `options`, czyli złożony tag z danymi czynności o tej nazwie, a także `address` i `port`, które `get_client` podaje potem jako miejsce, z którego się łączy.

To gracz jak każdy inny: na liście, w świecie, cel dla mobów, wliczany przy spaniu i do `max-players`, choć zmieści się także na pełnym serwerze. Chunki wokół niego pozostają wczytane. Nie ma logowania, więc nie są sprawdzane ani bany, ani biała lista, a gracz za każdym razem zaczyna od nowa, bez zapisanych danych poza statystykami i postępami. Prawdziwy gracz może mieć taką samą nazwę. `player_by_name` i polecenia znajdują wtedy tego, kto pojawił się pierwszy.

Wszyscy widzą, że dołącza. `"player_join"` następuje po zakończeniu wywołania. Aby odróżnić takich graczy od innych, sprawdź, czy odpowiedź [odczytu](entities.md#looks) `get_client` zawiera `made`.

Twoja wtyczka daje mu ticki, najwyżej jeden na tick serwera. Bez nich stoi w miejscu, także w powietrzu:

```calx
@every(1)
pub fn tick_them(ctx: ServerCtx) ! AbiError {
    for player in try ctx.server_players() {
        let entity = try ctx.player_entity(Player { raw: player.player })
        let ok(Tag.Compound(client)) = from_bytes(try ctx.entity_act(entity, "get_client", [])) else continue
        if client.contains("made") { _ = try ctx.entity_act(entity, "tick", []) }
    }
}
```

W tym ticku gracz spada, pływa i jest popychany. Z `forward` idzie. `click` sprawia, że używa, uderza i kopie, `options` ustawia to, co klient powiedziałby o sobie, np. zasięg widoczności, a `leave` każe mu wyjść. [Poradnik o bytach](entities.md#acts) podaje dane każdej czynności. Upadek nie zadaje mu obrażeń, chyba że zada je twoja wtyczka, i nigdy nie wywołuje on `"player_move"` ani `"player_slot_change"`, bo te pochodzą od klienta.

Wychodzi, gdy twoja wtyczka zostaje wyłączona lub przeładowana, oraz przed restartem na gorąco. Jednocześnie może ich być 1000.

## Blokowanie graczy {#player-bans}

Te funkcje wymagają uprawnienia `moderation` i działają tylko w poleceniach oraz zaplanowanych funkcjach zwrotnych instancji globalnej. W innych przypadkach zwracają `wrong_phase`. Odczytują i zmieniają te same blokady co polecenia `/ban` i `/pardon`. Korzystają z UUID, więc gracz nie musi być na serwerze.

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `player_ban_create(uuid, name, expires, reason)` | Nakłada blokadę na gracza po zakończeniu wywołania. Parametr `expires` określa czas wygaśnięcia w milisekundach od początku epoki Uniksa, zaokrąglany w górę do pełnej sekundy. Wartość 0 oznacza blokadę bezterminową. Jeśli `reason` jest pusty, serwer podaje domyślny powód. | `bad_argument`, jeśli nazwa gracza jest nieprawidłowa, powód zajmuje ponad 4096 bajtów lub termin `expires` już minął albo przypada po roku 9999. `conflict`, jeśli blokada jest już aktywna lub w kolejce czeka inna zmiana tej blokady. |
| `player_ban_read(uuid)` | Zwraca aktywną blokadę jako tag złożony NBT z polami `entry`, `name`, `source`, `created` oraz opcjonalnymi polami `expires` i `reason`. Wynik nie uwzględnia zmian wprowadzonych w bieżącym wywołaniu. | `not_found`, jeśli gracz nie jest zablokowany. |
| `player_ban_pardon(uuid, entry)` | Zdejmuje blokadę wskazaną przez token `entry` zwrócony przez `player_ban_read`. Dzięki temu wtyczka może zdjąć tylko tę blokadę, którą wcześniej odczytała. Token jest ważny do restartu serwera. | `not_found`, jeśli gracz nie jest zablokowany. `conflict`, jeśli token wskazuje inny wpis lub w kolejce czeka inna zmiana. |

Przy pierwszej próbie logowania po wygaśnięciu tymczasowej blokady serwer przechodzi do pozostałych kontroli, np. sprawdza, czy gracz jest na białej liście.

Polecenie `/tempban` blokuje graczowi dostęp do serwera na podaną liczbę minut.

```calx
import calcite.{GlobalCtx, Player}
import calcite.attrs.{Access, command, permission, plugin}
import calcite.kit.{Text, now_millis}

@plugin(id: "tempban", name: "Temporary bans", version: "0.1.0")
pub struct TempBan {
    use_tempban: UseTempBan
    tempban: Tempban
}

@permission("tempban.use", default: Access.Op, level: 3)
pub struct UseTempBan {}

@command("tempban", requires: "tempban.use")
pub fn tempban(ctx: GlobalCtx, who: Player, minutes: i32) -> Text ! Text {
    if minutes < 1 { fail Text.plain("Give at least one minute.") }
    let name = try ctx.player_name(who)
    let until = (try now_millis(ctx)) + i64(minutes) * 60000
    try ctx.player_ban_create(try ctx.player_uuid(who), name.copy(), until, String("Take a break."))
    return Text.plain("Banned {name} for {minutes} minutes.")
}
```

Jeśli gracz jest połączony, serwer rozłącza go i wyświetla standardowy komunikat Minecrafta o blokadzie.

## Drużyny, prefiksy i poziomy uprawnień operatora {#teams-prefixes-and-operator-levels}

Te funkcje działają w regionie i w instancji globalnej. Możesz ich użyć dla dowolnego gracza obecnego na serwerze.

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `team_create(team)` | Tworzy drużynę na tablicy wyników, jeśli taka drużyna jeszcze nie istnieje. Serwer zapisuje ją wraz ze światem. Wymaga `world_write`. | `bad_argument`, jeśli nazwa nie mieści się w zakresie od 1 do 16 znaków lub zawiera znaki inne niż litery ASCII, cyfry, kropki, podkreślenia i łączniki. |
| `team_remove(team)` | Usuwa drużynę i powiązania z jej członkami. Wymaga `world_write`. | `bad_argument` dla nieprawidłowej nazwy. |
| `team_format(team, color, prefix, suffix)` | Ustawia kolor drużyny (od 0 do 15 lub -1, aby przywrócić domyślny) oraz sformatowany tekst przed nazwami członków i po nich. Pozostałe ustawienia drużyny pozostają bez zmian. Jeśli drużyna nie istnieje, funkcja nic nie robi. Wymaga `world_write`. | `bad_argument` dla nieprawidłowej nazwy, koloru spoza zakresu lub prefiksu albo sufiksu dłuższego niż 256 bajtów. |
| `player_set_team(player, team)` | Przenosi gracza do drużyny. Jeśli podasz `""`, usuwa go z obecnej drużyny. Jeśli wskazana drużyna nie istnieje, funkcja nic nie robi. Wymaga `world_write`. | `bad_argument` dla nieprawidłowej nazwy. `stale_handle`, jeśli gracza nie ma na serwerze. |
| `player_set_prefix(player, prefix)` | Wyświetla sformatowany tekst przed nazwą gracza na czacie, na liście graczy i na etykiecie nad jego głową. Aby usunąć prefiks, przekaż `""`. Funkcja nie zmienia drużyn ani podpisanych wiadomości na czacie. Wymaga `virtual`. | `bad_argument` po przekroczeniu 256 bajtów. `stale_handle`. |
| `player_set_prefix_layer(player, prefix)` | Działa podobnie, ale ustawia tymczasowy prefiks, np. `[AFK]`, niezależnie od prefiksu podstawowego. Najnowsza warstwa pojawia się przed starszymi i przed prefiksem podstawowym. Aktualizacja warstwy nie zmienia jej pozycji, a `""` usuwa tylko warstwę tej wtyczki. Warstwa znika po rozłączeniu gracza, usunięciu wtyczki z pamięci lub jej przeładowaniu. Wymaga `virtual`. | `bad_argument` po przekroczeniu 256 bajtów. `stale_handle`. |
| `player_prefix(player)` | Zwraca prefiks nadany graczowi przez wtyczki wraz ze wszystkimi warstwami jako komponent tekstowy NBT. Pomija prefiksy drużyn i zmiany oczekujące w kolejce. | `stale_handle`. |
| `player_set_suffix(player, suffix)` | Wyświetla sformatowany tekst za nazwą gracza na czacie i na liście graczy, po tym, co dodaje jego drużyna. Etykieta nad głową jest osobnym wierszem nad nazwą, więc tam sufiks następuje po prefiksie. Funkcja nie zmienia drużyn ani podpisanych wiadomości na czacie. Widoczny jest sufiks tylko jednej wtyczki naraz. Ostatnio ustawiony zastępuje sufiks innej wtyczki, a `""` usuwa tylko własny. Wymaga `virtual`. | `bad_argument` po przekroczeniu 256 bajtów lub przy znaku sterującym, np. znaku nowego wiersza. `stale_handle`. |
| `player_suffix(player)` | Zwraca sufiks nadany graczowi przez wtyczki jako komponent tekstowy NBT. Pomija drużyny i zmiany oczekujące w kolejce. | `stale_handle`. |
| `player_set_op_level(player, level)` | Nadaje graczowi poziom uprawnień operatora od 0 do 4. Ustawienie obowiązuje do jego cofnięcia, rozłączenia gracza lub usunięcia wtyczki z pamięci. Nie zmienia pliku `ops.json`. Wymaga `session_op`. | `bad_argument` dla wartości spoza zakresu od 0 do 4. `stale_handle`. |
| `player_clear_op_level(player)` | Cofa poziom uprawnień operatora nadany przez wtyczkę i przywraca zapisany poziom gracza. Wymaga `session_op`. | `stale_handle`. |

Prefiks i sufiks obowiązują do ich usunięcia, rozłączenia gracza lub wyłączenia wtyczki. Przeładowanie wtyczki ich nie usuwa. Usuwa je też restart na gorąco, po którym zdarzenie `"player_join"` nie występuje. Ustawiaj więc oba, gdy gracz dołącza, przy `"hot_restart_adopt"` i przy każdej zmianie jego rangi. Ponowne ustawienie tej samej wartości niczego nie wysyła.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.attrs.{Access, on, permission, plugin}
import calcite.kit.{Event, has_permission}

@plugin(id: "badges", name: "Badges", version: "0.1.0", api: "1.26")
pub struct Badges {
    staff: Staff
    member: Member
    join: Join
    back: Back
}

@permission("badges.staff", default: Access.Op)
pub struct Staff {}

@permission("badges.member", default: Access.Everyone)
pub struct Member {}

// `[Staff] Steve *` in chat and the tab list. Call it again when a rank changes.
fn show(ctx: RegionCtx, player: Player) ! AbiError {
    let staff = try has_permission(ctx, player, "badges.staff")
    let member = try has_permission(ctx, player, "badges.member")
    try ctx.player_set_prefix(player, if staff { "<red>[Staff]</red> " } else { "" })
    try ctx.player_set_suffix(player, if member { " <gold>*</gold>" } else { "" })
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}

// A hot restart brought them along without a join.
@on("hot_restart_adopt")
pub fn back(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    try show(ctx, player)
}
```

Wtyczka otrzymuje uprawnienie `session_op`, jeśli poprosi o nie w manifeście, chyba że operator jej go odmówi. Przy ustawieniu `require-trusted-plugins=true` wymagany jest wpis `grant` w pliku `plugins/capabilities.toml`, nawet jeśli wtyczka jest na liście `trusted-plugins`. Więcej informacji znajdziesz w sekcji [Uprawnienia](capabilities-and-budgets.md#capabilities).

## Tymczasowi sojusznicy {#temporary-allies}

Od API 1.112 wtyczka z uprawnieniem `world_write` może zapewnić graczowi w swoim regionie rozejm z drużyną z tablicy wyników. Na przykład po wywołaniu `ctx.player_set_ally_rule(player, "camp:visit", "keepers")` strażnicy przepuszczą gościa. Moby i stojaki na zbroję z tej drużyny są uznawane za sojuszników, gdy gra to sprawdza, między innymi przy wyborze celu i atakach zamaszystych. Większość mobów, które już ścigają gracza, odpuszcza. Nie oddają, gdy gracz je zrani, a zwierzęta gracza nie są objęte rozejmem. Drużyna gracza, PvP i zasady bezpośrednich obrażeń pozostają bez zmian. Jeśli brakuje drużyny, reguła zadziała dopiero po utworzeniu drużyny o tej nazwie.

Użyj klucza z przestrzeni nazw swojej wtyczki o długości do 128 bajtów. Ten sam klucz zastępuje regułę. Gracz może mieć naraz cztery reguły, licząc ze wszystkich wtyczek. Piąta zwraca `budget_exceeded`. Kolejne wersje mogą pozwolić na więcej. `player_ally_rules(player)` zwraca reguły wtyczki jako tag złożony NBT w formacie sieciowym, na przykład `{"camp:visit": {team: "keepers"}}`, z uwzględnieniem oczekujących zmian z tego wywołania. Kolejne wersje mogą dodać pola. `player_remove_ally_rule(player, key)` usuwa jedną regułę. Nieudane wywołanie odrzuca własne zmiany. Reguły wygasają po rozłączeniu gracza, zatrzymaniu lub przeładowaniu wtyczki albo ponownym uruchomieniu serwera.

## Tablica wyników, listy i ustawienia {#the-scoreboard-the-lists-and-the-settings}

Wymagają one manifestu z API 1.193. Zmiany następują po powrocie z wywołania, a odczyty nie pokazują ich wcześniej. Zmieniać może tylko instancja globalna, a `access_read` i `server_settings` działają też w regionie.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `scoreboard_read()` | Tablica wyników świata jako NBT zapisywane przez grę: `Objectives`, `PlayerScores`, `DisplaySlots` i `Teams`. Tylko dla wtyczki z `whole_world`. | `wrong_phase` dla innych. |
| `scoreboard_change(changes)` | Wykonuje kolejno listę zmian, bez komunikatów na czacie. Każda to złożony tag z `op` z poniższej tabeli. Wymaga `world_write`. | `bad_layout` dla wszystkiego poza listą złożonych tagów. |
| `access_read(list)` | Operatorzy, biała lista, zablokowani gracze lub zablokowane adresy IP, według `AccessList`. Wymaga `moderation`. | `bad_argument` dla innej listy. |
| `access_change(list, entry, add)` | Dodaje wpis, także w miejsce istniejącego, lub go usuwa i zapisuje listę. `uuid` lub `ip` określa, kogo dotyczy. Nikt nie jest powiadamiany ani rozłączany. Wymaga `moderation`. | `bad_argument` bez poprawnego `uuid` lub `ip`. |
| `server_settings()` | Ustawienia, z którymi serwer teraz działa, według nazw w `server.properties`. | |
| `server_set_setting(name, value)` | Zmienia ustawienie i zapisuje je w `server.properties`. Wymaga `console`. | `not_found` dla ustawienia wymagającego ponownego uruchomienia. `bad_argument` dla niedozwolonej wartości. |

To, czego nie ma w zmianie, pozostaje bez zmian, a nieistniejący cel lub drużyna zostaje utworzona. Pusty złożony tag usuwa `format` lub `display_name` wyniku.

| `op` | Pola |
| --- | --- |
| `objective` | `name`, `criteria` dla nowego, `display_name`, `hearts`, `auto_update`, `format` |
| `remove_objective` | `name` |
| `display` | `slot`, np. `sidebar`, i `objective`, puste, aby nie pokazywać żadnego |
| `score` | `holder`, `objective`, `value`, `display_name`, `format` i `locked`, 0, aby odblokować wyzwalacz |
| `reset` | `holder` i `objective`, puste dla wszystkich |
| `team` | `name`, `display_name`, `prefix`, `suffix`, `color` od 0 do 15 lub -1 dla żadnego, `friendly_fire`, `see_friendly_invisibles` oraz `name_tags`, `death_messages` i `collision` z numerami używanymi przez grę, 0 dla zawsze i 1 dla nigdy |
| `remove_team` | `name` |
| `join` | `holder` i `name` drużyny |
| `leave` | `holder` |

## Tytuły, jedzenie i książki {#titles-food-and-books}

Te funkcje wymagają manifestu z wersją API 1.1 i działają na graczach w regionie, z którego pochodzi wywołanie.

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `player_send_title(player, title, subtitle, fade_in, stay, fade_out)` | Wysyła czasy pojawiania się, wyświetlania i zanikania w tickach, a następnie podtytuł i tytuł. Oba wiersze są komponentami tekstowymi NBT. Pusty ciąg bajtów pozostawia dany wiersz bez zmian. | `bad_argument`, jeśli któryś z czasów jest ujemny, suma czasów przekracza 2 147 483 647 lub któryś z wierszy nie jest komponentem tekstowym. |
| `player_clear_title(player, reset)` | Czyści oba wiersze. Jeśli włączysz opcję `reset`, przywraca domyślne czasy klienta. | `out_of_region`, `stale_handle`. |
| `player_set_time(player, mode, ticks)` | Ustawia porę dnia widoczną tylko dla danego gracza. Tryb 1 zatrzymuje czas na wartości `ticks`, tryb 2 przesuwa czas do przodu względem czasu świata o liczbę ticków podaną w `ticks`, a tryb 0 przywraca czas świata. Ustawienie obowiązuje do opuszczenia serwera przez gracza, restartu serwera lub przeładowania wtyczki. | `bad_argument` dla innego trybu lub gdy wartość `ticks` jest mniejsza od 0 w trybie 1. `out_of_region`, `stale_handle`. |
| `player_set_weather(player, weather)` | Ustawia pogodę widoczną tylko dla danego gracza. Wartość 0 oznacza bezchmurne niebo, 1 deszcz, 2 burzę, a -1 pogodę panującą w świecie. Ustawienie obowiązuje tak długo jak indywidualna pora dnia. | `bad_argument` dla innej wartości. `out_of_region`, `stale_handle`. |
| `player_food(player)` | Zwraca strukturę `FoodStatus` z poziomem głodu `food` (od 0 do 20) i nasyceniem `saturation` (od 0 do `food`). Uwzględnia wcześniejsze zmiany z tego samego wywołania. | `out_of_region`, `stale_handle`. |
| `player_set_food(player, food, saturation)` | Ustawia obie wartości i wysyła je do klienta. Poziom wyczerpania pozostaje bez zmian. Wymaga `world_write`. | `bad_argument` dla wartości spoza podanych zakresów. |
| `player_open_book(player, book)` | Otwiera zapisaną książkę na ekranie gracza bez dodawania jej do ekwipunku. Parametr `book` to stos przedmiotów w formacie NBT. Klient nie zgłasza przewrócenia strony ani zamknięcia książki, więc jeśli potrzebujesz potwierdzenia, użyj [okna dialogowego](virtual-objects.md). Wymaga `virtual`. | `bad_argument`, jeśli stos nie jest przedmiotem `minecraft:written_book` z komponentem `written_book_content` lub zajmuje ponad 1 MiB. |

Za pomocą `WritableBook` i `WrittenBook` z `calcite.books` edytujesz niezależną kopię. Tutaj `.signed` tworzy podpisaną kopię. Szkic nadal ma jedną stronę, a gracz widzi dwie. Otwarcie książki wymaga `virtual`. Klient nie zgłasza przewracania stron.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.books.{BookPage, BookText, WritableBook}
import calcite.kit.{Text}

pub fn show_guide(ctx: RegionCtx, player: Player) ! AbiError {
    var draft = WritableBook {}
    try draft.add_page(BookText.plain("Welcome"))
    var guide = try draft.signed(BookText.plain("Guide"), "Ridge")
    try guide.add_page(try BookPage.from_text(ctx, Text.parse("<gold>Follow the trail"), none))
    try ctx.player_open_book(player, try guide.build(ctx))
}
```

W obu typach `.read(ctx, item)` kopiuje dane książki z `ItemEdit`. Metoda `.write(ctx, mut item)` sprawdza książkę przed zmianą danych w edytorze. `.build(ctx)` tworzy nowy stos książek. Aby podpisać książkę z piórem należącą do gracza, wywołaj `.sign(ctx, mut item)` na `WrittenBook`. Przedmiot staje się zapisaną książką i zachowuje nazwę, opis i pozostałe dane. `.write` na książce z piórem zwraca `bad_argument`. Numeracja stron w `.set_page` zaczyna się od 1.

`BookText` zawiera oryginalny ciąg znaków `raw` i opcjonalny przefiltrowany ciąg `filtered`. `BookPage` używa w obu polach komponentów tekstowych NBT. Niepodpisana książka może mieć do 100 stron po maksymalnie 1024 jednostki kodowe UTF-16. Tytuł podpisanej książki może mieć do 32 jednostek, a `generation` przyjmuje wartości od 0 do 3. Serwer sprawdza sformatowane strony podpisanych książek.

`player_post_effects` odczytuje uporządkowaną listę shaderów, które klient stosuje do świata. `player_set_post_effects` przyjmuje listę identyfikatorów, a `player_change_post_effect` jeden identyfikator i flagę. Obie funkcje zwracają informację o zmianie listy. Pusta lista usuwa wszystkie efekty. Zmiany zwykle docierają do klienta na końcu ticka. `player_resend_post_effects` żąda nowego pakietu po udanym wywołaniu. Zmiana lub ponowne wysłanie wymaga `world_write`.

Użyj nienazwanej listy ciągów NBT z maksymalnie 1024 identyfikatorami i 1 MiB przed uzupełnieniem przestrzeni nazw i po nim. Pełny identyfikator może mieć do 32 767 bajtów ASCII. Błędny NBT daje `bad_layout`, nieprawidłowy identyfikator lub zbyt długa lista daje `bad_argument`. Gdy zapisana lista przekracza limity, odczyt, zmiana jednego wpisu lub ponowne wysłanie daje `budget_exceeded`. Nadal można zastąpić lub wyczyścić listę.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "titles", name: "Titles", version: "0.1.0")
pub struct Titles {
    arrive: Arrive
}

// Half a second in, three seconds on screen, one second out.
@on("player_join")
pub fn arrive(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let title = try Text.parse("<gold>Welcome</gold>").component(ctx)
    let below = try Text.plain("Type /help to get started").component(ctx)
    try ctx.player_send_title(player, title, below, 10, 60, 20)
}
```

## Dźwięki i cząsteczki dla jednego gracza {#sounds-and-particles-for-one-player}

Funkcje `player_play_sound(player, sound, at, volume, pitch)` i `player_particles(player, particle, at, spread, count, speed)` wysyłają dźwięk lub cząsteczki tylko do wskazanego gracza. Punkt w jego świecie może znajdować się w dowolnej odległości od niego. Funkcje `world_play_sound` i `world_particles` wysyłają te efekty do wszystkich graczy w pobliżu danego punktu. Ich opis i listę możliwych błędów znajdziesz w rozdziale [Światy i bloki](worlds-and-blocks.md#sounds-and-particles). W przypadku cząsteczek z dodatkowymi opcjami, takich jak kolorowy pył, przekaż gracza do `particle_show`.

## Premie za wyposażenie {#gear-bonuses}

Funkcja `player_equipment_effects(player, revision, rows)` przyznaje graczowi efekty za noszone wyposażenie. Działa tylko podczas obsługi zdarzenia `"player_equipment_changed"` i wymaga `world_write`. Parametr `rows` to tag złożony NBT z identyfikatorami efektów i poziomami wzmocnienia od 0 do 255. Zastępuje efekty przyznane wcześniej przez tę wtyczkę. Pusty tag usuwa premie.

- Możesz wybrać do ośmiu efektów spośród `speed`, `haste`, `strength`, `jump_boost`, `resistance`, `fire_resistance`, `water_breathing`, `night_vision`, `slow_falling` i `dolphins_grace`. Przed każdym identyfikatorem dodaj `minecraft:`.
- Efekty znikają po zmianie wyposażenia, śmierci lub rozłączeniu gracza oraz po przeładowaniu wtyczki. Serwer nigdy ich nie zapisuje.
- Funkcja zwraca `wrong_phase` podczas obsługi innego zdarzenia, `denied` dla gracza innego niż ten, którego dotyczy zdarzenie, `conflict` dla nieaktualnej wartości `revision` lub gdy zdarzenie ma ustawioną flagę `unavailable`, a `bad_argument` dla niedozwolonego efektu lub poziomu wzmocnienia.

Dostępne w SDK [funkcje do obsługi wyposażenia](inventories.md#equipment-sets-and-stats) tworzą `rows` na podstawie premii za zestawy.

## Tymczasowe skórki {#temporary-skins}

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `player_skin(player)` | Zwraca skórkę widoczną dla innych graczy jako tag złożony NBT z polem tekstowym `value` i opcjonalnym podpisem `signature`. Pusty tag oznacza domyślną skórkę. Wynik nie uwzględnia zmian oczekujących w kolejce. | `stale_handle`. |
| `player_set_skin(player, skin)` | Wyświetla inną skórkę przekazaną w tym samym formacie. Każda wtyczka ma jedną warstwę. Najnowsza trafia na wierzch. Wymaga `virtual`. | `bad_argument`, jeśli `value` zajmuje ponad 8192 bajty, `signature` zajmuje ponad 1024 bajty, dane nie są zakodowaną w Base64 właściwością tekstur z wpisem `SKIN` lub tekstura nie pochodzi z `textures.minecraft.net`. |
| `player_reset_skin(player)` | Usuwa tylko warstwę tej wtyczki. Wymaga `virtual`. | `stale_handle`. |

Skórka przypisana do konta pozostaje bez zmian. Warstwa znika po rozłączeniu gracza, usunięciu wtyczki z pamięci lub jej przeładowaniu. Pozostali gracze widzą nową skórkę z niewielkim opóźnieniem, ponieważ serwer ogranicza częstotliwość jej ponownego wysyłania. Sam gracz widzi ją po odrodzeniu lub zmianie wymiaru. Klient może odrzucić teksturę, jeśli nie uda się zweryfikować jej podpisu.

Funkcja `kit.player_head(ctx, player)` zwraca głowę gracza jako stos przedmiotów w formacie NBT. Głowa ma tę samą skórkę, którą widzą inni gracze.

W [instancji live](live-instance.md#players) te funkcje działają dla każdego gracza, a zmiany wprowadzane przez `live_player` i inne funkcje są widoczne od razu.

Zobacz też [opis funkcji API dla graczy](api/player.md).
