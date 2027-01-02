---
title: Como empacotar um plugin nativo
description: Criação, verificação e instalação de um arquivo .calcite a partir de uma biblioteca nativa do Calx e seu manifesto.
---

# Como empacotar um plugin nativo

Em uma pasta fora de `plugins/`, coloque o plugin Calx já compilado para Linux x86-64 (`libhello.so`) e o `plugin.toml` correspondente em UTF-8. O exemplo usa o manifesto a seguir. Mantenha o ID, a versão, a versão da API, as dependências e as capacidades do seu plugin.

```toml
id = "hello"
version = "1.0.0"
api_version = "1.0"
```

## Versões no diretório de plugins {#plugin-directory-versions}

Para publicar no diretório, use `version = "1.2.3"` em `plugin.toml`, não `version = "v1.2.3"`. O analisador do manifesto ignora o `v` inicial ao comparar versões, mas o esquema do diretório exige que `approval.version` comece com um dígito.

A aprovação exige uma correspondência exata entre os dados aprovados e o ID do plugin, o texto da versão no manifesto (incluindo o sufixo `+build`, se houver) e o SHA-256 do arquivo `.calcite`. Se o manifesto indicar `v1.2.3`, corrija a versão antes de empacotar. Se o arquivo já tiver sido aprovado, empacote-o novamente e solicite uma nova aprovação. Não remova o `v` apenas da entrada do diretório.

## Página no diretório {#directory-listing}

Uma versão para o diretório também precisa de uma tabela `[directory]` em `plugin.toml`. O carregador não lê essa tabela. O diretório monta a entrada pública da versão a partir dessa tabela e do restante do arquivo, nunca a partir do que for enviado junto com o upload. Ele adiciona você como criador, com o ID da sua conta do GitHub, seu nome de usuário e o nome do seu perfil na loja. A entrada mantém os nomes com que foi publicada. Se você mudar o seu, só as versões seguintes terão o novo, e um novo nome de usuário só depois que você entrar na loja de novo.

```toml
[directory]
summary = "Set homes and go back to them"
category = "utility"
tags = ["homes", "teleport"]
homepage = "https://example.org/homes"
source = "https://example.org/homes/src"
issues = "https://example.org/homes/issues"
license = "MIT"
notes = "Homes can have names."
description_file = "assets/description.md"
commands = ["/home set <name>", "/home <name>"]
trailer = "https://example.org/homes/trailer"

[[directory.compatibility]]
mc_version = "26.4.1"
protocol = 779
calcite_version = "0.1.0"
players = "no_client_install"
```

- `summary` (obrigatório): texto de no máximo 256 caracteres.
- `category` (obrigatório): um de `admin`, `chat`, `economy`, `gameplay`, `library`, `minigames`, `protection`, `utility`, `world` e `other`.
- `tags`: no máximo 5, cada uma com 1 a 24 caracteres entre `a` e `z`, `0` e `9` e `-`, sem repetição.
- `homepage`, `source`, `issues`: links `https://` de no máximo 256 bytes, para um nome de domínio como `example.org` com caminho opcional, sem porta, usuário, consulta ou fragmento.
- `license`: a licença da versão, como expressão de licença SPDX de no máximo 256 bytes, por exemplo `MIT` ou `Apache-2.0 OR MIT`. A licença original de um port continua em `license_or_permission`.
- `notes`: o que mudou nesta versão, no máximo 2000 caracteres. Pode ocupar várias linhas.
- `description_file`: um arquivo Markdown na pasta `assets/` do arquivo `.calcite`, como `assets/description.md`, que descreve o plugin na página dele no diretório. É UTF-8, tem no máximo 20000 caracteres e segue as mesmas regras de caracteres do restante do texto, exceto por tabulações e quebras de linha. O diretório o verifica no upload e o mostra ao lado da entrada, mas ele não faz parte da entrada assinada.
- `translations_file`: um arquivo JSON UTF-8 opcional em `assets/`, como `assets/translations.json`. O Studio pode exportá-lo junto da tabela da listagem. Use as chaves `en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de` ou `pl`, por exemplo `{"es":{"summary":"Guarda tus hogares"}}`. Cada idioma pode substituir `name`, `summary` e a descrição em Markdown (`description`) separadamente. Se um campo faltar em um idioma, aparece o texto padrão quando ele está no idioma de quem lê. Caso contrário, aparece o texto em inglês de `en` ou, na falta de `en`, o padrão. Um navegador com tradutor integrado, como o Chrome ou o Edge em um computador, pode traduzir resumos, descrições e notas da versão que não estejam no idioma de quem lê. A sua própria tradução sempre vem primeiro. O diretório valida e revisa as traduções com o pacote e as publica fora da entrada assinada.
- `commands`: como os comandos do plugin são usados, para a página dele no diretório: no máximo 16, sem repetir, cada um com no máximo 128 caracteres e começando com `/` e o nome do comando, como `/home set <name>`.
- `trailer`: um link `https://` para uma página com um vídeo do plugin, com caminho, com as mesmas regras de `homepage`. A página do diretório aponta para ele e não o reproduz. Como a descrição, `commands` e `trailer` não fazem parte da entrada assinada.
- `[[directory.compatibility]]` (pelo menos uma linha): uma versão do Minecraft e um protocolo que a versão suporta, e a versão do Calcite em que ela roda. Se `plugin.toml` fixa `mc_version` ou `protocol`, todas as linhas precisam coincidir. `players` é `no_client_install` ou uma tabela `[directory.compatibility.players]` que nomeia o mod que os jogadores instalam: `mod`, `mod_version`, `loader`, `loader_version` e uma tabela `dependencies` opcional com nomes de mods e versões. A entrada dá a cada linha as dependências obrigatórias de `[dependencies]`.

Um port de mod adiciona uma tabela `[directory.port]` com `upstream`, `project_page` (uma página `https://` com caminho, não um download `.jar` ou `.zip`), `authors`, `maintainers` e `license_or_permission`, e cada linha de um port informa `players`.

O texto da tabela e o `name` do manifesto não podem conter caracteres de controle, invisíveis ou que mudem a direção do texto. A tabela não informa publicador, status do port, via de envio, selo nem mídia: o diretório pega o publicador da conta que envia a versão e define o resto por conta própria.

## Criar e inspecionar o arquivo {#create-and-inspect-the-archive}

Coloque os arquivos em uma pasta `package/` nova, na mesma estrutura que terão no arquivo, e empacote-a com a opção `--pack-plugin` do binário do Calcite, que grava `package.calcite` ao lado da pasta e encerra. Se `mkdir` falhar, pare e escolha outra pasta nova.

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
path/to/calcite --pack-plugin package &&
unzip -Z1 package.calcite
```

A listagem deve conter apenas estes dois caminhos, sem o prefixo `package/`:

```text
plugin.toml
native/linux-x64.so
```

## Escolher a plataforma {#choose-the-target}

O Calcite procura o caminho exato para o sistema operacional e a CPU do servidor. Para incluir várias plataformas, copie a biblioteca compilada para cada uma para o caminho correspondente em `package/native/` antes de empacotar. Renomear a biblioteca não muda a plataforma de destino.

| OS | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## Forma e nomes aceitos {#accepted-form-and-names}

`--pack-plugin` empacota `plugin.toml`, `plugin.wasm`, `pack.mcmeta` e as pastas `native/`, `src/`, `data/` e `assets/`, ignorando nomes que começam com `.`, como `.gitkeep`, `.DS_Store` ou `.git/`. Ele para diante de um link ou outro arquivo especial que não tenha sido ignorado, de um arquivo em `native/` que não seja um `.so`, `.dll` ou `.dylib` diretamente nela e de um `plugin.toml` que não esteja em UTF-8. Não altere a pasta até o empacotamento terminar: um arquivo trocado por um link nesse meio-tempo pode ser empacotado como o arquivo para o qual o link aponta.

O Calcite só carrega um pacote se todos os caminhos nele seguirem estas regras:

- Cada parte entre `/` tem apenas letras ASCII, dígitos, `.`, `_` e `-`, e não começa nem termina com `.`.
- Nenhuma parte é um nome de dispositivo do Windows (`CON`, `PRN`, `AUX`, `NUL`, de `COM0` a `COM9`, de `LPT0` a `LPT9`), com ou sem extensão.
- Cada parte tem no máximo 100 bytes e cada caminho no máximo 200.
- Não há dois caminhos nem duas pastas que diferem apenas em maiúsculas e minúsculas, e nenhum arquivo tem o nome de uma pasta, sem diferenciar maiúsculas e minúsculas.

O diretório de plugins só aceita arquivos na forma que `--pack-plugin` grava. Ele recusa um arquivo criado com outra ferramenta zip, mesmo que contenha os mesmos arquivos. Lá, a `version` de `plugin.toml` pode ter no máximo 128 bytes. Ele aceita no máximo 8192 arquivos, 128 MiB (134217728 bytes) tanto empacotado quanto descompactado, e um `plugin.toml` e um `pack.mcmeta` de no máximo 16 KiB (16384 bytes) cada um. `--pack-plugin` empacota até 65534 arquivos, 128 MiB (134217728 bytes) por arquivo, um `plugin.toml` e um `pack.mcmeta` de no máximo 1 MiB (1048576 bytes) cada um e 512 MiB tanto empacotado quanto descompactado, e mostra um aviso para cada um desses limites do diretório que o pacote ultrapassar.

## Instalar e verificar a confiança {#install-and-check-trust}

Um plugin da loja é instalado com `/plugin install` ([Instalar plugins](../guide/installing-plugins.md)). Para testar um pacote seu, com o servidor parado, copie apenas `package.calcite` para `plugins/hello.calcite` na pasta do servidor. Não descompacte o arquivo. Para evitar duplicatas, deixe fora de `plugins/` as bibliotecas avulsas, as pastas de código-fonte e os pacotes antigos com o mesmo ID.

Inicie o servidor. Por padrão, um pacote fora da lista roda o `plugin.wasm`, se houver um, ou senão a biblioteca nativa dele. Com `require-trusted-plugins=true`, adicione o ID do manifesto a `trusted-plugins` para rodar a biblioteca nativa ou selecione o build WASM dele com `wasm-plugins`. `trusted-source-plugins` só autoriza builds locais com `--safe-only` a partir do código-fonte. Veja [calcite.properties](../guide/configuration.md#plugins).

O código nativo roda sem isolamento e pode ser executado assim que a biblioteca é aberta. Por padrão, um plugin recebe as capacidades que pede, exceto `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` e as listadas em `deny` em `plugins/capabilities.toml`. Com `require-trusted-plugins=true`, `trusted-plugins` concede todas as capacidades solicitadas, exceto `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player` e `protect_mining`. A lista confia no ID, não em um arquivo específico. Verifique qualquer binário nativo antes de instalá-lo, inclusive as substituições.

## Cargos dos jogadores {#player-ranks}

Plugins nativos e WASM podem usar `player_join` ou `tick_start` global. As alterações de chamadas bem-sucedidas entram em vigor na ordem das chamadas antes do tick. Use o identificador do evento ou de `server_players`. Só o último plugin que definiu cada valor pode removê-lo.

- Com `virtual`, `player_set_prefix(player, "[Mod] ")` decora o nome do remetente no chat assinado e na lista e mostra uma etiqueta separada acima do nome. Não altera o texto assinado nem as regras da equipe. Use `""` para remover. `player_set_suffix(player, " *")` faz o mesmo depois do nome e, na etiqueta, vem depois do prefixo.
- Com `world_write`, crie equipes persistentes com `team_create("blue")` e `team_format("blue", 9, "[B] ", "!")`. `player_set_team(player, "blue")` substitui a equipe anterior. Use `""` para sair e `team_remove("blue")` para excluir a equipe. Cores: 0 a 15 ou -1 para restaurar.
- Solicite `session_op` para `player_set_op_level`. `player_admin` não basta. Com `require-trusted-plugins=true`, um plugin chamado `ranks` também precisa de `grant = ["session_op"]` em `[plugins.ranks]` no arquivo `plugins/capabilities.toml`. `player_set_op_level(player, 0)` suspende as permissões de operador. Os níveis 1 a 4 permitem comandos que podem fazer alterações persistentes. `player_clear_op_level(player)`, a desconexão ou o descarregamento restauram o nível atual de `ops.json`. O nível temporário não é salvo.

## Publicar via MCP {#publish-through-mcp}

[API da loja de plugins](store-api.md) mostra como conectar um agente, publicar pelo GitHub Actions e consultar a loja.

Emita uma chave de criador em uma conta autenticada no diretório. Clientes HTTP enviam a chave como token Bearer para `POST /mcp`. Para stdio, compile o agente com `calx build src/directory/agent.calx -o build/directory-agent`. Informe a URL completa, o caminho absoluto da chave e o caminho absoluto de um diretório de pacotes dedicado e confiável. Use HTTPS, exceto em conexões de loopback local.

Crie um rascunho privado com `create_project` e consulte a revisão atual com `get_project` antes de editar ou enviar. Use `upload_release` com um arquivo em Base64 ou `upload_file` no stdio com apenas o nome de um arquivo `.calcite`. Um arquivo enviado via MCP pode ter no máximo 50 MiB (52428800 bytes). Se for maior, envie-o pelo Creator Studio. O rascunho não reserva o ID do plugin nem altera a ficha assinada.

Use `update_project` para editar o nome, o resumo, a descrição em Markdown, a categoria, as tags, os links e as traduções (`en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl`). Até que uma versão seja aprovada, você também pode mudar `kind` de `plugin` para `port` ou o contrário. `delete_project` exclui seu rascunho e retira os envios do projeto que estão em análise. Depois que uma versão é aprovada, ele exclui só o rascunho. `withdraw_release` retira um envio em análise pelo `sha256`, e você pode enviar o mesmo arquivo de novo. Os dados dele ficam como rascunho se você não tiver um e nenhuma versão estiver aprovada. No Creator Studio, faça o mesmo com **Retirar**, ao lado da versão, e, até que uma versão seja aprovada, com **Remover projeto**. `take_out_of_store` tira da loja uma versão publicada pelo `sha256`, ou o plugin inteiro sem ele, junto com os seus envios em análise. Se `confirm` não for `true`, nada muda e o resultado diz quais versões sairiam, quais plugins precisam delas e qual versão a loja passaria a oferecer. No Creator Studio, use **Tirar da loja**, ao lado da versão ou no topo do projeto. Os servidores que já o têm podem continuar usando. Não dá para desfazer nem usar o mesmo número de versão em outro arquivo, mas você pode publicar uma versão mais alta depois. O tipo e a categoria de uma versão vêm do arquivo, então, depois de mudá-los, envie um arquivo com o novo `plugin.toml`. Consulte o estado da revisão e os comentários com `list_releases`, `get_release` e `list_events`. Só um administrador da Loja pode aprovar ou publicar uma versão.

Após a aprovação da primeira versão, use `list_media` para consultar os hashes e o estado de revisão dos arquivos. Envie um ícone (`icon`), uma imagem de galeria (`gallery`) ou um trailer (`trailer`) com `upload_media`. Informe uma `url` HTTPS pública e direta (sem redirecionamentos) ou uma string `base64`. Imagens da galeria precisam de texto `alt`. Esses arquivos também passam por revisão, a menos que um administrador da loja tenha verificado sua conta: versões e arquivos de uma conta verificada são aprovados e publicados ao serem enviados. Pixel art enviada como PNG é ampliada por números inteiros, então continua nítida. Um novo ícone ou trailer substitui o anterior após a aprovação. Para trocar uma imagem da galeria, envie a nova e remova a anterior com `delete_media`. Se a galeria estiver cheia, remova uma imagem primeiro. Use `order_media` com os hashes para ordenar a galeria e `focus_media` para ajustar o recorte do banner.
