import type { Material } from "three";
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Points,
  Scene,
  ShaderMaterial,
  Shape,
  Vector3,
  WebGLRenderer,
} from "three";

// Model space matches the illustration's 640 × 566 artboard. An orthographic lens
// keeps the four engraved planes aligned with the callouts as the stack opens.
const plane = new Shape();
const half = 178;
const radius = 29;
plane.moveTo(-half + radius, -half);
for (let i = 0; i < 4; i++) {
  const angle = (i * Math.PI) / 2;
  plane.absarc(
    (i === 0 || i === 1 ? 1 : -1) * (half - radius),
    (i === 0 || i === 3 ? -1 : 1) * (half - radius),
    radius,
    angle - Math.PI / 2,
    angle,
    false,
  );
}
plane.closePath();

function plateMaterial(top: boolean, time: { value: number }) {
  return new ShaderMaterial({
    uniforms: { time, top: { value: top } },
    vertexShader: `
      varying vec3 local;
      varying vec3 normalView;
      void main(){
        local = position;
        normalView = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float time;
      uniform bool top;
      varying vec3 local;
      varying vec3 normalView;
      void main(){
        vec2 uv = local.xy / 178.;
        vec2 edge = abs(local.xy)-149.;
        float dist = 29. - length(max(edge,0.)) - min(max(edge.x,edge.y),0.);
        vec3 n = normalize(normalView);
        float gloss = pow(max(0.,dot(n,normalize(vec3(-.66,.45,.68)))),6.);
        float light = .5+.5*cos(uv.x*3.0+uv.y*1.55+time*.8);
        float band = exp(-pow(abs(uv.x+.28*uv.y - 1.55*sin(time*.56)),2.)*44.);
        float rim = 1.-smoothstep(.25,1.85,abs(dist-5.));
        vec3 base;
        if(local.z>17.9) {
          if(top){
            base=mix(vec3(.008,.047,.70),vec3(.044,.25,1.),light);
            base += vec3(.11,.28,.34)*band;
          } else {
            base=mix(vec3(.24,.47,1.),vec3(.74,.90,1.),smoothstep(-2.,48.,dist));
            vec2 grid = abs(fract(local.xy/24.+.5)-.5)/max(fwidth(local.xy/24.),vec2(.001));
            base -= vec3(.13,.09,0.)*(1.-smoothstep(.0,.95,min(grid.x,grid.y)));
            base += .15*band;
          }
          base=mix(base,vec3(.75,.94,1.),rim*.68);
        }else{
          float stripe = .5+.5*sin(uv.x*12.+uv.y*13.+.4*sin(time));
          base = top ? mix(vec3(.003,.019,.31),vec3(.02,.13,.94),stripe)
                     : mix(vec3(.10,.29,.81),vec3(.65,.88,1.),stripe);
          base+=gloss*.4+band*.42;
          float bevel=smoothstep(14.,20.6,local.z)+1.-smoothstep(-2.6,2.,local.z);
          base=mix(base,vec3(.86,.98,1.),bevel*.83);
          float beam = pow(.5+.5*cos(atan(uv.y,uv.x)*2.+time*2.6),14.);
          base+=vec3(.64,.9,1.)*beam*exp(-abs(local.z-8.)*.45);
        }
        gl_FragColor=vec4(base,1.);
        #include <colorspace_fragment>
      }`,
  });
}

// A raised enamel wordmark, with the same outline as the header mark.
function emblem() {
  const shape = new Shape();
  for (const [x, y] of [
    [0, 3],
    [9, 3],
    [14, 22],
    [20, 3],
    [28, 3],
    [33.5, 22],
    [39, 3],
    [48, 3],
    [38, 35],
    [29, 35],
    [24, 18],
    [18.5, 35],
    [9.5, 35],
  ] as const) {
    if (x === 0) shape.moveTo(-96, 64);
    else shape.lineTo((x - 24) * 4, (19 - y) * 4);
  }
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, {
    depth: 4,
    bevelSize: 1,
    bevelThickness: 1,
    bevelSegments: 3,
  });
  const mark = new Mesh(geometry, [
    new MeshBasicMaterial({ color: 0xffffff }),
    new MeshBasicMaterial({ color: 0xb6d7ff }),
  ]);
  mark.rotation.x = -Math.PI / 2;
  mark.position.y = 22;
  return mark;
}

// Sample the luminous trails once. The vertex shader advances their heads without
// uploading new vertex buffers or spawning an animation loop for each strand.
function streams(time: { value: number }, spread: { value: number }) {
  const positions: number[] = [],
    phases: number[] = [];
  for (let side = -1; side <= 1; side += 2)
    for (let lane = 0; lane < 7; lane++) {
      const h = (lane - 3) * 58;
      const curve = new CatmullRomCurve3([
        new Vector3(side * 351, h, 0),
        new Vector3(side * 288, h * 0.93, 0),
        new Vector3(side * 248, h * 0.56, 0),
        new Vector3(side * 196, h * 0.42, 0),
        new Vector3(side * 135, h * 0.25, 0),
        new Vector3(0, 0, 0),
      ]);
      const samples = curve.getSpacedPoints(180);
      samples.forEach((p, j) => {
        positions.push(p.x, p.y, p.z);
        phases.push(j / 180, lane * 0.379 + side * 0.25);
      });
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("phase", new Float32BufferAttribute(phases, 2));
  const material = new ShaderMaterial({
    uniforms: { time, spread, tint: { value: new Color("#296dff") } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec2 phase;
      uniform float time;
      uniform float spread;
      varying float intensity;
      void main(){
        float head=fract(time*.31+phase.y);
        float gap=fract(head-phase.x);
        intensity=(.18+.82*exp(-gap*19.))*(1.-spread)*smoothstep(0.,.16,phase.x);
        gl_PointSize=1.+5.*intensity;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      varying float intensity;
      void main(){
        gl_FragColor=vec4(tint,intensity*(1.-smoothstep(.18,.5,length(gl_PointCoord-.5))));
        #include <colorspace_fragment>
      }`,
  });
  return new Points(geometry, material);
}

export function mountScene(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
  show: () => void,
) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-320, 320, 283, -283, 1, 2400);
  camera.position.z = 1000;
  const carrier = new Group();
  const stack = new Group();
  const time = { value: 0 },
    spread = { value: 0 };
  scene.add(carrier, streams(time, spread));
  carrier.add(stack);
  const slab = new ExtrudeGeometry(plane, {
    depth: 18,
    bevelSize: 3,
    bevelThickness: 3,
    bevelSegments: 4,
    curveSegments: 12,
  });
  const glass = plateMaterial(false, time),
    blue = plateMaterial(true, time);
  const layers = Array.from({ length: 4 }, (_, i) => {
    const layer = new Group();
    const surface = new Mesh(slab, i === 3 ? blue : glass);
    surface.rotation.x = -Math.PI / 2;
    layer.add(surface);
    if (i === 3) layer.add(emblem());
    stack.add(layer);
    return layer;
  });
  let firstFrame = true;
  let frame = 0,
    last = 0,
    visible = true,
    paused = true,
    open = false,
    x = 0,
    y = 0,
    dx = 0,
    dy = 0;
  function draw(now: number) {
    frame = 0;
    if (!visible || document.hidden || context.isContextLost()) return;
    const dt = Math.min(0.06, (now - last) / 1000);
    if (!paused && dt < 1 / 40) {
      wake();
      return;
    }
    last = now;
    const blend = paused ? 1 : 1 - Math.exp(-dt * 7);
    spread.value += (Number(open) - spread.value) * blend;
    dx += (x - dx) * blend;
    dy += (y - dy) * blend;
    if (!paused) time.value += dt;
    const t = time.value,
      s = spread.value,
      free = 1 - s;
    carrier.position.set(-75 * s, -4 + free * 11 * Math.sin(t * 1.5), 0);
    carrier.scale.setScalar(1 - 0.14 * s);
    carrier.rotation.x = 0.55 + free * (dy * 0.125 + Math.sin(t * 0.83) * 0.042);
    stack.rotation.y = Math.PI / 4 + free * (dx * 0.23 + Math.sin(t * 0.68) * 0.16);
    layers.forEach((layer, i) => {
      layer.position.y = (i - 1.5) * (75 + 33 * s + free * 6 * Math.sin(t * 1.68)) - 9;
      layer.rotation.y = free * (i - 1.5) * 0.038 * Math.sin(t * 1.6);
    });
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      show();
    }
    if (!paused) wake();
  }
  function wake() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }
  const resize = new ResizeObserver(() => {
    const width = canvas.clientWidth;
    if (width > 0) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.setSize(width, (width * 566) / 640, false);
      wake();
    }
  });
  const viewport = new IntersectionObserver((entries) => {
    visible = Boolean(entries[0]?.isIntersecting);
    if (visible) wake();
  });
  viewport.observe(canvas);
  resize.observe(canvas);
  document.addEventListener("visibilitychange", wake);
  const restored = () => {
    firstFrame = true;
    wake();
  };
  canvas.addEventListener("webglcontextrestored", restored);
  return {
    update(expanded: boolean, stop: boolean) {
      open = expanded;
      paused = stop;
      wake();
    },
    aim(horizontal: number, vertical: number) {
      if (!paused) {
        x = horizontal;
        y = vertical;
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      viewport.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", wake);
      canvas.removeEventListener("webglcontextrestored", restored);
      const materials = new Set<Material>();
      scene.traverse((object) => {
        if (object instanceof Mesh || object instanceof Points) {
          object.geometry.dispose();
          for (const m of [object.material].flat()) materials.add(m);
        }
      });
      for (const m of materials) m.dispose();
      renderer.dispose();
    },
  };
}
