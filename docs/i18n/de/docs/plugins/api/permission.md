---
title: Berechtigungen
description: Berechtigungsknoten mit einem Standardwert je Operatorstufe registrieren und prüfen, ob ein Spieler die Berechtigung hat.
---

# Berechtigungen

Von tools/gen_plugin_abi.calx aus plugins/api/v1/calcite_v1.toml generiert. Nicht bearbeiten.

Berechtigungsknoten mit Standardwerten je Operatorstufe und deren Prüfung.

## permission_register

Registriert einen Berechtigungsknoten mit seinem Standardwert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, nur in der Ladephase | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `node` | `str` | Der Knoten, wie `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Wer die Berechtigung standardmäßig hat. |

Gibt bei Erfolg 0 zurück.

## permission_check

Prüft, ob ein Spieler eine bestimmte Berechtigung hat. Ist ein Berechtigungsanbieter aktiv, wird er dazu befragt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `node` | `str` | Der Knoten. |

Gibt 1 für ja und 0 für nein zurück.

## permission_register_namespace

Legt einen Standardwert für gültige untergeordnete Berechtigungsknoten fest, auch wenn sie erst nach dem Laden verwendet werden. Explizit registrierte Knoten haben Vorrang, danach gilt der spezifischste registrierte Namensraum. Eine ausdrückliche Erlaubnis oder Ablehnung durch den Berechtigungsanbieter hat stets Vorrang. Beim Entladen des Plugins wird der Namensraum entfernt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 171 | 1.0 | global, nur in der Ladephase | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_permission_register_namespace(uint64_t ctx, const uint8_t* prefix_ptr, size_t prefix_len, uint32_t granted_to);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `prefix` | `str` | Die ID des Plugins oder ein durch Punkte gegliederter Knoten darunter, etwa `homes.warps` für `homes.warps.spawn`. Das Präfix selbst ist vom Geltungsbereich ausgenommen. Gib weder einen abschließenden Punkt noch einen Platzhalter an. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Wer die untergeordneten Berechtigungen standardmäßig hat. |

Gibt bei Erfolg 0 zurück.

## permission_check_default

Prüft die Berechtigung eines Spielers wie `permission_check`. Für Knoten, die kein Plugin registriert hat, gilt der vom Aufrufer angegebene Standardwert. Plugins, die wie manche Bukkit-Plugins zur Laufzeit Knoten erstellen, übergeben jeweils den beim Erstellen festgelegten Standardwert.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 299 | 1.20 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_permission_check_default(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `node` | `str` | Der Knoten. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Wer die Berechtigung hat, wenn kein Plugin den Knoten registriert hat. |

Gibt 1 für ja und 0 für nein zurück.

## permission_list

Listet die von Plugins registrierten Berechtigungen auf, auch wenn sie noch nie geprüft wurden. Zuerst kommen die explizit registrierten Knoten, dann die Namensräume, jeweils nach Namen sortiert. Ein Name, der als beides registriert ist, erscheint zweimal. Lies alle Seiten im selben Callback. Die Funktion prüft keine Spielerberechtigungen und fragt keinen Berechtigungsanbieter ab. Während die Plugins laden, enthält die Liste nur, was bis dahin registriert wurde.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 469 | 1.81 | global, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_permission_list(uint64_t ctx, uint32_t in_namespaces, const uint8_t* after_ptr, size_t after_len, uint32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `in_namespaces` | `bool` | Beginne mit false. Gib für die nächste Seite an, ob die letzte Zeile einen Namensraum enthielt. |
| `after` | `str` | Beginne mit einer leeren Zeichenkette. Übergib für die nächste Seite den zuletzt zurückgegebenen Namen. Er selbst wird dabei ausgelassen. Ein nicht leerer Name muss ein gültiger Berechtigungsknoten sein. |
| `limit` | `u32` | Höchstzahl der zurückgegebenen Zeilen, von 1 bis 128. Bei einem ungültigen Grenzwert oder Namen gibt die Funktion `bad_argument` zurück. |

Ergebnis: `bytes`. Zwei `u32`-Werte in Little-Endian-Reihenfolge geben die Gesamtzahl beider Arten und die Zeilenzahl dieser Seite an. Jede Zeile beginnt mit einem `u16` in Little-Endian-Reihenfolge, der Zahl der Bytes im Rest der Zeile. Es folgen ein Byte für die Art (0 für einen Knoten, 1 für einen Namensraum), ein Byte für den deklarierten Wert von `PermissionDefault` und zwei `u16`-Werte in Little-Endian-Reihenfolge für die Bytelängen des Namens und der ID des registrierenden Plugins. Danach folgen die beiden UTF-8-Zeichenketten in derselben Reihenfolge. Überspringe, was in einer Zeile danach noch kommt, und Zeilen einer anderen Art, denn spätere Versionen können beides ergänzen. Eine leere Seite kennzeichnet das Ende der Liste.

## player_set_permissions

Gibt einem Spieler Berechtigungsknoten oder entzieht sie ihm, unabhängig von seiner Stufe, den Standards der Knoten und dem Berechtigungsprovider, wie die Attachments von Bukkit. Die angegebenen Knoten sind ab jetzt alles, was das Plugin zu diesem Spieler sagt. Ein leeres Compound nimmt alles Frühere zurück. Sagen mehrere Plugins etwas zu einem Knoten, entscheidet das, das zuletzt aufgerufen hat. Es gilt, bis der Spieler geht oder das Plugin deaktiviert oder neu geladen wird. Es zählt auch für die Befehle von Minecraft, unter den Namen aus Paper: `minecraft.command.op` lässt jemanden, der kein Operator ist, `/op` ausführen und sich damit selbst zu einem machen. Bei `require-trusted-plugins=true` braucht das Geben von Minecraft-Befehlen auch `session_op`, das Entziehen nicht.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1507 | 1.900 | region, global, server, live | `player_admin` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_permissions(uint64_t ctx, uint64_t player, const uint8_t* nodes_ptr, size_t nodes_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Der Spieler. |
| `nodes` | `bytes` | Ein NBT-Compound mit einem Byte für jeden Knoten, höchstens 4096: 1, wenn der Spieler ihn hat, 0, wenn nicht. |

Gibt bei Erfolg 0 zurück.

## permission_answers

Lässt den Server das Plugin fragen, ob ein Spieler einen Berechtigungsknoten hat, zu dem es mit `player_set_permissions` nichts gesagt hat, oder beendet das. Gefragt wird mit einem Aufruf der Art `provider` mit leerem Ziel: Die Eingabe ist die Operation, 0, als `u32`, das Handle des Spielers als `u64` und der Knoten, die Ausgabe ein Byte: 1, wenn er ihn hat, 0, wenn nicht, und 2 für keine Meinung. Nur die Prüfung eines anderen Plugins im globalen Bereich oder im Serverbereich wartet auf eine Antwort, nie eine in einer Region. Eine Antwort gilt, bis das Plugin `player_set_permissions` für diesen Spieler oder diese Funktion aufruft. Antworten mehrere Plugins, wird das gefragt, das diese Funktion zuletzt aufgerufen hat.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1650 | 1.900 | region, global, server, live | `player_admin` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_permission_answers(uint64_t ctx, uint32_t on);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `on` | `bool` | Ob es gefragt wird. |

Gibt bei Erfolg 0 zurück.

## permission_nodes

Die von Plugins registrierten und von ihren Befehlen verlangten Berechtigungsknoten, für ein Plugin, das festlegt, wer sie hat. Ein NBT-Compound: `version`, ein Long, der sich beim Hinzufügen oder Entfernen ändert, und, wenn das nicht `seen` ist, `nodes`, ein Compound mit einem Byte für jeden Knoten, seinem `PermissionDefault`. Einer, den kein Plugin registriert hat, hat `op_level_4`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1652 | 1.900 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_permission_nodes(uint64_t ctx, uint64_t seen, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `seen` | `u64` | Die Version, die das Plugin schon hat, oder 0. |

Ergebnis: `bytes`. Die Knoten, ein NBT-Compound.

## permission_set_default

Registriert nach dem Laden des Plugins einen Berechtigungsknoten oder ändert den Standard eines von ihm registrierten. Es gilt sofort, auch für die Befehle, die Spieler sehen, und wird bei einem Fehlschlag des Aufrufs zurückgenommen.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1656 | 1.900 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_permission_set_default(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `node` | `str` | Der Knoten, wie `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Wer die Berechtigung standardmäßig hat. |

Gibt bei Erfolg 0 zurück.
