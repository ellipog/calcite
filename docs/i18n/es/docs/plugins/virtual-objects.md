---
title: Objetos virtuales
description: Objetos que solo existen en paquetes, como hologramas, barras de jefe y bloques falsos, que se muestran a los jugadores que elige un plugin.
---

# Objetos virtuales

Un objeto virtual solo existe en los paquetes que se envían a algunos jugadores: bloques que se muestran en lugar de los reales, entidades, texto flotante, barras de jefe, etc. El servidor no guarda ningún bloque ni entidad para él, y solo lo ven los jugadores a los que se muestra.

Nada de esto funciona todavía. Las llamadas requieren la característica `virtual`, que el host no ofrece, y todas devuelven `unsupported`. Por eso esta página no tiene ejemplo. Comprueba `has_feature(FEATURE_VIRTUAL)` antes de depender de ello.

## Llamadas {#calls}

Un objeto se crea oculto, se muestra a los jugadores de uno en uno y se destruye para todos a la vez. Las llamadas requieren la capacidad `virtual`, que se concede al solicitarla.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `virtual_create(kind, spec)` | Crea un objeto de un tipo `VIRTUAL_KIND_*` a partir de un compuesto NBT, aún sin mostrar a nadie. En una región o en la instancia global. | `unsupported`. |
| `virtual_update(object, spec)` | Cambia algunos campos del objeto y lo vuelve a enviar a los jugadores que lo ven. En una región o en la instancia global. | `unsupported`. |
| `virtual_show(object, player)` | Muestra el objeto a un jugador de la región que llama. | `unsupported`. |
| `virtual_hide(object, player)` | Oculta el objeto a un jugador de la región que llama. | `unsupported`. |
| `virtual_destroy(object)` | Quita el objeto a todos los jugadores que lo ven. En una región o en la instancia global. | `unsupported`. |

Aún no están en el host: `virtual_create`, `virtual_update`, `virtual_show`, `virtual_hide`, `virtual_destroy`, `inventory_open_virtual`. Devuelven `unsupported`.

## Tipos {#kinds}

| Tipo | Es |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | Bloques que se muestran en lugar de los reales. |
| `VIRTUAL_KIND_FAKE_ENTITY` | Una entidad, incluidas las entidades de visualización. |
| `VIRTUAL_KIND_HOLOGRAM` | Líneas de texto que flotan en una posición. |
| `VIRTUAL_KIND_BOSS_BAR` | Una barra de jefe. |
| `VIRTUAL_KIND_SCOREBOARD` | Un objetivo en la barra lateral, bajo el nombre o en la lista. |
| `VIRTUAL_KIND_TAB_LIST` | La cabecera, el pie y las entradas de la lista de jugadores. |
| `VIRTUAL_KIND_DIALOG` | Una pantalla de diálogo. |
| `VIRTUAL_KIND_CAMERA` | Una posición de cámara desde la que ve el jugador. |
| `VIRTUAL_KIND_WORLD_BORDER` | Un borde del mundo que solo ve ese jugador. |

La referencia aún no da los campos de `spec` de cada tipo.

Una pantalla de contenedor sin ningún bloque detrás es `inventory_open_virtual`, en [Inventarios](inventories.md). `player_set_prefix`, en [Jugadores](players.md), también usa la capacidad `virtual` y ya funciona.

Referencia (en inglés): [virtual](../../../../../docs/plugins/api/virtual.md).
