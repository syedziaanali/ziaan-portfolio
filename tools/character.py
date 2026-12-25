import numpy as np, zlib, base64, json, cv2
from skimage.measure import marching_cubes
rng=np.random.default_rng(7)
V=lambda *a:np.array(a,float)
def L(p):return np.sqrt((p*p).sum(-1))
def ell(p,c,r):
    q=(p-V(*c));r=V(*r);k0=L(q/r);k1=L(q/(r*r))+1e-9;return k0*(k0-1)/k1
def cap(p,a,b,ra,rb):
    a=V(*a);b=V(*b);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return L(p-a-t[...,None]*d)-(ra+(rb-ra)*t)
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def rbox(p,c,h,r,R=None):
    q=p-V(*c)
    if R is not None:q=q@R
    q=np.abs(q)-V(*h)+r
    return L(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def loft(p,tab):
    t=np.array(tab);y=p[...,1];f=lambda i:np.interp(y,t[:,0],t[:,i])
    w,d,z=f(1),f(2),f(3);n=2.35
    x=np.abs(p[...,0])/w;zz=np.abs(p[...,2]-z)/d
    k=(x**n+zz**n)**(1/n)
    s=(k-1)*np.minimum(w,d)*.95
    return np.maximum(s,np.maximum(t[0,0]-y,y-t[-1,0]))
def poly2(x,y,P):
    P=np.array(P,float);d=np.full(x.shape,1e9);s=np.ones(x.shape)
    for i in range(len(P)):
        a=P[i];b=P[i-1];ex,ey=b-a;wx=x-a[0];wy=y-a[1]
        t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1);d=np.minimum(d,(wx-ex*t)**2+(wy-ey*t)**2)
        c1=y>=a[1];c2=y<b[1];c3=ex*wy>ey*wx
        f=(c1&c2&c3)|(~c1&~c2&~c3);s=np.where(f,-s,s)
    return s*np.sqrt(d)
def noise(p,f,s=0):
    q=p*f;return (np.sin(q[...,0]+1.3*np.sin(q[...,1]*1.1+s))+np.sin(q[...,1]*1.2+1.7*np.sin(q[...,2]*.9+s*2))+np.sin(q[...,2]*1.1+1.1*np.sin(q[...,0]*1.3+s*3)))/3
mir=lambda p:np.concatenate([np.abs(p[...,:1]),p[...,1:]],-1)

# ---- skeleton
SH=V(.172,1.392,-.02);AD=V(1,-1,0)/np.sqrt(2);EL=SH+AD*.285;WR=EL+AD*.25
HJ=V(.092,.93,0);KN=V(.098,.505,.008);AN=V(.10,.09,-.012)
EY=1.652
# ---- parts
def head(p):
    q=mir(p);e=EY
    d=ell(p,(0,e+.036,-.016),(.074,.088,.092))
    d=smin(d,ell(p,(0,e-.045,.018),(.0535,.074,.066)),.03)       # face mass
    d=smin(d,ell(p,(0,e-.099,.050),(.026,.018,.026)),.03)        # chin
    d=smin(d,cap(q,(.044,e-.052,-.012),(.013,e-.101,.046),.012,.012),.022) # jaw
    d=smin(d,ell(q,(.038,e-.024,.050),(.020,.015,.020)),.022)    # cheekbone
    d=smin(d,cap(q,(.010,e+.020,.076),(.044,e+.019,.055),.010,.009),.014)  # brow
    d=smax(d,-ell(q,(.0315,e-.001,.092),(.020,.012,.018)),.012)  # sockets
    d=smin(d,ell(q,(.0315,e,.063),(.0145,.0125,.0135)),.003)     # eyeballs
    d=smin(d,cap(p,(0,e+.008,.076),(0,e-.030,.096),.0065,.0085),.009) # nose
    d=smin(d,ell(p,(0,e-.035,.096),(.0105,.0088,.0105)),.006)
    d=smin(d,ell(q,(.0100,e-.0375,.084),(.0072,.0062,.0095)),.006)
    d=smin(d,ell(p,(0,e-.0610,.0765),(.0215,.0048,.0098)),.007)   # lips
    d=smin(d,ell(p,(0,e-.0692,.0765),(.018,.0054,.0098)),.006)
    d=smax(d,-cap(q,(0,e-.0648,.091),(.022,e-.0650,.076),.0016,.0014),.004)
    er=q-V(.078,e-.010,-.014);er=np.stack([er[...,0]*.94+er[...,2]*.34,er[...,1]*.98-er[...,2]*.17,-er[...,0]*.34+er[...,2]*.94+er[...,1]*.17],-1)
    ear=smin(ell(er,(0,.006,-.003),(.0075,.0235,.0165)),ell(er,(-.002,-.016,.001),(.0065,.0150,.0105)),.012)
    ear=smax(ear,-ell(er,(.0085,.004,.000),(.0065,.0145,.0085)),.005)
    d=smin(d,ear,.008)
    n=cap(p,(0,1.40,-.022),(0,e-.05,-.020),.055,.0495)
    n=smin(n,ell(p,(0,1.40,.018),(.095,.07,.055)),.03)
    return smin(d,n,.022)
locks=[]
def mk():
    c=V(0,EY+.040,-.012);R=V(.091,.091,.099)
    for i in range(210):
        a=rng.uniform(0,2*np.pi);r0=rng.uniform(.05,.75);ln=rng.uniform(.55,1.0)
        pts=[];ph=rng.uniform(0,6.3);am=rng.uniform(.10,.26)
        front=np.sin(a)>.35
        for k in range(6):
            t=k/5;th=r0+t*ln*(.95 if front else 1.05)
            aa=a+am*np.sin(ph+t*5)+(.25*np.sign(np.cos(a)) if front else 0)*t*-.6
            lift=1.0+.075*np.sin(min(th,1.5)*1.6)+(.07 if front and th>.7 else 0)*min((th-.7)*1.5,1)-(.05 if th>1.5 else 0)
            v=V(np.sin(th)*np.cos(aa),np.cos(th),np.sin(th)*np.sin(aa))*lift
            q=c+v*R+V(0,.008*np.sin(ph*2+t*4),0)
            pts.append(q)
        # keep the face clear
        pts=[q for q in pts if not(q[2]>.022 and q[1]<EY+.050+.013*np.sin(ph*3)+.05*max(0,.03-abs(q[0]+.01)) )]
        if len(pts)<2:continue
        w=rng.uniform(.0080,.0135)
        for k in range(len(pts)-1):
            f0=1-.55*(k/(len(pts)-1))**2;f1=1-.55*((k+1)/(len(pts)-1))**2
            locks.append((pts[k],pts[k+1],w*f0,w*f1))
mk()
def hairbase(p):
    e=EY;d=ell(p,(0,e+.042,-.017),(.087,.088,.103))
    x=np.abs(p[...,0]);face=smax(p[...,1]-(e+.074-5.5*np.maximum(x-.018,0)**2-3*np.maximum(x-.05,0)),.020-p[...,2],.02)
    d=smax(d,-face,.012)
    # sideburn / temple line: hair ends above mid-ear in front of the ear
    side=smax(p[...,1]-(e+.006),-.004-p[...,2]*1.,.012);d=smax(d,-side,.012)
    over=ell(mir(p),(.084,e-.012,-.012),(.022,.028,.022));d=smax(d,-over,.006)
    d=smax(d,(e-.050)-p[...,1]-.35*np.minimum(p[...,2]+.03,0)*0,.02)
    return d
def hair(p):
    d=hairbase(p)
    for a,b,ra,rb in locks:d=smin(d,cap(p,a,b,ra,rb),.0055)
    e=EY
    clear=smax(p[...,1]-(e+.034),.035-p[...,2],.01)
    d=smax(d,-clear,.006)
    return d
JT=[(.835,.196,.142,-.008),(.90,.197,.143,-.008),(.98,.186,.136,-.006),(1.09,.166,.121,-.004),(1.20,.176,.128,-.004),(1.31,.190,.134,-.008),(1.385,.178,.122,-.014),(1.43,.148,.102,-.018),(1.465,.104,.082,-.020),(1.49,.080,.071,-.020),(1.50,.070,.066,-.02)]
def jouter(p):
    q=mir(p)
    d=loft(p,JT)
    d=smin(d,ell(q,(.150,1.392,-.018),(.066,.046,.060)),.035)
    arm=np.minimum(cap(q,SH+AD*.02,EL,.0585,.0515),cap(q,EL,WR+AD*.004,.0515,.0405))
    arm=arm-.0028*noise(p,42,2.)*np.clip(((q-SH)@AD)/.1,0,1)
    d=smin(d,arm,.032)
    cut=((q-(WR-AD*.012))@AD); rad=L(q-WR-(((q-WR)@AD)[...,None])*AD)
    d=np.where(rad<.09,smax(d,cut,.004),d)
    return d-.0016*noise(p,30,1.)
def lapels(p):
    x=np.abs(p[...,0]);y=p[...,1];lap=poly2(x,y,[(.003,1.082),(.034,1.25),(.064,1.40),(.071,1.475),(.094,1.468),(.112,1.425),(.098,1.405),(.128,1.398),(.112,1.31),(.070,1.18),(.022,1.092)])
    j=jouter(p);return smax(smax(smax(j-.0085,-.004-j,.001),lap+.002,.004),.02-p[...,2],.002)-.001
def leaves(p):
    x=np.abs(p[...,0]);y=p[...,1];leaf=poly2(x,y,[(.042,1.488),(.036,1.447),(.049,1.392),(.081,1.420),(.083,1.470),(.066,1.500)])
    j=jouter(p)+.012*np.clip((y-1.43)/.06,0,1);return smax(smax(smax(j-.0165,-.004-j,.001),leaf+.002,.004),.0-p[...,2],.002)-.001
def vee(y):return np.interp(y,[.80,.90,.985,1.075,1.10,1.25,1.40,1.47,1.52],[.050,.030,.0015,.0015,.004,.036,.066,.074,.074])
def jacket(p):
    d=jouter(p);x=np.abs(p[...,0]);y=p[...,1]
    v=np.maximum((x-vee(y))*.93,-(p[...,2]-.0));d=smax(d,-v,.006)
    lap=poly2(x,y,[(.003,1.082),(.034,1.25),(.064,1.40),(.071,1.475),(.094,1.468),(.112,1.425),(.098,1.405),(.128,1.398),(.112,1.31),(.070,1.18),(.022,1.092)])
    # back collar
    col=np.abs(L((p-V(0,1.478,-.018))/V(.084,1,.076)*V(1,0,1))-1)*.078-.006
    col=smax(col,np.abs(y-1.478-.10*np.minimum(-p[...,2],.06))-.022,.006);col=smax(col,p[...,2]-.035,.01)
    d=smin(d,col,.008)
    # pockets
    pk=rbox(mir(p),(.108,.985,.10),(.050,.011,.08),.003);d=smin(d,smax(jouter(p)-.005,pk,.003),.002)
    bp=poly2(p[...,0],y,[(.075,1.268),(.135,1.282),(.135,1.299),(.075,1.285)]);d=smin(d,smax(smax(jouter(p)-.0035,bp,.003),-p[...,2],.002),.002)
    b=ell(p,(.006,1.045,.1235),(.0085,.0085,.005));return np.minimum(d,b)
ST=[(.84,.176,.122,-.006),(.98,.170,.120,-.006),(1.09,.152,.107,-.004),(1.20,.162,.114,-.004),(1.31,.174,.119,-.008),(1.385,.165,.107,-.014),(1.43,.135,.089,-.018),(1.462,.090,.072,-.020),(1.50,.064,.062,-.02)]
def shirt(p):
    x=np.abs(p[...,0]);y=p[...,1];z=p[...,2]
    base=loft(p,ST);d=base-.0015*noise(p,26,3.)
    v=np.maximum((x-np.interp(y,[1.355,1.37,1.47,1.52],[.0,.004,.044,.05])),-z);d=smax(d,-v,.004)
    pl=smax(base-.004,np.abs(p[...,0]-.004)-.014,.002);pl=smax(pl,np.maximum(y-1.355,-z),.002);d=np.minimum(d,pl)
    # stand collar + leaves
    r=L((p-V(0,1.49,-.018))/V(.067,1,.064)*V(1,0,1));c=np.abs(r-1)*.064-.0045
    c=smax(c,np.abs(y-1.492+.30*np.maximum(z,0))-.021,.004);c=smax(c,(z-.040),.006)
    return np.minimum(d,c)
def trousers(p):
    q=mir(p)
    d=loft(p,[(.865,.150,.098,-.008),(.91,.166,.116,-.010),(.98,.160,.112,-.006),(1.06,.148,.103,-.004),(1.10,.148,.102,-.004)])
    leg=smin(cap(q,HJ+V(.004,-.02,-.004),KN,.093,.066),cap(q,KN,AN+V(0,.0,.0),.066,.055),.03)
    f=np.clip((.62-p[...,1])/.2,0,1)*np.clip((p[...,1]-.05)/.1,0,1)
    leg=leg-.0040*np.sin(p[...,1]*72+3.4*np.sin(p[...,0]*31+1.)+p[...,2]*38+2.*np.sin(p[...,1]*23))*f*np.clip(1.2-np.abs(p[...,1]-.17)/.2,0,1)-.002*noise(p,34,5.)
    leg=smax(leg,.062-p[...,1],.004)
    d=smin(d,leg,.055)
    return d
def shoe(p): # character-left shoe; mirrored later
    q=p-V(AN[0],0,0);y=q[...,1];z=q[...,2]
    w=np.interp(z,[-.075,-.05,.0,.06,.11,.15,.175],[.024,.034,.036,.044,.047,.040,.022])
    foot=np.maximum(np.abs(q[...,0]-.003*np.clip(z/.1,0,1))-w,np.maximum(-.075-z,z-.178))
    h=np.interp(z,[-.08,-.03,.03,.08,.14,.18],[.088,.092,.090,.066,.050,.036])
    up=smax(smax(foot,y-h,.030),.018-y,.004)
    up=smin(up,cap(p,(AN[0],.075,-.018),(AN[0],.115,-.014),.042,.043),.015)
    up=smax(up,-cap(p,(AN[0],.125,-.014),(AN[0],.18,-.014),.036,.036),.004)
    so=smax(smax(foot-.004,np.abs(y-.013)-.013,.006),0*y-1,.001)
    lace=1e9*np.ones(y.shape)
    for k in range(5):
        zz=.035+.018*k;yy=np.interp(zz,[-.03,.03,.08,.14],[.092,.0885,.066,.050]);lace=np.minimum(lace,cap(q,(-.020,yy-.006,zz),(.020,yy-.001,zz+.004),.0034,.0034))
    return smin(smin(up,so,.002),lace,.002),so,lace
T_=V(0,0,1);N_=np.cross(T_,AD) # palm normal: into body/down
if N_[1]>0:N_=-N_
def hand(p):
    o=WR;R=np.stack([AD,N_,T_],1);q=(p-o)@R # x along fingers, y palm normal (palm side +), z thumb side
    d=rbox(q,(.050,0,0),(.044,.0135,.040),.0125)
    d=smin(d,cap(q,(-.045,0,0),(.02,0,0),.0275,.026),.02)
    fl=[(.031,.070,.0088),(.0105,.078,.0092),(-.0105,.073,.0088),(-.030,.058,.0078)]
    for i,(z,l,r) in enumerate(fl):
        a=V(.085-.003*abs(i-1),0,z);dirs=[.16+.05*i,.45+.06*i,.75+.06*i];ls=[l*.45,l*.32,l*.27]
        for dd,s in zip(dirs,ls):
            b=a+V(np.cos(dd),np.sin(dd),z*.6)*s;d=smin(d,cap(q,a,b,r,r*.93),.004);a=b;r*=.93
    a=V(.016,.006,.030)
    for v,s,r in [((.62,.30,.72),.042,.0125),((.82,.25,.42),.030,.0105),((.92,.28,.2),.022,.0092)]:
        b=a+V(*v)/np.linalg.norm(v)*s;d=smin(d,cap(q,a,b,r,r*.92),.010);a=b
    return d

def mesh(f,lo,hi,h,flip=False):
    lo=V(*lo);hi=V(*hi);n=np.ceil((hi-lo)/h).astype(int)+1
    g=np.stack(np.meshgrid(*[lo[i]+h*np.arange(n[i]) for i in range(3)],indexing='ij'),-1)
    vol=np.empty(n)
    for i in range(0,n[0],12):vol[i:i+12]=f(g[i:i+12])
    v,t,_,_=marching_cubes(vol,0,spacing=(h,)*3);v=v+lo
    def grad(v,e=.0009):
        return np.stack([f(v+e*np.eye(3)[i])-f(v-e*np.eye(3)[i]) for i in range(3)],-1)/(2*e)
    for _ in range(2):
        gr=grad(v);g2=(gr*gr).sum(-1);v=v-np.clip(f(v)/np.maximum(g2,.2),-h*.5,h*.5)[:,None]*gr
    nn=grad(v,.0016);nn/=np.maximum(L(nn),1e-9)[:,None]
    fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    if (fn*nn[t[:,0]]).sum()<0:t=t[:,::-1]
    # weld degenerate slivers
    key=np.round(v/(h*.34)).astype(np.int64);_,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    v=v[ix];nn=nn[ix];t=inv[t];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    return v,nn,t
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
HIP,SPN,CHS,NCK,HED,UA,FA,HN,UB,FB,HB,TA,SA,OA,TB,SB,OB=range(17)
def torsoW(v):
    y=v[:,1];W=np.zeros((len(v),17));a=ss(1.0,1.13,y);b=ss(1.16,1.32,y);c=ss(1.44,1.50,y)
    W[:,HIP]=1-a;W[:,SPN]=a*(1-b);W[:,CHS]=b;return W
def armW(v,W):
    for s,(u,f,h) in ((1,(UA,FA,HN)),(-1,(UB,FB,HB))):
        q=v*V(s,1,1);r=q-SH;t=r@AD;rad=L(r-t[:,None]*AD)
        k=ss(-.035,.075,t)*(1-ss(.078,.125,rad))*(q[:,0]>.08);k=np.where(t>.20,(rad<.14)*(q[:,0]>.24)*1.,k)
        e=ss(.285-.055,.285+.055,t);w=ss(.535-.02,.535+.012,t)
        W*= (1-k)[:,None];W[:,u]+=k*(1-e);W[:,f]+=k*e*(1-w);W[:,h]+=k*e*w
    return W
def legW(v,soft=1.):
    W=np.zeros((len(v),17));y=v[:,1];sd=ss(-.022,.022,v[:,0])
    th=ss(1.00,.85,y) if False else 1-ss(.86,.985,y);kn=1-ss(.505-.07,.505+.07,y);an=1-ss(.07,.115,y)
    W[:,HIP]=1-th*soft
    for s,(a,b,c) in ((sd,(TA,SA,OA)),(1-sd,(TB,SB,OB))):
        k=th*soft*s;W[:,a]=k*(1-kn);W[:,b]=k*kn*(1-an*.0);W[:,c]=0
    return W
out=[]
def cull(v,n,t,col,W,f,d):
    k=f(v)>-d;kt=k[t].any(1);t=t[kt];u,inv=np.unique(t,return_inverse=True)
    return v[u],n[u],inv.reshape(-1,3),(col if np.ndim(col)==1 else col[u]),W[u]
def add(v,n,t,col,W,mat):
    out.append([v,n,t,np.broadcast_to(np.array(col,float),(len(v),3)).copy() if np.ndim(col)==1 else col,W,np.full(len(v),mat)])
    print(mat,len(v),len(t))
hx=lambda s:np.array([int(s[i:i+2],16)/255 for i in (0,2,4)])
# head
v,n,t=mesh(head,(-.115,1.30,-.13),(.115,1.80,.125),.0052)
keep=v[:,1]>1.32;W=np.zeros((len(v),17));y=v[:,1];h=ss(1.515,1.575,y-.35*v[:,2]*.4);nk=ss(1.43,1.49,y);W[:,HED]=h;W[:,NCK]=(1-h)*nk;W[:,CHS]=(1-h)*(1-nk)
add(*cull(v,n,t,hx('cc9672'),W,lambda p:np.minimum(np.minimum(hairbase(p),shirt(p)),jacket(p)),.004),0)
v,n,t=mesh(hair,(-.115,1.58,-.14),(.115,1.83,.115),.0050);W=np.zeros((len(v),17));W[:,HED]=1
add(*cull(v,n,t,hx('17130f'),W,head,.004),1)
v,n,t=mesh(shirt,(-.20,.98,-.15),(.20,1.54,.15),.0085);W=torsoW(v);add(*cull(v,n,t,hx('e6e5e1'),W,jacket,.004),2);v=out[-1][0]
out[-1][3][(np.abs(v[:,0]-.004)<.0055)&(v[:,2]>0)&(np.min([np.abs(v[:,1]-k) for k in(1.13,1.21,1.29)],0)<.006)]=hx('b9b6ad')
v,n,t=mesh(jacket,(-.62,.80,-.18),(.62,1.53,.17),.0105);W=armW(v,torsoW(v));
hem=(1-ss(.84,.97,v[:,1]))*.45*(1-(W[:,UA]+W[:,FA]+W[:,UB]+W[:,FB]));sd=ss(-.05,.05,v[:,0]);W*=(1-hem)[:,None];W[:,TA]+=hem*sd;W[:,TB]+=hem*(1-sd)
add(v,n,t,hx('171c2d'),W,3)
v,n,t=mesh(lapels,(-.14,1.06,0),(.14,1.50,.16),.0052);add(*cull(v,n,t,hx('141928'),armW(v,torsoW(v)),jouter,.001),3)
v,n,t=mesh(leaves,(-.10,1.35,0),(.10,1.52,.16),.0034);add(*cull(v,n,t,hx('e6e5e1'),torsoW(v),jouter,.0),2)
v,n,t=mesh(trousers,(-.24,.05,-.16),(.24,1.12,.15),.0125);add(*cull(v,n,t,hx('23252e'),legW(v),jacket,.006),4)
for s in (1,-1):
    v,n,t=mesh(lambda p:shoe(p)[0],(.03,-.01,-.09),(.17,.17,.19),.0062)
    _,so,la=shoe(v);c=np.where((so<.0022)[:,None],hx('dedcd6'),np.where((la<.002)[:,None],hx('ffffff'),hx('d9d7d0')));c=np.where((v[:,1]<.0265)[:,None]&(v[:,1]>.0215)[:,None],hx('6b43e6'),c)
    if s<0:v=v*V(-1,1,1);n=n*V(-1,1,1);t=t[:,::-1]
    W=np.zeros((len(v),17));W[:,OA if s>0 else OB]=1;add(v,n,t,c,W,5)
    v,n,t=mesh(hand,tuple(WR-V(.06,.17,.07)),tuple(WR+V(.17,.06,.10)),.0050)
    if s<0:v=v*V(-1,1,1);n=n*V(-1,1,1);t=t[:,::-1]
    W=np.zeros((len(v),17));k=ss(-.02,.012,(v*V(s,1,1)-WR)@AD);W[:,FA if s>0 else FB]=1-k;W[:,HN if s>0 else HB]=k;add(v,n,t,hx('c8926e'),W,6)
# AO in rest pose
def allsdf(p):
    a=np.minimum(np.minimum(head(p),hairbase(p)-.006),np.minimum(jacket(p),trousers(p)));a=np.minimum(a,np.minimum(lapels(p),leaves(p)))
    return np.minimum(a,shirt(p))
off=0;P=[];N=[];C=[];I=[];BW=[];M=[]
for v,n,t,c,W,m in out:
    ao=np.ones(len(v))
    if m[0]!=5:
        for h,k in((.012,.55),(.035,.5),(.08,.4)):
            ao*=1-k*np.clip(1-allsdf(v+n*h)/h,0,1)
    c=c*(.35+.65*ao)[:,None] if m[0]!=1 else c*(.5+.5*ao)[:,None]
    P.append(v);N.append(n);C.append(c);BW.append(W);M.append(m);I.append(t+off);off+=len(v)
P=np.concatenate(P);N=np.concatenate(N);C=np.concatenate(C);BW=np.concatenate(BW);M=np.concatenate(M);I=np.concatenate(I)
ix=np.argsort(-BW,1)[:,:4];w=np.take_along_axis(BW,ix,1);w/=w.sum(1,keepdims=True);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1);ix[w8==0]=0
print('verts',len(P),'tris',len(I),P.min(0),P.max(0))
assert len(P)<65536
def planar(a):return np.ascontiguousarray(a.T)
q=np.round(P/2.0*32767).astype('<i2')
blob=b''.join([planar(q).tobytes(),planar(np.round(N*127).astype('i1')).tobytes(),planar((np.clip(C,0,1)*255).astype('u1')).tobytes(),M.astype('u1').tobytes(),planar(ix.astype('u1')).tobytes(),planar(w8.astype('u1')).tobytes()])
d=I.astype(np.int32).ravel();dd=np.diff(d,prepend=0)
blob+=b'\0'*(-len(blob)%4)+dd.astype('<i4').tobytes()
z=zlib.compress(blob,9);print('raw',len(blob),'z',len(z))
# ---- painted face (front projection x:-.1...1  y:EY-.14..EY+.06)
S=768;ppm=S/.2;img=np.zeros((S,S,4),np.float32)
X=lambda x:int((x+.1)*ppm);Y=lambda y:int((.06-y)*ppm)
def lay(col,mask,blur=0,a=1):
    global img
    m=mask.astype(np.float32)/255
    if blur:m=cv2.GaussianBlur(m,(0,0),blur)
    m=(m*a)[...,None];c=np.array(list(hx(col)),np.float32)
    A=img[...,3:];o=m+A*(1-m);img=np.concatenate([(c*m+img[...,:3]*A*(1-m))/np.maximum(o,1e-5),o],-1)
def blank():return np.zeros((S,S),np.uint8)
def pl(pts):m=blank();cv2.fillPoly(m,[np.array([[X(a),Y(b)] for a,b in pts],np.int32)],255,cv2.LINE_AA);return m
def hairs(n,fn,th=2):
    m=blank()
    for _ in range(n):
        (x0,y0),(x1,y1)=fn();cv2.line(m,(X(x0),Y(y0)),(X(x1),Y(y1)),255,th,cv2.LINE_AA)
    return m
m=blank();cv2.ellipse(m,(X(0),Y(-.078)),(int(.047*ppm),int(.050*ppm)),0,0,360,255,-1);lay('8a5b41',m,30,.30)    # beard shadow
for s in(1,-1):
    m=blank();cv2.ellipse(m,(X(s*.040),Y(-.030)),(int(.018*ppm),int(.014*ppm)),0,0,360,255,-1);lay('c56a4e',m,22,.35)
    m=blank();cv2.ellipse(m,(X(s*.0315),Y(.000)),(int(.021*ppm),int(.013*ppm)),0,0,360,255,-1);lay('7a4c37',m,9,.38)
    e=[(s*(.0315+.0150*np.cos(a)),-.0005+(.0050 if np.sin(a)>0 else .0046)*np.sin(a)) for a in np.linspace(0,2*np.pi,40)];em=pl(e);lay('dccfc6',em,1.5)
    m=blank();cv2.circle(m,(X(s*.0312),Y(.0010)),int(.0060*ppm),255,-1,cv2.LINE_AA);m=np.minimum(m,em);lay('2a1a12',m,1)
    m=blank();cv2.circle(m,(X(s*.0312+.0022),Y(.0028)),int(.0011*ppm),255,-1,cv2.LINE_AA);lay('ffffff',m,.8)
    up=[(s*(.0315+.0158*np.cos(a)),-.0003+.0055*np.sin(a)) for a in np.linspace(0.02,np.pi-.02,24)];m=blank();cv2.polylines(m,[np.array([[X(a),Y(b)] for a,b in up],np.int32)],False,255,7,cv2.LINE_AA);lay('170e0a',m,1.2)
    lo=[(s*(.0315+.0150*np.cos(a)),-.0005-.0047*np.sin(a)) for a in np.linspace(0.1,np.pi-.1,24)];m=blank();cv2.polylines(m,[np.array([[X(a),Y(b)] for a,b in lo],np.int32)],False,255,3,cv2.LINE_AA);lay('5a3325',m,1.4,.8)
    b=[(s*.0125,.0165),(s*.014,.0225),(s*.034,.0275),(s*.0475,.0225),(s*.053,.0165),(s*.046,.0185),(s*.032,.0205)];lay('1a120d',pl(b),3.2,.97)
    lay('140d09',hairs(90,lambda:(lambda u:((s*(.0135+.036*u),.0175+.004*np.sin(u*2.6)),(s*(.0165+.037*u),.0235+.0045*np.sin(u*2.6))))(rng.random())),1,.75)
    m=blank();cv2.ellipse(m,(X(s*.0072),Y(-.0425)),(int(.0042*ppm),int(.0022*ppm)),0,0,360,255,-1);lay('4a271b',m,2.5,.85)
    mu=[(s*.001,-.0475),(s*.006,-.0465),(s*.018,-.0510),(s*.0275,-.0600),(s*.0255,-.0625),(s*.017,-.0562),(s*.001,-.0545)];lay('1b110c',pl(mu),4,.82)
lip=[(-.0235,-.0640),(-.010,-.0572),(0,-.0588),(.010,-.0572),(.0235,-.0640),(.012,-.0735),(0,-.0752),(-.012,-.0735)];lay('9c5a4a',pl([(a*.9,b*.985-.0008) for a,b in lip]),4,.62)
m=blank();cv2.polylines(m,[np.array([[X(a),Y(b)] for a,b in[(-.0225,-.0622),(-.011,-.0648),(0,-.0650),(.011,-.0648),(.0225,-.0622)]],np.int32)],False,255,4,cv2.LINE_AA);lay('4b2019',m,1.5,.9)
lay('1c120d',pl([(-.0045,-.0770),(.0045,-.0770),(.0062,-.0880),(-.0062,-.0880)]),3.5,.8)
ch=[(-.027,-.0850),(-.020,-.0905),(-.008,-.0875),(0,-.0860),(.008,-.0875),(.020,-.0905),(.027,-.0850),(.026,-.1010),(.015,-.1150),(0,-.1190),(-.015,-.1150),(-.026,-.1010)];lay('1a110c',pl(ch),7,.90)
lay('120b08',hairs(260,lambda:(lambda x,y:((x,y),(x*1.05,y-.006)))(rng.uniform(-.022,.022),rng.uniform(-.112,-.088))),1.2,.4)
im=(np.clip(img,0,1)*255).astype(np.uint8);pass
ok,buf=cv2.imencode('.webp',im[...,[2,1,0,3]],[cv2.IMWRITE_WEBP_QUALITY,82]);print('face',len(buf))
open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','src','scene','characterData.js'),'w').write('// Generated by tools/character.py. Sculpted from signed-distance shapes, then packed.\nexport const VERTS=%d,TRIS=%d,EYE_Y=%g\nexport const FACE="data:image/webp;base64,%s"\nexport const MESH="%s"\n'%(len(P),len(I),EY,base64.b64encode(buf).decode(),base64.b64encode(z).decode()))
