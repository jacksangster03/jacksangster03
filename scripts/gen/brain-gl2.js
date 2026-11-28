// Brain renderer, three visual directions, for the side-by-side preview (and the chosen one afterwards).
// Data: brain6.bin (BRN2): fsaverage6 cortex + cerebellum + brainstem, positions, smooth normals, sulcal
// depth, mean curvature (positive = concave).
//   mode 1  realistic: hemispheric ambient, warm key + cool fill, soft wide specular, curvature and sulcal occlusion, subtle sage-green skin
//   mode 2  translucent emerald: back faces glow through, fresnel-bright edges, crisp highlights
//   mode 3  scientific illustration: matte, curvature-shaded folds, pale forest palette, fine silhouette line
const VS = `
attribute vec3 aPos; attribute vec3 aNrm; attribute float aSulc; attribute float aCurv;
uniform vec2 uSize; uniform float uScale, uBob, uObjScale, uInflate; uniform float uCy, uSy, uCx, uSx;
varying vec3 vN; varying vec3 vP; varying float vS; varying float vC;
vec3 rot(vec3 p) { float x = p.x * uCy + p.z * uSy; float z = -p.x * uSy + p.z * uCy; float y = p.y * uCx - z * uSx; z = p.y * uSx + z * uCx; return vec3(x, y, z); }
void main() {
  vec3 p = rot((aPos + aNrm * uInflate) * uObjScale); vec3 n = rot(aNrm);
  float s = 3.0 / (3.0 + p.z);
  gl_Position = vec4(p.x * s * uScale * 2.0 / uSize.x, (p.y + uBob) * s * uScale * 2.0 / uSize.y, p.z * 0.4, 1.0);
  vN = n; vP = p; vS = aSulc; vC = aCurv;
}`;
const FS = `
precision mediump float;
varying vec3 vN; varying vec3 vP; varying float vS; varying float vC;
uniform int uMode; uniform int uPass; uniform float uAlpha, uDark;
uniform vec3 uBase, uDeep, uLight, uRim, uSky, uGround;
void main() {
  vec3 n = normalize(vN); vec3 V = vec3(0.0, 0.0, -1.0);
  vec3 key = normalize(vec3(-0.5, 0.75, -0.55)); vec3 fill = normalize(vec3(0.7, 0.1, -0.5)); vec3 back = normalize(vec3(0.2, -0.3, 0.9));
  float occ = 1.0 - 0.55 * smoothstep(-0.2, 1.1, vC) - 0.25 * smoothstep(0.0, 0.9, vS);  // concave and deep = shadowed
  occ = clamp(occ, 0.15, 1.0);
  float fres = pow(1.0 - max(dot(n, V), 0.0), 2.5);
  vec3 col; float a = uAlpha;
  if (uMode == 1) {
    float d = max(dot(n, key), 0.0); float f = max(dot(n, fill), 0.0) * 0.35; float b = max(dot(n, back), 0.0) * 0.25;
    vec3 hemi = mix(uGround, uSky, n.y * 0.5 + 0.5);
    vec3 h = normalize(key - V); float spec = pow(max(dot(n, h), 0.0), 28.0) * 0.18;
    vec3 skin = mix(uDeep, uBase, occ);
    col = skin * (hemi * 0.55 + d * 0.75 + f + b) * (0.45 + 0.55 * occ) + spec * vec3(1.0) + fres * uRim * 0.12;
  } else if (uMode == 2) {
    vec3 h = normalize(key - V); float spec = pow(max(dot(n, h), 0.0), 60.0);
    float d = max(dot(n, key), 0.0);
    if (uPass == 0) { col = uDeep * (0.35 + 0.35 * d) * (0.6 + 0.4 * occ); a = uAlpha * 0.4; }   // back faces, seen through
    else { col = mix(uDeep, uBase, 0.25 + 0.6 * d) * (0.55 + 0.45 * occ) + uRim * fres * 0.35 + spec * vec3(0.9); a = uAlpha * 0.82; }
    gl_FragColor = vec4(col * a, a); return;
  } else {
    if (uPass == 0) { gl_FragColor = vec4(uDeep * uAlpha, uAlpha); return; }   // silhouette line (inflated back faces)
    float d = max(dot(n, key), 0.0) * 0.8 + max(dot(n, fill), 0.0) * 0.2;
    float tone = clamp(0.35 + 0.65 * d, 0.0, 1.0) * (0.6 + 0.4 * occ);
    col = mix(mix(uDeep, uBase, 0.45), mix(uBase, uLight, smoothstep(0.5, 1.0, tone)), smoothstep(0.05, 0.55, tone));
    col = mix(col, uDeep, 0.35 * smoothstep(0.35, 1.2, vC));   // folds as drawn lines
    col = mix(col, uDeep, 0.7 * smoothstep(0.55, 0.95, fres));  // ink line at the silhouette
  }
  gl_FragColor = vec4(col * a, a);
}`;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const PAL2 = {
  1: { light: { base: '#8fb59f', deep: '#3b6f5a', light: '#dbeadf', rim: '#ffffff', sky: '#f6faf7', ground: '#5f8f78' }, dark: { base: '#7fb496', deep: '#2b5f4a', light: '#c9e8d6', rim: '#e6fff2', sky: '#cfe3d8', ground: '#1f4536' } },
  2: { light: { base: '#19c389', deep: '#0b6b4a', light: '#d9fff0', rim: '#d4fbe8', sky: '#ffffff', ground: '#0b6b4a' }, dark: { base: '#2ad598', deep: '#0e4d36', light: '#ffffff', rim: '#bff5dc', sky: '#ffffff', ground: '#0b3d2b' } },
  3: { light: { base: '#bcd6c6', deep: '#2f5f4b', light: '#f3f8f5', rim: '#ffffff', sky: '#ffffff', ground: '#8fb3a0' }, dark: { base: '#a3c4b3', deep: '#1c4433', light: '#e6f3ec', rim: '#ffffff', sky: '#ffffff', ground: '#5a8a74' } },
};
export async function createBrain2(canvas, url) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true });
  if (!gl) return null; gl.getExtension('OES_element_index_uint');
  const buf = await (await fetch(url)).arrayBuffer(); const dv = new DataView(buf);
  const nV = dv.getUint32(4, true), nF = dv.getUint32(8, true); let o = 16;
  const pos = new Int16Array(buf, o, nV * 3); o += nV * 6; const nrm = new Int8Array(buf, o, nV * 3); o += nV * 3; const sul = new Int8Array(buf, o, nV); o += nV; const cur = new Int8Array(buf, o, nV); o += nV; if (o % 4) o += 4 - (o % 4);
  const idx = new Uint32Array(buf.slice(o, o + nF * 12));
  const P = Float32Array.from(pos, (v) => v / 32000), N = Float32Array.from(nrm, (v) => v / 127), S = Float32Array.from(sul, (v) => v / 60), C = Float32Array.from(cur, (v) => v / 80);
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const vb = (d, name, size) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); const loc = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); };
  vb(P, 'aPos', 3); vb(N, 'aNrm', 3); vb(S, 'aSulc', 1); vb(C, 'aCurv', 1);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const U = {}; for (const n of ['uSize', 'uScale', 'uBob', 'uObjScale', 'uInflate', 'uCy', 'uSy', 'uCx', 'uSx', 'uMode', 'uPass', 'uAlpha', 'uDark', 'uBase', 'uDeep', 'uLight', 'uRim', 'uSky', 'uGround']) U[n] = gl.getUniformLocation(prog, n);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    render({ mode = 1, theme = 'light', ry, rx, bob = 0, scale, alpha = 1, objScale = 1.0, dpr = 1 }) {
      const p = PAL2[mode][theme];
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(U.uSize, canvas.width / dpr, canvas.height / dpr); gl.uniform1f(U.uScale, scale); gl.uniform1f(U.uBob, bob); gl.uniform1f(U.uObjScale, objScale);
      gl.uniform1f(U.uCy, Math.cos(ry)); gl.uniform1f(U.uSy, Math.sin(ry)); gl.uniform1f(U.uCx, Math.cos(rx)); gl.uniform1f(U.uSx, Math.sin(rx));
      gl.uniform1i(U.uMode, mode); gl.uniform1f(U.uAlpha, alpha); gl.uniform1f(U.uDark, theme === 'dark' ? 1 : 0);
      for (const k of ['uBase', 'uDeep', 'uLight', 'uRim', 'uSky', 'uGround']) gl.uniform3fv(U[k], hex(p[k.slice(1).toLowerCase()]));
      const draw = (pass, cull, inflate, depthWrite) => { gl.uniform1i(U.uPass, pass); gl.uniform1f(U.uInflate, inflate); gl.cullFace(cull); gl.depthMask(depthWrite); gl.drawElements(gl.TRIANGLES, nF * 3, gl.UNSIGNED_INT, 0); };
      if (mode === 2) { draw(0, gl.FRONT, 0, false); draw(1, gl.BACK, 0, true); }
      else if (mode === 3) { draw(1, gl.BACK, 0, true); }   // matte illustration; silhouette line handled by a slight darkening at grazing angles in the shader
      else draw(1, gl.BACK, 0, true);
    },
  };
}
