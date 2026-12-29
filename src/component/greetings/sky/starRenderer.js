import { FIELD } from "./catalogue";
import { LIGHT_RADIUS } from "./helpers";

const TRAIL_STEPS = 28;

const ROTATE = `
  vec2 turn(vec2 p, float angle) {
    float s = sin(angle), c = cos(angle);
    return vec2(p.x * c - p.y * s, p.x * s + p.y * c) + pole;
  }
  vec4 toClip(vec2 p) {
    return vec4(p.x / res.x * 2. - 1., 1. - p.y / res.y * 2., 0., 1.);
  }
`;

const STAR_VERTEX = `
  attribute vec4 a;
  attribute float k;
  uniform vec2 res, pole, light;
  uniform float dpr, rot, power, seen, time, dark;
  varying float vAlpha, vRadius;
  ${ROTATE}
  void main() {
    vec2 p = turn(a.xy, rot);
    gl_Position = toClip(p);
    float near = power * pow(max(0., 1. - distance(p, light) / ${LIGHT_RADIUS}.), 1.4);
    float radius = .42 + 3.5 * pow(.655, a.z - 1.);
    radius = max(radius, k > .5 && k < 1.5 ? .55 : .5);
    float faint = smoothstep(3., 7., a.z);
    float alpha = 0.;
    if (k < .5) alpha = mix(mix(1., .5, faint), mix(.95, .3, faint), dark);
    else if (k < 1.5) alpha = mix(.5, .4, dark) * (.5 + .8 * a.w);
    float twinkle = .5 + .5 * sin(time * (.7 + a.w * 1.9) + a.w * 90.);
    alpha *= 1. - .24 * (k < .5 ? 1. : .4) * twinkle;
    alpha = min(1., alpha + near * (k > 1.5 ? .85 : .75));
    alpha *= smoothstep(0., .35, seen * 1.35 - a.w);
    vRadius = radius * (1. + near * .4) * dpr;
    vAlpha = alpha;
    gl_PointSize = 2. * vRadius + 2.;
  }
`;

const STAR_FRAGMENT = `
  precision highp float;
  varying float vAlpha, vRadius;
  uniform float dark;
  void main() {
    float d = length(gl_PointCoord - .5) * (2. * vRadius + 2.);
    gl_FragColor = vec4(vec3(dark), 1.) * vAlpha * clamp(vRadius - d + .5, 0., 1.);
  }
`;

const TRAIL_VERTEX = `
  attribute vec4 a;
  attribute float k;
  uniform vec2 res, pole;
  uniform float rot, trail;
  varying float vAlpha;
  ${ROTATE}
  void main() {
    gl_Position = toClip(turn(a.xy, rot - k * trail));
    vAlpha = mix(.62, .14, smoothstep(2., 6.6, a.z)) * (1. - k * .65) * smoothstep(0., .06, trail);
  }
`;

const TRAIL_FRAGMENT = `
  precision highp float;
  varying float vAlpha;
  uniform float dark;
  void main() {
    gl_FragColor = vec4(vec3(dark), 1.) * vAlpha;
  }
`;

const UNIFORMS = [
  "res",
  "pole",
  "light",
  "dpr",
  "rot",
  "power",
  "seen",
  "time",
  "dark",
  "trail",
];

const nextFrame = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 16);
  });

export async function createStarRenderer(canvas) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
  });
  if (!gl) return null;

  const compile = (vertex, fragment) => {
    const program = gl.createProgram();
    [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ].forEach(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    });
    gl.bindAttribLocation(program, 0, "a");
    gl.bindAttribLocation(program, 1, "k");
    gl.linkProgram(program);
    return program;
  };

  // asking for the result too early would freeze the page while it compiles
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const finish = async (program) => {
    const isPending = () =>
      parallel &&
      !gl.isContextLost() &&
      !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR);
    while (isPending()) await nextFrame();
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    const uniforms = UNIFORMS.map((name) => [
      name,
      gl.getUniformLocation(program, name),
    ]).filter(([, location]) => location);
    return { program, uniforms, buffer: gl.createBuffer(), count: 0 };
  };

  const [stars, trails] = await Promise.all(
    [
      compile(STAR_VERTEX, STAR_FRAGMENT),
      compile(TRAIL_VERTEX, TRAIL_FRAGMENT),
    ].map(finish),
  );
  if (!stars || !trails) return null;

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);

  const fill = (layer, values) => {
    layer.count = values.length / 5;
    gl.bindBuffer(gl.ARRAY_BUFFER, layer.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
  };

  const run = ({ program, uniforms, buffer, count }, mode, values) => {
    gl.useProgram(program);
    uniforms.forEach(([name, location]) => {
      const value = [values[name]].flat();
      gl[`uniform${value.length}f`](location, ...value);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
    gl.drawArrays(mode, 0, count);
  };

  return {
    isLost: () => gl.isContextLost(),
    upload(catalogue, figureStars) {
      fill(stars, catalogue.flat());
      const bright = catalogue.filter(
        ([, , magnitude, , kind]) => kind === FIELD && magnitude < 6.7,
      );
      const segments = [];
      [...bright, ...figureStars].forEach(([x, y, magnitude]) => {
        for (let i = 0; i < TRAIL_STEPS; i++) {
          segments.push(x, y, magnitude, 0, i / TRAIL_STEPS);
          segments.push(x, y, magnitude, 0, (i + 1) / TRAIL_STEPS);
        }
      });
      fill(trails, segments);
    },
    draw(values) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (values.trail > 0.001) run(trails, gl.LINES, values);
      run(stars, gl.POINTS, values);
    },
    destroy() {
      [stars, trails].forEach(({ program, buffer }) => {
        gl.deleteProgram(program);
        gl.deleteBuffer(buffer);
      });
    },
  };
}
