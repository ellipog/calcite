---
title: Daten und Konfiguration
description: Daten mit @save und @session speichern und die Konfiguration aus config.toml lesen.
---

# Daten und Konfiguration

Der Host verwaltet die Daten deines Plugins als NBT-Datensätze. Jeder Datensatz gehört zu einem Spieler, einer Entität, einem Chunk, einer Welt oder der globalen Instanz des Plugins. Wechselt der Besitzer die Region, folgt ihm der Datensatz. Dauerhafte Datensätze schreibt der Host beim Speichern der Welt neben deren Ordner auf die Festplatte. Außer in einer [Live-Instanz](live-instance.md) behält ein natives Plugin zwischen Aufrufen keinen eigenen Zustand. Lege deshalb alles, was sich dein Plugin merken soll, in diesen Datensätzen ab. Die Einstellungen stehen in `plugins/<id>/config.toml`. Der Host liest die Datei ein, das Plugin ergänzt seine Standardwerte.

## Beispiel {#example}

Beim Beitritt sieht jeder Spieler in der Begrüßung, wie oft er den Server schon besucht hat. Der Begrüßungstext stammt aus der Konfiguration.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{Owner, config, on, plugin, save}
import calcite.kit.{Event, Text, tell}

@plugin(id: "visits", name: "Visits", version: "0.1.0")
pub struct Visits {
    config: Config
    tally: Tally
    join: Join
}

@config
pub struct Config {
    /// Shown before the number of visits.
    pub greeting: String = "Welcome back"
}

@save(per: Owner.Player)
pub struct Tally {
    pub visits: i64 = 0
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    var tally = try Tally.of(ctx, player)
    tally.visits += 1
    try tally.put(ctx, player)
    let cfg = try Config.get(ctx)
    try tell(ctx, player, Text.plain("{cfg.greeting}, visit {tally.visits}"))
}
```

Das Plugin fordert `events` und `persistence` in `plugin.toml` an. Beide Berechtigungen erhält es auf Anfrage. Beim ersten Start legt der Host `plugins/visits/config.toml` mit folgendem Standardwert an.

```toml
# Shown before the number of visits.
greeting = "Welcome back"
```

## Besitzer und Lebensdauer {#owners-and-lifetimes}

Ein Datensatz ist durch seinen Besitzer, seine Lebensdauer und seinen Namen eindeutig bestimmt. Den Besitzer gibst du mit einem Wert vom Typ `DataOwner` und einem Schlüssel an.

| Besitzer | Schlüssel | Zuordnung |
| --- | --- | --- |
| `global` | 0 | Zum Plugin selbst. |
| `player` | Spieler-Handle | Über die UUID des Spielers. So ist der Datensatz beim nächsten Beitritt wieder verfügbar. |
| `entity` | Entitäts-Handle | Über die UUID der Entität. |
| `chunk` | Chunk-Handle | Über Welt und Position des Chunks. Beim Teilen und Zusammenführen von Regionen folgt der Datensatz dem Chunk. |
| `world` | Welt-Handle | Über den Namen der Welt. |

Als Schlüssel für `entity` kannst du das Handle einer Entität aus einer beliebigen Welt verwenden, auch wenn du sie erst im selben Aufruf erzeugt hast. Die Entität eines Spielers zählt als der Spieler selbst, ein Körperteil eines Enderdrachen als der ganze Drache. Wird eine Entität getötet, verschwindet sie dauerhaft oder verwirft der Server sie, löscht er ihre gespeicherten Datensätze auch dann, wenn das Plugin gerade nicht geladen ist. Nimmt die Welt eine im Aufruf erzeugte Entität nicht auf, löscht der Server deren Datensätze nach 30 Sekunden. Beim Entladen mit dem Chunk oder beim Dimensionswechsel bleiben sie erhalten. Landet ein Papagei auf der Schulter eines Spielers, verwirft der Server die Entität und löscht damit ihre Datensätze. Als Schlüssel für einen Chunk verwendest du ein Handle aus [`chunk_at`](worlds-and-blocks.md#chunks) oder einem Chunk-Ereignis.

Die Lebensdauer legst du mit einem Wert vom Typ `Lifetime` fest.

| Lebensdauer | Wie lange bleibt der Datensatz erhalten? |
| --- | --- |
| `saved` | Bis du ihn löschst. Der Host schreibt ihn bei jedem automatischen Speichern und beim Herunterfahren neben den Weltordner. Das Rettungsjournal sorgt dafür, dass Datensatz und Welt auch nach einem Absturz denselben Stand haben. |
| `session` | Im Arbeitsspeicher, bis der Spieler sich abmeldet, die Entität verschwindet oder entladen wird, der Chunk oder die Welt entladen wird oder der Server stoppt. Bei einem Neustart im laufenden Betrieb bleibt der Datensatz erhalten. Ist die zugehörige Entität oder der Chunk noch nicht geladen, löscht der Host den Datensatz nach 30 Sekunden, falls sich daran nichts geändert hat. |

Dauerhafte Datensätze liegen in `plugins-data/<id>/` neben dem Weltordner. Die Dateien im Weltordner selbst bleiben dadurch im ursprünglichen Vanilla-Format.

## Wann Änderungen sichtbar werden {#when-writes-are-seen}

Im selben Aufruf kannst du deine Änderungen sofort lesen. Auch spätere Aufrufe in derselben Region sehen sie für den Rest des Ticks. Vor der Barriere sind Änderungen nur in zwei Fällen regionsübergreifend sichtbar. Schreibst du in einem Aufruf für einen Spieler dessen Sitzungsdatensatz, folgt dieser dem Spieler-Handle. Dauerhafte Datensätze eines Spielers bleiben von einem seiner Befehle zum nächsten sichtbar. An der Barriere am Ende des Ticks übernimmt der Host die Änderungen der Regionen in aufsteigender Reihenfolge ihrer IDs. Danach sehen alle Regionen und die globale Instanz die Änderungen. Derzeit behandelt der Server die ganze Welt als eine einzige Region. Änderungen der globalen Instanz gelten, sobald ihr Aufruf zurückkehrt. Schlägt ein Aufruf fehl, verwirft der Host dessen Änderungen.

## Datensätze mit @save und @session {#records-with-save-and-session}

Mit `@save(per: Owner.Player)` vor einer Struktur legst du für jeden Besitzer einen dauerhaften Datensatz an. Mit `@session` erhältst du einen Sitzungsdatensatz. Für `per` kannst du `Owner.Global`, `Owner.Player`, `Owner.Entity`, `Owner.Chunk` oder `Owner.World` wählen. Jedes Feld braucht einen Standardwert, weil du beim Lesen eines noch nicht vorhandenen Datensatzes eine mit Standardwerten gefüllte Struktur erhältst.

Die Struktur erhält drei Methoden. Bei `Owner.Global` entfällt der Parameter für den Besitzer.

| Methode | Funktion |
| --- | --- |
| `of(ctx, owner)` | Gibt den Datensatz zurück. Fehlt er, erhältst du die Standardwerte. |
| `put(ctx, owner)` | Speichert den Datensatz. |
| `clear(ctx, owner)` | Löscht den Datensatz. |

Die Methoden rufen die SDK-Funktionen `load`, `save` und `forget` auf. Diese akzeptieren jeden Typ, der `Stored` implementiert, und einen Wert vom Typ `Per`, etwa `load<RegionCtx, Tally>(ctx, Per.Player(player))`. Der Datensatz trägt den Namen seines Typs. Benennst du die Struktur um, beginnst du also mit einem neuen Datensatz.

Wenn du Felder änderst, erhöhe `version`, etwa mit `@save(per: Owner.Player, version: 2, migrator: "upgrade")`. Vor dem Lesen eines älteren Datensatzes übergibt ihn der Host an die mit `@migrate` markierte Funktion `upgrade(from: i32, m: mut LinkedMap<String, Tag>) ! String`. Mit `@was("old")` kannst du ein umbenanntes Feld weiterhin unter seinem alten Namen einlesen. Ist die gespeicherte Version neuer als die vom Plugin unterstützte, lässt sich der Datensatz nicht lesen. `of` protokolliert den Grund und schlägt mit `bad_layout` fehl.

## Persistente Daten nach Schlüssel {#persistent-data-by-key}

Wenn die Schlüssel erst zur Laufzeit feststehen, nutze `calcite.persistent_data`. `PersistentData.new()` erzeugt einen leeren Container. `load(ctx, per)` und `save(ctx, per)` verwenden pro Plugin und Besitzer einen eigenen gespeicherten Datensatz, getrennt von `@save`. Übergib ein `Per` aus `calcite.kit`. Dafür brauchst du `persistence`. Ein Datensatz darf höchstens 1 MiB groß sein. In der globalen Instanz funktionieren `load_player` und `save_player` per UUID auch für Spieler, die offline sind.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.kit.{Per}
import calcite.persistent_data.{PersistentData}

pub fn mark_rank(ctx: RegionCtx, player: Player, item: mut ItemEdit) ! AbiError {
    let profile = try PersistentData.load(ctx, Per.Player(player))
    let rank = try profile.get_or("craft/rank", 0i32)
    var data = try PersistentData.from_item(ctx, item)
    try data.set("made_at_rank", rank)
    try data.write_item(ctx, mut item)
}
```

Verwende Pfade wie `craft/rank` mit ASCII-Kleinbuchstaben, Ziffern, `_`, `-`, `.` oder `/`. Bei Gegenständen ersetzt `write_item` die gültigen Pfade im Namensraum deines Plugins in `custom_data`. Andere Schlüssel bleiben erhalten. Schlüssel, die dein Plugin nach `from_item` am Gegenstand gesetzt hat, auch mit `put_data`, werden entfernt. Erstelle zuerst den [bearbeiteten Gegenstand](inventories.md), bevor du ihn in einen Slot schreibst. Clients können diese Daten sehen. Bewahre maßgebliche Werte auf dem Server auf.

`set` und `get<T>` verwenden `Nbt`, auch für Listen und verschachtelte Container. Nutze `set_string` und `get_string` für Zeichenketten, `set_tag` und `tag` für Arrays und andere rohe Tags. `keys()` liefert eine Momentaufnahme. `has` prüft, ob der Pfad existiert, und `has_type` prüft den gespeicherten `DataKind`. Fehlt der Pfad, erhältst du `none` oder den an `get_or` übergebenen Ersatzwert. Ein falscher Typ, selbst eine andere Ganzzahlbreite, ergibt `bad_layout`. In einem `@nbt`-Datensatz wird eine kleinere Ganzzahl wie überall sonst erweitert.

`copy_to(mut target, false)` behält vorhandene Werte bei. Mit `true` werden übereinstimmende Schlüssel überschrieben. `bytes()` kodiert ein einzelnes unbenanntes NBT-Compound mit relativen Pfaden. `read_bytes(bytes)` ersetzt den Inhalt. `read_bytes(bytes, false)` führt die Daten zusammen und übernimmt bei Konflikten die eingelesenen Werte. Die Grenzen liegen bei 64 verschachtelten Containern und jeweils 2 MiB für die Kodierung und den angerechneten Speicher. Bei einem fehlgeschlagenen Import bleibt der Inhalt unverändert.

### Daten einer eigenen Blockentität {#data-on-a-custom-block-entity}

Verwende `BlockIdentity` für einen Typ, den dein Plugin registriert hat. Rufe beim Platzieren `initialize` mit einer neuen positiven Seriennummer auf. In einem späteren Regionsaufruf prüft `load_data(ctx, serial)` Typ, Welt, Position und Seriennummer. Gibt es noch keinen Eintrag, erhältst du ein leeres `PersistentData`.

`save_data` benötigt `world_write` und ersetzt den gesamten Eintrag, sobald der Aufruf erfolgreich war. Bis dahin liefert `load_data` den alten. Lade ihn also einmal, ändere ihn und speichere ihn. Bei mehreren Speicherungen in einem Aufruf gilt die letzte. Mit `remove` oder `clear` entfernst du Schlüssel. Die gesamte Blockentität darf höchstens 1 MiB groß sein, sonst scheitert das Speichern mit `budget_exceeded`. Ein Block, der an die Stelle dieses Blocks tritt, beginnt mit einem leeren Eintrag. Ein unlesbarer Eintrag scheitert mit `bad_layout`. Speichere ein leeres `PersistentData`, um ihn zurückzusetzen.

Die Synchronisierung ist standardmäßig aktiv. Registriere den Typ mit `sync:0b`, damit der Eintrag bei regulären Aktualisierungen an Clients nicht mitgesendet wird. Befehle und Sicherungen können die Daten kopieren. Bewahre Geheimnisse gesondert auf und prüfe den Besitz unabhängig davon.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.block_instances.{BlockIdentity}

pub fn set_enabled(ctx: RegionCtx, machine: BlockIdentity, serial: i64, enabled: bool) ! AbiError {
    var data = try machine.load_data(ctx, serial)
    if enabled { try data.set("enabled", true) } else { try data.remove("enabled") }
    try machine.save_data(ctx, serial, data)
}
```

## Aufrufe für den Datenzugriff {#data-calls}

Diese Aufrufe stehen dir in Regionen und in der globalen Instanz zur Verfügung. Du brauchst dafür `persistence`.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `data_read(owner, key, lifetime, name)` | Gibt den Datensatz als NBT-Compound zurück. Fehlt er, erhältst du eine leere Bytefolge. | `bad_argument` bei unbekanntem Besitzertyp oder einem Schlüssel ungleich 0 für `global`. `bad_handle`, wenn der Handle-Typ nicht zum Besitzer passt. `stale_handle`, wenn der Server den Spieler, die Entität, den Chunk oder die Welt nicht kennt. |
| `data_write(owner, key, lifetime, name, nbt)` | Speichert den Datensatz. | Wie bei `data_read`. Zusätzlich `bad_argument` bei leerem oder über 256 Bytes langem Namen, einem Datensatz über 1 MiB oder unbekannter Lebensdauer. `bad_layout`, wenn `nbt` nicht genau ein NBT-Compound enthält, wenn beim erneuten Kodieren ein Schlüssel oder eine Zeichenkette länger als 65.535 Bytes oder der Datensatz größer als 1 MiB wäre oder wenn ein dauerhafter Datensatz zum Speichern zu tief verschachtelt ist. `io_error`, wenn die Speicherdatei des Besitzers existiert, sich aber nicht lesen lässt. |
| `data_remove(owner, key, lifetime, name)` | Löscht den Datensatz. | Wie bei `data_read`. Zusätzlich `bad_argument` bei unbekannter Lebensdauer. `io_error` wie bei `data_write`. Fehlt der Datensatz, erhältst du in der globalen Instanz `not_found`. In einer Region gilt das Löschen trotzdem als erfolgreich. |

Nur von der globalen Instanz aus kannst du mit `player_data_read(uuid, name)` und `player_data_write(uuid, name, nbt)` über die UUID auf dauerhafte Spielerdaten zugreifen, auch wenn der Spieler offline ist. Es sind dieselben Datensätze wie bei `Owner.Player` mit `saved`. Es gelten dieselben Fehler wie bei `data_read` und `data_write`. Fehlt ein Datensatz, erhältst du beim Lesen eine leere Bytefolge. Schreibst du Daten für einen Spieler, der dem Server noch nie beigetreten ist, entstehen dadurch weder ein Profil noch eine Sitzung. Für Sitzungsdatensätze muss der Spieler online sein.

## Konfiguration {#config}

Setze `@config` vor eine Struktur, deren Felder jeweils eine Einstellung des Plugins samt Standardwert enthalten. Der `///`-Kommentar eines Felds steht in der Datei über dem zugehörigen Schlüssel. Zulässig sind `bool`, Ganzzahltypen, `f32`, `f64`, `String`, `List<String>` und `List<i64>`. Ein mit `@derived` markiertes Feld erscheint nicht in der Datei. Die Methode `derive(mut self)` der Struktur setzt es, nachdem die übrigen Felder eingelesen wurden.

Beim Laden ruft die Struktur `write_default_config` auf. Beim ersten Mal schreibt die Funktion die Standardwerte in `plugins/<id>/config.toml`. Später ergänzt sie nur fehlende Schlüssel und behält die Werte und Kommentare des Serverbetreibers bei. `Config.get(ctx)` gibt die Konfiguration für den aktuellen Tick zurück. Für fehlende Schlüssel gelten die Standardwerte. Hat ein Wert in der Datei den falschen Typ, protokolliert `get` den Grund und gibt für alle Felder die Standardwerte zurück. Eine Struktur, die `Configured` implementiert, kannst du auch mit der SDK-Funktion `config<C, T>(ctx)` einlesen.

Der Host liest die Datei beim Laden des Plugins und erneut, wenn er [im laufenden Betrieb eine neue Plugin-Version lädt](reloading.md). Er kann auch das separate Neuladen der Datei vorbereiten. Die Änderungen würden dann an der Barriere wirksam, damit alle Regionen und die globale Instanz während eines ganzen Ticks dieselbe Konfiguration sehen. Derzeit löst der Server diesen Vorgang aber noch nicht aus. Ohne erneutes Laden des Plugins gelten Änderungen an der Datei daher erst nach einem Serverneustart.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `config_read()` | Gibt den Text von `config.toml` für den aktuellen Tick zurück. In Regionen und in der globalen Instanz verfügbar. | |
| `config_write_default(toml)` | Legt die Konfigurationsdatei mit dem Inhalt von `toml` an oder ergänzt darin fehlende Schlüssel. Der Host schreibt die Datei, sobald das Plugin erfolgreich geladen wurde. `@config` ruft diese Funktion auf. Nur in der globalen Instanz während der Ladephase verfügbar. | `bad_argument`, wenn `toml` kein gültiges TOML ist. `io_error`, wenn sich die vorhandene Datei nicht lesen lässt. Schreibfehler protokolliert der Host. `wrong_phase` nach der Ladephase. |

## Konfigurationsabschnitte {#config-sections}

Mit `calcite.configuration` liest du verschachtelte Einstellungen oder Schlüssel, die erst zur Laufzeit bekannt sind. Für Pfade gelten die TOML-Regeln für Anführungszeichen. `quote` macht jeden Namen zu einem einzelnen Teil des Pfads, auch wenn er einen Punkt oder ein Anführungszeichen enthält. Nur bei einer fehlenden Einstellung gilt der Ersatzwert 3. Ein ungültiger Pfad, ein falscher Typ oder ein Wert außerhalb des Bereichs führt zu einem Fehler.

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{Section, quote}

fn home_limit(ctx: RegionCtx, world: String) -> i64 ! AbiError {
    let settings = try Section.read(ctx)
    match settings.get_int("worlds.{quote(world)}.homes", 1, 32) {
        ok(limit) => return limit ?? 3,
        err(e) => {
            try ctx.log(LOG_LEVEL_WARN, "config.toml: {e}")
            fail AbiError { code: STATUS_BAD_ARGUMENT }
        },
    }
}
```

`keys()` listet die Namen in einem Abschnitt auf, `paths()` die Pfade aller Schlüssel auf allen Ebenen. `set_defaults` und `add_default` legen Ersatzwerte fest. `is_set` ignoriert sie, `has` berücksichtigt sie. `section` gibt eine eigene Kopie zurück. `set` und `remove` ändern die Kopie im Speicher. `encode()` erzeugt geprüftes TOML ohne Kommentare oder Ersatzwerte. Beim Laden ergänzt `write_defaults` in `config.toml` die Werte des Abschnitts, die dort fehlen, einschließlich der Ersatzwerte.

Behalte einen `SectionPath` beim Neuladen und übergib `read` oder `defaults` die aktuellen Einstellungen. Beginne mit `SectionPath.root()` oder lies einen TOML-Pfad ein. `child` fügt einen einzelnen Schlüssel hinzu. Hier ist `north.east` also der Name einer Gruppe. Mit `parent` gehst du eine Ebene höher. `relative_to` liefert den Pfad relativ zu einem übergeordneten Abschnitt. `install` legt am Pfad eine Tabelle mit einer Kopie der ausdrücklich gesetzten Werte an und ersetzt dort jeden lokalen Wert, auch wenn er keine Tabelle ist. Die Vorgaben am Ziel und die Datei bleiben unverändert.

```calx
import calcite.configuration.{Section, SectionPath}

fn store_group(settings: mut Section, name: String, values: Section) -> String ! String {
    let groups = try SectionPath.parse("groups")
    let target = try groups.child(name)
    try target.install(mut settings, values)
    return target.path()
}
```

Ein `SectionPath` arbeitet auch direkt mit deinen Einstellungen. `section(settings, path)` sucht einen Abschnitt darunter und liefert sonst `none`. `create` legt einen mit einer Kopie der Werte eines anderen Abschnitts an oder mit `Section.new()` einen leeren. `set` und `remove` ändern darin eine Einstellung, und `at` liefert deren vollständigen Pfad für die übrigen Methoden von `settings`, etwa `get_int`, `set_typed` oder `add_default`. Der übergeordnete Abschnitt und alle anderen Pfade sehen jede Änderung sofort. Jeder dieser Aufrufe schlägt fehl, wenn der Pfad zu keinem Abschnitt mehr führt. Ersetzt `create` einen Abschnitt, führen ältere Pfade zum neuen.

```calx
import calcite.configuration.{SavedLocation, Section, SectionPath, quote}
import std.toml.{Toml}

fn add_arena(settings: mut Section, name: String, exit: SavedLocation) -> SectionPath ! String {
    let arena = try SectionPath.root().create(mut settings, "arenas.{quote(name)}", try Section.parse("players = 8"))
    try arena.set(mut settings, "open", Toml.Bool(true))
    let key = try arena.at(settings, "exit")
    try settings.set_typed(key, exit)
    return arena
}
```

Für Pfade mit einem anderen Trennzeichen, etwa `groups/north.east` aus einem Befehl, übernimmt `SectionPath.split(text, '/')` jeden Namen so, wie er dasteht. `join('/')` setzt sie wieder zusammen und schlägt fehl, wenn ein Name `/` enthält.

`get_bools` liest ein Array von Wahrheitswerten, `get_numbers` eines mit Ganz- oder Gleitkommazahlen. Schon ein einziger Wert vom falschen Typ lässt das Lesen scheitern. `fill_defaults` ergänzt fehlende Standardwerte auch in Tabellen. Bestehende Arrays bleiben unverändert. Für mehrere Ebenen rufst du `set_defaults` mit den Werten auf, die Vorrang haben, und danach `fill_defaults` mit den nächsten. `get_defaults()` gibt eine eigene Kopie der Standardwerte zurück, auch der durch Einstellungen verdeckten Werte.

Ein falscher Wert muss nicht gleich alle Einstellungen unbrauchbar machen. Lege die Standardwerte fest und rufe danach `drop_mistyped()` auf. Der Aufruf entfernt jede Einstellung, deren Typ vom Standardwert abweicht, sodass dieser gilt, und gibt zu jeder eine Meldung zurück. Eine Ganzzahl passt auch dann, wenn der Standardwert eine Gleitkommazahl ist. Ein Array muss Werte desselben Typs enthalten wie das Standardarray. `set_vector` und `set_location` schreiben Gleitkommazahlen. Gib ihre Standardwerte deshalb mit Dezimalpunkt an, etwa `y = 64.0`. [Einstellungen mit Typ](#typed-settings) werden nicht geprüft. Einstellungen ohne Standardwert bleiben erhalten, und die Datei ändert sich nicht. Ein Wert kann den richtigen Typ haben und trotzdem zu einem Fehler führen, etwa eine Zahl außerhalb des Bereichs. Entferne ihn dann mit `remove` und lies erneut, um den Standardwert zu erhalten.

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx}
import calcite.configuration.{Section}

fn checked_settings(ctx: RegionCtx, defaults: Section) -> Section ! AbiError {
    var settings = try Section.read(ctx)
    settings.set_defaults(defaults)
    for problem in settings.drop_mistyped() {
        try ctx.log(LOG_LEVEL_WARN, "config.toml: {problem}")
    }
    return settings
}
```

Bei gemischten Arrays wählt `array(path)` das gesamte Array aus der Datei, auch wenn es leer ist. Fehlt der Schlüssel oder hat der Wert den falschen Typ, wird das Standardarray verwendet. Fehlt auch dieses, erhältst du `none`. `array_or(path, fallback)` verwendet anstelle der konfigurierten Standardwerte die angegebene Liste. Ohne diese Angabe gilt `[]`. `is_array(path)` prüft die Standardwerte nur, wenn der Schlüssel in der Datei fehlt. Ungültige Pfade und Pfade durch Skalare führen weiterhin zu einem Fehler.

Dieses Beispiel behält Wellengrößen von 1 bis 64. Bei `waves.sizes = [4, "8", false, 0, 4]` liefert es `[4, 8, 4]`.

```calx
import calcite.configuration.{Section}

fn wave_sizes(settings: Section) -> List<i64> ! String {
    let values = try settings.array("waves.sizes") else return []
    return values.i64s().filter(|n| n >= 1 and n <= 64)
}
```

Die Methoden von `ConfigArray` überspringen unpassende Einträge, erhalten Reihenfolge und Duplikate und greifen danach nicht erneut auf Standardwerte zurück. `strings()` übernimmt Zeichenketten, Zahlen und Wahrheitswerte. `bools()` akzeptiert Wahrheitswerte und die exakten Zeichenketten `"true"` und `"false"`. `sections()` übernimmt nur Tabellen.

`i8s()`, `i16s()`, `i32s()` und `i64s()` prüfen bei Dezimaltext den Wertebereich, auch für Ziffern aus der Unicode-Ebene BMP. Beim Verkleinern einer Ganzzahl bleiben die niedrigen Bits erhalten. `i8s()` macht aus 128 den Wert −128 und überspringt `"128"`. Gleitkommazahlen werden in Richtung null gekürzt und auf die Bereichsgrenzen beschränkt. NaN ergibt null. Für 8 oder 16 Bit werden Gleitkommazahlen zuerst in `i32` umgewandelt. Die niedrigsten Bits bleiben erhalten. `f32s()` und `f64s()` akzeptieren Zahlen als Text, NaN und Unendlichkeiten. Prüfe bei Bedarf, ob die Werte endlich sind.

`utf16_units()` übernimmt Zeichenketten aus genau einer UTF-16-Codeeinheit und die niedrigsten 16 Bits von Zahlen nach der Umwandlung in `i32`. Das Ergebnis enthält `u16`-Werte. Bearbeite die unabhängige Liste `items` und schreibe sie mit `settings.set(path, Toml.Array(values.items))` in die Momentaufnahme zurück.

Lies mit `get_rgb` eine 24-Bit-Farbe als Ganzzahl. Für eine Tabelle mit `x`, `y` und `z` verlangt `get_block_pos` vorzeichenbehaftete 32-Bit-Ganzzahlen und `get_vector` akzeptiert endliche Zahlen. `get_location` verlangt außerdem einen Weltnamen in `world`. Die Winkel `yaw` und `pitch` werden in Grad angegeben und sind standardmäßig null. Vorgaben können einzelne Felder ergänzen. Fehlt die Einstellung, erhältst du `none`. Unvollständige Einstellungen und falsche Typen führen zu einem Fehler.

```toml
tint = 0x34abde
origin = { x = 2, y = 64, z = -8 }
offset = { x = -0.5, y = 1, z = 0 }
reward = '{id:"minecraft:emerald",count:3}'

[gates.'north.east']
world = "minecraft:overworld"
x = -2
y = 64.25
z = 0.5
yaw = 90
```

Speichere die vollständige Dimensions-ID in `world`. Die Suche braucht den exakten Namen. Verwende für die Oberwelt `minecraft:overworld`. Die Kurzform `overworld` wird nicht aufgelöst. Erfasse sie mit `NamedLocation.capture(ctx, at)` und suche bei Bedarf mit `resolve(ctx)` nach der geladenen Welt. Dabei wird keine Welt geladen. In derselben Momentaufnahme ersetzen `set_rgb`, `set_block_pos`, `set_vector` und `set_location` jeweils die ganze Einstellung im Speicher.

```calx
import calcite.configuration.{NamedLocation, Section, quote}

fn destination(settings: Section, name: String) -> NamedLocation? ! String {
    return try settings.get_location("gates.{quote(name)}")
}
```

`get_argb` liest eine Farbe mit vorangestellter Deckkraft. `0x80ff0000` ist also ein halbtransparentes Rot. `get_uuid` liest eine UUID mit oder ohne Bindestriche. `get_timestamp` liest Datum und Uhrzeit mit UTC-Offset, etwa `2027-01-05T18:00:00Z`, und liefert wie `now_millis` in `calcite.kit` die Millisekunden seit 1970. Ohne Offset gibt es einen Fehler. Zum Schreiben dienen `set_argb`, `set_uuid` und `set_timestamp`.

Sobald die Gegenstandsregistrierungen verfügbar sind, liest `settings.get_item(ctx, "reward")` einen vollständigen Stapel aus einer SNBT-Zeichenkette. `settings.set_item(ctx, "reward", item)` prüft vor der Änderung der Momentaufnahme, ob der Stapel nach dem Schreiben und erneuten Lesen erhalten bleibt. Beide Aufrufe verwenden die Gegenstandsprüfungen des Hosts und begrenzen den SNBT-Text auf 2 MiB. Das Inventar bleibt unverändert.

Fehlt die Einstellung für den Gegenstand, ergibt das Lesen `none`. Fehler vom Typ `String` nennen den Pfad und den Grund, warum das Einlesen oder Prüfen scheiterte. Die Obergrenze von 64 verschachtelten Containern gilt für den gesamten Stapel einschließlich Wurzel und Komponenten.

```calx
import calcite.{RegionCtx}
import calcite.configuration.{Section}

fn set_reward_count(ctx: RegionCtx, settings: mut Section, path: String, count: i32) ! String {
    var item = try settings.get_item(ctx, path) else return
    item.set_amount(count)
    try settings.set_item(ctx, path, item)
}
```

`get_text` liest eine Textkomponente aus einer SNBT-Zeichenkette, geschrieben wie bei `/tellraw`. `set_text` speichert eine Komponente vollständig, auch mit ihren Klick- und Hover-Aktionen. In beiden Fällen prüft der Host, ob es eine Komponente ist, und es gelten die Grenzen für Stapel. Das Ergebnis ist NBT für Aufrufe wie `player_send`. Reiner Text braucht eigene Anführungszeichen, wie `goodbye` zeigt. Für [Markup](calling-the-host.md#ids-and-text) wie `<gold>Hello` liest du eine Zeichenkette und übergibst sie an `Text.parse`.

```toml
welcome = '{text:"Welcome back",color:"gold",hover_event:{action:"show_text",value:"Type /help"}}'
goodbye = '"See you soon"'
starter = ['{id:"minecraft:bread",count:16}', '{id:"minecraft:stone_pickaxe"}']
```

`get_items` und `get_texts` lesen ein Array solcher Zeichenketten, `set_items` und `set_texts` schreiben eines. Schon ein ungültiger Eintrag lässt den ganzen Aufruf scheitern. Der Fehler nennt ihn, zum Beispiel `starter[1]` für den zweiten. `sections(path)` liefert jede Tabelle aus einem Array von Tabellen als Abschnitt, und `set_sections` schreibt sie ohne ihre Standardwerte zurück.

`copy_to(mut target, replace)` übernimmt die Werte eines Abschnitts Tabelle für Tabelle in einen anderen. Bei `false` behält das Ziel seine Werte, bei `true` haben die kopierten Vorrang. Eine Einstellung mit Typ wird immer als Ganzes behalten oder ersetzt. Standardwerte werden nicht kopiert. Sollen sie ausdrücklich gesetzt werden, kopiere den Abschnitt, den `get_defaults()` liefert.

Für einen gespeicherten Datensatz oder eine Nachricht liefert `snapshot()` einen `SectionSnapshot` der gesetzten Werte. Der Aufruf schlägt fehl, wenn ein Wert in TOML nicht erhalten bliebe, etwa der 30. Februar, und der Datensatz bleibt unverändert. `section()` gibt die Werte zum Lesen und Bearbeiten zurück, ohne ihre Standardwerte. Hier hat die Auswahl jedes Spielers Vorrang vor den Einstellungen in der Datei.

```calx
import calcite.{AbiError, Player, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.attrs.{Owner, save}
import calcite.configuration.{Section, SectionSnapshot}

@save(per: Owner.Player)
pub struct Preferences {
    pub chosen: SectionSnapshot = SectionSnapshot {}
}

fn preferences(ctx: RegionCtx, player: Player) -> Section ! AbiError {
    let saved = try Preferences.of(ctx, player)
    var settings = saved.chosen.section()
    settings.set_defaults(try Section.read(ctx))
    return settings
}

fn choose(ctx: RegionCtx, player: Player, settings: Section) ! AbiError {
    let ok(chosen) = settings.snapshot() else fail AbiError { code: STATUS_BAD_ARGUMENT }
    try Preferences { chosen: chosen }.put(ctx, player)
}
```

## Einstellungen mit Typ {#typed-settings}

Kann eine Einstellung Verschiedenes enthalten, speichere den Typ mit. `set_typed` schreibt eine Tabelle mit dem Namen ihres Typs, und `typed` liest einen Wert nur als diesen Typ. Steht in der Datei ein anderer Typ oder nichts, erhältst du den Standardwert, sofern er den richtigen Typ hat, sonst `none`. `typed_or(path, fallback)` verwendet den angegebenen Ersatzwert anstelle des konfigurierten Standardwerts. Ein Wert wird immer als Ganzes übernommen, Standardwerte ergänzen also keine einzelnen Felder. `write_defaults` tut das weiterhin, denn es schreibt jeden Schlüssel, der in der Datei fehlt. Stimmt `type`, aber ein Feld ist ungültig, gibt es einen Fehler.

| Typ | `type` in der Datei | Felder |
| --- | --- | --- |
| `SavedLocation` | `location` | `x`, `y` und `z`, bei Bedarf auch `world`, `yaw` und `pitch` |
| `Direction` | `direction` | `yaw` und `pitch` |
| `Vec3` | `vector` | `x`, `y` und `z` |
| `Color` | `color` | `argb` |
| `PlayerRef` | `player` | `uuid` |
| `SavedItem` | `item` | `snbt` |

```toml
[arena.exit]
type = "location"
world = ""
x = 0.5
y = 64
z = -8.5
yaw = 90

[arena.owner]
type = "player"
uuid = "069a79f4-44e9-4726-a5be-fca90e38aaf5"
```

`capture(ctx, value)` erstellt eine `SavedLocation`, eine `PlayerRef` oder ein `SavedItem`, und `resolve(ctx)` findet das Original wieder: eine geladene Welt, einen Spieler, den der Server schon gesehen hat, oder einen Gegenstand aus den Registrierungen. Ist es nicht vorhanden, schlägt `resolve` fehl. `Direction.toward(vector)` und `vector()` wandeln Vektoren und Richtungen ineinander um. Ein leeres `world` bedeutet keine Welt, deshalb wird die Position oben mit der Welt 0 aufgelöst. Lass die Zeile stehen, denn `write_defaults` ergänzt ein fehlendes `world` aus dem Standardwert. Das Beispiel setzt die Position in die Welt der Arena.

```calx
import calcite.{AbiError, Location, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{SavedLocation, Section}

fn arena_exit(ctx: RegionCtx, settings: Section, arena: Location) -> Location ! AbiError {
    let ok(saved) = settings.typed<SavedLocation>("arena.exit") else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let place = saved else return arena
    var at = try place.resolve(ctx)
    if at.world == 0 { at.world = arena.world }
    return at
}
```

Für einen eigenen Typ implementierst du `Setting` mit einem Namen, der mit der ID deines Plugins beginnt. Die Umwandlung schreibt `@toml` aus `std.toml`. `set_typed` liest die Tabelle zur Kontrolle wieder ein und schlägt fehl, wenn etwas verloren ging.

```calx
import calcite.configuration.{Setting}
import std.toml.{Toml, toml}

@toml
pub struct Kit {
    pub cooldown: i64 = 300
    pub items: List<String> = []
}

impl Setting for Kit {
    const TYPE = "kits:kit"

    fn to_setting(self) -> Toml ! String {
        return self.to_toml()
    }

    fn from_setting(value: Toml, path: String) -> Kit ! String {
        return match Kit.from_toml_at(value, path) {
            ok(kit) => kit,
            err(e) => fail e.message,
        }
    }
}
```

## Erzeinstellungen des Servers {#server-ore-settings}

Fordere `commands` und `ore_settings` in `plugin.toml` (`api_version = "1.68"`) an und bitte den Betreiber um die [ausdrückliche Freigabe](../guide/configuration.md#anti-xray). Beschränke den Befehl auf Administratoren. Verwende `try ctx.ore_setting("hide-ores", "true")` im Befehlshandler einer Region, der globalen Instanz oder des Servers. Übergib jeden Schlüssel höchstens einmal pro Befehl.

`hide-ores` und `hide-ores-raycast` akzeptieren `true` oder `false`. Für `hide-ores-decoys` sind `false`, `veins`, `true` (wie `veins`) oder `full` zulässig. `hide-ores-extra-blocks` akzeptiert bis zu 64 registrierte Block-IDs mit Komma als Trennzeichen, etwa `vault,trial_spawner`. Eine leere Zeichenfolge leert die Liste. Sie darf mit Namensräumen höchstens 4096 Byte lang sein.

Ein erfolgreicher Aufruf merkt die Änderung vor. Endet der Handler erfolgreich und ohne Fehlermeldung an den Absender, speichert Calcite die Änderungen gemeinsam außerhalb des Tick-Threads für den nächsten Start. Das Log zeigt die alten und neuen Werte oder einen Schreibfehler.

Doppelte Schlüssel und ausstehende Schreibvorgänge führen zu `conflict`. Bei ungültigem Schlüssel oder Wert erhältst du `bad_argument`, bei einem unbekannten Block `not_found` und außerhalb eines Befehls, auch bei Befehlsvorschlägen, `wrong_phase`. Bei Aufnahme, Wiedergabe, beim Herunterfahren und bei gesperrtem Schreibzugriff erhältst du `denied`. Der Server lehnt Einstellungen aus Umgebungsvariablen und mehrdeutige Dateieinträge ab.

## Der Datenordner {#the-data-folder}

Wenn du ein Java-Plugin portierst, kannst du seine Dateien in `plugins/<Name>/` belassen und im Code weiterhin synchron lesen und schreiben. Mit `data_folder` in `plugin.toml` gibst du einen Ordner unter `plugins/` an. Die folgenden Aufrufe arbeiten in diesem Ordner und liefern ihr Ergebnis sofort, auch in `on_load`.

```toml
id = "sethome"
version = "1.0.0"
api_version = "1.0"
capabilities = ["data_folder"]
data_folder = "SetHome"
```

Schreibst du ein Plugin direkt für Calcite, verwende am besten die oben beschriebenen Datensätze und Einstellungen oder [`async_file`](async-io.md). Damit blockierst du den Tick nicht.

Der Name muss genau so geschrieben sein wie der Ordnername. Er darf 1 bis 64 Zeichen lang sein und aus Buchstaben, Ziffern sowie `_`, `-` und `.` bestehen. Belegt bereits ein anderes Plugin den Ordner oder enthält er den Quellcode eines Plugins, lädt der Server das Plugin nicht. Bei dieser Prüfung spielt die Groß- und Kleinschreibung keine Rolle. Geben zwei Plugins denselben Ordner an, lädt der Server keines von beiden. Entferne eines davon oder trage für eines der Plugins `data_folder` unter `deny` in `plugins/capabilities.toml` ein. Bei `require-trusted-plugins=true` muss der Serverbetreiber die Berechtigung ausdrücklich erteilen oder das Plugin als vertrauenswürdig einstufen. Calcite legt in dem Ordner eine Datei namens `.calcite-owner` mit der ID des Plugins an. Das Plugin kann sie weder sehen noch ändern. Die Konsole nennt einmal den Ordner, den ein Plugin erhält.

Ein Plugin wird auch dann nicht geladen, wenn in `plugins/<id>/` die `.calcite-owner` eines anderen Plugins liegt. Es würde dessen Dateien sonst für die eigene Konfiguration und das eigene Datenpaket halten. Verschiebe oder lösche den Ordner. Soll das neue Plugin die Dateien übernehmen, lösche nur `.calcite-owner`.

`data_folder` kann auch eine Liste sein, etwa `["Vault", "Shop"]`, für ein Plugin, das aus mehreren Java-Plugins besteht. Für jeden Namen gelten dieselben Regeln, und ein Pfad beginnt dann mit dem Namen seines Ordners: `Vault/config.yml`. `data_folder_rename` kann eine Datei von einem Ordner in einen anderen verschieben. Eine Logzeile, die mit `[Vault] ` beginnt, zeigt diesen Namen anstelle der Plugin-ID, und einem Befehl kann der Name eines Ordners vorangestellt sein: siehe [Befehle](commands-and-permissions.md).

| Aufruf | Funktion |
| --- | --- |
| `data_folder_read(path)` | Liest eine Datei mit bis zu 16 MiB vollständig ein. |
| `data_folder_read_part(path, from, length)` | Liest seit 1.900 ab einem Byte bis zu 16 MiB einer Datei. Am Ende sind es weniger oder keine. Für Dateien über 16 MiB. |
| `data_folder_write(path, data)` | Erstellt oder ersetzt eine Datei mit bis zu 16 MiB. Der Host schreibt zunächst eine neue Datei im selben Ordner und benennt sie dann in den Zieldateinamen um. So bleibt bei einem Serverabsturz entweder die alte oder die neue Datei erhalten. |
| `data_folder_append(path, data)` | Hängt Daten an eine Datei an oder legt sie an, falls sie fehlt. |
| `data_folder_stat(path)` | Liefert ein `DataFolderStat` mit Typ (Datei oder Ordner), Größe und Zeitpunkt der letzten Änderung. |
| `data_folder_list(path)` | Liefert die sortierten Namen in einem Ordner, jeweils durch ein Nullbyte getrennt. |
| `data_folder_make(path)` | Erstellt einen Ordner samt fehlenden übergeordneten Ordnern. Gibt 1 zurück, wenn der Ordner neu ist, sonst 0. |
| `data_folder_remove(path)` | Löscht eine Datei oder einen leeren Ordner. |
| `data_folder_rename(from, to)` | Verschiebt eine Datei oder einen Ordner. Eine Datei ersetzt eine vorhandene Zieldatei. |
| `data_folder_space(path)` | Ein `DataFolderSpace`: wie groß der Datenträger ist, wie viel davon frei ist und wie viel der Server belegen kann. |
| `data_folder_set_modified(path, modified)` | Setzt, wann eine Datei oder ein Ordner zuletzt geändert wurde, in Millisekunden seit 1970. |

Diese Aufrufe funktionieren in Regionen, in der globalen Instanz und in `NetCtx`. Pfade sind relativ zum Datenordner, verwenden `/` als Trennzeichen und dürfen höchstens 512 Bytes lang sein. Bei `stat`, `list`, `make` und `space` bezeichnet ein leerer Pfad den Datenordner selbst. `write`, `append` und `rename` legen fehlende Zielordner nicht an. Schlägt ein Aufruf fehl, findest du den Grund in `last_error`, etwa `plugins/SetHome/homes.yml: not found`.

| Status | Ursache |
| --- | --- |
| `not_found` | Die Datei oder einer der übergeordneten Ordner fehlt. |
| `denied` | Der Pfad führt aus dem Datenordner heraus oder über einen Link, das System verweigert den Zugriff, die Datei ist schreibgeschützt oder der Zugriff gilt der Datei `plugin.toml` direkt im Datenordner. |
| `io_error` | Sonstige Fehler, etwa ein voller Datenträger, ein Ordner anstelle einer Datei, ein nicht leerer Ordner oder eine vollständig gelesene Datei über 16 MiB. |
| `budget_exceeded` | Das Plugin hat in diesem Tick bereits 4.096 Aufrufe ausgeführt oder 64 MiB übertragen. Der Status tritt auch auf, wenn der Server in diesem Tick für alle Plugins zusammen 15 Sekunden auf Dateien und [Chunks](calling-the-host.md) gewartet hat. Liegt `crash-hang-seconds` oder `max-tick-time` unter 25 Sekunden, verkürzt sich die zulässige Wartezeit. In `on_load` und `on_unload`, und für ein Plugin mit [`hold_tick`](capabilities-and-budgets.md#plugins-that-may-be-slow) in jedem Tick, gelten 65.536 Aufrufe und 1 GiB. Für das Laden und Entladen entfällt beim Starten und Herunterfahren des Servers das Zeitlimit. |

Seit 1.900 sagen `world_folder_stat(path)` und `world_folder_list(path)` dasselbe über den Weltordner des Servers, für ein Plugin, das dort nach Welten sucht: `dimensions/minecraft/the_nether` ist der Ordner des Nethers. Eine offene Welt hat ihre Ordner `region`, `entities`, `poi` und `data`, bevor darin etwas gespeichert ist. Die Aufrufe nennen Namen, Größen und Zeiten, nie den Inhalt einer Datei, und außerhalb von `dimensions` nur, was direkt im Weltordner liegt.

Mit der Berechtigung `world_files` sieht ein Plugin, etwa eines für Sicherungen, den ganzen Weltordner und kann ihn lesen: `world_file_open(path)` liefert eine Nummer, `world_file_read(file, from, length, wait)` Teile der Datei, und `world_file_close(file)` gibt sie frei. Gelesen wird eine Kopie, die der Server anlegt. Eine Regionsdatei ist also vollständig, egal wie lange das Plugin braucht und was währenddessen gespeichert wird ([D3000](../../../../decisions/D3000.md)). Bis die Kopie da ist, liefert ein Lesevorgang `pending` oder wartet mit `wait` darauf, was den Tick aufhält. Jede Datei ist für sich vollständig. Sollen alle Dateien einer Sicherung vom selben Zeitpunkt stammen, verwende vorher `save-off` und `save-all flush` und danach `save-on`. Ein Plugin hat höchstens 16 Dateien offen. Die Kopien des Servers belegen zusammen höchstens 1 GiB, außer bei einer einzigen offenen Datei, und lassen immer 1 GiB des Datenträgers frei. Das Geheimnis der Welt für `seed-protection`, `worldgen_secret.dat`, wird nicht gezeigt: Wer es hat, kann berechnen, wo die Erze liegen. Bewahre selbst eine Kopie davon bei deinen Sicherungen auf. Eine Aufzeichnung behält, wie viele Bytes gelesen wurden, und ihre Prüfsumme, nicht ihren Inhalt. Eine Wiedergabe, die zu einem Lesevorgang kommt, stimmt also ab dort nicht mehr überein.

Wie bei Paper wartet der Server auf den Datenträger. Ein langsamer Datenträger verlängert also den Tick. Die Wartezeit zählt nicht zu den [Budgets](capabilities-and-budgets.md#what-a-budget-measures) des Plugins und kann daher keinen Aufruffehler auslösen.

Was ein Aufruf geschrieben hat, bleibt erhalten, selbst wenn er später fehlschlägt. Während der Server [eine neue Plugin-Version lädt](reloading.md) oder bei einem Neustart im laufenden Betrieb den neuen Prozess testet, bleiben Änderungen zunächst im Arbeitsspeicher. Das Plugin sieht sie bereits in seinen eigenen Aufrufen. Auf die Festplatte schreibt der Server sie erst bei der Übernahme durch die neue Version oder den neuen Prozess. Eine Aufzeichnung enthält die Ergebnisse aller Aufrufe einschließlich der Dateiinhalte, außer denen einer Welt. Bei der Wiedergabe liest und schreibt der Server keine Dateien.

Entspricht der Ordnername bis auf die Groß- und Kleinschreibung der Plugin-ID, liest der Server aus `plugins/<id>/data/` kein Datenpaket ein.

Seit 1.900 gibt dieselbe Berechtigung einem Plugin SQLite-Datenbanken in seinem Datenordner, etwa die `homes.db`, die es unter Paper hatte, über die [Datenbankaufrufe](api/database.md). Sie sind für Code gedacht, der einen Datenbanktreiber mitbringt: Für ein Plugin, das für Calcite geschrieben ist, eignet sich [`async_sql`](async-io.md) besser. Für sie gelten die Pfadregeln des Ordners und seine Grenzen für Bytes und Zeit, sie zählen aber nicht zu seinen Aufrufen. Eine Anweisung, die noch läuft, wenn die Zeit des Ticks abgelaufen ist, endet mit `interrupted` von SQLite. In `on_load` oder `on_unload` hat sie beim Starten oder Stoppen des Servers 10 Minuten. Ein Aufruf mit `later` hält den Tick höchstens 5 ms auf, die sich alle Plugins teilen, und läuft dann außerhalb weiter. SQLite schreibt die Datei selbst. Was eine neue Version beim Laden oder im Test ändert, bleibt also nicht im Arbeitsspeicher, sondern steht sofort in der Datei, auch wenn diese Version nicht übernimmt. Die Datenbanken der alten Version schließen sich, wenn die neue übernimmt.

| Aufruf | Funktion |
| --- | --- |
| `database_open(path, flags)` | Öffnet eine Datei oder bei leerem Pfad eine Datenbank im Speicher. |
| `database_run(database, sql, later)` | Führt alle Anweisungen im Text aus, ohne ihre Zeilen zu liefern. |
| `database_prepare(database, sql)` | Kompiliert eine Anweisung und sagt, welche Parameter und Spalten sie hat. |
| `database_step(statement, start, values, most, later)` | Führt eine Anweisung weiter aus und liefert ihre nächsten Zeilen. |
| `database_result(call, wait)` | Liefert die Antwort eines Aufrufs, der außerhalb des Ticks weiterlief. |
| `database_columns(statement)` | Sagt, welche Tabelle und welchen Typ jede Spalte hat. |
| `database_reset(statement, drop)` | Lässt eine Anweisung von vorn beginnen oder verwirft sie. |
| `database_set(database, setting, value)` | Legt fest, wie lange sie auf eine Sperre wartet, oder eine der Grenzen von SQLite, oder stoppt, was gerade läuft. |
| `database_copy(database, name, path, restore)` | Kopiert eine Datenbank in eine Datei oder eine Datei über sie. |
| `database_close(database)` | Schließt eine Datenbank. |

Plugin-Daten speichert der Server getrennt von den Chunks der Welt. Ein Plugin kann auch die Chunks von Welten speichern, die du mit `world_create` erstellt hast. Näheres findest du unter [Welten erstellen](worlds-and-blocks.md#storage) und in der [Schnittstellenbeschreibung für Weltspeicher](../../../../plugins/STORAGE.md).

API-Referenz für [Daten](api/data.md), [Konfiguration](api/config.md) und [Datenordner](api/data_folder.md).
