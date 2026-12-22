---
title: Verdensgenerering
description: Generer en dimensjon med en plugin, fra bare terrenget til en hel generator.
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

Registreringen fungerer som beskrevet i [Leverandører](providers.md). Du trenger rettigheten `providers` og en dimensjons-ID som `minecraft:overworld` som mål, eller `*` for alle dimensjoner. Du trenger også `replace: true`, med mindre registreringen legger et lag rundt trinnene. Høyeste prioritet vinner for en dimensjon. Operatøren kan låse valget i `plugins/overrides.toml`. Uten `stages:` dekker registreringen bare trinnet `terrain`, som fyller inn blokktilstandene, og den kan ikke være et lag.

Med `stages:` velger du hva registreringen dekker. Verdien er en maske med `1 << stage` for hvert [`WorldgenStage`](../../../../../docs/plugins/api/types.md#worldgenstage), 128 for spawnposisjonen, 256 for strukturoppslag, 512 for biomoppslag og 1024 for grunnhøyder. `stages: 36` dekker `terrain` og `features`. Utelat `replace: true` for å legge et lag rundt chunktrinnene. Med `stages:` registrerer `@override` med `worldgen_claim` i stedet for `provider_claim`. `worldgen_claim` gir `bad_argument` for en tom maske, en ukjent bit eller et mål som verken er `*` eller en ID med navnerom, `conflict` når pluginen allerede har registrert ett av trinnene for målet, og `wrong_phase` etter innlasting.

## Når leverandøren kjører {#when-it-runs}

Serveren må bygge native leverandører fra kildekode, med `compile-source-plugins=true` og ID-en i `trusted-source-plugins`, ikke i `trusted-plugins`. Et ferdigbygd native bibliotek kan ikke generere terreng. En WASM-leverandør trenger ingen av disse innstillingene. Opptak lagrer terrengresultatene som ble tatt i bruk. Ved avspilling leses disse uten å kalle leverandøren.

Hvis funksjonen mangler, gir `provider_claim` feilen `unsupported` og pluginen lastes ikke inn. `@override` registrerer leverandøren ved innlasting uansett om funksjonen finnes, så en valgfri leverandør må ha egen registrering. Du kan legge leverandøren i en egen plugin eller beholde alt i én plugin. Implementer i så fall `Part` selv, la `part_target` kalle den genererte leverandørens `part_target` bare når `has_feature(FEATURE_WORLDGEN)` er sann, og videresend `part_call` til den.

Et lag rundt `initial_mobs` kan beholde eller undertrykke spawning i vanilla og legge til entiteter med `worldgen_add_entity`, men kan ikke undersøke eller endre mobs fra vanilla. Spawning i vanilla skjer fortsatt etter lysberegningen. Entiteter fra leverandøren får vanlige entitets-ID-er og seed-verdier. Ved avspilling brukes avgjørelsen om spawning og entitetene fra opptaket.

I trinnmasken utgjør overflateregler og carvers ett trinn, `surface_and_carvers`, så lenge ingen plugin registrerer `carvers`. Ellers bruker `surface_and_carvers` bare overflatereglene, og `carvers` kjører etterpå. Et lag som bare videresender til vanilla, må la chunken være som i vanilla.

Spawnposisjon, oppslag av strukturer og biomer og grunnhøyder kan bare erstattes. En maske som legger et lag rundt en av dem, gir `bad_argument`.

For `structure_starts` returnerer en erstatning en NBT-liste med strukturstarter i lagringsformat via `invocation_output`. Er én start ugyldig, avvises hele resultatet med en advarsel. Vanilla brukes bare på uttrykkelig forespørsel. Avspilling bruker resultatet fra opptaket uten å kalle leverandøren. Når verdenen lastes inn igjen, leses startene uendret.

Flere arbeidstråder kjører kall samtidig, så leverandøren må ikke beholde tilstand mellom kall. Alt en chunk trenger, kommer fra trinnet, seeden og chunkens egne seksjoner. Mislykkede kall og kjørefeil teller mot pluginens feilgrense. Slås pluginen av, genereres senere chunker av neste registrerte leverandør eller vanilla.

## En hel generator {#a-whole-generator}

`@generator` gjør pluginen til generatoren for en dimensjon. Vanilla lager ingenting i trinnene den nevner. Hvis et trinn mislykkes, blir chunken ikke generert, og vanilla tar ikke over. Registreringen skjer med `worldgen_generator` mens pluginen lastes.

```calx
import calcite.{AbiError, BlockPos, GlobalCtx, PROVIDER_WORLDGEN_OP_STAGE, VANILLA_PART_FEATURES, WORLDGEN_STAGE_FEATURES, WORLDGEN_STAGE_TERRAIN, WorldgenCtx}
import calcite.attrs.{generator, plugin}

@plugin(id: "plateau")
pub struct Plateau {
    generator: Generate
}

const STONE: u32 = 1

// The height of the land, which a world keeps from the day it's made.
pub fn settings(_ctx: GlobalCtx) -> List<u8> ! AbiError { return [80] }

// Structure starts, terrain, surface and carvers, features, and the spawn position: 1 + 4 + 8 + 32 + 128.
@generator(target: "minecraft:overworld", version: "1", stages: 173, settings: "settings")
pub fn generate(ctx: WorldgenCtx, op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let top = i32((try ctx.worldgen_config())[0])
    if op != PROVIDER_WORLDGEN_OP_STAGE { return BlockPos { x: 0, y: top, z: 0 }.encode() }
    let info = try ctx.worldgen_stage()
    if info.stage == WORLDGEN_STAGE_TERRAIN {
        for y in info.min_y / 16..top / 16 {
            var section = try ctx.worldgen_section_read(y)
            for i in 0usize..4096 { section.states[i] = STONE }
            try ctx.worldgen_section_write(y, section)
        }
    }
    if info.stage == WORLDGEN_STAGE_FEATURES { try ctx.worldgen_place_vanilla(VANILLA_PART_FEATURES) }
    return []
}
```

`stages` er summen av `1 << stage` for hvert trinn og disse operasjonene:

| Bit | Verdi | Hva den dekker |
| --- | --- | --- |
| 0 | 1 | `structure_starts` |
| 1 | 2 | `biomes` |
| 2 | 4 | `terrain` |
| 3 | 8 | `surface_and_carvers` |
| 5 | 32 | `features` |
| 6 | 64 | `initial_mobs` |
| 7 | 128 | Spawnposisjonen |
| 8 | 256 | `/locate structure` |
| 9 | 512 | `/locate biome` |
| 10 | 1024 | Grunnhøyder |
| 11 | 2048 | `carvers` |

Vanilla lager trinnene som ikke er med i masken. Hvis `initial_mobs` mislykkes, blir chunken ferdig uten de første mobsene. Et `/locate`-kall som mislykkes, finner ingenting.

Vanilla tilpasser strukturene den legger ut til bakken. Registrer grunnhøyder når terrenget ikke er fra vanilla, ellers havner landsbyer på høyden vanillas eget terreng ville hatt. `/place structure`, og `/locate structure` uten registrering, bruker fortsatt høydene fra vanilla.

### Hva en verden husker {#what-a-world-remembers}

Første gang en verden åpnes med en generator, lagrer den generatorens plugin, `version`, trinn og innstillinger i `data/calcite/generator.dat` i mappen til dimensjonen. En verden som finnes fra før, får også filen, og de gamle chunkene blir som de er.

Serveren starter ikke hvis pluginen mangler, eller hvis `version` eller trinnene er ulike det som står i filen, fordi nye chunker ikke ville passet med de gamle. Installer versjonen verdenen ble laget med, eller slett filen for å godta den nye. De lagrede innstillingene går foran pluginens. `settings` gir bare innstillinger til en verden som ikke har noen, og en forskjell blir logget.

Endre `version` hver gang samme seed og innstillinger ville gitt andre chunker.

### Arbeid som dekker mange chunker {#work-that-covers-many-chunks}

Chunker genereres i vilkårlig rekkefølge på flere arbeidstråder. Alt som er større enn en chunk, for eksempel elver eller eroderte fjell, må bli likt uansett hvilken chunk som spør først. Regn det ut for et fast område fra seedet og områdets posisjon, og del det med `worldgen_cache_put`. Bufferen er bare der for farten, og rommer 256 MiB per plugin. En verdi kan forsvinne når som helst, så like nøkler må alltid gi like byte. Det første kallet som ikke finner en nøkkel, regner ut verdien, og andre som spør om den, venter i `worldgen_cache_get` til den er lagret eller det kallet er ferdig. Ikke spør om en nøkkel hvis du ikke skal lagre verdien.

Et trinn får 500 ms, og chunken som fyller bufferen, kan trenge mer. Øk `worldgen-budget-ms` for pluginen i [`plugins/capabilities.toml`](capabilities-and-budgets.md). Fem kall som bruker opp tiden i løpet av ett minutt, slår av pluginen som standard, og en verden der generatoren er slått av, lager ingen nye chunker. Et WASM-bygg får dessuten bare 2 millioner instruksjoner per millisekund av budsjettet, og tung kode kan bruke dem opp flere ganger så fort.

`features` kan også lese og endre de åtte chunkene rundt sin egen. Terrenget og hulene der er alltid ferdige, men kanskje ikke deres egne features. I de andre trinnene bruker du bufferen eller regner ut naboens del på nytt.

Modulen [`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) har Perlin-, simplex- og cellestøy, oktaver med rygger og avrundede åser, forvrengning, splines, seeds og hasher, og `Grid`, et kvadrat med høyder som kan deles gjennom bufferen. Resultatene er like på alle plattformer og i WASM.

### Data lagret med en chunk {#data-kept-with-a-chunk}

`keep_with_chunk(ctx, record)` tar vare på en `@save(per: Owner.Chunk)`-post mens chunken genereres, fra og med `terrain`, og `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` leser den i et senere trinn. Når chunken er i verdenen, er den chunkens lagrede post, og `T.of(ctx, chunk)` leser den fra og med hendelsen `chunk_load`. Begge funksjonene ligger i `calcite.kit`.

[Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md) (på engelsk) er en generator for hele Oververdenen som bruker alt dette.

## Arbeiderbuffer {#worker-cache}

Velg `init` (3) med `provider_claim_ops(claim, 9)` ved lasting, eller `init` og `shutdown` (4) med maske `25`. Dette gjelder bare chunkgenerering, ikke spawnposisjon eller strukturoppslag. `init` får rå seed, minste Y, høyde og verdens-ID. Returner opptil 64 KiB med `invocation_output`. Chunktrinn leser dataene etter operasjons-ID-en i `invocation_input`. Hosten holder dataene uforanderlige for registreringen i hver arbeiderkopi.

Bygg de samme dataene fra de samme inndataene. Ikke behold tilstand i native globale variabler eller i WASM-minne. Kallene har verken chunk, trinnets tilfeldighetsgenerator eller serverklokke. En arbeider kan bygge bufferen på nytt etter en pause. `shutdown` får bufferdataene når kopien tas ut av bruk på vanlig måte. Avspilling leser terrenget fra opptaket og kjører ingen av kallene.

## Kall {#calls}

Bare `WorldgenCtx` har disse kallene. Kaller du dem via ABI-et fra et annet virkeområde, får du `wrong_scope`. I et kall for verdensgenerering som ikke er et chunktrinn, for eksempel operasjonen `spawn_position`, gir kallene for chunktrinn `wrong_phase`.

| Kall | Resultat | Regler og feil |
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
| `worldgen_config()` | Generatorens innstillinger i denne verdenen. | `unsupported` for en registrering som ikke er en `@generator`. |
| `worldgen_cache_get(key)`, `worldgen_cache_put(key, value)` | Byte som deles av registreringens arbeidstråder i denne verdenen. En nøkkel er på opptil 64 byte og en verdi på opptil 16 MiB. | `not_found` for en nøkkel som ikke finnes. |
| `worldgen_block_get(pos)`, `worldgen_section_read_at(chunk_x, section_y, chunk_z)` | Tilstanden til en blokk, eller en seksjon. | `out_of_region` utenfor chunken, eller i `features` utenfor de åtte rundt den. |
| `worldgen_block_set(pos, state, flags)` | Ingenting. | Virker bare i `features`. |
| `worldgen_schedule_tick(pos, target, priority)` | Ingenting. Blokken eller væsken ticker når chunken er lastet. | |
| `worldgen_place_vanilla(parts)` | Ingenting. Vanilla plasserer biomenes features, delene av strukturene eller carverne sine over resultatet av trinnet. | `conflict` for en del som allerede har kjørt. `wrong_phase` for carvers utenfor `surface_and_carvers`, og for de andre utenfor `features`. |
| `worldgen_place_feature(id, pos, seed)` | Ingenting. | Virker bare i `features`. `not_found` hvis featuren ikke finnes. |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | Ingenting. | Virker bare i `features`. En mal som mangler, gir en advarsel i loggen. |
| `worldgen_start_structure(structure, any_biome)` | Ingenting. Vanilla legger ut strukturen. | Virker bare i `structure_starts`. |
| `worldgen_data_write(key, value)`, `worldgen_data_read(chunk_x, chunk_z, key)` | Pluginens data lagret med en chunk, opptil 64 KiB hver. | `not_found` når det ikke finnes noen. |

Disse svarer for vanillas egen generator i dimensjonen, hvor som helst i verdenen, uansett hva en plugin har generert der: `worldgen_height_at`, `worldgen_column_read`, `worldgen_biome_at`, `worldgen_climate` og `worldgen_sea_level`.

Det et kall i `features` plasserer, kommer på plass etter at kallet er ferdig, i rekkefølgen det ble bedt om, så samme kall kan ikke lese det tilbake. Å skrive en hel seksjon forkaster blokker som er satt i den tidligere.

Les eller skriv hele trinnet med `worldgen_sections_read()` og `worldgen_sections_write(bytes)`. Bufferen inneholder nøyaktig `height / 16` sammenhengende `ChunkSection`-poster i little-endian med den nederste først. Bruk `ChunkSection.decode_all` og `ChunkSection.encode_all` for å konvertere den. Lesinger får med ventende endringer. En avvist masseskriving erstatter ingen ventende seksjoner.

Endringer i seksjoner, høydekart og entiteter blir bare synlige hvis kallet lykkes.

`world_name` virker også i et kall for verdensgenerering, for verdenen i `StageInfo`.

Se referansen for [verdensgenerering](../../../../../docs/plugins/api/worldgen.md) og [leverandøren `"worldgen"`](../../../../../docs/plugins/api/providers.md).
