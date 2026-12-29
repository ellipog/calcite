---
title: Jak zrobić wtyczkę do Minecrafta bez Javy
description: Cztery sposoby na rozbudowę serwera Minecraft bez pisania w Javie. Paczki danych, Skript, Kotlin lub Calcite oraz pierwsza wtyczka z poleceniem i wiadomością o dołączeniu gracza.
---

# Jak zrobić wtyczkę do Minecrafta bez Javy

| Sposób | Działa na | Co piszesz |
| --- | --- | --- |
| [Paczka danych](#data-packs) | Każdym serwerze Java Edition | Polecenia Minecrafta i JSON |
| [Skript](#skript) | Paper | Zdania po angielsku |
| [Wtyczka Calcite](#a-plugin-for-calcite) | Calcite | Calx lub inny język, z którego powstaje WebAssembly |
| Kotlin | Paper | Kotlin, z tym samym API co wtyczki w Javie |

Jeśli wystarczą polecenia samego Minecrafta, użyj paczki danych. Działa na każdym serwerze i nie wymaga żadnego innego programu.

## Wtyczka dla Calcite {#a-plugin-for-calcite}

Ta wtyczka zmienia wiadomość, która pojawia się, gdy ktoś dołącza, i dodaje polecenie rzucające kostką. Serwer sam kompiluje ją przy uruchomieniu. Wypróbowano ją na Calcite 1.0.0 w systemie Linux.

### Przygotowanie {#get-ready}

1. [Zainstaluj Calcite](start.md) i uruchom go raz.
2. Na tej samej maszynie [zainstaluj Calx](https://calxlang.com/guide/install/), język, w którym napisano Calcite. Potem otwórz nowy terminal.
3. W folderze serwera pobierz pliki, z którymi kompiluje się wtyczki. Zamiast `1.0.0` wpisz w obu miejscach swoją wersję Calcite:

   ```sh
   curl -L https://github.com/ellipog/calcite/archive/refs/tags/v1.0.0.tar.gz | tar xz --strip-components=1 calcite-1.0.0/plugins/sdk
   ```

4. Ustaw te dwie opcje w `calcite.properties`:

   ```properties
   compile-source-plugins=true
   trusted-source-plugins=greeter
   ```

### Pisanie wtyczki {#write-it}

Utwórz folder `plugins/greeter` z tymi trzema plikami.

`plugin.toml` określa, czym jest wtyczka i co jej wolno:

```toml
id = "greeter"
name = "Greeter"
version = "0.1.0"
api_version = "1.0"
capabilities = ["events", "commands"]
```

`calx.toml` określa, z czym się ją kompiluje:

```toml
[package]
name = "greeter"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]

[dependencies]
calcite = { path = "../sdk" }
```

`greeter.calx` to sama wtyczka:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    roll: Roll
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}

@command("roll")
pub fn roll(ctx: GlobalCtx) -> Text ! Text {
    let n = (try ctx.random_u64()) % 6 + 1
    return Text.plain("You rolled {n}")
}
```

### Uruchomienie {#run-it}

Wpisz `restart` w konsoli. W dzienniku pojawi się:

```text
Wczytano wtyczkę greeter 0.1.0 (native)
```

Wpisz `roll` w konsoli albo `/roll` w grze:

```text
You rolled 3
```

### Zmiana wtyczki {#change-it}

Zmień `You rolled {n}` na coś innego i zapisz plik. Potem wpisz:

```text
plugin reload greeter
```

Nowa wersja działa po około sekundzie, a gracze pozostają online. Jeśli nie da się jej skompilować, stara działa dalej, a w dzienniku jest napisane, co jest nie tak.

### Co dalej {#go-on-from-here}

- [Co potrafi wtyczka](../../plugins/api/HOST_API.md), z poradnikiem do każdej części: [polecenia](../plugins/commands-and-permissions.md), [zdarzenia](../plugins/events.md), [zapisane dane](../plugins/data-and-config.md), [menu](../plugins/inventories.md).
- [Przykładowe wtyczki](../../plugins/samples/README.md): domy, prośby o teleportację, filtr czatu i zrzuty zaopatrzenia.
- [Spakuj wtyczkę](../plugins/packaging.md) dla innych serwerów i do [sklepu z wtyczkami](https://calcitemc.com/pl/plugins).

### Inne języki {#other-languages}

Wtyczka Calcite może być też [modułem WebAssembly](../plugins/wasm.md). Nada się każdy język, w którym można utworzyć taki moduł i wywoływać funkcje C. [Ridgeline](https://github.com/nyxiereal/Ridgeline) jest napisany w C. Funkcje są w `plugins/sdk/include/calcite_v1.h`.

## Paczki danych {#data-packs}

Paczka danych to folder z plikami tekstowymi w folderze `datapacks` świata. Może dodawać receptury, łupy, postępy i funkcje, czyli listy poleceń wykonywanych, gdy coś się wydarzy. Na Minecraft Wiki jest [poradnik](https://minecraft.wiki/w/Tutorial:Creating_a_data_pack). Paczki danych działają też na Calcite.

## Skript {#skript}

[Skript](https://modrinth.com/plugin/skript) to wtyczka dla Paper, która uruchamia skrypty pisane jak zdania, na przykład `send "Hello" to player`. Umieść skrypty w `plugins/Skript/scripts` i wpisz `skript reload all`. 27 grudnia 2026 jej najnowsza wersja była dla Minecraft 26.3.
