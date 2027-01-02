---
title: Bakom en proxy
description: Köra Calcite bakom en Velocity-proxy med modern vidarebefordran.
---

# Bakom en proxy

Calcite tar emot spelare från en [Velocity](https://papermc.io/software/velocity)-proxy med dess moderna vidarebefordran (modern forwarding), precis som Paper. Proxyn kontrollerar varje spelares konto och skickar vidare vem spelaren är, signerat med en hemlighet som båda sidor delar.

## Ställ in den {#set-it-up}

I Velocitys `velocity.toml`:

```toml
player-info-forwarding-mode = "modern"
```

I Calcites `calcite.properties`, med texten i Velocitys `forwarding.secret`:

```properties
velocity-forwarding=true
velocity-secret=the text of forwarding.secret
```

Lägg sedan till servern under Velocitys `[servers]` som vilken annan server som helst. Håll Calcites port stängd för alla utom proxyn: med vidarebefordran på släpper den bara in spelare genom den.

Spelarna kan inte ladda ner pluginernas resurspaket genom proxyn. Om någon av dina pluginer har ett sätter du `plugin-resource-pack-url` till en adress som spelarna når. Se [Resurspaket för pluginer](configuration.md#plugin-resource-packs).

Detsamma gäller pluginernas webbsidor. Sätt `plugin-web-url` till en adress som webbläsare når. Se [Webbsidor från pluginer](configuration.md#plugin-web-pages).

## Vad den gör {#what-it-does}

- Efter en spelares hello ber Calcite proxyn om spelarens data på `velocity:player_info`, version 4, och kontrollerar signaturen med hemligheten.
- Spelaren får den adress, det UUID, namn och den skin som proxyn skickar. Loggen visar den adressen.
- Proxyn har kontrollerat kontot, så `online-mode` ignoreras och dess varning loggas inte.
- `login-throttle` och `pending-connections-per-address` ignoreras, eftersom alla spelare kommer från proxyns adress.
- Velocity kopplar från en spelare som inte har sagt något på 30 sekunder, vad `resource-pack-load-seconds` än är. Om spelare på 1.12.2 och äldre kastas ut medan de läser in ett resurspaket höjer du även `read-timeout` i `velocity.toml`.

En klient som går direkt till servern, förbi proxyn, får beskedet `This server only lets players in through its Velocity proxy`. Data som är signerad med en annan hemlighet, eller som inte går att läsa, avvisas med en rad i loggen som säger vilket.

`velocity-forwarding=true` utan `velocity-secret` stoppar servern när den startar, med en rad som säger det.

## Äldre versioner {#older-versions}

Ett plugin som översätter protokollet kan släppa in spelare med äldre versioner av spelet. Bakom Velocity behöver de samma bevis som alla andra: Calcite frågar själv proxyn om spelarens data och kontrollerar signaturen med hemligheten. Pluginet ändrar bara paketens form.

Det kräver Minecraft 1.13 eller senare, precis som Velocitys moderna vidarebefordran. Äldre spel har inget paket att fråga med. Deras spelare får beskedet `This server only lets players in through its Velocity proxy, and that needs Minecraft 1.13 or newer`, och loggen får en rad. Velocitys lägen `legacy` och `bungeeguard` fungerar med de spelen, men Calcite godtar dem inte: `legacy` har inget bevis alls, och `bungeeguard` skickar bara med en token, som inte signerar det proxyn säger om spelaren.
