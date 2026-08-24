import * as THREE from "three";

const BG = 0xf4f4f2;
const INK = 0x141414;

/**
 * 全屏单色 3D 背景：
 * 嵌套线框二十面体 + 轨道环 + 散射粒子 + 波形点阵地形，
 * 带鼠标视差与滚动联动。返回 { dispose } 以便卸载。
 */
export function createBackground(canvas) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setClearColor(BG, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 14, 34);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 15);

  const world = new THREE.Group();
  scene.add(world);

  // --- 核心结构：嵌套线框二十面体 ---
  const core = new THREE.Group();
  core.add(
    new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.4, 1),
      new THREE.MeshBasicMaterial({ color: INK, wireframe: true, transparent: true, opacity: 0.2 })
    )
  );
  const inner = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.9, 0),
    new THREE.MeshBasicMaterial({ color: INK, wireframe: true, transparent: true, opacity: 0.1 })
  );
  core.add(inner);
  world.add(core);

  // --- 轨道环 ---
  const rings = [];
  for (let i = 0; i < 2; i++) {
    const R = 4.6 + i * 1.1;
    const pts = [];
    for (let a = 0; a <= 128; a++) {
      const t = (a / 128) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(t) * R, 0, Math.sin(t) * R));
    }
    const ring = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.15 })
    );
    ring.rotation.set(i ? 0.9 : -0.5, i ? 0.35 : 0.2, i ? 0.25 : -0.15);
    world.add(ring);
    rings.push(ring);
  }

  // --- 散射粒子（远景星尘） ---
  const N = 700;
  const dust = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 7 + Math.random() * 13;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    dust[i * 3] = r * Math.sin(ph) * Math.cos(th);
    dust[i * 3 + 1] = r * Math.cos(ph) * 0.6;
    dust[i * 3 + 2] = -4 - Math.random() * 14;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  world.add(
    new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ color: INK, size: 0.05, transparent: true, opacity: 0.45 })
    )
  );

  // --- 波形点阵地形 ---
  const COLS = 70;
  const ROWS = 34;
  const W = 46;
  const H = 22;
  const gridPos = new Float32Array(COLS * ROWS * 3);
  let k = 0;
  for (let iz = 0; iz < ROWS; iz++) {
    for (let ix = 0; ix < COLS; ix++) {
      gridPos[k++] = -W / 2 + W * (ix / (COLS - 1));
      gridPos[k++] = 0;
      gridPos[k++] = -H / 2 + H * (iz / (ROWS - 1));
    }
  }
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute("position", new THREE.BufferAttribute(gridPos, 3));
  const terrain = new THREE.Points(
    gridGeo,
    new THREE.PointsMaterial({ color: INK, size: 0.06, transparent: true, opacity: 0.32 })
  );
  terrain.rotation.x = -1.05;
  terrain.position.set(0, -3.6, -5);
  world.add(terrain);

  function wave(t) {
    const p = gridGeo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i];
      const z = p[i + 2];
      p[i + 1] =
        Math.sin(x * 0.45 + t * 1.1) * Math.cos(z * 0.38 + t * 0.85) * 0.55 +
        Math.sin(x * 0.12 + z * 0.2 + t * 0.5) * 0.3;
    }
    gridGeo.attributes.position.needsUpdate = true;
  }

  // --- 输入：鼠标视差 + 滚动联动 ---
  let mx = 0;
  let my = 0;
  let sy = window.scrollY;
  const onPointer = (e) => {
    mx = (e.clientX / window.innerWidth) * 2 - 1;
    my = (e.clientY / window.innerHeight) * 2 - 1;
  };
  const onScroll = () => {
    sy = window.scrollY;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });

  // --- 尺寸自适应（宽屏时场景偏右，为左侧文案让位） ---
  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const wide = w > 880;
    world.position.x = wide ? 3.6 : 0;
    world.position.y = wide ? 0.2 : 1.8;
  }
  window.addEventListener("resize", resize);
  resize();

  // --- 渲染循环 ---
  const clock = new THREE.Clock();
  let camX = 0;
  let camY = 0;

  function tick() {
    const t = clock.getElapsedTime();

    core.rotation.y = t * 0.16;
    core.rotation.x = Math.sin(t * 0.23) * 0.18;
    inner.rotation.y = -t * 0.3;
    inner.rotation.z = t * 0.2;
    rings[0].rotation.y += 0.0016;
    rings[1].rotation.y -= 0.0011;
    wave(t);

    world.rotation.y = sy * 0.00045;

    camX += (mx * 0.9 - camX) * 0.045;
    camY += (-my * 0.55 - camY) * 0.045;
    camera.position.x = camX;
    camera.position.y = camY - sy * 0.0012;
    camera.lookAt(world.position.x * 0.72, world.position.y * 0.5, 0);

    renderer.render(scene, camera);
  }

  // 减少动态偏好：只渲染一帧静态画面
  if (reduced) {
    wave(0);
    core.rotation.set(0.3, 0.5, 0);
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
      clock.getDelta(); // 丢弃暂停期间累积的时间
      loop();
    }
  }
  document.addEventListener("visibilitychange", onVisibility);

  function makeDisposer() {
    return {
      dispose() {
        cancelAnimationFrame(rafId);
        window.removeEventListener("pointermove", onPointer);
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
