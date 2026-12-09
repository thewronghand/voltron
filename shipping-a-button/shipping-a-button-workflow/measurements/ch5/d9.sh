#!/usr/bin/env bash
# Chapter 5 D9: the 1,000-user in-cluster step, Chapters 2/3's script and stage shape
# (tools/load/in-cluster.sh u1000, 30 s ramp to 1,000, 60 s hold, 10 s down), plus:
# the load check before/after (Chapter 3's u1000.loadcheck.txt), api-edge woken first so
# the script's counter read does not wait on a cold start, the ButtonPressed end offset
# before/after (presses that reached Kafka), and load-sample.sh's container CPU samples.
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd); out=$here/load-in; mkdir -p "$out"
stages='[{"duration":"30s","target":1000},{"duration":"60s","target":1000},{"duration":"10s","target":0}]'
echo "$stages" > "$out/u1000.stages.json"
loadcheck() { date '+%F %T'; uptime; ps -Ao %cpu,comm -r | head -6; }
# KAFKA_OPTS is the broker's: since Chapter 6 it starts a JMX agent on a port, which a tool in the same container cannot take again.
offset() { kubectl -n acme-data exec kafka-0 -c kafka -- env -u KAFKA_OPTS /opt/kafka/bin/kafka-get-offsets.sh --bootstrap-server localhost:9092 --topic interaction.button-pressed.v1 --time -1 || echo "NOT READ (EXIT=$?)"; }
cd /Users/euihyeon/dev/voltron-personal/shipping-a-button/shipping-a-button-code || exit
loadcheck > "$out/u1000.loadcheck.txt"
curl -s -o /dev/null -m 60 -w 'api-edge wake %{http_code} %{time_total}\n' http://127.0.0.1:8098/api/periods.json >> "$out/u1000.loadcheck.txt"
echo "kafka end offset before: $(offset)" >> "$out/u1000.loadcheck.txt"
"$here/load-sample.sh" "$out/u1000.samples.jsonl" & sampler=$!
t0=$(perl -MTime::HiRes=time -e 'printf "%.3f", time')
tools/load/in-cluster.sh u1000 "$stages" "$out"; rc=$?
t1=$(perl -MTime::HiRes=time -e 'printf "%.3f", time')
kill $sampler; wait $sampler 2>/dev/null
echo "in-cluster.sh EXIT=$rc window $t0 $t1" >> "$out/u1000.loadcheck.txt"
echo "kafka end offset after: $(offset)" >> "$out/u1000.loadcheck.txt"
loadcheck >> "$out/u1000.loadcheck.txt"
echo "EXIT=$rc"
