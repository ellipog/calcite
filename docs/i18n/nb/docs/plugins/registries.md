---
title: Registre
description: Legg til blokker, items, entitetstyper, oppskrifter og andre registeroppføringer når en plugin lastes inn, og se hvordan de vises hos klientene.
---

# Registre

Når en plugin lastes inn, før verdenen lastes inn, kan den legge til blokker med tilstander, items, entitetstyper og andre oppføringer i spillregistrene. Nye oppføringer legges til sist i hvert register. Egendefinerte oppføringer får numeriske ID-er etter alle vanilla-oppføringene i samme register, så alle vanilla-ID-er forblir uendret. Verdenen lagrer ID-er med navnerom. Dermed beholder den egendefinerte blokker og items selv om en pluginoppdatering gir dem nye numre. Registrene låses når alle plugins er lastet inn. Unntaket er når en plugin [lastes inn på nytt mens serveren kjører](reloading.md). Da kan den legge til eller oppdatere enkelte oppføringer som beskrevet nedenfor hvis operatøren har satt `plugin-reload-registry-policy=reconfigure`.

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
| `@item(id, base:)` | Et item der feltene med standardverdiene utgjør definisjonen. Feltene er `max_stack` (`i32`), `components` (en `String` med SNBT for en sammensatt verdi, for eksempel `#"{'minecraft:rarity': 'rare'}"#`), `block`, `base` og `crafting_remainder` (`String`), `can_fit_inside_container` (`bool`), `creative`, `swings` og `breaks_blocks` (`bool`), `use_duration` (`i32`), `callbacks` (en `List<String>` med literaler), `storage`, `reloadable` og `retired` (`bool`). Du kan angi `base` som argument i stedet for som felt. Bygget feiler hvis et felt har feil navn eller type, eller hvis serveren avviser verdien, for eksempel en `max_stack` utenfor intervallet 1–99 eller en ugyldig ID i `block` eller `base`. |
| `@entity(id)` | En entitetstype på samme måte, med `template` og `display` (`String`), `width`, `height` og `eye_height` (`f32`), `category` (`String`), `tracking_range` og `update_interval` (`i32`), `fire_immune`, `summonable`, `sync_velocity`, `no_gravity`, `no_physics`, `saved`, `solo_rider`, `attached`, `pickable` og `ignore_rider_moves` (`bool`), `pick_item` (`String`), `held` (en `String` med SNBT for en liste med 3 tall), `mob` (en `String` med SNBT for en sammensatt verdi), `data` (en `String` med SNBT for en liste over sammensatte verdier for dataplassene) og `callbacks` (`List<String>`). For hver plass i `data` kontrollerer serveren `codec` og at `default` passer til den når pluginen lastes inn. |
| `@fluid(id)` | En væske der feltene med standardverdiene utgjør definisjonen: `block` og `bucket` (`String`), `tick_rate`, `spread` og `slope_distance` (`i32`), `source_conversion` (`bool`), `turns_lava` (`List<String>`), `physics` (`String`: `none`, `water` eller `lava`), `fall_distance` (`f32`) og `translation_key` (`String`, nøkkelen klienten oversetter til navnet, som standard blokkens). `REGISTRY_FLUID`-definisjoner tar de samme nøklene. |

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

Registrering krever rettigheten `registries`. Serveren gir den når `plugin.toml` ber om den, med mindre operatøren har nektet den. Med `require-trusted-plugins=true` må operatøren legge pluginen i `trusted-plugins` eller tildele rettigheten ([rettigheter](capabilities-and-budgets.md#capabilities)).

```toml
# plugins/capabilities.toml
[plugins.lamps]
grant = ["registries"]
```

## Kall {#calls}

Disse kallene fungerer bare i den globale instansen mens pluginen lastes inn. `recipe_register` og `loot_table_add` har egne avsnitt: [oppskrifter](#recipes) og [loot-tabeller](#loot-tables).

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `registry_register(registry, name, definition)` | Legger til en oppføring i et `REGISTRY_*`-register og returnerer handlet. `name` ligger i pluginens navnerom, som er ID-en til pluginen. `lamp` og `lamps:lamp` er det samme. `definition` er en sammensatt NBT-verdi med nøklene nedenfor. | `missing_capability` uten `registries`. `wrong_phase` etter innlasting. `bad_argument` ved ugyldig register eller ID, feil navnerom, reservert navn (i `minecraft` eller `calcite` eller brukt av vanilla) eller en definisjon som ikke er en lesbar sammensatt NBT-verdi. Gjelder også et item uten `base` når pluginen mangler `modded_clients`, en blokk der `shown` ikke er en vanilla-blokktilstand, og en blokk som en vanilla-klient vil forutsi annerledes enn serveren uten `modded_clients`. `last_error` sier hva som er galt med en definisjon. `conflict` hvis navnet er i bruk. `budget_exceeded` hvis definisjonen er for stor for kallet. |
| `block_states_register(block, properties)` | Gir en egendefinert blokk tilstander og returnerer ID-en til den første. De øvrige følger i rekkefølge etter et tallsystem med blandet grunntall. Egenskapene sorteres etter navn, og den siste endres raskest. | `missing_capability`, `wrong_phase` etter innlasting, hvis blokken allerede har fått tilstander eller neste blokk er registrert. `bad_handle` hvis handlet ikke viser til en egendefinert blokk. `denied` for en annen plugins blokk. `bad_argument` ved uleselige egenskaper, en `shown` som ikke er en vanilla-blokktilstand, eller, uten `modded_clients`, en tilstand som en vanilla-klient forutsier annerledes enn serveren. `budget_exceeded`. |

`properties` er en sammensatt verdi som inneholder `properties` med verdilisten for hver egenskap, `default` med verdiene i standardtilstanden og `states` med en liste over sammensatte verdier. Hver av disse har `when` med egenskapsverdiene den gjelder for og egne blokknøkler for lys, form og signaler i disse tilstandene. Navn og verdier kan inneholde ASCII-bokstaver, sifre, `_`, `-`, `.` og `+`, som kommandoer kan lese uten anførselstegn. En blokk kan ha opptil 65 536 tilstander. Verdier som teller opp fra en `i32` med én om gangen, for eksempel `0`, `1` og `2`, gir en heltallsegenskap av typen `i32`. Hvis verdiene starter på eller under 2 147 483 647 og fortsetter forbi grensen, avvises de med `bad_argument`. Du kan også angi tilstandene i blokkdefinisjonen med de samme nøklene. Angi dem før neste blokk registreres. En blokk uten angitte tilstander har én tilstand.

`id_resolve` finner egendefinerte oppføringer etter navn på samme måte som vanilla-oppføringer.

Et `calcite.registry_sets.RegistrySet` lagrer oppføringer fra ett register i den rekkefølgen de ble lagt til. `add` og `add_entry` gir false for duplikater. `names` gir et øyeblikksbilde. `entries` slår opp navnene for dette kallet.

Bruk `from_nbt` og `to_nbt` for predikater som tar et navn, en navneliste eller en tagg som `#minecraft:logs`. Taggen beholdes. `contains` sjekker gjeldende pakker med `id_in_tag`. Det kan feile under lasting eller hvis taggen er ukjent. For en tagg gir `names` verdien `none` og `entries` gir `unsupported`. `entries` gir `not_found` hvis en omlasting har fjernet ett av navnene. `contains` virker fortsatt for de andre. I en [live-instans](live-instance.md) viser `live_tag` hva en tagg inneholder. I et `"feature"`-kall kan bare blokktagger sjekkes, og en tagg som ikke finnes, inneholder ingenting.

```calx
import calcite.{AbiError, REGISTRY_BLOCK, RegionCtx, RegistryEntry}
import calcite.registry_sets.{RegistrySet}

fn accepts(ctx: RegionCtx, block: RegistryEntry) -> bool ! AbiError {
    let logs = try RegistrySet.tag(REGISTRY_BLOCK, "minecraft:logs")
    return try logs.contains(ctx, block)
}
```

I en live-instans av en native plugin utvider `set.snapshot(ctx)` en tagg i pakkenes rekkefølge eller kontrollerer en eksplisitt liste i den rekkefølgen navnene ble lagt til. Resultatet er et `RegistrySnapshot` med hvert navn én gang. En tom tagg er gyldig. En manglende tagg gir `not_found`, og byttetabeller og dimensjoner gir `unsupported`. Et øyeblikksbilde av en tagg hopper over deaktiverte items og beholder rekkefølgen på resten av oppføringene. For eksplisitte lister virker `set.explicit_snapshot(ctx)` i alle omfang, også i WebAssembly.

Hent antallet med `len()`, gå gjennom `names()` eller sjekk et lagret navn med `contains_name`. Bruk `contains(ctx, entry)` for å sjekke et handle fra gjeldende kall og `entries(ctx)` for å slå opp alle navnene på nytt. Hvis ett oppslag feiler, får du ingen delvis liste. Et øyeblikksbilde lagret i live-instansen beholder navnene sine etter `/reload`. Ta et nytt øyeblikksbilde av den opprinnelige mengden for å se endringene. `/plugin reload` erstatter live-instansen og forkaster øyeblikksbildene i den.

`intersection` og `difference` beholder rekkefølgen fra venstre side. `union` legger til nye navn i rekkefølgen de står i på høyre side. Blander du registre, får du `bad_argument` selv med tomme øyeblikksbilder.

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

## Velg dyrevarianter {#choosing-animal-variants}

Når programtillegget er lastet, gir `ctx.synced_entry_name("cat_variant", "black")` svaret `minecraft:black` hvis oppføringen er aktiv. Oppslaget bruker det synkroniserte registeret som er bundet til kallet. En fil på disken er ikke nok til å aktivere en oppføring. Et ukjent navn eller et register utenfor denne gruppen gir `not_found`.

Bruk `calcite.variants` i en region eller med `whole_world` for å velge [registrerte varianter](live-instance.md#animal-variants) for en eksisterende katt, høne, ku, frosk, gris, ulv eller zombienautilus. `AnimalVariants.read` leser alle NBT-dataene til enheten. `VariantEdit` sjekker verdiene du gir for `skin` og `sound` mot arten før den legger én endring i kø med `world_write`. Frosker og zombienautiluser kan bare få endret utseendet.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.variants.{Animal, AnimalVariants, VariantEdit}

pub fn black_cat(ctx: RegionCtx, cat: Entity) ! AbiError {
    let current = try AnimalVariants.read(ctx, cat)
    if current.animal != Animal.Cat or current.skin == "minecraft:black" { return }
    try (VariantEdit { skin: some(String("black")) }).apply(ctx, cat)
}
```

Felt du utelater, beholder verdien. Et vellykket kall legger endringen i kø. Les dyret på nytt i et senere tilbakekall for å bekrefte resultatet. Et dyr du har spawnet tidligere i samme kall, kan ikke leses eller endres ennå og gir `stale_handle`. Oppgi heller `variant` i NBT-en til `entity_spawn`.

## Spillhendelser {#game-events}

Bruk `ctx.id_resolve(REGISTRY_GAME_EVENT, "minecraft:step")` i et hvilket som helst virkefelt for å få handlet til et skritt. Send det til `ctx.game_event_info` for å lese rekkevidden (`range`) på 16 blokker og frekvensen (`frequency`) på 1. Dette krever ingen ekstra rettigheter. En live-plugin kan sende hendelsen med `live_game_event`.

Rekkevidden avgjør hvilke chunkseksjoner serveren søker i. Hver lytter sjekker også sin egen avstand. Bruk `id_in_tag` for å sjekke gjeldende tagger fra datapakkene. Frekvens 0 betyr at hendelsen ikke har noen vibrasjonsfrekvens.

Fra API 1.122 kan en plugin angi rekkevidde og frekvens for egne hendelser. Ved innlasting sender du registeret `REGISTRY_GAME_EVENT`, navnet `bell` og denne NBT-forbindelsen til `registry_register`.

```snbt
{notification:{radius:8,frequency:4}}
```

I navnerommet `camp` blir ID-en `camp:bell`. Legg den til i `data/minecraft/tags/game_event/vibrations.json` i en datapakke slik at sensorene hører bjellen. En live-plugin kan så kalle `live_game_event` med denne ID-en. Etter en ny innlasting gjelder taggene i de nye pakkene.

En `radius` på 16 er nok for alle lyttere i spillet. En sculk-sensor hører opptil 8 blokker unna, og en kalibrert sensor, en warden eller en allay opptil 16. En større gir bare serveren flere chunk-seksjoner å lete i. Hos en plugin laget for et eldre API blir en slik `notification` liggende som rene data, og serveren logger en advarsel.

Tidligere API-versjoner og definisjoner uten `notification` reserverer bare navnet. Lesing av innstillingene gir `unsupported` og sending av hendelsen gir `not_found`.

## Effekter og drikker {#effects-and-potions}

Bruk `calcite.status_effects` i alle virkeområder. `EffectType.read(ctx, speed, 1)` (`effect_info`) gir fargen og kategorien for Hurtighet II. Listen `modifiers` viser hvor mye bevegelsesfarten endres. `potion_effects(ctx, potion, 0.5f32)` gir en `List<ItemEffect>` med halvert varighet, rundet ned til hele ticks med ett tick som minimum. Bruk `effect(ctx, dose)` for å lese definisjonen med den styrken dosen har. Kallene bruker registerhandles. De legger ikke på effekter og tar ikke med egendefinerte effekter fra flasken.

## Taggfiler {#tag-files}

Bruk `calcite.tag_files` til å skrive en tagg i en datapakke. Lagre JSON-innholdet fra `tools_file` på filstien funksjonen returnerer, `data/garden/tags/item/tools.json`. Oppgi `TagEntry.id` uten `#` foran. Bruk `tag: true` for å ta med en annen tagg i samme register og `required: false` for å hoppe over en referanse som mangler.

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

`TagFile.read` og `TagFile.json` bevarer rekkefølgen og gjentatte referanser i én fil. Uten navnerom brukes `minecraft`. Serveren kombinerer pakkene i rekkefølge, utvider nøstede tagger og beholder den første forekomsten av hver oppføring. Bruk `replace: true` for å fjerne bidragene fra tidligere pakker og `live_tag` for å lese de gjeldende medlemmene.

## Dialoglister {#dialog-lists}

Bruk `calcite.dialog_lists` til å lage en meny i en datapakke. Lagre JSON-verdien du får tilbake i `data/garden/dialog/guide.json`, og definer taggen i `data/garden/tags/dialog/trails.json`. Hvis pluginen din skal motta svaret, se [virtuelle dialoger](virtual-objects.md#dialogs).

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

`Dialogs.Tag` tar tagg-ID-en for hele listen uten `#`. `Dialogs.Entries` beholder rekkefølgen og gjentakelsene av dialoger som er angitt med navn eller skrevet direkte i listen. `DialogList.read` godtar også en tom liste eller ett enkelt mål. `json` skriver et enkelt mål uten listen rundt. Navn og tagger uten navnerom får `minecraft`.

`columns` har standardverdien 2 og må være positiv. `button_width` har standardverdien 150 og kan være fra 1 til 1024. Hvis `after_action` skal være `none`, må du sette `pause` til false. `DialogList.live` leser den valgte pakkefilen etter ID. Når serveren laster pakkene, slår den opp ID-er og tagger og kontrollerer formatert tekst, handlinger, innholdselementer og inndatafelt.

`/reload` leser taggene på nytt og beholder dialogdefinisjonene fra oppstarten. Når du endrer en dialogfil, kan `DialogList.live` lese den nye versjonen. Spillerne får fortsatt den gamle versjonen til serveren starter på nytt.

For å vise en liste med [`dialog_show`](virtual-objects.md#pause-screen-dialogs) eller åpne den fra Esc-skjermen gjør du JSON om til NBT med `to_bytes(parse_snbt("{json}")!)`. `to_bytes` ligger i `calcite.kit` og `parse_snbt` i `std.nbt`. Begge kallene godtar opptil 64 nivåer med nesting. En fil i en datapakke kan ha flere.

## Dette kan du registrere {#what-can-be-registered}

| Register | Nøkler i definisjonen |
| --- | --- |
| `REGISTRY_BLOCK` | `template` angir vanilla-blokken som gir blokken oppførselen sin (standard `minecraft:stone`). `shown` er vanilla-tilstanden som vises til vanilla-klienter, for eksempel `minecraft:oak_slab[type=top]`. Andre nøkler er `hardness`, `resistance`, `sound`, `light` og `opacity` (0–15), `collision` og `outline` (lister over bokser `[x0, y0, z0, x1, y1, z1]` i sekstendeler av en blokk), `support` (også bokser: formen som gjelder for det som står på blokken eller henger fra den, standard er kollisjonens), `ignite` og `burn` (0–255, hvor lett ild ved siden av antenner den og brenner den opp, standard er malens), `weak`, `strong` og `conductor` (redstone-signal), `analog` (om en comparator leser den, standard er malens), `loot_table` (det den slipper, standard er den med blokkens egen ID, `<namespace>:blocks/<path>`, hvis datapacken til pluginen eller en verden har den, og ellers malens; `minecraft:empty` gir ingenting) og `tool` (om den bare slipper noe med riktig verktøy), `push` (det et stempel gjør med den: `push_pull`, `push`, `popped`, `immoveable` eller `ignore_entity`), `bounce` (hvor mye av et fall den gir tilbake, 0–1), `replaceable`, `random_ticks`, `solid` (om den hindrer bevegelse, slik at regn stopper på den og mobs regner den som toppen av en kolonne, standard er om den har en `collision`), `suffocates` (om noen med hodet i den kveles), `burns` (om lava setter fyr på den) og `map_color` (nummeret på fargen på kart), alle med malens verdi som standard, `skylight` (om lyset fra himmelen går helt gjennom den), `occludes`, `shape_occludes` og `occlusion` (sidene den dekker, som biter i samme rekkefølge som retningene), som avgjør hvordan den skjuler lys og naboene (standard er malens), `fluid` (væsken i den) og `fluid_level` (0 for en kilde, 1–7 stadig mindre og 8 for fallende), `air`, `fall_damage` (andelen av et fall på den som fortsatt skader, 0–1), `landing_particles` (om det som lander på den, virvler opp støv, standard true), `friction` (hvor glatt den er), `passes_power` (om den sender videre kraften rundt seg der den er en `conductor`, standard true), `wire` (sidene redstone-støv kobler seg til den fra: 1 forskjøvet med retningen fra støvet til blokken (0 ned, 1 opp, 2 nord, 3 sør, 4 vest, 5 øst), og 64 for støv en blokk høyere eller lavere), `pathfindable` (om mobs finner vei gjennom den), `picked` (itemet den plukkes som), `absorbs` (typene kastede items, for eksempel `minecraft:egg`, som forsvinner når de treffer den uten at noe annet skjer), `no_flow` (aksen, `x` eller `z`, som en væske over den ikke renner langs, eller tre steg fra -1 til 1 til blokken den henter `no_flow` fra), `plain_rail` (om den er en skinne som bare gjør det alle skinner gjør, uansett hva malen gjør i tillegg), `door` (om den er en `wooden` dør, en `iron` dør eller en `trapdoor` for mobs, vindladninger og stiger, som går etter `open`, `half`, `facing` og `powered` og lar pluginen åpne den gjennom callbacken `open`), `collision_for` (en sammensatt verdi med kollisjonen for `player`, `item` og `minecart` der den er en annen for dem), `scaffold` (om kollisjonen bare gjelder det som er over den og ikke er på vei ned, som for stillaser, der sniking klatrer ned), `counts_as` (nøkkelen i de lagrede dataene til blokkentiteten for blokktilstanden (`{id, properties}`) den regnes som når det gjelder hvor glatt, hard, høylytt og eksplosjonssikker den er, hva som graver den, hvordan den demper et fall, hva bosser ødelegger og om den styrker et enchanting table), `turned`, `left_right` og `front_back` ([hva tilstandene blir til](#blocks-that-turn) når en struktur snur eller speiler dem), `own_shape` (om pluginen gir enkelte blokker egne bokser med `live_block_boxes`, standard false; der `collision` er tom, er de bare omrisset), `weathers` (blokken den tilfeldig forvitrer til, slik kobber gjør), `age` (hvor forvitret den er, 0–3) og `waxed` (blokken en vokskake gjør den til), `block_entity` og `has_block_entity` (false for tilstander uten blokkentitet), `container` (om hoppere, droppere og craftere legger stabler i den og tar dem ut, slik live-instansen til pluginen svarer på `container_read`), `item` (itemet den er, som en spiller som plukker den får, og som gjør en halvblokk av den dobbel; standard er det første egendefinerte itemet som har den som `block`, og uten et slikt har den ingen) og tilstandene. |
| `REGISTRY_ITEM` | `max_stack` fra 1 til 99 (standard 64), `components` med datakomponentene hver stabel har med mindre annet er angitt, `block` med blokken itemet plasserer når pluginen ikke tar bruken selv, etter reglene for blokkens `template` (en halvblokk blir dobbel, trapper snur seg, en mur kobler seg til, og en dør får den øvre halvdelen), `base` med vanilla-itemet som vises til vanilla-klienter, `creative` som avgjør om spillere i creative kan lage det (standard true), `use_duration` med hvor mange tick en bruk varer, minst 1 (standard er det komponentene sier), `crafting_remainder` med itemet hvert eksemplar etterlater ved crafting, brygging eller som brensel, `can_fit_inside_container` som sier om det kan legges i en beholderobjekt som en shulker-boks, standard false når blokken er en shulker-boks og true ellers, `swings` som er false når armen til spilleren som holder det står stille, `breaks_blocks` som er false når en spiller ikke ødelegger blokker med det i hovedhånden, og `callbacks`, en liste med `use_tick`, `finish`, `release`, `stacked_on`, `stacked_on_me` og `dispense`. |
| `REGISTRY_DATA_COMPONENT_TYPE` | `codec`, `persistent`, `synced` og `predicate`, et item-predikat som følger med, for kommandoer og datapacks: `id` er navnet i `minecraft:data_component_predicate_type`, `field` er feltet i kodekens record som sammenlignes med verdien det får, og `default` er verdien til feltet for en stabel uten komponenten. |
| `REGISTRY_BLOCK_ENTITY_TYPE` | `blocks` med blokkene den kan tilhøre, `ticks` og `sync` som avgjør om endringer sendes til spillerne i chunken. |
| `REGISTRY_ENTITY_TYPE` | `mob` [gjør den til en mob](entities.md#mobs). `template` angir vanilla-typen som vises til klienter uten den egendefinerte typen. `width` og `height` skal være endelige tall på minst 0 (0 × 0 som `marker` i vanilla). Andre nøkler er `eye_height`, `category`, `tracking_range` i chunker og `update_interval` i tick, `fire_immune`, `summonable`, `sync_velocity` (om bevegelsen sendes når den endres, standard true), `no_gravity`, `no_physics` (om den går gjennom blokker når pluginen flytter den), `held` (`[x, y, z]`, stedet der det den rir på holder den, regnet fra føttene), `saved` (om den lagres med chunken, også det som rir på den, standard true), `solo_rider` (om en spiller som er alene på den, tar den med seg når spilleren går ut, som med en hest, i stedet for å la den bli i chunken, standard true), `attached` (om den henger på en blokk slik et maleri gjør: et stempel, en shulker eller annet som flytter eller dytter den, kaller `hurt` med `minecraft:generic_kill` i stedet for å flytte den, og en eksplosjon som lar blokker være i fred eller kommer fra noe i vann, når den ikke, standard false), `pickable` (om piler og andre prosjektiler, fiskekroker og spyd treffer den, ut fra boksen dens, og kaller `hurt` når de gjør skade, standard false), `ignore_rider_moves` (om det klienten til en spiller som rir på den, sier om hvor den er, ikke har noen virkning, for et kjøretøy som hver klient flytter selv mens pluginen bestemmer hvor det er. Uten den blir en posisjon mer enn en blokk unna logget og den riktige sendt tilbake. Med den teller en annen posisjon enn serverens bare som at spilleren gjør noe, for tidsgrensen for inaktivitet, standard false), `pick_item` (itemet en spiller får ved å plukke den med den midterste museknappen) og `data` med egne synkroniserte dataplasseringer. |
| `REGISTRY_FLUID` | `block` er væskeblokken, der egenskapen `level` sier hvor mye det er av den, 0 for en kilde, 1–7 stadig mindre og 8 for fallende (uten den renner væsken ikke). `bucket` er bøtta, som spillere og dispensere tømmer og fyller. `tick_rate` er antall tick mellom stegene (standard 5). `spread` er hvor langt den renner på flat mark, 1–8 (standard 4; vanilla-reglene har ingen av avstandene 4–6, så de gir 3; vann har 7). `slope_distance` er hvor langt den leter etter en vei ned, 1–8 (standard 4). `source_conversion` avgjør om to kilder lager en tredje (standard true). `turns_lava` er to blokktilstander, for eksempel `minecraft:oak_log[axis=x]`, som en lavakilde og rennende lava ved siden av blir til. `physics` er hvordan det som er i den beveger seg: `none` som i luft (standard), `water` slik at det svømmer, flyter og drukner som i vann, eller `lava` slik at det bremses som i grunn lava uten å brenne, og items synker. `translation_key` er nøkkelen klienten oversetter til navnet (standard blokkens, `block.<namespace>.<path>`). `fall_distance` er andelen av et fall som er igjen etter hver bevegelse i den, 0–1 (standard 0 for `water`, 0.5 for `lava`, 1 for `none`). En annen væske renner bare inn på plassen dens hvis blokken er i blokk-taggen `minecraft:washed_away_by_fluids`, slik vann og lava er. Datapacken til pluginen legger den til der. Det er plass til 29 væsker for alle plugins til sammen. |
| `REGISTRY_MENU` | `slots`, `screen`. |
| `REGISTRY_PARTICLE_TYPE` | `always_show`, `codec`. |
| `REGISTRY_GAME_EVENT` | Valgfri `notification` med nøyaktig to heltall, `radius` fra 0 til 128 og `frequency` fra 0 til 15. Med disse innstillingene kan hele ID-en være opptil 256 byte. |
| `REGISTRY_SOUND_EVENT` | `range` angir den faste avstanden lyden høres på. |
| `REGISTRY_RECIPE_SERIALIZER` | `codec`. |
| `REGISTRY_COMMAND_ARGUMENT_TYPE` | `codec` og `fallback`, en vanilla-argumenttype (standard `brigadier:string`). |
| `REGISTRY_MOB_EFFECT` | `category` kan være `beneficial`, `harmful` eller `neutral`. Andre nøkler er `color` i formatet `0xRRGGBB` og `instant`. `modifiers` er en liste over det den endrer så lenge den varer, hver med `attribute`, et vanilla-attributt som bare kan stå én gang, `amount` som mengde per nivå og `operation`: `add_value` (standard), `add_multiplied_base` eller `add_multiplied_total`. Alt annet den gjør, står pluginen for. Spillere og mobber beholder den når de lagres, og `/effect` gir den med ID-en. En klient får bare vite om den når en omnummerering har den med. |
| `REGISTRY_MAP_DECORATION_TYPE` | `asset_id` er spriten i klientens `map_decorations`-atlas (standard er typens egen ID), `show_on_item_frame` avgjør om den tegnes på et kart i en ramme (standard false), og `track_count` avgjør om den teller med mot de 256 dekorasjonene et kart kan ha før det ikke tar imot flere bannere (standard false). Merker av typen settes på kart med [`live_map_mark`](live-instance.md#marks-on-maps). En klient uten typen får dem ikke tilsendt. |

Utelatte nøkler får standardverdier, og ukjente nøkler beholdes. Blokker og entitetstyper godtar også `callbacks` med metodene pluginen håndterer for dem, som beskrevet nedenfor. Biomer, dimensjonstyper og skadetyper beholder definisjonen uendret, altså innholdet oppføringen ville hatt i en datapack. Ta med alle nøklene i vanillas fil som klienter leser, ellers kan ikke en klient bli med. Hosten sjekker [enchantments](#enchantments) med samme kodek som for en datapack.

Skadetypene fra programtillegg kommer etter typene fra de valgte pakkene. En pakke kan ta med `frost:chill` i `data/minecraft/tags/damage_type/is_freezing.json`. Kamp bruker taggen og den registrerte definisjonen fra første treff. En pakke og et programtillegg kan ikke definere samme type.

Når gjenstander stables eller må samsvare nøyaktig, sammenligner serveren datakomponentene til et programtillegg ut fra de lagrede NBT-verdiene. Et programtillegg kan for eksempel skille mellom `"red"` og `"#FF5555"` i et felt som heter `color`. I `minecraft:custom_name` regnes begge fortsatt som samme tekstfarge.

En blokk hvis definisjon har `container`, er også bare tilgjengelig for en annen plugins live-instans når definisjonen har `container_shared: 1b`; uten den gir kallene `not_found` og blokkens instans blir ikke spurt, mens hoppere, droppere og craftere fortsatt når den.

En blokk der definisjonen har `storage: 1b`, lar instansene til andre plugins nå ressurslageret med `live_storage_read` og `live_storage_move` og en `StorageKind`: gjenstand, væske eller energi. Instansen dens svarer på `storage_read` og `storage_move`, og svarer ingenting for typer den ikke støtter. Uten `storage` gir slike kall `not_found`, og blokkens instans blir ikke spurt. Det plassbaserte `container`-grensesnittet er fortsatt eget, for hoppere og inventarer. En plugin på kallersiden kan bruke de typede lagrene i [`calcite.transfer`](live-instance.md#containers-and-stacks).

Definisjonen til en gjenstand kan også ha `storage: 1b`. Da kan instansene til andre plugins lese og endre det den inneholder, med `live_item_storage_read` og `live_item_storage_move`. Se [Live-instanser](live-instance.md#containers-and-stacks).

### Biomer og dimensjonstyper {#biomes-and-dimension-types}

Verdenene kjenner oppføringene en plugin har i `REGISTRY_BIOME` og `REGISTRY_DIMENSION_TYPE`, på samme måte som vanillas. [`world_create`](worlds-and-blocks.md) tar en dimensjonstype fra pluginen. Skriving av seksjoner, redigeringer, providere for verdensgenerering, `/fillbiome` og `/locate biome` tar biomene dens, og de lagres med chunkene etter navn.

```calx
_ = try ctx.registry_register(REGISTRY_BIOME, String("maze"), try nbt(#"{temperature: 0.8f, downfall: 0.4f, has_precipitation: 0b, effects: {water_color: 4159204}, attributes: {"minecraft:visual/fog_color": "#c8b45a"}}"#))
_ = try ctx.registry_register(REGISTRY_DIMENSION_TYPE, String("level"), try nbt(#"{min_y: 0, height: 128, logical_height: 128, has_skylight: 0b, has_ceiling: 1b, has_fixed_time: 1b, has_ender_dragon_fight: 0b, ambient_light: 0.5f, coordinate_scale: 1.0d, infiniburn: "#minecraft:infiniburn_overworld", monster_spawn_light_level: 0, monster_spawn_block_light_limit: 0, attributes: {}}"#))
```

- `min_y` og `height` må være multipler av 16, og verdenen må ligge mellom -2032 og 2032. Ellers åpnes ikke verdenen.
- Vanillas generatorer plasserer ikke biomet til en plugin. Det er pluginen som setter det inn i en verden.
- Uten pluginen har en chunk som er lagret med biomet, `minecraft:plains` der.
- Ikke nevn en av dem i en tagg i en datapack. Taggene lastes før disse oppføringene, så serveren starter ikke.

### Blokker som snur seg {#blocks-that-turn}

En struktur som plasseres snudd eller speilet av `/place`, en strukturblokk, en jigsaw eller verdensgenereringen, og `blocks_transform`, snur og speiler tilstandene til vanilla-blokker. Blokken til en plugin blir som den er, med mindre definisjonen sier hvilken av tilstandene hver tilstand blir til:

| Nøkkel | Etter |
| --- | --- |
| `turned` | En kvart omdreining med klokka. En halv omdreining er to av dem, og en kvart omdreining mot klokka er tre. |
| `left_right` | Speiling fra venstre til høyre: nord og sør bytter plass. |
| `front_back` | Speiling fra front til bakside: øst og vest bytter plass. |

Hver av dem er en heltallstabell med ett tall for hver av blokkens tilstander, i rekkefølgen `block_states_register` gir dem, 0 for den første. En blokk som vender mot `north`, `east`, `south` eller `west`, i den rekkefølgen:

```
{properties: {facing: ["north", "east", "south", "west"]}, turned: [I; 1, 2, 3, 0], left_right: [I; 2, 1, 0, 3], front_back: [I; 0, 3, 2, 1]}
```

En liste med feil lengde, eller med et tall som ikke er en av blokkens tilstander, avvises med `bad_argument`: av `registry_register` når definisjonen har `properties`, og ellers av `block_states_register`. En blokk som aldri får tilstander, snur seg ikke.

## Enchantments {#enchantments}

Med `registries` registrerer du en `Enchantment` under lasting eller sender feltene fra en datapack som NBT til `registry_register(REGISTRY_ENCHANTMENT, ...)`. Serveren kjører de vanilla-effektene den støtter i `effects`. Bruk en hendelsesbehandler i pluginen for å gi en egendefinert statuseffekt. Her bruker pluginen også `events` og `world_write` til å gi ett erfaringspoeng per nivå ved hvert angrepsforsøk, selv når målet ikke tar skade.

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

Prøv `/enchant @s runes:edge 2` med et sverd i hånden. `level_on` leser aktive nivåer, `stored_in` leser lagrede nivåer og `book` lager en fortryllet bok. `Levels.of` velger komponenten for en `ItemEdit`. Med `Levels.set` fjerner 0 fortryllelsen, mens 1 til 255 angir nivået uten å sjekke vanlige grenser og konflikter. Bruk `Levels.put` før du bygger stabelen.

Etter innlasting kan du bruke `supports(ctx, id, edit.item_id())` ([`enchantment_supports`](api/inventory.md#enchantment_supports)) fra `calcite.enchantments` for å sjekke gjenstandstypen. Legg til `primary: true` for å sjekke om gjenstanden er blant de primære. Ved nivåbasert utvalg hoppes denne sjekken over for en vanlig bok (`minecraft:book`). `conflicts(ctx, a, b)` ([`enchantment_conflicts`](api/inventory.md#enchantment_conflicts)) sjekker begge veier og regner en fortryllelse som i konflikt med seg selv. Bruk `levels.conflicts(ctx, id)` for aktive eller lagrede nivåer. Et ukjent navn gir en feil selv om det allerede finnes en konflikt.

`preview(ctx, edit, 20, 42)` ([`item_enchantment_preview`](api/inventory.md#item_enchantment_preview)) gir en frittstående `List` med par (full fortryllelses-ID, nivå) i den rekkefølgen de ble valgt, for kostnad 20 og frø 42. Utvalget bruker stabelens `enchantable`-verdi og `minecraft:in_enchanting_table`. Send inn `tag: ""` for alle fortryllelser. En manglende tagg gir en feil. Listen er tom hvis ingen oppfyller kravene. For en vanlig bok viser utvalget hvilke nivåer som kan lagres. Sjekk eksisterende nivåer separat før du kombinerer dem. Forhåndsvisningen lar gjenstanden, inventaret, erfaringen og spillerens frø være uendret. Forhåndsvisningen slutter før fortryllelsesbordets siste trinn. Hvis bordet velger flere fortryllelser for en vanlig bok, fjerner det én tilfeldig. Hvis noen gjenstår, trekker det et hint.

Vanilla-klienter får oppføringen under konfigurasjonen. Legg ID-en i `#minecraft:in_enchanting_table` i en datapack for å tilby fortryllelsen ved bordet. Behold samme ID etter omstart. En duplikat-ID i en pakke stopper innlastingen, og en omlasting kan ikke fjerne en fortryllelse.

En fortryllelse kan vise til gjenstander, blokker, enhetstyper, lyder og statuseffekter som en plugin registrerer senere. Serveren utelater effekter som vanilla-klienten ikke kan lese, fra kopien den sender. Hvis en referanse fortsatt mangler når pakkene er lastet, varsler Calcite og hopper over den berørte delen. Fra API 1.56 kan du sjekke `last_error` etter `bad_argument` hvis definisjonen er ugyldig. Eldre plugins, også de for 1.0, kan fortsatt sende null byte eller en vilkårlig NBT-sammensetning. Calcite beholder lesbare felt, bruker standardverdier for resten og varsler én gang per berørt definisjon.

Hvis pluginen eller pakken mangler ved oppstart, beholder en kjent gjenstand gyldige egendefinerte nivåer i `calcite:inactive_enchantments` på rotnivå i stabelen, atskilt fra `custom_data`. Når definisjonen er tilbake, gjenoppretter den vanlige kodeken nivåene når gjenstanden leses fra lagring eller en plugin henter stabelen tilbake fra lageret sitt. Fjerner du komponenten uttrykkelig, har det forrang. Ellers vinner dagens nivå over det lagrede nivået med samme ID.

Fra API 1.56 kan `ItemEdit` og `inventory_set` beholde feltet ved kopiering av en stabel. En ny stabel har det ikke. For eldre API-versjoner skjuler Calcite feltet ved lesing av inventaret og i gjenstandsfelt i hendelser. Calcite kan beholde nivåene når pluginen leser en stabel og skriver en tilsvarende endring til samme plass i samme kall. Ved kopiering til en annen plass kan nivåene gå tapt. Ta sikkerhetskopi før du fjerner gjenstandstyper eller bytter til en eldre server.

## Callbacks {#callbacks}

For hver callback i `callbacks` kaller hosten pluginen som registrerte den egendefinerte blokken eller entitetstypen, med kalltypen `callback`. Målet er handlet til registeroppføringen for typen. Inndataene starter med biten for callbacken som en `u32` i little-endian-format, etterfulgt av datastrukturen for kallet.

| Callback | Tidspunkt | Svar |
| --- | --- | --- |
| Blokk `neighbor` | Etter malens callback når en naboblokk endres. | En forsinkelse eller ingenting. |
| Blokk `tick` | Etter malens callback ved en planlagt tick for blokken. | En forsinkelse eller ingenting. |
| Blokk `random_tick` | Etter malens callback ved en tilfeldig tick. Tilstander får tilfeldige tick med mindre annet er angitt for tilstanden. | En forsinkelse eller ingenting. |
| Blokk `place` | Etter malens callback når blokken plasseres. | En forsinkelse eller ingenting. |
| Blokk `use` | Før malens callback når en spiller bruker blokken. | 1 hvis pluginen håndterte bruken slik at malens funksjon hoppes over, eller ingenting. |
| Blokk `break` | Etter malens callback når en spiller som ikke er i creative, ødelegger blokken med noe som kan høste den, der `playerDestroy` kjører i vanilla. | Ingenting. |
| Entitet `tick` | Etter entitetens egen tick når turen avsluttes. | Ingenting. |
| Entitet `physics` | Etter `tick`, med posisjonen til entiteten og hvordan den beveger seg. | En `Vec3` med bevegelsen entiteten skal få. Hver akse må være et endelig tall på høyst 10 blokker. Serveren stopper den mot blokker. Returnerer du ingenting, står den stille. |
| Entitet `interact` | Før standardfunksjonen når en spiller bruker entiteten. | 1 hvis pluginen håndterte bruken slik at standardfunksjonen hoppes over, eller ingenting. |
| Entitet `collide` | Når en annen entitet overlapper den. Ingen av dem skyves. | Ingenting. |
| Entitet `hurt` | Når entiteten blir truffet, etter en eventuell kampleverandør, med skadetypen, angriperen og skademengden. | 1 for å ta imot treffet. 0 eller ingenting ignorerer det, så en type uten denne callbacken kan ikke skades. |
| Blokk `remove` | Når en annen blokk tar plassen. | Ingenting. |
| Blokk `shape` | Etter malens callback når en naboblokk endrer form. | Ingenting. |
| Blokk `inside` | Når boksen til en entitet er i blokkens rom, én gang per tick. | Ingenting. |
| Blokk `land` | For hver bevegelse en entitet gjør mens den står på blokken. | Ingenting. |
| Blokk `step_on` | Hver tick en entitet er på bakken på blokken. | Ingenting. |
| Blokk `fall_on` | Når en entitet lander på blokken etter et fall, før fallet skader den, eller passasjerene hvis det er en gruvevogn. | 1 for at det ikke skal skade, eller ingenting, som overlater det til blokkens `fall_damage` eller det den regnes som med `counts_as`. Det endrer ingenting for en fallende blokk eller en TNT-gruvevogn som eksploderer. |
| Blokk `projectile` | Når et prosjektil treffer blokken. | Ingenting. |
| Blokk `minecart` | Når en gruvevogn kjører langs blokken, hvis den er en skinne. | Ingenting. |
| Blokk `neighbor_changed_entity` | Når det en comparator leser av blokken ved siden av, endres, for eksempel stablene i en beholder. | Ingenting. |
| Blokk `before_break` | Før en spiller ødelegger blokken, også i creative. Blokken og blokkentiteten er der fortsatt. | 1 for at blokken skal bli, eller ingenting. |
| Blokk `pick` | Når en spiller plukker blokken, i stedet for itemet i `picked`. | Stabelen den plukkes som, med lengden foran som en `u32` i little-endian, eller ingenting hvis det ikke blir noen. |
| Blokk `drops` | I stedet for loot tabelen, før noe slippes. Når en spiller ødelegger blokken, er den og blokkentiteten der fortsatt. | Stablene som skal slippes, hver med lengden foran som en `u32` i little-endian. |
| Item `use_tick` | Hver tick en spiller fortsetter å bruke itemet. | Ingenting. |
| Item `finish` | Når bruken har vart alle tickene sine. | 1 når pluginen gjorde det itemet gjør, eller ingenting for å bruke det opp slik `minecraft:consumable` sier. |
| Item `release` | Når spilleren slipper det før den tid. | 1 hvis det gjorde noe, eller ingenting. |
| Item `stacked_on` | Når en spiller klikker på en plass med itemet på pekeren. Klikkene til spillere i creative i eget inventar skjer på klienten. | Det plassen og så pekeren skal ha i stedet, hver stabel med lengden foran som en `u32` i little-endian, eller ingenting for klikkets egen virkning. |
| Item `stacked_on_me` | Når en spiller klikker på plassen itemet ligger i, og stabelen på pekeren ikke tok klikket. | Som `stacked_on`. |

En forsinkelse er en `u32` i little-endian-format på 1–72 000 tick. Etter denne tiden får blokken en ny tick hvis den fortsatt har samme tilstand. Andre svar får kallet til å feile. Et mislykket kall endrer ingenting.

Kallene kjører på tick-tråden i regionen til blokken eller entiteten og bruker tick-budsjettet. De kan lese regionens blokker med `block_get`, `blocks_read` og `world_top_y`, endre dem med `block_set` og `blocks_write` og bruke [entitetskallene](entities.md#calls) på det som er der. Endringene settes i kø bak kallene som allerede venter. `use`, `before_break`, `break`, `interact`, og `fall_on` og `drops` når en spiller faller og graver, kjører når spilleren handler. Det en entitet gjør med en blokk i sin egen tick, `inside`, `land`, `step_on`, `fall_on` og `minecart`, kalles etter at entitetene i verdenen har hatt sin tick, i den rekkefølgen de hadde den. De øvrige callbackene for en blokk settes i kø i verdenen og kjøres i mottaksrekkefølge når trinnet som utløste dem, avsluttes. Det kan være en planlagt tick eller en pakke fra en spiller. Nye kall de utløser, settes bakerst i køen. Kjeden stoppes etter 512 kall, og serveren logger det den hoppet over.

I en plugin med rettigheten `live` går disse kallene til [live-instansen](live-instance.md#what-a-change-sets-off). Der kan de bruke `live_*`-funksjonene, og de teller ikke på tick-budsjettet.

I SDK-et tar `@block` og `@entity` et `on_`-argument per callback som navngir funksjonen som skal kalles, og legger callbacken til i `callbacks`.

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

Funksjonene `on_neighbor`, `on_tick`, `on_random_tick` og `on_place` for en blokk returnerer en forsinkelse, med 0 for ingen. `on_use` og entitetens `on_interact` returnerer om de håndterte bruken. `on_break` og entitetens `on_tick` og `on_collide` returnerer ingenting. Entitetens `on_physics` returnerer en `Vec3?`, og `on_hurt` returnerer om entiteten tar imot treffet.

En wisp som svever 0,02 blokker oppover per tick og bare tar skade av magi:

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

En egendefinert blokk angir typen blokkentitet i `block_entity`. Med `ticks: 1b` på denne typen får pluginen som registrerte den, en callback for hver tick der blokkentiteten kan kjøre, i blokkentitetsrekkefølge. Målet er handlet til oppføringen for blokkentitetstypen. Inndataene er `BLOCK_CALLBACK_TICK` etterfulgt av `BlockTickCall`, og svaret må være tomt. Bruk `block_entity_nbt_read` og `block_entity_nbt_merge` for lagrede data. Med `sync: 1b` (standard) sendes endrede data og opprinnelige chunkdata til klienter med en ID-tilordning eller en vanilla-visning av typen.

## Arketyper for svovelkuber {#sulfur-cube-archetypes}

Bruk `calcite.sulfur` til å beskrive hva som skjer når en svovelkube svelger en blokk. Skriv JSON fra `cube_file` til den returnerte stien i datapakken. `Archetype.read` tar imot JSON direkte. `Archetype.live` bruker `live` til å lese filen fra den valgte pakken med høyest prioritet og returnerer `not_found` hvis den mangler.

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

`Items.Tag` tar navnet på en tagg uten `#` foran. Den separate gjenstandstaggen `#minecraft:sulfur_cube_swallowable` avgjør hvilke gjenstander kuben kan svelge. Flere arketyper kan gjelde for samme gjenstand.

`ExplosionSettings.fuse` er et positivt antall ticks. `SoundSettings.push_sound_cooldown` angis i sekunder. Bruk `DamageAmount` for fast kontaktskade, jevn fordeling, avgrenset normalfordeling eller trapesfordeling. `location_based_effects` beholder JSON for hver effekt og det valgfrie vilkåret. Serveren kontrollerer innholdet og registerreferansene når pakken lastes.

## Skadetyper {#damage-types}

Bruk `calcite.damage_types` til å lage en datapakke. Lagre JSON-innholdet fra `frost_file` på filstien funksjonen returnerer, `data/bells/damage_type/frost.json`. Når serveren har lastet inn pakken, kan du sende `bells:frost` til `live_entity_hurt`. Feltet `message_id` er suffikset i oversettelsesnøkkelen for dødsmeldingen.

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

`DamageType.read` leser JSON, og `DamageType.live` leser den valgte filen i datapakken. Ingen av dem endrer registeret. `exhaustion` må kunne uttrykkes som en endelig `f32`. `DamageType.json` utelater `effects` og `death_message_type` når de har standardverdiene `hurt` og `default`. Tagger for skadetyper hører hjemme i egne filer.

## Klienter {#clients}

Biomer, dimensjonstyper, enchantments og skadetyper har synkroniserte registre. Serveren sender dem til hver klient under konfigureringen og tar med egendefinerte oppføringer.

De andre registrene sendes ikke under konfigureringen. Blokker, items med `base` og entiteter med `template` har vanilla-visninger. Kommandotrær bruker `fallback` for en egendefinert argumenttype. En modifisert klient kan bruke egne ID-er via tilkoblingens [ID-tilordning](raw-packets.md#registry-remapping).

### Blokker på vanilla-klienter {#blocks-on-vanilla-clients}

Hver egendefinert blokktilstand sendes som en vanilla-tilstand angitt med `shown`. Standard er malens tilstand med samme verdier for felles egenskaper. Egenskaper som er utelatt i `shown`, får verdiene fra den egendefinerte tilstanden hvis blokken som vises, har disse egenskapene. En egendefinert blokkentitet sendes som vanilla-typen til blokkene som vises, hvis alle de tilknyttede blokkene vises med samme type. Ellers sendes den ikke.

Hvis en egenskap har samme navn som en egenskap i malen, får hver tilstand oppførselen til den tilsvarende tilstanden i malen. En blokk basert på `minecraft:redstone_lamp` med egenskapen `lit` gir lysnivå 15 når den lyser. En blokk basert på `minecraft:oak_door` med dørens egenskaper får dørens form i hver tilstand. Hvis malen mangler en egenskapsverdi, brukes malens standardverdi. Nøkler i definisjonen har forrang over malens nøkler.

En vanilla-klient forutsier blokkens kollisjonsform, omriss, lys, ugjennomsiktighet, væske, mulighet for erstatning, hardhet og hva som skjer ved bruk. Hvis en tilstand avviker fra den viste tilstanden på noen av disse punktene, avviser serveren blokken med mindre pluginen har `modded_clients`. Ellers ville klienten behandlet kollisjon, belysning, utvinning eller bruk annerledes enn serveren. En blokk med en `use`-callback kan ikke vises som en blokk der klienten forutsier bruken, for eksempel en kiste eller dør. En blokk som beholder malens bruksfunksjon, må ha alle egenskapene til malen med verdiene i samme rekkefølge. Serveren avviser også blokker som vises som en blokk der klienten flytter formen etter plassering eller hva som står på den, for eksempel blomster, bambus, stillas og puddersnø. Serveren flytter ikke formen til egendefinerte blokker. Lyder, redstone-signaler, eksplosjonsmotstand og tilfeldige tick forutsies ikke og kan avvike. En `shown` som ikke er en vanilla-blokktilstand, avvises både med og uten `modded_clients`.

Blokktagger og statistikk som sendes til vanilla-klienter, utelater egendefinerte blokker. Tilkoblinger med egen ID-tilordning for blokker får de tilordnede ID-ene. Det samme gjelder alle tilkoblinger når en plugin tilordner blokk-ID-er for hele serveren. Verdenen lagrer egendefinerte blokker etter ID. En server uten pluginen leser dem som luft.

Sett `display` i en blokk- eller entitetsdefinisjon til en ID for en itemmodell, for eksempel `lamps:lamp`. Med `@block` bruker du `display: "lamps:lamp"`. Med `@entity` bruker du et `display`-felt og en `template`. Ta med `assets/lamps/items/lamp.json` i pluginens resource pack. Bare vanilla-klienter som har lastet inn den tilsendte pakken, ser den ekstra itemvisningen som er sentrert på blokken eller følger entiteten. Malen bestemmer fortsatt kollisjoner og treffbokser. Visningen lagres ikke, og det går ikke an å samhandle med den.

### Items på vanilla-klienter {#items-on-vanilla-clients}

Et items `base` er et annet vanilla-item enn luft. Alle klienter får en stabel av basisitemet med itemets egne komponenter lagt over basiskomponentene. I `custom_data` settes `"calcite:item"` til itemets ID. Stabelen beholder dermed itemets navn, stabelstørrelse og øvrige komponenter, men ser ut som basisitemet. Et item uten eget `item_name` får navn fra oversettelsesnøkkelen `item.<namespace>.<path>`, som en resource pack kan angi. Ellers brukes stien med stor forbokstav i hvert ord, slik at `lamps:lamp` blir `Lamp`. Oppskrifter, oppskriftsboken og komponenter som lister opp items, for eksempel `repairable`, viser basisitemet. Itemet utelates fra itemtagger, og statistikken sendes ikke.

**Kompatible endringer.** Med `reconfigure` kan samme plugin deklarere et item på nytt i `on_load` med andre verdier for `swings` og `breaks_blocks`. Den kan også legge til, endre eller fjerne disse standardkomponentene fra `minecraft` (`custom_name`, `item_name`, `lore`, `rarity`, `item_model`, `custom_model_data`, `dyed_color`, `enchantment_glint_override`, `tooltip_display`, `tooltip_style`, `tool`, `weapon`) og endre varigheten av `use_cooldown`. Nedkjølingsgruppen er fast. Alle andre felt må være like, også basen, stabelgrensen, tilbakekallene og pluginens data.

Eksisterende stabler bruker de nye standardverdiene, bortsett fra komponenter stabelen selv overstyrer eller fjerner. Hvis du for eksempel endrer `item_model`, endres også tryllestaven spilleren holder, mens en stav med egen modell er uendret. Ved ugyldige standardverdier eller mislykket bytte i arbeidertrådene blir den gamle definisjonen stående.

**Erstatte et item.** Med `reconfigure` kan du sette `ItemType.reloadable` til `true` eller angi `reloadable:1b` i den nye definisjonen. Bruk samme plugin og samme navn. Begge definisjonene må bygge på et vanilla-item. Du kan endre grunnlaget, stabelgrensen, komponentene og tilbakekallsfunksjonene uten å endre den numeriske ID-en. Sett `max_stack` til 1 for items med holdbarhet. Om du senker grensen, forblir større stabler intakte til de deles. Deklarer items før oppskriftene som bruker dem.

**Deaktivere et item.** Utelat et item som tillater ny innlasting når du laster inn pluginen på nytt, eller angi bare `{retired:1b}`. Navnet og ID-en forblir reservert. Gamle stabler vises som barrierer. Tilbakekallsfunksjonene er borte, og oppslag i registeret finner ikke lenger itemet. Kall `calcite.item_types.retire_item(ctx, name)` hver gang serveren starter, så lenge itemet finnes i lagrede verdener. Du gjenoppretter stablene ved å deklarere det opprinnelige navnet på nytt med `reloadable:1b`.

Serveren avviser et item uten `base` med mindre pluginen har rettigheten `modded_clients`, siden bare en klient med en mod som legger til itemet, kan vise det.

Et item som er `enchantable` i `components`, tar de samme enchantments som basisitemet: i enchantingbordet og ambolten, med `/enchant` og fra loot. Med `base: "minecraft:mace"` og `enchantable: {value: 15}` tar det `minecraft:density`, men ikke `minecraft:sharpness`. Endrer en datapack hva basisitemet tar, gjelder det for itemet også. Et item uten `enchantable`, for eksempel en menyknapp som ser ut som et sverd, tar ingenting på grunn av basisitemet. En enchantment som nevner itemet eller en tag det er i under `supported_items`, kan settes på det uansett basisitem. Bare `minecraft:mace` har stridsklubbens smash-angrep, så Density, som forsterker det, gjør ingenting på et item som bare ser ut som en. Sweeping Edge virker bare på et item i itemtaggen `minecraft:swords`, siden bare de gir sveipeangrep.

Et item med `max_damage` og `max_stack` på 1 starter med `damage` på 0, som i vanilla, med mindre `components` angir noe annet. Da kan det slites og gå i stykker, to av det kan slås sammen i en ambolt, en slipestein eller et craftingrutenett, og Unbreaking og Mending virker på det. Hva som sliter det, står i itemets egne `components`, ikke i basisitemets. Med `weapon` slites det for hvert slag. Gi det `unbreakable: {}` hvis det aldri skal slites.

En dispenser slipper et item fra en plugin, uansett hva den gjør med `base`, med mindre `components` angir `dispense_behavior`.

Hvis itemet som er angitt i `bucket`, mangler eller er deaktivert, kan verken spillere eller dispensere hente væske fra kilden. Når itemet er tilbake, kan spillerne igjen tømme bøttene de hadde lagret.

Klienten kan skrive til `custom_data` i creative som i vanilla. Dermed kan en spiller i creative lage en stabel av et egendefinert item ved å merke en stabel av basisitemet. Serveren gjør den om til det egendefinerte itemet uten pluginens egne komponenter, som aldri sendes til klienten. Et item med `creative` satt til false (standard true) kan ikke lages slik. Serveren ignorerer forsøk på å fylle en plass med det i creative. En stabel som er eller inneholder et slikt item, kan heller ikke flyttes eller fjernes i creative. Klienten får tilsendt plassen på nytt.

Serveren styrer `"calcite:item"` i `custom_data`. `registry_register` avviser en itemdefinisjon med komponenter som setter denne verdien, og `item_make` avviser komponenter som setter den.

## Mønstre og malerier {#patterns-and-paintings}

Bruk `calcite.artwork` til å lage oppføringer i en datapakke. Skriv JSON fra `gallery_file` til `data/gallery/painting_variant/dawn.json` før du pakker filene. Legg teksturen i en ressurspakke. Malerier kan være 1 til 16 blokker brede og høye. Både tittel og kunstner er valgfrie.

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

| Mappe i datapakken | Lag JSON | Les JSON | Les med `live` |
| --- | --- | --- | --- |
| `trim_pattern` | `TrimPattern.json` | `TrimPattern.read` | `TrimPattern.live` |
| `trim_material` | `TrimMaterial.json` | `TrimMaterial.read` | `TrimMaterial.live` |
| `banner_pattern` | `BannerPattern.json` | `BannerPattern.read` | `BannerPattern.live` |
| `decorated_pot_pattern` | `DecoratedPotPattern.json` | `DecoratedPotPattern.read` | `DecoratedPotPattern.live` |
| `painting_variant` | `PaintingVariant.json` | `PaintingVariant.read` | `PaintingVariant.live` |

Live-kallene leser filen fra den valgte pakken med høyest prioritet og returnerer `not_found` hvis filen mangler. Beskrivelser av rustningsdekor, malerititler og kunstnernavn beholder tekstformateringen. Utelater du `decal`, blir verdien false.

På en `ItemEdit` støtter `ArmorTrim.set` og `ArmorTrim.read` både navngitte og innebygde oppføringer. Det samme gjelder `set_banner_layers` og `banner_layers`. Innebygde beskrivelser av rustningsdekor bruker `Tag`. Bruk `TrimMaterialRef.set` for en smiingrediens. `set_painting` og `set_pottery_pattern` tar registernøkler. Kall `build` for å kontrollere referansene.

### Plasserte bannere og dekorerte krukker {#placed-banners-and-decorated-pots}

Les innlastede blokker i regionen din eller bruk `whole_world` på serveren. Les før du legger endringer for samme blokk i kø. `PlacedBanner.read` henter grunnfargen fra blokktilstanden og beholder formateringen av navnet og rekkefølgen på mønsterlagene. `DecoratedPot.read` tar et øyeblikksbilde uten å åpne krukken. Begge kan lese lagrede data med `decode(ctx, state, bytes)`.

Sidene `back`, `left`, `right` og `front` følger retningen krukken vender i. Hver side kan ha en `ItemEdit`-mal. En side uten verdi skiller seg fra en side med en murstein. Bruk `pot_decorations(ctx, item)` til å lese de samme sidene på en gjenstand. Dekorasjonene beholder inaktive fortryllelser. Både malene for sidene og stabelen i krukken beholder det lagrede antallet hvis det er mellom 1 og 99, selv om den nåværende stabelgrensen er lavere. Kontroller hver stabel med `build(ctx)` før du skriver den.

`PotContents.Empty` betyr at krukken er tom, `PotContents.Item` viser stabelen i krukken, og `PotContents.Loot` gir byttetabellen og frøet før trekningen. Leseren runder tallverdien i `LootTableSeed` ned og bruker 0 hvis den mangler. Den ser bort fra frøet når `LootTable` mangler.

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

## Oppskrifter {#recipes}

`recipe_register(name, definition)` legger til en oppskrift mens pluginen lastes inn. `definition` er JSON-tekst i samme format som en oppskrift i en datapack, med hele navnet i `type`. Krever `registries`.

Fra og med API 1.107 kan et felt i en oppskrift med eller uten mønster ta en tagg som `"#minecraft:planks"`. Bruk den alene. Lister og komponentsjekker krever fortsatt gjenstands-ID-er. Når serveren bygger oppskriftstabellen, slår den opp taggene i de valgte pakkene. Hvis en tagg mangler eller er tom, hopper den over hele oppskriften og skriver det i loggen. En tagg kan også inneholde gjenstander fra pluginer. En ny innlasting av pakkene kan endre valgene eller hente tilbake en utelatt oppskrift.

En plugin som synkroniserer oppskrifter til klienter med modifikasjoner, kan kalle `recipe_stream` når oppskriftstabellen er klar. Oppgi serializer-ID-ene klienten har annonsert. Kallet koder aktive oppskrifter, inkludert kompatible plugin-deklarasjoner, med vanillas nettverkskodeker. Pluginen velger tidspunkt og kanal for sending. Bruk `recipe_holders_stream` for vanillas oppskriftsholdere.

Registrer den egne oppskriften og calcite:example-eksemplet med recipe_register etter serialisereren. Egne oppskrifter lest direkte fra datapakker beholder bare typen, så eksemplene må erklæres gjennom dette API-et.

Egne oppskriftsserialiserere kan ta med et endelig eksempel i oppskriftens JSON som `"calcite:example": {"type":"minecraft:crafting_shapeless","ingredients":["minecraft:feather"],"result":{"id":"minecraft:diamond"}}`. Ytre `type` viser fortsatt til pluginens serialiserer, registrert med `crafting: 1b`. Serveren bruker fortsatt sin live-matcher. Synkroniseringen validerer eksemplet og sender det med opprinnelig oppskrifts-ID i standard shaped- eller shapeless-format. Forfatteren må sørge for at eksemplet stemmer med faktisk crafting. Manglende eller ugyldige eksempler og ingredienser med komponentkrav utelates. `player_only` tas med fordi spillere kan lage oppskriften.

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

| Type | Merknader |
| --- | --- |
| `crafting_shaped`, `crafting_shapeless` | En ingrediens kan være `{"item": ..., "components": {...}}`. Da må hver oppgitte komponent stemme helt. Slike oppskrifter vises ikke i oppskriftsboken. |
| `crafting_transmute` | Kopierer komponentene fra itemet i `input` til ett `result`. `material_count` er 1 til 8. |
| `smelting`, `blasting`, `smoking`, `campfire_cooking` | Én `ingredient` og en `cookingtime` på 1 til 32 767 tick. |
| `brewing` | `input`, `reagent` og én `output` for hver flaske. Du finner et eksempel under [`"brew"`](events.md#world). |
| `stonecutting` | Én `ingredient`. |
| `smithing_transform` | `base` og eventuelt `template` og `addition`. |
| `smithing_trim` | Et `pattern` i stedet for et `result`. Oppskriften hoppes over hvis serveren ikke har mønsteret. |

Alle typene begynner med `minecraft:`. I crafting-typene gjør `"player_only": true` at bare spillere kan bruke oppskriften, så crafter-blokker hopper over den. Skal det komme an på hvem som bruker oppskriften, sjekker du det i [`"craft_item"`](events.md#blocks-items-and-inventories). I oppskrifter som ikke bruker craftingrutenettet, er ingrediensene vanilla-items. Resultatet kan være et av pluginens egne items hvis det allerede er registrert og har en `base`.

Bruk `GridIngredient` og `IngredientPart` fra `calcite.ingredients` for én verdi i `key` i en formet oppskrift eller én oppføring i `ingredients`. Kall `.json()` på `GridIngredient.Item("flint")` eller `GridIngredient.Choices(set)` med et `RegistrySet` som ikke er tomt, eller en gjenstandstagg fra `RegistrySet.tag`. Luft gir `bad_argument`. Det gjør også en tagg på en server før API 1.107.

Med `Json` fra `std.json` krever `try GridIngredient.Matching("book", [IngredientPart.CustomName(Json.Str("Notes"))]).json()` en bok som heter Notes. Du kan også sjekke `ItemName`, `Lore`, `ItemModel`, `CustomModelData`, `PotionContents` og `PotionDurationScale`. Oppgi hver høyst én gang. Den gjeldende verdien for hver oppgitt komponent må stemme, også når den kommer fra en standardverdi. Ekstra komponenter er tillatt. `recipe_register` sjekker hele oppskriften.

`calcite.recipes` har fire valgfrie hjelpere. For hver av dem gir `.json()` en `Json`-verdi. Kall `.register(ctx)` under innlasting for å registrere oppskriften med `recipe_register`.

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

`CookingRecipe` bruker en `Cooker` (`Furnace`, `BlastFurnace`, `Smoker` eller `Campfire`). Sett `ticks` til 1–32 767 og `experience` til 0–32 767. For bål må erfaringsverdien være null.

Bruk `CraftingRecipe` med `CraftingGrid.Shaped(rows, keys)`, `Shapeless(ingredients)` eller `Transmute(input, material, count)`. I oppskrifter med og uten fast form kan `GridIngredient` sjekke en gjenstandstagg eller komponenter.

Bruk `StonecuttingRecipe` til steinkutteren. `SmithingRecipe` tar `SmithingResult.Transform(RecipeResult)` eller `SmithingResult.Trim(pattern)`. Rustningspynt krever alle tre ingrediensgruppene, `template`, `base` og `addition`. Ved tilberedning, steinkutting, smiing og omdanning må hver liste inneholde minst ett vanlig gjenstandsnavn fra Minecraft. Tagger kan ikke brukes her.

`RecipeResult` inneholder `item`, `count` og eventuelt `components` med verdier av typen `IngredientPart`. Serveren sjekker fortsatt registeroppføringer, eierskap, stabelgrenser, mønstre og størrelsen på oppskriften. I `Transmute` er `count` antall materialruter, 1 til 8. Resultatet må ha antallet 1 og ingen komponenter, og inndata, materiale og resultat kan ikke dele en gjenstand. `SmithingResult.Transform` krever også antallet 1. En liste kan ikke nevne samme gjenstand to ganger.

En oppskrift med samme navn i en datapack har forrang. Som standard må pluginen oppgi de samme oppskriftene når den lastes inn på nytt.

Med `plugin-reload-registry-policy=reconfigure` oppgir du hele listen i `on_load`. Behold navnet for å endre en oppskrift, bruk et nytt navn for å legge til en oppskrift, eller utelat den for å fjerne den. Ved vellykket innlasting beholdes rekkefølgen på pluginene, og oppskriftsbøkene og forhåndsvisningene i åpne håndverksvinduer oppdateres. Hvis serveren avviser innlastingen, gjelder de gamle oppskriftene fortsatt.

Kallet gir `bad_argument` for en definisjon som ikke kan leses eller er over 8 192 byte, og for et navn som er over 256 byte eller ligger i et annet navnerom. Det gir `conflict` for et navn som allerede er i bruk, `budget_exceeded` ved mer enn 256 oppskrifter for pluginen eller 1 024 for alle plugins til sammen, og `wrong_phase` etter innlasting.

## Endre oppskrifter fra vanilla {#changing-vanilla-recipes}

[Datapacken](#in-a-data-pack) til en plugin kan endre eller fjerne oppskrifter fra vanilla helt uten kode. For å endre en legger du ved en fil med samme sti. For eksempel erstatter `data/minecraft/recipe/torch.json` oppskriften på fakkel, og spillerne låser den fortsatt opp som før.

For å fjerne en legger du til et `filter` i `pack.mcmeta` ved siden av `data/`. Skjul også advancementet som låser opp oppskriften. Det viser til oppskriften, og serveren starter ikke hvis et advancement viser til en oppskrift som ikke finnes.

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

`namespace` og `path` er regulære uttrykk som kan treffe hvilken som helst del av teksten, så `^` og `$` hindrer dem i å skjule andre filer. Filteret skjuler filer som passer, i alle datapacks som lastes før pluginens. Med `below_world` lastes verdenens datapacks etterpå, så en servereier kan hente oppskriften tilbake med en datapack. Serveren leser `pack.mcmeta` bare hvis pluginen har en `data/`-mappe.

## Loot-tabeller {#loot-tables}

`loot_table_add(table, definition, flags)` legger puljer til en loot-tabell mens pluginen lastes inn. Tabellen kan komme fra vanilla, en datapakke eller pluginen selv. Kallet krever `registries` og API 1.157.

`definition` er JSON-tekst som bare inneholder `pools`, skrevet som i tabellen til en datapakke. Puljene trekkes etter tabellens egne, i rekkefølgen pluginene lastes inn. Serveren legger dem til når den laster datapakkene, ved oppstart og ved hver `/reload`. Dermed kjøres ingen pluginkode når tabellen trekkes.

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

Med `flags` 0 forblir en tabell fra en av verdenens datapakker slik pakken har den. Bruk `LOOT_ADD_DATA_PACKS` for å legge til puljene også der.

Serveren utelater et tillegg den ikke kan bruke, og logger årsaken med navnet på pluginen: Tabellen finnes ikke, puljene kan ikke leses, eller de viser til noe som mangler. Hvis puljene til en plugin ville hindret datapakkene i å lastes, for eksempel med en tabell som inneholder seg selv, utelates alle tilleggene fra den pluginen.

Som standard må pluginen deklarere de samme tilleggene i samme rekkefølge når den lastes inn på nytt. Med `plugin-reload-registry-policy=reconfigure` erstatter den nye listen den gamle, og tabellene endres ved neste `/reload`.

En server med tillegg bruker ikke oppstartscachen og bruker derfor lengre tid på å starte. En lang kjede av tabeller der hver nevner den neste flere ganger, kan gjøre lastingen svært treg. Puljer som ville gjort tabellen dypere enn 512 nivåer, blir utelatt. Etter neste `/reload` er puljene til en deaktivert plugin borte.

Kallet gir `bad_argument` hvis tabellen ikke er en ID eller er over 256 byte, hvis definisjonen er over 8192 byte eller inneholder noe annet enn en ikke-tom liste `pools`, og ved andre flagg. Det gir `budget_exceeded` ved mer enn 256 tillegg for pluginen eller 1024 for alle, og `wrong_phase` etter innlasting.

## Instrumenter og jukebokssanger {#instruments-and-jukebox-songs}

Bruk `calcite.sounds` til å lage JSON for en datapakke. Lagre resultatet av `song_file()` som `data/bells/jukebox_song/chime.json` før du pakker den. For et instrument sender du et `Instrument<Json>` til `Instrument.json` og bruker `data/bells/instrument/chime.json`. Varighet oppgis i sekunder. Med `registries` registrerer `register_sound` en lydhendelse ved innlasting.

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

Med `live` leser `JukeboxSong.live` og `Instrument.live` filen fra den valgte pakken med høyest prioritet som inneholder den. Hvis filen mangler, får du `not_found`. Bruk `JukeboxSong.read` eller `Instrument.read` for JSON du allerede har. På en `ItemEdit` angir `set_song` nøkkelen til sangen, og `song_of` leser nøkkelen som gjelder. `InstrumentRef.set` og `InstrumentRef.read` støtter også et `Instrument<Tag>` definert direkte i gjenstanden. Referansene sjekkes når du bygger gjenstanden.

## Lydsett for blokker {#block-sound-sets}

Et `BlockSoundSet` kan angi egne lyder for å knuse, trå på, plassere, slå på og lande på en blokk. Hver lyd er valgfri og kan være en `SoundEvent` som angis med navn eller defineres direkte. Både `volume` (0,00001 til 10) og `pitch` (0,00001 til 2) har standardverdien 1.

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

Med `live` leser `BlockSoundSet.live` filen med høyest prioritet for en nøkkel. Hvis filen mangler, returneres `not_found`. Bruk `BlockSoundSet.read` for JSON du allerede har. Lagre resultatet fra eksemplet som `data/minecraft/block_sound_set/amethyst_block.json` i en datapakke. Redigeringen av definisjonen endrer ikke verdenen som kjører. Et oppslag med filnøkkelen viser ikke hvilket lydsett en blokktilstand bruker.

## I en datapack {#in-a-data-pack}

Filene i `data/` til en plugin, og i alle andre datapacks, kan bruke ID-ene til pluginens blokker, items, komponenter, væsker og entitetstyper i oppskrifter, tagger, loot tables, advancements, enchantments og blokktransformatorer.

Datapacken til en plugin lastes etter verdenens datapacks, så filene dens går foran deres. For at verdenens datapacks skal kunne endre eller fjerne det pluginen har med seg, som med en Fabric-mod, legger du en `pack.mcmeta` ved siden av `data/`, i `plugins/<id>/` eller øverst i `.calcite`-pakken, med `"calcite": {"below_world": true}` ved siden av `pack`. Da lastes datapacken rett etter vanilla sin.

En fil som avhenger av pluginens konfigurasjon, kan lages mens pluginen lastes: `data_pack_file(path, contents)` legger den til i pluginens datapack for denne oppstarten, foran en fil pluginen har med seg på samme sti. Lag filer som endrer verdensgenereringen, ut fra det `worldgen_config_offer` returnerer. Det er konfigurasjonen verdenen beholder, så de nye chunkene passer til de gamle også etter at noen endrer innstillingene.

Verdenen beholder en konfigurasjon som er tilbudt for en dimensjon med navnet, for eksempel `minecraft:overworld`, men ikke en for `*`. Pluginen regnes da som en som genererer dimensjonen: Serveren starter ikke med verdenen hvis pluginen mangler, eller hvis en oppdatering ikke nevner den eldre versjonen i [`continues`](worldgen.md). Bare en plugin som kjører native, kan legge til filer på denne måten. Hvis dens egen pakke har en lenke i seg, eller en mappe der pluginen legger til en fil, står det i loggen, og hele pakken utelates. En verden som beholder en slik konfigurasjon, starter da heller ikke.

En oppskrifts `type` kan være en `recipe_serializer` som en plugin har registrert. Serveren kontrollerer bare at filen er et objekt med en type den kjenner. Ingen oppskriftsbok viser oppskriften, men advancements og oppskriftstagger kan vise til den. Pluginen leser filen selv med `live_resource` fra [live-instansen](live-instance.md#data-packs) sin.

Serveren lager aldri en slik oppskrift i en ovn eller steinkutter. Den lager den i et crafting table, i spillerens eget rutenett og i en crafter når definisjonen til serializeren har `crafting: 1b`, som med `CustomRecipe` i Java. Live-instansen til pluginen sier da hva et rutenett gir, i live-kallet `craft`:

- Inndataene er bredden og høyden til rutenettet som `u32` i little-endian, uten de tomme radene og kolonnene rundt innholdet, deretter ID-en til oppskriften og så stabelen i hver plass, rad for rad, alle med antallet 1. ID-en og hver stabel har lengden foran seg som en `u32` i little-endian.
- Svaret er stabelen rutenettet gir, eller ingenting hvis det ikke passer. Da er det de neste oppskriftenes tur.
- Hver plass beholder `crafting_remainder` til itemet sitt.

Serveren beholder hvert svar og spør bare på nytt for et annet rutenett, etter `/reload` eller når live-instansen har startet på nytt. Et svar kan derfor bare avhenge av inndataene. Kallene kommer uten spiller, og en plugin som feiler, gir ingenting. `live_craft` hopper over disse oppskriftene for rutenett serveren ikke har spurt om ennå.

Blokker og entiteter som holder tilstand i minnet og gjør noe hver tick, er beskrevet i [Live-instanser](live-instance.md).

## En egen datapakke {#a-data-pack-of-its-own}

En plugin kan også lage en datapakke mens den lastes inn, med alt en datapakke kan ha: fortryllelser, skadetyper, tagger, oppskrifter, byttetabeller og resten, i alle navnerom. Den kommer i tillegg til pakken pluginen har med seg, og `data_pack_put` legger filer i den. Både native plugins og WASM-plugins kan bruke den. `data_pack_file` legger derimot filer i pakken pluginen har med seg, og virker bare i en native plugin. Den andre pakken leses etter verdenens pakker og pluginens `data`-mappe. `/datapack list` viser den som `plugin/<id>/made`. Den lages på nytt hver gang pluginen lastes inn, så den kan følge pluginens innstillinger.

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

I en tag blir det andre pakker har, stående, med mindre filen har `"replace": true`.

| Kall | Hva det gjør | Feiler med |
| --- | --- | --- |
| `data_pack_put(path, contents)` | Legger en fil i pakken, eller erstatter den pluginen ga for samme bane. JSON må være JSON. Innholdet kontrolleres når serveren leser pakkene sine. | `missing_capability` uten `registries`. `denied` uten `console` for funksjoner, strukturer, verdensgenerering, trial spawnere og tagger for funksjoner, som kan kjøre kommandoer. `wrong_phase` etter innlasting. `bad_argument` for en bane en pakke ikke kan ha, tekst som ikke er JSON, eller en pakke som er for stor, med grunnen i `last_error`. |
| `data_pack_read(folder)` | Gir JSON-filene i en mappe som `tags/item`, med mappene i den: en NBT-compound med en liste for hver fils ID, av filen slik hver pakke har den, den laveste pakkens først. Den har Minecrafts pakker, verdenens og dem fra pluginene som er lastet inn før denne. | `missing_capability` uten `registries`. `wrong_phase` etter innlasting. `bad_argument` for en mappe en pakke ikke kan ha. |

Hvis pakken ikke kan leses når serveren starter, logger serveren hvorfor, slår av pluginen og starter uten den. Mens serveren kjører, kan pluginen bare lastes på nytt hvis den gir de samme filene. Ellers må serveren startes på nytt.

Se [registre](api/registry.md).
