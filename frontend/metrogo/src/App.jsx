import { useState, useRef, useEffect, useCallback, useMemo, forwardRef, useImperativeHandle, memo } from "react";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";

/* ============================================================
   LIQUID METAL BUTTON — self-contained WebGL shader
   Mirrors the @paper-design/shaders-react LiquidMetal API
   but has zero external deps beyond what we already import.
============================================================ */
const LM_VERT = `
attribute vec2 a_pos;
varying vec2 vUv;
void main(){ vUv=a_pos*.5+.5; gl_Position=vec4(a_pos,0.,1.); }
`;
const LM_FRAG = `
precision mediump float;
varying vec2 vUv;
uniform float u_time;
uniform float u_speed;
uniform float u_rep;
uniform float u_dist;
uniform vec3  u_back;
uniform vec3  u_tint;
uniform float u_angle;
uniform vec2  u_res;

vec3 hash3(vec2 p){
  vec3 q=vec3(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)),dot(p,vec2(419.2,371.9)));
  return fract(sin(q)*43758.5453);
}

float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  vec2 u=f*f*(3.-2.*f);
  float a=dot(hash3(i).xy,f);
  float b=dot(hash3(i+vec2(1.,0.)).xy,f-vec2(1.,0.));
  float c=dot(hash3(i+vec2(0.,1.)).xy,f-vec2(0.,1.));
  float d=dot(hash3(i+vec2(1.,1.)).xy,f-vec2(1.,1.));
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
}

float fbm(vec2 p){
  float v=0.;float a=.5;
  for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.+17.3; a*=.5; }
  return v;
}

void main(){
  float t = u_time * u_speed * .4;
  float ar = u_res.x / u_res.y;
  float ang = u_angle * 3.14159 / 180.;
  vec2 uv = vUv - .5;
  uv.x *= ar;
  float ca=cos(ang), sa=sin(ang);
  uv = vec2(uv.x*ca - uv.y*sa, uv.x*sa + uv.y*ca);
  uv += .5;

  vec2 p = uv * u_rep;
  float f = fbm(p + t + fbm(p + fbm(p + t*.7)));
  f = f * .5 + .5;

  /* chromatic shift */
  float dr = u_dist * .06;
  float fr = fbm(p + t + vec2( dr, 0.));
  float fg = fbm(p + t);
  float fb = fbm(p + t + vec2(-dr, 0.));
  fr = fr*.5+.5; fg=fg*.5+.5; fb=fb*.5+.5;

  /* blend back→tint */
  vec3 col = mix(u_back, u_tint, vec3(fr,fg,fb));

  /* specular ribbon */
  float spec = pow(clamp(1.-abs(f-.5)*2.,0.,1.), 4.) * .6;
  col += vec3(spec);

  gl_FragColor = vec4(clamp(col,0.,1.), 1.);
}
`;

function useLiquidMetalGL(ref, { colorBack = '#888888', colorTint = '#ffffff', speed = 0.4, repetition = 4, distortion = 0.15, angle = 45 }) {
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) return;

    const compile = (src, type) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(LM_VERT, gl.VERTEX_SHADER));
    gl.attachShader(prog, compile(LM_FRAG, gl.FRAGMENT_SHADER));
    gl.linkProgram(prog); gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = name => gl.getUniformLocation(prog, name);
    const hexRgb = h => { const v = h.replace('#', ''); return [parseInt(v.slice(0, 2), 16) / 255, parseInt(v.slice(2, 4), 16) / 255, parseInt(v.slice(4, 6), 16) / 255]; };

    const [br, bg, bb] = hexRgb(colorBack);
    const [tr, tg, tb] = hexRgb(colorTint);
    gl.uniform1f(u('u_speed'), speed);
    gl.uniform1f(u('u_rep'), repetition);
    gl.uniform1f(u('u_dist'), distortion);
    gl.uniform1f(u('u_angle'), angle);
    gl.uniform3f(u('u_back'), br, bg, bb);
    gl.uniform3f(u('u_tint'), tr, tg, tb);

    let raf, start = performance.now();
    const tick = now => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform1f(u('u_time'), (now - start) * 0.001);
      gl.uniform2f(u('u_res'), w, h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
  }, [colorBack, colorTint, speed, repetition, distortion, angle]);
}

/* Sizes */
const LM_SIZES = {
  sm: { outer: '10px 20px', gap: '8px', fs: '0.82rem', icon: 28 },
  md: { outer: '12px 26px', gap: '10px', fs: '0.92rem', icon: 32 },
  lg: { outer: '14px 32px', gap: '12px', fs: '1rem', icon: 38 },
};
function LiquidMetalButton({
  children, icon, size = 'md', borderWidth = 4,
  metalConfig = {}, disabled = false, onClick, type = 'button',
  style = {}, className = '',
}) {
  const canvasRef = useRef(null);
  // ✅ changed colorBack + colorTint to blue
  const cfg = { colorBack: '#1e3a5f', colorTint: '#3b82f6', speed: 0.4, repetition: 4, distortion: 0.18, angle: 45, ...metalConfig };
  useLiquidMetalGL(canvasRef, cfg);
  const sz = LM_SIZES[size] || LM_SIZES.md;

  return (
    <button
      type={type} onClick={onClick} disabled={disabled}
      className={className}
      style={{
        position: 'relative', cursor: disabled ? 'not-allowed' : 'pointer',
        background: 'transparent', border: 'none', padding: 0, outline: 'none',
        transition: 'transform 0.15s', opacity: disabled ? 0.5 : 1,
        ...style,
      }}
      onMouseEnter={e => { if (!disabled) e.currentTarget.style.transform = 'scale(1.03)'; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
      onMouseDown={e => { if (!disabled) e.currentTarget.style.transform = 'scale(0.98)'; }}
      onMouseUp={e => { if (!disabled) e.currentTarget.style.transform = 'scale(1.03)'; }}
    >
      <div style={{
        position: 'relative', borderRadius: 9999, overflow: 'hidden',
        // ✅ glow changed to blue
        boxShadow: '0 8px 32px rgba(59,130,246,0.45), 0 2px 8px rgba(0,0,0,0.4)',
        padding: borderWidth,
      }}>
        <canvas ref={canvasRef} style={{
          position: 'absolute', inset: 0, width: '100%', height: '100%',
          borderRadius: 9999, display: 'block',
        }} />
        <div style={{
          position: 'relative', zIndex: 1,
          borderRadius: 9999,
          // ✅ inner pill darkened to navy
          background: 'linear-gradient(135deg,rgba(4,20,40,0.95) 0%,rgba(8,26,54,0.92) 100%)',
          backdropFilter: 'blur(2px)',
          display: 'flex', alignItems: 'center',
          padding: sz.outer, gap: sz.gap,
          fontSize: sz.fs, fontWeight: 600,
          // ✅ text tinted to light blue
          color: '#dbe8f8', fontFamily: "'Inter',system-ui,sans-serif",
          letterSpacing: '-0.01em', whiteSpace: 'nowrap',
        }}>
          {icon && (
            <span style={{
              width: sz.icon, height: sz.icon,
              borderRadius: '50%',
              // ✅ icon circle changed to blue
              background: 'rgba(59,130,246,0.2)',
              border: '1px solid rgba(59,130,246,0.4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: sz.icon * 0.48,
              flexShrink: 0,
            }}>{icon}</span>
          )}
          {children}
        </div>
      </div>
    </button>
  );
}
/* ============================================================
   DESIGN TOKENS
============================================================ */
const css = `
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800;900&family=Inter:wght@300;400;500;600&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { scroll-behavior: smooth; -webkit-font-smoothing: antialiased; }

:root {
  --bg: #0b0e14;
  --surface: #10131a;
  --surface-low: #181b22;
  --surface-high: #252831;
  --border: rgba(66,70,90,0.32);
  --text-primary: #e2e4f0;
  --text-secondary: #b8bccc;
  --text-muted: #6a6f88;
  --accent-blue: #2563eb;
  --accent-violet: #7c3aed;
  --accent-violet-light: #c4b5fd;
  --accent-green: #10b981;
  --accent-gold: #f59e0b;
  --accent-cyan: #06b6d4;
  --grad-btn: linear-gradient(135deg,#6d28d9 0%,#2563eb 100%);
  --grad-primary: linear-gradient(135deg,#2563eb 0%,#c4b5fd 100%);
  --shadow-btn: 0 4px 24px rgba(109,40,217,0.4);
  --radius-sm: 10px;
  --radius-md: 16px;
  --radius-lg: 20px;
  --radius-full: 9999px;
  --font-display: 'Manrope', system-ui, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --t: 0.22s;
}

body {
  background: var(--bg);
  color: var(--text-primary);
  font-family: var(--font-body);
  font-size: 0.95rem;
  line-height: 1.6;
  overflow-x: hidden;
  min-height: 100vh;
}

::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: #07090f; }
::-webkit-scrollbar-thumb { background: var(--accent-violet); border-radius: 99px; }

h1,h2,h3,h4,h5,h6 { font-family: var(--font-display); line-height: 1.1; letter-spacing: -0.02em; color: var(--text-primary); }
h1 { font-size: clamp(2.4rem,5vw,3.8rem); font-weight: 900; }
h2 { font-size: clamp(1.6rem,3vw,2.4rem); font-weight: 800; }
h3 { font-size: 1.25rem; font-weight: 700; }
p { color: var(--text-secondary); line-height: 1.7; }
ul, ol { list-style: none; }
a { color: var(--accent-violet-light); text-decoration: none; transition: color var(--t); }
a:hover { color: var(--text-primary); }
button { cursor: pointer; font-family: var(--font-body); background: none; border: none; }
img, svg { display: block; max-width: 100%; }

.gradient-text {
  background: var(--grad-primary);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.glass-card {
  background: rgba(16,19,26,0.8);
  backdrop-filter: blur(14px);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
}

.section-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-display);
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--accent-violet-light);
  margin-bottom: 12px;
}
.section-label::before {
  content: '';
  display: block;
  width: 18px;
  height: 2px;
  background: var(--accent-violet);
  border-radius: 2px;
  flex-shrink: 0;
}
.section-label.centered { justify-content: center; }
.section-label.centered::before { display: none; }

/* btn-primary → replaced by LiquidMetalButton */

.input-modern {
  background: rgba(16,19,26,0.85);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 14px 18px;
  color: white;
  font-size: 0.95rem;
  transition: all 0.2s;
  width: 100%;
  font-family: var(--font-body);
}
.input-modern:focus {
  outline: none;
  border-color: var(--accent-violet);
  box-shadow: 0 0 0 3px rgba(124,58,237,0.2);
}
.input-modern::placeholder { color: var(--text-muted); }

@keyframes slide-up {
  from { opacity: 0; transform: translateY(28px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes fade-in {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes pulse-dot {
  0%,100% { opacity: 1; }
  50%      { opacity: 0.4; }
}

/* ─── Navbar ─── */
.navbar {
  position: sticky; top: 0; z-index: 100;
  backdrop-filter: blur(18px);
  background: rgba(11,14,20,0.72);
  border-bottom: 1px solid var(--border);
  padding: 14px 40px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.logo-icon {
  width: 30px; height: 30px;
  background: var(--grad-primary);
  border-radius: 10px;
  flex-shrink: 0;
}
.logo-text { font-weight: 800; font-size: 1.5rem; font-family: var(--font-display); }
.navbar-left { display: flex; align-items: center; gap: 10px; }
.navbar-right { display: flex; align-items: center; gap: 24px; }
.nav-link {
  font-weight: 500; color: var(--text-secondary);
  font-size: 0.9rem; transition: color var(--t); background: none; border: none; cursor: pointer;
}
.nav-link:hover { color: var(--text-primary); }
.api-badge {
  display: flex; align-items: center; gap: 6px;
  background: rgba(16,185,129,0.12);
  border: 1px solid rgba(16,185,129,0.2);
  padding: 4px 12px; border-radius: var(--radius-full);
  font-size: 0.72rem; font-weight: 600; color: var(--accent-green);
}
.api-dot { width: 7px; height: 7px; background: var(--accent-green); border-radius: 50%; animation: pulse-dot 2s ease infinite; }

/* ─── Hero ─── */
.hero-section {
  min-height: 88vh;
  display: flex; align-items: center; justify-content: center;
  text-align: center; padding: 60px 24px 40px;
}
.hero-content { max-width: 860px; animation: slide-up 0.8s ease-out; }
.hero-subtitle {
  font-size: 1.1rem; max-width: 600px;
  margin: 0 auto 36px; color: var(--text-secondary);
}
.hero-cta-row {
  display: flex; gap: 14px; justify-content: center; align-items: center; flex-wrap: wrap;
}
/* btn-secondary-outline → replaced by LiquidMetalButton */

.rotating-word-wrapper {
  display: inline-flex; align-items: center; justify-content: center;
  background: rgba(124,58,237,0.15);
  border: 1px solid rgba(124,58,237,0.3);
  border-radius: 10px;
  padding: 2px 12px 2px 12px;
  margin: 0 6px;
  overflow: hidden;
  min-width: 160px; height: 1.3em; vertical-align: middle;
  position: relative;
}

.stats-row {
  display: flex; justify-content: center; gap: 40px; margin-top: 52px;
  padding-top: 32px; border-top: 1px solid var(--border);
  flex-wrap: wrap;
}
.stat-item { text-align: center; }
.stat-number { font-family: var(--font-display); font-weight: 800; font-size: 1.8rem; color: white; }
.stat-label { font-size: 0.78rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.08em; margin-top: 2px; }

/* ─── Logo Slider ─── */
.logo-slider-section { padding: 24px 0 40px; overflow: hidden; }
.logo-slider-label { text-align: center; font-size: 0.78rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 20px; }
.logo-track-wrap { position: relative; overflow: hidden; }
.logo-track-wrap::before, .logo-track-wrap::after {
  content: ''; position: absolute; top: 0; bottom: 0; width: 120px; z-index: 2; pointer-events: none;
}
.logo-track-wrap::before { left: 0; background: linear-gradient(to right, var(--bg), transparent); }
.logo-track-wrap::after  { right: 0; background: linear-gradient(to left, var(--bg), transparent); }
.logo-track {
  display: flex; gap: 0; width: max-content;
  animation: marquee 28s linear infinite;
}
.logo-track:hover { animation-play-state: paused; }
@keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
.logo-item {
  width: 140px; padding: 10px 24px;
  display: flex; align-items: center; justify-content: center;
  font-family: var(--font-display); font-weight: 700; font-size: 0.88rem;
  color: var(--text-muted); white-space: nowrap; transition: color 0.2s;
  border-left: 1px solid var(--border);
}
.logo-item:hover { color: var(--accent-violet-light); }

/* ─── Route Finder ─── */
.route-finder-section { padding: 40px 24px 60px; scroll-margin-top: 90px; }
.route-finder-container { max-width: 680px; margin: 0 auto; }
.route-finder-card { padding: 32px; }
.route-finder-header { margin-bottom: 28px; }
.route-finder-form { display: flex; flex-direction: column; gap: 18px; }
.input-group { display: flex; flex-direction: column; gap: 6px; }
.input-label { font-size: 0.8rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.07em; }
.input-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.select-modern {
  background: rgba(16,19,26,0.85);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 14px 18px; color: var(--text-primary);
  font-size: 0.95rem; font-family: var(--font-body);
  width: 100%; transition: all 0.2s; appearance: none;
}
.select-modern:focus { outline: none; border-color: var(--accent-violet); box-shadow: 0 0 0 3px rgba(124,58,237,0.2); }
.select-wrap { position: relative; }
.select-wrap::after {
  content: ''; position: absolute; right: 16px; top: 50%; transform: translateY(-50%);
  width: 0; height: 0;
  border-left: 5px solid transparent; border-right: 5px solid transparent;
  border-top: 6px solid var(--text-muted); pointer-events: none;
}
.swap-btn {
  align-self: center; margin-top: -4px;
  width: 36px; height: 36px;
  border-radius: 50%; border: 1px solid var(--border);
  background: rgba(255,255,255,0.04); color: var(--text-muted);
  display: flex; align-items: center; justify-content: center;
  font-size: 1.1rem; transition: all 0.2s; cursor: pointer; flex-shrink: 0;
}
.swap-btn:hover { border-color: var(--accent-violet); color: var(--accent-violet-light); transform: rotate(180deg); }
.stations-row { display: flex; align-items: center; gap: 10px; }
.stations-row .input-group { flex: 1; }

/* ─── Route Results ─── */
.route-results-section { padding: 40px 24px 60px; scroll-margin-top: 80px; }
.route-results-container { max-width: 680px; margin: 0 auto; }
.result-card {
  background: rgba(16,19,26,0.88); backdrop-filter: blur(16px);
  border: 1px solid var(--border); border-radius: var(--radius-lg);
  padding: 28px; animation: slide-up 0.4s ease;
}
.result-header { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px; margin-bottom: 24px; }
.best-badge {
  background: rgba(16,185,129,0.15); border: 1px solid rgba(16,185,129,0.25);
  color: var(--accent-green); font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em;
  padding: 4px 12px; border-radius: var(--radius-full);
}
.result-stats { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; margin-bottom: 24px; }
.stat-box {
  background: rgba(255,255,255,0.03); border: 1px solid var(--border);
  border-radius: var(--radius-sm); padding: 14px;
  display: flex; flex-direction: column; gap: 6px;
}
.stat-box-label { font-size: 0.72rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.08em; }
.stat-box-value { font-weight: 700; font-size: 1.1rem; color: var(--text-primary); }
.result-steps { border-top: 1px solid var(--border); padding-top: 20px; }
.result-steps-title { font-size: 0.8rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 14px; }
.station-step {
  display: flex; gap: 14px; margin-bottom: 12px;
  padding: 12px; border-radius: var(--radius-sm);
  background: rgba(255,255,255,0.02); border: 1px solid var(--border);
  align-items: center;
}
.station-dot {
  width: 10px; height: 10px; border-radius: 50%;
  background: var(--accent-violet); flex-shrink: 0; margin-top: 3px;
}
.station-name { font-weight: 600; color: var(--text-primary); font-size: 0.92rem; }
.station-line { font-size: 0.78rem; color: var(--text-muted); margin-top: 2px; }
/* btn-back → replaced by LiquidMetalButton */

/* ─── Cities ─── */
.cities-section { padding: 60px 24px; scroll-margin-top: 80px; }
.cities-container { max-width: 1100px; margin: 0 auto; text-align: center; }
.cities-container h2 { margin-bottom: 16px; }
.cities-container > p { margin-bottom: 36px; }
.cities-grid { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; }
.city-tag {
  background: rgba(37,41,55,0.7); backdrop-filter: blur(4px);
  border: 1px solid var(--border); border-radius: var(--radius-full);
  padding: 9px 22px; font-weight: 500; font-size: 0.9rem;
  transition: all 0.2s; cursor: default;
}
.city-tag:hover { background: var(--accent-violet); border-color: var(--accent-violet); transform: translateY(-3px); color: white; }

/* ─── Footer ─── */
.footer { padding: 48px 40px 100px; border-top: 1px solid var(--border); margin-top: 40px; }
.footer-inner { max-width: 1100px; margin: 0 auto; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 32px; }
.footer-brand h4 { font-family: var(--font-display); font-size: 1.1rem; font-weight: 800; margin-bottom: 8px; }
.footer-brand p { font-size: 0.82rem; }
.footer-links { display: flex; gap: 40px; flex-wrap: wrap; }
.footer-links h5 { font-size: 0.82rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 10px; }
.footer-links li { margin-bottom: 6px; }
.footer-links a { color: var(--text-muted); font-size: 0.88rem; transition: color 0.2s; }
.footer-links a:hover { color: var(--accent-violet-light); }
.footer-copyright { text-align: center; margin-top: 48px; font-size: 0.72rem; color: var(--text-muted); }

/* ─── Glass Dock ─── */
.dock-fixed { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); z-index: 200; }
.dock-wrap {
  background: rgba(11,14,20,0.8);
  backdrop-filter: blur(24px);
  border: 1px solid rgba(124,58,237,0.25);
  border-radius: 60px; padding: 10px 24px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(124,58,237,0.1);
  display: flex; gap: 28px; align-items: center;
}
.dock-item {
  display: flex; flex-direction: column; align-items: center;
  gap: 4px; font-size: 0.68rem; color: var(--text-muted);
  background: none; border: none; cursor: pointer;
  transition: color 0.2s; text-decoration: none;
  padding: 0;
}
.dock-item:hover { color: var(--accent-violet-light); }
.dock-icon { font-size: 1.25rem; line-height: 1; display: block; }

/* ─── ColorBends container ─── */
.cb-fixed {
  position: fixed; top: 0; left: 0; width: 100%; height: 100%;
  z-index: 0; pointer-events: none;
  opacity: 0.5;
}
.content-layer { position: relative; z-index: 10; }

@media (max-width: 768px) {
  .navbar { padding: 12px 20px; }
  .result-stats { grid-template-columns: repeat(2,1fr); }
  .input-row { grid-template-columns: 1fr; }
  .footer { padding: 40px 20px 100px; }
  .footer-inner { flex-direction: column; }
  .stats-row { gap: 24px; }
}
`;

/* ============================================================
   COLOR BENDS (WebGL background)
============================================================ */
const MAX_COLORS = 8;
const FRAG = `
#define MAX_COLORS ${MAX_COLORS}
uniform vec2 uCanvas; uniform float uTime; uniform float uSpeed;
uniform vec2 uRot; uniform int uColorCount; uniform vec3 uColors[MAX_COLORS];
uniform int uTransparent; uniform float uScale; uniform float uFrequency;
uniform float uWarpStrength; uniform vec2 uPointer;
uniform float uMouseInfluence; uniform float uParallax; uniform float uNoise;
varying vec2 vUv;
void main(){
  float t=uTime*uSpeed;
  vec2 p=vUv*2.0-1.0;
  p+=uPointer*uParallax*0.1;
  vec2 rp=vec2(p.x*uRot.x-p.y*uRot.y,p.x*uRot.y+p.y*uRot.x);
  vec2 q=vec2(rp.x*(uCanvas.x/uCanvas.y),rp.y);
  q/=max(uScale,0.0001);
  q/=0.5+0.2*dot(q,q);
  q+=0.2*cos(t)-7.56;
  vec2 toward=(uPointer-rp);
  q+=toward*uMouseInfluence*0.2;
  vec3 col=vec3(0.0); float a=1.0;
  vec2 s=q; vec3 sumCol=vec3(0.0); float cover=0.0;
  for(int i=0;i<MAX_COLORS;++i){
    if(i>=uColorCount)break;
    s-=0.01;
    vec2 r=sin(1.5*(s.yx*uFrequency)+2.0*cos(s*uFrequency));
    float m0=length(r+sin(5.0*r.y*uFrequency-3.0*t+float(i))/4.0);
    float kBelow=clamp(uWarpStrength,0.0,1.0);
    float kMix=pow(kBelow,0.3);
    float gain=1.0+max(uWarpStrength-1.0,0.0);
    vec2 disp=(r-s)*kBelow;
    vec2 warped=s+disp*gain;
    float m1=length(warped+sin(5.0*warped.y*uFrequency-3.0*t+float(i))/4.0);
    float m=mix(m0,m1,kMix);
    float w=1.0-exp(-6.0/exp(6.0*m));
    sumCol+=uColors[i]*w; cover=max(cover,w);
  }
  col=clamp(sumCol,0.0,1.0);
  a=uTransparent>0?cover:1.0;
  if(uNoise>0.0001){
    float n=fract(sin(dot(gl_FragCoord.xy+vec2(uTime),vec2(12.9898,78.233)))*43758.5453123);
    col+=(n-0.5)*uNoise; col=clamp(col,0.0,1.0);
  }
  vec3 rgb=(uTransparent>0)?col*a:col;
  gl_FragColor=vec4(rgb,a);
}`;
const VERT = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,1.0);}`;

function ColorBends({ colors = [], speed = 0.2, scale = 1.2, frequency = 1.8, warpStrength = 0.9, mouseInfluence = 0.7, parallax = 0.4, noise = 0.06, autoRotate = 0.15 }) {
  const ref = useRef(null);
  const matRef = useRef(null);
  const rafRef = useRef(null);
  const rotRef = useRef(45);
  const arRef = useRef(autoRotate);
  const ptRef = useRef(new THREE.Vector2(0, 0));
  const pcRef = useRef(new THREE.Vector2(0, 0));

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geo = new THREE.PlaneGeometry(2, 2);
    const uColorsArr = Array.from({ length: MAX_COLORS }, () => new THREE.Vector3(0, 0, 0));
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, premultipliedAlpha: true,
      uniforms: {
        uCanvas: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uSpeed: { value: speed },
        uRot: { value: new THREE.Vector2(1, 0) }, uColorCount: { value: 0 },
        uColors: { value: uColorsArr }, uTransparent: { value: 1 },
        uScale: { value: scale }, uFrequency: { value: frequency },
        uWarpStrength: { value: warpStrength }, uPointer: { value: new THREE.Vector2(0, 0) },
        uMouseInfluence: { value: mouseInfluence }, uParallax: { value: parallax }, uNoise: { value: noise },
      },
    });
    matRef.current = mat;
    scene.add(new THREE.Mesh(geo, mat));
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0, 0);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;';
    el.appendChild(renderer.domElement);

    const toVec3 = hex => {
      const h = hex.replace('#', '').trim();
      const v = h.length === 3 ? [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)] : [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
      return new THREE.Vector3(v[0] / 255, v[1] / 255, v[2] / 255);
    };
    const arr = (colors || []).filter(Boolean).slice(0, MAX_COLORS).map(toVec3);
    arr.forEach((v, i) => mat.uniforms.uColors.value[i].copy(v));
    mat.uniforms.uColorCount.value = arr.length;

    const handleResize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      mat.uniforms.uCanvas.value.set(w, h);
    };
    handleResize();
    const ro = new ResizeObserver(handleResize); ro.observe(el);

    const onMove = e => {
      const r = el.getBoundingClientRect();
      ptRef.current.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
    };
    window.addEventListener('mousemove', onMove, { passive: true });

    const clock = new THREE.Clock();
    const tick = () => {
      const dt = clock.getDelta(), elapsed = clock.elapsedTime;
      mat.uniforms.uTime.value = elapsed;
      const deg = (rotRef.current % 360) + arRef.current * elapsed;
      const rad = deg * Math.PI / 180;
      mat.uniforms.uRot.value.set(Math.cos(rad), Math.sin(rad));
      pcRef.current.lerp(ptRef.current, Math.min(1, dt * 8));
      mat.uniforms.uPointer.value.copy(pcRef.current);
      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafRef.current); ro.disconnect();
      window.removeEventListener('mousemove', onMove);
      renderer.dispose(); renderer.forceContextLoss();
      if (renderer.domElement.parentElement === el) el.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={ref} className="cb-fixed" />;
}

/* ============================================================
   ROTATING TEXT
============================================================ */
const RotatingText = forwardRef(({ texts, rotationInterval = 2200, mainClassName = '', elementLevelClassName = '' }, ref) => {
  const [idx, setIdx] = useState(0);
  const next = useCallback(() => setIdx(i => (i + 1) % texts.length), [texts.length]);
  useImperativeHandle(ref, () => ({ next }), [next]);
  useEffect(() => { const id = setInterval(next, rotationInterval); return () => clearInterval(id); }, [next, rotationInterval]);

  return (
    <motion.span className={mainClassName} layout>
      <AnimatePresence mode="wait">
        <motion.span key={idx}
          initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-110%', opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          style={{ display: 'inline-block' }}
        >
          {texts[idx].split('').map((ch, i) => (
            <motion.span key={i} className={elementLevelClassName}
              initial={{ y: '60%', opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring', damping: 26, stiffness: 300, delay: i * 0.025 }}
              style={{ display: 'inline-block', whiteSpace: 'pre' }}
            >{ch}</motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
});

/* ============================================================
   NAVBAR
============================================================ */
function Navbar({ onPlanRoute }) {
  return (
    <nav className="navbar">
      <div className="navbar-left">
        <div className="logo-icon" />
        <span className="logo-text">Metro<span className="gradient-text">Go</span></span>
      </div>
      <div className="navbar-right">
        <button className="nav-link" onClick={onPlanRoute}>Plan Route</button>
        <a href="#cities" className="nav-link">Cities</a>
        <a href="#" className="nav-link">Docs</a>
      </div>
    </nav>
  );
}

/* ============================================================
   LOGO SLIDER  (inline marquee)
============================================================ */
const LOGOS = [
  "Agra",
  "Ahmedabad",
  "Bangalore",
  "Chennai",
  "Delhi",
  "Hyderabad",
  "Jaipur",
  "Kanpur",
  "Kochi",
  "Kolkata",
  "Lucknow",
  "Mumbai",
  "Nagpur",
  "Navi Mumbai",
  "Pune"
];

function LogoSlider() {
  const doubled = [...LOGOS, ...LOGOS];
  return (
    <div className="logo-slider-section">
      <p className="logo-slider-label">Trusted in metro systems worldwide</p>
      <div className="logo-track-wrap">
        <div className="logo-track">
          {doubled.map((l, i) => <div key={i} className="logo-item">{l}</div>)}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   HERO SECTION
============================================================ */
function HeroSection({ onPlanRoute }) {
  return (
    <section className="hero-section">
      <div className="hero-content">
        <div className="section-label centered">Your Metro, Simplified</div>
        <h1>
          Navigate the Metro<br />
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            Like{' '}
            <span className="rotating-word-wrapper">
              <RotatingText
                texts={['Never Before', 'A Pro', 'Instantly', 'Smartly']}
                rotationInterval={2000}
                mainClassName="gradient-text"
                elementLevelClassName=""
              />
            </span>
          </span>
        </h1>
        <p className="hero-subtitle" style={{ marginTop: 20 }}>
          Just pick your city, type where you're headed, and go. No fuss, no guessing — just the best route, every time.
        </p>
        <div className="hero-cta-row">
          <LiquidMetalButton
            icon="🗺" size="lg" borderWidth={4} onClick={onPlanRoute}
            metalConfig={{ colorBack: '#1e0d4e', colorTint: '#7c3aed', speed: 0.5, repetition: 5, distortion: 0.2 }}
          >
            Plan Your Journey →
          </LiquidMetalButton>
        </div>
        <div className="stats-row">
          {[['15', 'Cities across India'], ['99.9%', 'Vercel uptime'], ['2,97,384', 'Total routes tested'], ['<1ms', 'Avg route time']].map(([n, l]) => (
            <div className="stat-item" key={l}>
              <div className="stat-number gradient-text">{n}</div>
              <div className="stat-label">{l}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   ROUTE FINDER — connected to MetroGo API
============================================================ */
const API_BASE = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:3000');

function RouteFinder({ onResult, sectionRef }) {
  const [cities, setCities]       = useState([]);
  const [city, setCity]           = useState('');
  const [stations, setStations]   = useState([]);
  const [from, setFrom]           = useState('');
  const [to, setTo]               = useState('');
  const [mode, setMode]           = useState('fastest');
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState(null);
  const [apiStatus, setApiStatus] = useState('checking');

  useEffect(() => {
    fetch(`${API_BASE}/api/cities`)
      .then(r => r.json())
      .then(data => {
        if (data.cities && data.cities.length) {
          setCities(data.cities);
          const def = data.cities.includes('delhi') ? 'delhi' : data.cities[0];
          setCity(def);
          setApiStatus('online');
        }
      })
      .catch(() => setApiStatus('offline'));
  }, []);

  useEffect(() => {
    if (!city) return;
    setFrom(''); setTo(''); setStations([]);
    fetch(`${API_BASE}/api/stations?city=${encodeURIComponent(city)}`)
      .then(r => r.json())
      .then(data => { if (data.stations) setStations(data.stations); })
      .catch(() => {});
  }, [city]);

  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const handleSwap = () => { setFrom(to); setTo(from); };

  const statusStyle = {
    online:   { bg: 'rgba(16,185,129,0.12)', br: 'rgba(16,185,129,0.3)',  cl: 'var(--accent-green)', dot: 'var(--accent-green)' },
    offline:  { bg: 'rgba(239,68,68,0.12)',  br: 'rgba(239,68,68,0.3)',   cl: '#f87171',             dot: '#ef4444' },
    checking: { bg: 'rgba(255,255,255,0.05)',br: 'rgba(255,255,255,0.1)', cl: 'var(--text-muted)',   dot: '#888' },
  }[apiStatus];

  const handleSubmit = async (e) => {
    e.preventDefault();
    const f = from.trim(), t = to.trim();
    if (!f || !t) { setError('Please enter both stations.'); return; }
    if (f.toLowerCase() === t.toLowerCase()) { setError('Source and destination must be different.'); return; }
    setLoading(true); setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/route`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city, from: f, to: t, mode }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) { setError(data.error || 'Route not found. Check station names.'); setLoading(false); return; }
      onResult(data);
    } catch { setError('Cannot reach MetroGo API. Make sure the backend is running on port 3000.'); }
    setLoading(false);
  };

  return (
    <section className="route-finder-section" ref={sectionRef}>
      <div className="route-finder-container">
        <div className="glass-card route-finder-card">
          <div className="route-finder-header">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 28 }}>
              <div>
                <div className="section-label">Route Planner</div>
                <h2>Plan Your Journey</h2>
              </div>
              <div
                title={apiStatus === 'online' ? 'Online' : apiStatus === 'offline' ? 'Offline' : 'Connecting…'}
                aria-label={apiStatus === 'online' ? 'Online' : apiStatus === 'offline' ? 'Offline' : 'Connecting'}
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: apiStatus === 'online' ? '#4ade80' : apiStatus === 'offline' ? '#ef4444' : '#888',
                  boxShadow: apiStatus === 'online'
                    ? '0 0 8px rgba(74, 222, 128, 0.7)'
                    : apiStatus === 'offline'
                    ? '0 0 8px rgba(239, 68, 68, 0.7)'
                    : 'none',
                  animation: apiStatus === 'online' ? 'pulse-dot 2s ease infinite' : 'none',
                  marginTop: 4,
                }}
              />
            </div>
          </div>
          <form className="route-finder-form" onSubmit={handleSubmit}>
            <div className="input-group">
              <label className="input-label">City</label>
              <div className="select-wrap">
                <select className="select-modern" value={city} onChange={e => { setCity(e.target.value); setFrom(''); setTo(''); }}>
                  {cities.length === 0
                    ? <option value="">Loading cities…</option>
                    : cities.map(c => <option key={c} value={c}>{cap(c)}</option>)
                  }
                </select>
              </div>
            </div>
            <div className="stations-row">
              <div className="input-group">
                <label className="input-label">From Station</label>
                <input list="rf-from" className="input-modern" placeholder={stations.length ? 'Type station name…' : 'Select a city first…'} value={from} onChange={e => setFrom(e.target.value)} autoComplete="off" required />
                <datalist id="rf-from">{stations.map(s => <option key={s} value={s} />)}</datalist>
              </div>
              <button type="button" className="swap-btn" onClick={handleSwap} title="Swap stations">⇄</button>
              <div className="input-group">
                <label className="input-label">To Station</label>
                <input list="rf-to" className="input-modern" placeholder={stations.length ? 'Type station name…' : 'Select a city first…'} value={to} onChange={e => setTo(e.target.value)} autoComplete="off" required />
                <datalist id="rf-to">{stations.map(s => <option key={s} value={s} />)}</datalist>
              </div>
            </div>
            <div className="input-group">
              <label className="input-label">Route Preference</label>
              <div className="select-wrap">
                <select className="select-modern" value={mode} onChange={e => setMode(e.target.value)}>
                  <option value="fastest">Fastest Route</option>
                  <option value="least_interchange">Fewest Changes</option>
                  <option value="cheapest">Cheapest Fare</option>
                </select>
              </div>
            </div>
            {stations.length > 0 && (
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: -8 }}>💡 {stations.length} stations loaded — start typing for autocomplete</p>
            )}
            {error && (
              <div style={{ padding: '11px 15px', borderRadius: 10, display: 'flex', gap: 8, alignItems: 'flex-start', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#fca5a5', fontSize: '0.84rem' }}>
                <span>⚠</span><span>{error}</span>
              </div>
            )}
            <LiquidMetalButton
              type="submit" disabled={loading || apiStatus === 'offline'} size="md" icon={loading ? '⏳' : '🔍'}
              metalConfig={{ colorBack: '#1e0d4e', colorTint: '#7c3aed', speed: 0.45, repetition: 5, distortion: 0.18 }}
              style={{ alignSelf: 'flex-start', minWidth: 170 }}
            >
              {loading ? 'Finding route…' : 'Find Route →'}
            </LiquidMetalButton>
          </form>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   ROUTE RESULTS — renders real MetroGo API response
============================================================ */
function RouteResults({ result, onBack }) {
  if (!result) return null;
  const cap      = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const route    = result.route     || [];
  const names    = result.lineNames || [];
  const colors   = result.colors   || [];
  const time     = result.travelTime?.display  || '—';
  const xfers    = result.transfers?.count     ?? 0;
  const dist     = result.totalDistance        || '—';
  const fare     = result.fare?.regularToken   || '—';
  const smart    = result.fare?.smartCard;
  const saving   = result.fare?.smartCardSaving;
  const modeMap  = { fastest: 'Fastest', least_interchange: 'Least Changes', cheapest: 'Cheapest' };
  const modeLabel= modeMap[result.mode] || result.mode || '';
  return (
    <section id="route-results" className="route-results-section">
      <div className="route-results-container">
        <div className="result-card">
          <div className="result-header">
            <div>
              <h3>{cap(result.from)} → {cap(result.to)}</h3>
              <p style={{ fontSize: '0.82rem', marginTop: 4, color: 'var(--text-muted)' }}>{cap(result.city)} Metro · {modeLabel} · {route.length} stations</p>
            </div>
            <span className="best-badge">Best Route</span>
          </div>
          <div className="result-stats">
            {[
              ['Duration', time,  '⏱'],
              ['Changes',  xfers, '🔄'],
              ['Distance', dist,  '📍'],
              ['Fare',     fare,  '💳'],
            ].map(([lbl, val, icon]) => (
              <div className="stat-box" key={lbl}>
                <div className="stat-box-label">{icon} {lbl}</div>
                <div className="stat-box-value">{val}</div>
              </div>
            ))}
          </div>
          {saving && (
            <div style={{ padding: '9px 14px', marginBottom: 16, borderRadius: 9, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', fontSize: '0.8rem', color: 'var(--accent-green)', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span>💸 {saving}</span>
              {smart && smart !== 'Not available' && <span style={{ opacity: 0.7 }}>· Smart Card: {smart}</span>}
            </div>
          )}
          {result.fare?.breakdown && (
            <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: -8, marginBottom: 16 }}>{result.fare.breakdown}</p>
          )}
          <div className="result-steps">
            <div className="result-steps-title">Journey Steps ({route.length} stations)</div>
            {route.map((station, i) => {
              const col      = colors[i] || 'var(--accent-violet)';
              const line     = names[i]  || '';
              const prevLine = names[i - 1];
              const isXfer   = i > 0 && line && prevLine && line !== prevLine;
              return (
                <div key={i}>
                  {isXfer && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 12px', margin: '2px 0 2px 24px', borderRadius: 6, fontSize: '0.74rem', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', color: 'var(--accent-gold)' }}>
                      🔄 Change to <strong>{line}</strong>
                    </div>
                  )}
                  <div className="station-step">
                    <div className="station-dot" style={{ background: col }} />
                    <div style={{ flex: 1 }}>
                      <div className="station-name">{cap(station)}</div>
                      <div className="station-line">{line}</div>
                    </div>
                    {i === 0 && <span style={{ fontSize: '0.68rem', color: 'var(--accent-green)', fontWeight: 700, letterSpacing: '0.06em' }}>BOARD</span>}
                    {i === route.length - 1 && <span style={{ fontSize: '0.68rem', color: 'var(--accent-gold)', fontWeight: 700, letterSpacing: '0.06em' }}>ALIGHT</span>}
                  </div>
                </div>
              );
            })}
          </div>
          {result.transfers?.stations?.length > 0 && (
            <div style={{ marginTop: 14, padding: '9px 14px', borderRadius: 9, background: 'rgba(6,182,212,0.07)', border: '1px solid rgba(6,182,212,0.18)', fontSize: '0.78rem', color: 'var(--accent-cyan)' }}>
              🔄 Interchange at: {result.transfers.stations.map(cap).join(' → ')}
            </div>
          )}
          <div style={{ marginTop: 20 }}>
            <LiquidMetalButton
              icon="←" size="sm" borderWidth={3} onClick={onBack}
              metalConfig={{ colorBack: '#0a1628', colorTint: '#06b6d4', speed: 0.3, repetition: 4, distortion: 0.1 }}
            >
              Plan Another Route
            </LiquidMetalButton>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   CITIES SECTION
============================================================ */
const CITY_TAGS = [
  "Agra",
  "Ahmedabad",
  "Bangalore",
  "Chennai",
  "Delhi",
  "Hyderabad",
  "Jaipur",
  "Kanpur",
  "Kochi",
  "Kolkata",
  "Lucknow",
  "Mumbai",
  "Nagpur",
  "Navi Mumbai",
  "Pune"
];
function CitiesSection() {
  return (
    <section id="cities" className="cities-section">
      <div className="cities-container">
        <div className="section-label centered">Indian Metro Network</div>
        <h2>Connected Metros</h2>
        <p>Smart routing coverage across India's metropolitan transit systems.</p>
        <div className="cities-grid">
          {CITY_TAGS.map((c, i) => <div key={i} className="city-tag">{c}</div>)}
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   FOOTER
============================================================ */
function Footer() {
  const footerColumns = [
    {
      title: 'Product',
      links: [
        { label: 'Features', href: '#cities' },
        { label: 'Repository', href: 'https://github.com/SaimanSaxena1555/MetroG0-2.2.1', external: true },
      ],
    },
    {
      title: 'Resources',
      links: [
        { label: 'React Bits (Components)', href: 'https://reactbits.dev/', external: true },
        { label: 'VengenceUI (Components)', href: 'https://www.vengenceui.com/components', external: true },
        { label: 'Metro Data (Wikipedia)', href: 'https://en.wikipedia.org/wiki/Delhi_Metro', external: true },
      ],
    },
    {
      title: 'Comparison',
      links: [
        { label: 'MetroGo vs Official (PDF)', href: '/MetroGo_vs_Official_Comparison.pdf', external: true },
        { label: 'Benchmark & Test Report', href: '/benchmark_report.html', external: true },
      ],
    },
  ];

  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <h4>Metro<span className="gradient-text">Go</span></h4>
          <p>
            Developed by a solo dev —{' '}
            <a
              href="https://www.linkedin.com/in/saiman-saxena-907489214/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Saiman Saxena
            </a>
          </p>
        </div>
        <div className="footer-links">
          {footerColumns.map((col) => (
            <div key={col.title}>
              <h5>{col.title}</h5>
              <ul>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      {...(l.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="footer-copyright">© 2026 MetroGo — Built by Saiman Saxena</div>
    </footer>
  );
}

/* ============================================================
   GLASS DOCK
============================================================ */
function GlassDock({ onPlanRoute }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [direction, setDirection] = useState(0);

  const items = [
    { id: 'home', label: 'Home', icon: '🏠', onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
    { id: 'route', label: 'Route', icon: '🗺', onClick: onPlanRoute },
    { id: 'cities', label: 'Cities', icon: '🌆', onClick: () => document.getElementById('cities')?.scrollIntoView({ behavior: 'smooth' }) },
    { id: 'github', label: 'GitHub', icon: '🐙', href: 'https://github.com' },
    { id: 'mail', label: 'Contact', icon: '✉️', href: 'mailto:hello@metrogo.com' },
  ];

  const handleMouseEnter = (index) => {
    if (hoveredIndex !== null && index !== hoveredIndex) {
      setDirection(index > hoveredIndex ? 1 : -1);
    }
    setHoveredIndex(index);
  };

  const getTooltipPosition = (index) => index * 52 + 12;

  return (
    <div className="dock-fixed">
      <div
        style={{
          position: 'relative', display: 'flex', gap: 16, alignItems: 'center',
          padding: '12px 24px', borderRadius: 20,
          background: 'rgba(11,14,20,0.75)',
          backdropFilter: 'blur(24px)',
          border: '1px solid rgba(255,255,255,0.12)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(124,58,237,0.1)',
        }}
        onMouseLeave={() => { setHoveredIndex(null); setDirection(0); }}
      >
        {/* Tooltip */}
        <AnimatePresence>
          {hoveredIndex !== null && (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: -56, x: getTooltipPosition(hoveredIndex) }}
              exit={{ opacity: 0, scale: 0.92, y: 12 }}
              transition={{ type: 'spring', stiffness: 120, damping: 18 }}
              style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', zIndex: 30 }}
            >
              <div style={{
                padding: '5px 14px', borderRadius: 8,
                background: 'rgba(255,255,255,0.1)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255,255,255,0.18)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                minWidth: 80, display: 'flex', alignItems: 'center', justifyContent: 'center',
                overflow: 'hidden', height: 28,
              }}>
                <AnimatePresence mode="popLayout" custom={direction}>
                  <motion.span
                    key={items[hoveredIndex].label}
                    custom={direction}
                    initial={{ x: direction > 0 ? 35 : -35, opacity: 0, filter: 'blur(6px)' }}
                    animate={{ x: 0, opacity: 1, filter: 'blur(0px)' }}
                    exit={{ x: direction > 0 ? -35 : 35, opacity: 0, filter: 'blur(6px)' }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    style={{ fontSize: 12, fontWeight: 500, color: '#e2e4f0', whiteSpace: 'nowrap' }}
                  >
                    {items[hoveredIndex].label}
                  </motion.span>
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Items */}
        {items.map((item, index) => {
          const isHovered = hoveredIndex === index;
          const handleClick = () => {
            if (item.onClick) item.onClick();
            else if (item.href) window.open(item.href, '_blank');
          };
          return (
            <div
              key={item.id}
              onMouseEnter={() => handleMouseEnter(index)}
              onClick={handleClick}
              style={{ position: 'relative', width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
            >
              <motion.div
                whileTap={{ scale: 0.92 }}
                animate={{ scale: isHovered ? 1.25 : 1, y: isHovered ? -4 : 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}
              >
                <span style={{ fontSize: 22, lineHeight: 1 }}>{item.icon}</span>
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================
   APP ROOT
============================================================ */
export default function App() {
  const [result, setResult] = useState(null);
  const routeRef = useRef(null);

  const scrollToRoute = () => routeRef.current?.scrollIntoView({ behavior: 'smooth' });

  const handleResult = (r) => {
    setResult(r);
    setTimeout(() => document.getElementById('route-results')?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  return (
    <>
      <style>{css}</style>
      <ColorBends
        colors={['#0066ff', '#8b5cf6', '#06b6d4', '#f59e0b', '#ec4899', '#10b981']}
        speed={0.18} scale={1.2} frequency={1.8} warpStrength={0.9}
        mouseInfluence={0.7} parallax={0.4} noise={0.06} autoRotate={0.12}
      />
      <div className="content-layer">
        <Navbar onPlanRoute={scrollToRoute} />
        <HeroSection onPlanRoute={scrollToRoute} />
        <LogoSlider />
        {!result
          ? <RouteFinder onResult={handleResult} sectionRef={routeRef} />
          : <RouteResults result={result} onBack={() => setResult(null)} />
        }
        <CitiesSection />
        <Footer />
        <GlassDock onPlanRoute={scrollToRoute} />
      </div>
    </>
  );
}