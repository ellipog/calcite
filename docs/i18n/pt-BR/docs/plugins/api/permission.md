---
title: Permissões
description: Funções de calcite_v1 do grupo de permissões.
---

# Permissões

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Nós de permissão com valores padrão por nível de operador e verificação de permissões.

## permission_register

Registra um nó de permissão com sua concessão padrão.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, somente durante o carregamento | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `node` | `str` | O nó de permissão, como `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Quem tem a permissão por padrão. |

Retorna 0 se a operação for bem-sucedida.

## permission_check

Verifica se um jogador tem um nó de permissão. Se houver um provedor de permissões registrado, consulta esse provedor.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `node` | `str` | O nó de permissão. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.
