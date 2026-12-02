import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import './MetroGlobe.css';

/* ─────────────────────────────────────────────────────────
   MetroGlobe — Three.js animated sphere representing
   India's metro network with glowing station dots,
   animated orbital rings, and particle field.
───────────────────────────────────────────────────────── */
export default function MetroGlobe({ className = '' }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    // ── Scene Setup ────────────────────────────────────
    const scene    = new THREE.Scene();
    const W = el.clientWidth  || 600;
    const H = el.clientHeight || 600;
    const camera   = new THREE.PerspectiveCamera(45, W / H, 0.1, 100);
    camera.position.set(0, 0, 3.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    renderer.domElement.classList.add('metro-globe-canvas');

    // ── Globe Sphere ───────────────────────────────────
    const globeGeo  = new THREE.SphereGeometry(1, 64, 64);
    const globeMat  = new THREE.MeshPhongMaterial({
      color:       0x0d1b3e,
      emissive:    0x050d1f,
      shininess:   80,
      transparent: true,
      opacity:     0.95,
    });
    const globe = new THREE.Mesh(globeGeo, globeMat);
    scene.add(globe);

    // ── Wireframe Overlay ──────────────────────────────
    const wireMat = new THREE.MeshBasicMaterial({
      color:       0x1e3a6e,
      wireframe:   true,
      transparent: true,
      opacity:     0.15,
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.002, 24, 24), wireMat));

    // ── Atmosphere Glow ────────────────────────────────
    const atmGeo = new THREE.SphereGeometry(1.15, 32, 32);
    const atmMat = new THREE.MeshBasicMaterial({
      color:       0x3b5bdb,
      transparent: true,
      opacity:     0.07,
      side:        THREE.BackSide,
    });
    scene.add(new THREE.Mesh(atmGeo, atmMat));

    // ── Station Dots (metro cities on sphere surface) ──
    const stationPositions = [
      // Lat/Lon for major Indian metro cities (approx.)
      { lat: 28.6,  lon: 77.2  }, // Delhi
      { lat: 19.1,  lon: 72.9  }, // Mumbai
      { lat: 12.9,  lon: 77.6  }, // Bangalore
      { lat: 13.1,  lon: 80.3  }, // Chennai
      { lat: 17.4,  lon: 78.5  }, // Hyderabad
      { lat: 22.6,  lon: 88.4  }, // Kolkata
      { lat: 23.0,  lon: 72.6  }, // Ahmedabad
      { lat: 18.5,  lon: 73.9  }, // Pune
      { lat: 10.0,  lon: 76.3  }, // Kochi
      { lat: 26.9,  lon: 80.9  }, // Lucknow
      { lat: 26.5,  lon: 80.3  }, // Kanpur
      { lat: 26.9,  lon: 75.8  }, // Jaipur
      { lat: 27.2,  lon: 78.0  }, // Agra
      { lat: 21.1,  lon: 79.1  }, // Nagpur
      { lat: 19.0,  lon: 73.0  }, // Navi Mumbai
    ];

    function latLonToVec3(lat, lon, r = 1.0) {
      const phi   = (90 - lat)  * (Math.PI / 180);
      const theta = (lon + 180) * (Math.PI / 180);
      return new THREE.Vector3(
        -r * Math.sin(phi) * Math.cos(theta),
         r * Math.cos(phi),
         r * Math.sin(phi) * Math.sin(theta)
      );
    }

    const dotGeo  = new THREE.SphereGeometry(0.018, 8, 8);
    const dots = stationPositions.map((s, i) => {
      const colors = [0xa78bfa, 0x60a5fa, 0xfbbf24, 0x34d399, 0xf472b6];
      const mat  = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(dotGeo, mat);
      const pos  = latLonToVec3(s.lat, s.lon, 1.02);
      mesh.position.copy(pos);
      globe.add(mesh);
      return mesh;
    });

    // ── Connection Lines between cities ────────────────
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x4f46e5,
      transparent: true,
      opacity: 0.25,
    });

    const connections = [[0,1],[0,5],[1,3],[1,4],[2,3],[2,4],[5,9],[9,11]];
    connections.forEach(([a, b]) => {
      const posA = latLonToVec3(stationPositions[a].lat, stationPositions[a].lon, 1.02);
      const posB = latLonToVec3(stationPositions[b].lat, stationPositions[b].lon, 1.02);
      const mid = posA.clone().add(posB).multiplyScalar(0.5).normalize().multiplyScalar(1.08);
      const curve = new THREE.QuadraticBezierCurve3(posA, mid, posB);
      const pts   = curve.getPoints(30);
      const geo   = new THREE.BufferGeometry().setFromPoints(pts);
      globe.add(new THREE.Line(geo, lineMat));
    });

    // ── Orbital Rings ──────────────────────────────────
    function makeRing(r, tilt, color, opacity) {
      const geo = new THREE.TorusGeometry(r, 0.004, 8, 80);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = tilt;
      scene.add(mesh);
      return mesh;
    }

    const ring1 = makeRing(1.35, Math.PI / 6,   0x7c3aed, 0.4);
    const ring2 = makeRing(1.5,  -Math.PI / 4,  0x2563eb, 0.25);
    const ring3 = makeRing(1.65, Math.PI / 2.5, 0x06b6d4, 0.15);

    // ── Orbiting Satellite dot on ring1 ───────────────
    const satGeo = new THREE.SphereGeometry(0.025, 8, 8);
    const satMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const satellite = new THREE.Mesh(satGeo, satMat);
    scene.add(satellite);

    // ── Particle Field ─────────────────────────────────
    const particleCount = 800;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i++) {
      pPositions[i] = (Math.random() - 0.5) * 8;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x6366f1,
      size:  0.012,
      transparent: true,
      opacity: 0.5,
    });
    scene.add(new THREE.Points(pGeo, pMat));

    // ── Lighting ───────────────────────────────────────
    scene.add(new THREE.AmbientLight(0x1e1b4b, 2));
    const dirLight = new THREE.DirectionalLight(0x818cf8, 3);
    dirLight.position.set(5, 3, 5);
    scene.add(dirLight);
    const pointLight = new THREE.PointLight(0x3b82f6, 2, 10);
    pointLight.position.set(-3, 2, 2);
    scene.add(pointLight);

    // ── Resize ─────────────────────────────────────────
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth  || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    ro.observe(el);

    // ── Mouse influence ────────────────────────────────
    let mouseX = 0, mouseY = 0;
    const onMouseMove = e => {
      const r = el.getBoundingClientRect();
      mouseX = ((e.clientX - r.left) / r.width  - 0.5) * 2;
      mouseY = ((e.clientY - r.top)  / r.height - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    // ── Animation ──────────────────────────────────────
    const clock = new THREE.Clock();
    let raf;
    const tick = () => {
      const t = clock.getElapsedTime();

      // Globe rotation
      globe.rotation.y = t * 0.12 + mouseX * 0.3;
      globe.rotation.x = mouseY * 0.15;

      // Rings
      ring1.rotation.z = t * 0.4;
      ring2.rotation.y = t * 0.3;
      ring3.rotation.x = t * 0.2;

      // Satellite orbit on ring1
      const satAngle = t * 0.8;
      satellite.position.set(
        Math.cos(satAngle) * 1.35,
        Math.sin(satAngle * 0.5) * 0.3,
        Math.sin(satAngle) * 1.35 * Math.cos(Math.PI / 6)
      );

      // Pulsing dots
      dots.forEach((d, i) => {
        const s = 1 + 0.3 * Math.sin(t * 2 + i * 0.8);
        d.scale.setScalar(s);
      });

      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    // ── Cleanup ────────────────────────────────────────
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('mousemove', onMouseMove);
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentElement === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div ref={mountRef} className={`metro-globe-wrapper ${className}`}>
      <div className="globe-overlay-ring" aria-hidden="true" />
    </div>
  );
}
