// WebGL brain renderer: full-resolution fsaverage5 cortex (plus cerebellum and brainstem) from brain.bin,
// smooth per-pixel Lambert shading with a rim light, sulcal-depth ambient occlusion, forest-green palette.
// Projection matches the 2-D particle engine (perspective s = 3 / (3 + z)), so the two layers align.
// Used by the website hero and by the README frame renderer.

const VS = `
attribute vec3 aPos; attribute vec3 aNrm; attribute float aSulc;
uniform vec2 uSize; uniform float uScale; uniform float uBob; uniform float uObjScale;
uniform float uCy, uSy, uCx, uSx;
varying vec3 vN; varying float vS; varying float vZ;
vec3 rot(vec3 p) { float x = p.x * uCy + p.z * uSy; float z = -p.x * uSy + p.z * uCy; float y = p.y * uCx - z * uSx; z = p.y * uSx + z * uCx; return vec3(x, y, z); }
void main() {
  vec3 p = rot(aPos * uObjScale); vec3 n = rot(aNrm);
  float s = 3.0 / (3.0 + p.z);
  float sx = p.x * s * uScale, sy = (p.y + uBob) * s * uScale;
  gl_Position = vec4(sx * 2.0 / uSize.x, sy * 2.0 / uSize.y, p.z * 0.4, 1.0);
  vN = n; vS = aSulc; vZ = p.z;
}`;
const FS = `
precision mediump float;
varying vec3 vN; varying float vS; varying float vZ;
uniform vec3 uDeep, uMid, uLight, uRim; uniform float uAlpha;
void main() {
  vec3 n = normalize(vN);
  vec3 key = normalize(vec3(-0.45, 0.65, -0.62)); vec3 fill = normalize(vec3(0.6, -0.1, -0.5));
  float diff = max(dot(n, key), 0.0) * 0.85 + max(dot(n, fill), 0.0) * 0.25;
  float ao = 1.0 - 0.6 * smoothstep(-0.35, 0.9, vS);
  float rim = pow(1.0 - max(dot(n, vec3(0.0, 0.0, -1.0)), 0.0), 3.0);
  float depthFade = 1.0 - 0.25 * clamp((vZ + 1.0) * 0.5, 0.0, 1.0);
  vec3 c = mix(uDeep, mix(uMid, uLight, smoothstep(0.35, 1.0, diff)), smoothstep(0.0, 0.6, diff * ao));
  c = mix(uDeep, c, 0.35 + 0.65 * ao) * depthFade + uRim * rim * 0.22;
  gl_FragColor = vec4(c * uAlpha, uAlpha);
}`;

function hex(h) { return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); }
export const BRAIN_PALETTES = {
  light: { deep: '#0a3d2b', mid: '#1b7a55', light: '#6fbf98', rim: '#cfe9da' },
  dark: { deep: '#0b3326', mid: '#2a8d64', light: '#8ae4bd', rim: '#d7f5e6' },
};

export async function createBrainGL(canvas, url) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true });
  if (!gl) return null;
  const buf = await (await fetch(url)).arrayBuffer();
  const dv = new DataView(buf); if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'BRN1') throw new Error('brain.bin header');
  const nV = dv.getUint32(4, true), nF = dv.getUint32(8, true); let o = 16;
  const pos = new Int16Array(buf, o, nV * 3); o += nV * 6;
  const nrm = new Int8Array(buf, o, nV * 3); o += nV * 3;
  const sul = new Int8Array(buf, o, nV); o += nV;
  if (o % 4) o += 4 - (o % 4);
  const idx32 = new Uint32Array(buf.slice(o, o + nF * 12));
  const ext = gl.getExtension('OES_element_index_uint');
  const P = new Float32Array(nV * 3); for (let i = 0; i < nV * 3; i++) P[i] = pos[i] / 32000;
  const N = new Float32Array(nV * 3); for (let i = 0; i < nV * 3; i++) N[i] = nrm[i] / 127;
  const S = new Float32Array(nV); for (let i = 0; i < nV; i++) S[i] = sul[i] / 60;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  const vb = (data, loc, size) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); };
  gl.useProgram(prog);
  vb(P, gl.getAttribLocation(prog, 'aPos'), 3); vb(N, gl.getAttribLocation(prog, 'aNrm'), 3); vb(S, gl.getAttribLocation(prog, 'aSulc'), 1);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  let count = nF * 3, itype = gl.UNSIGNED_INT;
  if (ext) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx32, gl.STATIC_DRAW); else { const i16 = new Uint16Array(idx32); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i16, gl.STATIC_DRAW); itype = gl.UNSIGNED_SHORT; }
  const U = (n) => gl.getUniformLocation(prog, n);
  const u = { size: U('uSize'), scale: U('uScale'), bob: U('uBob'), obj: U('uObjScale'), cy: U('uCy'), sy: U('uSy'), cx: U('uCx'), sx: U('uSx'), deep: U('uDeep'), mid: U('uMid'), light: U('uLight'), rim: U('uRim'), alpha: U('uAlpha') };
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let cleared = true;
  return {
    clear() { if (cleared) return; gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); cleared = true; },
    // ry, rx: rotation; scale: px per unit at the canvas's CSS size; dpr handled by sizing the canvas
    render({ ry, rx, bob = 0, scale, alpha = 1, palette = BRAIN_PALETTES.light, objScale = 1.02, dpr = 1 }) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniform2f(u.size, canvas.width / dpr, canvas.height / dpr); gl.uniform1f(u.scale, scale); gl.uniform1f(u.bob, bob); gl.uniform1f(u.obj, objScale);
      gl.uniform1f(u.cy, Math.cos(ry)); gl.uniform1f(u.sy, Math.sin(ry)); gl.uniform1f(u.cx, Math.cos(rx)); gl.uniform1f(u.sx, Math.sin(rx));
      gl.uniform3fv(u.deep, hex(palette.deep)); gl.uniform3fv(u.mid, hex(palette.mid)); gl.uniform3fv(u.light, hex(palette.light)); gl.uniform3fv(u.rim, hex(palette.rim)); gl.uniform1f(u.alpha, alpha);
      gl.drawElements(gl.TRIANGLES, count, itype, 0); cleared = false;
    },
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
