---
title: Register
description: Lägga till block, föremål, entitetstyper, recept och andra registerposter när en plugin laddas, och hur klienter ser dem.
---

# Register

En plugin lägger till poster i spelets register medan den laddas, innan världen laddas: block med sina tillstånd, föremål, entitetstyper och resten. Register går bara att lägga till i. En egen posts numeriska id kommer efter varje vanilla-post i dess register, så att inget vanilla-id flyttas, och sparningar namnger poster via id med namnrymd, så att en värld behåller sina egna block och föremål när en pluginuppdatering numrerar dem annorlunda. När pluginerna har laddats fryses registren, förutom att en [live-omladdning](reloading.md) kan lägga till andra poster än recept där operatören har satt `plugin-reload-registry-policy=reconfigure`.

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
| `@item(id, base:)` | Ett föremål vars definitionsnycklar är dess fält med sina standardvärden: `max_stack` (`i32`), `components` (en `String` med SNBT för ett compound, som `#"{'minecraft:rarity': 'rare'}"#`), `block` och `base` (`String`) och `creative` (`bool`). `base` kan vara argumentet i stället för ett fält. Ett fält med ett annat namn eller en annan typ, eller ett värde som servern nekar, som en `max_stack` utanför 1 till 99 eller en `block` eller `base` som inte är ett id, får bygget att misslyckas. |
| `@entity(id)` | En entitetstyp, på samma sätt, med `template` och `display` (`String`), `width`, `height` och `eye_height` (`f32`), `category` (`String`), `tracking_range` och `update_interval` (`i32`), `fire_immune` och `summonable` (`bool`), `data` (en `String` med SNBT för en lista med plats-compounds) och `callbacks` (`List<String>`). Servern kontrollerar en `data`-plats `codec`, och att dess `default` passar den, när den laddar pluginen. |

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

De här anropen fungerar bara i den globala instansen medan pluginen laddas. `recipe_register` har ett [eget avsnitt](#recipes).

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | Lägger till en post i ett `REGISTRY_*`-register och returnerar dess handtag. `name` ligger i pluginens namnrymd, dess id: `lamp` och `lamps:lamp` är samma. `definition` är ett NBT-compound med nycklarna nedan. | `missing_capability` utan `registries`. `wrong_phase` efter laddningen. `bad_argument` för ett register som inte finns, ett namn som inte är ett id, ligger i en annan namnrymd eller är reserverat (i `minecraft` eller `calcite`, eller en post som vanilla har), eller en definition som inte är ett NBT-compound eller inte går att läsa, för ett föremål utan `base` utan `modded_clients`, för ett block med en `shown` som inte är ett vanilla-blocktillstånd, och för ett block som en vanilla-klient skulle förutsäga annorlunda än servern har det utan `modded_clients`. `conflict` för ett namn som är upptaget. `budget_exceeded` för en definition som är för stor för anropet. |
| `block_states_register(block, properties)` | Ger ett eget block dess tillstånd och returnerar det första tillståndets id. Resten följer i blandad radixordning, egenskaper i namnordning, den sista ändras snabbast. | `missing_capability`, `wrong_phase` efter laddningen, för ett block vars tillstånd redan har angetts, eller när nästa block har registrerats. `bad_handle` för ett handtag som inte är ett eget block. `denied` för en annan plugins block. `bad_argument` för egenskaper som inte går att läsa, en `shown` som inte är ett vanilla-blocktillstånd, eller, utan `modded_clients`, ett tillstånd som en vanilla-klient skulle förutsäga annorlunda än servern har det. `budget_exceeded`. |

`properties` är ett compound med `properties`, varje egenskaps lista med värden; `default`, standardtillståndets värden; och `states`, en lista med compounds, vart och ett med `when`, egenskapsvärdena som det matchar, och blocknycklarna för ljus, form och signaler som de tillstånden har för sig själva. Egenskapsnamn och värden är ASCII-bokstäver, siffror, `_`, `-`, `.` och `+`, som ett kommando läser utan citattecken. Ett block kan ha upp till 65 536 tillstånd. Värden som räknar upp med ett från en `i32`, som `0`, `1` och `2`, gör en heltalsegenskap, som håller en `i32`, så värden som börjar på eller under 2 147 483 647 och räknar förbi det nekas med `bad_argument`. Ett blocks tillstånd kan också ligga i dess definition under samma nycklar. Ange dem innan nästa block registreras: ett block som inte fått några har ett tillstånd.

`id_resolve` hittar egna poster via namn, som den hittar vanilla-poster.

## Vad som kan registreras {#what-can-be-registered}

| Register | Definitionsnycklar |
| --- | --- |
| `REGISTRY_BLOCK` | `template`, vanilla-blocket vars beteende det har (standard `minecraft:stone`); `shown`, vanilla-tillståndet som vanilla-klienter får se i dess ställe, som `minecraft:oak_slab[type=top]`; `hardness`, `resistance`, `sound`; `light` och `opacity`, 0 till 15; `collision` och `outline`, listor med lådor `[x0, y0, z0, x1, y1, z1]` i sextondelar av ett block; `weak`, `strong` och `conductor`, dess redstonesignal; `replaceable`, `random_ticks`; `block_entity`; `item`; och dess tillstånd. |
| `REGISTRY_ITEM` | `max_stack`, 1 till 99 (standard 64); `components`, datakomponenterna som varje stack har om den inte säger annat; `block`, blocket som det placerar; `base`, vanilla-föremålet som vanilla-klienter får se i dess ställe; `creative`, om en kreativ spelare kan skapa det (standard true). |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`, `persistent`, `synced`. |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks`, blocken som den kan finnas vid; `ticks`; `sync`, om ändringar skickas till chunkens spelare. |
| `REGISTRY_ENTITY_TYPE` | `template`, vanilla-typen som visas för klienter utan den egna typen; `width` och `height`, var och en ändlig och 0 eller mer (0 gånger 0 som vanillas `marker`), och `eye_height`; `category`; `tracking_range` i chunkar och `update_interval` i tickar; `fire_immune`, `summonable`; `data`, dess egna synkade dataplatser. |
| `REGISTRY_FLUID` | `block`, `bucket`, `tick_rate`, `spread` (1 till 8), `source_conversion`. |
| `REGISTRY_MENU` | `slots`, `screen`. |
| `REGISTRY_PARTICLE_TYPE` | `always_show`, `codec`. |
| `REGISTRY_SOUND_EVENT` | `range`, det fasta avståndet som det hörs på. |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`. |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec`; `fallback`, en vanilla-argumenttyp (standard `brigadier:string`). |
| `REGISTRY_MOB_EFFECT` | `category`, `beneficial`, `harmful` eller `neutral`; `color`, `0xRRGGBB`; `instant`. |

Nycklar som en post inte har får sina standardvärden, och nycklar som värden inte känner till behålls. Block och entitetstyper tar också `callbacks`, metoderna som deras plugin hanterar åt dem, nedan. Varje annat register, som biomer, förtrollningar och skadetyper, behåller definitionen som den angavs, vilket är postens datapaketinnehåll; värden kontrollerar det inte.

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

En fördröjning är en little-endian `u32` på 1 till 72000 tickar varefter blocket tickar igen, om det fortfarande har samma tillstånd då. Varje annat svar får anropet att misslyckas, och ett anrop som misslyckas ändrar ingenting.

Anropen körs på ticktråden, i blockets eller entitetens region, på tickbudgeten, och kan läsa sin regions block med `block_get`, `blocks_read` och `world_top_y`, sätta dem med `block_set` och `blocks_write`, och använda [entitetsanropen](entities.md#calls) på det som finns där. Det som de sätter ställs i kö bakom anropen som redan väntar. `use`, `break` och `interact` körs när spelaren agerar. Ett blocks andra återanrop ställs i kö i dess nivå och anropas när steget som orsakade dem slutar, som en schemalagd tick eller en spelares paket, i den ordning de kom, och anropen som de orsakar ställs i kö bakom dem. En kedja som är mer än 512 anrop lång stoppas där, och servern loggar vad den hoppade över.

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
    pub width: f32 = 1.0f32
    pub height: f32 = 1.0f32
    pub eye_height: f32 = 0.85f32
    pub summonable: bool = true
}

fn wisp_move(_ctx: RegionCtx, call: EntityPhysicsCall) -> Vec3? ! AbiError {
    return some(Vec3 { x: call.vx, y: 0.02, z: call.vz })
}

fn wisp_hurt(ctx: RegionCtx, call: EntityHurtCall) -> bool ! AbiError {
    return (try ctx.id_name(RegistryEntry { raw: call.damage_type })) == "minecraft:magic"
}
```

Ett eget block namnger sin blockentitetstyp i `block_entity`. Med `ticks: 1b` på den typen får dess registrerande plugin ett återanrop varje tick som blockentiteten kan ticka, i blockentitetsordning. Målet är blockentitetstypens posthandtag; indata är `BLOCK_CALLBACK_TICK` följt av `BlockTickCall`, och svaret måste vara tomt. Använd `block_entity_nbt_read` och `block_entity_nbt_merge` för dess sparade data. Med `sync: 1b` (standard) skickas ändrad data och initial chunkdata till klienter som har en ommappning eller en vanilla-vy av typen.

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

Servern nekar ett föremål utan `base` om inte pluginen har behörigheten `modded_clients`, eftersom bara en klient med en mod som lägger till föremålet kan visa det.

Ett föremål vars `components` gör det `enchantable` tar de förtrollningar som dess `base` tar: i förtrollningsbordet och städet, med `/enchant` och från loot. Med `base: "minecraft:mace"` och `enchantable: {value: 15}` tar det `minecraft:density` men inte `minecraft:sharpness`. Ändrar ett datapaket vad basen tar gäller det föremålet också. Ett föremål utan `enchantable`, som en menyknapp som ser ut som ett svärd, tar ingenting för sin bas skull. En förtrollning vars `supported_items` nämner ett föremål, eller en tagg det finns i, kan läggas på det oavsett bas. Bara en `minecraft:mace` kan göra stridsklubbans krossattack, så Density, som förstärker den, gör ingenting på ett föremål som bara ser ut som en. Sweeping Edge fungerar bara på ett föremål i föremålstaggen `minecraft:swords`, eftersom bara de kan göra svepattacker.

Ett föremål med `max_damage` och `max_stack` på 1 börjar med `damage` på 0, som i vanilla, om inte dess `components` anger något annat. Då kan det slitas och gå sönder, två av det kan slås ihop i ett städ, en slipsten eller ett tillverkningsrutnät, och Unbreaking och Mending fungerar på det. Vad som sliter det står i dess egna `components`, inte i basens: med `weapon` slits det av varje slag. Ge det `unbreakable: {}` om det aldrig ska slitas.

En utmatare släpper ett föremål från en plugin, vad den än gör med `base`, om inte dess `components` anger `dispense_behavior`.

`custom_data` får klienten skriva i kreativt läge, som i vanilla, så en kreativ spelare kan skapa en stack av vilket eget föremål som helst genom att ge en stack av dess bas markören. Servern gör den till det egna föremålet, utan pluginens egna komponenter, som klienten aldrig får skickade. Ett föremål med `creative` satt till false (standard true) kan inte skapas på det sättet. Servern ignorerar en kreativ plats som det skulle fylla, och i kreativt läge kan en stack som är eller håller ett sådant inte flyttas eller tas bort: klienten får platsen skickad igen.

`"calcite:item"` i `custom_data` tillhör servern: `registry_register` nekar en föremålsdefinition vars komponenter sätter den, och `item_make` nekar komponenter som sätter den.

## Recept {#recipes}

`recipe_register(name, definition)` lägger till ett recept medan pluginen laddas. `definition` är JSON-text i samma form som ett datapaketsrecept har, med en fullständig `type`. Anropet kräver `registries`.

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

Ett datapaketsrecept med samma namn vinner. Ett ändrat eller nytt recept kräver en omstart av servern: en live-omladdning nekas.

Anropet misslyckas med `bad_argument` för en definition som inte går att läsa eller är över 8192 byte, eller ett namn över 256 byte eller i en annan namnrymd, `conflict` för ett namn som redan används, `budget_exceeded` efter 256 recept för pluginen eller 1024 för alla pluginer, och `wrong_phase` efter laddningen.

Referens: [registry](api/registry.md).
