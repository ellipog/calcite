---
title: Uppgifter och meddelanden
description: Köra kod senare eller med en timer, och skicka data mellan en plugins instanser och till andra pluginer.
---

# Uppgifter och meddelanden

En uppgift kör ett återanrop i en plugin efter en fördröjning, en gång eller upprepat, var det den följer än befinner sig när den förfaller. Ett meddelande bär bytes från en av en plugins instanser till en annan, eller till en annan plugin, och kommer fram i en senare fas, aldrig under anropet som skickade det. Det som en uppgift eller ett meddelande behöver följer med som bytes.

En hanterare som misslyckas schemalägger inga uppgifter och skickar inga meddelanden: det som den schemalade och skickade kastas med resten av dess ändringar.

## Exempel {#example}

Var femte minut skickar den globala instansen ett tips till varje inloggad spelare. Meddelandet hanteras i regionen som håller spelaren när det kommer fram.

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

`@every` schemalägger en upprepad uppgift på den globala instansen när pluginen laddas. Varken uppgifter eller meddelanden mellan en plugins egna instanser kräver någon behörighet.

## Uppgifter {#tasks}

`task_schedule` följer den ägare du anger med `TaskOn`. Använd `TaskOn.Global` för den globala instansen eller `TaskOn.Player(p)` för en spelare. En global uppgift körs i den globala fasen med en `GlobalCtx`. En spelares uppgift körs i världsfasen, i regionen som håller spelaren då, med en `RegionCtx`, och försvinner när spelaren lämnar. En chunks uppgift, på `TaskOn.Chunk(c)` med ett handtag från [`chunk_at`](worlds-and-blocks.md#chunks), körs i samma fas i chunkens region. En körning som infaller medan chunken inte är helt inläst hoppas över, så en uppgift som körs en gång går då förlorad. Den försvinner när chunken laddas ur. En entitets uppgift, på `TaskOn.Entity(e)`, körs i samma fas i regionen som håller entiteten, och försvinner när entiteten är borta eller laddas ur. En spelares entitet räknas som spelaren.

`delay` och `period` anges i tickar. En uppgift som schemaläggs i tick T körs första gången i tick T + `delay`, och en `delay` på 0 räknas som 1, så en uppgift körs aldrig i ticken som schemalade den. Med en `period` över 0 körs den igen var `period`:e tick efter det, tills den avbryts eller dess ägare försvinner; med 0 körs den en gång. Om en tick inte har tid kvar för en uppgift som körs en gång körs den i nästa tick i stället. Det gör också en som servern [stoppar halvvägs](#messages) för att ticken är slut. En som upprepas hoppar över den omgången och väntar på nästa.

Återanropet är ett nummer som pluginen väljer, och värden lämnar tillbaka det med fångsterna: bytena som angavs när uppgiften schemalades. `@task` på `fn(ctx: RegionCtx, captures: List<u8>)`, eller detsamma med `GlobalCtx`, väljer numret och skapar delens `after(ctx, on, delay, period, captures)`, som schemalägger den. Använd `RegionCtx` för en uppgift på en spelare, en entitet eller en chunk och `GlobalCtx` för en global. `@every(ticks:, delay:)` på `fn(ctx: GlobalCtx)` är en global timer utan fångster. Fångster kan vara upp till 64 KiB. Lägg i dem det som uppgiften behöver för att hitta sitt mål igen, som en spelares UUID, som uppvärmningen i [Homes-exemplet](../../../../../plugins/samples/homes/homes.calx) gör.

En plugin kan ha upp till 65 536 uppgifter. En uppgift som schemaläggs i en region bekräftas vid barriären i slutet av ticken. Om flera regioner tar pluginens sista lediga platser i en tick vinner de lägre region-id:na, sedan ordningen som uppgifterna schemalades i; värden loggar varje uppgift som den avvisar, och dess handtag blir inaktuellt.

Från och med API `1.159` kan du använda `calcite.kit.schedule_until_leave` för att få ett återanrop när en spelare loggar ut, en entitet försvinner eller laddas ur, eller en chunk laddas ur. Med två `@task`-delar schemalägger `schedule_until_leave(ctx, TaskOn.Player(p), 20, 0, Ready.callback(), Left.callback(), captures)` en körning av `Ready` efter 20 tickar med en `RegionCtx`. Du kan också hantera återanropsnumren själv i `on_call`.

Om ägaren försvinner innan en bekräftad engångsuppgift körs eller medan nästa upprepning väntar blir uppgiften en global engångsuppgift med samma handtag. Ingen kod från pluginen körs under städningen. `on_leave` (här `Left`) är schemalagt till nästa uppgiftstick och får de ursprungliga bytena i `captures` och en `GlobalCtx` utan tillgång till regionen. Den vanliga tidsbudgeten per tick gäller och du kan fortfarande avbryta uppgiften. Då är spelarens sessionsdata borta, ett sparat spelarhandtag ger `stale_handle` och samma spelare kan redan vara tillbaka. Lägg allt du behöver i `captures`, med ett eget märke för varje reservation och inte bara UUID:t.

En ny ägare har 600 tickar på sig att dyka upp när uppgiften knyts till den. Om en preliminär entitet aldrig dyker upp räknas den som försvunnen för en bekräftad uppgift när tiden går ut. Ägaren räknas inte som försvunnen vid byte av region, tillfällig avsaknad av region eller paus för klientkonfiguration. `on_leave` utlöses aldrig när schemaläggningen misslyckas, en engångsuppgift avslutas normalt, en uppgift avbryts, ändringar återställs, uppgiften avvisas vid barriären eller pluginen laddas ur eller ersätts. När servern stoppas körs ingen av de två, så städa det du har sparat i `on_unload` eller vid nästa inläsning. En hot restart behåller uppgiften.

En engångsuppgift som ska köras medan dess chunk inte är helt inläst ligger kvar och körs senare. Med `task_schedule` går den förlorad.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `task_schedule(owner, key, delay, period, callback, captures)` | Schemalägger en uppgift och returnerar dess handtag. `owner` är en `TASK_OWNER_*` och `key` dess handtag, eller 0 för den globala instansen. `schedule(ctx, on, delay, period, callback, captures)` och `@task`s `after` omsluter det. Region eller global instans. | `bad_argument` för en okänd ägare, fångster över 64 KiB eller en plugin med 65 536 uppgifter. `bad_handle` för en nyckel som inte är ägarens sorts handtag. `stale_handle` för en spelare som inte är inloggad vid tickens start, en entitet som inte finns där, och ett chunkhandtag som inte längre gäller. |
| `task_schedule_until_leave(owner, key, delay, period, callback, on_leave, captures)` | Returnerar ett handtag för en uppgift som följer en spelare, en entitet eller en chunk. Ett regionalt handtag är preliminärt fram till barriären. Kan anropas från `RegionCtx`, `GlobalCtx` och `ServerCtx`. | Felen för `task_schedule` gäller även här. `TaskOn.Global` ger också `bad_argument`. |
| `task_cancel(task)` | Avbryter en uppgift, även en som förfaller den här ticken och inte har körts ännu. `cancel_task(ctx, task)` omsluter det. Region eller global instans. | `bad_handle` för ett handtag som inte är en uppgift. `stale_handle` om uppgiften inte längre väntar eller om den tillhör en annan plugin. |

Använd `task_current` i en uppgift för att få dess handtag. En engångsuppgift har då lämnat kön. För en återkommande uppgift ser `task_queued` nästa körning tills den avbryts. `task_pending` och `task_cancel_all` ser samma uppgifter som `task_cancel`, även ändringarna i anropet och regionens tillfälliga handtag. En spelare kan ta med en uppgift till en annan region i samma session. Ändringar i andra regioner syns vid barriären. Uppgifter som schemaläggs efter en gemensam avbrytning blir kvar. `task_cancel_all` avbryter alla uppgifter som pluginen ser för alla spelare och i alla regioner, även timrarna från `@every`. Vill du bara avbryta några tittar du på ägaren i varje rad från `task_pending` och avbryter dem med `task_cancel`. Det ett tjänsteanrop schemalägger eller avbryter syns först när det yttersta anropet är klart. Efter en hot restart körs en redan förfallen engångsuppgift från `task_schedule` ändå, men du kan inte längre se eller avbryta den. En förfallen uppgift från `task_schedule_until_leave` ligger kvar i kön under överlämningen. Du kan se och avbryta den tills den körs eller den nya värden bekräftar att ägaren är borta.

## Meddelanden {#messages}

Ett meddelande går till en `To`: `To.Global`, pluginens globala instans, eller `To.Player(p)`, `To.Entity(e)` eller `To.Chunk(c)`, regionen som håller spelaren, entiteten eller chunken när meddelandet kommer fram. Ett meddelande till en entitet kastas om entiteten är borta eller urladdad då, och ett till en chunk om chunken inte är inläst. När sändningen lyckas har meddelandet godtagits, inte levererats: målet kan fortfarande försvinna innan det kommer fram.

Mottagaren skiljer meddelanden åt med kanal, ett nummer. En struct med `@message(channel:, region:, global:)` skickas med sin `send(ctx, to, how)`, som kodar den som NBT, och läses tillbaka på kanalen, som standard ett nummer som görs av structens namn. `region` och `global` namnger funktionerna, `fn(ctx: RegionCtx, m: Self) ! AbiError` och detsamma med `GlobalCtx`, som hanterar den där den kommer fram. Ett meddelande utan hanterare där det kommer fram kastas. Hanteraren får inte veta vem som skickade meddelandet, eller vilken spelare det gick till, så lägg det i meddelandet.

`Delivery` anger vad som ska göras med ett meddelande till en spelare som har lämnat när det levereras. Som standard kastas det. Med `Delivery { offline_keep: true }` behålls det tills spelaren ansluter igen, upp till 1 024 behållna meddelanden och 8 MiB av dem på servern; därutöver kastas det. Med `Delivery { load: true }` behålls ett meddelande till en chunk som inte är inläst inom samma gränser medan servern läser in chunken. Chunken tar en av platserna i [`plugin-terrain-tickets`](../guide/configuration.md), som alla pluginer delar, så meddelandet väntar medan alla är upptagna. Chunken kan laddas ur igen när meddelandet har levererats.

Ett meddelande kan också komma fram i en tick som inte har tid kvar för pluginen. Då väntar det till nästa tick och går före nyare meddelanden. Det gör också resten av en ticks meddelanden när pluginen har fått ett och mindre än en tiondel av dess tickbudget är kvar, så att många små inte tillsammans blir ett fel. Upp till 1 024 meddelanden och 8 MiB av dem kan vänta så på servern; därutöver kastas de och det står i loggen. När hälften av det är upptaget får en plugin som fortfarande hade meddelanden på väntan dem tills budgeten är slut, och att gå över den är åter ett fel.

På en server som ligger efter kan ticken ta slut medan en hanterare körs. Servern stoppar då anropet, och [inget av det som anropet köade händer](capabilities-and-budgets.md#budgets). Meddelandet hanteras en gång till från början i nästa tick, före nyare meddelanden, och då är det bara pluginens tickbudget som kan stoppa det. Filer som skrevs i [datamappen](data-and-config.md#the-data-folder) blir kvar, så en hanterare som skriver dem måste kunna göra det två gånger. Detsamma gäller en uppgift som körs en gång.

Värden dirigerar meddelanden vid barriären i slutet av varje tick och igen när den globala fasen och världsfasen startar. Vart och ett går, i en fast ordning, till nästa fas som kör dess mål: behållna meddelanden först, sedan den globala instansens, sedan varje regions i stigande region-id, varje avsändares i den ordning den skickade dem. Ett meddelande från den globala instansen når en spelares region i världsfasen i samma tick. Ett meddelande från en region till den globala instansen kommer fram i nästa globala fas, vilket är senare i samma tick om det skickades i paketfasen. Ett meddelande från en region till en spelare kommer fram i paketfasen i nästa tick. Servern kör i dag världen som en region.

| Anrop | Gör | Misslyckas med |
| --- | --- | --- |
| `message_send(target, key, channel, payload, flags)` | Skickar en payload på en kanal till en av pluginens egna instanser. `target` är en `MESSAGE_TARGET_*` och `key` dess handtag, eller 0 för den globala instansen. `flags` är `Delivery`s: 1 för att behålla det för en offline-spelare, och 2 för att läsa in en chunk. `send(ctx, to, channel, payload, how)` och en `@message`-structs `send` omsluter det. Region, global instans eller nätanrop. Från ett nätanrop går det ut först när anropet returnerar framgångsrikt. | `bad_argument` för ett okänt mål, `flags` över 3 eller en payload över 1 MiB. `bad_handle` och `stale_handle` som `task_schedule` ger dem. `unsupported` för en entitet i ett nätanrop. |
| `message_send_plugin(plugin, channel, payload)` | Skickar en payload på en kanal till en annan plugins globala instans, efter dess id. Kräver `messaging`, som beviljas på begäran. `send_plugin(ctx, plugin, channel, payload)` omsluter det. Region eller global instans. | `missing_capability` utan `messaging`. `not_found` för en plugin som inte är laddad. `bad_argument` för en payload över 1 MiB. |

Den mottagande pluginen får payloaden på kanalen i sin globala instans, som den får sina egna meddelanden. En `@message`-struct där med en uttrycklig `channel:` och en `global`-hanterare läser den, så avsändaren skickar den kanalen och NBT för en struct med samma fält: `send_plugin(ctx, String("other"), 7, to_bytes(m.to_nbt()))`.

När en plugin laddas ur kastas dess uppgifter och meddelandena till och från den.

I en plugin med en [liveinstans](live-instance.md#later) ser uppgifter och meddelanden dess minne, men de kan inte använda `live_*`-funktionerna.

Referens: [task](api/task.md), [message](api/message.md).
