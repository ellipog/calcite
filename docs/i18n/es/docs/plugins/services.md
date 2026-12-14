---
title: Servicios
description: Funciones que un plugin exporta con un nombre y una versión para que otros plugins las llamen.
---

# Servicios

Un servicio es un conjunto de funciones que un plugin exporta para que otros las llamen, con bytes de entrada y bytes de salida, tanto si cada plugin es nativo como si es WebAssembly. Un plugin exporta un servicio por nombre y versión semántica mientras se carga, y otro lo busca por el ID del plugin que lo exporta, el nombre y un requisito de versión, y después llama a sus funciones por índice.

Las llamadas requieren la característica `services` y la capacidad `messaging`, que se concede al solicitarla.

## Exportar {#exporting}

`@export_service(name:, version:)` se pone en `fn(ctx, input: List<u8>) -> List<u8>`, que también puede fallar con `AbiError`. Exporta el servicio al cargarse el plugin y ejecuta la función en cada llamada, en el ámbito de quien llama, con los argumentos como `input`; lo que devuelve es el resultado para quien llama. `version` es `1.0.0` por defecto.

Este banco guarda un total de monedas y exporta un servicio de depósito que suma al total y responde con el nuevo total como texto:

```calx
import calcite.{AbiError, GlobalCtx, STATUS_BAD_ARGUMENT}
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
pub fn deposit(ctx: GlobalCtx, input: List<u8>) -> List<u8> ! AbiError {
    if input.len() != 1 { fail AbiError { code: STATUS_BAD_ARGUMENT } }
    var v = try Vault.of(ctx)
    v.coins += i32(input[0])
    try v.put(ctx)
    return "{v.coins}".to_bytes()
}
```

Una llamada a un servicio exportado llega como una llamada `service`: su objetivo es el handle del servicio, y su entrada empieza con el índice de la función, en 4 bytes, y después los argumentos. `@export_service` da a cada servicio una función e ignora el índice. Un plugin que atiende él mismo las llamadas `service` puede dar varias a un servicio.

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

Un servicio se ejecuta dentro de la llamada de quien lo llama, en su ámbito, y lo que hace pasa a formar parte de esa llamada. Cuando la llamada más externa tiene éxito, lo que hizo cada servicio al que llegó se mantiene con ella. Cuando esa llamada falla o da un fallo grave, todo se deshace, incluidas las escrituras de datos, los mensajes, las tareas y los cambios a jugadores de los servicios. Dentro de una misma llamada externa, un servicio lee lo que escribió una llamada anterior a él.

Un servicio que falla o da un fallo grave deshace su propio trabajo y lo que llamó, y quien lo llamó recibe el estado y sigue. Un fallo grave cuenta para el servicio que lo tuvo, nunca para quien lo llamó, y suficientes de ellos desactivan el plugin del servicio como desactivarían cualquier plugin.

Un plugin no puede llamar a sus propios servicios, ni a un plugin que ya se está ejecutando en la cadena de llamadas, incluido quien llamó a quien lo llama.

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
| `denied` | El servicio es de quien llama, o su plugin ya se está ejecutando en esta cadena de llamadas, o la cadena tiene 8 llamadas de profundidad. |
| `service_failed` | El servicio entró en pánico, provocó un trap, superó su propio combustible o tiempo, o respondió con más de 1 MiB. No se mantiene nada de lo que hizo. |
| `budget_exceeded` | Lo que hizo el servicio dejaría a quien llama por encima de su propio presupuesto. |
| `bad_argument` | `input` supera 1 MiB. |
| El estado propio del servicio | El servicio falló con un estado negativo, que quien llama recibe sin cambios. No se mantiene nada de lo que hizo. |

Referencia (en inglés): [servicio](../../../../../docs/plugins/api/service.md).
