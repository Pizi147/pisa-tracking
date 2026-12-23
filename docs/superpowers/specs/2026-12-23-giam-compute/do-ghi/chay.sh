S=$1; B=node_modules/.do19
for v in 1 2 3; do for m in 8b0356821 ba8ea7ece 311f1fcff; do
  cp $S/do.sqlite $S/dg.sqlite
  timeout 200 node $B/do-ghi.mjs $m $S/dg.sqlite $S/g-$m-$v.json > $S/g-$m-$v.log 2>&1; echo "$v $m exit $?"
  [ $v = 1 ] && node $B/bam.mjs $S/dg.sqlite $S/bam-$m.json
  rm -f $S/dg.sqlite*
done; done
