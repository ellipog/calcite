---
title: Registre
description: Legg til blokker, items, entitetstyper og andre registeroppføringer når en plugin lastes inn, og se hvordan de vises hos klientene.
---

# Registre

Når en plugin lastes inn, før verdenen lastes inn, kan den legge til blokker med tilstander, items, entitetstyper og andre oppføringer i spillregistrene. Registrene tillater bare nye oppføringer. Egendefinerte oppføringer får numeriske ID-er etter alle vanilla-oppføringene i samme register, så alle vanilla-ID-er forblir uendret. Verdenen lagrer ID-er med navnerom. Dermed beholder den egendefinerte blokker og items selv om en pluginoppdatering gir dem nye numre. Registrene låses når alle plugins er lastet inn.

## Eksempel {#example}

En lampeblokk som fungerer som en redstone-lampe med egenskapen `lit`, og itemet som plasserer den.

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

| Attributt | Registrerer |
| --- | --- |
| `@block(id, template:)` | En blokk som oppfører seg som `template` (standard `minecraft:stone`). Hvert felt er en egenskap. En `bool` har verdiene `false` og `true`. Et heltall har verdiene i `@range(min, max)`, som må få plass i typen og ikke kan telle fra en `i32` forbi 2 147 483 647. En `String` har verdiene i `@values("a", "b")`, skrevet med små bokstaver, sifre og `_`. Hvert felt har en bokstavelig standardverdi. Til sammen utgjør de standardtilstanden. En blokk kan ha opptil 65 536 tilstander. |
| `@item(id, base:)` | Et item der feltene med standardverdiene utgjør definisjonen. Feltene er `max_stack` (`i32`), `components` (en `String` med SNBT for en sammensatt verdi, for eksempel `#"{'minecraft:rarity': 'rare'}"#`), `block` og `base` (`String`) og `creative` (`bool`). Du kan angi `base` som argument i stedet for som felt. Bygget feiler hvis et felt har feil navn eller type, eller hvis serveren avviser verdien, for eksempel en `max_stack` utenfor intervallet 1–99 eller en ugyldig ID i `block` eller `base`. |
| `@entity(id)` | En entitetstype på samme måte, med `width`, `height` og `eye_height` (`f32`), `category` (`String`), `tracking_range` og `update_interval` (`i32`), `fire_immune` og `summonable` (`bool`), `data` (en `String` med SNBT for en liste over sammensatte verdier for dataplassene) og `callbacks` (`List<String>`). For hver plass i `data` kontrollerer serveren `codec` og at `default` passer til den når pluginen lastes inn. |

Bruk `resistance` for en blokks eksplosjonsmotstand. Denne og andre nøkler du ikke kan angi i felt, som redstone-signalet i bestemte tilstander, angis med `registry_register` og `block_states_register` i en egen del. Her er samme lampe med steinens eksplosjonsmotstand og et redstone-signal på 15 når den lyser.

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

Registrering krever rettigheten `registries`, som bare operatøren kan gi.

```toml
# plugins/capabilities.toml
[plugins.lamps]
grant = ["registries"]
```

## Kall {#calls}

Begge kallene fungerer bare i den globale instansen mens pluginen lastes inn.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | Legger til en oppføring i et `REGISTRY_*`-register og returnerer handlet. `name` ligger i pluginens navnerom, som er ID-en til pluginen. `lamp` og `lamps:lamp` er det samme. `definition` er en sammensatt NBT-verdi med nøklene nedenfor. | `missing_capability` uten `registries`. `wrong_phase` etter innlasting. `bad_argument` ved ugyldig register eller ID, feil navnerom, reservert navn (i `minecraft` eller `calcite` eller brukt av vanilla) eller en definisjon som ikke er en lesbar sammensatt NBT-verdi. Gjelder også et item uten `base` når pluginen mangler `modded_clients`, en blokk der `shown` ikke er en vanilla-blokktilstand, og en blokk som en vanilla-klient vil forutsi annerledes enn serveren uten `modded_clients`. `conflict` hvis navnet er i bruk. `budget_exceeded` hvis definisjonen er for stor for kallet. |
| `block_states_register(block, properties)` | Gir en egendefinert blokk tilstander og returnerer ID-en til den første. De øvrige følger i rekkefølge etter et tallsystem med blandet grunntall. Egenskapene sorteres etter navn, og den siste endres raskest. | `missing_capability`, `wrong_phase` etter innlasting, hvis blokken allerede har fått tilstander eller neste blokk er registrert. `bad_handle` hvis handlet ikke viser til en egendefinert blokk. `denied` for en annen plugins blokk. `bad_argument` ved uleselige egenskaper, en `shown` som ikke er en vanilla-blokktilstand, eller, uten `modded_clients`, en tilstand som en vanilla-klient forutsier annerledes enn serveren. `budget_exceeded`. |

`properties` er en sammensatt verdi som inneholder `properties` med verdilisten for hver egenskap, `default` med verdiene i standardtilstanden og `states` med en liste over sammensatte verdier. Hver av disse har `when` med egenskapsverdiene den gjelder for og egne blokknøkler for lys, form og signaler i disse tilstandene. Navn og verdier kan inneholde ASCII-bokstaver, sifre, `_`, `-`, `.` og `+`, som kommandoer kan lese uten anførselstegn. En blokk kan ha opptil 65 536 tilstander. Verdier som teller opp fra en `i32` med én om gangen, for eksempel `0`, `1` og `2`, gir en heltallsegenskap av typen `i32`. Hvis verdiene starter på eller under 2 147 483 647 og fortsetter forbi grensen, avvises de med `bad_argument`. Du kan også angi tilstandene i blokkdefinisjonen med de samme nøklene. Angi dem før neste blokk registreres. En blokk uten angitte tilstander har én tilstand.

`id_resolve` finner egendefinerte oppføringer etter navn på samme måte som vanilla-oppføringer.

## Dette kan du registrere {#what-can-be-registered}

| Register | Nøkler i definisjonen |
| --- | --- |
| `REGISTRY_BLOCK` | `template` angir vanilla-blokken som gir blokken oppførselen sin (standard `minecraft:stone`). `shown` er vanilla-tilstanden som vises til vanilla-klienter, for eksempel `minecraft:oak_slab[type=top]`. Andre nøkler er `hardness`, `resistance`, `sound`, `light` og `opacity` (0–15), `collision` og `outline` (lister over bokser `[x0, y0, z0, x1, y1, z1]` i sekstendeler av en blokk), `weak`, `strong` og `conductor` (redstone-signal), `replaceable`, `random_ticks`, `block_entity`, `item` og tilstandene. |
| `REGISTRY_ITEM` | `max_stack` fra 1 til 99 (standard 64), `components` med datakomponentene hver stabel har med mindre annet er angitt, `block` med blokken itemet plasserer, `base` med vanilla-itemet som vises til vanilla-klienter, og `creative` som avgjør om spillere i kreativ modus kan lage det (standard true). |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`, `persistent`, `synced`. |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks` med blokkene den kan tilhøre, `ticks` og `sync` som avgjør om endringer sendes til spillerne i chunken. |
| `REGISTRY_ENTITY_TYPE` | `template` angir vanilla-typen som vises til klienter uten den egendefinerte typen. `width` og `height` skal være endelige tall på minst 0 (0 × 0 som `marker` i vanilla). Andre nøkler er `eye_height`, `category`, `tracking_range` i chunker og `update_interval` i tick, `fire_immune`, `summonable` og `data` med egne synkroniserte dataplasseringer. |
| `REGISTRY_FLUID` | `block`, `bucket`, `tick_rate`, `spread` (1–8), `source_conversion`. |
| `REGISTRY_MENU` | `slots`, `screen`. |
| `REGISTRY_PARTICLE_TYPE` | `always_show`, `codec`. |
| `REGISTRY_SOUND_EVENT` | `range` angir den faste avstanden lyden høres på. |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`. |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec` og `fallback`, en vanilla-argumenttype (standard `brigadier:string`). |
| `REGISTRY_MOB_EFFECT` | `category` kan være `beneficial`, `harmful` eller `neutral`. Andre nøkler er `color` i formatet `0xRRGGBB` og `instant`. |

Utelatte nøkler får standardverdier, og ukjente nøkler beholdes. Blokker og entitetstyper godtar også `callbacks` med metodene pluginen håndterer for dem, som beskrevet nedenfor. Alle andre registre, blant annet biomer, enchantments og skadetyper, beholder definisjonen uendret som oppføringens innhold i en datapack. Hosten kontrollerer den ikke.

## Tilbakekall {#callbacks}

For hvert tilbakekall i `callbacks` kaller hosten pluginen som registrerte den egendefinerte blokken eller entitetstypen, med kalltypen `callback`. Målet er handlet til registeroppføringen for typen. Inndataene starter med biten for tilbakekallet som en `u32` i little-endian-format, etterfulgt av datastrukturen for kallet.

| Tilbakekall | Tidspunkt | Svar |
| --- | --- | --- |
| Blokk `neighbor` | Etter malens tilbakekall når en naboblokk endres. | En forsinkelse eller ingenting. |
| Blokk `tick` | Etter malens tilbakekall ved en planlagt tick for blokken. | En forsinkelse eller ingenting. |
| Blokk `random_tick` | Etter malens tilbakekall ved en tilfeldig tick. Tilstander får tilfeldige tick med mindre annet er angitt for tilstanden. | En forsinkelse eller ingenting. |
| Blokk `place` | Etter malens tilbakekall når blokken plasseres. | En forsinkelse eller ingenting. |
| Blokk `use` | Før malens tilbakekall når en spiller bruker blokken. | 1 hvis pluginen håndterte bruken slik at malens funksjon hoppes over, eller ingenting. |
| Blokk `break` | Etter malens tilbakekall når en spiller utenfor kreativ modus ødelegger blokken med noe som kan høste den, der `playerDestroy` kjører i vanilla. | Ingenting. |
| Entitet `tick` | Etter entitetens egen tick når turen avsluttes. | Ingenting. |
| Entitet `interact` | Før standardfunksjonen når en spiller bruker entiteten. | 1 hvis pluginen håndterte bruken slik at standardfunksjonen hoppes over, eller ingenting. |

`physics` kjører etter `tick`. Svar med en `Vec3` for bevegelse som tar hensyn til kollisjoner, eller ingenting for å stå stille. `collide` melder bare om overlapping uten å skyve. `hurt` kjører etter kampkjeden. 1 godtar treffet, mens 0 eller tomt svar ignorerer det.

En forsinkelse er en `u32` i little-endian-format på 1–72 000 tick. Etter denne tiden får blokken en ny tick hvis den fortsatt har samme tilstand. Andre svar får kallet til å feile. Et mislykket kall endrer ingenting.

Kallene kjører på ticktråden i regionen til blokken eller entiteten og bruker tickbudsjettet. De kan lese regionens blokker med `block_get`, `blocks_read` og `world_top_y`. `use`, `break` og `interact` kjører når spilleren handler. De øvrige tilbakekallene for en blokk settes i kø i verdenen og kjøres i mottaksrekkefølge når trinnet som utløste dem, avsluttes. Det kan være en planlagt tick eller en pakke fra en spiller. Nye kall de utløser, settes bakerst i køen. Kjeden stoppes etter 512 kall, og serveren logger det den hoppet over.

I SDK-et tar `@block` og `@entity` et `on_`-argument per tilbakekall som navngir funksjonen som skal kalles, og legger tilbakekallet til i `callbacks`.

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

Funksjonene `on_neighbor`, `on_tick`, `on_random_tick` og `on_place` for en blokk returnerer en forsinkelse, med 0 for ingen. `on_use` og entitetens `on_interact` returnerer om de håndterte bruken. `on_break` og entitetens `on_tick` returnerer ingenting.

En egendefinert blokk angir typen blokkentitet i `block_entity`. Med `ticks: 1b` på denne typen får pluginen som registrerte den, et tilbakekall for hver tick der blokkentiteten kan kjøre, i blokkentitetsrekkefølge. Målet er handlet til oppføringen for blokkentitetstypen. Inndataene er `BLOCK_CALLBACK_TICK` etterfulgt av `BlockTickCall`, og svaret må være tomt. Bruk `block_entity_nbt_read` og `block_entity_nbt_merge` for lagrede data. Med `sync: 1b` (standard) sendes endrede data og opprinnelige chunkdata til klienter med en ID-tilordning eller en vanilla-visning av typen.

## Klienter {#clients}

Biomer, dimensjonstyper, enchantments og skadetyper har synkroniserte registre. Serveren sender dem til hver klient under konfigureringen og tar med egendefinerte oppføringer.

De andre registrene sendes ikke under konfigureringen. Blokker, items med `base` og entiteter med `template` har vanilla-visninger. Kommandotrær bruker `fallback` for en egendefinert argumenttype. En modifisert klient kan bruke egne ID-er via tilkoblingens [ID-tilordning](raw-packets.md#registry-remapping).

### Blokker på vanilla-klienter {#blocks-on-vanilla-clients}

Hver egendefinert blokktilstand sendes som en vanilla-tilstand angitt med `shown`. Standard er malens tilstand med samme verdier for felles egenskaper. Egenskaper som er utelatt i `shown`, får verdiene fra den egendefinerte tilstanden hvis blokken som vises, har disse egenskapene. En egendefinert blokkentitet sendes som vanilla-typen til blokkene som vises, hvis alle de tilknyttede blokkene vises med samme type. Ellers sendes den ikke.

Hvis en egenskap har samme navn som en egenskap i malen, får hver tilstand oppførselen til den tilsvarende tilstanden i malen. En blokk basert på `minecraft:redstone_lamp` med egenskapen `lit` gir lysnivå 15 når den lyser. En blokk basert på `minecraft:oak_door` med dørens egenskaper får dørens form i hver tilstand. Hvis malen mangler en egenskapsverdi, brukes malens standardverdi. Nøkler i definisjonen har forrang over malens nøkler.

En vanilla-klient forutsier blokkens kollisjonsform, omriss, lys, ugjennomsiktighet, væske, mulighet for erstatning, hardhet og hva som skjer ved bruk. Hvis en tilstand avviker fra den viste tilstanden på noen av disse punktene, avviser serveren blokken med mindre pluginen har `modded_clients`. Ellers ville klienten behandlet kollisjon, belysning, utvinning eller bruk annerledes enn serveren. En blokk med et `use`-tilbakekall kan ikke vises som en blokk der klienten forutsier bruken, for eksempel en kiste eller dør. En blokk som beholder malens bruksfunksjon, må ha alle egenskapene til malen med verdiene i samme rekkefølge. Serveren avviser også blokker som vises som en blokk der klienten flytter formen etter plassering eller hva som står på den, for eksempel blomster, bambus, stillas og puddersnø. Serveren flytter ikke formen til egendefinerte blokker. Lyder, redstone-signaler, eksplosjonsmotstand og tilfeldige tick forutsies ikke og kan avvike. En `shown` som ikke er en vanilla-blokktilstand, avvises både med og uten `modded_clients`.

Blokktagger og statistikk som sendes til vanilla-klienter, utelater egendefinerte blokker. Tilkoblinger med egen ID-tilordning for blokker får de tilordnede ID-ene. Det samme gjelder alle tilkoblinger når en plugin tilordner blokk-ID-er for hele serveren. Verdenen lagrer egendefinerte blokker etter ID. En server uten pluginen leser dem som luft.

Sett `display` i en blokk- eller entitetsdefinisjon til en ID for en itemmodell, for eksempel `lamps:lamp`. Med `@block` bruker du `display: "lamps:lamp"`. Med `@entity` bruker du et `display`-felt og en `template`. Ta med `assets/lamps/items/lamp.json` i pluginens resource pack. Bare vanilla-klienter som har lastet inn den tilsendte pakken, ser den ekstra itemvisningen som er sentrert på blokken eller følger entiteten. Malen bestemmer fortsatt kollisjoner og treffbokser. Visningen lagres ikke, og det går ikke an å samhandle med den.

### Items på vanilla-klienter {#items-on-vanilla-clients}

Et items `base` er et annet vanilla-item enn luft. Alle klienter får en stabel av basisitemet med itemets egne komponenter lagt over basiskomponentene. I `custom_data` settes `"calcite:item"` til itemets ID. Stabelen beholder dermed itemets navn, stabelstørrelse og øvrige komponenter, men ser ut som basisitemet. Et item uten eget `item_name` får navn fra oversettelsesnøkkelen `item.<namespace>.<path>`, som en resource pack kan angi. Ellers brukes stien med stor forbokstav i hvert ord, slik at `lamps:lamp` blir `Lamp`. Oppskrifter, oppskriftsboken og komponenter som lister opp items, for eksempel `repairable`, viser basisitemet. Itemet utelates fra itemtagger, og statistikken sendes ikke.

Serveren avviser et item uten `base` med mindre pluginen har rettigheten `modded_clients`, siden bare en klient med en mod som legger til itemet, kan vise det.

Klienten kan skrive til `custom_data` i kreativ modus som i vanilla. Dermed kan en spiller i kreativ modus lage en stabel av et egendefinert item ved å merke en stabel av basisitemet. Serveren gjør den om til det egendefinerte itemet uten pluginens egne komponenter, som aldri sendes til klienten. Et item med `creative` satt til false (standard true) kan ikke lages slik. Serveren ignorerer forsøk på å fylle en plass med det i kreativ modus. En stabel som er eller inneholder et slikt item, kan heller ikke flyttes eller fjernes i kreativ modus. Klienten får tilsendt plassen på nytt.

Serveren styrer `"calcite:item"` i `custom_data`. `registry_register` avviser en itemdefinisjon med komponenter som setter denne verdien, og `item_make` avviser komponenter som setter den.

## Registrer en oppskrift

Kall `recipe_register` når utvidelsen lastes inn. En oppskrift med samme nøkkel i en datapakke har forrang. Start serveren på nytt etter at du har endret oppskriftene i utvidelsen. Sett `player_only` til `true` hvis bare spillere skal kunne bruke en oppskrift i håndverksrutenettet.

Se [registre](../../../../../docs/plugins/api/registry.md).
