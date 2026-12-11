#!/bin/sh
# 모든 시험을 차례로 돌린다:  sh test/run_all.sh
cd "$(dirname "$0")/.."
export PYTHONIOENCODING=utf-8
for s in phone land tablet pc; do python test/t_flow.py $s 2>&1 | grep -E "FAIL|RESULT|Error"; done
for s in phone land tablet pc; do python test/t_battle.py $s 2>&1 | grep -E "FAIL|result|perf|errors=|Error"; done
python test/t_input.py 2>&1 | grep -E "FAIL|RESULT|Error"
python test/t_misc.py 2>&1 | grep -E "FAIL|RESULT|Error"
python test/t_stuck.py 2>&1 | grep -E "FAIL|battles|Error"
python test/t_sizes.py 2>&1 | grep -E "FAIL|OK|Error"
python test/t_big.py 2>&1 | grep -E "FAIL|homeDraw|errors=|Error"
python test/t_balance.py 2>&1
python test/t_raid.py 2>&1 | tail -4
python test/t_deep.py phone2 2>&1 | grep -E "FAIL|RESULT|Error"
