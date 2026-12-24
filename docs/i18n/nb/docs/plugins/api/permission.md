---
title: Tillatelser
description: Funksjonene i gruppen permission i calcite_v1.
---

# Tillatelser

Generert av tools/gen_plugin_abi.calx fra plugins/api/v1/calcite_v1.toml. Ikke rediger filen for hånd.

Tillatelsesnoder med standardverdier etter op-nivå og kontroll av tillatelser.

## permission_register

Registrerer en tillatelsesnode med standardverdien.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, bare i innlastingsfasen | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `node` | `str` | Noden, for eksempel `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Hvem som har tillatelsen som standard. |

Returnerer 0 når kallet lykkes.

## permission_check

Om en spiller har en tillatelsesnode. Spør tilgangsleverandøren hvis en plugin har reservert den.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `node` | `str` | Noden. |

Returnerer 1 for ja og 0 for nei.

## permission_register_namespace

Angir en standardverdi for gyldige underordnede tillatelsesnoder, også noder som tas i bruk først etter innlasting. Eksplisitte noder har forrang, deretter det mest spesifikke registrerte navnerommet. Avgjørelsen til en tilgangsleverandør overstyrer fortsatt begge. Navnerommet fjernes når pluginen lastes ut.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 171 | 1.0 | global, bare i innlastingsfasen | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_permission_register_namespace(uint64_t ctx, const uint8_t* prefix_ptr, size_t prefix_len, uint32_t granted_to);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `prefix` | `str` | Pluginens egen ID eller en punktseparert node under den, for eksempel `homes.warps` for `homes.warps.spawn`. Regelen gjelder ikke selve prefikset. Utelat avsluttende punktum og jokertegn. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Hvem som har underordnede noder som standard. |

Returnerer 0 når kallet lykkes.

## permission_check_default

Om en spiller har en rettighetsnode, slik `permission_check` svarer, men med kallerens egen standard for en node ingen plugin har registrert. En plugin som lager noder mens den kjører, slik Bukkit-plugins kan, gir standarden den satte for hver av dem.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 299 | 1.20 | region, global, net, server, live | ingen | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_permission_check_default(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `node` | `str` | Noden. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Hvem som har den når ingen plugin har registrert den. |

Returnerer 1 for ja og 0 for nei.

## player_set_permissions

Gir en spiller tillatelser eller tar dem fra spilleren, uansett hva nivået, standardverdiene og tillatelsesleverandøren sier, slik Bukkits vedlegg gjør. De oppgitte tillatelsene er alt pluginen sier om spilleren fra nå av: en tom samling tar tilbake det den sa før. Når flere plugins sier noe om samme tillatelse, bestemmer den som kalte sist. Det gjelder til spilleren går, eller pluginen deaktiveres eller lastes på nytt. Det gjelder også Minecrafts egne kommandoer, med navnene de har i Paper: med `minecraft.command.op` kan en som ikke er operatør, kjøre `/op` og gjøre seg selv til operatør. Med `require-trusted-plugins=true` krever det også `session_op` å gi Minecrafts kommandoer, men ikke å ta dem bort.

| ID | Siden | Kontekster | Rettighet | Funksjon | API |
| --- | --- | --- | --- | --- | --- |
| 507 | 1.23 | region, global, server, live | `player_admin` | `core` | versjonsuavhengig |

```c
int32_t calcite_v1_player_set_permissions(uint64_t ctx, uint64_t player, const uint8_t* nodes_ptr, size_t nodes_len);
```

| Parameter | Type | Beskrivelse |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spilleren. |
| `nodes` | `bytes` | En NBT-samling med en byte for hver tillatelse, opptil 4096: 1 hvis spilleren har den, 0 hvis ikke. |

Returnerer 0 når kallet lykkes.
