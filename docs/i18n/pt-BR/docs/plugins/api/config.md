---
title: Configuração
description: Lê as configurações do plugin, fornece valores padrão e solicita configurações de minérios para a próxima inicialização.
---

# Configuração

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

O `config.toml` do plugin e quatro configurações do servidor que exigem uma permissão separada.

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

## ore_setting

Enfileira uma configuração no manipulador de um comando. Se o comando for bem-sucedido e não responder com erro, as alterações são salvas juntas fora do tick. Consulte o log para ver os valores antigos e novos ou a falha de gravação. Retorna `wrong_phase` fora de um comando ou em um comando `live`, `denied` com a gravação em disco desativada ou durante a gravação ou reprodução de entradas, `conflict` para chave repetida ou gravação pendente, `bad_argument` para chave ou valor inválido e `not_found` para bloco desconhecido.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 450 | 1.66 | region, global, server, live | `ore_settings` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_ore_setting(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `key` | `str` | Use `hide-ores`, `hide-ores-raycast`, `hide-ores-decoys` ou `hide-ores-extra-blocks`. |
| `value` | `str` | `true` ou `false`. Para os minérios falsos, use `false`, `veins` (`true`) ou `full`. Para blocos extras, use até 64 IDs de bloco separados por vírgulas ou uma string vazia para limpar a lista. No máximo 4096 bytes. |

Retorna 0 se a operação for bem-sucedida.
