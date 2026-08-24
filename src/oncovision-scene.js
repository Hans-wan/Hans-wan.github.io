import * as THREE from "three";

const BG = 0xf4f4f2;
const INK = 0x1a1a1a;

/**
 * OncoVision 案例页背景：低多边形岩石群。
 * 鼠标投影到三维空间后形成排斥点，岩石按距离场被推开
 * （力随距离二次衰减），并在弹簧作用下回到漂浮基准位。
 */
export function createRockField(canvas) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setClearColor(BG, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 16, 38);

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
  camera.position.set(0, 0, 16);

  // 灰度光照：平面着色的岩石需要明暗关系
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a8a, 1.15));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.7);
  keyLight.position.set(-6, 8, 10);
  scene.add(keyLight);

  const field = new THREE.Group();
  scene.add(field);

  // --- 岩石群 ---
  const BASE_SHAPES = [
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.DodecahedronGeometry(1, 0),
  ];
  const rocks = [];
  const ROCK_COUNT = 34;

  for (let i = 0; i < ROCK_COUNT; i++) {
    const geo = BASE_SHAPES[i % BASE_SHAPES.length].clone();
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    for (let j = 0; j < pos.count; j++) {
      v.fromBufferAttribute(pos, j);
      v.multiplyScalar(0.72 + Math.random() * 0.56); // 顶点扰动 → 岩石棱角
      pos.setXYZ(j, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();

    const shade = 0.32 + Math.random() * 0.42;
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(shade, shade, shade),
        flatShading: true,
        roughness: 0.95,
        metalness: 0,
      })
    );
    // 白色棱线叠层，呼应主站线框语言
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: 0xf4f4f2, transparent: true, opacity: 0.2 })
    );
    wire.scale.setScalar(1.003);
    mesh.add(wire);

    const baseScale = 0.26 + Math.random() * 0.72;
    mesh.scale.setScalar(baseScale);
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);

    rocks.push({
      mesh,
      baseScale,
      home: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      spin: new THREE.Vector3(
        (Math.random() - 0.5) * 0.008,
        (Math.random() - 0.5) * 0.008,
        (Math.random() - 0.5) * 0.008
      ),
      bobPhase: Math.random() * Math.PI * 2,
      bobAmp: 0.25 + Math.random() * 0.5,
    });
    field.add(mesh);
  }

  // 布局：宽屏时岩石群偏右为左侧文案让位；窄屏时偏上
  function layoutHomes() {
    const wide = (canvas.clientWidth || window.innerWidth) > 880;
    for (const r of rocks) {
      let x = (Math.random() - 0.5) * 34;
      let y = (Math.random() - 0.5) * 17;
      const z = -9.5 + Math.random() * 8;
      if (wide) {
        x = x * 0.7 + 5.6;
      } else {
        y = y * 0.5 + 3.4;
        x *= 0.85;
      }
      r.home.set(x, y, z);
      r.mesh.position.copy(r.home);
    }
  }

  // --- 远景星尘（与主站呼应） ---
  const N = 500;
  const dust = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 9 + Math.random() * 14;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    dust[i * 3] = r * Math.sin(ph) * Math.cos(th);
    dust[i * 3 + 1] = r * Math.cos(ph) * 0.6;
    dust[i * 3 + 2] = -6 - Math.random() * 14;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  field.add(
    new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ color: INK, size: 0.05, transparent: true, opacity: 0.4 })
    )
  );

  // --- 指针 → 三维排斥点 ---
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2(10, 10);
  const repelPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2);
  const repelPoint = new THREE.Vector3(999, 999, 999);
  const REPEL_RADIUS = 5.6;
  const REPEL_STRENGTH = 0.17;

  function onPointerMove(e) {
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  }
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  let sy = window.scrollY;
  const onScroll = () => {
    sy = window.scrollY;
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();
  layoutHomes();

  // --- 物理与渲染循环 ---
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();
  const spring = new THREE.Vector3();

  function tick() {
    const t = clock.getElapsedTime();

    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.ray.intersectPlane(repelPlane, tmp);
    if (hit) repelPoint.copy(tmp);

    for (const r of rocks) {
      const { mesh, home, vel } = r;

      // 距离驱动的排斥力：越近推得越狠（二次衰减）
      const d = mesh.position.distanceTo(repelPoint);
      if (d < REPEL_RADIUS) {
        const falloff = Math.pow(1 - d / REPEL_RADIUS, 2);
        tmp.subVectors(mesh.position, repelPoint).normalize().multiplyScalar(falloff * REPEL_STRENGTH);
        vel.add(tmp);
      }

      vel.multiplyScalar(0.9);
      mesh.position.add(vel);

      // 弹簧回归漂浮基准位（带上下浮动）
      spring.copy(home);
      spring.y += Math.sin(t * 0.7 + r.bobPhase) * r.bobAmp * 0.35;
      mesh.position.lerp(spring, 0.028);

      // 排斥带来的旋转与挤压
      const speed = vel.length();
      mesh.rotation.x += r.spin.x + speed * 0.02;
      mesh.rotation.y += r.spin.y + speed * 0.016;
      mesh.scale.setScalar(r.baseScale * (1 + Math.min(speed, 0.5) * 0.4));
    }

    field.rotation.y = sy * 0.0003;
    camera.position.y = -sy * 0.0012;
    camera.lookAt(2.2, 0, 0);

    renderer.render(scene, camera);
  }

  if (reduced) {
    renderer.render(scene, camera);
    return makeDisposer();
  }

  let hidden = document.hidden;
  let rafId = null;

  function loop() {
    if (hidden) {
      rafId = null;
      return;
    }
    tick();
    rafId = requestAnimationFrame(loop);
  }
  loop();

  function onVisibility() {
    const wasHidden = hidden;
    hidden = document.hidden;
    if (!hidden && wasHidden && rafId === null) {
      clock.getDelta();
      loop();
    }
  }
  document.addEventListener("visibilitychange", onVisibility);

  function makeDisposer() {
    return {
      dispose() {
        cancelAnimationFrame(rafId);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", resize);
        document.removeEventListener("visibilitychange", onVisibility);
        scene.traverse((obj) => {
          obj.geometry?.dispose();
          obj.material?.dispose();
        });
        renderer.dispose();
      },
    };
  }

  return makeDisposer();
}
