---
title: コマンド
description: 引数付きのコマンドを追加し、入力した相手に返信し、コンソールコマンドを実行します。
---

# コマンド

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

ロード時の Brigadier コマンドツリー登録、送信者への返信、コンソールコマンドの実行。

## command_register

コマンドツリーを登録します。ホストは権限で絞り込んだツリーをバニラのツリーに組み込んでクライアントに送るため、引数補完と検証はバニラのコマンドと同じように動きます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 80 | 1.0 | global, ロード時のみ | `commands` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_register(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `spec` | `bytes` | NBT コンパウンド: リテラルの語 `path`（最初の語は、それ自体を `/` で始められます）、Brigadier パーサー付きの引数 `args`、最初の省略可能な引数のインデックス `optional_from`、ノード `permission`、そして `scope`（プレイヤー用なら `region`、コンソールでも使うなら `global`、両方で使えてプラグインの live インスタンスが実行するなら `live`）。ほかに `replace`（バニラが持つ名前を引き継ぐ bool）、`replace_calcite`（Calcite 自身の名前を引き継ぐ bool。どちらも `whole_world` が必要）、`namespace`（プラグイン ID の代わりに名前の前に付く、プラグインのデータフォルダーの小文字の名前）。 1.900 からは `joins`（bool）もあり、バニラやほかのプラグインのコマンドの一部を登録します。パスが `team` と `shop` なら、`/team shop` はプラグインのものになり、`/team` の残りは、使える人も含めてそのままです。これにも `whole_world` が必要です。 任意で `help`、つまり `/help` に表示するプレーンテキストも指定できます。最大 8 行、UTF-8 で 2048 バイトまでです。C0 と C1 の制御文字のうち、使えるのは改行文字 LF だけです。タブ、DEL、色コードの先頭に使うセクション記号（`U+00A7`）は使えません。ビルド時に `@command` が、コマンドの登録時にホストがヘルプの内容を検査します。 |

結果: [`handle:command`](README.md#handles). コマンド。

## command_reply

現在のコマンドの送信者に返信します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 81 | 1.0 | region, global, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_reply(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint32_t failure);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `text` | `bytes` | 返信内容を表す NBT テキストコンポーネント。 |
| `failure` | `bool` | バニラのエラーと同様に、失敗として赤色で表示します。 |

成功時は 0 を返します。

## command_run_console

バリアでコンソールとしてコマンドを実行します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 82 | 1.0 | global, server, live | `console` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_run_console(uint64_t ctx, const uint8_t* line_ptr, size_t line_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `line` | `str` | 先頭の `/` を除いたコマンド。 |

成功時は 0 を返します。

## command_add

プラグインの読み込み後に、`command_register` と同じようにコマンドを登録します。プレイヤーには、遅くとも次のティックまでに送られるコマンドの一覧から使えるようになります。呼び出しが失敗した場合は登録されません。1 つのプラグインが持てるコマンドは 4096 個までです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1501 | 1.900 | global, server, live | `commands` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_add(uint64_t ctx, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `spec` | `bytes` | `command_register` が受け取るのと同じコマンドの仕様。 |

結果: [`handle:command`](README.md#handles). コマンド。

## command_remove

プラグインが登録したコマンドを取り消します。持っていないコマンドなら `stale_handle` を返します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1502 | 1.900 | global, server, live | `commands` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_remove(uint64_t ctx, uint64_t command);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `command` | [`handle:command`](README.md#handles) | コマンド。 |

成功時は 0 を返します。

## player_run_command

プレイヤーとして、そのプレイヤーの権限で、バリアでコマンドを実行します。本人が入力したのと同じですが、`command_preprocess` は発生しません。`/msg` のようにメッセージに署名するコマンドは、署名を必須とするサーバーでは実行されません。プレイヤーは、求めた時点で `player_set_permissions` とオペレーターのリストが与えていたものを持ちます。同じ呼び出しで取り消した場合も同じです。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1503 | 1.900 | region, global, server, live | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_run_command(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `line` | `str` | コマンド。先頭の `/` は含みません。 |

成功時は 0 を返します。

## command_names

サーバー自身のものとプラグインのもの、すべてのコマンドの名前。プラグインのコマンドは、`shop:balance` のように名前空間を付けた形でも含まれます。この呼び出しで追加したコマンドも含まれます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1517 | 1.900 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_names(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `bytes`. 文字列の NBT リスト。`/` は付きません。

## command_run_now

コンソール、エンティティ、またはコマンドブロックとしてコマンドを実行し、終わってから戻ります。この呼び出しがそれまでに行ったことがすべて先に反映されるので、次の呼び出しで結果を読めます。あとで呼び出しが失敗しても取り消されません。`command_preprocess` は発生しません。プラグイン自身のコマンドの中や、コマンドが起こしたイベントの中など、コマンドの実行中は、ゲームと同じくそのコマンドのキューに入ります。この呼び出しと先に頼まれたものが終わってから実行され、`later` は `command`、`known` はそのコマンドが使えるかどうかです。`hears` があれば待ちません。それ以外で、まだ実行できない場合は `command_run_console` と同じようにキューに入り、`later` に理由が入ります。`heard` はコマンドが起こしうることをプラグインが待ち受けている場合で、サーバーはあるプラグインの呼び出し中にほかのプラグインを呼び出しません。`before` は先に頼まれたコマンドがまだ待っている場合、`packets` はクライアントに送るものをプラグインが傍受している場合、`busy` はサーバーが何かの途中の場合、`plugin` はほかのプラグインのコマンドの場合、`native` は呼び出し元がネイティブプラグインの場合です。読み取れない行は実行されず、誰にも伝わりません。`fault` にどこがおかしいかが入ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1522 | 1.900 | server | `console` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_run_now(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `from` | `bytes` | 実行者を表す NBT compound。空ならコンソールです。`entity`（ハンドル）はエンティティで、コマンドブロック付きトロッコならそのトロッコとして実行します。`block`（位置）と `world`（ハンドル）はコマンドブロックです。`at`（3つの double）、`yaw`、`pitch`、`world`、`level`（0 から 4）は、コンソールやエンティティが実行する場所と権限を変えます。`hears` が 1 なら、コマンドの出力は `said` で返り、ほかの誰にも伝わりません。 1.900 からは、`as_is` が 1 のとき、`/function` の行はゲーム自身のコードが呼ぶのと同じように関数を実行します。`/function` を使えるかどうかは問われず、関数のコマンドは本人の権限にかかわらず実行され、その出力は本人に伝わります。ただし、中の `@` は本人が使える場合にだけ働きます。 |
| `line` | `str` | コマンド。先頭の `/` は含みません。 |

結果: `bytes`. NBT compound。行を読み取れない場合は、ゲームの英語の文言と位置の `fault` と、1 の `known` が入ります。キューに入った場合は `later`、それが `command` なら `known` も入ります。それ以外は、そのコマンドが使えるかどうかの `known`、結果の `success` と `result`、`hears` があればテキストコンポーネントのリスト `said`。

## player_run_command_now

プレイヤーとして、そのプレイヤーの権限でコマンドを実行し、終わってから戻ります。コンソールでの `command_run_now` と同じです。まだ実行できない場合は `player_run_command` と同じようにキューに入り、`later` に理由が入ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1523 | 1.900 | server | `player_admin` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_player_run_command_now(uint64_t ctx, uint64_t player, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | プレイヤー。 |
| `line` | `str` | コマンド。先頭の `/` は含みません。 |

結果: `bytes`. `command_run_now` と同じですが、`said` はありません。

## argument_look

コマンドの引数を 1 つだけ調べます。コマンドを自分で読み取るプラグイン用です。`read` は、テキストのある位置から Minecraft の読み取りがどこまで進み、何と解釈するか、または何がどこで間違っているかを返します。`suggest` はそこで Minecraft が出す補完、`find` は尋ねる側から見てどのエンティティ、プロフィール、場所を指すか、`test` は述語がブロックやアイテムに当てはまるかを返します。何も変更しません。セレクターを使えるかどうかは、`by` の `selectors` で呼び出し側が決めます。サーバーは権限を確認しません。尋ね方と返る内容はコマンドのガイドにあります。存在しない質問や型には `bad_argument`、もういないエンティティやないワールドには `stale_handle`、UTF-16 で 32,767 単位を超えるテキストや 65,536 を超えるエンティティを選ぶセレクターには `budget_exceeded`、サーバーが処理の途中で周りを見られないときは `wrong_phase` を返します。`game_profile` の `find` は Mojang の応答を待つことがあるため、ネイティブプラグインは `unsupported` を受け取ります。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1640 | 1.900 | server | `whole_world` | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_argument_look(uint64_t ctx, const uint8_t* ask_ptr, size_t ask_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `ask` | `bytes` | 調べる内容。NBT compound。 |

結果: `bytes`. 調べた結果。NBT compound。

## command_turn

コマンドの実行中に、順番が来たらプラグインを呼び返すよう、そのキューに頼みます。先に頼まれたもののあとになります。入力に番号の `turn` と空の `command` があるコマンド呼び出しです。自身のコマンドを実行するプラグインが、ゲームの順序を守れます。実行中のコマンドがなければ false を返し、何も起こりません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1660 | 1.900 | server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_turn(uint64_t ctx, int64_t number, uint32_t* out);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `number` | `i64` | 呼び出しに渡される番号。プラグインが見分けるために使います。 |

結果: `bool`. コマンドが実行中で、キューに入ったかどうか。

## command_check

行を実行できるかどうか。最初の単語のコマンドを実行する人が使えるか、残りにおかしいところがあるかを、`command_run_now` と同じように調べます。何も実行されず、誰にも伝わりません。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 1661 | 1.900 | server | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_command_check(uint64_t ctx, const uint8_t* from_ptr, size_t from_len, const uint8_t* line_ptr, size_t line_len, uint8_t* out_ptr, size_t out_cap);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `from` | `bytes` | 実行する人。`command_run_now` と同じか、プレイヤーなら `player`（ハンドル）。 |
| `line` | `str` | コマンド。先頭の `/` は含みません。 |

結果: `bytes`. NBT compound。`known` は使えるかどうか、`fault` は行を読み取れない場合にどこがおかしいか。コマンドが存在しないか途中までの場合、`unknown` はその人に伝えられるテキストコンポーネント。
