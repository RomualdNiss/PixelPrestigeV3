// Shaders du ruban (WebGL2, GLSL ES 3.00). Un seul programme, un seul appel de
// dessin instancié : chaque instance est une tuile de la bande, repérée par ses
// coordonnées (u, v). Les plis arrivent en uniformes, triés le long de la bande.

export const MAX_FOLDS = 12;

export const VERTEX_SHADER = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aStrip;

uniform mat4 uProj;
uniform mat4 uModel;
uniform vec4 uFoldA[${MAX_FOLDS}]; // xy = point de l'axe, zw = direction de l'axe
uniform vec4 uFoldB[${MAX_FOLDS}]; // x = longueur de courbure, y = angle, z = décalage, w = torsion
uniform int uCount;
uniform vec3 uTile;     // taille d'une tuile (en cellules)
uniform float uTime;
uniform float uLen;     // longueur de la bande
uniform float uCell;    // pixels par cellule
uniform vec3 uPointer;  // xy monde + intensité
uniform vec3 uHi;       // plage v0..v1 + intensité
uniform float uFlutter; // flottement du ruban en vol (0 au repos)

out vec3 vNormal;
out vec3 vWorld;
out vec2 vUv;
out float vFace;
out float vGlow;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

mat3 rotAxis(vec3 k, float a) {
  float c = cos(a);
  float s = sin(a);
  float t = 1.0 - c;
  return mat3(
    t * k.x * k.x + c,       t * k.x * k.y + s * k.z, t * k.x * k.z - s * k.y,
    t * k.x * k.y - s * k.z, t * k.y * k.y + c,       t * k.y * k.z + s * k.x,
    t * k.x * k.z + s * k.y, t * k.y * k.z - s * k.x, t * k.z * k.z + c
  );
}

void main() {
  vec3 p = vec3(aStrip, 0.0);
  mat3 M = mat3(1.0);

  // Du dernier pli vers le premier : chaque pli fait tourner, en bloc, tout ce qui
  // se trouve au-delà de son axe (y compris ce que les plis suivants ont déjà plié).
  for (int i = ${MAX_FOLDS - 1}; i >= 0; i--) {
    if (i < uCount) {
      vec4 A = uFoldA[i];
      vec4 B = uFoldB[i];
      vec2 e = A.zw;
      vec2 n = vec2(-e.y, e.x);
      float d = dot(aStrip - A.xy, n);

      if (d > 0.001) {
        float len = B.x;
        float dd = min(d, len);
        float a = len > 0.0 ? B.y * dd / len : B.y;
        mat3 R;

        if (B.w < 0.5) {
          R = rotAxis(vec3(e, 0.0), a);
          float sa = abs(a) < 1e-4 ? 1.0 : sin(a) / a;
          float ca = abs(a) < 1e-4 ? 0.0 : (1.0 - cos(a)) / a;
          vec3 pivot = vec3(A.xy + n * dd, 0.0);
          p = R * (p - pivot) + vec3(A.xy + n * (dd * sa), dd * ca + B.z);
        } else {
          R = rotAxis(vec3(n, 0.0), a);
          vec3 pivot = vec3(A.xy, 0.0);
          p = R * (p - pivot) + pivot;
        }

        M = R * M;
      }
    }
  }

  vec4 center = uModel * vec4(p, 1.0);
  vec4 world = uModel * vec4(p + M * (aPos * uTile), 1.0);

  // La souris soulève les tuiles proches ; une puce survolée soulève sa portion.
  vec2 delta = center.xy - uPointer.xy;
  float radius = uCell * 5.0;
  float push = uPointer.z * exp(-dot(delta, delta) / (radius * radius));
  float hi = uHi.z * step(uHi.x, aStrip.y) * step(aStrip.y, uHi.y);
  world.z += (push * 1.5 + hi * 1.1) * uCell;

  // Pendant une métamorphose, le ruban flotte : une onde court le long de la bande,
  // plus ample vers son extrémité libre.
  vec2 flutter = vec2(sin(aStrip.y * 0.3 + uTime * 5.0), cos(aStrip.y * 0.23 + uTime * 4.1));
  world.yz += flutter * uFlutter * uCell * (0.35 + aStrip.y / uLen);

  // Reflet qui parcourt le ruban de bout en bout.
  float run = fract(aStrip.y / uLen - uTime * 0.09);
  float shine = smoothstep(0.0, 0.035, run) * (1.0 - smoothstep(0.035, 0.12, run));

  // Chaque tuile est très légèrement désaxée (éclairage seulement) : les reflets
  // s'allument tuile par tuile quand la scène bouge, comme une mosaïque.
  vec3 jitter = vec3(hash(aStrip) - 0.5, hash(aStrip + 17.3) - 0.5, 0.0) * 0.34 * abs(aNormal.z);
  vNormal = mat3(uModel) * (M * (aNormal + jitter));
  vWorld = world.xyz;
  vUv = aPos.xy;
  vFace = aNormal.z;
  vGlow = push * 0.5 + hi * 0.38 + shine * 0.3;
  gl_Position = uProj * world;
}
`;

export const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec3 vNormal;
in vec3 vWorld;
in vec2 vUv;
in float vFace;
in float vGlow;

uniform vec3 uFront;
uniform vec3 uBack;
uniform vec3 uEdgeDark;
uniform vec3 uEdgeLight;
uniform vec3 uLight;
uniform float uEye;   // distance de la caméra (z)
uniform float uAlpha; // opacité du ruban (alpha prémultiplié)

out vec4 outColor;

void main() {
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) {
    n = -n;
  }
  float diff = max(dot(n, uLight), 0.0);
  vec3 view = normalize(vec3(0.0, 0.0, uEye) - vWorld);
  float spec = pow(max(dot(n, normalize(uLight + view)), 0.0), 26.0);
  vec3 color;

  if (abs(vFace) > 0.5) {
    // Faces du ruban : biseau sombre au bord de chaque tuile (effet « pixel »).
    float edge = max(abs(vUv.x), abs(vUv.y));
    float bevel = smoothstep(0.38, 0.5, edge);
    color = (vFace > 0.0 ? uFront : uBack) * (0.58 + 0.44 * diff) * (1.0 - 0.26 * bevel);
    color += vec3(0.8, 0.7, 1.0) * spec * 0.45;
  } else {
    // Tranches : claires vers le haut, sombres sur les côtés.
    color = mix(uEdgeDark, uEdgeLight, smoothstep(0.1, 0.95, n.y)) * (0.8 + 0.3 * diff);
  }

  color = mix(color, vec3(1.0), clamp(vGlow, 0.0, 1.0) * 0.6);
  outColor = vec4(color * uAlpha, uAlpha);
}
`;
