---
title: calcite_v1 参考
description: Calcite 插件 API 的工作方式：调用约定、版本、能力和状态码，以及每组函数的页面。
---

# calcite_v1 参考

由 tools/gen_plugin_abi.calx 根据 plugins/api/v1/calcite_v1.toml 生成。请勿手动编辑。

版本 1.193，来源为 [`plugins/api/v1/calcite_v1.toml`](../../../../../../plugins/api/v1/calcite_v1.toml)。设计见 [`docs/plugins/DESIGN.md`](../../../../../plugins/DESIGN.md)（D2274）。

Calcite 与插件之间稳定的扁平 ABI。原生插件通过传给 `calcite_v1_bind` 的宿主表调用，WASM 插件从 `calcite_v1` 模块导入相同的函数。参数仅为普通 C 和 WASM 值：整数、浮点数、64 位句柄、上下文令牌，以及指向插件自身内存的指针与长度对。

## 调用约定 {#calling-convention}

- 每个函数都先接收上下文令牌，并返回 `i32`。负值为[状态](#statuses)。零或正数表示成功，可按函数定义为 0、计数、布尔值或结果字节数。
- `bool` 是值为 0 或 1 的 `u32`，枚举是 `u32`，句柄和上下文令牌是 `u64`。
- `str`、`bytes` 或布局参数由指向插件自身内存的指针和长度组成。`str` 使用 UTF-8。布局使用记录的小端序字节，`layouts:` 则依次排列多条记录。
- 标量结果写入最后传入的输出指针。`str`、`bytes` 或布局结果写入最后以指针和容量传入的缓冲区。函数返回结果的完整长度；若超过容量则不写入，宿主为本次调用保留字节（调用结束时丢弃）。调用方可以扩容并用 `take_result` 读取，不必重跑原调用。SDK 会自行处理。
- 原生插件通过交给 `calcite_v1_bind` 的 `CalciteHostV1` 表调用。表的槽位按函数 ID 排列，并以表的 `host` 指针为第一个参数。WASM 插件从 `calcite_v1` 模块按名称导入每个函数。SDK 的 `calcite.abi` 模块在两种情况下都调用 `calcite_v1_<name>`：原生桥接层通过表定义这些函数，而在 `wasm32` 上它们是导入函数。
- 宿主仅通过插件的[导出](#exports)调用它；插件用 `invocation_input` 读取每次调用的输入，因此宿主不会擅自写入插件内存。
- 原生和 WASM 插件的每次调用都执行相同检查：令牌与宿主为有效调用生成的令牌完全一致、作用域符合函数要求、在需要时处于加载阶段、宿主支持函数特性且插件具有所需能力。

## 版本规则 {#versioning}

- 针对主版本 N 构建的插件可以加载到任何主版本为 N 的宿主（D35）。宿主先读取 `calcite_v1_plugin_abi`，并以明确消息拒绝不同的主版本。
- 次版本只新增函数、事件、提供器、枚举值、状态、特性和能力，每项都标记其引入版本。函数 ID 连续且不复用。
- 除 `core` 外，插件依赖任何特性前都要检查 `has_feature`。较新次版本的函数在较旧宿主上返回 `unsupported`：原生桥接层检查表中的 `fn_count`、`struct_size` 和槽位指针是否非 NULL，宿主则将未知 WASM 导入链接到返回该状态的桩函数。
- 标记为依赖协议版本的函数读写原始数据包。使用它们的插件在 `plugin.toml` 中声明 `protocol` 范围。服务端协议超出范围时，宿主拒绝加载插件，`/upgrade` 默认不继续。其余函数不依赖协议版本：加载时按名称解析 ID，不在插件中写死。

## 页面 {#pages}

| 页面 | 内容 |
| --- | --- |
| [核心](core.md) | ABI 版本、特性、能力、错误、日志以及本次调用的输入和输出。 |
| [服务器、时间和随机数](server.md) | 游戏时间、每刻的系统时间、玩家目录、广播，以及插件自己的确定性随机流（D44）。 |
| [命名空间 ID](id.md) | 在加载时将命名空间 ID 解析为运行时句柄。这样，编译后的插件不会写死原版数字 ID，更新 Minecraft 后也不需要重新编译。 |
| [文本](text.md) | 文本组件通过 ABI 时使用协议所用的 NBT 编码。 |
| [玩家](player.md) | 通过句柄操作玩家：名称、位置、消息、传送、游戏模式和连接。 |
| [实体](entity.md) | 通过句柄操作实体，以及批量读取实体快照。 |
| [世界](world.md) | 世界、高度图、声音和粒子，以及在运行时创建的世界。 |
| [方块和区块](block.md) | 单个、方框批量及区块区段的方块状态，以及方块实体 NBT。 |
| [物品栏和物品](inventory.md) | 通过句柄访问物品栏、虚拟容器和 NBT 格式的物品堆。 |
| [事件函数](event.md) | 订阅事件、更改和取消当前事件，以及定义插件事件。 |
| [命令](command.md) | 加载时注册 Brigadier 命令树、回复发送者以及运行控制台命令。 |
| [权限](permission.md) | 按管理员级别设置权限节点的默认值，以及检查权限。 |
| [持久数据和会话数据](data.md) | 由宿主存储、按玩家、实体、区块、世界或全局实例划分的 NBT 记录，随世界保存并记入救援日志（D36）。 |
| [配置](config.md) | 插件的 `config.toml` 文件。 |
| [任务](task.md) | 跟随所有者跨区域移动的延迟任务和重复任务。 |
| [消息](message.md) | 在同一插件的实例之间或向其他插件发送的消息，在屏障处按固定顺序投递（D16、D50）。 |
| [服务](service.md) | 由一个插件导出、其他插件调用的有类型服务，原生插件和 WASM 插件均可使用。 |
| [自定义注册表](registry.md) | 插件在加载时注册条目。同步注册表中的新 ID 排在已有 ID 之后。重载规则见 `registry_register` 和 `recipe_register`。 |
| [提供程序函数](provider.md) | 声明对游戏系统的包装或替换，并调用下一个提供程序或原版实现。 |
| [世界生成](worldgen.md) | 世界生成上下文中，区块当前阶段的区段、高度图、实体和方块实体。 |
| [虚拟对象](virtual.md) | 只通过数据包向指定玩家显示的对象。 |
| [异步 I/O](async.md) | 在刻主流程之外执行的 I/O。完成结果作为已记录的输入进入刻，因此 `--replay` 无需外部环境就能重现（D21）。 |
| [协议和连接](net.md) | 原始数据包、握手、自定义负载通道、配置任务、注册表重映射和登录判定。原始数据包函数与特定协议版本绑定。 |
| [管理 RPC](rpc.md) | 插件为管理服务器的 JSON-RPC API 添加的方法，供管理客户端调用。 |
| [资源包](resource_pack.md) | 插件在服务器运行时发布的资源包，以及玩家下载每个资源包的地址。 |
| [live 实例](live.md) | 插件的 live 实例所调用的函数。每个函数立即生效，并能看到之前函数的结果。位置可以在任何世界的任何已加载区块中。函数接受或给出物品堆时，其格式为物品的运行时 ID（小端序 `u32`）、数量（小端序 `i32`），以及（如有）其组件补丁，即一个无名二进制 NBT 复合标签，被移除的组件写作 `!` 加其 ID；没有字节即为空物品堆。给出的物品堆会略去无法编码的组件，物品未注册时则为空物品堆。沿 x 或 z 超过 30,000,000 格、沿 y 超过 20,000,000 格的位置，以及嵌套超过 496 层的 NBT，均为 `bad_argument`。其他插件用 `world_guards_set` 针对插件加以保护之处返回 `conflict`；若函数返回是否有改变，则返回 false。那里的本插件自有实体和方块仍可更改，但不能放入新的。 |
| [数据文件夹](data_folder.md) | `plugins/` 中可即时读写的一个文件夹。路径相对于该文件夹，名称之间用 `/` 分隔。如果 `plugin.toml` 中的 `data_folder` 是列表，路径以文件夹名称开头。调用失败时，文件或途经的文件夹不存在返回 `not_found`；路径在文件夹之外或被系统拒绝返回 `denied`；超出调用次数或字节数上限返回 `budget_exceeded`；其他情况返回 `io_error`。随后可用 `last_error` 获取文字说明。这些调用花费的时间不计入插件的预算。 |
| [数据文件夹中的数据库](database.md) | 插件数据文件夹中的 SQLite 数据库，与 SQLite 自身的接口一样，每次调用完成一个操作。它供自带数据库驱动的代码使用，例如从 Java 转换来的插件。`async_sql` 更简单，也不会拖慢 tick。SQL 无法访问该文件夹之外的文件：单独传给 `database_run` 的 `ATTACH` 接受文件夹内的路径，其他 `ATTACH` 与 `VACUUM INTO` 一样，只接受内存中的数据库。每次调用都返回一个回复，开头是 33 个小端字节：SQLite 的结果代码（`i32`）、标志（`u8`：1 表示有未结束的事务，2 表示调用失败是因为 SQLite 本应等待一个锁，该锁可能由插件的另一个连接持有，4 表示调用在 tick 之外继续）、`changes()`、`total_changes()` 和最后插入行的 ID（各为 `i64`），以及 SQLite 错误说明的长度（`u32`），说明位于回复末尾。SQLite 的错误也以这种回复返回。调用失败时，数据库或语句不存在返回 `bad_handle`；路径在文件夹之外返回 `denied`；超出数据文件夹的上限返回 `budget_exceeded`。这些调用花费的时间不计入插件的预算。 |
| [网页](web.md) | 服务器自身端口上的路径，其请求会转交给本机上的程序，以及玩家的浏览器打开这些网页的地址。 |
| [事件](events.md) | 所有事件及其作用域和字段。 |
| [提供器](providers.md) | 所有可替换的游戏系统及其操作。 |
| [类型](types.md) | 枚举及批量记录的布局。 |

## 状态 {#statuses}

| 状态 | 代码 | 含义 |
| --- | --- | --- |
| `ok` | 0 | 调用成功。 |
| `bad_argument` | -1 | 参数超出范围，枚举值未定义，或指针和长度超出插件内存。 |
| `bad_handle` | -2 | 需要句柄时收到空句柄，或句柄类型有误。 |
| `stale_handle` | -3 | 句柄代数与槽位不再匹配，例如玩家离开、实体被移除或任务结束。 |
| `unsupported` | -4 | 此宿主不提供该函数或其特性，或函数由较新的次版本添加。请先检查 `has_feature`。 |
| `wrong_scope` | -5 | 当前上下文令牌的作用域不允许调用该函数，例如在世界生成工作线程上调用区域函数。 |
| `wrong_phase` | -6 | 此时无法调用函数：它只允许在世界加载前的插件加载阶段调用，而该阶段已结束；或它会修改状态，但调用只允许读取，如 `mob_ai` 的 `sense`；或它在提供器调用之外转交操作，或在同一次调用中再次转交。 |
| `missing_capability` | -7 | 插件未获得此函数所需的能力。 |
| `stale_context` | -8 | 上下文令牌不匹配任何有效调用，或它所属的调用已结束，相关视图已失效。 |
| `not_found` | -9 | 按名称指定的项不存在，例如 ID、世界、玩家、服务或存储记录。 |
| `denied` | -10 | 宿主拒绝请求，例如传送被另一插件取消，或玩家缺少权限。 |
| `out_of_region` | -11 | 位置或实体不在调用区域拥有的区块中。请改用消息访问。 |
| `conflict` | -12 | 名称、ID 或独占提供器目标已被另一个插件占用。 |
| `bad_utf8` | -13 | 字符串参数不是有效的 UTF-8。 |
| `bad_layout` | -14 | 批量缓冲区的长度与布局不符，或 NBT 字节无法解码。 |
| `budget_exceeded` | -15 | 插件超出游戏刻或世界生成预算，宿主已停止调用。访问其他插件的容器或存储时，如果本刻中用于此的时间已用完，也会返回它：没有询问对方插件，调用方继续运行。 |
| `protocol_mismatch` | -16 | 依赖协议版本的调用与服务端协议版本或插件声明的 `protocol` 范围不符。 |
| `io_error` | -17 | 异步操作在插件之外失败，原因来自网络、磁盘或数据库。 |
| `pending` | -18 | 异步操作尚未完成。 |
| `internal` | -19 | 宿主发生了插件无法修复的故障。宿主会记录详细信息。 |
| `service_failed` | -20 | `service_call` 调用的服务或 `provider_call_next` 调用的提供器发生恐慌、陷阱、超出其预算，或返回超过 1 MiB。其操作均不生效。被询问其容器或存储的插件失败时也会返回它，该插件可能在失败前已经更改了内容。 |

## 作用域 {#scopes}

| 作用域 | 令牌值 | SDK 类型 | 范围 |
| --- | --- | --- | --- |
| `region` | 1 | `RegionCtx` | 区域的刻处理：事件、玩家命令、玩家、实体和区块上的任务，以及发往某位置的消息。区域内对象的视图在处理器返回前有效（D16、D50）。 |
| `global` | 2 | `GlobalCtx` | 在单线程上执行的全局阶段：加载与卸载、`@every` 定时器、发送给全局实例的消息和控制台命令。只能通过消息访问区域。 |
| `worldgen` | 3 | `WorldgenCtx` | 区块工作线程：区块生成阶段或区块存储调用。调用无状态，按世界种子、插件、区块和阶段派生随机种子，因而可任意排序和并行执行。 |
| `net` | 4 | `NetCtx` | 连接的网络处理：区域刻之前或之外的状态探测、登录、配置、原始数据包和自定义载荷。 |
| `storage` | 5 | `StorageCtx` | 绑定到世界的提供者实例所用的存储工作线程。存储句柄在其他调用中无效。 |
| `server` | 6 | `ServerCtx` | 整个服务器，在没有区域执行刻处理时于单个线程上运行：获得 `whole_world` 的插件的所有事件、命令、任务、消息和异步结果都在此作用域中运行，取代区域或全局作用域。任何区域和世界中的在线玩家、方块和实体都视为在本区域内。一次调用所做的更改会体现在它之后的读取中，并在调用成功返回时生效。加载、卸载、提供者和服务仍使用各自原有的作用域。自 1.20 起提供。 |
| `live` | 7 | `LiveCtx` | 插件的 live 实例，在服务器线程上、服务器自身的各步骤之间运行：一个 `LiveCall`，或插件的一个回调。它对世界的更改立即生效。需要 `live` 能力。 |

## 上下文令牌 {#context-tokens}

上下文令牌是宿主为每次调用生成的 `u64`：第 0 至 31 位是调用槽位，第 32 至 55 位为序列号，第 56 至 59 位为作用域（1 区域、2 全局、3 世界生成、4 网络、5 存储、6 服务器，7 live），第 60 至 63 位为标志，其中第 60 位标记加载阶段。每个函数都首先接收该令牌。若令牌与宿主为仍有效的调用生成的令牌不完全一致，则返回 `stale_context`。

## 句柄 {#handles}

句柄是 `u64`：第 0 至 31 位为槽位索引，第 32 至 55 位为槽位代数，第 56 至 63 位为句柄类型。零为空句柄。代数与槽位不再匹配的句柄会得到 `stale_handle`。对 `registry_entry` 句柄，索引是条目在注册表中的运行时数字 ID，批量缓冲区以 `u32` 携带，数据包发现期间除外。此时由数据包提供的注册表中，自定义条目索引的第 31 位置位。其句柄仍可用于 `id_name`；加载后再次解析名称可取得数字 ID。

| 类型 | 代码 | 可保存 | 含义 |
| --- | --- | --- | --- |
| `player` | 1 | 是 | 在线或已知的玩家。 |
| `entity` | 2 | 是 | 已加载区块中的实体。 |
| `world` | 3 | 是 | 已加载的世界（维度）。 |
| `chunk` | 4 | 是 | 用于区块数据和区块任务的区块列。 |
| `inventory` | 5 | 否 | 容器或玩家的物品栏，或者虚拟容器。 |
| `registry_entry` | 6 | 是 | 本次服务端运行中有效的条目。索引为运行时 ID，除非数据包发现期间第 31 位已置位。加载后通过名称解析最终 ID。 |
| `task` | 7 | 是 | 已调度的任务。 |
| `scratch` | 8 | 否 | 由宿主管理、保存大结果的临时缓冲区。用 `scratch_read` 从偏移处分段读取，用 `scratch_free` 释放（调用结束时也会释放）。 |
| `connection` | 9 | 否 | 从握手开始的客户端连接。在网络调用中，`0x0900000000000000`（类型 9，代数和槽位为零）指当前连接。区域和全局调用需要有效句柄。 |
| `config_task` | 10 | 是 | 插件注册的配置任务。 |
| `virtual_object` | 11 | 是 | 仅通过数据包向指定玩家显示的对象。 |
| `async_op` | 12 | 是 | 正在进行或已完成的异步 I/O 操作。 |
| `service` | 13 | 是 | 一个插件为其他插件导出的服务。 |
| `subscription` | 14 | 是 | 事件或数据包订阅。 |
| `provider` | 15 | 是 | 对游戏系统的声明。 |
| `command` | 16 | 是 | 已注册的命令。 |
| `rpc_method` | 17 | 是 | 在管理服务器 JSON-RPC API 中注册的方法。 |
| `filter` | 18 | 否 | 插件想要的实体，在加载时创建。 |

## 特性 {#features}

| 特性 | 位 | 引入版本 | 范围 |
| --- | --- | --- | --- |
| `core` | 0 | 1.0 | 日志、时间、ID、文本、玩家、实体、世界、方块、物品栏、事件、命令、权限、数据、配置、任务和消息。所有宿主均支持。 |
| `worldgen` | 1 | 1.0 | 世界生成提供器，以及在区块生成阶段读写区段的世界生成函数。 |
| `dynamic_worlds` | 2 | 1.0 | 在运行时创建和卸载世界，可使用自定义生成器和区块存储。 |
| `custom_registries` | 3 | 1.0 | 在世界加载前注册自定义方块、方块状态、物品、数据组件、实体、方块实体、流体、菜单、配方、粒子和声音。 |
| `providers` | 4 | 1.0 | 声明可替换的游戏系统：生物 AI、寻路、生成、战斗、物理、方块规则、战利品、配方、交易、区块存储、身份验证、权限和玩家独立视图。 |
| `virtual` | 5 | 1.0 | 仅通过数据包向指定玩家显示的对象：虚拟方块和实体、全息图、Boss 栏、侧栏计分板、队伍、Tab 列表条目、摄像机以及仅对指定玩家可见的世界边界。其他类型返回 `unsupported`。 |
| `async_io` | 6 | 1.0 | 在刻处理之外执行的 HTTP、插件目录中的文件、每个插件的 SQLite 数据库和套接字，结果作为记录输入进入游戏刻（D21）。 |
| `raw_packets` | 7 | 1.0 | 依赖特定协议版本的原始数据包与握手访问。使用此功能的插件在 `plugin.toml` 中声明 `protocol` 范围。 |
| `modded_clients` | 8 | 1.0 | 用于客户端模组的服务端移植：配置任务、自定义载荷通道和按连接重新映射注册表。 |
| `services` | 9 | 1.0 | 由一个插件导出、供其他插件调用的服务，可跨原生和 WASM 插件使用。 |
| `plugin_events` | 10 | 1.0 | 由一个插件定义和触发、供其他插件订阅的事件。支持原生和 WebAssembly 插件；其他运行时的插件不支持。 |
| `management_rpc` | 11 | 1.0 | 插件添加到管理服务器 JSON-RPC API 的方法。 |
| `resource_packs` | 12 | 1.8 | 插件在服务器运行时发布的资源包，玩家从服务器自己的端口或运营者设置的地址下载。 |
| `live` | 14 | 1.22 | live 实例：在插件的各次调用之间保留的内存（世界生成和原始数据包的调用除外），以及即时读取和更改世界的函数。仅限原生插件。 |
| `feature_types` | 15 | 1.22 | 供数据包在世界生成中使用的插件特征类型。预编译的原生库也有此功能。 |
| `storage_jobs` | 17 | 1.44 | `storage_claim` 提供者的作业：服务器会告知它即将读取哪些记录，在其他线程上执行它分派的工作，并在没有其他请求时请它做维护。各项操作见存储提供者指南。 |
| `data_folder` | 13 | 1.20 | `plugins/` 中的一个文件夹，插件可即时读写，例如它作为 Java 插件时使用的文件夹。 |
| `web` | 16 | 1.28 | 由本机上的程序响应的网页，使用服务器自己的端口或运营者设置的端口。`plugin-web=false` 的服务器没有此功能。 |
| `complete_worldgen` | 18 | 1.132 | 仅在 --render-generator 和 --check-generator 使用单个插件时提供此阶段。服务器不提供此功能。 |

## 能力 {#capabilities}

插件在 `plugin.toml` 中申请能力。默认授予管理员未在 `plugins/capabilities.toml` 中拒绝的能力，但 `ore_settings`、`recovery_read`、`recovery_history`、`recovery_write`、`recovery_compensate` 和 `pause_hold` 始终需要在该文件中明确授权。设为 `require-trusted-plugins=true` 时，申请即授予的能力不需要其他操作。其余能力需要管理员在该文件中授予，允许通过信任授予的也可以将插件列入 `trusted-plugins`（D15、D2514）。

| 能力 | 位 | 申请即授予 | 允许的操作 |
| --- | --- | --- | --- |
| `events` | 0 | 是 | 订阅事件并更改其结果。 |
| `commands` | 1 | 是 | 注册命令并回复发送者。 |
| `world_write` | 2 | 是 | 更改方块、方块实体、实体和物品栏。 |
| `player_admin` | 3 | 是 | 踢出和转移玩家，更改其游戏模式或能力，并给予他们权限，其中包括 Minecraft 的所有命令的权限，例如 `/op`。设为 `require-trusted-plugins=true` 时，设为 true 的 Minecraft 命令节点或 `minecraft.commandblock` 只有来自同时拥有 `session_op` 的插件时才有效。 |
| `persistence` | 4 | 是 | 在世界数据旁存储持久数据和会话数据（D36）。 |
| `messaging` | 5 | 是 | 向其他插件发送消息、定义插件事件，以及导出和调用服务。 |
| `virtual` | 6 | 是 | 向玩家显示仅通过数据包呈现的对象和虚拟容器。 |
| `files` | 7 | 是 | 读写插件自身目录内的文件。 |
| `sqlite` | 8 | 是 | 使用插件自身的 SQLite 数据库。 |
| `registries` | 9 | 否 | 注册自定义内容，这会更改保存的世界及客户端需要掌握的信息；并添加一个数据包，在插件加载期间更改游戏的数据。 |
| `providers` | 10 | 否 | 包装或替换游戏系统。设为 `require-trusted-plugins=true` 时，权限提供者对 Minecraft 命令的授予只有在插件同时拥有 `session_op` 时才有效，拒绝则始终有效。 |
| `dynamic_worlds` | 11 | 否 | 创建和卸载世界。 |
| `console` | 12 | 否 | 以控制台身份执行命令，并将可以执行命令的函数、结构和世界生成内容放入插件创建的数据包。 |
| `net_http` | 13 | 否 | 向其他主机发出 HTTP 和 HTTPS 请求。 |
| `sockets` | 14 | 否 | 打开 TCP、UDP 和 WebSocket 连接。 |
| `raw_packets` | 15 | 否 | 读取、修改和取消客户端收发的原始数据包，发送原始数据包并更改握手。 |
| `auth` | 16 | 否 | 作为身份验证提供器决定是否允许登录，或让玩家以其他名称或 UUID 加入。 |
| `modded_clients` | 17 | 否 | 注册自定义载荷通道和配置任务、发送自定义载荷、按连接重新映射注册表 ID、注册只有模组客户端才能显示的无 `base` 物品、注册原版客户端看到的外观与服务端不同的方块，以及注册尺寸与原版 `template` 不同的实体。 |
| `session_op` | 18 | 否 | 覆盖在线玩家的管理员等级，直至断开连接。在 `require-trusted-plugins=true` 的服务器上，用 `player_set_permissions` 给予玩家 Minecraft 的命令也需要它。设为 `require-trusted-plugins=true` 时，即使是受信任的插件也需要显式授权。此时，权限提供者对 Minecraft 命令的授予也需要它才有效。 |
| `management_rpc` | 19 | 否 | 在管理服务器的 JSON-RPC API 中注册方法；客户端使用管理密钥调用它们。 |
| `moderation` | 20 | 否 | 读取、创建和有条件地解除玩家封禁。 |
| `mine_as_player` | 21 | 否 | 玩家挖掘方块后，请求以该玩家的身份在生存模式下继续挖掘。设为 `require-trusted-plugins=true` 时，即使是受信任的插件也需要显式授权。 |
| `protect_mining` | 22 | 否 | 在移除方块前否决玩家的挖掘。设为 `require-trusted-plugins=true` 时，即使是受信任的插件也需要显式授权。 |
| `action_audit` | 23 | 否 | 读取操作记录中的方块实体和物品栏数据，并在模拟前否决挖掘。设为 `require-trusted-plugins=true` 时，即使是受信任的插件也需要显式授权。 |
| `udp_listen` | 24 | 否 | 实时接收 UDP 数据报并回复近期的发送方。设为 `require-trusted-plugins=true` 时，即使是受信任的插件也需要显式授权。 |
| `mine_from_origin` | 25 | 否 | 允许 `try_break_as_player` 在正常触及范围外开采距最初采掘位置不超过 16 格，或不超过管理员为该插件设置的距离的方块。还需要 `mine_as_player`。设为 `require-trusted-plugins=true` 时，即使是受信任的插件，这两项能力也都需要显式授权。 |
| `mining_observer` | 26 | 否 | 读取有限的挖掘记录和附近方块的显示记录。严格模式下，受信任的插件也需要显式授权。 |
| `visibility_control` | 27 | 否 | 临时加强区域内一名玩家的可见性限制。严格模式下，受信任的插件也需要显式授权。 |
| `whole_world` | 28 | 否 | 从任何调用中访问服务器上的所有玩家、方块和实体。插件的事件、命令、任务、消息和异步结果在 `server` 作用域中运行，于没有区域执行刻处理时在单个线程上执行。 |
| `live` | 31 | 否 | 在调用之间保留内存，并在服务器线程上即时更改任何世界、实体和玩家，不受刻预算限制。获得此能力但不是原生插件，或用 1.22 之前的 SDK 构建的插件不会被加载。 |
| `hold_tick` | 30 | 否 | 像为 Paper 编写的代码那样，在一刻内最多耗时 5 秒，而其他插件会在用完刻预算时被终止。服务器会等待它，并在日志中说明。`require-trusted-plugins=true` 时，需要管理员授予，或该插件受信任。 |
| `data_folder` | 29 | 否 | 通过即时返回结果的调用，读写 `plugin.toml` 中 `data_folder` 指定的文件夹 `plugins/<data_folder>/`。启用 `require-trusted-plugins=true` 时，需要服主授权，或插件受信任。 |
| `world_files` | 61 | 否 | 使用 `world_file_open` 读取本服务器上所有世界的文件，其中包括每位玩家的物品栏、末影箱和位置。启用 `require-trusted-plugins=true` 时，需要服主授权，或插件受信任。 |
| `server_log` | 62 | 否 | 通过 `log_lines` 事件接收服务器写入日志的每一行。日志可能包含隐私内容：玩家的 IP 地址、聊天内容，以及执行的命令，其中可能带有密码。启用 `require-trusted-plugins=true` 时，需要服主授权，或插件受信任。 |
| `tcp_listen` | 60 | 否 | 打开 TCP 端口并接受到来的连接，范围以 `plugins/capabilities.toml` 中的 `listen` 所允许的为准。设为 `require-trusted-plugins=true` 时，即使是受信任的插件也需要显式授权。 |
| `web` | 32 | 否 | 把来自外部的网页请求转交给本机上的程序，这些程序原本只有本机才能访问。 |
| `reserved_loot` | 33 | 否 | 按战利品表预留尚未打开的箱子和木桶。严格模式下，受信任的插件也需要显式授权。 |
| `ore_settings` | 34 | 否 | 修改 `calcite.properties` 中的四项矿石设置，下次启动时生效。即使插件受信任且 `require-trusted-plugins=false`，也必须由服务器所有者明确授权。 |
| `pause_hold` | 35 | 否 | 允许空服继续处理游戏刻。即使是受信任的插件，也必须由服主显式授权。拒绝优先。 |
| `broadcast_filter` | 36 | 否 | 读取并过滤通过 `server_broadcast` 发送的系统消息，包括权限和接收者。严格模式下，即使受信任的插件也需要明确授权。 |
| `recovery_read` | 37 | 否 | 读取恢复快照和结果。两种模式下都必须由服务器所有者明确授权，即使插件受信任也不例外。拒绝规则优先。 |
| `recovery_history` | 38 | 否 | 监视已提交的物品栏变更和死亡事件。两种模式下都必须由服务器所有者明确授权，即使插件受信任也不例外。拒绝规则优先。 |
| `recovery_write` | 39 | 否 | 请求在核对当前状态后执行恢复。两种模式下都必须由服务器所有者明确授权，即使插件受信任也不例外。拒绝规则优先。 |
| `recovery_compensate` | 40 | 否 | 允许拥有恢复写入权限的插件发放补偿。两种模式下都必须由服务器所有者明确授权，即使插件受信任也不例外。拒绝规则优先。 |

### 按能力划分的导入 {#imports-by-capability}

若 `plugin.wasm` 导入这些 `calcite_v1` 函数之一，必须在 `plugin.toml` 中申请相应能力。插件目录在审核前按此表检查上传文件的导入。未列出的函数无需能力。

| 能力 | 导入 |
| --- | --- |
| `events` | `event_subscribe`, `event_lookup`, `event_subscribe_filtered`, `event_set_required`, `event_levels` |
| `commands` | `command_register`, `command_add`, `command_remove` |
| `world_write` | `player_teleport`, `entity_spawn`, `entity_remove`, `entity_teleport`, `entity_set_velocity`, `entity_damage`, `entity_heal`, `entity_add_effect`, `entity_nbt_merge`, `block_set`, `blocks_write`, `block_entity_nbt_merge`, `chunk_section_write`, `inventory_set`, `team_create`, `team_remove`, `team_format`, `player_set_team`, `entity_remove_effect`, `player_heal`, `container_set_loot_table`, `player_merchant_reset`, `player_give_experience`, `player_set_food`, `world_set_border_size`, `world_set_border_center`, `world_set_pvp`, `world_set_spawning`, `world_set_difficulty`, `world_set_time`, `world_set_weather`, `terrain_request`, `world_restore`, `player_grant_sequence`, `player_grant_items`, `player_teleport_cost`, `player_equipment_effects`, `world_guards_set`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_copy`, `player_teleport_cost_points`, `player_give_levels`, `player_set_experience`, `block_decay_leaves`, `chunk_load`, `player_move_by`, `crafting_transfer`, `world_guards_read`, `player_merchant_preview`, `player_item_sequence`, `player_item_transaction`, `player_set_enchantment_seed`, `player_set_post_effects`, `player_change_post_effect`, `player_resend_post_effects`, `entity_swing`, `entity_hurt_animation`, `player_spin_attack`, `projectile_hit_entity`, `player_teleport_request`, `entity_nbt_remove`, `player_ally_rules`, `player_set_ally_rule`, `player_remove_ally_rule`, `entity_damage_with`, `world_set_void_damage`, `terrain_request_batch`, `entity_display_update`, `player_drop_slot`, `player_drop_stack`, `world_drop_item`, `world_feature_preview`, `world_set_game_rule`, `world_set_border_effects`, `scoreboard_change`, `player_advancement_change`, `menu_open`, `menu_close`, `menu_set_title`, `menu_set_property`, `player_select_slot`, `player_set_cooldown`, `recipe_add`, `recipe_remove`, `recipe_reset`, `recipe_book_change`, `menu_set_offers`, `entity_act`, `world_act`, `block_act`, `world_change`, `map_change`, `menu_leave`, `block_update`, `chunks_load`, `connection_go_on`, `connection_act`, `advancement_load`, `advancement_remove`, `player_add`, `brew_mix_add`, `brew_mix_remove`, `brew_mix_reset` |
| `player_admin` | `player_set_game_mode`, `player_kick`, `player_transfer`, `player_set_abilities`, `player_reconfigure`, `player_change_server`, `player_run_command`, `player_set_permissions`, `player_run_command_now`, `permission_answers` |
| `persistence` | `data_read`, `data_write`, `data_remove`, `player_data_read`, `player_data_write` |
| `messaging` | `event_define`, `event_fire`, `message_send_plugin`, `service_export`, `service_lookup`, `service_call`, `server_plugins`, `plugin_services`, `plugin_description` |
| `virtual` | `inventory_open_virtual`, `virtual_create`, `virtual_update`, `virtual_show`, `virtual_hide`, `virtual_destroy`, `player_set_prefix`, `player_set_prefix_layer`, `player_open_book`, `inventory_track_virtual`, `inventory_edit_virtual`, `inventory_close_virtual`, `inventory_set_virtual_title`, `player_set_skin`, `player_reset_skin`, `inventory_set_virtual_interactive`, `player_set_suffix`, `pause_dialog_set`, `dialog_show`, `world_set_biome_remap`, `world_clear_biome_remap` |
| `files` | `async_file` |
| `sqlite` | `async_sql` |
| `registries` | `registry_register`, `block_states_register`, `recipe_register`, `data_pack_file`, `loot_table_add`, `data_pack_put`, `data_pack_read` |
| `providers` | `provider_claim`, `permission_invalidate`, `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target`, `mob_attack`, `goal_remove`, `goal_move`, `goal_add`, `path_malus_set`, `path_block_type_set`, `provider_claim_ops`, `worldgen_claim`, `brain_sensor_edit`, `brain_behavior_edit`, `worldgen_generator` |
| `dynamic_worlds` | `world_create`, `world_unload`, `storage_claim`, `world_open_state`, `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove`, `storage_file_sync`, `world_snapshot`, `world_rollback`, `world_delete`, `storage_file_read_at`, `storage_file_write_at`, `storage_file_size`, `storage_current_handle`, `world_template_list`, `world_regenerate`, `world_open`, `world_close`, `terrain_next`, `terrain_make`, `world_move_out`, `world_remove`, `world_clone` |
| `console` | `command_run_console`, `server_set_setting`, `command_run_now` |
| `net_http` | `async_http`, `player_profile_by_name`, `player_profile_by_uuid` |
| `sockets` | `async_socket`, `async_start_tls` |
| `raw_packets` | `packet_intercept`, `packet_read`, `packet_replace`, `packet_cancel`, `packet_send`, `handshake_read`, `handshake_replace`, `packet_intercept_for`, `connection_translate`, `frame_replace`, `frame_emit`, `connection_protocol_set`, `connection_disconnect`, `connection_set_encryption`, `connection_set_compression`, `connection_login_complete`, `registry_remap_fallback`, `connection_server_steers`, `connection_clicks_by_item`, `connection_use_once`, `connection_resend`, `connection_resend_chunk`, `connection_resend_light`, `frame_next`, `connection_loads_pack` |
| `auth` | `auth_complete` |
| `modded_clients` | `channel_register`, `custom_payload_send`, `config_task_register`, `config_task_finish`, `registry_remap`, `custom_payload_channel`, `pack_registry_send`, `recipe_stream`, `recipe_holders_stream`, `net_payload_kind`, `channel_open`, `channel_close`, `player_send_payload`, `channel_open_quietly` |
| `session_op` | `player_set_op_level`, `player_clear_op_level` |
| `management_rpc` | `rpc_register` |
| `moderation` | `player_ban_create`, `player_ban_read`, `player_ban_pardon`, `access_read`, `access_change` |
| `mine_as_player` | `try_break_as_player`, `break_blocks_as_player`, `break_batch_result` |
| `action_audit` | `world_changes_watch`, `world_changes_read` |
| `udp_listen` | `async_udp_listen` |
| `mining_observer` | `player_mining_views`, `mining_visibility_settings`, `mining_visibility_stats` |
| `visibility_control` | `player_visibility_profile`, `player_set_visibility_profile` |
| `whole_world` | `argument_look` |
| `live` | `live_event`, `live_block_get`, `live_blocks_read`, `live_block_set`, `live_block_break`, `live_block_update`, `live_signal`, `live_signal_set`, `live_tick_schedule`, `live_block_entity_read`, `live_block_entity_write`, `live_chunk_state`, `live_worlds`, `live_world`, `live_clip`, `live_collide`, `live_level_event`, `live_destroy_progress`, `live_sound`, `live_particles`, `live_game_event`, `live_explode`, `live_drops`, `live_loot`, `live_light`, `live_biome`, `live_survives`, `live_entities`, `live_entity`, `live_entity_by_uuid`, `live_entity_spawn`, `live_item_spawn`, `live_entity_remove`, `live_entity_place`, `live_entity_move`, `live_entity_motion`, `live_entity_set`, `live_entity_read`, `live_entity_write`, `live_entity_kept`, `live_entity_keep`, `live_entity_client`, `live_entity_slot`, `live_entity_hurt`, `live_entity_ride`, `live_entity_riders`, `live_entity_stack`, `live_entity_stack_set`, `live_watchers`, `live_chunk_watchers`, `live_player`, `live_player_stack`, `live_player_stack_set`, `live_player_give`, `live_player_cooldown`, `live_player_grant`, `live_player_stat_add`, `live_player_using`, `live_menu_open`, `live_menu_slots`, `live_menu_slot`, `live_menu_number`, `live_menu_close`, `live_container`, `live_container_read`, `live_container_set`, `live_container_side`, `live_container_may`, `live_tag`, `live_resources`, `live_resource`, `live_item`, `live_burn_time`, `live_act`, `live_stack_encode`, `live_stack_decode`, `live_stack_json`, `live_may_build`, `live_craft`, `live_player_stacks`, `live_block_shape`, `live_block_entity_client`, `live_portal_exit`, `live_entity_effect`, `live_fluid_tick`, `live_scores`, `live_objective_add`, `live_score_set`, `live_player_stat_value`, `live_text_resolve`, `live_entity_level`, `live_entity_box`, `live_entity_seat`, `live_entity_held`, `live_entity_spawn_data`, `live_entity_numbered`, `live_entity_extra`, `live_entity_watch`, `live_block_projectile`, `live_entity_attacked`, `live_entity_event`, `live_tree`, `live_entity_through`, `live_dispense`, `live_entity_block_effects`, `live_may_build_as`, `live_block_boxes`, `live_may_use`, `live_entity_swing`, `live_map`, `live_map_mark`, `live_map_unmark`, `live_map_mark_data`, `live_data_fix`, `live_block_placed`, `live_guarded`, `live_chunk_pause`, `live_storage_read`, `live_storage_move`, `live_entity_swing_animation`, `live_entity_get`, `live_entity_hurt_animation`, `live_minecart_explode`, `live_raider`, `live_raider_join`, `live_raider_leave`, `live_player_hook`, `live_hook_pull`, `live_hook_retrieve`, `live_craft_preview`, `live_item_info`, `live_fluid_info`, `live_sign_editor`, `live_sign_editor_set`, `live_explode_with_source`, `live_score_triggerable`, `live_score_set_triggerable`, `live_player_stack_cooldown`, `live_environment`, `live_environment_at`, `live_entity_sounds`, `live_clip_hits`, `live_entity_weapon`, `live_player_stat_edit`, `live_team`, `live_team_of`, `live_team_entry`, `live_team_members`, `live_team_edit`, `live_team_move`, `live_spawner`, `live_cart_spawner`, `live_spawner_edit`, `live_cart_spawner_edit`, `live_spawner_reset`, `live_cart_spawner_reset`, `live_trial_spawner`, `live_entity_active_item`, `live_actor_controls`, `live_projectile_state`, `live_arrow_edit`, `live_projectile_can_hit`, `live_objective`, `live_objective_edit`, `live_score`, `live_score_edit`, `live_score_reset`, `live_equipment_apply`, `live_conversion_state`, `live_conversion_edit`, `live_mob_timer`, `live_mob_timer_set`, `live_creeper_fuse`, `live_creeper_fuse_edit`, `live_bee_timers`, `live_bee_timers_edit`, `live_explode_at`, `live_storage_slot_move`, `live_player_revoke`, `live_scoreboard_names`, `live_display_slot`, `live_objective_remove`, `live_team_page`, `live_entry_reset`, `live_item_storage_read`, `live_item_storage_move`, `live_mob_link`, `live_mob_link_set`, `live_mob_spot`, `live_mob_spot_set`, `live_raids`, `live_raid_heroes`, `live_raid_set` |
| `hold_tick` | `async_wait` |
| `data_folder` | `data_folder_read`, `data_folder_write`, `data_folder_append`, `data_folder_stat`, `data_folder_list`, `data_folder_make`, `data_folder_remove`, `data_folder_rename`, `database_open`, `database_close`, `database_run`, `database_prepare`, `database_step`, `database_reset`, `database_set`, `database_columns`, `database_copy`, `database_result`, `data_folder_space`, `data_folder_set_modified`, `world_folder_stat`, `world_folder_list`, `data_folder_read_part` |
| `world_files` | `world_file_open`, `world_file_read`, `world_file_close` |
| `tcp_listen` | `async_tcp_listen` |
| `web` | `web_route`, `web_url` |
| `ore_settings` | `ore_setting` |
| `pause_hold` | `server_pause_hold` |
| `recovery_read` | `recovery_query`, `recovery_result` |
| `recovery_history` | `recovery_watch` |
| `recovery_write` | `recovery_apply` |

## 导出 {#exports}

| 符号 | C 签名 | 返回值 | 用途 |
| --- | --- | --- | --- |
| `calcite_v1_plugin_abi` | `uint32_t calcite_v1_plugin_abi(void)` | 构建插件时使用的 ABI 版本，格式为 `major << 16 \| minor`。 | 在其他操作之前读取。主版本与宿主不同的插件会被拒绝，并给出明确提示（D35）。 |
| `calcite_v1_bind` | `uint32_t calcite_v1_bind(const CalciteHostV1* host)` | 成功时返回插件的 ABI 版本；表无效或主版本不同时返回 0。 | 仅限原生插件。将宿主表交给插件，由 SDK 的原生桥接层保存并通过它调用。宿主只调用一次，在 `calx_init` 之后、`on_load` 之前。 仅限原生。 |
| `calcite_v1_on_load` | `int32_t calcite_v1_on_load(uint64_t ctx)` | 成功时为零或正数；负状态使加载失败，并由宿主记录。 | 插件加载，在加载阶段的全局上下文中执行。请在此注册命令、权限、事件、注册表内容、提供器和服务。 |
| `calcite_v1_on_unload` | `int32_t calcite_v1_on_unload(uint64_t ctx)` | 成功时为零或正数。 | 在重载、热重启交接或关闭前，在全局上下文中卸载插件。宿主所有的数据保留在宿主中。 |
| `calcite_v1_on_call` | `int32_t calcite_v1_on_call(uint64_t ctx, uint32_t kind, uint64_t target, uint32_t input_len)` | 成功时为零或正数；负状态计为一次故障，计入自动禁用阈值（D25）。 | 宿主到插件的其余所有调用：事件、命令、任务、消息、提供器操作、服务、异步完成通知、数据包和配置任务。 |
