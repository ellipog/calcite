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

Las llamadas de un proveedor `"mob_ai"` no pueden llamar a servicios: `service_call` desde una devuelve `denied`. En la llamada de un servicio, las órdenes de mob `mob_navigate`, `mob_stop`, `mob_look_at` y `entity_set_velocity` devuelven `wrong_phase`.

## Tiempo {#time}

Cada llamada a un servicio recibe el presupuesto de tick propio del servicio, el `tick_ms` completo, separado del tiempo que el plugin del servicio dedica a sus propias llamadas en el tick. Un servicio que lo supera da un fallo grave, como cualquier llamada que supera su presupuesto.

El tiempo que tarda un servicio es de quien lo llama: cuenta para el presupuesto de quien llama, salvo una llamada en la que el servicio da un fallo grave, que es tiempo del servicio, informe incluido. Cuando a quien llama le queda menos de 1 ms, una llamada no empieza, y una llamada que termina después de que se acabe el tiempo de quien llama se deshace; en ambos casos quien llama recibe `budget_exceeded` y el servicio no tiene la culpa. Quien llama y sigue más allá de su presupuesto da un fallo grave como siempre.

Un servicio paga por los servicios a los que llama. Un servicio nativo no recibe más combustible del que le queda a quien lo llama, menos 1 ms de él, así que un servicio que agota lo que tenía quien lo llamó se detiene con `budget_exceeded` para quien llama y no tiene la culpa, esté donde esté en la cadena. Un servicio WebAssembly funciona con su propio presupuesto, ya que detenerlo antes provocaría un trap; uno que termina después del tiempo de quien lo llama se deshace como arriba.

## Llamadas {#calls}

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `service_export(name, version)` | Exporta un servicio y devuelve su handle. Instancia global, mientras se carga el plugin. | `bad_argument` para un nombre o una versión no válidos, `conflict` cuando el plugin ya exporta ese nombre. |
| `service_lookup(plugin, name, version)` | Busca un servicio de otro plugin cuya versión cumpla un requisito, como `^1.2`, y devuelve su handle. En una región, en la instancia global y en el hilo de red. | `not_found` cuando el plugin no está cargado o no exporta ese servicio, `bad_argument` para un ID, un nombre o un requisito mal formados. |
| `service_call(service, function, input)` | Llama a una función de un servicio, por su índice, en el ámbito de quien llama, y devuelve su resultado. El servicio define qué contienen `input` y el resultado. En una región, en la instancia global y en el hilo de red. | Los estados de abajo. |

Con qué falla `service_call`:

| Estado | Cuándo |
| --- | --- |
| `stale_handle` | El plugin del servicio se desactivó o se descargó después de la búsqueda. |
| `denied` | El servicio es de quien llama, su plugin ya se está ejecutando en esta cadena de llamadas o funciona en un runtime distinto de nativo o WebAssembly, la cadena tiene 4 llamadas de profundidad, o quien llama es un proveedor `"mob_ai"`. |
| `service_failed` | El servicio entró en pánico, provocó un trap, superó su propio combustible o tiempo, o respondió con más de 1 MiB. No se mantiene nada de lo que hizo. Cada uno de estos casos cuenta un fallo grave para el servicio, salvo una respuesta de más de 1 MiB, que no cuenta ninguno. |
| `budget_exceeded` | A quien llama le quedaba menos de 1 ms de tiempo o de combustible cuando empezó la llamada, su tiempo se acabó antes de que la llamada terminara, el servicio se detuvo con el combustible que le quedaba a quien lo llamó, o lo que cambió el servicio llevaría los cambios en cola de quien llama más allá de su límite. No se mantiene nada de lo que hizo el servicio, y el servicio no tiene la culpa. |
| `bad_argument` | `input` supera 1 MiB. |
| El estado propio del servicio | El servicio falló con un estado negativo, que quien llama recibe sin cambios. No se mantiene nada de lo que hizo. |

Referencia (en inglés): [servicio](../../../../../docs/plugins/api/service.md).
