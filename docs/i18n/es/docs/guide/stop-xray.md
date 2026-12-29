---
title: Cómo evitar el x-ray en un servidor de Minecraft
description: Oculta las menas a los clientes y paquetes de recursos de x-ray en Calcite, Paper, Fabric y NeoForge, y evita que los jugadores encuentren diamantes con la semilla del mundo.
---

# Cómo evitar el x-ray en un servidor de Minecraft

Un servidor envía a cada jugador todos los bloques que tiene alrededor, incluidas las menas enterradas. Un cliente o un paquete de recursos de x-ray quita la piedra, así que solo se ven las menas. Para evitarlo, el servidor tiene que dejar de enviar las menas que nadie puede ver:

| Servidor | Qué oculta las menas | Configuración |
| --- | --- | --- |
| [Calcite](#calcite) | Integrado, desactivado por defecto | Un ajuste |
| [Paper](#paper) | Integrado, desactivado por defecto | Un modo y una lista de bloques para cada dimensión |
| [Fabric y NeoForge](#fabric-and-neoforge) | El mod AntiXray | Los mismos modos que Paper |
| Vanilla | Nada | |

Los jugadores no instalan nada en ninguno de estos casos, y los que juegan limpio no notan nada.

## Calcite {#calcite}

1. Abre `calcite.properties`, junto al servidor, y pon:

   ```properties
   hide-ores=true
   ```

2. Escribe `restart` en la consola. El registro dice entonces `Anti-xray: activado; bloques extra: ninguno`.

Las menas, los cofres y los generadores con bloques sólidos en los seis lados se envían ahora como la piedra que los rodea. Cuando alguien rompe un bloque junto a uno de ellos, el que estaba oculto se envía tal cual en el mismo tick.

### Ocultar más {#hide-more}

Todos estos necesitan `hide-ores=true`:

| Ajuste | Qué añade | Qué cuesta |
| --- | --- | --- |
| `hide-ores-decoys=veins` | Pequeñas vetas de menas falsas en lo hondo de la roca, para que con x-ray no se sepa cuáles son reales | Un poco de ancho de banda |
| `hide-ores-decoys=full` | Envía como mena toda la roca lo bastante profunda, así que con x-ray se ve un muro de menas | Alrededor del doble de ancho de banda bajo tierra |
| `hide-ores-raycast=true` | Oculta también las menas y los cofres de las paredes de cuevas oscuras, hasta que el jugador puede verlos | El que más tiempo de procesador usa de todos, en hilos propios |
| `hide-ores-extra-blocks=vault,trial_spawner` | Oculta más bloques, por ID | Casi nada |

Con `hide-ores-raycast`, una mena en una cueva oscura puede aparecer con un momento de retraso. Con cualquiera de los dos tipos de menas falsas, un `restart` vuelve a enviar los chunks a los jugadores.

Escribe `mspt` para ver cuánto de cada tick ocupa el anti-xray. En [Anti-xray](configuration.md#anti-xray) están todos los detalles.

### Qué se sigue viendo {#what-still-shows}

- Sin `hide-ores-raycast`, las menas de las paredes de las cuevas.
- [Distant Horizons](distant-horizons.md) y Voxy reciben el terreno por otra vía. Si usas Ridgeline, pon `anti_xray = 1` en `plugins/ridgeline/config.toml` antes de que se conecten jugadores, y escribe `restart`.

## Evitar que la semilla delate las menas {#keep-the-seed-from-giving-ores-away}

Quien conoce la semilla del mundo puede consultar dónde están sus diamantes y fortalezas, sin x-ray. Algunos mods de cliente deducen la semilla a partir de lo que ven.

En Calcite, pon esto en `calcite.properties` antes de crear el mundo:

```properties
seed-protection=true
```

Las menas, las estructuras y el botín se colocan entonces con una clave secreta en vez de la semilla. El terreno y los biomas se quedan como estaban. En un mundo que ya tengas, solo los chunks nuevos se colocan así. Haz copia de seguridad de `data/calcite/worldgen_secret.dat` junto con el mundo, y no lo incluyas cuando compartas el mundo. Consulta [Crackeo de la semilla](configuration.md#seed-cracking).

En Paper, configura `feature-seeds` en la configuración del mundo y las semillas de las estructuras en `spigot.yml`. Paper dice que no es una solución completa.

## Paper {#paper}

1. Abre `config/paper-world-defaults.yml` y pon esto en `anticheat`, `anti-xray`:

   ```yaml
   enabled: true
   engine-mode: 1
   ```

2. Copia las listas de bloques del Overworld, el Nether y el End de [la guía de Paper](https://docs.papermc.io/paper/anti-xray/).
3. Reinicia el servidor. `/reload` no aplica el cambio.

| Modo | Qué se ve con x-ray |
| --- | --- |
| `1` | Piedra en lugar de las menas cubiertas por todos los lados. El más ligero para los ordenadores de los jugadores |
| `2` | Menas al azar por todas partes |
| `3` | Menas al azar, de un solo tipo en cada capa de un chunk. Usa menos ancho de banda que `2` |

Las menas por encima de `max-block-height` no se ocultan, y las que están junto al aire se ven en todos los modos, salvo que añadas `air` a `hidden-blocks` en el modo 2 o 3. Paper avisa de que añadir `air` puede bajar los FPS de los jugadores.

## Fabric y NeoForge {#fabric-and-neoforge}

[AntiXray](https://modrinth.com/mod/anti-xray) es un port del anti-xray de Paper, con los mismos tres modos. Tiene versiones para Minecraft 26.4.1. Ponlo en la carpeta `mods` del servidor. Su página explica los ajustes y recomienda el modo 3.

## Encontrar a quienes lo siguen usando {#find-players-who-still-do-it}

Cuenta la mena de diamante de pizarra profunda que pica cada jugador. Esto funciona en cualquier servidor de Java Edition:

```text
scoreboard objectives add diamonds minecraft.mined:minecraft.deepslate_diamond_ore
scoreboard objectives setdisplay list diamonds
```

El número aparece junto a cada nombre en la lista de jugadores, y empieza en 0 cuando lo añades. Si alguien encuentra mucho más que los demás en el mismo tiempo, vale la pena vigilarlo. Ponte en modo espectador y mira si sus túneles van directos a las menas.
