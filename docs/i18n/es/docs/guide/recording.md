---
title: Grabación y reproducción
description: Grabar entradas del servidor y reproducirlas de forma determinista.
---

# Grabación y reproducción

Calcite puede grabar todo lo que entra al servidor desde el exterior y reproducirlo después. Un error que encontró un jugador se puede reproducir en el mismo tick, con los mismos paquetes, tantas veces como quieras, y volver a reproducirlo con una corrección para comprobar que desapareció.

## Grabar {#record}

En `calcite.properties`:

```properties
record-inputs=true
```

Cada arranque escribe entonces un nuevo registro de entradas en `recordings/`, nombrado por el día: `2026-10-28-1.inputs`, luego `-2` y así sucesivamente. Guarda lo que la red entregó al servidor y cuándo, cada tick, el reloj, los bytes aleatorios que generó, las respuestas de Mojang, cada línea escrita en la consola y lo que el servidor leyó de los archivos del mundo en el orden en que los pidió, junto con un hash de cada paquete que envió y cada línea que registró.

Con plugins cargados, también guarda lo que el reloj decidió de sus llamadas, en el tick y mientras se cargan y se descargan: cuáles se quedaron sin tiempo, cuáles se saltaron porque su plugin ya había gastado su tiempo del tick y cuándo ocurrió cada fallo. Una reproducción se rige por esto y no por su propio reloj, así que detiene, salta y desactiva plugins en las mismas llamadas en una máquina más rápida o más lenta. Los plugins no se pueden recargar en vivo mientras el servidor graba.

Un plugin con la capacidad `world_files`, como uno que hace copias de seguridad, lee mundos enteros. El registro solo guarda cuántos bytes dio cada una de esas lecturas y su suma de verificación. Una reproducción no puede darle al plugin lo que contenían, así que lo dice cuando llega a una y desde ahí deja de ser igual.

Un hilo dedicado escribe el registro tras cada vuelta del bucle, así que el tick nunca espera al disco. Grabar cuesta alrededor de un microsegundo por cada chunk de 7 KB enviado, para calcular su hash; desactivado, no cuesta nada.

El registro contiene lo que enviaron los jugadores y la clave privada del servidor. Mantenlo en privado.

## Reproducir {#replay}

Inicia el servidor en la misma carpeta con el registro:

```sh
./calcite --replay recordings/2026-10-28-1.inputs
```

Se ejecuta sin red, recibiendo lo que guarda el registro en cada punto donde habría consultado al exterior, y comprueba que envía y registra exactamente lo mismo:

```text
Replayed recordings/2026-10-28-1.inputs: 55 ticks, 8 packets and lines compared, 0 different
```

Una reproducción que diverge se detiene en la primera diferencia e indica dónde ocurrió, por ejemplo `at tick 5, connection 2 was sent packet 0x02 of 40 bytes, where the recording sent connection 2 packet 0x03 of 3 bytes`.

Los archivos que el servidor lee al iniciar no están en el registro, así que reproduce con los mismos ajustes y el mismo mundo. Una reproducción no escribe nada en el mundo y solo registra en la consola.

El entorno de plugins tiene su propio mecanismo de reproducción. Consulta [E/S asíncrona](../plugins/async-io.md).

## Por qué funciona {#why-it-works}

El tick del servidor es determinista: dadas las mismas entradas en el mismo orden, hace exactamente lo mismo en un hilo o en varios. Todo lo que llega desde fuera del servidor pasa por un único punto, que el registro graba y la reproducción sustituye. Cada prueba de red de la propia suite de Calcite graba su escenario y lo reproduce, de modo que cada ruta cubierta por las pruebas se verifica para reproducirse con exactitud.
