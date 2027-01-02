# bash cast.sh папка — все тела, головы и крылья в четыре потока
A=(body:{girl,boy,kronos,minerva,athena,ananael,barakiel,chaos,kamila,guard} wings:{angel,god,grey} head:{kronos,minerva,athena,chaos,kamila,guard,ananael,barakiel,blond,violet,crow,star,dusk,curly,leila,lelual,gezaria,pale,blue,duo,wine,azazel,rafael,adimus,ramael})
printf '%s\n' "${A[@]}" | xargs -P4 -n5 ${BPY_PYTHON:-python3} cast.py "$1" 2>&1 | grep -a "^OK\|Error\|line"
