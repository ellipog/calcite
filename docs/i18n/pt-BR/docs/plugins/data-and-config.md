---
title: Dados e configuração
description: Como guardar registros por jogador, entidade, chunk, mundo ou para o plugin com @save e @session, e ler o config.toml do plugin com @config.
---

# Dados e configuração

O host guarda os dados de um plugin para ele: registros NBT que pertencem a um jogador, uma entidade, um chunk, um mundo ou à instância global do plugin. Um registro acompanha seu dono de região em região, e os registros salvos são gravados ao lado do mundo junto com os salvamentos dele. Um plugin nativo não guarda estado próprio entre chamadas, exceto em uma [instância live](live-instance.md), então tudo de que ele precisa se lembrar fica aqui. As configurações dele ficam em `plugins/<id>/config.toml`, que o host lê e o plugin preenche com seus valores padrão.

## Exemplo {#example}

Cada jogador é recebido com quantas vezes já entrou. A saudação vem da configuração.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{Owner, config, on, plugin, save}
import calcite.kit.{Event, Text, tell}

@plugin(id: "visits", name: "Visits", version: "0.1.0")
pub struct Visits {
    config: Config
    tally: Tally
    join: Join
}

@config
pub struct Config {
    /// Shown before the number of visits.
    pub greeting: String = "Welcome back"
}

@save(per: Owner.Player)
pub struct Tally {
    pub visits: i64 = 0
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    var tally = try Tally.of(ctx, player)
    tally.visits += 1
    try tally.put(ctx, player)
    let cfg = try Config.get(ctx)
    try tell(ctx, player, Text.plain("{cfg.greeting}, visit {tally.visits}"))
}
```

O plugin solicita as capacidades `events` e `persistence` em `plugin.toml`, que são concedidas mediante solicitação. Na primeira execução, o host grava `plugins/visits/config.toml` com o padrão:

```toml
# Shown before the number of visits.
greeting = "Welcome back"
```

## Donos e tempos de vida {#owners-and-lifetimes}

Um registro é encontrado pelo seu dono, seu tempo de vida e seu nome. O dono é um `DataOwner` e uma chave:

| Dono | Chave | Guardado por |
| --- | --- | --- |
| `global` | 0 | O plugin. |
| `player` | Um handle de jogador | O UUID do jogador, então ele está lá de novo quando o jogador volta a entrar. |
| `entity` | Um handle de entidade | O UUID da entidade. |
| `chunk` | Um handle de chunk | O mundo e a posição do chunk. Ele acompanha o chunk quando as regiões se dividem e se juntam. |
| `world` | Um handle de mundo | O nome do mundo. |

Uma chave `entity` é o handle de uma entidade de qualquer mundo, ou de uma que a mesma chamada acabou de gerar. A entidade de um jogador conta como o jogador, e uma parte de um dragão do End como o dragão. Os registros salvos de uma entidade são removidos quando ela deixa de existir de vez: morta, sumida por despawn ou descartada, esteja o plugin carregado nesse momento ou não. Se o mundo recusar uma entidade gerada por uma chamada, os registros salvos dela são removidos depois de 30 segundos. Eles ficam quando ela é descarregada com o chunk ou muda de dimensão. Um papagaio que pousa no ombro de um jogador é descartado, então os registros dele são removidos. Uma chave de chunk é um handle de [`chunk_at`](worlds-and-blocks.md#chunks) ou de um evento de chunk.

O tempo de vida é um `Lifetime`:

| Tempo de vida | Dura |
| --- | --- |
| `saved` | Até ser removido. Gravado ao lado do mundo a cada salvamento automático e no desligamento, e pelo diário de recuperação, então uma falha nunca o deixa fora de sincronia com o mundo. |
| `session` | Na memória até seu dono deixar de existir (um jogador sai, uma entidade some ou é descarregada, ou um chunk ou mundo é descarregado) ou o servidor parar. Um reinício a quente o mantém. O de uma entidade ou de um chunk que não está carregado nesse momento some depois de 30 segundos se ainda não estiver. |

Os registros salvos ficam em `plugins-data/<id>/` ao lado da pasta do mundo, nunca dentro dela, para que os arquivos do próprio mundo fiquem como o vanilla os grava.

## Quando as gravações são vistas {#when-writes-are-seen}

As leituras de uma chamada veem as gravações dela na hora. Em uma região, as chamadas seguintes nessa região as veem pelo resto do tick. Outra região as vê antes da barreira em apenas dois casos: o registro de sessão de um jogador, gravado em uma chamada para esse jogador, acompanha o handle do jogador, e os registros salvos de um jogador o acompanham de um comando dele para o seguinte. A barreira no fim do tick aplica as gravações de cada região em ordem crescente de região, depois do que todas as regiões e a instância global as veem. Hoje o servidor executa o mundo como uma única região. As gravações da instância global são aplicadas quando a chamada dela retorna. Uma chamada que falha descarta suas gravações.

## Registros com @save e @session {#records-with-save-and-session}

`@save(per: Owner.Player)` vai em uma struct e a torna um registro salvo, um por dono. `@session` cria um registro de sessão. `per` é `Owner.Global`, `Owner.Player`, `Owner.Entity`, `Owner.Chunk` ou `Owner.World`. Todo campo precisa de um valor padrão, já que um registro que ainda não existe é lido como um registro em branco.

A struct ganha três métodos. O parâmetro do dono é omitido para `Owner.Global`:

| Método | Faz |
| --- | --- |
| `of(ctx, owner)` | O registro, ou um em branco onde não há nenhum. |
| `put(ctx, owner)` | Guarda o registro. |
| `clear(ctx, owner)` | Remove o registro. |

Eles envolvem `load`, `save` e `forget` do SDK, que recebem qualquer tipo que implemente `Stored` e um `Per`, como `load<RegionCtx, Tally>(ctx, Per.Player(player))`. O nome de um registro é o nome do seu tipo, então renomear a struct começa um registro novo.

Quando os campos mudarem, aumente `version`: `@save(per: Owner.Player, version: 2, migrator: "upgrade")`. Um registro guardado em uma versão mais antiga é passado à função `@migrate` `upgrade(from: i32, m: mut LinkedMap<String, Tag>) ! String` antes de ser lido. Um campo renomeado pode continuar lendo o nome antigo com `@was("old")`. Um registro guardado em uma versão mais nova que a do plugin não é lido: `of` registra o motivo no log e falha com `bad_layout`.

## Dados persistentes por chave {#persistent-data-by-key}

Use `calcite.persistent_data` quando as chaves variarem em tempo de execução. `PersistentData.new()` cria um contêiner vazio. `load(ctx, per)` e `save(ctx, per)` usam um registro salvo por plugin e proprietário, separado de `@save`. Passe um `Per` de `calcite.kit`. É preciso ter a capacidade `persistence` e respeitar o limite de 1 MiB por registro. Na instância global, `load_player` e `save_player` usam um UUID e também funcionam com jogadores desconectados.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.kit.{Per}
import calcite.persistent_data.{PersistentData}

pub fn mark_rank(ctx: RegionCtx, player: Player, item: mut ItemEdit) ! AbiError {
    let profile = try PersistentData.load(ctx, Per.Player(player))
    let rank = try profile.get_or("craft/rank", 0i32)
    var data = try PersistentData.from_item(ctx, item)
    try data.set("made_at_rank", rank)
    try data.write_item(ctx, mut item)
}
```

Use caminhos como `craft/rank` com letras ASCII minúsculas, dígitos, `_`, `-`, `.` ou `/`. Em itens, `write_item` substitui os caminhos válidos no espaço de nomes do seu plugin em `custom_data`. As outras chaves são preservadas. As chaves que seu plugin colocou no item depois de `from_item`, também com `put_data`, são removidas. Construa o [item editado](inventories.md) antes de gravá-lo em um slot. Os clientes podem ver esses dados. Mantenha os valores de referência no servidor.

`set` e `get<T>` usam `Nbt`, que aceita listas e contêineres aninhados. Use `set_string` e `get_string` para strings, `set_tag` e `tag` para arrays e outras tags brutas. `keys()` retorna uma cópia das chaves naquele momento. `has` verifica a presença de uma chave e `has_type` verifica o `DataKind` armazenado. Se o caminho não existir, o resultado será `none` ou o valor padrão passado a `get_or`. Um tipo incorreto, mesmo que a diferença seja só a largura de um inteiro, resulta em `bad_layout`. Dentro de um registro `@nbt`, um inteiro menor é ampliado, como no resto da API.

`copy_to(mut target, false)` mantém os valores existentes. Passe `true` para sobrescrever as chaves em comum. `bytes()` codifica um único composto NBT sem nome com caminhos relativos. `read_bytes(bytes)` substitui o conteúdo e `read_bytes(bytes, false)` mescla os dados, dando preferência aos valores recebidos em caso de conflito. O limite é de 64 contêineres aninhados e 2 MiB tanto para os dados codificados quanto para a memória contabilizada. Se a importação falhar, o conteúdo ficará intacto.

### Dados de uma entidade de bloco personalizada {#data-on-a-custom-block-entity}

Use `BlockIdentity` com um tipo registrado pelo seu plugin. Ao colocar o bloco, chame `initialize` com um novo número de série positivo. Em uma chamada de região posterior, `load_data(ctx, serial)` verifica o tipo, o mundo, a posição e o número de série. Se ainda não houver registro, retorna um `PersistentData` vazio.

`save_data` exige `world_write` e substitui o registro inteiro quando a chamada termina com sucesso. Até lá, `load_data` retorna o antigo, então carregue uma vez, altere o registro e salve. Se você salvar várias vezes em uma chamada, vale a última. Use `remove` ou `clear` para tirar chaves. A entidade de bloco inteira deve caber em 1 MiB; caso contrário, a gravação falha com `budget_exceeded`. Um bloco que ocupe o lugar deste começa com um registro vazio. Um que não pode ser lido falha com `bad_layout`, e salvar um `PersistentData` vazio o redefine.

A sincronização vem ativada por padrão. Registre o tipo com `sync:0b` para excluir o registro das atualizações normais enviadas ao cliente. Comandos e backups podem copiar os dados. Guarde segredos e verifique a propriedade separadamente.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.block_instances.{BlockIdentity}

pub fn set_enabled(ctx: RegionCtx, machine: BlockIdentity, serial: i64, enabled: bool) ! AbiError {
    var data = try machine.load_data(ctx, serial)
    if enabled { try data.set("enabled", true) } else { try data.remove("enabled") }
    try machine.save_data(ctx, serial, data)
}
```

## Chamadas de dados {#data-calls}

Estas funcionam em uma região e na instância global, e exigem `persistence`.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `data_read(owner, key, lifetime, name)` | O registro como um compound NBT, ou bytes vazios se não houver nenhum. | `bad_argument` para um dono desconhecido, ou uma chave `global` diferente de 0. `bad_handle` para uma chave que não é o tipo de handle do dono. `stale_handle` para um jogador, uma entidade, um chunk ou um mundo que o servidor não conhece. |
| `data_write(owner, key, lifetime, name, nbt)` | Guarda o registro. | Como `data_read`, e `bad_argument` para um nome vazio ou com mais de 256 bytes, um registro com mais de 1 MiB ou um tempo de vida desconhecido. `bad_layout` se `nbt` não for um único compound NBT, se ao ser escrito de novo uma chave ou string passar de 65535 bytes ou o registro de 1 MiB, ou se um registro salvo tiver aninhamento profundo demais para ser salvo. `io_error` se o arquivo salvo do dono existir mas não puder ser lido. |
| `data_remove(owner, key, lifetime, name)` | Remove o registro. | Como `data_read`, e `bad_argument` para um tempo de vida desconhecido. `io_error` como em `data_write`. Na instância global, `not_found` se não houver registro. Em uma região, remover um registro inexistente dá certo. |

`player_data_read(uuid, name)` e `player_data_write(uuid, name, nbt)` acessam os registros salvos de um jogador pelo UUID, mesmo quando ele está offline, só na instância global. São os mesmos registros que `Owner.Player` com `saved` dá, e falham como `data_read` e `data_write`. A leitura de um registro inexistente retorna bytes vazios. Gravar para um jogador que nunca entrou não cria um perfil nem uma sessão. Os registros de sessão exigem o jogador online.

## Configuração {#config}

`@config` vai em uma struct cujos campos são as configurações do plugin, cada uma com seu padrão. O comentário `///` de um campo é gravado acima da chave dele. Os campos podem ser `bool`, inteiros, `f32`, `f64`, `String`, `List<String>` e `List<i64>`. Um campo marcado com `@derived` não fica no arquivo, e o próprio `derive(mut self)` da struct o define depois que os demais são lidos.

No carregamento, a struct chama `write_default_config`: na primeira vez, grava os padrões em `plugins/<id>/config.toml` e, depois, acrescenta qualquer chave que falte no arquivo, mantendo os valores e comentários do operador. `Config.get(ctx)` retorna a configuração como está neste tick. As chaves que faltam no arquivo ficam com o padrão. Se o arquivo tiver um valor do tipo errado, `get` registra o motivo no log e retorna todos os padrões. Uma struct que implementa `Configured` pode ser lida com `config<C, T>(ctx)` do SDK.

O host lê o arquivo quando o plugin carrega, e de novo quando um [recarregamento ao vivo](reloading.md) carrega a nova versão dele. Ele pode preparar um recarregamento só do arquivo, que entra em vigor na barreira para que todas as regiões e a instância global vejam a mesma configuração durante um tick inteiro, mas nada no servidor inicia um ainda: fora isso, uma edição no arquivo entra em vigor quando o servidor reinicia.

| Chamada | Faz | Falha com |
| --- | --- | --- |
| `config_read()` | O texto de `config.toml` como está neste tick. Região ou instância global. | |
| `config_write_default(toml)` | Grava `toml` como a configuração se ainda não houver arquivo, ou acrescenta as chaves dele que faltam no arquivo. O arquivo é gravado quando o carregamento dá certo. `@config` a chama. Instância global, só na fase de carregamento. | `bad_argument` se `toml` não for TOML. `io_error` se o arquivo existente não puder ser lido. Um arquivo que não pode ser gravado é registrado no log. `wrong_phase` depois do carregamento. |

## Seções de configuração {#config-sections}

Use `calcite.configuration` para configurações aninhadas ou chaves conhecidas apenas em tempo de execução. Os caminhos seguem as regras de aspas do TOML. `quote` transforma qualquer nome em uma única parte do caminho, mesmo que ele contenha um ponto ou aspas. O valor 3 só é usado quando falta a configuração. Um caminho inválido, um tipo incorreto ou um valor fora do intervalo gera um erro.

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{Section, quote}

fn home_limit(ctx: RegionCtx, world: String) -> i64 ! AbiError {
    let settings = try Section.read(ctx)
    match settings.get_int("worlds.{quote(world)}.homes", 1, 32) {
        ok(limit) => return limit ?? 3,
        err(e) => {
            try ctx.log(LOG_LEVEL_WARN, "config.toml: {e}")
            fail AbiError { code: STATUS_BAD_ARGUMENT }
        },
    }
}
```

`keys()` lista os nomes de uma seção, e `paths()`, o caminho de cada chave em todos os níveis. `set_defaults` e `add_default` fornecem valores alternativos. `is_set` os ignora e `has` os inclui. `section` retorna uma cópia independente. `set` e `remove` editam a cópia na memória. `encode()` gera TOML validado sem comentários nem valores alternativos. Durante o carregamento, `write_defaults` acrescenta ao `config.toml` os valores da seção que faltam no arquivo, inclusive os alternativos.

Guarde um `SectionPath` entre recargas e passe as configurações atuais a `read` ou `defaults`. Comece com `SectionPath.root()` ou analise um caminho TOML. `child` acrescenta uma chave literal. Assim, `north.east` identifica um único grupo no exemplo. Use `parent` para subir um nível ou `relative_to` para obter o caminho a partir de uma seção superior. `install` coloca no caminho uma tabela com uma cópia dos valores explícitos e substitui qualquer valor local que esteja ali, mesmo que não seja uma tabela. Os padrões do destino e o arquivo permanecem intactos.

```calx
import calcite.configuration.{Section, SectionPath}

fn store_group(settings: mut Section, name: String, values: Section) -> String ! String {
    let groups = try SectionPath.parse("groups")
    let target = try groups.child(name)
    try target.install(mut settings, values)
    return target.path()
}
```

Um `SectionPath` também trabalha diretamente nas suas configurações. `section(settings, path)` encontra uma seção abaixo dele ou retorna `none`. `create` cria uma com uma cópia dos valores de outra, ou uma vazia com `Section.new()`. `set` e `remove` alteram uma configuração da seção, e `at` dá o caminho completo da configuração para os outros métodos de `settings`, como `get_int`, `set_typed` ou `add_default`. A seção superior e todos os outros caminhos veem a mudança na hora. Todas essas chamadas falham se o caminho não levar mais a uma seção. Quando `create` substitui uma, os caminhos antigos levam à nova.

```calx
import calcite.configuration.{SavedLocation, Section, SectionPath, quote}
import std.toml.{Toml}

fn add_arena(settings: mut Section, name: String, exit: SavedLocation) -> SectionPath ! String {
    let arena = try SectionPath.root().create(mut settings, "arenas.{quote(name)}", try Section.parse("players = 8"))
    try arena.set(mut settings, "open", Toml.Bool(true))
    let key = try arena.at(settings, "exit")
    try settings.set_typed(key, exit)
    return arena
}
```

Para caminhos com outro separador, como `groups/north.east` de um comando, `SectionPath.split(text, '/')` usa cada nome como está escrito. `join('/')` junta os nomes de novo e falha se um deles contiver `/`.

`get_bools` lê um vetor de booleanos e `get_numbers` um de inteiros ou números de ponto flutuante. Um único valor do tipo errado faz a leitura falhar. `fill_defaults` completa os valores padrão que faltam, inclusive dentro das tabelas. Os vetores existentes ficam intactos. Para combinar camadas, chame `set_defaults` com os valores que devem prevalecer e depois `fill_defaults` com os seguintes. `get_defaults()` devolve uma cópia independente dos valores padrão, inclusive os ocultos pelas configurações em uso.

Um valor errado não precisa comprometer os outros. Defina os valores padrão e depois chame `drop_mistyped()`. A função remove cada configuração cujo tipo difere do tipo do valor padrão, para que o padrão passe a valer, e retorna uma mensagem sobre cada uma. Um inteiro serve onde o padrão é um número de ponto flutuante, e um vetor precisa conter o mesmo tipo que o vetor padrão. `set_vector` e `set_location` gravam números de ponto flutuante, então use um ponto decimal nos valores padrão deles, como em `y = 64.0`. As [configurações com tipo](#typed-settings) não são verificadas. Configurações sem valor padrão são mantidas, e o arquivo não muda. Um valor pode ter o tipo certo e ainda assim gerar erro, como um número fora do intervalo. Nesse caso, remova-o com `remove` e leia de novo para obter o padrão.

```calx
import calcite.{AbiError, LOG_LEVEL_WARN, RegionCtx}
import calcite.configuration.{Section}

fn checked_settings(ctx: RegionCtx, defaults: Section) -> Section ! AbiError {
    var settings = try Section.read(ctx)
    settings.set_defaults(defaults)
    for problem in settings.drop_mistyped() {
        try ctx.log(LOG_LEVEL_WARN, "config.toml: {problem}")
    }
    return settings
}
```

Em um vetor misto, `array(path)` escolhe o vetor inteiro do arquivo, mesmo que esteja vazio. Se a chave não existir ou o valor for de outro tipo, usa o vetor padrão ou retorna `none` se não houver um. `array_or(path, fallback)` usa a lista indicada no lugar dos padrões da configuração. Se você omitir a lista, usa `[]`. `is_array(path)` só consulta os padrões se a chave não existir no arquivo. Caminhos inválidos ou que passam por um escalar continuam gerando erro.

Este exemplo mantém os tamanhos de onda de 1 a 64. Com `waves.sizes = [4, "8", false, 0, 4]`, retorna `[4, 8, 4]`.

```calx
import calcite.configuration.{Section}

fn wave_sizes(settings: Section) -> List<i64> ! String {
    let values = try settings.array("waves.sizes") else return []
    return values.i64s().filter(|n| n >= 1 and n <= 64)
}
```

Os métodos de `ConfigArray` pulam entradas incompatíveis, mantêm a ordem e as repetições e não tentam usar os padrões de novo. `strings()` aceita strings, números e booleanos. `bools()` aceita booleanos e as strings exatas `"true"` e `"false"`. `sections()` seleciona apenas tabelas.

`i8s()`, `i16s()`, `i32s()` e `i64s()` verificam o intervalo do texto decimal, inclusive com dígitos do plano multilíngue básico (BMP). Reduzir a largura de um inteiro preserva os bits menos significativos. Em `i8s()`, 128 vira −128 e `"128"` é ignorado. Números de ponto flutuante são truncados em direção a zero e limitados aos extremos do intervalo. NaN vira zero. Para obter 8 ou 16 bits, a conversão de ponto flutuante passa por `i32` e mantém os bits menos significativos. `f32s()` e `f64s()` aceitam texto numérico, NaN e infinitos. Verifique se os valores são finitos quando necessário.

`utf16_units()` aceita strings de uma única unidade UTF-16 e extrai os 16 bits menos significativos dos números convertidos para `i32`. O resultado contém valores `u16`. Edite a lista independente `items` e grave-a no instantâneo com `settings.set(path, Toml.Array(values.items))`.

Use `get_rgb` para ler uma cor de 24 bits como inteiro. Em uma tabela com `x`, `y` e `z`, `get_block_pos` exige inteiros de 32 bits com sinal e `get_vector` aceita números finitos. `get_location` também exige o nome do mundo em `world`. Os ângulos `yaw` e `pitch` são dados em graus e valem zero por padrão. Os valores padrão podem preencher campos individuais. Um ajuste ausente retorna `none`. Um ajuste incompleto ou de tipo incorreto gera um erro.

```toml
tint = 0x34abde
origin = { x = 2, y = 64, z = -8 }
offset = { x = -0.5, y = 1, z = 0 }
reward = '{id:"minecraft:emerald",count:3}'

[gates.'north.east']
world = "minecraft:overworld"
x = -2
y = 64.25
z = 0.5
yaw = 90
```

Guarde o ID completo da dimensão em `world`. A busca exige uma correspondência exata. Para o mundo normal, use `minecraft:overworld`. O nome abreviado `overworld` não será reconhecido. Use `NamedLocation.capture(ctx, at)` para obtê-lo e `resolve(ctx)` para encontrar o mundo carregado quando precisar da localização. A busca nunca carrega um mundo. Na mesma captura, `set_rgb`, `set_block_pos`, `set_vector` e `set_location` substituem por inteiro o ajuste correspondente na memória.

```calx
import calcite.configuration.{NamedLocation, Section, quote}

fn destination(settings: Section, name: String) -> NamedLocation? ! String {
    return try settings.get_location("gates.{quote(name)}")
}
```

`get_argb` lê uma cor com a opacidade no início, então `0x80ff0000` é um vermelho semitransparente. `get_uuid` lê um UUID com ou sem hifens. `get_timestamp` lê uma data e hora com deslocamento em relação ao UTC, como `2027-01-05T18:00:00Z`, e retorna os milissegundos desde 1970, como `now_millis` em `calcite.kit`. Sem o deslocamento, ocorre um erro. Para gravar, use `set_argb`, `set_uuid` e `set_timestamp`.

Quando os registros de itens estiverem disponíveis, `settings.get_item(ctx, "reward")` lê uma pilha completa de uma string SNBT. Antes de alterar a captura, `settings.set_item(ctx, "reward", item)` verifica se a pilha é preservada ao gravá-la e lê-la novamente. As duas chamadas usam as verificações de itens do servidor e limitam o texto SNBT a 2 MiB. Nenhuma altera o inventário.

Se o item não estiver configurado, a leitura retorna `none`. Os erros do tipo `String` indicam o caminho e o problema de análise ou validação. O limite de 64 níveis de aninhamento de contêineres vale para a pilha inteira, incluindo a raiz e os componentes.

```calx
import calcite.{RegionCtx}
import calcite.configuration.{Section}

fn set_reward_count(ctx: RegionCtx, settings: mut Section, path: String, count: i32) ! String {
    var item = try settings.get_item(ctx, path) else return
    item.set_amount(count)
    try settings.set_item(ctx, path, item)
}
```

`get_text` lê um componente de texto de uma string SNBT, escrita como em `/tellraw`. `set_text` guarda o componente inteiro, com as ações ao clicar ou passar o cursor. Nos dois casos, o servidor verifica se é um componente, e os limites são os mesmos de uma pilha. O resultado é NBT para chamadas como `player_send`. Texto simples precisa das próprias aspas, como mostra `goodbye`. Para texto com [marcação](calling-the-host.md#ids-and-text), como `<gold>Hello`, leia uma string e passe-a para `Text.parse`.

```toml
welcome = '{text:"Welcome back",color:"gold",hover_event:{action:"show_text",value:"Type /help"}}'
goodbye = '"See you soon"'
starter = ['{id:"minecraft:bread",count:16}', '{id:"minecraft:stone_pickaxe"}']
```

`get_items` e `get_texts` leem um vetor dessas strings, e `set_items` e `set_texts` gravam um. Uma única entrada inválida faz a chamada inteira falhar. O erro indica qual é, como `starter[1]` para a segunda. `sections(path)` retorna cada tabela de um vetor de tabelas como uma seção, e `set_sections` as grava de volta sem os valores padrão.

`copy_to(mut target, replace)` mescla os valores de uma seção em outra, tabela por tabela. Com `false`, o destino mantém os próprios valores e, com `true`, os copiados prevalecem. Uma configuração com tipo é sempre mantida ou substituída por inteiro. Os valores padrão não são copiados. Para torná-los explícitos, copie a seção que `get_defaults()` devolve.

Para um registro salvo ou uma mensagem, `snapshot()` retorna um `SectionSnapshot` com os valores definidos. A chamada falha se algum deles não fosse preservado em TOML, como 30 de fevereiro, e o registro fica como estava. `section()` devolve os valores para leitura e edição, sem os padrões. Aqui, as escolhas de cada jogador têm prioridade sobre as configurações do arquivo.

```calx
import calcite.{AbiError, Player, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.attrs.{Owner, save}
import calcite.configuration.{Section, SectionSnapshot}

@save(per: Owner.Player)
pub struct Preferences {
    pub chosen: SectionSnapshot = SectionSnapshot {}
}

fn preferences(ctx: RegionCtx, player: Player) -> Section ! AbiError {
    let saved = try Preferences.of(ctx, player)
    var settings = saved.chosen.section()
    settings.set_defaults(try Section.read(ctx))
    return settings
}

fn choose(ctx: RegionCtx, player: Player, settings: Section) ! AbiError {
    let ok(chosen) = settings.snapshot() else fail AbiError { code: STATUS_BAD_ARGUMENT }
    try Preferences { chosen: chosen }.put(ctx, player)
}
```

## Configurações com tipo {#typed-settings}

Quando uma configuração pode conter coisas diferentes, guarde o tipo com ela. `set_typed` grava uma tabela com o nome do tipo, e `typed` lê um valor apenas como esse tipo. Se o arquivo tiver outro tipo ou nada, você recebe o valor padrão, se ele for do tipo certo, ou `none`. `typed_or(path, fallback)` usa o valor indicado no lugar do padrão da configuração. Um valor é sempre usado inteiro, então os padrões não preenchem campos isolados. Já `write_defaults` faz isso, pois acrescenta cada chave que falta no arquivo. Um `type` correto com um campo inválido gera um erro.

| Tipo | `type` no arquivo | Campos |
| --- | --- | --- |
| `SavedLocation` | `location` | `x`, `y` e `z` e, se necessário, `world`, `yaw` e `pitch` |
| `Direction` | `direction` | `yaw` e `pitch` |
| `Vec3` | `vector` | `x`, `y` e `z` |
| `Color` | `color` | `argb` |
| `PlayerRef` | `player` | `uuid` |
| `SavedItem` | `item` | `snbt` |

```toml
[arena.exit]
type = "location"
world = ""
x = 0.5
y = 64
z = -8.5
yaw = 90

[arena.owner]
type = "player"
uuid = "069a79f4-44e9-4726-a5be-fca90e38aaf5"
```

`capture(ctx, value)` cria um `SavedLocation`, `PlayerRef` ou `SavedItem`, e `resolve(ctx)` reencontra o original: um mundo carregado, um jogador que o servidor já viu ou um item dos registros. Se ele não existir, `resolve` falha. `Direction.toward(vector)` e `vector()` convertem vetores em direções e vice-versa. Um `world` vazio significa nenhum mundo, então a localização acima é resolvida com o mundo 0. Mantenha a linha, pois `write_defaults` preenche um `world` ausente com o valor padrão. O exemplo coloca a localização no mundo da arena.

```calx
import calcite.{AbiError, Location, RegionCtx, STATUS_BAD_ARGUMENT}
import calcite.configuration.{SavedLocation, Section}

fn arena_exit(ctx: RegionCtx, settings: Section, arena: Location) -> Location ! AbiError {
    let ok(saved) = settings.typed<SavedLocation>("arena.exit") else fail AbiError { code: STATUS_BAD_ARGUMENT }
    let place = saved else return arena
    var at = try place.resolve(ctx)
    if at.world == 0 { at.world = arena.world }
    return at
}
```

Para um tipo próprio, implemente `Setting` com um nome que comece com o ID do seu plugin. `@toml`, de `std.toml`, escreve a conversão. `set_typed` lê a tabela de volta e falha se algo se perdeu.

```calx
import calcite.configuration.{Setting}
import std.toml.{Toml, toml}

@toml
pub struct Kit {
    pub cooldown: i64 = 300
    pub items: List<String> = []
}

impl Setting for Kit {
    const TYPE = "kits:kit"

    fn to_setting(self) -> Toml ! String {
        return self.to_toml()
    }

    fn from_setting(value: Toml, path: String) -> Kit ! String {
        return match Kit.from_toml_at(value, path) {
            ok(kit) => kit,
            err(e) => fail e.message,
        }
    }
}
```

## Configurações de minérios do servidor {#server-ore-settings}

Peça `commands` e `ore_settings` em `plugin.toml` (`api_version = "1.68"`) e solicite ao proprietário a [permissão explícita](../guide/configuration.md#anti-xray). Restrinja o comando aos administradores. No manipulador de um comando de região, global ou de servidor, use `try ctx.ore_setting("hide-ores", "true")`. Passe cada chave no máximo uma vez por comando.

`hide-ores` e `hide-ores-raycast` aceitam `true` ou `false`. `hide-ores-decoys` aceita `false`, `veins`, `true` (equivale a `veins`) ou `full`. `hide-ores-extra-blocks` aceita até 64 IDs de blocos registrados separados por vírgulas, como `vault,trial_spawner`. Uma string vazia limpa a lista. O limite é de 4096 bytes incluindo os namespaces.

A chamada bem-sucedida coloca a mudança na fila. Se o manipulador terminar com sucesso e não responder com erro, o Calcite grava as mudanças em conjunto fora da thread do tick para a próxima inicialização. Confira no log os valores anteriores e novos ou um erro de gravação.

Uma chave repetida ou uma gravação pendente resulta em `conflict`. Uma chave ou valor inválido retorna `bad_argument`, um bloco desconhecido retorna `not_found` e uma chamada fora de um comando, inclusive durante o preenchimento automático, retorna `wrong_phase`. Durante a gravação, a reprodução ou o desligamento, ou se a escrita estiver desativada, a chamada retorna `denied`. O servidor recusa opções controladas pelo ambiente e entradas ambíguas no arquivo.

## A pasta de dados {#the-data-folder}

Um plugin que era um plugin Java tem seus arquivos em `plugins/<Name>/`, e os lê e grava no meio do código. Ele pode continuar fazendo as duas coisas. `data_folder`, em `plugin.toml`, indica uma pasta em `plugins/`, e as chamadas abaixo trabalham nela e respondem na hora, inclusive em `on_load`:

```toml
id = "sethome"
version = "1.0.0"
api_version = "1.0"
capabilities = ["data_folder"]
data_folder = "SetHome"
```

Um plugin escrito para o Calcite fica melhor com os registros e a configuração acima, ou com [`async_file`](async-io.md), que não segura o tick.

O nome tem de 1 a 64 letras, dígitos, `_`, `-` e `.`, escrito como a pasta. Um plugin não é carregado se a pasta dele for a de outro plugin ou a do código-fonte de algum plugin, sem diferenciar maiúsculas de minúsculas. Se dois plugins indicarem a mesma pasta, nenhum é carregado: remova um deles ou coloque `data_folder` em `deny` para um deles em `plugins/capabilities.toml`. Com `require-trusted-plugins=true`, o operador precisa conceder a capacidade ou confiar no plugin. O Calcite coloca na pasta um arquivo chamado `.calcite-owner` com o ID do plugin, que o plugin não consegue ver nem alterar. O console diz uma vez qual pasta um plugin recebe.

Um plugin também não é carregado se `plugins/<id>/` tiver o `.calcite-owner` de outro plugin, porque ele tomaria os arquivos desse plugin como a própria configuração e o próprio pacote de dados. Mova ou apague a pasta. Para deixar os arquivos com o plugin novo, apague só o `.calcite-owner`.

`data_folder` também pode ser uma lista, como `["Vault", "Shop"]`, para um plugin que era vários plugins Java. Cada nome segue as mesmas regras, e um caminho então começa com o nome da pasta: `Vault/config.yml`. `data_folder_rename` pode mover um arquivo de uma pasta para outra. Uma linha do log que começa com `[Vault] ` aparece com esse nome no lugar do ID do plugin, e um comando pode ter o nome de uma pasta na frente: veja [comandos](commands-and-permissions.md).

| Chamada | O que faz |
| --- | --- |
| `data_folder_read(path)` | Lê um arquivo inteiro, de até 16 MiB. |
| `data_folder_read_part(path, from, length)` | Desde a 1.193, lê até 16 MiB de um arquivo a partir de um byte. No fim são menos ou nenhum. Para arquivos com mais de 16 MiB. |
| `data_folder_write(path, data)` | Substitui ou cria um arquivo, de até 16 MiB. O conteúdo é gravado ao lado do arquivo e renomeado sobre ele, então uma falha do servidor deixa o arquivo antigo ou o novo. |
| `data_folder_append(path, data)` | Acrescenta dados ao fim de um arquivo, ou o cria. |
| `data_folder_stat(path)` | Um `DataFolderStat`: arquivo ou pasta, tamanho e quando foi alterado pela última vez. |
| `data_folder_list(path)` | Os nomes em uma pasta, ordenados e separados por um byte zero. |
| `data_folder_make(path)` | Cria uma pasta e as que faltam no caminho. 1 se criou, 0 se já existia. |
| `data_folder_remove(path)` | Remove um arquivo ou uma pasta vazia. |
| `data_folder_rename(from, to)` | Move um arquivo ou uma pasta. Um arquivo substitui outro arquivo. |
| `data_folder_space(path)` | Um `DataFolderSpace`: o tamanho do disco, quanto está livre e quanto o servidor pode ocupar. |
| `data_folder_set_modified(path, modified)` | Define quando um arquivo ou uma pasta foi alterado pela última vez, em milissegundos desde 1970. |

Elas funcionam em uma região, na instância global e em `NetCtx`. Um caminho é relativo à pasta, tem `/` entre os nomes e no máximo 512 bytes. Um caminho vazio é a própria pasta, para `stat`, `list`, `make` e `space`. `write`, `append` e `rename` não criam a pasta onde o arquivo vai ficar. Quando uma chamada falha, `last_error` diz o motivo, por exemplo `plugins/SetHome/homes.yml: not found`:

| Status | Quando |
| --- | --- |
| `not_found` | O arquivo, ou uma pasta no caminho até ele, não existe. |
| `denied` | O caminho sai da pasta ou passa por um link, o sistema recusa, o arquivo é somente leitura ou é `plugin.toml` diretamente na pasta. |
| `io_error` | Qualquer outra coisa: disco cheio, uma pasta onde se espera um arquivo, uma pasta que não está vazia ou um arquivo com mais de 16 MiB lido inteiro. |
| `budget_exceeded` | O plugin fez 4.096 chamadas ou moveu 64 MiB neste tick, ou este tick esperou 15 segundos pelos arquivos e [chunks](calling-the-host.md) dos plugins, todos juntos. É menos quando `crash-hang-seconds` ou `max-tick-time` equivale a menos de 25 segundos. Em `on_load` e `on_unload`, e em cada tick de um plugin com [`hold_tick`](capabilities-and-budgets.md), são 65.536 chamadas e 1 GiB. O carregamento e o descarregamento não têm limite de tempo enquanto o servidor inicia e para. |

Desde a 1.193, `world_folder_stat(path)` e `world_folder_list(path)` dizem o mesmo da pasta do mundo do servidor, para um plugin que procura mundos ali: `dimensions/minecraft/the_nether` é a pasta do Nether. Um mundo aberto tem suas pastas `region`, `entities`, `poi` e `data` antes de algo ser salvo nelas. Elas dão nomes, tamanhos e datas, nunca o conteúdo de um arquivo, e fora de `dimensions` só o que está diretamente na pasta do mundo.

Com a capacidade `world_files`, um plugin, como um que faz backups, vê toda a pasta do mundo e pode lê-la: `world_file_open(path)` dá um número, `world_file_read(file, from, length, wait)` partes do arquivo e `world_file_close(file)` o libera. O que ele lê é uma cópia feita pelo servidor, então um arquivo de região está inteiro por mais que o plugin demore e o que quer que seja salvo enquanto isso ([D3000](../../../../decisions/D3000.md)). Até a cópia estar pronta, uma leitura retorna `pending`, ou espera por ela com `wait`, que segura o tick. Cada arquivo está inteiro por si só. Para um backup com todos os arquivos do mesmo momento, use `save-off` e `save-all flush` antes e `save-on` depois. Um plugin tem no máximo 16 arquivos abertos. As cópias ocupam juntas no máximo 1 GiB, exceto uma que esteja aberta sozinha, e sempre deixam 1 GiB livre no disco. O segredo do mundo para `seed-protection`, `worldgen_secret.dat`, não é mostrado: quem o tem pode calcular onde estão os minérios. Guarde você mesmo uma cópia dele com seus backups. Uma gravação guarda quantos bytes foram lidos e a soma de verificação deles, não o que continham, então uma reprodução que chega a uma leitura deixa de ser igual dali em diante.

O servidor espera pelo disco, como o Paper, então um disco lento deixa o tick lento. Esse tempo não é cobrado do plugin: não conta para os [orçamentos](capabilities-and-budgets.md#what-a-budget-measures) dele e não faz uma chamada falhar.

O que uma chamada grava permanece mesmo que ela falhe depois. Enquanto uma [recarga](reloading.md) carrega uma nova versão, ou o novo processo de uma reinicialização a quente está em teste, as mudanças ficam na memória, onde as chamadas do próprio plugin as veem, e são gravadas quando ele assume. Uma gravação de entradas guarda o resultado de cada chamada, inclusive o conteúdo dos arquivos, exceto os de um mundo, e uma reprodução não lê nem grava nada.

Se a pasta tiver o mesmo nome que o ID do plugin, sem diferenciar maiúsculas, nenhum pacote de dados é lido de `plugins/<id>/data/`.

Desde a 1.193, a mesma capacidade dá a um plugin bancos de dados SQLite na pasta de dados, como o `homes.db` que ele tinha no Paper, com as [chamadas de banco de dados](api/database.md). Elas são para código que traz seu próprio driver de banco de dados: para um plugin escrito para o Calcite, [`async_sql`](async-io.md) é melhor. Elas seguem as regras da pasta para caminhos e os limites dela de bytes e de tempo, mas não contam entre as chamadas. Uma instrução ainda em execução quando o tempo do tick acaba termina com o `interrupted` do SQLite, e uma em `on_load` ou `on_unload` enquanto o servidor inicia ou para tem 10 minutos. Uma chamada com `later` segura o tick por no máximo 5 ms, que todos os plugins dividem, e depois continua fora dele. O próprio SQLite grava o arquivo, então o que uma nova versão muda enquanto carrega ou está em teste não fica na memória: vai para o arquivo na hora, mesmo que essa versão não assuma. Os bancos de dados da versão antiga são fechados quando a nova assume.

| Chamada | O que faz |
| --- | --- |
| `database_open(path, flags)` | Abre um arquivo, ou um banco de dados na memória se o caminho estiver vazio. |
| `database_run(database, sql, later)` | Executa todas as instruções do texto, sem retornar as linhas delas. |
| `database_prepare(database, sql)` | Compila uma instrução e diz quais parâmetros e colunas ela tem. |
| `database_step(statement, start, values, most, later)` | Continua uma instrução e retorna as próximas linhas. |
| `database_result(call, wait)` | Retorna a resposta de uma chamada que continuou fora do tick. |
| `database_columns(statement)` | Diz a tabela e o tipo de cada coluna. |
| `database_reset(statement, drop)` | Faz uma instrução começar de novo, ou a descarta. |
| `database_set(database, setting, value)` | Define quanto tempo espera por um bloqueio ou um dos limites do SQLite, ou interrompe o que está em andamento. |
| `database_copy(database, name, path, restore)` | Copia um banco de dados para um arquivo, ou um arquivo sobre ele. |
| `database_close(database)` | Fecha um banco de dados. |

Os dados de plugin ficam separados de onde os chunks do mundo são guardados. Um plugin também pode guardar os chunks de mundos criados com `world_create`: veja [criar mundos](worlds-and-blocks.md#storage) e o [contrato do provedor de armazenamento de mundos](../../../../../docs/plugins/STORAGE.md).

Referência (em inglês): [data](../../../../../docs/plugins/api/data.md), [config](../../../../../docs/plugins/api/config.md), [pasta de dados](../../../../../docs/plugins/api/data_folder.md).
