import { frames } from "./porcelain-track";

const firstYear=2017, yearSpan=2027-firstYear;

// Measurements in source pixels. The guides live on the floor, aligned to
// the green rim and occluded by that frame's actual porcelain silhouette.
const ease = (x: number) => 1 - Math.pow(1 - Math.max(0, Math.min(x, 1)), 3);
const f = (x: number) => x.toFixed(1);
export function drawGuides(svg: SVGSVGElement, seconds: number) {
  const i = Math.min(frames.length - 1, Math.floor(seconds * 24 + 0.0001));
  const [x,y,width,depth,outline] = frames[i];
  const progress = (start: number, duration: number) => ease((seconds-start)/duration);
  const radius = width * .56 + 52;
  const base = y+depth-6;
  const point = (a: number, r: number) => [x+Math.cos(a)*r,base+Math.sin(a)*r*.562];
  const pair = ([a,b]: number[]) => f(a)+","+f(b);
  const segment = (a: number[], b: number[], u=1) => u<=0 ? "" :
    "M"+pair(a)+"L"+pair([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);
  const set = (name: string,d: string) => svg.querySelector("[data-line="+name+"]")!.setAttribute("d",d);
  svg.querySelector("polygon")!.setAttribute("points",outline.join(" "));
  const pi = Math.PI;
  let axis="",ticks="",outlineArc="",corners="",measure="",accent="";
  // Project the orthogonal axes onto the page and open them from the center.
  for (let j=0;j<4;j++) {
    const a=pi*(.25+j*.5), reach=radius*1.20+86;
    axis+=segment([x,base],point(a,reach),progress(.03+j*.05,.54));
    const [cx,cy]=point(a,reach-32);
    const d=14*progress(.36+.105*j,.28);
    for (const sign of [-1,1]) corners+=segment([cx-d,cy-sign*d*.56],[cx+d,cy+sign*d*.56]);
  }
  // The front scale draws in two directions. Each longer stroke marks a season.
  for(const sign of [-1,1]){
    const p=progress(.18,.99);
    if(p>0)outlineArc+="M"+pair(point(pi/2,radius))+"A"+f(radius)+" "+f(radius*.562)+" 0 0 "+(sign>0?1:0)+" "+pair(point(pi/2+sign*pi*.98*p,radius));
  }
  for(let n=0;n<=64;n++){
    const a=pi*n/64;
    ticks+=segment(point(a,radius+9),point(a,radius+(n%8===0?43:n%2===0?28:20)),progress(.29+Math.abs(n-32)*.033,.19));
  }
  // Project the measured diameter onto a parallel dimension line. Each
  // new division has a fixed pitch, so the marks accumulate as it grows.
  const b=.562, half=width/2/Math.SQRT2;
  const offset=half+132;
  const mid=[x-offset,y-offset*b];
  const along=(u:number,h=0)=>[mid[0]+u-h,mid[1]-(u+h)*b];
  const first=frames[0][2], last=frames[frames.length-1][2];
  const annualPitch=(last-first)/(yearSpan*Math.SQRT2);
  const year=Math.min(yearSpan,Math.round((width-first)/(annualPitch*Math.SQRT2)));
  let projection="",grid="";
  measure=segment(along(-half),along(half));
  for(const sign of [-1,1]){
    const u=sign*half;
    projection+=segment(along(u),along(u,-offset),progress(.02,.35));
    measure+=segment(along(u,-22),along(u,22));
    for(const k of [-1,1])measure+=segment(along(u),along(u-sign*23,k*8));
  }
  for(let n=-6;n<yearSpan*4;n++){
    const u=-half+first/Math.SQRT2+n*annualPitch/4;
    if(u<half-12)measure+=segment(along(u),along(u,n%4===0?31:13));
  }
  const [endX,endY]=along(half);
  measure+=segment([endX,endY],[endX+81,endY]);
  set("marker","M"+pair([endX+76,endY-10])+"h20v20h-20Z");
  const label=svg.querySelector("text")!;
  label.setAttribute("x",f(endX+118));
  label.setAttribute("y",f(endY));
  label.textContent=String(firstYear+year);
  for(const sign of [-1,1]){
    for(let j=-3;j<=3;j++){
      if(j===0)continue;
      const shift=j*radius*.235, span=radius*.76;
      grid+=segment([x+shift-span,base+sign*b*(shift+span)],[x+shift+span,base+sign*b*(shift-span)]);
    }
  }
  set("projection",projection); set("grid",grid);
  section(svg,x,y,width,depth,year);
  for(const a of [pi*.25,pi*.75]){
    const [cx,cy]=point(a,radius+65);
    const s=12*progress(a>pi*.5?1.34:2.33,.34);
    accent+="M"+pair([cx-s,cy])+"l"+f(s)+" "+f(-s*b)+" "+f(s)+" "+f(s*b)+" "+f(-s)+" "+f(s*b)+"Z";
  }
  set("axis",axis); set("arc",outlineArc); set("ticks",ticks);
  set("corners",corners); set("measure",measure); set("accent",accent);
}

// Hand-drawn landmarks on the final emerald rim, in half-resolution
// plate coordinates. Soften the lobes toward the pith.
const front = [[108,245],[118,292],[178,362],[205,407],[250,444],[346,446],[433,432],[556,416],[611,388],[625,352],[661,321],[694,279],[701,245]];
const back = [[678,205],[624,180],[547,166],[508,149],[431,130],[359,128],[300,136],[231,166],[187,180],[148,206],[115,222]];
const rim = [...front,...back];
function contour(r:number) {
  const pts=rim.map(([x,y])=>{
    const a=Math.atan2((y-284)/.562,x-402);
    const k=r*(.55+.45*r);
    return [402+r*((x-402)*k+(1-k)*301*Math.cos(a)),284+r*((y-284)*k+(1-k)*169*Math.sin(a))];
  });
  const at=(i:number)=>pts[(i+pts.length)%pts.length];
  const control=(i:number,dir:number)=>at(i).map((v,j)=>v+dir*(at(i+1)[j]-at(i-1)[j])*.155);
  const pair=(p:number[])=>p.map(f).join(" ");
  let d="M"+pair(at(0)),edge="";
  for(let i=0;i<pts.length;i++){
    d+="C"+pair(control(i,1))+" "+pair(control(i+1,-1))+" "+pair(at(i+1));
    if(i===front.length-2)edge=d;
  }
  return {d:d+"Z",edge};
}
const outer=contour(1.052);
const boundaries=[.095,.175,.273,.36,.463,.574,.655,.74,.822,.9,1].map(r=>contour(r).d);
const inlays=[contour(.538).d,contour(.938).d];

const ribs:string[]=[];
function section(svg:SVGSVGElement,x:number,y:number,width:number,depth:number,year:number){
  const group=svg.querySelector(".hx-section")!;
  const scale=width/602, h=depth/scale;
  group.setAttribute("transform",`translate(${x-12*scale} ${y-2*scale}) scale(${scale}) translate(-402 -284)`);
  const path=(name:string)=>group.querySelector<SVGPathElement>("[data-line="+name+"]")!;
  const face=path("face");
  const hatch=path("hatch");
  // Sample only the near edge once, for the vertical engraving strokes.
  if(!ribs.length){
    face.setAttribute("d",outer.edge);
    const length=face.getTotalLength();

    for(let i=0;i<=112;i++){
      const p=face.getPointAtLength(length*i/112);
      ribs.push("M"+f(p.x)+" "+f(p.y)+"v");
    }
  }
  if(face.getAttribute("d")!==outer.d){
    face.setAttribute("d",outer.d);
    path("origin").setAttribute("d","M393 284l9 -5 9 5 -9 5Z");
  }
  // The lower edge is the same curve translated by the tracked depth.
  const edge=outer.edge;
  const start=edge.slice(1,edge.indexOf("C"));

  path("wall").setAttribute("d",edge+"v"+f(-h)+"L"+start+"Z");
  path("wall").setAttribute("transform",`translate(0 ${h})`);
  hatch.setAttribute("d",ribs.join(f(h))+f(h));
  const active=boundaries.slice(0,year);
  path("bands").setAttribute("d",boundaries[yearSpan]+inlays[1]+(year>5?boundaries[5]+inlays[0]:""));
  path("rings").setAttribute("d",active.filter((_,i)=>i!==5).join(""));
}
