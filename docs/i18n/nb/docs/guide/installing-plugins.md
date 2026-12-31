---
title: Installere plugins
description: Finn, installer, oppdater, fjern og angre plugins med /plugin.
---

# Installere plugins

`/plugin` installerer plugins fra [pluginbutikken](https://calcitemc.com/plugins) og holder dem oppdatert. Bare servereiere (tillatelsesnivå 4) og konsollen kan bruke den. Sier serveren at `/plugin list` er en ukjent kommando, kjører du `/update` først.

## Kommandoer {#commands}

| Kommando | Hva den gjør |
| --- | --- |
| `/plugin list` eller `/plugin` | Viser de installerte pluginene: versjonene, hvilke som har en oppdatering, hvilke som ikke lenger er i butikken, og hva som venter på omstart |
| `/plugin browse [<page>]` | Viser pluginene i butikken |
| `/plugin search <words>` | Søker i butikken. Skriv `--page 2` til slutt for neste side |
| `/plugin info <id>` | Viser utvikleren og versjonene av en plugin, hva den virker med, hva den trenger og hva den ber om |
| `/plugin install <id>[@<version>]` | Installerer en plugin i nyeste versjon for serveren din, med mindre du velger en annen |
| `/plugin update check` | Viser hvilke oppdateringer som finnes |
| `/plugin update <id>`, `/plugin update all` | Oppdaterer én plugin eller alle |
| `/plugin remove <id> [--data]` | Fjerner en plugin. Dataene blir liggende hvis du ikke skriver `--data` |
| `/plugin rollback` | Forteller hva som skjer hvis du angrer siste endring. `/plugin rollback confirm` gjør det |
| `/plugin reload <id>`, `/plugin reload all` | Laster inn filen til en plugin på nytt mens serveren kjører ([Laste inn på nytt](../plugins/reloading.md)) |

I chatten viser navnet på en plugin mer om den, og tittelen på det svaret åpner siden den har i butikken. Knappen til høyre tar deg til neste steg. En knapp som endrer serveren, setter bare kommandoen inn i chatfeltet. Ingenting skjer før du sender den.

Bruker du RCON, kommer svarene i serverloggen. RCON kan bare installere, oppdatere, fjerne eller tilbakestille plugins med `restart-into-from-rcon=true`.

## Hva krever omstart? {#what-needs-a-restart}

| Endring | Når den trer i kraft |
| --- | --- |
| Installere | Ved neste omstart |
| Oppdatere | Med en gang hvis pluginen kan lastes inn på nytt. Ellers kjører den gamle versjonen til neste omstart, og serveren sier hvorfor |
| Fjerne | Ved neste omstart. Pluginen kjører frem til da |
| Angre | Med en gang. Serveren starter på nytt og kobler fra alle |

Bare en rollback starter serveren på nytt av seg selv. Ellers bruker du `/restart` når det passer. På Linux og macOS er spillerne tilkoblet hele tiden.

## Før du installerer {#before-you-install}

- **Andre plugins den trenger**, installeres sammen med den, i versjoner som fungerer sammen, og nevnes først. Finnes det ingen versjoner som passer både serveren din og hverandre, installeres ingenting.
- **Hva den ber om**, får du vite før filen legges inn. Ved en oppdatering nevnes bare det versjonen du har, ikke ba om.
- **En versjon som trenger en nyere Calcite**, installeres ikke. Serveren sier fra, og bruker den nyeste versjonen din Calcite støtter, hvis det finnes en. Bruk `/update` for å få en nyere Calcite.
- **Med `require-trusted-plugins=true`** sier serveren fra hvis pluginen ikke lastes inn før du legger den til i `trusted-plugins`, eller hvilke rettigheter du må gi den. Se [Plugins](configuration.md#plugins).

Alt kommer fra den offisielle butikken. Serveren sjekker signaturen til butikken og SHA-256 for filen før den legger inn en plugin, og sjekken kan ikke hoppes over. Har du satt opp en egen [pluginkatalog](configuration.md#the-plugin-directory), installerer ikke `/plugin` fra den. Bruk `/update --plugins` i stedet.

Tar nedlastingen tid, viser konsollen hvor langt den er kommet hvert 10. sekund, og spilleren som kjørte kommandoen, ser det over hotbaren. Bruker du `/restart` imens, sier serveren at den venter på pluginen, og starter på nytt når endringen er ferdig.

## Fjerne en plugin {#removing-a-plugin}

Du kan ikke fjerne en plugin som en annen trenger, før den andre er fjernet.

`/plugin remove <id>` beholder innstillingene i `plugins/<id>/` og dataene i `plugins-data/<id>/`, så de er der hvis du installerer pluginen igjen. Med `--data` slettes de også. En plugin som kjører, ville skrevet dataene på nytt, så kjør kommandoen en gang til med `--data` etter omstarten. Noen plugins, som de som er laget av Java-plugins, har også en annen mappe i `plugins/`. Konsollen sier hvilken når de får den. `--data` sletter den også, med mindre en annen plugin bruker den. Heter den noe annet enn pluginens ID, uansett store og små bokstaver, blir den også liggende hvis den hadde filer fra før.

`/plugin` fjerner `.calcite`-filer. Er pluginen en mappe, en lenke eller et løst bibliotek, må du fjerne den selv.

## Sikkerhetskopier og rollback {#backups-and-rollback}

Før hver installasjon, oppdatering og fjerning kopierer serveren `plugins/` og `plugins-data/` til en ny mappe i `backups/` og sier hvor den er. Går det galt, endres ingenting.

`/plugin rollback confirm` setter begge mappene tilbake slik de var før siste endring. Data pluginene har lagret siden, settes også tilbake. Det som lå der, blir tatt vare på i `backups/plugins-replaced-<time>/`. Bare den siste endringen kan angres på denne måten. `/update rollback` gjør det samme hvis det siste du gjorde, var å endre plugins, og lar Calcite-versjonen være som den er. Har du bare oppdatert Calcite etterpå, setter den Calcite tilbake og lar pluginene være.

Hvis en plugin ikke lastes inn etter en omstart, starter serveren uten den, og loggen sier hvorfor. Bruk `/plugin rollback` for å få tilbake den gamle versjonen.

Hvis en plugin genererer en del av verdenen din, starter ikke serveren uten den, eller med en versjon som ikke fortsetter fra den gamle. Loggen sier hvordan du går videre. Se [Verdensgenerering](../plugins/worldgen.md).

Serveren sletter ikke gamle sikkerhetskopier.

## Oppdatere Calcite og plugins sammen {#updating-calcite-and-plugins-together}

`/update --plugins` oppdaterer Calcite og alle pluginene. Finnes det en ny versjon av Calcite, starter serveren på nytt med den. Er det bare plugins som har oppdateringer, virker kommandoen som `/plugin update all` og starter ikke serveren på nytt. Automatiske oppdateringer rører aldri plugins.
