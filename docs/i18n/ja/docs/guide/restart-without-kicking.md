---
title: プレイヤーを切断せずに Minecraft サーバーを再起動する方法
description: 全員が接続したまま Minecraft サーバーを再起動・更新する方法。Calcite の restart コマンド、または Paper・Fabric・バニラでのプロキシや /transfer を使います。
---

# プレイヤーを切断せずに Minecraft サーバーを再起動する方法

バニラ、Paper、Fabric、NeoForge のサーバーは、停止すると全員の接続を切ります。これを避ける方法は 3 つあります。

| 方法 | 使えるサーバー | プレイヤー側の動き |
| --- | --- | --- |
| [Calcite の再起動](#restart-calcite) | Linux と macOS の Calcite | 短い停止。ワールドに残ったまま |
| [プロキシと 2 つ目のサーバー](#use-a-proxy-and-a-second-server) | Paper と Calcite、対応 MOD を入れた Fabric や Forge | 2 つ目のサーバーに移り、あとで戻る |
| [`/transfer` と 2 つ目のサーバー](#use-transfer-and-a-second-server) | Minecraft 1.20.5 以降の Java Edition サーバーすべて | 2 つ目のサーバーに接続し、あとで戻る |

## Calcite を再起動する {#restart-calcite}

サーバーのコンソールに次のように入力します。レベル 4 のオペレーターなら、ゲーム内で `/restart` と入力しても同じです。

```text
restart
```

新しいサーバープロセスは、古いプロセスが動いている間に起動します。新しいプロセスの準備ができると、古いプロセスがワールドを保存し、プレイヤーの接続を引き渡します。誰も切断されず、読み込み画面も出ません。小さなワールドにプレイヤー 2 人の場合、停止時間は [0.14 秒](../hosting.md#how-long-it-takes)でした。保存するデータが多いほど長くかかります。

プレイヤーは次のことに気づくかもしれません。

- 開いていたチェストなどの画面が閉じる
- 食べている途中や弓を引いている途中だった場合は、やり直しになる

新しいプロセスが起動できないときは、古いプロセスが全員の接続を保ったまま動き続け、コンソールに理由が表示されます。

### 誰も切断せずに更新する {#update-without-kicking-anyone}

`update` は Calcite の最新ビルドをインストールし、同じ方法で再起動します。

```text
update
```

Minecraft の新しいバージョンに移る場合は別です。`upgrade` でサーバーを移行すると、プレイヤー側にも同じバージョンが必要になるため、入り直しになります。

### 決まった時刻に再起動する {#restart-at-a-set-time}

[Linux でサービスとしてインストールした](start.md#install-it-with-one-command) Calcite なら、`crontab -e` を実行して次の行を追加すると、毎朝 5 時に再起動します。

```text
0 5 * * * ~/calcite/manage console restart
```

root でインストールしたサーバーでは、`sudo crontab -e` と `/usr/local/bin/calcite console restart` を使います。Docker で、コンテナ名が `calcite` の場合は次のとおりです。

```text
0 5 * * * docker kill --signal USR2 calcite
```

Pterodactyl や Pelican では、`restart` コマンドを送るスケジュールを作ります。

次の方法は先にサーバーを停止するため、全員が切断されます。`~/calcite/manage restart`、`systemctl restart`、`docker restart`、パネルの再起動ボタンです。

### プレイヤーに知らせる {#tell-players-about-it}

`calcite.properties` で次のように設定しない限り、再起動はプレイヤーに知らされません。

```properties
restart-messages=true
```

設定すると、ホットバーの上に「再起動中…まもなく戻ります」、そのあとに「戻りました！（再起動 312 ms）」と表示されます。[どちらの文も変更できます](../hosting.md#hot-restart-settings)。

### それでも入り直しが必要な場合 {#when-players-still-have-to-join-again}

- Windows では、`restart` はサーバーを停止してから起動し直します。
- 再起動の時点でまだログイン途中だった人は、もう一度参加し直す必要があります。
- 一部の設定やプラグインでは、先にサーバーを停止する必要があります。`record-inputs` や、ワールドの保存を受け持つストレージプラグインなどです。[先に停止する再起動](../hosting.md#restarts-that-stop-first)を参照してください。

新しいブロックやアイテムを加えるプラグイン、またはバイオームを変えるデータパックを追加したあとの再起動では、一瞬だけ読み込み画面が出ますが、接続は切れません。

## プロキシと 2 つ目のサーバーを使う {#use-a-proxy-and-a-second-server}

プレイヤーはプロキシに接続し、プロキシがサーバー間で移動させます。1 つ目のサーバーの再起動中に動いている 2 つ目のサーバーが必要です。空のワールドで十分です。

1. サーバーの手前に [Velocity](https://docs.papermc.io/velocity/getting-started/) を設置します。[対応しているサーバー](https://docs.papermc.io/velocity/server-compatibility/)と、Fabric や Forge に必要な MOD は、Velocity のドキュメントに書かれています。Calcite については[プロキシの背後での運用](proxies.md)を参照してください。
2. `velocity.toml` に両方のサーバーを書きます。誰かが参加したときや、サーバーからキックされたとき、Velocity は `try` のサーバーを順に試します。

   ```toml
   [servers]
   survival = "127.0.0.1:30066"
   lobby = "127.0.0.1:30067"

   try = ["survival", "lobby"]
   ```

3. 再起動の前に、Velocity のコンソールで `send all lobby` と入力します。停止時にまだ `survival` にいた人も `lobby` に移ります。
4. サーバーを再起動します。起動したら `send all survival` と入力します。

## `/transfer` と 2 つ目のサーバーを使う {#use-transfer-and-a-second-server}

プロキシがなくても、`/transfer` でプレイヤーを別のサーバーに送れます。プレイヤーが両方のアドレスに接続できる必要があります。

1. 両方のサーバーの `server.properties` で `accepts-transfers=true` に設定し、一度ずつ再起動します。
2. 再起動の前に、1 つ目のサーバーのコンソールで、2 つ目のサーバーのアドレスとポートを指定して次のように入力します。

   ```text
   transfer lobby.example.com 25565 @a
   ```

3. 1 つ目のサーバーを再起動します。起動したら、2 つ目のサーバーのコンソールから全員を戻します。

   ```text
   transfer play.example.com 25565 @a
   ```

## 再起動がいらない変更 {#changes-that-dont-need-a-restart}

| 変更したもの | 代わりに入力するコマンド |
| --- | --- |
| データパックのレシピ、ルートテーブル、関数、進捗 | `reload`。Paper では `minecraft:reload` |
| `whitelist.json` | `whitelist reload` |
| Calcite のプラグイン | `plugin update <id>` または [`plugin reload <id>`](../plugins/reloading.md)。再起動が必要な場合はサーバーが知らせます |
