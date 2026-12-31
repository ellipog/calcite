---
title: Dados persistentes e de sessão
description: Salve dados de um jogador, entidade, chunk, mundo ou de todo o servidor e leia-os de volta após reiniciar.
---

# Dados persistentes e de sessão

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Registros NBT mantidos pelo host por jogador, entidade, chunk, mundo ou instância global, salvos junto do mundo e no diário de resgate (D36).

## data_read

Lê um registro armazenado. O host mantém os bytes, que acompanham o dono entre regiões e persistem após recargas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 85 | 1.0 | region, global, server, live | `persistence` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_read(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | O tipo de objeto ao qual pertence. |
| `key` | `u64` | O identificador do dono, ou 0 para a instância global. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Dados persistentes ou de sessão. |
| `name` | `str` | O nome do registro, como o tipo que o contém. |

Resultado: `bytes`. O registro como composto NBT, vazio se ainda não existir.

## data_write

Grava um registro. Ele acompanha o salvamento automático do mundo e é registrado no diário de resgate.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 86 | 1.0 | region, global, server, live | `persistence` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_write(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | O tipo de objeto ao qual pertence. |
| `key` | `u64` | O identificador do dono, ou 0 para a instância global. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Dados persistentes ou de sessão. |
| `name` | `str` | O nome do registro. |
| `nbt` | `bytes` | O registro como composto NBT. |

Retorna 0 se a operação for bem-sucedida.

## data_remove

Remove um registro armazenado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 87 | 1.0 | region, global, server, live | `persistence` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_remove(uint64_t ctx, uint32_t owner, uint64_t key, uint32_t lifetime, const uint8_t* name_ptr, size_t name_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `owner` | [`enum:DataOwner`](types.md#dataowner) | O tipo de objeto ao qual pertence. |
| `key` | `u64` | O identificador do dono, ou 0 para a instância global. |
| `lifetime` | [`enum:Lifetime`](types.md#lifetime) | Dados persistentes ou de sessão. |
| `name` | `str` | O nome do registro. |

Retorna 0 se a operação for bem-sucedida.

## player_data_read

Lê um registro persistente do jogador pertencente ao plugin que fez a chamada, sem exigir que o jogador esteja conectado. Não lê dados da sessão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 178 | 1.0 | global, server, live | `persistence` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_data_read(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | O UUID do jogador. |
| `name` | `str` | O nome do registro. |

Resultado: `bytes`. O registro como composto NBT, ou vazio se não existir.

## player_data_write

Grava um registro persistente do jogador pertencente ao plugin que fez a chamada, mesmo se o UUID nunca entrou. Não cria perfil nem sessão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 179 | 1.0 | global, server, live | `persistence` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_data_write(uint64_t ctx, const uint8_t* uuid_ptr, size_t uuid_len, const uint8_t* name_ptr, size_t name_len, const uint8_t* nbt_ptr, size_t nbt_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `uuid` | [`layout:Uuid`](types.md#uuid) | O UUID do jogador. |
| `name` | `str` | O nome do registro. |
| `nbt` | `bytes` | O registro como composto NBT. |

Retorna 0 se a operação for bem-sucedida.
