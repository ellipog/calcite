---
title: プロファイリング
description: Linux で perf を使って Calcite サーバーをプロファイリングする方法と、フレームポインタ付きで Calcite をビルドする方法です。
---

# プロファイリング

Linux のナイトリービルドはすべての関数でフレームポインタを保持しているため、`perf record -g` で各サンプルのコールスタック全体をたどれます。また、シンボルもストリップされていないため各関数名が表示されます。フレームポインタによる測定可能なオーバーヘッドはありません。同じ録画セッションを 6 回リプレイしたところ、有効時が 8.7〜10.4 秒、無効時が 9.2〜10.6 秒でした。

## サーバースレッド {#the-server-thread}

ティックはプロセスの最初のスレッド（スレッド ID はプロセス ID と同じ）で実行されます。以下は 15 秒間、毎秒 499 回サンプリングする例です。

```sh
perf record -F 499 -g -t "$(pidof calcite)" -o calcite.data -- sleep 15
```

`-t` の代わりに `-p` を使うと、チャンク生成ワーカーやネットワークスレッドを含む全スレッドをサンプリングします。記録中にコンソールで `tick query` を実行すると、その時点の 1 ティックあたりの処理時間（ミリ秒）を確認できます。

結果の読み方は以下のとおりです。

| コマンド | 表示内容 |
| --- | --- |
| `perf report -i calcite.data --children --sort symbol -g none` | 各関数とその呼び出し先を含めたサンプル割合 |
| `perf report -i calcite.data --no-children --sort symbol -g none` | 各関数自身のコードにおけるサンプル割合 |
| `perf report -i calcite.data --no-children --sort symbol -g caller --symbol-filter=NAME` | `NAME` に至るコールスタック |

関数名はモジュールパスと関数名を `__` でつないだ形式です。たとえば `server_level__Level__structure_starts_at` は `src/server/level.calx` の `Level.structure_starts_at` を指します。

## `--call-graph dwarf` を使わない理由 {#not---call-graph-dwarf}

`--call-graph dwarf` は各サンプルでスタックの最大 64 KB のみをコピーしてアンワインドします。毎ティック通る関数の中にはそれ以上のスタック領域を使うものがあり（`Network.tick_level` は 150 KB）、スタックがサンプルの 1〜2 フレーム上で途切れてしまいます。代わりに `-g` でフレームポインタをたどってください。

## Docker 内で使う場合 {#in-docker}

コンテナ内で perf を実行するには `--cap-add PERFMON` を付けてコンテナを起動する必要があります。ホスト側の perf から、ホストから見えるプロセス ID を指定してサーバーをサンプリングすることもできます。

## 自前ビルドの場合 {#your-own-build}

ソースからビルドする際に `CALX_PROFILE=1` を付けるとフレームポインタが保持されます。

```sh
CALX_PROFILE=1 calx build --release src/calcite.calx -o calcite
```

Windows ビルドではこれは不要です。Windows のプロファイラはすべての x64 プログラムが持つアンワインドテーブルを使用します。

## プラグイン {#plugins}

プロファイルの記録中かどうかにかかわらず、プラグインへの呼び出しはすべて計測されます。プラグインの時間はそのプラグイン自身の分だけです。ハンドラーが別のプラグインのサービスを呼んだ場合、サービスにかかった時間は呼び出し元ではなく提供側のプラグインに計上されます。これは `plugin-tick-budget-ms` とは異なります。予算のほうは、呼び出し元が待ったサービスの時間も呼び出し元に計上します。ワールド生成などのワーカーステージは tick の外で動くため、別に集計されます。

各プラグインはハンドラーごと（`on_load`、`command`、`task`、各イベントなど）に、呼び出し回数、時間、最長の呼び出し、予算超過、障害を記録します。1 tick あたりの時間は直近約 1 分の移動平均です。

- プラグインが読み込まれていれば、`/tps`、`/mspt`、`/health` に 1 tick あたりのプラグイン時間が表示されます。`/profile plugins` は各プラグインのデータと、時間のかかったハンドラーを一覧します。
- その tick にプラグインが時間を使っていれば、ラグスパイクや `/profile monitor` の行に、最も時間を使ったプラグインと最も遅いハンドラーが表示されます。
- プロファイルのレポートには、記録中の各プラグインのデータを持つ `plugins` リストと、各 tick と各スパイクのプラグイン時間が入ります。
- コンソールのバーには、有効なプラグインの数と 1 tick あたりの時間が表示されます。
- `enable-query` が有効なとき、フルクエリは Bukkit と同じく有効なプラグインとそのバージョンを載せます。`calcite.properties` で `query-plugins=false` にするとバニラと同じく何も載せません。
- 管理サーバーは `calcite:plugins` に各プラグインのデータを JSON で返します。`rpc.discover` には載らないため、そのドキュメントはバニラのままです。

## 過負荷警告の見方 {#overload-warnings}

バニラと同様に、ティックループが `1 s + 20 * step`（20 TPS では 2 秒）以上遅れ、前回の警告から少なくとも `10 s + 100 * step` のゲーム内時間（20 TPS では 15 秒、300 ティック）が経過すると過負荷警告が出ます。`logs/latest.log` と `console-style=vanilla` はバニラと完全に同じ `Can't keep up! Is the server overloaded? Running Xms or Y ticks behind` を出力します。

この 300 ティックのスロットル間隔があるため、継続的な高負荷では単発のフリーズではなく間隔全体の累積遅延が表示されます。たとえば平均 85 ms/ティックの場合、300 ティックの実時間は約 25.5 秒かかる一方でゲーム内時間は 15 秒しか進まないため、約 25 秒ごとに約 10,500 ms（約 210 ティック）分の警告が出ます。`console-style=calcite` では対象時間と平均ティック時間も併記されます（例：`直近 25 秒で合計 10500 ms 遅延（平均 85 ms/ティック）、210 ティックをスキップ`）。継続的な過負荷と単発スパイクの見分けには `/mspt` や `/profile spikes` を使ってください。
