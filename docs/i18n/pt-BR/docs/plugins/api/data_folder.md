---
title: Pasta de dados
description: Leia, grave, liste, renomeie e remova arquivos em uma pasta dentro de plugins/.
---

# Pasta de dados

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Uma pasta em `plugins/`, lida e gravada na hora. Os caminhos são relativos a ela, com `/` entre os nomes. Se `data_folder` for uma lista em `plugin.toml`, um caminho começa com o nome da pasta. Uma chamada que falha retorna `not_found` quando o arquivo ou uma pasta do caminho não existe, `denied` para um caminho fora da pasta ou recusado pelo sistema, `budget_exceeded` acima dos limites de chamadas e bytes, e `io_error` para o resto. Depois, `last_error` diz o motivo em palavras. O tempo gasto nessas chamadas não conta para os orçamentos do plugin.

## data_folder_read

Lê um arquivo inteiro. Um com mais de 16 MiB retorna `io_error`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 283 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_folder_read(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | O arquivo. |

Resultado: `bytes`. O conteúdo do arquivo.

## data_folder_write

Substitui um arquivo inteiro ou o cria. O conteúdo é gravado ao lado do arquivo e depois renomeado sobre ele, então uma falha deixa o arquivo antigo ou o novo. A pasta em que ele fica precisa existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 284 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_folder_write(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | O arquivo. |
| `data` | `bytes` | O que ele deve conter, no máximo 16 MiB. |

Retorna 0 se a operação for bem-sucedida.

## data_folder_append

Acrescenta dados ao fim de um arquivo ou o cria. A pasta em que ele fica precisa existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 285 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_folder_append(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* data_ptr, size_t data_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | O arquivo. |
| `data` | `bytes` | O que acrescentar, no máximo 16 MiB. |

Retorna 0 se a operação for bem-sucedida.

## data_folder_stat

Diz se um caminho é um arquivo ou uma pasta, o tamanho e quando foi alterado pela última vez. Retorna `not_found` quando não há nada lá.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 286 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | O caminho, ou vazio para a própria pasta de dados. |

Resultado: [`layout:DataFolderStat`](types.md#datafolderstat). O que há no caminho.

## data_folder_list

Lista os nomes em uma pasta, ordenados pelos bytes.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 287 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | A pasta, ou vazio para a própria pasta de dados. |

Resultado: `str`. Os nomes separados por um byte zero, vazio para uma pasta vazia.

## data_folder_make

Cria uma pasta e cada uma que falte no caminho até ela. Retorna 1 se criou a pasta e 0 se ela já existia. Um arquivo no caminho retorna `io_error`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 288 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_folder_make(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | A pasta, ou vazio para a própria pasta de dados. |

Retorna 1 se a condição for verdadeira e 0 caso contrário.

## data_folder_remove

Remove um arquivo ou uma pasta vazia. Uma pasta com conteúdo retorna `io_error`, e a própria pasta de dados, `denied`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 289 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_folder_remove(uint64_t ctx, const uint8_t* path_ptr, size_t path_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | O arquivo ou a pasta. |

Retorna 0 se a operação for bem-sucedida.

## data_folder_rename

Move um arquivo ou uma pasta dentro da pasta de dados. Um arquivo substitui o que estiver no novo caminho. Uma pasta só vai para um caminho livre; senão, retorna `io_error`. A pasta de destino precisa existir.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 290 | 1.20 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_folder_rename(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* to_ptr, size_t to_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `from` | `str` | O que mover. |
| `to` | `str` | O novo caminho. |

Retorna 0 se a operação for bem-sucedida.

## data_folder_space

Diz o tamanho do disco em que um arquivo ou uma pasta está e quanto dele está livre. A própria pasta de dados tem resposta antes de existir, e qualquer outro caminho retorna `not_found` quando não há nada nele.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 611 | 1.27 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_folder_space(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | O caminho, ou vazio para a própria pasta de dados. |

Resultado: [`layout:DataFolderSpace`](types.md#datafolderspace). O espaço do disco.

## data_folder_set_modified

Define quando um arquivo ou uma pasta foi alterado pela última vez, sem mudar o conteúdo. Os caminhos são os que `data_folder_write` aceita. Retorna `not_found` quando não há nada lá e `denied` para um arquivo somente leitura.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 612 | 1.27 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_data_folder_set_modified(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, int64_t modified);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | O arquivo ou a pasta. |
| `modified` | `i64` | O momento, em milissegundos desde 1970. |

Retorna 0 se a operação for bem-sucedida.

## world_folder_stat

Diz se um caminho na pasta do mundo do servidor é um arquivo ou uma pasta, o tamanho e quando foi alterado pela última vez. É para um plugin que procura mundos, como fazem os do Bukkit: `dimensions/minecraft/the_nether` é a pasta do Nether. Um mundo aberto tem suas pastas `region`, `entities`, `poi` e `data` mesmo antes de algo ser salvo nelas, e um mundo fechado que um plugin criou também tem. Fora de `dimensions`, só informa o que está diretamente na pasta. O conteúdo dos arquivos não é informado. Retorna `not_found` quando não há nada lá.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 680 | 1.27 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_folder_stat(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | O caminho, ou vazio para a própria pasta do mundo. |

Resultado: [`layout:DataFolderStat`](types.md#datafolderstat). O que há no caminho.

## world_folder_list

Lista os nomes em uma pasta dentro da pasta do mundo do servidor, ordenados pelos bytes, pelas regras de `world_folder_stat`.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 681 | 1.27 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_world_folder_list(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | A pasta, ou vazio para a própria pasta do mundo. |

Resultado: `str`. Os nomes separados por um byte zero, vazio para uma pasta vazia.
