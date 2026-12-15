"use client";
import { useEffect, useRef } from "react";
import { afterArrival } from "@/lib/motion/arrival";
import { prefersReducedMotion } from "@/lib/motion/loop";
import { drawGuides } from "./porcelain-motion";
import "./porcelain.css";

const src = "/history/porcelain";
const AV1 = 'video/mp4; codecs="av01.0.08M.10"', HEVC = 'video/mp4; codecs="hvc1.1.6.L120.B0"', H264 = 'video/mp4; codecs="avc1.640032"';
export function PorcelainRings() {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current!;
    const v = el.querySelector("video")!;
    const svg = el.querySelector("svg")!;
    const reduced=prefersReducedMotion();
    let scrollFrame=0;
    const blend=()=>{
      scrollFrame=0;
      const rect=el.getBoundingClientRect();
      const height=window.innerHeight;
      // Give the stacked mobile hero room to enter the viewport first.
      const start=Math.max(10,rect.bottom+window.scrollY-height*(window.innerWidth < 860 ? .81 : .94));
      const t=Math.min(1,Math.max(0,(window.scrollY-start)/Math.min(190,height*.22)));
      const ink=reduced ? Number(t>=.5) : t*t*(3-2*t);
      el.style.setProperty("--ink-mix",String(ink));
    };
    const queue=()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(blend);};
    window.addEventListener("scroll",queue,{passive:true});
    window.addEventListener("resize",queue);
    blend();
    let dead=false, raf=0, previous=-1;
    const finish=()=>{
      cancelAnimationFrame(raf);
      v.pause();
      el.dataset.still="";
      drawGuides(svg,3);
      el.dataset.live="";
    };
    const update=()=>{
      if(dead || v.ended) return;
      const index=Math.floor(v.currentTime*24);
      if(index!==previous){drawGuides(svg,v.currentTime); previous=index;}
      raf=requestAnimationFrame(update);
    };

    v.addEventListener("ended",finish);
    v.addEventListener("error",finish);
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting || entry.intersectionRatio<.65) return;
      observer.disconnect();
      afterArrival().then(()=>{
        if(dead || el.hasAttribute("data-still"))return;
        el.dataset.live="";
        v.play().then(()=>{if(!dead)update();}).catch(()=>{if(!dead)finish();});
      });
    },{threshold:[.65]});
    if(reduced || v.error)finish();
    else observer.observe(el);
    return ()=>{
      dead=true;
      window.removeEventListener("scroll",queue);
      window.removeEventListener("resize",queue);
      cancelAnimationFrame(scrollFrame);
      observer.disconnect();
      cancelAnimationFrame(raf);
      v.removeEventListener("ended",finish);
      v.removeEventListener("error",finish);
      v.pause();
    };
  },[]);
  return (
    <div ref={stage} className="hx-porcelain" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" src={src+"/still.webp"} />
      <video muted playsInline preload="none" disablePictureInPicture poster={src+"/first.webp"} tabIndex={-1}>
        {/* three encodes each (scripts/encode-film.sh, Dec 15, 2026): the browser takes the first it can play. Desktop 1.2 MB -> AV1 404 KB,
            phone 408 KB -> AV1 220 KB; HEVC for Apple's decoder, H.264 everywhere else. Same 72 frames at 24 fps. */}
        <source media="(max-width: 859px)" src={src+"/porcelain-mobile-v05-av1.mp4"} type={AV1}/>
        <source media="(max-width: 859px)" src={src+"/porcelain-mobile-v05-hevc.mp4"} type={HEVC}/>
        <source media="(max-width: 859px)" src={src+"/porcelain-mobile-v05-h264.mp4"} type={H264}/>
        <source src={src+"/porcelain-v05-av1.mp4"} type={AV1}/>
        <source src={src+"/porcelain-v05-hevc.mp4"} type={HEVC}/>
        <source src={src+"/porcelain-v05-h264.mp4"} type={H264}/>
      </video>
      <svg viewBox="-196 -70 2000 1440" fill="none" focusable="false">
        <defs>
          <mask id="hx-porcelain-mask" maskUnits="userSpaceOnUse" x="-250" y="-150" width="2100" height="1600">
            <rect x="-250" y="-150" width="2100" height="1600" fill="white"/>
            <polygon fill="black"/>
          </mask>
        </defs>
        <g mask="url(#hx-porcelain-mask)" stroke="currentColor">
          <path data-line="projection" strokeDasharray="10 11" opacity=".45"/>
          <path data-line="axis" strokeDasharray="11 12" opacity=".35"/>
          <path data-line="arc" opacity=".41"/>
          <path data-line="ticks" opacity=".58"/>
          <path data-line="corners" opacity=".7"/>
          <path data-line="grid" className="hx-grid" strokeDasharray="6 12"/>
          <path data-line="accent" fill="#00c684" stroke="none"/>
        </g>
        <g className="hx-section" stroke="currentColor">
          <path data-line="wall" fill="#edece6"/>
          <path data-line="hatch" opacity=".56"/>
          <path data-line="face" fill="var(--paper-0,#f6f5f1)"/>
          <path data-line="bands" fill="#00dc8d" fillRule="evenodd"/>
          <path data-line="rings"/>
          <path data-line="origin" fill="currentColor"/>
        </g>
        <g stroke="currentColor">
          <path data-line="measure" opacity=".86"/>
          <path data-line="marker" fill="#00dc8d" stroke="none"/>
        </g>
        <text fill="currentColor" dominantBaseline="central" />
      </svg>
    </div>
  );
}
