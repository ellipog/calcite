---
title: Slik bruker du Distant Horizons på en server
description: Vis terreng langt unna for spillere med Distant Horizons eller Voxy, med Ridgeline på Calcite, en plugin på Paper, eller selve modden på Fabric og NeoForge.
---

# Slik bruker du Distant Horizons på en server

Distant Horizons virker på alle servere, men alene viser modden bare steder spilleren allerede har vært. Med hjelp fra serveren viser den også terreng spilleren ikke har besøkt:

| Server | Hva du installerer på den | Minecraft |
| --- | --- | --- |
| [Calcite](#calcite) | Ridgeline | 26.4.1 |
| [Fabric og NeoForge](#fabric-and-neoforge) | Selve Distant Horizons | Alle versjoner den er laget for, også 26.4.1 |
| [Paper](#paper) | Distant Horizons Support | Til og med 26.2 per 27. desember 2026 |

Spillere uten modden kan koble til alle tre.

## Calcite {#calcite}

[Ridgeline](https://calcitemc.com/nb/plugins/ridgeline) sender terreng til Distant Horizons 3.4.1 og 3.5.0, og til [Voxy](#voxy).

1. Skriv dette i konsollen:

   ```text
   plugin install ridgeline
   ```

2. Skriv `restart`. I loggen står det `Lastet inn pluginen ridgeline`.
3. Hvis du [skjuler malm for x-ray](stop-xray.md), setter du `anti_xray = 1` i `plugins/ridgeline/config.toml` før spillerne kobler til, og skriver `restart` igjen. Ridgeline sender terrenget som det er, så `hide-ores` dekker det ikke.

### Hva spillerne gjør {#what-players-do}

1. Installer [Distant Horizons](https://modrinth.com/mod/distanthorizons) for Minecraft 26.4.1, på Fabric eller NeoForge.
2. Slå på distant generation i innstillingene til modden.
3. Koble til. Terrenget fylles inn fra midten.

### Innstillinger {#settings}

De ligger i `plugins/ridgeline/config.toml`. Start serveren på nytt etter at du har endret dem.

| Navn | Standard | Hva den gjør |
| --- | --- | --- |
| `radius` | 64 | Hvor langt ut det sendes, i chunker, opptil 512. 64 chunker er 1 024 blokker |
| `generation` | 1 | Lager terreng ingen har besøkt. Med `0` sendes bare terreng som allerede er lastet eller mellomlagret |
| `generation_radius` | 0 | Lager nytt terreng bare innenfor så mange chunker fra midtpunktet. `0` er overalt |
| `anti_xray` | 0 | Med `1` sendes bare toppen av bakken, uten huler og nedgravd malm |
| `requests_per_second` | 2 | Seksjoner på 4 × 4 chunker for hver spiller i sekundet |
| `slices_per_tick` | 24 | Hvor mye terreng Ridgeline leser i løpet av en tick |

**Verdenen vokser på disken** når det lages terreng for spillere som ser langt. Vil du begrense det, [forhåndsgenererer](../pregen.md) du et område og setter deretter `generation_radius` til radiusen i chunker. En chunk er 16 blokker.

### Last inn terrenget raskere {#load-it-faster}

Distant Horizons tar imot 500 KB i sekundet fra en server som standard. Spillerne kan øke `playerBandwidthLimit` i innstillingene til modden. På serveren øker du `requests_per_second` og `slices_per_tick` samtidig. Hvis `mspt` viser trege tick, setter du dem ned igjen.

### Voxy {#voxy}

Spillerne trenger [Voxy](https://modrinth.com/mod/voxy) og [LOD Server Support](https://modrinth.com/mod/lod-server-support) 0.25.0 eller nyere. 27. desember 2026 fantes det bare utgivelser av Voxy til og med Minecraft 26.3, så på 26.4.1 trengs det en utviklingsversjon.

## Fabric og NeoForge {#fabric-and-neoforge}

1. Legg [Distant Horizons](https://modrinth.com/mod/distanthorizons) i `mods`-mappen på serveren, i samme versjon som spillerne har.
2. La distant generation stå på i serverens innstillinger for Distant Horizons. Uten det sender serveren ingenting.
3. Spillerne installerer også modden og slår på distant generation.

## Paper {#paper}

1. Legg [Distant Horizons Support](https://modrinth.com/plugin/distant-horizons-support) i `plugins`-mappen og start serveren på nytt.
2. Hvis verdenene dine ikke heter `world`, `world_nether` og `world_the_end`, legger du til navnene deres i innstillingene til pluginen.
3. Skriv `dhs pregen` for å lage terrenget langt unna på forhånd.

Sett `generate_new_chunks: false` hvis verdenen ikke skal vokse.
