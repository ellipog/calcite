---
title: Zadania i wiadomości
description: Jak uruchamiać kod z opóźnieniem lub cyklicznie oraz przesyłać dane między instancjami wtyczki i do innych wtyczek.
---

# Zadania i wiadomości

Zadanie uruchamia funkcję zwrotną wtyczki po określonym czasie, jednorazowo lub cyklicznie. Wykonuje się tam, gdzie w danej chwili znajduje się jego właściciel. Wiadomość przenosi bajty między instancjami tej samej wtyczki lub do innej wtyczki. Dociera dopiero w jednej z kolejnych faz, zawsze po zakończeniu wywołania, które ją wysłało. Dane potrzebne do wykonania zadania lub obsługi wiadomości przekazujesz razem z nimi w postaci bajtów.

Jeśli procedura obsługi zakończy się błędem, host odrzuci wszystkie zaplanowane przez nią zadania i wysłane wiadomości wraz z pozostałymi zmianami.

## Przykład {#example}

Co pięć minut instancja globalna wysyła wskazówkę każdemu graczowi online. Wiadomość obsługuje region, w którym gracz znajduje się w chwili jej dostarczenia.

```calx
import calcite.{AbiError, GlobalCtx, Player, RegionCtx, Uuid}
import calcite.attrs.{every, message, plugin}
import calcite.kit.{Delivery, Text, To, tell}

@plugin(id: "tips", name: "Tips", version: "0.1.0")
pub struct Tips {
    round: Round
    tip: Tip
}

@message(region: "show")
pub struct Tip {
    player: Uuid
    text: String
}

@every(ticks: 6000)
pub fn round(ctx: GlobalCtx) ! AbiError {
    for info in try ctx.server_players() {
        let tip = Tip { player: Uuid { most: info.uuid_most, least: info.uuid_least }, text: String("Sneak to stand on the edge of a block.") }
        try tip.send(ctx, To.Player(Player { raw: info.player }), Delivery())
    }
}

pub fn show(ctx: RegionCtx, m: Tip) ! AbiError {
    let player = try ctx.player_by_uuid(m.player)
    try tell(ctx, player, Text.plain(m.text))
}
```

Podczas wczytywania wtyczki atrybut `@every` planuje cykliczne zadanie w instancji globalnej. Ani zadania, ani wiadomości między instancjami tej samej wtyczki nie wymagają żadnych uprawnień.

## Zadania {#tasks}

Zadanie zaplanowane przez `task_schedule` podąża za właścicielem wskazanym za pomocą `TaskOn`. Wartość `TaskOn.Global` oznacza instancję globalną, a `TaskOn.Player(p)` gracza. Zadanie globalne wykonuje się w fazie globalnej z kontekstem `GlobalCtx`. Zadanie gracza wykonuje się w fazie świata w aktualnym regionie gracza, z kontekstem `RegionCtx`. Gdy gracz opuści serwer, zadanie znika. Za pomocą `TaskOn.Chunk(c)` i uchwytu z [`chunk_at`](worlds-and-blocks.md#chunks) przypiszesz zadanie do chunka. Wykonuje się ono w tej samej fazie w regionie chunka. Jeśli w wyznaczonym czasie chunk nie jest jeszcze w pełni wczytany, serwer pomija to wykonanie. Zadanie jednorazowe wówczas przepada. Wyładowanie chunka usuwa zadanie. Zadanie przypisane do bytu za pomocą `TaskOn.Entity(e)` wykonuje się w tej samej fazie w regionie bytu i znika, gdy byt przestaje istnieć lub zostaje wyładowany. Byt gracza jest traktowany jak sam gracz.

Wartości `delay` i `period` podajesz w tickach. Zadanie zaplanowane w ticku T wykonuje się po raz pierwszy w ticku T + `delay`. Serwer traktuje wartość 0 parametru `delay` jak 1, więc zadanie nigdy nie wykona się w ticku, w którym je zaplanowano. Gdy wartość `period` jest większa od 0, zadanie powtarza się co `period` ticków, aż zostanie anulowane lub straci właściciela. Przy wartości 0 wykonuje się tylko raz. Jeśli w danym ticku zabraknie czasu na zadanie jednorazowe, serwer wykona je w następnym ticku. Tak samo postąpi z zadaniem [przerwanym w trakcie](#messages), bo tick się skończył. Zadanie cykliczne pomija to wykonanie i czeka do kolejnego zaplanowanego terminu.

Wtyczka wybiera numer funkcji zwrotnej. Host zwraca go wraz z danymi zadania, czyli bajtami przekazanymi przy planowaniu. Atrybut `@task` przy funkcji `fn(ctx: RegionCtx, captures: List<u8>)` lub jej odpowiedniku z `GlobalCtx` sam wybiera numer i generuje dla tego składnika metodę `after(ctx, on, delay, period, captures)` do planowania zadania. Użyj `RegionCtx` dla zadania przypisanego do gracza, bytu lub chunka, a `GlobalCtx` dla zadania globalnego. Atrybut `@every(ticks:, delay:)` przy funkcji `fn(ctx: GlobalCtx)` tworzy globalne zadanie cykliczne bez dodatkowych danych. Dane zadania mogą zajmować do 64 KiB. Zapisz w nich to, czego zadanie potrzebuje, aby ponownie odnaleźć swój cel. [Przykładowa wtyczka Homes](../../../../../plugins/samples/homes/homes.calx) przechowuje UUID gracza na czas oczekiwania na teleportację.

Wtyczka może mieć do 65 536 zadań. Serwer zatwierdza zadania zaplanowane w regionie na barierze synchronizacyjnej pod koniec ticka. Jeśli w tym samym ticku kilka regionów próbuje zająć ostatnie wolne miejsca wtyczki, pierwszeństwo mają regiony o niższych identyfikatorach. W obrębie regionu decyduje kolejność planowania zadań. Host odnotowuje każde odrzucone zadanie w dzienniku, a jego uchwyt traci ważność.

Od wersji API `1.159` możesz użyć `calcite.kit.schedule_until_leave`, aby otrzymać powiadomienie, gdy gracz się wyloguje, byt zniknie lub zostanie wyładowany albo nastąpi wyładowanie chunka. Jeśli masz dwa komponenty `@task`, wywołanie `schedule_until_leave(ctx, TaskOn.Player(p), 20, 0, Ready.callback(), Left.callback(), captures)` planuje uruchomienie `Ready` po 20 tickach w kontekście `RegionCtx`. Numery funkcji zwrotnych możesz też obsłużyć samodzielnie w `on_call`.

Jeśli właściciel zniknie przed wykonaniem zatwierdzonego zadania jednorazowego lub w oczekiwaniu na kolejne powtórzenie, zadanie zachowa uchwyt i stanie się jednorazowym zadaniem globalnym. Podczas porządkowania serwer nie uruchamia kodu wtyczki. Wywołanie `on_leave` (tutaj `Left`) jest zaplanowane na następny tick zadań. Otrzyma pierwotne dane `captures` oraz kontekst `GlobalCtx` bez dostępu do regionu. Obowiązuje zwykły limit czasu na tick i nadal można anulować zadanie. W tym momencie danych sesji gracza już nie ma, zachowany uchwyt gracza daje `stale_handle`, a ten sam gracz mógł już wrócić. Wszystko, czego potrzebujesz, umieść w `captures`, z osobnym znacznikiem dla każdej rezerwacji, a nie tylko z UUID.

Nowo przypisany właściciel ma 600 ticków na pojawienie się. Jeśli tymczasowy byt w ogóle się nie pojawi, po upływie tego czasu zatwierdzone zadanie uzna go za utracony. Zmiana regionu, chwilowy brak przypisania do regionu i przerwa na konfigurację klienta nie oznaczają utraty właściciela. `on_leave` nie jest wywoływane po nieudanej próbie zaplanowania zadania, zwykłym zakończeniu zadania jednorazowego, anulowaniu zadania, wycofaniu zmian, odrzuceniu zadania na barierze ani po wyładowaniu lub zastąpieniu wtyczki. Zatrzymanie serwera nie uruchamia żadnego z tych wywołań, więc zapisane dane uporządkuj w `on_unload` lub przy następnym wczytaniu. Restart na gorąco zachowuje zadanie.

Zadanie jednorazowe, którego chunk nie jest w pełni wczytany w chwili wykonania, czeka i wykona się później. Z `task_schedule` przepada.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `task_schedule(owner, key, delay, period, callback, captures)` | Planuje zadanie i zwraca jego uchwyt. Parametr `owner` to jedna ze stałych `TASK_OWNER_*`, a `key` to uchwyt właściciela lub 0 dla instancji globalnej. W SDK służą do tego funkcja `schedule(ctx, on, delay, period, callback, captures)` oraz generowana przez `@task` metoda `after`. Dostępne w regionie i w instancji globalnej. | `bad_argument`, jeśli właściciel jest nieznany, dane zadania przekraczają 64 KiB lub wtyczka ma już 65 536 zadań. `bad_handle`, jeśli rodzaj uchwytu podanego jako klucz nie pasuje do rodzaju właściciela. `stale_handle`, jeśli na początku ticka gracza nie było na serwerze, byt nie istnieje lub uchwyt chunka stracił ważność. |
| `task_schedule_until_leave(owner, key, delay, period, callback, on_leave, captures)` | Zwraca uchwyt zadania dla gracza, bytu lub chunka. Uchwyt regionalny jest tymczasowy do chwili zatwierdzenia na barierze. Dostępne w kontekstach `RegionCtx`, `GlobalCtx` i `ServerCtx`. | Obowiązują błędy funkcji `task_schedule`. Wartość `TaskOn.Global` również powoduje błąd `bad_argument`. |
| `task_cancel(task)` | Anuluje zadanie, także takie, które ma się wykonać w tym ticku, ale jeszcze się nie rozpoczęło. W SDK służy do tego funkcja `cancel_task(ctx, task)`. Dostępne w regionie i w instancji globalnej. | `bad_handle`, jeśli uchwyt nie wskazuje na zadanie. `stale_handle`, jeśli zadanie już nie czeka na wykonanie lub należy do innej wtyczki. |

W zadaniu użyj `task_current`, aby uzyskać jego uchwyt. Zadanie jednorazowe opuściło już kolejkę. Przy zadaniu cyklicznym `task_queued` widzi kolejne wykonanie aż do anulowania. `task_pending` i `task_cancel_all` widzą te same zadania co `task_cancel`, w tym zmiany z tego wywołania i tymczasowe uchwyty regionu. W tej samej sesji zadanie może przejść z graczem do innego regionu. Zmiany z innych regionów są widoczne po barierze. Zadania zaplanowane po grupowym anulowaniu pozostają w kolejce. `task_cancel_all` anuluje wszystkie zadania widoczne dla wtyczki we wszystkich regionach i dla wszystkich graczy, w tym timery z `@every`. Aby anulować tylko niektóre, sprawdź właściciela w każdym wierszu z `task_pending` i anuluj je przez `task_cancel`. To, co zaplanuje lub anuluje wywołanie usługi, widać dopiero po zakończeniu najbardziej zewnętrznego wywołania. Po hot restarcie zadanie jednorazowe zaplanowane przez `task_schedule`, którego termin już minął, nadal się wykona, choć nie można go już zobaczyć ani anulować. Zadanie z `task_schedule_until_leave`, którego termin już minął, pozostaje w kolejce podczas przekazywania go nowemu hostowi. Możesz je zobaczyć i anulować aż do wykonania lub potwierdzenia przez nowy host utraty właściciela.

## Wiadomości {#messages}

Adresata wiadomości określa wartość typu `To`. Wartość `To.Global` wskazuje instancję globalną wtyczki, a `To.Player(p)`, `To.Entity(e)` i `To.Chunk(c)` wskazują region, w którym w chwili dostarczenia wiadomości znajduje się odpowiednio gracz, byt lub chunk. Host odrzuca wiadomość do bytu, jeśli do tego czasu byt zniknął lub został wyładowany, a wiadomość do chunka, jeśli chunk nie jest wczytany. Pomyślne wysłanie potwierdza jedynie przyjęcie wiadomości do doręczenia. Adresat może jeszcze zniknąć, zanim wiadomość do niego dotrze.

Odbiorca rozróżnia wiadomości po numerze kanału. Strukturę oznaczoną atrybutem `@message(channel:, region:, global:)` wysyłasz za pomocą jej metody `send(ctx, to, how)`, która koduje strukturę w formacie NBT. Odbiorca odczytuje ją na tym samym kanale. Domyślnie jego numer powstaje na podstawie nazwy struktury. Parametry `region` i `global` wskazują nazwy funkcji obsługujących wiadomość u odbiorcy. Pierwsza ma sygnaturę `fn(ctx: RegionCtx, m: Self) ! AbiError`, druga taką samą, lecz z kontekstem `GlobalCtx`. Jeśli w miejscu docelowym brakuje odpowiedniej procedury obsługi, host odrzuca wiadomość. Procedura nie otrzymuje informacji o nadawcy ani o tym, do którego gracza wysłano wiadomość, więc umieść te dane w samej wiadomości.

Za pomocą `Delivery` określasz, co zrobić z wiadomością do gracza, który opuścił serwer przed jej doręczeniem. Domyślnie host odrzuca taką wiadomość. Przy ustawieniu `Delivery { offline_keep: true }` przechowuje ją do powrotu gracza. Na całym serwerze może w ten sposób czekać do 1024 wiadomości o łącznym rozmiarze do 8 MiB. Po przekroczeniu któregokolwiek z limitów host odrzuca kolejne wiadomości. Przy ustawieniu `Delivery { load: true }` wiadomość do niewczytanego chunka czeka w ramach tych samych limitów, aż serwer wczyta chunk. Zajmuje on wtedy jeden z biletów ze wspólnej dla wszystkich wtyczek puli [`plugin-terrain-tickets`](../guide/configuration.md). Jeśli wszystkie są zajęte, wiadomość czeka na zwolnienie biletu. Po jej dostarczeniu serwer może ponownie wyładować chunk.

Wiadomość może też dotrzeć w ticku, w którym wtyczka wykorzystała już cały przydzielony jej czas. Wtedy czeka do następnego ticka i ma pierwszeństwo przed nowszymi wiadomościami. Jeśli wtyczka otrzymała już w tym ticku choć jedną wiadomość i ma do dyspozycji mniej niż jedną dziesiątą budżetu czasu na tick, kolejne wiadomości też czekają. Dzięki temu obsługa wielu drobnych wiadomości nie prowadzi do błędu przekroczenia budżetu. Na całym serwerze może tak czekać do 1024 wiadomości o łącznym rozmiarze do 8 MiB. Po przekroczeniu limitu host odrzuca kolejne wiadomości i odnotowuje to w dzienniku. Gdy kolejka zapełni się w połowie, wtyczka z zaległymi wiadomościami otrzymuje je aż do wyczerpania budżetu. Jego przekroczenie znów jest wtedy traktowane jako błąd.

Na opóźnionym serwerze tick może się skończyć, gdy funkcja obsługi jeszcze działa. Serwer przerywa wtedy wywołanie i [nie wykonuje niczego, co dodało ono do kolejki](capabilities-and-budgets.md#budgets). W następnym ticku wiadomość jest obsługiwana jeszcze raz od początku, przed nowszymi, i wtedy może ją przerwać tylko budżet wtyczki na tick. Pliki zapisane w [folderze danych](data-and-config.md#the-data-folder) zostają, więc funkcja, która je zapisuje, musi móc zrobić to dwa razy. To samo dotyczy zadań jednorazowych.

Host kieruje wiadomości do odbiorców na barierze synchronizacyjnej pod koniec każdego ticka oraz na początku fazy globalnej i fazy świata. Każda wiadomość trafia do najbliższej fazy, w której działa jej odbiorca. Kolejność jest stała. Najpierw trafiają tam wiadomości oczekujące, potem wiadomości z instancji globalnej, a następnie z poszczególnych regionów w kolejności rosnących identyfikatorów. Wiadomości od tego samego nadawcy zachowują kolejność wysłania. Wiadomość z instancji globalnej dociera do regionu gracza w fazie świata tego samego ticka. Wiadomość z regionu do instancji globalnej dociera w najbliższej fazie globalnej. Jeśli wysłano ją w fazie obsługi pakietów, nastąpi to jeszcze w tym samym ticku. Wiadomość z regionu do gracza dociera w fazie obsługi pakietów następnego ticka. Obecnie serwer traktuje cały świat jako jeden region.

| Wywołanie | Działanie | Błędy |
| --- | --- | --- |
| `message_send(target, key, channel, payload, flags)` | Wysyła dane na wskazanym kanale do jednej z instancji tej samej wtyczki. Parametr `target` to jedna ze stałych `MESSAGE_TARGET_*`, a `key` to uchwyt adresata lub 0 dla instancji globalnej. Parametr `flags` odpowiada ustawieniom `Delivery`. Wartość 1 oznacza przechowanie wiadomości dla gracza offline, a 2 wczytanie chunka. W SDK służą do tego funkcja `send(ctx, to, channel, payload, how)` oraz generowana dla struktury `@message` metoda `send`. Dostępne w regionie, w instancji globalnej i w wywołaniu sieciowym. W tym ostatnim przypadku wiadomość jest wysyłana dopiero po pomyślnym zakończeniu wywołania. | `bad_argument`, jeśli adresat jest nieznany, wartość `flags` przekracza 3 lub dane są większe niż 1 MiB. `bad_handle` i `stale_handle` w tych samych przypadkach co dla `task_schedule`. `unsupported`, jeśli adresatem w wywołaniu sieciowym jest byt. |
| `message_send_plugin(plugin, channel, payload)` | Wysyła dane na danym kanale do instancji globalnej innej wtyczki. Odbiorcę wskazujesz za pomocą identyfikatora wtyczki. Wymaga uprawnienia `messaging`, przyznawanego na żądanie. W SDK służy do tego funkcja `send_plugin(ctx, plugin, channel, payload)`. Dostępne w regionie i w instancji globalnej. | `missing_capability` przy braku uprawnienia `messaging`. `not_found`, jeśli wtyczka nie jest wczytana. `bad_argument`, jeśli dane są większe niż 1 MiB. |

Instancja globalna wtyczki odbiera dane na danym kanale tak samo jak własne wiadomości. Odczytuje je za pomocą struktury `@message` z jawnie podanym numerem `channel:` i procedurą obsługi `global`. Nadawca przekazuje więc numer tego kanału oraz zakodowaną w NBT strukturę o tych samych polach, np. `send_plugin(ctx, String("other"), 7, to_bytes(m.to_nbt()))`.

Przy wyładowaniu wtyczki host usuwa jej zadania oraz wszystkie wiadomości, których jest nadawcą lub adresatem.

Jeśli wtyczka ma [instancję live](live-instance.md#later), kod obsługujący zadania i wiadomości ma dostęp do jej pamięci, ale nie może korzystać z funkcji `live_*`.

Zobacz dokumentację API [zadań](api/task.md) i [wiadomości](api/message.md).
