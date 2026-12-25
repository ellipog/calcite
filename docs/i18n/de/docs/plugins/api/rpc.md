---
title: Verwaltungs-RPC
description: Die Verwaltungs-API des Servers um Methoden für andere Programme erweitern.
---

# Verwaltungs-RPC

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Methoden, die ein Plugin der JSON-RPC-API des Verwaltungsservers hinzufügt und die dessen Clients aufrufen.

## rpc_register

Registriert eine Methode in der JSON-RPC-API des Verwaltungsservers unter `plugin:<id>/<name>`, wobei `<id>` die ID dieses Plugins ist. Die Methode erhält `rpc`-Aufrufe im globalen Gültigkeitsbereich. Wie Spielerbefehle laufen sie auf dem Serverthread und zählen zum Clientbudget. Sie werden samt Anfragen für `--replay` aufgezeichnet. `rpc.discover` führt die Methode nicht auf. `calcite:plugins` listet die Methoden aller Plugins mit ihren Beschreibungen auf. Beim Deaktivieren oder Entladen des Plugins entfällt die Methode. Nach einem Live-Reload registriert die neue Version ihre eigene Methode.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 157 | 1.0 | global, nur in der Ladephase | `management_rpc` | `management_rpc` | versionsunabhängig |

```c
int32_t calcite_v1_rpc_register(uint64_t ctx, const uint8_t* name_ptr, size_t name_len, const uint8_t* description_ptr, size_t description_len, uint64_t* out);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `name` | `str` | Der Methodenname besteht aus 1 bis 64 Zeichen aus `a` bis `z`, `0` bis `9`, `_`, `-`, `.` und `/`. Am Anfang und Ende ist `/` unzulässig. Ungültige Namen liefern `bad_argument`, bereits von diesem Plugin registrierte Namen `conflict`. |
| `description` | `str` | Die von `calcite:plugins` angezeigte Methodenbeschreibung. Mehr als 256 Bytes führen zu `bad_argument`. |

Ergebnis: [`handle:rpc_method`](README.md#handles). Die Methode, an die sich die `rpc`-Aufrufe richten.
