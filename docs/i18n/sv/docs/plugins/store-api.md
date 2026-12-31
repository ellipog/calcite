---
title: API för pluginbutiken
description: Sök i pluginbutiken, läs den, ladda ner pluginer och publicera dina egna från ett skript, en bot, en annan webbplats eller en AI-agent.
---

# API för pluginbutiken

[Pluginbutiken](https://calcitemc.com/sv/plugins) har ett HTTP-API som svarar med JSON. För att läsa behövs varken konto eller nyckel. För att publicera behövs en skaparnyckel.

## Läs butiken {#read-the-store}

| Förfrågan | Svar |
|---|---|
| `GET https://calcitemc.com/api/v1/listings` | Varje plugins nyaste utgåva, efter id, [i sidor](#pages) |
| `GET https://calcitemc.com/api/v1/listings/<id>` | En plugins utgåvor, nyaste först |
| `GET https://calcitemc.com/api/v1/search?q=<text>` | Pluginerna som matchar en [sökning](#search) |
| `GET https://calcitemc.com/api/v1/featured` | Hyllorna på butikens förstasida, med plugin-id:n, och ett eventuellt pågående evenemang |
| `GET https://calcitemc.com/api/v1/publishers/github/<account ID>` | Profilen för en skapare som har en plugin i butiken |
| `GET https://calcitemc.com/api/v1/ids/<id>/handovers` | De signerade posterna om att en plugin har fått en ny ägare |
| `GET https://plugins.calcitemc.com/index.json` | Den signerade listan över alla utgåvor, som servrar installerar från |
| `GET https://plugins.calcitemc.com/keys.json` | De publika nycklarna som listan är signerad med |
| `GET https://plugins.calcitemc.com/blobs/<sha256>.calcite` | En utgåvas fil |

Sidor på andra webbplatser kan hämta allt detta från webbläsaren, utom utgåvornas filer.

```sh
curl 'https://calcitemc.com/api/v1/search?q=worldedit&limit=5'
```

### Vad en post innehåller {#what-a-listing-has}

`listings`, `releases` och sökresultat är listor med sådana här poster:

| Fält | Vad det är |
|---|---|
| `id` | Pluginens id |
| `entry.name`, `entry.summary` | Namnet och en sammanfattning på en rad |
| `entry.category`, `entry.tags` | Kategorin och taggarna. Nya kategorier kan tillkomma, så behandla en du inte känner till som `other`. |
| `entry.approval.version` | Utgåvans version |
| `entry.approval.sha256`, `entry.approval.size` | Filens SHA-256 och storlek i byte |
| `entry.api_version` | Den version av plugin-API:t som den behöver |
| `entry.compatibility` | Minecraft-versionerna den fungerar med |
| `entry.capabilities` | De [behörigheter](capabilities-and-budgets.md#capabilities) den ber om |
| `entry.targets` | Systemen den är byggd för |
| `publisher` | Skaparens konto, som `provider` och `account_id` |
| `published` | När utgåvan publicerades, i Unix-sekunder, efter version |
| `icon`, `gallery`, `video` | Bilderna och trailern, var och en med en `url`. `icon` och `video` är null när de saknas. |
| `description` | Sidans Markdown. Bara `/listings/<id>` har den, annars är den null. |
| `translations` | Namn och sammanfattning på andra språk, efter språkkod |
| `downloads` | Nedladdningar av alla utgåvor tillsammans |
| `trend` | Hur snabbt nedladdningarna ökar, bara för sortering |

`entry` utelämnar det en plugin inte har, till exempel `tags`. Nya fält kan tillkomma, så bortse från dem du inte känner till. `as_of` bredvid listan är när `index.json` senast signerades, i Unix-sekunder.

### Sidor {#pages}

`/listings` ger 100 pluginer åt gången, eller upp till 1 000 med `limit`. När `next` inte är null skickar du värdet som `after` för att få nästa sida:

```sh
curl 'https://calcitemc.com/api/v1/listings?limit=100&after=atlas'
```

### Sökning {#search}

En plugin matchar när varje ord finns i dess namn, id, skaparens namn, sammanfattningen eller taggarna. För en port av en mod räknas även de ursprungliga skaparna. En plugin vars namn eller id är exakt din text kommer först, sedan träffar i namn, id eller skapare och sist de som hittades via sammanfattning eller taggar. I varje grupp kommer de mest nedladdade först. Utan `q` får du de mest nedladdade pluginerna.

En sökning ger upp till 50 pluginer, eller färre med `limit`. Den har inga sidor: `more` är `true` när det fanns fler, så gör sökningen snävare. Texten får vara 200 byte lång.

### Ladda ner en utgåva {#download-a-release}

Sätt in `entry.approval.sha256` i filens adress och kontrollera filen mot den efteråt:

```sh
sha=$(curl -fsS https://calcitemc.com/api/v1/listings/caledit | jq -r '.releases[0].entry.approval.sha256')
curl -fsS "https://plugins.calcitemc.com/blobs/$sha.calcite" -o caledit.calcite
echo "$sha  caledit.calcite" | sha256sum -c
```

En fil ändras aldrig, så spara den i stället för att ladda ner den igen. Varje fullständig nedladdning räknas i `downloads`, men bara en gång per utgåva från samma IP-adress under 30 dagar. `HEAD` ger storleken och räknas inte. Använd [`/plugin install`](../guide/installing-plugins.md) för att installera en plugin på en server. Det kontrollerar även signaturerna.

### Fel {#errors}

Ett fel har en statuskod och ett innehåll som `{"error": "not_found", "message": "There's nothing at this address"}`. Kontrollera `error` i kod. `message` är för människor, och språket följer `Accept-Language`.

| Status | `error` | Betydelse |
|---|---|---|
| 400 | `bad_request` | En parameter är ogiltig |
| 401 | `signed_out` | Adressen kräver ett konto |
| 404 | `not_found` | Pluginen, skaparen, filen eller adressen finns inte |
| 405 | `wrong_method` | Adressen använder en annan metod, som anges i `Allow` |
| 503 | `busy`, `unavailable` | Försök igen senare. Har svaret `Retry-After` väntar du så många sekunder. |

Poster och sökningar cachas inte åt dig, så spara ett svar i minst en minut i stället för att fråga för varje besökare.

## Publicera {#publish}

En administratör granskar varje utgåva innan den kommer in i butiken, precis som med Creator Studio. Utgåvor från verifierade skapare publiceras direkt.

### Skaffa en skaparnyckel {#get-a-creator-key}

Logga in i [Creator Studio](https://calcitemc.com/sv/plugins/studio/publishing), öppna **Publicering och MCP** och välj **Ny nyckel**. Nyckeln visas en gång. Alla som har den kan publicera som du, så håll den hemlig, och återkalla den på samma sida om den läcker ut. Du kan ha tio.

### Anslut en AI-agent {#connect-an-ai-agent}

Butiken är en MCP-server på `https://calcitemc.com/mcp`, över HTTP. Lägg till den i din agent med nyckeln som bearer-token. Många agenter använder den här formen:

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

| Verktyg | Vad de gör |
|---|---|
| `list_projects`, `get_project`, `create_project`, `update_project`, `delete_project` | Dina utkast: namn, sammanfattning, beskrivning, taggar, länkar och översättningar |
| `upload_release`, `list_releases`, `get_release`, `withdraw_release` | Skicka en utgåva för granskning och läs dess status och återkoppling |
| `take_out_of_store` | Ta ut en publicerad utgåva, eller hela pluginen, ur butiken för gott |
| `list_media`, `upload_media`, `delete_media`, `order_media`, `focus_media` | Ikonen, galleriet och trailern |
| `list_events` | Vad som har hänt med dina pluginer efter ett nummer du anger |

[Publicera via MCP](packaging.md#publish-through-mcp) har detaljerna om vart och ett.

### Anropa den från ett skript {#call-it-from-a-script}

Varje anrop är en `POST` med en JSON-RPC-förfrågan och behöver ingen session:

```sh
curl https://calcitemc.com/mcp \
  -H "Authorization: Bearer $CALCITE_CREATOR_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_projects","arguments":{}}}'
```

Resultatet finns i `result.structuredContent.data`. När ett verktyg nekar är statusen fortfarande 200, `result.isError` är `true` och `result.content[0].text` säger varför.

### Publicera från GitHub Actions {#publish-from-github-actions}

Skapa projektet i Creator Studio först och spara nyckeln som en hemlighet i repot med namnet `CALCITE_CREATOR_KEY`. Det här skickar `package.calcite` för granskning när du pushar en tagg:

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

[Paketering](packaging.md) visar hur du gör `package.calcite`. Versionen kommer från paketets `plugin.toml`, inte från taggen.

### Gränser {#limits}

| Vad | Gräns |
|---|---|
| En utgåva skickad via MCP | 50 MiB. Skicka en större i Creator Studio. |
| Utgåvor | 10 i timmen och 40 om dagen för varje konto |
| Bilder och trailrar | 20 i timmen och 60 om dagen för varje konto |
| Utkast | 100 för varje konto |
