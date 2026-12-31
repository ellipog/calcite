// The page of each Minecraft version. `{version}` is that version and `{newest}` the newest one
// Calcite runs.

import type { Locale } from './config';

export interface VersionsDict {
	title: string;
	/** The title in a browser's tab and in search results. */
	full: string;
	description: string;
	/** Whether the version is still updated. `{stable}` is a release of Calcite. */
	support: Record<'current' | 'lastStable' | 'maintenance' | 'unsupported', string>;
	builds: string;
	fixes: string;
	noStable: string;
	/** `{version}` is a release of Calcite. */
	earlier: string;
	protocol: string;
	pluginApi: string;
	join: string;
	joinText: string;
	upgrade: string;
	upgradeType: string;
	upgradeDoes: string;
	/** Before the command that changes the update channel. */
	onlyNightly: string;
	onlyStable: string;
	fromOthers: string;
	back: string;
	backText: string;
	others: string;
}

const EN: VersionsDict = {
	title: 'Minecraft {version} server',
	full: 'Minecraft {version} server: Calcite builds and world upgrades',
	description: 'Calcite builds that run a Minecraft: Java Edition {version} server on Windows, Linux and macOS, and how to move an older world to {version}.',
	support: {
		current: 'Minecraft {version} is the newest version Calcite runs, and it gets new builds.',
		lastStable: 'Nightlies are now for Minecraft {newest}. The newest stable release, Calcite {stable}, still runs {version}.',
		maintenance: 'Minecraft {version} only gets bug fixes. The newest version Calcite runs is {newest}.',
		unsupported: 'Minecraft {version} no longer gets new builds. The newest version Calcite runs is {newest}.',
	},
	builds: 'Calcite for {version}',
	fixes: 'Bug fixes only',
	noStable: 'There is no stable release for Minecraft {version} yet.',
	earlier: 'Earlier stable releases',
	protocol: 'Protocol {n}',
	pluginApi: 'Plugin API {n}',
	join: 'Who can join',
	joinText: 'Players need Minecraft: Java Edition {version}. For players on another version, see [how to let older versions join](/docs/older-versions).',
	upgrade: 'Move a world to {version}',
	upgradeType: 'If the server already runs Calcite with an older Minecraft version, type this in its console:',
	upgradeDoes: 'It checks that the plugins fit {version}, copies the world and the plugins to `backups`, and restarts with the new build. Players are disconnected and need Minecraft {version} to join again.',
	onlyNightly: 'Only nightlies run {version} so far. If the server follows stable releases, type this first:',
	onlyStable: 'Only a stable release runs {version}. If the server follows nightlies, type this first:',
	fromOthers: 'For a world from vanilla or Paper, see [Moving a world](/docs/vanilla#moving-a-world).',
	back: 'Going back',
	backText: "A world can't go back to an older Minecraft version. Calcite upgrades it as vanilla does, and the older version can't open it after that. `upgrade` refuses to go to an older version too. Keep the copy from before the upgrade: the older build can still open that one.",
	others: 'Other versions',
};

const ZH: VersionsDict = {
	title: 'Minecraft {version} 服务端',
	full: 'Minecraft {version} 服务端：Calcite 构建与世界升级',
	description: '可在 Windows、Linux 和 macOS 上运行 Minecraft Java 版 {version} 服务器的 Calcite 构建，以及如何把旧世界升级到 {version}。',
	support: {
		current: 'Minecraft {version} 是 Calcite 支持的最新版本，会持续发布新构建。',
		lastStable: '每夜构建现已转到 Minecraft {newest}。最新的稳定版 Calcite {stable} 仍运行 {version}。',
		maintenance: 'Minecraft {version} 仅修复缺陷。Calcite 支持的最新版本是 {newest}。',
		unsupported: 'Minecraft {version} 不再发布新构建。Calcite 支持的最新版本是 {newest}。',
	},
	builds: '适用于 {version} 的 Calcite',
	fixes: '仅修复缺陷',
	noStable: '目前还没有适用于 Minecraft {version} 的稳定版。',
	earlier: '更早的稳定版',
	protocol: '协议 {n}',
	pluginApi: '插件 API {n}',
	join: '谁可以加入',
	joinText: '玩家需要 Minecraft Java 版 {version}。使用其他版本的玩家请参阅[如何让旧版本加入](/docs/older-versions)。',
	upgrade: '把世界升级到 {version}',
	upgradeType: '如果服务器已经在用 Calcite 运行较旧的 Minecraft 版本，请在控制台输入：',
	upgradeDoes: '它会检查插件是否兼容 {version}，把世界和插件复制到 `backups`，然后用新构建重新启动。玩家会断开连接，需要使用 Minecraft {version} 才能重新加入。',
	onlyNightly: '目前只有每夜构建支持 {version}。如果服务器使用稳定版，请先输入：',
	onlyStable: '只有稳定版支持 {version}。如果服务器使用每夜构建，请先输入：',
	fromOthers: '如果世界来自原版或 Paper，请参阅[迁移世界](/docs/vanilla#moving-a-world)。',
	back: '退回旧版本',
	backText: '世界无法退回较旧的 Minecraft 版本。Calcite 会像原版一样升级世界，之后旧版本就无法再打开它。`upgrade` 也不允许降级。请保留升级前的副本，旧构建仍能打开那一份。',
	others: '其他版本',
};

const JA: VersionsDict = {
	title: 'Minecraft {version} サーバー',
	full: 'Minecraft {version} サーバー：Calcite のビルドとワールドのアップグレード',
	description: 'Minecraft: Java Edition {version} のサーバーを Windows、Linux、macOS で動かせる Calcite のビルドと、古いワールドを {version} に移す方法。',
	support: {
		current: 'Minecraft {version} は Calcite が対応する最新バージョンで、新しいビルドが公開されています。',
		lastStable: 'ナイトリーは Minecraft {newest} に移りました。最新の安定版 Calcite {stable} は、引き続き {version} で動きます。',
		maintenance: 'Minecraft {version} には不具合修正のみが提供されます。Calcite が対応する最新バージョンは {newest} です。',
		unsupported: 'Minecraft {version} の新しいビルドはもう公開されません。Calcite が対応する最新バージョンは {newest} です。',
	},
	builds: '{version} 用の Calcite',
	fixes: '不具合修正のみ',
	noStable: 'Minecraft {version} 用の安定版はまだありません。',
	earlier: '以前の安定版',
	protocol: 'プロトコル {n}',
	pluginApi: 'プラグイン API {n}',
	join: '参加できるプレイヤー',
	joinText: 'プレイヤーには Minecraft: Java Edition {version} が必要です。ほかのバージョンのプレイヤーについては、[古いバージョンから参加できるようにする方法](/docs/older-versions)をご覧ください。',
	upgrade: 'ワールドを {version} に移す',
	upgradeType: 'すでに Calcite で古い Minecraft バージョンのサーバーを動かしている場合は、コンソールに次のように入力します。',
	upgradeDoes: 'プラグインが {version} に対応しているかを確認し、ワールドとプラグインを `backups` にコピーしてから、新しいビルドで再起動します。プレイヤーは切断され、再び参加するには Minecraft {version} が必要です。',
	onlyNightly: '{version} に対応しているのは、今のところナイトリーだけです。サーバーが安定版を使っている場合は、先に次のように入力します。',
	onlyStable: '{version} に対応しているのは安定版だけです。サーバーがナイトリーを使っている場合は、先に次のように入力します。',
	fromOthers: 'バニラや Paper のワールドについては、[ワールドの移行](/docs/vanilla#moving-a-world)をご覧ください。',
	back: '元のバージョンに戻す',
	backText: 'ワールドを古い Minecraft バージョンに戻すことはできません。Calcite はバニラと同じようにワールドをアップグレードし、その後は古いバージョンで開けなくなります。`upgrade` でも古いバージョンには戻せません。アップグレード前のコピーを残しておいてください。古いビルドで開けるのはそのコピーです。',
	others: 'ほかのバージョン',
};

const ES: VersionsDict = {
	title: 'Servidor de Minecraft {version}',
	full: 'Servidor de Minecraft {version}: Calcite y cómo actualizar mundos',
	description: 'Calcite para un servidor de Minecraft: Java Edition {version} en Windows, Linux y macOS, y cómo pasar un mundo antiguo a {version}.',
	support: {
		current: 'Minecraft {version} es la versión más nueva que admite Calcite y recibe compilaciones nuevas.',
		lastStable: 'Las nightlies ya son para Minecraft {newest}. La versión estable más reciente, Calcite {stable}, sigue siendo para {version}.',
		maintenance: 'Minecraft {version} solo recibe correcciones. La versión más nueva que admite Calcite es {newest}.',
		unsupported: 'Minecraft {version} ya no recibe compilaciones nuevas. La versión más nueva que admite Calcite es {newest}.',
	},
	builds: 'Calcite para {version}',
	fixes: 'Solo correcciones',
	noStable: 'Todavía no hay una versión estable para Minecraft {version}.',
	earlier: 'Versiones estables anteriores',
	protocol: 'Protocolo {n}',
	pluginApi: 'API de plugins {n}',
	join: 'Quién puede entrar',
	joinText: 'Los jugadores necesitan Minecraft: Java Edition {version}. Para quienes usan otra versión, consulta [cómo dejar entrar versiones anteriores](/docs/older-versions).',
	upgrade: 'Pasar un mundo a {version}',
	upgradeType: 'Si el servidor ya usa Calcite con una versión anterior de Minecraft, escribe esto en su consola:',
	upgradeDoes: 'Comprueba que los plugins sirvan para {version}, copia el mundo y los plugins en `backups` y reinicia con la compilación nueva. Los jugadores se desconectan y necesitan Minecraft {version} para volver a entrar.',
	onlyNightly: 'Por ahora solo las nightlies admiten {version}. Si el servidor sigue las versiones estables, escribe antes esto:',
	onlyStable: 'Solo una versión estable admite {version}. Si el servidor sigue las nightlies, escribe antes esto:',
	fromOthers: 'Para un mundo de vanilla o Paper, consulta [Mover un mundo](/docs/vanilla#moving-a-world).',
	back: 'Volver atrás',
	backText: 'Un mundo no puede volver a una versión anterior de Minecraft. Calcite lo actualiza igual que vanilla y, después, la versión anterior ya no puede abrirlo. `upgrade` tampoco permite pasar a una versión anterior. Guarda la copia de antes del cambio: la compilación anterior todavía puede abrirla.',
	others: 'Otras versiones',
};

const PT: VersionsDict = {
	title: 'Servidor de Minecraft {version}',
	full: 'Servidor de Minecraft {version}: Calcite e como atualizar mundos',
	description: 'Calcite para um servidor de Minecraft: Java Edition {version} no Windows, Linux e macOS, e como levar um mundo antigo para a {version}.',
	support: {
		current: 'O Minecraft {version} é a versão mais nova que o Calcite roda e recebe builds novas.',
		lastStable: 'As nightlies agora são para o Minecraft {newest}. A versão estável mais recente, Calcite {stable}, ainda é para a {version}.',
		maintenance: 'O Minecraft {version} só recebe correções. A versão mais nova que o Calcite roda é a {newest}.',
		unsupported: 'O Minecraft {version} não recebe mais builds novas. A versão mais nova que o Calcite roda é a {newest}.',
	},
	builds: 'Calcite para a {version}',
	fixes: 'Apenas correções',
	noStable: 'Ainda não há uma versão estável para o Minecraft {version}.',
	earlier: 'Versões estáveis anteriores',
	protocol: 'Protocolo {n}',
	pluginApi: 'API de plugins {n}',
	join: 'Quem pode entrar',
	joinText: 'Os jogadores precisam do Minecraft: Java Edition {version}. Para quem usa outra versão, veja [como deixar versões antigas entrarem](/docs/older-versions).',
	upgrade: 'Levar um mundo para a {version}',
	upgradeType: 'Se o servidor já usa o Calcite com uma versão mais antiga do Minecraft, digite isto no console dele:',
	upgradeDoes: 'Ele verifica se os plugins servem para a {version}, copia o mundo e os plugins para `backups` e reinicia com a build nova. Os jogadores são desconectados e precisam do Minecraft {version} para entrar de novo.',
	onlyNightly: 'Por enquanto, só as nightlies rodam a {version}. Se o servidor segue as versões estáveis, digite isto antes:',
	onlyStable: 'Só uma versão estável roda a {version}. Se o servidor segue as nightlies, digite isto antes:',
	fromOthers: 'Para um mundo do vanilla ou do Paper, veja [Movendo um mundo](/docs/vanilla#moving-a-world).',
	back: 'Voltar atrás',
	backText: 'Um mundo não pode voltar para uma versão mais antiga do Minecraft. O Calcite o atualiza como o vanilla e, depois disso, a versão antiga não consegue mais abri-lo. O `upgrade` também não aceita ir para uma versão mais antiga. Guarde a cópia de antes do upgrade: a build antiga ainda consegue abri-la.',
	others: 'Outras versões',
};

const NB: VersionsDict = {
	title: 'Minecraft {version}-server',
	full: 'Minecraft {version}-server: Calcite og oppgradering av verdener',
	description: 'Calcite for en Minecraft: Java Edition {version}-server på Windows, Linux og macOS, og hvordan du flytter en eldre verden til {version}.',
	support: {
		current: 'Minecraft {version} er den nyeste versjonen Calcite støtter, og den får nye bygg.',
		lastStable: 'Nightlyene er nå for Minecraft {newest}. Den nyeste stabile utgivelsen, Calcite {stable}, er fortsatt for {version}.',
		maintenance: 'Minecraft {version} får bare feilrettinger. Den nyeste versjonen Calcite støtter, er {newest}.',
		unsupported: 'Minecraft {version} får ikke lenger nye bygg. Den nyeste versjonen Calcite støtter, er {newest}.',
	},
	builds: 'Calcite for {version}',
	fixes: 'Bare feilrettinger',
	noStable: 'Det finnes ingen stabil utgivelse for Minecraft {version} ennå.',
	earlier: 'Tidligere stabile utgivelser',
	protocol: 'Protokoll {n}',
	pluginApi: 'Plugin-API {n}',
	join: 'Hvem kan bli med',
	joinText: 'Spillerne trenger Minecraft: Java Edition {version}. For spillere på en annen versjon, se [slik lar du eldre versjoner koble til](/docs/older-versions).',
	upgrade: 'Flytt en verden til {version}',
	upgradeType: 'Kjører serveren allerede Calcite med en eldre Minecraft-versjon, skriver du dette i konsollen:',
	upgradeDoes: 'Den sjekker at pluginene passer til {version}, kopierer verdenen og pluginene til `backups` og starter på nytt med det nye bygget. Spillerne kobles fra og trenger Minecraft {version} for å koble til igjen.',
	onlyNightly: 'Foreløpig er det bare nightlyer som støtter {version}. Følger serveren stabile utgivelser, skriver du dette først:',
	onlyStable: 'Bare en stabil utgivelse støtter {version}. Følger serveren nightlyer, skriver du dette først:',
	fromOthers: 'Kommer verdenen fra vanilla eller Paper, se [Flytt en verden](/docs/vanilla#moving-a-world).',
	back: 'Tilbake til en eldre versjon',
	backText: 'En verden kan ikke gå tilbake til en eldre Minecraft-versjon. Calcite oppgraderer den slik vanilla gjør, og etterpå kan ikke den eldre versjonen åpne den. `upgrade` går heller ikke til en eldre versjon. Ta vare på kopien fra før oppgraderingen. Den kan det eldre bygget fortsatt åpne.',
	others: 'Andre versjoner',
};

const SV: VersionsDict = {
	title: 'Minecraft {version}-server',
	full: 'Minecraft {version}-server: Calcite och uppgradering av världar',
	description: 'Calcite för en Minecraft: Java Edition {version}-server på Windows, Linux och macOS, och hur du flyttar en äldre värld till {version}.',
	support: {
		current: 'Minecraft {version} är den nyaste versionen som Calcite stöder, och den får nya byggen.',
		lastStable: 'Nightlyerna är nu för Minecraft {newest}. Den senaste stabila versionen, Calcite {stable}, är fortfarande för {version}.',
		maintenance: 'Minecraft {version} får bara felrättningar. Den nyaste versionen som Calcite stöder är {newest}.',
		unsupported: 'Minecraft {version} får inte längre nya byggen. Den nyaste versionen som Calcite stöder är {newest}.',
	},
	builds: 'Calcite för {version}',
	fixes: 'Bara felrättningar',
	noStable: 'Det finns ingen stabil version för Minecraft {version} än.',
	earlier: 'Tidigare stabila versioner',
	protocol: 'Protokoll {n}',
	pluginApi: 'Plugin-API {n}',
	join: 'Vilka som kan ansluta',
	joinText: 'Spelarna behöver Minecraft: Java Edition {version}. För spelare på en annan version, se [så låter du äldre versioner ansluta](/docs/older-versions).',
	upgrade: 'Flytta en värld till {version}',
	upgradeType: 'Om servern redan kör Calcite med en äldre Minecraft-version skriver du det här i konsolen:',
	upgradeDoes: 'Den kontrollerar att pluginerna passar {version}, kopierar världen och pluginerna till `backups` och startar om med det nya bygget. Spelarna kopplas bort och behöver Minecraft {version} för att ansluta igen.',
	onlyNightly: 'Än så länge är det bara nightlyer som stöder {version}. Om servern följer stabila versioner skriver du det här först:',
	onlyStable: 'Bara en stabil version stöder {version}. Om servern följer nightlyer skriver du det här först:',
	fromOthers: 'Om världen kommer från vanilla eller Paper, se [Flytta en värld](/docs/vanilla#moving-a-world).',
	back: 'Tillbaka till en äldre version',
	backText: 'En värld kan inte gå tillbaka till en äldre Minecraft-version. Calcite uppgraderar den som vanilla gör, och efter det kan den äldre versionen inte öppna den. `upgrade` går inte heller till en äldre version. Spara kopian från före uppgraderingen. Den kan det äldre bygget fortfarande öppna.',
	others: 'Andra versioner',
};

const DE: VersionsDict = {
	title: 'Minecraft-Server {version}',
	full: 'Minecraft-Server {version}: Calcite-Builds und Welten-Upgrade',
	description: 'Calcite-Builds für einen Server mit Minecraft: Java Edition {version} unter Windows, Linux und macOS. So bringst du eine ältere Welt auf {version}.',
	support: {
		current: 'Minecraft {version} ist die neueste Version, die Calcite unterstützt. Dafür erscheinen neue Builds.',
		lastStable: 'Nightly-Builds gibt es jetzt für Minecraft {newest}. Die neueste stabile Version, Calcite {stable}, ist noch für {version}.',
		maintenance: 'Für Minecraft {version} gibt es nur noch Fehlerbehebungen. Die neueste Version, die Calcite unterstützt, ist {newest}.',
		unsupported: 'Für Minecraft {version} gibt es keine neuen Builds mehr. Die neueste Version, die Calcite unterstützt, ist {newest}.',
	},
	builds: 'Calcite für {version}',
	fixes: 'Nur Fehlerbehebungen',
	noStable: 'Für Minecraft {version} gibt es noch keine stabile Version.',
	earlier: 'Frühere stabile Versionen',
	protocol: 'Protokoll {n}',
	pluginApi: 'Plugin-API {n}',
	join: 'Wer beitreten kann',
	joinText: 'Spieler brauchen Minecraft: Java Edition {version}. Für Spieler mit einer anderen Version siehe [ältere Versionen auf den Server lassen](/docs/older-versions).',
	upgrade: 'Eine Welt auf {version} bringen',
	upgradeType: 'Läuft auf dem Server schon Calcite mit einer älteren Minecraft-Version, gib das in der Konsole ein:',
	upgradeDoes: 'Calcite prüft, ob die Plugins zu {version} passen, kopiert die Welt und die Plugins nach `backups` und startet mit dem neuen Build neu. Die Spieler werden getrennt und brauchen Minecraft {version}, um wieder beizutreten.',
	onlyNightly: 'Bisher gibt es nur Nightly-Builds für {version}. Nutzt der Server stabile Versionen, gib zuerst das ein:',
	onlyStable: 'Für {version} gibt es nur eine stabile Version. Nutzt der Server Nightly-Builds, gib zuerst das ein:',
	fromOthers: 'Für eine Welt von Vanilla oder Paper siehe [Eine Welt übertragen](/docs/vanilla#moving-a-world).',
	back: 'Zurück zu einer älteren Version',
	backText: 'Eine Welt kann nicht zu einer älteren Minecraft-Version zurück. Calcite aktualisiert sie wie Vanilla, und danach kann die ältere Version sie nicht mehr öffnen. Auch `upgrade` wechselt nicht zu einer älteren Version. Behalte die Kopie von vor dem Upgrade: Der ältere Build kann sie weiterhin öffnen.',
	others: 'Andere Versionen',
};

const PL: VersionsDict = {
	title: 'Serwer Minecraft {version}',
	full: 'Serwer Minecraft {version}: wydania Calcite i aktualizacja świata',
	description: 'Wydania Calcite dla serwera Minecraft: Java Edition {version} na Windows, Linux i macOS oraz jak przenieść starszy świat do wersji {version}.',
	support: {
		current: 'Minecraft {version} to najnowsza wersja obsługiwana przez Calcite i dostaje nowe wydania.',
		lastStable: 'Nocne wydania są już dla Minecrafta {newest}. Najnowsze stabilne wydanie, Calcite {stable}, nadal jest dla {version}.',
		maintenance: 'Minecraft {version} dostaje tylko poprawki błędów. Najnowsza wersja obsługiwana przez Calcite to {newest}.',
		unsupported: 'Minecraft {version} nie dostaje już nowych wydań. Najnowsza wersja obsługiwana przez Calcite to {newest}.',
	},
	builds: 'Calcite dla {version}',
	fixes: 'Tylko poprawki błędów',
	noStable: 'Nie ma jeszcze stabilnego wydania dla Minecrafta {version}.',
	earlier: 'Wcześniejsze stabilne wydania',
	protocol: 'Protokół {n}',
	pluginApi: 'API wtyczek {n}',
	join: 'Kto może dołączyć',
	joinText: 'Gracze potrzebują Minecraft: Java Edition {version}. Jeśli gracze mają inną wersję, zobacz, [jak wpuścić starsze wersje](/docs/older-versions).',
	upgrade: 'Przenieś świat do wersji {version}',
	upgradeType: 'Jeśli serwer działa już na Calcite ze starszą wersją Minecrafta, wpisz w jego konsoli:',
	upgradeDoes: 'Calcite sprawdza, czy wtyczki pasują do wersji {version}, kopiuje świat i wtyczki do `backups` i uruchamia się ponownie z nowym wydaniem. Gracze zostają rozłączeni i potrzebują Minecrafta {version}, żeby wrócić.',
	onlyNightly: 'Na razie wersję {version} obsługują tylko nocne wydania. Jeśli serwer korzysta ze stabilnych, najpierw wpisz:',
	onlyStable: 'Wersję {version} obsługuje tylko stabilne wydanie. Jeśli serwer korzysta z nocnych, najpierw wpisz:',
	fromOthers: 'Jeśli świat pochodzi z serwera vanilla lub Paper, zobacz [Przenoszenie świata](/docs/vanilla#moving-a-world).',
	back: 'Powrót do starszej wersji',
	backText: 'Świat nie może wrócić do starszej wersji Minecrafta. Calcite aktualizuje go tak jak vanilla i potem starsza wersja nie może go już otworzyć. `upgrade` też nie przechodzi na starszą wersję. Zachowaj kopię sprzed aktualizacji: starsze wydanie nadal ją otworzy.',
	others: 'Inne wersje',
};

const RU: VersionsDict = {
	title: 'Сервер Minecraft {version}',
	full: 'Сборки Calcite и обновление мира для сервера Minecraft {version}',
	description: 'Сборки Calcite для сервера Minecraft: Java Edition {version} на Windows, Linux и macOS. Как обновить старый мир до версии {version}.',
	support: {
		current: 'Minecraft {version} — новейшая версия игры, которую поддерживает Calcite. Для неё выходят новые сборки.',
		lastStable: 'Ночные сборки уже рассчитаны на Minecraft {newest}. Последний стабильный выпуск Calcite {stable} по-прежнему работает с версией {version}.',
		maintenance: 'Для Minecraft {version} выходят только исправления ошибок. Новейшая версия игры, которую поддерживает Calcite, — {newest}.',
		unsupported: 'Для Minecraft {version} больше нет новых сборок. Новейшая версия игры, которую поддерживает Calcite, — {newest}.',
	},
	builds: 'Calcite для {version}',
	fixes: 'Только исправления ошибок',
	noStable: 'Стабильного выпуска для Minecraft {version} пока нет.',
	earlier: 'Предыдущие стабильные выпуски',
	protocol: 'Протокол {n}',
	pluginApi: 'API плагинов {n}',
	join: 'Кто может подключиться',
	joinText: 'Для подключения нужен Minecraft: Java Edition {version}. Если у игроков другая версия, узнайте, [как разрешить вход со старых версий](/docs/older-versions).',
	upgrade: 'Обновление мира до версии {version}',
	upgradeType: 'Если сервер уже работает на Calcite для более ранней версии Minecraft, введите в консоли сервера эту команду.',
	upgradeDoes: 'Calcite проверит совместимость плагинов с версией {version}, скопирует мир и плагины в `backups` и перезапустится с новой сборкой. Все игроки будут отключены от сервера. Чтобы вернуться, им понадобится Minecraft {version}.',
	onlyNightly: 'Пока версию {version} поддерживают только ночные сборки. Если сервер использует стабильные выпуски, сначала введите эту команду.',
	onlyStable: 'Версию {version} поддерживает только стабильный выпуск. Если сервер использует ночные сборки, сначала введите эту команду.',
	fromOthers: 'Если мир создан на ванильном сервере или Paper, следуйте [инструкции по переносу мира](/docs/vanilla#moving-a-world).',
	back: 'Возврат к старой версии',
	backText: 'Вернуть мир на старую версию Minecraft нельзя. Calcite обновляет мир так же, как ванильный сервер. После этого старая версия уже не сможет его открыть. Команда `upgrade` тоже не позволяет перейти на старую версию. Сохраните копию мира, сделанную до обновления. Старая сборка сможет её открыть.',
	others: 'Другие версии',
};

const DICTS: Record<Locale, VersionsDict> = { en: EN, zh: ZH, ja: JA, es: ES, pt: PT, nb: NB, sv: SV, de: DE, pl: PL, ru: RU };

export const getVersionsDict = (locale: Locale): VersionsDict => DICTS[locale];
