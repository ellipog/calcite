---
title: Virtuelle Objekte
description: Ausgewählten Spielern Hologramme, simulierte Blöcke und andere Objekte anzeigen, ohne die Welt zu verändern.
---

# Virtuelle Objekte

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Rein paketbasierte Objekte für ausgewählte Spieler.

## virtual_create

Erstellt ein nur über Netzwerkpakete dargestelltes Objekt, das zunächst niemand sieht. Bei unbekannter Welt wird `not_found` zurückgegeben, innerhalb eines `wrong_phase`-Aufrufs `mob_ai` und bei Überschreitung der Grenzen `denied`. Zulässig sind 4096 Objekte pro Plugin und 128 MiB für die Objekte aller Plugins zusammen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 110 | 1.0 | region, global, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_virtual_create(uint64_t ctx, uint32_t kind, const uint8_t* spec_ptr, size_t spec_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `kind` | [`enum:VirtualKind`](types.md#virtualkind) | Der Objekttyp. |
| `spec` | `bytes` | Der Inhalt als NBT-Compound in dem für diesen Typ im Leitfaden zu virtuellen Objekten beschriebenen Format. |

Ergebnis: [`handle:virtual_object`](README.md#handles). Das Objekt.

## virtual_update

Ändert ein nur über Netzwerkpakete dargestelltes Objekt und sendet es erneut an alle Spieler, die es sehen. Ausgelassene Felder bleiben unverändert. Bei Dialogen wird die gesamte Definition ersetzt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 111 | 1.0 | region, global, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_virtual_update(uint64_t ctx, uint64_t object, const uint8_t* spec_ptr, size_t spec_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Das Objekt. |
| `spec` | `bytes` | Die geänderten Felder als NBT-Compound. |

Gibt bei Erfolg 0 zurück.

## virtual_show

Zeigt einem Spieler ein nur über Netzwerkpakete dargestelltes Objekt an. Erneutes Anzeigen hat keine Wirkung. Wird das Anzeigelimit des Spielers überschritten oder sieht bereits ein anderer Spieler den Dialog, lautet das Ergebnis `denied`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 112 | 1.0 | region, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_virtual_show(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Das Objekt. |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Gibt bei Erfolg 0 zurück.

## virtual_hide

Blendet ein nur über Netzwerkpakete dargestelltes Objekt für einen Spieler aus.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 113 | 1.0 | region, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_virtual_hide(uint64_t ctx, uint64_t object, uint64_t player);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Das Objekt. |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |

Gibt bei Erfolg 0 zurück.

## virtual_destroy

Löscht ein nur über Netzwerkpakete dargestelltes Objekt und entfernt es bei allen Spielern, die es sehen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 114 | 1.0 | region, global, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_virtual_destroy(uint64_t ctx, uint64_t object);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `object` | [`handle:virtual_object`](README.md#handles) | Das Objekt. |

Gibt bei Erfolg 0 zurück.

## pause_dialog_set

Legt den Dialog fest, den dieses Plugin im Pausenmenü für Spieler zeigt, die ab jetzt beitreten, oder entfernt ihn. Der Client öffnet ihn selbst, über eine Schaltfläche mit dem `external_title` des Dialogs oder mit seiner Taste für Schnellaktionen. Gibt es dort weitere Dialoge aus Datenpaketen oder anderen Plugins, führt eine gemeinsame Schaltfläche zu allen. Setze ihn in `server_started`, bevor jemand beitreten kann, und erneut nach einem Live-Reload, der ihn entfernt. Gibt `bad_argument` für einen Dialog zurück, den Vanilla nicht lesen kann, und `wrong_phase`, während der Server startet und die Welt noch keine Registries hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 512 | 1.136 | global, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_pause_dialog_set(uint64_t ctx, const uint8_t* dialog_ptr, size_t dialog_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `dialog` | `bytes` | Der Dialog als unbenanntes NBT-Compound mit den Feldern, die ein Dialog in einem Datenpaket hat, oder leer für keinen. |

Gibt bei Erfolg 0 zurück.

## dialog_show

Zeigt einem Spieler einen Dialog, wie Vanilla ihn kennt, anstelle eines bereits geöffneten. Das Plugin erfährt nicht, was der Spieler anklickt: Die Schaltflächen tun, was im Dialog steht, etwa einen Befehl als der Spieler ausführen. Für Antworten nimm einen `dialog` aus `virtual_create`. Gibt `bad_argument` für einen Dialog zurück, den Vanilla nicht lesen kann.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 513 | 1.136 | region, server, live | `virtual` | `virtual` | versionsunabhängig |

```c
int32_t calcite_v1_dialog_show(uint64_t ctx, uint64_t player, const uint8_t* dialog_ptr, size_t dialog_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler in dieser Region. |
| `dialog` | `bytes` | Der Dialog als unbenanntes NBT-Compound mit den Feldern, die ein Dialog in einem Datenpaket hat. |

Gibt bei Erfolg 0 zurück.
