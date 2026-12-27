import type { ToolsDict } from './tools';

export const TOOLS_DE: ToolsDict = {
	save: '{file} herunterladen',
	withCalcite: 'Calcite mit diesen Einstellungen herunterladen',
	motd: {
		title: 'MOTD-Editor für Minecraft',
		full: 'MOTD-Editor für Minecraft mit Farben, Formatierung und Server-Icon',
		description: 'Schreibe die MOTD eines Minecraft-Servers mit Farben und Formatierung, sieh sie wie in der Serverliste und erstelle das Server-Icon mit 64 × 64 Pixeln.',
		use: 'Ersetze die Zeile motd in server.properties durch diese, lege server-icon.png in denselben Ordner, falls du ein Icon erstellt hast, und starte den Server neu.',
	},
	properties: {
		title: 'Generator für server.properties',
		full: 'Generator für server.properties für Minecraft: Java Edition',
		description: 'Erstelle eine server.properties für jeden Server für Minecraft: Java Edition: Spielmodus, Schwierigkeit, Welt, Whitelist und MOTD. Erstellt auch ops.json.',
	},
	pregen: {
		title: 'Rechner für die Vorgenerierung',
		full: 'Rechner für die Vorgenerierung in Minecraft: Chunks, Dauer, Speicherplatz',
		description: 'Wie viele Chunks in einem Radius oder einer Weltgrenze liegen, wie lange ihre Vorgenerierung dauert und wie viel Speicherplatz sie je Dimension brauchen.',
		area: 'Gebiet',
		radius: 'Radius',
		border: 'Weltgrenze',
		radiusBlocks: 'Radius in Blöcken',
		borderBlocks: 'Weltgrenze in Blöcken, von Seite zu Seite',
		threads: 'Generator-Threads',
		own: 'Eigene Chunks pro Sekunde',
		yours: 'Eigene',
		chunks: 'Chunks',
		time: 'Dauer',
		timeNote: 'Die Geschwindigkeiten wurden in der Oberwelt auf einem {cpu} mit {os} gemessen. Andere Prozessoren, Laufwerke und Spieler auf dem Server ändern sie.',
		disk: 'Speicherplatz',
		diskNote: 'Gemessen an neuen Welten von Calcite {version}. Der Bedarf wächst, wenn Spieler bauen und erkunden.',
		overworld: 'Oberwelt',
		nether: 'Nether',
		end: 'Ende',
		commands: 'Befehle',
	},
};
