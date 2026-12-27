---
title: Java を使わずに Minecraft プラグインを作る方法
description: Java を書かずに Minecraft サーバーに機能を加える 4 つの方法（データパック、Skript、Kotlin、Calcite）と、コマンドと参加メッセージのある最初のプラグインの作り方です。
---

# Java を使わずに Minecraft プラグインを作る方法

| 方法 | 使えるサーバー | 書くもの |
| --- | --- | --- |
| [データパック](#data-packs) | すべての Java Edition サーバー | Minecraft のコマンドと JSON |
| [Skript](#skript) | Paper | 英語の文 |
| [Calcite のプラグイン](#a-plugin-for-calcite) | Calcite | Calx、または WebAssembly を作れるほかの言語 |
| Kotlin | Paper | Kotlin。API は Java のプラグインと同じ |

Minecraft のコマンドだけでできることなら、データパックを使ってください。どのサーバーでも動き、ほかのプログラムは不要です。

## Calcite のプラグイン {#a-plugin-for-calcite}

このプラグインは、誰かが参加したときのメッセージを変え、サイコロを振るコマンドを追加します。ビルドはサーバーが起動時に行います。Linux の Calcite 1.0.0 で動作を確認しました。

### 準備する {#get-ready}

1. [Calcite をインストール](start.md)し、一度起動します。
2. 同じマシンに、Calcite の開発に使われている言語 [Calx をインストール](https://calxlang.com/guide/install/)します。終わったら新しいターミナルを開きます。
3. サーバーのフォルダーで、プラグインのビルドに使うファイルを取得します。2 か所の `1.0.0` は、どちらも使っている Calcite のバージョンに置き換えてください。

   ```sh
   curl -L https://github.com/ellipog/calcite/archive/refs/tags/v1.0.0.tar.gz | tar xz --strip-components=1 calcite-1.0.0/plugins/sdk
   ```

4. `calcite.properties` で次の 2 つを設定します。

   ```properties
   compile-source-plugins=true
   trusted-source-plugins=greeter
   ```

### 書く {#write-it}

`plugins/greeter` フォルダーを作り、次の 3 つのファイルを入れます。

`plugin.toml` には、どんなプラグインで、何をしてよいかを書きます。

```toml
id = "greeter"
name = "Greeter"
version = "0.1.0"
api_version = "1.0"
capabilities = ["events", "commands"]
```

`calx.toml` には、何を使ってビルドするかを書きます。

```toml
[package]
name = "greeter"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]

[dependencies]
calcite = { path = "../sdk" }
```

`greeter.calx` がプラグイン本体です。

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

### 動かす {#run-it}

コンソールに `restart` と入力します。ログに次のように表示されます。

```text
Loaded plugin greeter 0.1.0 (native)
```

コンソールで `roll`、またはゲーム内で `/roll` と入力します。

```text
You rolled 3
```

### 変更する {#change-it}

`You rolled {n}` を別の文に変えて、ファイルを保存します。続けて次のように入力します。

```text
plugin reload greeter
```

約 1 秒後に新しいバージョンに切り替わり、プレイヤーは接続したままです。ビルドに失敗した場合は、古いバージョンが動き続け、ログに原因が表示されます。

### 次に読むもの {#go-on-from-here}

- [プラグインにできること](../../plugins/api/HOST_API.md)。項目ごとのガイドもあります：[コマンド](../plugins/commands-and-permissions.md)、[イベント](../plugins/events.md)、[データの保存](../plugins/data-and-config.md)、[メニュー](../plugins/inventories.md)。
- [サンプルプラグイン](../../plugins/samples/README.md)：ホーム、テレポート申請、チャットフィルター、補給物資の投下。
- ほかのサーバーや[プラグインストア](https://calcitemc.com/ja/plugins)向けに[パッケージ化する](../plugins/packaging.md)。

### ほかの言語 {#other-languages}

Calcite のプラグインは [WebAssembly モジュール](../plugins/wasm.md)でも作れます。WebAssembly モジュールを作れて C の関数を呼び出せる言語なら、どれでも使えます。[Ridgeline](https://github.com/nyxiereal/Ridgeline) は C で書かれています。関数は `plugins/sdk/include/calcite_v1.h` にあります。

## データパック {#data-packs}

データパックは、ワールドの `datapacks` フォルダーに入れる、テキストファイルのフォルダーです。レシピ、戦利品、進捗、関数を追加できます。関数は、何かが起きたときに実行されるコマンドのリストです。Minecraft Wiki に[ガイド](https://minecraft.wiki/w/Tutorial:Creating_a_data_pack)があります。データパックは Calcite でも動きます。

## Skript {#skript}

[Skript](https://modrinth.com/plugin/skript) は、`send "Hello" to player` のような文で書いたスクリプトを実行する Paper 用のプラグインです。スクリプトを `plugins/Skript/scripts` に入れ、`skript reload all` と入力します。2026 年 12 月 27 日の時点で、最新バージョンは Minecraft 26.3 用でした。
