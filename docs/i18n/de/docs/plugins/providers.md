---
title: Provider
description: Wie dein Plugin für ein bestimmtes Ziel ein Spielsystem übernimmt, etwa die Rechteprüfung oder die Geländegenerierung.
---

# Provider

Über einen Provider kann dein Plugin ein Spielsystem übernehmen, etwa die Rechteprüfung, die Geländegenerierung oder die Mob-KI. Mit einer `@override`-Funktion meldest du dein Plugin für das System an. Der Server ruft die Funktion dann für jede Operation dieses Systems auf. Er übergibt die ID der Operation und ihre Eingabedaten als Bytes und verarbeitet die zurückgegebenen Bytes.

```calx
import calcite.{RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "ranks")
pub struct Ranks {
    check: Check
}

// Builders may use builders.* nodes and nobody may use /gamemode. Every other
// node keeps its default.
@override("permissions", replace: true)
pub fn check(_ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> {
    if op != 0 or input.len() < 8 { return [2] }
    let node = String.from_utf8(input[8..]) else return [2]
    if node.starts_with("builders.") { return [1] }
    if node == "minecraft.command.gamemode" { return [0] }
    return [2]
}
```

Setze `@override("name", target:, replace:, priority:, ops:, stages:)` an eine Funktion mit der Signatur `fn(ctx, op: u32, input: List<u8>) -> List<u8>`. Sie darf mit `AbiError` fehlschlagen. Das Argument `op` enthält die Operations-ID aus der Tabelle unten, `input` die übrigen Eingabedaten. Mit `target` legst du das Ziel der Registrierung fest, etwa `minecraft:overworld`. Der Standardwert `*` umfasst alle Ziele. Mit `replace: true` ersetzt du das System. Andernfalls registrierst du einen Wrapper, der vor dem System läuft und jede Operation mit `provider_call_next` weiterreicht. Für `"permissions"` und `"auth"` sind Wrapper unzulässig. Bei `"worldgen"` sind sie nur für die unter `stages:` angegebenen Schritte der Chunk-Generierung zulässig (siehe [Weltgenerierung](worldgen.md)). Ein unzulässiger Wrapper verhindert das Laden des Plugins. Mit `ops:` schränkst du eine Registrierung für `"combat"`, `"block_rules"`, `"fluid_rules"`, `"loot"`, `"pathfinding"`, `"spawning"` oder `"trades"` auf einzelne Operationen ein (siehe [Kampf](#combat)).

Für die Registrierung eines Providers brauchst du die Berechtigung `providers`. Bei `require-trusted-plugins=true` muss der Betreiber dein Plugin als vertrauenswürdig einstufen oder ihm die Berechtigung ausdrücklich erteilen.

```toml
# plugins/capabilities.toml
[plugins.ranks]
grant = ["providers"]
```

## Welches Plugin hat Vorrang? {#who-wins}

Registrieren sich mehrere Plugins für dasselbe System und Ziel, hat das Plugin mit der höchsten `priority` Vorrang. Bei Gleichstand zählt die Ladereihenfolge. Für `"permissions"`, `"worldgen"`, `"mob_ai"`, `"combat"` und `"block_rules"` kann der Betreiber das zuständige Plugin in `plugins/overrides.toml` festlegen.

```toml
permissions = "ranks"

[worldgen]
"*" = "terrain"
"minecraft:overworld" = "alpine"
```

Eine Zuordnung für eine konkrete Dimension hat Vorrang vor der Zuordnung für `*`. Nennt die Zuordnung ein Plugin ohne passende Registrierung, protokolliert der Server das und ignoriert sie. Es gibt eine Ausnahme. Nennt `permissions` eine gültige ID und übernimmt kein Plugin die Berechtigungen, verwendet Calcite dieselben Einschränkungen wie bei einem deaktivierten Anbieter. Trifft das beim Start zu, schreibt Calcite eine Warnung ins Log. Starte den Server nach der Korrektur der Zuordnung neu. Melden sich andere Plugins, entscheidet weiterhin die Priorität. Calcite prüft die Zuordnung beim Start und wenn ein Plugin beim Neuladen diese Aufgabe übernimmt, behält oder abgibt.

Eine `"worldgen"`-Registrierung, die schon einen Teil der Chunks einer Welt ersetzt hat, gilt weiter, auch wenn eine andere eine höhere Priorität hat. Wählt eine Zuordnung dort ein anderes Plugin, startet der Server erst, wenn die Liste der Generatoren dieser Welt geleert ist. Siehe [Weltgenerierung](worldgen.md).

## Aufrufe {#calls}

| Aufruf | Rückgabewert und Wirkung | Mögliche Fehler |
| --- | --- | --- |
| `provider_claim(provider, target, mode, priority)` | Die Registrierung. Mit `@override` erfolgt sie automatisch beim Laden des Plugins. | `missing_capability` ohne `providers`. Der Status `unsupported` gilt für Provider, an die der Host keine Aufrufe weiterleitet, für `"worldgen"` ohne das Feature `worldgen`, für `"feature"` ohne das Feature `feature_types` und für `"feature"` mit einem Vanilla-Typ. Er gilt auch für `"mob_ai"` mit `*` oder einem Typ ohne Zielauswahl und ohne Brain, für `"pathfinding"` oder `"physics"` mit `*` oder einem Typ, der kein Mob ist, für `"combat"` mit einem anderen Ziel als `*`, `minecraft:player` oder einem Mob-Typ, für `"block_rules"` mit `*`, für `"loot"` mit `*` oder einer nie abgefragten Tabelle sowie für `"spawning"`, `"fluid_rules"`, `"recipes"` oder `"trades"` mit einem im jeweiligen Abschnitt nicht genannten Ziel. Der Status `denied` gilt für `"auth"` ohne die Berechtigung `auth` und für `local:identity`, wenn der Betreiber das Plugin dafür nicht eingerichtet hat. Der Status `bad_argument` gilt für Wrapper bei `"permissions"`, `"auth"`, `"worldgen"` oder `"feature"` sowie für folgende Ziele. Bei `"feature"` fehlt eine ID mit Namensraum. Bei `"permissions"` umfasst das Ziel nicht alles. Bei `"auth"` umfasst das Ziel weder alles noch ist es `local:identity`. Bei `"worldgen"` oder `"combat"` ist es weder `*` noch eine ID mit Namensraum. Bei `"mob_ai"`, `"pathfinding"`, `"physics"`, `"block_rules"`, `"loot"` oder `"recipes"` fehlt eine ID mit Namensraum. Der Status `conflict` gilt bei einer zweiten Registrierung für dasselbe Ziel oder wenn ein Plugin `"auth"` bereits übernommen hat. Nach dem Laden gilt `wrong_phase`. |
| `worldgen_claim(target, mode, priority, stages)` | Die Registrierung. Sie umschließt oder ersetzt die in der Bitmaske `stages` markierten Generierungsschritte. Mit `stages:` in `@override` erfolgt der Aufruf automatisch. | Siehe [Weltgenerierung](worldgen.md#when-it-runs). |
| `provider_call_next(provider, input)` | Ergebnis der nächsten Schicht für die aktuelle Operation mit der Eingabe `input`. Der Parameter `provider` bezeichnet die Registrierung, für die der Aufruf eingegangen ist. Siehe [Wrapper](#wraps). | `wrong_phase` außerhalb der eigenen Aufrufe der Registrierung, in einem `"mob_ai"`-Aufruf für `goal` oder bei einem zweiten Aufruf in derselben Operation. Bei `"mob_ai"` und `"block_rules"` dürfen `provider_call_next` und `provider_call_vanilla` jeweils einmal laufen. Bei anderen Providern ist nur einer der beiden Aufrufe einmal erlaubt. `stale_handle` bei einer fremden Registrierung oder wenn das Plugin der nächsten Schicht deaktiviert wurde. `unsupported` bei `"permissions"`, `"auth"` oder einem Speicherprovider. `bad_layout` bei unvollständiger oder ungültiger Eingabe. `"loot"`, `"pathfinding"`, `"recipes"`, `"spawning"`, `"trades"` und `"worldgen"` akzeptieren nur die unveränderte Originaleingabe. `denied` bei Überschreitung der maximalen Tiefe. Außerdem sind `budget_exceeded` und `service_failed` wie unter [Wrapper](#wraps) beschrieben sowie Fehler der nächsten Schicht möglich. |
| `provider_call_vanilla(provider, input)` | Ergebnis von Vanilla für die aktuelle Operation. Die restliche Kette wird übersprungen. | Wie bei `provider_call_next`, jedoch ohne Fehler der nächsten Schicht. |
| `provider_claim_ops(provider, ops)` | Kein Rückgabewert. Beschränkt eine Registrierung für `"combat"`, `"block_rules"`, `"fluid_rules"`, `"loot"`, `"pathfinding"`, `"recipes"`, `"spawning"`, `"trades"` oder `"worldgen"` auf die in `ops` angegebenen Operationen. Setze je Operation das Bit `1 << op` (siehe [Kampf](#combat)). Mit `ops:` in `@override` erfolgt der Aufruf automatisch. Nur bei `"worldgen"` musst du ihn selbst ausführen. | `unsupported` bei einem anderen Provider. `bad_handle`, wenn das Handle keine Registrierung bezeichnet. `bad_argument` bei 0 oder einem Bit für eine unbekannte Operation. `stale_handle` bei einer Registrierung eines anderen Plugins. `wrong_phase` nach dem Laden. |
| `permission_invalidate()` | Kein Rückgabewert. Verwirft alle zwischengespeicherten Rechteprüfungen und aktualisiert die Befehlsbäume aller verbundenen Spieler. Rufe die Funktion nach Rangänderungen auf. | `denied`, wenn dein Plugin nicht der aktive Provider für Rechteprüfungen ist oder der Aufruf während einer Rechteprüfung erfolgt. |
| `goal_remove(target, selector, goal, priority)` | Kein Rückgabewert. Entfernt ein KI-Ziel eines Mob-Typs (siehe [KI-Ziele von Mobs](#mob-goals)). | `missing_capability` ohne `providers`. `not_found` bei unbekanntem Vanilla-Zielnamen. `unsupported` für Mobs ohne zielbasierte KI wie Dorfbewohner. `bad_argument` bei einem Selektor ungleich 0 oder 1, bei `*`, einer Ziel-ID ohne Namensraum oder einer Priorität unter -1. `conflict` bei einem bereits bearbeiteten Ziel. `wrong_phase` nach dem Laden. |
| `goal_move(target, selector, goal, priority, to)` | Kein Rückgabewert. Weist dem KI-Ziel die Priorität `to` zu. | Wie bei `goal_remove`, zusätzlich `bad_argument` bei einem Wert für `to` unter 0. |
| `goal_add(target, selector, priority, flags, every_tick)` | Handle des KI-Ziels, an das die `goal`-Aufrufe gehen. Mit `@goal` erfolgt die Registrierung automatisch beim Laden des Plugins. | Wie bei `goal_remove` ohne `not_found`. Zusätzlich `bad_argument` bei einer Priorität unter 0 oder einer ungültigen Kombination der Flags 1, 2, 4 und 8. |
| `path_malus_set(target, path_type, malus)` | Kein Rückgabewert. Legt für einen Mob-Typ den Kostenaufschlag für einen Wegtyp fest (siehe [Wegkosten](#path-costs)). | `missing_capability` ohne `providers`. `unsupported` bei einem Typ, der kein Mob ist. `bad_argument` bei `*`, einer Ziel-ID ohne Namensraum, einem ungültigen Wegtyp oder einem nicht endlichen Wert oder Wert unter -1. `conflict` bei bereits festgelegtem Aufschlag. `wrong_phase` nach dem Laden. |
| `path_block_type_set(state, path_type)` | Kein Rückgabewert. Ordnet einem Blockzustand einen Wegtyp zu. | `missing_capability` ohne `providers`. `bad_argument` bei unbekanntem Blockzustand oder einem Wegtyp, den ein einzelner Block nicht von sich aus haben kann. `conflict` bei bereits zugeordnetem Zustand. `wrong_phase` nach dem Laden. |

## Authentifizierung {#authentication}

Ein einziges Plugin mit den Berechtigungen `providers` und `auth` darf `auth` im Ersetzungsmodus übernehmen. Ein leeres Ziel oder `*` gilt nur für direkte Offline-Anmeldungen. Verwende `local:identity` für eine Bridge, die Spieler auf demselben Rechner authentifiziert.

Trage die Plugin-ID in `trusted-plugins` ein und setze `local-identity-provider` in `calcite.properties` auf diese ID. Ein leerer Wert deaktiviert die Bridge. Behalte `velocity-forwarding=false` in `calcite.properties` bei. Setze `online-mode=true` in `server.properties`. Lass `server-ip` leer oder verwende `127.0.0.1` oder `0.0.0.0`. Calcite muss den Port direkt öffnen, ohne vorgeschalteten Proxy, Gate oder Verbindungsübergabe. Ist der Provider aktiv und der Port bekannt, enthält `server_started` den Java-TCP-Port im Feld `game_port`.

Calcite leitet eine Anmeldung nur dann an die Bridge weiter, wenn der Name mit einem Punkt (`.`) beginnt, die Gegenstelle `127.0.0.1` oder deren IPv4-gemappte Adresse verwendet und der Quellport ungleich null ist. Normale Java-Anmeldungen laufen weiterhin über Mojang. Bei lokalen Anmeldungen enthält `login` zusätzlich `bridge=1`, `bridge_id` und `peer_port`. Gleiche die einmalig verwendbare `bridge_id`, den Namen und den Quellport mit einer von der Bridge authentifizierten Sitzung ab. Eine Loopback-Adresse allein ist kein Identitätsnachweis.

Rufe vor der Rückkehr [`auth_complete`](api/net.md#auth_complete) mit `connection` auf oder gib 1 zurück und verwende `token` später in einem globalen Callback. Zur Freigabe übergibst du ein unbenanntes NBT-Compound mit `name`, `uuid` (vier Ganzzahlen) und einer Liste namens `properties`. Bei einem lokalen Profil muss der Anmeldename exakt erhalten bleiben. Die oberen 64 Bits der UUID müssen null sein, die unteren 64 Bits dürfen zusammen nicht null sein. Bei einer Ablehnung wird der angegebene Grund `reason` gesendet. Fehlt die Entscheidung, tritt ein Fehler auf oder läuft die Frist ab, scheitern beide Arten der Anmeldung. Lokale Anmeldungen scheitern auch bei nicht verfügbarem Provider. Sperren, Whitelist, Kapazitätsgrenzen und Prüfungen auf doppelte Anmeldungen gelten weiterhin.

Der Standardwert von `plugin-auth-timeout-ticks` in `calcite.properties` beträgt 100 Ticks (fünf Sekunden bei 20 TPS). Ein Aufschub verlängert die normale Anmeldefrist nicht.

Blockiert die Whitelist eine verifizierte lokale Anmeldung, kann Calcite in der Konsole und für Spieler mit den nötigen Rechten `/whitelist add .Guest#0123456789abcdef` vorschlagen. Klicke auf den Vorschlag, prüfe den Namen und sende den Befehl ab. Die üblichen Rechteprüfungen und `command_preprocess` gelten weiterhin. Bitte den Spieler nach der Freigabe, sich erneut zu verbinden.

Anfragen erfordern einen Punkt (`.`), gefolgt von 1–15 ASCII-Buchstaben, Ziffern, Unterstrichen oder Bindestrichen. Bis zu 64 Anfragen bleiben jeweils fünf Minuten im Speicher. Der Zusatz kennzeichnet eine einzelne Anfrage. `/whitelist add .Guest` akzeptiert auch eine eindeutige aktuelle Anfrage oder einen verbundenen, verifizierten Gast. Ein zwischengespeicherter Name allein genügt nicht. `/whitelist remove .Guest` sucht genau einen vollständigen Listeneintrag. Dabei wird die Groß- und Kleinschreibung ignoriert und jedes Satzzeichen wörtlich behandelt. Mehrdeutige Treffer führen zum Abbruch.

Nur eine authentifizierte lokale Bridge ohne Java-Chatsitzung darf über `calcite:local_chat_v1` wörtlichen UTF-8-Text senden (1–256 UTF-16-Codeeinheiten, nicht nur Leerraum). Sie darf weder Befehl noch Absender oder Signatur angeben. Die üblichen Chatbeschränkungen, Filter, `player_chat` und Spamprüfungen gelten weiterhin. Übertragene Nachrichten tragen standardmäßig die Kennzeichnung `[Bridge]`. Mit `local-identity-chat-tag=false` in `calcite.properties` blendest du sie aus. Die Nachrichten haben keine Java-Spielersignatur.

## Rechteprüfungen {#permission-checks}

Ein Provider für `"permissions"` beantwortet jede Anfrage über `permission_check`, sowohl von Plugins als auch von Vanilla-Befehlen. Operation 0 (`check`) erhält das Spieler-Handle als `u64` in Little-Endian-Reihenfolge, gefolgt vom Recht als UTF-8-Text. Das Ergebnis ist ein Byte. 1 gewährt das Recht, 0 verweigert es und 2 überlässt die Entscheidung dem Standardwert.

Während einer Prüfung darf der Provider nur den betroffenen Spieler abfragen. `player_location` und `player_game_mode` liefern Daten zu diesem Spieler. Handles anderer Spieler ergeben `stale_handle`. Die Region speichert das Ergebnis bis zum Tick-Ende zwischen. Hat der Provider 90 % seines Tick-Budgets verbraucht oder schlägt die Prüfung fehl, wird das Recht verweigert. Wird der Anbieter deaktiviert oder ist trotz gültiger Zuordnung kein Anbieter registriert, behalten nur Operatoren der Stufe 4 die sonst verfügbaren Rechte, bis der Server neu startet oder ein anderes Plugin übernimmt. Mit `plugin-permission-fallback=true` in `calcite.properties` gelten die Standardwerte. Ein Recht mit dem Standardwert `nobody` erhält niemand.

## Mob-KI {#mob-ai}

Ein Provider für `"mob_ai"` ersetzt die KI eines Mob-Typs oder umschließt sie wie unter [Wrapper](#wraps) beschrieben. Das Ziel ist die Typ-ID, etwa `minecraft:zombie`. Bei Mobs mit zielbasierter KI übernimmt er die KI-Ziele, bei Mobs mit Brain wie Dorfbewohnern oder Piglins den Brain-Tick. Wenn diese Seite von der Ausführung der KI-Ziele spricht, ist bei solchen Mobs der Brain-Tick gemeint. Vanilla steuert weiterhin die Bewegung des Mobs, sein Fahrzeug und die Wahrnehmung zielgesteuerter Mobs. Die KI des Enderdrachen lässt sich nicht übernehmen.

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "homing")
pub struct Homing {
    zombies: Zombies
}

// Zombies walk to the middle of the world and wait there, looking at it.
@override("mob_ai", target: "minecraft:zombie", replace: true)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    if op != 1 or input.len() < ENTITY_SNAPSHOT_SIZE { return [] }
    let me = EntitySnapshot.read(input, 0)
    let mob = Entity { raw: me.entity }
    let dx = me.x - 0.5
    let dz = me.z - 0.5
    if dx * dx + dz * dz < 4.0 {
        try ctx.mob_stop(mob)
    } else {
        try ctx.mob_navigate(mob, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    try ctx.mob_look_at(mob, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    return []
}
```

Für jeden übernommenen Mob erhält der Provider pro Tick zwei Aufrufe.

- `sense` (Operation 0) läuft vor jeder Bewegung einer Entität und erhält den `EntitySnapshot` des Mobs. Der Aufruf hat nur Lesezugriff. Er sieht alle Mobs im Zustand zu Beginn der `sense`-Aufrufe dieses Ticks. Ändernde Funktionen liefern `wrong_phase`. Das Ergebnis von höchstens 4 KiB geht an `act`. Unter Wasmtime und bei aus dem Quellcode in der Sandbox kompilierten Plugins kann `sense` auf einem Worker mit eigener Instanz oder eigenem Heap laufen. Die Registrierungen vom Laden sind dort verfügbar, der aktuelle Plugin-Speicher möglicherweise nicht. Übergib deshalb alles, was `act` benötigt, im Rückgabewert. Verwende für Zufallszahlen `random_u64` anstelle des Zufallsgenerators der Programmiersprache.
- `act` (Operation 1) läuft zu Beginn des eigenen Zugs des Mobs. Auf seinen aktuellen Schnappschuss folgt das Ergebnis von `sense`. Die unten beschriebenen Anweisungen gelten nur bei erfolgreichem Aufruf. Pro Art zählt nur die letzte Anweisung. Folgen `mob_stop` und `mob_navigate` innerhalb desselben `act` aufeinander, gilt also `mob_navigate`.

Schlägt `sense` fehl, wird es übersprungen, liefert es mehr als 4 KiB oder stirbt der Mob danach, entfällt `act` für diesen Tick. In beiden Aufrufen liest du mit `entity_snapshot` und `entities_in_box` Mob-Daten. Die Funktion `random_u64` verwendet einen eigenen Zufallsstrom des Plugins, unabhängig von Vanilla. So bleibt die Wiedergabe reproduzierbar. Unter `[mob_ai]` in `plugins/overrides.toml` ordnest du einen Typ einem Plugin zu, etwa mit `"minecraft:zombie" = "homing"`. Die Zuständigkeit wechselt nur zwischen Ticks. Wird das aktive Plugin deaktiviert, bleiben ihm seine Mobs bis zum nächsten Tick ohne weitere Anweisungen zugeordnet. Dann übernimmt der nächste Provider oder die Mobs folgen wieder ihren KI-Zielen.

Beide Aufrufe lesen mit `block_get`, `blocks_read` und `world_top_y` Blöcke in der aufrufenden Region der Mob-Welt. In `sense` siehst du den Zustand vor der ersten Bewegung einer Entität, in `act` den Zustand zu Beginn des Mob-Zugs einschließlich der Änderungen aus früheren Zügen. Mit `blocks_read` liest du bis zu 4.096 Blöcke, etwa einen Würfel mit 16 Blöcken Kantenlänge. Außerhalb der Region erhältst du `out_of_region`, bei einem unvollständig geladenen Chunk `not_found`. Siehe [Welten und Blöcke](worlds-and-blocks.md#blocks).

Alle folgenden Anweisungen gelten für den Mob selbst.

| Anweisung | Wirkung | Zeitpunkt |
| --- | --- | --- |
| `mob_navigate` oder `mob_stop` | Der Mob läuft zu einem Punkt oder verwirft seinen Weg. | Zum üblichen Zeitpunkt der KI-Ziele. |
| `mob_look_at` | Dreht den Kopf zu einem Punkt. | Zum üblichen Zeitpunkt der KI-Ziele. |
| `entity_set_velocity` | Legt die Geschwindigkeit fest. | Zum üblichen Zeitpunkt der KI-Ziele. |
| `mob_set_target` | Setzt oder löscht das Angriffsziel. Ein unzulässiges Ziel lässt den Mob ohne Ziel zurück. Dazu zählen tote Entitäten, Spieler im Kreativ- oder Zuschauermodus, Ghasts, Ziele, die ein Eisengolem nicht angreifen würde, und der Besitzer eines gezähmten Mobs. Für Mobs mit Besitzer gelten die Regeln eines gezähmten Wolfs. Ausgeschlossen sind der Besitzer, Creeper, Ghasts, gezähmte Wölfe desselben Besitzers, andere gezähmte Tiere oder Pferde sowie Spieler, denen der Besitzer keinen Schaden zufügen darf. Ist der Besitzer offline, sind alle Spieler ausgeschlossen. Ein unzulässiges Ziel ergibt trotzdem `ok` und löscht das aktuelle Ziel. Eine Ausnahme sind Creeper, die wie in Vanilla ihr bisheriges Ziel behalten, wenn du ihnen eine Ziege zuweist. | Zum üblichen Zeitpunkt der KI-Ziele. |
| `mob_attack` | Führt wie ein Nahkampfziel einen Schlag gegen eine zulässige Entität in Sicht- und Schlagweite aus. Bei unzulässigen, zu weit entfernten oder nicht sichtbaren Zielen erhältst du trotzdem `ok`, aber der Schlag trifft nichts. Der Host fügt keine Abklingzeit hinzu. Mobs ohne Angriffsschaden wie Kühe und Pferde sowie winzige Schleime erhalten `unsupported`. Mobs mit Angriffsschaden, aber ohne Vanilla-Nahkampf wie Wächter, Magier, Illusionisten, Hexen, Wither, Papageien und Kaninchen verursachen ihren Angriffsschaden. Bei Schleimen und Magmawürfeln zählt die Größe. Creeper schlagen ohne Schaden zu. Bei Magmawürfeln entfallen die 2 zusätzlichen Schadenspunkte für Berührung. | Zum üblichen Zeitpunkt der KI-Ziele. |
| `entity_damage` | Verletzt den Mob wie `/damage`, gegebenenfalls durch den angegebenen Angreifer. | Bei Rückkehr aus dem Aufruf. |
| `entity_heal` | Heilt den Mob. | Bei Rückkehr aus dem Aufruf. |
| `entity_add_effect` oder `entity_remove_effect` | Verleiht dem Mob wie `/effect give` einen Effekt oder entfernt ihn. Jeder Effekt zählt als eigene Art. | Bei Rückkehr aus dem Aufruf. |

Für Anweisungen, die bei der Rückkehr wirksam werden, zählt die Reihenfolge ihrer jeweils letzten Aufrufe. Stirbt der Mob dabei, entfallen alle weiteren Anweisungen. Ziel oder Angreifer muss ein Mob oder Spieler in der Region sein. Eine andere Region ergibt `out_of_region`, eine verschwundene Entität `stale_handle` und der Mob selbst als Ziel `bad_argument`. Schaden durch ein Plugin oder einen angeordneten Schlag wird keinem Spieler gutgeschrieben. Spieler sowie gezähmte Tiere oder Pferde mit Besitzer sind als Angreifer unzulässig und ergeben `bad_argument`. Ersetzt ein Plugin die KI eines gezähmten Wolfs, bekommt sein Besitzer für dessen Schaden keine Gutschrift. Bei reinen Wrappern betrifft das nur angeordnete Schläge. Hat ein Spieler den Mob in den letzten 100 Ticks verletzt, wird ihm der Tod wie bei `/damage` in Vanilla weiterhin zugerechnet.

Auch Ereignisse, Aufgaben und Befehle können einem Mob `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` und `mob_attack` geben, selbst wenn ein Plugin seine KI ersetzt. Geben beide eine Anweisung derselben Art, gilt die des Providers. Siehe [Anweisungen an Mobs](entities.md#mob-orders).

Ersetzt kein Plugin mehr die KI eines Typs oder übernimmt ein anderes Plugin, verlieren die Mobs zu Beginn des nächsten Ticks ihr vom Plugin gesetztes Ziel. Bis dahin bleibt ein im laufenden Tick deaktiviertes Plugin ohne weitere Anweisungen zuständig. Ändern sich nur die Wrapper, bleibt das Ziel erhalten, da die KI-Ziele weiterlaufen. Vom Plugin verliehene Effekte bleiben wie bei `/effect give` bestehen.

Aus `sense` kannst du [reine Abfragedienste](services.md) aufrufen. In `act` stehen zusätzlich die in `act_services` aufgeführten Dienste zur Verfügung. Datensätze und Anweisungen für den handelnden Mob bleiben vorgemerkt, bis `act` erfolgreich endet.

### Wrapper {#wraps}

Eine Registrierung für `"mob_ai"` ohne `replace: true` umschließt die KI des Typs. Pro Tick bilden die Registrierungen eine Kette. Zuerst laufen die Wrapper nach absteigender `priority` und bei Gleichstand in Ladereihenfolge. Dann folgt der [vorrangige Ersatz](#who-wins) und zuletzt die Vanilla-KI. Eine Zuordnung unter `[mob_ai]` bestimmt nur den Ersatz. Der Host ruft die erste Schicht auf. Jede Schicht kann in `sense` und `act` den Aufruf weiterreichen.

- `provider_call_next(claim, input)` führt dieselbe Operation der nächsten Schicht mit `input` aus und liefert deren Ergebnis. Dabei ist `claim` die zugehörige Registrierung und `input` die vollständige Eingabe mit vorangestellter Operation, entweder unverändert oder angepasst.
- `provider_call_vanilla(claim, input)` überspringt die restliche Kette und führt die Vanilla-Operation aus.
- In Vanilla liefert `sense` keine Daten und `act` führt die KI-Ziele des Mobs aus.

Der Host reicht Ein- und Ausgabe unverändert weiter. Beide Funktionen dürfen pro Operation jeweils einmal laufen. Ein zweiter Aufruf ergibt `wrong_phase`. Ruft eine Schicht keine der beiden Funktionen auf, endet die Kette dort.

Bei `@override` stellt die Komponente der Registrierung beide Funktionen bereit. Sie erwarten die Operation und die übrige Eingabe in derselben Form wie die aufgerufene Funktion.

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "watchers")
pub struct Watchers {
    zombies: Zombies
}

// Zombies keep their goals, but look at the middle of the world.
@override("mob_ai", target: "minecraft:zombie")
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let out = try Zombies.call_next(ctx, op, input)
    if op == 1 and input.len() >= ENTITY_SNAPSHOT_SIZE {
        let me = EntitySnapshot.read(input, 0)
        try ctx.mob_look_at(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    }
    return out
}
```

Die KI-Ziele laufen an der Stelle in der Anweisungsfolge, an der die Kette Vanilla erreicht. Frühere Anweisungen wirken vor den KI-Zielen, spätere danach. Mit `mob_set_target` vor `provider_call_next` legst du also das Ziel für den Vanilla-Nahkampf fest. Ein anschließendes `mob_look_at` hat Vorrang vor `LookAtPlayerGoal`. Vor und nach den KI-Zielen zählt je Art nur die letzte Anweisung. Schaden, Heilung und Effekte werden unabhängig von ihrer Position bei der Rückkehr aus `act` der ersten Schicht wirksam. Erreicht die Kette Vanilla nicht, läuft in diesem Tick kein KI-Ziel. Aktive Ziele bleiben unverändert, ohne weiterzulaufen oder zu stoppen. Mit `goal_add` hinzugefügte Ziele laufen zusammen mit den übrigen Zielen des Typs.

Für die Zeitgrenze jeder Schicht gelten die Regeln für [Dienste](services.md#time). Der Aufrufer muss mehr als seine Reserve von 1 ms übrig haben. Die engere Grenze aus dem eigenen Budget der Schicht und dem Restbudget des Aufrufers abzüglich der Reserve gilt. Bei Abbruch oder verspätetem Ende werden die Änderungen mit `budget_exceeded` oder `service_failed` zurückgenommen. Anders als bei Diensten wird die verbrauchte Zeit nur vom eigenen Tick-Budget der Schicht abgezogen. Nur der Schicht, die ihre Grenze überschreitet, wird ein Fehler zugerechnet. Eine rechtzeitig abgeschlossene innere Schicht bleibt davon unberührt, wenn eine äußere Schicht später ihre Grenze überschreitet.

Bei einem Fehler oder einer Zeitüberschreitung erhält die aufrufende Schicht den Status. Die Anweisungen der fehlgeschlagenen Schicht entfallen. Die aufrufende Schicht kann etwa mit `provider_call_vanilla` fortfahren. Wie bei Diensten sind höchstens 4 verschachtelte Aufrufe erlaubt. Bei mehr als 5 Schichten ergibt die Weiterleitung aus der fünften Schicht `denied`.

Wird das Plugin einer Schicht während eines Ticks deaktiviert, liefern Aufrufe an diese Schicht `stale_handle`. Ab dem nächsten Tick läuft die Kette wie bei einem deaktivierten Ersatz ohne diese Schicht.

Auch ein Provider für Rechteprüfungen kann Teil der Kette sein. Kann er eine Anfrage gerade nicht beantworten, weil er weiter oben in der Kette läuft oder sein eigenes Plugin aus `act` anfragt, gilt der Standardwert des Rechts. Wie jede Antwort bleibt er für den Tick zwischengespeichert. Benötigt dein Provider dort seine eigenen Antworten, halte sie im eigenen Zustand vor, statt den Host zu fragen.

## Ablaufpläne für die Brain-KI {#brain-schedules}

Mit `brain_sensor_edit` und `brain_behavior_edit` kannst du beim Laden native Einträge bei Mobs mit Brain wie Dorfbewohnern entfernen oder neu anordnen. Eine KI-Registrierung ist dafür nicht nötig. Die Position eines Verhaltens bezieht sich auf die jeweilige Aktivität.

## KI-Ziele von Mobs {#mob-goals}

Du kannst die Ziele eines Mob-Typs mit zielbasierter KI ändern, ohne seine KI zu übernehmen. Mit `goal_remove` entfernst du ein Vanilla-Ziel, mit `goal_move` änderst du seine Priorität und mit `goal_add` fügst du ein eigenes Ziel hinzu. Das Attribut `@goal` übernimmt diesen letzten Aufruf für dich. Du brauchst die Berechtigung `providers` und kannst die Änderungen nur beim Laden des Plugins vornehmen. Sie gelten für alle neu erzeugten Mobs dieses Typs und ab dem nächsten Tick auch für bereits geladene Mobs.

```calx
import calcite.{AbiError, Entity, EntitySnapshot, GOAL_PHASE_CAN_CONTINUE, GOAL_PHASE_CAN_USE, GOAL_PHASE_START, GOAL_SELECTOR_GOALS, GlobalCtx, RegionCtx, Vec3}
import calcite.attrs.{goal, plugin}
import calcite.kit.{Part}

@plugin(id: "homebound")
pub struct Homebound {
    edits: Edits
    go_home: GoHome
}

// Zombies don't break doors, and look around before they stroll.
pub struct Edits {}

impl Part for Edits {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.goal_remove(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("BreakDoorGoal"), -1)
        try ctx.goal_move(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("RandomLookAroundGoal"), 8, 6)
    }
}

// A zombie more than 32 blocks from the middle of the world walks back, unless a goal
// with a lower number, such as its attack at 2, holds its legs.
@goal("minecraft:zombie", priority: 4, flags: 1)
pub fn go_home(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool ! AbiError {
    let far = me.x * me.x + me.z * me.z > 1024.0
    if phase == GOAL_PHASE_CAN_USE or phase == GOAL_PHASE_CAN_CONTINUE {
        return far
    }
    if phase == GOAL_PHASE_START {
        try ctx.mob_navigate(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    return false
}
```

Gib den Vanilla-Klassennamen des Ziels ohne Paketnamen an, etwa `RandomStrollGoal`. Wähle die Liste der Verhaltensziele (`GOAL_SELECTOR_GOALS`, 0) oder der Angriffsziele (`GOAL_SELECTOR_TARGETS`, 1). Verwende die Priorität, mit der der Typ das Ziel hinzufügt, oder -1 für alle Prioritäten.

- Ein unbekannter Vanilla-Zielname gilt als Tippfehler und ergibt `not_found`.
- Ein bekannter Name wird auch akzeptiert, wenn der Typ das Ziel nie oder nur unter bestimmten Bedingungen hinzufügt. Ein Zombie erhält `BreakDoorGoal` etwa nur, wenn er Türen einbrechen kann. Die Änderung gilt jedes Mal, wenn der Typ das Ziel hinzufügt, auch später nach einem Waffenwechsel oder einer Änderung des Schwierigkeitsgrads.
- Wurde dasselbe Ziel schon mit derselben Priorität bearbeitet oder verwendet eine der beiden Änderungen -1, erhältst du `conflict`. Das gilt auch innerhalb eines Plugins. Das zuerst geladene Plugin behält die Zuständigkeit. Zwei Änderungen desselben Ziels werden nie kombiniert.
- Verschiebst du ein Ziel auf die Priorität eines anderen Ziels, bleibt die ursprüngliche Reihenfolge erhalten. Die Zielauswahl fragt bei gleicher Priorität zuerst das zuerst hinzugefügte Ziel ab. Wie in Vanilla kann ein Ziel die Steuerung eines aktiven Ziels nur mit einer niedrigeren Prioritätszahl übernehmen. Gleichrangige Ziele verdrängen einander daher nicht.

Ein entferntes Ziel bleibt in der Liste, startet aber nie und zieht keine Zufallszahlen. Die übrigen Ziele verhalten sich so, als wäre es nicht vorhanden. Ein bereits laufendes Ziel beendet sich beim nächsten vollständigen KI-Ziel-Tick über seine eigene Methode `stop`.

Setze `@goal(target, priority:, flags:, targets:, every_tick:)` an eine Funktion mit der Signatur `fn(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool`. Sie darf mit `AbiError` fehlschlagen. Das Ziel wird nach den eigenen Zielen des Typs mit einer `priority` von mindestens 0 hinzugefügt. Addiere für `flags` die Werte der benötigten Steuerungsfunktionen (1 Bewegung, 2 Blickrichtung, 4 Sprung, 8 Zielauswahl). Mit `targets: true` gehört es zu den Angriffszielen. Mit `every_tick: true` läuft es in jedem Tick. Die meisten Vanilla-Ziele laufen nur jeden zweiten Tick. Ziele mehrerer Plugins werden in Ladereihenfolge hinzugefügt.

Die Zielauswahl ruft die Funktion über `"mob_ai"` mit Operation 2 (`goal`) auf. Als Ziel dient das Handle des KI-Ziels. Du brauchst keine Registrierung für `"mob_ai"`. Das Argument `phase` hat einen der folgenden Werte. Das Argument `me` beschreibt den Mob zum Zeitpunkt des Aufrufs.

| Phase | Wert | Zeitpunkt | Bedeutung der Antwort |
| --- | --- | --- | --- |
| `GOAL_PHASE_CAN_USE` | 0 | Bei jedem vollständigen KI-Ziel-Tick, also jeden zweiten Tick, solange das Ziel inaktiv ist und alle benötigten Steuerungsfunktionen frei sind oder von Zielen mit höherer Prioritätszahl belegt werden. | Darf das Ziel starten? |
| `GOAL_PHASE_CAN_CONTINUE` | 1 | Bei jedem vollständigen KI-Ziel-Tick, solange das Ziel läuft. | Darf es weiterlaufen? |
| `GOAL_PHASE_START` | 2 | Beim Start. | Wird ignoriert. |
| `GOAL_PHASE_STOP` | 3 | Beim Anhalten, weil das Ziel abgelehnt hat, ein anderes Ziel die Steuerung übernommen hat oder die Steuerung deaktiviert wurde, etwa beim Reiten. | Wird ignoriert. |
| `GOAL_PHASE_TICK` | 4 | Während der Ausführung jeden zweiten Tick, mit `every_tick` in jedem Tick. | Wird ignoriert. |

Die Aufrufe laufen mitten im Zug des Mobs auf dem Server-Thread. Welche Operationen zulässig sind, hängt von der Phase ab.

- `can_use` und `can_continue` haben wie `sense` nur Lesezugriff. Verfügbar sind `block_get`, `blocks_read`, `world_top_y`, `entities_in_box`, `entity_snapshot` und `random_u64`. Ändernde Funktionen ergeben `wrong_phase`.
- In `start`, `stop` und `tick` kannst du den Mob zusätzlich mit `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` und `mob_attack` steuern. Bei der Rückkehr gilt wie in `act` nur die letzte Anweisung jeder Art. Die Aufrufe `entity_damage`, `entity_heal`, `entity_add_effect` und `entity_remove_effect` ergeben `wrong_phase`.
- Mit `mob_set_target` und `mob_attack` kannst du jeden Mob in Verfolgungsreichweite angeben. Abgesehen vom aktuellen Ziel, dem Angreifer und den vom Typ gejagten Mobs siehst du andere Mobs wie bei `entities_in_box` im Zustand vor der ersten Bewegung dieses Ticks. Ein Mob außerhalb der Reichweite löscht bei `mob_set_target` das Ziel und hat bei `mob_attack` keine Wirkung.
- In jeder Phase liest du den aktuellen Blockzustand einschließlich früherer Änderungen im selben Tick. Dagegen zeigen `entities_in_box` und Handles anderer Mobs den Zustand vor der ersten Bewegung dieses Ticks. Die Aufrufe `goal_remove`, `goal_move` und `goal_add` ergeben `wrong_scope`. Funktionen, die Spieler verändern oder Nutzdaten senden, ergeben `wrong_phase`. Der Aufruf `service_call` ergibt `denied`.

Tritt ein Fehler auf oder läuft die Zeit ab, gilt das in `can_use` und `can_continue` als Nein. In den übrigen Phasen bleibt der Aufruf wirkungslos. Kann das Plugin `stop` nicht beantworten, verwirft der Mob bei einem Ziel mit Bewegungssteuerung seinen Weg und bei einem Ziel mit Zielauswahl sein Angriffsziel. Ein während des Ticks deaktiviertes Plugin erhält keine weiteren Anfragen und antwortet bis zum nächsten Tick mit Nein. Dann werden entfernte Ziele wiederhergestellt, verschobene Ziele erhalten ihre ursprüngliche Priorität und eigene Ziele des Plugins entfallen ohne `stop`. War ein solches Ziel aktiv, verwirft der Mob Weg und Angriffsziel wie oben beschrieben. Bei Registrierungen für `"mob_ai"` laufen sämtliche Ziele einschließlich der Plugin-Ziele nur, wenn die Aufrufkette Vanilla erreicht (siehe [Wrapper](#wraps)). Ein Ersatz, der Vanilla nicht aufruft, verhindert also alle KI-Ziele.

Mobs eines Typs mit Plugin-Ziel laufen ausschließlich auf dem Server-Thread, weil sie während ihres Zugs das Plugin aufrufen. Das kostet Tick-Zeit. In einem Test mit 200 Zombies mit einem sofort antwortenden Ziel und 400 weiteren Mobs stieg die Dauer pro Tick um 3,7 ms in einer Region und um 1,9 ms bei Verteilung auf vier Regionen. Das Entfernen oder Verschieben von Zielen lässt die Ausführung auf Worker-Threads weiterhin zu.

## Wegkosten {#path-costs}

Du kannst die Wegkosten für Mobs ändern, ohne die Wegfindung zu übernehmen. Mit `path_malus_set` legst du für einen Mob-Typ den Kostenaufschlag eines [Wegtyps](api/types.md#pathtype) fest. Das entspricht `setPathfindingMalus` in Vanilla. Mit `path_block_type_set` bestimmst du, welchen Wegtyp die Wegfindung einem Blockzustand zuordnet. Beides erfordert die Berechtigung `providers` und ist nur beim Laden des Plugins möglich.

```calx
import calcite.{AbiError, GlobalCtx, PATH_TYPE_DAMAGING, PATH_TYPE_WATER, REGISTRY_BLOCK, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "thorns")
pub struct Thorns {
    paths: Paths
}

// Zombies keep out of water, and every mob's paths keep a block away from thorns.
pub struct Paths {}

impl Part for Paths {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.path_malus_set(String("minecraft:zombie"), PATH_TYPE_WATER, -1.0f32)
        let thorns = try ctx.registry_register(REGISTRY_BLOCK, String("thorns"), try nbt(#"{template: "minecraft:dead_bush"}"#))
        let state = try ctx.block_states_register(thorns, try nbt(#"{}"#))
        try ctx.path_block_type_set(state, PATH_TYPE_DAMAGING)
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Für die Registrierung des Blocks brauchst du zusätzlich die Berechtigung `registries`.

- Ein Aufschlag gilt sofort für neu erzeugte Mobs dieses Typs und ab dem nächsten Tick auch für bereits geladene Mobs. Er hat Vorrang vor dem Standardwert des Typs und späteren Änderungen durch KI-Ziele oder Navigation, etwa beim Wasseraufschlag eines Wolfs, der seinem Besitzer folgt. Bei -1 meidet die Wegfindung Blöcke dieses Wegtyps. Bei 0 entstehen keine Mehrkosten. Positive Werte werden bei jedem Schritt auf einen solchen Block addiert.
- Der Wegtyp eines Blockzustands gilt ab dem nächsten Tick für alle Mobs. Wie in Vanilla beeinflusst er auch offene Nachbarblöcke. Neben einem Zustand vom Typ `damaging` erhalten sie den Typ `damaging_in_neighbor` mit Kosten von 8, sofern kein Aufschlag diesen Wert ändert. Du kannst einem Zustand nur einen Wegtyp zuordnen, den ein Block selbst haben kann. Zulässig sind `blocked`, `open`, `drop_down`, `powder_snow`, `fence`, `lava`, `water`, `rail`, `fire`, `damaging`, `door_open`, `door_wood_closed`, `door_iron_closed`, `leaves`, `sticky`, `avoid_in_air` und `damage_cautious`.
- Die ID eines Vanilla-Blockzustands ermittelst du mit `block_state_resolve`, etwa für `minecraft:short_grass`. Die Zustands-IDs eigener Blöcke erhältst du von `block_states_register`.
- Ein zweiter Aufschlag für dieselbe Kombination aus Mob-Typ und Wegtyp oder ein zweiter Wegtyp für denselben Zustand ergibt `conflict`. Das gilt auch innerhalb desselben Plugins. Die zuerst geladene Registrierung bleibt bestehen.
- Die Wegsuche ruft dein Plugin nie auf. Deshalb können Mobs ihre Wege weiter auf Worker-Threads suchen und die Wiedergabe bleibt reproduzierbar.
- Ein Mob behält seinen bereits gefundenen Weg bis zur nächsten Suche. Änderungen und ihre Rücknahme beeinflussen daher nur neu berechnete Wege.

Wird das Plugin deaktiviert oder durch eine Version ohne die Änderung ersetzt, nimmt der Server die Änderung im nächsten Tick zurück. Dann gelten wieder die Aufschläge des Mob-Typs einschließlich der Anpassungen durch seine KI-Ziele sowie die ursprünglichen Wegtypen der Blockzustände.

## Kampf {#combat}

Ein Provider für `"combat"` berechnet die Auswirkungen eines Treffers. Er bestimmt, wie viel Schaden nach Rüstung, Resistenz, Verzauberungen und dem besonderen Widerstand einer Hexe übrig bleibt, wie sich die Schadensabklingzeit auswirkt und welchen Rückstoß das Ziel erhält. Als Ziel gibst du den Typ der getroffenen Entität an, etwa `minecraft:zombie` oder `minecraft:player`, oder `*` für alle Typen. Registriert sich dein Plugin ausdrücklich für einen Typ, ersetzt diese Registrierung für diesen Typ die eigene Registrierung für `*`.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{override, plugin}
import std.bytes.{f32_le, put_f32_le}

@plugin(id: "tough")
pub struct Tough {
    zombies: Zombies
}

// Zombies take half the damage vanilla leaves them.
@override("combat", target: "minecraft:zombie", replace: true, ops: 1)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let vanilla = try Zombies.call_vanilla(ctx, op, input)
    var out = List<u8>()
    put_f32_le(mut out, f32_le(vanilla, 0) / 2.0f32)
    return out
}
```

Ein Treffer löst drei Abfragen aus.

- `invulnerability` (Operation 2) prüft die Schadensabklingzeit des Ziels. Das Ergebnis `CooldownOut` legt fest, ob der Treffer ignoriert wird, nur der über den letzten Treffer hinausgehende Schaden zählt oder der volle Schaden zählt und eine neue Abklingzeit beginnt.
- `damage` (Operation 0) läuft, sobald der Treffer zählt. Das Ergebnis ist der für Absorption und Gesundheit verbleibende Schaden als `f32` in Little-Endian-Reihenfolge.
- `knockback` (Operation 3) läuft bei jedem Rückstoß. Dazu gehören der Rückstoß durch die Verletzung selbst, zusätzlicher Angriffsrückstoß, Rundumschläge, waffenbedingter Projektilrückstoß und der Rückstoß eines Spielers, dessen Schild einen Treffer teilweise abfängt. Auch Explosionen lösen die Abfrage für jede betroffene lebende Entität aus. Die Eingabe `KnockbackIn` enthält die Art, Stärke und Richtung des Rückstoßes sowie den Widerstand des Ziels. Zufällige Richtungen hat Vanilla bereits bestimmt. Gib die neue Geschwindigkeit des Ziels als `Vec3` zurück.

`attack_strength` (Operation 1) läuft bei Nahkampfangriffen von Spielern und Mobs vor der Schadensverarbeitung des Ziels. Der Typ des Angreifers bestimmt die Aufrufkette. Das Feld `damage` ersetzt den vorbereiteten Grundschaden. Den zusätzlichen Verzauberungsschaden berechnet weiterhin Vanilla. Bei Spielern überschreiben `sweep` und `critical` die Entscheidungen über Rundumschläge und kritische Treffer. Der Rundumschlag verwendet den ersetzten Grundschaden. Bei Mobs sind beide Eingabefelder null und ihre Rückgabewerte werden ignoriert. Die [Provider-Referenz](api/providers.md#combat) beschreibt das Byteformat jeder Ein- und Ausgabe.

`sweep` (Operation 5) läuft für jedes zulässige Nebenziel in Vanilla-Reihenfolge über die Kette des Angreifers. Du kannst ein Ziel auslassen oder dessen Grundschaden vor Verzauberungen und Skalierung nach Angriffsstärke ersetzen. Du kannst keine Ziele hinzufügen, PvP- oder Teamregeln umgehen oder den Rückstoß ändern. Bei Rüstungsständern zählt nur die Entscheidung, ob der Schlag trifft.

`shield` (Operation 4) verwendet nach der Zulässigkeitsprüfung und vor dem Verschleiß die Kette des blockenden Spielers. Du kannst den abgefangenen Schaden und die Grunddauer ändern, für die die Waffe des Angreifers das Schild deaktiviert. Verschleiß, Reaktion des Angreifers, Rückstoß, Abklingzeit und Geräusche bleiben Sache des Servers.

Für den getroffenen Typ laufen zunächst die Wrapper des Typs und für `*` nach absteigender `priority` und bei Gleichstand in Ladereihenfolge. Danach folgt genau ein Ersatz, möglichst eine Registrierung für den Typ und die jeweilige Operation, sonst eine Registrierung für `*` (siehe [Vorrang](#who-wins)). Zuletzt folgt Vanilla. Unter `[combat]` in `plugins/overrides.toml` legst du den Ersatz für einen Typ oder für `*` fest, etwa mit `"minecraft:zombie" = "tough"`. Gibt es für den Typ keine eigene Registrierung, wählt die Zuordnung unter den Registrierungen für `*` aus. Eine Zuordnung für `*` überspringt Typen, für die das zugeordnete Plugin eine eigene Registrierung hat. Jede Schicht darf die Operation genau einmal über `call_next` oder `call_vanilla` weiterreichen. Übergib die vollständige Eingabe, unverändert oder angepasst. Ein zweiter Aufruf ergibt `wrong_phase`. Vanilla berechnet die Antwort allein aus dieser Eingabe. Ein Wrapper kann den Treffer daher durch veränderte Eingabedaten beeinflussen. Mit `ops:` in `@override` oder mit `provider_claim_ops` beschränkst du die Registrierung auf einzelne Operationen. Setze dafür je Operation das Bit `1 << op`. Bei allen anderen Operationen bleibt die Registrierung unberücksichtigt.

Die Operationen laufen während des Treffers auf dem Server-Thread und dürfen nur lesen. Ändernde Funktionen ergeben `wrong_phase`, die Aufrufe `service_call` und `event_fire` ergeben `denied`. Der `EntitySnapshot` des Ziels und die `DamageSource` in der Eingabe stammen direkt vom aktuellen Treffer. Andere Entitätsabfragen liefern frühere Zustände. Die Funktionen `entity_snapshot` und `entities_in_box` sowie Spielerabfragen zeigen die Welt des Ziels zu Tick-Beginn vor der Paketverarbeitung. Bei Treffern in einer Aufgabe zwischen Ticks, etwa einem RCON-Befehl, zählt der Beginn der Aufgabe. Bei Treffern durch Plugin-Änderungen zwischen Ticks außerhalb einer Aufgabe zählt der Zeitpunkt ihrer Anwendung. Einen inzwischen bewegten Angreifer siehst du an seiner damaligen Position, ein Projektil findest du nicht. Ist der Angreifer inzwischen neu gespawnt, hat er die Dimension gewechselt oder ist er beigetreten, enthält `DamageSource` sein neues Handle. Da `entity_snapshot` es noch nicht kennt, erhältst du `stale_handle`. Nach einem Neuladen im selben Tick gilt der Zustand am Ende des Neuladens. Blockabfragen liefern wie bei [KI-Zielen](#mob-goals) den aktuellen Zustand beim Treffer. Die Funktion `random_u64` verwendet für reproduzierbare Wiedergaben einen eigenen, von Vanilla unabhängigen Zufallsstrom des Plugins.

Bei Fehlern, Zeitüberschreitungen, ungültigen Antworten oder einer im laufenden Tick deaktivierten ersten Schicht gilt für den Treffer das Vanilla-Ergebnis. Scheitert eine spätere Schicht, erhält die aufrufende Schicht statt einer Antwort einen Status. Bei einem Laufzeitfehler, einer ungültigen Antwort oder Überschreitung des eigenen Zeitbudgets lautet er `service_failed`, bei erschöpftem Zeitbudget der aufrufenden Schicht `budget_exceeded`, bei einem während des Ticks deaktivierten Plugin `stale_handle`. Sonst wird der zurückgegebene Fehler weitergereicht. Die aufrufende Schicht entscheidet dann selbst, ob sie antwortet oder fehlschlägt. Eine Antwort auf `damage` ist ungültig, wenn sie nicht genau 4 Bytes lang, negativ, NaN oder unendlich ist. Bei `invulnerability` muss die Antwort ein `CooldownOut` mit bekanntem Ergebnis sein. Für `full` muss die Abklingzeit zwischen 0 und 1200 Ticks liegen. Für `excess` muss der Schaden größer als `last_hurt` sein. Bei `knockback` muss die Antwort ein `Vec3` sein, dessen Komponenten endlich sind und zwischen -10 und 10 liegen.

Registrierungen für `damage`, `invulnerability` oder `knockback` verlagern die betroffenen Mob-Typen auf den Server-Thread, weil Treffer während des Mob-Zugs das Plugin aufrufen. Eine Registrierung für `*` mit diesen Operationen betrifft daher alle lebenden Mobs außer den Typen, für die dasselbe Plugin eigene Registrierungen ohne diese Operationen hat. Der Server protokolliert beim Laden jedes Plugin mit einer solchen Registrierung. Registriere möglichst nur die betroffenen Typen oder beschränke `*` mit `ops:` auf Operationen, die Mobs auf Worker-Threads lassen. Eine Registrierung für `minecraft:player` verlagert keine Mobs.

Auf dem Server-Thread kann sich die Reihenfolge der Auswirkungen im Verhältnis zu Mobs anderer Regionen ändern, etwa die IDs und Startwerte der fallengelassenen Gegenstände. Deshalb können sich die Pakete von einem Durchlauf ohne Plugin unterscheiden, selbst wenn alle Schichten jede Operation unverändert weiterreichen und Vanilla alle Treffer berechnet. Bei einem oder mehreren Workern und bei der Wiedergabe bleiben die Pakete gleich. Registrierungen für `mob_ai` verlagern Mobs auf dieselbe Weise.

## Blockregeln {#block-rules}

Ein Provider für `"block_rules"` übernimmt das Verhalten eines Vanilla-Blocks oder eines eigenen Blocks. Als Ziel dient die Block-ID, etwa `minecraft:redstone_lamp` oder die ID eines eigenen Blocks. Das Ziel `*` ergibt `unsupported`, weil sonst jede Nachbaraktualisierung einen Plugin-Aufruf auslösen würde. Du kannst auch Blöcke anderer Plugins übernehmen, selbst wenn diese erst später geladen werden. Ist nach dem Laden aller Plugins kein Block mit dieser ID vorhanden, bleibt die Registrierung wirkungslos.

```calx
import calcite.{AbiError, BLOCK_RULE_ACTION_KEEP, BlockRuleAnswer, RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "steady")
pub struct Steady {
    lamps: Lamps
}

// Redstone lamps stay as they are when a block beside them changes.
@override("block_rules", target: "minecraft:redstone_lamp", replace: true, ops: 1)
pub fn lamps(_ctx: RegionCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    return BlockRuleAnswer { action: BLOCK_RULE_ACTION_KEEP }.encode()
}
```

`neighbor_changed` (Operation 0) läuft an der Stelle von `neighborChanged` in Vanilla, wenn sich ein Nachbarblock ändert. Das gilt für alle Arten von Nachbaraktualisierungen und auch für Blöcke wie Stein, die Vanilla bei der optimierten Verarbeitung überspringt. Die Eingabe ist ein `BlockNeighborCall`. Als `BlockRuleAnswer` stehen folgende Antworten zur Auswahl.

- `vanilla` führt den normalen Blockcode aus. Bei eigenen Blöcken läuft zuerst der Code der Vorlage und danach der Callback `neighbor`.
- `keep` lässt den Block unverändert und führt keinen Code aus. Auch der Callback `neighbor` eines eigenen Blocks entfällt.
- `set` setzt den Block wie `setBlock` mit den Flags 3 auf den zurückgegebenen Zustand. Weiterer Code einschließlich des Callbacks entfällt.

`random_tick` (Operation 1) erhält einen `BlockTickCall` und liefert ebenfalls eine `BlockRuleAnswer`. Sie läuft nur für Zustände, die bereits zufällige Ticks erhalten. Bei eigenen Blöcken führt nur `vanilla` die Vorlage und danach den Callback `random_tick` aus. Die Flüssigkeit erhält weiterhin einen separaten zufälligen Tick anhand des beim Aufruf vorliegenden Zustands.

`redstone_power` (Operation 2) läuft, wenn die Welt die schwache oder direkte Signalstärke des Blocks abfragt. In der Eingabe `BlockPowerCall` bezeichnet `face` die Vanilla-Richtung vom abfragenden Block zum Zielblock. Der Wert von `direct` ist 0 für schwache und 1 für direkte Signale. Gib einen einzelnen `i32`-Wert von 0 bis 15 in Little-Endian-Reihenfolge zurück. Die Registrierung ändert weder die Eigenschaft als Signalquelle noch die Leitfähigkeit des Blocks und greift nie bei der Weltgenerierung. Für diese Operation allein verwendest du `ops: 4` oder rufst beim Laden `provider_claim_ops` mit der Maske 4 auf.

Die [Provider-Referenz](api/providers.md#block_rules) beschreibt das Byteformat der Ein- und Ausgabe jeder Operation.

Jede Operation durchläuft die Kette des Blocks. Zuerst laufen die Wrapper nach absteigender `priority` und bei Gleichstand in Ladereihenfolge. Dann folgen der [vorrangige Ersatz](#who-wins) und Vanilla. Unter `[block_rules]` in `plugins/overrides.toml` legst du den Ersatz für einen Block fest, etwa mit `"minecraft:redstone_lamp" = "steady"`. Jede Schicht darf `call_next` und `call_vanilla` jeweils höchstens einmal aufrufen. Bei Nachbaraktualisierungen liefert Vanilla die Antwort `vanilla`. Der Blockcode läuft dann nach der Rückkehr aus der Kette. Bei Signalabfragen liest Vanilla die aktuelle Signalstärke des Blocks, ohne die Kette erneut aufzurufen. Reichen alle Schichten jede Operation weiter, bleibt das Verhalten unverändert. Im jeweiligen Tick gelten die Registrierungen der zu Beginn aktiven Plugins.

Die Operationen laufen während der Aktualisierung auf dem Server-Thread und haben nur Lesezugriff. Ändernde Funktionen ergeben `wrong_phase`, die Aufrufe `service_call` und `event_fire` ergeben `denied`. Blockabfragen zeigen den aktuellen Weltzustand bei der Aktualisierung. Die Funktion `random_u64` verwendet einen eigenen, von Vanilla unabhängigen Zufallsstrom des Plugins, damit die Wiedergabe reproduzierbar bleibt.

Bei Fehlern, Zeitüberschreitungen oder ungültigen Antworten verwendet der Server für die Aktualisierung oder Signalabfrage das Vanilla-Ergebnis. Bei Nachbaraktualisierungen sind eine fehlerhaft aufgebaute `BlockRuleAnswer`, eine unbekannte Aktion und `set` mit einem unbekannten Zustand ungültig. Für die Signalstärke ist nur ein einzelner `i32`-Wert von 0 bis 15 zulässig. Erschöpft das Plugin sein Tick-Budget, kann eine Schaltung mitten im Tick auf die Vanilla-Signalstärke zurückfallen.

## Flüssigkeitsregeln {#fluid-rules}

Registriere dich für `minecraft:water` oder `minecraft:lava`. Das schließt Wasser in wassergefüllten Blöcken ein. Du kannst beide Operationen umschließen oder ersetzen. Verwende die Maske `1` für `scheduled_tick`, `2` für `spread` oder `3` für beide. Die Aufrufe dürfen den aktuellen Weltzustand lesen, aber nicht ändern.

`scheduled_tick` läuft nur, wenn der geplante Tick noch zur vorhandenen Flüssigkeit passt. Du kannst Vanilla entscheiden lassen, die Zelle für diesen Tick unverändert lassen oder den Verlust an Flüssigkeitshöhe, die Suchweite für Gefälle, die Grundverzögerung und die Umwandlung in Quellblöcke anpassen. `spread` läuft unmittelbar vor jeder ausgewählten Platzierung. Bei einem Veto entfällt die Platzierung ohne Suche nach einem anderen Ziel.

Die Weiterleitung an Vanilla liefert nur eine Markierung und nimmt keine Änderungen vor. Der Server wendet die endgültige Antwort einmal an. Bei Fehlern oder ungültigen Antworten greift Vanilla. Die Nachbearbeitung von Chunks, Blasensäulen, zufällige Lava-Ticks und Strömungseffekte auf Entitäten rufen diesen Provider nicht auf.

## Wegfindung {#pathfinding}

Registriere `pathfinding` für einen Mob-Typ als Ersatz oder Wrapper. Mit `provider_claim_ops` wählst du `find_path`, `node_cost` oder beide aus. Die Eingabe von `find_path` besteht aus einem oder mehreren direkt aufeinanderfolgenden `BlockPos`-Zielen ohne vorangestellte Anzahl. Das Format für ein einzelnes Ziel bleibt gleich. Bei einem Ersatzweg zählt das Ziel mit der kleinsten Manhattan-Distanz zum letzten Wegpunkt. Bei Gleichstand entscheidet die Eingabereihenfolge. Die Operation `node_cost` gilt weiterhin nur für Suchen mit einem Ziel.

`find_path` liefert geordnete `BlockPos`-Wegpunkte oder eine leere Antwort, wenn es keinen Weg gibt. Übergib die ursprüngliche Eingabe an `provider_call_next`, um die nächste Registrierung aufzurufen. Der Aufruf von `provider_call_vanilla` oder von `provider_call_next` nach der letzten Registrierung liefert ein einziges Nullbyte als Vanilla-Markierung. Plugins dürfen diese Markierung weitergeben oder ersetzen, können den Vanilla-Weg aber weder einsehen noch ändern. Bleibt die Markierung am Ende der Kette bestehen, tritt ein Fehler auf oder ist die Antwort ungültig, führt der Server genau eine Vanilla-Suche ohne angepasste Kosten aus. Bei einem gültigen Ersatz entfällt die Suche. `node_cost` bewertet nur Suchen, die `find_path` nicht abfängt. Die Antwort ersetzt den Vanilla-Kostenaufschlag des Kandidaten. Ein negativer Wert sperrt den Knoten.

## Provider im Überblick {#providers}

Die Tabelle nennt für jeden Provider das erforderliche Feature. Mit `has_feature` kannst du vorab prüfen, ob es verfügbar ist.

| Provider | Feature | Operationen | Zuständigkeit |
| --- | --- | --- | --- |
| `"worldgen"` | `worldgen` | 0 `stage`, 1 `spawn_position`, 2 `locate_structure`, 3 `init`, 4 `shutdown`, 5 `locate_biome`, 6 `base_height` | Chunk-Generierung einer Dimension, vollständig oder schrittweise. Siehe [Weltgenerierung](worldgen.md). |
| `"chunk_storage"` | `dynamic_worlds` | 0 `load`, 1 `save`, 2 `flush` | Die älteren Speicheroperationen für ganze Chunks lassen sich nicht übernehmen. Stelle den Speicher einer Welt stattdessen mit `storage_claim` bereit. Für die Speicherdateien stehen `storage_file_read_at`, `storage_file_write_at` und `storage_file_size` zur Verfügung. Bei jedem Speicheraufruf liefert `storage_current_handle` das Speicher-Handle. Siehe [Chunk-Speicher](../../../../plugins/STORAGE.md). |
| `"mob_ai"` | `providers` | 0 `sense`, 1 `act`, 2 `goal` | KI eines Mob-Typs mit einer Lese- und einer Änderungsphase sowie von Plugins hinzugefügte KI-Ziele. |
| `"pathfinding"` | `providers` | 0 `find_path`, 1 `node_cost` | Wegsuche und Knotenkosten für Mobs. |
| `"spawning"` | `providers` | 0 `natural`, 1 `special`, 2 `spawner_block`, 3 `trial_spawner`, 4 `caps`, 5 `raid_wave`, 6 `spawner_minecart` | Natürliches Spawnen und besondere Spawnmechanismen. |
| `"combat"` | `providers` | 0 `damage`, 1 `attack_strength`, 2 `invulnerability`, 3 `knockback`, 4 `shield`, 5 `sweep` | Schaden, Rüstung, Verzauberungen, Rückstoß, Rundumschläge, Schilde und Schadensabklingzeit. Siehe [Kampf](#combat). |
| `"physics"` | `providers` | 0 `move` | Bewegung der registrierten servergesteuerten Mobs vor der Kollisionsprüfung. |
| `"block_rules"` | `providers` | 0 `neighbor_changed`, 1 `random_tick`, 2 `redstone_power` | Verhalten eigener Blöcke und Vanilla-Blöcke. Siehe [Blockregeln](#block-rules). |
| `"fluid_rules"` | `providers` | 0 `scheduled_tick`, 1 `spread` | Geplante Ausbreitung von Wasser und Lava. Siehe [Flüssigkeitsregeln](#fluid-rules). |
| `"loot"` | `providers` | 0 `roll` | Auswürfeln von Beutetabellen. Siehe [Beute](#loot). |
| `"recipes"` | `providers` | 0 `match` | Prüfung von Rezepten und Bestimmung des Ergebnisses. Siehe [Rezepte](#recipes). |
| `"trades"` | `providers` | 0 `offers` | Angebote von Dorfbewohnern und fahrenden Händlern. |
| `"auth"` | `providers`, `auth` | 0 `login` | [Direkte Offline-Anmeldungen und vertrauenswürdige lokale Identitäten](#authentication). |
| `"permissions"` | `providers` | 0 `check` | Rechteprüfungen. |
| `"view"` | `providers` | 0 `chunk`, 1 `entity` | Individuelle Darstellung von Blöcken und Verkleidungen durch spielerspezifische Daten. |
| `"feature"` | `feature_types` | 0 `place` | Eigener Feature-Typ des Plugins für Features aus Datenpaketen. Siehe [Feature-Typen](worldgen.md#feature-types). |

Die [Provider-Referenz](api/providers.md) beschreibt das Byteformat der Ein- und Ausgabe jeder Operation.

Derzeit weitergeleitet: `"auth"`, `"block_rules"`, `"combat"`, `"feature"`, `"fluid_rules"`, `"loot"`, `"mob_ai"`, `"pathfinding"`, `"permissions"`, `"physics"`, `"recipes"`, `"spawning"`, `"trades"`, `"worldgen"`. Die Registrierung für einen anderen Provider ergibt `unsupported`. Ein Plugin mit einem entsprechenden `@override` wird daher nicht geladen. Für die aufgeführten Provider ruft der Host alle Operationen auf. Eine Registrierung für `"worldgen"` ohne `stages:` umfasst nur den Schritt `terrain`.

Registriere `spawning` für eine Mob-Kategorie mit Namensraum wie `minecraft:monster`, um `natural` zu nutzen. Für `minecraft:phantom`, `minecraft:patrol`, `minecraft:cat`, `minecraft:zombie_siege` oder `minecraft:wandering_trader` verwendest du `special`. Beide Operationen liefern eine binäre NBT-Liste (leer zum Unterdrücken des Spawnens) oder das Byte `0` für Vanilla. Mit `provider_claim_ops` aktivierst du `caps` für eine Kategorie und überschreibst ihr globales, regionales oder lokales Limit. Registriere `minecraft:spawner` oder `minecraft:trial_spawner`, um einen fälligen Zyklus oder Versuch weiterzureichen, zu überspringen oder die SpawnData zu ersetzen. Die Chunk-Generierung bleibt davon ausgenommen.

Registriere `minecraft:spawner_minecart` separat für `spawner_minecart` (Operation 6, API 1.126). Der Server fragt einmal vor den `SpawnCount` Versuchen eines fälligen Zyklus. Mit `cart` lassen sich selbst zwei Loren im selben Block während des Aufrufs unterscheiden. Das Handle gewährt keinen Zugriff auf die Entität. Speichere es nicht. `world` bezeichnet die Dimension und `pos` den Block, in dem sich die Lore befindet. Byte `0` übernimmt `spawn_data`, Byte `1` überspringt alle Versuche, ohne die Wartezeit zurückzusetzen. Ein neues SpawnData-Compound gilt nur für diesen Zyklus. Bei einer fehlerhaften Antwort, einem unbekannten Entitätstyp oder dem Spielertyp bleiben die ursprünglichen Daten in Kraft.

Registriere `minecraft:raid` für `raid_wave`. Der Server ruft die Operation einmal auf, nachdem er den Block für die Welle gewählt hat und bevor er die Zusammensetzung auswürfelt. Beim Weiterreichen erhältst du die Vanilla-Markierung und keine ausgewürfelten Mobs. Beim Überspringen rückt der Überfall um eine Welle vor. Der übliche Countdown bleibt erhalten. Der Server prüft die vollständige Ersatzwelle einschließlich der automatisch hinzugefügten Reiter und Reittiere gegen die Vanilla-Höchstwerte für Typ, Schwierigkeitsgrad, Welle und Bonusstatus. Die Positionen bleiben innerhalb des gewählten Blocks auf Vanilla-Höhe. Der Host verwaltet weiterhin den Zustand des Überfalls, die Bossleiste, das Omen, die Hauptleute, die Zuordnung der Angreifer und den Wellenzähler.

Bei einer ersetzten Patrouille übernimmt der erste akzeptierte Plünderer die Führung. Der Server richtet die Plünderer wie bei Vanilla-Patrouillen ein. Für jeden akzeptierten fahrenden Händler bestimmt er einen Heimatort, sucht Plätze für seine beiden angeleinten Lamas und setzt die Spawnwahrscheinlichkeit des Händlers zurück.

Der Provider `"physics"` ruft `move` während der Eigenbewegung eines registrierten servergesteuerten Mobs vor der Kollisionsprüfung auf. Registriere einen konkreten Vanilla-Mob-Typ. Die Wrapper laufen nach Priorität und dann in Ladereihenfolge, anschließend folgt der vorrangige Ersatz. Der schreibgeschützte Aufruf erhält den aktuellen Schnappschuss des Mobs und die gewünschte Verschiebung. Gib einen endlichen Vektor mit höchstens 10 Blöcken pro Achse zurück oder reiche die ursprüngliche Bewegung unverändert weiter. Bei ungültigen Antworten gilt Vanilla. Kollisionen, Fallschaden, Blockeffekte und die Bewegung von Spielern, Fahrzeugen und Projektilen bleiben unverändert.

## Beute {#loot}

Provider 8, Operation 0 (`roll`), läuft, nachdem der Server eine registrierte Beutetabelle ausgewürfelt hat. Registriere eine einzelne Tabelle mit ihrer vollständigen ID, etwa `minecraft:gameplay/piglin_bartering` oder `minecraft:entities/blaze`. Die Wrapper laufen nach absteigender Priorität und bei Gleichstand in Ladereihenfolge. Anschließend folgt der vorrangige Ersatz.

Die ursprüngliche Vanilla-Auswahl steht bereits vor dem Aufruf fest und ändert sich durch die Registrierung nicht. Reiche den Aufruf einmal mit der ursprünglichen Eingabe weiter. Mit `provider_call_next` erreichst du die nächste Schicht oder Vanilla. Mit `provider_call_vanilla` erhältst du die bereits ausgewürfelten Gegenstandsstapel.

Nach `import calcite.loot_roll.{LootRoll}` verwendest du `try LootRoll.read(op, input)` in einem `@override`-Handler oder `try LootRoll.from_input(input)` für den gesamten Puffer aus `invocation_input`. In der Momentaufnahme sind das gespeicherte Werkzeug `tool` und jede Entitätsrolle optional. So kann `attacking_player` fehlen, und auch das zugehörige Profil `player` ist optional. Unbekannte Felder werden ignoriert. Eine falsche Operation, fehlerhafte Felder oder zusätzliche Bytes am Ende führen zu `bad_layout`. Reiche die ursprünglichen Bytes unverändert weiter.

Die Eingabe beginnt mit der Operations-ID als `u32` in Little-Endian-Reihenfolge. Darauf folgt ein unbenanntes NBT-Compound. Nicht vorhandene Felder entfallen.

| Feld | Typ | Bedeutung |
| --- | --- | --- |
| `table` | string | ID der Beutetabelle. |
| `seed` | long | Eigener Startwert der Ziehung oder 0, wenn sie die Zufallsfolge der Tabelle oder den Zufallsgenerator der Welt nutzt. |
| `world` | long | Handle der Welt. |
| `luck` | float | Glückswert der Ziehung. |
| `origin` | Liste mit drei double-Werten | Ort der Ziehung. |
| `tool` | compound | Werkzeug als gespeicherter Gegenstandsstapel. |
| `state` | int | ID des Blockzustands, wie sie `block_get` liefert. |
| `damage_type` | string | Todesursache der Entität, etwa `minecraft:player_attack`. |
| `this`, `attacker`, `direct_attacker`, `attacking_player`, `interacting_entity`, `target_entity` | compound | Beteiligte Entitäten unter ihren Vanilla-Bezeichnungen. |

Jede Entität hat eine Zeichenkette `type` und, sofern bekannt, eine Position `pos` (drei double-Werte) sowie ihr Handle `entity` als long-Wert. Bei Spielern kommen das Spieler-Handle `player` als long-Wert und die Zeichenketten `uuid` und `name` hinzu. Stirbt ein Mob, bezeichnet `this` den Mob und `attacking_player` den Spieler, dem der Tod zugerechnet wird.

Gib eine unbenannte NBT-Liste gespeicherter Gegenstandsstapel zurück (`id`, `count`, `components`). Bei einer leeren Liste fällt keine Beute an. Der Server verwendet die Vanilla-Stapel, wenn der Aufruf fehlschlägt, ein Stapel unlesbar ist oder die zulässige Stapelgröße des Gegenstands überschreitet oder die Liste mehr als 1024 Stapel enthält. Der Aufruf darf die Welt nicht ändern. Alle verfügbaren Informationen zur Ziehung stehen in der Eingabe. Über die Handles kannst du Entitäten und Spieler aus Ereignissen zuordnen oder sie für spätere Aufrufe speichern. Die Funktion `random_u64` verwendet einen eigenen Zufallsstrom des Plugins.

Der Server fragt den Provider beim Tod von Mobs und Spielern, bei der Zerstörung von Rüstungsständern, beim Tausch mit Piglins, Angeln, Scheren, Bürsten, Beerenpflücken, Kürbisschnitzen und Pflügen ab. Weitere Fälle sind Geschenke und zurückgelassene Gegenstände von Mobs, Mob-Ausrüstung, Prüfungs-Spawner, Tresore, Fortschrittsbelohnungen und `/loot` mit einer benannten Tabelle.

In den folgenden Fällen entfällt die Abfrage.

- Beute aus Blöcken, einschließlich `/loot mine`. Ändere diese Beute über `drops` im Ereignis `block_break`.
- Truhen, andere Behälter und Fahrzeuge mit Truhen.
- Gegenstände, die ein Werfer beim Einsatz eines Gegenstands auf einen Block erhält, etwa beim Scheren eines Bienenstocks.
- Tabellen innerhalb anderer Tabellen. Registriere die äußere Tabelle.
- Direkt eingebettete Tabellen und der im Tresor angezeigte Gegenstand.
- Ziehungen und Tötungen durch eigene Aufrufe einer [Live-Instanz](live-instance.md).

Mit [`loot_table_add`](registries.md#loot-tables) kannst du Tabellen Pools hinzufügen, auch den hier genannten.

Die Registrierung von Vanilla-Tabellen unter `blocks/`, `chests/`, `barrels/`, `dispensers/` oder `pots/` ergibt `unsupported`. Ausnahmen sind die Tresorbelohnungen `minecraft:chests/trial_chambers/reward` und `minecraft:chests/trial_chambers/reward_ominous`. Der Server kann nicht erkennen, wo ein Datenpaket seine eigenen Tabellen auswertet. Eine solche Registrierung wird daher auch geladen, wenn der Server die Tabelle nie abfragt.

## Rezepte {#recipes}

Provider 9, Operation 0 (`match`), läuft, wenn der Server das Rezept sucht, das zu bestimmten Gegenständen passt. Registriere einen Rezepttyp: `minecraft:crafting`, `minecraft:smithing`, `minecraft:smelting`, `minecraft:blasting`, `minecraft:smoking` oder `minecraft:campfire_cooking`. Jeder andere Typ ergibt `unsupported`. Die Wrapper laufen nach absteigender Priorität und bei Gleichstand in Ladereihenfolge. Anschließend folgt der vorrangige Ersatz.

Der Server sucht das passende Vanilla-Rezept, bevor er fragt. Reiche den Aufruf einmal mit der ursprünglichen Eingabe weiter. Mit `provider_call_next` erreichst du die nächste Schicht oder Vanilla. Mit `provider_call_vanilla` erhältst du das bereits gefundene Rezept.

Die Eingabe beginnt mit der Operations-ID als `u32` in Little-Endian-Reihenfolge. Darauf folgt ein unbenanntes NBT-Compound.

| Feld | Typ | Bedeutung |
| --- | --- | --- |
| `type` | string | Der Rezepttyp. |
| `world` | string | Die ID der Welt, in der es geschieht, etwa `minecraft:the_nether`. |
| `inputs` | Liste von Compounds | Ein gespeicherter Gegenstandsstapel für jeden Platz, immer mit der Anzahl 1, oder ein leeres Compound für einen leeren Platz. Beim Schmieden sind es die Vorlage, das Grundteil und der Zusatz. Beim Kochen ist es ein Gegenstand. |
| `width`, `height` | int | Nur beim Handwerk: die Größe des Felds ohne leere Reihen und Spalten am Rand. |
| `crafter` | byte | Nur beim Handwerk: 1, wenn ein Crafter fragt. |

Gib keine Bytes zurück, wenn kein Rezept passt. Andernfalls gib ein unbenanntes NBT-Compound zurück.

| Feld | Typ | Bedeutung |
| --- | --- | --- |
| `recipe` | string | Die ID eines Rezepts, das es gibt und das diesen Typ hat. |
| `result` | compound | Optional. Der Gegenstandsstapel, der entsteht, mit beliebigen Komponenten. Fehlt er, gilt, was das Rezept selbst aus diesen Gegenständen macht. |
| `remaining` | Liste von Compounds | Optional, nur beim Handwerk: was auf jedem Platz übrig bleibt, in der Reihenfolge von `inputs`, oder ein leeres Compound für nichts. Fehlt das Feld, hinterlässt jeder Gegenstand dasselbe wie in Vanilla. |

Antworte allein anhand der Eingabe. Der Server behält eine Antwort für jede Welt, bis sich die Rezepte oder die Registrierungen ändern, und er sagt nicht, wer herstellt. Ein Ofen oder Lagerfeuer fragt nach 20 Ticks erneut.

Ein mit `recipe_add` hinzugefügtes Rezept, bei dem `calcite:by_claim` auf true steht, passt nur dort, wo eine Registrierung es nennt.

Stürzt ein Aufruf ab, überschreitet er die Zeit, liefert er einen Fehler oder eine unlesbare Antwort, steht das im Log, und das passende Vanilla-Rezept gilt. Ein Rezept mit `calcite:by_claim` passt dann nicht. Ändern sich die Gegenstände das nächste Mal, fragt der Server erneut.

`recipe_match` und Beutetabellen, die einen Gegenstand schmelzen, fragen nicht.

## Handel {#trades}

Provider 10, Operation 0 (`offers`), läuft nur, wenn der Server neue Angebote auswählt. Registriere `minecraft:villager` oder `minecraft:wandering_trader`. Die Wrapper laufen nach absteigender Priorität und bei Gleichstand in Ladereihenfolge. Anschließend folgt der vorrangige Ersatz. Reiche die ursprüngliche Eingabe einmal weiter. Mit `provider_call_next` erreichst du die nächste Schicht oder Vanilla. Mit `provider_call_vanilla` erhältst du dieselben Vanilla-Angebote ohne erneute Ziehung.

Nach der Operations-ID als `u32` in Little-Endian-Reihenfolge folgt ein unbenannt übertragenes NBT-Compound mit den Zeichenketten `trader` und `profession` sowie dem Ganzzahlfeld `level`. Fahrende Händler verwenden `minecraft:none` und Stufe 1. Gib eine unbenannte NBT-Liste mit den gespeicherten Angebots-Compounds zurück. Sie enthalten `buy`, `sell`, optional `buyB` sowie die gespeicherten Felder für Preis, Vorrat und Erfahrungspunkte. Eine leere Liste unterdrückt diese Angebote. Bei einem Fehler oder einer ungültigen Liste verwendet der Server die Vanilla-Angebote. Der Server verwaltet weiterhin Nachschub, Preise, Zahlungen und Erfahrungspunkte.

Übergebe in einem `@override` die Werte `op` und `input` an `TradeDraw.read`. Für einen direkten Aufruf erwartet `TradeDraw.from_input` die Daten einschließlich der Operations-ID. Diese Funktion ergänzt die Antwort von `call_next` für einen Bibliothekar der Stufe 2 um ein Buch.

```calx
import calcite.{AbiError}
import calcite.trade_offers.{TradeDraw, TradeItem, TradeOffer, read_offers, write_offers}

fn add_book(op: u32, input: List<u8>, delegated: List<u8>) -> List<u8> ! AbiError {
    let draw = try TradeDraw.read(op, input)
    if draw.profession != "minecraft:librarian" or draw.level != 2 { return delegated.copy() }
    var offers = try read_offers(delegated)
    var book = TradeOffer.new(TradeItem.new("minecraft:emerald"), TradeItem.new("minecraft:book"))
    book.buy_b = some(TradeItem.new("minecraft:leather", 2))
    book.xp = 3
    offers.push(book)
    return try write_offers(offers)
}
```

`read_offers` liefert unabhängige Kopien in der Reihenfolge der Ziehung. Die Anzahl pro `TradeItem` liegt zwischen 1 und 99. Bei der Bezahlung müssen die angegebenen Komponenten genau übereinstimmen. Nur beim Ergebnis lässt sich eine Komponente mit einem leeren Verbund unter einem Schlüssel mit dem Präfix `!` entfernen. `write_offers` prüft die gespeicherten Zahlen und begrenzt sowohl die kodierte Größe als auch den angerechneten Speicherbedarf auf je 1 MiB. Der Server prüft die Namen der Gegenstände und Komponenten und berechnet den Preis für den Kunden.

Hier zahlt der Kunde vier Smaragde für einen Kompass mit eigenem Namen und Verzauberungsschimmer.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.trade_offers.{TradeCosts, TradeItem, TradeOffer}

pub fn custom_trade(ctx: RegionCtx) -> TradeOffer ! AbiError {
    var compass: ItemEdit = try new_item("minecraft:compass")
    try compass.named("North Star")
    try compass.glint(true)
    let emeralds = try new_item("minecraft:emerald", 4)
    var costs = TradeCosts.new()
    try costs.add(try TradeItem.cost(ctx, emeralds))
    return try costs.offer(try TradeItem.result(ctx, compass))
}
```

Bei der Zahlung muss jede ausdrücklich gesetzte Komponente übereinstimmen, auch wenn ihr Wert dem Standardwert des Gegenstands entspricht. Mit `reset` nimmst du diese Komponente aus den Zahlungsbedingungen heraus. Mit `item.edit(ctx)` wandelst du die Zahlung oder das Ergebnis wieder in ein `ItemEdit` um. Bei einer Zahlung über der Stapelgrenze schlägt das fehl. Eine Zahlung darf keine Komponenten entfernen. Rufe nach `remove_data` auch `reset("custom_data")` auf. Die Umwandlung lehnt `calcite:inactive_enchantments` auf der obersten Ebene und zusätzliche gespeicherte Felder ab.

`TradeCosts.new()` beginnt mit einer leeren Liste. `offer.costs()` übernimmt die Zahlungen eines Angebots. `add` hängt eine Zahlung an und `replace` ersetzt die Liste. `items()` liefert eine Kopie in derselben Reihenfolge. `remove(0)` entfernt die erste Zahlung und gibt sie zurück. `costs.offer(sell)` und `offer.with_costs(costs)` benötigen eine oder zwei Zahlungen.

`offer.adjust_item(ctx, item)` kopiert einen gültigen Stapel und ändert nur die Anzahl. Dafür gelten die gespeicherten Konditionen des Angebots und die Obergrenze dieses Stapels. Vorrat und Kundendaten bleiben unverändert. Der Aufruf nutzt `trade_price` ab API 1.140.

`offer.adjusted_buy(ctx)` liefert die erste Zahlung mit dem gespeicherten Auf- oder Abschlag. `offer.villager_buy(ctx, 10, some(0))` rechnet für einen Kunden mit Ruf 10 und Held des Dorfes I. Ohne Effekt entfällt das letzte Argument. Beide liefern eine Kopie unter Berücksichtigung von Nachfrage und Stapelgrenze. Die zweite Zahlung bleibt gleich. Sie prüfen keinen Vorrat und öffnen kein Menü. Beide rufen `trade_price` mit einem Angebot auf.

Mit `offer.keep_special_price = true` bleibt `special_price` bei Kundenwechsel und Auffüllung erhalten. Ruf und Held des Dorfes bewirken dann weder Aufschläge noch Rabatte. Die Nachfrage kann den Preis weiterhin ändern. Mit einem Multiplikator von null entfällt auch das.

Bevor du dich auf `keep_special_price` oder `trade_price` verlässt, prüfe, ob `ctx.abi_version()` mindestens `0x1008c` (API `1.140`) zurückgibt. Ältere Server akzeptieren eine `api_version` mit derselben Hauptversion. Sie verwerfen das Flag schon beim Ziehen des Angebots. Dadurch kann der nächste Kunde den Sonderpreis unbemerkt ändern. Auch Vanilla ignoriert das Flag.

Für eine Preisabfrage in einer Region übergibst du den `i64`-Wert von `weighted()` direkt an `villager_buy`. Dieses Beispiel geht davon aus, dass der Kunde den Effekt „Held des Dorfes“ nicht hat. Gibt es keinen Dorfklatsch oder keinen Eintrag für den Kunden, ist der Ruf null. Lesefehler werden weitergegeben.

```calx
import calcite.{AbiError, Entity, RegionCtx, STATUS_UNSUPPORTED, Uuid}
import calcite.gossip.{VillagerGossip}
import calcite.trade_offers.{TradeItem, TradeOffer}

pub fn customer_quote(ctx: RegionCtx, villager: Entity, customer: Uuid, offer: TradeOffer) -> TradeItem ! AbiError {
    if (try ctx.abi_version()) < 0x1008c { fail AbiError { code: STATUS_UNSUPPORTED } }
    var reputation: i64 = 0
    if let saved = try VillagerGossip.read(ctx, villager) {
        if let points = saved.by_target.get(customer) { reputation = points.weighted() }
    }
    return try offer.villager_buy(ctx, reputation)
}
```

Weitere Informationen findest du in der Referenz zu [Provider-Funktionen](api/provider.md) und [Providern](api/providers.md).
