---
title: プラグインストア API
description: スクリプト、ボット、ほかのウェブサイト、AI エージェントから、プラグインストアの検索と閲覧、プラグインのダウンロード、自作プラグインの公開を行います。
---

# プラグインストア API

[プラグインストア](https://calcitemc.com/ja/plugins)には、JSON で応答する HTTP API があります。読み取りにはアカウントもキーも不要です。公開にはクリエイターキーが必要です。

## ストアを読み取る {#read-the-store}

| リクエスト | 応答 |
|---|---|
| `GET https://calcitemc.com/api/v1/listings` | 各プラグインの最新リリース。ID 順で、[ページに分かれます](#pages) |
| `GET https://calcitemc.com/api/v1/listings/<id>` | 1 つのプラグインのリリース。新しい順 |
| `GET https://calcitemc.com/api/v1/search?q=<text>` | [検索](#search)に一致するプラグイン |
| `GET https://calcitemc.com/api/v1/featured` | ストアのトップページの棚とそのプラグイン ID、開催中のイベント |
| `GET https://calcitemc.com/api/v1/publishers/github/<account ID>` | ストアにプラグインがあるクリエイターのプロフィール |
| `GET https://calcitemc.com/api/v1/ids/<id>/handovers` | プラグインの所有者が変わったことを示す署名済みの記録 |
| `GET https://plugins.calcitemc.com/index.json` | 全リリースの署名済み一覧。サーバーはここからインストールします |
| `GET https://plugins.calcitemc.com/keys.json` | その一覧の署名に使われる公開鍵 |
| `GET https://plugins.calcitemc.com/blobs/<sha256>.calcite` | リリースのファイル |

リリースのファイルを除き、ほかのウェブサイトのページからもブラウザーで直接取得できます。

```sh
curl 'https://calcitemc.com/api/v1/search?q=worldedit&limit=5'
```

### 掲載情報の内容 {#what-a-listing-has}

`listings`、`releases`、検索結果は、次の掲載情報の一覧です。

| フィールド | 内容 |
|---|---|
| `id` | プラグインの ID |
| `entry.name`、`entry.summary` | 名前と 1 行の概要 |
| `entry.category`、`entry.tags` | カテゴリとタグ。カテゴリは増えることがあるため、知らないものは `other` として扱ってください。 |
| `entry.approval.version` | リリースのバージョン |
| `entry.approval.sha256`、`entry.approval.size` | ファイルの SHA-256 とバイト単位のサイズ |
| `entry.api_version` | 必要なプラグイン API のバージョン |
| `entry.compatibility` | 対応する Minecraft のバージョン |
| `entry.capabilities` | 要求する[ケイパビリティ](capabilities-and-budgets.md#capabilities) |
| `entry.targets` | ビルドが用意されているシステム |
| `publisher` | クリエイターのアカウント。`provider` と `account_id` |
| `published` | バージョンごとの公開日時（Unix 秒） |
| `icon`、`gallery`、`video` | 画像とトレーラー。それぞれに `url` があります。ない場合、`icon` と `video` は null です。 |
| `description` | ページの Markdown。`/listings/<id>` だけに含まれ、それ以外では null です。 |
| `translations` | 言語コードごとの、ほかの言語での名前と概要 |
| `downloads` | 全リリースの合計ダウンロード数 |
| `trend` | ダウンロード数の伸びの速さ。並べ替え専用です |

`tags` など、プラグインにない項目は `entry` に含まれません。フィールドは増えることがあるため、知らないものは無視してください。一覧と一緒に返る `as_of` は、`index.json` が最後に署名された日時（Unix 秒）です。

### ページ {#pages}

`/listings` は一度に 100 件、`limit` を指定すると最大 1,000 件を返します。`next` が null でなければ、その値を `after` として送ると次のページを取得できます。

```sh
curl 'https://calcitemc.com/api/v1/listings?limit=100&after=atlas'
```

### 検索 {#search}

すべての単語が名前、ID、クリエイター名、概要、タグのいずれかに含まれるプラグインが一致します。MOD の移植版では、元の作者も対象です。名前か ID が検索文字列と完全に一致するものが先頭になり、次に名前、ID、クリエイターで一致したもの、最後に概要やタグで見つかったものが続きます。それぞれの中ではダウンロード数の多い順に並びます。`q` を省くと、ダウンロード数の多いプラグインを返します。

検索は最大 50 件を返し、`limit` で減らせます。ページはありません。ほかにも一致するものがあると `more` が `true` になるので、検索を絞り込んでください。検索文字列は 200 バイトまでです。

### リリースをダウンロードする {#download-a-release}

`entry.approval.sha256` をファイルのアドレスに入れ、ダウンロード後にその値でファイルを確認します。

```sh
sha=$(curl -fsS https://calcitemc.com/api/v1/listings/caledit | jq -r '.releases[0].entry.approval.sha256')
curl -fsS "https://plugins.calcitemc.com/blobs/$sha.calcite" -o caledit.calcite
echo "$sha  caledit.calcite" | sha256sum -c
```

ファイルが変わることはないため、再びダウンロードせずに保存しておいてください。最後までダウンロードすると `downloads` に数えられますが、同じ IP アドレスからは、同じリリースにつき 30 日に 1 回だけです。`HEAD` はサイズを返し、数えられません。サーバーにプラグインをインストールするには、署名も確認する [`/plugin install`](../guide/installing-plugins.md) を使います。

### エラー {#errors}

エラーにはステータスコードと、`{"error": "not_found", "message": "There's nothing at this address"}` のような本文があります。コードでは `error` を確認してください。`message` は人が読むためのもので、言語は `Accept-Language` に従います。

| ステータス | `error` | 意味 |
|---|---|---|
| 400 | `bad_request` | パラメーターが正しくありません |
| 401 | `signed_out` | アカウントが必要なアドレスです |
| 404 | `not_found` | そのプラグイン、クリエイター、ファイル、アドレスはありません |
| 405 | `wrong_method` | 別のメソッドを使うアドレスです。`Allow` に示されます |
| 503 | `busy`、`unavailable` | 後でもう一度試してください。応答に `Retry-After` があれば、その秒数だけ待ちます。 |

掲載情報と検索結果は自動ではキャッシュされません。訪問者ごとに問い合わせず、応答を 1 分以上保存して使ってください。

## 公開する {#publish}

Creator Studio と同じく、リリースは管理者の審査を経てストアに掲載されます。認証済みクリエイターのリリースはすぐに公開されます。

### クリエイターキーを取得する {#get-a-creator-key}

[Creator Studio](https://calcitemc.com/ja/plugins/studio/publishing) にサインインし、**公開と MCP** を開いて**新しいキー**を選びます。キーが表示されるのは一度だけです。キーを持つ人は誰でもあなたとして公開できるため、秘密にし、漏れた場合は同じページで失効させてください。キーは 10 個まで持てます。

### AI エージェントを接続する {#connect-an-ai-agent}

ストアは `https://calcitemc.com/mcp` にある HTTP の MCP サーバーです。キーを Bearer トークンとして指定し、エージェントに追加します。多くのエージェントでは次の形式を使います。

```json
{
  "mcpServers": {
    "calcite-store": {
      "type": "http",
      "url": "https://calcitemc.com/mcp",
      "headers": { "Authorization": "Bearer YOUR_CREATOR_KEY" }
    }
  }
}
```

| ツール | できること |
|---|---|
| `list_projects`、`get_project`、`create_project`、`update_project`、`delete_project` | 下書きの管理。名前、概要、説明、タグ、リンク、翻訳 |
| `upload_release`、`list_releases`、`get_release`、`withdraw_release` | リリースの審査への提出、状況とフィードバックの確認 |
| `take_out_of_store` | 公開済みのリリース、またはプラグイン全体のストアでの公開を完全にやめる |
| `list_media`、`upload_media`、`delete_media`、`order_media`、`focus_media` | アイコン、ギャラリー、トレーラー |
| `list_events` | 指定した番号より後に自分のプラグインで起きたこと |

それぞれの詳細は [MCP で公開する](packaging.md#publish-through-mcp)を参照してください。

### スクリプトから呼び出す {#call-it-from-a-script}

1 回の呼び出しは JSON-RPC リクエストを送る 1 回の `POST` で、セッションは不要です。

```sh
curl https://calcitemc.com/mcp \
  -H "Authorization: Bearer $CALCITE_CREATOR_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_projects","arguments":{}}}'
```

結果は `result.structuredContent.data` にあります。ツールが拒否した場合もステータスは 200 のままで、`result.isError` が `true` になり、`result.content[0].text` に理由が入ります。

### GitHub Actions から公開する {#publish-from-github-actions}

先に Creator Studio でプロジェクトを作成し、キーを `CALCITE_CREATOR_KEY` という名前でリポジトリのシークレットに保存します。次のワークフローは、タグをプッシュすると `package.calcite` を審査に提出します。

```yaml
name: Publish
on:
  push:
    tags: ["v*"]
permissions:
  contents: read
jobs:
  publish:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v4
      # Build your plugin and pack it as package.calcite here.
      - name: Send it to the store
        env:
          KEY: ${{ secrets.CALCITE_CREATOR_KEY }}
          PROJECT: hello
          TAG: ${{ github.ref_name }}
        run: |
          set -euo pipefail
          call() {
            curl -fsS https://calcitemc.com/mcp -H @<(printf 'Authorization: Bearer %s\n' "$KEY") \
              -H 'Content-Type: application/json' --data-binary @request.json > answer.json
            jq -e '.result and (.result.isError | not)' answer.json > /dev/null || { cat answer.json; exit 1; }
          }
          jq -n --arg project "$PROJECT" '{jsonrpc: "2.0", id: 1, method: "tools/call",
            params: {name: "get_project", arguments: {project: $project}}}' > request.json
          call
          revision=$(jq '.result.structuredContent.data.revision' answer.json)
          base64 -w0 package.calcite > bundle.txt
          jq -n --arg project "$PROJECT" --argjson revision "$revision" --arg tag "$TAG" --rawfile bundle bundle.txt \
            '{jsonrpc: "2.0", id: 2, method: "tools/call", params: {name: "upload_release",
            arguments: {project: $project, revision: $revision, tag: $tag, bundle: $bundle}}}' > request.json
          call
          jq '.result.structuredContent.data' answer.json
```

`package.calcite` の作り方は[ネイティブプラグインのパッケージ化](packaging.md)にあります。バージョンはタグではなく、中の `plugin.toml` から取得されます。

### 上限 {#limits}

| 対象 | 上限 |
|---|---|
| MCP で送るリリース | 50 MiB。それより大きいものは Creator Studio から提出してください。 |
| リリース | アカウントごとに 1 時間 10 件、1 日 40 件 |
| 画像とトレーラー | アカウントごとに 1 時間 20 件、1 日 60 件 |
| 下書き | アカウントごとに 100 件 |
