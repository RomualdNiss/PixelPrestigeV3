import { buildProgram } from "@/lib/immersive/gl";
import { isPaused, PAUSE_EVENT, sceneState } from "@/lib/immersive/scene";
import { PROBE_CONTEXT } from "@/lib/ribbon/detect";

// Fond « aurore en trame de pixels » : un canvas WebGL2 TRÈS basse résolution
// (un pixel du canvas = 3 à 4 pixels d'écran), agrandi en pixels nets par le CSS.
// Des nappes violettes dérivent lentement, rendues en tramage ordonné (Bayer 4×4),
// avec un semis de pixels scintillants en parallaxe. Quelques dizaines de milliers
// de pixels à calculer, 30 images/s : le coût est négligeable.

export type BackdropHandle = { dispose: () => void };

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

const FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;  // défilement, en pixels du canvas
uniform vec3 uFocus;    // position du ruban (0 … 1, origine en haut) + intensité
uniform vec3 uPointer;  // position de la souris (0 … 1, origine en haut) + intensité
uniform float uEnergy;
uniform vec3 uBg;
uniform vec3 uLow;
uniform vec3 uHigh;
uniform vec3 uStar;

out vec4 outColor;

const float BAYER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  return noise(p) * 0.6 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 1.7) * 0.1;
}

void main() {
  vec2 px = floor(gl_FragCoord.xy);
  vec2 uv = px / uRes;
  float aspect = uRes.x / uRes.y;

  // Nappes : bruit déformé par un second bruit, qui défile lentement et glisse
  // au scroll à un tiers de la vitesse du contenu (parallaxe).
  vec2 q = vec2(uv.x * aspect, uv.y - uScroll / uRes.y * 0.33);
  float t = uTime * 0.045;
  float warp = fbm(q * 0.9 + vec2(-t, t * 0.7));
  float n = fbm(q * 1.25 + vec2(t * 1.3, -t) + warp * 0.9);
  float aurora = smoothstep(0.4, 0.88, n) * uEnergy;

  // Halo derrière le ruban, lampe sous la souris.
  vec2 df = (uv - vec2(uFocus.x, 1.0 - uFocus.y)) * vec2(aspect, 1.0);
  float halo = uFocus.z * exp(-dot(df, df) * 4.2);
  vec2 dp = (uv - vec2(uPointer.x, 1.0 - uPointer.y)) * vec2(aspect, 1.0);
  float torch = uPointer.z * exp(-dot(dp, dp) * 36.0);

  float v = aurora * 0.46 + halo * 0.5 + torch * 0.26;
  v *= 1.0 - 0.55 * dot(uv - 0.5, uv - 0.5);

  // Tramage ordonné sur 5 niveaux : c'est lui qui dessine la trame de pixels.
  float threshold = (BAYER[int(mod(px.x, 4.0)) + int(mod(px.y, 4.0)) * 4] + 0.5) / 16.0;
  float level = clamp(floor(v * 5.0 + threshold) / 5.0, 0.0, 1.0);
  vec3 color = mix(uBg, uLow, smoothstep(0.0, 0.6, level));
  color = mix(color, uHigh, smoothstep(0.5, 1.0, level));

  // Semis de pixels scintillants, deux profondeurs.
  for (int layer = 0; layer < 2; layer++) {
    float depth = layer == 0 ? 0.55 : 0.22;
    vec2 cell = px + vec2(float(layer) * 37.0, -floor(uScroll * depth));
    float h = hash(cell * 0.731 + float(layer) * 19.17);

    if (h > (layer == 0 ? 0.9991 : 0.9986)) {
      float twinkle = 0.5 + 0.5 * sin(uTime * (0.8 + 3.0 * fract(h * 57.0)) + h * 100.0);
      color = mix(color, uStar, twinkle * (layer == 0 ? 0.85 : 0.4));
    }
  }

  outColor = vec4(color, 1.0);
}
`;

type Palette = { bg: string; low: string; high: string; star: string };

const DARK: Palette = { bg: "#0e0f15", low: "#27104f", high: "#5a1cc0", star: "#cfb0ff" };
// Thème clair : nappes volontairement pâles, le texte gris passe par-dessus.
const LIGHT: Palette = { bg: "#f7f6fc", low: "#eee7fc", high: "#dfd0fa", star: "#a35cff" };

function rgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

export function createBackdrop(host: HTMLElement): BackdropHandle | null {
  const root = document.documentElement;
  // Le canvas qui a servi au test d'accélération (lib/ribbon/detect.ts) est repris
  // tel quel : son contexte existe déjà, on n'en crée pas un second.
  const canvas = window.__ppCanvas ?? document.createElement("canvas");
  delete window.__ppCanvas;
  const gl = canvas.getContext("webgl2", PROBE_CONTEXT);

  if (!gl) {
    return null;
  }

  const init = (program: WebGLProgram): (() => void) => {
    gl.useProgram(program);
    gl.bindVertexArray(gl.createVertexArray());

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const uRes = uniform("uRes");
    const uTime = uniform("uTime");
    const uScroll = uniform("uScroll");
    const uFocus = uniform("uFocus");
    const uPointer = uniform("uPointer");
    const uEnergy = uniform("uEnergy");
    const uBg = uniform("uBg");
    const uLow = uniform("uLow");
    const uHigh = uniform("uHigh");
    const uStar = uniform("uStar");

    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);

    const small = window.matchMedia("(max-width: 767px)").matches;
    const cell = small ? 3 : 4;
    const pointer = { x: 0.5, y: 0.5, power: 0, target: 0 };
    let frame = 0;
    let disposed = false;
    let lastDraw = 0;
    let lastTime = 0;
    let clock = Math.random() * 40;
    let focus = 0;
    let energy = 1;
    let focusX = 0.5;
    let focusY = 0.5;

    function applyTheme() {
      const palette = root.dataset.theme === "light" ? LIGHT : DARK;
      gl!.uniform3f(uBg, ...rgb(palette.bg));
      gl!.uniform3f(uLow, ...rgb(palette.low));
      gl!.uniform3f(uHigh, ...rgb(palette.high));
      gl!.uniform3f(uStar, ...rgb(palette.star));
    }

    function resize() {
      canvas.width = Math.ceil((document.documentElement.clientWidth || window.innerWidth) / cell);
      canvas.height = Math.ceil(window.innerHeight / cell);
      gl!.viewport(0, 0, canvas.width, canvas.height);
      gl!.uniform2f(uRes, canvas.width, canvas.height);
    }

    function render(now: number) {
      frame = requestAnimationFrame(render);

      // 30 images/s suffisent : le fond bouge lentement et ses pixels sont gros.
      if (now - lastDraw < 30) {
        return;
      }

      const dt = Math.min(0.1, lastTime ? (now - lastTime) / 1000 : 0.033);
      lastTime = now;
      lastDraw = now;
      clock += dt;

      const ease = 1 - Math.exp(-dt * 4);
      focus += (sceneState.focus - focus) * ease;
      energy += (sceneState.energy - energy) * ease;
      if (Number.isFinite(sceneState.focusX) && Number.isFinite(sceneState.focusY)) {
        focusX += (sceneState.focusX - focusX) * ease;
        focusY += (sceneState.focusY - focusY) * ease;
      }
      pointer.power += (pointer.target - pointer.power) * ease;

      gl!.uniform1f(uTime, clock);
      gl!.uniform1f(uScroll, window.scrollY / cell);
      gl!.uniform3f(uFocus, focusX, focusY, focus);
      gl!.uniform3f(uPointer, pointer.x, pointer.y, pointer.power);
      gl!.uniform1f(uEnergy, energy);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);

      if (!host.dataset.on) {
        host.dataset.on = "1";
      }
    }

    const onVisibility = () => {
      cancelAnimationFrame(frame);
      frame = 0;

      if (!isPaused() && !disposed) {
        lastTime = 0;
        frame = requestAnimationFrame(render);
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        pointer.x = event.clientX / (document.documentElement.clientWidth || window.innerWidth);
        pointer.y = event.clientY / window.innerHeight;
        pointer.target = 1;
      }
    };
    const onPointerLeave = () => {
      pointer.target = 0;
    };
    const themeObserver = new MutationObserver(applyTheme);

    applyTheme();
    resize();
    themeObserver.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener(PAUSE_EVENT, onVisibility);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    root.addEventListener("pointerleave", onPointerLeave);
    frame = requestAnimationFrame(render);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      themeObserver.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener(PAUSE_EVENT, onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      delete host.dataset.on;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  };

  // Shader compilé en arrière-plan : le fond CSS reste visible jusqu'à ce qu'il soit prêt.
  let teardown: (() => void) | null = null;
  const cancelBuild = buildProgram(gl, VERTEX, FRAGMENT, "backdrop", (program) => {
    if (program) {
      teardown = init(program);
    }
  });

  // Contexte perdu : on retire le canvas, le fond CSS d'origine reprend sa place.
  const onContextLost = () => {
    canvas.removeEventListener("webglcontextlost", onContextLost);
    cancelBuild();
    teardown?.();
    teardown = null;
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  return {
    dispose() {
      canvas.removeEventListener("webglcontextlost", onContextLost);
      cancelBuild();

      if (teardown) {
        teardown();
        teardown = null;
      } else {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    },
  };
}
