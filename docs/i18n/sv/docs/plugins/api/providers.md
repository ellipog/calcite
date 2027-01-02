---
title: Leverantörer
description: Alla spelsystem en plugin kan ersätta, som världsgenerering, strid och loot, med anropen som vart och ett får.
---

# Leverantörer

Genererad av tools/gen_plugin_abi.calx från plugins/api/v1/calcite_v1.toml. Redigera inte.

En plugin gör anspråk på en leverantör med `provider_claim`, för ett mål eller allt, för att omsluta eller ersätta den. Värden anropar dess `calcite_v1_on_call` med `CallKind.provider` och anspråkets handtag; indata börjar med åtgärdens id som en little-endian `u32`, och pluginen sätter utdata med `invocation_output`. En omslutning anropar `provider_call_next`; en ersättning kan anropa `provider_call_vanilla`. När två pluginer ersätter en exklusiv leverantörs mål vinner den högre prioriteten, `plugins/overrides.toml` kan säga något annat, och konflikten loggas och meddelas operatörerna i chatten.

## worldgen

Chunkgenerering för en dimension, hel eller per steg, på chunkarbetartrådar. En ersättning av ett steg lämnar resten åt vanilla.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 0 | 1.0 | worldgen | `worldgen` | ja |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `stage` | 0 | Kör ett `WorldgenStage` för en chunk. | Åtgärdens id. Läs chunken med `worldgen_stage` och dess sektioner med `worldgen_section_read`. | För `structure_starts`, returnera en NBT-lista med start-compounds i sparat format med `invocation_output`. Ogiltiga starter avvisar hela resultatet. För `complete`, returnera 16 biom-ID:n (u32 little-endian, X varierar före Z) för utelämnade luftsektioner. Skrivna sektioner har 64 egna ID:n (X, sedan Z, sist Y), ett per kub på 4 × 4 × 4 block. Andra steg returnerar ingenting: skriv sektioner, höjdkartor, entiteter och blockentiteter med världsgenereringens funktioner. |
| `spawn_position` | 1 | Väljer världens spawnposition. | Åtgärdens id, sedan världens handtag som en little-endian `u64`. | En `BlockPos`. |
| `locate_structure` | 2 | Hittar närmaste struktur för `/locate`. | Åtgärdens id, sedan ett NBT-objekt: `structure`, det id eller den `#`-tagg som efterfrågades, `structures`, en lista med de id:n den står för, och `from` som en int-array med X, Y och Z. | En `BlockPos`, eller ingenting om det inte finns någon inom räckvidd. |
| `init` | 3 | Välj det med `provider_claim_ops`. Körs vid första användningen av anspråket i en genereringsarbetares kopia. För anspråk som valt det lägger stegets indata till cachebytes efter åtgärdens id. | Åtgärdens id, sedan rå seed som en `i64`, minsta Y och höjd som `i32`, allt little-endian, sedan världens id i UTF-8. | Upp till 64 KiB oföränderliga cachebytes via `invocation_output`. |
| `shutdown` | 4 | Välj det tillsammans med `init`. Körs när en framgångsrikt initierad genereringsarbetares kopia pensioneras, om inte leverantören har inaktiverats. | Åtgärdens id följt av cachebytes. | Ingenting. |
| `locate_biome` | 5 | Hittar det närmaste av biomen för `/locate biome`. | Åtgärdens id, sedan ett NBT-objekt: `biomes` som en lista med id:n och `from` som en int-array med X, Y och Z. | En `BlockPos`, eller inget om det inte finns någon inom räckhåll. |
| `base_height` | 6 | Ger höjden på generatorns terräng i vilken kolumn som helst, som vanilla anpassar sina strukturer till. Körs på arbetstrådar för chunkar och får bara bero på seeden, inställningarna och positionen. | Åtgärdens id, sedan världens handtag som `u64`, blockets X och Z som `i32` och `Heightmap` som `u32`, allt i little-endian, och sist cachens byte för ett anspråk med `init`. | Y ovanför det högsta blocket som räknas, som `i32` i little-endian. |

## chunk_storage

Det äldre ABI:t för hela chunkar. Det kan inte öppna en låst värld. Använd `storage_claim` för att erbjuda ett förhandlat format.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 1 | 1.0 | worldgen | `dynamic_worlds` | ja |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `load` | 0 | Läser in en chunk. | Åtgärdens id, sedan chunkens X och Z som little-endian `i32`. | Chunkens NBT som Anvil sparar den, eller ingenting om den inte finns. |
| `save` | 1 | Sparar en chunk. | Åtgärdens id, chunkens X och Z som little-endian `i32`, sedan dess NBT. | Ingenting. |
| `flush` | 2 | Gör varje sparning hittills beständig, innan världens sparning rapporteras som klar. | Åtgärdens id. | Ingenting. |

## mob_ai

En mobbtyps AI, i två faser så att trånga regioner kan köra den första parallellt (CAL-1561). Att ersätta en mobbtyp kör `sense` och `act` i stället för dess mål eller Brain-tick; vanilla hanterar fortfarande rörelse och fordon. Ett `wrap`-anspråk körs runt typens AI, och varje lager skickar sin åtgärd vidare med `provider_call_next` eller `provider_call_vanilla`, som avsnittet om omslutningar i leverantörsguiden beskriver. `*`, icke-mobbar och mobbar utan en schemaläggare som stöds returnerar `unsupported`. Brain-mobbar använder `brain_sensor_edit` och `brain_behavior_edit` för att redigera inbyggda scheman utan att göra anspråk på typen. `[mob_ai]` i `plugins/overrides.toml` väljer bland pluginer som gör anspråk på en typ. `goal` kör målen som pluginer lägger till en typs egna med `goal_add`, utan något anspråk.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 2 | 1.0 | region | `providers` | ja |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `sense` | 0 | Läser världen utan att ändra den, innan någon entitet rör sig den här ticken, för varje mobb i regionen som det finns anspråk på, i tickordning. Kan köras på flera trådar samtidigt. `block_get`, `blocks_read` och `world_top_y` läser blocken som de är innan någon entitet rör sig. Funktioner som ändrar något returnerar `wrong_phase`; `random_u64` och `random_bytes` drar från en ström som seedas från världens seed, pluginen, mobben, speltiden och åtgärden, skild från varje vanilla-slump. | Åtgärdens id, sedan mobbens `EntitySnapshot`. | Upp till 4 KiB tillstånd, som värden behåller och lämnar till `act` den här ticken. |
| `act` | 1 | Ger mobben dess order i början av dess egen tur, i entitetsordning på ticktråden. `block_get`, `blocks_read` och `world_top_y` läser blocken som de är då, med det som turerna före den ändrade. Ordrarna gäller bara om anropet lyckas, och bara den sista av varje sort räknas: den sista `mob_navigate` eller `mob_stop`, den sista `mob_look_at`, `entity_set_velocity`, `mob_set_target`, `mob_attack`, `entity_damage` och `entity_heal`, och för varje effekt den sista `entity_add_effect` eller `entity_remove_effect`. Skada, läkning och effekter gäller när anropet returnerar, i ordningen för de sista anropen, och de andra ordrarna där dess mål skulle köras; när skadan dödar mobben gäller ingen av resten. När ingen plugin längre gör anspråk på typen, eller en annan plugin tar över den, släpper dess mobbar målet som pluginen gav dem; effekter den gav finns kvar, som `/effect give` lämnar dem. Funktioner som ändrar spelare eller skickar payloads returnerar `wrong_phase`. En mobb vars `sense` misslyckades, hoppades över eller gav mer än 4 KiB, eller som dog efteråt, får ingen `act` och inga order den här ticken. | Åtgärdens id, mobbens `EntitySnapshot` som den är nu, sedan tillståndet som `sense` gav. | Ingenting. Styr mobben med `mob_navigate`, `mob_stop`, `mob_look_at` och `entity_set_velocity`, slåss med `mob_set_target` och `mob_attack`, och ändra den med `entity_damage`, `entity_heal`, `entity_add_effect` och `entity_remove_effect`. |
| `goal` | 2 | Kör ett mål som `goal_add` lade till, för en mobb, som dess målväljare frågar efter det, på ticktråden mitt i mobbens tur. Målet är målets handtag. `can_use` och `can_continue` bara läser, som `sense` gör: funktioner som ändrar något returnerar `wrong_phase`. `start`, `stop` och `tick` styr mobben med `mob_navigate`, `mob_stop`, `mob_look_at`, `entity_set_velocity`, `mob_set_target` och `mob_attack`, som gäller när anropet returnerar, bara den sista av varje sort; `entity_damage`, `entity_heal`, `entity_add_effect` och `entity_remove_effect` returnerar `wrong_phase`. `block_get`, `blocks_read` och `world_top_y` läser blocken som de är då, och `entities_in_box` och andra mobbars handtag ser mobbarna som de var innan någon entitet rörde sig den här ticken. Ett anrop som kraschar, får slut på tid eller returnerar ett fel svarar nej i `can_use` och `can_continue` och gör ingenting i de andra faserna; en `stop` som inte körs släpper mobbens väg och mål där målet håller de kontrollerna. En inaktiverad plugins mål tillfrågas inte om något och svarar nej tills de tas bort vid nästa tick. En typ vars AI en plugins `mob_ai` ersätter kör inga mål, pluginmål inräknade. Funktioner som ändrar spelare eller skickar payloads returnerar `wrong_phase`. | Åtgärdens id, `GoalPhase` som en little-endian `u32`, sedan mobbens `EntitySnapshot` som den är nu. | I `can_use` och `can_continue`, en byte: 1 för ja, vad som helst annat för nej. Ingenting i de andra faserna. |

## pathfinding

Vägsökningar och nodkostnader för mobbar.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 3 | 1.0 | region | `providers` | nej |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `find_path` | 0 | Ersätter en sökning med ett eller flera mål. Att delegera till vanilla returnerar en markör, inte en väg som pluginer kan granska eller ändra. När kedjan returnerar kör servern en vanilla-sökning utan kostnad för markören, en krasch eller ett ogiltigt svar. En giltig ersättning hoppar över sökningen. | Åtgärdens id, mobbens handtag som en little-endian `u64`, sedan ett eller flera på varandra följande `BlockPos`-mål utan antal. | Ordnade `BlockPos`-poster, ett tomt svar för ingen väg, eller en enda nollbyte för att delegera till vanilla. |
| `node_cost` | 1 | Ersätter vanillas straff för en kandidatnod i en sökning med ett mål för en mobb med anspråk, bara om `find_path` inte fångar upp sökningen. | Åtgärdens id, mobbens handtag som en little-endian `u64`, sedan en `BlockPos`. | En ändlig little-endian `f32`-kostnad, eller ett negativt värde för att blockera noden. |

## spawning

Naturliga och särskilda spawners: vad som spawnar var och när.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 4 | 1.0 | region | `providers` | nej |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `natural` | 0 | Väljer en chunks naturliga spawns för en tick. `regional` är 1 när `count` och `limit` gäller chunkens egen region: kategorin har en regiongräns från `caps` och nivån har flera regioner. Annars är den 0, och de gäller hela nivån. | Åtgärdens id i little-endian, sedan ett namnlöst binärt NBT-compound: `world` (long), `chunk` (X/Z-int-array), `category` (sträng med namnrymd) och `caps` (int `count` och `limit`, byte `regional` och `local_eligible`). | Byte `0` för vanilla, eller en namnlös binär NBT-lista med upp till 16 compounds med `type` (sträng), `pos` (XYZ-lista med double) och `nbt` (compound). En tom lista undertrycker försöket. |
| `special` | 1 | Kör en särskild spawner. | Åtgärdens id i little-endian, sedan ett namnlöst binärt NBT-compound: `world` (long), `spawner` (sträng med namnrymd) och valfri `origin` (XYZ-lista med double). | Byte `0` för vanilla, eller en namnlös binär NBT-lista med upp till 16 compounds med `type` (sträng), `pos` (XYZ-lista med double) och `nbt` (compound). En tom lista undertrycker försöket. |
| `spawner_block` | 2 | Körs en gång per förfallen cykel för ett `minecraft:spawner`-block, inte en gruvvagn. En ersättning gäller bara den här cykeln. Servern behåller fördröjningar, gränser i närheten och effekter; att hoppa över räknas som misslyckade försök. | Åtgärdens id i little-endian, sedan ett namnlöst binärt NBT-compound: `world` (long), `pos` (XYZ-int-array) och `spawn_data` (compound). | Byte `0` för vanilla, byte `1` för att hoppa över, eller ett namnlöst binärt NBT-compound med SpawnData (högst 16384 byte). |
| `trial_spawner` | 3 | Körs en gång per förfallet försök för ett `minecraft:trial_spawner`-block. En ersättning gäller bara det här försöket. Servern behåller effekter, fördröjningar och spårning av UUID; att hoppa över räknas som ett misslyckat försök. | Åtgärdens id i little-endian, sedan ett namnlöst binärt NBT-compound: `world` (long), `pos` (XYZ-int-array), `spawn_data` (compound) och `ominous` (byte). | Byte `0` för vanilla, byte `1` för att hoppa över, eller ett namnlöst binärt NBT-compound med SpawnData (högst 16384 byte). |
| `caps` | 4 | Sätter en kategoris naturliga mobbtak en gång per nivåtick innan chunkar filtreras, när det finns anspråk på kategorin. `regional` är 1 medan nivån har flera regioner. Bara då gäller en regiongräns, för kategorins mobbar i varje region för sig. Spelare långt ifrån varandra är i var sin region, och ett område som fortsätter att ticka långt från alla spelare, till exempel ett som `/forceload` håller laddat, är också en egen region. Välj den här åtgärden uttryckligen med `provider_claim_ops`. | Åtgärdens id i little-endian, sedan ett namnlöst binärt NBT-compound: `world` (long), `category` (sträng med namnrymd), `count`, `global`, `region` och `local` (int) och `regional` (byte). | Byte `0` för vanilla, eller ett namnlöst binärt NBT-compound med valfria int-gränser `global`, `region` och `local` i 0..1024. Utelämnade gränser förblir vanilla. |
| `raid_wave` | 5 | Gör anspråk på `minecraft:raid`. Anropas en gång efter att en våg har valt sitt spawnblock, innan vanilla slumpar sammansättningen. Delegering returnerar vanilla-markören; krascher och ogiltiga svar faller tillbaka på vanilla. Att hoppa över räknar en våg och behåller den vanliga nedräkningen. En ersättning valideras i sin helhet mot vågens gränser per typ, inklusive ryttarna som servern lägger till och sätter upp. Servern behåller rädens tillstånd, kaptener och vågornas bokföring. | Åtgärdens id i little-endian, sedan ett namnlöst binärt NBT-compound: `world` (long), `raid`, `wave` (räknat från ett), `difficulty` och `omen` (int), `bonus` (byte), `pos` (XYZ-int-array) och `limits` (int-array i ordningen vindicator, evoker, pillager, häxa, ravager, ryttare inräknade). | Byte `0` för vanilla, byte `1` för att hoppa över, eller byte `2` följt av en eller flera poster på nio byte: ett typindex för en plundrare i gränsernas ordning, sedan little-endian f32-förskjutningar för X och Z i [0, 1) relativt spawnblocket. Y stannar på vanillas spawnhöjd. |
| `spawner_minecart` | 6 | Gör ett separat anspråk på `minecraft:spawner_minecart`. Anropas en gång före försöken i varje aktuell cykel. Om cykeln hoppas över är vagnen fortfarande redo. En ersättning gäller bara för den cykeln. | Åtgärdens id i little-endian följt av ett namnlöst binärt NBT-compound med `world` och `cart` (handtag av typen long), `pos` (blockets XYZ som int-array) och `spawn_data` (compound). | Byte `0` för vanilla, byte `1` för att hoppa över, eller ett namnlöst binärt NBT-compound med SpawnData (högst 16384 byte). |

## combat

Formler för skada, rustning, förtrollningar, knuff, svep, sköld och osårbarhet. Ett anspråks mål är typen för åtgärdens subjekt, `minecraft:player` inräknad, eller `*` för varje typ; ett typanspråk ersätter samma plugins `*`-anspråk för den typen. Varje åtgärd kör subjektets kedja: omslutningarna på dess typ och på `*`, högsta prioritet först, sedan den först laddade; sedan ersättningen, bland anspråken på själva typen som täcker åtgärden eller annars bland `*`-anspråken, som `[combat]` i `plugins/overrides.toml` väljer bland pluginer, en typs låsning bland `*`-anspråken där ingen plugin gör anspråk på själva typen; sedan vanilla. Ett lager skickar åtgärden vidare en gång, med `provider_call_next` eller `provider_call_vanilla` men inte båda. `provider_claim_ops` begränsar ett anspråk till vissa åtgärder. Åtgärder körs på ticktråden mitt i träffen, så de bara läser: funktioner som ändrar något returnerar `wrong_phase`, och `service_call` och `event_fire` returnerar `denied`. Entitetsläsningar ser subjektets nivås entiteter och de inloggade spelarna som de var när ticken började, före dess paket, eller för en träff i en uppgift mellan tickar, som ett RCON-kommandos, när uppgiften började, eller för en som pluginers ändringar mellan tickar utanför en uppgift orsakar, när de ändringarna tillämpas; inte aktuella värden: en anfallare eller direkt entitet som flyttade tidigare i ticken läses där den var då, och en som inte är en mobb eller en spelare, som en projektil, hittas inte; en anfallare som återuppstod, bytte dimension eller anslöt sedan dess namnges i `DamageSource` med handtaget de har nu, som `entity_snapshot` inte känner till ännu och svarar `stale_handle` för; och efter en omladdning i ticken läses entiteter som de var när omladdningen slutade. Blockläsningar är aktuella vid träffen, som målåtgärder läser dem. Subjektets egen `EntitySnapshot` och fälten i `DamageSource` är träffens aktuella indata. `random_u64` och `random_bytes` drar från en ström som seedas från världens seed, pluginen, åtgärden, subjektet, speltiden och hur många `combat`-anrop som kom före det vid den speltiden, skild från varje vanilla-slump. Vanillas egna indata kommer redan slumpade, så en kedja som skickar vidare varje åtgärd oförändrad ger vanillas svar för varje träff. Ett anrop som kraschar, får slut på tid, returnerar ett fel eller svarar utanför intervallet får vanillas svar för den träffen, liksom åtgärden där dess första plugin inaktiverades under ticken; där ett senare lager misslyckas får lagret som gav det åtgärden inget svar utan en status: `service_failed` där det kraschade, svarade utanför intervallet eller överskred sin egen tid, `budget_exceeded` där det överlämnande lagrets tid tog slut, `stale_handle` där dess plugin inaktiverades under ticken, eller annars felet det returnerade. En mobb vars typ ett anspråk täcker för `damage`, `invulnerability` eller `knockback` tickar på ticktråden, aldrig på en arbetare, så ett `*`-anspråk på dessa håller varje mobb där utom de av typerna som dess plugin gör anspråk på separat för ingen av dem. Att flytta mobbar dit kan ordna deras effekter, som id:n och seeds för drops, annorlunda mot mobbar i andra regioner, så paket kan skilja sig från en körning utan plugin; de är desamma på en arbetare eller många och vid en uppspelning.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 5 | 1.0 | region | `providers` | nej |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `damage` | 0 | Räknar ut vad rustning, Motstånd, förtrollningar och en häxas motstånd lämnar av en träff, efter rustningens slitage. Absorption, hälsa, stridsspåraren och statistik följer svaret som vanillas. | Åtgärdens id som en little-endian `u32`, offrets `EntitySnapshot`, `DamageSource`, sedan en `DamageIn`. | Skadan som återstår för absorption och hälsa, som en little-endian `f32`, minst 0. Vanillas tillämpar minskningarna som `DamageIn` namnger i sin ordning: rustning, Motstånd, skydd, sedan en häxas. |
| `attack_strength` | 1 | Åsidosätter anfallarens förberedda grundskada innan offret för en närstridsattack skadas. Förtrollningarnas separata bidrag förblir vanillas. För spelare åsidosätter den också besluten om svep och kritiska träffar, och svepskadan använder den ersatta grunden. För mobbar är båda flaggorna noll i indata och ignoreras i svaret. | Åtgärdens id som en little-endian `u32`, sedan ett namnlöst NBT-compound: `attacker` (Long-entitetshandtag), `weapon` (föremålsstackens compound, tom om obeväpnad) och `vanilla` (det förberedda svaret som ett compound). Spelarattacker anger också `sprint_knockback` (Byte, 0 eller 1), ett fält som bara gäller indata. | Ett namnlöst NBT-compound på högst 128 byte: `damage` (ändlig, icke-negativ Float), `sweep` och `critical` (Byte, 0 eller 1). |
| `invulnerability` | 2 | Avgör vad en träff gör mot offrets skadenedkylning, före `damage`. `excess` sätter `last_hurt` till träffens skada; `full` sätter den också. Spawnskydd och annan osårbarhet som inte är skadenedkylningen förblir vanillas och kommer först. | Åtgärdens id som en little-endian `u32`, offrets `EntitySnapshot`, `DamageSource`, sedan en `CooldownIn`. | En `CooldownOut`. Vanillas, där skadetypen inte går förbi nedkylningen och mer än 10 tickar av den återstår, är `ignore` för skada som inte är större än `last_hurt` och annars `excess`; annars `full` med 20 tickar. Ett okänt utfall, `full` med en nedkylning utanför 0 till 1200 tickar, eller `excess` för skada som inte är större än `last_hurt` är utanför intervallet. |
| `knockback` | 3 | Räknar ut hur en träff eller en explosion knuffar ett levande offer, varhelst vanilla knuffar det, även där dess motstånd inte lämnar något. En spelare, eller en mobb som en spelare styr, som en explosion knuffar får skickat hur mycket svaret ändrar dess hastighet, eftersom deras klient förflyttar dem; en spelare som en träff knuffar får svaret skickat där träffens skada skickar dem deras rörelse, som vanillas knuff gör. Anfallarens egen inbromsning efter sin attack förblir vanillas, liksom rustningsställ, en träffs knuff av en sittande enderdrake, som inte tar någon, eller av en svavelkub som håller ett block, som följer dit den siktades, fast en explosion knuffar båda och frågar, som en pil gör med svavelkuben, en creaking som inte kan röra sig, som ingenting knuffar, spelare som en explosion inte knuffar (som rider, är åskådare eller flyger i kreativt läge), och knuffar som inte är knockback, som en stridsklubbas krossknuff av de runt omkring. | Åtgärdens id som en little-endian `u32`, offrets `EntitySnapshot`, vars hastighet och flagga för på marken är från före knuffen, `DamageSource`, sedan en `KnockbackIn`. | Offrets nya hastighet, som en `Vec3`, varje komponent ändlig och högst 10 åt något håll. Vanillas, med `p` som `strength` gånger ett minus `resistance`: för `hurt`, `attack`, `sweep` och `shield`, hastigheten som den var där `p` inte är över 0, annars hälften av den i sidled minus riktningen gjord en enhet lång gånger `p`, och på marken, hälften av den uppåt plus `p`, högst 0,4; för `projectile`, med `p` minst 0, hastigheten plus riktningen gjord en enhet lång gånger `p` och 0,1 uppåt, där den är något i sidled; för `explosion`, hastigheten plus riktningen gånger `p`, där den är ändlig. |
| `shield` | 4 | Anropas på spelaroffret efter kontrollerna av användningstid, förbigång och genomträngning för en positiv träff, före sköldens slitage. Slitage, svar från anfallaren, knuffar, nedkylning och ljud körs i vanillas ordning. Inaktiveringstiden gäller bara där vanilla kan inaktivera det blockerande föremålet. | Åtgärdens id som en little-endian `u32`, sedan ett namnlöst NBT-compound: `victim` (Long-entitetshandtag), `damage` (Float), `angle` (Double i radianer), `reductions` (lista med compounds för skademinskning, horisontella vinklar inräknade), `blocked` (Float, vanillas blockerade skada) och `disable_seconds` (Float, vapnets inaktiveringstid i vanilla). | Två little-endian ändliga `f32`-värden: blockerad skada från 0 till den inkommande skadan, och inaktiveringssekunder från 0 till 60. Den ursprungliga inaktiveringstiden från vanilla kan också passera oförändrad. |
| `sweep` | 5 | Körs i vanillas svepordning för varje berättigat sekundärt mål, på den anfallande spelarens kedja. Kan utelämna ett mål men inte lägga till eller ändra ordning på mål. Rustningsställ använder bara träffbeslutet. Regler för lag, räckvidd, förtrollningar, nedkylning och PvP förblir hos värden. | Little-endian: åtgärdens id (`u32`), anfallarens och kandidatens entitetshandtag (två `u64`) och kandidatens svepskada i vanilla före förtrollningar och skalning efter attackstyrka (`f32`). | Little-endian: en `u32` (0 för att utelämna kandidaten, 1 för att träffa den) och dess ändliga, icke-negativa grundsvepskada som en `f32`. Vanilla behåller kandidaten och returnerar dess inkommande skada. |

## physics

Förflyttning för serverstyrda mobbar med anspråk. Gravitation, luftmotstånd, knuffar från vätska och projektilers flykt är inte separata krokar här.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 6 | 1.0 | region | `providers` | nej |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `move` | 0 | Körs före kollision under en mobbs egen förflyttning när det finns anspråk på den. Vanilla returnerar den önskade rörelsen. Värden behåller kollision och fallets effekter. | Åtgärdens id, sedan entitetens `EntitySnapshot` och den önskade rörelsen som en `Vec3`. | Förflyttningen att försöka med som en ändlig `Vec3`, högst 10 block per axel om den inte är oförändrad. |

## block_rules

Blockbeteende, för vanilla- och egna block. Ett anspråks mål är ett blocks id, aldrig `*`; ett eget block kan göras anspråk på innan dess plugin registrerar det, och ett mål som inte är något block när alla pluginers register är inlästa gör inte anspråk på något. Varje åtgärd kör blockets kedja där vanillas egen kod för den skulle köras: dess omslutningar, högsta prioritet först, sedan den först laddade; sedan ersättningen, som `[block_rules]` i `plugins/overrides.toml` väljer bland pluginer; sedan vanilla. Anspråken som en tick kör är de från pluginerna som är aktiverade när den startar, eller för en uppgift mellan tickar, när uppgiften startar. Den här servern kör alla tre åtgärderna. Vanillas svar kör ingenting i anropet, och blockets egen kod körs när kedjan returnerar, så en kedja som skickar vidare varje åtgärd ändrar ingenting. Ett anrop som kraschar, får slut på tid, returnerar ett fel eller svarar utanför intervallet får vanillas svar.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 7 | 1.0 | region | `providers` | nej |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `neighbor_changed` | 0 | Ett blocks granne ändrades: vanillas `neighborChanged`, för varje grannuppdatering. `set` sätter blocket som `setBlock` gör med flaggorna 3. Ett eget blocks mall och sedan dess `neighbor`-återanrop körs bara för `vanilla`; efter `keep` eller `set` körs ingen av dem. | Åtgärdens id som en little-endian `u32`, sedan en `BlockNeighborCall`. | En `BlockRuleAnswer`. Vanillas är `vanilla`. En okänd åtgärd, eller `set` av ett tillstånd som servern inte har, är utanför intervallet. |
| `random_tick` | 1 | Ett tillstånd som redan tickar slumpmässigt fick en slumpmässig tick. Ett anspråk får inte ett tillstånd att ticka. `set` sätter blocket med flaggorna 3. Ett eget blocks mall och dess `random_tick`-återanrop körs bara för `vanilla`. Vätskan får fortfarande sin separata slumpmässiga tick, baserad på tillståndet vid träffen. | Åtgärdens id som en little-endian `u32`, sedan en `BlockTickCall`. | En `BlockRuleAnswer`. Vanillas är `vanilla`. En okänd åtgärd, eller `set` av ett tillstånd som servern inte har, är utanför intervallet. |
| `redstone_power` | 2 | Den svaga eller direkta ström som ett block ger på en sida. Ett anspråk ändrar inte om blocket är en signalkälla eller leder redstone, och körs aldrig under världsgenereringen. | Åtgärdens id som en little-endian `u32`, sedan en `BlockPowerCall`. | En little-endian `i32` från 0 till 15. Vanillas svar läser blockets egen ström utan att gå in i kedjan igen. |

## loot

Slag i loot-tabellen som ett anspråk namnger.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 8 | 1.0 | region | `providers` | nej |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `roll` | 0 | Anropas efter att vanilla har slagit i tabellen. Vid fel använder värden vanillas stackar. | Åtgärdens id, sedan ett namnlöst binärt NBT-compound: `table` (sträng), `seed` och `world` (longs), `luck` (float) och, när slaget har dem, `origin`, `tool`, `state`, `damage_type` och loot-kontextens entiteter med sina vanilla-namn. | En namnlös binär NBT-lista med sparade föremålsstackar. En tom lista släpper ingenting. |

## recipes

Receptmatchning och resultat. Gör anspråk på `minecraft:crafting`, `minecraft:smithing`, `minecraft:smelting`, `minecraft:blasting`, `minecraft:smoking` eller `minecraft:campfire_cooking`.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 9 | 1.0 | region | `providers` | nej |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `match` | 0 | Anropas efter att vanilla har letat efter receptet. Svaret behålls för sin värld tills recepten eller anspråken ändras, men en ugn eller en lägereld frågar igen efter 20 tick. Vid fel använder värden vanillas träff, och ett recept med `calcite:by_claim` passar inte. | Åtgärdens id i little-endian, sedan ett binärt NBT-compound utan namn: `type` (sträng), `world`, id för världen det sker i (sträng), och `inputs`, en lista med en sparad föremålsstack för varje plats, alltid med antalet 1, eller ett tomt compound för en tom plats. Tillverkning har rutnätet utan dess tomma kanter, och `width` och `height` (heltal) och `crafter` (byte, 1 om en crafter frågar). Smide har mallen, basen och tillägget. Tillagning har ett föremål. | Ingenting om inget matchar, annars ett binärt NBT-compound utan namn: `recipe`, id för ett recept av den här typen (sträng), ett valfritt `result`, föremålsstacken det ger, och för tillverkning ett valfritt `remaining`, en lista över det som blir kvar på varje plats, med ett tomt compound för ingenting. Utan `result` gäller det som receptet självt gör av de här föremålen, och utan `remaining` lämnar varje föremål samma sak som i vanilla. |

## trades

Erbjudanden från bybor och vandrande handlare.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 10 | 1.0 | region | `providers` | nej |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `offers` | 0 | Genererar en omgång när handlaren behöver nya erbjudanden. Vid fel använder värden vanilla. | Åtgärdens id, sedan ett namnlöst binärt NBT-compound: strängarna `trader` och `profession` och en int `level`. | En namnlös binär NBT-lista med sparade erbjudanden. En tom lista utelämnar omgången. Den valfria byten `calcite:keep_special_price` med värdet 1 bevarar `specialPrice` när bybon beräknar priset för en kund. Efterfrågan räknas fortfarande. |

## auth

En plugin med `providers` och `auth` kan göra anspråk på den här leverantören i ersättningsläge. Ett tomt mål eller `*` hanterar bara direkta offline-inloggningar. För lokala identiteter, gör anspråk på `local:identity`. Servern måste köras i onlineläge utan Velocity-vidarebefordran, lita på pluginen och namnge den i `local-identity-provider`. Vanliga Java-inloggningar använder fortfarande Mojangs autentisering i onlineläge. Vanliga insläppskontroller gäller.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 11 | 1.0 | net | `providers` | ja |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `login` | 0 | En direkt offline-inloggning eller en begäran om lokal identitet. Den senare kräver ett namn som börjar med en punkt och en anslutning från `127.0.0.1` eller dess IPv4-mappade form. | Åtgärdens id som en little-endian u32, sedan ett namnlöst NBT-compound: `connection` och `token` (long), `name` och `address` (strängar). En lokal begäran lägger till `bridge` (byte 1), `bridge_id` (hello-UUID som sträng) och `peer_port` (TCP-källport, int). | Avgör med `auth_complete` i det här anropet, eller returnera 1 och slutför senare från ett globalt återanrop med hjälp av token. Att returnera utan något av dem nekar inloggningen. För en lokal identitet, kontrollera namnet, begärans id och porten mot en aktiv session en gång. Returnera samma namn och ett stabilt UUID med de höga 64 bitarna satta till noll och ett konto-id på 64 bitar som inte är noll i den låga halvan. |

## permissions

Där behörighetskontroller besvaras, cachade per region för ticken.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 12 | 1.0 | region | `providers` | ja |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `check` | 0 | Besvarar en behörighetskontroll. | Åtgärdens id, spelarens handtag som en little-endian `u64`, sedan noden i UTF-8. | En byte: 1 beviljad, 0 nekad, 2 ingen åsikt så att nodens standard gäller. |

## view

Vad varje spelare får skickat: omskrivningar av block och entiteter per spelare, för virtuella världar och förklädnader per spelare.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 13 | 1.0 | region | `providers` | nej |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `chunk` | 0 | Skriver om en chunk innan en spelare får den skickad. | Åtgärdens id, spelarens handtag som en little-endian `u64`, sedan chunkens X och Z som little-endian `i32`. | Ingenting, eller `ChunkSection`-poster att skicka i stället för de verkliga, efter en little-endian `i32` med lägsta sektionens Y. |
| `entity` | 1 | Avgör hur en spelare ser en entitet. | Åtgärdens id, spelarens handtag, sedan entitetens handtag, som little-endian `u64`. | En byte: 0 visa, 1 dölj; sedan ett valfritt handtag för en entitetstyp att visa den som. |

## fluid_rules

Schemalagd spridning av vatten och lava. Gör anspråk på `minecraft:water` eller `minecraft:lava`. Omslutningar körs efter fallande prioritet och sedan laddningsordning, före den vinnande ersättningen och vanilla. Anrop är skrivskyddade. Krascher och ogiltiga svar använder vanilla.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 14 | 1.0 | region | `providers` | nej |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `scheduled_tick` | 0 | Körs efter kontrollen av den aktiva vätskan och före någon ändring eller slumpdragning. | Åtgärdens id som en little-endian `u32` följt av en `FluidTickCall`. | Ett `FluidTickAnswer`. Vanilla returnerar åtgärden 0 utan att köra ticken inne i anropet. |
| `spread` | 1 | Körs före en vald placering. Att hoppa över den upprepar inte sökningen efter lutning. | Åtgärdens id som en little-endian `u32` följt av en `FluidSpreadCall`. | En little-endian `u32`: 0 placera som vanilla, 1 hoppa över det här målet. |

## feature

En feature-typ från pluginen. Anspråkets mål är typens id, till exempel `create:layered_ore`, aldrig en av vanillas. Datapaketens filer i `worldgen/feature` kan då ha den som `type`, och `/place feature`, placerade features och biomer placerar dem. Körs på tråden som placerar featuren, flera på en gång, och aldrig i pluginens liveinstans.

| ID | Sedan | Omfång | Feature | Exklusiv |
| --- | --- | --- | --- | --- |
| 15 | 1.22 | worldgen | `feature_types` | ja |

| Åtgärd | ID | Gör | Indata | Utdata |
| --- | --- | --- | --- | --- |
| `place` | 0 | Placerar en feature, `Feature.place`. Den läser och skriver världen med `worldgen_height`, `worldgen_blocks_read` och `worldgen_blocks_write`, och slumpar med `worldgen_random_next`. Ett anrop som misslyckas placerar inget mer, och det som redan har lagts ner står kvar. | Åtgärdens id, sedan origos X, Y och Z, världens lägsta Y och dess höjd, alla som little-endian tal på 4 byte, sedan featurens JSON i UTF-8 så som dess paket har den. | En byte, 1 när den placerade något. Ingenting eller 0 när den inte gjorde det. |
