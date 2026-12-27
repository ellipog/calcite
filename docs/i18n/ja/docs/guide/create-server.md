---
title: Create サーバーでプラグインも使う方法
description: 1 つの Minecraft サーバーで Create とプラグインを一緒に使う方法。26.4.1 は Calcite と Create Onward、1.21.1 は Arclight か NeoForge を使います。
---

# Create サーバーでプラグインも使う方法

Create は NeoForge 用の MOD で、NeoForge では Paper、Spigot、Bukkit のプラグインを読み込めません。両方を使う方法は 3 つあります。

| 方法 | Minecraft | プラグイン | プレイヤーが入れるもの |
| --- | --- | --- | --- |
| [Calcite と Create Onward](#calcite-with-create-onward) | 26.4.1 | Calcite 独自のもの | Fabric と Create Onward |
| [Arclight と Create](#arclight-with-create) | 1.21.1 | Bukkit と Spigot | NeoForge と Create |
| [NeoForge と Create、プラグインの代わりに MOD](#mods-in-place-of-plugins) | 1.21.1 | なし | NeoForge と Create |

すでに Create のワールドがある場合や、Create のアドオンを使いたい場合は、NeoForge のままにしてください。アドオンも MOD なので、Calcite では読み込めません。

## Calcite と Create Onward {#calcite-with-create-onward}

[Create Onward](https://calcitemc.com/ja/plugins/create) は Create 6.0.9 の非公式移植版です。Calcite ではプラグインとして、ほかのプラグインと並んで動きます。Create の回転する機械、ベルト、液体、動く機械、列車、小包、概略図、レッドストーン関連のブロックが入っています。Create の開発チームは制作にもサポートにも関わっていないので、問題は [Create Onward](https://github.com/ellipog/create-onward-calcite/issues) に報告してください。

### サーバーを準備する {#set-up-the-server}

1. Linux、Windows、または Apple シリコン搭載の Mac に [Calcite をインストール](start.md)し、起動します。
2. コンソールに次のように入力します。

   ```text
   plugin install create
   ```

3. ほかに使いたいプラグインをインストールします。`plugin browse` で[プラグインストア](https://calcitemc.com/ja/plugins)の一覧が見られます。

   ```text
   plugin install calcentials
   ```

4. `restart` と入力し、続けて `plugin list` で動いていることを確認します。

### プレイヤーが入れるもの {#what-players-install}

1. Minecraft 26.4.1 用の [Fabric Loader](https://fabricmc.net/use/)。
2. MOD 本体。[最新リリース](https://github.com/ellipog/create-onward/releases/latest)から `create-onward-26.4.1-6.0.9-3.jar` をダウンロードし、`mods` フォルダーに入れます。Fabric API は不要です。
3. ゲームを起動します。初回は Create のテクスチャ、モデル、サウンドを GitHub からダウンロードします（約 35 MB）。MOD のファイルに含めて配布できないためです。

MOD を入れていないプレイヤーは参加できず、必要な MOD が表示されます。

### 一緒に使えるプラグイン {#plugins-to-go-with-it}

次の 3 つは、Calcite 1.0.0 で Create Onward 1.0.1 と一緒に読み込めました。

| プラグイン | 加わるもの | インストール |
| --- | --- | --- |
| [Calcentials](https://calcitemc.com/ja/plugins/calcentials) | ホーム、ワープ、スポーン、テレポート申請、キット、経済 | `plugin install calcentials` |
| [CalEdit](https://calcitemc.com/ja/plugins/caledit) | WorldEdit の基本機能（wand、set、replace、copy、paste、undo、schematic） | `plugin install caledit` |
| [Universal Graves](https://calcitemc.com/ja/plugins/universal_graves) | 死んだときにアイテムと経験値を保管する墓 | `plugin install universal_graves` |

Paper、Spigot、Bukkit 用のプラグインは Calcite では読み込めません。

### 知っておきたいこと {#good-to-know}

- 設定は `plugins/create/config.toml` にあります。MOD の `config/create/server.json` と同じ項目です。
- NeoForge 版の Create で作ったワールドは開かないでください。機械の中身が失われることがあります。
- 既存のワールドでは、亜鉛鉱石は Create Onward を入れたあとに生成されたチャンクにだけあります。
- ほかのプラグインが保護している場所（土地保護など）には、機械（動くものも含む）が変更を加えることはありません。
- Linux と macOS では、`restart` してもプレイヤーは接続したままで、列車に乗っていれば座席に座ったままです。[プレイヤーを切断せずに Minecraft サーバーを再起動する方法](restart-without-kicking.md)を参照してください。
- プラグインを外す前に、ワールドをバックアップしてください。外すと Create のブロックとアイテムは消えます。

## Arclight と Create {#arclight-with-create}

[Arclight](https://github.com/IzzelAliz/Arclight) は、NeoForge、Forge、Fabric のサーバーで Bukkit プラグインを使えるようにする別のプロジェクトです。Minecraft 1.21.1 用の最新安定版は 1.0.1 で、[Create](https://modrinth.com/mod/create) にも NeoForge 1.21.1 用のバージョンがあります。

1. [Arclight のリリース](https://github.com/IzzelAliz/Arclight/releases)から 1.21.1 の NeoForge 用ファイルをダウンロードし、一度起動します。
2. Create を `mods` に、プラグインを `plugins` に入れて、サーバーを再起動します。

この組み合わせで Create は試していません。プラグインは Create のブロックを想定して作られていないので、まずワールドのコピーで試してください。

## プラグインの代わりに MOD を使う {#mods-in-place-of-plugins}

多くのプラグインには、同じ役割の MOD があります。次の MOD には NeoForge 1.21.1 用のバージョンがあり、プレイヤー側に入れる必要はありません。

| 用途 | MOD |
| --- | --- |
| 権限 | [LuckPerms](https://modrinth.com/plugin/luckperms) |
| ワールドの編集 | [WorldEdit](https://modrinth.com/plugin/worldedit) |
| 土地の保護 | [Open Parties and Claims](https://modrinth.com/mod/open-parties-and-claims) |

Fabric の Minecraft 26.4.1 で使う場合は、Create Onward の[最新リリース](https://github.com/ellipog/create-onward/releases/latest)にサーバー用のファイル `create-onward-26.4.1-6.0.9-3-server.jar` もあります。
