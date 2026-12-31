---
title: Resurspaket
description: Publicera resurspaket från en plugin och ge varje spelare adressen att ladda ner dem från.
---

# Resurspaket

En plugin kan publicera resurspaket medan servern körs. Spelarna laddar ner dem från samma port som de spelar på, så varken pluginen eller serverägaren behöver köra en webbserver. Kontrollera `has_feature(FEATURE_RESOURCE_PACKS)` innan du förlitar dig på det.

Den här pluginen publicerar en mapp när servern startar och talar om för spelaren var paketet kan laddas ner:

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

Lägg paketet i `plugins/lobby/files/textures/`, med `pack.mcmeta` direkt i den mappen. Exemplet behöver behörigheterna `commands` och `events`. Själva publiceringen behöver ingen.

[Exemplet Pack links](../../../../../plugins/samples/packlink/packlink.calx) publicerar flera paket och visar vart och ett som en länk spelaren kan klicka på.

## Publicering {#publishing}

`kit.publish_pack(ctx, name, source, callback)` omsluter `resource_pack_publish`. Den fungerar i globala och regionala callbacks. Källan är en av dessa:

| Källa | Paketet är |
| --- | --- |
| `PackSource.File(path)` | En färdig zip under `plugins/<id>/files/`, som delas ut som den är |
| `PackSource.Folder(path)` | En mapp på samma ställe, som Calcite zippar. Filer och mappar vars namn börjar med en punkt tas inte med |
| `PackSource.Zip(bytes)` | En färdig zip som pluginen har i minnet |
| `PackSource.Files(files)` | Filer som pluginen har i minnet, var och en med sin sökväg i paketet och sitt innehåll, som Calcite zippar |
| `PackSource.Bundle(path)` | En färdig zip som följer med pluginen: `PackSource.Bundle(String("lobby.zip"))` är `assets/lobby.zip` i dess `.calcite`-fil. Lägg den direkt i `assets/`: det som ligger i en mapp där erbjuds alla spelare. Kräver Calcite 1.2 |

Arbetet görs utanför ticken, och [`@io`](async-io.md)-callbacken körs när paketet är uppe. `r.pack` har då dess SHA-1, dess storlek och sökvägen som adressen slutar på. Om det misslyckades är `r.ok` false och `r.error` säger varför. `r.pack_name` är paketets namn i båda fallen.

- Namnet är pluginens eget: 1 till 64 tecken av `a` till `z`, `0` till `9`, `_`, `-` och `.`. Två pluginer kan använda samma namn.
- Om du publicerar ett namn igen byts paketet ut när det nya är klart. Om det nya misslyckas ligger det gamla kvar.
- Ett paket kan vara 250 MiB (128 MiB från pluginens egen `assets/`). En plugin kan ha 128 paket, tillsammans 1 GiB.
- En webbläsare sparar paketet som `<name>.zip`. Ange `file_name` för att välja ett annat namn.
- Paketen finns kvar när pluginen laddas om och vid en hot restart. Efter en vanlig start måste du publicera dem igen.

Calcite delar ut en egen kopia, så pluginen kan ändra eller ta bort sina filer efteråt. Kopiorna ligger i `cache/plugins/packs/`. En kopia tas bort när paketet byts ut eller dras tillbaka, eller när pluginen avslutas, och alla tas bort när servern stoppas. Tar du bort en plugin blir inga kopior kvar.

`kit.packs(ctx)` listar vad pluginen har uppe (`resource_pack_list`). `ctx.resource_pack_withdraw(name)` drar tillbaka ett paket, och ett tomt namn drar tillbaka alla. En nedladdning som har börjat slutförs. Spelare som har laddat in paketet behåller det.

## Adressen {#the-address}

`ctx.resource_pack_url(connection, name)` ger adressen för en spelare, till exempel `http://play.example.org:25565/<sha1>.zip`. Den har värden och porten som spelaren skrev in för att ansluta, eftersom de säkert når servern. Fråga igen för varje spelare och spara inte adressen. Anropet fungerar i regionala, globala och nätverkscallbacks, och i en [protokollöversättares](raw-packets.md#protocol-translation-and-connection-state) `frame`-anrop.

Om serverägaren har satt `plugin-resource-pack-url` börjar alla adresser med den i stället.

| Fel | Orsak |
| --- | --- |
| `not_found` | Pluginen har inget paket med det namnet, eller så är det inte uppe än |
| `denied` | Adressen går inte att veta, eftersom servern står bakom Velocity-vidarebefordran eller klienten skickade en värd som inte är ett vanligt namn eller en IP-adress. Ägaren måste sätta `plugin-resource-pack-url` |

Adressen innehåller paketets SHA-1. Ett ändrat paket får därför en ny adress, och en klient tar aldrig en gammal kopia för den nya. En begäran med HTTP-headern `Range` får den delen av paketet. Adressen är inte hemlig. Alla som har den kan ladda ner paketet, så ta inte med något som spelarna inte får se.

Calcite erbjuder inte ett publicerat paket till någon. Pluginen bestämmer vem som får adressen och hur.

## Ett paket till alla spelare {#a-pack-for-every-player}

Ska alla spelare ha paketet behöver pluginen ingen kod för det. Lägg filerna i pluginens `assets/`-mapp, i en mapp för deras namnrymd som i andra resurspaket, till exempel `assets/lobby/textures/item/wand.png`. Utelämna `pack.mcmeta`. Calcite slår ihop `assets/` från alla pluginer till ett paket och erbjuder det till varje spelare som ansluter. Spelaren kan tacka nej. Filer som ligger direkt i `assets/`, och de som `description_file` och `translations_file` anger för [katalogen](packaging.md), ingår inte.

Serverägaren kan stänga av det här paketet eller dela paketen från en annan adress. Se [Resurspaket för pluginer](../guide/configuration.md#plugin-resource-packs).

Referens: [resurspaket](api/resource_pack.md).
