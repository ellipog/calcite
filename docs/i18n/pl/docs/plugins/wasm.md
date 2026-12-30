---
title: Budowanie wtyczki WASM
description: Skompiluj wtyczkę napisaną w języku Calx do modułu WebAssembly, załaduj go w Wasmtime i umieść w pakiecie jako plugin.wasm.
---

# Budowanie wtyczki WASM

Wtyczka WASM to moduł WebAssembly, który Calcite uruchamia w izolowanym środowisku Wasmtime. Wywołuje te same funkcje `calcite_v1` co wtyczka natywna i podlega tym samym zasadom przyznawania uprawnień. Dzięki temu możesz skompilować obie wersje wtyczki z tego samego kodu źródłowego. Ten sam moduł działa na wszystkich systemach obsługiwanych przez serwer i można go załadować bez wpisu w `trusted-plugins`.

Zacznij w katalogu tymczasowym z czterema plikami z poradnika [Twoja pierwsza natywna wtyczka w języku Calx](first-plugin.md). Polecenie `calx build --target wasm32` korzysta z linkera `wasm-ld`, który wchodzi w skład pakietu lld z projektu LLVM. Jeśli calx nie może go znaleźć, zainstaluj lld lub dodaj katalog z `wasm-ld` do zmiennej `PATH`.

## Kompilowanie modułu {#build-the-module}

```sh
cd plugins/hello &&
  calx build --target wasm32 hello.calx -o hello.wasm &&
  cd ../..
```

Plik `hello.calx` pozostaje bez zmian. W tej wersji wtyczka importuje dostępne w SDK funkcje hosta z modułu `calcite_v1`. Moduł WASM eksportuje funkcje wtyczki oznaczone atrybutem `@export_c`.

## Uruchamianie programu ładującego wtyczki {#run-the-loader}

Gdy ładujesz sam plik `.wasm`, Calcite odczytuje manifest z pliku `.toml` o tej samej nazwie w tym samym katalogu. Utwórz katalog `wasm` i umieść w nim moduł oraz kopię manifestu.

```sh
mkdir wasm &&
  cp plugins/hello/hello.wasm wasm/hello.wasm &&
  cp plugins/hello/plugin.toml wasm/hello.toml
```

Poniższy program testowy ładuje wtyczki z katalogu `wasm`. Żadna z nich nie jest oznaczona jako zaufana. Ustawienie `allow_download` pozwala programowi pobrać do katalogu `cache/` wersję Wasmtime wskazaną przez Calcite i sprawdzić jej sumę kontrolną SHA-256. Sam serwer nigdy nie pobiera Wasmtime.

`src/try_hello_wasm.calx`

```calx
import plugin.loader.{Notice, PluginHost, Settings}
import plugin.notices.{why}
import plugin.wasm.{WasmConfig}
import server.i18n.{Locale}

fn main() {
    var settings = Settings { dir: String("wasm") }
    settings.wasm = some(WasmConfig { allow_download: true })
    var host = PluginHost.start(settings, [])
    for n in host.take_notices() {
        match n {
            Notice.Refused(id, problem) => panic("{id}: {why(problem, Locale.En)}"),
            Notice.Log(id, _, text) => println("{id}: {text}"),
            Notice.Loaded(id, version, runtime, _) => println("Loaded {id} {version} on {runtime}"),
            _ => {},
        }
    }
    host.shutdown()
}
```

```sh
calx src/try_hello_wasm.calx
```

```text
hello: Hello from Calx!
Loaded hello 0.1.0 on wasm
```

## Tworzenie pakietu {#pack-the-bundle}

Umieść moduł w katalogu głównym pakietu pod nazwą `plugin.wasm`, obok pliku `plugin.toml`.

```sh
mkdir package &&
  cp plugins/hello/plugin.toml package/ &&
  cp plugins/hello/hello.wasm package/plugin.wasm &&
  path/to/calcite --pack-plugin package &&
  unzip -Z1 package.calcite
```

```text
plugin.toml
plugin.wasm
```

W tym samym pakiecie możesz też umieścić wersje natywne w katalogu `native/`, zgodnie z poradnikiem [Pakowanie wtyczki natywnej](packaging.md). Zainstaluj pakiet jako `plugins/hello.calcite`. Podczas pracy nad wtyczką możesz zamiast tego umieścić pliki `hello.wasm` i `hello.toml` w katalogu `plugins/`. Wybierz tylko jeden sposób instalacji. Calcite odrzuci drugi plik z tym samym identyfikatorem wtyczki jako duplikat.

## Którą wersję uruchomi serwer? {#which-build-runs}

| Pliki i ustawienia wtyczki | Uruchamiana wersja |
| --- | --- |
| Samodzielny plik `.wasm` lub pakiet, w którym jedyną wersją jest `plugin.wasm` | WASM |
| `plugin.wasm` i wersje natywne wyłącznie dla innych systemów | WASM |
| `plugin.wasm` i `src/` bez wersji natywnej | WASM. Serwer nie kompiluje kodu źródłowego. |
| `plugin.wasm` i wersja natywna dla systemu operacyjnego i architektury procesora serwera | Jeśli identyfikator wtyczki jest na liście `trusted-plugins`, serwer uruchamia wersję natywną. W pozostałych przypadkach domyślnie uruchamia WASM. Przy ustawieniu `require-trusted-plugins=true` serwer odrzuca pakiet spoza listy, chyba że w `wasm-plugins` wybrano dla niego WASM. |
| `plugin.wasm` i identyfikator wtyczki na liście `wasm-plugins` lub ustawienie `wasm-plugins=*` | WASM, niezależnie od tego, czy wtyczka jest zaufana. |

W [poradniku konfiguracji](../guide/configuration.md#plugins) znajdziesz opis ustawień `trusted-plugins` i `wasm-plugins`.

## Uprawnienia {#capabilities}

Wtyczka WASM określa potrzebne uprawnienia w pliku `plugin.toml`. Serwer przyznaje je na tych samych zasadach co wtyczkom natywnym (zobacz [Funkcje hosta i uprawnienia wtyczek](../../plugins/api/HOST_API.md#features-and-capabilities)). Domyślnie wtyczka otrzymuje uprawnienia, o które prosi, z wyjątkiem `ore_settings`, `pause_hold` i uprawnień wymienionych w sekcji `deny` w pliku `plugins/capabilities.toml`. Przy ustawieniu `require-trusted-plugins=true` otrzymuje uprawnienia przyznawane na żądanie oraz te, które przyznano jej w pliku `plugins/capabilities.toml`. Jeśli w tym trybie identyfikator wtyczki znajduje się na liście `trusted-plugins`, wtyczka otrzymuje wszystkie uprawnienia, o które prosi, z wyjątkiem `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `mine_as_player` i `protect_mining`. Dotyczy to zarówno wtyczek WASM, jak i natywnych.

## Wasmtime {#wasmtime}

Przy ładowaniu pierwszej wtyczki WASM serwer otwiera bibliotekę współdzieloną Wasmtime. W archiwach wydań Calcite znajdziesz ją obok pliku wykonywalnego serwera pod nazwą `libwasmtime.so`, `wasmtime.dll` lub `libwasmtime.dylib`. Polecenie `update` aktualizuje ją razem z serwerem. Za pomocą zmiennej `CALCITE_WASMTIME` możesz wskazać inny plik biblioteki. Jeśli biblioteki brakuje, serwer odrzuca wszystkie wtyczki WASM.

## Ograniczenia wtyczek WASM {#what-a-wasm-plugin-cant-do}

- Wtyczka nie ma bezpośredniego dostępu do systemu. Podczas kompilacji dla platformy `wasm32` kompilator odrzuca `std.fs`, `std.net`, `std.process`, `std.thread`, `std.http`, `std.sqlite`, `std.c` i pozostałe moduły systemowe języka Calx (zobacz [Kompilowanie do WebAssembly](https://calxlang.com/reference/command/#webassembly-wasm32) w dokumentacji języka Calx). Skorzystaj z funkcji hosta, np. do obsługi [danych i konfiguracji](data-and-config.md) oraz [asynchronicznych operacji wejścia i wyjścia](async-io.md). Pamiętaj o wymaganych uprawnieniach.
- Wtyczka nie wykonuje kodu równolegle. Iteracje pętli `parallel for` przebiegają jedna po drugiej.
- Wtyczka może importować wyłącznie funkcje hosta. Serwer odrzuca moduł, jeśli ten importuje cokolwiek z modułu innego niż `calcite_v1`. Wyjątkiem są funkcje dodawane automatycznie przez kompilator Calx.
- Wtyczka nie może załadować paczki danych. Serwer ładuje paczkę z katalogu `data/` wewnątrz pakietu tylko wtedy, gdy wtyczka działa w trybie natywnym. Przy ustawieniu `require-trusted-plugins=true` wtyczka musi też być zaufana. `data_pack_file` zwraca `unsupported`. [`data_pack_put`](registries.md#a-data-pack-of-its-own) działa i tworzy paczkę podczas wczytywania wtyczki.

Wersja WASM ma też inne ograniczenia niż wersja natywna. Typ `usize` ma 32 bity, a ustawienie `plugin-heap-mb` ogranicza pamięć każdej instancji z osobna. Gdy wywołanie przekroczy limit czasu, serwer natychmiast je przerywa. Jeśli wywołanie zostanie przerwane lub zakończy się paniką, moduł traci dane przechowywane w pamięci między wywołaniami (zobacz [Awarie](capabilities-and-budgets.md#faults)). Więcej informacji znajdziesz w [poradniku konfiguracji](../guide/configuration.md#plugins).
