---
title: Omladdning
description: Sätta en plugins nya version på plats på en server som körs med /plugin reload, vad den behåller och när servern nekar.
---

# Omladdning

`/plugin reload <id>` sätter den nya versionen av en plugin som körs, som dess fil i `plugins/` ser ut nu, i stället för versionen som körs, med spelare inloggade. `/plugin reload <id> --cascade` laddar om pluginerna som beror på den efter den, som [tjänster](#services) beskriver. `/plugin reload all` gör det för varje plugin som körs, i laddningsordning. Serverägare (behörighetsnivå 4) och konsolen kan köra det.

Kommandot startar också en plugin igen som [inaktiverades för sina krascher](capabilities-and-budgets.md#faults), från filen som den ser ut nu. Den är då lika fräsch som efter en omstart: krascherna räknas från noll, och dess tidigare kommandon, behörighetsnoder, uppgifter, bossmätare och öppna menyer är borta. Sparade poster finns kvar. Tidigare handtag till dess tjänster ger `stale_handle`, så en plugin som anropar dem måste slå upp dem igen. Konsolens `/plugin reload` utlöser inte `command_preprocess` för pluginen den nämner, så att en trasig plugin inte räknar det som ännu en krasch.

## Vad som händer {#what-happens}

1. Kommandot svarar direkt. Den nya versionen görs redo utanför ticken: värden hittar pluginens fil via dess id, kontrollerar den och avgör dess behörigheter som en start gör, och packar upp, bygger eller kopierar dess native bibliotek, eller kompilerar dess WASM-modul.
2. I slutet av en tick får den gamla versionens [liveinstans](live-instance.md#the-life-of-an-instance), om den har en, `save` och `stop`. Sedan körs dess `on_unload`, och därefter den nya versionens `on_load`. För ett plugin med `follows = "paper"` och `whole_world` kommer `on_unload` före allt detta, med serverns världar och spelare utlånade till det. Det som görs där är klart innan den nya versionen laddas.
3. Om det lyckas tar den nya versionen den gamlas plats i laddningsordningen. Dess `@on_reload`-funktion körs med versionen den ersatte, och spelare får det nya kommandoträdet.
4. Operatörer får veta att den laddades om, från vilken version till vilken, och hur lång tid bytet tog, eller varför det inte gjorde det.

Om den nya versionen inte blir redo, eller dess `on_load` misslyckas eller kraschar, fortsätter den gamla versionen att köras som den var: dess kommandon, behörighetsnoder, uppgifter, händelser, mobbanspråk och konfiguration sätts tillbaka, och det som den nya versionen lagrade, skickade eller drog kastas. Dess `on_unload` har körts då, och den laddas inte igen, som när en hot restart misslyckas. Dess liveinstans får `start` igen.

## Vad den nya versionen behåller {#what-the-new-version-keeps}

| Behålls | Behålls inte |
| --- | --- |
| Sparade poster och sessionsposter. En post som lagrats med en äldre `version` passerar genom `@migrate` när den läses. | Kommandon och behörighetsnoder. Den nya versionen registrerar sina egna i `on_load`. |
| Meddelanden som väntar på den. | Schemalagda uppgifter. Den nya versionen schemalägger sina egna. |
| Dess slumpströmmar. | Asynkron I/O som den gamla versionen startade, som avbryts som en urladdning avbryter den. |
| Dess plats i laddningsordningen, och mobbtyperna som den gör anspråk på igen i `on_load`. | Händelser som den prenumererade på. Den nya versionen prenumererar i `on_load`. |
| Målen som den lägger till igen i `on_load` som den gamla versionen lade till dem, med samma prioritet och kontroller och i samma ordning. De behåller sina platser i mobbar, körande eller inte, och den nya versionen besvarar deras anrop. | Ändringar av mål och vägar. Den nya versionen gör sina egna i `on_load`. Ett mål som den inte längre lägger till, eller lägger till på ett annat sätt, tas bort ur dess mobbar vid nästa tick utan ett `stop`-anrop, och ett straff eller en vägtyp som den inte längre sätter går tillbaka till vanillas vid nästa tick. |
| Andra pluginers handtag till tjänsterna som den exporterar igen, med en version som de bad om. | Dess egna uppslag av andra pluginers tjänster. Den nya versionen slår upp dem igen. |
| | Minnet i dess [liveinstans](live-instance.md#the-life-of-an-instance), som först får veta att den ska spara. |
| | Dess virtuella objekt. De tas bort från varje spelare när den nya versionen har laddats. |

Konfigurationen läses igen före den nya versionens `on_load`, så `Config.get` returnerar det som filen innehåller nu. Standardvärdena som den nya versionen skriver till den sparas när den tar över, så en version som nekas efter sin `on_load` lämnar filen som den var.

```calx
import calcite.{AbiError, GlobalCtx, LOG_LEVEL_INFO}
import calcite.attrs.{on_reload}
import calcite.kit.{log}

@on_reload
pub fn reloaded(ctx: GlobalCtx, previous: String) ! AbiError {
    try log(ctx, LOG_LEVEL_INFO, "replaced {previous}")
}
```

Funktionens struct, namngiven efter den i `CamelCase` (`Reloaded` här), läggs i `@plugin`-structen med pluginens andra delar.

## Tjänster {#services}

En plugin som exporterar [tjänster](services.md) laddas om medan dess anropare körs. Värden behåller versionskravet som varje plugin slog upp en tjänst med. En plugin som slår upp en tjänst med fler än 16 olika krav tar bara den exakta version som den hittade. En tjänst som den nya versionen exporterar igen under samma namn, med en version som uppfyller varje anropares krav, behåller sitt handtag: anropare fortsätter att anropa den med handtaget de har, och deras anrop når den gamla versionen fram till bytet och den nya från ticken efter.

En ny version som inte exporterar en tjänst igen, eller exporterar den med en version som en anropares krav inte godtar, bryter den anroparen: dess handtag skulle bli inaktuellt, och dess anrop skulle få `stale_handle`. Omladdningen nekas, och nekandet namnger anroparen och tjänsten, om inte anroparen laddas om efter den i samma omladdning, så att dess nya version slår upp tjänsten igen i `on_load`. En anropare vars nya version kommer att nekas av ett eget skäl, som ändrade behörigheter, räknas inte.

`--cascade` laddar om, efter pluginen, varje plugin som körs och som beror på den i `[dependencies]` eller slog upp en av dess tjänster, sedan pluginerna som beror på dem, alla i laddningsordning. Var och en sätts på plats i tur och ordning, som en egen omladdning. En beroende plugin som laddas om på det här sättet kontrolleras mot sin nya versions `[dependencies]`, så att en plugin och pluginerna som behöver den kan gå över till en ny huvudversion tillsammans. En beroende plugin vars nya version inte laddas fortsätter att köras som den var, och dess anrop till en tjänst som den nya versionen bröt får `stale_handle`. `/plugin reload all` laddar om varje plugin ändå, så en anropare senare i laddningsordningen stoppar det inte.

Om en anropares omladdning misslyckas efter att den slagit upp en tjänst återställer värden anroparens gamla versionskrav. De kraven gäller fortfarande för senare omladdningar av leverantören.

## När den nekas {#when-its-refused}

Servern nekar en omladdning, och den gamla versionen fortsätter att köras, där:

- indata spelas in eller upp, eftersom en inspelning inte kan hålla en plugins nya kod;
- servern stoppas eller startas om;
- en annan omladdning görs redo;
- pluginen varken körs eller inaktiverades för sina krascher, dess fil är borta eller två filer har dess id;
- versionen som körs eller den nya sätter `reloadable = false` i `plugin.toml`;
- pluginen är den lokala identitetsleverantören som används, eller översätter en aktiv anslutning;
- krascher har satt pluginen i karantän, eller en native plugin har laddats om 32 gånger under den här körningen;
- den nya versionen inte klarar kontrollerna som en start gör: dess API- eller protokollversion, dess förtroende eller dess bygge;
- pluginen genererar terräng, ändrar nätverkskrokar eller gör en registerändring som operatörens policy inte tillåter.
- den nya versionen får andra behörigheter eller betros annorlunda, anger en annan datamapp, eller så har dess paket ett annat datapaket;
- en plugin som beror på den behöver en version som den nya inte är, och inte laddas om efter den med en ny version som godtar den, eller den nya behöver en plugin som inte körs i versionen den ber om;
- den nya versionen bryter en plugin som anropar en av dess tjänster, och den pluginen inte laddas om efter den;
- den nya versionen tar bort ett fält från en händelse som pluginen definierar, eller ändrar ett fälts typ eller om det är föränderligt;
- dess konfigurationsfil inte kan läsas.

Varje nekande som kräver en omstart säger att man ska använda `/restart`, och varje som `--cascade` skulle släppa igenom säger det.

Med `reconfigure` kan en plugin lägga till, ändra eller ta bort egna [recept](registries.md#recipes) vid `/plugin reload`. Om bara recepten ändras kan spelarna fortsätta utan att klienten konfigureras om.

Den gamla versionen kör `on_unload` innan ersättningen kör `on_load`. Om ersättningens registreringar eller tjänsteexporter är inkompatibla, eller arbetarna inte kan byta till de nya registren, återupptas den gamla versionen med sina registreringar och tjänster.

Standardvärdet `plugin-reload-registry-policy=refuse` kräver `/restart` för ändringar i synkade register. Sätt `reconfigure` för att tillåta nya poster och [kompatibla ändringar av föremål](registries.md#items-on-vanilla-clients) utan att koppla bort spelare. Befintliga id:n, intervall för blocktillstånd och handtag förblir desamma. Pluginen kan också ersätta, inaktivera eller återställa egna föremål som bygger på vanilla-föremål. Övriga ändringar i befintliga poster, med undantag för pluginens egna recept, och ändringar av nätverkskrokar kräver fortfarande `/restart`. Omladdningar nekas under inspelning eller uppspelning.

## Native bibliotek {#native-libraries}

Ett native bibliotek kan inte laddas ur, så varje native omladdning mappar en egen kopia, i `cache/plugins/reload/<run>/`. Kopian skrivs bredvid sitt namn och byter namn på plats, så att en krasch inte lämnar något halvskrivet bibliotek att mappa. Varje kopia mappas i slutet av en tick, när den sätts på plats, så att bibliotekets konstruktorer körs där och aldrig utanför ticken. Gamla versioner stannar i minnet tills servern stoppas, vilket är varför en native plugin kan laddas om högst 32 gånger under en körning; en version som nekas efter att dess kopia mappats räknas också. En start tar bort kopiorna från servrar som har stoppats, och behåller de från en server som fortfarande körs och delar cachekatalogen. Värden stoppar inte trådar som en native plugin startar själv: avsluta dem i `on_unload`, annars fortsätter de att köra den gamla versionens kod.

Vid start mappas ett löst native bibliotek (`plugins/<id>.so`, `.dylib` eller `.dll`) från pluginkatalogen. Windows låter inte en mappad fil ersättas eller tas bort, så byt först namn på den, till ett namn som inte slutar på bibliotekets filändelse, som `<id>.dll.old`, och lägg sedan den nya versionen på dess plats. Paket och källkodspluginer mappas från cachen och kan ersättas som de är.

## Hot restarts {#hot-restarts}

Under en förvärmd `/restart` förbereder den nya processen native byggen, kompilerar WASM-moduler och värmer cachen för datapaket. Den kör ingen pluginkod förrän den gamla processen har sparat världen och lämnat över den. Den nya processen kör `on_load` med återställd sessionsdata och laddar bara paket från pluginer som startade framgångsrikt.

- Sparad data stannar på disk. Sessionsdata, schemalagda uppgifter, köade meddelanden och spelets slumpströmmar förs vidare för pluginer som laddas och, för tillstånd som ägs av spelare, spelare vars anslutningar lämnas över. Pluginminne förs inte vidare.
- Pågående asynkrona åtgärder förs inte vidare. Den nya processen startar sina egna åtgärder och kör vidareförda uppgifter först när den gamla processen släpper den.
- Om bara kommandon ändras kan klienter stanna i spelet och få det nya kommandoträdet. Andra kontraktsändringar kan kräva omkonfiguration eller en överföring. Om den nya processen misslyckas under prövotiden återupptas den gamla processen med sina pluginer.
