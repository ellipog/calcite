---
title: Texto
description: Transforme marcação com cores, estilos e ações de clique em texto do Minecraft e obtenha as palavras de um texto sem formatação.
---

# Texto

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Os componentes de texto atravessam a ABI em NBT, o mesmo formato que o protocolo usa.

## text_parse

Converte marcação no estilo MiniMessage em um componente de texto com cores, estilos, ações de clique e de passagem do cursor e chaves traduzíveis.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 23 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_text_parse(uint64_t ctx, const uint8_t* markup_ptr, size_t markup_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `markup` | `str` | A marcação, por exemplo `<green>Home <white>set`. |

Resultado: `bytes`. O componente de texto em NBT.

## text_plain

Obtém o texto simples de um componente. As partes traduzíveis ficam em inglês.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 24 | 1.0 | region, global, worldgen, net, storage, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_text_plain(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `text` | `bytes` | O componente de texto em NBT. |

Resultado: `str`. O texto simples.
