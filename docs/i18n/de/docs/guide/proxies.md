---
title: Hinter einem Proxy
description: So betreibst du Calcite hinter einem Velocity-Proxy mit Modern Forwarding.
---

# Hinter einem Proxy

Wie Paper unterstützt Calcite das Modern Forwarding von [Velocity](https://papermc.io/software/velocity). Der Proxy prüft das Konto jedes Spielers und leitet dessen Identitätsdaten weiter. Er signiert die Daten mit einem geheimen Schlüssel, den beide Seiten kennen.

## Einrichtung {#set-it-up}

Trage in der `velocity.toml` von Velocity Folgendes ein.

```toml
player-info-forwarding-mode = "modern"
```

In der `calcite.properties` von Calcite verwendest du als Wert für `velocity-secret` den Inhalt der Datei `forwarding.secret` von Velocity.

```properties
velocity-forwarding=true
velocity-secret=the text of forwarding.secret
```

Füge den Server anschließend wie gewohnt unter `[servers]` in Velocity hinzu. Gib den Port von Calcite nur für den Proxy frei. Bei aktivierter Weiterleitung lässt Calcite Spieler nur über diesen Proxy beitreten.

Spieler können Ressourcenpakete von Plugins nicht über den Proxy herunterladen. Falls deine Plugins solche Pakete anbieten, setze `plugin-resource-pack-url` auf eine für die Spieler erreichbare Adresse. Siehe [Ressourcenpakete von Plugins](configuration.md#plugin-resource-packs).

Dasselbe gilt für Webseiten von Plugins. Setze `plugin-web-url` auf eine Adresse, die Browser erreichen. Siehe [Webseiten von Plugins](configuration.md#plugin-web-pages).

## So funktioniert die Weiterleitung {#what-it-does}

- Nach der ersten Anmeldungsmeldung des Spielers fordert Calcite über `velocity:player_info` (Version 4) die Spielerdaten beim Proxy an und prüft die Signatur mit dem gemeinsamen Schlüssel.
- Calcite übernimmt die Adresse, die UUID, den Namen und den Skin, die der Proxy übermittelt. Im Log steht die übermittelte Adresse.
- Da der Proxy das Konto bereits geprüft hat, ignoriert Calcite `online-mode` und gibt die zugehörige Warnung nicht aus.
- Calcite ignoriert `login-throttle` und `pending-connections-per-address`, da alle Verbindungen von der Adresse des Proxys kommen.
- Velocity trennt Spieler, von denen 30 Sekunden lang nichts kommt, egal was in `resource-pack-load-seconds` steht. Wenn Spieler mit 1.12.2 und älter beim Laden eines Ressourcenpakets hinausfliegen, erhöhe auch `read-timeout` in `velocity.toml`.

Wer sich direkt mit dem Server verbindet und dabei den Proxy umgeht, erhält die Meldung `This server only lets players in through its Velocity proxy`. Wenn die Daten mit einem anderen Schlüssel signiert wurden oder nicht lesbar sind, lehnt Calcite die Verbindung ab und nennt den Grund im Log.

Ist `velocity-forwarding=true` gesetzt, aber kein `velocity-secret` angegeben, bricht Calcite den Start mit einem entsprechenden Logeintrag ab.

## Ältere Versionen {#older-versions}

Ein Plugin zur Protokollübersetzung kann auch Spielern mit älteren Minecraft-Versionen den Beitritt ermöglichen. Hinter Velocity müssen sie ihre Identität genauso nachweisen wie alle anderen. Calcite selbst fordert die Spielerdaten beim Proxy an und prüft die Signatur mit dem geheimen Schlüssel. Das Plugin passt nur das Format der Pakete an.

Wie das Modern Forwarding von Velocity setzt dies Minecraft 1.13 oder neuer voraus. Älteren Versionen fehlt das Paket für die Anfrage. Die Spieler erhalten die Meldung `This server only lets players in through its Velocity proxy, and that needs Minecraft 1.13 or newer`. Der Server protokolliert das im Log. Die Velocity-Modi `legacy` und `bungeeguard` funktionieren mit diesen Versionen, werden von Calcite aber nicht unterstützt. Bei `legacy` fehlt der Nachweis ganz. Bei `bungeeguard` wird nur ein Token mitgeschickt, das die Spielerdaten des Proxys nicht signiert.
