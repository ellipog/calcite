---
title: Behörigheter
description: Registrera behörigheter med ett standardvärde för varje operatörsnivå och kontrollera om en spelare har en av dem.
---

# Behörigheter

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Behörighetsnoder med standardvärden efter operatörsnivå, och kontroll av dem.

## permission_register

Registrerar en behörighetsnod med dess standardvärde.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 83 | 1.0 | global, bara laddningsfasen | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_permission_register(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `node` | `str` | Noden, som `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Vem som har den som standard. |

Returnerar 0 vid framgång.

## permission_check

Om en spelare har en behörighetsnod, och frågar behörighetsleverantören om någon har gjort anspråk.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 84 | 1.0 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_permission_check(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `node` | `str` | Noden. |

Returnerar 1 för ja och 0 för nej.

## permission_register_namespace

Sätter ett standardvärde för giltiga underliggande behörighetsnoder, även sådana som används först efter laddningen. Uttryckliga noder har företräde, och sedan den mest specifika registrerade namnrymden. En behörighetsleverantörs tilldelning eller nekande vinner fortfarande. Namnrymden tas bort när pluginen laddas ur.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 171 | 1.0 | global, bara laddningsfasen | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_permission_register_namespace(uint64_t ctx, const uint8_t* prefix_ptr, size_t prefix_len, uint32_t granted_to);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `prefix` | `str` | Pluginens eget id eller en punktseparerad nod under det, som `homes.warps` för `homes.warps.spawn`. Omfattar inte själva prefixet, en avslutande punkt eller ett jokertecken. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Vem som har underliggande noder som standard. |

Returnerar 0 vid framgång.

## permission_check_default

Om en spelare har en behörighetsnod, som `permission_check` svarar, men med anroparens egen standard för en nod som inget plugin har registrerat. Ett plugin som skapar noder medan det körs, som Bukkit-plugins kan, ger den standard det satte för var och en.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 299 | 1.20 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_permission_check_default(uint64_t ctx, uint64_t player, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `node` | `str` | Noden. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Vem som har den när inget plugin har registrerat den. |

Returnerar 1 för ja och 0 för nej.

## permission_list

Listar alla behörigheter som registrerats av pluginer, även innan någon har kontrollerat dem. Först kommer uttryckligen registrerade noder och sedan namnrymder, båda grupperna i namnordning. Ett namn som registrerats som både nod och namnrymd visas två gånger. Läs alla sidor i samma återanrop. Funktionen kontrollerar inga spelares behörigheter och frågar ingen behörighetsleverantör. Medan pluginerna laddas innehåller listan bara det som har registrerats hittills.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 469 | 1.81 | global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_permission_list(uint64_t ctx, uint32_t in_namespaces, const uint8_t* after_ptr, size_t after_len, uint32_t limit, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `in_namespaces` | `bool` | Börja med false. För nästa sida anger du om den sista raden var en namnrymd. |
| `after` | `str` | Börja med en tom sträng. För nästa sida anger du det senast returnerade namnet. Läsningen fortsätter efter det namnet. Ett namn som inte är tomt måste vara en giltig behörighetsnod. |
| `limit` | `u32` | Högsta antal rader att returnera, från 1 till 128. En ogiltig gräns eller ett ogiltigt namn ger `bad_argument`. |

Resultat: `bytes`. Två `u32`-värden i little-endian-format anger det sammanlagda antalet poster av båda typerna och antalet rader på den här sidan. Varje rad börjar med en `u16` i little-endian-format, antalet byte i resten av raden. Sedan kommer en byte för typen (0 för en nod, 1 för en namnrymd), en byte för det deklarerade värdet på `PermissionDefault` och två `u16`-värden i little-endian-format som anger längderna i byte på namnet och id:t för pluginen som registrerade det. Därefter följer de två UTF-8-strängarna i samma ordning. Hoppa över det en rad har efter dem och rader av en annan typ, eftersom senare versioner kan lägga till båda delarna. En tom sida markerar slutet på listan.

## player_set_permissions

Ger en spelare behörigheter eller tar dem från spelaren, vad nivån, standardvärdena och behörighetsleverantören än säger, som Bukkits tillägg gör. De angivna behörigheterna är allt pluginen säger om spelaren från och med nu: en tom samling tar tillbaka det den sa förut. När flera plugins säger något om samma behörighet bestämmer den som anropade sist. Det gäller tills spelaren lämnar eller pluginen inaktiveras eller laddas om. Det gäller även Minecrafts egna kommandon, med namnen de har i Paper: med `minecraft.command.op` kan någon som inte är operatör köra `/op` och göra sig själv till operatör. Med `require-trusted-plugins=true` krävs även `session_op` för att ge Minecrafts kommandon, men inte för att ta bort dem.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1507 | 1.900 | region, global, server, live | `player_admin` | `core` | versionstålig |

```c
int32_t calcite_v1_player_set_permissions(uint64_t ctx, uint64_t player, const uint8_t* nodes_ptr, size_t nodes_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `nodes` | `bytes` | En NBT-samling med en byte för varje behörighet, upp till 4096: 1 om spelaren har den, 0 om inte. |

Returnerar 0 vid framgång.

## permission_answers

Får servern att fråga pluginen om en spelare har en behörighetsnod som den inte har sagt något om med `player_set_permissions`, eller att sluta fråga. Frågan kommer i ett anrop av typen `provider` med tomt mål: indata är operationen, 0, som `u32`, spelarens handtag som `u64` och noden, och utdata en byte, 1 om spelaren har den, 0 om inte och 2 för ingen åsikt. Bara en annan plugins kontroll i global- eller server-omfånget väntar på svaret, aldrig en i en region. Svaret gäller tills pluginen anropar `player_set_permissions` för spelaren eller den här funktionen. Om flera pluginer svarar tillfrågas den som anropade den här sist.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1650 | 1.900 | region, global, server, live | `player_admin` | `core` | versionstålig |

```c
int32_t calcite_v1_permission_answers(uint64_t ctx, uint32_t on);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `on` | `bool` | Om den ska tillfrågas. |

Returnerar 0 vid framgång.

## permission_nodes

Behörighetsnoderna som pluginer har registrerat och de som deras kommandon kräver, för en plugin som säger vem som har dem. En NBT-samling: `version`, en long som ändras när en nod tillkommer eller försvinner, och om den inte är `seen`, `nodes`, en samling med en byte för varje nod, dess `PermissionDefault`. En nod som ingen plugin har registrerat har `op_level_4`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1652 | 1.900 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_permission_nodes(uint64_t ctx, uint64_t seen, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `seen` | `u64` | Versionen som pluginen redan har, eller 0. |

Resultat: `bytes`. Noderna, en NBT-samling.

## permission_set_default

Registrerar en behörighetsnod efter att pluginen har lästs in, eller ändrar standardvärdet för en som den har registrerat. Det gäller direkt, även för kommandona som spelarna ser, och tas tillbaka om anropet misslyckas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1656 | 1.900 | region, global, net, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_permission_set_default(uint64_t ctx, const uint8_t* node_ptr, size_t node_len, uint32_t granted_to);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `node` | `str` | Noden, som `homes.use`. |
| `granted_to` | [`enum:PermissionDefault`](types.md#permissiondefault) | Vem som har den som standard. |

Returnerar 0 vid framgång.
