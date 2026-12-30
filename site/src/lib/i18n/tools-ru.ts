import type { ToolsDict } from './tools';

export const TOOLS_RU: ToolsDict = {
	save: 'Скачать {file}',
	withCalcite: 'Скачать Calcite с этими настройками',
	motd: {
		title: 'Редактор MOTD для Minecraft',
		full: 'Редактор MOTD для Minecraft с цветами, форматированием и значком сервера',
		description: 'Оформите описание сервера Minecraft (MOTD), выберите цвета и начертания, проверьте вид в списке серверов и создайте значок 64 × 64 для Java Edition.',
		use: 'Замените строку motd в файле server.properties на эту. Если вы создали значок, положите server-icon.png в ту же папку. Перезапустите сервер.',
	},
	properties: {
		title: 'Генератор server.properties',
		full: 'Генератор server.properties для серверов Minecraft: Java Edition',
		description: 'Создайте server.properties и ops.json для Minecraft: Java Edition. Настройте режим игры, сложность, мир, белый список, дальность прорисовки и MOTD.',
	},
	pregen: {
		title: 'Калькулятор предгенерации',
		full: 'Расчёт числа чанков, времени и места на диске для предгенерации мира Minecraft',
		description: 'Узнайте, сколько чанков в заданном радиусе или в границах мира, сколько времени займёт предгенерация и сколько места потребуется для каждого измерения.',
		area: 'Область',
		radius: 'Радиус',
		border: 'Граница мира',
		radiusBlocks: 'Радиус в блоках',
		borderBlocks: 'Ширина мира от края до края в блоках',
		threads: 'Потоки генерации',
		own: 'Ваша скорость, чанков в секунду',
		yours: 'Ваша скорость',
		chunks: 'Чанки',
		time: 'Время',
		timeNote: 'Скорость измеряли в Верхнем мире на процессоре {cpu} под управлением {os}. На результат влияют процессор, диск и число игроков на сервере.',
		disk: 'Место на диске',
		diskNote: 'Размер измеряли на новых мирах, созданных в Calcite {version}. По мере строительства и исследования мира он растёт.',
		overworld: 'Верхний мир',
		nether: 'Нижний мир',
		end: 'Энд',
		commands: 'Команды',
	},
};
