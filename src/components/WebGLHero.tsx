'use client';

import { useEffect, useRef } from 'react';

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec2 u_res;

float wave(vec2 p, float t, float freq, float amp) {
  return sin(p.x * freq + t) * cos(p.y * (freq * 0.7) - t * 0.6) * amp;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  float t = u_time * 0.35;
  vec2 m = (u_mouse - 0.5) * 0.35;

  float field =
    wave(p + m, t, 2.4, 0.38) +
    wave(p * 1.45 - m * 0.5, t * 1.15, 3.6, 0.24) +
    wave(vec2(p.y, -p.x), t * 0.75, 2.1, 0.20);

  float band = smoothstep(-0.32, 0.58, field + (1.0 - uv.y) * 0.42);
  float ribbon = smoothstep(0.08, 0.0, abs(field - 0.14));
  float glow = smoothstep(0.75, 0.0, length(p - m * 0.85 - vec2(0.24, 0.05)));

  vec3 dayWhite = vec3(0.985, 0.992, 1.0);
  vec3 skyMist  = vec3(0.875, 0.928, 1.0);
  vec3 aecsTint = vec3(0.680, 0.815, 0.996);
  vec3 accentGlow = vec3(0.133, 0.357, 0.906);

  vec3 col = mix(dayWhite, skyMist, band);
  col = mix(col, aecsTint, smoothstep(0.12, 0.82, field + 0.38) * 0.72);
  col = mix(col, accentGlow, ribbon * 0.16 + glow * 0.22);

  gl_FragColor = vec4(col, 1.0);
}
`;

function draw2dFallback(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = (canvas.width = Math.max(1, canvas.clientWidth));
  const h = (canvas.height = Math.max(1, canvas.clientHeight));
  const grad = ctx.createRadialGradient(w * 0.72, h * 0.38, 20, w * 0.65, h * 0.45, Math.max(w, h) * 0.75);
  grad.addColorStop(0, 'rgba(34, 91, 231, 0.16)');
  grad.addColorStop(0.45, 'rgba(147, 197, 253, 0.24)');
  grad.addColorStop(1, '#f8fbff');
  ctx.fillStyle = '#f8fbff';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

export function WebGLHero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw2dFallback(canvas);
      return;
    }

    const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'low-power' });
    if (!gl) {
      draw2dFallback(canvas);
      return;
    }

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    const timeLoc = gl.getUniformLocation(prog, 'u_time');
    const mouseLoc = gl.getUniformLocation(prog, 'u_mouse');
    const resLoc = gl.getUniformLocation(prog, 'u_res');

    let raf = 0;
    let mx = 0.65;
    let my = 0.45;
    let tx = mx;
    let ty = my;
    const start = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      tx = (e.clientX - rect.left) / rect.width;
      ty = 1 - (e.clientY - rect.top) / rect.height;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });

    const render = (now: number) => {
      mx += (tx - mx) * 0.05;
      my += (ty - my) * 0.05;
      gl.useProgram(prog);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(timeLoc, (now - start) / 1000);
      gl.uniform2f(mouseLoc, mx, my);
      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="webglCanvas"
      style={{ display: 'block', width: '100%', height: '100%' }}
      aria-hidden="true"
    />
  );
}
