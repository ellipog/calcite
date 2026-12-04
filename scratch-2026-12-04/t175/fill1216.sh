#!/bin/bash
# usage: fill1216.sh: fills the RIGLINE of stacks 12-16's row files and splits row764all.txt into
# one file per card. Writes only row files in t175.
set -eu
cd /c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175 || exit 1
fill() {
    line="$1"
    shift
    for r in "$@"; do
        awk -v a="$line" '{sub(/on main, RIGLINE/, a)} {print}' "$r.txt" > "$r.new"
        mv "$r.new" "$r.txt"
    done
}
i=1
for c in 770 769 767 768 771 800 792 764; do
    sed -n "${i}p" row764all.txt > "row$c.txt"
    i=$((i + 1))
done
fill 'on main, batches 1617 and 1633 with the stack it landed in (D1587–D1591): `death-creeper`, `packet-fails`, `rider-effects`, `broadcast-riders`, `riding`, `jockeys`, `chicken-jockey`, `kill-riders`, `mounted`, `boats`, `broadcast-range`, `enchant-effects`, `kill-blows`, `forgive-death`, `fall`, `hardcore` and `duel` match; `death-names` and `death-gone` match once the bot respawns away from what it left (batch 1633); `spectator-portals` differs in the Nether chunks after the trip (CAL-847)' row734 row742 row806 row808 row809
fill 'on main, batch 1633 with the stack it landed in (D1592–D1599): all 29 of its sessions match, the new `adventure-hoppers` and `hopper-empties` among them' row770 row769 row767 row768 row771 row800 row792 row764
fill 'on main, batch 1634 with the stack it landed in (D1600–D1608): 19 of 21 sessions match, `cloud-source`, `items_saved`, `structure-saves`, `vaults` and `trial-spawners` among them; `portal-riders` and `tp-riders` differ in the Nether arrival (CAL-847, CAL-760)' row724 row765 row725 row777 row803 row799 row812 row801 row774
fill 'on main, batch 1635 with the stack it landed in (D1609–D1610): all 25 of its sessions match, `hurt-wards` among them' row807 row805
fill 'on main, batch 1636 with the stack it landed in (D1611–D1612): `trial-placed`, `piglins`, `brutes`, `piglin-hunt`, `piglin-guard` and `barter` match; `bastion-placed` parts at its piglins'"'"' first walk (CAL-856) and `fortress-spawns` differs as before (CAL-785)' row838 row846
cat row734.txt row742.txt row806.txt row808.txt row809.txt > row734set.txt
cat row777.txt row803.txt > row777set.txt
cat row807.txt row805.txt > row807set.txt
grep -l RIGLINE row7*.txt row8*.txt || echo "no RIGLINE left"
