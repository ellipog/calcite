---
title: Docker とホスティングパネル
description: Calcite の Docker イメージ、Docker Compose、Pterodactyl と Pelican の egg、およびその制限。
---

# Docker とホスティングパネル

## Docker {#docker}

イメージは `ghcr.io/ellipog/calcite` で、x86-64 と ARM64 に対応しています。

```sh
docker run -d -it --name calcite -p 25565:25565 -v calcite-data:/data -e EULA=true --stop-timeout 60 ghcr.io/ellipog/calcite:nightly
```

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
| `nightly-2026-12-13`、`nightly-2026-12-11.2` | 特定の Calcite リリース |
| `sha-<commit>` | Calcite の特定コミットのビルド。コミットの先頭 7 桁の 16 進数で指定します（例: `sha-5bd20d2`） |
| `26.3` | 古い Minecraft バージョン向けのメンテナンスブランチで公開された最新のビルドを指します |
| `26.3-2026-12-13` | メンテナンスブランチの特定のリリース |

`latest` タグはありません。プレイヤーがいるサーバーでは日付付きのタグを使ってください。まったく同じイメージが必要な場合は、`ghcr.io/ellipog/calcite@sha256:<digest>` のようにイメージのダイジェストで固定してください。ナイトリーは Calcite のテストを通過しただけのビルドなので、新しいものに移る前にワールドをバックアップしてください。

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
| `CALCITE_PROPERTY_HOT_RESTART=true` | `calcite.properties` の `hot-restart=true` |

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

パネルの管理画面でインポートし（Pterodactyl: Nests、Import Egg、Pelican: Eggs、Import）、その egg でサーバーを作成します。サーバーは `ghcr.io/ellipog/calcite-runtime:bookworm` で動き、インストール時に GitHub Releases から Calcite をダウンロードします。

| 変数 | 既定値 | 内容 |
| --- | --- | --- |
| `CALCITE_BUILD` | `latest` | `latest` は `main` の最新ナイトリーをインストールします。`nightly-2026-12-13` のようなリリースタグを指定すると、そのリリースをインストールします |

egg は起動のたびに `server.properties` の `server-ip` を `0.0.0.0` に、`server-port` と `query.port` をサーバーに割り当てられたポートに設定します。

更新するには、特定のリリースにしたい場合は `CALCITE_BUILD` を設定し、サーバーの設定から再インストールします。再インストールはサーバープログラムを置き換え、ワールドと設定ファイルはそのまま残します。再インストールが失敗した場合、サーバーは元の Calcite のまま残ります。

初回起動時に、パネルが EULA への同意を求めます。初回のインストールでは、`calcite.properties` がない場合に次の内容で書き込みます。

```properties
console-style=vanilla
heartbeat=false
profile-upload=false
auto-update=off
hot-restart=false
```

パネルのファイルマネージャーで変更できます。再インストールしても変更は残ります。

## 制限 {#limits}

### ホットリスタートと自動更新 {#hot-restart-and-auto-update}

イメージと egg では[ホットリスタート](../hosting.md#hot-restarts)と自動更新がオフになっています。バージョンはイメージのタグまたは `CALCITE_BUILD` で決まります。イメージ内の Calcite は `/opt/calcite` にあり root の所有なので、サーバーが置き換えることはできません。 イメージが `auto-update=off` と `hot-restart=false` を書き込むのは `calcite.properties` で設定されていない場合だけなので、そこで設定した値はそのまま残ります。

イメージの外でホットリスタートを再びオンにし、新しい `calcite` をアップロードした場合（パネルのファイルマネージャー、SFTP、ボリュームへのコピーなど）、ファイルの実行権限が失われてリスタートに失敗することがあります。アップロードのたびに `chmod +x calcite` を実行してください。

### CPU 制限 {#cpu-limits}

Calcite はスレッドプールの大きさを、使えるプロセッサー数から決めます。ホストのプロセッサー数ですが、コンテナの CPU 制限（`--cpus 4`、またはパネルの 400%）や CPU ピン留め（`--cpuset-cpus 0-3`）があればそれに従って少なくなります。整数でない制限は切り上げるので、`--cpus 2.5` は 3 です。制限は起動時に一度だけ読み込まれるため、稼働中のコンテナで CPU 制限を変えた場合はサーバーの再起動が必要です。4 CPU の制限では、生成ワーカー 3 個、ディメンションごとにチャンク読み込み最大 3 個と保存最大 3 個、パケットエンコードは合計で最大 3 個（小さなバッチ用に 1 個、大きなバッチ用に最大 2 個。1〜2 CPU の制限では 1 個を共用）を使います。起動時に選んだ数をログに出します：

```
4 個のプロセッサに合わせたスレッド数：ディメンションごとにワールド生成 3、チャンク読み込み最大 3、保存最大 3。パケットエンコード最大 3、並列処理 4
```

`chunk-workers` は引き続き生成ワーカー数を決め、チャンクの読み込みと保存のスレッドも最大 10 までそれに従います。以前のビルドはホストのプロセッサー数からプールの大きさを決めていて、この行を出しません。その場合は `chunk-workers` を CPU 制限より 1 少ない値にしてください。4 CPU なら `CALCITE_PROPERTY_CHUNK_WORKERS=3`、パネルでは `calcite.properties` に `chunk-workers=3` です。

### 独自のイメージ {#your-own-image}

これらのイメージは Debian 12（glibc 2.36）ベースです。別のベースイメージで動かす場合、リリースの tarball には glibc 2.34 以降、libcurl、CA 証明書が必要です。[はじめに](start.md#docker)にそれらをインストールする `Dockerfile` があります。
