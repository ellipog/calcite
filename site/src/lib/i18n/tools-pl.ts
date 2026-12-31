import type { ToolsDict } from './tools';

export const TOOLS_PL: ToolsDict = {
	save: 'Pobierz {file}',
	withCalcite: 'Pobierz Calcite z tymi ustawieniami',
	motd: {
		title: 'Edytor MOTD do Minecrafta',
		full: 'Edytor MOTD do Minecrafta z kolorami, formatowaniem i ikoną serwera',
		description: 'Napisz MOTD serwera Minecraft z kolorami i formatowaniem, zobacz je tak, jak pokazuje je lista serwerów, i przygotuj ikonę serwera 64 × 64.',
		use: 'Zastąp tym wierszem wiersz motd w pliku server.properties, umieść server-icon.png w tym samym folderze, jeśli masz ikonę, i uruchom serwer ponownie.',
	},
	properties: {
		title: 'Generator server.properties',
		full: 'Generator server.properties dla serwerów Minecraft: Java Edition',
		description: 'Przygotuj plik server.properties dla dowolnego serwera Minecraft: Java Edition: tryb gry, poziom trudności, świat, białą listę i MOTD. Tworzy też ops.json.',
	},
	pregen: {
		title: 'Kalkulator wstępnego generowania',
		full: 'Kalkulator wstępnego generowania Minecrafta: chunki, czas i miejsce na dysku',
		description: 'Ile chunków mieści się w promieniu lub granicy świata, jak długo trwa ich wstępne generowanie i ile miejsca na dysku zajmują w każdym wymiarze.',
		area: 'Obszar',
		radius: 'Promień',
		border: 'Granica świata',
		radiusBlocks: 'Promień w blokach',
		borderBlocks: 'Granica świata w blokach, od boku do boku',
		threads: 'Wątki generatora',
		own: 'Własna liczba chunków na sekundę',
		yours: 'Własna',
		chunks: 'Chunki',
		time: 'Czas',
		timeNote: 'Szybkość zmierzono w świecie podstawowym na procesorze {cpu} z systemem {os}. Zmieniają ją inny procesor, inny dysk i obecność graczy.',
		disk: 'Miejsce na dysku',
		diskNote: 'Zmierzono na nowych światach utworzonych przez Calcite {version}. Rośnie, gdy gracze budują i zwiedzają świat.',
		overworld: 'Świat podstawowy',
		nether: 'Nether',
		end: 'End',
		commands: 'Polecenia',
	},
};
