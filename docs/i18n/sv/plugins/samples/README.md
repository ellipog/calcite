---
title: Exempeltillägg
description: Homes, Chat filter, Teleport requests, Zombie heart, Supply drops och Keeper byggs med plugin-SDK:n.
---

# Exempeltillägg

De här sex pluginerna byggs som native bibliotek eller som WebAssembly med plugin-SDK:n. Calcite testar båda byggena på en testserver. [Pluginers värd-API](../api/HOST_API.md) och dess guider förklarar attributen och anropen som de använder.

| Tillägg | Belastar | Fil |
| --- | --- | --- |
| Homes | Kommandon, beständig data per spelare, teleportering | [`homes/homes.calx`](../../../../../plugins/samples/homes/homes.calx) |
| Chat filter | Händelser som kan avbryta eller ändra det som händer, stränghantering | [`chatfilter/chatfilter.calx`](../../../../../plugins/samples/chatfilter/chatfilter.calx) |
| Zombie heart (eget mobbdrop) | Entitets- och loothändelser, skapa ett föremål | [`zombieheart/zombieheart.calx`](../../../../../plugins/samples/zombieheart/zombieheart.calx) |
| Teleport requests (teleport mellan regioner) | Meddelanden mellan regioninstanser, lämna över en spelare till en annan region | [`tpa/tpa.calx`](../../../../../plugins/samples/tpa/tpa.calx) |
| Supply drops (tidsstyrd världshändelse) | Schemaläggare, den globala instansen, sändning till varje region | [`supplydrop/supplydrop.calx`](../../../../../plugins/samples/supplydrop/supplydrop.calx) |
| Keeper (skydd, loggning och redigering) | Skyddade områden, ändringslogg och hur du köar och ångrar ändringar i världen | [`keeper/keeper.calx`](../../../../../plugins/samples/keeper/keeper.calx) |

Som standard får en plugin behörigheterna som dess manifest begär. Där operatören måste bevilja en behörighet för ett exempel nedan gäller det bara med `require-trusted-plugins=true`. Se [Behörigheter och budgetar](../../docs/plugins/capabilities-and-budgets.md).

Homes byggs mot SDK:n, med sitt manifest i [`homes/homes.toml`](../../../../../plugins/samples/homes/homes.toml) och sitt paket i [`homes/calx.toml`](../../../../../plugins/samples/homes/calx.toml).

Chat filter använder [`chatfilter/chatfilter.toml`](../../../../../plugins/samples/chatfilter/chatfilter.toml) och [`chatfilter/calx.toml`](../../../../../plugins/samples/chatfilter/calx.toml). Bygg från `chatfilter/` med `calx build --plugin chatfilter.calx` eller `calx build --target wasm32 chatfilter.calx`. Installera binären bredvid `chatfilter.toml`, och sätt sedan `words`, `action` (`mask`, `block` eller `strike`), `strikes_to_mute` och `mute_minutes` i `plugins/chatfilter/config.toml`. Ordlistan är tom som standard. En mask ändrar vad mottagarna ser, inte den signerade texten de får. Operatörer kan köra `/chatfilter mute <player> [minutes]` och `/chatfilter unmute <player>`.

## Teleport requests {#teleport-requests}

`/tpa <player>` ber om att teleportera till en annan spelare. Mottagaren kan klicka på Accept eller Deny, eller använda `/tpaccept [player]` och `/tpdeny [player]`. Utan namn använder de här kommandona den senaste väntande begäran. Alla tre använder `tpa.use`. Begäranden går ut efter `expire_ticks` (standard: 1200 servertickar, ungefär 60 sekunder). Teleporten använder mottagarens senaste position när godkännandet levereras. Om någon av spelarna har lämnat sker ingen teleport.

[Manifest](../../../../../plugins/samples/tpa/tpa.toml) · [`calx.toml`](../../../../../plugins/samples/tpa/calx.toml)

Zombie heart lägger till ett ätbart föremål av röd färg i dropsen från zombier som dödats av spelare. Plundring på vapnet som hölls vid döden förbättrar oddsen. Bygg från `zombieheart/` med `calx build --plugin zombieheart.calx` eller `calx build --target wasm32 zombieheart.calx`, och installera sedan binären bredvid [`zombieheart.toml`](../../../../../plugins/samples/zombieheart/zombieheart.toml). Operatören måste bevilja `registries`. Sätt `chance`, `looting_bonus` och `heal` i `plugins/zombieheart/config.toml`.

Supply drops placerar lootkistor nära inloggade spelare och tar bort utgångna kistor som ingen öppnade. Bygg från `supplydrop/` med `calx build --plugin supplydrop.calx` eller `calx build --target wasm32 supplydrop.calx`. [Paketera bygget](../../docs/plugins/packaging.md) med [`supplydrop.toml`](../../../../../plugins/samples/supplydrop/supplydrop.toml) som `plugin.toml`. Ta med den medföljande `data/`-katalogen i ett native paket, eller kopiera den till `plugins/supplydrop/data/` för båda körmiljöerna. Med `require-trusted-plugins=true` laddas ett pakets egen `data/` bara om pluginen står i `trusted-plugins`. Sätt `every` och `lifetime` i tickar, `min_players`, `radius` i block och `loot` i `plugins/supplydrop/config.toml`. Ett drop försöker med spelarens kolumn om den valda kolumnen inte är tillgänglig. En utgången låda väntar tills en spelare är i en region som kan redigera den.

## Keeper {#keeper}

Keeper skyddar ett konfigurerat område med `world_guards_set`. Med `world_changes_watch` och `world_changes_read` skriver den varje blockändring i världen till serverloggen, inklusive innehållet i behållare och blockentiteter. Den köar en ändring av ett block med `world_edit`. Kommandot `/keeper undo` använder sparade ångerdata för att återställa blocket. Kör `calx build --plugin keeper.calx` eller `calx build --target wasm32 keeper.calx` från `keeper/`, installera binärfilen bredvid [`keeper.toml`](../../../../../plugins/samples/keeper/keeper.toml) och ange området i `plugins/keeper/config.toml`. Med `require-trusted-plugins=true` måste du bevilja `action_audit` och `world_write` under `[plugins.keeper]` i `plugins/capabilities.toml`. Kommandona använder `keeper.admin`. Se [`keeper/README.md`](../../../../../plugins/samples/keeper/README.md) för området, loggraden och vilka åtgärder skyddet tillåter och blockerar.

## Pack links {#pack-links}

Pack links publicerar resurspaket och ger spelarna länkar till dem. `/pack` listar paketen, och ett klick laddar ner paketet i webbläsaren. Kommandot använder `packlink.use`.

Bygg [`packlink.calx`](../../../../../plugins/samples/packlink/packlink.calx) i `packlink/` med `calx build --plugin packlink.calx` eller `calx build --target wasm32 packlink.calx`. Lägg binärfilen bredvid [`packlink.toml`](../../../../../plugins/samples/packlink/packlink.toml). Lägg färdiga zip-filer, eller mappar med en `pack.mcmeta`, i `plugins/packlink/files/`, och skriv namnen i `plugins/packlink/config.toml`, till exempel `packs = ["blocks.zip", "sounds"]`. Spelarna laddar ner från spelets egen port. Se [Resurspaket](../../docs/plugins/resource-packs.md).

## Web link {#web-link}

Web link lägger ut sidorna från ett program på den här maskinen på adressen som spelarna ansluter till och ger spelarna en länk till dem. `/web` visar länken, och ett klick öppnar den i webbläsaren. Kommandot använder `weblink.use`.

Bygg [`weblink.calx`](../../../../../plugins/samples/weblink/weblink.calx) i `weblink/` med `calx build --plugin weblink.calx` eller `calx build --target wasm32 weblink.calx`. Lägg binärfilen bredvid [`weblink.toml`](../../../../../plugins/samples/weblink/weblink.toml). I `plugins/weblink/config.toml` anger du `path`, till exempel `"/"`, och programmets adress i `address`, till exempel `"127.0.0.1:8000"`. Med `require-trusted-plugins=true` måste den få behörigheten `web`. Se [Webbsidor](../../docs/plugins/web-pages.md).

## Servers {#servers}

Servers tar spelare från en server i ett [nätverk](../../docs/guide/network.md) till en annan. Esc-skärmen får en knapp som visar de andra servrarna, `/server` visar samma lista, och `/server <id>` går direkt till en av dem. Kommandona använder `servers.use`.

Bygg [`servers.calx`](../../../../../plugins/samples/servers/servers.calx) i `servers/` med `calx build --plugin servers.calx` eller `calx build --target wasm32 servers.calx`. Lägg binärfilen och [`servers.toml`](../../../../../plugins/samples/servers/servers.toml) i nätverkets `plugins/`, bredvid `network.toml`: alla servrar får dem därifrån. I `plugins/servers/config.toml` anger `button`, `title` och `icon` texterna och ikonen bredvid dem, `icons` ger servrar en ikon, till exempel `["survival=iron_sword"]`, och `hidden` utelämnar servrar ur listan. Med `require-trusted-plugins=true` behöver den tillåtelse för `player_admin` och `virtual`.

## Exempel med moddad klient {#modded-client-showcase}

Bygg [`modded_showcase.calx`](../../../../../plugins/samples/modded_showcase/modded_showcase.calx) från `modded_showcase/` med `calx build --plugin modded_showcase.calx` eller `calx build --target wasm32 modded_showcase.calx`. Installera binären bredvid [`modded_showcase.toml`](../../../../../plugins/samples/modded_showcase/modded_showcase.toml). Operatören måste bevilja `registries` och `modded_clients`, under `[plugins.modded_showcase]` i `plugins/capabilities.toml`.

Använd en testserver: klienter som inte annonserar `modded_showcase:version` i `minecraft:register` innan de svarar på Select Known Packs kan inte ansluta. Servern synkar skadetypen `modded_showcase:resonance` och skickar en versionsutmaning på en byte (`1`) på `modded_showcase:version`. En klient kontrollerar registerposten och svarar på samma kanal med sin stödda version som en byte. Bara version `1` låter konfigurationen slutföras. TCP-testet simulerar den här klienten; ingen klientmod för Fabric eller NeoForge ingår.

## Exempel med liveinstans {#live-showcase}

[`live_showcase.calx`](../../../../../plugins/samples/live_showcase/live_showcase.calx) lägger till en mätare med en [liveinstans](../../docs/plugins/live-instance.md) bakom. När du använder en går den och varje mätare som sitter ihop med den upp ett steg, till 15 och sedan tillbaka till 0. De lyser, räknar ner ett steg varje sekund och en komparator kan läsa dem. Det de visar sparas i deras blockentiteter. Få en med `/give @s live_showcase:gauge`.

Bygg från `live_showcase/` med `calx build --plugin --release live_showcase.calx`. Den är bara native. Lägg biblioteket bredvid [`live_showcase.toml`](../../../../../plugins/samples/live_showcase/live_showcase.toml), och kopiera `data/` till `plugins/live_showcase/data/` för dess loot table. Med `require-trusted-plugins=true` måste operatören bevilja `live` och `registries`.

## Exempel på världsgenerering och mobb-AI/strid {#world-generation-and-mob-aicombat-showcases}

- [Världsgenerering](../../../../../plugins/samples/worldgen_showcase/README.md) (på engelska): Ersätt Övervärldens terräng med granitåsar och seedade dioritådror.
- [Eroded highlands](../../../../../plugins/samples/worldgen_generator/README.md) (på engelska): Generera hela Övervärlden med eroderade berg, grottor, biom och byar.
- [Mobb-AI och strid](../../../../../plugins/samples/mob_ai_showcase/README.md) (på engelska): Få zombier att jaga grisar och ta halv skada.

## Vad skisserna visade {#what-the-drafts-found}

De fem exemplen skissades först i påhittad Calx-syntax (`P0.1`), innan kompilatorn och värden fanns. Detta är designresultaten. Namnen och syntaxen i dem är skissernas, inte SDK:ns. De som blev beslut loggas i [`../../docs/decisions.md`](../../../../decisions.md) (på engelska).

1. **Regioner behåller inget plugintillstånd (D42).** Regioner delas och slås ihop (D22), så tillstånd som behålls per region skulle kräva pluginkod för att dela och slå ihop det. Ingen av de fem behövde det. Tillstånd finns på spelare, chunkar och entiteter (och flyttar med dem), i den globala instansen eller i inställningarna, vars härledda värden delas skrivskyddat.
2. **Vyer och handtag (D43).** `Player`, `Region`, chunkdata och andra levande objekt är *vyer*: referenser som inte kan lagras, fångas av en closure eller skickas. De är giltiga bara i hanteraren som fick dem, vilket är det som gör regionavgränsningen till en kontroll vid kompilering. `PlayerRef` och andra handtag (D24) kan lagras och skickas, och att slå upp ett ger en vy bara i regionen där objektet finns. Pluginkod skriver aldrig en livstid.
3. **Closures som körs senare fångar bara värden som kan skickas.** En uppgift eller ett återanrop kan utlösas efter att spelaren har flyttat till en annan region, så den får tillbaka spelaren som en ny vy (`p.after(...) |p| { ... }`) i stället för att fånga den gamla. Kompilatorn kontrollerar fångsterna.
4. **Slump och tid kommer från värden (D44).** Varje plugin har sin egen slumpström per region och en i den globala instansen, aldrig vanillas, så att installera en plugin ändrar inte vad vanilla slår härnäst. `server.now()` är väggklockans tid som fångas en gång i början av ticken och spelas in i indataloggen, så att uppspelningar matchar (D21).
5. **Chatt filtreras genom maskering (D45).** Att ändra ett signerat chattmeddelande bryter dess signatur. Filtret maskerar intervall med vanillas egen filtermask, som klienten visar som `####`. Värden konverterar UTF-8-byteintervall till UTF-16-positionerna som protokollet använder.
6. **Meddelanden har uttryckliga leveransregler (D46, D50).** Ett meddelande hanteras nästa gång dess mål körs: en regions meddelande till `global` som skickas under pakethanteringen hanteras senare i samma tick, en global instans meddelande till en region hanteras i den regionens världsfas i samma tick, och ett meddelande mellan regioner hanteras i nästa tick. Till en spelare går det dit hen är, och om hen är offline kastas det, eller behålls tills hen ansluter med `offline: keep`. Till en position går det till den region som äger den chunken vid leveransen, och om chunken inte är inläst väljer avsändaren `load: true` (läs in den och leverera sedan) eller `load: false` (leverera när den läses in nästa gång).
7. **Händelser bär ögonblicksbilder av fakta från andra regioner.** En zombie kan dö av en pil som skjutits från en annan region, så `EntityDeath` bär dödaren som en `PlayerRef` och en kopia av vapnet, i stället för att hanteraren sträcker sig över regioner.
8. **Teleportering är en begäran som avgörs vid tickbarriären.** `p.teleport(location)` och `p.teleport_to(player_ref)` lämnar över spelaren till en annan region eller dimension vid behov, och läser in chunkar först. `teleport_to` använder målets position vid barriären. Misslyckanden kommer tillbaka till ett återanrop i spelarens region.
9. **Varje region kan läsa en spelarkatalog.** Namn, handtag, världar och positioner, som ögonblicksbild i början av varje tick, i en fast ordning. Kommandon använder den för att lösa upp spelarargument, och den globala instansen använder den för att välja spelare.
10. **Grova händelser håller hanterare billiga.** `PlayerMoveBlock` utlöses bara när en spelare går in i ett nytt block. Rörelsehanterare är den vanligaste källan till pluginlagg på andra servrar.
11. **Attribut kräver en mekanism för kodgenerering i Calx.** Nästan varje feature i värd-API:t här är ett attribut (`@command`, `@save`, `@message` och resten). Calx behövde ett sätt för ett bibliotek att definiera attribut som genererar kod vid kompilering, så att värd-API:t inte hårdkodas in i kompilatorn. Det finns nu, och SDK:ns attribut är skrivna med det.
12. **Problem med vanilla-paritet för inventeringen av globala system (`P0.4`).** Entitetsselektorer (`@a[distance=..10]`, `@p`) och spelarnamnsargument måste se spelare i varje region, och sändningar måste nå varje region i samma tick.
