---
title: Permissions
description: The calcite_v1 functions in the permission group.
---

# Permissions

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Permission nodes with defaults by op level, and checking them.

## permission_register

Registers a permission node with its default.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, somente durante o carregamento | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `node` | `str` | The node, such as `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Who has it by default. |

Retorna 0 se a operação for bem-sucedida.

## permission_check

Whether a player has a permission node, asking the permission provider if one is claimed.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | The player. |
| `node` | `str` | The node. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.
