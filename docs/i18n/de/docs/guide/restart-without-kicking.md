---
title: Minecraft-Server neu starten, ohne Spieler zu kicken
description: So startest oder aktualisierst du einen Minecraft-Server, während alle verbunden bleiben. Mit dem Befehl restart von Calcite oder mit einem Proxy oder /transfer auf Paper, Fabric und Vanilla.
---

# Minecraft-Server neu starten, ohne Spieler zu kicken

Wird ein Server mit Vanilla, Paper, Fabric oder NeoForge gestoppt, trennt er alle Spieler. Es gibt drei Wege, das zu vermeiden:

| Weg | Funktioniert mit | Was die Spieler sehen |
| --- | --- | --- |
| [Neustart in Calcite](#restart-calcite) | Calcite unter Linux und macOS | Eine kurze Pause. Sie bleiben in der Welt |
| [Ein Proxy und ein zweiter Server](#use-a-proxy-and-a-second-server) | Paper und Calcite, dazu Fabric oder Forge mit einer Mod dafür | Sie wechseln auf den zweiten Server und danach zurück |
| [`/transfer` und ein zweiter Server](#use-transfer-and-a-second-server) | Jeder Server der Java Edition seit Minecraft 1.20.5 | Sie verbinden sich mit dem zweiten Server und danach wieder mit dem ersten |

## Calcite neu starten {#restart-calcite}

Gib Folgendes in der Serverkonsole ein, oder `/restart` im Spiel als Operator mit Stufe 4:

```text
restart
```

Der neue Serverprozess startet, während der alte noch läuft. Sobald der neue bereit ist, speichert der alte die Welt und übergibt ihm die Verbindungen der Spieler. Niemand wird getrennt oder sieht einen Ladebildschirm. Mit zwei Spielern in einer kleinen Welt [dauerte die Pause 0,14 Sekunden](../hosting.md#how-long-it-takes). Sie dauert länger, wenn mehr zu speichern ist.

Den Spielern kann auffallen:

- Eine Truhe oder ein anderes offenes Fenster schließt sich.
- Wer gerade isst oder einen Bogen spannt, muss noch einmal anfangen.

Kann der neue Prozess nicht starten, läuft der alte mit allen Spielern weiter, und die Konsole nennt den Grund.

### Aktualisieren, ohne jemanden zu kicken {#update-without-kicking-anyone}

`update` installiert den neuesten Build von Calcite und startet ihn auf dieselbe Weise:

```text
update
```

Bei einer neuen Minecraft-Version ist das anders. `upgrade` stellt den Server darauf um, und die Spieler brauchen diese Version ebenfalls. Sie müssen also neu beitreten.

### Neustart zu einer festen Zeit {#restart-at-a-set-time}

Ist Calcite [als Dienst unter Linux installiert](start.md#install-it-with-one-command), führe `crontab -e` aus und füge diese Zeile hinzu. Der Server startet dann jeden Morgen um 5 Uhr neu:

```text
0 5 * * * ~/calcite/manage console restart
```

Für einen als root installierten Server nimmst du `sudo crontab -e` und `/usr/local/bin/calcite console restart`. In Docker, bei einem Container namens `calcite`:

```text
0 5 * * * docker kill --signal USR2 calcite
```

In Pterodactyl oder Pelican legst du einen Zeitplan an, der den Befehl `restart` sendet.

Hiermit wird der Server zuerst angehalten, und alle werden getrennt: `~/calcite/manage restart`, `systemctl restart`, `docker restart` und der Neustart-Knopf im Panel.

### Den Spielern Bescheid geben {#tell-players-about-it}

Die Spieler erfahren von einem Neustart nur, wenn du Folgendes in `calcite.properties` einträgst:

```properties
restart-messages=true
```

Dann sehen sie „Neustart läuft … gleich wieder da“ über der Schnellzugriffsleiste und danach „Wieder da! (Neustart in 312 ms)“. Du kannst [beide Texte ändern](../hosting.md#hot-restart-settings).

### Wann Spieler trotzdem neu beitreten müssen {#when-players-still-have-to-join-again}

- Unter Windows hält `restart` den Server an und startet ihn dann wieder.
- Wer sich beim Neustart gerade erst anmeldet, muss es noch einmal versuchen.
- Bei einigen Einstellungen und Plugins muss der Server zuerst anhalten, etwa bei `record-inputs` oder einem Plugin, das die Speicherung der Welt übernimmt. Siehe [Neustart nach dem Anhalten](../hosting.md#restarts-that-stop-first).

Nachdem du ein Plugin mit neuen Blöcken oder Gegenständen oder ein Datenpaket mit geänderten Biomen hinzugefügt hast, sehen die Spieler kurz einen Ladebildschirm. Sie bleiben aber verbunden.

## Ein Proxy und ein zweiter Server {#use-a-proxy-and-a-second-server}

Die Spieler verbinden sich mit dem Proxy, und der kann sie zwischen Servern verschieben. Du brauchst einen zweiten Server, der läuft, während der erste neu startet. Eine leere Welt genügt.

1. Richte [Velocity](https://docs.papermc.io/velocity/getting-started/) vor deinem Server ein. In der Dokumentation steht, [mit welchen Servern es funktioniert](https://docs.papermc.io/velocity/server-compatibility/) und welche Mods Fabric und Forge brauchen. Für Calcite siehe [Betrieb hinter einem Proxy](proxies.md).
2. Trage beide Server in `velocity.toml` ein. Wenn jemand beitritt oder von einem Server gekickt wird, probiert Velocity die Server in `try` der Reihe nach:

   ```toml
   [servers]
   survival = "127.0.0.1:30066"
   lobby = "127.0.0.1:30067"

   try = ["survival", "lobby"]
   ```

3. Gib vor dem Neustart `send all lobby` in der Konsole von Velocity ein. Wer beim Anhalten noch auf `survival` ist, landet ebenfalls auf `lobby`.
4. Starte den Server neu. Sobald er wieder läuft, gib `send all survival` ein.

## `/transfer` und ein zweiter Server {#use-transfer-and-a-second-server}

Ohne Proxy kann `/transfer` die Spieler auf einen anderen Server schicken. Sie müssen beide Adressen erreichen können.

1. Setze `accepts-transfers=true` in `server.properties` auf beiden Servern und starte sie einmal neu.
2. Gib vor dem Neustart Folgendes in der Konsole des ersten Servers ein, mit Adresse und Port des zweiten:

   ```text
   transfer lobby.example.com 25565 @a
   ```

3. Starte den ersten Server neu. Sobald er wieder läuft, schick alle über die Konsole des zweiten Servers zurück:

   ```text
   transfer play.example.com 25565 @a
   ```

## Änderungen ohne Neustart {#changes-that-dont-need-a-restart}

| Was du geändert hast | Gib stattdessen ein |
| --- | --- |
| Rezepte, Beutetabellen, Funktionen oder Fortschritte eines Datenpakets | `reload`, auf Paper `minecraft:reload` |
| `whitelist.json` | `whitelist reload` |
| Ein Plugin für Calcite | `plugin update <id>` oder [`plugin reload <id>`](../plugins/reloading.md). Der Server sagt Bescheid, wenn doch ein Neustart nötig ist |
