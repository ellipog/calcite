import type { ToolsDict } from './tools';

export const TOOLS_ES: ToolsDict = {
	save: 'Descargar {file}',
	withCalcite: 'Descargar Calcite con estos ajustes',
	motd: {
		title: 'Editor de MOTD para Minecraft',
		full: 'Editor de MOTD para Minecraft con colores, formatos e icono',
		description: 'Escribe el MOTD de un servidor de Minecraft con colores y formatos, míralo como sale en la lista de servidores y crea el icono de 64 × 64.',
		use: 'Sustituye la línea motd de server.properties por esta, pon server-icon.png en la misma carpeta si has creado un icono y reinicia el servidor.',
	},
	properties: {
		title: 'Generador de server.properties',
		full: 'Generador de server.properties para Minecraft: Java Edition',
		description: 'Crea un server.properties para cualquier servidor de Minecraft: Java Edition: modo de juego, dificultad, mundo, whitelist y MOTD. También crea ops.json.',
	},
	pregen: {
		title: 'Calculadora de pregeneración',
		full: 'Calculadora de pregeneración de Minecraft: chunks, tiempo y disco',
		description: 'Cuántos chunks caben en un radio o en el borde del mundo, cuánto se tarda en pregenerarlos y cuánto espacio en disco ocupan en cada dimensión.',
		area: 'Área',
		radius: 'Radio',
		border: 'Borde del mundo',
		radiusBlocks: 'Radio en bloques',
		borderBlocks: 'Borde del mundo en bloques, de lado a lado',
		threads: 'Hilos del generador',
		own: 'Tus propios chunks por segundo',
		yours: 'El tuyo',
		chunks: 'Chunks',
		time: 'Tiempo',
		timeNote: 'Las velocidades se midieron en el Overworld con un {cpu} y {os}. Cambian con otros procesadores, otros discos y jugadores conectados.',
		disk: 'Espacio en disco',
		diskNote: 'Medido en mundos nuevos creados por Calcite {version}. Crece cuando los jugadores construyen y exploran.',
		overworld: 'Overworld',
		nether: 'Nether',
		end: 'End',
		commands: 'Comandos',
	},
};
