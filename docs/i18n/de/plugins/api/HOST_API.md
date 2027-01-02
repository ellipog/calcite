---
title: Host-API für Plugins
description: Was Plugins für Calcite können, von neuen Blöcken und Welten bis zu eigener Mob-KI und eigenem Kampf, und welche API und welches SDK sie nutzen.
---

# Host-API für Plugins

Ein Calcite-Plugin ist entweder eine native Calx-Bibliothek oder ein WebAssembly-Modul. Beide greifen über dieselbe flache ABI auf den Server zu. Diese ABI heißt `calcite_v1` und ist in [`plugins/api/v1/calcite_v1.toml`](../../../../../plugins/api/v1/calcite_v1.toml) definiert. Aus dieser Datei entsteht die [Referenz](../../docs/plugins/api/README.md) mit allen Funktionen, Ereignissen, Providern, Statuscodes und Speicherlayouts. In den folgenden Anleitungen erfährst du, wie du sie verwendest.

## Was Plugins können {#what-plugins-can-do}

- **Das Spiel erweitern:** mit eigenen [Blöcken, Gegenständen, Mobs, Flüssigkeiten und Rezepten](../../docs/plugins/registries.md).
- **Welten erstellen:** [neue Welten](../../docs/plugins/worlds-and-blocks.md), während gespielt wird, und [ihr Gelände](../../docs/plugins/worldgen.md), ganz oder nur einen Schritt davon.
- **Das Spielgeschehen ändern:** Kampf, Mob-KI, Wegfindung, Spawnen, Blockverhalten, Flüssigkeiten, Beute, Handel und Berechtigungen [ersetzen oder anpassen](../../docs/plugins/providers.md).
- **Auf das Geschehen reagieren:** [Ereignisse](../../docs/plugins/events.md) benachrichtigen das Plugin. Viele lassen sich ändern oder abbrechen.
- **Nur bestimmten Spielern etwas zeigen:** [Hologramme, Bossleisten und Scheinblöcke](../../docs/plugins/virtual-objects.md), die nicht in der Welt stehen.
- **Mit den Mods der Spieler kommunizieren:** über [eigene Nutzdaten und rohe Pakete](../../docs/plugins/raw-packets.md).
- **Webseiten bereitstellen:** [unter der Adresse, über die Spieler beitreten](../../docs/plugins/web-pages.md).
- **Im laufenden Spiel neu laden:** [Die neue Version übernimmt](../../docs/plugins/reloading.md), und gespeicherte Daten bleiben erhalten.

[Create Onward](https://calcitemc.com/de/plugins/create) mit den Maschinen, Zügen und Konstruktionen aus Create und [Sunstone](https://calcitemc.com/de/plugins/sunstone), eine 3D-Livekarte im Browser, sind beides Plugins.

## Das SDK {#the-sdk}

Für Plugins in Calx verwendest du das SDK unter [`plugins/sdk/`](../../../../../plugins/sdk/). Für die meisten Plugins brauchst du drei Module.

| Modul | Inhalt |
| --- | --- |
| `calcite` | Dieses Modul wird aus dem Schema generiert. Es enthält Konstanten wie `LOG_LEVEL_INFO` und `CAP_FILES`, Datensätze wie `PlayerInfo`, einen Typ für jede Art von Handle (z. B. `Player`) und einen Kontexttyp je Gültigkeitsbereich. Dessen Methoden entsprechen den dort erlaubten Funktionsaufrufen. |
| `calcite.attrs` | Attribute wie `@plugin`, `@on`, `@command`, `@every` und `@override` erzeugen die Exporte des Plugins und registrieren beim Laden die einzelnen Komponenten. |
| `calcite.kit` | Die von Hand geschriebenen Hilfsfunktionen und Typen stehen den Attributen und deinem Plugin zur Verfügung. Dazu gehören `Text`, `Event`, `tell`, `reply` sowie Hilfen für gespeicherte Datensätze, Aufgaben, Nachrichten und asynchrone Ein- und Ausgabe. |

Mit Modulen wie `calcite.items`, `calcite.item_types`, `calcite.item_models` und `calcite.equipment` erstellst und bearbeitest du Gegenstände. Mehr dazu findest du unter [Inventare](../../docs/plugins/inventories.md) und [Ereignisse](../../docs/plugins/events.md). Das Modul `calcite.abi` enthält die zugrunde liegenden Funktionen, die die anderen Module aufrufen.

In einer einzigen `@plugin`-Struktur führst du die Komponenten deines Plugins auf. Aus jeder Funktion mit Attribut entsteht eine Komponente, deren Name sich aus dem Funktionsnamen in UpperCamelCase ergibt. Aus `count` wird also `Count`.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} players online")
}
```

Eine Komponente, die in der Struktur fehlt, wird nie ausgeführt. Der Compiler meldet dann am Attribut einen Fehler, sofern du die Komponente nicht an anderer Stelle angibst, etwa beim Einplanen einer Aufgabe.

```text
`count` is an `@every` timer that no `@plugin` struct lists, so it never runs: add `count: Count` to the plugin's `@plugin` struct
```

Wie du ein Plugin kompilierst und lädst, zeigt [Dein erstes natives Calx-Plugin](../../docs/plugins/first-plugin.md).

## Kontexte und Gültigkeitsbereiche {#contexts-and-scopes}

Der Host erstellt für jeden Aufruf einen Kontext. Jede Funktion erwartet ihn als erstes Argument. Das SDK übergibt dem Handler einen von sechs Kontexttypen. Jeder Typ bietet nur die Methoden an, die in seinem Gültigkeitsbereich erlaubt sind. So scheitern unzulässige Aufrufe schon beim Kompilieren.

| Gültigkeitsbereich | Kontext | Was hier ausgeführt wird |
| --- | --- | --- |
| region | `RegionCtx` | Ereignisse, Spielerbefehle, Nachrichten an Spieler und Aufgaben für Spieler oder Chunks laufen in der jeweils zuständigen Region. Ansichten von Objekten in der Region bleiben gültig, bis der Handler zurückkehrt. |
| global | `GlobalCtx` | Laden und Entladen des Plugins, `@every`-Timer, Nachrichten an die globale Instanz und Konsolenbefehle. |
| worldgen | `WorldgenCtx` | Aufrufe des Providers für die Weltgenerierung. Dazu gehören die Generierungsschritte auf den Worker-Threads für Chunks, die Bestimmung des Spawnpunkts und die Suche nach Strukturen. |
| net | `NetCtx` | Netzwerkverarbeitung für eine Verbindung, darunter Statusabfragen, Anmeldung, Konfiguration, Rohpakete und benutzerdefinierte Nutzdaten. |
| live | `LiveCtx` | Aufrufe einer [Live-Instanz](../../docs/plugins/live-instance.md) auf dem Server-Thread. Sie stehen nativen Plugins mit der Berechtigung `live` zur Verfügung. Änderungen durch `live_*`-Funktionen wirken sich überall auf dem Server sofort aus. |
| storage | `StorageCtx` | Aufrufe des Providers für den Weltspeicher auf seinem eigenen Worker-Thread. Siehe [Weltspeicher](../../../../plugins/STORAGE.md). |

Ein Kontext gilt nur für die Dauer des Handlers. Handles wie `Player` oder `Task` kannst du speichern und zwischen Regionen weitergeben. Hat ein Spieler den Server verlassen oder existiert eine Entität nicht mehr, erhältst du beim Zugriff über das zugehörige Handle den Status `stale_handle`.

## Fehler {#errors}

Schlägt ein Aufruf fehl, erhältst du einen `AbiError`. Das Feld `code` enthält einen negativen Statuscode. Mit `name()` fragst du den Namen des Status ab, etwa `not_found`. Für das Protokoll liefert `last_error` eine Beschreibung der Ursache. Die folgenden Fehler können bei jedem Aufruf auftreten.

| Status | Ursache |
| --- | --- |
| `unsupported` | Der Host stellt die Funktion oder das zugehörige Feature nicht bereit. |
| `missing_capability` | Dem Plugin fehlt die für diese Funktion erforderliche Berechtigung. |
| `wrong_phase` | Die Funktion ist nur beim Laden des Plugins verfügbar. Der Ladevorgang ist bereits abgeschlossen. |
| `stale_context` | Das Plugin hat den Kontext über das Ende des Handlers hinaus aufbewahrt. |
| `budget_exceeded` | Das Plugin hat sein Tick-Budget überschritten oder bei einem einzelnen Aufruf zu viel protokolliert. |

Die einzelnen Anleitungen beschreiben die Statuscodes der jeweiligen Aufrufe. Alle Statuscodes findest du in der [Referenz](../../docs/plugins/api/README.md#statuses).

## Features und Berechtigungen {#features-and-capabilities}

Ein Feature gibt an, was der Host unterstützt. Mit `has_feature` prüfst du zum Beispiel, ob `FEATURE_ASYNC_IO` verfügbar ist. Eine Berechtigung legt fest, was dein Plugin tun darf. Mit `has_capability` fragst du ab, ob dein Plugin sie hat. Die benötigten Berechtigungen fordert dein Plugin in der Datei `plugin.toml` an.

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

Standardmäßig erhält ein Plugin die angeforderten Berechtigungen mit Ausnahme von `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` und den Einträgen unter `deny` in `plugins/capabilities.toml`. Alle sechs Berechtigungen muss der Betreiber auch vertrauenswürdigen Plugins ausdrücklich erteilen. Dabei hat `deny` Vorrang vor `grant`.

Ist `require-trusted-plugins=true` in `calcite.properties` gesetzt, erhält ein Plugin nur 9 der 41 Berechtigungen auf Anfrage, darunter `files`. Die übrigen 32, etwa `providers`, `console` oder `net_http`, muss der Betreiber zusätzlich in `plugins/capabilities.toml` erteilen.

```toml
[plugins.notes]
grant = ["net_http"]
```

In diesem Modus erhalten Plugins, deren ID in `trusted-plugins` steht, diese Berechtigungen ohne ausdrückliche Freigabe. Ausgenommen sind Berechtigungen, die immer eine Freigabe erfordern. In der [Referenz](../../docs/plugins/api/README.md#capabilities) siehst du, welche Berechtigungen auf Anfrage erteilt werden. Die Regeln findest du unter [Berechtigungen und Budgets](../../docs/plugins/capabilities-and-budgets.md). Ist der strenge Modus deaktiviert, protokolliert der Server beim Start, welche dieser Berechtigungen ein Plugin ohne ausdrückliche Freigabe erhalten hat.

## Versionen {#versions}

Die aktuelle ABI-Version ist 1.193. Ein für `calcite_v1` kompiliertes Plugin lässt sich mit jeder Calcite-Version laden, die ABI-Hauptversion 1 verwendet. Der Server prüft nur die Hauptversion von `api_version`. Der Plugin-Store lehnt ein WASM-Plugin jedoch ab, wenn es Funktionen aufruft, die neuer sind als die angegebene `api_version`. Gib daher die Version an, in der die neueste von dir verwendete Funktion hinzugekommen ist. Nebenversionen ergänzen lediglich Funktionen, Ereignisse und Provider. In der Referenz steht jeweils, ab welcher Version sie verfügbar sind. Auf älteren Servern geben neuere Funktionen `unsupported` zurück. Prüfe daher mit `has_feature` oder `abi_version`, ob du dich auf eine Funktion verlassen kannst. IDs werden beim Laden anhand des Namens aufgelöst und nie fest einkompiliert. So funktionieren Plugins auch nach Minecraft-Updates weiter.

Ab Calcite 1.0 wird die Plugin-API nur noch ergänzt. Ein für 1.0 erstelltes Plugin funktioniert daher in jedem Calcite 1.x weiter. Legt ein Plugin mit `mc_version` eine Minecraft-Version oder mit `protocol` Protokollnummern fest, braucht es weiterhin einen passenden Server.

## Status {#status}

Diese Seiten beschreiben die ABI 1.193. Der Host bietet alle ihre Funktionen und Ereignisse. [Rezepte und das, was jeder Spieler gesendet bekommt](../../docs/plugins/providers.md#providers), kann ein Plugin noch nicht übernehmen. Ein Anspruch auf eines davon schlägt mit `unsupported` fehl.

## Anleitungen {#pages}

1. [Dein erstes natives Calx-Plugin](../../docs/plugins/first-plugin.md)
2. [Host-Funktionen aufrufen](../../docs/plugins/calling-the-host.md)
3. [Ereignisse](../../docs/plugins/events.md)
4. [Spieler](../../docs/plugins/players.md)
5. [Entitäten](../../docs/plugins/entities.md)
6. [Welten und Blöcke](../../docs/plugins/worlds-and-blocks.md)
7. [Inventare](../../docs/plugins/inventories.md)
8. [Virtuelle Objekte](../../docs/plugins/virtual-objects.md)
9. [Befehle und Zugriffsrechte](../../docs/plugins/commands-and-permissions.md)
10. [Daten und Konfiguration](../../docs/plugins/data-and-config.md)
11. [Aufgaben und Nachrichten](../../docs/plugins/tasks-and-messages.md)
12. [Dienste](../../docs/plugins/services.md)
13. [Registries](../../docs/plugins/registries.md)
14. [Provider](../../docs/plugins/providers.md)
15. [Weltgenerierung](../../docs/plugins/worldgen.md)
16. [Rohpakete und modifizierte Clients](../../docs/plugins/raw-packets.md)
17. [Live-Instanzen](../../docs/plugins/live-instance.md)
18. [Asynchrone Ein- und Ausgabe](../../docs/plugins/async-io.md)
19. [Ressourcenpakete](../../docs/plugins/resource-packs.md)
20. [Webseiten](../../docs/plugins/web-pages.md)
21. [Native Plugins paketieren](../../docs/plugins/packaging.md)
22. [Ein WASM-Plugin erstellen](../../docs/plugins/wasm.md)
23. [Plugins neu laden](../../docs/plugins/reloading.md)
24. [Berechtigungen und Budgets](../../docs/plugins/capabilities-and-budgets.md)
25. [Plugins testen](../../docs/plugins/testing.md)
26. [API des Plugin-Stores](../../docs/plugins/store-api.md)
27. [Eine Fabric-Mod portieren](../../docs/plugins/porting-fabric.md)
28. [Eine NeoForge- oder Forge-Mod portieren](../../docs/plugins/porting-neoforge.md)
