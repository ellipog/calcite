---
title: Páginas web
description: Sirva páginas da web na própria porta do servidor e obtenha o endereço em que o navegador de um jogador as encontra.
---

# Páginas web

Gerado por tools/gen_plugin_abi.calx a partir de plugins/api/v1/calcite_v1.toml. Não edite manualmente.

Caminhos na própria porta do servidor cujas solicitações vão para um programa desta máquina, e o endereço em que o navegador de um jogador os encontra.

## web_route

A partir de agora, as solicitações web sob `path` vão para o programa em `address`, fora do tick. Se vários caminhos servirem, vale o mais longo. A rota é deste plugin até que ele a deixe, seja desativado ou descarregado. A nova versão após um recarregamento a quente define as suas, e isso também é preciso a cada início. O Calcite retira o que um cliente diz sobre a própria origem e acrescenta seus próprios `X-Forwarded-For`, `X-Forwarded-Host`, `X-Forwarded-Proto`, `X-Real-IP` e `Forwarded`, então o programa distingue as solicitações de fora das do plugin. Os visitantes recebem um 503 enquanto nada responde em `address`. Definir o mesmo caminho de novo muda o endereço. Retorna `conflict` se outro plugin tem o caminho, `bad_argument` se o caminho ou o endereço não são válidos e `budget_exceeded` acima de 32 rotas.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 427 | 1.28 | global, server, live | `web` | `web` | independente da versão do protocolo |

```c
int32_t calcite_v1_web_route(uint64_t ctx, const uint8_t* path_ptr, size_t path_len, const uint8_t* address_ptr, size_t address_len);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `path` | `str` | Começa e termina com `/`, como `/` ou `/map/`. No máximo 256 bytes, sem `%`, `?`, `#`, `//` nem partes `.` ou `..`. |
| `address` | `str` | `127.0.0.1:<port>` ou `[::1]:<port>`. Vazio, deixa o caminho. |

Retorna 0 se a operação for bem-sucedida.

## web_url

O endereço em que o navegador de um jogador encontra uma das páginas deste plugin. É `plugin-web-url` seguido de `path` quando o operador o configurou. Caso contrário, é `http://<host>:<port><path>`, com o host a que o cliente desse jogador se conectou e a porta em que as páginas estão. Retorna `not_found` para um caminho que não está sob nenhuma rota deste plugin. Sem a configuração, retorna `denied` quando não dá para saber o endereço: atrás do encaminhamento do Velocity, quando o cliente enviou um host que não é um nome comum nem um endereço IP, ou quando `plugin-web-bind` é um endereço que só esta máquina alcança.

| ID | Desde | Escopos | Capacidade | Recurso | API |
| --- | --- | --- | --- | --- | --- |
| 428 | 1.28 | region, global, net, server, live | `web` | `web` | independente da versão do protocolo |

```c
int32_t calcite_v1_web_url(uint64_t ctx, uint64_t connection, const uint8_t* path_ptr, size_t path_len, uint8_t* out_ptr, size_t out_cap);
```

| Parâmetro | Tipo | Descrição |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | A conexão do jogador, ou o identificador da atual. |
| `path` | `str` | O caminho da página, que pode terminar com uma consulta e um fragmento, como `/at/1/2#key=abc`. |

Resultado: `str`. O endereço.
