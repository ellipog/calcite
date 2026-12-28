---
title: Cómo usar Distant Horizons en un servidor
description: Envía terreno lejano a los jugadores con Distant Horizons o Voxy, con Ridgeline en Calcite, un plugin en Paper o el propio mod en Fabric y NeoForge.
---

# Cómo usar Distant Horizons en un servidor

Distant Horizons funciona en cualquier servidor, pero por sí solo únicamente muestra los sitios donde el jugador ya ha estado. Con ayuda del servidor también muestra terreno que no ha visitado:

| Servidor | Qué instalar en él | Minecraft |
| --- | --- | --- |
| [Calcite](#calcite) | Ridgeline | 26.4.1 |
| [Fabric y NeoForge](#fabric-and-neoforge) | El propio Distant Horizons | Todas las versiones para las que existe, incluida 26.4.1 |
| [Paper](#paper) | Distant Horizons Support | Hasta 26.2, a 27 de diciembre de 2026 |

Los jugadores sin el mod pueden entrar en los tres.

## Calcite {#calcite}

[Ridgeline](https://calcitemc.com/es/plugins/ridgeline) envía terreno a Distant Horizons 3.4.1 y 3.5.0, y a [Voxy](#voxy).

1. Escribe esto en la consola:

   ```text
   plugin install ridgeline
   ```

2. Escribe `restart`. El registro dice `Loaded plugin ridgeline`.
3. Si [ocultas las menas al x-ray](stop-xray.md), pon `anti_xray = 1` en `plugins/ridgeline/config.toml` antes de que se conecten jugadores, y vuelve a escribir `restart`. Ridgeline envía el terreno tal cual, así que `hide-ores` no lo cubre.

### Qué hacen los jugadores {#what-players-do}

1. Instalar [Distant Horizons](https://modrinth.com/mod/distanthorizons) para Minecraft 26.4.1, en Fabric o NeoForge.
2. Activar la generación distante (Distant Generation) en sus ajustes.
3. Entrar. El terreno se va rellenando desde el centro.

### Ajustes {#settings}

Están en `plugins/ridgeline/config.toml`. Reinicia después de cambiarlos.

| Nombre | Por defecto | Qué hace |
| --- | --- | --- |
| `radius` | 64 | Hasta dónde enviar, en chunks, 512 como máximo. 64 chunks son 1024 bloques |
| `generation` | 1 | Genera terreno que nadie ha visitado. Con `0`, solo se envía el terreno que ya está cargado o en caché |
| `generation_radius` | 0 | Genera terreno nuevo solo hasta esta distancia del centro, en chunks. `0` es en todas partes |
| `anti_xray` | 0 | Con `1`, envía solo la superficie del suelo, sin cuevas ni menas enterradas |
| `requests_per_second` | 2 | Secciones de 4 por 4 chunks por jugador y segundo |
| `slices_per_tick` | 24 | Cuánto terreno lee Ridgeline en un tick |

**El mundo crece en el disco** a medida que se genera terreno para los jugadores que ven lejos. Para limitarlo, [pregenera](../pregen.md) una zona y después pon en `generation_radius` su radio en chunks. Un chunk son 16 bloques.

### Cargarlo más rápido {#load-it-faster}

Distant Horizons acepta por defecto 500 KB por segundo de un servidor. Los jugadores pueden subir `playerBandwidthLimit` en los ajustes del mod. En el servidor, sube `requests_per_second` y `slices_per_tick` a la vez. Si `mspt` muestra ticks lentos, vuelve a bajarlos.

### Voxy {#voxy}

Los jugadores necesitan [Voxy](https://modrinth.com/mod/voxy) y [LOD Server Support](https://modrinth.com/mod/lod-server-support) 0.25.0 o posterior. El 27 de diciembre de 2026, las versiones publicadas de Voxy llegaban hasta Minecraft 26.3, así que en 26.4.1 hace falta una compilación de desarrollo.

## Fabric y NeoForge {#fabric-and-neoforge}

1. Pon [Distant Horizons](https://modrinth.com/mod/distanthorizons) en la carpeta `mods` del servidor, en la misma versión que tienen los jugadores.
2. Deja activada la generación distante en los ajustes de Distant Horizons del servidor. Sin ella, el servidor no envía nada.
3. Los jugadores también lo instalan y activan la generación distante.

## Paper {#paper}

1. Pon [Distant Horizons Support](https://modrinth.com/plugin/distant-horizons-support) en la carpeta `plugins` y reinicia.
2. Si tus mundos no se llaman `world`, `world_nether` y `world_the_end`, añade sus nombres en los ajustes del plugin.
3. Escribe `dhs pregen` para generar el terreno lejano por adelantado.

Pon `generate_new_chunks: false` si el mundo no debe crecer.
