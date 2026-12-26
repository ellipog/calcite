---
title: Datos persistentes y de sesión
description: Guarda datos de un jugador, una entidad, un chunk, un mundo o todo el servidor y vuelve a leerlos tras un reinicio.
---

# Datos persistentes y de sesión

Generado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. No editar a mano.

Registros NBT del anfitrión por jugador, entidad, chunk, mundo o instancia global; se guardan junto al mundo y en el diario de rescate (D36).

## data_read

Lee un registro almacenado. El anfitrión conserva sus bytes, que siguen a su propietario entre regiones y sobreviven a las recargas.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 85 | 1.0 | region, global, server, live | `persistence` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_read(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | El tipo de objeto al que pertenece. |
| `key` | `u64` | El identificador del propietario, o 0 para la instancia global. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Datos persistentes o de sesión. |
| `name` | `str` | El nombre del registro, por ejemplo el tipo que lo contiene. |

Resultado: `bytes`. El registro como compuesto NBT, vacío si aún no existe.

## data_write

Escribe un registro. Se guarda con el autoguardado del mundo y se registra en el diario de rescate.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 86 | 1.0 | region, global, server, live | `persistence` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_write(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | El tipo de objeto al que pertenece. |
| `key` | `u64` | El identificador del propietario, o 0 para la instancia global. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Datos persistentes o de sesión. |
| `name` | `str` | El nombre del registro. |
| `nbt` | `bytes` | El registro como compuesto NBT. |

Devuelve 0 si la operación se completa correctamente.

## data_remove

Elimina un registro almacenado.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 87 | 1.0 | region, global, server, live | `persistence` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_data_remove(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | El tipo de objeto al que pertenece. |
| `key` | `u64` | El identificador del propietario, o 0 para la instancia global. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Datos persistentes o de sesión. |
| `name` | `str` | El nombre del registro. |

Devuelve 0 si la operación se completa correctamente.

## player_data_read

Lee un registro persistente del jugador que pertenece al plugin que llama, sin necesitar un jugador conectado. No lee datos de sesión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 178 | 1.0 | global, server, live | `persistence` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_data_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | El UUID del jugador. |
| `name` | `str` | El nombre del registro. |

Resultado: `bytes`. El registro como compuesto NBT, o vacío si no existe.

## player_data_write

Escribe un registro persistente del jugador que pertenece al plugin que llama, incluso si ese UUID nunca se ha conectado. No crea un perfil ni una sesión.

| ID | Desde | Ámbitos | Capacidad | Funcionalidad | API |
| --- | --- | --- | --- | --- | --- |
| 179 | 1.0 | global, server, live | `persistence` | `core` | independiente de la versión del protocolo |

```c
int32_t calcite_v1_player_data_write(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parámetro | Tipo | Descripción |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | El UUID del jugador. |
| `name` | `str` | El nombre del registro. |
| `nbt` | `bytes` | El registro como compuesto NBT. |

Devuelve 0 si la operación se completa correctamente.
