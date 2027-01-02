---
title: Paketera en native plugin
description: Skapa, granska och installera ett .calcite-arkiv från ett native Calx-bibliotek och dess manifest.
---

# Paketera en native plugin

Börja utanför `plugins/` med en byggd Calx-plugin för Linux x86-64 (`libhello.so`) och dess `plugin.toml` i UTF-8 i samma katalog. Det här exemplet använder följande manifest. Behåll din egen plugins id, version, API-version, beroenden och behörigheter.

```toml
id = "hello"
version = "1.0.0"
api_version = "1.0"
```

## Versioner i pluginkatalogen {#plugin-directory-versions}

För en utgåva i katalogen, använd `version = "1.2.3"` i `plugin.toml`, inte `version = "v1.2.3"`. Manifesttolken ignorerar ett inledande `v` när versioner jämförs, men katalogens schema kräver att `approval.version` börjar med en siffra.

Godkännandet gäller exakt plugin-id, manifestets versionssträng (inklusive ett eventuellt `+build`-suffix) och SHA-256 för `.calcite`-arkivet. Om manifestet säger `v1.2.3`, ändra det före paketeringen. Om arkivet redan har godkänts, paketera om det och få ett nytt godkännande. Ta inte bort `v` bara från katalogposten.

## Katalogpost {#directory-listing}

En utgåva i katalogen behöver också en `[directory]`-tabell i `plugin.toml`. Laddaren läser den inte. Katalogen bygger utgåvans offentliga post från den här tabellen och resten av arkivet, aldrig från något som skickas bredvid uppladdningen. Den lägger till dig som utvecklare, med ditt GitHub-kontos ID, ditt användarnamn och namnet på din butiksprofil. Posten behåller namnen den publicerades med. Om du byter namn får bara senare utgåvor det nya, och ett nytt användarnamn först när du har loggat in i butiken igen.

```toml
[directory]
summary = "Set homes and go back to them"
category = "utility"
tags = ["homes", "teleport"]
homepage = "https://example.org/homes"
source = "https://example.org/homes/src"
issues = "https://example.org/homes/issues"
license = "MIT"
notes = "Homes can have names."
description_file = "assets/description.md"
commands = ["/home set <name>", "/home <name>"]
trailer = "https://example.org/homes/trailer"

[[directory.compatibility]]
mc_version = "26.4.1"
protocol = 779
calcite_version = "0.1.0"
players = "no_client_install"
```

- `summary` (obligatorisk): text på högst 256 tecken.
- `category` (obligatorisk): en av `admin`, `chat`, `economy`, `gameplay`, `library`, `minigames`, `protection`, `utility`, `world` och `other`.
- `tags`: högst 5, var och en 1 till 24 av `a` till `z`, `0` till `9` och `-`, ingen två gånger.
- `homepage`, `source`, `issues`: `https://`-länkar på högst 256 byte, till ett domännamn som `example.org` med en valfri sökväg, och ingen port, användare, fråga eller fragment.
- `license`: utgåvans licens, som ett SPDX-licensuttryck på högst 256 byte, som `MIT` eller `Apache-2.0 OR MIT`. En porterings uppströmslicens stannar i `license_or_permission`.
- `notes`: vad som ändrats i den här utgåvan, högst 2000 tecken. Det kan sträcka sig över flera rader.
- `description_file`: en Markdown-fil i arkivets `assets/`-katalog, som `assets/description.md`, som beskriver pluginen på dess katalogsida. Den är UTF-8, högst 20000 tecken, och följer samma teckenregler som den andra texten, utom tabbar och radbrytningar. Katalogen kontrollerar den vid uppladdningen och visar den bredvid posten, men den är inte en del av den signerade posten.
- `translations_file`: en valfri JSON-fil i UTF-8 i `assets/`, som `assets/translations.json`. Studio kan exportera den med posttabellen. Använd språknycklarna `en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de` eller `pl`, till exempel `{"es":{"summary":"Guarda tus hogares"}}`. Varje språk kan åsidosätta `name`, `summary` och Markdown-`description` oberoende av varandra. Saknas ett fält på ett språk visas postens standardtext om den är på läsarens språk. Annars visas den engelska texten från `en`, eller standardtexten om `en` saknas. Om läsaren har en webbläsare med inbyggd översättare, till exempel Chrome eller Edge på en dator, kan den översätta sammanfattningar, beskrivningar och versionsinformation som inte är på läsarens språk. Din egen översättning kommer alltid först. Katalogen kontrollerar och granskar de här åsidosättningarna med paketet och serverar dem skilt från den signerade posten.
- `commands`: hur pluginens kommandon används, för dess katalogsida: högst 16, inget två gånger, vart och ett högst 128 tecken och börjar med `/` och kommandots namn, som `/home set <name>`.
- `trailer`: en `https://`-länk till en sida med en video av pluginen, med en sökväg, enligt samma regler som `homepage`. Katalogsidan länkar till den och spelar inte upp den. Liksom beskrivningen är `commands` och `trailer` inte en del av den signerade posten.
- `[[directory.compatibility]]` (minst en): en Minecraft-version och ett protokoll som utgåvan stöder, och Calcite-versionen den körs på. Om `plugin.toml` sätter `mc_version` eller `protocol` måste varje rad matcha det. `players` är `no_client_install`, eller en `[directory.compatibility.players]`-tabell som namnger moden som spelare installerar: `mod`, `mod_version`, `loader`, `loader_version` och en valfri `dependencies`-tabell med modnamn och versioner. Posten ger varje rad de hårda beroendena från `[dependencies]`.

En modportering lägger till en `[directory.port]`-tabell med `upstream`, `project_page` (en `https://`-sida med en sökväg, inte en `.jar`- eller `.zip`-nedladdning), `authors`, `maintainers` och `license_or_permission`, och varje rad i en portering anger `players`.

Text i tabellen och manifestets `name` får inte innehålla ett styrtecken, ett osynligt tecken eller ett tecken som byter textriktning. Tabellen har ingen utgivare, porteringsstatus, inlämningsväg, märke eller media: katalogen tar utgivaren från kontot som laddar upp utgåvan, och sätter resten själv.

## Skapa och granska arkivet {#create-and-inspect-the-archive}

Lägg ut filerna i en ny `package/`-katalog som arkivet håller dem, och packa den sedan med Calcite-binärens alternativ `--pack-plugin`, som skriver `package.calcite` bredvid katalogen och avslutas. Om `mkdir` misslyckas, stanna och välj en ny katalog.

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
path/to/calcite --pack-plugin package &&
unzip -Z1 package.calcite
```

Listan ska innehålla exakt de här två sökvägarna, utan prefixet `package/`:

```text
plugin.toml
native/linux-x64.so
```

## Välj mål {#choose-the-target}

Calcite letar efter den exakta sökvägen för serverns operativsystem och processor. För ett paket för flera plattformar, kopiera ett separat bygge till varje tillämplig sökväg under `package/native/` före packningen. Att byta namn på ett bibliotek ändrar inte dess mål.

| Operativsystem | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## Godtagen form och godtagna namn {#accepted-form-and-names}

`--pack-plugin` packar `plugin.toml`, `plugin.wasm`, `pack.mcmeta` och katalogerna `native/`, `src/`, `data/` och `assets/`, och hoppar över namn som börjar med `.`, som `.gitkeep`, `.DS_Store` eller `.git/`. Den stoppar vid en länk eller annan specialfil som inte hoppas över, vid en fil i `native/` som inte är en `.so`, `.dll` eller `.dylib` direkt i den, och vid en `plugin.toml` som inte är UTF-8. Lämna katalogen oförändrad tills packningen är klar: en fil som byts mot en länk under tiden kan packas som filen som länken leder till.

Calcite laddar ett paket bara om varje sökväg i det följer de här reglerna:

- Varje del mellan `/` har bara ASCII-bokstäver, siffror, `.`, `_` och `-`, och börjar eller slutar inte med `.`.
- Ingen del är ett enhetsnamn i Windows (`CON`, `PRN`, `AUX`, `NUL`, `COM0` till `COM9`, `LPT0` till `LPT9`), med eller utan filändelse.
- En del är högst 100 byte och en sökväg högst 200.
- Inga två sökvägar eller kataloger skiljer sig bara i skiftläge, och ingen fil har namnet på en katalog i något skiftläge.

Pluginkatalogen godtar bara arkiv i den form som `--pack-plugin` skriver. Den nekar ett arkiv som gjorts med ett annat zip-verktyg, även ett som håller samma filer. `version` i `plugin.toml` får vara högst 128 byte där. Den tar högst 8 192 filer, 128 MiB (134 217 728 byte) både packat och uppackat, och en `plugin.toml` och en `pack.mcmeta` på högst 16 KiB (16 384 byte) vardera. `--pack-plugin` packar upp till 65 534 filer, 128 MiB (134 217 728 byte) per fil, en `plugin.toml` och en `pack.mcmeta` på högst 1 MiB (1 048 576 byte) vardera och 512 MiB både packat och uppackat, och skriver ut en varning för varje katalogsgräns som ett paket överskrider.

## Installera och kontrollera förtroendet {#install-and-check-trust}

En plugin i butiken installeras med `/plugin install` ([Installera pluginer](../guide/installing-plugins.md)). För att testa ett eget paket, kopiera med servern stoppad bara `package.calcite` till `plugins/hello.calcite` i serverkatalogen. Packa inte upp det. Håll lösa bibliotek, källkodskataloger och äldre paket med samma id utanför `plugins/` för att undvika dubbel upptäckt.

Starta servern. Som standard kör ett paket som inte står i listan `plugin.wasm` om den finns, annars sitt native bibliotek. Med `require-trusted-plugins=true`, lägg till dess manifest-id i `trusted-plugins` för att tillåta det native biblioteket, eller välj dess WASM-bygge med `wasm-plugins`. `trusted-source-plugins` godkänner bara lokala källkodsbyggen med `--safe-only`. Se [calcite.properties](../guide/configuration.md#plugins).

Native kod körs utan sandlåda och kan köras så fort biblioteket öppnas. Som standard får en plugin de behörigheter den begär utom `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` och de som står under `deny` i `plugins/capabilities.toml`. Med `require-trusted-plugins=true` beviljar `trusted-plugins` varje begärd behörighet utom `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player` och `protect_mining`. Inställningen litar på id:t, inte en viss fil. Verifiera varje native binär innan du installerar den, även ersättningar.

## Spelarrangen {#player-ranks}

Native- och WASM-pluginer kan använda `player_join` eller global `tick_start`. Ändringar från lyckade återanrop tillämpas i ordning innan ticken körs. Använd spelarhandtaget från händelsen eller `server_players`. Den som skrev sist äger varje åsidosättning och bara den pluginen kan rensa den.

- Begär `virtual` för `player_set_prefix(player, "[Mod] ")`. Det dekorerar avsändaren av signerad chatt och tab-namnet och visar en separat etikett ovanför namnet. Det ändrar varken den signerade texten eller lagreglerna. Skicka `""` för att rensa. `player_set_suffix(player, " *")` gör detsamma efter namnet, och står efter prefixet i etiketten.
- Begär `world_write` för beständiga lag: `team_create("blue")`, `team_format("blue", 9, "[B] ", "!")`, `player_set_team(player, "blue")`. Detta ersätter medlemskapet. Skicka `""` för att lämna. `team_remove("blue")` tar bort laget. Färger är 0 till 15 eller -1 för att återställa.
- Begär `session_op` för `player_set_op_level`. `player_admin` räcker inte. Med `require-trusted-plugins=true` behöver en plugin som heter `ranks` också `grant = ["session_op"]` under `[plugins.ranks]` i `plugins/capabilities.toml`. `player_set_op_level(player, 0)` undertrycker operatörsåtkomst. Nivå 1 till 4 ger verklig kommandobehörighet, inklusive kommandon som kan göra beständiga ändringar. `player_clear_op_level(player)`, frånkoppling eller urladdning återställer den nuvarande nivån från `ops.json`. Själva åsidosättningen sparas aldrig.

## Publicera via MCP {#publish-through-mcp}

[API för pluginbutiken](store-api.md) visar hur du ansluter en agent, publicerar från GitHub Actions och läser butiken.

Utfärda en skaparnyckel från ett inloggat katalogkonto. HTTP-klienter skickar den som en bearer-token till `POST /mcp`. För stdio, bygg agenten med `calx build src/directory/agent.calx -o build/directory-agent`. Ge den hela MCP-URL:en, en absolut sökväg till nyckelfilen och en absolut sökväg till en dedikerad, betrodd paketkatalog. Använd HTTPS utom på lokal loopback.

Skapa ett privat utkast med `create_project`. Läs den aktuella revisionen med `get_project` innan du redigerar eller laddar upp. Använd `upload_release` med ett base64-arkiv, eller `upload_file` i stdio med ett basnamn som slutar på `.calcite`. Ett arkiv som skickas via MCP får vara högst 50 MiB (52 428 800 byte). Större arkiv laddar du upp i Creator Studio. Utkastet reserverar inte plugin-id:t och ändrar inte dess signerade post.

Använd `update_project` för postens namn, sammanfattning, Markdown-beskrivning, kategori, taggar, länkar och översättningar (`en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl`). Tills en utgåva har godkänts kan du också ändra `kind` från `plugin` till `port` eller tillbaka. `delete_project` tar bort ditt utkast och drar tillbaka projektets inskickade utgåvor under granskning. När en utgåva har godkänts tas bara utkastet bort. `withdraw_release` drar tillbaka en utgåva under granskning med dess `sha256`, och du kan skicka in samma arkiv igen. Posten blir kvar som utkast om du inte har något och ingen utgåva är godkänd. I Creator Studio gör du samma sak med **Dra tillbaka** vid utgåvan och, tills en utgåva har godkänts, **Ta bort projektet**. `take_out_of_store` tar ut en publicerad utgåva ur butiken med dess `sha256`, eller hela pluginen utan, tillsammans med det du har under granskning. Om `confirm` inte är `true` ändras inget, och svaret säger vilka versioner som skulle tas ut, vilka pluginer som behöver dem och vilken version butiken sedan erbjuder. I Creator Studio använder du **Ta ut ur butiken** vid utgåvan eller högst upp i projektet. Servrar som har den kan fortsätta använda den. Du kan inte ångra det eller använda versionsnumret för ett annat arkiv, men du kan publicera en högre version senare. En utgåvas typ och kategori kommer från arkivet, så när du har ändrat dem skickar du in ett arkiv med den nya `plugin.toml`. `list_releases`, `get_release` och `list_events` visar granskningsstatus och återkoppling. Bara en butiksadministratör kan godkänna eller publicera en utgåva.

När den första utgåvan har godkänts, använd `list_media` för att se mediesammanfattningar och granskningstillstånd. Skicka in en `icon`, en `gallery`-bild eller en `trailer` med `upload_media`: ange en direkt offentlig HTTPS-`url` (inga omdirigeringar) eller en `base64`-sträng. Galleribilder behöver `alt`-text. Media granskas fortfarande, om inte en butiksadministratör har verifierat ditt konto: utgåvor och media från ett verifierat konto godkänns och publiceras när de laddas upp. Pixelkonst som skickas som PNG skalas upp med heltal så att den förblir skarp. En ny ikon eller trailer ersätter den gamla efter godkännandet. För att ersätta en galleribild, ladda upp den nya bilden och använd sedan `delete_media` på den gamla. Om galleriet är fullt, ta bort en bild först. Sätt galleriets ordning med `order_media` med dess sammanfattningar, och sätt bannerns beskärning med `focus_media`.
