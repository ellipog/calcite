---
title: Detrás de un proxy
description: Ejecutar Calcite detrás de un proxy Velocity con reenvío moderno.
---

# Detrás de un proxy

Calcite acepta jugadores desde un proxy [Velocity](https://papermc.io/software/velocity) usando su reenvío moderno, igual que Paper. El proxy verifica la cuenta de cada jugador y reenvía su identidad firmada con un secreto compartido entre ambos lados.

## Configuración {#set-it-up}

En el archivo `velocity.toml` de Velocity:

```toml
player-info-forwarding-mode = "modern"
```

En el archivo `calcite.properties` de Calcite, con el contenido de `forwarding.secret` de Velocity:

```properties
velocity-forwarding=true
velocity-secret=the text of forwarding.secret
```

Después añade el servidor a `[servers]` de Velocity como cualquier otro. Mantén el puerto de Calcite cerrado para todos excepto el proxy: con el reenvío activado, solo deja entrar jugadores a través de él.

Los jugadores no pueden descargar a través del proxy los paquetes de recursos de los plugins. Si alguno de tus plugins tiene uno, pon en `plugin-resource-pack-url` una dirección a la que lleguen los jugadores. Consulta [Paquetes de recursos de plugins](configuration.md#plugin-resource-packs).

Lo mismo ocurre con las páginas web de los plugins. Pon en `plugin-web-url` una dirección a la que lleguen los navegadores. Consulta [Páginas web de plugins](configuration.md#plugin-web-pages).

## Qué hace {#what-it-does}

- Tras el saludo inicial del jugador, Calcite solicita los datos del jugador al proxy mediante `velocity:player_info`, versión 4, y verifica su firma con el secreto.
- El jugador recibe la dirección, UUID, nombre y skin que envía el proxy. El registro muestra esa dirección.
- Como el proxy ya verificó la cuenta, `online-mode` se ignora y no se registra su advertencia.
- `login-throttle` y `pending-connections-per-address` se ignoran, ya que todos los jugadores llegan desde la dirección del proxy.
- Velocity desconecta a un jugador que lleva 30 segundos sin decir nada, diga lo que diga `resource-pack-load-seconds`. Si los jugadores con 1.12.2 y anteriores se caen mientras cargan un paquete de recursos, sube también `read-timeout` en `velocity.toml`.

A un cliente que se conecta directamente al servidor sin pasar por el proxy se le muestra `This server only lets players in through its Velocity proxy`. Los datos firmados con otro secreto o que no se puedan leer son rechazados con una línea en el registro que indica el motivo.

Configurar `velocity-forwarding=true` sin `velocity-secret` detiene el servidor al arrancar, con una línea que lo indica.

## Versiones anteriores {#older-versions}

Un plugin que traduce el protocolo puede dejar entrar a jugadores con versiones anteriores del juego. Detrás de Velocity necesitan la misma prueba que los demás: es Calcite quien pide al proxy los datos del jugador y verifica su firma con el secreto. El plugin solo cambia la forma de los paquetes.

Hace falta Minecraft 1.13 o posterior, igual que en el reenvío moderno de Velocity. Las versiones más antiguas no tienen ningún paquete con el que preguntar. A sus jugadores se les muestra `This server only lets players in through its Velocity proxy, and that needs Minecraft 1.13 or newer` y queda una línea en el registro. Los modos `legacy` y `bungeeguard` de Velocity funcionan con esas versiones, pero Calcite no los acepta: `legacy` no aporta ninguna prueba y `bungeeguard` solo envía un token, que no firma lo que el proxy dice del jugador.
