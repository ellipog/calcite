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
| 0 | 1.0 | net | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Połączenie, z którego wysłano zapytanie. |
| `protocol` | `u32` | tak | Wersja protokołu zadeklarowana przez klienta. Zmiana tego pola ustawia numer protokołu w odpowiedzi na zapytanie o stan serwera. |
| `motd` | `text` | tak | Wiadomość dnia. |
| `online` | `i32` | tak | Wyświetlana liczba graczy. |
| `max_players` | `i32` | tak | Wyświetlany limit graczy. |
| `version_name` | `str` | tak | Wyświetlana nazwa wersji. |
| `sample` | `list:str` | tak | Navnene en klient viser under pekeren på spillertallet. De første 100 sendes, på opptil 256 byte hver. |
| `hide_players` | `bool` | tak | Om tallene og navnene skal utelates, slik at klientene viser `???`. |
| `icon` | `str` | tak | Et ikon som vises i stedet for serverens eget: en PNG på 64 × 64 i base64. Det utelates til en behandler gir et. Et tomt viser ingen, og et som ikke er base64 eller er over 64 KiB, endrer ingenting. Opcjonalne. |
| `contact` | `str` | tak | Hvordan man når dem som driver serveren, `status-contact-details` i `server.properties`. Tom for ingen, og en på over 1 KiB endrer ingenting. Lagt til i Calcite 1.31. |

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
| `to_player` | `bool` | tak | Sendes aldri. Sett den til true for at meldingen også skal gå til spilleren som kom inn, som ellers ikke får den, som i vanilla. Siden 1.31. Opcjonalne. |

## player_quit

Gracz opuścił serwer.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `message` | `text` | tak | Wiadomość o opuszczeniu serwera. Pomiń pole, aby jej nie wysyłać. Opcjonalne. |
| `kicked` | `bool` | nie | Om spilleren forlater spillet fordi noen kastet ut spilleren. Utelates ellers. Siden 1.31. Opcjonalne. |

## player_kick

Gracz jest wyrzucany z serwera. Po anulowaniu pozostaje na serwerze.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `reason` | `text` | tak | Powód wyświetlany graczowi. |
| `by_plugin` | `bool` | nie | Om en plugin ba om det med `player_kick`, og ikke `/kick`. Siden 1.31. |
| `leave_message` | `text` | tak | Det alle andre får beskjed om når spilleren forlater spillet. Mens en plugin som følger Paper kjører, er navnet i den uten noe å klikke på, som der. Utelates det, får ingen beskjed. Siden 1.31. Opcjonalne. |
| `cause` | `str` | nie | Hvorfor: `command` for `/kick`, `plugin`, `ban` for `/ban`, `ip_ban` for `/ban-ip`, `whitelist` når de ikke står på en hviteliste som håndheves, `idle` når de ikke har gjort noe på for lenge, eller `flying`, når serveren kaster ut noen som svever for lenge. Alle unntatt de to første kommer bare mens en plugin med `whole_world` er lastet. Siden 1.31. Opcjonalne. |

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
| `gateway` | `block_pos` | nie | Ende-porten som sender dem, i verdenen de er i. Sendes av verter fra 1.31. Opcjonalne. |
| `yaw` | `f32` | tak | Hvilken vei de kommer til å se, i grader. Med `facing` i `/tp` snur de seg først når de er framme, så da er det veien de ser før det. Sendes av verter fra 1.31. Opcjonalne. |
| `pitch` | `f32` | tak | Hvor langt opp eller ned de kommer til å se, i grader. Sendes av verter fra 1.31. Opcjonalne. |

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
| `yaw` | `f32` | tak | Hvilken vei de kommer til å se. Siden 1.31. |
| `pitch` | `f32` | tak | Hvor langt opp eller ned. Siden 1.31. |
| `kind` | `str` | nie | Hva de kommer tilbake ved: `bed`, `anchor`, `forced` for et sted en kommando eller en plugin ga dem, eller `world`. Siden 1.31. |
| `missing` | `bool` | nie | Om sengen eller ankeret deres er borte. Siden 1.31. |
| `ends` | `bool` | nie | Om de kommer fra rulleteksten i Enden og ikke fra døden. Siden 1.31. |
| `asked` | `bool` | nie | Om det er en plugin som får spilleren til å gjenoppstå, og ikke klienten. Siden 1.31. |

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
| `rcon` | `bool` | nie | Om den kom over RCON. Utelates ellers. Opcjonalne. |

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
| `at` | `vec3` | nie | Hvor på blokken vedkommende klikket, som et sted i verdenen. Siden 1.31. |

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
| `at` | `vec3` | nie | Hvor på entiteten vedkommende klikket, målt fra føttene dens. Siden 1.31. |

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
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden som holder blokken. Siden 1.31. |
| `data` | `nbt` | tak | Det blokkentiteten kommer til å ha, slik gjenstanden gir den det og slik `block_entity_nbt_read` ville vist det. Mangler for en blokk uten en. Det en behandler setter, får den når blokken er plassert. `id`, `x`, `y` og `z` kan ikke endres. Siden 1.31. Opcjonalne. |

## item_drop

Gracz wyrzuca przedmiot. Po anulowaniu przedmiot pozostaje na swoim miejscu. W trybie kreatywnym wyrzucenie tworzy nowy przedmiot, więc anulowanie nie dodaje niczego do ekwipunku gracza.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 16 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | tak | Wyrzucany stos. |
| `uuid` | `str` | nie | UUID-en gjenstandsenheten kommer til å ha. Den er ikke i verdenen ennå. Opcjonalne. |
| `entity_id` | `i32` | nie | Nummeret klientene kommer til å kjenne den under. Opcjonalne. |
| `nbt` | `nbt` | tak | Det den enheten kommer til å lagre, slik `entity_nbt_read` ville gitt det, men uten stabelen. Endringer flettes inn i den når den kommer til verden. `id`, `UUID` og `Pos` kan ikke endres. Opcjonalne. |
| `spawns` | `bool` | tak | Sett til usann for å la stabelen forsvinne: den går ut av inventaret, og ingenting kommer til verden. Avbryting går foran. Opcjonalne. |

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

## item_consumed

Gracz zakończył jedzenie lub picie. Anulowanie zachowuje przedmiot i zapobiega jego działaniu.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 18 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `item` | `item` | tak | Stos przedmiotów. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden den er i. Opcjonalne. |
| `replacement` | `item` | tak | Det som er i den hånden etterpå, hvis det skal være noe annet enn vanlig. Opcjonalne. |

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
| `menu` | `i64` | nie | Tallet til menyen, slik `menu_info` gir det. Opcjonalne. |
| `accepts` | `bool` | nie | Om plassen tar imot det klikket ville lagt der: det på pekeren eller, ved et bytte, det i den andre plassen. Utelates utenfor vinduet. Opcjonalne. |
| `gives` | `bool` | nie | Om spilleren kan ta det som ligger i plassen. Opcjonalne. |
| `most` | `i32` | nie | Hvor mange av det klikket ville lagt der, plassen har rom til. Opcjonalne. |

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
| `info` | `nbt` | nie | Det `menu_info` kommer til å si om menyen, utelatt for en virtuell. Opcjonalne. |
| `title` | `text` | tak | Tittelen spilleren ser. Opcjonalne. |

## container_close

Gracz zamknął pojemnik.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 21 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `inventory` | [`handle:inventory`](README.md#handles) | nie | Ekwipunek pojemnika. |
| `info` | `nbt` | nie | Det `menu_info` sa om menyen. Opcjonalne. |
| `reason` | `str` | nie | Hvorfor den ble lukket: `player`, `open_new` for en annen meny, `plugin`, `cant_use`, `death`, `teleport`, `disconnect` eller `unknown`. Opcjonalne. |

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
| `gone` | `nbt` | nie | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Sendes av verter fra 1.31. Opcjonalne. |
| `guards` | `nbt` | nie | Det som beskytter den, hver del en double som mangler når den ikke gjør noe. Det som fortsatt skal trekkes fra `amount`, i denne rekkefølgen: `shield`, delen et hevet skjold tar, `armor` og `toughness`, poengene, `resistance` og `enchantments`, delen hver av dem tar, og `absorption`, poengene. Det som allerede er med i `amount`: `last`, det forrige treff dekker, `cold`, hvor mye mer kulde skader den, og `hat`, delen hjelmen tar. Lagt til i Calcite 1.31. Opcjonalne. |
| `final` | `f32` | tak | Sendes aldri. Sett det for å få trukket fra akkurat så mye, uansett beskyttelse, men absorpsjon tar fortsatt sin del først. Et endelig tall på minst 0. Lagt til i Calcite 1.31. Opcjonalne. |
| `critical` | `bool` | nie | Om det er et kritisk treff fra en spiller. Lagt til i Calcite 1.31. Opcjonalne. |
| `direct` | [`handle:entity`](README.md#handles) | nie | Det som traff, når det ikke er `attacker`, for eksempel pilen. Sendes av verter fra 1.31. Opcjonalne. |

## entity_death

Mob zginął.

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
| `revive` | `f32` | tak | Helsen den sitter igjen med hvis døden avbrytes, mer enn 0 og høyst det meste den kan ha. Mangler feltet, får den full helse. Lagt til i Calcite 1.31. Opcjonalne. |
| `sound` | `str` | tak | ID-en til lyden den dør med, for eksempel `minecraft:entity.zombie.death`. Mangler feltet, høres ingenting. Lagt til i Calcite 1.31. Opcjonalne. |
| `sound_category` | `str` | tak | Hva lyden spilles som, med navnet `/playsound` har for det, for eksempel `hostile`. Lagt til i Calcite 1.31. Opcjonalne. |
| `sound_volume` | `f32` | tak | Lydstyrken, 1 er vanlig. Lagt til i Calcite 1.31. Opcjonalne. |
| `sound_pitch` | `f32` | tak | Tonehøyden, 1 er vanlig. Lagt til i Calcite 1.31. Opcjonalne. |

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
| `face` | [`enum:Face`](types.md#face) | nie | Siden av den blokken. Lagt til i Calcite 1.31. Opcjonalne. |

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
| `entity` | [`handle:entity`](README.md#handles) | nie | Entiteten som eksploderte, hvis den fortsatt er i verdenen. Tent TNT og enderkrystaller er borte da. Sendes av verter fra 1.31. Opcjonalne. |
| `uuid` | `str` | nie | UUID-en til entiteten som eksploderte, borte eller ikke, når serveren vet den. Sendes av verter fra 1.31. Opcjonalne. |
| `fire` | `bool` | tak | Om den etterlater ild der den ødelegger blokker. Sendes av verter fra 1.31. Opcjonalne. |
| `gone` | `nbt` | nie | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Sendes av verter fra 1.31. Opcjonalne. |

## entity_target

Mob wybiera nowy cel. Serwer jeszcze nie wywołuje tego zdarzenia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 31 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Mob. |
| `target` | [`handle:entity`](README.md#handles) | tak | Nowy cel. Pole pomijane, jeśli celu nie ma. Opcjonalne. |
| `was` | [`handle:entity`](README.md#handles) | nie | Målet den har. Utelates hvis den ikke har noe. Sendes av verter fra 1.31. Opcjonalne. |
| `why` | `str` | nie | Hvorfor: `closest_player`, `closest_entity`, `target_attacked_entity`, `target_attacked_nearby_entity`, `target_attacked_owner`, `owner_attacked_target`, `defend_village`, `collision` eller `reinforcement_target`, eller `forgot_target` eller `target_died` når den gir opp målet. Sendes av verter fra 1.31. Opcjonalne. |

## portal_use

Gracz lub inny byt ma przejść przez portal. Zdarzenie występuje przed utworzeniem wyjścia.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 32 | 1.0 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Byt. |
| `from` | [`handle:world`](README.md#handles) | nie | Świat, który byt opuszcza. |
| `to` | [`handle:world`](README.md#handles) | tak | Świat, do którego byt przechodzi. |
| `kind` | `str` | nie | Hva slags: `nether`, `end` eller `gateway`. Sendes av verter fra 1.31. Opcjonalne. |
| `at` | `vec3` | tak | Hvor den sender dem, før en utgang er funnet der. Kan endres for en Nether-portal, og når en spiller går gjennom en Ende-portal, som da sender dem til akkurat det stedet. Sendes av verter fra 1.31. Opcjonalne. |
| `search_radius` | `i32` | tak | Hvor langt unna den leter etter en portal der, i blokker, høyst 256. Bare for en Nether-portal, siden 1.31. Opcjonalne. |
| `creates` | `bool` | tak | Om det bygges en portal når ingen finnes. Uten en går de ingen steder. Bare for en Nether-portal, siden 1.31. Opcjonalne. |
| `creation_radius` | `i32` | tak | Hvor langt unna den leter etter plass til å bygge en, høyst 64. Bare for en Nether-portal, siden 1.31. Opcjonalne. |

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
| `x` | `i32` | nie | X-en dens, i chunker. Sendes av verter fra 1.31. Opcjonalne. |
| `z` | `i32` | nie | Z-en dens, i chunker. Sendes av verter fra 1.31. Opcjonalne. |

## chunk_unload

Chunk ma zostać wyładowany.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 34 | 1.0 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Świat. |
| `chunk` | [`handle:chunk`](README.md#handles) | nie | Chunk. |
| `x` | `i32` | nie | X-en dens, i chunker. Sendes av verter fra 1.31. Opcjonalne. |
| `z` | `i32` | nie | Z-en dens, i chunker. Sendes av verter fra 1.31. Opcjonalne. |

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
| `was_raining` | `bool` | nie | Om det regnet før. Sendes av verter fra 1.31. Opcjonalne. |
| `was_thundering` | `bool` | nie | Om det tordnet før. Sendes av verter fra 1.31. Opcjonalne. |
| `cause` | `i32` | nie | Hva som endrer det: 0 for været selv, 1 for en natt noen sov gjennom, 2 for en plugin og 3 for en kommando. Sendes av verter fra 1.31. Opcjonalne. |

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
| `took` | `i64` | nie | Hvor lenge ticken har vart til nå, i nanosekunder. Lagt til i Calcite 1.31. |
| `left` | `i64` | nie | Hvor lenge det er til neste tick skal starte, i nanosekunder. Under 0 hvis den er forsinket. Lagt til i Calcite 1.31. |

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
| `connection` | [`handle:connection`](README.md#handles) | nie | Tilkoblingen. |
| `address` | `str` | nie | Klientens adresse, eller den videresendte adressen bak en proxy. |
| `transferred` | `bool` | nie | Om klienten kom via en overføring. |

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
| `from` | `i32` | tak | Hvor den delen begynner i `command`, talt i UTF-16-enheter. Den holdes innenfor kommandoen. Lagt til i Calcite 1.31. |
| `length` | `i32` | tak | Hvor lang den delen er, i UTF-16-enheter. Lagt til i Calcite 1.31. |
| `tooltips` | `list:nbt` | tak | Det klienten viser om et forslag under pekeren: en liste med compounds, hver med forslaget som `text` og en tekstkomponent som `tooltip`. Forslag uten slik tekst er ikke med. Lagt til i Calcite 1.31. |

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
| `message` | `text` | tak | Det alle får vite, og som dødsskjermen viser. Mangler feltet, får ingen vite noe, og skjermen gir ingen grunn. Lagt til i Calcite 1.31. Opcjonalne. |
| `screen_message` | `text` | tak | Det dødsskjermen viser i stedet for `message`. Lagt til i Calcite 1.31. Opcjonalne. |
| `show_messages` | `bool` | tak | Om `message` vises i det hele tatt, slik `showDeathMessages` sier hvis ingen håndterer endrer det. Lagt til i Calcite 1.31. Opcjonalne. |
| `keep_inventory` | `bool` | tak | Om spilleren beholder det de bærer, slik `keepInventory` sier hvis ingen håndterer endrer det. `drops` slippes uansett. Lagt til i Calcite 1.31. Opcjonalne. |
| `keep_level` | `bool` | tak | Om spilleren beholder erfaringen sin, slik `keepInventory` sier hvis ingen håndterer endrer det. `xp` slippes uansett. Lagt til i Calcite 1.31. Opcjonalne. |
| `keep_items` | `list:item` | tak | Items spilleren sitter igjen med når de mister resten. Ta dem ut av `drops`, ellers blir det to av hver. Lagt til i Calcite 1.31. Opcjonalne. |
| `respawn_xp` | `i32` | tak | Erfaringspoeng spilleren får når de respawner, med mindre `keep_level` er på. Lagt til i Calcite 1.31. Opcjonalne. |
| `respawn_level` | `i32` | tak | Nivået spilleren respawner med, før `respawn_xp` legges til, med mindre `keep_level` er på. Lagt til i Calcite 1.31. Opcjonalne. |
| `respawn_total_xp` | `i32` | tak | Den samlede erfaringen spilleren respawner med, før `respawn_xp` legges til, med mindre `keep_level` er på. Lagt til i Calcite 1.31. Opcjonalne. |
| `revive` | `f32` | tak | Helsen spilleren sitter igjen med hvis døden avbrytes, mer enn 0 og høyst det meste de kan ha. Mangler feltet, får de full helse. Lagt til i Calcite 1.31. Opcjonalne. |
| `sound` | `str` | tak | ID-en til lyden andre hører når spilleren dør, for eksempel `minecraft:entity.player.death`. Mangler feltet, høres ingenting. Lagt til i Calcite 1.31. Opcjonalne. |
| `sound_category` | `str` | tak | Hva lyden spilles som, med navnet `/playsound` har for det, for eksempel `player`. Lagt til i Calcite 1.31. Opcjonalne. |
| `sound_volume` | `f32` | tak | Lydstyrken, 1 er vanlig. Lagt til i Calcite 1.31. Opcjonalne. |
| `sound_pitch` | `f32` | tak | Tonehøyden, 1 er vanlig. Lagt til i Calcite 1.31. Opcjonalne. |

## player_swing

Klient zgłosił zamach ręką. Zdarzenie występuje przed obsługą zamachu przez serwer. Pakiet nie określa ręki, więc serwer używa ręki głównej.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 54 | 1.1 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Ręka główna. |
| `item` | `item` | nie | Stos w ręce głównej. Pole pomijane, gdy ręka jest pusta. Opcjonalne. |
| `sneaking` | `bool` | nie | Czy według serwera gracz się skrada. |
| `block` | `block_pos` | nie | Blokken spilleren ser på, hvis en er innen rekkevidde og ingen entitet er foran den. Siden 1.31. Opcjonalne. |
| `face` | [`enum:Face`](types.md#face) | nie | Siden av den spilleren ser på. Siden 1.31. Opcjonalne. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Entiteten vedkommende ser på, hvis en er innen rekkevidde og ingen blokk er foran den. Siden 1.31. Opcjonalne. |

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
| `fuel` | `i32` | nie | Hvor mange brygg til brenselet holder til. |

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
| `handled` | `bool` | tak | Ustaw true, aby zastąpić zwykłe użycie. Serwer zachowa przedmiot i zastosuje tylko wskazany czas odnowienia. |
| `cooldown_ticks` | `i32` | tak | Wartość od 1 do 72000 ustawia czas odnowienia w tickach dla domyślnej grupy stosu, niezależnie od tego, czy wtyczka obsłużyła użycie. Odliczanie zaczyna się w chwili użycia i zastępuje własny czas odnowienia przedmiotu. Wartość 0 nie uruchamia odliczania, a przy zwykłym użyciu przedmiot zachowuje własny czas odnowienia. |
| `block` | `block_pos` | nie | Blokken innen rekkevidde som vedkommende ser på, bak en eventuell entitet. Siden 1.31. Opcjonalne. |
| `face` | [`enum:Face`](types.md#face) | nie | Siden av den som vedkommende ser på. Siden 1.31. Opcjonalne. |
| `at` | `vec3` | nie | Hvor på den vedkommende ser, som et sted i verdenen. Siden 1.31. Opcjonalne. |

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
| `aimed` | `bool` | nie | Om det er selve slaget, og ikke et sveip som også når entiteten. Et støt med spyd er det for hver entitet det treffer, rett før den skades. Lagt til i Calcite 1.31. Opcjonalne. |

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
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen som har regelen for seg selv, en som en plugin har laget. Utelatt for en av serverens regler, som de andre verdenene deler. Sendes av verter fra 1.31. Opcjonalne. |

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

## recipe_book_place

Gracz wybrał recepturę w księdze receptur i serwer zaraz przeniesie jego przedmioty do otwartej siatki wytwarzania lub otwartego pieca. Zdarzenie występuje także wtedy, gdy graczowi brakuje przedmiotów i księga pokazałaby tylko, których. Po anulowaniu nic nie zostaje przeniesione. Nie towarzyszy mu `inventory_click`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 84 | 1.30 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Gracz. |
| `inventory` | [`handle:inventory`](README.md#handles) | nie | Otwarty ekwipunek. |
| `recipe` | `str` | nie | ID receptury. |
| `all` | `bool` | nie | Określa, czy gracz kliknięciem z Shiftem zażądał tylu, ile się zmieści. |

## explosion_blocks

En eksplosjon har skadet og skjøvet det den nådde, og skal til å ødelegge blokker. Avbryter du, blir de stående, og eksplosjonen verken ses eller høres. Vil du stoppe hele, avbryt `explosion`, som kommer før noen blir skadet.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 85 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `center` | `vec3` | nie | Midtpunktet. |
| `power` | `f32` | nie | Styrken. |
| `blocks` | `list:block_pos` | tak | Blokkene den ødelegger, uten luft. En håndterer kan ta noen ut og legge andre til. |
| `effect` | `str` | nie | Hva den gjør med dem: `destroy`, `destroy_with_decay`, der noe av det de slipper går tapt, eller `trigger`, slik en vindladning åpner dører. |
| `yield` | `f32` | tak | Hvor mye av det blokkene slipper som blir igjen, fra 0 for ingenting til 1 for alt. Med `destroy_with_decay` er det 1 delt på styrken. Et endelig tall på minst 0. |
| `source` | `str` | nie | Typen til entiteten som eksploderte, eller tom uten noen. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Entiteten som eksploderte, hvis den fortsatt er i verdenen. Opcjonalne. |
| `uuid` | `str` | nie | UUID-en til entiteten som eksploderte, borte eller ikke, når serveren vet den. Opcjonalne. |
| `actor` | `nbt` | nie | Den som utløste den, som et compound med `uuid` i fire heltall, når serveren vet det. Opcjonalne. |
| `gone` | `nbt` | nie | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Opcjonalne. |

## entity_change_block

En entitet som ikke er en spiller, skal til å endre en blokk: en enderman tar eller setter ned en, en fallende blokk lander, en sau gresser, en zombie bryter ned en dør, en mob tråkker ned åkerjord, en ravager eller en wither knuser det som står i veien, eller en båt en vannlilje. Avbryter du, blir blokken som den er. En fallende blokk som nektes, blir borte og slipper ingenting.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 86 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken. |
| `from` | `u32` | nie | Tilstanden den har nå. |
| `state` | `u32` | nie | Tilstanden den får. |

## entity_shoot

En spiller eller en mob skal til å skyte med bue eller armbrøst. Utløses før `entity_coming` for det som skytes. Avbryter du, kommer prosjektilet ikke inn i verdenen. Det som ble spent på, brukes opp likevel. `entity_coming` kommer ikke for et prosjektil som en plugin fjerner her.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 87 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Den som skyter. |
| `projectile` | [`handle:entity`](README.md#handles) | nie | Det som skytes. Det kan leses og endres som enhver annen entitet. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `weapon` | `item` | nie | Buen eller armbrøsten. |
| `ammo` | `item` | nie | Det den skyter med. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden som holder våpenet. |
| `force` | `f32` | nie | Hvor langt buen ble spent, fra 0 til 1, eller en tredel av farten en armbrøst eller en mob skyter med. |

## player_toggle

En spiller skal til å begynne eller slutte å snike, sprinte, fly, glidefly eller svømme, slik klienten eller bevegelsen deres sier. Avbryter du, blir de som de er, og klienten får beskjed.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 88 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `what` | `str` | nie | `sneak`, `sprint`, `fly`, `glide` eller `swim`. |
| `on` | `bool` | nie | Om de begynner. |

## player_food

Maten til en spiller skal til å endre seg fordi de spiser, blir sultne eller har en metningseffekt. Avbryter du, blir mat og metning som de er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 89 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `food` | `i32` | tak | Hvor mye mat de har etterpå. En endret verdi holdes mellom 0 og 20. |
| `item` | `item` | nie | Det de spiser. Opcjonalne. |
| `why` | `str` | nie | `eat`, `hunger` eller `effect`. |
| `whole` | `i32` | nie | Det `food` ville vært hvis ingenting holdt det på 20. |

## entity_combust

En mob, en spiller, en gjenstand på bakken eller en erfaringskule har tatt fyr, før det begynner å brenne. Avbryter du, får de tilbake ilden de hadde før, som oftest ingen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 90 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Den som brenner. |
| `seconds` | `f32` | tak | Hvor lenge, før rustningen gjør det kortere. |
| `by` | [`handle:entity`](README.md#handles) | nie | Entiteten som gjorde det, for eksempel en brennende zombie, en pil eller et lyn. Opcjonalne. |
| `why` | `str` | nie | `entity`, `fire`, `lava` eller `sun`. |
| `gone` | `nbt` | nie | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Opcjonalne. |

## player_fish

En spiller kaster ut en fiskestang eller drar den inn. Avbryter du et kast, kommer kroken ikke inn i verdenen, og avbryter du resten, blir kroken der den er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 91 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `hook` | [`handle:entity`](README.md#handles) | nie | Kroken. |
| `state` | `str` | nie | `fishing` når de kaster, `caught_fish`, `caught_entity`, `in_ground` eller `reel_in`. |
| `caught` | [`handle:entity`](README.md#handles) | nie | Entiteten de drar inn, eller gjenstanden de fikk, som ikke er i verdenen ennå og kan endres. Opcjonalne. |
| `xp` | `i32` | tak | Erfaringen en fangst gir. Ikke under 0. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden som holder stangen. |

## entity_shear

En spiller skal til å klippe en mob. Avbryter du, blir moben og saksen som de er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 92 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Moben. |
| `item` | `item` | nie | Saksen. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden som holder den. |
| `items` | `list:item` | tak | Det som klippes av. |

## player_bed

En spiller skal til å legge seg i en seng, prøvde å legge seg i en som ikke kan brukes, eller går ut av en. Avbryter du, blir de stående, og for en seng som ikke kan brukes, uteblir også beskjeden og eksplosjonen. At de går ut, kan ikke avbrytes.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 93 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Sengen. |
| `what` | `str` | nie | `enter` eller `leave`. |
| `result` | `str` | nie | Om de får sove: `ok`, `not_possible_now`, `not_possible_here`, `not_safe`, `too_far_away`, `obstructed` eller `explosion`. |
| `allows` | `bool` | tak | Om de får legge seg. True for `ok` og false for de andre, med mindre en håndterer endrer det. |
| `explodes` | `bool` | tak | Om sengen eksploderer, eller en halmseng går i stykker. Mangler der den ikke ville gjort det. Opcjonalne. |
| `message` | `text` | tak | Det de får beskjed om når sengen ikke kan brukes. Opcjonalne. |

## player_hide

En plugin skjulte en spiller eller entitet for en spiller, eller viser den for dem igjen. Fortelles på slutten av samme tick. Så lenge en plugin lytter til dette, vises en spiller som blir med, ikke for noen, og ingen for dem, før pluginene har hørt `player_join`. En som skjules der, har derfor aldri vært synlig.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 94 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren den skjules for. |
| `uuid` | `str` | nie | UUID-en til den eller det som skjules, med små bokstaver og bindestreker. |
| `hidden` | `bool` | nie | Om de ikke lenger kan se den. |

## entity_interact

En entitet som ikke er en spiller, skal til å utløse en blokk ved å være på den, i den eller ved den. Avbryter du, blir blokken som den er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 95 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken. |
| `how` | `str` | nie | Hva den gjør: tråkker på en trykkplate (`plate`), trykker inn en treknapp (`button`), drar i en snubletråd (`tripwire`), vipper et dryppblad (`dripleaf`), får malm til å lyse (`ore`), åpner en dør (`door`), tråkker ned åkerjord (`trample`) eller tråkker på et egg (`egg`). |

## entity_mount

En entitet eller en spiller setter seg på en annen entitet, eller går av den. Avbryter du, hindres det hvis `asked` er sant. Ellers skjer det uansett, eller det har allerede skjedd.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 96 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Den som rir. |
| `vehicle` | [`handle:entity`](README.md#handles) | nie | Det den rir på. |
| `on` | `bool` | nie | Om den setter seg på. |
| `asked` | `bool` | nie | Om det kan hindres ved å avbryte. |

## vehicle_damage

En båt eller en gruvevogn skal til å bli skadet av et angrep, et prosjektil eller en eksplosjon. Går den i stykker av det, kommer hendelsen en gang til med `breaks`, og avbryter du den, blir den hel.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 97 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Båten eller gruvevognen. |
| `source` | [`handle:registry_entry`](README.md#handles) | nie | Skadetype. |
| `attacker` | [`handle:entity`](README.md#handles) | nie | Den som gjorde det. Opcjonalne. |
| `direct` | [`handle:entity`](README.md#handles) | nie | Det som traff, når det ikke er `attacker`, for eksempel pilen. Opcjonalne. |
| `amount` | `f32` | tak | Skaden. Endres den når `breaks` er sant, har det ingen virkning. |
| `breaks` | `bool` | nie | Om den skal til å gå i stykker. |
| `gone` | `nbt` | nie | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Opcjonalne. |

## hanging_break

Et maleri, en ramme, en knute på et bånd eller en pute skal til å gå i stykker, eller gjenstanden i en ramme skal til å slås ut. Avbryter du, blir det som det er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 98 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Det som henger der. |
| `cause` | `str` | nie | `physics` når ingenting holder det lenger, `obstruction` når noe er i veien, `entity`, `explosion` eller `default`. |
| `by` | [`handle:entity`](README.md#handles) | nie | Den eller det som ødelegger det. Opcjonalne. |
| `direct` | [`handle:entity`](README.md#handles) | nie | Det som traff, når det ikke er `by`, for eksempel pilen. Opcjonalne. |
| `source` | [`handle:registry_entry`](README.md#handles) | nie | Skadetypen, når det blir skadet. Opcjonalne. |
| `item` | `bool` | nie | Om bare gjenstanden i en ramme slås ut, og rammen blir. |
| `gone` | `nbt` | nie | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Opcjonalne. |

## entity_air

Luften til en spiller eller en mob skal til å endre seg: mindre under vann, mer over vann. Avbryter du, blir den som den er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 99 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Spilleren eller moben. |
| `had` | `i32` | nie | Hvor mye den har nå, i ticks. |
| `air` | `i32` | tak | Hvor mye den får. Ved -20 blir den skadet og har 0 igjen. |

## entity_leash

Båndet til en entitet skal til å festes til noe, eller løsner. Gjør en spiller det, hindres det ved å avbryte. Ellers har det allerede skjedd.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 100 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Entiteten i båndet. |
| `holder` | [`handle:entity`](README.md#handles) | nie | Den eller det den festes til, en spiller eller knuten på et gjerde. Utelates når båndet løsner. Opcjonalne. |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren som gjør det. Opcjonalne. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden de bruker. Opcjonalne. |
| `why` | `str` | nie | `tie`, eller når det løsner `player`, `distance` eller `holder_gone`. |

## entity_tame

En spiller har temmet en mob. Avbryter du, er den fortsatt vill, som om det ikke hadde virket.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 101 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Moben. |
| `owner` | [`handle:player`](README.md#handles) | nie | Spilleren. |

## creeper_charge

Et lyn skal til å lade en creeper. Avbryter du, blir den som den er, men den blir fortsatt skadet.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 102 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Creeperen. |
| `bolt` | [`handle:entity`](README.md#handles) | nie | Lynet. Opcjonalne. |

## entity_knockback

Et treff eller en eksplosjon skal til å dytte en mob eller en spiller. Avbryter du, blir bevegelsen deres som den er. Utløses ikke av et dytt som ikke endrer noe, for eksempel ett de motstår, og heller ikke for rustningsstativer.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 103 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Den som blir dyttet. |
| `by` | [`handle:entity`](README.md#handles) | nie | Den som forårsaket det: den som slo, eller den som skjøt det som traff. Opcjonalne. |
| `direct` | [`handle:entity`](README.md#handles) | nie | Det som traff, når det ikke er `by`, for eksempel pilen. Opcjonalne. |
| `source` | [`handle:registry_entry`](README.md#handles) | nie | Skadetypen til treffet det er en del av. Opcjonalne. |
| `why` | `str` | nie | `hurt` for dyttet ethvert treff gir, `attack` for det en spurt eller en fortryllelse legger til, `sweep`, `shield`, `projectile` for en pils eget, eller `explosion`. |
| `strength` | `f64` | nie | Hvor kraftig det er, før motstanden deres. |
| `push` | `vec3` | tak | Det som legges til bevegelsen deres, i blokker per tick. |
| `gone` | `nbt` | nie | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Opcjonalne. |

## client_payload

En klient i spill sendte en egen datapakke på en kanal plugins har åpnet med `channel_open` eller `channel_open_quietly`. Alle plugins hører det, uansett hvem som åpnet kanalen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 104 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `channel` | `str` | nie | ID-en til kanalen. |
| `payload` | `nbt` | nie | Innholdet, en rekke byte. |

## client_channels

En klient i spill meldte fra om kanaler for egne datapakker den ikke hadde, eller tok noen tilbake.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 105 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `channels` | `list:str` | nie | ID-ene til kanalene, i rekkefølgen klienten nevnte dem. |
| `added` | `bool` | nie | Om den har dem nå. |

## unknown_command

En spiller, konsollen, RCON, en kommandoblokk eller en gruvevogn med en ga en kommando ingen kjenner, eller bare starten på en, og er i ferd med å få vite det. Endres meldingen, får de den i stedet for serverens egen, og utelates den, får de ingenting.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 106 | 1.31 | region, global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren, utelatt for alle andre. Opcjonalne. |
| `command` | `str` | nie | Kommandoen uten `/`. |
| `message` | `text` | tak | Det de får vite. Opcjonalne. |
| `rcon` | `bool` | nie | Om den kom over RCON. Utelates ellers. Opcjonalne. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen til kommandoblokken eller gruvevognen. Utelates for alle andre. Opcjonalne. |
| `pos` | `block_pos` | nie | Kommandoblokken. Opcjonalne. |
| `minecart` | [`handle:entity`](README.md#handles) | nie | Gruvevognen med en kommandoblokk. Opcjonalne. |
| `name` | `str` | nie | Navnet den går under: navnet den har fått, eller `@`. Opcjonalne. |

## commands_sent

Klienten til en spiller er i ferd med å få sendt kommandoene den viser og fullfører. Et navn som tas av listen, vises ikke, men virker fortsatt for en spiller som skriver det og har lov. Navn som ikke var der, legges ikke til.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 107 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `commands` | `list:str` | tak | Navnene på kommandoene, uten `/`. |
| `trees` | `list:nbt` | tak | Argumentene klienten viser for kommandoene dine i stedet for dem de ble registrert med: en liste, tom til å begynne med, der du legger til compounds med `commands`, handlene deres, og `nodes`. Uten noder viser klienten ingen av dem. En node med `names` vises som kommandoene med de navnene, uansett hvem de tilhører og om de finnes eller ikke. Serveren leser fortsatt en kommando slik den ble registrert. |

## client_options

En spiller i spillet endret innstillingene i klienten sin.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 108 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `options` | `nbt` | nie | Innstillingene, slik `connection_info` gir dem. |
| `before` | `nbt` | nie | Hva de var. |

## bucket_use

En spiller er i ferd med å fylle en bøtte fra en blokk, eller tømme en.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 109 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken som tømmes, eller der det helles. |
| `clicked` | `block_pos` | nie | Blokken spilleren klikket på. |
| `face` | [`enum:Face`](types.md#face) | nie | Siden spilleren klikket på. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden den er i. |
| `fills` | `bool` | nie | Om den fylles, og ikke tømmes. |
| `item` | `item` | nie | Bøtten. |
| `result` | `item` | tak | Det spilleren får for den. En spiller i kreativ modus beholder den som tømmes. |

## player_hit_block

En spiller klikket på en blokk for å grave den. Skjer én gang per klikk, før blokken får vite om det og før `player_break_check`. Avbrytes den, blir blokken stående. Blokker spilleren ikke kan grave, for eksempel under spawn-beskyttelsen, meldes ikke.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 110 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `pos` | `block_pos` | nie | Blokken. |
| `face` | [`enum:Face`](types.md#face) | nie | Siden spilleren klikket på. |
| `item` | `item` | nie | Itemet i hovedhånden. Utelates hvis hånden er tom. Opcjonalne. |
| `instant` | `bool` | tak | Om blokken knuses med en gang, slik gress gjør, og alle blokker i kreativ modus. Sett den til true for å knuse en som ellers ikke ville gjort det. False har ingen virkning. |

## player_dig_abort

En spiller slapp en blokk innen rekkevidde før den ble ødelagt, også en som spilleren ikke fikk grave i.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 111 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `pos` | `block_pos` | nie | Blokken. |
| `item` | `item` | nie | Gjenstanden i hovedhånden, utelatt hvis den er tom. Opcjonalne. |

## player_release_item

En spiller slapp en gjenstand vedkommende brukte, som en bue eller et skjold, før den gjør det den gjør da. En gjenstand som brukes opp, som mat, slippes ikke.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 112 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden den er i. |
| `item` | `item` | nie | Gjenstanden. |
| `ticks` | `i32` | nie | Hvor mange ticks den ble brukt. |

## player_step

En spillers skritt er i ferd med å trykke ned en trykkplate, tråkke ned dyrket jord eller knuse et skilpaddeegg. Avbrytes hendelsen, blir blokken som den er, og for en plate spilleren blir stående på, kommer spørsmålet igjen hvert tick. Et skritt på en snubletråd meldes ikke.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 113 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `pos` | `block_pos` | nie | Blokken. |

## restart_handoff

En hot restart er i ferd med å lagre verdenen og overlate spillerne til den nye prosessen. `on_unload` kommer etter at den siste pluginens handler er ferdig. Det en handler endrer, blir lagret og tatt med over. Handlerne kjøres fra den sist lastede pluginen til den første. Mislykkes omstarten, fortsetter denne prosessen, og en plugin som har fått `whole_world`, får `on_reload` med sin egen versjon.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 114 | 1.31 | global | nie | `core` |

## item_despawn

En gjenstand har ligget der i fem minutter og skal til å forsvinne. Avbryter du, blir den liggende like lenge til.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 115 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Gjenstanden. |
| `at` | `vec3` | nie | Der den ligger. |

## potion_splash

En kastet eliksir gikk i stykker, før den gjør noe med noen. Avbryter du, virker verken effektene eller vannet, og en dvelende eliksir etterlater ingen sky. Ild på stedet den traff, er slukket allerede.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 116 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Eliksiren. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen den er i. |
| `at` | `vec3` | nie | Der den er. |
| `hit` | [`handle:entity`](README.md#handles) | nie | Entiteten den traff. Opcjonalne. |
| `pos` | `block_pos` | nie | Blokken den traff. Opcjonalne. |
| `face` | [`enum:Face`](types.md#face) | nie | Siden av den blokken. Opcjonalne. |
| `lingering` | `bool` | nie | Om det er en dvelende eliksir. |
| `targets` | [`list:handle:entity`](README.md#handles) | tak | De som får effektene, hvis den har noen: mober og spillere i nærheten. En håndterer kan legge til andre i samme verden. Tom for en dvelende eliksir. |
| `strengths` | `list:f64` | tak | En liste med desimaltall, ett for hver av `targets`: hvor sterkt den når dem, opptil 1. De med 0 får ingenting. |
| `hurt` | [`list:handle:entity`](README.md#handles) | tak | De som vannet skader. En håndterer kan ta ut noen og legge til andre mober. Opcjonalne. |
| `put_out` | [`list:handle:entity`](README.md#handles) | tak | De som brenner og slukkes av vannet. Opcjonalne. |
| `refreshed` | [`list:handle:entity`](README.md#handles) | tak | Aksolotlene som får luft av vannet. Opcjonalne. |
| `cloud` | [`handle:entity`](README.md#handles) | nie | Skyen en dvelende eliksir etterlater. Den er ikke i verdenen ennå, og en håndterer kan endre den. Opcjonalne. |
| `gone` | `nbt` | nie | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Opcjonalne. |

## entity_breed

To dyr eller landsbyboere skal til å få en unge. Avbryter du, blir den ikke født. `entity_coming` kommer etterpå. Sendes ikke for dem som legger egg eller gyter: skilpadder, frosker og snusere.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 117 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Ungen. Den er ikke i verdenen ennå, og en håndterer kan endre den. |
| `mother` | [`handle:entity`](README.md#handles) | nie | Den som får den. |
| `father` | [`handle:entity`](README.md#handles) | nie | Den andre. |
| `breeder` | [`handle:player`](README.md#handles) | nie | Spilleren som matet dem. Opcjonalne. |
| `xp` | `i32` | tak | Erfaringen det gir, 0 for ingen. |

## player_totem

En spiller er i ferd med å dø hvis ikke en udødelighetstotem redder dem. Sendes enten de holder en eller ikke, men ikke for det en totem aldri redder noen fra, som tomrommet og `/kill`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 118 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden som holder totemen, utelatt når ingen av dem gjør det. Opcjonalne. |
| `saves` | `bool` | tak | Om de overlever, noe som bruker opp totemen. En håndterer kan redde dem uten en også. |

## slime_split

En slim, en magmakube eller en svovelkube døde og skal til å dele seg i mindre. Avbryter du, blir det ingen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 119 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `body` | `nbt` | nie | Hva den var, slik `entity_body` har det, uten alt den hadde på seg eller gjorde. Den er borte allerede. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen den var i. |
| `count` | `i32` | tak | Hvor mange den deler seg i, opptil 1024. |

## stand_swap

En spiller skal til å gi et rustningsstativ noe, ta noe fra det, eller begge deler. Avbryter du, blir begge som de er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 120 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Rustningsstativet. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden de bruker. |
| `slot` | `str` | nie | Hvor på stativet: `mainhand`, `offhand`, `feet`, `legs`, `chest` eller `head`. |
| `held` | `item` | nie | Det de holder. Opcjonalne. |
| `has` | `item` | nie | Det stativet har der. Opcjonalne. |

## vehicle_move

En båt eller en gruvevogn flyttet eller snudde seg. Utløses én gang når ticken slutter.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 121 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Båten eller gruvevognen. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen den er i. |
| `from` | `vec3` | nie | Hvor den var. |
| `to` | `vec3` | nie | Hvor den er. |
| `from_yaw` | `f32` | nie | Hvor den vendte. |
| `from_pitch` | `f32` | nie | Hvor langt opp eller ned den pekte. |
| `yaw` | `f32` | nie | Hvor den vender. |
| `pitch` | `f32` | nie | Hvor langt opp eller ned den peker. |

## menu_drag

En spiller slapp etter å ha dratt en stabel over plassene i en meny, før den legges i dem. Én plass teller også.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 122 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `menu` | `i64` | nie | Tallet til menyen, slik `menu_info` gir det. |
| `kind` | `i32` | nie | 0 for å fordele den jevnt, 1 for én i hver, 2 for en full stabel i hver i kreativ modus. |
| `slots` | `nbt` | nie | Det hver plass ville hatt, etter nummeret i menyen. |
| `carried` | `item` | nie | Stabelen på pekeren. Opcjonalne. |
| `left` | `item` | tak | Det som blir igjen på pekeren, utelatt for ingenting. Opcjonalne. |

## creative_slot

En spiller i kreativ modus legger en stabel i inventaret sitt, eller slipper en, fra den kreative menyen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 123 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `slot` | `i32` | nie | Plassen i menyen til inventaret, eller -1 for å slippe den. |
| `item` | `item` | tak | Stabelen, utelatt for å tømme plassen. Opcjonalne. |

## inventory_close

En spiller lukket sitt eget inventar, før det som ligger i håndverksrutenettet, legges tilbake.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 124 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |

## swap_hands

En spiller bytter det de holder, med det i den andre hånden.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 125 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `main` | `item` | tak | Det som kommer i hovedhånden, utelatt for ingenting. Opcjonalne. |
| `off` | `item` | tak | Det som kommer i den andre hånden, utelatt for ingenting. Opcjonalne. |

## item_damage

En gjenstand en spiller bruker eller har på seg, er i ferd med å slites.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 126 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `item` | `item` | nie | Stabelen, før det. |
| `slot` | `i32` | nie | Plassen i inventaret til spilleren, eller -1 for pekeren. |
| `amount` | `i32` | tak | Hvor mye holdbarhet den mister. |
| `asked` | `i32` | nie | Hvor mye den ville mistet uten fortryllelsene sine. |

## item_break

En gjenstand en spiller bruker eller har på seg, er utslitt og i ferd med å gå i stykker.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 127 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `item` | `item` | nie | Stabelen. |
| `slot` | `i32` | nie | Plassen i inventaret til spilleren, eller -1 for pekeren. |

## item_mend

Erfaring er i ferd med å reparere en gjenstand en spiller holder eller har på seg. Avbryting lar gjenstanden være, og spilleren får all erfaringen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 128 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `item` | `item` | nie | Stabelen, før det. |
| `slot` | `i32` | nie | Plassen i inventaret til spilleren. |
| `orb` | [`handle:entity`](README.md#handles) | nie | Erfaringskulen, utelatt for erfaring fra utvinning. Opcjonalne. |
| `points` | `i32` | nie | Erfaringen det er. |
| `amount` | `i32` | tak | Hvor mye holdbarhet den får tilbake. |

## menu_result

Det som ligger i et håndverksrutenett, en ambolt, et smibord, en slipestein, et kartografbord, en vevstol eller en steinsag, er endret, eller navnet i en ambolt er det, og resultatet blir funnet på nytt. Når ett klikk lager flere, kommer den før hver av dem. `menu_info` og plassene i menyen viser den slik den er nå.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 129 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `info` | `nbt` | nie | Det `menu_info` sier om menyen. |
| `slot` | `i32` | nie | Plassen til resultatet i menyen. |
| `result` | `item` | tak | Det den lager, utelatt for ingenting. Opcjonalne. |
| `recipe` | `str` | nie | ID-en til oppskriften, for et håndverksrutenett eller et smibord som lager noe. Opcjonalne. |

## item_move

En trakt, en gruvevogn med trakt, en utmater eller en håndverksmaskin er i ferd med å flytte en gjenstand fra én beholder til en annen. Avbryting lar den ligge, og en trakt venter før den prøver igjen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 130 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `from` | `nbt` | nie | Beholderen den forlater: `pos` for en blokk, den første halvdelen for en stor kiste, eller en `entity`. |
| `to` | `nbt` | nie | Beholderen den går inn i, på samme måte. |
| `item` | `item` | tak | Det som flyttes. Noe annet som settes her, går inn i stedet, og beholderen det ville forlatt, beholder sitt. |
| `pushes` | `bool` | nie | Om det er beholderen den forlater som flytter den, og ikke den den går inn i. |

## hopper_pickup

En trakt eller en gruvevogn med en er i ferd med å ta inn en gjenstand som ligger på den eller over den. Avbryting lar gjenstanden ligge, og trakten spør igjen neste gang den prøver.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 131 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Trakten, eller blokken gruvevognen er i. |
| `minecart` | [`handle:entity`](README.md#handles) | nie | Gruvevognen med en trakt, der det ikke er en blokk. Opcjonalne. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Gjenstandsenheten. |
| `item` | `item` | nie | Stabelen dens. |

## furnace_burn

En smelteovn, en masovn eller en røykovn er i ferd med å brenne brensel. Avbryting lar brenselet ligge, og ovnen spør igjen neste tikk.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 132 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Ovnen. |
| `item` | `item` | nie | Brenselet, før den tar ett. |
| `burn_time` | `i32` | tak | Hvor mange tikk det brenner. |
| `consume` | `bool` | tak | Om den tar ett av brenselet. |

## furnace_start

En smelteovn, en masovn eller en røykovn begynner på en gjenstand.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 133 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Ovnen. |
| `item` | `item` | nie | Det den tilbereder. |
| `recipe` | `str` | nie | ID-en til oppskriften. |
| `ticks` | `i32` | tak | Hvor mange tikk det tar. |

## furnace_smelt

En smelteovn, en masovn eller en røykovn er ferdig med en gjenstand. Avbryting lar gjenstanden ligge, og ovnen begynner på den igjen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 134 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Ovnen. |
| `item` | `item` | nie | Det den tilberedte, før den tar ett. |
| `result` | `item` | tak | Det det blir til. Hvis det ikke går sammen med det som alt ligger i ovnen, blir det ingenting. |
| `recipe` | `str` | nie | ID-en til oppskriften. |

## furnace_extract

En spiller tok det en ovn har laget, og får erfaringen for det. Den kommer én gang for hver oppskrift som ble brukt.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 135 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Ovnen. |
| `recipe` | `str` | nie | ID-en til oppskriften. |
| `item` | `item` | nie | Det som ble tatt, alt sammen. |
| `amount` | `i32` | nie | Hvor mange som ble tatt. |
| `xp` | `i32` | tak | Erfaringen. |

## brew_fuel

Et bryggestativ er i ferd med å ta brensel. Avbryting lar brenselet ligge, og stativet spør igjen neste tikk.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 136 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Bryggestativet. |
| `item` | `item` | nie | Brenselet, før det tar ett. |
| `power` | `i32` | tak | Hvor mange brygg det holder til. |
| `consume` | `bool` | tak | Om det tar ett av brenselet. |

## enchant_offers

Et fortryllelsesbord er i ferd med å vise en spiller hva det kan gjøre med en gjenstand. Avbryting viser ingen tilbud.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 137 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `info` | `nbt` | nie | Det `menu_info` sier om menyen. |
| `item` | `item` | nie | Gjenstanden på bordet. |
| `offers` | `nbt` | tak | `offers`, en liste med tre sammensetninger med `enchantment`, ID-en, `level` og `cost`, erfaringsnivået som kreves. En tom sammensetning er ikke noe tilbud. |
| `shelves` | `i32` | nie | Hvor mange bokhyller bordet har. |

## enchant_item

En spiller fortryller en gjenstand ved et fortryllelsesbord. Avbryting lar gjenstanden, nivåene og lapis lazulien være.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 138 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `info` | `nbt` | nie | Det `menu_info` sier om menyen. |
| `item` | `item` | nie | Gjenstanden. |
| `cost` | `i32` | tak | Erfaringsnivået som kreves. Færre blir brukt opp. |
| `button` | `i32` | nie | Tilbudet de valgte, 0 til 2. |
| `enchantments` | `nbt` | tak | Nivået til hver fortryllelse den får, etter ID. |
| `hint` | `str` | nie | Fortryllelsen tilbudet viste. Opcjonalne. |
| `hint_level` | `i32` | nie | Nivået det viste. Opcjonalne. |

## trade_select

En spiller velger et tilbud i menyen til en handelsmann, som flytter betalingen inn fra inventaret. Avbryting lar den ligge.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 139 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `info` | `nbt` | nie | Det `menu_info` sier om menyen. |
| `index` | `i32` | nie | Plassen til tilbudet, fra 0. Det kan være et som ikke finnes. |

## entity_add

En entitet kom inn i verdenen: den spawnet, ble lastet inn med chunken sin eller kom fra en annen verden. Utløses når ticken slutter, for de som fortsatt er der.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 140 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen den er i. |

## merchant_offer

En landsbyboer eller en omreisende handelsmann skal til å få en ting til å handle med. Avbryter du, blir den utelatt.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 141 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Landsbyboeren eller handelsmannen. |
| `offer` | `nbt` | tak | Tilbudet slik spillet lagrer det: `buy`, `buyB`, `sell` og resten. |

## xp_bottle

En erfaringsflaske gikk i stykker og skal til å gi erfaringen sin.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 142 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Flasken. |
| `hit` | [`handle:entity`](README.md#handles) | nie | Entiteten den traff. Opcjonalne. |
| `pos` | `block_pos` | nie | Blokken den traff. Opcjonalne. |
| `face` | [`enum:Face`](types.md#face) | nie | Siden av den blokken. Opcjonalne. |
| `xp` | `i32` | tak | Erfaringen, 0 for ingen. |
| `shows` | `bool` | tak | Om spruten synes og høres. |
| `gone` | `nbt` | nie | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Opcjonalne. |

## item_merge

En gjenstand som ligger der, skal til å slå seg sammen med en annen av samme slag. Avbryter du, holdes de fra hverandre, og det spørres igjen så lenge de ligger nær hverandre.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 143 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Gjenstanden som går inn i den andre. |
| `target` | [`handle:entity`](README.md#handles) | nie | Den andre gjenstanden. |

## cloud_apply

En sky av effekter, for eksempel fra en dvelende eliksir, skal til å gi dem til de som er i den.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 144 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Skyen. |
| `targets` | [`list:handle:entity`](README.md#handles) | tak | De som får effektene. En håndterer kan ta bort noen og legge til andre i samme verden. Tom når ingen av dem som er i den, får dem. |

## entity_moved

En entitet som ikke er en spiller, skal til å være et annet sted med én gang: med `/teleport`, eller fordi en endermann, en shulker eller et kjæledyr gjør det selv. Utløses ikke for portaler og for det plugins teleporterer.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 145 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen den er i. |
| `from` | `vec3` | nie | Hvor den er. |
| `to_world` | [`handle:world`](README.md#handles) | tak | Verdenen den skal til. |
| `to` | `vec3` | tak | Hvor i den. |

## portal_touch

En spiller eller en annen entitet er i en portal. Utløses når hver tick slutter så lenge de er der, med en av blokkene i den. Avbryter du, teller ikke den tiden med mot å gå gjennom.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 146 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Spilleren eller entiteten. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen den er i. |
| `pos` | `block_pos` | nie | Blokken i portalen. |
| `kind` | `str` | nie | `nether`, `end` eller `gateway`. |

## arrow_pickup

En spiller skal til å plukke opp en pil eller en trefork. Avbryter du, blir den liggende.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 147 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Pilen eller treforken. |
| `item` | `item` | nie | Det de får. |

## player_exhaustion

Noe en spiller gjorde, eller som skjedde med dem, skal til å gjøre dem mer sultne.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 148 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `why` | `str` | nie | `mined`, `hunger`, `hurt`, `attack`, `jump`, `sprint_jump`, `swim`, `under_water`, `on_water`, `sprint`, `sneak`, `walk`, `healing`, `enchantment` eller `unknown`. |
| `amount` | `f32` | tak | Hvor mye. Ved 4 mister de et poeng metthet eller mat. |

## orb_pickup

En spiller skal til å ta en erfaringskule. Avbryter du, blir den der den er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 149 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Kulen. |

## block_ignite

Ild er i ferd med å tennes der det ikke var noen. Det en plugin eller en kommando setter der, utløser den ikke.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 150 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken som endres. |
| `state` | `u32` | tak | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nie | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nie | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |
| `from` | `block_pos` | nie | Blokken det kommer fra, hvis det er noen. Opcjonalne. |

## block_burn

Ild er i ferd med å brenne opp en blokk.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 151 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken som endres. |
| `was` | `u32` | nie | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nie | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |
| `from` | `block_pos` | nie | Blokken det kommer fra, hvis det er noen. Opcjonalne. |

## block_spread

En blokk er i ferd med å spre seg til et annet sted, slik ild, gress og sopp gjør.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 152 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken som endres. |
| `state` | `u32` | tak | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nie | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nie | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |
| `from` | `block_pos` | nie | Blokken det kommer fra, hvis det er noen. Opcjonalne. |

## block_form

En blokk er i ferd med å dannes: snø og is i kulden, stein der lava og vann møtes, betong, eldre kobber, og det en snøgolem eller frostvandrer etterlater.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 153 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken som endres. |
| `state` | `u32` | tak | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nie | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nie | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |
| `from` | `block_pos` | nie | Blokken det kommer fra, hvis det er noen. Opcjonalne. |

## block_fade

En blokk er i ferd med å smelte, dø, tørke ut eller slukne: is og snø, gress, koraller, åkerjord, løv og ild.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 154 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken som endres. |
| `state` | `u32` | tak | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nie | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nie | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |
| `from` | `block_pos` | nie | Blokken det kommer fra, hvis det er noen. Opcjonalne. |

## block_grow

En plante er i ferd med å vokse et trinn eller en blokk. Trær og annet som vokser mange blokker på én gang, utløser den ikke.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 155 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken som endres. |
| `state` | `u32` | tak | ID-en til blokktilstanden den får, under kjøring. |
| `was` | `u32` | nie | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nie | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |
| `from` | `block_pos` | nie | Blokken det kommer fra, hvis det er noen. Opcjonalne. |

## fluid_flow

Vann eller lava er i ferd med å flyte fra én blokk til den neste.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 156 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken som endres. |
| `was` | `u32` | nie | ID-en til blokktilstanden den har nå, under kjøring. |
| `cause` | `i32` | nie | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |
| `from` | `block_pos` | nie | Blokken det kommer fra, hvis det er noen. Opcjonalne. |

## structure_grow

Noe er i ferd med å vokse mange blokker på én gang: et tre, en kjempesopp, eller det beinmel lager. Ingen av dem er der ennå.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 157 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken som vokser. |
| `feature` | `str` | nie | Featuren det er, for eksempel `minecraft:fancy_oak`, eller tom uten noen. |
| `meal` | `bool` | nie | Om beinmel gjør det. |
| `states` | `nbt` | tak | `blocks`, fire heltall for hver blokk som endres: x, y og z og ID-en til blokktilstanden den får, under kjøring. Det en handler tar ut, blir som det er. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |

## block_dispense

En dispenser eller dropper er i ferd med å gjøre noe med en gjenstand. Avbrytes den, blir gjenstanden liggende. Det en dropper flytter til en beholder, utløser `item_move` i stedet.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 158 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Dispenseren eller dropperen. |
| `item` | `item` | tak | Én av gjenstanden den trakk. En annen som gjør det samme, brukes i stedet, for én av det som ble trukket. En som gjør noe annet, brukes for seg selv: Hendelsen utløses på nytt for den, og ingenting brukes opp. |
| `slot` | `i32` | nie | Plassen den ligger i, 0 til 8. |
| `count` | `i32` | nie | Hvor mange av den det er i plassen. |
| `behavior` | `str` | nie | Hva som gjøres med den, for eksempel `minecraft:shoot_projectile` eller `minecraft:drop_item`. |
| `to` | `block_pos` | nie | Blokken foran den. |
| `dropper` | `bool` | nie | Om det er en dropper. |
| `velocity` | `vec3` | tak | Hvor fort gjenstanden går, bare når den slippes. Opcjonalne. |
| `wearer` | `nbt` | nie | Den som ville tatt den på, bare når noen gjør det, som et compound med `uuid` i fire heltall. Opcjonalne. |

## sign_change

En spiller er i ferd med å skrive på et skilt. Avbrytes den, blir teksten som den var.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 159 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Skiltet. |
| `front` | `bool` | nie | Om det er forsiden av skiltet. |
| `lines` | `nbt` | tak | `lines`, de fire linjene ovenfra, hver som en tekstkomponent i NBT. |

## portal_create

En portal er i ferd med å dannes: tent i rammen sin, bygd der en annen leder, eller plattformen i End. Den som ville gått gjennom en som ikke blir bygd, blir stående.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 160 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Det laveste hjørnet inni en netherportal, eller midten av plattformen. |
| `reason` | `str` | nie | `fire`, `nether_pair` eller `end_platform`. |
| `states` | `nbt` | tak | `blocks`, fire heltall for hver blokk som endres: x, y og z og ID-en til blokktilstanden den får, under kjøring. Det en handler tar ut, blir som det er. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |

## sponge_absorb

En svamp er i ferd med å suge opp vannet rundt seg. Avbrytes den, blir vannet der, og svampen er tørr.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 161 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Svampen. |
| `states` | `nbt` | tak | `blocks`, fire heltall for hver blokk som endres: x, y og z og ID-en til blokktilstanden den får, under kjøring. Det en handler tar ut, blir som det er. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |

## cauldron_change

En gryte er i ferd med å fylles eller tømmes. Avbrytes den, blir den som den er, og det samme gjør gjenstanden som ble brukt på den.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 162 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Gryta. |
| `was` | `u32` | nie | ID-en til blokktilstanden den har nå, under kjøring. |
| `state` | `u32` | tak | ID-en til blokktilstanden den får, under kjøring. |
| `reason` | `str` | nie | `bucket_fill`, `bucket_empty`, `bottle_fill`, `bottle_empty`, `banner_wash`, `armor_wash`, `shulker_wash`, `extinguish` for den som brant i den, eller `natural_fill`. Det er bøtta eller flasken som fylles eller tømmes, ikke gryta. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |

## tnt_prime

En TNT-blokk er i ferd med å tennes. Avbrytes den, blir blokken stående, eller bare TNT-en utent der blokken uansett er borte.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 163 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | TNT-en. |
| `reason` | `str` | nie | `fire`, `redstone`, `player`, `explosion`, `projectile`, `block_break` eller `dispenser`. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |
| `from` | `block_pos` | nie | Dispenseren som tente den, hvis en gjorde det. Opcjonalne. |

## chunk_view

En spiller fikk sendt chunker, eller gikk fra noen som klienten glemmer. Den kommer på slutten av ticken, så det en plugin da sender selv, kommer etter dem.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 164 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen chunkene er i. |
| `sent` | `bool` | nie | Om de ble sendt, og ikke forlatt. |
| `chunks` | `nbt` | nie | `chunks`, to heltall for hver: X-en og Z-en dens, i chunker. |

## game_event

Noe skjedde som sculk-sensorer, wardener og allayer kan høre, for eksempel et skritt eller en blokk som settes ut. Avbrytes det, hører ingen av dem det, og det som skjedde, blir som det er. Det kommer svært ofte, så gjør lite i den.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 165 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken det er i. |
| `at` | `vec3` | nie | Hvor nøyaktig. |
| `event` | `str` | nie | Spillhendelsen, for eksempel `minecraft:step`. |
| `radius` | `i32` | tak | Hvor langt det høres, i blokker. Høyst 128. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |

## rule_change

En kommando, en spiller eller en plugin er i ferd med å endre en spillregel. Avbrytes det, blir den som den er. Det plugins endrer, utløses når ticken er over.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 166 | 1.31 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen til den som endrer den. Regelen endres i alle verdener, men `pvp` og `spawn_mobs` bare i den hvis en plugin har laget den. |
| `rule` | `str` | nie | Regelen, for eksempel `keep_inventory`. |
| `was` | `i32` | nie | Hva den er nå. En av/på-regel er 1 eller 0. |
| `value` | `i32` | tak | Hva den skal bli. En verdi regelen ikke kan ha, blir den nærmeste den kan ha. |
| `reason` | `str` | nie | `command`, `screen` for regelskjermen i en klient, eller `plugin`. |
| `actor` | `nbt` | nie | Spilleren eller entiteten som endrer den, som et compound med `uuid` i fire heltall. Opcjonalne. |

## time_skip

Klokken til en verden er i ferd med å hoppe, på grunn av en kommando, en plugin eller at alle sov. Avbrytes det, blir klokken som den er. Det plugins endrer, utløses når ticken er over.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 167 | 1.31 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen der spillerne sov eller som en plugin endrer, eller verdenen til den som kjørte kommandoen. |
| `clock` | `str` | nie | Klokken, for eksempel `minecraft:overworld`. |
| `reason` | `str` | nie | `command`, `sleep` eller `plugin`. |
| `time` | `i64` | nie | Tikkene klokken har nå. |
| `amount` | `i64` | tak | Hvor mange tikk den hopper, bakover når det er under 0. |

## chunk_entities

Entitetene i en chunk kom inn i verdenen, eller er i ferd med å lagres og forlate den sammen med chunken. De kan komme noen tikk etter `chunk_load`, og den utløses også for en chunk uten noen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 168 | 1.31 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `x` | `i32` | nie | X-en til chunken, i chunker. |
| `z` | `i32` | nie | Z-en til chunken, i chunker. |
| `loaded` | `bool` | nie | Om de kom, og ikke forsvinner. |
| `entities` | [`list:handle:entity`](README.md#handles) | nie | Entitetene i den. |

## fluid_change

Vann eller lava som ikke får mer tilsig, er i ferd med å synke eller tørke opp. Avbrytes det, blir den så høy som den er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 169 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Væsken. |
| `was` | `u32` | nie | ID-en til blokktilstanden dens, under kjøring. |
| `state` | `u32` | tak | ID-en til blokktilstanden den får, under kjøring. |
| `cause` | `i32` | nie | Hva som gjør det, med årsaksnumrene til `world_guards_set`. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |

## world_load

En verden ble åpnet mens serveren kjører. Hendelsen utløses når kallet som åpnet den, er over, også for pluginen som gjorde det. Er verdenen lukket igjen innen da, utløses verken denne eller `world_unload`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 170 | 1.31 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `name` | `str` | nie | ID-en dens. |
| `plugin` | `str` | nie | ID-en til pluginen som åpnet den. |

## world_unload

En verden ble lukket mens serveren kjører, og er borte. Hendelsen utløses når kallet som lukket den, er over, også for pluginen som gjorde det.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 171 | 1.31 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Handlet den hadde. |
| `name` | `str` | nie | ID-en dens. |
| `plugin` | `str` | nie | ID-en til pluginen som lukket den. |

## terrain_wanted

Chunker i verdener som en plugin åpnet med `made`, venter på den. Pluginen henter dem med `terrain_next` og svarer på hver med `terrain_make`. Hendelsen kommer mellom tickene, og midt i en når serveren ikke kommer videre uten chunken. En plugin som lar chunker vente, blir spurt om dem igjen et sekund senere.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 172 | 1.31 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `plugin` | `str` | nie | ID-en til pluginen de venter på. |

## map_ready

Et kart ble laget, eller lest for første gang siden serveren startet. Den kommer på slutten av ticken.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 173 | 1.31 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `map` | `i32` | nie | Kartets nummer. |

## map_wanted

En spiller har et kart som en plugin tegner, i inventaret eller i en ramme i nærheten. Den kommer på slutten av hver tick for hvert av dem, og hver tiende for et i en ramme.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 174 | 1.31 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `map` | `i32` | nie | Kartets nummer. |
| `whole` | `bool` | nie | Om de aldri har fått det. |
| `due` | `bool` | nie | Om det er deres tur til å få det som er på det, hver femte gang. |

## loot_generate

Looten til en kiste, en annen beholder eller et kistekjøretøy er trukket fra loot tablen, fordi noen åpner det eller noe ser i det, og skal legges i. Avbrytes den, er det tomt.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 175 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Beholderen, eller blokken et kjøretøy er i. |
| `at` | `vec3` | nie | Stedet looten lages for: midten av beholderen, eller der kjøretøyet er. |
| `table` | `str` | nie | Loot tablen, som `minecraft:chests/simple_dungeon`. |
| `items` | `list:item` | tak | Det som kom ut av den, før det deles opp og spres over plassene. |
| `luck` | `f32` | nie | Hellet den ble trukket med. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Kjøretøyet, der det er et. Opcjonalne. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |

## crafter_craft

En crafter er i ferd med å lage noe. Avbrytes den, blir det som er i den, der.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 176 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Crafteren. |
| `recipe` | `str` | nie | Oppskriften. |
| `result` | `item` | tak | Det den lager. |

## block_cook

Mat begynner å steke på et bål eller er ferdig der, eller et bryggestativ begynner å brygge. Avbrytes den, blir mat som er ferdig, liggende på bålet, der det spørres om den igjen neste tick, og for det som begynner, skjer ingenting. Ovner har `furnace_start` og `furnace_smelt`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 177 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Bålet eller bryggestativet. |
| `what` | `str` | nie | `campfire_start`, `campfire` for mat som er ferdig, eller `brewing_start`. |
| `item` | `item` | nie | Maten, eller ingrediensen i det som brygges. |
| `result` | `item` | tak | Det maten som er ferdig, blir til. Opcjonalne. |
| `recipe` | `str` | nie | Oppskriften, eller tom for et bryggestativ. |
| `slot` | `i32` | nie | Plassen på bålet eller i bryggestativet den er i. |
| `ticks` | `i32` | tak | Hvor mange ticks det tar fra nå, for det som begynner. |
| `total` | `i32` | tak | Hvor mange ticks pilen i et bryggestativ regner som det hele. |
| `source` | `str` | nie | Typen til entiteten som la mat på et bål, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som la den der, som et compound med `uuid` i fire heltall. Opcjonalne. |

## block_destroy

En blokk er i ferd med å ryke uten at noen hakker den ut, for eksempel en fakkel som mister veggen, en plante vannet når, eller en som en kommando ødelegger. Avbrytes den, blir blokken stående.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 178 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken. |
| `was` | `u32` | nie | ID-en til blokktilstanden den har nå, under kjøring. |
| `state` | `u32` | nie | ID-en til blokktilstanden den etterlater seg, under kjøring: luft, eller vannet den sto i. |
| `effect` | `u32` | tak | ID-en til blokktilstanden, under kjøring, som partiklene og lyden er fra. Luft har ingen. |
| `drops` | `bool` | tak | Om den slipper gjenstandene sine. |
| `source` | `str` | nie | Typen til entiteten som står bak, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som står bak, som et compound med `uuid` i fire heltall. Opcjonalne. |

## block_ring

En noteblokk skal til å spille eller en klokke til å ringe, eller en klokke som har ringt, viser raiderne i nærheten. Avbrytes den, er de to første stille.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 179 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken. |
| `what` | `str` | nie | `note`, `bell`, eller `resonate` for raiderne. |
| `instrument` | `str` | tak | Instrumentet til en noteblokk, slik blokktilstanden kaller det, som `harp`. Opcjonalne. |
| `note` | `i32` | tak | Noten, fra 0 til 24. Opcjonalne. |
| `side` | [`enum:Face`](types.md#face) | nie | Siden en klokke blir truffet på. Opcjonalne. |
| `entities` | [`list:handle:entity`](README.md#handles) | tak | Raiderne som skal lyse. Bare de som alt er blant dem, kan bli igjen. Opcjonalne. |
| `source` | `str` | nie | Typen til entiteten som ringer en klokke, for eksempel `minecraft:player`, eller tom uten noen. |
| `actor` | `nbt` | nie | Den som ringer den, som et compound med `uuid` i fire heltall. Opcjonalne. |

## lectern_take

En spiller er i ferd med å ta boken ut av en lesepult. Avbrytes hendelsen, blir den liggende.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 180 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `pos` | `block_pos` | nie | Lesepulten. |
| `item` | `item` | nie | Boken. |

## book_edit

En spiller har skrevet i en bok eller signert den, og serveren er i ferd med å lagre det. Avbrytes hendelsen, blir boken som den var.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 181 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `slot` | `i32` | nie | Plassen i hurtiglinjen der boken ligger, fra 0, eller 40 for den andre hånden. |
| `before` | `item` | nie | Boken slik den er. |
| `after` | `item` | tak | Boken slik den blir. |
| `signing` | `bool` | nie | Om spilleren signerte den, som gjør den til en skrevet bok. |

## player_game_mode

Spillmodusen til en spiller er i ferd med å endre seg. Avbrytes hendelsen, blir spilleren i den nåværende.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 182 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `from` | [`enum:GameMode`](types.md#gamemode) | nie | Spillmodusen spilleren er i. |
| `to` | [`enum:GameMode`](types.md#gamemode) | nie | Spillmodusen spilleren er i ferd med å få. |
| `cause` | `str` | nie | Hvorfor: `command`, `switcher` for klientens egen meny, `default` for en spillmodus serveren setter alle i, `hardcore` for en død i hardcore, eller `plugin`. |
| `message` | `text` | tak | Det den som ga kommandoen får vite hvis hendelsen avbrytes. Uten den får de ikke vite noe. Opcjonalne. |

## player_jump

En spiller hoppet, før `player_move` for den samme bevegelsen. Avbrytes hendelsen, sendes spilleren tilbake og ser samme vei som før.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 183 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `from` | `vec3` | nie | Hvor spilleren var. |
| `to` | `vec3` | nie | Hvor spilleren skal. |
| `from_yaw` | `f32` | nie | Vannrett synsvinkel før. |
| `from_pitch` | `f32` | nie | Loddrett synsvinkel før. |
| `to_yaw` | `f32` | nie | Vannrett synsvinkel etterpå. |
| `to_pitch` | `f32` | nie | Loddrett synsvinkel etterpå. |

## elytra_boost

En spiller som svever, er i ferd med å bruke en fyrverkerirakett for å få mer fart. Avbrytes hendelsen, fortsetter spilleren som før med raketten i hånden.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 184 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `item` | `item` | nie | Stabelen raketten er fra. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden som holder den. |
| `uuid` | `str` | nie | UUID-en raketten får som entitet. Den er ikke i verdenen ennå. |
| `entity_id` | `i32` | nie | Nummeret klientene kommer til å kjenne den under. |
| `nbt` | `nbt` | nie | Det raketten kommer til å lagre. |
| `spends` | `bool` | tak | Om raketten tas fra stabelen. |

## egg_throw

Et egg en spiller kastet, traff noe, enten det klekkes eller ikke.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 185 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Den som kastet det. |
| `uuid` | `str` | nie | UUID-en egget har som entitet. |
| `entity_id` | `i32` | nie | Nummeret klientene kjente det under. |
| `nbt` | `nbt` | nie | Det egget lagrer. |
| `hatches` | `bool` | tak | Om noe klekkes. |
| `count` | `i32` | tak | Hvor mange som klekkes, høyst 127. |

## sign_open

En spiller er i ferd med å redigere et skilt, og klienten med å åpne redigeringen av det. Avbrytes hendelsen, åpnes den ikke.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 186 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `pos` | `block_pos` | nie | Skiltet. |
| `front` | `bool` | nie | Om det er forsiden det skrives på. |
| `cause` | `str` | nie | Hvorfor: `place` for et skilt spilleren nettopp satte ut, `use` for et som ble klikket på, eller `plugin` for et en plugin åpnet. |

## deep_sleep

En spiller har sovet lenge nok til å hjelpe natten med å gå. Avbrytes hendelsen, teller ikke spilleren med før de har stått opp og lagt seg igjen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 187 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |

## flower_pot

En spiller er i ferd med å sette en plante i en blomsterpotte eller ta en ut. Avbrytes hendelsen, blir potten og det spilleren holder, som de er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 188 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `pos` | `block_pos` | nie | Potten. |
| `item` | `item` | nie | Planten. |
| `places` | `bool` | nie | Om den settes i, og ikke tas ut. |

## move_failed

Serveren er i ferd med å avvise en spillers bevegelse og sende spilleren tilbake.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 189 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `from` | `vec3` | nie | Hvor spilleren var. |
| `to` | `vec3` | nie | Hvor spilleren skal. |
| `from_yaw` | `f32` | nie | Vannrett synsvinkel før. |
| `from_pitch` | `f32` | nie | Loddrett synsvinkel før. |
| `to_yaw` | `f32` | nie | Vannrett synsvinkel etterpå. |
| `to_pitch` | `f32` | nie | Loddrett synsvinkel etterpå. |
| `reason` | `str` | nie | Hvorfor: `too_quickly`, `wrongly` når serveren ender et annet sted enn klienten, eller `into_block`. |
| `allowed` | `bool` | tak | Sett den til true for å godta bevegelsen likevel. |
| `logged` | `bool` | tak | Om serveren logger advarselen sin. Den har ingen for `into_block`. |

## player_velocity

Serveren er i ferd med å fortelle spillerens klient hvordan spilleren beveger seg, for eksempel etter et slag, en eksplosjon eller et dytt fra en plugin. Avbrytes hendelsen, får klienten ikke vite det og fortsetter som før. Serveren beholder bevegelsen og spør igjen hver tick med det som er igjen av den, til den ikke avbrytes.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 190 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `velocity` | `vec3` | tak | Bevegelsen, i blokker per tick. |
| `before` | `vec3` | nie | Hva den var før slaget dette gjelder. Utelates for alt annet. Opcjonalne. |

## player_riptide

En spiller slipper en trefork med Strømdrag og er i ferd med å bli kastet av gårde. Klienten har allerede begynt på egen hånd, så avbrytes hendelsen, er det bare serveren som lar være.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 191 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `item` | `item` | nie | Treforken. |
| `velocity` | `vec3` | nie | Det som legges til bevegelsen, i blokker per tick. |

## advancement_done

En spiller har fullført en advancement. Så får spilleren belønningene, og deretter får alle beskjed. Advancements som bare gir oppskrifter, kommer også hit.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 192 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `advancement` | `str` | nie | ID-en til advancementen. |
| `message` | `text` | tak | Det alle får beskjed om. Utelates hvis advancementen ikke kunngjøres. Feltet er her også når spillregelen `show_advancement_messages` er av, og da får ingen beskjed. Opcjonalne. |

## advancement_criterion

En spiller fikk et av kriteriene i en advancement, eller mistet det igjen. Avbrytes hendelsen, gjøres det om, før advancementen kriteriet ville ha fullført, blir fullført.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 193 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `advancement` | `str` | nie | ID-en til advancementen. |
| `criterion` | `str` | nie | Navnet på kriteriet. |
| `granted` | `bool` | nie | Om spilleren fikk det. Usann når det tas tilbake. |

## block_harvest

En spiller er i ferd med å plukke bærene av en søtbærbusk eller huleranker, som blir stående. Avbrytes hendelsen, blir bærene hengende.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 194 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `pos` | `block_pos` | nie | Busken eller ranken. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden spilleren bruker. |
| `items` | `list:item` | tak | Det som plukkes av. |

## bucket_entity

En spiller er i ferd med å ta en fisk, en aksolotl, et rumpetroll eller en svovelkube opp i en bøtte. Avbrytes hendelsen, blir den der den er, og bøtta er som før.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 195 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Moben. |
| `item` | `item` | nie | Bøtta spilleren holder. |
| `result` | `item` | nie | Bøtta med moben i. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden som holder bøtta. |

## recipe_discover

En spiller er i ferd med å få en oppskrift i oppskriftsboka som de ikke hadde. Avbrytes hendelsen, kommer den ikke inn.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 196 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `recipe` | `str` | nie | ID-en til oppskriften. |
| `notify` | `bool` | tak | Om klienten viser det til spilleren. |

## inventory_slot_change

Det en plass i inventaret til en spiller holder, har endret seg, uansett hva som endret det. Serveren merker det når den oppdaterer klienten til spilleren, så en plass som endres to ganger før det, kommer én gang.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 197 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `slot` | `i32` | nie | Plassen, slik inventarkallene teller dem. |
| `raw_slot` | `i32` | nie | Plassen i menyen spilleren har åpen, eller i menyen til sitt eget inventar. |
| `old` | `item` | nie | Det plassen holdt. Utelates hvis den var tom. Opcjonalne. |
| `item` | `item` | nie | Det plassen holder nå. Utelates hvis den er tom. Opcjonalne. |
| `triggers` | `bool` | tak | Om advancements som ser på inventaret, får vite om det. |

## container_closing

Menyen en spiller har åpen, er i ferd med å lukkes, med alt fortsatt i plassene og på pekeren. Det en håndterer tar ut av den, får ikke spilleren tilbake.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 200 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `info` | `nbt` | nie | Det `menu_info` sier om menyen. |
| `reason` | `str` | nie | Hvorfor den lukkes, som i `container_close`. |

## player_op_change

Operatørnivået til en pålogget spiller er et annet, uansett hva som endret det. Serveren har glemt det den har fått svar på om tillatelsene til spilleren, og det en handler sier med `player_set_permissions`, gjelder for kommandoene spilleren får tilsendt nå, og for om spilleren får høre om kommandoen som gjorde det. Hvis et kall fra en plugin kjørte kommandoen, kommer dette når kallet er over.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 215 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `old_level` | `i32` | nie | Nivået spilleren hadde, 0 for ingen. |
| `new_level` | `i32` | nie | Nivået spilleren har nå, 0 for ingen. |

## player_arriving

En spiller som er på vei inn, er i ferd med å få sendt sin første liste over kommandoer. Spilleren er pålogget nå, men ingen andre har hørt om det ennå, og `player_join` kommer senere. Det en handler sier med `player_set_permissions`, gjelder for den listen, som sendes én gang. Den utløses også for en spiller som en varm omstart tok med seg.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 216 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |

## entity_act

En mob, en spiller eller en annen entitet skal til å gjøre noe eller har nettopp begynt. `act` sier hva, og guiden om hendelser har en liste med hva de andre feltene betyr for hver av dem. Avbryter du, skjer det ikke.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 220 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Entiteten. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen den er i. |
| `act` | `str` | nie | Hva den gjør, for eksempel `fall_in_love` eller `cast_spell`. |
| `other` | [`handle:entity`](README.md#handles) | nie | Den andre entiteten i det, for eksempel spilleren som matet den. Opcjonalne. |
| `at` | `vec3` | nie | Hvor, når det har et sted. Opcjonalne. |
| `word` | `str` | tak | Et ord som hører til, for eksempel det nye yrket til en bygding. Tomt når det ikke er noe. |
| `amount` | `f64` | tak | Et tall som hører til, for eksempel i hvor mange ticks. 0 når det ikke er noe. |
| `was` | `f64` | nie | Hva tallet var før, når det endrer seg, for eksempel hvor sint en forvarer er. Opcjonalne. |
| `data` | `nbt` | tak | Gjenstanden, byttehandelen eller teksten det gjelder, slik den lagres. Opcjonalne. |

## entity_go

En mob skal til å bevege seg. `act` sier hvordan: `find_path`, `jump`, eller `wander`, `swim`, `chase` eller `turn` for en slim. Avbryter du, lar den være. Mobber gjør dette hele tiden, så lytt bare der du trenger det.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 221 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Moben. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen den er i. |
| `act` | `str` | nie | Hva den gjør. |
| `other` | [`handle:entity`](README.md#handles) | nie | Hvem den er ute etter, for en vei eller når en slim jager noen. Opcjonalne. |
| `at` | `vec3` | nie | Hvor en vei fører. Opcjonalne. |
| `amount` | `f64` | tak | Retningen en slim snur seg i, i grader. 0 for de andre. |

## player_statistic

En av statistikkene til en spiller gikk opp i den siste ticken. Tider og avstander, som går opp hele tiden, utløser den ikke. Avbryter du, blir det gjort om.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 222 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `kind` | `str` | nie | Hva slags statistikk, for eksempel `minecraft:mined` eller `minecraft:custom`. |
| `value` | `str` | nie | Hva som telles, for eksempel `minecraft:stone` eller `minecraft:jump`. |
| `was` | `i32` | nie | Hvor mange det var. |
| `now` | `i32` | nie | Hvor mange det er. |

## piglin_barter

En piglin skal til å kaste det den gir i en byttehandel. Avbryter du, gir den ingenting, og gjenstanden den fikk, er borte.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 223 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Piglinen. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen dens. |
| `item` | `item` | nie | Hva den fikk. |
| `items` | `list:item` | tak | Hva den gir for det. |

## player_trade

En spiller skal til å ta det en byttehandel gir, i menyen til en handler. Et skiftklikk utløser den én gang for hver handel. Avbryter du, blir byttehandelen og det de betaler med, som de er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 224 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `merchant` | [`handle:entity`](README.md#handles) | nie | Bygdingen eller vandrehandleren. Mangler for en handler som en plugin har laget. Opcjonalne. |
| `offer` | `nbt` | tak | Byttehandelen, slik en bygding lagrer den. Endrer du den, endres det som betales, ikke det som gis. |
| `gives_xp` | `bool` | tak | Om den gir erfaring, også til handleren. |
| `counts` | `bool` | tak | Om byttehandelen regnes som brukt. |

## player_spawn_set

Gjenoppstandelsespunktet til en spiller skal til å settes, av en seng, et livsanker eller `/spawnpoint`. Avbryter du, blir det der det var.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 225 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `why` | `str` | nie | Hva som setter det: `bed`, `anchor` eller `command`. |
| `world` | [`handle:world`](README.md#handles) | tak | Verdenen det er i. |
| `to` | `vec3` | tak | Blokken. |
| `yaw` | `f32` | tak | Yaw-en de gjenoppstår med. |
| `pitch` | `f32` | tak | Pitch-en de gjenoppstår med. |
| `forced` | `bool` | tak | Om de gjenoppstår der uten seng eller livsanker. |
| `tells` | `bool` | tak | Om de får beskjed. |
| `message` | `text` | tak | Hva de får beskjed om. |

## vehicle_meet

En båt eller en gruvevogn kjørte på en entitet eller en blokk i den siste ticken, eller en entitet gikk på den. Den utløses hver tick de er borti hverandre. Avbryter du, dytter ikke de to hverandre i neste tick, og en mob kommer ikke opp i en gruvevogn. Et fartøy slipper ikke gjennom en blokk av det.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 226 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Båten eller gruvevognen. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen dens. |
| `other` | [`handle:entity`](README.md#handles) | nie | Den andre entiteten, som også kan være en spiller. Opcjonalne. |
| `pos` | `block_pos` | nie | Blokken, når det er en. Opcjonalne. |
| `motion` | `vec3` | nie | Hvordan den beveget seg da den kjørte på blokken. Opcjonalne. |
| `boards` | `bool` | nie | Om den andre entiteten ville gått om bord. |

## mob_move

En mob eller et rustningsstativ flyttet eller snudde seg i den siste ticken. Avbryter du, settes den tilbake der den var. Den utløses hver tick for hver mob som beveger seg, så lytt bare der du trenger det.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 227 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Moben eller rustningsstativet. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen dens. |
| `from` | `vec3` | nie | Hvor den var. |
| `to` | `vec3` | tak | Hvor den er nå. |
| `from_yaw` | `f32` | nie | Yaw-en den hadde. |
| `from_pitch` | `f32` | nie | Pitch-en den hadde. |
| `yaw` | `f32` | tak | Yaw-en den har nå. |
| `pitch` | `f32` | tak | Pitch-en den har nå. |

## vehicle_tick

En båt eller en gruvevogn hadde ticken sin, enten den beveget seg eller ikke. Den utløses hver tick for hver eneste en, så lytt bare der du trenger det.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 228 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Båten eller gruvevognen. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen dens. |

## entity_track

En entitet kom så nær at en spiller kan se den, eller forsvant ut av syne for dem. Utløses når ticken er over, og det de får se, vises da. Avbryter du det første, skjules den for dem til de har vært utenfor synsvidde av den. Det andre kan ikke avbrytes. Det utløses også for en som ble skjult slik, og for en som er borte fra verdenen, men ikke når spilleren selv forlater spillet.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 229 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Entiteten, som også kan være en spiller. |
| `on` | `bool` | nie | True når de skal til å se den, false når de ikke gjør det lenger. |
| `gone` | `nbt` | nie | Hva entiteten var, hvis den er borte fra verdenen: en liste med ett compound, med `entity`, `world` og `body`, de lagrede dataene. Opcjonalne. |

## equipment_change

Det en mob, et rustningsstativ eller en spiller holder eller har på seg, endret seg i den siste ticken, eller den kom inn i verdenen med noe. Slitasje på en gjenstand er også en endring.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 230 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Hvem det gjelder, som også kan være en spiller. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen dens. |
| `changes` | `nbt` | nie | En liste over det som endret seg. Hver har `slot`, for eksempel `mainhand` eller `chest`, gjenstanden `from` og gjenstanden `to`. En gjenstand mangler der plassen var eller er tom. |

## player_input

En spiller trykket på eller slapp en bevegelsestast. `player_state` gir fortsatt det de trykket på før.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 231 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `input` | `i32` | nie | Hva de trykker på nå, én bit for hver: 1 fram, 2 bak, 4 venstre, 8 høyre, 16 hopp, 32 snik, 64 sprint. |

## player_use_unknown

En spiller klikket på en entitet serveren ikke har, for eksempel en som en plugin bare har sendt i pakker. Virtuelle objekter utløser `virtual_interact` i stedet.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 232 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `entity_id` | `i32` | nie | Nummeret klienten deres kjenner den under. |
| `attack` | `bool` | nie | Om de slo den i stedet for å bruke den. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden de brukte. Mangler for et slag. Opcjonalne. |
| `at` | `vec3` | nie | Hvor de klikket, sett fra entiteten. Mangler for et slag. Opcjonalne. |

## mob_totem

En mob er i ferd med å dø, med mindre en Totem of Undying redder den. Hendelsen kommer enten den holder en eller ikke, men ikke for det en totem aldri redder fra, som tomrommet og `/kill`.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 233 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Moben. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden som holder totemet. Mangler hvis ingen av dem gjør det. Opcjonalne. |
| `saves` | `bool` | tak | Om den overlever, noe som bruker opp totemet. En håndterer kan også redde den uten et totem. |

## object_damage

En entitet som ikke lever, som en gjenstand på bakken, en erfaringskule, en endekrystall, et shulkerprosjektil eller et rustningsstativ, er i ferd med å bli skadet. Båter og gruvevogner utløser `vehicle_damage`, det som henger utløser `hanging_break`, og mober og spillere utløser `entity_damage`. Et rustningsstativ utløser den også for skade som ikke gjør det noe, men ikke for `/kill` eller tomrommet. Avbryter du, blir den ikke skadet.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 234 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Det som blir skadet. |
| `source` | [`handle:registry_entry`](README.md#handles) | nie | Skadetype. |
| `attacker` | [`handle:entity`](README.md#handles) | nie | Den som gjorde det. Opcjonalne. |
| `direct` | [`handle:entity`](README.md#handles) | nie | Det som traff, når det ikke er `attacker`, for eksempel pilen. Opcjonalne. |
| `amount` | `f32` | tak | Skaden. En endekrystall eller et shulkerprosjektil forsvinner uansett hvor stor den er. For et rustningsstativ er det bare om den er 0 som betyr noe, og da skjer det ingenting med det. |
| `gone` | `nbt` | nie | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Opcjonalne. |

## slime_pieces

De mindre som en slim, en magmakube eller en svovelkube deler seg i, er laget og skal til å komme inn i verdenen, etter `slime_split`. Det en håndterer endrer på dem, kommer de med. Avbryter du, blir det ingen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 235 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `body` | `nbt` | nie | Hva den som delte seg var, slik `entity_body` har det, uten alt den hadde på seg eller gjorde. Den er borte allerede. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen den var i. |
| `pieces` | [`list:handle:entity`](README.md#handles) | nie | De mindre. |

## item_spill

En gjenstand er i ferd med å falle fra en spiller som døde, uten at spilleren kaster den: det som var på pekeren eller i et arbeidsrutenett når spilleren tas ut av verdenen, eller en stabel en håndterer la til i `drops` i `player_death`. Avbryter du, får spilleren den tilbake.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 236 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `item` | `item` | tak | Stabelen. |
| `uuid` | `str` | nie | UUID-en gjenstandsenheten kommer til å ha. Den er ikke i verdenen ennå. Opcjonalne. |
| `entity_id` | `i32` | nie | Nummeret klientene kommer til å kjenne den under. Opcjonalne. |
| `nbt` | `nbt` | tak | Det den enheten kommer til å lagre, slik `item_drop` har det. Opcjonalne. |
| `spawns` | `bool` | tak | Sett til usann for å la stabelen forsvinne. Avbryting går foran. Opcjonalne. |

## armor_stand_death

Et rustningsstativ er i ferd med å gå i stykker eller bli drept. Det har fortsatt på seg det det bærer. Avbryter du, blir det stående som det var.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 237 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Rustningsstativet. |
| `source` | [`handle:registry_entry`](README.md#handles) | nie | Skadetypen. |
| `attacker` | [`handle:entity`](README.md#handles) | nie | Den som gjorde det. Opcjonalne. |
| `direct` | [`handle:entity`](README.md#handles) | nie | Det som traff, når det ikke er `attacker`, for eksempel pilen. Opcjonalne. |
| `drops` | `list:item` | tak | Det som faller: selve stativet når en spiller eller en pil knuser det, så det det har på seg. Tomt når det blir drept, eller når en spiller i kreativ modus knuser det. Det loot-tabellen har, faller i tillegg. |
| `xp` | `i32` | tak | Erfaringen det legger igjen, 0 hvis ingen handler setter den. |
| `gone` | `nbt` | nie | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Opcjonalne. |

## block_fall

En blokk skal til å falle: sand, grus, en ambolt, stillas, en stalaktitt og lignende. Den fallende blokken det blir, finnes ikke ennå, og `entity_coming` forteller om den. Avbrytes den, blir blokken som den er, til noe ved siden av den endres. `entity_change_block` forteller når den lander.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 238 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken. |
| `state` | `u32` | nie | ID-en til blokktilstanden som faller, under kjøring. |
| `left` | `u32` | nie | ID-en til blokktilstanden den etterlater, under kjøring, luft eller vann. |

## player_respawned

En spiller har respawnet og er der spilleren skal være. I en hardcore-verden settes spilleren i tilskuermodus rett etter.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 239 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |

## player_join_place

Hvor en spiller som er på vei inn, kommer inn i spillet, før chunkene der er lastet. De er ikke pålogget ennå, men håndtaket gir navnet og UUID-en deres så lenge. Den utløses ikke for en spiller som en varm omstart tok med seg.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 240 | 1.31 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Tilkoblingen deres. |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | tak | Verdenen de kommer inn i. |
| `at` | `vec3` | tak | Hvor i den. Et sted utenfor verdenens grenser endrer ingenting. |
| `yaw` | `f32` | tak | Hvilken vei de kommer til å se. |
| `pitch` | `f32` | tak | Hvor langt opp eller ned. |
| `first` | `bool` | nie | Om de ikke har lagrede data her, så det er et sted ved verdenens startpunkt. |

## login_profile

Det er avgjort hvem en klient er, av øktserveren, autentiseringsleverandøren, en proxy eller, i offline-modus, klientens eget navn, og ingenting annet er sjekket. Avbrytes hendelsen, avvises klienten med begrunnelsen. Profilen kan endres, og da går utestengelsene, hvitelisten, plassen, operatørlisten, spillerfilen og `player_login` etter den nye. En klient avvises også hvis en behandler feiler, eller etterlater et navn eller en UUID ingen spiller kan ha. En behandler som må vente på noe, for eksempel en database, setter `hold`: Da venter denne innloggingen, og ingenting annet, til pluginen kaller `connection_go_on`. Så får den samme behandleren hendelsen igjen, med det den etterlot første gang, og de etter den følger på. Den kan holde den på nytt. En innlogging varer i høyst 30 sekunder, og klienten avvises etter det, eller hvis pluginen som holder den, slås av eller lastes på nytt.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 241 | 1.31 | net | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Tilkoblingen. |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. Håndtaket gir navnet og UUID-en de kom med. |
| `address` | `str` | nie | Klientens adresse, eller den videresendte bak en proxy. |
| `transferred` | `bool` | nie | Om den kom ved en overføring. |
| `name` | `str` | tak | Navnet, 1 til 16 skrivbare ASCII-tegn uten mellomrom. Bare en plugin med `auth` kan endre det. |
| `uuid` | `str` | tak | UUID-en som tekst. Bare en plugin med `auth` kan endre den. |
| `properties` | `list:nbt` | tak | Det øktserveren sier om dem, en liste over compounder med `name`, `value` og, hvis den er signert, `signature`. Skinnet er i den som heter `textures`. |
| `reason` | `text` | tak | Hvorfor den avvises, hvis hendelsen avbrytes. |
| `hold` | `bool` | tak | Om denne pluginen holder innloggingen. Hvert kall starter med false. |
| `left` | `bool` | nie | Om klienten forsvant mens en plugin holdt innloggingen. Behandlerne får likevel hendelsen helt til slutt, i opptil et minutt etter at innloggingen begynte, og det de etterlater, fører ikke til noe. |

## sign_written

En klient sendte det spilleren skrev i redigeringen av et skilt. Den utløses før noe er sjekket, så det trenger ikke å være noe skilt der, som når bare klienten ble vist et. Avbrytes hendelsen, skjer det ikke noe mer med teksten, og `sign_change` utløses ikke.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 242 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen spilleren er i. |
| `pos` | `block_pos` | nie | Hvor skiltet er, slik klienten sier det. |
| `front` | `bool` | nie | Om det er forsiden av skiltet. |
| `lines` | `nbt` | nie | `lines`, de fire linjene ovenfra, hver som en tekstkomponent i NBT. |

## player_entering

Konfigurasjonen til en spiller er ferdig, og de er i ferd med å bli med. Hendelsen starter som avbrutt, med serverens begrunnelse, der serveren avviser dem nå: for en utestengelse som er gitt eller en plass som er tatt etter at de logget inn. Avbryter du, avvises de med begrunnelsen. Opphever du avbrytelsen, slipper de forbi kontrollen som avviste dem, og serverens øvrige kontroller gjelder fortsatt. De avvises også hvis en håndterer ikke fikk kjøre. Den utløses ikke for en spiller en varm omstart tok med seg.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 243 | 1.31 | net | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Tilkoblingen. |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `address` | `str` | nie | Klientens adresse, eller den videresendte adressen bak en proxy. |
| `transferred` | `bool` | nie | Om klienten kom via en overføring. |
| `reason` | `text` | tak | Hvorfor de avvises, hvis hendelsen avbrytes. |
| `waived` | `text` | nie | Hvorfor serveren ville ha avvist dem hvis ikke en plugin hadde sluppet dem forbi den kontrollen ved `player_login`. Opcjonalne. |

## block_command

En kommandoblokk, eller en gruvevogn med en, er i ferd med å kjøre kommandoen sin. Avbryter du, kjøres den ikke, og den får 0 vellykkede kjøringer. Å endre `command` krever `console`, og gir `missing_capability` uten.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 244 | 1.31 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen den er i. |
| `pos` | `block_pos` | nie | Kommandoblokken. Opcjonalne. |
| `minecart` | [`handle:entity`](README.md#handles) | nie | Gruvevognen med en kommandoblokk. Opcjonalne. |
| `name` | `str` | nie | Navnet den går under: navnet den har fått, eller `@`. |
| `command` | `str` | tak | Kommandoen slik den er skrevet, med eller uten en `/` først. |

## player_lunge

En spiller er i ferd med å gjøre et utfall med spydet sitt, etter det selve støtet gjorde. Avbryter du, blir de stående der de er, uten slitasjen, utmattelsen og lyden fra utfallet.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 247 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `power` | `i32` | tak | Hvor kraftig det er: nivået på fortryllelsen på spydet. Dyttet og utmattelsen øker med det. Alle tall går an: 0 dytter dem ikke, og et tall under det dytter dem bakover. |

## player_effect_end

En spiller har ikke lenger en effekt. Ved død kommer den når spilleren tas ut av verdenen, før det som ligger i markøren og byggerutenettet faller, og ellers ved neste plugin-barriere. En bonus fra det spilleren har på seg, regnes ikke med.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 260 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nie | Effekten. |
| `duration` | `i32` | nie | Antall tick den hadde igjen, -1 for ubegrenset. |
| `amplifier` | `i32` | nie | Forsterkningen, 0 for første nivå. |
| `flags` | `i32` | nie | 1 for omgivelseseffekt, 2 for partikler og 4 for ikonet, lagt sammen. |
| `cause` | `str` | nie | Hvorfor den er borte: `expired`, `death`, `totem`, `consume`, `command`, `plugin` eller `other`. |
| `all` | `bool` | nie | Om alle effektene forsvant på én gang, som med melk. |

## player_effect_give

Serveren er i ferd med å gi en spiller en effekt: fra en kommando, et beacon, en conduit, en totem eller et vesen. Avbrytes den, blir effektene som de er. Potions, mat, skyer og piler med potion har `effect_apply` i stedet, og det en plugin gir har ingen av dem.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 261 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nie | Effekten. |
| `duration` | `i32` | nie | Antall tick, -1 for ubegrenset. |
| `amplifier` | `i32` | nie | Forsterkningen, 0 for første nivå. |
| `flags` | `i32` | nie | 1 for omgivelseseffekt, 2 for partikler og 4 for ikonet, lagt sammen. |
| `cause` | `str` | nie | Hva som gir den: `command`, `beacon`, `conduit`, `totem`, `attack`, `arrow` (en spektralpil), `axolotl`, `dolphin`, `illusioner`, `nautilus`, `turtle_helmet`, `warden`, `wither_rose` eller `other`. |
| `replaces` | `bool` | nie | Om den endrer det spilleren har. Usann når effekten spilleren har av denne typen er sterkere eller varer lenger. |
| `source` | [`handle:entity`](README.md#handles) | nie | Entiteten den kommer fra, hvis det finnes en. Opcjonalne. |
| `current_duration` | `i32` | nie | Gjenværende tick av effekten spilleren har av denne typen. Opcjonalne. |
| `current_amplifier` | `i32` | nie | Forsterkningen til effekten spilleren har av denne typen. Opcjonalne. |
| `current_flags` | `i32` | nie | Flaggene til effekten spilleren har av denne typen. Opcjonalne. |

## player_effect_expire

En spillers effekt har løpt ut og er i ferd med å forsvinne. Avbrytes den, blir effekten værende uten tick igjen og gjør ingenting, og hendelsen kommer igjen på neste tick til den får forsvinne. En effekt som skjuler en lengre av samme type, viker for den uten denne hendelsen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 262 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `effect` | [`handle:registry_entry`](README.md#handles) | nie | Effekten. |
| `duration` | `i32` | nie | Antall tick igjen: 0, eller flere når den slutter tidlig, slik absorpsjon gjør når den er brukt opp. |
| `amplifier` | `i32` | nie | Forsterkningen, 0 for første nivå. |
| `flags` | `i32` | nie | 1 for omgivelseseffekt, 2 for partikler og 4 for ikonet, lagt sammen. |

## block_shear

En spiller er i ferd med å bruke saks på en blokk: for å skjære ut et gresskar, ta voksplater fra en bikube eller hindre en plante i å vokse.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 280 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `pos` | `block_pos` | nie | Blokken. |
| `item` | `item` | nie | Saksen. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden som holder den. |
| `items` | `list:item` | tak | Det som faller. |

## structure_locate

Serveren er i ferd med å lete etter den nærmeste strukturen, for en kommando, en delfin eller et enderøye. Avbryting finner ingenting.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 281 | 1.31 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `from` | `block_pos` | nie | Hvor den leter fra. |
| `structures` | `list:str` | tak | Strukturene den leter etter, som en liste av ID-er. |
| `radius` | `i32` | tak | Hvor langt ut den leter, i celler av strukturenes plassering, hver så bred som `spacing`. En kommando går videre forbi den hvis den ikke endres. |
| `found` | `nbt` | tak | Et svar som tas uten å lete: `structure`, og `pos` som tre heltall. Opcjonalne. |

## difficulty_change

Vanskelighetsgraden ble endret. Den kommer for hver verden.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 282 | 1.31 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `difficulty` | `i32` | nie | Vanskelighetsgraden: 0 fredelig, 1 lett, 2 normal, 3 vanskelig. |
| `reason` | `str` | nie | `command`, `player` for en operatørs egen meny, eller `plugin`. |
| `actor` | `nbt` | nie | Den som endret den, som et compound med `uuid` i fire heltall. Opcjonalne. |

## beacon_change

En spiller er i ferd med å betale et fyrlys for effektene det gir. Avbryting lar fyrlyset og betalingen være som de er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 283 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `pos` | `block_pos` | nie | Fyrlyset. |
| `primary` | `str` | tak | Den første effekten, for eksempel `minecraft:speed`, eller tom for ingen. |
| `secondary` | `str` | tak | Den andre effekten, eller tom for ingen. |
| `consume` | `bool` | tak | Om betalingen brukes opp. |

## raid_change

Et raid er i ferd med å starte eller bli verre, sendte en bølge eller tok slutt. Avbryting gjør bare noe for det første, og spilleren mister raidvarselet.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 284 | 1.31 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `what` | `str` | nie | `trigger` for en spillers raidvarsel, `wave`, `finish` for et som er vunnet eller tapt, eller `stop` for et som er over og forsvinner. |
| `raid` | `nbt` | nie | Raidet, slik `raids` i `world_look` har det. |
| `reason` | `str` | nie | Hvorfor det stopper: `peace`, `timeout`, `finished`, `unspawnable`, `not_in_village` eller `rule` for spillregelen. Tom for de andre. |
| `actor` | `nbt` | nie | Spilleren med varselet, som et compound med `uuid` i fire heltall. Opcjonalne. |
| `raiders` | [`list:handle:entity`](README.md#handles) | nie | Raiderne i bølgen. Opcjonalne. |
| `leader` | [`handle:entity`](README.md#handles) | nie | Hvem av dem som bærer banneret. Opcjonalne. |
| `winners` | `nbt` | nie | Spillerne som vant det, som en liste av UUID-er, hver i fire heltall. Tom for et tapt raid. Opcjonalne. |

## border_change

En kommando eller en plugin er i ferd med å endre en verdens grense, eller grensen er ferdig med å vokse eller krympe. Avbryting av de to første lar den være som den er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 285 | 1.31 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `what` | `str` | nie | `size`, `center`, eller `finish` når det er ferdig. |
| `was` | `f64` | nie | Hvor bred den er nå, eller var før den flyttet seg. |
| `size` | `f64` | tak | Hvor bred den blir. Holdes mellom 1 og 59999968. |
| `ticks` | `i64` | tak | Over hvor mange tick, eller 0 med en gang. |
| `from` | `vec3` | nie | Midten nå, med `y` lik 0. |
| `to` | `vec3` | tak | Midten den får. |

## beacon_effect

Et fyrlys er i ferd med å gi en spiller en effekt, slik det gjør hvert fjerde sekund.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 286 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Fyrlyset. |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `effect` | `nbt` | tak | Effekten, slik en entitets lagrede data har den: `id`, `amplifier`, `duration`, `ambient`, `show_particles` og `show_icon`. |
| `primary` | `bool` | nie | Om det er fyrlysets første effekt og ikke den andre. |

## anvil_damage

En ambolt er i ferd med å bli slitt av det en spiller gjorde på den. Avbryting lar den være som den er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 287 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Ambolten. |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `was` | `u32` | nie | Blokktilstands-ID-en under kjøring den har nå. |
| `state` | `u32` | tak | Blokktilstands-ID-en under kjøring den får. Luft der den går i stykker. |

## target_hit

Noe som ble kastet eller skutt traff en blink, som er i ferd med å gi signalet sitt. Avbryting holder den stille.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 288 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blinken. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Det som traff den. |
| `side` | [`enum:Face`](types.md#face) | nie | Siden det traff. |
| `signal` | `i32` | tak | Hvor sterkt signalet er, fra 0 til 15. |

## vault_change

Et hvelv er i ferd med å skifte tilstand eller vise en annen gjenstand. Avbryting lar det være som det er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 289 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Hvelvet. |
| `what` | `str` | nie | `state` eller `display`. |
| `was` | `str` | nie | Tilstanden nå, for eksempel `inactive`. |
| `state` | `str` | nie | Tilstanden det får. |
| `item` | `item` | tak | Gjenstanden det er i ferd med å vise. Opcjonalne. |
| `actor` | `nbt` | nie | Spilleren som satte inn nøkkelen sin, som et compound med `uuid` i fire heltall. Opcjonalne. |

## block_loot

Byttet som et hvelv eller en prøvelsesspawner gir, er trukket og er i ferd med å komme ut. Avbryting lar ingenting være igjen av det.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 290 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken. |
| `table` | `str` | nie | Byttetabellen, for eksempel `minecraft:chests/trial_chambers/reward`. |
| `items` | `list:item` | tak | Det som kom av den. |
| `actor` | `nbt` | nie | Spilleren som åpnet et hvelv, som et compound med `uuid` i fire heltall. Opcjonalne. |

## block_hears

En spillhendelse når en skulksensor, en skulkskriker, en warden eller en allay som ikke er opptatt med en annen. Den kommer før det sjekkes om det er en vegg mellom dem.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 291 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Sensoren eller skrikeren, eller blokken øynene til en warden eller en allay er i. |
| `event` | `str` | nie | Spillhendelsen, for eksempel `minecraft:step`. |
| `hears` | `bool` | tak | Om den hører det. |
| `actor` | `nbt` | nie | Den som lagde det, som et compound med `uuid` i fire heltall. Opcjonalne. |

## lock_check

En spiller er i ferd med å åpne en blokk som kan ha lås, for eksempel en kiste, en ovn eller et fyrlys. Den kommer før låsen og gjenstanden de holder blir sett på, én gang for hver halvdel av en stor kiste.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 292 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Beholderen. |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `item` | `item` | tak | Det som prøves som nøkkel, der den har lås. Opcjonalne. |
| `result` | `i32` | tak | Om den åpnes: 0 etter låsen og nøkkelen, 1 uansett, 2 ikke i det hele tatt. |
| `message` | `text` | tak | Teksten de får der den forblir lukket, eller ingen. Opcjonalne. |
| `sound` | `str` | tak | Lyden de hører da, eller tom for ingen. |

## egg_form

Drageegget er i ferd med å dukke opp, idet den første dragen dør.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 293 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Stedet. |
| `was` | `u32` | nie | Blokktilstands-ID-en under kjøring den har nå. |
| `state` | `u32` | tak | Blokktilstands-ID-en under kjøring den får. |

## block_break_block

Vann som renner inn eller et stempel ødelegger en blokk, og det blokken slipper er i ferd med å komme ut.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 294 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken som ryker. |
| `state` | `u32` | nie | Blokktilstands-ID-en dens under kjøring. |
| `from` | `block_pos` | nie | Vannet eller stempelet som ødelegger den. |
| `items` | `list:item` | tak | Det den slipper. |

## block_act

En blokk gjør noe av seg selv som ingen annen hendelse forteller om. Bare `bloom` kan avbrytes.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 296 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken, eller for `bloom` stedet ladningen starter fra. |
| `what` | `str` | nie | `beacon_on` og `beacon_off` når et fyrlys begynner og slutter å virke, `dispense_fail` for en tom utskyter eller dropper, eller `bloom` for en sculk-katalysator som tar opp en ladning. |
| `effect` | `bool` | tak | Om klikket til `dispense_fail` høres. Opcjonalne. |
| `from` | `block_pos` | nie | Katalysatoren til `bloom`. Opcjonalne. |
| `charge` | `i32` | tak | Ladningen til `bloom`, høyst 1000. Opcjonalne. |

## block_can_build

En spiller prøver å plassere en blokk, og serveren har funnet ut om den får plass. Den utløses før `block_place`, og også når blokken ikke får plass.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 297 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `pos` | `block_pos` | nie | Hvor den skal stå. |
| `state` | `u32` | nie | Blokktilstands-ID-en dens under kjøring. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden som holder blokken. |
| `allowed` | `bool` | tak | Om den kan stå der. |

## block_crack

Sprekkene i en blokk noen hogger på, eller i en dør en zombie ødelegger, endrer seg.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 298 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Blokken. |
| `stage` | `i32` | nie | Hvor langt det er kommet, fra 0 til 10, eller -1 når sprekkene forsvinner. |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren som hogger. Opcjonalne. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Vesenet som ødelegger den. Opcjonalne. |

## spawn_change

Startpunktet til en verden ble flyttet, eller en plugin satte det der det alt var.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 299 | 1.31 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen det er i nå. |
| `was_world` | [`handle:world`](README.md#handles) | nie | Verdenen det var i. |
| `was` | `block_pos` | nie | Hvor det var. |
| `was_yaw` | `f32` | nie | Hvilken vei det vendte. |
| `was_pitch` | `f32` | nie | Hvor langt opp eller ned det vendte. |

## brew_mix

Spør om en stabel i et bryggestativ, for en blanding `brew_mix_add` fikk med `calcite:asks`. Et svar gjelder den slags stabel i det stativet i ett sekund.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 300 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Bryggestativet. |
| `mix` | `str` | nie | ID-en til blandingen. La blandingene til andre plugins være. |
| `ingredient` | `bool` | nie | Om den er i plassen til ingrediensen, og ikke i en til flasker. |
| `item` | `item` | nie | Stabelen. Den mangler for en plass uten flaske, som en brygging som er ferdig, også fyller hvis blandingen tar den. Opcjonalne. |
| `takes` | `bool` | tak | Om blandingen tar den. Til å begynne med er det usant. |

## custom_click

En klient i spill klikket på en tekst eller en knapp i en dialog med et klikk av typen `custom`. Klienten sender ID-en og innholdet selv, så ingen av dem beviser hva spilleren ble vist. Klikk i virtuelle dialoger meldes ikke, og heller ikke dem en klient sender mens den konfigureres, før spilleren kommer inn.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 310 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `id` | `str` | nie | ID-en til klikket. |
| `payload` | `nbt` | nie | Det klikket har med seg, en tag av en hvilken som helst type. Det som er fylt ut i en dialog, kommer som en compound. Opcjonalne. |

## whitelist_toggled

Hvitelisten er i ferd med å bli slått på eller av, med `/whitelist`, fra administrasjonsserveren eller av en plugin.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 311 | 1.31 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `on` | `bool` | nie | Om den er på etterpå. |

## whitelist_change

En spiller er i ferd med å bli satt på hvitelisten eller tatt av den, med `/whitelist`, fra administrasjonsserveren eller av en plugin. Avbryter du, blir hvitelisten som den er. Den utløses ikke når filen leses på nytt eller hele listen tømmes.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 312 | 1.31 | global | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `name` | `str` | nie | Navnet deres, tomt hvis det ikke er kjent. |
| `uuid` | `str` | nie | UUID-en deres, med små bokstaver og bindestreker. |
| `add` | `bool` | nie | True hvis de blir satt på den, false hvis de blir tatt av. |

## query

Et program ba om statusen til serveren over GameSpy4-query, som slås på med `enable-query`. Endrer du feltene, endres svaret. En tick utløser høyst 16, og en forespørsel utover det får serverens eget svar. Den fulle statusen beholdes i 5 sekunder, slik Minecraft gjør, og sendes på nytt uten å spørre.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 313 | 1.31 | global | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `address` | `str` | nie | Adressen den kom fra. |
| `full` | `bool` | nie | Om den ba om den fulle statusen. Den enkle har ikke med `game_version`, `server_version`, `players` og `plugins`. |
| `motd` | `str` | tak | Dagens melding. |
| `game_version` | `str` | tak | Minecraft-versjonen. |
| `map` | `str` | tak | Navnet på verdenen. |
| `online` | `i32` | tak | Antall spillere. |
| `max_players` | `i32` | tak | Hvor mange spillere det er plass til. |
| `port` | `i32` | tak | Porten til serveren. |
| `host` | `str` | tak | Adressen til serveren. |
| `server_version` | `str` | tak | Serverprogrammet og versjonen av det. Tom hvis `query-plugins` er av eller det ikke er noen plugins. |
| `players` | `list:str` | tak | Navnene på spillerne. |
| `plugins` | `list:str` | tak | Pluginene, hver med navn, et mellomrom og versjonen. |

## connection_configured

En klient er ferdig med konfigurasjonen, bortsett fra plassen spilleren får i verdenen, som gjøres klar etterpå. En plugin som setter `hold`, holder klienten her til den kaller `connection_go_on`. Holder flere plugins den, går den videre når alle har sluppet den. En plugin som slås av eller lastes på nytt, slipper alle tilkoblingene den holdt. Serveren sender fortsatt keep-alive og kobler fra en klient som ikke svarer. En klient som holdes, er ikke pålogget og regnes ikke med i `max-players`, som sjekkes ved innlogging og igjen når spilleren kommer inn. Holdes en klient i 5 minutter, står det én gang i loggen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 314 | 1.31 | net | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Tilkoblingen, under konfigurasjon. |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren som logger inn. De er ikke pålogget ennå. |
| `hold` | `bool` | tak | Om denne pluginen holder tilkoblingen. Hver plugin får false til å begynne med. |

## configuration_click

En klient under konfigurasjon klikket på en knapp i en dialog med et klikk av typen `custom`. I spill er det `custom_click`. Klienten sender ID-en og innholdet selv, så ingen av dem beviser hva spilleren ble vist.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 315 | 1.31 | net | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Tilkoblingen, under konfigurasjon. |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren som logger inn. De er ikke pålogget ennå. |
| `id` | `str` | nie | ID-en til klikket. |
| `payload` | `nbt` | nie | Det klikket har med seg, en tag av en hvilken som helst type. Det som er fylt ut i en dialog, kommer som en compound. Opcjonalne. |

## cookie_answer

En klient svarte på en informasjonskapsel denne pluginen spurte etter med `connection_act`. Ingen andre plugins hører det.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 316 | 1.31 | net | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Tilkoblingen, under konfigurasjon eller i spill. |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren til tilkoblingen. Under konfigurasjon er de ikke pålogget ennå. |
| `key` | `str` | nie | Nøkkelen til informasjonskapselen. |
| `value` | `nbt` | nie | Innholdet i informasjonskapselen, en rekke byte. Mangler hvis klienten ikke har den. Opcjonalne. |

## code_of_conduct

En klient under konfigurasjon er i ferd med å få reglene for oppførsel, som spilleren må godta for å komme inn. Den utløses også når serveren ikke har noen, så en håndterer kan gi noen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 317 | 1.31 | net | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | nie | Tilkoblingen, under konfigurasjon. |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren som logger inn. De er ikke pålogget ennå. |
| `text` | `str` | tak | Teksten, på språket til klienten hvis serveren har den. Mangler hvis serveren ikke har noen. En tom ber ikke om noe, og en på over 32767 tegn endrer ingenting. Opcjonalne. |

## player_loaded

Klienten til en spiller sier at den har lastet inn verdenen rundt spilleren, eller har ikke sagt det innen 60 ticks etter at spilleren kom inn eller gjenoppsto. Fram til da ser serveren bort fra hvordan spilleren beveger seg og hva spilleren gjør.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 318 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `timeout` | `bool` | nie | Om de 60 tickene er gått uten at klienten har sagt det. |

## bundle_select

En spiller gikk til en annen gjenstand i en bunt i menyen som er åpen, eller i inventaret. Den kommer ut først.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 320 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `info` | `nbt` | nie | Det `menu_info` sier om menyen. |
| `slot` | `i32` | nie | Plassen til bunten i menyen. |
| `item` | `item` | nie | Bunten. |
| `from` | `i32` | nie | Plassen til gjenstanden som var valgt før, fra 0, eller -1 for ingen. |
| `to` | `i32` | nie | Plassen til den som er valgt nå, på samme måte. |

## trade_result

Det en handelsmann gir for betalingen i menyen ble funnet på nytt, fordi en betaling eller det valgte tilbudet endret seg.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 321 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren som handler. |
| `info` | `nbt` | nie | Det `menu_info` sier om menyen. |
| `index` | `i32` | nie | Plassen til tilbudet betalingen kjøper, fra 0, eller -1 for ingen. |
| `result` | `item` | nie | Det den gir. Det mangler når betalingen ikke kjøper noe. Opcjonalne. |

## hopper_transfer

En trakt eller en gruvevogn med trakt er i ferd med å lete gjennom en beholder etter en gjenstand å flytte. Den kommer før `item_move`, én gang for alle plassene i beholderen.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 322 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Trakten, eller blokken gruvevognen er i. |
| `from` | `nbt` | nie | Beholderen den leter gjennom, som i `item_move`. |
| `to` | `nbt` | nie | Beholderen gjenstanden ville gått inn i, på samme måte. |
| `pushes` | `bool` | nie | Om det er den første beholderen som flytter den, og ikke den andre. |
| `blocked` | `list:i32` | tak | Plassene i den første beholderen som ingenting får forlate. Til å begynne med er den tom. |

## hopper_search

En trakt eller en gruvevogn med trakt ser etter en beholder å ta fra eller legge i. Den kommer ved hvert forsøk, så gjør lite her.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 323 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Trakten, eller blokken gruvevognen er i. |
| `pushes` | `bool` | nie | Om den ser etter en å legge i, og ikke en å ta fra. |
| `search` | `block_pos` | nie | Der den ser. |
| `found` | `nbt` | tak | Beholderen som er der, som i `item_move`, eller en tom compound for ingen. En blokk i denne verdenen som settes her, brukes i stedet. |

## item_cooldown

Gjenstander hos en spiller er i ferd med å kjøles ned. Avbryting lar dem være klare til bruk.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 324 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `group` | `str` | nie | Gruppen av gjenstander som kjøles ned: ID-en gjenstandene oppgir, eller gjenstandens egen. |
| `item` | `str` | nie | Gjenstanden som ble brukt. Den mangler når bare en gruppe ble oppgitt. Opcjonalne. |
| `ticks` | `i32` | tak | I hvor mange ticks. |

## loom_select

En spiller velger et mønster i en vevstol. Avbryting lar det som var valgt før, stå.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 325 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `info` | `nbt` | nie | Det `menu_info` sier om menyen. |
| `pattern` | `str` | tak | ID-en til mønsteret. Et annet som settes her, veves i stedet. |

## stonecutter_select

En spiller velger en oppskrift i en steinsag. Avbryting lar den som var valgt før, stå.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 326 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `info` | `nbt` | nie | Det `menu_info` sier om menyen. |
| `recipe` | `str` | tak | ID-en til oppskriften. En annen for den samme gjenstanden som settes her, velges i stedet. |

## lectern_page

En spiller blar i en bok på en lesepult. Avbryting lar siden stå.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 327 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `pos` | `block_pos` | nie | Lesepulten. |
| `item` | `item` | nie | Boken. |
| `from` | `i32` | nie | Siden den er åpen på, fra 0. |
| `to` | `i32` | tak | Siden den blir åpen på. |
| `jump` | `bool` | nie | Om spilleren valgte siden, og ikke bladde til den neste eller den forrige. |

## lectern_insert

En spiller legger en bok på en lesepult. Avbryting lar den bli i hånden.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 328 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `pos` | `block_pos` | nie | Lesepulten. |
| `item` | `item` | tak | Boken. En annen som settes her, legges på lesepulten i stedet. |

## map_fill

En spiller brukte et tomt kart, og et nytt kart ble laget.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 329 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `item` | `item` | nie | Det tomme kartet, slik det var. |
| `map` | `item` | tak | Det nye kartet. En annen gjenstand som settes her, får spilleren i stedet. |

## item_pick

En spiller plukker en blokk eller en enhet med den midterste museknappen, for å få gjenstanden. Avbryting lar inventaret være som det er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 330 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `pos` | `block_pos` | nie | Blokken. Opcjonalne. |
| `entity` | [`handle:entity`](README.md#handles) | nie | Enheten. Opcjonalne. |
| `item` | `item` | nie | Gjenstanden den plukkes som. |
| `data` | `bool` | nie | Om spilleren også ba om det blokken inneholder. |
| `to` | `i32` | tak | Plassen på hurtiglinjen den havner på, fra 0 til 8. |
| `from` | `i32` | tak | Plassen i inventaret den kommer fra, eller -1 når spilleren ikke har den. |

## equipment_swap

En spiller tar på seg det som er i hånden, ved å bruke det. Avbryting lar det bli i hånden.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 331 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `item` | `item` | nie | Det som er i hånden. |
| `slot` | `str` | nie | Der det havner: `head`, `chest`, `legs`, `feet`, `body`, `saddle` eller `offhand`. |
| `worn` | `item` | nie | Det spilleren har på seg der. Opcjonalne. |

## recipe_place

En spiller klikket på en oppskrift i oppskriftsboken, som legger ingrediensene i rutenettet. Avbryting lar rutenettet være som det er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 332 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `info` | `nbt` | nie | Det `menu_info` sier om menyen. |
| `recipe` | `str` | tak | ID-en til oppskriften. En annen som settes her, brukes i stedet. |
| `all` | `bool` | tak | Om så mange som det er plass til, går inn, og ikke én til av hver. |

## recipe_book_settings

En spiller åpnet eller lukket en oppskriftsbok, eller endret om den bare viser det spilleren kan lage.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 333 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren. |
| `book` | `str` | nie | Hvilken: `crafting`, `furnace`, `blast_furnace` eller `smoker`. |
| `open` | `bool` | nie | Om den er åpen. |
| `filtering` | `bool` | nie | Om den bare viser det spilleren kan lage. |

## compost

En gjenstand er i ferd med å havne i en kompostbinge, fra en spiller eller en trakt. Avbryting lar gjenstanden og kompostbingen være som de er. Det som kommer fra en trakt, kan ikke avbrytes, for da har gjenstanden alt forlatt den. Det en bonde legger i, meldes ikke.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 334 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Kompostbingen. |
| `item` | `item` | nie | Gjenstanden. |
| `player` | [`handle:player`](README.md#handles) | nie | Spilleren den er fra. Opcjonalne. |
| `levels` | `i32` | tak | Hvor mange lag den legger til. Med 0 forsvinner gjenstanden, og kompostbingen blir som den er. |

## dispenser_shear

En dispenser skal til å klippe en mob foran seg. Avbryter du, blir moben og saksen som de er.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 335 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Moben. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. |
| `pos` | `block_pos` | nie | Dispenseren. |
| `item` | `item` | nie | Saksen. |
| `items` | `list:item` | tak | Det som klippes av. |

## entity_coming

En entitet er i ferd med å komme inn i verdenen sin. Avbryter du, slipper den ikke inn, og det samme skjer om du fjerner den. En håndterer kan lese og endre den gjennom håndtaket som enhver annen entitet, og ingen ser den før alle er ferdige. Utløses ikke for det som er lagret eller generert med en chunk eller en spiller, det som kommer fra en annen dimensjon, eller det en plugin spawner midt i sitt eget kall.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 336 | 1.31 | region | tak | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Entiteten. |
| `reason` | [`enum:SpawnReason`](types.md#spawnreason) | nie | Hvorfor entiteten spawner. |
| `why` | `str` | nie | Hvorfor den spawner, mer nøyaktig enn `reason`: et ord som `natural`, `spawner`, `trial_spawner`, `spawner_egg`, `breeding`, `raid`, `slime_split`, `reinforcements`, `build_wither`, `lightning`, `command`, `custom` for en plugins, eller `default` når ingen av dem passer. Det kan komme flere. Opcjonalne. |
| `kind` | `str` | nie | Typen, for eksempel `minecraft:zombie`. Opcjonalne. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen. Opcjonalne. |
| `at` | `vec3` | nie | Hvor den kommer. Opcjonalne. |
| `placer` | [`handle:player`](README.md#handles) | nie | Spilleren som setter den ned, for det som settes ned fra en gjenstand: et maleri, en ramme, en båt, en gruvevogn, et rustningsstativ, en enderkrystall eller en pute. Opcjonalne. |
| `on` | `block_pos` | nie | Blokken `placer` setter den ned på. Opcjonalne. |
| `face` | [`enum:Face`](types.md#face) | nie | Siden av den blokken. Opcjonalne. |
| `hand` | [`enum:Hand`](types.md#hand) | nie | Hånden `placer` bruker. Opcjonalne. |
| `stack` | `item` | nie | Gjenstanden `placer` holder. Opcjonalne. |
| `made_of` | [`handle:entity`](README.md#handles) | nie | Entiteten som blir til denne. `why` sier hvordan: `infection`, `cured`, `drowned`, `frozen`, `piglin_zombified`, `lightning`, `metamorphosis` eller `sheared`. Den er der fortsatt, og blir hvis dette avbrytes. Opcjonalne. |
| `dropper` | [`handle:entity`](README.md#handles) | nie | Entiteten som slipper den, for en gjenstand. Opcjonalne. |
| `bolt` | [`handle:entity`](README.md#handles) | nie | Lynet som gjør `made_of` til denne. Opcjonalne. |
| `spawner` | `block_pos` | nie | Spawneren eller prøvespawneren den kommer fra, når det er en blokk. Opcjonalne. |
| `thrower` | [`handle:player`](README.md#handles) | nie | Spilleren som kaster den, for det som kastes fra en gjenstand: en snøball, et egg, en enderperle, en eliksir, en erfaringsflaske, en vindladning, en trefork eller en fyrverkerirakett. `hand` og `stack` er da deres. Opcjonalne. |
| `spends` | `bool` | tak | Om kastet bruker opp én av `stack`. Opcjonalne. |
| `gone` | `nbt` | nie | Det hendelsen nevner som er borte allerede, som en snøball som traff eller TNT som gikk av. En liste med compounds: handlene `entity` og `world`, og `body`, de lagrede dataene med `id` og `UUID`. Opcjonalne. |

## entity_left

En entitet gikk ut av verdenen: drept, forkastet, despawnet, lastet ut eller på vei til en annen verden. Utløses når ticken slutter.

| ID | Od wersji | Zakresy | Można anulować | Funkcja |
| --- | --- | --- | --- | --- |
| 337 | 1.31 | region | nie | `core` |

| Pole | Typ | Można zmienić | Opis |
| --- | --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | nie | Entiteten. Den er borte, så bare `body` sier hva den var. |
| `reason` | `str` | nie | Vanillas grunn til fjerning: `killed`, `discarded`, `unloaded_to_chunk` eller `changed_dimension`. |
| `why` | `str` | nie | Hvorfor den ble borte, mer nøyaktig enn `reason`: `death`, `despawn`, `drop`, `explode`, `hit`, `merge`, `out_of_world`, `pickup`, `plugin`, `transformation`, `unload`, `world` eller `discard`. Opcjonalne. |
| `body` | `nbt` | nie | Hva den var: de lagrede dataene med `id` og `UUID`. Opcjonalne. |
| `world` | [`handle:world`](README.md#handles) | nie | Verdenen den var i. Opcjonalne. |
| `at` | `vec3` | nie | Hvor den var. Opcjonalne. |
