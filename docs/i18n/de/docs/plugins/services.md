---
title: Dienste
description: Wie du Funktionen unter einem Namen und einer Version für andere Plugins bereitstellst und den Verwaltungsserver um eigene Methoden erweiterst.
---

# Dienste

Ein Dienst bündelt Funktionen, die ein Plugin für andere Plugins bereitstellt. Dabei spielt es keine Rolle, ob die Plugins nativ oder als WebAssembly-Module laufen. Beim Laden exportiert das Plugin den Dienst unter einem Namen und mit einer semantischen Versionsnummer. Ein anderes Plugin sucht ihn anhand der Plugin-ID des Anbieters, des Dienstnamens und einer Versionsanforderung. Anschließend ruft es die Funktionen über ihren Index auf. Eingaben und Ausgaben sind jeweils Bytefolgen. Bei typisierten Diensten wandelt das SDK sie in eine Argumentstruktur und einen Rückgabewert um.

Für diese Aufrufe brauchst du das Feature `services` und die Berechtigung `messaging`, die du auf Anfrage erhältst.

## Typisierte Dienste {#typed-services}

Deklariere jede Funktion eines typisierten Dienstes einmal als Struktur mit ihren Argumenten. Der Anbieter und die aufrufenden Plugins übernehmen jeweils eine Kopie der Deklarationen, die sie verwenden. Das SDK erzeugt den Code, der Argumente und Antworten in Bytes umwandelt und jeden Aufruf der passenden Funktion zuordnet.

- Setze `@service_fn(service:, version:, index:, answer:)` an die Argumentstruktur der Funktion. Dabei ist `service` der Name des Dienstes, `version` die Version, aus der die Deklaration stammt, `index` die Funktionsnummer im Dienst und `answer` der Name des Rückgabetyps. Zulässig sind `String`, ein Zahlentyp, `bool` oder eine `@nbt`-Struktur. Für Listen, Maps und optionale Rückgabewerte verwendest du eine `@nbt`-Struktur. Hat die Funktion keinen Rückgabewert, lässt du `answer` weg. Die Struktur erhält zwei Methoden. Mit `lookup(ctx, plugin)` findest du im Plugin mit der angegebenen ID jede Version des Dienstes, deren Hauptversion zur Deklaration passt. Mit `call(ctx, service)` rufst du die Funktion mit den Feldern der Struktur als Argumenten auf und erhältst die Antwort.
- Markiere die Implementierung mit `@export_fn`. Verwende die Signatur `fn(ctx, args: T) -> A` oder, wenn du auch die ID des aufrufenden Plugins brauchst, `fn(ctx, caller: String, args: T) -> A`. Dabei ist `T` die `@service_fn`-Struktur und `A` der Rückgabetyp. Bei Funktionen ohne Antwort entfällt der Rückgabetyp. Die Funktion läuft im Kontext des Aufrufers, also in einem `RegionCtx`, `GlobalCtx` oder `NetCtx`, und kann mit `AbiError` fehlschlagen. Passt der Rückgabetyp nicht zur Deklaration in `T`, schlägt die Kompilierung fehl.
- Mit `@export_service(name:, version:)` kennzeichnest du eine Struktur, deren Felder die Funktionen des Dienstes auflisten. Jedes Feld enthält die zu einer `@export_fn`-Funktion gehörende Komponente. Das ist eine Struktur mit dem Funktionsnamen in UpperCamelCase, etwa `ServeDeposit` für `serve_deposit`. In die `@plugin`-Struktur trägst du die `@export_service`-Struktur ein, nicht die einzelnen Funktionen. Der Compiler meldet bei `@export_fn` einen Fehler, wenn keine `@export_service`-Struktur die Komponente aufführt und das Plugin sie auch sonst nirgends nennt. Der Index bestimmt, welche Funktion aufgerufen wird. Die Reihenfolge der Felder spielt keine Rolle.

Belegt ein Dienst denselben Index mit zwei Funktionen oder gehört die Deklaration `@service_fn` einer Funktion zu einem anderen Dienst oder einer anderen Hauptversion, lädt der Server das Plugin nicht und protokolliert die Ursache.

Das folgende Bank-Plugin exportiert einen Dienst mit zwei Funktionen. Nur das Shop-Plugin darf `deposit` aufrufen. Mit `balance` lässt sich der Kontostand abfragen.

```calx
import calcite.{AbiError, GlobalCtx, STATUS_DENIED}
import calcite.attrs.{Owner, export_fn, export_service, nbt, plugin, save, service_fn}

@plugin(id: "bank", name: "Bank", version: "1.2.0")
pub struct Bank {
    vault: Vault
    service: BankService
}

@save(per: Owner.Global)
pub struct Vault {
    pub coins: i32 = 0
    pub deposits: i32 = 0
}

// The service's declarations, which its callers copy.
@nbt
pub struct Totals {
    pub coins: i32 = 0
    pub deposits: i32 = 0
}

@service_fn(service: "bank", version: "1.2.0", index: 0, answer: "i32")
pub struct Deposit {
    pub coins: i32
    pub note: String = ""
}

@service_fn(service: "bank", version: "1.2.0", index: 1, answer: "Totals")
pub struct Balance {}

@export_service("bank", version: "1.2.0")
pub struct BankService {
    deposit: ServeDeposit
    balance: ServeBalance
}

@export_fn
pub fn serve_deposit(ctx: GlobalCtx, caller: String, d: Deposit) -> i32 ! AbiError {
    if caller != "shop" { fail AbiError { code: STATUS_DENIED } }
    var v = try Vault.of(ctx)
    v.coins += d.coins
    v.deposits += 1
    try v.put(ctx)
    return v.coins
}

@export_fn
pub fn serve_balance(ctx: GlobalCtx, _: Balance) -> Totals ! AbiError {
    let v = try Vault.of(ctx)
    return Totals { coins: v.coins, deposits: v.deposits }
}
```

Das Shop-Plugin übernimmt die Deklaration der benötigten Funktion und zahlt 5 Münzen ein, wenn ein Spieler `/sell` ausführt.

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin, service_fn}
import calcite.kit.{Source, Text}

@plugin(id: "shop", name: "Shop", version: "1.0.0")
pub struct Shop {
    sell: Sell
}

@service_fn(service: "bank", version: "1.2.0", index: 0, answer: "i32")
pub struct Deposit {
    pub coins: i32
    pub note: String = ""
}

@command("sell")
pub fn sell(ctx: GlobalCtx, src: Source) -> Text ! Text {
    _ = src
    let bank = match Deposit.lookup(ctx, String("bank")) {
        ok(s) => s,
        err(_) => fail Text.plain("The bank isn't open."),
    }
    let sale = Deposit { coins: 5, note: String("sale") }
    let total = match sale.call(ctx, bank) {
        ok(n) => n,
        err(e) => fail Text.plain("The bank refused: {e.name()}."),
    }
    return Text.plain("Sold. The bank holds {total} coins.")
}
```

### Versionen {#versions}

Verwende für einen typisierten Dienst in `@service_fn` und `@export_service` eine veröffentlichte Version aus drei Zahlen wie `1.2.0`. Die Suche nach einer Hauptversion findet keine Vorabversionen. Da `lookup` nach der Hauptversion der Deklaration sucht, kann ein für eine bestimmte Nebenversion kompiliertes Plugin jede andere Nebenversion derselben Hauptversion aufrufen. Damit Änderungen in beide Richtungen kompatibel bleiben, gelten innerhalb einer Hauptversion folgende Regeln.

- Der Anbieter ignoriert unbekannte Felder. Fügt ein neuerer Aufrufer ein Feld hinzu, behandelt ein älterer Anbieter den Aufruf so, als wäre das Feld nie gesendet worden.
- Fehlt ein Feld, erhält es seinen Standardwert oder bei optionalen Feldern `none`. So kann ein neuerer Anbieter ältere Aufrufe mit dem Standardwert für das neue Feld verarbeiten. Ein Pflichtfeld ohne Standardwert darf nicht fehlen, sonst schlägt der Aufruf mit `bad_argument` fehl.
- Neue Felder in einer Nebenversion müssen daher einen Standardwert haben oder optional sein.
- Jede in einer Nebenversion hinzugefügte Funktion erhält einen eigenen Index. Ein älterer Anbieter antwortet auf einen Aufruf dieser Funktion mit `not_found`.

Andere Änderungen sind inkompatibel und erfordern eine neue Hauptversion. Das gilt, wenn du Felder entfernst, umbenennst oder ihren Typ änderst, ein Pflichtfeld ohne Standardwert hinzufügst, ein optionales Feld zur Pflicht machst, den Index oder Rückgabetyp einer Funktion änderst oder eine Funktion entfernst. Ein Plugin exportiert pro Dienstnamen nur eine Version. Sobald es die neue Hauptversion exportiert, erhalten Plugins, die für die alte Version kompiliert wurden, den Status `not_found` von `lookup`.

### Antworten und Fehler {#answers-and-errors}

Die Argumente werden als einzelnes NBT-Compound übertragen. Jeder Feldname dient als Schlüssel. Die Antwort besteht aus einem einzelnen NBT-Tag. In beiden Fällen gilt das Format der ABI, zuerst der Tag-Typ und dann der Wert, ohne Namen. Jeder Wert wird mit dem passenden Tag übertragen, etwa als Int für `i32`, Byte für `bool`, List für `List` und Compound für eine `@nbt`-Struktur. Beim Lesen ist auch ein kleinerer Typ zulässig, wenn sich der Wert verlustfrei übernehmen lässt. So lassen sich `i16`, `i32` und `i64` aus kleineren Ganzzahltypen wie Byte lesen und `f64` aus Float. Andere Tags gelten als abweichende Typen. Eine Funktion ohne Antwort sendet keine Bytes. Plugins in anderen Sprachen können mit demselben Byteformat über `service_call` und ihre eigenen `service`-Aufrufe typisierte Dienste nutzen oder anbieten.

Für typisierte Aufrufe gelten die Fehlercodes von `service_call` (siehe [Aufrufe](#calls)) und die folgenden Besonderheiten.

| Status | Ursache |
| --- | --- |
| `not_found` | Bei `lookup` ist das Plugin nicht geladen oder exportiert unter diesem Namen keinen Dienst mit der deklarierten Hauptversion. Bei `call` fehlt die Funktion am angegebenen Index, etwa weil sie erst in einer späteren Nebenversion hinzugekommen ist. |
| `bad_argument` | Der Anbieter konnte die Argumente nicht gemäß seiner Deklaration lesen. Die Eingabe besteht nicht aus genau einem Compound ohne nachfolgende Bytes, ein Pflichtfeld ohne Standardwert fehlt oder ein Feld hat den falschen Typ. Die Funktion wurde nicht ausgeführt. |
| `bad_layout` | Die Antwort besteht nicht aus genau einem Tag des deklarierten Typs oder enthält trotz fehlendem Rückgabewert Daten. Die Funktion wurde ausgeführt. Ihre Änderungen bleiben bestehen, sofern der Aufruf des aufrufenden Plugins nicht selbst fehlschlägt. |
| Status der Funktion | Die Funktion ist mit `AbiError` fehlgeschlagen. Ihr Status wird unverändert weitergegeben. Ihre Änderungen werden rückgängig gemacht. |

## Dienste exportieren {#exporting}

Rufe Handler mit `@export_fn` oder `@export_service`, die `RegionCtx`, `GlobalCtx` oder `NetCtx` deklarieren, nur aus dem entsprechenden Gültigkeitsbereich auf. Als Anbieter musst du den Aufrufern mitteilen, welcher Bereich erforderlich ist. Das SDK prüft diese Übereinstimmung vor dem Aufruf nicht. Der Host prüft aber jede Operation anhand des tatsächlichen Gültigkeitsbereichs des Aufrufers.

Du kannst `@export_service(name:, version:)` auch direkt an eine Funktion setzen, die Bytes entgegennimmt und zurückgibt. Sie hat die Signatur `fn(ctx, caller: String, input: List<u8>) -> List<u8>` und darf mit `AbiError` fehlschlagen. Beim Laden des Plugins wird der Dienst exportiert. Bei jedem Aufruf läuft die Funktion im Gültigkeitsbereich des Aufrufers. Sie erhält die ID des aufrufenden Plugins als `caller` und die Argumente als `input`. Ihr Rückgabewert geht an den Aufrufer. Der Standardwert für `version` ist `1.0.0`. Brauchst du die ID nicht, kannst du `caller` weglassen und `fn(ctx, input: List<u8>) -> List<u8>` verwenden.

Jedes geladene Plugin kann einen Dienst suchen und aufrufen. Der Host setzt `caller`, sodass sich kein Plugin als ein anderes ausgeben kann. Handelt dein Dienst im Auftrag des Aufrufers oder vertraut er dessen Angaben, prüfe zuerst `caller` und weise unbekannte Plugins ab.

Benötigt ein Dienst Eingaben, die nicht aufgezeichnet werden, verwende `@export_service("live:bank", version: "1.2.0")` oder übergib `live:bank` an `service_export`. Das Präfix `live:` gilt nur für den Export. Verwende `bank` in `@service_fn` und `service_lookup`. Exportiert dasselbe Plugin sowohl `bank` als auch `live:bank`, erhältst du `conflict`. Die Suche nach `live:bank` ergibt `bad_argument`. Bei aktiviertem `record-inputs` und während der Wiedergabe lehnt der Host Live-Exporte ab.

Ein Plugin kann bis zu 256 Dienste exportieren. Der öffentliche Name muss ohne `live:` 1–128 Bytes lang sein. Verwende Kleinbuchstaben von `a-z`, Ziffern von `0-9` sowie `_` und `-`. Trenne die einzelnen Segmente durch Punkte und lass kein Segment leer. Die exportierte Versionsangabe darf höchstens 128 Bytes lang sein, die Versionsanforderung bei der Suche höchstens 256 Bytes.

Dieses Bank-Plugin verwaltet einen Münzbestand und exportiert einen Einzahlungsdienst, den nur das Shop-Plugin nutzen darf. Der Dienst addiert den eingezahlten Betrag und gibt den neuen Kontostand als Text zurück.

```calx
import calcite.{AbiError, GlobalCtx, STATUS_BAD_ARGUMENT, STATUS_DENIED}
import calcite.attrs.{Owner, export_service, plugin, save}

@plugin(id: "bank", name: "Bank", version: "1.0.0")
pub struct Bank {
    vault: Vault
    deposit: Deposit
}

@save(per: Owner.Global)
pub struct Vault {
    pub coins: i32 = 0
}

@export_service("bank.deposit", version: "1.1.0")
pub fn deposit(ctx: GlobalCtx, caller: String, input: List<u8>) -> List<u8> ! AbiError {
    if caller != "shop" { fail AbiError { code: STATUS_DENIED } }
    if input.len() != 1 { fail AbiError { code: STATUS_BAD_ARGUMENT } }
    var v = try Vault.of(ctx)
    v.coins += i32(input[0])
    try v.put(ctx)
    return "{v.coins}".to_bytes()
}
```

Ein exportierter Dienst erhält einen `service`-Aufruf mit dem Handle des Dienstes als Ziel. Die Eingabe beginnt mit dem Funktionsindex (4 Bytes, Little Endian). Dann folgen die Länge der Aufrufer-ID in einem Byte, die ID in entsprechend vielen Bytes und schließlich die Argumente. Die Funktion `service_input` aus `calcite.kit` zerlegt die Eingabe in `function`, `caller` und `args`. Setzt du `@export_service` direkt an eine Funktion, hat der Dienst nur diese eine Funktion mit Index 0. Aufrufe anderer Indizes ergeben `not_found`. Verarbeitet ein Plugin die `service`-Aufrufe selbst, kann es wie mit `@export_service` an einer Struktur mehrere Funktionen pro Dienst anbieten.

## Dienste aufrufen {#calling}

Suche den Dienst beim Laden deines Plugins. Weitere Änderungen meldet `@on("service_change")` mit `GlobalCtx`, `events` und `messaging`. Prüfe sowohl `plugin` als auch `name`. Die Meldung beschreibt eine Registrierung und liefert kein Handle. Rufe `service_lookup` mit deiner Versionsanforderung auf, um den aktuellen Dienst zu finden.

Mit `ServiceChange.read(e)` aus `calcite.services` erhältst du Anbieter, Namen, Version und Grund. Prüfe vor dem Aufruf von `lookup` mit `matches`, ob der Dienst passt. Beim Neuladen sucht `lookup` schon beim Abmelden des alten Dienstes nach dem neuen. Fehlt der Name oder passt die Version nicht mehr, liefert der Aufruf `not_found`. Fange diesen Fall ab, damit der Server ihn nicht als Fehler zählt.

```calx
import calcite.{AbiError, GlobalCtx, Service, STATUS_NOT_FOUND}
import calcite.services.{ServiceChange}

fn bank_service(ctx: GlobalCtx, change: ServiceChange) -> Service? ! AbiError {
    if not change.matches("bank", "bank.deposit") { return none }
    return match change.lookup(ctx, "^1.1") {
        ok(bank) => some(bank),
        err(problem) => {
            if problem.code != STATUS_NOT_FOUND { fail problem }
            none
        },
    }
}
```

Mit `service_lookup` findest du den Dienst und mit `service_call` rufst du eine seiner Funktionen auf. Typisierte Aufrufe verwenden intern dieselben Funktionen. Das folgende Shop-Plugin zahlt 5 Münzen bei der oben gezeigten Bank ein, wenn ein Spieler `/sell` ausführt.

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{command, plugin}
import calcite.kit.{Source, Text}

@plugin(id: "shop", name: "Shop", version: "1.0.0")
pub struct Shop {
    sell: Sell
}

@command("sell")
pub fn sell(ctx: GlobalCtx, src: Source) -> Text ! Text {
    _ = src
    let bank = match ctx.service_lookup("bank", "bank.deposit", "^1.1") {
        ok(s) => s,
        err(_) => fail Text.plain("The bank isn't open."),
    }
    let total = match ctx.service_call(bank, 0, [5]) {
        ok(out) => String.from_utf8(out) ?? String("?"),
        err(e) => fail Text.plain("The bank refused: {e.name()}."),
    }
    return Text.plain("Sold. The bank holds {total} coins.")
}
```

Der Dienst läuft als Teil des ursprünglichen Aufrufs im Gültigkeitsbereich des Aufrufers. Seine Änderungen sind Teil dieses Aufrufs. Gelingt der äußerste Aufruf, bleiben alle Änderungen der aufgerufenen Dienste bestehen. Schlägt er fehl oder bricht er mit einem Laufzeitfehler ab, wird alles zurückgenommen, auch Schreibvorgänge, Nachrichten, Aufgaben und Änderungen an Spielern. Innerhalb desselben äußeren Aufrufs sieht ein Dienst die Daten, die er bei früheren Aufrufen geschrieben hat. Nachrichten werden in der Reihenfolge zugestellt, in der sie gesendet wurden. Sendet ein Plugin zuerst selbst eine Nachricht und ruft dann einen Dienst auf, der ebenfalls eine Nachricht sendet, kommt die Nachricht des Plugins zuerst an.

Eine Rücknahme betrifft die beim Host angeforderten Aktionen. Der Arbeitsspeicher des anbietenden Plugins, seine Protokolleinträge, bereits gezogene Zufallszahlen und seine Messwerte bleiben unverändert. Hält dein Dienst einen Zustand im Speicher, leite ihn aus den gespeicherten Daten ab, statt Aufrufe zu zählen. So stimmt der Zustand auch nach einer Rücknahme.

Trage die exportierten Namen unter `service_undo = ["bank"]` in `plugin.toml` ein, um für jeden zurückgenommenen Aufruf einmal `CALL_KIND_SERVICE_UNDO` zu erhalten. Nach Abschluss des äußersten Aufrufs sendet der Host die Benachrichtigung im selben Gültigkeitsbereich mit dem ursprünglichen Handle und der ursprünglichen Eingabe. Während der Benachrichtigung kannst du keine weiteren Dienste aufrufen.

Schlägt ein Dienst fehl oder tritt ein Laufzeitfehler auf, werden seine eigenen Änderungen und die aller von ihm ausgelösten Aufrufe zurückgenommen. Der Aufrufer erhält den Status und kann fortfahren. Laufzeitfehler werden stets dem verursachenden Dienst zugerechnet. Wie bei jedem Plugin führen zu viele solcher Fehler zur Deaktivierung. Nach einem Trap erhält ein WebAssembly-Dienst für den nächsten Aufruf eine [neue Instanz](capabilities-and-budgets.md#faults). Fordert sein Plugin `hold_tick` an, wird es stattdessen neu gestartet. Sobald das Plugin deaktiviert ist, ergeben Aufrufe `stale_handle`.

Ändert ein Dienst etwas an einem Spieler, etwa ein Präfix, gehört diese Änderung dem Plugin des Dienstes. Dieses Plugin kann sie zurücknehmen. Wird es deaktiviert, entfällt die Änderung.

Ein Plugin kann weder seine eigenen Dienste noch andere Plugins aufrufen, die bereits in derselben Aufrufkette aktiv sind. Das gilt auch für den Aufrufer seines Aufrufers. Eine Kette darf höchstens 4 Aufrufe tief sein.

Beim [Neuladen im laufenden Betrieb](reloading.md#services) bleibt das Handle gültig, wenn die neue Plugin-Version den Dienst erneut in einer Version exportiert, die alle bisherigen Versionsanforderungen der Aufrufer erfüllt. Diese verwenden dann automatisch die neue Version. Andernfalls verliert das Handle seine Gültigkeit.

Verwaltet dein Plugin eine Ressource über die gesamte Prozesslaufzeit, setze `reloadable = false` auf der obersten Ebene von `plugin.toml`. Der Standardwert ist `true`. Steht die Einstellung in einer der beiden Versionen auf `false`, erfordert der Austausch des Plugins einen Neustart. Beim aktiven [lokalen Identitätsprovider](providers.md#authentication) ist immer ein Neustart erforderlich.

Trage in `plugin.toml` die exportierten Namen unter `query_services = ["lookup"]` ein. Dann darf der Provider `mob_ai` diese Dienste in `sense` und `act` aufrufen. Abfragen dürfen Daten lesen und Bytes zurückgeben. Änderungen über den Host, Zufallsziehungen, verschachtelte Aufrufe und Anweisungen an Mobs ergeben `wrong_phase`. WASM verwendet eine kurzlebige Instanz mit den beim Laden vorgenommenen Registrierungen und ohne Zugriff auf den aktuellen Gastspeicher. Vertrauenswürdiger nativer Code darf außerhalb der Host-ABI keinen dauerhaften Zustand ändern. Bei der Wiedergabe werden der aufgezeichnete Status und die aufgezeichneten Bytes zurückgegeben, einschließlich Ablehnungen wegen des Budgets und verspäteter Ergebnisse. Der Dienst läuft dabei nicht erneut.

Ein unter `act_services = ["write"]` aufgeführter Dienst darf vom Provider `mob_ai` auch in `act` aufgerufen werden, aber nicht in `sense`. Der Aufruf darf die Abfrage-API zum Lesen nutzen, Datensätze des eigenen Plugins schreiben oder löschen und Anweisungen für den handelnden Mob vormerken. Direkte Weltänderungen, Aufrufe anderer Dienste, Zufallsziehungen und externe Ein- und Ausgabe sind unzulässig. Die Datensätze und Anweisungen werden erst übernommen, wenn `act` erfolgreich abgeschlossen ist. Bei einem Laufzeitfehler oder erschöpftem Budget werden sie verworfen. Bei der Wiedergabe werden der aufgezeichnete Status und die Bytes zurückgegeben und die aufgezeichneten Auswirkungen vorgemerkt, ohne den Dienst auszuführen. Globale Variablen und Heap-Speicher des Gasts gehören nicht zur Transaktion.

## Zeitbudget {#time}

Für jeden Dienstaufruf steht das volle Tick-Budget des Dienstes zur Verfügung, also der gesamte Wert von `tick_ms`. Die Zeit, die sein Plugin im selben Tick für eigene Aufrufe verbraucht, wird getrennt berechnet. Überschreitet ein Dienst sein Budget, gilt das wie bei anderen Aufrufen als Laufzeitfehler.

Der Aufruf verbraucht auch Zeit des Aufrufers. Für Zeit und Ausführungsbudget (Fuel) gilt jeweils die kleinere von zwei Grenzen, das eigene Budget des Dienstes oder das Restbudget des Aufrufers abzüglich 1 ms. Diese 1 ms bleibt dem Aufrufer als Reserve, damit er nach der Rückkehr weiterarbeiten kann. Bei einem WebAssembly-Aufrufer zählt das verbleibende Fuel seines eigenen Aufrufs. Reicht das Restbudget nur noch für die Reserve, startet der Dienstaufruf nicht.

Ein nativer Dienst wird angehalten, wenn sein Fuel aufgebraucht ist. Bei einem WebAssembly-Dienst genügt es, wenn Fuel oder Zeit abgelaufen sind. Er erhält dann für den nächsten Aufruf eine neue Instanz. Wird ein Aufruf an seiner Grenze gestoppt oder endet er zu spät, werden seine Änderungen zurückgenommen. Der Aufrufer erhält `budget_exceeded`. War das eigene Budget des Dienstes die engere Grenze, weil der Aufrufer mehr übrig hatte, gilt eine Ausnahme. Wird der Dienst an dieser Grenze angehalten oder endet er mehr als 2 ms danach, lautet der Status `service_failed`. So erkennt der Aufrufer, wessen Budget erschöpft war. Ein WebAssembly-Aufrufer löst dabei keinen Trap aus. Sobald ein Aufruf das weitergereichte Budget ausschöpft, liefern alle späteren Dienstaufrufe innerhalb desselben äußersten Aufrufs unabhängig von ihrer Tiefe sofort `budget_exceeded`.

Dem Aufrufer wird höchstens die Zeit bis zur Grenze berechnet. Auch bei einem gestoppten oder verspäteten Aufruf bleibt ihm seine Reserve. Überschreitet er anschließend sein eigenes Budget, gilt das wie üblich als Laufzeitfehler. Wird ein Aufruf an der Grenze gestoppt oder endet er höchstens 2 ms danach (18 ms bei einem WebAssembly-Dienst unter Windows), wird niemandem ein Fehler zugerechnet. Endet der Dienst später, wird ihm der Fehler zugerechnet, selbst wenn sein eigenes Budget noch reicht. So kann etwa Fuel einen schlafenden nativen Dienst nicht anhalten. Bei einem Laufzeitfehler trägt der Dienst die gesamte Zeit des Aufrufs einschließlich der Berichterstellung. Das gilt sowohl für die verstrichene Zeit als auch für die CPU-Zeit.

Ruft ein Dienst selbst weitere Dienste auf, wird ihm deren Zeit genauso berechnet. Jede Ebene reserviert 1 ms für sich und gibt entsprechend weniger Zeit weiter. Der Tick wartet allerdings, bis der Dienst tatsächlich anhält, unter Umständen über die Grenze hinaus. Fuel zählt Schleifendurchläufe und Aufrufe. Je langsamer der native Code diese ausführt, desto später hält er an. Wartet er etwa in einem Sleep-Aufruf, kann er erst nach dessen Rückkehr angehalten werden. Für WebAssembly-Dienste greift zusätzlich ein Zeitlimit. Sie stoppen etwa 1 ms nach der Grenze, unter Windows etwa 16 ms danach, weil der Systemtimer dort in Schritten von 15,6 ms läuft.

Bei der Aufzeichnung wird für jeden Aufruf festgehalten, wie die Zeitprüfung ausgefallen ist. Die Wiedergabe übernimmt diese Entscheidungen unabhängig vom tatsächlichen Zeitverlauf. Für den Dienst zählt dabei das aufgezeichnete Fuel. Dem Aufrufer wird höchstens so viel Zeit berechnet wie bei der Aufzeichnung.

## RPC-Methoden für die Verwaltung {#management-rpc-methods}

Dein Plugin kann die JSON-RPC-API des Verwaltungsservers um Methoden erweitern, die Clients mit dem Verwaltungsschlüssel aufrufen. Jede Methode erhält den Namen `plugin:<id>/<name>` mit der ID deines Plugins. So kann es keine Namen anderer Plugins oder von Vanilla belegen. Für die Registrierung brauchst du das Feature und die Berechtigung `management_rpc`. Bei `require-trusted-plugins=true` reicht die Anforderung allein nicht aus. Der Betreiber muss das Plugin in `trusted-plugins` als vertrauenswürdig einstufen oder die Berechtigung in `plugins/capabilities.toml` erteilen.

```toml
[plugins.clock]
grant = ["management_rpc"]
```

Setze `@rpc_method(name, description:)` an eine Funktion mit der Signatur `fn(ctx: GlobalCtx, params: String) -> String`. Die Funktion darf mit `String` oder `AbiError` fehlschlagen. Die Registrierung erfolgt beim Laden. Fehlt die Berechtigung, lädt das Plugin nicht. Jeder Aufruf läuft auf dem Server-Thread im globalen Gültigkeitsbereich und verbraucht wie ein Spielerbefehl das Client-Budget des Plugins. Abgesehen von den eigenen Aufrufen des Plugins steht ihm das gesamte Tick-Budget zur Verfügung. Sobald Client-Aufrufe ihren Anteil am Tick ausgeschöpft haben, entfallen weitere Aufrufe in diesem Tick. Das Argument `params` enthält das Feld `params` der Anfrage als JSON-Text und bleibt leer, wenn das Feld fehlt. Der Rückgabewert ist ebenfalls JSON-Text. Ein leerer Wert steht für `null`. Bei einem Fehler vom Typ `String` lautet der Fehlercode -32603. Das Feld `data` enthält den Fehlertext, an einer Zeichengrenze auf höchstens 1 KiB gekürzt. Bei `AbiError` erhält der Client denselben Fehler ohne `data`. Beide Fälle zählen nicht als Laufzeitfehler.

Diese Uhr gibt bei einem Aufruf von `plugin:clock/tick` den aktuellen Server-Tick zurück.

```calx
import calcite.{GlobalCtx}
import calcite.attrs.{plugin, rpc_method}

@plugin(id: "clock", name: "Clock", version: "1.0.0")
pub struct Clock {
    tick: Tick
}

@rpc_method("tick", description: "The server's tick")
pub fn tick(ctx: GlobalCtx, params: String) -> String ! String {
    if not params.is_empty() and params != "[]" { fail String("tick takes no params") }
    return match ctx.server_tick() {
        ok(t) => "{t}",
        err(e) => fail "server_tick failed: {e.name()}",
    }
}
```

Ein Client sendet `{"jsonrpc":"2.0","id":1,"method":"plugin:clock/tick"}` und erhält `{"jsonrpc":"2.0","id":1,"result":1234}`.

Bei einer Panic, einem Abbruch wegen des Budgets, einem übersprungenen Aufruf oder einem ungültigen JSON-Ergebnis erhält der Client den Fehler -32603 ohne `data`. Einzelheiten stehen im Protokoll. Eine Panic und ein Budgetabbruch erzeugen außerdem einen Absturzbericht und zählen wie bei jedem Aufruf als Laufzeitfehler. Gib daher einen Fehler vom Typ `String` zurück, wenn `params` ungültig ist. Löst ein Client wiederholt eine Panic aus, wird dein Plugin deaktiviert. Wie die Vanilla-Methoden antworten Plugin-Methoden erst nach dem Serverstart. Beim Deaktivieren oder Entladen des Plugins werden seine Methoden entfernt. Ein Aufruf ergibt dann -32601 (Methode nicht gefunden). Beim Neuladen im laufenden Betrieb fallen die alten Methoden weg und die neue Version registriert ihre eigenen. Schlägt das Neuladen fehl, bleiben die alten Methoden erhalten.

`calcite:plugins` listet die Methoden jedes Plugins mit ihrer Beschreibung auf. Das Dokument von `rpc.discover` bleibt wie in Vanilla und enthält diese Methoden nicht. In den Zeitmessungen des Plugins haben die Methodenaufrufe eine eigene Zeile namens `rpc`. Die Anfragen werden zusammen mit den übrigen Servereingaben aufgezeichnet. Bei der Wiedergabe wird daher jede Methode erneut ausgeführt.

## Aufrufe {#calls}

| Aufruf | Wirkung | Mögliche Fehler |
| --- | --- | --- |
| `service_export(name, version)` | Exportiert einen Dienst und gibt sein Handle zurück. Nur in der globalen Instanz beim Laden des Plugins verfügbar. | `bad_argument` bei ungültigem Namen oder ungültiger Version, `conflict` bei bereits exportiertem Namen, `denied` bei einem Live-Export während der Aufzeichnung oder Wiedergabe und `budget_exceeded` beim Erreichen des Dienst- oder Handle-Limits. |
| `plugin_services(plugin)` | Listet die Dienste eines aktiven Plugins in der Reihenfolge des Exports auf. Die Abfrage holt kein Handle und hinterlegt keine Versionsanforderung. Beim Neuladen zeigt sie die alten Dienste bis zur Übernahme durch die neue Version. Pro Zeile ein Paar `name version` ohne Build-Metadaten. Leer, wenn das Plugin keine Dienste anbietet. `ServiceList` aus `calcite.plugins` liest sie. Verfügbar in Regionen, in der globalen Instanz und auf dem Netzwerk-Thread. | `bad_argument` bei ungültiger ID, `not_found` bei inaktivem Plugin. |
| `service_lookup(plugin, name, version)` | Sucht in einem anderen Plugin einen Dienst, dessen Version eine Anforderung wie `^1.2` erfüllt, und gibt sein Handle zurück. Verfügbar in Regionen, in der globalen Instanz und auf dem Netzwerk-Thread. | `not_found`, wenn das Plugin nicht geladen ist oder keinen passenden Dienst exportiert. `bad_argument` bei ungültiger ID, ungültigem Namen oder fehlerhafter Versionsanforderung. |
| `service_call(service, function, input)` | Ruft eine Funktion des Dienstes über ihren Index im Gültigkeitsbereich des Aufrufers auf und gibt das Ergebnis zurück. Das Format von `input` und Ergebnis bestimmt der Dienst. Verfügbar in Regionen, in der globalen Instanz und auf dem Netzwerk-Thread. | Siehe die folgenden Statuscodes. |
| `rpc_register(name, description)` | Registriert eine RPC-Methode für die Verwaltung unter `plugin:<id>/<name>` und gibt ihr Handle zurück. Nur in der globalen Instanz beim Laden des Plugins verfügbar. | `bad_argument`, wenn der Name nicht aus 1 bis 64 Zeichen aus `a-z`, `0-9`, `_`, `-`, `.` und `/` besteht, mit `/` beginnt oder endet oder die Beschreibung länger als 256 Bytes ist. `conflict` bei bereits registriertem Namen und `missing_capability` ohne `management_rpc`. |

Für `service_call` gelten die folgenden Fehlercodes.

| Status | Ursache |
| --- | --- |
| `stale_handle` | Das Plugin des Dienstes wurde seit der Suche deaktiviert oder entladen. Dasselbe gilt, wenn der Dienst nach dem Neuladen nicht mehr in einer Version verfügbar ist, die alle bisherigen Versionsanforderungen erfüllt. |
| `denied` | Der Aufrufer bietet den Dienst selbst an, das Anbieter-Plugin ist bereits in der Aufrufkette aktiv, es läuft weder nativ noch in WebAssembly, die Kette ist bereits 4 Aufrufe tief oder ein Aufrufer aus `"mob_ai"` darf diesen Dienst nicht nutzen. |
| `service_failed` | Der Dienst hat eine Panic oder einen Trap ausgelöst, mehr als 1 MiB zurückgegeben oder sein eigenes Budget erschöpft. Im letzten Fall hatte der Aufrufer noch mehr Budget und der Dienst wurde an seiner Grenze angehalten oder endete mehr als 2 ms danach (18 ms für einen WebAssembly-Dienst unter Windows). Alle Änderungen werden zurückgenommen. Nur eine Antwort über 1 MiB zählt nicht als Laufzeitfehler des Dienstes. |
| `budget_exceeded` | Beim Start hatte der Aufrufer außer seiner Reserve von 1 ms keine Zeit oder kein Fuel mehr. Weitere Ursachen sind ein bereits ausgeschöpftes weitergereichtes Budget desselben äußersten Aufrufs, ein Abbruch an oder ein Ende nach der Zeit- oder Fuel-Grenze des Aufrufers, eine Überschreitung des eigenen Dienstbudgets um höchstens 2 ms oder zu viele vorgemerkte Änderungen beim Aufrufer durch den Dienst. Alle Änderungen des Dienstes werden zurückgenommen. Ein Laufzeitfehler wird dem Dienst nur bei einer Überschreitung um mehr als 2 ms zugerechnet (18 ms für einen WebAssembly-Dienst unter Windows). |
| `bad_argument` | `input` ist größer als 1 MiB. |
| Eigener Status des Dienstes | Der Dienst ist mit einem negativen Status fehlgeschlagen. Der Aufrufer erhält ihn unverändert. Die Änderungen des Dienstes werden zurückgenommen. |

Weitere Informationen findest du in der Referenz zu [Diensten](api/service.md) und [RPC](api/rpc.md).
