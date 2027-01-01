# живописный фильтр (обобщённый Кувахара): плоские мазки, резкие границы
import numpy as np
from scipy.ndimage import gaussian_filter, convolve
from scipy.signal import fftconvolve
def kuwahara(rgb,rad,q=8):
    y,x=np.mgrid[-rad:rad+1,-rad:rad+1]; g=np.exp(-(x*x+y*y)/(2*(rad*.55)**2))*(x*x+y*y<=rad*rad+.5); th=np.arctan2(y,x); num=0;den=0
    for k in range(8):
        d=np.angle(np.exp(1j*(th-k*np.pi/4))); w=g*np.clip(1-np.abs(d)/.62,0,1)+(x*x+y*y<1.5)*.05; w/=w.sum()
        m=np.stack([fftconvolve(rgb[...,c],w,'same') for c in range(3)],-1); v=sum(np.clip(fftconvolve(rgb[...,c]**2,w,'same')-m[...,c]**2,0,None) for c in range(3)); a=1/(1e-4+v)**(q/4); num=num+m*a[...,None]; den=den+a
    return num/den[...,None]
