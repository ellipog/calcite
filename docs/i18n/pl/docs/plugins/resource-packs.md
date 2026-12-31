---
title: Paczki zasobów
description: Jak opublikować paczki zasobów z poziomu wtyczki i przekazać każdemu graczowi adres do ich pobrania.
---

# Paczki zasobów

Wtyczka może publikować paczki zasobów w trakcie pracy serwera. Gracze pobierają je przez ten sam port, przez który łączą się z grą. Dzięki temu ani wtyczka, ani właściciel serwera nie muszą uruchamiać serwera WWW. Zanim skorzystasz z tej funkcji, sprawdź jej dostępność za pomocą `has_feature(FEATURE_RESOURCE_PACKS)`.

Poniższa wtyczka przy starcie serwera publikuje zawartość folderu jako paczkę zasobów i podaje graczowi adres do jej pobrania.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_WARN, RegionCtx}
import calcite.attrs.{command, io, on, plugin}
import calcite.kit.{Event, IoResult, PackSource, Source, Text, log, publish_pack}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    started: Started
    published: Published
    textures: Textures
}

@on("server_started")
pub fn started(ctx: GlobalCtx, _e: Event) ! AbiError {
    _ = try publish_pack(ctx, String("lobby"), PackSource.Folder(String("textures")), Published.callback())
}

@io
pub fn published(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if not r.ok { try log(ctx, LOG_LEVEL_WARN, "{r.pack_name}: {r.error}") }
}

@command("textures")
pub fn textures(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can download the pack.")
    let url = try ctx.resource_pack_url(try ctx.player_connection(p), String("lobby"))
    return Text.plain("Download: {url}")
}
```

Umieść paczkę w folderze `plugins/lobby/files/textures/`. Plik `pack.mcmeta` musi się znajdować bezpośrednio w tym folderze. Przykładowa wtyczka wymaga uprawnień `commands` i `events`. Do samej publikacji nie potrzeba żadnych uprawnień.

[Przykładowa wtyczka z linkami do paczek](../../../../../plugins/samples/packlink/packlink.calx) publikuje kilka paczek i wyświetla graczowi klikalny link do każdej z nich.

## Publikowanie paczek {#publishing}

Funkcja `kit.publish_pack(ctx, name, source, callback)` upraszcza wywołanie `resource_pack_publish`. Możesz jej używać w globalnych i regionalnych funkcjach zwrotnych. Wybierz jedno z poniższych źródeł.

| Źródło | Zawartość paczki |
| --- | --- |
| `PackSource.File(path)` | Gotowy plik ZIP w katalogu `plugins/<id>/files/`. Calcite udostępnia go bez zmian. |
| `PackSource.Folder(path)` | Folder w tym samym katalogu. Calcite tworzy z niego archiwum ZIP, pomijając pliki i foldery, których nazwy zaczynają się od kropki. |
| `PackSource.Zip(bytes)` | Gotowe archiwum ZIP, które wtyczka przechowuje w pamięci. |
| `PackSource.Files(files)` | Pliki w pamięci wtyczki. Dla każdego pliku podajesz ścieżkę w paczce i zawartość w bajtach. Calcite tworzy z nich archiwum ZIP. |
| `PackSource.Bundle(path)` | Gotowe archiwum ZIP dołączone do wtyczki: `PackSource.Bundle(String("lobby.zip"))` to `assets/lobby.zip` w jej pliku `.calcite`. Umieść je bezpośrednio w `assets/`: zawartość podfolderów jest proponowana wszystkim graczom. Wymaga Calcite 1.2. |

Calcite przygotowuje paczkę poza tickiem. Gdy paczka jest już dostępna, wywołuje funkcję zwrotną [`@io`](async-io.md). Pole `r.pack` zawiera wtedy sumę kontrolną SHA-1 paczki, jej rozmiar i ścieżkę, którą kończy się adres pobierania. Jeśli publikacja się nie powiedzie, `r.ok` ma wartość fałsz, a `r.error` podaje przyczynę. W obu przypadkach `r.pack_name` zawiera nazwę paczki.

- Nazwa obowiązuje w obrębie wtyczki. Musi mieć od 1 do 64 znaków. Dozwolone są litery od `a` do `z`, cyfry od `0` do `9` oraz znaki `_`, `-` i `.`. Dwie wtyczki mogą używać tej samej nazwy.
- Przy ponownej publikacji pod tą samą nazwą nowa wersja zastępuje poprzednią, gdy tylko jest gotowa. Jeśli publikacja się nie powiedzie, poprzednia wersja pozostanie dostępna.
- Jedna paczka może mieć do 250 MiB (128 MiB z własnego katalogu `assets/` wtyczki). Wtyczka może udostępniać do 128 paczek o łącznym rozmiarze do 1 GiB.
- Przeglądarka zapisuje paczkę jako `<name>.zip`. Aby wybrać inną nazwę pliku, podaj `file_name`.
- Paczki pozostają dostępne po przeładowaniu wtyczki i restarcie serwera na gorąco. Po zwykłym uruchomieniu serwera opublikuj je ponownie.

Calcite udostępnia własną kopię paczki, więc po publikacji wtyczka może zmienić lub usunąć pliki źródłowe. Kopie trafiają do katalogu `cache/plugins/packs/`. Calcite usuwa kopię po zastąpieniu lub wycofaniu paczki albo po wyładowaniu wtyczki. Przy zatrzymaniu serwera usuwa wszystkie kopie. Po usunięciu wtyczki nie pozostaje żadna kopia jej paczek.

Funkcja `kit.packs(ctx)` zwraca listę paczek, które wtyczka obecnie udostępnia (`resource_pack_list`). Aby wycofać paczkę, wywołaj `ctx.resource_pack_withdraw(name)`. Podaj pustą nazwę, aby wycofać wszystkie paczki. Rozpoczęte pobieranie dobiegnie końca. Gracze, którzy już wczytali paczkę, zachowają ją.

## Adres pobierania {#the-address}

Funkcja `ctx.resource_pack_url(connection, name)` zwraca adres pobierania dla konkretnego gracza, na przykład `http://play.example.org:25565/<sha1>.zip`. Adres zawiera host i port podane przez gracza przy dołączaniu do gry, bo wiadomo, że gracz może się w ten sposób połączyć z serwerem. Pobieraj adres osobno dla każdego gracza i nie zapisuj go na później. Funkcja działa w regionalnych, globalnych i sieciowych funkcjach zwrotnych oraz w wywołaniu `frame` [translatora protokołu](raw-packets.md#protocol-translation-and-connection-state).

Jeśli właściciel serwera ustawił `plugin-resource-pack-url`, każdy adres zaczyna się od podanej tam wartości.

| Błąd | Przyczyna |
| --- | --- |
| `not_found` | Wtyczka nie ma paczki o tej nazwie lub paczka nie jest jeszcze dostępna. |
| `denied` | Nie można ustalić adresu. Serwer korzysta z przekazywania połączeń przez Velocity albo klient podał host, który nie jest zwykłą nazwą hosta ani adresem IP. Właściciel serwera musi ustawić `plugin-resource-pack-url`. |

Adres zawiera sumę kontrolną SHA-1 paczki. Po zmianie paczka otrzymuje nowy adres, więc klient nie pomyli starej kopii z nową. Na żądanie HTTP z nagłówkiem `Range` Calcite zwraca wskazany fragment paczki. Adres jest jawny. Każdy, kto go zna, może pobrać paczkę, więc pomiń wszystko, czego gracze nie powinni widzieć.

Calcite nie proponuje automatycznie pobrania tak opublikowanej paczki. Wtyczka decyduje, komu i w jaki sposób przekazać adres.

## Jedna paczka dla wszystkich graczy {#a-pack-for-every-player}

Jeśli paczka ma trafić do wszystkich graczy, nie musisz w tym celu pisać kodu wtyczki. Umieść pliki w folderze `assets/` wtyczki. Jak w każdej paczce zasobów, użyj podfolderu odpowiadającego przestrzeni nazw, na przykład `assets/lobby/textures/item/wand.png`. Pomiń plik `pack.mcmeta`. Calcite łączy zawartość folderów `assets/` wszystkich wtyczek w jedną paczkę i proponuje jej pobranie każdemu graczowi, który dołącza do gry. Gracz może odmówić. Do paczki nie trafiają pliki umieszczone bezpośrednio w `assets/` ani pliki wskazane przez `description_file` i `translations_file` na potrzeby [katalogu wtyczek](packaging.md).

Właściciel serwera może wyłączyć tę paczkę lub udostępniać paczki pod innym adresem. Szczegóły znajdziesz w sekcji [Paczki zasobów wtyczek](../guide/configuration.md#plugin-resource-packs).

Zobacz też [opis funkcji API do obsługi paczek zasobów](api/resource_pack.md).
