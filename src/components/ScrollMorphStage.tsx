import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, ChevronRight, Layers, Sparkles } from 'lucide-react';
import { MORPH_STAGES } from '../data/campaignData';

interface ScrollMorphStageProps {
  brandName: string;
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

const FRAGMENT_SHADER = `
precision mediump float;
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform float uMix;
uniform float uGlobalProgress;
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
  // Subtle continuous camera dolly zoom across entire scroll journey
  float zoom = 1.0 + uGlobalProgress * 0.055;
  vec2 centered = (vUv - 0.5) / zoom + 0.5;
  vec2 uv = coverUv(centered, uResolution, uImgSize);

  float m = clamp(uMix, 0.0, 1.0);
  float waveFront = smoothstep(m - 0.16, m + 0.16, uv.x * 0.72 + (1.0 - uv.y) * 0.28);
  float blend = smoothstep(0.0, 1.0, mix(1.0 - waveFront, m, 0.45));

  // Optical displacement ripple right along the active golden scan-wave
  float band = exp(-pow((uv.x * 0.72 + (1.0 - uv.y) * 0.28) - m, 2.0) * 65.0) * sin(m * 3.14159);
  vec2 dispA = vec2(band * 0.014, band * 0.005);
  vec2 dispB = vec2(-band * 0.014, -band * 0.005);

  vec4 colA = texture2D(uTexA, clamp(uv + dispA, 0.001, 0.999));
  vec4 colB = texture2D(uTexB, clamp(uv + dispB, 0.001, 0.999));
  vec4 mixed = mix(colA, colB, blend);

  // Subtle weathered brass scan-line luminance pulse during transition
  vec3 goldGlow = vec3(0.94, 0.79, 0.49) * band * 0.22;
  gl_FragColor = vec4(mixed.rgb + goldGlow, 1.0);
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

export function ScrollMorphStage({ brandName, onSelectBrandClick }: ScrollMorphStageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(0);
  const smoothProgressRef = useRef(0);

  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [stageBlend, setStageBlend] = useState(0);
  const [imagesReady, setImagesReady] = useState(false);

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

    const loadedImages: HTMLImageElement[] = [];
    let loadedCount = 0;

    // WebGL state
    let gl: WebGLRenderingContext | null = null;
    let program: WebGLProgram | null = null;
    let textures: WebGLTexture[] = [];
    let uMixLoc: WebGLUniformLocation | null = null;
    let uGlobalLoc: WebGLUniformLocation | null = null;
    let uResLoc: WebGLUniformLocation | null = null;
    let uImgLoc: WebGLUniformLocation | null = null;
    let uTexALoc: WebGLUniformLocation | null = null;
    let uTexBLoc: WebGLUniformLocation | null = null;
    let buffer: WebGLBuffer | null = null;

    // 2D fallback context if WebGL cannot be acquired
    let ctx2d: CanvasRenderingContext2D | null = null;

    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' });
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
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const posLoc = gl.getAttribLocation(program, 'aPosition');
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        uTexALoc = gl.getUniformLocation(program, 'uTexA');
        uTexBLoc = gl.getUniformLocation(program, 'uTexB');
        uMixLoc = gl.getUniformLocation(program, 'uMix');
        uGlobalLoc = gl.getUniformLocation(program, 'uGlobalProgress');
        uResLoc = gl.getUniformLocation(program, 'uResolution');
        uImgLoc = gl.getUniformLocation(program, 'uImgSize');
      } else {
        gl = null;
      }
    }

    if (!gl) {
      ctx2d = canvas.getContext('2d');
    }

    const uploadTexture = (img: HTMLImageElement, index: number) => {
      if (!gl || isDisposed) return;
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

    const handleScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = -rect.top / total;
      progressRef.current = Math.min(1, Math.max(0, raw));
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
      if (gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    };

    handleResize();
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    let lastStageReported = -1;
    let lastPctReported = -1;

    const tick = () => {
      if (isDisposed) return;

      // Damped smoothing for silky video-scrubbed motion
      smoothProgressRef.current += (progressRef.current - smoothProgressRef.current) * 0.14;
      const p = smoothProgressRef.current;

      const segments = MORPH_STAGES.length - 1;
      const scaled = p * segments;
      const idxA = Math.min(segments - 1, Math.floor(scaled));
      const idxB = Math.min(segments, idxA + 1);
      const localMix = scaled - idxA;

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

      if (gl && program && textures[idxA] && textures[idxB]) {
        const imgA = loadedImages[idxA];
        gl.useProgram(program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textures[idxA]);
        gl.uniform1i(uTexALoc, 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, textures[idxB]);
        gl.uniform1i(uTexBLoc, 1);

        gl.uniform1f(uMixLoc, localMix);
        gl.uniform1f(uGlobalLoc, p);
        gl.uniform2f(uResLoc, canvas.width, canvas.height);
        gl.uniform2f(uImgLoc, imgA?.naturalWidth || 1344, imgA?.naturalHeight || 756);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else if (ctx2d && loadedImages[idxA]?.complete) {
        const w = canvas.width;
        const h = canvas.height;
        ctx2d.clearRect(0, 0, w, h);

        const drawCover = (img: HTMLImageElement, alpha: number) => {
          if (!img || !img.naturalWidth) return;
          const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * (1 + p * 0.05);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx2d!.globalAlpha = alpha;
          ctx2d!.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
        };

        drawCover(loadedImages[idxA], 1);
        if (loadedImages[idxB]?.complete) {
          drawCover(loadedImages[idxB], localMix);
        }
        ctx2d.globalAlpha = 1;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      if (gl) {
        textures.forEach((t) => t && gl?.deleteTexture(t));
        if (buffer) gl.deleteBuffer(buffer);
        if (program) gl.deleteProgram(program);
      }
    };
  }, []);

  const currentStage = MORPH_STAGES[activeStageIdx] || MORPH_STAGES[0];
  const displayBrand = brandName.trim() || 'YOUR BRAND';

  return (
    <section
      id="morph-journey"
      ref={sectionRef}
      className="relative h-[500vh] bg-[#040B14] border-t border-white/5"
    >
      {/* Sticky Full-Screen WebGL Video-Morph Stage */}
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block"
          aria-label={`Interactive yacht build stage: ${currentStage.title}`}
        />

        {/* Editorial Atmospheric Vignettes */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#040B14] via-[#040B14]/20 to-[#040B14]/70 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#040B14]/85 via-transparent to-[#040B14]/45 pointer-events-none" />

        {/* Top Bar inside Sticky Stage */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-22 flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#040B14]/80 border border-[#D4A253]/35 backdrop-blur-md">
            <Layers className="w-3.5 h-3.5 text-[#D4A253]" />
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#F0C97E]">
              Scroll Metamorphosis · {currentStage.code}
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
        <div className="hidden md:flex flex-col gap-3 fixed-local absolute right-6 lg:right-10 top-1/2 -translate-y-1/2 z-20">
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
                  className={`font-mono-tech text-[11px] tracking-wider px-2.5 py-1 rounded-full backdrop-blur-md transition-all ${
                    active
                      ? 'bg-[#D4A253] text-[#040B14] font-semibold opacity-100'
                      : 'bg-[#040B14]/75 text-[#9CB0C9] opacity-0 group-hover:opacity-100 border border-white/10'
                  }`}
                >
                  {stage.code.split('/')[0].trim()} · {stage.title}
                </span>
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    active
                      ? 'w-3.5 h-3.5 bg-[#F0C97E] shadow-[0_0_12px_rgba(240,201,126,0.9)]'
                      : 'w-2 h-2 bg-white/35 group-hover:bg-[#D4A253]'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Bottom Narrative Glass Card */}
        <div className="absolute inset-x-0 bottom-0 z-10 pb-6 sm:pb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="max-w-xl rounded-3xl bg-[#040B14]/82 border border-[#D4A253]/25 backdrop-blur-xl p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="font-mono-tech text-[11px] tracking-[0.18em] text-[#E85D2A] uppercase font-semibold">
                  {currentStage.tag}
                </span>
                {!imagesReady && (
                  <span className="font-mono-tech text-[10px] text-[#9CB0C9] animate-pulse">
                    · Loading HD plates…
                  </span>
                )}
              </div>

              <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#F4F1EA] leading-[1.05]">
                {currentStage.title}
              </h2>
              <p className="mt-1 text-sm sm:text-base font-medium text-[#F0C97E]">{currentStage.subtitle}</p>
              <p className="mt-3 text-xs sm:text-sm text-[#9CB0C9] leading-relaxed">{currentStage.description}</p>

              {/* Dynamic Sponsor Overlay Pill at Stage 4+ */}
              {activeStageIdx >= 3 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0E1E33]/85 border border-[#D4A253]/40 px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <Award className="w-4 h-4 text-[#F0C97E] shrink-0" />
                    <span className="font-mono-tech text-[11px] sm:text-xs text-[#F4F1EA]">
                      <strong className="text-[#F0C97E]">{displayBrand}</strong> – CARLOS TORRE – GGR 2030
                    </span>
                  </div>
                  {onSelectBrandClick && (
                    <button
                      type="button"
                      onClick={onSelectBrandClick}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D4A253] hover:text-[#F0C97E] cursor-pointer"
                    >
                      Customize in 3D <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Technical Specs Badges */}
              <div className="mt-4 flex flex-wrap gap-2">
                {currentStage.specs.map((spec) => (
                  <span
                    key={spec}
                    className="font-mono-tech text-[10px] sm:text-[11px] px-2.5 py-1 rounded-full bg-[#081424] border border-white/10 text-[#F4F1EA]/85"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </div>

            {/* Mobile + Desktop Horizontal Step Bar */}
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
                Scroll continuously to morph the refit · Next: Interactive 3D Yacht
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
