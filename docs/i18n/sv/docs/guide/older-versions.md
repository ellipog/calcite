---
title: Så låter du äldre Minecraft-versioner ansluta till din server
description: Låt spelare på Minecraft 1.8 och nyare spela på samma server, med Refract på Calcite, eller ViaVersion, ViaBackwards och ViaRewind på Paper, Velocity och Fabric.
---

# Så låter du äldre Minecraft-versioner ansluta till din server

En Minecraft-server släpper bara in spelare på sin egen version. En plugin som översätter mellan versioner släpper in de andra, och spelarna behöver inte installera något:

| Server | Vad du installerar | Vilka som kan ansluta |
| --- | --- | --- |
| [Calcite](#calcite) | Refract | 1.8 till 26.4.1 |
| [Paper och Velocity](#paper-and-velocity) | ViaVersion och ViaBackwards, och ViaRewind för de äldsta | 1.7 och nyare |
| [Fabric](#fabric) | ViaFabric, ViaBackwards och ViaRewind | 1.7 och nyare |

## Calcite {#calcite}

[Refract](https://calcitemc.com/sv/plugins/refract) körs på Linux och på Windows x64. Den har ingen version för macOS.

1. Skriv det här i konsolen:

   ```text
   plugin install refract
   ```

2. Skriv `restart`. I loggen står det `Läste in pluginen refract`.

Spelarna ansluter med samma adress som alltid. Det behövs ingen proxy eller extra port.

### Chatt för 1.19.2 och äldre {#chat-for-1192-and-older}

Med `online-mode=true` kan spelare på 1.19.2 och äldre ansluta och spela, men inte chatta, eftersom deras spel inte kan signera meddelanden så som 26.4 kräver. För att låta dem chatta ställer du in det här i `calcite.properties` och startar om:

```properties
unsigned-chat-for-older-versions=true
```

Alla andra signerar fortfarande sina meddelanden. Meddelandena från spelarna på äldre versioner är osignerade, så de kan inte anmälas till Mojang eller döljas under ”Sociala interaktioner” i spelet. Vem som helst kan ansluta med en äldre version, så med det här på väljer varje spelare själv om meddelandena ska signeras. Läs mer under [Osignerad chatt](configuration.md#unsigned-chat).

### Vad spelare på äldre versioner ser {#what-players-on-older-versions-see}

Det som ett spel inte känner till visas som det närmaste det har. Refract erbjuder spelarna ett litet resurspaket, en gång, som får nyare block, föremål och ljud att se ut och låta som de ska. De som säger nej kan ändå spela.

| Version | Med paketet |
| --- | --- |
| 1.17 till 26.3 | Nästan allt ser ut som det ska |
| 1.9 till 1.16.5 | De flesta block och föremål ser ut som de ska. Spelarna ser 256 av de 384 block som världen är på höjden |
| 1.8 | De flesta nyare block, föremål och mobbar ser ut som en äldre sort, och det finns ingen offhand. Spelarna slår på paketet själva |

Refracts sida visar [alla versioner](https://github.com/TrygveDev/refract#compatibility), och hur mycket av 26.4.1 var och en visar.

### Bra att veta {#good-to-know}

- Många spelare på äldre versioner kostar ticktid. I Refracts eget test på en liten maskin gick det åt 10 till 11 ms av varje tick med 20 spelare på olika versioner, och 53 ms med 50. En tick har 50 ms.
- Armborst laddas för snabbt på 1.8 till 1.13.2, vilket spelar roll för PvP.
- På Linux förblir spelare på äldre versioner anslutna genom en `restart`. På Windows måste alla ansluta igen.

## Paper och Velocity {#paper-and-velocity}

| Plugin | Släpper in |
| --- | --- |
| [ViaVersion](https://hangar.papermc.io/ViaVersion/ViaVersion) | Versioner som är nyare än din server |
| [ViaBackwards](https://hangar.papermc.io/ViaVersion/ViaBackwards) | Versioner som är äldre än din server. Behöver ViaVersion |
| [ViaRewind](https://hangar.papermc.io/ViaVersion/ViaRewind) | 1.7 och 1.8. Behöver båda de andra |

1. Ladda ner dem du behöver. Den 27 december 2026 var de för 26.4.1 betaversioner. Projektet rekommenderar den nyaste betaversionen, och samma typ av version för alla tre.
2. Lägg dem i `plugins` och starta om servern.

Med ViaBackwards kan spelare på versioner före 1.17 inte se eller använda block under y 0 eller över y 255.

## Fabric {#fabric}

Lägg [ViaFabric](https://modrinth.com/mod/viafabric), [ViaBackwards](https://modrinth.com/mod/viabackwards) och, för 1.7 och 1.8, [ViaRewind](https://modrinth.com/mod/viarewind) i serverns mapp `mods`, tillsammans med [Fabric API](https://modrinth.com/mod/fabric-api). Den 27 december 2026 var ViaFabric för 26.4.1 en alfaversion.

Det här hjälper bara om dina andra moddar inte lägger till block eller föremål. Gör de det behöver spelarna de moddarna, och den Minecraft-version som de är gjorda för.
