import type { CompareDict } from './compare';

export const COMPARE_PL: CompareDict = {
	title: 'Silniki serwera Minecraft',
	full: 'Silniki serwera Minecraft: porównanie Paper, Fabric, Calcite i innych',
	description: 'Który silnik serwera Minecraft wybrać: Vanilla, Paper, Purpur, Folia, Fabric, NeoForge, Pumpkin, Basalt czy Calcite, oraz jakie wtyczki i mody na nich działają.',
	lead: 'Wybór zależy od tego, czego chcesz używać: wtyczek, modów czy czystej wersji Vanilla. Oto dziewięć serwerów do gry Minecraft: Java Edition. Jeden z nich, Calcite, tworzymy my.',
	checked: 'Sprawdzono {date}',
	nav: 'Silniki serwera',
	picks: {
		title: 'Który wybrać',
		items: [
			{
				want: 'Chcesz grać w trybie przetrwania jak w Vanilla i mieć restarty, które nikogo nie rozłączają',
				pick: '[Calcite](/)',
				text: 'Na Calcite gra ma działać dokładnie tak jak w Vanilla. Sprawdzamy to, [porównując go z serwerem Mojang](/docs/vanilla). W systemach Linux i macOS gracze pozostają połączeni [podczas restartu, aktualizacji i awarii](/docs/hosting). To nowy serwer: wersja 1.0 ukazała się 26 grudnia 2026 r.',
			},
			{
				want: 'Chcesz wtyczek, które już istnieją dla Paper, Spigot lub Bukkit',
				pick: '[Paper](https://papermc.io/software/paper)',
				text: 'Większość wtyczek do Minecrafta powstaje właśnie dla tych trzech, a Paper je uruchamia. Ma być szybszy niż Vanilla i zmienia część jej zachowań. Według dokumentacji [gra w pełni zgodna z Vanilla nie jest na nim możliwa](https://docs.papermc.io/paper/vanilla/).',
			},
			{
				want: 'Chcesz pisać wtyczki albo mieć takie, które zmieniają samą grę',
				pick: '[Calcite](/plugins)',
				text: 'Wtyczki do Calcite mogą dodawać bloki, przedmioty i światy oraz [zastępować teren, AI mobów, walkę lub redstone](/docs/providers). Piszesz je w języku Calx i możesz [przeładować je w trakcie gry](/docs/reloading), a wtyczka zrobiona dla 1.0 działa w każdej wersji 1.x. Jest ich znacznie mniej niż dla Paper. Pracujemy nad konwerterem wtyczek z Paper, ale jeszcze się nie ukazał.',
			},
			{
				want: 'Chcesz modów',
				pick: '[Fabric](https://fabricmc.net/use/server/), [NeoForge](https://neoforged.net/) lub [Calcite](/plugins/create)',
				text: 'Do paczki modów wybierz Fabric lub NeoForge, zależnie od tego, dla którego z nich powstały jej mody. Calcite nie wczytuje modów, ale mod można przenieść na niego jako wtyczkę. Pierwszym dużym jest [Create Onward](/plugins/create), nieoficjalny port moda Create z pociągami i ruchomymi maszynami. Gracze potrzebują do niego [moda dla Fabric](https://github.com/ellipog/create-onward/releases/latest).',
			},
			{
				want: 'Masz wielu graczy, którzy są daleko od siebie',
				pick: '[Calcite](/) lub [Folia](https://papermc.io/software/folia)',
				text: 'Oba używają wielu wątków. Calcite generuje chunki na osobnych wątkach, a [przy co najmniej trzech procesorach](/docs/configuration#multithreading) rozdziela na kilka wątków także pojawianie się mobów, wzrost roślin i pogodę. Ruch mobów nadal liczy jeden wątek. Folia, oparta na Paper, liczy wszystko w danym obszarze na osobnym wątku, także moby. Jej dokumentacja zaleca [co najmniej 16 rdzeni i wymienia wyłączone polecenia](https://docs.papermc.io/folia/faq/), na przykład `/scoreboard` i `/function`. Folia wczytuje tylko wtyczki oznaczone jako zgodne z nią. Nie zmierzyliśmy, który z nich obsłuży więcej graczy.',
			},
			{
				want: 'Chcesz, żeby gracze Java i Bedrock grali na jednym serwerze',
				pick: '[Paper](https://papermc.io/software/paper) lub [Calcite](/plugins/bedrock)',
				text: 'Oba potrzebują wtyczki. Dla Paper jest [Geyser](https://geysermc.org/). Dla Calcite jest [Bedrock Bridge](/plugins/bedrock), która uruchamia Geyser wewnątrz serwera. To wersja testowa, wymaga Javy 21, a restarty, przy których gracze pozostają połączeni, trzeba wyłączyć. [Basalt](https://basaltmc.org/docs/server/compatibility) obsługuje Bedrock bez wtyczki, ale nie weryfikuje tożsamości graczy Bedrock. `/ban`, `/whitelist` i `max-players` nie blokują im dostępu.',
			},
			{
				want: 'Chcesz Paper z większą liczbą ustawień',
				pick: '[Purpur](https://purpurmc.org/)',
				text: 'Purpur jest oparty na Paper i uruchamia te same wtyczki. Dodaje wiele ustawień wpływających na rozgrywkę. Jeśli żadnego nie zmienisz, [działa tak samo jak Paper](https://purpurmc.org/docs/purpur/faq/).',
			},
			{
				want: 'Chcesz serwera od Mojang',
				pick: '[Vanilla](https://www.minecraft.net/download/server)',
				text: 'Nowe wersje Minecrafta trafiają tu najpierw. Obsługuje paczki danych, ale nie wtyczki ani mody.',
			},
		],
	},
	table: {
		title: 'Porównanie',
		columns: ['Serwer', 'Wtyczki', 'Mody', 'Gra jak w Vanilla', 'Minecraft 26.4.1', 'Wymaga Javy', 'Licencja'],
		rows: [
			['Vanilla', 'Nie', 'Nie', 'Tak', 'Tak', 'Java 25', 'EULA Mojang'],
			['Paper', 'Paper, Spigot i Bukkit', 'Nie', 'W większości', 'Wersje beta', 'Java 25', 'GPL-3.0'],
			['Purpur', 'Te same co Paper', 'Nie', 'W większości', 'Wersje eksperymentalne', 'Java 25', 'MIT, kod Paper na GPL-3.0'],
			['Folia', 'Tylko oznaczone dla Folii', 'Nie', 'W większości', 'Nie, 26.3', 'Java 25', 'GPL-3.0'],
			['Fabric', 'Nie', 'Fabric', 'Tak, dopóki mod tego nie zmieni', 'Tak', 'Java 25', 'Apache-2.0'],
			['NeoForge', 'Nie', 'NeoForge', 'Zależy od modów', 'Wersje beta', 'Java 25', 'LGPL-2.1'],
			['Pumpkin', 'Własne i niektóre z Paper', 'Nie', 'Nieukończony', 'Tak', 'Nie', 'GPL-3.0'],
			['Basalt', 'Lua, Wasm, niektóre wtyczki Bukkit, Spigot i Paper przez Shim', 'Fabric, NeoForge, Forge (mody serwerowe)', 'Nieukończony', 'Tak', 'Nie', 'GPL-3.0'],
			['Calcite', 'Własne, natywne lub Wasm', 'Porty, np. Create', 'Tak', 'Tak', 'Nie', 'MIT'],
		],
	},
	speed: {
		title: 'Szybkość generowania świata',
		text: 'Nowe chunki na sekundę w świecie Vanilla, na komputerze z procesorem {cpu} i systemem {os}, mediana z 3 przebiegów. Więcej znaczy szybciej. Calcite działał z Minecraftem 26.4.1, Pumpkin z 26.4, a pozostałe z 26.3. Testy przeprowadziliśmy sami, a ich metodę opisuje [strona z testami wydajności](/benchmarks). Nie porównywaliśmy czasu trwania ticka, więc nie wynika z tego, który serwer obsłuży najwięcej graczy.',
		server: 'Serwer',
		threads: (n) => {
			if (n === 1) return '1 wątek';
			const few = n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14);
			return `${n} ${few ? 'wątki' : 'wątków'}`;
		},
		c2me: 'Fabric z C2ME',
	},
	questions: {
		title: 'Pytania',
		items: [
			{
				q: 'Czy wtyczki z Paper działają na Calcite?',
				a: 'Jeszcze nie. Pracujemy nad konwerterem wtyczek dla Paper, Spigot i Bukkit, ale jeszcze się nie ukazał. Jeśli Twój serwer potrzebuje ich dzisiaj, wybierz Paper. Calcite ma [własne wtyczki](/plugins), które instalujesz poleceniem `/plugin install`.',
			},
			{
				q: 'Czym wtyczki Calcite różnią się od wtyczek Paper?',
				a: 'Wtyczki Calcite mogą dodawać własne bloki, przedmioty i moby oraz [zastępować walkę, pojawianie się mobów, łupy i handel z vanilla](/docs/providers), a także teren i AI mobów. Wszystko to jest w API wtyczek, a wtyczka stworzona dla 1.0 działa w każdej wersji 1.x. Wtyczka Paper, której nie wystarcza API Paper, korzysta z wewnętrznego kodu Minecrafta i [według dokumentacji Paper](https://docs.papermc.io/paper/dev/internals/) może przestać działać z nową wersją Minecrafta. Calcite [podmienia wtyczkę na nową wersję w trakcie gry](/docs/reloading). [Dokumentacja Paper](https://docs.papermc.io/paper/reference/commands/) zaleca zamiast tego restart serwera. Paper ma znacznie więcej wtyczek do wyboru.',
			},
			{
				q: 'Czy serwer Minecraft może się zrestartować bez rozłączania graczy?',
				a: 'Calcite to potrafi w systemach Linux i macOS. Nowy proces przejmuje połączenia, więc gracze zostają w świecie i zauważają tylko krótką przerwę. [Trwało to 0,14 sekundy](/docs/hosting#how-long-it-takes) przy dwóch graczach w małym świecie, a trwa dłużej, gdy jest więcej do zapisania. [Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) też może utrzymać połączenia graczy podczas restartu. Proxy, takie jak [Velocity](https://papermc.io/software/velocity), może przenieść graczy na inny serwer na czas restartu. W poradniku są [kroki dla każdego sposobu](/docs/restart-without-kicking).',
			},
			{
				q: 'Czy na jednym serwerze mogą działać Create i wtyczki?',
				a: 'Na Calcite Create działa jako wtyczka obok innych: [Create Onward](/plugins/create), nieoficjalny port. Gracze potrzebują do niego [moda dla Fabric](https://github.com/ellipog/create-onward/releases/latest). Sam Create to mod dla NeoForge, który nie wczytuje wtyczek z Paper. W poradniku są [kroki i dwa inne sposoby](/docs/create-server).',
			},
			{
				q: 'Czy mogę przenieść świat z Vanilla lub Paper na Calcite?',
				a: 'Tak, i z powrotem też. Najpierw zatrzymaj serwer i zrób kopię zapasową, a potem wykonaj [kroki przenoszenia świata](/docs/vanilla#moving-a-world). Wtyczki z Paper i ich dane się nie przenoszą.',
			},
			{
				q: 'Które serwery Minecraft działają bez Javy?',
				a: 'Calcite (Calx), Pumpkin (Rust) i Basalt (C++). Pozostałe sześć na tej stronie wymaga Javy 25 od wersji Minecraft 26.1.',
			},
			{
				q: 'Czy na jednym serwerze mogą działać wtyczki z Paper i mody?',
				a: '[Basalt 26.4.1.3](https://github.com/BasaltProject/Server/releases/tag/v26.4.1.3) może wczytać niektóre wtyczki Paper razem z modami serwerowymi Fabric, NeoForge i Forge. Przed zmianą sprawdź każdą wtyczkę i każdy mod. Paper nie wczytuje modów, a Fabric i NeoForge nie wczytują wtyczek z Paper. [Arclight](https://github.com/IzzelAliz/Arclight) to osobny projekt, który dodaje obsługę wtyczek Bukkit do mod loaderów. Sprawdź, czy obsługuje Twoją wersję Minecrafta.',
			},
			{
				q: 'Czy gracze Bedrock mogą dołączyć?',
				a: 'Tak, z wtyczką: [Geyser](https://geysermc.org/) na Paper i [Bedrock Bridge](/plugins/bedrock) na Calcite. Bedrock Bridge wymaga Javy 21, a restarty, przy których gracze pozostają połączeni, trzeba wyłączyć. [Pumpkin](https://pumpkinmc.org/) wpuszcza ich bez wtyczki, ale według jego strony nie jest jeszcze ukończony. [Basalt](https://basaltmc.org/docs/server/compatibility) obsługuje Bedrock bez wtyczki, ale nie weryfikuje tożsamości graczy Bedrock. `/ban`, `/whitelist` i `max-players` nie blokują im dostępu.',
			},
		],
	},
};
