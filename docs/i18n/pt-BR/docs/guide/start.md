---
title: Primeiros passos
description: Instale uma nightly ou uma versão estável, ou compile do código-fonte, inicie um servidor e entre com o Minecraft.
---

# Primeiros passos

Instale uma [nightly ou uma versão estável](#nightlies-and-stable-releases), ou compile o Calcite a partir do código-fonte, o que é um único comando depois de instalar o Calx.

## Instalar com um comando {#install-it-with-one-command}

No Windows, abra o PowerShell pelo menu Iniciar e cole:

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

No Linux, em um terminal:

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

Isso instala a nightly mais recente. Para a última versão estável, acrescente `-Release` no Windows ou `--release` no Linux:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Release
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --release
```

Uma versão estável é para você se prefere uma build que há algum tempo só recebe correções a ter as últimas novidades. [Nightlies e versões estáveis](#nightlies-and-stable-releases) explica como trocar depois.

O instalador baixa a build para o seu processador, confere o SHA-256 e pergunta a pasta, se você quer nightlies ou versões estáveis, o nome do servidor, o seu nome no Minecraft, quem pode entrar e se você aceita o EULA do Minecraft. Enter mantém a resposta sugerida, e quem quiser mudar mais coisas também escolhe o modo de jogo, a dificuldade, o tipo de mundo, a seed, o limite de jogadores, a distância de visão e a porta. Se outro servidor já usa a porta 25565, ele sugere a próxima livre. No final, ele mostra o endereço para entrar, ou diz por que o servidor não conseguiu iniciar. A barra na parte de baixo da janela do servidor vem de [`console-dashboard`](console.md#the-dashboard). [Servidor de Minecraft para jogar com amigos](friends.md) explica como os outros chegam até ele. As perguntas são em inglês.

- No Windows, o servidor fica em `calcite`, na sua pasta de usuário, com um atalho na área de trabalho e no menu Iniciar. Não precisa de direitos de administrador.
- No Linux, fica em `~/calcite`, e pode rodar em segundo plano com o systemd e iniciar junto com a máquina. O `~/calcite/manage` inicia e para o servidor, acompanha o log e executa comandos do console. Como root, o servidor ganha um usuário próprio, `calcite`, e um serviço do sistema com os arquivos em `/opt/calcite`, e o comando é `sudo /usr/local/bin/calcite`.

Rode o mesmo comando de novo para atualizar o programa. No Windows, pare o servidor antes. Seu mundo, as configurações, as listas de jogadores e os plugins nunca são substituídos. Ou digite `update` no console do servidor. Se você aceitar as atualizações automáticas, as novas builds para a mesma versão do Minecraft são instaladas quando ninguém está online. Uma versão nova do Minecraft nunca é instalada sozinha, porque plugins e pacotes de dados podem não funcionar com ela: para mudar, use `upgrade` ([Atualizações e upgrades](configuration.md#updates-and-upgrades)).

Para configurar sem perguntas, ou com qualquer opção do `server.properties`, passe parâmetros. `-AcceptEula` e `--accept-eula` significam que você aceita o [EULA do Minecraft](https://aka.ms/MinecraftEULA). O `--help` no Linux, ou o começo [do script do Windows](https://calcitemc.com/install.ps1), lista todos:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Yes -AcceptEula -Dir D:\server -Set max-players=8,gamemode=creative
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --yes --accept-eula --dir ~/server --set max-players=8 --set gamemode=creative
```

Para desinstalar, rode `~/calcite/manage uninstall` no Linux, ou `sudo /usr/local/bin/calcite uninstall` se você instalou como root. No Windows, pare o servidor e abra o `uninstall.cmd` na pasta dele, ou rode isto, com `-Dir` e a pasta se você escolheu outra:

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Uninstall
```

Depois, os dois perguntam se você também quer apagar o mundo, as configurações e os plugins, e só apagam se você digitar `delete`.

## Nightlies e versões estáveis {#nightlies-and-stable-releases}

- **Uma nightly** é compilada toda noite a partir do commit mais recente da `main` cujos testes passaram, então tem as últimas novidades e correções. O nome dela leva a data, como `nightly-2026-12-24`, e ela é mantida por 30 dias.
- **Uma versão estável** tem um número, como Calcite 1.0.0. As que começam com os mesmos dois números, como a 1.0.1, só acrescentam correções a ela.

Uma nova versão estável sai aos sábados. Ela é separada da `main` uma semana antes e, nessa semana, só recebe correções. Uma versão como a 1.0.1 sai no meio do caminho apenas por causa de um travamento, perda de dados ou falha de segurança, e só para a versão estável mais recente.

Uma versão nova do Minecraft ganha primeiro uma nightly, em geral em poucas horas. A versão estável vem alguns dias depois, em qualquer dia da semana: quando o Calcite corresponde à nova versão, os mundos antigos são atualizados sem problemas e as pessoas já usaram a nightly por dois ou três dias sem travamentos nem mundos perdidos. A última versão estável para o Minecraft anterior continua disponível para download, mas não recebe mais atualizações.

Em uma nightly, o `update` e as atualizações automáticas instalam nightlies mais novas; em uma versão estável, versões estáveis mais novas. Para passar um servidor das nightlies para as versões estáveis, faça backup do mundo e digite isto no console, ou no jogo como operador de nível 4:

```text
update channel release
update
```

`update channel nightly` volta para as nightlies, e `update channel` diz quais o servidor acompanha. A troca sozinha não instala nada: quem instala é o `update`. A configuração é `update-channel`, no `calcite.properties` ([Atualizações e upgrades](configuration.md#updates-and-upgrades)).

- Uma nightly anterior à 1.0 ainda não conhece as versões estáveis. Digite `update` antes, para pegar uma nightly mais nova.
- Uma nightly costuma ter mudanças que ainda não estão em nenhuma versão estável. Nesse caso, o `update` avisa e não instala nada, e o servidor recebe a primeira versão estável que tiver todas elas.
- `update --force` instala a última versão estável mesmo assim. Essa build é mais antiga que a nightly e pode não ler tudo o que a nightly salvou. O servidor avisa quando o mundo foi aberto pela última vez com uma build mais nova.

Para escolher uma build específica, use `update 1.0.0` ou `update nightly-2026-12-24`. No instalador, é `--build 1.0.0` e `-Build 1.0.0`. No Docker e nos painéis de hospedagem, a escolha é feita com [tags](docker.md#tags) e [variáveis](docker.md#pterodactyl-and-pelican).

## Baixar uma build nightly {#download-a-nightly}

Toda noite, o commit mais recente da `main` cujos testes passaram é compilado para Windows, Linux e macOS (x86-64 e ARM64) como uma pré-release datada (`nightly-YYYY-MM-DD`, mantida por 30 dias), com um changelog automático. [calcitemc.com/download](https://calcitemc.com/download) tem as nightlies recentes e as versões estáveis, e o [GitHub Releases](https://github.com/ellipog/calcite/releases) guarda o commit, o changelog e os checksums de cada build. Os links da última build nightly não mudam de uma noite para a outra:

- [Windows (x86-64)](https://calcitemc.com/download/archive/calcite-windows-x64.zip)
- [Windows (ARM64)](https://calcitemc.com/download/archive/calcite-windows-arm64.zip)
- [Linux (x86-64)](https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz)
- [Linux (ARM64)](https://calcitemc.com/download/archive/calcite-linux-arm64.tar.gz)
- [macOS (Apple Silicon)](https://calcitemc.com/download/archive/calcite-macos-arm64.tar.gz)

A última versão estável fica em `release/`, como em <https://calcitemc.com/download/archive/release/calcite-linux-x64.tar.gz>, e uma build específica fica sob a tag dela, como em <https://calcitemc.com/download/archive/v1.0.0/calcite-linux-x64.tar.gz>. Os arquivos têm os mesmos nomes.

As builds x86-64 acima precisam de um processador com AVX2 (x86-64-v3: Intel Haswell de 2013, AMD Excavator de 2015 e mais novos). Em um processador mais antigo, como um notebook Ivy Bridge, elas param na hora com uma instrução ilegal (illegal instruction). Nesse caso, use a build Legacy x86-64-v2:

- [Windows (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-windows-x64-v2.zip)
- [Linux (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-linux-x64-v2.tar.gz)

No Linux, `grep -c avx2 /proc/cpuinfo` mostra `0` em um processador sem AVX2. O `update` e o `upgrade` de um servidor Legacy instalam só builds Legacy.

Faça backup do mundo antes de abri-lo com uma build nova. Cada arquivo se descompacta em uma pasta, `calcite`, com o servidor, a biblioteca Wasmtime em que os plugins WASM rodam (`libwasmtime.so`, `wasmtime.dll` ou `libwasmtime.dylib`), o `LICENSE`, o `NOTICE`, o `THIRD_PARTY.txt` e um readme curto e, no Windows, o `start.cmd`. Mantenha a biblioteca Wasmtime ao lado do servidor. As builds da 26.3 não rodam plugins WASM e vêm sem ela. Inicie o servidor nessa pasta, ou copie-o para a pasta onde você quer os arquivos do servidor, e siga para [Iniciar](#start-it).

A página de download também pode [configurar o servidor antes](/pt/download#setup). Escolha um preset, como survival com amigos ou um mundo superplano no criativo, mude o que quiser, liste os jogadores que podem entrar, e o arquivo já vem com `server.properties`, `whitelist.json`, `ops.json`, `calcite.properties` e um `server-icon.png`, descompactando em uma pasta com o nome do servidor. Tudo é montado no seu navegador.

No Linux, a build precisa de:

- uma glibc no mínimo tão recente quanto a que as notas da versão indicam;
- libcurl (`libcurl.so.4`) e os certificados CA do sistema. O Calcite faz as requisições HTTPS pela libcurl: o download dos dados do vanilla no primeiro início e os servidores de sessão da Mojang no modo online. Sem ela, o primeiro início falha com "there's no HTTP client on this system for the request; on Linux, install libcurl".

| Sistema | Instalação |
| --- | --- |
| Ubuntu 24.04 ou posterior, Debian 13 | `apt install libcurl4t64 ca-certificates` |
| Ubuntu 22.04, Debian 12 | `apt install libcurl4 ca-certificates` |
| Fedora, RHEL, Rocky, Alma | `dnf install libcurl ca-certificates` |
| Arch | `pacman -S curl ca-certificates` |

Instalações desktop e a maioria das imagens de servidor já vêm com os dois. Imagens mínimas de contêiner, como `ubuntu` e `debian`, não: veja [Docker](#docker).

No macOS (Apple Silicon), a build tem assinatura ad hoc. Se você baixou o arquivo pelo navegador, remova o atributo de quarentena dele antes de iniciar:

```sh
xattr -dr com.apple.quarantine calcite
```

## O que você precisa para compilar {#what-you-need-to-build-it}

- Windows ou Linux (x86-64 ou ARM64), ou macOS em Apple Silicon.
- [Calx](https://calxlang.com), com clang e lld do LLVM 18 ou posterior (o instalador do Calx traz os dele; no macOS ele também usa as Command Line Tools da Apple). [Instalar o Calx](https://calxlang.com/guide/install/) explica como obtê-los.
- Git.
- Minecraft: Java Edition, para entrar no servidor.

## Instalar o Calx {#install-calx}

No Windows, no PowerShell:

```powershell
irm https://calxlang.com/install.ps1 | iex
```

No Linux ou macOS:

```sh
curl -fsSL https://calxlang.com/install.sh | sh
```

## Compilar o Calcite {#build-calcite}

```sh
git clone https://github.com/ellipog/calcite
cd calcite
calx build --release src/calcite.calx -o server/calcite
```

No Windows, use o nome `server/calcite.exe`. A build release é a que você deve rodar: uma build de debug é muitas vezes mais lenta.

Para ver o que a build está fazendo, adicione `--verbose`, que mostra os comandos do clang e do linker, ou `--timings`, que mostra quanto tempo cada etapa levou.

## Iniciar {#start-it}

O Calcite lê e escreve seus arquivos na pasta em que é iniciado, como o vanilla:

```sh
cd server
./calcite
```

No Windows, execute o `.\start.cmd` do arquivo compactado em vez de `calcite.exe`. Mantenha os dois arquivos juntos para que o script possa restaurar o executável após uma atualização interrompida. Se o serviço ou painel exigir um executável, rode o script com `cmd.exe /c`. Em uma instalação existente, copie o script de um arquivo mais recente para Windows, pois o atualizador do servidor não o instala.

Em um servidor novo, o `start.cmd` primeiro faz as perguntas do instalador, incluindo a do EULA, e depois inicia o servidor. Com argumentos, ou sem teclado, como em um serviço ou painel, ele não pergunta nada. Aberto com dois cliques, a janela continua por um minuto depois que o servidor para, para você ler o motivo.

Iniciado de outra forma, na primeira vez, ele escreve o `server.properties` com todas as configurações que o vanilla tem, no valor padrão do vanilla, exceto `white-list`, que vem desligada, e o `eula.txt`, e para, como o vanilla. Para aceitar o [EULA do Minecraft](https://aka.ms/MinecraftEULA), coloque `eula=true` no `eula.txt` e inicie de novo. Então ele:

- escreve `calcite.properties` com as configurações do próprio Calcite ([Configuração](configuration.md));
- lê os dados do vanilla do jar do cliente do Minecraft: do jogo, se o launcher da Mojang, o Prism Launcher ou o Modrinth App o tiver instalado, ou, senão, baixando da Mojang só os 5.6 MB do jar que guardam esses dados, conferidos com o hash fixo e mantidos em `cache/`;
- escreve `banned-players.json`, `banned-ips.json`, `ops.json` e `whitelist.json`, todos vazios;
- cria o mundo em `world/`, ou na pasta indicada em `level-name`, a partir de `level-seed` e `level-type`.

Quando fica pronto, o terminal mostra o cartão do servidor, aqui em um início posterior:

```text
   calcite   Minecraft 26.4.1 · pronto em 4.8 ms

  ›  Endereço   localhost:25565
  ›  Contas     verificadas com a Mojang
  ›  Mundo      Default, 10 chunks de visão, 10 simulados
  ›  Jogadores  até 20
```

Um arquivo ou um pipe, que é como os painéis rodam um servidor, recebe no lugar as linhas exatas do vanilla ([O console](console.md)). O primeiro início cria o cache de boot, `cache/boot.bin`, o que leva cerca de um décimo de segundo a mais, ou meio segundo com o download. Os inícios seguintes o leem e passam a escutar em menos de um décimo de segundo.

## Deixar os jogadores entrarem {#let-players-in}

A whitelist vem desligada por padrão (`white-list=false`), então qualquer um pode entrar de cara. Para limitar o servidor a jogadores específicos:

- rode `whitelist on` e `whitelist add <name>` no console do servidor (e `op <name>` para dar op a alguém);
- liste os jogadores ao [configurar na página de download](/pt/download#setup), que consulta cada nome na Mojang e escreve o `whitelist.json`, e o `ops.json` para quem você marcar como op; ou
- defina `white-list=true` no `server.properties` e adicione cada jogador ao `whitelist.json`, no formato que o vanilla escreve:

  ```json
  [{ "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5", "name": "Notch" }]
  ```

Os comandos do console salvam as listas na hora; se você editar o `whitelist.json` à mão, rode `whitelist reload` ou reinicie o servidor. Os operadores entram no `ops.json` da mesma forma, com um `level`; o `pregen` exige nível 4, ou o console.

[Servidor de Minecraft para jogar com amigos](friends.md) trata dos outros computadores de casa e dos amigos pela internet.

## Entrar {#join}

No Minecraft, abra Multijogador, Adicionar servidor e informe `localhost` ou, a partir de outra máquina, o endereço da máquina do servidor. O Calcite escuta na 25565, a menos que `server-port` diga outra.

Para parar o servidor, digite `stop` no console dele ou pressione Ctrl+C. SIGTERM, que `docker stop`, `systemctl stop` e `kill` enviam, SIGINT e SIGHUP também o param: ele salva o mundo e os jogadores e sai com status 0. Outro sinal enquanto ele está parando não muda nada, então os saves sempre terminam.

## Docker {#docker}

O Calcite tem uma imagem própria, `ghcr.io/ellipog/calcite`, e eggs para o Pterodactyl e o Pelican: veja [Servidor de Minecraft no Docker](docker.md) e [Egg para Pterodactyl e Pelican](pterodactyl.md). Para montar sua própria imagem sobre outra base:

Uma imagem mínima precisa de libcurl e dos certificados CA adicionados. Este `Dockerfile` roda a nightly mais recente com os arquivos em `/data`, ou a última versão estável se você puser `release/` antes do nome do arquivo, escolhendo `calcite-linux-x64.tar.gz` ou `calcite-linux-arm64.tar.gz` a partir do `TARGETARCH` do Docker, para que o mesmo arquivo funcione tanto em x86-64 quanto em ARM64:

```dockerfile
FROM ubuntu:26.04
ARG TARGETARCH
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl libcurl4t64 \
 && rm -rf /var/lib/apt/lists/* \
 && arch=$([ "$TARGETARCH" = "arm64" ] && echo arm64 || echo x64) \
 && curl -fsSL "https://calcitemc.com/download/archive/calcite-linux-$arch.tar.gz" \
    | tar -xz -C /opt
WORKDIR /data
EXPOSE 25565
CMD ["/opt/calcite/calcite"]
```

```sh
docker build -t calcite .
docker run -d --name calcite -p 25565:25565 -v "$PWD/data:/data" --stop-timeout 60 calcite
```

O primeiro início para no EULA, como em qualquer sistema: defina `eula=true` em `data/eula.txt` e inicie o contêiner de novo. O `docker stop` envia SIGTERM e espera 10 segundos por padrão antes de matar o servidor. Um mundo grande pode levar mais que isso para salvar, então `--stop-timeout` dá um minuto a ele.

## Próximos passos {#next}

- [Configuração](configuration.md): o que você pode definir e como.
- [Como pré-gerar chunks](../pregen.md): gere os chunks de um mundo antes que alguém passe por lá.
- [Atrás de um proxy](proxies.md): rode o servidor atrás do Velocity.
- [Migrar do vanilla ou do Paper](vanilla.md): traga um mundo que você já tem.
- [Servidor de Minecraft no Docker](docker.md): a imagem, o Docker Compose e as configurações.
- [Egg para Pterodactyl e Pelican](pterodactyl.md): rode o servidor em um painel de hospedagem.
