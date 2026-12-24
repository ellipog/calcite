---
title: 测试插件
description: 检查插件的通知和日志，并在两种运行时和回放中测试插件行为。
---

# 测试插件

先完成[编写第一个原生 Calx 插件](first-plugin.md)。使用该指南中的临时目录和 `src/try_hello.calx`，不要在正在运行的服务器的 `plugins` 目录里测试。

世界生成器还可以不写测试程序，直接[绘制和检查](../guide/maps.md#check-a-generator)。

## 检查通知和日志 {#check-notices-and-logs}

用测试插件的配置调用 `PluginHost.start`。启动后和每次被测调用后都取出通知。如果收到 `Notice.Refused` 或 `Notice.Faulted`，就让测试失败。检查 `Notice.Loaded` 中的插件和版本是否正确，再检查 `Notice.Log` 中的插件 ID 和消息。对 `hello`，预期版本是 `0.1.0`，消息是 `Hello from Calx!`。比较这些字段，不要比较格式化后的控制台行或时间戳。最后关闭宿主。

[live 实例](live-instance.md#testing)需要有世界的服务器，因此请在测试服务器上通过命令测试它。

## 录制和回放 {#record-and-replay}

测试回放时，用 `PluginHost.before_packs_with_inputs` 和用于录制的 `Link` 启动宿主。用录制结果创建用于回放的 `Link`，再启动一个新宿主，提供相同的输入。重新检查结果和通知，并断言回放已读完记录的判定。如果行为取决于超时，注入测试时钟，不要等机器变慢。

## 在两种运行时中执行同一个测试 {#run-the-same-test-in-both-runtimes}

在 Calcite 仓库根目录运行时钟回放测试。测试运行器分别构建原生和 WASM 测试插件，每种运行时使用单独的子进程，因此 Windows 可以在清理文件前释放原生库。

先下载锁定版本的原版服务器 JAR。

```sh
calx oracle/fetch.calx
calx src/test/plugin_clock_replay.calx
```

将 `wasm-ld` 加入 `PATH`，并按[构建 WASM 插件](wasm.md)的说明准备 Wasmtime。确认测试实际运行了两种运行时：应看到 `native ok` 和 `wasm ok`，且没有跳过 Wasmtime 的提示。`src/test/plugin_clock_replay.calx` 演示了如何检查加载的插件、触发调用，并比较录制与回放中的判定。
