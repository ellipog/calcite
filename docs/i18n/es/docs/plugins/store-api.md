---
title: API de la tienda de plugins
description: Busca y consulta la tienda de plugins, descarga plugins y publica los tuyos desde un script, un bot, otro sitio web o un agente de IA.
---

# API de la tienda de plugins

La [tienda de plugins](https://calcitemc.com/es/plugins) tiene una API HTTP que responde en JSON. Para leer no hace falta cuenta ni clave. Para publicar necesitas una clave de creador.

## Consultar la tienda {#read-the-store}

| Solicitud | Respuesta |
|---|---|
| `GET https://calcitemc.com/api/v1/listings` | La versión más reciente de cada plugin, por ID, [en páginas](#pages) |
| `GET https://calcitemc.com/api/v1/listings/<id>` | Las versiones de un plugin, de la más reciente a la más antigua |
| `GET https://calcitemc.com/api/v1/search?q=<text>` | Los plugins que coinciden con una [búsqueda](#search) |
| `GET https://calcitemc.com/api/v1/featured` | Las secciones de la portada de la tienda, con los ID de los plugins, y el evento en curso si lo hay |
| `GET https://calcitemc.com/api/v1/publishers/github/<account ID>` | El perfil de un creador que tenga un plugin en la tienda |
| `GET https://calcitemc.com/api/v1/ids/<id>/handovers` | Los registros firmados del traspaso de un plugin a otro dueño |
| `GET https://plugins.calcitemc.com/index.json` | La lista firmada de todas las versiones, desde la que instalan los servidores |
| `GET https://plugins.calcitemc.com/keys.json` | Las claves públicas con las que se firma esa lista |
| `GET https://plugins.calcitemc.com/blobs/<sha256>.calcite` | El archivo de una versión |

Las páginas de otros sitios web pueden consultar todo esto desde el navegador, salvo los archivos de las versiones.

```sh
curl 'https://calcitemc.com/api/v1/search?q=worldedit&limit=5'
```

### Qué contiene una ficha {#what-a-listing-has}

`listings`, `releases` y los resultados de búsqueda son listas de fichas como esta:

| Campo | Qué es |
|---|---|
| `id` | El ID del plugin |
| `entry.name`, `entry.summary` | El nombre y un resumen de una línea |
| `entry.category`, `entry.tags` | La categoría y las etiquetas. Pueden añadirse categorías nuevas, así que trata una que no conozcas como `other`. |
| `entry.approval.version` | El número de versión |
| `entry.approval.sha256`, `entry.approval.size` | El SHA-256 del archivo y su tamaño en bytes |
| `entry.api_version` | La versión de la API de plugins que necesita |
| `entry.compatibility` | Las versiones de Minecraft con las que funciona |
| `entry.capabilities` | Las [capacidades](capabilities-and-budgets.md#capabilities) que pide |
| `entry.targets` | Los sistemas para los que está compilado |
| `publisher` | La cuenta del creador, como `provider` y `account_id` |
| `published` | Cuándo se publicó la versión, en segundos Unix, por número de versión |
| `icon`, `gallery`, `video` | Las imágenes y el tráiler, cada uno con una `url`. `icon` y `video` son null si no hay. |
| `description` | El Markdown de su página. Solo lo incluye `/listings/<id>`; en los demás casos es null. |
| `translations` | El nombre y el resumen en otros idiomas, por código de idioma |
| `downloads` | Las descargas de todas sus versiones juntas |
| `trend` | Lo rápido que suben las descargas, solo para ordenar |

`entry` omite lo que un plugin no tiene, como `tags`. Pueden añadirse campos nuevos, así que ignora los que no conozcas. `as_of`, junto a la lista, indica cuándo se firmó `index.json` por última vez, en segundos Unix.

### Páginas {#pages}

`/listings` devuelve 100 plugins cada vez, o hasta 1000 con `limit`. Cuando `next` no es null, envíalo como `after` para obtener la página siguiente:

```sh
curl 'https://calcitemc.com/api/v1/listings?limit=100&after=atlas'
```

### Búsqueda {#search}

Un plugin coincide cuando todas las palabras están en su nombre, su ID, el nombre de su creador, el resumen o las etiquetas. En la adaptación de un mod también cuentan los autores originales. Primero sale el plugin cuyo nombre o ID es exactamente tu texto, después las coincidencias en el nombre, el ID o el creador y al final las encontradas por el resumen o las etiquetas. Dentro de cada grupo van primero los más descargados. Sin `q` obtienes los plugins más descargados.

Una búsqueda devuelve hasta 50 plugins, o menos con `limit`. No tiene páginas: `more` es `true` cuando había más, así que afina la búsqueda. El texto puede ocupar 200 bytes.

### Descargar una versión {#download-a-release}

Pon `entry.approval.sha256` en la dirección del archivo y compruébalo después con ese mismo valor:

```sh
sha=$(curl -fsS https://calcitemc.com/api/v1/listings/caledit | jq -r '.releases[0].entry.approval.sha256')
curl -fsS "https://plugins.calcitemc.com/blobs/$sha.calcite" -o caledit.calcite
echo "$sha  caledit.calcite" | sha256sum -c
```

Un archivo nunca cambia, así que guárdalo en lugar de volver a descargarlo. Cada descarga completa cuenta en `downloads`, pero solo una vez cada 30 días por versión y dirección IP. `HEAD` devuelve el tamaño y no cuenta. Para instalar un plugin en un servidor usa [`/plugin install`](../guide/installing-plugins.md), que también comprueba las firmas.

### Errores {#errors}

Un error tiene un código de estado y un cuerpo como `{"error": "not_found", "message": "There's nothing at this address"}`. En tu código, comprueba `error`. `message` es para las personas y su idioma depende de `Accept-Language`.

| Estado | `error` | Significado |
|---|---|---|
| 400 | `bad_request` | Un parámetro no es válido |
| 401 | `signed_out` | La dirección requiere una cuenta |
| 404 | `not_found` | No existe ese plugin, creador, archivo o dirección |
| 405 | `wrong_method` | La dirección usa otro método, indicado en `Allow` |
| 503 | `busy`, `unavailable` | Vuelve a intentarlo más tarde. Si la respuesta incluye `Retry-After`, espera esos segundos. |

Las fichas y las búsquedas no se guardan en caché por ti, así que conserva cada respuesta al menos un minuto en lugar de consultar por cada visitante.

## Publicar {#publish}

Un administrador revisa cada versión antes de que llegue a la tienda, igual que con Creator Studio. Las de los creadores verificados se publican al momento.

### Conseguir una clave de creador {#get-a-creator-key}

Inicia sesión en [Creator Studio](https://calcitemc.com/es/plugins/studio/publishing), abre **Publicación y MCP** y elige **Nueva clave**. La clave se muestra una sola vez. Quien la tenga puede publicar en tu nombre, así que mantenla en secreto y revócala en la misma página si se filtra. Puedes tener diez.

### Conectar un agente de IA {#connect-an-ai-agent}

La tienda es un servidor MCP en `https://calcitemc.com/mcp`, sobre HTTP. Añádelo a tu agente con la clave como token Bearer. Muchos agentes usan este formato:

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

| Herramientas | Qué hacen |
|---|---|
| `list_projects`, `get_project`, `create_project`, `update_project`, `delete_project` | Tus borradores: nombre, resumen, descripción, etiquetas, enlaces y traducciones |
| `upload_release`, `list_releases`, `get_release`, `withdraw_release` | Enviar una versión a revisión y leer su estado y los comentarios |
| `take_out_of_store` | Sacar de la tienda para siempre una versión publicada o el plugin entero |
| `list_media`, `upload_media`, `delete_media`, `order_media`, `focus_media` | El icono, la galería y el tráiler |
| `list_events` | Lo que ha pasado con tus plugins desde un número que indiques |

[Publicar mediante MCP](packaging.md#publish-through-mcp) explica los detalles de cada una.

### Llamarla desde un script {#call-it-from-a-script}

Cada llamada es un `POST` con una solicitud JSON-RPC y no necesita sesión:

```sh
curl https://calcitemc.com/mcp \
  -H "Authorization: Bearer $CALCITE_CREATOR_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_projects","arguments":{}}}'
```

El resultado está en `result.structuredContent.data`. Cuando una herramienta rechaza algo, el estado sigue siendo 200, `result.isError` es `true` y `result.content[0].text` dice por qué.

### Publicar desde GitHub Actions {#publish-from-github-actions}

Crea primero el proyecto en Creator Studio y guarda tu clave como secreto del repositorio con el nombre `CALCITE_CREATOR_KEY`. Esto envía `package.calcite` a revisión cuando subes una etiqueta de Git:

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

[Empaquetar un plugin nativo](packaging.md) explica cómo crear `package.calcite`. La versión sale de su `plugin.toml`, no de la etiqueta.

### Límites {#limits}

| Qué | Límite |
|---|---|
| Una versión enviada por MCP | 50 MiB. Envía una más grande desde Creator Studio. |
| Versiones | 10 por hora y 40 al día por cuenta |
| Imágenes y tráileres | 20 por hora y 60 al día por cuenta |
| Borradores | 100 por cuenta |
