---
title: Minecraft サーバーで X-ray を防ぐ方法
description: Calcite、Paper、Fabric、NeoForge で X-ray クライアントやリソースパックから鉱石を隠し、ワールドのシードからダイヤモンドを探されるのも防ぐ方法です。
---

# Minecraft サーバーで X-ray を防ぐ方法

サーバーは、埋まっている鉱石も含めて、周囲のすべてのブロックを各プレイヤーに送ります。X-ray クライアントやリソースパックは石を描かないので、鉱石だけが見えます。これを防ぐには、誰にも見えない鉱石をサーバーが送らないようにする必要があります。

| サーバー | 鉱石を隠すもの | 設定 |
| --- | --- | --- |
| [Calcite](#calcite) | 内蔵、既定ではオフ | 設定 1 つ |
| [Paper](#paper) | 内蔵、既定ではオフ | モードと、ディメンションごとのブロックのリスト |
| [Fabric と NeoForge](#fabric-and-neoforge) | AntiXray MOD | Paper と同じモード |
| バニラ | なし | |

どの方法でもプレイヤーが入れるものはなく、不正をしていない人は何も気づきません。

## Calcite {#calcite}

1. サーバーと同じ場所にある `calcite.properties` を開き、次のように設定します。

   ```properties
   hide-ores=true
   ```

2. コンソールに `restart` と入力します。ログに `アンチ X-ray：オン。追加ブロック：なし` と表示されます。

これで、六方すべてを不透明なフルブロックに囲まれた鉱石、チェスト、スポナーは、周りの石として送られます。誰かが隣のブロックを壊すと、同じティックのうちに本来の姿で送られます。

### さらに隠す {#hide-more}

どれも `hide-ores=true` が必要です。

| 設定 | 加わるもの | 負荷 |
| --- | --- | --- |
| `hide-ores-decoys=veins` | 深い岩の中に小さな偽の鉱脈を加え、X-ray ではどれが本物かわからなくする | 帯域幅が少し増える |
| `hide-ores-decoys=full` | 十分に深い岩をすべて鉱石として送り、X-ray には鉱石の壁が見えるようにする | 地下での帯域幅が約 2 倍になる |
| `hide-ores-raycast=true` | 暗い洞窟の壁にある鉱石とチェストも、プレイヤーに見えるまで隠す | この中で最も CPU 時間を使う。専用のスレッドで処理する |
| `hide-ores-extra-blocks=vault,trial_spawner` | ID で指定したブロックも隠す | ほとんどなし |

`hide-ores-raycast` を使うと、暗い洞窟の鉱石が一瞬遅れて現れることがあります。偽の鉱石をどちらかの方法で使っている場合、`restart` するとプレイヤーにチャンクが送り直されます。

`mspt` と入力すると、アンチ X-ray が各ティックのうちどれだけを使っているかがわかります。詳細はすべて[アンチ X-ray](configuration.md#anti-xray)にあります。

### それでも見えるもの {#what-still-shows}

- `hide-ores-raycast` を使わない場合は、洞窟の壁にある鉱石。
- [Distant Horizons](distant-horizons.md) と Voxy は、地形を別の経路で受け取ります。Ridgeline を使っている場合は、プレイヤーが接続する前に `plugins/ridgeline/config.toml` で `anti_xray = 1` に設定し、`restart` してください。

## シードから鉱石の場所を知られないようにする {#keep-the-seed-from-giving-ores-away}

ワールドのシードを知っている人は、X-ray がなくてもダイヤモンドや要塞の場所を調べられます。クライアント MOD の中には、見えたものからシードを割り出すものもあります。

Calcite では、ワールドを作る前に `calcite.properties` で次のように設定します。

```properties
seed-protection=true
```

すると、鉱石、構造物、戦利品はシードではなく秘密の鍵から配置されます。地形とバイオームは変わりません。既存のワールドでは、新しいチャンクだけがこの方法で配置されます。`data/calcite/worldgen_secret.dat` はワールドと一緒にバックアップし、ワールドを共有するときは含めないでください。[シード解析](configuration.md#seed-cracking)を参照してください。

Paper では、ワールド設定の `feature-seeds` と、`spigot.yml` の構造物のシードを設定します。Paper によると、これは完全な解決策ではありません。

## Paper {#paper}

1. `config/paper-world-defaults.yml` を開き、`anticheat` の `anti-xray` の下で次のように設定します。

   ```yaml
   enabled: true
   engine-mode: 1
   ```

2. [Paper のガイド](https://docs.papermc.io/paper/anti-xray/)から、オーバーワールド、ネザー、エンドのブロックのリストをコピーします。
3. サーバーを再起動します。`/reload` では反映されません。

| モード | X-ray に見えるもの |
| --- | --- |
| `1` | すべての面が覆われた鉱石の代わりに石。プレイヤーのパソコンへの負荷が最も軽い |
| `2` | いたるところにランダムな鉱石 |
| `3` | ランダムな鉱石。チャンクの層ごとに 1 種類。`2` より帯域幅が少ない |

`max-block-height` より上の鉱石は隠れません。空気に接した鉱石は、モード 2 か 3 で `hidden-blocks` に `air` を加えない限り、どのモードでも見えます。Paper は、`air` を加えるとプレイヤーの FPS が下がることがあると注意しています。

## Fabric と NeoForge {#fabric-and-neoforge}

[AntiXray](https://modrinth.com/mod/anti-xray) は Paper のアンチ X-ray の移植版で、同じ 3 つのモードがあります。Minecraft 26.4.1 用のバージョンもあります。サーバーの `mods` フォルダーに入れてください。設定は AntiXray のページで説明されていて、モード 3 が推奨されています。

## それでも使っているプレイヤーを見つける {#find-players-who-still-do-it}

各プレイヤーが掘った深層ダイヤモンド鉱石を数えます。Java Edition のサーバーならどれでも使えます。

```text
scoreboard objectives add diamonds minecraft.mined:minecraft.deepslate_diamond_ore
scoreboard objectives setdisplay list diamonds
```

数はプレイヤーリストの名前の横に表示され、追加した時点の 0 から始まります。同じ時間でほかの全員よりはるかに多く見つけている人は、様子を見る価値があります。スペクテイターモードになり、その人のトンネルが鉱石へまっすぐ向かっていないか確かめてください。
