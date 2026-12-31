---
title: Comandos
description: Añade comandos con argumentos, responde a quien los escribió y ejecuta comandos de consola.
---

# Comandos

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Árboles de comandos Brigadier registrados al cargar, respuestas a los emisores y comandos de consola.

## command_register

Registra un árbol de comandos. El anfitrión lo filtra por permisos y lo envía a los clientes dentro del árbol de vanilla, para que los argumentos se completen y validen igual que en los comandos de vanilla.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, solo durante la carga | `commands` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `spec` | `bytes` | Un compuesto NBT: `path`, las palabras literales, la primera de las cuales puede empezar con una `/` propia; `args`, los argumentos con sus analizadores de Brigadier; `optional_from`, el índice del primero opcional; `permission`, el nodo; y `scope`, `region` para jugadores, `global` también para la consola, o `live` para ambos, ejecutado por la instancia live del plugin. Además, `replace` (un bool, para tomar un nombre que tiene vanilla), `replace_calcite` (lo mismo para uno propio de Calcite; ambos requieren `whole_world`) y `namespace` (una de las carpetas de datos del plugin en minúsculas, que va delante del nombre en lugar del ID del plugin). Desde 1.900 también `joins`, un bool, para una parte de un comando que tiene vanilla u otro plugin: con la ruta `team` y `shop`, `/team shop` es del plugin y el resto de `/team` sigue como estaba, para las mismas personas. También requiere `whole_world`. También se puede incluir `help`, texto sin formato opcional para `/help`, de hasta ocho líneas y 2048 bytes en UTF-8. El único carácter de control de los grupos C0 y C1 permitido es LF. Se prohíben los tabuladores, DEL y el signo de sección (`U+00A7`) que introduce los códigos de color. `@command` comprueba el texto de ayuda durante la compilación. El servidor lo comprueba al registrar el comando. |

Resultado: [`handle:command`](README.md#handles). El comando.

## command_reply

Responde al emisor del comando actual.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `text` | `bytes` | La respuesta como componente de texto NBT. |
| `failure` | `bool` | Muestra la respuesta como un fallo, en rojo, igual que los errores de vanilla. |

Devuelve 0 si la operación se completa correctamente.

## command_run_console

Ejecuta un comando como la consola en la barrera.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global, server, live | `console` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `line` | `str` | El comando sin la `/`. |

Devuelve 0 si la operación se completa correctamente.

## command_add

Registra un comando, como `command_register`, cuando el plugin ya se ha cargado. Los jugadores lo tienen en los próximos comandos que reciben, como tarde en el siguiente tick. Si la llamada falla, no se registra. Un plugin puede tener 4096 comandos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1501 | 1.900 | global, server, live | `commands` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_add(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `spec` | `bytes` | La especificación del comando, como la recibe `command_register`. |

Resultado: [`handle:command`](README.md#handles). El comando.

## command_remove

Retira un comando que registró el plugin. Devuelve `stale_handle` si no lo tiene.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1502 | 1.900 | global, server, live | `commands` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_remove(uint64_t ctx, uint64_t command);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `command` | [`handle:command`](README.md#handles) | El comando. |

Devuelve 0 si la operación se completa correctamente.

## player_run_command

Ejecuta un comando como un jugador, con sus permisos, en la barrera. Es como si lo hubiera escrito, pero no se dispara `command_preprocess`. Uno que firma su mensaje, como `/msg`, no se ejecuta en un servidor que exige firmas. El jugador tiene lo que `player_set_permissions` y la lista de operadores le daban cuando se pidió, aunque la misma llamada lo retire.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1503 | 1.900 | region, global, server, live | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_run_command(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `line` | `str` | El comando, sin la `/`. |

Devuelve 0 si la operación se completa correctamente.

## command_names

Los nombres de todos los comandos que hay, los del servidor y los de los plugins. Los de un plugin están también tras su espacio de nombres, como `shop:balance`. Un comando que esta llamada ha añadido está entre ellos.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1517 | 1.900 | region, global, net, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Una lista NBT de cadenas, sin `/`.

## command_run_now

Ejecuta un comando como la consola, una entidad o un bloque de comandos antes de volver, después de todo lo que la llamada ha hecho hasta entonces, de modo que la siguiente llamada lee lo que ha resultado. Se mantiene aunque la llamada falle después. No se dispara `command_preprocess`. Mientras se ejecuta un comando, como dentro de uno del plugin o de un evento que ese provocó, este entra en su cola, como en el juego: se ejecuta cuando terminan la llamada y lo que se dio antes, `later` es `command` y `known` dice si es un comando que tiene. Con `hears` no espera a eso. En los demás casos: Si aún no puede ejecutarse, queda en cola como con `command_run_console`, y `later` dice por qué: `heard`, un plugin escucha algo que el comando puede provocar, y el servidor no llama a ningún plugin mientras está en curso la llamada de otro; `before`, un comando dado antes aún espera; `packets`, un plugin intercepta lo que se envía a los clientes; `busy`, el servidor está en medio de algo; `plugin`, es el comando de otro plugin; o `native`, quien llama es un plugin nativo. Una línea que no se puede leer no se ejecuta, no se avisa a nadie, y `fault` dice qué tiene mal.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1522 | 1.900 | server | `console` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_run_now(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `from` | `bytes` | Quién lo ejecuta, un compound NBT. Vacío es la consola. `entity`, un identificador, es una entidad, y una vagoneta con bloque de comandos lo ejecuta como tal. `block`, una posición, y `world`, un identificador, son un bloque de comandos. `at`, tres doubles, `yaw`, `pitch`, `world` y `level`, de 0 a 4, cambian dónde lo ejecuta la consola o una entidad y qué puede hacer. Con `hears` 1, lo que dice vuelve en `said` y nadie más lo recibe. Desde 1.900, con `as_is` 1 una línea de `/function` ejecuta la función como la llama el propio código del juego: nadie pregunta si pueden usar `/function`, sus comandos se ejecutan sin importar lo que puedan hacer ellos mismos y se les comunica lo que dicen, pero una `@` en uno solo funciona si pueden usarla. |
| `line` | `str` | El comando, sin la `/`. |

Resultado: `bytes`. Un compound NBT. `fault` si la línea no se puede leer, con las palabras del juego en inglés y en qué punto, y `known` 1. `later` si queda en cola, y con él `known` si es `command`. Si no, `known`, si es un comando que tiene, `success` y `result`, lo que ha resultado, y con `hears` también `said`, una lista de componentes de texto.

## player_run_command_now

Ejecuta un comando como un jugador, con sus permisos, antes de volver, como `command_run_now` para la consola. Si aún no puede ejecutarse, queda en cola como con `player_run_command`, y `later` dice por qué.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1523 | 1.900 | server | `player_admin` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_run_command_now(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | El jugador. |
| `line` | `str` | El comando, sin la `/`. |

Resultado: `bytes`. Como en `command_run_now`, sin `said`.

## argument_look

Mira un solo argumento de un comando, para un plugin que lee sus comandos él mismo. `read` dice hasta dónde llega el lector de Minecraft en un punto de un texto y qué entiende, o qué está mal y dónde. `suggest` dice qué completa Minecraft ahí, `find` a qué entidades, perfiles o lugar se refiere para quien pregunta, y `test` si un predicado se cumple para un bloque o un ítem. No cambia nada. Que se puedan usar selectores lo dice quien llama, con `selectors` dentro de `by`: el servidor no comprueba ningún permiso. La guía de comandos dice qué se puede pedir y qué se recibe. Devuelve `bad_argument` para una pregunta o un tipo que no existe, `stale_handle` para una entidad o un mundo que ya no está, `budget_exceeded` para un texto de más de 32.767 unidades UTF-16 o un selector que elige más de 65.536 entidades, y `wrong_phase` cuando el servidor está en medio de algo y no puede mirar alrededor. Un plugin nativo recibe `unsupported` para `find` de un `game_profile`, que puede tener que esperar la respuesta de Mojang.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1640 | 1.900 | server | `whole_world` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `ask` | `bytes` | Qué mirar, un compound NBT. |

Resultado: `bytes`. Lo que es, un compound NBT.

## command_turn

Mientras se ejecuta un comando, hace que su cola vuelva a llamar al plugin cuando le toque, después de lo que se dio antes: una llamada de comando cuya entrada tiene `turn`, el número, y un `command` vacío. Así, un plugin que ejecuta un comando suyo respeta el orden del juego. Falso si no se ejecuta ningún comando, y entonces no pasa nada.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1660 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_turn(uint64_t ctx, int64_t number, uint32_t* out);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `number` | `i64` | Lo que recibe la llamada, para que el plugin la reconozca. |

Resultado: `bool`. Si se está ejecutando un comando y ya lo tiene.

## command_check

Si una línea podría ejecutarse: si quien fuera a ejecutarla tiene el comando que nombra la primera palabra, y qué tiene mal el resto, como lo vería `command_run_now`. No se ejecuta nada ni se avisa a nadie.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 1661 | 1.900 | server | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_command_check(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `from` | `bytes` | Quién lo ejecutaría, como en `command_run_now`, o `player`, un identificador, para un jugador. |
| `line` | `str` | El comando, sin la `/`. |

Resultado: `bytes`. Un compound NBT: `known`, si lo tiene, y `fault`, qué tiene mal la línea, si no se puede leer. Si el comando no existe o está incompleto, `unknown` es el componente de texto que se le mostraría.
