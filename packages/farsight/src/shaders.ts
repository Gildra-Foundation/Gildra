/**
 * The world map's WebGL programs. The main one draws a textured quad with the
 * living-world effects folded into the fragment shader: the map's own-area
 * mask (or a feathered edge) blending it into the maps around it, a round
 * portal mask for worlds opening from a chart of worlds, drifting cloud shadows,
 * a shimmer on water-coloured pixels, light/dim and desaturation. The blur
 * program softens a low-resolution layer (depth of field for maps shown far
 * above their native size): layers are drawn into an offscreen target, blurred
 * in two passes and laid back over the screen.
 */
export const VERTEX = `
attribute vec2 a_corner;
uniform vec2 u_view;
uniform vec4 u_rect;
uniform vec4 u_uv;
varying vec2 v_uv;
varying vec2 v_p;
void main() {
  vec2 p = mix(u_rect.xy, u_rect.zw, a_corner);
  v_uv = mix(u_uv.xy, u_uv.zw, a_corner);
  v_p = p;
  vec2 clip = p / u_view * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

export const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D u_tex;
uniform sampler2D u_mask;
uniform float u_maskOn;
uniform vec4 u_maskRect;
uniform float u_alpha;
uniform vec4 u_frame;
uniform vec2 u_feather;
uniform vec3 u_portal;
uniform float u_time;
uniform float u_cloud;
uniform vec3 u_cloudMap;
uniform float u_water;
uniform vec3 u_waterMap;
uniform float u_light;
uniform float u_desat;
uniform vec4 u_paper;
uniform vec4 u_art;
uniform float u_corner;
uniform vec4 u_holes[HOLES];
uniform float u_holeCount;
uniform vec2 u_screen;
uniform float u_vignette;
uniform float u_land;
uniform vec3 u_ink;
uniform float u_fx;
uniform vec4 u_fxColor;
uniform vec4 u_excl;
uniform vec3 u_exclEdge;
uniform float u_sharp;
uniform vec2 u_texel;
uniform vec3 u_gradeMul;
uniform vec3 u_gradeAdd;
uniform float u_holeFill;
varying vec2 v_uv;
varying vec2 v_p;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// Light effects drawn on a quad of their own (no texture): a capital's slow warm pulse, a portal's swirl.
vec4 effect() {
  vec2 q = v_uv * 2.0 - 1.0;
  float r = length(q);
  if (u_fx < 1.5) {
    float pulse = 0.72 + 0.28 * sin(u_time * 1.6 + u_fxColor.a * 6.283);
    float glow = exp(-r * r * 4.5) * pulse;
    return vec4(u_fxColor.rgb * glow, glow) * u_alpha * 0.55;
  }
  float ang = atan(q.y, q.x);
  float arms = 0.5 + 0.5 * sin(ang * 3.0 - r * 9.0 + u_time * 2.4);
  float ring = smoothstep(1.0, 0.55, r) * smoothstep(0.08, 0.3, r);
  float core = exp(-r * r * 14.0) * 0.6;
  float k = clamp(arms * ring * 0.8 + core, 0.0, 1.0);
  return vec4(u_fxColor.rgb * k, k) * u_alpha * 0.7;
}

void main() {
  if (u_fx > 0.0) { gl_FragColor = effect(); return; }
  vec4 texel = texture2D(u_tex, v_uv);
  if (u_sharp > 0.0) {
    // Unsharp mask for a picture magnified past its finest level: bilinear softness taken back (premultiplied).
    vec4 n = texture2D(u_tex, v_uv + vec2(u_texel.x, 0.0)) + texture2D(u_tex, v_uv - vec2(u_texel.x, 0.0))
      + texture2D(u_tex, v_uv + vec2(0.0, u_texel.y)) + texture2D(u_tex, v_uv - vec2(0.0, u_texel.y));
    texel = clamp(texel + u_sharp * (texel - n * 0.25), 0.0, 1.0);
    texel.rgb = min(texel.rgb, vec3(texel.a));
  } else if (u_sharp < 0.0) {
    // Softened (the terrain magnified): four bilinear taps a little off the diagonals, each a 2×2 mean — a 3×3 tent
    // that evens out a 1–2 texel dithering checker and the edges of 4×4 compression blocks.
    vec2 d = u_texel * 0.75;
    vec4 n = texture2D(u_tex, v_uv + vec2(d.x, d.y)) + texture2D(u_tex, v_uv + vec2(-d.x, d.y))
      + texture2D(u_tex, v_uv + vec2(d.x, -d.y)) + texture2D(u_tex, v_uv - d);
    texel = mix(texel, n * 0.25, -u_sharp);
  }
  float a = u_alpha;
  if (u_feather.y > 0.0) {
    // Fully transparent for the first u_feather.x px (the art's own painted border), then a smooth ramp.
    float d = min(min(v_p.x - u_frame.x, u_frame.z - v_p.x), min(v_p.y - u_frame.y, u_frame.w - v_p.y));
    float t = clamp((d - u_feather.x) / max(1.0, u_feather.y - u_feather.x), 0.0, 1.0);
    a *= t * t * (3.0 - 2.0 * t);
  }
  if (u_maskOn > 0.0) {
    vec2 m = (v_p - u_maskRect.xy) / (u_maskRect.zw - u_maskRect.xy);
    vec4 k = texture2D(u_mask, clamp(m, 0.0, 1.0));
    // Opaque grey mask: luminance; a mask drawn in alpha: its alpha.
    a *= mix(1.0, k.a < 0.99 ? k.a : k.r, u_maskOn);
  }
  if (u_corner > 0.0) {
    // The gold corner pieces baked into a zone picture: gone on maps around the one in view.
    vec2 q = min(v_p - u_art.xy, u_art.zw - v_p);
    float side = min(u_art.z - u_art.x, u_art.w - u_art.y);
    a *= smoothstep(u_corner * side * 0.6, u_corner * side * 1.25, length(max(q, vec2(0.0))));
  }
  if (u_holeCount > 0.0) {
    // Painted words and decor of a parent where the place in view lies: the parent gives way there.
    // (With u_holeFill the other way round: the ground comes in there first, over the painted words it replaces.)
    float keep = 1.0;
    for (int i = 0; i < HOLES; i++) {
      if (float(i) >= u_holeCount) break;
      vec4 h = u_holes[i];
      vec2 c = (h.xy + h.zw) * 0.5, r = max((h.zw - h.xy) * 0.5, vec2(1.0));
      // A soft oval-ish fade wider than the box: the map below shows through gradually, never as a rectangle.
      float soft = max(6.0, max(r.x, r.y) * 0.5);
      vec2 d = abs(v_p - c) - r;
      float outside = length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0);
      keep *= smoothstep(-min(r.x, r.y) * 0.6, soft, outside);
    }
    if (u_holeFill > 0.0) a = max(a, (1.0 - keep) * u_holeFill);
    else a *= keep;
  }
  if (u_exclEdge.z > 0.0) {
    // The map in view covers its own rectangle: a map around it gives way there, along the same soft edge.
    float d = min(min(v_p.x - u_excl.x, u_excl.z - v_p.x), min(v_p.y - u_excl.y, u_excl.w - v_p.y));
    float t = clamp((d - u_exclEdge.x) / max(1.0, u_exclEdge.y - u_exclEdge.x), 0.0, 1.0);
    a *= 1.0 - u_exclEdge.z * t * t * (3.0 - 2.0 * t);
  }
  if (u_portal.z > 0.0) {
    float d = length(v_p - u_portal.xy);
    a *= 1.0 - smoothstep(u_portal.z * 0.82, u_portal.z, d);
  }
  vec3 col = texel.a > 0.0 ? texel.rgb / texel.a : vec3(0.0);
  // Colour grade (the terrain toward the painted map's palette): identity unless set.
  col = clamp(col * u_gradeMul + u_gradeAdd, 0.0, 1.0);
  if (u_paper.a > 0.0) {
    // A city drawn on a plain sheet whose mask is only a soft rectangle: the bare sheet gives way to the
    // map under it, the drawing stays (at the edges; the middle keeps its sheet so the zone's own words under
    // it stay hidden). The sheet's border is torn (noise), never a straight line, and the bare sheet left is a
    // little darker, nearer the tone of the map around.
    vec2 m = (v_p - u_maskRect.xy) / (u_maskRect.zw - u_maskRect.xy);
    float edge = min(min(m.x, 1.0 - m.x), min(m.y, 1.0 - m.y));
    float torn = vnoise(m * vec2(11.0, 7.0) + 3.7) * 0.65 + vnoise(m * vec2(29.0, 19.0) - 1.3) * 0.35 - 0.5;
    float e = edge + torn * 0.08;
    float strength = u_paper.a * mix(1.0, 0.0, smoothstep(0.08, 0.26, e));
    float key = smoothstep(0.05, 0.3, length(col - u_paper.rgb));
    a *= mix(1.0, key, strength) * smoothstep(0.0, 0.07, e);
    col *= mix(0.86, 1.0, key);
  }
  if (u_water > 0.0) {
    float wet = smoothstep(0.035, 0.13, col.b - max(col.r, col.g * 0.94)) * smoothstep(0.12, 0.3, col.b);
    // Where the map's own land mask says land, no shimmer (blue roofs, lakes painted as land stay still).
    if (u_land > 0.0) {
      vec2 lm = (v_p - u_maskRect.xy) / (u_maskRect.zw - u_maskRect.xy);
      wet *= 1.0 - texture2D(u_mask, clamp(lm, 0.0, 1.0)).r * u_land;
    }
    if (wet > 0.0) {
      vec2 q = v_p * u_waterMap.x + u_waterMap.yz;
      float s = vnoise(q + vec2(u_time * 0.42, u_time * 0.21)) * vnoise(q * 1.73 - vec2(u_time * 0.27, -u_time * 0.33));
      float swell = 0.5 + 0.5 * sin(u_time * 0.9 + q.x * 0.11 + q.y * 0.07);
      col += wet * u_water * (vec3(0.75, 0.88, 1.0) * pow(s, 5.0) * 0.9 + vec3(0.02, 0.035, 0.05) * swell);
    }
  }
  if (u_cloud > 0.0) {
    vec2 c = v_p * u_cloudMap.x + u_cloudMap.yz + vec2(u_time * 0.018, u_time * 0.006);
    float n = vnoise(c) * 0.55 + vnoise(c * 2.1 + 7.3) * 0.3 + vnoise(c * 4.3 - 3.1) * 0.15;
    float shade = smoothstep(0.48, 0.76, n) * u_cloud;
    col *= 1.0 - shade * 0.3;
  }
  if (u_desat > 0.0) col = mix(col, vec3(dot(col, vec3(0.299, 0.587, 0.114))), u_desat);
  if (u_vignette > 0.0) {
    vec2 e = (v_p / u_screen - 0.5) * vec2(1.0, 1.25);
    col *= 1.0 - u_vignette * smoothstep(0.25, 0.75, length(e));
  }
  if (u_light > 0.0) col += u_light * (vec3(0.1, 0.085, 0.05) + col * 0.18);
  else col *= 1.0 + u_light;
  if (u_ink.z > 0.0) {
    // Era switch: the new picture spreads like ink from the middle of the view, a darker rim at its edge.
    vec2 e = (v_p / u_screen - 0.5) * vec2(u_screen.x / u_screen.y, 1.0);
    float n = vnoise(v_p / (u_screen.y * 0.09)) * 0.22 + vnoise(v_p / (u_screen.y * 0.025)) * 0.08;
    float d = length(e) * 0.85 + n;
    float t = u_ink.x * 1.35;
    float inside = 1.0 - smoothstep(t - 0.06, t, d);
    float rim = smoothstep(t - 0.14, t - 0.04, d) * inside;
    a *= inside;
    col *= 1.0 - 0.28 * rim * (1.0 - u_ink.x);
  }
  gl_FragColor = vec4(col * texel.a, texel.a) * a;
}`;

export const BLUR_VERTEX = `
attribute vec2 a_corner;
varying vec2 v_uv;
void main() {
  v_uv = a_corner;
  gl_Position = vec4(a_corner * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Nine-tap Gaussian folded into five linear fetches; u_dir is the step in texture space. */
export const BLUR_FRAGMENT = `
precision mediump float;
uniform sampler2D u_tex;
uniform vec2 u_dir;
uniform vec4 u_bounds;
varying vec2 v_uv;
vec4 at(vec2 uv) { return texture2D(u_tex, clamp(uv, u_bounds.xy, u_bounds.zw)); }
void main() {
  vec4 c = at(v_uv) * 0.2270270270;
  c += (at(v_uv + u_dir * 1.3846153846) + at(v_uv - u_dir * 1.3846153846)) * 0.3162162162;
  c += (at(v_uv + u_dir * 3.2307692308) + at(v_uv - u_dir * 3.2307692308)) * 0.0702702703;
  gl_FragColor = c;
}`;

export const MAIN_UNIFORMS = ["u_view", "u_rect", "u_uv", "u_tex", "u_mask", "u_maskOn", "u_maskRect", "u_alpha", "u_frame", "u_feather", "u_portal", "u_time", "u_cloud", "u_cloudMap", "u_water", "u_waterMap", "u_light", "u_desat", "u_paper", "u_art", "u_corner", "u_holes", "u_holeCount", "u_screen", "u_vignette", "u_land", "u_ink", "u_fx", "u_fxColor", "u_excl", "u_exclEdge", "u_sharp", "u_texel", "u_gradeMul", "u_gradeAdd", "u_holeFill"];
