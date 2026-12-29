---
title: 配置
description: 读取插件的 config.toml，如果没有该文件，则用默认值写入一个。
---

# 配置

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

插件的 `config.toml` 文件。

## config_read

读取本刻的插件配置。重载在同步屏障处生效。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 88 | 1.0 | region, global, net, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_config_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

结果： `str`. `plugins/<id>/config.toml` 的 TOML 文本。

## config_write_default

首次运行时写入完整的默认配置；如果已有旧配置文件，则补上缺失的键。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 89 | 1.0 | global, 仅加载阶段 | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_config_write_default(uint64_t ctx, const uint8_t* toml_ptr, size_t toml_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `toml` | `str` | TOML 格式的默认配置。 |

成功时返回 0。

## ore_setting

从命令处理程序提交一项设置。命令成功且未回复失败消息后，服务器会在游戏刻处理之外一并保存修改。请查看服务器日志中的新旧值或写入错误。命令外或在 `live` 命令中返回 `wrong_phase`，禁用写入、正在录制或回放输入，或服务器正在关闭或重启时返回 `denied`，键重复或写入未完成时返回 `conflict`，键或值无效时返回 `bad_argument`，方块未知时返回 `not_found`。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 450 | 1.68 | region, global, server, live | `ore_settings` | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_ore_setting(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `key` | `str` | 可用键为 `hide-ores`、`hide-ores-raycast`、`hide-ores-decoys` 或 `hide-ores-extra-blocks`。 |
| `value` | `str` | 使用 `true` 或 `false`。假矿石可设为 `false`、`veins`（`true`）或 `full`。额外方块列表最多包含 64 个以逗号分隔的方块 ID，留空可清除列表。最多 4096 字节。 |

成功时返回 0。
