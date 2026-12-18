/**
 * ChemTrack — Interactive Three.js 3D Molecular Bond Canvas
 * Renders glowing Guava-shaded covalent molecular assemblies with orbital HUD rings,
 * drag-to-orbit interaction, theme-reactive materials, and Canvas 2D 3D-projected fallback.
 */
(function (global) {
  'use strict';

  const MOLECULES = {
    benzene: {
      name: 'Benzene · C₆H₆',
      cas: '71-43-2',
      atoms: [
        // Aromatic carbon hexagon
        { pos: [1.55, 0.0, 0.0], el: 'C', r: 0.42 },
        { pos: [0.775, 1.342, 0.0], el: 'C', r: 0.42 },
        { pos: [-0.775, 1.342, 0.0], el: 'C', r: 0.42 },
        { pos: [-1.55, 0.0, 0.0], el: 'C', r: 0.42 },
        { pos: [-0.775, -1.342, 0.0], el: 'C', r: 0.42 },
        { pos: [0.775, -1.342, 0.0], el: 'C', r: 0.42 },
        // Outer hydrogens with subtle z-tilt
        { pos: [2.72, 0.0, 0.14], el: 'H', r: 0.25 },
        { pos: [1.36, 2.355, -0.14], el: 'H', r: 0.25 },
        { pos: [-1.36, 2.355, 0.14], el: 'H', r: 0.25 },
        { pos: [-2.72, 0.0, -0.14], el: 'H', r: 0.25 },
        { pos: [-1.36, -2.355, 0.14], el: 'H', r: 0.25 },
        { pos: [1.36, -2.355, -0.14], el: 'H', r: 0.25 }
      ],
      bonds: [
        [0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1],
        [0, 6, 1], [1, 7, 1], [2, 8, 1], [3, 9, 1], [4, 10, 1], [5, 11, 1]
      ]
    },
    acetone: {
      name: 'Acetone · C₃H₆O',
      cas: '67-64-1',
      atoms: [
        { pos: [0, 0.15, 0], el: 'C', r: 0.46 },
        { pos: [0, 1.68, 0], el: 'O', r: 0.48 },
        { pos: [-1.38, -0.78, 0.18], el: 'C', r: 0.43 },
        { pos: [1.38, -0.78, -0.18], el: 'C', r: 0.43 },
        { pos: [-2.25, -0.22, 0.68], el: 'H', r: 0.25 },
        { pos: [-1.72, -1.35, -0.68], el: 'H', r: 0.25 },
        { pos: [-1.1, -1.62, 0.92], el: 'H', r: 0.25 },
        { pos: [2.25, -0.22, -0.68], el: 'H', r: 0.25 },
        { pos: [1.72, -1.35, 0.68], el: 'H', r: 0.25 },
        { pos: [1.1, -1.62, -0.92], el: 'H', r: 0.25 }
      ],
      bonds: [
        [0, 1, 2], [0, 2, 1], [0, 3, 1],
        [2, 4, 1], [2, 5, 1], [2, 6, 1],
        [3, 7, 1], [3, 8, 1], [3, 9, 1]
      ]
    },
    sulfuric: {
      name: 'Sulfuric Acid · H₂SO₄',
      cas: '7664-93-9',
      atoms: [
        { pos: [0, 0, 0], el: 'S', r: 0.56 },
        { pos: [1.32, 1.05, 0.72], el: 'O', r: 0.44 },
        { pos: [-1.32, 1.05, -0.72], el: 'O', r: 0.44 },
        { pos: [1.22, -1.12, -0.76], el: 'O', r: 0.44 },
        { pos: [-1.22, -1.12, 0.76], el: 'O', r: 0.44 },
        { pos: [2.16, -1.22, -0.34], el: 'H', r: 0.26 },
        { pos: [-2.16, -1.22, 0.34], el: 'H', r: 0.26 }
      ],
      bonds: [
        [0, 1, 2], [0, 2, 2], [0, 3, 1], [0, 4, 1], [3, 5, 1], [4, 6, 1]
      ]
    },
    ethanol: {
      name: 'Ethanol · C₂H₅OH',
      cas: '64-17-5',
      atoms: [
        { pos: [-1.15, -0.2, 0.1], el: 'C', r: 0.45 },
        { pos: [0.35, 0.35, -0.1], el: 'C', r: 0.45 },
        { pos: [1.55, -0.45, 0.15], el: 'O', r: 0.46 },
        { pos: [2.35, 0.15, 0.45], el: 'H', r: 0.26 },
        { pos: [-1.5, -0.95, -0.75], el: 'H', r: 0.25 },
        { pos: [-1.35, -0.7, 1.1], el: 'H', r: 0.25 },
        { pos: [-1.85, 0.65, -0.05], el: 'H', r: 0.25 },
        { pos: [0.42, 1.18, 0.62], el: 'H', r: 0.25 },
        { pos: [0.45, 0.85, -1.08], el: 'H', r: 0.25 }
      ],
      bonds: [
        [0, 1, 1], [1, 2, 1], [2, 3, 1],
        [0, 4, 1], [0, 5, 1], [0, 6, 1], [1, 7, 1], [1, 8, 1]
      ]
    }
  };

  function getPalette(container) {
    const attrDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const obsidianHost = Boolean(container && container.closest && container.closest('.hero-canvas-stage--obsidian'));
    const isDark = attrDark || obsidianHost;
    const palName = document.documentElement.getAttribute('data-palette') || 'cobalt';
    if (palName === 'viridian') {
      return {
        isDark,
        C: isDark ? 0x2DD4BF : 0x0F6B5B,
        O: isDark ? 0x60A5FA : 0x1E40AF,
        S: 0xF59E0B,
        H: isDark ? 0xE2E8F0 : 0x475569,
        bond: isDark ? 0x94A3B8 : 0x64748B,
        ring: isDark ? 0x2DD4BF : 0x0F6B5B,
        particle: isDark ? 0x5EEAD4 : 0x0F6B5B
      };
    }
    if (palName === 'graphite') {
      return {
        isDark,
        C: isDark ? 0xCBD5E1 : 0x1E293B,
        O: isDark ? 0xFBBF24 : 0xB45309,
        S: 0xF59E0B,
        H: isDark ? 0x94A3B8 : 0x64748B,
        bond: isDark ? 0x64748B : 0x475569,
        ring: isDark ? 0xFBBF24 : 0xB45309,
        particle: isDark ? 0xFBBF24 : 0x475569
      };
    }
    return {
      isDark,
      C: isDark ? 0xCBD5E1 : 0x1E293B,
      O: isDark ? 0xE07A5F : 0xB4533C,
      S: 0xF59E0B,
      H: isDark ? 0x38BDF8 : 0x0F4C81,
      bond: isDark ? 0x64748B : 0x475569,
      ring: isDark ? 0x38BDF8 : 0x0F4C81,
      particle: isDark ? 0x38BDF8 : 0x0F4C81
    };
  }

  function createMoleculeScene(container, initialMolKey) {
    if (!container) return null;
    let currentKey = MOLECULES[initialMolKey] ? initialMolKey : 'benzene';
    let targetRotX = 0.25;
    let targetRotY = 0.4;
    let currentRotX = 0.25;
    let currentRotY = 0.4;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let rafId = null;

    let scrollRatio = 0;
    let morphProgress = 1;

    // Bind pointer events for drag + parallax
    function attachPointerEvents(targetEl) {
      targetEl.addEventListener('pointerdown', (e) => {
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
      });
      global.addEventListener('pointerup', () => { isDragging = false; });
      targetEl.addEventListener('pointermove', (e) => {
        const rect = targetEl.getBoundingClientRect();
        if (isDragging) {
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          targetRotY += dx * 0.011;
          targetRotX += dy * 0.011;
          lastX = e.clientX;
          lastY = e.clientY;
        } else if (rect.width > 0 && rect.height > 0) {
          const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 0.55;
          const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 0.42;
          targetRotY += (nx - (targetRotY % 0.5)) * 0.022;
          targetRotX = Math.max(-0.9, Math.min(0.9, 0.25 + ny));
        }
      });
    }

    // Procedural Studio Softbox Reflection Environment for Physical Borosilicate & Titanium Surfaces
    function attachStudioEnvironment(THREE, renderer, scene) {
      try {
        if (!THREE.PMREMGenerator || typeof document === 'undefined') return null;
        const envCanvas = document.createElement('canvas');
        envCanvas.width = 256;
        envCanvas.height = 128;
        const ectx = envCanvas.getContext('2d');
        if (!ectx) return null;

        const baseGrad = ectx.createLinearGradient(0, 0, 0, 128);
        baseGrad.addColorStop(0, '#10243E');
        baseGrad.addColorStop(0.42, '#070E1A');
        baseGrad.addColorStop(0.6, '#14263D');
        baseGrad.addColorStop(1, '#04070E');
        ectx.fillStyle = baseGrad;
        ectx.fillRect(0, 0, 256, 128);

        // Dual studio softbox strips for realistic glass specular highlights
        const addSoftbox = (cx, cy, r, col) => {
          const g = ectx.createRadialGradient(cx, cy, 2, cx, cy, r);
          g.addColorStop(0, col);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ectx.fillStyle = g;
          ectx.beginPath();
          ectx.arc(cx, cy, r, 0, Math.PI * 2);
          ectx.fill();
        };
        addSoftbox(62, 34, 42, 'rgba(248, 250, 252, 0.92)');
        addSoftbox(196, 40, 38, 'rgba(56, 189, 248, 0.62)');
        addSoftbox(130, 102, 36, 'rgba(224, 122, 95, 0.44)');

        const tex = new THREE.CanvasTexture(envCanvas);
        tex.mapping = THREE.EquirectangularReflectionMapping;
        if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envRT = pmrem.fromEquirectangular(tex);
        scene.environment = envRT.texture;
        tex.dispose();
        pmrem.dispose();
        return envRT;
      } catch (_) {
        return null;
      }
    }

    // Try WebGL Three.js first
    if (global.THREE) {
      try {
        const THREE = global.THREE;
        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
        renderer.setSize(container.clientWidth || 420, container.clientHeight || 400);
        if (THREE.ACESFilmicToneMapping) {
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 1.12;
        }
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const envRT = attachStudioEnvironment(THREE, renderer, scene);
        const camera = new THREE.PerspectiveCamera(40, (container.clientWidth || 420) / (container.clientHeight || 400), 0.1, 100);
        camera.position.set(0, 0.18, 8.35);

        const ambient = new THREE.AmbientLight(0xffffff, 0.65);
        scene.add(ambient);

        const keyLight = new THREE.DirectionalLight(0xFFFFFF, 1.55);
        keyLight.position.set(5, 6, 7);
        scene.add(keyLight);

        const rimLight = new THREE.PointLight(0xE07A5F, 1.65, 25);
        rimLight.position.set(-5, -4, 4);
        scene.add(rimLight);

        const coralLight = new THREE.PointLight(0x38BDF8, 1.45, 22);
        coralLight.position.set(4, -3, 5);
        scene.add(coralLight);

        const stageGroup = new THREE.Group();
        const molGroup = new THREE.Group();
        const orbitalGroup = new THREE.Group();
        stageGroup.add(molGroup);
        stageGroup.add(orbitalGroup);
        scene.add(stageGroup);

        // Keplerian precision orbital rings + traveling valence electrons
        const initPal = getPalette(container);
        const ringGeo = new THREE.TorusGeometry(3.25, 0.013, 14, 140);
        const ringMat = new THREE.MeshBasicMaterial({ color: initPal.ring, transparent: true, opacity: 0.32 });
        const ring1 = new THREE.Mesh(ringGeo, ringMat);
        ring1.rotation.set(1.15, 0.35, 0);

        const ring2 = new THREE.Mesh(ringGeo, ringMat.clone());
        ring2.scale.setScalar(1.14);
        ring2.rotation.set(-0.7, 0.85, 0.2);

        const ring3 = new THREE.Mesh(new THREE.TorusGeometry(3.65, 0.008, 10, 140), ringMat.clone());
        ring3.material.opacity = 0.18;
        ring3.rotation.set(0.35, -0.9, 1.1);

        const electronGeo = new THREE.SphereGeometry(0.085, 16, 16);
        const electronMat = new THREE.MeshBasicMaterial({ color: initPal.particle });
        const electron1 = new THREE.Mesh(electronGeo, electronMat);
        electron1.position.set(3.25, 0, 0);
        ring1.add(electron1);

        const electron2 = new THREE.Mesh(electronGeo, electronMat.clone());
        electron2.scale.setScalar(0.82);
        electron2.position.set(-3.25, 0, 0);
        ring2.add(electron2);

        orbitalGroup.add(ring1, ring2, ring3);

        // Fine volumetric particle lattice
        const pCount = 96;
        const pPos = new Float32Array(pCount * 3);
        for (let i = 0; i < pCount; i++) {
          pPos[i * 3] = (Math.random() - 0.5) * 10.5;
          pPos[i * 3 + 1] = (Math.random() - 0.5) * 8.5;
          pPos[i * 3 + 2] = (Math.random() - 0.5) * 6.8;
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
        const pMat = new THREE.PointsMaterial({ color: initPal.particle, size: 0.062, transparent: true, opacity: 0.55 });
        const particles = new THREE.Points(pGeo, pMat);
        scene.add(particles);

        function buildMolecule(key, triggerSpring) {
          currentKey = MOLECULES[key] ? key : 'benzene';
          if (triggerSpring) morphProgress = 0;
          while (molGroup.children.length) {
            molGroup.remove(molGroup.children[0]);
          }
          const mol = MOLECULES[currentKey];
          const pal = getPalette(container);

          const sphereGeo = new THREE.SphereGeometry(1, 36, 36);
          const shellGeo = new THREE.IcosahedronGeometry(1.36, 1);

          mol.atoms.forEach((atom, idx) => {
            const col = pal[atom.el] || pal.C;
            const mat = new THREE.MeshPhysicalMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: atom.el === 'H' ? 0.14 : 0.22,
              roughness: atom.el === 'H' ? 0.16 : 0.12,
              metalness: atom.el === 'C' ? 0.34 : 0.18,
              clearcoat: 1.0,
              clearcoatRoughness: 0.04,
              envMapIntensity: 1.35
            });
            const mesh = new THREE.Mesh(sphereGeo, mat);
            mesh.position.set(atom.pos[0], atom.pos[1], atom.pos[2]);
            mesh.scale.setScalar(atom.r);
            mesh.userData = { baseY: atom.pos[1], phase: idx * 0.7 };
            molGroup.add(mesh);

            // Soft refractive electron cloud halo around heavy heteroatoms
            if (atom.el !== 'H') {
              const haloMat = new THREE.MeshBasicMaterial({
                color: col,
                transparent: true,
                opacity: 0.11
              });
              const halo = new THREE.Mesh(sphereGeo, haloMat);
              halo.scale.setScalar(1.34);
              mesh.add(halo);

              if (atom.el === 'O' || atom.el === 'S') {
                const cageMat = new THREE.MeshBasicMaterial({
                  color: pal.ring,
                  wireframe: true,
                  transparent: true,
                  opacity: 0.16
                });
                const cage = new THREE.Mesh(shellGeo, cageMat);
                mesh.add(cage);
              }
            }
          });

          // Aromatic delocalized Pi-electron rings for Benzene
          if (currentKey === 'benzene') {
            const piGeo = new THREE.TorusGeometry(1.08, 0.022, 12, 84);
            const piMat = new THREE.MeshBasicMaterial({ color: pal.ring, transparent: true, opacity: 0.44 });
            const piTop = new THREE.Mesh(piGeo, piMat);
            piTop.position.z = 0.28;
            const piBot = new THREE.Mesh(piGeo, piMat.clone());
            piBot.position.z = -0.28;
            molGroup.add(piTop, piBot);
          }

          const cylGeo = new THREE.CylinderGeometry(0.066, 0.066, 1, 18);
          const cuffGeo = new THREE.CylinderGeometry(0.098, 0.098, 0.11, 16);
          const bondMat = new THREE.MeshStandardMaterial({
            color: pal.bond,
            roughness: 0.24,
            metalness: 0.58,
            transparent: true,
            opacity: 0.92
          });
          const cuffMat = new THREE.MeshStandardMaterial({
            color: pal.isDark ? 0xCBD5E1 : 0x334155,
            roughness: 0.18,
            metalness: 0.78
          });

          mol.bonds.forEach(([iA, iB, order]) => {
            const pA = new THREE.Vector3(...mol.atoms[iA].pos);
            const pB = new THREE.Vector3(...mol.atoms[iB].pos);
            const diff = new THREE.Vector3().subVectors(pB, pA);
            const len = diff.length();
            const dir = diff.clone().normalize();
            const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
            const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

            const offsets = order === 2 ? [-0.098, 0.098] : [0];
            const perp = new THREE.Vector3(0, 0, 1).cross(diff).normalize();
            if (perp.lengthSq() < 0.01) perp.set(1, 0, 0);

            offsets.forEach((off) => {
              const bondMesh = new THREE.Mesh(cylGeo, bondMat);
              bondMesh.scale.set(order === 2 ? 0.74 : 1, len, order === 2 ? 0.74 : 1);
              bondMesh.quaternion.copy(quat);
              bondMesh.position.copy(mid).addScaledVector(perp, off);
              molGroup.add(bondMesh);
            });

            if (order === 1 && len > 0.7) {
              const collarOffset = Math.min(len * 0.28, (mol.atoms[iA].r || 0.4) + 0.06);
              const collarPos = pA.clone().addScaledVector(dir, collarOffset);
              const collar = new THREE.Mesh(cuffGeo, cuffMat);
              collar.quaternion.copy(quat);
              collar.position.copy(collarPos);
              molGroup.add(collar);
            }
          });
        }

        function updateTheme() {
          const pal = getPalette(container);
          ring1.material.color.setHex(pal.ring);
          ring2.material.color.setHex(pal.ring);
          ring3.material.color.setHex(pal.ring);
          electron1.material.color.setHex(pal.particle);
          electron2.material.color.setHex(pal.particle);
          pMat.color.setHex(pal.particle);
          buildMolecule(currentKey, false);
        }

        buildMolecule(currentKey, false);
        attachPointerEvents(renderer.domElement);

        const resizeObserver = new ResizeObserver(() => {
          const w = container.clientWidth;
          const h = container.clientHeight;
          if (!w || !h) return;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        });
        resizeObserver.observe(container);

        const clock = new THREE.Clock();
        let smoothedScroll = 0;
        function animate() {
          rafId = global.requestAnimationFrame(animate);
          const t = clock.getElapsedTime();
          if (!isDragging) targetRotY += 0.0044;
          currentRotX += (targetRotX - currentRotX) * 0.065;
          currentRotY += (targetRotY - currentRotY) * 0.065;
          smoothedScroll += (scrollRatio - smoothedScroll) * 0.07;

          // Spring assembly scale on molecule switch
          if (morphProgress < 1) {
            morphProgress = Math.min(1, morphProgress + 0.048);
            const p = 1 - Math.pow(1 - morphProgress, 3);
            const overshoot = 1 + Math.sin(morphProgress * Math.PI) * 0.06;
            molGroup.scale.setScalar((0.76 + p * 0.24) * overshoot);
          } else {
            molGroup.scale.setScalar(1);
          }

          molGroup.rotation.x = currentRotX + Math.sin(t * 0.65) * 0.06 + smoothedScroll * 0.45;
          molGroup.rotation.y = currentRotY + smoothedScroll * 1.1;
          molGroup.position.y = Math.sin(t * 1.05) * 0.09;

          orbitalGroup.rotation.z = t * 0.16 + smoothedScroll * 0.65;
          orbitalGroup.rotation.x = Math.sin(t * 0.35) * 0.24;
          ring1.rotation.z = t * 0.35;
          ring2.rotation.z = -t * 0.28;
          particles.rotation.y = -t * 0.035;
          camera.position.z = 8.35 - smoothedScroll * 0.85;

          renderer.render(scene, camera);
        }
        animate();

        return {
          setMolecule(key) { buildMolecule(key, true); },
          setScrollProgress(ratio) {
            scrollRatio = Math.max(0, Math.min(1, Number(ratio) || 0));
          },
          updateTheme,
          destroy() {
            global.cancelAnimationFrame(rafId);
            resizeObserver.disconnect();
            if (envRT && envRT.dispose) envRT.dispose();
            renderer.dispose();
          }
        };
      } catch (webglErr) {
        console.warn('WebGL unavailable, falling back to 2D projected molecule canvas.', webglErr);
      }
    }

    // Software Canvas 2D 3D-Projection Fallback (guaranteed rendering everywhere)
    const canvas = document.createElement('canvas');
    container.innerHTML = '';
    container.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    function resize2D() {
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = (container.clientWidth || 420) * dpr;
      canvas.height = (container.clientHeight || 400) * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize2D();
    const ro2d = new ResizeObserver(resize2D);
    ro2d.observe(container);
    attachPointerEvents(canvas);

    let tick = 0;
    function draw2D() {
      rafId = global.requestAnimationFrame(draw2D);
      tick += 0.016;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 400;
      ctx.clearRect(0, 0, w, h);

      if (!isDragging) targetRotY += 0.0055;
      currentRotX += (targetRotX - currentRotX) * 0.06;
      currentRotY += (targetRotY - currentRotY) * 0.06;

      const mol = MOLECULES[currentKey];
      const pal = getPalette(container);
      const scale = Math.min(w, h) * 0.115;

      const cosY = Math.cos(currentRotY), sinY = Math.sin(currentRotY);
      const cosX = Math.cos(currentRotX), sinX = Math.sin(currentRotX);

      // Draw orbital dashed rings
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.strokeStyle = pal.isDark ? 'rgba(56, 189, 248, 0.32)' : 'rgba(15, 76, 129, 0.24)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.ellipse(0, 0, scale * 3.3, scale * 1.35, tick * 0.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const projected = mol.atoms.map((a, idx) => {
        const [x0, y0, z0] = a.pos;
        const x1 = x0 * cosY - z0 * sinY;
        const z1 = x0 * sinY + z0 * cosY;
        const y2 = y0 * cosX - z1 * sinX;
        const z2 = y0 * sinX + z1 * cosX;
        const persp = 7 / (7 - z2);
        return {
          idx,
          x: w / 2 + x1 * scale * persp,
          y: h / 2 - y2 * scale * persp,
          z: z2,
          r: a.r * scale * 0.85 * persp,
          el: a.el
        };
      });

      // Bonds first
      mol.bonds.forEach(([iA, iB, order]) => {
        const A = projected[iA];
        const B = projected[iB];
        ctx.strokeStyle = pal.isDark ? 'rgba(125, 211, 252, 0.72)' : 'rgba(51, 75, 99, 0.62)';
        ctx.lineWidth = order === 2 ? 4.5 : 3.2;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.stroke();
      });

      // Painter's depth sort for atoms
      projected.sort((a, b) => a.z - b.z).forEach((p) => {
        const hex = '#' + (pal[p.el] || pal.C).toString(16).padStart(6, '0');
        const grad = ctx.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.1, p.x, p.y, p.r);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.35, hex);
        grad.addColorStop(1, '#091726');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    draw2D();

    return {
      setMolecule(key) { currentKey = MOLECULES[key] ? key : 'benzene'; },
      setScrollProgress(ratio) { scrollRatio = Math.max(0, Math.min(1, Number(ratio) || 0)); },
      updateTheme() {},
      destroy() { global.cancelAnimationFrame(rafId); ro2d.disconnect(); }
    };
  }

  /* ------------------------------------------------------------------------
     Architectural 3D Perspective Molecular Lattice Field (Background Depth)
     Projects tumbling 3D hexagonal aromatic rings & bokeh atoms in Z-space
     with cursor camera parallax and scroll Z-flythrough.
     ------------------------------------------------------------------------ */
  function createAmbient3DField(canvas) {
    if (!canvas || typeof canvas.getContext !== 'function') return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    let w = global.innerWidth || 1280;
    let h = global.innerHeight || 800;
    let rafId = null;
    let targetCamX = 0;
    let targetCamY = 0;
    let camX = 0;
    let camY = 0;
    let scrollTargetZ = 0;
    let scrollCurZ = 0;
    let velocityBoost = 0;

    function resize() {
      const dpr = Math.min(global.devicePixelRatio || 1, 1.5);
      w = global.innerWidth || 1280;
      h = global.innerHeight || 800;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    global.addEventListener('resize', resize);

    function themeRGB() {
      const isDark = typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark';
      const pal = (typeof document !== 'undefined' && document.documentElement.getAttribute('data-palette')) || 'cobalt';
      if (pal === 'viridian') {
        return { isDark, a: isDark ? '45, 212, 191' : '15, 107, 91', b: isDark ? '96, 165, 250' : '30, 64, 175' };
      }
      if (pal === 'graphite') {
        return { isDark, a: isDark ? '251, 191, 36' : '30, 41, 59', b: isDark ? '148, 163, 184' : '180, 83, 9' };
      }
      return { isDark, a: isDark ? '56, 189, 248' : '15, 76, 129', b: isDark ? '232, 141, 114' : '180, 83, 60' };
    }

    // 10 Sculptural 3D Hexagonal Benzene Structures drifting in deep Z-space
    const rings3D = Array.from({ length: 10 }, (_, idx) => ({
      x: (Math.random() - 0.5) * 1450,
      y: (Math.random() - 0.5) * 980,
      z: 140 + idx * 110 + Math.random() * 60,
      radius: 42 + (idx % 3) * 18,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      rz: Math.random() * Math.PI,
      vrx: (Math.random() - 0.5) * 0.0028,
      vry: (Math.random() - 0.5) * 0.0036,
      vrz: (Math.random() - 0.5) * 0.0022,
      vz: 0.25 + (idx % 3) * 0.14
    }));

    // 28 Soft Volumetric Spatial Bokeh Nodes
    const bokeh3D = Array.from({ length: 28 }, (_, idx) => ({
      x: (Math.random() - 0.5) * 1600,
      y: (Math.random() - 0.5) * 1050,
      z: 100 + Math.random() * 1100,
      r: idx % 4 === 0 ? 4.2 : 2.1,
      accent: idx % 3 === 0
    }));

    const HEX_VERTS = Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3;
      return [Math.cos(a), Math.sin(a), 0];
    });

    function rotate3DVertex(vx, vy, vz, rx, ry, rz) {
      const cosZ = Math.cos(rz), sinZ = Math.sin(rz);
      const x1 = vx * cosZ - vy * sinZ;
      const y1 = vx * sinZ + vy * cosZ;
      const cosY = Math.cos(ry), sinY = Math.sin(ry);
      const x2 = x1 * cosY - vz * sinY;
      const z2 = x1 * sinY + vz * cosY;
      const cosX = Math.cos(rx), sinX = Math.sin(rx);
      const y3 = y1 * cosX - z2 * sinX;
      const z3 = y1 * sinX + z2 * cosX;
      return [x2, y3, z3];
    }

    function frame() {
      rafId = global.requestAnimationFrame(frame);
      ctx.clearRect(0, 0, w, h);

      const cols = themeRGB();
      const fov = 560;
      camX += (targetCamX - camX) * 0.055;
      camY += (targetCamY - camY) * 0.055;
      scrollCurZ += (scrollTargetZ - scrollCurZ) * 0.075;
      const zDelta = scrollTargetZ - scrollCurZ;
      velocityBoost *= 0.9;

      // Render distant 3D Bokeh Atoms first
      for (let i = 0; i < bokeh3D.length; i++) {
        const b = bokeh3D[i];
        let z = ((b.z - scrollCurZ * 0.45) % 1200);
        if (z < 80) z += 1200;
        const scale = fov / (fov + z);
        const sx = w / 2 + (b.x - camX * 0.45) * scale;
        const sy = h / 2 + (b.y - camY * 0.45) * scale;
        const depthAlpha = Math.max(0.03, Math.min(1, 1 - z / 1220));
        const rad = Math.max(1, b.r * scale * 2.2);
        const col = b.accent ? cols.b : cols.a;

        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad * 4.5);
        g.addColorStop(0, `rgba(${col}, ${((cols.isDark ? 0.34 : 0.22) * depthAlpha).toFixed(3)})`);
        g.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, rad * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Painter-sort and render 3D Aromatic Rings in true perspective
      const sortedRings = rings3D.map((ring) => {
        ring.rx += ring.vrx + zDelta * 0.0005;
        ring.ry += ring.vry + Math.abs(velocityBoost) * 0.0004;
        ring.rz += ring.vrz;
        let z = ((ring.z - scrollCurZ * 0.55) % 1180);
        if (z < 110) z += 1180;
        return { ring, z };
      }).sort((a, b) => b.z - a.z);

      for (let k = 0; k < sortedRings.length; k++) {
        const { ring, z } = sortedRings[k];
        const depthAlpha = Math.max(0.04, Math.min(1, (1 - z / 1200) * 1.15));
        const ringAlpha = (cols.isDark ? 0.28 : 0.17) * depthAlpha;
        const nodeAlpha = (cols.isDark ? 0.44 : 0.26) * depthAlpha;

        const pts = HEX_VERTS.map(([hx, hy, hz]) => {
          const [rxp, ryp, rzp] = rotate3DVertex(
            hx * ring.radius,
            hy * ring.radius,
            hz * ring.radius,
            ring.rx,
            ring.ry,
            ring.rz
          );
          const wx = ring.x + rxp - camX * (0.65 - z / 2400);
          const wy = ring.y + ryp - camY * (0.65 - z / 2400);
          const wz = Math.max(60, z + rzp);
          const persp = fov / (fov + wz);
          return [w / 2 + wx * persp, h / 2 + wy * persp, persp];
        });

        // Hexagon covalent outline
        ctx.strokeStyle = `rgba(${cols.a}, ${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.7, 1.45 * (fov / (fov + z)) * 1.4);
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
          else ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.closePath();
        ctx.stroke();

        // Inscribed aromatic resonance circle
        const cx = pts.reduce((acc, p) => acc + p[0], 0) / 6;
        const cy = pts.reduce((acc, p) => acc + p[1], 0) / 6;
        const innerR = Math.max(3, ring.radius * 0.52 * (fov / (fov + z)));
        ctx.strokeStyle = `rgba(${cols.b}, ${(ringAlpha * 0.72).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, innerR, Math.max(2, innerR * Math.abs(Math.cos(ring.rx * 0.7 + 0.3))), ring.rz, 0, Math.PI * 2);
        ctx.stroke();

        // Corner carbon nodes
        ctx.fillStyle = `rgba(${cols.a}, ${nodeAlpha.toFixed(3)})`;
        for (let i = 0; i < pts.length; i++) {
          const r = Math.max(1.1, 3.1 * pts[i][2] * 1.45);
          ctx.beginPath();
          ctx.arc(pts[i][0], pts[i][1], r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    frame();

    return {
      setPointer(clientX, clientY) {
        const nx = (clientX / Math.max(1, w)) - 0.5;
        const ny = (clientY / Math.max(1, h)) - 0.5;
        targetCamX = nx * 130;
        targetCamY = ny * 90;
      },
      setScroll(scrollY, velocity) {
        scrollTargetZ = (Number(scrollY) || 0) * 0.38;
        if (typeof velocity === 'number') {
          velocityBoost = Math.max(-14, Math.min(14, velocity));
        }
      },
      destroy() {
        global.cancelAnimationFrame(rafId);
        global.removeEventListener('resize', resize);
      }
    };
  }

  global.ChemMolecule = { createMoleculeScene, createAmbient3DField, MOLECULES };
})(typeof window !== 'undefined' ? window : globalThis);
