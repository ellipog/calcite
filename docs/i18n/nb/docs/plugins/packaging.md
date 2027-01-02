---
title: Pakk en native plugin
description: Lag, sjekk og installer et .calcite-arkiv fra et native Calx-bibliotek og manifestet til det.
---

# Pakk en native plugin

Start i en mappe utenfor `plugins/`. Der skal du ha en ferdigbygd native Calx-plugin (den kjører direkte på maskinen) for Linux x86-64 (`libhello.so`) og `plugin.toml`-filen til den, lagret som UTF-8. Eksempelet bruker manifestet nedenfor. Behold ID-en, versjonen, API-versjonen, avhengighetene og rettighetene til din egen plugin.

```toml
id = "hello"
version = "1.0.0"
api_version = "1.0"
```

## Versjoner i pluginkatalogen {#plugin-directory-versions}

Skal pluginen publiseres i katalogen, bruker du `version = "1.2.3"` i `plugin.toml`, ikke `version = "v1.2.3"`. Manifestleseren ser bort fra en `v` i starten når den sammenligner versjoner, men katalogskjemaet krever at `approval.version` begynner med et siffer.

Godkjenningen gjelder nøyaktig plugin-ID-en, versjonsteksten i manifestet (også et eventuelt `+build`-suffiks) og SHA-256-summen til `.calcite`-arkivet. Står det `v1.2.3` i manifestet, retter du det før du pakker. Er arkivet allerede godkjent, pakker du det på nytt og får en ny godkjenning. Ikke fjern `v`-en bare i katalogoppføringen.

## Oppføring i pluginkatalogen {#directory-listing}

Skal du publisere i pluginkatalogen, trenger du også en `[directory]`-tabell i `plugin.toml`. Lasteren ignorerer den. Katalogen lager den offentlige oppføringen fra tabellen og resten av arkivet. Opplysninger som sendes ved siden av arkivet, brukes ikke. Den fører deg opp som utvikler, med ID-en til GitHub-kontoen din, brukernavnet ditt og navnet på butikkprofilen din. Oppføringen beholder navnene den ble publisert med. Hvis du bytter navn, får bare senere utgivelser det nye, og et nytt brukernavn først når du har logget inn i butikken igjen.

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

- `summary` (obligatorisk) er et sammendrag på opptil 256 tegn.
- `category` (obligatorisk) må være én av `admin`, `chat`, `economy`, `gameplay`, `library`, `minigames`, `protection`, `utility`, `world` og `other`.
- `tags` kan inneholde opptil fem ulike tagger. Hver må ha 1 til 24 tegn fra `a` til `z`, `0` til `9` og `-`.
- `homepage`, `source` og `issues` er `https://`-lenker på opptil 256 byte. Bruk et domenenavn som `example.org`, eventuelt med en sti. Utelat port, brukernavn, spørringsparametere og fragment.
- `license` angir lisensen for utgaven som et SPDX-uttrykk på opptil 256 byte, for eksempel `MIT` eller `Apache-2.0 OR MIT`. Har du portert en mod, skal originalens lisens fortsatt stå i `license_or_permission`.
- `notes` beskriver endringene i utgaven med opptil 2 000 tegn, gjerne over flere linjer.
- `description_file` viser til en Markdown-fil i `assets/` i arkivet, for eksempel `assets/description.md`. Filen beskriver pluginen på katalogsiden. Bruk UTF-8 og opptil 20 000 tegn. De samme tegnreglene gjelder som for annen tekst, med unntak for tabulatorer og linjeskift. Katalogen sjekker filen ved opplasting og viser den ved siden av oppføringen. Den inngår ikke i den signerte oppføringen.
- `translations_file` er en valgfri JSON-fil i UTF-8 under `assets/`, for eksempel `assets/translations.json`. Studio kan eksportere den sammen med oppføringstabellen. Bruk språkkodene `en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de` eller `pl` som nøkler, for eksempel `{"nb":{"summary":"Lagre hjemmene dine"}}`. Hvert språk kan overstyre `name`, `summary` og Markdown-teksten i `description` hver for seg. Mangler et felt på et språk, vises standardteksten hvis den er på leserens språk. Ellers vises den engelske teksten fra `en`, eller standardteksten hvis `en` mangler. Har leseren en nettleser med innebygd oversetter, for eksempel Chrome eller Edge på en datamaskin, kan den oversette sammendrag, beskrivelser og utgivelsesnotater som ikke er på leserens språk. Din egen oversettelse kommer alltid først. Katalogen kontrollerer og gjennomgår oversettelsene sammen med pakken og leverer dem separat fra den signerte oppføringen.
- `commands` viser på katalogsiden hvordan du bruker kommandoene. Oppgi opptil 16 ulike eksempler på høyst 128 tegn hver. Begynn med `/` og kommandonavnet, for eksempel `/home set <name>`.
- `trailer` er en `https://`-lenke med sti til en side med en video av pluginen. De samme reglene gjelder som for `homepage`. Katalogsiden lenker til videoen uten å spille den av. Verken beskrivelsen, `commands` eller `trailer` inngår i den signerte oppføringen.
- `[[directory.compatibility]]` må ha minst én oppføring. Oppgi en Minecraft-versjon og protokoll som utgaven støtter, og Calcite-versjonen den kjører på. Angir `plugin.toml` verdier for `mc_version` eller `protocol`, må alle radene stemme med dem. Sett `players` til `no_client_install` eller bruk en `[directory.compatibility.players]`-tabell som oppgir hvilken mod spillerne må installere. Ta med `mod`, `mod_version`, `loader`, `loader_version` og eventuelt en `dependencies`-tabell med modnavn og versjoner. Katalogoppføringen legger de obligatoriske avhengighetene fra `[dependencies]` til på hver rad.

Hvis du har portert en mod, legger du til en `[directory.port]`-tabell med `upstream`, `project_page` (en `https://`-side med sti, ikke en direkte nedlasting av `.jar` eller `.zip`), `authors`, `maintainers` og `license_or_permission`. Oppgi `players` på hver rad.

Teksten i tabellen og `name` i manifestet kan ikke inneholde kontrolltegn, usynlige tegn eller tegn som endrer skriveretningen. Tabellen har ingen felt for utgiver, porteringsstatus, innsendingsmåte, merke eller medier. Katalogen bruker kontoen som laster opp utgaven som utgiver, og setter selv de øvrige verdiene.

## Lag og sjekk arkivet {#create-and-inspect-the-archive}

Legg filene i en ny mappe kalt `package/` i samme struktur som i arkivet. Kjør så Calcite med `--pack-plugin`. Kommandoen skriver `package.calcite` ved siden av mappen og avslutter. Hvis `mkdir` feiler, må du stoppe og velge en ny mappe.

```sh
mkdir package && mkdir package/native &&
cp plugin.toml package/ &&
cp libhello.so package/native/linux-x64.so &&
path/to/calcite --pack-plugin package &&
unzip -Z1 package.calcite
```

Listen skal inneholde nøyaktig disse to stiene, uten `package/` foran:

```text
plugin.toml
native/linux-x64.so
```

## Velg plattform {#choose-the-target}

Calcite ser etter nøyaktig den stien som passer til operativsystemet og prosessoren på serveren. Støtter pakken flere plattformer, kopierer du en egen utgave til hver aktuelle sti under `package/native/` før du pakker. Biblioteket blir ikke bygd for en annen plattform av at du endrer filnavnet.

| OS | x86-64 | ARM64 |
| --- | --- | --- |
| Linux | `native/linux-x64.so` | `native/linux-arm64.so` |
| Windows | `native/windows-x64.dll` | `native/windows-arm64.dll` |
| macOS | `native/macos-x64.dylib` | `native/macos-arm64.dylib` |

## Godkjent format og filnavn {#accepted-form-and-names}

`--pack-plugin` pakker `plugin.toml`, `plugin.wasm`, `pack.mcmeta` og mappene `native/`, `src/`, `data/` og `assets/`. Navn som begynner med `.`, for eksempel `.gitkeep`, `.DS_Store` og `.git/`, hoppes over. Pakkingen stopper hvis den finner en lenke eller en annen spesialfil som ikke hoppes over, hvis `native/` inneholder annet enn `.so`-, `.dll`- eller `.dylib`-filer direkte i mappen, eller hvis `plugin.toml` ikke er i UTF-8. La mappen være i fred til pakkingen er ferdig. Byttes en fil ut med en lenke underveis, kan filen som lenken peker på, bli med i pakken.

Calcite laster bare inn pakker der alle stier følger disse reglene:

- Hver del mellom `/` kan bare inneholde ASCII-bokstaver, sifre, `.`, `_` og `-` og kan ikke begynne eller slutte med `.`.
- Ingen del kan være et reservert enhetsnavn i Windows (`CON`, `PRN`, `AUX`, `NUL`, `COM0` til `COM9` eller `LPT0` til `LPT9`), med eller uten filendelse.
- Hver del kan være opptil 100 byte, og hele stien opptil 200 byte.
- To stier eller mapper kan ikke ha navn der bare store og små bokstaver skiller dem. En fil kan heller ikke ha samme navn som en mappe, uansett bruk av store og små bokstaver.

Pluginkatalogen godtar bare arkiver i formatet som `--pack-plugin` skriver. Arkiver fra andre zip-verktøy avvises selv om de inneholder de samme filene. I katalogen kan `version` i `plugin.toml` være opptil 128 byte. Grensene er 8 192 filer, 128 MiB (134 217 728 byte) både pakket og utpakket, og 16 KiB (16 384 byte) hver for `plugin.toml` og `pack.mcmeta`. Selve `--pack-plugin` kan pakke opptil 65 534 filer på inntil 128 MiB (134 217 728 byte) hver, med en `plugin.toml` og en `pack.mcmeta` på inntil 1 MiB (1 048 576 byte) hver. Totalgrensen er 512 MiB både pakket og utpakket. Verktøyet varsler for hver grense i katalogen som pakken overskrider.

## Installer og sjekk klareringen {#install-and-check-trust}

En plugin i butikken installeres med `/plugin install` ([Installere plugins](../guide/installing-plugins.md)). Vil du teste din egen pakke, stopper du serveren og kopierer bare `package.calcite` til `plugins/hello.calcite` i servermappen. La arkivet være pakket. Hold løse biblioteker, kildemapper og eldre pakker med samme ID utenfor `plugins/`, så serveren ikke finner samme plugin flere ganger.

Start serveren. En pakke som ikke står på listen, kjører som standard `plugin.wasm` hvis den finnes, ellers native-biblioteket. Med `require-trusted-plugins=true` må du legge manifest-ID-en i `trusted-plugins` for å tillate native-biblioteket eller velge WASM-utgaven med `wasm-plugins`. `trusted-source-plugins` gir bare tillatelse til å bygge lokalt fra kildekode med `--safe-only`. Se [calcite.properties](../guide/configuration.md#plugins).

Native-kode kjører uten sandbox og kan begynne å kjøre straks biblioteket åpnes. Som standard får en plugin rettighetene den ber om, bortsett fra `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate` og dem som står under `deny` i `plugins/capabilities.toml`. Med `require-trusted-plugins=true` gir `trusted-plugins` alle rettigheter pluginen ber om unntatt `session_op`, `action_audit`, `udp_listen`, `tcp_listen`, `mine_from_origin`, `mining_observer`, `visibility_control`, `reserved_loot`, `broadcast_filter`, `ore_settings`, `pause_hold`, `recovery_read`, `recovery_history`, `recovery_write`, `recovery_compensate`, `mine_as_player` og `protect_mining`. Klareringen gjelder ID-en, ikke en bestemt fil. Kontroller alle native-programfiler før installasjon, også når du erstatter en tidligere versjon.

## Ranger for spillere {#player-ranks}

Native plugins og WASM-plugins kan bruke `player_join` eller den globale `tick_start`. Endringer fra callbacks som lykkes, tas i bruk i rekkefølge før ticken kjører. Bruk handlet til spilleren fra hendelsen eller fra `server_players`. Pluginen som skrev sist, eier hver overstyring, og bare den pluginen kan fjerne den.

- Be om `virtual` for `player_set_prefix(player, "[Mod] ")`. Den pynter avsendernavnet i signert chat og navnet i tab-listen, og viser en egen etikett over navnet. Den endrer verken den signerte meldingen eller lagreglene. Send `""` for å fjerne den. `player_set_suffix(player, " *")` gjør det samme etter navnet, og står etter prefikset i teksten over hodet.
- Be om `world_write` for varige lag: `team_create("blue")`, `team_format("blue", 9, "[B] ", "!")`, `player_set_team(player, "blue")`. Dette erstatter lagmedlemskapet. Send `""` for å forlate laget. `team_remove("blue")` sletter laget. Farger er fra 0 til 15, eller -1 for å tilbakestille.
- Be om `session_op` for `player_set_op_level`. `player_admin` er ikke nok. Med `require-trusted-plugins=true` trenger en plugin som heter `ranks`, også `grant = ["session_op"]` under `[plugins.ranks]` i `plugins/capabilities.toml`. `player_set_op_level(player, 0)` tar bort operatørtilgangen. Nivå 1 til 4 gir ekte kommandomyndighet, også til kommandoer som kan gjøre varige endringer. Når du kaller `player_clear_op_level(player)`, eller når spilleren kobler fra eller pluginen lastes ut, hentes det gjeldende nivået tilbake fra `ops.json`. Selve overstyringen blir aldri lagret.

## Publiser via MCP {#publish-through-mcp}

[API for pluginbutikken](store-api.md) viser hvordan du kobler til en agent, publiserer fra GitHub Actions og leser butikken.

Logg inn i katalogen og opprett en utviklernøkkel. HTTP-klienter sender den som et bearer-token til `POST /mcp`. For stdio bygger du agenten med `calx build src/directory/agent.calx -o build/directory-agent`. Oppgi hele MCP-adressen, den absolutte stien til nøkkelfilen og den absolutte stien til en egen klarert mappe for pakker. Bruk HTTPS med mindre du kobler til via lokal loopback.

Opprett et privat utkast med `create_project`. Hent gjeldende revisjon med `get_project` før du redigerer eller laster opp. Bruk `upload_release` med et base64-kodet arkiv, eller `upload_file` med bare filnavnet til en `.calcite`-fil hvis du bruker stdio. Et arkiv som sendes via MCP, kan være på opptil 50 MiB (52 428 800 byte). Større arkiver laster du opp i Creator Studio. Utkastet reserverer ikke plugin-ID-en og endrer ikke den signerte oppføringen.

Bruk `update_project` til å endre navn, sammendrag, Markdown-beskrivelse, kategori, tagger, lenker og oversettelser (`en`, `zh`, `ja`, `es`, `pt`, `nb`, `sv`, `de`, `pl`). Til en utgave er godkjent, kan du også endre `kind` fra `plugin` til `port` eller tilbake. `delete_project` sletter utkastet ditt og trekker tilbake prosjektets innsendinger som er til vurdering. Når en utgave er godkjent, slettes bare utkastet. `withdraw_release` trekker tilbake én innsending til vurdering med `sha256`, og du kan sende inn det samme arkivet igjen. Oppføringen blir liggende som utkast hvis du ikke har et og ingen utgave er godkjent. I Creator Studio gjør du det samme med **Trekk tilbake** ved utgivelsen og, til en utgave er godkjent, **Fjern prosjektet**. `take_out_of_store` tar en publisert utgave ut av butikken med `sha256`, eller hele pluginen uten, sammen med innsendingene dine som er til vurdering. Uten `confirm` satt til `true` endres ingenting, og svaret sier hvilke versjoner som ville blitt tatt ut, hvilke plugins som trenger dem, og hvilken versjon butikken deretter tilbyr. I Creator Studio bruker du **Ta ut av butikken** ved utgivelsen eller øverst i prosjektet. Servere som har den, kan fortsette å bruke den. Du kan ikke angre det eller bruke versjonsnummeret på et annet arkiv, men du kan publisere en høyere versjon senere. Typen og kategorien til en utgave kommer fra arkivet, så når du har endret dem, sender du inn et arkiv med den nye `plugin.toml`. `list_releases`, `get_release` og `list_events` viser status og tilbakemeldinger fra gjennomgangen. Bare en butikkadministrator kan godkjenne eller publisere en utgave.

Etter at første utgave er godkjent, kan du bruke `list_media` for å se sjekksummer og status for mediefilene. Send inn et ikon (`icon`), et bilde til galleriet (`gallery`) eller en `trailer` med `upload_media`. Oppgi enten en offentlig `url` med HTTPS som peker direkte på filen uten omdirigering, eller en `base64`-streng. Galleribilder må ha `alt`-tekst. Mediefiler skal fortsatt gjennomgås, med mindre en butikkadministrator har verifisert kontoen din: utgaver og mediefiler fra en verifisert konto blir godkjent og publisert når de lastes opp. Pikselkunst sendt som PNG skaleres opp med hele tall, så den forblir skarp. Et nytt ikon eller en ny trailer erstatter den gamle etter godkjenning. For å erstatte et galleribilde laster du opp det nye bildet og fjerner det gamle med `delete_media`. Er galleriet fullt, fjerner du et bilde først. Bruk sjekksummene med `order_media` for å bestemme rekkefølgen og `focus_media` for å angi beskjæringen av banneret.
