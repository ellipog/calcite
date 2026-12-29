---
title: Nettsider
description: Legg ut nettsider fra et program på servermaskinen på adressen spillerne kobler til.
---

# Nettsider

En plugin kan ha nettsider på adressen spillerne kobler til, for eksempel `http://play.example.org:25565/`, så eieren av serveren slipper å åpne en port til. Calcite sender hver forespørsel videre til et program på samme maskin og sender svaret tilbake. Det kan være et program pluginen starter, eller et eieren allerede kjører.

Kallene til en plugin er for korte til å svare på forespørsler, så sidene kommer alltid fra et eget program. Sjekk `has_feature(FEATURE_WEB)` før du regner med dem, siden eieren kan slå dem av.

Denne pluginen legger sidene til et program under `/stats/` og forteller en spiller hvor de er:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Part, Source, Text}

@plugin(id: "stats", name: "Stats", version: "0.1.0")
pub struct Stats {
    pages: Pages
    stats: StatsLink
}

pub struct Pages {}

impl Part for Pages {
    fn part_load(ctx: GlobalCtx) ! AbiError {
        try ctx.web_route(String("/stats/"), String("127.0.0.1:8000"))
    }
}

@command("stats")
pub fn stats_link(ctx: RegionCtx, src: Source) -> Text ! Text {
    let p = src.player() else fail Text.plain("Only players can get a link.")
    let url = try ctx.web_url(try ctx.player_connection(p), String("/stats/"))
    return Text.plain("Your stats: {url}")
}
```

Eksempelet trenger rettighetene `commands` og `web`. Med `require-trusted-plugins=true` må pluginen stå i `trusted-plugins` eller få `web` uttrykkelig, fordi alle som når serveren, da når et program som før bare denne maskinen kunne nå.

[Eksempelet Web link](../../plugins/samples/README.md#web-link) henter stien og adressen fra konfigurasjonen sin og viser lenken slik at spilleren kan klikke på den.

## Ruter {#routes}

`ctx.web_route(path, address)` sender forespørsler under `path` til `address` fra da av. Den virker i globale callbacks, også i `part_load`.

- **Stien** begynner og slutter med `/`, som `/` eller `/stats/`. Passer flere ruter til en forespørsel, gjelder den lengste stien. Programmet får hele stien, også `/stats/`.
- **Adressen** er `127.0.0.1:<port>` eller `[::1]:<port>`. Ingenting utenfor denne maskinen godtas, og heller ikke et navn som `localhost`.
- **Ingenting utenfor ruten slipper inn.** En forespørsel får en 400 og når aldri programmet hvis en del av stien er `.` eller `..`. Det gjelder også med `\` i stedet for `/`, skrevet som `%2e`, `%2f`, `%5c` eller `%3b`, og med noe etter et `;`. Det som er kodet to ganger, som `%252e`, sendes videre som det er, for lest én gang er det bare et navn med en `%` i. Dekod derfor aldri en sti mer enn én gang.
- **En annen plugin kan ha en sti under din.** Har du `/` eller `/map/`, kan en annen plugin fortsatt ta `/map/admin/`, og forespørslene under den går til programmet dens. Bare nøyaktig samme sti avvises, med `conflict`.
- **Setter du samme sti på nytt**, endres adressen. En tom adresse gir opp stien.
- **En rute slutter å gjelde** når pluginen blir deaktivert eller lastes ut. Den nye versjonen etter en omlasting setter sine egne, så sett den i `part_load`. Åpne sider holder seg åpne hvis stien og adressen er de samme.

| Feil | Årsak |
| --- | --- |
| `bad_argument` | Stien eller adressen kan ikke brukes |
| `conflict` | En annen plugin har stien |
| `budget_exceeded` | Pluginen har allerede 32 ruter |

Svarer ingenting på adressen, prøver Calcite på nytt i 2 sekunder. Etter det får besøkende en 503 og en linje om at siden ikke er oppe ennå. En nettleser som åpner en side, får i stedet en liten side som sier det samme og prøver igjen av seg selv. En plugin kan altså sette ruten før programmet er klart, og ingen merker en rask omstart. Bare forespørsler som ikke endrer noe, sendes på nytt: `GET`, `HEAD` og `OPTIONS` uten innhold.

Et program som tar imot en forespørsel og lukker tilkoblingen uten å svare, er der, så bare den ene besøkende venter. Calcite sender forespørselen opptil 3 ganger til i løpet av omtrent 1,5 sekunder. Etter det får den besøkende en 502, eller det samme som over hvis programmet ikke har svart noen siden det sist var borte.

Det samme gjelder en besøkende som kommer når det er så mange tilkoblinger som det kan være. En `EventSource` på en side gir opp for godt når den får en 503, så la siden åpne en ny etter noen sekunder.

Hvis et program svarer med en statuskode utenfor 100 til 599, får den besøkende en 502 i stedet.

[Resource packs](resource-packs.md) er på samme port og går først. De hentes med SHA-1-en sin, så de kommer ikke i veien.

## Hva programmet får {#what-the-program-gets}

Programmet snakker vanlig HTTP/1.1. Flere forespørsler kan komme på samme tilkobling, og innhold i forespørsler, hendelsesstrømmer og WebSockets virker. Ingenting av dette skjer på ticken til serveren, og et tregt program gjør ikke spillet tregere.

Calcite holder tilkoblingene til programmet åpne og deler dem mellom besøkende, så programmet må ikke knytte noe til en tilkobling, for eksempel hvem som er logget inn. La det holde tilkoblingene åpne også. Hver nye tilkobling opptar en av maskinens utgående porter en stund, og spillet trenger dem også, så Calcite lager høyst 100 i sekundet etter de første 64. Forespørsler utover det venter på tur. Et program som lukker tilkoblingen etter hvert svar, kan derfor ikke gi mer enn omtrent 100 svar i sekundet.

Calcite fjerner det en klient sier om hvor den kommer fra, og legger til sine egne headere:

| Header | Innhold |
| --- | --- |
| `X-Forwarded-For`, `X-Real-IP` | Adressen den besøkende koblet til fra |
| `X-Forwarded-Host` | Verten og porten i adressefeltet til den besøkende |
| `X-Forwarded-Proto` | `http`, eller `https` hvis `plugin-web-url` er en `https://`-adresse og den besøkende brukte verten i den |
| `Forwarded` | Det samme, slik RFC 7239 skriver det |

Alle forespørsler som kommer gjennom Calcite, har dem, og en besøkende kan verken forfalske eller utelate dem. En forespørsel uten dem kommer fra denne maskinen, for eksempel fra pluginen selv. Slik kan et program holde av noen stier til pluginen sin. Bruk en hemmelighet i tillegg, siden andre programmer på maskinen også kan sende forespørsler.

Alle andre headere sendes videre slik den besøkende sendte dem. Stol aldri på en som noen proxyer bruker til adressen til en besøkende, som `True-Client-IP`, `CF-Connecting-IP` eller `X-Client-IP`, for hvem som helst kan skrive hva de vil i den. Sjekk hvilken header rammeverket ditt leser.

Calcite avviser forespørsler som kan leses på mer enn én måte, for eksempel med to lengder. `Trailer`-felt, `Expect` og andre `Upgrade` enn til WebSocket sendes ikke videre. En forespørsel med innhold kommer med `Connection: close`, så ingen del av innholdet kan gå for å være en forespørsel.

## Adressen {#the-address}

`ctx.web_url(connection, path)` gir adressen til en side for én spiller. Den har verten spilleren selv skrev inn for å koble til, siden den garantert når serveren. Spør på nytt for hver spiller, og ikke lagre adressen. Stien kan slutte med en spørring og et fragment, som `/stats/me?tab=kills#top`. Kallet virker i regionale og globale callbacks og i nettverkscallbacks.

Har eieren av serveren satt `plugin-web-url`, starter alle adressene med den i stedet.

| Feil | Årsak |
| --- | --- |
| `bad_argument` | Stien kan ikke være en sidesti: den starter ikke med `/`, starter med `//`, har en `.`- eller `..`-del i stien (også escaped), er over 2048 byte, eller har et kontrolltegn eller et tegn utenfor ASCII eller et forbudt tegn som mellomrom eller omvendt skråstrek |
| `not_found` | Stien er ikke under noen av rutene til pluginen |
| `denied` | Calcite kan ikke vite adressen: Serveren står bak Velocity-videresending, klienten sendte en vert som ikke er et vanlig navn eller en IP-adresse, eller bare denne maskinen når adressen i `plugin-web-bind`. Eieren må sette `plugin-web-url` |

Sider på porten til spillet sendes over HTTP uten kryptering. Alle på veien kan lese dem, informasjonskapsler også. Legg en hemmelighet til én spiller etter `#`, som nettlesere ikke sender, og la den bare virke én gang.

## Grenser {#limits}

| Hva | Grense |
| --- | --- |
| Tilkoblinger samtidig | 1000 til sammen, og `plugin-web-connections-per-address` fra én offentlig adresse |
| Nye tilkoblinger til programmer | 100 i sekundet for alle plugins til sammen, etter de første 64. En forespørsel venter høyst 15 sekunder på en |
| Hodet i en forespørsel | 16 KiB, innen 10 sekunder |
| Innholdet i en forespørsel | Minst 1 KiB i sekundet, målt over et minutt |
| Forespørsler sendt på forhånd | 64 KiB på én tilkobling, mens de forrige besvares |
| Starten på et svar | 2 minutter |
| Stillhet i en hendelsesstrøm eller en WebSocket | 1 time. Send noe innimellom |
| En besøkende som ikke tar imot noe | 1 minutt |
| Besøkende som henger etter | 256 samtidig med noe som har ventet i over et sekund. Den som har hengt etter lengst, kuttes først |
| Minne til det som venter på å bli sendt | 64 MiB for alle sidene til sammen, 16 MiB for én offentlig adresse og 8 MiB for én tilkobling |

Leser en besøkende sakte, må programmet vente, og en stor nedlasting kommer likevel hel fram. På Windows kan ikke Calcite få programmet til å vente. Der blir en besøkende som havner mer enn 8 MiB bakpå, koblet fra. Sider på porten til spillet kan der også måtte vente på en tick, noe de slipper med `plugin-web-bind`.

Om det eieren av serveren kan stille inn, se [Nettsider fra plugins](../guide/configuration.md#plugin-web-pages).

Referanse: [nettsider](api/web.md).
