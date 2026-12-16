// NEAR Home. One media clock drives the type and the sampled lake reflection.
import { PULL } from './pull'
import { makeOcean, OCEAN_L } from './ocean'
const fragment = `#version 300 es
precision highp float;
uniform sampler2D scene,letters,plate,farl,matte,mvt,lpt;   // v09: mvt: the rendered move (scrubbed by scroll), lpt: the rendered rest loop   // v08: the world plate (the film's frame 0 widened, graded to the film), the far-range layer, the near range's matte
uniform float t,H,mobile,gate;
// the film's texture (Dec 16, 2026, Safari): the film is uploaded whole (texImage2D, WebKit's GPU path for video) at its own size, so a cropped film
// (lake-top: the frame's top 560 of 900 rows) fills only part of the layout the shader reads in. scy maps the layout's v onto it (900/560; 1 for a
// full film); below the crop CLAMP_TO_EDGE runs the last row down, as the seed's own copy of that row did.
uniform float scy;
vec4 scn(sampler2D s,vec2 u){return texture(s,vec2(u.x,u.y*scy));}
vec4 scnG(sampler2D s,vec2 u,vec2 dx,vec2 dy){vec2 k=vec2(1.,scy);return textureGrad(s,u*k,dx*k,dy*k);}
// v09 (?video=1): the water is rendered video, not the projection. vm: on; lx: the rest loop (0) to the move (1); cxc: the captures' cx (1920 x 1080);
// mvp, lpp: the move's and the loop's pose in the capture (its foot, its scale): every pixel maps to where the capture saw it
uniform float vm,lx,cxc;uniform vec2 mvp,lpp;
// v10 (?water=1; Lawrence: "this feels fake, I don't feel the depth in the foreground ... the reflection of the water also separates from the mountains"):
// the water is a surface in the world, not a picture. wv: on; rt: real time (s), so the ripples never jump at the film's loop.
uniform float wv,rt,sv,wr;
// v11 (?water=2; Lawrence: "photo real cinematic ... water all in code ... a plate for the mountains and realtime for the water"): the lake simulated
// (./ocean.js: an FFT wave spectrum on the GPU) and shaded as water from the first frame. wsA, wsB: the surface's slopes (two cascades each);
// wvr: their squared slopes (the variance a pixel's footprint averages away); wL: the cascades' lengths, in camera heights
uniform sampler2D wsA,wsB,wvr;uniform vec4 wL;   // wr: the world water's share (0 at rest, the film's frame; 1 from 0.15 screens in)   // sv: how fast the page is scrolling (0 to 1): the breeze freshens while it moves
// D504 (home v13, v03): the pull-back is a real camera move over two grids the film is projected onto (Lawrence: "camera projecting the mountain and the
// clouds onto a flat grid ... and a grid from the horizon line coming at the camera"). sc: the range's scale now (1 at rest; the camera's distance back);
// rz: the camera's height now, in its height at rest (the rise that lands the range's foot on the rail's line); asp: the canvas's width over its height;
// tk: the type's opacity; tb: its blur; fk: the haze; mi: the mist passing the lens; gr: draw the two grids (?grid=1, for review)
uniform float sc,rz,asp,tk,tb,fk,mi,gr,tl,vl,cx,pl,mr,hc,cl,wo;   // v16: wo: the water's own fade (?water=2), ahead of the hero's
   // v09: cl: ?clean=1, the scene alone (no type, no mist) for the video renders   // v08b: hc: the range eases back behind the section's right-hand label as it lands   // v08: pl: the plate is loaded (else the v07 mist); mr: the title's reflection as a true mirror across the water (?mirror=1, for review)   // v07: cx: where the camera's line of sight crosses the frame (uv x), solved in JS   // v04: tl: the camera's tilt up (as a shift of the frame, film heights); vl: how much of the hero's water veil is left (1 at rest)
in vec2 uv;
out vec4 color;
float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.zyx+33.33);return fract((v.x+v.y)*v.z);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.,w=.5;for(int i=0;i<4;i++){a+=w*vnoise(p);p=p*2.03+17.1;w*=.5;}return a;}
// the film's camera, recovered (03_design/home-hero/r08-pullback/camera/): a level camera low over the water, ~55 deg across (focal F = 1.54 film heights),
// its eye level E = H - VJ just above where the range meets the water. Unit: the camera's height over the water at rest.
// Grid 1, the backdrop: a vertical plane at depth ZB = F/VJ (v04: ~154 heights) carrying the range, the clouds and the sky. Grid 2, the water: the ground
// plane from the camera to the backdrop's foot. The type: a plane of its own (v04: 14 heights out). The camera retreats along the ray through CX (v04: the
// title), so the title recedes where it stands; it rises (rz) and tilts up a little (tl) so the range's foot comes down onto the rail's line.
// v04 (Lawrence: the mountains "so far away from us that they get smaller much slower"; water in the foreground, the type in the midground, the mountains
// in the extreme background; the title must not slide to the centre): the backdrop is pushed out to ~154 heights, the type stands at 14, and the camera
// retreats along the ray through the title (CX), so the title recedes where it is.
// v05 (Lawrence: a slightly wider lens; the mountains' card ~4x farther, the water reaching out to it; the title smaller less and kept left):
// F 1.54 -> 1.30 (55 -> 63 deg across), the card ~154 -> ~620 heights, the title's plane 14 -> 48 heights, and the camera retreats along the ray
// through the title's left edge (CX), so the title holds its left edge and shrinks toward it. The first frame is unchanged (every pixel maps to itself at rest).
// v06 (Lawrence: "we cheated everything too much and we lost a sense of realism"): halfway back. The card at ~260 heights (v04 ~154, v05 ~620), so
// the range recedes visibly again (to ~88%); the title's plane at 26 heights (v04 14, v05 48) and the camera's ray at x .0975, halfway between v04's
// (.14) and v05's (.055). The lens (~63 deg) and the landing stay as v05.
// v07 (Lawrence: the camera pulled too far right; the title's left edge, as it fades, should line up with the left edge of "AI is the frontend."):
// the line of sight is no longer a constant. cx is solved each layout from the title's left edge and the section headline's (pose(), ALIGN_AT).
const float VJ=.005,ZTH=26.,F=1.30,ZB=F/VJ;
// v08 (Lawrence: "Route 1, stills on Weave"): the world the film never saw. The plate is 2080 x 1170 with the film at (86, 270), 1440 x 900, so it
// reaches 6% left, 38% right and 30% above the film (the v07 pull needs 1%, 12% and 17%). The range has two depths: the near range (the film's, and the
// plate's beyond it) on the backdrop card, and pale far ridges on a card at ZF, which the near range uncovers as it shrinks faster than they do.
const float ZF=420.;
vec2 puv(vec2 f){return vec2((f.x*1440.+86.)/2080.,(f.y*900.+270.)/1170.);}
// beyond the film's nearest water (ZMIN, its bottom row): the water under the camera is the film's own water, re-laid in world space (tiled, seams crossfaded)
const float ZMIN=F/(1.-(.578-VJ)),PZ=2.2;   // (.578: the film's horizon, H)
float S(float a,float b,float x){return smoothstep(a,b,x);}
// v09: a canvas uv now (camera: cx, its foot ft, scale sc) -> the uv of a capture video at pose (fT, sT) (captured at 1920 x 1080: the canvas was 1905 x 1190.6 at y -132.7)
vec2 capuv(vec2 u,float cx,float ft,float sc,vec2 T){float x=cxc+(cx+(u.x-cx)/sc-cxc)*T.y,y=T.x+(u.y-ft)*T.y/sc;x=.992*(1.-abs(1.-mod(x/.992,2.)));y=.1114+.8886*(1.-abs(1.-mod((y-.1114)/.8886,2.)));return vec2(x*.99219,(-132.656+y*1190.625)/1080.);}   // past the canvas area the capture saw (not its scrollbar), its mirror image
float k_relay(float zw,float rz,float py){return (rz*F/py)/(ZMIN+1.25);}   // the re-laid water: its distance now over the patch's (~ZMIN+1.25)
vec3 paper=vec3(.961,.957,.945);
vec2 shot(float x,float v){
 return vec2(x,H+v);
}
float lum(vec2 p){return dot(scn(scene,p).rgb,vec3(.25,.65,.1));}
vec3 grade(float x,float v){
 vec3 a=scn(scene,shot(x,v)).rgb;
 return a;
}
// v10: the range, the sky and the plate as the camera now sees them at screen point pp (relative to the eye level; y down): the same mapping as the
// backdrop's own pixels, so the water's reflection of it is locked to it (main's sky branch and the mist past the plate, in one place)
vec3 backdrop(vec2 pp,float dz,float D){
 float E0=H-VJ;
 vec2 q=vec2(pp.x/sc,pp.y/sc-(rz-1.)*VJ);
 vec2 fuv=vec2(cx+q.x/asp,min(E0+q.y,H-.0008));
 float x=fuv.x,v=fuv.y-H;
 vec3 a=grade(x,v);
 float on0=S(0.,.002,dz)*pl;
 if(on0>0.){
  float fw=.05,n=(fbm(fuv*vec2(3.2,4.)+vec2(.013*t,0.))-.5)*fw*1.1;
  float fe=S(0.,fw,fuv.x+n)*S(0.,fw,1.-fuv.x+n)*S(0.,fw*.7,fuv.y+n);
  vec2 pu=puv(fuv);
  a=mix(texture(plate,pu).rgb,a,mix(1.,fe,on0));
  float sF=ZF/(ZF+D);
  vec2 puF=puv(vec2(cx+pp.x/sF/asp,E0+pp.y/sF-(rz-1.)*F/ZF));
  float ex=clamp(texture(matte,puF).r-texture(matte,pu).r,0.,1.)*on0;
  a=mix(a,texture(farl,puF).rgb,ex);
 }
 a=mix(a,paper,.46*(1.-S(.57,.84,x))*S(-.26,-.07,v));
 float fw=.24*S(0.,.002,dz);
 if(fw>1e-4){
  float n=(fbm(fuv*vec2(3.2,4.)+vec2(.013*t,0.))-.5)*fw*1.1;
  float e=S(0.,fw,fuv.x+n)*S(0.,fw,1.-fuv.x+n)*S(0.,fw*.7,fuv.y+n)*S(0.,fw*1.4,1.-fuv.y+n);
  if(pl>.5){vec2 pu=puv(fuv);float pw=.04*S(0.,.002,dz),m=n*.25;e=S(0.,pw,pu.x+m)*S(0.,pw,1.-pu.x+m)*S(0.,pw*.7,pu.y+m);}
  a=mix(paper,a,e);
 }
 return a;
}
// v11: Fresnel for water (n 1.333, unpolarised, exact)
float fres(float ci){float n=1.333,ct=sqrt(max(1.-(1.-ci*ci)/(n*n),0.)),rs=(ci-n*ct)/(ci+n*ct),rp=(n*ci-ct)/(n*ci+ct);return .5*(rs*rs+rp*rp);}
// v11: what the water mirrors at screen point pp (the backdrop's own mapping, as backdrop() but without its drifting seams), blurred to mip level lod:
// the live film, the plate beyond it, the far ridges, paper past the plate (the overcast sky overhead)
// dh, dv: the spread of the reflection on screen, across and down (p units): the footprint is filtered anisotropically (Bruneton et al.), so the
// reflection streaks vertically and stays sharp across, as real reflections do
vec3 backdropR(vec2 pp,float dh,float dv){
 float E0=H-VJ,D=ZB*(1./sc-1.);
 vec2 q=vec2(pp.x/sc,pp.y/sc-(rz-1.)*VJ);
 vec2 fuv=vec2(cx+q.x/asp,min(E0+q.y,H-.0008));
 vec2 fx=vec2(dh/(sc*asp),0.),fy=vec2(0.,dv/sc),ps=vec2(1440./2080.,900./1170.);
 vec3 a=scnG(scene,fuv,fx,fy).rgb;
 if(pl>.5){
  vec2 pu=puv(fuv);
  float fe=S(0.,.05,fuv.x)*S(0.,.05,1.-fuv.x)*S(0.,.035,fuv.y);
  a=mix(textureGrad(plate,pu,fx*ps,fy*ps).rgb,a,fe);
  float mv=S(0.,.002,1./sc-1.);
  if(mv>0.){   // v17 (review): the far ridges' layer only once the camera has moved (it is 0 at rest: 21 reads saved per water pixel over 7 taps)
   float sF=ZF/(ZF+D);
   vec2 puF=puv(vec2(cx+pp.x/sF/asp,E0+pp.y/sF-(rz-1.)*F/ZF));
   float ex=clamp(textureLod(matte,puF,0.).r-textureLod(matte,pu,0.).r,0.,1.)*mv;
   a=mix(a,textureGrad(farl,puF,fx*ps*sc/sF,fy*ps*sc/sF).rgb,ex);
  }
  a=mix(paper,a,S(0.,.04,pu.x)*S(0.,.04,1.-pu.x)*S(0.,.06,pu.y));
 }
 return mix(a,paper,.46*(1.-S(.57,.84,fuv.x))*S(-.26,-.07,fuv.y-H));
}
void main(){
 // the camera (D504 v03): this pixel on screen -> a ray from the moved camera -> where it meets the backdrop, the water or the type's plane -> where the
 // film's camera saw that point (fuv, tuv). At rest (sc=1, rz=1) every pixel maps to itself: the hero as approved.
 float E=H-VJ+tl, dz=1./sc-1., D=ZB*dz;   // tl: the tilt up moves the eye level down the frame           // E: the eye level (the vanishing line of the water); D: how far back the camera is
 vec2 p=vec2((uv.x-cx)*asp,uv.y-E),q=p;
 float k=1.;                                   // how much farther this point is from the camera now than when the film saw it
 bool seen=true, ground=p.y>rz*VJ*sc;          // below the backdrop's foot: the water
 vec2 wpos=vec2(0.);                           // on the water: world (x across, z ahead of the film's camera)
 float wz=0.;
 if(!ground){q=vec2(p.x/sc,p.y/sc-(rz-1.)*VJ);k=1./sc;}
 else{float zc=rz*F/p.y;                       // the distance along the water from the camera now
  float zw=zc-D; wpos=vec2(p.x*zc/F,zw); wz=zw;
  float z0=max(zw,ZMIN);                        // the film saw this water (z >= ZMIN), or we re-lay its nearest water here
  q=vec2(wpos.x*F/z0,F/z0);k=zc/z0;}
 float E0=H-VJ;                                 // the film's own eye level (the film was shot level, untilted)
 float fpw=length(fwidth(wpos))+1e-4;           // v10: a pixel's footprint on the water (world units), outside any branch so its derivative is defined
 // v11: the water's world position for every pixel (the sky's clamped), and its screen derivatives, taken here, outside any branch, for textureGrad
 float zq=rz*F/max(p.y,rz*VJ*sc*.5);vec2 wq=vec2(p.x*zq/F,zq-D),gx=dFdx(wq),gy=dFdy(wq);
 vec2 wg=vec2(0.);float wsg=0.;vec3 wrd=vec3(0.,-.3,1.);vec2 wsl=vec2(0.),wlo=vec2(0.);float wR=0.;vec3 wbody=vec3(.5);   // v13: the surface's full slope, its Fresnel and its body colour here, for the title's reflection
   // v11: the surface's slope, its roughness and the view ray here, for the title's reflection
 vec2 fuv=vec2(cx+q.x/asp,E0+q.y);
 // v15 (Lawrence: flicker where the range meets the water): the range's own mapping, smooth across the horizon, and its derivatives taken here, outside
 // any branch. On the waterline row each 2x2 pixel quad straddles water and range; there the implicit derivatives jumped, the photo was read from a
 // coarse mip (its average, a light grey) and a 1 px line crawled along the shore as the camera moved
 vec2 bf=vec2(cx+p.x/sc/asp,E0+p.y/sc-(rz-1.)*VJ),bgx=dFdx(bf),bgy=dFdy(bf),pgx=dFdx(puv(bf)),pgy=dFdy(puv(bf));
 float sF=ZF/(ZF+D);                            // v08: the far ridges' card: it recedes less than the range's (ZB), so they slide out from behind it
 vec2 fuvF=vec2(cx+p.x/sF/asp,E0+p.y/sF-(rz-1.)*F/ZF);
 float on0=S(0.,.002,dz)*pl;                    // the plate shows only once the camera leaves its rest: the first frame stays the film's
 float st=ZTH/(ZTH+D);                          // the type's plane (midground): it recedes far faster than the range and drops more with the rise
 vec2 tq=vec2(p.x/st,p.y/st-(rz-1.)*F/ZTH);
 vec2 tuv=vec2(cx+tq.x/asp,E0+tq.y);
 float x=fuv.x,v=fuv.y-H,d=max(v,0.),dt=max(tuv.y-H,0.);
 float grain=hash(floor(uv*vec2(1920.,1200.))+floor(t*30.))-.5;
 vec4 ink=texture(letters,tuv);
 if(tb>.0001){vec2 o=vec2(tb/asp,tb);ink=.36*ink+.16*(texture(letters,tuv+vec2(o.x,0))+texture(letters,tuv-vec2(o.x,0))+texture(letters,tuv+vec2(0,o.y))+texture(letters,tuv-vec2(0,o.y)));}
 ink*=1.-cl;
 ink.a*=1.-S(.0,.004,tuv.y-H);
 vec3 a;
 if(v<0.||(wv>1.5&&!ground)){
  // v15 (Lawrence: flicker where the range meets the water): on ?water=2 every pixel above the water's own horizon (ground) is the range (the film's
  // horizon v and the water's differ by a sliver once the camera moves; that sliver drew the film's light shoreline as a 1 px line that crawled as the
  // camera moved), and the range is read no lower than a few texels above its foot
  vec2 fuvB=wv>1.5?vec2(fuv.x,min(fuv.y,H-REFL_FC)):fuv;
  a=wv>1.5?scnG(scene,shot(x,fuvB.y-H),bgx,bgy).rgb:grade(x,v);
  if(on0>0.){
   // v08: the film inside its frame, the plate beyond it, over a narrow smoky seam (the plate was graded to meet the film's edge)
   float fw=.05,n=(fbm(fuv*vec2(3.2,4.)+vec2(.013*t,0.))-.5)*fw*1.1;
   float fe=S(0.,fw,fuv.x+n)*S(0.,fw,1.-fuv.x+n)*S(0.,fw*.7,fuv.y+n);
   vec2 pu=puv(fuvB);
   a=mix(wv>1.5?textureGrad(plate,pu,pgx,pgy).rgb:texture(plate,pu).rgb,a,mix(1.,fe,on0));
   // the far ridges, where the near range has moved off what it hid (none at rest)
   vec2 puF=puv(fuvF);
   float ex=wv>1.5?clamp(textureGrad(matte,puF,pgx,pgy).r-textureGrad(matte,pu,pgx,pgy).r,0.,1.)*on0:clamp(texture(matte,puF).r-texture(matte,pu).r,0.,1.)*on0;
   a=mix(a,wv>1.5?textureGrad(farl,puF,pgx,pgy).rgb:texture(farl,puF).rgb,ex);
   k=mix(k,(ZF+D)/ZF,ex);
  }
  a=mix(a,paper,.46*(1.-S(.57,.84,x))*S(-.26,-.07,v));
 }else{
  float water=S(.0,.004,d);
  vec2 st=shot(x,v);
  a=grade(x,d);
  float on=S(0.,.002,dz);                       // v04: the joins open fully within the first moment of the move (the range's own travel is now small)
  float bw=4.*on;               // the join widens from nothing as the camera leaves its rest, so the first frame stays the film's
  float fx=max(.4*on,1e-4);
  // v08c (critic 2): with the plate, the film's water holds to its right edge (no fade, so no pop as the move starts); past it, see below
  float wf=S(ZMIN,ZMIN+bw+1e-4,wz)*S(0.,fx,fuv.x)*(pl>.5?step(fuv.x,1.):S(0.,fx,1.-fuv.x));   // how much of this water the film itself saw (its near row and its sides)
  if(wv<1.5&&ground&&dz>1e-4&&wf<.999){
   // the water under us: the film's own near water, laid on the grid in world space (two tilings half a period apart, crossfaded; no seams), joining the
   // film's water over .6 heights. Its ripples stay fixed to the world, so they stream past as the camera moves: the foreground motion.
   vec3 r=vec3(0.);float wsum=0.;
   for(int i=0;i<2;i++)for(int j=0;j<2;j++){
    vec2 o=vec2(float(i),float(j))*.5;
    vec2 c=vec2(wpos.x/(PZ*1.6),(wpos.y-ZMIN)/PZ)+o;
    vec2 f=fract(c);float wgt=(1.-abs(2.*f.x-1.))*(1.-abs(2.*f.y-1.))+1e-3;
    float zz=ZMIN+.15+f.y*PZ, xx=(f.x-.5)*PZ*1.6;   // a patch of the film's water .15 to 2.35 heights past its nearest row
    float yy=F/zz;vec2 sp=vec2(.55+xx*F/zz/asp,E0+yy);
    vec3 c3=scn(scene,sp).rgb;c3=mix(c3,paper,vl*(.78*(1.-S(.44,.69,sp.x))*S(.038,.134,sp.y-H)+.34*S(.165,.425,sp.y-H)));   // the hero's own veil, lifting with vl as the paragraph leaves
    r+=c3*wgt;wsum+=wgt;}
   r/=wsum;
   float wP=0.;vec3 flc=r;                        // how much of this water is seen water (the film's, mirrored past its edge), at its true distance
   if(pl>.5&&fuv.x>1.){
    // v08c (critic 2: one ripple field across film and plate, no edge): past the film's right edge the water is the film's own live water mirrored
    // across that edge (continuous at the edge by symmetry, moving, rippled as the film's), with a trace of the plate's range mirrored in near the shore
    float wF=S(ZMIN,ZMIN+bw+1e-4,wz)*(1.-S(1.5,1.95,fuv.x));
    if(wF>0.){
     vec3 fl=scn(scene,vec2(2.-fuv.x,fuv.y)).rgb;
     float lr=dot(fl,vec3(.25,.65,.1))-.5;
     vec3 rf=texture(plate,puv(vec2(fuv.x+lr*.01,H-d*1.04+lr*.05*(.05+d)))).rgb;
     fl=mix(fl,rf,.3*(1.-S(.05,.2,d))*(1.-S(1.25,1.38,fuv.x)));
     wP=wF;flc=fl;}
   }
   // v08c (critic 2: a grey wedge of seen water behind the section's labels at the hand-off): as the camera rises, mist settles on the deep water;
   // only the reflection by the shore stays (pl only; v07 unchanged)
   float ms=1.-pl*.75*S(1.5,2.6,rz)*S(.03,.12,d);
   wf*=ms;wP*=ms;
   r=mix(r,flc,wP);
   a=mix(r,a,wf);
   k=mix(k_relay(wpos.y,rz,p.y),k,wf+(1.-wf)*wP);            // its haze: how far it is now against how far the film saw the patch
  }
  if(vm>0.){
   // v09 (Lawrence: the projection distorts the water; render it): below the waterline, the rendered water; the range and the sky stay on the plate.
   // A light live ripple runs over it, so the scrubbed frames never look frozen when the scroll stops.
   float ftc=E+rz*VJ*sc,wm=vm*S(0.,.004,uv.y-ftc);
   if(wm>0.){
    vec2 rp=(vec2(fbm(uv*vec2(9.,46.)+vec2(.07*t,.11*t)),fbm(uv*vec2(9.,46.)+vec2(5.2-.05*t,1.3+.09*t)))-.5)*vec2(.0014,.0032)*S(0.,.04,uv.y-ftc);
    vec3 vl0=texture(lpt,capuv(uv+rp,cx,ftc,sc,lpp)).rgb,vm1=texture(mvt,capuv(uv+rp,cx,ftc,sc,mvp)).rgb;
    // v09b (critic): the move renders darker than the loop: lift both toward the paper (the move more), so the hand-off keeps its tone and the water stays light
    vl0=mix(vl0,paper,.27);vm1=mix(vm1,paper,.27);   // v09c: the loop now starts from the move's first frame, so both take the same lift
    a=mix(a,mix(vl0,vm1,lx),wm);k=mix(k,1.,wm);
   }
  }
  if(wv>.5&&wv<1.5&&ground){
   // v10: the lake as a surface. From the first moment of the move (the first frame stays the film's), every water pixel is a point on the world's
   // water plane, shaded as water: a wave field fixed to the world, the true planar reflection of the range off it, Fresnel, glints, low mist.
   float wW=wv*wr;   // v10b (critic): over the first 0.15 screens, not the first moment, so the film's mirror hands over slowly
   if(wW>0.){
    float zc=rz*F/p.y, Zk=ZB/sc;                 // this point's distance along the water now; the range's card's
    vec3 rd=normalize(vec3(p.x,-p.y,F));         // the view ray (y up)
    // the waves, fixed to the world: crests mostly across the view (the lake's horizontal lines). Perspective makes them large under the lens and fine at
    // the shore, and the dolly streams them under the camera: the foreground depth. Each fades once it is finer than ~2 pixels (no shimmer at the shore).
    float paw=(.45+1.1*S(.35,.75,fbm(wpos*vec2(.11,.045)+vec2(.021*rt,.013*rt))))*(1.+.7*sv);   // cat's paws: wind patches, rougher, shrinking with distance; fresher while the page scrolls
    vec2 gs=vec2(0.);float L=3.2,sl=.052;   // v10b (critic): steeper long swells, so a few crests can be counted under the lens      // from long swells (large and slow under the lens) down to fine ripples (only near the shore's pixels' limit)
    for(int i=0;i<10;i++){
     float fi=float(i),an=(hash(vec2(fi,3.1))-.5)*1.4+(mod(fi,2.)>.5?(hash(vec2(fi,7.3))>.5?.6:-.6):0.);   // v10b (critic): a wider fan, and a cross-sea on every other octave, so the crests break into facets, not brushed streaks
     vec2 dir=vec2(sin(an),cos(an));
     float kw=6.2832/L,om=sqrt(6.5*kw*.25);       // deep-water dispersion (g in camera heights), slowed for a calm lake
     gs+=dir*sl*(1.-S(.22,.5,fpw/L))*cos(dot(dir,wpos)*kw-om*rt+fi*1.7);
     L*=.64;sl*=.88;   // v10c: the fine ripples keep more slope, so the near water has crisp detail
    }
    gs*=paw;
    vec3 n=normalize(vec3(-gs.x,1.,-gs.y));
    vec3 rr=reflect(rd,n);
    // the reflected ray, followed to the range's card: the reflection is the range itself, so it cannot drift off it
    float s0=(Zk-zc)/max(rr.z,.02);
    vec2 pr=vec2(F*(wpos.x+s0*rr.x)/Zk,F*(rz-s0*rr.y)/Zk);
    // soft near the lens (the focus is on the range) and where the water is rough: a short vertical smear
    float rough=length(gs),near=1.-S(1.5,6.,zc);
    vec2 bl=vec2(0.,(.0015+.03*rough)*(1.+.5*near));
    vec3 refl=.5*backdrop(pr,dz,D)+.25*(backdrop(pr-bl,dz,D)+backdrop(pr+bl,dz,D));
    // an overcast sky is darker overhead than at the horizon: the near water, looking up steeply in its reflection, mirrors the darker zenith,
    // the far water the bright horizon. The swells under the lens show as they tilt between the two (the strongest depth cue on a grey day).
    refl=mix(refl,vec3(.70,.72,.72)*(.86+.28*fbm(rr.xz/max(rr.y,.05)*1.6+vec2(.004*rt,0.))),S(.08,.45,rr.y));   // v10c: the overhead cloud has texture, so the near ripples visibly bend it
    // Fresnel (Schlick, lifted for the light page): a mirror toward the shore, the water's own body under the camera
    float cs=clamp(dot(-rd,n),0.,1.),R=.2+.8*pow(1.-cs,4.);
    vec3 body=vec3(.62,.65,.65)*(.93+.14*fbm(wpos*vec2(1.3,.7)+vec2(.03*rt,0.)));
    vec3 wc=mix(body,refl,R);
    // sparkle: the brightest sky caught on the steepest near ripple faces, a few points at a time (overcast: no sun path)
    float spk=S(.9,.97,dot(refl,vec3(.299,.587,.114)))*S(.6,1.,hash(floor(wpos*vec2(9.,22.))+floor(rt*6.)))*S(.012,.03,rough)*(1.-S(3.,12.,zc));
    wc=mix(wc,paper,.35*spk);
    // low mist in two sheets at different heights over the water: they slide against the water and each other as the camera moves (parallax)
    for(int j=0;j<2;j++){
     float ym=j==0?.25:.7;
     if(rz>ym){float zm=(rz-ym)*F/p.y;vec2 mw=vec2(p.x*zm/F,zm-D);
      float dm=fbm(mw*vec2(.22,.07)*(j==0?1.:.6)+vec2(.012*rt*(j==0?1.:-.7),0.));
      wc=mix(wc,paper,S(.52,.82,dm)*S(.5,3.,zm)*(1.-S(.7*Zk,Zk,zm))*(j==0?.28:.18));}   // v10b (critic): thinning before the shore, so the mirror meets the range's foot
    }
    a=mix(a,wc,wW);
    k=mix(k,mix(1.+(1./sc-1.)*clamp(zc/ZB,0.,1.),1./sc,R),wW);   // its haze by its true distance (none under the lens, the range's at the shore); the range's for what it mirrors
   }
  }
  if(wv>1.5&&ground){
   // v11: the lake, simulated and shaded, from the first frame (no film water, no hand-over). Each pixel is a point on the water plane; the simulated
   // surface's slopes there (four cascades, each read over the pixel's own footprint) give the normal; the view ray reflects off it and is followed to
   // the range's card, so the reflection is the live film and plate themselves, locked to them. What the footprint averages away becomes roughness: the
   // reflection spreads vertically by 2σF (across by 2σF·sinβ), so it is sharp where the waves are resolved (near) and smeared where they are not (far):
   // the transition from geometry to a BRDF (Bruneton et al. 2010). Exact Fresnel blends it with the water's own body colour (measured from the film).
   float zc=rz*F/p.y,Zk=ZB/sc;
   vec3 rd=normalize(vec3(p.x,-p.y,F));
   // cat's paws: gusts roughen patches of the lake (the shorter waves only), drifting downwind; the breeze freshens while the page scrolls
   float paw=mix(.4,1.55,S(.32,.72,fbm(wq*vec2(.07,.035)+vec2(.013*rt,.021*rt))))*(1.+.4*sv);
   // each cascade is laid at its own angle (0, 17, 41, 63 deg), so no two tiles' axes line up (research: no visible repetition)
   mat2 R1=mat2(.956,.292,-.292,.956),R2=mat2(.755,.656,-.656,.755),R3=mat2(.454,.891,-.891,.454);
   vec2 u0=wq/wL.x,u1=R1*wq/wL.y,u2=R2*wq/wL.z,u3=R3*wq/wL.w,g0x=gx/wL.x,g0y=gy/wL.x,g1x=R1*gx/wL.y,g1y=R1*gy/wL.y,g2x=R2*gx/wL.z,g2y=R2*gy/wL.z,g3x=R3*gx/wL.w,g3y=R3*gy/wL.w;
   vec2 s0=textureGrad(wsA,u0,g0x,g0y).xy,s1=textureGrad(wsA,u1,g1x,g1y).zw*R1,s2=textureGrad(wsB,u2,g2x,g2y).xy*R2,s3=textureGrad(wsB,u3,g3x,g3y).zw*R3;
   float e0=textureGrad(wvr,u0,g0x,g0y).x/64.,e1=textureGrad(wvr,u1,g1x,g1y).y/64.,e2=textureGrad(wvr,u2,g2x,g2y).z/64.,e3=textureGrad(wvr,u3,g3x,g3y).w/64.;
   vec2 sl=s0+paw*(s1+s2+s3);
   float var=max(e0-dot(s0,s0),0.)+paw*paw*(max(e1-dot(s1,s1),0.)+max(e2-dot(s2,s2),0.)+max(e3-dot(s3,s3),0.));
   // v15 (Lawrence: the corner where the range meets the water flickers): far out a pixel spans many waves, so the range's mirror is moved by less of
   // the slope there and spread wider; the shimmer settles into a soft, still-moving mirror
   float farW=S(REFL_FD0,REFL_FD1,zc/rz);
   vec3 n=normalize(vec3(-sl.x*(1.-REFL_FDK*farW),1.,-sl.y*(1.-REFL_FDK*farW)));
   vec3 rr=reflect(rd,n);rr.y=max(rr.y,.002);
   float t0=(Zk-zc)/max(rr.z,.02);
   vec2 pr=vec2(F*(wpos.x+t0*rr.x)/Zk,F*(rz-t0*rr.y)/Zk);
   float sg=sqrt(.5*var+1e-8),sv2=min(REFL_SK*sg*F*mix(1.,REFL_FS,S(6.,60.,zc/rz)),REFL_SVM),sh=sv2*(-rd.y);   // v15 (Lawrence: flicker where the range meets the water): on the waterline row the pixel quad straddles the horizon, its derivatives explode and the mirror blurred to the whole picture's average (a light 1 px line that crawled as the camera moved): the spread is capped   // v11b (critic): the far band keeps a dark, broken mirror of the range (a calmer lee under the shore)
   vec3 refl=vec3(0.);float ws=0.;
   for(int j=-3;j<=3;j++){float fj=float(j),w=exp(-.28125*fj*fj);refl+=w*backdropR(pr+vec2(0.,.75*fj*sv2),sh+2e-4,.75*sv2+2e-4);ws+=w;}
   refl/=ws;
   float R=fres(clamp(dot(-rd,n),0.,1.));
   // the water's own colour (measured from the film): dark under the lens, where we see into it, milky glacial water and low mist in-scatter farther out
   vec3 body=mix(vec3(.44,.455,.45),vec3(.64,.65,.645),S(1.5,11.,zc/rz))*(.97+.06*fbm(wq*vec2(.9,.5)+vec2(.02*rt,0.)));
   vec3 wc=mix(body,refl,R);
   // low mist in two sheets over the water (v10): they slide against the water and each other as the camera moves
   for(int j=0;j<2;j++){
    float ym=j==0?.25:.7;
    if(rz>ym){float zm=(rz-ym)*F/p.y;vec2 mw=vec2(p.x*zm/F,zm-D);
     float dm=fbm(mw*vec2(.22,.07)*(j==0?1.:.6)+vec2(.012*rt*(j==0?1.:-.7),0.));
     wc=mix(wc,paper,S(.52,.82,dm)*S(.5,3.,zm)*(1.-S(.7*Zk,Zk,zm))*(j==0?.12:.08));}
   }
   a=wc;
   k=mix(1.+(1./sc-1.)*clamp(zc/ZB,0.,1.),1./sc,R);
   wg=.3*s0+paw*(s1+s2+s3);wsg=sg;wrd=rd;wsl=sl;wlo=s0+REFL_LO*paw*s1;wR=R;wbody=body;   // v15: wlo, the two longer cascades (50 m, 6.8 m): the swell that bends the type's mirror   // v11b (critic): the title's reflection bends with the small ripples, not the swell (no venetian bars)
  }
  float veil=(1.-S(.44,.69,x))*S(.038,.134,d);
  a=mix(a,paper,mix(.78*veil*vl,.94*S(.09,.32,d),mobile));   // v04: the veil (for the paragraph) lifts as the paragraph leaves, so the water's own texture carries the motion
  float nearField=S(.165,.425,d);
  a=mix(a,paper,(wv>1.5?0.:.34)*nearField*vl);   // v15: on ?water=2 the water runs to the frame's foot, no veil   // v11b (critic): the near water keeps its depth (the left veil for the copy stays)
  // v08 (?mirror=1): the title's plane mirrored across the water plane: its foot is at E0+F/ZTH, so the reflection starts that far below the horizon again
  float Mx=mix(H,E0+F/ZTH,mr),df=max(tuv.y-mix(H,2.*Mx-H,mr),0.);
  if(df<.17 && wv>1.5 && REFL_SIM>.5){   // v15 (Lawrence: between v13 and v14: caused by the water, but distorting more, not sharp for long): the physical reflection again; v14's homepage reflection with ?refl=film
    // v13 (Lawrence: the title's reflection looks fake): the water mirrors the type as it mirrors the range. Each water point's reflected ray is bent by
    // the surface's slope there (the slopes as resolved over this pixel's footprint, so far water averages its waves away instead of aliasing into dashes);
    // the bend grows with the distance from the type's foot (crisp where the type meets the water, broken farther out). What the footprint cannot resolve
    // spreads the reflection, long down and short across (filtered from the type's mip levels). The water that mirrors the dark type is shaded as water:
    // its own body colour under the type's reflection, by the same Fresnel as the rest of the lake, so the mirror is softer than the type and fades near.
    // v17 (Lawrence: "move the reflection of the type slightly away from the bottom of the underhangs ... the reflection of the underhangs should gradually
    // start rippling"): the mirror line sits REFL_GAP below the descenders' foot, and the ripple has a floor (REFL_GF) from that line, growing from there
    float dt=max(df-REFL_GAP,0.),stT=ZTH/(ZTH+D),g=mix(REFL_GF,1.,S(0.,REFL_G0,dt));   // v15: still sharpest at the foot, but it breaks up within a short way (v13b: pow(S(0,.2),1.6), sharp too long)
    vec3 r0=reflect(wrd,vec3(0.,1.,0.)),r1=reflect(wrd,normalize(vec3(-wlo.x,1.,-wlo.y)));   // v15: bent by the swell, not the cm ripples (which shattered it into sparkles)
    vec2 bend=REFL_BEND*clamp(F*vec2(REFL_BX*(r1.x/r1.z-r0.x/r0.z)/asp,-REFL_BY*(r1.y/max(r1.z,.05)-r0.y/r0.z))*g/stT,-.03,.03);   // v15 (sweep, matched to the homepage's film): the swell shifts the mirror sideways (bx 2) more than up and down (by .8), so the letters waver in bands
    float RS=REFL_SPREAD,sy=(.0005+RS*wsg*F*g)/stT,sx=(.0005+REFL_SX*g+RS*wsg*F*(-wrd.y)*g)/(stT*asp);   // v15: the dashes smear across (the homepage's look), short down
    vec2 base=vec2(tuv.x,H-dt)+bend;   // v17: mirrored about the line REFL_GAP below the foot
    float cov=0.,ws=0.;vec3 rc=vec3(0.);   // v18: rc: the letters' colour under the mirror (the green full stop reflects green)
    for(int j=-3;j<=3;j++){float fj=float(j),w=exp(-.28125*fj*fj);vec2 rp=base+vec2(0.,.75*fj*sy);
     vec4 lt=textureGrad(letters,rp,vec2(sx,0.),vec2(0.,.75*sy+1e-4));float lw=w*lt.a*(1.-S(H-.002,H,rp.y))*mix(REFL_GATE,1.,S(gate,gate+.004,rp.x));cov+=lw;rc+=lw*lt.rgb;ws+=w;}
    cov/=ws;
    // v13b (critic, Gurney's rippled water): farther from the foot the mirror breaks into slivers along the crests: the wave faces tilted past ~0.7 sigma
    // send the eye above the type, so the water shows between them
    float zs=wsl.y/(wsg+1e-3);cov*=1.-.5*S(.3,.8,g)*S(.6,1.2,zs);   // v15: the slivers start sooner
    // v18: the ink keeps v13b's tone; the accent (the green full stop) mirrors in its own colour, #00ec97, a little darker (REFL_AD). The letters'
    // colour only says which is which: their faint edges come up un-premultiplied (near-transparent green rounds to a bright cyan), so read off the
    // blurred levels it was a light teal (Lawrence: "make sure the green is accurate in the reflection ... too teal and bright")
    rc/=max(cov,1e-5);float acc=S(.15,.5,rc.g-rc.r);
    vec3 mir=mix(mix(wbody,vec3(.118,.114,.106),REFL_K*wR),vec3(0.,.925,.592)*REFL_AD,acc);   // v13b: the type's reflection keeps about the range's own contrast   // the water where its mirror holds the type
    a=mix(a,mir,cov*(1.-S(.05,.21,dt))*S(0.,.0015,df-REFL_GAP)*tk*tk*water*(1.-cl));
  }
  else if(df<.17 && tuv.x>gate-.02){
    float dt=df;
    // Estimate slopes from brightness changes along and across each moving wave face.
    vec2 q=st;
    float dy=.0025+.027*d;
    vec2 up=vec2(0.,dy),side=vec2(.005+.042*d,0.);
    float center=lum(q);
    float top=lum(q-up),bot=lum(q+up);
    float left=lum(q-side),right=lum(q+side);
    float edge=center-.5*(top+bot);
    float band=.5*center+.25*(left+right)-.5*(lum(q+up*3.)+lum(q-up*3.));
    float face=.44*(top-bot)+.56*(lum(q-2.*up)-lum(q+2.*up));
    float lateral=.58*(right-left)+.42*(lum(q+side*2.)-lum(q-side*2.));
    float dist=S(.0,.027,dt);
    float tilt=tanh(5.3*band+3.3*face+1.1*edge);
    float twist=tanh(5.4*lateral+1.6*band);
    vec2 drift=vec2((.0047+.050*dt)*twist,(.008+.109*dt)*tilt)*dist;
    float stT=ZTH/(ZTH+D);
    // v14: on ?water=2 too, the homepage's own reflection (v11's override from the simulated slopes is gone: it read as a dashed grey stamp)
    vec2 ref=vec2(tuv.x,Mx-(tuv.y-Mx)*mix(1.047,1.,mr))+drift;   // v03: the type's reflection rides with the type's plane; the ripples under it are the water's own
    float rough=clamp(5.*abs(edge)+1.45*abs(face)+abs(tilt)*.33,0.,1.);
    vec2 blur=vec2(.00034+.00095*rough,.0006+.0028*rough)*(.55+7.*dt);
    vec4 m=texture(letters,ref)*.4+.18*(texture(letters,ref+blur)+texture(letters,ref-blur))
          +.12*(texture(letters,ref+2.*blur)+texture(letters,ref-2.*blur));
    float alpha=.70*(1.-S(.018,.148,dt))*S(gate,gate+.004,ref.x)*(1.-S(H-.002,H,ref.y))*tk*tk;   // D504: the reflection goes with the type
    float glint=S(.014,.115,edge+.46*band);
    float coverage=clamp(1.-.83*glint-.26*rough-.24*tilt,.07,1.1);
    a=mix(a,a*(.078+m.rgb*.9),m.a*water*alpha*coverage*(1.-cl));
  }
 }
 // D504: the haze. Everything the camera has left behind goes toward the paper and loses its colour with the distance it has gained (0 at rest)
 float far=max(0.,1.-1./k);
 a=mix(a,vec3(dot(a,vec3(.299,.587,.114))),.45*far*fk);
 a=mix(a,paper,clamp(fk*far,0.,1.));
 a=mix(a,paper,hc*S(.6,.95,uv.x));   // v08b (critic): the label owns the right side when it lands
 // v16 (Lawrence): the water fades out a beat before the range, split at the horizon (the section's line sits on it); a 2 px soft edge, no hairline
 if(wo>1e-4){float hz=p.y-rz*VJ*sc;a=mix(a,paper,wo*S(-1.,1.,hz/max(fwidth(p.y),1e-5)));}
 // beyond what the film saw (its edges, the water beneath us): mist in the paper's colour, the film dissolving into it over a soft, smoky edge
 float fw=.24*S(0.,.002,dz);   // soft from the first pixel of travel: the film's cut edge (the range on the right) never shows hard
 if(fw>1e-4){
  float e=1.;   // the water is laid everywhere (the film's, or its own re-laid): the plane runs to the frame's edges
  if(!ground){   // v17 (review): the noise only off the water
  float n=(fbm(fuv*vec2(3.2,4.)+vec2(.013*t,0.))-.5)*fw*1.1;
  e=S(0.,fw,fuv.x+n)*S(0.,fw,1.-fuv.x+n)*S(0.,fw*.7,fuv.y+n)*S(0.,fw*1.4,1.-fuv.y+n);
  if(pl>.5){vec2 pu=puv(fuv);float pw=.2*S(0.,.002,dz),m=n*.25;e=S(0.,pw,pu.x+m)*S(0.,pw,1.-pu.x+m)*S(0.,pw*.7,pu.y+m);}   // v08: the mist only past the plate   // forest (critic): .04 -> .2, the forest plate's textured clouds showed the narrow fade as a straight band at the left edge mid-pull
  }
  a=mix(paper,a,seen?e:0.);
 }
 // the mist passing the lens, faster than everything: it streams in from behind us toward the horizon while the camera moves
 if(mi>1e-4){
  vec2 m=p/(1.+1.6*dz);
  float s=fbm(m*vec2(2.2,3.1)+vec2(.02*t,-.6*dz))*fbm(m*vec2(5.1,6.3)-vec2(.03*t,.9*dz));
  a=mix(a,paper,mi*S(.1,.36,s));
 }
 if(wv<1.5)a+=paper*(fbm(uv*vec2(2.,1.4)+vec2(.01*t,0.))-.5)*.018*clamp(dz,0.,1.);   // v12: none on ?water=2   // the mist is never a flat fill
 if(gr>.5){
  // the two grids, for review: the water's (green, 1 camera height apart; brighter every 5) and the backdrop's (ink, 2 heights apart), and the film's frame
  float l=0.;
  if(ground){vec2 g=wpos;vec2 w=fwidth(g);vec2 f=abs(fract(g-.5)-.5)/max(w,1e-5);float m=1.-clamp(min(f.x,f.y),0.,1.);
   vec2 f5=abs(fract(g/5.-.5)-.5)/max(w/5.,1e-5);float m5=1.-clamp(min(f5.x,f5.y)-.5,0.,1.);
   a=mix(a,vec3(0.,.86,.553),clamp(.55*m+.45*m5,0.,1.)*S(0.,.02,p.y-rz*VJ*sc));}
  else{vec2 g=vec2(q.x*ZB/F,1.-q.y*ZB/F)*.05;vec2 w=fwidth(g);vec2 f=abs(fract(g-.5)-.5)/max(w,1e-5);
   a=mix(a,vec3(.11,.1,.09),.45*(1.-clamp(min(f.x,f.y),0.,1.)));}
  vec2 fm=min(fuv,1.-fuv);float fe=abs(min(fm.x,fm.y))/max(length(fwidth(fuv)),1e-5);float fr=1.-clamp(fe-.5,0.,1.);   // the film's frame: a hairline
  a=mix(a,vec3(.85,.2,.15),fr*(ground&&wz<ZMIN?0.:.8));
  float foot=abs(p.y-rz*VJ*sc)/max(fwidth(p.y),1e-5);a=mix(a,vec3(0.,.86,.553),1.-clamp(foot-.5,0.,1.));
 }
 float title=S(gate,gate+.006,tuv.x);
 // the type goes into the smoke: it dissolves through drifting noise as tk falls (not a flat fade; M8), the letters' own edges first
 float th=1.18-1.36*tk;
 float keep=tk>=.999?1.:wv>1.5?tk:S(th-.1,th+.1,fbm(tuv*vec2(5.,7.)+vec2(.04*t,-.02*t)))*S(0.,.25,tk);   // v17 (review): the noise only while the title dissolves   // v12 (Lawrence): on ?water=2 the whole title fades out as it recedes
 ink.a*=keep;
 vec3 exposed=ink.rgb*(.82+.20*a.g)+.046*a;
 float wrap=texture(letters,tuv+vec2(.00048,.00042)).a*keep*(1.-cl);
 color=vec4(mix(a,exposed,mix(ink.a,wrap,.15*title))+.012*grain,1.);
}
`
// D504: the pull-back's clock (./pull.ts) and the one curve every large move here takes, (0.58, 0.01, 0.20, 1.00) (Lawrence's large moves, M2)
function bezier(x1,y1,x2,y2){
 const B=(t,a,b)=>3*a*t*(1-t)*(1-t)+3*b*t*t*(1-t)+t*t*t
 return x=>{if(x<=0)return 0;if(x>=1)return 1;let lo=0,hi=1,t=x;for(let i=0;i<24;i++){t=(lo+hi)/2;if(B(t,x1,x2)<x)lo=t;else hi=t}return B(t,y1,y2)}
}
const heavy=bezier(.58,.01,.20,1),settle=bezier(.139,.559,.413,.999),even=bezier(.2,.2,.45,1),linger=bezier(.3,.22,.12,1)   // v16b: the water's long fade, near linear, easing out at the end
// v19 (Lawrence: "start the mountain fade out sooner and have it have a longer ease out on the fade"): linger, the range's fade on ?water=2: a soft start, then a long ease-out (37% gone at a fifth of the span, 77% at two fifths, the last tenth over its last ~45%)
const H0=.578   // the film's horizon (measure() sets H to it; this is known before the first frame)
const F=1.30,VJ=.005,ZB=F/VJ   // = the shader's F and VJ: the lens (film heights) and how far the range's foot sits below the eye level (the card's depth, ZB heights)
const ZTH=26   // = the shader's ZTH: the title's plane, in camera heights
const W2=typeof location!=='undefined'&&!/[?&]water=[01]/.test(location.search)   // v12: ?water=2's camera and clock (the default since 2026-12-15, Lawrence: "make it the default"; ?water=0 or 1: the older looks)
const ALIGN_AT=W2?.65:.55   // v07: the scroll (screens) at which the fading title's left edge meets the section headline's (the title is about half dissolved, the headline coming in)
const BACK=W2?67:34   // v12 (Lawrence: the range ~10% smaller at the end): ~.80 of its size, not .88, and twice the travel over the water
// was: const BACK=34   // the camera's travel back, in its height at rest (v06: the card is ~260 heights out, so the range ends at ~88%)
const DZ=BACK/ZB
const RISE=W2?.72:3   // v12 (Lawrence: the camera dips toward the water, never above where it starts; the horizon comes down by raising the aim, the solved tilt)
// was: const RISE=3   // the camera ends three times as high as the film's (more of the water, seen more from above)
// the camera at a point of the move (e: 0 to 1 on the heavy curve): how far back (the range's scale sc) and how high (rz, in heights at rest). The rise is
// solved, not keyed: the range's foot (eye level + rz*VJ*sc) comes down onto the line on the same curve, so it lands with the camera and never snaps.
// v04: the rise is keyed (1 to RISE) and the tilt is solved: whatever small tilt up puts the range's foot on the line, on the same curve (~2.6 deg at the end)
// v05: the tilt that lands the join on the line follows e^1.6 (same start, same settle, no second curve): the horizon stays up while the title is on screen
// (it was carrying the title down onto the line), and comes down as the title goes; the section's line rides the join meanwhile (their translate, set in pose())
const TILT_P=1.6
export function camAt(e,lineUV,H=H0){const sc=1/(1+DZ*e),rz=1+(RISE-1)*e,foot=H+(lineUV-H)*e**TILT_P;return {sc,rz,foot,tl:foot-(H-VJ)-rz*VJ*sc}}   // foot: where the water meets the range on screen (canvas uv)
export function mountLake(root, url, opts={}) {
 const film=root.querySelector('canvas')
 if(W2)root.setAttribute('data-water','2')   // v15: pullback.css lowers the film so the lake runs to the screen's foot
 // the pull-back runs where the page set html[data-pull] (motion on, desktop: ./pull.ts PULL_HEAD); otherwise the hero is exactly /'s
 const pullOn=!!opts.pull
 const pin=root.closest('.pin'),copy=[...root.querySelectorAll('.pullback-copy > *')]
 const U={scy:1,wo:0,sc:1,rz:1,tl:0,vl:1,cx:.06,tk:1,tb:0,fk:0,mi:0,gr:/[?&]grid=1/.test(location.search)?1:0,vm:0,lx:0,cxc:.33726,mvp:[.67,1],lpp:[.67,1],pl:0,hc:0,mr:/[?&]mirror=1/.test(location.search)?1:0,cl:pullOn&&/[?&]clean=1/.test(location.search)?1:0,wv:!pullOn||/[?&]water=0/.test(location.search)?0:/[?&]water=1/.test(location.search)?1:2,rt:0,sv:0,wr:0}
 // v08: the world plate and the range layers (03_design/home-hero/r08-pullback/world-plate/); ?plate=0 shows v07's mist instead, for comparison
 const PLATES=pullOn&&!/[?&]plate=0/.test(location.search)?['/home-lake/pullback-plate-forest-d2.webp','/home-lake/pullback-far-forest-d2.webp','/home-lake/pullback-matte-forest-d2.webp']:[]
 // v09 (?video=1, review): the rendered water (03_design/home-hero/r08-pullback/v09-video/): the rest loop and the move, scrubbed by the scroll
 const VID=pullOn&&/[?&]video=1/.test(location.search)?{loop:'/home-lake/v09/rest-loop-draft-v02.mp4',move:'/home-lake/v09/move-draft.mp4',s0:.15,s1:1.2,n:185,fps:24,line:.67381}:null
 const lpv=VID&&document.createElement('video'),mvv=VID&&document.createElement('video')
 if(VID){for(const [v,src] of [[lpv,VID.loop],[mvv,VID.move]]){v.muted=true;v.playsInline=true;v.preload='auto';v.crossOrigin='anonymous';v.src=src};lpv.loop=true;mvv.addEventListener('seeked',()=>{if(Math.abs(mvv.currentTime-mvWant)>.01)mvv.currentTime=mvWant})}
 const vids=VID?Promise.all([lpv,mvv].map(v=>new Promise(r=>v.readyState>=2?r():v.addEventListener('loadeddata',r,{once:true})))):null
 let vidOn=false,mvWant=0
 const plates=Promise.all(PLATES.map(src=>{const i=new Image();i.decoding='async';i.src=src;return i.decode().then(()=>i)}))
 let riderEls=[],riderWait=0
 // the section's line (its two canvases), its range and its end labels: they ride the water's join while the camera settles (nothing else sets their translate)
 const riders=()=>riderEls.length&&riderEls[0].isConnected?riderEls:(riderEls=[...document.querySelectorAll('.layer .rs__cv, .layer .rs__cv2, .layer .rs__ridges, .layer .rs__end')])
 let lastMask='',lastDy='',aligned=false,sNow=0,sTo=0,lineUV=-1,lineAt=0,gone=false,lastFrame=0,pullRaf=0
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const screen=matchMedia('(max-width:760px)')
 const letters=document.createElement('canvas'), g=letters.getContext('2d')
 const strip=document.createElement('canvas'), sg=strip.getContext('2d')   // the title's band, for its upload (draw)
 const words=['AI','money','markets','assets','agents','inference','cross-chain','execution','by design']
 let prog,H,mobile,W,L,gate,visible=false,raf=0,ready=false,disposed=false,failed=false,ocean=null
 const q=(k,d)=>(+((location.search.match(new RegExp('[?&]'+k+'=([\\d.]+)'))||[])[1]??d)).toFixed(4)   // v15 review knobs
 const RS=+(location.search.match(/[?&]rs=([\d.]+)/)||[])[1]||.45,RB=+(location.search.match(/[?&]rb=([\d.]+)/)||[])[1]||2,RK=+(location.search.match(/[?&]rk=([\d.]+)/)||[])[1]||.75,RG=+((location.search.match(/[?&]rg=([\d.]+)/)||[])[1]??0)   // v13: the title's reflection: its spread, bend, strength and how much "NEAR is private" reflects (review knobs ?rs= ?rb= ?rk= ?rg=)
 const MSS=+(location.search.match(/[?&]mss=([\d.]+)/)||[])[1]||.0023,KV=+(location.search.match(/[?&]kv=([\d.]+)/)||[])[1]||80,PK=+(location.search.match(/[?&]peak=([\d.]+)/)||[])[1]||.9,TL=+(location.search.match(/[?&]tail=([\d.]+)/)||[])[1]||.6   // ?kv=: the ripple cutoff (rad/m)   // v11: the lake's mean-square slope (calmness), for review: ?mss=
 const bg=document.createElement('video')
 // v17 (Lawrence: "when the page loads, I see the water of the backplate before the new water in code appears"): on ?water=2 the film's water is never
 // drawn (the lake is simulated), so the film is cropped to its range and sky (lake-top-1440.mp4: 1440 x 560, the frame's top 62%, 0.65 MB; the full
 // film is 4.25 MB) and written into the top of a 1440 x 900 scene texture seeded with the film's first frame (plate-2048.webp, already loading for
 // the <picture>). The canvas starts on the seed as soon as the fonts are in, the simulated lake moving from the first frame; the film takes over the
 // range when it arrives, and the title's intro runs on its clock as before. ?refl=film (v14's reflection) reads the film's water: full film, old start.
 let TOP=!!(opts.pull&&W2&&!/[?&]refl=film/.test(location.search))
 // forest (branch, 2026-12-15, Lawrence: "a forest of trees instead of snow. It can be muted but should have some green"; "I want to create a new
 // looping plate that we extend, It will replace the old plate"; "Use D2"): the plate is option D2, the lake film restyled by HappyWan Edit Video
 // (Prime, 1080p, Weave; C's spruce still as reference, brighter morning light), looped (its last 1.5 s dissolve into its start) and graded so its
 // sky meets the paper as the snow film's did (240,240,231); cropped and seeded as v17/v18 did. The pull-back plates are D2's first frame extended.
 const TOP_URL='/home-lake/lake-top-forest-d2-1440.mp4'
 // v18 (Lawrence: a white flicker on load at the shoreline): the seed is the cropped film's own frame 0 (its 560 rows, the last row run down to fill
 // the texture), not plate-2048 (the canvas's output, its mist already in, so the mist went on twice), so the film's arrival changes nothing
 const seedP=TOP?(()=>{const i=new Image();i.decoding='async';i.src='/home-lake/film-top-forest-d2-0-1440.webp';return i.decode().then(()=>{const c=document.createElement('canvas');c.width=1440;c.height=900;const x=c.getContext('2d');x.drawImage(i,0,0);x.drawImage(i,0,559,1440,1,0,560,1440,340);return c}).catch(()=>null)})():Promise.resolve(null)
 let booted=false,preRaf=0,upT=-1,filmNew=true
 // the film's new frames: the browser says when one is presented (requestVideoFrameCallback, Safari 15.4+; after Lawrence's v21, PR #65); without it,
 // by the frame number on the film's clock (draw)
 const rvfc='requestVideoFrameCallback' in HTMLVideoElement.prototype
 const locs={}   // v17 (review): uniform locations, looked up once
 const gl=film.getContext('webgl2',{alpha:false})
 const textures=[]
 function newTexture(){const texture=gl.createTexture();textures.push(texture);return texture}
function tex(slot,img){
 gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,newTexture())
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 for(let v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,v,gl.CLAMP_TO_EDGE)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
}
function init(seed){
 if(!gl)return
 prog=gl.createProgram()
 for(let [type,source] of [[gl.VERTEX_SHADER,`#version 300 es
 out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}`],[gl.FRAGMENT_SHADER,fragment.replace(/REFL_SPREAD/g,RS.toFixed(4)).replace(/REFL_BEND/g,RB.toFixed(4)).replace(/REFL_K/g,RK.toFixed(4)).replace(/REFL_GATE/g,RG.toFixed(4)).replace(/REFL_BX/g,q('bx',2)).replace(/REFL_BY/g,q('by',.8)).replace(/REFL_SX/g,q('sxk',.003)).replace(/REFL_LO/g,q('lo',.35)).replace(/REFL_G0/g,q('g0',.17)).replace(/REFL_GAP/g,q('gap',.005)).replace(/REFL_GF/g,q('gf',.3)).replace(/REFL_AD/g,q('ad',.8)).replace(/REFL_FD0/g,q('fd0',8)).replace(/REFL_FD1/g,q('fd1',40)).replace(/REFL_FDK/g,q('fdk',0)).replace(/REFL_SK/g,q('sk',2)).replace(/REFL_FS/g,q('fs',.5)).replace(/REFL_FC/g,q('fc',.003)).replace(/REFL_SVM/g,q('svm',.02)).replace(/REFL_SIM/g,/[?&]refl=film/.test(location.search)?'0.':'1.')]]){
 let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s);gl.deleteShader(s)}
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);tex(0,seed||bg);sceneH=seed?seed.height:bg.videoHeight;tex(1,letters);gl.uniform1i(gl.getUniformLocation(prog,'letters'),1)
 if(U.wv===2){
  // v11: the simulated lake (./ocean.js); without float render targets, v10's water instead
  try{ocean=makeOcean(gl,{mss:MSS,kv:KV,peak:PK,tail:TL})}catch{ocean=null}
  gl.useProgram(prog)
  if(!ocean){U.wv=1;TOP=false}   // v17: no simulated lake, so the full film (its water is drawn)
  else{
   ['wsA','wsB','wvr'].forEach((n,i)=>gl.uniform1i(gl.getUniformLocation(prog,n),7+i))
   gl.uniform4fv(gl.getUniformLocation(prog,'wL'),OCEAN_L.map(l=>l/1.6))   // a camera height at rest is taken as 1.6 m
   gl.activeTexture(gl.TEXTURE0);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);aniso()   // the reflection is filtered over its footprint
   gl.activeTexture(gl.TEXTURE1);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);aniso();gl.activeTexture(gl.TEXTURE0)   // v13: the type too
  }
 }
}
const clamp=x=>Math.min(1,Math.max(0,x))
// v11: anisotropic filtering on the texture bound to the active unit (the reflection's long vertical footprint)
function aniso(){const x=gl.getExtension('EXT_texture_filter_anisotropic');if(x)gl.texParameterf(gl.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(16,gl.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}
function font(fam,size,ls){g.font=(fam==='N'?'300 ':'400 ')+size+'px Lake'+fam;g.letterSpacing=ls*size+'px';g.fontKerning='normal'}
function layout(){
 lastLayout=0;typesetAt=-1
 mobile=matchMedia('(max-width:760px)').matches
 W=mobile?1080:2048;L=mobile?Math.round(1.14*W):1280
 letters.width=W;letters.height=L
 fitFilm()
 if(gl){if(prog){gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,letters);if(ocean)gl.generateMipmap(gl.TEXTURE_2D)}}
}
// The film's drawing buffer (Lawrence, Dec 15, 2026: "water is slow in safari"). The shader reads ~30 textures per pixel (four FFT cascades, the 7-tap
// mirror of the range, the type's mirror), and it ran at a fixed 2048 x 1280 (1080 x 1231 on phones) whatever the screen. Two cuts, the same in every
// browser (no user-agent checks): the buffer is never larger than the canvas's box on screen at up to 2 device pixels per CSS pixel, and a governor
// (loop) lowers its scale a step when frames run long. Only the film's buffer: the type's canvas (letters) and every uv stay at W x L, so nothing
// moves; the water and the range turn a little softer. ?rq= pins the scale (review: ?rq=1 is the old full size, ?rq=.6 a slow machine's).
const RQ_PIN=+(location.search.match(/[?&]rq=([\d.]+)/)||[])[1]||0
// the governor's steps: the buffer's scale, then (last resort) the drawing rate. The film is 24 fps; the lake and the title's motion are drawn at
// up to `hz` (draws were every display frame: 120 a second on a ProMotion screen).
const RQ_STEPS=[{s:1,hz:60},{s:.8,hz:60},{s:.66,hz:60},{s:.55,hz:60},{s:.55,hz:30}]
let rqStep=0,FW=0,FL=0
function fitFilm(){
 const box=film.getBoundingClientRect().width
 const fit=box>0?Math.min(1,box*Math.min(devicePixelRatio||1,2)/W):1
 const s=RQ_PIN?Math.min(1,Math.max(.25,RQ_PIN)):Math.min(fit,RQ_STEPS[rqStep].s)
 const fw=Math.round(W*s),fl=Math.round(L*s)
 if(fw===FW&&fl===FL)return false
 FW=fw;FL=fl;film.width=FW;film.height=FL   // a new size clears the buffer: callers draw in the same task
 root.setAttribute('data-rq',s.toFixed(2))
 return true
}
// how the film reaches its texture: whole, by texImage2D (WebKit copies a video on the GPU only for this call; texSubImage2D read it back on the CPU,
// ~7 ms a frame in Safari), or ?vup=sub, v17's texSubImage2D into the seeded texture, for comparison
const VUP_SUB=/[?&]vup=sub/.test(location.search)
const TUP_FULL=/[?&]tup=full/.test(location.search)
let sceneH=900
const FILM_FPS=24   // every hero film (lake-forest-d2-*, lake-top-forest-d2-1440) is 24 fps
// ?perf=1 (review, Dec 15, 2026: the water is slow in Safari): a readout on the hero of what each frame costs. Each stage ends in gl.finish(), so the GPU's
// time lands in the stage that queued it (this slows the page itself: for comparing stages and browsers, not for judging smoothness).
// vid: the film frame's upload and mips; type: the title's canvas upload; sim: the FFT lake; shade: the hero's shader over the whole buffer.
const PERF=/[?&]perf=1/.test(location.search)
const perf={vid:0,type:0,sim:0,shade:0,draws:0,ups:0,frames:0,from:0,err:'',paint:0,pose:0,poses:0,at:{},all:0,scroll:'-'}
// the load's timeline (ms since the page started): fonts and seed in, the shader built (and how long that took), the film asked for, its first data,
// its first frame drawn, the still with words shown (a film later than LATE)
const mark=(k,v)=>{if(PERF&&perf.at[k]===undefined)perf.at[k]=Math.round(v??performance.now())}
function perfMark(k,t0){gl.finish();const t=performance.now();perf[k]+=t-t0;return t}
if(PERF){
 const hud=document.createElement('pre')
 hud.style.cssText='position:fixed;left:8px;bottom:8px;z-index:9999;margin:0;padding:8px 10px;background:rgba(0,0,0,.78);color:#0f6;font:12px/1.35 ui-monospace,monospace;pointer-events:none;white-space:pre'
 document.body.appendChild(hud)
 const ms=(k)=>perf.draws?(perf[k]/perf.draws).toFixed(1):'-'
 // the last scroll, held once it stops (a screenshot can't be taken while scrolling): its frame rate, draws, slowest frame and the main thread's share
 let sAt=0,prev=0
 let sEv=0
 // every frame drawn while the page scrolls (an event in the last 300 ms), added up since the load: Safari's events come in bursts, so one scroll
 // split into many short ones. Frames over 33 ms (under 30 fps) are counted as hitches.
 const SC={ms:0,f:0,d:0,max:0,slow:0}
 const sum=()=>{const s=SC.ms/1000;perf.scroll=s<.05?'-':`fps ${(SC.f/s).toFixed(0)}   draws ${(SC.d/s).toFixed(0)}/s   slowest frame ${SC.max.toFixed(0)} ms   hitches ${SC.slow}   over ${s.toFixed(1)} s`}
 let dPrev=0
 for(const [t,n] of [[window,'scroll'],[document,'scroll'],[window,'wheel'],[window,'touchmove']])t.addEventListener(n,()=>{sAt=performance.now();sEv++},{passive:true,capture:true})
 const tick=(now)=>{
  if(disposed){hud.remove();return}
  perf.frames++;perf.from||=now
  const dt=prev?now-prev:0;prev=now
  if(now-sAt<300&&dt&&dt<500){SC.ms+=dt;SC.f++;SC.d+=perf.all-dPrev;SC.max=Math.max(SC.max,dt);if(dt>33.4)SC.slow++}
  dPrev=perf.all
  if(root.hasAttribute('data-still'))mark('still');if(root.hasAttribute('data-intro'))mark('film')
  if(now-perf.from>=1000){
   sum()
   const s=(now-perf.from)/1000
   hud.textContent=`rAF ${(perf.frames/s).toFixed(0)} fps   draws ${(perf.draws/s).toFixed(0)}/s   film uploads ${(perf.ups/s).toFixed(0)}/s\nscale ${root.getAttribute('data-rq')} @ ${RQ_STEPS[rqStep].hz} Hz   buffer ${FW}x${FL}   dpr ${devicePixelRatio}\nms per draw:  vid ${ms('vid')}  type ${ms('type')}  sim ${ms('sim')}  shade ${ms('shade')}   paint ${ms('paint')} (title, CPU)   scroll ${perf.poses?(perf.pose/perf.poses).toFixed(1):'-'} ms/frame\n`+
    `last scroll: ${perf.scroll}   (events ${sEv}, y ${Math.round(scrollY)})\n`+
    `load ${Object.entries(perf.at).map(([k,v])=>k+' '+v).join('  ')||'-'}\n`+
    `hero ${['data-intro','data-still','data-playing'].filter(a=>root.hasAttribute(a)).map(a=>a.slice(5)+(root.getAttribute(a)?'='+root.getAttribute(a):'')).join(' ')||'-'}   visible ${visible}   ready ${ready}   failed ${failed}   loop ${raf?'on':'off'}   pre ${preRaf?'on':'off'}\n`+
    `film ${(bg.currentSrc||bg.getAttribute('src')||'none').split('/').pop()}   paused ${bg.paused}   ready ${bg.readyState}   t ${bg.currentTime.toFixed(2)}   net ${bg.networkState}${bg.error?'   error '+bg.error.code:''}\n`+
    `motion ${motion.matches?'reduced':'on'}   hidden ${document.hidden}${perf.err?'\nerror: '+perf.err:''}`
   Object.assign(perf,{vid:0,type:0,sim:0,shade:0,draws:0,ups:0,frames:0,from:now,paint:0,pose:0,poses:0})
  }
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
const beat=2,entrance=.74
// Load intro (Lawrence, 2026-12-14): on the first lap the title's three words rise in one by one (the cycling word's own entrance, 140 ms apart),
// the copy follows in CSS (lake.css, cued by data-intro), and the cycling slot stays empty until `lead`, when AI enters. The word clock runs `lead`
// behind the video ever after, so every word still holds 2 s and by design spans the video's loop point.
const heads=['NEAR','is','private'],headAt=[.15,.29,.43]
function titleOffset(age,s=size){
 const u=clamp(age/entrance)
 return -.196*s*(1-u)*(1-u)*(1+1.25*u)
}
// a late film (introRun false: the still with by design was showing) takes over on by design, held, which then leaves as usual and AI follows at 3 s
// "by design" holds 4 s longer than the film's 20 s loop allows (Lawrence, 2026-12-14): the words run on their own 24 s cycle, on a clock that counts the
// film's laps (laps x 20 + its time), so every other word and every transition keeps its timing
const cycle=24,hold=cycle-.245,AI_AT=+((typeof location!=="undefined"&&location.search.match(/[?&]ai=([\d.]+)/)||[])[1]??1.15)
// forest branch: the D2 film is 440 frames at 24 fps (18.333 s: its last 1.5 s dissolved into its start), not the snow film's 20 s, so a lap counts its own length
const LAP=440/24
let inkA=.058,lastLayout=0,typesetAt=-1,bandY=0,bandY1=0,metrics=[],offset,base,size,heading=[],laps=0,prevT=0,introRun=null,lead=2
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
function measure(){
 H=mobile?.578:.578
 size=(mobile?.169:.093)*W
 base=H*L-size*.234
 let fixed=(mobile?.124:.067)*W,x=(mobile?.058:.053)*W
 font('N',fixed,-.055)
 offset=mobile?x:x+g.measureText('NEAR is private').width+.017*W
 inkA=(x-g.measureText('N').actualBoundingBoxLeft)/W   // v07: where the title's ink starts (the N's side bearing in), in uv
 gate=mobile?-1:offset/W-.012
 heading=heads.map(h=>g.measureText(heads.slice(0,heads.indexOf(h)).map(w=>w+' ').join('')).width)
 font('K',size,-.037)
 metrics=words.map((s,i)=>{
   let m=g.measureText(s)
   return {w:m.width}
 })
 // the rows the title can ever paint, from the fonts' own ink (after Lawrence's v21, PR #65): the highest ascent and lowest descent of the cycling words
 // and of the fixed words, the rise (titleOffset, .196 em), the "by design" square (.109 em), the blur (up to .029 em, 3 sigma) and a margin
 let aK=0,dK=0
 for(const w of words){const m=g.measureText(w);aK=Math.max(aK,m.actualBoundingBoxAscent);dK=Math.max(dK,m.actualBoundingBoxDescent)}
 font('N',fixed,-.055)
 const hy=mobile?base-size*.80-fixed*.14:base,mN=g.measureText(heads.join(' ')),pad=.1*Math.max(size,fixed)+4
 bandY=Math.max(0,Math.floor(Math.min(hy-mN.actualBoundingBoxAscent-.196*fixed,base-Math.max(aK,.109*size)-.196*size)-pad))
 bandY1=Math.min(L,Math.ceil(Math.max(hy+mN.actualBoundingBoxDescent,base+dK)+pad))
 lastLayout=W
}
function paint(t,n,intro){
 let a=t-beat*n,met=metrics[n],fixed=(mobile?.124:.067)*W
 g.clearRect(0,0,W,L)
 g.fillStyle='#1e1d1b';font('N',fixed,-.055)
 // the title word by word (so the intro needs no switch to a whole line): each rises as the cycling words do, from nothing on its first frame
 let hx=(mobile?.058:.053)*W,hy=mobile?base-size*.80-fixed*.14:base
 heads.forEach((h,i)=>{
   let age=intro-headAt[i]
   if(age<=0)return
   let blur=(1-smooth(age/.52))*.017
   g.save()
   if(blur>.0006)g.filter='blur('+(blur*fixed)+'px)'
   g.globalAlpha=smooth(age/.46)
   g.fillText(h,hx+heading[i],hy+titleOffset(age,fixed))
   g.restore()
 })
 if(n<0)return
 font('K',size,-.037)
 // A common baseline, descent and focus plane for the entire title.
 let exit=n===8?smooth((t-hold)/.245):smooth((a-1.74)/.26)
 let opacity=smooth(a/.46)*(1-exit)
 let dy=titleOffset(a),blur=(1-smooth(a/.52))*.017+.012*exit
 g.save()
 if(blur>.0006)g.filter='blur('+(blur*size)+'px)'
 g.globalAlpha=opacity
 g.fillText(words[n],offset,base+dy)
 if(n===8){
   let side=.109*size
   g.fillStyle='#00ec97';g.fillRect(offset+met.w+.059*size,base+dy-side,side,side)
 }
 g.restore()
}
// the rows paint() can touch (measure())
function band(){return bandY1>bandY?[bandY,bandY1]:[0,L]}
function draw(t,clock=t,still=false){
 let redraw=false
 if(still){if(lastLayout!==W)measure()}else{
 t=t%20
 if(t<prevT-1)laps++
 prevT=t
 if(introRun===null){
   // the intro plays only from the film's start, and not once the still with its words has been shown (WorldLake: a slow video)
   introRun=t<.5&&!root.hasAttribute('data-still')
   root.setAttribute('data-intro',introRun?'run':'skip')
   // v19 (Lawrence: "it also takes too long for the first word to drop down", the AI after NEAR is private): AI rises at 1.15 s (?ai=): v19 .85 was too early, so halfway between it and v18 1.45
   lead=introRun?AI_AT:3   // v15 (Lawrence: AI waited too long after private; halve it): private reads as in when its fade clears (~.9 s), so the seen gap ~1.1 -> ~.55 s
 }
 if(lastLayout!==W)measure()
 let total=laps*LAP+t
 let pre=introRun&&total<lead,intro=pre?t:Infinity
 let w=((total-lead)%cycle+cycle)%cycle
 let n=pre?-1:Math.min(8,Math.floor(w/beat)),a=w-n*beat
 let stable=pre?intro>=headAt[2]+entrance:a>=entrance&&(n===8?w<hold-.005:a<1.74),key=pre?'pre':n
 redraw=typesetAt!==key||!stable
 if(redraw){const p0=PERF?performance.now():0;paint(w,n,intro);typesetAt=stable?key:-1;if(PERF)perf.paint+=performance.now()-p0}
 }
 if(gl){
 let pt=PERF?performance.now():0
 if(!still){
 const fi=rvfc?-1:Math.floor(bg.currentTime*FILM_FPS+.01)   // the film frame on screen: currentTime moves on every display frame, the film only 24 times a second
 if(rvfc?filmNew:fi!==upT){upT=fi;filmNew=false;perf.ups++   // v17 (review): only a new film frame is uploaded and mipmapped (scrolling redraws every frame)
 gl.activeTexture(gl.TEXTURE0)
 if(VUP_SUB)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,bg)   // v17: on ?water=2 the cropped film fills the texture's top 560 rows
 else{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bg);U.scy=bg.videoHeight?sceneH/bg.videoHeight:1}   // the film whole, at its own size (see scy in the shader)
 if(ocean)gl.generateMipmap(gl.TEXTURE_2D)
 }
 }
 if(PERF)pt=perfMark('vid',pt)
 gl.activeTexture(gl.TEXTURE1)
 if(redraw){
  // only the title's band is uploaded (paint() draws nothing outside it): Safari read the whole 2048 x 1280 canvas back on every redraw (~7 ms;
  // the intro and each word's entrance and exit redraw every frame). ?tup=full uploads the whole canvas, as before, for comparison.
  if(TUP_FULL)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,letters)
  else{   // copied into a canvas of the band's size (canvas to canvas stays on the GPU; getImageData read back ~10 ms in Chrome), which is uploaded
   const [y0,y1]=band(),h=y1-y0
   if(strip.width!==W||strip.height!==h){strip.width=W;strip.height=h}else sg.clearRect(0,0,W,h)
   sg.drawImage(letters,0,y0,W,h,0,0,W,h)
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,y0,gl.RGBA,gl.UNSIGNED_BYTE,strip)}
  if(ocean)gl.generateMipmap(gl.TEXTURE_2D)}
 if(PERF)pt=perfMark('type',pt)   // v13: the type's mips, for its filtered reflection
 if(vidOn){for(const [i,v] of [[5,lpv],[6,mvv]])if(v.readyState>=2){gl.activeTexture(gl.TEXTURE0+i);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,v)}}
 if(!pullOn){U.sc=1;U.rz=1;U.tl=0;U.vl=1;U.hc=0}
 U.rt=(performance.now()/1000)%3600
 if(ocean){ocean.update(performance.now()/1000);gl.useProgram(prog)}
 if(PERF)pt=perfMark('sim',pt)
 gl.viewport(0,0,FW,FL)
 for(let [k,v] of Object.entries({t:clock,H,gate,mobile:+mobile,asp:W/L,...U})){const l=locs[k]??=gl.getUniformLocation(prog,k);if(Array.isArray(v))gl.uniform2f(l,v[0],v[1]);else gl.uniform1f(l,v)}   // v17 (review): locations cached
 gl.drawArrays(gl.TRIANGLES,0,3)
 if(PERF){perfMark('shade',pt);perf.draws++;perf.all++}
 }
}

 let lastTime=-1
 function stop(){bg.pause();cancelAnimationFrame(raf);raf=0;cancelAnimationFrame(preRaf);preRaf=0}
 // v17: until the film's first frame (its first draw sets data-intro), the canvas draws on the seed: the lake moves, the title waits for the film
 function preLoop(){
   preRaf=0
   if(disposed||failed||!TOP||raf||root.hasAttribute('data-intro'))return
   if(root.hasAttribute('data-still')){root.removeAttribute('data-playing');return}   // a slow film: the still with its words shows (WorldPullback LATE)
   try{draw(0,0,true);root.setAttribute('data-playing','')}catch(e){fallback(e);return}
   preRaf=requestAnimationFrame(preLoop)
 }
 function fallback(e){
   failed=true
   if(e){perf.err=String(e&&e.message||e).slice(0,140);console.warn('[lake] the film fell back to the still:',e)}
   stop()
   root.setAttribute('data-still','')
   root.removeAttribute('data-playing')
 }
 // the governor (see fitFilm, RQ_STEPS): the time between draws while the film plays, after a settling time (the shader's compile, the first mips,
 // the intro's type). If their median over a window runs past 1.5x the step's rate (25 ms at 60: the GPU can't keep up), it takes the next step;
 // it never climbs back (no oscillation). Gaps over 250 ms (a tab switch, a stall) are not counted.
 const SETTLE=1500,WINDOW=48
 let gT=0,gFrom=0,gSamples=[],lastDraw=0
 function govern(now){
   if(RQ_PIN||PERF||rqStep>=RQ_STEPS.length-1)return false   // ?perf=1's gl.finish() slows every frame: the governor would read that as a slow GPU
   const dt=gT?now-gT:0;gT=now
   if(!gFrom){gFrom=now;return false}
   if(now-gFrom<SETTLE||!dt||dt>250)return false
   gSamples.push(dt)
   if(gSamples.length<WINDOW)return false
   const med=gSamples.sort((a,b)=>a-b)[WINDOW>>1];gSamples=[]
   if(med<=1500/RQ_STEPS[rqStep].hz)return false
   rqStep++;gFrom=now;gT=0;root.setAttribute('data-hz',String(RQ_STEPS[rqStep].hz))   // a fresh settling time at the new step
   return fitFilm()
 }
 function loop(now){
   now=now||performance.now()
   if(disposed||bg.paused){raf=0;gT=0;return}   // v17 (review): a pause that skipped stop() no longer leaves raf set, so sync() can play again
   // draw at the step's rate (3 ms slack for the display's jitter), the scroll's pose included: it waits for the next slot (at most one frame),
   // rather than drawing on every display frame (a scroll drew 120 a second on a ProMotion screen; a refit draws itself, in resize)
   if(bg.readyState>=2&&now-lastDraw>=1000/RQ_STEPS[rqStep].hz-3){
     govern(now)   // a new size clears the buffer: the draw below repaints it in this same frame
     lastDraw=now;lastTime=bg.currentTime
     try {draw(lastTime);root.setAttribute('data-playing','')}catch(e){fallback(e);return}
   }
   raf=requestAnimationFrame(loop)
 }
 function sync(){
   if(disposed||!gl||failed)return
   if(motion.matches||document.hidden||!visible||gone){
     stop()
     if(motion.matches)root.removeAttribute('data-playing')
     return
   }
   // the film is asked for as soon as the hero shows, alongside the fonts, the seed and the shader (Safari: the shader alone can take a second, and a film
   // still loading at LATE brought the still with its words in, under the canvas's own); a seed that fails switches to the full film (boot)
   if(!bg.hasAttribute('src')){bg.src=TOP?TOP_URL:url;mark('src')}
   if(ready&&TOP&&!raf&&!preRaf&&!root.hasAttribute('data-intro')&&!root.hasAttribute('data-still'))preRaf=requestAnimationFrame(preLoop)
   if(ready&&!raf)bg.play().then(()=>{if(!disposed&&!raf&&!bg.paused)loop()}).catch(e=>{if(e.name!=='AbortError')fallback(e);else perf.err='play(): AbortError'})
 }
 async function boot(){
   if(booted)return
   booted=true
   try{
     const [,,seed]=await Promise.all([document.fonts.load('300 100px LakeN'),document.fonts.load('400 100px LakeK'),seedP])
     if(disposed)return
     mark('assets')
     if(TOP&&!seed){TOP=false;booted=false;if(bg.hasAttribute('src'))bg.src=url;sync();return}   // v17: no seed: the old start (boot on the full film's first frame)
     const i0=performance.now();layout();init(seed);ready=true;if(PERF)perf.at.shader=Math.round(performance.now()-i0)+' ms';sync()
     plates.then(imgs=>{if(disposed||!gl||!prog||imgs.length<3)return;imgs.forEach((img,i)=>{tex(2+i,img);if(ocean&&i<2){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);aniso()}gl.useProgram(prog);gl.uniform1i(gl.getUniformLocation(prog,['plate','farl','matte'][i]),2+i)});U.pl=1}).catch(()=>{})
     if(vids)vids.then(()=>{if(disposed||!gl||!prog)return;tex(5,lpv);tex(6,mvv);gl.useProgram(prog);gl.uniform1i(gl.getUniformLocation(prog,'lpt'),5);gl.uniform1i(gl.getUniformLocation(prog,'mvt'),6);vidOn=true;U.vm=1;lpv.play().catch(()=>{})}).catch(()=>{})
   }catch(e){fallback(e)}
 }
 function fade(){
   const r=root.getBoundingClientRect()
   const p=motion.matches?0:Math.max(0,Math.min(1,-r.top/(.75*r.height)))
   const k=p*p*(3-2*p)
   // v10 (?water=1): the near water is where the depth is, so the hero's foot fades late and short
   const w=U.wv>1?1:U.wv?settle(Math.min(1,Math.max(0,scrollY/innerHeight/.15))):0   // v15 (Lawrence: no white feathering at the bottom on load): ?water=2 starts with the short, late fade   // v10b: the first frame keeps the approved fade; it moves down as the world water comes in
   const start=screen.matches?.69-.075*k:(.797-.211*k)*(1-w)+((U.wv>1?.975:.9)-.06*k)*w   // v15: on ?water=2 the foot's fade is the last 2.5% (~22 px at 1440; v14 177 px), at the screen's foot (pullback.css [data-water])
   const end=screen.matches?.98-.105*k:(.994-.19*k)*(1-w)+w
   const stops=Array.from({length:11},(_,i)=>{
     const x=i/10
     return 'rgba(0,0,0,'+(1-x*x*(3-2*x))+') '+100*(start+(end-start)*x)+'%'
   })
   // v15b (Lawrence: "not have any of that little white feathered edge at the bottom"): on ?water=2 the lake runs to the hero's foot with no fade
   const m=U.wv>1?'linear-gradient(black,black)':'linear-gradient(to bottom,'+stops.join(',')+')'
   if(m!==lastMask){lastMask=m;root.style.setProperty('--pullback-mask',m)}   // every scroll event: only on change
 }
 function resize(){
   fade()
   // the ultrawide strips (pullback.css .pullback-ambient, a 40 px blur of the plate) only where the film is capped narrower than the screen: elsewhere
   // their mask hid them, but Safari still blurred the full-screen layer, and again on each frame the pin's opacity changed
   if(pin)pin.toggleAttribute('data-capped',root.getBoundingClientRect().width<pin.getBoundingClientRect().width-1)
   if(pullOn){measureLine();onScroll()}
   if(ready&&screen.matches!==mobile){layout();lastTime=-1}
   else if(ready&&fitFilm()){lastTime=-1;if(gl&&prog&&bg.readyState>=2)try{draw(bg.currentTime,bg.currentTime,true)}catch{}}   // a new box: refit, and repaint the cleared buffer now
 }
 // ── D504: the pull-back, a pure function of the scroll (smoothed as the rail's scrub is: it catches up over ~0.8 s) ──
 // the rail's line, where the horizon lands, measured on the pinned rail under the hero (in the canvas's own uv); until it exists, 62% of the screen
 const span=(s,a,b)=>clamp((s-a)/(b-a))
 function measureLine(){
   const r=document.querySelector('.layer .rs__rail'),c=film.getBoundingClientRect()
   const y=r?r.getBoundingClientRect().top:.62*innerHeight
   lineUV=c.height>0?(y-c.top)/c.height:H0; lineAt=performance.now()
   // v07: the line of sight. The title (on its plane) scales about cx by st, so its left edge goes from a to cx+(a-cx)*st; solved so that at ALIGN_AT it
   // sits on the headline's left edge b (both measured as laid out: the title's x in measure(), the headline's text box). No headline yet: the edge holds.
   const h=document.querySelector('.layer .cl0'),a=inkA
   let b=a;if(h&&c.width>0){const rg=document.createRange();rg.selectNodeContents(h);const hr=rg.getBoundingClientRect();if(hr.width>0)b=(hr.left-c.left)/c.width}
   const k=ZTH/(ZTH+BACK*heavy(span(ALIGN_AT,PULL.cam[0],PULL.cam[1])))
   U.cx=Math.abs(1-k)>1e-3?(b-a*k)/(1-k):a;aligned=b!==a
   return !!r
 }
 function pose(s){
   if(!(lineUV>=0)||((!aligned||!document.querySelector('.layer .rs__rail'))&&performance.now()-lineAt>400))measureLine()
   const pc=span(s,PULL.cam[0],PULL.cam[1]),e=heavy(pc)
   const c=camAt(e,lineUV)                                   // v03: a real camera, back and up; no lens shift
   U.sc=c.sc;U.rz=c.rz;U.tl=c.tl
   // v05 (Lawrence): the section's line draws on where the water meets the range at that moment, then settles onto its place with the camera's ease
   const fr=film.getBoundingClientRect(),dy=(c.foot-lineUV)*fr.height
   const pdy=e<1&&Math.abs(dy)>.05?dy.toFixed(2)+'px':'0px'
   // v17 (review): only on change. On the rail's .layer, not the root: a custom property on the root restyles the whole page (Safari: every frame of the move)
   // `translate` straight on the four things that ride the join (after Lawrence's v21, PR #65): a custom property on the rail's section restyled its
   // ~1,100 elements a frame in Safari. Until the rail has built its stage, look again shortly, so a load mid-move still lands the line.
   if(pdy!==lastDy){const els=riders();if(els.length){lastDy=pdy;const v=pdy==='0px'?'':'0 '+pdy;for(const el of els)el.style.translate=v}else if(!riderWait)riderWait=setTimeout(()=>{riderWait=0;if(!disposed){lineUV=-1;pose(sNow)}},200)}   // lineUV=-1: the line is measured again, on the rail now there
   U.vl=1-(U.wv?1:.7)*settle(span(s,.02,.4))                         // the water's veil lifts as the paragraph leaves
   U.tk=1-settle(span(s,PULL.title[0],PULL.title[1]))      // the type holds sharp, then blurs and dissolves into the smoke over PULL.title (v02: was gone by half the pull)
   U.tb=.006*settle(span(s,PULL.title[0]-.03,PULL.title[1]))
   U.wo=U.wv>1?even(span(s,PULL.wout[0],PULL.wout[1])):0   // v16b: an even curve (settle front-loads it: half gone in the first fifth)   // v16: the water's own fade, ahead of the range's (PULL.out)
   U.fk=U.wv>1?0:1.05   // v12 (Lawrence): no haze over the scene on ?water=2; the hero's own fade is the transition
   U.wr=U.wv?settle(span(s,PULL.cam[0],PULL.cam[0]+.15)):0
   U.hc=U.cl?0:U.wv>1?.4*settle(span(s,.95,1.3)):U.wv?.55*settle(span(s,.55,.8)):(VID?.65*settle(span(s,.5,.75)):.4*settle(span(s,.7,.95)))   // v09b (critic): with the video's darker water, the right-hand label needs more, sooner
   if(VID){
     // v09: the capture's own pose at this scroll (its layout: cx .337, line .674 at 1920 x 1080) and at the loop's (s0); the move's frame for this scroll
     const cm=camAt(e,VID.line),c0=camAt(heavy(span(VID.s0,PULL.cam[0],PULL.cam[1])),VID.line)
     U.mvp=[cm.foot,cm.sc];U.lpp=[c0.foot,c0.sc];U.lx=settle(span(s,VID.s0,VID.s0+.12))
     if(vidOn&&mvv.duration){const f=Math.round(span(s,VID.s0,VID.s1)*(VID.n-1)),tt=Math.min(mvv.duration-.001,(f+.5)/VID.fps);mvWant=tt;if(Math.abs(mvv.currentTime-tt)>.01&&!mvv.seeking)mvv.currentTime=tt}
   }
   U.mi=U.cl||U.wv>1?0:.45*Math.sin(Math.PI*span(pc,0,.85))**1.5           // the mist past the lens: through the move, gone as it settles
   // the copy and Get started leave first, rising, one after the other (the 140 ms stagger, on the scroll)
   copy.forEach((el,i)=>{const u=settle(span(s,.02+.05*i,.2+.05*i));el.style.opacity=u>0?String(1-u):'';el.style.translate=u>0?'0 '+(-28*u).toFixed(2)+'px':''})
   // the hero leaves the page over PULL.out: what is left of it is the range in haze on the line, over the rail's own range coming in
   const o=U.cl?1:1-(U.wv>1?linger:(x=>x))(span(s,PULL.out[0],PULL.out[1]))   // v19: ?water=2 eases out long (linger); the others stay linear
   if(pin){pin.style.opacity=o<1?o.toFixed(3):'';pin.style.visibility=o<=0?'hidden':''}
   const g=o<=0
   if(g!==gone){gone=g;sync()}
   document.documentElement.toggleAttribute('data-pull-hero',!g)   // while the hero shows, the section over it lets clicks through to it
 }
 function tick(now){
   pullRaf=0
   const dt=Math.min(.05,(now-(lastFrame||now))/1000);lastFrame=now
   sNow+=(sTo-sNow)*(1-Math.exp(-dt/.2))
   U.sv+=(Math.min(1,Math.abs(sTo-sNow)*4)-U.sv)*(1-Math.exp(-dt/.35))   // v10: the scroll's speed, eased (the breeze rises and falls with it)
   if(Math.abs(sTo-sNow)<.0004)sNow=sTo
   const p0=PERF?performance.now():0
   pose(sNow)
   if(PERF){perf.pose+=performance.now()-p0;perf.poses++}
   if(!raf&&ready&&!gone&&!failed&&!motion.matches&&bg.readyState>=2)try{draw(bg.currentTime)}catch{}
   if(sNow!==sTo||U.sv>.01)pullRaf=requestAnimationFrame(tick);else{lastFrame=0;U.sv=0}
 }
 function onScroll(){sTo=scrollY/innerHeight;if(!pullRaf)pullRaf=requestAnimationFrame(tick)}
 if(pullOn){root.setAttribute('data-pull','');sTo=sNow=scrollY/innerHeight;measureLine();pose(sNow)}
 // v09 (?clean=1, review only): frame-by-frame control for the video renders: __pull.frame(s,t) poses the camera at scroll s and draws the film at time t
 if(U.cl)window.__pull={frame:async(s,t)=>{stop();pose(s);bg.currentTime=t;await new Promise(r=>bg.addEventListener('seeked',r,{once:true}));filmNew=true;draw(t)},get:()=>({cx:U.cx,lineUV,rect:film.getBoundingClientRect().toJSON()})}
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()})
 const ro=new ResizeObserver(resize)
 io.observe(root);ro.observe(root)
 const controller=new AbortController()
 const listen=(el,name,fn)=>el.addEventListener(name,fn,{passive:true,signal:controller.signal})
 listen(window,'scroll',fade)
 if(pullOn)listen(window,'scroll',onScroll)
 listen(window,'resize',resize)
 listen(motion,'change',()=>{fade();lastTime=-1;sync()})
 listen(document,'visibilitychange',sync)
 listen(film,'webglcontextlost',fallback)
 bg.muted=true;bg.loop=true;bg.playsInline=true;bg.preload='auto'
 listen(bg,'loadeddata',boot);if(rvfc){const onFrame=()=>{filmNew=true;if(!disposed)bg.requestVideoFrameCallback(onFrame)};bg.requestVideoFrameCallback(onFrame)}
 if(PERF)listen(bg,'loadeddata',()=>mark('data'));listen(bg,'error',fallback)
 if(TOP&&gl)boot()   // v17: ?water=2 starts on the seed, not on the film's first frame
 if(!gl)root.setAttribute('data-still','')
 fade()
 return function dispose(){
   disposed=true;stop();controller.abort();io.disconnect();ro.disconnect();cancelAnimationFrame(pullRaf);clearTimeout(riderWait)
   if(pin){pin.style.opacity='';pin.style.visibility=''}
   copy.forEach(el=>{el.style.opacity='';el.style.translate=''});root.removeAttribute('data-pull');for(const el of riders())el.style.translate='';pin?.removeAttribute('data-capped');document.documentElement.removeAttribute('data-pull-hero')
   bg.removeAttribute('src');bg.load()
   for(const v of [lpv,mvv])if(v){v.pause();v.removeAttribute('src');v.load()}   // v17 (review): ?video=1's films too
   if(U.cl)delete window.__pull
   if(gl){textures.forEach(tex=>gl.deleteTexture(tex));if(prog)gl.deleteProgram(prog);ocean?.dispose()}
   root.removeAttribute('data-playing')
   root.style.removeProperty('--pullback-mask')
 }
}
