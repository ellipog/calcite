---
title: Uprawnienia
description: Rejestruj węzły uprawnień z wartościami domyślnymi dla każdego poziomu operatora i sprawdzaj, czy gracz ma dane uprawnienie.
---

# Uprawnienia

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Węzły uprawnień, ich wartości domyślne dla poszczególnych poziomów operatora oraz sprawdzanie uprawnień.

## permission_register

Rejestruje węzeł uprawnienia wraz z wartością domyślną.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, tylko w fazie wczytywania | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `node` | `str` | Węzeł uprawnienia, np. `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Kto domyślnie ma to uprawnienie. |

W razie powodzenia zwraca 0.

## permission_check

Sprawdza, czy gracz ma uprawnienie wskazane przez dany węzeł. Jeśli zarejestrowano dostawcę uprawnień, kieruje do niego zapytanie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `node` | `str` | Węzeł uprawnienia. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## permission_register_namespace

Ustawia wartość domyślną dla prawidłowych podrzędnych węzłów uprawnień, także tych użytych po raz pierwszy po załadowaniu wtyczki. Pierwszeństwo mają jawnie zarejestrowane węzły, a następnie najbardziej szczegółowa zarejestrowana przestrzeń nazw. Decyzja dostawcy o przyznaniu lub odmowie uprawnienia nadal ma najwyższy priorytet. Przy wyładowaniu wtyczki przestrzeń nazw zostaje usunięta.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 171 | 1.0 | global, tylko w fazie wczytywania | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_register_namespace(uint64_t ctx, const uint8_t* prefix_ptr, size_t prefix_len, uint32_t granted_to);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `prefix` | `str` | Identyfikator samej wtyczki lub podrzędny węzeł o członach rozdzielonych kropkami, np. `homes.warps` dla `homes.warps.spawn`. Ustawienie nie obejmuje samego prefiksu. Nie dodawaj końcowej kropki ani symbolu wieloznacznego. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Kto domyślnie ma uprawnienia z węzłów podrzędnych. |

W razie powodzenia zwraca 0.

## permission_check_default

Sprawdza uprawnienie gracza tak jak `permission_check`, ale dla węzła niezarejestrowanego przez żadną wtyczkę stosuje wartość domyślną podaną przez wywołującego. Wtyczka tworząca węzły w trakcie działania, jak mogą to robić wtyczki Bukkit, przekazuje wartość domyślną przypisaną danemu węzłowi.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 299 | 1.20 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_check_default(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `node` | `str` | Węzeł uprawnienia. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Kto ma to uprawnienie, jeśli żadna wtyczka nie zarejestrowała węzła. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## permission_list

Wyświetla uprawnienia zarejestrowane przez wtyczki, nawet jeśli nikt ich jeszcze nie sprawdzał. Najpierw zwraca jawnie zarejestrowane węzły, a potem przestrzenie nazw. Obie grupy są uporządkowane według nazw. Nazwa zarejestrowana w obu grupach występuje dwa razy. Odczytaj wszystkie strony w jednym wywołaniu funkcji zwrotnej. Funkcja nie sprawdza uprawnień graczy ani nie odpytuje dostawcy uprawnień. Podczas wczytywania wtyczek lista zawiera tylko to, co zarejestrowano do tej pory.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 469 | 1.81 | global, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_list(uint64_t ctx, uint32_t in_namespaces, const uint8_t* after_ptr, size_t after_len, uint32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `in_namespaces` | `bool` | Na początku podaj false. Aby pobrać następną stronę, wskaż, czy ostatni wiersz zawierał przestrzeń nazw. |
| `after` | `str` | Na początku podaj pusty ciąg znaków. Aby pobrać następną stronę, przekaż ostatnią zwróconą nazwę. Odczyt rozpocznie się tuż po niej. Niepusta nazwa musi być prawidłowym węzłem uprawnienia. |
| `limit` | `u32` | Maksymalna liczba zwracanych wierszy, od 1 do 128. Nieprawidłowy limit lub nazwa powoduje zwrócenie `bad_argument`. |

Wynik: `bytes`. Dwie wartości `u32` w formacie little-endian określają łączną liczbę wpisów obu rodzajów oraz liczbę wierszy na tej stronie. Każdy wiersz zaczyna się od wartości `u16` w formacie little-endian, czyli liczby bajtów w dalszej części wiersza. Po niej następują bajt rodzaju (0 dla węzła, 1 dla przestrzeni nazw), bajt zadeklarowanej wartości `PermissionDefault` oraz dwie wartości `u16` w formacie little-endian określające długości w bajtach nazwy i identyfikatora wtyczki, która ją zarejestrowała. Następnie podane są oba ciągi znaków UTF-8 w tej kolejności. Pomijaj to, co wiersz zawiera dalej, oraz wiersze innego rodzaju, bo późniejsze wersje mogą dodać jedno i drugie. Pusta strona oznacza koniec listy.

## player_set_permissions

Nadaje graczowi węzły uprawnień lub je odbiera, niezależnie od jego poziomu, domyślnych wartości węzłów i dostawcy uprawnień, tak jak załączniki uprawnień w Bukkit. Podane węzły to od tej chwili wszystko, co wtyczka mówi o tym graczu: pusty złożony tag cofa wcześniejsze ustalenia. Jeśli kilka wtyczek mówi coś o jednym węźle, decyduje ta, która wywołała funkcję ostatnia. Obowiązuje, dopóki gracz nie wyjdzie lub wtyczka nie zostanie wyłączona albo przeładowana. Dotyczy to także poleceń Minecrafta, pod nazwami z Paper: `minecraft.command.op` pozwala komuś, kto nie jest operatorem, użyć `/op`, a więc uczynić operatorem samego siebie. Przy `require-trusted-plugins=true` nadawanie poleceń Minecrafta wymaga też `session_op`, a ich odbieranie nie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1507 | 1.900 | region, global, server, live | `player_admin` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_permissions(uint64_t ctx, uint64_t player, const uint8_t* nodes_ptr, size_t nodes_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `nodes` | `bytes` | Złożony tag NBT z bajtem dla każdego węzła, najwyżej 4096: 1, jeśli gracz go ma, 0, jeśli nie. |

W razie powodzenia zwraca 0.

## permission_answers

Sprawia, że serwer pyta wtyczkę, czy gracz ma węzeł uprawnień, o którym nic nie powiedziała przez `player_set_permissions`, albo przestaje pytać. Pytanie to wywołanie rodzaju `provider` z pustym celem: dane wejściowe to operacja 0 jako `u32`, uchwyt gracza jako `u64` i węzeł, a wyjściowe to jeden bajt: 1, jeśli gracz go ma, 0, jeśli nie, i 2 w przypadku braku zdania. Na odpowiedź czeka tylko sprawdzenie przez inną wtyczkę w zakresie globalnym lub serwera, nigdy w regionie. Odpowiedź jest pamiętana, dopóki wtyczka nie wywoła `player_set_permissions` dla tego gracza lub tej funkcji. Jeśli odpowiada kilka wtyczek, pytana jest ta, która wywołała tę funkcję ostatnia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1650 | 1.900 | region, global, server, live | `player_admin` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_answers(uint64_t ctx, uint32_t on);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `on` | `bool` | Czy ją pytać. |

W razie powodzenia zwraca 0.

## permission_nodes

Węzły uprawnień zarejestrowane przez wtyczki i wymagane przez ich polecenia, dla wtyczki określającej, kto je ma. Złożony tag NBT: `version`, czyli long zmieniający się przy dodaniu lub usunięciu węzła, a jeśli nie jest równy `seen`, także `nodes`, czyli złożony tag z bajtem dla każdego węzła, jego `PermissionDefault`. Węzeł, którego nie zarejestrowała żadna wtyczka, ma `op_level_4`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1652 | 1.900 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_nodes(uint64_t ctx, uint64_t seen, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `seen` | `u64` | Wersja, którą wtyczka już ma, lub 0. |

Wynik: `bytes`. Węzły, złożony tag NBT.

## permission_set_default

Rejestruje węzeł uprawnień po wczytaniu wtyczki lub zmienia domyślną wartość zarejestrowanego przez nią. Obowiązuje od razu, także dla poleceń widocznych dla graczy, i zostaje cofnięte, jeśli wywołanie się nie powiedzie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 1656 | 1.900 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_set_default(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `node` | `str` | Węzeł uprawnienia, np. `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Kto domyślnie ma to uprawnienie. |

W razie powodzenia zwraca 0.
