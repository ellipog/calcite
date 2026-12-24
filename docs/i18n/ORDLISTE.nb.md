# Ordliste og stilguide for norsk (bokmål)

Sist oppdatert 17. desember 2026.

**Hovedmønster:** Vi bruker engelske gamer- og teknikkord der spillere og serveradminer faktisk bruker dem (chunk, seed, render distance, hot restart, item, plugin, benchmark). Hverdagsbegreper skrives på vanlig norsk (sikkerhetskopi, omstart, oppdatering, innstillinger).

Dette gjelder for all norsk tekst i Calcite: meldinger i spillet og konsollen (`src/server/i18n.calx`), nettsiden (`site/src/lib/i18n/*-nb.ts`, `settings-docs.ts`) og dokumentasjonen (`docs/i18n/nb/`).

Grunnregelen er å skrive slik en norsk Minecraft-spiller faktisk snakker. Vi bruker ordene fra den norske utgaven av Minecraft når de er i vanlig bruk, for eksempel «hviteliste», «Oververdenen», «Enden» og «blokk». Når nesten alle sier det engelske ordet, beholder vi det: «chunk», «seed», «mob» og «plugin». Kilden for Minecrafts egne ord er `minecraft/lang/no_no.json` fra Minecraft 26.4.

---

## Del 1: Stilregler

### 1. Bruk «du», og skriv direkte
Vi snakker til én spiller eller én serveradmin. Eieform står etter ordet: «språket ditt», ikke «ditt språk».

| Engelsk | ✗ Ordrett | ✓ Naturlig |
|---|---|---|
| Your language is {name} | Ditt språk er {name} | Språket ditt er {name} |
| Your flying speed is {times} times vanilla's | Din flygehastighet er {times} ganger vanillas | Du flyr {times} ganger så fort som i vanilla |

### 2. Bytt ut semikolon med vanlige setninger
Engelske logger setter ofte to setninger sammen med semikolon. På norsk deler vi dem opp, eller binder dem sammen med «så» eller «og».

| Engelsk | ✗ | ✓ |
|---|---|---|
| Server is empty; restarting into staged update {tag} | Server er tom; restarter inn i iscenesatt oppdatering {tag} | Ingen er pålogget, så serveren starter på nytt med oppdateringen {tag} |
| Previous restart finished; hot-restarting into staged update {tag} | Forrige omstart ferdig; hot-restarter inn i iscenesatt … | Forrige omstart er ferdig. Bytter til oppdateringen {tag} med hot restart |

### 3. Bruk verb, ikke lange substantivkjeder
Vi unngår «substantivsyke». Skriv hva som skjer.

| Engelsk | ✗ | ✓ |
|---|---|---|
| Pre-upgrade backup failed ({why}); aborting upgrade (use --no-backup to skip) | Pre-oppgraderings-sikkerhetskopiering feilet ({why}); avbryter oppgradering … | Klarte ikke å ta sikkerhetskopi før oppgraderingen ({why}), så oppgraderingen er avbrutt. Bruk --no-backup for å hoppe over sikkerhetskopien |
| Update check failed: {why} | Oppdateringssjekk feilet: {why} | Klarte ikke å se etter oppdateringer: {why} |

### 4. Skriv sammensatte ord i ett ord
Vi unngår særskriving. Står et kodenavn, en forkortelse eller et tall i ordet, setter vi bindestrek.

| ✗ | ✓ |
|---|---|
| Calcite server, TPS en, Calx plugins | Calcite-serveren, TPS-en, Calx-plugins |
| Pregen radius satt til {shown} | Radius for forhåndsgenerering er satt til {shown} |
| server språk | serverspråk |

### 5. Rør aldri plassholdere og kode
Disse skal stå nøyaktig som i originalen: `{name}`, `{ms}`, kommandoer (`/pregen`, `/language`), innstillingsnøkler (`hot-restart`, `eula=true`), filnavn, stier og flagg (`--no-backup`). Plassholderne kan flyttes dit de passer i den norske setningen.

| Engelsk | ✓ |
|---|---|
| Pregen center set to the world's spawn, {x}, {z} | Midtpunktet for forhåndsgenerering er flyttet til spawn, {x}, {z} |
| The first run stops. If you agree to Minecraft's EULA, set eula=true in eula.txt and start Calcite again. | Første oppstart stopper av seg selv. Godtar du Minecrafts EULA, skriver du eula=true i eula.txt og starter Calcite på nytt. |

### 6. Bruk norsk tallformat
Desimaltall får komma, og tusentall får mellomrom (hardt mellomrom i kode). Det skal være mellomrom før % og før enheter. De tidligere oversettelsene beholdt engelsk tallformat. Det gjør vi ikke.

| Engelsk | ✓ |
|---|---|
| 3,725 chunks in 3.2 s | 3 725 chunker på 3,2 s |
| 1,771.6 chunks a second | 1 771,6 chunker i sekundet |
| 98.4% | 98,4 % |

Tall som programmet setter inn via `{n}` formateres i koden. På nettsiden skjer det automatisk med `Intl` (`nb-NO`).

### 7. Bøy riktig i entall og flertall
Engelsk klarer seg ofte med én form, men norsk trenger både entall og flertall. Bruk egen tekst for 1.

| Engelsk | ✓ (1) | ✓ (flere) |
|---|---|---|
| {n} quarantined after crashing the server: | 1 ting er satt i karantene fordi den krasjet serveren: | {n} ting er satt i karantene fordi de krasjet serveren: |
| {n} lines copied | 1 linje kopiert | {n} linjer kopiert |

### 8. Bruk norsk stor forbokstav
Bare første ord og egennavn får stor bokstav, også i titler, menyer og knapper. Språknavn har liten forbokstav i løpende tekst, men i språkvelgeren står det «Norsk».

| Engelsk | ✗ | ✓ |
|---|---|---|
| Benchmark Results and Method | Ytelsestest Resultater Og Metode | Resultater og metode |
| Moving a vanilla world | Flytte En Vanilla Verden | Flytt en vanilla-verden |

### 9. Vær kort og vennlig, ikke stiv
Unngå «vennligst», «feilet», «Det oppstod en feil» og «grunnet». Skriv heller «klarte ikke», «kunne ikke» og «fordi».

| Engelsk | ✗ | ✓ |
|---|---|---|
| Nightly builds only. Back up your world before opening it. | Kun nattlige bygg. Vennligst sikkerhetskopier din verden før åpning. | Bare nightly-versjoner foreløpig. Ta sikkerhetskopi av verdenen før du åpner den. |
| Copy failed: the browser denied access | Kopiering feilet: nettleseren nektet tilgang | Fikk ikke kopiert, fordi nettleseren ikke ga tilgang |

### 10. Bruk norsk typografi
| Engelsk | Norsk |
|---|---|
| "quotes" | «anførselstegn» (inni dem: ‘ ’) |
| em dash — like this | tankestrek med mellomrom – slik |
| Search… | Søk … (med mellomrom før ellipsen når den står alene etter et ord, ellers «…») |
| Dec 13, 2026 | 13. desember 2026 |

---

## Del 2: Ordliste

**Begrunnelse** er bare med der valget ikke er opplagt.
MC = ordet som brukes i den norske utgaven av Minecraft (`no_no`).

### Minecraft og spillet

| Engelsk | Norsk | Begrunnelse |
|---|---|---|
| chunk | chunk – chunken – chunker – chunkene | MC bruker både «verdensbit» og «verdensstykke», altså ikke ett fast ord. Spillere sier «chunk». |
| tick / ticks | tick – ticken – tick – tickene | MC har «tikk». Spillere og serveradminer sier «tick». Forkortelsene TPS og MSPT bruker uansett «tick». Sammensetninger får bindestrek: tick-tid, tick-fasene, væske-tick. |
| TPS, MSPT | TPS, MSPT | Forkortelsene beholdes. |
| vanilla | vanilla (liten v, også i sammensetninger: vanilla-verden) | Det er etablert sjargong. «Standard-Minecraft» blir tungt og upresist. |
| seed | seed – seedet – seeder – seedene | MC har «frøtall», men nesten ingen sier det. |
| deepslate | dypskifer | MC |
| render distance | render distance | Det spillere sier. MCs «skildringsvidde» brukes ikke. |
| simulation distance | simulation distance | Følger render distance. |
| world | verden – verdenen – verdener – verdenene | MC. Bestemt form er alltid «verdenen» (ikke «verda» eller «verden»). |
| world generation, worldgen | verdensgenerering | |
| Overworld / the Nether / the End | Oververdenen / Nether / Enden | MC |
| dimension | dimensjon | |
| biome | biom – biomer | |
| structure | struktur | MC |
| block | blokk | MC |
| item | item – itemet – items – itemene | Det spillere sier. |
| advancement(s) | advancement – advancementen – advancements – advancementene | Det spillere sier, ikke MCs «fremskritt». |
| enchant / enchantment | enchante – enchanter – enchantet / enchantment – enchantments | Det spillere sier, ikke «fortrylle». |
| summon | summone – summoner – summonet | Følger kommandoen /summon. |
| loot / loot table | loot / loot table – loot tables | Det spillere sier. |
| carvers / features (verdensgenerering) | carvers / features | Navnene på trinnene i verdensgenereringen. «Feature» i betydningen funksjon i programvare blir «funksjon». |
| entity | entitet | MC sier «enhet», men det kan forveksles med «enhet» i betydningen apparat eller måleenhet. |
| mob / mobs | mob – mobs | MC sier «monster» eller «skapning», men mobs er det spillere sier. Det dekker også fredelige dyr, som «monster» ikke gjør. |
| spawn (noun), world spawn | spawn, spawnpunkt | MC bruker «startpunkt», men spillere sier «spawn». |
| spawn (verb) | spawne – spawner – spawnet | |
| world border | world border | Endret: spillere sier «world border», ikke MCs «verdensbarriere». |
| player | spiller | |
| joined / left the game | kom inn / forlot spillet | MC: «logget seg på», «forlot spillet». «Kom inn» er kortere. |
| game mode | spillmodus | MC |
| Survival / Creative / Adventure / Spectator | survival / creative / adventure / spectator | Endret: spillere sier «survival» og «creative», ikke «overlevelse» og «kreativ». |
| hardcore | hardcore | MC har «Hardbarket», men det ordet bruker ingen. |
| superflat | superflat | MC |
| redstone | redstone | MC |
| command block | kommandoblokk | |
| datapack | datapack – datapacken – datapacks | Endret: spillere sier datapack. |
| resource pack | resource pack | Endret, samme grunn som datapack. |
| game rule | gamerule | Endret: følger kommandoen /gamerule. |
| chat (noun) / signed chat | chat / signert chat | MC har «nettprat», som ingen bruker. |
| teleport | teleportere | |
| flying speed | flyhastighet | |
| lighting | lys, lysberegning (motoren) | |
| terrain | terreng | |
| Minecraft: Java Edition | Minecraft: Java Edition | Produktnavnet oversettes ikke. |
| client | klient | |
| online mode | online-modus | |
| EULA | EULA (Minecrafts lisensavtale) | Forklaringen i parentes står bare første gang i hver tekst. |

### Server og drift

| Engelsk | Norsk | Begrunnelse |
|---|---|---|
| server | server – serveren – servere | |
| whitelist | hviteliste – hvitelisten | Vanlig i den norske utgaven av Minecraft. |
| operator / op | operatør (op) | MC: «serveroperatør». |
| kick | kicke – kicket | Endret: spillere sier «kicke». |
| ban | banne – bannet | Endret: «bannlyse» er stivt. |
| restart | omstart (subst.) / starte på nytt (verb) | |
| hot restart | hot restart (verb: gjøre en hot restart) | Teknisk ord som brukes som det er. Nøkkelen `hot-restart` står uendret. |
| crash | krasj (subst.) / krasje (verb) | MC |
| crash report | krasjrapport | |
| quarantine / quarantined | karantene / satt i karantene | |
| rescue | redning (rescue-journalen) | Gjelder lagring som reddes etter en feil. |
| backup | sikkerhetskopi – sikkerhetskopien; «ta sikkerhetskopi» | Hverdagsbegrep, skrives på norsk. Flagget `--no-backup` står uendret. |
| rollback / roll back | rollback / rulle tilbake | Endret: «tilbakerulling» er stivt. |
| update (Calcite) | oppdatering / oppdatere | Gjelder ny versjon av Calcite. |
| upgrade (Minecraft version) | oppgradering / oppgradere | Gjelder ny Minecraft-versjon. Skillet mellom de to ordene beholdes slik det er i originalen. |
| downgrade | nedgradere | |
| staged (update) | lagt klar | «Iscenesatt» er en ordrett oversettelse. |
| probation | prøvetid | |
| nightly build | nightly-versjon, nightly | Endret: teknisk ord som brukes som det er. |
| build (noun) | versjon (for brukere) / bygg (i utviklerdokumentasjon) | |
| release | utgivelse | |
| binary | programfil (for brukere) / binærfil (i utviklerdokumentasjon) | |
| download | last ned / nedlasting | |
| pregen, pregenerate | forhåndsgenerering / forhåndsgenerere | Kommandoen `/pregen` står uendret. |
| radius / center / shape / pattern | radius / midtpunkt / form / mønster | |
| proxy / forwarding | proxy / videresending | |
| port, address | port, adresse | |
| login throttle | innloggingsgrense | |
| console | konsoll | |
| log / logs | logg – loggen – logger | |
| dashboard (console) | dashboard | Endret: følger nøkkelen `console-dashboard`. |
| settings / properties | innstillinger / `calcite.properties` | |
| packet | pakke (nettverkspakke) | MC |
| thread / core | tråd / kjerne | |
| memory / heap | minne / heap | |
| process | prosess | |
| profiler / profiling | profiler (nav: «Profiler») / profilering | Endret: teknisk ord. |
| benchmark(s) | benchmark – benchmarken – benchmarks | Teknisk ord. |
| lag spike(s) | lag spike – lag spikes | Det serveradminer sier. |
| exception | unntak – unntaket – unntak – unntakene | Vanlig norsk ord. Ordrett loggtekst som `Internal Exception` står uendret. |
| vanilla parity | samsvar med vanilla | |
| oracle rig | orakelriggen | Prosjektets eget navn, bare tilpasset norsk. |
| journal | journal | |

### Utvikling og plugins

| Engelsk | Norsk | Begrunnelse |
|---|---|---|
| plugin(s) | plugin – pluginen – plugins – pluginene | Språkrådet foreslår «programtillegg», men det bruker ingen i Minecraft-miljøet. |
| native (plugin) | native | Dette er etablert utviklerord. Første gang står forklaringen i parentes: «kjører direkte på maskinen». |
| sandbox / sandboxed | sandbox / i sandbox | Endret: teknisk ord. |
| trusted (plugin) | klarert | Brukes om plugins og native kode som serveren stoler på. Ikke «betrodd». |
| host API | host-API-et | Endret: teknisk ord. |
| capability / capabilities | rettighet – rettigheten – rettigheter – rettighetene | Vanlig norsk ord. Nøkler og filer som `capabilities = [...]` og `plugins/capabilities.toml` står uendret. |
| SDK, API, WASM, Calx | uendret | |
| docs / documentation | dokumentasjon | |
| guide | guide | Endret: «guide» er vanlig norsk. |
| source code | kildekode | |
| commit, pull request, fork | commit, pull request (PR), fork | Det er etablerte Git-ord. |
| license | lisens | |
| open source | åpen kildekode | |
| contribute | bidra | |

### Nettsiden (knapper og menyer)

| Engelsk | Norsk |
|---|---|
| Download | Last ned |
| Docs | Dokumentasjon |
| Search | Søk |
| copy / copied | kopier / kopiert |
| Reset | Tilbakestill |
| Run | Kjør |
| Pause / Resume | Pause / Fortsett |
| Cancel | Avbryt |
| Settings / Options | Innstillinger |
| See more | Vis mer |
| menu / close | meny / lukk |
| Language | Språk |
| Skip to content | Hopp til innholdet |
| Not an official Minecraft product … | Ikke et offisielt Minecraft-produkt. Ikke godkjent av eller tilknyttet Mojang eller Microsoft. |

---

## Del 3: Tekniske valg (til koden)

| Hva | Valg | Begrunnelse |
|---|---|---|
| Språkkode i Calcite | `nb` (`Locale.Nb`), BCP-47 `nb-NO` | Bokmål |
| Minecraft-klientkode | `no_no` | Fra og med Minecraft 26.4 heter bokmål `no_no` i spillet (`nb_no` finnes ikke lenger). |
| Nynorsk-klient (`nn_no`) | faller tilbake til `nb` | Det er nærmere for spilleren enn engelsk. |
| `language=`-innstillingen | godtar `nb`, `no`, `nb-NO`, `no-NO` | |
| URL på nettsiden | `/nb/…` | |
| Mappe for dokumentasjon | `docs/i18n/nb/` | |
| Navn i språkvelgeren | «Norsk» / kort: «NO» | |

---

## Endringslogg

**13.12.2026, første gjennomgang:** render distance, hot restart, item og benchmark beholdes på engelsk. Backup blir «sikkerhetskopi». Plugin beholdes som «plugin». Uendret: chunk, tick, seed, mob, entitet og norsk tallformat.

**Justert i samme retning (engelsk gamer- og teknikkord):** simulation distance, world border, survival/creative/adventure/spectator, datapack, resource pack, gamerule, kicke, banne, rollback, nightly, dashboard, profiler, sandbox, host-API og guide.

**Bevisst beholdt på norsk:** hviteliste, omstart, krasj, karantene, oppdatering/oppgradering, verden, blokk, spawn (allerede engelsk) og innstillinger.

**17.12.2026, andre gjennomgang:** advancements, enchante, summone, lag spikes, carvers, features og loot beholdes på engelsk. Capability blir «rettighet», og exception blir «unntak». Sammensetninger med tick skrives med bindestrek (tick-tid). Bestemt form av verden er «verdenen». Eksempler på konsollutskrift i den norske dokumentasjonen viser de norske meldingene.

**23.12.2026:** seed er intetkjønn (seedet), deepslate heter dypskifer som i MC, og trusted er «klarert» overalt.
