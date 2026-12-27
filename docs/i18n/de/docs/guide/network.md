---
title: Mehrere Server auf einem Port
description: Betreibe mit network.toml eine Lobby und weitere Minecraft-Server in einem einzigen Calcite. Mit Profilen, Servern, die stoppen, wenn niemand da ist, einem Servermenü, der Konsole und Hilfe bei Fehlern.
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
4. Tritt über die Adresse des Rechners bei. Du bist jetzt auf `lobby`. Gib `/server survival` ein, oder drück Esc und wähle **Server**.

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
| `[menu]` | Wie das Menü der Server aussieht, das die Spieler über Esc öffnen |
| `[defaults]` | Einstellungen für alle Server |
| `[profiles.NAME]` | Einstellungen für die Server, die sie anfordern. Den Namen wählst du selbst, und beliebig viele Server können dasselbe Profil verwenden |
| `[servers.ID]` | Ein einzelner Server. Die ID ist der Name seines Ordners und das, was die Spieler nach `/server` eingeben |

Eine Einstellung beim Server hat Vorrang vor der seines Profils, und die des Profils vor `[defaults]`. Das gilt für jede Einstellung einzeln. Ein Server kann also eine aus seinem Profil ändern und die übrigen behalten.

Eine ID hat 1 bis 32 Zeichen aus `a-z`, `0-9`, `_` und `-` und darf nicht `network` lauten.

## Ein Beispiel {#an-example}

```toml
entry = "lobby"
motd = "Unser Netzwerk"
icon = "icon.png"

[menu]
icon = "compass"
button = "Server wechseln"
title = "Wohin?"

[defaults]
view-distance = 10

[profiles.hub]
idle = true
tick-rate = 10
gamemode = "adventure"
difficulty = "peaceful"
menu-icon = "nether_star"
rules = { pvp = false, fall_damage = false }

[servers.lobby]
name = "Lobby"
profile = "hub"

[servers.lobby2]
name = "Zweite Lobby"
profile = "hub"
max-players = 50
menu = false

[servers.survival]
name = "Survival"
difficulty = "hard"
menu-icon = "iron_sword"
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
| `menu` | Bei `false` fehlt der Server im Menü. Mit `/server` kommt man trotzdem hin |
| `menu-icon` | Das [Icon](#icons) vor dem Namen des Servers im Menü. Standardmäßig keins |

Diese gelten nur für einen einzelnen Server:

| Einstellung | Wirkung |
| --- | --- |
| `name` | Was die Spieler sehen. Standardmäßig die ID |
| `profile` | Das Profil, das er verwendet |

`server-port`, `server-ip` und `online-mode` gehören dem Netzwerk, ein Server kann also keine eigenen haben. Dasselbe gilt für `velocity-forwarding`, `velocity-secret`, `crash-guard`, `crash-keep-players` und `record-inputs`.

## Das Menü {#the-menu}

Die Spieler öffnen es über Esc. Es hat eine Schaltfläche für jeden Server außer dem, auf dem sie gerade sind. Diese Einstellungen stehen unter `[menu]`, und du kannst jede davon weglassen:

| Einstellung | Wirkung |
| --- | --- |
| `button` | Der Text der Schaltfläche im Esc-Menü |
| `title` | Der Text oben im Menü |
| `icon` | Das [Icon](#icons) vor beiden Texten |

Ohne `button` oder `title` sehen die Spieler **Server** in ihrer eigenen Sprache. Ein Text, den du selbst schreibst, ist für alle gleich.

Gibt es im Esc-Menü weitere Schaltflächen dieser Art, etwa aus einem Datenpaket oder durch `bug-report-link`, zeigt das Spiel nur eine, die eine Liste mit allen öffnet.

### Icons {#icons}

Ein Icon ist so hoch wie der Text daneben. Es ist eines der Bilder aus dem Spiel selbst, die Spieler laden also nichts herunter. Für `icon` unter `[menu]` und für `menu-icon` hast du dieselbe Auswahl:

| Du schreibst | Die Spieler sehen |
| --- | --- |
| `"iron_sword"` | Einen Gegenstand, mit seinem Namen aus Befehlen wie `/give` |
| `"block/grass_block_side"` | Eine Seite eines Blocks, mit dem Namen ihres Bildes |
| `"player:Notch"` | Den Kopf eines Spielers |
| `""` | Kein Icon, für einen Server, dessen Profil eines hat |

- **Die meisten Blöcke haben kein flaches Bild**, sondern nur das dreidimensionale im Inventar. Calcite weist dich beim Start darauf hin, und du kannst stattdessen eine Seite des Blocks nehmen.
- **Namen nach `block/` oder `item/` werden nicht geprüft**, denn nur das Spiel hat die Bilder. Siehst du ein lila-schwarzes Quadrat, ist der Name falsch.

`icon` am Anfang der Datei ist etwas anderes: dein eigenes Bild in der Serverliste.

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

- **Den Server wechseln.** Sie geben `/server survival` ein oder öffnen das Menü über Esc. `/server` allein zeigt, wo sie sind und welche Server es gibt.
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
| `stop` | Stoppt alles |

Um dich auf `survival` zum Operator zu machen, gib `use survival` und dann `op DeinName` ein.

`update` und `upgrade` ersetzen das Programm, mit dem alle Server laufen, starten aber nur den Server neu, bei dem du sie eingibst. Gib danach `stop` ein und starte das Netzwerk wieder, damit alles mit dem neuen läuft.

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
| `stone is a block, which has no flat picture` | Nimm eine seiner Seiten, etwa `block/stone`, oder einen Gegenstand |
