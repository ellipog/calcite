import type { CompareDict } from './compare';

export const COMPARE_ES: CompareDict = {
	title: 'Software para servidores de Minecraft',
	full: 'Software para servidores de Minecraft: comparación de Paper, Fabric, Calcite y más',
	description: 'Qué software elegir para tu servidor de Minecraft: Vanilla, Paper, Purpur, Folia, Fabric, NeoForge, Pumpkin, Basalt o Calcite, y qué plugins y mods funcionan en cada uno.',
	lead: 'Cuál te conviene depende de lo que quieras usar: plugins, mods o vanilla sin cambios. Estos son nueve servidores para Minecraft: Java Edition. Uno de ellos, Calcite, lo hacemos nosotros.',
	checked: 'Comprobado el {date}',
	nav: 'Software de servidor',
	picks: {
		title: 'Cuál elegir',
		items: [
			{
				want: 'Quieres supervivencia vanilla y reinicios que no expulsen a nadie',
				pick: '[Calcite](/)',
				text: 'Calcite está hecho para jugarse exactamente como vanilla, y [lo comparamos con el servidor de Mojang](/docs/vanilla) para comprobarlo. En Linux y macOS los jugadores siguen conectados [cuando se reinicia, se actualiza o falla](/docs/hosting). Es nuevo: la versión 1.0 salió el 26 de diciembre de 2026.',
			},
			{
				want: 'Quieres plugins que ya existen para Paper, Spigot o Bukkit',
				pick: '[Paper](https://papermc.io/software/paper)',
				text: 'La mayoría de los plugins de Minecraft están hechos para estos tres, y Paper los ejecuta. Está pensado para ser más rápido que vanilla y cambia parte de su comportamiento. Su documentación dice que [una partida completamente vanilla no es posible en él](https://docs.papermc.io/paper/vanilla/).',
			},
			{
				want: 'Quieres crear plugins, o tener algunos que cambien el propio juego',
				pick: '[Calcite](/plugins)',
				text: 'Sus plugins pueden añadir bloques, objetos y mundos, y [sustituir el terreno, la IA de los mobs, el combate o la redstone](/docs/providers). Se escriben en Calx, puedes [recargarlos mientras la gente juega](/docs/reloading), y uno hecho para la 1.0 funciona en todas las 1.x. Hay muchos menos que para Paper. Estamos haciendo un conversor de plugins de Paper, pero aún no ha salido.',
			},
			{
				want: 'Quieres mods',
				pick: '[Fabric](https://fabricmc.net/use/server/), [NeoForge](https://neoforged.net/) o [Calcite](/plugins/create)',
				text: 'Para un modpack, elige Fabric o NeoForge, según para cuál estén hechos sus mods. Calcite no carga mods, pero un mod se puede portar como plugin. El primer port grande es [Create Onward](/plugins/create), una versión no oficial de Create con sus trenes y máquinas móviles. Los jugadores necesitan [su mod para Fabric](https://github.com/ellipog/create-onward/releases/latest).',
			},
			{
				want: 'Tienes muchos jugadores, lejos unos de otros',
				pick: '[Calcite](/) o [Folia](https://papermc.io/software/folia)',
				text: 'Los dos usan varios hilos. Calcite genera los chunks en hilos propios y, [con tres procesadores o más](/docs/configuration#multithreading), también reparte entre varios la aparición de mobs, el crecimiento de los cultivos y el clima. Los mobs se siguen moviendo en uno solo. Folia, basado en Paper, ejecuta todo lo de una zona en su propio hilo, también los mobs. Su documentación recomienda [al menos 16 núcleos y enumera los comandos que desactiva](https://docs.papermc.io/folia/faq/), como `/scoreboard` y `/function`, y solo carga plugins marcados para Folia. No hemos medido cuál aguanta más jugadores.',
			},
			{
				want: 'Quieres jugadores de Java y de Bedrock en un mismo servidor',
				pick: '[Paper](https://papermc.io/software/paper) o [Calcite](/plugins/bedrock)',
				text: 'Los dos necesitan un plugin. Paper tiene [Geyser](https://geysermc.org/). Calcite tiene [Bedrock Bridge](/plugins/bedrock), que ejecuta Geyser dentro del servidor. Es una versión preliminar, necesita Java 21 y obliga a desactivar los reinicios que mantienen conectados a los jugadores. [Basalt](https://basaltmc.org/docs/server/compatibility) admite Bedrock de forma nativa, pero no verifica la identidad de sus jugadores. `/ban`, `/whitelist` y `max-players` no impiden que entren por Bedrock.',
			},
			{
				want: 'Quieres Paper con más ajustes',
				pick: '[Purpur](https://purpurmc.org/)',
				text: 'Purpur está basado en Paper y ejecuta los mismos plugins. Añade muchos ajustes sobre cómo se comporta el juego. Si no cambias ninguno, [hace lo mismo que Paper](https://purpurmc.org/docs/purpur/faq/).',
			},
			{
				want: 'Quieres el servidor de Mojang',
				pick: '[Vanilla](https://www.minecraft.net/download/server)',
				text: 'Recibe antes que nadie cada versión nueva de Minecraft. Admite paquetes de datos, pero no plugins ni mods.',
			},
		],
	},
	table: {
		title: 'Comparación',
		columns: ['Servidor', 'Plugins', 'Mods', 'Se juega como vanilla', 'Minecraft 26.4.1', 'Necesita Java', 'Licencia'],
		rows: [
			['Vanilla', 'No', 'No', 'Sí', 'Sí', 'Java 25', 'EULA de Mojang'],
			['Paper', 'Paper, Spigot y Bukkit', 'No', 'En gran parte', 'Versiones beta', 'Java 25', 'GPL-3.0'],
			['Purpur', 'Los mismos que Paper', 'No', 'En gran parte', 'Versiones experimentales', 'Java 25', 'MIT, con la GPL-3.0 de Paper'],
			['Folia', 'Solo los marcados para Folia', 'No', 'En gran parte', 'No, 26.3', 'Java 25', 'GPL-3.0'],
			['Fabric', 'No', 'Fabric', 'Sí, hasta que un mod lo cambie', 'Sí', 'Java 25', 'Apache-2.0'],
			['NeoForge', 'No', 'NeoForge', 'Depende de los mods', 'Versiones beta', 'Java 25', 'LGPL-2.1'],
			['Pumpkin', 'Los suyos y algunos de Paper', 'No', 'Sin terminar', 'Sí', 'No', 'GPL-3.0'],
			['Basalt', 'Lua, Wasm, algunos plugins de Bukkit, Spigot y Paper mediante Shim', 'Fabric, NeoForge, Forge (mods de servidor)', 'Sin terminar', 'Sí', 'No', 'GPL-3.0'],
			['Calcite', 'Los suyos, nativos o Wasm', 'Ports, como Create', 'Sí', 'Sí', 'No', 'MIT'],
		],
	},
	speed: {
		title: 'Velocidad de generación del mundo',
		text: 'Chunks nuevos por segundo en un mundo vanilla, en un {cpu} con {os}, mediana de 3 pruebas. Cuantos más, más rápido. Calcite usó Minecraft 26.4.1, Pumpkin 26.4 y los demás 26.3. Hicimos las pruebas nosotros mismos, y [la página de benchmarks](/benchmarks) explica cómo. No hemos comparado cuánto tarda un tick, así que esto no dice qué servidor aguanta más jugadores.',
		server: 'Servidor',
		threads: (n) => (n === 1 ? '1 hilo' : `${n} hilos`),
		c2me: 'Fabric con C2ME',
	},
	questions: {
		title: 'Preguntas',
		items: [
			{
				q: '¿Calcite puede usar plugins de Paper?',
				a: 'Todavía no. Estamos haciendo un conversor para los plugins de Paper, Spigot y Bukkit, pero aún no ha salido. Si tu servidor los necesita hoy, usa Paper. Calcite tiene [sus propios plugins](/plugins), que se instalan con `/plugin install`.',
			},
			{
				q: '¿En qué se diferencian los plugins de Calcite de los de Paper?',
				a: 'Los plugins de Calcite pueden añadir sus propios bloques, objetos y mobs, y [sustituir el combate, la aparición de mobs, el botín y los comercios de vanilla](/docs/providers), además del terreno y la IA de los mobs. Todo eso está en la API de plugins, y un plugin hecho para la 1.0 funciona en todas las versiones 1.x. Un plugin de Paper que necesita más de lo que ofrece su API usa el código interno de Minecraft, y [según la documentación de Paper](https://docs.papermc.io/paper/dev/internals/) puede dejar de funcionar con una versión nueva de Minecraft. Calcite [cambia un plugin por su versión nueva mientras la gente juega](/docs/reloading). [La documentación de Paper](https://docs.papermc.io/paper/reference/commands/) pide reiniciar el servidor. Para Paper hay muchos más plugins.',
			},
			{
				q: '¿Se puede reiniciar un servidor de Minecraft sin expulsar a los jugadores?',
				a: 'Con Calcite sí, en Linux y macOS. El proceso nuevo se hace cargo de las conexiones, así que los jugadores siguen en el mundo y solo notan una pausa corta. [Tardó 0,14 segundos](/docs/hosting#how-long-it-takes) con dos jugadores en un mundo pequeño, y tarda más cuando hay más que guardar. [Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) también puede mantener la conexión al reiniciar. Un proxy como [Velocity](https://papermc.io/software/velocity) puede pasar a los jugadores a otro servidor mientras uno se reinicia. La guía tiene [los pasos para cada caso](/docs/restart-without-kicking).',
			},
			{
				q: '¿Un servidor puede tener el mod Create y plugins a la vez?',
				a: 'En Calcite, Create funciona como un plugin más: [Create Onward](/plugins/create), un port no oficial. Los jugadores necesitan [su mod para Fabric](https://github.com/ellipog/create-onward/releases/latest). El propio Create es un mod para NeoForge, que no carga plugins de Paper. La guía tiene [los pasos y otras dos formas de hacerlo](/docs/create-server).',
			},
			{
				q: '¿Puedo pasar mi mundo de vanilla o Paper a Calcite?',
				a: 'Sí, y también de vuelta. Primero detén el servidor y haz una copia de seguridad, y luego sigue [los pasos para mover un mundo](/docs/vanilla#moving-a-world). Los plugins de Paper y sus datos no se pasan.',
			},
			{
				q: '¿Qué servidores de Minecraft funcionan sin Java?',
				a: 'Calcite (Calx), Pumpkin (Rust) y Basalt (C++). Los otros seis de esta página necesitan Java 25 a partir de Minecraft 26.1.',
			},
			{
				q: '¿Un mismo servidor puede usar plugins de Paper y mods?',
				a: '[Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) puede cargar algunos plugins de Paper junto con mods de servidor de Fabric, NeoForge y Forge. Comprueba cada plugin y mod antes de cambiar. Paper no carga mods, y Fabric y NeoForge no cargan plugins de Paper. [Arclight](https://github.com/IzzelAliz/Arclight) es un proyecto aparte que añade a los cargadores de mods compatibilidad con plugins de Bukkit. Comprueba que sea compatible con tu versión de Minecraft.',
			},
			{
				q: '¿Pueden entrar jugadores de Bedrock?',
				a: 'Sí, con un plugin: [Geyser](https://geysermc.org/) en Paper y [Bedrock Bridge](/plugins/bedrock) en Calcite. Bedrock Bridge necesita Java 21 y obliga a desactivar los reinicios que mantienen conectados a los jugadores. [Pumpkin](https://pumpkinmc.org/) los deja entrar sin plugin, pero su sitio web dice que no está terminado. [Basalt](https://basaltmc.org/docs/server/compatibility) admite Bedrock de forma nativa, pero no verifica la identidad de sus jugadores. `/ban`, `/whitelist` y `max-players` no impiden que entren por Bedrock.',
			},
		],
	},
};
