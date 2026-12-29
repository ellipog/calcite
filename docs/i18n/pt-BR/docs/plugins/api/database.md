---
title: Bancos de dados na pasta de dados
description: Abra bancos de dados SQLite na pasta de dados do plugin, e leia e altere o que há neles.
---

# Bancos de dados na pasta de dados

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Bancos de dados SQLite na pasta de dados do plugin, usados uma chamada por vez, como a própria interface do SQLite. Servem para código que traz seu próprio driver de banco de dados, como um plugin convertido de Java. `async_sql` é mais simples e não segura o tick. O SQL não alcança nenhum arquivo fora da pasta: um `ATTACH` que `database_run` recebe sozinho aceita um caminho nela, e qualquer outro, assim como `VACUUM INTO`, só um banco na memória. Cada chamada retorna uma resposta que começa com 33 bytes em little-endian: o código de resultado do SQLite (`i32`), indicadores (`u8`: 1 para uma transação aberta, 2 quando a chamada falhou porque o SQLite teria esperado por uma trava, que outra conexão do plugin pode ter, 4 para uma chamada que continua fora do tick), `changes()`, `total_changes()` e o ID da última linha inserida (`i64` cada), e o tamanho do que o SQLite diz de um erro (`u32`), que fica no fim da resposta. Um erro do SQLite também é uma resposta assim. Uma chamada que falha retorna `bad_handle` para um banco ou uma instrução que não existe, `denied` para um caminho fora da pasta, e `budget_exceeded` acima dos limites da pasta de dados. O tempo gasto nessas chamadas não conta para os orçamentos do plugin.

## database_open

Abre um banco de dados ou o cria. A pasta em que ele fica precisa existir. Um plugin pode ter 64 abertos, e eles se fecham com ele.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1600 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_database_open(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, uint32_t flags, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | O arquivo, ou vazio para um banco na memória. |
| `flags` | `u32` | Os indicadores do SQLite: 1 para só ler, 2 para ler e gravar, e 4 junto com 2 para criar um arquivo que falta. 0 é o mesmo que 6. |

Resultado: `bytes`. Uma resposta com o número do banco (`u32`), para as outras chamadas.

## database_close

Fecha um banco e descarta suas instruções. Uma transação deixada aberta é desfeita.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1601 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_database_close(uint64_t ctx, uint32_t database, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `database` | `u32` | O banco de dados. |

Resultado: `bytes`. Uma resposta.

## database_run

Executa todas as instruções de um texto, sem dar as linhas delas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1602 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_database_run(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `database` | `u32` | O banco de dados. |
| `sql` | `bytes` | As instruções, em UTF-8. |
| `later` | `bool` | Se pode continuar fora do tick quando demora, como um commit que espera pelo disco. A resposta então tem o indicador 4 e um número (`u32`) para `database_result`, e as outras chamadas ao banco esperam por ela. A chamada de um plugin nativo nunca faz isso. |

Resultado: `bytes`. Uma resposta com quantos bytes do texto estão prontos (`u32`), até a instrução que falhou, se alguma falhou.

## database_prepare

Compila a primeira instrução de um texto.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1603 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_database_prepare(uint64_t ctx, uint32_t database, const uint8_t* sql_ptr, size_t sql_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `database` | `u32` | O banco de dados. |
| `sql` | `bytes` | A instrução, em UTF-8. |

Resultado: `bytes`. Uma resposta com o número da instrução (`u32`), 0 se o texto não tiver nenhuma, depois quantos parâmetros ela tem (`u32`), se ela só lê (`u8`), quantas colunas suas linhas têm (`u32`) e o nome de cada uma, com o tamanho (`u32`) antes.

## database_step

Executa uma instrução até ela terminar ou ter dado linhas suficientes. O código da resposta é o 100 do SQLite quando pode haver mais, e 101 no fim.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1604 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_database_step(uint64_t ctx, uint32_t statement, uint32_t start, const uint8_t* values_ptr, size_t values_len, uint32_t most, uint32_t later, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `statement` | `u32` | A instrução. |
| `start` | `bool` | Se ela começa de novo, com os valores de `values`. Senão, continua de onde parou. |
| `values` | `bytes` | Um valor para cada parâmetro: um byte que diz o que é e depois o valor. 0 é null, 1 um inteiro (`i64`), 2 um número com decimais (`f64`), e 3 um texto e 4 um blob, cada um com o tamanho (`u32`) antes. |
| `most` | `u32` | Ela para depois da linha que faz passar desta quantidade de bytes, então 0 é uma linha. |
| `later` | `bool` | Se pode continuar fora do tick quando demora, como um commit que espera pelo disco. A resposta então tem o indicador 4 e um número (`u32`) para `database_result`, e as outras chamadas ao banco esperam por ela. A chamada de um plugin nativo nunca faz isso. |

Resultado: `bytes`. Uma resposta com quantas colunas as linhas têm e quantas linhas há (`u32` cada), depois os valores de cada linha, como em `values`. Um número com decimais tem depois dele o texto que o SQLite lhe dá, com o tamanho (`u32`) antes.

## database_reset

Faz uma instrução voltar ao início e soltar suas travas, ou a descarta. O código da resposta é o erro do último passo dela, ou 0.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1605 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_database_reset(uint64_t ctx, uint32_t statement, uint32_t drop, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `statement` | `u32` | A instrução. |
| `drop` | `bool` | Se ela deve ser descartada. |

Resultado: `bytes`. Uma resposta.

## database_set

Muda um ajuste da conexão de um banco de dados.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1606 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_database_set(uint64_t ctx, uint32_t database, uint32_t setting, int64_t value, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `database` | `u32` | O banco de dados. |
| `setting` | `u32` | 0 para quantos milissegundos ela espera pela trava de outro programa, 1 para parar as instruções em andamento, e a partir de 16 para os limites do SQLite, pelo número deles no SQLite mais 16. |
| `value` | `i64` | O novo valor. Um negativo não muda nada. |

Resultado: `bytes`. Uma resposta com o que era antes (`i64`).

## database_columns

Diz de onde vêm as colunas das linhas de uma instrução.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1607 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_database_columns(uint64_t ctx, uint32_t statement, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `statement` | `u32` | A instrução. |

Resultado: `bytes`. Uma resposta com quantas são (`u32`) e, para cada uma, indicadores (`u8`: 1 se não pode ser null, 2 para uma chave primária, 4 se ela aumenta sozinha), o tipo com que foi criada e a tabela, cada um com o tamanho (`u32`) antes. Ficam vazios para uma coluna que não vem direto de uma tabela.

## database_copy

Copia um banco para um arquivo na pasta de dados, ou um arquivo desses sobre o banco, como faz o backup do SQLite.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1608 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_database_copy(uint64_t ctx, uint32_t database, const uint8_t* name_ptr, size_t name_len, const uint8_t* path_ptr, size_t path_len, uint32_t restore, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `database` | `u32` | O banco de dados. |
| `name` | `str` | Qual dos bancos da conexão, como `main`. |
| `path` | `str` | O arquivo. |
| `restore` | `bool` | Se vai do arquivo para o banco. |

Resultado: `bytes`. Uma resposta com quantas páginas foram copiadas (`u32`).

## database_result

Retorna a resposta de uma chamada que continuou fora do tick, uma única vez.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 1609 | 1.900 | region, global, net, server, live | `data_folder` | `data_folder` | independente da versão do protocolo |

```c
int32_t calcite_v1_database_result(uint64_t ctx, uint32_t call, uint32_t wait, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `call` | `u32` | O número da chamada. |
| `wait` | `bool` | Se é para esperar por ela, o que segura o tick. |

Resultado: `bytes`. A resposta da chamada ou, enquanto está em andamento, outra com o indicador 4.
