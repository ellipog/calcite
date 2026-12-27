---
title: Pacotes de recursos
description: Publique pacotes de recursos a partir de um plugin e obtenha o endereço de onde cada jogador os baixa.
---

# Pacotes de recursos

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Pacotes que um plugin publica com o servidor em execução e o endereço de onde um jogador baixa cada um.

## resource_pack_publish

Publica um pacote de recursos para os jogadores baixarem, fora do tick. O Calcite lê ou compacta o pacote, verifica se é um zip com um `pack.mcmeta` na raiz, calcula o hash e guarda uma cópia própria, então mudanças posteriores nos arquivos do plugin não alteram o que é servido. O pacote já está no ar quando o callback é executado e continua no ar até ser retirado, substituído ou o plugin ser descarregado. Uma recarga ao vivo e um reinício a quente o mantêm. Publique-o de novo após uma inicialização normal. Publicar o mesmo nome outra vez substitui o pacote quando o novo está pronto e, se falhar, mantém o antigo. O pacote não é oferecido a nenhum jogador: passe a eles o endereço de `resource_pack_url`. Um pacote pode ter 250 MiB, o máximo que um cliente baixa, e um plugin pode ter 128 pacotes com 1 GiB no total. Retorna `denied` para um caminho fora da pasta ou com 256 operações em andamento.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 249 | 1.8 | region, global, server, live | nenhuma | `resource_packs` | independente da versão do protocolo |

```c
int32_t calcite_v1_resource_pack_publish(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t source, const uint8_t* data_ptr, size_t data_len, const uint8_t* file_name_ptr, size_t file_name_len, uint32_t callback, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O nome que o plugin dá ao pacote: de 1 a 64 caracteres entre `a` e `z`, `0` e `9`, `_`, `-` e `.`; caso contrário, `bad_argument`. |
| `source` | [`enum:PackSource`](types.md#packsource) | A partir do que criá-lo. |
| `data` | `bytes` | Para `file` e `folder`, o caminho em UTF-8 relativo a `plugins/<id>/files/`. Para `bundle`, o relativo a `assets/`. Para `zip`, o zip. Para `entries`, o composto. |
| `file_name` | `str` | O nome com que um navegador salva o pacote, ou vazio para `<name>.zip`. Caracteres que não sejam letras ASCII, dígitos, espaços e `._-()+` viram `_`. |
| `callback` | `u32` | O número do callback que o `on_call` do plugin recebe ao terminar. `async_result` então dá um composto NBT sem nome: `ok` e `name`, e depois `sha1` (String, hexadecimal em minúsculas), `size` (Long) e `path` (String, `/<sha1>.zip`), ou `error`. |

Resultado: [`handle:async_op`](README.md#handles). A operação. `async_cancel` a interrompe antes de terminar.

## resource_pack_withdraw

Retira um dos pacotes publicados por este plugin, ou todos. No escopo de região, vale a partir do fim do tick. Um download já iniciado termina; uma nova requisição recebe 404. Jogadores que já carregaram o pacote continuam com ele. Um nome sem pacote não é erro.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 250 | 1.8 | region, global, server, live | nenhuma | `resource_packs` | independente da versão do protocolo |

```c
int32_t calcite_v1_resource_pack_withdraw(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `name` | `str` | O nome do pacote, ou vazio para todos os pacotes deste plugin. |

Retorna 0 se a operação for bem-sucedida.

## resource_pack_list

Lista por nome os pacotes publicados por este plugin.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 251 | 1.8 | region, global, net, server, live | nenhuma | `resource_packs` | independente da versão do protocolo |

```c
int32_t calcite_v1_resource_pack_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Resultado: `bytes`. Uma lista NBT sem nome de compostos: as strings `name`, `sha1` (hexadecimal em minúsculas) e `file_name`, e `size` (Long).

## resource_pack_url

O endereço de onde um jogador baixa um dos pacotes deste plugin. É `plugin-resource-pack-url` seguido de `<sha1>.zip` quando o operador o configurou. Caso contrário, é `http://<host>:<port>/<sha1>.zip`, com o host e a porta a que o cliente desse jogador se conectou, e a porta do jogo responde. Retorna `not_found` para um nome sem pacote. Sem a configuração, retorna `denied` quando não dá para saber o endereço: atrás do encaminhamento do Velocity, ou quando o cliente enviou um host que não é um nome comum nem um endereço IP.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 252 | 1.8 | region, global, net, server, live | nenhuma | `resource_packs` | independente da versão do protocolo |

```c
int32_t calcite_v1_resource_pack_url(uint64_t ctx, uint64_t connection, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão do jogador, ou o identificador da atual. |
| `name` | `str` | O nome do pacote. |

Resultado: `str`. O endereço.
