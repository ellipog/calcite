---
title: ネイティブプラグインのパッケージ化
description: Calx のネイティブライブラリとマニフェストから .calcite アーカイブを作成し、検査してインストールする手順。
---

# ネイティブプラグインのパッケージ化

`plugins/` の外にある同じディレクトリに、Linux x86-64 向けにビルド済みの Calx プラグイン（`libhello.so`）と、対応する UTF-8 の `plugin.toml` を置きます。以下はこの例のマニフェストです。実際には自分のプラグインの ID、バージョン、API バージョン、依存関係、要求する権限をそのまま使ってください。

```toml
id = "hello"
version = "1.0.0"
api_version = "1.0"
```

## プラグインディレクトリのバージョン表記 {#plugin-directory-versions}

ディレクトリに公開する場合は、`plugin.toml` に `version = "v1.2.3"` ではなく `version = "1.2.3"` と記載します。マニフェストのパーサーはバージョンの比較時に先頭の `v` を無視しますが、ディレクトリのスキーマでは `approval.version` を数字で始める必要があります。

プラグイン ID、マニフェストのバージョン文字列（`+build` などの接尾辞を含む）、`.calcite` アーカイブの SHA-256 がすべて承認時の値と完全に一致する必要があります。マニフェストが `v1.2.3` なら、パッケージ化の前に修正してください。すでに承認済みの場合は、パッケージを作り直して再承認を受けてください。ディレクトリの登録情報だけから `v` を削除してはいけません。

## アーカイブの作成と検査 {#create-and-inspect-the-archive}

Info-ZIP の `zip` と `unzip` を使って次のコマンドを実行します。既存の ZIP を更新すると古いバイナリが残ることがあるため、毎回 `package/` を新規作成します。`mkdir` が失敗した場合は作業を止め、別の新しいディレクトリを使ってください。

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
(cd package && zip hello.calcite plugin.toml native/linux-x64.so) &&
unzip -t package/hello.calcite &&
unzip -Z1 package/hello.calcite &&
unzip -p package/hello.calcite plugin.toml
```

整合性チェックに合格し、表示されたマニフェストが元の内容と一致することを確認します。一覧には `package/` が先頭に付かず、次の 2 つのパスだけが表示されます。

```text
plugin.toml
native/linux-x64.so
```

## 対象プラットフォームの選択 {#choose-the-target}

Calcite はサーバーの OS と CPU に対応するパスを完全一致で探します。複数の環境に対応するには、それぞれの環境向けにビルドしたライブラリを該当するパスにコピーし、`zip` コマンドに各ファイルを列挙します。ファイル名を変えても対象環境は変わりません。

| OS | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## インストールと信頼設定の確認 {#install-and-check-trust}

サーバーを停止し、`package/hello.calcite` だけをサーバーディレクトリ内の `plugins/hello.calcite` にコピーします。展開は不要です。重複検出を避けるため、同じ ID の単体ライブラリ、ソースディレクトリ、古いパッケージは `plugins/` の外に置きます。

ビルド済みライブラリの読み込みが拒否されたら、[calcite.properties](../guide/configuration.md) でマニフェストの ID を確認します。ソースからのコンパイルが有効な場合、`trusted-source-plugins` は `--safe-only` によるローカルビルドを許可します。`--dev` を使っても、ビルド済みライブラリの読み込みは許可されません。

ライブラリを開いた時点でネイティブコードが実行されることがあります。`trusted-plugins` は要求された権限をすべて付与し、特定のファイルではなく ID を信頼します。バイナリを信頼できる場合に限り、カンマ区切りのリストに ID を追加します（空の場合は `trusted-plugins=hello`）。差し替えるたびに新しいファイルを検証してから再起動し、起動ログで `hello` がネイティブランタイムで読み込まれたことを確認します。
