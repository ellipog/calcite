---
title: Paquetes de recursos
description: Publica paquetes de recursos desde un plugin y da a cada jugador la dirección para descargarlos.
---

# Paquetes de recursos

Un plugin puede publicar paquetes de recursos con el servidor en marcha. Los jugadores los descargan desde el mismo puerto en el que juegan, así que ni el plugin ni el dueño del servidor necesitan un servidor web. Comprueba `has_feature(FEATURE_RESOURCE_PACKS)` antes de depender de ello.

Este plugin publica una carpeta cuando arranca el servidor y le dice al jugador dónde descargarla:

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_WARN, RegionCtx}
import calcite.attrs.{command, io, on, plugin}
import calcite.kit.{Event, IoResult, PackSource, Source, Text, log, publish_pack}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    started: Started
    published: Published
    textures: Textures
}

@on("server_started")
pub fn started(ctx: GlobalCtx, _e: Event) ! AbiError {
    _ = try publish_pack(ctx, String("lobby"), PackSource.Folder(String("textures")), Published.callback())
}

@io
pub fn published(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if not r.ok { try log(ctx, LOG_LEVEL_WARN, "{r.pack_name}: {r.error}") }
}

@command("textures")
pub fn textures(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can download the pack.")
    let url = try ctx.resource_pack_url(try ctx.player_connection(p), String("lobby"))
    return Text.plain("Download: {url}")
}
```

Pon el paquete en `plugins/lobby/files/textures/`, con `pack.mcmeta` directamente en esa carpeta. El ejemplo necesita las capacidades `commands` y `events`. Publicar no necesita ninguna.

El [ejemplo Pack links](../../../../../plugins/samples/packlink/packlink.calx) publica varios paquetes y muestra cada uno como un enlace en el que el jugador puede hacer clic.

## Publicar {#publishing}

`kit.publish_pack(ctx, name, source, callback)` envuelve `resource_pack_publish`. Funciona en callbacks globales y regionales. El origen es uno de estos:

| Origen | El paquete es |
| --- | --- |
| `PackSource.File(path)` | Un zip terminado en `plugins/<id>/files/`, que se sirve tal cual |
| `PackSource.Folder(path)` | Una carpeta en ese mismo lugar, que Calcite comprime. Se omiten los archivos y carpetas cuyo nombre empieza por un punto |
| `PackSource.Zip(bytes)` | Un zip terminado que el plugin tiene en memoria |
| `PackSource.Files(files)` | Archivos que el plugin tiene en memoria, cada uno con su ruta en el paquete y sus bytes, que Calcite comprime |
| `PackSource.Bundle(path)` | Un zip terminado que viene con el plugin: `PackSource.Bundle(String("lobby.zip"))` es `assets/lobby.zip` en su archivo `.calcite`. Ponlo directamente en `assets/`: lo que hay en una carpeta de dentro se ofrece a todos los jugadores. Necesita Calcite 1.2 |

El trabajo se hace fuera del tick, y el callback de [`@io`](async-io.md) se ejecuta cuando el paquete está disponible. Entonces `r.pack` tiene su SHA-1, su tamaño y la ruta en la que termina su dirección. Si falló, `r.ok` es false y `r.error` dice por qué. `r.pack_name` es el nombre del paquete en ambos casos.

- El nombre es propio del plugin: de 1 a 64 caracteres entre `a` y `z`, `0` y `9`, `_`, `-` y `.`. Dos plugins pueden usar el mismo nombre.
- Al publicar de nuevo un nombre, su paquete se sustituye cuando el nuevo está listo. Si el nuevo falla, el anterior sigue disponible.
- Un paquete puede ocupar 250 MiB (128 MiB si viene del `assets/` del propio plugin). Un plugin puede tener 128 paquetes, 1 GiB en total.
- El navegador guarda el paquete como `<name>.zip`. Indica `file_name` para elegir otro nombre.
- Los paquetes se conservan al recargar el plugin y en un reinicio en caliente. Tras un arranque normal hay que publicarlos otra vez.

Calcite sirve una copia propia, así que el plugin puede cambiar o borrar sus archivos después. Las copias están en `cache/plugins/packs/`. Cada una se borra cuando su paquete se sustituye o se retira, o cuando el plugin se descarga de memoria, y todas cuando se detiene el servidor. Al quitar un plugin no queda ninguna.

`kit.packs(ctx)` enumera lo que el plugin tiene publicado (`resource_pack_list`). `ctx.resource_pack_withdraw(name)` retira un paquete, y un nombre vacío los retira todos. Una descarga que ya ha empezado termina. Los jugadores que han cargado el paquete lo conservan.

## La dirección {#the-address}

`ctx.resource_pack_url(connection, name)` da la dirección para un jugador, como `http://play.example.org:25565/<sha1>.zip`. Lleva el host y el puerto que ese jugador escribió para entrar, porque se sabe que llegan al servidor. Pídela de nuevo para cada jugador y no la guardes. Funciona en callbacks regionales, globales y de red, y en la llamada `frame` de un [traductor](raw-packets.md#protocol-translation-and-connection-state).

Si el dueño del servidor ha configurado `plugin-resource-pack-url`, todas las direcciones empiezan por ella.

| Error | Motivo |
| --- | --- |
| `not_found` | El plugin no tiene ningún paquete con ese nombre, o aún no está disponible |
| `denied` | No se puede saber la dirección, porque el servidor está detrás del reenvío de Velocity o el cliente envió un host que no es un nombre normal ni una dirección IP. El dueño tiene que configurar `plugin-resource-pack-url` |

La dirección contiene el SHA-1 del paquete, así que un paquete modificado recibe una dirección nueva y un cliente nunca toma una copia antigua por la nueva. Una petición con la cabecera HTTP `Range` recibe esa parte del paquete. La dirección no es secreta. Cualquiera que la tenga puede descargar el paquete, así que no incluyas nada que los jugadores no deban ver.

Calcite no ofrece a nadie un paquete publicado. El plugin decide quién recibe la dirección y cómo.

## Un paquete para todos los jugadores {#a-pack-for-every-player}

Si todos los jugadores deben tener el paquete, el plugin no necesita código para ello. Pon los archivos en la carpeta `assets/` del plugin, dentro de una carpeta para su espacio de nombres como en cualquier paquete de recursos, por ejemplo `assets/lobby/textures/item/wand.png`. No incluyas `pack.mcmeta`. Calcite combina las carpetas `assets/` de todos los plugins en un solo paquete y lo ofrece a cada jugador que entra, que puede rechazarlo. No forman parte de él los archivos que están directamente en `assets/` ni los que `description_file` y `translations_file` indican para el [directorio](packaging.md).

El dueño del servidor puede desactivar este paquete o servir los paquetes desde otra dirección: consulta [Paquetes de recursos de plugins](../guide/configuration.md#plugin-resource-packs).

Referencia: [paquetes de recursos](api/resource_pack.md).
