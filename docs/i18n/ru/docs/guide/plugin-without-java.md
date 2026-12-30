---
title: Как написать плагин для Minecraft без Java
description: Четыре способа расширить возможности сервера Minecraft без кода на Java. Датапаки, Skript, Kotlin и Calcite, а также первый плагин с командой и сообщением о входе игрока.
---

# Как написать плагин для Minecraft без Java

| Способ | Где работает | На чём писать |
| --- | --- | --- |
| [Датапак](#data-packs) | Любой сервер Java Edition | Команды Minecraft и JSON |
| [Skript](#skript) | Paper | Фразы на английском языке |
| [Плагин для Calcite](#a-plugin-for-calcite) | Calcite | Calx или другой язык, который компилируется в WebAssembly |
| Kotlin | Paper | Kotlin с тем же API, что и у плагинов на Java |

Если для вашей задачи хватает встроенных команд Minecraft, используйте датапак. Он работает на любом сервере и не требует дополнительных программ.

## Плагин для Calcite {#a-plugin-for-calcite}

Этот плагин меняет сообщение о входе игрока на сервер и добавляет команду для броска игральной кости. Сервер сам соберёт плагин при запуске. Пример проверен на Calcite 1.0.0 в Linux.

### Подготовка {#get-ready}

1. [Установите Calcite](start.md) и запустите сервер один раз.
2. На том же компьютере [установите Calx](https://calxlang.com/guide/install/) — язык, на котором написан Calcite. Затем откройте новый терминал.
3. Перейдите в папку сервера и скачайте файлы для сборки плагинов. В обоих местах укажите свою версию Calcite вместо `1.0.0`.

   ```sh
   curl -L https://github.com/ellipog/calcite/archive/refs/tags/v1.0.0.tar.gz | tar xz --strip-components=1 calcite-1.0.0/plugins/sdk
   ```

4. Задайте в `calcite.properties` эти два параметра.

   ```properties
   compile-source-plugins=true
   trusted-source-plugins=greeter
   ```

### Код плагина {#write-it}

Создайте папку `plugins/greeter` и поместите в неё три файла.

В `plugin.toml` укажите сведения о плагине и разрешения, которые ему нужны.

```toml
id = "greeter"
name = "Greeter"
version = "0.1.0"
api_version = "1.0"
capabilities = ["events", "commands"]
```

В `calx.toml` укажите, что понадобится для сборки.

```toml
[package]
name = "greeter"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]

[dependencies]
calcite = { path = "../sdk" }
```

В `greeter.calx` поместите код самого плагина.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    roll: Roll
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}

@command("roll")
pub fn roll(ctx: GlobalCtx) -> Text ! Text {
    let n = (try ctx.random_u64()) % 6 + 1
    return Text.plain("You rolled {n}")
}
```

### Запуск {#run-it}

Введите `restart` в консоли. Убедитесь, что в журнале появилась строка о загрузке плагина.

```text
Loaded plugin greeter 0.1.0 (native)
```

Введите `roll` в консоли или `/roll` в игре. Вот пример ответа.

```text
You rolled 3
```

### Изменение плагина {#change-it}

Замените текст `You rolled {n}` на свой и сохраните файл. Затем перезагрузите плагин этой командой.

```text
plugin reload greeter
```

Примерно через секунду заработает новая версия, а игроки останутся на сервере. Если собрать плагин не удастся, старая версия продолжит работать, а в журнале будет указана причина ошибки.

### Что дальше {#go-on-from-here}

- Изучите [возможности плагинов](../../plugins/api/HOST_API.md). Отдельные руководства посвящены [командам](../../../../plugins/commands-and-permissions.md), [событиям](../../../../plugins/events.md), [хранению данных](../../../../plugins/data-and-config.md) и [меню](../../../../plugins/inventories.md).
- Посмотрите [примеры плагинов](../../../../../plugins/samples/README.md) для точек дома, запросов на телепортацию, фильтрации чата и сброса припасов с воздуха.
- [Упакуйте плагин](../../../../plugins/packaging.md) для других серверов и [магазина плагинов](https://calcitemc.com/ru/plugins).

### Другие языки {#other-languages}

Плагин для Calcite можно собрать и в виде [модуля WebAssembly](../../../../plugins/wasm.md). Подойдёт любой язык, который позволяет создать такой модуль и вызывать функции C. Например, [Ridgeline](https://github.com/nyxiereal/Ridgeline) написан на C. Функции объявлены в `plugins/sdk/include/calcite_v1.h`.

## Датапаки {#data-packs}

Датапак — это папка с текстовыми файлами в каталоге `datapacks` вашего мира. С помощью датапака можно добавить рецепты, добычу, достижения и функции. Функция — это список команд, которые выполняются при определённом событии. На Minecraft Wiki есть [руководство по созданию датапаков](https://minecraft.wiki/w/Tutorial:Creating_a_data_pack). В Calcite датапаки тоже работают.

## Skript {#skript}

[Skript](https://modrinth.com/plugin/skript) — плагин для Paper, который выполняет скрипты, написанные в виде фраз, например `send "Hello" to player`. Поместите скрипты в `plugins/Skript/scripts` и выполните `skript reload all`. На 27 декабря 2026 года последняя версия плагина была рассчитана на Minecraft 26.3.
