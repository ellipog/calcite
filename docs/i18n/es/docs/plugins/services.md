---
title: Servicios
description: Funciones que un plugin exporta con un nombre y una versión para que otros plugins las llamen, y métodos que añade al servidor de gestión.
---

# Servicios

Un servicio es un conjunto de funciones que un plugin exporta para que otros las llamen, tanto si cada plugin es nativo como si es WebAssembly. Un plugin exporta un servicio por nombre y versión semántica mientras se carga, y otro lo busca por el ID del plugin que lo exporta, el nombre y un requisito de versión, y después llama a sus funciones por índice. Cada llamada es bytes de entrada y bytes de salida, y los servicios tipados del SDK convierten esos bytes en una struct de argumentos y una respuesta.

Las llamadas requieren la característica `services` y la capacidad `messaging`, que se concede al solicitarla.

## Servicios tipados {#typed-services}

Las funciones de un servicio tipado se declaran una vez, cada una como una struct con sus argumentos, y el plugin que exporta y quienes lo llaman guardan cada uno una copia de las declaraciones que usan. El SDK escribe cómo viajan como bytes los argumentos y la respuesta, y a qué función llega cada llamada:

- `@service_fn(service:, version:, index:, answer:)` se pone en la struct de argumentos de una función. `service` es el nombre del servicio, `version` la versión del servicio de la que es la declaración, `index` el número de la función en el servicio, y `answer` el nombre del tipo con el que responde: `String`, un tipo numérico, `bool` o una struct `@nbt`. Una respuesta que es una lista, un mapa o un opcional va dentro de una struct `@nbt`. Una función que no responde nada omite `answer`. La struct obtiene `lookup(ctx, plugin)`, que busca el servicio en el plugin con ese ID en cualquier versión con la misma versión mayor que la declaración, y `call(ctx, service)`, que llama a la función con los campos de la struct como argumentos y devuelve su respuesta.
- `@export_fn` se pone en la función que implementa una: `fn(ctx, args: T) -> A`, o `fn(ctx, caller: String, args: T) -> A` para saber el ID del plugin que llama, donde `T` es la struct `@service_fn` y `A` su respuesta, o sin resultado si no responde nada. El contexto es aquel desde el que la llaman, un `RegionCtx`, `GlobalCtx` o `NetCtx`, y la función puede fallar con `AbiError`. La compilación falla si el resultado no es la respuesta que declara `T`.
- `@export_service(name:, version:)` se pone en una struct cuyos campos son las funciones del servicio, cada uno la parte de un `@export_fn`: una struct con el nombre de la función en UpperCamelCase, como `ServeDeposit` para `serve_deposit`. La struct `@plugin` incluye la struct `@export_service`, no las funciones. Salvo que el plugin nombre su parte en otro sitio, la compilación falla en un `@export_fn` que ninguna struct `@export_service` incluye. Una llamada va a la función con su índice, sea cual sea el orden de los campos.

Un plugin cuyo servicio incluye dos funciones con el mismo índice, o una función cuyo `@service_fn` es de otro servicio o de otra versión mayor, no se carga, y registra en el log cuál.

Este banco exporta un servicio de dos funciones: `deposit`, solo para la tienda, y `balance`.

```calx
import calcite.{AbiError, GlobalCtx, STATUS_DENIED}
import calcite.attrs.{Owner, export_fn, export_service, nbt, plugin, save, service_fn}

@plugin(id: "bank", name: "Bank", version: "1.2.0")
pub struct Bank {
    vault: Vault
    service: BankService
}

@save(per: Owner.Global)
pub struct Vault {
    pub coins: i32 = 0
    pub deposits: i32 = 0
}

// The service's declarations, which its callers copy.
@nbt
pub struct Totals {
    pub coins: i32 = 0
    pub deposits: i32 = 0
}

@service_fn(service: "bank", version: "1.2.0", index: 0, answer: "i32")
pub struct Deposit {
    pub coins: i32
    pub note: String = ""
}

@service_fn(service: "bank", version: "1.2.0", index: 1, answer: "Totals")
pub struct Balance {}

@export_service("bank", version: "1.2.0")
pub struct BankService {
    deposit: ServeDeposit
    balance: ServeBalance
}

@export_fn
pub fn serve_deposit(ctx: GlobalCtx, caller: String, d: Deposit) -> i32 ! AbiError {
    if caller != "shop" { fail AbiError { code: STATUS_DENIED } }
    var v = try Vault.of(ctx)
    v.coins += d.coins
    v.deposits += 1
    try v.put(ctx)
    return v.coins
}

@export_fn
pub fn serve_balance(ctx: GlobalCtx, _: Balance) -> Totals ! AbiError {
    let v = try Vault.of(ctx)
    return Totals { coins: v.coins, deposits: v.deposits }
}
```

La tienda copia la declaración a la que llama y deposita 5 monedas cuando un jugador ejecuta `/sell`:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin, service_fn}
import calcite.kit.{Source, Text}

@plugin(id: "shop", name: "Shop", version: "1.0.0")
pub struct Shop {
    sell: Sell
}

@service_fn(service: "bank", version: "1.2.0", index: 0, answer: "i32")
pub struct Deposit {
    pub coins: i32
    pub note: String = ""
}

@command("sell")
pub fn sell(ctx: GlobalCtx, src: Source) -> Text ! Text {
    _ = src
    let bank = match Deposit.lookup(ctx, String("bank")) {
        ok(s) => s,
        err(_) => fail Text.plain("The bank isn't open."),
    }
    let sale = Deposit { coins: 5, note: String("sale") }
    let total = match sale.call(ctx, bank) {
        ok(n) => n,
        err(e) => fail Text.plain("The bank refused: {e.name()}."),
    }
    return Text.plain("Sold. The bank holds {total} coins.")
}
```

### Versiones {#versions}

La versión de un servicio tipado, tanto en `@service_fn` como en `@export_service`, es una versión de lanzamiento, tres números como `1.2.0`, porque una búsqueda por versión mayor no encuentra ninguna versión preliminar. `lookup` pide la versión mayor de la declaración, así que quien llama, compilado con una versión menor de un servicio, llama a un exportador en cualquier versión menor de la misma mayor. Dentro de una versión mayor, cada cambio sigue funcionando en los dos sentidos:

- El exportador ignora un campo que no conoce, así que un campo que añade quien llama más nuevo llega a un exportador más antiguo como si no se hubiera enviado.
- Un campo que falta toma su valor por defecto, o `none` si es opcional, así que un exportador más nuevo lee la llamada de quien llama más antiguo con el campo añadido en su valor por defecto. Un campo sin ninguno de los dos tiene que estar, o la llamada recibe `bad_argument`.
- Así que un campo añadido en una versión menor tiene un valor por defecto o es opcional.
- Una función añadida en una versión menor toma un índice propio. Un exportador más antiguo responde a una llamada a ella con `not_found`.

Cualquier otro cambio rompe a quienes llaman y requiere una nueva versión mayor: quitar, renombrar o cambiar el tipo de un campo, añadir un campo sin valor por defecto, hacer obligatorio un campo opcional, cambiar el índice de una función o el tipo de su respuesta, y quitar una función. Un plugin exporta cada nombre de servicio en una sola versión, así que, en cuanto exporta la nueva mayor, quienes llaman compilados con la anterior reciben `not_found` de `lookup`.

### Respuestas y errores {#answers-and-errors}

Los argumentos viajan como un compuesto NBT con una clave por campo, por el nombre del campo, y la respuesta como una etiqueta NBT, cada uno en la forma en que la ABI pasa NBT: el tipo de la etiqueta y después su valor, sin nombre. Cada valor viaja como la etiqueta que corresponde a su tipo, como un int para un `i32`, un byte para un `bool`, una lista para una `List` y un compuesto para una struct `@nbt`, y se lee de esa etiqueta o, cuando no se pierde nada, de una más estrecha: un `i16`, `i32` o `i64` de un entero más estrecho, como un byte, y un `f64` de un float. Cualquier otra etiqueta es otro tipo. Una función que no responde nada no envía bytes. Un plugin en otro lenguaje llama a un servicio tipado, o lo atiende, con los mismos bytes mediante `service_call` y sus propias llamadas `service`.

Una llamada tipada falla con los estados con los que falla `service_call`, [más abajo](#calls), y con estos:

| Estado | Cuándo |
| --- | --- |
| `not_found` | Desde `lookup`: el plugin no está cargado, o no exporta ningún servicio con ese nombre en la versión mayor de la declaración. Desde `call`: el exportador no tiene ninguna función en ese índice, como una que añadió una versión menor posterior. |
| `bad_argument` | El exportador no pudo leer los argumentos según su declaración: no son un solo compuesto sin nada detrás, falta un campo sin valor por defecto, o un campo tiene otro tipo. La función no se ejecutó. |
| `bad_layout` | La respuesta no es una sola etiqueta del tipo que indica la declaración de quien llama, o no está vacía cuando no indica ninguno. La función se ejecutó, así que lo que hizo se mantiene salvo que falle la llamada de quien llama. |
| El estado de la función | La función falló con `AbiError`, cuyo estado recibe quien llama sin cambios. Nada de lo que hizo se mantiene. |

## Exportar {#exporting}

Tanto con `@export_fn` como con `@export_service`, llama a un manejador que declare `RegionCtx`, `GlobalCtx` o `NetCtx` solo desde ese mismo ámbito. El autor del servicio debe indicar a los consumidores qué ámbito deben usar. El SDK no rechaza la discrepancia antes de ejecutar el manejador, pero el host sigue comprobando cada operación en el ámbito real de quien llama.

`@export_service(name:, version:)` también se pone en una función con bytes de entrada y de salida, `fn(ctx, caller: String, input: List<u8>) -> List<u8>`, que además puede fallar con `AbiError`. Exporta el servicio al cargarse el plugin y ejecuta la función en cada llamada, en el ámbito de quien llama, con el ID del plugin que llama como `caller` y los argumentos como `input`; lo que devuelve es el resultado para quien llama. `version` es `1.0.0` por defecto. Un servicio que no necesita saber quién lo llama puede omitir `caller`: `fn(ctx, input: List<u8>) -> List<u8>`.

Cualquier plugin cargado puede buscar un servicio y llamarlo. El host fija `caller`, así que un plugin no puede llamar haciéndose pasar por otro, y un servicio que actúa en nombre de quien lo llama, o que se fía de lo que le dicen, comprueba `caller` primero y rechaza a los plugins que no conoce.

Si un servicio necesita entradas que no se graban, usa `@export_service("live:bank", version: "1.2.0")` o pasa `live:bank` a `service_export`. Solo la exportación lleva `live:`. Usa `bank` en `@service_fn` y `service_lookup`. Exportar `bank` y `live:bank` en el mismo plugin devuelve `conflict`. Buscar `live:bank` devuelve `bad_argument`. El servidor deniega estas exportaciones cuando `record-inputs` está activado o durante la reproducción.

Un plugin puede exportar hasta 256 servicios. El nombre público ocupa de 1 a 128 bytes, sin contar `live:`. Usa minúsculas `a-z`, `0-9`, `_` y `-` en segmentos no vacíos separados por puntos. La versión exportada admite hasta 128 bytes y el requisito de versión de la búsqueda hasta 256 bytes.

Este banco guarda un total de monedas y exporta un servicio de depósito, solo para la tienda, que suma al total y responde con el nuevo total como texto:

```calx
import calcite.{AbiError, GlobalCtx, STATUS_BAD_ARGUMENT, STATUS_DENIED}
import calcite.attrs.{Owner, export_service, plugin, save}

@plugin(id: "bank", name: "Bank", version: "1.0.0")
pub struct Bank {
    vault: Vault
    deposit: Deposit
}

@save(per: Owner.Global)
pub struct Vault {
    pub coins: i32 = 0
}

@export_service("bank.deposit", version: "1.1.0")
pub fn deposit(ctx: GlobalCtx, caller: String, input: List<u8>) -> List<u8> ! AbiError {
    if caller != "shop" { fail AbiError { code: STATUS_DENIED } }
    if input.len() != 1 { fail AbiError { code: STATUS_BAD_ARGUMENT } }
    var v = try Vault.of(ctx)
    v.coins += i32(input[0])
    try v.put(ctx)
    return "{v.coins}".to_bytes()
}
```

Una llamada a un servicio exportado llega como una llamada `service`: su objetivo es el handle del servicio, y su entrada es el índice de la función, en 4 bytes, little-endian, después el ID de quien llama, como su longitud en 1 byte y esa cantidad de bytes, y después los argumentos. `service_input` de `calcite.kit` la separa en `function`, `caller` y `args`. `@export_service` en una función da a su servicio esa única función, en el índice 0, y responde a una llamada a cualquier otro índice con `not_found`. Un plugin que atiende él mismo las llamadas `service` puede dar varias a un servicio, como hace `@export_service` en una struct.

## Llamar a un servicio {#calling}

Busca el servicio cuando se cargue tu plugin. Para seguir los cambios usa `@on("service_change")` con `GlobalCtx`, `events` y `messaging`. Comprueba tanto `plugin` como `name`. El aviso describe un registro y no entrega ningún identificador de servicio. Llama a `service_lookup` con tu requisito de versión para buscar el servicio actual.

Usa `ServiceChange.read(e)` de `calcite.services` para obtener el proveedor, el nombre, la versión y el motivo. Comprueba `matches` antes de llamar a `lookup`. Al recargar, `lookup` busca el nuevo registro incluso cuando se notifica la baja del anterior. Si el proveedor ya no ofrece ese nombre o la versión no cumple el requisito, devuelve `not_found`. Trata este caso para que el servidor no lo cuente como un fallo.

```calx
import calcite.{AbiError, GlobalCtx, Service, STATUS_NOT_FOUND}
import calcite.services.{ServiceChange}

fn bank_service(ctx: GlobalCtx, change: ServiceChange) -> Service? ! AbiError {
    if not change.matches("bank", "bank.deposit") { return none }
    return match change.lookup(ctx, "^1.1") {
        ok(bank) => some(bank),
        err(problem) => {
            if problem.code != STATUS_NOT_FOUND { fail problem }
            none
        },
    }
}
```

`service_lookup` encuentra el servicio y `service_call` llama a una de sus funciones, como hace por debajo una llamada tipada. Esta tienda deposita 5 monedas en el banco de arriba cuando un jugador ejecuta `/sell`:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "shop", name: "Shop", version: "1.0.0")
pub struct Shop {
    sell: Sell
}

@command("sell")
pub fn sell(ctx: GlobalCtx, src: Source) -> Text ! Text {
    _ = src
    let bank = match ctx.service_lookup("bank", "bank.deposit", "^1.1") {
        ok(s) => s,
        err(_) => fail Text.plain("The bank isn't open."),
    }
    let total = match ctx.service_call(bank, 0, [5]) {
        ok(out) => String.from_utf8(out) ?? String("?"),
        err(e) => fail Text.plain("The bank refused: {e.name()}."),
    }
    return Text.plain("Sold. The bank holds {total} coins.")
}
```

Un servicio se ejecuta dentro de la llamada de quien lo llama, en su ámbito, y lo que hace pasa a formar parte de esa llamada. Cuando la llamada más externa tiene éxito, lo que hizo cada servicio al que llegó se mantiene con ella. Cuando esa llamada falla o da un fallo grave, todo se deshace, incluidas las escrituras de datos, los mensajes, las tareas y los cambios a jugadores de los servicios. Dentro de una misma llamada externa, un servicio lee lo que escribió una llamada anterior a él. Los mensajes que envían la llamada y sus servicios salen en el orden en que se enviaron: quien envía un mensaje y luego llama a un servicio que envía otro entrega el suyo primero.

Deshacer una llamada alcanza lo que pidió al host, no al plugin del servicio en sí: su memoria, las líneas que registró, lo que sacó de su flujo aleatorio y sus métricas se quedan. Un servicio que guarda estado en memoria lo deriva de sus datos guardados en lugar de contar llamadas, así una llamada deshecha lo deja correcto.

Enumera los nombres exportados en `service_undo = ["bank"]` en `plugin.toml` para recibir `CALL_KIND_SERVICE_UNDO` una vez por llamada deshecha. Al terminar la llamada más externa, el host envía la notificación en el mismo ámbito y con el handle y la entrada originales. La notificación no puede llamar a otros servicios.

Un servicio que falla o da un fallo grave deshace su propio trabajo y lo que llamó, y quien lo llamó recibe el estado y sigue. Un fallo grave cuenta para el servicio que lo tuvo, nunca para quien lo llamó, y suficientes de ellos desactivan el plugin del servicio como desactivarían cualquier plugin. Un servicio WebAssembly que provoca un trap recibe una [instancia nueva](capabilities-and-budgets.md#faults) para su siguiente llamada, o su plugin se inicia de nuevo si pide `hold_tick`. Una vez desactivado su plugin, las llamadas reciben `stale_handle`.

Un cambio que un servicio hace a un jugador, como un prefijo, es del plugin del servicio, no de quien lo llama: ese plugin puede deshacerlo, y desaparece cuando ese plugin se desactiva.

Un plugin no puede llamar a sus propios servicios, ni a un plugin que ya se está ejecutando en la cadena de llamadas, incluido quien llamó a quien lo llama. Una cadena de llamadas llega como mucho a 4 de profundidad.

Una [recarga en vivo](reloading.md#services) del plugin del servicio mantiene el handle cuando su nueva versión vuelve a exportar el servicio en una versión que cumple cada requisito con el que quienes lo llaman lo buscaron, así que quienes lo llaman siguen llamando a la nueva versión. Si no, el handle queda obsoleto.

Si un plugin mantiene un recurso durante toda la vida del proceso, pon `reloadable = false` en el nivel superior de `plugin.toml`. El valor predeterminado es `true`. Si cualquiera de las dos versiones indica `false`, hay que reiniciar para sustituir el plugin. El [proveedor de identidad local](providers.md#authentication) activo siempre requiere un reinicio.

En `plugin.toml`, enumera los nombres exportados en `query_services = ["lookup"]` para permitir llamadas desde `sense` y `act` de `mob_ai`. Las consultas pueden leer y responder; las mutaciones del host, los sorteos aleatorios, las llamadas anidadas y las órdenes al mob devuelven `wrong_phase`. WASM usa una instancia desechable con los registros de la carga, no la memoria activa. El código nativo de confianza no debe cambiar el estado persistente fuera de la ABI. La reproducción devuelve el estado y los bytes registrados, incluidos rechazos por presupuesto y retrasos, sin ejecutar el servicio.

Un servicio exportado en `act_services = ["write"]` también se puede llamar desde `act` de `mob_ai`, pero no desde `sense`. Puede usar la API de consulta, escribir o eliminar los registros de su propio plugin y encolar órdenes para la criatura que actúa. No puede modificar el mundo directamente, llamar a otros servicios, obtener números aleatorios ni realizar E/S externa. Los registros y las órdenes solo se confirman si `act` termina con éxito. Un fallo o el agotamiento del presupuesto los revierte. La reproducción devuelve el estado y los bytes grabados y prepara los efectos grabados sin ejecutar el servicio. Las variables globales y la memoria del invitado no forman parte de la transacción.

## Tiempo {#time}

Cada llamada a un servicio recibe el presupuesto de tick propio del servicio, el `tick_ms` completo, separado del tiempo que el plugin del servicio dedica a sus propias llamadas en el tick. Un servicio que lo supera da un fallo grave, como cualquier llamada que supera su presupuesto.

Una llamada también corre con el tiempo de quien llama. Su tope es el menor entre el presupuesto propio del servicio y lo que le queda a quien llama menos 1 ms, en tiempo y en combustible: ese 1 ms es la reserva de quien llama, para seguir cuando la llamada vuelve. El combustible de quien llama desde WebAssembly es lo que le queda a su propia llamada. Cuando no queda nada más allá de la reserva, la llamada no empieza.

El servicio se detiene en su tope: uno nativo cuando se acaba el combustible, uno WebAssembly cuando se acaba el combustible o el tiempo, y entonces recibe una instancia nueva para su siguiente llamada. Una llamada que se detiene en su tope o termina después de él se deshace, y quien llama recibe `budget_exceeded` como estado. Cuando el tope era el presupuesto propio del servicio, porque a quien llama le quedaba más, un servicio que se detiene en él o termina más de 2 ms después recibe `service_failed`, como un servicio que agota su propio presupuesto: quien llama puede distinguir que se agotó el presupuesto del servicio y no el suyo. Quien llama desde WebAssembly no provoca un trap, y una vez que una llamada agota el presupuesto de enrutamiento, cada llamada a servicios posterior dentro de la misma llamada más externa devuelve `budget_exceeded` sin empezar, a cualquier profundidad.

Quien llama paga el tiempo de la llamada hasta el tope y nunca más, así que tras una llamada detenida o tardía aún tiene su reserva. Quien llama y luego sigue más allá de su propio presupuesto da un fallo grave como siempre. Nadie tiene la culpa de una llamada que se detiene en su tope o termina como mucho 2 ms después (18 ms para un servicio WebAssembly en Windows). Un servicio que termina más tarde tiene la culpa, no quien lo llama, aunque esté dentro de su propio presupuesto: un servicio nativo que duerme, por ejemplo, no se detiene por combustible. Una llamada en la que el servicio da un fallo grave es tiempo del servicio, informe incluido, y no se cobra a quien llama. Esto se aplica tanto al tiempo transcurrido como al tiempo de CPU.

Un servicio paga de la misma forma por los servicios a los que llama: su tiempo es el suyo, así que cada nivel de una cadena recibe menos y se queda con su propio 1 ms. Aun así, el tick espera a un servicio hasta que se detiene, lo que puede ser después de su tope. El combustible cuenta vueltas de bucle y llamadas, no tiempo, así que un servicio nativo se detiene más tarde cuanto más lento corre su código para su combustible, y uno que espera, como uno que duerme, no se detiene hasta que vuelve. Un servicio WebAssembly también se detiene por tiempo, como mucho alrededor de 1 ms después de su tope, o unos 16 ms en Windows, donde el temporizador del sistema avanza en pasos de 15,6 ms.

Una grabación guarda lo que decidió el reloj sobre cada llamada, y una repetición decide cada llamada igual, sea cual sea su propio ritmo. Un servicio repetido corre con el combustible grabado, no con su propio reloj, y a quien llama no se le cobra más de su tiempo que lo que cobró la grabación.

## Métodos RPC de gestión {#management-rpc-methods}

Un plugin también puede añadir métodos a la API JSON-RPC del servidor de gestión, que sus clientes llaman con el secreto de gestión. Cada uno se llama `plugin:<id>/<name>`, con el ID del plugin, así que no puede quitarle el nombre a otro plugin ni a vanilla. Registrar uno requiere la característica y la capacidad `management_rpc`. Con `require-trusted-plugins=true`, la capacidad no se concede al solicitarla: la concede el operador al confiar en el plugin en `trusted-plugins`, o en `plugins/capabilities.toml`:

```toml
[plugins.clock]
grant = ["management_rpc"]
```

`@rpc_method(name, description:)` se pone en `fn(ctx: GlobalCtx, params: String) -> String`, que también puede fallar con `String` o `AbiError`. Registra el método al cargarse el plugin, así que un plugin al que no se le concede la capacidad no carga. Cada llamada ejecuta la función en el hilo del servidor, en el ámbito global, con el presupuesto del plugin para clientes, como el comando de un jugador: la llamada tiene el presupuesto de tick para ella sola, aparte de las llamadas propias del plugin, y cuando las llamadas para clientes han gastado su parte de un tick, las siguientes de ese tick se omiten. `params` es el `params` de la petición como texto JSON, vacío cuando no lo tiene, y lo que devuelve la función es el resultado, como texto JSON, vacío para `null`. Un fallo con `String` responde con el error -32603 y el texto como su `data`, recortado a 1 KiB como mucho en el borde de un carácter. Un fallo con `AbiError` responde con el mismo error sin `data`. Ninguno cuenta como fallo grave.

Este reloj responde a `plugin:clock/tick` con el tick del servidor:

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{plugin, rpc_method}

@plugin(id: "clock", name: "Clock", version: "1.0.0")
pub struct Clock {
    tick: Tick
}

@rpc_method("tick", description: "The server's tick")
pub fn tick(ctx: GlobalCtx, params: String) -> String ! String {
    if not params.is_empty() and params != "[]" { fail String("tick takes no params") }
    return match ctx.server_tick() {
        ok(t) => "{t}",
        err(e) => fail "server_tick failed: {e.name()}",
    }
}
```

Un cliente envía `{"jsonrpc":"2.0","id":1,"method":"plugin:clock/tick"}` y recibe `{"jsonrpc":"2.0","id":1,"result":1234}`.

Un panic, una parada por presupuesto, una llamada omitida o un resultado que no es JSON responden con -32603 sin `data`, con los detalles en el log. Un panic o una parada por presupuesto además escriben un informe de fallo y cuentan como fallo grave, como en cualquier llamada, así que un método debe fallar con un `String` ante unos `params` erróneos en vez de hacer panic: un cliente que sigue enviando una petición que provoca un panic consigue que se desactive el plugin. Los métodos de los plugins solo responden cuando el servidor ya ha arrancado, como los de vanilla. Un método desaparece cuando su plugin se desactiva o se descarga, y una llamada a él responde entonces con -32601, método no encontrado. Una recarga en vivo quita los métodos de la versión antigua y la nueva versión registra los suyos; si la recarga falla, la versión antigua los conserva.

`calcite:plugins` lista los métodos de cada plugin con sus descripciones. `rpc.discover` no los lista, así que su documento sigue siendo el de vanilla. Las llamadas a los métodos de un plugin tienen su propia fila, `rpc`, en sus tiempos. Una grabación guarda las peticiones con el resto de la entrada del servidor, así que una repetición vuelve a ejecutar cada método.

## Llamadas {#calls}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `service_export(name, version)` | Exporta un servicio y devuelve su handle. Instancia global, mientras se carga el plugin. | `bad_argument` para un nombre o una versión no válidos, `conflict` cuando el plugin ya exporta ese nombre. `denied` al exportar un servicio en vivo durante la grabación o reproducción. `budget_exceeded` al alcanzar el límite de servicios o handles. |
| `plugin_services(plugin)` | Lista los servicios de un plugin activo en orden de exportación. La consulta no obtiene ningún handle ni registra requisitos de versión. Al recargar, muestra los servicios anteriores hasta que la nueva versión toma el relevo. Un par `name version` por línea, sin metadatos de compilación. Vacío si el plugin no exporta servicios. `ServiceList` de `calcite.plugins` lo lee. En una región, en la instancia global y en el hilo de red. | `bad_argument` si el ID no es válido, `not_found` si el plugin no está activo. |
| `service_lookup(plugin, name, version)` | Busca un servicio de otro plugin cuya versión cumpla un requisito, como `^1.2`, y devuelve su handle. En una región, en la instancia global y en el hilo de red. | `not_found` cuando el plugin no está cargado o no exporta ese servicio, `bad_argument` para un ID, un nombre o un requisito mal formados. |
| `service_call(service, function, input)` | Llama a una función de un servicio, por su índice, en el ámbito de quien llama, y devuelve su resultado. El servicio define qué contienen `input` y el resultado. En una región, en la instancia global y en el hilo de red. | Los estados de abajo. |
| `rpc_register(name, description)` | Registra un método RPC de gestión, `plugin:<id>/<name>`, y devuelve su handle. Instancia global, mientras se carga el plugin. | `bad_argument` para un nombre que no sea de 1 a 64 caracteres de `a-z`, `0-9`, `_`, `-`, `.` y `/`, o que empiece o termine con `/`, o para una descripción de más de 256 bytes; `conflict` cuando el plugin ya registró ese nombre; `missing_capability` sin `management_rpc`. |

Con qué falla `service_call`:

| Estado | Cuándo |
| --- | --- |
| `stale_handle` | El plugin del servicio se desactivó o se descargó después de la búsqueda, o una recarga en vivo puso una versión suya que no exporta el servicio en una versión que acepten todas las búsquedas de él. |
| `denied` | El servicio es de quien llama, su plugin ya se está ejecutando en esta cadena de llamadas o funciona en un runtime distinto de nativo o WebAssembly, la cadena tiene 4 llamadas de profundidad, o una llamada de `"mob_ai"` no puede acceder a ese servicio. |
| `service_failed` | El servicio entró en pánico, provocó un trap o respondió con más de 1 MiB, o se agotó su propio presupuesto: a quien llama le quedaba más, y el servicio se detuvo en su presupuesto o terminó más de 2 ms después de él (18 ms para un servicio WebAssembly en Windows). No se mantiene nada de lo que hizo. Cada uno de estos casos cuenta un fallo grave para el servicio, salvo una respuesta de más de 1 MiB, que no cuenta ninguno. |
| `budget_exceeded` | A quien llama no le quedaba nada más allá de su reserva de 1 ms de tiempo o de combustible cuando empezó la llamada, una llamada anterior dentro de la misma llamada más externa agotó el presupuesto de enrutamiento, el servicio se detuvo en el tope que fijó el tiempo o el combustible de quien llama o terminó después de él, un servicio con su propio presupuesto terminó hasta 2 ms después de él, o lo que cambió el servicio llevaría los cambios en cola de quien llama más allá de su límite. No se mantiene nada de lo que hizo el servicio. El servicio solo tiene la culpa cuando terminó más de 2 ms después de su tope (18 ms para un servicio WebAssembly en Windows). |
| `bad_argument` | `input` supera 1 MiB. |
| El estado propio del servicio | El servicio falló con un estado negativo, que quien llama recibe sin cambios. No se mantiene nada de lo que hizo. |

Referencia (en inglés): [servicio](../../../../../docs/plugins/api/service.md), [rpc](../../../../../docs/plugins/api/rpc.md).
