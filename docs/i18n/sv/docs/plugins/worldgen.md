---
title: Världsgenerering
description: Generera en dimensions terräng med en världsgenereringsleverantör, en chunksektion i taget.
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

`stages:` väljer vad anspråket täcker, som en mask: `1 << stage` för varje [`WorldgenStage`](api/types.md#worldgenstage), 128 för spawnpositionen och 256 för strukturuppslag. `stages: 36` täcker `terrain` och `features`. Utelämna `replace: true` för att omsluta chunkstegen. Med `stages:` registrerar `@override` med `worldgen_claim` i stället för `provider_claim`. `worldgen_claim` misslyckas med `bad_argument` för en tom mask, en okänd bit eller ett mål som inte är `*` eller ett id med namnrymd, med `conflict` när pluginen redan gör anspråk på ett av stegen för målet, och med `wrong_phase` efter laddningen.

**`complete` (1.132)**. Bara `--render-generator` och `--check-generator` med en enda plugin erbjuder det här steget. Det är inte tillgängligt på servern. Skapar en oberoende chunk från luft med biomer och terrängdetaljer. Calcite beräknar höjdkartor. Verktygen hoppar över den första spawningen av mobbar i vanilla och jämför entiteterna som generatorn ger. `complete` kräver `complete_worldgen`, ersättningsläge, en viss dimension och masken 512 utan andra bitar. Anspråk på andra chunksteg i dimensionen, även med jokertecken, och på terrängdetaljtyper ger `conflict`. Spawnpunkten (128) och struktursökning (256) kan registreras bredvid, var och en med ett eget anspråk.

`@override("worldgen", target: "minecraft:overworld", replace: true, stages: 512)`

På en vanlig server misslyckas anspråket med `unsupported` och pluginen laddas inte, så använd det i en plugin som är gjord för verktygen. Om du vill förhandsgranska pluginen du ger ut registrerar du den för hand som under [När det körs](#when-it-runs): gör anspråk på 512 när `has_feature(FEATURE_COMPLETE_WORLDGEN)` är sant och annars på dina vanliga steg.

Returnera `calcite.complete_chunk.biome_plane(columns)` med 16 registrerade biom-ID:n i ordningen `4 * quart_z + quart_x` för utelämnade luftsektioner. Skrivna sektioner har 64 egna ID:n. Vid fel eller ogiltigt plan förkastas alla ändringar. Ordning och nya försök ska inte påverka resultatet. Skriv aldrig över chunkgränser. Hela chunken har tidsbudgeten för ett steg, 500 ms som standard.

## När den körs {#when-it-runs}

Native bibliotek kan generera terräng, oavsett om du bygger dem själv eller låter servern göra det. Ett färdigbyggt behöver samma sak som alla andra färdigbyggda: med `require-trusted-plugins=true` ska id:t stå i `trusted-plugins`. Servern bygger ett från källkod med `compile-source-plugins=true` och id:t i `trusted-source-plugins`. En WASM-leverantör behöver ingen av de här inställningarna. På Calcite 1.0 och 1.1 kan ett färdigbyggt native bibliotek inte generera terräng. Inspelningar behåller bekräftade terrängresultat; uppspelning läser de resultaten utan att anropa leverantören.

Utan featuren misslyckas `provider_claim` med `unsupported` och pluginen laddas inte. `@override` gör sitt anspråk medan pluginen laddas, oavsett om featuren finns eller inte, så en leverantör som ska vara valfri behöver en egen registrering. Ett sätt är en egen plugin för leverantören. Ett annat behåller en plugin: implementera `Part` för hand, låt dess `part_target` anropa den genererade leverantörens `part_target` bara när `has_feature(FEATURE_WORLDGEN)` är sant, och skicka vidare `part_call` till den.

En omslutning av `initial_mobs` kan behålla eller undertrycka vanillas spawning och lägga till entiteter med `worldgen_add_entity`, men kan inte granska eller skriva om vanillas mobbar. Vanillas spawning körs fortfarande efter ljussättningen; leverantörens entiteter använder de vanliga entitets-id:na och seeds. Uppspelning använder det inspelade spawnbeslutet och entiteterna.

I stegmasken utgör ytregler och utgrävning ett steg, `surface_and_carvers`. Vanilla varvar dem, så de kan inte göras anspråk på separat. En omslutning som bara skickar vidare till vanilla måste lämna chunken oförändrad jämfört med vanilla.

Superplatta världar och felsökningsvärldar kör också de här stegen. Där får en omslutning av `terrain` de platta lagren, eller luft i en felsökningsvärld, och vanillas `surface_and_carvers` ändrar ingenting.

Spawnposition och strukturuppslag går bara att ersätta än så länge. En omslutningsmask som innehåller någon av de åtgärderna returnerar `bad_argument`.

För `structure_starts` returnerar en ersättning en NBT-lista med strukturstarter i sparat format via `invocation_output`. En ogiltig start avvisar hela resultatet med en varning. Vanilla används bara om det uttryckligen begärs. Uppspelning använder den inspelade utdatan utan att anropa leverantören, och starter läses in oförändrade från den sparade världen.

För att ta bort vissa starter före placeringen kan du låta en funktion omsluta bara det här steget med `stages: 1`. Exemplet hämtar starterna från nästa lager med `Prune.call_next` och behåller alla strukturer utom övergivna gruvor. En start beskriver planen för den här chunken. Den bekräftar inte att några block har placerats.

`/locate`, utforskarkartor, enderögon och delfiner ignorerar filtret. De kan peka på starten för en struktur som aldrig genereras.

```calx
import calcite.{AbiError, STATUS_BUDGET_EXCEEDED, WorldgenCtx}
import calcite.attrs.{override, plugin}
import calcite.structure_filter.{StructureFilter}

@plugin(id: "cutstarts", api: "1.98")
pub struct Cutstarts {
    prune: Prune
}

@override("worldgen", target: "minecraft:overworld", stages: 1)
pub fn prune(ctx: WorldgenCtx, op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    let data = try Prune.call_next(ctx, op, input)
    let starts = match StructureFilter.read(stage, data.copy()) {
        ok(value) => value,
        err(e) => {
            if e.code == STATUS_BUDGET_EXCEEDED { return data }
            fail e
        },
    }
    return starts.retain(|start| start.structure != "minecraft:mineshaft")
}
```

`StructureFilter.read` förväntar sig fristående NBT med namnrymd i alla ID:n, den aktuella chunkens koordinater och en lista med minst en del. Varje del ska ha sex heltalskoordinater i rätt ordning i fältet `BB`. Filtret avvisar felaktiga eller dubbla poster, fler än 64 nivåer av nästlade behållare och data som överskrider 2 MiB antingen i kodad form eller enligt serverns storleksberäkning för NBT. Servern kontrollerar fortfarande hänvisningar till register och mallar.

Om den kodade storleken eller den storlek som servern beräknar för NBT överstiger 2 MiB blir svaret från SDK `STATUS_BUDGET_EXCEEDED`. Samma status gäller när fler än 64 behållare är nästlade i varandra. Exemplet hoppar då över filtreringen av hela chunken och returnerar byten från nästa lager oförändrade. Alla starter bevaras och genereringen fortsätter. Andra fel gör fortfarande att anropet till leverantören misslyckas.

Med `len` och `get` kan du läsa strukturens ID, chunkens koordinater, antalet hänvisningar och delarna med deras ID:n och gränser inklusive båda ändpunkterna. `retain` bevarar ordningen och varje byte i de starter du behåller, även okända fält. Behåller du allt får du de ursprungliga byten. Tar du bort allt får du en kodad tom lista. En tom bytebuffert skulle återanvända resultatet från nästa lager.

Anrop körs på flera arbetartrådar samtidigt, så leverantören får inte behålla tillstånd mellan dem. Allt som en chunk behöver kommer från steget, seeden och chunkens egna sektioner. Ett anrop som misslyckas eller kraschar räknas mot pluginens kraschgräns. Dess chunk varken skickas eller sparas, och servern ber om den igen. Det gäller även när en wrapper bortser från ett misslyckat anrop under sig.

När pluginen har stängts av genereras inga nya chunkar i de dimensioner den genererar i förrän servern startas om med en plugin som fungerar. Varken nästa anspråk eller vanilla tar över, eftersom deras chunkar inte skulle passa resten av världen. Chunkar som redan är sparade laddas fortfarande.

Världen sparar vilka plugins som genererar var och en av dess dimensioner, med version och ordning, i `data/calcite/generators.dat` i sin mapp. Servern sparar filen innan den sparar den första chunken och jämför den vid varje start. En plugin som är ny för världen läggs till. Om den skulle ersätta en som redan har genererat en del av världen fortsätter den gamla, oavsett prioritet. En värld där ingen plugin genererar har ingen sådan fil.

Servern startar inte om nya chunkar kanske inte passar ihop med de sparade: när en plugin i filen saknas, genererar mindre än förut, körs i en annan ordning eller har en version som inte fortsätter från den som är sparad där, eller när `plugins/overrides.toml` väljer en annan. Det gäller även omslutningar. Om en plugin öppnar en sådan värld medan servern körs är det bara den världen som förblir stängd.

För att fortsätta med de plugins som är installerade nu lägger du en tom fil med namnet `clear-generators` i världens mapp `data/calcite/` och startar servern. Den rensar listan för alla dimensioner, tar bort filen och behåller den gamla listan bredvid den nya. Det behöver du för att byta till en annan generator, för att ta bort en omslutning och för att starta med en skadad lista som du inte har någon kopia av.

Om en ny version skapar samma chunkar från samma seed anger du i `plugin.toml` vilka versioner den fortsätter från:

```toml
[worldgen]
continues = ">=1.4, <2"
```

Utan det startar inte världar som den gamla versionen genererade med den nya, och `/plugin update` och `/update --plugins` utelämnar den om någon värld i serverns mapp behöver den gamla. Att gå tillbaka till en äldre version räknas också som en ändring: efter `/plugin rollback` måste den äldre versionen ange den nyare, eller så måste listan rensas.

Har pluginen inställningar som ändrar dess chunkar bör du låta världen behålla dem. Erbjud dem vid laddning med `worldgen_config_offer(dimension, config)`, upp till 64 KiB i ett eget format, för varje dimension den genererar i, eller med `*` för dem du inte nämner. Läs dem med `worldgen_config()` i varje anrop för världsgenerering. Världen behåller konfigurationen som pluginen först genererar en dimension med, i samma fil. För alla dimensioner och plugin tillsammans behåller den upp till 8 MiB, och en värld som öppnas medan servern körs förblir stängd om dess konfiguration skulle gå över det.

Om någon ändrar pluginens inställningar senare fortsätter världen med dem den har, så att nya chunkar passar, och loggen säger till vid varje start. Rensas listan som ovan tar den de nya. Servern jämför byten, så erbjud samma byte för samma inställningar. En ny version av pluginen får konfigurationen som den gamla erbjöd, så ange bara en version i `continues` om du kan läsa dess konfiguration.

Ett träd kan växa in i nästa chunk och påverka vad som växer där senare. För att upprepa sådana ändringar i en bestämd ordning kan du använda `calcite.population` (från API 1.46). Erbjud `population_config(x, z, width, depth, origins)` med `worldgen_config_offer`. De fyra första talen anger ett återkommande rutnät av fönster, mätt i chunkar. Ange varje chunk som ska fyllas (en startpunkt) en gång relativt fönstrets lägsta X och Z, även de du behöver i kanten på en chunk runt fönstret.

Hämta fönstret med `for_stage(ctx)` vid varje anrop och anropa `window.run(terrain)` med en ny `Populator` med egen terräng och egen slumptalsgenerator. Den anropar `populate` för varje startpunkt i sparad ordning med absoluta chunkkoordinater. Skriv bara den begärda chunken när allt har lyckats. Bilda fröet av `worldgen_raw_seed()` och fönstrets `x` och `z`, eftersom `worldgen_seed()` varierar mellan chunkar. Med enbart `worldgen_raw_seed()` blir alla fönster likadana. Håll fönstren små eftersom varje begäran fyller hela fönstret på nytt. Spelarnas väg påverkar inte ordningen.

Fönstren delar inga ändringar, så det som korsar ett fönsters kant kan bli avklippt där. För att en startpunkt i kanten ska ge samma sak som i sitt eget fönster bildar du fröet för varje startpunkt av `worldgen_raw_seed()` och dess egna chunkkoordinater, och låter den inte bero på vad andra startpunkter har skrivit.

[Kartor över världar och generatorer](../guide/maps.md) visar hur du ritar det en generator gör utan en server, och hur du kontrollerar att den gör samma chunkar varje gång.

## Brus {#noise}

`calcite.noise` skapar mjuka, slumpmässiga former för kullar, grottor och malmådror. Den här generatorn bygger stenkullar av fyra lager simplexbrus:

```calx
import calcite.{AbiError, WorldgenCtx}
import calcite.attrs.{override, plugin}
import calcite.noise.{Scale, Simplex}

@plugin(id: "hills")
pub struct Hills {
    terrain: Terrain
}

// Vanilla's runtime block-state ID for stone.
const STONE: u32 = 1

// Hills up to 30 blocks above or below Y 64.
@override("worldgen", target: "minecraft:overworld", replace: true)
pub fn terrain(ctx: WorldgenCtx, _op: u32, _input: List<u8>) -> List<u8> ! AbiError {
    let stage = try ctx.worldgen_stage()
    var hills = try Simplex.octaves(try ctx.worldgen_raw_seed(), 4)
    hills.scale = Scale.all(1.0 / 200.0)
    var heights = List<i32>()
    for i in 0..256 {
        let x = f64(stage.chunk_x * 16 + i % 16)
        let z = f64(stage.chunk_z * 16 + i / 16)
        let hill = hills.at2(x, z, frequency: 2.0, amplitude: 0.5, normalized: true)
        heights.push(i32.saturate(64.0 + 30.0 * hill))
    }
    for y in stage.min_y / 16..6 {
        var section = try ctx.worldgen_section_read(y)
        for i in 0usize..4096 {
            if y * 16 + i32.wrap(i / 256) < heights[i % 256] { section.states[i] = STONE }
        }
        try ctx.worldgen_section_write(y, section)
    }
    return []
}
```

Det finns två sorter. Simplexbrus ger tätare och brantare former, Perlinbrus bredare och mjukare. Värdena går från -1 till 1, men Perlinbrus kan gå 0,04 utanför i varje ände. `Simplex.seeded(seed)` och `Perlin.seeded(seed)` är ett enda fält var. `at1` till `at3` läser värdet i en punkt med en till tre koordinater, och simplexbrus har även `at4`.

`octaves` lägger upp till 1024 olika fält ovanpå varandra och ger `bad_argument` för fler. Det första räknas fullt ut. Vart och ett av de följande har `frequency` gånger frekvensen och `amplitude` gånger vikten hos det föregående. `normalized` delar summan med vikterna, så att den håller sig inom området för ett enda fält. Utan det valet kan fyra lager med `amplitude: 0.5` nå 1,875 gånger det området. `scale` multipliceras med koordinaterna, var och en med sitt eget tal. Med 1/200 ligger de största kullarna ungefär 200 block från varandra. Håll de skalade koordinaterna inom två miljarder från 0, även i det sista lagret, för längre ut kan värdena bli enorma.

Samma frö och koordinater ger samma värde i alla chunkar, och serverns slumptal används inte. Utgå från `worldgen_raw_seed()`, eftersom `worldgen_seed()` varierar mellan chunkar och skulle bryta terrängen vid varje chunkkant. Använd ett eget frö för varje form, till exempel `seed.wrapping_add(1)` för grottor. `unseeded()` är ett fast fält som inte behöver något frö. En stapel kan också innehålla samma fält flera gånger, som i `Octaves<Perlin> { layers: [one; 4] }`, eller en egen typ som implementerar `Noise`. Använd [`worldgen_density`](#calls) för bruset i vanillas egen terräng.

## Arbetarcache {#worker-cache}

Välj `init` (3) med `provider_claim_ops(claim, 9)` vid laddningen, eller `init` och `shutdown` (4) med masken `25`. Bara chunkanspråk stöder detta; spawn och lokalisering är oförändrade. `init` får rå seed, minsta Y, höjd och världens id. Returnera upp till 64 KiB med `invocation_output`. Chunksteg läser de bytena efter åtgärdens id i `invocation_input`. Värden håller bytena oföränderliga för det anspråket i varje arbetarkopia.

Bygg samma bytes från samma indata. Behåll inte tillstånd i native globaler eller WASM-minne. Krokarna har ingen chunk, ingen stegslump och ingen serverklocka. En arbetare kan bygga om sin cache efter att ha varit inaktiv, och `shutdown` får bytena när kopian pensioneras normalt. Uppspelning läser inspelad terräng och kör ingen av krokarna.

## Featuretyper {#feature-types}

En `"feature"`-leverantör är en egen featuretyp från pluginen, `Feature` i vanilla. Anspråkets mål är typens id. En `worldgen/feature`-fil i pluginens datapaket, eller i en världs, kan då ha den `type`, med vad pluginen än vill ha i den i övrigt, och placerade features, biomer och `/place feature` använder den som vilken annan som helst.

```calx
@override("feature", target: "slab:pillar", replace: true)
pub fn pillar(ctx: WorldgenCtx, _op: u32, input: List<u8>) -> List<u8> ! AbiError {
    let (x, y, z) = (i32_le(input, 4), i32_le(input, 8), i32_le(input, 12))
    var rows = List<u8>()
    for up in 0..1 + try ctx.worldgen_random_next(2) {
        put_i32_le(mut rows, x)
        put_i32_le(mut rows, y + up)
        put_i32_le(mut rows, z)
        put_u32_le(mut rows, STONE)
    }
    try ctx.worldgen_blocks_write(rows)
    return [1]
}
```

Den kräver behörigheten `providers` och `replace: true`. `provider_claim` misslyckas med `bad_argument` för `*` eller en wrap, `unsupported` för en av vanillas typer och `conflict` för ett andra anspråk på samma typ. En typ som två pluginer gör anspråk på går till den med högst prioritet.

Indata är operationens id, ursprungets X, Y och Z, världens lägsta Y och dess höjd, alla little-endian-tal på 4 byte, sedan featurens fil som JSON. Svara med en byte, 1 där featuren placerade något. `/place feature` säger att det misslyckades där den inte gjorde det.

Anropen är `worldgen_random_next`, `worldgen_height`, `worldgen_blocks_read` och `worldgen_blocks_write`. De fungerar bara i de här anropen: i ett chunksteg misslyckas de med `wrong_phase`, och det gör också chunkstegets anrop här. Slumptalen är de som vanilla skulle ge featuren, så det som placeras efter den beror på hur många den drar. Dra lika många för samma indata. Flera chunkar placerar features samtidigt, var och en på sin egen tråd, så behåll inget tillstånd mellan anrop.

Ett förbyggt native-bibliotek kan också lägga till featuretyper. Servern anropar det från flera trådar samtidigt, så dess kod måste vara redo för det. När ett anrop misslyckas skapas inte dess chunk, precis som i ett chunksteg. Om en plugin med en featuretyp stängs av genereras inga nya chunkar i någon dimension, vare sig biomen där använder typen eller inte.

En uppspelning av en inspelning anropar pluginen igen.

## Anrop {#calls}

Bara en `WorldgenCtx` har dessa. Anropade genom ABI:t från ett annat omfång misslyckas de med `wrong_scope`. I ett världsgenereringsanrop som inte är ett chunksteg, som åtgärden `spawn_position`, misslyckas chunkstegsanropen med `wrong_phase`.

| Anrop | Returnerar | Regler och fel |
| --- | --- | --- |
| `worldgen_stage()` | En `StageInfo`: världens handtag, dimensionstypen, `chunk_x`, `chunk_z`, världens `min_y` och `height`, och `stage`. | |
| `worldgen_seed()` | En `u64`-seed gjord av världens seed, pluginens id, chunken och steget, densamma varje gång chunken genereras. | |
| `worldgen_raw_seed()` | Världens ursprungliga seed (`i64`). Vanilla-dimensioner delar den; dynamiska världar använder seeden som gavs till `world_create`. | |
| `worldgen_config()` | Pluginens konfiguration för världen som genereras: den som världen behåller, eller den från `worldgen_config_offer`. | Tom om det inte finns någon. |
| `worldgen_section_read(section_y)` | En `ChunkSection`: 4096 blocktillstånds-id:n på index `(y * 16 + z) * 16 + x`, 64 biom-id:n och antalet som inte är luft. `section_y` är sektionens index, block-Y delat med 16. | `bad_argument` för en sektion utanför världen. |
| `worldgen_section_write(section_y, section)` | Ingenting. Värden räknar om `non_air`. | `bad_argument` för en sektion utanför världen eller ett okänt tillstånds- eller biom-id. `bad_layout` om `states` eller `biomes` har fel längd eller `reserved` inte är 0. `wrong_phase` i `initial_mobs`. |
| `worldgen_heightmap_write(heightmap, heights)` | Ingenting. | 256 little-endian `i32` första lediga höjder, i ordningen `z * 16 + x`, mellan `min_y` och `min_y + height` inklusive. `bad_argument` för en höjdkarta som inte finns, eller en höjd utanför det intervallet. `bad_layout` om `heights` inte är 1024 byte. `wrong_phase` i `initial_mobs`, `complete`. |
| `worldgen_add_entity(kind, at, nbt)` | Ingenting. | Positionen måste ligga inne i chunken. Extra NBT är tomt eller ett namnlöst compound utan passagerare. Värden sätter typen och positionen. `bad_argument` om en koordinat inte är ändlig eller ligger utanför världens gränser, NBT:n som inte är tom inte är ett compound, eller NBT:n har `Passengers`; `out_of_region` utanför chunken, eller ovanför eller under världen; `bad_handle` för ett handtag som inte är en entitetstyp; `bad_layout` för felaktig NBT. |
| `worldgen_add_block_entity(pos, nbt)` | Ingenting. | Ett namnlöst compound med ett känt blockentitets-`id`. Värden använder den angivna positionen och behåller resultatet bara om den färdiga terrängen har ett matchande block där. `bad_layout` för felaktig NBT; `bad_argument` om NBT:n inte är ett compound, eller `id` saknas, inte är en identifierare eller inte namnger någon blockentitet; `out_of_region` utanför chunken, eller ovanför eller under världen; `wrong_phase` i `initial_mobs`. |
| `worldgen_density(function, x, y, z)` | Densiteten vid ett block. | Slå upp funktionen i `REGISTRY_DENSITY_FUNCTION` med `id_resolve` under steget. Samplingen använder den genererande dimensionens seed och datapaket, utan att förbruka stegets slumpdragningar. `bad_handle` för ett handtag som inte är en post i densitetsfunktionsregistret. `wrong_phase` när steget inte har någon densitetskälla. `bad_argument` om samplingen misslyckas. |

Läs eller skriv hela steget med `worldgen_sections_read()` och `worldgen_sections_write(bytes)`. Bufferten håller exakt `height / 16` på varandra följande `ChunkSection`-poster i little-endian-ordning, nedersta först. Använd `ChunkSection.decode_all` och `ChunkSection.encode_all` för att konvertera den. Läsningar inkluderar väntande skrivningar; en avvisad bulkskrivning ersätter inga väntande sektioner. `bad_layout` om `bytes` inte är `height / 16` poster eller en post har `reserved` som inte är 0; `bad_argument` för ett okänt tillstånds- eller biom-id; `wrong_phase` i `initial_mobs`.

Effekter på sektioner, höjdkartor och entiteter publiceras bara vid framgång.

Där en featuretyp placerar en feature:

| Anrop | Returnerar | Regler och fel |
| --- | --- | --- |
| `worldgen_random_next(bits)` | De nästa `bits` bitarna av featurens slump, `BitRandomSource.next`. | `bad_argument` för ett annat antal bitar än 1 till 32. |
| `worldgen_height(heightmap, x, z)` | Ett över det högsta blocket som höjdkartan räknar i kolumnen, `getHeight`. | `bad_argument` för en höjdkarta som inte finns. `out_of_region` bortom de 3 gånger 3 chunkarna runt den som dekoreras. |
| `worldgen_blocks_read(x0, y0, z0, x1, y1, z1)` | Tillstånden i en låda, en little-endian `u32` var, efter Y, sedan Z, sedan X. Den största `u32` där featuren inte får skriva. | `bad_argument` för en låda som är vänd åt fel håll eller mer än 33 block per sida. |
| `worldgen_blocks_write(blocks)` | Ingenting. Sätter tillstånd som malmer sätts: inga höjdkartor eller grannar ändras, och ingen blockentitet skapas. | En rad per block: X, Y, Z och tillståndet. `bad_layout` om byten inte är ett helt antal rader på 16 byte. `bad_argument` för en rad med ett okänt blocktillstånd. `out_of_region` där featuren inte får skriva. |

`world_name` fungerar också i ett världsgenereringsanrop, för världen i `StageInfo`. Det gör också `block_info` och `block_shape`, från [Hur ett block är](worlds-and-blocks.md#what-a-block-is-like), men inte i `init` eller `shutdown`, där de returnerar `wrong_phase`.

Referens: [worldgen](api/worldgen.md), [leverantörerna `"worldgen"` och `"feature"`](api/providers.md).
