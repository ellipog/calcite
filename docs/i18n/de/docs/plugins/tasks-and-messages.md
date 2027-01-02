---
title: Aufgaben und Nachrichten
description: Aufgaben planen und Nachrichten zwischen Plugin-Instanzen austauschen.
---

# Aufgaben und Nachrichten

Mit einer Aufgabe lässt du einen Plugin-Callback nach einer Wartezeit einmal oder regelmäßig ausführen. Wo er läuft, hängt davon ab, wo sich sein Ziel zu diesem Zeitpunkt befindet. Mit Nachrichten überträgst du Bytes zwischen den Instanzen deines Plugins oder an ein anderes Plugin. Die Nachricht kommt erst in einer späteren Phase an, wenn der sendende Aufruf bereits beendet ist. Alle benötigten Daten gibst du der Aufgabe oder Nachricht als Bytes mit.

Schlägt ein Handler fehl, verwirft der Host mit dessen übrigen Änderungen auch alle eingeplanten Aufgaben und versendeten Nachrichten dieses Aufrufs.

## Beispiel {#example}

Alle fünf Minuten sendet die globale Instanz allen Spielern, die online sind, einen Tipp. Die Nachricht verarbeitet jeweils die Region, in der sich der Spieler bei der Zustellung befindet.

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

Beim Laden des Plugins plant `@every` eine wiederkehrende Aufgabe für die globale Instanz ein. Für Aufgaben und Nachrichten zwischen Instanzen deines eigenen Plugins brauchst du keine besondere Berechtigung.

## Aufgaben {#tasks}

Mit `task_schedule` planst du eine Aufgabe für den mit `TaskOn` gewählten Besitzer. `TaskOn.Global` steht für die globale Instanz, `TaskOn.Player(p)` für einen Spieler. Globale Aufgaben laufen in der globalen Phase mit einem `GlobalCtx`. Aufgaben für Spieler laufen in der Weltphase mit einem `RegionCtx` in der jeweils aktuellen Region des Spielers. Verlässt er den Server, endet die Aufgabe. Mit `TaskOn.Chunk(c)` und einem Handle aus [`chunk_at`](worlds-and-blocks.md#chunks) bindest du die Aufgabe an einen Chunk. Sie läuft ebenfalls in der Weltphase in der Region des Chunks. Ist der Chunk zum Ausführungszeitpunkt noch nicht vollständig geladen, entfällt dieser Durchlauf. Bei einer einmaligen Aufgabe entfällt damit die ganze Aufgabe. Beim Entladen des Chunks endet die Aufgabe. Mit `TaskOn.Entity(e)` läuft sie in derselben Phase in der Region der Entität und endet, sobald die Entität verschwindet oder entladen wird. Die Entität eines Spielers zählt als der Spieler selbst.

Du gibst `delay` und `period` in Ticks an. Planst du eine Aufgabe in Tick T ein, läuft sie zum ersten Mal in Tick T + `delay`. Ein `delay` von 0 zählt als 1. Die Aufgabe läuft also frühestens im nächsten Tick. Ist `period` größer als 0, wiederholt sich die Aufgabe danach alle `period` Ticks, bis du sie abbrichst oder ihr Besitzer wegfällt. Bei 0 läuft sie nur einmal. Reicht die Zeit im Tick nicht mehr aus, verschiebt der Host eine einmalige Aufgabe auf den nächsten Tick. Das gilt auch, wenn er sie [mittendrin abbricht](#messages), weil der Tick vorbei ist. Eine wiederkehrende Aufgabe setzt diesen Durchlauf aus und wartet auf den nächsten regulären Termin.

Das Plugin wählt eine Nummer für den Callback. Der Host gibt sie zusammen mit den Bytes zurück, die du beim Einplanen als sogenannte Captures übergeben hast. Setzt du `@task` vor `fn(ctx: RegionCtx, captures: List<u8>)` oder die entsprechende Funktion mit `GlobalCtx`, wählt das Attribut die Nummer und erzeugt für die Komponente die Methode `after(ctx, on, delay, period, captures)` zum Einplanen der Aufgabe. Verwende `RegionCtx` für Spieler, Entitäten und Chunks und `GlobalCtx` für globale Aufgaben. Mit `@every(ticks:, delay:)` vor `fn(ctx: GlobalCtx)` richtest du einen globalen Timer ohne Captures ein. In den Captures hast du bis zu 64 KiB Platz für alles, was die Aufgabe braucht, um ihr Ziel wiederzufinden. So speichert das [Beispielplugin Homes](../../../../../plugins/samples/homes/homes.calx) für die Wartezeit vor der Teleportation die UUID des Spielers.

Ein Plugin kann bis zu 65.536 Aufgaben haben. Aufgaben aus einer Region übernimmt der Host an der Barriere am Ende des Ticks. Beanspruchen mehrere Regionen im selben Tick die letzten freien Plätze des Plugins, haben niedrigere Regions-IDs Vorrang. Innerhalb einer Region zählt die Reihenfolge, in der die Aufgaben eingeplant wurden. Der Host protokolliert jede abgelehnte Aufgabe. Ihr Handle wird ungültig.

Ab API `1.159` kannst du mit `calcite.kit.schedule_until_leave` einen Callback erhalten, wenn ein Spieler den Server verlässt, eine Entität verschwindet oder entladen wird oder ein Chunk entladen wird. Bei zwei `@task`-Komponenten plant `schedule_until_leave(ctx, TaskOn.Player(p), 20, 0, Ready.callback(), Left.callback(), captures)` den Aufruf von `Ready` nach 20 Ticks mit einem `RegionCtx` ein. Du kannst die Callback-Nummern auch selbst in `on_call` auswerten.

Verschwindet der Besitzer vor der Ausführung einer bestätigten einmaligen Aufgabe oder während eine Wiederholung aussteht, wird sie unter demselben Handle zu einer einmaligen globalen Aufgabe. Beim Aufräumen läuft kein Plugin-Code. `on_leave` (hier `Left`) ist für den nächsten Aufgabentick vorgesehen und erhält die ursprünglichen `captures` und einen `GlobalCtx` ohne Regionszugriff. Das übliche Tickbudget gilt weiterhin und du kannst die Aufgabe immer noch abbrechen. Die Sitzungsdaten des Spielers sind dann schon weg, ein aufbewahrtes Spieler-Handle ergibt `stale_handle`, und derselbe Spieler kann bereits zurück sein. Lege alles Nötige in `captures` ab, mit einem eigenen Kennzeichen für jede Reservierung und nicht nur der UUID.

Ein neu zugeordneter Besitzer hat 600 Ticks Zeit, um zu erscheinen. Erscheint eine vorläufige Entität nie, gilt sie für eine bestätigte Aufgabe nach Ablauf dieser Frist als verschwunden. Ein Regionswechsel, eine vorübergehend fehlende Regionszuordnung oder eine Pause zur Clientkonfiguration gelten nicht als Verlust des Besitzers. `on_leave` entfällt bei fehlgeschlagener Planung, regulärem Abschluss einer einmaligen Aufgabe, Abbruch, Rollback, Ablehnung an der Barriere sowie beim Entladen oder Ersetzen des Plugins. Beim Stoppen des Servers läuft keiner der beiden Callbacks. Räume Gespeichertes deshalb in `on_unload` oder beim nächsten Laden auf. Bei einem Hot-Restart bleibt die Aufgabe erhalten.

Eine einmalige Aufgabe, deren Chunk zum Ausführungszeitpunkt nicht vollständig geladen ist, bleibt ausstehend und läuft später. Mit `task_schedule` geht sie verloren.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `task_schedule(owner, key, delay, period, callback, captures)` | Plant eine Aufgabe ein und gibt ihr Handle zurück. `owner` ist eine Konstante der Form `TASK_OWNER_*` und `key` das zugehörige Handle oder 0 für die globale Instanz. Du kannst dafür `schedule(ctx, on, delay, period, callback, captures)` oder die von `@task` erzeugte Methode `after` verwenden. In Regionen und in der globalen Instanz verfügbar. | `bad_argument` bei unbekanntem Besitzertyp, mehr als 64 KiB Captures oder bereits 65.536 Aufgaben im Plugin. `bad_handle` bei einem Handle, dessen Typ nicht zum Besitzer passt. `stale_handle`, wenn der Spieler zu Tickbeginn nicht online war, die Entität fehlt oder das Chunk-Handle nicht mehr gültig ist. |
| `task_schedule_until_leave(owner, key, delay, period, callback, on_leave, captures)` | Gibt das Handle einer Aufgabe für einen Spieler, eine Entität oder einen Chunk zurück. Ein regionales Handle ist bis zur Barriere vorläufig. Verfügbar in `RegionCtx`, `GlobalCtx` und `ServerCtx`. | Es gelten die Fehler von `task_schedule`. Auch `TaskOn.Global` führt zu `bad_argument`. |
| `task_cancel(task)` | Bricht eine Aufgabe ab. Das geht auch dann noch, wenn sie im aktuellen Tick fällig ist, aber noch nicht gelaufen ist. Dafür kannst du `cancel_task(ctx, task)` verwenden. In Regionen und in der globalen Instanz verfügbar. | `bad_handle`, wenn das Handle keine Aufgabe bezeichnet. `stale_handle`, wenn die Aufgabe nicht mehr aussteht oder einem anderen Plugin gehört. |

`task_current` liefert innerhalb einer Aufgabe ihr Handle. Eine einmalige Aufgabe hat die Warteschlange dann schon verlassen. Bei einer wiederholten Aufgabe sieht `task_queued` bis zum Abbruch die nächste Ausführung. `task_pending` und `task_cancel_all` sehen dieselben Aufgaben wie `task_cancel`, einschließlich der Änderungen dieses Aufrufs und der vorläufigen Handles der Region. Ein Spieler kann eine Aufgabe in derselben Sitzung in eine andere Region mitnehmen. Änderungen anderer Regionen werden an der Barriere sichtbar. Danach neu geplante Aufgaben bleiben vom Abbruch verschont. `task_cancel_all` bricht für alle Spieler und Regionen jede für das Plugin sichtbare Aufgabe ab, einschließlich der Timer von `@every`. Willst du nur einige abbrechen, sieh dir den Besitzer jeder Zeile von `task_pending` an und brich diese Aufgaben mit `task_cancel` ab. Was ein Dienstaufruf plant oder abbricht, ist erst sichtbar, wenn der äußerste Aufruf beendet ist. Nach einem Hot-Restart läuft eine bereits fällige einmalige Aufgabe aus `task_schedule` noch, lässt sich aber weder anzeigen noch abbrechen. Eine bereits fällige Aufgabe aus `task_schedule_until_leave` bleibt während der Übergabe eingeplant. Du kannst sie sehen und abbrechen, bis sie läuft oder der neue Host bestätigt, dass der Besitzer nicht mehr da ist.

## Nachrichten {#messages}

Mit `To` bestimmst du das Ziel einer Nachricht. `To.Global` adressiert die globale Instanz des Plugins. Bei `To.Player(p)`, `To.Entity(e)` oder `To.Chunk(c)` geht die Nachricht an die Region, in der sich der Spieler, die Entität oder der Chunk bei der Zustellung befindet. Ist die Entität dann verschwunden oder entladen oder ist der Chunk nicht geladen, verwirft der Host die Nachricht. Ein erfolgreicher Sendeaufruf bestätigt nur die Annahme. Bis zur Zustellung kann das Ziel noch wegfallen.

Der Empfänger unterscheidet Nachrichten anhand ihrer Kanalnummer. Eine mit `@message(channel:, region:, global:)` markierte Struktur verschickst du mit ihrer Methode `send(ctx, to, how)`. Diese kodiert die Struktur als NBT. Beim Empfang wird sie auf demselben Kanal wieder eingelesen. Standardmäßig leitet sich die Kanalnummer vom Namen der Struktur ab. Mit `region` und `global` benennst du die zuständigen Funktionen am Ziel. Für Regionen lautet die Signatur `fn(ctx: RegionCtx, m: Self) ! AbiError`, für die globale Instanz verwendest du entsprechend `GlobalCtx`. Fehlt am Ziel ein passender Handler, verwirft der Host die Nachricht. Der Handler erfährt weder den Absender noch den adressierten Spieler. Gib diese Angaben daher in der Nachricht mit.

Mit `Delivery` legst du fest, was passiert, wenn der Spieler vor der Zustellung den Server verlässt. Standardmäßig verwirft der Host die Nachricht. Mit `Delivery { offline_keep: true }` bewahrt er sie auf, bis der Spieler wieder beitritt. Serverweit ist Platz für bis zu 1.024 Nachrichten mit insgesamt höchstens 8 MiB. Darüber hinaus verwirft der Host weitere Nachrichten. Mit `Delivery { load: true }` wartet eine Nachricht an einen ungeladenen Chunk innerhalb derselben Grenzen, bis der Server ihn geladen hat. Dafür belegt der Chunk eines der [`plugin-terrain-tickets`](../guide/configuration.md), die sich alle Plugins teilen. Sind alle belegt, muss die Nachricht warten. Nach der Zustellung kann der Server den Chunk wieder entladen.

Trifft eine Nachricht ein, wenn dem Plugin im aktuellen Tick keine Zeit mehr bleibt, kommt sie im nächsten Tick vor neueren Nachrichten an die Reihe. Hat das Plugin in diesem Tick schon eine Nachricht erhalten und ist weniger als ein Zehntel seines Tickbudgets übrig, warten auch die übrigen Nachrichten. So führen viele kleine Nachrichten zusammen nicht zu einer Budgetüberschreitung. Auf diese Weise können serverweit bis zu 1.024 Nachrichten mit insgesamt höchstens 8 MiB warten. Weitere Nachrichten verwirft der Host und vermerkt das im Protokoll. Sobald die Hälfte dieser Kapazität belegt ist, erhält ein Plugin mit wartenden Nachrichten so lange weitere Nachrichten, bis sein Budget aufgebraucht ist. Eine Überschreitung gilt dann wieder als Fehler.

Auf einem Server im Verzug kann der Tick enden, während ein Handler läuft. Der Server bricht den Aufruf dann ab, und [nichts davon wird ausgeführt](capabilities-and-budgets.md#budgets). Im nächsten Tick wird die Nachricht noch einmal von vorn verarbeitet, vor neueren Nachrichten. Dann kann nur noch das Tick-Budget des Plugins sie stoppen. Dateien, die der Handler in den [Datenordner](data-and-config.md#the-data-folder) geschrieben hat, bleiben erhalten. Er muss sie also zweimal schreiben können. Für einmalige Aufgaben gilt dasselbe.

Der Host verteilt Nachrichten an der Barriere am Ende jedes Ticks sowie zu Beginn der globalen Phase und der Weltphase. Jede Nachricht geht an die nächste Phase, in der ihr Ziel aktiv ist. Zuerst kommen zurückgehaltene Nachrichten, dann die der globalen Instanz und schließlich die der Regionen in aufsteigender Reihenfolge ihrer IDs. Pro Absender gilt die Sendereihenfolge. Eine Nachricht der globalen Instanz erreicht die Region eines Spielers in der Weltphase desselben Ticks. Eine Nachricht aus einer Region an die globale Instanz kommt in der nächsten globalen Phase an. Wurde sie in der Paketphase verschickt, ist das noch im selben Tick. Eine Nachricht aus einer Region an einen Spieler kommt in der Paketphase des nächsten Ticks an. Derzeit behandelt der Server die ganze Welt als eine einzige Region.

| Aufruf | Funktion | Fehler |
| --- | --- | --- |
| `message_send(target, key, channel, payload, flags)` | Sendet Nutzdaten über einen Kanal an eine Instanz des eigenen Plugins. `target` ist eine Konstante der Form `MESSAGE_TARGET_*` und `key` das zugehörige Handle oder 0 für die globale Instanz. Für `flags` gelten die Werte von `Delivery`. Mit 1 bewahrst du die Nachricht für einen Spieler auf, der offline ist, mit 2 lässt du einen Chunk laden. Du kannst `send(ctx, to, channel, payload, how)` verwenden oder bei einer mit `@message` markierten Struktur deren Methode `send`. Verfügbar in Regionen, in der globalen Instanz und in Netzwerkaufrufen. Bei einem Netzwerkaufruf sendet der Host die Nachricht erst nach erfolgreichem Abschluss des Aufrufs. | `bad_argument` bei unbekanntem Zieltyp, `flags` über 3 oder mehr als 1 MiB Nutzdaten. `bad_handle` und `stale_handle` wie bei `task_schedule`. `unsupported` bei einer Entität als Ziel eines Netzwerkaufrufs. |
| `message_send_plugin(plugin, channel, payload)` | Sendet Nutzdaten über einen Kanal an die globale Instanz eines anderen Plugins, das du über seine ID angibst. Die nötige Berechtigung `messaging` erhältst du auf Anfrage. Dafür kannst du `send_plugin(ctx, plugin, channel, payload)` verwenden. In Regionen und in der globalen Instanz verfügbar. | `missing_capability` ohne `messaging`. `not_found`, wenn das Zielplugin nicht geladen ist. `bad_argument` bei mehr als 1 MiB Nutzdaten. |

Die globale Instanz des Zielplugins empfängt die Nutzdaten auf dem angegebenen Kanal wie eigene Nachrichten. Zum Lesen braucht sie eine mit `@message` markierte Struktur mit explizitem `channel:` und einem Handler für `global`. Gib beim Senden denselben Kanal und die NBT-Daten einer Struktur mit denselben Feldern an, etwa `send_plugin(ctx, String("other"), 7, to_bytes(m.to_nbt()))`.

Beim Entladen eines Plugins verwirft der Host dessen Aufgaben sowie alle Nachrichten von und an dieses Plugin.

Hat dein Plugin eine [Live-Instanz](live-instance.md#later), können Aufgaben und Nachrichten auf deren Speicher zugreifen. Die Funktionen `live_*` stehen ihnen dabei nicht zur Verfügung.

API-Referenz für [Aufgaben](api/task.md) und [Nachrichten](api/message.md).
