"use client";
// Solutions D's plate, rendered from the hub's model (Dec 15 2026, D505 v08): a tool page (/solutions-d/plate), not part of the site. It builds the
// hub in three.js from hubModel.ts, the solids the line drawing is made from, and renders the 2752 × 1536 plate the hero shows under the drawing, so
// every edge is straight and the drawing lies on it exactly. Lawrence: "I want all our objects to have crisp clean edges to feel precise and geometric".
//   - The camera is a true isometric one (the kit's iso is true iso × √1.5), its frame cut to the plate's px and stretched 1.074 tall (HUB.k).
//   - Soft studio light: the picture is the average of many renders, each with the key light moved a little across a large soft source, a sky
//     light from a random direction (its shadows add up to soft contact shadows), and the camera moved under a pixel (clean edges).
//   - Kit axes to three's: (x, y, z) → (x, z, y), z up.
// Query: ?n=<passes> (default 128); ?clay=1 (everything matte white, for checking shape); ?key= ?sky= ?hemi= ?env= ?exp= ?floor=<hex> (the light); ?skip=<kind> (leave a station out, e.g. lab: the difference finds its picture and shadow); ?logo=0 (no NEAR mark: for a plate sent to an image model, which may
// not redraw the mark; it is placed afterwards from public/brand/icon.svg, 06_tests/2026-12-14-solutions-hero-iso-hub/place-mark.cjs).
// When it is done, window.__plate holds the picture as a PNG data URL (06_tests/2026-12-14-solutions-hero-iso-hub/render-plate.cjs saves it).
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { HUB, NEAR_N, NEAR_N_BOX, PIECES, PLATE, type Mat, type Solid, type V3 } from "./hubModel";

declare global { interface Window { __plate?: string; __plateProgress?: number } }

const K = Math.sqrt(1.5);   // kit iso units per true-iso unit
const v3 = ([x, y, z]: V3) => new THREE.Vector3(x, z, y);
const BEVEL = 0.7, GLASS_BEVEL = 1.6;   // a hair of bevel on every block (more on glass), so its edges catch the light as a crisp line

function materials(clay: boolean) {
  const white = new THREE.MeshStandardMaterial({ color: 0xf6f5f2, roughness: 0.62, metalness: 0 });
  if (clay) return { w: white, lit: white, clear: white, green: white, logo: white };
  // glass that still takes some light on its faces (transmission under 1), so its top, left and right read apart as the white blocks' do
  const glass = (attenuationColor: number, attenuationDistance: number, color: number, transmission: number) => new THREE.MeshPhysicalMaterial({
    color, metalness: 0, roughness: 0.08, transmission, thickness: 24, ior: 1.47, attenuationColor, attenuationDistance,
    specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 2.5,
  });
  return {
    w: white,
    lit: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }),
    clear: glass(0xd7efe8, 260, 0xf4f8f6, 0.72),
    green: glass(0x14a37a, 90, 0x5cc9a2, 0.55),
    logo: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.35 }),
  } satisfies Record<Mat | "logo", THREE.Material>;
}

/** the mark from the official path (hubModel's NEAR_N, public/brand/icon.svg), extruded, lying flat as the drawing lays it */
function logoMesh(s: Extract<Solid, { t: "logo" }>, mat: THREE.Material) {
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${NEAR_N_BOX} ${NEAR_N_BOX}"><path d="${NEAR_N}"/></svg>`);
  const shapes = data.paths.flatMap((p) => p.toShapes());
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: s.h / s.s, bevelEnabled: false, curveSegments: 48 });
  // icon x → the floor's (1, -1), icon y → (1, 1), extrusion → down from the top face; in three's axes
  const e1 = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2).multiplyScalar(s.s), e2 = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2).multiplyScalar(s.s);
  const dn = new THREE.Vector3(0, -s.s, 0), h = NEAR_N_BOX / 2;
  const o = v3(s.c).sub(e1.clone().multiplyScalar(h)).sub(e2.clone().multiplyScalar(h));
  const m = new THREE.Matrix4().makeBasis(e1, e2, dn).setPosition(o);
  geo.applyMatrix4(m);
  return new THREE.Mesh(geo, mat);
}

function build(scene: THREE.Scene, clay: boolean, floorColor: number, logo: boolean, skip: string | null) {
  const M = materials(clay);
  const add = (mesh: THREE.Mesh, glass = false) => { mesh.castShadow = true; mesh.receiveShadow = !glass; scene.add(mesh); return mesh; };
  const solid = (s: Solid) => {
    switch (s.t) {
      case "box": {
        const [x0, y0, w, d, z0, h] = s.b, glass = s.mat === "clear" || s.mat === "green";
        const geo = new RoundedBoxGeometry(w, h, d, 3, Math.min(glass ? GLASS_BEVEL : BEVEL, w / 4, h / 4, d / 4));
        add(new THREE.Mesh(geo, M[s.mat]), glass).position.set(x0 + w / 2, z0 + h / 2, y0 + d / 2);
        s.inner?.forEach(solid);
        return;
      }
      case "rbox": {
        const geo = new RoundedBoxGeometry(s.w, s.h, s.d, 2, Math.min(BEVEL, s.w / 4, s.h / 4, s.d / 4));
        const mesh = add(new THREE.Mesh(geo, M[s.mat]), s.mat === "green");
        mesh.position.set(s.c[0], s.z0 + s.h / 2, s.c[1]); mesh.rotation.y = -s.rot;
        return;
      }
      case "cyl": {
        const mesh = add(new THREE.Mesh(new THREE.CylinderGeometry(s.r, s.r, s.h, 256, 1), M[s.mat]), s.mat === "green");
        mesh.position.set(s.c[0], s.c[2] + s.h / 2, s.c[1]);
        return;
      }
      case "rod": {
        const a = v3(s.a), b = v3(s.b), len = a.distanceTo(b);
        const mesh = add(new THREE.Mesh(new THREE.CylinderGeometry(s.r, s.r, len, 24), M.w));
        mesh.position.copy(a).add(b).multiplyScalar(0.5);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        return;
      }
      case "arch": {
        const ps: THREE.Vector3[] = [];
        for (let i = 0; i <= 48; i++) {
          const t = i / 48;
          ps.push(v3([s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t, s.a[2] + (s.b[2] - s.a[2]) * t + s.h * 4 * t * (1 - t)]));
        }
        add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ps), 96, s.r, 16), M.w));
        return;
      }
      case "logo": if (logo) add(logoMesh(s, M.logo)); return;
    }
  };
  PIECES.filter((p) => !skip || p.kind !== skip).forEach((p) => p.solids.forEach(solid));
  // the floor: the page's paper, catching the shadows
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
}

/** a shadow-casting light from direction dir (three's axes), its shadow frame round the whole hub */
function shadowLight(intensity: number) {
  const l = new THREE.DirectionalLight(0xffffff, intensity);
  l.castShadow = true; l.shadow.mapSize.set(4096, 4096); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.6;
  const c = l.shadow.camera; c.left = -1100; c.right = 1100; c.top = 1100; c.bottom = -1100; c.near = 10; c.far = 6000;
  return l;
}

export function Plate3D() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [msg, setMsg] = useState("building");
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const q = new URLSearchParams(window.location.search), N = Number(q.get("n") || 128), clay = q.get("clay") === "1";
    // the light's levels, tuned against measured face colours (render-plate.cjs samples them): key, sky, hemisphere, environment, exposure, floor
    const L = { key: 2.2, sky: 0.9, hemi: 0.9, env: 0.35, exp: 1, floor: 0xe4e3df };
    for (const k of Object.keys(L) as (keyof typeof L)[]) { const v = q.get(k); if (v) L[k] = k === "floor" ? parseInt(v, 16) : Number(v); }
    const W = PLATE.w, Hh = PLATE.h;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, alpha: false });
    renderer.setPixelRatio(1); renderer.setSize(W, Hh, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = L.exp;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf2f1ee);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = L.env;
    build(scene, clay, L.floor, q.get("logo") !== "0", q.get("skip"));
    scene.add(new THREE.HemisphereLight(0xffffff, 0xe9e7e2, L.hemi));
    const key = shadowLight(L.key), sky = shadowLight(L.sky);
    scene.add(key, key.target, sky, sky.target);

    // the camera: true isometric, looking down (1, 1, 1); its frame is the plate's, 1.074 tall
    const cam = new THREE.OrthographicCamera(-HUB.cx / K, (W - HUB.cx) / K, HUB.cy / (HUB.k * K), -(Hh - HUB.cy) / (HUB.k * K), 1, 12000);
    cam.position.set(4000, 4000, 4000); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();

    // accumulate: each pass into a float target, added into the sum at 1/N
    const opts = { type: THREE.HalfFloatType, samples: 4 } as const;
    const pass = new THREE.WebGLRenderTarget(W, Hh, opts), sum = new THREE.WebGLRenderTarget(W, Hh, { type: THREE.FloatType });
    const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.PlaneGeometry(2, 2);
    const addMat = new THREE.MeshBasicMaterial({ map: pass.texture, transparent: true, blending: THREE.AdditiveBlending, opacity: 1 / N, toneMapped: false, depthTest: false, depthWrite: false });
    const addScene = new THREE.Scene(); addScene.add(new THREE.Mesh(quad, addMat));
    const outMat = new THREE.MeshBasicMaterial({ map: sum.texture, toneMapped: false, depthTest: false, depthWrite: false });
    const outScene = new THREE.Scene(); outScene.add(new THREE.Mesh(quad, outMat));

    // the key: a large soft source up and to the left-front of the viewer (its light falls on the tops, then the left faces; the right faces fall grey)
    const keyDir = new THREE.Vector3(-0.35, 1.25, 0.9).normalize();
    let rng = 7;
    const rand = () => ((rng = (rng * 16807) % 2147483647) - 1) / 2147483646;
    const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
    let i = 0, stop = false;
    renderer.setRenderTarget(sum); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.setClearColor(0xf2f1ee, 1);
    const step = () => {
      if (stop) return;
      for (let k = 0; k < 2 && i < N; k++, i++) {
        // the key, jittered across its soft source (about 9°)
        const u = halton(i + 1, 2) * Math.PI * 2, r = Math.sqrt(halton(i + 1, 3)) * 0.16;
        const t1 = new THREE.Vector3().crossVectors(keyDir, new THREE.Vector3(0, 1, 0)).normalize(), t2 = new THREE.Vector3().crossVectors(keyDir, t1).normalize();
        const kd = keyDir.clone().addScaledVector(t1, Math.cos(u) * r).addScaledVector(t2, Math.sin(u) * r).normalize();
        key.position.copy(kd).multiplyScalar(3000); key.target.position.set(0, 0, 0);
        // the sky: anywhere in the upper sky, weighted up (cosine)
        const a = rand() * Math.PI * 2, e = Math.sqrt(rand()), sd = new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - e * e), Math.max(0.15, e), Math.sin(a) * Math.sqrt(1 - e * e)).normalize();
        sky.position.copy(sd).multiplyScalar(3000); sky.target.position.set(0, 0, 0);
        // the camera, under a pixel
        cam.setViewOffset(W, Hh, halton(i + 1, 5) - 0.5, halton(i + 1, 7) - 0.5, W, Hh);
        renderer.setRenderTarget(pass); renderer.clear(); renderer.render(scene, cam);
        renderer.setRenderTarget(sum); renderer.autoClear = false; renderer.render(addScene, quadCam); renderer.autoClear = true;
      }
      window.__plateProgress = i / N; setMsg(`${i} / ${N}`);
      if (i < N) { requestAnimationFrame(step); return; }
      renderer.setRenderTarget(null); renderer.render(outScene, quadCam);
      window.__plate = canvas.toDataURL("image/png"); setMsg("done");
    };
    requestAnimationFrame(step);
    return () => { stop = true; renderer.dispose(); pmrem.dispose(); pass.dispose(); sum.dispose(); };
  }, []);
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "#f2f1ee", overflow: "auto" }}>
      <canvas ref={ref} width={PLATE.w} height={PLATE.h} style={{ width: "100%", height: "auto", display: "block" }} />
      <p style={{ position: "fixed", left: 12, bottom: 8, font: "12px monospace", color: "#555" }} data-plate-status={msg}>{msg}</p>
    </div>
  );
}
