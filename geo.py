import json,math
from shapely.geometry import shape,Polygon,box
from shapely.ops import unary_union
t=json.load(open('x_world-atlas-2.0.2/package/land-50m.json'));sx,sy=t['transform']['scale'];tx,ty=t['transform']['translate']
A=[]
for a in t['arcs']:
    x=y=0;o=[]
    for dx,dy in a: x+=dx;y+=dy;o.append((x*sx+tx,y*sy+ty))
    A.append(o)
def ring(r):
    o=[]
    for i in r:
        s=A[i] if i>=0 else A[~i][::-1];o+=s[1:] if o else s
    return o
P=[]
for g in t['objects']['land']['geometries']:
    for poly in (g['arcs'] if g['type']=='MultiPolygon' else [g['arcs']]): P.append(Polygon(ring(poly[0]),[ring(h) for h in poly[1:]]).buffer(0))
B=(68.5,5.2,91.5,29.6);land=unary_union([p.intersection(box(*B)) for p in P if p.intersects(box(*B))])
K=40;C=math.cos(math.radians(18));xy=lambda lo,la:((lo-B[0])*K*C,(B[3]-la)*K)
W,H=xy(B[2],B[1])
d=''
for p in (land.geoms if hasattr(land,'geoms') else [land]):
    if p.area<.02: continue
    d+='M'+'L'.join('%.1f %.1f'%xy(*q) for q in p.simplify(.03).exterior.coords)+'Z'
json.dump(dict(d=d,W=W,H=H),open('raw/land.json','w'));print(W,H,len(d))
