---
title: Register
description: Lägga till block, föremål, entitetstyper, recept och andra registerposter när en plugin laddas, och hur klienter ser dem.
---

# Register

En plugin lägger till poster i spelets register medan den laddas, innan världen laddas: block med sina tillstånd, föremål, entitetstyper och resten. Nya poster läggs till sist i varje register. En egen posts numeriska id kommer efter varje vanilla-post i dess register, så att inget vanilla-id flyttas, och sparningar namnger poster via id med namnrymd, så att en värld behåller sina egna block och föremål när en pluginuppdatering numrerar dem annorlunda. När pluginerna har laddats fryses registren, förutom att en [live-omladdning](reloading.md) kan lägga till eller uppdatera vissa poster enligt beskrivningen nedan om operatören har satt `plugin-reload-registry-policy=reconfigure`.

## Exempel {#example}

Ett lampblock som beter sig som en redstonelampa, med en `lit`-egenskap, och föremålet som placerar det.

```calx
import calcite.attrs.{block, item, plugin}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    lamp: Lamp
    lamp_item: LampItem
}

@block("lamps:lamp", template: "minecraft:redstone_lamp")
pub struct Lamp {
    pub lit: bool = false
}

@item("lamps:lamp", base: "minecraft:redstone_lamp")
pub struct LampItem {
    pub block: String = "lamps:lamp"
}
```

| Attribut | Registrerar |
| --- | --- |
| `@block(id, template:)` | Ett block som beter sig som `template` (standard `minecraft:stone`). Varje fält är en av dess egenskaper: en `bool` har värdena `false` och `true`, ett heltal värdena i `@range(min, max)`, som ryms i dess typ och inte räknar från en `i32` förbi 2 147 483 647, och en `String` värdena i `@values("a", "b")`, skrivna med gemena bokstäver, siffror och `_`. Varje fälts standardvärde är en literal, och standardvärdena är dess standardtillstånd. Ett block har högst 65 536 tillstånd. |
| `@item(id, base:)` | Ett föremål vars definitionsnycklar är dess fält med sina standardvärden: `max_stack` (`i32`), `components` (en `String` med SNBT för ett compound, som `#"{'minecraft:rarity': 'rare'}"#`), `block`, `base` och `crafting_remainder` (`String`), `can_fit_inside_container` (`bool`), `creative`, `swings` och `breaks_blocks` (`bool`), `use_duration` (`i32`), `callbacks` (en `List<String>` med literaler), `storage`, `reloadable` och `retired` (`bool`). `base` kan vara argumentet i stället för ett fält. Ett fält med ett annat namn eller en annan typ, eller ett värde som servern nekar, som en `max_stack` utanför 1 till 99 eller en `block` eller `base` som inte är ett id, får bygget att misslyckas. |
| `@entity(id)` | En entitetstyp, på samma sätt, med `template` och `display` (`String`), `width`, `height` och `eye_height` (`f32`), `category` (`String`), `tracking_range` och `update_interval` (`i32`), `fire_immune`, `summonable`, `sync_velocity`, `no_gravity`, `no_physics`, `saved`, `solo_rider`, `attached`, `pickable` och `ignore_rider_moves` (`bool`), `pick_item` (`String`), `held` (en `String` med SNBT för en lista med 3 tal), `mob` (en `String` med SNBT för en compound), `data` (en `String` med SNBT för en lista med plats-compounds) och `callbacks` (`List<String>`). Servern kontrollerar en `data`-plats `codec`, och att dess `default` passar den, när den laddar pluginen. |
| `@fluid(id)` | En vätska vars definition är fälten med standardvärden: `block` och `bucket` (`String`), `tick_rate`, `spread` och `slope_distance` (`i32`), `source_conversion` (`bool`), `turns_lava` (`List<String>`), `physics` (`String`: `none`, `water` eller `lava`), `fall_distance` (`f32`) och `translation_key` (`String`, nyckeln som klienten översätter till namnet, som standard blockets). Definitioner för `REGISTRY_FLUID` tar samma nycklar. |

Nycklar som ett fält inte kan ge, som ett blocks `resistance` eller dess redstonesignal i vissa tillstånd, går genom `registry_register` och `block_states_register` i en egen del. Samma lampa, lika sprängtålig som sten och med en redstonesignal på 15 när den lyser:

```calx
import calcite.{AbiError, GlobalCtx, REGISTRY_BLOCK, REGISTRY_ITEM, STATUS_BAD_ARGUMENT}
import calcite.attrs.{plugin}
import calcite.kit.{Part, to_bytes}
import std.nbt.{parse_snbt}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    content: Content
}

pub struct Content {}

impl Part for Content {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let lamp = try ctx.registry_register(REGISTRY_BLOCK, String("lamp"), try nbt(#"{template: "minecraft:redstone_lamp", resistance: 6.0f, item: "lamps:lamp"}"#))
        _ = try ctx.block_states_register(lamp, try nbt(#"{properties: {lit: ["false", "true"]}, states: [{when: {lit: "true"}, weak: 15}]}"#))
        _ = try ctx.registry_register(REGISTRY_ITEM, String("lamp"), try nbt(#"{block: "lamps:lamp", base: "minecraft:redstone_lamp"}"#))
    }
}

fn nbt(snbt: str) -> List<u8> ! AbiError {
    let ok(tag) = parse_snbt(String(snbt)) else fail AbiError { code: STATUS_BAD_ARGUMENT }
    return to_bytes(tag)
}
```

Registrering kräver behörigheten `registries`, som servern beviljar när `plugin.toml` ber om den, om inte operatören nekar den. Med `require-trusted-plugins=true` måste operatören lägga till pluginen i `trusted-plugins` eller bevilja behörigheten ([behörigheter](capabilities-and-budgets.md#capabilities)):

```toml
# plugins/capabilities.toml
[plugins.lamps]
grant = ["registries"]
```

## Anrop {#calls}

De här anropen fungerar bara i den globala instansen medan pluginen laddas. `recipe_register` och `loot_table_add` har egna avsnitt: [recept](#recipes) och [loot-tabeller](#loot-tables).

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | Lägger till en post i ett `REGISTRY_*`-register och returnerar dess handtag. `name` ligger i pluginens namnrymd, dess id: `lamp` och `lamps:lamp` är samma. `definition` är ett NBT-compound med nycklarna nedan. | `missing_capability` utan `registries`. `wrong_phase` efter laddningen. `bad_argument` för ett register som inte finns, ett namn som inte är ett id, ligger i en annan namnrymd eller är reserverat (i `minecraft` eller `calcite`, eller en post som vanilla har), eller en definition som inte är ett NBT-compound eller inte går att läsa, för ett föremål utan `base` utan `modded_clients`, för ett block med en `shown` som inte är ett vanilla-blocktillstånd, och för ett block som en vanilla-klient skulle förutsäga annorlunda än servern har det utan `modded_clients`. `last_error` säger vad som är fel i en definition. `conflict` för ett namn som är upptaget. `budget_exceeded` för en definition som är för stor för anropet. |
| `block_states_register(block, properties)` | Ger ett eget block dess tillstånd och returnerar det första tillståndets id. Resten följer i blandad radixordning, egenskaper i namnordning, den sista ändras snabbast. | `missing_capability`, `wrong_phase` efter laddningen, för ett block vars tillstånd redan har angetts, eller när nästa block har registrerats. `bad_handle` för ett handtag som inte är ett eget block. `denied` för en annan plugins block. `bad_argument` för egenskaper som inte går att läsa, en `shown` som inte är ett vanilla-blocktillstånd, eller, utan `modded_clients`, ett tillstånd som en vanilla-klient skulle förutsäga annorlunda än servern har det. `budget_exceeded`. |

`properties` är ett compound med `properties`, varje egenskaps lista med värden; `default`, standardtillståndets värden; och `states`, en lista med compounds, vart och ett med `when`, egenskapsvärdena som det matchar, och blocknycklarna för ljus, form och signaler som de tillstånden har för sig själva. Egenskapsnamn och värden är ASCII-bokstäver, siffror, `_`, `-`, `.` och `+`, som ett kommando läser utan citattecken. Ett block kan ha upp till 65 536 tillstånd. Värden som räknar upp med ett från en `i32`, som `0`, `1` och `2`, gör en heltalsegenskap, som håller en `i32`, så värden som börjar på eller under 2 147 483 647 och räknar förbi det nekas med `bad_argument`. Ett blocks tillstånd kan också ligga i dess definition under samma nycklar. Ange dem innan nästa block registreras: ett block som inte fått några har ett tillstånd.

`id_resolve` hittar egna poster via namn, som den hittar vanilla-poster.

Ett `calcite.registry_sets.RegistrySet` sparar poster från ett register i den ordning du lade till dem. `add` och `add_entry` ger false för dubbletter. `names` ger en ögonblicksbild. `entries` slår upp namnen för det aktuella anropet.

Använd `from_nbt` och `to_nbt` för predikat som tar ett namn, en lista med namn eller en tagg som `#minecraft:logs`. Taggen bevaras. `contains` kontrollerar de aktuella paketen med `id_in_tag`. Det kan misslyckas under inläsning eller om taggen är okänd. För taggar ger `names` värdet `none` och `entries` ger `unsupported`. `entries` ger `not_found` om en omladdning har tagit bort ett av namnen. `contains` fungerar fortfarande för de andra. I en [liveinstans](live-instance.md) listar `live_tag` vad en tagg innehåller. I ett `"feature"`-anrop kan bara blocktaggar kontrolleras, och en tagg som inte finns innehåller ingenting.

```calx
import calcite.{AbiError, REGISTRY_BLOCK, RegionCtx, RegistryEntry}
import calcite.registry_sets.{RegistrySet}

fn accepts(ctx: RegionCtx, block: RegistryEntry) -> bool ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "minecraft:logs")
    return try logs.contains(ctx, block)
}
```

I en liveinstans av en native plugin expanderar `set.snapshot(ctx)` en tagg i paketens ordning eller kontrollerar en uttrycklig lista i den ordning namnen lades till. Resultatet är ett `RegistrySnapshot` där varje namn förekommer en gång. En tom tagg är giltig. En saknad tagg ger `not_found`, och bytestabeller och dimensioner ger `unsupported`. En ögonblicksbild av en tagg hoppar över inaktiverade föremål och behåller ordningen på övriga poster. För uttryckliga listor fungerar `set.explicit_snapshot(ctx)` i alla omfång, även i WebAssembly.

Hämta antalet med `len()`, gå igenom `names()` eller kontrollera ett sparat namn med `contains_name`. Använd `contains(ctx, entry)` för att kontrollera ett handtag från det aktuella anropet och `entries(ctx)` för att slå upp alla namn på nytt. Om ett uppslag misslyckas får du ingen ofullständig lista. En ögonblicksbild som sparats i liveinstansen behåller namnen efter `/reload`. Ta en ny ögonblicksbild av den ursprungliga mängden för att se ändringarna. `/plugin reload` ersätter liveinstansen och tar bort dess ögonblicksbilder.

`intersection` och `difference` behåller ordningen på vänster sida. `union` lägger till nya namn i den ordning de förekommer på höger sida. Om du blandar register får du `bad_argument` även för tomma ögonblicksbilder.

```calx
import calcite.{AbiError, LiveCtx, REGISTRY_BLOCK}
import calcite.registry_sets.{RegistrySet}

fn available_logs(ctx: LiveCtx, excluded: RegistrySet) -> List<String> ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "logs")
    let all = try logs.snapshot(ctx)
    let skip = try excluded.snapshot(ctx)
    return (try all.difference(skip)).names()
}
```

## Välja djurvarianter {#choosing-animal-variants}

När insticksmodulen har lästs in ger `ctx.synced_entry_name("cat_variant", "black")` svaret `minecraft:black` om posten är aktiv. Uppslaget använder det synkroniserade register som är bundet till anropet. Det räcker inte att filen finns på disken. Ett okänt namn eller ett register utanför den här gruppen ger `not_found`.

Använd `calcite.variants` i en region eller med `whole_world` för att välja [registrerade varianter](live-instance.md#animal-variants) för en befintlig katt, höna, ko, groda, gris, varg eller zombienautilus. `AnimalVariants.read` läser entitetens alla NBT-data. `VariantEdit` kontrollerar de angivna värdena för `skin` och `sound` mot arten innan en enda ändring köas med `world_write`. Grodor och zombienautilusar kan bara få ändrat utseende.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.variants.{Animal, AnimalVariants, VariantEdit}

pub fn black_cat(ctx: RegionCtx, cat: Entity) ! AbiError {
    let current = try AnimalVariants.read(ctx, cat)
    if current.animal != Animal.Cat or current.skin == "minecraft:black" { return }
    try (VariantEdit { skin: some(String("black")) }).apply(ctx, cat)
}
```

Utelämnade fält behåller sina värden. Ett lyckat anrop innebär att ändringen står i kö. Läs djuret igen i ett senare återanrop för att bekräfta resultatet. Ett djur som du har spawnat tidigare i samma anrop kan ännu inte läsas eller ändras och ger `stale_handle`. Ange i stället `variant` i NBT:n till `entity_spawn`.

## Spelhändelser {#game-events}

Använd `ctx.id_resolve(REGISTRY_GAME_EVENT, "minecraft:step")` i valfritt anropssammanhang för att hämta handtaget för ett steg. Skicka det till `ctx.game_event_info` för att läsa räckvidden (`range`) på 16 block och frekvensen (`frequency`) på 1. Det kräver ingen extra behörighet. Ett insticksprogram med en live-instans kan skicka händelsen med `live_game_event`.

Räckvidden avgör vilka chunksektioner servern söker i. Varje lyssnare kontrollerar också sitt eget avstånd. Använd `id_in_tag` för att kontrollera datapaketens aktuella taggar. Frekvensen 0 betyder att händelsen saknar vibrationsfrekvens.

Från API 1.122 kan en plugin ange räckvidd och frekvens för egna händelser. Skicka registret `REGISTRY_GAME_EVENT`, namnet `bell` och följande NBT-sammansättning till `registry_register` vid inläsningen.

```snbt
{notification:{radius:8,frequency:4}}
```

I namnrymden `camp` blir ID:t `camp:bell`. Lägg till detta ID i `data/minecraft/tags/game_event/vibrations.json` i ett datapaket så att sensorerna hör klockan. En live-plugin kan sedan anropa `live_game_event` med detta ID. Efter omladdning gäller taggarna i de nya paketen.

En `radius` på 16 räcker för alla lyssnare i spelet. En sculk-sensor hör upp till 8 block bort, och en kalibrerad sensor, en warden eller en allay upp till 16. En större ger bara servern fler chunk-sektioner att söka igenom. Hos en plugin gjord för ett äldre API blir en sådan `notification` kvar som vanliga data, och servern loggar en varning.

Äldre API-versioner och definitioner utan `notification` reserverar bara namnet. Att läsa inställningarna ger `unsupported` och att skicka händelsen ger `not_found`.

## Effekter och drycker {#effects-and-potions}

Använd `calcite.status_effects` i alla omfång. `EffectType.read(ctx, speed, 1)` (`effect_info`) ger färgen och kategorin för Snabbhet II. Listan `modifiers` visar hur mycket rörelsehastigheten ändras. `potion_effects(ctx, potion, 0.5f32)` ger en `List<ItemEffect>` med halverad varaktighet, avrundad nedåt till hela tickar med minst en tick. Använd `effect(ctx, dose)` för att läsa definitionen med den styrka som dosen har. Anropen använder registerhandtag. De ger ingen effekt och tar inte med anpassade effekter från flaskan.

## Taggfiler {#tag-files}

Använd `calcite.tag_files` för att skriva en tagg i ett datapaket. Spara JSON-innehållet från `tools_file` på sökvägen som funktionen returnerar, `data/garden/tags/item/tools.json`. Ange `TagEntry.id` utan inledande `#`. Använd `tag: true` för att ta med en annan tagg i samma register och `required: false` för att hoppa över en referens som saknas.

```calx
import calcite.{AbiError}
import calcite.pack_entries.{pack_path}
import calcite.tag_files.{TagEntry, TagFile}
import std.json.{Json}

pub fn tools_file() -> (String, Json) ! AbiError {
    let tools = TagFile {
        values: [
            TagEntry { id: "minecraft:shears" },
            TagEntry { id: "minecraft:hoes", tag: true },
            TagEntry { id: "orchard:pruner", required: false },
        ],
    }
    return (try pack_path("tags/item", "garden:tools"), try tools.json())
}
```

`TagFile.read` och `TagFile.json` bevarar ordningen och upprepade referenser i en enskild fil. Utelämnar du namnrymden används `minecraft`. Servern kombinerar paketen i ordning, expanderar nästlade taggar och behåller den första förekomsten av varje post. Använd `replace: true` för att ta bort bidrag från tidigare paket och `live_tag` för att läsa de aktuella medlemmarna.

## Dialoglistor {#dialog-lists}

Använd `calcite.dialog_lists` för att skapa en meny i ett datapaket. Spara det returnerade JSON-värdet i `data/garden/dialog/guide.json` och definiera taggen i `data/garden/tags/dialog/trails.json`. Om din plugin ska ta emot svaret, se [virtuella dialoger](virtual-objects.md#dialogs).

```calx
import calcite.{AbiError}
import calcite.dialog_lists.{DialogList, DialogRef, Dialogs}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn guide_file() -> (String, Json) ! AbiError {
    let trails = DialogList { title: Json.Str("Trails"), dialogs: Dialogs.Tag("garden:trails") }
    let guide = DialogList {
        title: Json.Str("Guide"),
        dialogs: Dialogs.Entries([
            DialogRef.Named("minecraft:server_links"),
            DialogRef.Inline(try trails.json()),
        ]),
        columns: 1,
    }
    return (try pack_path("dialog", "garden:guide"), try guide.json())
}
```

`Dialogs.Tag` tar taggens ID för hela listan utan `#`. `Dialogs.Entries` behåller ordning och upprepningar för dialoger som anges med namn eller skrivs direkt i listan. `DialogList.read` godtar även en tom lista eller ett enskilt mål. `json` skriver ett enskilt mål utan omgivande lista. Namn och taggar utan namnrymd får `minecraft`.

`columns` har standardvärdet 2 och måste vara positivt. `button_width` har standardvärdet 150 och kan vara mellan 1 och 1024. Om `after_action` ska vara `none` sätter du `pause` till false. `DialogList.live` läser den valda paketfilen med hjälp av dess ID. När servern läser in paketen slår den upp ID:n och taggar och kontrollerar formaterad text, åtgärder, innehållselement och inmatningsfält.

`/reload` läser in taggarna igen och behåller dialogdefinitionerna från starten. När du ändrar en dialogfil kan `DialogList.live` läsa den nya versionen. Spelarna får fortfarande den gamla versionen tills servern startas om.

Om du vill visa en lista med [`dialog_show`](virtual-objects.md#pause-screen-dialogs) eller öppna den från Esc-skärmen gör du om JSON till NBT med `to_bytes(parse_snbt("{json}")!)`. `to_bytes` finns i `calcite.kit` och `parse_snbt` i `std.nbt`. Båda anropen godtar upp till 64 nivåer av nästling. En fil i ett datapaket kan ha fler.

## Vad som kan registreras {#what-can-be-registered}

| Register | Definitionsnycklar |
| --- | --- |
| `REGISTRY_BLOCK` | `template`, vanilla-blocket vars beteende det har (standard `minecraft:stone`); `shown`, vanilla-tillståndet som vanilla-klienter får se i dess ställe, som `minecraft:oak_slab[type=top]`; `hardness`, `resistance`, `sound`; `light` och `opacity`, 0 till 15; `collision` och `outline`, listor med lådor `[x0, y0, z0, x1, y1, z1]` i sextondelar av ett block; `support`, också lådor, formen som gäller för det som står på det eller hänger från det (standard kollisionens); `ignite` och `burn`, 0 till 255, hur troligt det är att eld bredvid antänder det och bränner upp det (standard mallens); `weak`, `strong` och `conductor`, dess redstonesignal; `analog`, om en komparator läser det (standard mallens); `loot_table`, vad det släpper (standard den med dess eget id, `<namespace>:blocks/<path>`, om pluginens eller en världs datapaket har den, och annars mallens; `minecraft:empty` för ingenting), och `tool`, om det bara släpper något för rätt verktyg; `push`, vad en kolv gör med det: `push_pull`, `push`, `popped`, `immoveable` eller `ignore_entity`; `bounce`, hur mycket av ett fall det ger tillbaka, 0 till 1; `replaceable`, `random_ticks`; `solid`, om det hindrar rörelse, så att regn stannar på det och mobbar räknar det som toppen av en kolumn (standard om det har en `collision`); `suffocates`, om någon med huvudet i det kvävs, `burns`, om lava sätter eld på det, och `map_color`, numret på dess färg på kartor (standard mallens för var och en); `skylight`, om himlens ljus faller helt igenom det, `occludes`, `shape_occludes` och `occlusion`, sidorna det täcker som bitar i riktningarnas ordning, som är hur det döljer ljus och sina grannar (standard mallens); `fluid`, vätskan i det, och `fluid_level`, 0 för en källa, 1 till 7 allt mindre och 8 för fallande; `air`; `fall_damage`, andelen av ett fall på det som är kvar att skada, 0 till 1; `landing_particles`, om det som landar på det rör upp dess damm (standard true); `friction`, hur halt det är; `passes_power`, om det för vidare kraften runt sig där det är en `conductor` (standard true); `wire`, sidorna som redstonetråd ansluter till det från, 1 skiftat med riktningen från tråden till det (0 ner, 1 upp, 2 norr, 3 söder, 4 väster, 5 öster) och 64 för tråd ett block högre eller lägre; `pathfindable`, om mobbar hittar vägar genom det; `picked`, föremålet som det plockas som; `absorbs`, de typer av kastade föremål, som `minecraft:egg`, som försvinner när de träffar det utan att något annat händer; `no_flow`, axeln, `x` eller `z`, som en vätska ovanför det inte rinner längs, eller tre steg från -1 till 1 till blocket vars `no_flow` det tar; `plain_rail`, om det är en räls som bara gör det alla rälsar gör, vad dess mall än gör därutöver; `door`, om det är en `wooden` dörr, en `iron` dörr eller en `trapdoor` för mobbar, vindladdningar och stegar, som går efter dess `open`, `half`, `facing` och `powered` och låter dess plugin öppna det, dess återanrop `open`; `collision_for`, ett compound med dess kollision för en `player`, ett `item` och en `minecart` där den är en annan för dem; `scaffold`, om dess kollision bara gäller det som är ovanför det och inte är på väg ner, som byggnadsställningars, där smygande klättrar ner; `counts_as`, nyckeln i dess blockentitets sparade data till blocktillståndet (`{id, properties}`) som det räknas som i sitt ställe för hur halt, hårt, högljutt och explosionståligt det är, vad som gräver det, hur det dämpar ett fall, vad bossar förstör och om det stärker ett förtrollningsbord; `turned`, `left_right` och `front_back`, [vad dess tillstånd blir](#blocks-that-turn) när en struktur vrider eller speglar dem; `own_shape`, om pluginen ger enskilda block egna lådor med `live_block_boxes` (standard false), som bara är deras kontur där `collision` är tom; `weathers`, blocket som det vittrar till slumpmässigt, som koppar gör, `age`, hur vittrat det är, 0 till 3, och `waxed`, blocket som en vaxkaka gör det till; `block_entity`, och `has_block_entity`, false för tillstånd utan den; `container`, om trattar, utmatare och tillverkare lägger stackar i det och tar ut dem, som dess plugins liveinstans svarar på `container_read`; `item`, föremålet som det är, som en spelare som plockar det får och som dubblar en platta av det (standard det första egna föremålet vars `block` det är; utan ett har det inget); och dess tillstånd. |
| `REGISTRY_ITEM` | `max_stack`, 1 till 99 (standard 64); `components`, datakomponenterna som varje stack har om den inte säger annat; `block`, blocket som det placerar där dess plugin inte själv tar användningen, enligt reglerna för det blockets `template`: en platta dubblas, trappor vrids, en mur ansluter och en dörr får sin övre halva; `base`, vanilla-föremålet som vanilla-klienter får se i dess ställe; `creative`, om en kreativ spelare kan skapa det (standard true); `use_duration`, hur många tickar en användning av det varar, minst 1 (standard det som dess komponenter säger); `crafting_remainder`, föremålet som ett av det lämnar kvar vid tillverkning, bryggning eller som bränsle; `can_fit_inside_container`, om det får läggas i ett behållarföremål som en shulker-låda, standard false när dess block är en shulker-låda och true annars; `swings`, false där armen på spelaren som håller det är stilla; `breaks_blocks`, false där en spelare inte bryter något block med det i huvudhanden; `callbacks`, en lista med `use_tick`, `finish`, `release`, `stacked_on`, `stacked_on_me` och `dispense`. |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`, `persistent`, `synced`; `predicate`, ett föremålspredikat som följer med det, för kommandon och paket: `id`, dess namn i `minecraft:data_component_predicate_type`, `field`, fältet i kodekens post som det jämför med värdet det får, och `default`, det fältets värde för en stack utan komponenten. |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks`, blocken som den kan finnas vid; `ticks`; `sync`, om ändringar skickas till chunkens spelare. |
| `REGISTRY_ENTITY_TYPE` | `mob`, som [gör den till en mobb](entities.md#mobs); `template`, vanilla-typen som visas för klienter utan den egna typen; `width` och `height`, var och en ändlig och 0 eller mer (0 gånger 0 som vanillas `marker`), och `eye_height`; `category`; `tracking_range` i chunkar och `update_interval` i tickar; `fire_immune`, `summonable`; `sync_velocity`, om dess rörelse skickas när den ändras (standard true); `no_gravity`; `no_physics`, om den går genom block när dess plugin flyttar den; `held`, `[x, y, z]`, var det som den rider på håller den, från dess fötter; `saved`, om den sparas med sin chunk, även det som rider på den (standard true); `solo_rider`, om en spelare som är ensam på den tar med den när de lämnar, som från en häst, i stället för att lämna den i dess chunk (standard true); `attached`, om den hänger på ett block som en tavla gör: en kolv, en shulker eller något annat som flyttar eller knuffar den anropar dess `hurt` med `minecraft:generic_kill` i stället för att flytta den, och en explosion som lämnar block i fred eller kommer från något i vatten når den inte (standard false); `pickable`, om pilar och andra projektiler, fiskekrokar och spjut träffar den, efter dess box, och anropar dess `hurt` när de gör skada (standard false); `ignore_rider_moves`, om det som klienten för en spelare som rider på den säger om var den är inte har någon verkan, för ett fordon som varje klient flyttar själv medan pluginen bestämmer var det är: utan den loggas en position mer än ett block bort och den rätta skickas tillbaka. Med den räknas en annan position än serverns bara som att spelaren gör något, för tidsgränsen för inaktivitet (standard false); `pick_item`, föremålet som en spelare får som plockar den med mittenknappen på musen; `data`, dess egna synkade dataplatser. |
| `REGISTRY_FLUID` | `block`, dess vätskeblock, vars egenskap `level` säger hur mycket det är av den, 0 för en källa, 1 till 7 allt mindre och 8 för fallande (utan den rinner den inte); `bucket`, dess hink, som spelare och dispensrar tömmer och fyller; `tick_rate`, tickarna mellan dess steg (standard 5); `spread`, hur långt den rinner på plan mark, 1 till 8 (standard 4; av avstånden från 4 till 6 har vanillas regler inget, så de blir 3; vattnets är 7); `slope_distance`, hur långt den letar efter en väg ner, 1 till 8 (standard 4); `source_conversion`, om två källor gör en tredje (standard true); `turns_lava`, två blocktillstånd, som `minecraft:oak_log[axis=x]`, som en lavakälla och rinnande lava bredvid den blir; `physics`, hur det som är i den rör sig: `none`, som i luft (standard), `water`, så att det simmar, flyter och drunknar som i vatten, eller `lava`, så att det bromsas som i grund lava och inte brinner, och föremål sjunker; `translation_key`, nyckeln som klienten översätter till namnet (standard blockets, `block.<namespace>.<path>`); och `fall_distance`, andelen av ett fall som är kvar efter varje rörelse i den, 0 till 1 (standard 0 för `water`, 0.5 för `lava`, 1 för `none`). En annan vätska rinner bara in på dess plats om dess block är i blocktaggen `minecraft:washed_away_by_fluids`, som vatten och lava är, vilket pluginens datapaket lägger till. Det finns plats för 29 vätskor, alla pluginers tillsammans. |
| `REGISTRY_MENU` | `slots`, `screen`. |
| `REGISTRY_PARTICLE_TYPE` | `always_show`, `codec`. |
| `REGISTRY_GAME_EVENT` | Valfri `notification` med exakt två heltal, `radius` från 0 till 128 och `frequency` från 0 till 15. Med dessa inställningar får hela ID:t vara högst 256 byte. |
| `REGISTRY_SOUND_EVENT` | `range`, det fasta avståndet som det hörs på. |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`. |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec`; `fallback`, en vanilla-argumenttyp (standard `brigadier:string`). |
| `REGISTRY_MOB_EFFECT` | `category`, `beneficial`, `harmful` eller `neutral`; `color`, `0xRRGGBB`; `instant`. `modifiers` är en lista över det den ändrar så länge den varar, var och en med `attribute`, ett vanilla-attribut som bara får stå en gång, `amount` som mängd per nivå och `operation`: `add_value` (standard), `add_multiplied_base` eller `add_multiplied_total`. Allt annat den gör sköter pluginen. Spelare och mobbar behåller den när de sparas, och `/effect` ger den med dess ID. En klient får bara veta om den när en ommappning innehåller den. |
| `REGISTRY_MAP_DECORATION_TYPE` | `asset_id`, dess sprite i klientens `map_decorations`-atlas (standard dess eget id); `show_on_item_frame`, om den ritas på en karta i en ram (standard false); `track_count`, om den räknas mot de 256 dekorationer som en karta kan ha innan den inte tar emot fler fanor (standard false). Märken av den sätts på kartor med [`live_map_mark`](live-instance.md#marks-on-maps). En klient utan den får dem inte skickade. |

Nycklar som en post inte har får sina standardvärden, och nycklar som värden inte känner till behålls. Block och entitetstyper tar också `callbacks`, metoderna som deras plugin hanterar åt dem, nedan. Biomer, dimensionstyper och skadetyper behåller definitionen oförändrad, alltså innehållet som posten skulle ha i ett datapaket. Ta med alla nycklar i vanillas fil som klienter läser, annars kan en klient inte ansluta. Värden kontrollerar [förtrollningar](#enchantments) med samma kodek som för datapaket.

Skadetyper från insticksprogram kommer efter typerna från de valda paketen. Ett paket kan ta med `frost:chill` i `data/minecraft/tags/damage_type/is_freezing.json`. Taggen och den registrerade definitionen används från första träffen. Ett paket och ett insticksprogram kan inte definiera samma typ.

När föremål staplas eller måste matcha exakt jämför servern ett insticksprograms datakomponenter utifrån de lagrade NBT-värdena. Ett insticksprogram kan till exempel skilja mellan `"red"` och `"#FF5555"` i ett fält som heter `color`. I `minecraft:custom_name` räknas båda fortfarande som samma textfärg.

Ett block vars definition har `container` är också bara nåbart av en annan plugins live-instans när definitionen har `container_shared: 1b`; utan den ger anropen `not_found` och blockets instans tillfrågas inte, medan trattar, utmatare och tillverkare fortfarande når det.

Ett block vars definition har `storage: 1b` låter andra plugins instanser nå dess resurslager med `live_storage_read` och `live_storage_move` och en `StorageKind`: föremål, vätska eller energi. Dess instans svarar på `storage_read` och `storage_move`, och svarar ingenting för typer den inte stöder. Utan `storage` ger sådana anrop `not_found`, och blockets instans tillfrågas inte. Det platsbaserade gränssnittet `container` är fortfarande separat, för trattar och inventarier. Ett plugin på anroparens sida kan använda de typade lagren i [`calcite.transfer`](live-instance.md#containers-and-stacks).

Ett föremåls definition kan också ha `storage: 1b`. Då kan andra plugins instanser läsa och ändra vad det innehåller med `live_item_storage_read` och `live_item_storage_move`. Se [Live-instanser](live-instance.md#containers-and-stacks).

### Biomer och dimensionstyper {#biomes-and-dimension-types}

Världarna känner till ett plugins poster i `REGISTRY_BIOME` och `REGISTRY_DIMENSION_TYPE` på samma sätt som vanillas. [`world_create`](worlds-and-blocks.md) tar en dimensionstyp från pluginet. Skrivning av sektioner, redigeringar, leverantörer för världsgenerering, `/fillbiome` och `/locate biome` tar dess biomer, och de sparas med chunkarna efter namn.

```calx
_ = try ctx.registry_register(REGISTRY_BIOME, String("maze"), try nbt(#"{temperature: 0.8f, downfall: 0.4f, has_precipitation: 0b, effects: {water_color: 4159204}, attributes: {"minecraft:visual/fog_color": "#c8b45a"}}"#))
_ = try ctx.registry_register(REGISTRY_DIMENSION_TYPE, String("level"), try nbt(#"{min_y: 0, height: 128, logical_height: 128, has_skylight: 0b, has_ceiling: 1b, has_fixed_time: 1b, has_ender_dragon_fight: 0b, ambient_light: 0.5f, coordinate_scale: 1.0d, infiniburn: "#minecraft:infiniburn_overworld", monster_spawn_light_level: 0, monster_spawn_block_light_limit: 0, attributes: {}}"#))
```

- `min_y` och `height` måste vara multiplar av 16, och världen måste ligga mellan -2032 och 2032. Annars öppnas inte världen.
- Vanillas generatorer placerar inte ett plugins biom. Det är pluginet som sätter in det i en värld.
- Utan pluginet har en chunk som sparats med dess biom `minecraft:plains` där.
- Nämn inte någon av dem i en tagg i ett datapaket. Taggarna laddas före de här posterna, så servern startar inte.

### Block som vrids {#blocks-that-turn}

En struktur som placeras vriden eller speglad, av `/place`, ett strukturblock, ett pusselblock eller världsgenereringen, och `blocks_transform` vrider och speglar tillstånden hos vanillas block. En plugins block förblir som det är om inte dess definition säger vilket av dess tillstånd vart och ett blir:

| Nyckel | Efter |
| --- | --- |
| `turned` | Ett kvarts varv medurs. Ett halvt varv är två av dem, och ett kvarts varv moturs tre. |
| `left_right` | Spegling från vänster till höger: norr och söder byter plats. |
| `front_back` | Spegling framifrån och bak: öster och väster byter plats. |

Var och en är en heltalsarray med ett tal för vart och ett av blockets tillstånd, i den ordning som `block_states_register` ger dem, 0 för det första. Ett block som vetter mot `north`, `east`, `south` eller `west`, i den ordningen:

```
{properties: {facing: ["north", "east", "south", "west"]}, turned: [I; 1, 2, 3, 0], left_right: [I; 2, 1, 0, 3], front_back: [I; 0, 3, 2, 1]}
```

En lista av en annan längd, eller med ett tal som inte är ett av blockets tillstånd, nekas med `bad_argument`: av `registry_register` där definitionen har `properties`, och annars av `block_states_register`. Ett block som aldrig får tillstånd vrids inte.

## Förtrollningar {#enchantments}

Med `registries` kan du registrera en `Enchantment` vid inläsning eller skicka datapaketets fält som NBT till `registry_register(REGISTRY_ENCHANTMENT, ...)`. Servern kör de vanilla-effekter i `effects` som den stöder. Använd en händelsehanterare i pluginen för att ge en egen statuseffekt. Här använder pluginen även `events` och `world_write` för att ge en erfarenhetspoäng per nivå vid varje attackförsök, även när målet inte tar skada.

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.enchantments.{Enchantment, level_on}
import calcite.kit.{Event, Part}

@plugin(id: "runes", api: "1.42")
pub struct Runes {
    start: Start
    study: Study
}

pub struct Start {}

impl Part for Start {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        let edge = Enchantment {
            id: "runes:edge",
            title: "Edge",
            supported: ["#minecraft:swords"],
            slots: ["mainhand"],
            max_level: 3,
            exclusive: ["minecraft:sharpness"],
        }
        _ = try edge.register(ctx)
    }
}

@on("player_attack_entity")
pub fn study(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let slot = try ctx.player_selected_slot(player)
    let held = try ctx.inventory_get(try ctx.player_inventory(player), slot)
    let level = try level_on(ctx, held, "runes:edge")
    if level > 0 { try ctx.player_give_experience(player, level) }
}
```

Prova `/enchant @s runes:edge 2` med ett svärd i handen. `level_on` läser aktiva nivåer, `stored_in` läser lagrade nivåer och `book` skapar en förtrollad bok. `Levels.of` väljer komponenten för en `ItemEdit`. Med `Levels.set` tar 0 bort förtrollningen och 1 till 255 anger nivån utan kontroll av vanliga gränser och konflikter. Använd `Levels.put` innan du bygger stapeln.

Efter inläsning kan du kontrollera föremålstypen med `supports(ctx, id, edit.item_id())` ([`enchantment_supports`](api/inventory.md#enchantment_supports)) från `calcite.enchantments`. Lägg till `primary: true` för att kontrollera om föremålet är ett av de primära. Vid nivåbaserat urval hoppas den kontrollen över för en vanlig bok (`minecraft:book`). `conflicts(ctx, a, b)` ([`enchantment_conflicts`](api/inventory.md#enchantment_conflicts)) kontrollerar båda riktningarna och räknar en förtrollning som oförenlig med sig själv. Använd `levels.conflicts(ctx, id)` för aktiva eller lagrade nivåer. Ett okänt namn ger ett fel även om en annan konflikt redan har hittats.

`preview(ctx, edit, 20, 42)` ([`item_enchantment_preview`](api/inventory.md#item_enchantment_preview)) ger en fristående `List` med par (fullständigt förtrollnings-ID, nivå) i den ordning de valdes för kostnaden 20 och fröet 42. Urvalet använder stapelns `enchantable`-värde och `minecraft:in_enchanting_table`. Ange `tag: ""` för alla förtrollningar. En saknad tagg ger ett fel. Listan är tom om ingen förtrollning uppfyller kraven. För en vanlig bok visar urvalet vilka nivåer som kan lagras. Kontrollera befintliga nivåer separat innan du kombinerar dem. Förhandsvisningen lämnar föremålet, inventariet, erfarenheten och spelarens frö oförändrade. Förhandsvisningen slutar före förtrollningsbordets sista steg. Om bordet väljer flera förtrollningar för en vanlig bok tar det slumpmässigt bort en av dem. Om någon återstår väljer det en ledtråd.

Vanilla-klienter får posten vid konfigurationen. Lägg till dess ID i `#minecraft:in_enchanting_table` i ett datapaket för att erbjuda förtrollningen vid bordet. Behåll samma ID efter omstart. Ett dubblerat ID i ett paket stoppar inläsningen, och en omladdning kan inte ta bort en förtrollning.

En förtrollning kan hänvisa till föremål, block, entitetstyper, ljud och statuseffekter som en plugin registrerar senare. I kopian som skickas till en vanilla-klient utelämnar servern de effekter som klienten inte kan läsa. Om en referens fortfarande saknar mål när paketen har lästs in varnar Calcite och hoppar över den berörda delen. Från API 1.56 kan du kontrollera `last_error` efter `bad_argument` för en ogiltig definition. Äldre pluginer, även de för 1.0, kan fortfarande skicka noll byte eller valfri sammansatt NBT-tagg. Calcite behåller läsbara fält, använder standardvärden för resten och varnar en gång per berörd definition.

Om pluginen eller paketet saknas vid start behåller ett känt föremål giltiga egna nivåer i `calcite:inactive_enchantments` i stapelns rot, separat från `custom_data`. När definitionen är tillbaka återställer den vanliga kodeken nivåerna när det sparade föremålet läses eller när en plugin lämnar tillbaka en stapel från sitt förråd. En uttrycklig borttagning av komponenten har företräde. Annars gäller den aktuella nivån framför en sparad nivå med samma ID.

Från API 1.56 kan `ItemEdit` och `inventory_set` bevara fältet vid kopiering av en stapel. En ny stapel saknar fältet. För äldre API-versioner döljer Calcite fältet vid läsning av inventariet och i händelsernas föremålsfält. Calcite kan behålla nivåerna om pluginen läser stapeln och skriver en motsvarande ändring till samma plats i samma anrop. Vid kopiering till en annan plats kan nivåerna gå förlorade. Säkerhetskopiera innan du tar bort föremålstyper eller byter till en äldre server.

## Återanrop {#callbacks}

Värden anropar pluginen som registrerade ett eget block eller en egen entitetstyp för varje återanrop som dess `callbacks` listar, med anropstypen `callback`. Målet är typens registerposthandtag, och indata är återanropets bit som en little-endian `u32`, sedan dess layout.

| Återanrop | Anropas | Svar |
| --- | --- | --- |
| Block `neighbor` | Efter mallens, när ett block bredvid det ändras. | En fördröjning, eller ingenting. |
| Block `tick` | Efter mallens, när en tick som schemalagts för det kommer. | En fördröjning, eller ingenting. |
| Block `random_tick` | Efter mallens, när det tickar slumpmässigt. Dess tillstånd tickar slumpmässigt om inte ett tillstånd säger annat. | En fördröjning, eller ingenting. |
| Block `place` | Efter mallens, när det placeras. | En fördröjning, eller ingenting. |
| Block `use` | Före mallens, när en spelare använder det. | 1 när pluginen hanterade det, så att mallens användning inte körs, eller ingenting. |
| Block `break` | Efter mallens, när en spelare bryter det utanför kreativt läge med något som skördar det, där vanillas `playerDestroy` körs. | Ingenting. |
| Entitet `tick` | Efter dess egen tick, när dess tur slutar. | Ingenting. |
| Entitet `physics` | Efter `tick`, med var entiteten är och hur den rör sig. | En `Vec3`, rörelsen som den ska flyttas med, där varje axel är ändlig och högst 10 block. Servern stoppar den vid block. Om ingenting returneras står den still. |
| Entitet `interact` | Före standardbeteendet, när en spelare använder den. | 1 när pluginen hanterade det, så att standardbeteendet inte körs, eller ingenting. |
| Entitet `collide` | När en annan entitet överlappar den. Ingen av dem knuffas. | Ingenting. |
| Entitet `hurt` | När den träffas, efter en eventuell stridsleverantör, med skadetypen, anfallaren och mängden. | 1 för att ta träffen. 0 eller ingenting ignorerar den, så en typ utan det här återanropet kan inte skadas. |
| Block `remove` | När ett annat block tar dess plats. | Ingenting. |
| Block `shape` | Efter mallens, när ett block bredvid det ändrar form. | Ingenting. |
| Block `inside` | När en entitets låda är i blockets utrymme, en gång per tick. | Ingenting. |
| Block `land` | För varje rörelse som en entitet gör medan den står på det. | Ingenting. |
| Block `step_on` | Varje tick som en entitet är på marken på det. | Ingenting. |
| Block `fall_on` | När en entitet landar på det efter ett fall, innan fallet skadar den eller, för en gruvvagn, dess passagerare. | 1 så att det inte skadar, eller ingenting, vilket överlåter det åt blockets `fall_damage` eller det som det räknas som med `counts_as`. Det ändrar ingenting för ett fallande block, eller för en TNT-gruvvagn som exploderar. |
| Block `projectile` | När en projektil träffar det. | Ingenting. |
| Block `minecart` | När en gruvvagn åker längs det, där det är en räls. | Ingenting. |
| Block `neighbor_changed_entity` | När det som en komparator läser av blocket bredvid ändras, som en behållares stackar. | Ingenting. |
| Block `before_break` | Innan en spelare bryter det, även i kreativt läge. Blocket och dess blockentitet är fortfarande kvar. | 1 för att blocket ska vara kvar, eller ingenting. |
| Block `pick` | När en spelare plockar det, i stället för dess `picked`-föremål. | Stacken som det plockas som, med dess längd före som en little-endian `u32`, eller ingenting för ingen. |
| Block `drops` | I stället för dess loot table, innan det släpper något. När en spelare bryter det är blocket och dess blockentitet fortfarande kvar. | Stackarna att släppa, var och en med sin längd före som en little-endian `u32`. |
| Föremål `use_tick` | Varje tick som en spelare fortsätter använda det. | Ingenting. |
| Föremål `finish` | När dess användning har varat alla sina tickar. | 1 när pluginen gjorde det som det gör, eller ingenting för att förbruka det som dess `minecraft:consumable` säger. |
| Föremål `release` | När spelaren släpper det före dess. | 1 där det gjorde något, eller ingenting. |
| Föremål `stacked_on` | När en spelare klickar på en plats med det på markören. Kreativa spelares klick i sitt eget inventarie sker på klienten. | Vad platsen och sedan markören håller i stället, varje stack med sin längd före som en little-endian `u32`, eller ingenting för klickets egen effekt. |
| Föremål `stacked_on_me` | När en spelare klickar på platsen det ligger i, och markörens stack inte tog klicket. | Som `stacked_on`. |

En fördröjning är en little-endian `u32` på 1 till 72000 tickar varefter blocket tickar igen, om det fortfarande har samma tillstånd då. Varje annat svar får anropet att misslyckas, och ett anrop som misslyckas ändrar ingenting.

Anropen körs på ticktråden, i blockets eller entitetens region, på tickbudgeten, och kan läsa sin regions block med `block_get`, `blocks_read` och `world_top_y`, sätta dem med `block_set` och `blocks_write`, och använda [entitetsanropen](entities.md#calls) på det som finns där. Det som de sätter ställs i kö bakom anropen som redan väntar. `use`, `before_break`, `break`, `interact`, och `fall_on` och `drops` där en spelare faller och gräver, körs när spelaren agerar. Det som en entitet gör med ett block i sin tick, `inside`, `land`, `step_on`, `fall_on` och `minecart`, anropas efter att entiteterna i dess värld har tickat, i den ordning de tickade. Ett blocks andra återanrop ställs i kö i dess nivå och anropas när steget som orsakade dem slutar, som en schemalagd tick eller en spelares paket, i den ordning de kom, och anropen som de orsakar ställs i kö bakom dem. En kedja som är mer än 512 anrop lång stoppas där, och servern loggar vad den hoppade över.

I en plugin med behörigheten `live` går de här anropen till dess [liveinstans](live-instance.md#what-a-change-sets-off), kan använda `live_*`-funktionerna och räknas inte på tickbudgeten.

Med SDK:n tar `@block` och `@entity` ett `on_`-argument för varje återanrop, som namnger funktionen det anropar, och lägger till återanropet i `callbacks`:

```calx
import calcite.{BlockPlaceCall, BlockTickCall, BlockUseCall, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{block}

@block("lamps:lamp", template: "minecraft:redstone_lamp", on_use: "lamp_use", on_place: "lamp_place", on_tick: "lamp_tick")
pub struct Lamp {
    pub lit: bool = false
}

// A use on the lamp's top face is the plugin's; any other is the redstone lamp's.
fn lamp_use(ctx: RegionCtx, call: BlockUseCall) -> bool ! AbiError {
    if call.face != 1 {
        return false
    }
    try ctx.log(LOG_LEVEL_INFO, "lamp used at {call.x} {call.y} {call.z}")
    return true
}

// A placed lamp ticks a second later, and each tick schedules the next.
fn lamp_place(_ctx: RegionCtx, _call: BlockPlaceCall) -> u32 ! AbiError {
    return 20
}

fn lamp_tick(ctx: RegionCtx, call: BlockTickCall) -> u32 ! AbiError {
    try ctx.log(LOG_LEVEL_INFO, "lamp ticked at {call.x} {call.y} {call.z}")
    return 20
}
```

Ett blocks funktioner `on_neighbor`, `on_tick`, `on_random_tick` och `on_place` returnerar en fördröjning, 0 för ingen; `on_use` och en entitets `on_interact` returnerar om de hanterade användningen; `on_break` och en entitets `on_tick` och `on_collide` returnerar ingenting. En entitets `on_physics` returnerar en `Vec3?`, och dess `on_hurt` om den tar träffen.

Ett irrbloss som svävar uppåt 0,02 block per tick och tål allt utom magi:

```calx
import calcite.{EntityHurtCall, EntityPhysicsCall, RegionCtx, RegistryEntry, Vec3}
import calcite.attrs.{entity, plugin}

@plugin(id: "wisps", name: "Wisps", version: "0.1.0")
pub struct Wisps {
    wisp: Wisp
}

@entity("wisps:wisp", on_physics: "wisp_move", on_hurt: "wisp_hurt")
pub struct Wisp {
    pub template: String = "minecraft:interaction"
    pub width: f32 = 0.0f32
    pub height: f32 = 0.0f32
    pub eye_height: f32 = 0.0f32
    pub summonable: bool = true
    pub data: String = #"[{name: 'width', index: 8, serializer: 3, codec: 'float', default: 1.0f}, {name: 'height', index: 9, serializer: 3, codec: 'float', default: 1.0f}]"#
}

fn wisp_move(_ctx: RegionCtx, call: EntityPhysicsCall) -> Vec3? ! AbiError {
    return some(Vec3 { x: call.vx, y: 0.02, z: call.vz })
}

fn wisp_hurt(ctx: RegionCtx, call: EntityHurtCall) -> bool ! AbiError {
    return (try ctx.id_name(RegistryEntry { raw: call.damage_type })) == "minecraft:magic"
}
```

Ett eget block namnger sin blockentitetstyp i `block_entity`. Med `ticks: 1b` på den typen får dess registrerande plugin ett återanrop varje tick som blockentiteten kan ticka, i blockentitetsordning. Målet är blockentitetstypens posthandtag; indata är `BLOCK_CALLBACK_TICK` följt av `BlockTickCall`, och svaret måste vara tomt. Använd `block_entity_nbt_read` och `block_entity_nbt_merge` för dess sparade data. Med `sync: 1b` (standard) skickas ändrad data och initial chunkdata till klienter som har en ommappning eller en vanilla-vy av typen.

## Arketyper för svavelkuber {#sulfur-cube-archetypes}

Använd `calcite.sulfur` för att beskriva vad som händer när en svavelkub sväljer ett block. Spara JSON från `cube_file` på den returnerade sökvägen i datapaketet. `Archetype.read` tar emot JSON direkt. `Archetype.live` använder `live` för att läsa filen från det valda paketet med högst prioritet och returnerar `not_found` om den saknas.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.pack_entries.{pack_path}
import calcite.sulfur.{Archetype, Items, KnockbackModifiers, SoundSettings}
import std.json.{Json}

pub fn cube_file() -> (String, Json) ! AbiError {
    let cube = Archetype {
        items: Items.Entries(["minecraft:blue_wool"]),
        buoyant: true,
        knockback_modifiers: KnockbackModifiers { horizontal_power: 0.4f32, vertical_power: 0.2f32 },
        sound_settings: SoundSettings { push_sound_impulse_threshold: 0.1f32, push_sound_cooldown: 0.5f32 },
    }
    return (try pack_path("sulfur_cube_archetype", "cubes:blue"), try cube.json())
}

pub fn floats(ctx: LiveCtx) -> bool ! AbiError {
    let cube = try Archetype.live(ctx, "cubes:blue")
    return cube.buoyant
}
```

`Items.Tag` tar ett taggnamn utan inledande `#`. Den separata föremålstaggen `#minecraft:sulfur_cube_swallowable` styr vilka föremål kuben kan svälja. Flera arketyper kan gälla för samma föremål.

`ExplosionSettings.fuse` är ett positivt antal tick. `SoundSettings.push_sound_cooldown` anges i sekunder. Använd `DamageAmount` för fast kontaktskada, likformig fördelning, begränsad normalfördelning eller trapetsfördelning. `location_based_effects` bevarar JSON för varje effekt och dess valfria villkor. Servern kontrollerar innehållet och registerreferenserna när paketet läses in.

## Skadetyper {#damage-types}

Använd `calcite.damage_types` för att skapa ett datapaket. Spara JSON-innehållet från `frost_file` på sökvägen som funktionen returnerar, `data/bells/damage_type/frost.json`. När servern har läst in paketet kan du skicka `bells:frost` till `live_entity_hurt`. Fältet `message_id` är suffixet i översättningsnyckeln för dödsmeddelandet.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.damage_types.{DamageEffect, DamageScaling, DamageType}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn frost_file() -> (String, Json) ! AbiError {
    let frost = DamageType {
        message_id: "bells.frost",
        scaling: DamageScaling.Never,
        exhaustion: 0.25f32,
        effects: DamageEffect.Freezing,
    }
    return (try pack_path("damage_type", "bells:frost"), try frost.json())
}

pub fn frost_cost(ctx: LiveCtx) -> f32 ! AbiError {
    let frost = try DamageType.live(ctx, "bells:frost")
    return frost.exhaustion
}
```

`DamageType.read` läser JSON och `DamageType.live` läser den valda filen i datapaketet. Ingen av funktionerna ändrar registret. `exhaustion` måste kunna uttryckas som ett ändligt `f32`-värde. `DamageType.json` utelämnar `effects` och `death_message_type` när de har standardvärdena `hurt` och `default`. Taggar för skadetyper hör hemma i separata filer.

## Klienter {#clients}

Biomer, dimensionstyper, förtrollningar och skadetyper är synkroniserade register: servern skickar dem till varje klient när den konfigureras, och egna poster läggs till i det som skickas.

De andra registren skickas inte i konfigurationen. Block, föremål med en `base` och entiteter med en `template` har vanilla-vyer. Kommandoträd namnger en egen argumenttyps `fallback` i dess ställe. En moddad klient kan använda sina egna id:n genom en anslutnings [ommappning](raw-packets.md#registry-remapping).

### Block på vanilla-klienter {#blocks-on-vanilla-clients}

Varje eget blocktillstånd skickas som ett vanilla-tillstånd: tillståndet som dess `shown` namnger, eller som standard mallens tillstånd med samma värden på egenskaperna som båda har. Egenskaper som en `shown` utelämnar får det egna tillståndets värden där det visade blocket har dem. En blockentitet av en egen typ skickas som vanilla-typen för blocket som dess block visas som, där de alla visas som samma, och skickas annars inte.

En egenskap med samma namn som en av mallens ger varje tillstånd beteendet hos mallens matchande tillstånd: ett block med `minecraft:redstone_lamp` som mall och en `lit`-egenskap ger ljus 15 när det lyser, och ett med `minecraft:oak_door` som mall och dörrens egenskaper har dörrens form i varje tillstånd. Ett värde som mallens egenskap inte har får mallens standardvärde. Nycklar som definitionen anger vinner över mallens.

En vanilla-klient förutsäger en del av vad ett block gör: dess kollisions- och konturformer, dess ljus och opacitet, dess vätska, om det är ersättningsbart, dess hårdhet och vad det gör att använda det. Servern nekar ett block vars tillstånd skiljer sig från dess visade tillstånd i något av dessa om inte pluginen har `modded_clients`, eftersom en vanilla-klient skulle kollidera med, ljussätta, bryta eller använda det annorlunda än servern gör. Ett block med ett `use`-återanrop kan inte visas som ett block vars användning klienten förutsäger, som en kista eller en dörr. Ett block som behåller mallens användning behöver varje egenskap i mallen, med mallens värden i samma ordning. Ett block som visas som ett vars form en klient flyttar efter var det står eller vad som ligger på det, som en blomma, bambu, byggnadsställning eller pudersnö, nekas också, eftersom servern inte flyttar ett eget blocks form. Ljud, redstonesignaler, sprängtålighet och slumpmässiga tickar förutsägs inte och kan skilja sig. En `shown` som inte är ett vanilla-blocktillstånd nekas med eller utan `modded_clients`.

Blocktaggar och statistik som en vanilla-klient får skickade utelämnar egna block. En anslutning med en egen ommappning av block, och varje anslutning medan en plugin mappar om block för servern, får de ommappade id:na skickade i stället. En värld sparar egna block via id, och en server utan pluginen läser dem som luft.

Sätt `display` på en block- eller entitetsdefinition till ett id för en föremålsmodell som `lamps:lamp`. Med `@block` använder du `display: "lamps:lamp"`; med `@entity` använder du ett `display`-fält och en `template`. Ta med `assets/lamps/items/lamp.json` i den pluginens resurspaket. Bara vanilla-åskådare som lyckas läsa in det serverade paketet ser den extra föremålsvisningen, centrerad på blocket eller följande entiteten. Mallen avgör fortfarande kollision och träffytor. Visningen sparas inte och går inte att interagera med.

### Föremål på vanilla-klienter {#items-on-vanilla-clients}

Ett föremåls `base` är ett vanilla-föremål som inte är luft, och varje klient får en stack av föremålet skickad som en stack av dess bas: föremålets egna komponenter över basens, med `custom_data` som håller `"calcite:item"` satt till föremålets id. Så stacken har föremålets namn, stackstorlek och andra komponenter, och ser ut som sin bas. Ett föremål utan eget `item_name` namnges av sin översättningsnyckel, `item.<namespace>.<path>`, som ett resurspaket kan ange, och annars av sin sökväg med versal begynnelsebokstav: `lamps:lamp` blir `Lamp`. Recept, receptboken och komponenter som listar föremål, som `repairable`, anger basen där de skulle ange föremålet. Föremålstaggar utelämnar föremålet, och dess statistik skickas inte.

**Kompatibla ändringar.** Med `reconfigure` kan samma plugin deklarera föremålet på nytt i `on_load` med andra värden för `swings` och `breaks_blocks`. Den kan även lägga till, ändra eller ta bort följande standardkomponenter från `minecraft` (`custom_name`, `item_name`, `lore`, `rarity`, `item_model`, `custom_model_data`, `dyed_color`, `enchantment_glint_override`, `tooltip_display`, `tooltip_style`, `tool`, `weapon`) och ändra varaktigheten för `use_cooldown`. Nedkylningsgruppen är fast. Övriga fält måste vara identiska, inklusive basen, stackgränsen, återanropen och pluginens data.

Befintliga stackar använder de nya standardvärdena, förutom de komponenter som stacken själv har ändrat eller tagit bort. Om du till exempel ändrar `item_model` uppdateras trollstaven som en spelare redan håller i handen, medan en stav med egen modell förblir oförändrad. Vid ogiltiga standardvärden eller ett misslyckat byte i arbetstrådarna gäller den gamla definitionen fortfarande.

**Ersätta ett föremål.** Med `reconfigure` kan du sätta `ItemType.reloadable` till `true` eller ange `reloadable:1b` i den nya definitionen. Använd samma plugin och samma namn. Båda definitionerna måste bygga på ett vanilla-föremål. Du kan ändra basen, stackgränsen, komponenterna och återanropsfunktionerna utan att ändra det numeriska id:t. Sätt `max_stack` till 1 för föremål med hållbarhet. Om gränsen sänks behålls större stackar tills de delas. Deklarera föremålen före recepten som använder dem.

**Inaktivera ett föremål.** Utelämna ett omladdningsbart föremål vid omladdningen eller ange enbart `{retired:1b}`. Namnet och id:t förblir reserverade. Gamla stackar visas som barriärer. Föremålet saknar återanropsfunktioner och går inte längre att slå upp i registret. Anropa `calcite.item_types.retire_item(ctx, name)` varje gång servern startar så länge föremålet finns i sparade världar. Återställ stackarna genom att deklarera det ursprungliga namnet igen med `reloadable:1b`.

Servern nekar ett föremål utan `base` om inte pluginen har behörigheten `modded_clients`, eftersom bara en klient med en mod som lägger till föremålet kan visa det.

Ett föremål vars `components` gör det `enchantable` tar de förtrollningar som dess `base` tar: i förtrollningsbordet och städet, med `/enchant` och från loot. Med `base: "minecraft:mace"` och `enchantable: {value: 15}` tar det `minecraft:density` men inte `minecraft:sharpness`. Ändrar ett datapaket vad basen tar gäller det föremålet också. Ett föremål utan `enchantable`, som en menyknapp som ser ut som ett svärd, tar ingenting för sin bas skull. En förtrollning vars `supported_items` nämner ett föremål, eller en tagg det finns i, kan läggas på det oavsett bas. Bara en `minecraft:mace` kan göra stridsklubbans krossattack, så Density, som förstärker den, gör ingenting på ett föremål som bara ser ut som en. Sweeping Edge fungerar bara på ett föremål i föremålstaggen `minecraft:swords`, eftersom bara de kan göra svepattacker.

Ett föremål med `max_damage` och `max_stack` på 1 börjar med `damage` på 0, som i vanilla, om inte dess `components` anger något annat. Då kan det slitas och gå sönder, två av det kan slås ihop i ett städ, en slipsten eller ett tillverkningsrutnät, och Unbreaking och Mending fungerar på det. Vad som sliter det står i dess egna `components`, inte i basens: med `weapon` slits det av varje slag. Ge det `unbreakable: {}` om det aldrig ska slitas.

En utmatare släpper ett föremål från en plugin, vad den än gör med `base`, om inte dess `components` anger `dispense_behavior`.

Om föremålet som anges i `bucket` saknas eller har inaktiverats lämnar spelare och utmatare vätskekällan orörd. När föremålet återställs kan spelarna tömma sina sparade hinkar igen.

`custom_data` får klienten skriva i kreativt läge, som i vanilla, så en kreativ spelare kan skapa en stack av vilket eget föremål som helst genom att ge en stack av dess bas markören. Servern gör den till det egna föremålet, utan pluginens egna komponenter, som klienten aldrig får skickade. Ett föremål med `creative` satt till false (standard true) kan inte skapas på det sättet. Servern ignorerar en kreativ plats som det skulle fylla, och i kreativt läge kan en stack som är eller håller ett sådant inte flyttas eller tas bort: klienten får platsen skickad igen.

`"calcite:item"` i `custom_data` tillhör servern: `registry_register` nekar en föremålsdefinition vars komponenter sätter den, och `item_make` nekar komponenter som sätter den.

## Mönster och målningar {#patterns-and-paintings}

Använd `calcite.artwork` för att skapa poster i ett datapaket. Spara JSON från `gallery_file` i `data/gallery/painting_variant/dawn.json` innan du packar filerna. Lägg texturen i ett resurspaket. Målningar kan vara 1 till 16 block breda och höga. Både titel och konstnär är valfria.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.artwork.{PaintingVariant}
import calcite.pack_entries.{pack_path}
import std.json.{Json}

pub fn gallery_file() -> (String, Json) ! AbiError {
    let picture = PaintingVariant {
        asset_id: "gallery:dawn",
        width: 3,
        height: 2,
        title: some(Json.Str("Dawn")),
    }
    return (try pack_path("painting_variant", "gallery:dawn"), try picture.json())
}

pub fn gallery_title(ctx: LiveCtx) -> Json? ! AbiError {
    let picture = try PaintingVariant.live(ctx, "gallery:dawn")
    return picture.title
}
```

| Mapp i datapaketet | Skapa JSON | Läs JSON | Läs med `live` |
| --- | --- | --- | --- |
| `trim_pattern` | `TrimPattern.json` | `TrimPattern.read` | `TrimPattern.live` |
| `trim_material` | `TrimMaterial.json` | `TrimMaterial.read` | `TrimMaterial.live` |
| `banner_pattern` | `BannerPattern.json` | `BannerPattern.read` | `BannerPattern.live` |
| `decorated_pot_pattern` | `DecoratedPotPattern.json` | `DecoratedPotPattern.read` | `DecoratedPotPattern.live` |
| `painting_variant` | `PaintingVariant.json` | `PaintingVariant.read` | `PaintingVariant.live` |

Live-anropen läser filen från det valda paketet med högst prioritet och returnerar `not_found` om filen saknas. Beskrivningar av rustningsdekorationer, målningstitlar och konstnärsnamn behåller textformateringen. Om du utelämnar `decal` blir värdet false.

På en `ItemEdit` stöder `ArmorTrim.set` och `ArmorTrim.read` både namngivna och inbäddade poster. Detsamma gäller `set_banner_layers` och `banner_layers`. Inbäddade beskrivningar av rustningsdekorationer använder `Tag`. Använd `TrimMaterialRef.set` för en smidesingrediens. `set_painting` och `set_pottery_pattern` tar registernycklar. Anropa `build` för att kontrollera referenserna.

### Placerade fanor och dekorerade krukor {#placed-banners-and-decorated-pots}

Läs inlästa block i din region eller använd `whole_world` på servern. Läs innan du köar ändringar för samma block. `PlacedBanner.read` hämtar grundfärgen från blockets tillstånd och behåller namnets formatering och mönsterlagrens ordning. `DecoratedPot.read` tar en ögonblicksbild utan att öppna krukan. Båda kan läsa sparade data med `decode(ctx, state, bytes)`.

Sidorna `back`, `left`, `right` och `front` utgår från krukans riktning. Varje sida kan ha en `ItemEdit`-mall. En sida utan värde skiljer sig från en sida med en tegelsten. Använd `pot_decorations(ctx, item)` för att läsa samma sidor på ett föremål. Dekorationerna behåller inaktiva förtrollningar. Både sidornas mallar och stapeln i krukan behåller det sparade antalet om det ligger mellan 1 och 99, även om den nuvarande stapelgränsen är lägre. Kontrollera varje stapel med `build(ctx)` innan du skriver den.

`PotContents.Empty` anger en tom kruka, `PotContents.Item` en lagrad stapel och `PotContents.Loot` en tabell för byte med tillhörande frö innan bytet har lottats fram. Läsaren avrundar det numeriska värdet i `LootTableSeed` nedåt och använder 0 om det saknas. Om `LootTable` saknas ignoreras fröet.

```calx
import calcite.{AbiError, BlockPos, RegionCtx, World}
import calcite.artwork.{DecoratedPot, PlacedBanner}

pub fn describe_pair(ctx: RegionCtx, world: World, flag: BlockPos, vase: BlockPos) -> String ! AbiError {
    let banner = try PlacedBanner.read(ctx, world, flag)
    let pot = try DecoratedPot.read(ctx, world, vase)
    let front = if let side = pot.decorations.front { side.item_id() } else { "-" }
    return "{banner.base_color} {banner.layers.len()} {front}"
}
```

## Recept {#recipes}

`recipe_register(name, definition)` lägger till ett recept medan pluginen laddas. `definition` är JSON-text i samma form som ett datapaketsrecept har, med en fullständig `type`. Anropet kräver `registries`.

Från och med API 1.107 kan en ruta i ett recept med eller utan mönster innehålla en tagg som `"#minecraft:planks"`. Använd den ensam. Listor och komponentkontroller kräver fortfarande föremåls-ID:n. När servern bygger recepttabellen slår den upp taggarna i de valda paketen. Om en tagg saknas eller är tom hoppar den över hela receptet och skriver det i loggen. En tagg kan också innehålla föremål från pluginer. När paketen läses in på nytt kan alternativen ändras eller ett överhoppat recept bli tillgängligt igen.

En plugin som synkroniserar recept till klienter med moddar kan anropa `recipe_stream` när recepttabellen är klar. Ange de serialiserar-ID:n som klienten har annonserat. Anropet kodar aktiva recept och kompatibla plugindeklarationer med vanillas nätverkskodekar. Pluginen väljer när och på vilken kanal data skickas. Använd `recipe_holders_stream` för vanillas recepthållare.

Registrera det egna receptet och calcite:example-exemplet med recipe_register efter serialiseraren. Egna recept som läses direkt från datapaket behåller bara typen, så exemplen måste deklareras genom detta API.

Egna receptserialiserare kan ange ett ändligt exempel i receptets JSON som `"calcite:example": {"type":"minecraft:crafting_shapeless","ingredients":["minecraft:feather"],"result":{"id":"minecraft:diamond"}}`. Yttre `type` anger fortfarande pluginens serialiserare, registrerad med `crafting: 1b`. Servern använder fortfarande sin live-matcher. Synkroniseringen validerar exemplet och skickar det med ursprungligt recept-ID i standardformatet shaped eller shapeless. Författaren måste se till att exemplet stämmer med den faktiska tillverkningen. Saknade eller ogiltiga exempel och ingredienser med komponentvillkor utelämnas. `player_only` tas med eftersom spelare kan tillverka receptet.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "forge", name: "Forge", version: "0.1.0")
pub struct Forge {
    recipes: Recipes
}

pub struct Recipes {}

impl Part for Recipes {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // Eight sticks around a coal block make 16 torches. Only players can craft it.
        try ctx.recipe_register(String("torches"), String(#"
            {
              "type": "minecraft:crafting_shaped",
              "pattern": ["///", "/C/", "///"],
              "key": { "/": "minecraft:stick", "C": "minecraft:coal_block" },
              "result": { "id": "minecraft:torch", "count": 16 },
              "player_only": true
            }
        "#))
        try ctx.recipe_register(String("glass_pane"), String(#"
            {
              "type": "minecraft:stonecutting",
              "ingredient": "minecraft:glass",
              "result": { "id": "minecraft:glass_pane", "count": 2 }
            }
        "#))
    }
}
```

| Typ | Anmärkningar |
| --- | --- |
| `crafting_shaped`, `crafting_shapeless` | En ingrediens kan vara `{"item": ..., "components": {...}}`, som måste matcha varje angiven komponent helt. Sådana recept finns inte i receptboken. |
| `crafting_transmute` | Kopierar komponenterna från `input`-föremålet till ett `result`. `material_count` är 1 till 8. |
| `smelting`, `blasting`, `smoking`, `campfire_cooking` | En `ingredient` och en `cookingtime` på 1 till 32767 tickar. |
| `brewing` | `input`, `reagent` och ett `output` för varje flaska. [`"brew"`](events.md#world) har ett exempel. |
| `stonecutting` | En `ingredient`. |
| `smithing_transform` | `base`, och valfria `template` och `addition`. |
| `smithing_trim` | Ett `pattern` i stället för ett `result`. Receptet hoppas över om servern inte har mönstret. |

Varje typ börjar med `minecraft:`. I tillverkningstyperna lämnar `"player_only": true` receptet åt spelare: tillverkarblock hoppar över det. För att låta ett recept bero på vem som tillverkar det kontrollerar du i [`"craft_item"`](events.md#blocks-items-and-inventories). Ingredienser utanför tillverkningsrutnätet är vanilla-föremål. Ett resultat kan vara ett av pluginens egna föremål om det redan är registrerat och har en `base`.

Använd `GridIngredient` och `IngredientPart` från `calcite.ingredients` för ett värde i `key` i ett format recept eller en post i `ingredients`. Anropa `.json()` på `GridIngredient.Item("flint")` eller `GridIngredient.Choices(set)` med ett `RegistrySet` som inte är tomt eller en föremålstagg från `RegistrySet.tag`. Luft ger `bad_argument`. Det gör även en tagg på en server före API 1.107.

Med `Json` från `std.json` kräver `try GridIngredient.Matching("book", [IngredientPart.CustomName(Json.Str("Notes"))]).json()` en bok med namnet Notes. Du kan också kontrollera `ItemName`, `Lore`, `ItemModel`, `CustomModelData`, `PotionContents` och `PotionDurationScale`. Ange varje villkor högst en gång. Det gällande värdet för varje angiven komponent måste stämma, även när det är ett standardvärde. Ytterligare komponenter är tillåtna. `recipe_register` kontrollerar hela receptet.

`calcite.recipes` har fyra valfria hjälptyper. För varje typ ger `.json()` ett `Json`-värde. Anropa `.register(ctx)` vid inläsning för att registrera receptet med `recipe_register`.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.recipes.{Cooker, CookingCategory, CookingRecipe, RecipeResult}

pub fn register_kiln(ctx: GlobalCtx) ! AbiError {
    let kiln = CookingRecipe {
        name: "blue_glass",
        cooker: Cooker.Furnace,
        input: ["lapis_lazuli"],
        result: RecipeResult { item: "blue_stained_glass", count: 2 },
        ticks: 100,
        experience: 0.25f32,
        category: CookingCategory.Blocks,
        group: "colored_glass",
    }
    try kiln.register(ctx)
}
```

`CookingRecipe` använder en `Cooker` (`Furnace`, `BlastFurnace`, `Smoker` eller `Campfire`). Sätt `ticks` till 1–32767 och `experience` till 0–32767. För lägereldar måste erfarenhetsvärdet vara noll.

Använd `CraftingRecipe` med `CraftingGrid.Shaped(rows, keys)`, `Shapeless(ingredients)` eller `Transmute(input, material, count)`. I recept med och utan fast form kan `GridIngredient` kontrollera en föremålstagg eller komponenter.

Använd `StonecuttingRecipe` för stenhuggaren. `SmithingRecipe` tar `SmithingResult.Transform(RecipeResult)` eller `SmithingResult.Trim(pattern)`. Rustningsdekorationer kräver alla tre ingrediensgrupperna, `template`, `base` och `addition`. Vid tillagning, stenhuggning, smide och omvandling ska varje lista innehålla minst ett vanligt föremålsnamn från Minecraft. Taggar kan inte användas här.

`RecipeResult` innehåller `item`, `count` och det valfria fältet `components` med värden av typen `IngredientPart`. Servern kontrollerar fortfarande registerposter, ägarskap, stapelgränser, mönster och receptets storlek. I `Transmute` är `count` antalet materialrutor, 1 till 8. Resultatet måste ha antalet 1 och inga komponenter, och indata, material och resultat får inte ha något föremål gemensamt. `SmithingResult.Transform` kräver också antalet 1. En lista får inte nämna samma föremål två gånger.

Ett recept med samma namn i ett datapaket har företräde. Som standard måste en plugin ange samma recept när den laddas om.

Med `plugin-reload-registry-policy=reconfigure` anger du hela listan i `on_load`. Behåll namnet för att ändra ett recept, välj ett nytt namn för att lägga till ett recept eller utelämna receptet för att ta bort det. Vid en lyckad omladdning behålls pluginernas ordning och servern uppdaterar receptböckerna och förhandsvisningarna i öppna tillverkningsfönster. Om servern nekar omladdningen gäller de gamla recepten fortfarande.

Anropet misslyckas med `bad_argument` för en definition som inte går att läsa eller är över 8192 byte, eller ett namn över 256 byte eller i en annan namnrymd, `conflict` för ett namn som redan används, `budget_exceeded` efter 256 recept för pluginen eller 1024 för alla pluginer, och `wrong_phase` efter laddningen.

## Ändra vanillas recept {#changing-vanilla-recipes}

En plugins [datapaket](#in-a-data-pack) kan ändra eller ta bort vanillas recept helt utan kod. För att ändra ett tar du med en fil med samma sökväg. Till exempel ersätter `data/minecraft/recipe/torch.json` receptet på fackla, och spelarna låser fortfarande upp det som förut.

För att ta bort ett lägger du till ett `filter` i `pack.mcmeta` bredvid `data/`. Dölj också framsteget som låser upp receptet. Det anger receptet, och servern startar inte om ett framsteg anger ett recept som inte finns.

```json
{
  "pack": {"description": "No torches", "min_format": 129, "max_format": 129},
  "calcite": {"below_world": true},
  "filter": {
    "block": [
      {"namespace": "^minecraft$", "path": "^recipe/torch\\.json$"},
      {"namespace": "^minecraft$", "path": "^advancement/recipes/decorations/torch\\.json$"}
    ]
  }
}
```

`namespace` och `path` är reguljära uttryck som kan matcha vilken del av texten som helst, så `^` och `$` hindrar dem från att dölja andra filer. Filtret döljer matchande filer i alla paket som laddas före pluginens. Med `below_world` laddas världens paket efter det, så en serverägare kan få tillbaka receptet med ett datapaket. Servern läser `pack.mcmeta` bara om pluginen har en `data/`-mapp.

## Loot-tabeller {#loot-tables}

`loot_table_add(table, definition, flags)` lägger till pooler i en loot-tabell medan pluginen laddas. Tabellen kan komma från vanilla, ett datapaket eller pluginen själv. Anropet kräver `registries` och API 1.157.

`definition` är JSON-text som bara innehåller `pools`, skriven som i ett datapakets tabell. Poolerna slås efter tabellens egna, i den ordning pluginerna laddas. Servern lägger till dem när den laddar datapaketen, vid start och vid varje `/reload`, så ingen pluginkod körs när tabellen slås.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "tags", name: "Tags", version: "0.1.0")
pub struct Tags {
    loot: Loot
}

pub struct Loot {}

impl Part for Loot {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        // One dungeon chest in ten gets an extra name tag.
        try ctx.loot_table_add(String("minecraft:chests/simple_dungeon"), String(#"
            {
              "pools": [{
                "rolls": 1,
                "condition": { "type": "minecraft:random_chance", "chance": 0.1 },
                "entries": [{ "type": "minecraft:item", "name": "minecraft:name_tag" }]
              }]
            }
        "#), 0)
    }
}
```

Med `flags` 0 förblir en tabell från ett av världens datapaket som paketet har den. Ange `LOOT_ADD_DATA_PACKS` för att lägga till poolerna även där.

Servern utelämnar ett tillägg som den inte kan använda och loggar varför, med pluginens namn: tabellen finns inte, poolerna går inte att läsa eller så anger de något som saknas. Om en plugins pooler skulle hindra datapaketen från att laddas, till exempel med en tabell som innehåller sig själv, utelämnas alla tillägg från den pluginen.

Som standard måste en omladdad plugin deklarera samma tillägg i samma ordning. Med `plugin-reload-registry-policy=reconfigure` ersätter den nya listan den gamla, och tabellerna ändras vid nästa `/reload`.

En server med tillägg använder inte startcachen och tar därför längre tid att starta. En lång kedja av tabeller där var och en nämner nästa flera gånger kan göra laddningen mycket långsam. Pooler som skulle göra tabellen djupare än 512 nivåer utelämnas. Efter nästa `/reload` är en inaktiverad plugins pooler borta.

Anropet ger `bad_argument` om tabellen inte är ett id eller är över 256 byte, om definitionen är över 8192 byte eller innehåller något annat än en lista `pools` som inte är tom, och vid andra flaggor. Det ger `budget_exceeded` vid fler än 256 tillägg för pluginen eller 1024 för alla, och `wrong_phase` efter laddningen.

## Instrument och jukeboxlåtar {#instruments-and-jukebox-songs}

Använd `calcite.sounds` för att skapa JSON för ett datapaket. Spara resultatet av `song_file()` som `data/bells/jukebox_song/chime.json` innan du packar det. För ett instrument skickar du ett `Instrument<Json>` till `Instrument.json` och använder `data/bells/instrument/chime.json`. Tider anges i sekunder. Med `registries` registrerar `register_sound` en ljudhändelse vid inläsning.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{JukeboxSong, SoundEvent}
import std.json.{Json}

pub fn song_file() -> Json ! AbiError {
    let song = JukeboxSong {
        sound_event: SoundEvent.Named("minecraft:block.note_block.pling"),
        description: Json.Str("Bell"),
        length_in_seconds: 1.5f32,
        comparator_output: 3,
    }
    return try song.json()
}

pub fn signal(ctx: LiveCtx) -> i32 ! AbiError {
    let song = try JukeboxSong.live(ctx, "bells:chime")
    return song.comparator_output
}
```

Med `live` läser `JukeboxSong.live` och `Instrument.live` filen från det valda paket med högst prioritet som innehåller den. Om filen saknas får du `not_found`. Använd `JukeboxSong.read` eller `Instrument.read` för JSON du redan har. På en `ItemEdit` anger `set_song` låtens nyckel och `song_of` läser den nyckel som gäller. `InstrumentRef.set` och `InstrumentRef.read` stöder även ett `Instrument<Tag>` som definieras direkt i föremålet. Referenserna kontrolleras när du bygger föremålet.

## Ljuduppsättningar för block {#block-sound-sets}

Ett `BlockSoundSet` kan ange olika ljud när man förstör, går på, placerar, slår på eller landar på ett block. Varje ljud är valfritt och kan vara ett `SoundEvent` som anges med namn eller definieras direkt. Både `volume` (0,00001 till 10) och `pitch` (0,00001 till 2) har standardvärdet 1.

```calx
import calcite.{AbiError, LiveCtx}
import calcite.sounds.{BlockSoundSet, SoundEvent}
import std.json.{Json}

pub fn softer_amethyst(ctx: LiveCtx) -> Json ! AbiError {
    var sounds = try BlockSoundSet.live(ctx, "minecraft:amethyst_block")
    sounds.volume = 0.75f32
    sounds.step_sound = some(SoundEvent.Named("minecraft:block.note_block.pling"))
    sounds.place_sound = some(SoundEvent.Inline("minecraft:block.glass.place", some(12.0f32)))
    return try sounds.json()
}
```

Med `live` läser `BlockSoundSet.live` filen med högst prioritet för en nyckel. Om filen saknas returneras `not_found`. Använd `BlockSoundSet.read` för JSON som du redan har. Spara resultatet från exemplet som `data/minecraft/block_sound_set/amethyst_block.json` i ett datapaket. Ändringar i definitionen påverkar inte den värld som körs. En sökning med filnyckeln visar inte vilken ljuduppsättning ett blocktillstånd använder.

## I ett datapaket {#in-a-data-pack}

Filerna i en plugins `data/`, och i alla andra datapaket, kan ange pluginens block, föremål, komponenter, vätskor och entitetstyper med deras id, i recept, taggar, loot tables, framsteg, förtrollningar och blocktransformerare.

En plugins datapaket laddas efter världens paket, så dess filer vinner över deras. För att låta en världs paket ändra eller ta bort det som pluginen har med sig, som med en Fabric-mod, lägg en `pack.mcmeta` bredvid dess `data/`, i `plugins/<id>/` eller överst i `.calcite`-paketet, med `"calcite": {"below_world": true}` bredvid `pack`. Paketet laddas då direkt efter vanillas.

En fil som beror på pluginens konfiguration kan skapas medan pluginen laddas: `data_pack_file(path, contents)` lägger till den i pluginens datapaket för den här starten, före en fil som pluginen har med sig på samma sökväg. Skapa filer som ändrar världsgenereringen utifrån det som `worldgen_config_offer` returnerar. Det är konfigurationen som världen behåller, så dess nya chunkar passar ihop med de gamla även efter att någon ändrat inställningarna.

Världen behåller en konfiguration som erbjudits för en dimension med dess namn, till exempel `minecraft:overworld`, men inte en för `*`. Pluginen räknas då som en som genererar dimensionen: servern startar inte med världen om pluginen saknas eller om en uppdatering inte nämner den äldre versionen i [`continues`](worldgen.md). Bara en plugin som körs native kan lägga till filer på det här sättet. Om dess eget paket har en länk i sig, eller en mapp där pluginen lägger till en fil, står det i loggen och hela paketet utelämnas. En värld som behåller en sådan konfiguration startar då inte heller.

Ett recepts `type` kan vara en `recipe_serializer` som en plugin har registrerat. Servern kontrollerar bara att filen är ett objekt med en typ som den känner till. Ingen receptbok visar receptet, men framsteg och recepttaggar kan ange det. Pluginen läser själv filen med `live_resource`, från sin [liveinstans](live-instance.md#data-packs).

Servern gör aldrig ett sådant recept i en ugn eller stenskärare. Den gör det i ett tillverkningsbord, en spelares eget rutnät och en tillverkare där serialiserarens definition har `crafting: 1b`, som med Javas `CustomRecipe`. Pluginens liveinstans säger då vad ett rutnät ger, i liveanropet `craft`:

- Indata är rutnätets bredd och höjd som little-endian `u32`, utan de tomma raderna och kolumnerna runt det som är i det, sedan receptets id, sedan varje plats stack rad för rad, alla med antalet 1. Id:t och varje stack har sin längd före sig som en little-endian `u32`.
- Svaret är stacken som rutnätet ger, eller ingenting om det inte matchar. Då är det receptens tur som kommer efter.
- Varje plats behåller sitt föremåls `crafting_remainder`.

Servern behåller varje svar och frågar bara igen för ett annat rutnät, efter `/reload` eller när liveinstansen har startat på nytt, så ett svar kan bara bero på indata. Anropen kommer utan spelare, och en plugin som misslyckas ger ingenting. `live_craft` hoppar över de här recepten för rutnät som servern inte har frågat om än.

Block och entiteter som håller sitt tillstånd i minnet och gör något varje tick finns i [Liveinstanser](live-instance.md).

## Ett eget datapaket {#a-data-pack-of-its-own}

En plugin kan också göra ett datapaket medan den laddas, med allt som ett datapaket kan ha: förtrollningar, skadetyper, taggar, recept, bytestabeller och resten, i alla namnrymder. Det är ett andra paket vid sidan av det som pluginen har med sig, och `data_pack_put` lägger filer i det. Både native plugins och WASM-plugins kan använda det. `data_pack_file` lägger däremot filer i paketet som pluginen har med sig och fungerar bara i en native plugin. Det andra paketet läses efter världens paket och pluginens mapp `data`. `/datapack list` visar det som `plugin/<id>/made`. Det görs på nytt varje gång pluginen laddas, så det kan följa pluginens inställningar.

```calx
import calcite.{AbiError, GlobalCtx}
import calcite.attrs.{plugin}
import calcite.kit.{Part}

@plugin(id: "lamps", name: "Lamps", version: "0.1.0")
pub struct Lamps {
    glow: Glow
}

pub struct Glow {}

impl Part for Glow {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.data_pack_put(String("data/lamps/enchantment/glow.json"), #"{"description": "Glow", "supported_items": "minecraft:redstone_lamp", "weight": 5, "max_level": 1, "min_cost": {"base": 10, "per_level_above_first": 0}, "max_cost": {"base": 40, "per_level_above_first": 0}, "anvil_cost": 2, "slots": ["hand"]}"#.to_bytes())
        try ctx.data_pack_put(String("data/minecraft/tags/enchantment/in_enchanting_table.json"), #"{"values": ["lamps:glow"]}"#.to_bytes())
    }
}
```

I en tagg står det som andra paket har kvar, om inte filen har `"replace": true`.

| Anrop | Vad det gör | Misslyckas med |
| --- | --- | --- |
| `data_pack_put(path, contents)` | Lägger en fil i paketet, eller ersätter den som pluginen gav för samma sökväg. JSON måste vara JSON. Innehållet kontrolleras när servern läser sina paket. | `missing_capability` utan `registries`. `denied` utan `console` för funktioner, strukturer, världsgenerering, trial spawners och taggar för funktioner, som kan köra kommandon. `wrong_phase` efter laddning. `bad_argument` för en sökväg som ett paket inte kan ha, text som inte är JSON, eller ett paket som är för stort, med orsaken i `last_error`. |
| `data_pack_read(folder)` | Ger JSON-filerna i en mapp som `tags/item`, med mapparna i den: en NBT-compound med en lista för varje fils ID, av filen så som varje paket har den, det lägsta paketets först. Den har Minecrafts paket, världens och de från pluginer som laddats före den här. | `missing_capability` utan `registries`. `wrong_phase` efter laddning. `bad_argument` för en mapp som ett paket inte kan ha. |

Om paketet inte går att läsa när servern startar loggar servern varför, stänger av pluginen och startar utan den. Medan servern kör kan pluginen bara laddas om ifall den ger samma filer. Annars krävs en omstart.

Referens: [registry](api/registry.md).
