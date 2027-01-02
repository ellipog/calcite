---
title: Asynkron I/O
description: HTTP-förfrågningar, filer, SQLite och sockets utanför ticken, med resultat inspelade för uppspelning.
---

# Asynkron I/O

I början av varje speltick samlar servern in slutförda åtgärder och anropar `@io` i handtagsordning, före `tick_start`. Aktivera `record-inputs` för att spela upp resultaten.

Begär `capabilities = ["files"]` i `plugin.toml`. ABI:t kräver `files` (`CAP_FILES`). Lägg `hello` i `plugins/notes/files/note.txt`. Sökvägar är relativa till `plugins/<id>/files/`. En läsning skickar inga bytes, därav `[]`.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO, LOG_LEVEL_WARN}
import calcite.attrs.{every, io, plugin}
import calcite.kit
import calcite.kit.{FileOp, IoResult}

@plugin(id: "notes", name: "Notes", version: "0.1.0")
pub struct Notes {
    refresh: Refresh
    loaded: Loaded
}

@every(ticks: 1200)
pub fn refresh(ctx: GlobalCtx) ! AbiError {
    _ = try kit.file(ctx, FileOp.Read, String("note.txt"), [], Loaded.callback())
}

@io
pub fn loaded(ctx: GlobalCtx, r: IoResult) ! AbiError {
    if r.ok {
        try kit.log(ctx, LOG_LEVEL_INFO, "Read {r.data.len()} bytes")
    } else {
        try kit.log(ctx, LOG_LEVEL_WARN, String("Read failed"))
    }
}
```

## Inskickning och slutförande {#submission-and-completion}

Var 1 200:e tick begär `refresh` en läsning. `try` sprider ett omedelbart `AbiError` om behörigheten saknas eller sökvägen är ogiltig (till exempel `../note.txt`). Inget återanrop följer på en avvisad begäran.

Framgång vid inskickningen ger dig en `AsyncOp`, inte bytena. `@io` genererar `Loaded.callback()` från `loaded`. Ta med båda delarna i `Notes`. Använd `GlobalCtx` för båda funktionerna här, eller para ihop en regionbegäran med en `RegionCtx`-hanterare. Regionbegäranden ställs i kö till barriären.

Arbetaren läser utanför ticktråden. Vid slutförandet, kontrollera `r.ok` innan du använder `r.data`. En fil som saknas eller som är större än 16 MiB ger `r.ok == false` och en orsak i `r.error`. En tom fil kan lyckas.

Ett regionalt återanrop följer den initierande spelarens session. Om spelaren lämnar får återanropet ändå resultatet men har ingen lokal åtkomst till spelaren.

För att avbryta, behåll handtaget i stället för att kasta det och anropa `try kit.cancel_io(ctx, op)` från samma plugin. När avbrottet har trätt i kraft kastar värden sena resultat. Det kan inte ångra arbete som redan är gjort. En slutförd läsnings handtag går ut vid nästa insamling.

## Anropen {#the-calls}

Varje anrop som startar arbete tar ett återanropsnummer, som `Loaded.callback()`, och returnerar en `AsyncOp` direkt. Resultatet kommer tillbaka som ett anrop till den `@io`-hanteraren i början av en senare tick, som ett NBT-compound: `ok`, och sedan `status`, `headers` och `body` för HTTP, `data` för filer och socketmeddelanden, `rows` för SQL, eller `error` när `ok` är false. `IoResult` läser det, med kroppen i `data`. Resultat som kommer i en tick där pluginen inte har någon tid kvar väntar till nästa tick och går före nyare. För socketar kan upp till 1 024 meddelanden och 8 MiB vänta på servern. Utöver det kastas de, och loggen säger till. Tabellen namnger `kit`-funktionen som omsluter varje anrop.

Bara den globala instansen kan starta `async_udp_listen` och `async_tcp_listen`. De övriga anropen fungerar både i globala och i regionala återanrop. Att starta ett misslyckas med `missing_capability` utan dess behörighet, och med `denied` medan pluginen har 256 pågående åtgärder. Med `require-trusted-plugins=true` beviljas `files` och `sqlite` fortfarande på begäran, men `net_http`, `sockets`, `udp_listen` och `tcp_listen` kräver att operatören beviljar dem i `plugins/capabilities.toml`.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `async_http(request, callback)` | Skickar en HTTP- eller HTTPS-förfrågan: ett NBT-compound med `method` (`GET` när den utelämnas), `url`, `headers`, var och en ett compound med `name` och `value`, och `body`. `kit.http` bygger den från en `Request`. `redirects`, 10 när den utelämnas, är det högsta antalet omdirigeringar den följer, och med 0 är svaret själva omdirigeringen. Förfrågan har 30 sekunder, eller `timeout_ms` om det är mindre, och en svarskropp över 16 MiB misslyckas. Kräver `net_http`. | `bad_argument` för en URL som inte är `http://` eller `https://` eller har ett mellanslag, en `CONNECT`, en kropp på en `GET` eller `HEAD`, eller ett `Host`-, `Content-Length`-, `Transfer-Encoding`- eller `Connection`-huvud, som värden sätter. |
| `async_file(op, path, data, callback)` | Läser, skriver, lägger till i, tar bort eller listar (`FileOp`) en sökväg under `plugins/<id>/files/`. En skrivning ersätter hela filen. En skrivning eller ett tillägg skapar katalogerna som behövs. En listning ger namnen, sorterade, ett per rad. `entries` ger också en rad för varje, med storleken i byte, eller -1 för en katalog, och när den senast ändrades, i millisekunder sedan 1970, före namnet: `1532 1766390400000 house.nbt`. Länkar utelämnas. `kit.file` omsluter det. Kräver `files`. | `bad_argument` för en okänd åtgärd eller data över 16 MiB. `denied` för en sökväg som är tom, absolut eller över 512 byte, eller har en tom del, en del som slutar på `.` eller ett mellanslag, en `.`- eller `..`-del, ett Windows-enhetsnamn som `NUL`, ett NUL-tecken, ett `\` eller ett `:`. En sökväg genom en symbolisk länk misslyckas i resultatet. Det gör också en med ett namn som består av `.calcite-write-` och 32 hexadecimala siffror med gemener: servern skriver först till en sådan fil, och en listning utelämnar den. |
| `async_sql(sql, params, callback)` | Kör en sats med `?`-parametrar på pluginens egen databas, `plugins/<id>/plugin.sqlite`. `params` är en NBT-lista med compounds som håller en av `int`, `real`, `text` eller `blob`, eller ingenting för null. Tomma bytes eller en NBT-sluttagg betyder inga parametrar. `rows` håller samma compounds, och `last_insert_id` den senast infogade radens id. `kit.sql` tar `SqlValue`. Kräver `sqlite`. | `bad_argument` för en tom sats, en över 1 MiB, `params` över 16 MiB eller över 1 024 parametrar. `bad_layout` när `params` inte är tom, en NBT-lista eller en sluttagg. |
| `async_hash(request, callback)` | Hashar ett lösenord med Argon2, BCrypt eller PBKDF2: en NBT-compound med `algorithm` (`argon2id`, `bcrypt`, `pbkdf2_sha256` och så vidare), `password`, `salt`, `rounds` och `length`, och för Argon2 även `memory` i KiB, `lanes`, `secret` och `data`. Byten kommer i `data`. `rounds` är passen för Argon2, iterationerna för PBKDF2 och för BCrypt 2 upphöjt till kostnaden. BCrypt ger 24 byte, och en sparad hash behåller 23 av dem. Högst 4 körs samtidigt, med 256 MiB tillsammans, och de andra väntar. Att vänta på en med `async_wait` håller upp servern tills den är klar. Kräver ingen behörighet. | `bad_argument` för en begäran som inte kan läsas, ett salt på under 8 byte för Argon2 eller annat än 16 för BCrypt, mer än 256 MiB, 16 lanes eller 8 GiB över alla passen, en BCrypt-kostnad över 18, eller mer än 10 miljoner iterationer. |
| `async_socket(kind, address, callback)` | Öppnar en TCP-, UDP-, TLS- eller WebSocket-anslutning (`kit.Socket`) till `host:port`, eller till en `ws://`- eller `wss://`-URL. Varje meddelande den tar emot slutför åtgärden igen: TCP-data i bitar på upp till 16 MiB, varje UDP-datagram från adressen den öppnades mot, och varje WebSocket-meddelande helt. Ett WebSocket-meddelande över 16 MiB avslutar socketen med ett fel. En TCP-socket slutförs också en gång när den ansluter, utan data men med `address`, IP-adressen den anslöt till. En TLS-socket är en krypterad TCP-socket, och serverns certifikat, namn och datum kontrolleras alltid. Dess första resultat har `version`, `cipher` och `certificates`, serverns certifikat i DER. För att lita på egna certifikat i stället för systemets lägger du dem i PEM efter en radbrytning i adressen. När den stängs eller misslyckas har dess sista resultat `ok` false. `kit.socket` omsluter det. Kräver `sockets`. | `bad_argument` för en adress som inte går att tolka, eller en UDP-värd som inte är en IP-adress eller `localhost`. |
| `async_udp_listen(address, callback)` | Lyssnar efter UDP-datagram, från ett globalt återanrop på en aktiv server. Kräver `udp_listen`. Den första framgången bekräftar bindningen. Avkoda senare omgångar med `kit.udp_messages` och svara med `kit.udp_reply`. Vill du veta vilken adress varje datagram är från, sätt `from` efter en radbrytning i `address` och läs omgångarna med `kit.udp_messages_from`. En avsändare kan hitta på den adressen. En motpart går ut efter ungefär 1200 insamlingar utan ett datagram. Autentisera spelare separat. Varje lyssnare behåller upp till 1024 senaste motparter. Ett datagram får bära upp till 4096 byte. Varje insamling tar emot upp till 256 meddelanden och 262144 byte inklusive 10 byte per meddelande. Överflödiga datagram kastas utan återanrop. | `denied` under inspelning eller uppspelning, eller efter 4 lyssnare för en plugin. `bad_argument` om inte adressen är en lokal IP-adress eller `localhost` och porten är 1024 till 65535. |
| `async_tcp_listen(address, callback)` | Lyssnar efter TCP-anslutningar, från ett globalt återanrop på en aktiv server. Kräver `tcp_listen` och en adress som operatören [tillåter](capabilities-and-budgets.md#which-ports-a-plugin-may-open). `address` är `värd:port`, med `*` för alla maskinens adresser och port 0 för en som systemet väljer. Det första resultatet säger att porten är öppen, med dess `address` och `port`. Varje anslutning som kommer ger lyssnaren ett nytt resultat med `connection`, en egen `AsyncOp` med samma återanrop, och `address` och `port` den kommer från. Det den skickar och dess slut är resultat av den operationen, som för en TCP-socket. En plugin kan ha 128 öppna, och fler får vänta. Avbryts lyssnaren stängs porten, medan anslutningarna förblir öppna. En [omladdning](reloading.md) lämnar över porten till den nya versionen utan att stänga den. | `denied` för en adress som operatören inte tillåter, och under inspelning eller uppspelning. `bad_argument` om adressen inte är en IP-adress, `localhost` eller `*` med en port. En port som är upptagen misslyckas i resultatet, och det gör en femte också. |
| `async_send(op, data)` | Skickar bytes på en öppen socket. `kit.send_bytes` omsluter det. | `bad_handle` för en åtgärd som inte är en öppen socket. `stale_handle` när den är borta. `not_found` för en annan plugins åtgärd. `bad_argument` på en UDP-lyssnare för data som inte är ett svar som `kit.udp_reply` kan ha skrivit. `denied` så länge 2 MiB väntar på att skickas på en anslutning som kom till en TCP-lyssnare. Skicka resten i en senare tick. |
| `async_start_tls(op, server, own_check)` | Fortsätter med TLS över en TCP-anslutning som pluginen har öppen, för ett protokoll som börjar okrypterat och sedan växlar, som MySQL:s eller `STARTTLS` i e-post. Anropa den när serverns svar på växlingen är läst. Socketen behåller sin handle, och nästa resultat säger att den är öppen igen, med `version`, `cipher`, `certificates` och `checked`, eller varför inte, och då är den stängd. Den går aldrig tillbaka till okrypterat. `server` är namnet som certifikatet måste gälla för, med certifikat att lita på i stället för systemets efter en radbrytning. `own_check` säger att pluginen klarar sig utan Calcites kontroll, eftersom den kontrollerar certifikatet själv eller godtar vilket som helst. Det gäller bara för en server på samma maskin eller på en privat adress, efter vart socketen faktiskt är ansluten. Då är `checked` 0, och `address` säger var. Kräver `sockets`. | `pending` innan socketen är öppen, och medan den redan är på väg: då ger `async_send` också det, och skickar ingenting. `conflict` så länge pluginen inte har fått något som servern har skickat. `bad_handle` för allt annat än en TCP-anslutning som pluginen öppnade. `bad_argument` för en värd som inte kan vara en, eller certifikat som inte kan läsas. Säger servern mer före handskakningen misslyckas anslutningen, eftersom det kom okrypterat. |
| `async_result(op)` | Resultatet som indataloggen spelade in. `@io` läser det åt dig. En engångsåtgärds varar till nästa insamling, en sockets till dess nästa meddelande. `kit.result` omsluter det. | `pending` innan den slutförs. `stale_handle` när den är borta. `not_found` för en annan plugins åtgärd. |
| `async_cancel(op)` | Avbryter en åtgärd eller stänger en socket. Ett resultat som kommer efteråt kastas. `kit.cancel_io` omsluter det. | `stale_handle` när den är borta. `not_found` för en annan plugins åtgärd. |
| `async_wait(timeout_ms)` | Håller upp servern tills en av pluginets åtgärder har ett resultat eller en av dess socketar ett meddelande, eller tills tiden är slut, och säger vilken. `async_result` läser det sedan, tills pluginet väntar igen eller till nästa insamling. `@io` anropas inte för det. Ett resultat för ett annat plugin ligger kvar till insamlingen. Bara den globala instansen av ett WebAssembly-plugin, anrop som når hela servern och hanterare av `"player_login"` kan vänta. Kräver [`hold_tick`](capabilities-and-budgets.md#plugins-that-may-be-slow), som begränsar hur länge. | `unsupported` i ett native plugin. Att tiden tar slut är inget fel: `end` säger till. |
| `between_ask()` | Ber om ett `@on_between`-anrop så snart det finns tid [mellan två tick](#between-two-ticks). Att be igen innan det kommer ändrar ingenting. | `unsupported` utan `between_ticks = true` i `plugin.toml`. |
| `between_left()` | Hur många mikrosekunder turen mellan två tick fortfarande får ta. I en tick: hur länge pluginen får hålla på med [arbete som kan vänta](#work-that-can-wait). | |

Alla pluginer delar tråden som kör satserna, så varje sats kan använda 500 ms processortid och ta 5 sekunder totalt. En som går över någon av gränserna misslyckas med `interrupted`. Skicka `ROLLBACK` härnäst om du är i en transaktion. Om SQLite redan har rullat tillbaka den misslyckas det utan att göra skada.

En plugins databas är begränsad till sin fil, så `ATTACH`, `VACUUM` och pragman misslyckas. Bara `PRAGMA journal_mode = WAL`, skickad ensam och utan parametrar, släpps igenom. Den ger databasen en write-ahead-logg, som gör små skrivningar mycket snabbare, och svarar med en rad, `wal`. Filen behåller loggen därefter, så det räcker att begära den en gång. Att begära den igen gör ingen skada, och en plugin kan inte stänga av den. Ett strömavbrott kan då göra att de sista skrivningarna går förlorade, men det skadar inte databasen. Satsen misslyckas i en transaktion och medan ett annat program använder filen, och databasen fortsätter då som den var. En äldre server avvisar den alltid.

Med loggen finns de senaste skrivningarna i `plugin.sqlite-wal` tills SQLite flyttar dem till `plugin.sqlite`. Efter en enda stor transaktion behåller loggen den storleken tills pluginen laddas ur eller servern stoppas. Stoppa servern innan du kopierar databasen för hand eller öppnar den i ett annat program. Kopior av de två filerna från olika tidpunkter passar inte ihop, och ett annat program kan ta bort loggen medan servern fortfarande skriver till den. Efter en krasch kan loggen innehålla de sista skrivningarna, så kopiera båda filerna.

`async_send`, `async_result` och `async_cancel` ger de här felen direkt, även i en region, och alla tre ger `bad_handle` för ett handtag som inte hör till en åtgärd. Det en region ber om sker vid barriären, men pluginens anrop ser det innan dess: anropet självt direkt, och alla senare när det har lyckats. En åtgärd som startats den här ticken är `pending`, en socket som öppnats den här ticken tar emot sändningar och en avbruten åtgärd ger `stale_handle`. Om en socket har stängts när barriären kommer kastas sändningarna som väntade på den, och servern loggar en varning.

## Mellan två tick {#between-two-ticks}

Vanligtvis väntar ett resultat till början av nästa tick. Tio frågor som var och en behöver svaret på den förra tar därför tio tick. Med `between_ticks = true` i `plugin.toml` får en plugin resultat även mellan två tick, så snart de kommer, och det som pluginen då ber om skickas direkt.

Efter `@io`-funktionerna anropar servern pluginens `@on_between`-funktion, `fn name(ctx: GlobalCtx)`, om det har en. Pluginen kan också själv be om det anropet med `between_ask`.

- En tur, alltså `@io`-funktionerna och `@on_between` tillsammans, får ta 10 ms, och `between_left` säger hur mycket som är kvar. Alla pluginer har tillsammans 30 ms mellan två tick. Det som en tur tar för mycket dras av från de nästa.
- Servern hanterar spelarnas paket mellan två turer, så världen kan ha ändrats sedan sist. Uppgifter, datagram till en UDP-lyssnare och en anslutning till en TCP-port som inte har någon annan öppen kommer fortfarande med ticken.
- En server vars tick tar alla sina 50 ms har ingen tid mellan dem. Då kommer resultaten i början av nästa tick, som utan nyckeln.

### Arbete som kan vänta {#work-that-can-wait}

En plugin som har mycket att räkna ut kan göra det i steg och titta på `between_left` efter varje. Mellan två tick är det vad som är kvar av turen. I en tick är det vad som är kvar av de 5 ms som alla pluginer tillsammans har för sådant arbete, så det går framåt lite även på en server som inte har någon tid mellan tickarna. Vid 0 sparar pluginen resten till senare och ber om en tur med `between_ask`. Före den första ticken, och medan pluginen laddas, laddas om eller avslutas, är det i stället upp till 10 sekunder. I en tick som har pågått i en sekund är det 0.

## Inspelning och uppspelning {#recording-and-replay}

Vid varje insamling (`ServiceHost.cut`) med pågående åtgärder lagrar en inspelande `Link` en `PLUGIN_IO`-omgång, även om den är tom. Posterna innehåller åtgärdens handtag, kodat resultat och slutflagga, i handtagsordning. Uppspelning matchar samma åtgärder efter handtag och returnerar omgångarna vid samma punkter utan att läsa filen igen.

Håll inspelningar privata. De kan innehålla hela filinnehåll och felmeddelanden, även om pluginen bara loggar ett antal byte.

Referens: [async](api/async.md).
