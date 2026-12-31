---
title: Как запустить сервер с модом Create и плагинами
description: Как играть с модом Create и плагинами на одном сервере Minecraft. Для 26.4.1 подойдёт Create Onward на Calcite, для 1.21.1 — Arclight или NeoForge.
---

# Как запустить сервер с модом Create и плагинами

Create — мод для NeoForge. Плагины для Paper, Spigot и Bukkit на NeoForge не загружаются. Совместить Create с возможностями плагинов можно тремя способами.

| Вариант | Minecraft | Плагины | Что устанавливают игроки |
| --- | --- | --- | --- |
| [Calcite с Create Onward](#calcite-with-create-onward) | 26.4.1 | Плагины для Calcite | Fabric и Create Onward |
| [Arclight с Create](#arclight-with-create) | 1.21.1 | Bukkit и Spigot | NeoForge и Create |
| [NeoForge с Create и модами вместо плагинов](#mods-in-place-of-plugins) | 1.21.1 | Нет | NeoForge и Create |

Если у вас уже есть мир с Create или вы хотите пользоваться дополнениями к Create, оставайтесь на NeoForge. Дополнения — это моды, поэтому на Calcite они не загружаются.

## Calcite с Create Onward {#calcite-with-create-onward}

[Create Onward](https://calcitemc.com/ru/plugins/create) — неофициальный порт Create 6.0.9. На Calcite он работает как плагин вместе с остальными. В нём есть механизмы с вращающимися деталями, конвейеры, жидкости, подвижные конструкции, поезда, посылки, схемы и редстоун из Create. Команда Create не разрабатывает и не поддерживает этот порт. О проблемах сообщайте [разработчикам Create Onward](https://github.com/ellipog/create-onward-calcite/issues).

### Настройка сервера {#set-up-the-server}

1. [Установите Calcite](start.md) на Linux, Windows или Mac с процессором Apple и запустите сервер.
2. Введите в консоли сервера следующую команду.

   ```text
   plugin install create
   ```

3. Установите остальные нужные плагины. Команда `plugin browse` покажет, что есть в [магазине плагинов](https://calcitemc.com/ru/plugins).

   ```text
   plugin install calcentials
   ```

4. Введите `restart`, а затем `plugin list` и убедитесь, что плагины работают.

### Что устанавливают игроки {#what-players-install}

1. Установите [Fabric Loader](https://fabricmc.net/use/) для Minecraft 26.4.1.
2. Скачайте мод `create-onward-26.4.1-6.0.9-3.jar` со страницы [последнего выпуска](https://github.com/ellipog/create-onward/releases/latest) и поместите его в папку `mods`. Fabric API не требуется.
3. Запустите игру. При первом запуске мод скачает с GitHub текстуры, модели и звуки Create объёмом около 35 МБ. Распространять их в составе файла мода нельзя.

Игроки без мода не смогут зайти на сервер. При подключении они увидят, какой мод им нужен.

### Какие плагины можно добавить {#plugins-to-go-with-it}

На Calcite 1.0.0 вместе с Create Onward 1.0.1 удалось загрузить эти три плагина.

| Плагин | Что добавляет | Команда установки |
| --- | --- | --- |
| [Calcentials](https://calcitemc.com/ru/plugins/calcentials) | Точки дома, варпы, спавн, запросы на телепортацию, наборы предметов и экономику | `plugin install calcentials` |
| [CalEdit](https://calcitemc.com/ru/plugins/caledit) | Основные возможности WorldEdit — инструмент для выделения области, заполнение, замену, копирование, вставку, отмену действий и схемы | `plugin install caledit` |
| [Universal Graves](https://calcitemc.com/ru/plugins/universal_graves) | Могилу, в которой после смерти сохраняются ваши предметы и опыт | `plugin install universal_graves` |

Плагины для Paper, Spigot и Bukkit на Calcite не загружаются.

### Что стоит знать {#good-to-know}

- Настройки находятся в `plugins/create/config.toml`. Они совпадают с настройками мода в `config/create/server.json`.
- Не открывайте мир, созданный с Create для NeoForge. Содержимое механизмов может пропасть.
- В существующем мире цинковая руда появится только в чанках, созданных после установки Create Onward.
- Механизмы и подвижные конструкции не затрагивают территории, которые защищает другой плагин, например участки, закреплённые за игроками.
- На Linux и macOS команда `restart` сохраняет подключение игроков, а пассажиры поезда остаются на своих местах. Подробнее об этом в руководстве [«Как перезапустить сервер Minecraft без отключения игроков»](restart-without-kicking.md).
- Перед удалением плагина сделайте резервную копию мира. Без плагина исчезнут блоки и предметы из Create.

## Arclight с Create {#arclight-with-create}

[Arclight](https://github.com/IzzelAliz/Arclight) — отдельный проект, который добавляет поддержку плагинов Bukkit на серверы NeoForge, Forge и Fabric. Последняя стабильная версия Arclight для Minecraft 1.21.1 — 1.0.1. У [Create](https://modrinth.com/mod/create) есть версия для 1.21.1 на NeoForge.

1. Скачайте файл для NeoForge 1.21.1 со страницы [выпусков Arclight](https://github.com/IzzelAliz/Arclight/releases) и запустите его один раз.
2. Поместите Create в `mods`, а плагины в `plugins`, затем перезапустите сервер.

Мы не проверяли работу Create на Arclight. Сначала опробуйте плагины на копии мира, поскольку их разработчики могли не учесть особенности блоков Create.

## Моды вместо плагинов {#mods-in-place-of-plugins}

Для многих плагинов есть моды с такими же возможностями. Эти моды доступны для NeoForge 1.21.1, и игрокам не нужно их устанавливать.

| Задача | Мод |
| --- | --- |
| Управление правами | [LuckPerms](https://modrinth.com/plugin/luckperms) |
| Редактирование мира | [WorldEdit](https://modrinth.com/plugin/worldedit) |
| Защита участков | [Open Parties and Claims](https://modrinth.com/mod/open-parties-and-claims) |

Для Minecraft 26.4.1 на Fabric у Create Onward также есть серверный файл `create-onward-26.4.1-6.0.9-3-server.jar`. Он доступен на странице [последнего выпуска](https://github.com/ellipog/create-onward/releases/latest).
