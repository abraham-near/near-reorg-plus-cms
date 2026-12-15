// v11 (?water=2; Lawrence: "use advance water techniques and algorithms (research realistic water math) and advanced real time shaders to create a photo
// real cinematic version of the water all in code ... a plate for the mountains and realtime for the water"): the lake's surface, simulated.
// Tessendorf's FFT ocean (Simulating Ocean Water, 2001) on the GPU: a fetch-limited JONSWAP wind-wave spectrum with a capillary tail, cos^2s directional
// spreading and gravity-capillary dispersion, evolved in time and brought to space by an inverse FFT (Stockham radix-2, in fragment shaders). Only the
// surface's slopes are needed (the camera never sees the heights): one complex transform carries both, sx + i*sz. Four cascades (50 m swells down to
// millimetre ripples), each looping seamlessly on its own period. Out: two slope textures and one of squared slopes, all mipmapped, so the hero samples
// the mean slope of a pixel's footprint and the variance lost inside it (LEAN-style): resolved waves stay geometry, unresolved ones become roughness.
const N = 256
const LOG = 8
// cascade lengths (m): ratios ~7.3, not whole, so their tiles never line up
export const OCEAN_L = [50, 6.8, 0.93, 0.127]
const T = [1200, 600, 240, 60]   // each cascade's loop (s): frequencies are quantised to it, so time never runs out and phases stay exact in float32

const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(p*2.-1.,0,1);}`
const HEAD = `#version 300 es
precision highp float;
vec2 cm(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
`
// h(k,t) = h0(k) e^{iwt} + conj(h0(-k)) e^{-iwt}; slopes i kx h, i kz h, packed as sx + i sz (both fields are real)
const SPECTRUM = HEAD + `
uniform sampler2D h0,h1,h2,h3;uniform vec4 L,P,U;   // L: lengths (m); P: loop periods (s); U: fract(t/P) per cascade
layout(location=0) out vec4 oA;layout(location=1) out vec4 oB;
vec2 one(sampler2D hs,float Lc,float Pc,float Uc,ivec2 c){
 vec4 h=texelFetch(hs,c,0);
 vec2 n=vec2(c);n=mix(n,n-256.,step(128.,n));
 vec2 k=6.2831853*n/Lc;float kl=length(k);
 float w=sqrt(9.81*kl+7.28e-5*kl*kl*kl);            // gravity-capillary dispersion (deep water)
 float m=floor(w*Pc/6.2831853+.5);                   // quantised to the cascade's loop
 float ph=6.2831853*fract(m*Uc);
 vec2 e=vec2(cos(ph),sin(ph));
 vec2 hk=cm(h.xy,e)+cm(h.zw,vec2(e.x,-e.y));
 vec2 sx=vec2(-k.x*hk.y,k.x*hk.x),sz=vec2(-k.y*hk.y,k.y*hk.x);
 return sx+vec2(-sz.y,sz.x);
}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);oA=vec4(one(h0,L.x,P.x,U.x,c),one(h1,L.y,P.y,U.y,c));oB=vec4(one(h2,L.z,P.z,U.z,c),one(h3,L.w,P.w,U.w,c));}`
// one Stockham pass of the inverse FFT along x or y, on both textures at once (checked against a direct DFT)
const BUTTERFLY = HEAD + `
uniform sampler2D sa,sb;uniform float sub;uniform int hz;
layout(location=0) out vec4 oA;layout(location=1) out vec4 oB;
void main(){
 ivec2 c=ivec2(gl_FragCoord.xy);float idx=float(hz==1?c.x:c.y),hf=sub*.5;
 int ev=int(floor(idx/sub)*hf+mod(idx,hf));
 ivec2 ce=c,co=c;if(hz==1){ce.x=ev;co.x=ev+128;}else{ce.y=ev;co.y=ev+128;}
 float an=6.2831853*idx/sub;vec2 w=vec2(cos(an),sin(an));
 vec4 a=texelFetch(sa,ce,0),b=texelFetch(sa,co,0);oA=vec4(a.xy+cm(w,b.xy),a.zw+cm(w,b.zw));
 a=texelFetch(sb,ce,0);b=texelFetch(sb,co,0);oB=vec4(a.xy+cm(w,b.xy),a.zw+cm(w,b.zw));
}`
// out: the slopes (two cascades per texture) and the squared slopes (one cascade per channel, x64 to stay clear of half-float's subnormals)
const FINAL = HEAD + `
uniform sampler2D sa,sb;
layout(location=0) out vec4 oA;layout(location=1) out vec4 oB;layout(location=2) out vec4 oV;
void main(){ivec2 c=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(sa,c,0),b=texelFetch(sb,c,0);
 oA=a;oB=b;oV=64.*vec4(dot(a.xy,a.xy),dot(a.zw,a.zw),dot(b.xy,b.xy),dot(b.zw,b.zw));}`

function rng(seed) {
  let s = seed >>> 0
  const u = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  return () => { const a = Math.max(u(), 1e-12), b = u(); return [Math.sqrt(-2 * Math.log(a)) * Math.cos(6.2831853 * b), Math.sqrt(-2 * Math.log(a)) * Math.sin(6.2831853 * b)] }
}

// the initial amplitudes h0(k) for every cascade, scaled so the whole surface's mean-square slope is mss (Cox & Munk: ~0.003 + 0.00512 U for a clean sea;
// a sheltered lake runs far calmer)
export function oceanSpectrum({ mss = 0.0016, kv = 80, peak = 0.9, tail = 0.6, wind = [0.33, -1], spread = 1, gamma = 1, seed = 7 } = {}) {
  const kp = 6.2831853 / peak, tw = Math.atan2(wind[1], wind[0])
  // directional spreading cos^2s(dθ/2), normalised numerically
  let dn = 0; for (let i = 0; i < 720; i++) dn += Math.cos((i / 720 * 6.2831853 - Math.PI) / 2) ** (2 * spread) * (6.2831853 / 720)
  // JONSWAP in wavenumber (deep water: S(w)dw = F(k)dk, ~ k^-3 above the peak, gamma 3.3) with a viscous cutoff
  const F = k => { const sg = k < kp ? 0.07 : 0.09, r = Math.exp(-((Math.sqrt(k / kp) - 1) ** 2) / (2 * sg * sg)); return 0.5 * k ** -3 * (k > kp ? (kp / k) ** tail : 1) * Math.exp(-1.25 * (kp / k) ** 2) * gamma ** r * Math.exp(-((k / kv) ** 2)) }
  const band = i => [i === 0 ? 0 : 6 * 6.2831853 / OCEAN_L[i], i === 3 ? Infinity : 6 * 6.2831853 / OCEAN_L[i + 1]]
  const raw = [], g = rng(seed)
  let total = 0
  const per = []
  for (let c = 0; c < 4; c++) {
    const L = OCEAN_L[c], dk = 6.2831853 / L, [lo, hi] = band(c), amp = new Float32Array(N * N * 2)
    let m = 0
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const kx = (x < N / 2 ? x : x - N) * dk, kz = (y < N / 2 ? y : y - N) * dk, k = Math.hypot(kx, kz)
      const [a, b] = g()
      if (k <= 0 || k < lo || k >= hi) continue
      const d = Math.cos((Math.atan2(kz, kx) - tw) / 2) ** (2 * spread) / dn
      const psi = F(k) * d / k                        // per unit area of k
      const s = Math.sqrt(psi * dk * dk / 2)
      amp[2 * (y * N + x)] = a * s; amp[2 * (y * N + x) + 1] = b * s
      m += k * k * psi * dk * dk
    }
    raw.push(amp); per.push(m); total += m
  }
  const f = Math.sqrt(mss / total)
  const h0 = raw.map(amp => {
    const out = new Float32Array(N * N * 4)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, j = ((N - y) % N) * N + ((N - x) % N)
      out[4 * i] = amp[2 * i] * f; out[4 * i + 1] = amp[2 * i + 1] * f
      out[4 * i + 2] = amp[2 * j] * f; out[4 * i + 3] = -amp[2 * j + 1] * f   // conj(h0(-k))
    }
    return out
  })
  return { h0, mss: per.map(m => m * f * f) }
}

// the simulation, on its own programs and framebuffers. Units 10-13 are its own; the hero's program reads the results on units 7-9.
export function makeOcean(gl, opts = {}) {
  if (!gl.getExtension('EXT_color_buffer_float')) return null
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
  const progs = {}, made = [], fbos = []
  const compile = (src) => {
    const p = gl.createProgram()
    for (const [type, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, src]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, s); gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh))
      gl.attachShader(p, sh); gl.deleteShader(sh)
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
    return p
  }
  progs.s = compile(SPECTRUM); progs.b = compile(BUTTERFLY); progs.f = compile(FINAL)
  const texture = (unit, internal, data, mip) => {
    const t = gl.createTexture(); made.push(t)
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texStorage2D(gl.TEXTURE_2D, mip ? LOG + 1 : 1, internal, N, N)
    if (data) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.FLOAT, data)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mip ? gl.LINEAR : gl.NEAREST)
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, mip ? gl.REPEAT : gl.CLAMP_TO_EDGE)
    if (mip && aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
    return t
  }
  const { h0, mss } = oceanSpectrum(opts)
  const H0 = h0.map(d => texture(10, gl.RGBA32F, d, false))
  const ping = [[texture(10, gl.RGBA32F, null, false), texture(10, gl.RGBA32F, null, false)], [texture(10, gl.RGBA32F, null, false), texture(10, gl.RGBA32F, null, false)]]
  const out = [texture(7, gl.RGBA16F, null, true), texture(8, gl.RGBA16F, null, true), texture(9, gl.RGBA16F, null, true)]   // left bound on 7, 8, 9 for the hero
  const fbo = (list) => {
    const f = gl.createFramebuffer(); fbos.push(f); gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    list.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0))
    gl.drawBuffers(list.map((_, i) => gl.COLOR_ATTACHMENT0 + i))
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('ocean fbo')
    return f
  }
  const F = [fbo(ping[0]), fbo(ping[1])], FO = fbo(out)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  const loc = (p, n) => gl.getUniformLocation(p, n)
  gl.useProgram(progs.s); ['h0', 'h1', 'h2', 'h3'].forEach((n, i) => gl.uniform1i(loc(progs.s, n), 10 + i))
  gl.uniform4fv(loc(progs.s, 'L'), OCEAN_L); gl.uniform4fv(loc(progs.s, 'P'), T)
  for (const p of [progs.b, progs.f]) { gl.useProgram(p); gl.uniform1i(loc(p, 'sa'), 10); gl.uniform1i(loc(p, 'sb'), 11) }
  const bindPair = (pair) => { gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, pair[0]); gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, pair[1]) }
  return {
    mss,
    update(t) {
      gl.viewport(0, 0, N, N)
      gl.useProgram(progs.s)
      H0.forEach((h, i) => { gl.activeTexture(gl.TEXTURE10 + i); gl.bindTexture(gl.TEXTURE_2D, h) })
      gl.uniform4fv(loc(progs.s, 'U'), T.map(p => (t % p) / p))
      gl.bindFramebuffer(gl.FRAMEBUFFER, F[0]); gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.useProgram(progs.b)
      let k = 0
      for (const hz of [1, 0]) for (let sub = 2; sub <= N; sub *= 2) {
        bindPair(ping[k]); gl.uniform1f(loc(progs.b, 'sub'), sub); gl.uniform1i(loc(progs.b, 'hz'), hz)
        gl.bindFramebuffer(gl.FRAMEBUFFER, F[1 - k]); gl.drawArrays(gl.TRIANGLES, 0, 3); k = 1 - k
      }
      gl.useProgram(progs.f); bindPair(ping[k])
      gl.bindFramebuffer(gl.FRAMEBUFFER, FO); gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      out.forEach((t, i) => { gl.activeTexture(gl.TEXTURE7 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D) })
    },
    dispose() { made.forEach(t => gl.deleteTexture(t)); fbos.forEach(f => gl.deleteFramebuffer(f)); Object.values(progs).forEach(p => gl.deleteProgram(p)) },
  }
}
