---
title: Comandos
description: Adicione comandos com argumentos, responda a quem os digitou e execute comandos do console.
---

# Comandos

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Árvores de comandos do Brigadier registradas no carregamento, respostas aos emissores e comandos do console.

## command_register

Registra uma árvore de comandos. O host a filtra por permissão e a envia aos clientes dentro da árvore do jogo base, de modo que os argumentos sejam completados e validados da mesma forma.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, somente durante o carregamento | `commands` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `spec` | `bytes` | Um composto NBT: `path`, as palavras literais, a primeira das quais pode começar com uma `/` própria; `args`, os argumentos com seus analisadores do Brigadier; `optional_from`, o índice do primeiro opcional; `permission`, o nó; e `scope`, `region` para jogadores, `global` também para o console, ou `live` para ambos, executado pela instância live do plugin. Além disso, `replace` (um bool, para tomar um nome que o vanilla tem, o que exige `whole_world`). Também é possível incluir `help`, texto simples opcional para `/help`, com até oito linhas e 2048 bytes em UTF-8. O único caractere de controle dos grupos C0 e C1 permitido é LF. Não use tabulações, DEL nem o sinal de parágrafo (`U+00A7`) que inicia os códigos de cor. `@command` verifica o texto de ajuda durante a compilação. O servidor o verifica ao registrar o comando. |

Resultado: [`handle:command`](README.md#handles). O comando.

## command_reply

Responde ao emissor do comando atual.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server, live | nenhuma | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `text` | `bytes` | A resposta como componente de texto NBT. |
| `failure` | `bool` | Exibe a resposta como falha, em vermelho, como os erros do jogo base. |

Retorna 0 se a operação for bem-sucedida.

## command_run_console

Executa um comando como o console na barreira.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global, server, live | `console` | `core` | independente da versão do protocolo |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `line` | `str` | O comando sem a `/`. |

Retorna 0 se a operação for bem-sucedida.
