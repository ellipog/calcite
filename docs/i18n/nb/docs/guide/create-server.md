---
title: Slik kjører du en Create-server med plugins
description: Kjør Create og plugins på samme Minecraft-server, med Create Onward på Calcite for 26.4.1, eller med Arclight eller NeoForge for 1.21.1.
---

# Slik kjører du en Create-server med plugins

Create er en mod for NeoForge, og plugins for Paper, Spigot og Bukkit lastes ikke der. Det er tre måter å få begge deler på:

| Måte | Minecraft | Plugins | Hva spillerne installerer |
| --- | --- | --- | --- |
| [Calcite med Create Onward](#calcite-with-create-onward) | 26.4.1 | Calcites egne | Fabric og Create Onward |
| [Arclight med Create](#arclight-with-create) | 1.21.1 | Bukkit og Spigot | NeoForge og Create |
| [NeoForge med Create, og mods i stedet for plugins](#mods-in-place-of-plugins) | 1.21.1 | Ingen | NeoForge og Create |

Har du allerede en verden med Create, eller vil du ha tillegg til Create, bør du bli på NeoForge. Tilleggene er mods, så de lastes ikke på Calcite.

## Calcite med Create Onward {#calcite-with-create-onward}

[Create Onward](https://calcitemc.com/nb/plugins/create) er en uoffisiell portert versjon av Create 6.0.9. På Calcite er den en plugin og kjører ved siden av de andre. Den har de roterende maskinene, beltene, væskene, de bevegelige maskinene, togene, pakkene, schematics og redstone fra Create. Create-teamet verken lager eller støtter den, så meld fra om problemer [til Create Onward](https://github.com/ellipog/create-onward-calcite/issues).

### Sett opp serveren {#set-up-the-server}

1. [Installer Calcite](start.md) på Linux, Windows eller en Mac med Apple silicon, og start den.
2. Skriv dette i konsollen:

   ```text
   plugin install create
   ```

3. Installer de andre pluginene du vil ha. `plugin browse` viser hva som finnes i [plugin-butikken](https://calcitemc.com/nb/plugins):

   ```text
   plugin install calcentials
   ```

4. Skriv `restart`, og så `plugin list` for å se at de kjører.

### Hva spillerne installerer {#what-players-install}

1. [Fabric Loader](https://fabricmc.net/use/) for Minecraft 26.4.1.
2. Modden: Last ned `create-onward-26.4.1-6.0.9-3.jar` fra [den nyeste utgivelsen](https://github.com/ellipog/create-onward/releases/latest) og legg den i `mods`-mappen. Den trenger ikke Fabric API.
3. Start spillet. Første gang laster den ned teksturene, modellene og lydene til Create fra GitHub, rundt 35 MB, fordi de ikke kan deles i mod-filen.

Spillere uten modden kommer ikke inn. De får vite hvilken mod de trenger.

### Plugins som passer til {#plugins-to-go-with-it}

Disse tre ble lastet sammen med Create Onward 1.0.1 på Calcite 1.0.0:

| Plugin | Hva den gir deg | Installer den med |
| --- | --- | --- |
| [Calcentials](https://calcitemc.com/nb/plugins/calcentials) | Hjem, warps, spawn, teleportforespørsler, kits og økonomi | `plugin install calcentials` |
| [CalEdit](https://calcitemc.com/nb/plugins/caledit) | Det viktigste fra WorldEdit: wand, set, replace, copy, paste, undo og schematics | `plugin install caledit` |
| [Universal Graves](https://calcitemc.com/nb/plugins/universal_graves) | En grav som tar vare på items og XP når du dør | `plugin install universal_graves` |

Plugins laget for Paper, Spigot eller Bukkit lastes ikke på Calcite.

### Greit å vite {#good-to-know}

- Innstillingene ligger i `plugins/create/config.toml`. De er de samme som modden har i `config/create/server.json`.
- Ikke åpne en verden laget med Create for NeoForge. Det som ligger i maskinene, kan gå tapt.
- I en verden du allerede har, finnes sinkmalm bare i chunker som er laget etter at du installerte Create Onward.
- Maskinene rører ikke steder som en annen plugin beskytter, for eksempel et område noen har claimet.
- Med `restart` holder spillerne seg tilkoblet på Linux og macOS, og de blir sittende hvis de er på et tog. Se [Slik starter du en Minecraft-server på nytt uten å kicke spillerne](restart-without-kicking.md).
- Ta sikkerhetskopi av verdenen før du fjerner pluginen. Uten pluginen er blokkene og itemene fra Create borte.

## Arclight med Create {#arclight-with-create}

[Arclight](https://github.com/IzzelAliz/Arclight) er et separat prosjekt som gir NeoForge-, Forge- og Fabric-servere støtte for Bukkit-plugins. Den nyeste stabile utgaven for Minecraft 1.21.1 er 1.0.1, og [Create](https://modrinth.com/mod/create) har en versjon for 1.21.1 på NeoForge.

1. Last ned NeoForge-filen for 1.21.1 fra [utgivelsene til Arclight](https://github.com/IzzelAliz/Arclight/releases) og start den én gang.
2. Legg Create i `mods` og pluginene i `plugins`, og start serveren på nytt.

Vi har ikke prøvd Create på den. Prøv pluginene på en kopi av verdenen først, siden plugins ikke er laget med tanke på blokkene fra Create.

## Mods i stedet for plugins {#mods-in-place-of-plugins}

Mange plugins har en mod som gjør samme jobb. Disse har en versjon for NeoForge 1.21.1, og spillerne trenger ikke å installere dem:

| Til | Mod |
| --- | --- |
| Tillatelser | [LuckPerms](https://modrinth.com/plugin/luckperms) |
| Redigering av verdenen | [WorldEdit](https://modrinth.com/plugin/worldedit) |
| Beskyttelse av landområder | [Open Parties and Claims](https://modrinth.com/mod/open-parties-and-claims) |

For Minecraft 26.4.1 på Fabric har Create Onward også en fil til serveren, `create-onward-26.4.1-6.0.9-3-server.jar`, i [den nyeste utgivelsen](https://github.com/ellipog/create-onward/releases/latest).
