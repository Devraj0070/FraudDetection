'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const TILES = [
  ['Rent', '₹12,000', 'Approved', '#2B3BFF'], ['New payee', '₹85,000', 'In review', '#FFC21A'],
  ['Groceries', '₹1,240', 'Approved', '#00B978'], ['Rapid retry', '₹49,999', 'Blocked', '#FF3D7F'],
  ['Electricity', '₹2,310', 'Approved', '#7A4DFF'], ['Friend', '₹500', 'Approved', '#FF7A1A'],
];

// Sample payments printed on a belt that runs over rollers.
function beltTexture() {
  const c = document.createElement('canvas');
  c.width = 2400; c.height = 320;
  const g = c.getContext('2d')!;
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, c.width, c.height);
  TILES.forEach(([name, amount, status, colour], i) => {
    const x = i * 400 + 14;
    g.fillStyle = colour; g.beginPath(); g.roundRect(x, 22, 372, 276, 34); g.fill();
    g.fillStyle = colour === '#FFC21A' ? '#14141C' : '#FFFFFF';
    g.font = '500 40px system-ui'; g.fillText(name, x + 32, 86);
    g.font = '800 72px system-ui'; g.fillText(amount, x + 32, 176);
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.roundRect(x + 30, 214, 230, 58, 29); g.fill();
    g.fillStyle = '#14141C'; g.font = '700 32px system-ui'; g.fillText(status, x + 56, 254);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export default function PaymentRibbon({ className = '', still = false }: { className?: string; still?: boolean }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8890c0, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(-3, 5, 8);
    scene.add(sun);
    const world = new THREE.Group();
    scene.add(world);

    const path = new THREE.CatmullRomCurve3(
      [[-7, -4.6, -1], [-3.8, -3.6, 0.5], [-1.6, -0.4, 1], [0.4, -2, -0.4], [1.8, 1.6, 0], [3.2, 0.9, 1], [4.2, 3.6, 0], [7, 4.8, -2]]
        .map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    );
    const sideAt = (u: number) => {
      const t = path.getTangentAt(u);
      const s = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 0, 1), t).normalize();
      return s.applyAxisAngle(t, Math.sin(u * Math.PI * 3) * 0.45);
    };

    const N = 320;
    const pos: number[] = [], uv: number[] = [], index: number[] = [];
    const length = path.getLength();
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = path.getPointAt(u), s = sideAt(u).multiplyScalar(0.72);
      pos.push(p.x - s.x, p.y - s.y, p.z - s.z, p.x + s.x, p.y + s.y, p.z + s.z);
      const along = (u * length) / 10.8; // one set of tiles every 10.8 units
      uv.push(along, 0, along, 1);
      if (i < N) { const a = i * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    const texture = beltTexture();
    world.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })));

    const metal = new THREE.MeshStandardMaterial({ color: 0xe9ebf5, roughness: 0.25, metalness: 0.35 });
    const rollers: THREE.Mesh[] = [];
    [0.16, 0.3, 0.45, 0.58, 0.72, 0.85].forEach((u, i) => {
      const side = sideAt(u);
      const roller = new THREE.Group();
      roller.position.copy(path.getPointAt(u));
      roller.position.z -= 0.36;
      roller.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), side);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 1.75, 40), metal);
      roller.add(drum);
      const cap = new THREE.MeshStandardMaterial({ color: TILES[i][3], roughness: 0.3 });
      [-0.98, 0.98].forEach((y) => {
        const end = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 6), cap);
        end.position.y = y;
        roller.add(end);
        rollers.push(end);
      });
      world.add(roller);
    });

    const reduced = still || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let eased = 0;
    const draw = () => {
      world.rotation.y = -0.18 + eased * 0.55;
      world.position.y = eased * 1.5;
      renderer.render(scene, camera);
    };
    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = Math.max(13.5, 4.4 / (0.344 * camera.aspect));
      camera.updateProjectionMatrix();
      draw();
    });
    resize.observe(el);

    const clock = new THREE.Clock();
    if (!reduced) renderer.setAnimationLoop(() => {
      const d = Math.min(clock.getDelta(), 0.05);
      texture.offset.x += d * 0.045;
      rollers.forEach((r) => { r.rotation.y += d; });
      const r = el.closest('section')!.getBoundingClientRect();
      const target = Math.min(Math.max(-r.top / Math.max(r.height - window.innerHeight, 1), 0), 1);
      eased += (target - eased) * 0.07;
      draw();
    });

    return () => {
      renderer.setAnimationLoop(null);
      resize.disconnect();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); }
      });
      texture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [still]);

  return <div ref={host} aria-hidden="true" className={className} />;
}
