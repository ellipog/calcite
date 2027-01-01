---
title: 生のパケットと Mod 入りクライアント
description: クライアントが送受信するパケットの傍受と、Mod 入りクライアントのためのカスタムペイロードのチャンネル、コンフィグレーションタスク、レジストリのリマップ。
---

# 生のパケットと Mod 入りクライアント

これらの呼び出しは、ティックの前やティックの外で、クライアントの接続に対して働きます：クライアントが送るパケットとクライアントに送られるパケット、カスタムペイロード、プレイヤーの参加前に実行されるコンフィグレーションタスク、クライアントに送る ID です。クライアント Mod のサーバー側への移植版は、これらを使って Mod を検出し、そのバージョンを確認し、レジストリを同期します。生のパケットの呼び出しは、パケットを 1 つのプロトコルバージョンでの番号で指定するため、それを使うプラグインはそのバージョンに固定されます。何も登録されていなければ、ネットワークはバニラとまったく同じように動作します。

## 例 {#example}

`hello_mod:version` を通知したクライアントは、サーバーのバージョンを示す 1 バイトを同じチャンネルに送り返す必要があります。他のクライアントはすぐに参加できます。

```calx
import calcite.{AbiError, CALL_KIND_CONFIG_TASK, ConfigTask, GlobalCtx, NetCtx, PROTOCOL_STATE_CONFIGURATION}
import calcite.attrs.{plugin}
import calcite.kit.{Part}
import calcite.negotiation.{NetPayload, current_connection}

@plugin(id: "hello_mod", api: "1.150", name: "Hello mod", version: "0.1.0")
pub struct HelloMod {
    hello: Hello
}

pub struct Hello {}

impl Part for Hello {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.channel_register(String("hello_mod:version"), 1u32 << PROTOCOL_STATE_CONFIGURATION)
        _ = try ctx.config_task_register(String("greet"))
    }

    fn part_call(token: u64, kind: u32, target: u64, data: List<u8>) -> i32? {
        if kind != CALL_KIND_CONFIG_TASK { return none }
        let ctx = NetCtx { token: token }
        let payload = match NetPayload.from_input(ctx, data) {
            ok(step) => step,
            err(e) => return some(e.code),
        }
        let current = current_connection()
        let accept = match payload {
            NetPayload.TaskStart(names) => {
                if names.any(|name| name == "hello_mod:version") {
                    if let err(e) = ctx.custom_payload_send(current, String("hello_mod:version"), [1]) {
                        return some(e.code)
                    }
                    // Leave the task open for the client's reply.
                    return some(0)
                }
                true
            },
            NetPayload.TaskReply(channel, body) => channel == "hello_mod:version" and body == [1u8],
            _ => return none,
        }
        if let err(e) = ctx.config_task_finish(current, ConfigTask { raw: target }, accept, []) {
            return some(e.code)
        }
        return some(0)
    }
}
```

プラグインは `plugin.toml` で `modded_clients` を要求します。`require-trusted-plugins=true` では、サーバー管理者が `plugins/capabilities.toml` でそれを付与する必要もあります。

`Part.part_call` に渡されたバイト列をそのまま `NetPayload.from_input(ctx, data)` に渡すか、`NetPayload.read(ctx)` でホストから読み取ります。同じバイト列がチャンネル一覧と応答のどちらも表すことがあります。`current_connection()` はネットワーク呼び出し中だけ使います。

## net スコープ {#the-net-scope}

パケット、コンフィグレーションタスク、カスタムペイロードの呼び出しは、net スコープで `NetCtx` を使い、ネットワークスレッドが接続を処理している間に実行されます。これらはどのリージョンにも属しません：リファレンスで net スコープが挙げられていない呼び出し（ブロックやインベントリの呼び出しなど）は `wrong_scope` で失敗します。プレイヤーの検索は、ティック開始時点でオンラインのプレイヤーに対して使えます。

`whole_world` を与えられたプラグインのパケットの呼び出しは、すべてのワールドのエンティティも読み取れます：`entity_by_uuid`、`entity_snapshot`、`entity_world`、`entity_body`、`entity_attribute`、`entity_nbt_read`、`world_entities`、`player_entity`、そして `get_data`、`get_state`、`get_synced` を指定した `entity_act` です。ほかのプラグインでは `wrong_scope` で失敗します。エンティティは呼び出しが実行される時点の状態で読み取られますが、プレイヤーのスナップショットはティック開始時点のものです。何かを変えることはできません。その時点ですべてのエンティティがあるべき場所にあるように、サーバーがプレイ状態で送るパケットをそのようなプラグインが傍受する場合、パケットは同じティック内でサーバーが次に接続をフラッシュするまで待ちます。その後に同じ接続へ送られるものもすべてその後ろで待ちます。パケットが作られた後に、エンティティが変わったり、いなくなったりしていることがあります。

net の呼び出しでは、ハンドル `Connection { raw: 0x0900000000000000 }` がその呼び出しの対象の接続を表します。その接続自身の有効なハンドルも使えます。ほかの接続は `stale_handle` で失敗します。

置き換え、送信、完了したタスク、リマップは呼び出しの間に集められ、呼び出しが戻ったときに接続に適用されます。呼び出しが負のステータスを返すかフォールトした場合はどれも適用されず、コンフィグレーションタスクのクライアントは拒否されます。

net の呼び出しは、クライアントが送るパケットごとに実行されます。ティック予算ではなくプラグインのクライアント用予算を使い、それ自体がティック予算を超えた場合にだけフォールトになります。その時間はそのティックにそのクライアントが使える時間に計上され、クライアントの呼び出しがそれを超えると、残りのパケットは順番どおりに後のティックまで待ちます。[フラッド](events.md#floods)を参照してください。サーバーが送るパケットの呼び出しには、独自の[予算](#budget)があります。

## 権限と機能 {#capabilities-and-features}

| 呼び出し | 権限 | 機能 |
| --- | --- | --- |
| `packet_intercept`、`packet_intercept_for`、`packet_read`、`packet_replace`、`packet_cancel`、`packet_send`、`handshake_read`、`handshake_replace` | `raw_packets` | `raw_packets` |
| `channel_register`, `channel_open`, `channel_close`, `player_send_payload`, `custom_payload_channel`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`、`custom_payload_channel`、`custom_payload_send`、`config_task_register`、`config_task_finish`、`registry_remap`、`pack_registry_send` | `modded_clients` | `modded_clients` |
| `channel_register`、`custom_payload_channel`、`net_payload_kind`、`custom_payload_send`、`config_task_register`、`config_task_finish`、`registry_remap`、`pack_registry_send` | `modded_clients` | `modded_clients` |
| `player_reconfigure` | `player_admin`, `modded_clients` | `modded_clients` |

`connection_player` に権限は必要ありません。プロトコル変換プラグインが使う接続とフレームの各呼び出しに必要な権限は、[リファレンス](../../../../../docs/plugins/api/net.md)（英語）にあります。

`require-trusted-plugins=true` では、どちらの権限も要求しただけでは付与されません。権限のない呼び出しは `missing_capability` で失敗します。ホストは、`plugin.toml` に対応するプロトコルを列挙したプラグインにだけ `raw_packets` 機能を提供するため、その一覧がなければ生のパケットの呼び出しは `unsupported` で失敗します。

## パケット ID とプロトコルバージョン {#packet-ids-and-protocol-versions}

パケット ID は、プロトコル状態のパケット一覧におけるそのパケットの番号で、番号は Minecraft のバージョン間で変わります：同じ ID が別のバージョンでは別のパケットを指します。Calcite はプロトコル 779（Minecraft 26.4.1）を使います。パケットを読み取る、置き換える、または組み立てるプラグインは、扱うプロトコルを列挙します：

```toml
protocol = [779]
```

ホストは読み込み時にこの一覧を確認します：一覧に 779 が含まれていないプラグインは拒否され、読み込まれません。一覧のないプラグインは読み込まれますが、`raw_packets` 機能は提供されません。チャンネル、コンフィグレーションタスク、レジストリのリマップは名前空間付き ID で指定するため、`protocol` の一覧は不要で、バージョンをまたいで動作し続けます。

## パケットの傍受 {#intercepting-packets}

`packet_intercept(state, direction, packet, priority)` は、読み込み時に、1 つのプロトコル状態の 1 種類のパケットを購読します。対象はハンドシェイク（`PROTOCOL_STATE_HANDSHAKE` とパケット 0 で、この ID はどのバージョンでも同じです）か、ステータス、コンフィグレーション、プレイでクライアントが送る、またはクライアントに送られるパケットで、このプロトコルバージョンでの ID で指定します。サインインのパケットがあるログインは `unsupported` で失敗します。サーバーが送るパケットについては[サーバーが送るパケット](#packets-the-server-sends)で説明します。クライアントが送るパケットのいくつかは Calcite が扱うままです：

| パケット | 傍受すると |
| --- | --- |
| コンフィグレーションの `finish_configuration` とプレイの `configuration_acknowledged` | `denied` で失敗します。これらはクライアントを別の状態に移し、その後に送られるものの読み方を変えます。 |
| コンフィグレーションとプレイの `keep_alive` と `pong`、ステータスとプレイの `ping_request` | `PRIORITY_OBSERVE` でだけ使え、ほかの優先度では `denied` で失敗します。サーバーはこれらで接続の時間を計ります。 |

クライアントが送る各パケットは、net スコープの `CALL_KIND_PACKET` 呼び出しとして、その種類のすべての傍受に届き、そのターゲットは購読です。呼び出しはネットワークスレッドで、クライアントがパケットを送った順に、Calcite がパケットを読む前に実行され、サーバーのリージョンワーカーの数にかかわらず同じ順序になります。傍受は優先度順、次にプラグインの読み込み順で実行され、それぞれが前の傍受が残したとおりのパケットを見ます。キャンセルはパケットを破棄します：Calcite はそれを読まず、後の傍受もそれを見ません。`PRIORITY_OBSERVE` の傍受はパケットを見られますが、変えられません。呼び出しが送るものは、呼び出しが戻った後、Calcite がそのパケットに応える前に送られます。

クライアントが送るパケットの置き換えは、Calcite が読むとおりに、その種類のパケットちょうど 1 つとして読み取れなければなりません。そうでない置き換えは無視され、パケットは元のまま進み、傍受ごとに最初の 1 回だけサーバーのログに記録されます。Calcite がまだ読まないプレイのパケットは、どんな本体も受け付けます。

プレイパケットの置き換えには、コンテナのクリックやクリエイティブインベントリのスタックを含め、通常のコーデック検査も適用されます。後続の傍受には最後に受理された本体が渡されます。

ハンドシェイクでは、その後 Calcite がホスト名を NUL バイトで分割します。Forge と NeoForge のクライアントはそこに `FML3` などのマーカーを付け加えます。26.4 以降のクライアントが `?` の後に付ける接続プロパティも取り除きます。`connection_info` は残りを `host`、プレイヤーが入力したホストを `typed_host` として返します。`packet_read` はクライアントが送ったままのホスト名を返します。クライアントはどんな名前でも送れるため、参加の可否をこれで判断しないでください。Velocity の modern forwarding はその後のログインで行われ、これらの呼び出しはそれに触れません。

クライアントが送るものの傍受は、クライアントについてのすべての net の呼び出しと同じく、プラグインのクライアント用予算で実行されます。その時間はそのティックにそのクライアントが使える時間に計上されるので、遅い傍受はそのクライアントの後のパケットを、送られた順番のまま後のティックまで待たせ、ほかのクライアントのパケットには影響しません。

プラグインがハンドシェイクを傍受する場合、Calcite は全クライアントを合わせて、ゲームのティックあたり最大 16 件のハンドシェイクに傍受チェーンを実行します。上限に達すると、残りのハンドシェイクとそれに続くパケットは待機します。以降のティックで、待機中のハンドシェイクは接続を受け付けた順に処理されます。ハンドシェイクの傍受がない場合、この上限は適用されません。

仮想ホストを選ぶには、対応するプロトコルバージョンを固定し、`raw_packets` の権限でハンドシェイクを傍受するときに `calcite.handshake` を使います。`server_hostname(ctx)` はクエリまたは最初のマーカーより前の名前を読み取ります。`set_server_hostname(ctx, name)` はその名前だけを変更し、クエリ、マーカー、プロトコル、ポート、接続目的は保持します。接続元アドレス、本人情報、セッションには影響しません。オブザーバーは名前を変更できません。

`server_hostname` は、クライアントが接続したアドレスを返します。ドメインに SRV レコードがある場合はそのレコードの接続先になり、プレイヤーが入力した名前は `connection_info` の `typed_host` で取得できます。名前を変更しても `typed_host` は変わりません。大文字と小文字、末尾のドットはクライアントが送ったままなので、比較するときはどちらも無視してください。`set_server_hostname` は呼び出しが受け取った時点のハンドシェイクを基にし、同じ呼び出し内でそれより前に行った `handshake_replace` を置き換えます。

空でない名前を指定し、Unicode の文字と数字、`.`、`-`、`_` だけを使います。既存の接尾部を含むフィールド全体の上限は UTF-16 で 1024 コード単位です。置換後の名前が無効なら `bad_argument`、ハンドシェイクの形式が不正なら `bad_layout` が返ります。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `packet_intercept(state, direction, packet, priority)` | 読み込み時に、パケットの種類を購読します。購読を返します。 | ログインでは `unsupported`。存在しない状態や方向、その状態でその方向に送られるパケットの範囲を超える ID、`PRIORITY_OBSERVE` を超える優先度は `bad_argument`。上のパケットと、[Calcite が扱うままの](#what-an-interception-may-change)サーバーが送るパケットは `denied`。読み込み後は `wrong_phase`。 |
| `packet_intercept_for(subscription, connection, on)` | サーバーが送るパケットの傍受を、1 つの接続について、または `connection` が 0 ならすべての接続について、オンまたはオフにします。すべての接続についての設定は、個々の接続に設定したものも消します。読み込み時は、すべての接続についてだけ使えます。 | プラグインによるサーバーが送るパケットの傍受でない購読、または接続のハンドルでないキーは `bad_handle`。読み込み時の個々の接続、net の呼び出しでのほかの接続、リージョンやグローバルインスタンスからの、オンラインのプレイヤーのものでない接続は `stale_handle`。モブ AI プロバイダーの呼び出しの中では `wrong_phase`。 |
| `handshake_read()` | 長さと ID を除いたハンドシェイクの本体：クライアントが書いたとおり、または最後の傍受が残したとおりの、プロトコルバージョン、ホスト名、ポート、意図。 | ハンドシェイクのパケットの呼び出しの外では `wrong_phase`。 |
| `handshake_replace(data)` | プロキシの転送と同じように、ハンドシェイクの本体を置き換えます。ちょうど 1 つのハンドシェイクとして読み取れない本体は無視され、`PRIORITY_OBSERVE` での置き換えも無視されます。 | ハンドシェイクのパケットの呼び出しの外では `wrong_phase`。呼び出しのキューに入った変更が 8 MiB を超えると `budget_exceeded`。 |
| `packet_read()` | 長さと ID を除いた、傍受したパケットの本体。クライアントが書いたとおり、または Calcite が組み立てたとおり、あるいは最後の傍受が残したとおりのものです。 | パケットの呼び出しの外では `wrong_phase`。 |
| `packet_replace(data)` | 傍受したパケットの本体を置き換えます。クライアントが送るパケットでは、その種類のパケットちょうど 1 つとして読み取れない本体は無視されます。`PRIORITY_OBSERVE` での置き換えはどれも無視されます。 | パケットの呼び出しの外では `wrong_phase`。呼び出しのキューに入った変更が 8 MiB を超えると `budget_exceeded`。サーバーが送るパケットでは、1 MiB を超える本体は `bad_argument`、[置き換えを受け付けない](#what-an-interception-may-change)ところでは `denied`。 |
| `packet_cancel()` | 傍受したパケットを破棄します。`PRIORITY_OBSERVE` では無視されます。 | パケットの呼び出しの外では `wrong_phase`。ハンドシェイクと、[破棄できない](#what-an-interception-may-change)サーバーが送るパケットでは `denied`。 |
| `packet_send(connection, state, packet, data)` | プラグインが組み立てたパケットを送ります：[パケットの送信](#sending-packets)を参照してください。 | 下記を参照。 |

## サーバーが送るパケット {#packets-the-server-sends}

サーバーが送るパケットの傍受は、Calcite がステータス、コンフィグレーション、プレイで接続に送るその種類の各パケットを見ます：応答、ワールドとそのチャンク、エンティティ、偽のブロック、そして何かが隠されたり表示されたりしたときに Calcite が送り直すものです。傍受を通らないのは、プラグインが `packet_send` や `custom_payload_send` で自分で送るものだけです。

各パケットは、その接続でオンになっているその種類のすべての傍受に、その接続についての net スコープの `CALL_KIND_PACKET` 呼び出しとして届き、そのターゲットは購読です。呼び出しはネットワークスレッドで、パケットが送られるときに、Calcite がその接続にパケットを送る順に実行され、サーバーのリージョンワーカーの数にかかわらず同じ順序になります。傍受は優先度順、次にプラグインの読み込み順で実行され、それぞれが前の傍受が残したとおりのパケットを見ます。キャンセルはパケットを破棄し、後の傍受もそれを見ません。`PRIORITY_OBSERVE` の傍受はパケットを見られますが、変えられません。呼び出しが送るものは、パケットの直後に送られます。呼び出しがパケットを破棄した場合は、その代わりに送られます。送信時にプラグインの呼び出しが実行中の場合、パケットはその呼び出しが終わるまで待ち、その後に同じ接続へ送られるものもすべてその後ろで待ちます。

まずプラグインの偽のブロックがパケットに重ねられ、次に傍受が実行され、その後で接続の[レジストリのリマップ](#registry-remapping)がクライアントの ID を入れるので、傍受が読み書きするのはサーバーの ID です。置き換えは、1 MiB まで、渡されたとおりに送られます。Calcite はそれを読まないので、クライアントが読めない本体は、`packet_send` と同じようにそのクライアントを切断します。レジストリのリマップがある接続では、リマップが読めない置き換えの代わりに置き換える前のパケットが送られ、傍受ごとに最初の 1 回だけサーバーのログに記録されます。

傍受が実行される時点ですでにクライアント側の ID になっている例外が 3 つあります。`explode` のパーティクルとサウンド、落下ブロックの `add_entity` にあるブロック状態、`container_set_data` のエンチャントとビーコン効果です。これらのフィールドを置き換えるときはクライアント側の ID を使います。

サーバーが送るパケットの傍受は、どれもすべての接続についてオンの状態で始まります。`packet_intercept_for` はそれをすべての接続について、または 1 つの接続についてオフまたはオンにするので、プラグインは必要な接続だけを傍受できます。net の呼び出しからの変更は、呼び出しが戻った後に送られるパケットから、[サーバースコープ](calling-the-host.md)からの変更は、呼び出しの順番でその後に送られるものから、リージョンやグローバルインスタンスからの変更は、次のティックの始めから適用されます。リロードすると、各傍受は新しいバージョンの読み込みが設定したとおりに、すべての接続についてやり直しになります。

Calcite はチャンクを前もってほかのスレッドで準備しますが、`level_chunk_with_light` の傍受がオンになっている接続では、チャンクは送られるときにネットワークスレッドで準備されるため、送るコストが高くなります。

### 傍受が変えられるもの {#what-an-interception-may-change}

サーバーが送るパケットのいくつかは、Calcite が扱うままか、Calcite とクライアントの両方が頼るフィールドを保ちます：

| パケット | 傍受 |
| --- | --- |
| プレイの `bundle_delimiter`、`start_configuration`、`chunk_batch_start`、`chunk_batch_finished` と、コンフィグレーションの `finish_configuration` | `packet_intercept` は `denied` で失敗します。これらは前後のパケットを区切るか、クライアントを別の状態に移します。 |
| ステータスの `pong_response`。コンフィグレーションの `keep_alive`、`ping`、`registry_data`、`update_tags`、`update_enabled_features`。プレイの `keep_alive`、`ping`、`pong_response`、`respawn`、`player_position`、`set_chunk_cache_center`、`set_chunk_cache_radius`、`forget_level_chunk`、`block_changed_ack`、`set_held_slot`、`player_abilities`、`set_camera`、`commands`、`update_tags`、`game_event`、`mount_screen_open`、`container_close`、`open_sign_editor`、`set_passengers`、`move_vehicle` | `PRIORITY_OBSERVE` でだけ使えます。ほかの優先度では `packet_intercept` は `denied` で失敗します。サーバーはこれらで接続の時間を計るか、クライアントの応答を待つか、これらがクライアントに伝える内容のコピーを保持していて、キャンセルや変更はそのコピーとクライアントをずらしてしまいます：ワールドとディメンション、プレイヤーの位置、視界、選択中のスロット、能力、カメラ、ブロックの確認応答、コマンドツリー、Calcite 自身の画面、乗り物です。レジストリ、タグ、機能は、その後に送られるすべてのレジストリ ID をクライアントがどう読むかを決めます。 |
| コンフィグレーションの `select_known_packs` と `code_of_conduct`。プレイの `set_cursor_item`、`player_info_update`、`set_time`、`map_item_data`、`set_health`、`set_experience`、`container_set_data`、`player_rotation`、`player_look_at` | `packet_cancel` は `denied` で失敗します。サーバーはクライアントの応答を待つか、これらが伝える内容を保持しています。 |
| プレイの `login` | キャンセルはできず、置き換えはプレイヤーのエンティティ ID、ワールドの一覧（順序は問いません）、いるワールドの種類と ID、現在と直前のゲームモードを保ちます。 |
| プレイの `player_chat` | キャンセルしたメッセージは、そのクライアントに送られなかったものとして数えます。置き換えは、署名され数えられるもの（メッセージの位置、送信者、署名、本文、時刻、ソルト、最後に見た署名）を保ちます。本文の代わりに表示する内容、フィルターのマスク、チャットの種類は変えられます。 |
| プレイの `level_chunk_with_light` | キャンセルはできず、置き換えはチャンクの座標を保ちます。サーバーはその座標のチャンクを送信済みとして記録します。 |
| コンフィグレーションの `resource_pack_push` | キャンセルはできず、置き換えはリソースパックの UUID を保ちます。クライアントはその UUID で応答します。 |
| プレイの `open_screen` と `container_set_content` | キャンセルはできず、置き換えは最初の 2 つのフィールドを保ちます：コンテナ ID、次にメニューの種類または状態 ID です。クライアントはクリックのたびにそれらを送り返します。 |
| プレイの `container_set_slot` | キャンセルはできず、置き換えはコンテナ ID、状態 ID、スロットを保ちます。 |
| プレイの `set_player_inventory` と `player_combat_kill` | キャンセルはできず、置き換えはスロット、またはプレイヤーのエンティティ ID を保ちます。 |
| プレイの `boss_event` | キャンセルはできず、置き換えはバーの UUID と操作を保ちます。 |
| プレイの `set_player_team` と `set_objective` | キャンセルはできず、置き換えは名前とメソッドを保ちます。 |
| プレイの `add_entity` | 置き換えはエンティティ ID、その UUID、その種類を保ちます。 |
| プレイの `merchant_offers`、`update_recipes`、`recipe_book_add`、`recipe_book_remove` | `packet_replace` は `denied` で失敗します。クライアントはそれらのリストの中の位置で応答し、サーバーはそれを自分のリストに照らして読みます。 |

保たなければならないフィールドを変える置き換えは無視され、パケットは元のまま進み、傍受ごとに最初の 1 回だけサーバーのログに記録されます。

### 予算 {#budget}

サーバーが送るパケットについてのプラグインの呼び出しは、ティックごとに、プラグインのティック予算（`plugin-tick-budget-ms`）と同じ長さの独自の予算を共有します。この予算はほかの呼び出しとは別なので、これらの呼び出しがティックのハンドラーの時間を使い切ることはありません。この予算は CPU 時間を数え、ほかの予算と同じ実時間の上限があります（[予算が数えるもの](capabilities-and-budgets.md#what-a-budget-measures)）。それを超えた呼び出しはフォールトになり、そのティックの残りではプラグインの傍受は飛ばされ、そのパケットは元のまま送られます。最初の 1 回はサーバーのログに記録されます。1 ティックに送られるパケットがいくつあっても、1 つのプラグインの傍受がティックに加えるのは最大でそのティック予算（または実時間の上限）と 1 回の呼び出し分で、フォールトが十分な回数（`plugin-fault-limit`、デフォルトでは 60 秒以内に 5 回）になるとプラグインは無効になり、その傍受も終わります。ホストの呼び出しの中で時間を使うネイティブの呼び出しが予算を超えたことがわかるのは、それが戻ったときだけです（[呼び出しが止められる仕組み](capabilities-and-budgets.md#how-a-call-is-stopped)）。

## パケットの送信 {#sending-packets}

`packet_send(connection, state, packet, data)` は、プラグインが組み立てたパケットをクライアントに送ります。`packet` はこのプロトコルバージョンの `state` でのその ID、`data` は長さと ID を除いたその本体です。Calcite は本体を読まないので、クライアントが読めない本体は、ほかの不正なパケットと同じようにそのクライアントを切断します。送り方は Calcite 自身のパケットと同じで、それらと一緒に圧縮・暗号化され、接続のレジストリのリマップもかかります。ただし、`explode` のパーティクルとサウンド、落下するブロックの `add_entity` のブロック状態、`container_set_data` の値の 3 つは、書かれたままクライアントに届きます。

net の呼び出しからの場合、呼び出し自身の接続に、接続の現在の状態で、呼び出しが戻った後に、その呼び出しのカスタムペイロードと順番どおりに送られます。リージョンやグローバルインスタンスからの場合、`player_connection` が返す有効なハンドルで、プレイ中の接続に送られます。成功はキューに入ったことを意味します：ネットワークは次のティックの始めにそれを送るか、その時点で接続がなくなっている、またはプレイを離れている場合は破棄します。[サーバースコープ](calling-the-host.md)からの場合は、次のティックを待ちません。そのような呼び出しがプレイヤーに送るメッセージ、タイトル、メニュー、パケット、ペイロードは、呼び出しが終わるときに、呼び出しが求めた順番で送られます。

| 失敗するステータス | 条件 |
| --- | --- |
| `unsupported` | `state` がログイン。 |
| `bad_argument` | `state` にその ID のクライアント向けパケットがない（ここではハンドシェイクとステータスにはない）、または本体が 1 MiB を超える。 |
| `denied` | パケットがプレイの `bundle_delimiter` か `start_configuration`、またはコンフィグレーションの `finish_configuration`。これらはクライアントがその後を読む方法を変えるので、Calcite だけが送ります。 |
| `wrong_phase` | net の呼び出しで、`state` が接続の状態でない。リージョンやグローバルインスタンスからで、`state` がプレイでない。モブ AI プロバイダーの呼び出しの中。 |
| `stale_handle` | net の呼び出しで、ほかの接続。リージョンやグローバルインスタンスからで、現在の接続を表すハンドル、または離れた、もしくは離れようとしているプレイヤー。 |
| `bad_handle` | `connection` が接続のハンドルでない。 |
| `budget_exceeded` | 呼び出しのキューに入った変更が 8 MiB を超える。 |

### 地図に描画する {#drawing-on-a-map}

`calcite.maps` で指定した接続に長方形のピクセル領域を送信できます。送信には `raw_packets` とプロトコル 779 が必要です。`Patch.send` は常にマーカーを維持します。保存済みの地図データは変わりません。次のサーバー更新で上書きされることがあります。`filled_map(id)` は既存の ID を使うアイテムを作り、`map_id(ctx, item)` はその ID を読み取ります。縮尺とロック状態はライブインスタンスの `live_map` で取得します。

マーカーだけを送るには `send_markers` を使います。ピクセルと同時に送るには `Patch.send_with_markers` に `markers: list` を渡します。どちらも、そのプレイヤーの地図上にあるすべてのマーカーをサーバーのものも含めて置き換えます。空のリストで全件を消去できます。後の地図更新で再び置き換わることがあります。地図に保存する印には `live_map_mark` を使います。

`MarkerKind.named` は、`marker_names()` が `List<String>` として返すバニラの 40 個のキーを受け付けます。`Marker` の `x` と `y` は中心を基準とする半ピクセル単位の座標で、範囲は -128 から 127 です。`x` は右向き、`y` は下向きが正です。どちらの軸でも、キャンバスのピクセル座標 `p` に対応するマーカー座標は `2 * p - 128` です。`rotation` は 0 から 15 で、1 回転の 16 分の 1 刻みです。省略可能な `label` はプレーンテキストです。SDK の上限はマーカー 256 個、全ラベルの合計が修正 UTF-8 で 65,535 バイトです。入力が無効な場合は更新を一切送らず `bad_argument` を返します。

表示ごとに別の `Canvas` を使います。`Canvas.new()` は透明な状態で始まります。`Canvas.new(base)` には行順に並べた 16,384 バイトを渡します。`put` と `fill` に `none` を渡すと背景が見えます。バイト値 0–3 は透明色で、248–255 は無効です。`draw` は入力全体を検証してから座標 0–127 に切り詰めます。`packed` はブロックの `map_color` と 0–3 の明るさを組み合わせます。`Palette.from_rgb` にはバイト値 4–247 の順に 244 色を渡します。`nearest` は最大 244 色を調べ、アルファ値が 128 未満なら 0 を返します。

各基本色の明るい段階の色がある場合は、基本色 1 から 61 の順に `Palette.from_bases` に `0xRRGGBB` 形式の値を 61 個渡します。各色の明るさが 4 段階すべて求まります。`0xAARRGGBB` 形式のピクセルを扱う `nearest_argb`、`pack_argb`、`draw_argb` は、既定で `nearest` と同じ固定の RGB の重み（`ColorMatch.Fixed`）を使います。`ColorMatch.RedMean` を選ぶと、比較する 2 色の赤成分の平均に応じて赤と青の重みが変わります。距離が等しい場合は小さい方のバイト値を選びます。

キャッシュを使っても、異なる色を多数含む 128 × 128 ピクセルの精細な画像を変換すると、プラグインの 1 ティック分の予算を超えることがあります。結果を保持できる場合は `on_load` で変換できます。画像を帯状に分割し、複数のティックに分けて変換する方法もあります。

リストを扱う 2 つの操作では最大 16,384 ピクセルを指定できます。描画には正の幅と高さを指定し、キャンバスの外側も含めて各位置に 1 ピクセルずつ行順に渡します。アルファ値が 128 未満の場合はバイト値 0 で背景を隠します。`Palette.argb` と `Patch.argb` はバイト値 0–3 をゼロ、不透明色をアルファ値 255 で出力します。次のプレビューでは地図全体の中央に 8 × 8 のアイコンを置きます。

```calx
import calcite.{AbiError, LiveCtx, LiveMap, Player}
import calcite.maps.{Canvas, ColorMatch, HIGH, Marker, MarkerKind, Palette, packed, send_markers}

pub fn preview(bases: List<u32>, icon: List<u32>) -> List<u32> ! AbiError {
    let palette = try Palette.from_bases(bases)
    var canvas = try Canvas.new()
    _ = try canvas.draw_argb(60, 60, 8, 8, icon, palette, ColorMatch.RedMean)
    return try canvas.snapshot().argb(palette)
}

pub fn highlight(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    _ = try canvas.fill(60, 60, 8, 8, some(try packed(4, HIGH)))
    let patch = canvas.changes() else return
    try patch.send(ctx, try ctx.player_connection(viewer), id, view.scale, (view.flags & 1) != 0)
    canvas.acknowledge(patch)
}

pub fn guidepost(ctx: LiveCtx, viewer: Player, id: i32, view: LiveMap, canvas: mut Canvas) ! AbiError {
    let connection = try ctx.player_connection(viewer)
    let locked = (view.flags & 1) != 0
    let kind = try MarkerKind.named("minecraft:red_x")
    let pins: List<Marker> = [Marker { kind: kind, x: -8, y: 24, rotation: 4, label: some(String("Depot")) }]
    if let patch = canvas.changes() {
        try patch.send_with_markers(ctx, connection, id, view.scale, locked, markers: pins)
        canvas.acknowledge(patch)
    } else {
        try send_markers(ctx, connection, id, view.scale, locked, pins)
    }
}
```

`snapshot()` は表示全体を返します。背景がある場合も、最初にこれを送信してください。`changes()` は変更箇所の間のピクセルも含む 1 つの長方形を返します。キャンバスは保存済みの地図のピクセルを知らないため、背景がなければその部分は透明になります。その長方形の必要な送信をすべてキューに入れたら `acknowledge(patch)` を呼び出します。`changes()` の後に変わったピクセルは未送信のまま残ります。

キャンバスがメモリに残るのは、ライブインスタンスか Wasm プラグインの `Global` の中だけです。通常のネイティブプラグインのメモリは呼び出しのたびに消去されます。その場合はキャンバスを作り直して `snapshot()` を送信してください。

## カスタムペイロードのチャンネル {#custom-payload-channels}

`channel_register(channel, states)` は読み込み時にチャンネルを登録し、`states` が指定するプロトコル状態で開きます。状態ごとに 1 ビットで、`1u32 << PROTOCOL_STATE_LOGIN`、`PROTOCOL_STATE_CONFIGURATION`、`PROTOCOL_STATE_PLAY` です。Calcite は、コンフィグレーションとプレイで開いているチャンネルを、各クライアントがそれらの状態に入るときに `minecraft:register` で通知し、各クライアントが通知したチャンネルを保持します（最大 256 個、それぞれ最大 128 バイト）。

クライアントがプラグインのチャンネルで、そのチャンネルが開いている状態で送ったペイロードは、net スコープの `CALL_KIND_MESSAGE` 呼び出しとして、ペイロードを入力として届きます。プラグイン自身のコンフィグレーションタスクの実行中は、代わりにそのタスクに届きます（下記参照）。誰も登録していないチャンネルのペイロードは、バニラと同じように破棄されます。

ログイン時にはサーバーがペイロードを問い合わせとして送ります。クライアントが拒否した場合は `NetPayload.LoginDeclined`、応答した場合は 0 バイトでも `NetPayload.LoginReply` になります。どちらにもチャンネル名が含まれます。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `channel_register(channel, states)` | 読み込み時に、チャンネルを登録します。名前空間のない名前には `minecraft:` が付きます。同じチャンネルを同じ状態で再度登録しても何も起きません。 | 名前空間付き ID でない名前、状態がない場合、またはログイン、コンフィグレーション、プレイ以外の状態は `bad_argument`。ほかのプラグインのチャンネル、別の状態での同じチャンネル、`minecraft:register`、`minecraft:unregister`、`minecraft:brand`、`velocity:player_info` は `conflict`。読み込み後は `wrong_phase`。 |
| `custom_payload_channel()` | 受信したペイロードの完全なチャンネル名を取得します。数値の宛先とバイト列は変わりません。 | 自分のチャンネルのネットワークメッセージ以外では `wrong_phase`。 |
| `net_payload_kind()` | 入力を変えずに、タスク開始、タスクへの応答、ログイン時の問い合わせ結果、設定中またはプレイ中のメッセージを区別します。 | `wrong_phase` 自分のプラグイン宛てのタスクまたはメッセージ以外の呼び出し。 |
| `custom_payload_send(connection, channel, payload)` | プラグインのチャンネルの 1 つでペイロードを送ります。net の呼び出しでは、呼び出しが戻った後に送られます。 | 1 MiB を超えると `bad_argument`。どのプラグインも登録していないチャンネルは `not_found`。ほかのプラグインのチャンネルは `denied`。net の呼び出しでは、接続の状態で開いていないチャンネルは `wrong_phase`、ほかの接続は `stale_handle`。 |
| `connection_player(connection)` | プレイ中の現在の接続のプレイヤー（ペイロードを送ったプレイヤーなど）を返します。 | プレイ以外では `wrong_phase`。別の接続には `stale_handle`。 |
| `channel_open(channel)` | Bukkit のプラグインメッセージのように、プレイ中のチャンネルをいつでも開きます。同じチャンネルをいくつのプラグインでも開けます。クライアントに知らせ、クライアントが送ったものはプレイヤーのリージョンで `"client_payload"` を発火します。無効化または再読み込みされたプラグインはチャンネルを手放します。 | ID ではない名前では `bad_argument`。読み込み時にプラグインが登録したチャンネル、`minecraft:register`、`minecraft:unregister`、`velocity:player_info` では `conflict`。 |
| `channel_close(channel)` | プラグインが開いたチャンネルを手放します。誰も開いていなくなると、クライアントに知らせます。`channel_open_quietly` で開いたものは、誰にも知らせずに閉じます。 | `channel_open` と同じ。 |
| `channel_open_quietly(channel, at_join)` | `channel_open` と同じようにチャンネルを開きますが、クライアントへの知らせ方は Paper と同じです。Paper に従うプラグイン向けです。開いたときも閉じたときも、誰にも知らせません。`at_join` を付けると、各クライアントに参加時に知らせます。設定中はブランドの直後、プレイ中はログインの直後に、それぞれ `minecraft:register` を 1 つ送り、各 ID のあとに NUL バイトを付けます。付けなければ、どのクライアントにも知らせません。 | `channel_open` と同じ。 |
| `player_send_payload(player, channel, payload)` | プラグインが開いたチャンネルで、呼び出しが終わったあとにプレイヤーへペイロードを送ります。クライアントがチャンネルを知らせていなければ破棄されます。 | 1 MiB を超えると `bad_argument`。退出したプレイヤーでは `stale_handle`。 |

リージョンやグローバルインスタンスからの場合、成功はペイロードがキューに入ったことを意味します。ネットワークは呼び出しの後にそれを送るか、接続がなくなっている、接続の状態でチャンネルが開いていない、またはプレイ中にクライアントがチャンネルを通知していない場合は破棄します。これらの呼び出しには接続の有効なハンドルが必要で、オンラインのプレイヤーについては `player_connection` がそれを返します。現在の接続を表すハンドルはそこでは `stale_handle` で失敗します。

ネット呼び出しはワールドに触れられません。ペイロードに応じてゲーム内で何かをするには、ハンドラーが `connection_player` で送信者を取得し、`message_send` でそのプレイヤーのリージョンにメッセージを送ります（[タスクとメッセージ](tasks-and-messages.md)を参照）。メッセージは呼び出しが成功したときにだけ送られ、リージョンは次のバリアでそれを受け取ります。`@message` 構造体の NBT とチャンネルをそのままペイロードに使えます：`ctx.message_send(MESSAGE_TARGET_PLAYER, player.raw, M.channel(), to_bytes(m.to_nbt()), 0)`。

### フィールドの読み書き {#reading-and-writing-fields}

`calcite.payloads` は、Minecraft の `FriendlyByteBuf`（Yarn の名前では `PacketByteBuf`）と同じ形式でペイロードのフィールドを読み書きします。これにより、プラグインは Mod のクライアント側と通信できます。フィールドは Mod のコーデックと同じ順序で扱ってください。

```calx
import calcite.{AbiError}
import calcite.payloads.{PayloadReader, PayloadWriter}

// Reads what the client's mod sent: a mode, a name and a list of numbers.
fn read_settings(data: own List<u8>) -> (i32, String, List<i32>) ! AbiError {
    var r = PayloadReader.new(data)
    let mode = try r.var_int()
    let name = try r.text(64)
    var numbers = List<i32>()
    for _ in 0..try r.count() {
        numbers.push(try r.var_int())
    }
    try r.finish()
    return (mode, name, numbers)
}

// Makes the answer: whether it was accepted, and why.
fn answer(accepted: bool, why: String) -> List<u8> ! AbiError {
    var w = PayloadWriter.new()
    w.bool(accepted)
    try w.text(why)
    return w.bytes
}
```

フィールドがない場合や不正な場合は `bad_layout`、テキストが UTF-8 でない場合は `bad_utf8` で失敗します。クライアントは何でも送信できるため、ハンドラーでこれらのエラーを受け取り、ペイロードを捨てて 0 を返してください。負のステータスはフォールトとして数えられ、多すぎるとプラグインは無効になります。`count` は、残りのバイトに収まらない長さのリストを拒否します。long なら `count(8)` のように、1 要素の最小バイト数を渡してください。バイトが残っていると `finish` は失敗します。コンフィグレーションタスクの 2 回目以降の呼び出しでは、生の入力がチャンネル名で始まり、`text` で読めます。`NetPayload.TaskReply` では、チャンネルと本体がすでに分かれています。アイテムスタック、テキストコンポーネント、レジストリエントリを読む機能はありません。

名前のない NBT タグは `try r.nbt()` で読み取り、`try w.nbt(value)` で書き込みます。値の型は `std.nbt.Tag?` で、`none` は単独のゼロになります。Mod 側では、`FriendlyByteBuf.readNbt()` が受け付けるのは複合タグか `none` だけです。`ByteBufCodecs.TAG` はどのタグも受け付けますが、`none` は受け付けません。各フィールドの上限は 65536 バイト、4096 タグ、コンテナの入れ子は 32 階層で、混合リストのラッパーも含みます。タグが不正な場合や上限を超える場合、`r.nbt()` は `bad_layout` で失敗し、読み取り位置は変わりません。書き込めないタグの場合、`w.nbt` は `bad_argument` で失敗し、何も追加しません。

## コンフィグレーションタスク {#configuration-tasks}

`config_task_register(name)` は読み込み時にタスクを登録します。ログイン時にはレジストリ同期後にすべてのタスクを登録順に実行し、それぞれの完了を待ちます。

プレイ中のプレイヤーにタスクを 1 つ再実行するには、そのプレイヤーのリージョンまたはサーバースコープで `player_reconfigure(player, task)` を呼びます。`player_admin` と `modded_clients` の両方が必要です。自分のプラグインが登録したタスクを指定します。成功は要求がキューに入ったことを示し、実行されたことはタスク自身の呼び出しでわかります。プレイヤーが手を離せないときは `conflict` を返します。就寝中、メニューを開いている間、カーソル上やクラフトグリッドにアイテムがある間、参加やテレポートの直後が該当します。少し待ってからもう一度呼んでください。プラグインがプロトコルを変換しているクライアントやゲート経由のクライアントには `unsupported` を返し、サーバーが記録中または再生中の場合も同じです。同じティックでプレイヤーが手を離せなくなった場合、別のプラグインが先に要求した場合、サーバーが停止、再起動、レジストリの切り替え中の場合は、ティックの同期点で要求が取り消されることがあります。

プレイヤーはワールドに残り、他のクライアントも参加できます。クライアントが切り替えを確認してレジストリを同期すると、指定したタスクだけが実行されます。`connection_state_write` と `connection_state_read` で以前の実行を記録できます。タスクのコールバックで `config_task_finish` を使って応答します。許可するとクライアントとの最終ハンドシェイクが始まります。拒否、失敗、所有プラグインの無効化や入れ替え、通信全体で 30 秒を超過した場合は切断されます。通常のクライアント確認期限も適用されます。その間プレイヤーは操作できませんがダメージは受けるため、安全なときに実行してください。

タスクは net スコープの `CALL_KIND_CONFIG_TASK` 呼び出しとして始まります。そのターゲットはタスクのハンドルで、入力はクライアントがそれまでに通知したチャンネルを NUL バイトでつないだものです。タスクはその呼び出しの中で完了することも、クライアントを待つこともできます：待っている間、クライアントがプラグインのチャンネルのいずれかで送った各ペイロードは、別の呼び出しとしてタスクに届きます。その入力は、プロトコル文字列としてのチャンネル名（VarInt の長さに続く UTF-8）と、それに続くペイロードです。

30 秒以内に完了しないタスク、または待っている間にプラグインが無効になったタスクは、バニラの非対応クライアントのメッセージでクライアントを切断します。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `config_task_register(name)` | 読み込み時にタスクを登録し、そのハンドルを返します。名前空間のない名前には、プラグインの ID が名前空間として付きます。 | 別の名前空間にある名前、または ID でない名前は `bad_argument`。使用済みの名前は `conflict`。読み込み後は `wrong_phase`。 |
| `config_task_finish(connection, task, accept, reason)` | 接続についてタスクを完了します。`accept` の場合、コンフィグレーションは次のタスクに進みます。そうでなければ、NBT のテキストコンポーネントである `reason`、または `reason` が空ならバニラの非対応クライアントのメッセージでクライアントを切断します。 | その種類のハンドルでない `connection` や `task` は `bad_handle`。このタスク自身の呼び出しの外、呼び出しの対象以外のタスク、または同じ呼び出しでの 2 回目の完了は `wrong_phase`。ほかの接続は `stale_handle`。呼び出しのキューに入った変更が 8 MiB を超えると `budget_exceeded`。 |

## レジストリのリマップ {#registry-remapping}

Mod がレジストリエントリを追加するクライアントは、サーバーと異なる番号を付けることがあります。`registry_remap(connection, registry, mapping)` は、その接続のクライアントが 1 つのレジストリにどう番号を付けるかを Calcite に伝え、それ以降、サーバーがそのクライアントに送る ID は変換されます。`mapping` はリトルエンディアンの `u32` の組の並びで、サーバーの ID、次にクライアントの ID です。含まれていない ID はそのまま送られます。空の mapping は、そのレジストリについての接続のリマップを取り除きます。コンフィグレーションのタスクが、タグを持つレジストリをリマップした場合、クライアントにはタスクの終了時にタグがもう一度送られます。クライアントがプラグイン独自のブロックを知るようになっていれば、それも含まれます。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `registry_remap(connection, registry, mapping)` | 1 つの接続について、レジストリのネットワーク ID をリマップします。パケットの呼び出し以外のどの net の呼び出しでも使えます。 | 不明なレジストリ、8 の倍数でない長さ、2 回含まれたサーバー ID、1 つのクライアント ID に対応付けられた 2 つのサーバー ID、範囲外のクライアント ID、または組が自分たちの間で ID を入れ替えるだけになっていないデータ駆動のレジストリは `bad_argument`。ブロックでは、ブロックでない ID、空気以外のブロックを空気（0）に対応付けた場合、または状態の数が異なるブロックに対応付けた場合も、ブロックが循環して ID を入れ替える場合を除き `bad_argument`。パケットの呼び出しでは `wrong_phase`。ほかの接続は `stale_handle`。 |
| `registry_remap_fallback(connection, registry, mapping)` | 1 つの接続に対して多対一の送信フォールバックリマップ（例: 新しいブロック状態を石へ対応付け）を設定します。`raw_packets` が必要です。`block` では `(server_block_state_id, client_block_state_id)` の組、ほかのレジストリでは `(server_id, client_id)` の組です。空にすると解除します。 | 不明なレジストリ、8 の倍数でない長さ、重複したサーバー ID、範囲外のクライアント ID は `bad_argument`。ほかの接続は `stale_handle`。 |

## データパックのレジストリ {#data-pack-registries}

Mod は、バニラのバイオームやエンチャントのように、サーバーがすべてのクライアントに送る独自のデータパックレジストリを追加できます。Fabric や NeoForge では、Mod が同期するレジストリがこれにあたります。そのようなクライアントは、どのサーバーからもそのレジストリが送られることを前提としており、受け取っていないレジストリで最初の ID を探したときに失敗します。`pack_registry_send(connection, registry, folder)` は、有効なデータパックからそのレジストリを送ります。プラグイン自身の [`data` フォルダー](packaging.md) も含まれます。チャンネルから Mod があると分かるクライアントに対して、コンフィグレーションタスクの中で呼び出してください。

| 呼び出し | 動作 | 失敗するステータス |
| --- | --- | --- |
| `pack_registry_send(connection, registry, folder)` | `mymod:gem_type` のようなレジストリ `registry` を、呼び出しが戻った後に、その呼び出しのカスタムペイロードと順番どおりに送ります。エントリは `data/<namespace>/<folder>/` とその下のフォルダーにある `.json` ファイルです。1 回のコンフィグレーションの中で同じレジストリについて再び呼び出しても、何も起こりません。 | レジストリやフォルダーが名前として使えない場合は `bad_argument`。サーバー自身が送るレジストリは `denied`。コンフィグレーション以外では `wrong_phase`。別の接続は `stale_handle`。呼び出しがキューに入れた変更が 8 MiB を超えると `budget_exceeded`。 |

エントリの ID は、フォルダーと `.json` を除いた `<namespace>:<path>` です。複数のパックに同じファイルがある場合は、最後のパックのものが使われます。エントリは ID 順に並び、クライアントもこの順に番号を付けます。各エントリはファイルの JSON を NBT にしたものです。整数は収まる最小の型、`true` と `false` はバイトになり、null のフィールドは省かれます。Mod のコーデックは、ファイルを読むときと同じようにこれを読みます。JSON でないファイル、リストに null を含むファイル、1 MiB を超えるファイルは除外され、理由がサーバーログに出ます。ファイルのないレジストリは空のまま送られます。

サーバーは、最初のクライアントのときと `/reload` のたびにファイルを読みます。接続中のクライアントは、もう一度コンフィグレーションを通るまで、受け取った内容を保ちます。

## プロトコル変換と接続状態 {#protocol-translation-and-connection-state}

プロトコル変換プラグインは、ハンドシェイクのパケット呼び出し中に `connection_translate(connection, client_protocol, flags)` で接続を引き受けられます（`raw_packets` が必要です）。引き受けると:

- status、login、configuration、play のすべての受信フレームが Calcite のデコード前に `CALL_KIND_FRAME` として届き、Calcite が送るすべての送信フレームもエンコード後に `CALL_KIND_FRAME` として届きます（観察専用パケットや状態遷移パケットも含みます）。
- `target` には `state = target & 0xFF`、`direction = (target >> 8) & 0xFF`（`FrameDirection`: 0 サーバー向け、1 クライアント向け、2 切断、3 許可。`closed` 呼び出しは読み取り専用）、`packet_id = target >> 16` がパックされます。`CALL_KIND_FRAME` 呼び出しが失敗すると、Calcite はフェイルクローズでクライアントを切断します。
- `packet_read()` で本体を読み取り、`packet_cancel()` で破棄し、`packet_replace(data)` で同じ ID のまま本体を置き換え、`frame_replace(packet, data)` で ID と本体の両方を置き換え、`frame_emit(connection, direction, packet, data)` で任意の方向にフレームを追加送信できます（グローバルスコープからも可能）。
- `TRANSLATE_FLAG_BATCH_FRAMES` で接続を取得した変換プラグインには、play でクライアントへ送るパケットがまとめて渡されます（マイナーバージョン 181）。渡されるのは tick の終わりか、クライアントからのパケットのように後に続くべきものがあればその前です。1 回の呼び出しで多くのパケットに答えられます。`frame_next()` は次のパケットに進んでそのターゲットを返し、それまでに呼び出しが行ったことは前のパケットへの答えとして残ります。残りがないとき、または 1 回の呼び出しの時間の 10 分の 1 を使ったときは 0 を返し、残りは別の呼び出しで届きます。Calx プラグインは `calcite.abi.connection_frames` で処理すると、`ConnectionFrames` ハンドラーに対してこれが自動で行われます。答え以外に呼び出しが行うことは、このフラグがない場合より遅れて有効になります。`registry_remap` と `packet_intercept_for` はすでに待っているパケットには効かず、`packet_send` で送るものはそれらの後に続き、`connection_state_write` で保存した内容をほかの呼び出しが読めるのは、それらが渡された後です。古いサーバーはこのフラグに `bad_argument` を返すため、設定する前に `abi_version()` を確認してください。
- オンラインモードの X25519 セッション鍵導出は、クライアントの元のハンドシェイクプロトコル（または `connection_translate` / `connection_protocol_set` で設定された値）を使うため、ハンドシェイク書き換え後も 26.4 (778) クライアントがオンラインモードで参加できます。
- ログイン中の `CALL_KIND_FRAME` 呼び出し（`closed` と `accepted` を除く）では、変換プラグインが `async_http` と `async_sql` を開始できます。`TRANSLATE_FLAG_OWN_LOGIN` を渡すとログインのワイヤ処理全体をプラグインに委ね、Calcite はログインフレームを `CALL_KIND_FRAME` に渡して `connection_set_encryption`、`connection_set_compression`（`frame_emit` と呼び出し順通りに適用）、`connection_login_complete` をプラグインから制御できるようにします。
- ログイン成功の応答を保留するには `TRANSLATE_FLAG_OWN_LOGIN` と `TRANSLATE_FLAG_NOTIFY_ACCEPTED` を併用します。`connection_login_complete` の後、すべての検査と以前の接続の終了待ちが済むと、ログイン状態でパケット ID 0 の `FRAME_DIRECTION_ACCEPTED` が一度呼ばれます。`packet_read()` で確定したプロフィール（`name`、4 整数の `uuid`、任意の `properties` を含む無名 NBT）を読み、構成または確認待ちに入る前に `clientbound` の `frame_emit` で応答します。通知に対応するパケットはなく（`serverbound` の `frame_emit`、`packet_cancel`、`packet_replace`、`frame_replace` は `wrong_phase`）、拒否や途中切断の際は通知されません。
- 1.8 から 26.3 までの正式版では、変換プラグインはログイン時のハンドシェイクで `TRANSLATE_FLAG_LEGACY_LOGIN` を指定できます。プロトコル番号はクライアントが最初に送った値と一致する必要があります。オンラインモードでは Calcite が鍵交換、暗号化、セッションの確認を行います。双方向の `key` パケットは変更せずに通してください。1.19 から 1.19.2 では、Calcite が `hello` の変換前に認証情報を読み取り、署名付きチャレンジと証明書を検証します。圧縮の切り替えとログイン成功応答の変換は引き続きプラグインが担当します。`own_login` とは併用できません。`velocity-forwarding=true` の場合、鍵交換は行われません。Calcite はネイティブのクライアントと同じように `velocity:player_info` の `custom_query` でプロキシにプレイヤーを問い合わせるので、このパケットと応答は変更せずに通してください。1.13 より前のクライアントにはこのパケットがないため、ハンドシェイクの時点で拒否されます。
- `TRANSLATE_FLAG_RESUME` を指定すると、ホットリスタートの間もプレイヤーは接続したままになります（マイナーバージョン 21）。旧プロセスのプラグインは、`on_unload` の後も新しいプロセスが引き継ぐまで変換を続けます。その後、新しいプロセスがクライアントの元のハンドシェイクを自分のプラグインに渡し、このフラグで接続を取得したプラグインが引き継ぎます。最初に届くのは、クライアントのボスバー（`boss_event`）とプレイヤーリスト（`player_info_remove`）を消す `play` のクライアント向けフレームで、その後に `start_configuration` が続きます。それ以前のことでわかるのは、同じ ID のプラグインが旧プロセスで `connection_state_write` により最後に保存した内容だけで、`handshake` の呼び出しから `connection_state_read` で読み取れます。別のバージョンのプラグインが保存したものである場合もあります。続いて、参加するプレイヤーと同じように設定、`login`、ワールドが届きます。設定段階のない 1.20.2 より前のクライアントでは、`start_configuration` とその後のパケットにプラグイン自身が応答し、新しい `login` でクライアントを最初からやり直させる必要があります。接続を取得するプラグインがなければ、接続は閉じられます。このフラグがない場合、サーバーが停止した時点でプレイヤーに再参加を案内します。フラグの有無にかかわらず、サーバーがクラッシュすると取得済みの接続は閉じられ、プレイヤーは再参加できます。
- `connection_state_read` と `connection_state_write` は接続ごとに最大 256 KiB のプラグイン専用状態を保持し（切断時に解放）、`connection_info` は接続とサーバーのプロトコルメタデータ（接続のライブハンドルを含む）を返し、`connection_mods` はクライアントが入れていると言う mod を返し、`connection_disconnect` は状態に応じた切断パケット（ハンドシェイク時の独自拒否を含む）を送り、`config_read` は net スコープで動作し、`status_ping` は `protocol` フィールドを書き換えられます。
- 1.8 などの古いクライアントの一部は、乗っているものの移動をサーバーに任せます。現在のクライアントは自分で動かして `move_vehicle` を送信します。`connection_server_steers(connection, true)` を呼ぶと、引き受けた接続について Calcite がその移動を行います。プレイヤーが操縦するウマ、ラクダ、ブタ、ストライダー、オウムガイ、ハッピーガスト、ボート、いかだは、最後の `player_input` のキー、視線、騎乗ジャンプ（`player_command`）に従って、現在のクライアントが動かすのと同じように動きます。動きは、それが見えるほかの全員と同じようにそのプレイヤーにも送られ、それに対する `move_vehicle` は無視されます。play 中に、たとえば clientbound の `login` のフレームから呼び出してください。設定するまでは無効で、再設定するか接続が閉じるまで保たれます。ほかの接続には影響しません。
- `connection_clicks_by_item(connection, true)` は、アイテムのコンポーネントをサーバーと同じ形で伝えられない、引き受けたクライアント向けです。`container_click` は変更した各スロットにクライアントが持つ内容を伝え、Calcite は異なるスロットをすべて再送します。これを有効にすると、設定も削除もされたコンポーネントがないクリック内のスタックは、アイテムと個数だけで比較されます。そのため、エンチャントされたスタックや名前付きのスタックがクリックのたびに再送されることはありません。正しいハッシュを渡せるスタックはそのまま渡し、渡せないスタックではすべて省いてください。一つでもあるスタックは、これまでどおり完全に比較されます。どちらの場合もサーバーは自身のスタックを動かし、古い状態 ID のクリックにはメニュー全体が返されます。play 中に呼び出してください。設定するまでは無効で、再設定するか接続が閉じるまで保たれます。
- `connection_use_once(connection, true)` は、知らないブロックやアイテムの代わりに別のものを見せられている、引き受けたクライアント向けです。1 回のクリックは最大 4 回の使用からなります。ブロックまたはエンティティへのメインハンド、メインハンド単独、続いてもう一方の手で同じ順です。サーバーと同じバージョンのクライアントは、最初に受け付けられた使用で止まります。何も起きなかったと考える古いクライアントは続けるため、飾り壺にエンダーパールを入れた直後にもう 1 つ投げたり、ハニカムで銅に錆止めをした直後にもう一方の手の松明を置いたりします。これを有効にすると、受け付けられた使用より後の使用は何もせず、クライアントにはインベントリとクリックしたブロックが再送されます。メニューが開いている間、もう一方の手のスロットは `set_player_inventory` で送られます。何も受け付けられなければ、次の使用の番になります。移動やティック終了も含め、クライアントが送るものはすべてそのまま渡してください。腕振りとサーバーへの応答以外のもの、または 1 ティックを超える経過（プラグインが API 1.179 以降向けにビルドされていて、ブロックまたはエンティティへの使用の後に腕振りさえなければ 10 ティックを超える経過）でクリックは終わります。例外は、1.17 から 1.20.6 のクライアントが `use_item` の直前に送る、位置を繰り返すだけの移動（何かに乗っている間はどの位置でもよい）です。腕振りを省く場合は、その位置で代わりに `client_tick_end` を送ってください。腕振りは、クライアント自身のゲームがクリックを受け付けたことを示すものだからです。play 中に呼び出してください。設定するまでは無効で、再設定するか接続が閉じるまで保たれます。
- `connection_loads_pack(connection, on)` は、Calcite 自身が提示しないリソースパックを読み込む、取得済みのクライアント向けです。1.12.2 までのゲームはパックを読み込む間止まり、keep-alive に応答しません。クライアントがパックを受け入れると言ったときと、ダウンロードが終わったと言ったときにオンにすると、`resource-pack-load-seconds` の間は何も応答しなくてもかまいません。再び応答したらすぐにオフにしてください。Calcite がそのようなゲームに提示するパックには必要ありません。
- `connection_resend(connection)` は、プレイ中にリソースパックを受け入れたときなど、これ以降同じブロックやアイテムの見せ方が変わる、引き受けたクライアント向けです。Calcite は、クライアントがすでに持っているチャンクを、受け取るペースで、まだ届いていないチャンクの後に、近いものから順にもう一度送信します。それぞれはほかのものと同じようにフレームとして届くので、現在の見せ方で変換してください。その間もクライアントはチャンクを持ち続け、その中の変更や動きはこれまでどおり送信されます。そのため、チャンクが届くまでは、その中に両方の見せ方で変換されたブロックが見えることがあります。インベントリと、開いているメニューのアイテムはすぐに送信されます。エンティティは再送されません。play 中に、変更ごとに一度だけ呼び出してください。まだ残っている間に呼び出すと、最初からやり直すためです。
- `connection_resend_chunk(connection, chunk_x, chunk_z)` は、変更されたブロックの一覧よりもチャンク全体を受け取るほうがよい、引き受けたクライアント向けです。1.13.2 までのゲームは `section_blocks_update` のブロックごとに光を自分で計算するため、地面よりずっと高い場所に大きな床ができると数秒間止まりますが、チャンクには光が含まれています。その変更をキャンセルしてこの関数を呼び出し、チャンクが届いたら変換してください。呼び出し前の変更が光に反映されるのを待つため、たいていは数 tick 以内に届き、送信時点までの変更がすべて含まれています。
- `connection_resend_light(connection, chunk_x, chunk_z, lowest_section, highest_section)` は、知らないブロックの代わりに別のブロックを見せている、引き受けたクライアント向けです。クライアントは変更されたブロックの周りの光を自分で計算するため、光を出さないブロックとして見せたランプは、チャンクがもう一度届くまで暗いままになります。そのような変更を変換するときに、隣のチャンクも含め、光が届くチャンクごとに、光が届くセクションを指定してこの関数を呼び出してください。サーバーの光が計算され次第、たいていは次の tick に、その光を持つ `light_update` がクライアントに送信されます。キャンセルするものはありません。
- `TRANSLATE_FLAG_CONNECTION_HEAP` を渡すと（ネイティブ Calx SDK プラグイン専用。その他のランタイムや `calcite_sdk_frame_root` を持たない C プラグインには `unsupported` を返します）、引き受けた各接続の `CALL_KIND_FRAME` 呼び出しをプラグインの `heap-mb` 上限に従う接続ごとの永続ヒープで実行します。フレームは `ConnectionFrames` ハンドラーとともに `calcite.abi.connection_frame` で処理します。SDK は最初のフレームでハンドラーを作成して後続フレームで再利用し、切断、障害、プラグインのアンロードまたは無効化時にその接続のヒープを解放します。フレームを一度も処理していない接続の切断では接続ヒープを割り当てません。サーバー全体で同時に保持できる永続接続ヒープの数は、ゲームポートが受け入れる接続数と同じ `max-players` + 256 個です。ただし、ワールド生成やほかのプラグインの分を残すため、最大 768 個です。上限を超えた接続はプラグインに障害を加えたり無効化したりせず、警告ログを出してフェイルクローズで切断します。最初の接続はすぐにログに記録し、その後 1 分間の接続は件数を 1 行にまとめて記録します。

独自のブロック、メニュー、ペイロードを持つ Mod のサーバー側には、通常 [live インスタンス](live-instance.md#clients-with-the-mod)が必要です。クライアントがプラグインの名前空間の任意のチャンネルで送るものも受け取ります。

リファレンス（英語）：[ネットワーク](../../../../../docs/plugins/api/net.md)。
