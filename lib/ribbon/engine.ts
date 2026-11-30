import { buildProgram } from "@/lib/immersive/gl";
import { isPaused, PAUSE_EVENT, sceneState } from "@/lib/immersive/scene";
import { buildJourney, type AnchorBox, type Pose, type Stop } from "./journey";
import { FRAGMENT_SHADER, MAX_FOLDS, VERTEX_SHADER } from "./shaders";
import { chipRange, ribbonLength, timelineRange, type FoldDef, type ShapeDef } from "./shapes";

// Moteur du ruban : un canvas WebGL2 fixe derrière le contenu, un programme, un
// appel de dessin instancié. Aucune dépendance, aucun état React.
//
// Principe du parcours : le scroll choisit l'arrêt (avec hystérésis), puis la
// métamorphose vers cet arrêt est jouée DANS LE TEMPS et va toujours au bout. Si
// l'on s'arrête de scroller, le ruban finit donc sa transformation : il n'est
// jamais figé « à moitié plié ». À l'intérieur d'un arrêt, le scroll ne fait que
// tourner doucement la forme.

export type RibbonHandle = { dispose: () => void };

type LiveStop = { stop: Stop; zone: HTMLElement; anchor: HTMLElement; top: number; bottom: number };

const FOV = (32 * Math.PI) / 180;
const INTRO_MS = 2100;
const INTRO_SHORT_MS = 1000;
const INTRO_KEY = "pp-ribbon-intro";
/** Durée d'une métamorphose (secondes). */
const MORPH_S = 1.2;
/** Marge autour d'une frontière de chapitre, en hauteurs d'écran. */
const HYSTERESIS = 0.07;
/** Atténuation supplémentaire du ruban en retrait, en thème clair. */
const LIGHT_FADE = 0.42;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const damp = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);

/** Avancement (0 … 1) du pli `index` parmi `count`, étalé en cascade sur [from, to]. */
function cascade(count: number, index: number, t: number, from: number, to: number): number {
  const span = to - from;
  const duration = count > 1 ? span * 0.58 : span;
  const step = count > 1 ? (span - duration) / (count - 1) : 0;
  return easeInOut(clamp01((t - (from + step * index)) / duration));
}

function hexToRgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

function buildCube(): Float32Array {
  // 6 faces × 2 triangles, position + normale.
  const faces: Array<[number[], number[], number[]]> = [
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
    [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
    [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [1, 0, 0], [0, 0, -1]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  ];
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, -1],
    [1, 1],
    [-1, 1],
  ];
  const data: number[] = [];

  for (const [normal, right, up] of faces) {
    for (const [a, b] of corners) {
      for (let axis = 0; axis < 3; axis++) {
        data.push((normal[axis] + right[axis] * a + up[axis] * b) * 0.5);
      }
      data.push(normal[0], normal[1], normal[2]);
    }
  }

  return new Float32Array(data);
}

// --- Matrices 3×3 (lignes) ---
type Mat3 = number[];

const rotX = (a: number): Mat3 => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
const rotY = (a: number): Mat3 => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
const rotZ = (a: number): Mat3 => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];

function mul(a: Mat3, b: Mat3): Mat3 {
  const out = new Array<number>(9);

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      out[row * 3 + col] = a[row * 3] * b[col] + a[row * 3 + 1] * b[3 + col] + a[row * 3 + 2] * b[6 + col];
    }
  }

  return out;
}

/** M = T(x, y) · Rx(tangage) · Ry(lacet) · Rx(rx) · Ry(ry) · Rz(rz) · S(scale) · T(-centre), en colonnes. */
function writeModel(out: Float32Array, pose: Pose, cx: number, cy: number, cz: number) {
  const r = mul(mul(rotX(pose.pitch), rotY(pose.yaw)), mul(mul(rotX(pose.rx), rotY(pose.ry)), rotZ(pose.rz)));
  const s = pose.scale;

  out[0] = r[0] * s;
  out[1] = r[3] * s;
  out[2] = r[6] * s;
  out[3] = 0;
  out[4] = r[1] * s;
  out[5] = r[4] * s;
  out[6] = r[7] * s;
  out[7] = 0;
  out[8] = r[2] * s;
  out[9] = r[5] * s;
  out[10] = r[8] * s;
  out[11] = 0;
  out[12] = pose.x - s * (r[0] * cx + r[1] * cy + r[2] * cz);
  out[13] = pose.y - s * (r[3] * cx + r[4] * cy + r[5] * cz);
  out[14] = -s * (r[6] * cx + r[7] * cy + r[8] * cz);
  out[15] = 1;
}

function mixPose(a: Pose, b: Pose, t: number): Pose {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    scale: lerp(a.scale, b.scale, t),
    rx: lerp(a.rx, b.rx, t),
    ry: lerp(a.ry, b.ry, t),
    rz: lerp(a.rz, b.rz, t),
    yaw: lerp(a.yaw, b.yaw, t),
    pitch: lerp(a.pitch, b.pitch, t),
    tilt: lerp(a.tilt, b.tilt, t),
    alpha: lerp(a.alpha, b.alpha, t),
  };
}

/** Crée le ruban dans `host`. `onFail` est appelé si les shaders ne peuvent pas être compilés. */
export function createRibbon(host: HTMLElement, onFail?: () => void): RibbonHandle | null {
  const root = document.documentElement;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    depth: true,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: "default",
    // Pas de rendu logiciel : sans carte graphique le ruban bloquerait la page.
    failIfMajorPerformanceCaveat: true,
  });

  if (!gl) {
    return null;
  }

  const init = (program: WebGLProgram): (() => void) => {
    const small = window.matchMedia("(max-width: 767px)").matches;
    // Page 404 : ruban à grosses tuiles (K = 4), à la même échelle que les « 4 » dessinés en CSS.
    const k = document.querySelector('[data-ribbon-anchor="lost"]') ? 4 : small ? 6 : 8;
    const length = ribbonLength(k);
    const count = k * length;
    const journey = buildJourney(k);

    // --- Géométrie : un cube unité + les coordonnées (u, v) de chaque tuile. ---
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const cubeBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cubeBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, buildCube(), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);

    const strip = new Float32Array(count * 2);
    for (let v = 0; v < length; v++) {
      for (let u = 0; u < k; u++) {
        const index = (v * k + u) * 2;
        strip[index] = u;
        strip[index + 1] = v;
      }
    }

    const stripBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, stripBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);

    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const uProj = uniform("uProj");
    const uModel = uniform("uModel");
    const uFoldA = uniform("uFoldA");
    const uFoldB = uniform("uFoldB");
    const uCount = uniform("uCount");
    const uTime = uniform("uTime");
    const uCell = uniform("uCell");
    const uPointer = uniform("uPointer");
    const uHi = uniform("uHi");
    const uEye = uniform("uEye");
    const uFlutter = uniform("uFlutter");
    const uAlpha = uniform("uAlpha");

    gl.uniform3f(uniform("uTile"), 0.92, 0.92, 0.46);
    gl.uniform1f(uniform("uLen"), length);
    // Face « profonde » et face « claire » du ruban : les deux violets du logo, la
    // claire un peu poussée pour rester lisible sous l'éclairage.
    gl.uniform3f(uniform("uFront"), ...hexToRgb("#8600f6"));
    gl.uniform3f(uniform("uBack"), ...hexToRgb("#ab3dff"));
    gl.uniform3f(uniform("uEdgeDark"), ...hexToRgb("#4f00a3"));
    gl.uniform3f(uniform("uEdgeLight"), ...hexToRgb("#d9b8ff"));
    {
      const light = [-0.38, 0.62, 0.69];
      const norm = Math.hypot(light[0], light[1], light[2]);
      gl.uniform3f(uniform("uLight"), light[0] / norm, light[1] / norm, light[2] / norm);
    }

    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);

    // --- État ---
    const foldA = new Float32Array(MAX_FOLDS * 4);
    const foldB = new Float32Array(MAX_FOLDS * 4);
    const proj = new Float32Array(16);
    const model = new Float32Array(16);
    const active: Array<{ def: FoldDef; amount: number }> = [];
    const hud = document.querySelector<HTMLElement>("[data-journey-hud]");
    const hudLinks = Array.from(document.querySelectorAll<HTMLElement>("[data-hud]"));

    let live: LiveStop[] = [];
    let bounds: number[] = [];
    let pageHeight = 1;
    let vw = 0;
    let vh = 0;
    let frame = 0;
    let running = false;
    let disposed = false;
    let lastTime = 0;
    let clock = 0;

    // Parcours : `target` suit le scroll, `from → to` est la métamorphose en cours.
    let target = -1;
    let from = 0;
    let to = 0;
    let morph = 1;
    let speed = 1;
    let pending = -1;
    let marked = -1;
    let focusLine = -1;
    let journeyShown = -1;
    let stepShown = -1;
    let pressed = false;
    let pressClock = 1;

    let intro = 0; // 0 … 1, puis l'intro laisse la main au parcours
    let introStarted = false;
    let introDuration = INTRO_MS;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, power: 0, target: 0, wx: 0, wy: 0 };
    const highlight = { v0: 0, v1: 0, power: 0 };
    const chip = { v0: 0, v1: 0, on: false };

    if (document.querySelector('[data-ribbon-anchor="p"]')) {
      try {
        if (window.sessionStorage.getItem(INTRO_KEY)) {
          introDuration = INTRO_SHORT_MS;
        }
        window.sessionStorage.setItem(INTRO_KEY, "1");
      } catch {
        // Stockage indisponible : intro complète à chaque fois.
      }
    }

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
      vw = document.documentElement.clientWidth || window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      gl!.viewport(0, 0, canvas.width, canvas.height);

      // Perspective calée pour qu'à z = 0 une unité monde vaille un pixel CSS.
      const f = 1 / Math.tan(FOV / 2);
      const distance = (vh / 2) * f;
      const near = distance * 0.08;
      const far = distance * 4;
      proj.fill(0);
      proj[0] = f / (vw / vh);
      proj[5] = f;
      proj[10] = (far + near) / (near - far);
      proj[11] = -1;
      proj[14] = (2 * far * near) / (near - far) - distance * proj[10];
      proj[15] = distance;
      gl!.uniformMatrix4fv(uProj, false, proj);
      gl!.uniform1f(uEye, distance);
    }

    /** Relève les zones (positions dans le document) et les ancres présentes dans la page. */
    function measure() {
      const scrollY = window.scrollY;
      const next: LiveStop[] = [];

      for (const stop of journey.stops) {
        const anchor = document.querySelector<HTMLElement>(`[data-ribbon-anchor="${stop.id}"]`);

        if (anchor) {
          const zone = document.querySelector<HTMLElement>(`[data-ribbon-zone="${stop.id}"]`) ?? anchor;
          const rect = zone.getBoundingClientRect();
          next.push({ stop, zone, anchor, top: rect.top + scrollY, bottom: rect.bottom + scrollY });
        }
      }

      if (next.length !== live.length) {
        if (live[marked]) {
          delete live[marked].zone.dataset.active;
        }

        marked = -1;
        stepShown = -1;
        target = -1;
      }

      live = next;
      bounds = live.slice(0, -1).map((item, index) => (item.bottom + live[index + 1].top) / 2);
      pageHeight = Math.max(1, document.documentElement.scrollHeight - vh);
    }

    /** Boîte de l'ancre à l'écran, lue en direct (les scènes sont collantes). */
    function boxOf(item: LiveStop): AnchorBox {
      const rect = item.anchor.getBoundingClientRect();
      return { x: rect.left + rect.width / 2 - vw / 2, y: vh / 2 - (rect.top + rect.height / 2), w: rect.width, h: rect.height };
    }

    /** Avancement (0 … 1) dans la zone d'un arrêt, d'après la ligne de visée lissée. */
    function localProgress(item: LiveStop): number {
      return clamp01((focusLine - item.top) / Math.max(1, item.bottom - item.top));
    }

    function poseOf(item: LiveStop): Pose {
      const pose = item.stop.pose(boxOf(item), vw, vh);

      // Ruban en retrait derrière du texte : en thème clair, un violet dense sous un
      // texte sombre ferait chuter le contraste, on l'estompe davantage.
      if (pose.alpha < 1 && root.dataset.theme === "light") {
        pose.alpha *= LIGHT_FADE;
      }
      pose.yaw += item.stop.turn * clock + (localProgress(item) - 0.5) * item.stop.spin;

      if (item.stop.sway) {
        pose.yaw += Math.sin(clock * 0.9) * item.stop.sway;
      }

      if (item.stop.drift) {
        // Fond des pages intérieures : le ruban remonte et pivote à mesure qu'on descend la page.
        const ratio = clamp01(window.scrollY / pageHeight) - 0.5;
        pose.y += ratio * item.stop.drift * vh;
        pose.rz -= ratio * item.stop.drift * 0.55;
      }

      return pose;
    }

    /** Reporte l'arrêt courant dans le DOM : zone active, chapitre, lien du HUD. */
    function mark(index: number) {
      if (index === marked) {
        return;
      }

      if (live[marked]) {
        delete live[marked].zone.dataset.active;
      }

      marked = index;
      const item = live[index];
      item.zone.dataset.active = "1";
      item.zone.dataset.seen = "1";
      root.dataset.chapter = item.stop.chapter;

      for (const link of hudLinks) {
        if (link.dataset.hud === item.stop.chapter) {
          link.dataset.active = "1";
          link.setAttribute("aria-current", "step");
        } else {
          delete link.dataset.active;
          link.removeAttribute("aria-current");
        }
      }
    }

    /** Zone active + avancement du HUD. */
    function syncDom(scrollY: number) {
      mark(target);

      if (hud) {
        const ratio = Math.round(clamp01(scrollY / pageHeight) * 500) / 500;

        if (ratio !== journeyShown) {
          journeyShown = ratio;
          hud.style.setProperty("--journey", String(ratio));
        }
      }
    }

    function pushFolds(shape: ShapeDef, amountOf: (index: number, total: number) => number) {
      const total = shape.folds.length;

      shape.folds.forEach((def, index) => {
        const amount = amountOf(index, total);

        if (amount > 0.0005) {
          active.push({ def, amount });
        }
      });
    }

    function uploadFolds() {
      active.sort((a, b) => a.def.y - b.def.y);
      const total = Math.min(active.length, MAX_FOLDS);

      for (let index = 0; index < total; index++) {
        const { def, amount } = active[index];
        let angle = def.angle;

        if (def.wave) {
          angle += def.wave.amp * Math.sin(clock * def.wave.speed + def.wave.phase);
        }
        if (def.breath) {
          angle *= 1 - def.breath * (0.5 + 0.5 * Math.sin(clock * 1.3 + index * 1.7));
        }

        const offset = index * 4;
        foldA[offset] = def.x;
        foldA[offset + 1] = def.y;
        foldA[offset + 2] = def.ex;
        foldA[offset + 3] = def.ey;
        foldB[offset] = def.len;
        foldB[offset + 1] = angle * amount;
        foldB[offset + 2] = def.lift * smooth(0.45, 1, amount);
        foldB[offset + 3] = def.twist ? 1 : 0;
      }

      gl!.uniform4fv(uFoldA, foldA);
      gl!.uniform4fv(uFoldB, foldB);
      gl!.uniform1i(uCount, total);
    }

    function render(now: number) {
      frame = 0;

      if (disposed) {
        return;
      }

      const dt = Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 0.016);
      lastTime = now;
      clock += dt;

      if (!live.length) {
        running = false;
        return;
      }

      const scrollY = window.scrollY;
      const line = scrollY + vh * 0.5;
      focusLine = focusLine < 0 ? line : lerp(focusLine, line, damp(dt, 8));

      // --- Arrêt visé par le scroll (avec hystérésis autour des frontières). ---
      const margin = vh * HYSTERESIS;

      if (target < 0) {
        target = 0;
        while (target < live.length - 1 && line > bounds[target]) target++;
        from = to = target;
        morph = 1;
      } else {
        while (target < live.length - 1 && line > bounds[target] + margin) target++;
        while (target > 0 && line < bounds[target - 1] - margin) target--;
      }

      // --- Intro : lancée quand le P entre dans l'écran, sautée si on arrive déjà plus bas. ---
      const first = live[0];

      if (!introStarted) {
        const box = boxOf(first);

        if (target > 0 || !first.stop.intro) {
          introStarted = true;
          intro = 1;
          root.dataset.ribbon = "ready";
        } else if (Math.abs(box.y) < vh * 0.5 - box.h * 0.15) {
          introStarted = true;
          root.dataset.ribbon = "folding";
        } else {
          // Le P n'est pas encore à l'écran (mobile) : on attend le scroll sans rien dessiner.
          syncDom(scrollY);
          running = false;
          return;
        }
      } else if (intro < 1) {
        // Un scroll pendant l'intro l'accélère au lieu de la laisser traîner.
        intro = Math.min(1, intro + (dt * 1000 * (target > 0 ? 3 : 1)) / introDuration);

        if (intro >= 1) {
          root.dataset.ribbon = "ready";
        }
      }

      // --- Métamorphose : jouée dans le temps, inversible, enchaînable. ---
      if (intro >= 1) {
        if (morph >= 1) {
          if (target !== to) {
            from = to;
            to = target;
            morph = 0;
            speed = 1;
            pending = -1;
          }
        } else if (target === to) {
          pending = -1;
          speed = Math.min(speed, 1.35);
        } else if (target === from) {
          // Demi-tour : la transition repart en sens inverse, exactement d'où elle en est.
          from = to;
          to = target;
          morph = 1 - morph;
          speed = 1;
          pending = -1;
        } else {
          // Scroll rapide : on termine vite celle-ci, puis on file droit vers la dernière cible.
          pending = target;
          speed = 2.8;
        }

        if (morph < 1) {
          morph = Math.min(1, morph + (dt * speed) / MORPH_S);

          if (morph >= 1) {
            from = to;

            if (pending >= 0 && pending !== to) {
              to = pending;
              morph = 0;
              speed = 1.35;
            }

            pending = -1;
          }
        }
      }

      const a = live[from];
      const b = live[to];
      const settled = from === to;
      const t = settled ? 0 : morph;
      let poseA = poseOf(a);
      const poseB = settled ? poseA : poseOf(b);
      active.length = 0;

      if (intro < 1) {
        // Bande à plat qui monte de sous l'écran, puis les plis du P se ferment un à un.
        poseA = mixPose(journey.enter.pose(poseA, vh), poseA, easeOut(smooth(0, 0.62, intro)));
        pushFolds(a.stop.shape, (i, total) => cascade(total, i, intro, 0.24, 1));
      } else if (settled) {
        pushFolds(a.stop.shape, () => 1);
      } else {
        // Moitié 1 : la forme de départ se déplie (dernier pli d'abord) ; moitié 2 : la
        // suivante se replie. Symétrique, donc inversible à tout instant.
        pushFolds(a.stop.shape, (i, total) => 1 - cascade(total, total - 1 - i, t, 0, 0.5));
        pushFolds(b.stop.shape, (i, total) => cascade(total, i, t, 0.5, 1));
      }

      const travel = settled ? 0 : easeInOut(smooth(0.06, 0.94, t));
      const pose = mixPose(poseA, poseB, travel);
      const cx = lerp(a.stop.shape.cx, b.stop.shape.cx, travel);
      const cy = lerp(a.stop.shape.cy, b.stop.shape.cy, travel);
      const cz = lerp(a.stop.shape.cz, b.stop.shape.cz, travel);

      // --- Contact : une fois le P reformé, il « tamponne » et le bouton s'enfonce. ---
      const onContact = settled && a.stop.id === "contact";

      if (onContact && !pressed) {
        pressed = true;
        pressClock = 0;
        root.dataset.press = "1";
      } else if (!onContact && pressed) {
        pressed = false;
        delete root.dataset.press;
      }

      if (pressClock < 1) {
        pressClock = Math.min(1, pressClock + dt / 0.55);
        const hit = Math.sin(Math.PI * pressClock) * (1 - pressClock * 0.5);
        pose.y -= pose.scale * 5 * hit;
        pose.pitch += 0.3 * hit;
      }

      // --- Étapes de la méthode : le segment de la frise qui correspond s'éclaire. ---
      const stepper = settled && a.stop.steps ? a : null;
      let wanted = 0;

      if (stepper?.stop.steps) {
        const step = Math.min(stepper.stop.steps - 1, Math.floor(localProgress(stepper) * stepper.stop.steps));

        if (step !== stepShown) {
          stepShown = step;
          stepper.zone.dataset.step = String(step);
          highlight.power *= 0.3;
        }

        [highlight.v0, highlight.v1] = timelineRange(k, step, stepper.stop.steps);
        wanted = 0.75;
      } else if (chip.on && settled && a.stop.id === "p") {
        highlight.v0 = chip.v0;
        highlight.v1 = chip.v1;
        wanted = 1;
      }

      // --- Souris : inclinaison de la scène + tuiles soulevées sous le curseur. ---
      pointer.x = lerp(pointer.x, pointer.tx, damp(dt, 5));
      pointer.y = lerp(pointer.y, pointer.ty, damp(dt, 5));
      pointer.power = lerp(pointer.power, pointer.target, damp(dt, 6));
      highlight.power = lerp(highlight.power, wanted, damp(dt, 8));

      pose.yaw += pointer.x * 0.34 * pose.tilt + Math.sin(clock * 0.55) * 0.05;
      pose.pitch += -pointer.y * 0.2 * pose.tilt + Math.sin(clock * 0.4) * 0.025;

      // Le fond suit : halo derrière le ruban, énergie du chapitre.
      if (vw > 0 && vh > 0) {
        sceneState.focusX = (pose.x + vw / 2) / vw;
        sceneState.focusY = (vh / 2 - pose.y) / vh;
      }
      sceneState.focus = pose.alpha;
      sceneState.energy = lerp(a.stop.energy, b.stop.energy, travel);

      uploadFolds();
      writeModel(model, pose, cx, cy, cz);
      gl!.uniformMatrix4fv(uModel, false, model);
      gl!.uniform1f(uTime, clock);
      gl!.uniform1f(uCell, pose.scale);
      gl!.uniform1f(uAlpha, pose.alpha);
      // En vol, le ruban flotte ; sur la 404, il sursaute brièvement toutes les quelques secondes.
      const beat = clock % 3.6;
      const glitch = settled && a.stop.glitch && intro >= 1 && beat < 0.4 ? Math.sin((Math.PI * beat) / 0.4) * a.stop.glitch : 0;
      gl!.uniform1f(uFlutter, settled ? glitch : Math.sin(Math.PI * t) * 0.6);
      gl!.uniform3f(uPointer, pointer.wx, pointer.wy, pointer.power * pose.alpha);
      gl!.uniform3f(uHi, highlight.v0, highlight.v1, highlight.power);

      gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
      gl!.drawArraysInstanced(gl!.TRIANGLES, 0, 36, count);

      // Écritures DOM en fin d'image, après toutes les lectures de mise en page.
      syncDom(scrollY);
      frame = requestAnimationFrame(render);
    }

    function start() {
      if (!running && !disposed && !isPaused()) {
        running = true;
        lastTime = 0;
        frame = requestAnimationFrame(render);
      }
    }

    const onScroll = () => start();
    const onResize = () => {
      resize();
      measure();
      start();
    };
    const onVisibility = () => {
      if (isPaused()) {
        cancelAnimationFrame(frame);
        frame = 0;
        running = false;
      } else {
        start();
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") {
        return;
      }

      pointer.tx = (event.clientX / vw - 0.5) * 2;
      pointer.ty = (event.clientY / vh - 0.5) * 2;
      pointer.wx = event.clientX - vw / 2;
      pointer.wy = vh / 2 - event.clientY;
      pointer.target = 1;
    };
    const onPointerLeave = () => {
      pointer.target = 0;
      pointer.tx = 0;
      pointer.ty = 0;
    };
    const chipOf = (event: Event) =>
      event.target instanceof Element ? event.target.closest<HTMLElement>("[data-chip]") : null;
    const onChipIn = (event: Event) => {
      const element = chipOf(event);
      const range = element?.dataset.chip ? chipRange(k, element.dataset.chip) : null;

      if (range) {
        if (!chip.on || chip.v0 !== range[0]) {
          highlight.power = Math.min(highlight.power, 0.25);
        }

        chip.v0 = range[0];
        chip.v1 = range[1] - 0.5;
        chip.on = true;
      }
    };
    const onChipOut = (event: Event) => {
      const element = chipOf(event);
      const next = (event as FocusEvent).relatedTarget;

      if (element && !(next instanceof Node && element.contains(next))) {
        chip.on = false;
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      measure();
      start();
    });

    resize();
    measure();
    resizeObserver.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener(PAUSE_EVENT, onVisibility);
    document.addEventListener("pointerover", onChipIn);
    document.addEventListener("pointerout", onChipOut);
    document.addEventListener("focusin", onChipIn);
    document.addEventListener("focusout", onChipOut);

    if (finePointer) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onPointerLeave);
    }

    start();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener(PAUSE_EVENT, onVisibility);
      document.removeEventListener("pointerover", onChipIn);
      document.removeEventListener("pointerout", onChipOut);
      document.removeEventListener("focusin", onChipIn);
      document.removeEventListener("focusout", onChipOut);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);

      if (live[marked]) {
        delete live[marked].zone.dataset.active;
      }
      for (const link of hudLinks) {
        delete link.dataset.active;
        link.removeAttribute("aria-current");
      }

      delete root.dataset.ribbon;
      delete root.dataset.chapter;
      delete root.dataset.press;
      sceneState.focus = 0;
      sceneState.energy = 1;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  };

  // Les shaders se compilent en arrière-plan ; le ruban démarre dès qu'ils sont prêts.
  let teardown: (() => void) | null = null;
  const cancelBuild = buildProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER, "ribbon", (program) => {
    if (program) {
      teardown = init(program);
    } else {
      onFail?.();
    }
  });

  // Contexte WebGL perdu (pilote réinitialisé, onglet resté longtemps en arrière-plan) :
  // on démonte tout et on prévient l'appelant, qui rétablit la version CSS.
  const onContextLost = () => {
    canvas.removeEventListener("webglcontextlost", onContextLost);
    cancelBuild();
    teardown?.();
    teardown = null;
    onFail?.();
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
