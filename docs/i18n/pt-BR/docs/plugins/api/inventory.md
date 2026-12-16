---
title: Inventários e itens
description: Funções de calcite_v1 do grupo de inventários.
---

# Inventários e itens

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Inventários acessíveis por identificador, contêineres virtuais e pilhas de itens em NBT.

## inventory_size

Obtém o número de slots de um inventário.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | O inventário. |

Retorna a quantidade. O número de slots.

## inventory_get

A pilha de itens em um slot.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | O inventário. |
| `slot` | `u32` | O slot. |

Resultado: `bytes`. A pilha de itens em NBT, vazia se o slot estiver vazio.

## inventory_set

Coloca uma pilha de itens em um slot.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region | `world_write` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | O inventário. |
| `slot` | `u32` | O slot. |
| `item` | `bytes` | A pilha de itens em NBT, ou um valor vazio para limpar o slot. |

Retorna 0 se a operação for bem-sucedida.

## inventory_open_virtual

Abre a tela de um contêiner sem bloco associado quando a chamada retorna e fecha a que o jogador tinha aberta. Os slots começam vazios e pertencem ao plugin: `inventory_get`, `inventory_set` e `inventory_size` funcionam com eles a partir de qualquer chamada enquanto ela estiver aberta. Cada clique chega a `inventory_click` com este identificador; um que não é cancelado move itens como num baú. `container_close` dispara quando ela fecha.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |
| `menu` | [`handle:registry_entry`](README.md#handles) | O tipo de menu: de `minecraft:generic_9x1` a `minecraft:generic_9x6`, `minecraft:generic_3x3` ou `minecraft:hopper`. |
| `title` | `bytes` | O título como componente de texto NBT. |

Resultado: [`handle:inventory`](README.md#handles). O inventário do menu, válido até ele fechar.

## item_make

Monta uma pilha de itens e valida seus componentes de dados com os codecs correspondentes.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | O item. |
| `count` | `i32` | A quantidade de itens na pilha. |
| `components` | `bytes` | Um composto NBT com as alterações dos componentes de dados, ou um valor vazio. |

Resultado: `bytes`. A pilha de itens em NBT.

## item_component

Obtém um componente de dados de uma pilha. Se a pilha não o alterar, usa o valor padrão do item.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `stack` | `bytes` | A pilha de itens em NBT. |
| `component` | [`handle:registry_entry`](README.md#handles) | O tipo do componente de dados. |

Resultado: `bytes`. O valor do componente em NBT, vazio se a pilha não o tiver.

## inventory_close

Fecha um menu que `inventory_open_virtual` abriu, como se o jogador o fechasse, quando a chamada retorna.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 174 | 1.0 | region | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_inventory_close(uint64_t ctx, uint64_t inventory);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | O inventário do menu. |

Retorna 0 se a operação for bem-sucedida.
