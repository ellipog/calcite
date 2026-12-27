---
title: Konfiguration
description: Die config.toml des Plugins lesen und bei Bedarf eine neue Datei mit Standardwerten erstellen.
---

# Konfiguration

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Die Datei `config.toml` des Plugins.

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
