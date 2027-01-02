---
title: Asynkron I/O
description: HTTP-forespørsler, filer, SQLite og sockets utenfor tick-tråden. Resultatene lagres for avspilling.
---

# Asynkron I/O

Ved starten av hver spill-tick samler serveren inn ferdige operasjoner og kaller `@io` i rekkefølgen handlene ble tildelt, før `tick_start`. Slå på `record-inputs` hvis du vil spille av resultatene senere.

Be om `capabilities = ["files"]` i `plugin.toml`. ABI-en krever `files` (`CAP_FILES`). Skriv `hello` i `plugins/notes/files/note.txt`. Stiene er relative til `plugins/<id>/files/`. En lesing sender ingen bytes, derfor `[]`.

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

## Forespørsel og resultat {#submission-and-completion}

Hver 1 200. tick ber `refresh` om en lesing. Mangler pluginen rettigheten, eller er stien ugyldig (for eksempel `../note.txt`), sender `try` en `AbiError` videre med en gang. En forespørsel som blir avvist, får ingen callback.

Blir forespørselen godtatt, får du en `AsyncOp`, ikke selve bytene. `@io` lager `Loaded.callback()` fra `loaded`. Ta med begge delene i `Notes`. Her bruker begge funksjonene `GlobalCtx`. Ellers kan du koble en forespørsel for en region med en handler som tar `RegionCtx`. Forespørsler for en region står i kø til barrieren.

En egen tråd leser filen, utenom tick-tråden. Når lesingen er ferdig, sjekker du `r.ok` før du bruker `r.data`. Finnes ikke filen, eller er den større enn 16 MiB, blir `r.ok == false`, og `r.error` forteller hvorfor. Lesing av en tom fil kan lykkes.

En regional callback følger økten til spilleren som startet operasjonen. Hvis spilleren logger av, får callbacken fortsatt resultatet, men har ikke lenger lokal tilgang til spilleren.

Vil du kunne avbryte, tar du vare på handlet i stedet for å kaste det, og kaller `try kit.cancel_io(ctx, op)` fra samme plugin. Når avbrytelsen har trådt i kraft, forkaster hosten resultater som kommer etterpå. Den kan ikke gjøre om arbeid som allerede er gjort. Handlet til en ferdig lesing utløper ved neste innhenting.

## Kallene {#the-calls}

Alle kall som starter en operasjon, tar et nummer for callbacken, for eksempel `Loaded.callback()`, og returnerer straks en `AsyncOp`. I starten av en senere tick blir den tilhørende `@io`-håndtereren kalt med resultatet som en NBT-compound. Den inneholder `ok` og deretter `status`, `headers` og `body` for HTTP, `data` for filer og meldinger fra sockets, `rows` for SQL eller `error` hvis `ok` er usann. `IoResult` leser resultatet og legger innholdet fra `body` i `data`. Resultater som kommer i en tick der pluginen ikke har mer tid, venter til neste tick og går foran nyere. For socketer kan opptil 1 024 meldinger og 8 MiB vente på serveren. Utover det forkastes de, og loggen sier fra. Tabellen viser hvilken funksjon i `kit` du kan bruke for hvert kall.

Bare den globale instansen kan starte `async_udp_listen` og `async_tcp_listen`. De andre kallene virker også i en region. Prøver du å starte en operasjon uten riktig rettighet, får du `missing_capability`. Har pluginen allerede 256 operasjoner på gang, får du `denied`. Med `require-trusted-plugins=true` får pluginen fortsatt `files` og `sqlite` på forespørsel, men operatøren må gi `net_http`, `sockets`, `udp_listen` og `tcp_listen` i `plugins/capabilities.toml`.

| Kall | Hva det gjør | Mulige feil |
| --- | --- | --- |
| `async_http(request, callback)` | Sender en HTTP- eller HTTPS-forespørsel som en NBT-compound med `method` (`GET` hvis den mangler), `url`, `headers` (én compound med `name` og `value` per felt) og `body`. `kit.http` bygger den fra en `Request`. `redirects`, 10 hvis den mangler, er hvor mange omdirigeringer den følger, og med 0 er svaret selve omdirigeringen. Tidsgrensen er 30 sekunder, eller `timeout_ms` hvis det er mindre. Kallet feiler hvis svarinnholdet er større enn 16 MiB. Krever `net_http`. | `bad_argument` hvis URL-en ikke begynner med `http://` eller `https://`, inneholder mellomrom, forespørselen bruker `CONNECT`, eller en `GET` eller `HEAD` har innhold. Det samme gjelder om du setter `Host`, `Content-Length`, `Transfer-Encoding` eller `Connection` selv. Hosten setter disse feltene. |
| `async_file(op, path, data, callback)` | Bruk `FileOp` for å lese, skrive, legge til på slutten, slette eller liste navn under `plugins/<id>/files/`. Skriving erstatter hele filen. Både skriving og tilføying oppretter nødvendige mapper. En liste gir sorterte navn, ett per linje. `entries` gir også én linje for hver, med størrelsen i byte, eller -1 for en mappe, og når den sist ble endret, i millisekunder siden 1970, før navnet: `1532 1766390400000 house.nbt`. Lenker utelates. Bruk `kit.file`. Krever `files`. | `bad_argument` ved ukjent operasjon eller mer enn 16 MiB data. `denied` ved tom eller absolutt sti, mer enn 512 byte, en tom stidel, en stidel som slutter på `.` eller mellomrom, en stidel som er `.` eller `..`, et Windows-enhetsnavn som `NUL`, et NUL-tegn eller tegnene `\` og `:`. Hvis stien går gjennom en symbolsk lenke, kommer feilen i resultatet. Det gjør den også hvis stien har et navn som består av `.calcite-write-` og 32 heksadesimale sifre med små bokstaver. Serveren skriver først til en slik fil, og en liste tar den ikke med. |
| `async_sql(sql, params, callback)` | Kjører én SQL-setning med `?`-parametere mot pluginens egen database, `plugins/<id>/plugin.sqlite`. `params` er en NBT-liste av compound-tagger med én av `int`, `real`, `text` eller `blob`, eller ingen verdi for null. Tomme byte eller en NBT-sluttagg betyr at det ikke er noen parametere. `rows` bruker samme format. `last_insert_id` er ID-en til siste rad som ble satt inn. `kit.sql` tar verdier av typen `SqlValue`. Krever `sqlite`. | `bad_argument` ved tom setning, setninger over 1 MiB, `params` over 16 MiB eller over 1 024 parametere. `bad_layout` hvis `params` verken er tom, en NBT-liste eller en sluttagg. |
| `async_hash(request, callback)` | Hasher et passord med Argon2, BCrypt eller PBKDF2: en NBT-compound med `algorithm` (`argon2id`, `bcrypt`, `pbkdf2_sha256` og så videre), `password`, `salt`, `rounds` og `length`, og for Argon2 også `memory` i KiB, `lanes`, `secret` og `data`. Bytene kommer i `data`. `rounds` er passene til Argon2, iterasjonene til PBKDF2 og for BCrypt 2 opphøyd i kostnaden. BCrypt gir 24 byte, og en lagret hash beholder 23 av dem. Høyst 4 kjører samtidig, med 256 MiB til sammen, og de andre venter. Å vente på en med `async_wait` holder serveren igjen til den er ferdig. Krever ingen rettighet. | `bad_argument` for en forespørsel som ikke kan leses, et salt på under 8 byte for Argon2 eller noe annet enn 16 for BCrypt, mer enn 256 MiB, 16 lanes eller 8 GiB over alle passene, en BCrypt-kostnad over 18, eller mer enn 10 millioner iterasjoner. |
| `async_socket(kind, address, callback)` | Åpner en TCP-, UDP-, TLS- eller WebSocket-forbindelse (`kit.Socket`) til `host:port` eller en URL med `ws://` eller `wss://`. Hver mottatt melding gir et nytt resultat. TCP-data kommer i deler på opptil 16 MiB. UDP gir ett resultat per datagram fra adressen du åpnet mot. WebSocket gir hele meldinger. En WebSocket-melding over 16 MiB lukker socketen med en feil. TCP gir også ett resultat ved tilkobling, uten data, men med IP-adressen den koblet til i `address`. En TLS-socket er en kryptert TCP-socket, og serverens sertifikat, navn og datoer blir alltid kontrollert. Det første resultatet har `version`, `cipher` og `certificates`, serverens sertifikater i DER. Vil du stole på egne sertifikater i stedet for systemets, legger du dem i PEM etter et linjeskift i adressen. Når forbindelsen lukkes eller feiler, er `ok` usann i siste resultat. Bruk `kit.socket`. Krever `sockets`. | `bad_argument` hvis adressen ikke kan tolkes eller UDP-verten verken er en IP-adresse eller `localhost`. |
| `async_udp_listen(address, callback)` | Lytter etter UDP-datagrammer, fra en global callback på en aktiv server. Krever `udp_listen`. Første vellykkede svar bekrefter åpningen. Les senere grupper med `kit.udp_messages` og svar med `kit.udp_reply`. Vil du vite hvilken adresse hvert datagram er fra, setter du `from` etter et linjeskift i `address` og leser gruppene med `kit.udp_messages_from`. En avsender kan finne på den adressen. Ruten utløper etter rundt 1200 innsamlinger uten datagrammer. Godkjenn spillerne separat. Hver lytter husker inntil 1024 nylige motparter. Et datagram kan inneholde opptil 4096 byte. Hver innsamling tar opptil 256 meldinger og 262144 byte, inkludert 10 byte per melding. Overskytende datagrammer forkastes uten varsel. | `denied` ved opptak eller avspilling, eller ved mer enn 4 lyttere for én plugin. `bad_argument` uten lokal IP eller `localhost` og en port fra 1024 til 65535. |
| `async_tcp_listen(address, callback)` | Lytter etter TCP-tilkoblinger, fra en global callback på en aktiv server. Krever `tcp_listen` og en adresse operatøren [tillater](capabilities-and-budgets.md#which-ports-a-plugin-may-open). `address` er `vert:port`, med `*` for alle maskinens adresser og port 0 for en systemet velger. Det første resultatet sier at porten er åpen, med `address` og `port`. Hver tilkobling som kommer, gir lytteren et nytt resultat med `connection`, en egen `AsyncOp` med samme callback, og `address` og `port` den kommer fra. Det den sender, og at den tar slutt, er resultater av den operasjonen, som for en TCP-socket. En plugin kan ha 128 åpne, og flere må vente. Avbrytes lytteren, lukkes porten, mens tilkoblingene forblir åpne. En [omlasting](reloading.md) gir porten videre til den nye versjonen uten å lukke den. | `denied` for en adresse operatøren ikke tillater, og ved opptak eller avspilling. `bad_argument` hvis adressen ikke er en IP-adresse, `localhost` eller `*` med en port. En port som er opptatt, feiler i resultatet, og det gjør også en femte. |
| `async_send(op, data)` | Sender byte på en åpen socket. Bruk `kit.send_bytes`. | `bad_handle` hvis operasjonen ikke er en åpen socket, `stale_handle` når den er borte, og `not_found` for operasjoner som tilhører en annen plugin. `bad_argument` på en UDP-lytter for data som ikke er et svar `kit.udp_reply` kunne ha skrevet. `denied` så lenge 2 MiB venter på å bli sendt på en tilkobling som kom til en TCP-lytter. Send resten i en senere tick. |
| `async_start_tls(op, server, own_check)` | Fortsetter med TLS over en TCP-tilkobling pluginen har åpen, for en protokoll som begynner ukryptert og så bytter, som MySQLs eller `STARTTLS` i e-post. Kall den når serverens svar på byttet er lest. Socketen beholder handlen sin, og det neste resultatet sier at den er åpen igjen, med `version`, `cipher`, `certificates` og `checked`, eller hvorfor ikke, og da er den lukket. Den går aldri tilbake til ukryptert. `server` er navnet sertifikatet må gjelde for, med sertifikater som skal stoles på i stedet for systemets, etter et linjeskift. `own_check` sier at pluginen klarer seg uten Calcites kontroll, fordi den kontrollerer sertifikatet selv eller godtar et hvilket som helst. Det gjelder bare for en server på samme maskin eller på en privat adresse, etter hvor socketen faktisk er koblet til. Da er `checked` 0, og `address` sier hvor. Krever `sockets`. | `pending` før socketen er åpen, og mens den allerede er på vei: da gir `async_send` det også, og sender ingenting. `conflict` så lenge pluginen ikke har fått noe serveren har sendt. `bad_handle` for alt annet enn en TCP-tilkobling pluginen åpnet. `bad_argument` for en vert som ikke kan være en, eller sertifikater som ikke kan leses. Sier serveren mer før håndtrykket, mislykkes tilkoblingen, siden det kom ukryptert. |
| `async_result(op)` | Henter resultatet fra inndataloggen. `@io` leser det for deg. For en enkeltoperasjon er resultatet tilgjengelig til neste innsamling, for en socket til neste melding. Bruk `kit.result`. | `pending` før operasjonen er ferdig, `stale_handle` når den er borte, og `not_found` for operasjoner som tilhører en annen plugin. |
| `async_cancel(op)` | Avbryter en operasjon eller lukker en socket. Resultater som kommer senere, forkastes. Bruk `kit.cancel_io`. | `stale_handle` når operasjonen er borte, og `not_found` hvis den tilhører en annen plugin. |
| `async_wait(timeout_ms)` | Holder serveren igjen til en av pluginens operasjoner har et resultat eller en av dens socketer en melding, eller til tiden er ute, og sier hvilken. `async_result` leser det deretter, til pluginen venter igjen eller til neste innsamling. `@io` kalles ikke for det. Et resultat for en annen plugin blir liggende til innsamlingen. Bare den globale instansen til en WebAssembly-plugin, kall som når hele serveren, og håndterere av `"player_login"` kan vente. Krever [`hold_tick`](capabilities-and-budgets.md#plugins-that-may-be-slow), som begrenser hvor lenge. | `unsupported` i en native plugin. At tiden går ut, er ingen feil: `end` sier fra om det. |
| `between_ask()` | Ber om et `@on_between`-kall så snart det er tid [mellom to tick](#between-two-ticks). Å be en gang til før det kommer, endrer ingenting. | `unsupported` uten `between_ticks = true` i `plugin.toml`. |
| `between_left()` | Hvor mange mikrosekunder turen mellom to tick fortsatt kan ta. I et tick: hvor lenge pluginen kan fortsette med [arbeid som kan vente](#work-that-can-wait). | |

Alle plugins deler tråden som kjører setningene, så hver setning kan bruke 500 ms CPU-tid og ta 5 sekunder totalt. En som går over en av grensene, mislykkes med `interrupted`. I en transaksjon sender du `ROLLBACK` etterpå. Har SQLite allerede rullet den tilbake, mislykkes det uten å gjøre skade.

Databasen til en plugin er begrenset til sin egen fil, så `ATTACH`, `VACUUM` og pragmaer mislykkes. Bare `PRAGMA journal_mode = WAL`, sendt alene og uten parametere, slipper gjennom. Den gir databasen en write-ahead-logg, som gjør små skrivinger mye raskere, og svarer med én rad, `wal`. Filen beholder loggen fra da av, så det holder å be om den én gang. Å be om den på nytt gjør ingen skade, og en plugin kan ikke slå den av. Et strømbrudd kan da føre til at de siste skrivingene går tapt, men det skader ikke databasen. Setningen mislykkes i en transaksjon og mens et annet program bruker filen, og da fortsetter databasen som før. En eldre server avviser den alltid.

Med loggen ligger de nyeste skrivingene i `plugin.sqlite-wal` til SQLite flytter dem til `plugin.sqlite`. Etter én stor transaksjon beholder loggen den størrelsen til pluginen lastes ut eller serveren stopper. Stopp serveren før du kopierer databasen for hånd eller åpner den i et annet program. Kopier av de to filene fra ulike tidspunkter passer ikke sammen, og et annet program kan fjerne loggen mens serveren fortsatt skriver til den. Etter et krasj kan loggen inneholde de siste skrivingene, så kopier begge filene.

`async_send`, `async_result` og `async_cancel` gir disse feilene med en gang, også i en region, og alle tre gir `bad_handle` for et handle som ikke viser til en operasjon. Det en region ber om, skjer ved barrieren, men pluginens kall ser det før det: kallet selv med en gang, og alle senere kall når det har lyktes. En operasjon som ble startet i denne ticken, er `pending`, en socket som ble åpnet i denne ticken, godtar sendinger, og en avbrutt operasjon gir `stale_handle`. Hvis en socket er lukket når barrieren kommer, forkastes sendingene som ventet på den, og serveren logger en advarsel.

## Mellom to tick {#between-two-ticks}

Vanligvis venter et resultat til neste tick starter. Ti spørsmål som hver trenger svaret på det forrige, tar derfor ti tick. Med `between_ticks = true` i `plugin.toml` får en plugin resultater også mellom to tick, så snart de kommer, og det den da ber om, sendes med en gang.

Etter `@io`-funksjonene kaller serveren pluginens `@on_between`-funksjon, `fn name(ctx: GlobalCtx)`, hvis den har en. Pluginen kan også be om det kallet selv med `between_ask`.

- Én tur, altså `@io`-funksjonene og `@on_between` til sammen, kan ta 10 ms, og `between_left` sier hvor mye som er igjen. Alle plugins har til sammen 30 ms mellom to tick. Det en tur bruker for mye, trekkes fra de neste.
- Serveren behandler spillernes pakker mellom to turer, så verdenen kan ha endret seg siden sist. Oppgaver, datagrammer til en UDP-lytter og en tilkobling til en TCP-port som ikke har andre åpne, kommer fortsatt med ticken.
- En server der tickene tar alle sine 50 ms, har ingen tid mellom dem. Da kommer resultatene når neste tick starter, som uten nøkkelen.

### Arbeid som kan vente {#work-that-can-wait}

En plugin som har mye å regne ut, kan gjøre det i steg og se på `between_left` etter hvert av dem. Mellom to tick er det det som er igjen av turen. I et tick er det det som er igjen av de 5 ms som alle plugins til sammen har til slikt arbeid, så det går litt framover også på en server som ikke har tid mellom tickene. Ved 0 sparer pluginen resten til senere og ber om en tur med `between_ask`. Før det første ticket, og mens pluginen lastes, lastes på nytt eller avsluttes, er det i stedet opptil 10 sekunder. I et tick som har vart i ett sekund, er det 0.

## Opptak og avspilling {#recording-and-replay}

Ved hver innhenting (`ServiceHost.cut`) der det finnes operasjoner som ikke er ferdige, lagrer en `Link` som tar opp, en `PLUGIN_IO`-bunt, også når den er tom. Oppføringene inneholder handlet til operasjonen, det kodede resultatet og et sluttflagg, sortert etter handle. Ved avspilling kobles de samme operasjonene sammen etter handle, og buntene leveres på de samme tidspunktene uten at filen leses på nytt.

Hold opptakene for deg selv. De kan inneholde hele filinnholdet og feilmeldinger, selv om pluginen bare logger hvor mange bytes den leste.

Se [API-referansen for async](api/async.md).
