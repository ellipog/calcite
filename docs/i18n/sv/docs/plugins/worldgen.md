---
title: Världsgenerering
description: Generera en dimension med en plugin, från bara terrängen till en hel generator.
---

# Världsgenerering

En `"worldgen"`-leverantör genererar terräng för en dimension. Servern anropar den på sina chunkarbetartrådar, en gång per chunk och steg, och pluginen läser och skriver chunken en sektion på 16x16x16 i taget.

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

Anspråket fungerar som under [Leverantörer](providers.md): det kräver behörigheten `providers` och ett mål som är ett dimensions-id som `minecraft:overworld`, eller `*` för varje dimension. Det kräver också `replace: true`, om det inte omsluter steg. Den högsta prioriteten vinner en dimension, och operatören kan låsa en i `plugins/overrides.toml`. Utan `stages:` täcker anspråket bara steget `terrain`, som fyller blocktillstånden, och kan inte omsluta.

`stages:` väljer vad anspråket täcker, som en mask: `1 << stage` för varje [`WorldgenStage`](api/types.md#worldgenstage), 128 för spawnpositionen, 256 för strukturuppslag, 512 för biomuppslag och 1024 för grundhöjder. `stages: 36` täcker `terrain` och `features`. Utelämna `replace: true` för att omsluta chunkstegen. Med `stages:` registrerar `@override` med `worldgen_claim` i stället för `provider_claim`. `worldgen_claim` misslyckas med `bad_argument` för en tom mask, en okänd bit eller ett mål som inte är `*` eller ett id med namnrymd, med `conflict` när pluginen redan gör anspråk på ett av stegen för målet, och med `wrong_phase` efter laddningen.

## När den körs {#when-it-runs}

Native leverantörer måste byggas från källkod av servern, med `compile-source-plugins=true` och id:t i `trusted-source-plugins`, inte `trusted-plugins`. Ett färdigbyggt native bibliotek kan inte generera terräng. En WASM-leverantör behöver ingen av inställningarna. Inspelningar behåller bekräftade terrängresultat; uppspelning läser de resultaten utan att anropa leverantören.

Utan featuren misslyckas `provider_claim` med `unsupported` och pluginen laddas inte. `@override` gör sitt anspråk medan pluginen laddas, oavsett om featuren finns eller inte, så en leverantör som ska vara valfri behöver en egen registrering. Ett sätt är en egen plugin för leverantören. Ett annat behåller en plugin: implementera `Part` för hand, låt dess `part_target` anropa den genererade leverantörens `part_target` bara när `has_feature(FEATURE_WORLDGEN)` är sant, och skicka vidare `part_call` till den.

En omslutning av `initial_mobs` kan behålla eller undertrycka vanillas spawning och lägga till entiteter med `worldgen_add_entity`, men kan inte granska eller skriva om vanillas mobbar. Vanillas spawning körs fortfarande efter ljussättningen; leverantörens entiteter använder de vanliga entitets-id:na och seeds. Uppspelning använder det inspelade spawnbeslutet och entiteterna.

I stegmasken utgör ytregler och utgrävning ett steg, `surface_and_carvers`, så länge ingen plugin gör anspråk på `carvers`. Annars tillämpar `surface_and_carvers` bara ytreglerna, och `carvers` körs efter det. En omslutning som bara skickar vidare till vanilla måste lämna chunken oförändrad jämfört med vanilla.

Spawnposition, uppslag av strukturer och biom samt grundhöjder går bara att ersätta. En omslutningsmask som innehåller någon av dem returnerar `bad_argument`.

För `structure_starts` returnerar en ersättning en NBT-lista med strukturstarter i sparat format via `invocation_output`. En ogiltig start avvisar hela resultatet med en varning. Vanilla används bara om det uttryckligen begärs. Uppspelning använder den inspelade utdatan utan att anropa leverantören, och starter läses in oförändrade från den sparade världen.

Anrop körs på flera arbetartrådar samtidigt, så leverantören får inte behålla tillstånd mellan dem. Allt som en chunk behöver kommer från steget, seeden och chunkens egna sektioner. Ett anrop som misslyckas eller kraschar räknas mot pluginens kraschgräns, och när den har inaktiverats genererar nästa anspråk eller vanilla senare chunkar.

## En hel generator {#a-whole-generator}

`@generator` gör pluginen till generatorn för en dimension. Vanilla gör inget i stegen den anger. Om ett steg misslyckas genereras chunken inte, och vanilla tar inte över. Den registreras med `worldgen_generator` medan pluginen laddas.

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

`stages` är summan av `1 << stage` för varje steg och de här åtgärderna:

| Bit | Värde | Vad den täcker |
| --- | --- | --- |
| 0 | 1 | `structure_starts` |
| 1 | 2 | `biomes` |
| 2 | 4 | `terrain` |
| 3 | 8 | `surface_and_carvers` |
| 5 | 32 | `features` |
| 6 | 64 | `initial_mobs` |
| 7 | 128 | Spawnpositionen |
| 8 | 256 | `/locate structure` |
| 9 | 512 | `/locate biome` |
| 10 | 1024 | Grundhöjder |
| 11 | 2048 | `carvers` |

Vanilla gör stegen som inte finns med i masken. Om `initial_mobs` misslyckas blir chunken klar utan sina första mobbar. Ett `/locate`-anrop som misslyckas hittar ingenting.

Vanilla anpassar strukturerna den lägger ut till marken. Gör anspråk på grundhöjder när terrängen inte är vanillas, annars hamnar byar på höjden som vanillas egen terräng skulle ha haft. `/place structure`, och `/locate structure` utan anspråk, använder fortfarande vanillas höjder.

### Vad en värld kommer ihåg {#what-a-world-remembers}

Första gången en värld öppnas med en generator sparar den generatorns plugin, `version`, steg och inställningar i `data/calcite/generator.dat` i dimensionens mapp. En värld som redan finns får också filen, och dess gamla chunkar förblir som de är.

Servern startar inte om pluginen saknas eller om dess `version` eller steg skiljer sig från filen, eftersom nya chunkar inte skulle passa ihop med de gamla. Installera versionen som världen gjordes med, eller ta bort filen för att godta den nya. De sparade inställningarna går före pluginens. `settings` ger bara inställningar till en värld som saknar dem, och en skillnad loggas.

Ändra `version` varje gång samma seed och inställningar skulle ge andra chunkar.

### Arbete som täcker många chunkar {#work-that-covers-many-chunks}

Chunkar genereras i valfri ordning på flera arbetstrådar. Allt som är större än en chunk, som floder eller eroderade berg, måste bli likadant oavsett vilken chunk som frågar först. Räkna ut det för ett fast område från seeden och områdets position, och dela det med `worldgen_cache_put`. Cachen finns bara för hastigheten och rymmer 256 MiB per plugin. Ett värde kan försvinna när som helst, så lika nycklar måste alltid ge lika byte. Det första anropet som inte hittar en nyckel räknar ut värdet, och andra som frågar efter den väntar i `worldgen_cache_get` tills det har sparats eller det anropet är klart. Fråga inte efter en nyckel om du inte tänker spara värdet.

Ett steg får 500 ms, och chunken som fyller cachen kan behöva mer. Höj `worldgen-budget-ms` för pluginen i [`plugins/capabilities.toml`](capabilities-and-budgets.md): som standard stänger fem anrop som får slut på tid inom en minut av pluginen, och en värld vars generator är avstängd skapar inga nya chunkar. Ett WASM-bygge får dessutom bara 2 miljoner instruktioner per millisekund av budgeten, och tung kod kan göra slut på dem flera gånger snabbare.

`features` kan också läsa och ändra de åtta chunkarna runt sin egen. Terrängen och grottorna där är alltid klara, men kanske inte deras egna features. I de andra stegen använder du cachen eller räknar ut grannens del igen.

Modulen [`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) har Perlin-, simplex- och cellbrus, oktaver med åsar och rundade kullar, förvrängning, splines, seeds och hashar samt `Grid`, en kvadrat med höjder som kan delas genom cachen. Resultaten är desamma på alla plattformar och i WASM.

### Data som sparas med en chunk {#data-kept-with-a-chunk}

`keep_with_chunk(ctx, record)` sparar en `@save(per: Owner.Chunk)`-post medan chunken genereras, från och med `terrain`, och `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` läser den i ett senare steg. När chunken är i världen är den chunkens sparade post, och `T.of(ctx, chunk)` läser den från och med händelsen `chunk_load`. Båda funktionerna finns i `calcite.kit`.

[Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md) (på engelska) är en generator för hela Övervärlden som använder allt det här.

## Arbetarcache {#worker-cache}

Välj `init` (3) med `provider_claim_ops(claim, 9)` vid laddningen, eller `init` och `shutdown` (4) med masken `25`. Bara chunkanspråk stöder detta; spawn och lokalisering är oförändrade. `init` får rå seed, minsta Y, höjd och världens id. Returnera upp till 64 KiB med `invocation_output`. Chunksteg läser de bytena efter åtgärdens id i `invocation_input`. Värden håller bytena oföränderliga för det anspråket i varje arbetarkopia.

Bygg samma bytes från samma indata. Behåll inte tillstånd i native globaler eller WASM-minne. Krokarna har ingen chunk, ingen stegslump och ingen serverklocka. En arbetare kan bygga om sin cache efter att ha varit inaktiv, och `shutdown` får bytena när kopian pensioneras normalt. Uppspelning läser inspelad terräng och kör ingen av krokarna.

## Anrop {#calls}

Bara en `WorldgenCtx` har dessa. Anropade genom ABI:t från ett annat omfång misslyckas de med `wrong_scope`. I ett världsgenereringsanrop som inte är ett chunksteg, som åtgärden `spawn_position`, misslyckas chunkstegsanropen med `wrong_phase`.

| Anrop | Returnerar | Regler och fel |
| --- | --- | --- |
| `worldgen_stage()` | En `StageInfo`: världens handtag, dimensionstypen, `chunk_x`, `chunk_z`, världens `min_y` och `height`, och `stage`. | |
| `worldgen_seed()` | En `u64`-seed gjord av världens seed, pluginens id, chunken och steget, densamma varje gång chunken genereras. | |
| `worldgen_raw_seed()` | Världens ursprungliga seed (`i64`). Vanilla-dimensioner delar den; dynamiska världar använder seeden som gavs till `world_create`. | |
| `worldgen_section_read(section_y)` | En `ChunkSection`: 4096 blocktillstånds-id:n på index `(y * 16 + z) * 16 + x`, 64 biom-id:n och antalet som inte är luft. `section_y` är sektionens index, block-Y delat med 16. | `bad_argument` för en sektion utanför världen. |
| `worldgen_section_write(section_y, section)` | Ingenting. Värden räknar om `non_air`. | `bad_argument` för en sektion utanför världen eller ett okänt tillstånds- eller biom-id. `bad_layout` om `states` eller `biomes` har fel längd eller `reserved` inte är 0. |
| `worldgen_heightmap_write(heightmap, heights)` | Ingenting. | 256 little-endian `i32` första lediga höjder, i ordningen `z * 16 + x`, mellan `min_y` och `min_y + height` inklusive. |
| `worldgen_add_entity(kind, at, nbt)` | Ingenting. | Positionen måste ligga inne i chunken. Extra NBT är tomt eller ett namnlöst compound utan passagerare. Värden sätter typen och positionen. |
| `worldgen_add_block_entity(pos, nbt)` | Ingenting. | Ett namnlöst compound med ett känt blockentitets-`id`. Värden använder den angivna positionen och behåller resultatet bara om den färdiga terrängen har ett matchande block där. |
| `worldgen_density(function, x, y, z)` | Densiteten vid ett block. | Slå upp funktionen i `REGISTRY_DENSITY_FUNCTION` med `id_resolve` under steget. Samplingen använder den genererande dimensionens seed och datapaket, utan att förbruka stegets slumpdragningar. |
| `worldgen_config()` | Generatorns inställningar i den här världen. | `unsupported` för ett anspråk som inte är en `@generator`. |
| `worldgen_cache_get(key)`, `worldgen_cache_put(key, value)` | Byte som delas av anspråkets arbetstrådar i den här världen. En nyckel är upp till 64 byte och ett värde upp till 16 MiB. | `not_found` för en nyckel som inte finns. |
| `worldgen_block_get(pos)`, `worldgen_section_read_at(chunk_x, section_y, chunk_z)` | Ett blocks tillstånd, eller en sektion. | `out_of_region` utanför chunken, eller i `features` utanför de åtta runt den. |
| `worldgen_block_set(pos, state, flags)` | Ingenting. | Fungerar bara i `features`. |
| `worldgen_schedule_tick(pos, target, priority)` | Ingenting. Blocket eller vätskan tickar när chunken är laddad. | |
| `worldgen_place_vanilla(parts)` | Ingenting. Vanilla placerar biomens features, strukturernas delar eller sina carvers ovanpå stegets resultat. | `conflict` för en del som redan har körts. `wrong_phase` för carvers utanför `surface_and_carvers`, och för de andra utanför `features`. |
| `worldgen_place_feature(id, pos, seed)` | Ingenting. | Fungerar bara i `features`. `not_found` om featuren inte finns. |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | Ingenting. | Fungerar bara i `features`. En mall som saknas ger en varning i loggen. |
| `worldgen_start_structure(structure, any_biome)` | Ingenting. Vanilla lägger ut strukturen. | Fungerar bara i `structure_starts`. |
| `worldgen_data_write(key, value)`, `worldgen_data_read(chunk_x, chunk_z, key)` | Pluginens data som sparats med en chunk, upp till 64 KiB var. | `not_found` när det inte finns några. |

De här svarar för vanillas egen generator i dimensionen, var som helst i världen, oavsett vad en plugin har genererat där: `worldgen_height_at`, `worldgen_column_read`, `worldgen_biome_at`, `worldgen_climate` och `worldgen_sea_level`.

Det som ett anrop i `features` placerar kommer på plats efter att anropet är klart, i den ordning det begärdes, så samma anrop kan inte läsa tillbaka det. Att skriva en hel sektion kastar block som har satts i den tidigare.

Läs eller skriv hela steget med `worldgen_sections_read()` och `worldgen_sections_write(bytes)`. Bufferten håller exakt `height / 16` på varandra följande `ChunkSection`-poster i little-endian-ordning, nedersta först. Använd `ChunkSection.decode_all` och `ChunkSection.encode_all` för att konvertera den. Läsningar inkluderar väntande skrivningar; en avvisad bulkskrivning ersätter inga väntande sektioner.

Effekter på sektioner, höjdkartor och entiteter publiceras bara vid framgång.

`world_name` fungerar också i ett världsgenereringsanrop, för världen i `StageInfo`.

Referens: [worldgen](api/worldgen.md), [leverantören `"worldgen"`](api/providers.md).
