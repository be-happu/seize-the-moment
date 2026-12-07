// 3D-фон: монохромные «стеклянно-металлические» фигуры плавают в тумане и следят за мышью.
(function () {
  const canvas = document.getElementById('bg3d');
  if (!window.THREE || !canvas) { document.body.classList.add('no3d'); return; }

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); }
  catch (e) { document.body.classList.add('no3d'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(0x060607, 1);
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x060607, 9, 26);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 60);
  camera.position.set(0, 0, 12);

  // свет
  scene.add(new THREE.HemisphereLight(0xffffff, 0x111114, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfc3cc, 0.9); rim.position.set(-6, -3, -4); scene.add(rim);
  const moving = new THREE.PointLight(0xffffff, 1.6, 22); scene.add(moving);

  // простая карта отражений — градиент студии, чтобы металл блестел
  const envCanvas = document.createElement('canvas'); envCanvas.width = 64; envCanvas.height = 32;
  const g = envCanvas.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 32);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.45, '#6b6b72'); grad.addColorStop(0.55, '#1a1a1d'); grad.addColorStop(1, '#000000');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 32);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(10, 6, 8, 3); g.fillRect(40, 4, 14, 2);
  const env = new THREE.CanvasTexture(envCanvas); env.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(env).texture;

  const mats = [
    new THREE.MeshStandardMaterial({ color: 0xf2f2f4, metalness: 1, roughness: 0.18 }),
    new THREE.MeshStandardMaterial({ color: 0x8d8d95, metalness: 0.9, roughness: 0.32 }),
    new THREE.MeshStandardMaterial({ color: 0x222226, metalness: 0.6, roughness: 0.25 }),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.05, transmission: 0.9, thickness: 1.2, transparent: true, opacity: 0.55 }),
  ];
  const geos = [
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.TorusGeometry(0.8, 0.28, 24, 64),
    new THREE.TorusKnotGeometry(0.62, 0.2, 128, 16),
    new THREE.SphereGeometry(0.85, 48, 48),
    new THREE.OctahedronGeometry(0.95, 0),
    new THREE.CylinderGeometry(0.45, 0.45, 1.6, 32),
  ];

  const objs = [];
  const N = innerWidth < 700 ? 11 : 18;
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(geos[i % geos.length], mats[i % mats.length]);
    const s = 0.8 + Math.random() * 1.3;
    m.scale.setScalar(s);
    m.position.set((Math.random() - 0.5) * 22, (Math.random() - 0.5) * 13, -Math.random() * 12 + 1);
    m.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    m.userData = { base: m.position.clone(), spin: (Math.random() - 0.5) * 0.6, amp: 0.3 + Math.random() * 0.6, ph: Math.random() * 6.28, sp: 0.2 + Math.random() * 0.35 };
    scene.add(m); objs.push(m);
  }

  // пыль
  const dustGeo = new THREE.BufferGeometry();
  const P = 700, pos = new Float32Array(P * 3);
  for (let i = 0; i < P; i++) { pos[i * 3] = (Math.random() - 0.5) * 40; pos[i * 3 + 1] = (Math.random() - 0.5) * 24; pos[i * 3 + 2] = -Math.random() * 20; }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.03, transparent: true, opacity: 0.55 }));
  scene.add(dust);

  // мышь / гироскоп
  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; });
  addEventListener('deviceorientation', e => { if (e.gamma != null) { tx = e.gamma / 60; ty = (e.beta - 45) / 60; } });

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.z = w < h ? 16 : 12; // на телефоне отодвигаем камеру
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // интро может «влететь» в сцену
  window.STM_SCENE = { boost: 0 };

  const clock = new THREE.Clock();
  let running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { clock.getDelta(); loop(); } });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function loop() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    const boost = window.STM_SCENE.boost *= 0.94;
    camera.position.x = mx * 2.2; camera.position.y = -my * 1.4;
    camera.lookAt(0, 0, -3);
    for (const o of objs) {
      const u = o.userData;
      o.rotation.x += u.spin * dt * (still ? 0 : 1) * (1 + boost * 8);
      o.rotation.y += u.spin * 0.7 * dt * (still ? 0 : 1) * (1 + boost * 8);
      o.position.y = u.base.y + Math.sin(t * u.sp + u.ph) * u.amp;
      o.position.z = u.base.z + boost * 6;
    }
    dust.rotation.y = t * 0.01; dust.position.z = boost * 4;
    moving.position.set(Math.sin(t * 0.4) * 7, Math.cos(t * 0.3) * 4, 4);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  loop();
})();
