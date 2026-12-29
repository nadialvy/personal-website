import { useEffect, useRef } from "react";
import * as THREE from "three";

const CONTENT_WIDTH = 896;
const SPEED = 0.45;

const vertexShader = `
  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = `
  precision highp float;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uColumn;

  const float TAU = 6.28318530718;

  float hash(float n) {
    return fract(sin(n * 127.1) * 43758.5453);
  }

  float grain(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  // x: soft body, y: hot core
  vec2 streaks(vec2 p, float cells, float seed) {
    float radius = max(length(p), 0.08);
    float a = (atan(p.y, p.x) / TAU + 0.5) * cells;
    float id = floor(a) + seed;

    // 1/radius gives the perspective, time pushes it outward
    float depth = 0.62 / radius * (0.7 + 0.6 * hash(id + 9.2));
    float phase = depth + uTime * (0.7 + 0.6 * hash(id + 4.4)) + hash(id + 5.1) * 7.0;
    float along = fract(phase);
    float rnd = hash(id * 1.7 + floor(phase) * 13.3);
    if (rnd < 0.45) return vec2(0.0);

    float len = mix(0.35, 0.95, hash(id + 2.6));
    float tail = clamp(along / len, 0.0, 1.0);
    float body = smoothstep(0.0, 0.07, along) * pow(1.0 - tail, 0.8);

    float offset = 0.5 + (hash(id + 3.7) - 0.5) * 0.3;
    float across = abs(fract(a) - offset);
    float width = mix(0.05, 0.17, rnd * rnd * rnd) * (1.0 - 0.8 * tail);
    float soft = exp(-pow(across / width, 2.0)) * (1.0 - smoothstep(0.26, 0.35, across));
    float hot = exp(-pow(across / (width * 0.5), 2.0)) * (1.0 - tail);

    return vec2(soft, hot) * body * mix(0.2, 1.0, pow(hash(id + 8.8), 2.0));
  }

  vec2 field(vec2 p) {
    return streaks(p, 128.0, 0.0) + streaks(p, 76.0, 300.0) * 0.8;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / uResolution * 2.0 - 1.0;
    vec2 p = uv * vec2(uResolution.x / uResolution.y, 1.0);

    // lens split: red trails inside, blue leads outside
    vec2 r = field(p * 1.02 + vec2(0.0, 0.0035));
    vec2 g = field(p);
    vec2 b = field(p * 0.976 - vec2(0.0, 0.0035));

    vec3 color = vec3(
      r.x * 0.62 + r.y * 0.62,
      g.x * 0.22 + g.y * 1.05,
      b.x * 1.05 + b.y * 0.60
    );

    float edge = smoothstep(0.05, 0.75, length(uv));
    // keep the text column calm
    float column = mix(0.55, 1.0, smoothstep(uColumn * 0.9, uColumn * 1.25, abs(uv.x)));
    color *= edge * column * 0.68;

    color += (grain(gl_FragCoord.xy + fract(uTime * 37.0) * 91.0) - 0.5) * 0.05;
    gl_FragColor = vec4(max(color + vec3(0.072, 0.070, 0.078), 0.0), 1.0);
  }
`;

const MeteorBackground = () => {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.Camera();
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 10 },
        uResolution: { value: new THREE.Vector2() },
        uColumn: { value: 1 },
      },
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);

    const render = () => renderer.render(scene, camera);

    const resize = () => {
      const { clientWidth, clientHeight } = container;
      renderer.setSize(clientWidth, clientHeight);
      renderer.getDrawingBufferSize(material.uniforms.uResolution.value);
      material.uniforms.uColumn.value = CONTENT_WIDTH / clientWidth;
      render();
    };
    resize();
    window.addEventListener("resize", resize);

    let frameId;
    const clock = new THREE.Clock();
    const animate = () => {
      material.uniforms.uTime.value += Math.min(clock.getDelta(), 0.1) * SPEED;
      render();
      frameId = requestAnimationFrame(animate);
    };
    if (!reducedMotion) animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 -z-10 pointer-events-none"
      aria-hidden="true"
    />
  );
};

export default MeteorBackground;
