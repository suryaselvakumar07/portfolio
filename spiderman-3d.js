/**
 * ============================================================================
 *  3D VIRTUAL ANIMATION ENGINE (THREE.JS)
 *  1. SpiderIntroEngine: Progressive 3D shooting webs, traveling depth rings,
 *     floating 3D glass shards, and volumetric particles.
 *  2. PortfolioSpaceEngine: Smooth 3D floating web filaments & depth motes
 *     layered over the back-side Spider-Man comic image backdrop.
 * ============================================================================
 */
(function () {
  'use strict';

  if (typeof THREE === 'undefined') {
    console.warn('Three.js not loaded; 3D WebGL atmosphere disabled.');
    return;
  }

  /* ==========================================================================
     1. INTRO 3D VIRTUAL ENGINE (Progressive Webs + Depth Rings + Shards)
     ========================================================================== */
  class SpiderIntroEngine {
    constructor(canvas, onLandCallback) {
      this.canvas = canvas;
      this.onLand = onLandCallback;
      this.active = true;
      this.mouseX = 0;
      this.mouseY = 0;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(
        52,
        window.innerWidth / window.innerHeight,
        0.1,
        120
      );
      this.camera.position.set(0, 0.15, 9.2);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      this.renderer.setSize(window.innerWidth, window.innerHeight);

      this._buildShootingWebs();
      this._buildDepthRings();
      this._buildParticles();

      this.jumpDuration = 0.95;
      this.elapsed = 0;
      this.landFired = false;
      this.lastTime = performance.now();

      window.addEventListener('resize', () => {
        if (!this.canvas) return;
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      });

      this._animate();
    }

    _buildShootingWebs() {
      this.webs = [];
      const segments = 48;
      const configs = [
        { start: [-0.4, -0.4, -10], mid: [-2.8, 2.0, -2], end: [-7.2, 4.6, 5.5], color: 0xffffff, opacity: 0.42, delay: 0.05 },
        { start: [0.3, -0.2, -10], mid: [3.2, 2.2, -1.5], end: [7.4, 4.4, 5.2], color: 0xf1f5f9, opacity: 0.38, delay: 0.12 },
        { start: [-0.2, -0.8, -11], mid: [-3.4, -1.2, -2], end: [-6.8, -3.4, 4.8], color: 0x38bdf8, opacity: 0.24, delay: 0.22 },
        { start: [0.4, -0.6, -11], mid: [3.6, -0.8, -2], end: [6.9, -3.0, 5.0], color: 0xe11d48, opacity: 0.28, delay: 0.28 }
      ];

      configs.forEach((cfg) => {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(...cfg.start),
          new THREE.Vector3(...cfg.mid),
          new THREE.Vector3(...cfg.end)
        );
        const points = curve.getPoints(segments);
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        geo.setDrawRange(0, 0);

        const mat = new THREE.LineBasicMaterial({
          color: cfg.color,
          transparent: true,
          opacity: cfg.opacity
        });
        const line = new THREE.Line(geo, mat);
        this.scene.add(line);
        this.webs.push({ line, segments: segments + 1, targetOpacity: cfg.opacity, delay: cfg.delay });
      });
    }

    _buildDepthRings() {
      this.rings = [];
      for (let i = 0; i < 4; i++) {
        const geo = new THREE.TorusGeometry(1.8 + i * 0.65, 0.018, 10, 64);
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xe11d48 : 0x38bdf8,
          transparent: true,
          opacity: 0
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(0, 0.2, -14);
        this.scene.add(mesh);
        this.rings.push({ mesh, delay: 0.14 + i * 0.22 });
      }
    }

    _buildParticles() {
      const count = 210;
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const cCrimson = new THREE.Color(0xe11d48);
      const cSky = new THREE.Color(0x38bdf8);
      const cSilver = new THREE.Color(0xf1f5f9);

      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 18;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 11;
        positions[i * 3 + 2] = -20 + Math.random() * 26;

        const pick = i % 4 === 0 ? cCrimson : i % 4 === 1 ? cSky : cSilver;
        colors[i * 3] = pick.r;
        colors[i * 3 + 1] = pick.g;
        colors[i * 3 + 2] = pick.b;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      this.particles = new THREE.Points(
        pGeo,
        new THREE.PointsMaterial({
          size: 0.07,
          vertexColors: true,
          transparent: true,
          opacity: 0.65
        })
      );
      this.scene.add(this.particles);
    }

    replayJump() {
      this.elapsed = 0;
      this.landFired = false;
      this.webs.forEach((w) => {
        w.line.geometry.setDrawRange(0, 0);
      });
      this.rings.forEach((r) => {
        r.mesh.material.opacity = 0;
        r.mesh.position.z = -14;
      });
    }

    setPointer(nx, ny) {
      this.mouseX = nx;
      this.mouseY = ny;
    }

    setActive(isActive) {
      this.active = isActive;
      if (isActive) this.lastTime = performance.now();
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      if (!this.active) return;

      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.elapsed += dt;

      const tSec = now * 0.001;
      const progress = Math.min(1, this.elapsed / this.jumpDuration);

      // 1. Progressive 3D Shooting Web Strands (fast zip)
      this.webs.forEach((w, idx) => {
        const localT = Math.max(0, Math.min(1, (this.elapsed - w.delay * 0.5) / 0.52));
        const ease = 1 - Math.pow(1 - localT, 3);
        const drawCount = Math.floor(ease * w.segments);
        w.line.geometry.setDrawRange(0, drawCount);
        w.line.material.opacity = w.targetOpacity * (0.78 + Math.sin(tSec * 1.6 + idx) * 0.22);
      });

      // 2. Traveling 3D Concentric Depth Rings
      this.rings.forEach((r) => {
        const age = this.elapsed - r.delay * 0.5;
        if (age > 0 && age < 0.95) {
          const rt = age / 0.95;
          const ease = 1 - Math.pow(1 - rt, 3);
          r.mesh.position.z = THREE.MathUtils.lerp(-14, 7.5, ease);
          r.mesh.scale.setScalar(0.65 + ease * 1.65);
          r.mesh.rotation.z = ease * 0.5;
          r.mesh.material.opacity = Math.sin(rt * Math.PI) * 0.34;
        } else {
          r.mesh.material.opacity = 0;
        }
      });

      if (progress >= 0.86 && !this.landFired) {
        this.landFired = true;
        if (typeof this.onLand === 'function') this.onLand();
      }

      // Smooth 3D Camera Parallax
      this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, this.mouseX * 0.85, 0.06);
      this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, 0.15 - this.mouseY * 0.5, 0.06);
      this.camera.lookAt(0, 0, 0);

      // Depth Particles Rush Forward during Leap, then gently drift
      const pAttr = this.particles.geometry.attributes.position;
      const driftSpeed = progress < 1 ? 11.5 * (1 - progress * 0.65) : 1.4;
      for (let i = 0; i < pAttr.count; i++) {
        let pz = pAttr.getZ(i) + dt * driftSpeed;
        if (pz > 7.5) pz = -20;
        pAttr.setZ(i, pz);
      }
      pAttr.needsUpdate = true;

      this.renderer.render(this.scene, this.camera);
    }
  }

  /* ==========================================================================
     2. BACK-SIDE 3D VIRTUAL SPACE OVER IMAGE BACKDROP
     ========================================================================== */
  class PortfolioSpaceEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.active = false;
      this.mouseX = 0;
      this.mouseY = 0;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(
        54,
        window.innerWidth / window.innerHeight,
        0.1,
        140
      );
      this.camera.position.set(0, 0.5, 14);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      this.renderer.setSize(window.innerWidth, window.innerHeight);

      this._buildSpace();
      this.lastTime = performance.now();

      window.addEventListener('resize', () => {
        if (!this.canvas) return;
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      });

      this._animate();
    }

    _buildSpace() {
      // Subtle Floating 3D Polyhedra & Web Nodes
      this.nodes = [];
      const geo = new THREE.IcosahedronGeometry(0.45, 0);
      const crimsonMat = new THREE.MeshBasicMaterial({ color: 0xe11d48, wireframe: true, transparent: true, opacity: 0.25 });
      const skyMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.22 });

      for (let i = 0; i < 16; i++) {
        const mesh = new THREE.Mesh(geo, i % 2 === 0 ? crimsonMat : skyMat);
        mesh.position.set(
          (Math.random() - 0.5) * 26,
          (Math.random() - 0.5) * 12,
          -4 - Math.random() * 18
        );
        mesh.scale.setScalar(0.55 + Math.random() * 0.9);
        this.scene.add(mesh);
        this.nodes.push({
          mesh,
          rx: (Math.random() - 0.5) * 0.45,
          ry: (Math.random() - 0.5) * 0.45,
          baseY: mesh.position.y,
          phase: Math.random() * Math.PI * 2
        });
      }

      // Soft Depth Motes
      const pCount = 160;
      const pos = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 32;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 15;
        pos[i * 3 + 2] = -24 + Math.random() * 28;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.stars = new THREE.Points(
        pGeo,
        new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.065, transparent: true, opacity: 0.45 })
      );
      this.scene.add(this.stars);
    }

    setPointer(nx, ny) {
      this.mouseX = nx;
      this.mouseY = ny;
    }

    setActive(isActive) {
      this.active = isActive;
      if (isActive) this.lastTime = performance.now();
    }

    _animate() {
      requestAnimationFrame(() => this._animate());
      if (!this.active) return;

      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      const t = now * 0.0007;

      for (const n of this.nodes) {
        n.mesh.rotation.x += n.rx * dt;
        n.mesh.rotation.y += n.ry * dt;
        n.mesh.position.y = n.baseY + Math.sin(t + n.phase) * 0.35;
      }

      this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, this.mouseX * 1.1, 0.045);
      this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, 0.5 - this.mouseY * 0.7, 0.045);
      this.camera.lookAt(0, 0, -6);

      this.renderer.render(this.scene, this.camera);
    }
  }

  window.SpiderIntroEngine = SpiderIntroEngine;
  window.PortfolioSpaceEngine = PortfolioSpaceEngine;
})();
