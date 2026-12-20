---
title: Entiteter
description: Les posisjon, bevegelse og tilstand, og spawn, flytt, skad eller endre entiteter.
---

# Entiteter

En plugin bruker et handle av typen `Entity` for å vise til en entitet og leser den som et `EntitySnapshot`. Entitetskall kjøres i en region og gjelder entitetene der.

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

Vanlige regionhendelser, oppgaver som følger en spiller og regionkommandoer kan spørre etter lokale entiteter og legge endringer i kø med `world_write`. Ved lesing får du øyeblikksbildet fra det aktive tilbakekallet. Endringer i kø er ikke med. Vellykkede endringer utføres i rekkefølge ved slutten av trinnet. Ved feil forkastes endringene fra kallet. For [mob-AI](providers.md#mob-ai) og [kamp](providers.md#combat) gjelder fortsatt egne leverandørregler.

## Øyeblikksbilder {#snapshots}

`entity_snapshot(entity)` returnerer et `EntitySnapshot`.

| Felt | Innhold |
| --- | --- |
| `entity` | Entitetens handle. |
| `kind` | Registeroppføringen for entitetstypen, til bruk med `id_name`. |
| `uuid_most`, `uuid_least` | UUID-en. |
| `x`, `y`, `z` | Posisjonen. |
| `vx`, `vy`, `vz` | Bevegelsen i blokker per tick. |
| `yaw`, `pitch` | Hvilken vei entiteten ser. |
| `health` | Helse, eller 0 hvis entiteten ikke er av en levende type. |
| `flags` | 1 på bakken, 2 sniker, 4 sprinter, 8 brenner, 16 usynlig, 32 gløder, 64 levende, 128 spiller. |

Kallet gir `stale_handle` hvis entiteten ikke finnes, og `out_of_region` hvis den er i en annen region.

## Kall {#calls}

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `entity_snapshot(entity)` | Leser entiteten som beskrevet ovenfor. | `stale_handle`, `out_of_region`. |
| `entities_in_box(world, box)` | Gir spillere i innloggingsrekkefølge, deretter andre entiteter sortert etter entitets-ID. | `out_of_region`, `bad_argument`. |
| `entity_spawn(world, kind, at, nbt)` | Legger en forespørsel om å summone en entitet i denne regionen i kø og returnerer handlet. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove(entity)` | Fjerner en entitet som ikke er en spiller, uten å drepe den eller slippe items. | `denied`, `stale_handle`, `out_of_region`. |
| `entity_teleport(entity, to)` | Teleporterer en lokal entitet. En spiller som teleporteres ut av regionen, går via barrieren. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | Setter hastigheten. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_damage(entity, amount, source, attacker)` | Gir skade etter serverens skaderegler. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_heal(entity, amount)` | Helbreder opptil maksimal helse. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Legger til en mob-effekt. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_remove_effect(entity, effect)` | Fjerner en mob-effekt. | `bad_argument`, `wrong_phase`, `out_of_region`. |
| `entity_nbt_read(entity)` | Entitetens NBT slik `/data get entity` viser den. | `stale_handle`, `out_of_region`. |
| `entity_nbt_merge(entity, nbt)` | Fletter NBT inn i entiteten som med `/data merge entity`. Krever `world_write`. | `stale_handle`, `out_of_region`, `denied`. |

Ved lesing får du med spillernes NBT og nøklene som er bevart for egendefinerte entiteter. Fletting bevarer entitetens UUID og kan i likhet med kommandoen ikke endre spillere. Velgere godtar registrerte typer, for eksempel `@e[type=my_plugin:wisp]`. En bevart nøkkel med samme navn som et egendefinert datafelt angir verdien i feltet hvis den passer med feltets kodek.

## Egendefinerte entitetstyper {#custom-entity-types}

En entitetstype som en plugin [registrerer](registries.md), kan spawnes med `entity_spawn` og med `/summon` hvis typen er `summonable`. Entiteten har posisjon, rotasjon, tagger og alt annet entiteter har. Størrelsen bestemmes av typen og kan være 0 × 0. Entiteten beveger seg ennå ikke av seg selv. Ved lagring beholdes alle nøkler serveren ikke leser, for eksempel pluginens egne. Er pluginen ikke lastet inn når chunken lastes inn, forkastes den lagrede entiteten slik vanilla forkaster entiteter av ukjent type.

En klient som kjenner den egendefinerte typen gjennom [ID-tilordningen](raw-packets.md#registry-remapping) sin, mottar denne typen. Andre klienter ser vanilla-typen angitt som `template` i `add_entity`, eller ingenting hvis den er utelatt. Uten `modded_clients` må `width`, `height` og `eye_height` være lik verdiene i malen, ellers gir registreringen `bad_argument`. Et egendefinert `data`-felt innenfor oppsettet til malen må bruke samme serialisering på den indeksen. Felt utenfor malen sendes ikke til vanilla-klienter. Ved lagring beholdes den egendefinerte type-ID-en.

Se referansen for [entiteter](../../../../../docs/plugins/api/entity.md).
