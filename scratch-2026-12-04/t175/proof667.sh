#!/bin/bash
# CAL-667's proof: the sample recorded fresh twice at once (714 in wt-vcache, 715 in wt-vcache2),
# then from the cache (716 in wt-vcache), once 713 is done.
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
sample="maps framed-maps egg-data trader-hurt ghast-clouds compost sculk-catalyst bow-shots loot-copies armor-swap horn-spyglass pack-enchantments"
until grep -q '^all done 713' $S/done713.txt 2>/dev/null; do sleep 30; done
bash $S/runat_flags.sh 714 $S/wt-vcache 0083e3be --fresh-vanilla $sample > /dev/null 2>&1 &
bash $S/runat_flags.sh 715 $S/wt-vcache2 0083e3be --fresh-vanilla $sample > /dev/null 2>&1 &
wait
bash $S/runat_flags.sh 716 $S/wt-vcache 0083e3be "" $sample > /dev/null 2>&1
grep '^done' $S/done714.txt $S/done715.txt $S/done716.txt
