---
title: Registros personalizados
description: Funções de calcite_v1 do grupo de registros.
---

# Registros personalizados

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Entradas personalizadas de registro que só podem ser acrescentadas, registradas ao carregar o plugin, antes de carregar o mundo.

## registry_register

Adiciona uma entrada a um registro antes de carregar o mundo. As entradas só podem ser acrescentadas e são salvas pelo ID com namespace, assim os mundos as mantêm após atualizações de plugins.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 97 | 1.0 | global, somente durante o carregamento | `registries` | `custom_registries` | independente da versão do protocolo |

```c
int32_t calcite_v1_registry_register(uint64_t ctx, uint32_t registry, const uint8_t* name_ptr, size_t name_len, const uint8_t* definition_ptr, size_t definition_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `registry` | [`enum:Registry`](types.md#registry) | O registro. |
| `name` | `str` | O ID da entrada no namespace do plugin. |
| `definition` | `bytes` | A entrada como composto NBT, na estrutura definida pelo formato de datapack do registro ou pela documentação de referência. Um bloco ou uma entidade pode usar `display` com um ID de modelo de item do pacote de recursos servido pelo plugin. Uma entidade também precisa de `template`. |

Resultado: [`handle:registry_entry`](README.md#handles). A entrada.

## block_states_register

Define as propriedades de um bloco personalizado. As combinações recebem IDs consecutivos de estado, com formas, luz e sons para cada estado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 98 | 1.0 | global, somente durante o carregamento | `registries` | `custom_registries` | independente da versão do protocolo |

```c
int32_t calcite_v1_block_states_register(uint64_t ctx, uint64_t block, const uint8_t* properties_ptr, size_t properties_len, uint32_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `block` | [`handle:registry_entry`](README.md#handles) | O bloco personalizado. |
| `properties` | `bytes` | Um composto NBT com as propriedades e as configurações de cada estado. |

Resultado: `u32`. O primeiro ID de estado do bloco. Os demais seguem em ordem de base mista.
