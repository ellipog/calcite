---
title: Zdarzenia
description: Wszystkie zdarzenia, które może obsłużyć wtyczka, np. dołączenie gracza lub zniszczenie bloku, wraz z opisem pól i informacją, czy zdarzenie można anulować.
---

# Zdarzenia

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Użyj `event_subscribe` raz dla każdej pary zdarzenia i priorytetu. W przypadku `CallKind.event` celem wywołania zwrotnego jest ID zdarzenia. Jeśli wtyczka subskrybuje dane zdarzenie z kilkoma priorytetami, dolne 32 bity nadal zawierają ID, a górne 32 bity zawierają priorytet powiększony o jeden. W ramach jednego priorytetu wtyczki działają w kolejności wynikającej z zależności, a następnie według ID. SDK wywołuje pasujące funkcje obsługi w kolejności pól wtyczki.

Funkcja obsługi odczytuje pola za pomocą `invocation_input`, czyli znacznika złożonego NBT, w którym kluczami są nazwy pól. Do zmiany modyfikowalnych pól służy `event_set_field`, a do anulowania zdarzeń, które na to pozwalają, `event_cancel`. Anulowanie nie przerywa przekazywania zdarzenia. Kolejne funkcje obsługi mogą je cofnąć aż do priorytetu `observe`, który pozwala tylko na odczyt.

Typom pól odpowiadają znaczniki NBT. Liczby całkowite, zmiennoprzecinkowe i wartości logiczne mają odpowiednie znaczniki (wartość logiczna jest zapisywana jako bajt), a uchwyty są liczbami typu long. Typ `str` odpowiada ciągowi znaków, `text` komponentowi tekstowemu, `item` znacznikowi złożonemu stosu przedmiotów, `nbt` znacznikowi złożonemu, `block_pos` tablicy 3 liczb typu int, `vec3` liście 3 liczb typu double, a `list:` liście. Pole opcjonalne jest pomijane, gdy nie ma wartości.

## status_ping

Klient wysłał zapytanie o stan serwera na potrzeby listy serwerów. Zmiana pól wpływa na odpowiedź, a od wersji 1.193 anulowanie zamyka połączenie bez odpowiedzi.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie, z którego wysłano zapytanie. |
| `protocol` | `u32` | tak | Wersja protokołu zadeklarowana przez klienta. Zmiana tego pola ustawia numer protokołu w odpowiedzi na zapytanie o stan serwera. |
| `motd` | `text` | tak | Wiadomość dnia. |
| `online` | `i32` | tak | Wyświetlana liczba graczy. |
| `max_players` | `i32` | tak | Wyświetlany limit graczy. |
| `version_name` | `str` | tak | Wyświetlana nazwa wersji. |
| `sample` | `list:str` | tak | Nazwy, które klient wyświetla po wskazaniu liczby graczy. Wysyłanych jest pierwszych 100, każda do 256 bajtów. |
| `hide_players` | `bool` | tak | Czy pominąć liczby i nazwy, aby klienci pokazywali `???`. |
| `icon` | `str` | tak | Ikona pokazywana zamiast ikony serwera, PNG o wymiarach 64 na 64 w base64. Pole jest pomijane, dopóki funkcja obsługi go nie poda. Pusta wartość oznacza brak ikony, a wartość, która nie jest w base64 lub przekracza 64 KiB, niczego nie zmienia. Opcjonalne. |
| `contact` | `str` | tak | Jak skontaktować się z prowadzącym serwer, `status-contact-details` w `server.properties`. Pusta wartość oznacza brak, a dłuższa niż 1 KiB niczego nie zmienia. Dodano w Calcite 1.193. |

## pre_auth

Klient rozpoczął logowanie. Zdarzenie występuje przed uwierzytelnieniem. Po anulowaniu serwer odmawia dostępu i podaje powód.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | net | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie. |
| `name` | `str` | nie | Nazwa podana przez klienta. |
| `address` | `str` | nie | Adres klienta lub, w przypadku korzystania z serwera proxy, adres przekazany przez ten serwer. |
| `reason` | `text` | tak | Powód odmowy w przypadku anulowania. |

## configuration_start

Połączenie przeszło w stan konfiguracji po zalogowaniu lub po ponownym skierowaniu do konfiguracji.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | net | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |

## player_join

Gracz dołączył do serwera i jest już w świecie. Dla graczy przeniesionych podczas restartu na gorąco zamiast tego zdarzenia występuje `hot_restart_adopt`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `message` | `text` | tak | Wiadomość o dołączeniu. Pomiń pole, aby jej nie wysyłać. Opcjonalne. |
| `to_player` | `bool` | tak | Nigdy nie jest wysyłane. Ustaw true, aby wiadomość otrzymał też dołączający gracz. Bez tego jej nie dostanie, tak jak w podstawowej wersji gry. Dodano w Calcite 1.193. Opcjonalne. |

## player_quit

Gracz opuścił serwer.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `message` | `text` | tak | Wiadomość o opuszczeniu serwera. Pomiń pole, aby jej nie wysyłać. Opcjonalne. |
| `cause` | [`enum:QuitCause`](types.md#quitcause) | nie | Dlaczego ta sesja się zakończyła. Od wersji 1.99. |
| `kicked` | `bool` | nie | Czy odchodzi, ponieważ go wyrzucono. W innym przypadku pole jest pomijane. Dostępne od wersji 1.193. Opcjonalne. |

## player_kick

Gracz jest wyrzucany z serwera. Po anulowaniu pozostaje na serwerze.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `reason` | `text` | tak | Powód wyświetlany graczowi. |
| `by_plugin` | `bool` | nie | Czy zażądała tego wtyczka za pomocą `player_kick`, a nie `/kick`. Dostępne od wersji 1.193. |
| `leave_message` | `text` | tak | Wiadomość dla pozostałych graczy, gdy opuszcza serwer. Dopóki działa wtyczka zgodna z Paper, nazwy w tej wiadomości nie można kliknąć, tak jak tam. Jeśli pominiesz pole, nikt jej nie zobaczy. Dostępne od wersji 1.193. Opcjonalne. |
| `cause` | `str` | nie | Powód: `command` dla `/kick`, `plugin`, `ban` dla `/ban`, `ip_ban` dla `/ban-ip`, `whitelist`, gdy gracza nie ma na wymuszanej białej liście, `idle` przy zbyt długiej bezczynności lub `flying`, gdy serwer wyrzuca kogoś, kto zbyt długo unosi się w powietrzu. Wszystkie poza dwoma pierwszymi występują tylko wtedy, gdy wczytana jest wtyczka z `whole_world`. Dostępne od wersji 1.193. Opcjonalne. |

## player_move_block

Gracz przemieścił się na pozycję innego bloku. Funkcje nasłuchujące otrzymują zdarzenie tylko dla ruchów zaakceptowanych przez serwer. Po anulowaniu serwer stosuje zwykłą procedurę odrzucania ruchu. Przywraca poprzednią pozycję gracza i zeruje prędkość. Jak przy każdym odrzuconym ruchu, wcześniejsze skutki pozostają w mocy (ponowne wysłanie danych o podłożu, odgłosy kroków, zdarzenia gry, skok, wyzerowanie dystansu spadania i wczytanie chunków do sprawdzenia ruchu).

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `from` | `block_pos` | nie | Blok, który gracz opuścił. |
| `to` | `block_pos` | nie | Blok, do którego gracz wszedł. |
| `cause` | [`enum:MoveCause`](types.md#movecause) | nie | Przyczyna ruchu gracza. |

## player_teleport

Gracz ma zostać teleportowany.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `from` | `vec3` | nie | Bieżąca pozycja gracza. |
| `to` | `vec3` | tak | Docelowa pozycja gracza. |
| `to_world` | [`handle:world`](README.md#handles) | tak | Świat docelowy gracza. |
| `cause` | [`enum:TeleportCause`](types.md#teleportcause) | nie | Przyczyna teleportacji gracza. |
| `relatives` | [`enum:TeleportRelative`](types.md#teleportrelative) | nie | Początkowe flagi wartości względnych. Współrzędne w `to` są zawsze bezwzględne. |
| `gateway` | `block_pos` | nie | Brama Endu w obecnym świecie gracza, która go przenosi. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `yaw` | `f32` | tak | Kierunek, w którym będzie zwrócony, w stopniach. Z `facing` w `/tp` gracz obraca się dopiero na miejscu, więc jest to kierunek sprzed obrotu. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `pitch` | `f32` | tak | Jak bardzo w górę lub w dół będzie patrzył, w stopniach. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |

## player_change_world

Gracz trafił do innego świata.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `from` | [`handle:world`](README.md#handles) | nie | Świat, który gracz opuścił. |
| `to` | [`handle:world`](README.md#handles) | nie | Świat, w którym gracz jest teraz. |

## player_respawn

Gracz się odradza.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | tak | Świat, w którym gracz się odradza. |
| `at` | `vec3` | tak | Miejsce odrodzenia gracza. |
| `reason` | `str` | nie | Pierwotna przyczyna (`bed`, `anchor`, `forced`, `default`, `end`). |
| `yaw` | `f32` | tak | Kierunek, w którym będzie zwrócony. Dostępne od wersji 1.193. |
| `pitch` | `f32` | tak | Jak bardzo w górę lub w dół. Dostępne od wersji 1.193. |
| `kind` | `str` | nie | Gdzie się odradza: `bed`, `anchor`, `forced` dla miejsca wyznaczonego przez polecenie lub wtyczkę albo `world`. Dostępne od wersji 1.193. |
| `missing` | `bool` | nie | Czy brakuje jego łóżka lub kotwicy. Dostępne od wersji 1.193. |
| `ends` | `bool` | nie | Czy gracz wraca z napisów końcowych Endu, a nie po śmierci. Dostępne od wersji 1.193. |
| `asked` | `bool` | nie | Czy odrodzenie wywołała wtyczka, a nie klient. Dostępne od wersji 1.193. |

## player_chat

Gracz wysłał podpisaną wiadomość na czacie. Można anulować jej wysłanie lub zamaskować treść standardową maską filtra gry. Treści nie można zmienić, dzięki czemu podpis pozostaje ważny (D45).

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `message` | `str` | nie | Wiadomość. |
| `filter_mask` | `nbt` | tak | Standardowa maska filtra gry zawiera pole `type`, a przy częściowym maskowaniu także pole `mask` w postaci tablicy liczb typu long. Opcjonalne. |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | tak | Uchwyty graczy, którzy nie mogą otrzymać tej wiadomości. Brak pola lub pusta lista oznacza brak wykluczeń. Nowa lista zastępuje wcześniejsze wykluczenia. Można wykluczyć nadawcę. Powtórzone i nieaktualne uchwyty oraz uchwyty obiektów innych niż gracze są ignorowane. Opcjonalne. |
| `shown` | `nbt` | tak | To, co widać zamiast tekstu. Sam tekst jest nadal wysyłany tak, jak podpisał go nadawca. `lines` to lista compoundów z polem `to`, czyli listą uchwytów graczy, i polem `text`, czyli komponentem tekstowym. Gdy `whole` ma wartość 1, `text` jest całym wierszem, a w przeciwnym razie tym, co następuje po nazwie nadawcy. `console` to komponent tekstowy dla konsoli. Pusty nie trafia do dziennika. Kto nie występuje w żadnym wierszu, dostaje wiadomość bez zmian. Od 1.193. Opcjonalne. |
| `by_plugin` | `bool` | nie | Czy to wtyczka kazała graczowi to powiedzieć. Pole pomijane, jeśli gracz napisał to sam. Opcjonalne. |

## command_preprocess

Za chwilę zostanie wykonane polecenie gracza w jego regionie lub polecenie konsoli na barierze. Zmiana pola `command` dla konsoli wymaga `console`. Bez niej próba zmiany zwraca `missing_capability`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który wysłał polecenie. Pole pomijane dla konsoli. Opcjonalne. |
| `command` | `str` | tak | Polecenie bez początkowego `/` wpisywanego przez gracza. Jeśli po zmianie zaczyna się od `/`, zostanie wykonane tylko wtedy, gdy wtyczka udostępnia polecenie o takiej nazwie, np. `//set`. W przeciwnym razie zostanie odrzucone. |
| `rcon` | `bool` | nie | Czy polecenie przyszło przez RCON. Pole pomijane, jeśli nie. Opcjonalne. |

## player_interact_block

Gracz użył przedmiotu na bloku lub kliknął blok pustą ręką.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Blok. |
| `face` | [`enum:Face`](types.md#face) | nie | Kliknięta ściana bloku. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka użyta do wykonania akcji. |
| `item` | `item` | nie | Przedmiot w tej ręce. Pole pomijane, gdy ręka jest pusta. Opcjonalne. |
| `use_block` | `bool` | tak | Pozwala klikniętemu blokowi zareagować, w tym otworzyć menu. Domyślnie `true`. Jeśli obsługa kliknięcia trwa dalej, aktywna instancja nadal może je obsłużyć i otworzyć własne menu. |
| `use_item` | `bool` | tak | Pozwala blokowi użyć trzymanego przedmiotu, a przedmiotowi zadziałać lub dać się postawić. Domyślnie `true`. |
| `at` | `vec3` | nie | Kliknięte miejsce na bloku jako pozycja w świecie. Dostępne od wersji 1.193. |

## player_interact_entity

Gracz użył przedmiotu na bycie lub kliknął byt pustą ręką.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka użyta do wykonania akcji. |
| `drop_leads` | `bool` | tak | Czy smycze odpięte tym kliknięciem wypadają jako przedmioty. Domyślnie `true`. Ustaw `false`, aby temu zapobiec bez anulowania kliknięcia. Od 1.110. |
| `at` | `vec3` | nie | Kliknięte miejsce na bycie, licząc od jego stóp. Dostępne od wersji 1.193. |

## block_break

Gracz zniszczył blok. Po anulowaniu zdarzenia blok pozostaje na miejscu. Nie można anulować zniszczenia, które powoduje aktualizację bloku obsługiwanego przez wtyczkę za pomocą `block_rules`. Dotyczy to również sytuacji, gdy nagroda za zdobyty w ten sposób postęp wywołuje operację, której serwer nie może cofnąć, np. polecenie wtyczki albo zmianę dotyczącą innego gracza lub bytu. Blok już wtedy zniknął, a funkcja nagrody została wykonana, więc `event_cancel` zwraca `denied`. Nadal można zmieniać pola `drops` i `xp`, chyba że część łupu danego rodzaju już pojawiła się w świecie, np. zawartość skrzyni lub punkty doświadczenia (XP) z pieca. Dla takiego pola `event_set_field` zwraca `denied`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Blok. |
| `state` | `u32` | nie | ID stanu bloku nadane w czasie działania serwera. |
| `drops` | `list:item` | tak | Przedmioty, które wypadają z bloku. |
| `xp` | `i32` | tak | Doświadczenie, które wypada z bloku. |
| `input_flags` | `i32` | nie | Ostatni stan sterowania ruchem zgłoszony przez klienta w ticku zniszczenia bloku (także przy zniszczeniach wtórnych). Ruch do przodu ma wartość 1, do tyłu 2, w lewo 4, w prawo 8, skok 16, skradanie się 32, sprint 64. Niezdefiniowane starsze bity są zerowane. Te dane wejściowe nie zawierają kodów fizycznych klawiszy ani nie potwierdzają, że gracz się poruszył. Opcjonalne. |
| `drop_data` | `list:nbt` | tak | To, co plugin nadał wypadającym encjom przedmiotów, po jednym compoundzie na każdy element `drops`, w tej samej kolejności. Każdy jest łączony ze swoim przedmiotem, gdy ten się pojawia, tak jak `nbt` w `item_drop`, a przedmiot dostaje jego `UUID`. Brak, dopóki plugin tego nie ustawi. Lista o innej długości niż `drops` nic nie zmienia. Dodano w Calcite 1.193. Opcjonalne. |
| `stays` | `bool` | nie | Czy blok zostaje bez względu na to, co stanie się ze zdarzeniem, jak blok poleceń u gracza bez uprawnień. Dowiadują się o tym tylko wtyczki stworzone dla Papera; w innych przypadkach pole jest pomijane. Od wersji 1.193. Opcjonalne. |
| `told` | `bool` | nie | Czy chodzi tylko o to, co wypada, bo wtyczka już wie o zniszczeniu: sama kazała graczowi zniszczyć blok przez `break_block` albo zdarzenie przychodzi drugi raz, jak poprosiło `drops_later`. W innych przypadkach pole jest pomijane. Od wersji 1.193. Opcjonalne. |
| `drops_later` | `i32` | tak | Ma wartość 1, gdy wtyczki z `follows = "paper"` mogą dowiedzieć się później, co wypada. Gdy jedna z nich ustawi 2, wszystkie takie wtyczki dostają zdarzenie jeszcze raz, z `told`, gdy bloku już nie ma, a narzędzie się zużyło. Wtedy `drops` to to, co zaraz wypadnie. Przy 0 nie dowiaduje się nikt, a razem z `told` wartość 0 sprawia, że nie wypada żaden przedmiot. W innych przypadkach pole jest pomijane. Od wersji 1.193. Opcjonalne. |
| `data` | `nbt` | nie | Encja bloku w poprzednim stanie, gdy zdarzenie przychodzi jeszcze raz, jak poprosiło `drops_later`. W innych przypadkach pole jest pomijane. Od wersji 1.193. Opcjonalne. |

## block_place

Gracz stawia blok. Zdarzenie występuje, zanim serwer zapisze blok lub użyje przedmiotu, więc po anulowaniu świat i trzymany stos pozostają bez zmian. Wtyczka z `follows = "paper"` otrzymuje je także wtedy, gdy gracz zmienia blok, używając na nim przedmiotu, na przykład zapalając świecę. Inne wtyczki wtedy go nie otrzymują.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Miejsce postawienia bloku. |
| `state` | `u32` | tak | ID stanu bloku nadane w czasie działania serwera. |
| `against` | `block_pos` | nie | Blok, do którego dostawiono nowy blok. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka trzymająca blok. Dostępne od wersji 1.193. |
| `data` | `nbt` | tak | Co będzie zawierał byt blokowy, zgodnie z danymi przedmiotu i w takiej postaci, w jakiej pokazałoby to `block_entity_nbt_read`. Pole nie występuje dla bloku bez bytu blokowego. Dane ustawione przez funkcję obsługi zostaną mu nadane po postawieniu bloku. Pól `id`, `x`, `y` i `z` nie można zmienić. Dostępne od wersji 1.193. Opcjonalne. |

## item_drop

Gracz wyrzuca przedmiot. Po anulowaniu przedmiot pozostaje na swoim miejscu. W trybie kreatywnym wyrzucenie tworzy nowy przedmiot, więc anulowanie nie dodaje niczego do ekwipunku gracza. Przy rzucie z ręki wtyczka z `follows = "paper"` zastaje przedmiot już poza slotem. To, co tam włoży, zostaje, a przedmiot i tak spada albo po anulowaniu trafia do innego slotu. Inne wtyczki zastają slot bez zmian. Tak samo jest przy wyrzucaniu z okna, ale tylko dopóki żadna inna wtyczka nie nasłuchuje tego zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | tak | Wyrzucany stos. |
| `uuid` | `str` | nie | UUID, które będzie miał byt przedmiotu. Nie ma go jeszcze w świecie. Opcjonalne. |
| `entity_id` | `i32` | nie | Numer, pod którym będą go znać klienci. Opcjonalne. |
| `nbt` | `nbt` | tak | Dane, które zapisze ten byt, w postaci zwracanej przez `entity_nbt_read`, ale bez stosu. Zmiany są z nimi scalane przy pojawieniu się bytu. Pól `id`, `UUID` i `Pos` nie można zmienić. Opcjonalne. |
| `spawns` | `bool` | tak | Ustaw false, aby stos zniknął: opuszcza ekwipunek i nic się nie pojawia. Anulowanie ma pierwszeństwo. Opcjonalne. |

## item_pickup

Gracz ma podnieść przedmiot leżący w świecie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt przedmiotu. |
| `item` | `item` | tak | Stos przedmiotów tego bytu. Inny wpisany tutaj zostanie podniesiony zamiast niego. Można go zmieniać od wersji 1.193. |
| `remaining` | `i32` | nie | Ile przedmiotów zostałoby na ziemi przy stanie ekwipunku sprzed wywołania procedur obsługi. Od 1.108. |
| `show_pickup` | `bool` | tak | Czy po podniesieniu całego stosu wysłać animację graczom śledzącym przedmiot. Początkowo true. Klient odtwarza razem z nią dźwięk podnoszenia. Od 1.108. |

## item_consumed

Gracz zakończył jedzenie lub picie. Anulowanie zachowuje przedmiot i zapobiega jego działaniu. Wtyczka z `follows = "paper"` otrzymuje je także wtedy, gdy gracz używał pędzla, lunety, koziego rogu lub tobołka tak długo, jak można za jednym razem. Inne wtyczki wtedy go nie otrzymują.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | tak | Stos. Jeśli podasz inny, gracz zje go zamiast tego, a w ręce zostanie to, co z niego pozostało. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka, w której się znajduje. Opcjonalne. |
| `replacement` | `item` | tak | Co ma się potem znaleźć w tej ręce, jeśli coś innego niż zwykle. Opcjonalne. |

## inventory_click

Gracz kliknął w otwartym pojemniku lub we własnym ekwipunku. Dotyczy to także pojemników wirtualnych.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 19 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `inventory` | [`handle:inventory`](README.md#handles) | nie | Otwarty ekwipunek. |
| `slot` | `i32` | nie | Numer slotu lub -999 dla kliknięcia poza oknem. |
| `button` | `i32` | nie | Przycisk myszy lub klawisz paska szybkiego dostępu. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nie | Akcja wywołana kliknięciem. |
| `carried` | `item` | nie | Stos trzymany na kursorze. Pole pomijane, gdy kursor jest pusty. Opcjonalne. |
| `reserved_view` | `i64` | nie | Numer widoku zarezerwowanego menu. Od wersji 1.62. Opcjonalne. |
| `reserved_by` | `str` | nie | Wtyczka będąca właścicielem zarezerwowanego widoku. Od wersji 1.62. Opcjonalne. |
| `loot_prepare` | `bool` | nie | Wartość `true` w drugim wywołaniu, które trafia tylko do właściciela po pomyślnym przejściu pozostałych kontroli. Od wersji 1.62. Opcjonalne. |
| `loot_approve` | `bool` | tak | Tylko właściciel może zatwierdzić kliknięcie. Musi ustawić `true` w obu wywołaniach i może cofnąć zgodę, ustawiając `false`. Od wersji 1.62. Opcjonalne. |
| `menu` | `i64` | nie | Numer menu zwracany przez `menu_info`. Opcjonalne. |
| `accepts` | `bool` | nie | Czy slot przyjmie to, co umieściłoby w nim kliknięcie: przedmiot na kursorze lub, przy zamianie, w drugim slocie. Pole pomijane poza oknem. Opcjonalne. |
| `gives` | `bool` | nie | Czy gracz może zabrać zawartość slotu. Opcjonalne. |
| `most` | `i32` | nie | Ile sztuk tego, co umieściłoby kliknięcie, mieści slot. Opcjonalne. |
| `clicked` | `item` | nie | Zawartość slotu w chwili kliknięcia. Pole pomijane, gdy slot był pusty. Wcześniejsza funkcja obsługi mogła od tego czasu włożyć tam coś innego. Dodano w Calcite 1.193. Opcjonalne. |
| `info` | `nbt` | nie | Informacje o menu, które `menu_info` zwracało w chwili kliknięcia. Wcześniejsza funkcja obsługi mogła je od tego czasu zamknąć. Dodano w Calcite 1.193. Opcjonalne. |

## container_open

Gracz otwiera pojemnik.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 20 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Blok pojemnika. Pole pomijane dla pojemników bez bloku, np. należących do bytu. Opcjonalne. |
| `inventory` | [`handle:inventory`](README.md#handles) | nie | Ekwipunek pojemnika. |
| `reserved_by` | `str` | nie | Wtyczka, która zarezerwowała ten nieotwierany jeszcze pojemnik. Od wersji 1.62. Opcjonalne. |
| `loot_action` | [`enum:LootAction`](types.md#lootaction) | tak | Tylko właściciel może zażądać `roll` (losowania) lub `resume` (wznowienia zapisanego widoku). Wartość `none` wycofuje żądanie. Od wersji 1.62. Opcjonalne. |
| `loot_result` | [`enum:LootAction`](types.md#lootaction) | nie | Tylko właściciel otrzymuje wynik. Dla `resume` ekwipunek jest pusty, a dla `roll` zawiera nowe łupy. Od wersji 1.62. Opcjonalne. |
| `info` | `nbt` | nie | Informacje o menu, które zwróci `menu_info`. Pole pomijane dla menu wirtualnego. Opcjonalne. |
| `title` | `text` | tak | Tytuł widoczny dla gracza. Zmienić go może tylko plugin z `api_version` 1.193 lub nowszym. Opcjonalne. |

## container_close

Gracz zamknął pojemnik.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `inventory` | [`handle:inventory`](README.md#handles) | nie | Ekwipunek pojemnika. |
| `info` | `nbt` | nie | Informacje o menu, które zwracało `menu_info`. Opcjonalne. |
| `reason` | `str` | nie | Powód zamknięcia: `player`, `open_new` dla otwarcia innego menu, `plugin`, `cant_use`, `death`, `teleport`, `disconnect` lub `unknown`. Opcjonalne. |

## craft_item

Gracz odbiera wytworzony przedmiot.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 22 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `recipe` | `str` | nie | ID receptury. |
| `result` | `item` | tak | Wynik. |
| `grid` | `nbt` | nie | Stosy wejściowe na początku tej partii. Kluczami są numery slotów liczone od zera, wiersz po wierszu. Puste sloty są pomijane. |
| `width` | `i32` | nie | Szerokość siatki wytwarzania, 2 w ekwipunku lub 3 na stole rzemieślniczym. |
| `batch` | `i32` | nie | Numer partii w ramach tego kliknięcia, liczony od jednego. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nie | Akcja wywołana kliknięciem. |
| `button` | `i32` | nie | Przycisk myszy lub klawisz paska szybkiego dostępu. |

## entity_spawn

Byt ma się pojawić w świecie, niezależnie od przyczyny. Anulowanie temu zapobiega. Bytu jeszcze tam nie ma. Mogą go odczytać tylko funkcje obsługi tego zdarzenia, a zlecone przez nie zmiany zostaną wykonane, gdy byt się pojawi. Zdarzenia nie wywołują byty wracające z zapisanym chunkiem lub z graczem, byty przechodzące przez portal ani sami gracze.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 23 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | nie | Przyczyna pojawienia się bytu. |
| `parent` | [`handle:entity`](README.md#handles) | nie | Ustawione przy podziale shulkera: pierwotny shulker, który już się teleportował. Anulowanie zapobiega powstaniu kopii i pozostawia oryginał w miejscu docelowym. Późniejsze wersje mogą ustawiać je także dla innych bytów, więc sprawdź typ bytu. Opcjonalne. |
| `orb_source` | [`enum:OrbSource`](types.md#orbsource) | nie | Za co przyznano tę nową kulę doświadczenia, jeśli wiadomo. Od wersji 1.114. Kolejne wersje mogą ustawiać je dla innych kul, więc jego brak traktuj jako nieznane pochodzenie. Opcjonalne. |

## entity_remove

Byt zniknął na dobre, bo został zabity, odrzucony lub zniknął naturalnie. Zdarzenie następuje po turach mobów w danym ticku. Tylko jego funkcje obsługi mogą jeszcze odczytać byt, w stanie z chwili zniknięcia. Zdarzenia nie wywołują byty usuwane z pamięci wraz z chunkiem lub graczem, byty przechodzące przez portal ani gracze.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 24 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `reason` | `str` | nie | Przyczyna usunięcia według podstawowej wersji gry: `killed`, także po użyciu `/kill`, lub `discarded` we wszystkich innych przypadkach. |

## entity_damage

Gracz lub mob ma otrzymać obrażenia. Anulowanie cofa skutki trafienia, jakby do niego nie doszło.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 25 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `source` | [`handle:registry_entry`](README.md#handles) | nie | Typ obrażeń. |
| `attacker` | [`handle:entity`](README.md#handles) | nie | Atakujący byt, jeśli istnieje. Opcjonalne. |
| `amount` | `f32` | tak | Obrażenia przed uwzględnieniem tarczy i zbroi. W okresie ochrony po trafieniu liczy się tylko nadwyżka względem poprzedniego trafienia. Wartość musi być skończona i wynosić co najmniej 0. |
| `knockback` | `f64` | tak | Siła odrzutu towarzyszącego obrażeniom. Wartość musi być skończona i wynosić co najmniej 0. |
| `context_owner` | `str` | nie | Identyfikator wtyczki, która podała kontekst. Opcjonalne. |
| `context` | `nbt` | nie | Znacznik złożony dostarczony przez wtyczkę dla tego trafienia. Opcjonalne. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `guards` | `nbt` | nie | Ochrona bytu. Każda wartość to double i jest pomijana, jeśli nic nie daje. Od `amount` pozostaje odjąć kolejno: `shield`, czyli część przejmowaną przez uniesioną tarczę, `armor` i `toughness` w punktach, `resistance` i `enchantments`, czyli części przejmowane przez każde z nich, oraz `absorption` w punktach. W `amount` uwzględniono już: `last`, czyli to, co pokrywa poprzednie trafienie, `cold`, czyli o ile bardziej szkodzi zimno, i `hat`, czyli część przejmowaną przez hełm. Dodano w Calcite 1.193. Opcjonalne. |
| `final` | `f32` | tak | Nigdy nie jest wysyłane. Ustaw je, aby odjąć dokładnie tyle zdrowia, niezależnie od ochrony. Absorpcja nadal przejmuje najpierw swoją część. Wartość skończona, co najmniej 0. Dodano w Calcite 1.193. Opcjonalne. |
| `critical` | `bool` | nie | Czy jest to trafienie krytyczne gracza. Dodano w Calcite 1.193. Opcjonalne. |
| `sweep` | `bool` | nie | Czy atak zamaszysty gracza sięga bytu stojącego obok trafionego. Dodano w Calcite 1.193. Opcjonalne. |
| `direct` | [`handle:entity`](README.md#handles) | nie | Co trafiło byt, jeśli nie jest to `attacker`, np. strzała. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |

## entity_death

Mob ginie. Po anulowaniu zostaje przy życiu z liczbą punktów zdrowia `revive` i nic z niego nie wypada (dodano w Calcite 1.193). Zabójstwo jest już wtedy zaliczone, a najeźdźca opuścił swój najazd.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `killer` | [`handle:player`](README.md#handles) | nie | Gracz, który zadał mobowi obrażenia w ciągu ostatnich 100 ticków, jeśli taki był. Opcjonalne. |
| `weapon` | `item` | nie | Migawka broni zabójcy z chwili śmierci ofiary. Opcjonalne. |
| `drops` | `list:item` | tak | Przedmioty, które wypadają z moba. |
| `xp` | `i32` | tak | Doświadczenie, które wypada z moba. |
| `source` | [`handle:registry_entry`](README.md#handles) | nie | Typ obrażeń, od których zginęła ofiara, o ile jest znany. Opcjonalne. |
| `attacker` | [`handle:player`](README.md#handles) | nie | Połączony gracz, który spowodował śmiertelne obrażenia, o ile jest znany. Zabójstwo może zostać przypisane komuś innemu. Opcjonalne. |
| `direct` | `bool` | nie | Czy byt odpowiedzialny za obrażenia zadał je bezpośrednio, o ile oba byty są znane. Opcjonalne. |
| `revive` | `f32` | tak | Zdrowie, które zostaje mu po anulowaniu śmierci, większe od 0 i nie większe niż jego maksimum. Jeśli pominiesz pole, będzie to maksimum. Dodano w Calcite 1.193. Opcjonalne. |
| `sound` | `str` | tak | ID dźwięku śmierci, np. `minecraft:entity.zombie.death`. Jeśli pominiesz pole, nic nie będzie słychać. Dodano w Calcite 1.193. Opcjonalne. |
| `sound_category` | `str` | tak | Kategoria tego dźwięku o nazwie takiej jak w `/playsound`, np. `hostile`. Dodano w Calcite 1.193. Opcjonalne. |
| `sound_volume` | `f32` | tak | Głośność dźwięku, 1 to wartość normalna. Dodano w Calcite 1.193. Opcjonalne. |
| `sound_pitch` | `f32` | tak | Wysokość dźwięku, 1 to wartość normalna. Dodano w Calcite 1.193. Opcjonalne. |
| `by` | [`handle:entity`](README.md#handles) | nie | Kto spowodował śmiertelne obrażenia, gracz lub nie, o ile jest znany. Dodano w Calcite 1.193. Opcjonalne. |
| `dealt_by` | [`handle:entity`](README.md#handles) | nie | Co je zadało, na przykład strzała lub TNT, o ile wiadomo. To samo co `by`, jeśli sprawca zadał je sam. Dodano w Calcite 1.193. Opcjonalne. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |

## entity_heal

Gracz lub mob ma odzyskać zdrowie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `amount` | `f32` | tak | Liczba punktów zdrowia. Musi być skończona i wynosić co najmniej 0. |
| `reason` | `str` | nie | Przyczyną jest `eating`, `peaceful`, `regen`, `magic`, `wither` lub `plugin`. |
| `source` | [`enum:HealSource`](types.md#healsource) | nie | Co przywraca zdrowie. Od wersji 1.111. Starsze hosty podają przyczynę tylko w polu `reason`. Opcjonalne. |

## effect_apply

Zanim efekt mikstury lub przedmiotu do spożycia zadziała na pojedynczy cel. Anulowanie pomija tylko tę dawkę.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 28 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nie | Efekt statusu. |
| `duration` | `i32` | tak | Czas w tickach po przeskalowaniu zgodnie z zasadami podstawowej gry lub -1 dla efektu bezterminowego. Ustaw wartość dodatnią lub -1. Gdy `instant` ma wartość true, pole jest tylko do odczytu. |
| `amplifier` | `i32` | tak | Poziom pomniejszony o jeden, od 0 do 255. |
| `cause` | `str` | nie | Sposób podania dawki. Możliwe wartości to `drink`, `consume`, `splash`, `cloud`, `arrow` lub `plugin`, to ostatnie dla tego, co wtyczka nadaje mobowi z `told` w swoim `entity_act`. |
| `instant` | `bool` | nie | Czy dawka działa natychmiast zamiast dodawać aktywny efekt. Przy wartości true pola `duration` i `flags` są tylko do odczytu. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, na którego działa efekt. Pole pomijane dla mobów. Opcjonalne. |
| `potion` | `str` | nie | ID mikstury bazowej z przestrzenią nazw i ewentualnym przedrostkiem `long_` lub `strong_`. Pole pomijane dla własnych efektów bez mikstury bazowej. Opcjonalne. |
| `source_uuid` | `str` | nie | UUID bytu, który spożył lub rzucił przedmiot, właściciela chmury albo ustalonego strzelca, o ile jest znany. Opcjonalne. |
| `flags` | `u32` | tak | Bity mają takie samo znaczenie jak w entity_add_effect. Dodaj 1 dla efektu otoczenia, 2 dla cząsteczek i 4 dla ikony. Gdy `instant` ma wartość true, pole jest tylko do odczytu. |
| `current_duration` | `i32` | nie | Liczba ticków pozostałych do końca aktywnego efektu tego typu w chwili przekazania zdarzenia lub -1 dla efektu bezterminowego. Pole pomijane, jeśli cel nie ma takiego efektu. Opcjonalne. |
| `current_amplifier` | `i32` | nie | Wzmocnienie aktywnego efektu tego typu. Efekty ukryte są pomijane. Opcjonalne. |
| `current_flags` | `u32` | nie | Flagi wyświetlania aktywnego efektu. Bity mają takie samo znaczenie jak w polu flags. Opcjonalne. |
| `cloud_uuid` | `str` | nie | UUID chmury efektu obszarowego. Kolejne dawki z tej samej chmury mają identyczną wartość. Pole występuje tylko przy dawkach z chmury. Opcjonalne. |

## projectile_hit

Pocisk ma trafić byt lub blok. Po anulowaniu trafienia w byt pocisk leci dalej, mijając ten byt. Anulowanie trafienia w blok pozostawia blok bez zmian i zapobiega działaniu pocisku w miejscu trafienia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 29 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | nie | Pocisk. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Trafiony byt, o ile taki był. Opcjonalne. |
| `pos` | `block_pos` | nie | Trafiony blok, o ile taki był. Opcjonalne. |
| `face` | [`enum:Face`](types.md#face) | nie | Ściana tego bloku. Dodano w Calcite 1.193. Opcjonalne. |

## explosion

Wybuch ma zniszczyć bloki i zadać obrażenia bytom. Anulowanie zapobiega wszystkim skutkom wybuchu, w tym odtworzeniu dźwięku. Creeper, którego wybuch anulowano, pozostaje i nie jest już odpalony. Funkcja obsługi może usuwać bloki z pola `blocks`. Dodane bloki są ignorowane. Po zmianie `power` serwer ponownie wyznacza bloki objęte wybuchem i ignoruje `blocks`. Aby chronić obszar przed wybuchami bez wywoływania funkcji obsługi, użyj `world_guards_set`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 30 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `center` | `vec3` | nie | Środek wybuchu. |
| `power` | `f32` | tak | Siła wybuchu. |
| `blocks` | `list:block_pos` | tak | Bloki niszczone przez wybuch. |
| `entities` | [`list:handle:entity`](README.md#handles) | nie | Byty w zasięgu wybuchu. |
| `cause` | `i32` | nie | Rodzaj wybuchu według numeracji przyczyn w `world_guards_set`. Wartość 4 oznacza TNT, 5 creepera, 6 kulę ognia, 7 Withera, a 8 każdą inną przyczynę. Host wysyła to pole od wersji 1.11. Opcjonalne. |
| `source` | `str` | nie | Typ bytu, który wybuchł, np. `minecraft:tnt`. Wartość jest pusta, jeśli nie było takiego bytu, jak w przypadku łóżka. Host wysyła to pole od wersji 1.11. Opcjonalne. |
| `actor` | `nbt` | nie | Sprawca wybuchu, jeśli serwer go zna. Znacznik złożony zawiera pole `uuid` w postaci czterech liczb typu int. Host wysyła te dane od wersji 1.11. Opcjonalne. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt, który wybuchł, jeśli nadal jest w świecie. Odpalonego TNT i kryształów Endu już wtedy nie ma. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `uuid` | `str` | nie | UUID bytu, który wybuchł, niezależnie od tego, czy jeszcze istnieje, o ile serwer je zna. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `fire` | `bool` | tak | Czy zostawia ogień w miejscu zniszczonych bloków. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |

## entity_target

Mob wybiera nowy cel.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 31 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mob. |
| `target` | [`handle:entity`](README.md#handles) | tak | Nowy cel. Pole pomijane, jeśli celu nie ma. Opcjonalne. |

## portal_use

Gracz lub inny byt ma przejść przez portal. Zdarzenie występuje przed utworzeniem wyjścia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 32 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `from` | [`handle:world`](README.md#handles) | nie | Świat, który byt opuszcza. |
| `to` | [`handle:world`](README.md#handles) | tak | Świat, do którego byt przechodzi. Można go zmienić dla portalu do Netheru oraz gdy gracz przechodzi przez portal Endu. W innych przypadkach zmiana zwraca `denied`. Tylko gracza można przenieść w obrębie jego obecnego świata, inny byt zostaje na miejscu. |
| `entry` | `block_pos` | nie | Blok portalu w świecie `from`, który rozpoczął podróż. W przypadku widza jest to kliknięty blok. Od 1.115. |
| `gateway_exact` | `bool` | nie | Tylko dla bramy Endu. Określa, czy brama używa dokładnie wskazanego bloku. Opcjonalne. |
| `gateway_link` | `block_pos` | nie | Zapisany blok wyjściowy, jeśli istnieje. Wyszukiwanie może wskazać inne miejsce lądowania. Opcjonalne. |
| `gateway_destination` | `vec3` | tak | Dokładne miejsce lądowania dla tej podróży w tym samym świecie. Wymaga `world_write`. Opcjonalne. |
| `kind` | `str` | nie | Rodzaj: `nether`, `end` lub `gateway`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `at` | `vec3` | tak | Dokąd prowadzi, zanim zostanie tam wyszukane wyjście. Można to zmienić dla portalu do Netheru oraz gdy gracz przechodzi przez portal Endu, który przenosi go wtedy dokładnie w to miejsce. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `search_radius` | `i32` | tak | Jak daleko szukać tam portalu, w blokach, najwyżej 256. Tylko dla portalu do Netheru, od wersji 1.193. Opcjonalne. |
| `creates` | `bool` | tak | Czy zbudować portal, jeśli go tam nie ma. Bez niego nie nastąpi przejście. Tylko dla portalu do Netheru, od wersji 1.193. Opcjonalne. |
| `creation_radius` | `i32` | tak | Jak daleko szukać miejsca na jego budowę, najwyżej 64. Tylko dla portalu do Netheru, od wersji 1.193. Opcjonalne. |

## chunk_load

Chunk został wczytany do regionu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 33 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `chunk` | [`handle:chunk`](README.md#handles) | nie | Chunk. |
| `generated` | `bool` | nie | Czy chunk został właśnie wygenerowany. |
| `x` | `i32` | nie | Jego współrzędna X, w chunkach. Wysyłana przez hosty od wersji 1.193. Opcjonalne. |
| `z` | `i32` | nie | Jego współrzędna Z, w chunkach. Wysyłana przez hosty od wersji 1.193. Opcjonalne. |

## chunk_unload

Chunk ma zostać wyładowany.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `chunk` | [`handle:chunk`](README.md#handles) | nie | Chunk. |
| `x` | `i32` | nie | Jego współrzędna X, w chunkach. Wysyłana przez hosty od wersji 1.193. Opcjonalne. |
| `z` | `i32` | nie | Jego współrzędna Z, w chunkach. Wysyłana przez hosty od wersji 1.193. Opcjonalne. |

## block_physics

Blok ma zareagować na zmianę sąsiedniego bloku. Po anulowaniu zdarzenia serwer pomija aktualizację.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 35 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Aktualizowany blok. |
| `state` | `u32` | nie | ID stanu bloku nadane w czasie działania serwera. |
| `source` | `block_pos` | nie | Sąsiedni blok, który się zmienił. |

## redstone_change

Zmienia się siła sygnału pyłu redstone. Inne elementy nie wywołują tego zdarzenia. Po zmianie wartość `new_power` jest ograniczana do zakresu od 0 do 15.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 36 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Element obwodu. |
| `old_power` | `i32` | nie | Siła sygnału przed zmianą. |
| `new_power` | `i32` | tak | Siła sygnału po zmianie. |

## piston_move

Tłok ma się wysunąć lub cofnąć.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 37 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Tłok. |
| `extending` | `bool` | nie | Czy tłok się wysuwa. |
| `blocks` | `list:block_pos` | nie | Bloki przesuwane przez tłok. |
| `destroyed` | `list:block_pos` | nie | Bloki niszczone przez tłok. Od wersji 1.5. |
| `affected` | `list:block_pos` | nie | Wszystkie pozycje, które zmieniłby ruch, każda wymieniona tylko raz. Obejmują tłok, jego głowicę, stare i nowe pozycje przesuwanych bloków, zniszczone bloki oraz miejsce, w którym cofający się lepki tłok zatrzymuje wciąż poruszający się blok. Od wersji 1.5. |

## weather_change

W świecie zmienia się pogoda.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 38 | 1.0 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `raining` | `bool` | tak | Czy pada deszcz. |
| `thundering` | `bool` | tak | Czy grzmi. |
| `was_raining` | `bool` | nie | Czy wcześniej padało. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `was_thundering` | `bool` | nie | Czy wcześniej była burza. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `cause` | `i32` | nie | Co ją zmienia: 0 sama pogoda, 1 przespana noc, 2 wtyczka, 3 polecenie. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |

## tick_start

Rozpoczyna się tick.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 39 | 1.0 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `tick` | `i64` | nie | Czas gry. |

## tick_end

Zakończyła się faza przetwarzania świata w bieżącym ticku. Zdarzenie występuje w każdym regionie i w fazie globalnej.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 40 | 1.0 | region, global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `tick` | `i64` | nie | Czas gry. |
| `took` | `i64` | nie | Dotychczasowy czas trwania ticka w nanosekundach. Dodano w Calcite 1.193. |
| `left` | `i64` | nie | Czas do następnego ticka w nanosekundach, ujemny, jeśli jest opóźniony. Dodano w Calcite 1.193. |

## datapack_reload

Paczki danych zostały ponownie wczytane poleceniem `/reload` lub wskutek zmiany wyboru paczek. Zestawy elementów przypisanych do poszczególnych tagów mogły się zmienić.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 41 | 1.0 | global | nie | `core` |

## server_started

Serwer zakończył uruchamianie i nasłuchuje połączeń od graczy.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 42 | 1.0 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `game_port` | `i32` | nie | Port TCP dla klientów Java w chwili uruchomienia. Pole jest obecne tylko wtedy, gdy port jest znany i skonfigurowany lokalny dostawca tożsamości jest aktywny. Opcjonalne. |

## server_stopping

Serwer się zatrzymuje. Zdarzenie występuje przed zapisem danych.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 43 | 1.0 | global | nie | `core` |

## autosave

Rozpoczyna się automatyczny zapis. Obejmuje on także dane wtyczek.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 44 | 1.0 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, jeśli wtyczka przeznaczona dla Papera zapisała tylko ten jeden. Dowiadują się o tym wyłącznie inne wtyczki z `follows = "paper"`. Pomijane, gdy chodzi o wszystkie światy. Opcjonalne. |

## plugin_enabled

Zakończono wczytywanie innej wtyczki.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 45 | 1.0 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `plugin` | `str` | nie | ID wtyczki. |

## plugin_disabled

Inna wtyczka została wyłączona lub wyładowana.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 46 | 1.0 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `plugin` | `str` | nie | ID wtyczki. |
| `reason` | `str` | nie | Przyczyną jest `unload`, `reload`, `faults` lub `budget`. |

## player_login

Klient się zalogował, a serwer sprawdził blokadę dostępu, białą listę i dostępność miejsca. Jeśli serwer odmawia dostępu, zdarzenie jest od początku anulowane i zawiera powód podany przez serwer. Po anulowaniu serwer odmawia dostępu z podanego powodu. Cofnięcie anulowania pozwala przejść kontrolę, która zakończyła się odmową. Pozostałe kontrole serwera nadal obowiązują. Serwer czeka na funkcje obsługi, więc mogą one zapytać bazę danych lub sieć i poczekać na odpowiedź za pomocą `async_wait`. Nie pozwala na to żadne inne zdarzenie logowania.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 47 | 1.0 | net | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `address` | `str` | nie | Adres klienta lub, w przypadku korzystania z serwera proxy, adres przekazany przez ten serwer. |
| `transferred` | `bool` | nie | Czy połączenie nawiązano w wyniku przeniesienia gracza z innego serwera. |
| `reason` | `text` | tak | Powód odmowy w przypadku anulowania. |

## player_transfer

Gracz ma zostać przeniesiony na inny serwer za pomocą `/transfer` lub `player_transfer`. Po anulowaniu pozostaje na bieżącym serwerze. Przenoszenie graczy w ramach restartu na gorąco nie wywołuje tego zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 48 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `host` | `str` | tak | Nazwa hosta lub adres serwera. Jeśli pole jest puste, serwer zachowuje poprzednią wartość. |
| `port` | `i32` | tak | Port serwera. Wartość spoza zakresu od 1 do 65535 pozostawia poprzedni port. |

## hot_restart_adopt

Podczas restartu na gorąco gracz został przeniesiony do tego procesu. Zdarzenie zastępuje `player_join`. Serwer nie wysyła wiadomości o dołączeniu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 49 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `how` | [`enum:Adoption`](types.md#adoption) | nie | Sposób przeniesienia gracza. |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie gracza. |
| `address` | `str` | nie | Adres klienta lub, w przypadku korzystania z serwera proxy, adres przekazany przez ten serwer. |
| `transferred` | `bool` | nie | Czy połączenie nawiązano w wyniku przeniesienia gracza z innego serwera. |

## player_move

Gracz samodzielnie się przemieścił lub obrócił. Zdarzenie występuje przed `player_move_block`. Anulowanie przywraca poprzednią pozycję gracza i kierunek, w którym patrzył.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 50 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `from` | `vec3` | nie | Poprzednia pozycja gracza. |
| `to` | `vec3` | nie | Docelowa pozycja gracza. |
| `from_yaw` | `f32` | nie | Poprzedni kąt obrotu w poziomie. |
| `from_pitch` | `f32` | nie | Poprzedni kąt patrzenia w pionie. |
| `to_yaw` | `f32` | nie | Nowy kąt obrotu w poziomie. |
| `to_pitch` | `f32` | nie | Nowy kąt patrzenia w pionie. |

## tab_complete

Gracz poprosił o podpowiedzi do polecenia. Host wysyła pierwsze 1000 podpowiedzi pozostałych po wykonaniu funkcji obsługi.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 51 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `command` | `str` | nie | Tekst wpisany przez gracza bez początkowego ukośnika. |
| `suggestions` | `list:str` | tak | Podpowiedzi, z których każda zastępuje ten sam fragment polecenia. |
| `from` | `i32` | tak | Gdzie w `command` zaczyna się ten zakres, w jednostkach UTF-16. Jest ograniczany do długości polecenia. Dodano w Calcite 1.193. |
| `length` | `i32` | tak | Długość tego zakresu w jednostkach UTF-16. Dodano w Calcite 1.193. |
| `tooltips` | `list:nbt` | tak | Co klient pokazuje po wskazaniu podpowiedzi: lista złożonych tagów, każdy z podpowiedzią jako `text` i komponentem tekstowym jako `tooltip`. Nie ma w niej podpowiedzi bez opisu. Dodano w Calcite 1.193. |

## virtual_interact

Gracz zaatakował wirtualny byt wyświetlony przez wtyczkę lub wszedł z nim w interakcję. Zdarzenie otrzymuje tylko wtyczka będąca właścicielem bytu. Obsługa obciąża budżet klienta. Gra nie wykonuje standardowej akcji na bycie. Wartości pól hand, hit i secondary podaje klient.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 52 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `object` | [`handle:virtual_object`](README.md#handles) | nie | Obiekt wirtualny odpowiadający aktywnemu bytowi wyświetlanemu przez wtyczkę. Pole nie zawiera jego sieciowego ID. |
| `action` | [`enum:VirtualInteractAction`](types.md#virtualinteractaction) | nie | Atak lub interakcja. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka użyta do interakcji. Pole pomijane przy ataku. Opcjonalne. |
| `hit` | `vec3` | nie | Pozycja trafienia względem bytu. Pole pomijane przy ataku. Opcjonalne. |
| `secondary` | `bool` | nie | Czy gracz przytrzymywał klawisz skradania się. Pole pomijane przy ataku. Opcjonalne. |

## player_death

Gracz ginie. Nikt jeszcze o tym nie wie i nic nie wypadło. Po anulowaniu zostaje przy życiu z liczbą punktów zdrowia `revive` i nic więcej się nie dzieje (dodano w Calcite 1.193). Przy włączonej regule `keepInventory` lub w trybie widza pole `drops` jest puste, a `xp` ma wartość 0. Pole `drops` nie obejmuje przedmiotów z Klątwą znikania ani osobnych tabel łupów.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Miejsce śmierci gracza. |
| `drops` | `list:item` | tak | Stosy z ekwipunku i wyposażenia, które wypadają z gracza, w kolejności slotów. |
| `xp` | `i32` | tak | Doświadczenie, które wypada z gracza. |
| `source` | [`handle:registry_entry`](README.md#handles) | nie | Typ obrażeń, od których zginęła ofiara, o ile jest znany. Opcjonalne. |
| `attacker` | [`handle:player`](README.md#handles) | nie | Połączony gracz, który spowodował śmiertelne obrażenia, o ile jest znany. Zabójstwo może zostać przypisane komuś innemu. Opcjonalne. |
| `direct` | `bool` | nie | Czy byt odpowiedzialny za obrażenia zadał je bezpośrednio, o ile oba byty są znane. Opcjonalne. |
| `killer` | [`handle:player`](README.md#handles) | nie | Połączony gracz, któremu przypisano zabójstwo, jeśli taki jest. Opcjonalne. |
| `weapon` | `item` | nie | Migawka broni gracza, któremu przypisano zabójstwo, z chwili śmierci ofiary. Opcjonalne. |
| `message` | `text` | tak | Wiadomość dla wszystkich, pokazywana też na ekranie śmierci. Jeśli pominiesz pole, nikt jej nie zobaczy, a ekran nie poda przyczyny. Dodano w Calcite 1.193. Opcjonalne. |
| `screen_message` | `text` | tak | Co ekran śmierci pokazuje zamiast `message`. Dodano w Calcite 1.193. Opcjonalne. |
| `show_messages` | `bool` | tak | Czy w ogóle pokazywać `message`. Zgodnie z `showDeathMessages`, chyba że zmieni to funkcja obsługi. Dodano w Calcite 1.193. Opcjonalne. |
| `keep_inventory` | `bool` | tak | Czy zachowuje to, co ma przy sobie. Zgodnie z `keepInventory`, chyba że zmieni to funkcja obsługi. Zawartość `drops` wypada tak czy inaczej. Dodano w Calcite 1.193. Opcjonalne. |
| `keep_level` | `bool` | tak | Czy zachowuje doświadczenie. Zgodnie z `keepInventory`, chyba że zmieni to funkcja obsługi. Zawartość `xp` wypada tak czy inaczej. Dodano w Calcite 1.193. Opcjonalne. |
| `keep_items` | `list:item` | tak | Przedmioty, które mu zostają, gdy traci resztę. Usuń je z `drops`, bo inaczej będą podwójne. Dodano w Calcite 1.193. Opcjonalne. |
| `respawn_xp` | `i32` | tak | Punkty doświadczenia otrzymywane przy odrodzeniu, chyba że ustawiono `keep_level`. Dodano w Calcite 1.193. Opcjonalne. |
| `respawn_level` | `i32` | tak | Poziom po odrodzeniu, przed dodaniem `respawn_xp`, chyba że ustawiono `keep_level`. Dodano w Calcite 1.193. Opcjonalne. |
| `respawn_total_xp` | `i32` | tak | Łączne doświadczenie po odrodzeniu, przed dodaniem `respawn_xp`, chyba że ustawiono `keep_level`. Dodano w Calcite 1.193. Opcjonalne. |
| `revive` | `f32` | tak | Zdrowie, które zostaje graczowi po anulowaniu śmierci, większe od 0 i nie większe niż jego maksimum. Jeśli pominiesz pole, będzie to maksimum. Dodano w Calcite 1.193. Opcjonalne. |
| `sound` | `str` | tak | ID dźwięku, który inni słyszą przy śmierci, np. `minecraft:entity.player.death`. Jeśli pominiesz pole, nic nie będzie słychać. Dodano w Calcite 1.193. Opcjonalne. |
| `sound_category` | `str` | tak | Kategoria tego dźwięku o nazwie takiej jak w `/playsound`, np. `player`. Dodano w Calcite 1.193. Opcjonalne. |
| `sound_volume` | `f32` | tak | Głośność dźwięku, 1 to wartość normalna. Dodano w Calcite 1.193. Opcjonalne. |
| `sound_pitch` | `f32` | tak | Wysokość dźwięku, 1 to wartość normalna. Dodano w Calcite 1.193. Opcjonalne. |
| `by` | [`handle:entity`](README.md#handles) | nie | Kto spowodował śmiertelne obrażenia, gracz lub nie, o ile jest znany. Dodano w Calcite 1.193. Opcjonalne. |
| `dealt_by` | [`handle:entity`](README.md#handles) | nie | Co je zadało, na przykład strzała lub TNT, o ile wiadomo. To samo co `by`, jeśli sprawca zadał je sam. Dodano w Calcite 1.193. Opcjonalne. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |

## player_swing

Klient zażądał zamachu główną ręką. Po anulowaniu inni gracze go nie widzą. Siła ataku nadal się zeruje. Można je anulować od 1.113.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 54 | 1.1 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka główna. |
| `item` | `item` | nie | Stos w ręce głównej. Pole pomijane, gdy ręka jest pusta. Opcjonalne. |
| `sneaking` | `bool` | nie | Czy według serwera gracz się skrada. |
| `block` | `block_pos` | nie | Blok, na który gracz patrzy, jeśli jest w zasięgu i nie zasłania go byt. Dostępne od wersji 1.193. Opcjonalne. |
| `face` | [`enum:Face`](types.md#face) | nie | Ściana, na którą gracz patrzy. Dostępne od wersji 1.193. Opcjonalne. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt, na który gracz patrzy, jeśli jest w zasięgu i nie zasłania go blok. Dostępne od wersji 1.193. Opcjonalne. |

## player_slot_change

Klient poprosił o wybór innego slotu na pasku szybkiego dostępu. Po anulowaniu serwer zachowuje poprzedni wybór i ponownie wysyła go klientowi, nie przerywając używania przedmiotu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 55 | 1.1 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `old_slot` | `i32` | nie | Bieżący slot paska szybkiego dostępu, od 0 do 8. |
| `new_slot` | `i32` | nie | Żądany slot paska szybkiego dostępu, od 0 do 8. |

## falling_block_land

Spadający blok osiadł lub wypadnie jako przedmiot. Zdarzenie nie występuje, gdy lądowanie odłożono na później lub upłynął czas życia bytu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 56 | 1.1 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt spadającego bloku, dostępny do odczytu w trakcie zdarzenia. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym blok wylądował. |
| `pos` | `block_pos` | nie | Pozycja bloku w miejscu lądowania. |
| `state` | `u32` | nie | Stan bloku, który osiadł lub spadł. |
| `dropped` | `bool` | nie | Czy blok wypada jako przedmiot zamiast osiąść. |

## resource_pack_status

Klient zgłosił stan paczki zasobów. Odpowiedzi w fazie konfiguracji mają zakres net, a w fazie gry zakres region. Nie zmienia to sposobu obsługi wymaganych paczek.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 57 | 1.1 | net, region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie w fazie konfiguracji. Opcjonalne. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz w fazie gry. Opcjonalne. |
| `pack` | `str` | nie | UUID paczki w standardowym zapisie z łącznikami. |
| `action` | [`enum:ResourcePackAction`](types.md#resourcepackaction) | nie | Stan zgłoszony przez klienta. |

## player_break_check

Gracz ma wykopać blok. Anulowanie zapobiega zniszczeniu bloku, zanim zmienią się blok, narzędzie, łupy lub nagrody za postępy.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 58 | 1.2 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok. |
| `state` | `u32` | nie | ID stanu bloku przed wykopaniem, nadane w czasie działania serwera. |
| `op` | `i64` | nie | Numer operacji w tej sesji serwera. |
| `origin` | `i64` | nie | Numer operacji bezpośredniego zniszczenia bloku. Przy bezpośrednim zniszczeniu jest równy `op`. |
| `secondary` | `bool` | nie | Czy zniszczenie bloku zleciła wtyczka. |
| `input_flags` | `i32` | nie | Ostatni stan sterowania ruchem zgłoszony przez klienta w ticku zniszczenia bloku (także przy zniszczeniach wtórnych). Ruch do przodu ma wartość 1, do tyłu 2, w lewo 4, w prawo 8, skok 16, skradanie się 32, sprint 64. Niezdefiniowane starsze bity są zerowane. Te dane wejściowe nie zawierają kodów fizycznych klawiszy ani nie potwierdzają, że gracz się poruszył. Opcjonalne. |

## player_mined

Gracz w trybie przetrwania pomyślnie wydobył blok. Tylko bezpośrednie zniszczenie bloku może rozpocząć nową serię żądań. Wymaga `mine_as_player`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 59 | 1.2 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok. |
| `state` | `u32` | nie | ID stanu bloku przed wykopaniem, nadane w czasie działania serwera. |
| `op` | `i64` | nie | Numer operacji w tej sesji serwera. |
| `origin` | `i64` | nie | Numer operacji bezpośredniego zniszczenia bloku. Przy bezpośrednim zniszczeniu jest równy `op`. |
| `secondary` | `bool` | nie | Czy zniszczenie bloku zleciła wtyczka. |
| `xp` | `i32` | nie | Liczba punktów doświadczenia za samo wykopanie tego bloku, które po zmianach łupów nadal czekają na przyznanie. Zero, jeśli są niedostępne. |
| `instant_xp` | `bool` | tak | Ustaw true, aby od razu zebrać doświadczenie za ten blok. Domyślna wartość to false. Serwer najpierw naprawia wyposażenie, które się do tego kwalifikuje, a pozostałe punkty przekazuje graczowi, który wykopał blok. |
| `input_flags` | `i32` | nie | Ostatni stan sterowania ruchem zgłoszony przez klienta w ticku zniszczenia bloku (także przy zniszczeniach wtórnych). Ruch do przodu ma wartość 1, do tyłu 2, w lewo 4, w prawo 8, skok 16, skradanie się 32, sprint 64. Niezdefiniowane starsze bity są zerowane. Te dane wejściowe nie zawierają kodów fizycznych klawiszy ani nie potwierdzają, że gracz się poruszył. Opcjonalne. |

## player_break_result

Wynik `try_break_as_player`, przekazywany wyłącznie wtyczce, która wysłała żądanie, o ile jest nadal włączona. Wymaga `mine_as_player`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 60 | 1.2 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `request` | `i64` | nie | Numer żądania. |
| `origin` | `i64` | nie | Numer operacji pierwotnego bezpośredniego zniszczenia bloku. |
| `op` | `i64` | nie | Numer operacji próby zniszczenia bloku lub zero, jeśli żądanie odrzucono przed kontrolą zniszczenia. |
| `pos` | `block_pos` | nie | Blok wskazany w żądaniu. |
| `reason` | `str` | nie | W razie powodzenia `mined`. W przeciwnym razie `denied`, `offline`, `interrupted`, `wrong_world`, `wrong_region`, `out_of_reach`, `unloaded`, `stale`, `tool_changed` lub `not_harvestable`. |
| `check_failed` | `bool` | nie | Wartość true tylko wtedy, gdy wymagana kontrola wykopywania bloku zakończyła się błędem lub nie można jej było przeprowadzić. Przyczyną pozostaje `denied`. Samo zgłoszenie sprzeciwu nie ustawia tego pola. Opcjonalne. |

## virtual_menu

Powiadomienie tylko do odczytu dla właściciela śledzonego menu. Zwykłe funkcje obsługi zdarzeń `container_open` i `inventory_click` nadal mogą anulować akcję.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 61 | 1.4 | region | nie | `virtual` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `uuid` | `str` | nie | UUID gracza zapisany małymi literami z łącznikami, dostępny nawet po rozłączeniu. |
| `view` | `i64` | nie | Numer widoku zwrócony przez `inventory_track_virtual`. |
| `key` | `i64` | nie | Numer podany przez wtyczkę przy rozpoczęciu śledzenia menu. |
| `phase` | [`enum:VirtualMenuPhase`](types.md#virtualmenuphase) | nie | Co się stało z tym widokiem. |
| `size` | `i32` | nie | Liczba slotów wyświetlanych nad ekwipunkiem gracza. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, tylko dopóki jest połączony. Opcjonalne. |
| `slot` | `i32` | nie | Numer slotu lub -999 dla kliknięcia poza oknem. Opcjonalne. |
| `button` | `i32` | nie | Przycisk myszy lub klawisz paska szybkiego dostępu. Opcjonalne. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nie | Akcja wywołana kliknięciem. Opcjonalne. |
| `carried` | `item` | nie | Stos trzymany na kursorze. Pole pomijane, gdy kursor jest pusty. Opcjonalne. |
| `inventory` | [`handle:inventory`](README.md#handles) | nie | Migawka tylko do odczytu w kolejności slotów menu, ważna wyłącznie podczas tego wywołania zwrotnego. Dla `click` zawiera najpierw sloty menu, a następnie sloty gracza. Dla `closed` zawiera wyłącznie sloty menu i tylko wtedy, gdy gracze mogli w nim przenosić przedmioty. Opcjonalne. |

## block_break_check

Zdarzenie występuje przed symulacją zniszczenia bloku przez gracza i zawiera dane bytu blokowego niszczonego bloku. Wymaga `action_audit`. Anulowania nie można cofnąć. Dozwolone są tylko odczyt, zapis do dziennika i anulowanie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 62 | 1.4 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `record` | `nbt` | nie | Niezmienny rekord akcji. Opis jego pól znajdziesz w przewodniku po zdarzeniach. |

## block_break_committed

Po usunięciu bloku przez gracza. Wymaga `action_audit`. Rekord opisuje blok docelowy i te upuszczone przedmioty, których pochodzenie udało się powiązać z jego pojemnikiem. Nie obejmuje całego ticka.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 63 | 1.4 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `record` | `nbt` | nie | Niezmienny rekord akcji. Opis jego pól znajdziesz w przewodniku po zdarzeniach. |

## item_pickup_committed

Po zmianie ekwipunku gracza wskutek podniesienia upuszczonego przedmiotu, także przy podniesieniu części stosu. Wymaga `action_audit`. Sama zgodność UUID przedmiotu nie dowodzi, że stos nigdy nie połączył się z innym.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 64 | 1.4 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `record` | `nbt` | nie | Niezmienny rekord akcji. Opis jego pól znajdziesz w przewodniku po zdarzeniach. |

## world_restore_result

Wynik `world_restore`, przekazywany wyłącznie wtyczce, która wysłała żądanie, o ile jest nadal włączona. Wymaga `action_audit`. W razie konfliktu nic się nie zmienia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 65 | 1.5 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `request` | `i64` | nie | Numer żądania. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `record` | `nbt` | nie | Wynik operacji, pole `key` planu i ewentualne konflikty. Opis pól znajdziesz w przewodniku po światach i blokach. |

## brew

W ostatnim ticku prawidłowego warzenia, przed zużyciem składnika. Anulowanie zachowuje składniki i wstrzymuje warzenie tej partii.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 66 | 1.6 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajduje się statyw. |
| `pos` | `block_pos` | nie | Statyw alchemiczny. |
| `ingredient` | `item` | nie | Stos składnika, zanim statyw pobierze z niego jedną sztukę. |
| `bottles` | `nbt` | nie | Stosy wejściowe, których kluczami są numery zajętych slotów na butelki (`0`, `1`, `2`). |
| `recipes` | `nbt` | nie | Identyfikatory pasujących receptur, których kluczami są numery slotów na butelki. |
| `results` | `nbt` | tak | Stosy wynikowe, których kluczami są numery slotów na butelki. Zastąp cały znacznik złożony w jednej operacji, zachowując te same klucze i po jednym przedmiocie w każdym zmienionym slocie. |
| `ticks` | `i32` | nie | Łączny czas warzenia partii w tickach. |
| `fuel` | `i32` | nie | Na ile kolejnych warzeń wystarczy paliwa. |

## brew_start

Po zużyciu przez statyw alchemiczny jednej porcji paliwa na rozpoczęcie warzenia nowej partii. Wczytanie zapisanego procesu warzenia nie rozpoczyna go od nowa.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 67 | 1.6 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajduje się statyw. |
| `pos` | `block_pos` | nie | Statyw alchemiczny. |
| `ingredient` | `item` | nie | Stos składnika, zanim statyw pobierze z niego jedną sztukę. |
| `bottles` | `nbt` | nie | Stosy wejściowe, których kluczami są numery zajętych slotów na butelki (`0`, `1`, `2`). |
| `recipes` | `nbt` | nie | Identyfikatory pasujących receptur, których kluczami są numery slotów na butelki. |
| `ticks` | `i32` | tak | Obliczony czas warzenia. Ustaw wartość od 1 do 32767 ticków, aby zmienić zarówno pozostały, jak i całkowity czas warzenia. |

## player_use_item

Zdarzenie występuje przed użyciem trzymanego stosu przez gracza, gdy użycie nie jest skierowane na konkretny blok ani byt. Klient może zgłosić takie żądanie, jeśli wcześniejsza interakcja nie obsłużyła użycia. Anulowanie zapobiega zarówno zwykłemu użyciu, jak i rozpoczęciu zastępczego czasu odnowienia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 68 | 1.6 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka użyta do wykonania akcji. |
| `item` | `item` | nie | Stos trzymany w ręce. |
| `sneaking` | `bool` | nie | Czy według serwera gracz się skrada. |
| `handled` | `bool` | tak | Ustaw true, aby zastąpić zwykłe użycie. Żądany czas odnowienia dotyczy pierwotnego przedmiotu. Przedmiot pozostaje w ręce, chyba że zmieni go `after_use` lub transakcja. |
| `cooldown_ticks` | `i32` | tak | Wartość od 1 do 72000 ustawia czas odnowienia w tickach dla domyślnej grupy stosu, niezależnie od tego, czy wtyczka obsłużyła użycie. Odliczanie zaczyna się w chwili użycia i zastępuje własny czas odnowienia przedmiotu. Wartość 0 nie uruchamia odliczania, a przy zwykłym użyciu przedmiot zachowuje własny czas odnowienia. |
| `after_use` | `item` | tak | Proponowany stos. Wymaga `world_write`. Pusty tag złożony opróżnia rękę. Pusta sekwencja bajtów wycofuje propozycję. Nieprawidłowy stos, brak możliwości jego zapisu, zwiększenie liczby sztuk oraz zmiana identyfikatora przedmiotu lub obowiązującego `use_cooldown` dają `bad_argument`. Po transakcji w tym samym użyciu wynikiem jest `conflict`. Propozycja przepada, jeśli przy wyjściu z funkcji obsługi `handled` ma wartość false. `Observe` widzi propozycję przed jej zastosowaniem. Anulowanie użycia lub zmiana zawartości ręki odrzuca zmianę i czas odnowienia. Opcjonalne. |
| `block` | `block_pos` | nie | Blok w zasięgu, na który gracz patrzy, także za bytem. Dostępne od wersji 1.193. Opcjonalne. |
| `face` | [`enum:Face`](types.md#face) | nie | Ściana, na którą gracz patrzy. Dostępne od wersji 1.193. Opcjonalne. |
| `at` | `vec3` | nie | Miejsce na bloku, na które gracz patrzy, jako pozycja w świecie. Dostępne od wersji 1.193. Opcjonalne. |

## player_crafted

Jedna partia przedmiotów wytworzonych przez gracza. Po zatwierdzeniu całego kliknięcia serwer zgłasza partie w kolejności ich wytworzenia. Odrzucone kliknięcie nie powoduje wysłania powiadomień.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 69 | 1.6 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `recipe` | `str` | nie | ID receptury. |
| `result` | `item` | nie | Zatwierdzony wynik receptury przed przetworzeniem mapy lub zmianami wyrzuconego przedmiotu. |
| `grid` | `nbt` | nie | Stosy wejściowe na początku tej partii. Kluczami są numery slotów liczone od zera, wiersz po wierszu. Puste sloty są pomijane. |
| `width` | `i32` | nie | Szerokość siatki wytwarzania, 2 w ekwipunku lub 3 na stole rzemieślniczym. |
| `batch` | `i32` | nie | Numer partii w ramach tego kliknięcia, liczony od jednego. |
| `batches` | `i32` | nie | Łączna liczba zatwierdzonych partii w ramach tego kliknięcia. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nie | Akcja wywołana kliknięciem. |
| `button` | `i32` | nie | Przycisk myszy lub klawisz paska szybkiego dostępu. |

## player_effect_removed

Efekt zniknął z listy aktywnych efektów połączonego gracza. Host przekazuje zdarzenia w kolejności usuwania efektów na następnej barierze wtyczek. Uaktywnienie ukrytego efektu jest aktualizacją. Ciche resetowanie efektów po śmierci lub rozłączeniu nie wywołuje tego zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 70 | 1.6 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nie | Usunięty efekt statusu. |
| `active_again` | `bool` | nie | Czy w chwili przekazania powiadomienia efekt tego samego typu znów jest aktywny. |

## player_item_wear

Ubytek wytrzymałości po uwzględnieniu zaklęć i napraw z tego samego ticka, np. z zaklęcia Naprawa. W następnym ticku gry serwer grupuje wyniki według graczy i podaje po jednym wpisie na każdy slot, w którym przedmiot się zużył.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 71 | 1.6 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `changes` | `nbt` | nie | Lista znaczników złożonych z polami slot (indeks w menu gracza w zakresie 0-45 lub 46 dla kursora otwartego menu), item (stos przed pierwszą zmianą wytrzymałości tego przedmiotu w danym ticku), max i left (pozostała wytrzymałość, 0 po zniszczeniu). |

## player_equipment_changed

Końcowy stan wyposażenia gracza na barierze wtyczek. Przy pierwszej obserwacji, po odrodzeniu i po przeładowaniu wtyczki powstaje nowa migawka początkowa. Kolejne powiadomienia łączą zmiany, w tym zmiany liczby przedmiotów i ich komponentów. Puste sloty są pomijane.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 72 | 1.7 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który nosi lub trzyma przedmioty. |
| `revision` | `i64` | nie | Dodatni numer obserwacji w ramach tego połączenia. Nowsza wersja zastępuje całą poprzednią migawkę. |
| `initial` | `bool` | nie | Wartość true dla migawki początkowej, nawet gdy wszystkie sloty są puste. |
| `before` | `nbt` | nie | Poprzednie wyposażenie według slotów lub pusty znacznik złożony w przypadku migawki początkowej. |
| `after` | `nbt` | nie | Bieżące stosy pod kluczami mainhand, offhand, feet, legs, chest, head, body i saddle. |
| `unavailable` | `bool` | nie | Wartość true, jeśli dane bieżącego wyposażenia nie mieszczą się w zdarzeniu. Oba znaczniki złożone są wtedy puste. Usuń dotychczasowe premie i zaczekaj na nową migawkę początkową. Opcjonalne. |

## player_action

Zatwierdzona akcja w grze. To zdarzenie służy do obserwacji i nie pozwala anulować akcji. Opcjonalny kontekst dotyczy wyłącznie tej akcji. ID celu jest ważne tylko w danym świecie w chwili wykonania akcji. Nie można go używać jako trwałego uchwytu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 73 | 1.10 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który wykonał akcję. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym wykonano akcję. |
| `action` | `str` | nie | Klucz akcji. Obsługiwane wartości znajdziesz w przewodniku po zdarzeniach. |
| `tick` | `i64` | nie | Tick serwera, w którym wykonano akcję. |
| `x` | `f64` | nie | Współrzędna x gracza. |
| `y` | `f64` | nie | Współrzędna y gracza. |
| `z` | `f64` | nie | Współrzędna z gracza. |
| `target` | `i32` | nie | ID bytu obowiązujące w chwili wykonania akcji. Opcjonalne. |
| `item` | `str` | nie | Klucz przedmiotu powiązanego z akcją w rejestrze przedmiotów. Opcjonalne. |
| `weapon` | `str` | nie | Klucz łuku lub kuszy w rejestrze przedmiotów, o ile go podano. Wskazuje broń, z której wystrzelono pocisk. Opcjonalne. |
| `slot` | `str` | nie | Slot wyposażenia z naprawionym przedmiotem. Opcjonalne. |
| `amount` | `i32` | nie | Liczba punktów wytrzymałości odzyskanych podczas tej naprawy. Opcjonalne. |
| `block` | `block_pos` | nie | Blok docelowy, jeśli akcja go dotyczy. Opcjonalne. |
| `mend_slot` | `i32` | nie | Indeks przedmiotu w ekwipunku w chwili naprawy lub -1 poza ekwipunkiem. Tylko przy `mending`. Opcjonalne. |
| `xp_spent` | `i32` | nie | Doświadczenie zużyte w tym kroku `mending`. Przy darmowej naprawie wynosi zero. Opcjonalne. |
| `xp_left` | `i32` | nie | Doświadczenie pozostałe tuż po tym kroku `mending`, przed następną naprawą lub zdarzeniem uzyskania doświadczenia. Opcjonalne. |
| `xp_source` | `str` | nie | Źródło doświadczenia dla `mending`, czyli `orb` lub `mining`. Opcjonalne. |

## block_placed

Przy użyciu przedmiotu reprezentującego blok udało się postawić główny blok. Zdarzenie podaje stan po wykonaniu funkcji zwrotnych związanych z postawieniem bloku. Aby anulować akcję przed zapisem, użyj block_place.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 74 | 1.10 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który wykonał akcję. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym wykonano akcję. |
| `pos` | `block_pos` | nie | Pozycja, w której postawiono główny blok. |
| `state` | `u32` | nie | Bieżący stan bloku po postawieniu. |
| `against` | `block_pos` | nie | Kliknięty blok. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka użyta do wykonania akcji. |
| `item` | `str` | nie | Klucz pierwotnego przedmiotu w rejestrze. |
| `tick` | `i64` | nie | Tick serwera, w którym wykonano akcję. |

## piston_committed

Tłok zaczął przesuwać bloki. Do zakończenia ruchu w miejscach docelowych mogą znajdować się poruszające się bloki. Przed uruchomieniem urządzenia ponownie sprawdź stan końcowy.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 75 | 1.10 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym wykonano akcję. |
| `pos` | `block_pos` | nie | Tłok. |
| `extending` | `bool` | nie | Czy tłok się wysuwa. |
| `blocks` | `list:block_pos` | nie | Pozycje źródłowe w kolejności przesuwania bloków. |
| `destinations` | `list:block_pos` | nie | Pozycja docelowa dla każdej pozycji źródłowej. |
| `states` | `nbt` | nie | Tablica liczb typu int z identyfikatorami stanów bloków źródłowych nadanymi w czasie działania serwera, w tej samej kolejności. |
| `destroyed` | `list:block_pos` | nie | Pozycje bloków zniszczonych wskutek ruchu. |

## player_attack_entity

Gracz ma własną ręką uderzyć byt w swoim zasięgu. Może to być mob, inny gracz, ramka na przedmiot, obraz, stojak na zbroję, pojazd lub dowolny inny byt, który można uderzyć. Przy ataku zamaszystym i pchnięciu zdarzenie występuje raz dla każdego trafionego bytu. Po anulowaniu stan bytu się nie zmienia. Byt nie otrzymuje obrażeń, nie zostaje odrzucony ani podpalony. Pociski nie wywołują tego zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 76 | 1.11 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Atakowany byt, którym może być też gracz. |
| `aimed` | `bool` | nie | Czy jest to samo trafienie, a nie zamach, który przy okazji dosięga bytu. Pchnięcie włócznią liczy się osobno dla każdego trafionego bytu, tuż przed zadaniem mu obrażeń. Dodano w Calcite 1.193. Opcjonalne. |

## player_boxes_changed

Od poprzedniego ticka zmienił się zestaw oznaczonych obszarów tej wtyczki, w których znajduje się gracz. Chodzi o obszary zdefiniowane za pomocą `world_guards_set`. Gracz mógł się przemieścić pieszo lub pojazdem, teleportować, zmienić świat albo dołączyć do gry. Mogły też zmienić się same obszary. Powiadomienie po ruchu otrzymuje tylko wtyczka, do której należą obszary, najwyżej raz na tick. Opuszczenie serwera przez gracza zgłasza `player_quit` i nie wywołuje powiadomienia o wyjściu z obszarów. Aby uniemożliwić graczowi wyjście lub wejście, zablokuj w obszarze akcję 45 lub 46.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 77 | 1.11 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Bieżący świat gracza, w którym znajdują się obszary, do których wszedł. |
| `change` | `nbt` | nie | Znacznik złożony zawiera dwie tablice `entered` i `left` ze znacznikami obszarów w postaci liczb typu int. Opuszczone obszary mogą należeć do poprzedniego świata gracza. |

## player_experience_gain

Gracz ma otrzymać doświadczenie z kuli lub z wykopania bloku z opcją `instant_xp`, po odliczeniu punktów zużytych przez zaklęcie Naprawa. Po anulowaniu gracz nie dostaje doświadczenia, a kula i tak znika. Polecenia, postępy i wtyczki nie wywołują tego zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 78 | 1.15 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `amount` | `i32` | tak | Liczba punktów doświadczenia, co najmniej 0. |
| `reason` | `str` | nie | Źródłem punktów jest `orb` lub `mining`. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Kula doświadczenia, jeśli punkty z niej pochodzą. Dodano w Calcite 1.193. Opcjonalne. |

## player_level_change

Poziom gracza różni się od ostatniego znanego wtyczkom. Przyczyną może być zdobycie doświadczenia, zaklinanie, użycie kowadła, polecenie, działanie wtyczki lub utrata poziomu po odrodzeniu. Host przekazuje zdarzenie na następnej barierze wtyczek, łącząc zmiany między barierami w jedną. Dołączenie do serwera nie wywołuje tego zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 79 | 1.15 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `old_level` | `i32` | nie | Poprzedni poziom. |
| `new_level` | `i32` | nie | Bieżący poziom. |

## world_state_change

W świecie przestawiono czas, uruchomiono lub zatrzymano zegar albo zmieniła się pogoda, trudność, ustawienie PvP lub zasady pojawiania się mobów. Przyczyna zmiany nie ma znaczenia. Sam upływ czasu nie wywołuje zdarzenia. Na następnej barierze wtyczek host przekazuje zdarzenia w kolejności zmian, po jednym dla każdego zmienionego pola w danym świecie. Zmiany danego pola między barierami łączy w jedną. Zdarzenie `weather_change` pozwala wcześniej zablokować zmianę pogody.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 80 | 1.23 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `what` | [`enum:WorldStateField`](types.md#worldstatefield) | nie | Zmieniona właściwość. |
| `cause` | [`enum:StateCause`](types.md#statecause) | nie | Przyczyna zmiany. Jeśli zmian było kilka, podawana jest przyczyna ostatniej. |
| `before` | `i64` | nie | Poprzednia wartość zgodna z opisem w `what`. |
| `after` | `i64` | nie | Wartość ustawiona w chwili zmiany. Jeśli zegar działa, czas mógł już przesunąć się naprzód. |

## game_rule_change

Reguła gry ma nową wartość. Host przekazuje zdarzenie na następnej barierze wtyczek, w kolejności zmian wspólnej z `world_state_change`. Zmiany między barierami łączy w jedną. Ustawienie bieżącej wartości reguły nie wywołuje zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 81 | 1.23 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `rule` | `str` | nie | ID reguły, np. `minecraft:keep_inventory`. |
| `cause` | [`enum:StateCause`](types.md#statecause) | nie | Przyczyna zmiany. Jeśli zmian było kilka, podawana jest przyczyna ostatniej. |
| `before` | `str` | nie | Poprzednia wartość, czyli `true`, `false` lub liczba całkowita. |
| `after` | `str` | nie | Bieżąca wartość. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, do którego należy ta reguła, utworzony przez wtyczkę. Pole pomijane dla reguły serwera, wspólnej dla pozostałych światów. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |

## player_advancement_awarded

Podaje kryterium, którego spełnienie ukończyło postęp. Zdarzenie następuje przed nagrodami i ogłoszeniami, które mogą się opóźnić. Po odebraniu postępu i ponownym ukończeniu go zdarzenie wystąpi jeszcze raz. Powtórne przyznanie nic nie zmienia. Zdarzenia nie wywołuje ukończenie postępu podczas wywołań live wtyczki, także przez `live_player_grant`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 82 | 1.27 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który ukończył postęp. |
| `advancement` | `str` | nie | Identyfikator postępu w rejestrze, np. `minecraft:story/root`. |
| `criterion` | `str` | nie | Kryterium, którego przyznanie ukończyło postęp. |

## projectile_launch

Zdarzenie następuje, zanim gracz wystrzeli lub rzuci strzałę, rakietę z kuszy, miotaną miksturę, perłę Endu, śnieżkę, kulę lodu, jajko, butelkę doświadczenia, ładunek wiatru lub haczyk wędki. Każdy strzał można anulować osobno. Anulowanie zapobiega pojawieniu się pocisku i działaniu zaklęć uruchamianych w tym momencie. Użycie przedmiotu nadal się liczy, łącznie z jego zużyciem i zużyciem broni. Zmienić można tylko `velocity`. Uchwyt `projectile` nie ma migawki, dopóki byt nie pojawi się w świecie. Haczyk wędki nie ma pola `item`. Rzut trójzębem omija to zdarzenie, a ekwipunek i pocisk zachowują się wtedy jak zwykle. Omijają je też strzały mobów, dozowniki, rakiety użyte z ręki, byty przywołane, przeniesione i wczytane.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 83 | 1.27 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz wystrzeliwujący pocisk. |
| `projectile` | [`handle:entity`](README.md#handles) | nie | Pocisk, który za chwilę zostanie wystrzelony. Otrzymuje uchwyt, zanim pojawi się w świecie. |
| `shooter` | [`handle:entity`](README.md#handles) | nie | Uchwyt bytu gracza wystrzeliwującego pocisk. |
| `item` | `str` | nie | Identyfikator w rejestrze przedmiotu będącego pociskiem lub stosu, z którego pocisk powstał, np. `minecraft:arrow`. Brak w przypadku haczyka wędki. Opcjonalne. |
| `pos` | `vec3` | nie | Miejsce wystrzelenia, w blokach. |
| `velocity` | `vec3` | tak | Prędkość początkowa w blokach na tick. Każda zmieniona składowa musi być skończoną liczbą od -10 do 10 włącznie. |
| `fishing_max_distance` | `f64` | tak | Tylko przy zarzucaniu wędki. Jak daleko od właściciela może być haczyk, w blokach, początkowo 32. Handler może ustawić wartość powyżej 0 i do 512 i nie może jej usunąć. Opcjonalne. |

## recipe_book_place

Gracz wybrał recepturę w księdze receptur i serwer zaraz przeniesie jego przedmioty do otwartej siatki wytwarzania lub otwartego pieca. Zdarzenie występuje także wtedy, gdy graczowi brakuje przedmiotów i księga pokazałaby tylko, których. Po anulowaniu nic nie zostaje przeniesione. Nie towarzyszy mu `inventory_click`. Występuje też przy `crafting_transfer`, gdy gracz ma przedmioty i tworzą one recepturę.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 84 | 1.30 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `inventory` | [`handle:inventory`](README.md#handles) | nie | Otwarty ekwipunek. |
| `recipe` | `str` | nie | ID receptury. |
| `all` | `bool` | nie | Określa, czy gracz kliknięciem z Shiftem zażądał tylu, ile się zmieści. |

## player_attack_block

Gracz kliknął blok lewym przyciskiem myszy. Zaczyna go kopać albo niszczy go od razu, w trybie kreatywnym lub gdy blok pęka od jednego uderzenia. Zdarzenie występuje, zanim cokolwiek stanie się z blokiem, czyli zanim zagra blok dźwiękowy, zaświeci się złoże redstone lub zadziałają efekty uderzenia narzędziem, a także przed `player_break_check`. Anulowanie pozostawia blok bez zmian i przerywa kopanie, więc dalsze trzymanie przycisku też go nie zniszczy. Gracz ponownie otrzymuje blok i jego dane, np. tekst tabliczki. Zdarzenie nie występuje dla bloku poza zasięgiem, w chronionym obszarze odrodzenia lub za granicą świata, dla bloku, którego zniszczenia zabrania obszar ochrony, dla bloku ukrytego przed graczem ani wtedy, gdy tryb przygodowy nie pozwala go zniszczyć.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 85 | 1.41 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym jest gracz. |
| `pos` | `block_pos` | nie | Blok. |
| `face` | [`enum:Face`](types.md#face) | nie | Kliknięta ściana bloku. |
| `state` | `u32` | nie | ID stanu bloku nadane w czasie działania serwera. |
| `item` | `item` | nie | Przedmiot w głównej ręce. Pole pomijane, gdy ręka jest pusta. Opcjonalne. |

## projectile_prepare

Wywoływane raz przed załadowaniem kuszy, oddaniem salwy, rzutem przedmiotem, zarzuceniem wędki, rzuceniem oka Endera lub użyciem rakiety przez gracza. Anulowanie zachowuje amunicję, ładunek i wytrzymałość. Ładowanie i strzał to osobne czynności. Zwijanie żyłki i użycie Torpedy nie wywołują zdarzenia. Pominięcie pytania także blokuje użycie. Oko Endera pyta przed rozpoczęciem szukania twierdzy.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 86 | 1.59 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz używający przedmiotu. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Użyta ręka. |
| `item` | `item` | nie | Cały stos w ręce przed użyciem, wraz ze wszystkimi załadowanymi pociskami. |
| `ammo` | `item` | nie | Wybrany stos amunicji przed pobraniem lub pierwszy załadowany pocisk przy strzale z kuszy. Pole pomijane bez osobnej amunicji. Opcjonalne. |
| `phase` | [`enum:ProjectilePhase`](types.md#projectilephase) | nie | Czy gracz ładuje broń, czy strzela. |
| `power` | `f32` | nie | Siła strzału z łuku od 0,1 do 1. Brak dla innych przedmiotów. Opcjonalne. |

## projectile_fired

Wywoływane raz na każdy pocisk gracza przyjęty przez świat, w tym rzucone trójzęby, rakiety odpalone ręcznie i oczy Endera. Anulowany strzał i odmowa utworzenia pocisku nie wywołują zdarzenia. Następuje przed efektami zaklęć przy tworzeniu pocisku. Gdy gracz wyczerpie budżet lub zdarzenie jest zbyt duże, serwer może pominąć powiadomienie. Nie licz w ten sposób amunicji.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 87 | 1.59 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz używający przedmiotu. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Użyta ręka. |
| `item` | `item` | nie | Cały stos w ręce przed użyciem, wraz ze wszystkimi załadowanymi pociskami. |
| `ammo` | `item` | nie | Dokładna strzała lub rakieta wystrzelona z broni. Pole pomijane bez osobnej amunicji. Opcjonalne. |
| `projectile` | [`handle:entity`](README.md#handles) | nie | Przyjęty pocisk. Użyj tego uchwytu do rozpoznania go w `projectile_hit`. |
| `shot` | `i64` | nie | Dodatni numer strzału w ramach bieżącego połączenia gracza. Wszystkie pociski w salwie mają ten sam numer. |
| `index` | `i32` | nie | Pozycja w salwie liczona od 0, zawsze 0 dla pojedynczego strzału. Anulowane, odrzucone lub pominięte pociski pozostawiają luki. |

## item_damage

Przedmiot używany lub noszony przez gracza zaraz straci wytrzymałość. Anulowanie chroni przedmiot i pozwala dokończyć czynność.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 88 | 1.60 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | nie | Stos przed zmianą. |
| `slot` | `i32` | nie | Pierwotne miejsce w ekwipunku lub -1 dla przedmiotu na kursorze albo poza ekwipunkiem. |
| `amount` | `i32` | tak | Ubytek wytrzymałości po uwzględnieniu zaklęć. Ustaw zero, aby mu zapobiec. |
| `asked` | `i32` | nie | Koszt wytrzymałości przed uwzględnieniem zaklęć. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt używający lub noszący przedmiot. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajduje się byt. |
| `equipment` | `str` | nie | Miejsce wyposażenia, na przykład mainhand lub chest. |
| `left` | `i32` | nie | Pozostała wytrzymałość przed zmianą. |
| `max` | `i32` | nie | Maksymalna wytrzymałość. |
| `can_break` | `bool` | nie | Czy przy tym użyciu przedmiot może się zniszczyć. |

## mob_item_damage

Ekwipunek stworzenia zaraz straci wytrzymałość. Anulowanie zapobiega zużyciu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 89 | 1.60 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt używający lub noszący przedmiot. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajduje się byt. |
| `equipment` | `str` | nie | Miejsce wyposażenia, na przykład mainhand lub chest. |
| `item` | `item` | nie | Stos przed zmianą. |
| `amount` | `i32` | tak | Ubytek wytrzymałości po uwzględnieniu zaklęć. Ustaw zero, aby mu zapobiec. |
| `asked` | `i32` | nie | Koszt wytrzymałości przed uwzględnieniem zaklęć. |
| `left` | `i32` | nie | Pozostała wytrzymałość przed zmianą. |
| `max` | `i32` | nie | Maksymalna wytrzymałość. |

## item_mend

Doświadczenie ma naprawić przedmiot. Anulowanie pozostawia go bez zmian i przekazuje graczowi pozostałe doświadczenie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 90 | 1.60 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | nie | Stos przed zmianą. |
| `slot` | `i32` | nie | Pierwotne miejsce w ekwipunku lub -1 dla przedmiotu na kursorze albo poza ekwipunkiem. |
| `orb` | [`handle:entity`](README.md#handles) | nie | Kula doświadczenia. Pole pomijane przy doświadczeniu z wydobycia. Opcjonalne. |
| `points` | `i32` | nie | Liczba dostępnych punktów doświadczenia. |
| `amount` | `i32` | tak | Przywracana wytrzymałość. Może przekroczyć worth do wysokości uszkodzenia przedmiotu. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajduje się byt. |
| `equipment` | `str` | nie | Miejsce wyposażenia, na przykład mainhand lub chest. |
| `target` | `i32` | tak | Miejsce przedmiotu do naprawy. Ustaw indeks w ekwipunku od 0 do 40. |
| `worth` | `i32` | nie | Liczba punktów wytrzymałości, które można przywrócić dostępnym doświadczeniem. |
| `left` | `i32` | tak | Zachowane doświadczenie od zera do points. Zwykły koszt jest zaokrąglany w dół i może wynosić zero. Opcjonalne. |

## anvil_prepare

Kowadło ustala wynik po zmianie któregoś stosu lub nazwy. Zdarzenie nie zachodzi, gdy pierwsze pole jest puste. Procedury obsługi ustalają wyświetlany wynik oraz koszt. Anulowanie pozostawia puste pole wyniku. Odbiór opróżnia pierwsze pole, zużywa `materials` przedmiotów z drugiego i `cost` poziomów oraz może uszkodzić kowadło. W trybie kreatywnym nie obowiązują koszt poziomów ani `limit`. Jeżeli stosy nie mieszczą się w zdarzeniu, serwer zapisuje ostrzeżenie w dzienniku i stosuje zwykły wynik gry.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 91 | 1.61 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Kowadło, wartość pomijana przy otwieraniu bez bloku. Opcjonalne. |
| `first` | `item` | nie | Stos w pierwszym polu. |
| `second` | `item` | nie | Stos w drugim polu, pomijany, gdy jest pusty. Opcjonalne. |
| `name` | `str` | nie | Wpisana nazwa do 50 znaków lub pusty ciąg. Klient wysyła nazwę po każdym naciśnięciu klawisza. |
| `result` | `item` | tak | Wynik, nawet jeśli jest za drogi. Pomijany, gdy go nie ma. Można ustawić własny wynik. Opcjonalne. |
| `cost` | `i32` | tak | Koszt w poziomach od 0 do 32767. Wartość 0 oznacza brak opłaty. |
| `materials` | `i32` | tak | Liczba zużywanych przedmiotów z drugiego stosu, najwyżej tyle, ile zawiera stos. |
| `limit` | `i32` | tak | Próg zbyt wysokiego kosztu, domyślnie 40, co najmniej 1. Sama zmiana nazwy jest zawsze możliwa. Klient od 40 poziomów wyświetla „Zbyt drogie!”, nawet gdy wolno odebrać wynik. |
| `uncapped` | `item` | nie | Wynik bez ograniczenia poziomów zaklęć, pomijany, gdy nic się nie zmienia. Opcjonalne. |
| `uncapped_cost` | `i32` | nie | Koszt wyniku `uncapped`. Może przekroczyć 32767. Procedura może ustawić `cost` najwyżej na 32767. Opcjonalne. |

## grindstone_prepare

Kamień szlifierski ustala wynik po zmianie jednego ze stosów. Zdarzenie nie zachodzi, gdy oba pola są puste. Procedury obsługi ustalają wynik, który gracz widzi i może odebrać. Anulowanie pozostawia puste pole wyniku. Odbiór opróżnia oba pola wejściowe. Oba pola wejściowe nadal przyjmują tylko przedmioty dozwolone przez grę, czyli takie, które mogą się zużywać lub mają zaklęcia. Jeżeli stosy nie mieszczą się w zdarzeniu, serwer zapisuje ostrzeżenie w dzienniku i stosuje zwykły wynik gry.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 92 | 1.61 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Kamień szlifierski, wartość pomijana przy otwieraniu bez bloku. Opcjonalne. |
| `first` | `item` | nie | Stos w górnym polu, pomijany, gdy jest pusty. Opcjonalne. |
| `second` | `item` | nie | Stos w dolnym polu, pomijany, gdy jest pusty. Opcjonalne. |
| `result` | `item` | tak | Wynik, pomijany, gdy go nie ma. Można ustawić własny wynik. Opcjonalne. |
| `xp_min` | `i32` | tak | Najmniejsza liczba punktów doświadczenia, od 0 do 1000000. |
| `xp_max` | `i32` | tak | Największa liczba punktów doświadczenia, od 0 do 1000000. Przy odbiorze liczba jest losowana pomiędzy obiema granicami. Wartości poniżej `xp_min` są traktowane jak `xp_min`. |

## enchanting_prepare

Stół do zaklinania oblicza oferty dla włożonego przedmiotu. Przy pustym polu zdarzenie nie zachodzi. Procedury obsługi ustalają wyświetlane oferty i działanie przycisków. Po anulowaniu nie ma ofert. Ziarno się nie zmienia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 93 | 1.61 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Stół, wartość pomijana przy otwieraniu bez bloku. Opcjonalne. |
| `item` | `item` | nie | Przedmiot. |
| `enchantable` | `bool` | nie | Czy przedmiot można normalnie zakląć przy stole. Procedura może dodać oferty również dla innych przedmiotów. |
| `shelves` | `i32` | nie | Liczba biblioteczek w zasięgu stołu, od 0 do 32. Gra uwzględnia najwyżej 15. |
| `lapis` | `i32` | nie | Lazuryt w stole. |
| `seed` | `i32` | nie | Ziarno użyte do utworzenia ofert. |
| `offers` | `list:nbt` | tak | Trzy oferty od góry do dołu. Każda zawiera `required_level`, czyli wymagany poziom od 0 do 32767 (0 oznacza brak oferty), `enchantments`, czyli poziomy od 1 do 255 według identyfikatorów, oraz wskazówkę `clue` i `clue_level`. Bez `clue` serwer wybiera jedno z przyznawanych zaklęć, a pusty ciąg ukrywa wskazówkę. Oferty zużywają odpowiednio 1, 2 lub 3 poziomy i tyle samo lazurytu. Zmiana zaklęć aktualizuje wskazówkę, chyba że zmieniono ją równocześnie. |

## enchanting_apply

Gracz zamierza zakląć przedmiot przy stole do zaklinania. Poza trybem kreatywnym ma wymagany poziom i lazuryt. Anulowanie niczego nie zużywa, a oferty i ziarno pozostają bez zmian. Zdarzenie nie zachodzi, jeśli oferta nie daje żadnego zaklęcia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 94 | 1.61 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Stół, wartość pomijana przy otwieraniu bez bloku. Opcjonalne. |
| `button` | `i32` | nie | Numer oferty, od 0 do 2 od góry do dołu. |
| `item` | `item` | tak | Przedmiot przed zaklęciem. Można go zastąpić innym. Książka staje się potem zaklętą książką. |
| `enchantments` | `nbt` | tak | Zaklęcia według identyfikatorów, z poziomami od 1 do 255. Wyższy poziom już obecnego zaklęcia pozostaje. Pusty znacznik złożony nic nie dodaje, pozostałe skutki nadal obowiązują. |
| `clue` | `str` | nie | Zaklęcie pokazane graczowi, pomijane przy braku wskazówki. Opcjonalne. |
| `clue_level` | `i32` | nie | Poziom `clue`. Opcjonalne. |
| `required_level` | `i32` | nie | Poziom wymagany przez ofertę. |
| `levels` | `i32` | tak | Zużywane poziomy, domyślnie od 1 do 3, co najmniej 0. Gracz w trybie kreatywnym także je traci. Jeśli inny gracz ma za mało poziomów, nic się nie dzieje. |
| `lapis` | `i32` | tak | Zużywany lazuryt, domyślnie od 1 do 3, co najmniej 0. Tryb kreatywny nie zużywa lazurytu. Jeśli w pozostałych trybach zapas jest za mały, nic się nie dzieje. |

## smithing_prepare

Stół kowalski ma wynik dla obecnych składników. Procedury obsługi mogą zmienić wynik i zużycie szablonów oraz dodatków. Odebranie wyniku zawsze zużywa jeden przedmiot bazowy. Anulowanie pozostawia puste pole wyniku. Każdy kolejny wynik wymaga osobnej decyzji, również przy stosach składników. Jeżeli stosy nie mieszczą się w zdarzeniu, serwer zapisuje ostrzeżenie w dzienniku i stosuje zwykły wynik gry.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 95 | 1.61 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Stół, wartość pomijana przy otwieraniu bez bloku. Opcjonalne. |
| `recipe` | `str` | nie | Identyfikator pasującej receptury, jeśli istnieje. Obecnie zdarzenie zachodzi tylko wtedy, gdy receptura pasuje. Opcjonalne. |
| `template` | `item` | nie | Stos szablonów, pomijany, gdy jest pusty. Opcjonalne. |
| `base` | `item` | nie | Stos przedmiotów bazowych. |
| `addition` | `item` | nie | Stos dodatków, pomijany, gdy jest pusty. Opcjonalne. |
| `result` | `item` | tak | Wynik, który otrzyma gracz. Pole jest pomijane, jeśli nie ma wyniku. Ustaw pustą sekwencję bajtów, aby go usunąć. Opcjonalne. |
| `template_cost` | `i32` | tak | Liczba zużywanych szablonów, od zera do liczby w polu. |
| `addition_cost` | `i32` | tak | Liczba zużywanych dodatków, od zera do liczby w polu. |

## projectile_enter_liquid

Pocisk wpadł do wody lub lawy. Zdarzenie występuje za każdym razem, gdy pocisk znajdzie się w cieczy po przebyciu odcinka poza nią, także w blokach wypełnionych wodą. Nie występuje, gdy pocisk zaczyna ruch w cieczy lub w niej pozostaje. Serwer sprawdza do 256 bloków na odcinek ruchu. Zdarzenia nie można anulować.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 96 | 1.71 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | nie | Pocisk. Powiąż go ze zdarzeniem `projectile_fired`, aby ustalić, z jakiego przedmiotu został wystrzelony. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajduje się pocisk. |
| `pos` | `block_pos` | nie | Pierwszy blok tego ciągłego odcinka cieczy. |
| `fluid` | `str` | nie | `minecraft:water` lub `minecraft:lava`. |
| `shooter` | [`handle:entity`](README.md#handles) | nie | Żywy byt będący właścicielem pocisku, jeśli jest dostępny w tym świecie. Opcjonalne. |

## jukebox_playlist_advance

Szafa grająca zaraz wymieni płytę z pojemnikiem nad nią. Anulowanie pozostawia oba stosy na miejscu. Wskaźnik zostaje na wybranym slocie. Jeśli stara płyta miała zagrać ponownie, zagra. Pusta szafa może spróbować ponownie w następnym ticku.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 97 | 1.73 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Szafa grająca. |
| `playlist` | `block_pos` | nie | Pojemnik nad nią. |
| `inventory` | [`handle:inventory`](README.md#handles) | nie | Migawka listy odtwarzania tylko do odczytu, ważna jedynie w tej procedurze. W przypadku podwójnej skrzyni tylko połowa nad szafą. |
| `slot` | `i32` | nie | Wybrany slot listy odtwarzania, liczony od zera. |
| `next_disc` | `item` | nie | Płyta w tym slocie. |
| `current_disc` | `item` | nie | Płyta w szafie. Pole pomijane, gdy szafa jest pusta. Opcjonalne. |

## experience_orb_rules

Określa zasady łączenia i zbierania kul doświadczenia we wszystkich światach w tym takcie. Każdy takt zaczyna się od ustawień gry Vanilla.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 98 | 1.75 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `merge_distance` | `f64` | tak | Na ile bloków poza każdy bok swojej obwiedni kula szuka innych do połączenia, od 0 do 8. Domyślnie 0,5. |
| `combine_values` | `bool` | tak | Czy kule o dowolnych wartościach łączą się w jedną o wartości równej sumie, do 32 767 punktów doświadczenia. Domyślnie false: łączą się tylko te kule, co w Vanilla. |
| `pickup_limit` | `i32` | tak | Ile kul gracz zbiera naraz, od 1 do 1024. Domyślnie 1. Przy opóźnieniu 0 mogą pochodzić z wielu stosów, w przeciwnym razie tylko z pierwszego. |
| `pickup_delay` | `i32` | tak | Liczba ticków do następnego zebrania, od 0 do 20. Domyślnie 2. |

## player_client_tick_end

Serwer przetwarza pakiet `client_tick_end`, zanim wyzeruje flagi ruchu gracza. W trakcie jednego ticku serwera klient może wysłać kilka takich pakietów albo nie wysłać żadnego.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 99 | 1.76 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |

## player_sign_command

Występuje przed każdym poleceniem po klikniętej stronie tabliczki, jeśli może ona wykonywać polecenia. Anulowanie zatrzymuje to polecenie i pozostałe działania przypisane do kliknięcia. Tylko wtyczka z uprawnieniem `console` może zmienić polecenie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 100 | 1.76 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który kliknął tabliczkę. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajduje się tabliczka. |
| `pos` | `block_pos` | nie | Położenie bloku tabliczki. |
| `front` | `bool` | nie | Prawda dla przedniej strony tabliczki, fałsz dla tylnej. |
| `command` | `str` | tak | Polecenie po usunięciu jednego początkowego znaku `/`, jeśli występuje. |

## player_natural_spawning

Wywoływane najwyżej raz na tick dla każdego gracza poza trybem widza, przed naturalnym pojawianiem się mobów i tylko wtedy, gdy któryś rodzaj mobów jest poniżej swojego limitu. Serwer nie pyta o gracza, który się rozłącza, i liczy go z domyślnym promieniem. Anulowanie pomija udział tego gracza w bieżącym ticku. Inny gracz może nadal dopuścić ten sam chunk.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 101 | 1.82 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, także w trybie kreatywnym. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat gracza. |
| `radius` | `i32` | tak | Promień w chunkach, początkowo 8. Dozwolone są liczby całkowite od 0 do 8. Przy 0 gracz nie dodaje żadnych chunków. Grupa może zacząć się pojawiać tylko w dozwolonym chunku, którego środek leży w poziomie w odległości mniejszej niż 16 razy promień w blokach. |

## fishing_hook_state

Haczyk za chwilę zmieni stan. Zmiany nie można anulować. Zarzucenie wędki ani usunięcie haczyka nie wywołuje powiadomienia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 102 | 1.87 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | nie | Haczyk wędki. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym jest haczyk. |
| `before` | [`enum:FishingHookState`](types.md#fishinghookstate) | nie | Obecny stan. |
| `after` | [`enum:FishingHookState`](types.md#fishinghookstate) | nie | Następny stan. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz łowiący ryby, jeśli nadal jest w tym świecie. Opcjonalne. |

## entity_land

Gracz lub żywa istota spadła na blok. Anuluj, aby pominąć reakcję bloku na upadek i obrażenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 103 | 1.88 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Istota, która wylądowała. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok pod istotą. |
| `state` | `u32` | nie | Identyfikator stanu bloku w czasie działania. |
| `distance` | `f64` | tak | Wysokość upadku w blokach, skończona i nieujemna. |

## player_teleport_result

Wynik trafia tylko do instancji wtyczki, która wywołała `player_teleport_request`. Wymaga `world_write`. Miejsce docelowe jest podane tylko po udanej teleportacji.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 104 | 1.89 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `request` | `i64` | nie | Numer zwrócony przez wywołanie. |
| `reason` | `str` | nie | `moved` po udanej teleportacji, `unavailable`, gdy gracz wyszedł, nie żyje lub się odradza albo brakuje świata, `unloaded` przy braku chunków lub `denied` w razie odmowy. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat po teleportacji. Opcjonalne. |
| `position` | `vec3` | nie | Położenie stóp po przekierowaniach. Opcjonalne. |
| `yaw` | `f32` | nie | Końcowy kąt obrotu w poziomie w stopniach. Opcjonalne. |
| `pitch` | `f32` | nie | Końcowy kąt nachylenia w stopniach. Opcjonalne. |

## phantom_spawn

Serwer znalazł miejsce dla grupy fantomów wywołanej bezsennością. Przed utworzeniem grupy pyta o każdego fantoma z osobna. Anulowanie pomija jednego z nich. Każdy utworzony fantom nadal wywołuje entity_spawn.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 105 | 1.91 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, którego brak snu wywołał pojawienie się grupy. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Proponowany blok wspólny dla całej grupy. |
| `index` | `i32` | nie | Pozycja w pierwotnej grupie, liczona od zera. |
| `count` | `i32` | nie | Liczba fantomów wylosowana przed anulowaniem poszczególnych prób. |
| `abort_group` | `bool` | tak | Ustaw true i anuluj, aby pominąć resztę grupy tego gracza. Domyślną wartością jest false. Pozostali gracze zachowują swoją kolej. |

## entity_effect_tick

Aktywny efekt ma zaraz zadziałać. Anulowanie pomija tylko to działanie. Czas nadal upływa.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 106 | 1.95 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Gracz, mob lub stojak na zbroję objęty efektem. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nie | Aktywny efekt statusu. |
| `duration` | `i32` | nie | Liczba pozostałych ticków przed tym działaniem lub -1 dla efektu bez limitu czasu. |
| `amplifier` | `i32` | nie | Poziom efektu pomniejszony o jeden. |
| `flags` | `u32` | nie | Dodaj 1 dla efektu otoczenia, 2 dla cząsteczek i 4 dla ikony. |
| `player` | [`handle:player`](README.md#handles) | nie | Pole występuje tylko wtedy, gdy efekt działa na gracza. Opcjonalne. |

## fishing_hook_progress

Ryba zaczęła się zbliżać, chwyciła przynętę lub uciekła. Tego powiadomienia nie można anulować.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 107 | 1.109 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | nie | Haczyk wędki. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym jest haczyk. |
| `phase` | [`enum:FishingHookProgress`](types.md#fishinghookprogress) | nie | Co właśnie stało się przy haczyku. |
| `ticks` | `i32` | nie | Nowa wartość licznika zbliżania się ryby lub brania, a po utracie ryby zero. Deszcz i zadaszenie wpływają na tempo zbliżania się ryby. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz łowiący ryby, jeśli nadal jest w tym świecie. Opcjonalne. |

## player_block_contact

Gracz dotyka jednego z wbudowanych bloków wymienionych w przewodniku po zdarzeniach, na przykład ognia lub pajęczyny. Późniejsze wersje mogą dodać kolejne. Anulowanie pomija tylko reakcję tego bloku na ten kontakt. Ten sam blok może zapytać ponownie w następnym ticku.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 108 | 1.116 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok dotknięty przez gracza. |
| `state` | `u32` | nie | Identyfikator stanu bloku w czasie działania. |

## player_spin_contact

Tuż przed uderzeniem gracza, moba lub stojaka na zbroję przez obracającego się gracza. Anulowanie pomija ten cel. W tym samym ticku można trafić następny. Dozwolone trafienie jak zwykle kończy obrót i odwraca ruch gracza. Klient może nadal przewidzieć odbicie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 109 | 1.117 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Atakowany byt, którym może być też gracz. |

## thrown_egg_hatch

Rzucone jajko w coś trafiło. Po anulowaniu nic się z niego nie wykluje. Nie obejmuje jaj, które wykluwają się jako bloki, na przykład żółwich.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 110 | 1.127 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | nie | Jajko w chwili uderzenia. Jego stan można odczytać podczas tego wywołania. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym doszło do uderzenia. |
| `item` | `item` | nie | Stos przedmiotów przenoszony przez jajko. |
| `shooter` | [`handle:entity`](README.md#handles) | nie | Żywa istota, która rzuciła jajkiem, jeśli nadal jest dostępna w tym świecie. Opcjonalne. |
| `rolled` | `i32` | nie | Ile kurczaków wylosowało jajko, od 0 do 4. Zmiana `count` na to nie wpływa. |
| `count` | `i32` | tak | Ile mobów serwer spróbuje wykluć, od 0 do 4. Zmiana wymaga `world_write`. |
| `kind` | [`handle:registry_entry`](README.md#handles) | tak | Typ moba, którego można przywołać, początkowo `minecraft:chicken`. Zmiana wymaga `world_write`. |

## entity_construct

Z gotowego wzoru ma powstać golem lub wither. Anulowanie pozostawia wzór bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 111 | 1.131 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Proponowany byt. Jego stan można odczytać podczas tego wywołania. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat zawierający wzór. |
| `blocks` | `list:block_pos` | nie | Pozycje wzoru w kolejności usuwania, w tym miejsca, w których musi być powietrze. |
| `states` | `nbt` | nie | Tablica liczb całkowitych z identyfikatorami stanów bloków w czasie działania, w kolejności `blocks`. |

## sulfur_cube_swallow

Kostka siarki przyjęła blok z ręki gracza. Anulowanie pozostawia oba stosy na miejscu. Zmiana proponowanego przedmiotu wymaga `world_write` i pozostawia stos gracza bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 112 | 1.133 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Kostka siarki. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka użyta do wykonania akcji. |
| `old` | `item` | nie | Blok, który kostka by wypluła, jeśli go ma. Opcjonalne. |
| `item` | `item` | tak | Jeden blok do połknięcia. Ostateczny blok musi nadawać się do połknięcia i być innego typu od poprzedniego. |

## sulfur_launch

Gejzer silnej siarki nadał bytowi prędkość skierowaną w górę. Zdarzenie zgłasza każdy nadany impuls, także w przypadku graczy. Filtr wybiera wyrzucony byt. Wywołanie jest pomijane, jeśli wtyczkom nie został już czas w tym ticku.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 113 | 1.133 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok silnej siarki. |
| `source` | `block_pos` | nie | Miejsce, w którym gejzer wytryskuje ponad wodę. |
| `velocity` | `vec3` | nie | Prędkość dodana przez impuls w blokach na tick. |
| `motion` | `vec3` | nie | Prędkość tuż po impulsie w blokach na tick. |

## dragon_cloud

Smoczy oddech lub smocza kula ognia zaraz utworzy chmurę. Anulowanie zapobiega powstaniu chmury, a w przypadku kuli także efektowi cząsteczkowemu przy trafieniu. Późniejsze zdarzenie `entity_spawn` nadal może odrzucić chmurę.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 114 | 1.133 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Chmura przed utworzeniem. Odczytaj jej środek za pomocą `entity_snapshot`. |
| `source` | [`handle:entity`](README.md#handles) | nie | Smok lub kula ognia. Nawet jeśli kula już zniknęła, można ją dopasować do pola `projectile` w zdarzeniu `projectile_hit`. |
| `cause` | `str` | nie | `breath` oznacza oddech siedzącego smoka, a `fireball` trafienie kulą ognia. |
| `radius` | `f32` | nie | Początkowy promień w blokach. |
| `wait_ticks` | `i32` | nie | Liczba ticków, po której chmura zacznie nakładać efekty. |
| `duration` | `i32` | nie | Liczba ticków działania po odczekaniu, o ile chmura nie zniknie wcześniej. |
| `targets` | [`list:handle:entity`](README.md#handles) | nie | Dla kuli ognia do 1024 kandydatów do wyznaczenia środka w kolejności wyszukiwania. Lista może być pusta. Obecność na niej nie oznacza trafienia. Opcjonalne. |
| `more` | `bool` | nie | Dla kuli ognia wartość prawdziwa, gdy pominięto któregoś z kandydatów. Opcjonalne. |

## player_change_server

Gracz ma zostać przeniesiony na inny serwer sieci za pomocą `player_change_server`. Po anulowaniu pozostaje tutaj. Zdarzenie nie jest wywoływane, gdy sieć odsyła gracza na serwer wejściowy, na przykład po wyrzuceniu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 115 | 1.136 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `server` | `str` | tak | ID drugiego serwera. Jeśli nie jest to inny serwer sieci, zostaje poprzednia wartość. |

## mob_block_contact

Mob dotknął bloku, który może na niego zadziałać. Anuluj zdarzenie, aby tym razem pominąć działanie tego bloku. Pozostałe bloki i płyny nadal działają. Filtr wybiera moba.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 116 | 1.139 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mob. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok, którego dotknął mob. |
| `state` | `u32` | nie | Identyfikator stanu bloku odczytany w chwili kontaktu. |

## structure_placed

Polecenie `/place structure` zakończyło umieszczanie struktury we wszystkich chunkach bez błędów. Zdarzenie występuje raz w regionie podanej pozycji. Nie obejmuje naturalnego generowania ani innych poleceń umieszczania.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 117 | 1.141 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym wykonano polecenie. |
| `structure` | `str` | nie | Identyfikator struktury z przestrzenią nazw. |
| `pos` | `block_pos` | nie | Podana pozycja bloku. |
| `min` | `block_pos` | nie | Najmniejsze współrzędne części po umieszczeniu, włącznie. |
| `max` | `block_pos` | nie | Największe współrzędne części po umieszczeniu, włącznie. |
| `piece_count` | `i32` | nie | Liczba części w końcowym początku struktury. |

## plugin_broadcast

Wiadomość systemowa wtyczki czeka na wysłanie przy barierze. Wymaga `broadcast_filter`. Anulowanie zatrzymuje wysyłkę do graczy i konsoli.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 118 | 1.146 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `plugin` | `str` | nie | Identyfikator wtyczki, która wysłała ogłoszenie. Wtyczka otrzymuje też własne ogłoszenia. |
| `message` | `text` | tak | Komponent tekstowy do wysłania. |
| `permission` | `str` | nie | Pierwotny węzeł uprawnień lub pusty ciąg dla wszystkich. |
| `players` | [`list:handle:player`](README.md#handles) | nie | Uprawnieni gracze online w kolejności dołączenia. Żadna procedura obsługi nie może dodać gracza. |
| `excluded_recipients` | [`list:handle:player`](README.md#handles) | tak | Pomiń tych graczy. Nowa lista zastępuje poprzednie wykluczenia. Nieznane lub powtórzone uchwyty nie mają wpływu. Opcjonalne. |
| `console` | `bool` | tak | Czy konsola otrzyma kopię. Początkowo prawda. |

## service_change

Inna wtyczka zaczęła lub przestała udostępniać usługę. Wymaga `events` i `messaging`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 119 | 1.149 | global | nie | `services` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `plugin` | `str` | nie | Identyfikator wtyczki udostępniającej usługę. |
| `name` | `str` | nie | Publiczna nazwa usługi bez przedrostka `live:`. |
| `version` | `str` | nie | Udostępniana wersja bez metadanych kompilacji. |
| `reason` | `str` | nie | `export` oznacza rejestrację usługi. Powiadomienia `reload`, `unload`, `faults` i `budget` oznaczają jej wyrejestrowanie. |

## terrain_result

Wysyła wyniki do instancji wtyczki, która o nie poprosiła. Każdy wiersz opisuje wcześniejszą kontrolę. Przed użyciem sprawdź chunk ponownie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 120 | 1.154 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `request` | `i64` | nie | Dodatni numer zwrócony przez `terrain_request_batch`. |
| `world` | [`handle:world`](README.md#handles) | nie | Żądany świat. Jego uchwyt mógł wygasnąć. |
| `chunks` | `nbt` | nie | W kolejności żądania, z powtórzeniami. Każdy znacznik złożony zawiera współrzędne chunka `x` i `z`, `tick` serwera oraz `status` o wartości `ready`, `expired` lub `closed`. `tick` to czas sprawdzenia, taki jaki podaje `server_tick`. Późniejsze wersje mogą dodać kolejne stany. |

## player_profile_result

Wynik dla instancji wtyczki, która wysłała zapytanie. Wymaga `net_http`. Przeładowanie lub wyłączenie wtyczki kończy dostarczanie wyników. Trwające wywołania usług zajmują miejsca do chwili odebrania odpowiedzi przez serwer.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 121 | 1.160 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `request` | `i64` | nie | Dodatni numer zwrócony przez zapytanie. Jeśli polecenie odpowie błędem, serwer odrzuci zapytania dodane przez nie do kolejki. |
| `cached` | `bool` | nie | Trafienie we wspólnej pamięci podręcznej profili o ograniczonej pojemności. Dotyczy też zapisanych odpowiedzi negatywnych. |
| `status` | `i32` | nie | `ok` po znalezieniu profilu, `not_found`, gdy żadne konto nie pasuje lub zapytanie tylko do pamięci podręcznej nic nie znalazło, `io_error`, gdy usługi kont zawiodły lub mają przerwę po błędach, `budget_exceeded` przy zbyt dużym profilu. |
| `profile` | `nbt` | nie | UUID, nazwa i właściwości z opcjonalnymi podpisami. Serwer może grupować właściwości według nazwy podczas tworzenia zdarzenia. Opcjonalne. |

## portal_exit

Zdarzenie występuje raz dla bytu przechodzącego przez portal, gdy znane są już miejsce lądowania i prędkość, po `portal_use` i zmianach w `player_teleport`. Filtr wybiera ten byt. Podróż może się jeszcze nie udać. Ustawienie lub usunięcie `velocity` wymaga `world_write`. Tego zdarzenia nie można anulować. Aby zatrzymać podróż, anuluj `portal_use`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 122 | 1.164 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Podróżujący byt w świecie początkowym. Jeśli to nie gracz, odczytaj go przez `entity_snapshot`. Jego NBT nie da się tu odczytać, a w drodze do innego świata pozostałe wywołania zwracają `stale_handle`. |
| `from` | [`handle:world`](README.md#handles) | nie | Świat, który byt opuszcza. |
| `to` | [`handle:world`](README.md#handles) | nie | Świat docelowy po uwzględnieniu zmian. |
| `portal` | `str` | nie | Pierwotna droga przez portal, `nether`, `end` lub `gateway`. |
| `destination` | `vec3` | nie | Ostateczne współrzędne lądowania w `to`. |
| `before` | `vec3` | nie | Ruch użyty do obliczeń. Dla gracza jest to ostatni ruch znany serwerowi. W przypadku pojazdu może to być ruch kierującego. Może się różnić od zapisanej prędkości. |
| `proposed` | `vec3` | nie | Domyślna prędkość bezwzględna po ewentualnym obrocie lub wyzerowaniu, w blokach na tick. Może wykraczać poza zakres, który przyjmuje `velocity`. |
| `velocity` | `vec3` | tak | Prędkość bezwzględna na tę podróż. Początkowo pole jest nieobecne. Każda składowa musi być liczbą skończoną od -10 do 10 bloków na tick włącznie. Nawet wpisanie wartości z `proposed` ustawia prędkość bezwzględną. Usuń pole, aby zachować zwykłe flagi względne. Opcjonalne. |

## player_drop_result

Wynik zleconego wyrzutu. Wymaga `world_write`. Otrzymuje go tylko instancja wtyczki, która zleciła wyrzut, o ile ona i sesja gracza są nadal aktywne. Nieudane polecenie powoduje odrzucenie żądania.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 123 | 1.169 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który wykonał polecenie. |
| `request` | `i64` | nie | Liczba przekazana w wywołaniu. |
| `slot` | `i32` | nie | Slot źródłowy albo -1, jeśli stos przekazała wtyczka. |
| `removed` | `i32` | nie | Liczba przedmiotów pobranych z ekwipunku. Zero, jeśli odmówiono wyrzutu lub stos przekazała wtyczka. |
| `emitted` | `i32` | nie | Liczba przedmiotów, które pojawiły się w świecie po uwzględnieniu zmian. Zero w razie odmowy. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Nowy byt przedmiotu, tylko w razie powodzenia. Opcjonalne. |
| `reason` | `str` | nie | `dropped` po udanym wyrzucie, `denied` w razie odmowy lub `changed`, jeśli warunki wstępne nie są już spełnione. `vanished`, gdy procedura obsługi `item_drop` ustawiła `spawns` na false: stos zniknął z ekwipunku, a żaden przedmiot się nie pojawił. |

## player_bed_enter

Gracz zaraz zaśnie w łóżku, a wszystkie warunki są spełnione. Jego punkt odrodzenia jest już ustawiony. Po anulowaniu gracz nie zasypia i nie dostaje żadnego komunikatu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 124 | 1.180 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym stoi łóżko. |
| `pos` | `block_pos` | nie | Wezgłowie łóżka. |

## player_bed_leave

Gracz wstał z łóżka: nastał ranek, użył przycisku, został trafiony albo teleportowany. Gdy opuści serwer we śnie, występuje tylko `player_quit`. Gdy obudzi go wywołanie na żywo z wtyczki, nie występuje nic.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 125 | 1.180 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym stoi łóżko. |
| `pos` | `block_pos` | nie | Wezgłowie łóżka. Łóżka ze słomy już wtedy nie ma. |

## player_game_mode_change

Tryb gry gracza zaraz zmieni się na inny. Po anulowaniu pozostaje dotychczasowy. Zmiana wykonana przez funkcję obsługującą to zdarzenie nie wywołuje go ponownie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 126 | 1.180 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `old` | [`enum:GameMode`](types.md#gamemode) | nie | Obecny tryb. |
| `new` | [`enum:GameMode`](types.md#gamemode) | nie | Nowy tryb. |
| `cause` | [`enum:GameModeCause`](types.md#gamemodecause) | nie | Powód zmiany. Późniejsze wersje mogą dodać kolejne. |

## player_sign_change

Gracz skończył pisać na tabliczce, którą może edytować. Po anulowaniu tabliczka pozostaje bez zmian, a gracz musi otworzyć ją ponownie, aby pisać.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 127 | 1.180 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajduje się tabliczka. |
| `pos` | `block_pos` | nie | Położenie bloku tabliczki. |
| `front` | `bool` | nie | Prawda dla przedniej strony tabliczki, fałsz dla tylnej. |
| `lines` | `list:str` | tak | Cztery wiersze jako zwykły tekst, przed filtrem tekstu. Ustawiona tu lista musi mieć cztery wiersze, każdy o długości do 384 jednostek UTF-16, bez znaków sterujących i `§`. Zmieniony wiersz nie jest filtrowany. |

## player_book_edit

Gracz zapisuje lub podpisuje trzymaną książkę z piórem. Po anulowaniu książka pozostaje bez zmian i gracz to widzi. Zmiany w ekwipunku wykonane przez funkcję obsługującą zdarzenie następują po zapisaniu książki.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 128 | 1.180 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `slot` | `i32` | nie | Slot ekwipunku z książką, od 0 do 8 lub 40 dla drugiej ręki. |
| `pages` | `list:str` | tak | Strony jako zwykły tekst, przed filtrem tekstu. Najwyżej 100, każda o długości do 1024 jednostek UTF-16. Zmieniona strona nie jest filtrowana. |
| `title` | `str` | tak | Tytuł, tylko przy podpisywaniu. Można go zmienić na inny o długości od 1 do 32 jednostek UTF-16, ale nie można go dodać ani pominąć. Opcjonalne. |

## player_custom_click

Klient gracza wysłał niestandardową akcję kliknięcia ze zdarzenia `custom` w tekście lub z przycisku okna dialogowego. Klient może w każdej chwili wysłać dowolne ID i dowolną zawartość, więc sprawdzaj jedno i drugie. Przyciski `dialog` z `virtual_create` nie wywołują tego zdarzenia, bo odpowiedź trafia do jego własnej funkcji obsługi.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 129 | 1.180 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `action` | `str` | nie | ID akcji, na przykład `shop:buy`. |
| `payload` | `nbt` | nie | Dołączona zawartość. Może to być dowolny tag NBT, nie tylko compound. Opcjonalne. |

## player_trade

Gracz zaraz dokona wymiany z osadnikiem lub wędrownym handlarzem. Zdarzenie zachodzi raz na każdą wymianę, przed pobraniem zapłaty, i tylko wtedy, gdy wymiana doszłaby do skutku. Shift+kliknięcie i Ctrl+Q dokonują wymian pojedynczo. Anulowanie jednej przerywa kliknięcie, a wcześniejsze pozostają w mocy. Żadnego pola nie można zmienić. Wymiana przepada także wtedy, gdy procedura obsługi zmieni oferty handlarza albo ekwipunek, kursor, wybrany slot paska szybkiego dostępu, menu, świat, tryb gry lub pozycję gracza. Zabicie gracza lub usunięcie handlarza następuje dopiero po zakończeniu całego kliknięcia, więc anuluj też zdarzenie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 130 | 1.182 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Osadnik lub wędrowny handlarz. |
| `offer` | `i32` | nie | Miejsce oferty na liście handlarza, liczone od zera. |
| `cost` | `item` | nie | Ile ta wymiana pobiera pierwszego wymaganego przedmiotu, po uwzględnieniu zniżki. |
| `second_cost` | `item` | nie | Ile pobiera drugiego przedmiotu, jeśli jest wymagany. Opcjonalne. |
| `result` | `item` | nie | Co daje wymiana. |
| `batch` | `i32` | nie | Numer wymiany w ramach tego kliknięcia, liczony od jednego. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nie | Akcja wywołana kliknięciem. |
| `button` | `i32` | nie | Przycisk myszy lub klawisz paska szybkiego dostępu. |

## player_station_take

Gracz zaraz odbierze wynik z przecinarki do kamienia, krosna lub stołu kartograficznego. Zdarzenie zachodzi raz na każdy odbiór, przed zużyciem składników, i tylko wtedy, gdy odbiór doszedłby do skutku. Shift+kliknięcie, Ctrl+Q i podwójne kliknięcie odbierają wyniki pojedynczo. Anulowanie jednego odbioru przerywa kliknięcie, a wcześniejsze pozostają w mocy. Żadnego pola nie można zmienić. Odbiór przepada także wtedy, gdy procedura obsługi zmieni wybór w menu albo ekwipunek, kursor, wybrany slot paska szybkiego dostępu, menu, świat, tryb gry lub pozycję gracza. Zabicie gracza lub usunięcie bloku następuje dopiero po zakończeniu całego kliknięcia, więc anuluj też zdarzenie. Menu z `inventory_open_virtual` go nie wywołują.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 131 | 1.182 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Blok w świecie gracza. Pomijany, gdy menu otwarto bez bloku. Opcjonalne. |
| `station` | [`enum:Station`](types.md#station) | nie | Który to blok. Późniejsze wersje mogą dodać kolejne. |
| `recipe` | `str` | nie | ID receptury, tylko dla przecinarki do kamienia. Opcjonalne. |
| `inputs` | `nbt` | nie | Całe stosy wejściowe przed tym odbiorem. Kluczami są numery slotów. Przecinarka do kamienia ma tylko `0`. Krosno ma sztandar w `0`, barwnik w `1` i ewentualny wzór w `2`. Stół kartograficzny ma mapę w `0`, a dodawany przedmiot w `1`. Puste sloty są pomijane. |
| `result` | `item` | nie | Wynik widoczny w menu. Powiększona lub zablokowana mapa dostaje nowe ID po zdarzeniu. |
| `batch` | `i32` | nie | Numer odbioru w ramach tego kliknięcia, liczony od jednego. |
| `action` | [`enum:ClickAction`](types.md#clickaction) | nie | Akcja wywołana kliknięciem. |
| `button` | `i32` | nie | Przycisk myszy lub klawisz paska szybkiego dostępu. |

## entity_tame

Gracz zaraz zostanie właścicielem stworzenia, bo je nakarmił albo bo dosiadany przez niego koń ulega. Zdarzenie zachodzi, zanim cokolwiek z tego się stanie, i nigdy przy nieudanej próbie. Anulowanie zmienia to w nieudaną próbę: jedzenie jest zużyte, a dosiadany koń zrzuca gracza. Żadnego pola nie można zmienić. Przy karmieniu nic się nie dzieje, a jedzenie zostaje, jeśli procedura obsługi usunie lub przeniesie stworzenie, zmieni jego wyposażenie albo zmieni trzymany przedmiot, wybrane pole paska szybkiego dostępu, menu, świat, tryb gry lub pozycję gracza. Przy dosiadanym koniu za anulowanie uznaje się przeniesienie gracza lub konia, usunięcie konia lub zmianę jego wyposażenia. Zdarzenia nie wywołuje lis ani ocelot, który zaczyna ufać graczowi, młode urodzone jako oswojone, polecenia ani działania wtyczek.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 132 | 1.184 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Stworzenie. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który zostałby właścicielem. |

## entity_breed

Dwa stworzenia zaraz będą mieć młode. Zdarzenie zachodzi, zanim młode istnieje i zanim zmieni się którykolwiek z rodziców, także u osadników, którzy znaleźli wolne łóżko, oraz u żółwi, żab i niuchaczy, które składają jaja. Po anulowaniu nie ma młodego, jaja, doświadczenia ani postępu. Zwierzęta nie są już gotowe do rozrodu i można je od razu znów nakarmić. Osadnicy zachowują się tak, jakby nie znaleźli łóżka, a zjedzone jedzenie nie wraca. Usunięcie lub przeniesienie któregoś z rodziców albo zmiana jego wyposażenia liczy się jako anulowanie. Żadnego pola nie można zmienić. Potem dla młodego zachodzi `entity_spawn` z powodem `breeding`. Jeśli anulować tylko je, rodzice są w takim stanie, jakby mieli młode. Zdarzenia nie wywołuje jajo przyzywające użyte na stworzeniu, wykluwanie się jaj ani powielający się allay lub shulker.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 133 | 1.184 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Rodzic, którego tura właśnie trwa. |
| `partner` | [`handle:entity`](README.md#handles) | nie | Drugi rodzic. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który nakarmił `entity`, a w przeciwnym razie ten, który nakarmił `partner`. Brak, gdy żaden z nich nie jest online, oraz u osadników. Opcjonalne. |
| `kind` | [`handle:registry_entry`](README.md#handles) | nie | Typ bytu młodego albo tego, co wykluje się z jaj. |
| `egg` | `bool` | nie | Czy zamiast tego składają jaja. |

## entity_shear

Nożyce zaraz zdejmą coś ze stworzenia: wełnę, grzyby, dynię, kwiat miedzianego golema, blok z kostki siarki albo siodło, dywan, uprząż lub zbroję wilka. Zdarzenie zachodzi dla gracza i dla dozownika, zanim cokolwiek wypadnie i zanim nożyce się zużyją. Po anulowaniu stworzenie i nożyce pozostają bez zmian, a dozownik klika tak jak przy niepowodzeniu. Żadnego pola nie można zmienić. To samo dzieje się, jeśli procedura obsługi usunie lub przeniesie stworzenie, zmieni jego wyposażenie albo zmieni trzymany przedmiot, wybrane pole paska szybkiego dostępu, menu, świat, tryb gry lub pozycję gracza. Przy grzybowej krowie następnie zachodzi `entity_convert`, zanim cokolwiek wypadnie. Zdarzenia nie wywołuje przecięcie smyczy, ul ani działania wtyczek.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 134 | 1.184 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Stworzenie. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz z nożycami. Opcjonalne. |
| `pos` | `block_pos` | nie | Dozownik w świecie stworzenia. Opcjonalne. |
| `tool` | `item` | nie | Nożyce. |
| `equipment` | `item` | nie | To, co stworzenie nosi lub trzyma i co by spadło. Brak przy wełnie, grzybach i dyni. Opcjonalne. |

## entity_convert

Stworzenie zaraz zmieni się w inny rodzaj. Z nowego stworzenia nic jeszcze nie istnieje. Po anulowaniu pozostaje, jakie jest, a odliczanie, które dobiegło końca, zaczyna się w całości od nowa, więc o zombie w wodzie wtyczki są pytane ponownie dopiero po nim. Osadnika zombie trzeba wyleczyć od nowa, a kijanka rośnie od początku. Osadnik zabity przez zombie umiera jak od każdego innego ciosu, piorun rani świnię lub osadnika tak jak inne stworzenia, a grzybowa krowa nie zostaje ostrzyżona. Usunięcie lub przeniesienie stworzenia albo zmiana jego wyposażenia liczy się jako anulowanie. Inne działania procedury obsługi na stworzeniu, takie jak obrażenia lub efekt, mogą nastąpić dopiero po przemianie i przepaść, więc anuluj też zdarzenie, jeśli mają się liczyć. Żadnego pola nie można zmienić. Potem dla nowego stworzenia zachodzi `entity_spawn` z powodem `conversion`. Zdarzenia nie wywołują dzielące się szlamy, miedziany golem zmieniający się w posąg, stworzenia we wczytywanym chunku ani działania wtyczek.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 135 | 1.184 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Stworzenie w obecnej postaci. |
| `kind` | [`handle:registry_entry`](README.md#handles) | nie | Typ bytu, w który się zmienia. |
| `cause` | [`enum:ConversionCause`](types.md#conversioncause) | nie | Przyczyna. Późniejsze wersje mogą dodać kolejne. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który strzyże grzybową krowę. W pozostałych przypadkach brak. Opcjonalne. |

## block_form

Blok ma powstać samoistnie: bruk, obsydian, bazalt lub kamień tam, gdzie lawa czegoś dotyka, kruchy lód lub lód z wody, warstwa śniegu albo beton ze swojego proszku. Zdarzenie występuje przed zmianą bloku i nie dotyczy zmiany, którą odrzuca chroniony obszar. Po anulowaniu blok pozostaje bez zmian, a serwer może zapytać ponownie przy następnej aktualizacji bloku. Nie wywołuje go to, co stawia gracz, mob, polecenie lub wtyczka.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 136 | 1.185 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok. |
| `state` | `u32` | nie | ID obecnego stanu bloku nadane w czasie działania serwera. |
| `result` | `u32` | tak | ID stanu, który blok otrzyma, nadane w czasie działania serwera. Można je zmienić na dowolny blok oprócz cieczy, a gdy `state` to proszek betonowy, także oprócz proszku betonowego. |

## player_initial_spawn

Przed wczytaniem chunków przy dołączaniu. Ustaw świat i pozycję razem, wybierając bezpieczne miejsce. Serwer nie sprawdza podłoża. Anulowanie rozłącza gracza. Zdarzenie nie dotyczy przejęcia sesji po gorącym restarcie ani odrodzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 137 | 1.187 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz przed dołączeniem. Tylko do sprawdzania uprawnień. |
| `uuid` | `str` | nie | UUID zapisany małymi literami z łącznikami. |
| `name` | `str` | nie | Nazwa profilu. |
| `first_join` | `bool` | nie | Brak zapisanych danych gracza i wcześniejszych wizyt. |
| `world` | [`handle:world`](README.md#handles) | tak | Wczytany świat docelowy. |
| `at` | `vec3` | tak | Pozycja docelowa. |
| `reason` | `text` | tak | Wiadomość przy anulowaniu. |

## player_admission

Po zakończeniu konfiguracji, tuż przed dołączeniem gracza. Cel jest ustalony. Anuluj, aby odmówić dostępu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 138 | 1.187 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz przed dołączeniem. Tylko do sprawdzania uprawnień. |
| `uuid` | `str` | nie | UUID zapisany małymi literami z łącznikami. |
| `name` | `str` | nie | Nazwa profilu. |
| `first_join` | `bool` | nie | Brak zapisanych danych gracza i wcześniejszych wizyt. |
| `world` | [`handle:world`](README.md#handles) | nie | Wczytany świat docelowy. |
| `at` | `vec3` | nie | Pozycja docelowa. |
| `reason` | `text` | tak | Wiadomość przy anulowaniu. |

## player_advancement_criterion

Przed zaliczeniem nowego kryterium poza wywołaniem na żywo. Anulowanie zachowuje dotychczasowe postępy.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 139 | 1.191 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `advancement` | `str` | nie | Identyfikator postępu. |
| `criterion` | `str` | nie | Nazwa kryterium. |

## entity_change_block

Byt ma zmienić blok: enderman zabiera lub stawia blok, spadający blok ląduje, owca skubie trawę, zombie wyłamuje drzwi, mob lub gracz tratuje pole uprawne, gracz zjada kawałek ciasta, stawia na nim świecę, napełnia kompostownik, obrabia blok motyką, łopatą lub siekierą, woskuje miedź, wkłada oko Endera w ramę, polewa ziemię wodą, oczyszcza pędzlem podejrzany piasek lub żwir, zbiera świecące jagody, rozświetla złoże redstone, topi sypki śnieg lub przechyla duży spadkoliść, płonąca strzała podpala TNT, rzucona butelka wody gasi ogień, dewastator lub Wither niszczy to, co stoi mu na drodze, a łódź liść lilii wodnej. Po anulowaniu blok pozostaje. Spadający blok, któremu odmówiono, znika i nic z niego nie wypada.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok. |
| `from` | `u32` | nie | Jego obecny stan. |
| `state` | `u32` | nie | Stan, który otrzyma. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Opcjonalne. |

## entity_shoot

Gracz lub mob ma strzelić z łuku lub kuszy. Zdarzenie występuje przed `entity_coming` pocisku. Po anulowaniu pocisk nie pojawia się w świecie, ale amunicja i tak się zużywa. Jeśli wtyczka usunie tu pocisk, `entity_coming` nie nastąpi.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Kto strzela. |
| `projectile` | [`handle:entity`](README.md#handles) | nie | Wystrzelony pocisk, który można odczytywać i zmieniać jak każdy inny byt. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `weapon` | `item` | nie | Łuk lub kusza. |
| `ammo` | `item` | nie | Używana amunicja. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka trzymająca broń. |
| `force` | `f32` | nie | Jak mocno naciągnięto łuk, od 0 do 1, lub jedna trzecia prędkości, z jaką strzela kusza lub mob. |

## player_toggle

Gracz ma zacząć lub przestać się skradać, biec, latać, szybować lub pływać, zgodnie z tym, co zgłasza klient lub wynika z ruchu. Po anulowaniu nic się nie zmienia, a klient zostaje o tym powiadomiony.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `what` | `str` | nie | `sneak`, `sprint`, `fly`, `glide` lub `swim`. |
| `on` | `bool` | nie | Czy rozpocząć używanie przedmiotu. |

## player_food

Najedzenie gracza ma się zmienić, ponieważ je, głodnieje lub ma efekt nasycenia. Po anulowaniu najedzenie i nasycenie pozostają bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 143 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `food` | `i32` | tak | Najedzenie po zmianie. Zmieniona wartość jest ograniczana do zakresu od 0 do 20. |
| `item` | `item` | nie | Co gracz je. Opcjonalne. |
| `why` | `str` | nie | `eat`, `hunger` lub `effect`. |
| `whole` | `i32` | nie | Ile wynosiłoby `food` bez ograniczenia do 20. |

## entity_combust

Podpalono moba, gracza, upuszczony przedmiot lub kulę doświadczenia, zanim zacznie się palić. Anulowanie przywraca poprzedni stan palenia, czyli zwykle jego brak. Na serwerze z wtyczką stworzoną dla Papera przychodzi też dla łodzi, wagoników, stojaków na zbroję, pocisków i kul ognistych, za każdym razem, gdy ogień je podpala.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 144 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Kto się pali. |
| `seconds` | `f32` | tak | Jak długo, zanim zbroja skróci ten czas. |
| `by` | [`handle:entity`](README.md#handles) | nie | Byt, który to zrobił, np. płonący zombie, strzała lub piorun. Opcjonalne. |
| `why` | `str` | nie | `entity`, `fire`, `lava` lub `sun`. `other` to własny ogień kuli ognistej albo stojak na zbroję podpalony przez to, co go rani. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Opcjonalne. |

## player_fish

Gracz zarzuca wędkę lub ją zwija albo ryba podpływa, bierze lub ucieka. Anulowanie zarzucenia sprawia, że haczyk nie pojawia się w świecie, po anulowaniu brania ryba znika, zanim ktokolwiek ją zobaczy lub usłyszy, a w pozostałych przypadkach haczyk zostaje na miejscu. Podpłynięcia ani ucieczki ryby nie można anulować.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 145 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `hook` | [`handle:entity`](README.md#handles) | nie | Haczyk. |
| `state` | `str` | nie | `fishing` przy zarzucaniu, `caught_fish`, `caught_entity`, `in_ground`, `reel_in` lub `bite`, gdy ryba bierze, `lured`, gdy podpływa, i `failed_attempt`, gdy uciekła. |
| `caught` | [`handle:entity`](README.md#handles) | nie | Przyciągany byt lub złowiony przedmiot, którego nie ma jeszcze w świecie i który można zmienić. Opcjonalne. |
| `xp` | `i32` | tak | Doświadczenie za zdobycz. Nie mniej niż 0. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka trzymająca wędkę. |

## player_shear

Gracz ma ostrzyc moba i wiadomo już, co z niego spadnie. Po anulowaniu mob i nożyce pozostają bez zmian. `entity_shear` pyta wcześniej i zachodzi pierwsze. Dotyczy też siodła i innych rzeczy, które mob nosi.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 146 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mob. |
| `item` | `item` | nie | Nożyce. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka, która je trzyma. |
| `items` | `list:item` | tak | Co zostaje zebrane. |

## player_bed

Gracz ma się położyć do łóżka, próbował położyć się do nieodpowiedniego albo z niego wstaje. Po anulowaniu się nie kładzie, a w przypadku nieodpowiedniego łóżka nie ma też komunikatu ani wybuchu. Wstania nie można anulować.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 147 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Łóżko. |
| `what` | `str` | nie | `enter` lub `leave`. |
| `result` | `str` | nie | Czy by zasnął: `ok`, `not_possible_now`, `not_possible_here`, `not_safe`, `too_far_away`, `obstructed` lub `explosion`. |
| `allows` | `bool` | tak | Czy się położy. True dla `ok`, a false dla pozostałych, chyba że zmieni to funkcja obsługi. |
| `explodes` | `bool` | tak | Czy łóżko wybucha albo łóżko ze słomy się rozpada. Pole nie występuje, jeśli by się to nie stało. Opcjonalne. |
| `message` | `text` | tak | Komunikat o nieodpowiednim łóżku. Opcjonalne. |
| `may_sleep` | `bool` | nie | Przy `enter`: czy w takim łóżku można tam teraz spać, bez względu na to, co przeszkadza. Łóżko może być za daleko także w dzień. Opcjonalne. |
| `sets_spawn` | `str` | nie | Przy `enter`: czy łóżko ustawia tam teraz punkt odrodzenia. `yes`, `too_light`, gdy musi być ciemno, albo `never`. Opcjonalne. |

## player_hide

Wtyczka ukryła gracza lub byt przed graczem albo znów mu go pokazuje. Zdarzenie jest zgłaszane pod koniec tego ticka. Dopóki jakaś wtyczka go nasłuchuje, dołączającego gracza nikt nie widzi, a on nie widzi nikogo, aż wtyczki otrzymają `player_join`. Kto zostanie tam ukryty, nigdy nie był widoczny.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 148 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, przed którym coś jest ukrywane. |
| `uuid` | `str` | nie | UUID ukrywanego gracza lub bytu, małymi literami i z łącznikami. |
| `hidden` | `bool` | nie | Czy gracz już go nie widzi. |

## entity_interact

Byt, który nie jest graczem, ma uruchomić blok, ponieważ na nim stoi, jest w nim lub go dotyka. Po anulowaniu blok pozostaje bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 149 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok. |
| `how` | `str` | nie | Co robi: naciska płytę (`plate`) lub drewniany przycisk (`button`), potrąca linkę potykacza (`tripwire`), przechyla liść (`dripleaf`), rozświetla rudę (`ore`), otwiera drzwi (`door`), tratuje pole uprawne (`trample`) lub staje na jaju (`egg`). |

## entity_mount

Byt lub gracz wsiada na inny byt albo z niego zsiada. Anulowanie temu zapobiega, jeśli `asked` ma wartość true. W przeciwnym razie dzieje się to mimo wszystko albo już się stało.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 150 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Pasażer. |
| `vehicle` | [`handle:entity`](README.md#handles) | nie | Na czym jedzie. |
| `on` | `bool` | nie | Czy wsiada. |
| `asked` | `bool` | nie | Czy anulowanie temu zapobiega. |
| `gone` | `nbt` | nie | To, na czym siedział byt, jeśli już tego nie ma, na przykład usunięty wagonik. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Opcjonalne. |

## vehicle_damage

Łódź lub wagonik ma otrzymać obrażenia od ataku, pocisku lub wybuchu. Jeśli to je zniszczy, zdarzenie występuje drugi raz z `breaks`, a jego anulowanie pozwala im przetrwać.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 151 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Łódź lub wagonik. |
| `source` | [`handle:registry_entry`](README.md#handles) | nie | Typ obrażeń. |
| `attacker` | [`handle:entity`](README.md#handles) | nie | Sprawca. Opcjonalne. |
| `direct` | [`handle:entity`](README.md#handles) | nie | Co go trafiło, jeśli nie jest to `attacker`, na przykład strzała. Opcjonalne. |
| `amount` | `f32` | tak | Obrażenia. Zmiana, gdy `breaks` ma wartość true, nie ma skutku. |
| `breaks` | `bool` | nie | Czy ma się zniszczyć. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Opcjonalne. |

## hanging_break

Obraz, ramka, węzeł smyczy lub poduszka ma się zniszczyć albo przedmiot ma zostać wybity z ramki. Po anulowaniu nic się nie zmienia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 152 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Co tam wisi. |
| `cause` | `str` | nie | `physics`, gdy nic już go nie trzyma, `obstruction`, gdy coś zajmuje jego miejsce, `entity`, `explosion` lub `default`. |
| `by` | [`handle:entity`](README.md#handles) | nie | Kto lub co to niszczy. Opcjonalne. |
| `direct` | [`handle:entity`](README.md#handles) | nie | Co w to trafiło, jeśli nie jest to `by`, np. strzała. Opcjonalne. |
| `source` | [`handle:registry_entry`](README.md#handles) | nie | Typ obrażeń, jeśli je otrzymuje. Opcjonalne. |
| `item` | `bool` | nie | Czy wybijany jest tylko przedmiot, a ramka zostaje. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Opcjonalne. |

## entity_air

Zapas powietrza gracza lub moba ma się zmienić: pod wodą maleje, poza nią rośnie, albo ustawia go wtyczka czynnością `air`. Po anulowaniu pozostaje bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 153 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Gracz lub mob. |
| `had` | `i32` | nie | Obecny zapas powietrza w tickach. |
| `air` | `i32` | tak | Zapas powietrza po zmianie. Przy -20 byt otrzymuje obrażenia i znów ma 0. |

## entity_leash

Smycz bytu ma zostać do czegoś przywiązana albo się odczepia. Jeśli robi to gracz, anulowanie temu zapobiega. W innych przypadkach już się to stało.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 154 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt na smyczy. |
| `holder` | [`handle:entity`](README.md#handles) | nie | Do kogo lub czego jest przywiązany: gracz lub węzeł na płocie. Pole pomijane, gdy smycz się odczepia. Opcjonalne. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który to robi. Opcjonalne. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka, której używa gracz. Opcjonalne. |
| `why` | `str` | nie | `tie`, a przy odczepieniu `player`, `distance` lub `holder_gone`. |

## entity_tamed

Gracz ma właśnie oswoić moba. Gdy procedura obsługi się o tym dowiaduje, mob jest jeszcze dziki. Anulowanie pozostawia go dzikim, jakby próba się nie powiodła. `entity_tame` pyta jako pierwsze i po jego anulowaniu to zdarzenie nie zachodzi.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 155 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mob. |
| `owner` | [`handle:player`](README.md#handles) | nie | Gracz. |

## creeper_charge

Piorun ma naładować creepera. Po anulowaniu creeper pozostaje bez zmian, ale i tak otrzymuje obrażenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 156 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Creeper. |
| `bolt` | [`handle:entity`](README.md#handles) | nie | Piorun. Opcjonalne. |

## entity_knockback

Trafienie lub wybuch ma odepchnąć moba lub gracza. Po anulowaniu jego ruch pozostaje bez zmian. Zdarzenie nie dotyczy pchnięcia, które niczego nie zmienia, np. przy pełnej odporności, ani odrzutu stojaka na zbroję.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 157 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Kto jest odpychany. |
| `by` | [`handle:entity`](README.md#handles) | nie | Sprawca: ten, kto uderzył lub wystrzelił pocisk. Opcjonalne. |
| `direct` | [`handle:entity`](README.md#handles) | nie | Co trafiło, jeśli nie jest to `by`, np. strzała. Opcjonalne. |
| `source` | [`handle:registry_entry`](README.md#handles) | nie | Typ obrażeń trafienia, którego jest częścią. Opcjonalne. |
| `why` | `str` | nie | `hurt` dla pchnięcia przy każdym trafieniu, `attack` dla dodatkowego pchnięcia od sprintu lub zaklęcia, `sweep`, `shield`, `projectile` dla pchnięcia samej strzały lub `explosion`. |
| `strength` | `f64` | nie | Siła przed uwzględnieniem odporności na odrzut. |
| `push` | `vec3` | tak | O ile zmienia się prędkość, w blokach na tick. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Opcjonalne. |

## client_payload

Klient w fazie gry wysłał niestandardowe dane kanałem otwartym przez wtyczki za pomocą `channel_open` lub `channel_open_quietly`. Otrzymuje je każda wtyczka, niezależnie od tego, która otworzyła kanał.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 158 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `channel` | `str` | nie | ID kanału. |
| `payload` | `nbt` | nie | Dane jako tablica bajtów. |

## client_channels

Klient w fazie gry zgłosił kanały niestandardowych danych, których wcześniej nie miał, albo niektóre wycofał.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 159 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `channels` | `list:str` | nie | ID kanałów w kolejności podanej przez klienta. |
| `added` | `bool` | nie | Czy teraz je ma. |

## unknown_command

Gracz, konsola, RCON, blok poleceń lub wagonik z blokiem poleceń wydał nieznane albo niepełne polecenie i ma się o tym dowiedzieć. Zmieniona wiadomość zastępuje wiadomość serwera, a jej pominięcie sprawia, że nie pojawi się żadna.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 160 | 1.193 | region, global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. Dla pozostałych nadawców pole jest pomijane. Opcjonalne. |
| `command` | `str` | nie | Polecenie bez znaku `/`. |
| `message` | `text` | tak | Komunikat dla gracza. Opcjonalne. |
| `rcon` | `bool` | nie | Czy polecenie przyszło przez RCON. W innym przypadku pole jest pomijane. Opcjonalne. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat bloku poleceń lub wagonika. Dla pozostałych nadawców pole jest pomijane. Opcjonalne. |
| `pos` | `block_pos` | nie | Blok poleceń. Opcjonalne. |
| `minecart` | [`handle:entity`](README.md#handles) | nie | Wagonik z blokiem poleceń. Opcjonalne. |
| `name` | `str` | nie | Nazwa, pod którą występuje: nazwa własna lub `@`. Opcjonalne. |

## commands_sent

Klient gracza ma otrzymać polecenia, które wyświetla i uzupełnia. Nazwa usunięta z listy nie jest pokazywana, ale polecenie nadal działa, jeśli wpisze je uprawniony gracz. Nazwy, których na liście nie było, nie zostaną dodane.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 161 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `commands` | `list:str` | tak | Nazwy poleceń bez `/`. |
| `trees` | `list:nbt` | tak | Argumenty twoich poleceń, które klient pokazuje zamiast zarejestrowanych: początkowo pusta lista, do której dodajesz złożone tagi z `commands`, czyli uchwytami poleceń, i `nodes`. Bez węzłów klient nie pokazuje żadnego z nich. Węzeł z `names` jest pokazywany tak jak polecenia o tych nazwach, niezależnie od tego, do kogo należą i czy istnieją. Serwer nadal odczytuje polecenie tak, jak je zarejestrowano. |

## client_options

Gracz będący w grze zmienił opcje swojego klienta.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 162 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `options` | `nbt` | nie | Opcje w takiej postaci, w jakiej zwraca je `connection_info`. |
| `before` | `nbt` | nie | Poprzednie opcje. |

## bucket_use

Gracz ma napełnić wiadro z bloku albo je opróżnić.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 163 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Opróżniany blok lub miejsce, w które wylewana jest zawartość. |
| `clicked` | `block_pos` | nie | Kliknięty blok. |
| `face` | [`enum:Face`](types.md#face) | nie | Kliknięta ściana bloku. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka, w której się znajduje. |
| `fills` | `bool` | nie | Czy jest napełniane, a nie opróżniane. |
| `item` | `item` | nie | Wiadro. |
| `result` | `item` | tak | Co gracz otrzymuje w zamian. Gracz w trybie kreatywnym zachowuje opróżniane wiadro. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Krowa, muchomorowa krowa lub koza, która jest dojona. Pole występuje tylko wtedy, na serwerze z wtyczką stworzoną dla Papera. `pos` i `clicked` to wówczas miejsce, w którym stoi. Opcjonalne. |

## player_hit_block

Gracz kliknął blok, aby zacząć go kopać. Zdarzenie występuje raz na kliknięcie, zanim blok na nie zareaguje i przed `player_break_check`. Po anulowaniu blok pozostaje. Zdarzenie nie dotyczy bloków, których gracz nie może kopać, np. w chronionym obszarze spawnu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 164 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Blok. |
| `face` | [`enum:Face`](types.md#face) | nie | Kliknięta ściana bloku. |
| `item` | `item` | nie | Przedmiot w głównej ręce. Pole pomijane, gdy ręka jest pusta. Opcjonalne. |
| `instant` | `bool` | tak | Czy blok niszczy się od razu, tak jak trawa, a w trybie kreatywnym każdy blok. Ustaw true, aby zniszczyć blok, który by się nie zniszczył. Wartość false jest ignorowana. |
| `stays` | `bool` | nie | Czy gracz nie może go wydobyć, jak w trybie przygody, więc jest to tylko kliknięcie. Dowiadują się o tym tylko wtyczki stworzone dla Papera; w innych przypadkach pole jest pomijane. Opcjonalne. |

## player_dig_abort

Gracz przestał kopać blok w swoim zasięgu, zanim go zniszczył, także taki, którego nie mógł kopać.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 165 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Blok. |
| `item` | `item` | nie | Przedmiot w głównej ręce. Pole pomijane, gdy ręka jest pusta. Opcjonalne. |

## player_release_item

Gracz przestał używać przedmiotu, np. łuku lub tarczy, zanim przedmiot zadziała. Nie dotyczy to przedmiotu, który się zużywa, takiego jak jedzenie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 166 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka, w której się znajduje. |
| `item` | `item` | nie | Przedmiot. |
| `ticks` | `i32` | nie | Przez ile ticków go używał. |

## player_step

Krok gracza ma nacisnąć płytę naciskową, stratować pole uprawne, rozbić żółwie jajo lub przechylić duży spadkoliść albo trafia na złoże redstone. Po anulowaniu blok pozostaje bez zmian, a dla płyty, na której gracz nadal stoi, zdarzenie powtarza się w każdym ticku. Nadepnięcie na linkę nie jest zgłaszane.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 167 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Blok. |

## restart_handoff

Restart na gorąco ma zapisać świat i przekazać graczy nowemu procesowi. `on_unload` następuje po funkcji obsługi ostatniej wtyczki. Zmiany wprowadzone przez funkcję obsługi są zapisywane i przenoszone. Funkcje uruchamiają się od ostatnio wczytanej wtyczki do pierwszej. Jeśli restart się nie powiedzie, ten proces działa dalej, a wtyczka z przyznanym `whole_world` otrzymuje `on_reload` z własną wersją.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 168 | 1.193 | global | nie | `core` |

## item_despawn

Przedmiot leży od pięciu minut i ma zniknąć. Po anulowaniu zostaje na kolejne tyle samo.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 169 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Przedmiot. |
| `at` | `vec3` | nie | Gdzie leży. |

## potion_splash

Rzucona mikstura się rozbiła, ale jeszcze na nikogo nie zadziałała. Po anulowaniu jej efekty i woda nikogo nie dosięgają, a trwała mikstura nie zostawia chmury. Ogień w miejscu uderzenia jest już ugaszony.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 170 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mikstura. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat bytu. |
| `at` | `vec3` | nie | Położenie stosu. |
| `hit` | [`handle:entity`](README.md#handles) | nie | Trafiony byt. Opcjonalne. |
| `pos` | `block_pos` | nie | Trafiony blok. Opcjonalne. |
| `face` | [`enum:Face`](types.md#face) | nie | Ściana tego bloku. Opcjonalne. |
| `lingering` | `bool` | nie | Czy jest to trwała mikstura. |
| `targets` | [`list:handle:entity`](README.md#handles) | tak | Kto otrzymuje jej efekty, jeśli jakieś ma: pobliskie moby i gracze. Funkcja obsługi może dodać innych z tego samego świata. Dla trwałej mikstury lista jest pusta. |
| `strengths` | `list:f64` | tak | Lista wartości double, po jednej dla każdego z `targets`: jak silnie mikstura na niego działa, najwyżej 1. Przy 0 nie dostaje nic. |
| `hurt` | [`list:handle:entity`](README.md#handles) | tak | Kogo rani jej woda. Funkcja obsługi może usunąć część z nich i dodać inne moby. Opcjonalne. |
| `put_out` | [`list:handle:entity`](README.md#handles) | tak | Płonący, których gasi jej woda. Opcjonalne. |
| `refreshed` | [`list:handle:entity`](README.md#handles) | tak | Aksolotle, którym jej woda daje powietrze. Opcjonalne. |
| `cloud` | [`handle:entity`](README.md#handles) | nie | Chmura, którą zostawia trwała mikstura. Nie ma jej jeszcze w świecie, a funkcja obsługi może ją zmienić. Opcjonalne. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Opcjonalne. |

## entity_birth

Dwa zwierzęta lub dwoje osadników ma mieć potomstwo, które już istnieje ze wszystkim, co po nich ma. Anulowanie zapobiega narodzinom. `entity_breed` pyta, zanim ono powstanie, i zachodzi pierwsze. Następnie występuje `entity_coming`. Zdarzenie nie dotyczy zwierząt składających jaja lub skrzek, czyli żółwi, żab i niuchaczy.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 171 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Potomek. Nie ma go jeszcze w świecie, a funkcja obsługi może go zmienić. |
| `mother` | [`handle:entity`](README.md#handles) | nie | Rodzic, który wydaje potomstwo na świat. |
| `father` | [`handle:entity`](README.md#handles) | nie | Drugi rodzic. |
| `breeder` | [`handle:player`](README.md#handles) | nie | Gracz, który je nakarmił. Opcjonalne. |
| `xp` | `i32` | tak | Przyznawane doświadczenie, 0 oznacza brak. |

## player_totem

Gracz ma zginąć, o ile nie ocali go totem nieśmiertelności. Zdarzenie występuje niezależnie od tego, czy gracz go trzyma, ale nie w przypadku tego, przed czym totem nigdy nie chroni, np. otchłani i `/kill`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 172 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka trzymająca totem. Pole pomijane, jeśli żadna go nie trzyma. Opcjonalne. |
| `saves` | `bool` | tak | Czy gracz przeżyje, co zużywa totem. Funkcja obsługi może go ocalić także bez totemu. |

## slime_split

Szlam, kostka magmy lub siarkowa kostka zginęła i ma się podzielić na mniejsze. Po anulowaniu nie powstaje żadna.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 173 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `body` | `nbt` | nie | Czym był ten byt, w postaci zwracanej przez `entity_body`, bez wyposażenia i czynności. Już go nie ma. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat bytu. |
| `count` | `i32` | tak | Na ile części się dzieli, najwyżej 1024. |

## stand_swap

Gracz ma dać coś stojakowi na zbroję, zabrać coś z niego lub jedno i drugie. Po anulowaniu nic się nie zmienia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 174 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Stojak na zbroję. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka, której używa gracz. |
| `slot` | `str` | nie | Miejsce na stojaku: `mainhand`, `offhand`, `feet`, `legs`, `chest` lub `head`. |
| `held` | `item` | nie | Trzymany przedmiot. Opcjonalne. |
| `has` | `item` | nie | Co stojak tam ma. Opcjonalne. |

## vehicle_move

Łódź lub wagonik poruszyły się lub obróciły. Zdarzenie występuje raz, pod koniec ticka.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 175 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Łódź lub wagonik. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat bytu. |
| `from` | `vec3` | nie | Poprzednie miejsce. |
| `to` | `vec3` | nie | Położenie stosu. |
| `from_yaw` | `f32` | nie | Kierunek, w który pojazd był zwrócony. |
| `from_pitch` | `f32` | nie | Jak bardzo pojazd był pochylony w górę lub w dół. |
| `yaw` | `f32` | nie | Kierunek, w który pojazd jest zwrócony. |
| `pitch` | `f32` | nie | Jak bardzo pojazd jest pochylony w górę lub w dół. |

## menu_drag

Gracz puścił przycisk po przeciągnięciu stosu po slotach menu, a przedmioty jeszcze do nich nie trafiły. Liczy się też jeden slot.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 176 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `menu` | `i64` | nie | Numer menu zwracany przez `menu_info`. |
| `kind` | `i32` | nie | 0 dla równego podziału, 1 dla jednej sztuki w każdym slocie, 2 dla pełnego stosu w każdym w trybie kreatywnym. |
| `slots` | `nbt` | nie | Co znalazłoby się w każdym slocie, według jego numeru w menu. |
| `carried` | `item` | nie | Stos na kursorze. Opcjonalne. |
| `left` | `item` | tak | Co zostaje na kursorze. Pole pomijane, jeśli nic. Opcjonalne. |

## creative_slot

Gracz w trybie kreatywnym umieszcza stos w ekwipunku lub wyrzuca go z menu trybu kreatywnego.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 177 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `slot` | `i32` | nie | Slot w menu ekwipunku lub -1, jeśli stos jest wyrzucany. |
| `item` | `item` | tak | Stos. Pole pomijane, gdy slot jest opróżniany. Opcjonalne. |

## inventory_close

Gracz zamknął własny ekwipunek, a przedmioty z siatki wytwarzania jeszcze do niego nie wróciły.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 178 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |

## swap_hands

Gracz zamienia trzymany przedmiot z tym w drugiej ręce.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 179 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `main` | `item` | tak | Co znajdzie się w głównej ręce. Pole pomijane, jeśli nic. Opcjonalne. |
| `off` | `item` | tak | Co znajdzie się w drugiej ręce. Pole pomijane, jeśli nic. Opcjonalne. |

## item_break

Przedmiot używany lub noszony przez gracza jest zużyty i ma się zniszczyć.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 180 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | nie | Stos. |
| `slot` | `i32` | nie | Jego slot w ekwipunku gracza lub -1 dla kursora. |

## menu_result

Zmieniła się zawartość siatki wytwarzania, kowadła, stołu kowalskiego, kamienia szlifierskiego, stołu kartograficznego, krosna lub przecinarki do kamienia albo nazwa w kowadle i wynik jest obliczany od nowa. Jeśli jedno kliknięcie wytwarza kilka sztuk, zdarzenie występuje przed każdą. `menu_info` i sloty menu pokazują obecny stan.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 181 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `info` | `nbt` | nie | Informacje o menu zwracane przez `menu_info`. |
| `slot` | `i32` | nie | Slot wyniku w menu. |
| `result` | `item` | tak | Co powstaje. Pole pomijane, jeśli nic. Opcjonalne. |
| `recipe` | `str` | nie | ID receptury, jeśli siatka wytwarzania lub stół kowalski coś tworzy. Opcjonalne. |

## item_move

Lej, wagonik z lejem, podajnik lub wytwarzacz ma przenieść przedmiot z jednego pojemnika do drugiego. Po anulowaniu przedmiot zostaje, a lej odczekuje przed kolejną próbą.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 182 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `from` | `nbt` | nie | Pojemnik, z którego wychodzi: `pos` bloku, w przypadku dużej skrzyni jej pierwszej połowy, lub `entity`. |
| `to` | `nbt` | nie | Pojemnik, do którego trafia, podany w ten sam sposób. |
| `item` | `item` | tak | Co jest przenoszone. Jeśli wpiszesz tu coś innego, trafi ono do celu zamiast tego, a pojemnik źródłowy zachowa swój przedmiot. Na serwerze z wtyczką stworzoną dla Papera lej i tak zużywa swój, tak jak tam. |
| `pushes` | `bool` | nie | Czy przenosi go pojemnik źródłowy, a nie docelowy. |

## hopper_pickup

Lej lub wagonik z lejem ma wciągnąć przedmiot leżący na nim lub nad nim. Po anulowaniu przedmiot zostaje, a lej zapyta ponownie przy następnej próbie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 183 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Lej lub blok, w którym znajduje się wagonik. |
| `minecart` | [`handle:entity`](README.md#handles) | nie | Wagonik z lejem, jeśli nie jest to blok. Opcjonalne. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt reprezentujący przedmiot. |
| `item` | `item` | nie | Stos przedmiotów tego bytu. |

## furnace_burn

Piec, piec hutniczy lub wędzarka ma spalić paliwo. Po anulowaniu paliwo zostaje, a piec zapyta ponownie w następnym ticku.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 184 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Piec. |
| `item` | `item` | nie | Paliwo przed pobraniem sztuki. |
| `burn_time` | `i32` | tak | Ile ticków się pali. |
| `consume` | `bool` | tak | Czy zużywa jedną sztukę paliwa. |

## furnace_start

Piec, piec hutniczy lub wędzarka zaczyna przetapiać przedmiot.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 185 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Piec. |
| `item` | `item` | nie | Co przetapia. |
| `recipe` | `str` | nie | ID receptury. |
| `ticks` | `i32` | tak | Ile ticków to trwa. |

## furnace_smelt

Piec, piec hutniczy lub wędzarka zakończyły przetapianie przedmiotu. Po anulowaniu przedmiot zostaje, a piec zaczyna od nowa.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 186 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Piec. |
| `item` | `item` | nie | Co zostało przetopione, przed odjęciem jednej sztuki. |
| `result` | `item` | tak | Co z tego powstaje. Jeśli nie pasuje do tego, co już jest w piecu, nic nie powstaje. |
| `recipe` | `str` | nie | ID receptury. |

## furnace_extract

Gracz wyjął gotowy produkt z pieca i otrzymuje za to doświadczenie. Zdarzenie występuje raz dla każdej użytej receptury.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 187 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Piec. |
| `recipe` | `str` | nie | ID receptury. |
| `item` | `item` | nie | Wszystko, co wyjęto. |
| `amount` | `i32` | nie | Ile sztuk wyjęto. |
| `xp` | `i32` | tak | Doświadczenie. |

## brew_fuel

Statyw alchemiczny ma pobrać paliwo. Po anulowaniu paliwo zostaje, a statyw zapyta ponownie w następnym ticku.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 188 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Statyw alchemiczny. |
| `item` | `item` | nie | Paliwo przed pobraniem sztuki. |
| `power` | `i32` | tak | Na ile warzeń wystarcza. |
| `consume` | `bool` | tak | Czy zużywa jedną sztukę paliwa. |

## enchant_offers

Stół do zaklinania ma pokazać graczowi, co można zrobić z przedmiotem. Po anulowaniu nie pojawiają się żadne propozycje.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 189 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `info` | `nbt` | nie | Informacje o menu zwracane przez `menu_info`. |
| `item` | `item` | nie | Przedmiot w stole. |
| `offers` | `nbt` | tak | `offers`, lista trzech złożonych tagów z `enchantment`, czyli ID zaklęcia, `level` i `cost`, czyli wymaganym poziomem doświadczenia. Pusty tag oznacza brak propozycji. |
| `shelves` | `i32` | nie | Liczba biblioteczek przy stole. |
| `allowed` | `bool` | tak | Czy stół daje propozycje dla przedmiotu. Pojawia się tylko na serwerze z wtyczką stworzoną dla Paper i tylko dla przedmiotu, którego stół nie przyjmuje, na przykład już zaklętego. Ma wtedy wartość fałsz: `offers` to propozycje, które stół by dał, i nie pokazuje żadnej z nich, dopóki handler nie ustawi prawdy. Opcjonalne. |

## enchant_item

Gracz zaklina przedmiot przy stole do zaklinania. Po anulowaniu przedmiot, poziomy i lazuryt pozostają bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 190 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `info` | `nbt` | nie | Informacje o menu zwracane przez `menu_info`. |
| `item` | `item` | nie | Przedmiot. |
| `cost` | `i32` | tak | Wymagany poziom doświadczenia. Zużywa się ich mniej. |
| `button` | `i32` | nie | Wybrana propozycja, od 0 do 2. |
| `enchantments` | `nbt` | tak | Poziom każdego otrzymywanego zaklęcia według jego ID. |
| `hint` | `str` | nie | Zaklęcie pokazane w propozycji. Opcjonalne. |
| `hint_level` | `i32` | nie | Pokazany poziom. Opcjonalne. |

## trade_select

Gracz wybiera ofertę w menu handlarza, co przenosi do niego zapłatę z ekwipunku. Po anulowaniu zapłata zostaje w ekwipunku.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 191 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `info` | `nbt` | nie | Informacje o menu zwracane przez `menu_info`. |
| `index` | `i32` | nie | Pozycja oferty, licząc od 0. Może wskazywać ofertę, której nie ma. |

## entity_add

Byt pojawił się w swoim świecie: utworzony, wczytany z chunkiem lub przybyły z innego świata. Zdarzenie występuje pod koniec ticka dla bytów, które nadal tam są.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 192 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat bytu. |

## merchant_offer

Osadnik lub wędrowny handlarz ma otrzymać kolejną ofertę. Po anulowaniu oferta się nie pojawi.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 193 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Osadnik lub handlarz. |
| `offer` | `nbt` | tak | Oferta w postaci zapisywanej przez grę: `buy`, `buyB`, `sell` i pozostałe pola. |

## xp_bottle

Butelka z zaklęciem się rozbiła i ma oddać doświadczenie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 194 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Butelka. |
| `hit` | [`handle:entity`](README.md#handles) | nie | Trafiony byt. Opcjonalne. |
| `pos` | `block_pos` | nie | Trafiony blok. Opcjonalne. |
| `face` | [`enum:Face`](types.md#face) | nie | Ściana tego bloku. Opcjonalne. |
| `xp` | `i32` | tak | Doświadczenie, 0 oznacza brak. |
| `shows` | `bool` | tak | Czy widać i słychać jej rozprysk. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Opcjonalne. |

## item_merge

Leżący przedmiot ma się połączyć z innym tego samego rodzaju. Po anulowaniu pozostają osobno, a zdarzenie powtarza się, dopóki leżą blisko siebie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 195 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Przedmiot, który dołącza do drugiego. |
| `target` | [`handle:entity`](README.md#handles) | nie | Drugi przedmiot. |

## cloud_apply

Chmura efektów, na przykład z trwałej mikstury, ma nadać efekty tym, którzy się w niej znajdują.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 196 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Chmura. |
| `targets` | [`list:handle:entity`](README.md#handles) | tak | Kto otrzymuje jej efekty. Funkcja obsługi może usunąć część z nich i dodać innych z tego samego świata. Lista jest pusta, jeśli nikt w chmurze ich nie otrzymuje. |

## entity_moved

Byt, który nie jest graczem, ma natychmiast znaleźć się gdzie indziej: przez `/teleport` albo samodzielnie, jak enderman, shulker lub oswojone zwierzę. Zdarzenie nie dotyczy portali ani teleportacji przez wtyczki.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 197 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajduje się byt. |
| `from` | `vec3` | nie | Położenie stosu. |
| `to_world` | [`handle:world`](README.md#handles) | tak | Świat, do którego byt przechodzi. |
| `to` | `vec3` | tak | Miejsce w tym świecie. |

## portal_touch

Gracz lub inny byt znajduje się w portalu. Zdarzenie występuje wtedy pod koniec każdego ticka i wskazuje jeden z bloków portalu. Po anulowaniu ten czas nie wlicza się do oczekiwania na przejście.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 198 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Gracz lub byt. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat bytu. |
| `pos` | `block_pos` | nie | Blok portalu. |
| `kind` | `str` | nie | `nether`, `end` lub `gateway`. |

## arrow_pickup

Gracz ma podnieść strzałę lub trójząb. Po anulowaniu pozostają na swoim miejscu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 199 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Strzała lub trójząb. |
| `item` | `item` | tak | Co otrzymuje gracz. |

## player_exhaustion

To, co gracz zrobił lub co mu się przydarzyło, ma zwiększyć jego głód.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 200 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `why` | `str` | nie | `mined`, `hunger`, `hurt`, `attack`, `jump`, `sprint_jump`, `swim`, `under_water`, `on_water`, `sprint`, `sneak`, `walk`, `healing`, `enchantment` lub `unknown`. |
| `amount` | `f32` | tak | Ile. Przy 4 traci punkt nasycenia lub najedzenia. |

## orb_pickup

Gracz ma zebrać kulę doświadczenia. Po anulowaniu kula zostaje na miejscu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 201 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Kula. |

## block_ignite

Ma zapłonąć ogień w miejscu, gdzie go nie było, albo gracz ma zapalić świecę lub ognisko. Ogień umieszczony przez wtyczkę lub polecenie nie wywołuje tego zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 202 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok, który się zmienia. |
| `state` | `u32` | tak | ID stanu bloku, w jaki się zmieni, nadane w czasie działania serwera. |
| `was` | `u32` | nie | ID obecnego stanu bloku nadane w czasie działania serwera. |
| `cause` | `i32` | nie | Co to powoduje, z numeracją przyczyn taką jak w `world_guards_set`. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |
| `from` | `block_pos` | nie | Blok, od którego to pochodzi, jeśli taki jest. Opcjonalne. |
| `item` | `str` | nie | Czym gracz to zapala, na przykład `minecraft:flint_and_steel`. Opcjonalne. |

## block_burn

Ogień ma spalić blok.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 203 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok, który się zmienia. |
| `was` | `u32` | nie | ID obecnego stanu bloku nadane w czasie działania serwera. |
| `cause` | `i32` | nie | Co to powoduje, z numeracją przyczyn taką jak w `world_guards_set`. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |
| `from` | `block_pos` | nie | Blok, od którego to pochodzi, jeśli taki jest. Opcjonalne. |

## block_spread

Blok ma się rozprzestrzenić w inne miejsce, tak jak ogień, trawa i grzyby.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 204 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok, który się zmienia. |
| `state` | `u32` | tak | ID stanu bloku, w jaki się zmieni, nadane w czasie działania serwera. |
| `was` | `u32` | nie | ID obecnego stanu bloku nadane w czasie działania serwera. |
| `cause` | `i32` | nie | Co to powoduje, z numeracją przyczyn taką jak w `world_guards_set`. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |
| `from` | `block_pos` | nie | Blok, od którego to pochodzi, jeśli taki jest. Opcjonalne. |

## block_formed

Ma powstać blok: śnieg i lód na mrozie, kamień w miejscu zetknięcia lawy z wodą, beton, starzejąca się miedź oraz to, co zostawia śnieżny golem lub zaklęcie Mroźny piechur.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 205 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok, który się zmienia. |
| `state` | `u32` | tak | ID stanu bloku, w jaki się zmieni, nadane w czasie działania serwera. |
| `was` | `u32` | nie | ID obecnego stanu bloku nadane w czasie działania serwera. |
| `cause` | `i32` | nie | Co to powoduje, z numeracją przyczyn taką jak w `world_guards_set`. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |
| `from` | `block_pos` | nie | Blok, od którego to pochodzi, jeśli taki jest. Opcjonalne. |

## block_fade

Blok ma stopnieć, obumrzeć, wyschnąć lub zgasnąć. Dotyczy lodu i śniegu, trawy, koralowców, pola uprawnego, liści i ognia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 206 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok, który się zmienia. |
| `state` | `u32` | tak | ID stanu bloku, w jaki się zmieni, nadane w czasie działania serwera. |
| `was` | `u32` | nie | ID obecnego stanu bloku nadane w czasie działania serwera. |
| `cause` | `i32` | nie | Co to powoduje, z numeracją przyczyn taką jak w `world_guards_set`. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |
| `from` | `block_pos` | nie | Blok, od którego to pochodzi, jeśli taki jest. Opcjonalne. |

## block_grow

Roślina ma urosnąć o jeden etap lub blok. Drzewa i inne rośliny, które tworzą wiele bloków naraz, nie wywołują tego zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 207 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok, który się zmienia. |
| `state` | `u32` | tak | ID stanu bloku, w jaki się zmieni, nadane w czasie działania serwera. |
| `was` | `u32` | nie | ID obecnego stanu bloku nadane w czasie działania serwera. |
| `cause` | `i32` | nie | Co to powoduje, z numeracją przyczyn taką jak w `world_guards_set`. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |
| `from` | `block_pos` | nie | Blok, od którego to pochodzi, jeśli taki jest. Opcjonalne. |

## fluid_flow

Woda lub lawa ma przepłynąć z jednego bloku do następnego.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 208 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok, który się zmienia. |
| `was` | `u32` | nie | ID obecnego stanu bloku nadane w czasie działania serwera. |
| `cause` | `i32` | nie | Co to powoduje, z numeracją przyczyn taką jak w `world_guards_set`. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |
| `from` | `block_pos` | nie | Blok, od którego to pochodzi, jeśli taki jest. Opcjonalne. |

## structure_grow

Ma wyrosnąć wiele bloków naraz: drzewo, wielki grzyb lub to, co tworzy mączka kostna. Żadnego z nich jeszcze nie ma.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 209 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Rosnący blok. |
| `feature` | `str` | nie | Element terenu, o który chodzi, np. `minecraft:fancy_oak`, lub pusta wartość, jeśli go nie ma. |
| `meal` | `bool` | nie | Czy powoduje to mączka kostna. |
| `states` | `nbt` | tak | `blocks`, po cztery wartości int na każdy zmieniany blok: x, y i z oraz ID nowego stanu bloku nadane w czasie działania serwera. To, co usunie funkcja obsługi, pozostaje bez zmian. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## block_dispense

Dozownik lub podajnik ma użyć przedmiotu. Po anulowaniu przedmiot pozostaje w środku. Przeniesienie przedmiotu przez podajnik do pojemnika wywołuje zamiast tego `item_move`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 210 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Dozownik lub podajnik. |
| `item` | `item` | tak | Jedna sztuka wylosowanego przedmiotu. Inny przedmiot o takim samym działaniu zostanie użyty zamiast niego kosztem jednej wylosowanej sztuki. Przedmiot o innym działaniu zostanie użyty osobno: zdarzenie wystąpi dla niego ponownie i nic się nie zużyje. |
| `slot` | `i32` | nie | Slot, w którym się znajduje, od 0 do 8. |
| `count` | `i32` | nie | Ile sztuk znajduje się w slocie. |
| `behavior` | `str` | nie | Co się z nim dzieje, np. `minecraft:shoot_projectile` lub `minecraft:drop_item`. |
| `to` | `block_pos` | nie | Blok przed nim. |
| `dropper` | `bool` | nie | Czy jest to podajnik. |
| `velocity` | `vec3` | tak | Prędkość przedmiotu, tylko gdy jest wyrzucany. Opcjonalne. |
| `wearer` | `nbt` | nie | Kto miałby go założyć, tylko jeśli ktoś taki jest, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## sign_change

Gracz ma napisać coś na tabliczce. Po anulowaniu pozostaje poprzedni tekst.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 211 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Tabliczka. |
| `front` | `bool` | nie | Czy jest to przód tabliczki. |
| `lines` | `nbt` | tak | `lines`, cztery wiersze od góry, każdy jako komponent tekstowy w NBT. |

## portal_create

Ma powstać portal: zapalony w ramie, zbudowany tam, dokąd prowadzi inny, lub platforma w Endzie. Jeśli portal nie powstanie, ten, kto miał przez niego przejść, zostaje na miejscu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 212 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Najniższy narożnik wnętrza portalu do Netheru lub środek platformy. |
| `reason` | `str` | nie | `fire`, `nether_pair` lub `end_platform`. |
| `states` | `nbt` | tak | `blocks`, po cztery wartości int na każdy zmieniany blok: x, y i z oraz ID nowego stanu bloku nadane w czasie działania serwera. To, co usunie funkcja obsługi, pozostaje bez zmian. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## sponge_absorb

Gąbka ma wchłonąć otaczającą ją wodę. Po anulowaniu woda zostaje, a gąbka pozostaje sucha.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 213 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Gąbka. |
| `states` | `nbt` | tak | `blocks`, po cztery wartości int na każdy zmieniany blok: x, y i z oraz ID nowego stanu bloku nadane w czasie działania serwera. To, co usunie funkcja obsługi, pozostaje bez zmian. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## cauldron_change

Kocioł ma się napełnić lub opróżnić. Po anulowaniu kocioł i użyty na nim przedmiot pozostają bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 214 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Kocioł. |
| `was` | `u32` | nie | ID obecnego stanu bloku nadane w czasie działania serwera. |
| `state` | `u32` | tak | ID stanu bloku, w jaki się zmieni, nadane w czasie działania serwera. |
| `reason` | `str` | nie | `bucket_fill`, `bucket_empty`, `bottle_fill`, `bottle_empty`, `banner_wash`, `armor_wash`, `shulker_wash`, `extinguish`, gdy ktoś płonący gasi się w kotle, lub `natural_fill`. W nazwach z wiadrem lub butelką chodzi o napełnianie i opróżnianie tych naczyń, a nie kotła. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## tnt_prime

Blok TNT ma zostać odpalony. Po anulowaniu blok pozostaje, także wtedy, gdy zniszczyłby go ogień lub eksplozja. Ogień próbuje ponownie i za każdym razem znów wywołuje to zdarzenie. Jeśli blok niszczy gracz, i tak znika, a TNT po prostu nie zostaje odpalone.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 215 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | TNT. |
| `reason` | `str` | nie | `fire`, `redstone`, `player`, `explosion`, `projectile`, `block_break` lub `dispenser`. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |
| `from` | `block_pos` | nie | Dozownik lub ogień, który je odpalił, jeśli tak było. Opcjonalne. |
| `direct` | [`handle:entity`](README.md#handles) | nie | Byt, który sam je odpalił, np. strzała lub inne TNT, które wybuchło. Opcjonalne. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Opcjonalne. |

## chunk_view

Do gracza wysłano chunki albo zostawił on za sobą takie, o których jego klient zapomina. Zdarzenie występuje pod koniec ticka, więc to, co wtyczka wtedy wyśle, dotrze po nich.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 216 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajdują się chunki. |
| `sent` | `bool` | nie | Czy je wysłano, a nie pozostawiono. |
| `chunks` | `nbt` | nie | `chunks`, po dwie wartości int na każdy: X i Z, w chunkach. |

## game_event

Stało się coś, co mogą usłyszeć sculkowe czujniki, strażnicy i otuszki, na przykład krok lub postawienie bloku. Po anulowaniu nikt z nich tego nie słyszy, ale samo zdarzenie w grze pozostaje w mocy. Występuje bardzo często, więc rób w nim jak najmniej.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 217 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok, w którym się to dzieje. |
| `at` | `vec3` | nie | Dokładne miejsce. |
| `event` | `str` | nie | Zdarzenie gry, np. `minecraft:step`. |
| `radius` | `i32` | tak | Z jakiej odległości to słychać, w blokach. Najwyżej 128. |
| `actor` | `nbt` | nie | Kto je wywołał, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## rule_change

Polecenie, gracz lub wtyczka ma zmienić regułę gry. Po anulowaniu reguła pozostaje bez zmian. W przypadku zmian dokonanych przez wtyczki zdarzenie występuje po zakończeniu ticka.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 218 | 1.193 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym jest zmieniający. Reguła zmienia się we wszystkich światach, ale `pvp` i `spawn_mobs` tylko w tym, jeśli utworzyła go wtyczka. |
| `rule` | `str` | nie | Reguła, np. `keep_inventory`. |
| `was` | `i32` | nie | Obecna wartość. Dla reguły włączanej lub wyłączanej 1 lub 0. |
| `value` | `i32` | tak | Nowa wartość. Niedozwolona wartość jest zastępowana najbliższą dozwoloną. |
| `reason` | `str` | nie | `command`, `screen` dla ekranu reguł w kliencie lub `plugin`. |
| `actor` | `nbt` | nie | Gracz lub byt, który ją zmienia, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## time_skip

Zegar świata ma przeskoczyć z powodu polecenia, wtyczki lub dlatego, że wszyscy spali. Po anulowaniu zegar pozostaje bez zmian. W przypadku zmian dokonanych przez wtyczki zdarzenie występuje po zakończeniu ticka.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 219 | 1.193 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, którego gracze spali lub który zmienia wtyczka, albo świat osoby, która wykonała polecenie. |
| `clock` | `str` | nie | Zegar, np. `minecraft:overworld`. |
| `reason` | `str` | nie | `command`, `sleep` lub `plugin`. |
| `time` | `i64` | nie | Obecna liczba ticków zegara. |
| `amount` | `i64` | tak | O ile ticków przeskakuje, wstecz przy wartości ujemnej. |

## chunk_entities

Byty chunka pojawiły się w świecie albo mają zostać zapisane i opuścić go wraz z chunkiem. Mogą się pojawić kilka ticków po `chunk_load`. Zdarzenie występuje także dla chunka bez bytów.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 220 | 1.193 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `x` | `i32` | nie | Współrzędna X chunka, w chunkach. |
| `z` | `i32` | nie | Współrzędna Z chunka, w chunkach. |
| `loaded` | `bool` | nie | Czy się pojawiły, a nie znikają. |
| `entities` | [`list:handle:entity`](README.md#handles) | nie | Byty, które się w nim znajdują. |

## fluid_change

Woda lub lawa, która nie jest już zasilana, ma opaść lub wyschnąć. Po anulowaniu jej poziom się nie zmienia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 221 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Płyn. |
| `was` | `u32` | nie | ID stanu bloku nadane w czasie działania serwera. |
| `state` | `u32` | tak | ID stanu bloku, w jaki się zmieni, nadane w czasie działania serwera. |
| `cause` | `i32` | nie | Co ją zmienia, wartość `CAUSE_`. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## world_load

Otwarto świat podczas działania serwera. Zdarzenie występuje po zakończeniu wywołania, które go otworzyło, także dla tej wtyczki. Jeśli do tego czasu świat zostanie ponownie zamknięty, nie wystąpi ani to zdarzenie, ani `world_unload`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 222 | 1.193 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `name` | `str` | nie | ID wtyczki. |
| `plugin` | `str` | nie | ID wtyczki, która go otworzyła. |

## world_unload

Zamknięto świat podczas działania serwera i już go nie ma. Zdarzenie występuje po zakończeniu wywołania, które go zamknęło, także dla tej wtyczki.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 223 | 1.193 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Uchwyt, który miał świat. |
| `name` | `str` | nie | ID wtyczki. |
| `plugin` | `str` | nie | ID wtyczki, która go zamknęła. |

## terrain_wanted

Chunki światów otwartych przez wtyczkę z `made` czekają na nią. Wtyczka pobiera je za pomocą `terrain_next` i na każdy odpowiada przez `terrain_make`. Zdarzenie występuje między tickami, a także w środku ticka, jeśli serwer nie może kontynuować bez chunka. Jeśli wtyczka zostawi czekające chunki, serwer zapyta o nie ponownie sekundę później.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 224 | 1.193 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `plugin` | `str` | nie | ID wtyczki, na którą czekają. |

## map_ready

Mapa została utworzona lub odczytana po raz pierwszy od uruchomienia serwera. Zdarzenie występuje pod koniec ticka.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 225 | 1.193 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `map` | `i32` | nie | Numer mapy. |

## map_wanted

Gracz ma mapę rysowaną przez wtyczkę w ekwipunku lub w pobliskiej ramce. Zdarzenie występuje pod koniec każdego ticka dla każdej z nich, a dla mapy w ramce co dziesiąty tick.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 226 | 1.193 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `map` | `i32` | nie | Numer mapy. |
| `whole` | `bool` | nie | Czy gracz nigdy jej nie otrzymał. |
| `due` | `bool` | nie | Czy nadeszła kolej na wysłanie graczowi jej zawartości, co piąty raz. |

## loot_generate

Wylosowano z tabeli łupów zawartość skrzyni, innego pojemnika lub pojazdu ze skrzynią, ponieważ ktoś go otwiera lub coś do niego zagląda, i ma ona trafić do środka. Po anulowaniu pojemnik pozostaje pusty.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 227 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Pojemnik lub blok, w którym znajduje się pojazd. |
| `at` | `vec3` | nie | Miejsce, dla którego losowane są łupy: środek pojemnika lub pozycja pojazdu. |
| `table` | `str` | nie | Tabela łupów, np. `minecraft:chests/simple_dungeon`. |
| `items` | `list:item` | tak | Co wylosowano, zanim zostanie podzielone i rozłożone po slotach. |
| `luck` | `f32` | nie | Szczęście użyte przy losowaniu. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Pojazd, jeśli o niego chodzi. Opcjonalne. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## crafter_craft

Wytwarzacz ma coś wytworzyć. Po anulowaniu jego zawartość pozostaje.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 228 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Wytwarzacz. |
| `recipe` | `str` | nie | Receptura. |
| `result` | `item` | tak | Co wytwarza. |

## block_cook

Jedzenie zaczyna się piec na ognisku lub jest tam gotowe albo statyw alchemiczny zaczyna warzenie. Po anulowaniu gotowe jedzenie zostaje na ognisku, a zdarzenie wystąpi ponownie w następnym ticku. Dla czynności, która się dopiero zaczyna, anulowanie nic nie zmienia. Piece mają `furnace_start` i `furnace_smelt`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 229 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Ognisko lub statyw alchemiczny. |
| `what` | `str` | nie | `campfire_start`, `campfire` dla gotowego jedzenia lub `brewing_start`. |
| `item` | `item` | nie | Jedzenie lub składnik tego, co jest warzone. |
| `result` | `item` | tak | Co powstaje z gotowego jedzenia. Opcjonalne. |
| `recipe` | `str` | nie | Receptura lub pusta wartość w przypadku statywu alchemicznego. |
| `slot` | `i32` | nie | Slot ogniska lub statywu alchemicznego, w którym się znajduje. |
| `ticks` | `i32` | tak | Ile ticków to potrwa od tej chwili, w przypadku czynności, która się zaczyna. |
| `total` | `i32` | tak | Ile ticków strzałka statywu alchemicznego przyjmuje za całość. |
| `source` | `str` | nie | Typ bytu, który położył jedzenie na ognisku, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto to tam położył, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## block_destroy

Blok ma się zniszczyć, choć nikt go nie wydobywa, na przykład pochodnia bez ściany, roślina zalana wodą lub blok niszczony poleceniem. Po anulowaniu blok pozostaje.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 230 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok. |
| `was` | `u32` | nie | ID obecnego stanu bloku nadane w czasie działania serwera. |
| `state` | `u32` | nie | ID stanu bloku, który po nim zostaje, nadane w czasie działania serwera: powietrze lub woda, w której stał. |
| `effect` | `u32` | tak | ID stanu bloku, którego cząsteczki i dźwięk zostaną odtworzone, nadane w czasie działania serwera. Powietrze ich nie ma. |
| `drops` | `bool` | tak | Czy wypadają z niego przedmioty. |
| `source` | `str` | nie | Typ bytu, który za tym stoi, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto za tym stoi, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## block_ring

Blok muzyczny ma zagrać, dzwon ma zadzwonić albo dzwon po uderzeniu pokazuje pobliskich najeźdźców. Anulowanie wycisza dwa pierwsze.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 231 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok. |
| `what` | `str` | nie | `note`, `bell` lub `resonate` w przypadku najeźdźców. |
| `instrument` | `str` | tak | Instrument bloku muzycznego o nazwie takiej jak w stanie bloku, np. `harp`. Opcjonalne. |
| `note` | `i32` | tak | Nuta od 0 do 24. Opcjonalne. |
| `side` | [`enum:Face`](types.md#face) | nie | Strona, z której uderzono w dzwon. Opcjonalne. |
| `entities` | [`list:handle:entity`](README.md#handles) | tak | Najeźdźcy, którzy się podświetlą. Zostaną tylko ci spośród nich, których pozostawi funkcja obsługi. Opcjonalne. |
| `source` | `str` | nie | Typ bytu, który uderza w dzwon, np. `minecraft:player`, lub pusta wartość, jeśli go nie ma. |
| `actor` | `nbt` | nie | Kto w niego uderza, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## lectern_take

Gracz zabiera książkę z pulpitu. Po anulowaniu zostaje ona na miejscu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 232 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Pulpit. |
| `item` | `item` | nie | Książka. |

## book_edit

Gracz napisał coś w książce lub ją podpisał, a serwer ma to zapisać. Po anulowaniu książka pozostaje taka, jaka była.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 233 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `slot` | `i32` | nie | Slot paska szybkiego dostępu z książką, licząc od 0, lub 40 dla drugiej ręki. |
| `before` | `item` | nie | Książka przed zmianą. |
| `after` | `item` | tak | Książka po zmianie. |
| `signing` | `bool` | nie | Czy gracz ją podpisał, przez co staje się zapisaną książką. |

## player_game_mode

Tryb gry gracza ma się zmienić. Po anulowaniu pozostaje obecny.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 234 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `from` | [`enum:GameMode`](types.md#gamemode) | nie | Obecny tryb gry. |
| `to` | [`enum:GameMode`](types.md#gamemode) | nie | Tryb gry po zmianie. |
| `cause` | `str` | nie | Powód: `command`, `switcher` dla menu zmiany trybu w kliencie, `default` dla trybu nadawanego przez serwer wszystkim, `hardcore` dla śmierci w trybie hardcore lub `plugin`. |
| `message` | `text` | tak | Co zobaczy osoba, która wydała polecenie, jeśli zdarzenie zostanie anulowane. Bez tego pola nie zobaczy nic. Opcjonalne. |

## player_jump

Gracz podskoczył. Zdarzenie występuje przed `player_move` dla tego samego ruchu. Anulowanie cofa gracza i przywraca kierunek patrzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 235 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `from` | `vec3` | nie | Poprzednia pozycja gracza. |
| `to` | `vec3` | nie | Docelowa pozycja gracza. |
| `from_yaw` | `f32` | nie | Poprzedni kąt obrotu w poziomie. |
| `from_pitch` | `f32` | nie | Poprzedni kąt patrzenia w pionie. |
| `to_yaw` | `f32` | nie | Nowy kąt obrotu w poziomie. |
| `to_pitch` | `f32` | nie | Nowy kąt patrzenia w pionie. |

## elytra_boost

Szybujący gracz ma użyć fajerwerku, aby przyspieszyć. Po anulowaniu nic się nie zmienia, a fajerwerk zostaje w ręce.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 236 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | nie | Stos, z którego pochodzi fajerwerk. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka, która go trzyma. |
| `uuid` | `str` | nie | UUID, które będzie miał fajerwerk jako byt. Nie ma go jeszcze w świecie. |
| `entity_id` | `i32` | nie | Numer, pod którym będą go znać klienci. |
| `nbt` | `nbt` | nie | Dane, które zapisze fajerwerk. |
| `spends` | `bool` | tak | Czy fajerwerk jest pobierany ze stosu. |

## egg_throw

Jajko rzucone przez gracza w coś trafiło, niezależnie od tego, czy coś się z niego wykluje.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 237 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Kto je rzucił. |
| `uuid` | `str` | nie | UUID jajka jako bytu. |
| `entity_id` | `i32` | nie | Numer, pod którym znali je klienci. |
| `nbt` | `nbt` | nie | Zapisane dane jajka. |
| `hatches` | `bool` | tak | Czy coś się wykluwa. |
| `count` | `i32` | tak | Ile stworzeń się wykluwa, najwyżej 127. |

## sign_open

Gracz ma edytować tabliczkę, a jego klient ma otworzyć edytor. Po anulowaniu edytor się nie otworzy.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 238 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Tabliczka. |
| `front` | `bool` | nie | Czy gracz będzie pisać z przodu. |
| `cause` | `str` | nie | Powód: `place` dla właśnie postawionej tabliczki, `use` dla klikniętej lub `plugin` dla otwartej przez wtyczkę. |

## deep_sleep

Gracz spał wystarczająco długo, aby pomóc w przespaniu nocy. Po anulowaniu nie jest wliczany, dopóki nie wstanie i nie położy się ponownie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 239 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |

## flower_pot

Gracz ma włożyć roślinę do doniczki lub ją wyjąć. Po anulowaniu doniczka i trzymany przedmiot pozostają bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 240 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Doniczka. |
| `item` | `item` | nie | Roślina. |
| `places` | `bool` | nie | Czy jest wkładana, a nie wyjmowana. |

## move_failed

Serwer ma odrzucić ruch gracza i cofnąć go.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 241 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `from` | `vec3` | nie | Poprzednia pozycja gracza. |
| `to` | `vec3` | nie | Docelowa pozycja gracza. |
| `from_yaw` | `f32` | nie | Poprzedni kąt obrotu w poziomie. |
| `from_pitch` | `f32` | nie | Poprzedni kąt patrzenia w pionie. |
| `to_yaw` | `f32` | nie | Nowy kąt obrotu w poziomie. |
| `to_pitch` | `f32` | nie | Nowy kąt patrzenia w pionie. |
| `reason` | `str` | nie | Powód: `too_quickly`, `wrongly`, gdy serwer wylicza inne miejsce niż klient, lub `into_block`. |
| `allowed` | `bool` | tak | Ustaw true, aby mimo wszystko przyjąć ruch. |
| `logged` | `bool` | tak | Czy serwer zapisze ostrzeżenie w dzienniku. Dla `into_block` go nie ma. |

## player_velocity

Serwer ma poinformować klienta gracza o jego ruchu, np. po trafieniu, wybuchu lub pchnięciu przez wtyczkę. Po anulowaniu klient tego nie otrzymuje i porusza się jak dotąd. Serwer zachowuje ruch i w każdym ticku pyta ponownie o to, co z niego zostało, dopóki zdarzenie jest anulowane.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 242 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `velocity` | `vec3` | tak | Prędkość gracza w blokach na tick. |
| `before` | `vec3` | nie | Ruch sprzed trafienia, którego dotyczy zdarzenie. W innych przypadkach pole jest pomijane. Opcjonalne. |

## player_riptide

Gracz puszcza trójząb z zaklęciem Torpeda i ma zostać pociągnięty. Jego klient już sam to rozpoczął, więc anulowanie zapobiega temu tylko po stronie serwera.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 243 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | nie | Trójząb. |
| `velocity` | `vec3` | nie | O ile zmienia się prędkość gracza, w blokach na tick. |

## advancement_done

Gracz ukończył postęp. Następnie otrzymuje nagrody, a potem dowiadują się o tym wszyscy. Zdarzenie obejmuje też postępy, które dają tylko receptury.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 244 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `advancement` | `str` | nie | ID postępu. |
| `message` | `text` | tak | Wiadomość dla wszystkich. Pole pomijane, jeśli postęp nie jest ogłaszany. Jest obecne także wtedy, gdy reguła gry `show_advancement_messages` jest wyłączona i nikt nie otrzymuje wiadomości. Opcjonalne. |

## advancement_criterion

Gracz spełnił jedno z kryteriów postępu albo mu je odebrano. Anulowanie cofa tę zmianę, zanim postęp zostanie dzięki niej ukończony.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 245 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `advancement` | `str` | nie | ID postępu. |
| `criterion` | `str` | nie | Nazwa kryterium. |
| `granted` | `bool` | nie | Czy gracz je otrzymał. Wartość false, gdy jest odbierane. |

## block_harvest

Gracz ma zebrać jagody z krzaka słodkich jagód lub z jaskiniowych pnączy, a sama roślina zostaje. Po anulowaniu jagody pozostają na roślinie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 246 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Krzak lub pnącze. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka, której używa gracz. |
| `items` | `list:item` | tak | Co zostaje zebrane. |

## bucket_entity

Gracz ma zabrać do wiadra rybę, aksolotla, kijankę lub siarkową kostkę. Po anulowaniu stworzenie zostaje na miejscu, a wiadro się nie zmienia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 247 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mob. |
| `item` | `item` | nie | Wiadro trzymane przez gracza. |
| `result` | `item` | nie | Wiadro z mobem w środku. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka trzymająca wiadro. |

## recipe_discover

Gracz ma otrzymać w książce receptur recepturę, której nie miał. Po anulowaniu receptura się w niej nie pojawi.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 248 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `recipe` | `str` | nie | ID receptury. |
| `notify` | `bool` | tak | Czy klient gracza ją pokaże. |

## inventory_slot_change

Zmieniła się zawartość slotu we własnym ekwipunku gracza, niezależnie od przyczyny. Serwer zauważa to podczas aktualizowania klienta gracza, więc dwie zmiany slotu przed aktualizacją dają jedno zdarzenie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 249 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `slot` | `i32` | nie | Slot z numeracją taką jak w wywołaniach dotyczących ekwipunku. |
| `raw_slot` | `i32` | nie | Slot w otwartym menu lub w menu własnego ekwipunku. |
| `old` | `item` | nie | Poprzednia zawartość. Pole pomijane, jeśli slot był pusty. Opcjonalne. |
| `item` | `item` | nie | Obecna zawartość. Pole pomijane, jeśli slot jest pusty. Opcjonalne. |
| `triggers` | `bool` | tak | Czy dowiadują się o tym postępy sprawdzające ekwipunek. |

## container_closing

Menu otwarte przez gracza ma zostać zamknięte. Wszystko jest jeszcze w slotach i na kursorze. To, co wyjmie funkcja obsługi, nie wróci do gracza.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 250 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `info` | `nbt` | nie | Informacje o menu zwracane przez `menu_info`. |
| `reason` | `str` | nie | Powód zamknięcia, taki jak w `container_close`. |

## player_op_change

Zmienił się poziom operatora gracza będącego na serwerze, niezależnie od przyczyny. Serwer zapomniał wcześniejsze odpowiedzi o jego uprawnieniach, a to, co funkcja obsługi ustawi za pomocą `player_set_permissions`, obowiązuje dla wysyłanych mu teraz poleceń i decyduje, czy dowie się o poleceniu, które to spowodowało. Jeśli polecenie wykonała wtyczka w swoim wywołaniu, zdarzenie następuje po jego zakończeniu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 251 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `old_level` | `i32` | nie | Poprzedni poziom, 0 oznacza brak. |
| `new_level` | `i32` | nie | Obecny poziom, 0 oznacza brak. |

## player_arriving

Dołączający gracz ma otrzymać pierwszą listę poleceń. Jest już na serwerze, ale nikt inny jeszcze o tym nie wie, a `player_join` wystąpi później. To, co funkcja obsługi ustawi za pomocą `player_set_permissions`, obowiązuje dla tej listy, wysyłanej jeden raz. Zdarzenie dotyczy także gracza zachowanego przy restarcie na gorąco.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 252 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |

## entity_act

Mob, gracz lub inny byt ma coś zrobić albo właśnie zaczął. `act` określa, co to jest. Przewodnik po zdarzeniach wymienia wszystkie czynności wraz ze znaczeniem pozostałych pól. Anulowanie zapobiega czynności.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 253 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajduje się byt. |
| `act` | `str` | nie | Co robi, np. `fall_in_love` lub `cast_spell`. |
| `other` | [`handle:entity`](README.md#handles) | nie | Drugi byt biorący udział w czynności, na przykład gracz, który nakarmił moba. Opcjonalne. |
| `at` | `vec3` | nie | Miejsce, jeśli czynność je ma. Opcjonalne. |
| `word` | `str` | tak | Słowo związane z czynnością, np. nowy zawód osadnika. Puste, jeśli czynność go nie ma. |
| `amount` | `f64` | tak | Liczba związana z czynnością, na przykład czas w tickach. 0, jeśli czynność jej nie ma. |
| `was` | `f64` | nie | Poprzednia wartość liczby, jeśli czynność ją zmienia, np. gniew strażnika. Opcjonalne. |
| `data` | `nbt` | tak | Przedmiot, oferta handlowa lub tekst, którego dotyczy czynność, w postaci, w jakiej jest zapisywany. Opcjonalne. |

## entity_go

Mob ma się przemieścić. `act` określa sposób: `find_path`, `jump` lub w przypadku szlamu `wander`, `swim`, `chase` albo `turn`. Anulowanie mu to uniemożliwia. Moby robią to nieustannie, więc nasłuchuj tylko tam, gdzie to potrzebne.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 254 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajduje się byt. |
| `act` | `str` | nie | Co robi. |
| `other` | [`handle:entity`](README.md#handles) | nie | Kogo ściga, w przypadku ścieżki lub pościgu szlamu. Opcjonalne. |
| `at` | `vec3` | nie | Dokąd prowadzi ścieżka. Opcjonalne. |
| `amount` | `f64` | tak | Kierunek, w który obraca się szlam, w stopniach. Dla pozostałych czynności 0. |

## player_statistic

W ostatnim ticku wzrosła jedna ze statystyk gracza. Nie dotyczy to czasów i odległości, które rosną bez przerwy. Anulowanie cofa zmianę.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 255 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `kind` | `str` | nie | Rodzaj statystyki, np. `minecraft:mined` lub `minecraft:custom`. |
| `value` | `str` | nie | Co jest liczone, np. `minecraft:stone` lub `minecraft:jump`. |
| `was` | `i32` | nie | Poprzednia wartość. |
| `now` | `i32` | nie | Obecna wartość. |

## piglin_barter

Piglin ma rzucić to, co daje w barterze. Po anulowaniu nic nie daje, a otrzymany przez niego przedmiot przepada.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 256 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Piglin. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat bytu. |
| `item` | `item` | nie | Co otrzymał. |
| `items` | `list:item` | tak | Co daje w zamian. |

## merchant_trade

Gracz ma zabrać z menu handlarza to, co daje wymiana. Kliknięcie z klawiszem Shift wywołuje zdarzenie raz dla każdej wymiany. Po anulowaniu oferta i zapłata pozostają bez zmian. W odróżnieniu od `player_trade` zdarzenie obejmuje też handlarza utworzonego przez wtyczkę, a funkcja obsługi może zmienić wymianę. Jest wywoływane jako pierwsze.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 257 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `merchant` | [`handle:entity`](README.md#handles) | nie | Osadnik lub wędrowny handlarz. Pole nie występuje dla handlarza utworzonego przez wtyczkę. Opcjonalne. |
| `offer` | `nbt` | tak | Oferta w postaci zapisywanej przez osadnika. Jej zmiana wpływa na zapłatę, a nie na to, co gracz otrzymuje. |
| `gives_xp` | `bool` | tak | Czy daje doświadczenie, także handlarzowi. |
| `counts` | `bool` | tak | Czy wymiana liczy się jako wykorzystana. |

## player_spawn_set

Ma zostać ustawiony punkt odrodzenia gracza przez łóżko, kotwicę odrodzenia, `/spawnpoint` lub inną wtyczkę. Po anulowaniu pozostaje dotychczasowy.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 258 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `why` | `str` | nie | Co go ustawia: `bed`, `anchor`, `command` lub `plugin`. |
| `world` | [`handle:world`](README.md#handles) | tak | Świat, w którym znajduje się byt. |
| `to` | `vec3` | tak | Blok. |
| `yaw` | `f32` | tak | Obrót przy odrodzeniu. |
| `pitch` | `f32` | tak | Pochylenie przy odrodzeniu. |
| `forced` | `bool` | tak | Czy odradza się tam bez łóżka i kotwicy. |
| `tells` | `bool` | tak | Czy gracz zobaczy komunikat. |
| `message` | `text` | tak | Komunikat dla gracza. |

## vehicle_meet

Łódź lub wagonik w ostatnim ticku zderzyły się z bytem lub blokiem albo byt zderzył się z nimi. Zdarzenie występuje w każdym ticku, w którym się stykają. Po anulowaniu w następnym ticku nie odpychają się nawzajem, a mob nie wsiada do wagonika. Pojazd nie przejdzie jednak przez blok.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 259 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Łódź albo wagonik. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat bytu. |
| `other` | [`handle:entity`](README.md#handles) | nie | Drugi byt, także gracz. Opcjonalne. |
| `pos` | `block_pos` | nie | Blok, jeśli to z nim się zderzył. Opcjonalne. |
| `motion` | `vec3` | nie | Ruch pojazdu w chwili zderzenia z blokiem. Opcjonalne. |
| `boards` | `bool` | nie | Czy drugi byt by wsiadł. |

## mob_move

Mob lub stojak na zbroję poruszył się lub obrócił w ostatnim ticku. Anulowanie przywraca poprzednią pozycję. Zdarzenie występuje w każdym ticku dla każdego poruszającego się moba, więc nasłuchuj tylko tam, gdzie to potrzebne.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 260 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mob lub stojak na zbroję. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat bytu. |
| `from` | `vec3` | nie | Poprzednie miejsce. |
| `to` | `vec3` | tak | Obecne miejsce. |
| `from_yaw` | `f32` | nie | Poprzedni obrót. |
| `from_pitch` | `f32` | nie | Poprzednie pochylenie. |
| `yaw` | `f32` | tak | Obecny obrót. |
| `pitch` | `f32` | tak | Obecne pochylenie. |

## vehicle_tick

Łódź lub wagonik miały swój tick, niezależnie od tego, czy się poruszyły. Zdarzenie występuje w każdym ticku dla każdego z nich, więc nasłuchuj tylko tam, gdzie to potrzebne.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 261 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Łódź albo wagonik. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat bytu. |

## entity_track

Byt zbliżył się na tyle, że gracz go widzi, albo zniknął mu z oczu. Zdarzenie występuje pod koniec ticka i wtedy pokazywane jest to, co staje się widoczne. W pierwszym przypadku anulowanie ukrywa byt przed graczem, dopóki ten nie znajdzie się poza jego zasięgiem. Drugiego przypadku nie można anulować. Dotyczy on także bytów ukrytych w ten sposób i tych, które zniknęły ze świata, ale nie występuje, gdy odchodzi sam gracz.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 262 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt, także gracz. |
| `on` | `bool` | nie | True, gdy gracz ma go zobaczyć, false, gdy już go nie widzi. |
| `gone` | `nbt` | nie | Czym był byt, jeśli zniknął ze świata: lista z jednym złożonym tagiem zawierającym `entity`, `world` i `body`, czyli zapisane dane bytu. Opcjonalne. |

## equipment_change

W ostatnim ticku zmieniło się to, co mob, stojak na zbroję lub gracz trzyma lub nosi, albo pojawił się on w świecie z wyposażeniem. Zmianą jest też uszkodzenie przedmiotu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 263 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Do kogo należy, także gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat bytu. |
| `changes` | `nbt` | nie | Lista zmian. Każda ma `slot`, np. `mainhand` lub `chest`, przedmiot `from` i przedmiot `to`. Przedmiotu brakuje, jeśli slot był lub jest pusty. |

## player_input

Gracz nacisnął lub puścił klawisz ruchu. `player_state` nadal zwraca poprzedni stan klawiszy.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 264 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `input` | `i32` | nie | Obecnie wciśnięte klawisze, po jednym bicie: 1 do przodu, 2 do tyłu, 4 w lewo, 8 w prawo, 16 skok, 32 skradanie, 64 sprint. |

## player_use_unknown

Gracz kliknął byt, którego serwer nie ma, np. wysłany przez wtyczkę tylko w pakietach. Obiekty wirtualne wywołują zamiast tego `virtual_interact`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 265 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity_id` | `i32` | nie | Numer, pod którym zna go klient gracza. |
| `attack` | `bool` | nie | Czy gracz go uderzył, a nie użył. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Użyta ręka. Pole nie występuje przy uderzeniu. Opcjonalne. |
| `at` | `vec3` | nie | Kliknięte miejsce względem bytu. Pole nie występuje przy uderzeniu. Opcjonalne. |

## mob_totem

Mob ma zginąć, o ile nie ocali go totem nieśmiertelności. Zdarzenie występuje niezależnie od tego, czy mob go trzyma, ale nie w przypadku tego, przed czym totem nigdy nie chroni, np. otchłani i `/kill`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 266 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mob. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka trzymająca totem. Pole pomijane, jeśli żadna go nie trzyma. Opcjonalne. |
| `saves` | `bool` | tak | Czy przeżyje, co zużywa totem. Funkcja obsługi może go ocalić także bez totemu. |

## object_damage

Nieożywiony byt, taki jak upuszczony przedmiot, kula doświadczenia, kryształ Endu, pocisk shulkera lub stojak na zbroję, ma otrzymać obrażenia. Łodzie i wagoniki wywołują `vehicle_damage`, wiszące byty `hanging_break`, a moby i gracze `entity_damage`. Stojak na zbroję wywołuje je także przy obrażeniach, które nic mu nie robią, ale nie przy `/kill` ani otchłani. Po anulowaniu byt nie odnosi szkody.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 267 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Co otrzymuje obrażenia. |
| `source` | [`handle:registry_entry`](README.md#handles) | nie | Typ obrażeń. |
| `attacker` | [`handle:entity`](README.md#handles) | nie | Sprawca. Opcjonalne. |
| `direct` | [`handle:entity`](README.md#handles) | nie | Co go trafiło, jeśli nie jest to `attacker`, na przykład strzała. Opcjonalne. |
| `amount` | `f32` | tak | Obrażenia. Kryształ Endu lub pocisk shulkera znika bez względu na ich wartość. Dla stojaka na zbroję liczy się tylko to, czy wynoszą 0, co nic mu nie robi. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Opcjonalne. |

## slime_pieces

Mniejsze części, na które dzieli się szlam, kostka magmy lub siarkowa kostka, są już utworzone i mają się pojawić w świecie, po `slime_split`. Pojawią się ze zmianami wprowadzonymi przez funkcję obsługi. Po anulowaniu nie powstaje żadna.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 268 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `body` | `nbt` | nie | Co się podzieliło, w postaci zwracanej przez `entity_body`, bez wyposażenia i czynności. Już tego nie ma. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat bytu. |
| `pieces` | [`list:handle:entity`](README.md#handles) | nie | Mniejsze części. |

## item_spill

Z gracza, który zginął, ma wypaść przedmiot, choć sam go nie wyrzucił: to, co miał na kursorze lub w siatce wytwarzania w chwili usuwania ze świata, albo stos dodany przez funkcję obsługi do `drops` w `player_death`. Po anulowaniu przedmiot wraca do gracza.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 269 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | tak | Stos. |
| `uuid` | `str` | nie | UUID, które będzie miał byt przedmiotu. Nie ma go jeszcze w świecie. Opcjonalne. |
| `entity_id` | `i32` | nie | Numer, pod którym będą go znać klienci. Opcjonalne. |
| `nbt` | `nbt` | tak | Dane, które zapisze ten byt, tak jak w `item_drop`. Opcjonalne. |
| `spawns` | `bool` | tak | Ustaw false, aby stos zniknął. Anulowanie ma pierwszeństwo. Opcjonalne. |

## armor_stand_death

Stojak na zbroję ma się rozpaść lub zostać zabity. Nadal ma na sobie wyposażenie. Po anulowaniu pozostaje taki, jaki był.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 270 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Stojak na zbroję. |
| `source` | [`handle:registry_entry`](README.md#handles) | nie | Typ obrażeń. |
| `attacker` | [`handle:entity`](README.md#handles) | nie | Sprawca. Opcjonalne. |
| `direct` | [`handle:entity`](README.md#handles) | nie | Co go trafiło, jeśli nie jest to `attacker`, na przykład strzała. Opcjonalne. |
| `drops` | `list:item` | tak | Co wypada: sam stojak na zbroję, jeśli rozbije go gracz lub strzała, a potem jego wyposażenie. Lista jest pusta, jeśli stojak zostaje zabity lub rozbija go gracz w trybie kreatywnym. Zawartość jego tabeli łupów wypada niezależnie od tego. |
| `xp` | `i32` | tak | Doświadczenie, które po sobie zostawia. 0, chyba że ustawi je funkcja obsługi. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Opcjonalne. |

## block_fall

Blok ma spaść: piasek, żwir, kowadło, rusztowanie, stalaktyt i podobne. Powstający z niego spadający blok jeszcze nie istnieje, a zgłasza go `entity_coming`. Po anulowaniu blok pozostaje na miejscu, dopóki coś obok się nie zmieni. O jego lądowaniu informuje `entity_change_block`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 271 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok. |
| `state` | `u32` | nie | ID stanu spadającego bloku nadane w czasie działania serwera. |
| `left` | `u32` | nie | ID stanu bloku, który po nim zostaje, nadane w czasie działania serwera: powietrze lub woda. |

## player_respawned

Gracz się odrodził i jest już na miejscu. W świecie hardcore zaraz potem przechodzi w tryb widza.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 272 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |

## player_join_place

Miejsce, w którym dołączający gracz pojawi się w grze, zanim wczytają się tamtejsze chunki. Gracza nie ma jeszcze na serwerze, ale jego uchwyt podaje już nazwę i UUID. Zdarzenie nie dotyczy gracza przeniesionego przy restarcie na gorąco.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 273 | 1.193 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie gracza. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | tak | Świat, w którym się pojawi. |
| `at` | `vec3` | tak | Miejsce w tym świecie. Pozycja poza jego granicami niczego nie zmienia. |
| `yaw` | `f32` | tak | Kierunek, w którym będzie zwrócony. |
| `pitch` | `f32` | tak | Jak bardzo w górę lub w dół. |
| `first` | `bool` | nie | Czy gracz nie ma tu zapisanych danych, więc pojawi się na spawnie świata. |

## login_profile

Ustalono, kim jest klient, na podstawie serwera sesji, dostawcy uwierzytelniania, serwera proxy lub, w trybie offline, jego własnej nazwy. Niczego innego jeszcze nie sprawdzono. Anulowanie odrzuca klienta z podanym powodem. Profil można zmienić, a bany, biała lista, wolne miejsca, lista operatorów, plik gracza i `player_login` uwzględnią wtedy nowy. Klient zostaje odrzucony także wtedy, gdy funkcja obsługi zawiedzie albo zostawi nazwę lub UUID, których żaden gracz nie może mieć. Funkcja obsługi, która musi na coś zaczekać, na przykład na bazę danych, ustawia `hold`: czeka wtedy tylko to logowanie, dopóki wtyczka nie wywoła `connection_go_on`. Następnie ta sama funkcja otrzymuje zdarzenie ponownie, z tym, co zostawiła za pierwszym razem, a po niej kolejne. Może wstrzymać je jeszcze raz. Logowanie trwa najwyżej 30 sekund. Po tym czasie klient zostaje odrzucony, podobnie jak wtedy, gdy wstrzymująca go wtyczka zostanie wyłączona lub przeładowana.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 274 | 1.193 | net | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. Uchwyt podaje nazwę i UUID, z którymi przyszedł. |
| `address` | `str` | nie | Adres klienta lub, w przypadku korzystania z serwera proxy, adres przekazany przez ten serwer. |
| `transferred` | `bool` | nie | Czy połączenie nawiązano w wyniku przeniesienia gracza z innego serwera. |
| `name` | `str` | tak | Nazwa, od 1 do 16 drukowalnych znaków ASCII bez spacji. Może ją zmienić tylko wtyczka z `auth`. |
| `uuid` | `str` | tak | UUID jako tekst. Może je zmienić tylko wtyczka z `auth`. |
| `properties` | `list:nbt` | tak | Dane o graczu z serwera sesji: lista złożonych tagów z `name`, `value` i, jeśli są podpisane, `signature`. Skórka znajduje się w tagu o nazwie `textures`. |
| `reason` | `text` | tak | Powód odrzucenia, jeśli zdarzenie anulowano. |
| `hold` | `bool` | tak | Czy ta wtyczka wstrzymuje logowanie. Każde wywołanie zaczyna się od false. |
| `left` | `bool` | nie | Czy klient odszedł, gdy wtyczka wstrzymywała jego logowanie. Funkcje obsługi nadal otrzymują zdarzenie do końca, najwyżej do minuty od rozpoczęcia logowania, a to, co zostawią, nie ma skutku. |

## sign_written

Klient wysłał tekst wpisany przez gracza w edytorze tabliczki. Zdarzenie występuje przed jakąkolwiek kontrolą, więc tabliczki może tam nie być, np. gdy pokazano ją tylko klientowi. Po anulowaniu nic więcej się nie dzieje, a `sign_change` nie występuje.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 275 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajduje się gracz. |
| `pos` | `block_pos` | nie | Gdzie według klienta znajduje się tabliczka. |
| `front` | `bool` | nie | Czy jest to przód tabliczki. |
| `lines` | `nbt` | nie | `lines`, cztery wiersze od góry, każdy jako komponent tekstowy w formacie NBT. |

## player_entering

Konfiguracja gracza jest zakończona i ma on dołączyć do gry. Jeśli serwer teraz go odrzuca z powodu bana lub miejsca zajętego po zalogowaniu, zdarzenie jest od początku anulowane i zawiera powód podany przez serwer. Anulowanie odrzuca gracza z podanym powodem. Cofnięcie anulowania przepuszcza go przez kontrolę, która go odrzuciła, a pozostałe kontrole serwera nadal obowiązują. Gracz zostaje odrzucony także wtedy, gdy funkcja obsługi nie mogła się wykonać. Zdarzenie nie dotyczy gracza przeniesionego przy restarcie na gorąco.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 276 | 1.193 | net | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `address` | `str` | nie | Adres klienta lub, w przypadku korzystania z serwera proxy, adres przekazany przez ten serwer. |
| `transferred` | `bool` | nie | Czy połączenie nawiązano w wyniku przeniesienia gracza z innego serwera. |
| `reason` | `text` | tak | Powód odrzucenia gracza, jeśli zdarzenie anulowano. |
| `waived` | `text` | nie | Powód, dla którego serwer by go odrzucił, gdyby wtyczka nie przepuściła go przez tę kontrolę w `player_login`. Opcjonalne. |

## block_command

Blok poleceń lub wagonik z blokiem poleceń ma wykonać swoje polecenie. Po anulowaniu polecenie się nie wykona, a liczba powodzeń wyniesie 0. Zmiana `command` wymaga uprawnienia `console`, a bez niego zwraca `missing_capability`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 277 | 1.193 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym znajduje się byt. |
| `pos` | `block_pos` | nie | Blok poleceń. Opcjonalne. |
| `minecart` | [`handle:entity`](README.md#handles) | nie | Wagonik z blokiem poleceń. Opcjonalne. |
| `name` | `str` | nie | Nazwa, pod którą występuje: nazwa własna lub `@`. |
| `command` | `str` | tak | Polecenie w takiej postaci, w jakiej je zapisano, z początkowym `/` lub bez niego. |

## player_lunge

Gracz ma wykonać wypad włócznią, już po skutkach samego pchnięcia. Po anulowaniu zostaje na miejscu, bez zużycia, zmęczenia i dźwięku wypadu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 278 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `power` | `i32` | tak | Siła wypadu: poziom zaklęcia włóczni. Wraz z nią rosną pchnięcie i zmęczenie. Dozwolona jest dowolna liczba: 0 nie przesuwa gracza, a wartość ujemna przesuwa go do tyłu. |

## player_effect_end

Gracz nie ma już efektu. Przy śmierci zdarzenie występuje w chwili usuwania gracza ze świata, zanim wypadnie zawartość kursora i siatki wytwarzania, a w innych przypadkach na najbliższej barierze wtyczek. Nie dotyczy to premii z noszonego wyposażenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 279 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nie | Efekt. |
| `duration` | `i32` | nie | Pozostała liczba ticków, -1 oznacza bezterminowo. |
| `amplifier` | `i32` | nie | Wzmocnienie efektu, 0 dla pierwszego poziomu. |
| `flags` | `i32` | nie | Suma wartości: 1 dla efektu otoczenia, 2 dla cząsteczek, 4 dla ikony. |
| `cause` | `str` | nie | Powód zniknięcia: `expired`, `death`, `totem`, `consume`, `command`, `plugin` lub `other`. |
| `all` | `bool` | nie | Czy zniknęły wszystkie efekty naraz, jak po wypiciu mleka. |

## player_effect_give

Serwer ma nadać graczowi efekt: z polecenia, magicznej latarni, przewodnika, totemu lub od moba. Po anulowaniu efekty gracza pozostają bez zmian. Mikstury, jedzenie, chmury i nasączone strzały mają zamiast tego `effect_apply`, a efekt nadany przez wtyczkę wywołuje to zdarzenie tylko z `told` w jej `entity_act`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 280 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nie | Efekt. |
| `duration` | `i32` | nie | Czas trwania w tickach, -1 oznacza bezterminowo. |
| `amplifier` | `i32` | nie | Wzmocnienie efektu, 0 dla pierwszego poziomu. |
| `flags` | `i32` | nie | Suma wartości: 1 dla efektu otoczenia, 2 dla cząsteczek, 4 dla ikony. |
| `cause` | `str` | nie | Źródło efektu: `command`, `beacon`, `conduit`, `totem`, `attack`, `arrow` (widmowa strzała), `axolotl`, `dolphin`, `illusioner`, `nautilus`, `turtle_helmet`, `warden`, `wither_rose`, `plugin` lub `other`. |
| `replaces` | `bool` | nie | Czy zmienia obecny stan. False, jeśli posiadany efekt tego typu jest silniejszy lub trwa dłużej. |
| `source` | [`handle:entity`](README.md#handles) | nie | Byt, od którego pochodzi, jeśli taki jest. Opcjonalne. |
| `current_duration` | `i32` | nie | Pozostałe ticki posiadanego efektu tego typu. Opcjonalne. |
| `current_amplifier` | `i32` | nie | Wzmocnienie posiadanego efektu tego typu. Opcjonalne. |
| `current_flags` | `i32` | nie | Flagi posiadanego efektu tego typu. Opcjonalne. |

## player_effect_expire

Efekt gracza się skończył i ma zniknąć. Po anulowaniu pozostaje bez ticków i bez działania, a zdarzenie powtarza się w kolejnych tickach, dopóki nie będzie mógł zniknąć. Efekt, który zasłania dłuższy efekt tego samego typu, ustępuje mu bez tego zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 281 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nie | Efekt. |
| `duration` | `i32` | nie | Pozostałe ticki: 0 lub więcej, jeśli efekt kończy się wcześniej, tak jak wyczerpana Absorpcja. |
| `amplifier` | `i32` | nie | Wzmocnienie efektu, 0 dla pierwszego poziomu. |
| `flags` | `i32` | nie | Suma wartości: 1 dla efektu otoczenia, 2 dla cząsteczek, 4 dla ikony. |

## block_shear

Gracz ma użyć nożyc na bloku, aby wyciąć dynię, zabrać plaster miodu z ula lub zatrzymać wzrost rośliny.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 282 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Blok. |
| `item` | `item` | nie | Nożyce. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka, która je trzyma. |
| `items` | `list:item` | tak | Co wypada. |

## structure_locate

Serwer ma szukać najbliższej struktury dla polecenia, delfina lub oka Endu. Po anulowaniu nic nie zostaje znalezione.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 283 | 1.193 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `from` | `block_pos` | nie | Skąd zaczyna się szukanie. |
| `structures` | `list:str` | tak | Szukane struktury jako lista ID. |
| `radius` | `i32` | tak | Jak daleko szukać, w komórkach rozmieszczenia struktur, z których każda ma szerokość równą `spacing`. Jeśli wartość nie zostanie zmieniona, polecenie szuka także dalej. |
| `found` | `nbt` | tak | Odpowiedź przyjmowana bez szukania: `structure` i `pos` w postaci trzech wartości int. Opcjonalne. |

## difficulty_change

Zmienił się poziom trudności. Zdarzenie występuje dla każdego świata.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 284 | 1.193 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `difficulty` | `i32` | nie | Poziom trudności: 0 pokojowy, 1 łatwy, 2 normalny, 3 trudny. |
| `reason` | `str` | nie | `command`, `player` dla menu operatora lub `plugin`. |
| `actor` | `nbt` | nie | Kto go zmienił, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## beacon_change

Gracz ma zapłacić magicznej latarni za jej efekty. Po anulowaniu latarnia i zapłata pozostają bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 285 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Magiczna latarnia. |
| `primary` | `str` | tak | Pierwszy efekt, np. `minecraft:speed`, lub pusta wartość, jeśli go nie ma. |
| `secondary` | `str` | tak | Drugi efekt lub pusta wartość, jeśli go nie ma. |
| `consume` | `bool` | tak | Czy zapłata zostaje zużyta. |

## raid_change

Najazd ma się zacząć lub nasilić, wysłał falę albo się zakończył. Anulowanie działa tylko w pierwszym przypadku i pozbawia gracza omenu najazdu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 286 | 1.193 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `what` | `str` | nie | `trigger` dla omenu najazdu gracza, `wave`, `finish` dla wygranego lub przegranego albo `stop` dla zakończonego najazdu, który znika. |
| `raid` | `nbt` | nie | Najazd w postaci zwracanej przez `raids` z `world_look`. |
| `reason` | `str` | nie | Powód przerwania: `peace`, `timeout`, `finished`, `unspawnable`, `not_in_village` lub `rule` dla reguły gry. W innych przypadkach puste. |
| `actor` | `nbt` | nie | Gracz z omenem, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |
| `raiders` | [`list:handle:entity`](README.md#handles) | nie | Najeźdźcy z tej fali. Opcjonalne. |
| `leader` | [`handle:entity`](README.md#handles) | nie | Który z nich niesie sztandar. Opcjonalne. |
| `winners` | `nbt` | nie | Gracze, którzy go wygrali, jako lista UUID, każde w postaci czterech wartości int. Dla przegranego najazdu lista jest pusta. Opcjonalne. |

## border_change

Polecenie lub wtyczka ma zmienić granicę świata albo granica skończyła się powiększać lub zmniejszać. W dwóch pierwszych przypadkach anulowanie pozostawia ją bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 287 | 1.193 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `what` | `str` | nie | `size`, `center` lub `finish`, gdy zmiana się zakończyła. |
| `was` | `f64` | nie | Jej szerokość obecna lub sprzed zmiany. |
| `size` | `f64` | tak | Jej nowa szerokość, ograniczona do zakresu od 1 do 59999968. |
| `ticks` | `i64` | tak | W ciągu ilu ticków, lub 0, jeśli od razu. |
| `from` | `vec3` | nie | Jej obecny środek, z `y` równym 0. |
| `to` | `vec3` | tak | Jej nowy środek. |

## beacon_effect

Magiczna latarnia ma nadać graczowi efekt, co robi co cztery sekundy.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 288 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Magiczna latarnia. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `effect` | `nbt` | tak | Efekt w takiej postaci jak w zapisanych danych bytu: `id`, `amplifier`, `duration`, `ambient`, `show_particles` i `show_icon`. |
| `primary` | `bool` | nie | Czy jest to pierwszy efekt latarni, a nie drugi. |

## anvil_damage

Kowadło ma się zużyć w wyniku działania gracza. Po anulowaniu pozostaje bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 289 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Kowadło. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `was` | `u32` | nie | ID obecnego stanu bloku nadane w czasie działania serwera. |
| `state` | `u32` | tak | ID stanu bloku, w jaki się zmieni, nadane w czasie działania serwera. Powietrze, jeśli się rozpada. |

## target_hit

Coś rzuconego lub wystrzelonego trafiło w blok tarczy, który ma wysłać sygnał. Po anulowaniu sygnału nie będzie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 290 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Tarcza. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Co w nią trafiło. |
| `side` | [`enum:Face`](types.md#face) | nie | Trafiona strona. |
| `signal` | `i32` | tak | Siła sygnału od 0 do 15. |

## vault_change

Skarbiec ma zmienić stan lub pokazać inny przedmiot. Po anulowaniu pozostaje bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 291 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Skarbiec. |
| `what` | `str` | nie | `state` lub `display`. |
| `was` | `str` | nie | Jego obecny stan, np. `inactive`. |
| `state` | `str` | nie | Stan, który otrzyma. |
| `item` | `item` | tak | Przedmiot, który ma zostać pokazany. Opcjonalne. |
| `actor` | `nbt` | nie | Gracz, który włożył klucz, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## block_loot

Wylosowano łupy skarbca lub spawnera prób i za chwilę z niego wypadną. Po anulowaniu nic z nich nie zostaje.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 292 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok. |
| `table` | `str` | nie | Tabela łupów, np. `minecraft:chests/trial_chambers/reward`. |
| `items` | `list:item` | tak | Co wylosowano. |
| `actor` | `nbt` | nie | Gracz, który otworzył skarbiec, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## block_hears

Zdarzenie gry dociera do sculkowego czujnika, wrzeszczącego bloku, strażnika lub otuszka, który nie zajmuje się innym. Występuje, zanim serwer sprawdzi, czy dzieli je ściana.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 293 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Czujnik lub wrzeszczący blok albo blok, w którym znajdują się oczy strażnika lub otuszka. |
| `event` | `str` | nie | Zdarzenie gry, np. `minecraft:step`. |
| `hears` | `bool` | tak | Czy zostanie usłyszane. |
| `actor` | `nbt` | nie | Kto je wywołał, jako złożony tag z `uuid` w postaci czterech wartości int. Opcjonalne. |

## lock_check

Gracz ma otworzyć blok, który może mieć zamek, np. skrzynię, piec lub magiczną latarnię. Zdarzenie występuje przed sprawdzeniem zamka i trzymanego przedmiotu, w przypadku dużej skrzyni raz dla każdej połowy.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 294 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Pojemnik. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | tak | Czym gracz próbuje otworzyć zamek, jeśli blok go ma. Opcjonalne. |
| `result` | `i32` | tak | Czy się otworzy: 0 zależnie od zamka i klucza, 1 zawsze, 2 nigdy. |
| `message` | `text` | tak | Tekst, który otrzyma gracz, jeśli blok pozostanie zamknięty, lub brak tekstu. Opcjonalne. |
| `sound` | `str` | tak | Dźwięk, który gracz wtedy usłyszy, lub pusta wartość, jeśli żadnego. |

## egg_form

Ma się pojawić smocze jajo, ponieważ ginie pierwszy smok.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 295 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Miejsce. |
| `was` | `u32` | nie | ID obecnego stanu bloku nadane w czasie działania serwera. |
| `state` | `u32` | tak | ID stanu bloku, w jaki się zmieni, nadane w czasie działania serwera. |

## block_break_block

Napływająca woda lub tłok niszczy blok i za chwilę wypadnie z niego zawartość.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 296 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Niszczony blok. |
| `state` | `u32` | nie | ID stanu bloku nadane w czasie działania serwera. |
| `from` | `block_pos` | nie | Woda lub tłok, który go niszczy. |
| `items` | `list:item` | tak | Przedmioty, które wypadają z bloku. |

## block_act

Blok robi samoczynnie coś, czego nie zgłasza żadne inne zdarzenie. Anulować można tylko `bloom`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 297 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok, a w przypadku `bloom` miejsce, z którego rozchodzi się ładunek. |
| `what` | `str` | nie | `beacon_on` i `beacon_off`, gdy magiczna latarnia zaczyna i przestaje działać, `dispense_fail` w przypadku pustego dozownika lub podajnika albo `bloom` w przypadku sculkowego katalizatora, który pochłania ładunek. |
| `effect` | `bool` | tak | Czy słychać kliknięcie przy `dispense_fail`. Opcjonalne. |
| `from` | `block_pos` | nie | Katalizator dla `bloom`. Opcjonalne. |
| `charge` | `i32` | tak | Ładunek dla `bloom`, najwyżej 1000. Opcjonalne. |

## block_can_build

Gracz próbuje postawić blok, a serwer ustalił, czy blok się zmieści. Zdarzenie występuje przed `block_place`, także wtedy, gdy blok się nie mieści.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 298 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Adresat wiadomości. |
| `state` | `u32` | nie | ID stanu bloku nadane w czasie działania serwera. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka trzymająca blok. |
| `allowed` | `bool` | tak | Czy blok może tam stanąć. |

## block_crack

Zmieniają się pęknięcia na wydobywanym bloku lub na drzwiach wyłamywanych przez zombie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 299 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok. |
| `stage` | `i32` | nie | Stopień zaawansowania od 0 do 10 lub -1, gdy pęknięcia znikają. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który go wydobywa. Opcjonalne. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mob, który go niszczy. Opcjonalne. |

## spawn_change

Punkt odrodzenia świata został przeniesiony albo wtyczka ustawiła go w tym samym miejscu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 300 | 1.193 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym jest teraz. |
| `was_world` | [`handle:world`](README.md#handles) | nie | Świat, w którym był. |
| `was` | `block_pos` | nie | Poprzednie miejsce. |
| `was_yaw` | `f32` | nie | Kierunek, w który był zwrócony. |
| `was_pitch` | `f32` | nie | Jak bardzo był skierowany w górę lub w dół. |

## brew_mix

Pyta o stos w statywie alchemicznym w przypadku mieszanki dodanej przez `brew_mix_add` z `calcite:asks`. Odpowiedź obowiązuje dla tego rodzaju stosu w tym statywie przez sekundę.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 301 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Statyw alchemiczny. |
| `mix` | `str` | nie | ID mieszanki. Pomijaj mieszanki innych wtyczek. |
| `ingredient` | `bool` | nie | Czy znajduje się w slocie składnika, a nie w slocie na butelki. |
| `item` | `item` | nie | Stos. Pole pomijane dla miejsca bez butelki, które zakończone warzenie też wypełnia, jeśli mieszanka je przyjmuje. Opcjonalne. |
| `takes` | `bool` | tak | Czy mieszanka go przyjmuje. Początkowo false. |

## custom_click

Klient w fazie gry kliknął tekst lub przycisk w oknie dialogowym z akcją typu `custom`. ID i dane wysyła sam klient, więc nie dowodzą one, co zobaczył gracz. Zdarzenie nie obejmuje kliknięć w wirtualnych oknach dialogowych ani tych, które klient wysyła podczas konfiguracji, zanim gracz dołączy do gry.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 302 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `id` | `str` | nie | ID kliknięcia. |
| `payload` | `nbt` | nie | Dane przekazane z kliknięciem, tag dowolnego typu. Dane wpisane w oknie dialogowym mają postać złożonego tagu. Opcjonalne. |

## whitelist_toggled

Biała lista ma zostać włączona lub wyłączona przez `/whitelist`, serwer zarządzania lub wtyczkę.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 303 | 1.193 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `on` | `bool` | nie | Czy będzie potem włączona. |

## whitelist_change

Gracz ma zostać dodany do białej listy lub z niej usunięty przez `/whitelist`, serwer zarządzania lub wtyczkę. Po anulowaniu biała lista pozostaje bez zmian. Ponowne wczytanie pliku i wyczyszczenie całej listy nie wywołują zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 304 | 1.193 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `name` | `str` | nie | Nazwa gracza, pusta, jeśli nie jest znana. |
| `uuid` | `str` | nie | UUID gracza, małymi literami i z łącznikami. |
| `add` | `bool` | nie | True przy dodawaniu, false przy usuwaniu. |

## query

Program zapytał o stan serwera przez protokół GameSpy4, który włącza `enable-query`. Zmiana pól zmienia odpowiedź. W jednym ticku zdarzenie występuje najwyżej 16 razy, a dalsze zapytania otrzymują własną odpowiedź serwera. Pełny stan jest przechowywany przez 5 sekund, tak jak w Minecrafcie, i wysyłany ponownie bez wywoływania zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 305 | 1.193 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `address` | `str` | nie | Adres, z którego przyszło zapytanie. |
| `full` | `bool` | nie | Czy zapytano o pełny stan. Podstawowy nie zawiera `game_version`, `server_version`, `players` ani `plugins`. |
| `motd` | `str` | tak | Wiadomość dnia. |
| `game_version` | `str` | tak | Wersja Minecrafta. |
| `map` | `str` | tak | Nazwa świata. |
| `online` | `i32` | tak | Liczba graczy. |
| `max_players` | `i32` | tak | Maksymalna liczba graczy. |
| `port` | `i32` | tak | Port serwera. |
| `host` | `str` | tak | Adres serwera. |
| `server_version` | `str` | tak | Oprogramowanie serwera i jego wersja. Puste, jeśli `query-plugins` jest wyłączone lub nie ma wtyczek. |
| `players` | `list:str` | tak | Nazwy graczy. |
| `plugins` | `list:str` | tak | Wtyczki, każda jako nazwa, spacja i wersja. |

## connection_configured

Klient zakończył konfigurację, z wyjątkiem miejsca gracza w świecie, które serwer przygotuje w następnej kolejności. Jeśli wtyczka ustawi `hold`, klient pozostaje na tym etapie, dopóki nie wywoła ona `connection_go_on`. Jeśli wstrzymuje go kilka wtyczek, przechodzi dalej, gdy zwolnią go wszystkie. Wyłączona lub przeładowana wtyczka zwalnia wszystkie wstrzymane połączenia. Serwer nadal wysyła pakiety podtrzymujące połączenie i rozłącza klienta, który nie odpowiada. Wstrzymany klient nie jest na serwerze i nie wlicza się do `max-players`. Limit jest sprawdzany przy logowaniu i ponownie przy dołączaniu gracza. Jeśli klient jest wstrzymywany przez 5 minut, dziennik informuje o tym jeden raz.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 306 | 1.193 | net | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie w fazie konfiguracji. |
| `player` | [`handle:player`](README.md#handles) | nie | Logujący się gracz. Nie ma go jeszcze na serwerze. |
| `hold` | `bool` | tak | Czy ta wtyczka wstrzymuje połączenie. Każda wtyczka początkowo otrzymuje false. |

## configuration_click

Klient w fazie konfiguracji kliknął w oknie dialogowym przycisk z akcją typu `custom`. W fazie gry odpowiada temu `custom_click`. ID i dane wysyła sam klient, więc nie dowodzą one, co zobaczył gracz.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 307 | 1.193 | net | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie w fazie konfiguracji. |
| `player` | [`handle:player`](README.md#handles) | nie | Logujący się gracz. Nie ma go jeszcze na serwerze. |
| `id` | `str` | nie | ID kliknięcia. |
| `payload` | `nbt` | nie | Dane przekazane z kliknięciem, tag dowolnego typu. Dane wpisane w oknie dialogowym mają postać złożonego tagu. Opcjonalne. |

## cookie_answer

Klient odpowiedział na prośbę o plik cookie, którą ta wtyczka wysłała za pomocą `connection_act`. Żadna inna wtyczka nie otrzymuje tego zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 308 | 1.193 | net | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie w fazie konfiguracji lub gry. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz tego połączenia. W fazie konfiguracji nie ma go jeszcze na serwerze. |
| `key` | `str` | nie | Klucz pliku cookie. |
| `value` | `nbt` | nie | Zawartość pliku cookie jako tablica bajtów. Pole nie występuje, jeśli klient nie ma takiego pliku. Opcjonalne. |

## code_of_conduct

Klient w fazie konfiguracji ma otrzymać zasady zachowania, które gracz musi zaakceptować, aby dołączyć do gry. Zdarzenie występuje także wtedy, gdy serwer ich nie ma, aby funkcja obsługi mogła je podać.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 309 | 1.193 | net | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie w fazie konfiguracji. |
| `player` | [`handle:player`](README.md#handles) | nie | Logujący się gracz. Nie ma go jeszcze na serwerze. |
| `text` | `str` | tak | Tekst w języku klienta, jeśli serwer taki ma. Pole nie występuje, jeśli serwer nie ma żadnego. Pusty tekst o nic nie prosi, a dłuższy niż 32767 znaków niczego nie zmienia. Opcjonalne. |

## player_loaded

Klient gracza zgłasza, że wczytał otaczający świat, albo nie zrobił tego w ciągu 60 ticków od dołączenia lub odrodzenia. Do tego czasu serwer ignoruje ruchy i działania gracza. Zdarzenie występuje też, gdy klient wczyta inny świat, do którego gracz się przeniósł, ale na to serwer nie czeka.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 310 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `timeout` | `bool` | nie | Czy 60 ticków minęło bez zgłoszenia od klienta. |

## bundle_select

Gracz wskazał inny przedmiot w tobołku w otwartym menu lub w swoim ekwipunku. Ten przedmiot zostanie wyjęty jako pierwszy.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 311 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `info` | `nbt` | nie | Informacje o menu zwracane przez `menu_info`. |
| `slot` | `i32` | nie | Slot tobołka w menu. |
| `item` | `item` | nie | Tobołek. |
| `from` | `i32` | nie | Pozycja poprzednio wskazanego przedmiotu, licząc od 0, lub -1, jeśli żadnego nie wskazano. |
| `to` | `i32` | nie | Pozycja przedmiotu wskazanego teraz, podana w ten sam sposób. |

## trade_result

Ponownie obliczono, co handlarz daje za zapłatę w menu, ponieważ zmieniła się zapłata lub wybrana oferta.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 312 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Handlujący gracz. |
| `info` | `nbt` | nie | Informacje o menu zwracane przez `menu_info`. |
| `index` | `i32` | nie | Pozycja oferty odpowiadającej zapłacie, licząc od 0, lub -1, jeśli żadna nie pasuje. |
| `result` | `item` | nie | Co daje handlarz. Pole pomijane, jeśli za tę zapłatę nic nie można kupić. Opcjonalne. |

## hopper_transfer

Lej lub wagonik z lejem ma przeszukać pojemnik w poszukiwaniu przedmiotu do przeniesienia. Zdarzenie występuje przed `item_move`, raz dla wszystkich slotów pojemnika.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 313 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Lej lub blok, w którym znajduje się wagonik. |
| `from` | `nbt` | nie | Przeszukiwany pojemnik, tak jak w `item_move`. |
| `to` | `nbt` | nie | Pojemnik, do którego trafiłby przedmiot, podany w ten sam sposób. |
| `pushes` | `bool` | nie | Czy przedmiot przenosi pierwszy pojemnik, a nie drugi. |
| `blocked` | `list:i32` | tak | Sloty pierwszego pojemnika, z których nic nie może zostać zabrane. Początkowo lista jest pusta. |

## hopper_search

Lej lub wagonik z lejem szuka pojemnika, z którego pobierze lub do którego włoży przedmiot. Zdarzenie występuje przy każdej próbie, więc rób tu jak najmniej.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 314 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Lej lub blok, w którym znajduje się wagonik. |
| `pushes` | `bool` | nie | Czy szuka pojemnika do włożenia przedmiotu, a nie do jego pobrania. |
| `search` | `block_pos` | nie | Gdzie szuka. |
| `found` | `nbt` | tak | Znaleziony pojemnik, tak jak w `item_move`, lub pusty złożony tag, jeśli go nie ma. Jeśli wpiszesz tu blok tego świata, zostanie użyty zamiast niego. |

## item_cooldown

Przedmioty gracza mają otrzymać czas odnowienia. Po anulowaniu pozostają gotowe do użycia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 315 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `group` | `str` | nie | Grupa przedmiotów objętych odnowieniem: ID podane w przedmiotach lub własne ID przedmiotu. |
| `item` | `str` | nie | Użyty przedmiot. Pole pomijane, jeśli podano tylko grupę. Opcjonalne. |
| `ticks` | `i32` | tak | Na ile ticków. |

## loom_select

Gracz wybiera wzór na krośnie. Po anulowaniu pozostaje poprzednio wybrany.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 316 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `info` | `nbt` | nie | Informacje o menu zwracane przez `menu_info`. |
| `pattern` | `str` | tak | ID wzoru. Jeśli wpiszesz tu inny, to on zostanie wykonany. |

## stonecutter_select

Gracz wybiera recepturę w przecinarce do kamienia. Po anulowaniu pozostaje poprzednio wybrana.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 317 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `info` | `nbt` | nie | Informacje o menu zwracane przez `menu_info`. |
| `recipe` | `str` | tak | ID receptury. Jeśli wpiszesz tu inną dla tego samego składnika, to ona zostanie wybrana. |

## lectern_page

Gracz przewraca stronę książki na pulpicie. Po anulowaniu strona się nie zmienia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 318 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Pulpit. |
| `item` | `item` | nie | Książka. |
| `from` | `i32` | nie | Otwarta strona, licząc od 0. |
| `to` | `i32` | tak | Strona, na której książka będzie otwarta. |
| `jump` | `bool` | nie | Czy gracz wybrał konkretną stronę, a nie przeszedł do następnej lub poprzedniej. |

## lectern_insert

Gracz kładzie książkę na pulpicie. Po anulowaniu zostaje ona w ręce.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 319 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Pulpit. |
| `item` | `item` | tak | Książka. Jeśli wpiszesz tu inną, to ona trafi na pulpit. |

## map_fill

Gracz użył pustej mapy i utworzono dla niego nową.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 320 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | nie | Pusta mapa w dotychczasowej postaci. |
| `map` | `item` | tak | Nowa mapa. Jeśli wpiszesz tu inny przedmiot, gracz dostanie go zamiast niej. |

## item_pick

Gracz wybiera blok lub byt środkowym przyciskiem myszy, aby dostać odpowiadający mu przedmiot. Po anulowaniu ekwipunek się nie zmienia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 321 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Blok. Opcjonalne. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. Opcjonalne. |
| `item` | `item` | nie | Wybierany przedmiot. |
| `data` | `bool` | nie | Czy gracz poprosił też o zawartość bloku. |
| `to` | `i32` | tak | Slot paska szybkiego dostępu, do którego trafia, od 0 do 8. |
| `from` | `i32` | tak | Slot ekwipunku, z którego pochodzi, lub -1, jeśli gracz go nie ma. |

## equipment_swap

Gracz zakłada trzymany przedmiot, używając go. Po anulowaniu przedmiot pozostaje w ręce.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 322 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | nie | Trzymany przedmiot. |
| `slot` | `str` | nie | Miejsce, w które trafia: `head`, `chest`, `legs`, `feet`, `body`, `saddle` lub `offhand`. |
| `worn` | `item` | nie | Co gracz ma tam na sobie. Opcjonalne. |

## recipe_place

Gracz kliknął recepturę w książce receptur, co umieszcza składniki w siatce. Po anulowaniu siatka się nie zmienia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 323 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `info` | `nbt` | nie | Informacje o menu zwracane przez `menu_info`. |
| `recipe` | `str` | tak | ID receptury. Jeśli wpiszesz tu inną, to ona zostanie użyta. |
| `all` | `bool` | tak | Czy trafia tam tyle, ile się zmieści, a nie po jednej sztuce więcej. |

## recipe_book_settings

Gracz otworzył lub zamknął książkę receptur albo zmienił to, czy pokazuje ona tylko receptury możliwe do wykonania.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 324 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `book` | `str` | nie | Która: `crafting`, `furnace`, `blast_furnace` lub `smoker`. |
| `open` | `bool` | nie | Czy jest otwarta. |
| `filtering` | `bool` | nie | Czy pokazuje tylko receptury możliwe do wykonania. |

## compost

Przedmiot od gracza lub z leja ma trafić do kompostownika. Po anulowaniu przedmiot i kompostownik pozostają bez zmian. W przypadku leja nie można anulować zdarzenia, bo przedmiotu już w nim nie ma. To, co wkłada rolnik, nie wywołuje zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 325 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Kompostownik. |
| `item` | `item` | nie | Przedmiot. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, od którego pochodzi przedmiot. Opcjonalne. |
| `levels` | `i32` | tak | Ile warstw dodaje. Przy 0 przedmiot znika, a kompostownik się nie zmienia. |

## dispenser_shear

Dozownik ma ostrzyc moba przed sobą. Po anulowaniu mob i nożyce pozostają bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 326 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mob. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Dozownik. |
| `item` | `item` | nie | Nożyce. |
| `items` | `list:item` | tak | Co zostaje zebrane. |

## entity_coming

Byt ma się pojawić w swoim świecie. Zapobiega temu anulowanie zdarzenia, a także usunięcie bytu. Funkcja obsługi może odczytywać i zmieniać go za pomocą uchwytu jak każdy inny byt. Nikt go nie widzi, dopóki nie zakończą się wszystkie funkcje obsługi. Zdarzenie nie dotyczy bytów zapisanych lub wygenerowanych z chunkiem albo graczem, przybyłych z innego wymiaru ani tworzonych przez wtyczkę w trakcie jej własnego wywołania.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 327 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | nie | Przyczyna pojawienia się bytu. |
| `why` | `str` | nie | Powód pojawienia się, dokładniejszy niż `reason`: słowo takie jak `natural`, `spawner`, `trial_spawner`, `spawner_egg`, `breeding`, `raid`, `slime_split`, `reinforcements`, `build_wither`, `lightning`, `command`, `custom` dla bytu wtyczki lub `default`, jeśli żaden nie pasuje. W przyszłości mogą dojść kolejne. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `kind` | `str` | nie | Typ bytu, np. `minecraft:zombie`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat bytu. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `at` | `vec3` | nie | Gdzie się pojawia. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `placer` | [`handle:player`](README.md#handles) | nie | Gracz, który umieszcza byt z przedmiotu: obraz, ramkę, węzeł smyczy, łódź, wagonik, stojak na zbroję, kryształ Endu lub poduszkę. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `on` | `block_pos` | nie | Blok, przy którym umieszcza go `placer`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `face` | [`enum:Face`](types.md#face) | nie | Ściana tego bloku. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka, której używa `placer`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `stack` | `item` | nie | Przedmiot trzymany przez `placer`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `made_of` | [`handle:entity`](README.md#handles) | nie | Byt, który się w niego zmienia. Sposób określa `why`: `infection`, `cured`, `drowned`, `frozen`, `piglin_zombified`, `lightning`, `metamorphosis` lub `sheared`. Nadal istnieje i pozostaje, jeśli zdarzenie zostanie anulowane. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `old_goes` | `bool` | tak | Czy `made_of` znika mimo anulowania zdarzenia, tak że nie zostaje żaden z nich. Początkowo fałsz; pole występuje tylko razem z `made_of`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `dropper` | [`handle:entity`](README.md#handles) | nie | W przypadku przedmiotu byt, który go upuszcza. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `bolt` | [`handle:entity`](README.md#handles) | nie | Piorun, przez który `made_of` zmienia się w ten byt. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `spawner` | `block_pos` | nie | Spawner lub spawner prób, z którego pochodzi, jeśli jest to blok. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `thrower` | [`handle:player`](README.md#handles) | nie | Gracz, który rzuca byt z przedmiotu: śnieżkę, jajko, perłę Endu, miksturę, butelkę z zaklęciem, ładunek wiatru, trójząb lub fajerwerk. `hand` i `stack` dotyczą wtedy tego gracza. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `spends` | `bool` | tak | Czy rzut zużywa jedną sztukę ze `stack`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |

## entity_left

Byt opuścił swój świat: został zabity, usunięty, zniknął samoistnie, usunięto go z pamięci lub przeszedł do innego świata. Zdarzenie występuje pod koniec ticka.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 328 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. Już go nie ma, więc tylko `body` mówi, czym był. |
| `reason` | `str` | nie | Powód usunięcia taki jak w podstawowej wersji gry: `killed`, `discarded`, `unloaded_to_chunk` lub `changed_dimension`. |
| `why` | `str` | nie | Powód zniknięcia, dokładniejszy niż `reason`: `death`, `despawn`, `drop`, `explode`, `hit`, `merge`, `out_of_world`, `pickup`, `plugin`, `transformation`, `unload`, `world` lub `discard`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `body` | `nbt` | nie | Czym był: jego zapisane dane z `id` i `UUID`. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `world` | [`handle:world`](README.md#handles) | nie | Świat, w którym się znajdował. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |
| `at` | `vec3` | nie | Gdzie się znajdował. Wysyłane przez hosty od wersji 1.193. Opcjonalne. |

## mob_target

Mob ma obrać cel lub porzuca dotychczasowy. Po anulowaniu nic się nie zmienia, a funkcja obsługi może wskazać inny cel. Zdarzenie nie obejmuje mobów kierujących się wspomnieniami, takich jak pigliny czy osadnicy. Występuje też, zanim mob pójdzie za jedzeniem w ręce gracza, za każdym razem, gdy go szuka, czyli co drugi tick lub, gdy kieruje się wspomnieniami, co dwudziesty, oraz zanim kula doświadczenia ruszy do gracza i gdy go zgubi. Mob ze wspomnieniami, który już idzie, po anulowaniu idzie dalej, a każdy inny się zatrzymuje.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 329 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mob lub kula doświadczenia. |
| `target` | [`handle:entity`](README.md#handles) | tak | Nowy cel. Pole pomijane, jeśli celu nie ma. Opcjonalne. |
| `was` | [`handle:entity`](README.md#handles) | nie | Dotychczasowy cel. Pole pomijane, jeśli go nie ma. Opcjonalne. |
| `why` | `str` | nie | Powód: `closest_player`, `closest_entity`, `target_attacked_entity`, `target_attacked_nearby_entity`, `target_attacked_owner`, `owner_attacked_target`, `defend_village`, `collision`, `reinforcement_target` lub `tempt` w przypadku jedzenia, a przy porzuceniu celu `forgot_target` lub `target_died`. Opcjonalne. |

## explosion_blocks

Wybuch zranił i odepchnął wszystko w swoim zasięgu, a teraz ma zniszczyć bloki. Po anulowaniu bloki pozostają, a wybuchu nie widać ani nie słychać. Aby zatrzymać cały wybuch, anuluj `explosion`, które występuje, zanim ktokolwiek otrzyma obrażenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 330 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `center` | `vec3` | nie | Środek wybuchu. |
| `power` | `f32` | nie | Siła wybuchu. |
| `blocks` | `list:block_pos` | tak | Niszczone bloki, bez powietrza. Funkcja obsługi może część usunąć i dodać inne. |
| `effect` | `str` | nie | Co z nimi robi: `destroy`, `destroy_with_decay`, przy którym część wypadających przedmiotów przepada, lub `trigger`, tak jak ładunek wiatru otwiera drzwi. |
| `yield` | `f32` | tak | Jaka część przedmiotów z bloków zostaje zachowana, od 0 (nic) do 1 (wszystko). Przy `destroy_with_decay` jest to 1 podzielone przez siłę wybuchu. Wartość skończona, co najmniej 0. |
| `source` | `str` | nie | Typ bytu, który wybuchł, lub pusta wartość, jeśli go nie ma. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt, który wybuchł, jeśli nadal jest w świecie. Opcjonalne. |
| `uuid` | `str` | nie | UUID bytu, który wybuchł, niezależnie od tego, czy jeszcze istnieje, o ile serwer je zna. Opcjonalne. |
| `actor` | `nbt` | nie | Kto go wywołał, jako złożony tag z `uuid` w postaci czterech wartości int, o ile serwer to wie. Opcjonalne. |
| `gone` | `nbt` | nie | Byty wymienione w zdarzeniu, których już nie ma, na przykład śnieżka, która trafiła w cel, lub TNT, które wybuchło. Lista złożonych tagów z uchwytami `entity` i `world` oraz z `body`, czyli zapisanymi danymi bytu z `id` i `UUID`. Opcjonalne. |

## log_lines

Serwer zapisał coś w logu: własne wiersze, na przykład kto dołączył, co napisano na czacie i ostrzeżenia, oraz wiersze wtyczek. Wymaga uprawnienia `server_log`. Zdarzenie przychodzi po zakończeniu jednego przebiegu pętli serwera, ze wszystkimi wierszami, które wtedy zapisano, a więc nieco później niż to, o czym mówią. Wiersze, które powstały przez to zdarzenie, na przykład zapisane przez procedurę obsługi, nie są zgłaszane ponownie. Jeśli żadna wtyczka nie słucha, nic to nie kosztuje.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 331 | 1.193 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `lines` | `list:nbt` | nie | Wiersze, od najstarszego. Każdy to compound z polami `level`, czyli liczbą z `LogLevel`, `text`, `thread`, czyli nazwą wątku, i `time`, w milisekundach od 1970 roku. Wiersz wtyczki ma też `plugin`, czyli jej ID, i `name`, czyli to, co w logu stoi w nawiasach przed tekstem. Wtyczka otrzymuje także własne wiersze. Każde polecenie gracza to wiersz taki jak `Alex issued server command: /home`, którego w samym logu nie ma. Tekst dłuższy niż 32 000 bajtów jest obcinany. |

## redstone_switch

Redstone zaraz przełączy blok albo zmieni jego sygnał. Pył ma zamiast tego `redstone_change`. Zdarzenie pojawia się dla dźwigni, przycisków, płyt naciskowych, haków linki, przekaźników, komparatorów, obserwatorów, lamp, pochodni, torów, bloków poleceń, tarcz, czujników światła dziennego, dzwonów, drzwi, klap, furtek, bloków dźwiękowych, miedzianych żarówek, półek, głów smoka, skrzyń z pułapką, piorunochronów, pulpitów i czujników sculkowych. Nie pojawia się dla dozowników, podajników, lejów, tłoków, wytwarzaczy i szaf grających.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 332 | 1.193 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `pos` | `block_pos` | nie | Blok. |
| `old_power` | `i32` | nie | Sygnał, który ma teraz: 0 lub 15 dla bloku, który jest tylko włączony albo wyłączony. |
| `new_power` | `i32` | tak | Sygnał, który ma otrzymać, od 0 do 15. Płyty naciskowe, tarcze, czujniki światła dziennego i czujniki sculkowe przyjmują ustawioną tu wartość. Każdy inny blok pozostaje bez zmian, gdy nie jest to już sygnał, który miał otrzymać. Skrzynia z pułapką podaje, ile osób ma ją otwartą, bez względu na ustawioną wartość. |

## block_uncover

Pędzel gracza zaraz odsłoni przedmiot w podejrzanym piasku lub podejrzanym żwirze, który potem staje się zwykłym piaskiem lub żwirem. Zdarzenie nie pojawia się dla bloku, w którym nic nie ma. Po anulowaniu przedmiot nie wypada i przepada.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 333 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Blok. |
| `state` | `u32` | nie | ID obecnego stanu bloku nadane w czasie działania serwera. |
| `item` | `item` | tak | Co wypada. Przy pustym stosie nie wypada nic. |
| `item_data` | `nbt` | tak | To, co plugin nadał wypadającej encji przedmiotu. Jest łączone z przedmiotem, gdy ten się pojawia, tak jak `nbt` w `item_drop`, a przedmiot dostaje jego `UUID`. Brak, dopóki plugin tego nie ustawi. Opcjonalne. |

## mob_pickup

Mob zaraz podniesie encję przedmiotu. Ma jeszcze to, co miał, a przedmiot leży cały. Po anulowaniu przedmiot zostaje, a mob próbuje ponownie w następnym ticku, dopóki ma go w zasięgu, za każdym razem z tym zdarzeniem. Nie pojawia się, gdy reguła gry `mob_griefing` jest wyłączona, bo wtedy moby niczego nie podnoszą.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 334 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `mob` | [`handle:entity`](README.md#handles) | nie | Mob. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Encja przedmiotu. |
| `item` | `item` | nie | Jej stos. |
| `remaining` | `i32` | nie | Ile sztuk zostaje na ziemi. |
| `takes` | `bool` | tak | Czy mob sam go bierze. Fałsz dla czegoś, co by zostawił, na przykład miecza gorszego od własnego albo tego, czego panda nie je. Dla takich rzeczy zdarzenie też pojawia się w każdym ticku, a mob bierze przedmiot, jeśli ustawisz prawdę. |

## mob_effect_end

Efekt moba lub stojaka na zbroję ma zniknąć: skończył się, zabiera go polecenie albo znika wraz ze śmiercią. Po anulowaniu pozostaje. Zakończony efekt nie ma wtedy ticków ani działania, a zdarzenie powtarza się w kolejnych tickach, dopóki nie będzie mógł zniknąć. Przy śmierci zdarzenie występuje w chwili usuwania ciała ze świata, a anulowanie nic nie daje. Efekt, który zasłania dłuższy efekt tego samego typu, ustępuje mu bez tego zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 335 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mob lub stojak na zbroję. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nie | Efekt. |
| `duration` | `i32` | nie | Pozostałe ticki, 0 dla zakończonego efektu, -1 oznacza bezterminowo. |
| `amplifier` | `i32` | nie | Wzmocnienie efektu, 0 dla pierwszego poziomu. |
| `flags` | `i32` | nie | Suma wartości: 1 dla efektu otoczenia, 2 dla cząsteczek, 4 dla ikony. |
| `cause` | `str` | nie | Powód zniknięcia: `expired`, `command` lub `death`. |
| `all` | `bool` | nie | Czy znikają wszystkie efekty naraz, jak przy śmierci. |
| `gone` | `nbt` | nie | Czym był byt, jeśli śmierć już zabrała go ze świata: lista z jednym złożonym tagiem, z `entity`, `world` i `body`, czyli zapisanymi danymi. Opcjonalne. |

## mob_effect_give

Polecenie ma nadać efekt mobowi lub stojakowi na zbroję. Po anulowaniu jego efekty pozostają bez zmian. Mikstury, chmury i nasączone strzały mają zamiast tego `effect_apply`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 336 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mob lub stojak na zbroję. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nie | Efekt. |
| `duration` | `i32` | nie | Czas trwania w tickach, -1 oznacza bezterminowo. |
| `amplifier` | `i32` | nie | Wzmocnienie efektu, 0 dla pierwszego poziomu. |
| `flags` | `i32` | nie | Suma wartości: 1 dla efektu otoczenia, 2 dla cząsteczek, 4 dla ikony. |
| `cause` | `str` | nie | Źródło efektu. Na razie jest to zawsze `command`. |
| `replaces` | `bool` | nie | Czy zmienia obecny stan. False, jeśli posiadany efekt tego typu jest silniejszy lub trwa dłużej. |
| `current_duration` | `i32` | nie | Pozostałe ticki posiadanego efektu tego typu. Opcjonalne. |
| `current_amplifier` | `i32` | nie | Wzmocnienie posiadanego efektu tego typu. Opcjonalne. |
| `current_flags` | `i32` | nie | Flagi posiadanego efektu tego typu. Opcjonalne. |
