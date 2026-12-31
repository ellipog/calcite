---
title: Eine Fabric-Mod portieren
description: Welche Entsprechungen es in der Plugin-API von Calcite für Ereignisse, Registries, Netzwerkkommunikation und Datenspeicherung der Fabric API gibt und was sich nicht übertragen lässt.
---

# Eine Fabric-Mod portieren

Calcite lädt keine Fabric-Mods. Da Calcite nicht in Java geschrieben ist, gibt es keine Klassen, die eine Mod aufrufen oder ein Mixin ändern könnte. Für die Portierung schreibst du den serverseitigen Teil der Mod als Calx-Plugin neu. Die Dateien des Datenpakets kannst du größtenteils übernehmen. Unterstützt das Plugin das Protokoll der Fabric-Mod, können die Spieler die Mod auf dem Client weiterverwenden.

Wenn du die Fabric API kennst, findest du hier die entsprechenden Funktionen in Calcite. Die Fabric-Namen stammen aus der Fabric API für Minecraft 26.4.1. Erstelle zunächst [dein erstes Plugin](first-plugin.md). Prüfe auch die Lizenz der Mod, denn die Portierung beruht auf ihrem Code.

Der [Fabric-Scanner](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) zeigt die Fabric-API-Aufrufe einer Mod und ihre Entsprechungen in Calcite.

## Den Plugin-Typ wählen {#pick-the-kind-of-plugin}

| Die Mod … | Geeigneter Plugin-Typ |
| --- | --- |
| reagiert auf Ereignisse, fügt Befehle hinzu oder ergänzt das Spiel um Gegenstände und einfache Blöcke | Ein reguläres Plugin. Vanilla-Clients können beitreten. Du kannst das Plugin auch als [WebAssembly](wasm.md) kompilieren. |
| hat eigene Maschinen, Netzwerke, Fahrzeuge oder Menüs mit eigenen Slots | Ein Plugin mit einer [Live-Instanz](live-instance.md). Sie behält ihren Zustand im Speicher und ändert die Welt sofort. Das geht nur mit einem nativen Plugin und der Berechtigung `live`. |
| setzt die Mod auf dem Client voraus | Beide Typen eignen sich mit der Berechtigung `modded_clients`. Siehe [Netzwerk](#networking). |

Ein reguläres Plugin behält zwischen Aufrufen nichts im Speicher. An die Stelle eines statischen Felds oder einer Map im Java-Code tritt deshalb ein [dauerhafter oder sitzungsgebundener Datensatz](data-and-config.md). Änderungen eines Handlers werden bei seiner Rückkehr wirksam. Schlägt der Handler fehl, bleibt alles unverändert.

## Eine kleine Portierung {#a-small-port}

Dieser Fabric-Code zählt für jeden Spieler, wie viele Blöcke er abbaut:

```java
static final AttachmentType<Integer> MINED = AttachmentRegistry.createPersistent(
    Identifier.fromNamespaceAndPath("miner", "mined"), Codec.INT);

public void onInitialize() {
    PlayerBlockBreakEvents.AFTER.register((level, player, pos, state, blockEntity) ->
        player.setAttached(MINED, player.getAttachedOrElse(MINED, 0) + 1));
}
```

In Calcite wird aus dem Attachment ein `@save`-Datensatz und aus dem Callback ein `@on`-Handler:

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

In `plugin.toml` fordert das Plugin die Berechtigungen `events` und `persistence` an. Ein `Observe`-Handler läuft nach allen anderen Handlern. Er erkennt also, ob einer von ihnen den Abbau abgebrochen hat. Der Block ist zu diesem Zeitpunkt meist noch da.

Der gespeicherte Datensatz bleibt auch nach dem Tod des Spielers erhalten. Fabric setzt ein Attachment beim Tod zurück, sofern du es nicht mit `copyOnDeath()` erstellt hast.

## Ereignisse {#events}

Aus einem Fabric-Callback, der `false` oder `InteractionResult.FAIL` zurückgibt, wird ein Handler, der `Event.cancel` aufruft. Anders als bei Fabric erhalten die nachfolgenden Handler das [Ereignis](events.md) auch dann, wenn es abgebrochen wurde.

| Fabric API | Calcite |
| --- | --- |
| `ServerLifecycleEvents.SERVER_STARTED`, `SERVER_STOPPING` | `"server_started"`, `"server_stopping"` |
| `ServerLifecycleEvents.END_DATA_PACK_RELOAD` | `"datapack_reload"`, nur nach erfolgreichem Neuladen |
| `ServerTickEvents.START_SERVER_TICK`, `END_SERVER_TICK` | `"tick_start"`, `"tick_end"`. Für Aufgaben, die alle paar Ticks laufen sollen, verwende [`@every`](tasks-and-messages.md#tasks). |
| `ServerPlayConnectionEvents.JOIN`, `DISCONNECT` | `"player_join"`, `"player_quit"` |
| `ServerPlayerEvents.AFTER_RESPAWN` | `"player_respawn"`, unmittelbar bevor der Server den Client benachrichtigt. Du kannst den Wiedereinstiegsort noch ändern. |
| `ServerMessageEvents.ALLOW_CHAT_MESSAGE` | `"player_chat"` |
| `UseBlockCallback`, `UseItemCallback`, `UseEntityCallback` | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `AttackBlockCallback`, `AttackEntityCallback` | `"player_attack_block"`, `"player_attack_entity"` |
| `PlayerBlockBreakEvents.BEFORE` | Um den Abbau zu verhindern, brich `"player_break_check"` ab. Dafür brauchst du `protect_mining`. Mit `"block_break"` änderst du Drops und Erfahrungspunkte. |
| `PlayerBlockBreakEvents.AFTER` | `"block_break"` mit einem `Observe`-Handler für `AFTER`. Muss der Block bereits entfernt sein, verwende `"block_break_committed"`. Dafür brauchst du `action_audit`. |
| `ServerLivingEntityEvents.ALLOW_DAMAGE` | `"entity_damage"`, womit du auch die Schadenshöhe ändern kannst |
| `ServerLivingEntityEvents.AFTER_DEATH` | `"entity_death"` für Mobs, `"player_death"` für Spieler |
| `ServerEntityLevelChangeEvents.AFTER_PLAYER_CHANGE_LEVEL` | `"player_change_world"` |
| `ServerMobEffectEvents.ALLOW_ADD` | `"effect_apply"`, nur für Effekte von konsumierten Gegenständen, Wurftränken, Effektwolken und getränkten Pfeilen |
| `ServerChunkEvents.CHUNK_LOAD`, `CHUNK_UNLOAD` | `"chunk_load"` mit dem Feld `generated` für `CHUNK_GENERATE` sowie `"chunk_unload"` |
| `ServerEntityEvents.EQUIPMENT_CHANGE` | `"player_equipment_changed"`, nur für Spieler |

Für `ServerEntityEvents.ENTITY_LOAD` gibt es keine genaue Entsprechung. `"entity_spawn"` wird nur für neue Entitäten ausgelöst, nicht für solche, die mit ihrem Chunk geladen werden.

## Inhalte und Daten {#content-and-data}

| Fabric | Calcite |
| --- | --- |
| `Registry.register` für Blöcke, Gegenstände, Entitätstypen und Flüssigkeiten | [`@block`, `@item`, `@entity` und `@fluid`](registries.md#example) oder `registry_register` für die übrigen Schlüssel und Registries |
| Methoden von `Block`, `Item` oder `Entity` überschreiben | `template` oder `base` für das Vanilla-Verhalten und [Callbacks](registries.md#callbacks) für eigenes Verhalten |
| `FlammableBlockRegistry` | Die Schlüssel `ignite` und `burn` des Blocks (Nur für eigene Blöcke) |
| Rezepte, Tags, Fortschritte und Beutetabellen in `data/` | Dieselben Dateien im [Ordner `data/` des Plugins](registries.md#in-a-data-pack) |
| Im Code hinzugefügte Rezepte | [`recipe_register`](registries.md#recipes) |
| Vanilla-Rezepte ändern | [`data/`, `pack.mcmeta`](registries.md#changing-vanilla-recipes) |
| `LootTableEvents.MODIFY` | Beim Laden der Tabellen Pools hinzufügen mit [`loot_table_add`](registries.md#loot-tables) |
| `LootTableEvents.MODIFY_DROPS` | `drops` in `"block_break"` und `"entity_death"` oder ein [`"loot"`-Provider](providers.md#loot) für die Tabellen, die er abdeckt |
| `BiomeModifications.addSpawn` für einen eigenen Mob | [`spawns`](entities.md#spawning-by-itself) in der Definition des Mobs |
| `CommandRegistrationCallback` | [`@command`](commands-and-permissions.md) |
| `AttachmentRegistry`, `SavedData` | [`@save` und `@session`](data-and-config.md) für einen Spieler, eine Entität, einen Chunk, eine Welt oder das Plugin |
| Daten einer eigenen Blockentität | [`BlockIdentity`](data-and-config.md#data-on-a-custom-block-entity) oder `live_block_entity_write` in einer Live-Instanz |
| Konfigurationsdatei oder -bibliothek | [`@config`](data-and-config.md#config) mit Einstellungen in `plugins/<id>/config.toml` |
| `Storage<T>` aus der Transfer API | In einer Live-Instanz greifst du mit [`calcite.transfer`](live-instance.md#containers-and-stacks) auf den Ressourcenspeicher eines anderen Plugins zu. Deinen eigenen stellst du bereit, indem du auf `storage_read` und `storage_move` antwortest. [Einheiten und die Namen der anderen Loader](porting-neoforge.md#items-fluids-and-energy) |
| Eine API für andere Mods | [Dienste](services.md) |

Standardmäßig lädt Calcite den Ordner `data/` eines Plugins nach den Datenpaketen der Welt. Damit haben die Dateien des Plugins Vorrang. Bei einer Fabric-Mod haben die Dateien der Mod eine niedrigere Priorität. Um das beizubehalten, setze [`below_world`](registries.md#in-a-data-pack) in der Datei `pack.mcmeta` des Plugins.

Ein Vanilla-Client zeigt einen eigenen Block im Zustand `shown` oder als dessen Vorlage an, einen eigenen Gegenstand als dessen `base`. Ein Gegenstand ohne `base` setzt die Mod auf dem Client voraus. Siehe [Clients](registries.md#clients).

## Netzwerk {#networking}

Die Client-Mod funktioniert weiter, wenn das Plugin dieselben Kanäle verwendet und dieselben Bytes schreibt. Calcite kennt die `StreamCodec`-Implementierungen der Mod nicht. Deshalb liest und schreibt das Plugin die Nutzdaten jeder Nachricht selbst.

| Fabric API | Calcite |
| --- | --- |
| Felder lesen und schreiben (`FriendlyByteBuf`) | [`PayloadReader`, `PayloadWriter`](raw-packets.md#reading-and-writing-fields) |
| `PayloadTypeRegistry`, `ServerPlayNetworking.registerGlobalReceiver` | [`channel_register`](raw-packets.md#custom-payload-channels), danach ein Nachrichtenaufruf pro Nutzdatenpaket |
| `ServerPlayNetworking.send` | `custom_payload_send` |
| `ServerConfigurationNetworking` | [`config_task_register`](raw-packets.md#configuration-tasks) |
| Registries synchronisieren | Calcite sendet die Zuordnung nicht automatisch. Trage die Nummern des Clients in [`registry_remap`](raw-packets.md#registry-remapping) ein. |
| `DynamicRegistries.registerSynced` | [`pack_registry_send`](raw-packets.md#data-pack-registries) |

Nutzdaten kommen im Netzwerkthread an. Dort kann das Plugin nicht auf die Welt zugreifen. Leite die Daten mit [`message_send`](tasks-and-messages.md#messages) an die Region des Spielers weiter. Solange eine Konfigurationsaufgabe des Plugins läuft, gehen seine Nutzdaten stattdessen an diese Aufgabe. Im Spiel erhält eine [Live-Instanz](live-instance.md#clients-with-the-mod) die Nutzdaten in ihrem eigenen Namensraum direkt.

## Mixins {#mixins}

Calcite unterstützt keine Mixins. Überlege, was das Mixin bewirken soll, und prüfe der Reihe nach diese Möglichkeiten:

1. Ein [Ereignis](events.md), mit dem du die Aktion abbrechen oder ändern kannst.
2. Ein [Provider](providers.md), der ein ganzes Spielsystem um eigene Logik ergänzt oder ersetzt. Das geht für Kampf, Mob-KI, Blockregeln, Flüssigkeiten, Spawning, Handel und Weltgenerierung.
3. Eine [Live-Instanz](live-instance.md), die der Server bei Klicks abfragt, bevor er darauf reagiert.

Falls du damit nicht an der richtigen Stelle eingreifen kannst, [öffne ein Issue](https://github.com/ellipog/calcite/issues) und beschreibe, was die Mod wann ändert. Neue Ereignisse und Funktionen lassen sich ergänzen, ohne andere Plugins zu beeinträchtigen.

## Ohne Entsprechung {#without-a-counterpart}

- In Calcite kannst du vorhandenen Biomen nicht wie mit `BiomeModifications.addFeature` per Code neue Features hinzufügen. Liefere die vollständige Biomdatei in `data/` mit.
- Ein Plugin kann keine Java-Bibliotheken verwenden. Andere Fabric-Mods können das Plugin nicht aufrufen.
