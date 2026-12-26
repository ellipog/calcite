---
title: 管理 RPC
description: 为服务器的管理 API 添加方法，供其他程序调用。
---

# 管理 RPC

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

插件为管理服务器的 JSON-RPC API 添加的方法，供管理客户端调用。

## rpc_register

在管理服务器的 JSON-RPC API 上注册方法，名称为 `plugin:<id>/<name>`，其中 `<id>` 是此插件的 ID。调用以全局作用域中的 `rpc` 调用到达，在服务器线程上使用客户端预算执行，和玩家命令一样；请求会随调用一起记录，供 `--replay` 使用。`rpc.discover` 不列出这些方法；`calcite:plugins` 会列出各插件的方法及其说明。插件一旦禁用或卸载，方法便会移除；实时重载时，新版本会注册自己的方法。

| ID | 引入版本 | 作用域 | 能力 | 特性 | API |
| --- | --- | --- | --- | --- | --- |
| 157 | 1.0 | global, 仅加载阶段 | `management_rpc` | `management_rpc` | 不绑定协议版本 |

```c
int32_t calcite_v1_rpc_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* description_ptr, size_t description_len, uint64_t* out);
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `name` | `str` | 方法名由 1 至 64 个字符组成，可用 `a` 至 `z`、`0` 至 `9`、`_`、`-`、`.` 和 `/`，不能以 `/` 开头或结尾；不符合规则则返回 `bad_argument`。如果此插件已经注册过该名称，则返回 `conflict`。 |
| `description` | `str` | 方法的用途，供 `calcite:plugins` 显示，最多 256 字节，否则返回 `bad_argument`。 |

结果： [`handle:rpc_method`](README.md#handles). 方法，供其 `rpc` 调用用作目标。
