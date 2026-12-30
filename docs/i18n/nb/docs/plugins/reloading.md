---
title: Laste inn på nytt
description: Bytt til en ny versjon av en plugin mens serveren kjører, med /plugin reload. Se hva som beholdes og når serveren avviser byttet.
---

# Laste inn på nytt

`/plugin reload <id>` erstatter den kjørende versjonen av en plugin med versjonen som nå ligger i `plugins/`, mens spillerne er pålogget. `/plugin reload <id> --cascade` laster deretter inn alle plugins som er avhengige av den, på nytt. Se [tjenester](#services). `/plugin reload all` gjør det samme for alle plugins som kjører, i innlastingsrekkefølge. Servereiere (tillatelsesnivå 4) og konsollen kan kjøre kommandoen.

Kommandoen starter også en plugin som ble [slått av på grunn av feil](capabilities-and-budgets.md#faults), fra filen slik den er nå. Den er like frisk som etter en omstart: Feilene telles fra null, og kommandoene, tillatelsesnodene, oppgavene, bosslinjene og de åpne menyene fra før er borte. De lagrede postene blir værende. Tidligere håndtak til tjenestene gir `stale_handle`, så en plugin som kaller dem, må slå dem opp på nytt. Konsollens `/plugin reload` utløser ikke `command_preprocess` for pluginen den navngir, så en ødelagt plugin ikke teller det som enda en feil.

## Slik foregår det {#what-happens}

1. Kommandoen svarer med én gang. Hosten klargjør den nye versjonen utenfor ticken. Den finner pluginfilen ut fra ID-en, kontrollerer den og avgjør hvilke rettigheter pluginen får, som ved oppstart. Deretter pakker hosten ut, bygger eller kopierer det native biblioteket, eller kompilerer WASM-modulen.
2. Ved slutten av en tick får [live-instansen](live-instance.md#the-life-of-an-instance) til den gamle versjonen, hvis den har en, `save` og `stop`. Så kjører `on_unload` i den gamle versjonen, og deretter `on_load` i den nye. For en plugin med `follows = "paper"` og `whole_world` kommer `on_unload` før alt dette, med serverens verdener og spillere utlånt til den. Det den gjør der, er gjort før den nye versjonen lastes inn.
3. Hvis dette lykkes, overtar den nye versjonen plassen i innlastingsrekkefølgen. Funksjonen `@on_reload` kjøres med versjonen den erstattet, og spillerne får det nye kommandotreet.
4. Operatørene får vite hvilken versjon serveren byttet fra og til og hvor lang tid byttet tok, eller hvorfor det mislyktes.

Hvis klargjøringen mislykkes eller `on_load` i den nye versjonen feiler eller krasjer, fortsetter den gamle versjonen som før. Kommandoene, tillatelsesnodene, oppgavene, hendelsene, mobreservasjonene og konfigurasjonen gjenopprettes. Alt den nye versjonen lagret, sendte eller tegnet, forkastes. Hvis innlastingen mislyktes etter at den gamle versjonen kjørte `on_unload`, fortsetter den uten å lastes inn igjen, som ved en mislykket hot restart. Live-instansen får `start` på nytt.

## Dette beholder den nye versjonen {#what-the-new-version-keeps}

| Beholdes | Beholdes ikke |
| --- | --- |
| Lagrede poster og øktposter. En post lagret med en eldre `version` går gjennom `@migrate` når den leses. | Kommandoer og tillatelsesnoder. Den nye versjonen registrerer egne i `on_load`. |
| Meldinger som venter på pluginen. | Planlagte oppgaver. Den nye versjonen planlegger sine egne. |
| Strømmer av tilfeldige tall. | Asynkron I/O som den gamle versjonen startet. Den avbrytes som ved utlasting. |
| Plassen i innlastingsrekkefølgen og mobtypene pluginen reserverer på nytt i `on_load`. | Hendelser pluginen abonnerte på. Den nye versjonen oppretter egne abonnementer i `on_load`. |
| Mål som legges til igjen i `on_load` med samme prioritet, styringsfunksjoner og rekkefølge som før. De beholder plassen hos hver mob uansett om de kjører eller ikke, og den nye versjonen svarer på kallene. | Endringer av mål og stier. Den nye versjonen gjør sine egne i `on_load`. Mål som utelates eller legges til annerledes, fjernes fra berørte mobs i neste tick uten kall til `stop`. Hvis pluginen ikke lenger angir en kostnad eller stitype, gjenopprettes vanilla-verdien i neste tick. |
| Andre plugins beholder handlene til tjenester som eksporteres på nytt med en versjon de har bedt om. | Egne oppslag av tjenestene til andre plugins. Den nye versjonen slår dem opp på nytt. |
| | Minnet til [live-instansen](live-instance.md#the-life-of-an-instance), som først får beskjed om å lagre. |
| | Virtuelle objekter. De fjernes for alle spillere når den nye versjonen er lastet inn. |

Konfigurasjonen leses på nytt før `on_load` i den nye versjonen. Dermed returnerer `Config.get` det som nå står i filen. Standardverdiene som den nye versjonen skriver, lagres først når den overtar. Hvis den avvises etter `on_load`, forblir filen uendret.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on_reload}
import calcite.kit.{log}

@on_reload
pub fn reloaded(ctx: GlobalCtx, previous: String) ! AbiError {
    try log(ctx, LOG_LEVEL_INFO, "replaced {previous}")
}
```

Strukturen til funksjonen får navnet til funksjonen skrevet i `CamelCase` (her `Reloaded`). Legg den i `@plugin`-strukturen sammen med de andre delene av pluginen.

## Tjenester {#services}

En plugin som eksporterer [tjenester](services.md), kan lastes inn på nytt mens pluginene som kaller tjenestene, kjører. Hosten husker versjonskravet hver plugin oppga da den slo opp en tjeneste. Hvis en plugin slår opp samme tjeneste med mer enn 16 ulike krav, godtar den bare akkurat den versjonen den fant. En tjeneste beholder handlet hvis den nye versjonen eksporterer den med samme navn og en versjon som oppfyller kravene til alle som kaller den. De fortsetter å bruke handlet de har. Kallene går til den gamle versjonen fram til byttet og til den nye fra neste tick.

Hvis den nye versjonen utelater en tjeneste eller eksporterer en versjon som en av pluginene som kaller den, ikke godtar, vil handlet bli ugyldig og kallene gi `stale_handle`. Serveren avviser da byttet og oppgir hvilken plugin og tjeneste det gjelder. Unntaket er hvis pluginen som kaller tjenesten, skal lastes inn på nytt senere i samme operasjon, slik at den nye versjonen slår opp tjenesten på nytt i `on_load`. Unntaket gjelder ikke hvis denne pluginens nye versjon uansett blir avvist, for eksempel på grunn av endrede rettigheter.

Med `--cascade` laster serveren etterpå inn alle kjørende plugins som angir pluginen i `[dependencies]` eller har slått opp en av tjenestene dens, og deretter alle som er avhengige av disse. Alt skjer i innlastingsrekkefølge. Hver plugin byttes ut for seg. For hver avhengig plugin kontrolleres `[dependencies]` i den nye versjonen, slik at en plugin og alle som trenger den, kan gå over til en ny hovedversjon sammen. Hvis den nye versjonen av en avhengig plugin ikke kan lastes inn, fortsetter den gamle å kjøre. Kall til en tjeneste som ikke lenger er kompatibel, gir da `stale_handle`. `/plugin reload all` laster uansett inn alle plugins på nytt, så en plugin senere i innlastingsrekkefølgen som kaller tjenesten, hindrer ikke byttet.

Hvis en plugin har slått opp en tjeneste og innlastingen deretter mislykkes, gjenoppretter hosten pluginens gamle versjonskrav. Disse gjelder fortsatt neste gang leverandøren lastes inn på nytt.

## Når serveren avviser byttet {#when-its-refused}

I følgende tilfeller avviser serveren byttet og lar den gamle versjonen fortsette å kjøre.

- Serveren tar opp eller spiller av inndata. Opptaket kan ikke inneholde ny kode for en plugin.
- Serveren er i ferd med å stoppe eller starte på nytt.
- Et annet bytte klargjøres.
- Pluginen kjører ikke og ble heller ikke slått av på grunn av feil, filen mangler eller to filer har samme ID.
- Den kjørende eller den nye versjonen har `reloadable = false` i `plugin.toml`.
- Pluginen er den lokale identitetsleverandøren som er i bruk, eller den oversetter en aktiv tilkobling.
- Pluginen er satt i karantene etter krasj, eller en native plugin er lastet inn på nytt 32 ganger i denne serverkjøringen.
- Den nye versjonen består ikke oppstartskontrollene av API-versjon, protokollversjon, tillit eller bygg.
- Pluginen genererer terreng, endrer nettverkskroker eller gjør en registerendring som operatørens regler ikke tillater.
- Den nye versjonen får andre rettigheter, har et annet tillitsnivå, navngir en annen datamappe eller leveres med en annen datapack i pakken.
- En avhengig plugin krever en annen versjon og skal ikke selv byttes ut etterpå med en kompatibel versjon. Det samme gjelder hvis den nye versjonen trenger en plugin som ikke kjører i den påkrevde versjonen.
- Den nye versjonen er inkompatibel med en plugin som kaller en av tjenestene dens, og denne pluginen lastes ikke inn på nytt etterpå.
- Den nye versjonen fjerner et felt fra en hendelse pluginen definerer, eller endrer typen til et felt eller om feltet kan endres.
- Konfigurasjonsfilen kan ikke leses.

Hvis en omstart er nødvendig, ber feilmeldingen deg bruke `/restart`. Hvis `--cascade` ville gjort byttet mulig, står det i meldingen.

Med `reconfigure` kan en plugin legge til, endre eller fjerne egne [oppskrifter](registries.md#recipes) ved `/plugin reload`. Hvis bare oppskriftene endres, kan spillerne fortsette uten at klienten konfigureres på nytt.

Den gamle versjonen kjører `on_unload` før den nye kjører `on_load`. Hvis registreringene eller tjenestene som den nye versjonen eksporterer, er inkompatible, eller arbeidstrådene ikke kan bytte til de nye registrene, fortsetter den gamle versjonen med sine egne registreringer og tjenester.

Med standardinnstillingen `plugin-reload-registry-policy=refuse` krever endringer i synkroniserte registre `/restart`. Velg `reconfigure` for å tillate nye oppføringer og [kompatible endringer i items](registries.md#items-on-vanilla-clients) uten å koble fra spillere. Eksisterende ID-er, intervaller for blokktilstander og handles forblir uendret. En plugin kan også erstatte, deaktivere eller gjenopprette egne items som bygger på vanilla-items. Andre endringer i eksisterende oppføringer, med unntak av pluginens egne oppskrifter, og endringer i nettverkskroker krever fortsatt `/restart`. Serveren avviser bytter under opptak og avspilling.

## Native biblioteker {#native-libraries}

Et native bibliotek kan ikke lastes ut. Hver gang en native plugin lastes inn på nytt, tilordnes derfor en egen kopi i `cache/plugins/reload/<run>/` til minnet. Kopien skrives først til en nabofil som deretter får riktig navn. Dermed etterlater ikke et krasj en halvskrevet fil som kan lastes inn. Hver kopi tilordnes minnet ved slutten av en tick når den tas i bruk. Bibliotekets konstruktører kjører dermed alltid i ticken. Gamle versjoner blir i minnet til serveren stopper. Derfor kan en native plugin lastes inn på nytt høyst 32 ganger per serverkjøring. En versjon som avvises etter at kopien er tilordnet minnet, teller også. Ved oppstart fjernes kopiene fra stoppede servere, mens kopiene til en kjørende server som deler samme hurtigbuffermappe, beholdes. Hosten stopper ikke tråder som en native plugin starter selv. Avslutt dem i `on_unload`, ellers fortsetter de å kjøre koden fra den gamle versjonen.

Ved oppstart lastes et frittstående native bibliotek (`plugins/<id>.so`, `.dylib` eller `.dll`) fra pluginmappen. Windows tillater ikke at en fil som er tilordnet minnet, erstattes eller fjernes. Gi den først et navn som ikke slutter med bibliotekets filendelse, for eksempel `<id>.dll.old`. Legg så den nye versjonen på plass. Pakkefiler og plugins med kildekode lastes fra hurtigbufferen og kan erstattes direkte.

## Hot restart {#hot-restarts}

Ved en forhåndsklargjort `/restart` forbereder den nye prosessen native bygg, kompilerer WASM-moduler og fyller hurtigbufferen for datapacks. Den venter med å kjøre pluginkode til den gamle prosessen har lagret og overlevert verdenen. Den nye prosessen kjører `on_load` med de gjenopprettede øktdataene og laster bare inn pakker fra plugins som startet uten feil.

- Lagrede data blir på disken. Øktdata, planlagte oppgaver, meldinger i kø og strømmer av tilfeldige tall for spillmekanikk overføres for plugins som lastes inn. For spillere overføres bare tilstand hvis tilkoblingen overføres. Pluginminnet overføres ikke.
- Pågående asynkrone operasjoner overføres ikke. Den nye prosessen starter egne operasjoner og kjører overførte oppgaver først når den gamle prosessen gir klarsignal.
- Hvis bare kommandoene endres, kan klientene bli i spillet og motta det nye kommandotreet. Andre endringer i kontrakten kan kreve ny konfigurasjon eller overføring. Hvis den nye prosessen feiler i prøveperioden, fortsetter den gamle med sine plugins.
