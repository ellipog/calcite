---
title: Pterodactyl と Pelican の egg
description: Pterodactyl や Pelican のパネルで、Calcite の Minecraft サーバーを立てる方法です。egg のインポート、サーバーの作成、バージョンの選択、更新を説明します。
---

# Pterodactyl と Pelican の egg

Calcite の egg を使うと、Pterodactyl や Pelican のパネルでサーバーのインストール、起動、停止、コンソールの表示ができます。動作しているノードのあるパネルと、その管理者アカウントが必要です。ホスティング会社がパネルを運営している場合は、egg のインポートを依頼してください。

この手順は、Pterodactyl 1.15.3 と 2.0.0、Pelican 1.0.1 で試しました。

## 1. egg をインポートする {#1-import-the-egg}

| パネル | Egg | 管理画面での場所 |
| --- | --- | --- |
| Pterodactyl 2 | [Pterodactyl の egg](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Eggs → Import egg |
| Pterodactyl 1 | [Pterodactyl の egg](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Nests → Import Egg。Minecraft などの nest を選びます |
| Pelican | [Pelican の egg](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json) | Eggs → Import → URL |

Pterodactyl では、egg をファイルとして保存し、そのファイルを選びます。Pelican では、egg のアドレスを貼り付けます。

## 2. サーバーを作成する {#2-create-the-server}

1. 管理画面でサーバーを作成します。所有者、ノード、ポート（パネルでの名前は allocation）を選びます。
2. Calcite の egg を選びます。
3. **Calcite build** に、最新の安定版なら `release` と入力します。最新のナイトリーなら `latest` のままにします。違いは[ナイトリーと安定版](start.md#nightlies-and-stable-releases)で説明しています。
4. メモリ、ディスク、CPU の上限を設定します。CPU の 100% は 1 スレッドで、Pterodactyl では 0 が無制限です。
5. サーバーを作成します。パネルが Calcite をダウンロードしてインストールします。

## 3. 起動する {#3-start-it}

1. サーバーを開き、Start を押します。
2. 初回は Minecraft の EULA が表示されます。同意する場合は I Accept を押すと、サーバーが起動します。
3. コンソールに `Done` と表示されたら、Minecraft からノードのアドレスとサーバーのポートで参加します。例: `203.0.113.5:25565`
4. ゲーム内でコマンドを使うには、パネルのコンソールに `op` と自分のプレイヤー名を入力します。

Stop ボタンはワールドを保存してサーバーを止めます。コンソールで `restart` を実行すると、[プレイヤーが接続したまま](../hosting.md#hot-restarts)再起動します。

## 更新する {#update-it}

1. サーバーのバックアップを取り、停止します。
2. 別のビルドに変えるには、Startup で **Calcite build** を設定します。
3. Settings でサーバーを再インストールします。
4. 起動します。

再インストールするとプログラムが置き換わり、ワールド、設定、プラグインは残ります。

## 設定を変える {#change-the-settings}

Files で `server.properties` と `calcite.properties` を変更し、サーバーを再起動します。設定の一覧は[設定](configuration.md)にあります。ポートはパネルで決まり、egg が起動のたびに `server.properties` へ書き込みます。

egg のすべての変数、新しいビルドへのホットリスタート、自動更新については [Docker](docker.md#pterodactyl-and-pelican) を参照してください。
