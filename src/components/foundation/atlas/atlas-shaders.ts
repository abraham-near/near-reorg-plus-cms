// The Atlas hero's shaders (NEAR Atlas 4K handoff, src/vertex.glsl and src/fragment.glsl, 2026-12-12), verbatim but for the paper and the dots:
// #f6f5f1 in the handoff, the site's #f5f4f1 here (tokens.css --color-surface), so the stage meets the page without a seam.
// And the dot grid on the land at half the handoff's strength (.19 for .38), Lawrence 2026-12-12.
// Keep VERTEX's summit displacement in step with project() in atlas-engine.ts.
export const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec3 data;
 layout(location=4) in float liveHeight;
 uniform vec4 view,aspect,state;
 uniform bool sourcePass;
 out vec3 world;
 void main(){
 vec2 q=mat2(state.x,state.y,-state.y,state.x)*data.xy;
 float h=mix(data.z,liveHeight,smoothstep(.35,.79,state.w));
 world=vec3(data.x,h,data.y);
 // Steep headwall, broken east shoulder and offset crown.
 float crest=sourcePass?0.:1.-smoothstep(.18,.78,state.w);
 q.x+=.67*crest*(.044*smoothstep(.51,.81,h)-.064*smoothstep(.79,1.,h)
   -.025*(1.-smoothstep(-.09,-.015,q.x))*smoothstep(.69,.78,h)*(1.-smoothstep(.788,.82,h))
   +.037*smoothstep(.01,.082,q.x)*smoothstep(.6,.84,h)*(1.-smoothstep(.92,1.,h)));
 vec2 screen=view.xy+vec2(q.x*view.z,q.y*view.w-h*aspect.z);
 gl_Position=vec4((screen/aspect.xy*2.-1.)*vec2(1,-1),-.35*q.y-.22*h,1.);
 }
`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D sourceImage;
 uniform highp sampler2D sourceDepth;
 uniform float loaded;
 in vec3 world;out vec4 color;uniform vec4 state;uniform vec4 aspect;
 float stroke(float p,float pen){
 float w=max(fwidth(p),.00001); pen*=aspect.w;
 return (1.-smoothstep(.0,pen,abs(fract(p+.5)-.5)/w))*(1.-smoothstep(.31,.65,w));
 }
 void main(){
 float a=state.w;
 float local=a+.145*(world.y-.46);
 float rel=smoothstep(.115,.625,local);
 float etch=smoothstep(.215,.71,local);
  vec3 paper=vec3(245.,244.,241.)/255.;
 float edge=max(abs(world.x),abs(world.z));
 // Project world coordinates through the frozen reference camera. Sky, hidden
 // faces and grazing angles transition to the shaded terrain under the wire.
 vec2 pq=mat2(.900447102,-.434965534,.434965534,.900447102)*world.xz;
 vec2 film=vec2(.5+.46*pq.x,.8+.1587*pq.y-.68*world.y);
 float zref=.5-.175*pq.y-.11*world.y;
 vec2 dp=vec2(film.x,1.-film.y);
 float nearest=texture(sourceDepth,dp).r;
 float missing=smoothstep(.002,.017,zref-nearest);
 
 vec2 gradX=dFdx(film)*vec2(1536.,1024.),gradY=dFdy(film)*vec2(1536.,1024.);
 float jac=abs(gradX.x*gradY.y-gradX.y*gradY.x);
 float stretch=(dot(gradX,gradX)+dot(gradY,gradY))/max(.00001,jac);
 float risk=max(missing,smoothstep(5.,14.,stretch)*smoothstep(.06,.51,state.w));
 float border=smoothstep(.0,.05,min(film.x,1.-film.x));
 vec3 photo=texture(sourceImage,vec2(.498+(film.x-.5)*.951,film.y+.003)).rgb;
 photo=mix(photo,vec3(dot(photo,vec3(.24,.64,.12))),.46);
 float feather=max(smoothstep(.61,.96,edge),1.-smoothstep(.015,.24,world.y));
 photo=mix(photo,paper,feather);
 float covered=border*loaded*(1.-smoothstep(.14,.65,state.w)*risk);

 
 // Shading retains the illuminated face throughout the change of material.
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));if(n.y<0.)n=-n;
 float light=clamp(dot(n,normalize(vec3(-.85,.93,.18))),0.,1.);

 
 vec3 gypsum=mix(vec3(.49,.52,.53),vec3(1.,.992,.965),clamp(.15+.82*light+.16*n.y,0.,1.));
 vec3 card=mix(vec3(.785,.80,.794),vec3(.998,.994,.976),smoothstep(.02,.84,light));
 vec3 relief=mix(gypsum,card,etch);
 float baseFade=smoothstep(.025,.095,world.y);
 relief=mix(vec3(.997,.995,.985),relief,baseFade);
 float h=world.y;
 float dissolve=smoothstep(.008,.11,h)* (1.-smoothstep(.78,.995,edge));
 vec3 outTint;
   // the handoff had .51 and .89; Lawrence Dec 12: mixed back ~40% so the links between the peaks read first (D491)
   float ink=max(stroke(h*40.,.68)*.31,stroke(h*8.,1.02)*.53);
   float green=stroke(h*8.+.015,1.55)*smoothstep(.24,.33,h)*(1.-smoothstep(.4,.44,h));
   outTint=mix(mix(card,paper,.46),vec3(.11,.145,.14),ink);
   outTint=mix(outTint,vec3(.0,.69,.442),green*(1.-smoothstep(.0,.18,state.z)+smoothstep(.73,.97,state.z)));
   float dots=stroke(world.x*35.,1.)*stroke(world.z*35.,1.);
   outTint=mix(outTint,vec3(.125,.16,.16),dots*.19);   // the handoff had .38; Lawrence Dec 12: "mixed back 50%"
 // Keep exposed faces in the same porcelain palette during the orbit.
 vec3 opening=mix(mix(mix(gypsum,paper,.24),photo,covered),relief,rel);
 vec3 render=mix(opening,outTint,etch);
 float fade=mix(1.-max(smoothstep(.74,.99,edge),1.-smoothstep(.0,.125,h)),dissolve,smoothstep(.5,.85,a));
 vec3 result=mix(paper,render,fade);
 color=vec4(result,1.);
 }
`;
