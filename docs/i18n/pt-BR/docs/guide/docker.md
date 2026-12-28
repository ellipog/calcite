---
title: Servidor de Minecraft no Docker
description: Rode um servidor de Minecraft no Docker ou no Docker Compose com a imagem do Calcite. Configurações, dados, atualizações, console e limites de CPU, e as variáveis dos eggs para painéis.
---

# Servidor de Minecraft no Docker

A imagem Docker do Calcite roda um servidor de Minecraft: Java Edition em um único contêiner. Para o Pterodactyl ou o Pelican, comece pelo [guia do egg](pterodactyl.md).

## Docker {#docker}

A imagem é `ghcr.io/ellipog/calcite`, para x86-64 e ARM64:

```sh
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

Essa é a nightly mais recente. Para a última versão estável, use `ghcr.io/ellipog/calcite:latest`. Ela é para você se prefere uma build que há algum tempo só recebe correções a ter as últimas novidades ([Nightlies e versões estáveis](start.md#nightlies-and-stable-releases)).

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
| `nightly-2026-12-13`, `nightly-2026-12-17` | Uma nightly específica |
| `latest` | Acompanha a última versão estável |
| `1.0` | Acompanha a última versão estável que começa com 1.0 |
| `1.0.0` | Uma versão estável específica |
| `sha-<commit>` | A build de um commit do Calcite, pelos 7 primeiros dígitos hexadecimais, como `sha-fb7e603` |

Em hosts x86-64 sem suporte a x86-64-v3 (incluindo AVX2), ponha `-legacy` depois da tag, como em `ghcr.io/ellipog/calcite:nightly-legacy`, `latest-legacy` ou `nightly-2026-12-16-legacy`. As variantes `-legacy` são exclusivas para AMD64 e só são publicadas para releases com um arquivo Legacy (`x86-64-v2`).

Num servidor em que as pessoas jogam, use uma tag que fique em uma única build, como uma com data ou `1.0.0`, para você decidir quando ela muda. Fixe o digest da imagem, como em `ghcr.io/ellipog/calcite@sha256:<digest>`, se precisar exatamente da mesma imagem. Faça backup do mundo antes de passar para uma build nova. Uma versão estável pode ser mais antiga que a nightly que você rodava antes e, nesse caso, pode não ler tudo o que essa nightly salvou. O servidor avisa quando o mundo foi aberto pela última vez com uma build mais nova.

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
| `CALCITE_PROPERTY_HOT_RESTART=false` | `hot-restart=false` no `calcite.properties` |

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

[Egg para Pterodactyl e Pelican](pterodactyl.md) mostra passo a passo como importar o egg e criar um servidor. Os servidores rodam em `ghcr.io/ellipog/calcite-runtime:bookworm`, e a instalação baixa o Calcite do GitHub Releases.

Um egg importado antes da 1.0 não conhece as versões estáveis, e uma instalação com `CALCITE_BUILD=release` falha. Importe antes o egg novo por cima dele.

| Variável | Padrão | O que faz |
| --- | --- | --- |
| `MINECRAFT_VERSION` | `latest` | `latest` instala a nightly mais recente da `main`. Uma versão do Minecraft para a qual o Calcite tem builds, como `26.3`, instala a build mais recente dessa versão. Com uma versão sem builds, a instalação falha e lista as versões que existem |
| `CALCITE_BUILD` | `latest` | Uma tag, como `1.0.0`, `nightly-2026-12-13` ou `nightly-26.3`, instala essa build, seja qual for o `MINECRAFT_VERSION`. `release` instala a última versão estável. `latest` deixa a escolha para o `MINECRAFT_VERSION` |
| `CALCITE_CPU` | `auto` | Em x86-64, `auto` verifica o suporte a x86-64-v3 e escolhe Legacy se não houver suporte. `standard` força x86-64-v3 e `legacy` força x86-64-v2. Em ARM64, essa opção não tem efeito |

Reinstale o servidor após alterar `CALCITE_CPU`. Se a release escolhida não tiver um arquivo Legacy, como em builds antigas da 26.3, escolha uma release que o inclua ou use `standard` apenas em um host compatível com x86-64-v3.

A cada início, o egg define no `server.properties` `server-ip` como `0.0.0.0`, e `server-port` e `query.port` como a porta alocada ao servidor.

Para atualizar, reinstale o servidor pelas configurações dele. A reinstalação instala a release que o `CALCITE_BUILD` indica ou, senão, a build mais recente do `MINECRAFT_VERSION`. Ela troca o programa do servidor e mantém o mundo e os arquivos de configuração. Se uma reinstalação falhar, o servidor mantém o Calcite que tinha. Faça backup do mundo antes de mudar o `MINECRAFT_VERSION`: o Minecraft não suporta abrir um mundo numa versão mais antiga do que a que o salvou por último. As builds da 26.3 não têm o `libwasmtime.so`, de que os plugins WASM precisam, então uma reinstalação para a 26.3 o remove.

Na primeira inicialização, o painel pede que você aceite o EULA. A primeira instalação grava o `calcite.properties`, se ele não existir, com:

```properties
console-style=vanilla
auto-update=off
```

Dá para mudar esses valores no gerenciador de arquivos do painel. Uma reinstalação os mantém. Os [reinícios sem queda](../hosting.md#hot-restarts), o heartbeat e o envio de perfis mantêm os padrões do Calcite (ligados).

Servidores instalados com uma versão anterior do egg têm `heartbeat=false`, `profile-upload=false` e `hot-restart=false` no `calcite.properties`, e uma reinstalação os mantém. O log da instalação diz quais estão lá. Para ligá-los, remova essas linhas e reinicie o servidor.

### Reinícios sem queda num painel {#hot-restarts-on-a-panel}

`restart` no console faz um reinício sem queda: o contêiner continua de pé, os jogadores continuam conectados, e o console e o botão de parar do painel chegam ao processo novo. Para rodar uma build nova, envie-a com outro nome, renomeie para `calcite` no gerenciador de arquivos e use `restart`. Sobrescrever o `calcite` em execução falha com "Text file busy". Se o envio tirou a permissão de execução do arquivo, o reinício a devolve. Builds mais antigas falham nesse reinício e continuam rodando.

### Atualização automática num painel {#auto-update-on-a-panel}

A atualização automática começa desligada num painel, porque o egg se atualiza pela reinstalação. Para ligá-la, defina `auto-update=apply` no `calcite.properties` e reinicie o servidor. O Calcite então baixa a nightly mais recente da versão do Minecraft dele, ou a última versão estável se ele roda uma, confere o SHA-256, guarda o programa e o `libwasmtime.so` antigos como `calcite.prev` e `libwasmtime.so.prev` e faz um reinício sem queda para o novo. `auto-update=check` só avisa no console que saiu uma build nova. As builds da 26.3 não têm atualização automática.

- `update check` no console mostra a build em execução. O `.calcite-build` mantém a tag que a instalação escreveu, então depois de uma atualização ele indica uma build mais antiga.
- Uma atualização troca o `calcite` e o `libwasmtime.so`. Uma reinstalação troca também os avisos.
- Uma reinstalação instala o que o `MINECRAFT_VERSION` e o `CALCITE_BUILD` escolhem. Deixe o `CALCITE_BUILD` em `latest` ou `release`, senão uma reinstalação volta para a build que ele indica.

## Limites {#limits}

### Reinício sem queda e atualização automática {#hot-restart-and-auto-update}

Os [reinícios sem queda](../hosting.md#hot-restarts) estão ligados na imagem e nos eggs. Na imagem, o Calcite fica em `/opt/calcite` e pertence ao root, então o servidor não consegue substituí-lo: `restart`, ou `docker kill --signal USR2 calcite`, inicia o mesmo programa de novo. Para reiniciar numa build nova sem um contêiner novo, coloque-a no volume e defina `CALCITE_PROPERTY_RESTART_BINARY=/data/calcite`. Imagens anteriores escreviam `hot-restart=false` no `calcite.properties`, e um volume existente mantém essa linha. Para ligar ali os reinícios sem queda, remova a linha ou inicie o contêiner com `-e CALCITE_PROPERTY_HOT_RESTART=true`.

A atualização automática está desligada na imagem e nos eggs: a tag da imagem ou as variáveis do egg escolhem a versão. A imagem escreve `auto-update=off` só onde o `calcite.properties` não o define, então um valor que você colocar lá permanece. As builds da 26.3 não têm atualização automática. Na imagem, `auto-update=apply` sozinho falha com "binary folder /opt/calcite isn't writable". Para deixar que ele se atualize, copie o programa para o volume uma vez e aponte os reinícios para ele:

```sh
docker exec calcite cp /opt/calcite/calcite /opt/calcite/libwasmtime.so /data/
```

Depois inicie o contêiner com `-e CALCITE_PROPERTY_RESTART_BINARY=/data/calcite -e CALCITE_PROPERTY_AUTO_UPDATE=apply`. Cada início do contêiner roda primeiro o programa da imagem. Quando há uma build mais nova, ele baixa o programa e o `libwasmtime.so` dela em `/data` e faz um reinício sem queda para ela. Os reinícios seguintes iniciam `/data/calcite`, então uma tag de imagem nova muda só o programa que inicia primeiro. Num painel, veja [Atualização automática num painel](#auto-update-on-a-panel).

### Limites de CPU {#cpu-limits}

O Calcite dimensiona seus pools de threads pelos processadores que pode usar: os do host, ou menos sob um limite de CPU do contêiner (`--cpus 4`, ou 400% num painel) ou CPU pinning (`--cpuset-cpus 0-3`). Um limite não inteiro é arredondado para cima: `--cpus 2.5` conta como 3. O limite é lido uma única vez ao iniciar, então mudar o limite de CPU de um contêiner em execução exige reiniciar o servidor para ter efeito. Com um limite de quatro CPUs, o Calcite usa 3 workers de geração, até 3 threads de leitura e 3 de salvamento de chunks por dimensão, e até 3 threads de codificação de pacotes no total (1 para lotes pequenos e até 2 para lotes maiores; sob limite de 1 ou 2 CPUs, 1 thread compartilhada). Ao iniciar, ele registra o que escolheu:

```
Threads para 4 processadores: por dimensão, 3 de geração de mundo e até 3 de leitura e 3 de salvamento de chunks; até 3 de codificação de pacotes; 4 para trabalho em paralelo
```

Sob um limite de CPU, os workers de geração esperam quando o contêiner está perto desse limite, o que deixa mais CPU para os ticks enquanto os jogadores chegam a terreno novo. Se o servidor dá conta, o terreno novo chega tão rápido quanto antes. Se não, chega mais devagar: com 20 jogadores em 4 CPUs, 12 deles voando, foi gerado cerca de um quarto a menos, e o servidor fez uns 17 ticks por segundo em vez de 13. Sem limite, os workers nunca esperam. Ao contrário dos pools, isso acompanha um limite que você mude com o servidor em execução.

Para dar prioridade ao terreno novo, defina `leave-cpu-for-ticks=false` em `calcite.properties`, ou `CALCITE_PROPERTY_LEAVE_CPU_FOR_TICKS=false`.

`chunk-workers` continua definindo os workers de geração, e as threads de leitura e salvamento o seguem até 10. Builds anteriores dimensionavam seus pools pelos processadores do host e não registram essa linha. Nelas, defina `chunk-workers` como um a menos que o limite de CPU: `CALCITE_PROPERTY_CHUNK_WORKERS=3` para 4 CPUs, ou `chunk-workers=3` no `calcite.properties` num painel.

Com três processadores ou mais, o servidor também divide entre várias threads a geração natural de mobs, os ticks aleatórios, a chuva e a neve se os jogadores estiverem longe uns dos outros, e registra `parallel-regions (regiões em paralelo): ativado`. Para decidir por conta própria, defina `parallel-regions` como `true` ou `false`, ou use `CALCITE_PROPERTY_PARALLEL_REGIONS`.

### Sua própria imagem {#your-own-image}

As imagens são baseadas no Debian 12 (glibc 2.36). Em outra imagem base, os tarballs das releases precisam de glibc 2.34 ou mais recente, libcurl e os certificados CA. [Primeiros passos](start.md#docker) tem um `Dockerfile` que instala isso.
