---
title: Objetos virtuais
description: Mostre hologramas, blocos falsos e outros objetos aos jogadores escolhidos sem mudar o mundo.
---

# Objetos virtuais

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Objetos representados apenas por pacotes e exibidos a jogadores selecionados.

## virtual_create

Cria um objeto representado apenas por pacotes. Por enquanto, não é exibido a ninguém. Retorna `not_found` para um mundo que o servidor não tem, `wrong_phase` em uma chamada `mob_ai` e `denied` além dos 4096 objetos do plugin ou dos 128 MiB que os objetos de todos os plugins dividem.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 110 | 1.0 | region, global, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_virtual_create(uint64_t ctx, uint32_t kind, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `kind` | [`enum:VirtualKind`](types.md#virtualkind) | O tipo do objeto. |
| `spec` | `bytes` | O conteúdo como composto NBT, na estrutura indicada para esse tipo pelo guia de objetos virtuais. |

Resultado: [`handle:virtual_object`](README.md#handles). O objeto.

## virtual_update

Altera um objeto representado apenas por pacotes e o reenvia aos jogadores que o veem. Os campos omitidos ficam como estavam, exceto em um diálogo, cuja especificação inteira é substituída.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 111 | 1.0 | region, global, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_virtual_update(uint64_t ctx, uint64_t object, const uint8_t* spec_ptr, size_t spec_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | O objeto. |
| `spec` | `bytes` | Os campos alterados, como composto NBT. |

Retorna 0 se a operação for bem-sucedida.

## virtual_show

Mostra a um jogador um objeto representado apenas por pacotes. Mostrar de novo não faz nada. Retorna `denied` além do que um jogador pode ver, ou para um diálogo que outro jogador está vendo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 112 | 1.0 | region, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_virtual_show(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | O objeto. |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Retorna 0 se a operação for bem-sucedida.

## virtual_hide

Oculta de um jogador um objeto representado apenas por pacotes.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 113 | 1.0 | region, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_virtual_hide(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | O objeto. |
| `player` | [`handle:player`](README.md#handles) | O jogador, nesta região. |

Retorna 0 se a operação for bem-sucedida.

## virtual_destroy

Destrói um objeto representado apenas por pacotes e o remove para todos os jogadores que o veem.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 114 | 1.0 | region, global, server, live | `virtual` | `virtual` | independente da versão do protocolo |

```c
int32_t calcite_v1_virtual_destroy(uint64_t ctx, uint64_t object);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | O objeto. |

Retorna 0 se a operação for bem-sucedida.
