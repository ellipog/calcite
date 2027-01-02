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

Med `stages:` velger du hva registreringen dekker. Verdien er en maske med `1 << stage` for hvert [`WorldgenStage`](api/types.md#worldgenstage), 128 for spawnposisjonen, 256 for strukturoppslag, 4096 for biomoppslag og 1024 for grunnhøyder. `stages: 36` dekker `terrain` og `features`. Utelat `replace: true` for å legge et lag rundt chunktrinnene. Med `stages:` registrerer `@override` med `worldgen_claim` i stedet for `provider_claim`. `worldgen_claim` gir `bad_argument` for en tom maske, en ukjent bit eller et mål som verken er `*` eller en ID med navnerom, `conflict` når pluginen allerede har registrert ett av trinnene for målet, og `wrong_phase` etter innlasting.

**`complete` (1.132)**. Bare `--render-generator` og `--check-generator` med én plugin tilbyr dette steget. Det er ikke tilgjengelig på serveren. Lager en uavhengig chunk fra luft, med biomer og terrengdetaljer. Calcite beregner høydekart. Verktøyene hopper over den første spawningen i vanilla og sammenligner entitetene fra generatoren. `complete` krever `complete_worldgen`, erstatningsmodus, en bestemt dimensjon og masken 512 uten andre biter. Krav på andre chunktrinn i dimensjonen, også med jokertegn, og på terrengdetaljtyper gir `conflict`. Spawnpunktet (128) og strukturoppslag (256) kan registreres ved siden av, hvert med sitt eget krav.

`@override("worldgen", target: "minecraft:overworld", replace: true, stages: 512)`

På en vanlig server feiler dette kravet med `unsupported`, og pluginen lastes ikke. Bruk det derfor i en plugin laget for verktøyene. Vil du forhåndsvise pluginen du gir ut, registrerer du den for hånd som under [Når den kjører](#when-it-runs): krev 512 når `has_feature(FEATURE_COMPLETE_WORLDGEN)` er sann, og ellers de vanlige trinnene dine.

Returner `calcite.complete_chunk.biome_plane(columns)` med 16 registrerte biom-ID-er i rekkefølgen `4 * quart_z + quart_x` for utelatte luftseksjoner. Skrevne seksjoner har 64 egne ID-er. Ved feil eller ugyldig plan forkastes alle endringer. Rekkefølge og nye forsøk skal ikke påvirke resultatet. Skriv aldri over chunkgrenser. Hele chunken har tidsbudsjettet til ett trinn, som standard 500 ms.

## Når leverandøren kjører {#when-it-runs}

Native biblioteker kan generere terreng, enten du bygger dem selv eller serveren gjør det. Et ferdigbygd bibliotek trenger det samme som alle andre ferdigbygde: med `require-trusted-plugins=true` må ID-en stå i `trusted-plugins`. Serveren bygger et fra kildekode med `compile-source-plugins=true` og ID-en i `trusted-source-plugins`. En WASM-leverandør trenger ingen av disse innstillingene. På Calcite 1.0 og 1.1 kan ikke et ferdigbygd native bibliotek generere terreng. Opptak lagrer terrengresultatene som ble tatt i bruk. Ved avspilling leses disse uten å kalle leverandøren.

Hvis funksjonen mangler, gir `provider_claim` feilen `unsupported` og pluginen lastes ikke inn. `@override` registrerer leverandøren ved innlasting uansett om funksjonen finnes, så en valgfri leverandør må ha egen registrering. Du kan legge leverandøren i en egen plugin eller beholde alt i én plugin. Implementer i så fall `Part` selv, la `part_target` kalle den genererte leverandørens `part_target` bare når `has_feature(FEATURE_WORLDGEN)` er sann, og videresend `part_call` til den.

Et lag rundt `initial_mobs` kan beholde eller undertrykke spawning i vanilla og legge til entiteter med `worldgen_add_entity`, men kan ikke undersøke eller endre mobs fra vanilla. Spawning i vanilla skjer fortsatt etter lysberegningen. Entiteter fra leverandøren får vanlige entitets-ID-er og seed-verdier. Ved avspilling brukes avgjørelsen om spawning og entitetene fra opptaket.

I trinnmasken utgjør overflateregler og carvers ett trinn, `surface_and_carvers`, så lenge ingen plugin registrerer `carvers`. Ellers bruker `surface_and_carvers` bare overflatereglene, og `carvers` kjører etterpå. Et lag som bare videresender til vanilla, må la chunken være som i vanilla.

Superflate verdener og feilsøkingsverdener kjører også disse trinnene. Der får et lag rundt `terrain` de flate lagene, eller luft i en feilsøkingsverden, og vanillas `surface_and_carvers` endrer ingenting.

Spawnposisjon, oppslag av strukturer og biomer og grunnhøyder kan bare erstattes. En maske som legger et lag rundt en av dem, gir `bad_argument`.

For `structure_starts` returnerer en erstatning en NBT-liste med strukturstarter i lagringsformat via `invocation_output`. Er én start ugyldig, avvises hele resultatet med en advarsel. Vanilla brukes bare på uttrykkelig forespørsel. Avspilling bruker resultatet fra opptaket uten å kalle leverandøren. Når verdenen lastes inn igjen, leses startene uendret.

For å fjerne utvalgte starter før plassering kan du legge en funksjon rundt bare dette trinnet med `stages: 1`. Eksemplet ber neste lag om startene med `Prune.call_next` og beholder alle strukturer unntatt gruveganger. En start beskriver planen for denne chunken. Den bekrefter ikke at noen blokker er plassert.

`/locate`, utforskerkart, enderøyne og delfiner ignorerer dette filteret. De kan peke på en strukturstart som aldri blir generert.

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

`StructureFilter.read` forventer frittstående NBT med ID-er som har navnerom, koordinatene til gjeldende chunk og en liste med minst én del. Hver del må ha seks heltallskoordinater i riktig rekkefølge i `BB`-tabellen. Filteret avviser feilformede og dupliserte oppføringer, mer enn 64 nivåer av nøstede beholdere og data som overstiger 2 MiB enten i kodet form eller etter serverens størrelsesberegning for NBT. Serveren kontrollerer fortsatt referanser til registre og maler.

Hvis den kodede størrelsen eller størrelsen serveren beregner for NBT, overstiger 2 MiB, returnerer SDK-et `STATUS_BUDGET_EXCEEDED`. Samme status gjelder når flere enn 64 beholdere er nøstet i hverandre. Eksempelet hopper da over filtreringen av hele chunken og returnerer bytene fra neste lag uendret. Alle startene beholdes, og genereringen fortsetter. Andre feil gjør fortsatt at kallet til leverandøren mislykkes.

Med `len` og `get` kan du lese strukturens ID, chunkkoordinatene, antall referanser og delene med ID-er og grenser som inkluderer begge endepunkter. `retain` beholder rekkefølgen og hver eneste byte i startene du beholder, også ukjente felt. Beholder du alt, får du de opprinnelige bytene. Fjerner du alt, får du en kodet tom liste. En tom bytebuffer ville ha brukt resultatet fra neste lag på nytt.

Flere arbeidstråder kjører kall samtidig, så leverandøren må ikke beholde tilstand mellom kall. Alt en chunk trenger, kommer fra trinnet, seedet og chunkens egne seksjoner. Mislykkede kall og kjørefeil teller mot pluginens feilgrense. Chunken blir verken sendt eller lagret, og serveren ber om den på nytt. Det gjelder også når en wrapper ser bort fra et mislykket kall under seg.

Slås pluginen av, genereres det ingen nye chunker i dimensjonene den genererer i, før serveren startes på nytt med en plugin som virker. Verken neste registrerte leverandør eller vanilla tar over, for chunkene deres ville ikke passet med resten av verdenen. Chunker som alt er lagret, lastes fortsatt.

Verdenen tar vare på hvilke plugins som genererer hver av dimensjonene, med versjon og rekkefølge, i `data/calcite/generators.dat` i mappen sin. Serveren lagrer filen før den lagrer den første chunken, og sammenligner den ved hver start. En plugin som er ny for verdenen, blir lagt til. Hvis den ville erstattet en som alt har generert en del av verdenen, fortsetter den gamle, uansett prioritet. En verden der ingen plugin genererer, har ingen slik fil.

Serveren starter ikke hvis nye chunker kanskje ikke passer med de lagrede: når en plugin i filen er borte, genererer mindre enn før, kjører i en annen rekkefølge eller har en versjon som ikke fortsetter fra den som er lagret der, eller når `plugins/overrides.toml` velger en annen. Det gjelder også lag som pakker inn andre. Åpner en plugin en slik verden mens serveren kjører, er det bare den verdenen som forblir lukket.

For å fortsette med pluginene som er installert nå, legger du en tom fil med navnet `clear-generators` i verdenens `data/calcite/`-mappe og starter serveren. Den tømmer listen for alle dimensjonene, fjerner filen og tar vare på den gamle listen ved siden av den nye. Det trenger du for å bytte til en annen generator, for å fjerne et slikt lag og for å starte med en skadet liste du ikke har kopi av.

Hvis en ny versjon lager de samme chunkene fra den samme seeden, oppgir du i `plugin.toml` hvilke versjoner den fortsetter fra:

```toml
[worldgen]
continues = ">=1.4, <2"
```

Uten det starter ikke verdener den gamle versjonen genererte, med den nye, og `/plugin update` og `/update --plugins` utelater den hvis en verden i serverens mappe trenger den gamle. Å gå tilbake til en eldre versjon regnes også som en endring: Etter `/plugin rollback` må den eldre versjonen oppgi den nyere, eller så må listen tømmes.

Har pluginen innstillinger som endrer chunkene, bør du la verdenen beholde dem. Tilby dem ved innlasting med `worldgen_config_offer(dimension, config)`, opptil 64 KiB i ditt eget format, for hver dimensjon den genererer i, eller med `*` for dem du ikke navngir. Les dem med `worldgen_config()` i hvert kall for verdensgenerering. Verdenen beholder konfigurasjonen pluginen først genererer en dimensjon med, i den samme filen. For alle dimensjoner og pluginer til sammen beholder den opptil 8 MiB, og en verden som åpnes mens serveren kjører, forblir lukket hvis konfigurasjonen ville gått over det.

Hvis noen endrer pluginens innstillinger senere, fortsetter verdenen med dem den har, så nye chunker passer, og loggen sier fra ved hver oppstart. Tømmes listen som beskrevet over, tar den i bruk de nye. Serveren sammenligner bytene, så tilby de samme bytene for de samme innstillingene. En ny versjon av pluginen får konfigurasjonen den gamle tilbød, så oppgi bare en versjon i `continues` hvis du kan lese konfigurasjonen dens.

Et tre kan vokse inn i neste chunk og påvirke hva som vokser der senere. For å gjenta slike endringer i en fast rekkefølge kan du bruke `calcite.population` (fra API 1.46). Tilby `population_config(x, z, width, depth, origins)` med `worldgen_config_offer`. De fire første tallene angir et gjentatt rutenett av vinduer, målt i chunker. Oppgi hver chunk som skal fylles (et startpunkt), én gang relativt til vinduets laveste X og Z, også de du trenger i kanten på én chunk rundt vinduet.

Hent vinduet med `for_stage(ctx)` ved hvert kall og kall `window.run(terrain)` med en ny `Populator` med eget terreng og egen slumptallsgenerator. Den kaller `populate` for hvert startpunkt i lagret rekkefølge med absolutte chunkkoordinater. Skriv bare den forespurte chunken når alt har lyktes. Lag frøet av `worldgen_raw_seed()` og vinduets `x` og `z`, siden `worldgen_seed()` varierer fra chunk til chunk. Med bare `worldgen_raw_seed()` blir alle vinduene like. Hold vinduene små siden hver forespørsel fyller hele vinduet på nytt. Spillernes rute påvirker ikke rekkefølgen.

Vinduene deler ingen endringer, så det som krysser kanten av et vindu, kan bli kuttet der. For at et startpunkt i kanten skal gi det samme som i sitt eget vindu, lager du frøet for hvert startpunkt av `worldgen_raw_seed()` og dets egne chunkkoordinater, og lar det ikke avhenge av hva andre startpunkter har skrevet.

[Kart over verdener og generatorer](../guide/maps.md) viser hvordan du tegner det en generator lager uten en server, og hvordan du sjekker at den lager de samme chunkene hver gang.

## En hel generator {#a-whole-generator}

`@generator` gjør pluginen til generatoren for en dimensjon. Vanilla lager ingenting i trinnene den nevner. Hvis et trinn mislykkes, blir chunken ikke generert, og vanilla tar ikke over. Registreringen skjer med `worldgen_generator` mens pluginen lastes.

```calx
import calcite.{AbiError, BlockPos, GlobalCtx, PROVIDER_WORLDGEN_OP_STAGE, VANILLA_PART_FEATURES, WORLDGEN_STAGE_FEATURES, WORLDGEN_STAGE_TERRAIN, WorldgenCtx}
import calcite.attrs.{generator, plugin}
import calcite.kit.{Part}

@plugin(id: "plateau", api: "1.190")
pub struct Plateau {
    generator: Generate
    offer: Offer
}

const STONE: u32 = 1

// The height of the land, for new worlds to keep.
pub struct Offer {}

impl Part for Offer {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        _ = try ctx.worldgen_config_offer("minecraft:overworld", [80])
    }
}

// Structure starts, terrain, surface and carvers, features, and the spawn position: 1 + 4 + 8 + 32 + 128.
@generator(target: "minecraft:overworld", stages: 173)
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

`Offer` gir høyden til nye verdener, og hver verden [beholder sin egen](#when-it-runs).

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
| 10 | 1024 | Grunnhøyder |
| 11 | 2048 | `carvers` |
| 12 | 4096 | `/locate biome` |

Vanilla lager trinnene som ikke er med i masken. Et `/locate`-kall som mislykkes, finner ingenting.

Vanilla tilpasser strukturene den legger ut til bakken. Registrer grunnhøyder når terrenget ikke er fra vanilla, ellers havner landsbyer på høyden vanillas eget terreng ville hatt. `/place structure`, og `/locate structure` uten registrering, bruker fortsatt høydene fra vanilla.

### Arbeid som dekker mange chunker {#work-that-covers-many-chunks}

Chunker genereres i vilkårlig rekkefølge på flere arbeidstråder. Alt som er større enn en chunk, for eksempel elver eller eroderte fjell, må bli likt uansett hvilken chunk som spør først. Regn det ut for et fast område fra seedet og områdets posisjon, og del det med `worldgen_cache_put`. Bufferen er bare der for farten, og rommer 256 MiB per plugin. En verdi kan forsvinne når som helst, så like nøkler må alltid gi like byte. Det første kallet som ikke finner en nøkkel, regner ut verdien, og andre som spør om den, venter i `worldgen_cache_get` til den er lagret eller det kallet er ferdig. Ikke spør om en nøkkel hvis du ikke skal lagre verdien.

Et trinn får 500 ms, og chunken som fyller bufferen, kan trenge mer. Øk `worldgen-budget-ms` for pluginen i [`plugins/capabilities.toml`](capabilities-and-budgets.md). Fem kall som bruker opp tiden i løpet av ett minutt, slår av pluginen som standard, og en verden der generatoren er slått av, lager ingen nye chunker. Et WASM-bygg får dessuten bare 2 millioner instruksjoner per millisekund av budsjettet, og tung kode kan bruke dem opp flere ganger så fort.

`features` kan også lese og endre de åtte chunkene rundt sin egen. Terrenget og hulene der er alltid ferdige, men kanskje ikke deres egne features. I de andre trinnene bruker du bufferen eller regner ut naboens del på nytt.

Modulen [`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) har Perlin-, simplex- og cellestøy, oktaver med rygger og avrundede åser, forvrengning, splines, seeds og hasher, og `Grid`, et kvadrat med høyder som kan deles gjennom bufferen. Resultatene er like på alle plattformer og i WASM.

### Data lagret med en chunk {#data-kept-with-a-chunk}

`keep_with_chunk(ctx, record)` tar vare på en `@save(per: Owner.Chunk)`-post mens chunken genereres, fra og med `terrain`, og `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` leser den i et senere trinn. Når chunken er i verdenen, er den chunkens lagrede post, og `T.of(ctx, chunk)` leser den fra og med hendelsen `chunk_load`. Begge funksjonene ligger i `calcite.kit`.

[Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md) (på engelsk) er en generator for hele Oververdenen som bruker alt dette.

## I pluginen som kjører {#in-the-running-plugin}

En leverandør kjører i kopier av pluginen, som ikke vet noe om det pluginen har i minnet. Når generatoren er et objekt i pluginen som kjører, som i en som er konvertert fra Java, åpner pluginen verdenen sin med [`world_open`](worlds-and-blocks.md) og oppgir stegene den lager selv i `made`. Da venter chunk-arbeiderne på pluginen.

| Kall | Returnerer | Regler og feil |
| --- | --- | --- |
| `terrain_next()` | Den neste chunken som venter, som en NBT-compound: `id`, navnet på verdenen i `name`, `x`, `z`, `stage`, `min_y`, `height`, biomene den har så langt i `biomes` og, når vanilla har laget noe av den, blokkene i `blocks`. | `not_found` når ingen venter. |
| `terrain_make(id, blocks, biomes, again)` | Ingenting. | Blokker og biomer kommer seksjon for seksjon i formen som står i [referansen](api/world.md), eller er tomme for å bli som de er. Uten `again` blir ikke pluginen spurt om dette steget for de andre chunkene i verdenen. `bad_argument` for blokker eller biomer som ikke passer i verdenen, og da venter chunken fortsatt. |

`"terrain_wanted"` sier at chunker venter. Hendelsen kjører på serverens tråd og holder ticken oppe, så lag noen få og returner: Serveren spør igjen med en gang så lenge flere venter. `without` oppgir det vanilla lar være å lage: 1 for støyen, 2 for overflaten, 4 for huler, 8 for features og det strukturer bygges av, og 16 for mobbene en chunk kommer med.

`chunk_load` kan ikke vente på en chunk som venter på den samme pluginen, og gir 0. Lag det som venter, og last den inn på nytt. Det å lage den teller også som venting, uten at det teller mot pluginens budsjetter, men én chunk kan ikke ta lengre tid enn et kall får. En tick venter 15 sekunder til sammen. Før serverens første tick gjelder ikke den grensen.

Bare WASM-plugins kan gjøre dette, og native plugins får `unsupported`. Verken `made` eller `without` lagres, så oppgi dem hver gang verdenen åpnes.

## Arbeiderbuffer {#worker-cache}

Velg `init` (3) med `provider_claim_ops(claim, 9)` ved lasting, eller `init` og `shutdown` (4) med maske `25`. Dette gjelder bare chunkgenerering, ikke spawnposisjon eller strukturoppslag. `init` får rå seed, minste Y, høyde og verdens-ID. Returner opptil 64 KiB med `invocation_output`. Chunktrinn leser dataene etter operasjons-ID-en i `invocation_input`. Hosten holder dataene uforanderlige for registreringen i hver arbeiderkopi.

Bygg de samme dataene fra de samme inndataene. Ikke behold tilstand i native globale variabler eller i WASM-minne. Kallene har verken chunk, trinnets tilfeldighetsgenerator eller serverklokke. En arbeider kan bygge bufferen på nytt etter en pause. `shutdown` får bufferdataene når kopien tas ut av bruk på vanlig måte. Avspilling leser terrenget fra opptaket og kjører ingen av kallene.

## Feature-typer {#feature-types}

En `"feature"`-leverandør er en egen feature-type fra pluginen, `Feature` i vanilla. Målet for kravet er ID-en til typen. En `worldgen/feature`-fil i datapacken til pluginen eller en verden kan da ha denne `type`, med alt annet pluginen vil ha i den. Plasserte features, biomer og `/place feature` bruker den som en hvilken som helst annen.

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

Den krever rettigheten `providers` og `replace: true`. `provider_claim` gir `bad_argument` for `*` eller en wrapper, `unsupported` for en av typene i vanilla og `conflict` for et krav nummer to på samme type. En type som to plugins krever, går til den med høyest prioritet.

Inndataene er operasjons-ID-en, X, Y og Z for utgangspunktet, verdenens laveste Y og høyden, alle som 4-byte tall i little-endian, og deretter filen til featuren som JSON. Svar med én byte, 1 hvis featuren plasserte noe. `/place feature` melder at det mislyktes hvis den ikke gjorde det.

Kallene er `worldgen_random_next`, `worldgen_height`, `worldgen_blocks_read` og `worldgen_blocks_write`. De virker bare i disse kallene: i et chunk-trinn gir de `wrong_phase`, og det gjør også chunk-trinnets kall her. Tilfeldighetstallene er de vanilla ville gitt featuren, så det som plasseres etter den, avhenger av hvor mange den trekker. Trekk like mange for samme inndata. Flere chunker plasserer features samtidig, hver på sin egen tråd, så ikke behold tilstand mellom kall.

Et ferdigbygd native-bibliotek kan også legge til feature-typer. Serveren kaller det fra flere tråder samtidig, så koden må tåle det. Når et kall mislykkes, blir chunken ikke laget, akkurat som i et chunk-trinn. Slås en plugin med en feature-type av, genereres det ingen nye chunker i noen dimensjon, enten biomene der bruker typen eller ikke.

Avspilling av et opptak kaller pluginen på nytt.

## Kall {#calls}

Bare `WorldgenCtx` har disse kallene. Kaller du dem via ABI-et fra et annet virkeområde, får du `wrong_scope`. I et kall for verdensgenerering som ikke er et chunktrinn, for eksempel operasjonen `spawn_position`, gir kallene for chunktrinn `wrong_phase`.

| Kall | Resultat | Regler og feil |
| --- | --- | --- |
| `worldgen_stage()` | En `StageInfo` med handlet til verdenen, dimensjonstypen, `chunk_x`, `chunk_z`, verdensverdiene `min_y` og `height` samt `stage`. | |
| `worldgen_seed()` | Et `u64`-seed basert på verdensseedet, pluginens ID, chunken og trinnet. Det er likt hver gang chunken genereres. | |
| `worldgen_raw_seed()` | Det opprinnelige verdensseedet (`i64`). Vanilla-dimensjoner deler det. Dynamiske verdener bruker seedet som ble gitt til `world_create`. | |
| `worldgen_config()` | Pluginens konfigurasjon for verdenen som genereres: den verdenen beholder, eller den fra `worldgen_config_offer`. | Tom hvis det ikke finnes noen. |
| `worldgen_section_read(section_y)` | En `ChunkSection` med 4 096 blokktilstands-ID-er på indeks `(y * 16 + z) * 16 + x`, 64 biom-ID-er og antall blokker som ikke er luft. `section_y` er seksjonsindeksen, altså blokkens Y-koordinat delt på 16. | `bad_argument` for en seksjon utenfor verdenen. |
| `worldgen_section_write(section_y, section)` | Ingenting. Hosten teller `non_air` på nytt. | `bad_argument` for en seksjon utenfor verdenen eller en ukjent tilstands- eller biom-ID. `bad_layout` hvis `states` eller `biomes` har feil lengde eller `reserved` ikke er 0. `wrong_phase` i `initial_mobs`. |
| `worldgen_heightmap_write(heightmap, heights)` | Ingenting. | 256 `i32`-verdier i little-endian for første ledige høyde i rekkefølgen `z * 16 + x`, fra og med `min_y` til og med `min_y + height`. `bad_argument` for et høydekart som ikke finnes, eller en høyde utenfor dette området. `bad_layout` hvis `heights` ikke er 1024 byte. `wrong_phase` i `initial_mobs`, `complete`. |
| `worldgen_add_entity(kind, at, nbt)` | Ingenting. | Posisjonen må være i chunken. Ekstra NBT må være tom eller én navnløs compound uten passasjerer. Hosten setter type og posisjon. `bad_argument` hvis en koordinat ikke er endelig eller er utenfor verdenens grenser, NBT-en som ikke er tom ikke er én compound, eller NBT-en har `Passengers`; `out_of_region` utenfor chunken, eller over eller under verdenen; `bad_handle` for et handle som ikke er en entitetstype; `bad_layout` ved ugyldig NBT. I `features` kan en registrering med `worldgen_generator` også bruke de åtte chunkene rundt. I `structure_starts` og `biomes` får den `wrong_phase`. |
| `worldgen_add_block_entity(pos, nbt)` | Ingenting. | Én navnløs compound med en kjent `id` for blokkentiteten. Hosten bruker den oppgitte posisjonen og beholder bare resultatet hvis det ferdige terrenget har en passende blokk der. `bad_layout` ved ugyldig NBT; `bad_argument` hvis NBT-en ikke er én compound, eller `id` mangler, ikke er en identifikator eller ikke navngir noen blokkentitet; `out_of_region` utenfor chunken, eller over eller under verdenen; `wrong_phase` i `initial_mobs`. I `features` kan en registrering med `worldgen_generator` også bruke de åtte chunkene rundt. I `structure_starts` og `biomes` får den `wrong_phase`. |
| `worldgen_density(function, x, y, z)` | Tettheten ved en blokk. | Slå opp funksjonen i `REGISTRY_DENSITY_FUNCTION` med `id_resolve` under trinnet. Beregningen bruker dimensjonens seed og datapacks uten å bruke av trinnets tilfeldige tall. `bad_handle` for et handle som ikke er en oppføring i tetthetsfunksjonsregisteret. `wrong_phase` når trinnet ikke har noen tetthetskilde. `bad_argument` hvis beregningen mislykkes. |
| `worldgen_cache_get(key)`, `worldgen_cache_put(key, value)` | Byte som deles av registreringens arbeidstråder i denne verdenen. En nøkkel er på opptil 64 byte og en verdi på opptil 16 MiB. | `not_found` for en nøkkel som ikke finnes. Kall for startpunkt og søk venter ikke. |
| `worldgen_block_get(pos)`, `worldgen_section_read_at(chunk_x, section_y, chunk_z)` | Tilstanden til en blokk, eller en seksjon. | `out_of_region` utenfor chunken, eller i `features` utenfor de åtte rundt den. |
| `worldgen_block_set(pos, state, flags)` | Ingenting. | Virker bare i `features`. |
| `worldgen_schedule_tick(pos, target, priority)` | Ingenting. Blokken eller væsken ticker når chunken er lastet. | |
| `worldgen_place_vanilla(parts)` | Ingenting. Vanilla plasserer biomenes features, delene av strukturene eller carverne sine over resultatet av trinnet. | `conflict` for en del som allerede har kjørt. `wrong_phase` for carvers utenfor `surface_and_carvers`, og for de andre utenfor `features`. |
| `worldgen_place_feature(id, pos, seed)` | Ingenting. | Virker bare i `features`. `not_found` hvis featuren ikke finnes. `budget_exceeded` når ett trinn av en chunk har 256 features og maler. |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | Ingenting. | Virker bare i `features`. En mal som mangler, gir en advarsel i loggen. `budget_exceeded` når ett trinn av en chunk har 256 features og maler. |
| `worldgen_start_structure(structure, any_biome)` | Ingenting. Vanilla legger ut strukturen. | Virker bare i `structure_starts`. |
| `worldgen_data_write(key, value)`, `worldgen_data_read(chunk_x, chunk_z, key)` | Pluginens data lagret med en chunk, opptil 64 KiB hver. | `not_found` når det ikke finnes noen. `bad_layout` ved mer enn 508 nivåer NBT, og `wrong_phase` i `structure_starts`, `biomes` og `complete`. |

Disse svarer for vanillas egen generator i dimensjonen, hvor som helst i verdenen, uansett hva en plugin har generert der: `worldgen_height_at`, `worldgen_column_read`, `worldgen_biome_at`, `worldgen_climate` og `worldgen_sea_level`.

Det et kall i `features` plasserer, kommer på plass etter at kallet er ferdig, i rekkefølgen det ble bedt om, så samme kall kan ikke lese det tilbake. Å skrive en hel seksjon forkaster blokker som er satt i den tidligere.

Alle plugins deler de 256 featurene og malene i ett trinn av en chunk. Hvis en wrap plasserer noen før `provider_call_next`, og pluginene innenfor plasserer flere enn det er igjen, returnerer kallet `budget_exceeded`, og resultatet deres går tapt. Gjør kallet først, og plasser etterpå.

Les eller skriv hele trinnet med `worldgen_sections_read()` og `worldgen_sections_write(bytes)`. Bufferen inneholder nøyaktig `height / 16` sammenhengende `ChunkSection`-poster i little-endian med den nederste først. Bruk `ChunkSection.decode_all` og `ChunkSection.encode_all` for å konvertere den. Lesinger får med ventende endringer. En avvist masseskriving erstatter ingen ventende seksjoner. `bad_layout` hvis `bytes` ikke er `height / 16` poster eller en post har `reserved` som ikke er 0; `bad_argument` for en ukjent tilstands- eller biom-ID; `wrong_phase` i `initial_mobs`.

Endringer i seksjoner, høydekart og entiteter blir bare synlige hvis kallet lykkes.

Når en feature-type plasserer en feature:

| Kall | Returnerer | Regler og feil |
| --- | --- | --- |
| `worldgen_random_next(bits)` | De neste `bits` bitene fra featurens tilfeldighetskilde, `BitRandomSource.next`. | `bad_argument` hvis antallet biter ikke er 1–32. |
| `worldgen_height(heightmap, x, z)` | Én over den høyeste blokken høydekartet teller i kolonnen, `getHeight`. | `bad_argument` for et høydekart som ikke finnes. `out_of_region` utenfor de 3 × 3 chunkene rundt den som dekoreres. |
| `worldgen_blocks_read(x0, y0, z0, x1, y1, z1)` | Tilstandene i en boks, hver som en `u32` i little-endian, etter Y, så Z, så X. Den største `u32` der featuren ikke kan skrive. | `bad_argument` for en boks der hjørnene er byttet om, eller mer enn 33 blokker per side. |
| `worldgen_blocks_write(blocks)` | Ingenting. Setter tilstander slik malmer settes: høydekart og naboer endres ikke, og ingen blokkentitet opprettes. | Én rad per blokk: X, Y, Z og tilstanden. `bad_layout` hvis bytene ikke er et helt antall rader på 16 byte. `bad_argument` for en rad med en ukjent blokktilstand. `out_of_region` der featuren ikke kan skrive. |

`world_name` virker også i et kall for verdensgenerering, for verdenen i `StageInfo`. Det gjør også `block_info` og `block_shape`, fra [Hvordan en blokk er](worlds-and-blocks.md#what-a-block-is-like), men ikke i `init` eller `shutdown`, der de gir `wrong_phase`.

Se referansen for [verdensgenerering](api/worldgen.md) og [leverandørene `"worldgen"` og `"feature"`](api/providers.md).
