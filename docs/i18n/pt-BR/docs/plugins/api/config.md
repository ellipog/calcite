---
title: Configuração
description: Leia o config.toml do plugin e grave um com valores padrão se ele não existir.
---

# Configuração

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

O arquivo `config.toml` do plugin.

## config_read

Lê a configuração do plugin no tick atual. O recarregamento entra em vigor na barreira de sincronização.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 88 | 1.0 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_config_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `str`. O texto TOML de `plugins/<id>/config.toml`.

## config_write_default

Grava a configuração padrão completa na primeira execução ou acrescenta as chaves ausentes em um arquivo antigo.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 89 | 1.0 | global, somente durante o carregamento | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_config_write_default(uint64_t ctx, const uint8_t* toml_ptr, size_t toml_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `toml` | `str` | A configuração padrão em formato TOML. |

Retorna 0 se a operação for bem-sucedida.
