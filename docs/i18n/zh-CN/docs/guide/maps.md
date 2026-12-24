---
title: 世界与生成器的地图
description: 将已保存的世界或生成器的地形以俯视图、剖面或 3D 绘制为 PNG，检查生成器每次是否生成相同的区块，并在 CI 中比较图片。
---

# 世界与生成器的地图

以下三个命令无需启动服务端或游戏即可查看地形：

| 命令 | 说明 |
| --- | --- |
| `calcite --render WORLD` | 绘制已保存的世界。 |
| `calcite --render-generator PLUGIN` | 绘制插件的生成器所生成的地形。 |
| `calcite --check-generator PLUGIN` | 多次生成相同的区块，并说明结果是否一致。 |

将 `PLUGIN` 换成 `vanilla` 即为游戏自带的生成器。图片为 PNG 文件，默认保存在当前文件夹，可用 `--out` 指定其他位置。

![512 × 512 格原版地形的俯视地图](../../../../guide/images/map.png)

```sh
./calcite --render-generator vanilla --seed 5
```

```text
已绘制 minecraft:overworld 的 1024 个区块，范围从 -256, -256 到 255, 255，保存为 vanilla-blocks.png（512 × 512 像素）
```

## 绘制已保存的世界 {#draw-a-saved-world}

指定世界所在的文件夹：

```sh
./calcite --render world
```

该命令会绘制主世界中所有已保存的内容，俯视视角，上方为北。它只需要世界本身：不需要 EULA、插件或任何游戏文件。

- **绘制的是已保存的内容。** 如果服务端正在运行，请先在其控制台执行 `save-all flush`。绘制时世界可以保持打开。
- **只读取，不写入。** 由旧版本保存的区块仅为绘图而升级，世界中的内容不会改变。
- **无法绘制的部分为透明：** 不存在或尚未生成完成的区块、无法读取的区块，以及由更新的版本保存的区块。后两种会在输出中计数。服务端当时正在写入的区块也可能计入其中，如有这种情况，请重新绘制。

## 绘制生成器 {#draw-a-generator}

`PLUGIN` 可以是：

- 打包好的 `.calcite` 文件；
- `calcite --pack-plugin` 能够打包的文件夹；
- `.wasm` 文件，清单文件与其放在一起；
- 插件源码所在的文件夹。

```sh
./calcite --render-generator my_generator --seed 5 --area -512,-512,511,511
```

插件会先复制再加载，因此其文件夹中的内容不会改变。没有 WebAssembly 的插件会从源码构建。这需要 Calx，以及 SDK：依次在插件的 `calx.toml` 所指位置、插件文件夹旁边和 `plugins/sdk` 中查找。之后插件代码会在你的机器上运行，且没有沙箱，因此请只指定你信任的插件。与在服务端上一样，已构建好的原生库不能生成地形：参见[世界生成](../plugins/worldgen.md#when-it-runs)。

区块的生成方式与 `/pregen` 相同，存放在临时文件夹中，结束后删除。游戏数据取自当前文件夹的 `cache`，也就是服务端存放数据的位置。如果那里没有，在 `eula.txt` 中设置 `eula=true` 即表示同意 [Minecraft 的 EULA](https://aka.ms/MinecraftEULA)，随后便会下载。

## 选项 {#options}

`--render` 和 `--render-generator` 支持以下选项：

| 选项 | 说明 | 省略时 |
| --- | --- | --- |
| `--view blocks` | 每一列最高的方块。斜坡带有阴影，水越深颜色越暗。 | 即此视图 |
| `--view biomes` | 每种生物群系一种颜色。 | |
| `--view heights` | 地面高度：海平面及以下为蓝色，往上依次为绿色、黄色、棕色和白色。 | |
| `--area X1,Z1,X2,Z2` | 两个对角处的方块。 | 所有已保存的内容；对于生成器，则为 0, 0 周围的 512 × 512 格 |
| `--slice X1,Z1,X2,Z2` | 沿一条线切开地面，从侧面显示。 | 俯视地图 |
| `--look YAW,PITCH` | 以 3D 显示方块，可从任意方向观看。可搭配[更多选项](#look-at-it-in-3d)。 | 俯视地图 |
| `--y LOW,HIGH` | 剖面或 3D 图片的最低和最高方块。 | 维度的全部高度 |
| `--only BLOCKS` | 只显示[这些方块](#show-only-some-blocks)。 | 所有方块 |
| `--without BLOCKS` | 不显示这些方块。 | 所有方块 |
| `--dimension ID` | 维度，例如 `minecraft:the_nether`。 | `minecraft:overworld` |
| `--scale N` | 每 N × N 格方块对应一个像素，最大为 1024。 | 1 |
| `--out FILE.png` | 图片文件。已有的同名文件会被替换。 | 新的文件名，例如 `world-the_nether-biomes.png` |

`--render-generator` 还支持以下选项：

| 选项 | 说明 | 省略时 |
| --- | --- | --- |
| `--seed N` | 世界种子，可以是数字或文本，与 `server.properties` 中相同。 | 0 |
| `--view density` | 绘制由 `--function` 指定的密度函数。 | |
| `--function ID` | 密度函数，例如 `minecraft:overworld/final_density`。 | |
| `--y N` | 在地图上绘制密度函数时所取的高度。 | 64 |

每个方块使用其地图颜色编号对应的颜色，每种生物群系各有一种颜色。这些颜色由 Calcite 自行选定，并非游戏的颜色。来自插件或数据包的方块或生物群系，其颜色由名称算出，在每张图片中都相同。

## 切开地面 {#cut-through-the-ground}

剖面可以显示洞穴、悬空地形以及地下的组成。线的第一个端点在左侧：

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160
```

![512 格原版地形的剖面，地下有洞穴](../../../../guide/images/slice.png)

线可以朝任意方向，图片的宽度等于线的长度。空气为透明。使用 `--view biomes` 时，没有方块的地方生物群系颜色较浅。`--view heights` 和 `--area` 不能与剖面一起使用。

## 查看密度函数 {#look-at-a-density-function}

原版的生成器以及 Terralith 等数据包用密度函数塑造地面：值大于 0 的地方为石头，小于 0 的地方为空气或水。`--view density` 会绘制一个密度函数，大于 0 为棕色，小于 0 为蓝色，等于 0 为白色。下面是与上文相同的剖面：

```sh
./calcite --render-generator vanilla --seed 5 --slice -256,0,255,0 --y -64,160 --view density --function minecraft:overworld/final_density
```

![同一剖面中最终密度函数的值，地下为棕色，空中为蓝色](../../../../guide/images/density.png)

```text
已绘制 minecraft:overworld/final_density 的剖面，从 -256, 0 到 255, 0，高度 -64 到 160，保存为 vanilla-density-slice.png（512 × 225 像素）
其值从 -0.45833334 到 0.43309215：低于 0 为蓝色，高于 0 为棕色，等于 0 为白色
```

图片中离 0 最远的值颜色最深，因此两张图片即使看起来一样，数值也可能不同。最后一行可以区分它们。

## 以 3D 查看 {#look-at-it-in-3d}

`--look` 以方块的真实形状显示。它需要以度为单位的偏航角和俯仰角，即游戏 F3 界面中 “Facing” 后面的两个数字：偏航角 0 朝南，90 朝西，180 朝北，-90 朝东；俯仰角 90 为垂直向下。

```sh
./calcite --render-generator vanilla --seed 5 --area -128,-128,127,127 --look 45,30
```

![256 × 256 格原版地形的 3D 图片，切开的侧面露出洞穴和湖泊](../../../../guide/images/3d.png)

单独使用时，得到包含整个区域的等轴测图片。可搭配以下选项：

| 选项 | 说明 | 省略时 |
| --- | --- | --- |
| `--fov DEGREES` | 以透视方式绘制，数值为从上到下的视角度数，1 到 170。 | 等轴测；使用 `--from` 时为 70 |
| `--from X,Y,Z` | 相机的位置。 | 能容纳全部内容的位置 |
| `--size W,H` | 图片的宽度和高度，以像素为单位。 | 1280,960 |
| `--structures` | 为每个结构及其每个部分画出边框。 | 无边框 |
| `--structure ID` | 只显示一个结构，不显示周围内容。 | 整个区域 |

- **每个方块只有一种颜色，** 与地图上相同，顶面比侧面亮。没有材质、光照和阴影，也没有生物或其他实体。
- **水、玻璃、冰和黏液块是半透明的，** 厚薄不影响透明程度。
- **要查看地下，** 用 `--y` 去掉上面的部分，例如 `--y -64,30`。
- **要靠近一些，** 先用 `--fov` 绘制。输出会给出相机的位置，再把更近的位置传给 `--from`。
- **其他视图：** `--view biomes` 和 `--view heights` 为相同的形状着色。`--view density`、`--slice` 和 `--scale` 不能与 `--look` 一起使用。

`--structure` 在区域内查找该结构，如有多个，则取最靠近中心的一个：

```sh
./calcite --render-generator vanilla --seed 5 --area 0,512,511,1023 --look 45,30 --structure minecraft:village_plains
```

![单独显示的平原村庄 3D 图片，有房屋、道路和农田](../../../../guide/images/village.png)

如果没有该结构，会列出区域内有哪些结构。

## 只显示部分方块 {#show-only-some-blocks}

`--only` 和 `--without` 接受用逗号分隔的方块和方块标签，适用于地图、剖面和 3D 图片。标签以 `#` 开头，需要加引号，因为大多数 shell 会把该行其余部分当作注释。下面的命令显示钻石的位置：

```sh
./calcite --render-generator vanilla --seed 5 --area -64,-64,63,63 --look 45,30 --only "#minecraft:diamond_ores"
```

对于已保存的世界，使用标签需要游戏数据，其来源与生成器相同。无法识别世界的数据包添加的标签。

## 检查生成器 {#check-a-generator}

无论以什么顺序请求区块、由多少个线程生成，生成器每次都必须生成相同的区块。否则，种子相同的两个服务端会得到不同的世界。

```sh
./calcite --check-generator my_generator --seed 5
```

```text
使用 --workers 1,4,8 以及以相反顺序使用 --workers 8 时结果相同。区块：minecraft:overworld 的 1024 个，范围从 -256, -256 到 255, 255
```

该命令分别用 1、4 和 8 个线程生成区块，再用 8 个线程以相反顺序生成一次，并将方块、生物群系和实体与第一次的结果比较。`--workers 1,16` 可以尝试其他线程数，最多 8 个。它也支持 `--seed`、`--area` 和 `--dimension`。

如果某个区块不同，它会指出是哪个区块，以及第一个不同的方块或生物群系，并以状态码 1 结束：

```text
区块 3, -2 在使用 --workers 4 时与使用 --workers 1 时不同
51, 64, -27 处的方块先前是 minecraft:granite，现在是 minecraft:diorite
```

常见原因是插件在区块之间保留了状态，例如计数器或自己的随机数生成器。请改用 [`worldgen_seed()`](../plugins/worldgen.md#calls)。

有一点不在检查范围内。在有玩家的服务端上，树木和矿石与原版一样按请求区块的顺序放置，因此两个区块相接处每次运行可能会有差异。检查时则与 `/pregen` 一样，按位置放置。

## 在 CI 中比较图片 {#compare-pictures-in-ci}

相同的区块会得到逐字节相同的文件，因此保存在插件仓库中的图片可以反映地形何时发生了变化。用固定的种子和区域绘制并提交，然后让 CI 重新绘制并覆盖旧图片：

```sh
set -e
curl -fsSL https://calcitemc.com/download/archive/calcite-linux-x64.tar.gz | tar xz
cd calcite
echo eula=true > eula.txt
./calcite --check-generator ../my_generator.calcite --seed 5
./calcite --render-generator ../my_generator.calcite --seed 5 --out ../maps/blocks.png
./calcite --render-generator ../my_generator.calcite --seed 5 --slice -256,0,255,0 --out ../maps/slice.png
cd ..
git diff --exit-code -- maps
```

脚本会在第一个失败的命令处停止；图片有变化时，`git diff` 会失败。如果变化是有意为之，提交新图片即可，拉取请求会将新旧图片并排显示。

- 在多次运行之间保留 `cache` 文件夹，游戏数据就只需下载一次。
- 更新的 Calcite 或 Minecraft 版本也可能改变图片。更换版本时请重新绘制。
- 要查看两张图片的不同之处，可使用 [ImageMagick](https://imagemagick.org)：`compare before.png after.png difference.png`。

一张图片只显示其中能看到的内容。`--check-generator` 会比较每个方块，但只在自己的几次运行之间比较，不会比较插件的两个版本。

## 限制 {#limits}

- **尺寸：** 67,108,864 像素，例如 8,192 × 8,192。更大的图片会在绘制前被拒绝。对于地图和剖面，提示信息会给出可行的最小 `--scale`；对于 3D 图片，请使用更小的 `--size`。
- **生成器生成的区块：** 262,144 个，即 8,192 × 8,192 格所含的区块数。
- **内存：** 以最大尺寸绘制已保存的世界约需 700 MB。生成器生成 1,024 个区块约需 600 MB，生成 16,384 个约需 1.1 GB。
- **时间：** 在 32 线程的 Intel Core i9-13900K 上，绘制生成器的 1,024 个区块不到 1 秒，16,384 个区块需 4.5 秒，检查 1,024 个区块约需 6 秒。
- **3D：** 4,096 个区块，即 1,024 × 1,024 格所含的区块数，图片每边最多 16,384 像素。在同一处理器上，1,024 个区块约需 600 MB 和 1.3 秒，4,096 个约需 900 MB 和 2.5 秒，最大的图片则需 1 GB 和 10 秒。

命令无法完成所要求的操作时会说明原因，并以状态码 1 结束。按 Ctrl+C 可以中止，它会删除已生成的内容。
