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
