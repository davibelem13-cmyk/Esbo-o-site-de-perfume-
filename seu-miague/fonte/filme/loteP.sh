# uso: lote.sh fmt pasta amostras escala quadros... (2 processos)
F=$1;D=$2;A=$3;S=$4;shift 4; a=();b=();i=0; for q in "$@";do if ((i++%2));then b+=($q);else a+=($q);fi;done
for g in a b; do declare -n L=$g; [ ${#L[@]} -gt 0 ] && /home/user/b/v/bin/python perto.py $F $D $A $S "${L[@]}" 2>&1 | grep -E "^Q|Error|error|line " & done; wait
