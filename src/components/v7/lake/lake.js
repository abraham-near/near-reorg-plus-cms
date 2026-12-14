// NEAR Home. One media clock drives the type and the sampled lake reflection.
const fragment = `#version 300 es
precision highp float;
uniform sampler2D scene,letters;
uniform float t,H,mobile,gate;
in vec2 uv;
out vec4 color;
float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.zyx+33.33);return fract((v.x+v.y)*v.z);}
float S(float a,float b,float x){return smoothstep(a,b,x);}
vec3 paper=vec3(.961,.957,.945);
vec2 shot(float x,float v){
 return vec2(x,H+v);
}
float lum(vec2 p){return dot(texture(scene,p).rgb,vec3(.25,.65,.1));}
vec3 grade(float x,float v){
 vec3 a=texture(scene,shot(x,v)).rgb;
 return a;
}
void main(){
 float x=uv.x,v=uv.y-H,d=max(v,0.);
 float grain=hash(floor(uv*vec2(1920.,1200.))+floor(t*30.))-.5;
 vec4 ink=texture(letters,uv);
 vec3 a;
 if(v<0.){
  a=grade(x,v); a=mix(a,paper,.46*(1.-S(.57,.84,x))*S(-.26,-.07,v));
 }else{
  float water=S(.0,.004,d);
  vec2 st=shot(x,v);
  a=grade(x,d);
  float veil=(1.-S(.44,.69,x))*S(.038,.134,d);
  a=mix(a,paper,mix(.78*veil,.94*S(.09,.32,d),mobile));
  float nearField=S(.165,.425,d);
  a=mix(a,paper,.34*nearField);
  if(d<.17 && x>gate-.02){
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
    float dist=S(.0,.027,d);
    float tilt=tanh(5.3*band+3.3*face+1.1*edge);
    float twist=tanh(5.4*lateral+1.6*band);
    vec2 drift=vec2((.0047+.050*d)*twist,(.008+.109*d)*tilt)*dist;
    vec2 ref=vec2(x,H-d*1.047)+drift;
    float rough=clamp(5.*abs(edge)+1.45*abs(face)+abs(tilt)*.33,0.,1.);
    vec2 blur=vec2(.00034+.00095*rough,.0006+.0028*rough)*(.55+7.*d);
    vec4 m=texture(letters,ref)*.4+.18*(texture(letters,ref+blur)+texture(letters,ref-blur))
          +.12*(texture(letters,ref+2.*blur)+texture(letters,ref-2.*blur));
    float alpha=.70*(1.-S(.018,.148,d))*S(gate,gate+.004,ref.x)*(1.-S(H-.002,H,ref.y));
    float glint=S(.014,.115,edge+.46*band);
    float coverage=clamp(1.-.83*glint-.26*rough-.24*tilt,.07,1.1);
    a=mix(a,a*(.078+m.rgb*.9),m.a*water*alpha*coverage);
  }
  ink.a*=1.-S(.0,.004,d);
 }
 float title=S(gate,gate+.006,x);
 vec3 exposed=ink.rgb*(.82+.20*a.g)+.046*a;
 float wrap=texture(letters,uv+vec2(.00048,.00042)).a;
 color=vec4(mix(a,exposed,mix(ink.a,wrap,.15*title))+.012*grain,1.);
}
`
export function mountLake(root, url) {
 const film=root.querySelector('canvas')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const screen=matchMedia('(max-width:760px)')
 const letters=document.createElement('canvas'), g=letters.getContext('2d')
 const words=['AI','money','markets','assets','agents','inference','cross-chain','execution','by design']
 let prog,H,mobile,W,L,gate,visible=false,raf=0,ready=false,disposed=false,failed=false
 const bg=document.createElement('video')
 const gl=film.getContext('webgl2',{alpha:false})
 const textures=[]
 function newTexture(){const texture=gl.createTexture();textures.push(texture);return texture}
function tex(slot,img){
 gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,newTexture())
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 for(let v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,v,gl.CLAMP_TO_EDGE)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
}
function init(){
 if(!gl)return
 prog=gl.createProgram()
 for(let [type,source] of [[gl.VERTEX_SHADER,`#version 300 es
 out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}`],[gl.FRAGMENT_SHADER,fragment]]){
 let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s);gl.deleteShader(s)}
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);tex(0,bg);tex(1,letters);gl.uniform1i(gl.getUniformLocation(prog,'letters'),1)
}
const clamp=x=>Math.min(1,Math.max(0,x))
function font(fam,size,ls){g.font=(fam==='N'?'300 ':'400 ')+size+'px Lake'+fam;g.letterSpacing=ls*size+'px';g.fontKerning='normal'}
function layout(){
 lastLayout=0;typesetAt=-1
 mobile=matchMedia('(max-width:760px)').matches
 W=mobile?1080:2048;L=mobile?Math.round(1.14*W):1280
 film.width=letters.width=W;film.height=letters.height=L
 if(gl){gl.viewport(0,0,W,L);if(prog){gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,letters)}}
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
const cycle=24,hold=cycle-.245
let lastLayout=0,typesetAt=-1,metrics=[],offset,base,size,heading=[],laps=0,prevT=0,introRun=null,lead=2
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
function measure(){
 H=mobile?.578:.578
 size=(mobile?.169:.093)*W
 base=H*L-size*.234
 let fixed=(mobile?.124:.067)*W,x=(mobile?.058:.053)*W
 font('N',fixed,-.055)
 offset=mobile?x:x+g.measureText('NEAR is private').width+.017*W
 gate=mobile?-1:offset/W-.012
 heading=heads.map(h=>g.measureText(heads.slice(0,heads.indexOf(h)).map(w=>w+' ').join('')).width)
 font('K',size,-.037)
 metrics=words.map((s,i)=>{
   let m=g.measureText(s)
   return {w:m.width}
 })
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
function draw(t,clock=t){
 t=t%20
 if(t<prevT-1)laps++
 prevT=t
 if(introRun===null){
   // the intro plays only from the film's start, and not once the still with its words has been shown (WorldLake: a slow video)
   introRun=t<.5&&!root.hasAttribute('data-still')
   root.setAttribute('data-intro',introRun?'run':'skip')
   lead=introRun?2:3
 }
 if(lastLayout!==W)measure()
 let total=laps*20+t
 let pre=introRun&&total<lead,intro=pre?t:Infinity
 let w=((total-lead)%cycle+cycle)%cycle
 let n=pre?-1:Math.min(8,Math.floor(w/beat)),a=w-n*beat
 let stable=pre?intro>=headAt[2]+entrance:a>=entrance&&(n===8?w<hold-.005:a<1.74),key=pre?'pre':n,redraw=typesetAt!==key||!stable
 if(redraw){paint(w,n,intro);typesetAt=stable?key:-1}
 if(gl){
 gl.activeTexture(gl.TEXTURE0)
 gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,bg)
 gl.activeTexture(gl.TEXTURE1)
 if(redraw)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,letters)
 for(let [k,v] of Object.entries({t:clock,H,gate,mobile:+mobile}))gl.uniform1f(gl.getUniformLocation(prog,k),v)
 gl.drawArrays(gl.TRIANGLES,0,3)
 }
}

 let lastTime=-1
 function stop(){bg.pause();cancelAnimationFrame(raf);raf=0}
 function fallback(){
   failed=true
   stop()
   root.setAttribute('data-still','')
   root.removeAttribute('data-playing')
 }
 function loop(){
   if(disposed||bg.paused)return
   if(bg.readyState>=2&&bg.currentTime!==lastTime){
     lastTime=bg.currentTime
     try {draw(lastTime);root.setAttribute('data-playing','')}catch{fallback();return}
   }
   raf=requestAnimationFrame(loop)
 }
 function sync(){
   if(disposed||!gl||failed)return
   if(motion.matches||document.hidden||!visible){
     stop()
     if(motion.matches)root.removeAttribute('data-playing')
     return
   }
   if(!bg.hasAttribute('src'))bg.src=url
   if(ready&&!raf)bg.play().then(()=>{if(!disposed&&!raf&&!bg.paused)loop()}).catch(e=>{if(e.name!=='AbortError')fallback()})
 }
 async function boot(){
   try{
     await Promise.all([document.fonts.load('300 100px LakeN'),document.fonts.load('400 100px LakeK')])
     if(disposed)return
     layout();init();ready=true;sync()
   }catch{fallback()}
 }
 function fade(){
   const r=root.getBoundingClientRect()
   const p=motion.matches?0:Math.max(0,Math.min(1,-r.top/(.75*r.height)))
   const k=p*p*(3-2*p)
   const start=screen.matches?.69-.075*k:.797-.211*k
   const end=screen.matches?.98-.105*k:.994-.19*k
   const stops=Array.from({length:11},(_,i)=>{
     const x=i/10
     return 'rgba(0,0,0,'+(1-x*x*(3-2*x))+') '+100*(start+(end-start)*x)+'%'
   })
   root.style.setProperty('--lake-mask','linear-gradient(to bottom,'+stops.join(',')+')')
 }
 function resize(){
   fade()
   if(ready&&screen.matches!==mobile){layout();lastTime=-1}
 }
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()})
 const ro=new ResizeObserver(resize)
 io.observe(root);ro.observe(root)
 const controller=new AbortController()
 const listen=(el,name,fn)=>el.addEventListener(name,fn,{passive:true,signal:controller.signal})
 listen(window,'scroll',fade)
 listen(window,'resize',resize)
 listen(motion,'change',()=>{fade();lastTime=-1;sync()})
 listen(document,'visibilitychange',sync)
 listen(film,'webglcontextlost',fallback)
 bg.muted=true;bg.loop=true;bg.playsInline=true;bg.preload='auto'
 listen(bg,'loadeddata',boot);listen(bg,'error',fallback)
 if(!gl)root.setAttribute('data-still','')
 fade()
 return function dispose(){
   disposed=true;stop();controller.abort();io.disconnect();ro.disconnect()
   bg.removeAttribute('src');bg.load()
   if(gl){textures.forEach(tex=>gl.deleteTexture(tex));if(prog)gl.deleteProgram(prog)}
   root.removeAttribute('data-playing')
   root.style.removeProperty('--lake-mask')
 }
}
