---
title: Configuración
description: server.properties tal como lo lee vanilla, calcite.properties para los ajustes propios de Calcite, el icono del servidor y las listas de quién puede entrar.
---

# Configuración

La carpeta de un servidor Calcite tiene el mismo aspecto que la de un servidor vanilla, y Calcite lee los archivos de vanilla igual que vanilla, así que puedes mover la carpeta de un servidor sin cambios. Los ajustes propios de Calcite van en su propio archivo, `calcite.properties`.

## server.properties {#serverproperties}

El archivo de vanilla, leído igual que lo lee vanilla: en UTF-8, o ISO-8859-1 si no lo es, con las reglas de Java para escapes, continuación de líneas y comentarios. Un ajuste que falta o no se puede analizar toma su valor predeterminado.

Al iniciar, el servidor vuelve a escribir el archivo igual que vanilla, de modo que un servidor nuevo recibe todos los ajustes de vanilla en su valor predeterminado, byte a byte igual que lo escribe el jar de vanilla salvo por los saltos de línea. Las claves que vanilla no lee se conservan tal cual.

Los ajustes que Calcite lee hasta ahora:

| Ajuste | Qué hace |
| --- | --- |
| `server-ip`, `server-port` | Dónde escucha. 25565 por defecto |
| `online-mode` | Verifica las cuentas de los jugadores con Mojang. Activado por defecto |
| `motd`, `max-players`, `enable-status`, `hide-online-players` | Qué muestra la lista de servidores |
| `white-list` | Deja entrar solo a los jugadores de `whitelist.json` y a los operadores. Desactivado por defecto |
| `level-name`, `level-seed`, `level-type`, `generate-structures` | La carpeta del mundo y cómo se crea uno nuevo |
| `gamemode`, `difficulty`, `hardcore` | Un nombre, como `creative`, o el número de vanilla |
| `view-distance`, `simulation-distance` | Hasta dónde ven los jugadores y hasta dónde se simula el mundo, en chunks |
| `network-compression-threshold`, `rate-limit` | Los paquetes mayores a este tamaño se comprimen; un jugador que envía más paquetes por segundo que `rate-limit` es expulsado |
| `enforce-secure-profile`, `prevent-proxy-connections`, `accepts-transfers` | Chat firmado, comprobaciones de proxy y transferencias, como en vanilla |
| `chat-spam-threshold-seconds`, `command-spam-threshold-seconds` | La ráfaga de mensajes de chat y comandos que puede enviar un jugador |
| `log-ips` | `false` registra `IP hidden` para todas las direcciones |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `require-resource-pack`, `resource-pack-prompt` | El paquete de recursos que se ofrece a los jugadores |
| `enable-code-of-conduct` | Muestra los archivos `.txt` de `codeofconduct/` a cada jugador en su idioma para que los acepte antes de entrar |
| `bug-report-link` | El enlace que ofrece el menú de pausa del juego para reportar un error |
| `region-file-compression`, `sync-chunk-writes` | Cómo se escriben los archivos de región |
| `entity-broadcast-range-percentage` | A qué distancia ven los jugadores las entidades, como porcentaje del alcance de cada tipo |
| `max-tick-time` | Un tick que se retrasa tantos milisegundos detiene el servidor y guarda un informe de fallo en `crash-reports/`. `-1` lo desactiva |

El resto se vuelve a escribir igual que en vanilla y entra en uso a medida que lo que configuran llega a Calcite.

## calcite.properties {#calciteproperties}

Los ajustes propios de Calcite, en el mismo formato y leídos de la misma manera. Un servidor que no tiene este archivo crea uno, con cada ajuste en su valor predeterminado y un comentario sobre lo que hace:

<!-- calcite.properties -->

Un ajuste que impide arrancar el servidor, como el reenvío de proxy sin secreto, se registra como `Failed to start the minecraft server: ...`.

## El icono del servidor {#the-server-icon}

`server-icon.png`, junto a `server.properties`, es la imagen en la lista de servidores. Debe ser un PNG de 64 × 64, igual que lo valida vanilla.

## Quién puede entrar {#who-may-join}

Calcite lee las listas de vanilla al arrancar, en el formato en que vanilla las escribe, y crea una vacía cuando falta alguna:

| Archivo | Qué contiene |
| --- | --- |
| `whitelist.json` | Los jugadores a los que `white-list=true` permite entrar, por UUID y nombre |
| `ops.json` | Operadores, con su `level` y si pueden entrar con el servidor lleno (`bypassesPlayerLimit`) |
| `banned-players.json` | Jugadores vetados, con el motivo y cuándo termina el veto, si caduca |
| `banned-ips.json` | Direcciones vetadas |

A los jugadores se les muestra el mismo mensaje que en vanilla: que están vetados, por qué y hasta cuándo, que no están en la whitelist o que el servidor está lleno. `ban`, `pardon`, `whitelist`, `op` y `deop` modifican las listas y las guardan, igual que en vanilla. Una lista editada a mano se vuelve a leer al iniciar el servidor, o para la whitelist con `whitelist reload`.

## Intentos de inicio de sesión {#tries-to-log-in}

Vanilla permite que una dirección intente iniciar sesión tantas veces como quiera. En un servidor público, `login-throttle=4000` en `calcite.properties` rechaza un intento desde una dirección que probó hace menos de 4 segundos, e indica al jugador que espere un momento.
