---
title: Porta en Fabric-modd
description: Vilka delar av Fabric API för händelser, register, nätverk och lagring som har en motsvarighet i Calcites plugin-API och vilka som saknar en.
---

# Porta en Fabric-modd

Calcite laddar inga Fabric-moddar. Calcite är inte skrivet i Java, så det finns inga klasser som en modd kan anropa eller en mixin kan ändra. För att porta en modd skriver du om serverdelen som en Calx-plugin. De flesta filerna i moddens datapaket kan du använda som de är, och spelarna kan behålla Fabric-modden på klienten om pluginen använder samma protokoll.

Den här sidan är till för dig som kan Fabric API och vill hitta motsvarande funktioner i Calcite. Fabric-namnen kommer från Fabric API för Minecraft 26.4.1. Bygg [din första plugin](first-plugin.md) innan du börjar. Kontrollera också moddens licens eftersom portningen bygger på moddens kod.

[Fabric-skannern](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) listar de Fabric API-anrop som en modd använder och deras motsvarigheter i Calcite.

## Välj typ av plugin {#pick-the-kind-of-plugin}

| Modden | Välj |
| --- | --- |
| Reagerar på händelser, lägger till kommandon eller lägger till föremål och enkla block | En vanlig plugin. Vanilla-klienter kan ansluta och pluginen kan även byggas som [WebAssembly](wasm.md). |
| Har maskiner, nätverk, fordon eller menyer med egna platser | En plugin med en [liveinstans](live-instance.md) som behåller sitt minne mellan anrop och ändrar världen direkt. Det kräver en native plugin med behörigheten `live`. |
| Kräver modden på klienten | Båda typerna fungerar med behörigheten `modded_clients`. Se [nätverk](#networking). |

En vanlig plugin behåller inget i minnet mellan anrop. Ett statiskt fält eller en nyckel-värde-tabell i Java-koden blir därför en [sparad post eller en sessionspost](data-and-config.md). Ändringarna som en hanterare gör träder i kraft när den returnerar. Om den misslyckas ändras ingenting.

## Ett litet exempel på portning {#a-small-port}

Den här Fabric-koden räknar hur många block varje spelare slår sönder.

```java
static final AttachmentType<Integer> MINED = AttachmentRegistry.createPersistent(
    Identifier.fromNamespaceAndPath("miner", "mined"), Codec.INT);

public void onInitialize() {
    PlayerBlockBreakEvents.AFTER.register((level, player, pos, state, blockEntity) ->
        player.setAttached(MINED, player.getAttachedOrElse(MINED, 0) + 1));
}
```

I Calcite lagrar du de data som hör till spelaren i en `@save`-post och ersätter återanropet med en `@on`-hanterare.

```calx
import calcite.{AbiError, EVENT_FLAG_CANCELLED, RegionCtx}
import calcite.attrs.{Owner, Priority, on, plugin, save}
import calcite.kit.{Event}

@plugin(id: "miner", name: "Miner", version: "0.1.0")
pub struct Miner {
    mined: Mined
    count: Count
}

@save(per: Owner.Player)
pub struct Mined {
    pub blocks: i32 = 0
}

@on("block_break", priority: Priority.Observe)
pub fn count(ctx: RegionCtx, e: Event) ! AbiError {
    if (try ctx.event_flags()) & EVENT_FLAG_CANCELLED != 0 { return }
    let player = e.player("player") else return
    var mined = try Mined.of(ctx, player)
    mined.blocks += 1
    try mined.put(ctx, player)
}
```

I `plugin.toml` begär pluginen behörigheterna `events` och `persistence`. En `Observe`-hanterare körs efter alla andra och ser därför om någon av dem hindrade spelaren från att slå sönder blocket. Då finns blocket oftast kvar.

Den sparade posten finns kvar när spelaren dör. Då återställer Fabric de data som hör till spelaren om du inte använde `copyOnDeath()` när du definierade dem.

## Händelser {#events}

Ett återanrop i Fabric som returnerar `false` eller `InteractionResult.FAIL` blir en hanterare som anropar `Event.cancel`. Till skillnad från i Fabric får även efterföljande hanterare en [händelse](events.md) som har avbrutits.

| Fabric API | Calcite |
| --- | --- |
| `ServerLifecycleEvents.SERVER_STARTED`, `SERVER_STOPPING` | `"server_started"`, `"server_stopping"` |
| `ServerLifecycleEvents.END_DATA_PACK_RELOAD` | `"datapack_reload"`, bara om omladdningen lyckades |
| `ServerTickEvents.START_SERVER_TICK`, `END_SERVER_TICK` | `"tick_start"`, `"tick_end"`. Använd [`@every`](tasks-and-messages.md#tasks) för att köra något med några ticks mellanrum. |
| `ServerPlayConnectionEvents.JOIN`, `DISCONNECT` | `"player_join"`, `"player_quit"` |
| `ServerPlayerEvents.AFTER_RESPAWN` | `"player_respawn"` utlöses precis innan klienten får besked. Du kan fortfarande ändra var spelaren återuppstår. |
| `ServerMessageEvents.ALLOW_CHAT_MESSAGE` | `"player_chat"` |
| `UseBlockCallback`, `UseItemCallback`, `UseEntityCallback` | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `AttackBlockCallback`, `AttackEntityCallback` | `"player_attack_block"`, `"player_attack_entity"` |
| `PlayerBlockBreakEvents.BEFORE` | Avbryt `"player_break_check"` för att hindra att blocket förstörs. Det kräver `protect_mining`. Använd `"block_break"` för att ändra föremål och erfarenhet som spelaren får. |
| `PlayerBlockBreakEvents.AFTER` | `"block_break"` med en `Observe`-hanterare för `AFTER`. Om blocket måste vara borta använder du `"block_break_committed"`, som kräver `action_audit`. |
| `ServerLivingEntityEvents.ALLOW_DAMAGE` | `"entity_damage"`, där du också kan ändra hur stor skadan är |
| `ServerLivingEntityEvents.AFTER_DEATH` | `"entity_death"` för mobbar, `"player_death"` för spelare |
| `ServerEntityLevelChangeEvents.AFTER_PLAYER_CHANGE_LEVEL` | `"player_change_world"` |
| `ServerMobEffectEvents.ALLOW_ADD` | `"effect_apply"`, bara för effekter från föremål som förbrukas, kastbara brygder, effektmoln och pilar med effekt |
| `ServerChunkEvents.CHUNK_LOAD`, `CHUNK_UNLOAD` | `"chunk_load"` med fältet `generated` som täcker `CHUNK_GENERATE`, och `"chunk_unload"` |
| `ServerEntityEvents.EQUIPMENT_CHANGE` | `"player_equipment_changed"`, bara för spelare |

`ServerEntityEvents.ENTITY_LOAD` har ingen exakt motsvarighet. `"entity_spawn"` utlöses för nya entiteter men inte för dem som laddas tillsammans med sin chunk.

## Innehåll och data {#content-and-data}

| Fabric | Calcite |
| --- | --- |
| `Registry.register` för block, föremål, entitetstyper och vätskor | [`@block`, `@item`, `@entity` och `@fluid`](registries.md#example) eller `registry_register` för övriga nycklar och register |
| Åsidosätta metoder i `Block`, `Item` eller `Entity` | `template` eller `base` för vanilla-beteende och [återanrop](registries.md#callbacks) för eget beteende |
| `FlammableBlockRegistry` | Blockets nycklar `ignite` och `burn` (Bara för egna block) |
| Recept, taggar, framsteg och loot tables i `data/` | Samma filer i [pluginens `data/`](registries.md#in-a-data-pack) |
| Recept som läggs till i kod | [`recipe_register`](registries.md#recipes) |
| Ändra vanillas recept | [`data/`, `pack.mcmeta`](registries.md#changing-vanilla-recipes) |
| `LootTableEvents.MODIFY` | Lägg till pooler när tabellerna läses in med [`loot_table_add`](registries.md#loot-tables) |
| `LootTableEvents.MODIFY_DROPS` | `drops` i `"block_break"` och `"entity_death"` eller en [`"loot"`-leverantör](providers.md#loot) för de tabeller den täcker |
| `BiomeModifications.addSpawn` för en egen mobb | [`spawns`](entities.md#spawning-by-itself) i mobbens definition |
| `CommandRegistrationCallback` | [`@command`](commands-and-permissions.md) |
| `AttachmentRegistry`, `SavedData` | [`@save` och `@session`](data-and-config.md) för en spelare, en entitet, en chunk, en värld eller pluginen |
| Data på en egen blockentitet | [`BlockIdentity`](data-and-config.md#data-on-a-custom-block-entity) eller `live_block_entity_write` i en liveinstans |
| En konfigurationsfil eller ett konfigurationsbibliotek | [`@config`](data-and-config.md#config) med inställningar i `plugins/<id>/config.toml` |
| `Storage<T>` i Transfer API | I en liveinstans använder du [`calcite.transfer`](live-instance.md#containers-and-stacks) för att komma åt en annan plugins resurslager. Svara på `storage_read` och `storage_move` för att ge andra tillgång till ditt eget lager. [Enheter och namnen i de andra laddarna](porting-neoforge.md#items-fluids-and-energy) |
| Ett API för andra moddar | [Tjänster](services.md) |

Som standard laddas pluginens `data/` efter världens datapaket och har företräde framför dem. En Fabric-modds filer har lägre prioritet än världens datapaket. Behåll den ordningen genom att ange [`below_world`](registries.md#in-a-data-pack) i pluginens `pack.mcmeta`.

En vanilla-klient ser ett eget block som tillståndet i `shown` eller som blockets mall och ett eget föremål som föremålet i `base`. Ett föremål utan `base` kräver att klienten har modden. Se [klienter](registries.md#clients).

## Nätverk {#networking}

Klientmodden fortsätter att fungera om pluginen använder samma kanaler och skriver samma byteföljder. Calcite känner inte till moddens `StreamCodec`-instanser, så pluginen läser och skriver själv varje payload.

| Fabric API | Calcite |
| --- | --- |
| Läsa och skriva fält (`FriendlyByteBuf`) | [`PayloadReader`, `PayloadWriter`](raw-packets.md#reading-and-writing-fields) |
| `PayloadTypeRegistry`, `ServerPlayNetworking.registerGlobalReceiver` | [`channel_register`](raw-packets.md#custom-payload-channels), sedan ett meddelandeanrop per payload |
| `ServerPlayNetworking.send` | `custom_payload_send` |
| `ServerConfigurationNetworking` | [`config_task_register`](raw-packets.md#configuration-tasks) |
| Synkronisering av register | Sker inte automatiskt. Ange klientens nummer i [`registry_remap`](raw-packets.md#registry-remapping). |
| `DynamicRegistries.registerSynced` | [`pack_registry_send`](raw-packets.md#data-pack-registries) |

En payload kommer in på nätverkstråden, där pluginen inte har tillgång till världen. Skicka den vidare till spelarens region med [`message_send`](tasks-and-messages.md#messages). Medan en av pluginens konfigurationsuppgifter körs går pluginens payloads i stället till uppgiften. Under spelet får en [liveinstans](live-instance.md#clients-with-the-mod) alla payloads i sin egen namnrymd direkt.

## Mixins {#mixins}

Calcite har inga mixins. Utgå från vad mixinen ska göra och prova följande alternativ i tur och ordning.

1. En [händelse](events.md) som låter dig avbryta eller ändra åtgärden.
2. En [leverantör](providers.md) som kör egen kod runt ett helt system eller ersätter det. Det gäller strid, mobb-AI, blockregler, vätskor, spawning, handel och världsgenerering.
3. En [liveinstans](live-instance.md) som servern frågar om klick innan den hanterar dem.

Om inget av alternativen låter dig göra det du behöver kan du [öppna ett ärende](https://github.com/ellipog/calcite/issues) och beskriva vad modden ändrar och när. Det går att lägga till händelser och funktioner utan att andra pluginer slutar fungera.

## Utan motsvarighet {#without-a-counterpart}

- Calcite kan inte lägga till terrängdetaljer i befintliga biomer från kod som `BiomeModifications.addFeature` gör. Skicka i stället med hela biomfilen i `data/`.
- En plugin kan inte använda ett Java-bibliotek och andra Fabric-moddar kan inte anropa den.
