---
title: Instalar plugins
description: Buscar, instalar, actualizar, eliminar y revertir plugins con /plugin.
---

# Instalar plugins

`/plugin` instala plugins de la [tienda de plugins](https://calcitemc.com/plugins) y los mantiene al día. Solo pueden usarlo los dueños del servidor (nivel de permisos 4) y la consola. Si `/plugin list` es un comando desconocido en tu servidor, ejecuta antes `/update`.

## Comandos {#commands}

| Comando | Qué hace |
| --- | --- |
| `/plugin list` o `/plugin` | Muestra los plugins instalados: sus versiones, cuáles tienen una actualización, cuáles ya no están en la tienda y qué espera un reinicio |
| `/plugin browse [<page>]` | Muestra los plugins de la tienda |
| `/plugin search <words>` | Busca en la tienda. Añade `--page 2` al final para ver la página siguiente |
| `/plugin info <id>` | Muestra el creador y las versiones de un plugin, con qué funciona, qué necesita y qué capacidades pide |
| `/plugin install <id>[@<version>]` | Instala un plugin en su versión más reciente para tu servidor, salvo que indiques otra |
| `/plugin update check` | Muestra las actualizaciones que hay |
| `/plugin update <id>`, `/plugin update all` | Actualiza un plugin o todos |
| `/plugin remove <id> [--data]` | Elimina un plugin. Sus datos se quedan salvo que añadas `--data` |
| `/plugin rollback` | Explica qué pasa al deshacer el último cambio. `/plugin rollback confirm` lo deshace |
| `/plugin reload <id>`, `/plugin reload all` | Vuelve a cargar el archivo de un plugin con el servidor en marcha ([Recarga](../plugins/reloading.md)) |

En el chat, el nombre de un plugin muestra más información sobre él, y el título de esa respuesta abre su página en la tienda. El botón de la derecha da el siguiente paso. Un botón que cambia el servidor solo pone el comando en el cuadro de chat, así que no pasa nada hasta que lo envías.

Desde RCON, las respuestas van al registro del servidor. RCON solo puede instalar, actualizar, quitar o revertir plugins con `restart-into-from-rcon=true`.

## Qué necesita un reinicio {#what-needs-a-restart}

| Cambio | Cuándo surte efecto |
| --- | --- |
| Instalar | En el próximo reinicio |
| Actualizar | Al momento si el plugin se puede recargar. Si no, la versión anterior sigue hasta el próximo reinicio y el servidor dice por qué |
| Eliminar | En el próximo reinicio. Hasta entonces el plugin sigue en marcha |
| Revertir | Al momento. El servidor se reinicia y desconecta a todos |

Solo una reversión reinicia el servidor por sí misma. Para lo demás, usa `/restart` cuando te venga bien. En Linux y macOS los jugadores siguen conectados.

## Antes de instalar {#before-you-install}

- **Los otros plugins que necesita** se instalan con él, en versiones compatibles entre sí, y se nombran antes. Si no hay versiones que sirvan para tu servidor y sean compatibles entre sí, no se instala nada.
- **Lo que pide** se indica antes de colocar el archivo. En una actualización solo se nombra lo que tu versión no pedía.
- **Una versión que necesita un Calcite más reciente** no se instala. El servidor lo dice y, si la hay, usa la versión más nueva que el tuyo admite. Con `/update` obtienes un Calcite más reciente.
- **Con `require-trusted-plugins=true`**, el servidor avisa si el plugin no cargará hasta que lo añadas a `trusted-plugins`, o de qué capacidades tienes que concederle. Consulta [Plugins](configuration.md#plugins).

Todo viene de la tienda oficial. El servidor comprueba la firma de la tienda y el SHA-256 del archivo antes de colocar un plugin, y no se puede omitir. Si has configurado un [directorio de plugins](configuration.md#the-plugin-directory) propio, `/plugin` no instala desde él. Usa `/update --plugins`.

Si la descarga tarda, la consola muestra cada 10 segundos cuánto lleva, y el jugador que usó el comando lo ve encima de la barra de acceso rápido. Si usas `/restart` mientras tanto, el servidor avisa de que espera al plugin y se reinicia cuando termina el cambio.

## Eliminar un plugin {#removing-a-plugin}

Un plugin que otro necesita no se puede eliminar antes que ese otro.

`/plugin remove <id>` conserva los ajustes del plugin en `plugins/<id>/` y sus datos en `plugins-data/<id>/`, para que sigan ahí si lo vuelves a instalar. Con `--data` también se borran. Un plugin en marcha volvería a escribir sus datos, así que ejecuta el comando otra vez con `--data` después del reinicio. Algunos plugins, como los convertidos de Java, tienen además otra carpeta en `plugins/`, que la consola nombra cuando la reciben. `--data` también la borra, salvo que la use otro plugin. Si su nombre no es el ID del plugin, sin contar mayúsculas y minúsculas, tampoco se borra si ya tenía archivos antes.

`/plugin` elimina archivos `.calcite`. Si el plugin es una carpeta, un enlace o una biblioteca suelta, elimínalo tú.

## Copias de seguridad y reversión {#backups-and-rollback}

Antes de cada instalación, actualización y eliminación, el servidor copia `plugins/` y `plugins-data/` a una carpeta nueva en `backups/` y te dice dónde está. Si eso falla, no cambia nada.

`/plugin rollback confirm` deja las dos carpetas como estaban antes del último cambio, así que los datos que los plugins guardaron desde entonces también vuelven atrás. Lo que había se conserva en `backups/plugins-replaced-<time>/`. Así solo se puede deshacer el último cambio. `/update rollback` hace lo mismo si lo último que hiciste fue cambiar plugins, y deja la versión de Calcite como está. Si después solo actualizaste Calcite, revierte Calcite y deja los plugins como están.

Si un plugin no carga tras un reinicio, el servidor arranca sin él y el registro dice por qué. Usa `/plugin rollback` para recuperar la versión anterior.

Si un plugin genera parte de tu mundo, el servidor no arranca sin él ni con una versión que no continúe la anterior. El registro dice cómo seguir. Consulta [Generación de mundos](../plugins/worldgen.md).

El servidor no borra las copias antiguas.

## Actualizar Calcite y los plugins a la vez {#updating-calcite-and-plugins-together}

`/update --plugins` actualiza Calcite y todos los plugins. Si hay una compilación nueva de Calcite, el servidor se reinicia con ella. Si solo hay actualizaciones de plugins, funciona como `/plugin update all` y no reinicia. Las actualizaciones automáticas nunca tocan los plugins.
