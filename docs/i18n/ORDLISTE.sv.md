# Ordlista och stilguide för svenska

Senast uppdaterad 21 december 2026.

**Grundmönster:** Vi använder engelska spel- och teknikord där spelare och serveradministratörer faktiskt använder dem (chunk, seed, tick, plugin, benchmark, hot restart). Vardagliga begrepp skrivs på vanlig svenska (säkerhetskopia, omstart, uppdatering, inställningar).

Det här gäller all svensk text i Calcite: meddelanden i spelet och konsolen (`src/server/i18n.calx`), webbplatsen (`site/src/lib/i18n/*-sv.ts`, `settings-docs.ts`, `profile.ts`, `profile-charts.ts`) och dokumentationen (`docs/i18n/sv/`).

Grundregeln är att skriva som en svensk Minecraft-spelare faktiskt pratar. Vi använder orden från den svenska utgåvan av Minecraft (`sv_se`) när de är i allmänt bruk, till exempel ”vitlista”, ”Övervärlden”, ”föremål”, ”framsteg” och ”block”. När nästan alla säger det engelska ordet behåller vi det: ”chunk”, ”seed”, ”plugin” och ”spawn”.

---

## Del 1: Stilregler

### 1. Skriv ”du”, och skriv direkt
Vi talar till en spelare eller en serveradministratör.

| Engelska | ✗ Ordagrant | ✓ Naturligt |
|---|---|---|
| Your language is {name} | Ditt språk är {name} | Ditt språk är {name} (går bra) / Du har {name} som språk |
| Your flying speed is {times} times vanilla's | Din flyghastighet är {times} gånger vanillas | Du flyger {times} gånger så snabbt som i vanilla |

### 2. Ersätt semikolon med vanliga meningar
Engelska loggar binder ofta ihop två meningar med semikolon. På svenska delar vi upp dem, eller binder ihop dem med ”så” eller ”och”.

| Engelska | ✗ | ✓ |
|---|---|---|
| Server is empty; restarting into staged update {tag} | Servern är tom; startar om in i förberedd uppdatering {tag} | Ingen är inloggad, så servern startar om med uppdateringen {tag} |

### 3. Använd verb, inte långa substantivkedjor

| Engelska | ✗ | ✓ |
|---|---|---|
| Update check failed: {why} | Uppdateringskontroll misslyckades: {why} | Det gick inte att söka efter uppdateringar: {why} |

### 4. Skriv sammansatta ord i ett ord
Inga särskrivningar. Står ett kodnamn, en förkortning eller en siffra i ordet använder vi bindestreck.

| ✗ | ✓ |
|---|---|
| Calcite servern, Calx plugin | Calcite-servern, Calx-plugin |
| server språk | serverspråk |
| Pregen radie | radien för förgenerering |

### 5. Rör aldrig platshållare och kod
Dessa ska stå exakt som i originalet: `{name}`, `{ms}`, kommandon (`/pregen`, `/calcite language`), inställningsnycklar (`hot-restart`, `eula=true`), filnamn, sökvägar, flaggor (`--no-backup`), API-namn, exempel, länkmål och ankare. Platshållarna får flyttas dit de passar i den svenska meningen. Rubriker i dokumentationen behåller det engelska ankaret med `{#...}`.

### 6. Använd svenskt talformat
Decimaltal får kommatecken, och tusental skiljs med mellanslag (hårt mellanslag i koden). Mellanslag före % och före enheter. Koden delar formatering med norskan (`nb_group`, `display_number`, `spacesUnits`).

| Engelska | ✓ |
|---|---|
| 3,725 chunks in 3.2 s | 3 725 chunkar på 3,2 s |
| 1,771.6 chunks a second | 1 771,6 chunkar per sekund |
| 98.4% | 98,4 % |
| 5 h | 5 h (timmar förkortas ”h”) |

### 7. Böj rätt i singular och plural
Använd egen text för 1.

| Engelska | ✓ (1) | ✓ (flera) |
|---|---|---|
| {n} lines copied | 1 rad kopierad | {n} rader kopierade |

### 8. Stor bokstav bara först
Bara första ordet och egennamn får stor bokstav, även i rubriker, menyer och knappar. Språknamn skrivs med liten bokstav i löpande text (”svenska”), men i språkväljaren står det ”Svenska”.

### 9. Var kort och vänlig, inte stel
Undvik ”vänligen”, ”ett fel har inträffat” och ”på grund av”. Skriv hellre ”det gick inte att”, ”kunde inte” och ”eftersom”.

### 10. Svensk typografi

| Engelska | Svenska |
|---|---|
| "quotes" | ”citattecken” (samma tecken i båda ändar) |
| em dash — like this | tankstreck med mellanslag – så här |
| Dec 13, 2026 | 13 december 2026 |

---

## Del 2: Ordlista

### Minecraft och spelet

| Engelska | Svenska | Kommentar |
|---|---|---|
| chunk / chunks | chunk / chunkar (chunken, chunkarna) | Det spelarna säger |
| block | block | MC |
| item | föremål | MC |
| mob | mobb / mobbar | MC |
| entity | entitet | |
| advancement | framsteg | MC |
| whitelist | vitlista | MC; inställningen heter fortfarande `white-list` |
| operator / op | operatör / op | |
| the Overworld / the Nether / the End | Övervärlden / Nether / End | MC |
| world border | världsgräns | MC |
| render distance / view distance | renderingsavstånd | MC |
| simulation distance | simuleringsavstånd | MC |
| spawn point | spawnpunkt | |
| survival / creative | överlevnad / kreativt läge | MC |
| data pack | datapaket | MC |
| ore / fake ore | malm / falsk malm | |
| lag spike | lagspik | |
| tick / TPS / MSPT | tick / TPS / MSPT | |

### Server och drift

| Engelska | Svenska | Kommentar |
|---|---|---|
| server | server (servern, servrar) | |
| backup | säkerhetskopia | |
| restart / hot restart | omstart / hot restart | |
| rollback | återställning | |
| update / upgrade | uppdatering / uppgradering | |
| settings / configuration | inställningar | |
| pregenerate / pregen | förgenerera / förgenerering | Kommandot heter `/pregen` |
| online mode / offline mode | onlineläge / offlineläge | |
| proxy / forwarding | proxy / vidarebefordran | |
| console / dashboard | konsol / panel | |
| log / logs | logg / loggar | |
| recording / replay | inspelning / uppspelning | |
| profiler / profiling | profilerare / profilering | |
| crash | krasch | |
| quarantine | karantän | |
| hosting panel | hostingpanel | |
| image (Docker) | avbildning | |
| nightly build | nightly-version | |

### Pluginer och katalog

| Engelska | Svenska | Kommentar |
|---|---|---|
| plugin / plugins | plugin / pluginer (pluginen, pluginerna) | |
| store / catalog | butik / katalog | |
| featured | utvalda | |
| callback | återanrop | |
| trusted / sandbox | betrodd / sandlåda | |
| capability | behörighet | |
| permission | behörighet | |
| host API | värd-API | ”API:t” i bestämd form |
| ID | id (id:t) | |
| task / scheduled task | uppgift / schemalagd uppgift | |
| event | händelse | |
| hot reload | hot reload | |

### Kategorier i katalogen

| Engelska | Svenska |
|---|---|
| Admin | Administration |
| Chat | Chatt |
| Economy | Ekonomi |
| Gameplay | Spelmekanik |
| Library | Bibliotek |
| Minigames | Minispel |
| Protection | Skydd |
| Utility | Verktyg |
| World | Värld |
| Other | Övrigt |
