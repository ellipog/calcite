---
title: Instalowanie wtyczek
description: Dowiedz się, jak za pomocą /plugin wyszukiwać, instalować, aktualizować i usuwać wtyczki oraz cofać zmiany.
---

# Instalowanie wtyczek

Poleceniem `/plugin` zainstalujesz wtyczki ze [sklepu z wtyczkami](https://calcitemc.com/pl/plugins) i będziesz je aktualizować. Polecenie możesz wydać tylko jako właściciel serwera (poziom uprawnień 4) lub z konsoli. Jeśli serwer nie rozpoznaje polecenia `/plugin list`, najpierw wykonaj `/update`.

## Polecenia {#commands}

| Polecenie | Działanie |
| --- | --- |
| `/plugin list` lub `/plugin` | Wyświetla zainstalowane wtyczki i ich wersje. Pokazuje, dla których wtyczek są dostępne aktualizacje, których nie ma już w sklepie i które zmiany czekają na ponowne uruchomienie serwera |
| `/plugin browse [<page>]` | Wyświetla listę wtyczek w sklepie |
| `/plugin search <words>` | Przeszukuje sklep. Aby przejść do następnej strony, dopisz na końcu `--page 2` |
| `/plugin info <id>` | Pokazuje, kto jest autorem wtyczki, jakie są jej wersje, z czym jest zgodna, czego wymaga i o jakie uprawnienia prosi |
| `/plugin install <id>[@<version>]` | Instaluje wtyczkę. Jeśli nie podasz wersji, wybiera najnowszą zgodną z twoim serwerem |
| `/plugin update check` | Wyświetla listę dostępnych aktualizacji |
| `/plugin update <id>`, `/plugin update all` | Aktualizuje jedną wtyczkę lub wszystkie |
| `/plugin remove <id> [--data]` | Usuwa wtyczkę. Jej dane pozostają na serwerze, chyba że dodasz `--data` |
| `/plugin rollback` | Pokazuje, co się stanie, gdy cofniesz ostatnią zmianę. Aby ją cofnąć, wykonaj `/plugin rollback confirm` |
| `/plugin reload <id>`, `/plugin reload all` | Ponownie wczytuje plik jednej wtyczki lub pliki wszystkich wtyczek podczas pracy serwera ([Ponowne wczytywanie wtyczek](../plugins/reloading.md)) |

Kliknij na czacie nazwę wtyczki, aby dowiedzieć się o niej więcej. Tytuł tej odpowiedzi otwiera jej stronę w sklepie. Przycisk po prawej pozwala przejść do następnego kroku. Jeśli dana czynność zmieniłaby coś na serwerze, kliknięcie przycisku tylko wstawi polecenie w polu czatu. Serwer wykona je dopiero po wysłaniu.

Odpowiedzi na polecenia wydane przez RCON trafiają do dziennika serwera. Aby przez RCON instalować, aktualizować i usuwać wtyczki lub cofać zmiany, ustaw `restart-into-from-rcon=true`.

## Kiedy trzeba ponownie uruchomić serwer {#what-needs-a-restart}

| Zmiana | Kiedy wchodzi w życie |
| --- | --- |
| Instalacja | Przy następnym uruchomieniu serwera |
| Aktualizacja | Od razu, jeśli wtyczkę można ponownie wczytać. W przeciwnym razie do następnego uruchomienia serwera działa stara wersja, a serwer podaje przyczynę |
| Usunięcie | Przy następnym uruchomieniu serwera. Do tego czasu wtyczka nadal działa |
| Wycofanie zmiany | Od razu. Serwer uruchamia się ponownie i rozłącza wszystkich graczy |

Serwer sam uruchamia się ponownie tylko przy cofaniu zmiany. W pozostałych przypadkach wykonaj `/restart` w dogodnym dla siebie momencie. W systemach Linux i macOS gracze zachowają połączenie.

## Przed instalacją {#before-you-install}

- Serwer najpierw wyświetla listę **wymaganych wtyczek**, a potem instaluje je razem z wybraną wtyczką w zgodnych ze sobą wersjach. Jeśli nie znajdzie wersji zgodnych ze sobą i z twoim serwerem, niczego nie zainstaluje.
- **Uprawnienia, o które prosi wtyczka**, zobaczysz przed instalacją pliku. Przy aktualizacji serwer wyświetla tylko te uprawnienia, o które dotychczasowa wersja nie prosiła.
- **Jeśli wtyczka wymaga nowszej wersji Calcite**, serwer poinformuje cię o tym i zainstaluje najnowszą zgodną wersję wtyczki, o ile taka istnieje. Aby zaktualizować Calcite, wykonaj `/update`.
- **Przy ustawieniu `require-trusted-plugins=true`** serwer poinformuje cię, czy przed wczytaniem wtyczki musisz dodać ją do `trusted-plugins` lub jakie uprawnienia musisz jej przyznać. Zobacz [Wtyczki](configuration.md#plugins).

Wszystkie wtyczki pochodzą z oficjalnego sklepu. Przed instalacją serwer sprawdza podpis sklepu i sumę kontrolną SHA-256 pliku. Tego kroku nie można pominąć. Jeśli korzystasz z własnego [katalogu wtyczek](configuration.md#the-plugin-directory), polecenie `/plugin` nie zainstaluje z niego wtyczek. Użyj w tym celu `/update --plugins`.

Gdy pobieranie trwa dłużej, konsola co 10 sekund pokazuje postęp, a gracz, który użył polecenia, widzi go nad paskiem szybkiego dostępu. Jeśli w tym czasie użyjesz `/restart`, serwer poinformuje, że czeka na wtyczkę, i uruchomi się ponownie po zakończeniu zmiany.

## Usuwanie wtyczki {#removing-a-plugin}

Jeśli od wtyczki, którą chcesz usunąć, zależy inna wtyczka, najpierw usuń tę drugą.

`/plugin remove <id>` zachowuje ustawienia wtyczki w `plugins/<id>/` i jej dane w `plugins-data/<id>/`, dzięki czemu możesz z nich skorzystać po ponownej instalacji. Dodaj `--data`, aby usunąć jedno i drugie. Jeśli wtyczka nadal działa, znów zapisze swoje dane. W takim przypadku po restarcie serwera powtórz polecenie z `--data`. Niektóre wtyczki, na przykład przekonwertowane z Javy, mają też inny katalog w `plugins/`. Konsola podaje jego nazwę, gdy wtyczka go otrzyma. `--data` usuwa również ten katalog, chyba że korzysta z niego inna wtyczka. Jeśli jego nazwa różni się od ID wtyczki nie tylko wielkością liter, pozostaje także wtedy, gdy już wcześniej były w nim pliki.

`/plugin` usuwa pliki `.calcite`. Jeśli wtyczka ma postać folderu, dowiązania lub osobnej biblioteki, usuń ją ręcznie.

## Kopie zapasowe i wycofywanie zmian {#backups-and-rollback}

Przed każdą instalacją, aktualizacją i usunięciem wtyczki serwer kopiuje `plugins/` i `plugins-data/` do nowego folderu w `backups/` i wyświetla jego ścieżkę. Jeśli nie uda się utworzyć kopii, nic się nie zmieni.

`/plugin rollback confirm` przywraca oba foldery do stanu sprzed ostatniej zmiany. Utracisz więc także zmiany, które od tego czasu wtyczki zapisały w swoich danych. Serwer zachowuje stan obu folderów sprzed przywrócenia kopii w `backups/plugins-replaced-<time>/`. Możesz tak cofnąć tylko ostatnią zmianę. Jeśli dotyczyła wtyczek, `/update rollback` działa tak samo i pozostawia bieżącą wersję Calcite. Jeśli po zmianie wtyczek nastąpiła aktualizacja samego Calcite, polecenie przywróci poprzednią wersję serwera i pozostawi wtyczki bez zmian.

Jeśli po ponownym uruchomieniu nie uda się wczytać wtyczki, serwer uruchomi się bez niej. Przyczynę znajdziesz w dzienniku. Aby przywrócić poprzednią wersję, użyj `/plugin rollback`.

Jeśli wtyczka generuje część twojego świata, serwer nie uruchomi się bez niej ani z wersją, która nie kontynuuje poprzedniej. W dzienniku znajdziesz informację, co zrobić dalej. Zobacz [Generowanie świata](../plugins/worldgen.md).

Serwer nie usuwa starych kopii zapasowych.

## Wspólna aktualizacja Calcite i wtyczek {#updating-calcite-and-plugins-together}

`/update --plugins` aktualizuje Calcite i wszystkie wtyczki. Jeśli jest dostępna nowa wersja Calcite, serwer uruchamia się ponownie w tej wersji. Jeśli dostępne są tylko aktualizacje wtyczek, polecenie działa tak jak `/plugin update all` i serwer pracuje bez przerwy. Automatyczne aktualizacje nigdy nie obejmują wtyczek.
