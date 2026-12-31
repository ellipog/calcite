---
title: Mapy światów i generatorów
description: Zapisz w pliku PNG widok z góry, przekrój lub widok 3D zapisanego świata albo terenu z generatora. Sprawdź, czy generator za każdym razem tworzy identyczne chunki, i porównaj obrazy w CI.
---

# Mapy światów i generatorów

Te trzy polecenia pozwalają obejrzeć i sprawdzić teren bez uruchamiania serwera ani gry.

| Polecenie | Działanie |
| --- | --- |
| `calcite --render WORLD` | Rysuje mapę zapisanego świata. |
| `calcite --render-generator PLUGIN` | Pokazuje teren utworzony przez generator z wtyczki. |
| `calcite --check-generator PLUGIN` | Kilkakrotnie generuje te same chunki i sprawdza, czy wyniki są identyczne. |

Wpisz `vanilla` zamiast `PLUGIN`, aby użyć wbudowanego generatora gry. Jeśli nie podasz opcji `--out`, Calcite zapisze obrazy jako pliki PNG w bieżącym folderze.

![Mapa terenu z wersji vanilla o wymiarach 512 × 512 bloków, widok z góry](../../../../guide/images/map.png)

```sh
./calcite --render-generator vanilla --seed 5
```

```text
Narysowano 1024 chunki z wymiaru minecraft:overworld od -256, -256 do 255, 255. Zapisano w pliku vanilla-blocks.png (512 × 512 px)
```

## Mapa zapisanego świata {#draw-a-saved-world}

Podaj folder świata.

```sh
./calcite --render world
```

Zobaczysz z góry całą zapisaną część świata podstawowego. Północ jest u góry mapy. Wystarczy sam folder świata. Nie musisz akceptować umowy EULA, instalować wtyczek ani mieć plików gry.

- **Mapa pokazuje zapisany stan świata.** Jeśli serwer działa, najpierw wpisz w konsoli `save-all flush`. Podczas rysowania mapy świat może pozostać otwarty.
- **Calcite tylko odczytuje dane.** Na potrzeby mapy aktualizuje chunki zapisane w starszej wersji gry. Sam świat pozostaje bez zmian.
- **Miejsca, których nie da się narysować, pozostają przezroczyste.** Dotyczy to chunków brakujących, niedokończonych, nieczytelnych oraz zapisanych w nowszej wersji gry. W dwóch ostatnich przypadkach Calcite podaje liczbę takich chunków. Może się wśród nich znaleźć chunk, który serwer właśnie zapisuje. Jeśli zobaczysz taki komunikat, narysuj mapę ponownie.

## Mapa terenu z generatora {#draw-a-generator}

W miejsce `PLUGIN` możesz podać jeden z poniższych plików lub folderów.

- gotowy plik `.calcite`
- folder, który możesz spakować poleceniem `calcite --pack-plugin`
- plik `.wasm` z manifestem w tym samym folderze
- folder z kodem źródłowym wtyczki

```sh
./calcite --render-generator my_generator --seed 5 --area -512,-512,511,511
```

Calcite wczytuje kopię wtyczki, więc zawartość jej folderu pozostaje bez zmian. Jeśli wtyczka nie ma wersji WebAssembly, Calcite kompiluje ją z kodu źródłowego. Potrzebujesz do tego kompilatora Calx i pakietu SDK. Pakiet musi się znajdować w miejscu wskazanym w pliku `calx.toml` wtyczki, obok folderu wtyczki lub w `plugins/sdk`. Kod wtyczki działa na twoim komputerze bez izolacji, więc używaj tylko zaufanych wtyczek. To samo dotyczy pliku `.calcite` z biblioteką natywną i bez WebAssembly, który uruchamia tę bibliotekę.

Calcite generuje chunki tak samo jak polecenie `/pregen`. Używa do tego folderu tymczasowego, który później usuwa. Danych gry szuka w podfolderze `cache` w bieżącym folderze, gdzie zapisuje je serwer. Jeśli ich tam nie ma, możesz zezwolić na pobranie danych, wpisując `eula=true` w pliku `eula.txt`. W ten sposób akceptujesz [umowę EULA gry Minecraft](https://aka.ms/MinecraftEULA).

## Opcje {#options}

Polecenia `--render` i `--render-generator` obsługują poniższe opcje.

| Opcja | Działanie | Domyślnie |
| --- | --- | --- |
| `--view blocks` | Pokazuje najwyższy blok w każdej kolumnie. Zbocza są cieniowane, a im głębsza woda, tym ciemniejszy ma kolor. | Ten widok |
| `--view biomes` | Każdy biom ma własny kolor. | |
| `--view heights` | Pokazuje wysokość terenu. Do poziomu morza mapa jest niebieska, a powyżej kolory przechodzą kolejno w zielony, żółty, brązowy i biały. | |
| `--area X1,Z1,X2,Z2` | Wyznacza obszar na podstawie współrzędnych bloków w dwóch przeciwległych rogach. | Cały zapisany obszar, a dla generatora 512 × 512 bloków wokół punktu (0, 0) |
| `--slice X1,Z1,X2,Z2` | Przecina teren wzdłuż linii i pokazuje przekrój z boku. | Widok z góry |
| `--look YAW,PITCH` | Pokazuje bloki w 3D z dowolnej strony. W tym widoku masz do dyspozycji [dodatkowe opcje](#look-at-it-in-3d). | Widok z góry |
| `--y LOW,HIGH` | Wyznacza najniższy i najwyższy poziom bloków na przekroju lub w widoku 3D. | Cała wysokość wymiaru |
| `--only BLOCKS` | Pokazuje tylko [wybrane bloki](#show-only-some-blocks). | Wszystkie bloki |
| `--without BLOCKS` | Pomija wskazane bloki. | Wszystkie bloki |
| `--dimension ID` | Wybiera wymiar, np. `minecraft:the_nether`. | `minecraft:overworld` |
| `--scale N` | Jeden piksel odpowiada obszarowi N × N bloków. Maksymalna wartość N to 1024. | 1 |
| `--out FILE.png` | Określa nazwę pliku obrazu. Jeśli plik już istnieje, Calcite go nadpisze. | Nowa nazwa, np. `world-the_nether-biomes.png` |

Polecenie `--render-generator` obsługuje też kilka dodatkowych opcji.

| Opcja | Działanie | Domyślnie |
| --- | --- | --- |
| `--seed N` | Ustawia ziarno świata. Podaj liczbę lub tekst, tak jak w pliku `server.properties`. | 0 |
| `--view density` | Pokazuje wartości funkcji gęstości wskazanej za pomocą `--function`. | |
| `--function ID` | Wybiera funkcję gęstości, np. `minecraft:overworld/final_density`. | |
| `--y N` | Określa wysokość, dla której mapa pokazuje wartości funkcji gęstości. | 64 |

O kolorze bloku decyduje przypisany mu numer koloru na mapie. Każdy biom ma własny kolor. Calcite korzysta z własnej palety kolorów, która różni się od palety gry. Kolor bloku lub biomu z wtyczki albo paczki danych zależy od jego nazwy, więc na każdym obrazie jest taki sam.

## Przekrój terenu {#cut-through-the-ground}

Na przekroju zobaczysz jaskinie, nawisy skalne i budowę podłoża. Początek linii przekroju znajduje się po lewej stronie obrazu.

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160
```

![Przekrój terenu z wersji vanilla o szerokości 512 bloków z widocznymi pod ziemią jaskiniami](../../../../guide/images/slice.png)

Linię możesz poprowadzić w dowolnym kierunku. Szerokość obrazu odpowiada długości linii. Powietrze jest przezroczyste. W widoku `--view biomes` kolor biomu jest jaśniejszy tam, gdzie nie ma bloku. Z przekrojem nie możesz łączyć opcji `--view heights` ani `--area`.

## Funkcja gęstości {#look-at-a-density-function}

Generator z wersji vanilla i paczki danych takie jak Terralith kształtują teren za pomocą funkcji gęstości. Tam, gdzie wartość funkcji jest większa od 0, powstaje kamień, a tam, gdzie jest mniejsza, powietrze lub woda. W widoku `--view density` wartości dodatnie są brązowe, ujemne niebieskie, a zero jest białe. Tak wygląda ten sam przekrój co wyżej.

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160 --view density --function minecraft:overworld/final_density
```

![Wartości końcowej funkcji gęstości na tym samym przekroju. Brąz oznacza grunt, a niebieski powietrze](../../../../guide/images/density.png)

```text
Narysowano przekrój funkcji minecraft:overworld/final_density od -256, 0 do 255, 0 na wysokościach od -64 do 160. Zapisano w pliku vanilla-density-slice.png (512 × 225 px)
Zakres wartości: od -0.45833334 do 0.43309215. Kolor niebieski oznacza wartości poniżej 0, brązowy powyżej 0, a biały dokładnie 0
```

Kolor jest najintensywniejszy tam, gdzie wartość funkcji na danym obrazie jest najdalsza od zera. Dlatego dwa obrazy mogą wyglądać tak samo mimo różnych wartości. Różnicę zobaczysz w ostatnim wierszu wyniku polecenia.

## Widok 3D {#look-at-it-in-3d}

Opcja `--look` pokazuje rzeczywiste kształty bloków. Podaj w stopniach kąt obrotu w poziomie i kąt nachylenia. To dwie liczby widoczne po słowie „Facing” na ekranie, który otworzysz w grze klawiszem F3. Przy kącie obrotu 0 patrzysz na południe, przy 90 na zachód, przy 180 na północ, a przy -90 na wschód. Przy nachyleniu 90 patrzysz pionowo w dół.

```sh
./calcite --render-generator vanilla --seed 5 --area -128,-128,127,127 --look 45,30
```

![Teren z wersji vanilla o wymiarach 256 × 256 bloków w 3D. Na bocznych przekrojach widać jaskinie i jeziora](../../../../guide/images/3d.png)

Bez dodatkowych opcji otrzymasz widok izometryczny całego obszaru. Możesz go zmienić za pomocą poniższych opcji.

| Opcja | Działanie | Domyślnie |
| --- | --- | --- |
| `--fov DEGREES` | Włącza widok perspektywiczny i ustawia pionowy kąt widzenia w zakresie od 1 do 170 stopni. | Widok izometryczny, a z opcją `--from` kąt 70 stopni |
| `--from X,Y,Z` | Ustawia położenie kamery. | Tak, by cały obszar zmieścił się w kadrze |
| `--size W,H` | Ustawia szerokość i wysokość obrazu w pikselach. | 1280,960 |
| `--structures` | Rysuje ramkę wokół każdej struktury oraz osobne ramki wokół jej części. | Bez ramek |
| `--structure ID` | Pokazuje jedną strukturę bez otoczenia. | Cały obszar |

- **Każdy blok ma jeden kolor**, taki jak na mapie, nieco jaśniejszy na górze niż po bokach. Obraz nie zawiera tekstur, oświetlenia, cieni, mobów ani innych bytów.
- **Woda, szkło, lód i bloki szlamu są przezroczyste** w takim samym stopniu niezależnie od grubości warstwy.
- **Aby zajrzeć pod ziemię**, ukryj górne warstwy za pomocą `--y`, np. `--y -64,30`.
- **Aby zbliżyć kamerę**, najpierw utwórz obraz z opcją `--fov`. Calcite wyświetli współrzędne kamery. Na ich podstawie wybierz nowe położenie i podaj je w opcji `--from`.
- **Możesz też zachować kształty bloków i zmienić ich kolory.** Użyj widoku `--view biomes` lub `--view heights`. Opcji `--view density`, `--slice` i `--scale` nie możesz łączyć z `--look`.

Opcja `--structure` wyszukuje podaną strukturę na wybranym obszarze. Jeśli jest ich kilka, Calcite wybiera tę, która leży najbliżej środka obszaru.

```sh
./calcite --render-generator vanilla --seed 5 --area 0,512,511,1023 --look 45,30 --structure minecraft:village_plains
```

![Widok 3D samej wioski na równinie z domami, ścieżkami i polami uprawnymi](../../../../guide/images/village.png)

Jeśli Calcite nie znajdzie takiej struktury, wyświetli listę struktur występujących na tym obszarze.

## Wyświetlanie wybranych bloków {#show-only-some-blocks}

Na mapie, na przekroju i w widoku 3D możesz użyć opcji `--only` i `--without`. Podaj bloki lub tagi bloków, oddzielając je przecinkami. Tag zaczyna się od znaku `#`. Ujmij go w cudzysłów, bo większość powłok potraktuje resztę wiersza jako komentarz. Tak sprawdzisz, gdzie są diamenty.

```sh
./calcite --render-generator vanilla --seed 5 --area -64,-64,63,63 --look 45,30 --only "#minecraft:diamond_ores"
```

Aby użyć tagów w zapisanym świecie, potrzebujesz danych gry. Calcite pobiera je z tego samego miejsca co w przypadku generatora. Nie rozpoznaje tagów dodanych przez paczki danych danego świata.

## Sprawdzanie generatora {#check-a-generator}

Dla tych samych współrzędnych generator musi za każdym razem tworzyć identyczny chunk, niezależnie od kolejności żądań i liczby wątków. Inaczej na dwóch serwerach z tym samym ziarnem powstaną różne światy.

```sh
./calcite --check-generator my_generator --seed 5
```

```text
Takie same wyniki dla --workers 1,4,8 oraz dla --workers 8 w odwrotnej kolejności. Sprawdzono 1024 chunki z wymiaru minecraft:overworld od -256, -256 do 255, 255
```

Calcite generuje chunki kolejno przy użyciu 1, 4 i 8 wątków, a potem jeszcze raz na 8 wątkach, tym razem w odwrotnej kolejności. Bloki, biomy i byty z każdej kolejnej próby porównuje z wynikami pierwszej. Aby sprawdzić inne liczby wątków, użyj np. `--workers 1,16`. Możesz podać do 8 wartości. Polecenie obsługuje też opcje `--seed`, `--area` i `--dimension`.

W razie rozbieżności Calcite wskazuje konkretny chunk i pierwszy blok lub biom, który różni się od tego z pierwszej próby. Polecenie kończy się kodem 1.

```text
Chunk 3, -2 wygenerowany z --workers 4 różni się od wygenerowanego z --workers 1
Blok na pozycji 51, 64, -27 zmienił się z minecraft:granite na minecraft:diorite
```

Najczęściej przyczyną jest stan, który wtyczka zachowuje między kolejnymi chunkami, np. licznik lub własny generator liczb losowych. Zamiast tego użyj [`worldgen_seed()`](../plugins/worldgen.md#calls).

Test nie obejmuje jednego przypadku. Gdy na serwerze są gracze, Calcite rozmieszcza drzewa i rudy w kolejności, w jakiej otrzymuje żądania wczytania chunków, tak jak w wersji vanilla. Dlatego na styku dwóch chunków wynik może się różnić między próbami. Podczas testu Calcite rozmieszcza drzewa i rudy według współrzędnych, tak jak przy `/pregen`.

## Porównywanie obrazów w CI {#compare-pictures-in-ci}

Z tych samych chunków za każdym razem powstaje plik identyczny co do bajtu. Dzięki temu na obrazie zapisanym w repozytorium wtyczki łatwo zauważysz zmiany terenu. Wygeneruj obraz dla ustalonego ziarna i obszaru, a następnie dodaj go do commitu. Skonfiguruj zadanie CI tak, aby przy każdym uruchomieniu generowało obraz ponownie i nadpisywało poprzedni plik.

```sh
set -e
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar xz
cd calcite
echo eula=true > eula.txt
./calcite --check-generator ../my_generator.calcite --seed 5
./calcite --render-generator ../my_generator.calcite --seed 5 --out ../maps/blocks.png
./calcite --render-generator ../my_generator.calcite --seed 5 --slice -256,0,255,0 --out ../maps/slice.png
cd ..
git diff --exit-code -- maps
```

Skrypt zatrzymuje się przy pierwszym nieudanym poleceniu. Jeśli którykolwiek obraz się zmieni, `git diff` zwróci błąd. Jeśli zmiana jest zamierzona, dodaj nowe obrazy do commitu. W pull requeście zobaczysz je obok poprzednich.

- Zachowaj folder `cache` między uruchomieniami, żeby pobrać dane gry tylko raz.
- Nowsza wersja Calcite lub Minecrafta też może zmienić wygląd mapy. Po aktualizacji wygeneruj obrazy ponownie.
- Aby zobaczyć różnice między obrazami, użyj programu [ImageMagick](https://imagemagick.org) i wykonaj polecenie `compare before.png after.png difference.png`.

Na obrazie zauważysz tylko zmiany widoczne w kadrze. Polecenie `--check-generator` porównuje wszystkie bloki między kolejnymi próbami w ramach jednego uruchomienia. Nie wykryje zmian między dwiema wersjami wtyczki.

## Ograniczenia {#limits}

- **Rozmiar obrazu** jest ograniczony do 67 108 864 pikseli. Tyle ma na przykład obraz o wymiarach 8192 × 8192. Większy obraz Calcite odrzuci przed rozpoczęciem rysowania. W przypadku mapy lub przekroju w komunikacie znajdziesz najmniejszą wartość `--scale`, przy której obraz zmieści się w limicie. W widoku 3D zmniejsz wymiary w opcji `--size`.
- **Generator** może utworzyć do 262 144 chunków. Odpowiada to obszarowi 8192 × 8192 bloków.
- **Zużycie pamięci** przy rysowaniu największego możliwego obrazu zapisanego świata wynosi około 700 MB. Generator potrzebuje około 600 MB na 1024 chunki i około 1,1 GB na 16 384 chunki.
- **Czas rysowania mapy** terenu z generatora na procesorze Intel Core i9-13900K z 32 wątkami wynosi niecałą sekundę dla 1024 chunków i 4,5 s dla 16 384 chunków. Sprawdzenie 1024 chunków zajmuje około 6 s.
- **W widoku 3D** limit wynosi 4096 chunków, czyli 1024 × 1024 bloki, a każdy bok obrazu może mieć najwyżej 16 384 piksele. Na tym samym procesorze narysowanie 1024 chunków wymaga około 600 MB i zajmuje 1,3 s. Dla 4096 chunków jest to około 900 MB i 2,5 s, a przy maksymalnym rozmiarze obrazu 1 GB i 10 s.

Jeśli polecenia nie da się wykonać, Calcite podaje powód i kończy pracę z kodem 1. Skrótem Ctrl+C przerwiesz działanie polecenia. Calcite usunie wtedy utworzone pliki.
