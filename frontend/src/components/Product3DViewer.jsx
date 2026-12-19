import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw, Play, Pause, ZoomIn, ZoomOut, Box } from 'lucide-react';
import { formatPrice, resolveImageUrl } from '../utils/format';

const createProductCanvasTexture = (product, onReady) => {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const drawFrame = (img = null) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle studio border
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 500, 500);

    if (img) {
      const padding = 36;
      const boxW = 512 - padding * 2;
      const boxH = 380;
      const ratio = Math.min(boxW / (img.width || boxW), boxH / (img.height || boxH));
      const drawW = (img.width || boxW) * ratio;
      const drawH = (img.height || boxH) * ratio;
      const x = (512 - drawW) / 2;
      const y = 32 + (boxH - drawH) / 2;
      ctx.drawImage(img, x, y, drawW, drawH);
    } else {
      ctx.fillStyle = '#fff7ed';
      ctx.fillRect(36, 36, 440, 360);
      ctx.fillStyle = '#ea580c';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('3D PREVIEW', 256, 226);
    }

    // Footer strip with product name & price
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(12, 424, 488, 76);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    const label =
      product.name.length > 24 ? `${product.name.slice(0, 23)}…` : product.name;
    ctx.fillText(label, 28, 469);

    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(formatPrice(product.price), 484, 469);
  };

  drawFrame(null);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    drawFrame(img);
    texture.needsUpdate = true;
    onReady?.();
  };
  img.onerror = () => {
    onReady?.();
  };
  img.src = resolveImageUrl(product.image);

  return texture;
};

const createCapTexture = (categoryName) => {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 228, 228);

  ctx.fillStyle = '#f97316';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SMART DELIVERY', 128, 118);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 16px sans-serif';
  ctx.fillText((categoryName || '3D PRODUCT').toUpperCase().slice(0, 20), 128, 150);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

const Product3DViewer = ({ product, heightClass = 'h-72 sm:h-96' }) => {
  const mountRef = useRef(null);
  const controlsRef = useRef(null);
  const cameraRef = useRef(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !product) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 320;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(2.7, 1.9, 3.1);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 6.2;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 2.2;
    controlsRef.current = controls;

    // Studio Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 1.3);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xf97316, 2.2, 12);
    rimLight.position.set(-3, 2, -3);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0x34d399, 1.2, 12);
    fillLight.position.set(3, -1, -2);
    scene.add(fillLight);

    // 3D Product Showcase Box
    const sideTexture = createProductCanvasTexture(product);
    const capTexture = createCapTexture(product.category?.name);

    const sideMat = new THREE.MeshStandardMaterial({
      map: sideTexture,
      roughness: 0.3,
      metalness: 0.08,
    });
    const capMat = new THREE.MeshStandardMaterial({
      map: capTexture,
      roughness: 0.4,
      metalness: 0.35,
    });

    const boxGeo = new THREE.BoxGeometry(1.65, 1.65, 1.65);
    const productMesh = new THREE.Mesh(boxGeo, [
      sideMat,
      sideMat,
      capMat,
      capMat,
      sideMat,
      sideMat,
    ]);
    productMesh.position.y = 0.28;
    scene.add(productMesh);

    // Metallic Pedestal & Glowing Accent Ring
    const pedestalGeo = new THREE.CylinderGeometry(1.25, 1.4, 0.18, 48);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.25,
      metalness: 0.7,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.92;
    scene.add(pedestal);

    const ringGeo = new THREE.TorusGeometry(1.28, 0.03, 16, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.82;
    scene.add(ring);

    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      productMesh.position.y = 0.26 + Math.sin(t * 2) * 0.06;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nextW = entry.contentRect.width;
        const nextH = entry.contentRect.height;
        if (nextW > 0 && nextH > 0) {
          camera.aspect = nextW / nextH;
          camera.updateProjectionMatrix();
          renderer.setSize(nextW, nextH);
        }
      }
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      boxGeo.dispose();
      pedestalGeo.dispose();
      ringGeo.dispose();
      sideMat.dispose();
      capMat.dispose();
      pedestalMat.dispose();
      ringMat.dispose();
      sideTexture.dispose();
      capTexture.dispose();
      renderer.dispose();
    };
  }, [product]);

  const handleZoom = (factor) => {
    const cam = cameraRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;
    const offset = cam.position.clone().sub(controls.target);
    const nextLength = THREE.MathUtils.clamp(offset.length() * factor, 2.4, 6.2);
    offset.setLength(nextLength);
    cam.position.copy(controls.target).add(offset);
    controls.update();
  };

  const handleReset = () => {
    const cam = cameraRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;
    cam.position.set(2.7, 1.9, 3.1);
    controls.target.set(0, 0, 0);
    controls.update();
  };

  if (webglError) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-2xl bg-slate-900 p-6 text-center text-white ${heightClass}`}
      >
        <img
          src={resolveImageUrl(product.image)}
          alt={product.name}
          className="h-40 w-40 rounded-2xl object-cover shadow-2xl"
        />
        <p className="mt-3 text-xs text-slate-300">
          3D WebGL is unavailable on this browser; showing standard preview.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-800 ${heightClass}`}
    >
      {/* Top Hint Badge */}
      <div className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-900/70 px-3 py-1 text-[11px] font-semibold text-slate-200 backdrop-blur">
        <Box className="h-3.5 w-3.5 text-orange-400" />
        <span>3D Interactive &bull; Drag to rotate 360°</span>
      </div>

      {/* Three.js Mount */}
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Bottom Interactive Controls */}
      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/80 p-1.5 backdrop-blur">
        <button
          type="button"
          onClick={() => setAutoRotate((prev) => !prev)}
          className="rounded-lg p-2 text-slate-200 transition hover:bg-white/10"
          title={autoRotate ? 'Pause spin' : 'Auto spin'}
          aria-label={autoRotate ? 'Pause spin' : 'Auto spin'}
        >
          {autoRotate ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => handleZoom(0.84)}
          className="rounded-lg p-2 text-slate-200 transition hover:bg-white/10"
          title="Zoom in"
          aria-label="Zoom in"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => handleZoom(1.18)}
          className="rounded-lg p-2 text-slate-200 transition hover:bg-white/10"
          title="Zoom out"
          aria-label="Zoom out"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="rounded-lg p-2 text-slate-200 transition hover:bg-white/10"
          title="Reset camera"
          aria-label="Reset camera"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default Product3DViewer;
