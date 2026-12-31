---
title: Texto
description: Convierte marcado con colores, estilos y acciones de clic en texto de Minecraft y obtén las palabras de un texto sin formato.
---

# Texto

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Los componentes de texto cruzan la ABI en NBT, el mismo formato que utiliza el protocolo.

## text_parse

Convierte marcado de estilo MiniMessage en un componente de texto con colores, estilos, acciones al hacer clic o pasar el puntero y claves traducibles.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 23 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_text_parse(uint64_t ctx, const uint8_t* markup_ptr, size_t markup_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `markup` | `str` | El marcado, por ejemplo `<green>Home <white>set`. |

Resultado: `bytes`. El componente de texto en NBT.

## text_plain

Obtiene el texto plano de un componente. Las partes traducibles se muestran en inglés.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 24 | 1.0 | region, global, worldgen, net, storage, server, live | ninguna | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_text_plain(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `text` | `bytes` | El componente de texto en NBT. |

Resultado: `str`. El texto plano.
