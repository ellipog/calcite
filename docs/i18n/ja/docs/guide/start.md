---
title: はじめに
description: ナイトリーまたは安定版のインストール、ソースからのビルド、起動、Minecraft からの参加手順。
---

# はじめに

[ナイトリーまたは安定版](#nightlies-and-stable-releases)をインストールするか、ソースからビルドして利用できます。Calx をインストールすれば、ビルドはコマンド 1 つです。

## コマンド 1 つでインストール {#install-it-with-one-command}

Windows では、スタートメニューから PowerShell を開いて次を貼り付けます。

```powershell
irm https://calcitemc.com/install.ps1 | iex
```

Linux では、ターミナルで次を実行します。

```sh
curl -fsSL https://calcitemc.com/install.sh | sh
```

これで最新のナイトリーが入ります。最新の安定版を使うには、Windows では `-Release`、Linux では `--release` を付けます。

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Release
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --release
```

最新の機能よりも、しばらく修正だけを重ねてきたビルドを使いたい場合は、安定版が向いています。あとから切り替える方法は[ナイトリーと安定版](#nightlies-and-stable-releases)を参照してください。

インストーラーは、お使いのプロセッサ向けのビルドをダウンロードして SHA-256 を検証し、インストール先のフォルダー、ナイトリーと安定版のどちらを使うか、サーバー名、あなたの Minecraft 名、参加を許可する相手、Minecraft の EULA に同意するかを質問します。Enter を押すと提案された値をそのまま使います。さらに設定を変更する場合は、ゲームモード、難易度、ワールドタイプ、シード値、最大人数、描画距離、ポートも選べます。ポート 25565 が別のサーバーに使われている場合は、次の空きポートを提案します。最後に参加用のアドレスが表示され、サーバーを起動できなかった場合はその理由が表示されます。サーバーのウィンドウ下部のバーは [`console-dashboard`](console.md#the-dashboard) で設定します。ほかの人が接続する方法は[フレンドと遊ぶマイクラサーバーの立て方](friends.md)を参照してください。質問は英語で表示されます。

- Windows では、ユーザーフォルダ内の `calcite` にサーバーが置かれ、デスクトップとスタートメニューにショートカットが作られます。管理者権限は不要です。
- Linux では `~/calcite` に置かれ、systemd でバックグラウンド動作させたり、マシンと同時に起動させたりできます。`~/calcite/manage` で起動と停止、ログの表示、コンソールコマンドの実行ができます。root で実行した場合は、専用ユーザー `calcite` とシステムサービスが作られ、ファイルは `/opt/calcite` に置かれます。コマンドは `sudo /usr/local/bin/calcite` です。

プログラムを更新するには、同じコマンドをもう一度実行します。Windows では先にサーバーを停止してください。ワールド、設定、プレイヤーリスト、プラグインが置き換えられることはありません。サーバーのコンソールで `update` と入力しても更新できます。自動更新を有効にすると、同じ Minecraft バージョン向けの新しいビルドが、誰も接続していないときに適用されます。プラグインやデータパックが動かなくなる可能性があるため、新しい Minecraft バージョンへ自動で移行することはありません。移行するには `upgrade` を使います（[アップデートとアップグレード](configuration.md#updates-and-upgrades)）。

質問なしで設定する場合や、`server.properties` の任意の項目を指定する場合は、オプションを渡します。`-AcceptEula` と `--accept-eula` は、[Minecraft の EULA](https://aka.ms/MinecraftEULA) に同意することを意味します。一覧は、Linux では `--help`、Windows では[スクリプト](https://calcitemc.com/install.ps1)の先頭にあります。

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Yes -AcceptEula -Dir D:\server -Set max-players=8,gamemode=creative
```

```sh
curl -fsSL https://calcitemc.com/install.sh | sh -s -- --yes --accept-eula --dir ~/server --set max-players=8 --set gamemode=creative
```

アンインストールするには、Linux では `~/calcite/manage uninstall` を、root でインストールした場合は `sudo /usr/local/bin/calcite uninstall` を実行します。Windows ではサーバーを停止してから、サーバーのフォルダにある `uninstall.cmd` を開くか、次を実行します。別のフォルダを選んだ場合は `-Dir` でそのフォルダを指定します。

```powershell
& ([scriptblock]::Create((irm https://calcitemc.com/install.ps1))) -Uninstall
```

どちらもその後、ワールド、設定、プラグインも削除するかを質問します。`delete` と入力しない限り削除されません。

## ナイトリーと安定版 {#nightlies-and-stable-releases}

- **ナイトリー**は、テストを通過した `main` の最新コミットから毎晩ビルドされるため、最新の機能と修正が入っています。`nightly-2026-12-24` のように日付が名前になり、30 日間保管されます。
- **安定版**には、Calcite 1.0.0 のようなバージョンがあります。1.0.1 のように最初の 2 つの数字が同じバージョンでは、修正だけが加わります。

新しい安定版は土曜日に公開されます。1 週間前に `main` から分岐し、その週は修正だけを取り込みます。1.0.1 のようなバージョンがその間に出るのは、クラッシュ、データの消失、セキュリティホールがあったときだけで、対象は最新の安定版だけです。

Minecraft の新しいバージョンには、まずナイトリーが、たいてい数時間以内に出ます。安定版はその数日後で、曜日は決まっていません。Calcite が新しいバージョンと一致し、古いワールドが問題なくアップグレードでき、ナイトリーが 2、3 日のあいだクラッシュもワールドの消失もなく使われてから公開されます。古い Minecraft バージョン向けの最後の安定版は引き続きダウンロードできますが、更新はされません。

`update` と自動更新は、ナイトリーのサーバーには新しいナイトリーを、安定版のサーバーには新しい安定版をインストールします。ナイトリーから安定版に移るには、ワールドをバックアップしてから、コンソールで、またはゲーム内でレベル 4 のオペレーターとして次のように入力します。

```text
update channel release
update
```

`update channel nightly` でナイトリーに戻り、`update channel` でサーバーがどちらに従っているかを確認できます。切り替えだけでは何もインストールされません。インストールは `update` が行います。対応する設定は `calcite.properties` の `update-channel` です（[アップデートとアップグレード](configuration.md#updates-and-upgrades)）。

- 1.0 より前のナイトリーは、まだ安定版に対応していません。先に `update` と入力して、新しいナイトリーにしてください。
- ナイトリーには、まだどの安定版にも入っていない変更が含まれていることがよくあります。その場合、`update` はそのことを表示して何もインストールしません。サーバーは、それらの変更がすべて入った最初の安定版が出たときに更新されます。
- `update --force` を使うと、それでも最新の安定版をインストールします。そのビルドはナイトリーより古いため、ナイトリーが保存した内容をすべて読み込めるとは限りません。前回より古いビルドでワールドを開くと、サーバーが警告を出します。

特定のビルドを選ぶには、`update 1.0.0` や `update nightly-2026-12-24` を使います。インストーラーでは `--build 1.0.0` と `-Build 1.0.0` です。Docker とホスティングパネルでは、[タグ](docker.md#tags)と[変数](docker.md#pterodactyl-and-pelican)で選びます。

## ナイトリービルドをダウンロード {#download-a-nightly}

毎晩、テストを通過した `main` の最新コミットが Windows、Linux、macOS（x86-64 および ARM64）向けに日付付きプレリリース（`nightly-YYYY-MM-DD`、30 日間保持）と自動変更履歴付きでビルドされます。[calcitemc.com/download](https://calcitemc.com/download) に最近のナイトリーと安定版があり、[GitHub Releases](https://github.com/ellipog/calcite/releases) で各ビルドのコミット、変更履歴、チェックサムを確認できます。最新ナイトリーの固定 URL は毎日同じです。

- [Windows (x86-64)](https://calcitemc.com/download/archive/calcite-windows-x64.zip)
- [Windows (ARM64)](https://calcitemc.com/download/archive/calcite-windows-arm64.zip)
- [Linux (x86-64)](https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz)
- [Linux (ARM64)](https://calcitemc.com/download/archive/calcite-linux-arm64.tar.gz)
- [macOS (Apple Silicon)](https://calcitemc.com/download/archive/calcite-macos-arm64.tar.gz)

最新の安定版は `release/` の下にあります（例: <https://calcitemc.com/download/archive/release/calcite-linux-x64.tar.gz>）。特定のビルドは、そのタグの下にあります（例: <https://calcitemc.com/download/archive/v1.0.0/calcite-linux-x64.tar.gz>）。ファイル名は同じです。

上記の x86-64 ビルドには AVX2 対応のプロセッサー（x86-64-v3：2013 年以降の Intel Haswell、2015 年以降の AMD Excavator、およびそれより新しいもの）が必要です。それより古いプロセッサー（Ivy Bridge 世代のノート PC など）では、不正な命令（illegal instruction）ですぐに停止します。その場合は Legacy x86-64-v2 ビルドを使ってください。

- [Windows (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-windows-x64-v2.zip)
- [Linux (x86-64, Legacy)](https://calcitemc.com/download/archive/calcite-linux-x64-v2.tar.gz)

Linux では、AVX2 のないプロセッサーで `grep -c avx2 /proc/cpuinfo` が `0` を出力します。Legacy のサーバーの `update` と `upgrade` は Legacy ビルドだけをインストールします。

新しいビルドでワールドを開く前に、バックアップを取ってください。各アーカイブを展開すると `calcite` フォルダができ、サーバー本体、WASM プラグインの実行に使う Wasmtime ライブラリ（`libwasmtime.so`、`wasmtime.dll`、`libwasmtime.dylib` のいずれか）、`LICENSE`、`NOTICE`、`THIRD_PARTY.txt`、短い readme が入っています。Windows ではさらに `start.cmd` も入っています。Wasmtime ライブラリはサーバー本体と同じ場所に置いたままにしてください。26.3 のビルドは WASM プラグインを実行できず、このライブラリは付属しません。そのフォルダでサーバーを起動するか、サーバーのファイルを置きたいフォルダにコピーして、[起動する](#start-it)へ進んでください。

ダウンロードページでは[事前にサーバーをセットアップ](/ja/download#setup)することもできます。フレンドとのサバイバルやフラットなクリエイティブワールドなどのプリセットを選び、好みに合わせて設定を変更して参加を許可するプレイヤーを指定すると、`server.properties`、`whitelist.json`、`ops.json`、`calcite.properties`、`server-icon.png` を同梱し、サーバー名のフォルダに展開されるアーカイブを作成できます。アーカイブはブラウザ内で生成されます。

Linux でビルドを実行するには以下が必要です。

- リリースノートに記載されたバージョン以上の glibc
- libcurl（`libcurl.so.4`）とシステムの CA 証明書。Calcite は libcurl 経由で HTTPS リクエストを行います（初回起動時のバニラデータのダウンロードや、オンラインモード時の Mojang セッションサーバーへの接続）。これがないと初回起動時に「there's no HTTP client on this system for the request; on Linux, install libcurl」というエラーで失敗します。

| システム | インストールコマンド |
| --- | --- |
| Ubuntu 24.04 以降、Debian 13 | `apt install libcurl4t64 ca-certificates` |
| Ubuntu 22.04、Debian 12 | `apt install libcurl4 ca-certificates` |
| Fedora、RHEL、Rocky、Alma | `dnf install libcurl ca-certificates` |
| Arch | `pacman -S curl ca-certificates` |

デスクトップ環境や多くのサーバーイメージには最初から両方入っています。`ubuntu` や `debian` などの最小コンテナイメージには入っていないため、[Docker](#docker) を参照してください。

macOS（Apple Silicon）ではビルドはアドホック署名されています。ブラウザでアーカイブをダウンロードした場合は、起動前に検疫属性を削除してください。

```sh
xattr -dr com.apple.quarantine calcite
```

## ビルドに必要なもの {#what-you-need-to-build-it}

- Windows または Linux（x86-64 または ARM64）、あるいは Apple Silicon 搭載の macOS
- [Calx](https://calxlang.com) と LLVM 18 以降の clang・lld（Calx インストーラーに同梱されています。macOS では Apple の Command Line Tools も使用します）。入手方法は [Calx のインストール](https://calxlang.com/guide/install/) を参照してください。
- Git
- 接続用の Minecraft: Java Edition

## Calx をインストール {#install-calx}

Windows（PowerShell）の場合：

```powershell
irm https://calxlang.com/install.ps1 | iex
```

Linux または macOS の場合：

```sh
curl -fsSL https://calxlang.com/install.sh | sh
```

## Calcite をビルド {#build-calcite}

```sh
git clone https://github.com/ellipog/calcite
cd calcite
calx build --release src/calcite.calx -o server/calcite
```

Windows では出力先を `server/calcite.exe` にしてください。実行には必ずリリースビルドを使ってください。デバッグビルドは何倍も遅くなります。

ビルドの内容を確認するには、clang とリンカーのコマンドを表示する `--verbose` や、各ステップの所要時間を表示する `--timings` を付けてください。

## 起動する {#start-it}

Calcite はバニラと同様に、起動されたフォルダ内でファイルの読み書きを行います。

```sh
cd server
./calcite
```

Windows では、`calcite.exe` を直接実行せず、アーカイブに含まれる `.\start.cmd` を実行してください。更新が中断されたときに実行ファイルを復元できるよう、両方のファイルを同じフォルダに置いてください。サービスやパネルが実行ファイルを必要とする場合は、`cmd.exe /c` でスクリプトを実行します。既存の環境では、新しい Windows アーカイブからスクリプトをコピーしてください。サーバー内のアップデーターはスクリプトをインストールしません。

新しいサーバーでは、`start.cmd` がまず EULA を含むインストーラーと同じ質問をし、その後サーバーを起動します。引数を付けた場合や、サービスやパネルのようにキーボードがない場合は何も質問しません。ダブルクリックで開いた場合は、サーバーの停止後も 1 分間ウィンドウが残るので、停止した理由を確認できます。

それ以外の方法で起動した場合、初回はバニラと同様に、バニラの全設定をバニラのデフォルト値（`white-list` だけは無効）で書き込んだ `server.properties` と `eula.txt` を生成して終了します。[Minecraft の EULA](https://aka.ms/MinecraftEULA) に同意する場合は `eula.txt` に `eula=true` を設定して再度起動してください。その後、以下を行います。

- Calcite 独自の設定を記した `calcite.properties` を生成する（[設定](configuration.md)）
- Minecraft のクライアント jar からバニラデータを読み込む（Mojang のランチャー、Prism Launcher、Modrinth App でインストール済みのゲームがあればそこから読み込み、なければ jar 内の該当する 5.6 MB のみを Mojang からダウンロードし、固定ハッシュを検証した上で `cache/` に保存します）
- 空の `banned-players.json`、`banned-ips.json`、`ops.json`、`whitelist.json` を生成する
- `level-seed` と `level-type` に基づき、`world/`（または `level-name` で指定されたフォルダ）にワールドを作成する

準備が完了すると、端末では以下のようにカードが表示されます（2 回目以降の起動例）。

```text
   calcite   Minecraft 26.4.1 · 起動時間 4.8 ms

  ›  アドレス    localhost:25565
  ›  アカウント  Mojang で認証
  ›  ワールド    Default、描画距離 10 チャンク、シミュレーション距離 10 チャンク
  ›  プレイヤー  最大 20 人
```

ファイルやパイプへの出力（ホスティングパネルがサーバーを実行する形態）では、代わりにバニラと完全に同じ行が出力されます（[コンソール](console.md)）。初回起動時には起動キャッシュ `cache/boot.bin` を作成するため、追加で約 0.1 秒（ダウンロードを含む場合は約 0.5 秒）かかります。2 回目以降はこれを読み込み、起動から 0.1 秒以内に待ち受けを開始します。

## プレイヤーの参加を許可する {#let-players-in}

ホワイトリストはデフォルトで無効（`white-list=false`）のため、すぐに誰でも参加できます。特定のプレイヤーのみに制限するには、以下のいずれかを行ってください。

- サーバーコンソールで `whitelist on` と `whitelist add <プレイヤー名>` を実行する（OP 権限を付与するには `op <プレイヤー名>`）
- [ダウンロードページのセットアップ](/ja/download#setup)でプレイヤーを指定する（各プレイヤー名を Mojang に問い合わせて `whitelist.json` を生成し、OP 指定したプレイヤーには `ops.json` も生成します）
- `server.properties` で `white-list=true` を設定し、バニラと同じ形式で `whitelist.json` に各プレイヤーを追加する

  ```json
  [{ "uuid": "069a79f4-44e9-4726-a5be-fca90e38aaf5", "name": "Notch" }]
  ```

コンソールコマンドは即座にリストへ保存されます。`whitelist.json` を手動で編集した場合は `whitelist reload` を実行するかサーバーを再起動してください。OP は同様に `level` を指定して `ops.json` に記載します。`pregen` にはレベル 4 またはコンソールからの実行が必要です。

家庭内のほかのコンピューターやインターネット越しのフレンドについては、[フレンドと遊ぶマイクラサーバーの立て方](friends.md)を参照してください。

## 参加する {#join}

Minecraft で「マルチプレイ」→「サーバーを追加」を開き、`localhost`（別マシンからの場合はそのマシンのアドレス）を入力します。`server-port` を変更していない限り、Calcite は 25565 番ポートで待ち受けます。

サーバーを停止するにはコンソールで `stop` と入力するか、Ctrl+C を押します。`docker stop`、`systemctl stop`、`kill` が送る SIGTERM、ならびに SIGINT・SIGHUP でも同様に停止します。ワールドとプレイヤーを保存してから終了コード 0 で終了します。停止処理中に追加のシグナルを受け取っても無視されるため、保存は必ず完了します。

## Docker {#docker}

Calcite には公式イメージ `ghcr.io/ellipog/calcite` と、Pterodactyl・Pelican 用の egg があります。[Docker で Minecraft サーバーを動かす](docker.md)と[Pterodactyl と Pelican の egg](pterodactyl.md)を参照してください。別のベースイメージで自分でビルドする場合は次のとおりです。

最小イメージには libcurl と CA 証明書を追加する必要があります。以下の `Dockerfile` は `/data` にファイルを置いて最新のナイトリーを実行し（ファイル名の前に `release/` を付けると最新の安定版になります）、Docker の `TARGETARCH` に応じて `calcite-linux-x64.tar.gz` または `calcite-linux-arm64.tar.gz` を選ぶため、同じファイルで x86-64 と ARM64 の両方をビルドできます。

```dockerfile
FROM ubuntu:26.04
ARG TARGETARCH
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl libcurl4t64 \
 && rm -rf /var/lib/apt/lists/* \
 && arch=$([ "$TARGETARCH" = "arm64" ] && echo arm64 || echo x64) \
 && curl -fsSL "https://calcitemc.com/download/archive/calcite-linux-$arch.tar.gz" \
    | tar -xz -C /opt
WORKDIR /data
EXPOSE 25565
CMD ["/opt/calcite/calcite"]
```

```sh
docker build -t calcite .
docker run -d --name calcite -p 25565:25565 -v "$PWD/data:/data" --stop-timeout 60 calcite
```

初回起動時は他の環境と同様に EULA で停止します。`data/eula.txt` に `eula=true` を設定してからコンテナを再度起動してください。`docker stop` は SIGTERM を送り、デフォルトでは 10 秒待ってからサーバーを強制終了します。大きなワールドでは保存にそれ以上かかることがあるため、`--stop-timeout` で 1 分の猶予を与えています。

## 次のステップ {#next}

- [設定](configuration.md)：変更できる項目と設定方法
- [チャンクを事前生成する方法](../pregen.md)：プレイヤーが訪れる前にワールドのチャンクを生成しておく
- [プロキシの背後での運用](proxies.md)：Velocity の背後で実行する
- [バニラや Paper からの移行](vanilla.md)：すでにあるワールドを移す
- [Docker で Minecraft サーバーを動かす](docker.md)：イメージ、Docker Compose、設定
- [Pterodactyl と Pelican の egg](pterodactyl.md)：ホスティングパネルで動かす
