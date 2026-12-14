#!/bin/zsh
# Runs the whole validation suite against the dev server (npm run dev on 127.0.0.1:5300; BASE_URL to change).
# Needs Node and Google Chrome (CHROME_PATH if it is not in the standard place). Usage: run-all.sh <outDir>
# Prints one summary line per script ({"pass":n,"fail":n,...}); logs and screenshots go to <outDir>.
V=${0:A:h}
O=${1:?usage: run-all.sh <outDir>}; mkdir -p $O; cd $V
run() { local name=$1; shift; (env "$@" > $O/$name.log 2>&1); echo "$name | $(tail -1 $O/$name.log)"; }
for t in p2m1 p2m2 p2m3 p2m4 p2m5 p2m6; do run $t node $t.mjs $O/$t; done
run m9k-1440 VIEWPORT=1440x900 node m9k.mjs $O/m9k1
run m9k-1024 VIEWPORT=1024x768 node m9k.mjs $O/m9k2
run m9k-390 VIEWPORT=390x844 node m9k.mjs $O/m9k3
run m4i-1440 TYPE=PDF VIEWPORT=1440x1000 node m4i.mjs $O/m4i1
run m4i-1280 TYPE=PDF VIEWPORT=1280x720 node m4i.mjs $O/m4i2
run m4i-1024 TYPE=PDF VIEWPORT=1024x768 node m4i.mjs $O/m4i3
run m4i-390 TYPE=Database VIEWPORT=390x844 node m4i.mjs $O/m4i4
run m4i-csv TYPE=CSV VIEWPORT=1440x1000 node m4i.mjs $O/m4i5
for t in m4 m6s m6n m6o m6g m6c m7h m8r m1 m4b m4c; do run $t node $t.mjs $O/$t; done
run pos node pos.mjs $O/pos user-05
run m9g node m9g.mjs $O/m9g
run m4j node m4j.mjs $O/m4j
for t in p3n1 p3n3 p3n4 p3n5 p3n6 p3n7 p3n8; do run $t node $t.mjs $O/$t; done
for t in p4*.mjs p5*.mjs; do run ${t%.mjs} node $t $O/${t%.mjs}; done
