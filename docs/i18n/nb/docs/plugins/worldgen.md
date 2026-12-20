---
title: Verdensgenerering
description: Generer terrenget i en dimensjon med en leverandør for verdensgenerering, én chunkseksjon om gangen.
---

# Verdensgenerering

En leverandør av typen `"worldgen"` genererer terreng for en dimensjon. Serveren kaller den på arbeidstrådene for chunker én gang per chunk og trinn. Pluginen leser og skriver chunken i seksjoner på 16 × 16 × 16 blokker.

```calx
import calcite.{AbiError, WorldgenCtx}
import calcite.attrs.{override, plugin}

@plugin(id: "slab")
pub struct Slab {
    terrain: Terrain
}

// Vanilla's runtime block-state ID for stone.
const STONE: u32 = 1

// The overworld is solid stone up to Y 0 and air above.
@override("worldgen", target: "minecraft:overworld", replace: true)
pub fn terrain(ctx: WorldgenCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    for y in stage.min_y / 16..0 {
        var section = try ctx.worldgen_section_read(y)
        for i in 0usize..4096 { section.states[i] = STONE }
        try ctx.worldgen_section_write(y, section)
    }
    return []
}
```

Registreringen fungerer som beskrevet i [Leverandører](providers.md). Du trenger rettigheten `providers`, `replace: true` og en dimensjons-ID som `minecraft:overworld` som mål, eller `*` for alle dimensjoner. Høyeste prioritet vinner for en dimensjon. Operatøren kan låse valget i `plugins/overrides.toml`.

## Når leverandøren kjører {#when-it-runs}

Native leverandører må bygges fra kildekode med arbeidstrådtabellen til SDK-et og stå i `trusted-source-plugins` i stedet for `trusted-plugins`. WASM-leverandører kan kjøre når Wasmtime og direkte terrenggenerering er aktivert. Opptak lagrer terrengresultatene som ble tatt i bruk. Ved avspilling leses disse uten å kalle leverandøren.

Hvis funksjonen mangler, gir `provider_claim` feilen `unsupported` og pluginen lastes ikke inn. `@override` registrerer leverandøren ved innlasting uansett om funksjonen finnes, så en valgfri leverandør må ha egen registrering. Du kan legge leverandøren i en egen plugin eller beholde alt i én plugin. Implementer i så fall `Part` selv, la `part_target` kalle den genererte leverandørens `part_target` bare når `has_feature(FEATURE_WORLDGEN)` er sann, og videresend `part_call` til den.

En dimensjonsregistrering av den gamle typen erstatter bare `terrain`-trinnet i vanilla, som fyller inn blokktilstandene.

Et lag rundt `initial_mobs` kan beholde eller undertrykke spawning i vanilla og legge til entiteter med `worldgen_add_entity`, men kan ikke undersøke eller endre mobs fra vanilla. Spawning i vanilla skjer fortsatt etter lysberegningen. Entiteter fra leverandøren får vanlige entitets-ID-er og seed-verdier. Ved avspilling brukes avgjørelsen om spawning og entitetene fra opptaket.

En eksplisitt registrering med `worldgen_claim` bruker en trinnmaske. Overflateregler og carvers utgjør ett trinn i masken, `surface_and_carvers`. Vanilla fletter dem sammen, så de kan ikke registreres separat. Et lag som bare videresender til vanilla, må la chunken være som i vanilla.

Foreløpig kan du bare erstatte operasjonene for spawnposisjon og strukturoppslag. En maske som legger et lag rundt en av dem, gir `bad_argument`.

For `structure_starts` returnerer en erstatning en NBT-liste med strukturstarter i lagringsformat via `invocation_output`. Er én start ugyldig, avvises hele resultatet med en advarsel. Vanilla brukes bare på uttrykkelig forespørsel. Avspilling bruker resultatet fra opptaket uten å kalle leverandøren. Når verdenen lastes inn igjen, leses startene uendret.

Flere arbeidstråder kjører kall samtidig, så leverandøren må ikke beholde tilstand mellom kall. Alt en chunk trenger, kommer fra trinnet, seeden og chunkens egne seksjoner. Mislykkede kall og kjørefeil teller mot pluginens feilgrense. Slås pluginen av, genereres senere chunker av neste registrerte leverandør eller vanilla.

## Arbeiderbuffer {#worker-cache}

Velg `init` (3) med `provider_claim_ops(claim, 9)` ved lasting, eller `init` og `shutdown` (4) med maske `25`. Dette gjelder bare chunkgenerering, ikke spawnposisjon eller strukturoppslag. `init` får rå seed, minste Y, høyde og verdens-ID. Returner opptil 64 KiB med `invocation_output`. Chunktrinn leser dataene etter operasjons-ID-en i `invocation_input`. Hosten holder dataene uforanderlige for registreringen i hver arbeiderkopi.

Bygg de samme dataene fra de samme inndataene. Ikke behold tilstand i native globale variabler eller i WASM-minne. Kallene har verken chunk, trinnets tilfeldighetsgenerator eller serverklokke. En arbeider kan bygge bufferen på nytt etter en pause. `shutdown` får bufferdataene når kopien tas ut av bruk på vanlig måte. Avspilling leser terrenget fra opptaket og kjører ingen av kallene.

## Kall {#calls}

Bare `WorldgenCtx` har disse kallene. Kaller du dem via ABI-et fra et annet virkeområde, får du `wrong_scope`. I et kall for verdensgenerering som ikke er et chunktrinn, for eksempel `spawn_position` eller en operasjon for chunklagring når hosten tar dem i bruk, gir kallene for chunktrinn `wrong_phase`.

| Kall | Resultat | Mulige feil |
| --- | --- | --- |
| `worldgen_stage()` | En `StageInfo` med handlet til verdenen, dimensjonstypen, `chunk_x`, `chunk_z`, verdensverdiene `min_y` og `height` samt `stage`. | |
| `worldgen_seed()` | En `u64`-seed basert på verdensseeden, pluginens ID, chunken og trinnet. Den er lik hver gang chunken genereres. | |
| `worldgen_raw_seed()` | Det opprinnelige verdensseedet (`i64`). Vanilla-dimensjoner deler det. Dynamiske verdener bruker seedet som ble gitt til `world_create`. | |
| `worldgen_section_read(section_y)` | En `ChunkSection` med 4 096 blokktilstands-ID-er på indeks `(y * 16 + z) * 16 + x`, 64 biom-ID-er og antall blokker som ikke er luft. `section_y` er seksjonsindeksen, altså blokkens Y-koordinat delt på 16. | `bad_argument` for en seksjon utenfor verdenen. |
| `worldgen_section_write(section_y, section)` | Ingenting. Hosten teller `non_air` på nytt. | `bad_argument` for en seksjon utenfor verdenen eller en ukjent tilstands- eller biom-ID. `bad_layout` hvis `states` eller `biomes` har feil lengde eller `reserved` ikke er 0. |
| `worldgen_heightmap_write(heightmap, heights)` | Ingenting. | 256 `i32`-verdier i little-endian for første ledige høyde i rekkefølgen `z * 16 + x`, fra og med `min_y` til og med `min_y + height`. |
| `worldgen_add_entity(kind, at, nbt)` | Ingenting. | Posisjonen må være i chunken. Ekstra NBT må være tom eller én navnløs compound uten passasjerer. Hosten setter type og posisjon. |
| `worldgen_add_block_entity(pos, nbt)` | Ingenting. | Én navnløs compound med en kjent `id` for blokkentiteten. Hosten bruker den oppgitte posisjonen og beholder bare resultatet hvis det ferdige terrenget har en passende blokk der. |
| `worldgen_density(function, x, y, z)` | Tettheten ved en blokk. | Slå opp funksjonen i `REGISTRY_DENSITY_FUNCTION` med `id_resolve` under trinnet. Beregningen bruker dimensjonens seed og datapacks uten å bruke av trinnets tilfeldige tall. |

Les eller skriv hele trinnet med `worldgen_sections_read()` og `worldgen_sections_write(bytes)`. Bufferen inneholder nøyaktig `height / 16` sammenhengende `ChunkSection`-poster i little-endian med den nederste først. Bruk `ChunkSection.decode_all` og `ChunkSection.encode_all` for å konvertere den. Lesinger får med ventende endringer. En avvist masseskriving erstatter ingen ventende seksjoner.

Endringer i seksjoner, høydekart og entiteter blir bare synlige hvis kallet lykkes.

`world_name` virker også i et kall for verdensgenerering, for verdenen i `StageInfo`.

Se referansen for [verdensgenerering](../../../../../docs/plugins/api/worldgen.md) og [leverandøren `"worldgen"`](../../../../../docs/plugins/api/providers.md).
