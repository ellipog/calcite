#!/bin/bash
set -u
O=/c/Users/Ellio/AppData/Local/Temp/claude/e44bfb69b8340745/5cad018b-d168-4339-a7b4-d62b8d6e94ae/tasks/bmnry9bbh.output
until grep -q "all done" "$O"; do sleep 15; done
bash /c/Users/Ellio/Documents/GitHub/mc-server/calcite/build/scratch/d533/t175/run62.sh
