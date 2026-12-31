---
title: Jak wstępnie wygenerować chunki
description: Wygeneruj chunki świata Minecraft poleceniem /pregen, zanim gracze zaczną go zwiedzać, żeby nie czekali na nowy teren. Podpolecenia są takie same jak w modzie Chunky.
---

# Jak wstępnie wygenerować chunki

W Calcite możesz z wyprzedzeniem wygenerować chunki na wybranym obszarze, tak jak w modzie Chunky. Dzięki temu gracze, którzy później wyruszą w te okolice, nie będą czekać na wygenerowanie świata. To wbudowana funkcja, więc nie musisz niczego instalować. Polecenie `/pregen` obsługuje te same podpolecenia co Chunky. Może na wiele godzin zająć wszystkie wątki generatora, dlatego możesz go użyć tylko w konsoli lub jako operator z uprawnieniami poziomu 4.

## Szybki start {#quick-start}

```
pregen radius 5000
pregen start
```

Te polecenia wygenerują wszystkie chunki w kwadracie, który rozciąga się na 5000 bloków w każdą stronę od punktu (0, 0). Jeśli wpiszesz je w grze, chunki powstaną w wymiarze, w którym się znajdujesz. Jeśli użyjesz konsoli, powstaną w świecie podstawowym. Konsola podaje postęp co 5 sekund, a na pasku stanu zobaczysz zarówno postęp, jak i tempo generowania. Poniżej znajdziesz przykład z angielskiej wersji konsoli.

```
Pregen minecraft:overworld: 36466 of 62500 chunks (58.35%), 2071 a second, 19 s spent, 13 s left, at 63, 30
Pregen minecraft:overworld done: 62500 chunks in 31 s, 1956 a second
```

## Wybór obszaru {#choosing-what-to-generate}

Serwer pamięta wybór obszaru osobno dla każdego gracza i dla konsoli. Domyślnie, tak jak w Chunky, jest to kwadrat o promieniu 500 bloków wokół punktu (0, 0), generowany region po regionie. Gdy opuścisz serwer, twój wybór zostanie usunięty. Poniższymi poleceniami określisz, co wygeneruje następne wywołanie `pregen start`.

| Polecenie | Działanie |
| --- | --- |
| `pregen dimension <dimension>` | Wybiera wymiar, np. `minecraft:the_nether`. Działa też znane z Chunky polecenie `pregen world <dimension>`. Dopóki nie wybierzesz wymiaru, obowiązuje ten, w którym się znajdujesz. |
| `pregen center [<x> <z>]` | Ustawia środek obszaru na podanych współrzędnych w blokach. Jeśli pominiesz `x` i `z`, środkiem będzie miejsce, w którym stoisz. |
| `pregen spawn` | Ustawia środek obszaru w punkcie odrodzenia świata. |
| `pregen radius <radius> [<radius_z>]` | Ustawia promień w blokach. Dla prostokąta i elipsy możesz podać osobny promień wzdłuż osi `z`. |
| `pregen shape <shape>` | Wybiera kształt obszaru. Dostępne wartości to `square`, `rectangle`, `circle`, `ellipse`, `diamond`, `triangle`, `pentagon`, `hexagon` i `star`. W trójkącie, pięciokącie, sześciokącie i gwieździe pierwszy wierzchołek wskazuje północ. |
| `pregen pattern <pattern>` | Ustala kolejność generowania chunków. Najszybszy tryb `region` przetwarza naraz 32 × 32 chunki z jednego regionu, dzięki czemu zapisuje każdy plik regionu za jednym razem. Tryb `concentric` generuje kolejne kwadratowe pierścienie od środka na zewnątrz, `spiral` biegnie spiralnie od środka, a `loop` przetwarza obszar wiersz po wierszu. |
| `pregen worldborder` | Wybiera kwadrat odpowiadający największej możliwej granicy świata. Sięga on 29 999 984 bloków w każdą stronę od punktu (0, 0), niezależnie od faktycznego położenia granicy świata. |
| `pregen selection` | Pokazuje wybrany obszar i liczbę chunków, które się w nim mieszczą. |

Chunk należy do obszaru, jeśli jego środek leży wewnątrz wybranego kształtu.

## Sterowanie zadaniami {#running-tasks}

| Polecenie | Działanie |
| --- | --- |
| `pregen start` | Rozpoczyna generowanie wybranego obszaru. W każdym wymiarze może działać tylko jedno zadanie naraz. |
| `pregen pause` | Wstrzymuje wszystkie zadania, gdy skończą generować bieżące chunki. |
| `pregen continue` | Wznawia wszystkie wstrzymane zadania. |
| `pregen cancel` | Anuluje wszystkie zadania. |
| `pregen progress` | Pokazuje postęp każdego zadania. |
| `pregen quiet <seconds>` | Określa, jak często w konsoli pojawiają się informacje o postępie. Domyślnie co 5 sekund. |
| `pregen silent` | Wyłącza lub ponownie włącza komunikaty o postępie w konsoli i na czacie gracza, który uruchomił zadanie. Komunikaty o rozpoczęciu, zakończeniu, wstrzymaniu i anulowaniu zadania nadal się pojawiają. |

Po uruchomieniu zadania dostaniesz na czacie powiadomienie za każdym razem, gdy postęp wzrośnie o kolejne 10 punktów procentowych, oraz po zakończeniu zadania. Operatorzy otrzymują powiadomienia o rozpoczęciu, wstrzymaniu, wznowieniu i anulowaniu zadania, tak jak przy innych poleceniach w wersji vanilla.

## Jak to działa {#how-it-works}

Zadanie utrzymuje w pamięci do 1024 chunków naraz. Gdy na serwerze nikogo nie ma, limit wynosi 64 chunki na wątek generatora, łącznie co najmniej 192 i co najwyżej 1536 chunków. Do wczytania każdego chunka zadanie używa osobnego biletu (ticket). Zwalnia go, gdy chunk jest już w pełni wygenerowany i oświetlony. Serwer zapisuje wtedy chunk i usuwa go z pamięci. Dzięki temu zużycie pamięci pozostaje stałe niezależnie od wielkości obszaru. Jeśli na dysku jest już w pełni wygenerowany chunk, serwer po prostu go wczytuje.

Serwer zachowuje stan zadań po restarcie lub awarii. Calcite zapisuje postęp każdego zadania w pliku `data/calcite/pregen.dat` w folderze świata przy rozpoczęciu, wstrzymaniu, wznowieniu, anulowaniu i zakończeniu zadania. Robi to też co 30 sekund w trakcie pracy oraz przy każdym zapisie świata. Po ponownym uruchomieniu serwer podejmuje pracę od miejsca, w którym ją przerwał. Zadania wstrzymane czekają na wznowienie. Chunki, nad którymi serwer pracował tuż przed zatrzymaniem, generuje ponownie lub wczytuje z dysku.

Jeśli serwer wyłączy wtyczkę, która generuje chunki danego wymiaru, wstrzyma tam zadanie i o tym poinformuje. Napraw wtyczkę, uruchom serwer ponownie i użyj `pregen continue`.

Gracze mają pierwszeństwo. Gdy w danym wymiarze serwer wczytuje chunki dla gracza, który właśnie dołączył lub odkrywa nowy teren, zadanie nie zaczyna generować kolejnych chunków. W komunikacie o postępie pojawia się wtedy `giving way to players`. Zadanie wraca do pracy, gdy tylko serwer wczyta chunki gracza. Na komputerze testowym zmierzyliśmy, ile czasu po dołączeniu do serwera potrzebuje rzeczywisty klient gry na odebranie 90% chunków przy zasięgu widzenia ustawionym na 32 chunki. Bez wstępnego generowania trwało to 2,8 s, a w trakcie generowania od 3,5 do 3,7 s.

Chunk wygenerowany z wyprzedzeniem jest taki sam jak ten, który powstałby, gdyby gracz dotarł tam pieszo, z wyjątkiem szczegółów takich jak rudy i skupiska granitu. Zależą one od kolejności generowania chunków, tak jak w wersji vanilla, i mogą się różnić na styku dwóch zadań wstępnego generowania lub tam, gdzie zadanie uruchomiono ponownie.

Na naszym komputerze testowym z 32 wątkami Calcite generuje nowy świat podstawowy w tempie około 2000 chunków na sekundę. Przy promieniu 2000 bloków wygenerowanie 62 500 chunków zajmuje 31 sekund, a serwer zużywa najwyżej 764 MB pamięci. Wstępne generowanie wykorzystuje pełną wydajność generatora Calcite, więc przy większej liczbie rdzeni działa szybciej. Liczbę wątków generujących chunki ustawisz za pomocą `chunk-workers` w pliku calcite.properties.

[Kalkulator wstępnego generowania](https://calcitemc.com/pl/pregeneration-calculator) podaje liczbę chunków, czas i miejsce na dysku dla promienia lub granicy świata.

## Generowanie z użyciem karty graficznej {#with-a-graphics-card}

Karta graficzna może obliczyć znaczną część terenu w każdym nowym chunku, w tym układ skał i jaskiń oraz rozmieszczenie w nich wody i lawy. Procesor nadal odpowiada za biomy, powierzchnię terenu, rudy, struktury, rośliny i oświetlenie. Gdy serwer działał na czterech rdzeniach procesora Core i9-13900K, karta RTX 4090 przejęła od 5 do 10% pracy procesora przy wstępnym generowaniu świata podstawowego. Im większą część pracy stanowią obliczenia związane z terenem, tym bardziej karta odciąża procesor. Układ graficzny zintegrowany z procesorem może być zbyt wolny, by przyspieszyć generowanie.

Domyślnie serwer nie korzysta z karty graficznej. Możesz to zmienić ustawieniem `gpu-worldgen` w pliku calcite.properties.

| `gpu-worldgen` | Kiedy serwer korzysta z karty |
| --- | --- |
| `off` | Nigdy. To ustawienie domyślne. |
| `pregen` | Podczas działania `/pregen`. Minutę po zakończeniu zadania serwer zwalnia kartę i znów generuje chunki na procesorze. |
| `always` | Przy generowaniu każdego nowego chunka, również w trakcie gry. |

Aby wygenerować świat przed otwarciem serwera dla graczy, ustaw `gpu-worldgen=pregen`, uruchom serwer i wpisz w konsoli `pregen start`, zanim ktokolwiek dołączy. Potem nie musisz przywracać poprzedniego ustawienia. Po zakończeniu zadania serwer przestanie korzystać z karty.

Z kartą graficzną i bez niej powstają identyczne chunki. Przed użyciem karty Calcite zleca jej kilka tysięcy obliczeń. Jeśli choć jeden wynik różni się od wyniku procesora, Calcite rezygnuje z użycia karty. Później karta oblicza każdy chunk dwukrotnie. Pierwsze 16 chunków, a potem co szesnasty, oblicza również procesor. Jeśli dwa wyniki dla tego samego chunka się różnią, Calcite wyłącza obsługę karty do następnego uruchomienia serwera i odnotowuje to w dzienniku. Pozwala to wykryć sporadyczne błędy karty, zanim wadliwy chunk trafi do świata. Jeśli jednak karta dwukrotnie popełni ten sam błąd, Calcite wykryje go dopiero wtedy, gdy dany chunk obliczy też procesor. Do tego czasu do świata mogą już trafić wadliwe chunki. W dzienniku znajdziesz wtedy listę plików regionów zawierających chunki wygenerowane przez kartę. Dzięki temu wiesz, które chunki wygenerować ponownie. Nie używaj niestabilnej ani zbyt mocno podkręconej karty.

Karta musi mieć sterownik z obsługą OpenCL. W systemie Windows zwykle jest on częścią sterownika graficznego, a w Linuksie może wymagać instalacji osobnego pakietu. Karta musi też obsługiwać obliczenia z podwójną precyzją, czego nie potrafią układy graficzne Apple. Funkcję przetestowano na jednej karcie NVIDIA i jednej AMD. Jeśli masz kilka kart, wybierz jedną z nich, podając w `gpu-worldgen-device` fragment jej nazwy, np. `nvidia`. Przy pierwszym użyciu sterownik potrzebuje kilku sekund na skompilowanie kodu dla karty. Do tego czasu chunki generuje procesor.

Serwer nigdy nie czeka na kartę. Jeśli karta nie zdąży wygenerować chunka, robi to procesor. Jeśli brakuje karty lub sterownika, serwer podaje przyczynę i zleca wszystkie obliczenia procesorowi. Sterownik działa w osobnym procesie, więc nawet jeśli ulegnie awarii lub się zawiesi, serwer działa dalej. Po kilku sekundach ponawia próbę użycia karty, a po trzech kolejnych niepowodzeniach rezygnuje z niej.

Niektóre chunki zawsze generuje procesor. Dotyczy to chunków, których teren trzeba dopasować do sąsiednich chunków ze starszej wersji gry. Procesor generuje też całe wymiary, jeśli ich paczki danych wymagają obliczeń, których karta nie potrafi wykonać z wymaganą dokładnością. Przy niektórych paczkach danych karta oblicza tylko część terenu w danym wymiarze, więc korzyść jest mniejsza. W dzienniku sprawdzisz, które wymiary karta pominęła w całości lub częściowo i z jakiego powodu.
