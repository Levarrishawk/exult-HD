"""Clip the front face into individual extruded obsidian polyhedra."""
from math import hypot
from random import Random
import numpy as np

def pieces():
    rng=Random(717)
    u=rng.uniform
    sites=[(u(-138,138),u(-237,193)) for _ in range(123)]
    sites.extend((rng.gauss(0,33),rng.gauss(-31,49)) for _ in range(49))
    triangles=[]
    for i,(x,y) in enumerate(sites):
        poly=[(-138,-237),(138,-237),(138,193),(-138,193)]
        for xx,yy in sites:
            if (x,y)==(xx,yy): continue
            new=[]
            for a,b in zip(poly,poly[1:]+poly[:1]):
                def side(pt):
                    return (pt[0]-(x+xx)*.5)*(xx-x)+(pt[1]-(y+yy)*.5)*(yy-y)
                da,db=side(a),side(b)
                if da<=0: new.append(a)
                if (da<=0)!=(db<=0):
                    t=da/(da-db)
                    new.append((a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))
            poly=new
        if not poly: continue
        cx,cy=np.mean(poly,axis=0)
        rad=max(hypot(a-cx,b-cy) for a,b in poly)
        # Negative z travels down the aisle towards the lens.
        v=(cx*1.67+u(-176,176),min((cy+26)*.88+u(-346,24),-23),u(-492,-41))
        if i%14==0: v=(v[0]*1.5,v[1]-95,-715.)
        item=(cx,cy,rad,*v,u(-4.4,4.4),u(-4,4),u(-7,7))
        def vert(xy,depth,edge,face,normal):
            triangles.append((*xy,depth,edge,face,*normal,*item))
        for a,b in zip(poly,poly[1:]+poly[:1]):
            dx,dy=b[0]-a[0],b[1]-a[1]
            norm=hypot(dx,dy)
            if norm<1e-7:continue
            length=abs((cx-a[0])*dy-(cy-a[1])*dx)/norm
            for depth,face in ((0,1),(27,-1)):
                n=(0,0,-face)
                vert((cx,cy),depth,length,face,n)
                vert(a,depth,0,face,n)
                vert(b,depth,0,face,n)
            n=(dy/norm,-dx/norm,0)
            for point,z in ((a,0),(b,0),(a,27),(b,0),(a,27),(b,27)):
                vert(point,z,0,0,n)
    return np.array(triangles,'f4')

