---
title: Docker e painéis de hospedagem
description: A imagem Docker do Calcite, o Docker Compose, os eggs do Pterodactyl e do Pelican, e seus limites.
---

# Docker e painéis de hospedagem

## Docker {#docker}

A imagem é `ghcr.io/ellipog/calcite`, para x86-64 e ARM64:

```sh
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

`EULA=true` aceita o [EULA do Minecraft](https://aka.ms/MinecraftEULA). Sem `EULA=true`, o servidor lê o `eula.txt`. Se você não aceitou o EULA lá, ele pede que você aceite e para. A primeira inicialização baixa os dados do vanilla da Mojang, então demora mais que as seguintes.

Para parar:

```sh
docker stop -t 60 calcite
```

`docker stop` envia SIGTERM, que para o servidor como `stop`: ele salva o mundo e os jogadores e sai. Por padrão o Docker mata o processo depois de 10 segundos, e salvar um mundo grande pode levar mais que isso, então dê 60 (`-t 60`, ou `--stop-timeout 60` no `docker run`, como acima).

### Tags {#tags}

| Tag | O que é |
| --- | --- |
| `nightly` | Acompanha a nightly publicada mais recente da `main` |
| `nightly-2026-12-13`, `nightly-2026-12-11.2` | Uma release específica do Calcite |
| `sha-<commit>` | A build de um commit do Calcite, pelos 7 primeiros dígitos hexadecimais, como `sha-5bd20d2` |
| `26.3` | Acompanha a build publicada mais recente de uma branch de manutenção, para uma versão anterior do Minecraft |
| `26.3-2026-12-13` | Uma release específica de uma branch de manutenção |

Não existe a tag `latest`. Num servidor em que as pessoas jogam, use uma tag com data. Fixe o digest da imagem, como em `ghcr.io/ellipog/calcite@sha256:<digest>`, se precisar exatamente da mesma imagem. As nightlies passaram só nos testes do Calcite, então faça backup do mundo antes de passar para uma nova.

Para atualizar, pare e remova o contêiner e crie de novo a partir da nova tag, com o mesmo volume:

```sh
docker pull ghcr.io/ellipog/calcite:nightly-2026-12-13
docker stop -t 60 calcite
docker rm calcite
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly-2026-12-13
```

### Configurações {#settings}

Estas variáveis de ambiente são aplicadas ao `server.properties` a cada inicialização e têm prioridade sobre o que está no arquivo:

| Variável | Chave do `server.properties` |
| --- | --- |
| `MOTD` | `motd` |
| `MAX_PLAYERS` | `max-players` |
| `DIFFICULTY` | `difficulty` |
| `GAMEMODE` | `gamemode` |
| `ONLINE_MODE` | `online-mode` |
| `LEVEL_NAME` | `level-name` |
| `LEVEL_SEED` | `level-seed` |
| `VIEW_DISTANCE` | `view-distance` |
| `SIMULATION_DISTANCE` | `simulation-distance` |
| `SERVER_PORT` | `server-port` |

`EULA=true` grava `eula=true` no `eula.txt`. Sem ela, o `eula.txt` fica como está.

Qualquer outra chave passa por `SERVER_PROPERTY_<CHAVE>` para o `server.properties` e `CALCITE_PROPERTY_<CHAVE>` para o `calcite.properties`. A chave vira minúscula, `__` vira `.` e `_` vira `-`:

| Variável | Define |
| --- | --- |
| `SERVER_PROPERTY_ENABLE_QUERY=true` | `enable-query=true` no `server.properties` |
| `SERVER_PROPERTY_QUERY__PORT=25565` | `query.port=25565` no `server.properties` |
| `CALCITE_PROPERTY_CHUNK_WORKERS=4` | `chunk-workers=4` no `calcite.properties` |
| `CALCITE_PROPERTY_HOT_RESTART=true` | `hot-restart=true` no `calcite.properties` |

As chaves que nenhuma variável define mantêm o que está nos arquivos, então você também pode editá-las no volume. [Configuração](configuration.md) lista todas.

Se mudar `SERVER_PORT`, publique essa porta: `-e SERVER_PORT=25570 -p 25570:25570`.

`SERVER_PROPERTY_*` e `CALCITE_PROPERTY_*` são aplicadas depois das variáveis acima, então `SERVER_PROPERTY_SERVER_PORT` prevalece sobre `SERVER_PORT`.

### Dados {#data}

Os arquivos do servidor ficam em `/data`: o mundo, `server.properties`, `calcite.properties`, `eula.txt`, as listas de jogadores e `logs/`. O servidor roda como o usuário `calcite`, uid 1000 e gid 1000. Um volume nomeado, como acima, não precisa de mais nada. Uma pasta sua montada ali precisa ter permissão de escrita para o uid 1000:

```sh
mkdir data
sudo chown 1000:1000 data
docker run -d -it --name calcite -p 25565:25565 -v "$PWD/data:/data" -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

O servidor só escreve em `/data`, então o contêiner também roda com `--read-only`.

### Saúde {#health}

O healthcheck da imagem conecta na porta do servidor em `127.0.0.1`. O `docker ps` mostra `health: starting` até o servidor aceitar conexões, e depois `healthy`. Se ele não aceitar conexões cinco minutos depois de iniciar, ou deixar de aceitar depois, o `docker ps` mostra `unhealthy`.

### O console {#the-console}

`docker attach calcite` abre o console do servidor quando o contêiner foi iniciado com `-it`, como nos comandos acima. Digite os comandos ali, como `op <jogador>` ou `stop`. Ctrl+P e depois Ctrl+Q sai deixando o servidor rodando, e Ctrl+C para o servidor. Sem `-it`, `docker logs -f calcite` mostra a saída e não dá para digitar comandos. `docker exec` inicia um processo novo no contêiner, não o console do servidor.

Com `-it`, o console e o `docker logs` mostram o visual próprio do Calcite. Sem TTY, o Calcite usa as linhas de log do vanilla. `CALCITE_PROPERTY_CONSOLE_STYLE=vanilla` mostra as linhas do vanilla também com `-it`.

O RCON também funciona. A imagem não tem cliente RCON, então use um no host e publique a porta só no endereço de loopback do host:

```sh
docker run -d -it --name calcite -p 25565:25565 -p 127.0.0.1:25575:25575 -v calcite-data:/data \
  -e EULA=true -e SERVER_PROPERTY_ENABLE_RCON=true -e SERVER_PROPERTY_RCON__PASSWORD=change-me \
  --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

## Docker Compose {#docker-compose}

Salve isto como `compose.yaml`. É o [`docker/compose.yaml`](https://github.com/ellipog/calcite/blob/main/docker/compose.yaml) do repositório.

```yaml
services:
  calcite:
    image: ghcr.io/ellipog/calcite:nightly
    container_name: calcite
    restart: unless-stopped
    ports:
      - "25565:25565"
    volumes:
      - calcite-data:/data
    environment:
      EULA: "true"
    stop_grace_period: 60s
    stdin_open: true
    tty: true

volumes:
  calcite-data:
```

Na pasta do `compose.yaml`:

```sh
docker compose up -d
docker compose attach calcite
docker compose down
```

Para atualizar, troque a tag em `image:` e rode `docker compose pull` e `docker compose up -d`. As configurações vão em `environment:`, como em [Configurações](#settings).

## Pterodactyl e Pelican {#pterodactyl-and-pelican}

Cada painel tem seu próprio egg:

- Pterodactyl: [`docker/eggs/pterodactyl/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json)
- Pelican: [`docker/eggs/pelican/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json)

Importe o egg na área de administração do painel (Pterodactyl: Nests, Import Egg; Pelican: Eggs, Import) e crie um servidor com ele. Os servidores rodam em `ghcr.io/ellipog/calcite-runtime:bookworm`, e a instalação baixa o Calcite do GitHub Releases.

| Variável | Padrão | O que faz |
| --- | --- | --- |
| `CALCITE_BUILD` | `latest` | `latest` instala a nightly mais recente da `main`. Uma tag de release, como `nightly-2026-12-13`, instala essa release |

A cada início, o egg define no `server.properties` `server-ip` como `0.0.0.0`, e `server-port` e `query.port` como a porta alocada ao servidor.

Para atualizar, defina `CALCITE_BUILD` se quiser uma release específica e reinstale o servidor pelas configurações dele. A reinstalação troca o programa do servidor e mantém o mundo e os arquivos de configuração. Se uma reinstalação falhar, o servidor mantém o Calcite que tinha.

Na primeira inicialização, o painel pede que você aceite o EULA. A primeira instalação grava o `calcite.properties`, se ele não existir, com:

```properties
console-style=vanilla
heartbeat=false
profile-upload=false
auto-update=off
hot-restart=false
```

Dá para mudar esses valores no gerenciador de arquivos do painel. Uma reinstalação os mantém.

## Limites {#limits}

### Reinício sem queda e atualização automática {#hot-restart-and-auto-update}

A imagem e os eggs desligam os [reinícios sem queda](../hosting.md#hot-restarts) e a atualização automática: a versão é a tag da imagem ou o `CALCITE_BUILD`. Na imagem, o Calcite fica em `/opt/calcite` e pertence ao root, então o servidor não consegue substituí-lo. A imagem escreve `auto-update=off` e `hot-restart=false` só onde o `calcite.properties` não os define, então um valor que você colocar lá permanece.

Se você religar o reinício sem queda fora da imagem e enviar um `calcite` novo (pelo gerenciador de arquivos de um painel, por SFTP ou copiando para um volume), o arquivo pode perder a permissão de execução e aí o reinício falha. Rode `chmod +x calcite` depois de cada envio.

### Limites de CPU {#cpu-limits}

O Calcite dimensiona seus pools de threads pelos processadores que pode usar: os do host, ou menos sob um limite de CPU do contêiner (`--cpus 4`, ou 400% num painel) ou CPU pinning (`--cpuset-cpus 0-3`). Um limite não inteiro é arredondado para cima: `--cpus 2.5` conta como 3. O limite é lido uma única vez ao iniciar, então mudar o limite de CPU de um contêiner em execução exige reiniciar o servidor para ter efeito. Com um limite de quatro CPUs, o Calcite usa 3 workers de geração, até 3 threads de leitura e 3 de salvamento de chunks por dimensão, e até 3 threads de codificação de pacotes no total (1 para lotes pequenos e até 2 para lotes maiores; sob limite de 1 ou 2 CPUs, 1 thread compartilhada). Ao iniciar, ele registra o que escolheu:

```
Threads para 4 processadores: por dimensão, 3 de geração de mundo e até 3 de leitura e 3 de salvamento de chunks; até 3 de codificação de pacotes; 4 para trabalho em paralelo
```

`chunk-workers` continua definindo os workers de geração, e as threads de leitura e salvamento o seguem até 10. Builds anteriores dimensionavam seus pools pelos processadores do host e não registram essa linha. Nelas, defina `chunk-workers` como um a menos que o limite de CPU: `CALCITE_PROPERTY_CHUNK_WORKERS=3` para 4 CPUs, ou `chunk-workers=3` no `calcite.properties` num painel.

### Sua própria imagem {#your-own-image}

As imagens são baseadas no Debian 12 (glibc 2.36). Em outra imagem base, os tarballs das releases precisam de glibc 2.34 ou mais recente, libcurl e os certificados CA. [Primeiros passos](start.md#docker) tem um `Dockerfile` que instala isso.
