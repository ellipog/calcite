---
title: Oppgaver og meldinger
description: Kjør kode senere eller med faste mellomrom, og send data mellom instansene av en plugin og til andre plugins.
---

# Oppgaver og meldinger

En oppgave kaller en funksjon i en plugin etter en forsinkelse, én gang eller gjentatte ganger. Den kjører der eieren befinner seg når tiden er inne. En melding overfører byte mellom to instanser av en plugin eller til en annen plugin. Den kommer alltid fram i en senere fase, etter at kallet som sendte den, er ferdig. Dataene oppgaven eller meldingen trenger, følger med som byte.

Hvis en håndterer feiler, forkastes alle oppgavene den planla og meldingene den sendte, sammen med resten av endringene.

## Eksempel {#example}

Hvert femte minutt sender den globale instansen et tips til hver påloggede spiller. Meldingen behandles i regionen der spilleren befinner seg når meldingen kommer fram.

```calx
import calcite.{AbiError, GlobalCtx, Player, RegionCtx, Uuid}
import calcite.attrs.{every, message, plugin}
import calcite.kit.{Delivery, Text, To, tell}

@plugin(id: "tips", name: "Tips", version: "0.1.0")
pub struct Tips {
    round: Round
    tip: Tip
}

@message(region: "show")
pub struct Tip {
    player: Uuid
    text: String
}

@every(ticks: 6000)
pub fn round(ctx: GlobalCtx) ! AbiError {
    for info in try ctx.server_players() {
        let tip = Tip { player: Uuid { most: info.uuid_most, least: info.uuid_least }, text: String("Sneak to stand on the edge of a block.") }
        try tip.send(ctx, To.Player(Player { raw: info.player }), Delivery())
    }
}

pub fn show(ctx: RegionCtx, m: Tip) ! AbiError {
    let player = try ctx.player_by_uuid(m.player)
    try tell(ctx, player, Text.plain(m.text))
}
```

`@every` planlegger en gjentakende oppgave på den globale instansen når pluginen lastes inn. Verken oppgaver eller meldinger mellom pluginens egne instanser krever noen rettighet.

## Oppgaver {#tasks}

`task_schedule` følger eieren du velger med `TaskOn`. Bruk `TaskOn.Global` for den globale instansen eller `TaskOn.Player(p)` for en spiller. En global oppgave kjører i den globale fasen med en `GlobalCtx`. En spilleroppgave kjører i verdensfasen med en `RegionCtx` i regionen der spilleren befinner seg, og forsvinner når spilleren går ut. En chunkoppgave, på `TaskOn.Chunk(c)` med et handle fra [`chunk_at`](worlds-and-blocks.md#chunks), kjører i den samme fasen i regionen til chunken. Er chunken ikke ferdig lastet inn når oppgaven skal kjøre, hoppes kjøringen over. En oppgave som bare kjører én gang, går da tapt. Oppgaven forsvinner når chunken lastes ut. En entitetsoppgave, på `TaskOn.Entity(e)`, kjører i den samme fasen i regionen der entiteten er, og forsvinner når entiteten er borte eller lastes ut. Entiteten til en spiller regnes som spilleren.

`delay` og `period` angis i tick. En oppgave som planlegges i tick T, kjører første gang i tick T + `delay`. En `delay` på 0 teller som 1, så en oppgave kjører aldri i samme tick som den ble planlagt. Med `period` over 0 kjører den deretter på nytt for hvert intervall på `period` tick til den avbrytes eller eieren forsvinner. Med 0 kjører den én gang. Hvis ticken ikke har tid igjen til en oppgave som bare kjører én gang, kjører den i neste tick i stedet. Det gjør også en som serveren [stanser midtveis](#messages) fordi ticken er over. En oppgave som gjentas, hopper over den runden og venter på neste.

Pluginen velger et tall som identifiserer funksjonen som skal kalles. Hosten sender tallet tilbake sammen med bytene som ble angitt da oppgaven ble planlagt. `@task` på `fn(ctx: RegionCtx, captures: List<u8>)`, eller det samme med `GlobalCtx`, velger tallet og lager funksjonen `after(ctx, on, delay, period, captures)` for delen. Denne funksjonen planlegger oppgaven. Bruk `RegionCtx` for en oppgave som følger en spiller, en entitet eller en chunk, og `GlobalCtx` for en global oppgave. `@every(ticks:, delay:)` på `fn(ctx: GlobalCtx)` er en global tidsstyrt oppgave uten medfølgende data. Dataene kan være opptil 64 KiB. Ta med det oppgaven trenger for å finne målet igjen, for eksempel spillerens UUID, slik [Homes-eksempelet](../../../../../plugins/samples/homes/homes.calx) gjør i ventetiden før teleportering.

En plugin kan ha opptil 65 536 oppgaver. Oppgaver som planlegges i en region, blir registrert ved barrieren på slutten av ticken. Hvis flere regioner vil bruke de siste ledige plassene i samme tick, prioriteres de med lavest region-ID. Deretter gjelder rekkefølgen oppgavene ble planlagt i. Hosten logger hver avviste oppgave, og handlet blir ugyldig.

Fra og med API `1.159` kan du bruke `calcite.kit.schedule_until_leave` for å få beskjed når en spiller logger av, en entitet forsvinner eller lastes ut, eller en chunk lastes ut. Med to `@task`-deler planlegger `schedule_until_leave(ctx, TaskOn.Player(p), 20, 0, Ready.callback(), Left.callback(), captures)` at `Ready` skal kjøre etter 20 tick med en `RegionCtx`. Du kan også håndtere funksjonsnumrene selv i `on_call`.

Hvis eieren forsvinner før en registrert engangsoppgave kjører eller mens en gjentakende oppgave venter på å kjøre, blir oppgaven en global engangsoppgave med samme handle. Ingen kode fra pluginen kjøres under oppryddingen. `on_leave` (her `Left`) er satt opp til neste oppgavetick og får de opprinnelige bytene i `captures` og en `GlobalCtx` uten tilgang til regionen. Det vanlige tidsbudsjettet per tick gjelder, og du kan fortsatt avbryte oppgaven. Da er øktdataene til spilleren borte, et spillerhandle du har tatt vare på, gir `stale_handle`, og den samme spilleren kan allerede være tilbake. Legg alt du trenger i `captures`, med et eget merke for hver reservasjon og ikke bare UUID-en.

En nytilknyttet eier har 600 tick på å dukke opp. Hvis en foreløpig entitet aldri dukker opp, regnes den som borte for en registrert oppgave når fristen går ut. Flytting mellom regioner, et midlertidig opphold uten region eller en pause mens klienten konfigureres, regnes ikke som at eieren forsvinner. `on_leave` utløses ikke hvis planleggingen mislykkes, en engangsoppgave fullføres normalt, oppgaven avbrytes, endringene rulles tilbake, oppgaven avvises ved barrieren eller pluginen lastes ut eller erstattes. Når serveren stoppes, kjører ingen av de to, så rydd opp i det du har lagret, i `on_unload` eller ved neste innlasting. En hot restart beholder oppgaven.

En engangsoppgave som skal kjøre mens chunken ikke er helt lastet inn, blir stående og kjører senere. Med `task_schedule` går den tapt.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `task_schedule(owner, key, delay, period, callback, captures)` | Planlegger en oppgave og returnerer handlet. `owner` er en `TASK_OWNER_*` og `key` er handlet, eller 0 for den globale instansen. Du kan bruke `schedule(ctx, on, delay, period, callback, captures)` og `@task` via `after`. Region eller global instans. | `bad_argument` ved ukjent eier, mer enn 64 KiB medfølgende data eller 65 536 oppgaver i pluginen. `bad_handle` hvis nøkkelen er et handle av feil type for eieren. `stale_handle` for en spiller som var frakoblet ved starten av ticken, for en entitet som ikke er der, og for et chunkhandle som ikke lenger er gyldig. |
| `task_schedule_until_leave(owner, key, delay, period, callback, on_leave, captures)` | Returnerer et handle for en oppgave som følger en spiller, en entitet eller en chunk. Et regionalt handle er foreløpig fram til barrieren. Kan kalles fra `RegionCtx`, `GlobalCtx` og `ServerCtx`. | Feilene for `task_schedule` gjelder også her. `TaskOn.Global` gir også `bad_argument`. |
| `task_cancel(task)` | Avbryter en oppgave, også en som skal kjøre i denne ticken og ennå ikke har kjørt. Du kan bruke `cancel_task(ctx, task)`. Region eller global instans. | `bad_handle` hvis handlet ikke viser til en oppgave. `stale_handle` hvis oppgaven ikke lenger venter eller tilhører en annen plugin. |

Bruk `task_current` i en oppgave for å få handlet. En engangsoppgave har da forlatt køen. For en gjentakende oppgave ser `task_queued` neste kjøring til den avbrytes. `task_pending` og `task_cancel_all` ser de samme oppgavene som `task_cancel`, også endringene i dette kallet og regionens foreløpige handler. En spiller kan ta med en oppgave til en annen region i samme økt. Endringer fra andre regioner blir synlige ved barrieren. Oppgaver planlagt etter en felles avbrytelse blir værende. `task_cancel_all` avbryter alle oppgavene pluginen kan se for alle spillere og i alle regioner, også timerne fra `@every`. Vil du bare avbryte noen, ser du på eieren i hver rad fra `task_pending` og avbryter dem med `task_cancel`. Det et tjenestekall planlegger eller avbryter, vises først når det ytterste kallet er ferdig. Etter en hot restart kjører en allerede forfalt engangsoppgave fra `task_schedule` fortsatt, men du kan ikke lenger se eller avbryte den. En forfalt oppgave fra `task_schedule_until_leave` blir stående i køen under overføringen. Du kan se og avbryte den til den kjører eller den nye hosten bekrefter at eieren er borte.

## Meldinger {#messages}

En melding sendes til en `To`. Velg `To.Global` for pluginens globale instans, eller `To.Player(p)`, `To.Entity(e)` eller `To.Chunk(c)` for regionen der spilleren, entiteten eller chunken er når meldingen kommer fram. En melding til en entitet forkastes hvis entiteten er borte eller lastet ut innen da, og en melding til en chunk forkastes hvis chunken ikke er lastet inn. Når sendingen lykkes, er meldingen godtatt, ikke levert. Målet kan fortsatt forsvinne før den kommer fram.

Mottakeren skiller meldingene fra hverandre ved hjelp av et kanalnummer. En struktur med `@message(channel:, region:, global:)` sendes med strukturens egen `send(ctx, to, how)`, som koder den som NBT. Den leses fra kanalen, som vanligvis får et nummer basert på navnet til strukturen. `region` og `global` angir hvilke funksjoner som håndterer meldingen ved mottak, henholdsvis `fn(ctx: RegionCtx, m: Self) ! AbiError` og det samme med `GlobalCtx`. Hvis det ikke finnes en håndterer ved mottak, forkastes meldingen. Håndtereren får ikke vite hvem som sendte meldingen eller hvilken spiller den ble sendt til, så ta dette med i meldingen.

`Delivery` angir hva som skjer hvis spilleren har forlatt serveren når meldingen skal leveres. Som standard forkastes meldingen. Med `Delivery { offline_keep: true }` beholdes den til spilleren kommer tilbake. Serveren kan beholde opptil 1 024 meldinger på til sammen 8 MiB. Meldinger utover dette forkastes. Med `Delivery { load: true }` beholdes en melding til en chunk som ikke er lastet inn, innenfor de samme grensene mens serveren laster inn chunken. Chunken bruker en av plassene i [`plugin-terrain-tickets`](../guide/configuration.md), som alle plugins deler, så meldingen venter så lenge alle er opptatt. Chunken kan lastes ut igjen når meldingen er levert.

En melding kan også komme fram i en tick som ikke har tid igjen til pluginen. Da venter den til neste tick og leveres før nyere meldinger. Det samme gjør resten av meldingene i en tick når pluginen har fått én og det er mindre enn en tidel igjen av tick-budsjettet. Slik blir ikke mange små meldinger til en feil til sammen. Opptil 1 024 meldinger på til sammen 8 MiB kan vente slik på serveren. Meldinger utover dette forkastes, og det står i loggen. Når halvparten av dette er brukt, får en plugin som fortsatt hadde meldinger på vent, dem til budsjettet er brukt opp, og da er det igjen en feil å gå over det.

På en server som henger etter, kan ticken ta slutt mens en handler kjører. Serveren stanser da kallet, og [ingenting det la i kø, skjer](capabilities-and-budgets.md#budgets). Meldingen behandles én gang til fra begynnelsen i neste tick, foran nyere meldinger, og da er det bare pluginens tick-budsjett som kan stanse den. Filer den skrev i [datamappen](data-and-config.md#the-data-folder), blir liggende, så en handler som skriver dem, må tåle å gjøre det to ganger. Det samme gjelder en oppgave som bare kjører én gang.

Hosten ruter meldinger ved barrieren på slutten av hver tick og ved starten av den globale fasen og verdensfasen. Hver melding går til neste fase der målet kjører. Rekkefølgen er fast. Først kommer lagrede meldinger, deretter meldingene fra den globale instansen og så meldingene fra regionene i stigende rekkefølge etter region-ID. Meldingene fra hver avsender kommer i den rekkefølgen de ble sendt. En melding fra den globale instansen når spillerens region i verdensfasen i samme tick. En melding fra en region til den globale instansen kommer fram i neste globale fase. Det er senere i samme tick hvis den ble sendt i pakkefasen. En melding fra en region til en spiller kommer fram i pakkefasen i neste tick. I dag kjører serveren hele verdenen som én region.

| Kall | Virkning | Mulige feil |
| --- | --- | --- |
| `message_send(target, key, channel, payload, flags)` | Sender data på en kanal til en av pluginens egne instanser. `target` er en `MESSAGE_TARGET_*` og `key` er handlet, eller 0 for den globale instansen. `flags` følger `Delivery` med 1 for å beholde meldingen for en frakoblet spiller og 2 for å laste inn en chunk. Du kan bruke `send(ctx, to, channel, payload, how)` eller en `@message`-strukturs `send`. Region, global instans eller nettverkskall. Ved nettverkskall sendes meldingen først når kallet er fullført uten feil. | `bad_argument` ved ukjent mål, `flags` over 3 eller mer enn 1 MiB data. `bad_handle` og `stale_handle` som for `task_schedule`. `unsupported` for en entitet i et nettverkskall. |
| `message_send_plugin(plugin, channel, payload)` | Sender data på en kanal til den globale instansen av en annen plugin, angitt med ID. Krever `messaging`, som innvilges på forespørsel. Du kan bruke `send_plugin(ctx, plugin, channel, payload)`. Region eller global instans. | `missing_capability` uten `messaging`. `not_found` hvis pluginen ikke er lastet inn. `bad_argument` ved mer enn 1 MiB data. |

Mottakerpluginen får dataene på kanalen i den globale instansen på samme måte som den får sine egne meldinger. En `@message`-struktur der med eksplisitt `channel:` og en `global`-håndterer leser dataene. Avsenderen oppgir derfor kanalen og NBT-dataene for en struktur med de samme feltene, for eksempel `send_plugin(ctx, String("other"), 7, to_bytes(m.to_nbt()))`.

Når en plugin lastes ut, forkastes oppgavene og alle meldinger til og fra pluginen.

I en plugin med en [live-instans](live-instance.md#later) ser oppgaver og meldinger minnet til instansen, men de kan ikke bruke `live_*`-funksjonene.

Se [oppgaver](api/task.md) og [meldinger](api/message.md).
