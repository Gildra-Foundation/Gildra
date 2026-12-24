import type { Box } from "./camera";
import { BLUR_FRAGMENT, BLUR_VERTEX, FRAGMENT, MAIN_UNIFORMS, VERTEX } from "./shaders";

export type DrawParams = {
  rect: Box;
  uv: Box;
  alpha: number;
  frame: Box;
  /** Soft edge (device px): the ramp's end, or [transparent inset, end of the ramp]; none unless set. */
  feather?: number | [number, number];
  /** A round window (centre, radius; device px) the picture shows through. */
  portal?: [number, number, number] | null;
  light?: number;
  cloud?: number;
  water?: number;
  desat?: number;
  /** The art's own rect on screen (device px), for its corners. */
  art?: Box;
  /** Fade the art's corners over this share of its smaller side (0 = keep). */
  corner?: number;
  /** Boxes (device px) where the picture gives way (painted words, decor). Up to `MapRenderer.holes` (24, or 8 on small GPUs). */
  holes?: Box[];
  /** Darken toward the screen's edges (the layer composite). */
  vignette?: number;
  /** Colour of the bare sheet to key out and how strongly (0 = off). */
  paper?: [number, number, number, number] | null;
  /** The own-area mask and the art's rect it spans (device px). */
  mask?: { texture: WebGLTexture; rect: Box; strength?: number; /** Only to keep the water shimmer off land. */ land?: boolean } | null;
  /** A light effect instead of a picture: 1 = a capital's pulse, 2 = a portal's swirl; rgb + phase. */
  fx?: { kind: 1 | 2; color: [number, number, number, number] } | null;
  /** The rect of the map in view (device px) this picture gives way to, with that map's soft edge [inset, ramp end] and a strength. */
  exclude?: { rect: Box; edge: [number, number]; strength: number } | null;
  /** Unsharp strength (0 = off; negative: a softening toward the 4-neighbour mean) and the texture's texel size in uv. */
  sharp?: number;
  texel?: [number, number];
  /** Colour grade: rgb × mul + add (straight colour, 0..1). */
  grade?: { mul: [number, number, number]; add: [number, number, number] } | null;
  /** The holes are where this picture comes in first (at this opacity), instead of where it gives way. */
  holeFill?: number;
};

type Target = { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number };
type Layer = { scale: number; a: Target; b: Target };

export class MapRenderer {
  readonly gl: WebGLRenderingContext;
  private program!: WebGLProgram;
  blank!: WebGLTexture;
  /** How many holes (painted words to give way at) one draw takes. */
  holes = 8;
  /** One texel of the calm parchment the maps lie on: what shows where a backdrop has not loaded yet. */
  paper!: WebGLTexture;
  private blur!: WebGLProgram;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private ub: Record<string, WebGLUniformLocation | null> = {};
  private layers = new Map<number, Layer>();
  /** Size of the canvas (device px). */
  width = 1;
  height = 1;
  private scissor: Box | null = null;
  private maskBound = false;
  /** The layer being drawn into (null: the screen). */
  private into: Layer | null = null;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("webgl");
    this.gl = gl;
    this.init();
  }

  /** Programs, buffers and state; again after a lost context comes back. */
  init() {
    const gl = this.gl;
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type) as WebGLShader;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
      return shader;
    };
    const link = (vs: string, fs: string) => {
      const program = gl.createProgram() as WebGLProgram;
      gl.attachShader(program, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(program, 0, "a_corner");
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program) ?? "link");
      return program;
    };
    // Painted words a picture can give way at: 24 where the GPU has the uniforms for it (all but the smallest), else 8.
    this.holes = (gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) as number) >= 96 ? 24 : 8;
    this.holeData = new Float32Array(this.holes * 4);
    this.program = link(VERTEX, `#define HOLES ${this.holes}\n${FRAGMENT}`);
    // A 1×1 texture for draws that sample nothing (light effects).
    this.blank = this.texel(0, 0, 0, 0);
    this.paper = this.texel(74, 66, 52, 255);
    this.blur = link(BLUR_VERTEX, BLUR_FRAGMENT);
    this.u = {};
    this.ub = {};
    for (const name of MAIN_UNIFORMS) this.u[name] = gl.getUniformLocation(this.program, name);
    for (const name of ["u_tex", "u_dir", "u_bounds"]) this.ub[name] = gl.getUniformLocation(this.blur, name);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(this.blur);
    gl.uniform1i(this.ub.u_tex, 0);
    gl.useProgram(this.program);
    gl.uniform1i(this.u.u_tex, 0);
    gl.uniform1i(this.u.u_mask, 1);
    gl.uniform1f(this.u.u_desat, 0);
    gl.uniform1f(this.u.u_maskOn, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0);
    this.layers = new Map();
    this.snap = null;
    this.into = null;
    this.maskBound = false;
    this.inkSet = -1;
    this.fxOn = false;
    this.exclOn = false;
    this.under = false;
    gl.uniform3f(this.u.u_exclEdge, 0, 0, 0);
    gl.uniform1f(this.u.u_fx, 0);
    gl.uniform1f(this.u.u_land, 0);
    gl.uniform1f(this.u.u_sharp, 0);
    gl.uniform1f(this.u.u_holeFill, 0);
    gl.uniform3f(this.u.u_gradeMul, 1, 1, 1);
    gl.uniform3f(this.u.u_gradeAdd, 0, 0, 0);
    this.sharpOn = false;
    this.gradeOn = false;
    this.holeFill = 0;
    this.solids = new Map();
  }

  begin(width: number, height: number, time: number, cloudMap: [number, number, number], waterMap: [number, number, number]) {
    const gl = this.gl;
    if (width !== this.width || height !== this.height) this.dropLayers();
    this.width = width;
    this.height = height;
    this.into = null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.disable(gl.SCISSOR_TEST);
    this.scissor = null;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniform2f(this.u.u_view, width, height);
    gl.uniform2f(this.u.u_screen, width, height);
    gl.uniform1f(this.u.u_time, time);
    gl.uniform3f(this.u.u_cloudMap, ...cloudMap);
    gl.uniform3f(this.u.u_waterMap, ...waterMap);
    this.setUnder(false);
  }

  /** Limit drawing on the screen to a box (device px, top-left origin); null: everywhere. */
  clip(box: Box | null, height: number) {
    this.scissor = box;
    if (!this.into) this.applyScissor(height);
  }

  private applyScissor(height: number) {
    const gl = this.gl;
    const box = this.scissor;
    if (!box) { gl.disable(gl.SCISSOR_TEST); return; }
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(Math.round(box[0]), Math.round(height - box[3]), Math.max(0, Math.round(box[2] - box[0])), Math.max(0, Math.round(box[3] - box[1])));
  }

  draw(texture: WebGLTexture, p: DrawParams) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform4f(this.u.u_rect, ...p.rect);
    gl.uniform4f(this.u.u_uv, ...p.uv);
    gl.uniform1f(this.u.u_alpha, p.alpha);
    gl.uniform4f(this.u.u_frame, ...p.frame);
    if (typeof p.feather === "object") gl.uniform2f(this.u.u_feather, p.feather[0], p.feather[1]);
    else gl.uniform2f(this.u.u_feather, 0, p.feather ?? 0);
    if (p.portal) gl.uniform3f(this.u.u_portal, ...p.portal);
    else gl.uniform3f(this.u.u_portal, 0, 0, 0);
    gl.uniform1f(this.u.u_light, p.light ?? 0);
    gl.uniform1f(this.u.u_cloud, p.cloud ?? 0);
    gl.uniform1f(this.u.u_water, p.water ?? 0);
    gl.uniform1f(this.u.u_desat, p.desat ?? 0);
    if (p.paper) gl.uniform4f(this.u.u_paper, ...p.paper);
    else gl.uniform4f(this.u.u_paper, 0, 0, 0, 0);
    gl.uniform4f(this.u.u_art, ...(p.art ?? p.rect));
    gl.uniform1f(this.u.u_corner, p.corner ?? 0);
    gl.uniform1f(this.u.u_vignette, p.vignette ?? 0);
    const holes = p.holes, count = holes ? Math.min(this.holes, holes.length) : 0;
    gl.uniform1f(this.u.u_holeCount, count);
    if (holes && count) {
      this.holeData.fill(0);
      for (let i = 0; i < count; i++) this.holeData.set(holes[i], i * 4);
      gl.uniform4fv(this.u.u_holes, this.holeData);
    }
    if (p.mask) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, p.mask.texture);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1f(this.u.u_maskOn, p.mask.land ? 0 : p.mask.strength ?? 1);
      gl.uniform1f(this.u.u_land, p.mask.land ? 1 : 0);
      gl.uniform4f(this.u.u_maskRect, ...p.mask.rect);
      this.maskBound = true;
    } else if (this.maskBound) {
      gl.uniform1f(this.u.u_maskOn, 0);
      gl.uniform1f(this.u.u_land, 0);
      this.maskBound = false;
    }
    if (p.exclude && p.exclude.strength > 0) {
      gl.uniform4f(this.u.u_excl, ...p.exclude.rect);
      gl.uniform3f(this.u.u_exclEdge, p.exclude.edge[0], p.exclude.edge[1], p.exclude.strength);
      this.exclOn = true;
    } else if (this.exclOn) { gl.uniform3f(this.u.u_exclEdge, 0, 0, 0); this.exclOn = false; }
    if (p.sharp && Math.abs(p.sharp) > 0.01 && p.texel) { gl.uniform1f(this.u.u_sharp, p.sharp); gl.uniform2f(this.u.u_texel, ...p.texel); this.sharpOn = true; }
    else if (this.sharpOn) { gl.uniform1f(this.u.u_sharp, 0); this.sharpOn = false; }
    if (p.grade) { gl.uniform3f(this.u.u_gradeMul, ...p.grade.mul); gl.uniform3f(this.u.u_gradeAdd, ...p.grade.add); this.gradeOn = true; }
    else if (this.gradeOn) { gl.uniform3f(this.u.u_gradeMul, 1, 1, 1); gl.uniform3f(this.u.u_gradeAdd, 0, 0, 0); this.gradeOn = false; }
    const fill = count ? p.holeFill ?? 0 : 0;
    if (fill !== this.holeFill) { gl.uniform1f(this.u.u_holeFill, fill); this.holeFill = fill; }
    if (p.fx) { gl.uniform1f(this.u.u_fx, p.fx.kind); gl.uniform4f(this.u.u_fxColor, ...p.fx.color); this.fxOn = true; }
    else if (this.fxOn) { gl.uniform1f(this.u.u_fx, 0); this.fxOn = false; }
    // The era's ink acts on the screen: inside an offscreen layer it waits for the layer's own draw.
    const ink = this.into ? 0 : this.ink;
    if (ink !== this.inkSet) { gl.uniform3f(this.u.u_ink, Math.max(0, ink), 0, ink > 0 ? 1 : 0); this.inkSet = ink; }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** The era switch's spread (0..1) for the draws that follow; 0 = off. */
  setInk(progress: number) { this.ink = progress > 0 && progress < 1 ? progress : 0; }
  private ink = 0;
  private inkSet = -1;
  private fxOn = false;
  private exclOn = false;
  private sharpOn = false;
  private gradeOn = false;
  private holeFill = 0;
  /** The holes of one draw as the shader takes them (one array for all draws). */
  private holeData = new Float32Array(0);
  private solids = new Map<string, WebGLTexture>();

  /** A 1×1 texture of a colour ("#rrggbb"): flat fills such as a terrain's sea. */
  solid(hex: string): WebGLTexture | null {
    const known = this.solids.get(hex);
    if (known) return known;
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
    if (!m) return null;
    const tex = this.texel(parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16), 255);
    this.solids.set(hex, tex);
    return tex;
  }

  /** A 1×1 texture. */
  private texel(...rgba: Box): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rgba));
    return tex;
  }

  /** The texture bound now: smooth, no repeat. */
  private linear() {
    const gl = this.gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /**
   * Start an out-of-focus layer: what is drawn next goes into an offscreen
   * target `scale` times smaller than the screen (a power of two, 2…16).
   */
  beginLayer(scale: number) {
    const gl = this.gl;
    const layer = this.layer(scale);
    this.into = layer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.a.fb);
    gl.viewport(0, 0, layer.a.w, layer.a.h);
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // Device pixels map onto the target `scale` times smaller (the screen's top at the target's top rows).
    gl.uniform2f(this.u.u_view, layer.a.w * scale, layer.a.h * scale);
  }

  /**
   * Draws that follow go under what the target already holds (only where it is still empty): maps beside each
   * other in one layer never lie over each other, whatever their masks say.
   */
  setUnder(on: boolean) {
    if (on === this.under) return;
    this.under = on;
    const gl = this.gl;
    if (on) gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
    else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  under = false;

  /** Blur the layer (`radius` in its own pixels; 0 = none) and lay it over the screen, dimmed, greyed and vignetted a little. */
  endLayer(radius: number, dim: number, desat: number, vignette = 0) {
    const gl = this.gl;
    const layer = this.into;
    if (!layer) return;
    this.into = null;
    this.setUnder(false);
    // The targets are a little larger than the drawn part (whole pixels): never read past it.
    const W = this.width, H = this.height;
    const u1 = W / layer.scale / layer.a.w, v1 = H / layer.scale / layer.a.h;
    if (radius > 0) {
      gl.useProgram(this.blur);
      gl.disable(gl.BLEND);
      gl.uniform4f(this.ub.u_bounds, 0.5 / layer.a.w, 1 - v1 + 0.5 / layer.a.h, u1 - 0.5 / layer.a.w, 1 - 0.5 / layer.a.h);
      const step = Math.max(0.5, radius / 2);
      gl.bindFramebuffer(gl.FRAMEBUFFER, layer.b.fb);
      gl.bindTexture(gl.TEXTURE_2D, layer.a.tex);
      gl.uniform2f(this.ub.u_dir, step / layer.a.w, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, layer.a.fb);
      gl.bindTexture(gl.TEXTURE_2D, layer.b.tex);
      gl.uniform2f(this.ub.u_dir, 0, step / layer.a.h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND);
    }
    gl.useProgram(this.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.uniform2f(this.u.u_view, W, H);
    this.applyScissor(H);
    // The screen's top sits at the target's top rows (GL rows count from the bottom).
    this.draw(layer.a.tex, {
      rect: [0, 0, W, H], uv: [0, 1, u1, 1 - v1], alpha: 1, frame: [0, 0, W, H], light: -dim, desat, vignette,
    });
  }

  get inLayer() { return this.into !== null; }

  /**
   * Keeps what the screen shows now (the frame just drawn) as a picture: when the map in view changes, the
   * old frame fades out over the new one instead of the new composition popping in.
   */
  snapshot() {
    const gl = this.gl;
    const W = this.width, H = this.height;
    if (!this.snap || this.snap.w !== W || this.snap.h !== H) {
      if (this.snap) gl.deleteTexture(this.snap.tex);
      const tex = gl.createTexture() as WebGLTexture;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      this.linear();
      this.snap = { tex, w: W, h: H };
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, this.snap.tex);
    gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, W, H, 0);
  }

  /** Lays the kept frame over the screen at `rect` (device px, where the old view lies now), fading to `alpha`. */
  drawSnapshot(rect: Box, alpha: number, edge: number) {
    if (!this.snap || alpha <= 0.003) return;
    this.setUnder(false);
    // GL rows count from the bottom: the frame's top is the texture's last row.
    this.draw(this.snap.tex, { rect, uv: [0, 1, 1, 0], alpha, frame: rect, feather: edge });
  }

  dropSnapshot() {
    if (this.snap) this.gl.deleteTexture(this.snap.tex);
    this.snap = null;
  }
  private snap: { tex: WebGLTexture; w: number; h: number } | null = null;

  private layer(scale: number): Layer {
    const found = this.layers.get(scale);
    if (found) return found;
    const w = Math.max(1, Math.ceil(this.width / scale) + 1), h = Math.max(1, Math.ceil(this.height / scale) + 1);
    const layer = { scale, a: this.target(w, h), b: this.target(w, h) };
    this.layers.set(scale, layer);
    return layer;
  }

  private target(w: number, h: number): Target {
    const gl = this.gl;
    const tex = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.linear();
    const fb = gl.createFramebuffer() as WebGLFramebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fb, tex, w, h };
  }

  private dropLayers() {
    const gl = this.gl;
    for (const layer of this.layers.values()) for (const t of [layer.a, layer.b]) { gl.deleteFramebuffer(t.fb); gl.deleteTexture(t.tex); }
    this.layers.clear();
  }

  /** Offscreen targets in bytes (for the memory probe). */
  get layerBytes() {
    let total = 0;
    for (const layer of this.layers.values()) total += layer.a.w * layer.a.h * 8;
    return total + (this.snap ? this.snap.w * this.snap.h * 4 : 0);
  }

  dispose() {
    this.dropLayers();
    this.dropSnapshot();
    for (const tex of this.solids.values()) this.gl.deleteTexture(tex);
    this.solids.clear();
  }
}
