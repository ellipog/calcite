<img src="../../assets/logo/calcite-banner.png" alt="Calcite" width="100%">

<p align="center">
  <a href="../../README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>日本語</strong> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <a href="README.nb.md">Norsk</a> · <a href="README.sv.md">Svenska</a>
</p>

<p align="center">
  <a href="https://calcitemc.com/discord"><img alt="Discord" src="https://img.shields.io/badge/Discord-5865F2?logo=discord&amp;logoColor=white"></a>
</p>

[Calx](https://calxlang.com) でゼロから書かれた Minecraft Java Edition 26.4.1 サーバーです。

## 開発状況

**フェーズ 7：プラグイン対応を開発中です。** ネイティブの Calx プラグインと、サンドボックスで動く WebAssembly プラグインは、共通の `calcite_v1` API を使います。データの保存、タスクの予約、メッセージの送信、プレイヤーのインベントリの変更に対応しています。現在はゲーム内イベント、プラグインのホットリロード、プラグインカタログの開発を進めています。

**フェーズ 0 から 6 まではすべて検証に合格しました。** バニラクライアントでオンラインモードのサーバーに参加し、署名付きチャットを使えます。[検証基盤](../../rig/README.md)では、記録したセッションを使って、モブの AI、レッドストーン、流体、戦闘、アイテム、コマンドの挙動をバニラと比較します。

**並列処理。** ワールド生成、光源計算、チャンクの入出力、パケットのエンコード、圧縮、保存は tick スレッドの外で実行します。現在のサーバーはワールド全体を 1 つのリージョンとして処理します。複数のリージョンを並列にシミュレートする機能は開発中です。

## ベンチマーク

[測定](../../bench/README.md)には Linux 上の i9-13900K を使用しました。バニラ地形のワールド生成（Calcite と Pumpkin）およびライティングは Minecraft 26.4.1 で、Terralith・Terratonic 導入時の比較と Java サーバー基準値は 26.3 で測定しました。

- **バニラ一致のワールド生成。** オーバーワールド、ネザー、エンドのすべてが、検証基盤のシードグリッド上のワールド生成スイートを通過しています。Terralith と Terratonic を導入した場合、サンプリングした 264 チャンクすべてにバニラと一致すべき要素が含まれており、差異が出るブロックはチャンク装飾の順序に依存するものだけで、これはバニラ側でも固定されていません。
- **ワールドの相互変換。** バニラと Calcite の間でワールドを往復変換でき、ワールド生成、ライティング、チャンク I/O は同じ入力ログから 1 スレッドでも複数スレッドでも同一の結果が得られます。
- **生成速度：** Linux での 3 周回ローテーション中央値による[ワールド生成ベンチマーク](../../bench/README.md#worldgen-benchmark)では、データパックなし（Minecraft 26.4.1）で Calcite はサーバー全体を通して 1 スレッドで毎秒 599.2 チャンク、8 スレッドで 3,720.7 チャンク、32 スレッドで 5,538.9 チャンクを事前生成します（同じ 26.4.1 の Pumpkin は 128.8 / 518.9 / 1,346.2、26.3 の Java 基準値は C2ME が 82.8 / 664.6 / 1,265.4、Paper が 90.1 / 668.2 / 796.9、バニラが 63.1 / 229.6 / 253.0）。Terralith および Terratonic 導入時（Minecraft 26.3、C2ME ベンチマークと同構成）は Calcite が 239.5 / 1,398.0 / 1,771.6（C2ME は 57.2 / 442.8 / 848.7、Paper は 60.9 / 369.3 / 398.7、バニラは 40.4 / 86.5 / 90.2）です。
- **実クライアントでの挙動：** Mojang 公式クライアントが描画距離 32 で新規ワールドに参加すると、全 3,725 チャンクを 3.2 秒で受信します。バニラの 25 倍の速度（毎秒 269 ブロック）で飛行しても、視界内チャンクの充填率は平均 98.4%、最小でも 93.6% を維持します。
- **メモリ使用量：** アイドル時は 176 MiB、描画距離 32 で静止しているプレイヤー 1 人では 791 MiB、そのプレイヤーが 25× 速度で飛行中でも最大 1,365 MiB に収まります。
- **ライティング**は検証基盤の地形ワークロードにおいてバニラの 2.4〜3.7 倍高速で、光量はニブル単位まで完全に一致します。

ドキュメントやコミットにある CAL-163（Calcite）や CLX-580（Calx）のようなタスク番号は内部用です。バグや要望は [GitHub Issues](https://github.com/ellipog/calcite/issues) に送ってください。フェーズゲートは[開発計画](../PLAN.md)にあります。

## ダウンロード

正式リリースはまだありません。テストを通過した最新コミットが毎晩 Windows、Linux、macOS（x86-64 および ARM64）向けにビルドされます：[calcitemc.com/download](https://calcitemc.com/download) または [GitHub Releases](https://github.com/ellipog/calcite/releases)。開発版ビルドのため、既存のワールドを開く前に必ずバックアップを取ってください。Linux では glibc と CA 証明書付きの libcurl が必要です（最小限のコンテナイメージには含まれていない場合があります。[必要なパッケージ](../guide/start.md#download-a-nightly)）。起動方法や自前ビルドの手順は[スタートガイド](../guide/start.md)を参照してください。

## ドキュメント

- [Calcite の運用](../guide/README.md)：サーバーのビルドと起動、設定、プロキシ、コンソール、録画、ワールドの移行
- [Docker とホスティングパネル](ja/docs/guide/docker.md)：Docker イメージ、Docker Compose、Pterodactyl と Pelican の egg
- [開発計画](../PLAN.md)：フェーズ、タスク、ゲート
- [設計判断ログ](../decisions.md)：確定したすべての決定事項とその理由
- [チャンクの事前生成](../pregen.md)：Chunky 相当の組み込み `/pregen` コマンド
- [初めての Calx プラグイン](ja/docs/plugins/first-plugin.md) · [プラグインのパッケージ化](ja/docs/plugins/packaging.md) · [API リファレンス](../plugins/api/README.md)
- [ソースコード](../../src/README.md)：Calcite の各 Calx モジュールとそのテスト
- [オラクル検証基盤](../../rig/README.md)：Calcite をバニラとビット単位で検証する仕組み
- [ベンチマーク](../../bench/README.md)：コミットごとの 100 プレイヤー負荷計測、Terralith・Terratonic あり／なしでの Pumpkin・バニラ・Paper・C2ME とのワールド生成比較、Mojang 公式クライアントの参加・飛行とメモリ計測、バニラとのライティングエンジン比較
- [データジェネレータとテーブル](../../oracle/datagen/README.md)：バニラ JAR から生成され、Calcite のコード生成が読み込むデータテーブル
- [Web サイト](../../site/README.md)：上記ファイルから構築される公開サイトとブランドガイド

## ライセンス

Calcite は [MIT License](../../LICENSE) の下でオープンソースとして公開されています。

プラグイン API およびサンプルプラグインも MIT のため、プラグイン側には任意のライセンスを選択できます。Calcite の記述言語である Calx も MIT です。他ライセンスの項目は [NOTICE](../../NOTICE) に記載されており、コントリビューションの手順は [CONTRIBUTING](../../CONTRIBUTING.md) にまとめています。

Calcite には Mojang のコードもアセットも含まれていません。バニラのデータは Mojang 公式クライアント JAR から読み取ります。ゲームがインストール済みであればそのコピーを使用し、見つからない場合は初回起動時にデータを含む部分だけをダウンロードします。
