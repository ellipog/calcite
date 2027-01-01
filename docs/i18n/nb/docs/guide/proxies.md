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

Spillerne kan ikke laste ned resource packs fra plugins gjennom proxyen. Hvis noen av pluginene dine har en, setter du `plugin-resource-pack-url` til en adresse spillerne kan nå. Se [Resource packs for plugins](configuration.md#plugin-resource-packs).

Det samme gjelder nettsider fra plugins. Sett `plugin-web-url` til en adresse nettlesere kan nå. Se [Nettsider fra plugins](configuration.md#plugin-web-pages).

## Hva det gjør {#what-it-does}

- Etter hello-pakken fra spilleren ber Calcite proxyen om spillerdataene på `velocity:player_info`, versjon 4, og sjekker signaturen med hemmeligheten.
- Spilleren får adressen, UUID-en, navnet og skinnet som proxyen sender. Loggen viser den adressen.
- Proxyen har allerede sjekket kontoen, så `online-mode` blir ignorert, og advarselen om den logges ikke.
- `login-throttle` og `pending-connections-per-address` blir ignorert, siden alle spillere kommer fra adressen til proxyen.
- Velocity kobler fra en spiller som ikke har sagt noe på 30 sekunder, uansett hva `resource-pack-load-seconds` er. Hvis spillere på 1.12.2 og eldre blir kastet ut mens de laster en ressurspakke, øker du også `read-timeout` i `velocity.toml`.

En klient som kobler rett til serveren, forbi proxyen, får beskjeden `Denne serveren slipper bare inn spillere gjennom Velocity-proxyen sin`. Data som er signert med en annen hemmelighet, eller som ikke kan leses, blir avvist med en linje i loggen som sier hvilket av de to det var.

`velocity-forwarding=true` uten `velocity-secret` stopper serveren allerede ved oppstart, med en linje i loggen som sier hvorfor.

## Eldre versjoner {#older-versions}

En plugin som oversetter protokollen, kan slippe inn spillere med eldre versjoner av spillet. Bak Velocity trenger de det samme beviset som alle andre: Calcite spør selv proxyen om spillerdataene og sjekker signaturen med hemmeligheten. Pluginen endrer bare formen på pakkene.

Dette krever Minecraft 1.13 eller nyere, akkurat som moderne videresending i Velocity. Eldre spill har ingen pakke å spørre med. Spillerne får beskjeden `Denne serveren slipper bare inn spillere gjennom Velocity-proxyen sin, og det krever Minecraft 1.13 eller nyere`, og loggen får en linje. Modusene `legacy` og `bungeeguard` i Velocity fungerer med disse spillene, men Calcite godtar dem ikke: `legacy` har ikke noe bevis i det hele tatt, og `bungeeguard` sender bare med et token, som ikke signerer det proxyen sier om spilleren.
