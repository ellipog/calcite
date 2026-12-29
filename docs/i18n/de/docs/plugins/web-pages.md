---
title: Webseiten
description: Webseiten eines Programms auf dem Serverrechner unter der Adresse anbieten, über die Spieler beitreten.
---

# Webseiten

Ein Plugin kann Webseiten unter der Adresse anbieten, über die Spieler beitreten, etwa `http://play.example.org:25565/`. Der Serverbetreiber muss dafür keinen weiteren Port öffnen. Calcite leitet jede Anfrage an ein Programm auf demselben Rechner weiter und sendet dessen Antwort zurück. Das Programm kann vom Plugin gestartet werden oder beim Betreiber bereits laufen.

Die Aufrufe eines Plugins sind zu kurz, um Anfragen zu beantworten. Die Seiten kommen daher immer aus einem eigenen Programm. Prüfe mit `has_feature(FEATURE_WEB)`, ob die Funktion verfügbar ist, denn der Serverbetreiber kann sie ausschalten.

Dieses Plugin stellt die Seiten eines Programms unter `/stats/` bereit und teilt einem Spieler mit, wo sie sind:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Part, Source, Text}

@plugin(id: "stats", name: "Stats", version: "0.1.0")
pub struct Stats {
    pages: Pages
    stats: StatsLink
}

pub struct Pages {}

impl Part for Pages {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.web_route(String("/stats/"), String("127.0.0.1:8000"))
    }
}

@command("stats")
pub fn stats_link(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can get a link.")
    let url = try ctx.web_url(try ctx.player_connection(p), String("/stats/"))
    return Text.plain("Your stats: {url}")
}
```

Das Beispiel benötigt die Berechtigungen `commands` und `web`. Mit `require-trusted-plugins=true` muss das Plugin für `web` in `trusted-plugins` stehen oder die Berechtigung ausdrücklich erhalten. Denn damit erreicht jeder, der den Server erreicht, ein Programm, das zuvor nur dieser Rechner erreichen konnte.

Das [Beispiel Web Link](../../plugins/samples/README.md#web-link) liest Pfad und Adresse aus seiner Konfiguration und zeigt den Link so an, dass ein Spieler ihn anklicken kann.

## Routen {#routes}

`ctx.web_route(path, address)` leitet ab dann Anfragen unter `path` an `address`. Der Aufruf funktioniert in globalen Callbacks, auch in `part_load`.

- **Der Pfad** beginnt und endet mit `/`, etwa `/` oder `/stats/`. Passen mehrere Routen zu einer Anfrage, gilt der längste Pfad. Das Programm erhält den ganzen Pfad einschließlich `/stats/`.
- **Die Adresse** ist `127.0.0.1:<port>` oder `[::1]:<port>`. Adressen außerhalb dieses Rechners und Namen wie `localhost` werden nicht akzeptiert.
- **Nichts außerhalb der Route kommt durch.** Eine Anfrage erhält einen 400 und erreicht das Programm nie, wenn ein Teil ihres Pfads `.` oder `..` ist. Das gilt auch mit `\` statt `/`, in der Schreibweise `%2e`, `%2f`, `%5c` oder `%3b` und mit weiteren Zeichen nach einem `;`. Doppelt Kodiertes wie `%252e` wird unverändert weitergeleitet, weil es einmal dekodiert nur ein Name mit einem `%` ist. Dekodiere einen Pfad deshalb nie mehr als einmal.
- **Ein anderes Plugin kann einen Pfad unter deinem haben.** Hast du `/` oder `/map/`, kann ein anderes Plugin trotzdem `/map/admin/` belegen. Anfragen darunter gehen dann an dessen Programm. Nur genau derselbe Pfad wird mit `conflict` abgelehnt.
- **Legst du denselben Pfad erneut fest**, ändert sich seine Adresse. Eine leere Adresse gibt den Pfad auf.
- **Eine Route endet**, wenn ihr Plugin deaktiviert oder entladen wird. Nach einem Neuladen legt die neue Version ihre eigene fest. Setze sie daher in `part_load`. Offene Seiten bleiben offen, wenn Pfad und Adresse gleich bleiben.

| Fehler | Ursache |
| --- | --- |
| `bad_argument` | Der Pfad oder die Adresse ist unzulässig |
| `conflict` | Ein anderes Plugin hat den Pfad |
| `budget_exceeded` | Das Plugin hat bereits 32 Routen |

Antwortet unter der Adresse nichts, versucht Calcite es 2 Sekunden lang erneut. Danach erhalten Besucher einen 503 und eine Zeile mit dem Hinweis, dass die Seite noch nicht verfügbar ist. Ein Browser, der eine Seite öffnet, erhält stattdessen eine kleine Seite, die dasselbe sagt und es von selbst erneut versucht. Ein Plugin kann die Route also festlegen, bevor sein Programm bereit ist, und einen schnellen Neustart bemerkt niemand. Erneut gesendet werden nur Anfragen, die nichts ändern: `GET`, `HEAD` und `OPTIONS` ohne Inhalt.

Ein Programm, das eine Anfrage annimmt und die Verbindung ohne Antwort schließt, gilt als vorhanden. Deshalb wartet nur dieser Besucher. Calcite sendet die Anfrage innerhalb von etwa 1,5 Sekunden bis zu 3 weitere Male. Danach erhält der Besucher einen 502, oder dasselbe wie oben, wenn das Programm niemandem mehr geantwortet hat, seit es zuletzt nicht erreichbar war.

Dasselbe gilt für Besucher, die kommen, wenn bereits so viele Verbindungen bestehen wie möglich. Ein `EventSource` in einer Seite gibt nach einem 503 endgültig auf. Lass die Seite daher nach ein paar Sekunden einen neuen öffnen.

Antwortet ein Programm mit einem Statuscode außerhalb von 100 bis 599, erhält der Besucher stattdessen einen 502.

[Ressourcenpakete](resource-packs.md) laufen über denselben Port und haben Vorrang. Sie werden über ihren SHA-1 abgerufen und kommen den Seiten daher nicht in die Quere.

## Was das Programm erhält {#what-the-program-gets}

Das Programm spricht gewöhnliches HTTP/1.1. Über eine Verbindung können mehrere Anfragen kommen. Inhalte, Ereignisströme und WebSockets funktionieren alle. Nichts davon läuft im Tick des Servers, und ein langsames Programm bremst das Spiel nicht.

Calcite hält Verbindungen zum Programm offen und teilt sie zwischen den Besuchern auf. Das Programm darf daher nichts an eine Verbindung knüpfen, etwa wer angemeldet ist. Lass es Verbindungen ebenfalls offen halten. Jede neue Verbindung belegt eine Zeit lang einen der ausgehenden Ports des Rechners, und die braucht auch das Spiel. Calcite öffnet deshalb nach anfangs 64 höchstens 100 pro Sekunde. Weitere Anfragen warten, bis sie an der Reihe sind. Ein Programm, das die Verbindung nach jeder Antwort schließt, schafft daher nicht mehr als etwa 100 Antworten pro Sekunde.

Calcite entfernt, was ein Client über seine Herkunft angibt, und ergänzt eigene Header:

| Header | Inhalt |
| --- | --- |
| `X-Forwarded-For`, `X-Real-IP` | Die Adresse, von der sich der Besucher verbunden hat |
| `X-Forwarded-Host` | Host und Port aus der Adresszeile des Besuchers |
| `X-Forwarded-Proto` | `http`, oder `https`, wenn `plugin-web-url` eine `https://`-Adresse ist und der Besucher deren Host verwendet hat |
| `Forwarded` | Dieselben Angaben in der Schreibweise von RFC 7239 |

Jede Anfrage, die über Calcite kommt, enthält sie. Besucher können sie weder fälschen noch weglassen. Eine Anfrage ohne diese Header stammt von diesem Rechner, etwa vom Plugin selbst. So kann ein Programm manche Pfade seinem Plugin vorbehalten. Verwende zusätzlich ein Geheimnis, denn auch andere Programme auf dem Rechner können Anfragen senden.

Alle anderen Header kommen so an, wie der Besucher sie gesendet hat. Vertraue nie einem, den manche Proxys für die Adresse des Besuchers verwenden, etwa `True-Client-IP`, `CF-Connecting-IP` oder `X-Client-IP`. Jeder kann hineinschreiben, was er will. Prüfe, welchen Header dein Framework liest.

Calcite lehnt Anfragen ab, die sich auf mehr als eine Weise lesen lassen, etwa solche mit zwei Längenangaben. `Trailer`-Felder, `Expect` und jedes `Upgrade` außer dem eines WebSockets leitet es nicht weiter. Eine Anfrage mit Inhalt kommt mit `Connection: close` an, damit kein Teil des Inhalts als Anfrage durchgehen kann.

## Die Adresse {#the-address}

`ctx.web_url(connection, path)` liefert die Adresse einer Seite für einen Spieler. Sie enthält den Host, den dieser Spieler zum Beitreten eingegeben hat, weil dieser den Server nachweislich erreicht. Frage sie für jeden Spieler neu ab und speichere sie nicht. Der Pfad kann mit einer Abfrage und einem Fragment enden, etwa `/stats/me?tab=kills#top`. Der Aufruf funktioniert in regionalen, globalen und Netzwerk-Callbacks.

Hat der Serverbetreiber `plugin-web-url` gesetzt, beginnt jede Adresse stattdessen damit.

| Fehler | Ursache |
| --- | --- |
| `bad_argument` | Der Pfad kann kein Seitenpfad sein: Er beginnt nicht mit `/`, beginnt mit `//`, enthält einen `.`- oder `..`-Teil im Pfad (auch escapet), ist länger als 2048 Byte oder enthält ein Steuer- oder Nicht-ASCII-Zeichen oder ein verbotenes Zeichen wie ein Leerzeichen oder einen Backslash |
| `not_found` | Der Pfad liegt unter keiner Route des Plugins |
| `denied` | Die Adresse lässt sich nicht ermitteln: Der Server läuft hinter der Velocity-Weiterleitung, der Client hat einen Host gesendet, der weder ein einfacher Name noch eine IP-Adresse ist, oder nur dieser Rechner erreicht die Adresse in `plugin-web-bind`. Der Betreiber muss `plugin-web-url` setzen |

Seiten auf dem Spielport kommen über unverschlüsseltes HTTP. Jeder auf dem Weg kann sie mitlesen, auch Cookies. Setze ein Geheimnis für einen einzelnen Spieler hinter das `#`, denn diesen Teil senden Browser nicht, und lass es nur einmal gelten.

## Grenzen {#limits}

| Was | Grenze |
| --- | --- |
| Gleichzeitige Verbindungen | Insgesamt 1.000 und `plugin-web-connections-per-address` pro öffentlicher Adresse |
| Neue Verbindungen zu Programmen | 100 pro Sekunde für alle Plugins zusammen, nach anfangs 64. Eine Anfrage wartet höchstens 15 Sekunden auf eine |
| Kopf einer Anfrage | 16 KiB, innerhalb von 10 Sekunden |
| Inhalt einer Anfrage | Mindestens 1 KiB pro Sekunde, gemessen über eine Minute |
| Im Voraus gesendete Anfragen | 64 KiB auf einer Verbindung, während die vorherigen beantwortet werden |
| Beginn einer Antwort | 2 Minuten |
| Stille in einem Ereignisstrom oder WebSocket | 1 Stunde. Sende ab und zu etwas |
| Ein Besucher, der nichts abnimmt | 1 Minute |
| Besucher im Rückstand | 256 gleichzeitig, bei denen etwas seit über einer Sekunde wartet. Wer am längsten im Rückstand ist, wird zuerst getrennt |
| Arbeitsspeicher für Daten, die auf den Versand warten | 64 MiB für alle Seiten zusammen, 16 MiB pro öffentlicher Adresse und 8 MiB pro Verbindung |

Liest ein Besucher langsam, muss das Programm warten. Ein großer Download kommt trotzdem vollständig an. Unter Windows kann Calcite das Programm nicht warten lassen. Dort wird ein Besucher getrennt, der mehr als 8 MiB im Rückstand ist. Außerdem können Seiten auf dem Spielport dort auf einen laufenden Tick warten. Mit `plugin-web-bind` tun sie das nicht.

Was der Serverbetreiber einstellen kann, steht unter [Webseiten von Plugins](../guide/configuration.md#plugin-web-pages).

Referenz: [Webseiten](api/web.md).
