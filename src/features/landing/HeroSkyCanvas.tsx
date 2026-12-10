'use client';

import { useEffect, useRef } from 'react';

const VERTEX_SRC = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SRC = `
precision mediump float;
uniform float u_time;
uniform vec2 u_res;
void main() {
  vec2 uv = gl_FragCoord.xy / max(u_res, vec2(1.0));
  float wave = 0.48 + 0.08 * sin(uv.x * 4.5 + u_time * 0.28) + 0.04 * cos(uv.x * 9.0 - u_time * 0.18);
  float glow = smoothstep(wave - 0.24, wave + 0.26, uv.y) * (1.0 - smoothstep(wave + 0.05, wave + 0.48, uv.y));
  vec3 night = vec3(0.008, 0.024, 0.095);
  vec3 cobalt = vec3(0.18, 0.40, 0.85);
  gl_FragColor = vec4(mix(night, cobalt, glow * 0.65), 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createSkyProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SRC);
  if (!vs || !fs) {
    return null;
  }
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function initWebGlScene(canvas: HTMLCanvasElement): {
  readonly drawFrame: (seconds: number) => void;
  readonly dispose: () => void;
} | null {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
  if (!gl) {
    return null;
  }
  const program = createSkyProgram(gl);
  if (!program) {
    return null;
  }
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.useProgram(program);
  const posLoc = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
  const timeLoc = gl.getUniformLocation(program, 'u_time');
  const resLoc = gl.getUniformLocation(program, 'u_res');

  return {
    drawFrame: (seconds: number) => {
      const w = canvas.clientWidth || 800;
      const h = canvas.clientHeight || 420;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(timeLoc, seconds);
      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose: () => {
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

export function HeroSkyCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }
    const reduced =
      typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = initWebGlScene(canvas);
    if (!scene) {
      return undefined;
    }
    scene.drawFrame(0);
    if (reduced) {
      return () => {
        scene.dispose();
      };
    }

    let rafId = 0;
    let visible = true;
    const startMs = performance.now();
    const loop = (nowMs: number) => {
      if (visible) {
        scene.drawFrame((nowMs - startMs) / 1000);
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    const observer =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver((entries) => {
            visible = Boolean(entries[0]?.isIntersecting);
          })
        : null;
    observer?.observe(canvas);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      scene.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />;
}
