---
title: Mehrere Server auf einem Port
description: Betreibe mit network.toml eine Lobby und weitere Minecraft-Server in einem einzigen Calcite. Mit Profilen, Servern, die stoppen, wenn niemand da ist, dem Wechsel der Spieler zwischen den Servern, der Konsole und Hilfe bei Fehlern.
---

# Mehrere Server auf einem Port

Ein einziges Calcite kann mehrere Server hinter einem Port betreiben, etwa eine Lobby und eine Survival-Welt. Du trägst sie in eine Datei namens `network.toml` ein, und ein Befehl startet sie alle. Die Spieler wechseln von einem zum anderen, ohne die Verbindung zu verlieren, und brauchen dafür weder Mods noch einen Proxy.

Das funktioniert unter Linux und macOS.

## Ein Netzwerk einrichten {#make-a-network}

1. Leg das Programm `calcite` in einen neuen, leeren Ordner.
2. Erstelle daneben eine Datei namens `network.toml`:

   ```toml
   entry = "lobby"

   [servers.lobby]
   [servers.survival]
   ```

3. Starte es mit `./calcite nogui`. Beim ersten Mal hält es an und bittet dich, der EULA von Minecraft zuzustimmen. Lies sie, setze `eula=true` in `eula.txt` und starte es noch einmal.
4. Tritt über die Adresse des Rechners bei. Du bist jetzt auf `lobby`. Nach `survival` bringt die Spieler [ein Plugin](#let-players-change-server).

Jeder Server bekommt einen eigenen Ordner mit seiner Welt, seinen Spielern und seinen Einstellungen:

```text
calcite
eula.txt
network.toml
servers/
  lobby/
  survival/
```

Hast du schon einen Server, verschieb seine Dateien nach `servers/survival/`, oder wie auch immer du ihn nennst.

## So funktioniert die Datei {#how-the-file-works}

| Teil | Wofür er da ist |
| --- | --- |
| Der Anfang der Datei | Das Netzwerk selbst: der Port, wer neue Spieler aufnimmt, was die Serverliste zeigt |
| `[defaults]` | Einstellungen für alle Server |
| `[profiles.NAME]` | Einstellungen für die Server, die sie anfordern. Den Namen wählst du selbst, und beliebig viele Server können dasselbe Profil verwenden |
| `[servers.ID]` | Ein einzelner Server. Die ID ist der Name seines Ordners, und so nennen ihn Befehle und Plugins |

Eine Einstellung beim Server hat Vorrang vor der seines Profils, und die des Profils vor `[defaults]`. Das gilt für jede Einstellung einzeln. Ein Server kann also eine aus seinem Profil ändern und die übrigen behalten.

Eine ID hat 1 bis 32 Zeichen aus `a-z`, `0-9`, `_` und `-` und darf nicht `network` lauten.

## Ein Beispiel {#an-example}

```toml
entry = "lobby"
motd = "Unser Netzwerk"
icon = "icon.png"

[defaults]
view-distance = 10

[profiles.hub]
idle = true
tick-rate = 10
gamemode = "adventure"
difficulty = "peaceful"
rules = { pvp = false, fall_damage = false }

[servers.lobby]
name = "Lobby"
profile = "hub"

[servers.lobby2]
name = "Zweite Lobby"
profile = "hub"
max-players = 50

[servers.survival]
name = "Survival"
difficulty = "hard"
rules = { keep_inventory = true }
deep-sleep = true
deep-sleep-after-seconds = 300
```

## Einstellungen des Netzwerks {#the-networks-settings}

Sie stehen am Anfang der Datei, vor der ersten Zeile in `[eckigen Klammern]`.

| Einstellung | Wirkung |
| --- | --- |
| `entry` | Der Einstiegsserver. Er nimmt neue Spieler auf und alle, die ein anderer Server wegschickt. Du musst ihn angeben |
| `port` | Der Port, über den die Spieler beitreten. Standardmäßig 25565 |
| `ip` | Die Adresse, auf der das Netzwerk Verbindungen annimmt. Standardmäßig alle Adressen |
| `online-mode` | Prüft die Spielerkonten bei Mojang, für alle Server. Standardmäßig aktiviert |
| `motd` | Der Text in der Serverliste. Standardmäßig das `motd` des Einstiegsservers |
| `icon` | Das Bild in der Serverliste, eine PNG-Datei mit 64 × 64 Pixeln. Gib den Pfad von `network.toml` aus an. Standardmäßig die `server-icon.png` des Einstiegsservers |

## Einstellungen eines Servers {#a-servers-settings}

Diese kannst du in `[defaults]`, in einem Profil und bei einem Server verwenden:

| Einstellung | Wirkung |
| --- | --- |
| Alles aus `server.properties` | Etwa `gamemode`, `difficulty`, `max-players` oder `level-seed`, unter demselben Namen. Siehe [die Liste](configuration.md#serverproperties) |
| Alles aus `calcite.properties` | Etwa `heartbeat` oder `hide-ores`, unter demselben Namen. Siehe [die Datei](configuration.md#calciteproperties) |
| `rules` | Spielregeln, etwa `rules = { keep_inventory = true, random_tick_speed = 3 }` |
| `idle` | `true` hält die Welt an wie `/tick freeze`: Mobs, Wachstum, Tageszeit und Wetter stehen still. Die Spieler können sich weiter bewegen, chatten und Befehle verwenden |
| `tick-rate` | Wie viele Ticks pro Sekunde der Server ausführt, von 1 bis 10000. Standardmäßig 20 |

Diese gelten nur für einen einzelnen Server:

| Einstellung | Wirkung |
| --- | --- |
| `name` | Was die Spieler sehen. Standardmäßig die ID |
| `profile` | Das Profil, das er verwendet |

`server-port`, `server-ip` und `online-mode` gehören dem Netzwerk, ein Server kann also keine eigenen haben. Dasselbe gilt für `velocity-forwarding`, `velocity-secret`, `crash-guard`, `crash-keep-players` und `record-inputs`.

## Spieler den Server wechseln lassen {#let-players-change-server}

Ein Plugin bringt die Spieler von einem Server zum anderen. Das [Beispiel Servers](../../plugins/samples/README.md#servers) hat dafür eine Liste und einen Befehl. Kompiliere es, leg es in einen Ordner `plugins` neben `network.toml` und starte das Netzwerk neu:

```text
network.toml
plugins/
  servers.toml
  servers.so
  servers/
    config.toml
servers/
```

Unter macOS heißt die Programmdatei `servers.dylib`.

| Was die Spieler tun | Was passiert |
| --- | --- |
| Esc drücken und **Server** wählen | Zeigt die anderen Server. Wer einen auswählt, kommt dorthin |
| `/server` eingeben | Zeigt dieselbe Liste |
| `/server survival` eingeben | Bringt sie nach `survival` |

Die Einstellungen kommen in `plugins/servers/config.toml`:

```toml
button = "Server wechseln"
title = "Wohin?"
icon = "compass"
icons = ["lobby=nether_star", "survival=iron_sword"]
hidden = ["lobby2"]
```

`button` ist der Text im Esc-Menü, `title` der über der Liste, und `icon` steht neben beiden. Ein Symbol ist ein Gegenstand, eine Seite eines Blocks wie `block/grass_block_side` oder ein Spielerkopf wie `player:Notch`. `hidden` lässt Server in der Liste weg. Mit `/server` kommt man trotzdem hin.

Willst du dafür ein eigenes Plugin schreiben, sieh dir `player_change_server` unter [Spieler](../plugins/players.md) an.

## Plugins für alle Server {#plugins-for-every-server}

Was im Ordner `plugins` neben `network.toml` liegt, gilt für alle Server. Calcite kopiert es beim Start des Netzwerks in den eigenen Ordner `plugins` jedes Servers.

- **Ein Plugin für einen einzelnen Server** kommt nach `servers/ID/plugins/`. Hat ein Server seine eigene Kopie eines Plugins, behält er diese samt ihren Einstellungen.
- **Eine Änderung** an einem Plugin oder seinen Einstellungen im gemeinsamen Ordner gelangt beim nächsten Start auf alle Server. Wurde auch die Kopie eines Servers geändert, bleibt sie als `config.toml.old` neben der neuen erhalten.
- **Nimmst du ein Plugin heraus**, verschwindet es beim nächsten Start von allen Servern. Was es gespeichert hat, bleibt.
- **Was ein Plugin speichert**, etwa die Homes der Spieler, hat jeder Server für sich.
- **Die `capabilities.toml`** im gemeinsamen Ordner gilt nur für Server ohne eigene. Die beiden werden nicht zusammengeführt: Ein neues `deny` darin erreicht keinen Server, der seine eigene hat. Trag es dort zusätzlich ein.

## Typische Konfigurationen {#common-setups}

### Eine Lobby, die wenig Leistung braucht {#a-lobby-that-costs-little}

`idle` hält die Welt an, und mit einer niedrigeren `tick-rate` und `simulation-distance` bleibt weniger zu tun:

```toml
[profiles.hub]
idle = true
tick-rate = 10
view-distance = 6
simulation-distance = 3
gamemode = "adventure"
spawn-protection = 0

[servers.lobby]
profile = "hub"
```

### Server, die stoppen, wenn niemand da ist {#servers-that-stop-while-empty}

Mit `deep-sleep` speichert und stoppt ein Server, der eine Weile leer war, und gibt seinen Arbeitsspeicher frei:

```toml
[servers.survival]
deep-sleep = true
deep-sleep-after-seconds = 300
```

Er startet wieder, sobald ein Spieler dorthin will. Der erfährt, dass der Server startet, und spielt so lange weiter, wo er ist, bis der Server bereit ist. Der Einstiegsserver startet immer mit dem Netzwerk. RCON, Query und der Verwaltungsserver halten einen Server wach. Siehe [Tiefschlaf](../hosting.md#deep-sleep).

### Deine eigene Welt {#your-own-world}

Stoppe das Netzwerk und leg die Welt nach `servers/ID/world/`, mit ihrer `level.dat` direkt in `world`. Ohne `level.dat` erstellt Calcite dort eine neue Welt. Mehr über Welten von anderen Servern steht unter [Umzug von Vanilla oder Paper](vanilla.md).

### RCON auf mehreren Servern {#rcon-on-more-than-one-server}

Jeder braucht einen eigenen Port:

```toml
[defaults]
enable-rcon = true
rcon.password = "nimm ein langes"

[servers.lobby]
rcon.port = 25575

[servers.survival]
rcon.port = 25576
```

## Was die Spieler sehen {#what-players-see}

- **Den Server wechseln.** Dafür verwenden sie [ein Plugin](#let-players-change-server) und sehen kurz den Ladebildschirm des Spiels. Ist der andere Server voll oder lässt er sie nicht hinein, bleiben sie, wo sie sind, und erfahren den Grund.
- **Zurückgeschickt werden.** Wer von einem Server gekickt oder gesperrt wird oder wessen Server stoppt oder abstürzt, landet auf dem Einstiegsserver und erfährt den Grund. Wer vom Einstiegsserver gekickt wird, wird getrennt.
- **Die Serverliste.** Sie zeigt die Spieler aller Server und als Höchstzahl die Summe der `max-players` aller Server.
- **Nur eine Anmeldung pro Konto.** Tritt ein Spieler mit demselben Konto noch einmal bei, wird seine erste Verbindung geschlossen, egal auf welchem Server sie ist.

Sonst teilen sich die Server nichts: Inventare, Operatoren, Sperren und Whitelists hat jeder Server für sich.

## Die Konsole {#the-console}

Jede Zeile beginnt mit dem Server, von dem sie kommt, etwa `[survival]`. Was du eingibst, geht an das Netzwerk, bis du einen Server auswählst.

| Befehl | Wirkung |
| --- | --- |
| `servers` | Listet die Server auf und zeigt, wie es um jeden steht |
| `use survival` | Schickt von da an alles, was du eingibst, an `survival` |
| `use network` | Kehrt zum Netzwerk zurück |
| `start survival`, `stop survival` | Startet oder stoppt einen Server. Stoppst du einen, bleibt er gestoppt, bis du ihn wieder startest |
| `restart survival`, `restart` | Startet einen Server neu, oder alle nacheinander. Die Spieler bleiben darauf |
| `update` | Installiert das neueste Calcite. Zuerst läuft ein Server damit, dann starten auch die anderen nacheinander neu. Die Spieler bleiben darauf |
| `stop` | Stoppt alles |

Um dich auf `survival` zum Operator zu machen, gib `use survival` und dann `op DeinName` ein.

`update` macht dasselbe, wenn du es bei einem einzelnen Server oder als `/update` im Spiel eingibst. Startet der neue Build nicht, bleiben die anderen Server bei dem, den sie haben. Das Netzwerk selbst, das den Port hält, wechselt zuletzt auf den neuen Build, und niemand wird getrennt. Alles Weitere, etwa `update check` und `update rollback`, steht unter [Updates und Upgrades](configuration.md#updates-and-upgrades).

`upgrade`, das auf eine neuere Minecraft-Version wechselt, und `update --plugins` gelten für einen einzelnen Server. Wähle ihn vorher mit `use`. `upgrade` tauscht das Programm ebenfalls für alle aus: Sichere vorher die anderen Server, halte danach das Netzwerk mit `stop` an und starte es wieder.

## Die Datei ändern {#changing-the-file}

Calcite liest `network.toml` beim Start des Netzwerks. Gib also `stop` ein und starte es wieder. `restart` liest die Datei nicht.

- **Eine Einstellung zu entfernen** macht sie nicht rückgängig: Der Server behält den letzten Wert. Trag stattdessen den Wert ein, den du haben willst.
- **Einen Server zu entfernen** löscht nie seinen Ordner.

## Wenn es nicht startet {#when-it-doesnt-start}

Calcite prüft zuerst die ganze Datei. Stimmt etwas nicht, ändert es nichts, startet nichts und listet jeden Fehler mit seiner Stelle auf:

```text
network.toml: servers.lobby.idel: there's no such setting here.
```

| Meldung | Was du tun kannst |
| --- | --- |
| `there's no such setting here` | Prüf die Schreibweise. Danach nennt die Zeile, was es gibt |
| `it's a game rule. Put it in rules` | Schreib sie als `rules = { pvp = false }` |
| `it's the network's` | Verschieb die Einstellung an den Anfang der Datei, unter dem Namen, den die Meldung nennt |
| `there's no [servers.lobby]` | `entry` nennt einen Server, der nicht in der Datei steht |
| `port 25575 is lobby's rcon.port already` | Gib jedem Server einen eigenen Port |
| `icon.png has to be a PNG of 64 by 64 pixels` | Ändere die Größe des Bildes oder speichere es als PNG |
