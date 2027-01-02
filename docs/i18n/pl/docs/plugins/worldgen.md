---
title: Generowanie świata
description: Jak generować wymiar za pomocą wtyczki, od samego terenu po kompletny generator.
---

# Generowanie świata

Dostawca `"worldgen"` generuje teren w danym wymiarze. Dla każdego chunka serwer wywołuje go raz na etap generowania. Wywołania odbywają się w wątkach roboczych obsługujących chunki. Wtyczka odczytuje i zapisuje chunk sekcja po sekcji. Każda sekcja ma wymiary 16 × 16 × 16 bloków.

```calx
import calcite.{AbiError, WorldgenCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "slab")
pub struct Slab {
    terrain: Terrain
}

// Vanilla's runtime block-state ID for stone.
const STONE: u32 = 1

// The overworld is solid stone up to Y 0 and air above.
@override("worldgen", target: "minecraft:overworld", replace: true)
pub fn terrain(ctx: WorldgenCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    for y in stage.min_y / 16..0 {
        var section = try ctx.worldgen_section_read(y)
        for i in 0usize..4096 { section.states[i] = STONE }
        try ctx.worldgen_section_write(y, section)
    }
    return []
}
```

Zasady rejestracji opisano w rozdziale [Dostawcy](providers.md). Wtyczka potrzebuje uprawnienia `providers`. Jako cel podaj identyfikator wymiaru, np. `minecraft:overworld`, lub `*` dla wszystkich wymiarów. Ustaw też `replace: true`, chyba że rejestrujesz warstwę pośrednią dla wybranych etapów. W każdym wymiarze wygrywa dostawca o najwyższym priorytecie. Operator może na stałe wskazać dostawcę w pliku `plugins/overrides.toml`. Jeśli pominiesz `stages:`, rejestracja obejmie tylko etap `terrain`, który ustawia stany bloków. Nie można wtedy użyć warstwy pośredniej.

Maska bitowa `stages:` określa, które etapy obejmuje rejestracja. Użyj `1 << stage` dla każdego etapu [`WorldgenStage`](api/types.md#worldgenstage), 128 dla wyznaczania punktu odrodzenia, 256 dla wyszukiwania struktur, 4096 dla wyszukiwania biomów i 1024 dla wysokości bazowych. Maska `stages: 36` obejmuje etapy `terrain` i `features`. Aby dodać warstwę pośrednią do etapów generowania chunka, pomiń `replace: true`. Gdy podasz `stages:`, atrybut `@override` rejestruje dostawcę za pomocą `worldgen_claim` zamiast `provider_claim`. Funkcja `worldgen_claim` zwraca `bad_argument`, jeśli maska jest pusta, zawiera nieznany bit lub cel nie jest ani `*`, ani identyfikatorem z przestrzenią nazw. Jeśli wtyczka zarejestrowała już któryś z tych etapów dla tego samego celu, funkcja zwraca `conflict`, a po wczytaniu wtyczki zwraca `wrong_phase`.

**`complete` (1.132)**. Tylko `--render-generator` i `--check-generator` z jedną wtyczką udostępniają ten etap. Na serwerze jest niedostępny. Tworzy niezależny chunk z powietrza, wraz z biomami i elementami terenu. Calcite oblicza mapy wysokości. Narzędzia pomijają początkowe pojawianie się mobów z gry podstawowej i porównują byty przekazane przez generator. `complete` wymaga `complete_worldgen`, trybu zastępowania, konkretnego wymiaru i maski 512 bez innych bitów. Zgłoszenia innych etapów chunka dla tego wymiaru, w tym z `*`, oraz typów elementów terenu powodują `conflict`. Miejsce odradzania (128) i wyszukiwanie struktur (256) można zgłosić obok, każde osobnym zgłoszeniem.

`@override("worldgen", target: "minecraft:overworld", replace: true, stages: 512)`

Na działającym serwerze to zgłoszenie kończy się błędem `unsupported` i wtyczka się nie wczytuje, więc używaj go we wtyczce przeznaczonej dla narzędzi. Aby podejrzeć wtyczkę, którą publikujesz, zarejestruj ją ręcznie jak w sekcji [Kiedy działa](#when-it-runs): zgłoś 512, gdy `has_feature(FEATURE_COMPLETE_WORLDGEN)` jest prawdą, a w przeciwnym razie swoje zwykłe etapy.

Dla pominiętych sekcji powietrza zwróć `calcite.complete_chunk.biome_plane(columns)` z 16 zarejestrowanymi identyfikatorami biomów w kolejności `4 * quart_z + quart_x`. Zapisane sekcje używają własnych 64 identyfikatorów. Błąd lub nieprawidłowe dane odrzucają wszystkie zapisy. Wynik musi być niezależny od kolejności i ponowień. Nigdy nie zapisuj poza granicami chunka. Cały chunk ma budżet czasu jednego etapu, domyślnie 500 ms.

## Kiedy serwer wywołuje dostawcę {#when-it-runs}

Biblioteki natywne mogą generować teren niezależnie od tego, czy skompilujesz je samodzielnie, czy zrobi to serwer. Gotowa biblioteka wymaga tego samego co każda inna: przy `require-trusted-plugins=true` jej identyfikator musi być w `trusted-plugins`. Aby serwer skompilował ją z kodu źródłowego, ustaw `compile-source-plugins=true` i dodaj identyfikator do `trusted-source-plugins`. Dostawca WASM nie wymaga żadnego z tych ustawień. W Calcite 1.0 i 1.1 gotowa biblioteka natywna nie może generować terenu. Nagrania zawierają zatwierdzone wyniki generowania terenu. Podczas odtwarzania serwer odczytuje je bez wywoływania dostawcy.

Jeśli generowanie świata przez wtyczki jest niedostępne, `provider_claim` zwraca `unsupported` i serwer nie wczytuje wtyczki. Atrybut `@override` zawsze próbuje zarejestrować dostawcę podczas wczytywania wtyczki, niezależnie od dostępności tej funkcji. Jeśli dostawca ma być opcjonalny, zarejestruj go osobno. Możesz umieścić go w oddzielnej wtyczce albo samodzielnie zaimplementować `Part` w tej samej wtyczce. W drugim przypadku metoda `part_target` powinna wywoływać `part_target` wygenerowanego dostawcy tylko wtedy, gdy `has_feature(FEATURE_WORLDGEN)` zwraca prawdę. Przekazuj też dostawcy wywołania `part_call`.

Warstwa pośrednia na etapie `initial_mobs` może zezwolić na domyślne pojawianie się mobów lub je zablokować, a także dodawać byty za pomocą `worldgen_add_entity`. Nie może odczytywać ani zmieniać mobów wygenerowanych przez samą grę. Gra nadal generuje moby po obliczeniu oświetlenia. Byty dodane przez dostawcę otrzymują identyfikatory i ziarna na zwykłych zasadach. Podczas odtwarzania serwer odczytuje z nagrania decyzję o generowaniu mobów i dane bytów.

W masce etapów reguły kształtowania powierzchni i drążenie terenu tworzą jeden etap `surface_and_carvers`, dopóki żadna wtyczka nie zarejestruje etapu `carvers`. Wtedy `surface_and_carvers` stosuje tylko reguły powierzchni, a `carvers` działa po nim. Jeśli warstwa pośrednia tylko przekazuje wywołanie domyślnemu generatorowi, wynikowy chunk musi być identyczny z tym, który wygenerowałaby sama gra.

Światy superpłaskie i debugowania też przechodzą przez te etapy. Warstwa pośrednia etapu `terrain` dostaje tam płaskie warstwy, a w świecie debugowania powietrze, natomiast `surface_and_carvers` samej gry niczego nie zmienia.

Wyznaczanie punktu odrodzenia, wyszukiwanie struktur i biomów oraz wysokości bazowe można tylko zastąpić. Jeśli maska warstwy pośredniej obejmuje którąkolwiek z tych operacji, rejestracja kończy się błędem `bad_argument`.

Jeśli zastępujesz etap `structure_starts`, zwróć przez `invocation_output` listę NBT z danymi początkowymi struktur w formacie zapisu świata. Jeśli choć jeden wpis jest nieprawidłowy, serwer odrzuca cały wynik i wyświetla ostrzeżenie. Używa domyślnego generatora tylko na wyraźne żądanie. Podczas odtwarzania serwer korzysta z nagranego wyniku bez wywoływania dostawcy. Przy ponownym wczytaniu świata odczytuje zapisane dane początkowe bez zmian.

Aby usunąć wybrane wpisy początkowe przed rozmieszczeniem struktur, użyj `stages: 1` i obejmij funkcją tylko ten etap. W przykładzie `Prune.call_next` pobiera wpisy z następnej warstwy, po czym filtr zachowuje wszystkie struktury oprócz opuszczonych kopalń. Wpis opisuje plan dla tego chunka. Nie potwierdza, że umieszczono już jakiekolwiek bloki.

`/locate`, mapy odkrywcy, oczy Endera i delfiny ignorują ten filtr. Mogą wskazać początek struktury, która nigdy nie zostanie wygenerowana.

```calx
import calcite.{AbiError, STATUS_BUDGET_EXCEEDED, WorldgenCtx}
import calcite.attrs.{override, plugin}
import calcite.structure_filter.{StructureFilter}

@plugin(id: "cutstarts", api: "1.98")
pub struct Cutstarts {
    prune: Prune
}

@override("worldgen", target: "minecraft:overworld", stages: 1)
pub fn prune(ctx: WorldgenCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    let data = try Prune.call_next(ctx, op, input)
    let starts = match StructureFilter.read(stage, data.copy()) {
        ok(value) => value,
        err(e) => {
            if e.code == STATUS_BUDGET_EXCEEDED { return data }
            fail e
        },
    }
    return starts.retain(|start| start.structure != "minecraft:mineshaft")
}
```

`StructureFilter.read` oczekuje samodzielnych danych NBT z identyfikatorami zawierającymi przestrzeń nazw, współrzędnymi bieżącego chunka i niepustą listą części. Tablica `BB` każdej części musi zawierać sześć całkowitych współrzędnych we właściwej kolejności. Filtr odrzuca błędne lub powtarzające się wpisy, zagnieżdżenia przekraczające 64 poziomy kontenerów oraz dane większe niż 2 MiB po zakodowaniu lub według obliczeń serwera dla NBT. Serwer nadal sprawdza odwołania do rejestrów i szablonów.

Jeśli rozmiar po zakodowaniu lub rozmiar danych NBT obliczony przez serwer przekracza 2 MiB, SDK zwraca `STATUS_BUDGET_EXCEEDED`. Ten sam kod oznacza też przekroczenie limitu 64 poziomów zagnieżdżenia kontenerów. W tym przykładzie filtr pomija wtedy cały chunk i zwraca bez zmian bajty z następnej warstwy. Wszystkie wpisy początkowe zostają zachowane, a generowanie trwa dalej. Pozostałe błędy nadal powodują niepowodzenie wywołania dostawcy.

Za pomocą `len` i `get` odczytasz identyfikator struktury, współrzędne chunka, liczbę odwołań i części wraz z ich identyfikatorami i granicami obejmującymi oba końce. `retain` zachowuje kolejność i wszystkie bajty pozostawionych wpisów, w tym nieznane pola. Gdy zachowasz wszystko, otrzymasz oryginalne bajty. Gdy usuniesz wszystko, otrzymasz zakodowaną pustą listę. Pusty bufor bajtów spowodowałby ponowne użycie wyniku następnej warstwy.

Kilka wątków roboczych wywołuje dostawcę jednocześnie, więc nie może on przechowywać stanu między wywołaniami. Do wygenerowania chunka wystarczą dane etapu, ziarno i sekcje samego chunka. Jeśli wywołanie się nie powiedzie lub wystąpi błąd wykonania, serwer wlicza to wywołanie do limitu awarii wtyczki. Takiego chunka nie wysyła ani nie zapisuje, tylko prosi o niego ponownie. Dotyczy to też sytuacji, w której dostawca opakowujący ignoruje nieudane wywołanie pod sobą.

Gdy serwer wyłączy wtyczkę, w wymiarach, które generuje, nie powstają nowe chunki, dopóki serwer nie uruchomi się ponownie z działającą wtyczką. Nie zastępuje jej ani następny zarejestrowany dostawca, ani domyślny generator gry, bo ich chunki nie pasowałyby do reszty świata. Zapisane już chunki nadal się wczytują.

Świat zapisuje w pliku `data/calcite/generators.dat` w swoim folderze, które wtyczki generują każdy z jego wymiarów, w jakich wersjach i w jakiej kolejności. Serwer zapisuje ten plik przed zapisaniem pierwszego chunka i porównuje go przy każdym uruchomieniu. Wtyczka nowa dla świata zostaje dodana. Jeśli miałaby zastąpić taką, która wygenerowała już część świata, dalej działa stara, bez względu na priorytety. Świat, w którym nie generuje żadna wtyczka, nie ma takiego pliku.

Serwer nie uruchomi się, jeśli nowe chunki mogłyby nie pasować do zapisanych: gdy wtyczki z pliku brakuje, generuje mniej niż wcześniej, działa w innej kolejności lub ma wersję, która nie kontynuuje tej zapisanej, albo gdy `plugins/overrides.toml` wybiera inną. Dotyczy to też warstw pośrednich. Jeśli wtyczka otworzy taki świat podczas działania serwera, zamknięty pozostanie tylko ten świat.

Aby kontynuować z wtyczkami zainstalowanymi teraz, umieść pusty plik o nazwie `clear-generators` w folderze `data/calcite/` świata i uruchom serwer. Wyczyści on listę wszystkich wymiarów, usunie ten plik i zachowa starą listę obok nowej. Jest to potrzebne, aby zmienić generator, usunąć warstwę pośrednią albo uruchomić serwer z uszkodzoną listą, której kopii nie masz.

Jeśli nowa wersja tworzy z tego samego ziarna te same chunki, podaj w `plugin.toml`, które wersje kontynuuje:

```toml
[worldgen]
continues = ">=1.4, <2"
```

Bez tego światy wygenerowane przez starą wersję nie uruchomią się z nową, a `/plugin update` i `/update --plugins` pominą ją, jeśli jakiś świat w folderze serwera potrzebuje starej. Powrót do starszej wersji też liczy się jako zmiana: po `/plugin rollback` starsza wersja musi wymieniać nowszą albo trzeba wyczyścić listę.

Jeśli wtyczka ma ustawienia, które zmieniają jej chunki, niech świat je zachowa. Podczas wczytywania zaproponuj je przez `worldgen_config_offer(dimension, config)`, do 64 KiB we własnym formacie, dla każdego wymiaru, który wtyczka generuje, albo z `*` dla tych, których nie wymieniasz. W każdym wywołaniu generowania świata odczytaj je przez `worldgen_config()`. Świat zachowuje w tym samym pliku konfigurację, z którą wtyczka po raz pierwszy generuje wymiar. Łącznie dla wszystkich wymiarów i wtyczek zachowuje do 8 MiB, a świat otwierany podczas pracy serwera pozostaje zamknięty, jeśli jego konfiguracja przekroczyłaby ten limit.

Jeśli ktoś później zmieni ustawienia wtyczki, świat dalej używa tych, które ma, aby nowe chunki pasowały, a dziennik informuje o tym przy każdym uruchomieniu. Wyczyszczenie listy, jak opisano wyżej, sprawia, że świat przyjmuje nowe. Serwer porównuje bajty, więc dla tych samych ustawień proponuj te same bajty. Nowa wersja wtyczki dostaje konfigurację zaproponowaną przez starą, więc wymieniaj wersję w `continues` tylko wtedy, gdy potrafisz odczytać jej konfigurację.

Drzewo może wyrosnąć częściowo w sąsiednim chunku i wpłynąć na to, co wyrośnie tam później. Aby odtworzyć te zmiany w ustalonej kolejności, użyj `calcite.population` (od wersji API 1.46). Przekaż `population_config(x, z, width, depth, origins)` do `worldgen_config_offer`. Pierwsze cztery liczby wyznaczają powtarzalną siatkę okien, mierzoną w chunkach. Podaj każdy chunk do wypełnienia (punkt) raz, względem najmniejszych współrzędnych X i Z okna. Możesz też uwzględnić punkty w pasie szerokości jednego chunka wokół okna.

Przy każdym wywołaniu pobierz okno przez `for_stage(ctx)` i wywołaj `window.run(terrain)` z nową instancją `Populator` z własnym terenem i generatorem liczb losowych. Metoda wywołuje `populate` dla każdego punktu w zapisanej kolejności, podając bezwzględne współrzędne chunków. Po pomyślnym zakończeniu zapisz tylko żądany chunk. Ziarno generatora utwórz z `worldgen_raw_seed()` oraz `x` i `z` okna, bo wartość `worldgen_seed()` zależy od chunka. Przy samym `worldgen_raw_seed()` wszystkie okna wyglądają tak samo. Używaj małych okien, bo każde żądanie wypełnia całe okno od nowa. Trasa graczy nie wpływa na kolejność.

Zmiany nie przechodzą między oknami, więc to, co wystaje poza krawędź okna, może zostać tam ucięte. Aby punkt w pasie wokół okna dawał to samo co we własnym oknie, utwórz ziarno każdego punktu z `worldgen_raw_seed()` i jego własnych współrzędnych chunka i nie uzależniaj go od tego, co zapisały inne punkty.

Z poradnika [Mapy światów i generatorów](../guide/maps.md) dowiesz się, jak bez uruchamiania serwera narysować mapę wygenerowanego terenu i sprawdzić, czy generator za każdym razem tworzy takie same chunki.

## Kompletny generator {#a-whole-generator}

Atrybut `@generator` czyni wtyczkę generatorem wymiaru. W podanych etapach sama gra niczego nie generuje. Jeśli etap się nie powiedzie, chunk nie powstaje, a gra nie generuje go w zastępstwie. Rejestracja odbywa się przez `worldgen_generator` podczas wczytywania wtyczki.

```calx
import calcite.{AbiError, BlockPos, GlobalCtx, PROVIDER_WORLDGEN_OP_STAGE, VANILLA_PART_FEATURES, WORLDGEN_STAGE_FEATURES, WORLDGEN_STAGE_TERRAIN, WorldgenCtx}
import calcite.attrs.{generator, plugin}
import calcite.kit.{Part}

@plugin(id: "plateau", api: "1.190")
pub struct Plateau {
    generator: Generate
    offer: Offer
}

const STONE: u32 = 1

// The height of the land, for new worlds to keep.
pub struct Offer {}

impl Part for Offer {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.worldgen_config_offer("minecraft:overworld", [80])
    }
}

// Structure starts, terrain, surface and carvers, features, and the spawn position: 1 + 4 + 8 + 32 + 128.
@generator(target: "minecraft:overworld", stages: 173)
pub fn generate(ctx: WorldgenCtx, op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let top = i32((try ctx.worldgen_config())[0])
    if op != PROVIDER_WORLDGEN_OP_STAGE { return BlockPos { x: 0, y: top, z: 0 }.encode() }
    let info = try ctx.worldgen_stage()
    if info.stage == WORLDGEN_STAGE_TERRAIN {
        for y in info.min_y / 16..top / 16 {
            var section = try ctx.worldgen_section_read(y)
            for i in 0usize..4096 { section.states[i] = STONE }
            try ctx.worldgen_section_write(y, section)
        }
    }
    if info.stage == WORLDGEN_STAGE_FEATURES { try ctx.worldgen_place_vanilla(VANILLA_PART_FEATURES) }
    return []
}
```

`Offer` podaje wysokość nowym światom, a każdy świat [zachowuje swoją](#when-it-runs).

`stages` to suma `1 << stage` dla każdego etapu oraz tych operacji:

| Bit | Wartość | Co obejmuje |
| --- | --- | --- |
| 0 | 1 | `structure_starts` |
| 1 | 2 | `biomes` |
| 2 | 4 | `terrain` |
| 3 | 8 | `surface_and_carvers` |
| 5 | 32 | `features` |
| 6 | 64 | `initial_mobs` |
| 7 | 128 | Punkt odrodzenia |
| 8 | 256 | `/locate structure` |
| 10 | 1024 | Wysokości bazowe |
| 11 | 2048 | `carvers` |
| 12 | 4096 | `/locate biome` |

Etapy, których nie ma w masce, wykonuje sama gra. Wywołanie `/locate`, które się nie powiedzie, niczego nie znajduje.

Gra dopasowuje rozmieszczane struktury do terenu. Jeśli teren nie pochodzi z samej gry, zarejestruj wysokości bazowe. W przeciwnym razie wioski znajdą się na wysokości, którą miałby teren z gry. `/place structure` oraz `/locate structure` bez rejestracji nadal używają wysokości z gry.

### Obliczenia obejmujące wiele chunków {#work-that-covers-many-chunks}

Chunki powstają w dowolnej kolejności w kilku wątkach roboczych. Wszystko, co jest większe od chunka, np. rzeki lub zerodowane góry, musi wyjść tak samo niezależnie od tego, który chunk zapyta pierwszy. Oblicz to dla stałego obszaru na podstawie ziarna i położenia obszaru, a potem udostępnij przez `worldgen_cache_put`. Pamięć podręczna służy tylko szybkości i mieści 256 MiB na wtyczkę. Wartość może w każdej chwili zniknąć, więc ten sam klucz musi zawsze dawać te same bajty. Pierwsze wywołanie, które nie znajdzie klucza, oblicza wartość. Inne, które o nią proszą, czekają w `worldgen_cache_get`, aż zostanie zapisana albo tamto wywołanie się zakończy. Nie proś więc o klucz, którego wartości nie zapiszesz.

Etap ma 500 ms, a chunk, który wypełnia pamięć podręczną, może potrzebować więcej. Zwiększ `worldgen-budget-ms` dla wtyczki w pliku [`plugins/capabilities.toml`](capabilities-and-budgets.md): domyślnie pięć wywołań, które w ciągu minuty przekroczą czas, wyłącza wtyczkę, a świat z wyłączonym generatorem nie tworzy nowych chunków. Wersja WASM dostaje też tylko 2 miliony instrukcji na każdą milisekundę budżetu, a ciężki kod może je zużyć kilka razy szybciej.

Etap `features` może też czytać i zapisywać osiem chunków wokół własnego. Teren i jaskinie są tam zawsze gotowe, ale elementy terenu mogą jeszcze nie być. W pozostałych etapach użyj pamięci podręcznej albo oblicz część sąsiada ponownie.

Moduł [`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) zawiera szum Perlina, simplex i komórkowy, oktawy z graniami i wypukłościami, zniekształcanie, krzywe sklejane, ziarna i skróty oraz `Grid`, czyli kwadrat wysokości, który można udostępnić przez pamięć podręczną. Wyniki są takie same na każdej platformie i w WASM.

### Dane przechowywane z chunkiem {#data-kept-with-a-chunk}

`keep_with_chunk(ctx, record)` zachowuje rekord `@save(per: Owner.Chunk)` podczas generowania jego chunka, począwszy od etapu `terrain`, a `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` odczytuje go w późniejszym etapie. Gdy chunk znajdzie się w świecie, staje się to zapisany rekord chunka, a `T.of(ctx, chunk)` odczytuje go od zdarzenia `chunk_load`. Obie funkcje są w `calcite.kit`.

[Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md) (po angielsku) to kompletny generator świata podstawowego, który korzysta z tego wszystkiego.

## W działającej wtyczce {#in-the-running-plugin}

Dostawca działa w kopiach wtyczki, które nie wiedzą nic o tym, co wtyczka ma w pamięci. Jeśli generator jest obiektem w działającej wtyczce, tak jak w przekonwertowanej z Javy, wtyczka otwiera swój świat przez [`world_open`](worlds-and-blocks.md) i podaje w `made` etapy, które tworzy sama. Wątki robocze chunków czekają wtedy na wtyczkę.

| Wywołanie | Zwraca | Zasady i błędy |
| --- | --- | --- |
| `terrain_next()` | Następny czekający chunk jako złożony tag NBT: jego `id`, `name` świata, `x`, `z`, `stage`, `min_y`, `height`, dotychczasowe `biomes`, a gdy podstawowa wersja gry już coś utworzyła, także `blocks`. | `not_found`, jeśli żaden nie czeka. |
| `terrain_make(id, blocks, biomes, again)` | Nic. | Bloki i biomy podaje się sekcja po sekcji w postaci opisanej w [dokumentacji API](api/world.md), a puste pozostają bez zmian. Bez `again` wtyczka nie jest już pytana o ten etap dla pozostałych chunków świata. `bad_argument` dla bloków lub biomów, które nie pasują do świata. Chunk wtedy nadal czeka. |

`"terrain_wanted"` informuje, że chunki czekają. Funkcja obsługi działa w wątku serwera i wstrzymuje tick, więc utwórz kilka i zakończ: serwer od razu pyta ponownie, dopóki czekają kolejne. `without` określa, co pomija podstawowa wersja gry: 1 to szum, 2 powierzchnia, 4 jaskinie, 8 elementy terenu i to, z czego zbudowane są struktury, a 16 moby, z którymi pojawia się chunk.

`chunk_load` nie może czekać na chunk, który czeka na tę samą wtyczkę, i zwraca 0. Utwórz to, co czeka, a potem wczytaj go ponownie. Tworzenie też liczy się jako czekanie, poza limitami wtyczki, ale jeden chunk nie może trwać dłużej niż dozwolone wywołanie. Tick czeka łącznie 15 sekund. Przed pierwszym tickiem serwera ten limit nie obowiązuje.

Mogą to robić tylko wtyczki WASM, a natywne otrzymują `unsupported`. Ani `made`, ani `without` nie jest zapisywane, więc podawaj je przy każdym otwarciu świata.

## Pamięć podręczna wątku roboczego {#worker-cache}

Aby włączyć `init` (3), podczas wczytywania wtyczki wywołaj `provider_claim_ops(claim, 9)`. Aby włączyć zarówno `init`, jak i `shutdown` (4), użyj maski `25`. Ta opcja dotyczy wyłącznie etapów generowania chunka. Wyznaczanie punktu odrodzenia i wyszukiwanie struktur działają bez zmian. Funkcja `init` otrzymuje oryginalne ziarno, minimalną współrzędną Y, wysokość i identyfikator świata. Zwróć do 64 KiB danych przez `invocation_output`. Na każdym etapie generowania chunka możesz odczytać te bajty z `invocation_input` tuż za identyfikatorem operacji. W każdym wątku roboczym host zachowuje osobną kopię tych bajtów dla danej rejestracji. Bajty są dostępne tylko do odczytu.

Z tych samych danych wejściowych zawsze generuj identyczny ciąg bajtów. Nie przechowuj stanu w zmiennych globalnych kodu natywnego ani w pamięci WASM. Żadna z tych funkcji nie ma dostępu do chunka, generatora liczb losowych danego etapu ani zegara serwera. Po okresie bezczynności wątek roboczy może odbudować pamięć podręczną. Gdy host normalnie kończy pracę z daną kopią, przekazuje zapisane bajty do `shutdown`. Podczas odtwarzania serwer odczytuje nagrane dane terenu i nie wywołuje żadnej z tych funkcji.

## Typy elementów terenu {#feature-types}

Dostawca `"feature"` pozwala wtyczce zdefiniować własny typ elementu terenu, odpowiednik `Feature` w podstawowej wersji gry. Celem rejestracji jest identyfikator typu. W pliku `worldgen/feature` w paczce danych wtyczki lub świata możesz następnie podać ten identyfikator jako `type` i dodać dowolne dane potrzebne wtyczce. Definicje rozmieszczenia elementów terenu, biomy i polecenie `/place feature` korzystają z tego typu tak samo jak z pozostałych.

```calx
@override("feature", target: "slab:pillar", replace: true)
pub fn pillar(ctx: WorldgenCtx, _op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let (x, y, z) = (i32_le(input, 4), i32_le(input, 8), i32_le(input, 12))
    var rows = List<u8>()
    for up in 0..1 + try ctx.worldgen_random_next(2) {
        put_i32_le(mut rows, x)
        put_i32_le(mut rows, y + up)
        put_i32_le(mut rows, z)
        put_u32_le(mut rows, STONE)
    }
    try ctx.worldgen_blocks_write(rows)
    return [1]
}
```

Rejestracja wymaga uprawnienia `providers` i ustawienia `replace: true`. Funkcja `provider_claim` zwraca `bad_argument` dla `*` lub próby zarejestrowania warstwy pośredniej, `unsupported` dla typu wbudowanego w grę i `conflict`, gdy ta sama wtyczka po raz drugi rejestruje ten sam typ. Jeśli dwie wtyczki rejestrują ten sam typ, wygrywa ta o wyższym priorytecie.

Na początku danych wejściowych znajdują się kolejno identyfikator operacji, współrzędne X, Y i Z punktu początkowego, najniższa współrzędna Y świata i jego wysokość. Każda z tych liczb zajmuje 4 bajty w porządku little-endian. Dalej następuje zawartość pliku elementu terenu w formacie JSON. Zwróć jeden bajt. Jeśli udało się coś umieścić, nadaj mu wartość 1. W przeciwnym razie `/place feature` zgłosi niepowodzenie.

Funkcje `worldgen_random_next`, `worldgen_height`, `worldgen_blocks_read` i `worldgen_blocks_write` są dostępne tylko podczas umieszczania elementu terenu. Na etapie generowania chunka zwracają `wrong_phase`. Taki sam błąd zwracają tutaj funkcje przeznaczone do obsługi etapów generowania chunka. Element terenu korzysta z tego samego generatora liczb losowych, który przydzieliłaby mu gra. Liczba losowań wpływa więc na rozmieszczenie kolejnych elementów. Dla tych samych danych wejściowych zawsze wykonuj te same losowania. Serwer rozmieszcza elementy w kilku chunkach jednocześnie, w osobnym wątku dla każdego z nich, więc nie przechowuj stanu między wywołaniami.

Gotowa biblioteka natywna może też dodawać typy elementów terenu. Serwer wywołuje ją z kilku wątków jednocześnie, więc jej kod musi obsługiwać takie wywołania. Po nieudanym wywołaniu chunk nie powstaje, tak samo jak na etapie chunka. Wyłączenie wtyczki z typem elementów terenu zatrzymuje generowanie nowych chunków we wszystkich wymiarach, nawet jeśli tamtejsze biomy nie używają tego typu.

Podczas odtwarzania nagrania serwer ponownie wywołuje wtyczkę.

## Wywołania {#calls}

Te funkcje są dostępne tylko w `WorldgenCtx`. Wywołane przez ABI z innego zakresu zwracają `wrong_scope`. Jeśli operacja generowania świata nie jest etapem generowania chunka, jak w przypadku `spawn_position`, funkcje przeznaczone dla tych etapów zwracają `wrong_phase`.

| Wywołanie | Wynik | Zasady i błędy |
| --- | --- | --- |
| `worldgen_stage()` | Struktura `StageInfo` zawierająca uchwyt świata, typ wymiaru, współrzędne `chunk_x` i `chunk_z`, wartości `min_y` i `height` świata oraz bieżący etap `stage`. | |
| `worldgen_seed()` | Ziarno typu `u64` wyliczone na podstawie ziarna świata, identyfikatora wtyczki, chunka i etapu. Jest takie samo przy każdym generowaniu danego chunka. | |
| `worldgen_raw_seed()` | Oryginalne ziarno świata (`i64`). Wbudowane wymiary gry mają wspólne ziarno. Światy dynamiczne używają ziarna przekazanego do `world_create`. | |
| `worldgen_config()` | Konfiguracja wtyczki dla generowanego świata: zachowana przez świat albo z `worldgen_config_offer`. | Pusta, jeśli nie ma żadnej. |
| `worldgen_section_read(section_y)` | Struktura `ChunkSection` zawierająca 4096 identyfikatorów stanów bloków indeksowanych według wzoru `(y * 16 + z) * 16 + x`, 64 identyfikatory biomów i liczbę bloków innych niż powietrze. Indeks sekcji `section_y` to współrzędna Y bloku podzielona przez 16. | `bad_argument`, jeśli sekcja leży poza światem. |
| `worldgen_section_write(section_y, section)` | Nic. Host ponownie oblicza `non_air`. | `bad_argument`, jeśli sekcja leży poza światem lub identyfikator stanu albo biomu jest nieznany. `bad_layout`, jeśli `states` lub `biomes` ma niewłaściwą długość albo `reserved` jest różne od 0. `wrong_phase` w `initial_mobs`. |
| `worldgen_heightmap_write(heightmap, heights)` | Nic. | Dla każdej z 256 kolumn podaj wysokość pierwszego wolnego miejsca. Zapisz te wysokości jako wartości `i32` w porządku little-endian, w kolejności `z * 16 + x`. Dozwolony zakres wynosi od `min_y` do `min_y + height` włącznie. `bad_argument`, jeśli mapa wysokości nie istnieje lub wysokość wykracza poza ten zakres. `bad_layout`, jeśli `heights` nie ma 1024 bajtów. `wrong_phase` w `initial_mobs`, `complete`. |
| `worldgen_add_entity(kind, at, nbt)` | Nic. | Pozycja musi leżeć w obrębie chunka. Dodatkowe dane NBT mogą być puste lub zawierać jeden nienazwany tag złożony bez pasażerów. Host ustawia typ i pozycję bytu. `bad_argument`, jeśli współrzędna nie jest skończona lub przekracza granice świata, niepuste dane NBT nie są jednym tagiem złożonym albo dane NBT zawierają `Passengers`; `out_of_region` poza chunkem albo nad światem lub pod nim; `bad_handle`, jeśli uchwyt nie jest typem bytu; `bad_layout` przy nieprawidłowych danych NBT. W `features` zgłoszenie `worldgen_generator` może też użyć ośmiu sąsiednich chunków. W `structure_starts` i `biomes` dostaje `wrong_phase`. |
| `worldgen_add_block_entity(pos, nbt)` | Nic. | Podaj jeden nienazwany tag złożony ze znanym identyfikatorem `id` bytu blokowego. Host używa podanej pozycji i zachowuje wynik tylko wtedy, gdy po wygenerowaniu terenu w tym miejscu znajduje się pasujący blok. `bad_layout` przy nieprawidłowych danych NBT; `bad_argument`, jeśli dane NBT nie są jednym tagiem złożonym albo `id` brakuje, nie jest identyfikatorem lub nie wskazuje żadnego bytu blokowego; `out_of_region` poza chunkem albo nad światem lub pod nim; `wrong_phase` w `initial_mobs`. W `features` zgłoszenie `worldgen_generator` może też użyć ośmiu sąsiednich chunków. W `structure_starts` i `biomes` dostaje `wrong_phase`. |
| `worldgen_density(function, x, y, z)` | Gęstość w miejscu wskazanego bloku. | W trakcie etapu odszukaj funkcję w rejestrze `REGISTRY_DENSITY_FUNCTION` za pomocą `id_resolve`. Do obliczenia wartości serwer używa ziarna i paczek danych generowanego wymiaru. Nie pobiera przy tym liczb z generatora liczb losowych danego etapu. `bad_handle`, jeśli uchwyt nie jest wpisem rejestru funkcji gęstości. `wrong_phase`, jeśli etap nie ma źródła gęstości. `bad_argument`, jeśli obliczenie się nie powiedzie. |
| `worldgen_cache_get(key)`, `worldgen_cache_put(key, value)` | Bajty wspólne dla wątków roboczych tej rejestracji w tym świecie. Klucz ma do 64 bajtów, a wartość do 16 MiB. | `not_found`, jeśli klucza nie ma. Wywołania punktu odrodzenia i wyszukiwania nie czekają. |
| `worldgen_block_get(pos)`, `worldgen_section_read_at(chunk_x, section_y, chunk_z)` | Stan bloku lub sekcja. | `out_of_region` poza chunkiem, a w etapie `features` poza ośmioma wokół niego. |
| `worldgen_block_set(pos, state, flags)` | Niczego nie zwraca. | Działa tylko w etapie `features`. |
| `worldgen_schedule_tick(pos, target, priority)` | Niczego nie zwraca. Blok lub płyn otrzyma tick, gdy chunk zostanie wczytany. | |
| `worldgen_place_vanilla(parts)` | Niczego nie zwraca. Gra umieszcza elementy terenu biomów, części struktur lub swoje drążenie na wyniku etapu. | `conflict` dla części, która już się wykonała. `wrong_phase` dla drążenia poza `surface_and_carvers` i dla pozostałych poza `features`. |
| `worldgen_place_feature(id, pos, seed)` | Niczego nie zwraca. | Działa tylko w etapie `features`. `not_found`, jeśli nie ma takiego elementu. `budget_exceeded`, gdy jeden etap chunka ma już 256 elementów terenu i szablonów. |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | Niczego nie zwraca. | Działa tylko w etapie `features`. Brak szablonu powoduje ostrzeżenie w logu. `budget_exceeded`, gdy jeden etap chunka ma już 256 elementów terenu i szablonów. |
| `worldgen_start_structure(structure, any_biome)` | Niczego nie zwraca. Gra rozplanowuje strukturę. | Działa tylko w etapie `structure_starts`. |
| `worldgen_data_write(key, value)`, `worldgen_data_read(chunk_x, chunk_z, key)` | Dane wtyczki przechowywane z chunkiem, do 64 KiB każda. | `not_found`, gdy ich nie ma. `bad_layout` powyżej 508 poziomów NBT i `wrong_phase` w `structure_starts`, `biomes` i `complete`. |

Te wywołania odpowiadają za generator samej gry w tym wymiarze, w dowolnym miejscu świata, niezależnie od tego, co wygenerowała tam wtyczka: `worldgen_height_at`, `worldgen_column_read`, `worldgen_biome_at`, `worldgen_climate` i `worldgen_sea_level`.

To, co wywołanie umieszcza w etapie `features`, trafia do świata po jego zakończeniu, w kolejności żądań, więc to samo wywołanie nie może tego odczytać. Zapis całej sekcji usuwa bloki ustawione w niej wcześniej.

Wszystkie wtyczki dzielą 256 elementów terenu i szablonów jednego etapu chunka. Jeśli wrap umieści część z nich przed `provider_call_next`, a wtyczki w środku umieszczą więcej, niż zostało, to wywołanie zwraca `budget_exceeded`, a ich wynik przepada. Najpierw je wywołaj, a potem umieszczaj.

Aby odczytać lub zapisać wszystkie sekcje na danym etapie, użyj `worldgen_sections_read()` i `worldgen_sections_write(bytes)`. Bufor zawiera dokładnie `height / 16` kolejnych rekordów `ChunkSection` w porządku little-endian, począwszy od najniższej sekcji. Do konwersji użyj `ChunkSection.decode_all` i `ChunkSection.encode_all`. Odczyt uwzględnia oczekujące zapisy. Odrzucenie zapisu zbiorczego pozostawia wszystkie oczekujące sekcje bez zmian. `bad_layout`, jeśli `bytes` nie zawiera `height / 16` rekordów lub rekord ma `reserved` różne od 0; `bad_argument`, jeśli identyfikator stanu lub biomu jest nieznany; `wrong_phase` w `initial_mobs`.

Zmiany sekcji, map wysokości i bytów stają się widoczne dopiero po pomyślnym zakończeniu wywołania.

Podczas umieszczania elementu terenu dostawca jego typu może korzystać z poniższych funkcji.

| Wywołanie | Wynik | Zasady i błędy |
| --- | --- | --- |
| `worldgen_random_next(bits)` | Kolejne bity z generatora liczb losowych elementu terenu. Ich liczbę określa parametr `bits`, tak jak w `BitRandomSource.next`. | `bad_argument`, jeśli liczba bitów nie mieści się w zakresie od 1 do 32. |
| `worldgen_height(heightmap, x, z)` | Współrzędna Y bloku tuż nad najwyższym blokiem uwzględnionym w danej kolumnie przez mapę wysokości, jak w `getHeight`. | `bad_argument`, jeśli mapa wysokości nie istnieje. `out_of_region` poza obszarem 3 × 3 chunków ze środkiem w aktualnie dekorowanym chunku. |
| `worldgen_blocks_read(x0, y0, z0, x1, y1, z1)` | Stany bloków w prostopadłościanie jako wartości `u32` w porządku little-endian, kolejno według Y, Z i X. W miejscach, w których element terenu nie może zapisywać bloków, funkcja zwraca największą wartość `u32`. | `bad_argument`, jeśli rogi prostopadłościanu podano w odwrotnej kolejności albo którykolwiek bok ma ponad 33 bloki. |
| `worldgen_blocks_write(blocks)` | Nic. Ustawia stany tak jak przy generowaniu rud, bez zmian mapy wysokości, aktualizacji sąsiadów ani tworzenia bytów blokowych. | Każdy wiersz zawiera współrzędne X, Y i Z oraz stan jednego bloku. `bad_layout`, jeśli liczba bajtów nie jest wielokrotnością 16. `bad_argument`, jeśli wiersz zawiera nieznany stan bloku. `out_of_region` w miejscach, w których element terenu nie może zapisywać bloków. |

Podczas generowania świata działa też `world_name` dla świata wskazanego w `StageInfo`. Możesz również używać funkcji `block_info` i `block_shape` opisanych w sekcji [Właściwości bloku](worlds-and-blocks.md#what-a-block-is-like), ale nie w `init` ani `shutdown`, gdzie zwracają `wrong_phase`.

Zobacz też dokumentację [worldgen](api/worldgen.md) oraz [dostawców `"worldgen"` i `"feature"`](api/providers.md).
