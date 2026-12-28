---
title: Ressourcenpakete
description: Ressourcenpakete über ein Plugin veröffentlichen und die jeweilige Downloadadresse für Spieler abrufen.
---

# Ressourcenpakete

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Ressourcenpakete, die ein Plugin im laufenden Betrieb veröffentlicht, und die zugehörigen Downloadadressen für Spieler.

## resource_pack_publish

Stellt außerhalb des Ticks ein Ressourcenpaket zum Download bereit. Calcite liest das ZIP-Archiv ein oder erstellt es, prüft das ZIP-Format und das Vorhandensein von `pack.mcmeta` im Stammverzeichnis, berechnet den Hash und speichert eine eigene Kopie. Spätere Änderungen an den Plugin-Dateien wirken sich daher nicht auf den Download aus. Beim Ausführen des Callbacks ist das Paket verfügbar. Es bleibt verfügbar, bis es zurückgezogen, ersetzt oder das Plugin entladen wird. Ein Live-Reload und ein Hot-Restart erhalten das Paket. Veröffentliche es nach einem normalen Start erneut. Bei erneuter Veröffentlichung unter demselben Namen ersetzt das neue Paket das alte erst, wenn es bereitsteht. Bei einem Fehler bleibt das alte verfügbar. Spieler erhalten kein automatisches Angebot. Gib ihnen die Adresse aus `resource_pack_url`. Pro Paket gilt das Downloadlimit des Clients von 250 MiB, pro Plugin sind 128 Pakete mit insgesamt 1 GiB zulässig. Ein Pfad außerhalb des Ordners oder 256 laufende Vorgänge führen zu `denied`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 249 | 1.8 | region, global, server, live | keine | `resource_packs` | versionsunabhängig |

```c
int32_t calcite_v1_resource_pack_publish(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, uint32_t source, const uint8_t* data_ptr, size_t data_len, const uint8_t* file_name_ptr, size_t file_name_len, uint32_t callback, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Der interne Paketname des Plugins muss 1 bis 64 Zeichen aus `a` bis `z`, `0` bis `9`, `_`, `-` und `.` enthalten. Andernfalls wird `bad_argument` zurückgegeben. |
| `source` | [`enum:PackSource`](types.md#packsource) | Die Quelle des Pakets. |
| `data` | `bytes` | Für `file` und `folder` der UTF-8-Pfad relativ zu `plugins/<id>/files/`, für `bundle` relativ zu `assets/`, für `zip` das ZIP-Archiv und für `entries` das Compound. |
| `file_name` | `str` | Der Dateiname, unter dem der Browser das Paket speichert, oder ein leerer Wert für `<name>.zip`. Alle Zeichen außer ASCII-Buchstaben, Ziffern, Leerzeichen und `._-()+` werden durch `_` ersetzt. |
| `callback` | `u32` | Die Callback-Nummer, die `on_call` des Plugins nach Abschluss erhält. `async_result` liefert dann ein unbenanntes NBT-Compound mit `ok` und `name`, gefolgt von `sha1` (String, hexadezimal in Kleinbuchstaben), `size` (Long) und `path` (String, `/<sha1>.zip`) oder von `error`. |

Ergebnis: [`handle:async_op`](README.md#handles). Der Vorgang. Mit `async_cancel` lässt er sich vor Abschluss abbrechen.

## resource_pack_withdraw

Zieht eines oder alle veröffentlichten Pakete dieses Plugins zurück. Bei regionalen Aufrufen wird die Änderung am Tick-Ende wirksam. Laufende Downloads werden abgeschlossen, neue Anfragen erhalten 404. Spieler behalten bereits geladene Pakete. Ein unbekannter Paketname ist kein Fehler.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 250 | 1.8 | region, global, server, live | keine | `resource_packs` | versionsunabhängig |

```c
int32_t calcite_v1_resource_pack_withdraw(uint64_t ctx, const uint8_t* name_ptr, size_t name_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Der Paketname oder ein leerer Wert für alle Pakete dieses Plugins. |

Gibt bei Erfolg 0 zurück.

## resource_pack_list

Listet die veröffentlichten Pakete dieses Plugins nach Namen auf.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 251 | 1.8 | region, global, net, server, live | keine | `resource_packs` | versionsunabhängig |

```c
int32_t calcite_v1_resource_pack_list(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `bytes`. Eine unbenannte NBT-Liste aus Compounds mit den Zeichenketten `name`, `sha1` (hexadezimal in Kleinbuchstaben) und `file_name` sowie `size` (Long).

## resource_pack_url

Die Downloadadresse eines Pakets dieses Plugins. Hat der Betreiber `plugin-resource-pack-url` festgelegt, wird `<sha1>.zip` daran angehängt. Andernfalls lautet die Adresse `http://<host>:<port>/<sha1>.zip` mit Host und Port der Clientverbindung. Der Spielport beantwortet die Anfrage. Fehlt ein Paket dieses Namens, lautet das Ergebnis `not_found`. Ohne konfigurierte Adresse wird `denied` zurückgegeben, wenn sich die Adresse nicht ermitteln lässt. Das gilt bei Velocity-Weiterleitung oder wenn der Client weder einen einfachen Hostnamen noch eine IP-Adresse übermittelt hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 252 | 1.8 | region, global, net, server, live | keine | `resource_packs` | versionsunabhängig |

```c
int32_t calcite_v1_resource_pack_url(uint64_t ctx, uint64_t connection, const uint8_t* name_ptr, size_t name_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `connection` | [`handle:connection`](README.md#handles) | Die Verbindung des Spielers oder das Handle der aktuellen Verbindung. |
| `name` | `str` | Der Name des Pakets. |

Ergebnis: `str`. Die Adresse.
