---
title: Docker で Minecraft サーバーを動かす
description: Calcite のイメージを使い、Docker や Docker Compose で Minecraft サーバーを動かします。設定、データ、更新、コンソール、CPU 制限と、パネル用 egg の変数を説明します。
---

# Docker で Minecraft サーバーを動かす

Calcite の Docker イメージは、Minecraft: Java Edition のサーバーを 1 つのコンテナで動かします。Pterodactyl や Pelican で使う場合は、まず [egg のガイド](pterodactyl.md)をご覧ください。

## Docker {#docker}

イメージは `ghcr.io/ellipog/calcite` で、x86-64 と ARM64 に対応しています。

```sh
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

これは最新のナイトリーです。最新の安定版を使うには、代わりに `ghcr.io/ellipog/calcite:latest` を指定します。最新の機能よりも、しばらく修正だけを重ねてきたビルドを使いたい場合に向いています（[ナイトリーと安定版](start.md#nightlies-and-stable-releases)）。

`EULA=true` で [Minecraft EULA](https://aka.ms/MinecraftEULA) に同意します。`EULA=true` がない場合、サーバーは `eula.txt` を読みます。そこで EULA に同意していなければ、同意するよう求めて停止します。初回起動では Mojang からバニラのデータをダウンロードするため、2 回目以降より時間がかかります。

停止するには:

```sh
docker stop -t 60 calcite
```

`docker stop` は SIGTERM を送り、`stop` と同じようにワールドとプレイヤーを保存してから終了させます。Docker は指定がなければ 10 秒後にプロセスを強制終了しますが、大きなワールドの保存はそれより長くかかることがあるため、60 秒を与えてください（`-t 60`、または上のように `docker run` に `--stop-timeout 60`）。

### タグ {#tags}

| タグ | 内容 |
| --- | --- |
| `nightly` | `main` で公開された最新のナイトリーを指します |
| `nightly-2026-12-13`、`nightly-2026-12-17` | 特定のナイトリー |
| `latest` | 最新の安定版を指します |
| `1.0` | バージョンが 1.0 で始まる最新の安定版を指します |
| `1.0.0` | 特定の安定版 |
| `sha-<commit>` | Calcite の特定コミットのビルド。コミットの先頭 7 桁の 16 進数で指定します（例: `sha-fb7e603`） |

x86-64-v3（AVX2 を含む）に対応していない x86-64 ホストでは、`ghcr.io/ellipog/calcite:nightly-legacy`、`latest-legacy`、`nightly-2026-12-16-legacy` のように、タグの後ろに `-legacy` を付けます。`-legacy` は AMD64 専用で、Legacy（`x86-64-v2`）アーカイブがあるリリースにだけ公開されます。

プレイヤーがいるサーバーでは、日付付きのタグや `1.0.0` のように 1 つのビルドに固定されたタグを使ってください。いつ移るかを自分で決められます。まったく同じイメージが必要な場合は、`ghcr.io/ellipog/calcite@sha256:<digest>` のようにイメージのダイジェストで固定してください。新しいビルドに移る前にワールドをバックアップしてください。安定版は、それまで動かしていたナイトリーより古いことがあり、その場合はナイトリーが保存した内容をすべて読み込めるとは限りません。前回より古いビルドでワールドを開くと、サーバーが警告を出します。

更新するには、コンテナを停止・削除し、新しいタグと同じボリュームで作り直します。

```sh
docker pull ghcr.io/ellipog/calcite:nightly-2026-12-13
docker stop -t 60 calcite
docker rm calcite
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly-2026-12-13
```

### 設定 {#settings}

次の環境変数は起動のたびに `server.properties` に書き込まれ、ファイルの値より優先されます。

| 変数 | `server.properties` のキー |
| --- | --- |
| `MOTD` | `motd` |
| `MAX_PLAYERS` | `max-players` |
| `DIFFICULTY` | `difficulty` |
| `GAMEMODE` | `gamemode` |
| `ONLINE_MODE` | `online-mode` |
| `LEVEL_NAME` | `level-name` |
| `LEVEL_SEED` | `level-seed` |
| `VIEW_DISTANCE` | `view-distance` |
| `SIMULATION_DISTANCE` | `simulation-distance` |
| `SERVER_PORT` | `server-port` |

`EULA=true` は `eula.txt` に `eula=true` を書き込みます。指定しなければ `eula.txt` はそのままです。

それ以外のキーは、`server.properties` なら `SERVER_PROPERTY_<KEY>`、`calcite.properties` なら `CALCITE_PROPERTY_<KEY>` で設定します。キーは小文字になり、`__` は `.` に、`_` は `-` になります。

| 変数 | 設定される値 |
| --- | --- |
| `SERVER_PROPERTY_ENABLE_QUERY=true` | `server.properties` の `enable-query=true` |
| `SERVER_PROPERTY_QUERY__PORT=25565` | `server.properties` の `query.port=25565` |
| `CALCITE_PROPERTY_CHUNK_WORKERS=4` | `calcite.properties` の `chunk-workers=4` |
| `CALCITE_PROPERTY_HOT_RESTART=false` | `calcite.properties` の `hot-restart=false` |

どの変数でも設定されていないキーはファイルの値のままなので、ボリューム内のファイルを直接編集することもできます。キーの一覧は[設定](configuration.md)にあります。

`SERVER_PORT` を変えた場合は、そのポートを公開してください: `-e SERVER_PORT=25570 -p 25570:25570`。

`SERVER_PROPERTY_*` と `CALCITE_PROPERTY_*` は上の変数の後に適用されるため、`SERVER_PROPERTY_SERVER_PORT` は `SERVER_PORT` より優先されます。

### データ {#data}

サーバーのファイルは `/data` にあります: ワールド、`server.properties`、`calcite.properties`、`eula.txt`、プレイヤーリスト、`logs/`。サーバーはユーザー `calcite`（uid 1000、gid 1000）で動きます。上のような名前付きボリュームなら追加の作業は不要です。自分のフォルダーをマウントする場合は、uid 1000 が書き込めるようにしてください。

```sh
mkdir data
sudo chown 1000:1000 data
docker run -d -it --name calcite -p 25565:25565 -v "$PWD/data:/data" -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

サーバーが書き込むのは `/data` だけなので、コンテナは `--read-only` でも動きます。

### ヘルスチェック {#health}

イメージのヘルスチェックは `127.0.0.1` のサーバーポートに接続します。`docker ps` はサーバーが接続を受け付けるまで `health: starting`、その後は `healthy` と表示します。起動から 5 分たっても接続を受け付けない場合や、その後受け付けなくなった場合は `unhealthy` と表示します。

### コンソール {#the-console}

上のコマンドのように `-it` を付けて起動したコンテナでは、`docker attach calcite` でサーバーのコンソールを開けます。`op <プレイヤー>` や `stop` などのコマンドをそこで入力します。Ctrl+P に続けて Ctrl+Q を押すとサーバーを動かしたまま抜けられ、Ctrl+C はサーバーを停止します。`-it` なしの場合、`docker logs -f calcite` で出力は見られますが、コマンドは入力できません。`docker exec` はコンテナ内で新しいプロセスを起動するもので、サーバーのコンソールにはつながりません。

`-it` 付きで起動した場合、コンソールと `docker logs` は Calcite 独自の表示になります。TTY がない場合、Calcite はバニラのログ行を使います。`CALCITE_PROPERTY_CONSOLE_STYLE=vanilla` を指定すると、`-it` 付きでもバニラと同じ行で表示します。

RCON も使えます。イメージには RCON クライアントが入っていないので、ホスト側のクライアントを使い、ポートはホストのループバックアドレスにだけ公開してください。

```sh
docker run -d -it --name calcite -p 25565:25565 -p 127.0.0.1:25575:25575 -v calcite-data:/data \
  -e EULA=true -e SERVER_PROPERTY_ENABLE_RCON=true -e SERVER_PROPERTY_RCON__PASSWORD=change-me \
  --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

## Docker Compose {#docker-compose}

次の内容を `compose.yaml` として保存します。リポジトリの [`docker/compose.yaml`](https://github.com/ellipog/calcite/blob/main/docker/compose.yaml) と同じものです。

```yaml
services:
  calcite:
    image: ghcr.io/ellipog/calcite:nightly
    container_name: calcite
    restart: unless-stopped
    ports:
      - "25565:25565"
    volumes:
      - calcite-data:/data
    environment:
      EULA: "true"
    stop_grace_period: 60s
    stdin_open: true
    tty: true

volumes:
  calcite-data:
```

`compose.yaml` のあるフォルダーで実行します。

```sh
docker compose up -d
docker compose attach calcite
docker compose down
```

更新するには `image:` のタグを変え、`docker compose pull` と `docker compose up -d` を実行します。設定は[設定](#settings)と同じく `environment:` に書きます。

## Pterodactyl と Pelican {#pterodactyl-and-pelican}

パネルごとに egg があります。

- Pterodactyl: [`docker/eggs/pterodactyl/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json)
- Pelican: [`docker/eggs/pelican/egg-calcite.json`](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json)

インポートしてサーバーを作成する手順は、[Pterodactyl と Pelican の egg](pterodactyl.md)で順を追って説明しています。サーバーは `ghcr.io/ellipog/calcite-runtime:bookworm` で動き、インストール時に GitHub Releases から Calcite をダウンロードします。

1.0 より前にインポートした egg は安定版に対応しておらず、`CALCITE_BUILD=release` でのインストールは失敗します。先に新しい egg を上書きインポートしてください。

| 変数 | 既定値 | 内容 |
| --- | --- | --- |
| `MINECRAFT_VERSION` | `latest` | `latest` は `main` の最新ナイトリーをインストールします。`26.3` のように Calcite のビルドがある Minecraft バージョンを指定すると、そのバージョンの最新ビルドをインストールします。ビルドのないバージョンではインストールが失敗し、あるバージョンの一覧を表示します |
| `CALCITE_BUILD` | `latest` | `1.0.0`、`nightly-2026-12-13`、`nightly-26.3` のようなタグを指定すると、`MINECRAFT_VERSION` にかかわらずそのビルドをインストールします。`release` は最新の安定版をインストールします。`latest` では `MINECRAFT_VERSION` で決まります |
| `CALCITE_CPU` | `auto` | x86-64 では、`auto` が x86-64-v3 への対応を確認し、非対応なら Legacy を選びます。`standard` は x86-64-v3、`legacy` は x86-64-v2 を指定します。ARM64 には影響しません |

`CALCITE_CPU` を変更したら再インストールしてください。古い 26.3 ビルドなど、選んだリリースに Legacy アーカイブがない場合は、アーカイブのあるリリースを選ぶか、x86-64-v3 に対応するホストでのみ `standard` を使ってください。

egg は起動のたびに `server.properties` の `server-ip` を `0.0.0.0` に、`server-port` と `query.port` をサーバーに割り当てられたポートに設定します。

更新するには、サーバーの設定から再インストールします。再インストールは `CALCITE_BUILD` で指定したリリースを、指定がなければ `MINECRAFT_VERSION` の最新ビルドをインストールします。サーバープログラムを置き換え、ワールドと設定ファイルはそのまま残します。再インストールが失敗した場合、サーバーは元の Calcite のまま残ります。`MINECRAFT_VERSION` を変える前にワールドをバックアップしてください。Minecraft は、ワールドを最後に保存したバージョンより古いバージョンで開くことをサポートしていません。26.3 のビルドには WASM プラグインに必要な `libwasmtime.so` がないため、26.3 に再インストールするとそれは削除されます。

初回起動時に、パネルが EULA への同意を求めます。初回のインストールでは、`calcite.properties` がない場合に次の内容で書き込みます。

```properties
console-style=vanilla
auto-update=off
```

パネルのファイルマネージャーで変更できます。再インストールしても変更は残ります。[ホットリスタート](../hosting.md#hot-restarts)、ハートビート、プロファイルのアップロードは Calcite の既定値（オン）のままです。

以前のバージョンの egg でインストールしたサーバーの `calcite.properties` には `heartbeat=false`、`profile-upload=false`、`hot-restart=false` があり、再インストールしても残ります。インストールのログに、あるものが表示されます。オンにするには、その行を消してサーバーを再起動してください。

### パネルでのホットリスタート {#hot-restarts-on-a-panel}

コンソールで `restart` を実行するとサーバーをホットリスタートします。コンテナは動き続け、プレイヤーは接続したままで、コンソールとパネルの停止ボタンは新しいプロセスに届きます。新しいビルドを動かすには、別の名前でアップロードしてファイルマネージャーで `calcite` にリネームし、`restart` を実行します。実行中の `calcite` に上書きすると「Text file busy」で失敗します。アップロードでファイルの実行権限が失われていた場合は、再起動が付け直します。古いビルドではその再起動が失敗し、そのまま動き続けます。

### パネルでの自動更新 {#auto-update-on-a-panel}

egg は再インストールで更新するので、パネルでは自動更新は最初オフです。オンにするには、`calcite.properties` に `auto-update=apply` を設定してサーバーを再起動します。すると Calcite はその Minecraft バージョンの最新のナイトリー（安定版を動かしている場合は最新の安定版）をダウンロードし、SHA-256 を確認し、古いプログラムと `libwasmtime.so` を `calcite.prev` と `libwasmtime.so.prev` として残して、新しいプログラムにホットリスタートします。`auto-update=check` は新しいビルドが出たことをコンソールに表示するだけです。26.3 のビルドには自動更新がありません。

- コンソールの `update check` で動いているビルドがわかります。`.calcite-build` はインストールが書いたタグのままなので、更新後は古いビルドを示します。
- 更新では `calcite` と `libwasmtime.so` が置き換わります。再インストールでは通知ファイルも置き換わります。
- 再インストールは `MINECRAFT_VERSION` と `CALCITE_BUILD` で決まるものをインストールします。`CALCITE_BUILD` は `latest` か `release` のままにしてください。そうしないと、再インストールで指定したビルドに戻ります。

## 制限 {#limits}

### ホットリスタートと自動更新 {#hot-restart-and-auto-update}

イメージと egg では[ホットリスタート](../hosting.md#hot-restarts)はオンです。イメージ内の Calcite は `/opt/calcite` にあり root の所有なので、サーバーが置き換えることはできません。`restart` または `docker kill --signal USR2 calcite` は同じプログラムをもう一度起動します。コンテナを作り直さずに新しいビルドへ再起動するには、それをボリュームに置き、`CALCITE_PROPERTY_RESTART_BINARY=/data/calcite` を設定します。以前のイメージは `calcite.properties` に `hot-restart=false` を書き込んでいて、既存のボリュームにはその行が残ります。そこでホットリスタートをオンにするには、その行を消すか、`-e CALCITE_PROPERTY_HOT_RESTART=true` を付けてコンテナを起動します。

イメージと egg では自動更新はオフです。バージョンはイメージのタグまたは egg の変数で決まります。イメージが `auto-update=off` を書き込むのは `calcite.properties` で設定されていない場合だけなので、そこで設定した値はそのまま残ります。26.3 のビルドには自動更新がありません。イメージでは `auto-update=apply` だけでは「binary folder /opt/calcite isn't writable」で失敗します。自分で更新させるには、プログラムを一度ボリュームにコピーし、再起動の対象をそこにします。

```sh
docker exec calcite cp /opt/calcite/calcite /opt/calcite/libwasmtime.so /data/
```

そのうえで `-e CALCITE_PROPERTY_RESTART_BINARY=/data/calcite -e CALCITE_PROPERTY_AUTO_UPDATE=apply` を付けてコンテナを起動します。コンテナを起動するたびに、まずイメージのプログラムが動きます。新しいビルドが出ていれば、そのプログラムと `libwasmtime.so` を `/data` にダウンロードしてホットリスタートします。その後の再起動は `/data/calcite` を起動するので、新しいイメージのタグで変わるのは最初に起動するプログラムだけです。パネルについては[パネルでの自動更新](#auto-update-on-a-panel)を見てください。

### CPU 制限 {#cpu-limits}

Calcite はスレッドプールの大きさを、使えるプロセッサー数から決めます。ホストのプロセッサー数ですが、コンテナの CPU 制限（`--cpus 4`、またはパネルの 400%）や CPU ピン留め（`--cpuset-cpus 0-3`）があればそれに従って少なくなります。整数でない制限は切り上げるので、`--cpus 2.5` は 3 です。制限は起動時に一度だけ読み込まれるため、稼働中のコンテナで CPU 制限を変えた場合はサーバーの再起動が必要です。4 CPU の制限では、生成ワーカー 3 個、ディメンションごとにチャンク読み込み最大 3 個と保存最大 3 個、パケットエンコードは合計で最大 3 個（小さなバッチ用に 1 個、大きなバッチ用に最大 2 個。1〜2 CPU の制限では 1 個を共用）を使います。起動時に選んだ数をログに出します：

```
4 個のプロセッサに合わせたスレッド数：ディメンションごとにワールド生成 3、チャンク読み込み最大 3、保存最大 3。パケットエンコード最大 3、並列処理 4
```

CPU 制限があるときは、コンテナがその制限に近づくと生成ワーカーが待ち、プレイヤーが新しい地形に進む間もティックに使える CPU が多く残ります。処理が追いついているサーバーでは、新しい地形の生成速度は変わりません。追いつかないサーバーでは遅くなります。4 CPU にプレイヤー 20 人、うち 12 人が飛行という条件では、生成された新しい地形が約 4 分の 1 減り、サーバーは毎秒 13 ティックではなく約 17 ティックで動きました。制限がなければ待つことはありません。スレッドプールの大きさと違い、サーバーの稼働中に変えた制限にも従います。

新しい地形を優先するには、`calcite.properties` で `leave-cpu-for-ticks=false` を設定するか、`CALCITE_PROPERTY_LEAVE_CPU_FOR_TICKS=false` を指定します。

`chunk-workers` は引き続き生成ワーカー数を決め、チャンクの読み込みと保存のスレッドも最大 10 までそれに従います。以前のビルドはホストのプロセッサー数からプールの大きさを決めていて、この行を出しません。その場合は `chunk-workers` を CPU 制限より 1 少ない値にしてください。4 CPU なら `CALCITE_PROPERTY_CHUNK_WORKERS=3`、パネルでは `calcite.properties` に `chunk-workers=3` です。

プロセッサーが 3 つ以上あれば、プレイヤー同士が離れている場所の自然スポーン、ランダムティック、雨と雪も複数のスレッドで処理し、ログに `parallel-regions（リージョンの並列処理）：オン` と出します。自分で決めるには、`parallel-regions` または `CALCITE_PROPERTY_PARALLEL_REGIONS` を `true` か `false` にしてください。

### 独自のイメージ {#your-own-image}

これらのイメージは Debian 12（glibc 2.36）ベースです。別のベースイメージで動かす場合、リリースの tarball には glibc 2.34 以降、libcurl、CA 証明書が必要です。[はじめに](start.md#docker)にそれらをインストールする `Dockerfile` があります。
