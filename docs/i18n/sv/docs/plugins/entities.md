---
title: Entiteter
description: Läsa entiteters position, rörelse och tillstånd, samt spawna, flytta, skada och ändra dem.
---

# Entiteter

En plugin namnger en entitet med ett `Entity`-handtag och läser den som en `EntitySnapshot`. Entitetsanrop körs i en region och arbetar med entiteter i den regionen.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "nosprint", name: "No sprinting", version: "0.1.0")
pub struct NoSprint {
    walk: Walk
}

// Players can't sprint into a new block: the move is rejected.
@on("player_move_block")
pub fn walk(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let me = try ctx.entity_snapshot(try ctx.player_entity(player))
    if me.flags & 4 != 0 {
        try Event.cancel(ctx, true)
    }
}
```

Vanliga regionhändelser, uppgifter som följer en spelare och regionkommandon kan fråga efter lokala entiteter och ställa ändringar i kö med `world_write`. Läsningar visar det aktuella återanropets ögonblicksbild, inte dess köade skrivningar. Lyckade skrivningar tillämpas i ordning i slutet av steget; en krasch kastar anropets skrivningar. [Mob-AI](providers.md#mob-ai) och [strid](providers.md#combat) behåller sina leverantörsspecifika regler.

## Ögonblicksbilder {#snapshots}

`entity_snapshot(entity)` returnerar en `EntitySnapshot`:

| Fält | Innehåller |
| --- | --- |
| `entity` | Entitetens handtag. |
| `kind` | Entitetstypens registerpost, för `id_name`. |
| `uuid_most`, `uuid_least` | UUID:t. |
| `x`, `y`, `z` | Positionen. |
| `vx`, `vy`, `vz` | Rörelsen, i block per tick. |
| `yaw`, `pitch` | Åt vilket håll den är vänd. |
| `health` | Hälsa, eller 0 för en entitet som inte är levande. |
| `flags` | 1 på marken, 2 smyger, 4 springer, 8 brinner, 16 osynlig, 32 glöder, 64 levande, 128 en spelare. |

Den misslyckas med `stale_handle` för en entitet den inte hittar, och `out_of_region` för en i en annan region.

## Anrop {#calls}

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `entity_snapshot(entity)` | Läser entiteten, som ovan. | `stale_handle`, `out_of_region`. |
| `entities_in_box(world, box)` | Spelare i anslutningsordning, sedan icke-spelare i ordning efter entitets-id. | `out_of_region`, `bad_argument`. |
| `entity_spawn(world, kind, at, nbt)` | Ställer en framkallning i kö i den här regionen och returnerar dess handtag. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove(entity)` | Tar bort en icke-spelare utan att döda den eller släppa föremål. | `denied`, `stale_handle`, `out_of_region`. |
| `entity_teleport(entity, to)` | Teleporterar en lokal entitet. En spelares teleport ut ur regionen passerar genom barriären. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | Sätter hastigheten. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_damage(entity, amount, source, attacker)` | Tilldelar skada enligt serverns skaderegler. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_heal(entity, amount)` | Läker upp till maximal hälsa. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Lägger till en mobeffekt. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove_effect(entity, effect)` | Tar bort en mobeffekt. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_nbt_read(entity)` | Entitetens NBT, som `/data get entity` visar den. | `stale_handle`, `out_of_region`. |
| `entity_nbt_merge(entity, nbt)` | Slår ihop NBT med entiteten, som `/data merge entity` gör. Kräver `world_write`. | `stale_handle`, `out_of_region`, `denied`. |

Läsningar inkluderar spelares NBT och egna entiteters bevarade nycklar. Sammanslagningar bevarar entitetens UUID och kan, liksom kommandot, inte ändra spelare. Selektorer godtar registrerade typer, till exempel `@e[type=my_plugin:wisp]`. En bevarad nyckel med samma namn som en egen dataplats ger den platsens värde om den matchar platsens codec.

## Egna entitetstyper {#custom-entity-types}

En entitetstyp som en plugin [registrerar](registries.md) spawnas av `entity_spawn`, och av `/summon` där den är `summonable`. Dess entitet har en position, en rotation, taggar och resten som varje entitet har, i typens storlek, som kan vara 0 gånger 0. Den rör sig inte av sig själv ännu. När den sparas behåller den varje nyckel som servern inte läser, som pluginens egna. En sparad entitet vars plugin inte är laddad kastas när dess chunk läses in, som vanilla kastar en entitet av en typ den inte känner till.

En klient som känner till den egna typen genom sin [ommappning](raw-packets.md#registry-remapping) får den typen. Andra klienter ser vanilla-`template` i `add_entity`, eller ingen entitet om den utelämnas. Utan `modded_clients` måste `width`, `height` och `eye_height` vara lika med mallens, annars returnerar registreringen `bad_argument`. En egen `data`-plats inom mallens layout måste använda samma serialiserare på det indexet; platser bortom mallen skickas inte till vanilla-klienter. Sparningar behåller den egna typens id.

Referens: [entity](api/entity.md).
