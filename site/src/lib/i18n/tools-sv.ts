import type { ToolsDict } from './tools';

export const TOOLS_SV: ToolsDict = {
	save: 'Ladda ner {file}',
	withCalcite: 'Ladda ner Calcite med de här inställningarna',
	motd: {
		title: 'MOTD-redigerare för Minecraft',
		full: 'MOTD-redigerare för Minecraft med färger, format och serverikon',
		description: 'Skriv en Minecraft-servers MOTD med färger och format, se den som serverlistan visar den och gör serverikonen på 64 × 64. För alla Java Edition-servrar.',
		use: 'Ersätt raden motd i server.properties med den här, lägg server-icon.png i samma mapp om du har gjort en ikon och starta om servern.',
	},
	properties: {
		title: 'Generator för server.properties',
		full: 'Generator för server.properties till Minecraft: Java Edition',
		description: 'Gör en server.properties-fil till valfri Minecraft: Java Edition-server: spelläge, svårighetsgrad, värld, vitlista och MOTD. Gör ops.json också.',
	},
	pregen: {
		title: 'Kalkylator för förgenerering',
		full: 'Kalkylator för förgenerering i Minecraft: chunkar, tid och diskutrymme',
		description: 'Se hur många chunkar som ryms inom en radie eller världsgräns, hur lång tid de tar att förgenerera och hur mycket diskutrymme de behöver i varje dimension.',
		area: 'Område',
		radius: 'Radie',
		border: 'Världsgräns',
		radiusBlocks: 'Radie i block',
		borderBlocks: 'Världsgräns i block, från sida till sida',
		threads: 'Generatortrådar',
		own: 'Dina egna chunkar per sekund',
		yours: 'Din',
		chunks: 'Chunkar',
		time: 'Tid',
		timeNote: 'Hastigheterna är uppmätta i Övervärlden på en {cpu} med {os}. Andra processorer, diskar och inloggade spelare ändrar dem.',
		disk: 'Diskutrymme',
		diskNote: 'Uppmätt på nya världar som Calcite {version} har skapat. Det växer när spelarna bygger och utforskar.',
		overworld: 'Övervärlden',
		nether: 'Nether',
		end: 'End',
		commands: 'Kommandon',
	},
};
