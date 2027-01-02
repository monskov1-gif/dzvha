# выражения для игры: python3 faces.py папка — каждое лицо в своём процессе
import sys,pface; from multiprocessing import Pool
L=dict(open=((0,0),0),half=((0,0),.55),shut=((0,0),1),left=((-.8,0),0),right=((.8,0),0),wide=((0,0),-.7),down=((0,.9),.35))
def f(n): pface.compose(*L[n]).resize((768,768)).save(f'{sys.argv[1]}/nona_{n}.webp',quality=90)
if __name__=='__main__': Pool(4).map(f,L)
