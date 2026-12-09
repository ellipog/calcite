---
title: Detrás de un proxy
description: Ejecuta Calcite detrás de un proxy Velocity con reenvío moderno, igual que Paper.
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

## Qué hace {#what-it-does}

- Tras el saludo inicial del jugador, Calcite solicita los datos del jugador al proxy mediante `velocity:player_info`, versión 4, y verifica su firma con el secreto.
- El jugador recibe la dirección, UUID, nombre y skin que envía el proxy. El registro muestra esa dirección.
- Como el proxy ya verificó la cuenta, `online-mode` se ignora y no se registra su advertencia.
- `login-throttle` se ignora, ya que todos los jugadores llegan desde la dirección del proxy.

A un cliente que se conecta directamente al servidor sin pasar por el proxy se le muestra `This server only lets players in through its Velocity proxy`. Los datos firmados con otro secreto o que no se puedan leer son rechazados con una línea en el registro que indica el motivo.

Configurar `velocity-forwarding=true` sin `velocity-secret` detiene el servidor al arrancar, con una línea que lo indica.
