---
title: 编写第一个原生 Calx 插件
description: 从源码构建插件并查看加载时的日志，无需启动服务器。
---

# 编写第一个原生 Calx 插件

在 Linux 上，确保 `PATH` 中的 Calx 每夜构建版支持 `--plugin`。在 Calcite 仓库根目录执行以下命令，将同一版本的加载器源码、仓库的 `calx.toml`、它依赖的包和 SDK 复制到临时目录。请在临时目录中创建下列四个文件，不要使用正在运行的服务器的 `plugins` 目录。

```sh
work=$(mktemp -d) &&
  mkdir -p "$work/bench" "$work/plugins/hello" &&
  cp calx.toml "$work/" &&
  cp -R src "$work/src" &&
  cp -R bench/properties "$work/bench/properties" &&
  cp -R plugins/sdk "$work/plugins/sdk" &&
  cd "$work"
```

```text
calx.toml
bench/
  properties/
src/try_hello.calx
plugins/
  sdk/
  hello/
    plugin.toml
    calx.toml
    hello.calx
```

## 编写插件 {#write-the-plugin}

`plugins/hello/plugin.toml`

```toml
id = "hello"
version = "0.1.0"
api_version = "1.0"
```

`plugins/hello/calx.toml`

```toml
[package]
name = "hello"
version = "0.1.0"

[dependencies]
calcite = { path = "../sdk" }
```

插件 ID 为 `hello`，因此 Calcite 默认查找 `hello.calx`。插件 ID 由 1 到 64 个小写字母、数字、`_` 和 `-` 组成，以字母开头。它也是插件所注册条目的命名空间，因此 Calcite 不会加载 ID 为 `minecraft`（原版的命名空间）或 `calcite`（Calcite 自己的命名空间）的插件。加载时，SDK 的 `abi.log` 以级别 2（信息）写入日志。即使插件不处理任何调用，加载器也要求它导出 `on_call`。

`plugins/hello/hello.calx`

```calx
import calcite.abi

@export_c("calcite_v1_on_load")
fn on_load(ctx: u64) -> i32 {
    return abi.log(ctx, 2, String("Hello from Calx!"))
}

@export_c("calcite_v1_on_call")
fn on_call(_ctx: u64, _kind: u32, _target: u64, _input_len: u32) -> i32 {
    return 0
}
```

## 运行加载器 {#run-the-loader}

下面的程序直接在代码中设置了相当于 `compile-source-plugins=true` 和 `trusted-source-plugins=hello` 的选项。这只允许在本地以 `--safe-only` 模式构建并加载插件，不允许加载预编译的库。请将 `trusted-plugins` 留空。原生代码在宿主进程中运行，没有沙箱隔离。只信任你审查过的源码。

`src/try_hello.calx`

```calx
import plugin.loader.{Notice, PluginHost, Settings}
import plugin.notices.{why}
import server.i18n.{Locale}

fn main() {
    var host = PluginHost.start(Settings { compile_source: true, trusted_source: [String("hello")] }, [])
    for n in host.take_notices() {
        match n {
            Notice.Refused(id, problem) => panic("{id}: {why(problem, Locale.En)}"),
            Notice.Log(id, _, text) => println("{id}: {text}"),
            Notice.Loaded(id, version, _, _) => println("Loaded {id} {version}"),
            _ => {},
        }
    }
    host.shutdown()
}
```

```sh
calx src/try_hello.calx
```

在临时目录中运行上述命令。应当看到两行输出：第一行来自插件，第二行表示加载器已成功加载插件。

```text
hello: Hello from Calx!
Loaded hello 0.1.0
```

要在真实服务器上测试插件，请从 `plugins/samples/template` 开始，并参阅[测试插件](testing.md)。
