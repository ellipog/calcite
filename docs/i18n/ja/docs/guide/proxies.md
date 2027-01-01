---
title: プロキシの背後での運用
description: Paper と同様に、モダンフォワーディングを有効にした Velocity プロキシの背後で Calcite を運用する手順です。
---

# プロキシの背後での運用

Calcite は Paper と同様に、モダンフォワーディングを有効にした [Velocity](https://papermc.io/software/velocity) プロキシからのプレイヤー接続を受け入れます。プロキシ側でプレイヤーのアカウントを認証し、双方で共有するシークレットで署名したプレイヤー情報を転送します。

## セットアップ {#set-it-up}

Velocity の `velocity.toml` に以下を設定します。

```toml
player-info-forwarding-mode = "modern"
```

Calcite の `calcite.properties` に、Velocity の `forwarding.secret` の内容を記述します。

```properties
velocity-forwarding=true
velocity-secret=the text of forwarding.secret
```

その後、他のサーバーと同様に Velocity の `[servers]` にこのサーバーを追加します。Calcite のポートはプロキシ以外から接続できないように閉じておいてください。フォワーディング有効時はプロキシ経由のプレイヤーのみを受け入れます。

プレイヤーは、プロキシ経由ではプラグインのリソースパックをダウンロードできません。リソースパックを持つプラグインがある場合は、プレイヤーが接続できるアドレスを `plugin-resource-pack-url` に設定してください。[プラグインのリソースパック](configuration.md#plugin-resource-packs)を参照してください。

プラグインのウェブページも同じです。ブラウザーが接続できるアドレスを `plugin-web-url` に設定してください。[プラグインのウェブページ](configuration.md#plugin-web-pages)を参照してください。

## 動作の仕組み {#what-it-does}

- プレイヤーのログイン開始後、Calcite は `velocity:player_info`（バージョン 4）でプロキシにプレイヤー情報を要求し、シークレットで署名を検証します。
- プレイヤーにはプロキシから送られた IP アドレス、UUID、名前、スキンが割り当てられ、ログにもそのアドレスが記録されます。
- アカウント認証はプロキシが行うため、`online-mode` は無視され、関連する警告ログも出力されません。
- すべてのプレイヤーがプロキシのアドレスから接続するため、`login-throttle` と `pending-connections-per-address` も無視されます。
- Velocity は、`resource-pack-load-seconds` の値にかかわらず、30 秒間何も送ってこないプレイヤーを切断します。1.12.2 以前のプレイヤーがリソースパックの読み込み中に切断される場合は、`velocity.toml` の `read-timeout` も大きくしてください。

プロキシを通さず直接サーバーに接続してきたクライアントには `This server only lets players in through its Velocity proxy` と表示して切断します。別のシークレットで署名されたデータや読み取れないデータは拒否され、理由がログに記録されます。

`velocity-forwarding=true` で `velocity-secret` が空の場合、その旨をログに出力して起動時に停止します。

## 古いバージョン {#older-versions}

プロトコル変換プラグインを使うと、古いバージョンのプレイヤーも参加できます。Velocity の背後では、ほかのプレイヤーと同じ証明が必要です。Calcite 自身がプロキシにプレイヤー情報を要求し、シークレットで署名を検証します。プラグインが行うのはパケットの形式の変換だけです。

Velocity のモダンフォワーディングと同じく、Minecraft 1.13 以降が必要です。それより古いバージョンには問い合わせに使えるパケットがないため、プレイヤーには `This server only lets players in through its Velocity proxy, and that needs Minecraft 1.13 or newer` と表示され、ログにも 1 行記録されます。Velocity の `legacy` と `bungeeguard` はこうした古いバージョンでも動きますが、Calcite は受け付けません。`legacy` には証明がまったくなく、`bungeeguard` はトークンを添えるだけで、プロキシが伝えるプレイヤー情報には署名しないためです。
