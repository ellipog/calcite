---
title: Bak en proxy
description: Kjør Calcite bak en Velocity-proxy med moderne videresending.
---

# Bak en proxy

Calcite tar imot spillere fra en [Velocity](https://papermc.io/software/velocity)-proxy med moderne videresending (modern forwarding), slik Paper gjør. Proxyen sjekker kontoen til hver spiller og sender videre hvem spilleren er, signert med en hemmelighet som begge sider deler.

## Sett det opp {#set-it-up}

I `velocity.toml` for Velocity:

```toml
player-info-forwarding-mode = "modern"
```

I `calcite.properties` for Calcite, med teksten fra `forwarding.secret` i Velocity:

```properties
velocity-forwarding=true
velocity-secret=the text of forwarding.secret
```

Legg så til serveren under `[servers]` i Velocity, som alle andre servere. Hold porten til Calcite stengt for alle unntatt proxyen. Med videresending slått på slipper Calcite bare inn spillere gjennom proxyen.

## Hva det gjør {#what-it-does}

- Etter hello-pakken fra spilleren ber Calcite proxyen om spillerdataene på `velocity:player_info`, versjon 4, og sjekker signaturen med hemmeligheten.
- Spilleren får adressen, UUID-en, navnet og skinnet som proxyen sender. Loggen viser den adressen.
- Proxyen har allerede sjekket kontoen, så `online-mode` blir ignorert, og advarselen om den logges ikke.
- `login-throttle` blir ignorert, siden alle spillere kommer fra adressen til proxyen.

En klient som kobler rett til serveren, forbi proxyen, får beskjeden `Denne serveren slipper bare inn spillere gjennom Velocity-proxyen sin`. Data som er signert med en annen hemmelighet, eller som ikke kan leses, blir avvist med en linje i loggen som sier hvilket av de to det var.

`velocity-forwarding=true` uten `velocity-secret` stopper serveren allerede ved oppstart, med en linje i loggen som sier hvorfor.
