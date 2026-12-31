---
title: 文本
description: 将带有颜色、样式和点击操作的标记转换为 Minecraft 文本，并获取文本的纯文字内容。
---

# 文本

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

文本组件通过 ABI 时使用协议所用的 NBT 编码。

## text_parse

将 MiniMessage 风格的标记解析为文本组件，支持颜色、样式、点击和悬停操作以及可翻译键。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 23 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_text_parse(uint64_t ctx, const uint8_t* markup_ptr, size_t markup_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `markup` | `str` | 标记文本，例如 `<green>Home <white>set`。 |

结果： `bytes`. NBT 格式的文本组件。

## text_plain

获取文本组件的纯文本。可翻译部分使用英语。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 24 | 1.0 | region, global, worldgen, net, storage, server, live | 无 | `core` | 不绑定协议版本 |

```c
int32_t calcite_v1_text_plain(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `text` | `bytes` | NBT 格式的文本组件。 |

结果： `str`. 纯文本。
