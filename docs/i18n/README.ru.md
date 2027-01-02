<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/logo/calcite-banner-dark.png">
    <img alt="Calcite" src="../../assets/logo/calcite-banner.png" width="100%">
  </picture>
</p>

Calcite — сервер Minecraft: Java Edition 26.4.1 с полной совместимостью с ванильным сервером, с нуля написанный на [Calx](https://calxlang.com). Игроки подключаются из обычной игры, а сам сервер работает так же, как сервер Mojang, читая и записывая те же миры, датапаки и `server.properties`.

[Скачать](https://calcitemc.com/ru/download) · [Документация](https://calcitemc.com/ru/docs) · [Магазин плагинов](https://calcitemc.com/ru/plugins) · [Статистика](https://calcitemc.com/ru/github) · [Discord](https://calcitemc.com/discord)

[English](../../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md) · [Português](README.pt-BR.md) · [Norsk](README.nb.md) · [Svenska](README.sv.md) · [Deutsch](README.de.md) · [Polski](README.pl.md) · Русский

## Возможности

- **Выживание.** Мобы, бои, редстоун, фермы, торговля, зачарование, набеги, Нижний мир, Энд и боссы работают как в ванильной игре.
- **Миры.** Из одного и того же сида получается тот же рельеф, что и на ванильном сервере. Мир можно [перенести с ванильного сервера на Calcite и обратно](https://calcitemc.com/ru/docs/vanilla#moving-a-world). Сначала сделайте резервную копию.
- **Команды и датапаки.** Поддерживаются ванильные команды, а также датапаки с функциями, рецептами, таблицами добычи и правилами генерации мира.
- **Учётные записи и чат.** Работают онлайн-режим с учётными записями Mojang, подписи сообщений в чате и прокси Velocity.
- **Перезапуски.** В Linux и macOS игроки остаются подключены, пока сервер перезапускается или переходит на новую сборку.
- **Сбои.** В Linux и macOS сервер сам запускается снова, а игроки [примерно через секунду](https://calcitemc.com/ru/docs/hosting#what-a-crash-costs-a-player) возвращаются в мир без повторного подключения.
- **Плагины.** Собственный API Calcite поддерживает нативные плагины и плагины WebAssembly, работающие в изолированной среде. Плагины могут добавлять блоки, предметы и миры, а также [заменять рельеф, ИИ мобов, бой и многое другое](../plugins/providers.md). Их можно перезагружать, пока сервер работает. Плагин, созданный для Calcite 1.0, продолжит работать во всех версиях 1.x.
- **Хостинг.** Есть сборки для Windows, Linux и macOS, образ Docker, шаблоны установки (eggs) для Pterodactyl и Pelican, предварительная генерация чанков и профилировщик.

## Ограничения

- **Один поток обновляет все сущности на каждом тике**, как и на ванильном сервере. Другие потоки генерируют, освещают, загружают и сохраняют чанки, а также кодируют и сжимают пакеты. Если доступно не менее трёх процессоров и игроки находятся далеко друг от друга, по разным потокам распределяются также естественное появление мобов, случайные тики, дождь и снег. При [`parallel-regions=false`](https://calcitemc.com/ru/docs/configuration#multithreading) эти четыре задачи тоже выполняются в одном потоке.
- **Плагины и моды для других серверов в Calcite напрямую не работают.** Это касается в том числе плагинов для Bukkit, Spigot и Paper, а также модов для Fabric, Forge и NeoForge. Для плагинов Bukkit и Paper разрабатывается [конвертер](../../tools/jar2calcite.calx). Пока с ним работают немногие плагины. С параметром `--inspect` он показывает, чего ещё не хватает конкретному плагину.
- **В Windows** после перезапуска сервера всем игрокам приходится подключаться заново, а после сбоя сервер остаётся выключенным, пока вы его не запустите.

## Как запустить сервер

Одна команда скачает последнюю ночную сборку, проверит её и настроит сервер по вашим ответам на несколько вопросов, в том числе о принятии лицензионного соглашения Minecraft.

В Windows выполните команду в PowerShell.

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

В Linux выполните эту команду в терминале.

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

Если вы не выбрали стабильные выпуски, установщик использует ночные сборки. Они собираются каждую ночь из последних изменений. Выбирайте стабильный выпуск, если вам важнее получить версию, в которую какое-то время вносились только исправления, чем самые новые функции. Для его установки выполните первую команду в Windows или вторую в Linux.

```powershell
irm https://calcitemc.com/install-stable.ps1 | iex
```

```sh
curl -fsSL https://calcitemc.com/install-stable.sh | sh
```

Позже можно [сменить канал обновлений](https://calcitemc.com/ru/docs/start#nightlies-and-stable-releases).

В руководстве [«Сервер Minecraft для друзей»](ru/docs/guide/friends.md) описано, как подключиться к вашему серверу. Ниже приведены шаги для установки вручную.

Указывая `eula=true` в этих командах, вы соглашаетесь с [лицензионным соглашением Minecraft](https://aka.ms/MinecraftEULA).

**Linux и macOS**

```sh
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar -xz
cd calcite
echo "eula=true" > eula.txt
./calcite
```

Для Linux на ARM64 скачайте `calcite-linux-arm64.tar.gz`, а для Mac с Apple Silicon — `calcite-macos-arm64.tar.gz`. В минимальной установке Linux может понадобиться сначала установить [libcurl и сертификаты центров сертификации](https://calcitemc.com/ru/docs/start#download-a-nightly).

**Windows** (PowerShell)

```powershell
curl.exe -LO https://calcitemc.com/download/archive/calcite-windows-x64.zip
Expand-Archive calcite-windows-x64.zip .
cd calcite
Set-Content eula.txt "eula=true"
.\start.cmd
```

**Docker**

```sh
docker run -d -it --name calcite -p 25565:25565 \
  -v calcite-data:/data -e EULA=true --stop-timeout 60 \
  ghcr.io/ellipog/calcite:nightly
```

Эти команды скачивают последнюю ночную сборку. Чтобы получить последний стабильный выпуск, скачайте архив с `https://calcitemc.com/download/archive/release/` вместо `https://calcitemc.com/download/archive/` или используйте образ Docker `ghcr.io/ellipog/calcite:latest`.

При первом запуске сервер скачает у Mojang несколько мегабайт игровых данных и создаст новый мир. Когда появится сообщение о готовности, можно подключаться по адресу `localhost`.

```text
   calcite   Minecraft 26.4.1 · ready in 1567.1 ms

  ›  Address    localhost:25565
  ›  Accounts   checked with Mojang
  ›  World      Default, 10 chunks in view, 10 simulated
  ›  Players    up to 20
```

На [странице загрузки](https://calcitemc.com/ru/download) есть все сборки, включая вариант для процессоров без AVX2. Там же можно сразу включить в архив настройки, белый список и список операторов. В руководстве [«Первые шаги»](ru/docs/guide/start.md) описан каждый этап установки и сборка Calcite из исходного кода.

Раз в час сервер сообщает calcitemc.com, что он работает, отправляя [только случайный идентификатор](https://calcitemc.com/ru/docs/configuration#heartbeat). Чтобы отключить эту функцию, задайте `heartbeat=false` в `calcite.properties`.

## Тесты производительности

<p>
  <picture>
    <source media="(min-width: 700px) and (prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-dark.png">
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-phone-dark.png">
    <source media="(max-width: 699px)" srcset="../../assets/readme/worldgen-phone.png">
    <img alt="Столбчатая диаграмма скорости генерации ванильного рельефа в чанках в секунду на 32 потоках. Точные значения приведены в таблице ниже." src="../../assets/readme/worldgen.png" width="100%">
  </picture>
</p>

В таблице показано, сколько чанков ванильного рельефа сервер генерирует за секунду при разном числе потоков.

<!-- worldgen: written by `bun run readme` in site/ from bench/results -->

| Сервер | 1 поток | 8 потоков | 32 потока |
| --- | ---: | ---: | ---: |
| **Calcite** | **599** | **3 721** | **5 539** |
| Pumpkin | 129 | 519 | 1 346 |
| C2ME | 83 | 665 | 1 265 |
| Paper | 90 | 668 | 797 |
| Vanilla | 63 | 230 | 253 |

<!-- /worldgen -->

Тесты проведены в Linux на i9-13900K. В таблице приведена медиана трёх запусков. Calcite работал на Minecraft 26.4.1, Pumpkin на 26.4, остальные на 26.3. В тестах на 1 и 8 потоках ограничение действовало на весь процесс Pumpkin, а у остальных серверов касалось только потоков генерации мира.

На том же компьютере проведены ещё четыре измерения.

| Что измеряли | Результат |
| --- | --- |
| Клиент Mojang подключается к новому миру при дальности прорисовки 32 чанка (Minecraft 26.4) | Клиент получает все 3 725 чанков за 3,2 с |
| Тот же клиент летит со скоростью 269 блоков в секунду, в 25 раз быстрее обычного | Загружено в среднем 98,4 % чанков в поле зрения и никогда не меньше 93,6 % |
| Расход памяти сервера без игроков, с одним неподвижным игроком и на пике во время его полёта | 176 MiB, 791 MiB и 1 365 MiB соответственно |
| Расчёт освещения рельефа по сравнению с ванильным движком освещения (Minecraft 26.4.1) | В 4,6 раза быстрее при одинаковом освещении |

Длительность тика пока не сравнивали с другими серверами. На [странице тестов производительности](../../bench/README.md) (на английском языке) приведены полные результаты и инструкции по запуску каждого теста.

## Плагины

Плагины пишут на Calx. Из одного и того же исходного кода можно собрать нативную библиотеку или модуль WebAssembly, который работает в изолированной среде. Этот плагин меняет сообщение о входе игрока на сервер.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}
```

Начните с руководства [«Ваш первый плагин»](../plugins/first-plugin.md) или посмотрите [примеры плагинов](../../plugins/samples/README.md).

## Как проверяется совместимость с ванильным сервером

[Тестовый стенд](../../rig/README.md) подаёт одни и те же входные данные ванильному серверу и Calcite и побитово сравнивает результаты: рельеф, освещение, пакеты, мобы, редстоун, жидкости, бои, предметы, датапаки и команды более чем в тысяче игровых сеансов и наборов проверок. Для каждого пул-реквеста запускаются те проверки, на которые могут повлиять изменения.

Calcite обеспечивает полную совместимость с ванильным сервером везде, где разница заметна игроку или влияет на работу фермы или датапака. Ни одно из намеренных отличий не меняет редстоун, бой или ИИ мобов; каждое место, где Calcite намеренно отличается, например исправленные ошибки и уязвимости, занесено [в отдельный список](../../rig/differences/README.md), а всё остальное считается ошибкой.

## Документация

**Управление сервером** · [Первые шаги](ru/docs/guide/start.md) · [Сервер Minecraft для друзей](ru/docs/guide/friends.md) · [Переход с ванильного сервера или Paper](ru/docs/guide/vanilla.md) · [Настройка сервера](ru/docs/guide/configuration.md) · [Сервер Minecraft в Docker](ru/docs/guide/docker.md) · [Шаблон установки для Pterodactyl и Pelican](ru/docs/guide/pterodactyl.md) · [Перезапуски, сбои и хостинг](ru/docs/hosting.md) · [Как устранить лаги на сервере](ru/docs/guide/lag.md) · [Поиск причин лагов с помощью профилировщика](ru/docs/guide/profiling.md) · [Как заранее сгенерировать чанки](ru/docs/pregen.md) · [Сервер за прокси](ru/docs/guide/proxies.md) · [Консоль](ru/docs/guide/console.md) · [Запись и воспроизведение](ru/docs/guide/recording.md) · [Карты миров и генераторов](ru/docs/guide/maps.md)

**Разработка плагинов** · [Ваш первый плагин](../plugins/first-plugin.md) · [API плагинов и все руководства](ru/plugins/api/HOST_API.md) · [Справочник API](../plugins/api/README.md) · [Упаковка](../plugins/packaging.md) · [WebAssembly](../plugins/wasm.md) · [Тестирование](../plugins/testing.md) · [Примеры](../../plugins/samples/README.md)

**Работа над Calcite** (на английском языке) · [Как внести свой вклад](../../CONTRIBUTING.md) · [Исходный код](../../src/README.md) · [Тестовый стенд](../../rig/README.md) · [Тесты производительности](../../bench/README.md) · [Генератор данных](../../oracle/datagen/README.md) · [Сайт](../../site/README.md) · [План разработки](../PLAN.md) · [Журнал решений](../decisions.md)

## Помощь и участие в разработке

Сообщайте об ошибках и предлагайте новые функции в [GitHub Issues](https://github.com/ellipog/calcite/issues). Вопросы можно задавать в [Discord](https://calcitemc.com/discord). О том, как предложить изменения, читайте в [CONTRIBUTING](../../CONTRIBUTING.md). Обозначения вроде CAL-163 и CLX-580 в документации и коммитах — внутренние номера задач.

## Лицензия

Calcite — проект с открытым исходным кодом под [лицензией MIT](../../LICENSE). Компоненты с другими лицензиями перечислены в [NOTICE](../../NOTICE). Для плагина можно выбрать любую лицензию.

В Calcite нет кода или ресурсов Mojang. Ванильные данные сервер читает из JAR-файла клиента Mojang. Он использует установленную копию игры или скачивает только нужную часть JAR-файла.

Calcite не является официальным продуктом Minecraft. Проект не связан с Mojang или Microsoft и не получил их одобрения.
