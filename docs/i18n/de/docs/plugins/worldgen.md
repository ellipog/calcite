---
title: Weltgenerierung
description: Eine Dimension mit einem Plugin erzeugen, vom Gelände allein bis zum vollständigen Generator.
---

# Weltgenerierung

Ein `"worldgen"`-Provider erzeugt das Gelände einer Dimension. Der Server ruft ihn für jeden Chunk einmal pro Phase auf seinen Worker-Threads auf. Dein Plugin liest und schreibt den Chunk in Abschnitten von je 16 × 16 × 16 Blöcken.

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

Wie unter [Provider](providers.md) beschrieben, brauchst du für die Registrierung die Berechtigung `providers`. Als Ziel gibst du eine Dimensions-ID wie `minecraft:overworld` an oder `*` für alle Dimensionen. Außerdem brauchst du `replace: true`, außer wenn du Phasen mit einem Wrapper umschließt. Pro Dimension gewinnt der Provider mit der höchsten Priorität. Der Serverbetreiber kann in `plugins/overrides.toml` einen bestimmten Provider festlegen. Ohne `stages:` gilt die Registrierung nur für die Phase `terrain`, die die Blockzustände festlegt. Ein Wrapper ist dann nicht möglich.

Mit der Bitmaske `stages:` wählst du die Phasen aus. Verwende `1 << stage` für jede [`WorldgenStage`](api/types.md#worldgenstage), 128 für die Spawnposition, 256 für die Struktursuche, 4096 für die Biomsuche und 1024 für die Grundhöhen. `stages: 36` umfasst `terrain` und `features`. Lass `replace: true` weg, um die Chunk-Phasen mit einem Wrapper zu umschließen. Wenn du `stages:` angibst, verwendet `@override` für die Registrierung `worldgen_claim` anstelle von `provider_claim`. `worldgen_claim` meldet `bad_argument` bei einer leeren Maske, einem unbekannten Bit oder einem Ziel, das weder `*` noch eine ID mit Namensraum ist. Hat das Plugin für dieses Ziel bereits eine der Phasen registriert, erhältst du `conflict`, nach Abschluss des Ladevorgangs `wrong_phase`.

**`complete` (1.132)**. Nur `--render-generator` und `--check-generator` mit einem Plugin bieten diese Stufe an. Auf einem Server ist sie nicht verfügbar. Erzeugt einen unabhängigen Chunk mit Biomen und Oberflächenmerkmalen aus Luft. Calcite berechnet die Höhenkarten. Die Werkzeuge überspringen das anfängliche Spawnen von Vanilla und vergleichen die vom Generator gelieferten Entitäten. `complete` erfordert `complete_worldgen`, den Ersetzungsmodus, eine benannte Dimension und die Maske 512 allein. Ansprüche auf andere Chunk-Phasen in dieser Dimension, auch mit Platzhalter, und auf Feature-Typen führen zu `conflict`. Spawnposition (128) und Struktursuche (256) lassen sich daneben jeweils mit einem eigenen Anspruch registrieren.

`@override("worldgen", target: "minecraft:overworld", replace: true, stages: 512)`

Auf einem Live-Server schlägt dieser Anspruch mit `unsupported` fehl und das Plugin lädt nicht. Verwende ihn also in einem Plugin für die Werkzeuge. Für eine Vorschau des Plugins, das du veröffentlichst, registriere es von Hand wie unter [Wann er läuft](#when-it-runs): Beanspruche 512, wenn `has_feature(FEATURE_COMPLETE_WORLDGEN)` wahr ist, und sonst deine üblichen Phasen.

Für ausgelassene Luftabschnitte `calcite.complete_chunk.biome_plane(columns)` mit 16 registrierten Biom-IDs in der Reihenfolge `4 * quart_z + quart_x` zurückgeben. Geschriebene Abschnitte haben 64 eigene IDs. Bei einem Fehler oder einer ungültigen Ebene werden alle Änderungen verworfen. Wiederholungen und die Reihenfolge dürfen das Ergebnis nicht ändern. Schreibe nie über Chunkgrenzen hinweg. Der ganze Chunk hat das Zeitbudget einer Phase, standardmäßig 500 ms.

## Wann der Server den Provider aufruft {#when-it-runs}

Native Bibliotheken können Gelände erzeugen, egal ob du sie kompilierst oder der Server. Für eine vorkompilierte gilt dasselbe wie für jede andere: Mit `require-trusted-plugins=true` muss ihre ID in `trusted-plugins` stehen. Soll der Server sie aus dem Quellcode kompilieren, setze `compile-source-plugins=true` und trage die ID in `trusted-source-plugins` ein. Für WASM-Provider brauchst du keine dieser Einstellungen. Unter Calcite 1.0 und 1.1 kann eine vorkompilierte native Bibliothek kein Gelände erzeugen. Aufzeichnungen enthalten die übernommenen Geländedaten. Bei der Wiedergabe liest der Server diese Daten, ohne den Provider aufzurufen.

Fehlt die Funktion, schlägt `provider_claim` mit `unsupported` fehl und das Plugin wird nicht geladen. `@override` registriert den Provider beim Laden unabhängig davon, ob die Funktion verfügbar ist. Soll der Provider optional sein, musst du ihn separat registrieren. Du kannst ihn in ein eigenes Plugin auslagern oder im selben Plugin `Part` selbst implementieren. Im zweiten Fall lässt du dessen `part_target` nur dann das `part_target` des generierten Providers aufrufen, wenn `has_feature(FEATURE_WORLDGEN)` wahr ist. Leite auch `part_call` an den Provider weiter.

Ein Wrapper für `initial_mobs` kann das Spawnen von Mobs durch Vanilla zulassen oder unterbinden und mit `worldgen_add_entity` eigene Entitäten hinzufügen. Die von Vanilla erzeugten Mobs kann er weder untersuchen noch ändern. Vanilla lässt Mobs weiterhin erst nach der Lichtberechnung spawnen. Für Entitäten des Providers gelten die üblichen Entitäts-IDs und Seeds. Bei der Wiedergabe verwendet der Server die aufgezeichnete Spawnentscheidung und die aufgezeichneten Entitäten.

In der Bitmaske bilden die Oberflächenregeln und das Aushöhlen des Geländes eine gemeinsame Phase namens `surface_and_carvers`, solange kein Plugin `carvers` registriert. Sonst wendet `surface_and_carvers` nur die Oberflächenregeln an, und `carvers` läuft danach. Ein Wrapper, der den Aufruf lediglich an Vanilla weiterleitet, muss genau denselben Chunk liefern wie Vanilla selbst.

Auch Superflach- und Debug-Welten durchlaufen diese Phasen. Unter einem `terrain`-Wrapper liegen dort die flachen Schichten, in einer Debug-Welt Luft, und Vanillas `surface_and_carvers` ändert nichts.

Spawnposition, Struktur- und Biomsuche sowie Grundhöhen kannst du nur ersetzen. Enthält die Maske eines Wrappers eine dieser Operationen, erhältst du `bad_argument`.

Wenn du `structure_starts` ersetzt, gibst du über `invocation_output` eine NBT-Liste mit den Startdaten der Strukturen im Speicherformat der Welt zurück. Ist ein Eintrag ungültig, verwirft der Server das gesamte Ergebnis und gibt eine Warnung aus. Er greift nur auf ausdrückliche Anforderung auf Vanilla zurück. Bei der Wiedergabe verwendet er die aufgezeichnete Ausgabe, ohne den Provider aufzurufen. Beim erneuten Laden der Welt bleiben die gespeicherten Startdaten unverändert.

Um vor dem Platzieren einzelne Starts zu entfernen, umschließe nur diesen Schritt mit `stages: 1`. Dieses Beispiel fragt die Starts der nächsten Ebene über `Prune.call_next` ab und behält alle Strukturen außer Minenschächten. Ein Start beschreibt die Planung für diesen Chunk. Er bestätigt nicht, dass bereits Blöcke platziert wurden.

`/locate`, Entdeckerkarten, Enderaugen und Delfine ignorieren diesen Filter. Sie können auf einen Strukturstart verweisen, der nie generiert wird.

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

`StructureFilter.read` erwartet eigenständige NBT-Daten mit IDs samt Namensraum, den Koordinaten des aktuellen Chunks und einer nicht leeren Liste von Teilen. Jedes Teil braucht im Array `BB` sechs ganzzahlige Koordinaten in der richtigen Reihenfolge. Der Filter weist fehlerhafte und doppelte Einträge sowie mehr als 64 ineinander verschachtelte Container zurück. Sowohl für die kodierte Größe als auch für die NBT-Größenberechnung des Servers gilt eine Obergrenze von 2 MiB. Der Server prüft weiterhin Verweise auf Registereinträge und Vorlagen.

Übersteigt die kodierte Größe oder die vom Server berechnete NBT-Größe 2 MiB, gibt das SDK `STATUS_BUDGET_EXCEEDED` zurück. Derselbe Status gilt bei mehr als 64 ineinander verschachtelten Containern. Das Beispiel überspringt dann die Filterung für den gesamten Chunk und gibt die Bytes der nächsten Schicht unverändert zurück. So bleiben alle Starts erhalten und die Generierung geht weiter. Bei anderen Fehlern schlägt der Anbieteraufruf weiterhin fehl.

Mit `len` und `get` liest du die Struktur-ID, die Chunk-Koordinaten, die Anzahl der Verweise und die Teile mit ihren IDs und Grenzen inklusive beider Endpunkte aus. `retain` erhält die Reihenfolge und jedes Byte der beibehaltenen Starts, auch unbekannte Felder. Behältst du alles, bekommst du die ursprünglichen Bytes zurück. Entfernst du alles, bekommst du eine kodierte leere Liste. Bei einem leeren Bytepuffer würde das Ergebnis der nächsten Ebene gelten.

Da mehrere Worker-Threads den Provider gleichzeitig aufrufen, darf er zwischen den Aufrufen keinen Zustand speichern. Alles, was du für einen Chunk brauchst, liefern die Phase, der Seed und die Abschnitte des Chunks selbst. Fehlgeschlagene Aufrufe und Laufzeitfehler zählen zum Fehlerlimit des Plugins. Der betroffene Chunk wird weder gesendet noch gespeichert, und der Server fordert ihn erneut an. Das gilt auch, wenn ein Wrapper einen fehlgeschlagenen Aufruf unter sich ignoriert.

Sobald der Server das Plugin deaktiviert, generiert er in den Dimensionen, in denen es generiert, keine neuen Chunks mehr, bis er mit einem funktionierenden Plugin neu startet. Weder der nächste registrierte Provider noch Vanilla springt ein, weil deren Chunks nicht zum Rest der Welt passen würden. Bereits gespeicherte Chunks werden weiterhin geladen.

Die Welt hält in `data/calcite/generators.dat` in ihrem Ordner fest, welche Plugins ihre Dimensionen generieren, mit Version und Reihenfolge. Der Server speichert die Datei, bevor er den ersten Chunk speichert, und vergleicht sie bei jedem Start. Ein für die Welt neues Plugin wird aufgenommen. Würde es eines ersetzen, das schon einen Teil der Welt generiert hat, macht das alte weiter, unabhängig von den Prioritäten. Eine Welt, in der kein Plugin generiert, hat keine solche Datei.

Der Server startet nicht, wenn neue Chunks möglicherweise nicht zu den gespeicherten passen: wenn ein Plugin aus der Datei fehlt, weniger generiert als bisher, in anderer Reihenfolge läuft oder eine Version hat, die die dort festgehaltene nicht fortsetzt, oder wenn `plugins/overrides.toml` ein anderes auswählt. Das gilt auch für Wrapper. Öffnet ein Plugin eine solche Welt im laufenden Betrieb, bleibt nur diese Welt geschlossen.

Um mit den jetzt installierten Plugins weiterzumachen, lege eine leere Datei namens `clear-generators` in den Ordner `data/calcite/` der Welt und starte den Server. Er leert die Liste aller Dimensionen, entfernt diese Datei und behält die alte Liste neben der neuen. Das brauchst du, um zu einem anderen Generator zu wechseln, einen Wrapper zu entfernen oder mit einer beschädigten Liste zu starten, von der du keine Kopie hast.

Erzeugt eine neue Version aus demselben Seed dieselben Chunks, nenne in `plugin.toml` die Versionen, die sie fortsetzt:

```toml
[worldgen]
continues = ">=1.4, <2"
```

Ohne diese Angabe starten Welten, die die alte Version generiert hat, nicht mit der neuen, und `/plugin update` und `/update --plugins` lassen sie aus, wenn eine Welt im Ordner des Servers die alte braucht. Auch der Weg zurück zu einer älteren Version zählt als Änderung: Nach `/plugin rollback` muss die ältere Version die neuere nennen, oder die Liste muss geleert werden.

Hat das Plugin Einstellungen, die seine Chunks verändern, lass die Welt sie behalten. Biete sie beim Laden mit `worldgen_config_offer(dimension, config)` an, mit bis zu 64 KiB in einem eigenen Format, für jede Dimension, in der es generiert, oder mit `*` für alle, die du nicht nennst. Lies sie bei jedem Aufruf der Weltgenerierung mit `worldgen_config()`. Die Welt behält die Konfiguration, mit der das Plugin eine Dimension zum ersten Mal generiert, in derselben Datei. Für alle Dimensionen und Plugins zusammen behält sie bis zu 8 MiB. Eine Welt, die bei laufendem Server geöffnet wird, bleibt geschlossen, wenn ihre Konfiguration darüber hinausginge.

Ändert jemand die Einstellungen des Plugins später, macht diese Welt mit ihren bisherigen weiter, damit neue Chunks passen, und das Log weist bei jedem Start darauf hin. Wird die Liste wie oben geleert, übernimmt sie die neuen. Der Server vergleicht die Bytes. Biete deshalb für dieselben Einstellungen dieselben Bytes an. Eine neue Version des Plugins bekommt die Konfiguration, die die alte angeboten hat. Nenne eine Version also nur dann in `continues`, wenn du ihre Konfiguration lesen kannst.

Ein Baum kann in den nächsten Chunk hineinwachsen und beeinflussen, was dort später wächst. Um solche Änderungen in fester Reihenfolge zu wiederholen, nutze `calcite.population` (ab API 1.46). Biete `population_config(x, z, width, depth, origins)` mit `worldgen_config_offer` an. Die ersten vier Zahlen legen ein wiederkehrendes Raster aus Fenstern in Chunks fest. Gib jeden zu bestückenden Chunk (Ursprung) einmal relativ zum kleinsten X und Z des Fensters an, bei Bedarf auch im einen Chunk breiten Rand darum.

Hole bei jedem Aufruf das Fenster mit `for_stage(ctx)` und rufe `window.run(terrain)` mit einem neuen `Populator` auf, der dein Gelände und deinen Zufallszahlengenerator enthält. Er führt `populate` für jeden Ursprung in der gespeicherten Reihenfolge mit absoluten Chunkkoordinaten aus. Schreibe erst nach Erfolg den angeforderten Chunk. Bilde den Startwert aus `worldgen_raw_seed()` und dem `x` und `z` des Fensters, da `worldgen_seed()` vom Chunk abhängt. Mit `worldgen_raw_seed()` allein sieht jedes Fenster gleich aus. Halte die Fenster klein, da jede Anfrage das ganze Fenster neu bestückt. Die Reihenfolge ist unabhängig vom Weg der Spieler.

Änderungen bleiben in ihrem Fenster. Was über den Rand eines Fensters hinausragt, kann dort also abgeschnitten sein. Damit ein Ursprung im Rand dasselbe ergibt wie in seinem eigenen Fenster, bilde den Startwert für jeden Ursprung aus `worldgen_raw_seed()` und seinen eigenen Chunkkoordinaten und mache ihn nicht davon abhängig, was andere Ursprünge geschrieben haben.

Unter [Karten von Welten und Generatoren](../guide/maps.md) erfährst du, wie du das erzeugte Gelände ohne Server darstellst und prüfst, ob der Generator jedes Mal dieselben Chunks erzeugt.

## Ein vollständiger Generator {#a-whole-generator}

`@generator` macht das Plugin zum Generator einer Dimension. In den angegebenen Phasen erzeugt Vanilla nichts. Schlägt eine Phase fehl, wird der Chunk nicht erzeugt, und Vanilla springt nicht ein. Registriert wird der Generator beim Laden des Plugins mit `worldgen_generator`.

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

`Offer` gibt neuen Welten die Höhe, und jede Welt [behält ihre eigene](#when-it-runs).

`stages` ist die Summe aus `1 << stage` für jede Phase und diesen Operationen:

| Bit | Wert | Was es umfasst |
| --- | --- | --- |
| 0 | 1 | `structure_starts` |
| 1 | 2 | `biomes` |
| 2 | 4 | `terrain` |
| 3 | 8 | `surface_and_carvers` |
| 5 | 32 | `features` |
| 6 | 64 | `initial_mobs` |
| 7 | 128 | Die Spawnposition |
| 8 | 256 | `/locate structure` |
| 10 | 1024 | Grundhöhen |
| 11 | 2048 | `carvers` |
| 12 | 4096 | `/locate biome` |

Phasen, die in der Maske fehlen, übernimmt Vanilla. Ein `/locate`-Aufruf, der fehlschlägt, findet nichts.

Vanilla passt die Strukturen, die es anlegt, an den Boden an. Registriere die Grundhöhen, wenn das Gelände nicht von Vanilla stammt. Sonst stehen Dörfer auf der Höhe, die das Gelände von Vanilla hätte. `/place structure` und, ohne Registrierung, `/locate structure` verwenden weiterhin die Höhen von Vanilla.

### Berechnungen für viele Chunks {#work-that-covers-many-chunks}

Chunks werden in beliebiger Reihenfolge auf mehreren Workern erzeugt. Alles, was größer als ein Chunk ist, etwa Flüsse oder erodierte Berge, muss gleich ausfallen, egal welcher Chunk zuerst danach fragt. Berechne es für ein festes Gebiet aus dem Seed und der Position des Gebiets und teile es dann mit `worldgen_cache_put`. Der Cache dient nur der Geschwindigkeit und fasst 256 MiB pro Plugin. Ein Wert kann jederzeit verworfen werden, daher müssen gleiche Schlüssel immer gleiche Bytes ergeben. Der erste Aufruf, der einen Schlüssel nicht findet, berechnet den Wert. Andere, die danach fragen, warten in `worldgen_cache_get`, bis der Wert abgelegt ist oder dieser Aufruf endet. Frage also nicht nach einem Schlüssel, dessen Wert du nicht ablegen wirst.

Eine Phase hat 500 ms, und der Chunk, der den Cache füllt, kann mehr brauchen. Erhöhe `worldgen-budget-ms` für das Plugin in [`plugins/capabilities.toml`](capabilities-and-budgets.md): Standardmäßig wird das Plugin deaktiviert, wenn fünf Aufrufe innerhalb einer Minute die Zeit überschreiten, und eine Welt mit deaktiviertem Generator erzeugt keine neuen Chunks. Ein WASM-Build bekommt außerdem nur 2 Millionen Instruktionen pro Millisekunde seines Budgets. Aufwendiger Code kann sie um ein Mehrfaches früher aufbrauchen.

`features` kann auch die acht Chunks um den eigenen herum lesen und schreiben. Gelände und Höhlen sind dort immer fertig, ihre Features vielleicht noch nicht. Nutze in den anderen Phasen den Cache oder berechne den Teil des Nachbarn erneut.

Das Modul [`calcite.noise`](https://github.com/ellipog/calcite/blob/main/plugins/sdk/noise.calx) bietet Perlin-, Simplex- und Zellrauschen, Oktaven mit Graten und Wölbungen, Verzerrung, Splines, Seeds und Hashes sowie `Grid`, ein Quadrat aus Höhen, das sich über den Cache teilen lässt. Die Ergebnisse sind auf jeder Plattform und als WASM gleich.

### Daten, die beim Chunk bleiben {#data-kept-with-a-chunk}

`keep_with_chunk(ctx, record)` legt einen Datensatz mit `@save(per: Owner.Chunk)` ab, während sein Chunk erzeugt wird, ab der Phase `terrain`. `kept_with_chunk<T>(ctx, chunk_x, chunk_z)` liest ihn in einer späteren Phase. Sobald der Chunk in der Welt ist, ist er der gespeicherte Datensatz des Chunks, und `T.of(ctx, chunk)` liest ihn ab dem Event `chunk_load`. Beide Funktionen stehen in `calcite.kit`.

[Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md) (englisch) ist ein vollständiger Generator für die Oberwelt, der all das verwendet.

## Im laufenden Plugin {#in-the-running-plugin}

Ein Provider läuft in Kopien des Plugins, die nichts von dem wissen, was das Plugin im Speicher hat. Ist der Generator ein Objekt im laufenden Plugin, wie bei einem aus Java konvertierten, öffnet das Plugin seine Welt mit [`world_open`](worlds-and-blocks.md) und nennt in `made` die Phasen, die es selbst erzeugt. Die Chunk-Worker warten dann auf das Plugin.

| Aufruf | Rückgabe | Regeln und Fehler |
| --- | --- | --- |
| `terrain_next()` | Den nächsten wartenden Chunk als NBT-Compound: seine `id`, den `name` der Welt, `x`, `z`, `stage`, `min_y`, `height`, seine bisherigen `biomes` und, sobald Vanilla etwas erzeugt hat, seine `blocks`. | `not_found`, wenn keiner wartet. |
| `terrain_make(id, blocks, biomes, again)` | Nichts. | Blöcke und Biome kommen Abschnitt für Abschnitt in der Form, die in der [Referenz](api/world.md) steht, oder sind leer, um zu bleiben, wie sie sind. Ohne `again` wird das Plugin bei den anderen Chunks der Welt nicht mehr nach dieser Phase gefragt. `bad_argument` für Blöcke oder Biome, die nicht zur Welt passen. Der Chunk wartet dann weiter. |

`"terrain_wanted"` meldet, dass Chunks warten. Der Handler läuft auf dem Serverthread und hält den Tick auf. Erzeuge also ein paar und kehre zurück: Der Server fragt sofort wieder, solange weitere warten. `without` nennt, was Vanilla weglässt: 1 für das Rauschen, 2 für die Oberfläche, 4 für Höhlen, 8 für Merkmale und das, woraus Bauwerke bestehen, und 16 für die Mobs, mit denen ein Chunk kommt.

`chunk_load` kann nicht auf einen Chunk warten, der auf dasselbe Plugin wartet, und liefert 0. Erzeuge, was wartet, und lade ihn dann erneut. Auch das Erzeugen zählt als Warten und nicht zu den Budgets des Plugins, doch ein Chunk darf nicht länger dauern als ein Aufruf. Ein Tick wartet insgesamt 15 Sekunden. Vor dem ersten Tick des Servers gilt diese Grenze nicht.

Das können nur WASM-Plugins, native erhalten `unsupported`. Weder `made` noch `without` wird gespeichert. Gib sie also bei jedem Öffnen der Welt an.

## Cache pro Worker {#worker-cache}

Registriere beim Laden `init` (3) mit `provider_claim_ops(claim, 9)` oder zusätzlich zu `init` auch `shutdown` (4) mit der Maske `25`. Das geht nur für Chunk-Phasen. Spawnposition und Struktursuche bleiben unverändert. `init` erhält den ursprünglichen Seed, den kleinsten Y-Wert, die Höhe und die Welt-ID. Gib über `invocation_output` bis zu 64 KiB zurück. In den Chunk-Phasen liest du diese Bytes in `invocation_input` direkt hinter der Operations-ID. Der Host hält sie für diese Registrierung in jeder Worker-Kopie unveränderlich vor.

Erzeuge aus denselben Eingaben immer dieselben Bytes. Speichere keinen Zustand in globalen Variablen von nativem Code oder im WASM-Speicher. Die Hooks haben weder Zugriff auf einen Chunk noch auf den Zufallszahlengenerator der Phase oder die Serveruhr. Nach einer Leerlaufzeit kann ein Worker seinen Cache neu aufbauen. Wenn der Host die Kopie regulär freigibt, erhält `shutdown` die gespeicherten Bytes. Bei der Wiedergabe liest der Server die aufgezeichneten Geländedaten und ruft keinen der beiden Hooks auf.

## Feature-Typen {#feature-types}

Mit einem `"feature"`-Provider definierst du einen eigenen Feature-Typ. In Vanilla entspricht das einem `Feature`. Als Ziel registrierst du die ID des Typs. In einer `worldgen/feature`-Datei im Datenpaket des Plugins oder einer Welt kannst du diese ID dann als `type` angeben und beliebige weitere Daten für dein Plugin hinterlegen. Platzierte Features, Biome und `/place feature` verwenden den Typ wie jeden anderen.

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

Du brauchst die Berechtigung `providers` und `replace: true`. `provider_claim` meldet `bad_argument` bei `*` oder einem Wrapper, `unsupported` bei einem Vanilla-Typ und `conflict` bei einer zweiten Registrierung desselben Typs durch dasselbe Plugin. Registrieren zwei Plugins denselben Typ, gewinnt das mit der höheren Priorität.

Die Eingabe beginnt mit der Operations-ID, den X-, Y- und Z-Koordinaten des Ursprungs, dem kleinsten Y-Wert der Welt und ihrer Höhe. Jeder Wert belegt vier Bytes im Little-Endian-Format. Danach folgt die Feature-Datei als JSON. Gib ein Byte zurück, das den Wert 1 hat, wenn das Feature etwas platziert hat. Andernfalls meldet `/place feature` einen Fehlschlag.

Die Funktionen `worldgen_random_next`, `worldgen_height`, `worldgen_blocks_read` und `worldgen_blocks_write` stehen nur beim Platzieren eines Features zur Verfügung. In einer Chunk-Phase liefern sie `wrong_phase`. Umgekehrt gilt das auch für die Funktionen der Chunk-Phasen. Das Feature erhält denselben Zufallszahlengenerator wie in Vanilla. Wie viele Zufallszahlen du abrufst, beeinflusst also die nachfolgenden Platzierungen. Rufe bei gleichen Eingaben immer gleich viele Zufallszahlen ab. Mehrere Chunks platzieren gleichzeitig Features auf eigenen Threads. Speichere deshalb zwischen den Aufrufen keinen Zustand.

Auch eine vorkompilierte native Bibliothek kann Feature-Typen hinzufügen. Da der Server die Bibliothek auf mehreren Threads gleichzeitig aufruft, muss ihr Code threadsicher sein. Schlägt ein Aufruf fehl, entsteht der Chunk nicht, genau wie bei einer Chunk-Phase. Wird ein Plugin mit einem Feature-Typ deaktiviert, entstehen in keiner Dimension mehr neue Chunks, auch wenn deren Biome den Typ nicht verwenden.

Bei der Wiedergabe einer Aufzeichnung ruft der Server das Plugin erneut auf.

## Aufrufe {#calls}

Diese Funktionen stehen nur in einem `WorldgenCtx` zur Verfügung. Rufst du sie über die ABI aus einem anderen Kontext auf, erhältst du `wrong_scope`. Bei der Weltgenerierung außerhalb einer Chunk-Phase, etwa während der Operation `spawn_position`, liefern die Funktionen für Chunk-Phasen `wrong_phase`.

| Aufruf | Rückgabewert | Regeln und Fehler |
| --- | --- | --- |
| `worldgen_stage()` | Ein `StageInfo` mit dem Handle der Welt, dem Dimensionstyp, `chunk_x`, `chunk_z`, den Weltwerten `min_y` und `height` sowie der Phase `stage`. | |
| `worldgen_seed()` | Ein `u64`-Seed aus dem Welt-Seed, der Plugin-ID, dem Chunk und der Phase. Er bleibt bei jeder Generierung desselben Chunks gleich. | |
| `worldgen_raw_seed()` | Der ursprüngliche Welt-Seed (`i64`). Die Vanilla-Dimensionen teilen sich diesen Seed. Dynamische Welten verwenden den an `world_create` übergebenen Seed. | |
| `worldgen_config()` | Die Konfiguration des Plugins für die gerade generierte Welt: die von der Welt behaltene oder die aus `worldgen_config_offer`. | Leer, wenn es keine gibt. |
| `worldgen_section_read(section_y)` | Ein `ChunkSection` mit 4096 Blockzustands-IDs am jeweiligen Index `(y * 16 + z) * 16 + x`, 64 Biom-IDs und der Anzahl der Blöcke, die keine Luft sind. Der Abschnittsindex `section_y` ergibt sich aus der Y-Koordinate des Blocks geteilt durch 16. | `bad_argument` für einen Abschnitt außerhalb der Welt. |
| `worldgen_section_write(section_y, section)` | Kein Rückgabewert. Der Host berechnet `non_air` neu. | `bad_argument` für einen Abschnitt außerhalb der Welt oder eine unbekannte Zustands- oder Biom-ID. `bad_layout` bei falscher Länge von `states` oder `biomes` oder wenn `reserved` ungleich 0 ist. `wrong_phase` in `initial_mobs`. |
| `worldgen_heightmap_write(heightmap, heights)` | Kein Rückgabewert. | 256 Werte vom Typ `i32` im Little-Endian-Format für die jeweils erste freie Höhe, geordnet nach `z * 16 + x`. Beide Grenzen des Bereichs von `min_y` bis `min_y + height` sind eingeschlossen. `bad_argument` bei unbekannter Höhenkarte oder einer Höhe außerhalb dieses Bereichs. `bad_layout`, wenn `heights` nicht 1024 Byte lang ist. `wrong_phase` in `initial_mobs`, `complete`. |
| `worldgen_add_entity(kind, at, nbt)` | Kein Rückgabewert. | Die Position muss im Chunk liegen. Die zusätzlichen NBT-Daten sind entweder leer oder bestehen aus einem unbenannten Compound ohne Passagiere. Der Host legt Typ und Position fest. `bad_argument`, wenn eine Koordinate nicht endlich ist oder die Grenzen der Welt überschreitet, nicht leere NBT-Daten kein einzelnes Compound sind oder die NBT-Daten `Passengers` enthalten; `out_of_region` außerhalb des Chunks oder über oder unter der Welt; `bad_handle` für ein Handle, das kein Entitätstyp ist; `bad_layout` bei fehlerhaften NBT-Daten. In `features` sind mit `worldgen_generator` auch die acht Chunks darum herum erlaubt. In `structure_starts` und `biomes` ergibt es damit `wrong_phase`. |
| `worldgen_add_block_entity(pos, nbt)` | Kein Rückgabewert. | Ein unbenanntes Compound mit einer bekannten `id` für die Blockentität. Der Host verwendet die angegebene Position und übernimmt das Ergebnis nur, wenn dort im fertigen Gelände ein passender Block steht. `bad_layout` bei fehlerhaften NBT-Daten; `bad_argument`, wenn die NBT-Daten kein einzelnes Compound sind oder `id` fehlt, kein Identifier ist oder keine Blockentität benennt; `out_of_region` außerhalb des Chunks oder über oder unter der Welt; `wrong_phase` in `initial_mobs`. In `features` sind mit `worldgen_generator` auch die acht Chunks darum herum erlaubt. In `structure_starts` und `biomes` ergibt es damit `wrong_phase`. |
| `worldgen_density(function, x, y, z)` | Die Dichte an einer Blockposition. | Löse die Funktion während der Phase in `REGISTRY_DENSITY_FUNCTION` mit `id_resolve` auf. Die Berechnung nutzt den Seed und die Datenpakete der Dimension, die gerade generiert wird. Sie verbraucht keine Zufallszahlen der Phase. `bad_handle` für ein Handle, das kein Eintrag im Dichte-Funktionsregister ist. `wrong_phase`, wenn die Phase keine Dichtequelle hat. `bad_argument`, wenn die Berechnung fehlschlägt. |
| `worldgen_cache_get(key)`, `worldgen_cache_put(key, value)` | Bytes, die sich die Worker der Registrierung in dieser Welt teilen. Ein Schlüssel hat bis zu 64 Bytes und ein Wert bis zu 16 MiB. | `not_found` für einen Schlüssel, den es nicht gibt. Aufrufe für Spawnpunkt und Suche warten nicht. |
| `worldgen_block_get(pos)`, `worldgen_section_read_at(chunk_x, section_y, chunk_z)` | Der Zustand eines Blocks oder ein Abschnitt. | `out_of_region` außerhalb des Chunks, in `features` außerhalb der acht um ihn herum. |
| `worldgen_block_set(pos, state, flags)` | Kein Rückgabewert. | Funktioniert nur in `features`. |
| `worldgen_schedule_tick(pos, target, priority)` | Kein Rückgabewert. Der Block oder die Flüssigkeit tickt, sobald der Chunk geladen ist. | |
| `worldgen_place_vanilla(parts)` | Kein Rückgabewert. Vanilla platziert die Features der Biome, die Teile der Strukturen oder seine Carver über dem Ergebnis der Phase. | `conflict` für einen Teil, der schon gelaufen ist. `wrong_phase` für Carver außerhalb von `surface_and_carvers` und für die anderen außerhalb von `features`. |
| `worldgen_place_feature(id, pos, seed)` | Kein Rückgabewert. | Funktioniert nur in `features`. `not_found`, wenn es das Feature nicht gibt. `budget_exceeded`, sobald eine Phase eines Chunks 256 Features und Vorlagen hat. |
| `worldgen_place_template(id, pos, mirror, rotation, integrity, seed, entities)` | Kein Rückgabewert. | Funktioniert nur in `features`. Eine fehlende Vorlage ergibt eine Warnung im Log. `budget_exceeded`, sobald eine Phase eines Chunks 256 Features und Vorlagen hat. |
| `worldgen_start_structure(structure, any_biome)` | Kein Rückgabewert. Vanilla legt die Struktur an. | Funktioniert nur in `structure_starts`. |
| `worldgen_data_write(key, value)`, `worldgen_data_read(chunk_x, chunk_z, key)` | Die Daten des Plugins, die beim Chunk bleiben, jeweils bis zu 64 KiB. | `not_found`, wenn es keine gibt. `bad_layout` bei mehr als 508 Ebenen NBT und `wrong_phase` in `structure_starts`, `biomes` und `complete`. |

Diese antworten für den eigenen Generator von Vanilla in der Dimension, überall in der Welt und unabhängig davon, was ein Plugin dort erzeugt hat: `worldgen_height_at`, `worldgen_column_read`, `worldgen_biome_at`, `worldgen_climate` und `worldgen_sea_level`.

Was ein Aufruf in `features` platziert, kommt erst nach seinem Ende in die Welt, in der angeforderten Reihenfolge. Derselbe Aufruf kann es also nicht zurücklesen. Wer einen ganzen Abschnitt schreibt, verwirft die Blöcke, die vorher darin gesetzt wurden.

Alle Plugins teilen sich die 256 Features und Vorlagen einer Chunk-Phase. Platziert ein Wrap welche vor `provider_call_next` und platzieren die Plugins darin mehr, als noch übrig sind, gibt dieser Aufruf `budget_exceeded` zurück und ihr Ergebnis geht verloren. Rufe es zuerst auf und platziere danach.

Mit `worldgen_sections_read()` und `worldgen_sections_write(bytes)` liest oder schreibst du alle Abschnitte einer Phase auf einmal. Der Puffer enthält genau `height / 16` aufeinanderfolgende `ChunkSection`-Datensätze im Little-Endian-Format, beginnend mit dem untersten Abschnitt. Verwende zur Umwandlung `ChunkSection.decode_all` und `ChunkSection.encode_all`. Beim Lesen siehst du auch ausstehende Änderungen. Lehnt der Host einen Sammelschreibvorgang ab, bleiben alle ausstehenden Abschnitte erhalten. `bad_layout`, wenn `bytes` nicht aus `height / 16` Datensätzen besteht oder ein Datensatz ein `reserved` ungleich 0 hat; `bad_argument` bei unbekannter Zustands- oder Biom-ID; `wrong_phase` in `initial_mobs`.

Änderungen an Abschnitten, Höhenkarten und Entitäten werden erst bei erfolgreichem Abschluss wirksam.

Beim Platzieren eines Features stehen dir folgende Funktionen zur Verfügung.

| Aufruf | Rückgabewert | Regeln und Fehler |
| --- | --- | --- |
| `worldgen_random_next(bits)` | Die nächsten `bits` Bits aus dem Zufallszahlengenerator des Features (`BitRandomSource.next`). | `bad_argument` bei weniger als 1 oder mehr als 32 Bits. |
| `worldgen_height(heightmap, x, z)` | Die Y-Koordinate direkt über dem höchsten Block, den die Höhenkarte in dieser Spalte berücksichtigt (`getHeight`). | `bad_argument` bei unbekannter Höhenkarte. `out_of_region` außerhalb des Bereichs von 3 × 3 Chunks um den Chunk, in dem gerade Features platziert werden. |
| `worldgen_blocks_read(x0, y0, z0, x1, y1, z1)` | Die Blockzustände eines Quaders als `u32` im Little-Endian-Format, sortiert nach Y, dann Z, dann X. Wo das Feature nicht schreiben darf, steht der größte mögliche `u32`-Wert. | `bad_argument` bei vertauschten Ecken oder einer Kantenlänge von mehr als 33 Blöcken. |
| `worldgen_blocks_write(blocks)` | Kein Rückgabewert. Setzt Blöcke wie bei der Erzplatzierung. Höhenkarten und Nachbarblöcke bleiben unverändert. Es entstehen keine Blockentitäten. | Eine Zeile pro Block mit X, Y, Z und dem Zustand. `bad_layout`, wenn die Bytes kein Vielfaches von 16 Byte sind. `bad_argument` für eine Zeile mit einem unbekannten Blockzustand. `out_of_region` an Stellen, an denen das Feature nicht schreiben darf. |

`world_name` kannst du bei der Weltgenerierung auch für die in `StageInfo` angegebene Welt aufrufen. Dasselbe gilt für `block_info` und `block_shape` aus [Eigenschaften eines Blocks](worlds-and-blocks.md#what-a-block-is-like). In `init` und `shutdown` liefern diese beiden jedoch `wrong_phase`.

Referenz zu [worldgen](api/worldgen.md) und den [Providern `"worldgen"` und `"feature"`](api/providers.md).
