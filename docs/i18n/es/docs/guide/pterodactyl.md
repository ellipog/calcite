---
title: Egg para Pterodactyl y Pelican
description: Monta un servidor de Minecraft con Calcite en un panel Pterodactyl o Pelican. Importa el egg, crea el servidor, elige una versión y actualízala.
---

# Egg para Pterodactyl y Pelican

Con el egg de Calcite, un panel Pterodactyl o Pelican instala el servidor, lo inicia, lo detiene y muestra su consola. Necesitas un panel con un nodo que funcione y una cuenta de administrador en él. Si el panel es de una empresa de alojamiento, pídele que importe el egg.

Estos pasos se probaron en Pterodactyl 1.15.3 y 2.0.0, y en Pelican 1.0.1.

## 1. Importa el egg {#1-import-the-egg}

| Panel | Egg | Dónde, en el área de administración |
| --- | --- | --- |
| Pterodactyl 2 | [Egg de Pterodactyl](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Eggs, y luego Import egg |
| Pterodactyl 1 | [Egg de Pterodactyl](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Nests, y luego Import Egg. Elige un nest, como Minecraft |
| Pelican | [Egg de Pelican](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json) | Eggs, luego Import y luego URL |

En Pterodactyl, guarda el egg como archivo y elige ese archivo. En Pelican, pega la dirección del egg.

## 2. Crea el servidor {#2-create-the-server}

1. En el área de administración, crea un servidor. Elige su propietario, su nodo y un puerto, que el panel llama allocation.
2. Elige el egg Calcite.
3. En **Calcite build**, escribe `release` para la última versión estable, o deja `latest` para la última nightly. [Nightlies y versiones estables](start.md#nightlies-and-stable-releases) explica en qué se diferencian.
4. Define los límites de memoria, disco y CPU. Un 100 % de CPU es un hilo, y en Pterodactyl 0 significa sin límite.
5. Crea el servidor. El panel descarga e instala Calcite.

## 3. Inícialo {#3-start-it}

1. Abre el servidor y pulsa Start.
2. La primera vez, el panel muestra el EULA de Minecraft. Si estás de acuerdo, pulsa I Accept y el servidor se inicia.
3. Cuando la consola diga `Done`, entra en Minecraft con la dirección del nodo y el puerto del servidor, como `203.0.113.5:25565`.
4. Para usar comandos en el juego, escribe `op` y tu nombre de jugador en la consola del panel.

El botón Stop guarda el mundo y detiene el servidor. `restart` en la consola lo reinicia mientras [los jugadores siguen conectados](../hosting.md#hot-restarts).

## Actualízalo {#update-it}

1. Haz una copia de seguridad del servidor y detenlo.
2. Para cambiar a otra versión, ajusta **Calcite build** en Startup.
3. En Settings, reinstala el servidor.
4. Inícialo.

La reinstalación reemplaza el programa y conserva el mundo, los ajustes y los plugins.

## Cambia los ajustes {#change-the-settings}

Cambia `server.properties` y `calcite.properties` en Files y reinicia el servidor. [Configuración](configuration.md) enumera los ajustes. El puerto viene del panel: el egg lo escribe en `server.properties` en cada inicio.

[Docker](docker.md#pterodactyl-and-pelican) tiene todas las variables del egg, los reinicios en caliente hacia una versión nueva y las actualizaciones automáticas.
