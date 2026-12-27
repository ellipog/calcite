---
title: リソースパック
description: プラグインからリソースパックを公開し、各プレイヤーにダウンロード用のアドレスを渡します。
---

# リソースパック

プラグインはサーバーの稼働中にリソースパックを公開できます。プレイヤーは遊んでいるのと同じポートからダウンロードするため、プラグインにもサーバーの管理者にも Web サーバーは要りません。使う前に `has_feature(FEATURE_RESOURCE_PACKS)` で確認してください。

次のプラグインは、サーバーの起動時にフォルダーを公開し、ダウンロード先をプレイヤーに知らせます。

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_WARN, RegionCtx}
import calcite.attrs.{command, io, on, plugin}
import calcite.kit.{Event, IoResult, PackSource, Source, Text, log, publish_pack}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    started: Started
    published: Published
    textures: Textures
}

@on("server_started")
pub fn started(ctx: GlobalCtx, _e: Event) ! AbiError {
    _ = try publish_pack(ctx, String("lobby"), PackSource.Folder(String("textures")), Published.callback())
}

@io
pub fn published(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if not r.ok { try log(ctx, LOG_LEVEL_WARN, "{r.pack_name}: {r.error}") }
}

@command("textures")
pub fn textures(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can download the pack.")
    let url = try ctx.resource_pack_url(try ctx.player_connection(p), String("lobby"))
    return Text.plain("Download: {url}")
}
```

パックは `plugins/lobby/files/textures/` に置き、`pack.mcmeta` をそのフォルダーの直下に入れます。この例には `commands` と `events` の権限が必要です。公開そのものに権限は要りません。

[Pack links のサンプル](../../../../../plugins/samples/packlink/packlink.calx)は複数のパックを公開し、それぞれをクリックできるリンクとして表示します。

## 公開 {#publishing}

`kit.publish_pack(ctx, name, source, callback)` は `resource_pack_publish` のラッパーです。グローバルとリージョンのコールバックで使えます。ソースは次のいずれかです。

| ソース | パックの内容 |
| --- | --- |
| `PackSource.File(path)` | `plugins/<id>/files/` にある完成済みの zip。そのまま配信します |
| `PackSource.Folder(path)` | 同じ場所にあるフォルダー。Calcite が zip にします。名前がドットで始まるファイルとフォルダーは含めません |
| `PackSource.Zip(bytes)` | プラグインがメモリに持つ完成済みの zip |
| `PackSource.Files(files)` | プラグインがメモリに持つファイル。それぞれパック内のパスとバイト列で、Calcite が zip にします |
| `PackSource.Bundle(path)` | プラグインに同梱した完成済みの zip。`PackSource.Bundle(String("lobby.zip"))` は `.calcite` ファイル内の `assets/lobby.zip` です。`assets/` の直下に置いてください。その中のフォルダーにあるものは、すべてのプレイヤーに提供されます。Calcite 1.2 が必要です |

処理はティックの外で行われ、パックが公開されると [`@io`](async-io.md) のコールバックが実行されます。`r.pack` には SHA-1、サイズ、アドレスの末尾になるパスが入ります。失敗した場合は `r.ok` が false になり、`r.error` に理由が入ります。どちらの場合も `r.pack_name` はパックの名前です。

- 名前はプラグイン固有で、`a`〜`z`、`0`〜`9`、`_`、`-`、`.` の 1〜64 文字です。2 つのプラグインが同じ名前を使っても構いません。
- 同じ名前で再び公開すると、新しいパックの準備ができた時点で置き換わります。新しいパックが失敗した場合は、古いパックが残ります。
- 1 つのパックは最大 250 MiB (プラグイン自身の `assets/` からは 128 MiB) です。1 つのプラグインは最大 128 個、合計 1 GiB まで持てます。
- ブラウザーはパックを `<name>.zip` として保存します。別の名前にするには `file_name` を指定します。
- プラグインのリロードとホットリスタートではパックが維持されます。通常の起動後は、もう一度公開してください。

Calcite は独自のコピーを配信するため、公開後にプラグインが元のファイルを変更または削除しても構いません。コピーは `cache/plugins/packs/` にあります。パックが置き換えられたとき、取り下げられたとき、プラグインがアンロードされたときにそのコピーが削除され、サーバーの停止時にはすべて削除されます。プラグインを取り除いてもコピーは残りません。

`kit.packs(ctx)` は公開中のパックを一覧にします（`resource_pack_list`）。`ctx.resource_pack_withdraw(name)` はパックを取り下げ、空の名前ならすべて取り下げます。始まっているダウンロードは最後まで続きます。すでに読み込んだプレイヤーのパックはそのままです。

## アドレス {#the-address}

`ctx.resource_pack_url(connection, name)` は、`http://play.example.org:25565/<sha1>.zip` のような 1 人のプレイヤー向けのアドレスを返します。そのプレイヤーが参加時に入力したホストとポートを使うため、サーバーに届くことが分かっています。プレイヤーごとに取得し、保存しないでください。リージョン、グローバル、ネットのコールバックと、[プロトコル変換プラグイン](raw-packets.md#protocol-translation-and-connection-state)の `frame` 呼び出しで使えます。

サーバーの管理者が `plugin-resource-pack-url` を設定している場合、すべてのアドレスはその URL で始まります。

| エラー | 理由 |
| --- | --- |
| `not_found` | その名前のパックがないか、まだ公開されていません |
| `denied` | アドレスが分かりません。サーバーが Velocity 転送の背後にあるか、クライアントが送ったホストが通常の名前でも IP アドレスでもないためです。管理者が `plugin-resource-pack-url` を設定する必要があります |

アドレスにはパックの SHA-1 が含まれます。パックを変更すると新しいアドレスになるため、クライアントが古いコピーを新しいものと取り違えることはありません。HTTP の `Range` ヘッダーを付けたリクエストには、パックのその部分が返されます。アドレスは秘密ではありません。知っていれば誰でもダウンロードできるので、プレイヤーに見せてはいけないものは入れないでください。

Calcite が公開されたパックを自動でプレイヤーに提示することはありません。誰にどうアドレスを渡すかはプラグインが決めます。

## すべてのプレイヤー向けのパック {#a-pack-for-every-player}

すべてのプレイヤーにパックを渡したい場合、プラグインにコードは要りません。通常のリソースパックと同じように、ファイルをプラグインの `assets/` フォルダーの名前空間ごとのフォルダーに置いてください（例: `assets/lobby/textures/item/wand.png`）。`pack.mcmeta` は不要です。Calcite はすべてのプラグインの `assets/` を 1 つのパックに統合し、参加する各プレイヤーに提示します。プレイヤーは断ることができます。`assets/` の直下にあるファイルと、`description_file` と `translations_file` が[ディレクトリ](packaging.md)用に指定するファイルは含まれません。

サーバーの管理者は、このパックを無効にしたり、パックを別のアドレスから配信したりできます。[プラグインのリソースパック](../guide/configuration.md#plugin-resource-packs)を参照してください。

リファレンス：[リソースパック](api/resource_pack.md)。
