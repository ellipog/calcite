---
title: Verdener og blokker
description: Finn verdener, les og endre blokker, blokkentiteter og hele chunkseksjoner, og bruk lyder og partikler.
---

# Verdener og blokker

En plugin viser til en verden med et `World`-handle, ett per innlastet dimensjon. Blokkkall tar en verden og en `BlockPos` i regionen som gjør kallet. Blokker angis med ID-en blokktilstanden har under kjøring, som i [Verdensgenerering](worldgen.md).

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event, Text, tell}

@plugin(id: "where", name: "Where", version: "0.1.0")
pub struct Where {
    join: Join
}

// Players who log in inside the Nether are told so.
@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let here = try ctx.player_location(player)
    let nether = try ctx.world_by_name(String("minecraft:the_nether"))
    if here.world == nether.raw {
        let name = try ctx.world_name(nether)
        try tell(ctx, player, Text.plain("You are in {name}"))
    }
}
```

I regionkall kan hosten slå opp verdener og lese blokker og høydekart. Den kan også endre blokker, unntatt i kall fra leverandører av [mob-KI](providers.md#mob-ai), [kamp](providers.md#combat) eller [blokkregler](providers.md#block-rules). Ved [tillatelseskontroll](providers.md#permission-checks) kan den ikke gjøre noe av dette. Kallene returnerer da `wrong_phase`.

## Verdener {#worlds}

| Kall | Returverdi | Mulige feil |
| --- | --- | --- |
| `world_by_name(name)` | Den innlastede verdenen for en dimensjons-ID, for eksempel `minecraft:the_nether`. | `not_found`. `wrong_phase` når hosten mangler en verdensliste. |
| `world_name(world)` | Dimensjons-ID-en til verdenen. Fungerer også ved verdensgenerering. | `stale_handle` hvis verdenen ikke er lastet inn. |
| `world_top_y(world, x, z, heightmap)` | Y-koordinaten over den høyeste blokken i en kolonne ifølge et av høydekartene i vanilla, som `HEIGHTMAP_WORLD_SURFACE`. Bruker de samme blokkene som `block_get` leser. | `bad_argument` for `HEIGHTMAP_WORLD_SURFACE_WG` og `HEIGHTMAP_OCEAN_FLOOR_WG`, som bare finnes mens chunken genereres. `out_of_region` for en annen verden eller en kolonne utenfor regionen som gjør kallet. `not_found` hvis chunken med kolonnen ikke er helt innlastet. `stale_handle` hvis verdenen ikke er lastet inn. `wrong_phase` i kall fra en tillatelsesleverandør. |
| `world_play_sound(world, sound, at, volume, pitch)` | Spiller av en lydhendelse for spillere innenfor rekkevidde. Normalt volum og normal tonehøyde er 1. | |
| `world_particles(world, particle, at, spread, count, speed)` | Viser partikler for spillere innenfor rekkevidde, som `/particle`. | |
| `world_create(name, settings)` | Setter opprettelse av en Anvil-verden i pluginens navnerom i kø. Sjekk handlet du får tilbake med `world_name` til du får et endelig resultat. Mulige svar er `pending`, navnet på den ferdige verdenen eller `io_error`. `settings` er en NBT-struktur med strengene `dimension_type` og `generator` (ID for støyinnstillinger), et heltall av typen long i `seed` og en valgfri streng i `storage` (`anvil`). Bare global instans. | `conflict` hvis en verden med samme navn er lastet inn eller under klargjøring. |
| `world_open_state(world)` | Returnerer `pending`, `ready` eller `failed`. Verdenen blir synlig ved første tickgrense etter vellykket åpning. Før det kan du ikke finne den etter navn. Handlet kan fortsatt vente etter neste tick hvis åpningen ennå klargjøres. | `stale_handle` |
| `world_unload(world, save)` | Setter utlasting av en verden pluginen har opprettet, i kø. Angi `true` for `save`. Gjenta kallet etter `pending`. Dataene må være skrevet til varig lagring før kallet lykkes. | `conflict` mens verdenen er opptatt eller har spillere. Ingen flyttes automatisk. Teleporter spillerne ut og prøv igjen. |

Begge kallene krever funksjonen og rettigheten `dynamic_worlds`. En plugin uten tillit trenger en tildeling i `plugins/capabilities.toml`. En plugin med tillit får rettigheten på forespørsel. Inndataloggen registrerer resultatet av åpning og utlasting. Under avspilling brukes resultatene uten at serveren åpner eller skriver til lagrene til verdenen. Med `rescue-journal=true` (standard) journalfører serveren dynamiske Anvil-verdener og gjenoppretter lagrene deres før plugins kan åpne dem igjen.

`storage_claim(target, format)` registrerer et navngitt lagringstilbud med en formatversjon ulik null ved innlasting. `anvil` og `memory` er reservert. Forhandlet leverandørvalg er fortsatt deaktivert. En registrering åpner ikke et lager.

I et tilbakekall fra en fast tilordnet leverandør bruker `storage_file_read`, `storage_file_replace`, `storage_file_rename`, `storage_file_remove` og `storage_file_sync` det ugjennomsiktige handlet fra åpningsforespørselen. Kallene er bare tilgjengelige på lagringstråden med et gyldig handle for den instansen. Navn er relative til lagermappen og følger pluginens regler for filtilgang i sandkassen.

Hvis du vil klone en mal, setter du `world-templates` i `calcite.properties` til en mappe med absolutt sti eller en sti relativ til serveruniverset. Legg en frakoblet Anvil-verden i en navngitt undermappe og send navnet som den valgfrie NBT-strengen `source` til `world_create`. Navn kan inneholde små ASCII-bokstaver, sifre, `_` og `-`. Calcite klargjør `region`, `entities`, `poi` og `data` utenfor ticken og gjør deretter verdenen tilgjengelig ved en tickbarriere. Hvis målet finnes fra før, åpnes det igjen uten å bli overskrevet. Malens `level.dat` og spillerfiler kopieres ikke. Innstillingene ved opprettelse avgjør fortsatt dimensjon og generator.

`world_snapshot(world)` lagrer og laster ut en tom verden og erstatter deretter det eneste øyeblikksbildet. `world_rollback(world)` laster ut verdenen og gjenoppretter øyeblikksbildet. `world_delete(world)` laster ut verdenen og sletter instansen og øyeblikksbildet. Malen beholdes. Disse operasjonene krever en dynamisk Anvil-verden og `rescue-journal=false`. Bare verdener hosten har opprettet fra bunnen av eller klonet fra en mal, kan brukes. Gjenta kallet etter `pending`. En eksisterende mappe uten hostens eierskapsmerke gir `conflict`. En opptatt verden eller en verden med spillere gir også `conflict`. Ingen flyttes. Når verdenen er lukket, åpner du den igjen etter navn med `world_create` for å få et nytt handle. Avspilling bruker resultatene fra opptaket uten å utføre filoperasjonene.

## Faktiske verdensgrenser {#real-world-borders}

Kall `world_border(world)` fra en global kontekst for å lese sentrum av verdensgrensen, nåværende diameter, måldiameter og antall tick som gjenstår av overgangen. Med `world_write` kan du kalle `world_set_border_center(world, x, z)` og `world_set_border_size(world, diameter, ticks)`. Angi `40.0, 600` for å krympe grensen til 40 blokker på 30 sekunder, eller null tick for å endre størrelsen umiddelbart. Ingen av kallene krever `console`. De validerer endringen og setter den i kø. Endringen trer i kraft ved tickbarrieren hvis pluginkallet lykkes, og forkastes hvis det feiler. Bare den valgte verdenen endres. Den faktiske grensen påvirker spillet, mens den virtuelle bare vises.

Med `world_write` kan en global plugin også endre PvP (`world_set_pvp`), regelen for spawning av mobs (`world_set_spawning`), vanskelighetsgraden (`world_set_difficulty`), standardklokken (`world_set_time`) og været (`world_set_weather`) i den valgte verdenen. Disse endringene trer også i kraft ved tickbarrieren etter et vellykket kall.

`terrain_block_get` og `terrain_top_y` kan lese terreng på et mål utenfor regionen som gjør kallet. De returnerer `pending` til målchunken er helt innlastet, og laster den aldri inn selv. Med `world_write` kan `terrain_request` sette en kortvarig lasteticket i kø uten å flytte en spiller. Sjekk på nytt i en senere tick i stedet for å vente i et tilbakekall.

## Blokker {#blocks}

Ved skriving angir du [`BlockUpdate`](../../../../../docs/plugins/api/types.md#blockupdate)-flagg som for `setBlock` i vanilla. Vanlig verdi er `BLOCK_UPDATE_NEIGHBORS | BLOCK_UPDATE_CLIENTS`. Skriving krever `world_write`.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `block_get(world, pos)` | Blokktilstanden på en posisjon slik verdenen er når kallet kjører. For `mob_ai` i `sense` er det før noen entitet har flyttet seg i denne ticken. I `act` er det ved starten av mobens tur, inkludert endringer fra tidligere turer. I et `combat`-kall er det ved treffet. Over og under verdenen er tilstanden `minecraft:void_air`. | `out_of_region` for en annen verden eller en posisjon utenfor regionen som gjør kallet. `not_found` hvis chunken ikke er helt innlastet. `stale_handle` hvis verdenen ikke er lastet inn. `wrong_phase` i kall fra en tillatelsesleverandør. |
| `block_set(world, pos, state, flags)` | Setter blokktilstanden på en posisjon når kallet har lyktes, som `setBlock` i vanilla med `flags`. Se [Når blokker endres](#when-blocks-are-set). | `bad_argument` for en posisjon over eller under verdenen, en ugyldig tilstand eller et ukjent flagg. `out_of_region` for en annen verden eller en posisjon utenfor regionen som gjør kallet. `not_found` hvis chunken ikke er helt innlastet. `budget_exceeded` ved mer enn 32 768 blokker i ett kall, medregnet tjenestekallene. `stale_handle` hvis verdenen ikke er lastet inn. `wrong_phase` i kall til `mob_ai`, `combat` eller `block_rules` eller fra en tillatelsesleverandør. |
| `blocks_read(world, box)` | Alle tilstandene i en `BlockBox`, inkludert begge hjørnene, som `u32`-verdier i little-endian-format. Rekkefølgen er Y, Z og så X, slik at X endres raskest. Høyst 4 096 blokker, for eksempel en kube på 16 × 16 × 16. Hver blokk leses som med `block_get`. | `bad_argument` ved mer enn 4 096 blokker eller en omvendt side. `out_of_region` for en annen verden eller en boks som når en chunk utenfor regionen som gjør kallet. `not_found` hvis en chunk i boksen ikke er helt innlastet. Da leses ingenting. `stale_handle` hvis verdenen ikke er lastet inn. `wrong_phase` i kall fra en tillatelsesleverandør. |
| `blocks_write(world, box, states, flags)` | Setter alle tilstandene i en boks i samme rekkefølge, hver som ved `block_set`. Høyst 4 096 blokker. | `bad_argument` ved mer enn 4 096 blokker, en omvendt side eller tilstander med annen størrelse enn 4 byte per blokk. Hvis `block_set` ville avvist én blokk, avvises hele boksen uten at noe endres. |
| `block_entity_nbt_read(world, pos)` | NBT-dataene til en blokkentitet, som vist av `/data get block`. | `out_of_region`, `not_found`. |
| `block_entity_nbt_merge(world, pos, nbt)` | Fletter NBT-data inn i en blokkentitet som `/data merge block` og sender resultatet til klientene. | `out_of_region`, `not_found`. |
| `container_set_loot_table(world, pos, table, seed)` | Setter loot-tabellen og seed for en innlastet blokkbeholder i regionen før det trekkes loot, som `/data merge block`. Krever `world_write`. Sett kallet i kø etter `block_set` for å fylle en nyplassert beholder i samme kall. Null bruker den vanlige kilden til tilfeldige tall. | `bad_argument` ved ugyldig tabell-ID eller en blokk som ikke lagrer en loot-tabell. |

## Når blokker endres {#when-blocks-are-set}

Blokker endres ikke mens kallet kjører. Hosten kontrollerer hver skriveoperasjon fortløpende og lagrer den sammen med kallet. Bare vellykkede kall endrer blokker. Et kall som returnerer en feil, krasjer eller går tom for tid, endrer ingen blokker. Et tidligere vellykket kall i samme trinn endrer fortsatt sine blokker.

Blokkene endres når trinnet som gjorde kallet, avsluttes. Et trinn kan være en kommando, en pakke med hendelsene den utløser, et svar på en forespørsel om forslag, en spiller som forlater serveren eller én tick for en blokk eller entitet. Når en spiller kommer inn i spillet, er det et eget trinn. Hver tick kjører spillernes tilbakekall i tre trinn. Først kommer ferdig I/O, meldinger levert ved starten av ticken, innlogginger som ennå ikke er behandlet og `tick_start`. Så kommer den globale ticken med globale meldinger og oppgaver. Til slutt kommer de øvrige meldingene og oppgavene for ticken. Senere trinn ser blokker fra tidligere trinn, men en oppgave ser ikke endringer fra andre oppgaver i samme trinn. Blokker endres i den rekkefølgen kallene anga, etter det trinnet allerede hadde satt i kø. Følgene behandles så runde for runde med nabooppdateringer, blokktilbakekall og nye skriveoperasjoner fra disse. Kjeden stoppes etter 512 runder, og serveren logger antallet blokker den hoppet over. En blokkendring og tilbakekallet den utløser, tar én runde hver. Et tilbakekall som endrer en blokk som utløser samme tilbakekall igjen, gjentas derfor rundt 256 ganger.

Behandlerne for `tick_end` utgjør et eget trinn etter at verdener og tilkoblinger er behandlet. Skrivinger i kø utføres samlet når den globale behandleren er ferdig.

Verken kallet selv eller senere håndterere i samme trinn kan dermed lese endringene. `block_get` rett etter `block_set` gir den gamle tilstanden. Hosten kan ikke vise endringen på forhånd fordi resultatet av `setBlock` kan avvike fra den forespurte tilstanden. Sand i løse luften faller, en fakkel uten støtte løsner, og blokkens `onPlace` kan endre den. Siden blokkene først endres når kallet lykkes, forblir verdenen uendret hvis kallet feiler underveis.

## Gjenopprette endringer {#restoring-changes}

API 1.5 legger til `world_restore(world, plan)`, som angrer en gruppe endringer som hører sammen, for eksempel en ødelagt kiste, gjenstandene den mistet og det spillerne plukket opp av dem. Kallet endrer dem bare hvis blokkene, gjenstandene og plassene fortsatt har det planen forventer. Ellers rapporterer det en konflikt og endrer ingenting.

Kallet krever `world_write` og `action_audit`, som operatøren gir i `plugins/capabilities.toml`, og en `"world_restore_result"`-handler, det eneste stedet utfallet kommer. Gjør kallet fra et regionkall, for eksempel en kommando eller en oppgave. Handlerne for [hendelsene med handlingsoppføringer](events.md#blocks-items-and-inventories) kan ikke gjøre det, så lagre oppføringene deres med `data_write` og bygg planen fra dem senere.

Planen er en NBT-sammensetning:

| Nøkkel | Inneholder |
| --- | --- |
| `key` | En valgfri Long, som gis tilbake i resultatet. |
| `flags` | Valgfrie `BlockUpdate`-flagg for blokkene, en Int. De må ta med `BLOCK_UPDATE_SUPPRESS_DROPS` og `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`, så en beholder planen erstatter, mister ingenting. Standard legger til `BLOCK_UPDATE_NEIGHBORS \| BLOCK_UPDATE_CLIENTS`. |
| `blocks` | Blokkene som skal settes. Hver har `pos` (tre heltall), `expect` (tilstanden som må være der, slik `after` i en bruddoppføring skriver den), `state` (tilstanden som skal settes, slik `before` skriver den), en valgfri `expect_entity` (blokkentiteten som må være der; uten den, ingen) og en valgfri `entity` (dataene til den nye blokkentiteten, i stedet for det den hadde, så en beholder holder bare de `Items` den gir; en `minecraft:vault` beholder sin `server_data` når denne ikke har en). Uten `entity` er blokkentiteten slik det å sette blokken etterlater den. |
| `items` | Gjenstander på bakken som skal tas tilbake. Hver har `uuid` (gjenstandsentitetens UUID som tekst, slik `spills` og opptaksoppføringer gir den), `expect` (stabelen den må ha, antall medregnet) og en valgfri `take` (hvor mange, fra 1 til stabelens antall; standard er alle). |
| `slots` | Spillerplasser som skal settes. Hver har `player` (en UUID som tekst), `slot` (en menyplass fra 9 til 45, nummerert som opptaksoppføringer nummererer dem), en valgfri `expect` (stabelen som må være der; utelat den for en tom plass) og en valgfri `set` (stabelen som skal legges der; utelat den for å tømme plassen). |

En plan har høyst 4 096 oppføringer, og ingen to ganger. Hosten sjekker planen når kallet gjøres:

* `bad_argument` for en tom eller feilformet plan, en tilstand som ikke kan tolkes, en stabel som ikke er gyldig, en `take` utenfor området, en plass der `set` er lik `expect`, eller `flags` uten `BLOCK_UPDATE_SUPPRESS_DROPS` og `BLOCK_UPDATE_SKIP_BLOCK_ENTITY_SIDEEFFECTS`. Også for en `entity` der ikke hver av `Items` er en stabel med sin egen `Slot` og et antall på 1 eller mer, eller som ville fylt seg selv: en med `LootTable` eller `ejecting_loot_table`, eller med en `container`- eller `container_loot`-komponent, med eller uten `minecraft:`.
* `conflict` for en plan som ville etterlatt flere av en gjenstand enn den finner. For hver gjenstandstype (ID og komponenter) kan det planens `entity`-tagger har utover `expect_entity`, pluss det `set`-stablene har utover `expect`, ikke overstige det `items` tar tilbake. En `entity` har stablene i `Items`, `Book`, `RecordItem` og `item`, og for en `minecraft:vault` også dem i `server_data.items_to_eject`; en blokk uten en teller ikke, og heller ikke `server_data` i en `expect_entity` når `entity` ikke har en, siden `minecraft:vault` beholder den. Selve blokkene teller ikke, heller ikke det de er laget av, som `sherds` i en dekorert krukke, eller gjenstander inne i andre gjenstander, som innholdet i en shulkerboks. Ta derfor tilbake gjenstanden en ødelagt beholder selv mister, i tillegg til innholdet. Sjekken hindrer at en angring kopierer gjenstander; den begrenser ikke hva `world_write` ellers kan lage.
* `out_of_region` for en blokk utenfor regionen som gjør kallet, og `wrong_phase` og `stale_handle` der `block_set` ville gitt dem. Gjenstander kan være hvor som helst i verdenen, og plasser kan tilhøre enhver pålogget spiller. En plugin uten abonnement på `"world_restore_result"`, eller et kall som ikke kan gjøre det, får også `wrong_phase`.
* `budget_exceeded` for en plan med mer enn 4 096 oppføringer eller 1 MiB, eller når 256 gjenopprettinger allerede venter.

Planen kjører når neste tick starter, høyst 16 per tick i rekkefølgen de ble laget, og høyst 256 venter for alle pluginer til sammen, medregnet dem som kjører dette ticket og resultater som ikke er levert ennå. Da sammenligner serveren hver oppføring med verdenen:

* En blokk er i konflikt hvis chunken ikke er helt innlastet (`unloaded`), hvis tilstanden eller blokkentiteten ikke er det planen forventer (`changed`), hvis den har en `entity` og `state` ikke har noen blokkentitet som kan ta den (`no_block_entity`), eller hvis en annen plugins boks avviser den (`guarded`).
* En gjenstand er i konflikt hvis ingen gjenstand på bakken med den UUID-en finnes i den verdenen (`missing`), eller hvis stabelen ikke er `expect` (`changed`). En gjenstand som er slått sammen med en annen, har gått inn i en trakt eller har forsvunnet, mangler.
* En plass er i konflikt hvis spilleren ikke er pålogget (`offline`), eller hvis plassen ikke har `expect` (`changed`).

Hvis noe er i konflikt, endrer serveren ingenting. Ellers tar den tilbake gjenstandene, setter plassene og setter så blokkene i rekkefølge, hver med sin `entity`. Først når alle er satt, og bare når `flags` har `BLOCK_UPDATE_NEIGHBORS`, får naboene deres beskjed, i samme rekkefølge, så en blokk som forsvinner ikke kan ødelegge en annen planen setter, som foten til et stempel etter hodet. Formoppdateringer kjører fortsatt idet hver blokk settes, så en plan som fjerner en blokk og det som står på den, bør liste det som står på den først. I begge tilfeller får hver av pluginens `"world_restore_result"`-handlere en `record` én gang, et tick senere for en handler pluginens budsjett ikke hadde tid igjen til, med:

| Nøkkel | Inneholder |
| --- | --- |
| `schema` | Int 1. |
| `key` | Planens `key`, hvis den hadde en. |
| `tick`, `time` | Servertikken og Unix-tiden i millisekunder. |
| `world` | Dimensjons-ID-en. Utelatt hvis verdenen ble lastet ut. |
| `outcome` | `"applied"` eller `"conflict"`. |
| `conflicts` | Én sammensetning per konflikt: `kind` (`"block"`, `"item"`, `"slot"` eller `"world"`), `index` (plassen i planens liste), `reason` (`"unloaded"`, `"changed"`, `"missing"`, `"offline"` eller `"no_block_entity"`) og, for `changed`, `found`: tilstanden som tekst, eller blokkentiteten, stabelen eller plassen som ble funnet, en tom sammensetning for ingen. Tom når planen ble brukt. |
| `op` | Når planen ble brukt: handlingsnummeret for økten, fra samme teller som `op` i oppføringene. |
| `failed` | Når planen ble brukt: én sammensetning per oppføring som ikke tok, med `kind`, `index` og `reason` `"failed"`, altså en gjenstand der antallet ikke kunne settes, eller en blokk som ikke var sin `state` da alle var satt, som TNT som tennes idet den plasseres, eller der `entity` ikke ble lastet eller mistet en stabel den ga, som en i en plass beholderen ikke har. Utelatt når alle oppføringene tok. |
| `trimmed` | Byte 1 når oppføringen ville gått over grensen på 1 MiB for hendelser, så `found` utelates for hver konflikt. |

```calx
@on("world_restore_result")
pub fn restored(ctx: GlobalCtx, e: Event) ! AbiError {
    let Tag.Compound(record) = e.fields["record"] else fail AbiError { code: -1 }
    let Tag.String(outcome) = record["outcome"] else fail AbiError { code: -1 }
    try ctx.log(LOG_LEVEL_INFO, "restore {outcome}")
}
```

## Beskytte, loggføre og redigere en verden {#protect-log-and-edit}

API 1.8 har egne kall for å beskytte områder, loggføre endringer og gjøre store redigeringer. `calcite.world_tools` gir dem typer. Be om `action_audit` for å lese endringer og `world_write` for resten. De rå kallene er `world_changes_watch`, `world_changes_read`, `world_guards_set`, `world_edit`, `world_edit_read`, `world_edit_end`, `world_copy`.

`set_guards` erstatter boksene pluginen beskytter i en verden. Serveren bruker dem selv, uten å kalle pluginen, på eksplosjoner, ild, væsker, stempler, mobber, vekst og de andre årsakene i [`world_guards_set`](api/world.md#world_guards_set). Bruk `deny_from_outside` for å stoppe vann eller et stempel ved grensen uten å røre dem på innsiden. Der bokser overlapper, gjelder den med høyest prioritet som nevner årsaken. Boksene overlever en omlasting og en feil som slår av pluginen, så sett dem på nytt bare når de endres. De lagres med verdenen, så de gjelder fra første tick etter en omstart, og boksene til en plugin som ikke er der, venter på den.

De samme boksene hindrer spillere i å ødelegge, bygge, åpne beholdere, bruke dører, skade dyr og resten av handlingene, `ACT_BREAK` til `ACT_WARP`; `all_player_acts` samler de vanlige. `members` velger hvilken av listene gitt til `set_guards` som får gjøre dem, `exempt` lister spillere ingen boks avviser, `message` vises til den som avvises, og `corners` skjærer boksen til et polygon.

Bokser kan også avvise å gå inn (`ACT_ENTER`) og ut (`ACT_LEAVE`), å slippe og plukke opp gjenstander, enderperler og korusfrukt, og med `all_commanded` det kommandoer og andre plugins endrer. En plugins egne bokser stopper den aldri, og en kommando eller redigering gjort for et medlem slipper gjennom. En kommandos teleportering, det å bli med og å gjenoppstå kan alltid ta en spiller inn, og `/summon` og `/kill` avvises ikke. Med `mobs` gjelder det en boks sier om at mobber dukker opp, bare de enhetstypene. Gi en boks et `tag`, så forteller `"player_boxes_changed"` pluginen når en spiller går inn eller ut, uansett hvordan. For å avgjøre en enkelt handling selv avbryter du `"block_break"`, `"block_place"`, `"player_interact_block"`, `"player_interact_entity"` eller [`"player_attack_entity"`](events.md).

`watch_changes` lagrer hver senere endring av en blokk i verdenen, og av plasser i beholdere og blokkenhetsdata med mindre `data` er false. Hver endring oppgir årsaken og, når serveren vet det, spilleren eller enheten, pluginen og blokken den kom fra. Verdensgenerering loggføres ikke. Med `items` lagrer den også hva som skjer med hver gjenstand på bakken: sluppet, tatt, slått sammen med en annen eller tapt, med UUID-en fra `ItemIds.of`. En som går gjennom en portal, er tapt i den ene verdenen og laget i den andre. Med `entities` lagrer den rammer, malerier, rustningsstativer, båter, gruvevogner og End-krystaller som settes opp og går tapt, med dataene som setter dem tilbake.

Les sider med `read_changes`, og lagre hver side før du leser videre fra dens `next`, som lar serveren glemme de tidligere. Er `missed` ikke 0, leste pluginen for sent, og så mange endringer er borte.

`Edit` samler blokker for `queue`, som fordeler dem over ticks og laster chunkene som trengs. Sett hver blokk én gang, for delene av en stor redigering går side om side. `read_edit` gir framdriften og til slutt radene som angrer den. `queue_rows` bruker dem og lar blokker som er endret siden, stå. En redigering overlever ikke at serveren stopper. En annen plugins bokser kan stoppe blokker i en redigering, og de telles som konflikter. `set_line` og `fill` tar like liten plass som én blokk for hver rad østover, `set_biome` setter biomer, og `add_entity` og `remove_entity` legger til og fjerner enheter; alt dette kommer tilbake når du angrer.

`copy_area` kopierer en boks på opptil 268 435 456 blokker, nær eller fjern, med blokkenhetsdataene og, om du ber om det, biomene og enhetene. Les radene med `read_edit` når den er ferdig, og lim inn hver side med `paste`, flyttet så langt du vil, eller gå via `rows_in` for å snu eller filtrere dem først. En plugins kopier, redigeringer og angrerader tar høyst 64 MiB i en verden. Å spørre boksene tar langt under et mikrosekund uansett hvor mange de er, overvåking legger litt til hver blokkendring, og ingenting loggføres i en verden ingen plugin overvåker.

```calx
import calcite.{AbiError, BlockPos, LOG_LEVEL_INFO, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Text}
import calcite.world_tools.{ACT_PVP, Edit, Guard, all_explosions, all_fire, all_fluids, all_player_acts, mask_of, read_changes, set_guards, watch_changes}

@plugin(id: "keeper")
pub struct Keeper {
    keep: Keep
    floor: Floor
    recent: Recent
}

@command("keep")
pub fn keep(ctx: RegionCtx) ! Text {
    match protect(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn protect(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    try watch_changes(ctx, world)
    try set_guards(ctx, world, [Guard {
        min: BlockPos { x: -64, y: -64, z: -64 },
        max: BlockPos { x: 63, y: 319, z: 63 },
        deny: all_player_acts() | all_explosions() | all_fire() | mask_of([ACT_PVP]),
        deny_from_outside: all_fluids(),
        message: "This is spawn",
    }])
}

@command("floor")
pub fn floor(ctx: RegionCtx) ! Text {
    match lay(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn lay(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let stone = try ctx.block_state_resolve(String("minecraft:stone"))
    var edit = Edit.new()
    edit.fill(BlockPos { x: 0, y: 80, z: 0 }, BlockPos { x: 63, y: 80, z: 63 }, stone)
    _ = try edit.queue(ctx, world, rate: 2048)
}

@command("recent")
pub fn recent(ctx: RegionCtx) ! Text {
    match list(ctx) { ok => {}, err(e) => fail Text.plain("failed {e.code}") }
}

fn list(ctx: RegionCtx) ! AbiError {
    let world = try ctx.world_by_name(String("minecraft:overworld"))
    let page = try read_changes(ctx, world, most: 256)
    for change in page.changes {
        let cause = page.causes[change.cause].copy()
        try ctx.log(LOG_LEVEL_INFO, "{change.pos.x} {change.pos.y} {change.pos.z}: cause {cause.kind}")
    }
}
```

## Chunker {#chunks}

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `chunk_section_read(world, chunk_x, section_y, chunk_z)` | Tilstander og biomer i en hel seksjon som en `ChunkSection`. | `out_of_region`, `not_found`. |
| `chunk_section_write(world, chunk_x, section_y, chunk_z, section, flags)` | Erstatter en hel seksjon, beregner belysningen på nytt og sender den til klientene. Krever `world_write`. | `out_of_region`, `not_found`. |
| `chunk_at(world, chunk_x, chunk_z)` | Chunken på de angitte chunkkoordinatene for å lese NBT-dataene. | `out_of_region`, `not_found`. |
| `chunk_nbt_read(chunk)` | NBT-dataene til chunken slik Anvil lagrer dem, i en midlertidig buffer for `scratch_read`. | `out_of_region`, `not_found`. |

`player_play_sound` og `player_particles` sender bare til den valgte spilleren uten at serveren kontrollerer avstanden. Begge partikkelkallene godtar bare typer uten alternativer.

Kall for blokkentitetsdata og chunkdata krever et vanlig regionkall og en helt innlastet chunk i regionen. Skriving trer først i kraft etter et vellykket kall. Lesing viser bekreftede data. Du kan beholde et handle fra `chunk_at` mellom kall. Et handle fra en chunkhendelse er bare gyldig under callbacken. Hver lesing kontrollerer at chunken fortsatt er helt innlastet i regionen som gjør kallet. Les ukomprimerte Anvil-NBT-data med `scratch_read` og frigjør dem med `scratch_free`.

## Speilvend og roter et utvalg

Bruk `blocks_transform` for å speilvende et område med blokktilstander og deretter rotere det. Sjekk resultatet i bufferen før du skriver det til verdenen. Håndter data for blokkenheter separat.

Se [verdener](../../../../../docs/plugins/api/world.md) og [blokker](../../../../../docs/plugins/api/block.md).
