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

## ディレクトリの掲載情報 {#directory-listing}

ディレクトリに公開するリリースには、`plugin.toml` の `[directory]` テーブルも必要です。ローダーはこのテーブルを読みません。ディレクトリはリリースの公開エントリを、このテーブルとアーカイブの残りの内容だけから作成し、アップロードと一緒に送られた情報は使いません。クリエイターとして、あなたの GitHub のアカウント ID とユーザー名、ストアのプロフィールの名前が追加されます。エントリには公開時の名前が残ります。名前を変えた場合、新しい名前が入るのはそれ以降のリリースだけです。新しいユーザー名は、ストアにもう一度サインインするまで使われません。

```toml
[directory]
summary = "Set homes and go back to them"
category = "utility"
tags = ["homes", "teleport"]
homepage = "https://example.org/homes"
source = "https://example.org/homes/src"
issues = "https://example.org/homes/issues"
license = "MIT"
notes = "Homes can have names."
description_file = "assets/description.md"
commands = ["/home set <name>", "/home <name>"]
trailer = "https://example.org/homes/trailer"

[[directory.compatibility]]
mc_version = "26.4.1"
protocol = 779
calcite_version = "0.1.0"
players = "no_client_install"
```

- `summary`（必須）: 256 文字以内のテキスト。
- `category`（必須）: `admin`、`chat`、`economy`、`gameplay`、`library`、`minigames`、`protection`、`utility`、`world`、`other` のいずれか。
- `tags`: 最大 5 個。それぞれ `a` から `z`、`0` から `9`、`-` の 1 から 24 文字で、重複は不可。
- `homepage`、`source`、`issues`: 256 バイト以内の `https://` リンク。`example.org` のようなドメイン名を指し、パスは任意で、ポート、ユーザー、クエリ、フラグメントは含められません。
- `license`: リリースのライセンス。256 バイト以内の SPDX ライセンス式で、`MIT` や `Apache-2.0 OR MIT` のように書きます。Mod の移植版の上流のライセンスは引き続き `license_or_permission` に書きます。
- `notes`: このリリースの変更点。2000 文字以内で、複数行にできます。
- `description_file`: アーカイブの `assets/` ディレクトリにある Markdown ファイル（`assets/description.md` など）で、ディレクトリのページでプラグインを説明します。UTF-8 で 20000 文字以内、タブと改行を除いてほかのテキストと同じ文字の規則に従います。ディレクトリはアップロード時にこれを確認してエントリの横に表示しますが、署名されたエントリには含まれません。
- `translations_file`: `assets/translations.json` など、`assets/` に置く任意の UTF-8 JSON ファイルです。Studio から掲載情報のテーブルと一緒に書き出せます。`en`、`zh`、`ja`、`es`、`pt`、`nb`、`sv`、`de`、`pl` をキーにします（例: `{"es":{"summary":"Guarda tus hogares"}}`）。言語ごとに `name`、`summary`、Markdown の `description` を個別に上書きできます。ある言語で省略した項目には、既定の文章が読者の言語で書かれていればそれが使われます。そうでなければ `en` の英語が使われ、`en` もなければ既定の文章が使われます。パソコン版の Chrome や Edge など、翻訳機能を内蔵したブラウザーは、読者の言語で書かれていない概要、説明、リリースノートを翻訳できます。自分で用意した翻訳が常に優先されます。ディレクトリはバンドルと一緒に翻訳を検証、審査し、署名付きエントリとは別に公開します。
- `commands`: ディレクトリのページに載せる、プラグインのコマンドの使い方です。16 個まで、重複なし、それぞれ 128 文字以内で、`/` とコマンド名で始まります（`/home set <name>` など）。
- `trailer`: プラグインの動画があるページへの `https://` リンクで、パスが必要です。規則は `homepage` と同じです。ディレクトリのページはこれにリンクし、再生はしません。説明と同じく、`commands` と `trailer` は署名されたエントリには含まれません。
- `[[directory.compatibility]]`（1 行以上）: リリースが対応する Minecraft のバージョンとプロトコル、および動作する Calcite のバージョン。`plugin.toml` で `mc_version` や `protocol` を指定している場合、すべての行がそれに一致する必要があります。`players` は `no_client_install` か、プレイヤーが導入する Mod を示す `[directory.compatibility.players]` テーブルです。このテーブルには `mod`、`mod_version`、`loader`、`loader_version` と、Mod 名とバージョンを並べた省略可能な `dependencies` テーブルを書きます。エントリの各行には `[dependencies]` の必須依存関係が入ります。

Mod の移植版は、`upstream`、`project_page`（パスを持つ `https://` のページで、`.jar` や `.zip` のダウンロードは不可）、`authors`、`maintainers`、`license_or_permission` を含む `[directory.port]` テーブルを追加し、すべての行に `players` を書きます。

テーブル内のテキストとマニフェストの `name` には、制御文字、不可視文字、文字の向きを変える文字を含められません。テーブルには公開者、移植版のステータス、提出経路、バッジ、メディアは書きません。公開者はリリースをアップロードしたアカウントから決まり、それ以外はディレクトリが設定します。

## アーカイブの作成と検査 {#create-and-inspect-the-archive}

新しく作成した `package/` に、アーカイブ内と同じ構成でファイルを配置し、Calcite バイナリの `--pack-plugin` オプションでパッケージ化します。このオプションはディレクトリの隣に `package.calcite` を書き出して終了します。`mkdir` が失敗した場合は作業を止め、別の新しいディレクトリを使ってください。

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
path/to/calcite --pack-plugin package &&
unzip -Z1 package.calcite
```

一覧には `package/` が先頭に付かず、次の 2 つのパスだけが表示されます。

```text
plugin.toml
native/linux-x64.so
```

## 対象プラットフォームの選択 {#choose-the-target}

Calcite はサーバーの OS と CPU に対応するパスを完全一致で探します。複数の環境に対応するには、パッケージ化の前に、それぞれの環境向けにビルドしたライブラリを `package/native/` 内の該当するパスにコピーします。ファイル名を変えても対象環境は変わりません。

| OS | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## 受け付ける形式と名前 {#accepted-form-and-names}

`--pack-plugin` は `plugin.toml`、`plugin.wasm`、`pack.mcmeta`、`native/`、`src/`、`data/`、`assets/` の各ディレクトリをパッケージ化します。`.gitkeep`、`.DS_Store`、`.git/` など、名前が `.` で始まるものは除外します。除外対象でないリンクなどの特殊ファイル、`native/` 直下の `.so`、`.dll`、`.dylib` 以外の `native/` 内のファイル、UTF-8 ではない `plugin.toml` があると、そこで止まります。パッケージ化が終わるまでディレクトリを変更しないでください。途中でファイルがリンクに置き換えられると、リンク先のファイルがパッケージに入ることがあります。

Calcite は、すべてのパスが次の規則に従うパッケージだけを読み込みます。

- `/` で区切られた各部分は ASCII の英字、数字、`.`、`_`、`-` だけで構成され、`.` で始まったり終わったりしません。
- どの部分も Windows のデバイス名（`CON`、`PRN`、`AUX`、`NUL`、`COM0`〜`COM9`、`LPT0`〜`LPT9`）ではありません。拡張子の有無は問いません。
- 各部分は 100 バイト以下、パス全体は 200 バイト以下です。
- 大文字と小文字の違いだけで異なるパスやディレクトリはなく、大文字と小文字を区別せずにディレクトリと同じ名前になるファイルもありません。

プラグインディレクトリは、`--pack-plugin` が書き出す形式のアーカイブだけを受け付けます。ほかの zip ツールで作成したアーカイブは、同じファイルを含んでいても拒否されます。また、ディレクトリでは `plugin.toml` の `version` は 128 バイト以下にする必要があります。ディレクトリが受け付けるのは、ファイル 8192 個まで、圧縮後と展開後のどちらも 128 MiB（134217728 バイト）まで、`plugin.toml` と `pack.mcmeta` はそれぞれ 16 KiB（16384 バイト）までです。`--pack-plugin` はファイル 65534 個まで、1 ファイル 128 MiB（134217728 バイト）まで、`plugin.toml` と `pack.mcmeta` はそれぞれ 1 MiB（1048576 バイト）まで、圧縮後と展開後のどちらも 512 MiB までパッケージ化し、パッケージが超えているディレクトリの上限ごとに警告を表示します。

## インストールと信頼設定の確認 {#install-and-check-trust}

ストアのプラグインは `/plugin install` でインストールします（[プラグインのインストール](../guide/installing-plugins.md)）。自分のパッケージを試すには、サーバーを停止し、`package.calcite` だけをサーバーディレクトリ内の `plugins/hello.calcite` にコピーします。展開は不要です。重複検出を避けるため、同じ ID の単体ライブラリ、ソースディレクトリ、古いパッケージは `plugins/` の外に置きます。

サーバーを起動します。デフォルトでは、信頼リストにないバンドルは、`plugin.wasm` があればそれを、なければネイティブライブラリを実行します。`require-trusted-plugins=true` の場合は、マニフェスト ID を `trusted-plugins` に追加してネイティブライブラリを許可するか、`wasm-plugins` で WASM ビルドを選びます。`trusted-source-plugins` が許可するのは、ローカルでの `--safe-only` のソースビルドだけです。[calcite.properties](../guide/configuration.md#plugins) を参照してください。

ネイティブコードはサンドボックスなしで動き、ライブラリを開いた時点で実行されることがあります。デフォルトでは、`ore_settings`、`pause_hold`、`recovery_read`、`recovery_history`、`recovery_write`、`recovery_compensate` と `plugins/capabilities.toml` の `deny` に指定した権限を除き、プラグインが要求した権限が付与されます。`require-trusted-plugins=true` の場合、`trusted-plugins` は `session_op`、`action_audit`、`udp_listen`、`mine_from_origin`、`mining_observer`、`visibility_control`、`reserved_loot`、`broadcast_filter`、`ore_settings`、`pause_hold`、`recovery_read`、`recovery_history`、`recovery_write`、`recovery_compensate`、`mine_as_player` と `protect_mining` 以外の要求されたすべての権限を付与します。信頼するのは ID で、特定のファイルではありません。ネイティブバイナリは、差し替えるものも含めて、インストールする前に必ず検証してください。

## プレイヤーのランク {#player-ranks}

ネイティブと WASM のプラグインでは `player_join` またはグローバルの `tick_start` を使えます。成功した呼び出しの変更はティックの前に順番に反映されます。イベントまたは `server_players` からプレイヤーハンドルを取得します。各設定を解除できるのは最後に設定したプラグインだけです。

- `virtual` があれば、`player_set_prefix(player, "[Mod] ")` で署名付きチャットの送信者名とタブ一覧の名前に接頭辞を付け、頭上の名前の上に別のラベルを表示できます。署名対象の本文やチームのルールは変わりません。`""` で解除します。`player_set_suffix(player, " *")` は同じことを名前の後ろに行い、ラベルでは接頭辞の後に続きます。
- `world_write` で `team_create("blue")` と `team_format("blue", 9, "[B] ", "!")` を呼び、永続的なチームを作成、設定します。`player_set_team(player, "blue")` で所属を変更し、`""` で脱退します。`team_remove("blue")` はチームを削除します。色は 0 から 15、リセットは -1 です。
- `player_set_op_level` には `session_op` を要求します。`player_admin` だけでは使えません。`require-trusted-plugins=true` の場合、`ranks` という名前のプラグインには、さらに `plugins/capabilities.toml` の `[plugins.ranks]` に `grant = ["session_op"]` が必要です。`player_set_op_level(player, 0)` は管理者権限を一時停止します。レベル 1 から 4 は実際のコマンド権限を与え、永続的な変更を行うコマンドも実行できるようになります。`player_clear_op_level(player)`、切断、アンロードで `ops.json` の現在のレベルに戻ります。一時的なレベルは保存されません。

## MCP で公開する {#publish-through-mcp}

エージェントの接続、GitHub Actions からの公開、ストアの読み取りについては[プラグインストア API](store-api.md) を参照してください。

ディレクトリにサインインしてクリエイターキーを発行します。HTTP クライアントは `POST /mcp` に Bearer トークンを送ります。stdio を使う場合は `calx build src/directory/agent.calx -o build/directory-agent` でエージェントをビルドし、MCP の完全な URL、キーファイルの絶対パス、専用の信頼できるバンドルディレクトリの絶対パスを指定します。ループバック以外では HTTPS を使います。

`create_project` で非公開の下書きを作成し、編集やアップロードの前に `get_project` で現在のリビジョンを取得します。Base64 のアーカイブは `upload_release` で送ります。stdio の `upload_file` には `.calcite` のファイル名だけを指定します。MCP で送れるアーカイブは 50 MiB（52428800 バイト）までです。それより大きいものは Creator Studio からアップロードしてください。下書きはプラグイン ID を予約せず、署名済みの掲載情報も変更しません。

掲載名、概要、Markdown の説明、カテゴリ、タグ、リンク、翻訳（`en`、`zh`、`ja`、`es`、`pt`、`nb`、`sv`、`de`、`pl`）は `update_project` で編集します。リリースが承認されるまでは、`kind` を `plugin` と `port` の間で変えることもできます。`delete_project` は下書きを削除し、審査中の提出も取り下げます。リリースが承認された後は、下書きだけを削除します。`withdraw_release` は `sha256` で指定した審査中の提出を取り下げ、同じアーカイブをもう一度提出できます。下書きがなく、承認済みのリリースもない場合、その掲載内容は下書きとして残ります。Creator Studio では、リリースの横の**取り下げる**で同じことができ、リリースが承認されるまでは**プロジェクトを削除**も使えます。`take_out_of_store` は `sha256` で指定した公開済みリリースのストアでの公開をやめます。指定しない場合はプラグイン全体の公開をやめ、自分が提出した審査中のものも取り下げます。`confirm` を `true` にしない限り何も変更せず、対象のバージョン、それを必要とするプラグイン、その後ストアで提供されるバージョンを示します。Creator Studio では、リリースの横またはプロジェクト上部の**ストアでの公開をやめる**を使います。導入済みのサーバーでは引き続き使用できます。元には戻せず、同じバージョン番号を別のアーカイブに使うこともできませんが、後でより大きいバージョン番号で公開できます。リリースの種類とカテゴリはアーカイブから読み取られるため、変えた後は新しい `plugin.toml` を入れたアーカイブを提出してください。審査状況とフィードバックは `list_releases`、`get_release`、`list_events` で確認できます。リリースを承認・公開できるのはストア管理者だけです。

最初のリリースが承認されたら、`list_media` でメディアのダイジェストと審査状況を確認できます。`upload_media` でアイコン（`icon`）、ギャラリー画像（`gallery`）、動画（`trailer`）を送信するには、リダイレクトしない公開 HTTPS の `url` または `base64` 文字列を指定します。ギャラリー画像には `alt` が必要です。ストア管理者が認証したアカウントのリリースとメディアは、アップロード時に承認・公開されます。PNG で送ったピクセルアートは整数倍で拡大されるため、くっきり表示されます。メディアも審査対象で、新しいアイコンや動画は承認後に既存のものと入れ替わります。ギャラリー画像を差し替えるには、新しい画像を送信し、`delete_media` で古い画像を削除します。空きがない場合は先に削除してください。`order_media` にはダイジェストの順序を指定し、`focus_media` ではバナーの切り抜き位置を設定します。
