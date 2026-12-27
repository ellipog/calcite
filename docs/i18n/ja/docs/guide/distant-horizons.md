---
title: サーバーで Distant Horizons を使う方法
description: Distant Horizons や Voxy を使うプレイヤーに遠くの地形を送る方法。Calcite では Ridgeline、Paper ではプラグイン、Fabric と NeoForge では MOD 本体を使います。
---

# サーバーで Distant Horizons を使う方法

Distant Horizons はどのサーバーでも動きますが、それだけではプレイヤーが行ったことのある場所しか表示されません。サーバー側が対応すると、まだ訪れていない地形も表示されます。

| サーバー | サーバーに入れるもの | Minecraft |
| --- | --- | --- |
| [Calcite](#calcite) | Ridgeline | 26.4.1 |
| [Fabric と NeoForge](#fabric-and-neoforge) | Distant Horizons 本体 | 対応するすべてのバージョン（26.4.1 を含む） |
| [Paper](#paper) | Distant Horizons Support | 26.2 まで（2026 年 12 月 27 日の時点） |

どのサーバーにも、MOD を入れていないプレイヤーが参加できます。

## Calcite {#calcite}

[Ridgeline](https://calcitemc.com/ja/plugins/ridgeline) は、Distant Horizons 3.4.1 と 3.5.0、そして [Voxy](#voxy) に地形を送ります。

1. コンソールに次のように入力します。

   ```text
   plugin install ridgeline
   ```

2. `restart` と入力します。ログに `Loaded plugin ridgeline` と表示されます。
3. [X-ray から鉱石を隠している](stop-xray.md)場合は、プレイヤーが接続する前に `plugins/ridgeline/config.toml` で `anti_xray = 1` に設定し、もう一度 `restart` します。Ridgeline は地形をそのまま送るため、`hide-ores` の対象になりません。

### プレイヤーがすること {#what-players-do}

1. Minecraft 26.4.1 用の [Distant Horizons](https://modrinth.com/mod/distanthorizons) を、Fabric か NeoForge に入れます。
2. Distant Horizons の設定で、遠くの地形の生成（distant generation）をオンにします。
3. 参加します。地形は中心から順に埋まっていきます。

### 設定 {#settings}

設定は `plugins/ridgeline/config.toml` にあります。変更したら再起動してください。

| 名前 | 既定値 | 内容 |
| --- | --- | --- |
| `radius` | 64 | どこまで送るか（チャンク単位、最大 512）。64 チャンクは 1,024 ブロック |
| `generation` | 1 | 誰も訪れていない地形を生成する。`0` では、すでに読み込まれているかキャッシュにある地形だけを送る |
| `generation_radius` | 0 | 中心からこのチャンク数以内でだけ新しい地形を生成する。`0` はすべての場所 |
| `anti_xray` | 0 | `1` では、洞窟や埋まった鉱石を除いた地表だけを送る |
| `requests_per_second` | 2 | プレイヤーごと、1 秒あたりに送る 4 × 4 チャンクのセクションの数 |
| `slices_per_tick` | 24 | Ridgeline が 1 ティックに読み取る地形の量 |

遠くを見るプレイヤーのために地形が生成されると、**ワールドのディスク使用量が増えます**。制限するには、エリアを[事前生成](../pregen.md)してから、`generation_radius` をその半径（チャンク数）に設定します。1 チャンクは 16 ブロックです。

### 読み込みを速くする {#load-it-faster}

Distant Horizons がサーバーから受け取る量は、既定では毎秒 500 KB です。プレイヤーは Distant Horizons の設定で `playerBandwidthLimit` を上げられます。サーバーでは、それに合わせて `requests_per_second` と `slices_per_tick` を上げます。`mspt` でティックが遅いとわかったら、この 2 つを下げてください。

### Voxy {#voxy}

プレイヤーには [Voxy](https://modrinth.com/mod/voxy) と [LOD Server Support](https://modrinth.com/mod/lod-server-support) 0.25.0 以降が必要です。2026 年 12 月 27 日の時点で、Voxy のリリース版は Minecraft 26.3 までだったので、26.4.1 では開発ビルドが必要です。

## Fabric と NeoForge {#fabric-and-neoforge}

1. プレイヤーと同じバージョンの [Distant Horizons](https://modrinth.com/mod/distanthorizons) を、サーバーの `mods` フォルダーに入れます。
2. サーバー側の Distant Horizons の設定で、遠くの地形の生成をオンのままにします。オフにすると、サーバーは何も送りません。
3. プレイヤーも Distant Horizons を入れて、遠くの地形の生成をオンにします。

## Paper {#paper}

1. [Distant Horizons Support](https://modrinth.com/plugin/distant-horizons-support) を `plugins` フォルダーに入れて再起動します。
2. ワールドの名前が `world`、`world_nether`、`world_the_end` でない場合は、プラグインの設定にその名前を追加します。
3. `dhs pregen` と入力すると、遠くの地形を前もって生成できます。

ワールドを大きくしたくない場合は、`generate_new_chunks: false` に設定します。
