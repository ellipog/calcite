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
