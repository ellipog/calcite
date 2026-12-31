---
title: Einen Create-Server mit Plugins betreiben
description: Create und Plugins auf einem Minecraft-Server, mit Create Onward auf Calcite für 26.4.1 oder mit Arclight oder NeoForge für 1.21.1.
---

# Einen Create-Server mit Plugins betreiben

Create ist eine Mod für NeoForge, und dort laufen keine Plugins für Paper, Spigot und Bukkit. Es gibt drei Wege, beides zu bekommen:

| Weg | Minecraft | Plugins | Was die Spieler installieren |
| --- | --- | --- | --- |
| [Calcite mit Create Onward](#calcite-with-create-onward) | 26.4.1 | Die von Calcite | Fabric und Create Onward |
| [Arclight mit Create](#arclight-with-create) | 1.21.1 | Bukkit und Spigot | NeoForge und Create |
| [NeoForge mit Create und Mods statt Plugins](#mods-in-place-of-plugins) | 1.21.1 | Keine | NeoForge und Create |

Wenn du schon eine Welt mit Create hast oder Add-ons dafür willst, bleib bei NeoForge. Add-ons sind Mods und laufen deshalb nicht auf Calcite.

## Calcite mit Create Onward {#calcite-with-create-onward}

[Create Onward](https://calcitemc.com/de/plugins/create) ist eine inoffizielle Portierung von Create 6.0.9. Auf Calcite ist es ein Plugin und läuft neben den anderen. Es bringt die rotierenden Maschinen, Förderbänder, Flüssigkeiten, beweglichen Maschinen, Züge, Pakete, Baupläne und das Redstone von Create mit. Das Create-Team entwickelt und unterstützt es nicht. Melde Probleme deshalb [bei Create Onward](https://github.com/ellipog/create-onward-calcite/issues).

### Server einrichten {#set-up-the-server}

1. [Installiere Calcite](start.md) unter Linux, Windows oder auf einem Mac mit Apple-Chip und starte es.
2. Gib Folgendes in der Konsole ein:

   ```text
   plugin install create
   ```

3. Installiere die anderen Plugins, die du möchtest. `plugin browse` zeigt, was es im [Plugin-Store](https://calcitemc.com/de/plugins) gibt:

   ```text
   plugin install calcentials
   ```

4. Gib `restart` ein und danach `plugin list`, um zu sehen, ob sie laufen.

### Was die Spieler installieren {#what-players-install}

1. [Fabric Loader](https://fabricmc.net/use/) für Minecraft 26.4.1.
2. Die Mod: Lade `create-onward-26.4.1-6.0.9-3.jar` aus der [neuesten Veröffentlichung](https://github.com/ellipog/create-onward/releases/latest) herunter und lege sie in den Ordner `mods`. Die Fabric API ist nicht nötig.
3. Starte das Spiel. Beim ersten Start lädt die Mod die Texturen, Modelle und Sounds von Create von GitHub herunter, etwa 35 MB, da sie nicht in der Datei der Mod weitergegeben werden dürfen.

Ohne die Mod kann niemand beitreten. Der Server sagt dann, welche Mod fehlt.

### Passende Plugins {#plugins-to-go-with-it}

Diese drei wurden zusammen mit Create Onward 1.0.1 auf Calcite 1.0.0 geladen:

| Plugin | Was es bietet | So installierst du es |
| --- | --- | --- |
| [Calcentials](https://calcitemc.com/de/plugins/calcentials) | Homes, Warps, Spawn, Teleportanfragen, Kits und eine Wirtschaft | `plugin install calcentials` |
| [CalEdit](https://calcitemc.com/de/plugins/caledit) | Das Wichtigste aus WorldEdit: wand, set, replace, copy, paste, undo und Schematics | `plugin install caledit` |
| [Universal Graves](https://calcitemc.com/de/plugins/universal_graves) | Ein Grab, das deine Gegenstände und XP aufbewahrt, wenn du stirbst | `plugin install universal_graves` |

Plugins für Paper, Spigot oder Bukkit laufen nicht auf Calcite.

### Gut zu wissen {#good-to-know}

- Die Einstellungen stehen in `plugins/create/config.toml`. Es sind dieselben, die die Mod in `config/create/server.json` hat.
- Öffne keine Welt, die mit Create für NeoForge erstellt wurde. Der Inhalt der Maschinen kann verloren gehen.
- In einer bestehenden Welt gibt es Zinkerz nur in Chunks, die nach der Installation von Create Onward entstanden sind.
- Maschinen lassen Orte in Ruhe, die ein anderes Plugin schützt, etwa ein geclaimtes Grundstück.
- Mit `restart` bleiben die Spieler unter Linux und macOS verbunden und behalten ihren Platz, wenn sie in einem Zug sitzen. Siehe [Minecraft-Server neu starten, ohne Spieler zu kicken](restart-without-kicking.md).
- Sichere die Welt, bevor du das Plugin entfernst. Ohne das Plugin sind die Blöcke und Gegenstände von Create weg.

## Arclight mit Create {#arclight-with-create}

[Arclight](https://github.com/IzzelAliz/Arclight) ist ein eigenständiges Projekt, mit dem Bukkit-Plugins auf Servern mit NeoForge, Forge und Fabric laufen. Die neueste stabile Version für Minecraft 1.21.1 ist 1.0.1, und [Create](https://modrinth.com/mod/create) gibt es für 1.21.1 auf NeoForge.

1. Lade die NeoForge-Datei für 1.21.1 aus den [Veröffentlichungen von Arclight](https://github.com/IzzelAliz/Arclight/releases) herunter und starte sie einmal.
2. Lege Create in `mods` und die Plugins in `plugins`. Starte den Server dann neu.

Wir haben Create damit nicht getestet. Probiere deine Plugins zuerst mit einer Kopie der Welt aus, denn Plugins sind nicht für die Blöcke von Create gemacht.

## Mods statt Plugins {#mods-in-place-of-plugins}

Zu vielen Plugins gibt es eine Mod, die dasselbe tut. Diese haben eine Version für NeoForge 1.21.1, und die Spieler müssen sie nicht installieren:

| Wofür | Mod |
| --- | --- |
| Berechtigungen | [LuckPerms](https://modrinth.com/plugin/luckperms) |
| Welt bearbeiten | [WorldEdit](https://modrinth.com/plugin/worldedit) |
| Grundstücke schützen | [Open Parties and Claims](https://modrinth.com/mod/open-parties-and-claims) |

Für Minecraft 26.4.1 auf Fabric gibt es von Create Onward auch eine Datei für den Server, `create-onward-26.4.1-6.0.9-3-server.jar`, in der [neuesten Veröffentlichung](https://github.com/ellipog/create-onward/releases/latest).
