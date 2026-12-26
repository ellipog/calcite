---
title: Opptak og avspilling
description: Ta opp det som kommer inn til serveren, og spill det av igjen nøyaktig likt.
---

# Opptak og avspilling

Calcite kan ta opp alt som kommer inn til serveren utenfra, og spille det av igjen. En bug som en spiller fant, kan spilles av på samme tick, med de samme pakkene, så mange ganger du vil. Så kan du spille den av på nytt med en rettelse og se at den er borte.

## Ta opp {#record}

I `calcite.properties`:

```properties
record-inputs=true
```

Hver oppstart skriver da en ny inndatalogg i `recordings/`, oppkalt etter dagen: `2026-10-28-1.inputs`, så `-2` og videre. Den inneholder det nettverket ga serveren og når, hver tick, klokken, de tilfeldige bytene serveren trakk, svarene fra Mojang, hver linje som ble skrevet i konsollen, og det serveren leste fra filene til verdenen, i den rekkefølgen serveren ba om dem. I tillegg lagrer den en hash av hver pakke serveren sendte og hver linje den logget.

Når du har lastet inn plugins, viser loggen også hva klokka avgjorde for kallene deres, både i ticken og mens pluginene lastes inn og ut: hvilke som gikk over tidsgrensen, hvilke som ble hoppet over fordi pluginen hadde brukt opp tiden sin for denne ticken, og når hver feil oppsto. Ved avspilling følger serveren loggen i stedet for klokka. Dermed stopper den kall, hopper over dem og deaktiverer plugins på samme sted, selv om maskinen er raskere eller tregere. Du kan ikke laste inn plugins på nytt mens serveren tar opp.

En plugin med rettigheten `world_files`, for eksempel en som tar sikkerhetskopier, leser hele verdener. Loggen har bare hvor mange byte hver slik lesing ga, og sjekksummen deres. En avspilling kan ikke gi pluginen innholdet, så den sier fra når den kommer til en slik lesing, og er ikke lenger lik derfra.

En egen tråd skriver loggen etter hver runde i løkken, så ticken venter aldri på disken. Opptaket koster omtrent et mikrosekund for hver chunk på 7 KB som sendes, fordi den må hashes. Når opptak er slått av, koster det ingenting.

Loggen inneholder det spillerne sendte, og den private nøkkelen til serveren. Hold den for deg selv.

## Spill av {#replay}

Start serveren i samme mappe med loggen:

```sh
./calcite --replay recordings/2026-10-28-1.inputs
```

Den kjører uten nettverk og får det som står i loggen, overalt der den ellers ville ha spurt verden utenfor. Underveis sjekker den at den sender og logger det samme som i opptaket:

```text
Replayed recordings/2026-10-28-1.inputs: 55 ticks, 8 packets and lines compared, 0 different
```

Tar avspillingen en annen vei, stopper den ved den første forskjellen og sier hvor, for eksempel `at tick 5, connection 2 was sent packet 0x02 of 40 bytes, where the recording sent connection 2 packet 0x03 of 3 bytes`.

Filene serveren leser når den starter, ligger ikke i loggen, så bruk de samme innstillingene og den samme verdenen når du spiller av. En avspilling skriver ingenting til verdenen og logger bare til konsollen.

Pluginhosten har sin egen vei for avspilling. Se [Asynkron I/O](../plugins/async-io.md).

## Hvorfor det virker {#why-it-works}

Ticken til serveren er deterministisk. Får den de samme inndataene i samme rekkefølge, gjør den det samme, enten den kjører på én tråd eller mange. Alt som kommer utenfra, går gjennom ett sted, som loggen tar opp og en avspilling erstatter. Hver nettverkstest i Calcites egen testsamling tar opp scenarioet sitt og spiller det av, så hver vei testene går, blir sjekket for at den spilles av helt likt.
