---
title: Leitura assíncrona de arquivos
description: Como solicitar uma leitura e reproduzir o resultado no host de plugins.
---

# Leitura assíncrona de arquivos

No início de cada tick do jogo, o servidor coleta as operações concluídas e chama `@io` na ordem dos identificadores, antes de `tick_start`. Ative `record-inputs` para reproduzir os resultados no replay.

O callback regional acompanha a sessão do jogador que iniciou a solicitação. Se o jogador se desconectar, o callback ainda recebe o resultado, mas perde o acesso local aos jogadores da região.

Solicite a permissão `files` (`CAP_FILES`) exigida pela ABI com `capabilities = ["files"]` em `plugin.toml`. Escreva `hello` em `plugins/notes/files/note.txt`. Os caminhos são relativos a `plugins/<id>/files/`. A leitura não envia dados, por isso o exemplo passa `[]`.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN}
import calcite.attrs.{every, io, plugin}
import calcite.kit
import calcite.kit.{FileOp, IoResult}

@plugin(id: "notes", name: "Notes", version: "0.1.0")
pub struct Notes {
    refresh: Refresh
    loaded: Loaded
}

@every(ticks: 1200)
pub fn refresh(ctx: GlobalCtx) ! AbiError {
    _ = try kit.file(ctx, FileOp.Read, String("note.txt"), [], Loaded.callback())
}

@io
pub fn loaded(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if r.ok {
        try kit.log(ctx, LOG_LEVEL_INFO, "Read {r.data.len()} bytes")
    } else {
        try kit.log(ctx, LOG_LEVEL_WARN, String("Read failed"))
    }
}
```

## Solicitação e resultado {#submission-and-completion}

`refresh` solicita uma leitura a cada 1.200 ticks. Se faltar a permissão ou o caminho for inválido (por exemplo, `../note.txt`), `try` propaga um `AbiError` imediatamente. Se o host recusar a solicitação, não haverá callback.

Quando o host aceita a solicitação, você recebe um `AsyncOp`, não os bytes. `@io` gera `Loaded.callback()` a partir de `loaded`. Inclua os dois componentes em `Notes`. Aqui, as duas funções usam `GlobalCtx`. Para uma solicitação regional, use `RegionCtx` no callback. Solicitações regionais ficam na fila até a barreira de sincronização.

Uma thread separada da thread do tick lê o arquivo. Ao concluir a leitura, verifique `r.ok` antes de usar `r.data`. Se o arquivo não existir ou tiver mais de 16 MiB, `r.ok == false` e `r.error` indica o motivo. A leitura de um arquivo vazio pode dar certo.

Para cancelar, guarde o identificador e chame `try kit.cancel_io(ctx, op)` no mesmo plugin. Quando o cancelamento entra em vigor, o host descarta os resultados que chegam depois. Isso não desfaz o trabalho já realizado. O identificador da leitura concluída expira na próxima coleta de resultados.

## Gravação e replay {#recording-and-replay}

Enquanto houver operações em andamento, o `Link` em modo de gravação salva um lote `PLUGIN_IO` a cada coleta (`ServiceHost.cut`), mesmo que esteja vazio. As entradas seguem a ordem dos identificadores e contêm o identificador da operação, o resultado codificado e um indicador de fim. O replay associa as mesmas operações pelo identificador e devolve cada lote na mesma coleta sem reler o arquivo.

Mantenha as gravações em sigilo. Elas podem conter o arquivo inteiro e mensagens de erro, mesmo que o plugin registre apenas a contagem de bytes no log.
