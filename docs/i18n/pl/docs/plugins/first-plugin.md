---
title: Twoja pierwsza natywna wtyczka w języku Calx
description: Skompiluj wtyczkę z kodu źródłowego i odczytaj jej komunikat startowy bez uruchamiania serwera.
---

# Twoja pierwsza natywna wtyczka w języku Calx

W Linuksie przejdź do głównego katalogu lokalnej kopii repozytorium Calcite. Upewnij się, że nocna wersja Calx obsługująca opcję `--plugin` jest dostępna w ścieżce `PATH`. Skopiuj do katalogu tymczasowego kod źródłowy modułu ładującego wtyczki, plik `calx.toml` z repozytorium, wymagany pakiet i SDK. Użyj plików z tej samej rewizji. Utwórz w tym katalogu cztery pliki pokazane poniżej. Nie umieszczaj ich w katalogu `plugins` działającego serwera.

```sh
work=$(mktemp -d) &&
  mkdir -p "$work/bench" "$work/plugins/hello" &&
  cp calx.toml "$work/" &&
  cp -R src "$work/src" &&
  cp -R bench/properties "$work/bench/properties" &&
  cp -R plugins/sdk "$work/plugins/sdk" &&
  cd "$work"
```

```text
calx.toml
bench/
  properties/
src/try_hello.calx
plugins/
  sdk/
  hello/
    plugin.toml
    calx.toml
    hello.calx
```

## Napisz wtyczkę {#write-the-plugin}

`plugins/hello/plugin.toml`

```toml
id = "hello"
version = "0.1.0"
api_version = "1.0"
```

`plugins/hello/calx.toml`

```toml
[package]
name = "hello"
version = "0.1.0"

[dependencies]
calcite = { path = "../sdk" }
```

Calcite domyślnie szuka pliku `hello.calx`, ponieważ identyfikator wtyczki to `hello`. Identyfikator musi zaczynać się od litery i mieć od 1 do 64 znaków. Może zawierać małe litery, cyfry oraz znaki `_` i `-`. Wyznacza też przestrzeń nazw wpisów rejestrowanych przez wtyczkę. Dlatego Calcite nie wczyta wtyczki o identyfikatorze `minecraft` ani `calcite`. Pierwsza przestrzeń nazw jest zarezerwowana dla podstawowej wersji gry, a druga dla Calcite. Podczas wczytywania wtyczki funkcja `abi.log` z SDK zapisuje w dzienniku komunikat na poziomie 2 (info). Moduł ładujący wymaga też funkcji `on_call`, choć ta wtyczka nie obsługuje żadnych wywołań.

`plugins/hello/hello.calx`

```calx
import calcite.abi

@export_c("calcite_v1_on_load")
fn on_load(ctx: u64) -> i32 {
    return abi.log(ctx, 2, String("Hello from Calx!"))
}

@export_c("calcite_v1_on_call")
fn on_call(_ctx: u64, _kind: u32, _target: u64, _input_len: u32) -> i32 {
    return 0
}
```

## Uruchom moduł ładujący {#run-the-loader}

Poniższy program ustawia w kodzie odpowiedniki opcji `compile-source-plugins=true` i `trusted-source-plugins=hello`. Pozwala to na lokalną kompilację z opcją `--safe-only`. Te ustawienia nie pozwalają na wczytanie gotowej biblioteki. Pozostaw listę `trusted-plugins` pustą. Kod natywny działa w procesie hosta bez izolacji w piaskownicy. Zanim oznaczysz kod źródłowy jako zaufany, dokładnie go sprawdź.

`src/try_hello.calx`

```calx
import plugin.loader.{Notice, PluginHost, Settings}
import plugin.notices.{why}
import server.i18n.{Locale}

fn main() {
    var host = PluginHost.start(Settings { compile_source: true, trusted_source: [String("hello")] }, [])
    for n in host.take_notices() {
        match n {
            Notice.Refused(id, problem) => panic("{id}: {why(problem, Locale.En)}"),
            Notice.Log(id, _, text) => println("{id}: {text}"),
            Notice.Loaded(id, version, _, _) => println("Loaded {id} {version}"),
            _ => {},
        }
    }
    host.shutdown()
}
```

```sh
calx src/try_hello.calx
```

Wykonaj polecenie w katalogu tymczasowym. Sprawdź, czy pojawiły się oba wiersze. Pierwszy pochodzi z wtyczki, a drugi potwierdza, że moduł ją wczytał.

```text
hello: Hello from Calx!
Loaded hello 0.1.0
```

Aby przetestować wtyczkę na prawdziwym serwerze, zacznij od `plugins/samples/template` i poradnika [Testowanie wtyczki](testing.md).
