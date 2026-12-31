import type { CompareDict } from './compare';

export const COMPARE_DE: CompareDict = {
	title: 'Minecraft-Server-Software',
	full: 'Minecraft-Server-Software im Vergleich: Paper, Fabric, Calcite und mehr',
	description: 'Welche Minecraft-Server-Software zu dir passt: Vanilla, Paper, Purpur, Folia, Fabric, NeoForge, Pumpkin, Basalt oder Calcite, und welche Plugins und Mods darauf laufen.',
	lead: 'Welche für dich die richtige ist, hängt davon ab, was laufen soll: Plugins, Mods oder reines Vanilla. Hier sind neun Server für Minecraft: Java Edition. Einen davon machen wir selbst, Calcite.',
	checked: 'Geprüft am {date}',
	nav: 'Server-Software',
	picks: {
		title: 'Welche du nehmen solltest',
		items: [
			{
				want: 'Du willst Vanilla-Survival und Neustarts, bei denen niemand rausfliegt',
				pick: '[Calcite](/)',
				text: 'Calcite soll sich genau wie Vanilla spielen, und [wir vergleichen es mit dem Server von Mojang](/docs/vanilla), um das zu prüfen. Unter Linux und macOS bleiben die Spieler verbunden, [wenn der Server neu startet, aktualisiert wird oder abstürzt](/docs/hosting). Calcite ist neu: Version 1.0 erschien am 26. Dezember 2026.',
			},
			{
				want: 'Du willst Plugins, die es schon für Paper, Spigot oder Bukkit gibt',
				pick: '[Paper](https://papermc.io/software/paper)',
				text: 'Die meisten Minecraft-Plugins sind für diese drei gemacht, und auf Paper laufen sie. Paper ist darauf ausgelegt, schneller als Vanilla zu sein, und verhält sich an manchen Stellen anders. Laut der Dokumentation ist [ein reines Vanilla-Spiel damit nicht möglich](https://docs.papermc.io/paper/vanilla/).',
			},
			{
				want: 'Du willst Plugins schreiben oder Plugins nutzen, die das Spiel selbst verändern',
				pick: '[Calcite](/plugins)',
				text: 'Plugins für Calcite können Blöcke, Gegenstände und Welten hinzufügen und [Gelände, Mob-KI, Kampf oder Redstone ersetzen](/docs/providers). Du schreibst sie in Calx und kannst sie [neu laden, während gespielt wird](/docs/reloading). Ein Plugin für 1.0 läuft in jeder 1.x-Version. Es gibt viel weniger als für Paper. Wir arbeiten an einem Werkzeug, das Paper-Plugins konvertiert, aber es ist noch nicht erschienen.',
			},
			{
				want: 'Du willst Mods',
				pick: '[Fabric](https://fabricmc.net/use/server/), [NeoForge](https://neoforged.net/) oder [Calcite](/plugins/create)',
				text: 'Für ein Modpack nimmst du Fabric oder NeoForge, je nachdem, wofür seine Mods gemacht sind. Calcite lädt keine Mods, aber eine Mod lässt sich als Plugin portieren. Die erste große ist [Create Onward](/plugins/create), eine inoffizielle Portierung von Create mit Zügen und beweglichen Maschinen. Die Spieler brauchen dazu [die Mod für Fabric](https://github.com/ellipog/create-onward/releases/latest).',
			},
			{
				want: 'Du hast viele Spieler, die weit voneinander entfernt sind',
				pick: '[Calcite](/) oder [Folia](https://papermc.io/software/folia)',
				text: 'Beide nutzen mehrere Threads. Calcite erzeugt Chunks auf eigenen Threads. [Ab drei Prozessoren](/docs/configuration#multithreading) verteilt es auch das Spawnen von Mobs, das Pflanzenwachstum und das Wetter auf mehrere. Bewegt werden die Mobs weiter auf einem Thread. Folia baut auf Paper auf und berechnet alles in einem Gebiet auf einem eigenen Thread, auch die Mobs. Die Dokumentation empfiehlt [mindestens 16 Kerne und nennt die Befehle, die abgeschaltet sind](https://docs.papermc.io/folia/faq/), darunter `/scoreboard` und `/function`. Folia lädt nur Plugins, die dafür gekennzeichnet sind. Welcher der beiden mehr Spieler schafft, haben wir nicht gemessen.',
			},
			{
				want: 'Du willst Java- und Bedrock-Spieler auf einem Server',
				pick: '[Paper](https://papermc.io/software/paper) oder [Calcite](/plugins/bedrock)',
				text: 'Beide brauchen ein Plugin. Für Paper gibt es [Geyser](https://geysermc.org/). Für Calcite gibt es [Bedrock Bridge](/plugins/bedrock), das Geyser im Server ausführt. Es ist eine Vorabversion, braucht Java 21, und du musst die Neustarts abschalten, bei denen die Spieler verbunden bleiben. [Basalt](https://basaltmc.org/docs/server/compatibility) unterstützt Bedrock direkt, prüft aber die Identität von Bedrock-Spielern nicht. `/ban`, `/whitelist` und `max-players` verhindern deren Beitritt nicht.',
			},
			{
				want: 'Du willst Paper mit mehr Einstellungen',
				pick: '[Purpur](https://purpurmc.org/)',
				text: 'Purpur baut auf Paper auf, und dieselben Plugins laufen darauf. Es bringt viele zusätzliche Einstellungen für das Spielverhalten mit. Wenn du keine davon änderst, [verhält es sich wie Paper](https://purpurmc.org/docs/purpur/faq/).',
			},
			{
				want: 'Du willst den Server von Mojang',
				pick: '[Vanilla](https://www.minecraft.net/download/server)',
				text: 'Neue Minecraft-Versionen gibt es hier zuerst. Datenpakete laufen darauf, Plugins und Mods nicht.',
			},
		],
	},
	table: {
		title: 'Im direkten Vergleich',
		columns: ['Server', 'Plugins', 'Mods', 'Spielt sich wie Vanilla', 'Minecraft 26.4.1', 'Braucht Java', 'Lizenz'],
		rows: [
			['Vanilla', 'Nein', 'Nein', 'Ja', 'Ja', 'Java 25', 'EULA von Mojang'],
			['Paper', 'Paper, Spigot und Bukkit', 'Nein', 'Größtenteils', 'Beta-Builds', 'Java 25', 'GPL-3.0'],
			['Purpur', 'Dieselben wie Paper', 'Nein', 'Größtenteils', 'Experimentelle Builds', 'Java 25', 'MIT, mit GPL-3.0 von Paper'],
			['Folia', 'Nur für Folia gekennzeichnete', 'Nein', 'Größtenteils', 'Nein, 26.3', 'Java 25', 'GPL-3.0'],
			['Fabric', 'Nein', 'Fabric', 'Ja, bis eine Mod es ändert', 'Ja', 'Java 25', 'Apache-2.0'],
			['NeoForge', 'Nein', 'NeoForge', 'Hängt von den Mods ab', 'Beta-Builds', 'Java 25', 'LGPL-2.1'],
			['Pumpkin', 'Eigene und einige von Paper', 'Nein', 'Noch nicht fertig', 'Ja', 'Nein', 'GPL-3.0'],
			['Basalt', 'Lua, Wasm, einige Bukkit-, Spigot- und Paper-Plugins über Shim', 'Fabric, NeoForge, Forge (Server-Mods)', 'Noch nicht fertig', 'Ja', 'Nein', 'GPL-3.0'],
			['Calcite', 'Eigene, nativ oder Wasm', 'Portierungen wie Create', 'Ja', 'Ja', 'Nein', 'MIT'],
		],
	},
	speed: {
		title: 'Tempo der Weltgenerierung',
		text: 'Neue Chunks pro Sekunde in einer Vanilla-Welt, auf einem {cpu} mit {os}, Median aus 3 Durchläufen. Höher ist schneller. Calcite lief mit Minecraft 26.4.1, Pumpkin mit 26.4 und die anderen mit 26.3. Wir haben die Tests selbst gemacht, und [die Benchmark-Seite](/benchmarks) erklärt, wie. Wie lange ein Tick dauert, haben wir nicht verglichen. Daraus lässt sich also nicht ablesen, welcher Server die meisten Spieler schafft.',
		server: 'Server',
		threads: (n) => (n === 1 ? '1 Thread' : `${n} Threads`),
		c2me: 'Fabric mit C2ME',
	},
	questions: {
		title: 'Fragen',
		items: [
			{
				q: 'Laufen Paper-Plugins auf Calcite?',
				a: 'Noch nicht. Wir arbeiten an einem Werkzeug, das Plugins für Paper, Spigot und Bukkit konvertiert, aber es ist noch nicht erschienen. Wenn dein Server sie heute braucht, nimm Paper. Calcite hat [eigene Plugins](/plugins), die du mit `/plugin install` installierst.',
			},
			{
				q: 'Wie unterscheiden sich Plugins für Calcite von denen für Paper?',
				a: 'Plugins für Calcite können eigene Blöcke, Gegenstände und Mobs hinzufügen und [Kampf, Spawnen, Beute und Handel von Vanilla ersetzen](/docs/providers), ebenso Gelände und Mob-KI. All das gehört zur Plugin-API, und ein Plugin für 1.0 läuft in jeder Version 1.x. Braucht ein Paper-Plugin mehr als die API von Paper, nutzt es den internen Code von Minecraft. Dann kann es [laut der Paper-Dokumentation](https://docs.papermc.io/paper/dev/internals/) mit einer neuen Minecraft-Version aufhören zu funktionieren. Calcite [tauscht ein Plugin gegen seine neue Version aus, während gespielt wird](/docs/reloading). [Die Paper-Dokumentation rät](https://docs.papermc.io/paper/reference/commands/) stattdessen zu einem Neustart des Servers. Für Paper gibt es weit mehr Plugins.',
			},
			{
				q: 'Kann ein Minecraft-Server neu starten, ohne die Spieler rauszuwerfen?',
				a: 'Calcite kann das unter Linux und macOS. Der neue Prozess übernimmt die Verbindungen. Die Spieler bleiben in der Welt und merken nur eine kurze Pause. [Das dauerte 0,14 Sekunden](/docs/hosting#how-long-it-takes) mit zwei Spielern in einer kleinen Welt und dauert länger, wenn mehr zu speichern ist. [Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) kann die Verbindung beim Neustart ebenfalls halten. Ein Proxy wie [Velocity](https://papermc.io/software/velocity) kann die Spieler auf einen anderen Server verschieben, während einer neu startet. Die Anleitung nennt [die Schritte für jeden Weg](/docs/restart-without-kicking).',
			},
			{
				q: 'Kann ein Server Create und Plugins zusammen ausführen?',
				a: 'Auf Calcite läuft Create als Plugin neben den anderen: [Create Onward](/plugins/create), eine inoffizielle Portierung. Die Spieler brauchen dazu [die Mod für Fabric](https://github.com/ellipog/create-onward/releases/latest). Create selbst ist eine Mod für NeoForge, und dort laufen keine Paper-Plugins. Die Anleitung nennt [die Schritte und zwei andere Wege](/docs/create-server).',
			},
			{
				q: 'Kann ich meine Welt von Vanilla oder Paper zu Calcite übertragen?',
				a: 'Ja, und auch wieder zurück. Stoppe den Server, mach eine Sicherung und folge dann [der Anleitung zum Übertragen einer Welt](/docs/vanilla#moving-a-world). Paper-Plugins und ihre Daten kommen nicht mit.',
			},
			{
				q: 'Welche Minecraft-Server laufen ohne Java?',
				a: 'Calcite (Calx), Pumpkin (Rust) und Basalt (C++). Die anderen sechs auf dieser Seite brauchen ab Minecraft 26.1 Java 25.',
			},
			{
				q: 'Laufen Paper-Plugins und Mods auf demselben Server?',
				a: '[Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) kann einige Paper-Plugins zusammen mit Server-Mods für Fabric, NeoForge und Forge laden. Prüfe vor dem Wechsel jedes Plugin und jeden Mod. Paper lädt keine Mods, und Fabric und NeoForge laden keine Paper-Plugins. [Arclight](https://github.com/IzzelAliz/Arclight) ist ein eigenständiges Projekt, das Mod-Loadern Unterstützung für Bukkit-Plugins gibt. Prüfe, ob es deine Minecraft-Version unterstützt.',
			},
			{
				q: 'Können Bedrock-Spieler beitreten?',
				a: 'Ja, mit einem Plugin: [Geyser](https://geysermc.org/) auf Paper und [Bedrock Bridge](/plugins/bedrock) auf Calcite. Bedrock Bridge braucht Java 21, und du musst die Neustarts abschalten, bei denen die Spieler verbunden bleiben. Bei [Pumpkin](https://pumpkinmc.org/) können sie ohne Plugin beitreten, aber laut seiner Website ist es noch nicht fertig. [Basalt](https://basaltmc.org/docs/server/compatibility) unterstützt Bedrock direkt, prüft aber die Identität von Bedrock-Spielern nicht. `/ban`, `/whitelist` und `max-players` verhindern deren Beitritt nicht.',
			},
		],
	},
};
