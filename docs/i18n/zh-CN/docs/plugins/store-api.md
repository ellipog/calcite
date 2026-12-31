---
title: 插件商店 API
description: 通过脚本、机器人、其他网站或 AI 智能体搜索和读取插件商店、下载插件，并发布你自己的插件。
---

# 插件商店 API

[插件商店](https://calcitemc.com/zh/plugins)提供以 JSON 响应的 HTTP API。读取无需账号或密钥，发布则需要创作者密钥。

## 读取商店 {#read-the-store}

| 请求 | 响应 |
|---|---|
| `GET https://calcitemc.com/api/v1/listings` | 每个插件的最新版本，按 ID 排序，[分页](#pages)返回 |
| `GET https://calcitemc.com/api/v1/listings/<id>` | 一个插件的所有版本，最新的在前 |
| `GET https://calcitemc.com/api/v1/search?q=<text>` | 符合[搜索](#search)的插件 |
| `GET https://calcitemc.com/api/v1/featured` | 商店首页的展示栏及其插件 ID，以及正在进行的活动 |
| `GET https://calcitemc.com/api/v1/publishers/github/<account ID>` | 在商店中有插件的创作者的资料 |
| `GET https://calcitemc.com/api/v1/ids/<id>/handovers` | 插件转交给新所有者的签名记录 |
| `GET https://plugins.calcitemc.com/index.json` | 所有版本的签名列表，服务器从中安装插件 |
| `GET https://plugins.calcitemc.com/keys.json` | 为该列表签名的公钥 |
| `GET https://plugins.calcitemc.com/blobs/<sha256>.calcite` | 某个版本的文件 |

除版本文件外，其他网站的页面都可以在浏览器中直接请求以上地址。

```sh
curl 'https://calcitemc.com/api/v1/search?q=worldedit&limit=5'
```

### 条目包含的内容 {#what-a-listing-has}

`listings`、`releases` 和搜索结果都是由以下条目组成的列表：

| 字段 | 内容 |
|---|---|
| `id` | 插件 ID |
| `entry.name`、`entry.summary` | 名称和一行摘要 |
| `entry.category`、`entry.tags` | 分类和标签。以后可能增加新分类，遇到不认识的请按 `other` 处理。 |
| `entry.approval.version` | 版本号 |
| `entry.approval.sha256`、`entry.approval.size` | 文件的 SHA-256 和字节数 |
| `entry.api_version` | 所需的插件 API 版本 |
| `entry.compatibility` | 适用的 Minecraft 版本 |
| `entry.capabilities` | 请求的[权能](capabilities-and-budgets.md#capabilities) |
| `entry.targets` | 提供构建的系统 |
| `publisher` | 创作者的账号，包括 `provider` 和 `account_id` |
| `published` | 各版本的发布时间，单位为 Unix 秒 |
| `icon`、`gallery`、`video` | 图片和预告片，各有一个 `url`。没有时，`icon` 和 `video` 为 null。 |
| `description` | 页面的 Markdown 内容。只有 `/listings/<id>` 提供，其他地方为 null。 |
| `translations` | 其他语言的名称和摘要，按语言代码列出 |
| `downloads` | 所有版本的总下载量 |
| `trend` | 下载量的增长速度，仅用于排序 |

插件没有的内容（例如 `tags`）不会出现在 `entry` 中。以后可能增加新字段，请忽略不认识的字段。与列表一同返回的 `as_of` 是 `index.json` 上次签名的时间，单位为 Unix 秒。

### 分页 {#pages}

`/listings` 每次返回 100 个插件，用 `limit` 最多可返回 1000 个。`next` 不为 null 时，将它作为 `after` 发送即可获取下一页：

```sh
curl 'https://calcitemc.com/api/v1/listings?limit=100&after=atlas'
```

### 搜索 {#search}

每个词都出现在名称、ID、创作者名称、摘要或标签中的插件即为匹配。对于模组移植版，原作者也计入。名称或 ID 与搜索内容完全相同的插件排在最前，其次是名称、ID 或创作者匹配的插件，最后是通过摘要或标签找到的插件。每组内按下载量从高到低排列。不提供 `q` 时，返回下载量最高的插件。

一次搜索最多返回 50 个插件，可用 `limit` 减少。搜索没有分页：还有其他结果时 `more` 为 `true`，请缩小搜索范围。搜索内容最长 200 字节。

### 下载版本 {#download-a-release}

将 `entry.approval.sha256` 放入文件地址，下载后再用它校验文件：

```sh
sha=$(curl -fsS https://calcitemc.com/api/v1/listings/caledit | jq -r '.releases[0].entry.approval.sha256')
curl -fsS "https://plugins.calcitemc.com/blobs/$sha.calcite" -o caledit.calcite
echo "$sha  caledit.calcite" | sha256sum -c
```

文件永远不会改变，请保存下来，不要重复下载。每次完整下载都会计入 `downloads`，但同一 IP 地址对同一版本的下载 30 天内只计一次。`HEAD` 返回文件大小，不计入下载量。要在服务器上安装插件，请使用 [`/plugin install`](../guide/installing-plugins.md)，它还会检查签名。

### 错误 {#errors}

错误包含状态码和类似 `{"error": "not_found", "message": "There's nothing at this address"}` 的正文。代码中请检查 `error`。`message` 供人阅读，语言取决于 `Accept-Language`。

| 状态码 | `error` | 含义 |
|---|---|---|
| 400 | `bad_request` | 参数无效 |
| 401 | `signed_out` | 该地址需要账号 |
| 404 | `not_found` | 没有这个插件、创作者、文件或地址 |
| 405 | `wrong_method` | 该地址使用其他方法，见 `Allow` |
| 503 | `busy`、`unavailable` | 请稍后重试。如果响应中有 `Retry-After`，请等待相应的秒数。 |

条目和搜索结果不会自动缓存，请将响应至少保存一分钟，不要为每位访客都请求一次。

## 发布 {#publish}

与使用 Creator Studio 时一样，每个版本都要经管理员审核后才会进入商店。已认证创作者的版本会立即发布。

### 获取创作者密钥 {#get-a-creator-key}

登录 [Creator Studio](https://calcitemc.com/zh/plugins/studio/publishing)，打开**发布与 MCP**，选择**新建密钥**。密钥只显示一次。任何持有密钥的人都能以你的名义发布，因此请妥善保密；如果泄露，请在同一页面撤销。你最多可以有十个密钥。

### 连接 AI 智能体 {#connect-an-ai-agent}

商店是位于 `https://calcitemc.com/mcp` 的 HTTP MCP 服务器。将它添加到你的智能体，并把密钥作为 Bearer 令牌。许多智能体使用以下格式：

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

| 工具 | 用途 |
|---|---|
| `list_projects`、`get_project`、`create_project`、`update_project`、`delete_project` | 你的草稿：名称、摘要、描述、标签、链接和译文 |
| `upload_release`、`list_releases`、`get_release`、`withdraw_release` | 提交版本供审核，并查看状态和反馈 |
| `take_out_of_store` | 将已发布的版本或整个插件永久移出商店 |
| `list_media`、`upload_media`、`delete_media`、`order_media`、`focus_media` | 图标、图库和预告片 |
| `list_events` | 在你给出的编号之后，你的插件发生了什么 |

各工具的详细说明见[通过 MCP 发布](packaging.md#publish-through-mcp)。

### 从脚本调用 {#call-it-from-a-script}

每次调用都是一个带有 JSON-RPC 请求的 `POST`，无需会话：

```sh
curl https://calcitemc.com/mcp \
  -H "Authorization: Bearer $CALCITE_CREATOR_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_projects","arguments":{}}}'
```

结果位于 `result.structuredContent.data`。工具拒绝时状态码仍为 200，`result.isError` 为 `true`，`result.content[0].text` 说明原因。

### 从 GitHub Actions 发布 {#publish-from-github-actions}

先在 Creator Studio 中创建项目，并将密钥保存为名为 `CALCITE_CREATOR_KEY` 的仓库机密。以下工作流会在你推送标签时提交 `package.calcite` 供审核：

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

[打包原生插件](packaging.md)介绍如何制作 `package.calcite`。版本号取自其中的 `plugin.toml`，而不是标签。

### 限制 {#limits}

| 项目 | 限制 |
|---|---|
| 通过 MCP 发送的版本 | 50 MiB。更大的请在 Creator Studio 中提交。 |
| 版本 | 每个账号每小时 10 个，每天 40 个 |
| 图片和预告片 | 每个账号每小时 20 个，每天 60 个 |
| 草稿 | 每个账号 100 个 |
