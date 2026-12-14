---
title: Recargar en vivo
description: Poner la nueva versión de un plugin en un servidor en marcha con /calcite plugin reload, qué conserva y cuándo el servidor se niega.
---

# Recargar en vivo

`/calcite plugin reload <id>` pone la nueva versión de un plugin en marcha, tal como está ahora su archivo en `plugins/`, en lugar de la versión que se ejecuta, con los jugadores conectados. `/calcite plugin reload all` lo hace con cada plugin en marcha, en orden de carga. Pueden ejecutarlo los dueños del servidor (nivel de permiso 4) y la consola.

## Qué pasa

1. El comando responde al momento. La nueva versión se prepara fuera del tick: el host encuentra el archivo del plugin por su ID, lo comprueba y decide sus capacidades como hace un arranque, y extrae, compila o copia su biblioteca nativa, o compila su módulo WASM.
2. Al final de un tick se ejecuta el `on_unload` de la versión antigua y luego el `on_load` de la nueva.
3. Si sale bien, la nueva versión ocupa el lugar de la antigua en el orden de carga. Su función `@on_reload` se ejecuta con la versión a la que sustituyó, y los jugadores reciben el nuevo árbol de comandos.
4. Se avisa a los operadores de que se recargó, de qué versión a cuál y cuánto tardó el cambio, o de por qué no se recargó.

Si la nueva versión no llega a estar lista, o su `on_load` falla o da un fallo, la versión antigua sigue como estaba: se le devuelven sus comandos, nodos de permiso, tareas, eventos, reclamos de mobs y configuración, y se descarta lo que la nueva versión guardó o envió. Para entonces su `on_unload` ya se ejecutó, y no se vuelve a cargar, igual que cuando falla un reinicio en caliente.

## Qué conserva la nueva versión

| Se conserva | No se conserva |
| --- | --- |
| Los registros guardados y de sesión. Un registro guardado con una `version` anterior pasa por `@migrate` al leerse. | Los comandos y nodos de permiso. La nueva versión registra los suyos en `on_load`. |
| Los mensajes que esperan por él. | Las tareas programadas. La nueva versión programa las suyas. |
| Sus flujos aleatorios. | La E/S asíncrona que inició la versión antigua, que se cancela como la cancela una descarga. |
| Su lugar en el orden de carga, y los tipos de mob que vuelve a reclamar en `on_load`. | Los eventos a los que se suscribió. La nueva versión se suscribe en `on_load`. |
| Las metas que vuelve a añadir en `on_load` como las añadió la versión antigua, con la misma prioridad y los mismos controles y en el mismo orden. Conservan su lugar en los mobs, estén en marcha o no, y la nueva versión responde a sus llamadas. | Los cambios de metas. La nueva versión hace los suyos en `on_load`. Una meta que ya no añade, o que añade de otra forma, se quita de sus mobs en el siguiente tick sin una llamada a `stop`. |

La configuración se vuelve a leer antes del `on_load` de la nueva versión, así que `Config.get` devuelve lo que tiene ahora el archivo.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on_reload}
import calcite.kit.{log}

@on_reload
pub fn reloaded(ctx: GlobalCtx, previous: String) ! AbiError {
    try log(ctx, LOG_LEVEL_INFO, "replaced {previous}")
}
```

El struct de la función, con su nombre en `CamelCase` (`Reloaded` aquí), va en el struct `@plugin` con las demás partes del plugin.

## Cuándo se niega

El servidor se niega a recargar, y la versión antigua sigue funcionando, cuando:

- se están grabando o reproduciendo las entradas, porque una grabación no puede guardar el código nuevo de un plugin;
- el servidor se está deteniendo o reiniciando;
- ya se está preparando otra recarga;
- el plugin no está en marcha, su archivo ya no está, o dos archivos tienen su ID;
- la nueva versión no pasa las comprobaciones de un arranque: su versión de API o de protocolo, su confianza o su compilación;
- el plugin genera terreno, exporta servicios, o registra contenido o hooks de red que los clientes reciben al entrar;
- a la nueva versión se le conceden otras capacidades o no tiene la misma confianza, o trae otros paquetes de datos o de recursos;
- un plugin que depende de él necesita una versión que la nueva no es, o la nueva necesita un plugin que no está en marcha en la versión que pide;
- no se puede leer su archivo de configuración.

Cada negativa que necesita un reinicio dice que se use `/restart`.

La mayoría de las negativas llegan antes de tocar nada de la versión antigua. El contenido o los hooks de red que registra la nueva versión, y los servicios que exporta, solo se ven cuando su `on_load` ya se ejecutó, así que para entonces el `on_unload` de la versión antigua ya se ejecutó, como cuando falla su `on_load`.

## Bibliotecas nativas

Una biblioteca nativa no se puede descargar, así que cada recarga nativa mapea una copia propia, en `cache/plugins/reload/<run>/`. La copia se escribe junto a su nombre y se renombra a su sitio, así que un fallo no deja una biblioteca a medio escribir que mapear. Las versiones antiguas siguen en memoria hasta que el servidor se detiene, por eso un plugin nativo se puede recargar como mucho 32 veces en una ejecución. El siguiente arranque borra las copias de ejecuciones anteriores. El host no detiene los hilos que un plugin nativo inicia por su cuenta: termínalos en `on_unload`, o seguirán ejecutando el código de la versión antigua.

Al arrancar, una biblioteca nativa suelta (`plugins/<id>.so`, `.dylib` o `.dll`) se mapea desde la carpeta de plugins. Windows no deja reemplazar ni borrar un archivo mapeado, así que primero renómbrala a un nombre que no termine en la extensión de la biblioteca, como `<id>.dll.old`, y luego pon la nueva versión en su lugar. Los paquetes y los plugins de código fuente se mapean desde la caché y se pueden reemplazar tal cual.
