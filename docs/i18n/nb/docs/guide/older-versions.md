---
title: Slik lar du eldre Minecraft-versjoner koble til serveren din
description: La spillere på Minecraft 1.8 og nyere spille på samme server, med Refract på Calcite, eller ViaVersion, ViaBackwards og ViaRewind på Paper, Velocity og Fabric.
---

# Slik lar du eldre Minecraft-versjoner koble til serveren din

En Minecraft-server slipper bare inn spillere på sin egen versjon. En plugin som oversetter mellom versjoner, slipper inn de andre, og spillerne trenger ikke å installere noe:

| Server | Hva du installerer | Hvem som kan koble til |
| --- | --- | --- |
| [Calcite](#calcite) | Refract | 1.8 til 26.4.1 |
| [Paper og Velocity](#paper-and-velocity) | ViaVersion og ViaBackwards, og ViaRewind for de eldste | 1.7 og nyere |
| [Fabric](#fabric) | ViaFabric, ViaBackwards og ViaRewind | 1.7 og nyere |

## Calcite {#calcite}

[Refract](https://calcitemc.com/nb/plugins/refract) kjører på Linux og på Windows x64. Den har ingen versjon for macOS.

1. Skriv dette i konsollen:

   ```text
   plugin install refract
   ```

2. Skriv `restart`. I loggen står det `Lastet inn pluginen refract`.

Spillerne kobler til med den samme adressen som alltid. Det trengs ingen proxy eller ekstra port.

### Chat for 1.19.2 og eldre {#chat-for-1192-and-older}

Med `online-mode=true` kan spillere på 1.19.2 og eldre koble til og spille, men ikke chatte, fordi spillet deres ikke kan signere meldinger slik 26.4 krever. For å la dem chatte setter du dette i `calcite.properties` og starter på nytt:

```properties
unsigned-chat-for-older-versions=true
```

Alle andre signerer fortsatt meldingene sine. Meldingene fra spillerne på eldre versjoner er usignerte, så de kan ikke rapporteres til Mojang eller skjules under «Samspill» i spillet. Hvem som helst kan koble til med en eldre versjon, så med dette på er det opp til hver spiller om de vil signere. Du finner mer under [Usignert chat](configuration.md#unsigned-chat).

### Hva spillere på eldre versjoner ser {#what-players-on-older-versions-see}

Det et spill ikke kjenner til, vises som det nærmeste det har. Refract tilbyr spillerne en liten resource pack, én gang, som får nyere blokker, items og lyder til å se ut og høres ut som de skal. De som sier nei, kan fortsatt spille.

| Versjon | Med pakken |
| --- | --- |
| 1.17 til 26.3 | Nesten alt ser ut som det skal |
| 1.9 til 1.16.5 | De fleste blokker og items ser ut som de skal. Spillerne ser 256 av de 384 blokkene verdenen er i høyden |
| 1.8 | De fleste nyere blokker, items og mobs ser ut som noe eldre, og det finnes ingen offhand. Spillerne slår på pakken selv |

Siden til Refract viser [alle versjonene](https://github.com/TrygveDev/refract#compatibility), og hvor mye av 26.4.1 hver av dem viser.

### Greit å vite {#good-to-know}

- Mange spillere på eldre versjoner koster tick-tid. I Refracts egen test på en liten maskin gikk det med 10 til 11 ms av hver tick med 20 spillere på ulike versjoner, og 53 ms med 50. En tick har 50 ms.
- Armbrøster lades for fort på 1.8 til 1.13.2, og det har noe å si for PvP.
- På Linux holder spillere på eldre versjoner seg tilkoblet gjennom en `restart`. På Windows må alle koble til på nytt.

## Paper og Velocity {#paper-and-velocity}

| Plugin | Slipper inn |
| --- | --- |
| [ViaVersion](https://hangar.papermc.io/ViaVersion/ViaVersion) | Versjoner som er nyere enn serveren din |
| [ViaBackwards](https://hangar.papermc.io/ViaVersion/ViaBackwards) | Versjoner som er eldre enn serveren din. Trenger ViaVersion |
| [ViaRewind](https://hangar.papermc.io/ViaVersion/ViaRewind) | 1.7 og 1.8. Trenger begge de andre |

1. Last ned dem du trenger. 27. desember 2026 var de for 26.4.1 betaversjoner. Prosjektet anbefaler den nyeste betaversjonen, og samme type versjon for alle tre.
2. Legg dem i `plugins` og start serveren på nytt.

Med ViaBackwards kan spillere på versjoner før 1.17 ikke se eller bruke blokker under y 0 eller over y 255.

## Fabric {#fabric}

Legg [ViaFabric](https://modrinth.com/mod/viafabric), [ViaBackwards](https://modrinth.com/mod/viabackwards) og, for 1.7 og 1.8, [ViaRewind](https://modrinth.com/mod/viarewind) i `mods`-mappen på serveren, sammen med [Fabric API](https://modrinth.com/mod/fabric-api). 27. desember 2026 var ViaFabric for 26.4.1 en alfaversjon.

Dette hjelper bare hvis de andre modsene dine ikke legger til blokker eller items. Gjør de det, trenger spillerne de modsene, og Minecraft-versjonen de er laget for.
