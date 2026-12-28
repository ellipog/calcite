import type { ToolsDict } from './tools';

export const TOOLS_PT: ToolsDict = {
	save: 'Baixar {file}',
	withCalcite: 'Baixar o Calcite com estas configurações',
	motd: {
		title: 'Editor de MOTD para Minecraft',
		full: 'Editor de MOTD para Minecraft com cores, formatos e ícone',
		description: 'Escreva o MOTD de um servidor de Minecraft com cores e formatos, veja como ele aparece na lista de servidores e crie o ícone de 64 × 64.',
		use: 'Troque a linha motd do server.properties por esta, coloque o server-icon.png na mesma pasta se você criou um ícone e reinicie o servidor.',
	},
	properties: {
		title: 'Gerador de server.properties',
		full: 'Gerador de server.properties para Minecraft: Java Edition',
		description: 'Crie um server.properties para qualquer servidor de Minecraft: Java Edition: modo de jogo, dificuldade, mundo, whitelist e MOTD. Também cria o ops.json.',
	},
	pregen: {
		title: 'Calculadora de pré-geração',
		full: 'Calculadora de pré-geração do Minecraft: chunks, tempo e disco',
		description: 'Quantos chunks cabem em um raio ou na borda do mundo, quanto tempo leva para pré-gerá-los e quanto espaço em disco eles ocupam em cada dimensão.',
		area: 'Área',
		radius: 'Raio',
		border: 'Borda do mundo',
		radiusBlocks: 'Raio em blocos',
		borderBlocks: 'Borda do mundo em blocos, de lado a lado',
		threads: 'Threads do gerador',
		own: 'Seus próprios chunks por segundo',
		yours: 'O seu',
		chunks: 'Chunks',
		time: 'Tempo',
		timeNote: 'As velocidades foram medidas no Overworld em um {cpu} com {os}. Outros processadores, outros discos e jogadores online mudam esses valores.',
		disk: 'Espaço em disco',
		diskNote: 'Medido em mundos novos criados pelo Calcite {version}. Aumenta conforme os jogadores constroem e exploram.',
		overworld: 'Overworld',
		nether: 'Nether',
		end: 'End',
		commands: 'Comandos',
	},
};
