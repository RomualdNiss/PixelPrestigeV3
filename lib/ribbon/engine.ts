import { buildJourney, type AnchorBox, type Pose } from "./journey";
import { FRAGMENT_SHADER, MAX_FOLDS, VERTEX_SHADER } from "./shaders";
import { chipRange, ribbonLength, type FoldDef, type ShapeDef } from "./shapes";

// Moteur du ruban : un canvas WebGL2 fixe, un programme, un appel de dessin
// instancié. Aucune dépendance. La boucle ne tourne que si le ruban est à l'écran
// et l'onglet visible ; tout l'état vit ici (pas de React).

export type RibbonHandle = { dispose: () => void };

type DocBox = { cx: number; cy: number; w: number; h: number };

const FOV = (32 * Math.PI) / 180;
const INTRO_MS = 2100;
const INTRO_SHORT_MS = 1000;
const INTRO_KEY = "pp-ribbon-intro";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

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

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);

  if (!shader) {
    return null;
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[ribbon] shader:", gl.getShaderInfoLog(shader));
    }
    gl.deleteShader(shader);
    return null;
  }

  return shader;
}

/** M = T(x, y) · Rx · Ry · Rz · S(scale) · T(-cx, -cy), en colonnes. */
function writeModel(out: Float32Array, pose: Pose, cx: number, cy: number) {
  const cX = Math.cos(pose.rx);
  const sX = Math.sin(pose.rx);
  const cY = Math.cos(pose.ry);
  const sY = Math.sin(pose.ry);
  const cZ = Math.cos(pose.rz);
  const sZ = Math.sin(pose.rz);
  const s = pose.scale;

  const r00 = cY * cZ;
  const r01 = -cY * sZ;
  const r02 = sY;
  const r10 = cX * sZ + sX * sY * cZ;
  const r11 = cX * cZ - sX * sY * sZ;
  const r12 = -sX * cY;
  const r20 = sX * sZ - cX * sY * cZ;
  const r21 = sX * cZ + cX * sY * sZ;
  const r22 = cX * cY;

  out[0] = r00 * s;
  out[1] = r10 * s;
  out[2] = r20 * s;
  out[3] = 0;
  out[4] = r01 * s;
  out[5] = r11 * s;
  out[6] = r21 * s;
  out[7] = 0;
  out[8] = r02 * s;
  out[9] = r12 * s;
  out[10] = r22 * s;
  out[11] = 0;
  out[12] = pose.x - s * (r00 * cx + r01 * cy);
  out[13] = pose.y - s * (r10 * cx + r11 * cy);
  out[14] = -s * (r20 * cx + r21 * cy);
  out[15] = 1;
}

export function createRibbon(host: HTMLElement): RibbonHandle | null {
  const root = document.documentElement;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    depth: true,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: "default",
  });

  if (!gl) {
    return null;
  }

  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();

  if (!vertex || !fragment || !program) {
    return null;
  }

  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[ribbon] link:", gl.getProgramInfoLog(program));
    }
    return null;
  }

  const small = window.matchMedia("(max-width: 767px)").matches;
  const k = small ? 6 : 8;
  const length = ribbonLength(k);
  const count = k * length;
  const journey = buildJourney(k);
  const { stops } = journey;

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

  gl.uniform3f(uniform("uTile"), 0.92, 0.92, 0.46);
  const uEye = uniform("uEye");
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
  const boxes = new Map<string, DocBox>();

  let vw = 0;
  let vh = 0;
  let frame = 0;
  let running = false;
  let disposed = false;
  let cleared = false;
  let lastTime = 0;
  let clock = 0;
  let progress = -1; // position lissée dans le parcours (indice d'arrêt + fraction)
  let intro = 0; // 0 … 1, puis l'intro laisse la main au scroll
  let introStarted = false;
  let introDuration = INTRO_MS;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, power: 0, target: 0, wx: 0, wy: 0 };
  const highlight = { v0: 0, v1: 0, power: 0, target: 0 };

  try {
    if (window.sessionStorage.getItem(INTRO_KEY)) {
      introDuration = INTRO_SHORT_MS;
    }
    window.sessionStorage.setItem(INTRO_KEY, "1");
  } catch {
    // Stockage indisponible : intro complète à chaque fois.
  }

  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
    vw = window.innerWidth;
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

  function measure() {
    boxes.clear();

    for (const stop of stops) {
      const element = document.querySelector<HTMLElement>(`[data-ribbon-anchor="${stop.id}"]`);

      if (element) {
        const rect = element.getBoundingClientRect();
        boxes.set(stop.id, {
          cx: rect.left + rect.width / 2 + window.scrollX,
          cy: rect.top + rect.height / 2 + window.scrollY,
          w: rect.width,
          h: rect.height,
        });
      }
    }
  }

  function anchorOf(id: string, scrollY: number): AnchorBox | null {
    const box = boxes.get(id);
    return box ? { x: box.cx - vw / 2, y: vh / 2 - (box.cy - scrollY), w: box.w, h: box.h } : null;
  }

  /** Scroll (px) auquel l'arrêt `index` est entièrement formé. */
  function stopScroll(index: number): number {
    const box = boxes.get(stops[index].id);
    return box ? Math.max(0, box.cy - vh * stops[index].at) : 0;
  }

  /** Position dans le parcours pour un scroll donné : indice d'arrêt + fraction. */
  function journeyAt(scrollY: number): number {
    for (let index = 0; index < stops.length - 1; index++) {
      const from = stopScroll(index) + stops[index].hold * vh;
      const to = Math.max(from + 1, stopScroll(index + 1));

      if (scrollY < to) {
        return index + clamp01((scrollY - from) / (to - from));
      }
    }

    return stops.length - 1;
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

    const scrollY = window.scrollY;
    const first = stops[0];
    const firstAnchor = anchorOf(first.id, scrollY);

    if (!firstAnchor) {
      running = false;
      return;
    }

    // --- Intro : lancée quand le P entre dans l'écran, sautée si on arrive déjà plus bas. ---
    if (!introStarted) {
      const formedAt = stopScroll(0);

      if (scrollY > formedAt + vh * 0.25) {
        introStarted = true;
        intro = 1;
        root.dataset.ribbon = "ready";
      } else if (Math.abs(firstAnchor.y) < vh * 0.5 - firstAnchor.h * 0.15) {
        introStarted = true;
        root.dataset.ribbon = "folding";
      } else {
        // Le P n'est pas encore à l'écran (mobile) : on attend le scroll sans rien dessiner.
        running = false;
        return;
      }
    } else if (intro < 1) {
      // Un scroll pendant l'intro l'accélère au lieu de la laisser traîner.
      const hurry = scrollY > stopScroll(0) + 40 ? 3 : 1;
      intro = Math.min(1, intro + (dt * 1000 * hurry) / introDuration);

      if (intro >= 1) {
        root.dataset.ribbon = "ready";
      }
    }

    const target = journeyAt(scrollY);
    progress = progress < 0 ? target : lerp(progress, target, 1 - Math.exp(-dt * 9));
    if (Math.abs(target - progress) < 0.0004) {
      progress = target;
    }

    const index = Math.min(stops.length - 2, Math.floor(progress));
    const t = stops.length > 1 ? clamp01(progress - index) : 0;
    const from = stops[Math.max(0, index)];
    const to = stops[Math.min(stops.length - 1, index + 1)];
    const fromAnchor = anchorOf(from.id, scrollY);
    const toAnchor = anchorOf(to.id, scrollY) ?? fromAnchor;

    if (!fromAnchor || !toAnchor) {
      running = false;
      return;
    }

    let poseA = from.pose(fromAnchor, vw, vh);
    const poseB = to.pose(toAnchor, vw, vh);
    const centerA = from.shape;
    active.length = 0;

    if (intro < 1 && index <= 0) {
      // Bande à plat qui monte de sous l'écran, puis les plis du P se ferment un à un.
      const q = intro;
      const enterPose = journey.enter.pose(poseA, vh);
      const move = easeOut(smooth(0, 0.62, q));
      poseA = mixPose(enterPose, poseA, move);
      pushFolds(from.shape, (i, total) => cascade(total, i, q, 0.24, 1));
    } else {
      pushFolds(from.shape, (i, total) => 1 - cascade(total, total - 1 - i, t, 0, from.unfoldEnd));
      if (to !== from) {
        pushFolds(to.shape, (i, total) => cascade(total, i, t, from.unfoldEnd, 1));
      }
    }

    // Le ruban suit le scroll en hauteur dès le début, mais ne change de place, de
    // taille et d'orientation qu'une fois bien déplié : il ne balaie pas le texte.
    const inIntro = intro < 1 && index <= 0;
    const travel = inIntro ? 0 : easeInOut(smooth(0.03, 0.97, t));
    const late = inIntro ? 0 : easeInOut(smooth(0.4, 0.98, t));
    const pose = mixPose(poseA, poseB, late);
    pose.y = lerp(poseA.y, poseB.y, travel);
    const cx = lerp(centerA.cx, to.shape.cx, late);
    const cy = lerp(centerA.cy, to.shape.cy, late);

    // Hors champ : on efface une fois et on coupe la boucle jusqu'au prochain scroll.
    const reach = pose.scale * length * 0.75 + vh * 0.5;
    if (Math.abs(pose.y) > reach + vh * 0.5 && intro >= 1) {
      if (!cleared) {
        gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
        cleared = true;
      }
      running = false;
      return;
    }

    // --- Souris : inclinaison de la scène + tuiles soulevées sous le curseur. ---
    pointer.x = lerp(pointer.x, pointer.tx, 1 - Math.exp(-dt * 5));
    pointer.y = lerp(pointer.y, pointer.ty, 1 - Math.exp(-dt * 5));
    pointer.power = lerp(pointer.power, pointer.target, 1 - Math.exp(-dt * 6));
    highlight.power = lerp(highlight.power, highlight.target, 1 - Math.exp(-dt * 8));

    pose.ry += pointer.x * 0.34 * pose.tilt + Math.sin(clock * 0.55) * 0.05;
    pose.rx += -pointer.y * 0.2 * pose.tilt + Math.sin(clock * 0.4) * 0.025;

    uploadFolds();
    writeModel(model, pose, cx, cy);
    gl!.uniformMatrix4fv(uModel, false, model);
    gl!.uniform1f(uTime, clock);
    gl!.uniform1f(uCell, pose.scale);
    gl!.uniform3f(uPointer, pointer.wx, pointer.wy, pointer.power);
    gl!.uniform3f(uHi, highlight.v0, highlight.v1, highlight.power * (1 - smooth(0, 0.25, t)));

    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.drawArraysInstanced(gl!.TRIANGLES, 0, 36, count);
    cleared = false;

    frame = requestAnimationFrame(render);
  }

  function mixPose(a: Pose, b: Pose, t: number): Pose {
    return {
      x: lerp(a.x, b.x, t),
      y: lerp(a.y, b.y, t),
      scale: lerp(a.scale, b.scale, t),
      rx: lerp(a.rx, b.rx, t),
      ry: lerp(a.ry, b.ry, t),
      rz: lerp(a.rz, b.rz, t),
      tilt: lerp(a.tilt, b.tilt, t),
    };
  }

  function start() {
    if (!running && !disposed && !document.hidden) {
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
    if (document.hidden) {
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
    const chip = chipOf(event);
    const range = chip?.dataset.chip ? chipRange(k, chip.dataset.chip) : null;

    if (range) {
      highlight.v0 = range[0];
      highlight.v1 = range[1] - 0.5;
      highlight.target = 1;
      highlight.power = Math.min(highlight.power, 0.25);
    }
  };
  const onChipOut = (event: Event) => {
    if (chipOf(event)) {
      highlight.target = 0;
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
  document.addEventListener("pointerover", onChipIn);
  document.addEventListener("pointerout", onChipOut);
  document.addEventListener("focusin", onChipIn);
  document.addEventListener("focusout", onChipOut);

  if (finePointer) {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
  }

  start();

  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("pointerover", onChipIn);
      document.removeEventListener("pointerout", onChipOut);
      document.removeEventListener("focusin", onChipIn);
      document.removeEventListener("focusout", onChipOut);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      delete root.dataset.ribbon;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}
