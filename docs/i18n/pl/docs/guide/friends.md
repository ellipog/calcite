---
title: Serwer Minecraft dla znajomych
description: Uruchom serwer Minecraft na własnym komputerze i zaproś znajomych, w tej samej sieci Wi-Fi lub przez internet po przekierowaniu portu. Sprawdź też, co zrobić, gdy nie mogą dołączyć.
---

# Serwer Minecraft dla znajomych

Możesz uruchomić serwer Minecraft na własnym komputerze i grać na nim ze znajomymi. Jak go zainstalować, przeczytasz w poradniku [Pierwsze kroki](start.md). Jeśli grasz na komputerze, na którym działa serwer, połączysz się z nim pod adresem `localhost`. Znajomi potrzebują adresu tego komputera, a zapora sieciowa i router muszą przepuszczać połączenia. Każdy gracz potrzebuje gry Minecraft: Java Edition w wersji, którą serwer wyświetla przy uruchamianiu. Jeśli w `server-port` masz inny port niż 25565, użyj go w kolejnych krokach i dopisz go po adresie, np. `192.168.1.20:25570`.

## W tej samej sieci {#on-the-same-network}

1. Sprawdź adres komputera. Znajdziesz go w instalatorze. Możesz też w systemie Windows uruchomić `ipconfig` i odszukać pole „Adres IPv4”, a w Linuksie użyć `hostname -I`. Adres często zaczyna się od `192.168.`
2. Zezwól w zaporze na połączenia z serwerem. Przy pierwszym uruchomieniu serwera Windows zapyta o zgodę. Zezwól na dostęp w sieciach prywatnych. Jeśli w Linuksie masz włączoną zaporę, wykonaj odpowiednie dla niej polecenie.

   ```sh
   sudo ufw allow 25565/tcp
   ```

   ```sh
   sudo firewall-cmd --permanent --add-port=25565/tcp && sudo firewall-cmd --reload
   ```

3. Poproś znajomego, żeby w Minecrafcie wybrał „Tryb wieloosobowy”, a potem „Dodaj serwer” i wpisał ten adres.

## Przez internet {#over-the-internet}

Router musi kierować połączenia z Minecrafta do komputera, na którym działa serwer. Służy do tego przekierowanie portów. Wygląd ustawień zależy od routera, ale kroki są takie same.

1. W ustawieniach routera przypisz komputerowi stały adres w sieci lokalnej. Ta opcja często nosi nazwę „Rezerwacja DHCP”.
2. Dodaj regułę przekierowania portów. Przekieruj ruch TCP z portu 25565 na ten sam port pod adresem przypisanym do komputera.
3. Wpisz w wyszukiwarce „jakie jest moje IP” i wyślij znajomym swój publiczny adres IPv4 (ten z kropkami). Znajomi wpisują go w menu „Tryb wieloosobowy”.

Poproś znajomego o sprawdzenie połączenia. Wiele routerów nie pozwala połączyć się z własnym adresem publicznym z sieci lokalnej.

Jeśli adres internetowy routera różni się od znalezionego adresu publicznego, może to oznaczać, że kilku klientów twojego dostawcy internetu korzysta z tego samego adresu. W takim przypadku samo przekierowanie portu na routerze nie wystarczy. Poproś dostawcę o publiczny adres IP, połącz wszystkich graczy w sieć prywatną za pomocą aplikacji takiej jak Tailscale lub wynajmij serwer.

## Zanim udostępnisz serwer przez internet {#before-you-open-it-to-the-internet}

- Włącz białą listę, żeby do serwera mogły dołączyć tylko wskazane przez ciebie osoby. W konsoli serwera wpisz `whitelist on`, a następnie `whitelist add <name>`.
- Pozostaw ustawienie `online-mode=true`. Dzięki temu Mojang sprawdza tożsamość graczy.
- Przekieruj tylko port serwera.
- Zrób kopię zapasową świata. Zatrzymaj serwer i skopiuj folder świata.

## Gdy znajomy nie może dołączyć {#when-a-friend-cant-join}

| Komunikat w Minecrafcie | Co sprawdzić |
| --- | --- |
| Connection refused | Czy serwer działa i czy port jest prawidłowy? Jeśli `server-port` ma inną wartość niż 25565, dopisz numer portu na końcu adresu, np. `203.0.113.5:25570`. |
| Connection timed out | Sprawdź, czy zapora przepuszcza połączenie, czy przekierowanie portu działa i czy adres się nie zmienił. |
| You are not white-listed on this server! | Wpisz w konsoli `whitelist add <name>`. |
| Incompatible client lub Outdated client | Znajomy musi używać tej wersji Minecrafta, którą obsługuje serwer. |
