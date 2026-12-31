---
title: Páginas web
description: Sirve páginas web en el propio puerto del servidor y obtén la dirección en la que las encuentra el navegador de un jugador.
---

# Páginas web

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Rutas en el propio puerto del servidor cuyas solicitudes van a un programa de esta máquina, y la dirección en la que las encuentra el navegador de un jugador.

## web_route

A partir de ahora, las solicitudes web bajo `path` van al programa que está en `address`, fuera del tick. Si encajan varias rutas, gana la más larga. La ruta es de este plugin hasta que la deje, se desactive o se descargue. La nueva versión tras una recarga en caliente define las suyas, y también hay que hacerlo en cada arranque. Calcite quita lo que un cliente dice sobre su procedencia y añade sus propios `X-Forwarded-For`, `X-Forwarded-Host`, `X-Forwarded-Proto`, `X-Real-IP` y `Forwarded`, así que el programa distingue las solicitudes de fuera de las del plugin. Los visitantes reciben un 503 mientras nada responde en `address`. Definir la misma ruta otra vez cambia su dirección. Devuelve `conflict` si otro plugin tiene la ruta, `bad_argument` si la ruta o la dirección no son válidas y `budget_exceeded` a partir de 32 rutas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 427 | 1.28 | global, server, live | `web` | `web` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_web_route(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* address_ptr, size_t address_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `path` | `str` | Empieza y termina con `/`, como `/` o `/map/`. Como máximo 256 bytes, sin `%`, `?`, `#`, `//` ni partes `.` o `..`. |
| `address` | `str` | `127.0.0.1:<port>` o `[::1]:<port>`. Vacía, deja la ruta. |

Devuelve 0 si la operación se completa correctamente.

## web_url

La dirección en la que el navegador de un jugador encuentra una de las páginas de este plugin. Es `plugin-web-url` seguido de `path` si el operador la ha configurado. Si no, es `http://<host>:<port><path>`, con el host al que se conectó el cliente de ese jugador y el puerto en el que están las páginas. Devuelve `not_found` para una ruta que no está bajo ninguna de las de este plugin. Sin esa opción devuelve `denied` cuando no se puede conocer la dirección: tras el reenvío de Velocity, si el cliente envió un host que no es un nombre normal ni una dirección IP, o si `plugin-web-bind` es una dirección a la que solo llega esta máquina.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 428 | 1.28 | region, global, net, server, live | `web` | `web` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_web_url(uint64_t ctx, uint64_t connection, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | La conexión del jugador, o el identificador de la actual. |
| `path` | `str` | La ruta de la página, que puede terminar en una consulta y un fragmento, como `/at/1/2#key=abc`. |

Resultado: `str`. La dirección.
