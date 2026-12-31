---
title: Installera pluginer
description: Hitta, installera, uppdatera, ta bort och återställ pluginer med /plugin.
---

# Installera pluginer

`/plugin` installerar pluginer från [pluginbutiken](https://calcitemc.com/plugins) och håller dem uppdaterade. Bara serverägare (behörighetsnivå 4) och konsolen kan använda det. Om `/plugin list` är ett okänt kommando på din server kör du `/update` först.

## Kommandon {#commands}

| Kommando | Vad det gör |
| --- | --- |
| `/plugin list` eller `/plugin` | Listar de installerade pluginerna: deras versioner, vilka som har en uppdatering, vilka som inte längre finns i butiken och vad som väntar på en omstart |
| `/plugin browse [<page>]` | Listar pluginerna i butiken |
| `/plugin search <words>` | Söker i butiken. Skriv `--page 2` sist för nästa sida |
| `/plugin info <id>` | Visar en plugins utvecklare och versioner, vad den fungerar med, vad den behöver och vad den ber om |
| `/plugin install <id>[@<version>]` | Installerar en plugin i den nyaste versionen för din server, om du inte anger en annan |
| `/plugin update check` | Listar de uppdateringar som finns |
| `/plugin update <id>`, `/plugin update all` | Uppdaterar en plugin eller alla |
| `/plugin remove <id> [--data]` | Tar bort en plugin. Dess data blir kvar om du inte skriver `--data` |
| `/plugin rollback` | Berättar vad som händer om du ångrar den senaste ändringen. `/plugin rollback confirm` gör det |
| `/plugin reload <id>`, `/plugin reload all` | Läser in en plugins fil igen medan servern körs ([Läsa in på nytt](../plugins/reloading.md)) |

I chatten visar namnet på en plugin mer om den, och rubriken på det svaret öppnar dess sida i butiken. Knappen till höger tar nästa steg. En knapp som ändrar servern lägger bara kommandot i chattfältet, så inget händer förrän du skickar det.

Via RCON hamnar svaren i serverns logg. RCON kan bara installera, uppdatera, ta bort eller återställa pluginer med `restart-into-from-rcon=true`.

## Vad som kräver en omstart {#what-needs-a-restart}

| Ändring | När den börjar gälla |
| --- | --- |
| Installera | Vid nästa omstart |
| Uppdatera | Direkt om pluginen kan läsas in på nytt. Annars körs den gamla versionen till nästa omstart, och servern säger varför |
| Ta bort | Vid nästa omstart. Pluginen körs till dess |
| Återställa | Direkt. Servern startar om och kopplar bort alla |

Bara en återställning startar om servern av sig själv. Annars använder du `/restart` när det passar. På Linux och macOS är spelarna anslutna hela tiden.

## Innan du installerar {#before-you-install}

- **Andra pluginer den behöver** installeras tillsammans med den, i versioner som fungerar ihop, och nämns först. Om det inte finns versioner som passar både din server och varandra installeras ingenting.
- **Vad den ber om** får du veta innan filen läggs in. Vid en uppdatering nämns bara det som versionen du har inte bad om.
- **En version som behöver en nyare Calcite** installeras inte. Servern säger till och använder den nyaste versionen som din Calcite stöder, om det finns en. Använd `/update` för att få en nyare Calcite.
- **Med `require-trusted-plugins=true`** säger servern till om pluginen inte läses in förrän du lägger till den i `trusted-plugins`, eller vilka behörigheter du måste ge den. Se [Pluginer](configuration.md#plugins).

Allt kommer från den officiella butiken. Servern kontrollerar butikens signatur och filens SHA-256 innan den lägger in en plugin, och det går inte att hoppa över. Om du har angett en egen [pluginkatalog](configuration.md#the-plugin-directory) installerar `/plugin` inte från den. Använd `/update --plugins` i stället.

Om nedladdningen tar tid visar konsolen var tionde sekund hur långt den har kommit, och spelaren som körde kommandot ser det ovanför snabbfältet. Om du använder `/restart` under tiden säger servern att den väntar på pluginen och startar om när ändringen är klar.

## Ta bort en plugin {#removing-a-plugin}

En plugin som en annan behöver kan inte tas bort förrän den andra är borttagen.

`/plugin remove <id>` behåller pluginens inställningar i `plugins/<id>/` och dess data i `plugins-data/<id>/`, så att de finns kvar om du installerar den igen. Med `--data` raderas de också. En plugin som körs skulle skriva sina data igen, så kör kommandot en gång till med `--data` efter omstarten. Vissa pluginer, som de som gjorts av Java-pluginer, har även en annan mapp i `plugins/`. Konsolen säger vilken när de får den. `--data` raderar den också, om ingen annan plugin använder den. Heter den något annat än pluginens id, oavsett stora och små bokstäver, blir den även kvar om den hade filer sedan tidigare.

`/plugin` tar bort `.calcite`-filer. Är pluginen en mapp, en länk eller ett löst bibliotek får du ta bort den själv.

## Säkerhetskopior och återställning {#backups-and-rollback}

Före varje installation, uppdatering och borttagning kopierar servern `plugins/` och `plugins-data/` till en ny mapp i `backups/` och säger var den är. Om det misslyckas ändras ingenting.

`/plugin rollback confirm` lägger tillbaka båda mapparna som de var före den senaste ändringen, så data som pluginerna har sparat sedan dess går också tillbaka. Det som låg där sparas i `backups/plugins-replaced-<time>/`. Bara den senaste ändringen kan ångras så här. `/update rollback` gör samma sak om det senaste du gjorde var att ändra pluginer, och låter Calcites version vara. Om du bara har uppdaterat Calcite sedan dess lägger den tillbaka Calcite och låter pluginerna vara.

Om en plugin inte läses in efter en omstart startar servern utan den, och loggen säger varför. Använd `/plugin rollback` för att få tillbaka den gamla versionen.

Om en plugin genererar en del av din värld startar servern inte utan den, eller med en version som inte fortsätter från den gamla. Loggen säger hur du går vidare. Se [Världsgenerering](../plugins/worldgen.md).

Servern raderar inte gamla säkerhetskopior.

## Uppdatera Calcite och pluginer tillsammans {#updating-calcite-and-plugins-together}

`/update --plugins` uppdaterar Calcite och alla pluginer. Finns det en ny version av Calcite startar servern om med den. Är det bara pluginer som har uppdateringar fungerar det som `/plugin update all` och startar inte om servern. Automatiska uppdateringar rör aldrig pluginer.
