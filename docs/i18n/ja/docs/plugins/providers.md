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

`@override("name", target:, replace:, priority:)` は `fn(ctx, op: u32, input: List<u8>) -> List<u8>` に付けます。この関数は `AbiError` で失敗してもかまいません。`op` は下の表にある操作の ID で、`input` は入力の残りの部分です。`target` は `minecraft:overworld` などの取得の対象で、既定値はすべてを表す `*` です。`replace: true` はシステムを置き換えます。現在のホストは置き換えしか受け付けません。`replace: true` がない場合の取得はラップとなり、失敗するため、プラグインは読み込まれません。

プロバイダーの取得には `providers` 権限が必要です。この権限はサーバー管理者だけが付与できます。

```toml
# plugins/capabilities.toml
[plugins.ranks]
grant = ["providers"]
```

## 優先されるプラグイン {#who-wins}

複数のプラグインが同じシステムと対象を取得した場合、`priority` が最も高いものが優先され、同じなら先に読み込まれたプラグインが優先されます。サーバー管理者は `plugins/overrides.toml` で優先するプラグインを指定できます。

```toml
permissions = "ranks"

[worldgen]
"*" = "terrain"
"minecraft:overworld" = "alpine"
```

ディメンションへの指定は `*` への指定より優先されます。取得していないプラグインを指定した場合は、ログに記録されて無視されます。

## 呼び出し {#calls}

| 呼び出し | 戻り値 | 失敗するステータス |
| --- | --- | --- |
| `provider_claim(provider, target, mode, priority)` | 取得。プラグインの読み込み中に `@override` が代わりに行います。 | `providers` がなければ `missing_capability`。ホストがルーティングしないプロバイダー、`worldgen` 機能なしの `"worldgen"`、または `"mob_ai"` のラップ、`*`、ゴールで動くモブでない種類は `unsupported`。`"permissions"` または `"worldgen"` のラップ、すべて以外を対象とする `"permissions"`、対象が `*` でも名前空間付き ID でもない `"worldgen"`、対象が名前空間付き ID でない `"mob_ai"` は `bad_argument`。同じ対象への 2 回目の取得は `conflict`。読み込み後は `wrong_phase`。 |
| `provider_call_next(provider, input)` | 現在の操作に対する次のプロバイダーの出力。 | `unsupported`。 |
| `provider_call_vanilla(provider, input)` | 現在の操作に対するバニラの出力。 | `unsupported`。 |
| `permission_invalidate()` | なし。キャッシュされたパーミッションの応答がすべて失効し、オンラインのプレイヤーに新しいコマンドツリーが送られます。プレイヤーのランクが変わった後に呼び出してください。 | このプラグインが使用中のパーミッションプロバイダーでない場合、またはパーミッションチェック中に呼び出した場合は `denied`。 |

まだホストにないもの：`provider_call_next`、`provider_call_vanilla`、`auth_complete`。これらは `unsupported` を返します。

## パーミッションチェック {#permission-checks}

`"permissions"` プロバイダーは、プラグインからのものもバニラのコマンドからのものも含め、すべての `permission_check` に応答します。操作 0 の `check` は、リトルエンディアンの `u64` としてプレイヤーのハンドルを受け取り、続いて UTF-8 のノードを受け取ります。戻り値は 1 バイトです：1 は許可、0 は拒否、2 は判断なしで、その場合はノードの既定値が適用されます。

チェック中、プロバイダーはチェック対象のプレイヤーしか読み取れません。`player_location` と `player_game_mode` はそのプレイヤーについて応答し、ほかのプレイヤーのハンドルは `stale_handle` になります。チェック結果は、そのティックの残りの間、リージョン内でキャッシュされます。

## モブの AI {#mob-ai}

`"mob_ai"` プロバイダーは、あるモブの種類の AI ゴールを置き換えます。対象は `minecraft:zombie` などの種類の ID です。モブの移動、乗り物の操縦、センサーの実行はバニラが引き続き行います。村人、ピグリン、エンダードラゴンなど、AI がゴールでない種類はまだ取得できません。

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

- `sense`（op 0）は、どのエンティティも動く前に、モブの `EntitySnapshot` を受け取って呼ばれます。読み取りだけを行います。見えるモブはそのティックの `sense` 呼び出しが始まった時点の状態で、何かを変更する関数は `wrong_phase` を返します。返した最大 4 KiB のデータは `act` に渡されます。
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

呼び出しが戻るときに適用される命令は、それぞれの最後の呼び出しの順に適用され、ある命令でモブが死ぬと、ほかの命令はどれも適用されません。ターゲットや攻撃者は同じリージョンにいるモブかプレイヤーです。別のリージョンにいれば `out_of_region`、もういなければ `stale_handle`、モブ自身をターゲットにすると `bad_argument` になります。プラグインのダメージも、プラグインが命じた攻撃も、どのプレイヤーの手柄にもなりません。プレイヤーや、飼い主のいる飼いならされた動物や馬を攻撃者にすると `bad_argument` になり、プラグインが種類を取得している飼いならされたオオカミが与えたものも、飼い主の手柄にはなりません。最近 100 ティック以内にプレイヤーが傷つけたモブは、バニラの `/damage` と同じく、そのプレイヤーのキルとして数えられます。

どのプラグインもその種類を取得しなくなったとき、または別のプラグインが引き継いだとき、そのモブは次のティックの始めにプラグインが与えたターゲットを外します。それまでは、ティックの途中で無効になったプラグインも命令なしで取得を保ちます。プラグインが与えた効果は、`/effect give` と同じように残ります。

どちらの呼び出しからもサービスは呼び出せません：`service_call` は `denied` を返します。

## プロバイダー {#providers}

各プロバイダーには、必要な機能が示されています。プラグインは機能に依存する前に `has_feature` で確認できます。

| プロバイダー | 機能 | 操作 | 対象範囲 |
| --- | --- | --- | --- |
| `"worldgen"` | `worldgen` | 0 `stage`、1 `spawn_position`、2 `locate_structure` | ディメンションのチャンク生成（全体またはステージ単位）。[ワールド生成](worldgen.md)を参照してください。 |
| `"chunk_storage"` | `dynamic_worlds` | 0 `load`、1 `save`、2 `flush` | ワールドのチャンクの保存先。[チャンクストレージ](../../../../../docs/plugins/STORAGE.md)を参照してください。 |
| `"mob_ai"` | `providers` | 0 `sense`、1 `act` | モブの種類ごとの AI。読み取り専用のフェーズと、変更を行うフェーズに分かれます。 |
| `"pathfinding"` | `providers` | 0 `find_path`、1 `node_cost` | モブの経路探索とノードのコスト。 |
| `"spawning"` | `providers` | 0 `natural`、1 `special` | 自然スポーンと特殊スポーン。 |
| `"combat"` | `providers` | 0 `damage`、1 `attack_strength` | ダメージ、防具、ノックバック、攻撃力。 |
| `"physics"` | `providers` | 0 `move` | エンティティの移動、重力、抗力、投射物の飛行。 |
| `"block_rules"` | `providers` | 0 `neighbor_changed`、1 `random_tick`、2 `redstone_power` | カスタムブロックとバニラのブロックの挙動。 |
| `"loot"` | `providers` | 0 `roll` | ルートテーブルの抽選。 |
| `"recipes"` | `providers` | 0 `match` | レシピの照合と結果。 |
| `"trades"` | `providers` | 0 `offers` | 村人と行商人の取引内容。 |
| `"auth"` | `providers` | 0 `login` | Mojang のセッションサーバーの代わりに行うログインの判定。プロバイダーは `auth_complete` で判定します。 |
| `"permissions"` | `providers` | 0 `check` | パーミッションチェック。 |
| `"view"` | `providers` | 0 `chunk`、1 `entity` | 各プレイヤーに送る内容。プレイヤーごとのブロックや変装に使います。 |

各操作の入力と出力のバイト列は[プロバイダーリファレンス](../../../../../docs/plugins/api/providers.md)にあります。

現在ルーティングされるもの：`"mob_ai"`、`"permissions"`、`"worldgen"`。ほかのプロバイダーの取得は `unsupported` で失敗するため、それに対する `@override` を持つプラグインは読み込まれません。`"worldgen"` の操作のうち呼び出されるのは `stage` だけで、それも `terrain` ステージに対してのみです。

リファレンス（英語）：[プロバイダー](../../../../../docs/plugins/api/provider.md)、[プロバイダー一覧](../../../../../docs/plugins/api/providers.md)。
