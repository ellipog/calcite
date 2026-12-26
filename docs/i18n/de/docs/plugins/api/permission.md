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

## player_set_permissions

Gir en spiller tillatelser eller tar dem fra spilleren, uansett hva nivået, standardverdiene og tillatelsesleverandøren sier, slik Bukkits vedlegg gjør. De oppgitte tillatelsene er alt pluginen sier om spilleren fra nå av: en tom samling tar tilbake det den sa før. Når flere plugins sier noe om samme tillatelse, bestemmer den som kalte sist. Det gjelder til spilleren går, eller pluginen deaktiveres eller lastes på nytt. Det gjelder også Minecrafts egne kommandoer, med navnene de har i Paper: med `minecraft.command.op` kan en som ikke er operatør, kjøre `/op` og gjøre seg selv til operatør. Med `require-trusted-plugins=true` krever det også `session_op` å gi Minecrafts kommandoer, men ikke å ta dem bort.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 507 | 1.31 | region, global, server, live | `player_admin` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_player_set_permissions(uint64_t ctx, uint64_t player, const uint8_t* nodes_ptr, size_t nodes_len);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `nodes` | `bytes` | En NBT-samling med en byte for hver tillatelse, opptil 4096: 1 hvis spilleren har den, 0 hvis ikke. |

Gibt bei Erfolg 0 zurück.

## permission_answers

Får serveren til å spørre pluginen om en spiller har en tillatelsesnode den ikke har sagt noe om med `player_set_permissions`, eller til å slutte med det. Spørsmålet kommer i et kall av typen `provider` med tomt mål. Inndataene er operasjonen, 0, som `u32`, spillerens håndtak som `u64` og noden, og resultatet er én byte: 1 hvis spilleren har den, 0 hvis ikke og 2 for ingen mening. Bare en annen plugins sjekk i global- eller server-omfanget venter på svaret, aldri en i en region. Svaret gjelder til pluginen kaller `player_set_permissions` for spilleren eller denne funksjonen. Svarer flere plugins, blir den som kalte denne sist, spurt.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 650 | 1.31 | region, global, server, live | `player_admin` | `core` | versionsunabhängig |

```c
int32_t calcite_v1_permission_answers(uint64_t ctx, uint32_t on);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `on` | `bool` | Om den skal spørres. |

Gibt bei Erfolg 0 zurück.

## permission_nodes

Tillatelsesnodene pluginene har registrert, og de kommandoene deres krever, for en plugin som sier hvem som har dem. En NBT-samling: `version`, en long som endres når en node kommer til eller forsvinner, og med mindre den er `seen`, `nodes`, en samling med en byte for hver node, dens `PermissionDefault`. En node ingen plugin har registrert, har `op_level_4`.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 652 | 1.31 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_permission_nodes(uint64_t ctx, uint64_t seen, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `seen` | `u64` | Versjonen pluginen allerede har, eller 0. |

Ergebnis: `bytes`. Nodene, en NBT-samling.

## permission_set_default

Registrerer en tillatelsesnode etter at pluginen er lastet, eller endrer standardverdien til en den har registrert. Det gjelder med en gang, også for kommandoene spillerne ser, og blir tatt tilbake hvis kallet feiler.

| ID | Seit | Gültigkeitsbereiche | Berechtigung | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 656 | 1.31 | region, global, net, server, live | keine | `core` | versionsunabhängig |

```c
int32_t calcite_v1_permission_set_default(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parameter | Typ | Beschreibung |
| --- | --- | --- |
| `node` | `str` | Noden, for eksempel `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Hvem som har tillatelsen som standard. |

Gibt bei Erfolg 0 zurück.
