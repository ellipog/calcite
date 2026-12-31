import type { CompareDict } from './compare';

export const COMPARE_NB: CompareDict = {
	title: 'Programvare for Minecraft-servere',
	full: 'Programvare for Minecraft-servere: sammenligning av Paper, Fabric, Calcite og flere',
	description: 'Hvilken Minecraft-server du bør velge: Vanilla, Paper, Purpur, Folia, Fabric, NeoForge, Pumpkin, Basalt eller Calcite, og hvilke plugins og mods hver av dem kjører.',
	lead: 'Hva som passer for deg, kommer an på hva du vil kjøre: plugins, mods eller ren vanilla. Her er ni servere for Minecraft: Java Edition. Vi lager en av dem, Calcite.',
	checked: 'Sjekket {date}',
	nav: 'Serverprogramvare',
	picks: {
		title: 'Hvilken du bør velge',
		items: [
			{
				want: 'Du vil ha vanilla-survival, og omstarter som ikke kicker noen',
				pick: '[Calcite](/)',
				text: 'Calcite er laget for å oppføre seg akkurat som vanilla, og [vi sammenligner den med Mojangs egen server](/docs/vanilla) for å sjekke det. På Linux og macOS forblir spillerne tilkoblet [når den starter på nytt, oppdateres eller krasjer](/docs/hosting). Den er ny: 1.0 kom 26. desember 2026.',
			},
			{
				want: 'Du vil ha plugins som allerede finnes for Paper, Spigot eller Bukkit',
				pick: '[Paper](https://papermc.io/software/paper)',
				text: 'De fleste Minecraft-plugins er laget for disse tre, og Paper kjører dem. Den er laget for å være raskere enn vanilla, og endrer noe av det vanilla gjør. Dokumentasjonen sier at [den ikke kan bli helt lik vanilla](https://docs.papermc.io/paper/vanilla/).',
			},
			{
				want: 'Du vil lage plugins, eller ha plugins som endrer selve spillet',
				pick: '[Calcite](/plugins)',
				text: 'Plugins til Calcite kan legge til blokker, items og verdener, og [bytte ut terreng, mob-AI, kamp eller redstone](/docs/providers). Du skriver dem i Calx og kan [laste dem inn på nytt mens folk spiller](/docs/reloading), og en plugin laget for 1.0 virker i alle 1.x-versjoner. Det finnes langt færre enn til Paper. Vi lager et verktøy som konverterer Paper-plugins, men det er ikke ute ennå.',
			},
			{
				want: 'Du vil ha mods',
				pick: '[Fabric](https://fabricmc.net/use/server/), [NeoForge](https://neoforged.net/) eller [Calcite](/plugins/create)',
				text: 'Skal du ha en modpack, velger du Fabric eller NeoForge, alt etter hva modsene i den er laget for. Calcite laster ikke mods, men en mod kan porteres til den som en plugin. Den første store er [Create Onward](/plugins/create), en uoffisiell portert versjon av Create med tog og bevegelige maskiner. Spillerne trenger [Fabric-modden som hører til](https://github.com/ellipog/create-onward/releases/latest).',
			},
			{
				want: 'Du har mange spillere som er langt fra hverandre',
				pick: '[Calcite](/) eller [Folia](https://papermc.io/software/folia)',
				text: 'Begge bruker flere tråder. Calcite genererer chunker på egne tråder, og [med minst tre prosessorer](/docs/configuration#multithreading) kjører også spawning av mobs, vekst og vær på flere. Mobene beveger seg fortsatt på én tråd. Folia, som bygger på Paper, kjører alt i et område på en egen tråd, også mobene. Dokumentasjonen anbefaler [minst 16 kjerner og lister opp kommandoene som er slått av](https://docs.papermc.io/folia/faq/), blant annet `/scoreboard` og `/function`, og den laster bare plugins som er merket for Folia. Vi har ikke målt hvilken av dem som tåler flest spillere.',
			},
			{
				want: 'Du vil ha Java- og Bedrock-spillere på samme server',
				pick: '[Paper](https://papermc.io/software/paper) eller [Calcite](/plugins/bedrock)',
				text: 'Begge trenger en plugin. Paper har [Geyser](https://geysermc.org/). Calcite har [Bedrock Bridge](/plugins/bedrock), som kjører Geyser inne i serveren. Den er en forhåndsversjon, krever Java 21, og du må slå av omstartene som holder spillerne tilkoblet. [Basalt](https://basaltmc.org/docs/server/compatibility) har innebygd støtte for Bedrock, men bekrefter ikke identiteten til Bedrock-spillere. `/ban`, `/whitelist` og `max-players` hindrer dem ikke i å logge inn.',
			},
			{
				want: 'Du vil ha Paper med flere innstillinger',
				pick: '[Purpur](https://purpurmc.org/)',
				text: 'Purpur bygger på Paper og kjører de samme pluginene. Den har mange flere innstillinger for hvordan spillet oppfører seg. Endrer du ingen av dem, [gjør den det samme som Paper](https://purpurmc.org/docs/purpur/faq/).',
			},
			{
				want: 'Du vil ha Mojangs egen server',
				pick: '[Vanilla](https://www.minecraft.net/download/server)',
				text: 'Den får nye Minecraft-versjoner først. Den kjører datapacks, men ikke plugins eller mods.',
			},
		],
	},
	table: {
		title: 'Side om side',
		columns: ['Server', 'Plugins', 'Mods', 'Oppfører seg som vanilla', 'Minecraft 26.4.1', 'Trenger Java', 'Lisens'],
		rows: [
			['Vanilla', 'Nei', 'Nei', 'Ja', 'Ja', 'Java 25', 'Mojangs EULA'],
			['Paper', 'Paper, Spigot og Bukkit', 'Nei', 'Stort sett', 'Betaversjoner', 'Java 25', 'GPL-3.0'],
			['Purpur', 'De samme som Paper', 'Nei', 'Stort sett', 'Eksperimentelle versjoner', 'Java 25', 'MIT, med Papers GPL-3.0'],
			['Folia', 'Bare de som er merket for Folia', 'Nei', 'Stort sett', 'Nei, 26.3', 'Java 25', 'GPL-3.0'],
			['Fabric', 'Nei', 'Fabric', 'Ja, til en mod endrer det', 'Ja', 'Java 25', 'Apache-2.0'],
			['NeoForge', 'Nei', 'NeoForge', 'Kommer an på modsene', 'Betaversjoner', 'Java 25', 'LGPL-2.1'],
			['Pumpkin', 'Egne, og noen Paper-plugins', 'Nei', 'Ikke ferdig', 'Ja', 'Nei', 'GPL-3.0'],
			['Basalt', 'Lua, Wasm, noen Bukkit-, Spigot- og Paper-plugins via Shim', 'Fabric, NeoForge, Forge (servermodder)', 'Ikke ferdig', 'Ja', 'Nei', 'GPL-3.0'],
			['Calcite', 'Egne, native eller Wasm', 'Porterte mods, som Create', 'Ja', 'Ja', 'Nei', 'MIT'],
		],
	},
	speed: {
		title: 'Hvor fort verdenen genereres',
		text: 'Nye chunker i sekundet i en vanilla-verden, på en {cpu} med {os}, medianen av 3 kjøringer. Høyere er raskere. Calcite kjørte Minecraft 26.4.1, Pumpkin 26.4 og de andre 26.3. Vi har kjørt testene selv, og [benchmark-siden](/benchmarks) forteller hvordan. Vi har ikke sammenlignet hvor lang tid en tick tar, så dette sier ikke hvilken server som tåler flest spillere.',
		server: 'Server',
		threads: (n) => (n === 1 ? '1 tråd' : `${n} tråder`),
		c2me: 'Fabric med C2ME',
	},
	questions: {
		title: 'Spørsmål',
		items: [
			{
				q: 'Kan Calcite kjøre Paper-plugins?',
				a: 'Ikke ennå. Vi lager et verktøy som konverterer plugins laget for Paper, Spigot og Bukkit, men det er ikke ute. Trenger serveren din dem i dag, bør du bruke Paper. Calcite har [sine egne plugins](/plugins), som du installerer med `/plugin install`.',
			},
			{
				q: 'Hvordan skiller Calcites plugins seg fra Papers?',
				a: 'Plugins til Calcite kan legge til egne blokker, items og mobs, og [bytte ut kamp, spawning, loot og handler fra vanilla](/docs/providers), i tillegg til terreng og mob-AI. Alt dette ligger i plugin-API-et, og en plugin laget for 1.0 virker i alle 1.x-versjoner. En Paper-plugin som trenger mer enn API-et til Paper, bruker den interne koden i Minecraft, og [ifølge dokumentasjonen til Paper](https://docs.papermc.io/paper/dev/internals/) kan den slutte å virke med en ny Minecraft-versjon. Calcite [bytter til en ny versjon av en plugin mens folk spiller](/docs/reloading). [Dokumentasjonen til Paper](https://docs.papermc.io/paper/reference/commands/) sier at du heller skal starte serveren på nytt. Paper har langt flere plugins å velge mellom.',
			},
			{
				q: 'Kan en Minecraft-server starte på nytt uten å kicke spillerne?',
				a: 'Calcite kan det, på Linux og macOS. Den nye prosessen tar over tilkoblingene, så spillerne blir i verdenen og merker bare en kort pause. [Det tok 0,14 sekunder](/docs/hosting#how-long-it-takes) med to spillere i en liten verden, og tar lengre tid når det er mer å lagre. [Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) kan også holde spillerne tilkoblet under omstart. En proxy som [Velocity](https://papermc.io/software/velocity) kan flytte spillerne til en annen server mens den ene starter på nytt. Guiden har [stegene for hver måte](/docs/restart-without-kicking).',
			},
			{
				q: 'Kan en server kjøre Create og plugins samtidig?',
				a: 'På Calcite kjører Create som en plugin ved siden av de andre: [Create Onward](/plugins/create), en uoffisiell portert versjon. Spillerne trenger [Fabric-modden som hører til](https://github.com/ellipog/create-onward/releases/latest). Create selv er en mod for NeoForge, som ikke laster Paper-plugins. Guiden har [stegene, og to andre måter](/docs/create-server).',
			},
			{
				q: 'Kan jeg flytte verdenen min fra vanilla eller Paper til Calcite?',
				a: 'Ja, og tilbake igjen. Stopp serveren og ta sikkerhetskopi først, og følg så [stegene for å flytte en verden](/docs/vanilla#moving-a-world). Paper-plugins og dataene deres blir ikke med.',
			},
			{
				q: 'Hvilke Minecraft-servere kjører uten Java?',
				a: 'Calcite (Calx), Pumpkin (Rust) og Basalt (C++). De seks andre på denne siden trenger Java 25 for Minecraft 26.1 og nyere.',
			},
			{
				q: 'Kan én server kjøre både Paper-plugins og mods?',
				a: '[Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) kan laste noen Paper-plugins sammen med servermodder for Fabric, NeoForge og Forge. Sjekk hver plugin og mod før du bytter. Paper laster ikke mods, og Fabric og NeoForge laster ikke Paper-plugins. [Arclight](https://github.com/IzzelAliz/Arclight) er et separat prosjekt som gir mod loadere støtte for Bukkit-plugins. Sjekk at det støtter Minecraft-versjonen din.',
			},
			{
				q: 'Kan Bedrock-spillere bli med?',
				a: 'Ja, med en plugin: [Geyser](https://geysermc.org/) på Paper og [Bedrock Bridge](/plugins/bedrock) på Calcite. Bedrock Bridge krever Java 21, og du må slå av omstartene som holder spillerne tilkoblet. [Pumpkin](https://pumpkinmc.org/) slipper dem inn uten plugin, men nettsiden deres sier at den ikke er ferdig. [Basalt](https://basaltmc.org/docs/server/compatibility) har innebygd støtte for Bedrock, men bekrefter ikke identiteten til Bedrock-spillere. `/ban`, `/whitelist` og `max-players` hindrer dem ikke i å logge inn.',
			},
		],
	},
};
