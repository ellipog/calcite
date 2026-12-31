---
title: Páginas web
description: Publica páginas web de un programa de la máquina del servidor en la dirección con la que entran los jugadores.
---

# Páginas web

Un plugin puede tener páginas web en la dirección con la que entran los jugadores, como `http://play.example.org:25565/`, así que el dueño del servidor no tiene que abrir otro puerto. Calcite reenvía cada solicitud a un programa de la misma máquina y devuelve su respuesta. Puede ser un programa que inicie el plugin o uno que el dueño ya tenga en marcha.

Las llamadas de un plugin son demasiado cortas para responder solicitudes, así que las páginas siempre vienen de un programa aparte. Comprueba `has_feature(FEATURE_WEB)` antes de contar con ellas, porque el dueño puede desactivarlas.

Este plugin pone las páginas de un programa bajo `/stats/` y le dice a un jugador dónde están:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Part, Source, Text}

@plugin(id: "stats", name: "Stats", version: "0.1.0")
pub struct Stats {
    pages: Pages
    stats: StatsLink
}

pub struct Pages {}

impl Part for Pages {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.web_route(String("/stats/"), String("127.0.0.1:8000"))
    }
}

@command("stats")
pub fn stats_link(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can get a link.")
    let url = try ctx.web_url(try ctx.player_connection(p), String("/stats/"))
    return Text.plain("Your stats: {url}")
}
```

El ejemplo necesita las capacidades `commands` y `web`. Con `require-trusted-plugins=true`, para `web` el plugin tiene que estar en `trusted-plugins` o recibir una concesión, porque cualquiera que llegue al servidor podrá llegar a un programa al que antes solo llegaba esta máquina.

[El ejemplo Web link](../../plugins/samples/README.md#web-link) toma la ruta y la dirección de su configuración y muestra el enlace para que el jugador pueda hacer clic.

## Rutas {#routes}

`ctx.web_route(path, address)` envía a partir de entonces las solicitudes bajo `path` a `address`. Funciona en callbacks globales, también en `part_load`.

- **La ruta** empieza y termina con `/`, como `/` o `/stats/`. Si varias encajan con una solicitud, gana la más larga. El programa recibe la ruta entera, con `/stats/` incluido.
- **La dirección** es `127.0.0.1:<port>` o `[::1]:<port>`. No se acepta nada de fuera de esta máquina, ni un nombre como `localhost`.
- **Nada de fuera de la ruta entra.** Una solicitud recibe un 400 y nunca llega al programa si una parte de su ruta es `.` o `..`. También cuenta con `\` en lugar de `/`, escrita como `%2e`, `%2f`, `%5c` o `%3b`, y con algo después de un `;`. Lo que está codificado dos veces, como `%252e`, sigue tal cual, porque leído una vez es solo un nombre con un `%`. Así que no decodifiques una ruta más de una vez.
- **Otro plugin puede tener una ruta bajo la tuya.** Si tienes `/` o `/map/`, otro plugin puede aun así quedarse con `/map/admin/`, y las solicitudes bajo esa ruta van a su programa. Solo se rechaza exactamente la misma ruta, con `conflict`.
- **Definir la misma ruta otra vez** cambia su dirección. Una dirección vacía deja la ruta.
- **Una ruta termina** cuando su plugin se desactiva o se descarga. La nueva versión tras una recarga define las suyas, así que hazlo en `part_load`. Las páginas abiertas siguen abiertas si la ruta y la dirección son las mismas.

| Error | Motivo |
| --- | --- |
| `bad_argument` | La ruta o la dirección no son válidas |
| `conflict` | Otro plugin tiene la ruta |
| `budget_exceeded` | El plugin ya tiene 32 rutas |

Si nada responde en la dirección, Calcite vuelve a intentarlo durante 2 segundos. Después, las visitas reciben un 503 y una línea que dice que la página todavía no está disponible. Un navegador que abre una página recibe en su lugar una página pequeña que dice lo mismo y vuelve a intentarlo por sí sola. Así que un plugin puede definir la ruta antes de que su programa esté listo, y nadie nota un reinicio rápido. Solo se envían de nuevo las solicitudes que no cambian nada: `GET`, `HEAD` y `OPTIONS` sin cuerpo.

Un programa que acepta una solicitud y cierra la conexión sin responder está ahí, así que solo espera esa visita. Calcite envía la solicitud hasta 3 veces más en unos 1,5 segundos. Después, la visita recibe un 502, o lo mismo que arriba si el programa no ha respondido a nadie desde la última vez que faltó.

Lo mismo vale para quien llega cuando ya hay tantas conexiones como puede haber. Un `EventSource` de una página se rinde del todo al recibir un 503, así que haz que la página abra otro al cabo de unos segundos.

Si un programa responde con un estado fuera del rango de 100 a 599, la visita recibe un 502 en su lugar.

Los [paquetes de recursos](resource-packs.md) están en el mismo puerto y van primero. Se piden por su SHA-1, así que no estorban.

## Qué recibe el programa {#what-the-program-gets}

El programa habla HTTP/1.1 normal. En una misma conexión pueden llegar varias solicitudes, y funcionan los cuerpos, los flujos de eventos y los WebSockets. Nada de esto ocurre en el tick del servidor, y un programa lento no ralentiza el juego.

Calcite mantiene abiertas las conexiones con el programa y las comparte entre las visitas, así que el programa no debe asociar nada a una conexión, como quién ha iniciado sesión. Haz que él también las mantenga abiertas. Cada conexión nueva ocupa durante un rato uno de los puertos de salida de la máquina, que el juego también necesita, así que Calcite abre como máximo 100 por segundo tras las primeras 64. Las solicitudes que pasen de ahí esperan su turno. Un programa que cierra la conexión tras cada respuesta no puede dar más de unas 100 por segundo.

Calcite quita lo que un cliente dice sobre su procedencia y añade sus propias cabeceras:

| Cabecera | Contiene |
| --- | --- |
| `X-Forwarded-For`, `X-Real-IP` | La dirección desde la que se conectó la visita |
| `X-Forwarded-Host` | El host y el puerto de la barra de direcciones de la visita |
| `X-Forwarded-Proto` | `http`, o `https` si `plugin-web-url` es una dirección `https://` y la visita usó su host |
| `Forwarded` | Lo mismo, como lo escribe RFC 7239 |

Las llevan todas las solicitudes que pasan por Calcite, y una visita no puede falsificarlas ni omitirlas. Una solicitud sin ellas viene de esta máquina, por ejemplo del propio plugin. Así puede un programa reservar algunas rutas para su plugin. Usa además un secreto, porque otros programas de la máquina también pueden enviar solicitudes.

Las demás cabeceras pasan tal como las envió la visita. No confíes nunca en una que algunos proxies usan para la dirección de la visita, como `True-Client-IP`, `CF-Connecting-IP` o `X-Client-IP`, porque cualquiera puede escribir en ella lo que quiera. Comprueba qué cabecera lee tu framework.

Calcite rechaza las solicitudes que podrían leerse de más de una manera, como una con dos longitudes. No reenvía los campos `Trailer`, ni `Expect`, ni ningún `Upgrade` que no sea a WebSocket. Una solicitud con cuerpo llega con `Connection: close`, para que ninguna parte del cuerpo pueda pasar por una solicitud.

## La dirección {#the-address}

`ctx.web_url(connection, path)` da la dirección de una página para un jugador. Lleva el host que ese jugador escribió para entrar, porque se sabe que llega al servidor. Pídela de nuevo para cada jugador y no la guardes. La ruta puede terminar en una consulta y un fragmento, como `/stats/me?tab=kills#top`. Funciona en callbacks de región, globales y de red.

Si el dueño del servidor ha configurado `plugin-web-url`, todas las direcciones empiezan por ella.

| Error | Motivo |
| --- | --- |
| `bad_argument` | La ruta no puede ser una ruta de página: no empieza por `/`, empieza por `//`, tiene una parte `.` o `..` en su ruta (aunque esté escapada), supera 2048 bytes, o tiene un carácter de control o no ASCII o un carácter prohibido como un espacio o una barra invertida |
| `not_found` | La ruta no está bajo ninguna de las del plugin |
| `denied` | No se puede conocer la dirección: el servidor está tras el reenvío de Velocity, el cliente envió un host que no es un nombre normal ni una dirección IP, o a la dirección de `plugin-web-bind` solo llega esta máquina. El dueño tiene que configurar `plugin-web-url` |

Las páginas del puerto del juego se envían por HTTP sin cifrar. Cualquiera que esté en el camino puede leerlas, incluidas las cookies. Pon el secreto de un jugador después de la `#`, que los navegadores no envían, y haz que funcione una sola vez.

## Límites {#limits}

| Qué | Límite |
| --- | --- |
| Conexiones a la vez | 1000 en total, y `plugin-web-connections-per-address` desde una dirección pública |
| Conexiones nuevas con programas | 100 por segundo entre todos los plugins, tras las primeras 64. Una solicitud espera como máximo 15 segundos por una |
| La cabecera de una solicitud | 16 KiB, en 10 segundos |
| El cuerpo de una solicitud | Al menos 1 KiB por segundo, medido durante un minuto |
| Solicitudes enviadas por adelantado | 64 KiB en una conexión, mientras se responden las anteriores |
| El comienzo de una respuesta | 2 minutos |
| Silencio en un flujo de eventos o un WebSocket | 1 hora. Envía algo de vez en cuando |
| Una visita que no recibe nada | 1 minuto |
| Visitas atrasadas | 256 a la vez con algo que lleva más de un segundo esperando. Primero se corta a quien lleva más tiempo atrasado |
| Memoria para lo que espera a enviarse | 64 MiB para todas las páginas juntas, 16 MiB para una dirección pública y 8 MiB para una conexión |

Si una visita lee despacio, el programa tiene que esperar, y aun así una descarga grande llega entera. En Windows, Calcite no puede hacer esperar al programa: una visita que se retrasa más de 8 MiB queda desconectada. Allí, las páginas del puerto del juego también pueden tener que esperar a un tick, y con `plugin-web-bind` no.

Para lo que puede configurar el dueño del servidor, consulta [Páginas web de plugins](../guide/configuration.md#plugin-web-pages).

Referencia: [páginas web](api/web.md).
