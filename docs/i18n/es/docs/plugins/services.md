---
title: Servicios
description: Funciones que un plugin exporta con un nombre y una versión para que otros plugins las llamen.
---

# Servicios

Un servicio es un conjunto de funciones que un plugin exporta para que otros las llamen, con bytes de entrada y bytes de salida, tanto si cada plugin es nativo como si es WebAssembly. Un plugin exporta un servicio por nombre y versión semántica mientras se carga, y otro lo busca por el ID del plugin que lo exporta, el nombre y un requisito de versión, y después llama a sus funciones por índice.

Las llamadas requieren la característica `services` y la capacidad `messaging`, que se concede al solicitarla.

## Exportar {#exporting}

`@export_service(name:, version:)` se pone en `fn(ctx, caller: String, input: List<u8>) -> List<u8>`, que también puede fallar con `AbiError`. Exporta el servicio al cargarse el plugin y ejecuta la función en cada llamada, en el ámbito de quien llama, con el ID del plugin que llama como `caller` y los argumentos como `input`; lo que devuelve es el resultado para quien llama. `version` es `1.0.0` por defecto. Un servicio que no necesita saber quién lo llama puede omitir `caller`: `fn(ctx, input: List<u8>) -> List<u8>`.

Cualquier plugin cargado puede buscar un servicio y llamarlo. El host fija `caller`, así que un plugin no puede llamar haciéndose pasar por otro, y un servicio que actúa en nombre de quien lo llama, o que se fía de lo que le dicen, comprueba `caller` primero y rechaza a los plugins que no conoce.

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

Una llamada a un servicio exportado llega como una llamada `service`: su objetivo es el handle del servicio, y su entrada es el índice de la función, en 4 bytes, little-endian, después el ID de quien llama, como su longitud en 1 byte y esa cantidad de bytes, y después los argumentos. `service_input` de `calcite.kit` la separa en `function`, `caller` y `args`. `@export_service` da a cada servicio una función e ignora el índice. Un plugin que atiende él mismo las llamadas `service` puede dar varias a un servicio.

## Llamar a un servicio {#calling}

`service_lookup` encuentra el servicio y `service_call` llama a una de sus funciones. Esta tienda deposita 5 monedas en el banco de arriba cuando un jugador ejecuta `/sell`:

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

Un servicio que falla o da un fallo grave deshace su propio trabajo y lo que llamó, y quien lo llamó recibe el estado y sigue. Un fallo grave cuenta para el servicio que lo tuvo, nunca para quien lo llamó, y suficientes de ellos desactivan el plugin del servicio como desactivarían cualquier plugin. Un servicio WebAssembly que provoca un trap queda roto: cada llamada posterior recibe `service_failed` y cuenta otro fallo grave, hasta que suficientes de ellos desactivan su plugin y las llamadas reciben `stale_handle`.

Un cambio que un servicio hace a un jugador, como un prefijo, es del plugin del servicio, no de quien lo llama: ese plugin puede deshacerlo, y desaparece cuando ese plugin se desactiva.

Un plugin no puede llamar a sus propios servicios, ni a un plugin que ya se está ejecutando en la cadena de llamadas, incluido quien llamó a quien lo llama. Una cadena de llamadas llega como mucho a 4 de profundidad.

Una [recarga en vivo](reloading.md#services) del plugin del servicio mantiene el handle cuando su nueva versión vuelve a exportar el servicio en una versión que cumple cada requisito con el que quienes lo llaman lo buscaron, así que quienes lo llaman siguen llamando a la nueva versión. Si no, el handle queda obsoleto.

Las llamadas de un proveedor `"mob_ai"` no pueden llamar a servicios: `service_call` desde una devuelve `denied`. En la llamada de un servicio, las órdenes de mob `mob_navigate`, `mob_stop`, `mob_look_at` y `entity_set_velocity` devuelven `wrong_phase`.

## Tiempo {#time}

Cada llamada a un servicio recibe el presupuesto de tick propio del servicio, el `tick_ms` completo, separado del tiempo que el plugin del servicio dedica a sus propias llamadas en el tick. Un servicio que lo supera da un fallo grave, como cualquier llamada que supera su presupuesto.

Una llamada también corre con el tiempo de quien llama. Su tope es el menor entre el presupuesto propio del servicio y lo que le queda a quien llama menos 1 ms, en tiempo y en combustible: ese 1 ms es la reserva de quien llama, para seguir cuando la llamada vuelve. El combustible de quien llama desde WebAssembly es lo que le queda a su propia llamada. Cuando no queda nada más allá de la reserva, la llamada no empieza.

El servicio se detiene en su tope: uno nativo cuando se acaba el combustible, uno WebAssembly cuando se acaba el combustible o el tiempo, y entonces recibe una instancia nueva para su siguiente llamada. Una llamada que se detiene en su tope o termina después de él se deshace, y quien llama recibe `budget_exceeded` como estado. Cuando el tope era el presupuesto propio del servicio, porque a quien llama le quedaba más, un servicio que se detiene en él o termina más de 2 ms después recibe `service_failed`, como un servicio que agota su propio presupuesto: quien llama puede distinguir que se agotó el presupuesto del servicio y no el suyo. Quien llama desde WebAssembly no provoca un trap, y una vez que una llamada devuelve `budget_exceeded`, cada llamada a servicios posterior dentro de la misma llamada más externa lo devuelve también sin empezar, a cualquier profundidad.

Quien llama paga el tiempo de la llamada hasta el tope y nunca más, así que tras una llamada detenida o tardía aún tiene su reserva. Quien llama y luego sigue más allá de su propio presupuesto da un fallo grave como siempre. Nadie tiene la culpa de una llamada que se detiene en su tope o termina como mucho 2 ms después (18 ms para un servicio WebAssembly en Windows). Un servicio que termina más tarde tiene la culpa, no quien lo llama, aunque esté dentro de su propio presupuesto: un servicio nativo que duerme, por ejemplo, no se detiene por combustible. Una llamada en la que el servicio da un fallo grave es tiempo del servicio, informe incluido, y no se cobra a quien llama.

Un servicio paga de la misma forma por los servicios a los que llama: su tiempo es el suyo, así que cada nivel de una cadena recibe menos y se queda con su propio 1 ms. Aun así, el tick espera a un servicio hasta que se detiene, lo que puede ser después de su tope. El combustible cuenta vueltas de bucle y llamadas, no tiempo, así que un servicio nativo se detiene más tarde cuanto más lento corre su código para su combustible, y uno que espera, como uno que duerme, no se detiene hasta que vuelve. Un servicio WebAssembly también se detiene por tiempo, como mucho alrededor de 1 ms después de su tope, o unos 16 ms en Windows, donde el temporizador del sistema avanza en pasos de 15,6 ms.

Una grabación guarda lo que decidió el reloj sobre cada llamada, y una repetición decide cada llamada igual, sea cual sea su propio ritmo. Un servicio repetido corre con el combustible grabado, no con su propio reloj, y a quien llama no se le cobra más de su tiempo que lo que cobró la grabación.

## Llamadas {#calls}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `service_export(name, version)` | Exporta un servicio y devuelve su handle. Instancia global, mientras se carga el plugin. | `bad_argument` para un nombre o una versión no válidos, `conflict` cuando el plugin ya exporta ese nombre. |
| `service_lookup(plugin, name, version)` | Busca un servicio de otro plugin cuya versión cumpla un requisito, como `^1.2`, y devuelve su handle. En una región, en la instancia global y en el hilo de red. | `not_found` cuando el plugin no está cargado o no exporta ese servicio, `bad_argument` para un ID, un nombre o un requisito mal formados. |
| `service_call(service, function, input)` | Llama a una función de un servicio, por su índice, en el ámbito de quien llama, y devuelve su resultado. El servicio define qué contienen `input` y el resultado. En una región, en la instancia global y en el hilo de red. | Los estados de abajo. |

Con qué falla `service_call`:

| Estado | Cuándo |
| --- | --- |
| `stale_handle` | El plugin del servicio se desactivó o se descargó después de la búsqueda, o una recarga en vivo puso una versión suya que no exporta el servicio en una versión que acepten todas las búsquedas de él. |
| `denied` | El servicio es de quien llama, su plugin ya se está ejecutando en esta cadena de llamadas o funciona en un runtime distinto de nativo o WebAssembly, la cadena tiene 4 llamadas de profundidad, o quien llama es un proveedor `"mob_ai"`. |
| `service_failed` | El servicio entró en pánico, provocó un trap o respondió con más de 1 MiB, o se agotó su propio presupuesto: a quien llama le quedaba más, y el servicio se detuvo en su presupuesto o terminó más de 2 ms después de él (18 ms para un servicio WebAssembly en Windows). No se mantiene nada de lo que hizo. Cada uno de estos casos cuenta un fallo grave para el servicio, salvo una respuesta de más de 1 MiB, que no cuenta ninguno. |
| `budget_exceeded` | A quien llama no le quedaba nada más allá de su reserva de 1 ms de tiempo o de combustible cuando empezó la llamada, una llamada anterior dentro de la misma llamada más externa devolvió `budget_exceeded`, el servicio se detuvo en el tope que fijó el tiempo o el combustible de quien llama o terminó después de él, un servicio con su propio presupuesto terminó hasta 2 ms después de él, o lo que cambió el servicio llevaría los cambios en cola de quien llama más allá de su límite. No se mantiene nada de lo que hizo el servicio. El servicio solo tiene la culpa cuando terminó más de 2 ms después de su tope (18 ms para un servicio WebAssembly en Windows). |
| `bad_argument` | `input` supera 1 MiB. |
| El estado propio del servicio | El servicio falló con un estado negativo, que quien llama recibe sin cambios. No se mantiene nada de lo que hizo. |

Referencia (en inglés): [servicio](../../../../../docs/plugins/api/service.md).
