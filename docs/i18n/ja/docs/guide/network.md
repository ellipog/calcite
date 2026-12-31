---
title: 1 つのポートで複数のサーバーを動かす
description: network.toml を使い、1 つの Calcite でロビーとほかの Minecraft サーバーを動かす方法。プロファイル、誰もいないと止まるサーバー、プレイヤーのサーバー移動、コンソール、うまくいかないときの対処を説明します。
---

# 1 つのポートで複数のサーバーを動かす

1 つの Calcite で、ロビーとサバイバルワールドなど、複数のサーバーを 1 つのポートで動かせます。`network.toml` というファイルにサーバーの名前を書いておけば、コマンド 1 つですべて起動します。プレイヤーは接続したままサーバーを行き来でき、MOD もプロキシも必要ありません。

Linux と macOS で使えます。

## ネットワークを作る {#make-a-network}

1. 新しい空のフォルダに `calcite` のプログラムを置きます。
2. その隣に `network.toml` という名前のファイルを作ります。

   ```toml
   entry = "lobby"

   [servers.lobby]
   [servers.survival]
   ```

3. `./calcite nogui` で起動します。初回は停止して、Minecraft の EULA への同意を求めます。内容を読んで `eula.txt` に `eula=true` を設定し、もう一度起動してください。
4. サーバーを動かしているコンピューターのアドレスで参加すると、`lobby` に入ります。`survival` への移動には[プラグイン](#let-players-change-server)を使います。

サーバーごとに専用のフォルダができ、ワールド、プレイヤー、設定がその中に入ります。

```text
calcite
eula.txt
network.toml
servers/
  lobby/
  survival/
```

すでにサーバーがある場合は、そのファイルを `servers/survival/` に移します。フォルダは、自分で付けた別の名前でもかまいません。

## ファイルの構成 {#how-the-file-works}

| 部分 | 役割 |
| --- | --- |
| ファイルの先頭 | ネットワーク全体の設定。ポート、新しいプレイヤーを受け入れるサーバー、サーバーリストの表示 |
| `[defaults]` | すべてのサーバーの設定 |
| `[profiles.NAME]` | これを使うと指定したサーバーの設定。名前は自由に決められ、いくつのサーバーからでも使えます |
| `[servers.ID]` | 1 つのサーバー。ID はフォルダの名前で、コマンドやプラグインもこの名前を使います |

サーバーの設定はプロファイルの設定より優先され、プロファイルの設定は `[defaults]` より優先されます。どれを使うかは設定ごとに決まるので、プロファイルの設定を 1 つだけ変えて、残りはそのまま使えます。

ID は 1～32 文字で、使えるのは `a-z`、`0-9`、`_`、`-` です。`network` という ID は使えません。

## 設定例 {#an-example}

```toml
entry = "lobby"
motd = "みんなのサーバー"
icon = "icon.png"

[defaults]
view-distance = 10

[profiles.hub]
idle = true
tick-rate = 10
gamemode = "adventure"
difficulty = "peaceful"
rules = { pvp = false, fall_damage = false }

[servers.lobby]
name = "ロビー"
profile = "hub"

[servers.lobby2]
name = "第 2 ロビー"
profile = "hub"
max-players = 50

[servers.survival]
name = "サバイバル"
difficulty = "hard"
rules = { keep_inventory = true }
deep-sleep = true
deep-sleep-after-seconds = 300
```

## ネットワークの設定 {#the-networks-settings}

ファイルの先頭、`[角かっこ]` の付いた最初の行より前に書きます。

| 設定 | 内容 |
| --- | --- |
| `entry` | 入口のサーバー。新しいプレイヤーと、ほかのサーバーから出されたプレイヤーを受け入れます。必ず指定してください |
| `port` | プレイヤーが参加するポート。デフォルトは 25565 |
| `ip` | 待ち受けるアドレス。デフォルトはすべてのアドレス |
| `online-mode` | すべてのサーバーについて、Mojang でプレイヤーのアカウントを検証します。デフォルトは有効 |
| `motd` | サーバーリストに表示する文。デフォルトは入口のサーバーの `motd` |
| `icon` | サーバーリストに表示する画像。64 × 64 ピクセルの PNG を、`network.toml` からのパスで指定します。デフォルトは入口のサーバーの `server-icon.png` |

## サーバーの設定 {#a-servers-settings}

次の設定は、`[defaults]`、プロファイル、サーバーのどこにでも書けます。

| 設定 | 内容 |
| --- | --- |
| `server.properties` の設定（どれでも） | `gamemode`、`difficulty`、`max-players`、`level-seed` など。名前は同じです。[設定の一覧](configuration.md#serverproperties)を参照してください |
| `calcite.properties` の設定（どれでも） | `heartbeat` や `hide-ores` など。名前は同じです。[ファイルの内容](configuration.md#calciteproperties)を参照してください |
| `rules` | ゲームルール。例: `rules = { keep_inventory = true, random_tick_speed = 3 }` |
| `idle` | `true` にすると、`/tick freeze` と同じようにワールドが止まります。モブ、成長、時刻、天候は動きません。プレイヤーは移動もチャットもコマンドの使用もできます |
| `tick-rate` | サーバーの 1 秒あたりのティック数。1～10000 で、デフォルトは 20 |

次の設定は、個々のサーバーにだけ書けます。

| 設定 | 内容 |
| --- | --- |
| `name` | プレイヤーに表示される名前。デフォルトは ID |
| `profile` | 使うプロファイル |

`server-port`、`server-ip`、`online-mode` はネットワーク全体のものなので、サーバーごとには設定できません。`velocity-forwarding`、`velocity-secret`、`crash-guard`、`crash-keep-players`、`record-inputs` も、サーバーには設定できません。

## プレイヤーがサーバーを移動できるようにする {#let-players-change-server}

プレイヤーを別のサーバーに移動させるのはプラグインです。[Servers サンプル](../../plugins/samples/README.md#servers)には、そのための一覧とコマンドがあります。ビルドして、`network.toml` と同じ場所の `plugins` フォルダに入れ、ネットワークを起動し直します。

```text
network.toml
plugins/
  servers.toml
  servers.so
  servers/
    config.toml
servers/
```

macOS ではプログラムのファイル名は `servers.dylib` です。

| プレイヤーの操作 | 結果 |
| --- | --- |
| Esc を押して**サーバー**を選ぶ | ほかのサーバーが表示され、選ぶとそこに移動します |
| `/server` と入力する | 同じ一覧が表示されます |
| `/server survival` と入力する | `survival` に移動します |

設定は `plugins/servers/config.toml` に書きます。

```toml
button = "サーバーを移動"
title = "どこへ行く？"
icon = "compass"
icons = ["lobby=nether_star", "survival=iron_sword"]
hidden = ["lobby2"]
```

`button` は Esc の画面に出る文字、`title` は一覧の上の文字で、`icon` はその両方の横に付きます。アイコンには、アイテム、`block/grass_block_side` のようなブロックの面、`player:Notch` のようなプレイヤーの頭を使えます。`hidden` のサーバーは一覧に出ませんが、`/server` では移動できます。

自分でプラグインを作るには、[プレイヤー](../plugins/players.md)の `player_change_server` を参照してください。

## すべてのサーバーで使うプラグイン {#plugins-for-every-server}

`network.toml` と同じ場所の `plugins` フォルダにあるものは、すべてのサーバーで使われます。ネットワークの起動時に、Calcite が各サーバーの `plugins` フォルダにコピーします。

- **1 つのサーバーだけで使うプラグイン**は `servers/ID/plugins/` に入れます。同じプラグインを自分で持っているサーバーは、その設定も含めて自分のものを使い続けます。
- **共有フォルダでの変更**は、プラグインでも設定でも、次の起動時にすべてのサーバーに反映されます。サーバー側のコピーも変更されていた場合は、新しいものの横に `config.toml.old` として残ります。
- **プラグインを共有フォルダから取り除く**と、次の起動時にすべてのサーバーからなくなります。保存されたデータは残ります。
- **プラグインが保存するもの**（プレイヤーのホームなど）は、サーバーごとに別々です。
- **共有フォルダの `capabilities.toml`** は、自分の `capabilities.toml` を持たないサーバーで使われます。両者は統合されないため、共有側に `deny` を追加しても、自分のものを持つサーバーには反映されません。そのサーバーの側にも追加してください。

## よくある構成 {#common-setups}

### 負荷の軽いロビー {#a-lobby-that-costs-little}

`idle` でワールドを止め、`tick-rate` と `simulation-distance` を下げると、処理がさらに減ります。

```toml
[profiles.hub]
idle = true
tick-rate = 10
view-distance = 6
simulation-distance = 3
gamemode = "adventure"
spawn-protection = 0

[servers.lobby]
profile = "hub"
```

### 誰もいないと止まるサーバー {#servers-that-stop-while-empty}

`deep-sleep` を有効にすると、しばらく誰もいないサーバーは保存して停止し、メモリを解放します。

```toml
[servers.survival]
deep-sleep = true
deep-sleep-after-seconds = 300
```

プレイヤーが移動しようとすると、再び起動します。プレイヤーには起動中だと知らされ、準備ができるまで今いるサーバーで遊び続けられます。入口のサーバーは、必ずネットワークと一緒に起動します。RCON、クエリ、管理サーバーを使っているサーバーは、起動したままになります。[ディープスリープ](../hosting.md#deep-sleep)を参照してください。

### 自分のワールドを使う {#your-own-world}

ネットワークを停止し、ワールドを `servers/ID/world/` に置きます。`level.dat` が `world` のすぐ下に来るようにしてください。`level.dat` がないと、Calcite はそこに新しいワールドを作ります。ほかのサーバーのワールドについては、[バニラや Paper からの移行](vanilla.md)で詳しく説明しています。

### 複数のサーバーで RCON を使う {#rcon-on-more-than-one-server}

サーバーごとに別のポートが必要です。

```toml
[defaults]
enable-rcon = true
rcon.password = "長いパスワードにしてください"

[servers.lobby]
rcon.port = 25575

[servers.survival]
rcon.port = 25576
```

## プレイヤーからの見え方 {#what-players-see}

- **サーバーの移動。** [プラグイン](#let-players-change-server)を使います。ゲームの読み込み画面が少しの間表示されます。移動先が満員のときや参加を断られたときは、今のサーバーに残り、理由が伝えられます。
- **入口に戻されるとき。** サーバーからキックまたは BAN されたプレイヤーや、いたサーバーが停止またはクラッシュしたプレイヤーは、入口のサーバーに移り、理由が表示されます。入口のサーバーからキックされたプレイヤーは切断されます。
- **サーバーリスト。** すべてのサーバーのプレイヤーが表示されます。最大人数は、各サーバーの `max-players` の合計です。
- **ログインは 1 アカウントにつき 1 つ。** 同じアカウントでもう一度参加すると、どのサーバーにいても、先の接続が閉じられます。

サーバー間で共有するものは、ほかにはありません。インベントリ、オペレーター、BAN、ホワイトリストは、サーバーごとに別々です。

## コンソール {#the-console}

各行は、`[survival]` のように、どのサーバーのものかを示す表示で始まります。サーバーを選ぶまで、入力した内容はネットワークに送られます。

| コマンド | 内容 |
| --- | --- |
| `servers` | サーバーの一覧と、それぞれの状態を表示します |
| `use survival` | それ以降の入力を `survival` に送ります |
| `use network` | 入力先をネットワークに戻します |
| `start survival`, `stop survival` | サーバーを 1 つ起動または停止します。停止したサーバーは、自分で起動するまで止まったままです |
| `restart survival`, `restart` | サーバーを 1 つ、またはすべてを順番に再起動します。プレイヤーはサーバーに残ります |
| `update` | 最新の Calcite を導入します。まず 1 つのサーバーで動かし、そのあとほかのサーバーも順番に再起動します。プレイヤーはサーバーに残ります |
| `stop` | すべて停止します |

自分を `survival` のオペレーターにするには、`use survival` と入力し、続けて `op <自分のプレイヤー名>` と入力します。

`update` は、1 つのサーバーに入力しても、ゲーム内で `/update` と入力しても、同じように動きます。新しいビルドが起動しない場合、ほかのサーバーは今のビルドのままです。ポートを保持するネットワーク自体は、最後に新しいビルドに切り替わります。だれの接続も切れません。`update check` や `update rollback` などは[アップデートとアップグレード](configuration.md#updates-and-upgrades)を参照してください。

新しい Minecraft バージョンに移る `upgrade` と、`update --plugins` は 1 つのサーバーに対するコマンドなので、先に `use` でサーバーを選んでください。`upgrade` もすべてのサーバーのプログラムを置き換えます。実行前にほかのサーバーをバックアップし、実行後にネットワークを `stop` で停止して起動し直してください。

## ファイルを変更する {#changing-the-file}

Calcite が `network.toml` を読み込むのは、ネットワークの起動時です。変更したら `stop` と入力し、起動し直してください。`restart` では読み込まれません。

- **設定をファイルから消しても**、元には戻りません。サーバーは最後の値を使い続けます。消す代わりに、使いたい値を書いてください。
- **サーバーをファイルから消しても**、そのフォルダが削除されることはありません。

## 起動しないとき {#when-it-doesnt-start}

Calcite は、最初にファイル全体を確認します。間違いがあれば、何も変更せず、何も起動せずに、すべての間違いを場所と一緒に表示します。

```text
network.toml: servers.lobby.idel: there's no such setting here.
```

| メッセージ | 対処 |
| --- | --- |
| `there's no such setting here` | つづりを確認します。同じ行の続きに、使える設定が並んでいます |
| `it's a game rule. Put it in rules` | `rules = { pvp = false }` のように書きます |
| `it's the network's` | メッセージにある名前で、ファイルの先頭に移します |
| `there's no [servers.lobby]` | `entry` で指定したサーバーがファイルにありません |
| `port 25575 is lobby's rcon.port already` | サーバーごとに別のポートを指定します |
| `icon.png has to be a PNG of 64 by 64 pixels` | 画像のサイズを変えるか、PNG で保存します |
