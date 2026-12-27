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
