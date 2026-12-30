# The landscape of the film on the About page: fictional, and placed in the open North Sea, so that nothing in it is a real place.
# Writes 'Foxglove Hill.laz' and 'roads and paths.json' (same form as OpenStreetMap data, but made up) in the current folder.
#   pip install numpy scipy laspy lazrs pyproj && python3 world.py
import numpy as np, laspy, json, pyproj
from scipy.ndimage import gaussian_filter, map_coordinates
_ll=pyproj.Transformer.from_crs(25832,4258,always_xy=True)
def to_latlon(e,n):
    lon,lat=_ll.transform(e,n);return lat,lon
rng=np.random.default_rng(11); X0,Y0,W,H=400000,6200000,960,680
yy,xx=np.mgrid[0:H+1,0:W+1].astype(float)
def bump(cx,cy,a,sx,sy,t=0):
    c,s=np.cos(t),np.sin(t);u=(xx-cx)*c+(yy-cy)*s;v=-(xx-cx)*s+(yy-cy)*c;return a*np.exp(-(u/sx)**2/2-(v/sy)**2/2)
z=30+bump(330,440,34,95,60,.5)+bump(610,250,30,70,95,.3)+bump(720,520,24,60,55)+bump(180,190,20,80,45,-.4)+bump(480,560,14,45,35)+bump(870,330,15,45,70)
z-=bump(470,330,11,190,28,.9)
for s,a in((55,3.6),(24,1.5),(11,.45)):
    n=gaussian_filter(rng.normal(size=z.shape),s);z+=a*n/n.std()
def inside(P,x,y):
    P=np.array(P,float);r=np.zeros(x.shape,bool);j=len(P)-1
    for i in range(len(P)):
        c=((P[i,1]>y)!=(P[j,1]>y));r^=c&(x<(P[j,0]-P[i,0])*(y-P[i,1])/(P[j,1]-P[i,1]+1e-12)+P[i,0]);j=i
    return r
def blob(cx,cy,rx,ry,n=40,w=.13,seed=0):
    r=np.random.default_rng(seed);p=r.uniform(0,6.28,3);return [(cx+rx*np.cos(t)*(1+w*np.sin(2*t+p[0])+w*.6*np.sin(3*t+p[1])),cy+ry*np.sin(t)*(1+w*np.sin(2*t+p[2]))) for t in np.linspace(0,2*np.pi,n,endpoint=False)]
lake=blob(455,300,52,30,seed=3)
m=inside(lake,xx,yy);lz=np.percentile(z[m],8);d=gaussian_filter(m.astype(float),12)*2;z=z*(1-np.clip(d,0,1))+np.clip(d,0,1)*(lz+1.2);z[m]=lz
F=[(0,0),(960,0),(960,62),(790,92),(640,74),(520,110),(395,78),(280,60),(150,96),(0,80)]     # fields in the south
G1=blob(640,400,48,30,seed=5);G2=blob(250,330,38,28,seed=6);G3=blob(830,190,42,34,seed=8)
road=[(0,48),(200,38),(420,52),(640,40),(960,46)]
track1=[(420,52),(400,120),(372,190),(352,262),(300,300),(205,322),(120,380),(70,470),(0,520)]
track2=[(372,190),(470,200),(545,170),(660,150),(760,200),(790,300),(770,400),(800,480),(890,540),(960,560)]
path1=[(352,262),(365,340),(420,400),(500,425),(590,405),(680,410),(770,400)]
path2=[(120,380),(190,450),(270,520),(390,540),(500,500),(500,425)]
path3=[(545,170),(560,250),(540,330),(590,405)]
path4=[(390,540),(440,620),(560,630),(660,590),(800,480)]
path5=[(205,322),(150,240),(120,160),(130,95)]
stream=[(485,318),(560,360),(610,440),(640,500),(625,580),(650,680)]
def smooth(P,k=12):
    P=np.array(P,float);Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);o=[]
    for i in range(1,len(Q)-2):
        for t in np.linspace(0,1,k,endpoint=False):
            a,b,c,e=Q[i-1:i+3];o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-e)*t*t+(3*b-a-3*c+e)*t**3))
    o.append(P[-1]);return np.array(o)
ways=[('highway','tertiary',road),('highway','track',track1),('highway','track',track2)]+[('highway','path',p) for p in(path1,path2,path3,path4,path5)]+[('waterway','stream',stream)]
near=np.zeros(z.shape)
for k,v,p in ways:
    s=smooth(p,60);w={'tertiary':5,'track':3.5}.get(v,1.4)
    for x,y in s:
        a,b=int(max(0,y-6)),int(max(0,x-6));q=(slice(a,int(y+7)),slice(b,int(x+7)));near[q]=np.maximum(near[q],np.hypot(xx[q]-x,yy[q]-y)<w)
    if v=='stream':
        g=np.zeros(z.shape);ii=np.clip(s.round().astype(int),0,[W,H]);g[ii[:,1],ii[:,0]]=1;z-=np.clip(gaussian_filter(g,3)*40,0,1)*1.6
house=[[(455,62),(471,63),(470,73),(454,72)],[(482,66),(490,66),(490,84),(482,84)],[(700,54),(714,55),(713,64),(699,63)]]
for cx,cy,a in((300,470,1.8),(655,300,1.9),(560,480,1.7),(740,560,1.8),(205,225,1.8),(395,470,1.6)): z+=bump(cx,cy,a,3.2,3.2)
n=int(W*H*5);x=rng.uniform(0,W,n);y=rng.uniform(0,H,n);at=lambda A,o=1:map_coordinates(A,[y,x],order=o)
gz=at(z);open_=inside(F,x,y)|inside(G1,x,y)|inside(G2,x,y)|inside(G3,x,y);wat=inside(lake,x,y);pth=at(near,0)>0
bld=np.zeros(n,bool)
for h in house: bld|=inside(h,x,y)
th=np.zeros((H+1,W+1))
for i,(cx,cy,rx,ry,v) in enumerate([(560,560,45,26,.75),(270,250,30,22,.5),(700,330,34,24,.5),(840,430,36,28,.78),(100,280,34,30,.45),(330,585,50,24,.5),(540,300,16,22,.32),(420,470,26,18,.35),(900,130,30,26,.7),(60,600,50,36,.4),(700,210,26,18,.36)]): th[inside(blob(cx,cy,rx,ry,seed=20+i),xx,yy)]=v
dens=at(gaussian_filter(th,1.5));u=rng.uniform(size=n);w=rng.uniform(size=n)
cl=np.full(n,2,np.uint8);hh=np.zeros(n);rn=np.ones(n,np.uint8)
clear=open_|wat|bld|pth
tree=~clear&(u<.62);cl[tree]=5;hh[tree]=rng.normal(17,3,tree.sum()).clip(6,26)
low=~clear&~tree&(w<dens*1.05);cl[low]=4;hh[low]=rng.uniform(.6,4.5,low.sum());rn[~clear&~tree]=2
gr=inside(G2,x,y)&(w<.16);cl[gr]=3;hh[gr]=rng.uniform(.3,.9,gr.sum())
cl[bld]=6;hh[bld]=5;cl[wat]=9
Z=gz+hh+rng.normal(0,.03,n)
h=laspy.LasHeader(point_format=6,version='1.4');h.scales=[.01]*3;h.offsets=[X0,Y0,0]
h.add_crs(pyproj.CRS.from_epsg(25832))
L=laspy.LasData(h);L.x=X0+x;L.y=Y0+y;L.z=Z;L.classification=cl;L.return_number=rn;L.number_of_returns=np.full(n,2,np.uint8);L.intensity=np.where(pth,900,1800).astype(np.uint16);L.gps_time=np.arange(n)/1e5
L.write('Foxglove Hill.laz')
els=[]
def geo(P):
    P=np.asarray(P,float);la,lo=to_latlon(X0+P[:,0],Y0+P[:,1]);return [{'lat':round(float(a),7),'lon':round(float(b),7)} for a,b in zip(la,lo)]
for i,(k,v,p) in enumerate(ways): els.append(dict(type='way',id=i+1,tags={k:v},geometry=geo(smooth(p,8))))
for i,p in enumerate(house): els.append(dict(type='way',id=50+i,tags={'building':'yes'},geometry=geo(p+p[:1])))
els.append(dict(type='way',id=60,tags={'natural':'water'},geometry=geo(lake+lake[:1])))
json.dump({'version':.6,'elements':els},open('roads and paths.json','w'))
print(z.min(),z.max(),lz,n)
