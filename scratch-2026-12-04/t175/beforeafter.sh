#!/bin/bash
# Runs the same sessions on main's runner (wtbee, batch 712) and on CAL-666's (wt-rig, batch 713)
# at once, so both see the same load.
S=/c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175
sessions="maps framed-maps egg-data trader-hurt ghast-clouds"
bash $S/runat_agent.sh 712 $S/wtbee 3cb8d918 $sessions > /dev/null 2>&1 &
bash $S/runat_agent.sh 713 $S/wt-rig 571f52d3 $sessions > /dev/null 2>&1 &
wait
grep '^done' $S/done712.txt $S/done713.txt
