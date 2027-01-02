<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/logo/calcite-banner-dark.png">
    <img alt="Calcite" src="../../assets/logo/calcite-banner.png" width="100%">
  </picture>
</p>

Calcite は、完全なバニラ互換性を備え、[Calx](https://calxlang.com) でゼロから書かれた Minecraft: Java Edition 26.4.1 用のサーバーです。プレイヤーは通常のゲームからそのまま参加でき、Mojang 公式サーバーと同じように遊べるうえ、ワールド、データパック、`server.properties` も同じものを読み書きします。

[ダウンロード](https://calcitemc.com/ja/download) · [ドキュメント](https://calcitemc.com/ja/docs) · [プラグイン](https://calcitemc.com/ja/plugins) · [統計](https://calcitemc.com/ja/github) · [Discord](https://calcitemc.com/discord)

[English](../../README.md) · [简体中文](README.zh-CN.md) · 日本語 · [Español](README.es.md) · [Português](README.pt-BR.md) · [Norsk](README.nb.md) · [Svenska](README.sv.md) · [Deutsch](README.de.md) · [Polski](README.pl.md) · [Русский](README.ru.md)

## 機能

- **サバイバル：** モブ、戦闘、レッドストーン、農業、取引、エンチャント、襲撃、ネザー、エンド、ボスが、バニラと同じように動きます。
- **ワールド：** 同じシード値からバニラと同じ地形を生成します。ワールドは[バニラから Calcite へ移すことも、元に戻すこともできます](https://calcitemc.com/ja/docs/vanilla#moving-a-world)。移す前にバックアップを取ってください。
- **コマンドとデータパック：** バニラのコマンドと、関数、レシピ、ルートテーブル、ワールド生成を含むデータパックが使えます。
- **アカウントとチャット：** Mojang アカウントによるオンラインモード、署名付きチャット、Velocity プロキシに対応しています。
- **再起動：** Linux と macOS では、サーバーの再起動中や新しいビルドへの切り替え中も、プレイヤーは接続したままです。
- **クラッシュ：** Linux と macOS では、サーバーが自動で起動し直し、プレイヤーは参加し直すことなく[約 1 秒後](https://calcitemc.com/ja/docs/hosting#what-a-crash-costs-a-player)にワールドへ戻ります。
- **プラグイン：** Calcite 独自の API で、ネイティブプラグインと、サンドボックス内で動く WebAssembly プラグインを使えます。ブロック、アイテム、ワールドを追加したり、[地形、モブの AI、戦闘などを置き換えたり](ja/docs/plugins/providers.md)できます。サーバーを動かしたまま再読み込みでき、Calcite 1.0 向けに作ったプラグインは、どの 1.x でも引き続き動きます。
- **ホスティング：** Windows、Linux、macOS 用のビルド、Docker イメージ、Pterodactyl と Pelican の egg、チャンクの事前生成、プロファイラーがあります。

## 制限

- **エンティティの tick は、バニラと同じくすべて 1 つのスレッドで処理します。** チャンクの生成、光源計算、読み込み、保存と、パケットのエンコード、圧縮は別のスレッドで行います。プロセッサーが 3 つ以上あれば、プレイヤー同士が離れている場所の自然スポーン、ランダムティック、雨と雪も別のスレッドで処理します。[`parallel-regions=false`](https://calcitemc.com/ja/docs/configuration#multithreading) にすると、これらも 1 つのスレッドで処理します。
- **他のサーバー用のプラグインや MOD は、そのままでは動きません。** Bukkit、Spigot、Paper のプラグインも、Fabric、Forge、NeoForge の MOD も同じです。Bukkit と Paper のプラグイン用の[変換ツール](../../tools/jar2calcite.calx)を開発中です。まだ動くプラグインは少なく、`--inspect` を付けると、そのプラグインに何が足りないかがわかります。
- **Windows では**、再起動すると全プレイヤーが接続し直すことになります。クラッシュしたサーバーは、手動で起動し直すまで止まったままです。

## サーバーを動かす

コマンド 1 つで最新のナイトリーをダウンロードして検証し、Minecraft の EULA を含むいくつかの質問（英語）に答えるだけで設定できます。

Windows（PowerShell）：

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

Linux：

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

安定版を選ばない限り、インストーラーはナイトリーを使います。ナイトリーは毎晩、最新の変更からビルドされます。最新の機能よりも、しばらく修正だけを重ねてきたビルドを使いたい場合は、安定版が向いています。Windows では次の 1 つ目、Linux では 2 つ目のコマンドでインストールします。

```powershell
irm https://calcitemc.com/install-stable.ps1 | iex
```

```sh
curl -fsSL https://calcitemc.com/install-stable.sh | sh
```

あとから[切り替える](https://calcitemc.com/ja/docs/start#nightlies-and-stable-releases)こともできます。

ほかの人が参加する方法は[フレンドと遊ぶマイクラサーバーの立て方](ja/docs/guide/friends.md)で説明しています。手動で行う手順は以下のとおりです。

以下のコマンドの `eula=true` は、[Minecraft の EULA](https://aka.ms/MinecraftEULA) に同意することを意味します。

**Linux と macOS**

```sh
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar -xz
cd calcite
echo "eula=true" > eula.txt
./calcite
```

ARM64 の Linux ではファイル名が `calcite-linux-arm64.tar.gz`、Apple シリコンの Mac では `calcite-macos-arm64.tar.gz` になります。最小構成の Linux では、先に [libcurl と CA 証明書](https://calcitemc.com/ja/docs/start#download-a-nightly)のインストールが必要な場合があります。

**Windows**（PowerShell）

```powershell
curl.exe -LO https://calcitemc.com/download/archive/calcite-windows-x64.zip
Expand-Archive calcite-windows-x64.zip .
cd calcite
Set-Content eula.txt "eula=true"
.\start.cmd
```

**Docker**

```sh
docker run -d -it --name calcite -p 25565:25565 \
  -v calcite-data:/data -e EULA=true --stop-timeout 60 \
  ghcr.io/ellipog/calcite:nightly
```

ここまでのコマンドで手に入るのは最新のナイトリーです。最新の安定版を使うには、ダウンロード元の `https://calcitemc.com/download/archive/` を `https://calcitemc.com/download/archive/release/` に変えるか、Docker イメージ `ghcr.io/ellipog/calcite:latest` を使います。

初回の起動時に、数メガバイトのゲームデータを Mojang からダウンロードし、新しいワールドを作ります。準備ができると次のように表示され、`localhost` から参加できます。

```text
   calcite   Minecraft 26.4.1 · 起動時間 1567.1 ms

  ›  アドレス    localhost:25565
  ›  アカウント  Mojang で認証
  ›  ワールド    Default、描画距離 10 チャンク、シミュレーション距離 10 チャンク
  ›  プレイヤー  最大 20 人
```

[ダウンロードページ](https://calcitemc.com/ja/download)には、AVX2 のないプロセッサ用を含むすべてのビルドがあります。設定、ホワイトリスト、オペレーターをアーカイブに入れておくこともできます。各手順と、ソースからのビルド方法は[はじめに](ja/docs/guide/start.md)で説明しています。

サーバーは 1 時間に 1 回、動いていることを calcitemc.com に知らせます。送るのは[ランダムな ID だけ](https://calcitemc.com/ja/docs/configuration#heartbeat)です。`calcite.properties` に `heartbeat=false` と書くと止められます。

## ベンチマーク

<p>
  <picture>
    <source media="(min-width: 700px) and (prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-dark.png">
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/worldgen-phone-dark.png">
    <source media="(max-width: 699px)" srcset="../../assets/readme/worldgen-phone.png">
    <img alt="32 スレッドで 1 秒間に生成したバニラの地形のチャンク数の棒グラフ。数値は下の表にあります。" src="../../assets/readme/worldgen.png" width="100%">
  </picture>
</p>

バニラの地形で 1 秒間に生成したチャンク数（スレッド数別）：

<!-- worldgen: written by `bun run readme` in site/ from bench/results -->

| サーバー | 1 スレッド | 8 スレッド | 32 スレッド |
| --- | ---: | ---: | ---: |
| **Calcite** | **599** | **3,721** | **5,539** |
| Pumpkin | 129 | 519 | 1,346 |
| C2ME | 83 | 665 | 1,265 |
| Paper | 90 | 668 | 797 |
| バニラ | 63 | 230 | 253 |

<!-- /worldgen -->

Linux の i9-13900K で測定した 3 回の中央値です。Minecraft のバージョンは、Calcite が 26.4.1、Pumpkin が 26.4、その他が 26.3 です。1 スレッドと 8 スレッドの測定では、Pumpkin はプロセス全体をそのスレッド数に制限していますが、他のサーバーで制限しているのは生成用のスレッドだけです。

同じマシンでのその他の測定：

| 測定内容 | 結果 |
| --- | --- |
| Mojang のクライアントが描画距離 32 で新しいワールドに参加（Minecraft 26.4） | 3.2 秒で 3,725 チャンクすべてが揃う |
| そのクライアントが毎秒 269 ブロック（通常の 25 倍の速度）で飛行 | 視界内のチャンクの平均 98.4% が揃い、93.6% を下回らない |
| サーバーのメモリ使用量（誰もいないとき、そのプレイヤーが静止中、飛行中の最大） | 176 MiB、791 MiB、1,365 MiB |
| 地形の光源計算（バニラの光源エンジンとの比較、Minecraft 26.4.1） | 4.6 倍の速さで、光は同一 |

1 tick にかかる時間は、まだ他のサーバーと比較していません。すべての結果と測定方法は[ベンチマークのページ](../../bench/README.md)にあります。

## プラグイン

プラグインは Calx で書きます。同じソースを、ネイティブライブラリとしても、サンドボックス内で動く WebAssembly モジュールとしてもビルドできます。次の例は、プレイヤーが参加したときのメッセージを変えます。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}
```

まずは[初めてのプラグイン](ja/docs/plugins/first-plugin.md)から始めるか、[サンプルプラグイン](ja/plugins/samples/README.md)を読んでください。

## バニラとの照合

[検証基盤](../../rig/README.md)は、1,000 を超えるゲームプレイセッションとプローブスイートを通じてバニラと Calcite に同じ入力を与え、地形、光、パケット、モブ、レッドストーン、流体、戦闘、アイテム、データパック、コマンドの出力をビット単位で比較します。プルリクエストごとに、その変更が影響しうる部分を実行します。

プレイヤー、装置、データパックが違いに気づきうるところでは、Calcite は完全なバニラ互換性を備えています。意図的な違いの中にレッドストーン、戦闘、モブの AI を変えるものはなく、バグや不正利用の修正などで意図的に変えている点はすべて[一覧](../../rig/differences/README.md)にまとめており、それ以外はすべてバグです。

## ドキュメント

**サーバーを動かす：** [はじめに](ja/docs/guide/start.md) · [フレンドと遊ぶマイクラサーバーの立て方](ja/docs/guide/friends.md) · [バニラや Paper からの移行](ja/docs/guide/vanilla.md) · [設定](ja/docs/guide/configuration.md) · [Docker で Minecraft サーバーを動かす](ja/docs/guide/docker.md) · [Pterodactyl と Pelican の egg](ja/docs/guide/pterodactyl.md) · [再起動・クラッシュ・ホスティング](ja/docs/hosting.md) · [サーバーのラグを直す方法](ja/docs/guide/lag.md) · [サーバーのラグを調べる](ja/docs/guide/profiling.md) · [チャンクを事前生成する方法](ja/docs/pregen.md) · [プロキシの背後での運用](ja/docs/guide/proxies.md) · [コンソール](ja/docs/guide/console.md) · [録画とリプレイ](ja/docs/guide/recording.md) · [ワールドとジェネレーターの地図](ja/docs/guide/maps.md)

**プラグインを書く：** [初めてのプラグイン](ja/docs/plugins/first-plugin.md) · [プラグイン API（全ガイド）](ja/plugins/api/HOST_API.md) · [API リファレンス](ja/docs/plugins/api/README.md) · [パッケージ化](ja/docs/plugins/packaging.md) · [WebAssembly](ja/docs/plugins/wasm.md) · [テスト](ja/docs/plugins/testing.md) · [サンプル](ja/plugins/samples/README.md)

**Calcite の開発に参加する（英語）：** [コントリビューション](../../CONTRIBUTING.md) · [ソースコード](../../src/README.md) · [検証基盤](../../rig/README.md) · [ベンチマーク](../../bench/README.md) · [データジェネレータ](../../oracle/datagen/README.md) · [Web サイト](../../site/README.md) · [開発計画](../PLAN.md) · [設計判断ログ](../decisions.md)

## ヘルプとコントリビューション

バグの報告と機能の要望は [GitHub Issues](https://github.com/ellipog/calcite/issues) に、質問は [Discord](https://calcitemc.com/discord) にお寄せください。変更の送り方は [CONTRIBUTING](../../CONTRIBUTING.md) で説明しています。ドキュメントやコミットにある CAL-163 や CLX-580 のような番号は、内部のタスク番号です。

## ライセンス

Calcite は [MIT License](../../LICENSE) のオープンソースソフトウェアです。他のライセンスのものは [NOTICE](../../NOTICE) に記載しています。プラグインのライセンスは自由に選べます。

Calcite には Mojang のコードもアセットも含まれていません。バニラのデータは Mojang のクライアント JAR から読み取ります。ゲームがインストールされていればその JAR を使い、なければ JAR の必要な部分だけをダウンロードします。

Minecraft の公式製品ではありません。Mojang または Microsoft によって承認・関連付けられたものではありません。
