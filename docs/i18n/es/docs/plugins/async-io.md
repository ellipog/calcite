---
title: Lecturas asíncronas de archivos
description: Cómo solicitar una lectura y reproducir el resultado en el host de plugins.
---

# Lecturas asíncronas de archivos

Al inicio de cada tick de juego, el servidor recoge las operaciones completadas y llama a `@io` por orden de identificador antes de `tick_start`. Activa `record-inputs` para reproducir los resultados.

El callback regional sigue la sesión del jugador que inició la solicitud. Si el jugador se desconecta, el callback recibe el resultado, pero pierde el acceso local a los jugadores de la región.

Solicita el permiso `files` (`CAP_FILES`) que exige la ABI con `capabilities = ["files"]` en `plugin.toml`. Escribe `hello` en `plugins/notes/files/note.txt`. Las rutas son relativas a `plugins/<id>/files/`. La lectura no envía datos, por eso se pasa `[]`.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN}
import calcite.attrs.{every, io, plugin}
import calcite.kit
import calcite.kit.{FileOp, IoResult}

@plugin(id: "notes", name: "Notes", version: "0.1.0")
pub struct Notes {
    refresh: Refresh
    loaded: Loaded
}

@every(ticks: 1200)
pub fn refresh(ctx: GlobalCtx) ! AbiError {
    _ = try kit.file(ctx, FileOp.Read, String("note.txt"), [], Loaded.callback())
}

@io
pub fn loaded(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if r.ok {
        try kit.log(ctx, LOG_LEVEL_INFO, "Read {r.data.len()} bytes")
    } else {
        try kit.log(ctx, LOG_LEVEL_WARN, String("Read failed"))
    }
}
```

## Solicitud y resultado {#submission-and-completion}

`refresh` solicita una lectura cada 1200 ticks. Si falta el permiso o la ruta no es válida (por ejemplo, `../note.txt`), `try` propaga un `AbiError` de inmediato. Si se rechaza la solicitud, no se llama al callback.

Si se acepta, recibes un `AsyncOp`, no los bytes. `@io` genera `Loaded.callback()` a partir de `loaded`. Incluye ambos componentes en `Notes`. Aquí las dos funciones usan `GlobalCtx`. Para una solicitud regional, usa `RegionCtx` en el callback. Las solicitudes regionales esperan en la cola hasta la barrera de sincronización.

Otro hilo lee el archivo fuera del hilo del tick. Al terminar, comprueba `r.ok` antes de usar `r.data`. Si el archivo no existe o supera los 16 MiB, `r.ok == false` y `r.error` indica el motivo. Un archivo vacío puede leerse correctamente.

Para cancelar, conserva el identificador y llama a `try kit.cancel_io(ctx, op)` desde el mismo plugin. Cuando la cancelación surte efecto, el host descarta los resultados que lleguen después. No deshace el trabajo ya realizado. El identificador de una lectura completada caduca en la siguiente recogida de resultados.

## Grabación y reproducción {#recording-and-replay}

Mientras haya operaciones en curso, en cada recogida (`ServiceHost.cut`) el `Link` que graba guarda un lote `PLUGIN_IO`, aunque esté vacío. Las entradas se ordenan por identificador de operación e incluyen ese identificador, el resultado codificado y una marca de fin. La reproducción asocia las mismas operaciones por identificador y devuelve cada lote en la misma recogida sin volver a leer el archivo.

Mantén las grabaciones en privado. Pueden contener el archivo completo y mensajes de error, aunque el plugin solo escriba el número de bytes en el registro.
