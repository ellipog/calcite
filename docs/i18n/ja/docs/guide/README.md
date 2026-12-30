---
title: Calcite の運用
description: Calcite で Minecraft サーバーを動かすためのガイドです。インストール、フレンドの参加、バニラや Paper からの移行、Docker、Pterodactyl、ラグ、プラグイン、設定を扱います。
---

# Calcite の運用

## 現在動作する機能 {#what-works-today}

Calcite は[計画](../../../../PLAN.md)の Phase 0 から 6 のゲートを通過しています。プラグインの Phase 7 に残るゲートは、サーバー側 Mod の移植をプラグインディレクトリに掲載することと、プラグインが自前でワールドを保存できるようにすることの 2 つです。Minecraft: Java Edition のクライアントで以下のことができます。

- サーバーリストで見つけて参加する（Mojang アカウントを使うオンラインモード、オフラインモード、直接接続、Velocity プロキシ経由のいずれにも対応）
- バニラと同様に署名検証が行われるチャットを利用する
- オーバーワールド、ネザー、エンドでバニラと同様に生成されたワールド（Terralith などのデータパックを含む）を探索し、バニラ形式でワールドを保存・読み込みする
- バニラ同様にサバイバルをプレイする：ブロックやアイテムの破壊・設置・使用、インベントリ、クラフト、精錬、醸造、エンチャント、取引、AI・繁殖・スポーンを備えたモブ、レッドストーン・流体・ブロックティック、戦闘・ステータス効果・ドロップ・進捗、襲撃・エンダードラゴン・ウィザー

テストリグがこれらをすべてバニラサーバーとパケット単位で比較しています。意図的に残している[バニラとの違い](../../../../../rig/differences/README.md)は一覧化されています。`ban`、`whitelist`、`op` をはじめとするバニラコマンドのほか、データパックのファンクション、プレディケート、アイテム修飾子、レシピ、`/reload`、`/datapack` が動作します。Calcite にまだ実装されていない機能に到達すると、コンソールに「… isn't in Calcite yet」と記録されます。[プラグイン](installing-plugins.md)は `/plugin` でインストールします。

Linux と macOS では、新しいビルドへの再起動中でもプレイヤーは接続したまま維持され、クラッシュが発生しても失われるプレイ時間は最大でおよそ 0.25 秒にとどまります。詳しくは[再起動・クラッシュ・ホスティング](../hosting.md)を参照してください。

## ページ一覧 {#pages}

1. [はじめに](start.md)
2. [フレンドと遊ぶマイクラサーバーの立て方](friends.md)
3. [バニラや Paper からの移行](vanilla.md)
4. [設定](configuration.md)
5. [Minecraft サーバーに必要な RAM はどれくらい？](server-ram.md)
6. [再起動・クラッシュ・ホスティング](../hosting.md)
7. [プレイヤーを切断せずに Minecraft サーバーを再起動する方法](restart-without-kicking.md)
8. [Docker で Minecraft サーバーを動かす](docker.md)
9. [Pterodactyl と Pelican の egg](pterodactyl.md)
10. [サーバーのラグを直す方法](lag.md)
11. [サーバーのラグを調べる](profiling.md)
12. [チャンクを事前生成する方法](../pregen.md)
13. [プロキシの背後での運用](proxies.md)
14. [1 つのポートで複数のサーバーを動かす](network.md)
15. [古いバージョンの Minecraft からサーバーに参加できるようにする方法](older-versions.md)
16. [Minecraft サーバーで X-ray を防ぐ方法](stop-xray.md)
17. [コンソール](console.md)
18. [プラグインのインストール](installing-plugins.md)
19. [Create サーバーでプラグインも使う方法](create-server.md)
20. [サーバーで Distant Horizons を使う方法](distant-horizons.md)
21. [録画とリプレイ](recording.md)
22. [ワールドとジェネレーターの地図](maps.md)
23. [Java を使わずに Minecraft プラグインを作る方法](plugin-without-java.md)
24. [初めての Calx ネイティブプラグイン](../plugins/first-plugin.md)
