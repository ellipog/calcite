---
title: Native Plugins paketieren
description: Ein .calcite-Archiv aus einer nativen Calx-Bibliothek und ihrem Manifest erstellen, prüfen und installieren.
---

# Native Plugins paketieren

Lege das für Linux x86-64 kompilierte Calx-Plugin (`libhello.so`) und die zugehörige UTF-8-Datei `plugin.toml` im selben Ordner außerhalb von `plugins/` ab. Das folgende Manifest dient als Beispiel. Behalte die ID, Version, API-Version, Abhängigkeiten und Berechtigungen deines eigenen Plugins bei.

```toml
id = "hello"
version = "1.0.0"
api_version = "1.0"
```

## Versionsangaben im Plugin-Verzeichnis {#plugin-directory-versions}

Verwende für Veröffentlichungen im Plugin-Verzeichnis in `plugin.toml` die Schreibweise `version = "1.2.3"` anstelle von `version = "v1.2.3"`. Der Manifestparser ignoriert ein führendes `v` beim Versionsvergleich. Das Schema des Verzeichnisses verlangt jedoch, dass `approval.version` mit einer Ziffer beginnt.

Die Freigabe gilt für die exakte Plugin-ID, die vollständige Versionsangabe im Manifest einschließlich eines möglichen Suffixes wie `+build` und den SHA-256-Hash des `.calcite`-Archivs. Steht im Manifest `v1.2.3`, ändere die Angabe vor dem Packen. Wurde das Archiv bereits freigegeben, packe es neu und hole eine neue Freigabe ein. Es reicht nicht, das `v` nur im Verzeichniseintrag zu entfernen.

## Eintrag im Plugin-Verzeichnis {#directory-listing}

Für eine Veröffentlichung im Verzeichnis brauchst du zusätzlich eine Tabelle `[directory]` in `plugin.toml`. Der Plugin-Loader ignoriert sie. Das Verzeichnis erstellt den öffentlichen Eintrag ausschließlich aus dieser Tabelle und dem übrigen Archivinhalt. Begleitdaten zum Upload fließen nicht ein. Als Urheber wirst du mit deiner GitHub-Konto-ID, deinem GitHub-Benutzernamen und dem Namen aus deinem Store-Profil eingetragen. Bereits veröffentlichte Einträge behalten die damaligen Namen. Namensänderungen gelten nur für spätere Veröffentlichungen. Einen geänderten GitHub-Benutzernamen übernimmt der Store erst bei deiner nächsten Anmeldung.

```toml
[directory]
summary = "Set homes and go back to them"
category = "utility"
tags = ["homes", "teleport"]
homepage = "https://example.org/homes"
source = "https://example.org/homes/src"
issues = "https://example.org/homes/issues"
license = "MIT"
notes = "Homes can have names."
description_file = "assets/description.md"
commands = ["/home set <name>", "/home <name>"]
trailer = "https://example.org/homes/trailer"

[[directory.compatibility]]
mc_version = "26.4.1"
protocol = 779
calcite_version = "0.1.0"
players = "no_client_install"
```

- `summary` ist eine Pflichtangabe mit höchstens 256 Zeichen.
- `category` ist eine Pflichtangabe. Zulässig sind `admin`, `chat`, `economy`, `gameplay`, `library`, `minigames`, `protection`, `utility`, `world` und `other`.
- `tags` enthält bis zu fünf unterschiedliche Tags mit jeweils 1 bis 24 Zeichen aus `a` bis `z`, `0` bis `9` und `-`.
- `homepage`, `source` und `issues` sind `https://`-Links mit höchstens 256 Byte. Verwende einen Domainnamen wie `example.org` und optional einen Pfad. Port, Benutzername, Abfrageparameter und Fragment sind unzulässig.
- `license` gibt die Lizenz dieser Version als SPDX-Lizenzausdruck mit höchstens 256 Byte an, etwa `MIT` oder `Apache-2.0 OR MIT`. Bei einer Portierung steht die Lizenz des Originalprojekts weiterhin in `license_or_permission`.
- `notes` beschreibt die Änderungen in dieser Version auf höchstens 2.000 Zeichen. Mehrere Zeilen sind zulässig.
- `description_file` verweist auf eine Markdown-Datei im Ordner `assets/` des Archivs, etwa `assets/description.md`. Sie beschreibt das Plugin auf seiner Verzeichnisseite. Die Datei muss UTF-8-kodiert sein und darf höchstens 20.000 Zeichen enthalten. Abgesehen von Tabulatoren und Zeilenumbrüchen gelten dieselben Zeichenregeln wie für die übrigen Texte. Das Verzeichnis prüft die Datei beim Hochladen und zeigt sie neben dem Eintrag an. Sie gehört nicht zum signierten Eintrag.
- `translations_file` verweist auf eine optionale UTF-8-kodierte JSON-Datei in `assets/`, etwa `assets/translations.json`. Studio kann sie zusammen mit der Tabelle für den Verzeichniseintrag exportieren. Verwende die Sprachschlüssel `en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de` oder `pl`, zum Beispiel `{"es":{"summary":"Guarda tus hogares"}}`. Für jede Sprache kannst du `name`, `summary` und die Markdown-Beschreibung `description` unabhängig voneinander festlegen. Fehlt ein Feld in einer Sprache, erscheint der Standardtext, wenn er in der Sprache der Lesenden ist. Sonst erscheint der englische Text aus `en` oder, wenn `en` fehlt, der Standardtext. Browser mit eingebautem Übersetzer, etwa Chrome oder Edge auf einem Computer, können Kurzbeschreibungen, Beschreibungen und Versionshinweise übersetzen, die nicht in der Sprache der Lesenden sind. Deine eigene Übersetzung hat immer Vorrang. Das Verzeichnis prüft die Übersetzungen zusammen mit dem Paket und liefert sie getrennt vom signierten Eintrag aus.
- `commands` zeigt auf der Verzeichnisseite, wie du die Befehle des Plugins verwendest. Erlaubt sind höchstens 16 unterschiedliche Einträge mit jeweils maximal 128 Zeichen. Jeder beginnt mit `/` und dem Befehlsnamen, etwa `/home set <name>`.
- `trailer` ist ein `https://`-Link mit Pfad zu einer Seite mit einem Video des Plugins. Es gelten dieselben Regeln wie für `homepage`. Die Verzeichnisseite verlinkt das Video, spielt es aber nicht ab. Wie die Beschreibung gehören auch `commands` und `trailer` nicht zum signierten Eintrag.
- Gib mindestens einmal `[[directory.compatibility]]` an. Jeder Eintrag nennt eine unterstützte Minecraft-Version mit Protokoll und die passende Calcite-Version. Sind in `plugin.toml` Werte für `mc_version` oder `protocol` festgelegt, müssen alle Einträge dazu passen. Setze `players` auf `no_client_install` oder beschreibe in einer Tabelle `[directory.compatibility.players]` die Mod, die Spieler installieren müssen. Gib dort `mod`, `mod_version`, `loader` und `loader_version` sowie optional eine Tabelle `dependencies` mit Mod-Namen und Versionen an. Das Verzeichnis ergänzt jeden Eintrag um die zwingenden Abhängigkeiten aus `[dependencies]`.

Bei einer Mod-Portierung brauchst du zusätzlich die Tabelle `[directory.port]` mit `upstream`, `project_page` (eine `https://`-Seite mit Pfad, kein direkter Download einer `.jar`- oder `.zip`-Datei), `authors`, `maintainers` und `license_or_permission`. Für jede unterstützte Version musst du `players` angeben.

Die Texte der Tabelle und das Feld `name` im Manifest dürfen weder Steuerzeichen noch unsichtbare Zeichen oder Zeichen zur Änderung der Schreibrichtung enthalten. Angaben zum Herausgeber, zum Portierungsstatus und zum Einreichungsweg sowie Abzeichen und Medien gehören nicht in die Tabelle. Das Verzeichnis übernimmt den Herausgeber vom Konto, das die Version hochlädt, und legt die übrigen Angaben selbst fest.

## Archiv erstellen und prüfen {#create-and-inspect-the-archive}

Lege die Dateien in einem neuen Ordner `package/` so ab, wie sie im Archiv liegen sollen. Rufe dann Calcite mit der Option `--pack-plugin` auf. Calcite schreibt die Datei `package.calcite` neben den Ordner und beendet sich. Schlägt `mkdir` fehl, brich ab und wähle einen neuen Ordner.

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
path/to/calcite --pack-plugin package &&
unzip -Z1 package.calcite
```

Die Ausgabe sollte genau diese beiden Pfade ohne vorangestelltes `package/` enthalten.

```text
plugin.toml
native/linux-x64.so
```

## Zielplattform wählen {#choose-the-target}

Calcite sucht nach dem genauen Pfad für das Betriebssystem und die Prozessorarchitektur des Servers. Soll das Paket mehrere Plattformen unterstützen, kopiere vor dem Packen für jede Plattform einen eigenen Build an den passenden Ort unter `package/native/`. Durch Umbenennen einer Bibliothek ändert sich ihre Zielplattform nicht.

| OS | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## Zulässige Archivstruktur und Dateinamen {#accepted-form-and-names}

`--pack-plugin` packt `plugin.toml`, `plugin.wasm`, `pack.mcmeta` sowie die Ordner `native/`, `src/`, `data/` und `assets/`. Namen, die mit `.` beginnen, werden übersprungen, etwa `.gitkeep`, `.DS_Store` oder `.git/`. Bei einer nicht übersprungenen Verknüpfung oder anderen Spezialdatei bricht der Vorgang ab. Dasselbe gilt, wenn `native/` andere Dateien als direkt darin liegende `.so`-, `.dll`- oder `.dylib`-Dateien enthält oder `plugin.toml` nicht UTF-8-kodiert ist. Ändere den Ordner während des Packens nicht. Ersetzt jemand eine Datei durch eine Verknüpfung, kann deren Zieldatei ins Archiv gelangen.

Calcite lädt das Paket nur, wenn alle Pfade die folgenden Regeln erfüllen.

- Jeder durch `/` getrennte Pfadbestandteil enthält ausschließlich ASCII-Buchstaben, Ziffern, `.`, `_` und `-`. Er darf weder mit `.` beginnen noch damit enden.
- Kein Bestandteil darf ein Windows-Gerätename sein (`CON`, `PRN`, `AUX`, `NUL`, `COM0` bis `COM9`, `LPT0` bis `LPT9`). Das gilt auch mit Dateiendung.
- Ein Bestandteil darf höchstens 100 Byte lang sein, der gesamte Pfad höchstens 200 Byte.
- Pfade und Verzeichnisse dürfen sich nicht allein durch Groß- und Kleinschreibung unterscheiden. Auch bei abweichender Groß- und Kleinschreibung darf keine Datei denselben Namen wie ein Verzeichnis haben.

Das Plugin-Verzeichnis akzeptiert ausschließlich Archive im Format von `--pack-plugin`. Mit anderen ZIP-Werkzeugen erstellte Archive werden auch bei identischem Inhalt abgelehnt. Im Verzeichnis darf `version` in `plugin.toml` höchstens 128 Byte lang sein. Zulässig sind maximal 8.192 Dateien und jeweils 128 MiB (134.217.728 Byte) im gepackten und entpackten Zustand. Für `plugin.toml` und `pack.mcmeta` gilt jeweils eine Grenze von 16 KiB (16.384 Byte). Das Werkzeug `--pack-plugin` selbst erlaubt bis zu 65.534 Dateien, 128 MiB (134.217.728 Byte) pro Datei, je 1 MiB (1.048.576 Byte) für `plugin.toml` und `pack.mcmeta` sowie insgesamt jeweils 512 MiB im gepackten und entpackten Zustand. Für jede überschrittene Grenze des Plugin-Verzeichnisses gibt das Werkzeug eine Warnung aus.

## Plugin installieren und Vertrauenseinstellungen prüfen {#install-and-check-trust}

Plugins aus dem Store installierst du mit `/plugin install` (siehe [Plugins installieren](../guide/installing-plugins.md)). Wenn du dein eigenes Paket testen möchtest, stoppe den Server und kopiere im Serververzeichnis ausschließlich `package.calcite` nach `plugins/hello.calcite`. Entpacke das Archiv nicht. Bewahre einzelne Bibliotheken, Quellcodeverzeichnisse und ältere Pakete mit derselben ID außerhalb von `plugins/` auf, damit der Server das Plugin nicht mehrfach erkennt.

Starte den Server. Bei einem nicht gelisteten Paket verwendet Calcite standardmäßig `plugin.wasm`, sofern vorhanden, andernfalls die native Bibliothek. Ist `require-trusted-plugins=true` gesetzt, trage die ID aus dem Manifest in `trusted-plugins` ein, um die native Bibliothek zuzulassen, oder wähle mit `wasm-plugins` den WASM-Build aus. `trusted-source-plugins` erlaubt ausschließlich lokale Builds aus dem Quellcode mit `--safe-only`. Weitere Informationen findest du unter [calcite.properties](../guide/configuration.md#plugins).

Nativer Code läuft ohne Sandbox und kann bereits beim Öffnen der Bibliothek ausgeführt werden. Standardmäßig erhält ein Plugin die angeforderten Berechtigungen mit Ausnahme von `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` und den Einträgen unter `deny` in `plugins/capabilities.toml`. Bei `require-trusted-plugins=true` gewährt `trusted-plugins` alle angeforderten Berechtigungen außer `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player` und `protect_mining`. Das Vertrauen gilt für die ID und ist an keine bestimmte Datei gebunden. Prüfe deshalb vor der Installation jede native Binärdatei, auch bei einem Austausch.

## Spielerränge {#player-ranks}

Native Plugins und WASM-Plugins können `player_join` oder das globale Ereignis `tick_start` verwenden. Vor Beginn des Ticks werden die Änderungen erfolgreicher Callbacks der Reihe nach übernommen. Verwende das Spieler-Handle aus dem Ereignis oder aus `server_players`. Nur das Plugin, das einen Wert zuletzt überschrieben hat, kann diese Änderung wieder aufheben.

- Fordere für `player_set_prefix(player, "[Mod] ")` die Berechtigung `virtual` an. Das Präfix erscheint beim Absender signierter Chatnachrichten, beim Namen in der Tab-Liste und als separates Schild über dem Spielernamen. Der signierte Nachrichteninhalt und die Teamregeln bleiben unverändert. Übergib `""`, um das Präfix zu entfernen. `player_set_suffix(player, " *")` macht dasselbe nach dem Namen. Im Schild folgt das Suffix auf das Präfix.
- Fordere für dauerhafte Teams `world_write` an. Mit `team_create("blue")`, `team_format("blue", 9, "[B] ", "!")` und `player_set_team(player, "blue")` erstellst und formatierst du ein Team und weist ihm den Spieler zu. Das ersetzt die bisherige Teamzugehörigkeit. Übergib `""` für den Austritt. `team_remove("blue")` löscht das Team. Die Farbwerte reichen von 0 bis 15. Mit -1 setzt du die Farbe zurück.
- Fordere für `player_set_op_level` die Berechtigung `session_op` an. `player_admin` allein reicht nicht aus. Bei `require-trusted-plugins=true` benötigt ein Plugin namens `ranks` zusätzlich den Eintrag `grant = ["session_op"]` unter `[plugins.ranks]` in `plugins/capabilities.toml`. Mit `player_set_op_level(player, 0)` entziehst du vorübergehend die Operatorrechte. Die Stufen 1 bis 4 verleihen echte Befehlsrechte, auch für Befehle mit dauerhaften Auswirkungen. Beim Aufruf von `player_clear_op_level(player)`, beim Trennen der Verbindung oder beim Entladen des Plugins gilt wieder die aktuelle Stufe aus `ops.json`. Die vorübergehende Einstellung selbst wird nie gespeichert.

## Über MCP veröffentlichen {#publish-through-mcp}

[API des Plugin-Stores](store-api.md) zeigt, wie du einen Agenten verbindest, aus GitHub Actions veröffentlichst und den Store ausliest.

Melde dich im Plugin-Verzeichnis an und erstelle einen Creator-Schlüssel. HTTP-Clients senden ihn als Bearer-Token an `POST /mcp`. Für stdio kompilierst du den Agenten mit `calx build src/directory/agent.calx -o build/directory-agent`. Übergib ihm die vollständige MCP-URL sowie absolute Pfade zur Schlüsseldatei und zu einem eigenen, vertrauenswürdigen Paketverzeichnis. Verwende außer bei lokalen Loopback-Verbindungen immer HTTPS.

Erstelle mit `create_project` einen privaten Entwurf. Lies vor dem Bearbeiten oder Hochladen mit `get_project` die aktuelle Revision aus. Verwende `upload_release` für ein Base64-kodiertes Archiv oder bei stdio `upload_file` mit einem `.calcite`-Dateinamen ohne Pfadangabe. Über MCP kannst du Archive bis 50 MiB (52.428.800 Byte) übertragen. Lade größere Archive in Creator Studio hoch. Der Entwurf reserviert weder die Plugin-ID noch ändert er den signierten Verzeichniseintrag.

Mit `update_project` änderst du Namen, Kurzfassung, Markdown-Beschreibung, Kategorie, Tags, Links und Übersetzungen (`en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl`) des Eintrags. Bis eine Version genehmigt ist, kannst du auch `kind` von `plugin` auf `port` ändern oder zurück. `delete_project` entfernt deinen Entwurf und zieht die Einreichungen des Projekts zurück, die in Prüfung sind. Sobald eine Version genehmigt ist, entfernt es nur den Entwurf. `withdraw_release` zieht eine einzelne Einreichung in Prüfung anhand ihres `sha256` zurück. Dasselbe Archiv kannst du danach erneut einreichen. Ihr Eintrag bleibt als Entwurf erhalten, wenn du noch keinen hast und keine Version genehmigt ist. Im Entwicklerstudio erledigst du das mit **Zurückziehen** neben der Version und, bis eine Version genehmigt ist, mit **Projekt entfernen**. `take_out_of_store` nimmt eine veröffentlichte Version anhand ihres `sha256` aus dem Store, oder ohne diese Angabe das ganze Plugin, zusammen mit deinen Einreichungen dafür, die in Prüfung sind. Solange `confirm` nicht auf `true` steht, ändert es nichts und nennt nur die betroffenen Versionen, die Plugins, die sie benötigen, und die Version, die der Store danach anbietet. Im Entwicklerstudio verwendest du **Aus dem Store nehmen** neben der Version oder oben im Projekt. Server, die das Plugin haben, können es weiter verwenden. Du kannst das nicht rückgängig machen und die Versionsnummer nicht für ein anderes Archiv wiederverwenden, aber später eine höhere Version veröffentlichen. Typ und Kategorie einer Version stammen aus ihrem Archiv. Reiche nach einer Änderung daher ein Archiv mit der neuen `plugin.toml` ein. `list_releases`, `get_release` und `list_events` zeigen Prüfstatus und Rückmeldungen an. Nur ein Store-Administrator kann eine Version freigeben oder veröffentlichen.

Nach Freigabe der ersten Version zeigt `list_media` die Hashwerte und den Prüfstatus der Medien an. Mit `upload_media` reichst du ein `icon`, ein Bild für die `gallery` oder einen `trailer` ein. Gib dazu eine direkte, öffentlich erreichbare HTTPS-`url` ohne Weiterleitungen oder eine `base64`-Zeichenkette an. Galeriebilder benötigen einen `alt`-Text. Auch Medien werden geprüft. Bei Konten, die ein Store-Administrator verifiziert hat, werden Versionen und Medien bereits beim Hochladen freigegeben und veröffentlicht. Als PNG hochgeladene Pixelgrafiken werden um ganzzahlige Faktoren vergrößert, damit sie scharf bleiben. Neue Icons und Trailer ersetzen ihre Vorgänger nach der Freigabe. Um ein Galeriebild zu ersetzen, lade das neue Bild hoch und entferne anschließend das alte mit `delete_media`. Ist die Galerie voll, entferne zuerst ein Bild. Lege die Reihenfolge der Bilder anhand ihrer Hashwerte mit `order_media` fest und wähle den Bannerausschnitt mit `focus_media`.
