"""Reference-driven sculpt and UV bake for the original Embermage turnaround.
No external model/API. The art was generated for ASHWROUGHT.
Run with system Python (numpy, scipy, PIL); then run embermage-blender.py in Blender.
The surfaces are deliberately fitted with independent anatomy/garment profiles,
not primitive blocks. Source color is projected onto a UV atlas, not a billboard.
"""
from pathlib import Path
from math import pi
import json, base64, struct
import numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import binary_fill_holes, binary_opening, binary_closing, binary_erosion, label, distance_transform_edt
ROOT=Path(__file__).resolve().parents[2]
REF=ROOT/'tools/character/embermage-reference'
S={k:np.asarray(Image.open(REF/f'{k}.jpg').convert('RGB'),dtype=np.float32) for k in ['front','side','back','staff']}
parts=[]; tiles={}
# Remove the studio backdrop from projection, using row-wise background
# measurements and nearest valid surface samples. This is texture preparation,
# never a cutout or sprite in the game.
for key in ('front','side','back'):
    im=S[key]; h,w=im.shape[:2]
    bg=np.median(np.concatenate([im[:,:5],im[:,-5:]],axis=1),axis=1)
    delta=np.linalg.norm(im-bg[:,None,:],axis=-1)
    mask=delta>23
    mask=binary_closing(mask,iterations=2)
    filled=binary_fill_holes(mask)
    labs,num=label(filled & ~mask); sizes=np.bincount(labs.ravel());small=sizes<120;small[0]=False
    mask|=small[labs]
    mask=binary_erosion(binary_opening(mask,iterations=1),iterations=2)
    # The floor shadow below the soles is not part of the character.
    mask[843:]=False
    _,idx=distance_transform_edt(~mask,return_indices=True)
    S[key]=np.where(mask[...,None],im,im[idx[0],idx[1]])

# (source y, front centre, front half width, profile centre, profile half depth, game local y)
# measured from the three orthographic drawings; the last field follows the existing joint chain.
def sample(im,x,y):
    x=np.clip(x,0,im.shape[1]-1.001);y=np.clip(y,0,im.shape[0]-1.001)
    i=x.astype(int);j=y.astype(int);fx=(x-i)[...,None];fy=(y-j)[...,None]
    return (1-fy)*((1-fx)*im[j,i]+fx*im[j,i+1])+fy*((1-fx)*im[j+1,i]+fx*im[j+1,i+1])
def rows_eval(rows,t):
    a=np.asarray(rows,float)
    return PchipInterpolator(np.linspace(0,1,len(rows)),a,axis=0)(t)
def surface(name,bone,rows,sz=(256,256),n=40,m=24,arc=(0,2*pi),center=None,zbase=140,side=.65,fold=0,hem=0,head=False,cap=True,flared=False,backdrop=0,wide=0,straight_z=True):
    # Start at the front-facing midline; source view is a consistent A-pose.
    def eval_surface(u,v):
        r=rows_eval(rows,v);yy,cx,rx,sc,rz,ly=np.moveaxis(r,-1,0)
        theta=arc[0]+u*(arc[1]-arc[0])
        si=np.sin(theta);co=np.cos(theta)
        if flared: # Long coat has asymmetric, shorter front hem; rear hangs lower.
            shorten=np.maximum(co,0)*v**5*70
            yy=yy-shorten;ly=ly+shorten*.0022
        if backdrop:
            drop=np.maximum(-co,0)**1.2*v**4*backdrop
            yy=yy+drop;ly=ly-drop*.0022
        if hem:
            shorten=(.5+.5*np.sin(theta*2+1.4))*v**4*hem
            yy=yy-shorten;ly=ly+shorten*.0022
        # Broad folds sculpted into the actual volume, then acquire image shading.
        wave=1+fold*np.sin(theta*7+v*3.5)*(v*.6+.4)
        # face front is flatter at cheeks; nose and brow are localized sculpted forms.
        front=np.maximum(co,0)
        if head:
            face= np.exp(-((yy-67)/30)**4)
            bump= (6.5*np.exp(-((yy-67)/8)**2)+2*np.exp(-((yy-48)/6)**2))*np.exp(-(si/.18)**2)*front
            zpix=sc+rz*co + face*4.1*front*(1-abs(si)) + bump
            xpix=cx+rx*si
        else:
            xpix=cx+rx*si*wave;zpix=sc+rz*co*wave
        # Keep reference A-pose spread in projection, not in rig-space limb centre.
        x=(xpix-(cx if center=='straight' else center if center is not None else 184))*.00212
        if wide: x=x*(1+wide*np.exp(-((yy-167)/54)**2))
        z=(zpix-(sc if center=='straight' and straight_z else zbase))*.00205
        # local shape widths for hands/face and coat derive from source; scale not art style.
        return x,ly,z,xpix,zpix,yy,theta
    u,v=np.meshgrid(np.linspace(0,1,n+1),np.linspace(0,1,m+1))
    x,y,z,*_=eval_surface(u,v);p=np.stack([x,y,z],axis=-1).reshape(-1,3)
    # UV seams duplicate only the first/last column, preserve continuous surface.
    uv=np.stack([u,v],axis=-1).reshape(-1,2)
    ix=[]
    for j in range(m):
        for k in range(n):
            a=j*(n+1)+k;b=a+n+1
            ix.extend([a,b,a+1,a+1,b,b+1])
    # Seal closed surfaces with small rounded end caps. Garment is a real open shell.
    if cap and abs(arc[1]-arc[0]-2*pi)<.01:
        for j,reverse in [(0,False),(m,True)]:
            idx=len(p);ring=p[j*(n+1):j*(n+1)+n]
            p=np.vstack([p,ring.mean(axis=0)]);uv=np.vstack([uv,[.5,j/m]])
            for k in range(n):
                a=j*(n+1)+k;b=j*(n+1)+k+1
                ix.extend([idx,b,a] if reverse else [idx,a,b])
    w,h=sz;tu,tv=np.meshgrid(np.linspace(0,1,w),np.linspace(0,1,h))
    _,_,_,xp,zp,yp,theta=eval_surface(tu,tv)
    sn=np.sin(theta);cs=np.cos(theta)
    # Orthographic three-view projection; backside front left/right are reversed.
    fx=365-xp;bx=xp
    # For the open coat, sample the visible fabric, not the exposed hands,
    # trousers or boots that occlude the art in a front/side projection.
    szp=zp
    if 'split coat' in name:
        fx=np.where(fx<184,np.clip(fx,67,144),np.clip(fx,224,301))
        szp=np.where(yp<468,np.minimum(zp,103),zp)
        # the front tips end earlier than the back of the real garment
        ypF=np.minimum(yp,626)
    else:ypF=yp
    f=sample(S['front'],fx,ypF)
    b=sample(S['back'],bx,yp)
    s=sample(S['side'],szp,yp)
    wf=np.maximum(cs,0)**1.25;wb=np.maximum(-cs,0)**1.25
    ws=abs(sn)**2*side
    # Occluded side regions are charcoal fabric from the nearest usable front/back,
    # not invented texture detail. Put the main face through front projection.
    if side<.1:
        wf+=.25*abs(sn);wb+=.25*abs(sn)
    if head: wf+=.33*np.maximum(cs,0)*np.exp(-((yp-68)/35)**4)
    # prevent a local patch of the gray studio background appearing on the asset.
    def confidence(c):
        return np.clip(np.linalg.norm(c-np.array([178,165,158]),axis=-1)/26,.15,1)
    wf*=confidence(f);wb*=confidence(b);ws*=confidence(s)
    den=np.maximum(wf+wb+ws,.001)
    rgb=(f*wf[...,None]+b*wb[...,None]+s*ws[...,None])/den[...,None]
    tiles[name]=np.uint8(np.clip(rgb,0,255))
    parts.append(dict(name=name,bone=bone,p=p,uv=uv,ix=np.array(ix,dtype=np.uint16),tile=name))
# Head and neck, reconstructed as a real rounded head with nose bridge, brow,
# beard jaw and tapered sculpted silhouette. Texture detail comes from the art.
surface('sculpted swept hair','head',[
 (13,183,4,132,4,.278),(18,182,25,132,29,.266),(28,182,38,131,42,.244),
 (44,183,41,137,47,.202),(56,184,38,142,46,.172),(68,183,35,148,43,.137),
 (82,184,30,146,43,.102),(96,184,24,152,32,.072),(107,185,17,154,23,.046),
 (118,185,18,146,23,.018),(122,185,19,146,23,.005)
],(448,384),64,42,zbase=140,head=True,side=1)
surface('tailored sculpted torso','body',[
 (108,185,19,143,28,.59),(121,185,33,143,34,.565),(145,185,62,139,46,.51),
 (169,185,75,137,49,.445),(198,185,70,139,51,.38),(230,185,61,141,44,.30),
 (260,186,57,144,42,.225),(290,185,61,143,46,.14),(320,185,65,144,45,.057),
 (347,185,67,144,44,-.014),(366,185,63,143,42,-.06)
],(512,448),56,32,fold=.018,side=.75,wide=.18)
# Asymmetric upper mantle: open at front for the harness; real thickness and overlapped fabric.
surface('layered shoulder mantle','body',[
 (106,185,22,132,37,.605),(123,186,43,125,38,.563),(142,184,78,128,51,.523),
 (159,184,108,131,65,.465),(186,184,123,124,72,.41),
 (207,184,122,119,68,.354),(237,184,102,120,51,.267)
],(512,320),56,24,arc=(.68,2*pi-.68),fold=.027,hem=24,cap=False,side=.9,backdrop=105)
surface('embroidered split coat','coat',[
 (317,184,57,144,48,.11),(352,184,75,145,52,.025),(395,184,91,137,55,-.075),
 (452,184,99,133,64,-.20),(520,184,111,129,73,-.34),(586,184,124,126,83,-.48),
 (652,184,136,123,90,-.62),(714,184,122,127,86,-.73)
],(768,640),72,48,arc=(.52,2*pi-.52),fold=.032,flared=True,cap=False,side=.86)
# Both arms, reference A-pose projected back into local hanging joint space.
for side_sign in (-1,1):
    sgn=side_sign;tag='L' if sgn<0 else 'R'
    def cx(x):return x if sgn<0 else 367-x
    # Shoulder anatomy, full shape and fabric fold at elbow; joint overlap is deliberate.
    surface('sleeve '+tag,'arm'+tag,[
     (152,cx(91),26,131,36,.055),(173,cx(88),35,129,42,.01),
     (203,cx(80),34,129,40,-.062),(241,cx(73),29,130,35,-.15),
     (274,cx(64),25,132,31,-.237),(304,cx(56),22,136,27,-.315),
     (317,cx(55),18,137,23,-.34)
    ],(256,256),36,22,center='straight',side=.74,fold=.035)
    surface('engraved bracer '+tag,'elbow'+tag,[
     (282,cx(60),19,135,23,.048),(297,cx(57),24,136,25,.02),
     (323,cx(52),26,140,28,-.045),(346,cx(47),23,145,26,-.108),
     (371,cx(42),21,149,23,-.17),(390,cx(40),19,151,21,-.22),
     (411,cx(39),18,154,19,-.285),(417,cx(39),16,154,17,-.30)
    ],(256,256),36,24,center='straight',side=.8,fold=.014)
    # Palm volume (fingers modelled separately to create an actual hand silhouette).
    surface('articulated palm '+tag,'hand'+tag,[
      (393,cx(39),16,153,18,.04),(408,cx(39),20,157,18,.007),
      (423,cx(40),19,159,15,-.023),(435,cx(39),13,160,13,-.052),
      (439,cx(37),8,160,9,-.059)
    ],(128,160),30,18,center='straight',side=.55)
    # Fitted thigh and knee. Side view is obscured by the open coat; use front/rear cloth.
    surface('tailored trousers '+tag,'leg'+tag,[
     (375,cx(128),31,140,41,.052),(410,cx(129),37,140,42,-.03),
     (465,cx(128),37,139,42,-.13),(530,cx(130),34,138,37,-.27),
     (591,cx(130),29,137,34,-.385),(626,cx(130),27,136,32,-.447)
    ],(256,288),36,24,center='straight',side=.06,fold=.045)
    surface('engraved shin '+tag,'knee'+tag,[
     (598,cx(128),27,131,31,.055),(626,cx(126),29,133,32,.01),
     (652,cx(124),27,131,31,-.05),(690,cx(123),25,127,28,-.13),
     (731,cx(121),23,124,25,-.22),(766,cx(119),21,122,23,-.31),
     (786,cx(117),20,122,23,-.405),(795,cx(117),21,123,24,-.43)
    ],(256,288),36,26,center='straight',side=.75,fold=.017)
    surface('leather boot '+tag,'ankle'+tag,[
     (765,cx(117),21,125,23,.09),(789,cx(116),23,135,35,.042),
     (812,cx(112),28,155,48,-.013),(831,cx(110),32,155,54,-.059),
     (840,cx(110),31,155,54,-.082)
    ],(256,160),36,18,center='straight',side=.85,zbase=122,straight_z=False)
    # Separate dark leather fingers taper and follow knuckle bend; staff hand wraps the grip.
    # These are actual volume geometry with colour from the visible reference palm.
    for j in range(4):
      a=(j-1.5)*.018;ln=[.075,.088,.083,.065][j]
      # map hand's reference fingers, while geometry is an articulated curved tube.
      rs=[(420,cx(34+j*4),4,156,5,-.03),(431,cx(34+j*4),4.5,158,5,-.055),(443,cx(34+j*4),4,161,4,-.03-ln*.75),(452,cx(34+j*4),2.5,164,3,-.03-ln)]
      nm='finger '+tag+str(j)
      surface(nm,'hand'+tag,rs,(32,64),12,10,center='straight',side=.35)
      pt=parts[-1]['p'];pt[:,0]+=a;pt[:,2]+=.027*(np.clip((-pt[:,1]-.025)/.09,0,1)**1.4) if tag=='R' else -.006
    surface('thumb '+tag,'hand'+tag,[(413,cx(52),4,155,5,-.008),(422,cx(52),5,158,5,-.022),(434,cx(53),3,160,4,-.046)],(32,64),12,10,center='straight',side=.3)
    parts[-1]['p'][:,0]+=-sgn*.038;parts[-1]['p'][:,2]+=.016
# Physical staff, actual asymmetric crescent contours. The bake retains forged
# bands, etched ornamentation and amber gem from the approved concept.
def staff_y(px):return 1.05-(px-21)*1.81/963
def staff_section(name,rows,n=22,m=40):
    a=np.asarray(rows,float);u,v=np.meshgrid(np.linspace(0,1,n+1),np.linspace(0,1,m+1))
    r=PchipInterpolator(np.linspace(0,1,len(rows)),a,axis=0)(v)
    yp,cx,rad=np.moveaxis(r,-1,0);ang=2*pi*u
    x=(cx-79+rad*np.sin(ang))*.003;y=staff_y(yp);z=rad*.003*np.cos(ang)
    p=np.stack([x,y,z],-1).reshape(-1,3)
    uv=np.stack([u,v],-1).reshape(-1,2)
    ix=[]
    for j in range(m):
     for k in range(n):
      i=j*(n+1)+k;b=i+n+1;ix.extend([i,b,i+1,i+1,b,b+1])
    w,h=128,640;tu,tv=np.meshgrid(np.linspace(0,1,w),np.linspace(0,1,h));r=PchipInterpolator(np.linspace(0,1,len(rows)),a,axis=0)(tv);yp,cx,rad=np.moveaxis(r,-1,0)
    tiles[name]=np.uint8(sample(S['staff'],cx+rad*.83*np.sin(2*pi*tu),yp))
    parts.append(dict(name=name,bone='weapon',p=p,uv=uv,ix=np.array(ix,dtype=np.uint16),tile=name))
staff_section('engraved staff shaft',[(194,78,12),(215,79,10),(240,80,7),(285,80,8),(350,80,8),(470,80,7),(600,80,8),(701,80,7),(825,80,7),(900,80,9),(925,80,13),(949,80,8),(985,80,.5)])
# Crown polygons are extruded with rounded inset edges rather than flat cards.
tiles['staff face']=np.asarray(Image.open(REF/'staff.jpg').resize((160,1024)).convert('RGB'))
def crown(name,poly,depth,bone='weapon'):
    # all polygon coordinates defined in staff image pixels.
    verts=[];uv=[];k=len(poly)
    # front/back face plus bevel edge profile
    pc=np.asarray(poly,float);center=pc.mean(axis=0)
    for z,shrink in [(-depth,.91),(-depth*.58,1),(depth*.58,1),(depth,.91)]:
      for x,y in center+(pc-center)*shrink:
        verts.append(((x-79)*.003,staff_y(y),z));uv.append((x/135,y/1024))
    ix=[]
    # triangulate concave outline via Blender in second stage. Ear clipping 2D.
    def earclip(points):
      inds=list(range(len(points)));tris=[]
      area=sum(points[i,0]*points[(i+1)%len(points),1]-points[(i+1)%len(points),0]*points[i,1] for i in range(len(points)))
      if area<0:inds.reverse()
      def cross(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
      for _ in range(len(points)**2):
       if len(inds)<3:break
       found=False
       for j,b in enumerate(inds):
        a,c=inds[j-1],inds[(j+1)%len(inds)]
        if cross(points[a],points[b],points[c])<=0:continue
        if any(min(cross(points[a],points[b],points[q]),cross(points[b],points[c],points[q]),cross(points[c],points[a],points[q]))>=0 for q in inds if q not in (a,b,c)):continue
        tris.append((a,b,c));inds.pop(j);found=True;break
       if not found:break
      return tris
    tri=earclip(pc)
    for a,b,c in tri:ix.extend([a,b,c,3*k+c,3*k+b,3*k+a])
    for j in range(3):
     for i in range(k):
      a=j*k+i;b=j*k+(i+1)%k;ix.extend([a,b,b+k,a,b+k,a+k])
    parts.append(dict(name=name,bone=bone,p=np.asarray(verts),uv=np.asarray(uv),ix=np.array(ix,dtype=np.uint16),tile='staff face'))
crown('forged flame crown',[(105,22),(68,38),(37,61),(17,85),(7,126),(19,112),(41,92),(47,117),(60,139),(71,157),(85,139),(77,129),(59,114),(49,92),(57,68),(77,43)],.021)
crown('outer bronze crescent',[(79,73),(94,82),(111,103),(125,125),(123,148),(113,167),(91,190),(79,203),(64,191),(84,173),(103,151),(111,126),(103,106),(92,88)],.018)
crown('inner bronze crescent',[(31,97),(29,131),(34,154),(45,174),(60,191),(79,207),(88,198),(68,183),(53,165),(44,143),(42,120)],.020)
crown('ember crystal',[(79,87),(93,106),(96,121),(89,136),(79,149),(64,130),(61,116),(67,103)],.025)
# Tiny physical chain links joining the hanging amber stone to the crescent.
for i in range(5):
    k=24;l=8;p=[];uv=[];ix=[]
    for j in range(k+1):
      a=2*pi*j/k
      for q in range(l+1):
        b=2*pi*q/l
        xx=(.007+.002*np.cos(b))*np.cos(a);yy=(.007+.002*np.cos(b))*np.sin(a);zz=.002*np.sin(b)
        if i%2:xx,zz=zz,xx
        p.append((xx,staff_y(42+i*10)+yy,zz));uv.append((79/135,(42+i*10)/1024))
        idx=j*(l+1)+q
        if j and q:ix.extend([idx-l-2,idx-1,idx,idx-l-2,idx,idx-l-1])
    parts.append(dict(name='chain link '+str(i),bone='weapon',p=np.array(p),uv=np.array(uv),ix=np.array(ix,dtype=np.uint16),tile='staff face'))
# Two small belt objects have actual raised volumes with the book and phial texture.
# Their projection is sampled from their own source image bounds. Their geometry
# joins the body node, not the arm, so equipment follows the hip during casting.
def front_prop(name,bone,bounds,local_y,center_x,depth,shape='book'):
    x0,y0,x1,y1=bounds
    w,h=128,160;u,v=np.meshgrid(np.linspace(0,1,w),np.linspace(0,1,h));tiles[name]=np.uint8(sample(S['front'],x0+u*(x1-x0),y0+v*(y1-y0)))
    # rounded rectangle volume with chamfer corners; real side thickness.
    width=(x1-x0)*.00212;height=(y1-y0)*.00212
    poly=[(-.46,.5),(.46,.5),(.5,.42),(.5,-.42),(.46,-.5),(-.46,-.5),(-.5,-.42),(-.5,.42)]
    p=[];uv=[]
    for z,sh in [(.071,.9),(.071+depth*.3,1),(.071+depth, .91)]:
      for x,y in poly:
        p.append((center_x+x*width*sh,local_y+y*height*sh,z))
        uv.append((.5+x*sh,.5-y*sh))
    ix=[]
    for k in range(1,7):ix.extend([16,16+k,16+k+1,0,k+1,k])
    for j in range(2):
      for i in range(8):
        a=j*8+i;b=j*8+(i+1)%8;ix.extend([a,b,b+8,a,b+8,a+8])
    parts.append(dict(name=name,bone=bone,p=np.array(p),uv=np.array(uv),ix=np.array(ix,dtype=np.uint16),tile=name))
front_prop('rune bound tome','hips',(78,328,144,421),-.055,.14,.045)
front_prop('ember phial L','hips',(236,345,255,392),-.042,-.118,.033)
front_prop('ember phial R','hips',(257,345,279,392),-.042,-.16,.035)
# Atlas packing with replicated padding. UV coordinates bottom-up.
A=2048;atlas=np.zeros((A,A,3),np.uint8);atlas[:]=[46,32,27];pack={}
x=y=4;row=0
for name,t in sorted(tiles.items(),key=lambda kv:-kv[1].shape[0]):
 h,w=t.shape[:2]
 if x+w+5>A:x=4;y+=row+8;row=0
 if y+h+4>A:raise RuntimeError(('Atlas full',name,x,y,w,h))
 atlas[y-2:y+h+2,x-2:x+w+2]=np.pad(t,((2,2),(2,2),(0,0)),mode='edge')
 pack[name]=(x,y,w,h);x+=w+8;row=max(row,h)
for part in parts:
 x,y,w,h=pack[part.pop('tile')];uv=part['uv'];part['uv']=np.stack([(x+.5+uv[:,0]*(w-1))/A,1-(y+.5+uv[:,1]*(h-1))/A],axis=1)
 part['p']=np.round(part['p'],5).tolist();part['uv']=np.round(part['uv'],6).tolist();part['ix']=part['ix'].tolist()
Image.fromarray(atlas).save(ROOT/'public/models/embermage-atlas.webp',quality=91,method=6)
out=ROOT/'tools/character/embermage-reference/sculpt-mesh.json';out.write_text(json.dumps(parts,separators=(',',':')))
print('Sculpt:',len(parts),'separate detailed surfaces;',sum(len(p['ix'])//3 for p in parts),'triangles, atlas',A)
