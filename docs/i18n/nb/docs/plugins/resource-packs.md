---
title: Resource packs
description: Publiser resource packs fra en plugin, og gi hver spiller adressen pakken lastes ned fra.
---

# Resource packs

En plugin kan publisere resource packs mens serveren kjører. Spillerne laster dem ned fra den samme porten som de spiller på, så verken pluginen eller serverens eier trenger en webserver. Sjekk `has_feature(FEATURE_RESOURCE_PACKS)` før du bruker funksjonene.

Denne pluginen publiserer en mappe når serveren starter, og forteller spilleren hvor pakken kan lastes ned:

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_WARN, RegionCtx}
import calcite.attrs.{command, io, on, plugin}
import calcite.kit.{Event, IoResult, PackSource, Source, Text, log, publish_pack}

@plugin(id: "lobby", name: "Lobby", version: "0.1.0")
pub struct Lobby {
    started: Started
    published: Published
    textures: Textures
}

@on("server_started")
pub fn started(ctx: GlobalCtx, _e: Event) ! AbiError {
    _ = try publish_pack(ctx, String("lobby"), PackSource.Folder(String("textures")), Published.callback())
}

@io
pub fn published(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if not r.ok { try log(ctx, LOG_LEVEL_WARN, "{r.pack_name}: {r.error}") }
}

@command("textures")
pub fn textures(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can download the pack.")
    let url = try ctx.resource_pack_url(try ctx.player_connection(p), String("lobby"))
    return Text.plain("Download: {url}")
}
```

Legg pakken i `plugins/lobby/files/textures/`, med `pack.mcmeta` rett i den mappen. Eksempelet trenger rettighetene `commands` og `events`. Selve publiseringen trenger ingen.

[Eksempelet Pack links](../../../../../plugins/samples/packlink/packlink.calx) publiserer flere pakker og viser hver av dem som en lenke spilleren kan klikke på.

## Publisering {#publishing}

`kit.publish_pack(ctx, name, source, callback)` pakker inn `resource_pack_publish`. Den virker i globale og regionale callbacks. Kilden er en av disse:

| Kilde | Pakken er |
| --- | --- |
| `PackSource.File(path)` | En ferdig zip under `plugins/<id>/files/`, som deles ut slik den er |
| `PackSource.Folder(path)` | En mappe samme sted, som Calcite zipper. Filer og mapper med navn som starter med punktum, tas ikke med |
| `PackSource.Zip(bytes)` | En ferdig zip pluginen har i minnet |
| `PackSource.Files(files)` | Filer pluginen har i minnet, hver med sti i pakken og innhold, som Calcite zipper |
| `PackSource.Bundle(path)` | En ferdig zip som følger med pluginen: `PackSource.Bundle(String("lobby.zip"))` er `assets/lobby.zip` i `.calcite`-filen. Legg den rett i `assets/`: det som ligger i en mappe der, tilbys alle spillere. Krever Calcite 1.2 |

Arbeidet gjøres utenfor tick-tråden, og [`@io`](async-io.md)-callbacken kjører når pakken er ute. Da har `r.pack` SHA-1-en, størrelsen og stien adressen slutter på. Gikk det galt, er `r.ok` false, og `r.error` sier hvorfor. `r.pack_name` er navnet på pakken i begge tilfeller.

- Navnet er pluginens eget: 1 til 64 tegn av `a` til `z`, `0` til `9`, `_`, `-` og `.`. To plugins kan bruke samme navn.
- Publiserer du et navn på nytt, byttes pakken ut når den nye er klar. Feiler den nye, blir den gamle stående.
- En pakke kan være 250 MiB (128 MiB fra pluginens egen `assets/`). En plugin kan ha 128 pakker, til sammen 1 GiB.
- Nettleseren lagrer pakken som `<name>.zip`. Oppgi `file_name` for å velge et annet navn.
- Pakkene består når pluginen lastes inn på nytt og ved hot restart. Etter en vanlig start må du publisere dem igjen.

Calcite deler ut sin egen kopi, så pluginen kan endre eller slette filene sine etterpå. Kopiene ligger i `cache/plugins/packs/`. En kopi slettes når pakken byttes ut eller trekkes tilbake, eller når pluginen lastes ut, og alle slettes når serveren stopper. Fjerner du en plugin, blir ingen kopier liggende.

`kit.packs(ctx)` viser hva pluginen har ute (`resource_pack_list`). `ctx.resource_pack_withdraw(name)` trekker en pakke tilbake, og et tomt navn trekker tilbake alle. En nedlasting som har begynt, fullføres. Spillere som har lastet inn pakken, beholder den.

## Adressen {#the-address}

`ctx.resource_pack_url(connection, name)` gir adressen for én spiller, for eksempel `http://play.example.org:25565/<sha1>.zip`. Den har verten og porten spilleren selv skrev inn for å koble til, siden de garantert når serveren. Spør på nytt for hver spiller, og ikke lagre adressen. Kallet virker i regionale og globale callbacks, i nettverkscallbacks og i `frame`-kallet til en [protokolloversetter](raw-packets.md#protocol-translation-and-connection-state).

Har serverens eier satt `plugin-resource-pack-url`, starter alle adressene med den i stedet.

| Feil | Årsak |
| --- | --- |
| `not_found` | Pluginen har ingen pakke med det navnet, eller den er ikke ute ennå |
| `denied` | Calcite kan ikke vite adressen, fordi serveren står bak Velocity-videresending eller klienten sendte en vert som ikke er et vanlig navn eller en IP-adresse. Eieren må sette `plugin-resource-pack-url` |

Adressen inneholder SHA-1-en til pakken. En endret pakke får derfor en ny adresse, og klienten tar aldri en gammel kopi for den nye. En forespørsel med HTTP-headeren `Range` får den delen av pakken. Adressen er ikke hemmelig. Alle som har den, kan laste ned pakken, så ikke ta med noe spillerne ikke skal se.

Calcite tilbyr ikke en publisert pakke til noen. Pluginen bestemmer hvem som får adressen, og hvordan.

## En pakke til alle spillere {#a-pack-for-every-player}

Skal alle spillere ha pakken, trenger ikke pluginen noe kode for det. Legg filene i pluginens `assets/`-mappe, i en mappe for navnerommet slik som i andre resource packs, for eksempel `assets/lobby/textures/item/wand.png`. Utelat `pack.mcmeta`. Calcite slår sammen `assets/` fra alle plugins til én pakke og tilbyr den til hver spiller som kobler til. Spilleren kan takke nei. Filer som ligger rett i `assets/`, og filene `description_file` og `translations_file` oppgir til [katalogen](packaging.md), er ikke med.

Eieren av serveren kan slå av denne pakken eller dele pakkene fra en annen adresse. Se [Resource packs for plugins](../guide/configuration.md#plugin-resource-packs).

Se [API-referansen for resource packs](api/resource_pack.md).
