---
title: 設定
description: バニラ互換の server.properties、Calcite 独自設定の calcite.properties、サーバーアイコン、および参加許可リストについて説明します。
---

# 設定

Calcite サーバーのフォルダ構成はバニラサーバーと同じであり、バニラのファイルをそのままバニラと同様に読み込むため、既存のサーバーフォルダを変更せずに移行できます。Calcite 独自の設定は専用の `calcite.properties` に記述します。

## server.properties {#serverproperties}

バニラのファイルであり、バニラと同じ仕様で読み込みます。UTF-8（UTF-8 でない場合は ISO-8859-1）で、エスケープ・行継続・コメントは Java のルールに従います。記述がない項目やパースできない項目はデフォルト値が使われます。

サーバー起動時にバニラと同様にファイルを書き戻すため、新規サーバーにはバニラの全設定がバニラのデフォルト値で書かれたファイルが生成されます。唯一の例外は `white-list` で、バニラでは `true`、Calcite では `false` です（[理由](../../../../../rig/differences/properties-whitelist-default.md)）。バニラが読み込まないキーはそのまま保持されます。

各設定の内容は以下のとおりです。

| 設定 | 内容 |
| --- | --- |
| `server-ip`, `server-port` | 待ち受けアドレスとポート。デフォルトは 25565 |
| `online-mode` | Mojang でプレイヤーのアカウントを検証します。デフォルトは有効 |
| `motd`, `max-players`, `enable-status`, `hide-online-players` | サーバーリストに表示される情報 |
| `enable-legacy-status`, `status-contact-details` | 1.7 より前のクライアントのサーバーリストに応答するかどうか（デフォルトは有効）と、ステータスと一緒に送る連絡先 |
| `white-list` | `whitelist.json` に載っているプレイヤーと OP のみ参加を許可します。デフォルトは無効 |
| `enforce-whitelist` | ホワイトリストを有効にしたとき、ホワイトリストを再読み込みしたとき、または誰かをホワイトリストから外したときに、すでに参加していてホワイトリストにないプレイヤーもキックします。デフォルトは無効 |
| `level-name`, `level-seed`, `level-type`, `generate-structures` | ワールドのフォルダ名と、新規ワールド生成時の設定 |
| `generator-settings` | `level-type=minecraft:flat` で作る新規フラットワールドの層とバイオーム（JSON 形式） |
| `initial-enabled-packs`, `initial-disabled-packs` | 新規ワールドで最初から有効にするデータパックと無効にするデータパック。ID をカンマ区切りで指定します |
| `max-world-size` | ワールドボーダーを 0, 0 からどこまで広げられるか（ブロック単位）。デフォルトは上限の 29999984 |
| `gamemode`, `difficulty`, `hardcore` | `creative` などの名前、またはバニラの数値 |
| `force-gamemode` | プレイヤーが参加するたびに `gamemode` のゲームモードにします。デフォルトは無効 |
| `spawn-protection` | スポーン地点からこのブロック数以内では OP だけが建築できます（OP が 1 人以上いる場合のみ）。デフォルトは 16、0 で無効 |
| `allow-flight` | 有効にすると、サバイバルで飛行しているプレイヤーをキックしません。デフォルトは無効 |
| `player-idle-timeout` | この分数のあいだ何も操作しないプレイヤーをキックします。デフォルトの 0 ではキックしません |
| `op-permission-level`, `function-permission-level` | 新しい OP の権限レベル（デフォルトは 4）と、データパックのファンクションの権限レベル（デフォルトは 2） |
| `broadcast-console-to-ops`, `broadcast-rcon-to-ops` | コンソールや RCON から実行したコマンドの結果を OP に通知します。デフォルトは有効 |
| `pause-when-empty-seconds` | 誰もオンラインでない状態がこの秒数続くとワールドを一時停止します。デフォルトは 60、0 以下では一時停止しません |
| `max-chained-neighbor-updates` | 1 つの変更から連鎖できるブロック更新の数。デフォルトは 1000000、0 未満で無制限 |
| `view-distance`, `simulation-distance` | プレイヤーの描画距離とワールドのシミュレーション距離（チャンク単位） |
| `network-compression-threshold`, `rate-limit` | 指定サイズを超えるパケットを圧縮します。1 秒あたりのパケット数が `rate-limit` を超えたプレイヤーはキックされます |
| `enforce-secure-profile`, `prevent-proxy-connections`, `accepts-transfers` | 署名付きチャット、プロキシ検出、サーバー転送（バニラと同様） |
| `chat-spam-threshold-seconds`, `command-spam-threshold-seconds` | プレイヤーが連続送信できるチャットとコマンドのバースト量 |
| `log-ips` | `false` にするとすべての IP アドレスが `IP hidden` と記録されます |
| `resource-pack`, `resource-pack-sha1`, `resource-pack-id`, `require-resource-pack`, `resource-pack-prompt` | プレイヤーに提示するリソースパックの設定 |
| `enable-code-of-conduct` | `codeofconduct/` 内の `.txt` ファイルを各プレイヤーの言語で表示し、参加前の同意を求めます |
| `bug-report-link` | ゲームのポーズ画面に表示されるバグ報告用リンク |
| `region-file-compression`, `sync-chunk-writes` | リージョンファイルの書き込み方法 |
| `entity-broadcast-range-percentage` | プレイヤーにエンティティが表示される距離（種別ごとの既定範囲に対する割合） |
| `max-tick-time` | 1 ティックの遅延がこのミリ秒数を超えるとサーバーを停止し、`crash-reports/` にクラッシュレポートを書き出します。デフォルトは 60000、`-1` で無効 |
| `enable-rcon`, `rcon.port`, `rcon.password` | リモートコンソール。デフォルトは無効で、パスワードが空の間も無効です。ポートは 25575 |
| `enable-query`, `query.port` | UDP で GameSpy 4 のクエリに応答します。デフォルトは無効。ポートは 25565。プラグインを一覧に載せるかどうかは `calcite.properties` の `query-plugins` で決まります |
| `management-server-enabled`, `management-server-host`, `management-server-port`, `management-server-secret`, `management-server-allowed-origins`, `status-heartbeat-interval` | 管理サーバー。アドレス（デフォルトは `localhost`）、ポート（0 で空いているポートを選択）、クライアントがサインインに使う 40 文字の英数字（ファイルを最初に書き込むときに生成）、許可する Web オリジン、ステータス通知を送る間隔の秒数（0 で送信しない）を設定します。デフォルトは無効 |
| `management-server-tls-enabled`, `management-server-tls-keystore`, `management-server-tls-keystore-password` | 管理サーバーの TLS。デフォルトは有効で、PKCS #12 のキーストアを使います。パスワードは代わりに環境変数 `MINECRAFT_MANAGEMENT_TLS_KEYSTORE_PASSWORD` でも指定できます。TLS 1.3 のみに対応します（[理由](../../../../../rig/differences/management-server-tls.md)） |
| `text-filtering-config`, `text-filtering-version` | チャット、看板、本に使うテキストフィルターサービス。デフォルトのバージョン 0 は動作します。バージョン 1（Player Safety Service）はまだサインインできません |
| `allowed-connection-ids` | 接続先アドレスの `_id` の値がここにあるものと一致する接続だけを許可します。カンマ区切りで指定し、空の場合はすべて許可します |
| `key-rotation-period-seconds` | ログインの暗号化に使う鍵を取り替える間隔（秒）。デフォルトは 60、0 ではログインごとに取り替えます |
| `use-native-transport`, `enable-jmx-monitoring` | Calcite では何もしません。バニラの JVM を設定する項目です |

大量の接続への対策として、Calcite が同時に保持するのはゲーム接続が最大 `max-players` + 256、RCON 接続が最大 32、管理クライアントが最大 32 で、それを超える接続は閉じます。

## calcite.properties {#calciteproperties}

Calcite 独自の設定ファイルです。形式と読み込み規則は `server.properties` と同じです。ファイルが存在しない場合、各設定をデフォルト値と説明コメント付きで自動生成します。

<!-- calcite.properties -->

シークレットなしでフォワーディングを有効にするなど、起動を続行できない設定がある場合は `Failed to start the minecraft server: ...` とログに出力して停止します。

## サーバーアイコン {#the-server-icon}

`server.properties` と同じ場所にある `server-icon.png` がサーバーリストのアイコンになります。バニラと同様に 64 × 64 の PNG である必要があります。

## 参加できるプレイヤー {#who-may-join}

Calcite はバニラと同じ形式で以下のリストを起動時に読み込み、ファイルがなければ空のファイルを生成します。

| ファイル | 内容 |
| --- | --- |
| `whitelist.json` | `white-list=true` のときに参加を許可するプレイヤー（UUID と名前） |
| `ops.json` | OP のリスト（`level` と満員時でも参加できるかを示す `bypassesPlayerLimit`） |
| `banned-players.json` | BAN されたプレイヤー（理由と、期限がある場合はその日時） |
| `banned-ips.json` | BAN された IP アドレス |

プレイヤーへの通知メッセージはバニラと同じです（BAN されている旨・理由・期限、ホワイトリストにない旨、満員である旨）。`ban`、`pardon`、`whitelist`、`op`、`deop` コマンドはバニラと同様にリストを更新して保存します。手動で編集したリストは次回起動時に再読み込みされます（ホワイトリストは `whitelist reload` でも再読み込みできます）。

## ログイン試行の制限 {#tries-to-log-in}

バニラでは同じ IP アドレスから何度でも連続してログインを試行できます。公開サーバーでは `calcite.properties` に `login-throttle=4000` のように設定すると、前回試行から 4 秒未満の同一アドレスからのログインを拒否し、少し待つようプレイヤーに伝えます。

## アンチ X-ray {#anti-xray}

X-ray クライアントは石を抜いて世界を描くので、サーバーが送った鉱石や埋まったチェストがすべて見えてしまいます。Calcite のアンチ X-ray は、どのプレイヤーにも見えないものを送らないようにします。既定ではオフで、いくつかの層に分かれており、それぞれ `calcite.properties` でオンにします。ほかの層には `hide-ores=true` が必要です。

- `hide-ores=true`：見つける価値のあるブロック（鉱石、チェストなどのコンテナ、スポナーなど）が六方すべてを不透明なフルブロックに囲まれていれば、周りの石として送ります。花崗岩の中の鉱石は花崗岩に、深層岩の中のものは深層岩になります。囲まれていないブロックはそのまま送ります。隠したブロックの隣が壊されたり、燃えたり、爆発で消えたり、押しのけられたりすると、隠していたブロックを同じティックのうちに本来の姿で送るので、プレイヤーが違和感を覚えることはありません。隠したチェストのブロックエンティティも送らず、セクションのパレットに隠した種類が載ることもありません。
- `hide-ores-decoys=veins`：深い岩のあちこちに、その高さで生成される種類の小さな偽鉱脈を加えます。`full` は十分に深い岩をすべて鉱石として送り（本物も含む）、X-ray クライアントには鉱石の壁しか見えません。空気・流体・透けて見えるブロックから 5 ブロック以内は決して偽物にせず、掘り進めて近づいた偽物はプレイヤーが届く前に本来の姿で送り直すので、採掘中に偽物が見えることはありません。
- `hide-ores-raycast=true`：空の光が届かない洞窟の壁にある同じ種類のブロックも隠します。プレイヤーのいるセクションから 3 セクション（48 ブロック）以内のものは、目からの視線が届いている間だけ送り、その先は描画距離まで、プレイヤーのいる洞窟につながった洞窟の分を送ります。プレイヤーごとに毎ティック、2 本のバックグラウンドスレッドで処理するため、最も重い層です。
- `hide-ores-extra-blocks`：追加で隠すブロックの ID（カンマ区切り）。

チャンクが何を隠すかはブロックだけで決まり、誰が見ているかには左右されないので、チャンクのパケットはパケットをエンコードするスレッドで一度だけ計算し、送る相手全員で共有します。アンチ X-ray がオフなら、どのパケットも以前とバイト単位で同じです。

| 設定 | 既定値 | 内容 |
| --- | --- | --- |
| `hide-ores` | `false` | 囲まれた鉱石・チェスト・スポナーなどを周りの石として送る |
| `hide-ores-decoys` | `false` | `false`、`veins`、`full`：深い岩の中の偽の鉱石。`true` は `veins` とみなす |
| `hide-ores-raycast` | `false` | 洞窟の暗い壁にあるものも、プレイヤーに見えるまで隠す |
| `hide-ores-extra-blocks` | 空 | 追加で隠すブロックの ID（カンマ区切り）。例：`vault,trial_spawner` |

変更は次回の起動から反映され、サーバーは起動時に何がオンかを表示します。アンチ X-ray がオンの間は、`/mspt` にその処理時間の行が加わります。

## シード解析 {#seed-cracking}

ワールドのシードは、鉱石や構造物、戦利品がどこにあるかを決めます。シードを知っている人や、ゲームクライアントに見えるものからシードを割り出した人は、ワールド全体をオフラインで地図にし、ダイヤモンドや要塞、古代都市へまっすぐ向かえます。Calcite はオープンソースなので、シードからワールドをどう作るかも秘密ではありません。

`calcite.properties` で `seed-protection=true` にすると、Calcite は鉱石（大きな鉄と銅の鉱脈も含む）、その他の地物、構造物、その中の部屋や宝、そして独自のシードを持たない戦利品（宝物庫の報酬、釣り、ドロップなど）を、シードではなく秘密の鍵から配置します。地形、バイオーム、洞窟は引き続きシードに従うため、ワールドの見た目も遊び心地も変わらず、プレイヤーは何も気づきません。既知のシードや解析されたシードからわかるのは丘の位置だけで、価値あるものの位置はわかりません。X-ray は防げません。

- 鍵はこの設定をオンにしてサーバーを初めて起動したときに作られ、すぐにワールドフォルダの `data/calcite/worldgen_secret.dat` に保存されます。プレイヤーに送られることも、ログに書かれることも、表示されることもありません。ワールドと一緒にバックアップし、共有するワールドのコピーには含めないでください。鍵があれば誰でも配置を割り出せてしまいます。
- この方法で配置されるのは、オンの間に生成されたチャンクだけです。遊んできたワールドでオンにしても、生成済みの部分はそのままです。新しいチャンクと古いチャンクの境目では、シードを変えたときと同じように鉱脈や木が途切れることがあります。`/locate` とエンダーアイが見つけるのは鍵で配置された構造物だけなので、探索済みの土地に以前生成された村は見つからなくなります。
- オフに戻すと、新しいチャンクは再びシードに従います。もう一度オンにすると、同じ鍵がそのまま使われます。
- 鍵ファイルを失った場合、次にこの設定をオンにして起動したときに新しい鍵が作られ、新しいチャンクは古いチャンクとは別の配置になります。ファイルがあっても読み込めない場合、サーバーは起動せず、バックアップを戻すか削除するよう伝えます。
- ワールドは普通のワールドのままです。バニラでも開け、鍵ファイルは無視され、新しいチャンクはシードから生成されます。
- `/seed` は引き続きオペレーターにシードを表示します。
- コストはチャンクあたり数マイクロ秒で、チャンクを生成するときだけかかります。

## 言語 {#language}

Calcite 独自のコマンド、ゲーム内通知（再起動・クラッシュ時のホットバー表示、再接続・アップグレード案内、事前生成の進捗）、および Calcite スタイルのコンソール UI・サーバーログは、英語（`en`）、簡体字中国語（`zh`）、日本語（`ja`）、スペイン語（`es`）、ブラジルポルトガル語（`pt`）、ノルウェー語のブークモール（`nb`）、スウェーデン語（`sv`）に対応しています。

`calcite.properties` の既定値は `language=auto` です。

- ゲーム内の各プレイヤーには、自身の Minecraft クライアント言語に合わせて Calcite のメッセージが表示されます（未対応の言語は英語にフォールバックします）。
- 対話端末ではシステムロケール（`LC_ALL`、`LC_MESSAGES`、`LANG`）を自動検出し、パイプ・ホスティングパネル・`logs/latest.log` はバニラ互換形式を維持します。
- `language=ja`、`zh`、`es`、`pt`、`nb`、`sv`、`en`（`ja-JP`、`pt-BR`、`nb-NO`、`sv-SE` などの標準タグも可）を指定すると、サーバー言語を明示的に固定できます。
- OP とコンソールは `/language [auto|en|zh|ja|es|pt|nb|sv]` で稼働中に言語を確認・変更できます。
- `calcite.properties` で再起動やクラッシュのメッセージを独自に編集している場合は、翻訳で上書きせずその文言をそのまま使用します。

## ハートビート {#heartbeat}

メトリクスを収集せずに稼働中の Calcite サーバー数を把握するため、サーバーは起動から 3 分後、その後は 1 時間ごとに `https://calcitemc.com/api/heartbeat` へ小さな HTTPS POST を送信します。リクエスト本文には `cache/heartbeat-id` に保存されたランダムなインストール UUID のみが含まれます。

```json
{"id":"123e4567-e89b-42d3-a456-426614174000"}
```

OS やハードウェア情報、プレイヤー数・名前、ワールド名、MOTD、ポートなどは一切送信されません。受信側は HTTP アクセスログを無効化し、転送された IP ヘッダーを除去したうえで、90 分間のアクティブなユニークサーバー数を数えるために `(id, last_seen)` のみを保持します。

バックグラウンドスレッドで短いタイムアウト付きで動作し、オフライン時は静かに失敗します。`--replay` やテストリグ実行時には送信されません。無効にするには `calcite.properties` に `heartbeat=false` を設定してください。

## アップデートとアップグレード {#updates-and-upgrades}

Calcite では同一 Minecraft バージョン内の更新と、新しい Minecraft バージョンへのアップグレードを明確に分けています。

- `update` は現在の Minecraft バージョン向け最新ビルドを取得し、`https://github.com/ellipog/calcite/releases/download/<tag>/SHA256SUMS` で SHA-256 チェックサムを直接検証したうえで、現行バイナリとその隣の Wasmtime ライブラリを `calcite.prev` と `libwasmtime.so.prev`（`wasmtime.dll.prev`、`libwasmtime.dylib.prev`）として退避し、新しいものへ一緒に差し替えてプレイヤーを切断せずにホットリスタートします（Linux / macOS 対応。Windows は実行中の `.exe` をリネームしてクリーン再起動します）。26.3 のビルドのように Wasmtime ライブラリを含まないビルドでは、サーバーの隣のライブラリはそのままです。確認のみは `update check`、タグ指定は `update <tag>`、以前のバイナリとライブラリに戻すには `update rollback` を使います。更新が途中で中断されて取り消された場合、実行中のバイナリとライブラリはすでに更新前のものなので、`update rollback` はロールバックする更新がないと表示し、そのままにします。直前の変更にプラグインが含まれていた場合、`update rollback` は再起動時に `plugins/` と `plugins-data/` も元に戻します。変更したのがプラグインだけなら、本体はそのままです（[アップグレードとロールバックでのプラグイン](../hosting.md#plugins-across-upgrades-and-rollbacks) を参照）。`update --plugins` はインストール済みのプラグインも更新します。まず `calcite.properties` で選んだプラグインディレクトリを確認し（[プラグインディレクトリ](#the-plugin-directory)を参照）、確認に失敗すると更新を中止します。
- `upgrade`（または `upgrade <version>`）はより新しい Minecraft バージョンへアップグレードします（ダウングレードは拒否されます）。バックアップやダウンロードの前に、`plugins/` 内の各プラグインを対象バージョンと照合します。照合するのは `api_version` のプラグイン API メジャーバージョン、固定された `mc_version`、固定された `protocol` 番号です。対応しないプラグインとその理由を一覧し、対象のプラグイン API バージョンやプロトコルが不明で確認できないプラグインは別の行に出して、中止します。`releases.json` がプロトコルを提供する前のリリースにはプロトコルがないため、そのようなリリースへは `protocol` を固定したプラグインがあると必ず中止されます。`upgrade <version> --force` で強制的に続行できます。`--no-plugins` では確認は省略されません。WASM で動くプラグインがある場合は、続いてリリースをダウンロードし、それぞれがそのリリースの Wasmtime ライブラリでもコンパイルできるかを確認します。できないものが 1 つでもあるとアップグレードは中止され、`--force` でもこの確認は省略されません。その後、既定でワールドフォルダを `backups/pre-upgrade-<from>-<timestamp>/` へ、プラグインがある場合は `plugins/` と `plugins-data/` を `backups/pre-upgrade-<from>-<timestamp>-plugins/` へバックアップし（`--no-backup` で両方を省略）、プレイヤーに新バージョン案内を出して切断したあと、新バイナリを起動します。プラグインの更新はまだアップグレードに含まれません。利用可能な新バージョン一覧は `upgrade check` で確認できます。

Legacy x86-64-v2 ビルド（[ナイトリービルドをダウンロード](start.md#download-a-nightly)を参照）は Legacy ビルドにのみ更新・アップグレードします。インストールするリリースに Legacy アーカイブがない場合、`update` と `upgrade` はバックアップやダウンロードの前にメッセージを出して中止し、AVX2 が必要な Standard x86-64-v3 ビルドをインストールすることはありません。

リリース一覧の取得には `https://calcitemc.com/api/releases.json` を使うため共有ホスティングの IP でも GitHub API のレート制限を避けられ、アーカイブとチェックサム本体は GitHub Releases から直接取得します。

新しい Minecraft バージョンに移るのは `upgrade` だけです。`update` は、`calcite.properties` の次の 2 つの設定で自動で実行できます。

- `auto-update` の既定値は `check` で、新しいビルドが出るとコンソールに表示します。`apply` はそれをインストールし、`off` はどちらも行いません。確認するのは起動の 15 秒後と、その後 6 時間ごとです。環境変数 `CI` または `GITHUB_ACTIONS` が設定されている場合はオフになります。
- `auto-update-when` の既定値は `anytime` です。`empty` にすると、`apply` は誰もオンラインでなくなるまで待ちます。

RCON から `update` と `upgrade` を実行するには `restart-into-from-rcon=true` が必要です。`update check` と `upgrade check` には必要ありません。

## プラグイン {#plugins}

プラグインはスコアボードを変更せず、選んだプレイヤーに仮想 HUD を表示できます。

既定の `plugin-reload-registry-policy=refuse` では、同期されるレジストリの変更に `/restart` が必要です。`reconfigure` を指定すると、プレイヤーの接続を切らずに項目を追加できます。既存の ID、ブロック状態の範囲、ハンドルは変わりません。削除、置換、ネットワークフックの変更には引き続き `/restart` が必要です。記録中や再生中はリロードできません。

サービスをエクスポートするプラグインを[ライブリロード](../plugins/reloading.md#services)するときは、新しいバージョンが呼び出し元の使っているハンドルを維持できるかどうかも確認します。

`/plugin install <id>` でストアのプラグインをインストールできます（[プラグインのインストール](installing-plugins.md)を参照）。自分で追加する場合は、`server.properties` と同じ場所の `plugins/` に置きます：

| 置くもの | 読み込まれ方 |
| --- | --- |
| `name.calcite` | `plugin.toml` と、`plugin.wasm`、`native/` 内のネイティブライブラリ、`src/` 内のソースのうち少なくとも 1 つを含む zip。`data/` と `assets/` は任意です |
| `name.wasm` | 単体の WASM モジュール。同じフォルダーにマニフェスト `name.toml` を置けます |
| `name.so`、`name.dll`、`name.dylib` | ネイティブライブラリ。`plugin.toml` がある場合は隣に `name.toml` として置きます |
| `plugin.toml` と `calx.toml` のあるフォルダー | 信頼済みのソース。`compile-source-plugins` が有効か `--dev` で起動したときにビルドされ、`cache/plugins/` にキャッシュされます |

WASM プラグインの導入方法は**どちらか一方**を選びます。zip の直下に `plugin.toml` と `plugin.wasm` だけを入れた `plugins/hello.calcite` を置くか、`plugins/hello.wasm` と `plugins/hello.toml` を並べて置きます。

デフォルトでは、`trusted-plugins` にないプラグインは同梱の `plugin.wasm` を優先し、なければ対応するネイティブビルドを使います。一覧にあるプラグインは、サーバーの OS と CPU に対応するネイティブビルド（例：`native/linux-x64.so`）を優先します。対応するネイティブビルドがなく、`plugin.wasm` がある場合は、`plugin.wasm` を使います。

`require-trusted-plugins=true` にすると厳格モードになります。一覧にないビルド済みネイティブライブラリを拒否し、昇格権限に `plugins/capabilities.toml` での明示的な許可を必須にし、同梱の `data/` パックは信頼済みネイティブプラグインからのみ読み込みます。このモードでは、`plugin.wasm` が同梱されていても、`wasm-plugins` で WASM を選ばない限り一覧にないネイティブ付きバンドルは拒否されます。

代わりにプラグインの `plugin.wasm` を使うには、その ID を `wasm-plugins`（カンマ区切り）に追加します。ネイティブビルドがあっても、`trusted-plugins` になくても WASM で実行され、リストにあるのに `plugin.wasm` がないプラグインは読み込まれません。`wasm-plugins=*` は `plugin.wasm` を持つすべてのプラグインに同じことをします。持たないプラグインはこの設定がない場合と同じように読み込まれ、コンソールに一度だけ名前が出ます（「ネイティブで実行されます：wasm-plugins=* で使える WASM ビルドがありません」）。`*` と ID は併用でき、リストにあるのに `plugin.wasm` がない ID はその場合も拒否されます。

WASM に強制したプラグインの権限は変わりません。`require-trusted-plugins=true` では、信頼済みのものはネイティブと同じく、要求した権限のうち `session_op`、`action_audit`、`udp_listen`、`mine_from_origin`、`mining_observer`、`visibility_control`、`mine_as_player` と `protect_mining` 以外をすべて受け取り、どれも WASM で動作します。その `data/` パックは読み込まれません。バンドル内の `data/` パックを読み込むのはネイティブプラグインだけだからです。また、動作が次の点で異なります。

- `usize` と `isize` は 64 ビットではなく 32 ビットです。
- `plugin-heap-mb` は 1 回の呼び出しが使う量ではなく、インスタンスごとのメモリを制限します。このメモリは呼び出しをまたいで残り、縮むことはありません。呼び出しは 1 つのインスタンスを共有し、地形プラグインはワールド生成の段階用にさらに最大 16 個を持ちます。
- 時間予算を超えた呼び出しは、その場で約 1 ms 後（Windows では 16 ms 後）に止められます。ネイティブの呼び出しが止まるのは、燃料付きでビルドされている場合に燃料が尽きたときだけで、遅れて戻った呼び出しは障害として数えられます。
- パニック、トラップ、予算超過で止められた呼び出しの後は、プラグインを再読み込みするまで以降の呼び出しがすべて失敗します。ただし、ワールド生成の段階には新しいインスタンスが使われます。ネイティブプラグインでは次の呼び出しは通常どおり実行されます。

リプレイは録画時の構成に関係なく、`plugins/` のプラグインを現在の `calcite.properties` で実行します。異なる `wasm-plugins` で録画をリプレイして一致するのは、両方のビルドが同じ動作をする場合だけです。

Wasmtime はプラグインのマニフェストとは別の共有ライブラリです。最初の WASM プラグインを読み込む際、サーバーは `CALCITE_WASMTIME` が指すファイルを確認し、なければサーバーの実行ファイルと同じ場所で `libwasmtime.so`、`wasmtime.dll` または `libwasmtime.dylib` を探します。自動ダウンロードはしません。

バンドル内の項目名は重複できません。バンドルのサイズは展開前も展開後も 512 MiB 以内、展開後の各項目は 128 MiB 以内（`plugin.toml` は 1 MiB 以内）です。ネイティブプラグインのログは呼び出しごとに最大 128 行、64 KiB で、メッセージ内の改行も数えます。

サーバーの起動時にプラグインは並列に読み込まれ、依存関係に必要な順番でロードされます。それぞれにかかった時間はコンソールに表示されます。プラグインの呼び出しがパニックしたり `plugin-tick-budget-ms` を超えたりすると、サーバーを止めずにその呼び出しだけが停止され、`crash-reports/plugin-<time>-<id>.txt` にレポートが残ります。`plugin-fault-window-seconds` 以内にこうした障害が `plugin-fault-limit` 回起きるとそのプラグインは無効化され、OP にチャットで通知されます。`plugin-fault-limit=0` なら無効化されません。`plugins/capabilities.toml` の `fault-limit` で、1 つのプラグインだけの上限を設定できます ([障害](../plugins/capabilities-and-budgets.md#faults))。無効化されたのが権限を管理するプラグインなら、サーバーを再起動するまで、プラグインの権限を持つのはレベル 4 の OP だけです。`plugin-permission-fallback=true` にすると、代わりに各権限の既定値に従います。その場合、拒否されていた権限をプレイヤーが持つことがあります。

予算が数えるのは、プラグインの呼び出しがそのスレッドで使った CPU 時間です。そのため、マシンが過負荷やスワップでほかの処理に使った時間はプラグインの分になりません。実時間で予算の 4 倍 (最低でも 50 ms) を超えると、CPU 時間にかかわらず予算超過になり、スリープしたりロックや I/O を待ち続けたりするプラグインはこれで捕まります。サーバーが自身のティックの期限を守るために、プラグインの予算が尽きる前に止めた呼び出しは、その効果が破棄されますが、障害には数えません。`plugin-worldgen-budget-ms` (既定値 500) は、プラグインが生成するチャンクの各段階の予算です。

`plugin-terrain-tickets` は、すべてのプラグインの[地形リクエスト](../plugins/api/world.md#terrain_request)について、保留中と有効なチケットの合計数を制限します。既定値は 16 で、最小値は 1 です。各チケットはチャンクの読み込みが完了するまで最大 100 ティック待機します。読み込み完了後、`plugin-terrain-ready-ticks`（既定値 100、最小値 1）がチケットの保持期間を制御します。100 以下の値は残り時間の上限となり延長はされませんが、100 を超える値は読み込み済みのチャンクをそのティック数だけ保持します。短い有効期間はバックグラウンド生成に向きますが、プラグインがチャンクを読み取る前にアンロードされることがあります。どちらの設定も高くすると同時に生成または保持されるチャンクが増え、メモリ使用量やワールドのサイズが増えることがあります。

デフォルト（`require-trusted-plugins=false`）では、`deny` に指定されない限り `plugin.toml` で宣言された既知の権限がそのまま付与され、昇格権限は起動ログに記録されます。`require-trusted-plugins=true` では昇格権限を `plugins/capabilities.toml` で付与します。権限の取り消しやプラグインごとの予算もここで設定できます（このファイルが存在するのに読み取りまたは解析できない場合、修正されるまでプラグインは読み込まれません）：

```toml
[plugins.homes]
grant = ["console"]
deny = ["files"]
tick-budget-ms = 20
heap-mb = 512
```

サービスをエクスポートするプラグインはほかのプラグインの呼び出しの中で実行され、どのプラグインからも呼び出せます。サービスへの各呼び出しは、サービスのティック予算と、呼び出し元の残りから 1 ms を引いたもののうち小さいほうの上限で止められ、呼び出し元が払うのは最大でもその分です。CPU 時間で上限を 2 ms (Windows の WebAssembly のサービスでは 18 ms) より多く過ぎて終わったサービスは、呼び出し元ではなくサービスの障害になります。実時間で上限の 4 倍 (最低でも 50 ms) を超えたサービスも同じです。この実時間 (サービス自身が呼び出したサービスの実時間も含みます) の上限は、呼び出し元自身の予算の 4 倍のうち残っている分 (それまでに呼び出したサービスの実時間も含めて数えます) を超えることはなく、上限を 2 ms 過ぎた時間を下回ることもありません。その残りがなくなった呼び出し元のサービス呼び出しは拒否されます。ただしティックはサービスが止まるまで待ちます。WebAssembly のサービスは上限を過ぎておよそ 1 ms 以内、システムのタイマーが 15.6 ms 刻みで進む Windows では 16 ms 以内に止められ、ネイティブのサービスは燃料が尽きたときに止められるため、燃料に対してコードの実行が遅いほど遅れて止まります。スリープするネイティブのサービスのように、上限をさらに過ぎて障害を起こすサービスは、そのたびにティックをより長く止めます。これはサービスの障害でそのプラグインが無効になるまで続き、既定値では 1 分に 5 回で無効になります。

ビルド済みのネイティブライブラリは、開くだけで Calcite が検査する前にコードが実行されることがあります。一覧にないネイティブプラグインもサンドボックスなしで実行され、Calcite は警告を記録します。また、`require-trusted-plugins=false` で昇格権限が自動付与された場合も起動時に記録します。バイナリを信頼できる場合に限り、プラグイン ID を `trusted-plugins` に追加してください。厳格モード（`require-trusted-plugins=true`）では、一覧にないプラグインは基本 9 権限と `plugins/capabilities.toml` の明示的な許可のみを受け取り、信頼したプラグインは要求した権限のうち `session_op`、`action_audit`、`udp_listen`、`mine_from_origin`、`mining_observer`、`visibility_control`、`mine_as_player` と `protect_mining` 以外がすべて付与されます。これら 8 つは `plugins/capabilities.toml` で明示的に付与する必要があります。

開発時はソースを信頼できるプラグインの ID だけを `trusted-source-plugins` にカンマ区切りで指定してください。`--safe-only` でのビルドが許可されますが、ホストの追加権限やビルド済みライブラリの読み込みは許可されません。サンドボックスではないので、補助モジュールからでもファイルへの書き込みやサーバーの終了が可能です。`unsafe`、`extern`、C（`[c]`）や追加の依存関係を使う場合は、代わりに `trusted-plugins` が必要です。

`--dev` も `compile-source-plugins` も信頼設定を変更しません。Calcite はフォルダー、バンドル内のソース、キャッシュ済みのビルドのいずれでも信頼設定を確認し、キャッシュしたライブラリをビルド記録と照合します。`plugins/` と `cache/plugins/` はサーバー側で管理してください。サーバーをクラッシュさせたプラグインは `quarantine release <id>` を実行するまで隔離されます。

[カメラとボーダー](../plugins/virtual-objects.md#camera-and-border)はプレイヤーごとに設定できます。[サウンドとパーティクル](../plugins/worlds-and-blocks.md)は一人または近くのプレイヤーに送れます。

### プラグインのリソースパック {#plugin-resource-packs}

プラグインがプレイヤーにリソースパックを渡す方法は 2 つあります。どちらもゲームのポートからダウンロードされるため、設定は不要です。

**プラグインの `assets/` フォルダーから作られるパック**は、サーバーの `resource-pack` とは別に、参加するすべてのプレイヤーに提示されます。プレイヤーは断ることができます。Calcite は有効なプラグインのバンドルまたはソースフォルダーにある `assets/` を統合します。同じパスを 2 つのプラグインが提供する場合、最後に読み込んだものが優先され、競合はログに記録されます。プラグインのリロードで内容が変わると、パックは置き換えられます。バニラの `/reload` はこのパックを再生成しません。このパックが不要な場合は、`plugin-resource-pack-assets` を `false` にしてください。

**プラグインが公開するパック**は、サーバーの稼働中に、プラグインがアドレスを渡したプレイヤーに届きます。プラグインを作る方は[リソースパック](../plugins/resource-packs.md)をご覧ください。

Calcite は、ゲームのポートから配信する各パックのコピーを `cache/plugins/packs/` に置き、パックが置き換えられるか取り下げられるか、プラグインまたはサーバーが停止した時点で削除します。プラグインを取り除いてもコピーは残りません。`calcite.properties` には、これらのパックのための次の設定があります。

| 設定 | 既定値 | 内容 |
| --- | --- | --- |
| `plugin-resource-pack-assets` | `true` | プラグインの `assets/` フォルダーから作られるパックをプレイヤーに提示するかどうかです |
| `plugin-resource-pack-url` | 空 | すべてのパックのアドレスの先頭部分です。プレイヤーが参加時のアドレスからダウンロードできない場合に使います。この URL 以下へのリクエストにはゲームのポートが応答します。`plugin-resource-pack-bind` を設定した場合は、その待ち受けアドレスが応答します |
| `plugin-resource-pack-bind` | 空 | パック専用の待ち受けアドレスとポートです（例: `127.0.0.1:8660`）。リクエストをここへ転送する Web サーバーやリバースプロキシ向けです。`plugin-resource-pack-url` にも、プレイヤーがアクセスできるアドレスを設定してください。プロキシは URL のパスを変更せずに転送する必要があります |
| `plugin-resource-pack-downloads-per-address` | `16` | 1 つの IP アドレスがゲームのポートから同時にダウンロードできるパックの数です。`0` は無制限です |

- **Velocity:** クライアントの接続先はプロキシで、プロキシはパックを配布できません。`plugin-resource-pack-url` を設定するまで、`assets/` フォルダーから作られるパックはプレイヤーに提示されず、プラグインも自分のパックのアドレスを取得できません。`http://203.0.113.5:25566/` のようにこのサーバーへ直接届くアドレスか、リクエストをこのサーバーへ転送する Web サーバーを指定してください。
- **トンネルやその他の TCP プロキシ:** 接続をそのまま転送するものなら設定は不要です。全プレイヤーが同じ IP アドレスから来ているように見える場合は、`plugin-resource-pack-downloads-per-address` を増やすか `0` にしてください。Minecraft の通信だけを通すものではダウンロードに失敗するため、`plugin-resource-pack-url` の設定が必要です。
- **帯域幅:** ダウンロードはサーバーの回線をゲームと共有します。すべて合わせて毎秒最大 80 MiB、同時に最大 256 件です。サーバーを守っているのはこの制限です。アドレスごとの制限は、1 つのクライアントがすべての枠を占めるのを防ぐだけです。
- **再起動:** `crash-keep-players` が有効なら、ホットリスタート中もダウンロードは続きます。無効な場合は切断され、プレイヤーはやり直す必要があります。
- **アクセス:** ゲームのポートはパックを暗号化されていない HTTP で送ります。パックのアドレスを知っていれば誰でもダウンロードできます。

### プラグインディレクトリ {#the-plugin-directory}

`update --plugins` は、署名された鍵リストとインデックスをプラグインディレクトリから取得します。サーバー本体が最新でも、インデックスに登録されたインストール済みの `.calcite` バンドルを、承認済みの新しいリリースに更新します。インストール前に承認された ID、バージョン、SHA-256 が完全に一致することを確認します。`--force` で承認を省略することはできません。インストール済みのリリースがその後ディレクトリで取り下げられた場合は、そのことを伝え、そのまま残します。動作中のプラグインは、できる場合はその場でリロードされ、できない場合は次の再起動まで古いバージョンが動きます。サーバーが自動で再起動するのは、Calcite も更新されたときだけです。定期更新ではプラグインをインストールしません。[`/plugin`](installing-plugins.md) は公式ディレクトリからだけインストールします。

どのディレクトリを使うかは `calcite.properties` の 3 つの設定で決まります。

| 設定 | 既定値 | 内容 |
| --- | --- | --- |
| `plugin-directory-url` | `https://plugins.calcitemc.com/` | `keys.json`、`index.json`、`blobs/` の取得先。`https://` で `/` で終わること。`http://` はこのマシン上のみ |
| `plugin-directory-id` | `official` | ディレクトリの署名が示す ID |
| `plugin-directory-root-keys` | 空 | 公式以外のディレクトリのルート鍵。それぞれ鍵 ID、空白、小文字 16 進 64 桁の公開鍵で、カンマ区切り |

公式ディレクトリ `official` は、Calcite に組み込まれたルート鍵だけで信頼されます。設定でルート鍵を追加することはできず、`official` と一緒にルート鍵を設定すると `update --plugins` は中止されます。別のアドレスを設定するとミラーになり、同じ組み込みの鍵で検証されます。

独自のディレクトリには、独自の ID、アドレス、少なくとも 1 つのルート鍵が必要です。ルート鍵の公開鍵は `calx src/directory/keys.calx public ROOT.pem` で表示できます。`Official` のように大文字小文字だけが違う `official` は拒否されます。

使えない設定があってもサーバーは起動します。起動時に問題がログに出て、修正するまで `update --plugins` は同じ理由で中止され、Calcite も更新しません。各ディレクトリについて確認済みの内容は、ID ごとにワールドの隣の `plugin-directory/` に保存されます。

#### 静的ディレクトリへの署名 {#signing-a-static-directory}

独自のディレクトリは、静的ホスティングに置いたただのファイルでも構いません。`.calcite` バンドルのフォルダーから `keys.calx sign-index` で署名します。

1. 鍵を作ります。`calx src/directory/keys.calx dev --dir DIR` はテスト用の使い捨ての鍵（ルート鍵、オンライン鍵、鍵リスト）を `DIR` に作り、ディレクトリ ID の `dev` と、`plugin-directory-root-keys` に書くルート鍵を表示します。本番のディレクトリでは、`keys.calx new` で 2 つの鍵を作り、ルート鍵はオフラインで保管し、鍵リストに `keys.calx sign-keys` で署名します。各コマンドのオプションは `src/directory/keys.calx` の先頭にあります。
2. インデックスに署名します。

   ```sh
   calx src/directory/keys.calx sign-index --online ONLINE.pem --online-id ID --keys keys.json \
       --directory ID --bundles BUNDLES --state STATE --out OUT
   ```

   `BUNDLES` 内の新しいバンドルは、公式ディレクトリがアップロードを確認するのと同じように確認され、掲載されます。`OUT` には `keys.json`、`index.json`、`blobs/` が書き出されます。
3. `OUT` をそのままアップロードし、`plugin-directory-url` にそのアドレス、`plugin-directory-id` に ID、`plugin-directory-root-keys` にルート鍵を設定します。

`STATE` は保管し、公開しないでください。各インデックスは、そのフォルダーで最後に署名したものの次の番号になり、Calcite は確認済みのものより古いインデックスや、同じ番号の別のインデックスを拒否します。`STATE` を失った場合は、最後のインデックスより大きい `--index-floor` を付けた鍵リストにルート鍵で署名します。インデックスの有効期間は 7 日（`--days` で短くできます）で、鍵リストにあるオンライン鍵の期限を超えることはないので、切れる前に署名し直してください。新しいバンドルはファイル名の順に掲載され、Calcite はプラグインごとに最後に掲載されたものを最新のリリースとして扱います。バンドルを `BUNDLES` から外しても、リリースは `--withdraw SHA256` で取り下げるまで掲載されたままです。取り下げは元に戻せません。`--reason TEXT` を付けると、取り下げる各リリースとともにその理由を `STATE` に記録します。バンドルが拒否されたとき、`OUT` のインデックスで取り下げられているとき、鍵リストが `OUT` にあるものより古いとき、インデックスの番号が `OUT` にあるもの以下になるとき、`OUT` にディレクトリのファイル以外のものがあるときは、`sign-index` は `OUT` に何も書き込みません。

### プラグインファイルの移行 {#migrating-plugin-files}

プラグインのファイル API が `plugins/<id>/` を直接使っていたバージョンからアップグレードしても、Calcite は既存のファイルを自動で移行しません。

1. サーバーを停止し、`plugins/` をバックアップします。
2. プラグインがファイル API 経由でアクセスするデータファイルだけを `plugins/<id>/files/` に移します。マニフェスト（`plugin.toml`）、バイナリ、設定（`config.toml`）、SQLite データベース（`plugin.sqlite`）は元の場所に残します。
3. 相対パスは変えません。例えば、必要に応じて `plugins/maps/files/tiles/` を作成し、`plugins/maps/tiles/spawn.json` を `plugins/maps/files/tiles/spawn.json` に移します。移行先に同名のファイルがある場合は上書きせず、両方を比較して競合を解消してからサーバーを再起動します。
