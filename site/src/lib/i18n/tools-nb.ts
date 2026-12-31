import type { ToolsDict } from './tools';

export const TOOLS_NB: ToolsDict = {
	save: 'Last ned {file}',
	withCalcite: 'Last ned Calcite med disse innstillingene',
	motd: {
		title: 'MOTD-editor for Minecraft',
		full: 'MOTD-editor for Minecraft med farger, formater og serverikon',
		description: 'Skriv MOTD-en til en Minecraft-server med farger og formater, se den slik serverlisten viser den, og lag serverikonet på 64 × 64. For alle Java Edition-servere.',
		use: 'Bytt ut motd-linjen i server.properties med denne, legg server-icon.png i samme mappe hvis du har laget et ikon, og start serveren på nytt.',
	},
	properties: {
		title: 'Generator for server.properties',
		full: 'Generator for server.properties til Minecraft: Java Edition',
		description: 'Lag en server.properties-fil til alle slags Minecraft: Java Edition-servere: spillmodus, vanskelighetsgrad, verden, hviteliste og MOTD. Lager også ops.json.',
	},
	pregen: {
		title: 'Kalkulator for forhåndsgenerering',
		full: 'Kalkulator for forhåndsgenerering i Minecraft: chunker, tid og diskplass',
		description: 'Se hvor mange chunker det er innenfor en radius eller verdensgrense, hvor lang tid de tar å forhåndsgenerere, og hvor mye diskplass de trenger i hver dimensjon.',
		area: 'Område',
		radius: 'Radius',
		border: 'Verdensgrense',
		radiusBlocks: 'Radius i blokker',
		borderBlocks: 'Verdensgrense i blokker, fra side til side',
		threads: 'Generatortråder',
		own: 'Dine egne chunker i sekundet',
		yours: 'Din',
		chunks: 'Chunker',
		time: 'Tid',
		timeNote: 'Hastighetene er målt i Oververdenen på en {cpu} med {os}. Andre prosessorer, disker og spillere som er pålogget, endrer dem.',
		disk: 'Diskplass',
		diskNote: 'Målt på nye verdener laget av Calcite {version}. Det blir mer når spillerne bygger og utforsker.',
		overworld: 'Oververdenen',
		nether: 'Nether',
		end: 'Enden',
		commands: 'Kommandoer',
	},
};
