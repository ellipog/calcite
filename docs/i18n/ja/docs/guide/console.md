---
title: コンソール
description: Calcite のコンソールの 2 つの表示スタイル、ダッシュボード、使用できるコマンド、ログファイルについて説明します。
---

# コンソール

Calcite のコンソールはバニラと同様に動作するため、バニラのログ行を読み取るホスティングパネルやラッパーでもそのまま使えます。端末上では Calcite 独自の表示に切り替えることもできます。

## 2 つのスタイル {#two-styles}

`calcite.properties` の `console-style` で選択します。

- **`auto`**（デフォルト）：端末では Calcite 独自の表示を使い、ファイル、パイプ、またはホスティングパネル（`P_SERVER_UUID` で判別される Pterodactyl や Pelican など）ではバニラと完全に同じ行を出力します。Pterodactyl、Pelican、AMP、Crafty などのホスティングパネルやラッパーは `Done (...)! For help` のような行を読み取ります。
- **`calcite`** または **`vanilla`**：常に指定したスタイルを使用します。

`logs/latest.log` には常にバニラ形式の行が記録されます。

`Done (...)! For help` は、プレイヤーが参加できるようになった時点で出力されます。プラグインがある場合は、プラグインの準備が終わった後です。表示される時間は `Preparing level` から数えるため、プラグインの準備にかかった時間も含まれます。

Calcite スタイルでは、サーバーの準備完了時にバニラの `Starting minecraft server version` から `Done` までの行の代わりにカードを表示します。以降は時刻・記号・メッセージの順で出力され、`→` は参加、`←` は退出または拒否、`▲` は警告、`×` はエラーを表します。`Loading properties` のように運用者にとって新しい情報がない行は省略されます。`NO_COLOR` を設定するとレイアウトを維持したまま色だけを無効にします。

## ダッシュボード {#the-dashboard}

`console-dashboard=bottom` または `top` を設定すると、ログがスクロールする端末の上端または下端にバーを固定表示し、1 秒ごとに更新します。

```text
            ›  stop
    calcite    20.0 TPS · 1.4 MSPT · 3.2% CPU · 214 MB / 16 GB RAM · 1/20 players · 441 chunks · up 12m 4s
```

- **TPS** は直近 100 ティックの 1 秒あたりティック数、**MSPT** はその平均処理時間（ミリ秒）です。TPS は 19.5 未満で黄・15 未満で赤、MSPT は 40 超で黄・50 超で赤に変わります。
- **CPU** は直近 1 秒間の全コアに対するプロセスの使用率、**RAM** は使用量と上限（マシンメモリまたはコンテナ上限）です。
- **Players**（プレイヤー数）、その描画範囲内の **chunks**（チャンク数）、**up**（稼働時間）が表示されます。
- プラグインが有効な場合は、その数と 1 ティックあたりの処理時間（ミリ秒）も表示され、20 以上で黄・40 以上で赤に変わります。`pregen` の実行中は、完了率と 1 秒あたりのチャンク数も表示されます。

CPU は 80% 以上で黄・95% 以上で赤、RAM は使用できる量の 80% 以上で黄・90% 以上で赤に変わります。端末の幅が狭く 1 行に収まらない場合、バーは 2 行になります。

コマンドはバー横の `›` の後に入力します。矢印キー、Home・End、Ctrl+左/右での単語移動、上下キーでの入力履歴、Ctrl+A・E・U・K・W など、シェルと同様のキー操作が使えます。Ctrl+C でサーバーを停止し、2 回目の Ctrl+C で即座に終了します。

バーはサイズを取得でき raw 入力を受け付ける端末でのみ描画され、ファイル、パイプ、ホスティングパネルでは通常のログだけが出力されます。

## コマンド {#commands}

コンソールはバニラと同じコマンドをティック間に受け付けるため、ホスティングパネルからの `stop` などもそのまま動作します。バニラの専用サーバーにあるコマンドはすべてバニラ自身のコマンドツリーから読み込まれており、引数、エラー、フィードバック、結果もバニラと同じです。コンソールとプレイヤーそれぞれの権限レベルに従って動作し、未知のコマンドにはバニラと同じ応答を返します。

バニラと挙動が異なる箇所は以下のとおりです。

- **`locate`**：バニラが最初に見つけた地点で探索を終えるのに対し、Calcite は該当するディメンション全体から最も近い構造物・バイオーム・POI を探します（[locate structure](../../../../../rig/differences/locate-nearest.md)、[locate biome](../../../../../rig/differences/locate-biome-nearest.md)、[locate poi](../../../../../rig/differences/locate-poi-anywhere.md)）。時間のかかる探索でもティックを止めず、完了後に結果を返します。
- **`jfr`**：Calcite は JVM ではないため、Flight Recorder のない JVM と同様に失敗します（[jfr](../../../../../rig/differences/no-flight-recorder.md)）。Calcite が計測できる情報は `perf` と `debug` で記録できます。
- **`test`**：バニラにある 2 種類のテスト、ファンクションテストとブロックベースのテストを実行します。それ以外の種類のテストは、Calcite がまだ実行できないテストとして失敗します。
- **`version`**：最後に Calcite のビルドの行が加わります。リリース（または開発ビルドであること）、コミット、プラットフォームを示します。

Calcite 独自のコマンドはバニラのコマンドの後に並びます。`gmc` などの短縮形、`flyspeed`、`dimension`、`language`、`tps`、`mspt`、`health` には権限レベル 2、`profile` にはレベル 3、`diag`、`pregen`、`restart`、`update`、`upgrade`、`quarantine`、`agents`、`moment`、`plugin` にはレベル 4 が必要です。

| コマンド | 内容 |
| --- | --- |
| `gmc`, `gms`, `gma`, `gmsp` `[<player>]` | `gamemode creative`、`survival`、`adventure`、`spectator` の短縮形 |
| `tps` | 現在の TPS（5 秒、10 秒、1 分、5 分、15 分）、10 秒間の MSPT、CPU、RAM |
| `mspt` | 10 秒、1 分、5 分間のティック時間（平均、p50、p95、p99、最大）と、時間のかかったティックフェーズ |
| `health` | サーバーの状態の一覧：TPS、MSPT、CPU、RAM、ディメンションごとの数、ワーカーのキュー、ラグスパイク |
| `profile ...` | 内蔵プロファイラー：`start`、`stop`、`status`、`cancel`、`spikes`、`entities`、`chunks`、`plugins`、`xray`、`monitor`（[サーバーのラグを調べる](profiling.md)） |
| `diag [full]` | 問題の調査に必要な情報を 1 つのファイルに書き出します：バージョン、マシン、設定、ティック、直近のクラッシュレポート、ログの末尾、プロファイル（[調査用のファイル](profiling.md#a-file-to-hand-over)） |
| `pregen ...` | 指定範囲のチャンクを事前に生成します（[チャンクを事前生成する方法](../pregen.md)） |
| `restart`, `restart transfer`, `restart into <path>` | サーバーを再起動します。可能な場合はプレイヤーの接続を維持します。`restart into` を使えるのはコンソールと、`restart-into-from-rcon=true` の場合の RCON だけです（[ホットリスタート](../hosting.md#hot-restarts)） |
| `update [check\|rollback\|<tag>] [--plugins] [--force]` | 同じ Minecraft バージョンの最新ビルドをインストールする、新しいビルドがあるかどうかを表示する、または 1 つ前のビルドに戻します（[アップデートとアップグレード](configuration.md#updates-and-upgrades)） |
| `update channel [release\|nightly]` | サーバーがナイトリーと安定版のどちらに従っているかを表示する、または切り替えます |
| `upgrade [check\|<version>] [--no-backup] [--no-plugins] [--force]` | 新しい Minecraft バージョンに移るか、利用できる新しいバージョンを一覧表示します（[アップデートとアップグレード](configuration.md#updates-and-upgrades)） |
| `quarantine list`, `quarantine release <id>` | サーバーをクラッシュさせてワールドから隔離されているものを一覧表示するか、そのうち 1 つの隔離を解除します（[隔離](../hosting.md#the-crash-report-and-the-quarantine)） |
| `agents [list]`, `agents add <name> <level>`, `agents remove <name>` | サーバーを使える AI エージェントを一覧表示するか、キーを発行または取り消します（[AI エージェント](configuration.md#ai-agents)） |
| `moment [list]`, `moment save <name>`, `moment back <name> [run]`, `moment delete <name>` | サーバーのモーメントを一覧表示、保存、削除するか、モーメントに戻ります（[モーメント](configuration.md#moments)） |
| `plugin ...` | プラグインの検索、インストール、更新、削除、リロードを行います（[プラグインのインストール](installing-plugins.md)） |
| `flyspeed [<speed>]` | テスト用にプレイヤーの飛行速度をバニラの倍率で指定します（最大 1,000）。飛行中は移動速度上限も合わせて引き上げられるため、高速飛行時に引き戻されません |
| `dimension <dimension> [<player>]` | テスト用にプレイヤーを別のディメンションへ移動します |
| `language [auto\|en\|zh\|ja\|es\|pt\|nb\|sv\|de\|pl]` | Calcite のコマンドやゲーム内メッセージの言語を確認・変更します（コンソールから実行するとコンソール UI と Calcite サーバーログの言語も切り替わります） |

Paper 向けのプラグインは、Paper と同じように、`/health` などこれらのコマンドの名前を引き継ぐことがあります。プラグインの開始時に、ログに一度だけ記録されます。そのとき Calcite 自身のコマンドは `/calcite:health` になります。この名前はいつでも使えるので、スクリプトではこちらを使ってください。

## チャットでの表示 {#in-chat}

プレイヤーが Calcite のコマンドを実行すると、答えは色付きの線の横に表示されるので、どこからどこまでがその答えかがわかります。色は結果を表します。

| 線の色 | 意味 | 例 |
| --- | --- | --- |
| 青 | 答え、変更した設定、または始まった処理 | `tps`、`flyspeed`、プラグインストアのページ |
| 緑 | 完了したか、することが残っていなかった | バックアップが保存された、またはすでに最新ビルドである |
| 黄 | 操作を待っているか、頼んだとおりにはならなかった | 再起動を待っている新しいビルドやプラグイン |
| 赤 | 実行されなかったこととその理由 | ダウンロードの失敗 |

サーバーが確認やダウンロードをしている間は、ホットバーの上に表示されます。新しいビルドのダウンロードやバックアップを始めるときは、チャットにも表示されます。プラグイン名や省略された文にカーソルを合わせると残りが表示され、`[インストール]` のような角かっこの言葉をクリックすると次に進めます。コンソール、RCON、コマンドブロックには同じ答えが通常のテキストで届きます。

## ログ {#logs}

各行はコンソールと `logs/latest.log` に Mojang 形式（`[12:04:31] [Server thread/INFO]: ...`）で出力されます。ログのローテーションもバニラと同様で、起動時および日付が変わった最初の行で `logs/<day>-<N>.log.gz` へ圧縮保存されます（1 日最大 7 ファイル）。書き込み・ローテーション・圧縮はサーバースレッド外で行われるため、遅いディスクがティックを止めることはありません。
