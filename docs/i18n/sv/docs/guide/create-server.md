---
title: Så kör du en Create-server med pluginer
description: Kör Create och pluginer på samma Minecraft-server, med Create Onward på Calcite för 26.4.1, eller med Arclight eller NeoForge för 1.21.1.
---

# Så kör du en Create-server med pluginer

Create är en modd för NeoForge, och pluginer för Paper, Spigot och Bukkit läses inte in där. Det finns tre sätt att få båda delarna:

| Sätt | Minecraft | Pluginer | Vad spelarna installerar |
| --- | --- | --- | --- |
| [Calcite med Create Onward](#calcite-with-create-onward) | 26.4.1 | Calcites egna | Fabric och Create Onward |
| [Arclight med Create](#arclight-with-create) | 1.21.1 | Bukkit och Spigot | NeoForge och Create |
| [NeoForge med Create, och moddar i stället för pluginer](#mods-in-place-of-plugins) | 1.21.1 | Inga | NeoForge och Create |

Har du redan en värld med Create, eller vill du ha tillägg till Create, bör du stanna på NeoForge. Tilläggen är moddar, så de läses inte in på Calcite.

## Calcite med Create Onward {#calcite-with-create-onward}

[Create Onward](https://calcitemc.com/sv/plugins/create) är en inofficiell porterad version av Create 6.0.9. På Calcite är den en plugin och körs bredvid de andra. Den har de roterande maskinerna, rullbanden, vätskorna, de rörliga maskinerna, tågen, paketen, schematics och redstone från Create. Create-teamet varken gör eller stöder den, så rapportera problem [till Create Onward](https://github.com/ellipog/create-onward-calcite/issues).

### Sätt upp servern {#set-up-the-server}

1. [Installera Calcite](start.md) på Linux, Windows eller en Mac med Apple silicon, och starta den.
2. Skriv det här i konsolen:

   ```text
   plugin install create
   ```

3. Installera de andra pluginerna du vill ha. `plugin browse` visar vad som finns i [pluginbutiken](https://calcitemc.com/sv/plugins):

   ```text
   plugin install calcentials
   ```

4. Skriv `restart`, och sedan `plugin list` för att se att de körs.

### Vad spelarna installerar {#what-players-install}

1. [Fabric Loader](https://fabricmc.net/use/) för Minecraft 26.4.1.
2. Modden: Ladda ner `create-onward-26.4.1-6.0.9-3.jar` från [den senaste utgåvan](https://github.com/ellipog/create-onward/releases/latest) och lägg den i mappen `mods`. Den behöver inte Fabric API.
3. Starta spelet. Första gången laddar den ner texturerna, modellerna och ljuden till Create från GitHub, ungefär 35 MB, eftersom de inte får delas i moddens fil.

Spelare utan modden kommer inte in. De får veta vilken modd de behöver.

### Pluginer som passar till {#plugins-to-go-with-it}

De här tre lästes in tillsammans med Create Onward 1.0.1 på Calcite 1.0.0:

| Plugin | Vad den ger dig | Installera den med |
| --- | --- | --- |
| [Calcentials](https://calcitemc.com/sv/plugins/calcentials) | Hem, warps, spawn, teleportförfrågningar, kits och en ekonomi | `plugin install calcentials` |
| [CalEdit](https://calcitemc.com/sv/plugins/caledit) | Det viktigaste från WorldEdit: wand, set, replace, copy, paste, undo och schematics | `plugin install caledit` |
| [Universal Graves](https://calcitemc.com/sv/plugins/universal_graves) | En grav som sparar dina föremål och din XP när du dör | `plugin install universal_graves` |

Pluginer gjorda för Paper, Spigot eller Bukkit läses inte in på Calcite.

### Bra att veta {#good-to-know}

- Inställningarna finns i `plugins/create/config.toml`. De är samma som modden har i `config/create/server.json`.
- Öppna inte en värld som är gjord med Create för NeoForge. Det som ligger i maskinerna kan gå förlorat.
- I en värld du redan har finns zinkmalm bara i chunkar som skapats efter att du installerade Create Onward.
- Maskinerna rör inte platser som en annan plugin skyddar, till exempel ett område som någon har claimat.
- Med `restart` förblir spelarna anslutna på Linux och macOS, och de sitter kvar om de är på ett tåg. Se [Så startar du om en Minecraft-server utan att sparka ut spelarna](restart-without-kicking.md).
- Säkerhetskopiera världen innan du tar bort pluginen. Blocken och föremålen från Create är borta utan pluginen.

## Arclight med Create {#arclight-with-create}

[Arclight](https://github.com/IzzelAliz/Arclight) är ett fristående projekt som ger NeoForge-, Forge- och Fabric-servrar stöd för Bukkit-pluginer. Den senaste stabila versionen för Minecraft 1.21.1 är 1.0.1, och [Create](https://modrinth.com/mod/create) har en version för 1.21.1 på NeoForge.

1. Ladda ner NeoForge-filen för 1.21.1 från [Arclights utgåvor](https://github.com/IzzelAliz/Arclight/releases) och starta den en gång.
2. Lägg Create i `mods` och pluginerna i `plugins`, och starta sedan om servern.

Vi har inte provat Create på den. Prova pluginerna på en kopia av världen först, eftersom pluginer inte är gjorda med blocken från Create i åtanke.

## Moddar i stället för pluginer {#mods-in-place-of-plugins}

Många pluginer har en modd som gör samma jobb. De här har en version för NeoForge 1.21.1, och spelarna behöver inte installera dem:

| För | Modd |
| --- | --- |
| Behörigheter | [LuckPerms](https://modrinth.com/plugin/luckperms) |
| Redigering av världen | [WorldEdit](https://modrinth.com/plugin/worldedit) |
| Skydd av markområden | [Open Parties and Claims](https://modrinth.com/mod/open-parties-and-claims) |

För Minecraft 26.4.1 på Fabric har Create Onward också en fil för servern, `create-onward-26.4.1-6.0.9-3-server.jar`, i [den senaste utgåvan](https://github.com/ellipog/create-onward/releases/latest).
