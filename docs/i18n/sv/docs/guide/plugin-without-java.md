---
title: Så gör du en Minecraft-plugin utan Java
description: Fyra sätt att bygga ut en Minecraft-server utan att skriva Java, med datapaket, Skript, Kotlin eller Calcite, och en första plugin med ett kommando och ett meddelande när någon ansluter.
---

# Så gör du en Minecraft-plugin utan Java

| Sätt | Fungerar på | Du skriver |
| --- | --- | --- |
| [Datapaket](#data-packs) | Alla Java Edition-servrar | Minecraft-kommandon och JSON |
| [Skript](#skript) | Paper | Meningar på engelska |
| [Calcite-plugin](#a-plugin-for-calcite) | Calcite | Calx, eller ett annat språk som kan skapa WebAssembly |
| Kotlin | Paper | Kotlin, med samma API som Java-pluginer |

Om Minecrafts egna kommandon klarar det använder du ett datapaket. Det fungerar på alla servrar och behöver inget annat program.

## En plugin för Calcite {#a-plugin-for-calcite}

Den här pluginen ändrar meddelandet när någon ansluter, och lägger till ett kommando som slår en tärning. Servern bygger den åt dig när den startar. Pluginen är provad på Calcite 1.0.0 på Linux.

### Förbered {#get-ready}

1. [Installera Calcite](start.md) och starta servern en gång.
2. [Installera Calx](https://calxlang.com/guide/install/), språket som Calcite är skrivet i, på samma dator. Öppna en ny terminal efteråt.
3. Hämta filerna som pluginer byggs med. Gör det i serverns mapp, och byt ut `1.0.0` mot din Calcite-version på båda ställena:

   ```sh
   curl -L https://github.com/ellipog/calcite/archive/refs/tags/v1.0.0.tar.gz | tar xz --strip-components=1 calcite-1.0.0/plugins/sdk
   ```

4. Ställ in de här två i `calcite.properties`:

   ```properties
   compile-source-plugins=true
   trusted-source-plugins=greeter
   ```

### Skriv den {#write-it}

Skapa en mapp `plugins/greeter` med de här tre filerna.

`plugin.toml` säger vad pluginen är och vad den får göra:

```toml
id = "greeter"
name = "Greeter"
version = "0.1.0"
api_version = "1.0"
capabilities = ["events", "commands"]
```

`calx.toml` säger vad den byggs med:

```toml
[package]
name = "greeter"
version = "0.1.0"
allow_unsafe_modules = ["calcite.abi"]

[dependencies]
calcite = { path = "../sdk" }
```

`greeter.calx` är själva pluginen:

```calx
import calcite.{AbiError, GlobalCtx, RegionCtx}
import calcite.attrs.{command, on, plugin}
import calcite.kit.{Event, Text}

@plugin(id: "greeter", name: "Greeter", version: "0.1.0")
pub struct Greeter {
    join: Join
    roll: Roll
}

@on("player_join")
pub fn join(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let name = try ctx.player_name(player)
    let message = try Text.plain("{name} is here").component(ctx)
    try ctx.event_set_field(String("message"), message)
}

@command("roll")
pub fn roll(ctx: GlobalCtx) -> Text ! Text {
    let n = (try ctx.random_u64()) % 6 + 1
    return Text.plain("You rolled {n}")
}
```

### Kör den {#run-it}

Skriv `restart` i konsolen. I loggen står det:

```text
Läste in pluginen greeter 0.1.0 (native)
```

Skriv `roll` i konsolen, eller `/roll` i spelet:

```text
You rolled 3
```

### Ändra den {#change-it}

Ändra `You rolled {n}` till något annat och spara filen. Skriv sedan:

```text
plugin reload greeter
```

Den nya versionen är på plats ungefär en sekund senare, och spelarna förblir anslutna. Om den inte går att bygga fortsätter den gamla att köras, och loggen säger vad som är fel.

### Gå vidare härifrån {#go-on-from-here}

- [Vad en plugin kan göra](../../plugins/api/HOST_API.md), med en guide för varje del: [kommandon](../plugins/commands-and-permissions.md), [händelser](../plugins/events.md), [sparade data](../plugins/data-and-config.md), [menyer](../plugins/inventories.md).
- [Exempelpluginer](../../plugins/samples/README.md): hem, teleportförfrågningar, ett chattfilter och supply drops.
- [Paketera den](../plugins/packaging.md) för andra servrar och [pluginbutiken](https://calcitemc.com/sv/plugins).

### Andra språk {#other-languages}

En Calcite-plugin kan också vara en [WebAssembly-modul](../plugins/wasm.md), och alla språk som kan skapa en sådan och anropa C-funktioner går att använda. [Ridgeline](https://github.com/nyxiereal/Ridgeline) är skriven i C. Funktionerna finns i `plugins/sdk/include/calcite_v1.h`.

## Datapaket {#data-packs}

Ett datapaket är en mapp med textfiler i världens mapp `datapacks`. Det kan lägga till recept, loot, framsteg och funktioner, som är listor med kommandon som körs när något händer. Minecraft Wiki har [en guide](https://minecraft.wiki/w/Tutorial:Creating_a_data_pack). Datapaket fungerar på Calcite också.

## Skript {#skript}

[Skript](https://modrinth.com/plugin/skript) är en plugin för Paper som kör skript skrivna som meningar, till exempel `send "Hello" to player`. Lägg skripten i `plugins/Skript/scripts` och skriv `skript reload all`. Den 27 december 2026 var den nyaste versionen för Minecraft 26.3.
