import type { CompareDict } from './compare';

export const COMPARE_PT: CompareDict = {
	title: 'Software para servidor de Minecraft',
	full: 'Software para servidor de Minecraft: comparação entre Paper, Fabric, Calcite e outros',
	description: 'Qual software escolher para o seu servidor de Minecraft: Vanilla, Paper, Purpur, Folia, Fabric, NeoForge, Pumpkin, Basalt ou Calcite, e quais plugins e mods rodam em cada um.',
	lead: 'O melhor para você depende do que quer rodar: plugins, mods ou vanilla puro. Estes são nove servidores para Minecraft: Java Edition. Um deles, o Calcite, é feito por nós.',
	checked: 'Conferido em {date}',
	nav: 'Software de servidor',
	picks: {
		title: 'Qual escolher',
		items: [
			{
				want: 'Você quer sobrevivência vanilla e reinícios que não derrubam ninguém',
				pick: '[Calcite](/)',
				text: 'O Calcite é feito para ser jogado exatamente como o vanilla, e [nós o comparamos com o servidor da Mojang](/docs/vanilla) para conferir. No Linux e no macOS, os jogadores continuam conectados [quando ele reinicia, atualiza ou falha](/docs/hosting). Ele é novo: a versão 1.0 saiu em 26 de dezembro de 2026.',
			},
			{
				want: 'Você quer plugins que já existem para Paper, Spigot ou Bukkit',
				pick: '[Paper](https://papermc.io/software/paper)',
				text: 'A maioria dos plugins de Minecraft é feita para esses três, e o Paper roda esses plugins. Ele é feito para ser mais rápido que o vanilla e muda parte do comportamento. A documentação diz que [um jogo totalmente vanilla não é possível nele](https://docs.papermc.io/paper/vanilla/).',
			},
			{
				want: 'Você quer criar plugins, ou ter alguns que mudem o próprio jogo',
				pick: '[Calcite](/plugins)',
				text: 'Os plugins dele podem adicionar blocos, itens e mundos, e [substituir o terreno, a IA dos mobs, o combate ou a redstone](/docs/providers). Você os escreve em Calx e pode [recarregá-los enquanto o pessoal joga](/docs/reloading), e um plugin feito para a 1.0 funciona em todas as 1.x. Há bem menos do que para o Paper. Estamos fazendo um conversor de plugins do Paper, mas ele ainda não saiu.',
			},
			{
				want: 'Você quer mods',
				pick: '[Fabric](https://fabricmc.net/use/server/), [NeoForge](https://neoforged.net/) ou [Calcite](/plugins/create)',
				text: 'Para um modpack, escolha Fabric ou NeoForge, dependendo de para qual dos dois os mods dele foram feitos. O Calcite não carrega mods, mas um mod pode ser portado para ele como plugin. O primeiro port grande é o [Create Onward](/plugins/create), uma versão não oficial do Create com os trens e as máquinas móveis. Os jogadores precisam [do mod dele para Fabric](https://github.com/ellipog/create-onward/releases/latest).',
			},
			{
				want: 'Você tem muitos jogadores, longe uns dos outros',
				pick: '[Calcite](/) ou [Folia](https://papermc.io/software/folia)',
				text: 'Os dois usam várias threads. O Calcite gera os chunks em threads próprias e, [com três processadores ou mais](/docs/configuration#multithreading), também divide entre várias a geração de mobs, o crescimento das plantações e o clima. Os mobs ainda se movem em uma só. O Folia, baseado no Paper, roda tudo de uma área em uma thread própria, inclusive os mobs. A documentação recomenda [pelo menos 16 núcleos e lista os comandos que ele desativa](https://docs.papermc.io/folia/faq/), como `/scoreboard` e `/function`, e ele só carrega plugins marcados para Folia. Não medimos qual aguenta mais jogadores.',
			},
			{
				want: 'Você quer jogadores de Java e de Bedrock no mesmo servidor',
				pick: '[Paper](https://papermc.io/software/paper) ou [Calcite](/plugins/bedrock)',
				text: 'Os dois precisam de um plugin. O Paper tem o [Geyser](https://geysermc.org/). O Calcite tem o [Bedrock Bridge](/plugins/bedrock), que roda o Geyser dentro do servidor. É uma versão prévia, precisa do Java 21, e você tem que desativar os reinícios que mantêm os jogadores conectados. O [Basalt](https://basaltmc.org/docs/server/compatibility) aceita Bedrock nativamente, mas não verifica a identidade dos jogadores do Bedrock. `/ban`, `/whitelist` e `max-players` não impedem a entrada deles.',
			},
			{
				want: 'Você quer o Paper com mais configurações',
				pick: '[Purpur](https://purpurmc.org/)',
				text: 'O Purpur é baseado no Paper e roda os mesmos plugins. Ele adiciona muitas configurações sobre como o jogo se comporta. Se você não mudar nenhuma, [ele faz o mesmo que o Paper](https://purpurmc.org/docs/purpur/faq/).',
			},
			{
				want: 'Você quer o servidor da Mojang',
				pick: '[Vanilla](https://www.minecraft.net/download/server)',
				text: 'Ele recebe cada nova versão do Minecraft primeiro. Roda pacotes de dados, mas não plugins nem mods.',
			},
		],
	},
	table: {
		title: 'Lado a lado',
		columns: ['Servidor', 'Plugins', 'Mods', 'Igual ao vanilla', 'Minecraft 26.4.1', 'Precisa de Java', 'Licença'],
		rows: [
			['Vanilla', 'Não', 'Não', 'Sim', 'Sim', 'Java 25', 'EULA da Mojang'],
			['Paper', 'Paper, Spigot e Bukkit', 'Não', 'Em grande parte', 'Versões beta', 'Java 25', 'GPL-3.0'],
			['Purpur', 'Os mesmos do Paper', 'Não', 'Em grande parte', 'Versões experimentais', 'Java 25', 'MIT, com a GPL-3.0 do Paper'],
			['Folia', 'Só os marcados para Folia', 'Não', 'Em grande parte', 'Não, 26.3', 'Java 25', 'GPL-3.0'],
			['Fabric', 'Não', 'Fabric', 'Sim, até um mod mudar isso', 'Sim', 'Java 25', 'Apache-2.0'],
			['NeoForge', 'Não', 'NeoForge', 'Depende dos mods', 'Versões beta', 'Java 25', 'LGPL-2.1'],
			['Pumpkin', 'Os próprios e alguns do Paper', 'Não', 'Inacabado', 'Sim', 'Não', 'GPL-3.0'],
			['Basalt', 'Lua, Wasm, alguns plugins de Bukkit, Spigot e Paper via Shim', 'Fabric, NeoForge, Forge (mods de servidor)', 'Inacabado', 'Sim', 'Não', 'GPL-3.0'],
			['Calcite', 'Os próprios, nativos ou Wasm', 'Ports, como o Create', 'Sim', 'Sim', 'Não', 'MIT'],
		],
	},
	speed: {
		title: 'Velocidade de geração do mundo',
		text: 'Chunks novos por segundo em um mundo vanilla, em um {cpu} com {os}, mediana de 3 execuções. Quanto mais, mais rápido. O Calcite rodou o Minecraft 26.4.1, o Pumpkin a 26.4 e os outros a 26.3. Nós mesmos fizemos os testes, e [a página de benchmarks](/benchmarks) explica como. Não comparamos quanto tempo um tick leva, então isso não diz qual servidor aguenta mais jogadores.',
		server: 'Servidor',
		threads: (n) => (n === 1 ? '1 thread' : `${n} threads`),
		c2me: 'Fabric com C2ME',
	},
	questions: {
		title: 'Perguntas',
		items: [
			{
				q: 'O Calcite roda plugins do Paper?',
				a: 'Ainda não. Estamos fazendo um conversor para plugins de Paper, Spigot e Bukkit, mas ele ainda não saiu. Se o seu servidor precisa deles hoje, use o Paper. O Calcite tem [os próprios plugins](/plugins), que você instala com `/plugin install`.',
			},
			{
				q: 'Qual é a diferença entre os plugins do Calcite e os do Paper?',
				a: 'Os plugins do Calcite podem adicionar seus próprios blocos, itens e mobs, e [substituir o combate, a geração de mobs, os saques e as trocas do vanilla](/docs/providers), além do terreno e da IA dos mobs. Tudo isso está na API de plugins, e um plugin feito para a 1.0 funciona em todas as versões 1.x. Um plugin do Paper que precisa de mais do que a API do Paper usa o código interno do Minecraft e, [segundo a documentação do Paper](https://docs.papermc.io/paper/dev/internals/), pode parar de funcionar em uma nova versão do Minecraft. O Calcite [troca um plugin pela nova versão enquanto o pessoal joga](/docs/reloading). [A documentação do Paper](https://docs.papermc.io/paper/reference/commands/) manda reiniciar o servidor. O Paper tem muito mais plugins para escolher.',
			},
			{
				q: 'Dá para reiniciar um servidor de Minecraft sem derrubar os jogadores?',
				a: 'Com o Calcite, sim, no Linux e no macOS. O novo processo assume as conexões, então os jogadores continuam no mundo e só notam uma pausa curta. [Levou 0,14 segundo](/docs/hosting#how-long-it-takes) com dois jogadores em um mundo pequeno, e leva mais quando há mais para salvar. O [Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) também pode manter os jogadores conectados ao reiniciar. Um proxy como o [Velocity](https://papermc.io/software/velocity) pode passar os jogadores para outro servidor enquanto um reinicia. O guia tem [o passo a passo de cada jeito](/docs/restart-without-kicking).',
			},
			{
				q: 'Um servidor pode rodar o mod Create e plugins juntos?',
				a: 'No Calcite, o Create roda como um plugin ao lado dos outros: o [Create Onward](/plugins/create), um port não oficial. Os jogadores precisam [do mod dele para Fabric](https://github.com/ellipog/create-onward/releases/latest). O Create em si é um mod para NeoForge, que não carrega plugins do Paper. O guia tem [o passo a passo e outros dois jeitos](/docs/create-server).',
			},
			{
				q: 'Posso levar meu mundo do vanilla ou do Paper para o Calcite?',
				a: 'Sim, e trazer de volta também. Primeiro pare o servidor e faça um backup, depois siga [os passos para mover um mundo](/docs/vanilla#moving-a-world). Os plugins do Paper e os dados deles não vão junto.',
			},
			{
				q: 'Quais servidores de Minecraft rodam sem Java?',
				a: 'Calcite (Calx), Pumpkin (Rust) e Basalt (C++). Os outros seis desta página precisam do Java 25 a partir do Minecraft 26.1.',
			},
			{
				q: 'O mesmo servidor pode rodar plugins do Paper e mods?',
				a: 'O [Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) pode carregar alguns plugins do Paper junto com mods de servidor do Fabric, NeoForge e Forge. Teste cada plugin e mod antes de migrar. O Paper não carrega mods, e o Fabric e o NeoForge não carregam plugins do Paper. O [Arclight](https://github.com/IzzelAliz/Arclight) é um projeto separado que dá aos carregadores de mods suporte a plugins do Bukkit. Confira se ele é compatível com a sua versão do Minecraft.',
			},
			{
				q: 'Jogadores de Bedrock podem entrar?',
				a: 'Sim, com um plugin: o [Geyser](https://geysermc.org/) no Paper e o [Bedrock Bridge](/plugins/bedrock) no Calcite. O Bedrock Bridge precisa do Java 21, e você tem que desativar os reinícios que mantêm os jogadores conectados. O [Pumpkin](https://pumpkinmc.org/) permite que eles entrem sem plugin, mas o site dele diz que ainda não está pronto. O [Basalt](https://basaltmc.org/docs/server/compatibility) aceita Bedrock nativamente, mas não verifica a identidade dos jogadores do Bedrock. `/ban`, `/whitelist` e `max-players` não impedem a entrada deles.',
			},
		],
	},
};
