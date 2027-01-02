---
title: Leverandører
description: Alle spillsystemer en plugin kan erstatte, som verdensgenerering, kamp og loot, med kallene hvert av dem får.
---

# Leverandører

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

En plugin registrerer seg som leverandør med `provider_claim` for ett mål eller alle, slik at den kan legge et lag rundt spillsystemet eller erstatte det. Hosten kaller pluginens `calcite_v1_on_call` med `CallKind.provider` og handlet til registreringen. Inndataene begynner med operasjons-ID-en som en `u32` i little-endian-format. Pluginen setter utdataene med `invocation_output`. Ved innpakking kaller pluginen `provider_call_next`. Ved erstatning kan den kalle `provider_call_vanilla`. Hvis to plugins erstatter samme mål for en eksklusiv leverandør, vinner den med høyest prioritet med mindre `plugins/overrides.toml` sier noe annet. Konflikten logges og meldes til operatørene i chatten.

## worldgen

Genererer chunker for en dimensjon på egne arbeidstråder, enten samlet eller trinnvis. Hvis du erstatter ett trinn, håndterer vanilla resten.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | worldgen | `worldgen` | ja |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `stage` | 0 | Kjører ett `WorldgenStage` for en chunk. | Operasjons-ID-en. Les chunken med `worldgen_stage` og seksjonene med `worldgen_section_read`. | For `structure_starts` returnerer du en NBT-liste med startcompounder i lagringsformatet via `invocation_output`. Ugyldige startpunkter gjør at hele resultatet avvises. For `complete` returnerer du 16 biom-ID-er (u32 little-endian, X varierer før Z) for utelatte luftseksjoner. Skrevne seksjoner har 64 egne ID-er (X, deretter Z, så Y), én per kube på 4 × 4 × 4 blokker. Andre trinn returnerer ingenting. Skriv seksjoner, høydekart, entiteter og blokkentiteter med funksjonene for verdensgenerering. |
| `spawn_position` | 1 | Velger verdenens spawnpunkt. | Operasjons-ID-en, deretter verdenens handle som en `u64` i little-endian-format. | En `BlockPos`. |
| `locate_structure` | 2 | Finner nærmeste struktur for `/locate`. | Operasjons-ID-en, deretter et NBT-objekt: `structure`, ID-en eller `#`-taggen det ble spurt etter, `structures`, en liste med ID-ene den står for, og `from` som en int-tabell med X, Y og Z. | En `BlockPos`, eller ingenting hvis ingen er innenfor rekkevidde. |
| `init` | 3 | Velges med `provider_claim_ops`. Kjører første gang en kopi hos en genereringsarbeider bruker registreringen. Inndata for trinnet får bufferdataene etter operasjons-ID-en. | Operasjons-ID-en, rå seed som `i64`, minste Y og høyde som `i32`, alt i little-endian, etterfulgt av verdens-ID-en i UTF-8. | Opptil 64 KiB med uforanderlige bufferdata via `invocation_output`. |
| `shutdown` | 4 | Velges sammen med `init`. Kjører når en ferdig initialisert arbeiderkopi tas ut av bruk, med mindre leverandøren er slått av. | Operasjons-ID-en etterfulgt av bufferdataene. | Ingenting. |
| `locate_biome` | 5 | Finner det nærmeste av biomene for `/locate biome`. | Operasjons-ID-en, deretter et NBT-objekt: `biomes` som en liste med ID-er og `from` som en int-tabell med X, Y og Z. | En `BlockPos`, eller ingenting hvis det ikke finnes noe innen rekkevidde. |
| `base_height` | 6 | Gir høyden på generatorens terreng i en hvilken som helst kolonne, som vanilla tilpasser strukturene sine til. Kjører på arbeidstråder for chunks og må bare avhenge av seeden, innstillingene og posisjonen. | Operasjons-ID-en, deretter verdenens handle som `u64`, blokkens X og Z som `i32` og `Heightmap` som `u32`, alle i little-endian-format, og til slutt hurtigbufferens byte for en registrering med `init`. | Y-en over den høyeste blokken som teller, som `i32` i little-endian-format. |

## chunk_storage

Det eldre ABI-et for hele chunker. Det kan ikke åpne en verden med fast lagringsformat. Bruk `storage_claim` for å tilby et format det kan forhandles om.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | worldgen | `dynamic_worlds` | ja |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `load` | 0 | Laster inn en chunk. | Operasjons-ID-en, deretter chunkens X og Z som `i32`-verdier i little-endian-format. | Chunkens NBT slik Anvil lagrer den, eller ingenting hvis chunken ikke finnes. |
| `save` | 1 | Lagrer en chunk. | Operasjons-ID-en, chunkens X og Z som `i32`-verdier i little-endian-format, deretter chunkens NBT. | Ingenting. |
| `flush` | 2 | Sørger for at alle lagringer hittil er varige før serveren melder at verdenen er ferdig lagret. | Operasjons-ID-en. | Ingenting. |

## mob_ai

AI for en mobtype, delt i to faser slik at den første kan kjøre parallelt i regioner med mange mobs (CAL-1561). Når en plugin erstatter typen, kjører `sense` og `act` i stedet for målene eller hjernens tick. Vanilla står fortsatt for bevegelse og kjøretøy. Med `wrap` legger pluginen et lag rundt typens AI. Hvert lag sender operasjonen videre med `provider_call_next` eller `provider_call_vanilla`, som beskrevet i avsnittet om lag i leverandørguiden. `*`, andre typer enn mobs og typer uten støttet AI-planlegger gir `unsupported`. For hjernestyrte mobs kan du bruke `brain_sensor_edit` og `brain_behavior_edit` til å endre den innebygde planen uten å overta AI-en. `[mob_ai]` i `plugins/overrides.toml` velger blant plugins som reserverer samme type. `goal` kjører mål som plugins legger til med `goal_add` i tillegg til typens egne, uten registrering.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | region | `providers` | ja |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `sense` | 0 | Leser verdenen uten å endre den, før noen entiteter flytter seg i denne ticken. Kjøres for alle reserverte mobs i regionen i tick-rekkefølge, eventuelt på flere tråder samtidig. `block_get`, `blocks_read` og `world_top_y` leser blokkene slik de er før noen entiteter flytter seg. Funksjoner som gjør endringer, gir `wrong_phase`. `random_u64` og `random_bytes` bruker en strøm med seed basert på verdenens seed, pluginen, moben, spilltiden og operasjonen, uavhengig av alle tilfeldighetskilder i vanilla. | Operasjons-ID-en, deretter mobens `EntitySnapshot`. | Opptil 4 KiB med tilstand som hosten tar vare på og gir til `act` i denne ticken. |
| `act` | 1 | Gir moben ordrer når det blir dens tur, i entitetsrekkefølge på tick-tråden. `block_get`, `blocks_read` og `world_top_y` leser blokkene slik de er da, med endringene fra tidligere turer. Ordrene gjelder bare hvis kallet lykkes. Bare den siste av hver type teller. Det gjelder siste `mob_navigate` eller `mob_stop`, siste `mob_look_at`, `entity_set_velocity`, `mob_set_target`, `mob_attack`, `entity_damage` og `entity_heal` og, for hver effekt, siste `entity_add_effect` eller `entity_remove_effect`. Skade, helbredelse og effekter trer i kraft når kallet returnerer, i rekkefølgen til disse siste kallene. Andre ordrer utføres når målene ellers ville kjørt. Dør moben av skade, droppes resten. Når ingen plugin lenger reserverer typen, eller en annen plugin overtar, mister mobene målet pluginen ga dem. Effekter beholdes som med `/effect give`. Funksjoner som endrer spillere eller sender nyttelast, gir `wrong_phase`. En mob får verken `act` eller ordrer i denne ticken hvis `sense` mislyktes, ble hoppet over eller ga mer enn 4 KiB, eller hvis moben døde etterpå. | Operasjons-ID-en, mobens gjeldende `EntitySnapshot` og deretter tilstanden fra `sense`. | Ingenting. Styr moben med `mob_navigate`, `mob_stop`, `mob_look_at` og `entity_set_velocity`. Bruk `mob_set_target` og `mob_attack` i kamp, og endre moben med `entity_damage`, `entity_heal`, `entity_add_effect` og `entity_remove_effect`. |
| `goal` | 2 | Kjører et mål som `goal_add` har lagt til for én mob, når velgeren ber om det midt i mobens tur på tick-tråden. Mottakeren er handlet til målet. `can_use` og `can_continue` har bare lesetilgang, som `sense`. Funksjoner som gjør endringer, gir `wrong_phase`. I `start`, `stop` og `tick` styrer du moben med `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` og `mob_attack`. Bare siste ordre av hver type trer i kraft når kallet returnerer. `entity_damage`, `entity_heal`, `entity_add_effect` og `entity_remove_effect` gir `wrong_phase`. `block_get`, `blocks_read` og `world_top_y` leser blokkene slik de er da. `entities_in_box` og handles til andre mobs ser mobene slik de var før noen entiteter flyttet seg i denne ticken. Hvis et kall mislykkes, går tom for tid eller returnerer en feil, blir svaret nei i `can_use` og `can_continue`. I andre faser skjer ingenting. Hvis `stop` ikke kjører, mister moben ruten og angrepsmålet der målet styrte disse. Mål fra en deaktivert plugin får ingen forespørsler og svarer nei til de fjernes ved neste tick. Når en plugin erstatter typens AI med `mob_ai`, kjører ingen mål, heller ikke dem fra plugins. Funksjoner som endrer spillere eller sender nyttelast, gir `wrong_phase`. | Operasjons-ID-en, `GoalPhase` som en `u32` i little-endian-format og deretter mobens gjeldende `EntitySnapshot`. | I `can_use` og `can_continue` returneres én byte med 1 for ja og alle andre verdier for nei. Ellers returneres ingenting. |

## pathfinding

Stifinning og nodekostnader for mobs.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | `providers` | nei |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `find_path` | 0 | Erstatter et søk med ett eller flere mål. Ved delegering til vanilla får pluginen bare en markør og kan verken lese eller endre ruten. Når kjeden returnerer en markør, en feil eller et ugyldig svar, kjører serveren ett vanilla-søk uten egendefinerte kostnader. Et gyldig erstatningssvar hopper over søket. | Operasjons-ID-en, mobens handle som en `u64` i little-endian-format og deretter ett eller flere `BlockPos`-mål etter hverandre uten antallsfelt. | Ordnet liste med `BlockPos`-poster, tomt svar hvis ingen rute finnes, eller én nullbyte for å delegere til vanilla. |
| `node_cost` | 1 | Erstatter vanillas tilleggskostnad for en aktuell node når en reservert mob søker etter ett mål. Gjelder bare hvis `find_path` ikke fanger opp søket. | Operasjons-ID-en, mobens handle som en `u64` i little-endian-format og deretter en `BlockPos`. | En endelig kostnad som en `f32` i little-endian-format, eller en negativ verdi for å blokkere noden. |

## spawning

Naturlig spawning og spesielle spawnere avgjør hva som spawner hvor og når.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | `providers` | nei |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `natural` | 0 | Velger hva som spawner naturlig i en chunk i én tick. `regional` er 1 når `count` og `limit` gjelder chunkens egen region: Kategorien har en regiongrense fra `caps`, og verdenen har flere regioner. Ellers er den 0, og de gjelder hele verdenen. | Operasjons-ID-en i little-endian-format, deretter en navnløs binær NBT-compound med `world` (long), `chunk` (tabell med X og Z som int), `category` (streng med navnerom) og `caps` (`count` og `limit` som int, `regional` og `local_eligible` som byte). | Byten `0` for vanilla, eller en navnløs binær NBT-liste med opptil 16 compounder med `type` (streng), `pos` (liste med XYZ som double) og `nbt` (compound). En tom liste stopper forsøket. |
| `special` | 1 | Kjører en spesiell spawner. | Operasjons-ID-en i little-endian-format, deretter en navnløs binær NBT-compound med `world` (long), `spawner` (streng med navnerom) og eventuelt `origin` (liste med XYZ som double). | Byten `0` for vanilla, eller en navnløs binær NBT-liste med opptil 16 compounder med `type` (streng), `pos` (liste med XYZ som double) og `nbt` (compound). En tom liste stopper forsøket. |
| `spawner_block` | 2 | Kjører én gang per planlagt syklus for en `minecraft:spawner`-blokk. Gjelder ikke gruvevogner. En erstatning gjelder bare denne syklusen. Serveren beholder forsinkelser, lokale grenser og effekter. Hopper du over syklusen, regnes forsøkene som mislykkede. | Operasjons-ID-en i little-endian-format, deretter en navnløs binær NBT-compound med `world` (long), `pos` (tabell med XYZ som int) og `spawn_data` (compound). | Byten `0` for vanilla, byten `1` for å hoppe over eller en navnløs binær NBT-compound av typen SpawnData på opptil 16 384 byte. |
| `trial_spawner` | 3 | Kjører én gang per planlagt forsøk for en `minecraft:trial_spawner`-blokk. En erstatning gjelder bare dette forsøket. Serveren beholder effekter, forsinkelser og UUID-sporing. Hopper du over forsøket, regnes det som mislykket. | Operasjons-ID-en i little-endian-format, deretter en navnløs binær NBT-compound med `world` (long), `pos` (tabell med XYZ som int), `spawn_data` (compound) og `ominous` (byte). | Byten `0` for vanilla, byten `1` for å hoppe over eller en navnløs binær NBT-compound av typen SpawnData på opptil 16 384 byte. |
| `caps` | 4 | Setter grensene for naturlig spawning av mobs i en reservert kategori én gang per tick i verdenen før chunkene filtreres. `regional` er 1 mens verdenen har flere regioner. Bare da gjelder en regiongrense, for mobs av kategorien i hver region for seg. Spillere langt fra hverandre er i hver sin region, og et område som fortsetter å ticke langt fra alle spillere, for eksempel et som `/forceload` holder lastet, er også en egen region. Velg denne operasjonen eksplisitt med `provider_claim_ops`. | Operasjons-ID-en i little-endian-format, deretter en navnløs binær NBT-compound med `world` (long), `category` (streng med navnerom), `count`, `global`, `region` og `local` (int) og `regional` (byte). | Byten `0` for vanilla, eller en navnløs binær NBT-compound med valgfrie heltallsgrenser for `global`, `region` og `local` fra 0 til 1 024. Utelatte grenser følger vanilla. |
| `raid_wave` | 5 | Reserver `minecraft:raid`. Kalles én gang etter at en bølge har valgt blokken den skal spawne på, før vanilla trekker sammensetningen. Delegering gir vanilla-markøren. Feil og ugyldige svar faller tilbake til vanilla. Hopper du over, telles én bølge og vanlig nedtelling beholdes. En erstatning kontrolleres i sin helhet mot grensene per type i bølgen, inkludert ryttere som serveren legger til og setter på ridedyr. Serveren håndterer fortsatt tilstanden til raidet, kapteinene og oversikten over bølgene. | Operasjons-ID-en i little-endian-format, deretter en navnløs binær NBT-compound med `world` (long), `raid`, `wave` (fra 1), `difficulty` og `omen` (int), `bonus` (byte), `pos` (tabell med XYZ som int) og `limits` (heltallstabell i rekkefølgen vindicator, evoker, pillager, witch, ravager, inkludert ryttere). | Byten `0` for vanilla, byten `1` for å hoppe over eller byten `2` fulgt av én eller flere poster på ni byte. Hver post har først en indeks for raidertypen i samme rekkefølge som limits, deretter X- og Z-forskyvninger som f32 i little-endian-format i intervallet [0, 1) relativt til spawnblokken. Y beholder vanillas spawnhøyde. |
| `spawner_minecart` | 6 | Registrer `minecraft:spawner_minecart` separat. Kalles én gang før forsøkene i hver syklus som står for tur. Hopper du over syklusen, er vognen fortsatt klar. En erstatning gjelder bare denne syklusen. | Operasjons-ID-en i little-endian-format etterfulgt av en navnløs binær NBT-compound med `world` og `cart` (handles av typen long), `pos` (blokkens XYZ som int-tabell) og `spawn_data` (compound). | Byten `0` for vanilla, byten `1` for å hoppe over eller en navnløs binær NBT-compound av typen SpawnData på opptil 16 384 byte. |

## combat

Formler for skade, rustning, enchantments, knockback, sveip, skjold og usårbarhet. En registrering gjelder typen operasjonen utføres på, inkludert `minecraft:player`, eller `*` for alle typer. En registrering av én type erstatter samme plugins `*`-registrering for den typen. Hver operasjon kjører kjeden for den aktuelle entiteten. Først kommer lagene for typen og for `*`, sortert etter høyeste prioritet og deretter innlastingsrekkefølge. Deretter kommer erstatningen blant registreringene av selve typen som dekker operasjonen, ellers blant `*`-registreringene. `[combat]` i `plugins/overrides.toml` velger mellom pluginene. Hvis ingen plugin reserverer selve typen, velger en fast tilordning for typen blant `*`-registreringene. Til slutt kommer vanilla. Et lag kan sende operasjonen videre én gang med enten `provider_call_next` eller `provider_call_vanilla`. `provider_claim_ops` begrenser en registrering til utvalgte operasjoner. Operasjonene kjører på tick-tråden midt i treffet og har bare lesetilgang. Funksjoner som gjør endringer, gir `wrong_phase`. `service_call` og `event_fire` gir `denied`. Ved lesing av entiteter ser du entitetene i den aktuelle verdenen og påloggede spillere ved starten av ticken, før pakkene behandles. For treff i en oppgave mellom tick, for eksempel en RCON-kommando, ser du tilstanden ved oppgavestart. For treff utløst av pluginendringer mellom tick utenfor en oppgave ser du tilstanden når endringene trer i kraft. En angriper eller direkte skadevolder som har flyttet seg i løpet av ticken, leses dermed på den tidligere posisjonen. Andre entiteter enn mobs og spillere, som prosjektiler, blir ikke funnet. Har en angriper respawnet, byttet dimensjon eller kommet inn siden da, bruker `DamageSource` det nye handlet. `entity_snapshot` kjenner det ennå ikke og gir `stale_handle`. Etter ny innlasting i løpet av ticken leses entitetene slik de var da innlastingen ble ferdig. Blokker leses i trefføyeblikket, som i operasjoner for mål. Entitetens eget `EntitySnapshot` og feltene i `DamageSource` er også oppdatert i trefføyeblikket. `random_u64` og `random_bytes` bruker en egen strøm med seed basert på verdenens seed, pluginen, operasjonen, entiteten, spilltiden og antall tidligere `combat`-kall ved samme spilltid. Strømmen er uavhengig av alle tilfeldighetskilder i vanilla. Vanilla har allerede trukket egne inndata, så en kjede som videresender alle operasjoner uendret, gir vanillas svar for hvert treff. Hvis et kall mislykkes, går tom for tid, returnerer en feil eller gir et svar utenfor gyldig område, brukes vanillas svar på treffet. Det samme gjelder når den første pluginen for operasjonen ble deaktivert i løpet av ticken. Mislykkes et senere lag, får laget som videresendte operasjonen, bare en statuskode. `service_failed` betyr at laget mislyktes, svarte utenfor gyldig område eller brukte opp sin egen tid. `budget_exceeded` betyr at laget som videresendte operasjonen, gikk tom for tid. `stale_handle` betyr at pluginen ble deaktivert i løpet av ticken. Ellers får du feilen laget returnerte. En mob av en type som omfattes av en registrering for `damage`, `invulnerability` eller `knockback`, kjører alltid på tick-tråden. En `*`-registrering for disse operasjonene holder dermed alle mobs der, unntatt typer som pluginen har reservert separat uten noen av disse operasjonene. Dette kan endre rekkefølgen på effekter i forhold til mobs i andre regioner, for eksempel ID-er og seed for drops. Pakkene kan derfor avvike fra en kjøring uten plugin, men blir de samme med én eller flere arbeidstråder og ved avspilling.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | `providers` | nei |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `damage` | 0 | Beregner hvor mye skade som gjenstår etter rustning, Resistance, enchantments og heksens motstand, etter slitasje på rustningen. Absorpsjon, helse, kamplogg og statistikk bruker svaret som i vanilla. | Operasjons-ID-en som en `u32` i little-endian-format, offerets `EntitySnapshot`, `DamageSource` og deretter en `DamageIn`. | Skaden som gjenstår for absorpsjon og helse, som en `f32` i little-endian-format på minst 0. Vanilla bruker reduksjonene i `DamageIn` i rekkefølgen rustning, Resistance, beskyttelse og til slutt heksens motstand. |
| `attack_strength` | 1 | Erstatter beregnet grunnskade før et nærkampangrep treffer. Ekstraskade fra enchantments følger vanilla. For spillere kan svaret også overstyre sveip og kritiske treff. Sveip bruker den nye grunnskaden. For mobs er de to feltene null i inndataene og ignoreres i svaret. | Operasjons-ID-en som en `u32` i little-endian-format, deretter en navnløs NBT-compound med `attacker` (entitetshandle som Long), `weapon` (compound for itemstabel, tom hvis ubevæpnet) og `vanilla` (forberedt svar som compound). Angrep fra spillere har også `sprint_knockback` (Byte, 0 eller 1), bare i inndataene. | En navnløs NBT-compound på opptil 128 byte med `damage` (endelig, ikke-negativ Float), `sweep` og `critical` (Byte, 0 eller 1). |
| `invulnerability` | 2 | Bestemmer hvordan et treff påvirkes av offerets ventetid mellom skader før `damage`. Både `excess` og `full` setter `last_hurt` til skaden fra treffet. Spawnbeskyttelse og annen usårbarhet utenom ventetiden følger vanilla og sjekkes først. | Operasjons-ID-en som en `u32` i little-endian-format, offerets `EntitySnapshot`, `DamageSource` og deretter en `CooldownIn`. | En `CooldownOut`. Hvis skadetypen ikke omgår ventetiden og det gjenstår mer enn 10 tick, gir vanilla `ignore` når skaden ikke overstiger `last_hurt`, ellers `excess`. I andre tilfeller får du `full` med 20 tick. Ugyldige svar omfatter ukjente utfall, `full` med ventetid utenfor 0–1 200 tick og `excess` når skaden ikke overstiger `last_hurt`. |
| `knockback` | 3 | Beregner hvordan et treff eller en eksplosjon skyver et levende offer i alle tilfeller der vanilla gjør det, også når motstanden opphever hele skyvet. Skyver en eksplosjon en spiller eller en mob som en spiller styrer, sendes endringen i hastighet til klienten fordi klienten håndterer bevegelsen. Ved treff som skyver en spiller, sendes svaret når skaden utløser sending av bevegelsen, som i vanilla. Vanillas regler gjelder fortsatt for angriperens egen nedbremsing, rustningsstativer, treff på en sittende enderdrage som ikke skyves, og treff på en svovelkube med en blokk, som følger sikteretningen. Eksplosjoner skyver likevel begge de sistnevnte og kaller operasjonen, slik piler også gjør for svovelkuben. Vanillas regler gjelder også for en creaking som ikke kan bevege seg og aldri skyves, spillere som eksplosjoner ikke skyver (ridende, i spectator eller flygende i creative), og andre skyv enn knockback, som når et kølleslag skyver dem som står rundt. | Operasjons-ID-en som en `u32` i little-endian-format, offerets `EntitySnapshot` med hastighet og bakkeflagg fra før skyvet, `DamageSource` og deretter en `KnockbackIn`. | Offerets nye hastighet som en `Vec3`. Hver komponent må være endelig og mellom −10 og 10. I vanilla er `p` lik `strength` ganger én minus `resistance`. For `hurt`, `attack`, `sweep` og `shield` beholdes hastigheten når `p` er 0 eller lavere. Ellers halveres den vannrette hastigheten før normalisert retning ganger `p` trekkes fra. På bakken halveres også hastigheten oppover og økes med `p`, opptil 0,4. For `projectile` brukes minst 0 som `p`. Hvis retningen har en vannrett komponent, legges normalisert retning ganger `p` og 0,1 oppover til hastigheten. For `explosion` legges retningen ganger `p` til hastigheten hvis resultatet er endelig. |
| `shield` | 4 | Kalles for spilleren som treffes etter kontroll av brukstid, omgåelse og gjennomtrenging ved positiv skade, før slitasje på skjoldet. Slitasje, reaksjoner fra angriperen, skyv, ventetid og lyder følger vanillas rekkefølge. Deaktiveringstiden gjelder bare når vanilla kan deaktivere itemet som blokkerer. | Operasjons-ID-en som en `u32` i little-endian-format, deretter en navnløs NBT-compound med `victim` (entitetshandle som Long), `damage` (Float), `angle` (Double i radianer), `reductions` (liste over compounder for skadereduksjon med vannrette vinkler), `blocked` (Float, skade blokkert i vanilla) og `disable_seconds` (Float, våpenets deaktiveringstid i vanilla). | To endelige `f32`-verdier i little-endian-format. Først blokkert skade fra 0 til innkommende skade, deretter deaktiveringstid fra 0 til 60 sekunder. Du kan også sende vanillas opprinnelige deaktiveringstid uendret videre. |
| `sweep` | 5 | Kjører for hvert kvalifisert sekundærmål i vanillas rekkefølge og i angriperens kjede. Kan ikke legge til mål eller endre rekkefølgen. For rustningsstativer brukes bare avgjørelsen om å treffe. | Little-endian: operasjons-ID (`u32`), handle for angriperen og målet (to `u64`), og sveipskade før enchantments og skalering (`f32`). | Little-endian: `u32` (0 hopper over målet, 1 treffer) og endelig, ikke-negativ grunnskade (`f32`). Vanilla beholder målet og skaden fra inndataene. |

## physics

Forflytning for reserverte mobs som styres av serveren. Tyngdekraft, luftmotstand, væsketrykk og prosjektilbaner har ingen egne tilkoblingspunkter her.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | `providers` | nei |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `move` | 0 | Kjører før kollisjon under en reservert mobs egen bevegelse. Vanilla returnerer ønsket bevegelse. Hosten håndterer fortsatt kollisjon og virkninger av fall. | Operasjons-ID-en, deretter entitetens `EntitySnapshot` og ønsket bevegelse som en `Vec3`. | Forflytningen som skal prøves, som en endelig `Vec3`. Grensen er 10 blokker per akse med mindre verdien sendes uendret videre. |

## block_rules

Blokkatferd for vanilla-blokker og egendefinerte blokker. En registrering gjelder én blokk-ID, aldri `*`. En egendefinert blokk kan reserveres før pluginen registrerer den. Hvis blokk-ID-en fortsatt mangler når registrene er på plass, har registreringen ingen virkning. Hver operasjon kjører kjeden for blokken der vanillas egen kode for blokken ellers ville kjørt. Først kommer lagene etter synkende prioritet og deretter innlastingsrekkefølge. Så kommer erstatningen som `[block_rules]` i `plugins/overrides.toml` velger mellom pluginene, og til slutt vanilla. Ticken bruker registreringene til pluginene som var aktive da den startet. For oppgaver mellom tick gjelder tidspunktet da oppgaven startet. Denne serveren kjører alle tre operasjonene. Vanillas svar kjører ingen kode i selve kallet. Blokkens egen kode kjører når kjeden returnerer, så en kjede som videresender alt, endrer ingenting. Ved feil, tidsavbrudd eller svar utenfor gyldig område brukes vanillas svar.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | `providers` | nei |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `neighbor_changed` | 0 | En naboblokk er endret. Dette tilsvarer vanillas `neighborChanged` ved hver oppdatering av en naboblokk. `set` setter blokken slik `setBlock` gjør med flaggverdien 3. Bare `vanilla` kjører først malen for en egendefinert blokk og deretter blokkens `neighbor`-callback. Verken `keep` eller `set` kjører noen av dem. | Operasjons-ID-en som en `u32` i little-endian-format, deretter en `BlockNeighborCall`. | En `BlockRuleAnswer`. Vanillas svar er `vanilla`. Ukjente handlinger og `set` med en tilstand som ikke finnes på serveren, er ugyldige. |
| `random_tick` | 1 | En blokk fikk en tilfeldig tick i en tilstand som tillater det. En registrering gjør ikke at tilstanden begynner å få tick. `set` setter blokken med flaggverdien 3. Malen og `random_tick`-callbacken til en egendefinert blokk kjører bare ved `vanilla`. Væsken får fortsatt sin egen tilfeldige tick basert på tilstanden da blokken ble valgt. | Operasjons-ID-en som en `u32` i little-endian-format, deretter en `BlockTickCall`. | En `BlockRuleAnswer`. Vanillas svar er `vanilla`. Ukjente handlinger og `set` med en tilstand som ikke finnes på serveren, er ugyldige. |
| `redstone_power` | 2 | Det svake eller direkte signalet en blokk gir på en side. En registrering endrer verken om blokken er signalkilde eller om den leder redstone. Den kjører aldri under verdensgenerering. | Operasjons-ID-en som en `u32` i little-endian-format, deretter en `BlockPowerCall`. | Én `i32` i little-endian-format fra 0 til 15. Vanilla leser blokkens egen signalstyrke uten å gå inn i kjeden på nytt. |

## loot

Trekninger fra tabellen en registrering navngir.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | `providers` | nei |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `roll` | 0 | Kalles etter at vanilla har trukket fra tabellen. Ved feil bruker hosten stablene fra vanilla. | Operasjons-ID-en, deretter en navnløs binær NBT-compound: `table` (streng), `seed` og `world` (longs), `luck` (float) og, når trekningen har dem, `origin`, `tool`, `state`, `damage_type` og entitetene i konteksten for loot med navnene fra vanilla. | En navnløs binær NBT-liste med lagrede itemstabler. En tom liste gir ingen ting. |

## recipes

Oppskriftstreff og resultater. Registrer deg for `minecraft:crafting`, `minecraft:smithing`, `minecraft:smelting`, `minecraft:blasting`, `minecraft:smoking` eller `minecraft:campfire_cooking`.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | `providers` | nei |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `match` | 0 | Kalles etter at vanilla har lett etter oppskriften. Svaret beholdes for sin verden til oppskriftene eller registreringene endres, men en ovn eller et leirbål spør på nytt etter 20 ticks. Ved feil bruker verten treffet i vanilla, og en oppskrift med `calcite:by_claim` passer ikke. | Operasjons-ID-en i little-endian, deretter en binær NBT-compound uten navn: `type` (streng), `world`, ID-en til verdenen det skjer i (streng), og `inputs`, en liste med en lagret itemstabel for hver plass, alltid med antallet 1, eller en tom compound for en tom plass. Crafting har rutenettet uten de tomme kantene, og `width` og `height` (heltall) og `crafter` (byte, 1 hvis en crafter spør). Smiing har malen, basen og tillegget. Tilberedning har ett item. | Ingenting hvis ingen oppskrift passer, ellers en binær NBT-compound uten navn: `recipe`, ID-en til en oppskrift av denne typen (streng), en valgfri `result`, itemstabelen den lager, og for crafting en valgfri `remaining`, en liste over det som blir igjen på hver plass, med en tom compound for ingenting. Uten `result` gjelder det oppskriften selv lager av disse itemene, og uten `remaining` etterlater hvert item det samme som i vanilla. |

## trades

Tilbud fra landsbyboere og omreisende handelsmenn.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | `providers` | nei |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `offers` | 0 | Lager en gruppe tilbud når handelsmannen trenger nye. Ved feil bruker hosten vanilla. | Operasjons-ID-en, deretter en navnløs binær NBT-compound med strengene `trader` og `profession` og heltallet `level`. | En navnløs binær NBT-liste med lagrede tilbud. En tom liste utelater hele gruppen. Valgfri byte `calcite:keep_special_price` med verdien 1 bevarer `specialPrice` når landsbyboeren beregner prisen for en kunde. Etterspørselen teller fortsatt. |

## auth

Én plugin med `providers` og `auth` kan registrere seg for denne leverandøren i erstatningsmodus. Et tomt mål eller `*` håndterer bare direkte innlogginger i offline-modus. For lokale identiteter registrerer du `local:identity`. Serveren må kjøre i online-modus uten Velocity-videresending, stole på pluginen og oppgi den i `local-identity-provider`. Vanlige Java-innlogginger bruker fortsatt Mojang-autentisering i online-modus. Vanlige adgangskontroller gjelder.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | net | `providers` | ja |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `login` | 0 | En direkte innlogging i offline-modus eller en forespørsel om lokal identitet. Det siste krever et navn som starter med punktum, og en tilkobling fra `127.0.0.1` eller den IPv4-tilordnede formen av adressen. | Operasjons-ID-en som en u32 i little-endian-format, deretter en navnløs NBT-compound med `connection` og `token` (long) samt `name` og `address` (strenger). En lokal forespørsel legger til `bridge` (byte 1), `bridge_id` (hello-UUID som streng) og `peer_port` (TCP-kildeport, int). | Avgjør innloggingen med `auth_complete` i dette kallet, eller returner 1 og fullfør senere fra en global callback med tokenet. Ellers avvises innloggingen når kallet returnerer. For en lokal identitet kontrollerer du navn, forespørsels-ID og port én gang mot en aktiv økt. Returner samme navn og en stabil UUID der de øvre 64 bitene er null og de nedre 64 bitene inneholder en konto-ID som ikke er null. |

## permissions

Svarer på tillatelsessjekker. Svarene mellomlagres per region ut ticken.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | `providers` | ja |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `check` | 0 | Svarer på en tillatelsessjekk. | Operasjons-ID-en, spillerens handle som en `u64` i little-endian-format og deretter noden i UTF-8. | Én byte der 1 betyr innvilget, 0 avslått og 2 ingen mening, slik at nodens standardverdi gjelder. |

## view

Styrer hva hver spiller får tilsendt. Blokker og entiteter kan skrives om per spiller for virtuelle verdener og forkledninger.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | `providers` | nei |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `chunk` | 0 | Skriver om en chunk før den sendes til en spiller. | Operasjons-ID-en, spillerens handle som en `u64` i little-endian-format og deretter chunkens X og Z som `i32`-verdier i little-endian-format. | Ingenting, eller laveste Y for seksjonene som en `i32` i little-endian-format etterfulgt av `ChunkSection`-poster som sendes i stedet for de virkelige. |
| `entity` | 1 | Bestemmer hvordan en spiller ser en entitet. | Operasjons-ID-en, spillerens handle og deretter entitetens handle, begge som `u64`-verdier i little-endian-format. | Én byte der 0 betyr vis og 1 skjul. Deretter eventuelt et handle til entitetstypen den skal vises som. |

## fluid_rules

Planlagt spredning av vann og lava. Reserver `minecraft:water` eller `minecraft:lava`. Lag kjører etter synkende prioritet og deretter innlastingsrekkefølge, før den valgte erstatningen og vanilla. Kallene har bare lesetilgang. Ved feil eller ugyldige svar brukes vanilla.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | `providers` | nei |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `scheduled_tick` | 0 | Kjører etter kontroll av gjeldende væske, før endringer eller tilfeldige trekninger. | Operasjons-ID-en som en `u32` i little-endian-format, deretter en `FluidTickCall`. | En `FluidTickAnswer`. Vanilla returnerer handling 0 uten å kjøre ticken i selve kallet. |
| `spread` | 1 | Kjører før en valgt plassering. Hvis plasseringen hoppes over, gjentas ikke søket etter en skråning. | Operasjons-ID-en som en `u32` i little-endian-format, deretter en `FluidSpreadCall`. | En `u32` i little-endian-format der 0 plasserer som i vanilla og 1 hopper over denne posisjonen. |

## feature

En feature-type fra pluginen. Målet for kravet er typens ID, for eksempel `create:layered_ore`, aldri en av vanillas. Filene i `worldgen/feature` i datapacks kan da ha den som `type`, og `/place feature`, plasserte features og biomer plasserer dem. Kjører på tråden som plasserer featuren, flere samtidig, og aldri i pluginens live-instans.

| ID | Siden | Kontekst | Funksjon | Eksklusiv |
| --- | --- | --- | --- | --- |
| 15 | 1.22 | worldgen | `feature_types` | ja |

| Operasjon | ID | Virkning | Inndata | Utdata |
| --- | --- | --- | --- | --- |
| `place` | 0 | Plasserer én feature, `Feature.place`. Den leser og skriver verdenen med `worldgen_height`, `worldgen_blocks_read` og `worldgen_blocks_write`, og trekker med `worldgen_random_next`. Et kall som mislykkes, plasserer ikke noe mer, og det som allerede er lagt ned, blir stående. | Operasjons-ID-en, deretter origoets X, Y og Z, verdenens laveste Y og høyden, alle som tall på 4 byte i little-endian-format, og så featurens JSON i UTF-8 slik pakken har den. | Én byte, 1 når den plasserte noe. Ingenting eller 0 når den ikke gjorde det. |
