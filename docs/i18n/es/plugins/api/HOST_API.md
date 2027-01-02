---
title: API del host para plugins
description: Qué pueden hacer los plugins de Calcite, desde bloques y mundos nuevos hasta su propia IA de mobs y su propio combate, y la API y el SDK que usan.
---

# API del host para plugins

Un plugin de Calcite es una biblioteca nativa de Calx o un módulo WebAssembly. Ambos llaman al servidor mediante una única ABI plana, `calcite_v1`, definida en [`plugins/api/v1/calcite_v1.toml`](../../../../../plugins/api/v1/calcite_v1.toml). La [referencia](../../../../../docs/plugins/api/README.md) (en inglés) se genera a partir de ese archivo y enumera cada función, evento, proveedor, estado y disposición de datos. Estas páginas explican cómo usarlos.

## Qué pueden hacer los plugins {#what-plugins-can-do}

- **Añadir cosas al juego:** [bloques, objetos, mobs, fluidos y recetas](../../docs/plugins/registries.md) propios.
- **Crear mundos:** [crear mundos](../../docs/plugins/worlds-and-blocks.md) mientras la gente juega y [generar su terreno](../../docs/plugins/worldgen.md), entero o solo una fase.
- **Cambiar cómo se juega:** [sustituir o ajustar](../../docs/plugins/providers.md) el combate, la IA de los mobs, la búsqueda de caminos, la aparición de mobs, el comportamiento de los bloques, los fluidos, el botín, los comercios y los permisos.
- **Reaccionar a lo que pasa:** los [eventos](../../docs/plugins/events.md) avisan al plugin, y muchos se pueden cambiar o cancelar.
- **Mostrar cosas solo a algunos jugadores:** [hologramas, barras de jefe y bloques falsos](../../docs/plugins/virtual-objects.md) que no están en el mundo.
- **Comunicarse con los mods de los jugadores:** con [datos personalizados y paquetes en bruto](../../docs/plugins/raw-packets.md).
- **Servir páginas web:** [en la dirección por la que entran los jugadores](../../docs/plugins/web-pages.md).
- **Recargarse mientras la gente juega:** [la versión nueva toma el relevo](../../docs/plugins/reloading.md) y lo que guardó el plugin se conserva.

[Create Onward](https://calcitemc.com/es/plugins/create), con las máquinas, los trenes y los artilugios de Create, y [Sunstone](https://calcitemc.com/es/plugins/sunstone), un mapa 3D en vivo en el navegador, son plugins.

## El SDK {#the-sdk}

Los plugins escritos en Calx usan el SDK de [`plugins/sdk/`](../../../../../plugins/sdk/). La mayoría de los plugins necesitan tres de sus módulos:

| Módulo | Qué es |
| --- | --- |
| `calcite` | Generado a partir del esquema: constantes como `LOG_LEVEL_INFO` y `CAP_FILES`, registros como `PlayerInfo`, un tipo por cada clase de handle, como `Player`, y un tipo de contexto por ámbito cuyos métodos son las funciones que ese ámbito puede llamar. |
| `calcite.attrs` | Los atributos: `@plugin`, `@on`, `@command`, `@every`, `@override` y los demás. Escriben las exportaciones del plugin y registran cada componente al cargarlo. |
| `calcite.kit` | Funciones auxiliares escritas a mano que usan los atributos y llaman los plugins: `Text`, `Event`, `tell`, `reply`, registros almacenados, tareas, mensajes y E/S asíncrona. |

Los módulos de objetos, como `calcite.items`, `calcite.item_types`, `calcite.item_models` y `calcite.equipment`, editan y crean objetos: consulta [Inventarios](../../docs/plugins/inventories.md) y [Eventos](../../docs/plugins/events.md). `calcite.abi` tiene las funciones sin procesar a las que llaman los demás módulos.

Un plugin enumera sus componentes en una única struct `@plugin`. Cada función con atributo se convierte en un componente que lleva su nombre en UpperCamelCase, así que `count` pasa a ser `Count`:

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{every, plugin}

@plugin(id: "census", name: "Census", version: "0.1.0")
pub struct Census {
    count: Count
}

@every(ticks: 1200)
pub fn count(ctx: GlobalCtx) ! AbiError {
    let players = try ctx.server_players()
    try ctx.log(LOG_LEVEL_INFO, "{players.len()} players online")
}
```

Un componente que la struct no enumera nunca se ejecuta. Salvo que el plugin lo nombre en otro sitio, como nombra el componente de una tarea para programarla, la compilación falla en su atributo:

```text
`count` is an `@every` timer that no `@plugin` struct lists, so it never runs: add `count: Count` to the plugin's `@plugin` struct
```

[Tu primer plugin nativo en Calx](../../docs/plugins/first-plugin.md) compila y carga uno.

## Contextos y ámbitos {#contexts-and-scopes}

Cada llamada se ejecuta en un contexto que el host ha creado para ella, y cada función recibe ese contexto como primer argumento. El SDK entrega a cada manejador su contexto como uno de seis tipos, y cada tipo solo tiene los métodos que su ámbito puede llamar, así que una llamada desde el ámbito equivocado no compila.

| Ámbito | Contexto | Ejecuta |
| --- | --- | --- |
| region | `RegionCtx` | Eventos, comandos de jugador, mensajes para un jugador, y tareas para un jugador o un chunk, en la región a la que pertenecen. Las vistas de cualquier cosa de la región son válidas hasta que el manejador termina. |
| global | `GlobalCtx` | La carga y la descarga, los temporizadores `@every`, los mensajes a la instancia global y los comandos de consola. |
| worldgen | `WorldgenCtx` | Las llamadas de un proveedor de worldgen: las etapas de chunk en los hilos de trabajo de chunks, el punto de aparición y la búsqueda de estructuras. |
| net | `NetCtx` | El tratamiento de red de una conexión: pings de estado, inicios de sesión, configuración, paquetes sin procesar y payloads personalizados. |
| live | `LiveCtx` | Las llamadas de una [instancia live](../../docs/plugins/live-instance.md), en el hilo del servidor, para plugins nativos con la capacidad `live`. Lo que cambian sus funciones `live_*` cambia al instante, en cualquier parte del servidor. |
| storage | `StorageCtx` | Las llamadas de un proveedor de almacenamiento de mundos, en su propio worker. Consulta [Almacenamiento de mundos](../../../../../docs/plugins/STORAGE.md). |

Un contexto dura lo mismo que su manejador. Los handles, como `Player` o `Task`, se pueden guardar y enviar entre regiones; un handle cuyo jugador se ha ido o cuya entidad ya no existe da `stale_handle`.

## Errores {#errors}

Una llamada fallida da un `AbiError`. Su `code` es un estado negativo y `name()` es el nombre del estado, como `not_found`. `last_error` da el motivo en palabras, para una línea de registro. Cualquier llamada puede fallar con estos:

| Estado | Cuándo |
| --- | --- |
| `unsupported` | El host no ofrece la función o su característica. |
| `missing_capability` | Al plugin no se le concedió la capacidad que necesita la función. |
| `wrong_phase` | La función solo funciona mientras se carga el plugin, y la carga ya terminó. |
| `stale_context` | Se conservó el contexto después de que terminara su manejador. |
| `budget_exceeded` | El plugin superó su presupuesto de tick o escribió demasiado en el registro en una sola llamada. |

Cada página de la guía enumera los estados que dan sus propias llamadas. Todos los estados están en la [referencia](../../../../../docs/plugins/api/README.md#statuses).

## Características y capacidades {#features-and-capabilities}

Una característica es algo que ofrece el host, y `has_feature` pregunta por una, como `FEATURE_ASYNC_IO`. Una capacidad es algo que se le permite al plugin, y `has_capability` pregunta por una. Un plugin solicita sus capacidades en `plugin.toml`:

```toml
id = "notes"
version = "0.1.0"
api_version = "1.0"
capabilities = ["files", "net_http"]
```

Por defecto, un plugin recibe las capacidades que solicita salvo `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` y las que figuran en `deny` en `plugins/capabilities.toml`. El propietario debe conceder estas seis capacidades explícitamente incluso a los plugins de confianza. En estas capacidades, `deny` prevalece sobre `grant`.

Con `require-trusted-plugins=true` en `calcite.properties`, solo 9 de las 41 capacidades se conceden al solicitarlas, como `files`. Las otras 32, como `providers`, `console` o `net_http`, además requieren que el operador las conceda en `plugins/capabilities.toml`.

```toml
[plugins.notes]
grant = ["net_http"]
```

En ese modo, un ID en `trusted-plugins` las recibe sin una concesión, salvo las que siempre la necesitan. La [referencia](../../../../../docs/plugins/api/README.md#capabilities) indica cuáles se conceden al solicitarlas, y [Capacidades y presupuestos](../../docs/plugins/capabilities-and-budgets.md) tiene las reglas. Sin el modo estricto, el servidor registra al arrancar cuáles de estas capacidades recibió un plugin sin una concesión.

## Versiones {#versions}

La ABI está en la versión 1.193. Un plugin compilado para `calcite_v1` carga en cualquier Calcite con la versión mayor 1 de la ABI: el servidor solo comprueba la versión mayor de `api_version`. La tienda de plugins rechaza un plugin WASM que llame a una función más nueva que su `api_version`, así que indica la versión en la que llegó la más nueva que uses. Las versiones menores solo añaden funciones, eventos y proveedores, y la referencia indica en qué versión llegó cada uno. En un servidor más antiguo, una función más nueva devuelve `unsupported`, así que un plugin comprueba `has_feature` o `abi_version` antes de depender de una. Los identificadores se resuelven por nombre al cargar, nunca se incrustan al compilar, así que los plugins siguen funcionando tras las actualizaciones de Minecraft.

A partir de Calcite 1.0, a la API de plugins solo se le añaden cosas, así que un plugin hecho para 1.0 sigue funcionando en todas las versiones 1.x de Calcite. Un plugin que fija una versión de Minecraft en `mc_version`, o números de protocolo en `protocol`, sigue necesitando un servidor que coincida.

## Estado {#status}

Las páginas describen la ABI 1.193, y el host tiene todas sus funciones y eventos. Un plugin todavía no puede encargarse de [las recetas ni de lo que se envía a cada jugador](../../docs/plugins/providers.md#providers): reclamar cualquiera de los dos falla con `unsupported`.

## Páginas {#pages}

1. [Tu primer plugin nativo en Calx](../../docs/plugins/first-plugin.md)
2. [Llamar al host](../../docs/plugins/calling-the-host.md)
3. [Eventos](../../docs/plugins/events.md)
4. [Jugadores](../../docs/plugins/players.md)
5. [Entidades](../../docs/plugins/entities.md)
6. [Mundos y bloques](../../docs/plugins/worlds-and-blocks.md)
7. [Inventarios](../../docs/plugins/inventories.md)
8. [Objetos virtuales](../../docs/plugins/virtual-objects.md)
9. [Comandos y permisos](../../docs/plugins/commands-and-permissions.md)
10. [Datos y configuración](../../docs/plugins/data-and-config.md)
11. [Tareas y mensajes](../../docs/plugins/tasks-and-messages.md)
12. [Servicios](../../docs/plugins/services.md)
13. [Registros](../../docs/plugins/registries.md)
14. [Proveedores](../../docs/plugins/providers.md)
15. [Generación de mundos](../../docs/plugins/worldgen.md)
16. [Paquetes sin procesar y clientes con mods](../../docs/plugins/raw-packets.md)
17. [Instancias live](../../docs/plugins/live-instance.md)
18. [E/S asíncrona](../../docs/plugins/async-io.md)
19. [Paquetes de recursos](../../docs/plugins/resource-packs.md)
20. [Páginas web](../../docs/plugins/web-pages.md)
21. [Empaquetar un plugin nativo](../../docs/plugins/packaging.md)
22. [Compilar un plugin WASM](../../docs/plugins/wasm.md)
23. [Recargar en vivo](../../docs/plugins/reloading.md)
24. [Capacidades y presupuestos](../../docs/plugins/capabilities-and-budgets.md)
25. [Probar un plugin](../../docs/plugins/testing.md)
26. [API de la tienda de plugins](../../docs/plugins/store-api.md)
27. [Portar un mod de Fabric](../../docs/plugins/porting-fabric.md)
28. [Portar un mod de NeoForge o Forge](../../docs/plugins/porting-neoforge.md)
