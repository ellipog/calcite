---
title: Egg für Pterodactyl und Pelican
description: Richte einen Minecraft-Server mit Calcite auf einem Pterodactyl- oder Pelican-Panel ein. Egg importieren, Server erstellen, Version wählen und aktualisieren.
---

# Egg für Pterodactyl und Pelican

Mit dem Egg von Calcite installiert, startet und stoppt ein Pterodactyl- oder Pelican-Panel den Server und zeigt seine Konsole an. Du brauchst ein Panel mit einem funktionierenden Node und ein Administratorkonto dafür. Betreibt ein Hosting-Anbieter das Panel, bitte ihn, das Egg zu importieren.

Diese Schritte wurden mit Pterodactyl 1.15.3 und 2.0.0 sowie mit Pelican 1.0.1 ausprobiert.

## 1. Das Egg importieren {#1-import-the-egg}

| Panel | Egg | Ort im Administrationsbereich |
| --- | --- | --- |
| Pterodactyl 2 | [Egg für Pterodactyl](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Eggs, dann Import egg |
| Pterodactyl 1 | [Egg für Pterodactyl](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Nests, dann Import Egg. Wähle ein Nest, zum Beispiel Minecraft |
| Pelican | [Egg für Pelican](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json) | Eggs, dann Import, dann URL |

Für Pterodactyl speicherst du das Egg als Datei und wählst diese Datei aus. Für Pelican fügst du die Adresse des Eggs ein.

## 2. Den Server erstellen {#2-create-the-server}

1. Erstelle im Administrationsbereich einen Server. Wähle den Besitzer, den Node und einen Port, den das Panel Allocation nennt.
2. Wähle das Egg Calcite.
3. Trage unter **Calcite build** `release` für die neueste stabile Version ein oder behalte `latest` für den neuesten Nightly-Build. Den Unterschied erklärt [Nightly-Builds und stabile Versionen](start.md#nightlies-and-stable-releases).
4. Lege die Grenzen für Arbeitsspeicher, Festplatte und CPU fest. 100 % CPU entsprechen einem Thread. In Pterodactyl bedeutet 0, dass es keine Grenze gibt.
5. Erstelle den Server. Das Panel lädt Calcite dann herunter und installiert es.

## 3. Den Server starten {#3-start-it}

1. Öffne den Server und klicke auf Start.
2. Beim ersten Mal zeigt das Panel die EULA von Minecraft. Wenn du zustimmst, klicke auf I Accept. Der Server startet dann.
3. Sobald in der Konsole `Done` steht, trittst du in Minecraft über die Adresse des Nodes und den Port des Servers bei, zum Beispiel `203.0.113.5:25565`.
4. Um Befehle im Spiel zu verwenden, gib in der Konsole des Panels `op` und deinen Spielernamen ein.

Die Schaltfläche Stop speichert die Welt und beendet den Server. `restart` in der Konsole startet ihn neu, während [die Spieler verbunden bleiben](../hosting.md#hot-restarts).

## Den Server aktualisieren {#update-it}

1. Sichere den Server und stoppe ihn.
2. Um zu einem anderen Build zu wechseln, ändere **Calcite build** unter Startup.
3. Installiere den Server unter Settings neu.
4. Starte ihn.

Die Neuinstallation ersetzt das Programm. Welt, Einstellungen und Plugins bleiben erhalten.

## Die Einstellungen ändern {#change-the-settings}

Ändere `server.properties` und `calcite.properties` unter Files und starte den Server neu. Die Einstellungen findest du unter [Konfiguration](configuration.md). Den Port gibt das Panel vor: Das Egg schreibt ihn bei jedem Start in `server.properties`.

Unter [Docker](docker.md#pterodactyl-and-pelican) stehen alle Variablen des Eggs, Hot Restarts in einen neuen Build und automatische Updates.
