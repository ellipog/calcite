---
title: Inventarier och föremål
description: Läs och ändra inventarier, skapa föremål och öppna menyer utan något block bakom.
---

# Inventarier och föremål

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

Inventarier efter handtag, virtuella behållare, och föremålsstackar som NBT.

## inventory_size

Hur många platser ett inventarium har. Ger `conflict` för redigeringen av en spårad meny efter att en skrivning till den har misslyckats, om pluginen anger API 1.174 eller senare.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 68 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_inventory_size(uint64_t ctx, uint64_t inventory);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventariet. |

Returnerar antalet. Hur många platser det har.

## inventory_get

Föremålsstacken på en plats. Ger `conflict` för redigeringen av en spårad meny efter att en skrivning till den har misslyckats, om pluginen anger API 1.174 eller senare.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 69 | 1.0 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_inventory_get(uint64_t ctx, uint64_t inventory, uint32_t slot, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventariet. |
| `slot` | `u32` | Platsen. |

Resultat: `bytes`. Föremålsstacken som NBT, tom för en tom plats.

## inventory_set

Lägger en föremålsstack på en plats. Returnerar `denied` för en skrivskyddad ögonblicksbild, som den i `inventory_click`, och `conflict` för en spelares inventarium efter `player_drop_slot`, `player_drop_stack`, `player_grant_items` eller `player_item_transaction` i samma anrop. Ger också `conflict` för spelarens inventarium i `item_damage`, `item_mend`, `projectile_prepare`, `projectile_launch`, `projectile_fired` och `player_advancement_awarded`, även i tjänster och anpassade händelser som de anropar. Medan en plugin med `follows = "paper"` körs släpper `item_damage` och `item_mend` igenom anropet, men inte medan spelaren äter eller dricker klart. Då ligger stacken på plats innan föremålet slits eller repareras, och en som läggs på föremålets egen plats förblir som den är.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 70 | 1.0 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_inventory_set(uint64_t ctx, uint64_t inventory, uint32_t slot, const uint8_t* item_ptr, size_t item_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventariet. |
| `slot` | `u32` | Platsen. |
| `item` | `bytes` | Föremålsstacken som NBT, eller tom för att tömma platsen. |

Returnerar 0 vid framgång.

## inventory_open_virtual

Ställer en skärm för kista, städ eller tratt i kö utan ett underliggande block. Klick ger `inventory_click` utan att flytta föremål. Returnerar `unsupported` för en annan menytyp, och `denied` i en hanterare för `container_open` eller `container_close`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 71 | 1.0 | region, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_inventory_open_virtual(uint64_t ctx, uint64_t player, uint64_t menu, const uint8_t* title_ptr, size_t title_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren, i den här regionen. |
| `menu` | [`handle:registry_entry`](README.md#handles) | Menytypen. |
| `title` | `bytes` | Titeln, som en NBT-textkomponent. |

Resultat: [`handle:inventory`](README.md#handles). Behållarens inventarium, skrivbart under det aktuella anropet.

## item_make

Bygger en föremålsstack, och kontrollerar dess datakomponenter mot deras codecs.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 72 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_item_make(uint64_t ctx, uint64_t item, int32_t count, const uint8_t* components_ptr, size_t components_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | Föremålet. |
| `count` | `i32` | Stackens storlek. |
| `components` | `bytes` | En NBT-compound med ändringar av datakomponenter, eller tom. |

Resultat: `bytes`. Föremålsstacken som NBT.

## item_component

En datakomponent i en föremålsstack, med föremålets standardvärde om stacken inte ändrar den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 73 | 1.0 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_item_component(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint64_t component, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `stack` | `bytes` | Föremålsstacken som NBT. |
| `component` | [`handle:registry_entry`](README.md#handles) | Datakomponentens typ. |

Resultat: `bytes`. Komponentens värde som NBT, tomt om stacken inte har någon.

## inventory_track_virtual

Följ en väntande virtuell meny en gång under anropet som öppnar den. Bara ägaren får besked från `virtual_menu`. Vänta på `opened` innan du redigerar eller stänger vyn.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 221 | 1.4 | region, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_inventory_track_virtual(uint64_t ctx, uint64_t inventory, int64_t key, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventariet som `inventory_open_virtual` returnerade. |
| `key` | `i64` | Ett icke-negativt nummer som pluginen väljer, även noll. |

Resultat: `i64`. Ett positivt vynummer för den här spelaren, giltigt bara under den här körningen av servern.

## inventory_edit_virtual

Redigera en kopia av de visade platserna i din öppna meny. Ändringarna tillämpas tillsammans när anropet lyckas och samma vy fortfarande är öppen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 222 | 1.4 | region, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_inventory_edit_virtual(uint64_t ctx, uint64_t player, int64_t view, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren som tittar på menyn i den här regionen. |
| `view` | `i64` | Vynumret som `inventory_track_virtual` returnerade. |

Resultat: [`handle:inventory`](README.md#handles). En skrivbar kopia som bara är giltig under det här anropet. Att skriva med `inventory_set` kräver `world_write`.

## inventory_close_virtual

Ställ en stängning av din öppna meny i kö. Den börjar gälla efter ett lyckat anrop bara om samma vy fortfarande är öppen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 223 | 1.4 | region, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_inventory_close_virtual(uint64_t ctx, uint64_t player, int64_t view);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren som tittar på menyn i den här regionen. |
| `view` | `i64` | Vynumret som `inventory_track_virtual` returnerade. |

Returnerar 0 vid framgång.

## inventory_set_virtual_title

Förbered en ny titel på en ändring av en spårad virtuell kista. Titel och platser tillämpas tillsammans utan att stänga vyn. En misslyckad skrivning kastar ändringen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 231 | 1.6 | region, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_inventory_set_virtual_title(uint64_t ctx, uint64_t inventory, const uint8_t* title_ptr, size_t title_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Ändringen som returnerades av `inventory_edit_virtual` i det här anropet. |
| `title` | `bytes` | Titeln, som en NBT-textkomponent. |

Returnerar 0 vid framgång.

## player_grant_sequence

Läs den här pluginens senast bekräftade tilldelningsnummer för avsändaren av ett regionkommando. Bekräfta en tilldelning i ett senare kommando, aldrig genom att anta att förberedelsen lyckades. Numren är lokala för den aktiva sessionen och serverprocessen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 237 | 1.6 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_grant_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Avsändaren av det här spelarkommandot. |

Resultat: `i64`. Noll före den första tilldelningen, sedan det senast bekräftade numret.

## player_grant_items

Förbered en allt-eller-inget-tilldelning till avsändarens 36 platser i snabbfältet och inventariet. En full väska returnerar `denied`, även i kreativt läge. Ett upprepat eller överhoppat nummer eller en motstridig platsändring returnerar `conflict`. Inget spills och utrustning ändras inte. Bekräftelse sker efter ett lyckat kommando och andra köade ändringar bara om sessionen, positionen, valet och väskan fortfarande stämmer. Ett felsvar kastar tilldelningen. Kontrollera `player_grant_sequence` senare.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 238 | 1.6 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_grant_items(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* items_ptr, size_t items_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Avsändaren av det här spelarkommandot. |
| `sequence` | `i64` | Nästa nummer, med start på ett. Återanvänd samma nummer vid ett nytt försök inom samma session. |
| `items` | `bytes` | En namnlös NBT-lista med 1 till 36 giltiga föremålsstackar, upp till 262144 byte. Varje stack måste rymmas inom sin egen gräns. |

Returnerar 0 vid framgång.

## player_item_lore

Ersätter den här pluginens visade beskrivning i en betraktares inventarium och öppna behållare. Matchar stackens nyckel calcite:lore i custom_data, eller dess registrerade föremåls-id när ingen nyckel finns. Bara den anropande pluginens namnrymd godtas. Den sparade stacken förblir oförändrad. Kreativt läge visar originalet. Ändringarna gäller tills de ersätts, pluginen laddas om eller spelaren kopplar från.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 246 | 1.7 | region, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_player_item_lore(uint64_t ctx, uint64_t player, const uint8_t* rows_ptr, size_t rows_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Betraktaren i den här regionen. |
| `rows` | `bytes` | Ett NBT-compound från upp till 32 id:n med namnrymd till listor med upp till 16 ordagranna strängar, 256 UTF-8-byte per rad och 8192 byte totalt. En tom lista döljer beskrivningen. Tomma bytes rensar alla den här pluginens åsidosättningar för betraktaren. |

Returnerar 0 vid framgång.

## inventory_set_virtual_interactive

Låter spelare flytta föremål i en virtuell meny som följs, under anropet som öppnar den. `put` och `take` har en bit för varje plats, den lägsta för plats 0: en plats kan ta emot föremål, lämna ut dem, göra båda delarna eller förbli låst som en knapp, vid varje klick som en kista godtar. Utan någon bit är det en meny med knappar, som utan det här anropet. `inventory_click` kommer fortfarande före ett klick och kan avbryta det. Därefter skickar `virtual_menu` `click` när föremålen har flyttats, även för ett klick som inte flyttade något, och `closed` med det som låg i platserna. De föremålen är pluginens, så den bör spara dem vid varje klick: när menyn stängs ges bara det markören håller tillbaka. `conflict` för en meny som inte följs, `unsupported` för ett städ, `bad_argument` för en bit efter den sista platsen, och `denied` för en annan plugins meny eller en som redan är öppen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 425 | 1.25 | region, server, live | `virtual` | `virtual` | versionstålig |

```c
int32_t calcite_v1_inventory_set_virtual_interactive(uint64_t ctx, uint64_t inventory, uint64_t put, uint64_t take);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventariet som `inventory_open_virtual` returnerade. |
| `put` | `u64` | Platserna som spelare får lägga föremål i. |
| `take` | `u64` | Platserna som spelare får ta föremål ur. |

Returnerar 0 vid framgång.

## crafting_transfer

Köar en atomär flytt till spelarens öppna arbetsbänk från en anpassad spelnyttolast. Endast de nio indatarutorna och de 36 huvudplatserna i spelarens förråd används. En fullständig placering uppdaterar förråden och beräknar om resultatet. Om en svarskanal som ägs av pluginen anges, avslutas svaret med 1 vid framgång eller 0 vid avslag. `recipe_book_place` kommer först, och avbryts den nekas flytten.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 432 | 1.37 | net | `world_write` | `modded_clients` | versionstålig |

```c
int32_t calcite_v1_crafting_transfer(uint64_t ctx, const uint8_t* moves_ptr, size_t moves_len, uint32_t use_max, const uint8_t* reply_ptr, size_t reply_len, const uint8_t* reply_prefix_ptr, size_t reply_prefix_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `moves` | `bytes` | 1 till 45 tripplar av byte: källplats (1 till 45), indataruta (1 till 9) och positivt antal per uppsättning. |
| `use_max` | `bool` | Placera så många kompletta uppsättningar som möjligt. |
| `reply` | `str` | Valfri svarskanal i spelfasen. |
| `reply_prefix` | `bytes` | Högst 128 byte före resultatet. Tomt utan svarskanal. |

Returnerar 0 vid framgång.

## player_item_sequence

Läs numret på den senaste slutförda föremålstransaktionen för det här insticksprogrammet och spelaren. Kontrollera det i ett senare anrop. Numret sparas med inventariet. Ett skadat kvitto ger bad_layout. När 1024 id:n för insticksprogram redan registrerats får ett nytt id budget_exceeded.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 445 | 1.58 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_item_sequence(uint64_t ctx, uint64_t player, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren vars inventarium anropet har åtkomst till. |

Resultat: `i64`. Noll före den första transaktionen och därefter det senast bekräftade numret.

## player_item_transaction

Förbered byten och belöningar tillsammans i avsändarens regionkommando eller den första hanteraren för player_use_item som sätter handled till true. Andra anrop ger wrong_phase. Om den använda platsen saknas eller är oförändrad, eller om begäran är ogiltig, får du bad_argument. Bara platsbrist ger denied. En inaktuell stapel, fel nummer, en upprepad plats eller en konkurrerande skrivning som after_use ger conflict. Felaktig NBT eller ett skadat kvitto ger bad_layout. Om gränsen för kvitton eller effekter överskrids blir svaret budget_exceeded. Om kommandot misslyckas, användningen avbryts eller någon skriver till inventariet igen kan planen fortfarande förkastas utan besked. Kontrollera player_item_sequence senare.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 446 | 1.58 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_item_transaction(uint64_t ctx, uint64_t player, int64_t sequence, const uint8_t* request_ptr, size_t request_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren som skickar kommandot eller använder föremålet. |
| `sequence` | `i64` | Nästa nummer med början på ett. Använd samma nummer vid ett nytt försök. |
| `request` | `bytes` | En namnlös NBT-sammansättning på högst 262144 byte, inklusive både before och after. Listan changes innehåller 1 till 41 olika platser. Varje rad har en Int med namnet slot och de valfria staplarna before och after. En saknad stapel betyder tom plats. Den valfria listan give lägger till 1 till 36 staplar efter bytena. Ett kommando kan skicka enbart give. |

Returnerar 0 vid framgång.

## item_crafting_remainder

Returnerar det föremål som normalt blir kvar i tillverkningsrutan när en enhet av ingrediensen förbrukas. Ett blir kvar, med sina standardkomponenter. `not_found` om inget blir kvar eller om föremålet som blir kvar inte är tillgängligt. `bad_handle` om posten är ogiltig, föremålet har tagits ur bruk eller posten hör till ett annat register. `wrong_phase` under inläsningen eller innan föremålsregistren är klara.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 480 | 1.90 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_item_crafting_remainder(uint64_t ctx, uint64_t item, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | Ingrediensens post i föremålsregistret. |

Resultat: [`handle:registry_entry`](README.md#handles). Registerposten för föremålet som blir kvar.

## item_potion

Läser en stapels brygdinnehåll, grundeffekterna före användning och färgen som visas. Inga effekter tillämpas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 489 | 1.104 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_item_potion(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `stack` | `bytes` | Stapeln som NBT. |

Resultat: `bytes`. En sammansatt NBT-tagg med sparade `contents`, listan `base_effects` och 32-bitarsheltalet `color`. Varje effekt har ett `id`. Saknas `duration`, i tickar och med -1 för utan slut, eller `amplifier` är värdet 0. Saknas `ambient` är den false, `show_particles` är true och `show_icon` är samma som `show_particles`. `amplifier` är en byte som läses utan tecken, från 0 till 255. Tom byteföljd om komponenten saknas eller stapeln är tom.

## trade_price

Beräknar den första kostnaden enligt samma regler som handelsmenyn. Ändrar varken erbjudandet, lagret eller spelaren. Ger `wrong_phase` under inläsning eller innan föremålsregistren är klara och `bad_argument` vid ogiltigt erbjudande eller ogiltig kund.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 515 | 1.140 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_trade_price(uint64_t ctx, const uint8_t* offer_ptr, size_t offer_len, uint32_t villager, int32_t reputation, int32_t hero, int32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `offer` | `bytes` | En namnlös NBT-lista från en handelsleverantör med exakt ett erbjudande, högst 1 MiB. |
| `villager` | `bool` | Räkna om specialpriset för en bybos kund. Med false används det sparade värdet. |
| `reputation` | `i32` | Anseende hos den här bybon. Ange 0 för sparat pris. |
| `hero` | `i32` | Förstärkare för Byns hjälte från 0 till 255 eller -1 utan effekt. Ange -1 för sparat pris. |

Resultat: `i32`. Antal föremål för den första kostnaden från 1 till stapelgränsen.

## enchantment_conflicts

Om förtrollningarna är likadana eller om den ena utesluter den andra. Returnerar `wrong_phase` under inläsning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 517 | 1.142 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_enchantment_conflicts(uint64_t ctx, uint64_t first, uint64_t second);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `first` | [`handle:registry_entry`](README.md#handles) | Den första förtrollningen. |
| `second` | [`handle:registry_entry`](README.md#handles) | Den andra förtrollningen. |

Returnerar 1 för ja och 0 för nej.

## enchantment_supports

Om förtrollningen kan användas på den här föremålstypen enligt nuvarande regler. Returnerar `wrong_phase` under inläsning.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 518 | 1.142 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_enchantment_supports(uint64_t ctx, uint64_t enchantment, uint64_t item, uint32_t primary);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `enchantment` | [`handle:registry_entry`](README.md#handles) | Förtrollningen. |
| `item` | [`handle:registry_entry`](README.md#handles) | Föremålstypen. |
| `primary` | `bool` | Kräv också att föremålet är ett av de primära vid nivåbaserat urval. |

Returnerar 1 för ja och 0 för nej.

## item_enchantment_preview

Väljer förtrollningar utan att lägga till dem på föremålet eller använda spelarens frö. Bortser från befintliga nivåer. Returnerar `wrong_phase` under inläsning och `not_found` om taggen saknas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 519 | 1.142 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_item_enchantment_preview(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, int32_t cost, int64_t seed, const uint8_t* tag_ptr, size_t tag_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `stack` | `bytes` | En icke-tom föremålsstapel som NBT med eventuella ändringar i `enchantable`. |
| `cost` | `i32` | Kostnaden i nivåer före slumpmässig justering, från 1 till 238609311. |
| `seed` | `i64` | Fröet till en ny slumptalsgenerator av den äldre typen. |
| `tag` | `str` | En förtrollningstagg utan `#` eller en tom sträng för alla förtrollningar. |

Resultat: `bytes`. En NBT-lista i den ordning förtrollningarna valdes. Varje sammansättning innehåller strängen `id` och fältet `level` av typen Int. Listan är tom om ingen förtrollning uppfyller kraven.

## item_defaults

Föremålstypens registrerade standardvärden innan stacken ersätter eller tar bort värden. Returnerar `wrong_phase` i `on_load`, även när pluginen läses in på nytt.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 520 | 1.142 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_item_defaults(uint64_t ctx, uint64_t item, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `item` | [`handle:registry_entry`](README.md#handles) | Föremålstypen. |

Resultat: `bytes`. En binär NBT-tagg av typen compound med fullständiga komponent-ID:n som nycklar.

## player_drop_slot

Köar ett kast från kommandosändarens inventarium. En tom plats ger `not_found`. Ett andra kast, en tilldelning, en föremålstransaktion eller en skrivning till avsändarens inventarium i samma anrop ger `conflict` oavsett ordning. Ger `denied` för alla utom kommandosändaren och för ett bundet föremål, `wrong_phase` när kommandot körs inuti ett annat kast eller en inventarieändring, `stale_handle` för en spelare som är på väg ut och `budget_exceeded` för en stapel som är för stor för anropet. Även om kommandot lyckas måste både `item_drop` och `entity_spawn` tillåta kastet. Det nekas med `changed` om avsändaren har flyttat sig, bytt värld, spelläge eller vald plats, eller öppnat eller stängt en meny sedan anropet, även när kommandot självt gjorde det. Se `player_drop_result`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 582 | 1.169 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_drop_slot(uint64_t ctx, uint64_t player, int64_t request, uint32_t slot, int32_t amount, uint32_t scatter);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren som kör det här kommandot. |
| `request` | `i64` | Ett positivt tal som pluginen väljer för att koppla begäran till resultatet. Att återanvända talet hindrar inte ett nytt kast. |
| `slot` | `u32` | En plats i inventariet från 0 till 40, inklusive platserna för rustning och den andra handen. |
| `amount` | `i32` | Antalet som ska tas ut. Ange minst ett. Högst så många som finns tillgängliga tas ut. Antalet påverkas inte av ändringar i föremålet som ska kastas. |
| `scatter` | `bool` | Med true kastas föremålet i en slumpmässig riktning. Med false kastas det åt det håll spelaren tittar. |

Returnerar 0 vid framgång.

## player_drop_stack

Köar ett kast där kommandosändaren kastar en ny stapel utan att något tas ur inventariet. Delar gräns och kontroller med `player_drop_slot`. Ett lyckat anrop lägger bara begäran i kö.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 583 | 1.169 | region, server, live | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_player_drop_stack(uint64_t ctx, uint64_t player, int64_t request, const uint8_t* stack_ptr, size_t stack_len, uint32_t scatter);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren som kör det här kommandot. |
| `request` | `i64` | Ett positivt tal som pluginen väljer för att koppla begäran till resultatet. Att återanvända talet hindrar inte ett nytt kast. |
| `stack` | `bytes` | En namnlös sammansatt tagg för ett föremål på högst 262144 byte. Antalet måste rymmas inom stapelns gräns. |
| `scatter` | `bool` | Med true kastas föremålet i en slumpmässig riktning. Med false kastas det åt det håll spelaren tittar. |

Returnerar 0 vid framgång.

## item_compost_chance

Chansen, från 0 till 1, att ett föremål ur en stack lägger till ett lager i en kompost. Följer stackens komponent `compostable` och de inlästa datapaketen. En kompost med 7 lager eller fler tar inte emot något, så där är chansen 0. Returnerar `not_found` för en tom stack eller ett föremål som komposter inte tar emot, `unsupported` om ett datapaket låter chansen bero på mer än kompostens blocktillstånd, `bad_argument` för en ogiltig stack eller ett ogiltigt tillstånd och `wrong_phase` under inläsningen. Felaktigt formaterad NBT eller extra byte efter NBT-data ger `bad_layout`. Bara tillstånd för komposter är giltiga. Räkneoperationer och regler som kräver fler än 256 leverantörssteg ger också `unsupported`. Det gör även ett namngivet predikat, en `uniform` eller `binomial` vars gränser eller antal försök själva lottas, och en `binomial` vars `p` inte är ett vanligt tal.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 609 | 1.176 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_item_compost_chance(uint64_t ctx, const uint8_t* stack_ptr, size_t stack_len, uint32_t state, double* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `stack` | `bytes` | Föremålsstacken som NBT. |
| `state` | `u32` | Kompostens blocktillstånd. I vanilla får en tom alltid det första lagret. |

Resultat: `f64`. Chansen. 0 betyder också ett föremål som komposter tar emot utan att någonsin få ett lager till.

## item_parse

Läser ett föremål skrivet som i ett kommando, till exempel `minecraft:stick[max_stack_size=5]`. Det som kommer efter läses inte.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1516 | 1.900 | region, global, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_item_parse(uint64_t ctx, const uint8_t* text_ptr, size_t text_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `text` | `str` | Texten. |

Resultat: `bytes`. En NBT-samling: `item`, en stapel med ett, och `read`, hur många UTF-16-enheter av texten det tar upp, eller annars `error`, vad som är fel med det på engelska, så som ett kommando säger det.

## menu_info

Menyn en spelare har öppen, med det som det här anropet har ändrat i den. Spelarens eget inventarie är också en, med talet 0.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1525 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_menu_info(uint64_t ctx, uint64_t player, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |

Resultat: `bytes`. En NBT-samling: `number`, ett nytt för varje öppning, `id`, behållar-ID:t som paketen har, 0 för spelarens eget, `last_id`, det sista som en av deras menyer hade, som nästa följer på, från 1 till 100, `menu`, menytypens ID, `inventory` för spelarens eget eller `mount` för ett djurs, `size`, platserna ovanför spelarens egna, `slots`, alla, och `title`. De den har: `container`, pluginens egen, `world` och `pos` för blocket, `entity`, `of`, blockets eller entitetstypens ID, `name`, det som är skrivet i ett städ, och `offers`, det en köpman säljer. `keeps` är 1 när innehållet stannar i menyn när den stängs, i stället för att gå tillbaka till spelaren.

## inventory_find

Inventariet för allt som har ett. Det som läggs i det gäller när anropet är klart. `not_found` om det inte finns.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1526 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_inventory_find(uint64_t ctx, const uint8_t* holder_ptr, size_t holder_len, uint64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `holder` | `bytes` | En NBT-samling med en av de här, en referens: `player`, `ender_chest` för en spelare, `menu` för en spelare, som har alla platser i det spelaren har öppet och muspekaren sist, eller `quiet_menu`, samma platser, där ett bord inte gör något av det som läggs i, `entity`, `equipment` för en entitet, 8 platser från huvudhanden till sadeln, eller `quiet_equipment`, samma platser, där ingen hör det som tas på. Eller `container`, talet för en av pluginens egna som någon har öppen, eller `block`, positionen, med `world`. |

Resultat: [`handle:inventory`](README.md#handles). Inventariet, för det här anropet.

## inventory_read

Alla platser i ett inventarie på en gång.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1527 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_inventory_read(uint64_t ctx, uint64_t inventory, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `inventory` | [`handle:inventory`](README.md#handles) | Inventariet. |

Resultat: `bytes`. En NBT-lista med en föremålsstapel för varje plats, och en tom samling för en som är tom.

## menu_open

Öppnar en meny för en spelare när anropet är klart, om inte en `container_open`-hanterare avbryter det. Klick flyttar föremål i den som i alla andra. Spelare som öppnar samma behållare delar den, och den är borta när den sista stänger den.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1528 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_menu_open(uint64_t ctx, uint64_t player, const uint8_t* menu_ptr, size_t menu_len, const uint8_t* title_ptr, size_t title_len, const uint8_t* over_ptr, size_t over_len, const uint8_t* items_ptr, size_t items_len, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `menu` | `str` | Menytypens ID, eller tomt för att gå efter blocket eller entiteten. |
| `title` | `bytes` | Titeln som en NBT-textkomponent, eller tomt för menyns egen. |
| `over` | `bytes` | Vad den visar, som för `inventory_find`: `player`, `ender_chest`, `entity`, `block` eller `container`, med ett tal som pluginen väljer för en ny. Tomt för en meny som fungerar av sig själv, som ett städs. `station`, en position i spelarens värld, är samma sak vid det blocket, och den stängs långt därifrån om inte `stay` är 1. Med `keep` satt till 1 förblir det som ligger i menyns egna platser pluginens, och spelaren får det inte tillbaka när den stängs. `id`, från 1 till 100, är behållar-ID:t den får i stället för nästa. `offers`, en lista som `menu_set_offers` tar, är menyn hos en köpman som säljer dem. |
| `items` | `bytes` | Det en ny behållare eller en meny som fungerar av sig själv börjar med, så som `inventory_read` ger det, eller tomt för ingenting. |

Resultat: `i64`. Menyns tal, som `menu_info` har när den är öppen.

## menu_close

Stänger menyn en spelare har öppen när anropet är klart. Är ingen öppen stängs spelarens eget inventarie, om det är på skärmen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1529 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_menu_close(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |

Returnerar 0 vid framgång.

## menu_set_title

Ändrar titeln på menyn en spelare har öppen, som skickas till spelaren igen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1530 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_menu_set_title(uint64_t ctx, uint64_t player, const uint8_t* title_ptr, size_t title_len);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `title` | `bytes` | Titeln, som en NBT-textkomponent. |

Returnerar 0 vid framgång.

## menu_refresh

Skickar en spelare allt i inventariet och menyn de har öppen igen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1531 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_menu_refresh(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |

Returnerar 0 vid framgång.

## menu_property

Ett av talen en meny visar utöver föremålen, till exempel hur långt pilen i en ugn har kommit.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1532 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_menu_property(uint64_t ctx, uint64_t player, int32_t property, int32_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `property` | `i32` | Platsen, som i protokollet. Ett städ har tre till: 1 är hur många föremål reparationen tar, 2 den lägsta kostnaden som är för hög, och 3 om förtrollningar får gå över sin högsta nivå. |

Resultat: `i32`. Talet, 0 om menyn inte har något där.

## menu_set_property

Ändrar ett av de talen. I en meny som behåller det, som kostnaden i ett städ, sidan på en läspulpet, effekterna i en fyr eller platserna i en tillverkare, gäller det. I andra ser bara spelaren det, tills servern nästa gång skickar sitt eget.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1533 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_menu_set_property(uint64_t ctx, uint64_t player, int32_t property, int32_t value);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `property` | `i32` | Platsen, som `menu_property` har den. |
| `value` | `i32` | Talet. |

Returnerar 0 vid framgång.

## container_revision

Säger om en av pluginens behållare har ändrats, utan att läsa den. `not_found` om ingen har den öppen.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1537 | 1.900 | server | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_container_revision(uint64_t ctx, int64_t container, int64_t* out);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `container` | `i64` | Behållarens tal. |

Resultat: `i64`. Ett tal som växer med varje ändring.

## item_upgrade

En föremålsstapel som en äldre version av Minecraft sparade, så som den här sparar den. `bad_argument` för en som inte kan läsas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1538 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_item_upgrade(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, int32_t version, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `item` | `bytes` | Föremålsstapeln som NBT, i den form den versionen hade. |
| `version` | `i32` | Den versionens dataversion, till exempel 3700 för 1.20.4. |

Resultat: `bytes`. Föremålsstapeln som NBT.

## menu_set_offers

Ändrar vad en köpmans meny säljer, där pluginen öppnade den med `offers`. `unsupported` för alla andra.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1548 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_menu_set_offers(uint64_t ctx, uint64_t player, const uint8_t* offers_ptr, size_t offers_len, uint32_t show);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |
| `offers` | `bytes` | En NBT-lista med erbjudanden, vart och ett som en bybos sparas. |
| `show` | `bool` | Om spelaren ser dem nu. Betalningen kontrolleras mot dem i vilket fall. |

Returnerar 0 vid framgång.

## item_to_packet

En föremålsstapel så som ett paket till en klient har den, för ett paket som en plugin skriver: hur många, och om det inte är 0 föremålets nummer och vad det har utöver det. `bad_argument` för en som inte kan läsas.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1620 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_item_to_packet(uint64_t ctx, const uint8_t* item_ptr, size_t item_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `item` | `bytes` | Föremålsstapeln som NBT, eller inga byte för ingen. |

Resultat: `bytes`. Dess byte i paketet.

## item_from_packet

Föremålsstapeln som ett paket till en klient har på en plats. `bad_argument` där det inte finns någon.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1621 | 1.900 | region, global, worldgen, net, storage, server, live | ingen | `core` | versionstålig |

```c
int32_t calcite_v1_item_from_packet(uint64_t ctx, const uint8_t* data_ptr, size_t data_len, uint8_t* out_ptr, size_t out_cap);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `data` | `bytes` | Paketets byte från föremålsstapeln och framåt. Det kan komma mer efter den. |

Resultat: `bytes`. En NBT-compound: `item`, föremålsstapeln som NBT, utelämnad för ingen, och `size`, hur många av byten den tog.

## menu_leave

Stänger menyn en spelare har öppen när anropet är klart, utan att säga till klienten. Den fortsätter visa menyn tills en annan öppnas i stället, så muspekaren stannar där den är, eller tills `menu_close`.

| Id | Sedan | Omfång | Behörighet | Funktion | API |
| --- | --- | --- | --- | --- | --- |
| 1622 | 1.900 | server | `world_write` | `core` | versionstålig |

```c
int32_t calcite_v1_menu_leave(uint64_t ctx, uint64_t player);
```

| Parameter | Typ | Beskrivning |
| --- | --- | --- |
| `player` | [`handle:player`](README.md#handles) | Spelaren. |

Returnerar 0 vid framgång.
