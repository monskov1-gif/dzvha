# экспорт: приложение иногда падает на старте (повторяем) и не завершается само (останавливаем свой процесс, когда готовы карты)
n=$1; export APP=$(readlink -f /var/lib/flatpak/app/io.github.RodZill4.Material-Maker/current/active/files); rm -f /root/mm/tex/${n}_*
for try in 1 2 3 4; do /root/mm/run.sh /app/bin/material-maker --export-material --target "Godot/Godot 4 Standard" -o /root/mm/tex --size ${2:-512} /root/mm/src/$n.ptex > /root/mm/$n.log 2>&1 & p=$!
for i in $(seq 500); do sleep .5; kill -0 $p 2>/dev/null || break; [ -s /root/mm/tex/${n}_orm.png ] && [ -s /root/mm/tex/${n}_normal.png ] && [ -s /root/mm/tex/${n}_albedo.png ] && { sleep 1; kill $p; echo "$n ok try $try"; exit; }; done; done; echo $n FAIL
