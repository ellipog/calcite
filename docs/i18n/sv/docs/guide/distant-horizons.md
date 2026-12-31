---
title: Så använder du Distant Horizons på en server
description: Skicka avlägsen terräng till spelare med Distant Horizons eller Voxy, med Ridgeline på Calcite, en plugin på Paper, eller själva modden på Fabric och NeoForge.
---

# Så använder du Distant Horizons på en server

Distant Horizons fungerar på alla servrar, men på egen hand visar modden bara platser där spelaren redan har varit. Med hjälp från servern visar den också terräng som spelaren inte har besökt:

| Server | Vad du installerar på den | Minecraft |
| --- | --- | --- |
| [Calcite](#calcite) | Ridgeline | 26.4.1 |
| [Fabric och NeoForge](#fabric-and-neoforge) | Själva Distant Horizons | Alla versioner den är gjord för, även 26.4.1 |
| [Paper](#paper) | Distant Horizons Support | Till och med 26.2 den 27 december 2026 |

Spelare utan modden kan ansluta till alla tre.

## Calcite {#calcite}

[Ridgeline](https://calcitemc.com/sv/plugins/ridgeline) skickar terräng till Distant Horizons 3.4.1 och 3.5.0, och till [Voxy](#voxy).

1. Skriv det här i konsolen:

   ```text
   plugin install ridgeline
   ```

2. Skriv `restart`. I loggen står det `Läste in pluginen ridgeline`.
3. Om du [döljer malm för x-ray](stop-xray.md) ställer du in `anti_xray = 1` i `plugins/ridgeline/config.toml` innan spelarna ansluter, och skriver `restart` igen. Ridgeline skickar terrängen som den är, så `hide-ores` täcker den inte.

### Vad spelarna gör {#what-players-do}

1. Installera [Distant Horizons](https://modrinth.com/mod/distanthorizons) för Minecraft 26.4.1, på Fabric eller NeoForge.
2. Slå på distant generation i moddens inställningar.
3. Anslut. Terrängen fylls i från mitten.

### Inställningar {#settings}

De finns i `plugins/ridgeline/config.toml`. Starta om servern när du har ändrat dem.

| Namn | Standard | Vad den gör |
| --- | --- | --- |
| `radius` | 64 | Hur långt ut det skickas, i chunkar, upp till 512. 64 chunkar är 1 024 block |
| `generation` | 1 | Skapar terräng som ingen har besökt. Med `0` skickas bara terräng som redan är inläst eller cachad |
| `generation_radius` | 0 | Skapar ny terräng bara inom så här många chunkar från mittpunkten. `0` är överallt |
| `anti_xray` | 0 | Med `1` skickas bara markens översta del, utan grottor och nedgrävd malm |
| `requests_per_second` | 2 | Sektioner på 4 × 4 chunkar för varje spelare och sekund |
| `slices_per_tick` | 24 | Hur mycket terräng Ridgeline läser under en tick |

**Världen växer på disken** när terräng skapas för spelare som ser långt. Vill du begränsa det [förgenererar](../pregen.md) du ett område och ställer sedan in `generation_radius` på dess radie i chunkar. En chunk är 16 block.

### Ladda terrängen snabbare {#load-it-faster}

Distant Horizons tar emot 500 KB per sekund från en server som standard. Spelarna kan höja `playerBandwidthLimit` i moddens inställningar. På servern höjer du `requests_per_second` och `slices_per_tick` samtidigt. Om `mspt` visar långsamma tickar sänker du dem igen.

### Voxy {#voxy}

Spelarna behöver [Voxy](https://modrinth.com/mod/voxy) och [LOD Server Support](https://modrinth.com/mod/lod-server-support) 0.25.0 eller nyare. Den 27 december 2026 fanns Voxys utgåvor bara till och med Minecraft 26.3, så på 26.4.1 krävs en utvecklingsversion.

## Fabric och NeoForge {#fabric-and-neoforge}

1. Lägg [Distant Horizons](https://modrinth.com/mod/distanthorizons) i serverns mapp `mods`, i samma version som spelarna har.
2. Låt distant generation vara på i serverns inställningar för Distant Horizons. Utan det skickar servern ingenting.
3. Spelarna installerar också modden och slår på distant generation.

## Paper {#paper}

1. Lägg [Distant Horizons Support](https://modrinth.com/plugin/distant-horizons-support) i mappen `plugins` och starta om servern.
2. Om dina världar inte heter `world`, `world_nether` och `world_the_end` lägger du till deras namn i pluginens inställningar.
3. Skriv `dhs pregen` för att skapa den avlägsna terrängen i förväg.

Ställ in `generate_new_chunks: false` om världen inte ska växa.
