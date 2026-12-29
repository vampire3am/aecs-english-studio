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
uniform float u_dawn;
uniform float u_scroll;
uniform vec2 u_mouse;
uniform vec2 u_res;

float wave(vec2 p, float t, float freq, float amp) {
  return sin(p.x * freq + t) * cos(p.y * (freq * 0.72) - t * 0.55) * amp;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  float t = u_time * 0.32;
  vec2 m = (u_mouse - 0.5) * 0.38;

  float field =
    wave(p + m + vec2(0.0, u_scroll * 0.25), t, 2.3, 0.36) +
    wave(p * 1.4 - m * 0.5, t * 1.12, 3.4, 0.24) +
    wave(vec2(p.y, -p.x), t * 0.7, 2.0, 0.18);

  float band = smoothstep(-0.35, 0.62, field + (1.0 - uv.y) * 0.45);
  float ribbon = smoothstep(0.075, 0.0, abs(field - 0.12));
  float glow = smoothstep(0.78, 0.0, length(p - m * 0.8 - vec2(0.28, 0.08)));

  /* Night palette -> turns smoothly into clean daylight */
  vec3 nightDeep = vec3(0.062, 0.125, 0.285);
  vec3 nightHorizon = vec3(0.145, 0.310, 0.675);
  vec3 nightCol = mix(nightDeep, nightHorizon, smoothstep(0.0, 1.0, band + glow * 0.35));

  vec3 dayWhite = vec3(0.988, 0.994, 1.0);
  vec3 dayMist  = vec3(0.885, 0.935, 1.0);
  vec3 aecsSky  = vec3(0.705, 0.835, 0.998);
  vec3 accentBlue = vec3(0.133, 0.357, 0.906);

  vec3 dayCol = mix(dayWhite, dayMist, band);
  dayCol = mix(dayCol, aecsSky, smoothstep(0.15, 0.82, field + 0.35) * 0.68);
  dayCol = mix(dayCol, accentBlue, ribbon * 0.15 + glow * 0.20);

  vec3 col = mix(nightCol, dayCol, u_dawn);
  gl_FragColor = vec4(col, 1.0);
}
`;

function draw2dFallback(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = (canvas.width = Math.max(1, canvas.clientWidth));
  const h = (canvas.height = Math.max(1, canvas.clientHeight));
  const grad = ctx.createRadialGradient(
    w * 0.72,
    h * 0.38,
    24,
    w * 0.65,
    h * 0.45,
    Math.max(w, h) * 0.78,
  );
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

    const gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: false,
      powerPreference: 'low-power',
    });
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
    const dawnLoc = gl.getUniformLocation(prog, 'u_dawn');
    const scrollLoc = gl.getUniformLocation(prog, 'u_scroll');
    const mouseLoc = gl.getUniformLocation(prog, 'u_mouse');
    const resLoc = gl.getUniformLocation(prog, 'u_res');

    let raf = 0;
    let mx = 0.68;
    let my = 0.48;
    let tx = mx;
    let ty = my;
    let scrollFactor = 0;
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

    const onScroll = () => {
      scrollFactor = Math.min(1, window.scrollY / 600);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    const render = (now: number) => {
      const elapsed = (now - start) / 1000;
      /* Turn night into day smoothly over the opening 1.3s */
      const p = Math.min(1, elapsed / 1.3);
      const dawn = 1 - Math.pow(1 - p, 3);
      mx += (tx - mx) * 0.055;
      my += (ty - my) * 0.055;

      gl.useProgram(prog);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(timeLoc, elapsed);
      gl.uniform1f(dawnLoc, dawn);
      gl.uniform1f(scrollLoc, scrollFactor);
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
      window.removeEventListener('scroll', onScroll);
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
