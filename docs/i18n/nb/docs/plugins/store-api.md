---
title: API for pluginbutikken
description: Søk i pluginbutikken, les den, last ned plugins og publiser dine egne fra et skript, en bot, et annet nettsted eller en AI-agent.
---

# API for pluginbutikken

[Pluginbutikken](https://calcitemc.com/nb/plugins) har et HTTP-API som svarer med JSON. Du trenger verken konto eller nøkkel for å lese. For å publisere trenger du en utviklernøkkel.

## Les butikken {#read-the-store}

| Forespørsel | Svar |
|---|---|
| `GET https://calcitemc.com/api/v1/listings` | Den nyeste utgaven av hver plugin, sortert etter ID, [i sider](#pages) |
| `GET https://calcitemc.com/api/v1/listings/<id>` | Utgavene av én plugin, nyeste først |
| `GET https://calcitemc.com/api/v1/search?q=<text>` | Plugins som passer til et [søk](#search) |
| `GET https://calcitemc.com/api/v1/featured` | Hyllene på forsiden av butikken, med plugin-ID-er, og et eventuelt pågående arrangement |
| `GET https://calcitemc.com/api/v1/publishers/github/<account ID>` | Profilen til en utvikler som har en plugin i butikken |
| `GET https://calcitemc.com/api/v1/ids/<id>/handovers` | Signerte oppføringer om at en plugin har fått ny eier |
| `GET https://plugins.calcitemc.com/index.json` | Den signerte listen over alle utgaver, som servere installerer fra |
| `GET https://plugins.calcitemc.com/keys.json` | De offentlige nøklene listen er signert med |
| `GET https://plugins.calcitemc.com/blobs/<sha256>.calcite` | Filen til en utgave |

Sider på andre nettsteder kan hente alt dette fra nettleseren, bortsett fra filene til utgavene.

```sh
curl 'https://calcitemc.com/api/v1/search?q=worldedit&limit=5'
```

### Hva en oppføring inneholder {#what-a-listing-has}

`listings`, `releases` og søkeresultater er lister med slike oppføringer:

| Felt | Hva det er |
|---|---|
| `id` | ID-en til pluginen |
| `entry.name`, `entry.summary` | Navnet og et sammendrag på én linje |
| `entry.category`, `entry.tags` | Kategorien og taggene. Det kan komme nye kategorier, så behandle en du ikke kjenner, som `other`. |
| `entry.approval.version` | Versjonen av utgaven |
| `entry.approval.sha256`, `entry.approval.size` | SHA-256 for filen og størrelsen i byte |
| `entry.api_version` | Versjonen av plugin-API-et den trenger |
| `entry.compatibility` | Minecraft-versjonene den virker med |
| `entry.capabilities` | [Rettighetene](capabilities-and-budgets.md#capabilities) den ber om |
| `entry.targets` | Systemene den er bygd for |
| `publisher` | Kontoen til utvikleren, som `provider` og `account_id` |
| `published` | Når utgaven ble publisert, i Unix-sekunder, etter versjon |
| `icon`, `gallery`, `video` | Bildene og traileren, hver med en `url`. `icon` og `video` er null når de mangler. |
| `description` | Markdown-teksten på siden. Bare `/listings/<id>` har den, ellers er den null. |
| `translations` | Navn og sammendrag på andre språk, etter språkkode |
| `downloads` | Nedlastinger av alle utgavene til sammen |
| `trend` | Hvor raskt nedlastingene øker, bare til sortering |

`entry` utelater det en plugin ikke har, for eksempel `tags`. Det kan komme nye felter, så se bort fra dem du ikke kjenner. `as_of` ved siden av listen er når `index.json` sist ble signert, i Unix-sekunder.

### Sider {#pages}

`/listings` gir 100 plugins om gangen, eller opptil 1000 med `limit`. Når `next` ikke er null, sender du verdien som `after` for å få neste side:

```sh
curl 'https://calcitemc.com/api/v1/listings?limit=100&after=atlas'
```

### Søk {#search}

En plugin passer når hvert ord finnes i navnet, ID-en, navnet på utvikleren, sammendraget eller taggene. For en port av en mod teller også de opprinnelige utviklerne. En plugin med nøyaktig teksten din som navn eller ID kommer først, deretter treff i navn, ID eller utvikler, og til slutt de som ble funnet via sammendrag eller tagger. I hver gruppe kommer de mest nedlastede først. Uten `q` får du de mest nedlastede pluginene.

Et søk gir opptil 50 plugins, eller færre med `limit`. Det har ingen sider: `more` er `true` når det fantes flere, så gjør søket smalere. Teksten kan være på 200 byte.

### Last ned en utgave {#download-a-release}

Sett `entry.approval.sha256` inn i adressen til filen, og sjekk filen mot den etterpå:

```sh
sha=$(curl -fsS https://calcitemc.com/api/v1/listings/caledit | jq -r '.releases[0].entry.approval.sha256')
curl -fsS "https://plugins.calcitemc.com/blobs/$sha.calcite" -o caledit.calcite
echo "$sha  caledit.calcite" | sha256sum -c
```

En fil endres aldri, så ta vare på den i stedet for å laste den ned på nytt. Hver fullførte nedlasting telles i `downloads`, men bare én gang per utgave fra samme IP-adresse i løpet av 30 dager. `HEAD` gir størrelsen og telles ikke. Bruk [`/plugin install`](../guide/installing-plugins.md) for å installere en plugin på en server. Den sjekker også signaturene.

### Feil {#errors}

En feil har en statuskode og et innhold som `{"error": "not_found", "message": "There's nothing at this address"}`. Sjekk `error` i kode. `message` er for mennesker, og språket følger `Accept-Language`.

| Status | `error` | Betydning |
|---|---|---|
| 400 | `bad_request` | En parameter er ugyldig |
| 401 | `signed_out` | Adressen krever en konto |
| 404 | `not_found` | Pluginen, utvikleren, filen eller adressen finnes ikke |
| 405 | `wrong_method` | Adressen bruker en annen metode, oppgitt i `Allow` |
| 503 | `busy`, `unavailable` | Prøv igjen senere. Har svaret `Retry-After`, venter du så mange sekunder. |

Oppføringer og søk mellomlagres ikke for deg, så ta vare på et svar i minst et minutt i stedet for å spørre for hver besøkende.

## Publiser {#publish}

En administrator vurderer hver utgave før den kommer i butikken, slik som med Creator Studio. Utgaver fra verifiserte utviklere publiseres med en gang.

### Skaff en utviklernøkkel {#get-a-creator-key}

Logg inn i [Creator Studio](https://calcitemc.com/nb/plugins/studio/publishing), åpne **Publisering og MCP** og velg **Ny nøkkel**. Nøkkelen vises én gang. Alle som har den, kan publisere som deg, så hold den hemmelig, og trekk den tilbake på samme side hvis den kommer på avveie. Du kan ha ti.

### Koble til en AI-agent {#connect-an-ai-agent}

Butikken er en MCP-server på `https://calcitemc.com/mcp`, over HTTP. Legg den til i agenten din med nøkkelen som bearer-token. Mange agenter bruker denne formen:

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

| Verktøy | Hva de gjør |
|---|---|
| `list_projects`, `get_project`, `create_project`, `update_project`, `delete_project` | Utkastene dine: navn, sammendrag, beskrivelse, tagger, lenker og oversettelser |
| `upload_release`, `list_releases`, `get_release`, `withdraw_release` | Send en utgave til vurdering, og les status og tilbakemelding |
| `take_out_of_store` | Ta en publisert utgave, eller hele pluginen, ut av butikken for godt |
| `list_media`, `upload_media`, `delete_media`, `order_media`, `focus_media` | Ikonet, galleriet og traileren |
| `list_events` | Hva som har skjedd med pluginene dine etter et nummer du oppgir |

[Publiser via MCP](packaging.md#publish-through-mcp) har detaljene om hvert av dem.

### Bruk den fra et skript {#call-it-from-a-script}

Hvert kall er én `POST` med en JSON-RPC-forespørsel, og trenger ingen økt:

```sh
curl https://calcitemc.com/mcp \
  -H "Authorization: Bearer $CALCITE_CREATOR_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_projects","arguments":{}}}'
```

Resultatet ligger i `result.structuredContent.data`. Når et verktøy avslår, er statusen fortsatt 200, `result.isError` er `true`, og `result.content[0].text` sier hvorfor.

### Publiser fra GitHub Actions {#publish-from-github-actions}

Opprett prosjektet i Creator Studio først, og lagre nøkkelen som en hemmelighet i repoet med navnet `CALCITE_CREATOR_KEY`. Dette sender `package.calcite` til vurdering når du pusher en tag:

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

[Pakking](packaging.md) viser hvordan du lager `package.calcite`. Versjonen kommer fra `plugin.toml` i pakken, ikke fra taggen.

### Grenser {#limits}

| Hva | Grense |
|---|---|
| En utgave sendt over MCP | 50 MiB. Send en større i Creator Studio. |
| Utgaver | 10 i timen og 40 om dagen for hver konto |
| Bilder og trailere | 20 i timen og 60 om dagen for hver konto |
| Utkast | 100 for hver konto |
