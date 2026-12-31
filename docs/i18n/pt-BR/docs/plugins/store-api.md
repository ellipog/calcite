---
title: API da loja de plugins
description: Pesquise e consulte a loja de plugins, baixe plugins e publique os seus a partir de um script, um bot, outro site ou um agente de IA.
---

# API da loja de plugins

A [loja de plugins](https://calcitemc.com/pt/plugins) tem uma API HTTP que responde em JSON. Para ler, você não precisa de conta nem de chave. Para publicar, precisa de uma chave de criador.

## Consultar a loja {#read-the-store}

| Solicitação | Resposta |
|---|---|
| `GET https://calcitemc.com/api/v1/listings` | A versão mais recente de cada plugin, por ID, [em páginas](#pages) |
| `GET https://calcitemc.com/api/v1/listings/<id>` | As versões de um plugin, da mais recente à mais antiga |
| `GET https://calcitemc.com/api/v1/search?q=<text>` | Os plugins que correspondem a uma [pesquisa](#search) |
| `GET https://calcitemc.com/api/v1/featured` | As seções da página inicial da loja, com os IDs dos plugins, e o evento em andamento, se houver |
| `GET https://calcitemc.com/api/v1/publishers/github/<account ID>` | O perfil de um criador que tenha um plugin na loja |
| `GET https://calcitemc.com/api/v1/ids/<id>/handovers` | Os registros assinados da transferência de um plugin para outro dono |
| `GET https://plugins.calcitemc.com/index.json` | A lista assinada de todas as versões, de onde os servidores instalam |
| `GET https://plugins.calcitemc.com/keys.json` | As chaves públicas que assinam essa lista |
| `GET https://plugins.calcitemc.com/blobs/<sha256>.calcite` | O arquivo de uma versão |

Páginas de outros sites podem consultar tudo isso pelo navegador, menos os arquivos das versões.

```sh
curl 'https://calcitemc.com/api/v1/search?q=worldedit&limit=5'
```

### O que uma ficha contém {#what-a-listing-has}

`listings`, `releases` e os resultados de pesquisa são listas de fichas como esta:

| Campo | O que é |
|---|---|
| `id` | O ID do plugin |
| `entry.name`, `entry.summary` | O nome e um resumo de uma linha |
| `entry.category`, `entry.tags` | A categoria e as tags. Novas categorias podem surgir, então trate uma que você não conheça como `other`. |
| `entry.approval.version` | O número da versão |
| `entry.approval.sha256`, `entry.approval.size` | O SHA-256 do arquivo e o tamanho em bytes |
| `entry.api_version` | A versão da API de plugins de que ele precisa |
| `entry.compatibility` | As versões do Minecraft com que funciona |
| `entry.capabilities` | As [capacidades](capabilities-and-budgets.md#capabilities) que ele pede |
| `entry.targets` | Os sistemas para os quais foi compilado |
| `publisher` | A conta do criador, como `provider` e `account_id` |
| `published` | Quando a versão foi publicada, em segundos Unix, por número de versão |
| `icon`, `gallery`, `video` | As imagens e o trailer, cada um com uma `url`. `icon` e `video` são null quando não há. |
| `description` | O Markdown da página. Só `/listings/<id>` traz esse texto; nos outros casos é null. |
| `translations` | O nome e o resumo em outros idiomas, por código de idioma |
| `downloads` | Os downloads de todas as versões somados |
| `trend` | A velocidade com que os downloads crescem, só para ordenar |

`entry` omite o que o plugin não tem, como `tags`. Novos campos podem surgir, então ignore os que você não conhece. `as_of`, ao lado da lista, é quando o `index.json` foi assinado pela última vez, em segundos Unix.

### Páginas {#pages}

`/listings` devolve 100 plugins por vez, ou até 1.000 com `limit`. Quando `next` não for null, envie o valor como `after` para receber a página seguinte:

```sh
curl 'https://calcitemc.com/api/v1/listings?limit=100&after=atlas'
```

### Pesquisa {#search}

Um plugin corresponde quando todas as palavras estão no nome, no ID, no nome do criador, no resumo ou nas tags. No port de um mod, os autores originais também contam. Primeiro vem o plugin cujo nome ou ID é exatamente o seu texto, depois os encontrados pelo nome, ID ou criador e, por último, os encontrados pelo resumo ou pelas tags. Em cada grupo, os mais baixados vêm primeiro. Sem `q`, você recebe os plugins mais baixados.

Uma pesquisa devolve até 50 plugins, ou menos com `limit`. Ela não tem páginas: `more` é `true` quando havia outros, então refine a pesquisa. O texto pode ter 200 bytes.

### Baixar uma versão {#download-a-release}

Coloque `entry.approval.sha256` no endereço do arquivo e depois confira o arquivo com esse valor:

```sh
sha=$(curl -fsS https://calcitemc.com/api/v1/listings/caledit | jq -r '.releases[0].entry.approval.sha256')
curl -fsS "https://plugins.calcitemc.com/blobs/$sha.calcite" -o caledit.calcite
echo "$sha  caledit.calcite" | sha256sum -c
```

Um arquivo nunca muda, então guarde-o em vez de baixar de novo. Cada download completo conta em `downloads`, mas só uma vez a cada 30 dias por versão e endereço IP. `HEAD` informa o tamanho e não conta. Para instalar um plugin em um servidor, use [`/plugin install`](../guide/installing-plugins.md), que também confere as assinaturas.

### Erros {#errors}

Um erro tem um código de status e um corpo como `{"error": "not_found", "message": "There's nothing at this address"}`. No código, verifique `error`. `message` é para pessoas, e o idioma segue `Accept-Language`.

| Status | `error` | Significado |
|---|---|---|
| 400 | `bad_request` | Um parâmetro não é válido |
| 401 | `signed_out` | O endereço exige uma conta |
| 404 | `not_found` | Esse plugin, criador, arquivo ou endereço não existe |
| 405 | `wrong_method` | O endereço usa outro método, indicado em `Allow` |
| 503 | `busy`, `unavailable` | Tente de novo mais tarde. Se a resposta tiver `Retry-After`, espere esse número de segundos. |

Fichas e pesquisas não ficam em cache para você, então guarde cada resposta por pelo menos um minuto em vez de consultar a cada visitante.

## Publicar {#publish}

Um administrador analisa cada versão antes de ela entrar na loja, como acontece com o Creator Studio. As de criadores verificados são publicadas na hora.

### Obter uma chave de criador {#get-a-creator-key}

Entre no [Creator Studio](https://calcitemc.com/pt/plugins/studio/publishing), abra **Publicação e MCP** e escolha **Nova chave**. A chave aparece uma única vez. Quem tiver a chave pode publicar em seu nome, então mantenha-a em segredo e revogue-a na mesma página se ela vazar. Você pode ter dez.

### Conectar um agente de IA {#connect-an-ai-agent}

A loja é um servidor MCP em `https://calcitemc.com/mcp`, via HTTP. Adicione-o ao seu agente com a chave como token Bearer. Muitos agentes usam este formato:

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

| Ferramentas | O que fazem |
|---|---|
| `list_projects`, `get_project`, `create_project`, `update_project`, `delete_project` | Seus rascunhos: nome, resumo, descrição, tags, links e traduções |
| `upload_release`, `list_releases`, `get_release`, `withdraw_release` | Enviar uma versão para análise e ler o estado e os comentários |
| `take_out_of_store` | Tirar da loja para sempre uma versão publicada ou o plugin inteiro |
| `list_media`, `upload_media`, `delete_media`, `order_media`, `focus_media` | O ícone, a galeria e o trailer |
| `list_events` | O que aconteceu com seus plugins desde um número que você informa |

[Publicar via MCP](packaging.md#publish-through-mcp) traz os detalhes de cada uma.

### Chamar a partir de um script {#call-it-from-a-script}

Cada chamada é um `POST` com uma solicitação JSON-RPC e não precisa de sessão:

```sh
curl https://calcitemc.com/mcp \
  -H "Authorization: Bearer $CALCITE_CREATOR_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_projects","arguments":{}}}'
```

O resultado fica em `result.structuredContent.data`. Quando uma ferramenta recusa, o status continua sendo 200, `result.isError` é `true` e `result.content[0].text` diz o motivo.

### Publicar pelo GitHub Actions {#publish-from-github-actions}

Crie primeiro o projeto no Creator Studio e salve sua chave como um segredo do repositório chamado `CALCITE_CREATOR_KEY`. Isto envia `package.calcite` para análise quando você faz push de uma tag:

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

[Como empacotar um plugin nativo](packaging.md) mostra como criar o `package.calcite`. A versão vem do `plugin.toml` dele, não da tag.

### Limites {#limits}

| O quê | Limite |
|---|---|
| Uma versão enviada via MCP | 50 MiB. Envie uma maior pelo Creator Studio. |
| Versões | 10 por hora e 40 por dia por conta |
| Imagens e trailers | 20 por hora e 60 por dia por conta |
| Rascunhos | 100 por conta |
