---
title: Testar um plugin
description: Confira os avisos e logs de um plugin e teste o comportamento nos dois ambientes de execução e na reprodução.
---

# Testar um plugin

Comece em [Seu primeiro plugin nativo em Calx](first-plugin.md). Use o diretório temporário e o programa `src/try_hello.calx` desse guia, não o diretório `plugins` de um servidor em execução.

Um gerador de mundo também pode ser [desenhado e conferido](../guide/maps.md#check-a-generator) sem um programa de teste.

## Conferir avisos e logs {#check-notices-and-logs}

Chame `PluginHost.start` com as configurações do plugin de teste. Colete os avisos logo após a inicialização e depois de cada chamada testada. Faça o teste falhar se houver `Notice.Refused` ou `Notice.Faulted`. Confira se `Notice.Loaded` informa o plugin e a versão esperados e se `Notice.Log` traz o ID e a mensagem esperados. No caso de `hello`, espere `0.1.0` e `Hello from Calx!`. Compare esses campos, não a linha formatada do console nem o horário. Encerre o host no fim.

Uma [instância live](live-instance.md#testing) precisa de um servidor com mundos, então teste-a com comandos em um servidor de testes.

## Gravar e reproduzir {#record-and-replay}

Para testar a reprodução, inicie o host com `PluginHost.before_packs_with_inputs` e um `Link` de gravação. Passe as mesmas entradas para um host novo com um `Link` de reprodução criado a partir da gravação. Confira novamente os resultados e avisos e verifique que a reprodução consumiu as decisões gravadas. Se o comportamento depender de um limite de tempo, injete um relógio em vez de esperar que a máquina fique lenta.

## Rodar o mesmo teste nos dois ambientes {#run-the-same-test-in-both-runtimes}

Na raiz do repositório do Calcite, rode o teste de reprodução do relógio. O executor compila os plugins de teste nativos e WASM separadamente e usa um processo filho para cada ambiente. Assim o Windows pode liberar a biblioteca nativa antes da limpeza.

Baixe primeiro o JAR do servidor vanilla na versão fixada.

```sh
calx oracle/fetch.calx
calx src/test/plugin_clock_replay.calx
```

Coloque `wasm-ld` no `PATH` e configure o Wasmtime como descrito em [Compilar um plugin WASM](wasm.md). Confira que o teste rodou nos dois ambientes: procure `native ok` e `wasm ok`, sem aviso de que o Wasmtime foi pulado. O teste em `src/test/plugin_clock_replay.calx` mostra como verificar qual plugin foi carregado, fazer as chamadas e comparar os resultados do relógio na gravação e na reprodução.
