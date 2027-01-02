---
title: Ekwipunki
description: Jak odczytywać i zmieniać zawartość ekwipunku gracza, tworzyć własne przedmioty, określać ich działanie i otwierać pojemniki bez powiązanego bloku.
---

# Ekwipunki

Za pomocą `player_inventory` wtyczka uzyskuje dostęp do ekwipunku gracza. Zawartość każdego slotu odczytuje i zmienia osobno. Stosy przedmiotów są przekazywane przez ABI w tym samym formacie NBT, w jakim zapisuje je standardowy Minecraft. Każdy stos to tag złożony z polami `id`, `count` i opcjonalnym polem `components`. Pusty ciąg bajtów oznacza pusty slot. [Instancja live](live-instance.md#menus) może otwierać menu, w których sama zarządza slotami. Działa to także w klientach z modami.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "handsfree", name: "Hands free", version: "0.1.0")
pub struct HandsFree {
    join: Join
}

const OFF_HAND: u32 = 40

// Players join with an empty off hand. What was there moves to the first
// free hotbar slot, if there is one.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let bag = try ctx.player_inventory(player)
    let held = try ctx.inventory_get(bag, OFF_HAND)
    if held.is_empty() { return }
    for slot in 0u32..9 {
        if (try ctx.inventory_get(bag, slot)).is_empty() {
            try ctx.inventory_set(bag, slot, held)
            try ctx.inventory_set(bag, OFF_HAND, [])
            return
        }
    }
}
```

Wtyczka prosi o uprawnienia `events` i `world_write` w pliku `plugin.toml`. Serwer przyznaje je na żądanie.

Funkcja obsługi danych niestandardowych w fazie gry może za pomocą `crafting_transfer` umieścić pełne zestawy składników na otwartym stole rzemieślniczym gracza. Serwer używa stosów, które gracz już ma, zmienia ekwipunek i siatkę jednocześnie i może poinformować, czy wykonał przeniesienie.

## Ekwipunek gracza {#player-inventories}

Ekwipunek gracza ma 41 slotów. Sloty od 0 do 8 tworzą pasek szybkiego dostępu, a od 9 do 35 mieszczą resztę przedmiotów. Sloty od 36 do 39 są przeznaczone kolejno na buty, nogawice, napierśnik i hełm. Slot 40 odpowiada drugiej ręce. Uchwyt zwracany przez `player_inventory` jest ważny do końca bieżącego wywołania. Serwer umieszcza zmiany w kolejce. Po zakończeniu obsługi zdarzenia wprowadza je w kolejności zgłoszeń. Kolejne odczyty w tym samym wywołaniu już je uwzględniają.

| Wywołanie | Wynik | Możliwe błędy |
| --- | --- | --- |
| `player_inventory(player)` | Ekwipunek gracza. | `out_of_region`, `stale_handle`. |
| `inventory_size(inventory)` | Liczba slotów w ekwipunku gracza, czyli 41. | `stale_handle`, jeśli uchwyt pochodzi z innego wywołania lub gracz opuścił serwer. `out_of_region`. `conflict` dla [odrzuconej edycji menu](#virtual-containers). |
| `inventory_get(inventory, slot)` | Stos ze wskazanego slotu w formacie NBT lub pusty ciąg bajtów, jeśli slot jest pusty. | `bad_argument` dla numeru slotu powyżej 40. `stale_handle`, `out_of_region`. `conflict` jak w `inventory_size`. |
| `inventory_set(inventory, slot, item)` | Umieszcza stos w slocie lub opróżnia slot, jeśli przekażesz pusty ciąg bajtów. Wymaga `world_write`. | `bad_argument`, jeśli numer slotu przekracza 40, stos nie ma pola tekstowego `id` lub komponenty są niezgodne ze swoimi kodekami. `bad_layout`, jeśli `item` nie jest w formacie NBT. `conflict` po użyciu `player_drop_slot`, `player_drop_stack`, `player_grant_items` lub `player_item_transaction` w tym samym wywołaniu. `stale_handle`, `out_of_region`. |

Te funkcje działają też na innych ekwipunkach. Ekwipunek przekazany podczas obsługi `"container_open"` możesz zmieniać. Ekwipunki ze zdarzeń `"inventory_click"`, `"virtual_menu"` i `"container_close"` są tylko do odczytu (błąd `denied` przy próbie użycia `inventory_set`). Z [wirtualnego pojemnika](#virtual-containers) możesz korzystać do końca wywołania, w którym został otwarty. Każdy z tych ekwipunków może mieć inny rozmiar, więc sprawdź go za pomocą `inventory_size`. Migawki `reserved_loot` służą tylko do odczytu.

## Przywracanie ekwipunku {#inventory-recovery}

Każde z tych wywołań w API 1.192 wymaga [jawnego nadania](capabilities-and-budgets.md#capabilities) uprawnienia `recovery_read`. Sprawdź `available(ctx)` w module `calcite.recovery`. Wyślij `Recovery.capabilities()`, aby poznać limity i uprawnienia. Numer żądania z `recovery_query` lub `recovery_apply` należy do tej wtyczki. Odczytaj `recovery_result` w późniejszym ticku. SDK odczytuje niezmienną odpowiedź stronami po maksymalnie 1 MiB. `none` oznacza, że odpowiedź nie jest jeszcze gotowa.

```calx
import calcite.{AbiError, GlobalCtx, Uuid}
import calcite.recovery.{Recovery, Reply, poll}

pub fn inspect(ctx: GlobalCtx, uuid: Uuid) -> i64 ! AbiError {
    let query = try Recovery.inventory(uuid)
    return try query.submit(ctx)
}

pub fn result(ctx: GlobalCtx, ticket: i64) -> Reply? ! AbiError {
    return try poll(ctx, ticket)
}

pub fn select_slot(ctx: GlobalCtx, reply: Reply, operation: i64, slot: i32) -> i64 ! AbiError {
    let before = try reply.inventory()
    var after = try before.contents()
    after.selected = slot
    let change = try Recovery.replace(before, operation, after)
    return try change.submit(ctx)
}
```

Wywołaj `inspect` z UUID gracza. Wywołaj `select_slot` dopiero po uzyskaniu zgody administracji i odpowiedzi `ok`. Zachowaj pierwotną migawkę do porównania. Zawiera ona 41 miejsc, 27 miejsc w skrzyni Endu, wybrane miejsce i dokładne wartości doświadczenia. Puste miejsca to puste znaczniki złożone. Najpierw zamknij menu i opróżnij kursor oraz siatkę wytwarzania. Po konflikcie, ponownym połączeniu, odrodzeniu lub zmianie świata pobierz nową migawkę. Migawka może zajmować do 4 MiB, a transakcja gracza do 256 KiB.

Zapis wymaga też `recovery_write`, `world_write` i `action_audit`. Rekompensata wymaga zarówno `compensation`, jak i `recovery_compensate`. Zachowaj dokładną treść żądania z nowym, rosnącym numerem operacji. Numer żądania potwierdza tylko dodanie do kolejki. Jeśli odpowiedź zaginie, sprawdź `Recovery.receipt(Target.Player(uuid), operation)` przed kolejną próbą. Nieznany wynik pozostaje nierozstrzygnięty. Do `Recovery.undo` przekaż nowy numer i dokładny zatwierdzony wynik. Odpowiedź `unavailable` z `busy`, `prior_save` lub `backpressure` oznacza, że nic się nie zmieniło, więc za chwilę wyślij to samo żądanie ponownie. Serwer na stałe zachowuje każdy numer, ale usuwa szczegóły starych wyników, gdy potrzebuje miejsca. `expired` oznacza, że żądanie jest zakończone i nigdy nie zostanie wykonane ponownie, więc zapisuj potrzebne wyniki.

W przypadku rekompensaty dla gracza offline zapisz żądanie w trwałej pamięci wtyczki. `Recovery.grant_on_join` wymaga ostatniego potwierdzonego stanu gracza online bez oczekujących zmian i ciągłego rejestrowania historii. Kolejka jest przechowywana w pamięci operacyjnej. Przy `queued` lub `pending` sprawdź potwierdzenie po zalogowaniu się gracza. Jeśli serwer jest zajęty zapisem, gdy gracz dołącza, przyznanie czeka na jego następne dołączenie.

Wtyczka może użyć najnowszej prawidłowej migawki każdego z ostatnich 2048 sprawdzonych graczy. Po przerwie w historii lub usunięciu migawki wynik `unavailable` z powodem `checkpoint` oznacza, że trzeba pobrać nową migawkę tego samego gracza, gdy jest online.

### Odczytywanie historii ekwipunku {#reading-inventory-history}

Wywołaj `begin_history` raz. Zarówno `recovery_watch`, jak i `Recovery.history()` wymagają uprawnień `recovery_read`, `recovery_history` i `action_audit`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recovery.{Recovery, watch}

pub fn begin_history(ctx: GlobalCtx) ! AbiError {
    try watch(ctx, true)
}

pub fn read_history(ctx: GlobalCtx, saved_through: i64?) -> i64 ! AbiError {
    let query = try Recovery.history(0, 64, saved_through)
    return try query.submit(ctx)
}
```

W późniejszym ticku zapisz dla każdego obserwowanego, uwierzytelnionego gracza migawkę bez oczekujących zmian i jej `cursor`. Wywołaj `read_history(ctx, none)` i sprawdzaj wynik po numerze żądania. Odpowiedzi `ok` i `gap` odczytaj przez `reply.history()`.

Dla każdego gracza odtwórz wpisy po jego kursorze. W `inventory_change` pole `changes` zawiera wartości `before` i `after` zatwierdzonych zmian, w tym zmian doświadczenia. Zachowaj osobno zapisy do tego samego miejsca w jednym ticku. Powiąż znane transfery za pomocą `transaction`.

`counterparts` wymienia pozostałe pola biorące udział w przeniesieniu. Jeśli zmienił się tylko pojemnik, `inventory_peer` zachowuje numer rewizji gracza, a lista `changes` jest pusta. Znajdź wpis `inventory_drop` o tej samej wartości `transaction`, aby odczytać `item_uuid` wyrzuconego przedmiotu. W `editors` pole `editor` wskazuje wtyczkę, która zmieniła zatwierdzoną czynność. `actor` nadal wskazuje gracza.

- Jeśli napotkasz `inventory_gap` lub `row.needs_baseline` ma wartość prawda, wstrzymaj odtwarzanie dla tego UUID, aż twoja wtyczka zapisze nową migawkę. Sprawdź zgodność pól `history_epoch` i `gap_id` kolejnych wpisów z migawką.
- Jeśli `page.missed` jest różne od zera lub zmieni się `page.epoch`, pobierz nowe migawki wszystkich obserwowanych graczy, nawet jeśli strona jest pusta. Migawki nie pozwalają odtworzyć brakujących wpisów.

Początkowe zero wznawia odczyt od ostatniego potwierdzenia wtyczki. Usuń duplikaty na podstawie `row.id`. Zapisz całą stronę i wymagane migawki, zanim przekażesz `some(page.through)` w następnym wywołaniu.

Sam wpis o śmierci nie dowodzi, czego nadal brakuje. Tylko `committed` potwierdza zmianę danych gracza. Przy `uncertain` sprawdź potwierdzenie pierwotnej operacji i wstrzymaj ponowne wydanie przedmiotów.

Odczytaj wszystkie strony `Recovery.lineage` dla tego świata i tej śmierci. Po odrodzeniu gracza utratę zniszczonego przedmiotu można potwierdzić dopiero po udanym pełnym zapisie poleceniem `save-all flush`. Zapis automatyczny i samo `save-all` nie wystarczą. Jeśli śledzenie było ciągłe, wywołaj `Recovery.claim` raz dla każdego pierwotnego slotu, podając te same komponenty i dokładną dodatnią liczbę z pola `eligible`. Przerwij, jeśli wystąpi luka lub zmieni się epoka. Przedmioty z wtyczek, pojemniki i stosy mogące zawierać inne przedmioty pozostają w historii. Samo ich zniknięcie nie uprawnia do przywrócenia. Serwer pamięta ograniczoną liczbę śmierci w każdym świecie, więc zgłaszaj roszczenia szybko. Starsza śmierć zwraca `gap`, a wiersz `forgotten` oznacza, że nic więcej z niej nie można już zwrócić.

W przypadku nagród pojawiających się zaraz po śmierci moba powiąż `entity_death.event_id` z `entity_death_result.death_event` w tej samej epoce. Tylko `recorded` potwierdza opisane dodania, odmowy i połączenia kul doświadczenia. Brak wyniku lub `unknown` niczego nie potwierdza. Nigdy nie przyznawaj przedmiotów na podstawie tych wierszy.

## Własne przedmioty {#custom-items}

Zarejestruj typ przedmiotu podczas ładowania wtyczki, korzystając z uprawnienia `registries`. Wtyczki natywne i wtyczki Wasm mogą korzystać z tego samego SDK. W poniższym przykładzie serwer zapisuje przedmiot pod identyfikatorem `smith:charm`. W kliencie bez modyfikacji gracz widzi szmaragd, chyba że paczka zasobów zawiera własny model przedmiotu. Jeśli gracze mają otrzymywać przedmiot wyłącznie od serwera, ustaw `creative: false`.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{plugin}
import calcite.combat_items.{AttackRange, BlocksAttacks, DamageReduction}
import calcite.item_types.{ItemType, register_private_component}
import calcite.items.{edit_item, new_item}
import calcite.kit.{Part}
import std.nbt.{Tag}

@plugin(id: "smith", name: "Smith", version: "0.1.0")
pub struct Smith {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try register_private_component(ctx, "charges", Tag.String("int"))
        var charm = ItemType { base: "minecraft:emerald", max_stack: 1, creative: false }
        charm.components.insert("smith:charges", Tag.Int(7))
        _ = try charm.register(ctx, "charm")
    }
}

pub fn make_charm(ctx: RegionCtx) -> List<u8> ! AbiError {
    var item = try new_item("smith:charm")
    try item.named("Aurora")
    try item.model("smith:aurora")
    try item.glint(true)
    return try item.build(ctx)
}

pub fn spend(ctx: RegionCtx, stack: List<u8>) -> List<u8>? ! AbiError {
    if stack.is_empty() { return none }
    var item = try edit_item(ctx, stack)
    if item.item_id() != "smith:charm" { return none }
    let Tag.Int(n) = try item.component(ctx, "smith:charges") else return none
    if n < 1 { return none }
    try item.set("smith:charges", Tag.Int(n - 1))
    return some(try item.build(ctx))
}

pub fn parry(ctx: RegionCtx, stack: List<u8>) -> List<u8> ! AbiError {
    var item = try edit_item(ctx, stack)
    var reach = (try AttackRange.read(ctx, item)) ?? AttackRange()
    var guard = (try BlocksAttacks.read(ctx, item)) ?? BlocksAttacks()
    reach.max_reach = 4.0f32
    guard.damage_reductions = [DamageReduction { factor: 0.5f32 }]
    try reach.set(mut item)
    try guard.set(mut item)
    return try item.build(ctx)
}
```

W jednym wywołaniu regionalnej funkcji zwrotnej odczytaj bieżącą zawartość slotu za pomocą `inventory_get` i przekaż ją do `spend`. Wywołaj `inventory_set` tylko wtedy, gdy wynikiem jest `some`. Funkcja `build` sprawdza cały stos bez zmiany ekwipunku. Nigdy nie zapisuj w ekwipunku migawki z poprzedniego wywołania funkcji zwrotnej.

Funkcja `change` sprawdza, jakie zmiany wprowadzono w komponencie, a `component` odczytuje jego aktualną wartość z uwzględnieniem wartości domyślnej. Funkcja `unset` ukrywa wartość domyślną, `reset` ją przywraca, a `copy_component` kopiuje pojedynczą wartość po uwzględnieniu zmian. Za pomocą `set` możesz ustawić dowolny zapisywany komponent, o ile jego kodek akceptuje podaną wartość. Reguły `Tool` są rozpatrywane po kolei, osobno dla szybkości wydobycia i dla przedmiotów wypadających z bloku. Funkcja `modifier` zastępuje jedną parę złożoną z atrybutu i identyfikatora, a `on_consume` dodaje efekt na końcu listy.

Od wersji API 1.142 `components(ctx)` ([`item_defaults`](api/inventory.md#item_defaults)) zwraca wszystkie bieżące wartości, w tym odziedziczone. `item_defaults` zwraca `wrong_phase` w `on_load` zarówno przy pierwszym, jak i ponownym wczytaniu wtyczki. `changed_keys()` wylicza tylko zmiany, w tym usunięcia. `overridden` sprawdza, czy wartość różni się od domyślnej.

`with_changes` kopiuje wybrane zmiany do nowego stosu i sprawdza cały wynik. Filtr otrzymuje pełne identyfikatory. Jeśli wybierzesz `minecraft:enchantments` lub `minecraft:stored_enchantments`, skopiowane zostaną też nieaktywne zaklęcia odpowiadające temu komponentowi. `matches_without` pomija podane komponenty, a gdy ostatni argument to `true`, również liczbę sztuk. Jeśli lista zawiera nieznany komponent, `matches_without` zwraca `not_found`. Typ przedmiotu i nieaktywne zaklęcia zawsze mają znaczenie.

`parry` ustawia maksymalny zasięg zwykłego ataku na cztery bloki i podczas blokowania zmniejsza o połowę obrażenia od trafień spełniających warunki. Przedmiot bez `attack_range` korzysta z `entity_interaction_range` gracza. Po `parry` obowiązują wartości komponentu, z marginesem 0.3 wokół bytu i zasięgiem 5 w trybie kreatywnym. `read` uwzględnia odziedziczone wartości i zwraca `none`, gdy brakuje komponentu. `set` zastępuje tylko ten komponent. Wszystkie pasujące reguły z `damage_reductions` są stosowane po kolei. Pusta lista nie blokuje żadnych obrażeń. W polach `types` i `bypassed_by` użyj `RegistrySet` z rejestrem `REGISTRY_DAMAGE_TYPE`. Zużycie przedmiotu określa `BlockingWear`, a dźwięki `SoundEvent`.

Funkcje `put_data` i `put_tag` zapisują dane `custom_data` w przestrzeni nazw wtyczki. Klient je widzi, więc nigdy nie ustalaj na ich podstawie liczby ładunków ani właściciela przedmiotu. Komponent prywatny pozostaje na serwerze i mogą go odczytać inne wtyczki serwerowe.

Przypisz stos do gracza za pomocą `edit.bind_to(ctx, owner)`, gdzie `owner` to UUID gracza. Odczytaj powiązanie przez `edit.bound_to(ctx)` lub usuń je przez `edit.unbind(ctx)`. Zapisz zmieniony stos. UUID jest widoczny w `minecraft:custom_data` pod kluczem `calcite:soulbound`. Starsze serwery bez tej funkcji traktują go jak zwykłe dane.

Właściciel może przenosić i zakładać przedmiot, ale nie może go wyrzucić ani włożyć do skrzyni. Przypisanego bloku nie można postawić. Przypisaną łódkę, wagonik, stojak na zbroję lub obraz można, a po zniszczeniu zostaje z nich zwykły przedmiot. Zachowuje go po śmierci nawet z klątwą znikania. Ograniczenia obejmują też zawierające go sakwy i skrzynie. Leje nie mogą go przenosić. Przedmiot nadal się zużywa i można go spożyć. Operatorzy i wtyczki z prawem zapisu mogą go zastąpić lub usunąć.

### Podpowiedzi i dane modelu {#tooltips-and-model-data}

Ten przykład ukrywa zaklęcia w podpowiedzi i zastępuje `strings` listą, która zawiera tylko `reward`. Aby wygląd przedmiotu się zmienił, pakiet zasobów musi korzystać z tej wartości. Funkcja `mark_reward` zwraca osobny stos bez zmiany ekwipunku.

```calx
import calcite.{RegionCtx, AbiError}
import calcite.items.{edit_item, TooltipEdit, ModelDataEdit}

pub fn mark_reward(ctx: RegionCtx, stack: List<u8>) -> List<u8> ! AbiError {
    var item = try edit_item(ctx, stack)
    _ = try item.edit_tooltip(ctx, TooltipEdit { hide: [String("enchantments")] })
    _ = try item.edit_model_data(ctx, ModelDataEdit { strings: some([String("reward")]) })
    return try item.build(ctx)
}
```

Wywołaj `item.current_tooltip(ctx)` i na wyniku użyj `.hides(name)`, aby sprawdzić, czy komponent jest na liście ukrytych komponentów. Wynik nie zależy od ustawienia `hide_tooltip`. Ten sam komponent nie może występować jednocześnie w `hide` i `show`, nawet pod różnymi nazwami, takimi jak `enchantments` i `minecraft:enchantments`.

`hide_groups` i `show_groups` przyjmują wartości `TooltipGroup`, także razem z nazwami w tej samej zmianie. `TooltipGroup.Details` oznacza zawartość przedmiotu: 17 komponentów, między innymi `potion_contents`, `banner_patterns`, `map_id` i `written_book_content`. Nie obejmuje `jukebox_playable`, `ominous_bottle_amplifier` ani `suspicious_stew_effects`, które możesz ukryć, podając ich nazwy. Każda z pozostałych grup to jeden komponent, a `components()` podaje identyfikatory. Aby przywrócić jeden wiersz ukrytej grupy, podaj jego nazwę w `show` w późniejszej zmianie. `hides_group(group)` i `hidden_groups()` uwzględniają grupę tylko wtedy, gdy jest ukryta w całości.

Jeśli zmiana zawiera nieznany komponent albo ma ten sam komponent jednocześnie ukryć i pokazać, przedmiot pozostaje bez zmian. Gdy pokażesz coś, co przedmiot domyślnie ukrywa, zmiana zostanie zapisana w stosie. `item.reset("tooltip_display")` przywraca wartość domyślną. Ukryty wiersz znika tylko z podpowiedzi. Klienci nadal otrzymują komponent, więc tajne dane trzymaj w komponencie prywatnym.

`item.current_model_data(ctx)` odczytuje obowiązujące dane modelu. Zastępowane są tylko podane listy. Użyj `[]`, aby opróżnić jeden kanał. Pozostałe kanały zachowują wartości i ich kolejność. Nowe kolory podawaj w formacie 24-bitowego RGB. Jeśli żadna wartość się nie zmieni, brakujące, usunięte i odziedziczone komponenty zachowają dotychczasowy stan.

### Nazwy, rzadkość i opisy {#names-rarity-and-lore}

Moduł `calcite.item_names` podaje nazwę, którą widzą gracze. Ten przykład wysyła nazwę stosu w nawiasach kwadratowych. Po najechaniu na nią kursorem pojawia się podpowiedź.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_names.{ItemName}
import calcite.items.{edit_item}
import calcite.kit.{to_bytes}

pub fn show_name(ctx: RegionCtx, player: Player, stack: List<u8>) ! AbiError {
    let item = try edit_item(ctx, stack)
    let name = try ItemName.read(ctx, item)
    try ctx.player_send(player, to_bytes(name.label()), false)
}
```

`text()` to własna nazwa, a gdy jej nie ma, tytuł podpisanej książki. Jeśli i jego brakuje, jest to nazwa samego przedmiotu. W przypadku mikstur, strzał z efektem, głów graczy, kompasów z `lodestone_tracker` i barwionych tarcz zależy ona od danych w stosie. Przedmiot wtyczki bierze nazwę z `item_name`, a gdy go nie ma, z identyfikatora. Jeśli jego `base` to jeden z wymienionych przedmiotów, klienci mogą pokazać inną nazwę, bo kierują się danymi w stosie.

`styled()` dodaje kolor rzadkości, a własną nazwę zapisuje kursywą. `hover` to sama podpowiedź, do użycia we własnym tekście. Pomija komponenty wtyczek i nieaktywne zaklęcia, także ze stosów wewnątrz przedmiotu. Dane `custom_data` pozostają, ponieważ klienci i tak otrzymują je razem z przedmiotem.

Każdy klient wyświetla tłumaczone nazwy w swoim języku. `translation_key()` podaje klucz nazwy samego przedmiotu. Aby uzyskać tekst po angielsku, na przykład do dziennika, wywołaj `ctx.text_plain(to_bytes(name.text()))`. Podobnie jak `components`, `ItemName.read` wymaga API 1.142 i zwraca `wrong_phase` w `on_load`.

`Rarity.read(ctx, item)` podaje zapisaną rzadkość, a `Rarity.Epic.set(mut item)` ją zmienia. `name.rarity`, podobnie jak kolor nazwy, uwzględnia też zaklęcia, ale nie te nieaktywne.

Własne nazwy i opisy są wyświetlane kursywą, chyba że ich tekst stanowi inaczej. `upright(ctx, text)` zamienia `Text` na tag bez kursywy, do użycia w `item.set("custom_name", tag)` lub `item.lore_line`. `shown_lore(ctx, item)` podaje opis w takim kolorze i z taką kursywą jak w podpowiedzi.

### Kompostowanie, jaja przywołujące i skóra {#composting-spawn-eggs-and-leather}

`calcite.item_info` mówi, co gra wie o przedmiocie. Ten przykład podaje, jak dobrze stos nadaje się na kompost.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_info.{compost_chance}
import calcite.items.{edit_item}

pub fn compost_note(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let chance = try compost_chance(ctx, try edit_item(ctx, stack)) else return String("Doesn't compost")
    return "Adds a layer {i32.saturate(chance * 100.0 + 0.5)}% of the time"
}
```

`compost_chance(ctx, item, level)` to szansa od 0 do 1, że jedna sztuka przedmiotu doda warstwę do kompostownika, w którym jest `level` warstw. `none` oznacza, że kompostowniki nie przyjmują przedmiotu, a 0, że przyjmują go, ale nigdy nie zyskują warstwy. Pomiń `level`, aby zapytać o kompostownik z jedną warstwą: w vanilli pusty zawsze zyskuje pierwszą. Od 7 warstw szansa wynosi 0.

Szansa zależy od komponentu `compostable` stosu i wczytanych paczek danych, także po `/reload`. Wywołanie kończy się błędem `unsupported`, jeśli paczka danych uzależnia ją od czegoś więcej niż kompostownik, na przykład od wyniku. Wymaga API 1.176. Aby podać własny stan bloku, wywołaj [`item_compost_chance`](api/inventory.md#item_compost_chance).

`spawn_egg(ctx, "minecraft:pig")` zwraca ID jaja przywołującego moba lub `none`, jeśli mob go nie ma. Jajo wtyczki jest wyszukiwane po ID, `brutes:brute_spawn_egg` dla `brutes:brute`, i musi domyślnie przywoływać tego moba. `spawned_type(ctx, item)` odczytuje, co przywołuje stos.

`shown_color(ctx, item)` zwraca kolor ufarbowanego przedmiotu jako RGB. Skórzana zbroja z vanilli bez barwnika daje `LEATHER_COLOR`, a każdy inny przedmiot bez barwnika `none`.

### Indywidualne opisy przedmiotów {#lore-per-viewer}

Funkcja `player_item_lore(player, rows)` pozwala wyświetlić wybranemu graczowi inne opisy przedmiotów bez zmieniania samych przedmiotów. W SDK wypełnij strukturę `ViewerLore` za pomocą `put(ctx, key, lines)` i wyślij ją z regionu gracza funkcją `send`. Nowe opisy zastępują wszystkie opisy wyświetlane wcześniej temu graczowi przez wtyczkę. Wysłanie pustej struktury usuwa je wszystkie. Opisy pozostają widoczne do rozłączenia gracza lub przeładowania wtyczki.

Parametr `key` to ścieżka jednego z własnych przedmiotów wtyczki, np. `charm`. Aby dodać wiersz opisu do innego stosu, przypisz mu klucz za pomocą `viewer_key`. Inni klienci widzą ten klucz, więc używaj go wyłącznie do wyświetlania opisów. Klucz bez wierszy ukrywa opis przedmiotu. Gracze w trybie kreatywnym widzą zapisany opis.

Dla klucza z innej przestrzeni nazw funkcja zwraca `denied`. Błąd `bad_argument` występuje, gdy podasz więcej niż 32 klucze, 16 wierszy na klucz, 256 bajtów na wiersz lub 8192 bajty łącznie.

### Przedmioty jako tekst {#items-as-text}

Moduł `calcite.item_text` zapisuje przedmiot tak, jak robią to polecenia. Możesz trzymać go w pliku konfiguracyjnym albo pokazać administratorowi, co jest w nim zapisane.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_text.{format_item, parse_item}
import calcite.items.{edit_item}

// Such as minecraft:iron_sword[minecraft:damage=5,!minecraft:tool].
pub fn describe(ctx: RegionCtx, stack: List<u8>) -> String ! AbiError {
    let item = try edit_item(ctx, stack)
    return try format_item(ctx, item)
}

pub fn three_of(ctx: RegionCtx, text: String) -> List<u8> ! AbiError {
    let item = try parse_item(ctx, text, 3)
    return try item.build(ctx)
}
```

Tekst zawiera pełny identyfikator i własne zmiany stosu, bez liczby sztuk i wartości domyślnych przedmiotu. W przeciwieństwie do `hover` zawiera komponenty wtyczek, także prywatne, więc nie pokazuj go graczom, którzy nie powinni ich widzieć.

`parse_item` odczytuje to samo co `/give`, na przykład `iron_sword[damage=5,!tool]`, i sprawdza gotowy stos. Zwraca `not_found` dla nieznanego przedmiotu i `bad_argument` dla wszystkiego innego, czego nie może odczytać. `format_item` zwraca `unsupported`, jeśli z tekstu nie dałoby się odtworzyć tego samego stosu. Dzieje się tak przy nieaktywnych zaklęciach, wartości NaN w danych lub ponad 64 KiB zmian.

### Jedzenie, napoje i wyposażenie {#food-drinks-and-equipment}

Moduł `calcite.consumables` określa, co się dzieje, gdy przedmiot zostanie zużyty. Funkcja `tonic` tworzy napój, którego wypicie trwa pół sekundy. Leczy on zatrucie, następnie w połowie przypadków daje szybkość i rozpoczyna czas odnowienia trwający dziesięć sekund.

```calx
import calcite.{AbiError, REGISTRY_MOB_EFFECT, RegionCtx}
import calcite.consumables.{Consumable, ConsumeEffect, Food, UseAnimation, UseCooldown}
import calcite.items.{ItemEffect, new_item}
import calcite.registry_sets.{RegistrySet}
import calcite.sounds.{SoundEvent}

pub fn tonic(ctx: RegionCtx) -> List<u8> ! AbiError {
    var poison = RegistrySet.empty(REGISTRY_MOB_EFFECT)
    _ = try poison.add(ctx, "poison")
    let drink = Consumable {
        seconds: 0.5f32, animation: UseAnimation.Drink, particles: false,
        sound: some(SoundEvent.Named("item.honey_bottle.drink")),
        effects: [
            ConsumeEffect.Remove(poison),
            ConsumeEffect.Apply([ItemEffect { id: "speed", ticks: 200 }], 0.5f32),
        ],
    }
    let gain = Food { nutrition: 2, saturation: 0.4f32, can_always_eat: true }
    let wait = UseCooldown { seconds: 10.0f32 }
    var item = try new_item("honey_bottle")
    try drink.set(mut item)
    try gain.set(mut item)
    try wait.set(mut item)
    return try item.build(ctx)
}
```

Przedmiotu bez `Consumable` nie można zjeść ani wypić. `Food` określa, jak bardzo syci. Bez `can_always_eat` gracze, którzy nie są głodni, mogą go użyć tylko w trybie kreatywnym. Efekty z listy `effects` działają po kolei po zakończeniu użycia. `Apply` jednym losowaniem rozstrzyga, czy dać wszystkie dawki, czy żadnej. Pozostałe rodzaje to `Remove`, `ClearAll`, `Teleport` i `PlaySound`. Bez `sound` użycie przedmiotu nie wydaje dźwięku.

`Equippable` z modułu `calcite.equipment` to cały komponent `equippable`: slot, dźwięki, `asset_id`, a także to, kto może nosić przedmiot i czy działają na niego dozowniki oraz nożyce.

`read` i `set` działają tak samo jak w `AttackRange`. `item.food`, `item.cooldown` i `item.equip` pozwalają krócej ustawić najczęściej używane pola. Aby ustawić wartości domyślne własnego przedmiotu, wstaw `as_tag()` do `components`. `Consumable.read` zwraca `unsupported` dla efektu z polem `hidden_effect`, ponieważ nie może go zachować. Taki stos odczytaj za pomocą `item.component`.

### Zdolności przedmiotów {#item-abilities}

Moduł `calcite.item_abilities` przypisuje jedną akcję do kliknięcia z przedmiotem w ręce. Za pomocą `@on` wybierz zdarzenia, które uruchamiają zdolność. Może to być `"player_use_item"` (kliknięcie prawym przyciskiem myszy), `"player_interact_block"`, `"player_interact_entity"` lub `"player_swing"`. Funkcja `ability_input(ctx, e)` odczytuje zdarzenie i zwraca `none`, jeśli ręka jest pusta lub inna funkcja już obsłużyła kliknięcie. Funkcja `claim(ctx, rule)` sprawdza przedmiot, rękę i to, czy gracz się skrada. Następnie ponownie sprawdza slot i oznacza kliknięcie jako obsłużone, dlatego wywołaj ją przed wykonaniem jakiejkolwiek akcji.

W zdarzeniu `player_interact_block` odczytaj kliknięcie przez `BlockClick.read(e)` z `calcite.item_abilities`. Wywołaj `set_block(ctx, false)`, aby pominąć działanie bloku i pozwolić zadziałać przedmiotowi, na przykład postawić blok przy beczce. Dzięki `set_item(ctx, false)` główna ręka może nadal wykonać zwykłą czynność, jak otwarcie beczki, ale blok nie pobierze przedmiotu i przedmiot nie zostanie postawiony.

Po wyłączeniu użycia przedmiotu blok wykona domyślną czynność głównej ręki tylko wtedy, gdy pierwotny stos normalnie dałby `TRY_WITH_EMPTY_HAND`. Drugi kwiat nie zmienia zawartości pełnej doniczki. Patyk nie wysadzi naładowanej kotwicy odrodzenia, gdy w drugiej ręce jest jasnogłaz. Jeśli można by postawić świecę na torcie, gracz ani jej nie postawi, ani nie zje tortu.

Po wyłączeniu bloku aktywna instancja nadal otrzymuje kliknięcie i może otworzyć swoje menu. Na starszych serwerach `BlockClick.read` przyjmuje `true` dla każdej brakującej opcji.

Oba ustawienia zaczynają od `true` dla każdej ręki. Kolejna procedura obsługi może je zmienić. Nadal obowiązują zwykłe kontrole skradania, uprawnień i czasu odnowienia. Anulowanie zatrzymuje obie czynności. Osobne żądanie `player_use_item` ma własną decyzję.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.item_abilities.{Ability, ability_input}
import calcite.kit.{Event}

@plugin(id: "mender", name: "Mender", version: "0.1.0")
pub struct Mender {
    mend: Mend
}

// Sneak and right-click with an amethyst shard to heal two hearts, every five seconds.
@on("player_use_item")
pub fn mend(ctx: RegionCtx, e: Event) ! AbiError {
    let rule = Ability { item: "minecraft:amethyst_shard", sneaking: some(true), cooldown_ticks: 100 }
    var click = (try ability_input(ctx, e)) else return
    if try click.claim(ctx, rule) {
        try ctx.player_heal(click.player, 4.0f32)
    }
}
```

- Parametr `cooldown_ticks` (od 0 do 72000) włącza na przedmiocie standardowy wskaźnik czasu odnowienia. Działa tylko ze zdarzeniem `"player_use_item"`. Przejęcie zamachu zachowuje animację. Użyj `Event.cancel`, aby ukryć ją przed innymi graczami. Atak jest obsługiwany oddzielnie.
- Aby zużyć ładunek wraz z rozpoczęciem odnowienia, ustaw `after_use: some(try item.build(ctx))` w regule `Ability` przekazywanej do `claim` w `player_use_item`. To propozycja zmiany. Nie zmieniaj zawartości tego pola do końca zdarzenia. Użyj `after_use: some([])`, aby opróżnić rękę. Pomiń argument, aby zachować przedmiot.
- Kliknięcie bloku może też wywołać zdarzenie użycia przedmiotu. Osobna dla każdego gracza struktura `AbilityGate` pozwala uruchomić daną zdolność najwyżej raz na tick.
- Rozpoznawaj przedmiot po identyfikatorze lub prywatnym komponencie. Nie polegaj na nazwie ani opisie, bo gracz może je skopiować.

W obsłudze przedmiotów pomagają też poniższe moduły.

| Moduł | Zastosowanie |
| --- | --- |
| `calcite.item_cooldowns` | Pozwala wtyczce śledzić czasy odnowienia i liczbę ładunków. Przedmioty i zdarzenia wyzwalające o tej samej wartości `group` mają wspólny czas odnowienia i wspólną pulę ładunków. Funkcja `Cooldowns.claim(tick, rule)` zużywa ładunek, jeśli był dostępny, i zwraca informację, czy się to udało. Funkcja `read` podaje liczbę pozostałych ładunków. Na każdego gracza przypada jedna tabela z 64 grupami. Serwer jej nie zapisuje, a klient jej nie wyświetla. |
| `calcite.item_triggers` | Funkcja `first_trigger(ctx, e, rules)` zwraca indeks pierwszej reguły pasującej do zdarzenia. Uwzględnia m.in. przedmiot, rękę, blok, świat i uprawnienia. Sama nie uruchamia żadnej akcji. |
| `calcite.item_instances` | Obsługuje unikatowe przedmioty. Każdy otrzymuje numer seryjny i numer wersji w prywatnych komponentach oraz własny zapis na serwerze. Moduł odrzuca kopie starszych wersji. Korzystaj z niego tylko w instancji globalnej. W nagłówku modułu znajdziesz opis bezpiecznego przekazywania przedmiotów. |
| `calcite.item_models` | Umożliwia narzędziu do budowania wtyczki tworzenie definicji przedmiotów, modeli, tekstur i plików wyposażenia dla paczki zasobów (`ModelPack`). Umieść te pliki w katalogu wtyczki przed jej spakowaniem. |

### Sprawdź pliki obrazów przed pakowaniem {#check-image-files-before-packing}

`TextureAsset.new` łączy identyfikator z plikiem PNG. `identifier()` zwraca identyfikator, `texture_path()` klucz zasobu, a `file()` ścieżkę względem katalogu głównego wtyczki. `TextureAsset.from_file` ustala typowy identyfikator. Drugi klucz wskazuje, gdzie klient już szuka obrazu. Nie zmienia tego miejsca.

Jawna ścieżka musi wskazywać plik PNG w katalogu `textures/`, na przykład `smith:textures/entity/ash.png`. Dla skórek zwierząt i noszonego wyposażenia przekaż `none` jako animację. Metadane animacji dotyczą obrazów w atlasie, takich jak tekstury bloków i przedmiotów.

```calx
import calcite.{AbiError}
import calcite.item_models.{ModelPack, TextureAsset}
import calcite.variants.{SkinVariant}

pub fn check_skin(pack: mut ModelPack, skin: SkinVariant, png: List<u8>) -> List<String> ! AbiError {
    let ash = try TextureAsset.new("smith:entity/wolf/ash")
    try pack.add_texture(ash, png, none)
    return try pack.missing_textures(try skin.textures())
}
```

`SkinVariant.textures()` wymienia każdy obraz raz, zaczynając od dorosłych zwierząt. `EquipmentLayers.textures()` zachowuje kolejność rysowania. Dwie części ciała mogą używać tego samego identyfikatora z różnymi plikami. `missing_textures` wymienia każdy brakujący plik w tej przestrzeni nazw raz. Ustaw `include_external` na `true`, aby uwzględnić inne przestrzenie. Sprawdzane są tylko pliki dodane do tej kompilacji.

### Zestawy wyposażenia i statystyki {#equipment-sets-and-stats}

Moduł `calcite.equipment` pozwala podczas obsługi `"player_equipment_changed"` odczytać, co gracz ma na sobie. Funkcja `set_count(e, pieces)` liczy założone elementy zestawu, a `Bonuses` gromadzi do ośmiu efektów i przekazuje je za pomocą [`player_equipment_effects`](players.md#gear-bonuses). Moduł `calcite.item_stats` sumuje wartości danej statystyki ze wszystkich założonych elementów wyposażenia. Wtyczka określa statystykę, np. szansę na trafienie krytyczne, i decyduje, jak wykorzystać wynik.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.equipment.{Bonuses, Piece, Slot, set_count}
import calcite.kit.{Event}

@plugin(id: "goldset", name: "Gold set", version: "0.1.0")
pub struct GoldSet {
    dress: Dress
}

// Two pieces of gold armor give Haste I, all four give Haste II.
@on("player_equipment_changed")
pub fn dress(ctx: RegionCtx, e: Event) ! AbiError {
    if e.get<bool>("unavailable") ?? false { return }
    let worn = try set_count(e, [
        Piece { slot: Slot.Head, item: "minecraft:golden_helmet" },
        Piece { slot: Slot.Chest, item: "minecraft:golden_chestplate" },
        Piece { slot: Slot.Legs, item: "minecraft:golden_leggings" },
        Piece { slot: Slot.Feet, item: "minecraft:golden_boots" },
    ])
    var gains = Bonuses {}
    if worn >= 2 { try gains.offer("minecraft:haste", if worn == 4 { 1 } else { 0 }) }
    try gains.apply(ctx, e)
}
```

### Gwiazdki pirotechniczne i rakiety {#firework-stars-and-rockets}

`copy_star` dodaje efekt gwiazdki na końcu listy efektów rakiety. Zawartość obu slotów pozostaje bez zmian. Jeśli brakuje któregoś komponentu lub jest on zamaskowany, funkcja zwraca `none`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.fireworks.{FireworkExplosion, Fireworks}
import calcite.items.{edit_item}

pub fn copy_star(ctx: RegionCtx, star: List<u8>, rocket: List<u8>) -> List<u8>? ! AbiError {
    if star.is_empty() or rocket.is_empty() { return none }
    let source = try edit_item(ctx, star)
    var target = try edit_item(ctx, rocket)
    let effect = try FireworkExplosion.read(ctx, source) else return none
    var show = try Fireworks.read(ctx, target) else return none
    show.explosions.push(effect)
    try show.set(mut target)
    return some(try target.build(ctx))
}
```

Utwórz gwiazdkę za pomocą `FireworkExplosion` i wybierz kształt `FireworkShape`. Listy `colors` i `fade_colors` zachowują liczby całkowite ze znakiem, powtórzenia i kolejność. Opcje `has_trail` i `has_twinkle` ustawiaj niezależnie. Rakieta może mieć do 256 efektów. Parametr `flight_duration` przyjmuje wartości od 0 do 255. Zwykła rakieta dziedziczy wartość 1. Pusty komponent `Fireworks` używa wartości 0.

## Zapisywanie miejsc w pojemniku {#saving-container-slots}

Przekaż listę `Items` pojedynczej encji bloku do `ItemSlots.read_items`. Kodek zamienia liczbowe indeksy miejsc na liczby całkowite. Jeśli brakuje pola `Slot`, przyjmuje wartość 0. Liczy się tylko 8 najmniej znaczących bitów, więc `-1b` oznacza miejsce 255. Dla `minecraft:container` funkcja `ItemSlots.read_container` wymaga liczbowego pola `slot` i zagnieżdżonego pola `item`. Za każdym razem podaj pojemność (0–256), aby zachować puste miejsca na końcu. Obie funkcje odrzucają błędne wpisy, powtórzone miejsca i indeksy spoza zakresu. Cała lista musi mieścić się w limitach 2 MiB dla danych NBT przedmiotu.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.item_slots.{ItemSlots}
import calcite.items.{new_item}
import std.nbt.{Tag}

pub fn packed(ctx: RegionCtx, items: Tag) -> List<u8> ! AbiError {
    let slots = try ItemSlots.read_items(ctx, 27, items)
    var box = try new_item("shulker_box")
    try box.set("container", try slots.container(ctx))
    return try box.build(ctx)
}
```

Zacznij od `ItemSlots.empty(size)` lub zapisanej listy. `get(slot)` zwraca kopię albo `none`. Obie funkcje zachowują zapisaną liczbę przedmiotów od 1 do 99, nawet jeśli bieżący limit stosu dla tego typu przedmiotu jest niższy. Przed zapisem sprawdź stos za pomocą `build(ctx)`. `set(ctx, slot, stack)` sprawdza nowy stos przed zastąpieniem starego. Przekaż `none`, aby opróżnić miejsce. `items(ctx)` i `container(ctx)` sprawdzają każdy stos i zwracają tylko zajęte miejsca w kolejności rosnącej, bez zapisu do ekwipunku.

`edit.with_type(ctx, "iron_pickaxe")` tworzy sprawdzoną kopię z tą samą liczbą przedmiotów, jawnie ustawionymi wartościami i oznaczeniami usunięcia. Pozostałe komponenty dziedziczą wartości domyślne nowego typu. Oryginał pozostaje bez zmian, nawet jeśli liczba przedmiotów przekracza nowy limit.

### Przedmioty we własnych danych {#items-in-your-own-data}

`calcite.item_records` zamienia stosy na bajty do zapisanego rekordu lub pliku i z powrotem. `save_items(ctx, items)` przyjmuje do 256 miejsc, a puste oznacza jako `none`. `load_items(ctx, bytes)` zwraca tę samą listę z zachowaną kolejnością, długością i pustymi miejscami. `save_item` i `load_item` robią to samo z jednym stosem. Zachowują wszystkie komponenty, także prywatne, zawartość pojemników oraz liczby od 1 do 99. Dotyczy to też liczby ponad limit przedmiotu. `build(ctx)` ją odrzuca, więc podziel stos, zanim umieścisz go w miejscu.

```calx
import calcite.{AbiError, DATA_OWNER_PLAYER, LIFETIME_SAVED, Player, RegionCtx}
import calcite.item_records.{load_items, save_items}
import calcite.items.{ItemEdit}

pub fn store_backpack(ctx: RegionCtx, player: Player, items: List<ItemEdit?>) ! AbiError {
    try ctx.data_write(DATA_OWNER_PLAYER, player.raw, LIFETIME_SAVED, "backpack", try save_items(ctx, items))
}

pub fn backpack(ctx: RegionCtx, player: Player) -> List<ItemEdit?> ! AbiError {
    let record = try ctx.data_read(DATA_OWNER_PLAYER, player.raw, LIFETIME_SAVED, "backpack")
    if record.is_empty() { return [] }
    return try load_items(ctx, record)
}
```

Każde wywołanie udaje się dla wszystkich stosów albo kończy się błędem, więc nigdy nie otrzymasz części listy. Zapis kończy się błędem `bad_argument`, jeśli stos jest nieprawidłowy lub rekord przekroczyłby 2 MiB albo 64 zagnieżdżone kontenery. `data_write` przyjmuje rekordy do 1 MiB. Odczyt kończy się błędem `bad_layout`, jeśli bajty nie są jednym znacznikiem NBT, `not_found` dla niezarejestrowanego przedmiotu, na przykład z brakującej wtyczki, i `bad_argument` przy każdym innym problemie z rekordem. Zachowaj go, jeśli odczyt się nie uda. Zapis i odczyt kończą się błędem `wrong_phase`, jeśli rejestry świata nie są jeszcze dostępne, np. w `on_load`.

Rekord podaje wersję gry, która go zapisała, a odczyt w innej kończy się błędem `unsupported`. Po aktualizacji przekaż `any_version: true`, aby mimo to spróbować. Nic nie jest konwertowane, więc stos o zmienionym formacie może się nie odczytać lub wyjść inny. Rekord z polami dodanymi przez późniejszą wersję SDK zawsze kończy się błędem `unsupported`. Sprawdź wynik, zanim zastąpisz rekord.

## Tworzenie stosów bez SDK {#building-stacks-without-the-sdk}

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `item_make(item, count, components)` | Tworzy stos zawierający `count` sztuk przedmiotu wskazanego przez wpis rejestru `item`. W parametrze `components` przekaż tag złożony ze zmianami komponentów danych w takim samym formacie jak w polu `components` stosu. Znak `!` przed identyfikatorem usuwa dany komponent. Jeśli nie ma zmian, przekaż pusty ciąg bajtów. Funkcja zwraca stos w formacie NBT akceptowanym przez `inventory_set`. Sprawdza go tak samo jak standardowy Minecraft sprawdza stos utworzony na podstawie argumentu polecenia. Każdy komponent musi być zgodny ze swoim kodekiem, a liczba sztuk musi mieścić się w zakresie od 1 do maksymalnego rozmiaru stosu danego przedmiotu. | `bad_handle`, jeśli wpis nie wskazuje przedmiotu. `bad_argument`, jeśli podano powietrze, liczbę sztuk spoza zakresu od 1 do maksymalnego rozmiaru stosu, nieistniejący typ komponentu, wartość odrzucaną przez kodek lub komponent wtyczki, który jest wysyłany, ale nigdy nie jest zapisywany. Ten sam błąd występuje, gdy `custom_data` ustawia `"calcite:item"`, stos zajmuje ponad 2 MiB w formacie NBT lub `components` nie jest tagiem złożonym. `bad_layout`, jeśli `components` nie jest w formacie NBT. `wrong_phase`, jeśli rejestry świata nie są jeszcze dostępne, np. w `on_load`. |
| `item_component(stack, component)` | Na podstawie wpisu typu komponentu w rejestrze zwraca jeden komponent danych stosu w formacie NBT. Zwraca wartość ze stosu, a jeśli jej nie ma, domyślną wartość przedmiotu. Jeśli brakuje obu wartości lub stos jest pusty, zwraca pusty ciąg bajtów. | `bad_handle`, jeśli wpis nie wskazuje typu komponentu. `bad_argument`, jeśli z danych nie można odczytać stosu. `bad_layout`, jeśli `stack` nie jest w formacie NBT. `wrong_phase`, jeśli rejestry świata nie są jeszcze dostępne. |
| `item_potion(stack)` | Odczytuje zawartość mikstury w stosie, efekty bazowe przed użyciem i wyświetlany kolor. Nie nakłada efektów. Złożony znacznik NBT z zapisaną wartością `contents`, listą `base_effects` i 32-bitową liczbą całkowitą `color`. Brak bajtów, gdy brakuje komponentu lub stos jest pusty. | `bad_argument`, `bad_layout`, `wrong_phase` |
| `item_crafting_remainder(item)` | Zwraca przedmiot, który zwykle pozostaje w siatce wytwarzania po zużyciu jednej sztuki składnika. Pozostaje jedna sztuka z domyślnymi komponentami. | `not_found`, gdy nic nie pozostaje lub pozostały przedmiot jest niedostępny. `bad_handle`, gdy wpis jest nieprawidłowy, przedmiot został wycofany lub wpis pochodzi z innego rejestru. `wrong_phase` podczas ładowania lub zanim rejestry przedmiotów będą gotowe. |

Po użyciu wiadra wody zostaje puste wiadro. W przypadku własnego przedmiotu przed rejestracją ustaw `ItemType.crafting_remainder` na przykład na `some(String("minecraft:bowl"))`. Receptura może samodzielnie określać, co pozostaje, jak przy kopiowaniu książki. Komponent `minecraft:use_remainder` dotyczy używania przedmiotu.
| `item_parse(text)` | Przedmiot zapisany tak jak w poleceniu, np. `minecraft:stick[max_stack_size=5]`, jako złożony tag NBT: `item`, czyli stos z jedną sztuką, i `read`, czyli liczba zajętych jednostek UTF-16 tekstu. To, co następuje po przedmiocie, nie jest odczytywane. Dla tekstu, który nie jest przedmiotem, tylko `error`, czyli opis błędu po angielsku. | `bad_argument` dla zbyt długiego tekstu. `wrong_phase`, zanim świat ma swoje rejestry. |

```calx
let sword = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:diamond_sword")
let damage = try ctx.id_resolve(REGISTRY_DATA_COMPONENT_TYPE, "minecraft:damage")
var patch = List<u8>()
encode_any(parse_snbt("\{'minecraft:damage': 5, 'minecraft:custom_name': 'Edge'\}")!, mut patch)
let edge = try ctx.item_make(sword, 1, patch)
let worn = try ctx.item_component(edge, damage)    // 5, as NBT
```

Podczas edycji mikstury lub strzały z efektem trzymaj efekty bazowe oddzielnie. Dopisanie ich do listy własnych efektów podwoiłoby dawkę. `effects()` podaje obie grupy w kolejności użycia przed przeliczeniem czasu trwania.

```calx
import calcite.potions.{potion_of}

if let info = try potion_of(ctx, stack) {
    var contents = info.contents.copy()
    contents.custom_color = some(0x3366cc)
    try contents.apply(mut edit)
}
```

## Bieżące menu {#the-current-menu}

W wywołaniu regionu lub serwera z dostępem do ekwipunku funkcja `current_menu` odczytuje zatwierdzoną zawartość górnych pól w `slots` i stos na kursorze w `carried`. Puste pola zachowują pozycję. Gdy nie otwarto pojemnika, `inventory` zawiera wynik wytwarzania w polu 0 i składniki w polach od 1 do 4. Użyj `item` do edycji niezależnej kopii. Oczekujące zmiany są widoczne po zatwierdzeniu. SDK wywołuje `player_menu_view` raz na każdy odczyt stanu menu.

`menu` zawiera identyfikator menu. Ekwipunek wierzchowca ma nazwę `mount`, a siatka wytwarzania gracza `inventory`. Dla wytwarzacza `slots` zawiera tylko dziewięć pól wejściowych bez pola wyniku.

```calx
import calcite.menu_view.{MenuDetails, current_menu}

let screen = try current_menu(ctx, player)
if let MenuDetails.Choices(rows) = screen.details {
    if let id = rows.choice() { try ctx.log(LOG_LEVEL_INFO, id) }
}
```

`Choices` wylicza receptury przecinarki lub wzory krosna w kolejności przycisków. Jeśli żaden wiersz nie pasuje, `choice` zwraca `none`. Podczas handlu `hint` to żądany wiersz, a `active` to oferta odpowiadająca zapłacie lub -1. `Furnace` podaje pozostały czas spalania i dotychczasowy czas obróbki. `Brewing` podaje pozostały czas i paliwo. Przed dzieleniem sprawdź każdą wartość całkowitą.

`MenuDetails.Plain` nie udostępnia dodatkowych danych. Dotyczy to kosztów zaklinania i kowadła, strony na pulpicie, ustawień magicznej latarni i wyłączonych pól wytwarzacza. W późniejszych wersjach mogą pojawić się nowe warianty. `Brewing` zwraca `ticks_left`, `total_ticks`, `fuel` i `total_fuel`. Handlarz może mieć do 4096 ofert, jeśli odpowiedź mieści się w 1 MiB. Surowsze ograniczenia kosztów, liczby użyć i doświadczenia dla dostawcy ofert nie mają tu zastosowania.

Klient może ponownie użyć `window`, a licznik `state` może zacząć od początku. Używaj `same_opening` w ramach jednego uruchomienia serwera. Po zastąpieniu menu `refresh` zgłasza `conflict`. Tylko instancja wtyczki będąca właścicielem widoku uzyskuje jego identyfikator i numer wersji z `Tracked`. Widoki bez śledzenia i ekrany aktywnych instancji są niedostępne.

Po otrzymaniu `wrong_phase` spróbuj ponownie przy kolejnym wywołaniu regionu. Ten błąd może wystąpić podczas tury moba, gdy serwer przetwarza kliknięcie lub recepturę albo gdy encje potrzebne do menu są niedostępne. Wywołania usług, dostawców oraz `mob_ai` nie mogą odczytywać śledzonych widoków, nawet własnych. Jeśli otwarty pojemnik otrzyma `LootTable`, odczyt zwróci `conflict`.

## Wirtualne pojemniki {#virtual-containers}

Wtyczka może otworzyć ekran pojemnika niepowiązanego z żadnym blokiem i użyć go jako menu z przyciskami. Domyślnie przedmioty w takim menu służą tylko do wyświetlania. Kliknięcie nie przenosi niczego w menu ani w ekwipunku gracza, a zamknięcie menu przywraca poprzedni stan kursora. Wtyczka może jednak zezwolić na przenoszenie przedmiotów. Poniższe funkcje wymagają uprawnienia `virtual` i działają na graczu w regionie, w którym je wywołano.

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `inventory_open_virtual(player, menu, title)` | Otwiera ekran po pomyślnym zakończeniu wywołania. Zwraca ekwipunek, który możesz wypełnić za pomocą `inventory_set` jeszcze w tym samym wywołaniu. Parametr `menu` przyjmuje wartości od `minecraft:generic_9x1` do `minecraft:generic_9x6` (od 9 do 54 slotów), `minecraft:anvil` (3) lub `minecraft:hopper` (5). Parametr `title` to komponent tekstowy. | `unsupported` dla innego menu. `bad_handle`, jeśli uchwyt nie wskazuje menu. `denied` podczas obsługi `"container_open"`, `"container_closing"` lub `"container_close"`. `bad_layout` lub `bad_argument` w przypadku nieprawidłowego tytułu. |
| `inventory_track_virtual(inventory, key)` | W tym samym wywołaniu włącza odbieranie zdarzeń `"virtual_menu"` dotyczących tego ekranu i zwraca numer widoku. Parametr `key` to liczba, którą wtyczka wybiera, aby odróżniać swoje menu. | `bad_argument` dla klucza ujemnego. `conflict`, jeśli śledzenie ekranu jest już włączone. `denied` dla ekranu innej wtyczki. |
| `inventory_set_virtual_interactive(inventory, put, take)` | Po włączeniu śledzenia, w tym samym wywołaniu, pozwala określić, do których slotów gracz może wkładać przedmioty i z których może je wyjmować. W parametrach `put` i `take` każdemu slotowi odpowiada jeden bit. Najmniej znaczący bit odpowiada slotowi 0. | `conflict`, jeśli nie włączono śledzenia. `unsupported` dla kowadła. `bad_argument`, jeśli ustawiono bit za ostatnim slotem. `denied` dla ekranu innej wtyczki lub ekranu, który jest już otwarty. |
| `inventory_edit_virtual(player, view)` | Zwraca kopię zawartości slotów otwartego ekranu do edycji za pomocą `inventory_set`. Po pomyślnym zakończeniu wywołania wszystkie zmiany wchodzą w życie jednocześnie. | `stale_handle`, jeśli ekran nie jest już otwarty. `denied` dla ekranu innej wtyczki. `conflict`, jeśli w kolejce jest już edycja lub zamknięcie ekranu. |
| `inventory_set_virtual_title(inventory, title)` | W ramach takiej edycji zmienia tytuł bez zamykania ekranu. | `unsupported` dla kowadła lub leja. `denied`, jeśli ekwipunek nie jest kopią do edycji. |
| `inventory_close_virtual(player, view)` | Zamyka ekran, jeśli gracz nadal ma otwarty ten sam widok. | Jak w `inventory_edit_virtual`. |

Jeśli choć jeden zapis się nie powiedzie, serwer odrzuca całą edycję. Gdy wtyczka deklaruje API 1.174 lub nowsze, `inventory_size` i `inventory_get` zwracają dla niej potem `conflict`. W menu z podziałem na strony zmieniaj zawartość slotów i tytuł w ramach jednej edycji.

Zdarzenie `"virtual_menu"` informuje o otwarciu ekranu, kliknięciu gracza i zamknięciu ekranu. W poniższym przykładzie polecenie `/menu` otwiera menu z jednym rzędem slotów i szmaragdem pośrodku. Kliknięcie szmaragdu zamyka menu.

```calx
import calcite.{AbiError, REGISTRY_MENU, RegionCtx, VIRTUAL_MENU_PHASE_CLICK}
import calcite.attrs.{Owner, command, on, permission, plugin, session}
import calcite.items.{new_item}
import calcite.kit.{Event, Source, Text, tell}

@plugin(id: "menus", name: "Menus", version: "0.1.0")
pub struct Menus {
    use_menu: UseMenu
    open_menu: OpenMenu
    menu: Menu
    clicked: Clicked
}

const MAIN: i64 = 1

@permission("menus.use")
pub struct UseMenu {}

// The menu the player has open, for the clicks in it.
@session(per: Owner.Player)
pub struct OpenMenu {
    pub number: i64 = 0
}

@command("menu", requires: "menus.use")
pub fn menu(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    let row = try ctx.id_resolve(REGISTRY_MENU, String("minecraft:generic_9x1"))
    let screen = try ctx.inventory_open_virtual(player, row, try Text.plain("Menu").component(ctx))
    var button = try new_item("minecraft:emerald")
    try button.named("Say hello")
    try ctx.inventory_set(screen, 4, try button.build(ctx))
    try (OpenMenu { number: try ctx.inventory_track_virtual(screen, MAIN) }).put(ctx, player)
}

@on("virtual_menu")
pub fn clicked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    if e.get<i64>("key") != some(MAIN) or e.get<u32>("phase") != some(VIRTUAL_MENU_PHASE_CLICK) { return }
    if e.get<i32>("slot") == some(4) {
        try tell(ctx, player, Text.plain("Hello!"))
        try ctx.inventory_close_virtual(player, (try OpenMenu.of(ctx, player)).number)
    }
}
```

Wtyczka prosi o uprawnienia `commands`, `events`, `persistence`, `virtual` i `world_write`. W rozdziale [Zdarzenia](events.md#blocks-items-and-inventories) znajdziesz opis poszczególnych faz i dowiesz się, jak wcześniej przechwycić kliknięcie za pomocą `"inventory_click"`. Jeśli klient wyśle drugie kliknięcie, zanim otrzyma wynik pierwszego, serwer pominie drugie kliknięcie i ponownie wyśle zawartość ekranu. W zarezerwowanym menu, z którego można tylko wyjmować przedmioty, seria kliknięć z klawiszem Shift odebranych w tym samym ticku może dotyczyć różnych, jeszcze niezmienionych pól. Przy ustawieniu `reserved_loot_deposits = true` ten wyjątek obejmuje też wyjmowanie przedmiotów z zarezerwowanych menu, w których można je również umieszczać. Nigdy nie dotyczy wkładania przedmiotów. Każde kliknięcie wymaga osobnej zgody.

Aby gracze mogli przechowywać przedmioty w takim menu, wywołaj `inventory_set_virtual_interactive` po `inventory_track_virtual`. Jeśli chcesz udostępnić dwa pierwsze rzędy skrzyni, ustaw zarówno `put`, jak i `take` na `(1u64 << 18) - 1`. Pozostałe sloty nadal będą działać jak przyciski. W udostępnionych slotach gracz przenosi przedmioty tak jak w skrzyni. Po każdym kliknięciu wtyczka otrzymuje zdarzenie `"virtual_menu"` z aktualną zawartością slotów. Za te przedmioty odpowiada wtyczka, więc zapisuj je po każdym kliknięciu. Po zamknięciu ekranu gracz odzyskuje tylko to, co trzymał pod kursorem. W fazie `closed` wtyczka ponownie otrzymuje zawartość slotów.

## Zużywanie przedmiotów i przyznawanie nagród {#spending-items-and-giving-rewards}

Z uprawnieniem `world_write` polecenie regionalne może jednocześnie zmieniać pola w ekwipunku nadawcy i przyznawać nagrody. Aby tylko przyznać nagrodę, wywołaj `reward` bez `replace`. W `player_use_item` transakcję może przygotować tylko pierwszy program obsługi, który ustawi `handled` na true. Transakcja musi zmienić użyte pole. Po samym ustawieniu `handled` gracz zachowuje przedmiot.

Ten przykład wymaga `events` oraz `world_write`. Kucnij i użyj odłamka ametystu, aby wymienić go na jabłko. Pełny ekwipunek to zwykły powód odmowy. Zwrócenie `denied` przez program obsługi liczy się jako błąd wtyczki. Anuluj więc użycie i powiadom gracza. Anulowanie zapobiega również rozpoczęciu odnowienia.

```calx
import calcite.{AbiError, RegionCtx, STATUS_DENIED}
import calcite.attrs.{on, plugin}
import calcite.item_abilities.{Ability, ability_input}
import calcite.item_transactions.{ItemTransaction}
import calcite.items.{edit_item, new_item}
import calcite.kit.{Event, Text, tell}

@plugin(id: "barter", api: "1.58")
pub struct Barter {
    trade: Trade
}

@on("player_use_item")
pub fn trade(ctx: RegionCtx, e: Event) ! AbiError {
    let rule = Ability { item: "minecraft:amethyst_shard", sneaking: some(true), cooldown_ticks: 20 }
    var click = (try ability_input(ctx, e)) else return
    if not click.matches(rule) { return }
    var stack = try edit_item(ctx, click.stack.copy())
    let left = stack.amount() - 1
    var after = List<u8>()
    if left > 0 {
        stack.set_amount(left)
        after = try stack.build(ctx)
    }
    let apple = try new_item("minecraft:apple")
    var plan = ItemTransaction.new()
    try plan.replace(click.slot, click.stack.copy(), after)
    try plan.reward(try apple.build(ctx))
    let ok(request) = plan.build() else {
        try tell(ctx, click.player, Text.plain("This stack is too large to trade."))
        return
    }
    let ok(last) = ctx.player_item_sequence(click.player) else {
        try tell(ctx, click.player, Text.plain("Your trade record is unavailable."))
        return
    }
    if last == 0x7fffffffffffffff { return }
    if not (try click.claim(ctx, rule)) { return }
    if let err(problem) = ctx.player_item_transaction(click.player, last + 1, request) {
        try Event.cancel(ctx, true)
        if problem.code == STATUS_DENIED {
            try tell(ctx, click.player, Text.plain("Make room in your inventory for an apple."))
        } else {
            try tell(ctx, click.player, Text.plain("Trade unavailable."))
        }
    }
}
```

`replace` porównuje cały stos, w tym liczbę przedmiotów i prywatne komponenty. Pusty ciąg bajtów oznacza puste pole. Użyj każdego pola tylko raz. Do limitu 262144 bajtów na żądanie wliczają się zarówno `before`, jak i `after`, więc może go przekroczyć nawet jeden duży stos. Nagrody trafiają do pól od 0 do 35 po wymianie, również w trybie kreatywnym.

Pomyślne wywołanie tylko przygotowuje plan. Niepowodzenie polecenia, anulowanie użycia lub dowolny inny zapis w ekwipunku tego gracza nadal może spowodować odrzucenie planu bez powiadomienia. Sama teleportacja go nie odrzuca. Po udanym użyciu czas odnowienia dotyczy pierwotnego przedmiotu.

Zacznij od `player_item_sequence(player)` plus jeden. Dla każdej pary wtyczki i gracza pozostawiaj tylko jedno oczekujące żądanie. Sprawdź numer w późniejszym wywołaniu i użyj tego samego numeru, jeśli ponawiasz to samo żądanie. Serwer zapisuje potwierdzenie razem z ekwipunkiem. Awaria przed zapisem lub przywrócenie kopii zapasowej może cofnąć oba. Vanilla usuwa potwierdzenia podczas zapisywania. Dane wtyczki, polecenia i płatności zewnętrzne są niezależne.

### Wyposażenie gracza {#player-equipment}

`PlayerEquipment.read` odczytuje wybrane pole paska szybkiego dostępu, drugą rękę i cztery pola zbroi. Zmień jedno pole albo wywołaj `replace_armor` z `ArmorContents`. Pominięte części znikną. `clear_armor` zachowuje przedmioty w obu rękach. `clear_hands_and_armor` usuwa wszystkie sześć stosów. Pozostałe pola pozostają bez zmian. Przed wymianą sprawdź, co pasuje do pola.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.equipment.{PlayerEquipment, Slot}
import calcite.items.{new_item}

pub fn fit_armor(ctx: RegionCtx, player: Player, sequence: i64) -> bool ! AbiError {
    var gear = try PlayerEquipment.read(ctx, player)
    let armor = try gear.armor(ctx)
    if armor.feet != none or armor.head != none { return false }
    try gear.set(Slot.Feet, some(try new_item("minecraft:iron_boots")))
    try gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    return try gear.stage(ctx, sequence)
}
```

Wywołaj `stage` w tej samej funkcji zwrotnej z `world_write` i dodatnim numerem sekwencji. Użyj tego przykładu w poleceniu gracza. Jeśli dostosujesz go do akcji użycia obsługiwanej przez wtyczkę, ustaw `handled` na true, a przed wywołaniem `stage` zmień też zawartość użytej ręki w tej samej transakcji. Przykład wypełnia dwa puste pola naraz. Bez zmian funkcja zwraca `false`. Po przyjęciu żądania sprawdź `player_item_sequence` w kolejnym wywołaniu, by potwierdzić transakcję.

### Planowanie częściowego przeniesienia {#planning-a-partial-transfer}

Przekaż do `StoragePlan.of` niezmienione wyniki `inventory_get` dla jednego gracza. Wybierz różne sloty od 0 do 35 w kolejności użycia. Pomiń zarezerwowane sloty. Przykład próbuje umieścić 80 jabłek w zaledwie trzech slotach.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.item_transactions.{ItemTransaction}
import calcite.items.{new_item}
import calcite.storage_plan.{StoragePlan}

pub fn pack_apples(ctx: RegionCtx, player: Player) -> (u32, ItemTransaction?) ! AbiError {
    let bag = try ctx.player_inventory(player)
    var slots = List<(u32, List<u8>)>()
    for slot in [9u32, 10, 11] {
        slots.push((slot, try ctx.inventory_get(bag, slot)))
    }
    var plan = try StoragePlan.of(slots)
    let packed = try plan.insert(ctx, try new_item("apple"), 80)
    return (packed, try plan.transaction())
}
```

`insert` najpierw uzupełnia zgodne stosy, a następnie zajmuje puste sloty. Obowiązuje mniejsza z dwóch wartości, `max_stack_size` przedmiotu lub opcjonalny limit slotu (od 1 do 99, domyślnie 99). `remove` pobiera pasujące przedmioty we wskazanej kolejności. Obie operacje używają żądanej liczby, pomijają liczbę we wzorcu i zwracają liczbę przeniesionych przedmiotów. Dane prywatne, liczby w zagnieżdżonych stosach i nieaktywne zaklęcia muszą się zgadzać. `stack(slot)` odczytuje planowany wynik.

Sam plan nie zmienia ekwipunku. Gdy nie ma zmian, `transaction()` zwraca `none`. W przeciwnym razie zbuduj żądanie i przekaż je do `player_item_transaction` dla tego samego gracza. Serwer porównuje ze stanem początkowym tylko zmienione sloty. Każda migawka może zajmować do 262144 bajtów. Całe żądanie wciąż podlega powyższemu limitowi.

### Sprawdzanie wymiany {#checking-a-trade}

Użyj `stock` w bieżącym planie. Dla trzech pasujących stosów po 5, 2 i 5 szmaragdów pole `slots` podaje numery slotów i liczby przedmiotów w kolejności wyboru. Jeśli wzorzec zawiera pięć szmaragdów, `exact` zawiera numery pierwszego i trzeciego slotu. Wartość `units` wynosi 12.

Wymiana kosztuje siedem szmaragdów i jedno jabłko. `quote` sprawdza kolejno do 36 pozycji kosztów, a potem próbuje rozmieścić do 36 nagród. Każda para określa liczbę przedmiotów. Zero pomija pozycję.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.storage_plan.{Stock, StoragePlan, StorageQuote}

pub fn lunch(ctx: RegionCtx, plan: StoragePlan) -> (Stock, StorageQuote) ! AbiError {
    let gems = try new_item("emerald", 5)
    let stock = try plan.stock(ctx, gems)
    let costs: List<(ItemEdit, u32)> = [(gems, 7u32), (try new_item("apple"), 1u32)]
    let rewards: List<(ItemEdit, u32)> = [(try new_item("bread"), 4u32), (try new_item("carrot"), 2u32)]
    return (stock, try plan.quote(ctx, costs, rewards))
}
```

`StorageQuote.Missing` zwraca braki w kolejności kosztów i pomija nagrody. `StorageQuote.Overflow` zwraca liczby przedmiotów, które się nie zmieściły, w kolejności nagród. Obie listy zachowują zera. `StorageQuote.Fits` uwzględnia wcześniejsze zmiany i zawiera `none`, jeśli plan nie wprowadza zmian netto.

Sprawdzenie nie zmienia planu ani niczego nie rezerwuje. Wywołaj `build`, aby sprawdzić rozmiar żądania. Wyślij je dla tego samego gracza i później sprawdź `player_item_sequence`. Wymiana nadal może się nie udać, jeśli zawartość slotu się zmieniła lub nagroda jest przypisana do innego gracza.

### Edycja całego ekwipunku {#editing-a-whole-inventory}

`InventoryEdit` z `calcite.storage_plan` planuje zmiany we wszystkich slotach jednego ekwipunku, a `apply` zapisuje je w tym samym wywołaniu. Użyj `of_player` dla 41 slotów gracza, a `read` dla każdego innego uchwytu, w którym wywołanie może zapisywać, na przykład tego z `"container_open"` lub uchwytu wirtualnego pojemnika. Wymaga `world_write`, ale nie wymaga polecenia ani użycia przedmiotu. Zadeklaruj API 1.56 lub nowsze. Starsza wersja ukrywa przed wtyczką nieaktywne zaklęcia, przez co edycja może spowodować ich utratę. Aby edytować śledzone menu, zadeklaruj API 1.174 lub nowsze.

```calx
import calcite.{AbiError, Inventory, Player, RegionCtx}
import calcite.items.{new_item}
import calcite.storage_plan.{InventoryEdit}

/// Takes the whole price or nothing.
pub fn charge(ctx: RegionCtx, player: Player, price: u32) -> bool ! AbiError {
    var bag = try InventoryEdit.of_player(ctx, player)
    if (try bag.take(ctx, try new_item("emerald"), price)) != price { return false }
    _ = try bag.apply(ctx)
    return true
}

/// Puts bread in a container. Returns how much went in.
pub fn restock(ctx: RegionCtx, chest: Inventory) -> u32 ! AbiError {
    var edit = try InventoryEdit.read(ctx, chest)
    let put = try edit.add(ctx, try new_item("bread"), 200)
    _ = try edit.apply(ctx)
    return put
}
```

| Metoda | Działanie |
| --- | --- |
| `add(ctx, item, n)` | Najpierw dokłada przedmioty do pasujących stosów, a potem zajmuje puste sloty. Zwraca liczbę włożonych przedmiotów. |
| `take(ctx, item, n)`, `take_anywhere(ctx, item, n)` | Zabiera pasujące przedmioty w kolejności slotów. Zwraca liczbę zabranych. Tylko `take_anywhere` sprawdza też zbroję i drugą rękę. |
| `clear_type(id)`, `clear_exact(ctx, item)` | Czyści sloty z tym przedmiotem niezależnie od jego danych albo tylko te, w których cały stos jest taki sam, łącznie z liczbą. |
| `clear()`, `clear_storage()` | Czyści wszystkie sloty lub wszystkie sloty magazynowe. |
| `set(slot, stack)`, `set_contents(stacks)`, `set_storage_contents(stacks)` | Zastępuje jeden slot, wszystkie lub tylko magazynowe. Krótsza lista czyści pozostałe. Dłuższa kończy się błędem `bad_argument`. |
| `stack(slot)`, `contents()`, `storage_contents()`, `stock(ctx, item)` | Odczytuje ekwipunek z zaplanowanymi zmianami. |

Sloty magazynowe to sloty od 0 do 35 gracza i wszystkie sloty każdego innego ekwipunku. `add`, `take`, `clear_type`, `clear_exact` i `stock` ograniczają się do nich. Przedmioty są porównywane i układane w stosy tak jak w `StoragePlan`. Stos większy, niż pozwala przedmiot, pozostaje bez zmian, dopóki coś z niego nie ubędzie. `of_player` rezerwuje pięć ostatnich slotów na wyposażenie. Tylko plan z `of_player` pozwala użyć `transaction()`. `read` domyślnie uznaje wszystkie sloty za miejsce do przechowywania, nawet 41 slotów otwartego leja. Parametr `storage` określa, ile pierwszych slotów to sloty magazynowe, a `maximum` ogranicza stosy tworzone przez `add`.

`apply` zapisuje wszystkie zmienione sloty albo żadnego. Zwraca błąd `conflict`, jeśli to wywołanie zmieniło któryś z nich od czasu odczytu, `denied` dla ekwipunku tylko do odczytu i `bad_argument` dla przypisanego przedmiotu, który nie może tam trafić. Edycja z wcześniejszego wywołania kończy się błędem `stale_handle`. Jeśli serwer odrzuci zapis w ekwipunku gracza po przyjęciu wcześniejszego, `apply` wywoła zamiast tego panikę. Zatrzymuje to funkcję obsługi, odrzuca wszystkie jej zmiany i liczy się jako [awaria](capabilities-and-budgets.md#faults) wtyczki, więc przypisany przedmiot planuj tylko dla jego właściciela. Jeśli potrzebujesz potwierdzenia, przekaż zamiast tego `transaction()` do `player_item_transaction`.

Jeśli zapis w śledzonym menu się nie powiedzie, serwer odrzuca całą edycję. Jeśli wtyczka deklaruje API 1.174 lub nowsze, `inventory_size` i `inventory_get` zwracają wtedy dla tego uchwytu `conflict`. Starsza wtyczka nadal odczytuje odrzucone stosy. Rozpocznij nową edycję w kolejnym wywołaniu.

Nie przenoś przedmiotów między graczem a pojemnikiem w `"container_open"`. Jeśli pojemnik się nie otworzy, jego zmiany przepadną, a zmiany gracza nie. To samo dotyczy wirtualnego pojemnika, którego ekran zamknie się wcześniej. Dla pojemnika, którego nikt właśnie nie otwiera, użyj [`Edit.set_slot`](worlds-and-blocks.md#put-items-back-into-a-container). Sprawdza i ustawia każdy slot osobno, więc może zostać wprowadzona tylko część zmiany.

## Wyrzucanie przedmiotów za pomocą polecenia {#dropping-items-from-a-command}

Z uprawnieniem `world_write` zwykłe polecenie gracza może zlecić jeden wyrzut wyłącznie dla gracza, który je wykonuje. `drop_selected` wywołuje `player_drop_slot` dla wybranego slotu na pasku szybkiego dostępu (od 0 do 8).

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.player_drops.{WHOLE_STACK, drop_selected}

pub fn drop_hand(ctx: RegionCtx, player: Player, request: i64) ! AbiError {
    try drop_selected(ctx, player, request, WHOLE_STACK)
}
```

Do pozostałych slotów użyj `drop_slot` lub `drop_equipment`. Sloty od 9 do 35 mieszczą resztę ekwipunku, od 36 do 39 odpowiadają kolejno za buty, nogawice, napierśnik i hełm, a slot 40 za drugą rękę. `drop_stack` używa `player_drop_stack` do wyrzucenia stosu podanego przez wtyczkę bez pobierania przedmiotów z ekwipunku. Nie można wyrzucać przedmiotów przypisanych do gracza ani skrzynek, które je zawierają.

Udane wywołanie jedynie dodaje wyrzut do kolejki. Jeśli polecenie się nie powiedzie, zwróci odpowiedź o błędzie lub jest nieznane, serwer odrzuci żądanie. Na wyrzut muszą zezwolić zarówno `item_drop`, jak i `entity_spawn`. W razie odmowy lub zmiany w slocie źródłowym serwer nie pobiera przedmiotów do wyrzucenia. Podobnie jest, gdy od wywołania gracz zmienił położenie, świat, tryb gry lub wybrany slot albo otworzył lub zamknął menu, także za sprawą tego samego polecenia. Gdy wyrzut zostanie odrzucony, gracz widzi, że polecenie się nie powiodło, i nie widzi żadnej z jego odpowiedzi, ale pozostałe zmiany polecenia pozostają. Zmiana liczby wyrzucanych przedmiotów wpływa jedynie na to, ile ich pojawi się w świecie.

Subskrybuj `player_drop_result` w regionie z uprawnieniami `events` i `world_write`. Za pomocą `DropResult.read(e)` odczytaj `.reason`, `.slot`, `.removed`, `.emitted` i `.entity`. Powód to `Dropped`, `Denied`, `Changed` albo `Other("vanished")`, gdy procedura obsługi `item_drop` ustawiła `spawns` na false: stos zniknął z ekwipunku, a żaden przedmiot się nie pojawił. Podaj dodatnią liczbę w `request`, aby powiązać wynik z żądaniem. Po przeładowaniu wtyczki lub zakończeniu sesji gracza wynik może nie dotrzeć. Serwer może też pominąć powiadomienie po wyczerpaniu budżetu zdarzeń. Ponowienie próby z tym samym numerem może spowodować dwukrotny wyrzut.

## Menu dowolnej zawartości {#menus-over-anything}

Wywołanie w [zakresie serwera](calling-the-host.md) może otworzyć menu dowolnej rzeczy ze slotami: ekwipunku lub skrzyni Endu gracza, skrzyni w świecie albo slotów wymyślonych przez wtyczkę. Jest to zwykłe menu, więc kliknięcia przenoszą przedmioty, gracze otwierający to samo dzielą je, a funkcja obsługi `"container_open"` może je zatrzymać. `/bin` otwiera skrzynię, do której wszyscy wkładają rzeczy:

```calx
import calcite.{ServerCtx}
import calcite.attrs.{command, permission, plugin}
import calcite.kit.{Source, Text, to_bytes}
import std.nbt.{Tag}

@plugin(id: "bin", name: "Bin", version: "0.1.0")
pub struct Bin {
    use_bin: UseBin
    bin: OpenBin
}

@permission("bin.use")
pub struct UseBin {}

// A number of the plugin's own choice. Whoever opens the same one sees the same items.
const SHARED: i64 = 1

@command("bin", requires: "bin.use")
pub fn open_bin(ctx: ServerCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    var over: LinkedMap<String, Tag> = LinkedMap()
    over.insert("container", Tag.Long(SHARED))
    _ = try ctx.menu_open(player, "minecraft:generic_9x3", try Text.plain("Bin").component(ctx), to_bytes(Tag.Compound(over)), [])
}
```

Prosi o `commands`, `world_write` i `whole_world`. Zawartość znika, gdy zamknie je ostatni gracz. `"container_close"` zawiera sloty, dla wtyczki, która je zachowuje.

| Wywołanie | Działanie |
| --- | --- |
| `menu_open`, `menu_close` | Otwiera menu po powrocie z wywołania i zamyka to, które ma gracz. Kowadło, stół rzemieślniczy i inne menu działające samodzielnie niczego więcej nie potrzebują, a menu handlarza przyjmuje `offers`. |
| `menu_leave` | Zamyka menu bez informowania klienta, który pokazuje je do otwarcia następnego. Kursor myszy zostaje na miejscu. |
| `menu_info` | Menu otwarte przez gracza. |
| `menu_set_title`, `menu_refresh` | Zmienia tytuł i ponownie wysyła graczowi całą zawartość. |
| `menu_property`, `menu_set_property` | Liczba, którą pokazuje, np. koszt w kowadle. |
| `menu_set_offers` | Oferty w menu handlarza otwartym przez wtyczkę. |
| `inventory_find`, `inventory_read` | Ekwipunek wszystkiego, co go ma, i wszystkie jego sloty w jednym wywołaniu. Można napełnić pojemnik postawiony w tym samym wywołaniu. |
| `container_revision` | Czy pojemnik wtyczki zmienił się od ostatniego sprawdzenia. |
| `player_select_slot` | Zmienia slot paska szybkiego dostępu trzymany przez gracza. |
| `player_cooldown`, `player_set_cooldown` | Jak długo gracz nie może ponownie użyć przedmiotu. |
| `item_upgrade` | Przedmiot zapisany przez starszą wersję gry w postaci zapisywanej przez obecną. |
| `item_to_packet`, `item_from_packet` | Przedmiot w postaci z pakietu do klienta, dla wtyczek, które same piszą lub odczytują pakiety. |
| `tag_entries` | Zawartość tagu, np. wszystkie pnie. |

Te zdarzenia następują, zanim coś stanie się w menu lub z przedmiotem, a funkcja obsługi może to zatrzymać lub zmienić:

| Zdarzenie | Kiedy |
| --- | --- |
| `"menu_drag"`, `"creative_slot"`, `"trade_select"` | Gracz przeciąga po slotach, umieszcza przedmiot w slocie w trybie kreatywnym lub wybiera ofertę handlarza. |
| `"menu_result"` | Siatka, kowadło, kamień szlifierski lub stół kowalski dały wynik. |
| `"container_closing"` | Menu ma się zamknąć, a cała zawartość jest jeszcze w środku. Funkcja obsługi, która coś wyjmie, zachowuje to. |
| `"inventory_close"`, `"swap_hands"` | Gracz zamyka własny ekwipunek lub zamienia przedmioty w rękach. |
| `"item_damage"`, `"item_break"`, `"item_mend"` | Przedmiot się zużywa, psuje lub jest naprawiany doświadczeniem. |
| `"item_move"`, `"hopper_pickup"` | Lej, podajnik lub wytwarzacz przenosi przedmiot albo lej podnosi go z ziemi. |
| `"furnace_burn"`, `"furnace_start"`, `"furnace_smelt"`, `"furnace_extract"` | Piec zapala paliwo, zaczyna przetapiać przedmiot lub kończy, albo gracz zabiera wynik. |
| `"brew_fuel"` | Statyw alchemiczny pobiera płomienny proszek. |
| `"enchant_offers"`, `"enchant_item"` | Stół do zaklinania pokazuje oferty lub gracz wybiera jedną z nich. |

## Receptury podczas działania serwera {#recipes-while-the-server-runs}

[Rejestry](registries.md) dodają receptury podczas wczytywania wtyczki. Wywołanie w zakresie serwera może je zmieniać także później, a książka receptur każdego gracza to uwzględnia. Zmiany trwają do zatrzymania serwera lub przeładowania paczek danych.

| Wywołanie | Działanie |
| --- | --- |
| `recipe_add`, `recipe_remove` | Dodaje recepturę zapisaną tak jak w paczce danych lub usuwa dowolną. |
| `recipe_reset` | Przywraca receptury z paczek danych. |
| `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` | Dodaje mieszankę do statywów alchemicznych, usuwa jedną lub wszystkie. Mieszanka może pytać wtyczkę o każdy stos za pomocą zdarzenia `brew_mix`. |
| `recipe_names`, `recipe_read` | ID wszystkich receptur oraz jedna z nich. |
| `recipe_match` | Co powstaje z siatki przedmiotów. |
| `recipe_book_read`, `recipe_book_change` | Receptury znane graczowi. |

## Przekazywanie całego zestawu {#giving-a-whole-kit}

Funkcja `player_grant_items(player, sequence, items)` przekazuje graczowi kilka stosów naraz. Jeśli zabraknie miejsca choćby na jeden z nich, gracz nie otrzyma żadnego. Funkcja działa tylko w poleceniu, które gracz wykonuje we własnym regionie (w innych przypadkach zwraca `denied`), i wymaga uprawnienia `world_write`.

- Parametr `items` to lista NBT zawierająca od 1 do 36 stosów i zajmująca najwyżej 262 144 bajty. Stosy trafiają na pasek szybkiego dostępu i do 27 slotów nad nim. Nic nie wypada na ziemię. Jeśli zabraknie miejsca, funkcja zwraca `denied`, także w trybie kreatywnym.
- Wartość `sequence` musi być o jeden większa od liczby zwracanej przez `player_grant_sequence(player)`, która początkowo wynosi 0. Inna wartość powoduje błąd `conflict`, dzięki czemu ponowienie polecenia nie pozwala dwukrotnie odebrać zestawu. Ten sam błąd wystąpi, jeśli w tym wywołaniu wtyczka zmieniła już ekwipunek.
- Gracz otrzymuje przedmioty po pomyślnym wykonaniu polecenia i tylko wtedy, gdy zawartość ekwipunku, położenie gracza i wybrany slot nie uległy zmianie. Zanim zapiszesz, że gracz odebrał zestaw, sprawdź w kolejnym poleceniu, czy licznik wzrósł.
- Każda wtyczka ma osobny licznik dla każdego gracza. Licznik zeruje się po ponownym połączeniu gracza lub restarcie serwera.

Zobacz też [opis funkcji API dla ekwipunków](api/inventory.md).
