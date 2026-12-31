---
title: Plugin store API
description: Search and read the plugin store, download plugins and publish your own from a script, a bot, another website or an AI agent.
---

# Plugin store API

The [plugin store](https://calcitemc.com/plugins) has an HTTP API that answers in JSON. Reading needs no account or key. Publishing needs a creator key.

## Read the store

| Request | Answer |
|---|---|
| `GET https://calcitemc.com/api/v1/listings` | Every plugin's newest release, by ID, [in pages](#pages) |
| `GET https://calcitemc.com/api/v1/listings/<id>` | One plugin's releases, newest first |
| `GET https://calcitemc.com/api/v1/search?q=<text>` | The plugins that match a [search](#search) |
| `GET https://calcitemc.com/api/v1/featured` | The shelves on the store's front page, with plugin IDs, and any event that's on |
| `GET https://calcitemc.com/api/v1/publishers/github/<account ID>` | A creator's profile, if they have a plugin in the store |
| `GET https://calcitemc.com/api/v1/ids/<id>/handovers` | The signed records of a plugin moving to a new owner |
| `GET https://plugins.calcitemc.com/index.json` | The signed list of every release, which servers install from |
| `GET https://plugins.calcitemc.com/keys.json` | The public keys that list is signed with |
| `GET https://plugins.calcitemc.com/blobs/<sha256>.calcite` | A release's file |

Pages on other websites can call all of these from the browser, except the release files.

```sh
curl 'https://calcitemc.com/api/v1/search?q=worldedit&limit=5'
```

### What a listing has

`listings`, `releases` and search results are lists of these:

| Field | What it is |
|---|---|
| `id` | The plugin's ID |
| `entry.name`, `entry.summary` | Its name and one-line summary |
| `entry.category`, `entry.tags` | Its category and tags. New categories can be added, so treat one you don't know as `other`. |
| `entry.approval.version` | The release's version |
| `entry.approval.sha256`, `entry.approval.size` | Its file's SHA-256 and size in bytes |
| `entry.api_version` | The plugin API version it needs |
| `entry.compatibility` | The Minecraft versions it works with |
| `entry.capabilities` | The [capabilities](capabilities-and-budgets.md#capabilities) it asks for |
| `entry.targets` | The systems it has a build for |
| `publisher` | The creator's account, as `provider` and `account_id` |
| `published` | When the release was published, in Unix seconds, by version |
| `icon`, `gallery`, `video` | Its images and trailer, each with a `url`. `icon` and `video` are null without one. |
| `description` | Its page's Markdown. Only `/listings/<id>` has it, and it's null elsewhere. |
| `translations` | Its name and summary in other languages, by language code |
| `downloads` | Downloads of all its releases together |
| `trend` | How fast downloads are rising, for sorting only |

`entry` leaves out what a plugin doesn't have, such as `tags`. New fields can be added, so ignore the ones you don't know. `as_of` beside the list is when `index.json` was last signed, in Unix seconds.

### Pages

`/listings` gives 100 plugins at a time, or up to 1,000 with `limit`. When `next` isn't null, send it as `after` to get the next page:

```sh
curl 'https://calcitemc.com/api/v1/listings?limit=100&after=atlas'
```

### Search

A plugin matches when every word is in its name, ID, creator's name, summary or tags. For a port of a mod, the original authors count too. One whose name or ID is exactly your text comes first, then matches in the name, ID or creator, then those found by summary or tags. Within each, the most downloaded come first. Without `q` you get the most downloaded plugins.

A search gives up to 50 plugins, or fewer with `limit`. It has no pages: `more` is `true` when there were others, so use a narrower search. The text can be 200 bytes long.

### Download a release

Put `entry.approval.sha256` in the file's address, and check the file against it afterwards:

```sh
sha=$(curl -fsS https://calcitemc.com/api/v1/listings/caledit | jq -r '.releases[0].entry.approval.sha256')
curl -fsS "https://plugins.calcitemc.com/blobs/$sha.calcite" -o caledit.calcite
echo "$sha  caledit.calcite" | sha256sum -c
```

A file never changes, so keep it instead of downloading it again. Each full download counts in `downloads`, but only once per release from the same IP address in 30 days. `HEAD` gives the size and isn't counted. To install a plugin on a server, use [`/plugin install`](../guide/installing-plugins.md), which checks the signatures too.

### Errors

An error has a status code and a body such as `{"error": "not_found", "message": "There's nothing at this address"}`. Check `error` in code. `message` is for people, and its language follows `Accept-Language`.

| Status | `error` | Meaning |
|---|---|---|
| 400 | `bad_request` | A parameter isn't valid |
| 401 | `signed_out` | The address needs an account |
| 404 | `not_found` | There's no such plugin, creator, file or address |
| 405 | `wrong_method` | The address takes another method, named in `Allow` |
| 503 | `busy`, `unavailable` | Try again later. If the answer has `Retry-After`, wait that many seconds. |

Listings and searches aren't cached for you, so keep an answer for a minute or more instead of asking for every visitor.

## Publish

An admin reviews each release before it's in the store, as with Creator Studio. Those of verified creators are published at once.

### Get a creator key

Sign in to [Creator Studio](https://calcitemc.com/plugins/studio/publishing), open **Publishing & MCP** and choose **New key**. The key is shown once. Anyone who has it can publish as you, so keep it secret, and revoke it on the same page if it leaks. You can have ten.

### Connect an AI agent

The store is an MCP server at `https://calcitemc.com/mcp`, over HTTP. Add it to your agent with the key as a bearer token. Many agents take this form:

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

| Tools | What they do |
|---|---|
| `list_projects`, `get_project`, `create_project`, `update_project`, `delete_project` | Your drafts: name, summary, description, tags, links and translations |
| `upload_release`, `list_releases`, `get_release`, `withdraw_release` | Send a release for review, and read its state and feedback |
| `take_out_of_store` | Take a published release, or the whole plugin, out of the store for good |
| `list_media`, `upload_media`, `delete_media`, `order_media`, `focus_media` | The icon, gallery and trailer |
| `list_events` | What has happened to your plugins since a number you give |

[Publish through MCP](packaging.md#publish-through-mcp) has the details of each.

### Call it from a script

Each call is one `POST` with a JSON-RPC request, and needs no session:

```sh
curl https://calcitemc.com/mcp \
  -H "Authorization: Bearer $CALCITE_CREATOR_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_projects","arguments":{}}}'
```

The result is in `result.structuredContent.data`. When a tool refuses, the status is still 200, `result.isError` is `true` and `result.content[0].text` says why.

### Publish from GitHub Actions

Create the project in Creator Studio first, and save your key as a repository secret named `CALCITE_CREATOR_KEY`. This sends `package.calcite` for review when you push a tag:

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

[Packaging](packaging.md) shows how to make `package.calcite`. The version comes from its `plugin.toml`, not from the tag.

### Limits

| What | Limit |
|---|---|
| A release sent over MCP | 50 MiB. Send a larger one in Creator Studio. |
| Releases | 10 an hour and 40 a day for each account |
| Images and trailers | 20 an hour and 60 a day for each account |
| Drafts | 100 for each account |
