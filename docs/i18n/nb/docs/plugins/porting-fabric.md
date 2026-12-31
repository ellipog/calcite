---
title: Portere en Fabric-mod
description: Hvilke deler av Fabric API for hendelser, registre, nettverk og lagring som har et motstykke i plugin-API-et til Calcite, og hvilke som mangler.
---

# Portere en Fabric-mod

Calcite laster ikke inn Fabric-mods. Calcite er ikke skrevet i Java, så det finnes ingen klasser en mod kan kalle eller en mixin kan endre. For å portere en mod skriver du serverdelen på nytt som en Calx-plugin. Du kan stort sett bruke filene fra modens datapack som de er, og spillerne kan beholde Fabric-moden på klienten hvis pluginen bruker samme protokoll.

Denne siden er for deg som kjenner Fabric API og vil finne tilsvarende funksjonalitet i Calcite. Fabric-navnene er hentet fra Fabric API for Minecraft 26.4.1. Bygg [din første plugin](first-plugin.md) før du setter i gang. Sjekk også lisensen til moden, siden porteringen bygger på modens kode.

[Fabric-skanneren](https://github.com/ellipog/calcite/blob/main/tools/fabric_scan.calx) viser hvilke Fabric API-kall en mod bruker og hva de tilsvarer i Calcite.

## Velg type plugin {#pick-the-kind-of-plugin}

| Moden | Velg |
| --- | --- |
| Reagerer på hendelser, legger til kommandoer eller legger til items og enkle blokker | En vanlig plugin. Vanilla-klienter kan koble seg til, og pluginen kan også bygges som [WebAssembly](wasm.md). |
| Har maskiner, nettverk, kjøretøy eller menyer med egne plasser | En plugin med en [live-instans](live-instance.md) som beholder minnet mellom kall og endrer verdenen med en gang. Dette krever en native plugin med rettigheten `live`. |
| Krever moden på klienten | Begge typene fungerer med rettigheten `modded_clients`. Se [nettverk](#networking). |

En vanlig plugin beholder ingenting i minnet mellom kall. Et statisk felt eller en nøkkel-verdi-tabell i Java-koden blir derfor en [varig post eller en øktpost](data-and-config.md). Endringene en håndterer gjør, trer i kraft når den returnerer. Hvis den feiler, endres ingenting.

## Et lite eksempel på portering {#a-small-port}

Denne Fabric-koden teller hvor mange blokker hver spiller knuser.

```java
static final AttachmentType<Integer> MINED = AttachmentRegistry.createPersistent(
    Identifier.fromNamespaceAndPath("miner", "mined"), Codec.INT);

public void onInitialize() {
    PlayerBlockBreakEvents.AFTER.register((level, player, pos, state, blockEntity) ->
        player.setAttached(MINED, player.getAttachedOrElse(MINED, 0) + 1));
}
```

I Calcite lagrer du dataene som er knyttet til spilleren, i en `@save`-post og erstatter callbacken med en `@on`-håndterer.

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

I `plugin.toml` ber pluginen om rettighetene `events` og `persistence`. En `Observe`-håndterer kjører etter alle de andre og ser dermed om noen av dem avbrøt knusingen av blokken. Blokken er vanligvis fortsatt der da.

Den varige posten beholdes når spilleren dør. Fabric nullstiller da dataene som er knyttet til spilleren, med mindre du brukte `copyOnDeath()` da du definerte dem.

## Hendelser {#events}

En Fabric-callback som returnerer `false` eller `InteractionResult.FAIL`, blir en håndterer som kaller `Event.cancel`. I motsetning til det som skjer i Fabric, får også de etterfølgende håndtererne en [hendelse](events.md) som er avbrutt.

| Fabric API | Calcite |
| --- | --- |
| `ServerLifecycleEvents.SERVER_STARTED`, `SERVER_STOPPING` | `"server_started"`, `"server_stopping"` |
| `ServerLifecycleEvents.END_DATA_PACK_RELOAD` | `"datapack_reload"`, bare når den nye innlastingen lyktes |
| `ServerTickEvents.START_SERVER_TICK`, `END_SERVER_TICK` | `"tick_start"`, `"tick_end"`. Bruk [`@every`](tasks-and-messages.md#tasks) for å kjøre noe med noen ticks mellomrom. |
| `ServerPlayConnectionEvents.JOIN`, `DISCONNECT` | `"player_join"`, `"player_quit"` |
| `ServerPlayerEvents.AFTER_RESPAWN` | `"player_respawn"` utløses rett før klienten får beskjed. Du kan fortsatt endre hvor spilleren gjenoppstår. |
| `ServerMessageEvents.ALLOW_CHAT_MESSAGE` | `"player_chat"` |
| `UseBlockCallback`, `UseItemCallback`, `UseEntityCallback` | `"player_interact_block"`, `"player_use_item"`, `"player_interact_entity"` |
| `AttackBlockCallback`, `AttackEntityCallback` | `"player_attack_block"`, `"player_attack_entity"` |
| `PlayerBlockBreakEvents.BEFORE` | Avbryt `"player_break_check"` for å hindre at blokken knuses. Det krever `protect_mining`. Bruk `"block_break"` for å endre hva som slippes og hvor mye erfaring spilleren får. |
| `PlayerBlockBreakEvents.AFTER` | `"block_break"` med en `Observe`-håndterer for `AFTER`. Hvis blokken må være borte, bruker du `"block_break_committed"`, som krever `action_audit`. |
| `ServerLivingEntityEvents.ALLOW_DAMAGE` | `"entity_damage"`, der du også kan endre skademengden |
| `ServerLivingEntityEvents.AFTER_DEATH` | `"entity_death"` for mobs, `"player_death"` for spillere |
| `ServerEntityLevelChangeEvents.AFTER_PLAYER_CHANGE_LEVEL` | `"player_change_world"` |
| `ServerMobEffectEvents.ALLOW_ADD` | `"effect_apply"`, bare for effekter fra items som forbrukes, kastebrygg, effektskyer og piler med effekt |
| `ServerChunkEvents.CHUNK_LOAD`, `CHUNK_UNLOAD` | `"chunk_load"` med feltet `generated` som dekker `CHUNK_GENERATE`, og `"chunk_unload"` |
| `ServerEntityEvents.EQUIPMENT_CHANGE` | `"player_equipment_changed"`, bare for spillere |

`ServerEntityEvents.ENTITY_LOAD` har ikke noe direkte motstykke. `"entity_spawn"` utløses for nye entiteter, men ikke for dem som lastes inn sammen med chunken sin.

## Innhold og data {#content-and-data}

| Fabric | Calcite |
| --- | --- |
| `Registry.register` for blokker, items, entitetstyper og væsker | [`@block`, `@item`, `@entity` og `@fluid`](registries.md#example), eller `registry_register` for de andre nøklene og registrene |
| Overstyre metoder i `Block`, `Item` eller `Entity` | `template` eller `base` for vanilla-oppførsel og [callbacks](registries.md#callbacks) for egen oppførsel |
| `FlammableBlockRegistry` | Nøklene `ignite` og `burn` på blokken (Bare for egne blokker) |
| Oppskrifter, tagger, advancements og loot tables i `data/` | De samme filene i [pluginens `data/`](registries.md#in-a-data-pack) |
| Oppskrifter som legges til i kode | [`recipe_register`](registries.md#recipes) |
| Endre oppskrifter fra vanilla | [`data/`, `pack.mcmeta`](registries.md#changing-vanilla-recipes) |
| `LootTableEvents.MODIFY` | Legg til puljer når tabellene lastes med [`loot_table_add`](registries.md#loot-tables) |
| `LootTableEvents.MODIFY_DROPS` | `drops` i `"block_break"` og `"entity_death"`, eller en [`"loot"`-leverandør](providers.md#loot) for tabellene den dekker |
| `BiomeModifications.addSpawn` for en egen mob | [`spawns`](entities.md#spawning-by-itself) i definisjonen av moben |
| `CommandRegistrationCallback` | [`@command`](commands-and-permissions.md) |
| `AttachmentRegistry`, `SavedData` | [`@save` og `@session`](data-and-config.md) for en spiller, en entitet, en chunk, en verden eller pluginen |
| Data på en egen blokkenhet | [`BlockIdentity`](data-and-config.md#data-on-a-custom-block-entity) eller `live_block_entity_write` i en live-instans |
| En konfigurasjonsfil eller et konfigurasjonsbibliotek | [`@config`](data-and-config.md#config) med innstillinger i `plugins/<id>/config.toml` |
| `Storage<T>` i Transfer API | I en live-instans bruker du [`calcite.transfer`](live-instance.md#containers-and-stacks) for å få tilgang til ressurslageret til en annen plugin. Svar på `storage_read` og `storage_move` for å gi andre tilgang til ditt eget lager. [Enheter og navnene i de andre lasterne](porting-neoforge.md#items-fluids-and-energy) |
| Et API for andre mods | [Tjenester](services.md) |

Som standard lastes pluginens `data/` etter verdenens datapacks og har forrang fremfor dem. Filene til en Fabric-mod har lavere prioritet enn verdenens datapacks. For å beholde denne rekkefølgen setter du [`below_world`](registries.md#in-a-data-pack) i pluginens `pack.mcmeta`.

En vanilla-klient ser en egendefinert blokk som tilstanden i `shown` eller som blokkens mal, og et egendefinert item som itemet i `base`. Et item uten `base` krever at klienten har moden. Se [klienter](registries.md#clients).

## Nettverk {#networking}

Klientmoden fortsetter å virke hvis pluginen bruker de samme kanalene og skriver de samme bytene. Calcite kjenner ikke til modens `StreamCodec`-instanser, så pluginen må selv lese og skrive de egendefinerte dataene i hver melding.

| Fabric API | Calcite |
| --- | --- |
| Lese og skrive felt (`FriendlyByteBuf`) | [`PayloadReader`, `PayloadWriter`](raw-packets.md#reading-and-writing-fields) |
| `PayloadTypeRegistry`, `ServerPlayNetworking.registerGlobalReceiver` | [`channel_register`](raw-packets.md#custom-payload-channels), deretter ett meldingskall per melding med egendefinerte data |
| `ServerPlayNetworking.send` | `custom_payload_send` |
| `ServerConfigurationNetworking` | [`config_task_register`](raw-packets.md#configuration-tasks) |
| Synkronisering av registre | Skjer ikke automatisk. Oppgi klientens numre i [`registry_remap`](raw-packets.md#registry-remapping). |
| `DynamicRegistries.registerSynced` | [`pack_registry_send`](raw-packets.md#data-pack-registries) |

Egendefinerte data kommer inn på nettverkstråden, der pluginen ikke har tilgang til verdenen. Send dem videre til spillerens region med [`message_send`](tasks-and-messages.md#messages). Mens en av pluginens konfigurasjonsoppgaver kjører, går pluginens egendefinerte data til oppgaven i stedet. Under spill får en [live-instans](live-instance.md#clients-with-the-mod) egendefinerte data i sitt eget navnerom direkte.

## Mixins {#mixins}

Calcite har ingen mixins. Se på hva mixinen skal gjøre, og prøv disse alternativene i rekkefølge.

1. En [hendelse](events.md) som lar deg avbryte eller endre handlingen.
2. En [leverandør](providers.md) som kjører egen kode rundt et helt system eller erstatter det. Dette gjelder kamp, mob-AI, blokkregler, væsker, spawning, handel og verdensgenerering.
3. En [live-instans](live-instance.md) som serveren spør om klikk før den behandler dem.

Hvis ingen av disse lar deg gjøre det du trenger, kan du [opprette en sak](https://github.com/ellipog/calcite/issues) og beskrive hva moden endrer og når. Det er mulig å legge til hendelser og funksjoner uten at andre plugins slutter å virke.

## Uten motstykke {#without-a-counterpart}

- Calcite kan ikke legge til terrengdetaljer i eksisterende biomer fra kode slik `BiomeModifications.addFeature` gjør. Legg i stedet hele biomfilen i `data/`.
- En plugin kan ikke bruke et Java-bibliotek, og andre Fabric-mods kan ikke kalle den.
