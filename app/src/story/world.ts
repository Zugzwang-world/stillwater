// One picture for the whole story: the sky, the water, and everything that stands at the water's edge.
// What stands above is drawn twice, once as it is and once into a mirror that the water then bends.
import { blend, rgb, type Art, type RGB } from './paint.ts'
import { clamp } from './time.ts'

const quadVert = `#version 300 es
in vec2 uv; out vec2 v; void main() { v = uv; gl_Position = vec4(uv * 2. - 1., 0., 1.); }`

/** The opening. The page is dark until the ring of one drop has run over the water; then the light climbs from the waterline, in flat steps. */
const dawn = `
uniform vec2 uDawn;            // 1 while the page wakes up, and how high the light has climbed
uniform vec3 uDark;
float lit(vec2 p) {
  float s = (uDawn.y - p.y - 18. * sin(p.x * .0061 + 1.3) - 9. * sin(p.x * .0173)) / 84., e = max(fwidth(s), .0005);
  return .22 * smoothstep(-e, e, s) + .33 * smoothstep(1. - e, 1. + e, s) + .45 * smoothstep(2. - e, 2. + e, s);
}`

const seaFrag = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
${dawn}
uniform vec3 uWake;            // where the drop fell, and how far its ring has run
uniform vec3 uWakeA, uWakeB;   // the colours of that ring
uniform vec4 uView;            // width, height and waterline in css pixels, then pixels per unit
uniform float uT, uWind, uStars, uCam;
uniform vec3 uSky[7], uSea[6], uLine;
uniform vec4 uSun;             // place of the light, width of a band, how flat the bands are
uniform vec4 uRef;             // mirror strength at the line, in the deep, where it ends, crest light
uniform sampler2D uMirror; uniform float uMirrorH;
uniform vec4 uRing[12]; uniform vec4 uRingC[12]; uniform int uRings;
uniform vec4 uDisc;            // the sun or the moon: x, y, radius, strength
uniform vec3 uDiscC;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 band(float k) {
  float i = floor(k), f = k - i, e = max(fwidth(k), .0005) * 1.2;
  return mix(uSky[int(clamp(i, 0., 6.))], uSky[int(clamp(i + 1., 0., 6.))], smoothstep(1. - e, 1., f));
}
vec3 sky(vec2 p) {
  vec2 q = (p - uSun.xy) * vec2(uSun.w, 1.);
  float r = length(q) / uSun.z;
  vec3 c = band(max(0., r + .10 * sin(p.x * .0042 + r * 1.4) + .05 * sin(p.x * .0117 - r * 2.)));
  if (uStars > .01) {
    vec2 g = p / 46., id = floor(g); float h = hash(id);
    vec2 s = fract(g) - vec2(.2 + .6 * hash(id + 3.1), .2 + .6 * hash(id + 7.7));
    float lit = step(.80, h) * smoothstep(150., 420., p.y) * (.55 + .45 * sin(uT * (.5 + h) + h * 40.));
    c = mix(c, vec3(1.), uStars * lit * smoothstep(.034 + .02 * h, .02 * h, abs(s.x) + abs(s.y)));
  }
  float dd = length(p - uDisc.xy);
  c = mix(c, uDiscC, uDisc.w * (1. - smoothstep(uDisc.z - .8, uDisc.z + .8, dd)));
  return c;
}
void main() {
  float U = uView.w;
  vec2 px = vec2(v.x * uView.x, (1. - v.y) * uView.y);
  float x = (px.x - uView.x * .5) / U, y = (uView.z - px.y) / U;
  float wob = (sin(x * .021 + uT * .9) + .6 * sin(x * .047 - uT * 1.3)) * 1.1 * (.25 + .75 * uWind) * smoothstep(0., .1, uWind);
  if (y > wob) { vec3 c = sky(vec2(x, y)); if (uDawn.x > .5) c = mix(uDark, c, lit(vec2(x, y))); o = vec4(c, 1.); return; }

  float d = max(0., wob - y);
  // Gentle waves: small and tight near the line, wide and slow close to the viewer.
  float L = log(d + 24.), wx = x + uCam;
  float X = wx / (d + 160.);
  float w1 = sin(L * 23. - uT * .95 + X * 2.4 + 1.3 * sin(X * 1.9 + uT * .23));
  float w2 = sin(L * 39. + uT * .72 - X * 4.1 + 1.5 * sin(L * 6. + uT * .19));
  float w = w1 * .64 + w2 * .36;
  float amp = (d + 20.) * .030 * mix(.05, 1., uWind);
  vec2 off = vec2(w, w * .42) * amp;
  float ring = 0.; vec3 ringC = vec3(0.);
  float seen = 1., front = 0.; vec3 frontC = uWakeA;
  if (uDawn.x > .5) {
    vec2 q = vec2(x - uWake.x, (d - uWake.y) / .30);
    float r = length(q), back = uWake.z - r, e = max(fwidth(r), .001);
    seen = .5 * smoothstep(-e, e, back) + .5 * smoothstep(120. - e, 120. + e, back);
    off += (q / max(r, 1.)) * sin(back * .046) * smoothstep(-10., 40., back) * smoothstep(520., 90., back) * vec2(30., 11.);
    float tired = 1. - .55 * smoothstep(300., 1500., uWake.z);
    float a = smoothstep(-e, e, back) * (1. - smoothstep(20. - e, 20. + e, back)), b = smoothstep(62. - e, 62. + e, back) * (1. - smoothstep(76. - e, 76. + e, back)), c2 = smoothstep(120. - e, 120. + e, back) * (1. - smoothstep(127. - e, 127. + e, back));
    float foot = uView.y / U - uView.z / U; // where small words stand, the ring is only a breath
    front = max(a, max(b, c2 * .8)) * tired * (1. - .78 * smoothstep(foot - 170., foot - 130., d)); if (b > max(a, c2)) frontC = uWakeB;
  }
  for (int i = 0; i < uRings; i++) {
    vec4 R = uRing[i];
    vec2 q = vec2(x - R.x, (d - R.y) / .30);
    float r = length(q), s = (R.z - r) / max(14., R.z * .23);
    if (s < -.2 || s > 3.4) continue;
    float env = smoothstep(-.2, .15, s) * smoothstep(3.2, 1.2, s) * R.w;
    off += (q / max(r, 1.)) * sin(s * 6.2832) * env * vec2(15., 6.);
    float fw = max(fwidth(r), .001);
    for (int j = 0; j < 3; j++) {
      float rr = R.z * (1. - .235 * float(j)), th = (1.9 - .45 * float(j)) * uRingC[i].a;
      float m = (1. - smoothstep(th, th + 1.1, abs(r - rr) / fw)) * R.w * (1. - .24 * float(j)) * step(1., rr);
      if (m > ring) { ring = m; ringC = uRingC[i].rgb; }
    }
  }
  vec2 m = vec2(x, d) + off; m.y = max(m.y, .5);
  vec4 t = texture(uMirror, vec2(.5 + m.x * U / uView.x, m.y * U / uMirrorH));
  vec3 refl = sky(m) * (1. - t.a) + t.rgb;
  // The water itself: flat bands that get darker with depth, as if cut from paper.
  float k = pow(d / 1000., .82) * 7.4 + .13 * sin(wx * .0052 + uT * .11) + .07 * sin(wx * .013 - uT * .17) + off.y * .004;
  float i = floor(k), f = k - i, e = max(fwidth(k), .0005) * 1.2;
  vec3 sea = mix(uSea[int(clamp(i, 0., 5.))], uSea[int(clamp(i + 1., 0., 5.))], smoothstep(1. - e, 1., f));
  float mirror = mix(uRef.x, uRef.y, smoothstep(0., uRef.z, d));
  vec3 c = mix(sea, refl, mirror);
  float crest = smoothstep(.80, .80 + fwidth(w) * 1.2 + .002, w) * smoothstep(4., 40., d) * uWind;
  c = mix(c, uLine, crest * uRef.w * (1. - smoothstep(200., 900., d) * .6));
  c = mix(uDark, c, seen); c = mix(c, frontC, front);
  c = mix(c, ringC, ring);
  c = mix(c, uLine, (1. - smoothstep(1.3, 2.4, d * U)) * .85 * mix(.3, 1., seen));
  o = vec4(c, 1.);
}`

const pieceVert = `#version 300 es
in vec2 uv; out vec2 v; out vec2 px;
uniform vec3 uA, uB; uniform vec4 uSize; uniform vec3 uBend; uniform vec4 uView; uniform vec2 uMirror;
void main() {
  vec2 p = (uv - uSize.zw) * uSize.xy;
  float k = uBend.z > 1.5 ? uv.y : uBend.z > .5 ? 1. - uv.y : 1. - uv.x;
  float s = sin(k * 3.4 - uBend.y) * k * k * uBend.x;
  if (uBend.z > .5) p.x += s; else p.y += s;
  px = vec2(dot(uA, vec3(p, 1.)), dot(uB, vec3(p, 1.)));
  v = vec2(uv.x, 1. - uv.y);
  vec2 c = uMirror.x > .5 ? vec2(px.x / uView.x * 2. - 1., (uView.z - px.y) / uMirror.y * 2. - 1.) : vec2(px.x / uView.x * 2. - 1., 1. - px.y / uView.y * 2.);
  gl_Position = vec4(c, 0., 1.);
}`
const pieceFrag = `#version 300 es
precision highp float;
in vec2 v; in vec2 px; out vec4 o;
uniform vec4 uView;
${dawn}
uniform sampler2D uTex; uniform float uAlpha; uniform vec4 uTint; uniform vec4 uCut; uniform vec3 uWet;
void main() {
  if (uCut.y > .5 && uCut.y < 1.5 && px.y > uCut.x) discard;
  if (uCut.y > 1.5 && px.y < uCut.x) discard;
  if (v.y < uCut.z || v.y > uCut.w) discard;
  vec2 q = v;
  if (uWet.x > 0.) q.x += sin(px.y * .045 + uWet.y) * uWet.x;
  vec4 c = texture(uTex, q);
  c.rgb = mix(c.rgb, uTint.rgb * c.a, uTint.a);
  if (uDawn.x > .5) c.rgb = mix(uDark * c.a, c.rgb, lit(vec2(px.x - uView.x * .5, uView.z - px.y) / uView.w));
  o = c * uAlpha;
}`

/** A drawing on the graphics card. It is drawn again, sharper, when the screen grows. */
export class Tex {
  id: WebGLTexture | null = null
  constructor(readonly art: Art, readonly zoom = 1, readonly paint?: (c: CanvasRenderingContext2D, w: number, h: number) => void) {}
}
const none: [number, number, number, number] = [0, 0, 0, 0]
/** One thing in the world. `y` counts up from the waterline, in thousandths of the screen's height. */
export class Piece {
  x = 0; y = 0; r = 0; sx = 1; sy = 1; a = 1; z = 0
  tex: Tex | null = null
  w = 0; h = 0
  ax = 0.5; ay = 0 // the point it stands on and turns around, as a part of its own size
  par = 1 // 1 moves with the camera, 0 stays where it is on the screen
  seen: 'both' | 'above' | 'mirror' = 'both'
  under = false // lives in the water
  cut: 0 | 1 | 2 = 0 // 1 shows only the part above the water, 2 only the part below it
  top = 0; bottom = 1 // hides everything over this part of its height, and under this one
  tint: [number, number, number, number] = none
  bend = 0; beat = 0; bendKind: 0 | 1 | 2 = 0 // 0 swims, 1 hangs from its top, 2 stands on its foot
  kids: Piece[] = []
  bright = false // can be seen before the light comes
  owner = ''
  constructor(p: Partial<Piece> = {}) {
    Object.assign(this, p)
    if (this.tex) { this.w ||= this.tex.art.w; this.h ||= this.tex.art.h }
  }
  add(...kids: Piece[]) { this.kids.push(...kids); return this }
  put(p: Partial<Piece>) { Object.assign(this, p); return this }
}

export interface Ring { x: number; d: number; age: number; life: number; size: number; color: RGB; weight: number; par: number }
export interface Light { sky: RGB[]; sea: RGB[]; line: RGB; sun: number[]; ref: number[]; stars: number; disc: number[]; discC: RGB }
type M = [number, number, number, number, number, number]
const times = (a: M, b: M): M => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]

const build = (gl: WebGL2RenderingContext, vert: string, frag: string) => {
  const p = gl.createProgram()!
  for (const [kind, code] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const s = gl.createShader(kind)!
    gl.shaderSource(s, code); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader')
    gl.attachShader(p, s)
  }
  gl.bindAttribLocation(p, 0, 'uv'); gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link')
  const at: Record<string, WebGLUniformLocation | null> = {}
  return { p, u: (n: string) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) }
}

export class World {
  /** The black of the opening. The page has the same one in story.css. */
  static readonly dark: RGB = blend(rgb('bottom'), [0, 0, 0], 0.5)
  gl: WebGL2RenderingContext
  W = 1; H = 1; U = 1; dpr = 1; sharp = 2
  cam = { x: 0, line: 0.52, zoom: 1 }
  time = 0
  wind = 1
  light!: Light
  pieces: Piece[] = []
  rings: Ring[] = []
  /** The opening: where the drop fell, how far its ring has run, how high the light has climbed. Nothing once everything is lit. */
  dawn: { x: number; d: number; run: number; rise: number } | null = null
  /** Where a hand or a pointer is over the water, for whoever lives in it. */
  finger = { x: 0, d: 0, at: -99 }
  private busy = 0
  /** True when no drawing is on its way to the graphics card. */
  get ready() { return !this.busy }
  private sea; private piece; private strip: WebGLBuffer; private quad: WebGLBuffer
  private mirror: WebGLFramebuffer; private mirrorTex: WebGLTexture
  private mw = 1; private mh = 1; private all = new Set<Tex>(); private made = 0
  onReady?: () => void

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' })
    if (!gl) throw new Error('no webgl2')
    this.gl = gl
    this.sea = build(gl, quadVert, seaFrag); this.piece = build(gl, pieceVert, pieceFrag)
    this.quad = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.quad)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)
    const n = 14, strip: number[] = [0, 0, 1, 0, 0, 1, 1, 1] // one plain sheet, then a small net, so that a fish can bend
    for (let j = 0; j < n; j++) { for (let i = 0; i <= n; i++) strip.push(i / n, j / n, i / n, (j + 1) / n); strip.push(1, (j + 1) / n, 0, (j + 1) / n) }
    this.strip = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.strip)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW); this.stripN = strip.length / 2
    this.mirror = gl.createFramebuffer()!; this.mirrorTex = gl.createTexture()!
    gl.enableVertexAttribArray(0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  }
  private stripN = 0

  size(w: number, h: number) {
    const dpr = Math.min(devicePixelRatio || 1, this.sharp, Math.max(1, Math.sqrt(9e6 / (w * h)))) // a very large screen gets no more than nine million points
    if (w === this.W && h === this.H && dpr === this.dpr) return
    this.W = w; this.H = h; this.dpr = dpr; this.U = h / 1000
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr)
    const gl = this.gl
    this.mw = Math.round(w * dpr * 0.75); this.mh = Math.round(h * dpr * 0.75)
    gl.bindTexture(gl.TEXTURE_2D, this.mirrorTex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.mw, this.mh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mirror)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.mirrorTex, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    const want = this.U * dpr
    if (!this.made || want > this.made * 1.12 || want < this.made * 0.55) { this.made = want; for (const t of this.all) void this.raster(t) }
  }

  tex(a: Art, zoom = 1) { const t = new Tex(a, zoom); this.all.add(t); if (this.made) void this.raster(t); return t }
  /** A drawing made with a pen of the browser, for words in the fonts of the page. */
  pen(w: number, h: number, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void, zoom = 1) {
    const t = new Tex({ svg: '', w, h, box: '' }, zoom, paint); this.all.add(t); if (this.made) void this.raster(t); return t
  }
  forget(t: Tex) { this.all.delete(t); if (t.id) this.gl.deleteTexture(t.id); t.id = null }

  private async raster(t: Tex) { this.busy++; try { await this.redraw(t) } finally { this.busy-- } }
  private async redraw(t: Tex) {
    const k = this.made * t.zoom, most = Math.min(4096, this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE))
    const s = Math.min(k, most / t.art.w, most / t.art.h)
    const w = Math.max(2, Math.ceil(t.art.w * s)), h = Math.max(2, Math.ceil(t.art.h * s))
    let from: TexImageSource
    if (t.paint) {
      const c = document.createElement('canvas'); c.width = w; c.height = h
      const x = c.getContext('2d')!; x.scale(w / t.art.w, h / t.art.h); t.paint(x, t.art.w, t.art.h); from = c
    } else {
      const img = new Image()
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${t.art.box}" preserveAspectRatio="none">${t.art.svg}</svg>`)
      try { await img.decode() } catch { console.warn('drawing did not load', t.art.svg.slice(0, 80)); return }
      from = img
    }
    if (!this.all.has(t) || this.gone) return
    const gl = this.gl
    if (t.id) gl.deleteTexture(t.id)
    t.id = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t.id)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    this.onReady?.()
  }
  private gone = false
  end() { this.gone = true; for (const t of this.all) if (t.id) this.gl.deleteTexture(t.id); this.all.clear(); this.gl.getExtension('WEBGL_lose_context')?.loseContext() }

  /** While a shot is being built, its pieces carry its name. Only the shots on stage are drawn. */
  owner = ''; stage = new Set<string>()
  add(...p: Piece[]) { for (const x of p) x.owner = this.owner; this.pieces.push(...p); this.pieces.sort((a, b) => a.z - b.z); return p[0] }

  /** Something touched the water at `x`, `d` units below the line. */
  ring(x: number, d: number, size = 170, color: RGB = rgb('on-water'), weight = 1, life = 3.2, par = 1) {
    this.rings.push({ x, d, age: 0, life, size, color, weight, par })
    if (this.rings.length > 12) this.rings.shift()
  }
  /** Half the width of the screen, in units. */
  get half() { return this.W / 2 / this.U }

  private root(par: number): M {
    const { cam, U, W, H } = this
    const z = par === 0 ? 1 : cam.zoom
    return [z * U, 0, 0, -z * U, W / 2 - cam.x * par * z * U, cam.line * H]
  }
  private draw(p: Piece, m: M, a: number, mirror: boolean, under: boolean, cut: 0 | 1 | 2) {
    if (p.a * a < 0.004) return
    if (mirror ? p.seen === 'above' || p.under : p.seen === 'mirror') return
    const c = Math.cos(p.r), s = Math.sin(p.r)
    const mm = times(m, [c * p.sx, s * p.sx, -s * p.sy, c * p.sy, p.x, p.y])
    const alpha = a * p.a, wet = under || p.under, cc = p.cut || cut
    if (p.tex?.id) {
      const gl = this.gl, u = this.piece.u
      const rad = Math.hypot(p.w * mm[0], p.w * mm[1]) + Math.hypot(p.h * mm[2], p.h * mm[3]) + Math.abs(p.bend)
      if (mm[4] + rad > 0 && mm[4] - rad < this.W) {
        gl.uniform3f(u('uA'), mm[0], mm[2], mm[4]); gl.uniform3f(u('uB'), mm[1], mm[3], mm[5])
        gl.uniform4f(u('uSize'), p.w, p.h, p.ax, p.ay); gl.uniform3f(u('uBend'), p.bend, p.beat, p.bendKind)
        gl.uniform1f(u('uAlpha'), alpha); gl.uniform4f(u('uTint'), ...p.tint)
        gl.uniform4f(u('uCut'), this.cam.line * this.H, mirror ? 1 : cc, p.top, p.bottom)
        gl.uniform3f(u('uWet'), wet ? 0.006 : 0, this.time * 1.6, 0)
        if (this.dawn) gl.uniform2f(u('uDawn'), mirror || p.bright ? 0 : 1, this.dawn.rise)
        gl.bindTexture(gl.TEXTURE_2D, p.tex.id)
        gl.drawArrays(gl.TRIANGLE_STRIP, p.bend ? 4 : 0, p.bend ? this.stripN - 4 : 4)
      }
    }
    for (const k of p.kids) this.draw(k, mm, alpha, mirror, wet, cc)
  }
  private pass(mirror: boolean, mirrorH: number) {
    const gl = this.gl, u = this.piece.u
    gl.useProgram(this.piece.p); gl.bindBuffer(gl.ARRAY_BUFFER, this.strip); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.uniform4f(u('uView'), this.W, this.H, this.cam.line * this.H, this.U)
    gl.uniform2f(u('uDawn'), 0, 0); gl.uniform3f(u('uDark'), ...World.dark)
    gl.uniform2f(u('uMirror'), mirror ? 1 : 0, mirrorH); gl.uniform1i(u('uTex'), 0); gl.activeTexture(gl.TEXTURE0)
    for (const p of this.pieces) if (!p.owner || this.stage.has(p.owner)) this.draw(p, this.root(p.par), 1, mirror, false, 0)
  }

  render(dt: number) {
    const { gl, W, H, U, cam } = this
    if (this.gone || !this.light) return
    this.time += dt
    for (const r of this.rings) r.age += dt
    this.rings = this.rings.filter((r) => r.age < r.life)
    const mirrorH = Math.max(40, (1 - cam.line) * H * 1.04)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mirror); gl.viewport(0, 0, this.mw, this.mh)
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
    if (cam.line < 1) this.pass(true, mirrorH)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    const { sea: { p, u }, light: l } = this
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.uniform4f(u('uView'), W, H, cam.line * H, U); gl.uniform1f(u('uT'), this.time); gl.uniform1f(u('uWind'), this.wind); gl.uniform1f(u('uCam'), cam.x)
    gl.uniform3fv(u('uSky'), l.sky.flat()); gl.uniform3fv(u('uSea'), l.sea.flat()); gl.uniform3f(u('uLine'), ...l.line)
    gl.uniform4f(u('uSun'), l.sun[0], l.sun[1], l.sun[2], l.sun[3]); gl.uniform4f(u('uRef'), l.ref[0], l.ref[1], l.ref[2], l.ref[3])
    gl.uniform1f(u('uStars'), l.stars); gl.uniform4f(u('uDisc'), l.disc[0], l.disc[1], l.disc[2], l.disc[3]); gl.uniform3f(u('uDiscC'), ...l.discC)
    gl.uniform1f(u('uMirrorH'), mirrorH); gl.uniform1i(u('uMirror'), 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.mirrorTex)
    const { dawn } = this; gl.uniform2f(u('uDawn'), dawn ? 1 : 0, dawn?.rise ?? 0); gl.uniform3f(u('uDark'), ...World.dark)
    if (dawn) { gl.uniform3f(u('uWake'), dawn.x - cam.x, dawn.d, dawn.run); gl.uniform3f(u('uWakeA'), ...rgb('on-water')); gl.uniform3f(u('uWakeB'), ...rgb('agent')) }
    const a: number[] = [], b: number[] = []
    for (const r of this.rings) {
      const q = r.age / r.life
      a.push((r.x - cam.x * r.par) * cam.zoom, r.d * cam.zoom, r.size * cam.zoom * (1 - Math.exp(-r.age * 1.5)) * 1.02, clamp(r.age * 8) * (1 - q) ** 1.3)
      b.push(...r.color, r.weight)
    }
    gl.uniform1i(u('uRings'), this.rings.length)
    if (a.length) { gl.uniform4fv(u('uRing'), a); gl.uniform4fv(u('uRingC'), b) }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    this.pass(false, 0)
  }
}
