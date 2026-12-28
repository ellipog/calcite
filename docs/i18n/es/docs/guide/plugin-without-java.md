---
title: Cómo hacer un plugin de Minecraft sin Java
description: Cuatro formas de ampliar un servidor de Minecraft sin escribir Java, con paquetes de datos, Skript, Kotlin o Calcite, y un primer plugin con un comando y un mensaje de entrada.
---

# Cómo hacer un plugin de Minecraft sin Java

| Forma | Funciona en | Qué escribes |
| --- | --- | --- |
| [Paquete de datos](#data-packs) | Cualquier servidor de Java Edition | Comandos de Minecraft y JSON |
| [Skript](#skript) | Paper | Frases en inglés |
| [Plugin de Calcite](#a-plugin-for-calcite) | Calcite | Calx, u otro lenguaje que genere WebAssembly |
| Kotlin | Paper | Kotlin, con la misma API que los plugins de Java |

Si los propios comandos de Minecraft pueden hacerlo, usa un paquete de datos. Funciona en cualquier servidor y no necesita ningún otro programa.

## Un plugin para Calcite {#a-plugin-for-calcite}

Este plugin cambia el mensaje que sale cuando alguien entra y añade un comando que tira un dado. El servidor te lo compila al arrancar. Se ha probado en Calcite 1.0.0 en Linux.

### Prepararse {#get-ready}

1. [Instala Calcite](start.md) y arráncalo una vez.
2. [Instala Calx](https://calxlang.com/guide/install/), el lenguaje en el que está escrito Calcite, en la misma máquina. Después abre una terminal nueva.
3. En la carpeta del servidor, descarga los archivos con los que se compilan los plugins. Pon tu versión de Calcite en lugar de `1.0.0`, en los dos sitios:

   ```sh
   curl -L https://github.com/ellipog/calcite/archive/refs/tags/v1.0.0.tar.gz | tar xz --strip-components=1 calcite-1.0.0/plugins/sdk
   ```

4. Pon estos dos ajustes en `calcite.properties`:

   ```properties
   compile-source-plugins=true
   trusted-source-plugins=greeter
   ```

### Escribirlo {#write-it}

Crea una carpeta `plugins/greeter` con estos tres archivos.

`plugin.toml` dice qué es el plugin y qué puede hacer:

```toml
id = "greeter"
name = "Greeter"
version = "0.1.0"
api_version = "1.0"
capabilities = ["events", "commands"]
```

`calx.toml` dice con qué se compila:

```toml
[package]
name = "greeter"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]

[dependencies]
calcite = { path = "../sdk" }
```

`greeter.calx` es el plugin:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    roll: Roll
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}

@command("roll")
pub fn roll(ctx: GlobalCtx) -> Text ! Text {
    let n = (try ctx.random_u64()) % 6 + 1
    return Text.plain("You rolled {n}")
}
```

### Ejecutarlo {#run-it}

Escribe `restart` en la consola. El registro dice:

```text
Loaded plugin greeter 0.1.0 (native)
```

Escribe `roll` en la consola, o `/roll` en el juego:

```text
You rolled 3
```

### Cambiarlo {#change-it}

Cambia `You rolled {n}` por otra cosa y guarda el archivo. Después escribe:

```text
plugin reload greeter
```

La versión nueva está en marcha alrededor de un segundo después, y los jugadores siguen conectados. Si no compila, la antigua sigue funcionando y el registro dice qué falla.

### Seguir a partir de aquí {#go-on-from-here}

- [Qué puede hacer un plugin](../../plugins/api/HOST_API.md), con una guía para cada parte: [comandos](../plugins/commands-and-permissions.md), [eventos](../plugins/events.md), [datos guardados](../plugins/data-and-config.md), [menús](../plugins/inventories.md).
- [Plugins de ejemplo](../../plugins/samples/README.md): casas, solicitudes de teletransporte, un filtro de chat y entregas de suministros.
- [Empaquétalo](../plugins/packaging.md) para otros servidores y para la [tienda de plugins](https://calcitemc.com/es/plugins).

### Otros lenguajes {#other-languages}

Un plugin de Calcite también puede ser un [módulo WebAssembly](../plugins/wasm.md), y sirve cualquier lenguaje que pueda generar uno y llamar a funciones de C. [Ridgeline](https://github.com/nyxiereal/Ridgeline) está escrito en C. Las funciones están en `plugins/sdk/include/calcite_v1.h`.

## Paquetes de datos {#data-packs}

Un paquete de datos es una carpeta de archivos de texto en la carpeta `datapacks` del mundo. Puede añadir recetas, botín, progresos y funciones, que son listas de comandos que se ejecutan cuando pasa algo. La Minecraft Wiki tiene [una guía](https://minecraft.wiki/w/Tutorial:Creating_a_data_pack). Los paquetes de datos también funcionan en Calcite.

## Skript {#skript}

[Skript](https://modrinth.com/plugin/skript) es un plugin para Paper que ejecuta scripts escritos como frases, por ejemplo `send "Hello" to player`. Pon los scripts en `plugins/Skript/scripts` y escribe `skript reload all`. El 27 de diciembre de 2026, su versión más reciente era para Minecraft 26.3.
