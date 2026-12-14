---
title: Servicios
description: Funciones que un plugin exporta con un nombre y una versión para que otros plugins las llamen.
---

# Servicios

Un servicio es un conjunto de funciones que un plugin exporta para que otros las llamen, con bytes de entrada y bytes de salida, tanto si cada plugin es nativo como si es WebAssembly. Un plugin exporta un servicio por nombre y versión semántica mientras se carga, y otro lo busca por el ID del plugin que lo exporta, el nombre y un requisito de versión, y después llama a sus funciones por índice.

Nada de esto funciona todavía. Las llamadas requieren la característica `services`, que el host no ofrece, y todas devuelven `unsupported`. Por eso esta página no tiene ejemplo. Comprueba `has_feature(FEATURE_SERVICES)` antes de depender de ello.

## Exportar {#exporting}

`@export_service(name:, version:)` se pone en `fn(ctx, input: List<u8>) -> List<u8>`, que también puede fallar con `AbiError`. Exporta el servicio al cargarse el plugin y ejecuta la función en cada llamada, en el ámbito de quien llama, con los argumentos como `input`; lo que devuelve es el resultado para quien llama. `version` es `1.0.0` por defecto. Un plugin con un componente `@export_service` no carga y da `unsupported` hasta que las llamadas funcionen.

Una llamada a un servicio exportado llega como una llamada `service`: su objetivo es el handle del servicio, y su entrada empieza con el índice de la función, en 4 bytes, y después los argumentos.

## Llamadas {#calls}

Las llamadas requieren la capacidad `messaging`, que se concede al solicitarla.

| Llamada | Hace | Falla con |
| --- | --- | --- |
| `service_export(name, version)` | Exporta un servicio y devuelve su handle. Instancia global, mientras se carga el plugin. | `unsupported`. |
| `service_lookup(plugin, name, version)` | Busca un servicio de otro plugin cuya versión cumpla un requisito, como `^1.2`, y devuelve su handle. En una región, en la instancia global, en worldgen y en el hilo de red. | `unsupported`. |
| `service_call(service, function, input)` | Llama a una función de un servicio, por su índice, en el ámbito de quien llama, y devuelve su resultado. El servicio define qué contienen `input` y el resultado. En una región, en la instancia global, en worldgen y en el hilo de red. | `unsupported`. |

Aún no están en el host: `service_export`, `service_lookup`, `service_call`. Devuelven `unsupported`.

Referencia (en inglés): [servicio](../../../../../docs/plugins/api/service.md).
