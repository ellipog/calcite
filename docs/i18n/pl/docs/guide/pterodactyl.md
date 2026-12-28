---
title: Szablon (egg) dla paneli Pterodactyl i Pelican
description: Uruchom serwer Minecraft z Calcite w panelu Pterodactyl lub Pelican. Zaimportuj szablon, utwórz serwer, wybierz wersję i ją aktualizuj.
---

# Szablon (egg) dla paneli Pterodactyl i Pelican

Dzięki szablonowi Calcite panel Pterodactyl lub Pelican instaluje serwer, uruchamia go i zatrzymuje oraz pokazuje jego konsolę. Potrzebujesz panelu z działającym węzłem (node) i konta administratora. Jeśli panel prowadzi firma hostingowa, poproś ją o zaimportowanie szablonu.

Te kroki sprawdziliśmy w panelach Pterodactyl 1.15.3 i 2.0.0 oraz Pelican 1.0.1.

## 1. Zaimportuj szablon {#1-import-the-egg}

| Panel | Szablon | Miejsce w części administracyjnej |
| --- | --- | --- |
| Pterodactyl 2 | [Szablon dla Pterodactyl](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Eggs, potem Import egg |
| Pterodactyl 1 | [Szablon dla Pterodactyl](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pterodactyl/egg-calcite.json) | Nests, potem Import Egg. Wybierz grupę (nest), na przykład Minecraft |
| Pelican | [Szablon dla Pelican](https://raw.githubusercontent.com/ellipog/calcite/main/docker/eggs/pelican/egg-calcite.json) | Eggs, potem Import, potem URL |

W panelu Pterodactyl zapisz szablon jako plik i wybierz ten plik. W panelu Pelican wklej adres szablonu.

## 2. Utwórz serwer {#2-create-the-server}

1. Utwórz serwer w części administracyjnej. Wybierz właściciela, węzeł i port, który panel nazywa allocation.
2. Wybierz szablon Calcite.
3. W polu **Calcite build** wpisz `release`, aby zainstalować najnowsze stabilne wydanie, albo zostaw `latest`, aby zainstalować najnowsze nocne. Różnice opisuje sekcja [Nocne i stabilne wydania](start.md#nightlies-and-stable-releases).
4. Ustaw limity pamięci, dysku i CPU. 100% CPU to jeden wątek, a w panelu Pterodactyl 0 oznacza brak limitu.
5. Utwórz serwer. Panel pobierze wtedy Calcite i go zainstaluje.

## 3. Uruchom serwer {#3-start-it}

1. Otwórz serwer i naciśnij Start.
2. Za pierwszym razem panel pokaże umowę EULA Minecrafta. Jeśli ją akceptujesz, naciśnij I Accept, a serwer się uruchomi.
3. Gdy w konsoli pojawi się `Done`, dołącz w Minecrafcie, podając adres węzła i port serwera, na przykład `203.0.113.5:25565`.
4. Aby używać poleceń w grze, wpisz w konsoli panelu `op` i nazwę swojego gracza.

Przycisk Stop zapisuje świat i zatrzymuje serwer. Polecenie `restart` w konsoli uruchamia go ponownie, a [gracze pozostają połączeni](../hosting.md#hot-restarts).

## Zaktualizuj serwer {#update-it}

1. Zrób kopię zapasową serwera i zatrzymaj go.
2. Jeśli chcesz zmienić wersję, ustaw **Calcite build** w zakładce Startup.
3. Zainstaluj serwer ponownie w zakładce Settings.
4. Uruchom go.

Ponowna instalacja zastępuje program, a zachowuje świat, ustawienia i wtyczki.

## Zmień ustawienia {#change-the-settings}

Zmień `server.properties` i `calcite.properties` w zakładce Files i uruchom serwer ponownie. Ustawienia opisuje poradnik [Konfiguracja](configuration.md). Port pochodzi z panelu: szablon zapisuje go w `server.properties` przy każdym uruchomieniu.

Sekcja [Docker](docker.md#pterodactyl-and-pelican) opisuje wszystkie zmienne szablonu, restarty na gorąco do nowej wersji i automatyczne aktualizacje.
