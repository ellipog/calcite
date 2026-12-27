---
title: Cómo reiniciar un servidor de Minecraft sin expulsar a los jugadores
description: Reinicia o actualiza un servidor de Minecraft mientras todos siguen conectados, con el comando restart de Calcite, o con un proxy o /transfer en Paper, Fabric y vanilla.
---

# Cómo reiniciar un servidor de Minecraft sin expulsar a los jugadores

Los servidores vanilla, Paper, Fabric y NeoForge desconectan a todos cuando se detienen. Hay tres formas de evitarlo:

| Forma | Funciona con | Qué ven los jugadores |
| --- | --- | --- |
| [El reinicio de Calcite](#restart-calcite) | Calcite en Linux y macOS | Una pausa corta. Siguen en el mundo |
| [Un proxy y un segundo servidor](#use-a-proxy-and-a-second-server) | Paper y Calcite, y Fabric o Forge con un mod para ello | Pasan al segundo servidor y después vuelven |
| [`/transfer` y un segundo servidor](#use-transfer-and-a-second-server) | Cualquier servidor de Java Edition desde Minecraft 1.20.5 | Se conectan al segundo servidor y después vuelven |

## Reiniciar Calcite {#restart-calcite}

Escribe esto en la consola del servidor, o `/restart` en el juego si eres operador de nivel 4:

```text
restart
```

El nuevo proceso del servidor arranca mientras el antiguo sigue en marcha. Cuando el nuevo está listo, el antiguo guarda el mundo y le entrega las conexiones de los jugadores. Nadie se desconecta ni ve una pantalla de carga. Con dos jugadores en un mundo pequeño, la pausa [duró 0,14 segundos](../hosting.md#how-long-it-takes). Dura más cuando hay más que guardar.

Los jugadores pueden notar que:

- se cierra el cofre u otra pantalla que tuvieran abierta;
- si estaban comiendo o tensando un arco, tienen que empezar de nuevo.

Si el proceso nuevo no puede arrancar, el antiguo sigue con todos conectados y la consola dice por qué.

### Actualizar sin expulsar a nadie {#update-without-kicking-anyone}

`update` instala la versión más reciente de Calcite y la arranca de la misma forma:

```text
update
```

Una nueva versión de Minecraft es otra cosa. `upgrade` pasa el servidor a ella, y los jugadores también necesitan esa versión, así que tienen que volver a entrar.

### Reiniciar a una hora fija {#restart-at-a-set-time}

Si Calcite está [instalado como servicio en Linux](start.md#install-it-with-one-command), ejecuta `crontab -e` y añade esta línea para reiniciarlo cada día a las 5 de la mañana:

```text
0 5 * * * ~/calcite/manage console restart
```

Si el servidor se instaló como root, usa `sudo crontab -e` y `/usr/local/bin/calcite console restart`. En Docker, con un contenedor llamado `calcite`:

```text
0 5 * * * docker kill --signal USR2 calcite
```

En Pterodactyl o Pelican, crea una tarea programada que envíe el comando `restart`.

Estas opciones detienen antes el servidor, así que desconectan a todos: `~/calcite/manage restart`, `systemctl restart`, `docker restart` y el botón de reinicio del panel.

### Avisar a los jugadores {#tell-players-about-it}

Los jugadores no reciben ningún aviso de un reinicio, salvo que pongas esto en `calcite.properties`:

```properties
restart-messages=true
```

Entonces ven "Reiniciando… volvemos en un momento" sobre la barra rápida y, después, "¡De vuelta! (el reinicio tardó 312 ms)". Puedes [cambiar los dos textos](../hosting.md#hot-restart-settings).

### Cuándo los jugadores tienen que volver a entrar de todos modos {#when-players-still-have-to-join-again}

- En Windows, `restart` detiene el servidor y lo vuelve a arrancar.
- Quien todavía esté iniciando sesión durante el reinicio tiene que intentarlo otra vez.
- Algunos ajustes y plugins necesitan que el servidor se detenga antes, como `record-inputs` o un plugin que almacena el mundo. Consulta [Reinicios que detienen antes el servidor](../hosting.md#restarts-that-stop-first).

Después de añadir un plugin con bloques u objetos nuevos, o un paquete de datos que cambia biomas, los jugadores ven una pantalla de carga un momento, pero siguen conectados.

## Usar un proxy y un segundo servidor {#use-a-proxy-and-a-second-server}

Los jugadores se conectan al proxy, que puede moverlos de un servidor a otro. Necesitas un segundo servidor que esté en marcha mientras el primero se reinicia. Basta con un mundo vacío.

1. Pon [Velocity](https://docs.papermc.io/velocity/getting-started/) delante de tu servidor. Su documentación dice [con qué servidores funciona](https://docs.papermc.io/velocity/server-compatibility/) y qué mods necesitan Fabric y Forge. Para Calcite, consulta [Detrás de un proxy](proxies.md).
2. Pon los dos servidores en `velocity.toml`. Cuando alguien entra o es expulsado de un servidor, Velocity prueba los de `try` en ese orden:

   ```toml
   [servers]
   survival = "127.0.0.1:30066"
   lobby = "127.0.0.1:30067"

   try = ["survival", "lobby"]
   ```

3. Antes del reinicio, escribe `send all lobby` en la consola de Velocity. Quien siga en `survival` cuando se detenga también pasa a `lobby`.
4. Reinicia el servidor. Cuando vuelva a estar en marcha, escribe `send all survival`.

## Usar `/transfer` y un segundo servidor {#use-transfer-and-a-second-server}

Sin proxy, `/transfer` puede enviar a los jugadores a otro servidor. Tienen que poder conectarse a las dos direcciones.

1. Pon `accepts-transfers=true` en el `server.properties` de los dos servidores y reinícialos una vez.
2. Antes del reinicio, escribe esto en la consola del primer servidor, con la dirección y el puerto del segundo:

   ```text
   transfer lobby.example.com 25565 @a
   ```

3. Reinicia el primer servidor. Cuando vuelva a estar en marcha, envía a todos de vuelta desde la consola del segundo:

   ```text
   transfer play.example.com 25565 @a
   ```

## Cambios que no necesitan un reinicio {#changes-that-dont-need-a-restart}

| Qué has cambiado | Escribe esto en vez de reiniciar |
| --- | --- |
| Recetas, tablas de botín, funciones o progresos de un paquete de datos | `reload`, o `minecraft:reload` en Paper |
| `whitelist.json` | `whitelist reload` |
| Un plugin de Calcite | `plugin update <id>` o [`plugin reload <id>`](../plugins/reloading.md). El servidor avisa si aun así hace falta un reinicio |
