---
title: 設定
description: プラグインの config.toml を読み取り、ファイルがなければ既定値で作成します。
---

# 設定

tools/gen_plugin_abi.calx が plugins/api/v1/calcite_v1.toml から生成したファイルです。手動で編集しないでください。

プラグインの設定ファイル `config.toml`。

## config_read

現在のティックにおけるプラグインの設定を取得します。再読み込みは同期バリアで反映されます。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 88 | 1.0 | region, global, net, server, live | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_config_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

結果: `str`. `plugins/<id>/config.toml` の TOML テキスト。

## config_write_default

初回起動時に既定の設定をすべて書き込みます。古い設定ファイルがある場合は、不足しているキーを追加します。

| ID | 導入バージョン | スコープ | ケイパビリティ | 機能 | API |
| --- | --- | --- | --- | --- | --- |
| 89 | 1.0 | global, ロード時のみ | なし | `core` | プロトコルバージョンに非依存 |

```c
int32_t calcite_v1_config_write_default(uint64_t ctx, const uint8_t* toml_ptr, size_t toml_len);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `toml` | `str` | TOML 形式の既定の設定。 |

成功時は 0 を返します。
