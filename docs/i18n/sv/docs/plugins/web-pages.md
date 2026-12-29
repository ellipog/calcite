---
title: Webbsidor
description: Lägg ut webbsidor från ett program på servermaskinen på adressen som spelarna ansluter till.
---

# Webbsidor

En plugin kan ha webbsidor på adressen som spelarna ansluter till, till exempel `http://play.example.org:25565/`, så serverns ägare slipper öppna en port till. Calcite skickar varje förfrågan vidare till ett program på samma maskin och skickar tillbaka svaret. Det kan vara ett program som pluginen startar, eller ett som ägaren redan kör.

En plugins anrop är för korta för att svara på förfrågningar, så sidorna kommer alltid från ett eget program. Kontrollera `has_feature(FEATURE_WEB)` innan du räknar med dem, eftersom ägaren kan stänga av dem.

Den här pluginen lägger ett programs sidor under `/stats/` och talar om för en spelare var de finns:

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

Exemplet behöver behörigheterna `commands` och `web`. Med `require-trusted-plugins=true` måste pluginen finnas i `trusted-plugins` eller få `web` uttryckligen, eftersom alla som når servern då når ett program som tidigare bara den här maskinen kunde nå.

[Exemplet Web link](../../plugins/samples/README.md#web-link) hämtar sökvägen och adressen från sin konfiguration och visar länken så att spelaren kan klicka på den.

## Rutter {#routes}

`ctx.web_route(path, address)` skickar förfrågningar under `path` till `address` från och med då. Den fungerar i globala callbacks, även i `part_load`.

- **Sökvägen** börjar och slutar med `/`, som `/` eller `/stats/`. Om flera rutter passar en förfrågan gäller den längsta sökvägen. Programmet får hela sökvägen, även `/stats/`.
- **Adressen** är `127.0.0.1:<port>` eller `[::1]:<port>`. Inget utanför den här maskinen godtas, och inte heller ett namn som `localhost`.
- **Inget utanför rutten släpps in.** En förfrågan får en 400 och når aldrig programmet om en del av sökvägen är `.` eller `..`. Det gäller även med `\` i stället för `/`, skrivet som `%2e`, `%2f`, `%5c` eller `%3b`, och med något efter ett `;`. Det som är kodat två gånger, som `%252e`, skickas vidare som det är, för läst en gång är det bara ett namn med ett `%` i. Avkoda därför aldrig en sökväg mer än en gång.
- **En annan plugin kan ha en sökväg under din.** Har du `/` eller `/map/` kan en annan plugin ändå ta `/map/admin/`, och förfrågningarna under den går till dess program. Bara exakt samma sökväg avvisas, med `conflict`.
- **Sätter du samma sökväg igen** ändras adressen. En tom adress ger upp sökvägen.
- **En rutt upphör** när pluginen inaktiveras eller laddas ur. Den nya versionen efter en omladdning sätter sina egna, så sätt den i `part_load`. Öppna sidor förblir öppna om sökvägen och adressen är desamma.

| Fel | Orsak |
| --- | --- |
| `bad_argument` | Sökvägen eller adressen går inte att använda |
| `conflict` | En annan plugin har sökvägen |
| `budget_exceeded` | Pluginen har redan 32 rutter |

Om inget svarar på adressen försöker Calcite igen i 2 sekunder. Därefter får besökare en 503 och en rad om att sidan inte är uppe än. En webbläsare som öppnar en sida får i stället en liten sida som säger samma sak och försöker igen av sig själv. En plugin kan alltså sätta rutten innan programmet är redo, och ingen märker en snabb omstart. Bara förfrågningar som inte ändrar något skickas igen: `GET`, `HEAD` och `OPTIONS` utan innehåll.

Ett program som tar emot en förfrågan och stänger anslutningen utan att svara finns där, så bara den besökaren väntar. Calcite skickar förfrågan upp till 3 gånger till inom ungefär 1,5 sekunder. Därefter får besökaren en 502, eller samma sak som ovan om programmet inte har svarat någon sedan det senast var borta.

Detsamma gäller en besökare som kommer när det är så många anslutningar som det kan vara. En `EventSource` på en sida ger upp för gott när den får en 503, så låt sidan öppna en ny efter några sekunder.

Om ett program svarar med en statuskod utanför 100 till 599 får besökaren en 502 i stället.

[Resurspaket](resource-packs.md) finns på samma port och går först. De hämtas med sin SHA-1, så de kommer inte i vägen.

## Vad programmet får {#what-the-program-gets}

Programmet talar vanlig HTTP/1.1. Flera förfrågningar kan komma på samma anslutning, och innehåll i förfrågningar, händelseströmmar och WebSockets fungerar. Inget av detta sker på serverns tick, och ett långsamt program gör inte spelet långsammare.

Calcite håller anslutningarna till programmet öppna och delar dem mellan besökare, så programmet får inte knyta något till en anslutning, till exempel vem som är inloggad. Låt det också hålla anslutningarna öppna. Varje ny anslutning tar en av maskinens utgående portar en stund, och spelet behöver dem också, så Calcite gör högst 100 i sekunden efter de första 64. Förfrågningar därutöver väntar på sin tur. Ett program som stänger anslutningen efter varje svar kan därför inte ge mer än ungefär 100 svar i sekunden.

Calcite tar bort det en klient säger om varifrån den kommer och lägger till egna headers:

| Header | Innehåll |
| --- | --- |
| `X-Forwarded-For`, `X-Real-IP` | Adressen som besökaren anslöt från |
| `X-Forwarded-Host` | Värden och porten i besökarens adressfält |
| `X-Forwarded-Proto` | `http`, eller `https` om `plugin-web-url` är en `https://`-adress och besökaren använde dess värd |
| `Forwarded` | Detsamma, så som RFC 7239 skriver det |

Alla förfrågningar som kommer genom Calcite har dem, och en besökare kan varken förfalska eller utelämna dem. En förfrågan utan dem kommer från den här maskinen, till exempel från pluginen själv. Så kan ett program hålla vissa sökvägar för sin plugin. Använd en hemlighet också, eftersom andra program på maskinen kan skicka förfrågningar.

Alla andra headers skickas vidare så som besökaren skickade dem. Lita aldrig på en som vissa proxyer använder för en besökares adress, som `True-Client-IP`, `CF-Connecting-IP` eller `X-Client-IP`, för vem som helst kan skriva vad som helst i den. Kontrollera vilken header ditt ramverk läser.

Calcite avvisar förfrågningar som kan läsas på mer än ett sätt, till exempel med två längder. `Trailer`-fält, `Expect` och annan `Upgrade` än till WebSocket skickas inte vidare. En förfrågan med innehåll kommer med `Connection: close`, så att ingen del av innehållet kan tas för en förfrågan.

## Adressen {#the-address}

`ctx.web_url(connection, path)` ger adressen till en sida för en spelare. Den har värden som spelaren själv skrev in för att ansluta, eftersom den säkert når servern. Fråga igen för varje spelare och spara inte adressen. Sökvägen kan sluta med en fråga och ett fragment, som `/stats/me?tab=kills#top`. Anropet fungerar i regionala och globala callbacks och i nätverkscallbacks.

Om serverns ägare har satt `plugin-web-url` börjar alla adresser med den i stället.

| Fel | Orsak |
| --- | --- |
| `bad_argument` | Sökvägen kan inte vara en sidsökväg: den börjar inte med `/`, börjar med `//`, har en `.`- eller `..`-del i sökvägen (även escapad), är över 2048 byte, eller har ett kontrolltecken eller ett tecken utanför ASCII eller ett förbjudet tecken som mellanslag eller omvänt snedstreck |
| `not_found` | Sökvägen ligger inte under någon av pluginens rutter |
| `denied` | Adressen kan inte vetas: servern står bakom Velocity-vidarebefordran, klienten skickade en värd som inte är ett vanligt namn eller en IP-adress, eller så når bara den här maskinen adressen i `plugin-web-bind`. Ägaren måste sätta `plugin-web-url` |

Sidor på spelets port skickas över HTTP utan kryptering. Alla på vägen kan läsa dem, även kakor. Lägg en hemlighet för en viss spelare efter `#`, som webbläsare inte skickar, och låt den bara fungera en gång.

## Gränser {#limits}

| Vad | Gräns |
| --- | --- |
| Anslutningar samtidigt | 1000 totalt, och `plugin-web-connections-per-address` från en offentlig adress |
| Nya anslutningar till program | 100 i sekunden för alla pluginer tillsammans, efter de första 64. En förfrågan väntar högst 15 sekunder på en |
| En förfrågans huvud | 16 KiB, inom 10 sekunder |
| En förfrågans innehåll | Minst 1 KiB i sekunden, mätt över en minut |
| Förfrågningar som skickas i förväg | 64 KiB på en anslutning, medan de tidigare besvaras |
| Början på ett svar | 2 minuter |
| Tystnad i en händelseström eller en WebSocket | 1 timme. Skicka något då och då |
| En besökare som inte tar emot något | 1 minut |
| Besökare som ligger efter | 256 samtidigt med något som har väntat i över en sekund. Den som har legat efter längst kopplas bort först |
| Minne för det som väntar på att skickas | 64 MiB för alla sidor tillsammans, 16 MiB för en offentlig adress och 8 MiB för en anslutning |

Om en besökare läser långsamt får programmet vänta, och en stor nedladdning kommer ändå fram hel. På Windows kan Calcite inte få programmet att vänta. Där kopplas en besökare som hamnar mer än 8 MiB efter från. Sidor på spelets port kan där också få vänta på ett tick, vilket de slipper med `plugin-web-bind`.

Om det som serverns ägare kan ställa in, se [Webbsidor från pluginer](../guide/configuration.md#plugin-web-pages).

Referens: [webbsidor](api/web.md).
