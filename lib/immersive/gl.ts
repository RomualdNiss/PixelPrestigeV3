// Compilation d'un programme WebGL2 SANS bloquer le fil principal.
//
// Interroger COMPILE_STATUS / LINK_STATUS juste après `linkProgram` force le
// navigateur à attendre la fin de la compilation (souvent 50 à 300 ms, bien plus
// sur un appareil lent). Avec l'extension KHR_parallel_shader_compile, on laisse
// la compilation se faire en arrière-plan et on vient voir à chaque image si elle
// est terminée. Sans l'extension, on retombe sur la vérification classique.
//
// `done` est toujours appelé de façon asynchrone (jamais pendant cet appel), avec
// le programme lié ou `null` en cas d'échec. La fonction renvoyée annule l'attente.
export function buildProgram(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
  label: string,
  done: (program: WebGLProgram | null) => void,
): () => void {
  const vertex = gl.createShader(gl.VERTEX_SHADER);
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  const program = gl.createProgram();
  let frame = 0;
  let cancelled = false;

  if (vertex && fragment && program) {
    gl.shaderSource(vertex, vertexSource);
    gl.compileShader(vertex);
    gl.shaderSource(fragment, fragmentSource);
    gl.compileShader(fragment);
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }

  const parallel = gl.getExtension("KHR_parallel_shader_compile");

  const poll = () => {
    frame = 0;

    if (cancelled) {
      return;
    }

    if (!vertex || !fragment || !program) {
      done(null);
      return;
    }

    if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      frame = requestAnimationFrame(poll);
      return;
    }

    if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
      done(program);
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      console.warn(`[${label}]`, gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment));
    }

    done(null);
  };

  frame = requestAnimationFrame(poll);

  return () => {
    cancelled = true;
    cancelAnimationFrame(frame);
  };
}
