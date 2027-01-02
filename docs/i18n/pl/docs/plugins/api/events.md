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

Klient wysłał zapytanie o stan serwera na potrzeby listy serwerów. Zmiana pól wpływa na odpowiedź.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | net | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie, z którego wysłano zapytanie. |
| `protocol` | `u32` | tak | Wersja protokołu zadeklarowana przez klienta. Zmiana tego pola ustawia numer protokołu w odpowiedzi na zapytanie o stan serwera. |
| `motd` | `text` | tak | Wiadomość dnia. |
| `online` | `i32` | tak | Wyświetlana liczba graczy. |
| `max_players` | `i32` | tak | Wyświetlany limit graczy. |
| `version_name` | `str` | tak | Wyświetlana nazwa wersji. |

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

## player_kick

Gracz jest wyrzucany z serwera. Po anulowaniu pozostaje na serwerze.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `reason` | `text` | tak | Powód wyświetlany graczowi. |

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

## command_preprocess

Za chwilę zostanie wykonane polecenie gracza w jego regionie lub polecenie konsoli na barierze. Zmiana pola `command` dla konsoli wymaga `console`. Bez niej próba zmiany zwraca `missing_capability`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | region, global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który wysłał polecenie. Pole pomijane dla konsoli. Opcjonalne. |
| `command` | `str` | tak | Polecenie bez początkowego `/` wpisywanego przez gracza. Jeśli po zmianie zaczyna się od `/`, zostanie wykonane tylko wtedy, gdy wtyczka udostępnia polecenie o takiej nazwie, np. `//set`. W przeciwnym razie zostanie odrzucone. |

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

## block_place

Gracz stawia blok. Zdarzenie występuje, zanim serwer zapisze blok lub użyje przedmiotu, więc po anulowaniu świat i trzymany stos pozostają bez zmian.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 15 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `pos` | `block_pos` | nie | Miejsce postawienia bloku. |
| `state` | `u32` | tak | ID stanu bloku nadane w czasie działania serwera. |
| `against` | `block_pos` | nie | Blok, do którego dostawiono nowy blok. |

## item_drop

Gracz wyrzuca przedmiot. Po anulowaniu przedmiot pozostaje na swoim miejscu. W trybie kreatywnym wyrzucenie tworzy nowy przedmiot, więc anulowanie nie dodaje niczego do ekwipunku gracza.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | tak | Wyrzucany stos. |

## item_pickup

Gracz ma podnieść przedmiot leżący w świecie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 17 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt przedmiotu. |
| `item` | `item` | nie | Stos przedmiotów tego bytu. |
| `remaining` | `i32` | nie | Ile przedmiotów zostałoby na ziemi przy stanie ekwipunku sprzed wywołania procedur obsługi. Od 1.108. |
| `show_pickup` | `bool` | tak | Czy po podniesieniu całego stosu wysłać animację graczom śledzącym przedmiot. Początkowo true. Klient odtwarza razem z nią dźwięk podnoszenia. Od 1.108. |

## item_consumed

Gracz zakończył jedzenie lub picie. Anulowanie zachowuje przedmiot i zapobiega jego działaniu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | nie | Stos przedmiotów. |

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

## container_close

Gracz zamknął pojemnik.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `inventory` | [`handle:inventory`](README.md#handles) | nie | Ekwipunek pojemnika. |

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

## entity_death

Mob zginął.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 26 | 1.0 | region | nie | `core` |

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

## entity_heal

Gracz lub mob ma odzyskać zdrowie.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 27 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `amount` | `f32` | tak | Liczba punktów zdrowia. Musi być skończona i wynosić co najmniej 0. |
| `reason` | `str` | nie | Przyczyną jest `eating`, `peaceful`, `regen`, `magic` lub `wither`. |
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
| `cause` | `str` | nie | Sposób podania dawki. Możliwe wartości to `drink`, `consume`, `splash`, `cloud` lub `arrow`. |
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

## explosion

Wybuch ma zniszczyć bloki i zadać obrażenia bytom. Anulowanie zapobiega wszystkim skutkom wybuchu, w tym odtworzeniu dźwięku. Funkcja obsługi może usuwać bloki z pola `blocks`. Dodane bloki są ignorowane. Po zmianie `power` serwer ponownie wyznacza bloki objęte wybuchem i ignoruje `blocks`. Aby chronić obszar przed wybuchami bez wywoływania funkcji obsługi, użyj `world_guards_set`.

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
| `to` | [`handle:world`](README.md#handles) | nie | Świat, do którego byt przechodzi. |
| `entry` | `block_pos` | nie | Blok portalu w świecie `from`, który rozpoczął podróż. W przypadku widza jest to kliknięty blok. Od 1.115. |
| `gateway_exact` | `bool` | nie | Tylko dla bramy Endu. Określa, czy brama używa dokładnie wskazanego bloku. Opcjonalne. |
| `gateway_link` | `block_pos` | nie | Zapisany blok wyjściowy, jeśli istnieje. Wyszukiwanie może wskazać inne miejsce lądowania. Opcjonalne. |
| `gateway_destination` | `vec3` | tak | Dokładne miejsce lądowania dla tej podróży w tym samym świecie. Wymaga `world_write`. Opcjonalne. |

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

## chunk_unload

Chunk ma zostać wyładowany.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `chunk` | [`handle:chunk`](README.md#handles) | nie | Chunk. |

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

Klient się zalogował, a serwer sprawdził blokadę dostępu, białą listę i dostępność miejsca. Jeśli serwer odmawia dostępu, zdarzenie jest od początku anulowane i zawiera powód podany przez serwer. Po anulowaniu serwer odmawia dostępu z podanego powodu. Cofnięcie anulowania pozwala przejść kontrolę, która zakończyła się odmową. Pozostałe kontrole serwera nadal obowiązują.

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

Gracz zginął. Zdarzenie występuje po zniknięciu przedmiotów z Klątwą znikania, zanim cokolwiek wypadnie. Przy włączonej regule `keepInventory` lub w trybie widza pole `drops` jest puste, a `xp` ma wartość 0. Pole `drops` nie obejmuje osobnych tabel łupów.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 53 | 1.0 | region | nie | `core` |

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
| `reason` | `str` | nie | `dropped` po udanym wyrzucie, `denied` w razie odmowy lub `changed`, jeśli warunki wstępne nie są już spełnione. |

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

## entity_leash

Gracz zaraz przywiąże byt do czegoś nowego: smyczą użytą na stworzeniu lub łodzi, przywiązując to, co prowadzi, do płotu lub innego bytu, albo odbierając to z płotu. Zdarzenie zachodzi raz dla każdego bytu, zanim smycz się zużyje, pojawi się węzeł lub zejdzie smycz, którą byt już ma. Po anulowaniu ten byt pozostaje bez zmian, a użycie na tym się kończy, jeśli nie ma już czego przywiązać. Żadnego pola nie można zmienić. Nic nie zostaje przywiązane, jeśli procedura obsługi usunie lub przeniesie któryś z bytów albo to, co miałoby je trzymać, zmieni ich wyposażenie albo zmieni trzymany przedmiot, wybrane pole paska szybkiego dostępu, menu, świat, tryb gry lub pozycję gracza. Zdarzenia nie wywołują lamy wędrownego handlarza, stworzenie, które zmienia się w inne i zachowuje smycz, smycz wczytana razem z chunkiem, polecenia ani działania wtyczek.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 140 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Przywiązywane stworzenie lub łódź. |
| `holder` | [`handle:entity`](README.md#handles) | nie | To, co by go trzymało: gracz, stworzenie, łódź lub węzeł na płocie. Brak, gdy na płocie nie ma jeszcze węzła. Opcjonalne. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który to robi. |
| `pos` | `block_pos` | nie | Płot w świecie bytu. Brak, gdy byt nie jest przywiązywany do płotu. Opcjonalne. |

## entity_unleash

Byt zaraz zejdzie ze smyczy i będzie wolny. Zdarzenie zachodzi raz dla każdego bytu, zanim wypadnie smycz i zanim zużyją się nożyce. Po anulowaniu byt zostaje na smyczy, z wyjątkiem powodu `holder_gone`, przy którym nie ma już nic, co mogłoby go trzymać, więc anulowanie nic nie daje. Przy `distance` byt jest potem przyciągany z powrotem, a zdarzenie zachodzi ponownie dopiero wtedy, gdy byt znów był w zasięgu. Przy `boarding` zachodzi w następnym ticku stworzenia, gdy już jedzie, a po anulowaniu jedzie ono na smyczy. Jeśli wszystkie smycze zostają, nożyce się nie zużywają, a dozownik klika tak jak przy niepowodzeniu, ale fajerwerk zostaje użyty jak zwykle. Żadnego pola nie można zmienić. Gdy robi to gracz lub dozownik, nic nie schodzi ze smyczy, jeśli procedura obsługi usunie lub przeniesie któryś z bytów, zmieni jego wyposażenie albo zmieni trzymany przedmiot, wybrane pole paska szybkiego dostępu, menu, świat, tryb gry lub pozycję gracza. Zdarzenia nie wywołuje byt przywiązywany do czegoś nowego, bo to jest `entity_leash`, byt, który umiera, jest usuwany, trafia do wiadra lub ula, zmienia świat lub zmienia się w inny, polecenia ani działania wtyczek.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 141 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Stworzenie lub łódź na smyczy. |
| `holder` | [`handle:entity`](README.md#handles) | nie | To, co go trzyma: gracz, stworzenie, łódź lub węzeł na płocie. Brak przy powodzie `holder_gone`. Opcjonalne. |
| `cause` | [`enum:UnleashCause`](types.md#unleashcause) | nie | Powód. Późniejsze wersje mogą dodać kolejne. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który to robi. Brak, gdy nie robi tego gracz. Opcjonalne. |
| `pos` | `block_pos` | nie | Dozownik, który ją przecina, w świecie bytu. Opcjonalne. |

## entity_equip

Stworzenie zaraz założy nowy przedmiot lub weźmie go do ręki: podniesiony z ziemi, otrzymany od gracza lub z dozownika. Zdarzenie zachodzi, zanim cokolwiek zmieni właściciela. Ten sam przedmiot o innym zużyciu też jest nowy. Po anulowaniu stworzenie pozostaje bez zmian. Przedmiot na ziemi tam zostaje, a stworzenie nie zwraca na niego uwagi przez 30 sekund. Gracz zachowuje przedmiot, a dozownik klika tak jak przy niepowodzeniu. Żadnego pola nie można zmienić. To samo dzieje się, jeśli procedura obsługi usunie lub przeniesie stworzenie, zmieni jego wyposażenie, usunie przedmiot z ziemi albo zmieni trzymany przedmiot, ekwipunek, wybrane pole paska szybkiego dostępu, menu, świat, tryb gry lub pozycję gracza. Zdarzenia nie wywołuje to, z czym stworzenie się pojawia lub wczytuje, nowa liczba tego samego przedmiotu, to, co jest zdejmowane, ani to, co stworzenie samo wytwarza, przekłada lub zużywa. Nie wywołuje go też to, co trafia do ekwipunku osadnika lub allaya, gracze, stojaki na zbroję i manekiny, polecenia ani działania wtyczek. Blok, który gracz daje kostce siarki, wywołuje zamiast tego `sulfur_cube_swallow`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 142 | 1.193 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Stworzenie. |
| `slot` | `str` | nie | Miejsce wyposażenia, na przykład mainhand lub chest. |
| `old` | `item` | nie | To, co jest tam teraz. Brak, gdy miejsce jest puste. Opcjonalne. |
| `item` | `item` | nie | To, co tam trafia. |
| `source` | [`enum:EquipSource`](types.md#equipsource) | nie | Skąd stworzenie to ma. Późniejsze wersje mogą dodać kolejne wartości. |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz, który to daje. Brak, gdy nie robi tego gracz. Opcjonalne. |
| `pos` | `block_pos` | nie | Dozownik w świecie stworzenia. Opcjonalne. |
