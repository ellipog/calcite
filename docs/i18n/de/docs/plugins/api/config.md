---
title: Konfiguration
description: Liest die Plugin-Konfiguration, ergänzt Standardwerte und beantragt Erzeinstellungen für den nächsten Start.
---

# Konfiguration

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Die `config.toml` des Plugins und vier Servereinstellungen mit eigener Berechtigung.

## config_read

Plugin-Konfiguration für diesen Tick. Eine Neuladung wird an der Barriere wirksam.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 88 | 1.0 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_config_read(uint64_t ctx, uint8_t* out_ptr, size_t out_cap);
```

Ergebnis: `str`. Der TOML-Text von `plugins/<id>/config.toml`.

## config_write_default

Schreibt beim ersten Start die vollständige Standardkonfiguration des Plugins oder ergänzt fehlende Schlüssel in einer älteren Datei.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 89 | 1.0 | global, nur in der Ladephase | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_config_write_default(uint64_t ctx, const uint8_t* toml_ptr, size_t toml_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `toml` | `str` | Die Standardkonfiguration als TOML. |

Gibt bei Erfolg 0 zurück.

## ore_setting

Merkt eine Einstellung in einem Befehl vor. Endet der Befehl erfolgreich ohne Fehlermeldung, speichert der Server alle Änderungen zusammen außerhalb des Ticks. Alte und neue Werte oder Schreibfehler stehen im Serverprotokoll. Der Aufruf liefert `wrong_phase` außerhalb eines Befehls oder in einem `live`-Befehl, `denied` bei deaktivierten Schreibzugriffen oder beim Aufzeichnen oder Wiedergeben von Eingaben, `conflict` bei doppeltem Schlüssel oder laufendem Schreibvorgang, `bad_argument` bei ungültigem Schlüssel oder Wert und `not_found` bei unbekanntem Block.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 450 | 1.66 | region, global, server, live | `ore_settings` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_ore_setting(uint64_t ctx, const uint8_t* key_ptr, size_t key_len, const uint8_t* value_ptr, size_t value_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `key` | `str` | Zulässig sind `hide-ores`, `hide-ores-raycast`, `hide-ores-decoys` oder `hide-ores-extra-blocks`. |
| `value` | `str` | `true` oder `false`. Für Attrappen gilt `false`, `veins` (`true`) oder `full`. Für zusätzliche Blöcke bis zu 64 durch Kommas getrennte Block-IDs oder eine leere Zeichenfolge zum Löschen der Liste. Höchstens 4096 Byte. |

Gibt bei Erfolg 0 zurück.
