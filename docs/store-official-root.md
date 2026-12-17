# Official Store root key

The offline Ed25519 root signs `keys.json`. The VPS holds a separate online key to sign the index and releases. Keep the root private key out of the VPS and the repository, including its history.

## Generate and sign offline

1. On the VPS, use `calx src/directory/keys.calx new /var/lib/calcite-store/directory/config/secrets/online.pem` from the checkout. Create the parent directories with the ownership and permissions from the Store deployment instructions first. Take only the printed online public hex to the offline machine.
2. On your disconnected machine, prepare an encrypted volume outside the checkout. In the commands below, replace `/mnt/store-root` with that volume's mounted path, and run the commands from a reviewed Calcite checkout with Calx installed. Pick a stable root ID, such as `official-root-1`.

   ~~~sh
   umask 077
   calx src/directory/keys.calx new /mnt/store-root/root.pem
   calx src/directory/keys.calx public /mnt/store-root/root.pem
   touch /mnt/store-root/dropped.txt
   ~~~

3. Set `ONLINE_PUBLIC_HEX` to the VPS key's public hex and `ONLINE_NOT_AFTER` to its expiry in UTC Unix seconds. Use the same online key ID in the command and `STORE_ONLINE_KEY_ID` on the VPS. For this example, the signed list lasts 90 days; schedule renewal before either expiry.

   ~~~sh
   calx src/directory/keys.calx sign-keys \
     --root /mnt/store-root/root.pem --root-id official-root-1 \
     --directory official --sequence 1 --index-floor 1 --days 90 \
     --dropped /mnt/store-root/dropped.txt \
     --key "official-online-1=${ONLINE_PUBLIC_HEX}@${ONLINE_NOT_AFTER}" \
     --out /mnt/store-root/keys.json
   ~~~

4. Store two encrypted offline copies of `root.pem` and the updated `dropped.txt` on separate media. Verify you can unlock and read both before distributing the list. Keep the latest signed `keys.json` with the ledger for the next ceremony. On renewal pass the last list as `--previous`, increment the sequence, and back up the updated ledger again before distribution. Never start a new ledger or reuse the first-list command for renewal.

Set a calendar reminder 14 days before the earlier of the signed list's `expires` and the active online key's `not_after`. Reset it whenever a new list is installed.

## Install the public material

- Take only the signed `keys.json` and the root public material (ID and 64 lowercase hex digits) off the offline machine. Compare the public hex with the offline output before using it.
- On the VPS, set `STORE_DIRECTORY_ID=official`, install `keys.json` at `/var/lib/calcite-store/directory/config/keys.json`, and write one line to `/var/lib/calcite-store/trusted-root`: the root ID, a space, and the root public hex. Keep the online private key at the path used above. Follow the Store deploy ownership instructions and run health.
- In [`official_directory()`](../src/plugin/directory_index.calx), replace the empty pin list with `[(String("official-root-1"), String("ROOT_PUBLIC_HEX"))]`, substituting the actual root public hex. Commit only the public pin. Verify the built Calcite client trusts the signed index and fetches a known release from the official download origin before announcing it.
