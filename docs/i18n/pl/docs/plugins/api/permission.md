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

## player_set_permissions

Gir en spiller tillatelser eller tar dem fra spilleren, uansett hva nivået, standardverdiene og tillatelsesleverandøren sier, slik Bukkits vedlegg gjør. De oppgitte tillatelsene er alt pluginen sier om spilleren fra nå av: en tom samling tar tilbake det den sa før. Når flere plugins sier noe om samme tillatelse, bestemmer den som kalte sist. Det gjelder til spilleren går, eller pluginen deaktiveres eller lastes på nytt. Det gjelder også Minecrafts egne kommandoer, med navnene de har i Paper: med `minecraft.command.op` kan en som ikke er operatør, kjøre `/op` og gjøre seg selv til operatør. Med `require-trusted-plugins=true` krever det også `session_op` å gi Minecrafts kommandoer, men ikke å ta dem bort.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 507 | 1.31 | region, global, server, live | `player_admin` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_player_set_permissions(uint64_t ctx, uint64_t player, const uint8_t* nodes_ptr, size_t nodes_len);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `nodes` | `bytes` | En NBT-samling med en byte for hver tillatelse, opptil 4096: 1 hvis spilleren har den, 0 hvis ikke. |

W razie powodzenia zwraca 0.

## permission_answers

Får serveren til å spørre pluginen om en spiller har en tillatelsesnode den ikke har sagt noe om med `player_set_permissions`, eller til å slutte med det. Spørsmålet kommer i et kall av typen `provider` med tomt mål. Inndataene er operasjonen, 0, som `u32`, spillerens håndtak som `u64` og noden, og resultatet er én byte: 1 hvis spilleren har den, 0 hvis ikke og 2 for ingen mening. Bare en annen plugins sjekk i global- eller server-omfanget venter på svaret, aldri en i en region. Svaret gjelder til pluginen kaller `player_set_permissions` for spilleren eller denne funksjonen. Svarer flere plugins, blir den som kalte denne sist, spurt.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 650 | 1.31 | region, global, server, live | `player_admin` | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_answers(uint64_t ctx, uint32_t on);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `on` | `bool` | Om den skal spørres. |

W razie powodzenia zwraca 0.

## permission_nodes

Tillatelsesnodene pluginene har registrert, og de kommandoene deres krever, for en plugin som sier hvem som har dem. En NBT-samling: `version`, en long som endres når en node kommer til eller forsvinner, og med mindre den er `seen`, `nodes`, en samling med en byte for hver node, dens `PermissionDefault`. En node ingen plugin har registrert, har `op_level_4`.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 652 | 1.31 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_nodes(uint64_t ctx, uint64_t seen, uint8_t* out_ptr, size_t out_cap);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `seen` | `u64` | Versjonen pluginen allerede har, eller 0. |

Wynik: `bytes`. Nodene, en NBT-samling.

## permission_set_default

Registrerer en tillatelsesnode etter at pluginen er lastet, eller endrer standardverdien til en den har registrert. Det gjelder med en gang, også for kommandoene spillerne ser, og blir tatt tilbake hvis kallet feiler.

| ID | Od wersji | Zakresy | Uprawnienie | Funkcja | API |
| --- | --- | --- | --- | --- | --- |
| 656 | 1.31 | region, global, net, server, live | brak | `core` | odporne na zmiany wersji |

```c
int32_t calcite_v1_permission_set_default(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parametr | Typ | Opis |
| --- | --- | --- |
| `node` | `str` | Noden, for eksempel `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Hvem som har tillatelsen som standard. |

W razie powodzenia zwraca 0.
