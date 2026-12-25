---
title: RPC de gerenciamento
description: Adicione métodos à API de gerenciamento do servidor para outros programas chamarem.
---

# RPC de gerenciamento

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Métodos que um plugin adiciona à API JSON-RPC do servidor de gerenciamento para os clientes desse servidor chamarem.

## rpc_register

Registra um método na API JSON-RPC do servidor de gerenciamento como `plugin:<id>/<name>`, em que `<id>` é o ID deste plugin. As chamadas chegam como chamadas `rpc` no escopo global e rodam na thread do servidor com o orçamento dos clientes, assim como um comando de jogador. Elas são registradas com as requisições para `--replay`. `rpc.discover` não lista o método; `calcite:plugins` lista os métodos de cada plugin com suas descrições. O método é removido quando o plugin é desativado ou descarregado. Em um recarregamento a quente, a nova versão registra seus próprios métodos.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 157 | 1.0 | global, somente durante o carregamento | `management_rpc` | `management_rpc` | independente da versão do protocolo |

```c
int32_t calcite_v1_rpc_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* description_ptr, size_t description_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O nome do método: de 1 a 64 caracteres entre `a` e `z`, `0` e `9`, `_`, `-`, `.` e `/`, sem começar nem terminar com `/`. Um nome inválido retorna `bad_argument`. Um nome que este plugin já registrou retorna `conflict`. |
| `description` | `str` | O que o método faz, como listado por `calcite:plugins`. No máximo 256 bytes; acima disso, retorna `bad_argument`. |

Resultado: [`handle:rpc_method`](README.md#handles). O método, destino das suas chamadas `rpc`.
