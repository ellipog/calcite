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
| 84 | 1.0 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `node` | `str` | O nó de permissão. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## permission_register_namespace

Define o padrão dos nós de permissão descendentes válidos, inclusive os usados pela primeira vez após o carregamento. Nós explícitos têm precedência, seguidos pelo espaço de nomes mais específico. A decisão do provedor de conceder ou negar o acesso continua prevalecendo. O espaço de nomes é removido quando o plugin é descarregado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 171 | 1.0 | global, somente durante o carregamento | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_permission_register_namespace(uint64_t ctx, const uint8_t* prefix_ptr, size_t prefix_len, uint32_t granted_to);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `prefix` | `str` | O ID do próprio plugin ou um nó abaixo dele separado por pontos, como `homes.warps` para `homes.warps.spawn`. Não se aplica ao próprio prefixo e não aceita ponto final nem caractere curinga. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Quem tem as permissões dos nós descendentes por padrão. |

Retorna 0 se a operação for bem-sucedida.

## permission_check_default

Se um jogador tem um nó de permissão, como `permission_check` responde, mas com o padrão de quem chama para um nó que nenhum plugin registrou. Um plugin que cria nós enquanto roda, como os de Bukkit podem fazer, passa o padrão que deu a cada um.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 299 | 1.20 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_permission_check_default(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `node` | `str` | O nó. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Quem o tem quando nenhum plugin o registrou. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## player_set_permissions

Dá permissões a um jogador ou as retira, não importa o que digam o nível, os valores padrão e o provedor de permissões, como fazem os anexos do Bukkit. As permissões informadas são tudo o que o plugin diz desse jogador a partir de agora: um composto vazio retira o que ele disse antes. Se vários plugins dizem algo da mesma permissão, decide o último que chamou. Vale até o jogador sair ou o plugin ser desativado ou recarregado. Também vale para os comandos do Minecraft, pelos nomes que o Paper usa: `minecraft.command.op` permite que alguém que não é operador execute `/op` e se torne operador. Com `require-trusted-plugins=true`, dar os comandos do Minecraft também exige `session_op`, e tirá-los não.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 507 | 1.23 | region, global, server, live | `player_admin` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_permissions(uint64_t ctx, uint64_t player, const uint8_t* nodes_ptr, size_t nodes_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `nodes` | `bytes` | Um composto NBT com um byte por permissão, até 4096: 1 se o jogador a tem, 0 se não. |

Retorna 0 se a operação for bem-sucedida.
