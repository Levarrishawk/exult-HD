"""Procedural surfaces and articulated local coordinate systems. World Y is up."""
import numpy as np
from math import sin,cos,pi,atan2,hypot,acos
I=np.eye(4)
def T(x,y,z):
    M=I.copy();M[:3,3]=(x,y,z);return M
def S(x,y,z):return np.diag([x,y,z,1.])
def R(a,i=0,j=2):
    M=I.copy();M[i,i]=M[j,j]=cos(a);M[i,j]=-sin(a);M[j,i]=sin(a);return M
def X(a):return R(a,1,2)
def Z(a):return R(a,0,1)
def normalize(v):return v/np.maximum(1e-8,np.linalg.norm(v,axis=-1,keepdims=True))
def view(eye,look,lens):
    f=normalize(np.subtract(look,eye));r=normalize(np.cross(f,[0,1,0]));u=np.cross(r,f)
    return np.array([r,u,f],dtype='f4'),np.array(eye,dtype='f4'),lens
def smooth(a,b,t):
    s=max(0,min(1,(t-a)/(b-a)));return s*s*(3-2*s)
def bump(t,a,b,c,d):return smooth(a,b,t)*smooth(d,c,t)
def keys(t,points):
    for (a,x),(b,y) in zip(points,points[1:]):
        if t<=b:return x+(y-x)*smooth(a,b,t)
    return points[-1][1]
def bone(a,b):
    d=np.subtract(b,a);m=np.linalg.norm(d);q=d/m
    r=normalize(np.cross(q,[0,0,1]));k=np.cross(r,q)
    M=T(*a);M[:3,:3]=np.array([r,d,k]).T
    return M

class Mesh:
    def __init__(self):
        self.v=[];self.i=[];self.base=0;self.id=0
    def grid(self,pos,mat,m=I,wrap=True):
        pos=np.array(pos,dtype=float)@m[:3,:3].T+m[:3,3]
        ny,nx=pos.shape[:2]
        tang=np.gradient(pos,axis=1)
        if wrap:tang[:,0]=tang[:,-1]=pos[:,1]-pos[:,-2]
        n=normalize(np.cross(tang,np.gradient(pos,axis=0)))
        uv=np.stack(np.meshgrid(np.linspace(0,1,nx),np.linspace(0,1,ny)),axis=-1)
        v=np.concatenate((pos,n,uv,np.broadcast_to([mat,self.id],(ny,nx,2))),axis=-1)
        self.v.append(v.reshape(-1,10))
        idx=np.arange(nx*ny).reshape(ny,nx)[:-1,:-1].ravel()[:,None]+self.base
        self.i.append((idx+[0,nx,nx+1,0,nx+1,1]).ravel())
        self.base+=nx*ny
    def lathe(self,prof,mat,m=I,n=32,folds=0,depth=0,loft=0):
        a=np.linspace(0,pi*2,n+1)[None,:]
        y,x,z=np.array([(row[0],row[1],row[-1]) for row in prof]).T[:,:,None]
        pat=1+depth*(np.cos(folds*a+y*.53)+.32*np.sin(2*folds*a+y*1.65))
        h=y+loft*np.maximum(0,np.sin(7*a))**3*(y>np.max(y)-.00005)
        self.grid(np.stack(np.broadcast_arrays(x*np.cos(a)*pat,h,z*np.sin(a)*pat),-1),mat,m)
    def ball(self,p,r,mat,m=I,n=20):
        self.lathe([(sin(a),max(.001,cos(a))) for a in np.linspace(-pi/2,pi/2,n//2+1)],
                   mat,m@T(*p)@S(*r),n)
    def tube(self,a,b,r,mat,m=I,n=10):
        self.lathe([(0,.0001),(0,r),(1,r),(1,.0001)],mat,m@bone(a,b),n)
    def box(self,p,size,mat,m=I):
        A=m@T(*p)@S(*size)
        for j in range(3):
            for side in [-1,1]:
                pts=np.array([[[x,y,side] for x in (-1,1)] for y in (-1,1)])
                self.grid(np.roll(pts,j,axis=-1)*.5,mat,A,False)
    def upload(self,ctx,program):
        vbo=ctx.buffer(np.concatenate(self.v).astype('f4').tobytes())
        ibo=ctx.buffer(np.concatenate(self.i).astype('u4').tobytes())
        return ctx.vertex_array(program,[(vbo,'3f 3f 2f 2f','pos','normal','tex','labels')],ibo)

