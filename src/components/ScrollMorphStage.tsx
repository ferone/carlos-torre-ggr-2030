import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, ChevronRight, Layers, Sparkles } from 'lucide-react';
import { MORPH_STAGES } from '../data/campaignData';

interface ScrollMorphStageProps {
  brandName: string;
  sponsorLogoDataUrl?: string | null;
  onSelectBrandClick?: () => void;
}

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  vUv.y = 1.0 - vUv.y;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

/**
 * 2.5D Stereoscopic Depth-Parallax + Volumetric Blueprint Scan & Ocean-Refraction Shader:
 * Strictly avoids undefined GLSL ES 1.00 pow(negative, y) calls so real GPUs (Metal/Vulkan/D3D11)
 * never produce NaN pixels.
 */
const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform float uMix;
uniform float uGlobalProgress;
uniform float uTime;
uniform float uVelocity;
uniform float uIsOceanPhase;
uniform vec2 uPointer;
uniform vec2 uResolution;
uniform vec2 uImgSize;
varying vec2 vUv;

vec2 coverUv(vec2 uv, vec2 res, vec2 img) {
  float resRatio = res.x / max(res.y, 1.0);
  float imgRatio = img.x / max(img.y, 1.0);
  vec2 scale = resRatio > imgRatio
    ? vec2(1.0, imgRatio / resRatio)
    : vec2(resRatio / imgRatio, 1.0);
  return (uv - 0.5) * scale + 0.5;
}

void main() {
  float m = clamp(uMix, 0.0, 1.0);

  // Subtle dolly zoom + momentary optical lens punch right in the heart of each transition
  float transPeak = sin(m * 3.14159);
  float zoom = 1.0 + uGlobalProgress * 0.065 + transPeak * 0.018;

  // Procedural 2.5D depth profile without pow(negative, y)
  float dx = (vUv.x - 0.52) * 1.9;
  float centerMask = exp(-(dx * dx)) * smoothstep(0.08, 0.88, vUv.y);
  float depthWeight = mix(0.25, 1.0, clamp(centerMask + smoothstep(0.55, 1.0, vUv.y) * 0.55, 0.0, 1.0));

  vec2 parallaxOffset = uPointer * 0.018 * depthWeight;
  vec2 centered = (vUv - 0.5) / zoom + 0.5 + parallaxOffset;
  vec2 uv = coverUv(centered, uResolution, uImgSize);

  // Directional transition axis (diagonal stern-to-bow sweep with organic swell curvature)
  float waveRipple = sin(uv.y * 14.0 - uTime * 2.2) * 0.018 * uIsOceanPhase;
  float sweepCoord = uv.x * 0.72 + (1.0 - uv.y) * 0.28 + waveRipple;

  float edgeSoft = mix(0.15, 0.22, uIsOceanPhase);
  float waveFront = smoothstep(m - edgeSoft, m + edgeSoft, sweepCoord);
  float blend = smoothstep(0.0, 1.0, mix(1.0 - waveFront, m, 0.42));

  // Optical displacement along the active wavefront + scroll momentum stretch (squared without pow)
  float db = sweepCoord - m;
  float band = exp(-(db * db) * 60.0) * transPeak;
  float dispAmp = 0.015 + clamp(abs(uVelocity) * 0.03, 0.0, 0.018);
  vec2 dispA = vec2(band * dispAmp, band * 0.006);
  vec2 dispB = vec2(-band * dispAmp, -band * 0.006);

  // Subtle chromatic edge shimmer on ocean storm phases
  vec2 chroma = vec2(0.0022 * band * uIsOceanPhase, 0.0);
  vec4 colA = vec4(
    texture2D(uTexA, clamp(uv + dispA + chroma, 0.001, 0.999)).r,
    texture2D(uTexA, clamp(uv + dispA, 0.001, 0.999)).g,
    texture2D(uTexA, clamp(uv + dispA - chroma, 0.001, 0.999)).b,
    1.0
  );
  vec4 colB = vec4(
    texture2D(uTexB, clamp(uv + dispB + chroma, 0.001, 0.999)).r,
    texture2D(uTexB, clamp(uv + dispB, 0.001, 0.999)).g,
    texture2D(uTexB, clamp(uv + dispB - chroma, 0.001, 0.999)).b,
    1.0
  );
  vec4 mixed = mix(colA, colB, blend);

  // Fine architectural blueprint grid lines revealed briefly along the drydock scan wavefront
  float gx = abs(fract(uv.x * 32.0) - 0.5);
  float gy = abs(fract(uv.y * 18.0) - 0.5);
  float gridLine = (1.0 - smoothstep(0.0, 0.04, min(gx, gy))) * (1.0 - uIsOceanPhase);

  vec3 brassWave = vec3(0.94, 0.79, 0.49) * band * (0.24 + gridLine * 0.42);
  vec3 oceanFlare = vec3(0.95, 0.65, 0.38) * band * uIsOceanPhase * 0.16;

  gl_FragColor = vec4(mixed.rgb + brassWave + oceanFlare, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function ScrollMorphStage({
  brandName,
  sponsorLogoDataUrl,
  onSelectBrandClick,
}: ScrollMorphStageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);

  const progressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });

  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [stageBlend, setStageBlend] = useState(0);
  const [imagesReady, setImagesReady] = useState(false);
  const [webglReady, setWebglReady] = useState(false);

  const jumpToStage = useCallback((idx: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const sectionTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetProgress = idx / (MORPH_STAGES.length - 1);
    window.scrollTo({
      top: sectionTop + targetProgress * scrollable,
      behavior: 'smooth',
    });
  }, []);

  useEffect(() => {
    let rafId = 0;
    let isDisposed = false;
    let contextLost = false;
    let reportedWebglReady = false;

    const loadedImages: HTMLImageElement[] = [];
    let loadedCount = 0;

    let gl: WebGLRenderingContext | null = null;
    let program: WebGLProgram | null = null;
    const textures: WebGLTexture[] = [];
    let uMixLoc: WebGLUniformLocation | null = null;
    let uGlobalLoc: WebGLUniformLocation | null = null;
    let uTimeLoc: WebGLUniformLocation | null = null;
    let uVelLoc: WebGLUniformLocation | null = null;
    let uOceanLoc: WebGLUniformLocation | null = null;
    let uPtrLoc: WebGLUniformLocation | null = null;
    let uResLoc: WebGLUniformLocation | null = null;
    let uImgLoc: WebGLUniformLocation | null = null;
    let uTexALoc: WebGLUniformLocation | null = null;
    let uTexBLoc: WebGLUniformLocation | null = null;
    let buffer: WebGLBuffer | null = null;

    const canvas = canvasRef.current;
    const pCanvas = particleCanvasRef.current;
    const pCtx = pCanvas ? pCanvas.getContext('2d') : null;
    if (!canvas) return;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      reportedWebglReady = false;
      setWebglReady(false);
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    try {
      gl = canvas.getContext('webgl', {
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      gl = null;
    }

    if (gl) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      if (vs && fs) {
        program = gl.createProgram();
        if (program) {
          gl.attachShader(program, vs);
          gl.attachShader(program, fs);
          gl.linkProgram(program);
          if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            program = null;
          }
        }
      }
      if (program) {
        gl.useProgram(program);
        buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
          gl.STATIC_DRAW
        );
        const posLoc = gl.getAttribLocation(program, 'aPosition');
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        uTexALoc = gl.getUniformLocation(program, 'uTexA');
        uTexBLoc = gl.getUniformLocation(program, 'uTexB');
        uMixLoc = gl.getUniformLocation(program, 'uMix');
        uGlobalLoc = gl.getUniformLocation(program, 'uGlobalProgress');
        uTimeLoc = gl.getUniformLocation(program, 'uTime');
        uVelLoc = gl.getUniformLocation(program, 'uVelocity');
        uOceanLoc = gl.getUniformLocation(program, 'uIsOceanPhase');
        uPtrLoc = gl.getUniformLocation(program, 'uPointer');
        uResLoc = gl.getUniformLocation(program, 'uResolution');
        uImgLoc = gl.getUniformLocation(program, 'uImgSize');
      } else {
        gl = null;
      }
    }

    const uploadTexture = (img: HTMLImageElement, index: number) => {
      if (!gl || isDisposed || contextLost) return;
      const tex = gl.createTexture();
      if (!tex) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      textures[index] = tex;
    };

    MORPH_STAGES.forEach((stage, i) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (isDisposed) return;
        uploadTexture(img, i);
        loadedCount += 1;
        if (loadedCount === MORPH_STAGES.length) {
          setImagesReady(true);
        }
      };
      img.src = stage.image;
      loadedImages[i] = img;
    });

    // Subtle ambient particles (golden shipyard motes -> ocean spray streaks)
    const particles = Array.from({ length: 34 }, (_, idx) => ({
      x: ((idx * 73) % 100) / 100,
      y: ((idx * 37) % 100) / 100,
      speed: 0.04 + ((idx * 13) % 10) * 0.008,
      size: 1 + (idx % 3) * 0.8,
      alpha: 0.14 + (idx % 5) * 0.06,
    }));

    const handleScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = -rect.top / total;
      progressRef.current = Math.min(1, Math.max(0, raw));
    };

    const handleMouseMove = (e: MouseEvent) => {
      pointerTargetRef.current.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerTargetRef.current.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };

    const handleResize = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (pCanvas) {
        pCanvas.width = canvas.clientWidth;
        pCanvas.height = canvas.clientHeight;
      }
      if (gl && !contextLost) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    };

    handleResize();
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    let lastStageReported = -1;
    let lastPctReported = -1;
    const startTime = performance.now();
    let prevTime = startTime;
    let prevSmooth = 0;

    const tick = (now: number) => {
      if (isDisposed) return;

      const dt = Math.min(0.25, Math.max(0.008, (now - prevTime) / 1000));
      prevTime = now;
      const damp = 1 - Math.exp(-dt * 10);

      const elapsed = (now - startTime) / 1000;
      smoothProgressRef.current += (progressRef.current - smoothProgressRef.current) * damp;
      const p = smoothProgressRef.current;
      const velocity = p - prevSmooth;
      prevSmooth = p;

      pointerCurrentRef.current.x += (pointerTargetRef.current.x - pointerCurrentRef.current.x) * damp;
      pointerCurrentRef.current.y += (pointerTargetRef.current.y - pointerCurrentRef.current.y) * damp;

      const segments = MORPH_STAGES.length - 1;
      const scaled = p * segments;
      const idxA = Math.min(segments - 1, Math.floor(scaled));
      const idxB = Math.min(segments, idxA + 1);
      const localMix = scaled - idxA;
      const isOceanPhase = Math.min(1, Math.max(0, (scaled - 2.6) / 1.2));

      const displayIdx = Math.min(MORPH_STAGES.length - 1, Math.round(scaled));
      if (displayIdx !== lastStageReported) {
        lastStageReported = displayIdx;
        setActiveStageIdx(displayIdx);
      }
      const pct = Math.round(p * 100);
      if (pct !== lastPctReported) {
        lastPctReported = pct;
        setStageBlend(p);
      }

      const texA = textures[idxA];
      const texB = textures[idxB];
      if (gl && program && !contextLost && texA) {
        const imgA = loadedImages[idxA];
        const activeTexB = texB || texA;
        const effectiveMix = texB ? localMix : 0.0;

        gl.useProgram(program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texA);
        gl.uniform1i(uTexALoc, 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, activeTexB);
        gl.uniform1i(uTexBLoc, 1);

        gl.uniform1f(uMixLoc, effectiveMix);
        gl.uniform1f(uGlobalLoc, p);
        gl.uniform1f(uTimeLoc, elapsed);
        gl.uniform1f(uVelLoc, velocity);
        gl.uniform1f(uOceanLoc, isOceanPhase);
        gl.uniform2f(uPtrLoc, pointerCurrentRef.current.x, pointerCurrentRef.current.y);
        gl.uniform2f(uResLoc, canvas.width, canvas.height);
        gl.uniform2f(uImgLoc, imgA?.naturalWidth || 1344, imgA?.naturalHeight || 756);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        if (!reportedWebglReady && gl.getError() === gl.NO_ERROR) {
          reportedWebglReady = true;
          setWebglReady(true);
        }
      }

      // Living Ambient Particle Pass
      if (pCanvas && pCtx) {
        const pw = pCanvas.width;
        const ph = pCanvas.height;
        pCtx.clearRect(0, 0, pw, ph);
        for (const pt of particles) {
          pt.x = (pt.x - pt.speed * (0.002 + isOceanPhase * 0.008) + 1) % 1;
          pt.y = (pt.y + pt.speed * (isOceanPhase > 0.4 ? 0.0015 : -0.0008) + 1) % 1;
          const px = pt.x * pw;
          const py = pt.y * ph;
          if (isOceanPhase > 0.5) {
            pCtx.strokeStyle = `rgba(225, 238, 250, ${pt.alpha * 0.7})`;
            pCtx.lineWidth = pt.size * 0.65;
            pCtx.beginPath();
            pCtx.moveTo(px, py);
            pCtx.lineTo(px + 12, py - 2);
            pCtx.stroke();
          } else {
            pCtx.fillStyle = `rgba(240, 201, 126, ${pt.alpha})`;
            pCtx.beginPath();
            pCtx.arc(px, py, pt.size, 0, Math.PI * 2);
            pCtx.fill();
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (gl) {
        textures.forEach((t) => t && gl?.deleteTexture(t));
        if (buffer) gl.deleteBuffer(buffer);
        if (program) gl.deleteProgram(program);
      }
    };
  }, []);

  const currentStage = MORPH_STAGES[activeStageIdx] || MORPH_STAGES[0];
  const displayBrand = brandName.trim() || 'YOUR BRAND';

  // Compute native <img> crossfade fallback indices & blend from stageBlend (0..1)
  const segments = MORPH_STAGES.length - 1;
  const scaled = Math.min(segments, Math.max(0, stageBlend * segments));
  const fallbackIdxA = Math.min(segments - 1, Math.floor(scaled));
  const fallbackIdxB = Math.min(segments, fallbackIdxA + 1);
  const fallbackMix = scaled - fallbackIdxA;
  const fallbackScale = 1 + stageBlend * 0.06;

  return (
    <section
      id="morph-journey"
      ref={sectionRef}
      className="relative h-[500vh] bg-[#040B14] border-t border-white/5"
    >
      {/* Sticky Full-Screen 2.5D WebGL Video-Morph Stage */}
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Resilient Native <img> Underlay: immediate first-paint visibility + zero-failure fallback */}
        <div
          className="absolute inset-0 pointer-events-none select-none overflow-hidden"
          aria-hidden={webglReady}
        >
          <img
            src={MORPH_STAGES[fallbackIdxA].image}
            alt={MORPH_STAGES[fallbackIdxA].title}
            loading="eager"
            fetchPriority={fallbackIdxA === 0 ? 'high' : 'auto'}
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-center will-change-transform"
            style={{ transform: `scale(${fallbackScale.toFixed(4)})` }}
          />
          {fallbackIdxB !== fallbackIdxA && (
            <img
              src={MORPH_STAGES[fallbackIdxB].image}
              alt={MORPH_STAGES[fallbackIdxB].title}
              loading="eager"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover object-center will-change-transform"
              style={{
                opacity: fallbackMix,
                transform: `scale(${fallbackScale.toFixed(4)})`,
              }}
            />
          )}
        </div>

        {/* Hardware-Safe WebGL Shader Canvas (fades in only after verified clean draw) */}
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 w-full h-full block transition-opacity duration-300 ${
            webglReady ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          aria-label={`Interactive yacht build stage: ${currentStage.title}`}
        />
        <canvas
          ref={particleCanvasRef}
          className="absolute inset-0 w-full h-full block pointer-events-none"
        />

        {/* Editorial Atmospheric Vignettes */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#040B14] via-[#040B14]/15 to-[#040B14]/65 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#040B14]/78 via-transparent to-[#040B14]/38 pointer-events-none" />

        {/* Top Bar inside Sticky Stage */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-22 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#040B14]/80 border border-[#D4A253]/35 backdrop-blur-md">
            <Layers className="w-3.5 h-3.5 text-[#D4A253]" />
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#F0C97E]">
              2.5D Depth Morph · {currentStage.code}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-3 px-4 py-1.5 rounded-full bg-[#040B14]/80 border border-white/10 backdrop-blur-md">
            <span className="font-mono-tech text-[11px] text-[#9CB0C9]">{currentStage.nauticalMilestone}</span>
            <span className="font-mono-tech text-[11px] text-[#D4A253]">
              {Math.round(stageBlend * 100)}%
            </span>
          </div>
        </div>

        {/* Right Side Vertical Step Scrubber (Desktop) */}
        <div className="hidden md:flex flex-col gap-3 absolute right-6 lg:right-10 top-1/2 -translate-y-1/2 z-20">
          {MORPH_STAGES.map((stage, idx) => {
            const active = idx === activeStageIdx;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => jumpToStage(idx)}
                className="group flex items-center justify-end gap-3 cursor-pointer"
                aria-label={`Jump to stage ${stage.id}: ${stage.title}`}
              >
                <span
                  className={`font-mono-tech text-[11px] tracking-wider px-2.5 py-1 rounded-full backdrop-blur-md transition-opacity duration-150 ${
                    active
                      ? 'bg-[#D4A253] text-[#040B14] font-semibold opacity-100'
                      : 'bg-[#040B14]/75 text-[#9CB0C9] opacity-0 group-hover:opacity-100 border border-white/10'
                  }`}
                >
                  {stage.code.split('/')[0].trim()} · {stage.title}
                </span>
                <span
                  className={`block rounded-full transition-all duration-200 ${
                    active
                      ? 'w-3.5 h-3.5 bg-[#F0C97E] shadow-[0_0_12px_rgba(240,201,126,0.9)]'
                      : 'w-2 h-2 bg-white/35 group-hover:bg-[#D4A253]'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Sleek Unobstructive Narrative Card */}
        <div className="absolute inset-x-0 bottom-0 z-10 pb-6 sm:pb-9">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="max-w-md rounded-3xl bg-[#040B14]/82 border border-[#D4A253]/25 backdrop-blur-xl p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="font-mono-tech text-[10px] sm:text-[11px] tracking-[0.18em] text-[#E85D2A] uppercase font-semibold">
                  {currentStage.tag}
                </span>
                {!imagesReady && (
                  <span className="font-mono-tech text-[10px] text-[#9CB0C9] animate-pulse">
                    · Loading HD plates…
                  </span>
                )}
              </div>

              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA] leading-[1.04]">
                {currentStage.title}
              </h2>
              <p className="mt-1 text-xs sm:text-sm font-medium text-[#F0C97E]">{currentStage.subtitle}</p>
              <p className="mt-2.5 text-xs sm:text-sm text-[#9CB0C9] leading-relaxed">{currentStage.description}</p>

              {/* Dynamic Sponsor Overlay Pill at Stage 4+ */}
              {activeStageIdx >= 3 && (
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl bg-[#0E1E33]/85 border border-[#D4A253]/40 px-3 py-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {sponsorLogoDataUrl ? (
                      <img
                        src={sponsorLogoDataUrl}
                        alt=""
                        className="w-5 h-5 object-contain rounded shrink-0 bg-white/10 p-0.5"
                      />
                    ) : (
                      <Award className="w-4 h-4 text-[#F0C97E] shrink-0" />
                    )}
                    <span className="font-mono-tech text-[10px] sm:text-xs text-[#F4F1EA] truncate">
                      <strong className="text-[#F0C97E]">{displayBrand}</strong> – GGR 2030
                    </span>
                  </div>
                  {onSelectBrandClick && (
                    <button
                      type="button"
                      onClick={onSelectBrandClick}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D4A253] hover:text-[#F0C97E] cursor-pointer shrink-0"
                    >
                      Customize in 3D <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {currentStage.specs.map((spec) => (
                  <span
                    key={spec}
                    className="font-mono-tech text-[10px] px-2.5 py-0.5 rounded-full bg-[#081424] border border-white/10 text-[#F4F1EA]/85"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom Step Bar */}
            <div className="flex flex-col items-start lg:items-end gap-2">
              <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-[#040B14]/85 border border-white/10 backdrop-blur-md">
                {MORPH_STAGES.map((stage, idx) => (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => jumpToStage(idx)}
                    className={`px-2.5 py-1 rounded-full font-mono-tech text-[11px] transition-colors duration-150 cursor-pointer ${
                      idx === activeStageIdx
                        ? 'bg-[#D4A253] text-[#040B14] font-semibold'
                        : 'text-[#9CB0C9] hover:text-[#F4F1EA]'
                    }`}
                  >
                    0{stage.id}
                  </button>
                ))}
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#9CB0C9]">
                <Sparkles className="w-3 h-3 text-[#D4A253]" />
                Move pointer &amp; scroll for 2.5D parallax · Next: 3D Yacht
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
