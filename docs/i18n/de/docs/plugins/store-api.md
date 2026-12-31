---
title: API des Plugin-Stores
description: Den Plugin-Store durchsuchen und auslesen, Plugins herunterladen und eigene veröffentlichen, per Skript, Bot, Website oder KI-Agent.
---

# API des Plugin-Stores

Der [Plugin-Store](https://calcitemc.com/de/plugins) hat eine HTTP-API, die mit JSON antwortet. Zum Lesen brauchst du weder Konto noch Schlüssel. Zum Veröffentlichen brauchst du einen Creator-Schlüssel.

## Den Store auslesen {#read-the-store}

| Anfrage | Antwort |
|---|---|
| `GET https://calcitemc.com/api/v1/listings` | Die neueste Version jedes Plugins, nach ID sortiert, [seitenweise](#pages) |
| `GET https://calcitemc.com/api/v1/listings/<id>` | Die Versionen eines Plugins, neueste zuerst |
| `GET https://calcitemc.com/api/v1/search?q=<text>` | Die Plugins, die zu einer [Suche](#search) passen |
| `GET https://calcitemc.com/api/v1/featured` | Die Regale auf der Startseite des Stores mit Plugin-IDs und gegebenenfalls das laufende Event |
| `GET https://calcitemc.com/api/v1/publishers/github/<account ID>` | Das Profil eines Creators, der ein Plugin im Store hat |
| `GET https://calcitemc.com/api/v1/ids/<id>/handovers` | Die signierten Nachweise über den Wechsel eines Plugins zu einem neuen Besitzer |
| `GET https://plugins.calcitemc.com/index.json` | Die signierte Liste aller Versionen, aus der Server installieren |
| `GET https://plugins.calcitemc.com/keys.json` | Die öffentlichen Schlüssel, mit denen die Liste signiert ist |
| `GET https://plugins.calcitemc.com/blobs/<sha256>.calcite` | Die Datei einer Version |

Seiten auf anderen Websites können all das direkt im Browser abrufen, nur nicht die Dateien der Versionen.

```sh
curl 'https://calcitemc.com/api/v1/search?q=worldedit&limit=5'
```

### Was ein Eintrag enthält {#what-a-listing-has}

`listings`, `releases` und Suchergebnisse sind Listen solcher Einträge:

| Feld | Inhalt |
|---|---|
| `id` | Die ID des Plugins |
| `entry.name`, `entry.summary` | Name und einzeilige Kurzfassung |
| `entry.category`, `entry.tags` | Kategorie und Tags. Es können neue Kategorien dazukommen. Behandle unbekannte wie `other`. |
| `entry.approval.version` | Die Versionsnummer |
| `entry.approval.sha256`, `entry.approval.size` | SHA-256 und Größe der Datei in Byte |
| `entry.api_version` | Die benötigte Version der Plugin-API |
| `entry.compatibility` | Die Minecraft-Versionen, mit denen es funktioniert |
| `entry.capabilities` | Die angeforderten [Berechtigungen](capabilities-and-budgets.md#capabilities) |
| `entry.targets` | Die Systeme, für die es kompiliert ist |
| `publisher` | Das Konto des Creators als `provider` und `account_id` |
| `published` | Zeitpunkt der Veröffentlichung in Unix-Sekunden, nach Version |
| `icon`, `gallery`, `video` | Bilder und Trailer, jeweils mit einer `url`. `icon` und `video` sind null, wenn es keine gibt. |
| `description` | Der Markdown-Text der Seite. Nur `/listings/<id>` enthält ihn, sonst ist er null. |
| `translations` | Name und Kurzfassung in anderen Sprachen, nach Sprachcode |
| `downloads` | Downloads aller Versionen zusammen |
| `trend` | Wie schnell die Downloads steigen, nur zum Sortieren |

In `entry` fehlt, was ein Plugin nicht hat, etwa `tags`. Es können neue Felder dazukommen. Ignoriere die, die du nicht kennst. `as_of` neben der Liste gibt in Unix-Sekunden an, wann `index.json` zuletzt signiert wurde.

### Seiten {#pages}

`/listings` liefert 100 Plugins auf einmal, mit `limit` bis zu 1.000. Ist `next` nicht null, schickst du den Wert als `after` mit, um die nächste Seite zu erhalten:

```sh
curl 'https://calcitemc.com/api/v1/listings?limit=100&after=atlas'
```

### Suche {#search}

Ein Plugin passt, wenn jedes Wort in seinem Namen, seiner ID, dem Namen des Creators, der Kurzfassung oder den Tags vorkommt. Bei der Portierung einer Mod zählen auch die ursprünglichen Autoren. Zuerst kommt ein Plugin, dessen Name oder ID genau deinem Text entspricht, dann Treffer in Name, ID oder Creator, zuletzt die über Kurzfassung oder Tags gefundenen. Innerhalb jeder Gruppe stehen die am häufigsten heruntergeladenen vorn. Ohne `q` erhältst du die am häufigsten heruntergeladenen Plugins.

Eine Suche liefert bis zu 50 Plugins, mit `limit` auch weniger. Seiten gibt es nicht: `more` ist `true`, wenn es weitere Treffer gab. Grenze die Suche dann ein. Der Text darf 200 Byte lang sein.

### Eine Version herunterladen {#download-a-release}

Setze `entry.approval.sha256` in die Adresse der Datei ein und prüfe die Datei danach damit:

```sh
sha=$(curl -fsS https://calcitemc.com/api/v1/listings/caledit | jq -r '.releases[0].entry.approval.sha256')
curl -fsS "https://plugins.calcitemc.com/blobs/$sha.calcite" -o caledit.calcite
echo "$sha  caledit.calcite" | sha256sum -c
```

Eine Datei ändert sich nie. Behalte sie also, statt sie erneut herunterzuladen. Jeder vollständige Download zählt in `downloads`, von derselben IP-Adresse aber nur einmal je Version in 30 Tagen. `HEAD` liefert die Größe und wird nicht gezählt. Um ein Plugin auf einem Server zu installieren, verwende [`/plugin install`](../guide/installing-plugins.md). Der Befehl prüft auch die Signaturen.

### Fehler {#errors}

Ein Fehler hat einen Statuscode und einen Inhalt wie `{"error": "not_found", "message": "There's nothing at this address"}`. Werte im Code `error` aus. `message` ist für Menschen gedacht, die Sprache richtet sich nach `Accept-Language`.

| Status | `error` | Bedeutung |
|---|---|---|
| 400 | `bad_request` | Ein Parameter ist ungültig |
| 401 | `signed_out` | Die Adresse erfordert ein Konto |
| 404 | `not_found` | Plugin, Creator, Datei oder Adresse gibt es nicht |
| 405 | `wrong_method` | Die Adresse erwartet eine andere Methode, siehe `Allow` |
| 503 | `busy`, `unavailable` | Versuche es später noch einmal. Enthält die Antwort `Retry-After`, warte so viele Sekunden. |

Einträge und Suchergebnisse werden nicht für dich zwischengespeichert. Behalte eine Antwort mindestens eine Minute, statt für jeden Besucher neu anzufragen.

## Veröffentlichen {#publish}

Wie bei Creator Studio prüft ein Administrator jede Version, bevor sie in den Store kommt. Versionen verifizierter Creator werden sofort veröffentlicht.

### Einen Creator-Schlüssel erstellen {#get-a-creator-key}

Melde dich in [Creator Studio](https://calcitemc.com/de/plugins/studio/publishing) an, öffne **Veröffentlichen und MCP** und wähle **Neuer Schlüssel**. Der Schlüssel wird einmal angezeigt. Wer ihn hat, kann in deinem Namen veröffentlichen. Halte ihn also geheim und widerrufe ihn auf derselben Seite, falls er in falsche Hände gerät. Du kannst zehn haben.

### Einen KI-Agenten verbinden {#connect-an-ai-agent}

Der Store ist ein MCP-Server unter `https://calcitemc.com/mcp`, über HTTP. Füge ihn deinem Agenten mit dem Schlüssel als Bearer-Token hinzu. Viele Agenten verwenden diese Form:

```json
{
  "mcpServers": {
    "calcite-store": {
      "type": "http",
      "url": "https://calcitemc.com/mcp",
      "headers": { "Authorization": "Bearer YOUR_CREATOR_KEY" }
    }
  }
}
```

| Tools | Was sie tun |
|---|---|
| `list_projects`, `get_project`, `create_project`, `update_project`, `delete_project` | Deine Entwürfe: Name, Kurzfassung, Beschreibung, Tags, Links und Übersetzungen |
| `upload_release`, `list_releases`, `get_release`, `withdraw_release` | Eine Version zur Prüfung einreichen und Status und Rückmeldung lesen |
| `take_out_of_store` | Eine veröffentlichte Version oder das ganze Plugin endgültig aus dem Store nehmen |
| `list_media`, `upload_media`, `delete_media`, `order_media`, `focus_media` | Icon, Galerie und Trailer |
| `list_events` | Was seit einer angegebenen Nummer mit deinen Plugins passiert ist |

[Über MCP veröffentlichen](packaging.md#publish-through-mcp) beschreibt sie im Einzelnen.

### Aus einem Skript aufrufen {#call-it-from-a-script}

Jeder Aufruf ist ein `POST` mit einer JSON-RPC-Anfrage und braucht keine Sitzung:

```sh
curl https://calcitemc.com/mcp \
  -H "Authorization: Bearer $CALCITE_CREATOR_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_projects","arguments":{}}}'
```

Das Ergebnis steht in `result.structuredContent.data`. Lehnt ein Tool ab, ist der Status trotzdem 200, `result.isError` ist `true` und `result.content[0].text` nennt den Grund.

### Aus GitHub Actions veröffentlichen {#publish-from-github-actions}

Lege das Projekt zuerst in Creator Studio an und speichere deinen Schlüssel als Repository-Secret mit dem Namen `CALCITE_CREATOR_KEY`. Das hier reicht `package.calcite` zur Prüfung ein, wenn du ein Tag pushst:

```yaml
name: Publish
on:
  push:
    tags: ["v*"]
permissions:
  contents: read
jobs:
  publish:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v4
      # Build your plugin and pack it as package.calcite here.
      - name: Send it to the store
        env:
          KEY: ${{ secrets.CALCITE_CREATOR_KEY }}
          PROJECT: hello
          TAG: ${{ github.ref_name }}
        run: |
          set -euo pipefail
          call() {
            curl -fsS https://calcitemc.com/mcp -H @<(printf 'Authorization: Bearer %s\n' "$KEY") \
              -H 'Content-Type: application/json' --data-binary @request.json > answer.json
            jq -e '.result and (.result.isError | not)' answer.json > /dev/null || { cat answer.json; exit 1; }
          }
          jq -n --arg project "$PROJECT" '{jsonrpc: "2.0", id: 1, method: "tools/call",
            params: {name: "get_project", arguments: {project: $project}}}' > request.json
          call
          revision=$(jq '.result.structuredContent.data.revision' answer.json)
          base64 -w0 package.calcite > bundle.txt
          jq -n --arg project "$PROJECT" --argjson revision "$revision" --arg tag "$TAG" --rawfile bundle bundle.txt \
            '{jsonrpc: "2.0", id: 2, method: "tools/call", params: {name: "upload_release",
            arguments: {project: $project, revision: $revision, tag: $tag, bundle: $bundle}}}' > request.json
          call
          jq '.result.structuredContent.data' answer.json
```

[Native Plugins paketieren](packaging.md) zeigt, wie du `package.calcite` erstellst. Die Version stammt aus der enthaltenen `plugin.toml`, nicht aus dem Tag.

### Grenzen {#limits}

| Was | Grenze |
|---|---|
| Eine über MCP gesendete Version | 50 MiB. Größere reichst du in Creator Studio ein. |
| Versionen | 10 pro Stunde und 40 pro Tag je Konto |
| Bilder und Trailer | 20 pro Stunde und 60 pro Tag je Konto |
| Entwürfe | 100 je Konto |
