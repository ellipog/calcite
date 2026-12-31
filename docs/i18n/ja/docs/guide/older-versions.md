---
title: 古いバージョンの Minecraft からサーバーに参加できるようにする方法
description: Minecraft 1.8 以降のプレイヤーが 1 つのサーバーに参加できるようにする方法。Calcite では Refract、Paper・Velocity・Fabric では ViaVersion、ViaBackwards、ViaRewind を使います。
---

# 古いバージョンの Minecraft からサーバーに参加できるようにする方法

Minecraft サーバーに参加できるのは、サーバーと同じバージョンのプレイヤーだけです。バージョン間の変換をするプラグインを入れると、ほかのバージョンからも参加できます。プレイヤーが入れるものはありません。

| サーバー | 入れるもの | 参加できるバージョン |
| --- | --- | --- |
| [Calcite](#calcite) | Refract | 1.8 から 26.4.1 |
| [Paper と Velocity](#paper-and-velocity) | ViaVersion と ViaBackwards。最も古いバージョンには ViaRewind も | 1.7 以降 |
| [Fabric](#fabric) | ViaFabric、ViaBackwards、ViaRewind | 1.7 以降 |

## Calcite {#calcite}

[Refract](https://calcitemc.com/ja/plugins/refract) は Linux と Windows x64 で動きます。macOS 版はありません。

1. コンソールに次のように入力します。

   ```text
   plugin install refract
   ```

2. `restart` と入力します。ログに `プラグイン refract` と表示されます。

プレイヤーはいつものアドレスで参加します。プロキシも追加のポートもありません。

### 1.19.2 以前のチャット {#chat-for-1192-and-older}

`online-mode=true` の場合、1.19.2 以前のプレイヤーは参加して遊べますが、チャットはできません。26.4 が求める方法でメッセージに署名できないためです。チャットできるようにするには、`calcite.properties` で次のように設定して再起動します。

```properties
unsigned-chat-for-older-versions=true
```

ほかのプレイヤーのメッセージには引き続き署名が付きます。古いバージョンのプレイヤーのメッセージには署名がないため、Mojang に通報することも、ゲームの「社交設定」画面で非表示にすることもできません。古いバージョンでは誰でも参加できるため、有効にすると、署名するかどうかはプレイヤー次第になります。詳しくは[署名のないチャット](configuration.md#unsigned-chat)を参照してください。

### 古いバージョンのプレイヤーに見えるもの {#what-players-on-older-versions-see}

そのバージョンのゲームにないものは、ゲームにある最も近いものとして表示されます。Refract は、新しいブロック、アイテム、サウンドを本来の見た目と音にする小さなリソースパックを、プレイヤーに一度だけ提示します。断った人もそのまま遊べます。

| バージョン | パックを使った場合 |
| --- | --- |
| 1.17 から 26.3 | ほぼすべてが本来の見た目になる |
| 1.9 から 1.16.5 | ほとんどのブロックとアイテムが本来の見た目になる。ワールドの高さ 384 ブロックのうち、見えるのは 256 ブロックだけ |
| 1.8 | 新しいブロック、アイテム、モブのほとんどが古いものの見た目になり、オフハンドはない。パックはプレイヤーが自分でオンにする |

Refract のページに[すべてのバージョン](https://github.com/TrygveDev/refract#compatibility)の一覧があり、それぞれ 26.4.1 のどこまでを表示できるかが書かれています。

### 知っておきたいこと {#good-to-know}

- 古いバージョンのプレイヤーが多いと、ティックの処理に時間がかかります。Refract が小さなマシンで行ったテストでは、さまざまなバージョンのプレイヤー 20 人で各ティックのうち 10～11 ms、50 人で 53 ms かかりました。1 ティックは 50 ms です。
- 1.8 から 1.13.2 ではクロスボウの装填が速すぎます。PvP では影響があります。
- Linux では、`restart` しても古いバージョンのプレイヤーは接続したままです。Windows では全員が入り直す必要があります。

## Paper と Velocity {#paper-and-velocity}

| プラグイン | 参加できるようになるバージョン |
| --- | --- |
| [ViaVersion](https://hangar.papermc.io/ViaVersion/ViaVersion) | サーバーより新しいバージョン |
| [ViaBackwards](https://hangar.papermc.io/ViaVersion/ViaBackwards) | サーバーより古いバージョン。ViaVersion が必要 |
| [ViaRewind](https://hangar.papermc.io/ViaVersion/ViaRewind) | 1.7 と 1.8。ほかの 2 つが両方必要 |

1. 必要なものをダウンロードします。2026 年 12 月 27 日の時点で、26.4.1 用はベータビルドでした。開発元は、最新のベータを使い、3 つとも同じ種類のビルドにそろえることを勧めています。
2. `plugins` に入れて、サーバーを再起動します。

ViaBackwards を使う場合、1.17 より前のバージョンのプレイヤーは、y 0 より下と y 255 より上のブロックを見ることも使うこともできません。

## Fabric {#fabric}

[ViaFabric](https://modrinth.com/mod/viafabric)、[ViaBackwards](https://modrinth.com/mod/viabackwards)、そして 1.7 と 1.8 には [ViaRewind](https://modrinth.com/mod/viarewind) を、[Fabric API](https://modrinth.com/mod/fabric-api) と一緒にサーバーの `mods` フォルダーに入れます。2026 年 12 月 27 日の時点で、26.4.1 用の ViaFabric はアルファビルドでした。

これが役立つのは、ほかの MOD がブロックやアイテムを追加しない場合だけです。追加する MOD がある場合は、プレイヤーにもその MOD と、その MOD が対応する Minecraft のバージョンが必要です。
