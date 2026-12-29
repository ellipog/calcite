---
title: Permissões
description: Registre nós de permissão com um padrão para cada nível de operador e verifique se um jogador tem uma permissão.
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

## permission_list

Lista as permissões registradas pelos plugins, mesmo que ninguém as tenha consultado ainda. Os nós explícitos vêm primeiro, seguidos pelos espaços de nomes, cada grupo em ordem de nome. Um nome registrado nas duas categorias aparece duas vezes. Leia todas as páginas no mesmo callback. A função não verifica permissões de jogadores nem consulta um provedor. Enquanto os plugins são carregados, a lista contém apenas o que foi registrado até o momento.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 469 | 1.81 | global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_permission_list(uint64_t ctx, uint32_t in_namespaces, const uint8_t* after_ptr, size_t after_len, uint32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `in_namespaces` | `bool` | Comece com false. Para obter a próxima página, indique se a última linha era um espaço de nomes. |
| `after` | `str` | Comece com uma string vazia. Para obter a próxima página, passe o último nome retornado. A leitura começa depois desse nome. Se a string não estiver vazia, ela deve ser um nó de permissão válido. |
| `limit` | `u32` | Número máximo de linhas a retornar, de 1 a 128. Se o limite ou o nome for inválido, a função retorna `bad_argument`. |

Resultado: `bytes`. Dois valores `u32` em ordem little-endian indicam o total das duas categorias e o número de linhas desta página. Cada linha começa com um `u16` em ordem little-endian, o número de bytes do restante da linha. Depois vêm um byte para o tipo (0 para nó, 1 para espaço de nomes), um byte para o valor declarado de `PermissionDefault` e dois valores `u16` em ordem little-endian com os comprimentos em bytes do nome e do ID do plugin que o registrou. Em seguida, vêm as duas strings UTF-8 nessa ordem. Ignore o que uma linha tiver depois disso e as linhas de outro tipo, pois versões posteriores podem acrescentar as duas coisas. Uma página vazia indica o fim da lista.

## player_set_permissions

Dá permissões a um jogador ou as retira, não importa o que digam o nível, os valores padrão e o provedor de permissões, como fazem os anexos do Bukkit. As permissões informadas são tudo o que o plugin diz desse jogador a partir de agora: um composto vazio retira o que ele disse antes. Se vários plugins dizem algo da mesma permissão, decide o último que chamou. Vale até o jogador sair ou o plugin ser desativado ou recarregado. Também vale para os comandos do Minecraft, pelos nomes que o Paper usa: `minecraft.command.op` permite que alguém que não é operador execute `/op` e se torne operador. Com `require-trusted-plugins=true`, dar os comandos do Minecraft também exige `session_op`, e tirá-los não.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1507 | 1.900 | region, global, server, live | `player_admin` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_player_set_permissions(uint64_t ctx, uint64_t player, const uint8_t* nodes_ptr, size_t nodes_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | O jogador. |
| `nodes` | `bytes` | Um composto NBT com um byte por permissão, até 4096: 1 se o jogador a tem, 0 se não. |

Retorna 0 se a operação for bem-sucedida.

## permission_answers

Faz o servidor perguntar ao plugin se um jogador tem um nó de permissão de que ele não disse nada com `player_set_permissions`, ou parar de perguntar. A pergunta vem em uma chamada do tipo `provider` com o alvo vazio: a entrada é a operação, 0, como `u32`, o handle do jogador como `u64` e o nó, e a saída um byte, 1 se ele tem, 0 se não tem e 2 para sem opinião. Só a verificação de outro plugin no escopo global ou server espera a resposta, nunca uma em uma região. A resposta é guardada até o plugin chamar `player_set_permissions` para esse jogador ou esta função. Se vários plugins respondem, o último a chamar isto é consultado.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1650 | 1.900 | region, global, server, live | `player_admin` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_permission_answers(uint64_t ctx, uint32_t on);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `on` | `bool` | Se é para perguntar a ele. |

Retorna 0 se a operação for bem-sucedida.

## permission_nodes

Os nós de permissão que os plugins registraram e os que os comandos deles exigem, para um plugin que diz quem os tem. Um composto NBT: `version`, um long que muda quando um é adicionado ou retirado, e, a menos que seja `seen`, `nodes`, um composto com um byte por nó, seu `PermissionDefault`. Um que nenhum plugin registrou tem `op_level_4`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1652 | 1.900 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_permission_nodes(uint64_t ctx, uint64_t seen, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `seen` | `u64` | A versão que o plugin já tem, ou 0. |

Resultado: `bytes`. Os nós, um composto NBT.

## permission_set_default

Registra um nó de permissão depois que o plugin carregou, ou muda o padrão de um que ele registrou. Vale na hora, também para os comandos que os jogadores veem, e é desfeito se a chamada falhar.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1656 | 1.900 | region, global, net, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_permission_set_default(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `node` | `str` | O nó de permissão, como `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Quem tem a permissão por padrão. |

Retorna 0 se a operação for bem-sucedida.
