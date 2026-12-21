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

## Vad den gör {#what-it-does}

- Efter en spelares hello ber Calcite proxyn om spelarens data på `velocity:player_info`, version 4, och kontrollerar signaturen med hemligheten.
- Spelaren får den adress, det UUID, namn och den skin som proxyn skickar. Loggen visar den adressen.
- Proxyn har kontrollerat kontot, så `online-mode` ignoreras och dess varning loggas inte.
- `login-throttle` ignoreras, eftersom alla spelare kommer från proxyns adress.

En klient som går direkt till servern, förbi proxyn, får beskedet `This server only lets players in through its Velocity proxy`. Data som är signerad med en annan hemlighet, eller som inte går att läsa, avvisas med en rad i loggen som säger vilket.

`velocity-forwarding=true` utan `velocity-secret` stoppar servern när den startar, med en rad som säger det.
