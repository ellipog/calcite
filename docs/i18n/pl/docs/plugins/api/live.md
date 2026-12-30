---
title: Aktywna instancja
description: Zmieniaj bloki, byty i światy ze skutkiem natychmiastowym z poziomu natywnej wtyczki działającej na wątku serwera.
---

# Aktywna instancja

Wygenerowano za pomocą tools/gen_plugin_abi.calx na podstawie plugins/api/v1/calcite_v1.toml. Nie edytuj.

Funkcje wywoływane przez aktywną instancję wtyczki. Każda działa natychmiast i widzi skutki poprzednich wywołań. Pozycje mogą leżeć w dowolnym wczytanym chunku dowolnego świata. Gdy funkcja przyjmuje lub zwraca stos, najpierw przekazuje się bieżący identyfikator przedmiotu jako `u32` w formacie little-endian, potem liczbę sztuk jako `i32` w formacie little-endian, a na końcu ewentualne zmiany komponentów w postaci bezimiennego złożonego tagu NBT w formacie binarnym. Usunięty komponent zapisuje się jako `!` i jego identyfikator. Brak bajtów oznacza pusty stos. W zwracanym stosie pomija się komponent, którego nie da się zakodować. Jeśli przedmiot nie jest zarejestrowany, zwracany stos jest pusty. Pozycja oddalona od zera o więcej niż 30,000,000 bloków wzdłuż osi x lub z albo 20,000,000 wzdłuż osi y oraz dane NBT o głębokości przekraczającej 496 poziomów powodują błąd `bad_argument`. Jeśli inna wtyczka za pomocą `world_guards_set` chroni obszar przed działaniami wtyczek, próba zabronionej zmiany zwraca `conflict` lub false, gdy funkcja informuje, czy coś się zmieniło. Ochrona nie blokuje działań własnych bytów i bloków tej wtyczki, ale uniemożliwia umieszczanie tam nowych.

## live_event

Pobiera oczekujące wywołanie zwrotne dla bloku wtyczki, wywołane przez zmiany wprowadzone przez samą wtyczkę. Najpierw zwraca cel jako `u64` w formacie little-endian, potem dane wejściowe. Zachowuje kolejność światów, a w każdym świecie zaczyna od najstarszego wywołania. Do tego czasu na tej pozycji może już być inny blok. Jeśli kolejka jest pusta, funkcja zwraca 0 bajtów. Po zakończeniu bieżącego wywołania serwer wykonuje nieodebrane wywołania zwrotne oraz `fall_on`, jeśli czeka na jego wynik. Wywołanie `drops` poprzedza `remove` bloku. Tutaj nie odpowiada się na nie, ponieważ wtyczka sama upuszcza stosy. Pierwszeństwo ma informacja o pasażerze, który zsiadł z jednego z bytów wtyczki. Wtedy cel ma wartość 0, po nim następuje kod `LiveCall` dla `entity_dismount` jako `u32` w formacie little-endian i dane wejściowe tego wywołania. Za pomocą `live_entity_place` można umieścić pasażera w innym miejscu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 301 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_event(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Wywołanie zwrotne lub brak danych.

## live_block_get

Stan bloku na podanej pozycji. Jeśli chunk nie jest w pełni wczytany, funkcja zwraca `not_found`. Powyżej i poniżej granic świata zwraca stan powietrza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 302 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_block_get(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Wynik: `u32`. ID stanu bloku nadane w czasie działania serwera.

## live_blocks_read

Stany wszystkich bloków w prostopadłościanie obejmującym najwyżej 4,096 bloków. Jeśli którykolwiek z jego chunków nie jest w pełni wczytany, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 303 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_blocks_read(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `box` | [`layout:BlockBox`](types.md#blockbox) | Prostopadłościan. |

Wynik: `bytes`. Po jednej wartości stanu typu `u32` w formacie little-endian na blok, w kolejności Y, następnie Z, następnie X.

## live_block_set

Ustawia stan bloku na podanej pozycji tak jak `setBlock` z parametrem `flags` w podstawowej wersji gry. Wywołania zwrotne, które ta zmiana powoduje dla bloków wtyczki, czekają na odebranie w `live_event`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 304 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_block_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t flags);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `state` | `u32` | ID stanu bloku nadane w czasie działania serwera. |
| `flags` | [`enum:BlockUpdate`](types.md#blockupdate) | Sposób zastosowania zmiany. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_block_break

Niszczy blok na podanej pozycji tak jak `destroyBlock` w podstawowej wersji gry, z efektem cząsteczkowym i dźwiękiem.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 305 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_block_break(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t drop);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `drop` | `bool` | Czy blok ma upuścić przedmioty tak jak przy zniszczeniu bez użycia narzędzia. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_block_update

Powiadamia sąsiednie bloki lub klientów o zmianie na podanej pozycji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 306 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_block_update(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side, uint32_t source);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `what` | [`enum:LiveUpdate`](types.md#liveupdate) | Odbiorcy powiadomienia. |
| `side` | `u32` | Strona wskazana przez `what`. 0 oznacza dół, 1 górę, 2 północ, 3 południe, 4 zachód, 5 wschód. |
| `source` | `u32` | Stan bloku, który uległ zmianie. |

W razie powodzenia zwraca 0.

## live_signal

Siła sygnału redstone na podanej pozycji, od 0 do 15.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 307 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_signal(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t what, uint32_t side);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `what` | [`enum:LiveSignal`](types.md#livesignal) | Rodzaj sygnału. |
| `side` | `u32` | Strona wskazana przez `what`. 0 oznacza dół, 1 górę, 2 północ, 3 południe, 4 zachód, 5 wschód. |

Zwraca liczbę elementów. Siła sygnału.

## live_signal_set

Ustawia sygnały redstone emitowane przez blok wtyczki. Zastępują one sygnały wynikające ze stanu bloku aż do jego usunięcia. Dla każdego innego bloku funkcja zwraca `bad_argument`. Po wywołaniu zaktualizuj sąsiednie bloki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 308 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_signal_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t weak, uint32_t strong, int32_t analog);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `weak` | `u32` | Wartość `getSignal` dla każdej strony, po 4 bity na stronę. Najmniej znaczące bity odpowiadają stronie 0. |
| `strong` | `u32` | Wartość `getDirectSignal` dla każdej strony, zakodowana w ten sam sposób. |
| `analog` | `i32` | Wartość odczytywana przez komparatory, od 0 do 15, lub -1, aby wyłączyć odczyt. |

W razie powodzenia zwraca 0.

## live_tick_schedule

Planuje tick bloku na podanej pozycji tak jak `scheduleTick`. Jeśli tick tego bloku już tam czeka, pozostaje bez zmian. Gdy inna wtyczka chroni tę pozycję, funkcja zwraca `conflict`, chyba że blok należy do wtyczki wywołującej funkcję.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 309 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_tick_schedule(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t delay, int32_t priority);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `delay` | `u32` | Liczba ticków opóźnienia, najwyżej 72,000. |
| `priority` | `i32` | Priorytet od -3 do 3. Najpierw przetwarzane są najniższe wartości. Zwykły priorytet to 0. |

W razie powodzenia zwraca 0.

## live_block_entity_read

Zapisane dane bytu blokowego na podanej pozycji. Jeśli nie ma tam bytu blokowego, funkcja zwraca `not_found`. Od wersji 1.173 inna wtyczka jest najpierw pytana przez `block_entity_read`, więc wynik obejmuje także to, co trzymała tylko w pamięci. Wtyczka w trakcie wywołania lub bez działającej instancji nie jest pytana. Żadna nie jest pytana, gdy inna wtyczka właśnie pyta tę: wtedy wynikiem jest to, co zapisano ostatnio. Gdy inne wtyczki zajęły w ticku tyle czasu, na ile pozwala watchdog, funkcja zwraca `budget_exceeded`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 310 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_block_entity_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Wynik: `bytes`. Złożony znacznik NBT bez nazwy w formacie binarnym.

## live_block_entity_write

Ustawia dane bytu blokowego na podanej pozycji. Typ i pozycja bytu pozostają bez zmian. W przypadku bytu blokowego wtyczki parametr `client` określa dane, które klienci otrzymują teraz i wraz z chunkiem. W pozostałych przypadkach decydują zasady podstawowej wersji gry. Od wersji 1.173 wtyczka będąca właścicielem cudzego bytu blokowego dowiaduje się o tym przez `block_entity_data`, po `place` bloku. Do tego czasu wywołania pojemnika i magazynu tego bloku zwracają `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 311 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_block_entity_write(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* saved_ptr, size_t saved_len, const uint8_t* client_ptr, size_t client_len, uint32_t send);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `saved` | `bytes` | Dane do zapisania w postaci złożonego znacznika NBT bez nazwy w formacie binarnym. Pomiń, aby pozostawić te dane bez zmian. |
| `client` | `bytes` | Dane dla klientów w postaci złożonego znacznika NBT bez nazwy w formacie binarnym. Pomiń, aby pozostawić te dane bez zmian. |
| `send` | `bool` | Czy od razu wysłać dane graczom, którzy widzą ten chunk. |

W razie powodzenia zwraca 0.

## live_chunk_state

Stopień wczytania chunka. Bit 1 oznacza pełne wczytanie, 2 przetwarzanie ticków bloków, a 4 przetwarzanie ticków bytów. Bit 8 oznacza, że dowolna wtyczka wstrzymała go przez `live_chunk_pause`, od wersji 1.63. Może być ustawiony także dla niewczytanego chunka, więc aby sprawdzić, czy chunk jest wczytany, użyj bitu 1, a nie porównania wyniku z 0.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 312 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_chunk_state(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `chunk_x` | `i32` | Współrzędna X chunka. |
| `chunk_z` | `i32` | Współrzędna Z chunka. |

Zwraca liczbę elementów. Maska bitowa.

## live_worlds

Wszystkie otwarte światy, począwszy od zwykłego świata.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 313 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_worlds(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Wynik: `bytes`. Ich uchwyty, każdy jako `u64` w formacie little-endian.

## live_world

Czas, pogoda i wysokość świata.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 314 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_world(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |

Wynik: [`layout:LiveWorld`](types.md#liveworld). Bieżący stan świata.

## live_clip

Pierwszy blok lub płyn, który przecina odcinek, zgodnie z `Level.clip`. Wzdłuż każdej osi odcinek może mieć najwyżej 4,096 bloków.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 315 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_clip(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `from` | [`layout:Vec3`](types.md#vec3) | Początek odcinka. |
| `to` | [`layout:Vec3`](types.md#vec3) | Koniec odcinka. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Który kształt każdego bloku uwzględnić. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Które płyny uwzględnić. |

Wynik: [`layout:LiveHit`](types.md#livehit). Wynik przecięcia.

## live_collide

Oblicza, jak daleko może przesunąć się prostopadłościan zgodnie z `Entity.collideBoundingBox`. Uwzględnia kolizje z blokami, granicą świata i bytami stanowiącymi przeszkodę, bez wchodzenia na stopnie. Przesunięcie wzdłuż każdej osi może wynosić najwyżej 1,000 bloków, a prostopadłościan wraz z całą trasą ruchu może obejmować najwyżej 33,554,432 bloki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 316 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_collide(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, const uint8_t* motion_ptr, size_t motion_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `box` | [`layout:Aabb`](types.md#aabb) | Prostopadłościan. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Żądane przesunięcie. |
| `entity` | [`handle:entity`](README.md#handles) | Poruszający się byt, który nie zatrzymuje własnego prostopadłościanu, lub 0. Może to być uchwyt null. |

Wynik: [`layout:Vec3`](types.md#vec3). Możliwe przesunięcie.

## live_level_event

Wysyła zdarzenie świata za pomocą `levelEvent` do graczy w pobliżu podanej pozycji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 317 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_level_event(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t event, int32_t data, uint64_t except);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `event` | `i32` | Numer zdarzenia. |
| `data` | `i32` | Dane zdarzenia. |
| `except` | [`handle:player`](README.md#handles) | Gracz, którego należy pominąć przy wysyłaniu, lub 0. Może to być uchwyt null. |

W razie powodzenia zwraca 0.

## live_destroy_progress

Pokazuje postęp niszczenia bloku za pomocą `destroyBlockProgress`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 318 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_destroy_progress(uint64_t ctx, uint64_t world, int32_t breaker, int32_t x, int32_t y, int32_t z, int32_t progress);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `breaker` | `i32` | Identyfikator niszczącego blok. Może to być sieciowe ID bytu lub własna liczba wtyczki mniejsza od 0. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `progress` | `i32` | Od 0 do 9 lub -1, aby usunąć wskaźnik postępu. |

W razie powodzenia zwraca 0.

## live_sound

Odtwarza dźwięk na podanej pozycji dla graczy w pobliżu tak jak `Level.playSound`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 319 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_sound(uint64_t ctx, uint64_t world, uint64_t sound, uint32_t source, const uint8_t* at_ptr, size_t at_len, float volume, float pitch, uint64_t except);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `sound` | [`handle:registry_entry`](README.md#handles) | Zdarzenie dźwiękowe. |
| `source` | [`enum:SoundSource`](types.md#soundsource) | Ustawienie głośności, które ma wpływać na ten dźwięk. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja. |
| `volume` | `f32` | Głośność. Wartość 1 oznacza normalną głośność. |
| `pitch` | `f32` | Wysokość dźwięku. Wartość 1 oznacza normalną wysokość. |
| `except` | [`handle:player`](README.md#handles) | Gracz, którego należy pominąć przy wysyłaniu, lub 0. Może to być uchwyt null. |

W razie powodzenia zwraca 0.

## live_particles

Wyświetla cząsteczki tak jak `ServerLevel.sendParticles`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 320 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_particles(uint64_t ctx, uint64_t world, const uint8_t* particle_ptr, size_t particle_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* spread_ptr, size_t spread_len, float speed, int32_t count, uint32_t far, uint64_t only);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `particle` | `bytes` | Cząsteczka w postaci złożonego znacznika NBT bez nazwy w formacie binarnym. Zawiera `type` i opcje w formacie odczytywanym przez `/particle`. Od wersji API 1.97 `destination` wibracji może być też bytem. Starszy serwer odrzuca to, zwracając `bad_argument`. |
| `at` | [`layout:Vec3`](types.md#vec3) | Środek. |
| `spread` | [`layout:Vec3`](types.md#vec3) | Rozrzut wzdłuż każdej osi. |
| `speed` | `f32` | Prędkość cząsteczek. |
| `count` | `i32` | Liczba cząsteczek lub 0 dla jednej cząsteczki poruszającej się zgodnie z wektorem `spread`. |
| `far` | `bool` | Czy cząsteczki mają być widoczne dla graczy w odległości do 512 bloków zamiast 32. |
| `only` | [`handle:player`](README.md#handles) | Jedyny gracz, który ma zobaczyć cząsteczki, lub 0 dla wszystkich graczy w pobliżu. Może to być uchwyt null. |

W razie powodzenia zwraca 0.

## live_game_event

Powiadamia skalkowe czujniki i innych odbiorców o zdarzeniu gry lub wtyczki. Zwraca `not_found` dla zdarzenia, którego serwer nie zna lub które nie ma ustawień powiadamiania, oraz `wrong_phase`, zanim dane bloków świata będą gotowe. Gdy chunk nie jest wczytany, wywołanie się udaje, ale nikt tego nie słyszy.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 321 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_game_event(uint64_t ctx, uint64_t world, const uint8_t* event_ptr, size_t event_len, const uint8_t* at_ptr, size_t at_len, uint64_t entity);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `event` | `str` | ID zdarzenia w grze. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja. |
| `entity` | [`handle:entity`](README.md#handles) | Sprawca lub 0. Może to być uchwyt null. |

W razie powodzenia zwraca 0.

## live_explode

Wywołuje eksplozję tak jak `Level.explode`. Eksplozja traktuje niewczytane chunki jak powietrze.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 322 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_explode(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `at` | [`layout:Vec3`](types.md#vec3) | Środek. |
| `power` | `f32` | Siła eksplozji. Dla TNT wynosi 4. |
| `fire` | `bool` | Czy po eksplozji ma pozostać ogień. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Wpływ eksplozji na bloki. |
| `source` | [`handle:entity`](README.md#handles) | Sprawca lub 0. Może to być uchwyt null. |
| `damage` | `str` | ID typu obrażeń. Pomiń, aby użyć domyślnego typu obrażeń od eksplozji. |

W razie powodzenia zwraca 0.

## live_drops

Zwraca przedmioty, które upuściłby blok zgodnie z `Block.getDrops`, bez niszczenia bloku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 323 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_drops(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `state` | `u32` | Nadane w czasie działania serwera ID stanu bloku, którego zniszczenie należy zasymulować na tej pozycji. |
| `tool` | `bytes` | Stos użyty do zniszczenia bloku lub brak stosu. |
| `entity` | [`handle:entity`](README.md#handles) | Byt niszczący blok lub 0. Może to być uchwyt null. |

Wynik: `bytes`. Stosy, każdy poprzedzony swoją długością jako `u32` w formacie little-endian.

## live_loot

Losuje łupy z tabeli łupów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 324 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_loot(uint64_t ctx, uint64_t world, const uint8_t* table_ptr, size_t table_len, const uint8_t* at_ptr, size_t at_len, const uint8_t* tool_ptr, size_t tool_len, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `table` | `str` | ID tabeli łupów. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja. |
| `tool` | `bytes` | Narzędzie uwzględniane przy losowaniu w postaci stosu lub brak narzędzia. |
| `entity` | [`handle:entity`](README.md#handles) | Byt uwzględniany przy losowaniu lub 0. Może to być uchwyt null. |

Wynik: `bytes`. Stosy, każdy poprzedzony swoją długością jako `u32` w formacie little-endian.

## live_light

Poziom światła na podanej pozycji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 325 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_light(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t kind);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `kind` | [`enum:LiveLight`](types.md#livelight) | Rodzaj światła. |

Zwraca liczbę elementów. Poziom światła od 0 do 15.

## live_biome

Biom na podanej pozycji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 326 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_biome(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Wynik: `bytes`. ID biomu.

## live_survives

Sprawdza za pomocą `canSurvive`, czy blok w danym stanie mógłby pozostać na podanej pozycji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 327 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_survives(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `state` | `u32` | ID stanu bloku nadane w czasie działania serwera. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_entities

Zwraca znalezione przez `Level.getEntities` byty, których bryły ograniczające stykają się z podanym prostopadłościanem, z pominięciem obserwatorów. Części smoka Endu występują po pozostałych bytach w kategorii `others`. Obsługują je funkcje `live_entity`, `live_entity_hurt`, `live_entity_attacked` i `live_explode`. Wszystkie inne funkcje traktują je jak usunięte byty.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 328 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entities(uint64_t ctx, uint64_t world, const uint8_t* box_ptr, size_t box_len, uint32_t what, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `box` | [`layout:Aabb`](types.md#aabb) | Prostopadłościan. |
| `what` | [`enum:LiveEntities`](types.md#liveentities) | Rodzaje bytów wskazane przez jeden lub więcej bitów. |

Wynik: [`layouts:LiveEntity`](types.md#liveentity). Byty.

## live_entity

Bieżący stan bytu. Jeśli byt już nie istnieje, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 329 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt, w tym również gracz. |

Wynik: [`layout:LiveEntity`](types.md#liveentity). Byt.

## live_entity_by_uuid

Byt o podanym UUID. Może to być również gracz.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 330 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_by_uuid(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID. |

Wynik: [`handle:entity`](README.md#handles). Byt.

## live_entity_spawn

Natychmiast dodaje byt do świata tak jak `addFreshEntity`. Typ bytu zdefiniowany przez wtyczkę nie wymaga danych NBT.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 331 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_spawn(uint64_t ctx, uint64_t world, uint64_t kind, const uint8_t* at_ptr, size_t at_len, const uint8_t* nbt_ptr, size_t nbt_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Typ bytu. |
| `at` | [`layout:Location`](types.md#location) | Pozycja docelowa. Pole `world` jest pomijane. |
| `nbt` | `bytes` | Dane akceptowane przez `/summon` w postaci złożonego znacznika NBT bez nazwy w formacie binarnym lub brak danych. |

Wynik: [`handle:entity`](README.md#handles). Byt.

## live_item_spawn

Upuszcza stos jako byt reprezentujący przedmiot.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 332 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_item_spawn(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, const uint8_t* motion_ptr, size_t motion_len, const uint8_t* stack_ptr, size_t stack_len, int32_t delay, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `at` | [`layout:Vec3`](types.md#vec3) | Pozycja. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Prędkość przedmiotu. |
| `stack` | `bytes` | Stos. |
| `delay` | `i32` | Liczba ticków, przez które nie można podnieść przedmiotu, lub 32767, aby trwale zablokować podnoszenie. |

Wynik: [`handle:entity`](README.md#handles). Byt reprezentujący przedmiot.

## live_entity_remove

Usuwa byt ze świata.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 333 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_remove(uint64_t ctx, uint64_t entity, uint32_t how);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt inny niż gracz. |
| `how` | [`enum:LiveRemove`](types.md#liveremove) | Sposób usunięcia bytu. |

W razie powodzenia zwraca 0.

## live_entity_place

Przenosi byt na podaną pozycję bez sprawdzania, co znajduje się po drodze.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 334 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_place(uint64_t ctx, uint64_t entity, const uint8_t* at_ptr, size_t at_len, uint32_t how);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt, w tym również gracz. |
| `at` | [`layout:Location`](types.md#location) | Pozycja docelowa i kierunek, w którym ma być zwrócony byt. Pole `world` musi wskazywać bieżący świat bytu lub mieć wartość 0. |
| `how` | [`enum:LivePlace`](types.md#liveplace) | Sposób przeniesienia bytu. |

W razie powodzenia zwraca 0.

## live_entity_move

Przesuwa byt o zadaną odległość tak jak `Entity.move`. Uwzględnia kolizje z przeszkodami, efekty bloków i skutki upadku. Przesunięcie wzdłuż każdej osi może wynosić najwyżej 1,000 bloków, a bryła ograniczająca bytu wraz z całą trasą ruchu może obejmować najwyżej 33,554,432 bloki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 335 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_move(uint64_t ctx, uint64_t entity, uint32_t mover, const uint8_t* motion_ptr, size_t motion_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt inny niż gracz. |
| `mover` | [`enum:LiveMover`](types.md#livemover) | Źródło ruchu bytu. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Przesunięcie. |

Wynik: [`layout:Vec3`](types.md#vec3). Rzeczywiste przesunięcie.

## live_entity_motion

Ustawia prędkość bytu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 336 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_motion(uint64_t ctx, uint64_t entity, const uint8_t* motion_ptr, size_t motion_len, uint32_t sync);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt, w tym również gracz. |
| `motion` | [`layout:Vec3`](types.md#vec3) | Prędkość w blokach na tick. |
| `sync` | `bool` | Czy od razu wysłać prędkość do klientów (`hurtMarked`). |

W razie powodzenia zwraca 0.

## live_entity_set

Ustawia zapisywalną wartość liczbową bytu. Zapis w polu tylko do odczytu zwraca `unsupported`. Pola od `interested` przyjmują 0 lub 1 albo liczbę całkowitą ze swojego zakresu. Działają tak, jak zrobiłaby to SI samego moba, która może je znów zmienić w następnym ticku. Zwracają te same błędy co w `live_entity_get`, a także `conflict`, gdy moba chroni inna wtyczka lub gdy musi on najpierw coś zrobić, na przykład pić.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 337 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_set(uint64_t ctx, uint64_t entity, uint32_t what, double value);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt, w tym również gracz. |
| `what` | [`enum:LiveField`](types.md#livefield) | Wybór wartości. |
| `value` | `f64` | Nowa wartość. Jeśli właściwość ma typ logiczny (true lub false), podaj 0 lub 1. |

W razie powodzenia zwraca 0.

## live_entity_read

Zapisane dane bytu w postaci wyświetlanej przez `/data get entity`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 338 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_read(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt, w tym również gracz. |

Wynik: `bytes`. Złożony znacznik NBT bez nazwy w formacie binarnym.

## live_entity_write

Scala podane dane z danymi bytu tak jak `/data merge entity`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 339 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_write(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt inny niż gracz. |
| `nbt` | `bytes` | Złożony znacznik NBT bez nazwy w formacie binarnym. |

W razie powodzenia zwraca 0.

## live_entity_kept

Zwraca dane, które wtyczka przechowuje w bycie. W przypadku bytu typu zdefiniowanego przez tę wtyczkę są to dane z najwyższego poziomu NBT bytu, również te z `/summon`, struktur i zapisanych chunków, z wyjątkiem danych zapisywanych przez każdy byt oraz wartości synchronizowanych.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 340 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_kept(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt, w tym również gracz. |

Wynik: `bytes`. Złożony znacznik NBT bez nazwy w formacie binarnym ustawiony przez `live_entity_keep` lub brak danych.

## live_entity_keep

Przechowuje własne dane wtyczki w bycie. Dane są zapisywane wraz z bytem. Jeśli jego typ zdefiniowała ta wtyczka, trafiają na najwyższy poziom NBT bytu. W pozostałych przypadkach trafiają pod klucz złożony z `calcite:` i ID wtyczki w polu danych niestandardowych `data`. We własnym bycie wtyczki klucze zapisywane przez każdy byt również trafiają do `data`. Klucze o nazwach takich jak pola danych synchronizowanych są pomijane, ponieważ ustawia je `live_entity_slot`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 341 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_keep(uint64_t ctx, uint64_t entity, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt, w tym również gracz. |
| `nbt` | `bytes` | Złożony znacznik NBT bez nazwy w formacie binarnym. Pomiń, aby nie przechowywać żadnych danych. |

W razie powodzenia zwraca 0.

## live_entity_client

Ustawia dane, które od tej chwili klient otrzyma po standardowych pakietach bytu, gdy zacznie widzieć byt typu zdefiniowanego przez wtyczkę. Dane nie są zapisywane. Gracze w pobliżu nowego bytu widzą go już w chwili dodania przez `live_entity_spawn`. Pobierz ich listę za pomocą `live_watchers` i samodzielnie wyślij im dane.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 342 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_client(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt. |
| `channel` | `str` | Kanał do wysyłania niestandardowych danych. |
| `payload` | `bytes` | Przesyłane dane. |

W razie powodzenia zwraca 0.

## live_entity_slot

Ustawia slot synchronizowanych danych bytu typu zdefiniowanego przez wtyczkę.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 343 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_slot(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* value_ptr, size_t value_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt. |
| `slot` | `u32` | Indeks slotu w polu `data` typu bytu, liczony od 0. |
| `value` | `bytes` | Wartość zapisana w formacie używanym przez kodek slotu do transmisji sieciowej. |

W razie powodzenia zwraca 0.

## live_entity_hurt

Zadaje bytowi obrażenia tak jak `hurtServer`. Funkcje obsługi zdarzenia `entity_damage` w innych wtyczkach mogą je zmienić lub anulować, o ile mechanizmy ochrony tych wtyczek nie zablokowały ich wcześniej. W przypadku bytu typu zdefiniowanego przez wtyczkę funkcja zamiast tego uruchamia jego wywołanie zwrotne `hurt`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 344 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_hurt(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, float amount, uint64_t source, uint64_t direct);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt, w tym również gracz. |
| `damage` | `str` | ID typu obrażeń. |
| `amount` | `f32` | Wielkość obrażeń. |
| `source` | [`handle:entity`](README.md#handles) | Sprawca obrażeń lub 0. Może to być uchwyt null. |
| `direct` | [`handle:entity`](README.md#handles) | Byt, który zadał cios, lub 0. Może to być uchwyt null. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_entity_ride

Sprawia, że jeden byt staje się pasażerem drugiego, tak jak w `startRiding`. Zwraca false, jeśli się to nie udało, np. gdy inna wtyczka chroni którykolwiek z bytów. Nawet wtedy pasażer może zsiąść.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 345 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_ride(uint64_t ctx, uint64_t entity, uint64_t vehicle, uint32_t force);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt, w tym również gracz. |
| `vehicle` | [`handle:entity`](README.md#handles) | Pojazd lub 0, aby zsiąść. Może to być uchwyt null. |
| `force` | `bool` | Czy pozwolić bytowi wsiąść, nawet gdy sam nie mógłby tego zrobić. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_entity_riders

Byty jadące na danym bycie w kolejności pasażerów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 346 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_riders(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt. |

Wynik: `bytes`. Ich uchwyty, każdy jako `u64` w formacie little-endian.

## live_entity_stack

Zwraca przedmioty trzymane lub noszone przez byt albo stos, który byt reprezentuje lub wyświetla.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 347 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_stack(uint64_t ctx, uint64_t entity, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt. |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | Położenie stosu. |

Wynik: `bytes`. Stos lub brak stosu.

## live_entity_stack_set

Ustawia przedmioty trzymane lub noszone przez byt albo stos, który byt reprezentuje lub wyświetla. Gracze, którzy widzą byt, od razu otrzymują aktualizację.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 348 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_stack_set(uint64_t ctx, uint64_t entity, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt. |
| `slot` | [`enum:LiveSlot`](types.md#liveslot) | Położenie stosu. |
| `stack` | `bytes` | Stos lub brak stosu. |

W razie powodzenia zwraca 0.

## live_watchers

Gracze, którzy widzą dany byt.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 349 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_watchers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt. Gracz widzi również siebie. |

Wynik: `bytes`. Ich uchwyty, każdy jako `u64` w formacie little-endian.

## live_chunk_watchers

Gracze, którzy widzą dany chunk.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 350 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_chunk_watchers(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `chunk_x` | `i32` | Współrzędna X chunka. |
| `chunk_z` | `i32` | Współrzędna Z chunka. |

Wynik: `bytes`. Ich uchwyty, każdy jako `u64` w formacie little-endian.

## live_player

Bieżący stan gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 351 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |

Wynik: [`layout:LivePlayer`](types.md#liveplayer). Gracz.

## live_player_stack

Stos w ekwipunku gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 352 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_stack(uint64_t ctx, uint64_t player, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `slot` | `u32` | Numer slotu. Sloty od 0 do 35 tworzą ekwipunek, począwszy od paska szybkiego dostępu. Sloty od 36 do 39 odpowiadają kolejno stopom, nogom, tułowiowi i głowie, a 40 drugiej ręce. |

Wynik: `bytes`. Stos lub brak stosu.

## live_player_stack_set

Ustawia stos w ekwipunku gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 353 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_stack_set(uint64_t ctx, uint64_t player, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `slot` | `u32` | Slot zgodnie z numeracją w `live_player_stack`. |
| `stack` | `bytes` | Stos lub brak stosu. |

W razie powodzenia zwraca 0.

## live_player_give

Umieszcza stos w ekwipunku gracza za pomocą `Inventory.add`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 354 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_give(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `stack` | `bytes` | Stos. |
| `drop` | `bool` | Czy upuścić u stóp gracza przedmioty, które się nie zmieściły. |

Wynik: `bytes`. Stos przedmiotów, które się nie zmieściły i nie zostały upuszczone, lub brak stosu.

## live_player_cooldown

Odczytuje i ustawia czas, przez który gracz nie może użyć przedmiotu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 355 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_cooldown(uint64_t ctx, uint64_t player, uint32_t item, int32_t ticks);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `item` | `u32` | ID przedmiotu nadane w czasie działania serwera. |
| `ticks` | `i32` | Liczba ticków od teraz lub -1, aby pozostawić czas bez zmian. `bad_argument`, jeśli koniec wykracza poza zakres zegara. |

Zwraca liczbę elementów. Liczba ticków, które pozostały przed wywołaniem funkcji.

## live_player_grant

Zalicza graczowi kryterium postępu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 356 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_grant(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `advancement` | `str` | ID postępu. |
| `criterion` | `str` | Kryterium. Pomiń, aby zaliczyć wszystkie kryteria. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_player_stat_add

Zwiększa wartość statystyki gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 357 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_stat_add(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, int32_t amount);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `kind` | `str` | Typ statystyki, np. `minecraft:used`. |
| `name` | `str` | Co zlicza statystyka, np. `minecraft:stick`. |
| `amount` | `i32` | Wartość do dodania. |

W razie powodzenia zwraca 0.

## live_player_using

Rozpoczyna lub przerywa używanie przez gracza trzymanego przedmiotu. Używanie trwa przez czas określony dla przedmiotu, a jeśli przedmiot nie ma określonego czasu użycia, do chwili, gdy wtyczka je przerwie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 358 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_using(uint64_t ctx, uint64_t player, uint32_t hand, uint32_t on);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `hand` | `u32` | 0 oznacza główną rękę, a 1 drugą. |
| `on` | `bool` | Czy rozpocząć używanie przedmiotu. |

W razie powodzenia zwraca 0.

## live_menu_open

Otwiera graczowi menu wtyczki i zamyka poprzednie menu. Jeśli podano tytuł, a klient gracza nie zna typu menu, funkcja zwraca `unsupported`. Wtyczka otrzymuje informacje o działaniach gracza w menu w postaci wywołań `menu_click`, `menu_button` i `menu_close` w trybie live.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 359 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_menu_open(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `menu` | [`handle:registry_entry`](README.md#handles) | Typ menu. |
| `title` | `bytes` | Tytuł w postaci komponentu tekstowego NBT bez nazwy w formacie binarnym. Jeśli wtyczka wysyła własny pakiet, pomiń tytuł, aby serwer nie wysyłał pakietu. |

Zwraca liczbę elementów. Numer okna.

## live_menu_slots

Określa całą zawartość otwartego przez gracza menu wtyczki. Klient otrzymuje tylko te dane, których jeszcze nie ma.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 360 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_menu_slots(uint64_t ctx, uint64_t player, const uint8_t* stacks_ptr, size_t stacks_len, const uint8_t* carried_ptr, size_t carried_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `stacks` | `bytes` | Stos z każdego slotu poprzedzony swoją długością jako `u32` w formacie little-endian. |
| `carried` | `bytes` | Stos na kursorze lub brak stosu. |

W razie powodzenia zwraca 0.

## live_menu_slot

Wysyła jeden stos z otwartego przez gracza menu wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 361 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_menu_slot(uint64_t ctx, uint64_t player, int32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `slot` | `i32` | Slot lub -1 dla kursora. |
| `stack` | `bytes` | Stos lub brak stosu. |

W razie powodzenia zwraca 0.

## live_menu_number

Wysyła jedną z wartości liczbowych otwartego przez gracza menu wtyczki (`ContainerData`).

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 362 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_menu_number(uint64_t ctx, uint64_t player, uint32_t index, int32_t value);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `index` | `u32` | Wybór wartości. |
| `value` | `i32` | Liczba od -32768 do 32767. |

W razie powodzenia zwraca 0.

## live_menu_close

Zamyka otwarte przez gracza menu wtyczki bez wywoływania `menu_close` w trybie live.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 363 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_menu_close(uint64_t ctx, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |

W razie powodzenia zwraca 0.

## live_container

Pojemnik powiązany z blokiem na podanej pozycji, np. skrzynia. W przypadku podwójnej skrzyni obejmuje obie połowy. Jeśli nie ma tam pojemnika, funkcja zwraca `not_found`. Działa też dla bloku innej wtyczki z polami `container` i `container_shared` w definicji: odpowiada instancja tamtej wtyczki, tak jak lejowi. Zwraca liczbę slotów. Dla pojemnika należącego do tej samej wtyczki, a także dla pojemnika innej wtyczki w czasie, gdy ta wtyczka sama odpowiada na takie wywołanie, zwraca `not_found`. Dotarcie do pojemników innej wtyczki jest dostępne od API wtyczek 1.64; wywołujący, który obsługuje starsze serwery, powinien najpierw sprawdzić, że `abi_version()` wynosi co najmniej `0x10040` (1.64). To i pozostałe wywołania dotyczące pojemników zwracają `budget_exceeded`, gdy wyczerpał się czas w ticku na inne wtyczki i dlatego tamta nie została zapytana, oraz `service_failed`, gdy została zapytana i zawiodła. Wtyczka z `api_version` poniżej 1.138 w obu przypadkach otrzymuje `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 364 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_container(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Zwraca liczbę elementów. Liczba slotów.

## live_container_read

Zawartość slotów pojemnika.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 365 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_container_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Wynik: `bytes`. Dla każdego zajętego slotu kolejno jego numer i długość stosu jako wartości `u32` w formacie little-endian, a następnie sam stos.

## live_container_set

Ustawia zawartość slotu pojemnika i powiadamia obserwatorów. Funkcja zwraca `conflict`, jeśli inna wtyczka chroni pojemnik lub dowolną połowę podwójnej skrzyni. Zwraca `service_failed`, gdy wtyczka, do której należy pojemnik, nie zdołała przyjąć stosu, choć mogła go najpierw zapisać.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 366 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_container_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `slot` | `u32` | Slot. |
| `stack` | `bytes` | Stos lub brak stosu. |

W razie powodzenia zwraca 0.

## live_container_side

Sloty pojemnika dostępne z danej strony.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 367 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_container_side(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Strona bloku. 0 oznacza dół, 1 górę, 2 północ, 3 południe, 4 zachód, 5 wschód. |

Wynik: `bytes`. Numer każdego slotu jako `u32` w formacie little-endian.

## live_container_may

Sprawdza, czy można włożyć stos do slotu pojemnika lub go z niego wyjąć.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 368 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_container_may(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t slot, const uint8_t* stack_ptr, size_t stack_len, uint32_t side, uint32_t take);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `slot` | `u32` | Slot. |
| `stack` | `bytes` | Stos. |
| `side` | `u32` | Strona, przez którą przechodzi stos, lub 6, jeśli nie określono strony. |
| `take` | `bool` | Czy chodzi o wyjęcie stosu. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_tag

Zawartość tagu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 369 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_tag(uint64_t ctx, const uint8_t* registry_ptr, size_t registry_len, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `registry` | `str` | Rejestr, np. `minecraft:item`. |
| `tag` | `str` | ID tagu bez znaku `#`. |

Wynik: `bytes`. ID poszczególnych wpisów nadane w czasie działania serwera, każde jako `u32` w formacie little-endian, w kolejności wpisów w tagu.

## live_resources

Pliki z paczek danych w podanym folderze i jego podfolderach.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 370 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_resources(uint64_t ctx, const uint8_t* folder_ptr, size_t folder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `folder` | `str` | Folder w każdej przestrzeni nazw, np. `recipe` lub `recipe/crafting`. |

Wynik: `bytes`. Posortowane ID plików wraz z folderem i rozszerzeniem, np. `create:recipe/crafting/shaft.json`, każde zakończone bajtem zerowym.

## live_resource

Plik z paczki danych o najwyższym priorytecie spośród paczek zawierających ten plik.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 371 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_resource(uint64_t ctx, const uint8_t* id_ptr, size_t id_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `id` | `str` | Plik o nazwie zwracanej przez `live_resources`. |

Wynik: `bytes`. Zawartość pliku.

## live_item

Domyślne komponenty przedmiotu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 372 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_item(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `item` | `u32` | ID przedmiotu nadane w czasie działania serwera. |

Wynik: `bytes`. Złożony znacznik NBT bez nazwy w formacie binarnym, w którym kluczem każdego komponentu jest jego ID, tak jak w paczkach danych.

## live_burn_time

Czas spalania przedmiotu jako paliwa w piecu lub 0, jeśli przedmiot nie jest paliwem.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 373 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_burn_time(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `stack` | `bytes` | Stos. |

Zwraca liczbę elementów. Liczba ticków.

## live_act

Wykonuje bez udziału gracza czynność, jaką gracz wykonałby ze stosem w ręce. Może użyć przedmiotu, zniszczyć nim blok lub uderzyć byt. Z funkcji obsługi innych wtyczek wywołuje tylko te dla zdarzeń `entity_damage` i `entity_heal`. Jeśli inne wtyczki chronią cel przed zmianami wprowadzanymi przez wtyczki, funkcja niczego nie zmienia i zwraca 0 oraz niezmieniony stos. Czynność nie wpływa na statystyki ani postępy, zabite byty nie dają doświadczenia, a wykonawca nie przeszkadza w stawianiu bloku. Użycie lub zniszczenie bloku wtyczki nie wywołuje dla niego `use`, `before_break` ani `break`. Czynność wymagająca czasu, np. jedzenie lub napinanie łuku, jedynie się rozpoczyna. Funkcja zwraca wtedy 1 i niezmieniony stos. Przedmioty upuszczone przez zniszczony blok lub zabitego moba pozostają w świecie gry. Zdarzenie `living_drops` następuje po zakończeniu wywołania.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 374 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_act(uint64_t ctx, uint64_t world, const uint8_t* act_ptr, size_t act_len, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `act` | [`layout:LiveAct`](types.md#liveact) | Rodzaj czynności, miejsce jej wykonania i wykonawca. |
| `stack` | `bytes` | Stos w głównej ręce lub brak stosu. |

Wynik: `bytes`. Wynik czynności. Najpierw 1 jako `u32` w formacie little-endian, jeśli czynność odniosła skutek, w przeciwnym razie 0. Następnie długość stosu pozostałego w ręce i sam stos, a dalej w tym samym formacie każdy stos, który trafiłby do ekwipunku gracza.

## live_stack_encode

Koduje stos w formacie używanym w pakietach gry (`ItemStack.OPTIONAL_STREAM_CODEC`), aby można go było umieścić w przesyłanych danych.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 375 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_stack_encode(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `stack` | `bytes` | Stos. |

Wynik: `bytes`. Bajty reprezentujące stos w pakiecie.

## live_stack_decode

Odczytuje stos w formacie używanym w pakietach gry. Jeśli ciąg bajtów nie zaczyna się od stosu, funkcja zwraca `bad_argument`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 376 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_stack_decode(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `data` | `bytes` | Ciąg bajtów, który może zawierać dodatkowe dane po stosie. |

Wynik: `bytes`. Liczba bajtów zajętych przez stos jako `u32` w formacie little-endian, a następnie sam stos.

## live_stack_json

Odczytuje stos z danych JSON w formacie używanym w paczkach danych, np. do zapisu wyniku receptury. Format obejmuje pola `id`, `count` i `components`. Jeśli odczyt się nie powiedzie, funkcja zwraca `bad_argument`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 377 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_stack_json(uint64_t ctx, const uint8_t* json_ptr, size_t json_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `json` | `str` | Dane JSON. |

Wynik: `bytes`. Stos.

## live_may_build

Sprawdza za pomocą `mayInteract`, czy gracz może zmienić blok na podanej pozycji w swoim świecie. Pozycja musi leżeć poza strefą ochrony miejsca odrodzenia, chyba że gracz jest operatorem. Musi też leżeć w granicach świata i żadna wtyczka nie może blokować tam graczowi stawiania ani niszczenia bloków przez `world_guards_set`. Funkcja pomija tryb gry gracza. Do jego sprawdzenia służy `live_may_use`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 378 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_may_build(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_craft

Ustala, co można wytworzyć z przedmiotów w siatce wytwarzania. Uwzględnia też specjalne receptury gry, np. fajerwerki, barwienie i naprawy. Jeśli nic nie można wytworzyć, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 379 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_craft(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat, z którego receptura mapy odczytuje dane map. |
| `width` | `u32` | Szerokość siatki od 1 do 16. |
| `height` | `u32` | Wysokość siatki od 1 do 16. |
| `grid` | `bytes` | Stosy z siatki wiersz po wierszu. Każdy stos poprzedza jego długość jako `u32` w formacie little-endian. |

Wynik: `bytes`. ID receptury poprzedzone długością jako `u32` w formacie little-endian, następnie w tym samym formacie wynik wytwarzania, a dalej dla każdego slotu siatki to, co po jednokrotnym użyciu receptury zastępuje pobrany przedmiot. Jeśli przedmiot został całkowicie zużyty, wartość jest pusta.

## live_player_stacks

Wszystkie stosy w ekwipunku gracza.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 380 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_stacks(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |

Wynik: `bytes`. Stosy ze slotów od 0 do 40 zgodnie z numeracją w `live_player_stack`, każdy poprzedzony swoją długością jako `u32` w formacie little-endian.

## live_block_shape

Zwraca stan, jaki przyjąłby blok na podanej pozycji po zmianie kształtu sąsiedniego bloku zgodnie z `updateShape`. Funkcja nie zmienia stanu, ale blok może jak zwykle zaplanować tick na tej pozycji.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 381 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_block_shape(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint32_t side);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `state` | `u32` | Stan bloku. |
| `side` | `u32` | Strona, po której znajduje się sąsiedni blok. 0 oznacza dół, 1 górę, 2 północ, 3 południe, 4 zachód, 5 wschód. |

Zwraca liczbę elementów. Wynikowy stan bloku.

## live_block_entity_client

Dane dowolnego bytu blokowego wysyłane do klientów. Obejmują wynik `getUpdateTag` wraz z `id` bytu. Jeśli nie ma tam bytu blokowego, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 382 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_block_entity_client(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Wynik: `bytes`. Złożony znacznik NBT bez nazwy.

## live_portal_exit

Zwraca miejsce, do którego prowadzi przejście przez wskazany blok portalu do Netheru. Serwer musi wczytać chunki i utworzyć portal po drugiej stronie, jeśli go tam nie ma. Nie może tego zrobić w trakcie wywołania, więc pierwsze wywołanie zwraca `conflict` i zleca ustalenie miejsca wyjścia pod koniec ticka, przed `tick_end`. Przez kolejne 100 ticków ponowienie tego samego wywołania zwraca wynik. Jeśli portal donikąd nie prowadzi, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 383 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_portal_exit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat, w którym znajduje się portal. |
| `x` | `i32` | Współrzędna X bloku portalu. |
| `y` | `i32` | Współrzędna Y. |
| `z` | `i32` | Współrzędna Z. |
| `side` | `u32` | Kierunek, w którym patrzy byt wchodzący do portalu. 2 oznacza północ, 3 południe, 4 zachód, 5 wschód. |

Wynik: [`layout:LivePortalExit`](types.md#liveportalexit). Miejsce wyjścia z portalu.

## live_entity_effect

Natychmiast nadaje żywemu bytowi, w tym graczowi, efekt za pomocą `addEffect` lub usuwa jeden albo wszystkie efekty za pomocą `removeEffect` i `removeAllEffects`. Zwraca informację, czy efekty bytu się zmieniły.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 384 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_effect(uint64_t ctx, uint64_t entity, const uint8_t* effect_ptr, size_t effect_len, int32_t ticks, int32_t amplifier, uint32_t flags);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt. |
| `effect` | `str` | ID efektu. Pomiń, aby usunąć wszystkie efekty, gdy `ticks` wynosi 0. |
| `ticks` | `i32` | Czas trwania efektu. Wartość -1 oznacza efekt bezterminowy, a 0 usuwa efekt. |
| `amplifier` | `i32` | Poziom efektu pomniejszony o jeden, od 0 do 255. |
| `flags` | `u32` | Bit 1 oznacza efekt otoczenia, np. z magicznej latarni, 2 cząsteczki, a 4 ikonę. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_fluid_tick

Planuje tick płynu na podanej pozycji lub usuwa oczekujące tam ticki płynu. Jeśli nie ma tam płynu, nic się nie dzieje. Gdy inna wtyczka chroni tę pozycję, funkcja zwraca `conflict`, chyba że znajdujący się tam blok należy do wtyczki wywołującej funkcję.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 385 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_fluid_tick(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, int32_t delay);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `delay` | `i32` | Liczba ticków opóźnienia lub -1, aby usunąć oczekujące ticki. |

W razie powodzenia zwraca 0.

## live_scores

Wyniki dla danego celu na tablicy wyników. Jeśli taki cel nie istnieje, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 386 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_scores(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `objective` | `str` | Nazwa celu. |

Wynik: `bytes`. Tytuł celu w postaci komponentu tekstowego NBT bez nazwy, poprzedzony długością jako `u32` w formacie little-endian. Następnie dla każdego wyniku nazwa gracza lub UUID bytu, do którego należy wynik, poprzedzone długością w tym samym formacie, oraz wynik jako `i32` w formacie little-endian.

## live_objective_add

Dodaje cel do tablicy wyników. Jeśli cel o tej nazwie już istnieje, funkcja zwraca false i pozostawia go bez zmian. Jeśli kryterium jest nieznane, zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 387 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_objective_add(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* criterion_ptr, size_t criterion_len, const uint8_t* title_ptr, size_t title_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Nazwa celu. |
| `criterion` | `str` | Kryterium zliczania. Użyj `dummy`, jeśli wynik będzie ustawiany wyłącznie ręcznie. |
| `title` | `bytes` | Tytuł celu w postaci komponentu tekstowego NBT bez nazwy. Pomiń, aby użyć nazwy celu. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_score_set

Ustawia wynik. Jeśli taki cel nie istnieje, funkcja zwraca `not_found`. Zwraca `conflict`, jeśli gra sama zlicza kryterium celu, np. `health`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 388 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_score_set(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, int32_t value);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `objective` | `str` | Nazwa celu. |
| `holder` | `str` | Właściciel wyniku. Może to być nazwa gracza lub dowolny inny tekst. |
| `value` | `i32` | Wynik. |

W razie powodzenia zwraca 0.

## live_player_stat_value

Odczytuje statystykę gracza. Jeśli statystyka nie zliczyła jeszcze żadnego zdarzenia, zwraca 0. Jeśli jest nieznana, zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 389 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_stat_value(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `kind` | `str` | Typ statystyki, np. `minecraft:custom` lub `minecraft:used`. |
| `name` | `str` | Co zlicza statystyka. |

Zwraca liczbę elementów. Wartość statystyki.

## live_text_resolve

Za pomocą `ComponentUtils.resolve` zastępuje w komponencie tekstowym odwołania do wyników, selektory i odwołania do danych NBT odpowiadającymi im wartościami, tak jak zrobiłby to blok poleceń na podanej pozycji. Jeśli któregoś elementu nie da się odczytać, funkcja zwraca `bad_argument`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 390 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_text_resolve(uint64_t ctx, uint64_t world, const uint8_t* text_ptr, size_t text_len, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `text` | `bytes` | Tekst w postaci komponentu tekstowego NBT bez nazwy. |
| `x` | `i32` | Współrzędna X bloku, dla którego przetwarzany jest tekst. |
| `y` | `i32` | Współrzędna Y. |
| `z` | `i32` | Współrzędna Z. |

Wynik: `bytes`. Tekst w postaci komponentu tekstowego NBT bez nazwy.

## live_entity_level

Przenosi byt, w tym gracza, na podaną pozycję w innym świecie za pomocą `teleportTo`. Byt zsiada ze swojego pojazdu i zabiera wszystkich własnych pasażerów. Po przeniesieniu przez pewien czas nie może korzystać z portalu (`setPortalCooldown`). Funkcja zwraca `not_found`, jeśli docelowy chunk nie jest w pełni wczytany, lub `conflict`, jeśli wtyczka blokuje teleportację gracza albo byt już jest w docelowym świecie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 391 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_level(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* at_ptr, size_t at_len, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt. |
| `world` | [`handle:world`](README.md#handles) | Świat docelowy. |
| `at` | [`layout:Location`](types.md#location) | Pozycja docelowa. Pole `world` jest pomijane. |

Wynik: [`handle:entity`](README.md#handles). Byt w świecie docelowym. Nie używaj już poprzedniego uchwytu. Zachowuje on ważność tylko w przypadku gracza.

## live_entity_box

Ustawia bryłę ograniczającą bytu typu zdefiniowanego przez wtyczkę za pomocą `setBoundingBox`. Do następnej zmiany bryła porusza się razem z bytem i zachowuje stałe położenie względem niego. Tak jak w podstawowej wersji gry, wyszukiwanie bytów w prostopadłościanie odnajduje ten byt tylko wtedy, gdy jego pozycja znajduje się w odległości najwyżej 2 bloków od sekcji o boku 16 bloków, z którymi styka się przeszukiwany prostopadłościan. Bryła nie jest zapisywana.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 392 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_box(uint64_t ctx, uint64_t entity, const uint8_t* box_ptr, size_t box_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt. |
| `box` | [`layout:Aabb`](types.md#aabb) | Prostopadłościan we współrzędnych świata, obejmujący najwyżej 33,554,432 bloki. |

W razie powodzenia zwraca 0.

## live_entity_seat

Ustawia pozycję stóp pasażera na bycie typu zdefiniowanego przez wtyczkę, zastępując domyślną pozycję siedzenia. Jeśli pasażer już jedzie, trafia w to miejsce od razu, a następnie w każdym ticku aż do kolejnej zmiany pozycji lub zejścia z pojazdu. Dla przyszłego pasażera ustaw pozycję przed wywołaniem `live_entity_ride`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 393 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_seat(uint64_t ctx, uint64_t vehicle, uint64_t rider, const uint8_t* offset_ptr, size_t offset_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `vehicle` | [`handle:entity`](README.md#handles) | Pojazd, którym pasażer jedzie lub do którego zaraz wsiądzie. |
| `rider` | [`handle:entity`](README.md#handles) | Pasażer, w tym również gracz. |
| `offset` | [`layout:Vec3`](types.md#vec3) | Przesunięcie od pozycji pojazdu do stóp pasażera, bez obrotu wraz z pojazdem i bez odejmowania przesunięcia wynikającego ze sposobu mocowania pasażera. |

W razie powodzenia zwraca 0.

## live_entity_held

Zwraca przesunięcie od stóp pasażera do punktu mocowania go do pojazdu zgodnie z `getVehicleAttachmentPoint`, z uwzględnieniem obrotu. Odejmij to przesunięcie od pozycji siedzenia, aby uzyskać pozycję stóp.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 394 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_held(uint64_t ctx, uint64_t rider, uint64_t vehicle, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `rider` | [`handle:entity`](README.md#handles) | Pasażer, w tym również gracz. |
| `vehicle` | [`handle:entity`](README.md#handles) | Pojazd, którym pasażer jedzie lub ma jechać. |

Wynik: [`layout:Vec3`](types.md#vec3). Przesunięcie.

## live_entity_spawn_data

Określa, co zamiast `add_entity` otrzymują klienci znający typ bytu wtyczki, gdy zaczynają go widzieć. Jest to niestandardowy komunikat zawierający treść `add_entity` z ID bytu na początku, a następnie podane tu dane. Komunikat nie jest zapisywany. Gracze w pobliżu bytu dodanego przez `live_entity_spawn` otrzymują jego pakiety po zakończeniu wywołania w trybie live, przed innymi danymi wysyłanymi w tym wywołaniu. Dlatego ustaw komunikat zaraz po dodaniu bytu. Gracze, którzy już widzą byt, niczego nie otrzymują.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 395 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_spawn_data(uint64_t ctx, uint64_t entity, const uint8_t* channel_ptr, size_t channel_len, const uint8_t* payload_ptr, size_t payload_len, uint32_t when_seen);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt. |
| `channel` | `str` | Kanał danych niestandardowych. Pomiń, aby przywrócić `add_entity`. |
| `payload` | `bytes` | Dane następujące po treści `add_entity`. |
| `when_seen` | `bool` | Czy pobierać dane za pomocą wywołania `entity_seen` w trybie live za każdym razem, gdy gracz zaczyna widzieć byt. W takim przypadku podane tu dane są przeznaczone tylko dla graczy, którzy zobaczą byt przed końcem bieżącego wywołania w trybie live, i mogą być puste. |

W razie powodzenia zwraca 0.

## live_entity_numbered

Byt o podanym sieciowym ID w danym świecie, w tym również gracz, zgodnie z `Level.getEntity`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 396 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_numbered(uint64_t ctx, uint64_t world, int32_t id, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `id` | `i32` | Sieciowe ID. |

Wynik: [`handle:entity`](README.md#handles). Byt.

## live_entity_extra

Dodaje bytowi, który nie należy do wtyczki, synchronizowaną wartość za ostatnią wartością zdefiniowaną dla jego klasy w podstawowej wersji gry, podobnie jak `defineId` w modzie. Może też zaktualizować tę wartość. Jeśli wartość się zmieniła, pod koniec ticka trafia w osobnym pakiecie do graczy, którzy widzą byt, w tym do samego gracza, którego dotyczy. Otrzymują ją również gracze, którzy zobaczą byt później. Dane trafiają tylko do klientów obsługujących typy bytów, przedmioty lub bloki wtyczki. Wartość nie jest zapisywana, a po przeniesieniu do innego świata byt jest traktowany jako nowy.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 397 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_extra(uint64_t ctx, uint64_t entity, uint32_t place, uint32_t serializer, const uint8_t* value_ptr, size_t value_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt, w tym również gracz. |
| `place` | `u32` | Indeks wartości. Wartość 0 wskazuje pierwszą po ostatniej wartości zdefiniowanej dla tej klasy w podstawowej wersji gry. |
| `serializer` | `u32` | Sieciowe ID serializatora zgodnie z numeracją klientów. |
| `value` | `bytes` | Wartość zapisana przez serializator. Pomiń, aby zakończyć jej wysyłanie. Klienci, którzy już otrzymali wartość, zachowają ją. |

W razie powodzenia zwraca 0.

## live_entity_watch

Włącza dodatkowe wywołania w trybie live dla danego typu bytów z podstawowej wersji gry. Może to być typ moba, wagonika lub łodzi albo typ reprezentujący upuszczone przedmioty. Ustawienie obowiązuje do końca działania instancji. Po zakończeniu tego wywołania wtyczka otrzyma `entity_load` także dla już istniejących bytów.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 398 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_watch(uint64_t ctx, uint64_t kind, uint32_t what);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `kind` | [`handle:registry_entry`](README.md#handles) | Typ bytu z podstawowej wersji gry. |
| `what` | `u32` | Bity `LiveWatch` lub 0, aby wyłączyć wszystkie. |

W razie powodzenia zwraca 0.

## live_block_projectile

Wywołuje standardową reakcję bloku na trafienie pociskiem za pomocą `onProjectileHit`. Na przykład dzwon dzwoni, a kwiat refrenusu pęka. Zwraca informację, czy dany rodzaj bloku reaguje na trafienie pociskiem. Z pocisku odczytuje jego prędkość, typ i to, czy płonie. Żadna wtyczka nie otrzymuje powiadomienia ani przez `projectile_hit`, ani przez wywołanie zwrotne.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 399 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_block_projectile(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, const uint8_t* at_ptr, size_t at_len, uint64_t projectile, uint64_t owner);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | Współrzędna X bloku. |
| `y` | `i32` | Współrzędna Y. |
| `z` | `i32` | Współrzędna Z. |
| `side` | `u32` | Trafiona ściana bloku. 0 oznacza dół, 1 górę, 2 północ, 3 południe, 4 zachód, 5 wschód. |
| `at` | [`layout:Vec3`](types.md#vec3) | Miejsce trafienia. |
| `projectile` | [`handle:entity`](README.md#handles) | Pocisk w tym świecie. |
| `owner` | [`handle:entity`](README.md#handles) | Właściciel pocisku według `getOwner` lub 0. Może to być uchwyt null. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_entity_attacked

Stosuje dodatkowe skutki zadania obrażeń innemu bytowi przez żywy byt. Za pomocą `setLastHurtMob` oznacza ofiarę jako ostatni byt zraniony przez napastnika, dzięki czemu atakują ją jego oswojone wilki. Za pomocą `EnchantmentHelper.doPostAttackEffects` aktywuje zaklęcia na wyposażeniu ofiary i przedmiotach trzymanych przez napastnika. Na przykład Ciernie zadają napastnikowi obrażenia w odwecie. Wywołaj tę funkcję po `live_entity_hurt`, jeśli zwróciła ona 1.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 400 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_attacked(uint64_t ctx, uint64_t victim, uint64_t attacker, uint64_t direct, const uint8_t* damage_ptr, size_t damage_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `victim` | [`handle:entity`](README.md#handles) | Byt, który otrzymał obrażenia. |
| `attacker` | [`handle:entity`](README.md#handles) | Sprawca obrażeń lub 0. Może to być uchwyt null. |
| `direct` | [`handle:entity`](README.md#handles) | Bezpośrednie źródło obrażeń w świecie ofiary, np. pocisk, lub 0, jeśli obrażenia zadał bezpośrednio napastnik. Może to być uchwyt null. |
| `damage` | `str` | ID typu obrażeń. |

W razie powodzenia zwraca 0.

## live_entity_event

Wysyła zdarzenie bytu do graczy, którzy go widzą, w tym do gracza, którego zdarzenie dotyczy, za pomocą `broadcastEntityEvent`. Na przykład zdarzenie 46 wyświetla cząsteczki teleportacji. Na zdarzenie reagują tylko klienci.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 401 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_event(uint64_t ctx, uint64_t entity, uint32_t event);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt. |
| `event` | `u32` | Numer zdarzenia od 0 do 127. |

W razie powodzenia zwraca 0.

## live_tree

Zwraca drzewo, które wyrosłoby z sadzonki na tej pozycji, bez zmieniania bloków w świecie gry. Symulacja odbywa się w osobnym świecie. Całe podłoże tworzą kopie bloku spod sadzonki, przy czym każdy blok z tagiem `#minecraft:dirt` zastępuje zwykła ziemia. Z 8 sąsiednich pozycji kopiowane są tylko sadzonki tego samego gatunku. Resztę wypełnia powietrze. Symulacja korzysta z generatora liczb losowych świata i zmienia jego stan tak, jakby drzewo rzeczywiście wyrosło. Nigdzie nie umieszcza bielicy. Pierwsze wywołanie w danym świecie trwa dłużej, ponieważ wymaga utworzenia generatora drzew.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 402 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_tree(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | Współrzędna X sadzonki. |
| `y` | `i32` | Współrzędna Y. |
| `z` | `i32` | Współrzędna Z. |
| `state` | `u32` | ID stanu bloku sadzonki nadane w czasie działania serwera. |

Wynik: `bytes`. Każdy blok umieszczony podczas wzrostu drzewa w swoim końcowym stanie. Wpis zawiera współrzędne X, Y i Z względem sadzonki, każdą jako `i32` w formacie little-endian, oraz stan bloku jako `u32` w formacie little-endian. W miejscach sadzonek, z których wyrosło drzewo, zwracane jest powietrze. Jeśli drzewo nie wyrosło, wynik jest pusty.

## live_entity_through

Pozwala bytowi przenikać przez blok, wyłączając kolizje z nim. Ustawienie może dotyczyć tylko jednego bloku naraz i nie jest zapisywane.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 403 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_through(uint64_t ctx, uint64_t entity, int32_t x, int32_t y, int32_t z, uint32_t on);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt, w tym również gracz. |
| `x` | `i32` | Współrzędna X bloku. |
| `y` | `i32` | Współrzędna Y. |
| `z` | `i32` | Współrzędna Z. |
| `on` | `bool` | Wartość false przywraca kolizje ze wszystkimi blokami niezależnie od pozycji poprzednio wskazanego bloku. |

W razie powodzenia zwraca 0.

## live_dispense

Wystrzeliwuje jeden przedmiot ze stosu tak, jak zrobiłby to dozownik na tej pozycji zgodnie z `minecraft:dispense_behavior` przedmiotu. Odtwarza dźwięk i dym dozownika, nawet jeśli go tam nie ma. Zwraca `not_found`, jeśli okoliczne chunki nie są wczytane, lub `conflict`, jeśli inna wtyczka chroni pozycję przed dozownikiem. W przypadku przedmiotów wtyczki funkcja nie pyta jej o sposób użycia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 404 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_dispense(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t state, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | Współrzędna X dozownika. |
| `y` | `i32` | Współrzędna Y. |
| `z` | `i32` | Współrzędna Z. |
| `state` | `u32` | ID stanu bloku dozownika nadane w czasie działania serwera. Pole `facing` określa kierunek działania. |
| `stack` | `bytes` | Stos. |

Wynik: `bytes`. Stos po użyciu dozownika. Może mieć o jeden przedmiot mniej, nosić ślady zużycia, zmienić się w inny stos lub pozostać bez zmian, jeśli nic się nie stało. Dodatkowe przedmioty, np. puste wiadro po użyciu jednego z kilku wiader, wypadają przed dozownik.

## live_entity_block_effects

Stosuje do własnego bytu wtyczki efekty bloków za pomocą `applyEffectsFromBlocks` na odcinku od pozycji z początku ostatniego ticka bytu do jego bieżącej pozycji. Uwzględnia portale, pajęczyny, kolumny bąbelków, sypki śnieg, miód, płyty naciskowe, linki, ogień i wodę oraz wywołania wtyczek `inside` i `step_on`. Jeśli wtyczka porusza bytem, wywołuj tę funkcję raz na tick po wykonaniu ruchu. Portal przenosi byt w jego następnym ticku. Jeśli byt ma wyłączoną fizykę, żaden z tych efektów na niego nie działa.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 405 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_block_effects(uint64_t ctx, uint64_t entity, uint32_t alive, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt. |
| `alive` | `bool` | Czy traktować byt jako żywy. Na żywe byty działają kamienne płyty naciskowe, krzewy słodkich jagód, ogniska i bloki magmy. |

Wynik: `bytes`. Lista obrażeń, które otrzymałby byt, w kolejności ich zadawania. Każdy wpis zawiera nadane w czasie działania serwera ID typu obrażeń jako `u32` w formacie little-endian oraz wielkość obrażeń jako `f32` w formacie little-endian. Funkcja nie zadaje obrażeń. Ustawia i zeruje licznik `fire_ticks`, ale go nie zmniejsza. Zadawanie obrażeń i odliczanie czasu należą do wtyczki.

## live_may_build_as

Odpowiednik `live_may_build` dla gracza wskazanego przez UUID. Gracz nie musi być na serwerze. Funkcja sprawdza, czy gracz jest operatorem lub pozycja leży poza strefą ochrony miejsca odrodzenia. Sprawdza też, czy pozycja mieści się w granicach świata i w jego zakresie wysokości oraz czy żadna wtyczka nie blokuje tam graczowi stawiania ani niszczenia bloków przez `world_guards_set`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 406 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_may_build_as(uint64_t ctx, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, int32_t x, int32_t y, int32_t z);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | UUID gracza. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_block_boxes

Nadaje blokowi wtyczki na danej pozycji własne prostopadłościany w miejsce kształtów `collision` i `outline` z jego stanu. Zatrzymują one ruch, trafiają w nie pociski i przecinają je promienie sprawdzające obrys, także w `live_clip`. Jeśli stan ma pusty kształt `collision`, prostopadłościany tworzą tylko `outline` i nie zatrzymują niczego, nawet pocisków. Definicja bloku musi zawierać `own_shape`, w przeciwnym razie funkcja zwraca `unsupported`. Prostopadłościany znikają wraz z blokiem, jego bytem blokowym lub jego chunkiem. Nie są zapisywane ani wysyłane do klientów. Ustaw je przy wczytywaniu bytu blokowego i po każdej zmianie, która wpływa na ich kształt. O tym, co może stać na bloku lub na nim wisieć, nadal decyduje `support`. Jeśli chunk nie jest wczytany, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 407 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_block_boxes(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* boxes_ptr, size_t boxes_len, uint32_t set);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `boxes` | `bytes` | Do 64 prostopadłościanów. Każdy opisują współrzędne `x0`, `y0`, `z0`, `x1`, `y1`, `z1` typu `f32` w formacie little-endian, wyrażone w szesnastych częściach bloku, od -16 do 32. Przekaż pustą listę, jeśli nic nie ma trafiać w blok. |
| `set` | `bool` | Aby przywrócić kształt wynikający ze stanu bloku, przekaż false bez prostopadłościanów. |

W razie powodzenia zwraca 0.

## live_may_use

Sprawdza za pomocą `mayUseItemAt` i `blockActionRestricted`, czy tryb gry gracza pozwala użyć stosu na bloku lub zniszczyć nim blok. Jest to zawsze dozwolone, gdy gracz może budować. W przeciwnym razie w trybie przygodowym blok musi być uwzględniony odpowiednio w `can_place_on` lub `can_break` stosu. Obserwator nie może niszczyć bloków. Ochronę miejsca odrodzenia i granicę świata sprawdza `live_may_build`. Jeśli chunk nie jest wczytany, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 408 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_may_use(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len, uint32_t breaks);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `x` | `i32` | Współrzędna X samego bloku, a nie pozycji obok niego. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `stack` | `bytes` | Stos lub brak stosu w przypadku pustej ręki. |
| `breaks` | `bool` | Czy sprawdzić możliwość zniszczenia bloku. W przeciwnym razie funkcja sprawdza możliwość użycia stosu na bloku. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_entity_swing

Pokazuje obserwującym graczom zamach ręką gracza, moba lub stojaka na zbroję za pomocą `swing` z argumentem `SwingAnimation.DEFAULT`. Tak jak w podstawowej wersji gry, nic nie wysyła w pierwszej połowie poprzedniego zamachu ani wtedy, gdy przedmiot w tej ręce gracza ma pole `swings` ustawione na false. Siła ataku gracza pozostaje bez zmian. Dla bytu, który nie jest żywy, funkcja zwraca `bad_argument`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 409 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_swing(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t to_self);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt wykonujący zamach. |
| `hand` | `u32` | Ręka. 0 oznacza główną, a 1 drugą. |
| `to_self` | `bool` | Czy powiadomić również klienta gracza, jeśli sam nie zainicjował zamachu. Parametr jest pomijany w przypadku innych bytów. |

W razie powodzenia zwraca 0.

## live_map

Zwraca zawartość mapy. Jeśli mapa nie ma danych, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 410 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_map(uint64_t ctx, int32_t map, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `map` | `i32` | ID mapy z komponentu `minecraft:map_id` stosu. |

Wynik: [`layout:LiveMap`](types.md#livemap). Mapa.

## live_map_mark

Dodaje znacznik do mapy lub zmienia istniejący znacznik wtyczki o tym samym kluczu. Zwraca informację, czy znacznik jest widoczny. Widać go w odległości do 63 pikseli od środka mapy. Znaczniki położone dalej również są przechowywane. Znacznik jest zapisywany wraz z mapą nawet pod nieobecność wtyczki, a wyświetlany wtedy, gdy wtyczka jest wczytana. Kopia mapy zablokowana na stole kartograficznym zachowuje znacznik. Kopia obejmująca większy obszar go nie zachowuje. Klient bez wpisu dla typu znacznika wtyczki nie otrzymuje tego znacznika. Jeśli mapa nie ma danych, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 411 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_map_mark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint64_t kind, double x, double z, const uint8_t* label_ptr, size_t label_len, const uint8_t* data_ptr, size_t data_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `map` | `i32` | ID mapy. |
| `key` | `str` | Klucz znacznika o długości od 1 do 256 bajtów. Każda wtyczka ma własny zestaw kluczy. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Wygląd znacznika określony przez wpis w `map_decoration_type` pochodzący z wtyczki lub podstawowej wersji gry. |
| `x` | `f64` | Współrzędna X w świecie. |
| `z` | `f64` | Współrzędna Z w świecie. |
| `label` | `bytes` | Nazwa pod znacznikiem w postaci komponentu tekstowego NBT bez nazwy lub brak podpisu. |
| `data` | `bytes` | Do 32,768 bajtów własnych danych wtyczki, które zwracają `map_mark_check` i `live_map_mark_data`. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_map_unmark

Usuwa z mapy jeden ze znaczników wtyczki i zwraca informację, czy istniał znacznik o tym kluczu. Jeśli mapa nie ma danych, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 412 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_map_unmark(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `map` | `i32` | ID mapy. |
| `key` | `str` | Klucz znacznika. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_map_mark_data

Zwraca bajty zapisane przez wtyczkę dla jednego z jej znaczników. Jeśli mapa nie ma takiego znacznika lub nie zawiera danych, funkcja zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 413 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_map_mark_data(uint64_t ctx, int32_t map, const uint8_t* key_ptr, size_t key_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `map` | `i32` | ID mapy. |
| `key` | `str` | Klucz znacznika. |

Wynik: `bytes`. Dane przekazane ostatnio do `live_map_mark`.

## live_data_fix

Aktualizuje pojedynczą wartość ze starszej wersji gry do bieżącej, tak jak serwer aktualizuje własne zapisy. Parametr `kind` przyjmuje wartość `structure` dla całego szablonu struktury (`DataFixTypes.STRUCTURE`), `text_component` dla pojedynczego tekstu, `block_state` dla jednego stanu bloku (`Name` i `Properties`) lub `item_stack` dla jednego stosu wraz z zawartością. Dane w aktualnej wersji oraz dane rozpoznawane tylko przez mod wracają bez zmian. Funkcja zwraca `not_found` dla innego rodzaju danych, `bad_layout`, jeśli bajty nie są w formacie NBT, lub `bad_argument`, jeśli wartości nie można odczytać jako danych wskazanego rodzaju.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 418 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_data_fix(uint64_t ctx, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* nbt_ptr, size_t nbt_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `kind` | `str` | `structure`, `text_component`, `block_state` lub `item_stack`. |
| `nbt` | `bytes` | Wartość w formacie NBT bez nazwy. |
| `version` | `i32` | Wersja danych w chwili zapisu wartości (`DataVersion`). |

Wynik: `bytes`. Wartość w formacie NBT bez nazwy, zgodna z bieżącą wersją gry.

## live_block_placed

Wywołuje reakcję bloku na postawienie go na podanej pozycji za pomocą `Block.setPlacedBy`, bez wskazywania, kto go postawił. Może to np. dodać drugą połowę łóżka lub drzwi, przywołać withera po ukończeniu konstrukcji, połączyć linkę lub ustalić zasilanie bloku poleceń. Użyj tej funkcji po `live_block_set`. Jeśli blok nie reaguje na postawienie, nic się nie dzieje. Jeśli inna wtyczka chroni tę pozycję, funkcja zwraca `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 419 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_block_placed(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* stack_ptr, size_t stack_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `stack` | `bytes` | Stos, z którego postawiono blok, lub brak stosu. |

W razie powodzenia zwraca 0.

## live_guarded

Sprawdza, czy ochrona ustawiona przez inne wtyczki za pomocą `world_guards_set` uniemożliwia tej wtyczce zmianę bloku, jego zawartości lub bytów na podanej pozycji. Ochrona blokuje tam m.in. wywołania `live_block_set`, `live_container_set` i `live_entity_remove`. Jeśli wtyczka przenosi coś w dwóch wywołaniach, powinna najpierw sprawdzić ochronę. W przeciwnym razie może dodać w miejscu docelowym coś, czego nie udało się zabrać ze źródła. Ochrona dowolnej połowy podwójnej skrzyni obejmuje obie połowy. Funkcja pomija ochronę ustawioną przez samą wtyczkę. Wtyczka może zmieniać własne byty i zawartość własnych bloków nawet wtedy, gdy funkcja zwraca 2. Chunk nie musi być wczytany.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 421 | 1.22 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_guarded(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Wynik: `u32`. Wynik 0 oznacza, że nigdzie w tym świecie ochrona nie ogranicza zmian wprowadzanych przez wtyczkę, więc do następnego wywołania wtyczki nie trzeba sprawdzać innych pozycji. Wynik 1 oznacza, że ograniczenia obowiązują gdzie indziej w tym świecie, a 2, że obowiązują na tej pozycji.

## live_chunk_pause

Wstrzymuje chunk albo go wznawia od początku następnego ticku świata. Wstrzymany chunk pozostaje załadowany, a gracze nadal go widzą, mogą po nim chodzić i go zmieniać. Jego byty, byty blokowe, zaplanowane ticki i losowe ticki stoją jednak w miejscu, tak jak poza odległością symulacji. Nic w nim poza graczami nie jest popychane, ani przez zderzenia, ani przez eksplozje. To, co na czymś jedzie, działa dalej albo stoi razem z tym, co je wiezie, ale gracze zawsze działają dalej i mogą zsiąść. Moby nie pojawiają się w nim ani naturalnie, ani jako patrole, fantomy, koty, oblężenia czy wędrowni handlarze. Moby, które już w nim są, nie znikają, ale nadal wliczają się do limitów mobów. Po wznowieniu do zaplanowanych ticków i do końca czasu odnowienia lejów zostaje tyle samo czasu, co przed wstrzymaniem, także wtedy, gdy chunk został w tym czasie zapisany lub zwolniony, a tick zaplanowany podczas wstrzymania odczekuje całe opóźnienie. Działa to także dla chunka, który nie jest jeszcze załadowany. Wtyczka może wstrzymać najwyżej 65,536 chunków w każdym świecie, załadowanych lub nie, a przy kolejnym otrzymuje `budget_exceeded`. Chunk rusza dalej, gdy żadna wtyczka go nie wstrzymuje. Obszary chronione przez `world_guards_set` nie blokują wstrzymania. Wstrzymania nie są zapisywane. Pozostają, gdy zawiedzie wywołanie wtyczki i gdy zostanie ona przeładowana, więc przy `stop` wznów to, czego nowa wersja może już nie chcieć wstrzymywać. Kończą się po wyłączeniu lub usunięciu wtyczki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 449 | 1.63 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_chunk_pause(uint64_t ctx, uint64_t world, int32_t chunk_x, int32_t chunk_z, uint32_t on);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `chunk_x` | `i32` | Współrzędna X chunka. |
| `chunk_z` | `i32` | Współrzędna Z chunka. |
| `on` | `bool` | `true` wstrzymuje chunk, `false` go wznawia. |

W razie powodzenia zwraca 0.

## live_storage_read

Odczytuje przez podaną stronę magazyn zasobów innych wtyczek we wskazanym miejscu, tak jak Transfer API Fabrica odczytuje `Storage<T>`. Dostępny jest tylko blok, którego definicja ma `storage: 1b`, a jego instancja odpowiada na `storage_read`. Zwraca `not_found`, gdy nie ma tam magazynu tego rodzaju lub wywołanie sięgnęłoby do magazynu trzeciej wtyczki, `budget_exceeded`, gdy wyczerpał się czas w ticku na inne wtyczki i dlatego instancja bloku nie została zapytana, oraz `service_failed`, gdy została zapytana i zawiodła lub odpowiedziała czymś niemożliwym. Własny magazyn wtyczki i bloki vanilla również dają `not_found`. Dostępne od API wtyczek 1.69. Wywołujący, który obsługuje starsze serwery, powinien najpierw sprawdzić, czy `abi_version()` wynosi co najmniej `0x10045`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 451 | 1.69 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_storage_read(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Strona: 0 dół, 1 góra, 2 północ, 3 południe, 4 zachód, 5 wschód lub 6, jeśli nie określono strony. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Zawartość magazynu. |

Wynik: `bytes`. Kolejne widoki dostępne przez tę stronę: długość widoku jako `u32`, długość wariantu jako `u32`, wariant oraz ilość i pojemność jako `i64`, wszystkie w formacie little-endian.

## live_storage_move

Wkłada zasób do magazynu innych wtyczek we wskazanym miejscu lub go z niego wyjmuje, tak jak `Storage.insert` i `Storage.extract` w Transfer API Fabrica. Dostępny jest tylko blok, którego definicja ma `storage: 1b`, a jego instancja odpowiada na `storage_move`. Przenoszony jest tylko ten sam zasób z tymi samymi komponentami. Gdy `simulate` ma wartość true, nic się nie zmienia, a odpowiedź podaje tylko, ile zostałoby przeniesione. Zwraca `bad_argument` przy ujemnej ilości, stronie powyżej 6, nieznanym rodzaju lub zasobie, błędnym wariancie albo pustym wariancie przedmiotu lub płynu, `conflict`, gdy zażądano rzeczywistego przeniesienia, a blok chroni inna wtyczka, `not_found`, gdy nie ma takiego magazynu lub wywołanie sięgnęłoby do magazynu trzeciej wtyczki, `budget_exceeded`, gdy wyczerpał się czas w ticku na inne wtyczki i dlatego nic nie zostało przeniesione, oraz `service_failed`, gdy instancja bloku została zapytana i zawiodła: mogła wcześniej przenieść zasób i żadna transakcja tego nie cofnie. Po wywołaniu, które coś wyjęło, dwa następne, które coś wkładają, nie są odrzucane z powodu czasu w ticku, aby można to było włożyć gdzie indziej lub z powrotem. Własny magazyn wtyczki i bloki vanilla dają `not_found`. Dostępne od API wtyczek 1.69. Wywołujący, który obsługuje starsze serwery, powinien najpierw sprawdzić, czy `abi_version()` wynosi co najmniej `0x10045`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 452 | 1.69 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_storage_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Strona: 0 dół, 1 góra, 2 północ, 3 południe, 4 zachód, 5 wschód lub 6, jeśli nie określono strony. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Zawartość magazynu. |
| `variant` | `bytes` | Wariant zasobu: pusty dla energii. Dla przedmiotu lub płynu to identyfikator z czasu działania jako `u32` w formacie little-endian, a po nim, jeśli zasób ma komponenty, nienazwany binarny znacznik złożony NBT. |
| `amount` | `i64` | Największa ilość do przeniesienia: liczba przedmiotów, jednostki droplet płynu lub jednostki energii. |
| `take` | `bool` | Czy zasób jest wyjmowany. W przeciwnym razie jest wkładany. |
| `simulate` | `bool` | Czy tylko podać, ile zostałoby przeniesione. |

Wynik: `i64`. Ilość, która została przeniesiona lub, przy `simulate`, zostałaby przeniesiona: liczba przedmiotów, jednostki droplet płynu lub jednostki energii.

## live_entity_swing_animation

Żywa istota od razu wykonuje wymach. Obowiązują reguły `live_entity_swing` z wybraną animacją i czasem podstawowym.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 462 | 1.74 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_swing_animation(uint64_t ctx, uint64_t entity, uint32_t hand, uint32_t kind, int32_t duration, uint32_t to_self);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Gracz, mob lub stojak na zbroję. |
| `hand` | `u32` | 0 dla głównej ręki, 1 dla drugiej. |
| `kind` | `u32` | 0 bez animacji, 1 dla uderzenia, 2 dla pchnięcia. |
| `duration` | `i32` | Podstawowy czas w tickach, co najmniej zero. |
| `to_self` | `bool` | Wyślij animację również do gracza wykonującego wymach. |

W razie powodzenia zwraca 0.

## live_entity_get

Odczytuje `fishing_max_distance`, `air_drag`, `default_gravity` i `gravity`, a od wersji 1.175 także `sitting` oraz to, co robi mob, czyli `interested` i kolejne pola. Inne pola, niedostępne wartości ruchu oraz `sitting` u tego, co nie może siedzieć, zwracają `unsupported`, nieznane pola i takie, których byt tego rodzaju nie ma, zwracają `bad_argument`, a brak bytu daje `stale_handle`. Odczyt tego, co robi mob, może też dać `not_found`, gdy jego chunk nie jest w pełni wczytany, oraz `conflict` lub `out_of_region`, gdy właśnie używa go region.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 465 | 1.78 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_get(uint64_t ctx, uint64_t entity, uint32_t what, double* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt. |
| `what` | [`enum:LiveField`](types.md#livefield) | Wybór wartości. |

Wynik: `f64`. Wartość. Jeśli właściwość ma typ logiczny, 0 lub 1.

## live_entity_hurt_animation

Od razu wyświetla animację trafienia. Odbiorców i kierunek określa się jak w `entity_hurt_animation`. Byt nie otrzymuje obrażeń ani odrzutu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 467 | 1.79 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_hurt_animation(uint64_t ctx, uint64_t entity, float yaw, uint64_t viewer, uint32_t to_self);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Gracz, mob lub stojak na zbroję, który ma wyglądać na trafiony. |
| `yaw` | `f32` | Kierunek trafienia w stopniach, zgodnie z ruchem wskazówek zegara, licząc od przodu. Wartość musi być skończona. Wpływa tylko na kamerę trafionego gracza. |
| `viewer` | [`handle:player`](README.md#handles) | Jeden odbiorca, także sam trafiony gracz. Po pominięciu tego parametru animację widzą wszyscy gracze śledzący byt z wyjątkiem trafionego. Może to być uchwyt null. |
| `to_self` | `bool` | Pokaż trafienie także trafionemu graczowi, oprócz odbiorcy lub graczy śledzących byt. Parametr jest pomijany w przypadku innych bytów. |

W razie powodzenia zwraca 0.

## live_minecart_explode

Natychmiast detonuje wagonik z TNT. Zwraca true, jeśli doszło do wybuchu. Wagonik określa siłę wybuchu. Wagonik z zapalonym lontem oszczędza tory i podtrzymujące je bloki. Przy wyłączonym `tnt_explodes` nie dochodzi do wybuchu i usuwany jest tylko wagonik z zapalonym lontem. Daje `conflict`, gdy odmówi reguła ochrony, wagonik już wybucha, w tym ticku należy do innego regionu albo jego własny ruch lub siła nie są skończone. Daje `not_found` w chunku, który nie jest w pełni wczytany.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 470 | 1.83 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_minecart_explode(uint64_t ctx, uint64_t cart, uint64_t igniter, double speed);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Wagonik z TNT. |
| `igniter` | [`handle:entity`](README.md#handles) | Komu przypisać obrażenia, lub 0 dla tego, kto podpalił lont. Może to być uchwyt null. |
| `speed` | `f64` | Prędkość w blokach na tick. Większa prędkość daje silniejszy wybuch, najwyżej do 5. Podaj -1, aby użyć własnej prędkości poziomej wagonika. Inna wartość ujemna lub nieskończona daje `bad_argument`. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_raider

Odczytuje bieżący najazd wczytanego najeźdźcy. Oczekująca zmiana może dać `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 471 | 1.84 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_raider(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Wiedźma, złosadnik lub dewastator. |

Wynik: [`layout:LiveRaider`](types.md#liveraider). Świat najeźdźcy i jego udział w najeździe.

## live_raider_join

Dodaje najeźdźcę do ostatniej fali najazdu, tak jak robi to gra przy rekrutacji. Nigdy nie zostaje on dowódcą fali. Zwraca false, jeśli najazd już go uwzględnia. Daje `not_found`, gdy nie ma takiego najazdu albo chunk najeźdźcy lub środka najazdu nie jest w pełni wczytany. Daje `conflict`, gdy odmówi reguła ochrony, najeźdźcę uwzględnia inny najazd, najazd się skończył, nie jest aktywny lub nie jest najbliższy w promieniu 96 bloków, reguła `raids` jest wyłączona, najeźdźca jest w innym świecie, nie może być rekrutowany lub jest bezczynny od ponad 2400 ticków albo właśnie używa go region.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 472 | 1.84 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_raider_join(uint64_t ctx, uint64_t entity, uint64_t world, int32_t raid);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywy najeźdźca. |
| `world` | [`handle:world`](README.md#handles) | Świat, w którym znajdują się najeźdźca i najazd. |
| `raid` | `i32` | Identyfikator najazdu. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_raider_leave

Wycofuje najeźdźcę z najazdu, nie przypisując nikomu zasługi. Zwraca false, jeśli żaden najazd go nie uwzględniał. Daje `not_found`, gdy jego chunk nie jest w pełni wczytany, a `conflict`, gdy odmówi reguła ochrony na pozycji najeźdźcy lub w centrum najazdu albo właśnie używa go region.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 473 | 1.84 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_raider_leave(uint64_t ctx, uint64_t entity, uint32_t may_rejoin);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywy najeźdźca. |
| `may_rejoin` | `bool` | Czy można go ponownie zrekrutować. Przy wartości true pobliski najazd może go odzyskać w ciągu sekundy. Dotyczy to też najeźdźcy poza najazdem. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_player_hook

Znajduje haczyk gracza w tym świecie. Zwraca `not_found`, jeśli gracz nie zarzucił wędki.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 476 | 1.87 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_hook(uint64_t ctx, uint64_t player, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Wędkarz. |

Wynik: [`handle:entity`](README.md#handles). Haczyk z tego rzutu.

## live_hook_pull

Przyciąga zdobycz do wędkarza bez zwijania żyłki. Zwraca false, jeśli nic nie jest zaczepione. Żyłka dłuższa niż jej największa długość zwraca `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 477 | 1.87 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_hook_pull(uint64_t ctx, uint64_t hook);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Aktywny haczyk należący do wędkarza. Ochrona lub niedostępna zdobycz zwraca `conflict`. Haczyk, którego już nie ma, zwraca `stale_handle`, a inny byt `bad_argument`. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_hook_retrieve

Zwija żyłkę i zwraca koszt wytrzymałości bez zużycia wędki. Brak wędki zwraca `conflict`. Żyłka dłuższa niż jej największa długość kończy się bez zdobyczy i zwraca 0.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 478 | 1.87 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_hook_retrieve(uint64_t ctx, uint64_t hook, uint32_t hand);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Aktywny haczyk należący do wędkarza. Ochrona lub niedostępna zdobycz zwraca `conflict`. Haczyk, którego już nie ma, zwraca `stale_handle`, a inny byt `bad_argument`. |
| `hand` | `u32` | Ręka trzymająca wędkę, 0 dla głównej lub 1 dla drugiej. |

Zwraca liczbę elementów. Koszt w punktach wytrzymałości.

## live_craft_preview

Sprawdza wynik pojedynczego wytworzenia zgodnie z kolejnością receptur, bez zmiany ekwipunku. Zwraca `not_found`, gdy nie ma wyniku, lub `pending`, gdy wcześniejsza receptura czeka na odpowiedź swojej wtyczki. Nie uruchamia wywołań zwrotnych. Dotyczy wytwarzania w siatce gracza lub w stole rzemieślniczym, a nie w wytwarzaczu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 481 | 1.92 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_craft_preview(uint64_t ctx, uint64_t world, uint32_t width, uint32_t height, const uint8_t* grid_ptr, size_t grid_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat, z którego receptura mapy odczytuje dane map. |
| `width` | `u32` | Szerokość siatki od 1 do 16. |
| `height` | `u32` | Wysokość siatki od 1 do 16. |
| `grid` | `bytes` | Stosy z siatki wiersz po wierszu. Każdy stos poprzedza jego długość jako `u32` w formacie little-endian. |

Wynik: `bytes`. Identyfikator receptury w UTF-8, stos wynikowy i po jednym stosie na każde pierwotne pole po wytworzeniu. Potem liczba zwrotów, które się nie zmieściły, jako `u32` w formacie little-endian, a dla każdego z nich jego pole jako `u32` w formacie little-endian i jego stos, w kolejności pól. Identyfikator i każdy stos poprzedza jego długość w bajtach jako `u32` w formacie little-endian. Późniejsze wersje mogą dodać coś na końcu, więc ignoruj to, co następuje dalej.

## live_item_info

Czyta to, czego nie mówią domyślne komponenty przedmiotu, zarówno z gry, jak i z wtyczek: blok, który stawia, i to, czy mieści się w przedmiotach-kontenerach. Skrzynka shulkera się nie mieści, podobnie jak przedmiot wtyczki, którego definicja mówi to przez `can_fit_inside_container` albo którego blok ma skrzynkę shulkera jako `template`. To, co zostaje po wytwarzaniu, podaje `item_crafting_remainder`. Zwraca `bad_argument` dla powietrza, `not_found` dla nieznanego lub wycofanego przedmiotu i `unsupported`, dopóki serwer nie jest gotowy.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 485 | 1.101 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_item_info(uint64_t ctx, uint32_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `item` | `u32` | ID przedmiotu nadane w czasie działania serwera. |

Wynik: `bytes`. Bezimienny binarny compound NBT: `block` (Long), uchwyt `registry_entry` bloku, który stawia, nieobecny, gdy żadnego nie stawia, oraz `can_fit_inside_container` (Byte, 0 lub 1), czy mieści się w skrzynce shulkera albo sakwie. Późniejsze wersje mogą dodać klucze.

## live_fluid_info

Odczytuje, jaki jest płyn: woda, lawa albo płyn wtyczki. Z `world` podaje, jak płyn zachowuje się w tym świecie. Lawa jest szybsza i płynie dalej tam, gdzie wymiar ma szybką lawę, jak w Netherze, a zasady gry określają, czy dwa źródła wody lub lawy tworzą trzecie. Z 0 podaje wartości jak w Overworldzie przy domyślnych zasadach. Płyn wtyczki jest taki sam w każdym świecie. Zwraca `bad_argument` dla `minecraft:empty`, `not_found` dla nieznanego lub wycofanego płynu, `stale_handle` dla świata, który nie jest wczytany, i `unsupported`, dopóki serwer nie jest gotowy.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 486 | 1.102 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_fluid_info(uint64_t ctx, uint64_t world, uint32_t fluid, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat, w którym płynie, lub 0 dla wartości domyślnych. Może to być uchwyt null. |
| `fluid` | `u32` | Identyfikator wykonawczy płynu. |

Wynik: `bytes`. Bezimienny binarny znacznik złożony NBT: `translation_key` (String), klucz, który klient tłumaczy na nazwę; `block` i `bucket` (Long), uchwyty `registry_entry` jego bloku i wiadra, pominięte, gdy ich nie ma; `tick_rate` (Int), liczba ticków między krokami; `spread` (Int), ile bloków płynie po płaskim podłożu; `slope_distance` (Int), jak daleko szuka drogi w dół; `source_conversion` (Byte, 0 lub 1), czy dwa źródła tworzą trzecie; `physics` (String), `none`, `water` lub `lava`; oraz `fall_distance` (Float), część drogi spadania pozostała po każdym ruchu w płynie. Późniejsze wersje mogą dodać klucze i rodzaje `physics`.

## live_sign_editor

Gracz, na którego przypada edycja wczytanej tabliczki. Serwer nadal sprawdza przesłany tekst. Zwraca `not_found`, gdy nikt nie edytuje tabliczki lub nie jest ona wczytana.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 490 | 1.105 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_sign_editor(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat tabliczki. |
| `x` | `i32` | X bloku. |
| `y` | `i32` | Y bloku. |
| `z` | `i32` | Z bloku. |

Wynik: [`layout:Uuid`](types.md#uuid). UUID osoby edytującej.

## live_sign_editor_set

Rezerwuje tabliczkę dla pobliskiego gracza z prawem budowania lub ją zwalnia. Rezerwacja wymaga dwóch edytowalnych stron bez wosku. Ochrona lub inny edytujący daje `conflict`, a odmowa `denied`. 0 zwalnia tabliczkę bez względu na to, kto ją ma, więc najpierw sprawdź przez `live_sign_editor`, czy to Twój gracz.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 491 | 1.105 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_sign_editor_set(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint64_t player);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat tabliczki. |
| `x` | `i32` | X bloku. |
| `y` | `i32` | Y bloku. |
| `z` | `i32` | Z bloku. |
| `player` | [`handle:player`](README.md#handles) | Gracz online w tym świecie lub 0, aby zwolnić tabliczkę. Może to być uchwyt null. |

W razie powodzenia zwraca 0.

## live_explode_with_source

Wywołuje eksplozję ze wskazanym źródłem. Inne wtyczki mogą ją anulować, zmienić jej siłę lub oszczędzić bloki. Chunk ze środkiem eksplozji musi być wczytany. Zwraca true, jeśli doszło do eksplozji, lub false, jeśli nie doszło, zwykle dlatego, że ją anulowano.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 496 | 1.118 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_explode_with_source(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, uint64_t source, const uint8_t* damage_ptr, size_t damage_len, uint32_t flags);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `at` | [`layout:Vec3`](types.md#vec3) | Środek. |
| `power` | `f32` | Siła od 0 do 128, dla TNT 4. |
| `fire` | `bool` | Czy po eksplozji ma pozostać ogień. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Wpływ eksplozji na bloki. |
| `source` | [`handle:entity`](README.md#handles) | Byt, który wywołał eksplozję. |
| `damage` | `str` | ID typu obrażeń. Pomiń, aby użyć domyślnego typu obrażeń od eksplozji. |
| `flags` | `u32` | Bity z `LiveExplodeFlag`. Każdy inny bit daje `bad_argument`. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_score_triggerable

Sprawdza, czy właściciel wyniku może użyć `/trigger`. Zwraca false, gdy wynik nie istnieje, jest zablokowany lub kryterium jest inne. Zwraca `not_found`, gdy brakuje celu, oraz `bad_argument`, gdy nazwa właściciela jest pusta albo za długa, by ją wysłać lub zapisać.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 502 | 1.124 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_score_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `objective` | `str` | Nazwa celu. |
| `holder` | `str` | Nazwa gracza lub innego właściciela wyniku. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_score_set_triggerable

Zwraca true, jeśli zmieniło się to, czy właściciel może użyć `/trigger`. Gdy wyniku brakuje, odblokowanie tworzy go z wartością 0, a zablokowanie nic nie robi. Zwraca `conflict`, jeśli kryterium jest inne niż `trigger`, `not_found`, gdy brakuje celu, oraz `bad_argument`, gdy nazwa właściciela jest pusta albo za długa, by ją wysłać lub zapisać.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 503 | 1.124 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_score_set_triggerable(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, const uint8_t* holder_ptr, size_t holder_len, uint32_t triggerable);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `objective` | `str` | Nazwa celu. |
| `holder` | `str` | Nazwa gracza lub innego właściciela wyniku. |
| `triggerable` | `bool` | Ustaw true, aby pozwolić na jednorazowe użycie `/trigger`, lub false, aby zablokować wynik. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_player_stack_cooldown

Odczytuje lub zmienia czas odnowienia gracza dla grupy używanej przez stos.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 505 | 1.129 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_stack_cooldown(uint64_t ctx, uint64_t player, const uint8_t* stack_ptr, size_t stack_len, int32_t ticks);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `stack` | `bytes` | Niepusty stos z aktywnej instancji. `bad_argument`, jeśli jest pusty lub nieprawidłowy. |
| `ticks` | `i32` | Liczba ticków od teraz, 0 usuwa czas odnowienia, a -1 go odczytuje. `bad_argument`, jeśli koniec wykracza poza zakres zegara. |

Zwraca liczbę elementów. Liczba ticków, które pozostały przed wywołaniem funkcji.

## live_environment

Odczytuje zasady wymiaru dla bieżącego czasu i pogody, przed uwzględnieniem biomu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 508 | 1.135 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_environment(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |

Wynik: `bytes`. Złożony znacznik NBT z flagami typu byte i prawdopodobieństwami typu float. `infiniburn` to opcjonalna nazwa tagu bloków. Dwie zasady łóżek opisują warunki snu, ustawiania punktu odrodzenia i zniszczenia łóżka. Flagi: `dark`, `can_start_raid`, `water_evaporates`, `respawn_anchor_works`, `nether_portal_spawns_piglin`, `fast_lava`, `increased_fire_burnout`, `piglins_zombify`, `snow_golem_melts`, `creaking_active`, `bees_stay_in_hive`, `monsters_burn`, `can_pillager_patrol_spawn`. Prawdopodobieństwa: `surface_slime_spawn_chance`, `turtle_egg_hatch_chance`, `cat_waking_up_gift_chance`. Zasady łóżek: `bed_rule`, `straw_bed_rule`, każda to złożony znacznik z ciągami znaków `can_sleep`, `can_set_spawn` (`always`, `when_dark`, `never`) i bajtami `sleep_now`, `set_spawn_now`, `destroy_on_use`, `destroy_on_leave`. Późniejsze wersje mogą dodać klucze i warunki, więc pomijaj te, których nie znasz.

## live_environment_at

Uwzględnia biom w miejscu bloku. Bez pełnego chunka zwraca `not_found`. Nie wczytuje chunków.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 509 | 1.135 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_environment_at(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Wynik: `bytes`. Złożony znacznik z tymi samymi kluczami, które daje `live_environment`.

## live_entity_sounds

Odczytuje dźwięki nawet dla wyciszonego bytu. Odczyt niczego nie odtwarza, nie zmienia stanu ani nie zużywa liczb losowych. `ambient` zależy od bieżącego stanu i zwraca zwykły odgłos, gdy wybór byłby losowy.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 521 | 1.143 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_sounds(uint64_t ctx, uint64_t entity, const uint8_t* damage_ptr, size_t damage_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Aktywny byt. |
| `damage` | `str` | Typ obrażeń służący do wyboru dźwięku zranienia gracza i sprawdzenia zbroi wilka. Nieznany typ zwraca `not_found`. |

Wynik: `bytes`. Złożony znacznik NBT zawsze zawiera `source` (Int, wartość z `SoundSource`), `step_from_block` (Byte, 0 lub 1) i identyfikatory dźwięków `swim`, `splash`, `fast_splash` (String). Opcjonalne identyfikatory typu String to `small_fall`, `big_fall`, `hurt`, `death`, `step`, `ambient`, `celebrate`, `bucket`. Niedostępne lub wyłączone dźwięki są pomijane. Gdy brakuje `step`, wartość 1 oznacza, że dźwięk zależy od bloku pod stopami, a 0 oznacza brak zwykłego odgłosu kroków. Tylko moby mają `volume` (Float) i `ambient_interval` (Int, w tickach). Manekin nie ma żadnego z tych pól. Ignoruj nieznane klucze dodane w przyszłości.

## live_clip_hits

Odwiedza komórki w kolejności `live_clip`, zachowując końce odcinka, do 4096 bloków na każdej osi. Jeśli odcinek przecina blok i płyn w tej samej komórce, zwraca oba trafienia od najbliższego. Przy dokładnie równych odległościach pierwsze jest trafienie bloku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 523 | 1.144 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_clip_hits(uint64_t ctx, uint64_t world, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len, uint32_t blocks, uint32_t fluids, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `from` | [`layout:Vec3`](types.md#vec3) | Początek odcinka. |
| `to` | [`layout:Vec3`](types.md#vec3) | Koniec odcinka. |
| `blocks` | [`enum:LiveClip`](types.md#liveclip) | Który kształt każdego bloku uwzględnić. |
| `fluids` | [`enum:LiveClipFluid`](types.md#liveclipfluid) | Które płyny uwzględnić. |

Wynik: [`layouts:LiveRayHit`](types.md#liverayhit). Jeden `LiveRayHit` na trafienie. Po wyłączeniu płynów pozostają tylko trafienia bloków. Brak trafień lub odcinek o zerowej długości daje pustą listę.

## live_entity_weapon

Odczytuje stos używany do ataku w chwili wywołania na żywo, z uwzględnieniem wcześniejszych zmian na żywo. Jeśli za ten byt odpowiada inny wątek, wywołanie zwraca `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 530 | 1.148 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_weapon(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt w dowolnym wczytanym świecie. |

Wynik: `bytes`. Taki sam znacznik złożony i limit rozmiaru jak w `entity_weapon`. Do odczytu służy `AttackWeapon.live`.

## live_player_stat_edit

Od razu zmienia statystykę bez przyznawania punktów ani zerowania celu. Uwzględnia oczekujące zmiany. Zwraca `conflict` przy innym stanie lub niejednoznacznym kluczu, `not_found` dla nieznanej statystyki, a `bad_argument` dla nieprawidłowej zmiany lub wyniku poza zakresem od 0 do 2147483647.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 534 | 1.152 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_stat_edit(uint64_t ctx, uint64_t player, const uint8_t* kind_ptr, size_t kind_len, const uint8_t* name_ptr, size_t name_len, uint32_t operation, int32_t amount, int32_t expected);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `kind` | `str` | Typ statystyki, np. `minecraft:custom` lub `minecraft:used`. |
| `name` | `str` | Co zlicza statystyka. |
| `operation` | [`enum:StatisticEdit`](types.md#statisticedit) | Rodzaj zmiany. |
| `amount` | `i32` | Nowy stan licznika lub wartość do dodania albo odjęcia. |
| `expected` | `i32` | Oczekiwany stan licznika lub -1, aby pominąć porównanie. |

Zwraca liczbę elementów. Stan licznika po zmianie.

## live_team

Odczytuje istniejącą drużynę z tablicy wyników. Jeśli drużyna nie istnieje, zwraca `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 542 | 1.156 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_team(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Dokładna, niepusta nazwa drużyny. Przekroczenie 128 bajtów w UTF-8 powoduje błąd `budget_exceeded`. |

Wynik: `bytes`. Jeden nienazwany złożony znacznik NBT o rozmiarze do 256 KiB. Zawiera tekst `name` i liczby całkowite `serial` (dodatnia) oraz `count` (liczba członków). Pola `title`, `prefix` i `suffix` to komponenty tekstowe. Liczba całkowita `color` ma wartość od 0 do 15 lub -1 dla braku koloru. Pola `friendly_fire` i `see_friendly_invisibles` to bajty o wartości 0 lub 1. Pola tekstowe `name_tag_visibility` i `death_message_visibility` mają wartość `always`, `never`, `hideForOtherTeams` lub `hideForOwnTeam`, a `collision_rule` wartość `always`, `never`, `pushOtherTeams` lub `pushOwnTeam`. Późniejsze wersje mogą dodać kolory i reguły.

## live_team_of

Wyszukuje drużynę wpisu na tablicy wyników.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 543 | 1.156 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_team_of(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `holder` | `str` | Dokładna, niepusta treść wpisu. Przekroczenie 1 024 bajtów w UTF-8 powoduje błąd `budget_exceeded`. |

Wynik: `bytes`. Taki sam obraz stanu jak w `live_team` lub zero bajtów, jeśli wpis nie należy do drużyny.

## live_team_entry

Pobiera wpis bytu na tablicy wyników. Nieaktualny uchwyt powoduje błąd `stale_handle`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 544 | 1.156 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_team_entry(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt, którym może być także gracz. |

Wynik: `str`. Nazwa gracza lub UUID innego bytu w postaci tekstu. Część smoka Kresu daje UUID smoka.

## live_team_members

Odczytuje wszystkich członków w kolejności z gry. Brak drużyny powoduje błąd `not_found`, a niezgodny numer seryjny `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 545 | 1.156 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_team_members(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Dokładna, niepusta nazwa drużyny. Przekroczenie 128 bajtów w UTF-8 powoduje błąd `budget_exceeded`. |
| `serial` | `i32` | Dodatni numer seryjny z odczytanego stanu, ważny tylko do ponownego uruchomienia serwera. |

Wynik: `bytes`. Jedna nienazwana lista NBT zawierająca do 4 096 ciągów znaków i zajmująca do 1 MiB. Większa lista powoduje błąd `budget_exceeded`.

## live_team_edit

Natychmiast zmienia ustawienia istniejącej drużyny. Pominięte ustawienia zachowują wartości. Zwraca true tylko po zmianie wartości. Brak drużyny powoduje błąd `not_found`, a niezgodny numer seryjny `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 546 | 1.156 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_team_edit(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Dokładna, niepusta nazwa drużyny. Przekroczenie 128 bajtów w UTF-8 powoduje błąd `budget_exceeded`. |
| `serial` | `i32` | Dodatni numer seryjny z odczytanego stanu, ważny tylko do ponownego uruchomienia serwera. |
| `changes` | `bytes` | Jeden nienazwany złożony znacznik NBT o rozmiarze do 256 KiB z co najmniej jednym ustawieniem z `live_team`. Pola `name`, `serial` i `count` są tylko do odczytu. Nieznane pola lub błędny format danych powodują błąd `bad_argument`. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_team_move

Przed przeniesieniem sprawdza obie drużyny i wszystkie wpisy, nawet gdy drużyna źródłowa i docelowa są takie same. Brak drużyny powoduje błąd `not_found`. Niezgodność numeru seryjnego lub przynależności wpisu do drużyny powoduje błąd `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 547 | 1.156 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_team_move(uint64_t ctx, const uint8_t* source_ptr, size_t source_len, int32_t source_serial, const uint8_t* destination_ptr, size_t destination_len, int32_t destination_serial, const uint8_t* entries_ptr, size_t entries_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `source` | `str` | Dokładna nazwa drużyny źródłowej. Pusty ciąg wymaga, aby wpisy nie należały do żadnej drużyny. |
| `source_serial` | `i32` | Dodatni numer seryjny drużyny lub 0, jeśli nazwa jest pusta. |
| `destination` | `str` | Dokładna nazwa drużyny docelowej lub pusty ciąg, aby opuścić drużynę. |
| `destination_serial` | `i32` | Dodatni numer seryjny drużyny lub 0, jeśli nazwa jest pusta. |
| `entries` | `bytes` | Jedna nienazwana lista NBT zawierająca od 1 do 256 różnych niepustych ciągów znaków, po maksymalnie 1 024 bajty w UTF-8 i do 1 MiB łącznie. Błędne dane powodują błąd `bad_argument`, a przekroczenie limitu `budget_exceeded`. Tak samo jest, gdy nazwa, ustawienia i członkowie drużyny docelowej zajęliby po przeniesieniu łącznie ponad 1 MiB. |

Zwraca liczbę elementów. Liczba wpisów, których przynależność do drużyny się zmieniła.

## live_spawner

Odczytuje bieżące wartości zwykłego generatora mobów. Zwraca `not_found`, jeśli chunk nie jest wczytany lub nie ma tam takiego generatora. Odpowiedź powyżej 1 MiB daje `budget_exceeded`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 549 | 1.158 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Wynik: `bytes`. Nienazwany związek NBT do 1 MiB. Siedem liczników ma typ int. Zawiera `SpawnData` i `SpawnPotentials`, gdy są obecne, oraz bajty `player_in_range` i `spawner_blocks_work`. Odczyt nie losuje liczb.

## live_cart_spawner

Odczytuje bieżące wartości wagonika z generatorem. Zwraca `not_found`, jeśli to nie jest wczytany wagonik z generatorem, oraz `conflict`, gdy obsługuje go inny region. Odpowiedź powyżej 1 MiB daje `budget_exceeded`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 550 | 1.158 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_cart_spawner(uint64_t ctx, uint64_t cart, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Wagonik z generatorem. |

Wynik: `bytes`. Nienazwany związek NBT do 1 MiB. Siedem liczników ma typ int. Zawiera `SpawnData` i `SpawnPotentials`, gdy są obecne, oraz bajty `player_in_range` i `spawner_blocks_work`. Odczyt nie losuje liczb.

## live_spawner_edit

Edytuje zwykły generator mobów. Zwraca true po zmianie. Odrzucona edycja pozostawia wszystkie pola bez zmian. Chroniona zmiana daje `conflict`. `Delay` może wynosić co najmniej -1, `RequiredPlayerRange` może być ujemne, a pozostałe pola zaczynają się od 0. Wszystko inne lub minimalne opóźnienie większe od maksymalnego daje `bad_argument`. Ponad 512 bajtów daje `budget_exceeded`. Zwraca `not_found`, jeśli chunk nie jest wczytany lub nie ma tam takiego generatora.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 551 | 1.158 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_spawner_edit(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, const uint8_t* changes_ptr, size_t changes_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `changes` | `bytes` | Nienazwany związek NBT do 512 bajtów. Podaj co najmniej jedno z pól `Delay`, `MinSpawnDelay`, `MaxSpawnDelay`, `SpawnCount`, `MaxNearbyEntities`, `RequiredPlayerRange` i `SpawnRange` jako short. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_cart_spawner_edit

Edytuje wagonik z generatorem. Zwraca true po zmianie. Odrzucona edycja pozostawia wszystkie pola bez zmian. Chroniona zmiana daje `conflict`. `Delay` może wynosić co najmniej -1, `RequiredPlayerRange` może być ujemne, a pozostałe pola zaczynają się od 0. Wszystko inne lub minimalne opóźnienie większe od maksymalnego daje `bad_argument`. Ponad 512 bajtów daje `budget_exceeded`. Zwraca `not_found`, jeśli to nie jest wczytany wagonik z generatorem, oraz `conflict`, gdy obsługuje go inny region.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 552 | 1.158 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_cart_spawner_edit(uint64_t ctx, uint64_t cart, const uint8_t* changes_ptr, size_t changes_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Wagonik z generatorem. |
| `changes` | `bytes` | Nienazwany związek NBT do 512 bajtów. Podaj co najmniej jedno z pól `Delay`, `MinSpawnDelay`, `MaxSpawnDelay`, `SpawnCount`, `MaxNearbyEntities`, `RequiredPlayerRange` i `SpawnRange` jako short. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_spawner_reset

Natychmiast resetuje zwykły generator mobów. Ustawia opóźnienie, losuje następnego moba, gdy są opcje, i wysyła zdarzenie 1. Nie próbuje tworzyć moba. Chroniona zmiana daje `conflict`. Zwraca `bad_argument`, jeśli opóźnienia lub wagi są za duże do losowania. Zwraca `not_found`, jeśli chunk nie jest wczytany lub nie ma tam takiego generatora.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 553 | 1.158 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_spawner_reset(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

W razie powodzenia zwraca 0.

## live_cart_spawner_reset

Natychmiast resetuje wagonik z generatorem. Ustawia opóźnienie, losuje następnego moba, gdy są opcje, i wysyła zdarzenie 1. Nie próbuje tworzyć moba. Chroniona zmiana daje `conflict`. Zwraca `bad_argument`, jeśli opóźnienia lub wagi są za duże do losowania. Zwraca `not_found`, jeśli to nie jest wczytany wagonik z generatorem, oraz `conflict`, gdy obsługuje go inny region.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 554 | 1.158 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_cart_spawner_reset(uint64_t ctx, uint64_t cart);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `cart` | [`handle:entity`](README.md#handles) | Wagonik z generatorem. |

W razie powodzenia zwraca 0.

## live_trial_spawner

Odczytuje oba zestawy reguł generatora prób z bieżącymi pakietami danych tego świata. Zwraca `not_found`, jeśli chunk nie jest wczytany lub nie ma tam takiego generatora. Odpowiedź powyżej 1 MiB daje `budget_exceeded`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 555 | 1.158 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_trial_spawner(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |

Wynik: `bytes`. Nienazwany związek NBT do 1 MiB. Każdy tryb podaje obowiązujące ustawienia, źródło i ewentualny zapisany klucz. Zawiera też `target_cooldown_length`, `required_player_range` i `can_spawn`. Źródło to `named`, `inline`, `default` lub `missing`. Późniejsze wersje mogą dodać inne.

## live_entity_active_item

Odczytuje przedmiot używany w chwili ostatniej aktualizacji instancji na żywo. Oczekujące zmiany w slotach nie wpływają na odczyt.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 560 | 1.161 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_active_item(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Gracz, żywy mob lub stojak na zbroję. |

Wynik: `bytes`. Bezimienny znacznik NBT typu Compound o rozmiarze do 1 MiB. Jest pusty, gdy byt niczego nie używa lub brakuje stosu, którego można użyć. W pozostałych przypadkach zawiera `hand` (Int, 0 dla głównej ręki lub 1 dla drugiej), `item` (Compound), `duration` i `remaining` (Int) oraz opcjonalnie `block_delay` (Int, tylko dla graczy). Czas jest podany w tickach ze znakiem. `remaining` może być ujemne.

## live_actor_controls

Odczytuje bieżące sygnały sterowania i flagi kolizji z uprawnieniem `live`. Pomija `climbing`, gdy brakuje danych. Nie żąda wczytania chunków.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 561 | 1.161 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_actor_controls(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Gracz, żywy mob lub stojak na zbroję. |

Wynik: `bytes`. Bezimienny znacznik NBT typu Compound o rozmiarze do 1024 bajtów. `horizontal_collision`, `vertical_collision` i opcjonalne pole `climbing` mają typ Byte (0 lub 1). Gracze mają `input_flags` (Int, 0–127). Moby i stojaki na zbroję mają `body_yaw`, `sideways`, `upward`, `forward` (Float) i `jumping` (Byte, 0 lub 1).

## live_projectile_state

Odczytuje pocisk w instancji live bez wywoływania trafienia ani zdarzenia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 562 | 1.162 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_projectile_state(uint64_t ctx, uint64_t projectile, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Lokalny pocisk. |

Wynik: [`layout:LiveProjectile`](types.md#liveprojectile). Migawka rodziny, właściciela, flag i odpowiednich pól.

## live_arrow_edit

Sprawdza wszystkie zmiany przed bezpośrednią aktualizacją strzały. Zwraca true po zmianie, a false przy równoważnych wartościach. Późniejszy błąd wtyczki nie cofa zmiany.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 563 | 1.162 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_arrow_edit(uint64_t ctx, uint64_t projectile, const uint8_t* patch_ptr, size_t patch_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Lokalna strzała zwykła lub widmowa. |
| `patch` | [`layout:LiveArrowEdit`](types.md#livearrowedit) | Pola do zmiany. Wstrzymanie obsługi kontaktu daje `conflict`. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_projectile_can_hit

Sprawdza, czy lecący pocisk może teraz trafić. Uwzględnia właściciela, pojazd, drużynę, wcześniejsze kontakty i części smoka. Nie powoduje trafienia ani nie nadaje uprawnień. Zasięg, ochrona i obrażenia podlegają osobnej ocenie.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 564 | 1.162 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_projectile_can_hit(uint64_t ctx, uint64_t projectile, uint64_t target);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `projectile` | [`handle:entity`](README.md#handles) | Lokalny pocisk. |
| `target` | [`handle:entity`](README.md#handles) | Kandydat na cel w tym samym świecie. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_objective

Odczytuje jeden cel na głównej tablicy wyników bez wyliczania wyników. Brak celu powoduje błąd `not_found`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 565 | 1.163 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_objective(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `objective` | `str` | Nazwa celu. |

Wynik: `bytes`. Bezimienny znacznik złożony NBT z polami `serial`, `criterion`, `title`, `hearts`, `auto_update`, `read_only`, `slots` i opcjonalnym polem `format`. Typy i limity opisuje poradnik o instancji live. Późniejsze wersje mogą dodać pola, miejsca i formaty.

## live_objective_edit

Zmienia tytuł, sposób wyświetlania, automatyczne aktualizacje lub format liczb dla jednego celu. Zwraca true, jeśli coś się zmieniło.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 566 | 1.163 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_objective_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* changes_ptr, size_t changes_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `objective` | `str` | Nazwa celu. |
| `serial` | `i32` | Numer seryjny zwrócony przez `live_objective` podczas bieżącego uruchomienia serwera. Zastąpienie celu powoduje błąd `conflict`. |
| `changes` | `bytes` | Bezimienny znacznik złożony NBT z dowolną kombinacją pól `title`, `hearts`, `auto_update`, `format` i `clear_format`. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_score

Odczytuje wynik jednego wpisu. Brakujący wynik nie jest tworzony.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 567 | 1.163 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_score(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `objective` | `str` | Nazwa celu. |
| `serial` | `i32` | Numer seryjny z `live_objective`. |
| `holder` | `str` | Dokładna nazwa wpisu. |

Wynik: `bytes`. Zero bajtów, jeśli wynik nie istnieje. W przeciwnym razie bezimienny znacznik złożony NBT z polami `value`, `locked` oraz opcjonalnymi polami `label` i `format`.

## live_score_edit

Zmienia wynik, jeśli jego wartość nadal się zgadza. Zwraca true, jeśli coś się zmieniło. Inna wartość lub próba zapisu wartości tylko do odczytu powoduje błąd `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 568 | 1.163 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_score_edit(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, const uint8_t* changes_ptr, size_t changes_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `objective` | `str` | Nazwa celu. |
| `serial` | `i32` | Numer seryjny z `live_objective`. |
| `holder` | `str` | Dokładna nazwa wpisu. |
| `changes` | `bytes` | Bezimienny znacznik złożony NBT z bieżącą wartością w `expected` i dowolną kombinacją pól `value`, `label`, `clear_label`, `format` i `clear_format`. Aby utworzyć brakujący wynik, pomiń `expected` i podaj `value`. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_score_reset

Usuwa jeden wynik, jeśli jego wartość nadal się zgadza, także wynik tylko do odczytu. Zwraca false, gdy wyniku nie ma. Inna wartość powoduje błąd `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 569 | 1.163 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_score_reset(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial, const uint8_t* holder_ptr, size_t holder_len, int32_t expected);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `objective` | `str` | Nazwa celu. |
| `serial` | `i32` | Numer seryjny z `live_objective`. |
| `holder` | `str` | Dokładna nazwa wpisu. |
| `expected` | `i32` | Wartość wyniku do sprawdzenia. Porównanie pomija blokadę, etykietę i format liczb. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_equipment_apply

Zmienia wyposażenie moba lub stojaka na zbroję w jednym kroku. Świat, UUID, typ i wszystkie wskazane miejsca muszą się nadal zgadzać. Zmiana zawartości miejsca daje `conflict`, podobnie jak odmowa reguły ochrony lub region, który właśnie używa bytu. Daje `stale_handle`, gdy bytu już nie ma lub nie jest to wskazany byt, `not_found` w chunku, który nie jest w pełni wczytany, oraz `bad_argument` dla gracza, bytu nieożywionego lub przedmiotu, który nie pasuje do miejsca. Zwraca informację, czy coś się zmieniło.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 570 | 1.165 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_equipment_apply(uint64_t ctx, uint64_t entity, uint64_t world, const uint8_t* uuid_ptr, size_t uuid_len, uint64_t kind, const uint8_t* changes_ptr, size_t changes_len, uint32_t quiet);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Byt inny niż gracz. |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `uuid` | [`layout:Uuid`](types.md#uuid) | Identyfikator UUID. |
| `kind` | [`handle:registry_entry`](README.md#handles) | Typ bytu. |
| `changes` | `bytes` | Lista NBT złożona z 1 do 8 znaczników złożonych, łącznie do 1 MiB zarówno po wysłaniu, jak i w pamięci, zagnieżdżona najwyżej na 64 poziomy. Przekroczenie daje `budget_exceeded`. Każdy zawiera unikalne pole `slot` (`LiveSlot` jako liczbę całkowitą) i zapisane stosy `before` oraz `after`. Pusty znacznik złożony oznacza puste miejsce. |
| `quiet` | `bool` | Pomija dźwięki tej zmiany. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_conversion_state

Odczytuje stan jednego rodzaju przemiany lokalnego moba.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 573 | 1.167 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_conversion_state(uint64_t ctx, uint64_t entity, uint32_t track, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywy mob z podstawowej wersji gry we wczytanym chunku. |
| `track` | `u32` | 1 woda, 2 sypki śnieg, 3 leczenie osadnika zombie, 4 zombifikacja. |

Wynik: [`layout:LiveConversion`](types.md#liveconversion). Bieżący licznik, czas ekspozycji i flagi.

## live_conversion_edit

Natychmiast zmienia stan przemiany lokalnego moba. Zwraca informację, czy coś się zmieniło. O samej przemianie nadal decyduje zwykły tick.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 574 | 1.167 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_conversion_edit(uint64_t ctx, uint64_t entity, uint32_t track, const uint8_t* patch_ptr, size_t patch_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywy mob z podstawowej wersji gry we wczytanym chunku. |
| `track` | `u32` | 1 woda, 2 sypki śnieg, 3 leczenie osadnika zombie, 4 zombifikacja. |
| `patch` | [`layout:LiveConversionEdit`](types.md#liveconversionedit) | Jedna sprawdzona zmiana tego rodzaju przemiany. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_mob_timer

Odczytuje jeden licznik czasu lokalnego moba.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 575 | 1.167 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_mob_timer(uint64_t ctx, uint64_t entity, uint32_t timer, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywy mob z podstawowej wersji gry we wczytanym chunku. |
| `timer` | `u32` | 1 limit życia dręczyciela, 2 dotychczasowy czas życia endermita, 3 czas oczekiwania na powielenie się otuszka. |

Wynik: [`layout:LiveMobTimer`](types.md#livemobtimer). Licznik czasu i flagi moba.

## live_mob_timer_set

Ustawia jeden licznik czasu lokalnego moba. Zwraca informację, czy wartość się zmieniła.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 576 | 1.167 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_mob_timer_set(uint64_t ctx, uint64_t entity, uint32_t timer, int32_t ticks);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywy mob z podstawowej wersji gry we wczytanym chunku. |
| `timer` | `u32` | 1 limit życia dręczyciela, 2 dotychczasowy czas życia endermita, 3 czas oczekiwania na powielenie się otuszka. |
| `ticks` | `i32` | Nieujemna liczba ticków. Endermity dopuszczają maksymalnie 2400. Użyj -1, aby usunąć limit życia dręczyciela lub wstrzymać odliczanie otuszka. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_creeper_fuse

Odczytuje stan lontu lokalnego creepera.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 577 | 1.167 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_creeper_fuse(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywy creeper z podstawowej wersji gry we wczytanym chunku. |

Wynik: [`layout:LiveCreeperFuse`](types.md#livecreeperfuse). Bieżący stan lontu i flagi.

## live_creeper_fuse_edit

Zmienia stan lontu creepera. Zwraca informację, czy coś się zmieniło. Następny tick obsługuje odliczanie i ewentualny wybuch.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 578 | 1.167 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_creeper_fuse_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywy creeper z podstawowej wersji gry we wczytanym chunku. |
| `patch` | [`layout:LiveCreeperEdit`](types.md#livecreeperedit) | Jedna zmiana stanu lontu sprawdzana w całości. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_bee_timers

Odczytuje liczniki czasu lokalnej pszczoły.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 579 | 1.167 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_bee_timers(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywa pszczoła z podstawowej wersji gry we wczytanym chunku. |

Wynik: [`layout:LiveBeeTimers`](types.md#livebeetimers). Bieżące liczniki i flagi pszczoły.

## live_bee_timers_edit

Zmienia liczniki czasu pszczoły na miejscu. Zwraca informację, czy coś się zmieniło. Podanie nektaru zeruje czas bez nektaru.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 580 | 1.167 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_bee_timers_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywa pszczoła z podstawowej wersji gry we wczytanym chunku. |
| `patch` | [`layout:LiveBeeEdit`](types.md#livebeeedit) | Jedna zmiana stanu pszczoły sprawdzana w całości. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_explode_at

Wywołuje eksplozję bez bytu źródłowego. Inne wtyczki mogą ją anulować, zmienić jej siłę lub oszczędzić bloki. Chunk ze środkiem eksplozji musi być wczytany. Zwraca true, jeśli doszło do eksplozji, nawet gdy wybuch niczego nie dosięgnął.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 581 | 1.168 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_explode_at(uint64_t ctx, uint64_t world, const uint8_t* at_ptr, size_t at_len, float power, uint32_t fire, uint32_t blocks, const uint8_t* damage_ptr, size_t damage_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `at` | [`layout:Vec3`](types.md#vec3) | Środek. |
| `power` | `f32` | Siła od 0 do 128, dla TNT 4. |
| `fire` | `bool` | Czy po eksplozji ma pozostać ogień. |
| `blocks` | [`enum:LiveExplosion`](types.md#liveexplosion) | Wpływ eksplozji na bloki. |
| `damage` | `str` | ID typu obrażeń. Pomiń, aby użyć domyślnego typu obrażeń od eksplozji. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_storage_slot_move

Wkłada zasób do jednego slotu lub zbiornika w magazynie innych wtyczek we wskazanym miejscu lub go z niego wyjmuje, tak jak `SlottedStorage.getSlot` z Fabrica oraz handlery przedmiotów i płynów z NeoForge i Forge. Sloty są liczone od 0 w kolejności, w jakiej `live_storage_read` podaje widoki dla tej samej strony. Poza tym wszystko, także wyniki, jest takie jak w `live_storage_move`. Zwraca `unsupported`, gdy do magazynu nie można dotrzeć slot po slocie, oraz `0` dla slotu, którego nie ma. Przy `simulate` zwraca `unsupported` także wtedy, gdy wtyczka magazynu nie odpowiada na `storage_slot_move`, również dlatego, że blok nie ma po tej stronie magazynu tego rodzaju, co pokazuje `live_storage_read`. Rzeczywiste przeniesienie bez odpowiedzi daje `service_failed`, bo mogło się odbyć, więc najpierw je zasymuluj.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 585 | 1.170 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_storage_slot_move(uint64_t ctx, uint64_t world, int32_t x, int32_t y, int32_t z, uint32_t side, uint32_t kind, uint32_t slot, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint32_t simulate, int64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |
| `x` | `i32` | X. |
| `y` | `i32` | Y. |
| `z` | `i32` | Z. |
| `side` | `u32` | Strona: 0 dół, 1 góra, 2 północ, 3 południe, 4 zachód, 5 wschód lub 6, jeśli nie określono strony. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Zawartość magazynu. |
| `slot` | `u32` | Slot lub zbiornik, liczony od 0 tak, jak podaje je `live_storage_read` dla tej strony. |
| `variant` | `bytes` | Wariant zasobu: pusty dla energii. Dla przedmiotu lub płynu to identyfikator z czasu działania jako `u32` w formacie little-endian, a po nim, jeśli zasób ma komponenty, nienazwany binarny znacznik złożony NBT. |
| `amount` | `i64` | Największa ilość do przeniesienia: liczba przedmiotów, jednostki droplet płynu lub jednostki energii. |
| `take` | `bool` | Czy zasób jest wyjmowany. W przeciwnym razie jest wkładany. |
| `simulate` | `bool` | Czy tylko podać, ile zostałoby przeniesione. |

Wynik: `i64`. Ilość, która została przeniesiona lub, przy `simulate`, zostałaby przeniesiona: liczba przedmiotów, jednostki droplet płynu lub jednostki energii.

## live_player_revoke

Cofa graczowi zaliczenie kryterium postępu. Zwraca, czy gracz je miał. To, co dał postęp, pozostaje. Zwraca `bad_argument` dla błędnie sformatowanego identyfikatora i `not_found` dla nieznanego postępu lub kryterium.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 589 | 1.171 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_revoke(uint64_t ctx, uint64_t player, const uint8_t* advancement_ptr, size_t advancement_len, const uint8_t* criterion_ptr, size_t criterion_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `advancement` | `str` | ID postępu. |
| `criterion` | `str` | Kryterium. Pomiń, aby cofnąć wszystkie kryteria. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_scoreboard_names

Podaje nazwy z głównej tablicy wyników w kolejności gry. Odczytaj wszystkie strony w jednym wywołaniu. Nieznany rodzaj powoduje błąd `bad_argument`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 590 | 1.171 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_scoreboard_names(uint64_t ctx, uint32_t kind, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `kind` | `u32` | 1 cele, 2 drużyny, 3 wpisy, dla których tablica przechowuje wyniki. |
| `offset` | `u32` | Ile nazw pominąć. Zacznij od 0 i dodawaj długość każdej strony. |

Wynik: `bytes`. Jedna nienazwana lista NBT zawierająca do 4 096 ciągów znaków i zajmująca do 1 MiB. Zero bajtów na końcu.

## live_display_slot

Pokazuje cel w miejscu wyświetlania lub czyści to miejsce. Zwraca true, jeśli miejsce się zmieniło. Nieznane miejsce powoduje błąd `bad_argument`, brak celu `not_found`, a zastąpiony cel `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 591 | 1.171 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_display_slot(uint64_t ctx, const uint8_t* slot_ptr, size_t slot_len, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `slot` | `str` | `list`, `sidebar`, `below_name` lub `sidebar.team.` z kolorem drużyny, na przykład `sidebar.team.red`. |
| `objective` | `str` | Nazwa celu lub pusty ciąg znaków, aby wyczyścić miejsce. |
| `serial` | `i32` | Numer seryjny z `live_objective` lub 0 dla pustej nazwy. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_objective_remove

Usuwa cel wraz z wynikami i zabiera go ze wszystkich miejsc wyświetlania. Brak celu powoduje błąd `not_found`, a zastąpiony cel `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 592 | 1.171 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_objective_remove(uint64_t ctx, const uint8_t* objective_ptr, size_t objective_len, int32_t serial);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `objective` | `str` | Nazwa celu. |
| `serial` | `i32` | Numer seryjny z `live_objective`. |

W razie powodzenia zwraca 0.

## live_team_page

Odczytuje stronę członków drużyny, także takiej, która przekracza limity `live_team_members`. Brak drużyny powoduje błąd `not_found`, a inny numer seryjny `conflict`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 593 | 1.171 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_team_page(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, int32_t serial, uint32_t offset, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `name` | `str` | Dokładna, niepusta nazwa drużyny. Przekroczenie 128 bajtów w UTF-8 powoduje błąd `budget_exceeded`. |
| `serial` | `i32` | Dodatni numer seryjny z odczytanego stanu, ważny tylko do ponownego uruchomienia serwera. |
| `offset` | `u32` | Ile nazw pominąć. Zacznij od 0 i dodawaj długość każdej strony. |

Wynik: `bytes`. Jedna nienazwana lista NBT zawierająca do 4 096 ciągów znaków i zajmująca do 1 MiB. Zero bajtów na końcu.

## live_entry_reset

Usuwa wpis z głównej tablicy wyników wraz ze wszystkimi wynikami, także tylko do odczytu. Zwraca true, jeśli tablica miała ten wpis.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 594 | 1.171 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entry_reset(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `holder` | `str` | Dokładna nazwa wpisu. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_item_storage_read

Zawartość przedmiotu innej wtyczki, np. noszonego zbiornika lub baterii, tak jak odczytują ją `ItemStorage.ITEM` i podobne w Fabricu oraz capabilities przedmiotów w NeoForge i Forge. Definicja przedmiotu ma `storage: 1b`, a instancja jego wtyczki odpowiada na `item_storage_read`. Odpowiedź i błędy są takie jak w `live_storage_read`: `not_found` dla przedmiotów vanilla, przedmiotów własnej wtyczki i takich, które nie mają magazynu tego rodzaju. `bad_argument` dla stosu, który nie składa się z dokładnie jednego przedmiotu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 595 | 1.172 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_item_storage_read(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `stack` | `bytes` | Stos z jednym przedmiotem. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Zawartość magazynu. |

Wynik: `bytes`. Widoki w postaci, w jakiej zwraca je `live_storage_read`.

## live_item_storage_move

Czym stanie się przedmiot innej wtyczki po włożeniu lub wyjęciu zasobu. **Samo wywołanie niczego nie zmienia**: zwraca ilość, która zostałaby przeniesiona, i stos w nowej postaci. Wtyczka umieszcza go w miejscu starego albo odrzuca, a wtedy nic się nie stało. Dlatego nie ma tu `simulate`. Definicja przedmiotu ma `storage: 1b`, a instancja jego wtyczki odpowiada na `item_storage_move`. Błędy są takie jak w `live_storage_move`, ale nigdy `conflict`. Zwraca `not_found`, gdy jego wtyczka nic nie odpowie, oraz `bad_argument` dla stosu, który nie składa się z dokładnie jednego przedmiotu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 596 | 1.172 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_item_storage_move(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t kind, const uint8_t* variant_ptr, size_t variant_len, int64_t amount, uint32_t take, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `stack` | `bytes` | Stos z jednym przedmiotem. |
| `kind` | [`enum:StorageKind`](types.md#storagekind) | Zawartość magazynu. |
| `variant` | `bytes` | Wariant zasobu: pusty dla energii. Dla przedmiotu lub płynu to identyfikator z czasu działania jako `u32` w formacie little-endian, a po nim, jeśli zasób ma komponenty, nienazwany binarny znacznik złożony NBT. |
| `amount` | `i64` | Największa ilość do przeniesienia: liczba przedmiotów, jednostki droplet płynu lub jednostki energii. |
| `take` | `bool` | Czy zasób jest wyjmowany. W przeciwnym razie jest wkładany. |

Wynik: `bytes`. Ilość jako `i64` w formacie little-endian, a następnie stos w nowej postaci, nic dla pustego.

## live_mob_link

Odczytuje, z którym bytem powiązany jest mob. Daje `not_found`, gdy takiego nie ma lub już zniknął, a `bad_argument` dla moba, który nie ma takiego powiązania.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 597 | 1.175 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_mob_link(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t* out);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywy mob we wczytanym chunku. |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | Wybór powiązania. |

Wynik: [`handle:entity`](README.md#handles). Drugi byt.

## live_mob_link_set

Zmienia byt, z którym powiązany jest mob. Celem języka żaby może być dowolny inny byt w jej świecie. Lama opuszcza swoją karawanę i staje za inną lamą, za którą nikt jeszcze nie idzie. Daje `conflict`, gdy ktoś już za nią idzie lub gdy inna wtyczka chroni lamę, której dotyczy zmiana, a `bad_argument` dla lamy, która już idzie za tą. Zaklęcie przywoływacza przyjmuje żywą owcę, a głowa withera żywego moba lub gracza. Powiązanie tylko do odczytu daje `unsupported`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 598 | 1.175 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_mob_link_set(uint64_t ctx, uint64_t entity, uint32_t link, uint64_t other);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywy mob we wczytanym chunku. |
| `link` | [`enum:LiveMobLink`](types.md#livemoblink) | Wybór powiązania. |
| `other` | [`handle:entity`](README.md#handles) | Drugi byt albo 0, jeśli ma nie być żadnego. Może to być uchwyt null. |

W razie powodzenia zwraca 0.

## live_mob_spot

Odczytuje blok, który pamięta mob. Daje `not_found`, gdy mob żadnego nie pamięta, a `bad_argument` dla moba, który nigdy tego nie robi.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 599 | 1.175 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_mob_spot(uint64_t ctx, uint64_t entity, uint32_t spot, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywy mob we wczytanym chunku. |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | Wybór bloku. |

Wynik: [`layout:BlockPos`](types.md#blockpos). Pozycja bloku.

## live_mob_spot_set

Zmienia blok, który pamięta mob. Otuszek zaczyna tańczyć przy szafie grającej oddalonej o mniej niż 10 bloków. Każdy inny blok daje `bad_argument`, a otuszek z wyłączoną SI lub w panice daje `conflict`. Usunięcie jego szafy grającej przerywa taniec.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 600 | 1.175 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_mob_spot_set(uint64_t ctx, uint64_t entity, uint32_t spot, const uint8_t* pos_ptr, size_t pos_len, uint32_t present);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Żywy mob we wczytanym chunku. |
| `spot` | [`enum:LiveMobSpot`](types.md#livemobspot) | Wybór bloku. |
| `pos` | [`layout:BlockPos`](types.md#blockpos) | Blok w świecie moba. |
| `present` | `bool` | True, aby użyć `pos`, false, aby usunąć blok. |

W razie powodzenia zwraca 0.

## live_raids

Odczytuje najazdy w świecie. Pomija taki, którego własny tick właśnie trwa.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 601 | 1.175 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_raids(uint64_t ctx, uint64_t world, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat. |

Wynik: [`layouts:LiveRaid`](types.md#liveraid). Najazdy.

## live_raid_heroes

Odczytuje, kto walczył w najeździe i zostanie bohaterem, jeśli gracze wygrają. Daje `not_found` dla najazdu, którego nie zwraca `live_raids`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 602 | 1.175 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_raid_heroes(uint64_t ctx, uint64_t world, int32_t raid, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat najazdu. |
| `raid` | `i32` | Identyfikator najazdu. |

Wynik: [`layouts:Uuid`](types.md#uuid). Gracze.

## live_raid_set

Zmienia poziom omenu najazdu lub liczbę jego fal. Daje `not_found` dla najazdu, którego nie zwraca `live_raids`, `bad_argument` dla liczby, której nie może mieć, a `conflict` dla zakończonego najazdu, dla poziomu omenu poniżej 2, gdy fala dodatkowa już nadeszła, i gdy inna wtyczka chroni jego środek.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 603 | 1.175 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_raid_set(uint64_t ctx, uint64_t world, int32_t raid, uint32_t what, int32_t value);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Świat najazdu. |
| `raid` | `i32` | Identyfikator najazdu. |
| `what` | [`enum:LiveRaidCount`](types.md#liveraidcount) | Wybór wartości. |
| `value` | `i32` | Nowa wartość. |

W razie powodzenia zwraca 0.

## live_player_mining

Sprawdza wybrany przedmiot na bloku w świecie gracza. Zwraca `not_found`, jeśli chunk nie jest w pełni wczytany. Nie rozpoczyna wydobycia.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 617 | 1.177 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_player_mining(uint64_t ctx, uint64_t player, int32_t x, int32_t y, int32_t z, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Gracz. |
| `x` | `i32` | Współrzędna X bloku. |
| `y` | `i32` | Współrzędna Y bloku. |
| `z` | `i32` | Współrzędna Z bloku. |

Wynik: [`layout:MiningPreview`](types.md#miningpreview). Reguły narzędzia i szybkości wydobycia z uwzględnieniem bieżących atrybutów i efektów gracza.

## live_station_preview

Sprawdza podane stosy według bieżących receptur bez otwierania menu, zmieniania przedmiotów, przyznawania doświadczenia ani wywoływania wtyczki. Jeśli żadna receptura nie pasuje, zwraca pustą listę. Pasująca receptura może nie dać żadnego przedmiotu, na przykład przy ponownym nałożeniu tego samego zdobienia zbroi. Zarówno żądanie, jak i odpowiedź mogą mieć najwyżej 1 MiB. Limit wynosi 256 dopasowań. Po przekroczeniu któregokolwiek limitu podgląd zwraca `budget_exceeded` bez częściowej listy.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 618 | 1.177 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_station_preview(uint64_t ctx, uint64_t world, uint32_t station, const uint8_t* inputs_ptr, size_t inputs_len, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `world` | [`handle:world`](README.md#handles) | Wczytany świat. |
| `station` | [`enum:RecipeStation`](types.md#recipestation) | Stanowisko do sprawdzenia. |
| `inputs` | `bytes` | Do obróbki cieplnej lub cięcia kamienia przekaż jeden stos w formacie Live. Przy warzeniu przekaż najpierw butelkę, a potem składnik do warzenia. Przy kuciu przekaż kolejno szablon, przedmiot bazowy i dodatek. Puste mogą być tylko stosy szablonów i dodatków. Każdy stos poprzedź jego długością w bajtach jako `u32`, zaczynając od najmniej znaczącego bajtu. |

Wynik: `bytes`. Najpierw podana jest liczba dopasowań, a dla każdego z nich kolejno identyfikator receptury w UTF-8, bezimienny złożony znacznik NBT i stos wynikowy w formacie Live (pusty, jeśli nie powstał żaden przedmiot). Każde pole poprzedza jego długość w bajtach. Wszystkie długości i liczbę dopasowań zapisano jako `u32`, od najmniej znaczącego bajtu. Znacznik zawiera `type`, zadeklarowany składnik `ingredient` lub obecne w recepturze kowalskiej pola `template`, `base`, `addition` oraz `result` lub `pattern`. Receptury warzenia zawierają `input`, `reagent` i `output` w miejsce pól właściwych dla kucia lub obróbki cieplnej. Receptury obróbki cieplnej podają także `cookingtime` w tickach i `experience` jako liczbę zmiennoprzecinkową. Zignoruj wszystkie pola po liście.

## live_entity_recovery

Natychmiast odczytuje pociski tkwiące w ciele i ochronę przed kolejnymi trafieniami.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 623 | 1.177 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_recovery(uint64_t ctx, uint64_t entity, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Wczytany gracz, mob lub stojak na zbroję. |

Wynik: [`layout:LivingRecovery`](types.md#livingrecovery). Bieżące liczby, czasy odliczania i próg obrażeń.

## live_entity_recovery_edit

Natychmiast zmienia stan regeneracji bez trafienia, zatrucia ani tworzenia pocisku. Zwraca true, jeśli coś się zmieniło.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 624 | 1.177 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_entity_recovery_edit(uint64_t ctx, uint64_t entity, const uint8_t* patch_ptr, size_t patch_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `entity` | [`handle:entity`](README.md#handles) | Wczytany gracz, mob lub stojak na zbroję. |
| `patch` | [`layout:RecoveryPatch`](types.md#recoverypatch) | Pola do zmiany. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_hook_state

Odczytuje haczyk wędki w instancji live, z wcześniejszymi zmianami live. Nie losuje liczb i nie sprawdza żadnego bloku.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 627 | 1.177 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_hook_state(uint64_t ctx, uint64_t hook, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Lokalny haczyk wędki. Haczyk, którego już nie ma, zwraca `stale_handle`, ten, który przetwarza inny region, zwraca `out_of_region`, a inny byt `bad_argument`. |

Wynik: [`layout:FishingHook`](types.md#fishinghook). Haczyk w obecnym stanie.

## live_hook_timer_set

Zmienia odliczanie haczyka unoszącego się na wodzie, jeśli to wciąż to, które odczytała wtyczka. Zwraca false, jeśli ma już tyle ticków. Własne ticki haczyka biegną dalej od tego miejsca. Wywołanie nie losuje liczb i nie zgłasza postępu.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 628 | 1.177 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_hook_timer_set(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected, int32_t ticks);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Obecny rzut wędkarza, który wciąż może nim łowić, we wczytanym chunku. Rzut, którego już nie ma lub który nie należy już do niego, zwraca `stale_handle`, ten, który przetwarza inny region, zwraca `out_of_region`, niewczytany chunk `not_found`, a inny byt `bad_argument`. Ochrona, brak wędki, żyłka dłuższa niż jej największa długość lub haczyk w trakcie swojego ticka zwraca `conflict`. |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | Trwające odliczanie. `none` zwraca `bad_argument`. |
| `expected` | `i32` | Liczba ticków, które mu zostały. Jeśli biegnie inne odliczanie lub została inna liczba, zwraca `conflict`. |
| `ticks` | `i32` | Liczba ticków do ustawienia: co najmniej 1 dla `wait`, od 1 do 80 dla `approach` i od 1 do `expected` dla `bite`. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.

## live_hook_restart

Kończy odliczanie haczyka unoszącego się na wodzie, razem ze zbliżaniem się lub braniem, i losuje nowe oczekiwanie z zakresu rzutu własnymi liczbami losowymi haczyka, pomniejszone o `lure` wędki, jeśli się liczy. Gdy wynik to zero lub mniej, żadne odliczanie nie biegnie, a następny tick haczyka w wodzie losuje ponownie. Utracone branie nie jest zgłaszane.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 629 | 1.177 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_hook_restart(uint64_t ctx, uint64_t hook, uint32_t timer, int32_t expected);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Obecny rzut, na tych samych zasadach co w `live_hook_timer_set`. |
| `timer` | [`enum:FishingHookTimer`](types.md#fishinghooktimer) | Trwające odliczanie lub `none`. |
| `expected` | `i32` | Liczba ticków, które mu zostały, 0 dla `none`. Jeśli to się zmieniło, zwraca `conflict`. |

W razie powodzenia zwraca 0.

## live_hook_edit

Wybiera, z czego rzut losuje późniejsze oczekiwania i zbliżania się, dopóki żyłka jest zarzucona. Sprawdza całą zmianę, zanim cokolwiek zmieni. Zwraca false, jeśli nic się nie zmienia. Trwające odliczanie biegnie dalej, a wywołanie nie losuje liczb.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 630 | 1.177 | live | `live` | `live` | odporne na zmiany wersji |

```c
int32_t calcite_v1_live_hook_edit(uint64_t ctx, uint64_t hook, const uint8_t* patch_ptr, size_t patch_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `hook` | [`handle:entity`](README.md#handles) | Obecny rzut, na tych samych zasadach co w `live_hook_timer_set`. Haczyk może też być w locie lub zaczepiony o byt. |
| `patch` | [`layout:LiveHookEdit`](types.md#livehookedit) | Ustawienia do zmiany. Wartości poza ich granicami zwracają `bad_argument`. |

Zwraca 1 dla odpowiedzi twierdzącej i 0 dla przeczącej.
