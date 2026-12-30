---
title: Byty
description: Jak odczytywać położenie, prędkość i stan bytów, przywoływać je, przemieszczać, zadawać im obrażenia i zmieniać ich właściwości.
---

# Byty

Wtyczka odwołuje się do bytu za pomocą uchwytu `Entity`, a jego stan odczytuje w postaci struktury `EntitySnapshot`. Funkcje obsługujące byty działają w obrębie regionu, w którym je wywołano. [Instancja live](live-instance.md#entities) ma własne funkcje, które działają na dowolnym bycie na serwerze.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "nosprint", name: "No sprinting", version: "0.1.0")
pub struct NoSprint {
    walk: Walk
}

// Players can't sprint into a new block: the move is rejected.
@on("player_move_block")
pub fn walk(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let me = try ctx.entity_snapshot(try ctx.player_entity(player))
    if me.flags & 4 != 0 {
        try Event.cancel(ctx, true)
    }
}
```

Podczas obsługi zwykłych zdarzeń regionalnych, w zadaniach podążających za graczem i w poleceniach regionalnych możesz odczytywać dane lokalnych bytów, a z uprawnieniem `world_write` także dodawać zmiany do kolejki. Odczyty zwracają migawkę stanu dostępną w bieżącej funkcji zwrotnej. Nie uwzględniają zmian z kolejki. Na koniec kroku serwer wprowadza zmiany w kolejności zgłoszeń. W razie błędu odrzuca wszystkie zmiany z danego wywołania. W przypadku [sztucznej inteligencji mobów](providers.md#mob-ai) i [walki](providers.md#combat) nadal obowiązują zasady danego dostawcy.

## Migawki {#snapshots}

Funkcja `entity_snapshot(entity)` zwraca strukturę `EntitySnapshot` z następującymi polami.

| Pole | Zawartość |
| --- | --- |
| `entity` | Uchwyt bytu. |
| `kind` | Wpis typu bytu w rejestrze, który można przekazać do `id_name`. |
| `uuid_most`, `uuid_least` | Identyfikator UUID bytu. |
| `x`, `y`, `z` | Położenie. |
| `vx`, `vy`, `vz` | Składowe prędkości w blokach na tick. |
| `yaw`, `pitch` | Kierunek, w którym patrzy byt. |
| `health` | Liczba punktów zdrowia lub 0, jeśli byt nie jest istotą żywą. |
| `flags` | 1 – stoi na ziemi, 2 – skrada się, 4 – biegnie sprintem, 8 – płonie, 16 – jest niewidzialny, 32 – ma efekt blasku, 64 – jest istotą żywą, 128 – jest graczem. |

Jeśli nie uda się znaleźć bytu, funkcja zwraca błąd `stale_handle`. Jeśli byt znajduje się w innym regionie, zwraca `out_of_region`.

## Dostęp do chunków i wyszukiwanie bytów {#chunk-access-and-entity-queries}

Od wersji API 1.154 funkcja `ctx.region_owns_chunks(world, min_x, min_z, max_x, max_z)` sprawdza wszystkie chunki między dwoma narożnikami, włącznie z nimi. Odwrócone granice, ponad 1024 chunki lub chunk wykraczający poza zakres `i32` współrzędnych bloków powodują błąd `bad_argument`. Nieaktualny uchwyt świata powoduje błąd `stale_handle`.

W regionie wynik jest prawdziwy tylko wtedy, gdy należą do niego wszystkie chunki. Liczą się też chunki udostępnione na czas wywołania. Dla poprawnego obszaru w kontekście serwera z `whole_world` wynikiem jest prawda, a w kontekście globalnym i na żywo fałsz. Wynik nie wskazuje właściciela ani nie gwarantuje wczytania chunków, prawa do zapisu czy dostępu podczas kolejnego wywołania.

W module `calcite.regions` funkcje `owns_chunk`, `owns_block` i `owns_location` sprawdzają kwadrat o promieniu od 0 do 15 chunków. Domyślna wartość to 0. Funkcja `owns_entity` zwraca fałsz dla `out_of_region`, a pozostałe błędy przekazuje dalej.

Do `ctx.entities_in_box_filtered(world, box, filter)` przekaż `BlockBox` i `Filter` zarejestrowany przez wtyczkę podczas bieżącego ładowania. Funkcja zachowuje test pozycji, migawkę i kolejność z `entities_in_box` bez zwiększania zakresu dostępu.

Funkcje SDK `entities` i `nearest` przyjmują opcjonalny filtr. Sprawdzają dokładne pozycje w `Aabb`, włączając dolne granice i wyłączając górne. `nearest` przyjmuje punkt `Vec3` i przy tej samej odległości wybiera pierwszy pasujący byt. Każdy wymiar musi być dodatni, a współrzędne punktu skończone.

`count_in_block` zwraca `none` poza regionem i `some(0)` dla dostępnego bloku bez pasujących bytów.

```calx
import calcite.{AbiError, BlockPos, Filter, RegionCtx, World}
import calcite.geometry.{block_bounds}
import calcite.regions.{entities, owns_block}

pub fn count_in_block(ctx: RegionCtx, world: World, at: BlockPos, wanted: Filter) -> usize? ! AbiError {
    if not (try owns_block(ctx, world, at)) { return none }
    let matches = try entities(ctx, world, block_bounds(at), filter: some(wanted))
    return some(matches.len())
}
```

## Broń używana w ataku {#attack-weapons}

Użyj `AttackWeapon.read(ctx, entity)` w regionie lub z uprawnieniem `whole_world`. Dla gracza przekaż wynik `ctx.player_entity(player)`. W instancji na żywo użyj `AttackWeapon.live(ctx, entity)` (`live_entity_weapon`). Wywołanie odczytuje bieżący stos. Zmiany w kolejce wchodzą w życie po zatwierdzeniu.

Pole `source` ma typ `WeaponSource`. U gracza pierwszeństwo ma ręka wykonująca pchnięcie, następnie trwający atak obrotowy, a na końcu główna ręka. Atak obrotowy może być wykonywany bez broni, nawet jeśli gracz trzyma przedmiot. Moby i stojaki na zbroję używają głównej ręki. Opcjonalne pole `item` to niezależna kopia typu `ItemEdit`. Zmiany w kopii nie wpływają na byt.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEdit}
import calcite.weapons.{AttackWeapon, SavedLauncher}

pub fn saved_crossbow(ctx: RegionCtx, arrow: Entity) -> ItemEdit? ! AbiError {
    let hit = try AttackWeapon.read(ctx, arrow)
    if let SavedLauncher.Crossbow = hit.saved_launcher() { return hit.item.copy() }
    return none
}
```

Zwykłe i widmowe strzały przechowują broń oddzielnie od przedmiotu do podniesienia. `saved_launcher()` rozpoznaje łuk lub kuszę po zapisanym identyfikatorze, a inne identyfikatory zachowuje jako `SavedLauncher.Other(id)`. Polecenie może ustawić ten stos, a trafienia mogą zużyć broń aż do jej zniszczenia. Sam identyfikator nie mówi, jak wystrzelono strzałę. Trójząb, śnieżka i kula lodu korzystają z własnych stosów. SDK zachowuje nieznane źródło jako `WeaponSource.Other(name)`. Rakiety fajerwerkowe nie mają miejsca na broń.

## Używany przedmiot {#active-item-use}

`ActiveUse.read(ctx, entity)` odczytuje przedmiot, którego gracz, żywy mob lub stojak na zbroję używał w chwili ostatniej aktualizacji. `ActiveUse.player(ctx, player)` znajduje byt za pomocą `player_entity`. Obie metody wywołują `entity_active_item` w `RegionCtx` lub `ServerCtx`. Funkcja zwrotna musi mieć dostęp do lokalnego bytu. Nie wymaga to dodatkowych uprawnień. W `LiveCtx` metoda `ActiveUse.live(ctx, entity)` wywołuje `live_entity_active_item` z uprawnieniem `live`.

```calx
import calcite.{AbiError, Player, RegionCtx}
import calcite.active_items.{ActiveUse}

pub fn using_player_item(ctx: RegionCtx, player: Player) -> String? ! AbiError {
    let active = try ActiveUse.player(ctx, player) else return none
    return some("{active.item.item_id()} {active.elapsed()}/{active.duration}")
}
```

Odczyt niczego nie zmienia i pomija oczekujące zmiany w slotach. Gdy byt niczego nie używa lub brakuje stosu, którego można użyć, bezimienny znacznik NBT typu Compound jest pusty i wynikiem jest `none`. W pozostałych przypadkach `hand` ma typ Int (`HAND_MAIN` = 0 lub `HAND_OFF` = 1), a `item` to Compound odczytywany jako osobna kopia typu `ItemEdit`. Użyj `item_id()` i `amount()`, aby sprawdzić stos.

`duration`, `remaining` i opcjonalne pole `block_delay` podają czas w tickach jako Int ze znakiem. Tylko `remaining` może być ujemne. `elapsed()` odejmuje `remaining` od `duration` w typie `i64`. Tylko gracze mogą mieć opóźnienie przed rozpoczęciem blokowania. Obliczenia uwzględniają wartości domyślne, nadpisania i usunięcia. `blocking()` zwraca true, gdy opóźnienie jest ustawione i już upłynęło. Nie przewiduje trafienia ani obrażeń. U graczy `duration` to czas ustalony na początku użycia. U mobów jest obliczany ze stosu, którego używają teraz.

Odczyt kończy się błędem, jeśli uchwyt jest nieaktualny, byt nie należy do żywych, brakuje powiązania, region jest niewłaściwy lub odpowiedź przekracza 1 MiB. W `entity_land` i `mob_item_damage` nie można odczytać moba, którego dotyczy zdarzenie, i odczyt zwraca `wrong_phase`.

## Sterowanie bytami {#actor-controls}

W `LiveCtx` metoda `ActorControls.read(ctx, entity)` z modułu `calcite.actor_controls` wywołuje `live_actor_controls` z uprawnieniem `live`. Zawsze zwraca `horizontal_collision` i `vertical_collision`. Jeśli brakuje danych o terenie lub blokach, `climbing` ma wartość `none`. Odczyt nigdy nie żąda wczytania chunków.

Dla gracza pole `source` zawiera wariant `ControlSource.Player` z ostatnim zgłoszonym stanem klawiszy w `PlayerKeys`. Bity `input_flags` odpowiadają metodom `forward()` (1), `backward()` (2), `left()` (4), `right()` (8), `jump()` (16), `sneak()` (32) i `sprint()` (64). Kierunek w lewo jest dodatni w `sideways_axis()`, a w przód w `forward_axis()`. Przeciwne kierunki się znoszą. Odczyt nie szacuje kąta obrotu gracza ani sygnału ruchu w górę.

Dla mobów i stojaków na zbroję wariant `ControlSource.Mob` zawiera `MobControls` z polami `body_yaw`, `sideways`, `upward`, `forward` i `jumping`. Odczyt nie mierzy przemieszczenia ani nie przewiduje ruchu. Kończy się błędem, gdy uchwyt jest nieaktualny, byt jest zdalny lub nie należy do żywych albo odpowiedź przekracza 1024 bajty.

## Upuszczone przedmioty {#dropped-items}

Użyj `calcite.dropped_items` dla `minecraft:item` w regionie lub z `whole_world`. Dwa opcjonalne identyfikatory UUID pełnią różne funkcje. `owner` pozwala podnieść przedmiot tylko jednemu graczowi. `thrower` wskazuje, kto go wyrzucił. `ready_for` sprawdza tylko właściciela i czas oczekiwania. Liczą się też przypisanie stosu do gracza, ochrona, zdarzenia i miejsce w ekwipunku. Leje ignorują właściciela i czas oczekiwania, a moby ignorują właściciela.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.dropped_items.{DropEdit, DropState}

pub fn reserve(ctx: RegionCtx, item: Entity, player: Uuid) ! AbiError {
    let state = try DropState.read(ctx, item)
    if state.owner != none or state.pickup_delay != 0 { return }
    let edit = DropEdit { owner: some(player), pickup_delay: some(20) }
    try edit.apply(ctx, item)
}
```

`DropEdit.apply` umieszcza w kolejce jedną zmianę z użyciem `world_write`. Pominięte pola zachowują wartości. `clear_owner` i `clear_thrower` usuwają UUID. Przedmiotu utworzonego w tym samym wywołaniu nie można jeszcze zmienić, więc podaj jego pola w NBT przy tworzeniu. Odczyt pobiera całe NBT bytu, a zmiana ponownie wczytuje stos. Unikaj wykonywania tych operacji w każdym ticku.

`health` ustawia pozostałe zdrowie upuszczonego przedmiotu w zakresie od 1 do 32767. Nie zmienia wytrzymałości stosu.

`age` przyjmuje wartości od -32768 do 32767. Po 6000 tickach przedmiot znika. `FROZEN_AGE` zatrzymuje starzenie. `pickup_delay` przyjmuje od 0 do 32767 ticków. Niektóre moby też sprawdzają ten czas oczekiwania. `NEVER_PICKUP` zatrzymuje odliczanie. Obie wartości specjalne uniemożliwiają łączenie stosów. Ustaw odpowiednie pole na 0, aby od nowa liczyć czas życia lub zakończyć oczekiwanie. Instancja live może natychmiast zmienić te czasy za pomocą `live_set_age` i `live_set_pickup_delay`.

Użyj `DropEdit.spawn`, aby podać dokładną pozycję jako `Vec3`, lub `DropEdit.scatter`, aby wybrać losowy punkt w bloku wskazanym przez `BlockPos`. Druga metoda pobiera za pomocą `random_float` trzy wartości ze strumienia liczb losowych wtyczki, wybiera punkt w środkowej połowie każdej osi i obniża współrzędną Y o 0.125 bloku, czyli o połowę wysokości przedmiotu.

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx, Uuid, World}
import calcite.dropped_items.{DropEdit}
import calcite.items.{new_item}

pub fn drop_reward(ctx: RegionCtx, world: World, pos: BlockPos, player: Uuid) -> Entity ! AbiError {
    let item = try new_item("minecraft:emerald")
    let edit = DropEdit { owner: some(player) }
    return try edit.scatter(ctx, world, pos, item)
}
```

W razie potrzeby podaj `owner` i `thrower`. Przy tworzeniu przedmiotu nie można użyć `clear_owner` ani `clear_thrower`. Domyślnie przedmiot można podnieść po 10 tickach.

Obie metody wymagają `world_write`. Przed zarezerwowaniem ID `world_drop_item` sprawdza, czy można zapisać podany stos i czy ani on, ani jego zawartość nie są przypisane do gracza. Nadal obowiązują reguły ochrony i anulowania z `entity_spawn`, więc zwrócony uchwyt jest tymczasowy. Żaden gracz nie traci przedmiotów i nie powstaje pokwitowanie. Wywołania nie uruchamiają zdarzeń `item_drop` ani `player_drop_result`.

## Chmury efektów obszarowych {#area-effect-clouds}

Użyj `CloudState.read` dla istniejącej encji `minecraft:area_effect_cloud` w regionie lub z uprawnieniem `whole_world`. Wywołanie odczytuje pełne dane NBT encji. UUID właściciela jest tu tylko do odczytu. Czas trwania zapisanych efektów jest podany przed skalowaniem. `custom_color` zawiera tylko jawnie ustawiony kolor.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.items.{ItemEffect}
import calcite.potions.{CloudEdit, CloudState}

pub fn slow_cloud(ctx: RegionCtx, cloud: Entity) ! AbiError {
    let state = try CloudState.read(ctx, cloud)
    var mix = state.contents.copy()
    let dose = ItemEffect { id: "slowness", ticks: 80 }
    if not (try mix.put_custom(dose)) { return }
    let edit = CloudEdit { radius: some(2.0f32), custom_effects: some(mix.custom_effects.copy()) }
    try edit.apply(ctx, cloud)
}
```

`duration` liczy ticki po zakończeniu oczekiwania. `-1` wyłącza limit czasu. Zmiana zachowuje wiek chmury. Promień musi być liczbą skończoną od 0 do 32. Czas oczekiwania i odstęp między kolejnymi zastosowaniami nie mogą być ujemne. Używaj tylko wbudowanych mikstur i efektów. Kurcząca się chmura o promieniu poniżej `0.5` zniknie w następnym aktywnym ticku.

`put_custom` domyślnie pomija istniejący typ. `replace: true` zastępuje pierwsze dopasowanie. `remove_custom` usuwa wszystkie dopasowania. `CloudEdit.apply` dodaje do kolejki jedno scalanie z uprawnieniem `world_write`. Pominięte pola pozostają bez zmian. `custom_effects` zastępuje całą listę, więc połącz zmiany przed zastosowaniem. Pusta lista usuwa wszystkie własne efekty. Sprawdź wynik w kolejnym wywołaniu zwrotnym.

W `CloudEdit` wartość `none` pozostawia `base` lub `custom_color` bez zmian. Nie można w ten sposób usunąć żadnej z tych wartości. Gdy dwie wtyczki zmienią niezależnie tę samą wyjściową listę efektów, oba wywołania mogą się powieść, a druga lista zastąpi pierwszą.

## Plotki osadników {#villager-gossip}

Odczytaj dane osadnika lub osadnika zombie w regionie albo z `whole_world`. W instancji na żywo użyj `VillagerGossip.live(ctx, entity)`. Oba wywołania odczytują cały złożony znacznik NBT bytu jeden raz. Zachowaj wynik, aby sprawdzić kilka UUID.

```calx
import calcite.{AbiError, Entity, RegionCtx, Uuid}
import calcite.gossip.{VillagerGossip}

pub fn reputation(ctx: RegionCtx, villager: Entity, subject: Uuid) -> i64 ! AbiError {
    let saved = (try VillagerGossip.read(ctx, villager)) else return 0
    let points = saved.by_target.get(subject) else return 0
    return points.weighted()
}
```

`VillagerGossip.from_nbt(tag)` przyjmuje wcześniej odczytany znacznik złożony. Brak pola `Gossips` daje `none`. Pusta lista daje pustą mapę `by_target`. Błędne wpisy dają `bad_layout`. Rodzaje plotek, których twoje SDK nie zna, są pomijane. Powyżej 1 MiB funkcje odczytu zwracają `budget_exceeded`.

Każda wartość `Reputation` zawiera surowe punkty. `weighted()` przypisuje wagę −5 polu `major_negative`, −1 polu `minor_negative`, 1 polu `minor_positive`, 5 polu `major_positive` i 1 polu `trading`. Wynik ma typ `i64`. Ceny zależą też od oferty i innych efektów.

## Przemiany mobów {#mob-conversions}

Używaj `calcite.conversions` w natywnej wtyczce z uprawnieniem `live`. Celem musi być żywy, lokalny mob z podstawowej wersji gry w całkowicie wczytanym chunku. `live_conversion_state` odczytuje stan jednego rodzaju przemiany bez przesuwania licznika ani losowania liczb. `live_conversion_edit` wprowadza zmianę od razu i zwraca `true` tylko wtedy, gdy coś się zmieniło. Ochrona może zablokować zmianę. Zajęty cel powoduje błąd `conflict`. Gdy serwer przetwarza byty w kilku wątkach, podczas `LIVE_CALL_ENTITY_TICK` każdy cel jest zajęty. Użyj wtedy `LIVE_CALL_TICK_END`.

Przykład skraca pozostały czas trwającego leczenia do maksymalnie 100 ticków i zachowuje UUID gracza.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.conversions.{Conversion, ConversionTrack}

pub fn adjust_conversion(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let cure = try Conversion.read(ctx, entity, ConversionTrack.Cure)
    let left = cure.remaining else return false
    if left <= 100 { return false }
    return try Conversion.retime_cure(ctx, entity, 100)
}
```

Gdy odliczanie jest nieaktywne lub chodzi o zombifikację, `remaining` ma wartość `none`. SDK przyjmuje nieujemną liczbę ticków. Gdy licznik wskazuje zero, gra podejmie próbę przemiany w następnym ticku, w którym będą spełnione warunki. Nadal obowiązują zwykłe reguły pojawiania się mobów.

`water` sprawdza, czy `zombie`, `husk` lub `frostbite` ma oczy pod wodą. `powder_snow` sprawdza, czy `skeleton`, `zombie`, `husk` lub `drowned` znajduje się w sypkim śniegu bez wyposażenia chroniącego przed zamarzaniem. Przekaż `none`, aby zatrzymać odliczanie i wyzerować czas ekspozycji. Wyłączenie SI wstrzymuje obie przemiany. Po ustaniu ekspozycji następny tick SI zeruje postęp danej przemiany. Dotyczy to także przemiany rozpoczętej u moba, który nie jest na nią wystawiony.

`cure` rozpoczyna leczenie `zombie_villager` lub zmienia pozostały czas. Leczenie trwa nawet przy wyłączonej SI. Tylko rozpoczęcie leczenia usuwa Osłabienie i nadaje Siłę. Użyj `quiet`, aby wyciszyć dźwięk rozpoczęcia. Siła ma własny czas działania. Ponowne wczytanie moba w trakcie leczenia ponownie nakłada efekty początkowe i może przedłużyć działanie Siły.

`credit` pozwala zmienić gracza, któremu przypisano trwające leczenie. W `cure` i `credit` wartość `none` usuwa przypisanie. UUID złożony z samych zer też liczy się jako podany. `retime_cure` zachowuje gracza lub rozpoczyna leczenie bez przypisywania go komukolwiek. `stop_cure` przerywa leczenie i usuwa przypisanie.

Dla `piglin`, `piglin_brute` i `hoglin` metoda `zombification` ustawia liczbę ticków, które upłynęły (od 0 do 300), odporność lub obie wartości. `running` zależy od biomu pod stopami moba, jego SI i odporności. Po osiągnięciu 300 kolejny tick spełniający warunki wyzwala przemianę. W bezpiecznym biomie lub przy odporności następny tick SI zeruje licznik.

## Liczniki czasu mobów {#mob-timers}

W `calcite.mob_timers` obowiązują te same zasady dostępu `live` i ochrony co przy przemianach. Wybrane pola zmieniają się razem i od razu. Wywołanie zwraca `true` tylko wtedy, gdy coś się zmieniło. Przykład gasi ręcznie zapalony lont i zeruje czas palenia.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_timers.{CreeperFuse, FuseEdit}

pub fn adjust_fuse(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let fuse = try CreeperFuse.read(ctx, entity)
    if not fuse.ignited { return false }
    let edit = FuseEdit { elapsed: some(0), ignited: some(false) }
    return try edit.apply(ctx, entity)
}
```

Wyłączenie samej flagi `ignited` sprawia, że creeper zaczyna się kurczyć. SI może ponownie wywołać pęcznienie. Lont pali się nawet przy wyłączonej SI. O wybuchu decyduje zwykły tick. `elapsed` nie może przekraczać nowej wartości `duration` (od 1 do 32767 ticków). Postęp i kierunek nie są zapisywane. Klienci nie otrzymują postępu ani czasu trwania, więc pokazywane pęcznienie może nie zgadzać się ze zmienionym lontem. Naładowanie podwaja podstawowy promień (od 0 do 64).

Przekaż `none` do `MobTimer.limit_vex`, aby usunąć limit życia. `age_endermite` ustawia liczbę ticków przeżytych przez endermita. Tylko trwałość wstrzymuje licznik. Po osiągnięciu 2400 następny tick usuwa endermita nawet przy włączonej trwałości lub wyłączonej SI. W `cooldown_allay` wartość -1 wstrzymuje powielanie, a 0 na nie pozwala. `reset_allay` ustawia czas oczekiwania na 6000 ticków.

Dla pszczół użyj `BeeTimers.read` i `BeeEdit`. Ustawienie `nectar` na `true` zeruje `without_nectar`. Jeśli pszczoła ma nektar, wartość dodatnia jest niedozwolona. Wyzerowanie `anger_ticks` kończy gniew, a pszczoła z włączoną SI porzuca cel w następnym ticku. SI może ponownie rozgniewać pszczołę. `since_sting` nie jest zapisywane. Po wyłączeniu SI liczniki czasu od użądlenia i czasu bez nektaru zatrzymują się. Czas oczekiwania na wejście do ula nadal maleje. Gdy czas gniewu jest dodatni, czas gry w chwili zakończenia gniewu też musi być dodatni i mieścić się w typie `i64`.

| Typ SDK | Odczyt | Zmiana |
| --- | --- | --- |
| `CreeperFuse` | `live_creeper_fuse` | `live_creeper_fuse_edit` |
| `MobTimer` | `live_mob_timer` | `live_mob_timer_set` |
| `BeeTimers` | `live_bee_timers` | `live_bee_timers_edit` |

## Stany mobów {#mob-states}

Od wersji API 1.175 `calcite.mob_states` odczytuje i zmienia to, co robią moby. Dostęp i ochrona działają tak jak przy [licznikach czasu](#mob-timers). Zmiana działa od razu, jakby wprowadziła ją SI samego moba. Przy włączonej SI następny tick może ją znów zmienić. Mob z `NoAI` zachowuje pozę, ale jego liczniki nadal działają. W tym przykładzie panda siada i po około pół sekundy kicha.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.mob_states.{PandaEdit, PandaState}

pub fn sneeze_soon(ctx: LiveCtx, panda: Entity) ! AbiError {
    let now = try PandaState.read(ctx, panda)
    if now.rolling or now.sneezing { return }
    let edit = PandaEdit { sitting: some(true), sneezing: some(true), sneeze_ticks: some(10) }
    try edit.apply(ctx, panda)
}
```

`PandaEdit` i `FoxEdit` zmieniają tylko wybrane pola. Stałą `LIVE_FIELD_*` z tabeli przekaż do `MobState`. Na przykład po `MobState.turn(ctx, cat, LIVE_FIELD_LYING, true)` kot się kładzie. `is_on` odczytuje, czy coś jest włączone, a `count` odczytuje liczbę.

| Mob | Odczyt i zmiana | Tylko odczyt |
| --- | --- | --- |
| Panda | `PandaState`, `PandaEdit` | |
| Lis | `FoxState`, `FoxEdit` | |
| Niuchacz | `SnifferState` | |
| Miedziany golem | `GolemState` | `LIVE_FIELD_SHEARABLE` |
| Lama | `Caravan` | `LIVE_FIELD_MAX_TEMPER` |
| Otuszek | `AllayDance` | |
| Nietoperz | `bat_flight`, `fly_bat`, `LIVE_FIELD_RESTING` | |
| Delfin | `dolphin_treasure`, `lead_dolphin` | |
| Żaba | `frog_tongue`, `aim_frog_tongue` | |
| Kot | `LIVE_FIELD_LYING`, `LIVE_FIELD_HEAD_UP` | |
| Wilk | `LIVE_FIELD_INTERESTED` | `LIVE_FIELD_WET` |
| Koń, osioł, muł, nieumarły koń | `LIVE_FIELD_REARING` | `LIVE_FIELD_MAX_TEMPER` |
| Niedźwiedź polarny | `LIVE_FIELD_REARING` | |
| Wielbłąd | `LIVE_FIELD_DASHING` | `LIVE_FIELD_MAX_TEMPER` |
| Łodzik | `LIVE_FIELD_DASHING` | |
| Aksolotl | `LIVE_FIELD_PLAYING_DEAD` | |
| Magmołaz | `LIVE_FIELD_SHIVERING` | |
| Żółw | | `LIVE_FIELD_GOING_HOME`, `LIVE_FIELD_LAYING_EGG` |
| Dorsz, łosoś, ryba tropikalna | | `School` |
| Owca, mooshroom, bagniak, śnieżny golem | | `LIVE_FIELD_SHEARABLE` |
| Kostka siarki | | `LIVE_FIELD_SHEARABLE`, `LIVE_FIELD_CAN_EXPLODE` |
| Każdy mob | `LIVE_FIELD_AGGRESSIVE` | `mob_target`, `LIVE_FIELD_GONE_IN_PEACEFUL` |
| Enderman | `LIVE_FIELD_SCREAMING`, `LIVE_FIELD_STARED_AT` | |
| Strażnik | `Laser` | `LIVE_FIELD_MOVING` |
| Przywoływacz | `Spell`, `wololo_target`, `set_wololo_target` | |
| Iluzjoner | `Spell` | |
| Wiedźma | `LIVE_FIELD_DRINKING_TICKS` | `LIVE_FIELD_DRINKING` |
| Wiedźma, illagerzy, dewastator | `LIVE_FIELD_CELEBRATING`, `LIVE_FIELD_TICKS_OUTSIDE_RAID` | |
| Piglin | `dance_piglin`, `stop_piglin`, `LIVE_FIELD_DANCE_TICKS`, `LIVE_FIELD_CHARGING` | |
| Rozbójnik, dręczyciel, ghast | `LIVE_FIELD_CHARGING` | |
| Wither | `WitherHead`, `LIVE_FIELD_PORTALS` | |
| Trzeszcz | | `LIVE_FIELD_ACTIVE` |

Panda przestaje się turlać po 32 tickach, a je tylko wtedy, gdy siedzi i coś trzyma. Lis z włączoną SI i bez żywego celu w następnym ticku przestaje się przyczajać i przekrzywiać głowę. Aksolotl z włączoną SI udaje martwego przez 200 ticków. Koń stoi na tylnych nogach, dopóki nie wyłączysz `LIVE_FIELD_REARING`, ktoś go nie dosiądzie albo sam nie stanie dęba. Włączenie `LIVE_FIELD_DASHING` rozpoczyna czas oczekiwania, ale nie nadaje rozpędu. Do tego użyj `live_entity_motion`. Przy `SnifferState.Digging` po 120 tickach wypada nasiono. `GolemState` porusza tylko ramionami miedzianego golema, a nie przedmiotami.

Aby tańczyć, otuszek potrzebuje włączonej SI i szafy grającej oddalonej o mniej niż 10 bloków. Szafa nie musi akurat grać. `AllayDance.start` daje `bad_argument` dla każdego innego bloku, a `conflict` dla otuszka z wyłączoną SI lub w panice. Otuszek sam przestaje, gdy szafa grająca ucichnie, zostanie zniszczona lub znajdzie się za daleko.

`Caravan.join` zabiera lamę z jej karawany i ustawia ją tuż za inną. Daje `conflict`, gdy stoi tam już jakaś lama, a `bad_argument`, gdy karawana utworzyłaby pętlę. Jeśli któraś ze zmienianych lam jest chroniona, nic się nie zmienia. Samo dołączenie nie sprawia, że lama rusza. Lama, która już idzie w karawanie, idzie dalej za nową poprzedniczką, dopóki pierwsza lama jest uwiązana.

Nietoperz często sam wybiera inny blok, więc aby go prowadzić, wywołuj `fly_bat` w każdym ticku. `aim_frog_tongue` tylko kieruje język i niczego nie zjada. Nakarmiony delfin, ruszając w drogę, szuka nowego skarbu.

Atak strażnika liczy się od -10. Jego laser włącza się przy 0 i trafia przy 80, a u prastrażnika przy 60. `Laser.set_ticks` przesuwa atak do przodu lub do tyłu, a `Laser.turn` tylko pokazuje lub ukrywa laser. Bez celu ustawienie ticków lub włączenie lasera daje `conflict`. `LIVE_FIELD_DRINKING_TICKS` wiedźmy można zmienić tylko wtedy, gdy pije.

`Spell.show` unosi ręce illagera w kolorze zaklęcia i niczego nie rzuca. `set_wololo_target` przyjmuje żywą owcę i liczy się tylko wtedy, gdy przywoływacz rzuca to zaklęcie. Piglin przestaje tańczyć wcześniej, jeśli znajdzie coś, z czym może walczyć. Boczne głowy withera strzelają do wskazanego celu, dopóki mają go w zasięgu wzroku nie dalej niż 30 bloków. Środkowa głowa w następnym ticku wraca do własnego celu withera.

`mob_target` daje none dla celu, którego mob nie może już atakować, na przykład gracza, który przełączył się na tryb kreatywny. Wither przechodzi przez portale dopiero po włączeniu `LIVE_FIELD_PORTALS`. To ustawienie nie jest zapisywane, więc po wyjściu withera po drugiej stronie znów jest wyłączone.

## Rzuty wędką {#fishing-casts}

`Cast` w `calcite.fishing` to migawka jednego rzutu wędką. Zawiera UUID wędkarza, stan haczyka, zaczepiony byt, liczbę ticków do przypłynięcia, brania lub ucieczki ryby, informację, czy woda liczy się jako otwarta, szczęście i Przynętę, jakie wędka miała przy zarzuceniu, oraz to, z czego losowane są późniejsze oczekiwania. Odczyt nie sprawdza wody, nie losuje liczb i nie wczytuje chunków.

`Cast.read(ctx, hook)` działa w regionie lub z uprawnieniem `whole_world`. Użyj go dla pola `hook` zdarzeń [`"fishing_hook_state"` i `"fishing_hook_progress"`](events.md#entities). W pierwszym z nich haczyk ma jeszcze stan, z którego wychodzi, ale trzyma już to, co złapał. Instancja live używa `Cast.live(ctx, hook)`, a dla własnego rzutu gracza `Cast.of(ctx, player)`. `of` zwraca `none`, gdy gracz nie ma zarzuconej żyłki w swoim świecie.

Dla haczyka unoszącego się na wodzie biegnie naraz tylko jedno odliczanie. `timer` to `Wait`, dopóki ryba nie zacznie się zbliżać, `Approach`, dopóki nie zacznie brać, a potem `Bite`, dopóki nie ucieknie, zawsze z liczbą pozostałych ticków. Przy `none` gra losuje następne oczekiwanie w najbliższym ticku, w którym haczyk jest w wodzie. Poza wodą odliczanie stoi. Deszcz może przyspieszyć oczekiwanie i zbliżanie się, a zadaszenie może je spowolnić, więc kieruj się powiadomieniami, a nie zegarem.

Tylko instancja live może zmienić rzut. Ten przykład skraca dłuższe oczekiwanie do 100 ticków.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastTimer}

pub fn hurry(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let CastTimer.Wait(left) = cast.timer else return false
    if left <= 100 { return false }
    return try cast.retime(ctx, 100)
}
```

`retime` ustawia odliczanie na tyle ticków i zwraca `true` tylko wtedy, gdy to je zmieniło. Oczekiwanie przyjmuje dowolną liczbę od 1, zbliżanie się od 1 do 80, a branie nie więcej, niż mu zostało. `restart` kończy zbliżanie się lub branie i losuje nowe oczekiwanie. Oba działają od razu. Resztą zajmują się kolejne ticki haczyka, ze zwykłymi dźwiękami, cząsteczkami i powiadomieniami. `restart` nie zgłasza utraconego brania. Przy Przynęcie losowanie może dać zero lub mniej, a wtedy `timer` pozostaje równy `none` do najbliższego ticka, w którym haczyk jest w wodzie.

Oba najpierw porównują migawkę z haczykiem. Jeśli biegnie już inne odliczanie albo pozostała inna liczba ticków, niczego nie zmieniają i zwracają `conflict`. Odczytuj rzut na nowo w każdym ticku i po każdej zmianie. Wędkarz musi móc łowić tym rzutem: żyć, nie być obserwatorem, trzymać wędkę w dowolnej ręce i być w zasięgu żyłki. Rzut, którego już nie ma, który zastąpiono lub który został w innym świecie, daje `stale_handle`, nie w pełni wczytany chunk daje `not_found`, a ochrona przy haczyku lub wędkarzu daje `conflict`. Zajęty haczyk również daje `conflict`. Gdy serwer przetwarza byty w kilku wątkach, podczas `LIVE_CALL_ENTITY_TICK` każdy haczyk jest zajęty. Użyj wtedy `LIVE_CALL_TICK_END`.

`CastEdit` wybiera, z czego rzut losuje późniejsze oczekiwania i zbliżania się. Zastosuj go w ticku zarzucenia, a obejmie także pierwsze oczekiwanie. W tym przykładzie każda ryba danego rzutu zaczyna się zbliżać po 40 do 80 tickach w wodzie, niezależnie od wędki i pogody.

```calx
import calcite.{AbiError, LiveCtx, Player}
import calcite.fishing.{Cast, CastEdit}

pub fn steady(ctx: LiveCtx, player: Player) -> bool ! AbiError {
    let cast = try Cast.of(ctx, player) else return false
    let edit = CastEdit { wait: some((40, 80)), lure: some(false), rain: some(false), sky: some(false) }
    return try edit.apply(ctx, cast.hook)
}
```

| `CastEdit` | W `Cast` | Wartość gry | Co wybiera |
| --- | --- | --- | --- |
| `wait` | `wait_range` | od 100 do 600 | Liczba ticków, zanim ryba zacznie się zbliżać, przed odjęciem Przynęty. Co najmniej 1. |
| `approach` | `approach_range` | od 20 do 80 | Liczba ticków do brania, od 1 do 80. |
| `angle` | `angle_range` | od 0 do 360 | Skąd rusza, w stopniach od -360 do 360. 0 to południe od haczyka, a 90 wschód. Potem stopniowo zbacza. |
| `lure` | `lure_counts` | `true` | Czy Przynęta wędki skraca oczekiwania. |
| `rain` | `rain_counts` | `true` | Czy deszcz przyspiesza rybę. |
| `sky` | `sky_counts` | `true` | Czy zadaszenie ją spowalnia. |

To, co pominiesz, pozostaje bez zmian. `apply` najpierw sprawdza całą zmianę i zwraca `true` tylko wtedy, gdy coś się zmieniło. Potrzebuje wędkarza, który może łowić tym rzutem, jak wyżej, ale działa niezależnie od tego, co robi haczyk. Trwające odliczanie biegnie dalej, więc wywołaj `restart`, aby od razu losować z nowego zakresu. Jeśli Przynęta się liczy, najdłuższe oczekiwanie musi być większe niż `cast.lure`. W przeciwnym razie ryba nigdy by nie przypłynęła, a `apply` zwraca `bad_argument`.

Te ustawienia obowiązują dla każdej ryby tego rzutu i zostają przy haczyku, gdy trafi do innego świata. Następny rzut zaczyna z wartościami gry. Rzut, którego nikt nie zmienia, losuje te same liczby co bez wtyczki. Żadna wtyczka nie może rozpocząć zbliżania się ani brania, wybrać długości nowego brania ani zaczepić bytu na haczyku, a `"projectile_launch"` nie może wybrać tych ustawień.

Tabela łupów kieruje się wartością `open_water`. Gra sprawdza wodę tylko wtedy, gdy ryba się zbliża lub bierze, a jeden nieudany test obowiązuje, dopóki ta ryba nie zniknie. Przez resztę czasu wartość wynosi `true`, bez względu na to, jaka jest woda. `attached` bez `caught` oznacza, że byt jest w innym regionie lub już nie istnieje, co haczyk zauważa w następnym ticku. Ani odliczania, ani ustawienia nie są zapisywane.

| SDK | Funkcja |
| --- | --- |
| `Cast.read` | `entity_fishing_hook` |
| `Cast.live` | `live_hook_state` |
| `retime` | `live_hook_timer_set` |
| `restart` | `live_hook_restart` |
| `CastEdit.apply` | `live_hook_edit` |

Instancja live może też [pociągnąć żyłkę lub ją zwinąć](live-instance.md#entities).

## Wywołania {#calls}

Każda funkcja, która przyjmuje uchwyt bytu, może też zwrócić `stale_handle`, jeśli byt już nie istnieje, lub `bad_handle`, jeśli uchwyt nie wskazuje na byt. Funkcje wprowadzające zmiany wymagają uprawnienia `world_write`. Przywołany byt możesz modyfikować jeszcze w tym samym wywołaniu wtyczki.

| Wywołanie | Działanie | Możliwe błędy |
| --- | --- | --- |
| `entity_snapshot(entity)` | Odczytuje stan bytu zgodnie z opisem powyżej. | `stale_handle`, `out_of_region`. |
| `entity_weapon(entity)` | Odczytuje bieżące źródło i opcjonalny stos. | `out_of_region`, `bad_argument` dla innych typów, `unsupported` lub `wrong_phase` przy braku dostępu do widoku, `budget_exceeded` powyżej 1 MiB. Jeśli za ten byt odpowiada inny wątek, wywołanie zwraca `conflict`. |
| `entity_fishing_hook(hook)` | Odczytuje haczyk wędki, tak jak [`Cast.read`](#fishing-casts). | `bad_argument` dla innego bytu. `out_of_region`. |
| `entities_in_box(world, box)` | Zwraca najpierw graczy w kolejności dołączania do serwera, a następnie pozostałe byty w kolejności ich identyfikatorów. | `out_of_region`, jeśli choć jeden chunk w podanym obszarze leży poza regionem. `bad_argument`, jeśli granice obszaru podano w odwrotnej kolejności lub obszar obejmuje ponad 1024 chunki. `stale_handle`, jeśli świat nie jest wczytany. |
| `entity_filter(spec)` | Zwraca filtr odpowiadający `spec`, czyli tagowi złożonemu NBT z opcjonalnymi polami `types`, `type_tag` i `category`. Ten sam `spec` zawsze daje ten sam filtr. Funkcję wywołuje [`@entity_filter`](events.md#entity-filters). | `bad_argument` dla nieznanego klucza lub kategorii albo wartości niewłaściwego typu. `bad_layout`, jeśli bajty nie tworzą tagu złożonego NBT. `budget_exceeded` po przekroczeniu 64 filtrów w jednej wtyczce. `not_found` po zakończeniu ładowania dla filtra, którego wtyczka nie utworzyła. |
| `entity_matches(entity, filter)` | Informuje, czy byt, w tym gracz, spełnia warunki filtra. | `bad_handle` lub `stale_handle` dla filtra, który nie należy do wtyczki. `out_of_region`. |
| `entity_spawn(world, kind, at, nbt)` | Dodaje do kolejki żądanie przywołania bytu w tym regionie, tak jak polecenie `/summon`, i zwraca jego uchwyt. W `nbt` przekaż tag złożony NBT z dodatkowymi danymi lub pusty ciąg bajtów. | `denied`, jeśli bytu tego typu nie można przywołać lub nie pozwala na to pokojowy poziom trudności. `bad_argument` dla położenia poza światem, `nbt` z `Passengers` lub tagu, który nie jest tagiem złożonym. `bad_layout`, jeśli bajty nie tworzą pojedynczego tagu NBT. `bad_handle`, jeśli `kind` nie jest typem bytu. `stale_handle`, jeśli świat nie jest wczytany. `out_of_region`. `wrong_phase` w wywołaniu `mob_ai` oraz podczas obsługi `"player_death"`, jeśli gracz zginął podczas aktualizacji bytów w danym ticku. |
| `entity_remove(entity)` | Usuwa byt inny niż gracz, nie powodując jego śmierci ani wypadnięcia przedmiotów. | `denied` w przypadku gracza. `out_of_region`. |
| `entity_teleport(entity, to)` | Teleportuje byt z bieżącego regionu. Jeśli gracz trafia poza region, serwer przekazuje go do nowego regionu na barierze synchronizacyjnej. | `bad_argument`, jeśli położenie wypada poza światem lub kąt nie jest liczbą skończoną. `bad_handle` lub `stale_handle` dla uchwytu świata. `denied` podczas obsługi `"player_teleport"`. `out_of_region`. |
| `entity_set_velocity(entity, velocity)` | Ustawia prędkość w blokach na tick. | `bad_argument`, jeśli którakolwiek składowa prędkości nie jest liczbą skończoną lub jej wartość bezwzględna przekracza 10. `out_of_region`. |
| `entity_swing(entity, hand, kind, duration, to_self)` | Zleca wymach bez zerowania siły ataku. Główna ręka ma numer 0, druga 1. Rodzaj 0 bez animacji, 1 dla uderzenia, 2 dla pchnięcia. Czas w tickach. `to_self` pokazuje ruch również graczowi. W pierwszej połowie wcześniejszego wymachu, albo gdy przedmiot w ręce gracza na to nie pozwala, wywołanie kończy się powodzeniem bez wymachu. Wymachu nie można zakończyć wcześniej, więc długi przez połowę swojego czasu zasłania pozostałe wymachy bytu. | `bad_argument`, gdy byt nie jest żywą istotą, ręka lub rodzaj są nieznane albo czas jest ujemny. `out_of_region`. |
| `projectile_hit_entity(projectile, target, use_point, at)` | Żąda trafienia pociskiem w inny byt. Przed `projectile_hit` serwer ponownie sprawdza oba byty, ich chunki, region i ochronę. Po anulowaniu pocisk mija cel. Nic się nie dzieje, gdy pocisk nie mógłby trafić celu w locie: przedmiotu lub znacznika, gracza, którego właściciel nie może zranić, albo gdy strzała tkwi w bloku lub trójząb zadał już obrażenia. Wskazany punkt ustala miejsce zdarzenia gry przy lądowaniu, bez przesuwania pocisku i bez dodatkowego taktu jego lotu. | `bad_argument`, gdy źródło nie jest pociskiem, trafia samo w siebie lub punkt jest nieprawidłowy. `out_of_region` dla różnych światów lub punktu poza regionem. |
| `entity_damage(entity, amount, source, attacker)` | Zadaje obrażenia zgodnie z zasadami serwera, tak jak `/damage`. Parametr `source` określa typ obrażeń, a `attacker` wskazuje moba w tym regionie. Jeśli nie ma napastnika, przekaż uchwyt zerowy. Funkcja nie przypisuje obrażeń żadnemu graczowi. Jeśli jednak gracz zranił moba w ciągu ostatnich 100 ticków, zabicie moba nadal zalicza się temu graczowi. | `bad_argument`, jeśli wartość obrażeń jest ujemna lub nie jest liczbą skończoną, `source` nie wskazuje typu obrażeń albo napastnikiem jest gracz lub oswojone zwierzę mające właściciela. `out_of_region`. |
| `entity_damage_with(entity, amount, source, context)` | Dodaje do kolejki trafienie z `DamageSource`. Ustaw `damage_type` na uchwyt typu obrażeń, `direct` na bezpośrednie źródło, a `attacker` na atakującego. Flaga 512 oznacza położenie. Pozostałe flagi i `reserved` muszą być zerowe. Przekaż złożony znacznik NBT w formacie sieciowym do 4096 bajtów. Trafienie zadziała, nawet jeśli `direct` lub `attacker` już nie istnieje, jak śnieżka po własnym trafieniu. API 1.128. | `bad_argument` dla błędnego źródła, wartości lub długości. `bad_layout` dla błędnego NBT. `out_of_region`. Niedostępne w turze samego moba. |
| `entity_hurt_animation(entity, yaw, viewer, to_self)` | Dodaje do kolejki widoczne trafienie bez obrażeń ani odrzutu. Wskaż jednego odbiorcę na wywołanie albo użyj `none` dla wszystkich graczy śledzących byt. Gracz nie śledzi samego siebie, więc włącz `to_self`, aby pokazać trafienie także trafionemu graczowi. `yaw` to kierunek, z którego pada cios, w stopniach od przodu zgodnie z ruchem wskazówek zegara. Przechyla kamerę trafionego gracza, a pozostali widzą tę samą animację przy każdym kącie. | `bad_argument`, gdy byt nie jest żywą istotą lub kąt nie jest skończony. `stale_handle` dla odbiorcy, który wyszedł lub nie żyje. `out_of_region`, gdy byt lub odbiorca jest poza regionem. |
| `entity_heal(entity, amount)` | Przywraca podaną liczbę punktów zdrowia, nie przekraczając maksimum. | `bad_argument`, jeśli podana wartość jest ujemna lub nie jest liczbą skończoną. `out_of_region`. |
| `entity_add_effect(entity, effect, duration, amplifier, flags)` | Nakłada na byt efekt statusu. Parametr `duration` określa czas trwania w tickach, a -1 oznacza efekt bezterminowy. W polu `flags` wartość 1 oznacza efekt otoczenia, 2 włącza cząsteczki, a 4 włącza ikonę. | `bad_argument`, jeśli czas trwania wynosi 0 lub mniej niż -1, poziom wzmocnienia wykracza poza zakres od 0 do 255 lub ustawiono inną flagę. `out_of_region`. |
| `entity_remove_effect(entity, effect)` | Usuwa efekt statusu z bytu. | `bad_argument`, jeśli wskazany wpis nie jest efektem statusu. `out_of_region`. |
| `entity_nbt_read(entity)` | Zwraca dane NBT bytu w takiej postaci, jaką pokazuje `/data get entity`. | `out_of_region`. `budget_exceeded` po przekroczeniu 1 MiB. |
| `entity_nbt_merge(entity, nbt)` | Scala podane dane NBT z danymi bytu, tak jak `/data merge entity`. | `denied` w przypadku gracza. `bad_layout`, jeśli bajty nie tworzą pojedynczego tagu NBT, `bad_argument`, jeśli nie jest to tag złożony. `out_of_region`. `budget_exceeded` po przekroczeniu 1 MiB. |
| `entity_nbt_remove(entity, name)` | Usuwa jedno pole w chwili wprowadzenia zmiany. Na przykład `CustomName` usuwa nazwę. Kropki są częścią nazwy. Brak pola niczego nie zmienia. Przy kolejnym zapisie byt może przywrócić wartość domyślną. Usunięcie `Item` z upuszczonego przedmiotu powoduje jego zniknięcie. | `denied` dla gracza oraz dla `id`, `UUID` lub `Pos`. `bad_argument` dla pustej nazwy lub nazwy dłuższej niż 65535 bajtów. `out_of_region`. |

Próba zmiany bytu zwraca również `wrong_phase`, jeśli w danym wywołaniu nie wolno modyfikować bytów, np. podczas sprawdzania uprawnień. W wywołaniu `"mob_ai"` spośród istniejących już bytów można zmieniać tylko moba, który właśnie wykonuje akcję (zob. [Sztuczna inteligencja mobów](providers.md#mob-ai)).

Odczyt obejmuje również dane NBT graczy i zachowane klucze bytów zdefiniowanych przez wtyczki. Scalanie zachowuje UUID bytu i podobnie jak samo polecenie nie pozwala zmieniać danych graczy. W selektorach możesz używać zarejestrowanych typów, np. `@e[type=my_plugin:wisp]`. Jeśli zachowany klucz ma taką samą nazwę jak własne pole danych bytu, jego wartość trafia do tego pola, o ile akceptuje ją kodek pola.

Gdy gracz kliknie dzwon, poniższa wtyczka nakłada efekt blasku na wszystkie moby w odległości do 8 bloków od dzwonu.

```calx
import calcite.{AbiError, BlockBox, BlockPos, Entity, REGISTRY_MOB_EFFECT, RegionCtx, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "bellglow", name: "Bell glow", version: "0.1.0")
pub struct BellGlow {
    ring: Ring
}

const LIVING: u32 = 64
const PLAYER: u32 = 128

@on("player_interact_block")
pub fn ring(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let at = e.get<BlockPos>("pos") else return
    let here = try ctx.player_location(player)
    let world = World { raw: here.world }
    let clicked = try ctx.block_state_name(try ctx.block_get(world, at))
    if not clicked.starts_with("minecraft:bell") { return }
    let glowing = try ctx.id_resolve(REGISTRY_MOB_EFFECT, String("minecraft:glowing"))
    let box = BlockBox { min_x: at.x - 8, min_y: at.y - 8, min_z: at.z - 8, max_x: at.x + 8, max_y: at.y + 8, max_z: at.z + 8 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & LIVING == 0 or near.flags & PLAYER != 0 { continue }
        try ctx.entity_add_effect(Entity { raw: near.entity }, glowing, 200, 0, 0)
    }
}
```

Wtyczka wymaga uprawnień `events` i `world_write`. Jeśli dzwon stoi blisko granicy regionu, sprawdzany obszar może poza nią wykraczać. Funkcja `entities_in_box` zwraca wtedy błąd `out_of_region`.

## Obrażenia i regeneracja {#damage-and-recovery}

Wywołaj `explain_hit` w procedurze obsługi `entity_damage`, aby sprawdzić pojedyncze trafienie. Pole `amount` zdarzenia określa obrażenia przed uwzględnieniem tarczy i zbroi. Podczas odnowienia może obejmować tylko część przekraczającą próg poprzedniego trafienia.

```calx
import calcite.{AbiError, LOG_LEVEL_DEBUG, RegionCtx}
import calcite.hits.{HitDetails}
import calcite.kit.{Event}

pub fn explain_hit(ctx: RegionCtx, e: Event) ! AbiError {
    let amount = e.get<f32>("amount") else return
    let hit = try HitDetails.read(ctx)
    try ctx.log(LOG_LEVEL_DEBUG, "amount={amount} projectile={hit.projectile()} bypasses_armor={hit.bypasses_armor()}")
}
```

`HitDetails.read(ctx)` działa też w zdarzeniach `entity_death` i `player_death`. Widoczna pozycja w `origin` może pochodzić od bytu, który trafił bezpośrednio. `explicit_origin()` zwraca tylko punkt podany jawnie przy trafieniu. Oba pomijają pozycje spoza regionu wywołującego.

Mając uprawnienie `world_write`, dodaj trafienie do kolejki za pomocą `HitRequest.queue(ctx, target, amount)` z zarejestrowanym typem `damage_type`. Jeśli podasz `attacker`, musisz też wskazać byt w `direct`. Żaden z nich nie może być graczem ani zwierzęciem z właścicielem. Serwer stosuje reguły obrażeń, a trafienie nadal można anulować.

Użyj `Recovery.read(ctx, entity)` w wywołaniu regionu lub serwera, a `Recovery.live(ctx, entity)` w wywołaniu na żywo. W przypadku gracza, moba lub stojaka na zbroję `last_hurt` określa próg kolejnego trafienia i może różnić się od liczby utraconych punktów zdrowia.

Zmiana samej liczby zachowuje czas odliczania. Wyzeruj obie wartości w wywołaniu na żywo, aby natychmiast usunąć strzały i żądła tkwiące w ciele. Nie zmienia to `damage_cooldown` ani `last_hurt`. Funkcja zwraca true tylko wtedy, gdy coś się zmieniło.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.hits.{RecoveryEdit}

pub fn clear_marks(ctx: LiveCtx, entity: Entity) -> bool ! AbiError {
    let edit = RecoveryEdit {
        arrows: some(0), arrow_ticks: some(0),
        stingers: some(0), stinger_ticks: some(0),
    }
    return try edit.apply(ctx, entity)
}
```

| SDK | ABI |
|---|---|
| `HitDetails.read` | `event_damage_details` |
| `Recovery.read` | `entity_recovery` |
| `Recovery.live` | `live_entity_recovery` |
| `RecoveryEdit.apply` | `live_entity_recovery_edit` |

## Szablony bytów {#entity-templates}

`EntityTemplate.parse(ctx, text)` odczytuje do 64 KiB danych SNBT o maksymalnie 64 poziomach zagnieżdżenia. Jeśli masz już tag złożony, użyj `EntityTemplate.from_nbt(ctx, tag)`. Obie metody wyszukują typ bytu na podstawie tekstu w polu `id`. `id()` zwraca pełną nazwę, a `nbt()` nową kopię. Szablon można zachować między wywołaniami.

```calx
import calcite.{AbiError, Entity, RegionCtx, Vec3, World}
import calcite.entity_templates.{EntityTemplate}

pub fn pig(ctx: RegionCtx, world: World, at: Vec3) -> Entity ! AbiError {
    let pet = try EntityTemplate.parse(ctx, #"{id:pig,Tags:['pet']}"#)
    return try pet.spawn(ctx, world, at)
}
```

Podaj pozycję przy tworzeniu bytu. Szablony odrzucają `Pos`, `leash` i `RaidId` na najwyższym poziomie. Klucze `UUID`, `UUIDMost`, `UUIDLeast`, `Passengers`, `Riding` i `RootVehicle` są zarezerwowane na każdym poziomie, również w danych własnych. Inne odwołania, takie jak właściciel, drużyna czy wspomnienia mózgu, są kopiowane bez zmian.

`spawn` ponownie wyszukuje nazwę i uruchamia `entity_spawn` w regionie albo na serwerze z `whole_world`. Wymaga uprawnienia `world_write`. Sam identyfikator zachowuje zwykłe wartości domyślne. Odczyt nie sprawdza, czy dany typ można przywołać. Każde przyjęte żądanie rezerwuje nowy uchwyt. Świat może jeszcze odrzucić utworzenie bytu po wywołaniu.

## Byty wyświetlające i interaktywne {#displays-and-interactions}

`calcite.displays` zmienia zapisywane byty dla wszystkich graczy, którzy je widzą. Użyj `RegionCtx` lub `ServerCtx` z `whole_world`. Tworzenie i zmiany wymagają `world_write` i wchodzą w życie z końcem kroku. Dla obiektu widocznego tylko dla jednego gracza użyj obiektu wirtualnego.

`DisplayState.read` zwraca przekształcenie, oświetlenie i zawartość. Szerokość i wysokość bytu wyświetlającego decydują o tym, kiedy klient pomija jej rysowanie. W bycie interaktywnym zmieniają pole trafienia. `Interaction.read` zwraca też ostatni atak i ostatnie użycie, o ile je zapisano, każde z UUID gracza i numerem taktu gry.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayContent, DisplayEdit, DisplayState, InteractionEdit}
import calcite.kit.{Text}

pub fn label(ctx: RegionCtx, panel: Entity, button: Entity, name: String) ! AbiError {
    let current = try DisplayState.read(ctx, panel)
    let DisplayContent.Text(_, previous) = current.content else return
    var style = previous.copy()
    style.shadow = true
    try DisplayEdit { text: some(Text.plain(name)), style: some(style) }.apply(ctx, panel, 0)
    try InteractionEdit { response: some(true) }.apply(ctx, button)
}
```

Ostatni argument `DisplayEdit.apply` wyznacza nowe opóźnienie rozpoczęcia interpolacji w taktach. Serwer wysyła je do obserwatorów i pomija przy zapisie. `teleport_duration` przyjmuje od 0 do 59 taktów. `Brightness` ustawia światło bloków i nieba, każde od 0 do 15. `clear_brightness` usuwa to ustawienie i przywraca oświetlenie świata. Edytor odrzuca ujemne wymiary i czasy trwania, przekształcenia z wartościami nieskończonymi lub NaN oraz kwaterniony obrotu o zerowej długości.

`DisplayEdit.update` używa `entity_display_update`, aby umieścić w kolejce zmianę ustawień jednego istniejącego bytu wyświetlającego bez ponownego wczytywania zawartości. Wymaga `world_write`. Ten przykład zwraca poprzednie opóźnienie startu i zastępuje przekształcenie dwukrotnym skalowaniem we wszystkich osiach.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.displays.{DisplayEdit, interpolation_delay}

pub fn resize_display(ctx: RegionCtx, panel: Entity) -> i32 ! AbiError {
    let previous = try interpolation_delay(ctx, panel)
    let matrix: [f32; 16] = [
        2.0, 0.0, 0.0, 0.0,
        0.0, 2.0, 0.0, 0.0,
        0.0, 0.0, 2.0, 0.0,
        0.0, 0.0, 0.0, 1.0,
    ]
    let edit = DisplayEdit { interpolation_duration: some(10) }
    try edit.update(ctx, panel, some(0), some(matrix))
    return previous
}
```

Podaj co najmniej jedno ustawienie. Pomiń `text`, `block`, `style` i `item_display`. Jeśli używasz `matrix`, przekaż 16 wartości `f32` wierszami i pomiń `transformation`. Użyj `clear_brightness`, aby przywrócić oświetlenie świata. Ustaw `glow_color_override` na `some(-1)`, aby usunąć ustawiony kolor poświaty.

`interpolation_delay` wywołuje `entity_display_delay`, aby odczytać śledzone przez serwer opóźnienie startu w taktach jako liczbę ze znakiem. Ta wartość nie wskazuje, ile czasu pozostało po stronie klienta. Bez `start_interpolation` klient zachowuje czas startu. Zmiany `width`, `height`, `view_range`, `glow_color_override` i `teleport_duration` nie wpływają wtedy na trwającą animację. Zmiana transformacji, `billboard`, `brightness`, ustawień cienia lub `interpolation_duration` powoduje jej przeskok. Aby zmienić je w trakcie animacji, podaj `some(0)` jako opóźnienie i ustaw `interpolation_duration` na liczbę pozostałych taktów. `DisplayEdit.update` działa też na bycie wyświetlającym utworzonym w tym samym wywołaniu lub przekazanym funkcji obsługi zdarzenia `entity_spawn`. Jawne podanie opóźnienia rozpoczyna ją od nowa, nawet gdy ponownie podasz zero. Po ustawieniu `teleport_duration` poczekaj na jedną aktualizację śledzenia bytu, zanim go przesuniesz.

`entity_display_update` przyjmuje złożony tag NBT bez nazwy o rozmiarze do 4096 bajtów. Użyj nazw pól z zapisu i opcjonalnie pola `start_interpolation` typu int. `interpolation_duration`, `teleport_duration` i `glow_color_override` mają typ int. `billboard` jest ciągiem znaków. `view_range`, `shadow_radius`, `shadow_strength`, `width` i `height` to skończone, nieujemne wartości typu float. W polu `brightness` przekaż złożony tag z polami `block` i `sky` typu int lub bajt `0b`, aby usunąć ustawienie. `transformation` przyjmuje listę 16 wartości typu float ułożonych wierszami albo złożony tag z czterema listami wartości typu float. `translation` i `scale` zawierają po 3 wartości, a `left_rotation` i `right_rotation` po 4.

Dla `ItemEdit` użyj `DisplayEdit.spawn` z `DisplayKind.Item(some(stack))`. Potem możesz zmienić `item_display` i zachować stos. Scalanie komponentów przedmiotu nie gwarantuje zastąpienia całego stosu. Aby wyświetlić blok, podaj ustalony stan `BlockData`.

## Polecenia dla mobów {#mob-orders}

Wtyczka może powiedzieć mobowi, co ma zrobić, bez zastępowania jego sztucznej inteligencji. Funkcje `mob_navigate`, `mob_stop`, `mob_look_at`, `mob_set_target` i `mob_attack` działają w zdarzeniach, zadaniach i poleceniach serwera dla dowolnego moba w regionie. Wymagają uprawnienia `providers` i hosta w wersji co najmniej 1.45. Ta wtyczka wysyła żelazne golemy za graczem, który zaatakował innego gracza:

```calx
import calcite.{AbiError, BlockBox, Entity, RegionCtx, RegistryEntry, World}
import calcite.attrs.{on, plugin}
import calcite.kit.{Event}

@plugin(id: "golemguard", name: "Golem guard", version: "0.1.0", api: "1.45")
pub struct GolemGuard {
    attacked: Attacked
}

const PLAYER: u32 = 128

// Iron golems within 16 blocks go after a player who hits another player. Ones a player built don't.
@on("player_attack_entity")
pub fn attacked(ctx: RegionCtx, e: Event) ! AbiError {
    let player = e.player("player") else return
    let hit = e.get<i64>("entity") else return
    let victim = try ctx.entity_snapshot(Entity { raw: u64.wrap(hit) })
    if victim.flags & PLAYER == 0 { return }
    let world = World { raw: (try ctx.player_location(player)).world }
    let (x, y, z) = (i32.saturate(victim.x), i32.saturate(victim.y), i32.saturate(victim.z))
    let box = BlockBox { min_x: x - 16, min_y: y - 16, min_z: z - 16, max_x: x + 16, max_y: y + 16, max_z: z + 16 }
    for near in try ctx.entities_in_box(world, box) {
        if near.flags & PLAYER != 0 or try ctx.id_name(RegistryEntry { raw: near.kind }) != "minecraft:iron_golem" { continue }
        try ctx.mob_set_target(Entity { raw: near.entity }, some(try ctx.player_entity(player)))
    }
}
```

Mob wykonuje polecenie raz, gdy następnym razem podejmuje decyzje. Jego własne cele lub Brain działają dalej i mogą potem zmienić ścieżkę albo cel ataku, więc wydaj polecenie ponownie, jeśli mob ma się go trzymać. Liczy się ostatnie polecenie każdego rodzaju. Jeśli [dostawca `"mob_ai"`](providers.md#mob-ai) zastępuje lub opakowuje dany typ, polecenia z jego `act` mają pierwszeństwo przed poleceniem tego samego rodzaju wydanym tutaj.

Polecenie przepada, jeśli mob w swojej następnej turze nie podejmuje decyzji, np. z `NoAI`, lub jeśli jego chunk nie aktualizuje bytów. Czeka, dopóki działa `/tick freeze`. Byt, który nie jest mobem, zwraca `unsupported`, podobnie jak smok Endu i manekin. Mob w innym regionie zwraca `out_of_region`. To, jakie cele mob przyjmuje i co może trafić `mob_attack`, opisuje sekcja [Sztuczna inteligencja mobów](providers.md#mob-ai).

### Trasy mobów {#mob-routes}

`Route.find` podaje trasę, którą mob poszedłby do bloku, z uwzględnieniem jego rozmiaru, kosztów ścieżek i limitów. Niczego przy tym nie porusza. `Route.current` podaje trasę, którą mob właśnie idzie, a `follow` wysyła go trasą. Ta funkcja wysyła moba do bramy tylko wtedy, gdy może on dojść na odległość 2 bloków od niej, pokonując najwyżej 24 bloki:

```calx
import calcite.{AbiError, BlockPos, Entity, RegionCtx}
import calcite.routes.{Route}

pub fn send_to_gate(ctx: RegionCtx, mob: Entity, gate: BlockPos) -> bool ! AbiError {
    let route = try Route.find(ctx, mob, gate, reach: 2) else return false
    if not route.arrives or route.nodes.len() > 24 { return false }
    try route.follow(ctx, mob, speed: 1.25)
    return true
}
```

Wyszukiwanie zaczyna się tam, gdzie jest mob. Mob, który chodzi, musi stać na ziemi, być w cieczy albo na czymś jechać. Wyszukiwanie czyta tylko załadowane chunki i odwiedza najwyżej `most_nodes` bloków, tak jak wyszukiwania samego moba. Jeśli celu nie da się osiągnąć, `arrives` ma wartość false, a trasa kończy się tak blisko, jak dotarło wyszukiwanie. Wynikiem jest `none`, gdy trasy nie ma, gdy mob nie może jej teraz szukać lub gdy cel leży poza granicą świata lub w niezaładowanym chunku. Aby znaleźć trasę do bytu, podaj blok, w którym on stoi. Każde wyszukiwanie kosztuje tyle co wyszukiwanie samego moba, więc nie uruchamiaj go dla każdego moba w każdym ticku.

Trasa jest migawką. Bloki się zmieniają, a mob się porusza, więc ruszając, szuka trasy ponownie i idzie tylko wtedy, gdy nadal kończy się ona na tym samym bloku. W przeciwnym razie robi dalej to, co robił. Polecenie nie zwraca wyniku, więc odczytaj `Route.current` w późniejszym ticku, aby sprawdzić, czy mob ruszył. `follow` to polecenie tego samego rodzaju co `mob_navigate` i `mob_stop`.

`Route.start` wyszukuje trasę i wysyła moba w jednym wywołaniu, a potem zwraca, czy mob idzie. Mob rusza trasą przy powrocie z wywołania, więc odpowiedź jest pewna, o ile to samo wywołanie nie zmienia też świata na jego drodze. Wynik to false, gdy trasy nie ma, gdy cel leży poza granicą świata lub w niezaładowanym chunku lub gdy mob nie może teraz ruszyć, np. z `NoAI`. Później jego własne cele mogą znów zmienić trasę, tak jak po każdym poleceniu.

`RouteRules.read` podaje, jak mob się porusza, jakie ma limity i na co pozwalają jego trasy. `RouteEdit` zmienia to, na co pozwalają. Z `floats` trasy prowadzą po powierzchni wody zamiast po dnie. Z `opens_doors` prowadzą przez zamknięte drewniane drzwi, a z `passes_doors` przez otwarte. Ta funkcja sprawia, że trasy moba omijają wszystkie drzwi:

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.routes.{RouteEdit, RouteRules}

pub fn avoid_doors(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    let rules = try RouteRules.read(ctx, mob)
    if not rules.passes_doors { return false }
    try RouteEdit { passes_doors: some(false) }.apply(ctx, mob)
    return true
}
```

Zmiana wchodzi w życie przy powrocie z wywołania i dotyczy następnej trasy, której mob szuka. Trasa przez zamknięte drzwi ich nie otwiera. Do tego mob potrzebuje sztucznej inteligencji, która to robi, jak u osadnika, a krowa zatrzyma się przed drzwiami. Ustawienia obowiązują, dopóki mob pozostaje załadowany, i nie są zapisywane. Niektóre ustawia sama gra, np. drzwi vindicatora podczas najazdu, i zastępuje wtedy twoje.

| Funkcja | SDK | Gdzie działa |
| --- | --- | --- |
| `mob_route` | `Route.current` | wywołania `region` i `server` |
| `mob_find_route` | `Route.find` | wywołania `region` i `server` |
| `mob_navigation` | `RouteRules.read` | wywołania `region` i `server` |
| `mob_start_route` | `Route.start` | wywołania `region`, z `providers` |
| `mob_follow_route` | `Route.follow` | wywołania `region`, z `providers` |
| `mob_set_navigation` | `RouteEdit.apply` | wywołania `region`, z `providers` |

Te funkcje pojawiły się w API 1.177. Byt, który nie może wykonać `mob_navigate`, zwraca `unsupported`. Tak samo `mob_find_route`, jeśli wtyczka [wyznacza ścieżki](providers.md#pathfinding) dla typu moba, a taki mob nie idzie też żadną trasą. W wywołaniach dostawcy, np. `mob_ai`, odczyty i `mob_start_route` zwracają `wrong_phase`. W zdarzeniu w środku tury moba, np. przy zadawanych przez niego obrażeniach, mogą zwrócić `conflict`. Wtedy zapytaj z zadania w następnym ticku.

### Zachowanie mobów {#mob-behavior}

`Behavior.read` podaje, czy mob działa samodzielnie, czy znika na poziomie pokojowym, czy stoi w świetle dnia i jak obraca głowę. `BehaviorEdit` zmienia dwie pierwsze rzeczy. Ta funkcja zatrzymuje moba na miejscu i zachowuje go na poziomie pokojowym:

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.mob_behavior.{Behavior, BehaviorEdit, Peaceful}

pub fn park(ctx: RegionCtx, mob: Entity) -> bool ! AbiError {
    if not (try Behavior.read(ctx, mob)).acts { return false }
    try BehaviorEdit { acts: some(false), peaceful: some(Peaceful.Stays) }.apply(ctx, mob)
    return true
}
```

Mob, który nie działa, nie wykonuje celów ani poleceń i nie szuka ścieżek. Nadal się porusza, gdy ktoś go popchnie lub uderzy albo gdy spada, czego nie robi mob z `NoAI`, i unosi się na wodzie, jeśli robiłyby to jego cele. Oba wybory zapisują się razem z mobem i obowiązują, dopóki wtyczka ich nie cofnie. `Peaceful.ByType` przywraca zachowanie jego typu.

`in_daylight` to test, którym gra podpala nieumarłych: jasno przy oczach moba, pod gołym niebem, sucho i poza sypkim śniegiem. Pomija losowość każdego ticka i dotyczy każdego moba w takim miejscu, nawet takiego, który nigdy nie płonie.

`mob_look` to `mob_look_at` z wybraną przez ciebie prędkością. `turn` określa, o ile stopni głowa obraca się w każdym ticku, a `tilt`, o ile najwyżej unosi się lub opuszcza, oba od 0 do 180. `head_turn` i `head_tilt` to wartości, których mob używa sam.

| Funkcja | SDK | Gdzie działa |
| --- | --- | --- |
| `mob_behavior` | `Behavior.read` | wywołania `region` i `server` |
| `mob_set_behavior` | `BehaviorEdit.apply` | wywołania `region`, z `providers` |
| `mob_look` | `ctx.mob_look` | wywołania `region`, z `providers` |

Te funkcje też pojawiły się w API 1.177. Byt, który nie jest mobem, zwraca `unsupported`, podobnie jak smok Endu i manekin. W wywołaniach dostawcy `mob_behavior` zwraca `wrong_phase`.

## Wyposażenie mobów {#mob-equipment}

`WornEquipment.read` odczytuje wyposażenie żywej istoty innej niż gracz, także stojaka na zbroję lub manekina. W instancji live użyj `live`. Przedmioty są niezależnymi kopiami. `ItemEquipment.read` uwzględnia zmiany stosu. Dla nowego przedmiotu użyj `ItemEquipment.defaults(ctx, id)`. Przy braku preferencji `preferred_slot()` wybiera główną rękę. Przykład zlicza pasujące modyfikatory, także ukryte. Liczba ta nie określa wartości pancerza. Lista pokazuje też modyfikatory, które nie zadziałają: późniejszy z tym samym atrybutem i ID zastępuje wcześniejszy, a zepsuty przedmiot nie stosuje żadnego.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{ItemEquipment, Slot, WornEquipment}

pub fn boot_modifiers(ctx: RegionCtx, entity: Entity) -> usize ! AbiError {
    let gear = try WornEquipment.read(ctx, entity)
    let boots = try gear.item(ctx, Slot.Feet) else return 0
    let stats = try ItemEquipment.read(ctx, boots)
    return stats.for_attribute("minecraft:armor", some(Slot.Feet)).len()
}
```

Użyj `ModifierEdits`, aby zmienić kilka modyfikatorów w niezależnej kopii przedmiotu typu `ItemEdit`. Przykład usuwa poprzednią premię do pancerza, jeśli istnieje, i dodaje jeden punkt pancerza w slocie na buty. Operacja kończy się błędem, jeśli dla `armor` istnieje już `trail:boots`. Aby zmienić ekwipunek, zapisz przedmiot z powrotem w osobnym kroku.

```calx
import calcite.{AbiError, RegionCtx}
import calcite.equipment.{EquipmentModifier, ModifierDisplay, ModifierEdits}
import calcite.items.{ItemEdit, Modifier}

pub fn upgrade_boot_bonus(ctx: RegionCtx, item: mut ItemEdit) -> bool ! AbiError {
    let bonus = Modifier { attribute: "armor", id: "trail:boots", amount: 1.0, slot: "feet" }
    let edits = ModifierEdits {
        remove: [(String("armor"), String("trail:old_boots"))],
        insert: [EquipmentModifier { modifier: bonus, display: ModifierDisplay.Default }],
    }
    return try edits.apply(ctx, mut item)
}
```

Każdy wpis identyfikuje para złożona z atrybutu i ID modyfikatora. Nazwy bez przestrzeni nazw oraz nazwy zaczynające się od `:` używają `minecraft`. Różne atrybuty mogą mieć ten sam identyfikator. `insert` dopisuje nowe wpisy na końcu w podanej kolejności. `update` wymaga istniejącej pary i zmienia wartość, działanie oraz slot, zachowując sposób wyświetlania i pozycję na liście. `ItemEdit.modifier` nadal pozwala dodać lub zaktualizować jeden wpis.

`remove` przyjmuje pary. `remove_slots` usuwa w całości każdy wpis, który dotyczy przynajmniej jednego z wybranych slotów. `any` obejmuje wszystkie sloty, `hand` obie ręce, a `armor` uwzględnia tułów i pomija siodło. Kolejność pozostałych wpisów zostaje zachowana. Zmiany pojedynczych wpisów są odrzucane, jeśli pary się powtarzają, aktualizacja dotyczy wpisu usuwanego przez wybór slotu lub w oczekującym wpisie albo jego ustawieniach wyświetlania jest nieznane pole. Użyj samego `replace`, aby podać uporządkowaną listę, usunąć duplikaty lub wyczyścić wszystkie modyfikatory za pomocą `some([])`. Dostępne są tryby wyświetlania `Default`, `Hidden` i `Override(Tag)` z własnym tekstem i opcjonalnym stylem.

`apply` najpierw sprawdza cały przedmiot po zmianach. W razie błędu poprzednie zmiany pozostają nienaruszone. Zwraca true tylko wtedy, gdy zmienia się wynikowa lista. Pusta zmiana, usuwanie bez dopasowań lub równoważna lista zwracają false i zachowują odziedziczone wartości oraz oczekujące zmiany.

`MobEquipment.read(ctx, mob)` tworzy migawkę zapisanego wyposażenia moba i podstawowych szans na jego upuszczenie. Użyj `RegionCtx` lub `ServerCtx` z uprawnieniem `whole_world`. Dane bytu muszą zmieścić się w 1 MiB. To losowanie nie dotyczy graczy, stojaków na zbroję ani manekinów. `occupied()` wylicza zajęte miejsca w kolejności używanej przez grę, najpierw obie ręce, potem zbroję od stóp do głowy, pancerz tułowia i siodło. `item(ctx, slot)` zwraca niezależną kopię przedmiotu lub `none`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.equipment.{MobEquipment, Slot}

pub fn keep_sword(ctx: RegionCtx, mob: Entity) ! AbiError {
    var gear = try MobEquipment.read(ctx, mob)
    let hand = try gear.item(ctx, Slot.MainHand) else return
    if hand.item_id() != "minecraft:iron_sword" { return }
    try gear.set_drop_chance(Slot.MainHand, 2.0f32)
    try gear.apply(ctx)
}
```

Przy podstawowej szansie `0` gra pomija zwykłe losowanie wyposażenia. Dla wartości do `1` włącznie zabicie musi zostać przypisane graczowi, a przedmiot może ulec uszkodzeniu. Powyżej `1` udział gracza nie jest wymagany, a przedmiot zachowuje dotychczasowe uszkodzenia. Zaklęcia, klątwa znikania i własne reguły łupów moba nadal mogą wpływać na wynik. Ta szansa decyduje też o tym, czy mob upuści dotychczasowy przedmiot, gdy podniesie lepszy. Przy `0` stary przedmiot ulega zniszczeniu.

Używaj skończonych wartości nieujemnych. `set_drop_chance(slot)` przywraca wartość domyślną `0.085`. Dla każdego miejsca liczy się ostatnia zmiana. `apply(ctx)` dodaje do kolejki jedną operację scalania z uprawnieniem `world_write`, obejmującą tylko zmienione szanse. Odczytaj wynik w późniejszym wywołaniu zwrotnym. Instancja na żywo używa `MobEquipment.live(ctx, mob)` i `apply_live(ctx)` do natychmiastowego wprowadzenia zmian.

Oba wywołania ponownie odczytują dane moba. Jeśli w którymkolwiek edytowanym miejscu zmienił się przedmiot, liczba sztuk lub komponenty, cała operacja kończy się błędem `STATUS_CONFLICT`. W regionie wyposażenie może się jeszcze zmienić między sprawdzeniem a wykonaniem operacji scalania z kolejki.

`EquipmentEdit.live(ctx, entity)` zapisuje świat, UUID, typ i zachowane wyposażenie żywej istoty innej niż gracz. W tym przykładzie strażnik dostaje hełm i miecz w jednej operacji.

```calx
import calcite.{AbiError, Entity, LiveCtx}
import calcite.equipment.{EquipmentEdit, Slot}
import calcite.items.{new_item}

pub fn equip_guard(ctx: LiveCtx, guard: Entity) -> bool ! AbiError {
    var gear = try EquipmentEdit.live(ctx, guard)
    gear.set(Slot.Head, some(try new_item("minecraft:iron_helmet")))
    gear.set(Slot.MainHand, some(try new_item("minecraft:iron_sword")))
    return try gear.apply(ctx, true)
}
```

Użyj `set`, aby edytować dowolne z ośmiu miejsc. Przekaż `none`, aby je opróżnić. `replace_armor` przyjmuje `ArmorContents` i zastępuje zawartość czterech miejsc od stóp do głowy. `clear_armor()` opróżnia te cztery miejsca, a `clear()` wszystkie osiem.

`apply` (`live_equipment_apply`) sprawdza, czy świat, UUID i typ nadal się zgadzają. Porównuje zapisane przedmioty tylko w edytowanych miejscach. Konflikt lub nieobsługiwany stos powoduje błąd. Metoda od razu wprowadza wszystkie zmiany albo pozostawia całe wyposażenie bez zmian. Zwraca `true`, jeśli coś się zmieniło, i `false`, jeśli wszystko już się zgadzało.

Domyślna wartość `quiet` to `false`. Przekazanie `true` wycisza tylko dźwięki zakładania wyposażenia, które wywołałaby ta operacja. O tym, co pasuje do danego miejsca, decydują zwykłe reguły poleceń. Mob może nie używać przedmiotu. Szansa na jego upuszczenie pozostaje bez zmian.

## Stojaki na zbroję {#armor-stands}

`ArmorStand.read(ctx, stand)` zwraca obroty sześciu części ciała, w tym niezerowe wartości domyślne dla rąk i nóg, oraz flagi `small`, `arms`, `base_plate`, `visible` i `marker`. Użyj `RegionCtx` lub `ServerCtx` z uprawnieniem `whole_world`. Zmiany wymagają `world_write`.

```calx
import calcite.{AbiError, Entity, RegionCtx}
import calcite.armor_stands.{StandEdit, StandLock, StandRotation}
import calcite.equipment.{Slot}

pub fn raise_arm(ctx: RegionCtx, stand: Entity) ! AbiError {
    var edit = StandEdit { arms: some(true), right_arm: some(StandRotation { x: -75.0 }) }
    try edit.set_lock(Slot.MainHand, StandLock.RemoveOrReplace, true)
    try edit.apply(ctx, stand)
}
```

Podaj skończone wartości kątów w stopniach. Dla każdej wskazanej części ciała ustawiane są wszystkie trzy kąty. Pominięte osie przyjmują wartość zero. Pozostałe części ciała i wyposażenie nie zmieniają się. Aby utworzyć nowy stojak, użyj `edit.spawn(ctx, world, at)`. Odczytaj go lub edytuj w kolejnym wywołaniu. Pełne obroty są pomijane, więc 405 zostanie odczytane jako 45.

`state.locked(slot, lock)` sprawdza konkretną blokadę miejsca na przedmiot w dłoni lub na element zbroi. `Disabled` pomija to miejsce przy wyborze miejsca na przedmiot. `Add` uniemożliwia zajęcie pustego miejsca, a `RemoveOrReplace` chroni zajęte miejsce. Ukryte ręce i tryb znacznika również wpływają na interakcję gracza ze stojakiem. Polecenia nadal mogą zmieniać wyposażenie. Dozowniki sprawdzają tylko `Disabled`, a ta blokada nie zatrzymuje przedmiotu w głównej ręce: użyj do tego `RemoveOrReplace`. Przekaż `false` do `set_lock`, aby usunąć blokadę. Zmień wszystkie blokady w jednej edycji, ponieważ są zapisane w jednej liczbie. Druga edycja w tym samym wywołaniu wychodzi od starych blokad i cofa zmiany blokad z pierwszej.

## Własne typy bytów {#custom-entity-types}

Gdy wtyczka [zarejestruje](registries.md) własny typ bytu, możesz przywoływać byty tego typu funkcją `entity_spawn`. Możesz też użyć polecenia `/summon`, jeśli typ ma ustawioną flagę `summonable`. Taki byt ma położenie, orientację, tagi i wszystkie pozostałe właściwości wspólne dla bytów. Jego rozmiar zależy od typu i może wynosić nawet 0 × 0. Byt pozostaje w miejscu, chyba że jego typ ma [funkcję zwrotną `physics`](registries.md#callbacks), która porusza nim w każdym ticku. Przy zapisie zachowuje wszystkie klucze, których serwer nie odczytuje, w tym klucze wtyczki.

Klient, który zna własny typ bytu dzięki [mapowaniu rejestrów](raw-packets.md#registry-remapping), otrzymuje ten typ. Pozostali klienci widzą standardowy typ wskazany przez `template`, który serwer wysyła w pakiecie `add_entity`. Jeśli nie podano szablonu, ci klienci nie widzą bytu. Bez uprawnienia `modded_clients` wartości `width`, `height` i `eye_height` muszą być takie same jak w szablonie, inaczej rejestracja zwróci `bad_argument`. Własne pole `data` na pozycji objętej szablonem musi korzystać z tego samego serializatora co pole szablonu o tym indeksie. Serwer nie wysyła pól spoza szablonu klientom bez modyfikacji. W zapisie pozostaje identyfikator własnego typu.

### Moby {#mobs}

Typ, którego definicja ma klucz `mob`, jest mobem: jednym ze standardowych, ale z własnym typem, własnymi wartościami i własnymi łupami. Chodzi, walczy, rozmnaża się, otrzymuje efekty, nosi zbroję i jest zapisywany tak jak mob, na którym się opiera.

```calx
import calcite.attrs.{entity, plugin}

@plugin(id: "brutes", name: "Brutes", version: "0.1.0")
pub struct Brutes {
    brute: Brute
}

@entity("brutes:brute")
pub struct Brute {
    pub mob: String = #"{base:'minecraft:zombie',attributes:{'minecraft:max_health':100.0d,'minecraft:scale':1.5d},experience:40,name:'Brute'}"#
}
```

`/summon brutes:brute` tworzy takiego moba, podobnie jak `entity_spawn`. Klucz `mob` jest dostępny od wersji 1.48 API. Starszy serwer nadal wczyta wtyczkę, ale pominie `mob` i utworzy zwykły byt. Jeśli wtyczka nie może tak działać, sprawdź podczas wczytywania, czy `ctx.abi_version()` wynosi co najmniej `0x10030`, czyli 1.48.

| Klucz w `mob` | Znaczenie |
| --- | --- |
| `base` | Mob, na którym się opiera: `minecraft:zombie`, `minecraft:skeleton`, `minecraft:spider`, `minecraft:cow`, `minecraft:pig` lub od API 1.51 `minecraft:sheep`, `minecraft:chicken`, `minecraft:wolf`, `minecraft:creeper`, `minecraft:enderman` albo `minecraft:iron_golem`. Od API 1.55 także `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex`, `minecraft:squid`, `minecraft:glow_squid`, `minecraft:dolphin` i `minecraft:guardian`. |
| `attributes` | Wartości bazowe atrybutów (domyślnie takie jak u moba bazowego). Mob zaczyna z pełnym zdrowiem. `minecraft:scale` nadaje mu inny rozmiar, który widzą też klienci bez modyfikacji. Serwer odrzuca atrybut, którego nie ma mob bazowy ani nie daje cel z `goals`, oraz wartość spoza zakresu. |
| `experience` | Doświadczenie za zabicie go przez gracza, najwyżej 1 000 000 (domyślnie takie jak u moba bazowego). |
| `name` | Jego nazwa, gdy klient nie ma tłumaczenia dla tego typu. |
| `goals` | Co robi: `'base'` (domyślnie), `'none'` lub [lista celów](#goals-of-its-own). |
| `sounds` | Jak brzmi: `ambient`, `hurt`, `death` i `step`, każdy to ID dźwięku lub `'none'` (domyślnie takie jak u moba bazowego), oraz `ambient_interval`, ile ticków co najmniej milczy po dźwięku otoczenia. ID spoza `minecraft:` słyszą gracze, których paczka zasobów je zawiera. Od API 1.51. |
| `spawns` | Gdzie [pojawia się sam](#spawning-by-itself) (domyślnie nigdzie). Od API 1.53. |

Oprócz `mob` taki typ może mieć `callbacks` (tylko `interact`), `category`, `summonable`, te same wartości `width`, `height` i `eye_height` co mob bazowy oraz [`template` i `data`](#what-its-shown-as). Rejestracja z innym kluczem, także wewnątrz `mob`, zwraca `bad_argument`.

- **Za co jest uważany:** za moba bazowego. Żelazny golem atakuje moba opartego na zombie, a osadnik zabity przez takiego moba może zmienić się w osadnika zombie. Należy do każdego tagu typów bytów, do którego należy mob bazowy, a paczka danych może dodać go do kolejnych.
- **Selektory i predykaty** kierują się jego własnym typem: `@e[type=zombie]` nie znajduje moba opartego na zombie.
- **Cele, ścieżki i AI:** [`goal_add`, `goal_remove`, `goal_move`](providers.md#mob-goals), [`path_malus_set`](providers.md#path-costs) oraz rejestracje dostawców `"mob_ai"`, `"pathfinding"` i `"combat"` przyjmują jego ID, a rejestracje `"physics"` nie. Typ musi być już zarejestrowany, więc jego część umieść we wtyczce przed nimi. Zmiany dotyczące moba bazowego nie zmieniają jego.
- **Gdy użyje go gracz,** robi to samo co mob bazowy, chyba że interakcję obsłuży jego [funkcja zwrotna `interact`](registries.md#callbacks). Jedno kliknięcie może wywołać ją dla głównej ręki, a potem dla drugiej, więc sprawdzaj `hand`.
- **Łupy** pochodzą z tabeli łupów `<namespace>:entities/<path>`, jeśli ma ją paczka danych wtyczki lub świata, a w przeciwnym razie z tabeli moba bazowego.
- **Pozostaje tym, czym jest.** Woda, sypki śnieg i pioruny nie zmieniają go w innego moba, nie wzywa posiłków i nie pojawia się na grzbiecie innego moba. Rozmnaża się tylko z mobami własnego typu.
- **Limity mobów** liczą go w jego `category` (domyślnie takiej jak u moba bazowego). Sam pojawia się tylko tam, gdzie wskazuje [`spawns`](#spawning-by-itself).
- **Klienci** widzą jego [`template`](#what-its-shown-as) (domyślnie moba bazowego), chyba że znają ten typ dzięki mapowaniu rejestrów.

Wywołania i rejestracje przyjmujące jego ID oraz funkcja zwrotna `interact` są dostępne od API 1.49.

Atrybuty są zapisywane z każdym mobem, więc zmieniona definicja dotyczy tylko mobów utworzonych później.

### Własne cele {#goals-of-its-own}

`goals` może wymieniać cele z gry vanilla. Mob ma wtedy tylko je i żadnego z celów moba bazowego:

```calx
@entity("brutes:bull")
pub struct Bull {
    pub mob: String = #"{base:'minecraft:cow',goals:[
        {goal:'FloatGoal',priority:0},
        {goal:'MeleeAttackGoal',priority:1,speed:1.5d},
        {goal:'WaterAvoidingRandomStrollGoal',priority:5},
        {goal:'HurtByTargetGoal',priority:1},
        {goal:'NearestAttackableTargetGoal',priority:2}
    ]}"#
}
```

Każdy ma `priority` od 0 do 1000 (najniższy idzie pierwszy) oraz te klucze:

| Cel | Klucze i wartości domyślne |
| --- | --- |
| `FloatGoal`, `RandomLookAroundGoal` | Brak. Bez `FloatGoal` mob tonie. |
| `WaterAvoidingRandomStrollGoal` | `speed` 1; `chance` 0.001, jak często idzie w dowolne miejsce zamiast na ląd |
| `LookAtPlayerGoal` | `distance` 8; `chance` 0.02 |
| `PanicGoal` | `speed` 1.25 |
| `MeleeAttackGoal` | `speed` 1; `follow_unseen` false. Daje mobowi `minecraft:attack_damage`, 2, gdy mob bazowy go nie ma. Nie na creeperze, którego ciosy nic nie robią. |
| `AvoidEntityGoal` | `target` `minecraft:player`; `distance` 6; `speed` 1; `near_speed` 1.2, prędkość w odległości do 7 bloków |
| `TemptGoal` | `items`, tag z tym, za czym moby z vanilla chodzą lub co jedzą, np. `#minecraft:wolf_food` (domyślnie jedzenie moba bazowego, jeśli jest zwierzęciem); `speed` 1.2. Daje mobowi `minecraft:tempt_range`, 10, gdy mob bazowy go nie ma. |
| `BreedGoal` | `speed` 1. Tylko na krowie, świni, owcy, kurczaku lub wilku. |
| `FollowParentGoal` | `speed` 1.1. Tylko na krowie, świni, owcy, kurczaku lub wilku. |
| `HurtByTargetGoal` | `alert` false, czy dołączają inne moby tego rodzaju |
| `NearestAttackableTargetGoal` | `target` `minecraft:player`; `interval` 10; `must_see` true |

`target` to `minecraft:player` lub jeden z mobów z vanilla i nigdy nie obejmuje własnego typu moba. Prędkości mnożą jego szybkość ruchu, najwyżej przez 3. Cele działają bez wywoływania wtyczki, a `goal_add`, `goal_remove` i `goal_move` działają obok nich, z nazwami podanymi tutaj. `goals` jest dostępne od API 1.50.

Ograniczenia: `distance` wynosi od 1 do 64, `interval` od 0 do 1200 ticków, a `chance` od 0 do 1. Typ może mieć najwyżej 32 cele. Typ, który przekracza któreś z nich, nie zostanie zarejestrowany: `bad_argument`.

Mob oparty na dręczycielu, fantomie, ghaście, kałamarnicy lub świecącej kałamarnicy porusza się tylko dzięki celom moba bazowego, więc jego `goals` to `'base'` albo `'none'`. Mob oparty na delfinie lub strażniku nie może mieć `FloatGoal`, `WaterAvoidingRandomStrollGoal` ani `PanicGoal`, które są dla mobów chodzących.

### Jak widzą go klienci {#what-its-shown-as}

Klient, który nie zna typu, widzi jego `template`: moba bazowego albo innego moba z vanilla, którego podasz.

```calx
@entity("brutes:lurker")
pub struct Lurker {
    pub mob: String = #"{base:'minecraft:guardian'}"#
    pub template: String = "minecraft:zombie"
}
```

Dla serwera to nadal mob bazowy i ma jego rozmiar, więc wybierz moba podobnej wielkości. Klient widzi nazwę, zdrowie, efekty, ogień, ekwipunek i śmierć, a także to, że mob jest młody, jeśli oba mogą takie być. Nie widzi tego, co ma tylko mob bazowy, na przykład obroży wilka lub promienia strażnika. Smok Endu nie może być `template`, podobnie jak nic, co nie jest mobem.

`data` daje mobowi własne wartości, które serwer wysyła tylko klientom znającym typ. Zapisuje się je jak w [przykładzie zwykłego typu](registries.md#callbacks), ale ich `index` jest liczony dalej od ostatniego w mobie bazowym:

| Mob bazowy | Pierwszy `index` |
| --- | --- |
| `minecraft:skeleton`, `minecraft:spider`, `minecraft:iron_golem`, `minecraft:blaze`, `minecraft:phantom`, `minecraft:ghast`, `minecraft:vex` | 17 |
| `minecraft:squid`, `minecraft:guardian` | 18 |
| `minecraft:sheep`, `minecraft:creeper`, `minecraft:enderman`, `minecraft:glow_squid` | 19 |
| `minecraft:zombie`, `minecraft:cow`, `minecraft:chicken`, `minecraft:dolphin` | 20 |
| `minecraft:pig` | 21 |
| `minecraft:wolf` | 25 |

Mob zapisuje je według nazw w `calcite:data` w swoich danych NBT. `entity_nbt_merge` z `{"calcite:data":{"brutes:mood":2}}` zmienia jedną z nich. Jeśli wartości brakuje lub nie pasuje do kodeka, obowiązuje domyślna. Kodeki, które potrzebują rejestrów serwera, takie jak `item` i `text`, są odrzucane.

`data` i `template` inny niż mob bazowy są dostępne od API 1.55.

### Samoistne pojawianie się {#spawning-by-itself}

`spawns` wymienia biomy, w których mob pojawia się sam, tak jak moby z vanilli:

```calx
@entity("brutes:boar")
pub struct Boar {
    pub mob: String = #"{base:'minecraft:pig',spawns:[
        {biomes:'#minecraft:is_forest',weight:10,min:2,max:4},
        {biomes:['minecraft:plains','minecraft:meadow'],weight:3}
    ]}"#
}
```

| Klucz | Znaczenie |
| --- | --- |
| `biomes` | Biom, tag biomów z `#` na początku albo ich lista. To, czego nie ma w świecie, jest pomijane. |
| `weight` | Jak często jest tam wybierany spośród mobów swojej `category`, od 1 do 10 000. Świnia z vanilli ma na równinach 10. |
| `min`, `max` | Ile pojawia się w grupie, od 1 do 64 (domyślnie 1, a dla `max` tyle co `min`). Poza nowymi chunkami grupa kończy się na największej liczbie moba bazowego, zwykle 4. |

- **Światło, podłoże i miejsce** są takie jak u moba bazowego: oparty na zombie potrzebuje ciemności, a oparty na krowie trawy i światła. Jego `scale` nie jest brana pod uwagę.
- **Jego `category`** decyduje, jak często następuje próba. `monster` może pojawić się w każdym ticku, a `creature` w nowych chunkach i potem co 400 ticków. Nic z `misc`, kategorii żelaznego golema, nie pojawia się samo, więc typ oparty na nim potrzebuje innej `category`. Jeśli jest inna niż u moba bazowego, decyduje też o tym, czy zostaje: `creature` zostaje, a każdy inny znika, gdy w pobliżu nie ma gracza.
- **Struktury** z własnymi mobami, na przykład forteca w Netherze, dostają tylko te moby.

Typ może mieć najwyżej 32 wpisy. Typ z wartością spoza zakresu albo bez flagi `summonable` nie zostanie zarejestrowany: `bad_argument`. `spawns` jest dostępne od API 1.53.

### Jaja przywołujące i spawnery {#spawn-eggs-and-spawners}

Od Calcite 1.2 jaja przywołujące, spawnery i spawnery prób przyjmują ID typów twojej wtyczki z ustawioną flagą `summonable` tak samo jak ID typów z vanilli. Pozostałe typy się nie pojawiają.

```
/give @s pig_spawn_egg[entity_data={id:"brutes:brute"}]
/setblock ~ ~ ~ spawner{SpawnData:{entity:{id:"brutes:brute"}}}
```

- **Mob** pojawia się tam, gdzie pojawiłby się mob bazowy: oparty na zombie potrzebuje przy spawnerze ciemności, a na trybie pokojowym jego jajo nic nie robi. Każdy inny typ potrzebuje tylko miejsca na swój rozmiar.
- **`MaxNearbyEntities`** liczy byty jego własnego typu, a nie typu bazowego.
- **Środkowy przycisk myszy** daje graczowi w trybie kreatywnym jajo moba bazowego z własnym ID moba.
- **Klienci vanilla** otrzymują moba bazowego albo `template`, a gdy nie ma żadnego z nich, `minecraft:marker`. Jajo ma wtedy ID typu w `custom_data` pod kluczem `"calcite:entity"`. Ten klucz należy do serwera, więc nie ustawiaj go.
- **Bez twojej wtyczki** spawner zachowuje typ i czeka, a jajo traci go i odtąd jest zwykłym jajem.

### Gdy wtyczka nie jest wczytana {#while-the-plugin-isnt-loaded}

Jeśli wtyczka z jakiegokolwiek powodu nie jest wczytana, zapisane byty jej typów pozostają w zapisie świata. Nie ma ich w samym świecie: gracze ich nie widzą, selektory ich nie znajdują, a limity mobów ich nie uwzględniają. Wracają razem z wtyczką, ze wszystkim, co miały.

- **Pasażerowie:** to, co jechało na takim bycie, wraca na nim. Jeśli sam byt jechał na czymś innym, wraca obok.
- **Zmienione typy:** każdy byt staje się tym, co wtyczka rejestruje wtedy pod jego identyfikatorem. Mob zachowuje zapisane zdrowie i atrybuty, a zwykły byt wszystkie swoje klucze. Byty o identyfikatorze, którego już nie rejestrujesz, pozostają w zapisie.

Zobacz też [opis funkcji API dla bytów](api/entity.md).
