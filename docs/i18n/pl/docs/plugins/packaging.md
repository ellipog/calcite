---
title: Pakowanie wtyczki natywnej
description: Utwórz archiwum .calcite z natywnej biblioteki napisanej w języku Calx i jej manifestu, sprawdź zawartość archiwum i zainstaluj wtyczkę.
---

# Pakowanie wtyczki natywnej

Utwórz katalog poza `plugins/`. Umieść w nim wtyczkę napisaną w języku Calx i skompilowaną dla systemu Linux na platformie x86-64 (`libhello.so`) oraz jej manifest `plugin.toml` w kodowaniu UTF-8. Poniższy manifest służy za przykład. Zachowaj identyfikator i wersję swojej wtyczki, wersję API, zależności oraz uprawnienia.

```toml
id = "hello"
version = "1.0.0"
api_version = "1.0"
```

## Numery wersji w katalogu wtyczek {#plugin-directory-versions}

Jeśli chcesz opublikować wydanie w katalogu wtyczek, wpisz `version = "1.2.3"` w pliku `plugin.toml` zamiast `version = "v1.2.3"`. Podczas porównywania wersji parser manifestu pomija początkowe `v`, ale schemat katalogu wymaga, aby wartość `approval.version` zaczynała się od cyfry.

Zatwierdzenie dotyczy konkretnego identyfikatora wtyczki, dokładnego zapisu wersji w manifeście (łącznie z ewentualnym przyrostkiem `+build`) i sumy kontrolnej SHA-256 archiwum `.calcite`. Jeśli w manifeście widnieje `v1.2.3`, popraw ten zapis przed spakowaniem wtyczki. Jeśli archiwum zostało już zatwierdzone, spakuj wtyczkę ponownie i prześlij ją do ponownego zatwierdzenia. Usunięcie `v` tylko z wpisu w katalogu nie wystarczy.

## Wpis w katalogu wtyczek {#directory-listing}

Aby opublikować wydanie w katalogu, dodaj też tabelę `[directory]` do pliku `plugin.toml`. Moduł ładujący wtyczki ją pomija. Katalog tworzy publiczny wpis wydania wyłącznie na podstawie tej tabeli i pozostałej zawartości archiwum. Nie uwzględnia danych przesłanych osobno. Jako dane twórcy podaje identyfikator twojego konta na GitHubie, twój login oraz nazwę z profilu w sklepie. Opublikowane wpisy zachowują nazwy z dnia publikacji. Jeśli zmienisz nazwę, nowa pojawi się tylko przy kolejnych wydaniach. Zmianę loginu sklep uwzględni dopiero po ponownym zalogowaniu.

```toml
[directory]
summary = "Set homes and go back to them"
category = "utility"
tags = ["homes", "teleport"]
homepage = "https://example.org/homes"
source = "https://example.org/homes/src"
issues = "https://example.org/homes/issues"
license = "MIT"
notes = "Homes can have names."
description_file = "assets/description.md"
commands = ["/home set <name>", "/home <name>"]
trailer = "https://example.org/homes/trailer"

[[directory.compatibility]]
mc_version = "26.4.1"
protocol = 779
calcite_version = "0.1.0"
players = "no_client_install"
```

- `summary` to wymagane pole z krótkim opisem wtyczki. Możesz użyć do 256 znaków.
- `category` to pole wymagane. Do wyboru masz `admin`, `chat`, `economy`, `gameplay`, `library`, `minigames`, `protection`, `utility`, `world` lub `other`.
- `tags` może zawierać do 5 różnych tagów. Każdy musi mieć od 1 do 24 znaków. Dozwolone są litery od `a` do `z`, cyfry od `0` do `9` oraz znak `-`.
- `homepage`, `source` i `issues` to adresy zaczynające się od `https://`, każdy o długości do 256 bajtów. Podaj nazwę domeny, np. `example.org`, i opcjonalnie ścieżkę. Pomiń port, nazwę użytkownika, zapytanie i fragment adresu.
- `license` określa licencję wydania w postaci wyrażenia SPDX o długości do 256 bajtów, np. `MIT` lub `Apache-2.0 OR MIT`. Jeśli przenosisz do Calcite istniejący projekt, jego oryginalną licencję nadal podajesz w polu `license_or_permission`.
- `notes` opisuje zmiany w tym wydaniu. Masz do dyspozycji 2000 znaków i możesz rozłożyć tekst na kilka wierszy.
- `description_file` wskazuje plik Markdown w katalogu `assets/` wewnątrz archiwum, np. `assets/description.md`. Jego treść pojawi się jako opis wtyczki na jej stronie w katalogu. Zapisz plik w kodowaniu UTF-8 i ogranicz tekst do 20 000 znaków. Poza tabulatorami i znakami końca wiersza obowiązują te same zasady co w pozostałych polach tekstowych. Katalog sprawdza plik przy przesyłaniu i wyświetla jego treść obok wpisu. Opis nie jest częścią podpisanego wpisu.
- `translations_file` wskazuje opcjonalny plik JSON w kodowaniu UTF-8 w katalogu `assets/`, np. `assets/translations.json`. W Creator Studio możesz go wyeksportować razem z tabelą wpisu. Użyj kodów języków `en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de` lub `pl`, np. `{"es":{"summary":"Guarda tus hogares"}}`. Dla każdego języka możesz niezależnie podać nazwę (`name`), krótkie podsumowanie (`summary`) i opis w formacie Markdown (`description`). Jeśli w danym języku brakuje pola, pojawi się domyślny tekst wpisu, o ile jest w języku czytelnika. W przeciwnym razie pojawi się angielski tekst z `en`, a gdy go nie ma, tekst domyślny. Przeglądarka z wbudowanym tłumaczem, na przykład Chrome lub Edge na komputerze, może przetłumaczyć podsumowania, opisy i informacje o wydaniu, które nie są w języku czytelnika. Twoje własne tłumaczenie zawsze ma pierwszeństwo. Tłumaczenia przechodzą kontrolę i ocenę razem z pakietem. Katalog udostępnia je osobno, poza podpisanym wpisem.
- `commands` zawiera przykłady użycia poleceń wtyczki, które pojawią się na jej stronie w katalogu. Możesz podać do 16 różnych przykładów po maksymalnie 128 znaków. Każdy musi zaczynać się od `/` i nazwy polecenia, np. `/home set <name>`.
- `trailer` to adres zaczynający się od `https://` i zawierający ścieżkę do strony z filmem prezentującym wtyczkę. Obowiązują te same zasady co dla `homepage`. Na stronie w katalogu pojawi się odnośnik do filmu, bez odtwarzacza. Podobnie jak opis, pola `commands` i `trailer` pozostają poza podpisanym wpisem.
- Dodaj co najmniej jedną tabelę `[[directory.compatibility]]`. W każdej podaj obsługiwaną wersję gry Minecraft i numer protokołu oraz wersję Calcite, na której działa wydanie. Jeśli w pliku `plugin.toml` podano `mc_version` lub `protocol`, każdy wiersz musi być zgodny z tymi wartościami. W polu `players` wpisz `no_client_install` lub dodaj tabelę `[directory.compatibility.players]` z danymi moda, który gracze muszą zainstalować. Wypełnij w niej pola `mod`, `mod_version`, `loader` i `loader_version`. Możesz też dodać tabelę `dependencies` z nazwami i wersjami modów. Katalog uzupełnia każdy wiersz o wymagane zależności z sekcji `[dependencies]`.

Jeśli przenosisz moda do Calcite, dodaj tabelę `[directory.port]` z polami `upstream`, `project_page` (adres strony zaczynający się od `https://` i zawierający ścieżkę, bez bezpośredniego odnośnika do pobrania pliku `.jar` lub `.zip`), `authors`, `maintainers` i `license_or_permission`. W każdym wierszu zgodności podaj `players`.

Teksty w tabeli oraz pole `name` w manifeście nie mogą zawierać znaków sterujących, niewidocznych ani zmieniających kierunek pisma. W tabeli pomiń dane wydawcy, status przeniesienia moda, sposób zgłoszenia, odznaki i multimedia. Katalog ustala wydawcę na podstawie konta, z którego przesłano wydanie, a pozostałe informacje uzupełnia sam.

## Tworzenie i sprawdzanie archiwum {#create-and-inspect-the-archive}

W nowym katalogu `package/` rozmieść pliki tak, jak mają się znaleźć w archiwum. Następnie uruchom Calcite z opcją `--pack-plugin`. Calcite zapisze plik `package.calcite` obok katalogu i zakończy działanie. Jeśli polecenie `mkdir` się nie powiedzie, przerwij pracę i wybierz nowy katalog.

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
path/to/calcite --pack-plugin package &&
unzip -Z1 package.calcite
```

W wyniku powinny pojawić się dokładnie te dwie ścieżki, bez przedrostka `package/`.

```text
plugin.toml
native/linux-x64.so
```

## Wybór platformy docelowej {#choose-the-target}

Calcite szuka biblioteki pod ścieżką odpowiadającą systemowi operacyjnemu i architekturze procesora serwera. Jeśli pakiet ma obsługiwać kilka platform, przed spakowaniem skopiuj osobno skompilowaną wersję dla każdej z nich do odpowiedniego miejsca w `package/native/`. Zmiana nazwy biblioteki nie zmienia jej platformy docelowej.

| OS | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## Dozwolona struktura archiwum i nazwy plików {#accepted-form-and-names}

Opcja `--pack-plugin` służy do pakowania plików `plugin.toml`, `plugin.wasm` i `pack.mcmeta` oraz katalogów `native/`, `src/`, `data/` i `assets/`. Calcite pomija nazwy zaczynające się od `.`, takie jak `.gitkeep`, `.DS_Store` i `.git/`. Jeśli wśród pozostałych plików napotka dowiązanie lub inny plik specjalny, przerwie pakowanie. To samo stanie się, jeśli katalog `native/` zawiera pliki inne niż umieszczone bezpośrednio w nim biblioteki `.so`, `.dll` lub `.dylib` albo jeśli plik `plugin.toml` ma kodowanie inne niż UTF-8. Nie zmieniaj zawartości katalogu do końca pakowania. Jeśli w tym czasie ktoś zastąpi plik dowiązaniem, do archiwum może trafić plik, na który ono wskazuje.

Calcite załaduje pakiet tylko wtedy, gdy wszystkie ścieżki w archiwum spełniają poniższe warunki.

- Każdy element ścieżki oddzielony znakiem `/` może zawierać wyłącznie litery ASCII, cyfry oraz znaki `.`, `_` i `-`. Nie może zaczynać się ani kończyć znakiem `.`.
- Żaden element ścieżki nie może mieć nazwy zarezerwowanej w systemie Windows dla urządzeń (`CON`, `PRN`, `AUX`, `NUL`, od `COM0` do `COM9` i od `LPT0` do `LPT9`). Dotyczy to również nazw z rozszerzeniem.
- Pojedynczy element może mieć do 100 bajtów, a cała ścieżka do 200 bajtów.
- Ścieżki ani nazwy katalogów nie mogą różnić się wyłącznie wielkością liter. Nazwa pliku nie może pokrywać się z nazwą katalogu nawet po pominięciu wielkości liter.

Katalog wtyczek przyjmuje wyłącznie archiwa w formacie tworzonym przez `--pack-plugin`. Odrzuca archiwa utworzone innymi narzędziami do pakowania plików ZIP, nawet jeśli zawierają te same pliki. Katalog ogranicza długość pola `version` w pliku `plugin.toml` do 128 bajtów. Archiwum może zawierać do 8192 plików i zajmować łącznie do 128 MiB (134 217 728 bajtów) zarówno przed rozpakowaniem, jak i po nim. Pliki `plugin.toml` i `pack.mcmeta` mogą mieć najwyżej po 16 KiB (16 384 bajty). Samo narzędzie `--pack-plugin` pozwala spakować do 65 534 plików o rozmiarze do 128 MiB (134 217 728 bajtów) każdy. Dla plików `plugin.toml` i `pack.mcmeta` limit wynosi po 1 MiB (1 048 576 bajtów), a dla całego pakietu 512 MiB zarówno przed rozpakowaniem, jak i po nim. Narzędzie wyświetla osobne ostrzeżenie o każdym przekroczonym limicie katalogu wtyczek.

## Instalacja i sprawdzanie ustawień zaufania {#install-and-check-trust}

Wtyczkę ze sklepu zainstalujesz poleceniem `/plugin install` (zobacz [Instalowanie wtyczek](../guide/installing-plugins.md)). Aby przetestować własny pakiet, zatrzymaj serwer i skopiuj tylko plik `package.calcite` do katalogu serwera pod nazwą `plugins/hello.calcite`. Nie rozpakowuj go. Osobne biblioteki, katalogi z kodem źródłowym i starsze pakiety o tym samym identyfikatorze trzymaj poza katalogiem `plugins/`, aby serwer nie wykrył tej samej wtyczki kilka razy.

Uruchom serwer. Jeśli pakietu nie ma na liście zaufanych wtyczek, serwer domyślnie uruchamia `plugin.wasm`, a gdy tego pliku brakuje, korzysta z biblioteki natywnej. Przy ustawieniu `require-trusted-plugins=true` dodaj identyfikator z manifestu do `trusted-plugins`, aby zezwolić na uruchomienie biblioteki natywnej, lub wybierz wersję WASM za pomocą `wasm-plugins`. Ustawienie `trusted-source-plugins` zezwala wyłącznie na lokalną kompilację kodu źródłowego z opcją `--safe-only`. Zobacz [calcite.properties](../guide/configuration.md#plugins).

Kod natywny działa bez izolacji i może się uruchomić już w chwili otwarcia biblioteki. Domyślnie wtyczka otrzymuje uprawnienia, o które prosi, z wyjątkiem `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` i uprawnień wymienionych w sekcji `deny` w pliku `plugins/capabilities.toml`. Przy ustawieniu `require-trusted-plugins=true` wpis na liście `trusted-plugins` zapewnia wszystkie żądane uprawnienia z wyjątkiem `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player` i `protect_mining`. Zaufanie obejmuje wszystkie pliki z danym identyfikatorem wtyczki. Przed instalacją sprawdź każdy natywny plik binarny, również przy wymianie pliku na nowy.

## Rangi graczy {#player-ranks}

Wtyczki natywne i WASM mogą korzystać ze zdarzenia `player_join` lub globalnego zdarzenia `tick_start`. Przed rozpoczęciem ticka serwer wprowadza po kolei zmiany z pomyślnie zakończonych wywołań zwrotnych. Użyj uchwytu gracza ze zdarzenia lub z `server_players`. Nadpisaną wartość może przywrócić tylko ta wtyczka, która zmieniła ją jako ostatnia.

- Poproś o uprawnienie `virtual`, aby użyć `player_set_prefix(player, "[Mod] ")`. Prefiks pojawi się przy nazwie nadawcy podpisanej wiadomości na czacie, przy nazwie gracza na liście pod klawiszem Tab oraz jako osobna etykieta nad nazwą gracza. Podpisana treść wiadomości i zasady drużyny pozostaną bez zmian. Aby usunąć prefiks, przekaż `""`. Funkcja `player_set_suffix(player, " *")` działa tak samo za nazwą, a na etykiecie sufiks następuje po prefiksie.
- Aby tworzyć trwałe drużyny, poproś o uprawnienie `world_write`. Wywołaj kolejno `team_create("blue")`, `team_format("blue", 9, "[B] ", "!")` i `player_set_team(player, "blue")`, aby utworzyć drużynę, ustawić jej formatowanie i przypisać do niej gracza. Gracz opuści przy tym poprzednią drużynę. Aby wypisać gracza z drużyny, przekaż `""`. Wywołanie `team_remove("blue")` usuwa drużynę. Kolory mają numery od 0 do 15. Wartość -1 przywraca domyślny kolor.
- Poproś o uprawnienie `session_op`, aby użyć `player_set_op_level`. Samo `player_admin` nie wystarczy. Przy ustawieniu `require-trusted-plugins=true` wtyczka o nazwie `ranks` potrzebuje też wpisu `grant = ["session_op"]` w sekcji `[plugins.ranks]` pliku `plugins/capabilities.toml`. Wywołanie `player_set_op_level(player, 0)` tymczasowo odbiera uprawnienia operatora. Poziomy od 1 do 4 pozwalają graczowi wykonywać polecenia, również takie, które wprowadzają trwałe zmiany. Po wywołaniu `player_clear_op_level(player)`, rozłączeniu gracza lub usunięciu wtyczki z pamięci serwer przywraca bieżący poziom z pliku `ops.json`. Tymczasowego poziomu nigdy nie zapisuje.

## Publikowanie przez MCP {#publish-through-mcp}

[API sklepu z wtyczkami](store-api.md) pokazuje, jak podłączyć agenta, publikować z GitHub Actions i odczytywać sklep.

Zaloguj się na swoje konto w katalogu wtyczek i wygeneruj klucz twórcy. Klient HTTP przesyła go jako token typu Bearer w żądaniu `POST /mcp`. Jeśli korzystasz ze standardowego wejścia i wyjścia (stdio), skompiluj agenta poleceniem `calx build src/directory/agent.calx -o build/directory-agent`. Podaj agentowi pełny adres URL usługi MCP oraz bezwzględne ścieżki do pliku z kluczem i do osobnego, zaufanego katalogu z pakietami. Używaj HTTPS do wszystkich połączeń poza połączeniami przez lokalny interfejs zwrotny.

Utwórz prywatną wersję roboczą za pomocą `create_project`. Przed edycją lub przesłaniem pliku odczytaj bieżącą rewizję za pomocą `get_project`. Aby przesłać archiwum zakodowane w Base64, użyj `upload_release`. W trybie stdio możesz też użyć `upload_file` i podać samą nazwę pliku `.calcite` bez ścieżki. Przez MCP można przesłać archiwum o rozmiarze do 50 MiB (52 428 800 bajtów). Większe archiwa prześlij w Creator Studio. Wersja robocza nie rezerwuje identyfikatora wtyczki ani nie zmienia podpisanego wpisu w katalogu.

Za pomocą `update_project` zmienisz nazwę, krótkie podsumowanie, opis w formacie Markdown, kategorię, tagi, odnośniki i tłumaczenia wpisu (`en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl`). Dopóki żadne wydanie nie zostanie zatwierdzone, możesz też zmienić `kind` z `plugin` na `port` lub odwrotnie. Funkcja `delete_project` usuwa szkic i wycofuje przesłane wydania projektu, które są w trakcie weryfikacji. Po zatwierdzeniu któregoś wydania usuwa tylko szkic. Funkcja `withdraw_release` wycofuje jedno wydanie w trakcie weryfikacji, wskazane przez `sha256`, i możesz potem przesłać to samo archiwum ponownie. Jego wpis pozostaje jako szkic, jeśli nie masz innego i żadne wydanie nie jest zatwierdzone. W Studiu twórcy służą do tego przycisk **Wycofaj z weryfikacji** obok wydania oraz, dopóki żadne wydanie nie jest zatwierdzone, **Usuń projekt**. Funkcja `take_out_of_store` zabiera ze sklepu opublikowane wydanie wskazane przez `sha256`, a bez tej wartości całą wtyczkę, razem z twoimi wydaniami w trakcie weryfikacji. Dopóki `confirm` nie ma wartości `true`, niczego nie zmienia i tylko informuje, które wersje zabierze, które wtyczki ich wymagają i którą wersję sklep będzie potem oferować. W Studiu twórcy użyj przycisku **Zabierz ze sklepu** obok wydania lub u góry projektu. Serwery, które mają wtyczkę, mogą nadal z niej korzystać. Tej operacji nie można cofnąć ani użyć tego samego numeru wersji dla innego archiwum, ale możesz później opublikować wyższą wersję. Typ i kategoria wydania pochodzą z archiwum, więc po ich zmianie prześlij archiwum z nowym plikiem `plugin.toml`. Funkcje `list_releases`, `get_release` i `list_events` pokazują stan weryfikacji i uwagi recenzentów. Tylko administrator sklepu może zatwierdzić lub opublikować wydanie.

Po zatwierdzeniu pierwszego wydania użyj `list_media`, aby sprawdzić skróty kryptograficzne plików multimedialnych i stan ich weryfikacji. Aby przesłać ikonę (`icon`), obraz do galerii (`gallery`) lub zwiastun (`trailer`), użyj `upload_media`. W polu `url` podaj jeden bezpośredni, publicznie dostępny adres HTTPS bez przekierowań. Możesz też podać zakodowaną zawartość pliku jako ciąg znaków w polu `base64`. Obrazy w galerii wymagają tekstu alternatywnego w polu `alt`. Multimedia również podlegają weryfikacji. Wydania i multimedia przesyłane z kont zweryfikowanych przez administratora sklepu są automatycznie zatwierdzane i publikowane już podczas przesyłania. Przy powiększaniu grafik pikselowych w formacie PNG sklep używa wyłącznie całkowitych współczynników skali. Dzięki temu grafiki zachowują ostrość. Nowa ikona lub zwiastun zastępuje poprzednią wersję po zatwierdzeniu. Aby wymienić obraz w galerii, prześlij nowy, a następnie usuń stary za pomocą `delete_media`. Jeśli galeria jest pełna, najpierw usuń jeden obraz. Aby ustalić kolejność obrazów, przekaż ich skróty do `order_media`. Kadr banera ustaw za pomocą `focus_media`.
