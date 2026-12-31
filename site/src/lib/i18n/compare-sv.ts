import type { CompareDict } from './compare';

export const COMPARE_SV: CompareDict = {
	title: 'Programvara för Minecraft-servrar',
	full: 'Programvara för Minecraft-servrar: jämförelse av Paper, Fabric, Calcite och fler',
	description: 'Vilken Minecraft-server du bör välja: Vanilla, Paper, Purpur, Folia, Fabric, NeoForge, Pumpkin, Basalt eller Calcite, och vilka pluginer och moddar var och en kör.',
	lead: 'Vad som passar dig beror på vad du vill köra: pluginer, moddar eller ren vanilla. Här är nio servrar för Minecraft: Java Edition. Vi gör en av dem, Calcite.',
	checked: 'Kontrollerat {date}',
	nav: 'Serverprogramvara',
	picks: {
		title: 'Vilken du bör välja',
		items: [
			{
				want: 'Du vill spela överlevnad som i vanilla, och ha omstarter som inte sparkar ut någon',
				pick: '[Calcite](/)',
				text: 'Calcite är gjord för att bete sig precis som vanilla, och [vi jämför den med Mojangs egen server](/docs/vanilla) för att kontrollera det. På Linux och macOS förblir spelarna anslutna [när den startar om, uppdateras eller kraschar](/docs/hosting). Den är ny: 1.0 kom den 26 december 2026.',
			},
			{
				want: 'Du vill ha pluginer som redan finns för Paper, Spigot eller Bukkit',
				pick: '[Paper](https://papermc.io/software/paper)',
				text: 'De flesta Minecraft-pluginer är gjorda för de här tre, och Paper kör dem. Den är gjord för att vara snabbare än vanilla, och ändrar en del av det vanilla gör. Dokumentationen säger att [den inte kan bli helt lik vanilla](https://docs.papermc.io/paper/vanilla/).',
			},
			{
				want: 'Du vill göra pluginer, eller ha pluginer som ändrar själva spelet',
				pick: '[Calcite](/plugins)',
				text: 'Pluginer till Calcite kan lägga till block, föremål och världar, och [byta ut terräng, mobb-AI, strid eller redstone](/docs/providers). Du skriver dem i Calx och kan [ladda om dem medan folk spelar](/docs/reloading), och en plugin gjord för 1.0 fungerar i alla 1.x-versioner. Det finns långt färre än till Paper. Vi gör ett verktyg som konverterar Paper-pluginer, men det är inte ute än.',
			},
			{
				want: 'Du vill ha moddar',
				pick: '[Fabric](https://fabricmc.net/use/server/), [NeoForge](https://neoforged.net/) eller [Calcite](/plugins/create)',
				text: 'Ska du ha ett modpack väljer du Fabric eller NeoForge, beroende på vad moddarna i det är gjorda för. Calcite läser inte in moddar, men en modd kan portas till den som en plugin. Den första stora är [Create Onward](/plugins/create), en inofficiell porterad version av Create med tåg och rörliga maskiner. Spelarna behöver [den tillhörande Fabric-modden](https://github.com/ellipog/create-onward/releases/latest).',
			},
			{
				want: 'Du har många spelare som är långt ifrån varandra',
				pick: '[Calcite](/) eller [Folia](https://papermc.io/software/folia)',
				text: 'Båda använder flera trådar. Calcite genererar chunkar på egna trådar, och [med tre processorer eller fler](/docs/configuration#multithreading) körs även spawning av mobbar, grödornas tillväxt och väder på flera. Mobbarna rör sig fortfarande på en tråd. Folia, som bygger på Paper, kör allt i ett område på en egen tråd, även mobbarna. Dokumentationen rekommenderar [minst 16 kärnor och listar kommandona som är avstängda](https://docs.papermc.io/folia/faq/), bland annat `/scoreboard` och `/function`, och den läser bara in pluginer som är märkta för Folia. Vi har inte mätt vilken av dem som klarar flest spelare.',
			},
			{
				want: 'Du vill ha Java- och Bedrock-spelare på samma server',
				pick: '[Paper](https://papermc.io/software/paper) eller [Calcite](/plugins/bedrock)',
				text: 'Båda behöver en plugin. Paper har [Geyser](https://geysermc.org/). Calcite har [Bedrock Bridge](/plugins/bedrock), som kör Geyser inne i servern. Den är en förhandsversion, kräver Java 21, och du måste stänga av omstarterna som håller spelarna anslutna. [Basalt](https://basaltmc.org/docs/server/compatibility) har inbyggt stöd för Bedrock men kontrollerar inte Bedrock-spelarnas identitet. `/ban`, `/whitelist` och `max-players` hindrar dem inte från att ansluta.',
			},
			{
				want: 'Du vill ha Paper med fler inställningar',
				pick: '[Purpur](https://purpurmc.org/)',
				text: 'Purpur bygger på Paper och kör samma pluginer. Den har många fler inställningar för hur spelet beter sig. Ändrar du ingen av dem [gör den samma sak som Paper](https://purpurmc.org/docs/purpur/faq/).',
			},
			{
				want: 'Du vill ha Mojangs egen server',
				pick: '[Vanilla](https://www.minecraft.net/download/server)',
				text: 'Den får nya Minecraft-versioner först. Den kör datapaket, men inte pluginer eller moddar.',
			},
		],
	},
	table: {
		title: 'Sida vid sida',
		columns: ['Server', 'Pluginer', 'Moddar', 'Beter sig som vanilla', 'Minecraft 26.4.1', 'Kräver Java', 'Licens'],
		rows: [
			['Vanilla', 'Nej', 'Nej', 'Ja', 'Ja', 'Java 25', 'Mojangs EULA'],
			['Paper', 'Paper, Spigot och Bukkit', 'Nej', 'I stort sett', 'Betaversioner', 'Java 25', 'GPL-3.0'],
			['Purpur', 'Samma som Paper', 'Nej', 'I stort sett', 'Experimentella versioner', 'Java 25', 'MIT, med Papers GPL-3.0'],
			['Folia', 'Bara de som är märkta för Folia', 'Nej', 'I stort sett', 'Nej, 26.3', 'Java 25', 'GPL-3.0'],
			['Fabric', 'Nej', 'Fabric', 'Ja, tills en modd ändrar det', 'Ja', 'Java 25', 'Apache-2.0'],
			['NeoForge', 'Nej', 'NeoForge', 'Beror på moddarna', 'Betaversioner', 'Java 25', 'LGPL-2.1'],
			['Pumpkin', 'Egna, och vissa Paper-pluginer', 'Nej', 'Inte färdig', 'Ja', 'Nej', 'GPL-3.0'],
			['Basalt', 'Lua, Wasm, vissa insticksprogram för Bukkit, Spigot och Paper via Shim', 'Fabric, NeoForge, Forge (servermoddar)', 'Inte färdig', 'Ja', 'Nej', 'GPL-3.0'],
			['Calcite', 'Egna, native eller Wasm', 'Porterade moddar, som Create', 'Ja', 'Ja', 'Nej', 'MIT'],
		],
	},
	speed: {
		title: 'Hur snabbt världen genereras',
		text: 'Nya chunkar per sekund i en vanilla-värld, på en {cpu} med {os}, medianen av 3 körningar. Högre är snabbare. Calcite körde Minecraft 26.4.1, Pumpkin 26.4 och de andra 26.3. Vi har kört testerna själva, och [benchmarksidan](/benchmarks) berättar hur. Vi har inte jämfört hur lång tid en tick tar, så det här säger inte vilken server som klarar flest spelare.',
		server: 'Server',
		threads: (n) => (n === 1 ? '1 tråd' : `${n} trådar`),
		c2me: 'Fabric med C2ME',
	},
	questions: {
		title: 'Frågor',
		items: [
			{
				q: 'Kan Calcite köra Paper-pluginer?',
				a: 'Inte än. Vi gör ett verktyg som konverterar pluginer gjorda för Paper, Spigot och Bukkit, men det är inte ute. Behöver din server dem i dag bör du använda Paper. Calcite har [sina egna pluginer](/plugins), som du installerar med `/plugin install`.',
			},
			{
				q: 'Hur skiljer sig Calcites pluginer från Papers?',
				a: 'Pluginer till Calcite kan lägga till egna block, föremål och mobbar, och [byta ut strid, spawning, loot och handel från vanilla](/docs/providers), liksom terräng och mobb-AI. Allt det finns i plugin-API:t, och en plugin gjord för 1.0 fungerar i alla 1.x-versioner. En Paper-plugin som behöver mer än Papers API använder Minecrafts interna kod och kan [enligt Papers dokumentation](https://docs.papermc.io/paper/dev/internals/) sluta fungera med en ny Minecraft-version. Calcite [byter till en ny version av en plugin medan folk spelar](/docs/reloading). [Papers dokumentation](https://docs.papermc.io/paper/reference/commands/) säger att du i stället ska starta om servern. Paper har långt fler pluginer att välja bland.',
			},
			{
				q: 'Kan en Minecraft-server starta om utan att sparka ut spelarna?',
				a: 'Calcite kan det, på Linux och macOS. Den nya processen tar över anslutningarna, så spelarna är kvar i världen och märker bara en kort paus. [Det tog 0,14 sekunder](/docs/hosting#how-long-it-takes) med två spelare i en liten värld, och tar längre tid när det finns mer att spara. [Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) kan också hålla spelarna anslutna under en omstart. En proxy som [Velocity](https://papermc.io/software/velocity) kan flytta spelarna till en annan server medan den ena startar om. Guiden har [stegen för varje sätt](/docs/restart-without-kicking).',
			},
			{
				q: 'Kan en server köra Create och pluginer samtidigt?',
				a: 'På Calcite körs Create som en plugin bredvid de andra: [Create Onward](/plugins/create), en inofficiell porterad version. Spelarna behöver [den tillhörande Fabric-modden](https://github.com/ellipog/create-onward/releases/latest). Create i sig är en modd för NeoForge, som inte läser in Paper-pluginer. Guiden har [stegen, och två andra sätt](/docs/create-server).',
			},
			{
				q: 'Kan jag flytta min värld från vanilla eller Paper till Calcite?',
				a: 'Ja, och tillbaka igen. Stoppa servern och ta en säkerhetskopia först, och följ sedan [stegen för att flytta en värld](/docs/vanilla#moving-a-world). Paper-pluginer och deras data följer inte med.',
			},
			{
				q: 'Vilka Minecraft-servrar körs utan Java?',
				a: 'Calcite (Calx), Pumpkin (Rust) och Basalt (C++). De sex andra på den här sidan behöver Java 25 för Minecraft 26.1 och senare.',
			},
			{
				q: 'Kan en och samma server köra både Paper-pluginer och moddar?',
				a: '[Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) kan läsa in vissa Paper-pluginer tillsammans med servermoddar för Fabric, NeoForge och Forge. Testa varje plugin och modd innan du byter. Paper läser inte in moddar, och Fabric och NeoForge läser inte in Paper-pluginer. [Arclight](https://github.com/IzzelAliz/Arclight) är ett separat projekt som ger mod loaders stöd för Bukkit-pluginer. Kontrollera att det stöder din Minecraft-version.',
			},
			{
				q: 'Kan Bedrock-spelare vara med?',
				a: 'Ja, med en plugin: [Geyser](https://geysermc.org/) på Paper och [Bedrock Bridge](/plugins/bedrock) på Calcite. Bedrock Bridge kräver Java 21, och du måste stänga av omstarterna som håller spelarna anslutna. [Pumpkin](https://pumpkinmc.org/) släpper in dem utan plugin, men deras webbplats säger att den inte är färdig. [Basalt](https://basaltmc.org/docs/server/compatibility) har inbyggt stöd för Bedrock men kontrollerar inte Bedrock-spelarnas identitet. `/ban`, `/whitelist` och `max-players` hindrar dem inte från att ansluta.',
			},
		],
	},
};
