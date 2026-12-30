---
title: Recarregar ao vivo
description: Colocar a nova versão de um plugin em um servidor rodando com /plugin reload, o que ela mantém e quando o servidor recusa.
---

# Recarregar ao vivo

`/plugin reload <id>` coloca a nova versão de um plugin em execução, como o arquivo dele em `plugins/` está agora, no lugar da versão que está rodando, com os jogadores online. `/plugin reload <id> --cascade` recarrega depois dele os plugins que dependem dele, como [serviços](#services) explica. `/plugin reload all` faz isso com todo plugin em execução, na ordem de carregamento. Donos do servidor (nível de permissão 4) e o console podem executá-lo.

O comando também inicia de novo um plugin [desativado por suas falhas](capabilities-and-budgets.md#faults), a partir do arquivo como está agora. Ele fica como após uma reinicialização: as falhas são contadas do zero, e os comandos, nós de permissão, tarefas, barras de chefe e menus abertos de antes não existem mais. Os registros salvos continuam. Os handles antigos dos serviços dele dão `stale_handle`, então um plugin que os chama precisa procurá-los de novo. O `/plugin reload` do console não dispara `command_preprocess` para o plugin que ele nomeia, para que um plugin quebrado não conte isso como outra falha.

## O que acontece {#what-happens}

1. O comando responde na hora. A nova versão é preparada fora do tick: o host encontra o arquivo do plugin pelo ID, verifica-o e decide as capacidades dele como uma inicialização faz, e extrai, compila ou copia a biblioteca nativa dele, ou compila o módulo WASM dele.
2. No fim de um tick, a [instância live](live-instance.md#the-life-of-an-instance) da versão antiga, se houver uma, recebe `save` e `stop`. Depois roda o `on_unload` dela, e então o `on_load` da nova. Em um plugin com `follows = "paper"` e `whole_world`, o `on_unload` vem antes de tudo isso, com os mundos e jogadores do servidor emprestados a ele. O que ele faz ali fica pronto antes de a nova versão carregar.
3. Se der certo, a nova versão assume o lugar da antiga na ordem de carregamento. A função `@on_reload` dela roda com a versão que ela substituiu, e os jogadores recebem a nova árvore de comandos.
4. Os operadores são avisados de que ele foi recarregado, de qual versão para qual e quanto tempo a troca levou, ou de por que não foi.

Se a nova versão não ficar pronta, ou se o `on_load` dela falhar ou der falha grave, a versão antiga continua como estava: os comandos, nós de permissão, tarefas, eventos, reivindicações de mobs e a configuração dela são devolvidos, e o que a nova versão guardou ou enviou, e os números aleatórios que ela sorteou, são descartados. A essa altura o `on_unload` dela já rodou, e ela não é carregada de novo, como quando um reinício a quente falha. A instância live dela recebe `start` de novo.

## O que a nova versão mantém {#what-the-new-version-keeps}

| Mantido | Não mantido |
| --- | --- |
| Registros salvos e de sessão. Um registro guardado com uma `version` mais antiga passa por `@migrate` ao ser lido. | Comandos e nós de permissão. A nova versão registra os seus no `on_load`. |
| Mensagens esperando por ele. | Tarefas agendadas. A nova versão agenda as suas. |
| Seus fluxos aleatórios. | A E/S assíncrona que a versão antiga iniciou, que é cancelada como um descarregamento a cancela. |
| Seu lugar na ordem de carregamento, e os tipos de mob que ele reivindica de novo no `on_load`. | Os eventos que ele assinou. A nova versão assina no `on_load`. |
| As metas que ele adiciona de novo no `on_load` como a versão antiga as adicionou, com a mesma prioridade e os mesmos controles e na mesma ordem. Elas mantêm o lugar nos mobs, rodando ou não, e a nova versão responde às chamadas delas. | Mudanças de metas e de caminhos. A nova versão faz as suas no `on_load`. Uma meta que ela não adiciona mais, ou adiciona de outro jeito, é tirada dos mobs no próximo tick sem uma chamada de `stop`, e um malus ou tipo de caminho que ela não define mais volta ao do vanilla no próximo tick. |
| Os handles que outros plugins têm dos serviços que ele exporta de novo, numa versão que eles pediram. | As próprias buscas dele por serviços de outros plugins. A nova versão os busca de novo. |
| | A memória da [instância live](live-instance.md#the-life-of-an-instance) dele, que é avisada antes para salvar. |
| | Os objetos virtuais dele. São removidos de todo jogador assim que a nova versão carrega. |

A configuração é lida de novo antes do `on_load` da nova versão, então `Config.get` devolve o que o arquivo tem agora. Os valores padrão que a nova versão grava nele são salvos quando ela assume, então uma versão recusada depois do `on_load` dela deixa o arquivo como estava.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on_reload}
import calcite.kit.{log}

@on_reload
pub fn reloaded(ctx: GlobalCtx, previous: String) ! AbiError {
    try log(ctx, LOG_LEVEL_INFO, "replaced {previous}")
}
```

A struct da função, com o nome dela em `CamelCase` (`Reloaded` aqui), vai na struct `@plugin` com as outras partes do plugin.

## Serviços {#services}

Um plugin que exporta [serviços](services.md) é recarregado com os plugins que o chamam rodando. O host guarda o requisito de versão com que cada plugin buscou um serviço. Para um plugin que busca um serviço com mais de 16 requisitos diferentes, só vale a versão exata que ele encontrou. Um serviço que a nova versão exporta de novo com o mesmo nome, numa versão que atende ao requisito de cada plugin que o chama, mantém o handle: quem o chama continua chamando com o handle que tem, e as chamadas chegam à versão antiga até a troca e à nova a partir do tick seguinte.

Uma nova versão que não exporta um serviço de novo, ou o exporta numa versão que o requisito de quem chama não aceita, quebra esse plugin: o handle dele ficaria obsoleto e as chamadas dele receberiam `stale_handle`. O recarregamento é recusado, e a recusa nomeia quem chama e o serviço, a menos que quem chama seja recarregado depois no mesmo recarregamento, para que a nova versão dele busque o serviço de novo no `on_load`. Não conta quem chama se a nova versão dele vai ser recusada por um motivo próprio, como capacidades mudadas.

`--cascade` recarrega, depois do plugin, cada plugin em execução que depende dele em `[dependencies]` ou buscou um dos serviços dele, e então os plugins que dependem desses, todos na ordem de carregamento. Cada um é colocado no lugar por vez, como um recarregamento próprio. Um dependente recarregado assim é verificado pelas `[dependencies]` da nova versão dele, então um plugin e os plugins que precisam dele podem passar juntos para uma nova versão maior. Um dependente cuja nova versão não carrega continua rodando como estava, e as chamadas dele a um serviço que a nova versão quebrou recebem `stale_handle`. `/plugin reload all` recarrega todos os plugins de qualquer forma, então um plugin que chama e vem depois na ordem de carregamento não o impede.

Se o recarregamento de um plugin que chama o serviço falhar depois da busca, o host restaura os requisitos de versão anteriores desse plugin. Esses requisitos continuam valendo nos próximos recarregamentos do provedor.

## Quando é recusado {#when-its-refused}

O servidor recusa um recarregamento, e a versão antiga continua rodando, quando:

- as entradas estão sendo gravadas ou reproduzidas, já que uma gravação não consegue guardar o código novo de um plugin;
- o servidor está parando ou reiniciando;
- outro recarregamento já está sendo preparado;
- o plugin nem está rodando nem foi desativado por suas falhas, o arquivo dele sumiu, ou dois arquivos têm o ID dele;
- a versão em execução ou a nova define `reloadable = false` em `plugin.toml`;
- o plugin é o provedor de identidade local em uso, ou está traduzindo uma conexão ativa;
- crashes puseram o plugin em quarentena, ou um plugin nativo já foi recarregado 32 vezes nesta execução;
- a nova versão não passa nas verificações de uma inicialização: a versão de API ou de protocolo, a confiança ou a compilação;
- o plugin gera terreno, altera hooks de rede ou faz uma alteração no registro que a política do operador não permite.
- a nova versão recebe outras capacidades ou não tem a mesma confiança, indica outra pasta de dados, ou o pacote dela traz outro pacote de dados;
- um plugin que depende dele precisa de uma versão que a nova não é, e não é recarregado depois com uma nova versão que a aceite, ou a nova precisa de um plugin que não está rodando na versão que ela pede;
- a nova versão quebra um plugin que chama um dos serviços dela, e esse plugin não é recarregado depois;
- a nova versão remove um campo de um evento que o plugin define, ou muda o tipo de um campo ou se ele é mutável;
- o arquivo de configuração dele não pode ser lido.

Cada recusa que precisa de um reinício diz para usar `/restart`, e cada uma que `--cascade` deixaria passar diz isso.

Com `reconfigure`, o comando `/plugin reload` permite ao plugin adicionar, alterar ou remover suas próprias [receitas](registries.md#recipes). Se apenas as receitas mudarem, os jogadores continuam jogando sem passar por uma nova configuração do cliente.

A versão antiga executa `on_unload` antes de a nova executar `on_load`. Se os registros ou serviços exportados forem incompatíveis, ou se os processos de trabalho não conseguirem trocar de registros, a versão antiga volta a rodar com seus registros e serviços.

O padrão `plugin-reload-registry-policy=refuse` exige `/restart` para alterar os registros sincronizados. Use `reconfigure` para acrescentar entradas e fazer [alterações compatíveis nos itens](registries.md#items-on-vanilla-clients) sem desconectar os jogadores. Os IDs, os intervalos de estados de blocos e os identificadores de referência existentes não mudam. O plugin também pode substituir, desativar ou restaurar seus próprios itens com base do vanilla. Outras alterações em entradas existentes, exceto nas receitas do próprio plugin, e mudanças nos hooks de rede ainda exigem `/restart`. O recarregamento não é permitido durante a gravação ou a reprodução.

## Bibliotecas nativas {#native-libraries}

Uma biblioteca nativa não pode ser descarregada, então cada recarregamento nativo mapeia uma cópia própria, em `cache/plugins/reload/<run>/`. A cópia é gravada ao lado do nome dela e renomeada para o lugar, então uma falha não deixa uma biblioteca meio gravada para mapear. Cada cópia é mapeada no fim de um tick, ao ser posta no lugar, então os construtores da biblioteca rodam ali e nunca fora do tick. As versões antigas ficam na memória até o servidor parar, e por isso um plugin nativo pode ser recarregado no máximo 32 vezes em uma execução; uma versão recusada depois que a cópia dela foi mapeada também conta. Uma inicialização apaga as cópias de servidores que pararam, e mantém as de um servidor ainda em execução que compartilha a pasta de cache. O host não para as threads que um plugin nativo inicia por conta própria: encerre-as no `on_unload`, ou elas continuam rodando o código da versão antiga.

Na inicialização, uma biblioteca nativa avulsa (`plugins/<id>.so`, `.dylib` ou `.dll`) é mapeada direto da pasta de plugins. O Windows não deixa substituir nem apagar um arquivo mapeado, então primeiro renomeie-a para um nome que não termine na extensão da biblioteca, como `<id>.dll.old`, e depois coloque a nova versão no lugar. Pacotes e plugins de código-fonte são mapeados a partir do cache e podem ser substituídos como estão.

## Reinicializações a quente {#hot-restarts}

Durante um `/restart` com inicialização antecipada, o novo processo prepara as bibliotecas nativas, compila os módulos WASM e preenche o cache de pacotes de dados. Ele não executa código de plugins até o processo antigo salvar e entregar o mundo. O novo processo executa `on_load` com os dados de sessão restaurados e só carrega pacotes de plugins que iniciaram com sucesso.

- Os dados salvos ficam no disco. Os dados de sessão, as tarefas agendadas, as mensagens na fila e as sequências aleatórias do jogo passam para os plugins que carregam. O estado de um jogador só passa se a conexão dele for assumida. A memória do plugin não passa.
- Operações assíncronas em andamento não passam. O novo processo só inicia suas próprias operações e executa as tarefas herdadas depois que o processo antigo libera a execução.
- Se só os comandos mudarem, os clientes podem continuar jogando e receber a nova árvore de comandos. Outras mudanças no contrato podem exigir reconfiguração ou transferência. Se o novo processo falhar durante o período de teste, o antigo retoma a execução com seus plugins.
