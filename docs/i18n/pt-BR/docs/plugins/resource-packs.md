---
title: Pacotes de recursos
description: Publique pacotes de recursos a partir de um plugin e dê a cada jogador o endereço para baixá-los.
---

# Pacotes de recursos

Um plugin pode publicar pacotes de recursos com o servidor em execução. Os jogadores baixam pela mesma porta em que jogam, então nem o plugin nem o dono do servidor precisam de um servidor web. Verifique `has_feature(FEATURE_RESOURCE_PACKS)` antes de contar com isso.

Este plugin publica uma pasta quando o servidor inicia e diz ao jogador onde baixá-la:

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_WARN, RegionCtx}
import calcite.attrs.{command, io, on, plugin}
import calcite.kit.{Event, IoResult, PackSource, Source, Text, log, publish_pack}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    started: Started
    published: Published
    textures: Textures
}

@on("server_started")
pub fn started(ctx: GlobalCtx, _e: Event) ! AbiError {
    _ = try publish_pack(ctx, String("lobby"), PackSource.Folder(String("textures")), Published.callback())
}

@io
pub fn published(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if not r.ok { try log(ctx, LOG_LEVEL_WARN, "{r.pack_name}: {r.error}") }
}

@command("textures")
pub fn textures(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can download the pack.")
    let url = try ctx.resource_pack_url(try ctx.player_connection(p), String("lobby"))
    return Text.plain("Download: {url}")
}
```

Coloque o pacote em `plugins/lobby/files/textures/`, com `pack.mcmeta` diretamente nessa pasta. O exemplo precisa das capacidades `commands` e `events`. Publicar não precisa de nenhuma.

O [exemplo Pack links](../../../../../plugins/samples/packlink/packlink.calx) publica vários pacotes e mostra cada um como um link em que o jogador pode clicar.

## Publicação {#publishing}

`kit.publish_pack(ctx, name, source, callback)` envolve `resource_pack_publish`. Funciona em callbacks globais e regionais. A origem é uma destas:

| Origem | O pacote é |
| --- | --- |
| `PackSource.File(path)` | Um zip pronto em `plugins/<id>/files/`, servido como está |
| `PackSource.Folder(path)` | Uma pasta no mesmo lugar, que o Calcite compacta. Arquivos e pastas cujo nome começa com ponto ficam de fora |
| `PackSource.Zip(bytes)` | Um zip pronto que o plugin tem na memória |
| `PackSource.Files(files)` | Arquivos que o plugin tem na memória, cada um com seu caminho no pacote e seus bytes, que o Calcite compacta |
| `PackSource.Bundle(path)` | Um zip pronto que vem com o plugin: `PackSource.Bundle(String("lobby.zip"))` é `assets/lobby.zip` no arquivo `.calcite` dele. Coloque-o direto em `assets/`: o que está em uma pasta lá dentro é oferecido a todos os jogadores. Precisa do Calcite 1.2 |

O trabalho é feito fora do tick, e o callback de [`@io`](async-io.md) roda quando o pacote está no ar. Então `r.pack` tem o SHA-1, o tamanho e o caminho em que o endereço termina. Se falhou, `r.ok` é false e `r.error` diz por quê. `r.pack_name` é o nome do pacote nos dois casos.

- O nome é do próprio plugin: de 1 a 64 caracteres entre `a` e `z`, `0` e `9`, `_`, `-` e `.`. Dois plugins podem usar o mesmo nome.
- Publicar um nome de novo substitui o pacote quando o novo está pronto. Se o novo falhar, o antigo continua no ar.
- Um pacote pode ter 250 MiB (128 MiB se vier do `assets/` do próprio plugin). Um plugin pode ter 128 pacotes, 1 GiB no total.
- O navegador salva o pacote como `<name>.zip`. Informe `file_name` para escolher outro nome.
- Os pacotes continuam no ar ao recarregar o plugin e em um reinício sem queda. Depois de uma inicialização comum, publique-os de novo.

O Calcite serve uma cópia própria, então o plugin pode mudar ou apagar seus arquivos depois. As cópias ficam em `cache/plugins/packs/`. Cada uma é apagada quando o pacote é substituído ou retirado, ou quando o plugin é descarregado, e todas quando o servidor para. Remover um plugin não deixa nenhuma para trás.

`kit.packs(ctx)` lista o que o plugin tem no ar (`resource_pack_list`). `ctx.resource_pack_withdraw(name)` retira um pacote, e um nome vazio retira todos. Um download que já começou termina. Os jogadores que carregaram o pacote ficam com ele.

## O endereço {#the-address}

`ctx.resource_pack_url(connection, name)` dá o endereço para um jogador, como `http://play.example.org:25565/<sha1>.zip`. Ele tem o host e a porta que o jogador digitou para entrar, já que se sabe que eles chegam ao servidor. Peça de novo para cada jogador e não guarde o endereço. Funciona em callbacks regionais, globais e de rede, e na chamada `frame` de um [tradutor](raw-packets.md#protocol-translation-and-connection-state).

Se o dono do servidor configurou `plugin-resource-pack-url`, todos os endereços começam com ela.

| Erro | Motivo |
| --- | --- |
| `not_found` | O plugin não tem pacote com esse nome, ou ele ainda não está no ar |
| `denied` | Não dá para saber o endereço, porque o servidor está atrás do encaminhamento do Velocity ou o cliente enviou um host que não é um nome comum nem um endereço IP. O dono precisa configurar `plugin-resource-pack-url` |

O endereço contém o SHA-1 do pacote, então um pacote alterado ganha um endereço novo e um cliente nunca confunde uma cópia antiga com a nova. Uma requisição com o cabeçalho HTTP `Range` recebe essa parte do pacote. O endereço não é secreto. Quem o tiver pode baixar o pacote, então não inclua nada que os jogadores não devam ver.

O Calcite não oferece um pacote publicado a ninguém. O plugin decide quem recebe o endereço e como.

## Um pacote para todos os jogadores {#a-pack-for-every-player}

Se todos os jogadores devem ter o pacote, o plugin não precisa de código para isso. Coloque os arquivos na pasta `assets/` do plugin, dentro de uma pasta para o namespace deles, como em qualquer pacote de recursos, por exemplo `assets/lobby/textures/item/wand.png`. Deixe de fora o `pack.mcmeta`. O Calcite combina as pastas `assets/` de todos os plugins em um só pacote e o oferece a cada jogador que entra, que pode recusá-lo. Os arquivos que ficam diretamente em `assets/`, e os que `description_file` e `translations_file` indicam para o [diretório](packaging.md), não fazem parte dele.

O dono do servidor pode desativar esse pacote ou servir os pacotes de outro endereço: veja [Pacotes de recursos de plugins](../guide/configuration.md#plugin-resource-packs).

Referência: [pacotes de recursos](api/resource_pack.md).
