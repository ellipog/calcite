---
title: Cómo montar un servidor de Create con plugins
description: Usa Create y plugins en un mismo servidor de Minecraft, con Create Onward en Calcite para 26.4.1, o con Arclight o NeoForge para 1.21.1.
---

# Cómo montar un servidor de Create con plugins

Create es un mod para NeoForge, que no carga plugins de Paper, Spigot ni Bukkit. Hay tres formas de tener las dos cosas:

| Forma | Minecraft | Plugins | Qué instalan los jugadores |
| --- | --- | --- | --- |
| [Calcite con Create Onward](#calcite-with-create-onward) | 26.4.1 | Los propios de Calcite | Fabric y Create Onward |
| [Arclight con Create](#arclight-with-create) | 1.21.1 | Bukkit y Spigot | NeoForge y Create |
| [NeoForge con Create, y mods en lugar de plugins](#mods-in-place-of-plugins) | 1.21.1 | Ninguno | NeoForge y Create |

Si ya tienes un mundo con Create o quieres sus complementos, quédate en NeoForge. Los complementos son mods, así que Calcite no los carga.

## Calcite con Create Onward {#calcite-with-create-onward}

[Create Onward](https://calcitemc.com/es/plugins/create) es un port no oficial de Create 6.0.9. En Calcite es un plugin y funciona junto a los demás. Tiene las máquinas giratorias, cintas, fluidos, máquinas móviles, trenes, paquetes, esquemas y redstone de Create. El equipo de Create no lo hace ni le da soporte, así que informa de los problemas [a Create Onward](https://github.com/ellipog/create-onward-calcite/issues).

### Preparar el servidor {#set-up-the-server}

1. [Instala Calcite](start.md) en Linux, Windows o un Mac con chip de Apple, y arráncalo.
2. Escribe esto en su consola:

   ```text
   plugin install create
   ```

3. Instala los demás plugins que quieras. `plugin browse` muestra lo que hay en la [tienda de plugins](https://calcitemc.com/es/plugins):

   ```text
   plugin install calcentials
   ```

4. Escribe `restart` y después `plugin list` para ver que están funcionando.

### Qué instalan los jugadores {#what-players-install}

1. [Fabric Loader](https://fabricmc.net/use/) para Minecraft 26.4.1.
2. El mod: descarga `create-onward-26.4.1-6.0.9-3.jar` de [su última versión](https://github.com/ellipog/create-onward/releases/latest) y ponlo en la carpeta `mods`. No necesita Fabric API.
3. Abre el juego. La primera vez, el mod descarga de GitHub las texturas, los modelos y los sonidos de Create, unos 35 MB, porque no se pueden compartir en el archivo del mod.

Los jugadores sin el mod no pueden entrar. Se les dice qué mod necesitan.

### Plugins que lo acompañan {#plugins-to-go-with-it}

Estos tres se cargaron junto con Create Onward 1.0.1 en Calcite 1.0.0:

| Plugin | Qué añade | Se instala con |
| --- | --- | --- |
| [Calcentials](https://calcitemc.com/es/plugins/calcentials) | Casas, warps, spawn, solicitudes de teletransporte, kits y una economía | `plugin install calcentials` |
| [CalEdit](https://calcitemc.com/es/plugins/caledit) | Lo esencial de WorldEdit: wand, set, replace, copy, paste, undo y schematics | `plugin install caledit` |
| [Universal Graves](https://calcitemc.com/es/plugins/universal_graves) | Una tumba que guarda tus objetos y tu XP cuando mueres | `plugin install universal_graves` |

Los plugins hechos para Paper, Spigot o Bukkit no se cargan en Calcite.

### Conviene saber {#good-to-know}

- Los ajustes están en `plugins/create/config.toml`. Son los mismos que el mod tiene en `config/create/server.json`.
- No abras un mundo hecho con Create para NeoForge. Puede perderse lo que hay dentro de las máquinas.
- En un mundo que ya tengas, la mena de zinc solo aparece en los chunks creados después de instalar Create Onward.
- Las máquinas no tocan los sitios que protege otro plugin, como un terreno reclamado.
- Con `restart`, los jugadores siguen conectados en Linux y macOS, y en su asiento si van en un tren. Consulta [Cómo reiniciar un servidor de Minecraft sin expulsar a los jugadores](restart-without-kicking.md).
- Haz una copia de seguridad del mundo antes de quitar el plugin. Sin él, los bloques y objetos de Create desaparecen.

## Arclight con Create {#arclight-with-create}

[Arclight](https://github.com/IzzelAliz/Arclight) es un proyecto aparte que añade compatibilidad con plugins de Bukkit a servidores NeoForge, Forge y Fabric. Su última versión estable para Minecraft 1.21.1 es la 1.0.1, y [Create](https://modrinth.com/mod/create) tiene una versión para 1.21.1 en NeoForge.

1. Descarga el archivo de NeoForge para 1.21.1 de [las versiones de Arclight](https://github.com/IzzelAliz/Arclight/releases) y arráncalo una vez.
2. Pon Create en `mods` y los plugins en `plugins`, y reinicia el servidor.

No hemos probado Create en él. Prueba primero tus plugins en una copia del mundo, porque los plugins no están pensados para los bloques de Create.

## Mods en lugar de plugins {#mods-in-place-of-plugins}

Muchos plugins tienen un mod que hace lo mismo. Estos tienen una versión para NeoForge 1.21.1, y los jugadores no necesitan instalarlos:

| Para | Mod |
| --- | --- |
| Permisos | [LuckPerms](https://modrinth.com/plugin/luckperms) |
| Editar el mundo | [WorldEdit](https://modrinth.com/plugin/worldedit) |
| Proteger terrenos | [Open Parties and Claims](https://modrinth.com/mod/open-parties-and-claims) |

Para Minecraft 26.4.1 en Fabric, Create Onward también tiene un archivo para el servidor, `create-onward-26.4.1-6.0.9-3-server.jar`, en [su última versión](https://github.com/ellipog/create-onward/releases/latest).
