// The Protocol hero's shaders: the "Entrance" handoff's scene.js (04_references/raw/2026-12-12-protocol-entrance-handoff/Protocol/scene.js),
// verbatim but for three lines (the ink seen through the glass softens; the ripple flattens as the glass forks, and is still once the camera has turned; the
// crest rises 38 % less; all marked below). Nine porcelain fins (eight in the first pass, sampled through the centre's emerald glass shard in the second), the fork, the green trace.
// A round-over at each end of a straight taper keeps the Y legible.
const BEND = `
float ramp(float d){float t=clamp((d+17.)/34.,0.,1.);return 17.*t*t+max(d-17.,0.);}
float forkAt(float x){return (ramp(x+51.)-ramp(x-17.))/68.;}
`;

export const VERT = `#version 300 es
precision highp float;
${BEND}
in vec4 point;
uniform vec4 phase,axis;
uniform vec2 scale;
uniform int pass;
uniform float arrival;
float extendRow(float row){
  float start=row==0.?.92:.32+(4.-abs(row))*.104+(row>0.?.058:0.);
  return smoothstep(start,start+(row==0.?1.13:.94),arrival);
}
float rise(float row){
  float e=extendRow(row);
  return smoothstep(0.,.91,e);
}
uniform vec3 wave;
out vec3 world;
out vec3 edge;
out vec2 coord;
out vec4 gradient;
flat out float index;
flat out float face;
float profile(float x,float row,float dir){
  float y=row/4.;
  float branch=dir*phase.z*forkAt(x);
  float dx=x-wave.x-65.*sin(y*1.85)+branch*38.;
  float u=.5+.5*cos(dx*.01939254724);
  float envelope=exp(-.86*y*y)*(1.-.88*smoothstep(155.,258.,abs(x)));
  float base=44.-9.*phase.x;
  // the site's change (Lawrence Dec 12): as the glass forks (phase.z), the low ripple that remains drops to 40 % of its height; (Dec 13) and
  // it fades to still as the camera finishes its turn (phase.x), so the plan view, where the fork plays, has no waves
  float ripple=(43.-19.*wave.y)*envelope*u*u*(1.-.6*phase.z)*(1.-smoothstep(.55,1.,phase.x));
  if(row!=0.)return base+ripple;
  float q=(x-wave.z+branch*38.)/(95.-13.*phase.z);
  // the site's change (Lawrence Dec 13): the green crest rises 38 % less (184 to 114 at its height)
  return base+ripple*(1.-.36*wave.y)+wave.y*.62*(184.-113.*phase.z)*exp(-q*q)*(1.-smoothstep(128.,255.,x));
}
void main(){
  float row=float(gl_InstanceID-4);
  float dir=0.;
  if(row==0.)dir=-1.;
  if(row>=1.){row-=1.;if(row==0.)dir=1.;}
  if(pass==1 && row==0.){gl_Position=vec4(2.,2.,2.,1.);return;}
  if(pass==2){row=0.;dir=gl_InstanceID==0?-1.:1.;}
  // Grow each actual extrusion, including the moving end cap, from the inlet.
  float span=extendRow(row);
  if(span<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
  float x=-245.+(point.x+1.)*245.*span;
  float v=point.y;
  float split=phase.z*forkAt(x);
  float w=mix(14.,15.,phase.x);
  // Rigid lateral translation for each bank. Only the glass forks along x.
  float offset=sign(row)*38.*phase.z;
  if(row==0. && phase.z>0.){
    offset=dir*mix(w*.5,38.,split);
    w*=.5+.5*split;
  }else if(dir==1.){ gl_Position=vec4(2.,2.,2.,1.);return; }
  float y=row*46.+offset+w*v;
  float h=profile(x,row,dir)*rise(row);
  float z=h*point.z;
  float dz=(profile(x+1.,row,dir)-profile(x-1.,row,dir))*.5*rise(row);
  float front=row<4.?profile(x,row+1.,0.)*rise(row+1.):0.;
  float rear=row>-4.?profile(x,row-1.,0.)*rise(row-1.):0.;
  world=vec3(x,y,z);edge=vec3(245.*span*(1.-abs(point.x)),w-abs(v*w),h-z);
  coord=vec2(v*w,w);
  gradient=vec4(dz,front,rear,h);
  index=row;face=point.w==2.&&point.x<0.?3.:point.w;
  vec2 flatpos=mat2(axis.x,axis.y,-axis.y,axis.x)*vec2(x,y);
  vec2 screen=vec2(flatpos.x,z*axis.w-flatpos.y*axis.z-phase.w);
  gl_Position=vec4(screen*scale,-.0015*(flatpos.y*axis.w+z*axis.z),1.);
}`;

export const FRAG = `#version 300 es
precision highp float;
${BEND}
uniform vec4 phase,axis;
uniform float ratio;
uniform float arrival;
uniform vec3 studio; // finish and horizontal/vertical light offsets
uniform sampler2D behind;
uniform vec2 scale;
uniform vec2 route;
uniform vec3 wave;
in vec3 world;
in vec3 edge;
in vec2 coord;
in vec4 gradient;
flat in float index;
flat in float face;
out vec4 color;
float hair(float v,float px){
 float d=abs(v)/max(.0001,length(vec2(dFdx(v),dFdy(v))));
 return 1.-smoothstep(max(0.,px*.5*ratio-.52),px*.5*ratio+.52,d);
}
// Studio softboxes seen in reflection. Curved crowns sweep through each panel.
float stripe(float x,float width,float blur){
 return 1.-smoothstep(width,width+blur,abs(x));
}
float panels(vec3 r,vec3 p,float frost){
 float u=r.x+.00125*p.x+studio.y*.22;
 float v=r.z+.0015*p.z+studio.z*.16;
 float key=stripe(u+.38*v+.12,.115,.032+frost)*stripe(v-.61,.52,.16);
 float side=stripe(u-.32*v-.52,.068,.022+frost)*stripe(v+.19,.49,.16);
 float lip=stripe(v+.28*u-.83,.022,.014+frost)*stripe(u+.42,.47,.1);
 float fill=stripe(u+.67,.24,.18)*stripe(v,.73,.2);
 return .04+.74*key+.52*side+.78*lip+.32*fill;
}
void main(){
 float dz=gradient.x;
 vec3 roof=normalize(vec3(-dz,0.,1.));
 float bendRate=phase.z*(forkAt(world.x+.5)-forkAt(world.x-.5));
 float slope=bendRate*(abs(index)<.5 ? sign(world.y-coord.x)*30.5+sign(coord.x)*7.5 : 0.);
 vec3 side=normalize(vec3(-slope,1.,0.))*sign(coord.x);
 vec3 end=vec3(face==3.?-1.:1.,0.,0.);
 bool top=face==0.;
 bool wall=face==1.;
 // Keep the common inlet optically continuous as the glass forks.
 float fork=phase.z*forkAt(world.x);
 float opening=smoothstep(.002,.25,fork);
 bool innerFace=abs(index)<.5 && phase.z>0. && (world.y-coord.x)*coord.x<0.;
 if(innerFace && wall && fork<.001)discard;
 float r=2.35;
 vec3 d=1.-smoothstep(vec3(0.),vec3(r),edge);
 if(innerFace)d.y*=opening;
 vec3 n=normalize(roof*(top?1.:d.z)+side*(wall?1.:d.y)+end*(face>=2.?1.:d.x));
 vec3 paper=vec3(246.,245.,241.)/255.;
 float x=world.x,y=world.y,z=world.z;
 // Approximate the local sky aperture between adjacent extrusions.
 float gap=14.;
 float f=gradient.y-z;
 float b=gradient.z-z;
 float af=.5+.5*f/sqrt(f*f+gap*gap);
 float ab=.5+.5*b/sqrt(b*b+gap*gap);
 float cavity=wall?mix(ab,af,step(.0,coord.x)):(top?.44*(af+ab):0.);
 float contact=exp(-z*.027);
 float occlusion=1.-.42*cavity-.13*contact;
 vec3 L=normalize(vec3(-.78,.32,1.));
 vec3 eye=vec3(axis.y*axis.w,axis.x*axis.w,axis.z);
 float key=max(0.,dot(n,L));
 float rim=max(0.,dot(n,normalize(vec3(.12,-.52,.84))));
 float gloss=pow(max(0.,dot(n,normalize(L+eye))),19.);
 float sideglow=pow(max(0.,dot(n,normalize(vec3(.89,.25,.39)))),14.);
 float bounce=.047*exp(-.00004*(x+180.)*(x+180.));
 float exposure=(.75+.32*key+.09*rim+.095*gloss+.065*sideglow+bounce)*occlusion;
 if(wall) exposure+=.13*exp(-edge.x*.09)*cavity;
 if(face==2.) exposure-=.103*contact;
 exposure+=.04*exp(-edge.x*.12)*(wall?1.:0.);
 vec3 porcelain=vec3(exposure*1.01+.015,exposure,exposure*.99-.018);
 float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 porcelain=clamp(porcelain+noise*.011,vec3(.28),vec3(1.));
 bool center=abs(index)<.5;
 float fres=pow(1.-clamp(dot(n,eye),0.,1.),4.);
 vec3 refl=reflect(-eye,n);
 float spec=panels(refl,world,center?.01:.16);
 float bevel=top?min(edge.x,edge.y):(wall?min(edge.x,edge.z):min(edge.y,edge.z));
 if(innerFace&&!wall)bevel=mix(top?edge.x:edge.z,bevel,opening);
 float rimLine=exp(-bevel*.98);
 float bevelShade=exp(-abs(bevel-1.78)*1.58);
 vec3 finish=porcelain;
 if(!center && phase.y<1.){
   float height=gradient.w;
   float glow=exp(-abs(y)*.019)*(.32+.68*exp(-pow(abs(x-wave.z)/128.,2.)));
   float extendGlass=smoothstep(.92,2.05,arrival);
   vec3 bleed=vec3(-.245,.035,-.08)*glow*(1.+wave.y)*smoothstep(.92,1.13,arrival)*(1.-smoothstep(0.,75.,x+245.-490.*extendGlass));
   vec3 satin=porcelain+bleed+.056*spec+.09*rimLine-.026*bevelShade;
   vec3 jade=mix(porcelain,vec3(.92,.956,.917),.32)+bleed*1.45;
   jade+=.115*spec+.105*rimLine-.047*bevelShade+.059*fres;
   jade-=vec3(.11,.073,.076)*exp(-z*.048);
   vec3 frost=mix(paper,vec3(.61,.675,.655),.14+.36*cavity+.23*contact);
   frost+=.175*spec+.18*rimLine-.13*bevelShade+.12*fres+bleed*1.84;
   frost-=vec3(.14,.127,.13)*exp(-abs(edge.z-10.)*.11)*(wall?1.:0.);
   frost-=.14*exp(-min(edge.x,edge.y)*.19)*(top?1.:0.);
   frost-=.11*exp(-z*.25);
   if(face==2.)frost-=.09;
   finish=studio.x<.5?frost:(studio.x<1.5?satin:jade);
 }else if(center){
   // Sample the already rendered fins at the refracted exit of the glass.
   vec3 ray=refract(-eye,n,1./1.49);
   float depth=mix(world.y+15.,coord.y+coord.x,opening);
   float travel=min(64.,min(depth/max(.015,-ray.y),z/max(.015,-ray.z)));
   vec3 shift=(ray+eye)*travel;
   vec2 screen=vec2(shift.x*axis.x-shift.y*axis.y,shift.z*axis.w-(shift.x*axis.y+shift.y*axis.x)*axis.z);
   vec2 uv=gl_FragCoord.xy/vec2(textureSize(behind,0));
   vec2 sampleAt=uv+screen*scale*.5;
   vec2 blur=scale*.98;
   vec4 bg=texture(behind,sampleAt)*.48+.13*(
     texture(behind,sampleAt+blur)+texture(behind,sampleAt-blur)+
     texture(behind,sampleAt+vec2(blur.x,-blur.y))+texture(behind,sampleAt-vec2(blur.x,-blur.y)));
   vec3 source=bg.rgb+paper*(1.-bg.a);
   // the site's one change to the shaders (critic v01): once the outer fins turn to ink (phase.y), the lines seen through the glass soften
   source=mix(source,mix(paper,source,.5),phase.y);
   float thickness=mix(17.,travel,.79)+.10*max(0.,gradient.w-z);
   vec3 absorb=exp(-vec3(.082,.0105,.020)*thickness);
   vec3 transmitted=source*absorb;
   float inner=exp(-abs(edge.z-10.-5.*dz)*.23);
   float low=exp(-z*.075);
   float caustic=exp(-abs(edge.z-24.-12.*dz)*.13);
   finish=transmitted*mix(.95,.73,cavity)+vec3(.0,.065,.042);
   finish*=1.-.38*low-.18*inner-.25*bevelShade;
   finish+=vec3(.0,.112,.076)*caustic;
   float reflectivity=.055+.52*fres;
   finish=mix(finish,vec3(.04,.14,.105)+vec3(1.36,1.42,1.39)*spec,reflectivity);
   float ribbon=stripe(refl.x+world.x*.0026+studio.y*.25+.48,.026,.047);
   float glint=stripe(refl.z+world.z*.002+studio.z*.24-.55,.019,.038);
   finish+=spec*(top?.29:.12)+.38*rimLine+.011*noise;
   finish+=ribbon*(top?.36:.058)+glint*.08;
   finish-=vec3(.013,.094,.065)*exp(-abs(bevel-3.)*1.25);
   if(face==2.)finish*=.69;
 }
 // As the camera rises, the ink spreads from the original crown.
 float t=phase.y-.20*length(vec2(x,y))/360.;
 float draw=center?0.:smoothstep(.035,.82,t);
 if(phase.y>=1.&&!center)draw=1.;
 float borderX=hair(edge.x,1.28);
 float borderY=hair(edge.y,1.28);
 float borderZ=hair(edge.z,1.28);
 float borderLow=hair(z,1.26);
 float cut=hair(mod(x+17.5,35.)-17.5,.82)*(1.-step(10.,abs(mod(x+17.5,35.)-17.5)));

 float tooth=hair(abs(mod(x+3.5,7.)-3.5),.6);
 float slant=hair(abs(mod(world.y-z+2.,4.)-2.),.58);
 float ink=top?max(borderX,borderY):max(max(borderZ,borderLow),wall?borderX:borderY);
 float minor=0.;
 if(top){
   float marks=tooth*.5*(1.-smoothstep(1.,4.,edge.y));

   minor=max(cut*.64,marks);

 }else if(wall){
   minor=max(.28*cut,.54*hair(z-6.,.58));
 }else minor=slant*.34;
 vec3 plate=mix(paper,porcelain,top?.045:.105);
 vec3 diagram=mix(plate,vec3(.11,.145,.14),max(ink*.9,minor*.58));
 // Depth-test the short green trace on the roof of each moving fin.

 float lane=world.y-sign(world.y-coord.x)*38.*fork;
 float trace=hair(lane,1.9)*route.y*(1.-smoothstep(route.x-1.,route.x+1.,x));
 if(top && center)finish=mix(finish,vec3(.52,1.,.82),trace*wave.y*.63);
 color=vec4(mix(clamp(finish,0.,1.),diagram,draw),1.);
}`;
