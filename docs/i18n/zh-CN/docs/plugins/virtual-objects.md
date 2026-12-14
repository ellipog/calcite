---
title: 虚拟对象
description: 只存在于数据包中的对象，如全息图、Boss 栏和假方块，显示给插件选定的玩家。
---

# 虚拟对象

虚拟对象只存在于发送给部分玩家的数据包中：代替真实方块显示的方块、实体、浮动文字、Boss 栏等。服务器不为其保留任何方块或实体，只有向其显示的玩家才能看到它。

这些目前都还不可用。这些调用需要 `virtual` 功能，而宿主尚未提供该功能，每个调用都返回 `unsupported`。因此本页没有示例。依赖它之前，请先检查 `has_feature(FEATURE_VIRTUAL)`。

## 调用 {#calls}

对象创建时处于隐藏状态，逐个向玩家显示，并一次性对所有人销毁。这些调用需要 `virtual` 能力，该能力在申请后即授予。

| 调用 | 作用 | 失败情况 |
| --- | --- | --- |
| `virtual_create(kind, spec)` | 根据一个 NBT 复合标签创建一个 `VIRTUAL_KIND_*` 类型的对象，此时尚不向任何人显示。区域或全局实例。 | `unsupported`。 |
| `virtual_update(object, spec)` | 更改对象的部分字段，并重新发送给能看到它的玩家。区域或全局实例。 | `unsupported`。 |
| `virtual_show(object, player)` | 向调用方区域中的一名玩家显示对象。 | `unsupported`。 |
| `virtual_hide(object, player)` | 对调用方区域中的一名玩家隐藏对象。 | `unsupported`。 |
| `virtual_destroy(object)` | 对所有能看到对象的玩家移除该对象。区域或全局实例。 | `unsupported`。 |

宿主尚未实现：`virtual_create`、`virtual_update`、`virtual_show`、`virtual_hide`、`virtual_destroy`、`inventory_open_virtual`。它们返回 `unsupported`。

## 类型 {#kinds}

| 类型 | 说明 |
| --- | --- |
| `VIRTUAL_KIND_FAKE_BLOCK` | 代替真实方块显示的方块。 |
| `VIRTUAL_KIND_FAKE_ENTITY` | 一个实体，包括展示实体。 |
| `VIRTUAL_KIND_HOLOGRAM` | 浮在某个位置的几行文字。 |
| `VIRTUAL_KIND_BOSS_BAR` | 一个 Boss 栏。 |
| `VIRTUAL_KIND_SCOREBOARD` | 侧边栏、名称下方或列表记分项。 |
| `VIRTUAL_KIND_TAB_LIST` | 玩家列表的页眉、页脚和条目。 |
| `VIRTUAL_KIND_DIALOG` | 一个对话框界面。 |
| `VIRTUAL_KIND_CAMERA` | 玩家观看所用的相机位置。 |
| `VIRTUAL_KIND_WORLD_BORDER` | 只有该玩家能看到的世界边界。 |

参考文档尚未给出每种类型的 `spec` 字段。

背后没有方块的容器界面是[物品栏](inventories.md)中的 `inventory_open_virtual`。[玩家](players.md)中的 `player_set_prefix` 也使用 `virtual` 能力，并且目前可用。

参考文档（英文）：[virtual](../../../../../docs/plugins/api/virtual.md)。
