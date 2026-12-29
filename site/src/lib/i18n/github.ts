// The page with numbers from Calcite's pull requests on GitHub, in every language.

import type { Locale } from './config';

export const GITHUB = '/github';

export interface GithubDict {
	title: string;
	/** The title in a browser's tab and in search results. */
	full: string;
	description: string;
	lead: string;
	/** In place of the numbers when they can't be read. */
	away: string;
	open: string;
	/** The page in the footer. */
	nav: string;
	/** The current day in the charts, which isn't over. */
	today: string;
	merged: string;
	mergedNote: string;
	week: string;
	weekNote: string;
	wait: string;
	waitNote: string;
	people: string;
	peopleNote: string;
	models: { title: string; lead: string; other: string; none: string };
	days: { title: string };
	speed: { title: string; lead: string; ci: string; merge: string; pass: string; passNote: string; typicalNote: string };
	hours: { title: string; lead: string; less: string; more: string; cell: string };
	contributors: { title: string; how: string };
}

const en: GithubDict = {
	title: 'GitHub',
	full: 'Calcite on GitHub: pull requests, contributors and AI models',
	description: "Numbers from Calcite's pull requests: how many are merged a day, how long they take, who made them and which AI models were used.",
	lead: "Numbers from Calcite's pull requests, updated as they're merged.",
	away: "The numbers can't be loaded right now. Try again in a few minutes.",
	open: 'Open the repository',
	nav: 'GitHub stats',
	today: 'Today so far',
	merged: 'Merged',
	mergedNote: 'pull requests since {date}',
	week: 'Last 7 days',
	weekNote: 'merged, {n} a day',
	wait: 'Time to merge',
	waitNote: 'median, last 7 days',
	people: 'Contributors',
	peopleNote: 'with a merged pull request',
	models: {
		title: 'AI models',
		lead: 'Every pull request says which AI models were used for it. One that names several counts as an equal part of each.',
		other: 'Other',
		none: 'No AI',
	},
	days: { title: 'Merged per day' },
	speed: {
		title: 'Speed',
		lead: 'The median for each day. CI time is one full test run, with any wait for a machine.',
		ci: 'CI time',
		merge: 'Time to merge',
		pass: 'CI runs that pass',
		passNote: '{passed} of {all}, last 7 days',
		typicalNote: 'median, last 7 days. The slowest tenth take {slow} or more',
	},
	hours: { title: 'Busiest hours', lead: 'When pull requests were merged in the last 28 days, in UTC.', less: 'Fewer', more: 'More', cell: '{weekday} {hour}:00, {n} merged' },
	contributors: { title: 'Contributors', how: 'How to contribute' },
};

const nb: GithubDict = {
	title: 'GitHub',
	full: 'Calcite på GitHub: pull requester, bidragsytere og KI-modeller',
	description: 'Tall fra Calcites pull requester: hvor mange som flettes per dag, hvor lang tid det tar, hvem som har laget dem og hvilke KI-modeller som ble brukt.',
	lead: 'Tall fra Calcites pull requester, oppdatert når de flettes.',
	away: 'Tallene kan ikke lastes akkurat nå. Prøv igjen om noen minutter.',
	open: 'Åpne repoet',
	nav: 'GitHub-tall',
	today: 'Hittil i dag',
	merged: 'Flettet',
	mergedNote: 'pull requester siden {date}',
	week: 'Siste 7 dager',
	weekNote: 'flettet, {n} per dag',
	wait: 'Tid til fletting',
	waitNote: 'median, siste 7 dager',
	people: 'Bidragsytere',
	peopleNote: 'med en flettet pull request',
	models: {
		title: 'KI-modeller',
		lead: 'Hver pull request oppgir hvilke KI-modeller som ble brukt. En som nevner flere, teller like mye for hver av dem.',
		other: 'Andre',
		none: 'Uten KI',
	},
	days: { title: 'Flettet per dag' },
	speed: {
		title: 'Fart',
		lead: 'Medianen for hver dag. CI-tid er én full testkjøring, med eventuell venting på en maskin.',
		ci: 'CI-tid',
		merge: 'Tid til fletting',
		pass: 'CI-kjøringer som består',
		passNote: '{passed} av {all}, siste 7 dager',
		typicalNote: 'median, siste 7 dager. Den tregeste tidelen tar {slow} eller mer',
	},
	hours: { title: 'Travleste timer', lead: 'Når pull requester ble flettet de siste 28 dagene, i UTC.', less: 'Færre', more: 'Flere', cell: '{weekday} {hour}:00, {n} flettet' },
	contributors: { title: 'Bidragsytere', how: 'Slik bidrar du' },
};

const sv: GithubDict = {
	title: 'GitHub',
	full: 'Calcite på GitHub: pull requests, bidragsgivare och AI-modeller',
	description: 'Siffror från Calcites pull requests: hur många som slås ihop per dag, hur lång tid det tar, vilka som har gjort dem och vilka AI-modeller som använts.',
	lead: 'Siffror från Calcites pull requests, uppdaterade när de slås ihop.',
	away: 'Siffrorna kan inte läsas in just nu. Försök igen om några minuter.',
	open: 'Öppna repot',
	nav: 'GitHub-statistik',
	today: 'Hittills',
	merged: 'Sammanslagna',
	mergedNote: 'pull requests sedan {date}',
	week: 'Senaste 7 dagarna',
	weekNote: 'sammanslagna, {n} per dag',
	wait: 'Tid till sammanslagning',
	waitNote: 'median, senaste 7 dagarna',
	people: 'Bidragsgivare',
	peopleNote: 'med en sammanslagen pull request',
	models: {
		title: 'AI-modeller',
		lead: 'Varje pull request anger vilka AI-modeller som använts. En som nämner flera räknas lika mycket för var och en.',
		other: 'Övriga',
		none: 'Utan AI',
	},
	days: { title: 'Sammanslagna per dag' },
	speed: {
		title: 'Hastighet',
		lead: 'Medianen för varje dag. CI-tid är en full testkörning, med eventuell väntan på en maskin.',
		ci: 'CI-tid',
		merge: 'Till sammanslagning',
		pass: 'CI-körningar som går igenom',
		passNote: '{passed} av {all}, senaste 7 dagarna',
		typicalNote: 'median, senaste 7 dagarna. Den långsammaste tiondelen tar {slow} eller mer',
	},
	hours: { title: 'Mest aktiva timmar', lead: 'När pull requests slogs ihop de senaste 28 dagarna, i UTC.', less: 'Färre', more: 'Fler', cell: '{weekday} {hour}:00, {n} sammanslagna' },
	contributors: { title: 'Bidragsgivare', how: 'Så bidrar du' },
};

const de: GithubDict = {
	title: 'GitHub',
	full: 'Calcite auf GitHub: Pull Requests, Mitwirkende und KI-Modelle',
	description: 'Zahlen aus Calcites Pull Requests: wie viele pro Tag gemergt werden, wie lange das dauert, von wem sie stammen und welche KI-Modelle verwendet wurden.',
	lead: 'Zahlen aus Calcites Pull Requests, aktualisiert bei jedem Merge.',
	away: 'Die Zahlen können gerade nicht geladen werden. Versuche es in ein paar Minuten noch einmal.',
	open: 'Repository öffnen',
	nav: 'GitHub-Statistik',
	today: 'Heute bisher',
	merged: 'Gemergt',
	mergedNote: 'Pull Requests seit {date}',
	week: 'Letzte 7 Tage',
	weekNote: 'gemergt, {n} pro Tag',
	wait: 'Zeit bis zum Merge',
	waitNote: 'Median, letzte 7 Tage',
	people: 'Mitwirkende',
	peopleNote: 'mit einem gemergten Pull Request',
	models: {
		title: 'KI-Modelle',
		lead: 'Jeder Pull Request gibt an, welche KI-Modelle verwendet wurden. Nennt einer mehrere, zählt er für jedes zu gleichen Teilen.',
		other: 'Andere',
		none: 'Ohne KI',
	},
	days: { title: 'Merges pro Tag' },
	speed: {
		title: 'Tempo',
		lead: 'Der Median für jeden Tag. Die CI-Zeit ist ein voller Testlauf, samt Wartezeit auf eine Maschine.',
		ci: 'CI-Zeit',
		merge: 'Bis zum Merge',
		pass: 'Bestandene CI-Läufe',
		passNote: '{passed} von {all}, letzte 7 Tage',
		typicalNote: 'Median, letzte 7 Tage. Das langsamste Zehntel braucht {slow} oder mehr',
	},
	hours: { title: 'Aktivste Stunden', lead: 'Wann Pull Requests in den letzten 28 Tagen gemergt wurden, in UTC.', less: 'Weniger', more: 'Mehr', cell: '{weekday} {hour}:00, {n} gemergt' },
	contributors: { title: 'Mitwirkende', how: 'So kannst du mitwirken' },
};

const pl: GithubDict = {
	title: 'GitHub',
	full: 'Calcite na GitHubie: pull requesty, współtwórcy i modele AI',
	description: 'Liczby z pull requestów Calcite: ile jest scalanych dziennie, ile to trwa, kto je przygotował i jakich modeli AI użyto.',
	lead: 'Liczby z pull requestów Calcite, aktualizowane przy każdym scaleniu.',
	away: 'Nie można teraz wczytać liczb. Spróbuj ponownie za kilka minut.',
	open: 'Otwórz repozytorium',
	nav: 'Statystyki GitHub',
	today: 'Dziś dotąd',
	merged: 'Scalone',
	mergedNote: 'pull requesty od {date}',
	week: 'Ostatnie 7 dni',
	weekNote: 'scalone, {n} dziennie',
	wait: 'Czas do scalenia',
	waitNote: 'mediana, ostatnie 7 dni',
	people: 'Współtwórcy',
	peopleNote: 'ze scalonym pull requestem',
	models: {
		title: 'Modele AI',
		lead: 'W każdym pull requeście podano, jakich modeli AI użyto. Jeśli jest ich kilka, każdy liczy się w równej części.',
		other: 'Inne',
		none: 'Bez AI',
	},
	days: { title: 'Scalone dziennie' },
	speed: {
		title: 'Tempo',
		lead: 'Mediana dla każdego dnia. Czas CI to jeden pełny przebieg testów wraz z oczekiwaniem na maszynę.',
		ci: 'Czas CI',
		merge: 'Czas do scalenia',
		pass: 'Udane przebiegi CI',
		passNote: '{passed} z {all}, ostatnie 7 dni',
		typicalNote: 'mediana, ostatnie 7 dni. Najwolniejsza dziesiąta część trwa co najmniej {slow}',
	},
	hours: { title: 'Godziny szczytu', lead: 'Kiedy scalano pull requesty w ostatnich 28 dniach, w UTC.', less: 'Mniej', more: 'Więcej', cell: '{weekday} {hour}:00, scalone: {n}' },
	contributors: { title: 'Współtwórcy', how: 'Jak pomóc w rozwoju' },
};

const es: GithubDict = {
	title: 'GitHub',
	full: 'Calcite en GitHub: pull requests, colaboradores y modelos de IA',
	description: 'Cifras de los pull requests de Calcite: cuántos se fusionan al día, cuánto tardan, quién los hizo y qué modelos de IA se usaron.',
	lead: 'Cifras de los pull requests de Calcite, actualizadas cada vez que se fusiona uno.',
	away: 'Ahora mismo no se pueden cargar las cifras. Inténtalo de nuevo en unos minutos.',
	open: 'Abrir el repositorio',
	nav: 'Cifras de GitHub',
	today: 'Hasta ahora',
	merged: 'Fusionados',
	mergedNote: 'pull requests desde el {date}',
	week: 'Últimos 7 días',
	weekNote: 'fusionados, {n} al día',
	wait: 'Tiempo hasta fusionar',
	waitNote: 'mediana, últimos 7 días',
	people: 'Colaboradores',
	peopleNote: 'con un pull request fusionado',
	models: {
		title: 'Modelos de IA',
		lead: 'Cada pull request indica qué modelos de IA se usaron. Si nombra varios, cuenta a partes iguales para cada uno.',
		other: 'Otros',
		none: 'Sin IA',
	},
	days: { title: 'Fusionados por día' },
	speed: {
		title: 'Velocidad',
		lead: 'La mediana de cada día. El tiempo de CI es una ejecución completa de las pruebas, con la espera por una máquina si la hay.',
		ci: 'Tiempo de CI',
		merge: 'Hasta fusionar',
		pass: 'Ejecuciones de CI correctas',
		passNote: '{passed} de {all}, últimos 7 días',
		typicalNote: 'mediana, últimos 7 días. La décima parte más lenta tarda {slow} o más',
	},
	hours: { title: 'Horas con más actividad', lead: 'Cuándo se fusionaron los pull requests en los últimos 28 días, en UTC.', less: 'Menos', more: 'Más', cell: '{weekday} {hour}:00, {n} fusionados' },
	contributors: { title: 'Colaboradores', how: 'Cómo colaborar' },
};

const pt: GithubDict = {
	title: 'GitHub',
	full: 'Calcite no GitHub: pull requests, colaboradores e modelos de IA',
	description: 'Números dos pull requests do Calcite: quantos são mesclados por dia, quanto tempo levam, quem os fez e quais modelos de IA foram usados.',
	lead: 'Números dos pull requests do Calcite, atualizados a cada mesclagem.',
	away: 'Não foi possível carregar os números agora. Tente de novo em alguns minutos.',
	open: 'Abrir o repositório',
	nav: 'Números do GitHub',
	today: 'Até agora',
	merged: 'Mesclados',
	mergedNote: 'pull requests desde {date}',
	week: 'Últimos 7 dias',
	weekNote: 'mesclados, {n} por dia',
	wait: 'Tempo até mesclar',
	waitNote: 'mediana, últimos 7 dias',
	people: 'Colaboradores',
	peopleNote: 'com um pull request mesclado',
	models: {
		title: 'Modelos de IA',
		lead: 'Cada pull request informa quais modelos de IA foram usados. Se citar vários, conta em partes iguais para cada um.',
		other: 'Outros',
		none: 'Sem IA',
	},
	days: { title: 'Mesclados por dia' },
	speed: {
		title: 'Velocidade',
		lead: 'A mediana de cada dia. O tempo de CI é uma execução completa dos testes, com a espera por uma máquina, se houver.',
		ci: 'Tempo de CI',
		merge: 'Até mesclar',
		pass: 'Execuções de CI aprovadas',
		passNote: '{passed} de {all}, últimos 7 dias',
		typicalNote: 'mediana, últimos 7 dias. O décimo mais lento leva {slow} ou mais',
	},
	hours: { title: 'Horários mais movimentados', lead: 'Quando os pull requests foram mesclados nos últimos 28 dias, em UTC.', less: 'Menos', more: 'Mais', cell: '{weekday} {hour}:00, {n} mesclados' },
	contributors: { title: 'Colaboradores', how: 'Como contribuir' },
};

const ja: GithubDict = {
	title: 'GitHub',
	full: 'GitHub での Calcite：プルリクエスト、貢献者、AI モデル',
	description: 'Calcite のプルリクエストの統計です。1 日のマージ数、マージまでの時間、作成者、使われた AI モデルがわかります。',
	lead: 'Calcite のプルリクエストの統計です。マージされるたびに更新されます。',
	away: '現在、統計を読み込めません。数分後にもう一度お試しください。',
	open: 'リポジトリを開く',
	nav: 'GitHub の統計',
	today: '今日（途中）',
	merged: 'マージ済み',
	mergedNote: '{date}からのプルリクエスト',
	week: '過去 7 日間',
	weekNote: 'マージ済み、1 日あたり {n} 件',
	wait: 'マージまでの時間',
	waitNote: '過去 7 日間の中央値',
	people: '貢献者',
	peopleNote: 'プルリクエストがマージされた人数',
	models: {
		title: 'AI モデル',
		lead: 'どのプルリクエストにも、使った AI モデルが書かれています。複数ある場合は、均等に分けて数えます。',
		other: 'その他',
		none: 'AI なし',
	},
	days: { title: '1 日のマージ数' },
	speed: {
		title: '速さ',
		lead: '各日の中央値です。CI 時間は全テストを 1 回実行する時間で、マシンの空きを待つ時間も含みます。',
		ci: 'CI 時間',
		merge: 'マージまで',
		pass: 'CI の成功率',
		passNote: '過去 7 日間、{all} 回中 {passed} 回',
		typicalNote: '過去 7 日間の中央値。遅いほうの 1 割は {slow}以上',
	},
	hours: { title: '活発な時間帯', lead: '過去 28 日間にプルリクエストがマージされた時刻です（UTC）。', less: '少ない', more: '多い', cell: '{weekday} {hour}:00、{n} 件' },
	contributors: { title: '貢献者', how: '貢献の方法' },
};

const zh: GithubDict = {
	title: 'GitHub',
	full: 'GitHub 上的 Calcite：拉取请求、贡献者和 AI 模型',
	description: 'Calcite 拉取请求的统计：每天合并多少、需要多久、由谁提交，以及使用了哪些 AI 模型。',
	lead: 'Calcite 拉取请求的统计，每次合并后更新。',
	away: '目前无法加载统计数据，请过几分钟再试。',
	open: '打开仓库',
	nav: 'GitHub 统计',
	today: '今天至今',
	merged: '已合并',
	mergedNote: '自{date}以来的拉取请求',
	week: '最近 7 天',
	weekNote: '已合并，平均每天 {n} 个',
	wait: '合并用时',
	waitNote: '最近 7 天的中位数',
	people: '贡献者',
	peopleNote: '有拉取请求被合并的人数',
	models: {
		title: 'AI 模型',
		lead: '每个拉取请求都会注明使用了哪些 AI 模型。如果列出多个，则平均计入每个模型。',
		other: '其他',
		none: '未使用 AI',
	},
	days: { title: '每日合并数' },
	speed: {
		title: '速度',
		lead: '每天的中位数。CI 用时是一次完整测试的时间，包括等待机器的时间。',
		ci: 'CI 用时',
		merge: '合并用时',
		pass: 'CI 通过率',
		passNote: '最近 7 天，{all} 次中有 {passed} 次通过',
		typicalNote: '最近 7 天的中位数。最慢的十分之一需要 {slow}或更久',
	},
	hours: { title: '最活跃的时段', lead: '最近 28 天内拉取请求的合并时间（UTC）。', less: '较少', more: '较多', cell: '{weekday} {hour}:00，合并 {n} 个' },
	contributors: { title: '贡献者', how: '如何参与贡献' },
};

const ru: GithubDict = {
	title: 'GitHub',
	full: 'Calcite на GitHub — пул-реквесты, участники и модели ИИ',
	description: 'Сколько пул-реквестов принимают в Calcite за день, сколько времени это занимает, кто их создаёт и какие модели ИИ использует.',
	lead: 'Статистика Calcite обновляется по мере принятия пул-реквестов.',
	away: 'Сейчас не удаётся загрузить статистику. Повторите попытку через несколько минут.',
	open: 'Открыть репозиторий',
	nav: 'Статистика GitHub',
	today: 'За сегодня',
	merged: 'Принято пул-реквестов',
	mergedNote: 'с {date}',
	week: 'Принято за 7 дней',
	weekNote: 'в среднем {n} в день',
	wait: 'Время до слияния',
	waitNote: 'медиана за последние 7 дней',
	people: 'Участники',
	peopleNote: 'с принятыми пул-реквестами',
	models: {
		title: 'Модели ИИ',
		lead: 'В каждом пул-реквесте указано, какие модели ИИ использовал автор. Если моделей несколько, доля пул-реквеста делится между ними поровну.',
		other: 'Другие',
		none: 'Без ИИ',
	},
	days: { title: 'Принятые пул-реквесты по дням' },
	speed: {
		title: 'Скорость',
		lead: 'Медианные значения за каждый день. Время CI включает полный прогон тестов и ожидание свободной машины.',
		ci: 'Время CI',
		merge: 'Время до слияния',
		pass: 'Успешные запуски CI',
		passNote: '{passed} из {all} за последние 7 дней',
		typicalNote: 'медиана за последние 7 дней. В 10 % самых медленных запусков проверки занимают {slow} или дольше',
	},
	hours: { title: 'Часы пик', lead: 'В какое время за последние 28 дней принимали пул-реквесты (UTC).', less: 'Меньше', more: 'Больше', cell: '{weekday}, {hour}:00 — принято {n}' },
	contributors: { title: 'Участники', how: 'Как внести вклад' },
};

const DICTS: Record<Locale, GithubDict> = { en, zh, ja, es, pt, nb, sv, de, pl, ru };

export const getGithubDict = (locale: Locale): GithubDict => DICTS[locale];
