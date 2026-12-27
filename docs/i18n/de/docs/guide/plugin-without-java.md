---
title: Ein Minecraft-Plugin ohne Java erstellen
description: Vier Wege, einen Minecraft-Server ohne Java zu erweitern, mit Datenpaketen, Skript, Kotlin oder Calcite, und ein erstes Plugin mit einem Befehl und einer Beitrittsnachricht.
---

# Ein Minecraft-Plugin ohne Java erstellen

| Weg | Funktioniert auf | Was du schreibst |
| --- | --- | --- |
| [Datenpaket](#data-packs) | Jedem Server der Java Edition | Minecraft-Befehle und JSON |
| [Skript](#skript) | Paper | Sätze auf Englisch |
| [Calcite-Plugin](#a-plugin-for-calcite) | Calcite | Calx oder eine andere Sprache, die WebAssembly erzeugt |
| Kotlin | Paper | Kotlin, mit derselben API wie Java-Plugins |

Wenn die Befehle von Minecraft selbst dafür ausreichen, nimm ein Datenpaket. Es funktioniert auf jedem Server und braucht kein anderes Programm.

## Ein Plugin für Calcite {#a-plugin-for-calcite}

Dieses Plugin ändert die Nachricht, die erscheint, wenn jemand beitritt, und fügt einen Befehl hinzu, der würfelt. Der Server kompiliert es beim Start für dich. Es wurde mit Calcite 1.0.0 unter Linux ausprobiert.

### Vorbereiten {#get-ready}

1. [Installiere Calcite](start.md) und starte es einmal.
2. [Installiere Calx](https://calxlang.com/guide/install/), die Sprache, in der Calcite geschrieben ist, auf demselben Rechner. Öffne danach ein neues Terminal.
3. Hol dir im Ordner des Servers die Dateien, mit denen Plugins kompiliert werden. Ersetze `1.0.0` an beiden Stellen durch deine Calcite-Version:

   ```sh
   curl -L https://github.com/ellipog/calcite/archive/refs/tags/v1.0.0.tar.gz | tar xz --strip-components=1 calcite-1.0.0/plugins/sdk
   ```

4. Setze diese beiden Einstellungen in `calcite.properties`:

   ```properties
   compile-source-plugins=true
   trusted-source-plugins=greeter
   ```

### Schreiben {#write-it}

Lege einen Ordner `plugins/greeter` mit diesen drei Dateien an.

In `plugin.toml` steht, was das Plugin ist und was es tun darf:

```toml
id = "greeter"
name = "Greeter"
version = "0.1.0"
api_version = "1.0"
capabilities = ["events", "commands"]
```

In `calx.toml` steht, womit es kompiliert wird:

```toml
[package]
name = "greeter"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]

[dependencies]
calcite = { path = "../sdk" }
```

`greeter.calx` ist das Plugin:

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

### Ausführen {#run-it}

Gib `restart` in der Konsole ein. Im Log steht:

```text
Loaded plugin greeter 0.1.0 (native)
```

Gib `roll` in der Konsole oder `/roll` im Spiel ein:

```text
You rolled 3
```

### Ändern {#change-it}

Ändere `You rolled {n}` in etwas anderes und speichere die Datei. Gib dann Folgendes ein:

```text
plugin reload greeter
```

Etwa eine Sekunde später ist die neue Version aktiv, und die Spieler bleiben online. Lässt sie sich nicht kompilieren, läuft die alte weiter, und im Log steht, was nicht stimmt.

### Wie es weitergeht {#go-on-from-here}

- [Was ein Plugin kann](../../plugins/api/HOST_API.md), mit einer Anleitung für jeden Teil: [Befehle](../plugins/commands-and-permissions.md), [Ereignisse](../plugins/events.md), [gespeicherte Daten](../plugins/data-and-config.md), [Menüs](../plugins/inventories.md).
- [Beispielplugins](../../plugins/samples/README.md): Homes, Teleportanfragen, ein Chatfilter und Supply Drops.
- [Paketiere das Plugin](../plugins/packaging.md) für andere Server und den [Plugin-Store](https://calcitemc.com/de/plugins).

### Andere Sprachen {#other-languages}

Ein Calcite-Plugin kann auch ein [WebAssembly-Modul](../plugins/wasm.md) sein. Dafür eignet sich jede Sprache, die ein solches Modul erzeugen und C-Funktionen aufrufen kann. [Ridgeline](https://github.com/nyxiereal/Ridgeline) ist in C geschrieben. Die Funktionen stehen in `plugins/sdk/include/calcite_v1.h`.

## Datenpakete {#data-packs}

Ein Datenpaket ist ein Ordner mit Textdateien im Ordner `datapacks` der Welt. Es kann Rezepte, Beute, Fortschritte und Funktionen hinzufügen. Funktionen sind Listen von Befehlen, die ausgeführt werden, wenn etwas passiert. Im Minecraft Wiki gibt es [eine Anleitung](https://minecraft.wiki/w/Tutorial:Creating_a_data_pack). Datenpakete funktionieren auch auf Calcite.

## Skript {#skript}

[Skript](https://modrinth.com/plugin/skript) ist ein Plugin für Paper, das Skripte ausführt, die wie Sätze geschrieben sind, etwa `send "Hello" to player`. Lege Skripte in `plugins/Skript/scripts` und gib `skript reload all` ein. Am 27. Dezember 2026 war die neueste Version für Minecraft 26.3.
