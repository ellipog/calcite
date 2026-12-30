---
title: Obiekty wirtualne
description: Hologramy, paski bossów, wirtualne bloki i inne obiekty, które istnieją tylko w pakietach wysyłanych do graczy wybranych przez wtyczkę.
---

# Obiekty wirtualne

Obiekt wirtualny istnieje tylko w pakietach wysyłanych do wybranych graczy. Mogą to być bloki wyświetlane w miejscu prawdziwych bloków, byty, tekst unoszący się w powietrzu, paski bossów i inne elementy. Serwer nie przechowuje dla takiego obiektu żadnego bloku ani bytu. Obiekt widzą tylko gracze, którym wtyczka go pokaże.

Możesz wyświetlać wirtualne bloki i byty, hologramy, paski bossów, panele boczne, drużyny, wpisy na liście graczy, okna dialogowe, kamery i osobne granice świata dla poszczególnych graczy. Znajdziesz je w [tabeli rodzajów obiektów](#kinds). Zanim z nich skorzystasz, sprawdź za pomocą `has_feature(FEATURE_VIRTUAL)`, czy serwer je obsługuje.

## Wywołania {#calls}

Nowy obiekt jest ukryty. Pokazujesz go każdemu graczowi z osobna, a usuwasz u wszystkich naraz. Wywołania wymagają uprawnienia `virtual`, które wtyczka otrzymuje na żądanie.

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `virtual_create(kind, spec)` | Tworzy z tagu złożonego NBT obiekt rodzaju `VIRTUAL_KIND_*`. Nikt go jeszcze nie widzi. Dostępne w instancji regionalnej i globalnej. | `unsupported` dla nieobsługiwanego rodzaju obiektu. `bad_layout`, jeśli nie da się zdekodować `spec`. `bad_argument`, jeśli specyfikacja narusza reguły danego rodzaju. `denied` po przekroczeniu limitu 4096 obiektów na wtyczkę lub 128 MiB łącznie dla wszystkich wtyczek. `not_found`, jeśli na serwerze nie ma takiego świata. `wrong_phase` w trakcie wywołania `mob_ai`. |
| `virtual_update(object, spec)` | Zmienia pola podane w `spec` i ponownie wysyła obiekt graczom, którzy go widzą. Dostępne w instancji regionalnej i globalnej. | `bad_layout`, `bad_argument`. `not_found`, jeśli na serwerze nie ma takiego świata. `denied` po przekroczeniu limitu gracza lub wspólnego limitu 128 MiB dla wszystkich wtyczek. |
| `virtual_show(object, player)` | Pokazuje obiekt graczowi w regionie, w którym wywołano funkcję. Ponowne pokazanie nic nie zmienia. | `stale_handle`, jeśli gracz opuścił serwer. `out_of_region`, jeśli jest w innym regionie. `denied` po przekroczeniu limitu gracza lub wspólnego limitu 128 MiB dla wszystkich wtyczek albo gdy okno dialogowe jest już otwarte u innego gracza. |
| `virtual_hide(object, player)` | Ukrywa obiekt przed graczem w regionie, w którym wywołano funkcję. Ponowne ukrycie nic nie zmienia. | `stale_handle`, jeśli gracz opuścił serwer. `out_of_region`, jeśli jest w innym regionie. |
| `virtual_destroy(object)` | Usuwa obiekt u wszystkich graczy, którzy go widzą. Dostępne w instancji regionalnej i globalnej. | |

Każde z tych wywołań zwraca też `bad_handle`, jeśli uchwyt nie wskazuje na żaden obiekt wtyczki, lub `stale_handle`, jeśli obiekt już usunięto.

Podczas jednego wykonania funkcji obsługi zdarzenia, zadania lub polecenia wtyczka może wprowadzić najwyżej 16 384 zmiany w swoich obiektach. Mogą one objąć łącznie do 1 048 576 wirtualnych bloków. Bloki ze specyfikacji liczą się raz, a potem jeszcze raz za każdego gracza, do którego serwer je wysyła przy pokazywaniu, ukrywaniu, modyfikowaniu lub usuwaniu obiektu. Po przekroczeniu któregokolwiek limitu operacja zwraca `denied`. Wyjątkiem jest pierwsza zmiana w danym wykonaniu. Serwer zawsze ją przyjmuje, niezależnie od liczby bloków, dzięki czemu można zmienić lub usunąć nawet obiekt widoczny dla wielu graczy.

Na obiekty wszystkich wtyczek przypada łącznie 128 MiB, więc jedna wtyczka może zająć całe dostępne miejsce. Do limitu wliczają się dane przenoszone przy restarcie na gorąco. Serwer liczy po 16 bajtów na każdy wirtualny blok, rozmiar pól wirtualnego bytu lub hologramu (tych samych, które obejmuje limit 256 KiB), rozmiar pól paska bossa, tablicy wyników, wpisu na liście graczy lub okna dialogowego, 64 bajty na granicę świata, po 16 bajtów na każdego gracza, który widzi obiekt, oraz 32 bajty powiększone o długość nazw świata i wtyczki. Jeśli utworzenie, pokazanie lub powiększenie obiektu wymagałoby więcej miejsca, operacja zwraca `denied`. Serwer zapisuje w dzienniku ostrzeżenie z nazwą wtyczki najwyżej raz na minutę dla każdej wtyczki. Usunięcie, ukrycie lub zmniejszenie obiektu zwalnia miejsce.

Zmiany wchodzą w życie natychmiast po powrocie z funkcji, a do graczy trafiają na koniec ticka. Kolejne wywołania w ramach tego samego wykonania już je widzą, więc w jednym poleceniu można utworzyć obiekt, pokazać go i usunąć. Jeśli wykonanie zakończy się awarią, serwer wycofa wszystkie wprowadzone w nim zmiany.

## Rodzaje obiektów {#kinds}

| Rodzaj | Opis |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | [Bloki](#fake-blocks) wyświetlane w miejscu prawdziwych bloków. |
| `VIRTUAL_KIND_FAKE_ENTITY` | [Byt](#fake-entities-and-holograms), w tym także byt wyświetlający lub [wirtualny gracz](#fake-players). |
| `VIRTUAL_KIND_HOLOGRAM` | [Wiersze tekstu](#fake-entities-and-holograms) unoszące się we wskazanym miejscu. |
| `VIRTUAL_KIND_BOSS_BAR` | [Pasek bossa](#virtual-hud). |
| `VIRTUAL_KIND_SCOREBOARD` | [Panel boczny, drużyna lub wyniki](#virtual-hud) na liście graczy albo pod ich nazwami. |
| `VIRTUAL_KIND_TAB_LIST` | Wpis na [liście graczy](#virtual-hud), jej nagłówek i stopka lub ukryci gracze. |
| `VIRTUAL_KIND_DIALOG` | [Okno dialogowe](#dialogs). |
| `VIRTUAL_KIND_CAMERA` | Położenie [kamery](#camera-and-border), z której gracz ogląda świat. |
| `VIRTUAL_KIND_WORLD_BORDER` | [Granica świata](#camera-and-border) widoczna tylko dla danego gracza. |

## Okna dialogowe {#dialogs}

Utwórz okno dialogowe za pomocą `calcite.kit.Dialog.notice` lub `Dialog.confirmation` albo użyj obiektu `Dialog` z maksymalnie ośmioma przyciskami. Przekaż `dialog.spec()` do `virtual_create(VIRTUAL_KIND_DIALOG, ...)` i wywołaj `virtual_show` dla jednego gracza. Zanim pokażesz ten sam obiekt innemu graczowi, użyj `virtual_hide`. Aktualizacja okna dialogowego zastępuje całą jego specyfikację.

Tytuł i każda etykieta muszą zawierać od 1 do 1024 bajtów zwykłego tekstu. Pole `kind` przyjmuje wartość `notice` (jeden przycisk), `confirmation` (dwa przyciski) lub `multi_action`.

Okno dialogowe może zawierać do 16 pól. Pojawiają się w kolejności dodawania.

| Metoda | Pole | Wartość w odpowiedzi |
| --- | --- | --- |
| `text(name, label, max_length: 32, lines: 1, initial: "")` | Pole tekstowe. | Wpisany tekst w `fields`. |
| `checkbox(name, label, initial: false)` | Pole wyboru. | Stan zaznaczenia w `flags`. |
| `choice(name, label, options, initial: "")` | Przycisk do przełączania między maksymalnie 64 opcjami. W `options` każdemu identyfikatorowi opcji przypisujesz etykietę. Początkowo wybrana jest opcja wskazana w `initial` lub pierwsza z listy. | Identyfikator wybranej opcji w `fields`. |
| `number(name, label, start, end, step: 0.0, initial: none)` | Suwak o zakresie od `start` do `end`. Wartość początkową określa `initial`. Jeśli ją pominiesz, suwak zacznie od `start`. Gdy podasz `step`, suwak będzie się przesuwał tylko o całkowitą liczbę kroków od początku zakresu. | Wartość liczbowa w `numbers`. |

Nazwy pól i identyfikatory opcji muszą mieć od 1 do 32 znaków. Dozwolone są małe litery, cyfry i `_`. Nazwy pól nie mogą się powtarzać. Jedno pole tekstowe mieści do 64 wierszy, a wszystkie pola tekstowe w oknie łącznie do 8192 znaków. W polu wielowierszowym liczą się też wiersze powstałe po zawinięciu tekstu, po około 32 znaki każdy. Jeśli tekst z `initial` zajmuje więcej wierszy, niż mieści pole, pole pozostaje puste. Za pomocą `fields` możesz w skróconej formie dodać do ośmiu pól tekstowych po 32 znaki. Każdej nazwie przypisujesz etykietę. Te pola pojawiają się przed pozostałymi.

W przypadku suwaka wartość `start` musi być mniejsza od `end`, wartość `initial` musi mieścić się w tym przedziale, a `step` nie może przekraczać jego długości. Suwak osiągnie `end` tylko wtedy, gdy długość przedziału jest całkowitą wielokrotnością kroku.

Metody `paragraph(text)` i `item(stack, description: "", tooltip: true, decorations: true)` pozwalają dodać pod wiadomością łącznie do 16 akapitów i przedmiotów. Jako `stack` podaj wynik `item_make`. Tekst z `description` pojawi się obok przedmiotu, a `decorations` steruje wyświetlaniem liczby przedmiotów i paska zużycia.

Jeśli wtyczka sama tworzy specyfikację w formacie NBT, w polu `inputs` podaje listę tagów złożonych. Każdy zawiera `kind` (`text`, `checkbox`, `choice` lub `number`), `name`, `label` oraz opisane wyżej argumenty pod tymi samymi nazwami. W `options` podaj listę elementów `{id, label}`. Pole `body` zawiera listę elementów `{text}` i `{item, description, tooltip, decorations}`. Pola `max_length` i `lines` mają typ Int, wartości suwaka mają typ Float, a wartości logiczne mają typ Byte. Serwer w wersji sprzed wprowadzenia `inputs` i `body` zwraca `bad_argument`, jeśli specyfikacja zawiera którekolwiek z tych pól. Każdy serwer z `abi_version` w wersji 1.18 lub nowszej obsługuje oba pola.

Dodaj funkcję obsługi `@on_dialog fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError` i uwzględnij jej komponent w `@plugin`. Odpowiedź zawiera obiekt, gracza, indeks przycisku liczony od zera oraz wartości pól przypisane do ich nazw. Dane pochodzą od klienta, więc nie ufaj otrzymanemu tekstowi. Może zawierać znaki, których nie da się wpisać w polu, na przykład `§`. Odpowiedzi niemożliwe do uzyskania w danym oknie, na przykład z nieistniejącą opcją lub zbyt długim tekstem, nigdy nie trafiają do wtyczki. Nowe okno zastępuje poprzednie. Na każde wyświetlenie okna można odpowiedzieć najwyżej raz. Po przeładowaniu wtyczki odpowiedź na wcześniej wyświetlone okno traci ważność. Restart na gorąco usuwa okna dialogowe.

Polecenie `/nick` prosi o podanie pseudonimu i wyświetla go przed nazwą gracza.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx, VIRTUAL_KIND_DIALOG}
import calcite.attrs.{command, on_dialog, permission, plugin}
import calcite.kit.{Dialog, DialogAnswer, Source, Text}

@plugin(id: "nick", name: "Nicknames", version: "0.1.0")
pub struct Nicknames {
    use_nick: UseNick
    nick: Nick
    answered: Answered
}

@permission("nick.use")
pub struct UseNick {}

@command("nick", requires: "nick.use")
pub fn nick(ctx: RegionCtx, src: Source) ! Text {
    let player = src.player() else fail Text.plain("Only players can use this.")
    var ask = Dialog { title: "Nickname", buttons: ["Save", "Cancel"] }
    ask.fields.insert("nickname", "What should people call you?")
    try ctx.virtual_show(try ctx.virtual_create(VIRTUAL_KIND_DIALOG, ask.spec()), player)
}

@on_dialog
pub fn answered(ctx: GlobalCtx, answer: DialogAnswer) ! AbiError {
    try ctx.virtual_destroy(answer.object)
    if answer.button != 0 { return }
    let given = if let text = answer.fields.find("nickname") { text.copy() } else { String() }
    // The text comes from the client, so nothing but letters gets into the markup.
    var clean = String()
    for b in given.to_bytes() {
        if (b >= 65 and b <= 90) or (b >= 97 and b <= 122) { clean.push_str(String.from_utf8([b]) ?? String()) }
    }
    try ctx.player_set_prefix(answer.player, if clean.is_empty() { String() } else { "[{clean}] " })
}
```

W tym formularzu gracz wybiera kolor i liczbę sztuk.

```calx
var form = Dialog { title: "Order wool", buttons: ["Order", "Cancel"] }
let wool = try ctx.id_resolve(REGISTRY_ITEM, "minecraft:white_wool")
try form.item(try ctx.item_make(wool, 1, []), description: "Sheared today")
var colours = LinkedMap<String, String>()
colours.insert("white", "White")
colours.insert("red", "Red")
form.choice("colour", "Colour", colours)
form.number("count", "How many", 1.0, 64.0, step: 1.0)
form.checkbox("gift", "Wrap it")
```

### Okna dialogowe na ekranie pauzy {#pause-screen-dialogs}

`pause_dialog_set(dialog)` dodaje na ekranie Esc graczy przycisk, który otwiera okno dialogowe twojej wtyczki, a `dialog_show(player, dialog)` od razu pokazuje graczowi okno. Obie przyjmują okno w takiej postaci, jaką ma w paczce danych, jako NBT, i wymagają `virtual`. Klient sam wykonuje to, co zapisano w przyciskach, na przykład polecenie jako gracz, więc żadna procedura `@on_dialog` nie jest wywoływana.

- `pause_dialog_set` działa dla graczy, którzy dołączą od tej chwili. Wywołaj ją w `"server_started"`, zanim ktokolwiek może dołączyć, oraz w `@on_reload`, ponieważ przeładowanie na żywo usuwa okno. Pusta wartość też je usuwa.
- Tekst przycisku to `external_title` okna. Jego `title` widnieje nad oknem.
- Obie zwracają `bad_argument` dla okna, którego vanilla nie potrafi odczytać. `pause_dialog_set` zwraca `wrong_phase` podczas uruchamiania serwera.

[Przykład Servers](../../plugins/samples/README.md#servers) używa obu.

## Kamera i granica świata {#camera-and-border}

Dla kamery podaj `world`, `pos` (trzy liczby typu Double) i opcjonalnie `rotation` (obrót w poziomie i w pionie, dwie liczby typu Float). Kamera musi się znajdować w świecie gracza, w jego zasięgu i w chunku, który klient już otrzymał. Dla granicy świata możesz podać `center` (dwie liczby typu Double), `size` (Double), `warning_blocks` i `warning_time` (nieujemne liczby całkowite, czas w sekundach). Pominięte pola przyjmują domyślne wartości z podstawowej wersji gry. Pierwszeństwo ma obiekt o najwyższym uchwycie. Po jego ukryciu serwer przywraca widok z kolejnego obiektu lub domyślny widok gry. Rzeczywista granica świata pozostaje bez zmian.

## Wirtualny HUD {#virtual-hud}

Serwer wysyła paski bossów, panele boczne, drużyny i wpisy na liście graczy tylko do wybranych graczy, niezależnie od wymiaru. Po rozłączeniu gracza serwer usuwa jego widok, a po przeładowaniu wtyczki wszystkie jej obiekty. Jeśli kilka obiektów określa panel boczny lub przynależność do drużyny, pierwszeństwo ma obiekt o najwyższym uchwycie. Po jego usunięciu widać obiekt o kolejnym najwyższym uchwycie lub aktualną tablicę wyników świata.

Pola tekstowe przyjmują ciągi znaków lub komponenty tekstowe. Przy aktualizacji możesz pominąć niezmienione pola, ale nie możesz zmienić trybu tablicy wyników.

- `VIRTUAL_KIND_BOSS_BAR` wymaga pola `title`. Pole `progress` przyjmuje liczbę typu Float od 0 do 1 (domyślnie 1). Pola całkowitoliczbowe `color`, `overlay` i `flags` mają domyślnie wartość 0 i przyjmują odpowiednio wartości od 0 do 6, od 0 do 4 i od 0 do 7.
- `VIRTUAL_KIND_SCOREBOARD` w domyślnym trybie `mode: sidebar` przyjmuje `title` i do 15 wierszy tekstu w `lines`. W trybie `mode: team` podaj `title`, opcjonalne `prefix` i `suffix`, liczbę całkowitą `color` (-1 oznacza brak koloru, pozostałe dopuszczalne wartości to od 0 do 15) oraz w `members` do 64 różnych nazw uczestników tablicy wyników (do 40 bajtów każda). Tryby `mode: list` i `mode: below_name` przyjmują `title` i tag złożony `scores`, który przypisuje maksymalnie 64 nazwom uczestników (do 40 bajtów każda) liczby całkowite typu Int w NBT. Serwer wybiera obiekt o najwyższym uchwycie osobno dla każdego miejsca wyświetlania. Jego usunięcie przywraca obiekt o kolejnym najwyższym uchwycie lub aktualny cel tablicy wyników świata.
- Przy tworzeniu wpisu (`mode: entry`) typu `VIRTUAL_KIND_TAB_LIST` wymagane jest pole `label`. Pola `latency` (w milisekundach) i `order` przyjmują nieujemne liczby całkowite, domyślnie 0. Wpisy z wyższym `order` są wyżej na liście. Tryb `mode: header_footer` przyjmuje `header` i `footer`. Pierwszeństwo ma obiekt o najwyższym uchwycie. Jego usunięcie przywraca obiekt o kolejnym najwyższym uchwycie lub czyści oba pola.

W trybie `mode: sidebar` możesz też podać do 15 wpisów w `entries` zamiast `lines`. Każdy tag złożony zawiera etykietę tekstową `label`, wynik `score` typu Int w NBT (może być ujemny) i opcjonalne pole `number_format`. Wartość `{mode:"blank"}` ukrywa liczbę, `{mode:"styled",style:{bold:1b}}` nadaje jej styl, a `{mode:"fixed",text:"Points"}` zastępuje ją tekstem. Bez określonego formatu wynik jest wyświetlany jako zwykła liczba całkowita. Ustawienie `entries` przy aktualizacji zastępuje `lines` i na odwrót.

Tryb `mode: team` obsługuje też pola `name_tag_visibility` (`always`, `never`, `hideForOtherTeams`, `hideForOwnTeam`) i `collision_rule` (`always`, `never`, `pushOtherTeams`, `pushOwnTeam`) oraz flagi `friendly_fire` i `see_friendly_invisibles` zapisane jako bajty NBT (`0b` lub `1b`). Domyślne wartości to odpowiednio `always`, `always` i `0b` dla obu flag. Ustawienia te trafiają tylko do gracza, który widzi obiekt. Nie wpływają na obsługę kolizji ani walki po stronie serwera.

Z uprawnieniem `virtual` możesz użyć `calcite.boss_bars`, aby wyświetlić pasek bossa wybranym graczom. Podaj tytuł za pomocą `BossBar.named` lub przypisz komponent tekstowy do `title`. Domyślnie pasek jest pełny, różowy i bez podziałek, a wszystkie efekty są wyłączone.

```calx
import calcite.{AbiError, Player, RegionCtx, VIRTUAL_KIND_BOSS_BAR, VirtualObject}
import calcite.boss_bars.{BarColor, BarFlags, BarOverlay, BossBar}

pub fn charge(ctx: RegionCtx, player: Player) -> VirtualObject ! AbiError {
    var bar = BossBar.named("Charge")
    bar.color = some(BarColor.Blue)
    bar.overlay = some(BarOverlay.Notched10)
    bar.flags = some(BarFlags { darken_screen: true })
    let handle = try ctx.virtual_create(VIRTUAL_KIND_BOSS_BAR, try bar.spec())
    try ctx.virtual_show(handle, player)
    return handle
}

pub fn halfway(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = BossBar { progress: some(0.5f32) }
    try ctx.virtual_update(handle, try patch.spec())
}
```

Przy aktualizacji pominięte pola zachowują swoje wartości. `progress` musi być liczbą skończoną z przedziału od 0 do 1 włącznie. Podanie `flags` zastępuje jednocześnie `darken_screen`, `play_music` i `create_fog`. Aby wyłączyć wszystkie trzy efekty, użyj `some(BarFlags {})`. `virtual_hide` ukrywa pasek przed jednym graczem, a `virtual_destroy` usuwa go wszystkim.

Do tworzenia tablicy wyników służy `calcite.scoreboards`. Użyj `Sidebar.plain` do wyświetlenia prostych wierszy lub `SidebarRows.Entries`, aby ustawić wynik i format liczby dla każdego wpisu. Aby wyświetlić wyniki przy nazwach graczy, użyj `ScoreView` z `ScoreSlot.PlayerList` lub `ScoreSlot.BelowName`.

Aby utworzyć drużynę, zacznij od `var team = TeamView.named("Blue")` i ustaw `team.members = some(["Alex"])`. Przekaż `VIRTUAL_KIND_SCOREBOARD` i `try team.spec()` do `virtual_create`. Pokaż drużynę graczowi za pomocą `virtual_show`. Aby ukryć nazwy nad głowami graczy, zdefiniuj `let patch = TeamView { name_tag_visibility: some(NameTagVisibility.Never) }` i przekaż uchwyt wraz z `try patch.spec()` do `virtual_update`. Jeśli pominiesz `members`, Alex pozostanie w drużynie. Ustawienie `members: some(List<String>())` usuwa wszystkich członków z wirtualnej drużyny.

Mając uprawnienie `virtual`, możesz użyć `calcite.tab_list`, aby dostosować listę graczy widoczną dla jednej osoby. Dla każdego trybu utwórz osobny obiekt za pomocą `VIRTUAL_KIND_TAB_LIST` i `.spec()`. Użyj `TabEntry` dla wpisu, `TabHeader` dla nagłówka i stopki, a `HiddenPlayers` dla graczy, których chcesz ukryć. Podczas aktualizacji nie można zmienić trybu.

```calx
import calcite.{AbiError, Player, RegionCtx, Uuid, VIRTUAL_KIND_TAB_LIST, VirtualObject}
import calcite.tab_list.{HiddenPlayers, TabEntry, TabHeader}
import std.nbt.{Tag}

pub fn show_tab_entry(ctx: RegionCtx, viewer: Player) -> VirtualObject ! AbiError {
    var entry = TabEntry.named("Blue team")
    entry.latency = some(35)
    entry.order = some(2)
    let handle = try ctx.virtual_create(VIRTUAL_KIND_TAB_LIST, try entry.spec())
    try ctx.virtual_show(handle, viewer)
    return handle
}

pub fn clear_tab_footer(ctx: RegionCtx, handle: VirtualObject) ! AbiError {
    let patch = TabHeader { footer: some(Tag.String("")) }
    try ctx.virtual_update(handle, try patch.spec())
}

pub fn set_hidden_players(ctx: RegionCtx, handle: VirtualObject, players: own List<Uuid>) ! AbiError {
    let hidden = HiddenPlayers { players: players }
    try ctx.virtual_update(handle, try hidden.spec())
}
```

Przekaż do `clear_tab_footer` uchwyt obiektu `TabHeader`. Jeśli pominiesz `header`, nagłówek pozostanie bez zmian. Aby wyczyścić pole, ustaw jego wartość na `some(Tag.String(""))`. Do `set_hidden_players` przekaż uchwyt obiektu `HiddenPlayers` i do 64 różnych wartości `calcite.Uuid` (`most` i `least`). Każda aktualizacja zastępuje całą listę. Pusta lista przywraca widoczność graczy, których ukrywał tylko ten obiekt. `hidden.spec()` zapisuje każdy UUID jako ciąg znaków.

Tryb `mode: hidden_players` przyjmuje w polu `players` listę maksymalnie 64 różnych identyfikatorów UUID graczy w postaci ciągów znaków. Gracz o danym UUID pozostaje ukryty na liście u odbiorcy, dopóki ukrywa go choć jeden widoczny dla odbiorcy obiekt. Dotyczy to również sytuacji, gdy ukryty gracz ponownie dołączy do gry. Ukrycie wpisu nie usuwa profilu ani nie wpływa na byt gracza czy jego skórkę. Ukrycie lub usunięcie ostatniego takiego obiektu albo przeładowanie jego wtyczki przywraca wpis. Po restarcie na gorąco wpisy ukryte przez załadowane wtyczki pozostają ukryte. Wracają te, które ukrywały wyłącznie wtyczki niezaładowane po restarcie.

## Wirtualne bloki {#fake-blocks}

Obiekt z wirtualnymi blokami to zestaw stanów bloków w obrębie jednego świata.

| Pole | Typ | Opis |
| --- | --- | --- |
| `world` | String | Świat, na przykład `"overworld"` lub `"minecraft:the_nether"`. Pole wymagane przy tworzeniu obiektu. |
| `blocks` | Lista tagów złożonych | Każdy wpis zawiera pole `pos` typu `IntArray` ze współrzędnymi x, y i z oraz pole `state` typu `Int` z identyfikatorem stanu bloku. |

Przy aktualizacji możesz podać tylko jedno z tych pól. Drugie zachowa swoją wartość. Inne pola są niedozwolone. Każda pozycja może wystąpić tylko raz, a stan bloku musi być znany serwerowi. Jeden obiekt może zawierać do 4096 bloków, a specyfikacja może zajmować do 256 KiB. Każdy gracz widzi łącznie do 65 536 wirtualnych bloków ze wszystkich wtyczek.

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_FAKE_BLOCK, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command a row of `state` blocks only they see.
fn row_for(ctx: RegionCtx, src: Source, x: i32, y: i32, z: i32, state: i32) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var blocks = List<Tag>()
    for i in 0..5 {
        var b = LinkedMap<String, Tag>()
        b.insert(String("pos"), Tag.IntArray([x + i, y, z]))
        b.insert(String("state"), Tag.Int(state))
        blocks.push(Tag.Compound(b))
    }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("blocks"), Tag.List(blocks))
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_BLOCK, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

Gdy dwa obiekty widoczne dla gracza zajmują tę samą pozycję, gracz widzi obiekt utworzony później. Po jego ukryciu lub usunięciu znów widać drugi obiekt, a jeśli nie został już żaden, widać prawdziwy blok.

Wirtualny blok widzi tylko klient. Przy wszystkich obliczeniach serwer nadal bierze pod uwagę prawdziwy blok.

- Źródłem światła jest prawdziwy blok. Klient oświetla wirtualny blok tak samo jak każdy inny blok otrzymany od serwera.
- Klient uwzględnia kolizje z wirtualnym blokiem, a serwer je ignoruje. Z punktu widzenia serwera gracz stojący na wirtualnej podłodze nad pustą przestrzenią unosi się w powietrzu. Po 80 tickach serwer wyrzuci go za latanie, tak jak gracza stojącego na bloku istniejącym tylko po stronie klienta. Gdy klient zgłasza, że stoi na ziemi, choć pod graczem nic nie ma, serwer ponownie wysyła bloki pod graczem. Klient znów wyświetla wirtualną podłogę.
- Wirtualny blok przesłania byt blokowy prawdziwego bloku. Dopóki widać wirtualny blok, serwer nie wysyła danych tego bytu. Po ukryciu wirtualnego bloku wysyła je ponownie. Ani wirtualna skrzynia, ani wirtualna tabliczka nie mają bytu blokowego, więc skrzynia jest pusta, a na tabliczce nie ma tekstu.

## Wirtualne byty i hologramy {#fake-entities-and-holograms}

Jeden obiekt reprezentuje jeden wirtualny byt. Może to być dowolny typ bytu, który serwer potrafi wysłać do klienta, z wyjątkiem smoka Endu. Hologram to byt wyświetlający wiersze tekstu, zawsze zwrócony w stronę patrzącego.

| Pole | Typ | Opis |
| --- | --- | --- |
| `world` | String | Świat. Pole wymagane przy tworzeniu obiektu. |
| `pos` | Lista 3 liczb typu Double | Współrzędne x, y i z. Pole wymagane przy tworzeniu obiektu. |
| `rotation` | Lista 2 liczb typu Float | Obrót w poziomie i w pionie w stopniach. Domyślnie odpowiednio 0 i 0. |
| `range` | Int | Zasięg widoczności w poziomie, w blokach. Od 1 do zasięgu danego typu bytu, który jest też wartością domyślną. |
| `type` | String | Tylko dla wirtualnego bytu. Typ bytu, na przykład `"zombie"` lub `"minecraft:block_display"`. Pole wymagane przy tworzeniu obiektu. |
| `data` | Int | Tylko dla wirtualnego bytu. Dane z pakietu tworzącego byt, na przykład identyfikator stanu spadającego bloku. Tak jak w przypadku prawdziwego spadającego bloku każdy klient otrzymuje identyfikator zgodny z własną numeracją stanów. Domyślnie 0. |
| `invisible` | Byte | Tylko dla wirtualnego bytu. Wartość 1 oznacza byt niewidoczny, a 0 widoczny. |
| `pose` | String | Tylko dla wirtualnego bytu. Nazwa pozy zapisana małymi literami, na przykład `"crouching"` lub `"sleeping"`. |
| `name` | String | Tylko dla [wirtualnego gracza](#fake-players). Nazwa o długości od 1 do 16 znaków. Wirtualny gracz musi ją mieć. |
| `skin` | Tag złożony | Tylko dla [wirtualnego gracza](#fake-players). Skórka w formacie zwracanym przez `player_skin`. Pusty tag oznacza domyślną skórkę, która obowiązuje też, gdy nie podasz tego pola. |
| `equipment` | Tag złożony | Tylko dla wirtualnego bytu żywego typu. Trzymane i noszone przedmioty w formacie zwracanym przez `item_make`, według miejsca: `mainhand`, `offhand`, `head`, `chest`, `legs`, `feet`, `body` i `saddle`. Pusty tag opróżnia miejsce. Wymaga API 1.65. |
| `look_range` | Int | Tylko dla wirtualnego bytu żywego typu. Z ilu bloków byt patrzy na gracza, od 0 do 64. Każdy gracz widzi, że byt patrzy właśnie na niego, a gracze stojący dalej widzą go zwróconego zgodnie z `rotation`. Domyślnie 0, czyli nigdy. Wymaga API 1.65. |
| `lines` | Lista | Tylko dla hologramu. Do 256 wierszy, każdy w postaci ciągu znaków lub komponentu tekstowego. |
| `nbt` | Tag złożony | Wartości z poniższej listy w formacie używanym do zapisu bytu. |

W `nbt` dla dowolnego typu bytu możesz podać `CustomName`, `CustomNameVisible`, `Silent`, `NoGravity`, `Glowing` i `TicksFrozen`. Byty wyświetlające blok, przedmiot lub tekst obsługują też wspólne pola wyświetlania (`transformation`, `billboard`, `brightness`, `view_range`, `shadow_radius`, `shadow_strength`, `width`, `height`, `glow_color_override`, `interpolation_duration`, `start_interpolation`, `teleport_duration`) oraz pola właściwe dla danego typu. Dla bloku jest to `block_state`, dla przedmiotu `item` i `item_display`, a dla tekstu `text`, `line_width`, `text_opacity`, `background`, `shadow`, `see_through`, `default_background` i `alignment`. Dla bytu interakcji możesz podać `width`, `height` i `response`. Serwer odczytuje wartości tak samo jak przy wczytywaniu danego bytu. Jeśli nie potrafi odczytać wartości, pozostawia wartość domyślną. Tekst hologramu pochodzi z pola `lines` niezależnie od zawartości `nbt`.

Przy aktualizacji możesz podać dowolne z tych pól. Pozostałe zachowują swoje wartości. Wartości z `nbt` uzupełniają wcześniej podane dane. Po zmianie `type` obowiązuje zasięg nowego typu, chyba że podasz `range`. Z dotychczasowych wartości `nbt` pozostają tylko te dozwolone dla wszystkich typów. Znikają też pola `name` i `skin` wirtualnego gracza oraz `equipment` i `look_range`. Przy aktualizacji `equipment` zmienia tylko podane miejsca. Każdy gracz widzi łącznie do 4096 wirtualnych bytów ze wszystkich wtyczek. Pola obiektu wraz z wierszami tekstu i wartościami `nbt` ze wszystkich aktualizacji mogą zajmować do 256 KiB. Każdy ciąg znaków może mieć do 65 535 bajtów w kodowaniu Modified UTF-8. W formacie używanym przy restarcie na gorąco listy i tagi złożone mogą mieć do 512 poziomów zagnieżdżenia. Wiersz tekstu znajduje się na czwartym poziomie, a wartość `nbt` na drugim. Do limitu 1 048 576 wirtualnych bloków na jedno wykonanie pola wliczają się jako jeden blok plus kolejny za każde 16 bajtów. Aktualizacja podająca tylko `pos`, `rotation` lub oba pola liczy się jako jeden blok i jeszcze jeden na każdego gracza, któremu byt jest pokazywany, więc przy przesuwaniu bytu pomijaj pozostałe pola. Wirtualne byty i hologramy jednej wtyczki mogą zajmować łącznie do 32 MiB. Próba utworzenia lub aktualizacji obiektu, która przekroczyłaby ten limit, zwraca `denied`.

Aktualizacja może też zawierać `animation`, czyli ruch, który wirtualny byt żywego typu wykonuje jeden raz: `swing_main_hand`, `swing_off_hand` lub `hurt`. Ręka wykonuje ruch właściwy dla trzymanego przedmiotu, a `hurt` nie odtwarza dźwięku. Widzą to tylko gracze, którzy mają wtedy byt w zasięgu, i nic z tego nie jest zapamiętywane. Podaj ją samą albo razem z `pos` i `rotation`, co łącznie liczy się tak samo jak samo przesunięcie. Wymaga API 1.65.

```calx
import calcite.{AbiError, RegionCtx, VIRTUAL_KIND_HOLOGRAM, VirtualObject}
import calcite.kit.{Source, to_bytes}
import std.nbt.{Tag}

// Shows the player who ran the command two lines of text only they see.
fn sign_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var spec = LinkedMap<String, Tag>()
    spec.insert(String("world"), Tag.String(String("overworld")))
    spec.insert(String("pos"), Tag.List([Tag.Double(x), Tag.Double(y), Tag.Double(z)]))
    spec.insert(String("lines"), Tag.List([Tag.String(String("Welcome")), Tag.String(String("to the shop"))]))
    let o = try ctx.virtual_create(VIRTUAL_KIND_HOLOGRAM, to_bytes(Tag.Compound(spec)))
    try ctx.virtual_show(o, player)
    return o
}
```

Tak jak w przypadku prawdziwego bytu serwer wysyła graczowi wirtualny byt, gdy klient ma już jego chunk, a odległość w poziomie nie przekracza ani zasięgu bytu, ani zasięgu widzenia gracza. Gdy te warunki przestają być spełnione, serwer usuwa byt, a gdy znów są spełnione, wysyła go ponownie. Przy zmianie położenia lub wartości pól serwer wysyła tylko odpowiednią aktualizację. Przy zmianie typu, świata, nazwy lub skórki usuwa byt i wysyła go od nowa.

Wirtualny byt widzi tylko klient. Byt sam się nie porusza, nie spada ani nie wydaje dźwięków. Ma ujemny identyfikator sieciowy, więc nie zajmuje żadnego identyfikatora z puli prawdziwych bytów ani nie dzieli go z prawdziwym bytem. Jeśli surowy pakiet wysłany przez wtyczkę utworzy u klienta prawdziwy byt z identyfikatorem wirtualnego bytu, wirtualny byt otrzyma u tego klienta inny identyfikator.

Zasubskrybuj zdarzenie `virtual_interact`, aby otrzymywać informacje o tym, kiedy gracze atakują wirtualne byty utworzone przez twoją wtyczkę lub ich używają. Zdarzenie zawiera gracza, uchwyt obiektu wirtualnego i rodzaj akcji. Przy użyciu bytu dowiesz się też, której ręki gracz użył, gdzie trafił względem bytu i czy trzymał wciśnięty klawisz skradania. Te trzy wartości pochodzą od klienta. Gra nie wykonuje żadnej domyślnej akcji. Serwer ignoruje kliknięcia wirtualnego bytu usuniętego przy przeładowaniu wtyczki.

## Wirtualni gracze {#fake-players}

Wirtualny byt typu `player` to wirtualny gracz, na przykład sprzedawca. Wymaga API 1.65. Starszy serwer zwraca `bad_argument`.

`calcite.kit.FakeEntity` buduje specyfikację. Do aktualizacji zacznij od pustego i podaj tylko to, co się zmienia.

```calx
import calcite.{AbiError, REGISTRY_ITEM, RegionCtx, VIRTUAL_KIND_FAKE_ENTITY, VirtualObject}
import calcite.kit.{FakeEntity, Source}

// Shows the player who ran the command a guard only they see, with their own skin and a sword.
fn guard_for(ctx: RegionCtx, src: Source, x: f64, y: f64, z: f64) -> VirtualObject ! AbiError {
    let player = src.player() else fail AbiError { code: -1 }
    var guard = FakeEntity.player("Guard")
    guard.place(x, y, z, "overworld")
    guard.look(16)
    try guard.skin(try ctx.player_skin(player))
    let sword = try ctx.item_make(try ctx.id_resolve(REGISTRY_ITEM, "minecraft:iron_sword"), 1, [])
    try guard.wear("mainhand", sword)
    let o = try ctx.virtual_create(VIRTUAL_KIND_FAKE_ENTITY, guard.bytes())
    try ctx.virtual_show(o, player)
    return o
}

// Has the guard step to a place and swing its sword.
fn strike(ctx: RegionCtx, guard: VirtualObject, x: f64, y: f64, z: f64) ! AbiError {
    var step = FakeEntity {}
    step.place(x, y, z)
    step.animate("swing_main_hand")
    try ctx.virtual_update(guard, step.bytes())
}
```

Działa tak jak każdy inny wirtualny byt, także przy kliknięciach. Nie ma go na liście graczy, a serwer nie liczy go jako gracza. Klient mimo to podpowiada jego nazwę podczas pisania na czacie.

Tekst nad głową pochodzi z pola `name`, a nie z `CustomName`. Aby zmienić jego kolor, ukryć go lub coś do niego dodać, utwórz [drużynę](#virtual-hud) z tą nazwą w `members` i pokaż ją tym samym graczom. Wirtualny gracz o tej samej nazwie co prawdziwy należy do tej samej drużyny, więc prefiks lub kolor jednego widać też u drugiego.

Klient wyświetla tylko skórki podpisane przez Mojang, dlatego podaj też `signature`. Bez podpisu widać domyślną skórkę.

## Jednorazowe pokazywanie {#showing-something-once}

Sześć wywołań zmienia to, co widzi jeden gracz, i nie zostawia niczego, co trzeba później ukryć lub usunąć. Świat, byt i widok pozostałych graczy się nie zmieniają. Te wywołania również wymagają uprawnienia `virtual`.

| Wywołanie | Pokazuje | Czas |
| --- | --- | --- |
| `player_show_blocks` | Do 4096 innych bloków. | Dopóki klient nie otrzyma bloku ponownie. |
| `player_show_block_entity` | Inne dane bytu blokowego, np. tekst na tabliczce. | Dopóki klient nie otrzyma w tym miejscu innych danych lub innego bloku albo gracz nie zniszczy bloku. |
| `player_show_destroy_progress` | Pęknięcia bloku. | Dopóki ich nie usuniesz lub nie minie 20 sekund. |
| `player_show_equipment` | Inne wyposażenie gracza, moba lub stojaka na zbroję. | Dopóki nie zmieni się rzeczywista zawartość slotu lub klient nie straci bytu z oczu. |
| `player_show_effect` | Efekt statusu na żywym bycie. | Dopóki nie pokażesz, że efekt zniknął. |
| `player_show_entity_event` | Zdarzenie bytu, np. użycie totemu. | Do końca odtwarzania. |

Serwer nie zapamiętuje tego, co pokazał. Wysyła blok ponownie, gdy blok się zmieni, jego chunk zostanie wysłany jeszcze raz lub gracz go użyje, a także gdy gracz stanie na nim, choć w rzeczywistości nic tam nie ma. Pokazana w ten sposób podłoga znika więc pod graczem. Zniszczenie pokazanego bloku w miejscu, w którym w rzeczywistości nic nie ma, go nie usuwa, bo klient przywraca go z powrotem. Do wszystkiego, co ma pozostać widoczne, użyj [wirtualnego bloku](#fake-blocks) lub [wirtualnego bytu](#fake-entities-and-holograms).

`calcite.illusions` przygotowuje dane dla tych wywołań i przywraca poprzedni wygląd. W tym przykładzie broń bossa pęka na bloku, który widzi tylko `viewer`, a `mend` pokazuje mu z powrotem to, co naprawdę tam jest:

```calx
import calcite.{AbiError, BlockPos, Entity, Player, RegionCtx}
import calcite.equipment.{Slot}
import calcite.illusions.{ShownBlocks, ShownGear, break_event, crack_stage, restore_gear}

fn shatter(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos, state: u32) ! AbiError {
    var block = ShownBlocks {}
    block.put(at, state)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, try crack_stage(0.5f32))
    var gear = ShownGear {}
    try gear.wear(Slot.MainHand, [])
    try gear.send(ctx, viewer, boss)
    try ctx.player_show_entity_event(viewer, boss, break_event(Slot.MainHand))
}

fn mend(ctx: RegionCtx, viewer: Player, boss: Entity, at: BlockPos) ! AbiError {
    var block = ShownBlocks {}
    block.restore(at)
    try block.send(ctx, viewer)
    try ctx.player_show_destroy_progress(viewer, some(boss), 0, at, -1)
    try restore_gear(ctx, viewer, boss)
}
```

To, czego klient nie ma, jest pomijane bez błędu: bloki w chunkach, których nie otrzymał, oraz byty zbyt odległe dla niego lub [ukryte przed nim](players.md#hiding-players-and-entities). Warto też pamiętać:

- Efekt, który gracz widzi u siebie, działa w jego własnym kliencie. Lewitacja unosi go, a serwer wyrzuca go za latanie.
- Klient nigdy sam nie kończy efektu. `hide_effect` pokazuje, że efekt zniknął, a `restore_effect` pokazuje graczom to, co mają naprawdę.
- Pęknięcia należą do tego, kto je powoduje, i są widoczne naraz tylko na jednym bloku. W przypadku pęknięć, których nikt nie powoduje, zamiast bytu podaj liczbę mniejszą od 0. Wszystkie wtyczki korzystają ze wspólnej puli tych liczb.
- Instancja live może używać trzech pierwszych wywołań, podając liczbę dla pęknięć. Pozostałe szukają bytu w regionie i kończą się tam błędem `unsupported`.

## Przeładowanie wtyczki i restart serwera {#reloads-and-restarts}

Gdy podczas przeładowania wtyczki serwer wczyta nową wersję, usuwa obiekty poprzedniej wersji u wszystkich graczy. Od tej chwili stare uchwyty są nieważne. Jeśli przeładowanie się nie powiedzie, poprzednia wersja zachowuje swoje obiekty. Wyładowanie wtyczki lub wyłączenie jej po awarii usuwa jej obiekty.

Przy restarcie na gorąco serwer przenosi wszystkie obiekty poza oknami dialogowymi wraz z ich uchwytami i informacją o tym, kto je widzi. Gracz, który pozostaje w grze, nadal widzi te same obiekty. Gracz, który ponownie przechodzi przez fazę konfiguracji, otrzymuje swoje chunki wraz z wirtualnymi blokami. Gdy nowy proces przejmuje obsługę gracza, serwer usuwa wirtualne byty i wysyła je ponownie. Jeśli wtyczka nie załaduje się w nowym procesie, serwer usuwa jej obiekty i ponownie wysyła prawdziwe bloki. Jeżeli przenoszone dane przekraczają któryś z limitów, na przykład łączny limit 128 MiB, serwer rozpatruje obiekty w kolejności tworzenia i w ten sam sposób usuwa te, które się nie mieszczą.

Po rozłączeniu i ponownym dołączeniu do gry gracz nie widzi żadnego z tych obiektów. Pokaż mu je ponownie.

Ekran pojemnika bez powiązanego z nim bloku otworzysz za pomocą `inventory_open_virtual` zgodnie z opisem w rozdziale [Ekwipunki](inventories.md). Funkcje `player_set_prefix` i `player_set_suffix` z rozdziału [Gracze](players.md) również wymagają uprawnienia `virtual`.

Zobacz też [opis funkcji virtual](api/virtual.md).
