---
title: プロバイダー
description: パーミッションチェックや地形などのゲームシステムを、プラグインが対象ごとに引き継ぐ方法。
---

# プロバイダー

プロバイダーは、プラグインが引き継げるゲームシステムです。パーミッションチェック、地形生成、モブの AI などがあります。プラグインは `@override` 関数でプロバイダーを取得します。するとサーバーは、そのシステムが行う操作ごとに、操作の ID と入力のバイト列を渡してその関数を呼び出し、返されたバイト列を使います。

```calx
import calcite.{RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "ranks")
pub struct Ranks {
    check: Check
}

// Builders may use builders.* nodes and nobody may use /gamemode. Every other
// node keeps its default.
@override("permissions", replace: true)
pub fn check(_ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> {
    if op != 0 or input.len() < 8 { return [2] }
    let node = String.from_utf8(input[8..]) else return [2]
    if node.starts_with("builders.") { return [1] }
    if node == "minecraft.command.gamemode" { return [0] }
    return [2]
}
```

`@override("name", target:, replace:, priority:, ops:, stages:)` は `fn(ctx, op: u32, input: List<u8>) -> List<u8>` に付けます。この関数は `AbiError` で失敗してもかまいません。`op` は下の表にある操作の ID で、`input` は入力の残りの部分です。`target` は `minecraft:overworld` などの取得の対象で、既定値はすべてを表す `*` です。`replace: true` はシステムを置き換えます。これがない場合の取得はラップとなり、システムより先に実行され、各操作を `provider_call_next` で次に渡します。`"permissions"` と `"auth"` はラップを受け付けません。`"worldgen"` は、[ワールド生成](worldgen.md)のとおり、`stages:` で指定したチャンクのステージに対してだけラップを受け付けます。許可されていないラップは失敗するため、プラグインは読み込まれません。`ops:` は、[戦闘](#combat)のとおり、`"combat"`、`"block_rules"`、`"fluid_rules"`、`"loot"`、`"pathfinding"`、`"spawning"` または `"trades"` の取得を一部の操作に限定します。

プロバイダーの取得には `providers` 権限が必要です。`require-trusted-plugins=true` では、サーバー管理者がプラグインを信頼するか、権限を付与する必要があります。

```toml
# plugins/capabilities.toml
[plugins.ranks]
grant = ["providers"]
```

## 優先されるプラグイン {#who-wins}

複数のプラグインが同じシステムと対象を取得した場合、`priority` が最も高いものが優先され、同じなら先に読み込まれたプラグインが優先されます。`"permissions"`、`"worldgen"`、`"mob_ai"`、`"combat"`、`"block_rules"` では、サーバー管理者が `plugins/overrides.toml` で優先するプラグインを指定できます。

```toml
permissions = "ranks"

[worldgen]
"*" = "terrain"
"minecraft:overworld" = "alpine"
```

ディメンションへの指定は `*` への指定より優先されます。取得していないプラグインを指定した場合は、ログに記録されて無視されます。例外があります。`permissions` の指定が有効で、どのプラグインも権限の管理を引き受けない場合、Calcite は権限プロバイダーが無効になった場合と同じ制限を適用します。起動時にこの状態になると、Calcite はログに警告を記録します。指定を修正したらサーバーを再起動してください。他のプラグインが引き受けた場合は、これまでどおり優先度で決まります。Calcite は起動時と、権限管理を引き受ける、継続する、または手放すプラグインの再読み込み時にこの指定を確認します。

`"worldgen"` では、すでにワールドのチャンクの一部を置き換えた取得が、優先度のより高い取得よりも優先されます。`plugins/overrides.toml` がそこで別のプラグインを指定している場合、ワールドのジェネレーターの一覧を消去するまでサーバーは起動しません。[ワールド生成](worldgen.md)を参照してください。

## 呼び出し {#calls}

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `provider_claim(provider, target, mode, priority)` | 取得。プラグインの読み込み中に `@override` が代わりに行います。 | `providers` がなければ `missing_capability`。ホストがルーティングしないプロバイダー、`worldgen` 機能なしの `"worldgen"`、`feature_types` 機能なしの `"feature"`、バニラのタイプに対する `"feature"` の取得、`*` かゴールセレクターも Brain も持たない種類に対する `"mob_ai"` の取得、`*` かモブでない種類に対する `"pathfinding"` または `"physics"` の取得、`*`、`minecraft:player`、モブの種類のいずれでもない対象に対する `"combat"` の取得、`*` に対する `"block_rules"` の取得、`*` またはサーバーが問い合わせないテーブルに対する `"loot"` の取得、またはそれぞれの節に書かれていない対象に対する `"spawning"`、`"fluid_rules"`、`"recipes"`、`"trades"` の取得は `unsupported`。`auth` 権限なしの `"auth"`、またはサーバー管理者がそのために設定していないプラグインからの `local:identity` は `denied`。`"permissions"`、`"auth"`、`"worldgen"`、`"feature"` のラップ、対象が名前空間付き ID でない `"feature"`、すべて以外を対象とする `"permissions"`、すべてと `local:identity` 以外を対象とする `"auth"`、対象が `*` でも名前空間付き ID でもない `"worldgen"` または `"combat"`、対象が名前空間付き ID でない `"mob_ai"`、`"pathfinding"`、`"physics"`、`"block_rules"`、`"loot"`、`"recipes"` は `bad_argument`。同じ対象への 2 回目の取得と、すでに取得しているプラグインがある `"auth"` は `conflict`。読み込み後は `wrong_phase`。 |
| `worldgen_claim(target, mode, priority, stages)` | 取得。マスク `stages` に含まれるワールド生成のステージをラップするか、置き換えます。`@override` の `stages:` が代わりに行います。 | [ワールド生成](worldgen.md#when-it-runs)を参照してください。 |
| `provider_call_next(provider, input)` | `input` で実行した、現在の操作に対する次のレイヤーの出力。`provider` はその呼び出しの対象の取得です。[ラップ](#wraps)を参照してください。 | 取得自身の呼び出しの外、`"mob_ai"` の `goal` の呼び出しの中、または 1 つの操作の中での 2 回目の呼び出しは `wrong_phase`。`"mob_ai"` と `"block_rules"` の操作では、`provider_call_next` と `provider_call_vanilla` をそれぞれ 1 回実行できます。ほかのプロバイダーの操作では、2 つのうちどちらか一方だけを 1 回実行できます。自分の取得以外を指定した呼び出しや、プラグインが無効になった次のレイヤーは `stale_handle`。`"permissions"`、`"auth"`、ストレージの取得は `unsupported`。その操作の入力全体ではない入力は `bad_layout`。`"loot"`、`"pathfinding"`、`"recipes"`、`"spawning"`、`"trades"`、`"worldgen"` は、その操作自身の入力をそのまま渡した場合だけ受け付けます。深さの上限を超えると `denied`。[ラップ](#wraps)のとおり `budget_exceeded` または `service_failed`、および次のレイヤー自身のエラー。 |
| `provider_call_vanilla(provider, input)` | 連鎖の残りを飛ばした、現在の操作に対するバニラの出力。 | 次のレイヤーによるエラーを除いて `provider_call_next` と同じ。 |
| `provider_claim_ops(provider, ops)` | なし。[戦闘](#combat)のとおり、`"combat"`、`"block_rules"`、`"fluid_rules"`、`"loot"`、`"pathfinding"`、`"recipes"`、`"spawning"`、`"trades"` または `"worldgen"` の取得を `ops` が示す操作（それぞれ `1 << op`）に限定します。`@override` の `ops:` が代わりにこの呼び出しを行います。`"worldgen"` だけは自分で呼び出してください。 | ほかのプロバイダーの取得は `unsupported`。取得でないハンドルは `bad_handle`。0 またはプロバイダーにない操作のビットは `bad_argument`。ほかのプラグインの取得は `stale_handle`。読み込み後は `wrong_phase`。 |
| `permission_invalidate()` | なし。キャッシュされたパーミッションの応答がすべて失効し、オンラインのプレイヤーに新しいコマンドツリーが送られます。プレイヤーのランクが変わった後に呼び出してください。 | このプラグインが使用中のパーミッションプロバイダーでない場合、またはパーミッションチェック中に呼び出した場合は `denied`。 |
| `goal_remove(target, selector, goal, priority)` | なし。[モブのゴール](#mob-goals)のとおり、モブの種類のゴールからゴールを取り除きます。 | `providers` がなければ `missing_capability`。どのバニラのゴールにもない名前は `not_found`。村人など、ゴールで動くモブでない種類は `unsupported`。0 と 1 以外のセレクター、`*` や名前空間付き ID でない対象、-1 より小さい優先度は `bad_argument`。以前の変更が扱っているゴールは `conflict`。読み込み後は `wrong_phase`。 |
| `goal_move(target, selector, goal, priority, to)` | なし。ゴールに優先度 `to` を与えます。 | `goal_remove` と同じで、0 より小さい `to` は `bad_argument`。 |
| `goal_add(target, selector, priority, flags, every_tick)` | ゴールのハンドル。ゴールの `goal` 呼び出しの対象です。プラグインの読み込み中に `@goal` が代わりに作ります。 | `not_found` を除いて `goal_remove` と同じで、0 より小さい優先度や、1、2、4、8 の合計でない flags は `bad_argument`。 |
| `path_malus_set(target, path_type, malus)` | なし。[経路のコスト](#path-costs)のとおり、モブの種類の経路タイプに対するマルスを設定します。 | `providers` がなければ `missing_capability`。モブでない種類は `unsupported`。`*` や名前空間付き ID でない対象、存在しない経路タイプ、有限でないか -1 より小さいマルスは `bad_argument`。以前の変更が設定したマルスは `conflict`。読み込み後は `wrong_phase`。 |
| `path_block_type_set(state, path_type)` | なし。ブロックステートに経路タイプを与えます。 | `providers` がなければ `missing_capability`。どのブロックにもないステートや、ブロックがそれ自体では持てない経路タイプは `bad_argument`。以前の変更がタイプを与えたステートは `conflict`。読み込み後は `wrong_phase`。 |

## 認証 {#authentication}

`providers` と `auth` を持つプラグインのうち、1 つだけが置き換えモードで `auth` を取得できます。対象が空か `*` の場合は、オフラインモードでの直接ログインだけを扱います。同じマシンでプレイヤーを認証するブリッジには `local:identity` を指定します。

有効にするには、`calcite.properties` でプラグイン ID を `trusted-plugins` に追加し、`local-identity-provider` に同じ ID を指定します。空欄にするとブリッジは無効です。`calcite.properties` では `velocity-forwarding=false` のまま、`server.properties` で `online-mode=true` にします。`server-ip` は空欄にするか、`127.0.0.1` または `0.0.0.0` を指定します。プロキシやゲートを介したり、待ち受けソケットを引き継いだりせず、Calcite が直接ポートを開く必要があります。プロバイダーが有効で Java の TCP ポートが判明していれば、`server_started` の `game_port` にその番号が入ります。

この経路を使うのは、名前がピリオド (`.`) で始まり、接続元が `127.0.0.1` またはその IPv4 射影 IPv6 アドレスで、送信元ポートが 0 以外の場合だけです。通常の Java ログインでは引き続き Mojang が認証します。ローカルログインでは `login` に `bridge=1`、`bridge_id`、`peer_port` が加わります。一度だけ使える `bridge_id`、名前、送信元ポートを、ブリッジが認証したセッションと照合してください。ループバックアドレスだけでは本人確認はできません。

戻る前に `connection` を渡して [`auth_complete`](api/net.md#auth_complete) を呼ぶか、1 を返して後のグローバルコールバックで `token` を使います。承認するには `name`、`uuid` (整数 4 個)、`properties` リストを含む無名の NBT コンパウンドを渡します。ローカルプロフィールの名前はログイン名と完全に一致し、UUID の上位 64 ビットは 0、下位 64 ビットは 0 以外である必要があります。拒否時には指定した `reason` が送られます。判定がない場合や、障害やタイムアウトが起きた場合はどちらのログインも拒否します。ローカルログインではプロバイダーが利用できない場合も拒否します。BAN、ホワイトリスト、定員、重複ログインのチェックも行われます。

`calcite.properties` の `plugin-auth-timeout-ticks` の既定値は 100 ティック (20 TPS で 5 秒) です。判定を延期しても通常のログイン期限は延びません。

ホワイトリストが原因で認証済みのローカルプレイヤーが参加できない場合、Calcite はコンソールと追加権限を持つプレイヤーに `/whitelist add .Guest#0123456789abcdef` を提案できます。クリックするとコマンドが入力されるので、名前を確認してから送信してください。通常の権限と `command_preprocess` が適用されます。承認後、プレイヤーに再接続を依頼してください。

申請できる名前は `.` の後に ASCII の英数字、アンダースコア、ハイフンを 1～15 文字続けたものです。申請は最大 64 件まで、それぞれ 5 分間メモリに保持されます。末尾のコードは 1 件の申請を識別します。`/whitelist add .Guest` では、一意に特定できる有効な申請または接続中の認証済みゲストを指定できます。キャッシュされた名前だけでは追加できません。`/whitelist remove .Guest` は記号を含む登録名全体を大文字と小文字を区別せずに照合します。複数の候補に一致すると失敗します。

Java のチャットセッションを持たない認証済みローカルブリッジだけが `calcite:local_chat_v1` に 空白だけではない UTF-8 のプレーンテキスト (UTF-16 で 1～256 コード単位) を送れます。コマンド、送信者、署名は指定できません。通常のチャットと同じ拒否判定、フィルタリング、`player_chat`、スパムチェックが適用されます。変換したチャットには既定で `[ブリッジ]` が付き (`calcite.properties` で `local-identity-chat-tag=false` にすると非表示)、Java プレイヤーの署名は付きません。

## パーミッションチェック {#permission-checks}

`"permissions"` プロバイダーは、プラグインからのものもバニラのコマンドからのものも含め、すべての `permission_check` に応答します。操作 0 の `check` は、リトルエンディアンの `u64` としてプレイヤーのハンドルを受け取り、続いて UTF-8 のノードを受け取ります。戻り値は 1 バイトです：1 は許可、0 は拒否、2 は判断なしで、その場合はノードの既定値が適用されます。

チェック中、プロバイダーはチェック対象のプレイヤーしか読み取れません。`player_location` と `player_game_mode` はそのプレイヤーについて応答し、ほかのプレイヤーのハンドルは `stale_handle` になります。チェック結果は、そのティックの残りの間、リージョン内でキャッシュされます。プロバイダーがティック予算の 90% を使い切った場合やチェックが失敗した場合は、ノードの既定値を使わずに拒否します。プロバイダーが無効になった場合や、有効な ID を指定しても候補がいない場合は、サーバーが再起動するか別のプラグインが引き継ぐまでレベル 4 の OP だけが従来使えたノードの権限を保持します。`calcite.properties` で `plugin-permission-fallback=true` にすると、各ノードの既定値が適用されます。既定値が `nobody` のノードは誰にも付与されません。

## モブの AI {#mob-ai}

`"mob_ai"` プロバイダーは、あるモブの種類の AI を置き換えるか、[ラップ](#wraps)のとおりラップします。対象は `minecraft:zombie` などの種類の ID です。ゴールで動くモブでは、その AI はゴールです。村人やピグリンのように Brain で動くモブでは、Brain のティックです。このページで「モブのゴールが実行される」と書いているところでは、Brain で動くモブの場合は Brain が実行されます。モブの移動、乗り物の操縦、ゴールで動くモブのセンサーの実行は、バニラが引き続き行います。エンダードラゴンは取得できません。

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "homing")
pub struct Homing {
    zombies: Zombies
}

// Zombies walk to the middle of the world and wait there, looking at it.
@override("mob_ai", target: "minecraft:zombie", replace: true)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    if op != 1 or input.len() < ENTITY_SNAPSHOT_SIZE { return [] }
    let me = EntitySnapshot.read(input, 0)
    let mob = Entity { raw: me.entity }
    let dx = me.x - 0.5
    let dz = me.z - 0.5
    if dx * dx + dz * dz < 4.0 {
        try ctx.mob_stop(mob)
    } else {
        try ctx.mob_navigate(mob, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    try ctx.mob_look_at(mob, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    return []
}
```

各ティックで、プロバイダーは取得したモブごとに 2 回呼び出されます。

- `sense`（op 0）は、どのエンティティも動く前に、モブの `EntitySnapshot` を受け取って呼ばれます。読み取りだけを行います。見えるモブはそのティックの `sense` 呼び出しが始まった時点の状態で、何かを変更する関数は `wrong_phase` を返します。返した最大 4 KiB のデータは `act` に渡されます。Wasmtime 上、またはサンドボックスでソースからビルドした場合、`sense` はワーカー上で、プラグインが使用中のメモリではなく、読み込み時の登録から作った専用のインスタンスまたはヒープで実行されることがあります。そのため、`act` が `sense` から必要とするものはすべて戻り値に含める必要があり、乱数は言語自身のものではなく `random_u64` から得る必要があります。
- `act`（op 1）は、モブ自身の番の最初に、その時点のスナップショットと、それに続けて `sense` が返したデータを受け取って呼ばれます。下の命令は呼び出しが成功した場合にだけ適用され、種類ごとに最後の命令だけが有効です。そのため、1 回の `act` で `mob_stop` の後に `mob_navigate` を呼ぶと `mob_navigate` として扱われます。

`sense` が失敗した、スキップされた、4 KiB を超えるデータを返した、またはその後に死んだモブは、そのティックに `act` を受けません。どちらの呼び出しでも `entity_snapshot` と `entities_in_box` はモブを読み取り、`random_u64` はバニラの乱数とは別の、プラグイン専用のストリームから値を引くので、記録は同じように再生されます。`plugins/overrides.toml` の `[mob_ai]` は、`"minecraft:zombie" = "homing"` のように種類をプラグインに指定します。取得が変わるのはティックの間だけです。使用中のプラグインが無効になると、そのモブは次のティックまで命令のないままそのプラグインに取得され、その後、次の取得がその種類を引き継ぐか、モブは元のゴールに戻ります。

どちらの呼び出しでも、`block_get`、`blocks_read`、`world_top_y` で、モブのワールドの呼び出し元リージョン内のブロックを読み取れます。`sense` ではどのエンティティも動く前のブロック、`act` ではモブの番が始まった時点のブロックで、それまでの番による変更を含みます。`blocks_read` は最大 4,096 ブロックで、たとえば 16×16×16 の立方体です。リージョン外では `out_of_region` を、チャンクが完全に読み込まれていなければ `not_found` を返します。[ワールドとブロック](worlds-and-blocks.md#blocks)を参照してください。

命令はすべてそのモブ自身に対するものです。

| 命令 | 動作 | 適用 |
| --- | --- | --- |
| `mob_navigate` または `mob_stop` | ある地点まで歩くか、経路を捨てます。 | ゴールが動くはずだったタイミング。 |
| `mob_look_at` | 頭をある地点に向けます。 | ゴールが動くはずだったタイミング。 |
| `entity_set_velocity` | 移動量を設定します。 | ゴールが動くはずだったタイミング。 |
| `mob_set_target` | ターゲットを取るか、外します。攻撃できないターゲットではターゲットなしになります。死んだエンティティ、クリエイティブモードかスペクテイターモードのプレイヤー、ガスト、アイアンゴーレムが攻撃しない相手、飼いならされたモブの飼い主がそれにあたります。飼い主のいるモブは、飼いならされたオオカミが飼い主のために取るものしかターゲットにしません。飼い主、クリーパー、ガスト、同じ飼い主の飼いならされたオオカミ、ほかの飼いならされた動物や馬、飼い主が傷つけられないプレイヤーは対象外で、飼い主がオフラインの間はどのプレイヤーも対象外です。取れないターゲットでも `ok` が返り、ターゲットなしになります。ヤギをターゲットにするよう命じられたクリーパーは、バニラと同じく元のターゲットを保ちます。 | ゴールが動くはずだったタイミング。 |
| `mob_attack` | 近接ゴールと同じように、ターゲットにできて、届く範囲にあり、見えているエンティティを殴ります。ターゲットにできない相手や、届かない、見えない相手でも `ok` が返り、何も殴りません。ホストは攻撃の間にクールダウンを入れません。攻撃力のない種類のモブ（ウシやウマなど）は `unsupported` になり、何も傷つけない最小のスライムも同じです。攻撃力はあってもバニラでは近接攻撃をしないモブ（ガーディアン、エヴォーカー、イリュージョナー、ウィッチ、ウィザー、オウム、ウサギなど）はその攻撃力で殴り、スライムとマグマキューブは自分の大きさの分で殴ります。クリーパーは腕を振るだけでダメージを与えません。命令されたマグマキューブの攻撃は自分の大きさの分だけで、触れたときに加わる 2 は加わりません。 | ゴールが動くはずだったタイミング。 |
| `entity_damage` | `/damage` と同じようにダメージを与えます。攻撃するモブを指定するとそのモブからのダメージになります。 | 呼び出しが戻るとき。 |
| `entity_heal` | 回復させます。 | 呼び出しが戻るとき。 |
| `entity_add_effect` または `entity_remove_effect` | `/effect give` と同じように効果を与えるか、取り除きます。効果ごとに別の種類として数えます。 | 呼び出しが戻るとき。 |

呼び出しが戻るときに適用される命令は、それぞれの最後の呼び出しの順に適用され、ある命令でモブが死ぬと、ほかの命令はどれも適用されません。ターゲットや攻撃者は同じリージョンにいるモブかプレイヤーです。別のリージョンにいれば `out_of_region`、もういなければ `stale_handle`、モブ自身をターゲットにすると `bad_argument` になります。プラグインのダメージも、プラグインが命じた攻撃も、どのプレイヤーの手柄にもなりません。プレイヤーや、飼い主のいる飼いならされた動物や馬を攻撃者にすると `bad_argument` になり、プラグインが種類を置き換えている飼いならされたオオカミが与えたものも、飼い主の手柄にはなりません。ラップだけの場合は、オオカミへの命令による攻撃だけが飼い主の手柄になりません。最近 100 ティック以内にプレイヤーが傷つけたモブは、バニラの `/damage` と同じく、そのプレイヤーのキルとして数えられます。

イベント、タスク、コマンドからも、プラグインが AI を置き換えたモブを含め、モブに `mob_navigate`、`mob_stop`、`mob_look_at`、`mob_set_target`、`mob_attack` を命じられます。同じ種類の命令が重なった場合はプロバイダーの命令が優先されます。[モブへの命令](entities.md#mob-orders)を参照してください。

どのプラグインもその種類を置き換えなくなったとき、または別のプラグインが引き継いだとき、そのモブは次のティックの始めにプラグインが与えたターゲットを外します。それまでは、ティックの途中で無効になったプラグインも命令なしで取得を保ちます。種類のラップだけが変わった場合は、ゴールが動き続けるため、何も外しません。プラグインが与えた効果は、`/effect give` と同じように残ります。

`sense` は[読み取り専用のサービス](services.md)を呼び出せます。`act` は `act_services` のサービスも呼び出せます。レコードとモブへの指示は `act` が成功したときに確定します。

### ラップ {#wraps}

`replace: true` のない `"mob_ai"` の取得は、種類の AI を置き換えずにラップします。各ティックで、種類の取得は 1 つの連鎖として実行されます。まずラップが `priority` の高い順に、同じなら先に読み込まれたプラグインから実行され、次に[優先されるプラグイン](#who-wins)のとおりに優先される置き換え、最後にバニラの AI が続きます。`[mob_ai]` の指定は置き換えを選ぶだけで、ラップには影響しません。ホストは最初のレイヤーを呼び出し、各レイヤーの `sense` と `act` は呼び出しを次に渡せます。

- `provider_call_next(claim, input)` は次のレイヤーの同じ op を `input` で実行し、その出力を返します。`claim` はその呼び出しの対象の取得で、`input` は先頭に op を含む入力全体です。レイヤーが受け取ったままでも、変更したものでもかまいません。
- `provider_call_vanilla(claim, input)` は連鎖の残りを飛ばして、バニラのものを実行します。
- バニラの `sense` は何も返さず、バニラの `act` はモブのゴールを実行します。

ホストは入力と出力をそのまま渡します。2 つの関数はそれぞれ 1 つの op の中で 1 回だけ実行され、2 回目の呼び出しは `wrong_phase` を返します。どちらも呼び出さないレイヤーは、そこで連鎖を終えます。

`@override` を使うと、取得の部品はこの 2 つを、関数が受け取った op と入力の残りを取る関数として持ちます。

```calx
import calcite.{AbiError, ENTITY_SNAPSHOT_SIZE, Entity, EntitySnapshot, RegionCtx, Vec3}
import calcite.attrs.{override, plugin}

@plugin(id: "watchers")
pub struct Watchers {
    zombies: Zombies
}

// Zombies keep their goals, but look at the middle of the world.
@override("mob_ai", target: "minecraft:zombie")
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let out = try Zombies.call_next(ctx, op, input)
    if op == 1 and input.len() >= ENTITY_SNAPSHOT_SIZE {
        let me = EntitySnapshot.read(input, 0)
        try ctx.mob_look_at(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y + 1.5, z: 0.5 })
    }
    return out
}
```

ゴールは、各レイヤーの命令の中で、連鎖がバニラに達した位置で実行されます。それより前に出した命令はゴールの実行前に、後に出した命令はゴールの実行後に適用されます。たとえば `provider_call_next` の前の `mob_set_target` は、バニラの近接ゴールがそのまま使うターゲットになり、後の `mob_look_at` は `LookAtPlayerGoal` より優先されます。前後それぞれで、種類ごとに最後の命令だけが有効です。ダメージ、回復、効果は、どこで出されたものでも、最初のレイヤーの `act` が戻るときに適用されます。連鎖がバニラに達しない場合、そのティックにはゴールは実行されず、動作中のゴールはティックも停止もせず、そのままの状態で残ります。プラグインが `goal_add` で追加したゴールは、種類のゴールと一緒に実行されます。

レイヤーの呼び出しは、サービスの呼び出しと同じく、[サービス](services.md#time)の規則に従って呼び出し元の時間で動きます。呼び出し元に 1 ms の予備より多くの残りがある間だけ始まり、上限は自分の予算と、呼び出し元の残りからその予備を引いたもののうち小さいほうで、止められた呼び出しや遅れて終わった呼び出しは `budget_exceeded` または `service_failed` で取り消されます。違いは、レイヤーの時間はそのレイヤー自身のもので、自分のティック予算から出され、呼び出し元には数えられないことです。責任があるのは時間を超えたレイヤーだけです。時間内に終わった内側のレイヤーは、その後で外側のレイヤーが時間を超えても責任を問われません。

呼び出しが失敗した、フォールトした、または時間切れになったレイヤーは、そのステータスを呼び出したレイヤーに渡し、その命令は破棄されます。呼び出したレイヤーは、たとえば `provider_call_vanilla` で処理を続けられます。呼び出しの連鎖は、サービスと同じく最大 4 段までです。5 つより多いレイヤーの連鎖では、5 番目のレイヤーから次への呼び出しは `denied` を返します。

ティックの途中でレイヤーのプラグインが無効になると、そのレイヤーに届く呼び出しは `stale_handle` を返します。次のティックからは、置き換えの場合と同じく、連鎖はそのレイヤーなしで実行されます。

パーミッションプロバイダーもレイヤーになれます。連鎖の上流で実行中である、または自分の `act` の中から問い合わせているプラグイン自身であるために今は応答できないチェックは、ノードの既定値を受け取ります。この値はほかの応答と同じく、そのティックの間キャッシュされます。そこで自分の応答が必要なプロバイダーは、ホストに問い合わせず、自分の状態に保持してください。

## Brain のスケジュール {#brain-schedules}

読み込み時に `brain_sensor_edit` と `brain_behavior_edit` を使うと、村人など Brain を持つモブの既存項目を削除したり並べ替えたりできます。AI の登録は不要です。行動の位置はアクティビティ内で指定します。

## モブのゴール {#mob-goals}

プラグインは、ゴールで動くモブの種類の AI を取得しなくても、そのゴールを変えられます。`goal_remove` でバニラのゴールを取り除く、`goal_move` で別の優先度を与える、`goal_add` で独自のゴールを追加する、の 3 つです。`goal_add` は `@goal` が代わりに呼び出します。どれも `providers` 権限が必要で、プラグインの読み込み中にしか使えません。変更はその種類のすべてのモブに適用されます。それ以降に作られるモブには最初から、すでに読み込まれているモブには次のティックから適用されます。

```calx
import calcite.{AbiError, Entity, EntitySnapshot, GOAL_PHASE_CAN_CONTINUE, GOAL_PHASE_CAN_USE, GOAL_PHASE_START, GOAL_SELECTOR_GOALS, GlobalCtx, RegionCtx, Vec3}
import calcite.attrs.{goal, plugin}
import calcite.kit.{Part}

@plugin(id: "homebound")
pub struct Homebound {
    edits: Edits
    go_home: GoHome
}

// Zombies don't break doors, and look around before they stroll.
pub struct Edits {}

impl Part for Edits {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.goal_remove(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("BreakDoorGoal"), -1)
        try ctx.goal_move(String("minecraft:zombie"), GOAL_SELECTOR_GOALS, String("RandomLookAroundGoal"), 8, 6)
    }
}

// A zombie more than 32 blocks from the middle of the world walks back, unless a goal
// with a lower number, such as its attack at 2, holds its legs.
@goal("minecraft:zombie", priority: 4, flags: 1)
pub fn go_home(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool ! AbiError {
    let far = me.x * me.x + me.z * me.z > 1024.0
    if phase == GOAL_PHASE_CAN_USE or phase == GOAL_PHASE_CAN_CONTINUE {
        return far
    }
    if phase == GOAL_PHASE_START {
        try ctx.mob_navigate(Entity { raw: me.entity }, Vec3 { x: 0.5, y: me.y, z: 0.5 }, 1.0)
    }
    return false
}
```

ゴールは、`RandomStrollGoal` のように、パッケージを除いたバニラのクラス名で指定します。種類のゴール（`GOAL_SELECTOR_GOALS`、0）かターゲットゴール（`GOAL_SELECTOR_TARGETS`、1）のうち、その種類がゴールを追加するときの優先度で指定し、-1 はすべての優先度を表します。

- どのバニラのゴールにもない名前は、打ち間違いなので `not_found` を返します。
- その種類が追加しない名前や、ある状態でしか追加しない名前も受け付けます。たとえば `BreakDoorGoal` は、ドアを壊せるゾンビだけが追加します。こうした変更は、その種類がゴールを追加する場所すべてに適用されます。武器や難易度が変わってモブがゴールを追加し直す、後からの追加にも適用されます。
- このプラグインかほかのプラグインの以前の変更がすでに扱っているゴールを、同じ優先度で、またはどちらかが -1 で変更すると `conflict` を返します。そのため、先に読み込まれたプラグインがそのゴールを持ち続けます。1 つのゴールへの 2 つの変更が組み合わさることはありません。
- ほかのゴールが持つ優先度へ移したゴールは、その種類がゴールを追加する順番の中で元の位置を保ちます。これはセレクターがゴールに問い合わせる順番です。同じ優先度の 2 つのゴールでは、その種類が先に追加したほうに先に問い合わせます。バニラと同じく、ゴールが動作中のゴールのコントロールを奪えるのは自分の優先度の数値のほうが小さいときだけなので、同じ優先度のゴールどうしは置き換わりません。

取り除いたゴールはリストに残りますが、開始することはなく、乱数も引かないため、ほかのゴールはそのゴールがない場合と同じように動きます。変更が適用されたときに動作中のゴールは、モブの次の完全なゴールティックで、そのゴール自身の `stop` によって止まります。

`@goal(target, priority:, flags:, targets:, every_tick:)` は `fn(ctx: RegionCtx, phase: u32, me: EntitySnapshot) -> bool` に付けます。この関数は `AbiError` で失敗してもかまいません。ゴールは種類自身のゴールの後に、0 以上の `priority` で追加されます。`flags` はゴールが取るコントロールの合計で、1 が移動、2 が視線、4 がジャンプ、8 がターゲットです。`targets: true` にするとターゲットゴールに追加します。`every_tick: true` にすると毎ティック動きます。バニラのゴールの多くは 2 ティックごとに動きます。複数のプラグインが 1 つの種類に追加したゴールは、読み込み順に並びます。

ゴールのセレクターは、`"mob_ai"` の op 2 `goal` を通じて、ゴールのハンドルを対象として関数を呼び出します。`"mob_ai"` の取得は必要ありません。`phase` は次のいずれかで、`me` は呼び出し時点のモブです。

| フェーズ | 値 | 呼ばれるとき | 応答 |
| --- | --- | --- | --- |
| `GOAL_PHASE_CAN_USE` | 0 | 動作していない間、2 ティックごとの完全なゴールティックのたびに呼ばれます。各コントロールが空いているか、より大きい数値の動作中のゴールが持っている場合に限ります。 | 開始するかどうか。 |
| `GOAL_PHASE_CAN_CONTINUE` | 1 | 動作中、完全なゴールティックのたびに呼ばれます。 | 続けるかどうか。 |
| `GOAL_PHASE_START` | 2 | 開始するとき。 | 読み取られません。 |
| `GOAL_PHASE_STOP` | 3 | 止まるとき。いいえと答えた、ほかのゴールがコントロールを奪った、またはモブが乗り物に乗ったときのようにコントロールが無効になった場合です。 | 読み取られません。 |
| `GOAL_PHASE_TICK` | 4 | 動作中、2 ティックごと、`every_tick` があれば毎ティック。 | 読み取られません。 |

呼び出しはモブの番の途中にサーバーのスレッドで実行され、できることはフェーズによって異なります。

- `can_use` と `can_continue` は、`sense` と同じく読み取りだけを行います。`block_get`、`blocks_read`、`world_top_y`、`entities_in_box`、`entity_snapshot`、`random_u64` が使えます。何かを変更する関数は `wrong_phase` を返します。
- `start`、`stop`、`tick` では、さらに `mob_navigate`、`mob_stop`、`mob_look_at`、`entity_set_velocity`、`mob_set_target`、`mob_attack` でモブを動かせます。これらは `act` の命令と同じく、呼び出しが戻るときに、種類ごとに最後のものだけが適用されます。`entity_damage`、`entity_heal`、`entity_add_effect`、`entity_remove_effect` は `wrong_phase` を返します。
- `mob_set_target` と `mob_attack` では、モブの追跡範囲内のどのモブでも指定できます。モブのターゲット、モブを傷つけたモブ、その種類が狩るモブ以外のモブは、`entities_in_box` と同じく、このティックでどのエンティティも動く前の状態で読まれます。範囲外のモブを指定すると、`mob_set_target` はターゲットを外し、`mob_attack` は何もしません。
- どのフェーズでも、ブロックは呼び出し時点の状態で、このティックのそれまでの番による変更を含みます。一方、`entities_in_box` とほかのモブのハンドルからは、このティックでどのエンティティも動く前のモブが見えます。`goal_remove`、`goal_move`、`goal_add` は `wrong_scope` を返し、プレイヤーを変更する関数やペイロードを送る関数は `wrong_phase` を、`service_call` は `denied` を返します。

フォールトした呼び出し、時間切れになった呼び出し、エラーを返した呼び出しは、`can_use` と `can_continue` ではいいえと答え、ほかのフェーズでは何もしません。プラグインが応答できない `stop` では、ゴールが移動のコントロールを持っていればモブの経路を捨て、ターゲットのコントロールを持っていればターゲットを外します。ティックの途中で無効になったプラグインには、それ以上何も問い合わせず、次のティックまでいいえと答えたものとして扱います。次のティックでその変更は元に戻ります。取り除いたゴールは戻り、移したゴールは元の優先度に戻り、プラグイン独自のゴールは `stop` を呼ばずに取り除かれます。そのゴールが動作中だったモブは、上と同じように経路とターゲットを捨てます。`"mob_ai"` の取得がある種類は、[ラップ](#wraps)のとおり、取得の連鎖がバニラに達した場合にだけ、プラグインのゴールも含めてゴールを動かします。そのため、バニラを呼び出さない置き換えの下では決してゴールを動かしません。

プラグインのゴールを持つ種類は、ゴールが各モブの番の途中でプラグインを呼び出すため、ワーカースレッドでは動かず、サーバーのスレッドだけで動きます。プラグインのゴールにはティック時間がかかります。すぐに答えるゴールを持つゾンビ 200 体と、ほかのモブ 400 体では、1 つのリージョンで 1 ティックあたり 3.7 ms、4 つのリージョンに分けると 1.9 ms 増えました。ゴールを取り除いたり移したりするだけなら、種類はワーカースレッドで動き続けます。

## 経路のコスト {#path-costs}

プラグインは、経路探索を取得しなくても、モブの経路のコストを変えられます。`path_malus_set` はモブの種類の[経路タイプ](../../../../../docs/plugins/api/types.md#pathtype)に対するマルス（バニラの `setPathfindingMalus`）を設定し、`path_block_type_set` は経路探索がブロックステートに与える経路タイプを指定します。どちらも `providers` 権限が必要で、プラグインの読み込み中にしか使えません。

```calx
import calcite.{AbiError, GlobalCtx, PATH_TYPE_DAMAGING, PATH_TYPE_WATER, REGISTRY_BLOCK, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "thorns")
pub struct Thorns {
    paths: Paths
}

// Zombies keep out of water, and every mob's paths keep a block away from thorns.
pub struct Paths {}

impl Part for Paths {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.path_malus_set(String("minecraft:zombie"), PATH_TYPE_WATER, -1.0f32)
        let thorns = try ctx.registry_register(REGISTRY_BLOCK, String("thorns"), try nbt(#"{template: "minecraft:dead_bush"}"#))
        let state = try ctx.block_states_register(thorns, try nbt(#"{}"#))
        try ctx.path_block_type_set(state, PATH_TYPE_DAMAGING)
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

ブロックの登録には `registries` 権限も必要です。

- マルスはその種類のすべてのモブに適用されます。それ以降に作られるモブには最初から、すでに読み込まれているモブには次のティックから適用されます。種類自体のマルスよりも、またモブのゴールやナビゲーションが後で加える変更（飼い主についていくオオカミの水のマルスなど）よりも優先されます。-1 はその経路タイプのブロックに経路を通さず、0 は何も加えず、それより大きい値はそのブロックに入る一歩ごとにその値を加えます。
- ブロックステートの経路タイプは、次のティックからすべてのモブに適用されます。周りの開けたブロックはバニラと同じようにそのステートからタイプを受け取り、`damaging` のステートの隣は `damaging_in_neighbor` になります。そのコストは、マルスで変えない限り 8 です。ステートに与えられるのは、ブロックがそれ自体で持てるタイプだけです：`blocked`、`open`、`drop_down`、`powder_snow`、`fence`、`lava`、`water`、`rail`、`fire`、`damaging`、`door_open`、`door_wood_closed`、`door_iron_closed`、`leaves`、`sticky`、`avoid_in_air`、`damage_cautious`。
- バニラのステートの ID は `block_state_resolve` で（`minecraft:short_grass` など）、プラグイン自身のブロックのステートの ID は `block_states_register` で得られます。
- 同じ種類と経路タイプに対する 2 つ目のマルスや、同じステートに対する 2 つ目の経路タイプは、このプラグインからでもほかのプラグインからでも `conflict` を返すので、先に読み込まれたプラグインの設定が残ります。
- どの経路探索もプラグインを呼び出さないので、モブはワーカースレッドで探索を続け、記録は同じように再生されます。
- モブはすでに見つけた経路を次の経路を探すまで使い続けるので、変更もその取り消しも、それ以降にモブが見つける経路にだけ影響します。

プラグインが無効になるか、その変更を行わなくなったバージョンにリロードされると、変更は次のティックで元に戻ります。モブは、ゴールが加えた変更を含めて種類のマルスに戻り、ステートは本来の経路タイプに戻ります。

## 戦闘 {#combat}

`"combat"` プロバイダーは攻撃の数値を計算します。防具、耐性、エンチャント、ウィッチ自身の耐性がダメージをどれだけ残すか、攻撃を受けたエンティティのダメージクールダウンに対して攻撃がどう扱われるか、そして攻撃を受けたエンティティをどう押し出すかです。対象は攻撃を受けたエンティティの種類で、`minecraft:zombie` や `minecraft:player` のように指定するか、すべての種類なら `*` です。ある種類に対するプラグインの取得は、その種類について、同じプラグインの `*` の取得の代わりになります。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{override, plugin}
import std.bytes.{f32_le, put_f32_le}

@plugin(id: "tough")
pub struct Tough {
    zombies: Zombies
}

// Zombies take half the damage vanilla leaves them.
@override("combat", target: "minecraft:zombie", replace: true, ops: 1)
pub fn zombies(ctx: RegionCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let vanilla = try Zombies.call_vanilla(ctx, op, input)
    var out = List<u8>()
    put_f32_le(mut out, f32_le(vanilla, 0) / 2.0f32)
    return out
}
```

攻撃は 3 つの操作を呼び出します。

- `invulnerability`（操作 2）は、攻撃が攻撃を受けたエンティティのダメージクールダウンに当たったときに呼ばれます。`CooldownOut` で答えます。攻撃を無視するか、前回の攻撃を超えた分のダメージとして数えるか、全体として数えて新しいクールダウンを始めるかのいずれかです。
- `damage`（操作 0）は、攻撃が数えられたときに呼ばれます。衝撃吸収と体力に向かうダメージを、リトルエンディアンの `f32` で答えます。
- `knockback`（操作 3）は、攻撃が攻撃を受けたエンティティを押し出すたびに呼ばれます。ダメージそのものによる押し出し、攻撃の追加の押し出し、なぎ払い攻撃の押し出し、武器による飛び道具の押し出し、そして盾が一部を防いだ攻撃でプレイヤーが受ける押し出しです。爆発も、押し出す生きているエンティティごとにこの操作を呼び出します。入力の `KnockbackIn` は、どの押し出しか、その強さ、攻撃を受けたエンティティがどれだけ耐えるか、そしてその向きを示します。バニラがランダムに決める向きは、すでに決められています。攻撃を受けたエンティティの新しい速度を `Vec3` で答えます。

操作 1 の `attack_strength` はプレイヤーとモブの近接攻撃で、対象の被ダメージ処理が始まる前に呼ばれます。対象ではなく攻撃側の種類のチェーンを使います。`damage` は計算済みの基礎ダメージを置き換えます。別に計算されるエンチャントの追加ダメージはバニラのままです。プレイヤーでは `sweep` と `critical` がなぎ払いとクリティカルの判定を上書きし、なぎ払いは置き換え後の基礎ダメージを使います。モブにはその判定がないため、両方のフィールドが入力で 0 になり、応答の値は無視されます。各操作の入力と出力のバイト列は[プロバイダーリファレンス](../../../../../docs/plugins/api/providers.md#combat)にあります。

`sweep`（操作 5）は、条件を満たす副対象ごとにバニラの順序で、攻撃側のチェーンで実行されます。対象を除外するか、エンチャントと攻撃強度の補正前のなぎ払いの基本ダメージを置き換えられます。対象の追加、PvP とチームの規則の回避、ノックバックの変更はできません。防具立てでは、当たるかどうかの判定だけを使います。

操作 4 の `shield` は、使用条件の確認後、アイテムが消耗する前に、防御側プレイヤーのチェーンを使います。盾が防ぐダメージと、攻撃側の武器が盾を無効化する基本時間を変更できます。消耗、攻撃側の反応、押し出し、クールダウン、効果音はサーバーが処理します。

各操作は、攻撃を受けた種類の連鎖を実行します。まず種類と `*` に対するラップが `priority` の高い順に、同じなら先に読み込まれたプラグインから実行され、次に[優先されるプラグイン](#who-wins)のとおりに選ばれた置き換えが 1 つ（その操作を含む種類そのものへの取得があればその中から、なければ `*` への取得から）、最後にバニラが続きます。`plugins/overrides.toml` の `[combat]` は、`"minecraft:zombie" = "tough"` のように、種類または `*` に置き換えを指定します。種類への指定は、その種類そのものを取得しているプラグインがなければ `*` への取得の中から選び、`*` への指定は、そのプラグインが別に取得している種類には適用されません。レイヤーは、部品の `call_next` か `call_vanilla` のどちらか一方で、変更の有無にかかわらず操作の入力全体を渡して、操作を 1 回だけ次に渡します。2 回目の呼び出しは `wrong_phase` になります。バニラの答えはその入力だけから計算されるので、ラップは次に渡す内容を変えることで攻撃を変えられます。`@override` の `ops:`、または `provider_claim_ops` は、取得を一部の操作（それぞれ `1 << op`）に限定します。それ以外の操作では、連鎖はその取得がないものとして実行されます。

操作は攻撃の途中にサーバーのスレッドで実行され、読み取りだけを行います。何かを変更する関数は `wrong_phase` を返し、`service_call` と `event_fire` は `denied` を返します。入力にある、攻撃を受けたエンティティの `EntitySnapshot` と `DamageSource` は、その攻撃自身のライブの値です。それ以外のエンティティの読み取りはライブではありません。`entity_snapshot`、`entities_in_box`、プレイヤーの読み取りからは、攻撃を受けたエンティティのワールドが、ティックの開始時点、つまりそのパケットより前の状態で見えます。RCON コマンドのようなティックの間のタスクでの攻撃なら、そのタスクの開始時点の状態です。ティックの間にタスクの外でプラグインが行った変更によって起きた攻撃なら、その変更が適用される時点の状態です。ティックの中で先に動いた攻撃者は、その時点にいた場所で読まれ、投射物は見つかりません。その後にリスポーン、ディメンションの移動、参加をした攻撃者は、`DamageSource` では今のハンドルで示されます。`entity_snapshot` はそのハンドルをまだ知らないため、`stale_handle` を返します。ティックの中でリロードがあった後は、エンティティはリロードが終わった時点の状態で読まれます。ブロックの読み取りは、[モブのゴール](#mob-goals)と同じく、攻撃の時点のライブの値です。`random_u64` はバニラの乱数とは別の、プラグイン専用のストリームから値を引くので、記録は同じように再生されます。

呼び出しがフォールトした、時間切れになった、エラーを返した、または範囲外の答えを返した場合、その攻撃にはバニラの答えが使われます。最初のレイヤーのプラグインがティック中に無効になった操作も同じです。後のレイヤーが失敗した場合、そのレイヤーに操作を渡したレイヤーは答えを受け取らず、状態を受け取ります。フォールトした、範囲外の答えを返した、自分の時間を超えた場合は `service_failed`、渡したレイヤーの時間が尽きた場合は `budget_exceeded`、そのプラグインがティック中に無効になった場合は `stale_handle`、それ以外は返したエラーです。その後、渡したレイヤーが自分で答えるか失敗します。範囲外とは、4 バイトでない、または負、NaN、無限大の `damage` の答え、あるいは `CooldownOut` でない、未知の結果を持つ、クールダウンが 0 から 1200 ティックの範囲外の `full` である、または `last_hurt` 以下のダメージに対する `excess` である `invulnerability` の答え、あるいは `Vec3` でない、または NaN、無限大、どちらかの向きに 10 を超える成分を持つ `knockback` の答えです。

`damage`、`invulnerability`、`knockback` のいずれかについて取得が対象とする種類のモブは、ダメージを受けると番の途中でプラグインを呼び出すため、ワーカースレッドでは動かず、サーバーのスレッドだけで動きます。そのため、これらの操作を対象とする `*` の取得は、そのプラグインがこれらの操作をどれも含めずに別に取得している種類を除き、生きているモブをすべてサーバーのスレッドにとどめます。サーバーは、そのような取得をするプラグインごとに、読み込み時にログを 1 行記録します。代わりに変更する種類を取得するか、`*` の取得を `ops:` で、モブをとどめない操作に限定してください。`minecraft:player` の取得はどのモブもとどめません。

モブをサーバーのスレッドに移すと、ドロップの ID やシードなど、その効果の順序がほかのリージョンのモブに対して変わることがあります。そのため、どのレイヤーも各操作を変えずに渡し、どの攻撃もバニラの答えになる場合でも、パケットはプラグインなしで動かした場合と異なることがあります。ワーカーが 1 つでも複数でも、また再生でも同じです。`mob_ai` の取得も同じようにモブを移します。

## ブロックのルール {#block-rules}

`"block_rules"` プロバイダーは、バニラまたはカスタムのブロックの挙動を引き継ぎます。対象はブロックの ID で、`minecraft:redstone_lamp` のように指定するか、カスタムブロックの ID です。`*` は `unsupported` で失敗します。すべてのブロックに対する取得は、隣接更新のたびにプラグインを呼び出すことになるからです。プラグインは、別のプラグインが追加するカスタムブロックを、そのプラグインが後から読み込まれる場合でも取得できます。すべてのプラグインが読み込まれた後にどのブロックも指さない対象は、何も取得しません。

```calx
import calcite.{AbiError, BLOCK_RULE_ACTION_KEEP, BlockRuleAnswer, RegionCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "steady")
pub struct Steady {
    lamps: Lamps
}

// Redstone lamps stay as they are when a block beside them changes.
@override("block_rules", target: "minecraft:redstone_lamp", replace: true, ops: 1)
pub fn lamps(_ctx: RegionCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    return BlockRuleAnswer { action: BLOCK_RULE_ACTION_KEEP }.encode()
}
```

`neighbor_changed`（操作 0）は、バニラの `neighborChanged` が実行される場所で実行されます。取得したブロックの隣のブロックが変わったとき、あらゆる種類の隣接更新で呼ばれ、石のようにバニラの高速経路が飛ばすブロックでも呼ばれます。入力は `BlockNeighborCall` で、`BlockRuleAnswer` で答えます。

- `vanilla`：取得がない場合と同じく、ブロック自身のコードが実行されます。カスタムブロックでは、テンプレートのコード、続いてその `neighbor` コールバックです。
- `keep`：何も実行されず、ブロックはそのままです。カスタムブロックの `neighbor` コールバックも実行されません。
- `set`：ブロックは、フラグ 3 の `setBlock` と同じように答えの状態になり、コールバックを含め、ほかには何も実行されません。

`random_tick`（操作 1）は `BlockTickCall` を受け取り、同じ `BlockRuleAnswer` を返します。もともとランダムティックの対象となる状態に対してのみ実行されます。カスタムブロックでは、`vanilla` の場合に限りテンプレートに続いて `random_tick` コールバックが実行されます。流体のランダムティックは、ヒット時点の状態に基づいて別に実行されます。

`redstone_power`（操作 2）は対象ブロックの弱い信号または直接信号を読み取ります。入力は `BlockPowerCall` で、`face` は読み取り元からブロックへの方向、`direct` は弱い信号なら 0、直接信号なら 1 です。0 から 15 のリトルエンディアン `i32` を 1 つ返します。取得しても、信号源や導体かどうかは変わらず、ワールド生成時には呼ばれません。この操作だけを取得するには、`ops: 4` を渡すか、読み込み時にマスク 4 で `provider_claim_ops` を呼び出します。

各操作の入力と出力のバイト列は[プロバイダーリファレンス](../../../../../docs/plugins/api/providers.md#block_rules)にあります。

各操作は、ブロックの連鎖を実行します。まずラップが `priority` の高い順に、同じなら先に読み込まれたプラグインから実行され、次に[優先されるプラグイン](#who-wins)のとおりに選ばれた置き換えが 1 つ、最後にバニラが続きます。`plugins/overrides.toml` の `[block_rules]` は、`"minecraft:redstone_lamp" = "steady"` のように、ブロックに置き換えを指定します。レイヤーは、部品の `call_next` と `call_vanilla` をそれぞれ最大 1 回だけ呼び出せます。隣接更新に対するバニラの答えは `vanilla` で、ブロックのコードは連鎖が戻った後に実行されます。信号に対するバニラの答えは、連鎖にもう一度入らずに、ブロックの現在のバニラの信号を読み取ります。すべての操作を次に渡す連鎖は何も変えません。ティックでは、その開始時点で有効なプラグインの取得が実行されます。

操作は更新の途中にサーバーのスレッドで実行され、読み取りだけを行います。何かを変更する関数は `wrong_phase` を返し、`service_call` と `event_fire` は `denied` を返します。ブロックの読み取りは、更新の時点のワールドのライブの値です。`random_u64` はバニラの乱数とは別の、プラグイン専用のストリームから値を引くので、記録は同じように再生されます。

呼び出しがフォールトした、時間切れになった、エラーを返した、または範囲外の答えを返した場合、その更新または信号の読み取りにはバニラの答えが使われます。隣接更新での範囲外とは、`BlockRuleAnswer` として正しくない、未知のアクションを持つ、またはサーバーにない状態への `set` である答えです。信号では、0 から 15 の `i32` 1 つ以外のすべてです。プラグインのティックの予算が尽きると、回路はティックの途中でバニラの信号に戻ることがあります。

## 流体のルール {#fluid-rules}

`minecraft:water` または `minecraft:lava` を取得します。水没したブロック内の水も対象です。マスクの `1` は `scheduled_tick`、`2` は `spread`、`3` は両方をラップまたは置換します。呼び出しは現在のワールドを読み取れますが、変更はできません。

`scheduled_tick` は予定されていた流体がその位置に残っている場合にだけ実行されます。バニラに任せるか、そのティック中はセルを変えないか、流量の減衰、傾斜の探索距離、基本遅延、水源の生成を上書きできます。`spread` は選ばれた位置に流体を置く直前に実行されます。拒否すると、その位置への配置だけを取りやめ、別の位置は探しません。

バニラへの委譲はワールドを変更せず、目印を返します。サーバーは最終結果を一度だけ適用し、失敗や無効な結果にはバニラの処理を使います。チャンクの後処理、気泡柱、溶岩のランダムティック、エンティティに作用する水流はこのプロバイダーを呼び出しません。

## 経路探索 {#pathfinding}

モブの種類ごとに `pathfinding` を置換またはラップできます。`provider_claim_ops` で `find_path`、`node_cost`、または両方を選びます。`find_path` は件数フィールドなしで、1 件以上の目標を連続した `BlockPos` として受け取ります。目標が 1 つの場合のレイアウトは変わりません。置換経路の最後の地点にマンハッタン距離で最も近い目標を採用し、同距離なら入力で先の目標を選びます。`node_cost` は引き続き単一目標の探索にのみ適用します。

`find_path` は順番に並べた `BlockPos` の経由点を返し、経路がなければ空の応答を返します。次の取得に委譲するには、元の入力で `provider_call_next` を呼びます。`provider_call_vanilla` と、最後の取得での `provider_call_next` は、経路ではなくバニラを示すマーカーとして 1 バイトの 0 を返します。プラグインはこのマーカーをそのまま返すか置き換えられますが、バニラの経路を調べたり変更したりすることはできません。連鎖の終了後、最終応答がマーカーの場合、呼び出しがフォールトした場合、または応答が無効な場合、サーバーはカスタムコストなしのバニラ探索を 1 回だけ実行します。有効な置換では探索を実行しません。`node_cost` は `find_path` が処理しない探索のコストだけを決めます。候補ノードのバニラのマルスを置き換え、負の答えでノードは通行不可になります。

## プロバイダー {#providers}

各プロバイダーには、必要な機能が示されています。プラグインは機能に依存する前に `has_feature` で確認できます。

| プロバイダー | 機能 | 操作 | 対象範囲 |
| --- | --- | --- | --- |
| `"worldgen"` | `worldgen` | 0 `stage`、1 `spawn_position`、2 `locate_structure`、3 `init`、4 `shutdown`、5 `locate_biome`、6 `base_height` | ディメンションのチャンク生成（全体またはステージ単位）。[ワールド生成](worldgen.md)を参照してください。 |
| `"chunk_storage"` | `dynamic_worlds` | 0 `load`、1 `save`、2 `flush` | チャンク全体を扱う古いストレージ操作。取得はできません。プラグインがワールドのストレージを提供するには、代わりに `storage_claim` を使います。そのストア内のファイルには `storage_file_read_at`、`storage_file_write_at`、`storage_file_size` を使えます。`storage_current_handle` は、どのストレージ呼び出しでもストアハンドルを返します。[チャンクストレージ](../../../../../docs/plugins/STORAGE.md)を参照してください。 |
| `"mob_ai"` | `providers` | 0 `sense`、1 `act`、2 `goal` | モブの種類ごとの AI。読み取り専用のフェーズと、変更を行うフェーズに分かれます。プラグインが追加するゴールも含みます。 |
| `"pathfinding"` | `providers` | 0 `find_path`、1 `node_cost` | モブの経路探索とノードのコスト。 |
| `"spawning"` | `providers` | 0 `natural`、1 `special`、2 `spawner_block`, 3 `trial_spawner`, 4 `caps`, 5 `raid_wave`, 6 `spawner_minecart` | 自然スポーンと特殊スポーン。 |
| `"combat"` | `providers` | 0 `damage`、1 `attack_strength`、2 `invulnerability`、3 `knockback`, 4 `shield`、5 `sweep` | ダメージ、防具、エンチャント、ノックバック、なぎ払い攻撃、盾、ダメージクールダウン。[戦闘](#combat)を参照してください。 |
| `"physics"` | `providers` | 0 `move` | プロバイダーがクレームしたサーバー制御の Mob の、衝突判定前の移動。 |
| `"block_rules"` | `providers` | 0 `neighbor_changed`、1 `random_tick`、2 `redstone_power` | カスタムブロックとバニラのブロックの挙動。[ブロックのルール](#block-rules)を参照してください。 |
| `"fluid_rules"` | `providers` | 0 `scheduled_tick`, 1 `spread` | 水と溶岩の予定された拡散。[流体のルール](#fluid-rules)を参照してください。 |
| `"loot"` | `providers` | 0 `roll` | ルートテーブルの抽選。[戦利品](#loot)を参照。 |
| `"recipes"` | `providers` | 0 `match` | レシピの照合と結果。[レシピ](#recipes)を参照。 |
| `"trades"` | `providers` | 0 `offers` | 村人と行商人の取引内容。 |
| `"auth"` | `providers`, `auth` | 0 `login` | [オフラインでの直接ログインと信頼されたローカル認証](#authentication)。 |
| `"permissions"` | `providers` | 0 `check` | パーミッションチェック。 |
| `"view"` | `providers` | 0 `chunk`、1 `entity` | 各プレイヤーに送る内容。プレイヤーごとのブロックや変装に使います。 |
| `"feature"` | `feature_types` | 0 `place` | データパックの地物で使う、プラグインの地物タイプ。[地物タイプ](worldgen.md#feature-types)を参照。 |

各操作の入力と出力のバイト列は[プロバイダーリファレンス](../../../../../docs/plugins/api/providers.md)にあります。

現在ルーティングされるもの：`"auth"`、`"block_rules"`、`"combat"`、`"feature"`、`"fluid_rules"`、`"loot"`、`"mob_ai"`、`"pathfinding"`、`"permissions"`、`"physics"`、`"recipes"`、`"spawning"`、`"trades"`、`"worldgen"`。ほかのプロバイダーの取得は `unsupported` で失敗するため、それに対する `@override` を持つプラグインは読み込まれません。これらのプロバイダーの操作はすべて呼び出されます。`stages:` なしで行った `"worldgen"` の取得は、`terrain` ステージだけを対象にします。

`natural` は `minecraft:monster` などのモブ分類を、`special` は `minecraft:phantom`、`minecraft:patrol`、`minecraft:cat`、`minecraft:zombie_siege`、`minecraft:wandering_trader` を対象にします。両操作はバイナリ NBT リスト（空なら抑制）か、バニラに任せるバイト `0` を返します。`provider_claim_ops` で `caps` を有効にすると、分類ごとの全体、リージョン、ローカルの上限を上書きできます。`minecraft:spawner` または `minecraft:trial_spawner` を対象に、周期や試行を委譲、スキップ、または SpawnData を置換できます。チャンク生成時のスポーンは対象外です。

`spawner_minecart`（操作 6、API 1.126）を使うには `minecraft:spawner_minecart` を個別に登録します。サーバーは周期が来ると `SpawnCount` 回の試行を始める前に一度だけ問い合わせます。`cart` は同じブロック内のトロッコも区別できる、この呼び出し用のハンドルです。エンティティへのアクセス権は付与されません。保存しないでください。`world` はディメンション、`pos` はトロッコがあるブロックを示します。バイト `0` は `spawn_data` を使い、`1` は待ち時間をリセットせず全試行をスキップします。SpawnData 複合タグを返すとその周期だけ置き換えます。応答が不正な場合や種類が不明またはプレイヤーの場合は元のデータを使います。

`raid_wave` は `minecraft:raid` を対象にします。選んだブロックで構成を抽選する前に一度呼ばれます。委譲はモブではなくバニラのマーカーを返します。スキップは一ウェーブとして数え、通常のカウントダウンを維持します。追加して騎乗させる騎手も含め、種類、難易度、ウェーブ、ボーナスごとの上限でリスト全体を検証します。選んだブロック内で高さはバニラのままです。襲撃状態、ボスバー、不吉な予感、隊長、襲撃者とウェーブの管理はサーバーに残ります。

巡回隊を置き換えると、最初に受理されたピリジャーが隊長になり、サーバーはピリジャーにバニラの巡回設定を適用します。行商人を置き換えると、受理された行商人ごとに拠点を設定し、リードでつながる 2 頭のラマの出現場所を探し、行商人の出現確率をリセットします。

`"physics"` は、取得した種類のサーバー制御 Mob が自力で移動するとき、衝突判定の前に `move` を呼び出します。バニラの Mob の種類を個別に取得します。ラップは優先度順、同順位なら読み込み順で実行され、その後に選ばれた置き換えが実行されます。読み取り専用の呼び出しには現在の Mob のスナップショットと予定変位が渡されます。各軸で最大 10 ブロックの有限ベクトルを返すか、元の変位を変更せずに委譲します。不正な応答ではバニラに戻ります。衝突、落下ダメージ、ブロック効果、プレイヤー・乗り物・投射物の移動はバニラのままです。

## 戦利品 {#loot}

プロバイダー 8 の操作 0 (`roll`) は、プラグインが取得したルートテーブルをサーバーが抽選した後に呼ばれます。`minecraft:gameplay/piglin_bartering` や `minecraft:entities/blaze` のように、完全な ID でテーブルを 1 つ指定します。ラッパーは優先度の降順、同順位なら読み込み順に実行され、その後に選ばれた置換が実行されます。

サーバーは問い合わせる前に抽選するため、取得してもバニラの乱数の引き方は変わりません。元の入力で一度だけ委譲できます。`provider_call_next` は次の層かバニラへ進み、`provider_call_vanilla` は抽選済みのスタックを返します。

`import calcite.loot_roll.{LootRoll}` を追加し、`@override` ハンドラーでは `try LootRoll.read(op, input)`、`invocation_input` のバッファ全体には `try LootRoll.from_input(input)` を使います。スナップショットには保存形式の道具 `tool` や各役割のエンティティが含まれないことがあります。たとえば `attacking_player` は省略可能で、存在してもプロフィール `player` がない場合があります。未知のフィールドは無視されます。操作 ID が違う場合、フィールドの形式が不正な場合、末尾に余分なバイトがある場合は `bad_layout` になります。委譲する際は元のバイト列をそのまま渡してください。

入力はリトルエンディアンの `u32` 操作 ID と、それに続く名前なし NBT コンパウンドです。その抽選にないフィールドは省かれます。

| フィールド | 型 | 内容 |
| --- | --- | --- |
| `table` | 文字列 | テーブルの ID。 |
| `seed` | long | その抽選自身のシード。テーブルのランダムシーケンスかワールドの乱数を使う場合は 0。 |
| `world` | long | ワールドのハンドル。 |
| `luck` | float | 抽選に使われた幸運。 |
| `origin` | double 3 つのリスト | 抽選の位置。 |
| `tool` | コンパウンド | 道具。保存形式のアイテムスタック。 |
| `state` | int | ブロックの状態の ID。`block_get` が返すものと同じです。 |
| `damage_type` | 文字列 | エンティティを倒したダメージ。例：`minecraft:player_attack`。 |
| `this`、`attacker`、`direct_attacker`、`attacking_player`、`interacting_entity`、`target_entity` | コンパウンド | 関係するエンティティ。名前はバニラと同じです。 |

各エンティティには文字列 `type` があり、分かる場合は `pos`（double 3 つ）と `entity`（long のハンドル）もあります。プレイヤーにはさらに `player`（long のハンドル）と、文字列 `uuid`、`name` があります。モブが倒されたときは、`this` がそのモブ、`attacking_player` が倒したと見なされるプレイヤーです。

保存形式のアイテムスタック（`id`、`count`、`components`）を並べた名前なし NBT リストを返します。空のリストなら何も落ちません。呼び出しの失敗、読み取れないスタック、アイテムの最大スタック数を超えるスタック、1024 個を超えるリストでは、サーバーはバニラのスタックを使います。呼び出しからワールドは変更できず、抽選について読めるのは入力の内容だけです。ハンドルは、イベントで受け取ったエンティティやプレイヤーとの照合や、後の呼び出しに使います。`random_u64` はプラグイン専用の乱数列から引きます。

サーバーが問い合わせるのは、モブ・プレイヤー・防具立ての死亡、ピグリンとの物々交換、釣り、毛刈り、ブラシがけ、ベリーの収穫、カボチャのくり抜き、クワでの耕作、モブの贈り物や落とし物、モブの装備、トライアルスポナー、宝物庫、進捗の報酬、テーブル名を指定した `/loot` です。

次の抽選では問い合わせません。

- ブロックのドロップ（`/loot mine` を含む）。`block_break` イベントの `drops` で変更してください。
- チェストなどのコンテナと、チェスト付きの乗り物。
- ディスペンサーがブロックにアイテムを使って得るもの（ハチの巣の刈り取りなど）。
- 別のテーブルの中にあるテーブル。外側のテーブルを取得してください。
- 直接書かれたテーブルと、宝物庫が表示するアイテム。
- [live インスタンス](live-instance.md)が自分の呼び出しの中で行う抽選と、その中で倒したもののドロップ。

これらも含め、テーブルにプールを追加するには、[`loot_table_add`](registries.md#loot-tables) を使います。

`blocks/`、`chests/`、`barrels/`、`dispensers/`、`pots/` にあるバニラのテーブルの取得は `unsupported` で失敗します。ただし、宝物庫の報酬 `minecraft:chests/trial_chambers/reward` と `minecraft:chests/trial_chambers/reward_ominous` は取得できます。データパック独自のテーブルがどこで抽選されるかはサーバーには分からないため、問い合わせのないテーブルでも取得は読み込まれます。

## レシピ {#recipes}

プロバイダー 9 の操作 0 (`match`) は、サーバーがアイテムに合うレシピを探すときに呼ばれます。取得するのはレシピタイプ 1 つです：`minecraft:crafting`、`minecraft:smithing`、`minecraft:smelting`、`minecraft:blasting`、`minecraft:smoking`、`minecraft:campfire_cooking`。ほかのタイプは `unsupported` で失敗します。ラッパーは優先度の降順、同順位なら読み込み順に実行され、その後に選ばれた置換が実行されます。

サーバーは問い合わせる前にバニラのレシピを探します。元の入力で一度だけ委譲できます。`provider_call_next` は次の層かバニラへ進み、`provider_call_vanilla` は見つかっているレシピを返します。

入力はリトルエンディアンの `u32` 操作 ID と、それに続く名前なし NBT コンパウンドです。

| フィールド | 型 | 内容 |
| --- | --- | --- |
| `type` | 文字列 | レシピタイプ。 |
| `world` | 文字列 | 行われているワールドの ID。例: `minecraft:the_nether`。 |
| `inputs` | コンパウンドのリスト | 場所ごとに、保存形式のアイテムスタック（個数は常に 1）か、空なら空のコンパウンド。鍛冶では鍛冶型、ベース、追加素材の順です。精錬や調理ではアイテム 1 つです。 |
| `width`、`height` | int | クラフトのみ。端の空の行と列を除いたグリッドの大きさ。 |
| `crafter` | byte | クラフトのみ。クラフターからの問い合わせなら 1。 |

合うレシピがなければ、1 バイトも返しません。あれば名前なし NBT コンパウンドを返します。

| フィールド | 型 | 内容 |
| --- | --- | --- |
| `recipe` | 文字列 | 実在する、このタイプのレシピの ID。 |
| `result` | コンパウンド | 省略可能。できあがるアイテムスタック。どのコンポーネントも付けられます。省略すると、レシピ自体がこれらのアイテムから作るものになります。 |
| `remaining` | コンパウンドのリスト | 省略可、クラフトのみ。`inputs` の順に、それぞれの場所に残るもの。何も残らなければ空のコンパウンド。省くと、どのアイテムもバニラと同じものを残します。 |

入力だけをもとに答えてください。サーバーはレシピか取得が変わるまでワールドごとに答えを保持し、誰が作っているかは伝えません。かまどと焚き火は 20 ティック後にもう一度問い合わせます。

`recipe_add` で追加し、`calcite:by_claim` を真にしたレシピは、取得がそのレシピを答えたときだけ合います。

呼び出しがクラッシュした、時間切れになった、エラーを返した、または答えを読み取れなかった場合は、ログに記録され、バニラのレシピが使われます。そのとき `calcite:by_claim` のレシピは合いません。次にアイテムが変わると、もう一度問い合わせます。

`recipe_match` と、アイテムを精錬するルートテーブルは問い合わせません。

## 取引 {#trades}

プロバイダー 10 の操作 0 (`offers`) は、新しい取引を生成するときだけ呼ばれます。対象は `minecraft:villager` または `minecraft:wandering_trader` です。ラッパーは優先度の降順、同順位なら読み込み順に実行され、その後に選ばれた置換が実行されます。元の入力で一度だけ委譲できます。`provider_call_next` は次の層かバニラへ進み、`provider_call_vanilla` は再抽選せず同じバニラの取引一覧を返します。

リトルエンディアンの `u32` 操作 ID の後に、文字列 `trader` と `profession`、整数 `level` を含む名前なし NBT コンパウンドが続きます。行商人は `minecraft:none` でレベル 1 です。結果は保存形式の取引 (`buy`、`sell`、任意の `buyB`、価格・在庫・経験値) を並べた名前なし NBT リストです。空のリストはその回の取引を省き、失敗または無効なリストではバニラに戻ります。在庫補充、価格、支払い、経験値はサーバーが処理します。

`@override` では `op` と `input` を `TradeDraw.read` に渡します。呼び出しデータを直接扱う場合は、操作 ID を付けたまま `TradeDraw.from_input` に渡します。この例では `call_next` の応答を受け取り、レベル 2 の司書の取引一覧の末尾に本を追加します。

```calx
import calcite.{AbiError}
import calcite.trade_offers.{TradeDraw, TradeItem, TradeOffer, read_offers, write_offers}

fn add_book(op: u32, input: List<u8>, delegated: List<u8>) -> List<u8> ! AbiError {
    let draw = try TradeDraw.read(op, input)
    if draw.profession != "minecraft:librarian" or draw.level != 2 { return delegated.copy() }
    var offers = try read_offers(delegated)
    var book = TradeOffer.new(TradeItem.new("minecraft:emerald"), TradeItem.new("minecraft:book"))
    book.buy_b = some(TradeItem.new("minecraft:leather", 2))
    book.xp = 3
    offers.push(book)
    return try write_offers(offers)
}
```

`read_offers` は抽選順に独立したコピーを返します。各 `TradeItem` の個数は 1～99 です。支払いに指定したコンポーネントは完全に一致する必要があります。コンポーネントを削除できるのは取引結果のみです。`!` で始まるキーに空の複合タグを指定します。`write_offers` は保存する数値を検証し、エンコード後のサイズとデコード時の計上サイズをそれぞれ 1 MiB に制限します。サーバーがアイテムとコンポーネントの名前を検証し、購入者ごとの価格を計算します。

この取引では、エメラルド 4 個で名前とエンチャントの輝きを付けたコンパスを買えます。

```calx
import calcite.{AbiError, RegionCtx}
import calcite.items.{ItemEdit, new_item}
import calcite.trade_offers.{TradeCosts, TradeItem, TradeOffer}

pub fn custom_trade(ctx: RegionCtx) -> TradeOffer ! AbiError {
    var compass: ItemEdit = try new_item("minecraft:compass")
    try compass.named("North Star")
    try compass.glint(true)
    let emeralds = try new_item("minecraft:emerald", 4)
    var costs = TradeCosts.new()
    try costs.add(try TradeItem.cost(ctx, emeralds))
    return try costs.offer(try TradeItem.result(ctx, compass))
}
```

支払いでは、明示的に設定したコンポーネントは、アイテムの既定値と同じ値を指定した場合もすべて照合されます。支払いの条件からそのコンポーネントを外すには `reset` を使います。支払いのアイテムも取引結果も `item.edit(ctx)` で `ItemEdit` に戻せます。支払いの個数がスタックの上限を超える場合は失敗します。支払いにはコンポーネントの削除を指定できません。`remove_data` の後は `reset("custom_data")` も呼んでください。ルートに `calcite:inactive_enchantments` がある場合や、保存データに余分なフィールドがある場合は変換できません。

`TradeCosts.new()` は空のリストから、`offer.costs()` は既存の取引の支払いから始めます。`add` は 1 件を追加し、`replace` はリスト全体を置き換えます。`items()` は順序を保ったコピーを返します。`remove(0)` は先頭の項目を取り除いて返します。`costs.offer(sell)` と `offer.with_costs(costs)` には支払いが 1 件か 2 件必要です。

`offer.adjust_item(ctx, item)` は有効なスタックをコピーし、取引に保存された条件とそのスタックの上限に従って個数だけを変えます。在庫や顧客のデータは変わりません。内部で API 1.140 以降の `trade_price` を呼びます。

保存された補正で最初の支払いを求めるには `offer.adjusted_buy(ctx)` を使います。評判が 10 で村の英雄 I の効果を持つ顧客なら `offer.villager_buy(ctx, 10, some(0))` を使います。効果がなければ最後の引数を省略します。どちらも需要とスタック上限を反映したコピーを返します。2 番目の支払いは変えず、在庫の確認や取引画面の表示も行いません。どちらも取引 1 件を `trade_price` に渡します。

`offer.keep_special_price = true` にすると、顧客が変わったり在庫を補充したりしても `special_price` が維持されます。評判や村の英雄による値引きと割増を無視します。需要によって価格は変動します。需要も無視するには倍率を 0 にします。

`keep_special_price` や `trade_price` を使う前に、`ctx.abi_version()` の戻り値が `0x1008c`（API `1.140`）以上であることを確認してください。古いサーバーでもメジャーバージョンが同じ `api_version` を受け入れますが、取引を抽選する時点でフラグを破棄します。そのため、次の顧客に切り替わると警告なしに特別価格が変わることがあります。バニラでもこのフラグは無視されます。

リージョン内で価格を調べるには、`weighted()` が返す `i64` をそのまま `villager_buy` に渡します。この例では「村の英雄」の効果がないものとします。噂がない場合やその顧客の記録がない場合は、評判を 0 とします。読み取りエラーは呼び出し元に伝わります。

```calx
import calcite.{AbiError, Entity, RegionCtx, STATUS_UNSUPPORTED, Uuid}
import calcite.gossip.{VillagerGossip}
import calcite.trade_offers.{TradeItem, TradeOffer}

pub fn customer_quote(ctx: RegionCtx, villager: Entity, customer: Uuid, offer: TradeOffer) -> TradeItem ! AbiError {
    if (try ctx.abi_version()) < 0x1008c { fail AbiError { code: STATUS_UNSUPPORTED } }
    var reputation: i64 = 0
    if let saved = try VillagerGossip.read(ctx, villager) {
        if let points = saved.by_target.get(customer) { reputation = points.weighted() }
    }
    return try offer.villager_buy(ctx, reputation)
}
```

リファレンス（英語）：[プロバイダー](../../../../../docs/plugins/api/provider.md)、[プロバイダー一覧](../../../../../docs/plugins/api/providers.md)。
