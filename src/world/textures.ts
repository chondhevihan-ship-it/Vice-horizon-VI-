import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphaltMap: THREE.CanvasTexture;
  asphaltRoughnessMap: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  skyscraperGlassMap: THREE.CanvasTexture;
  skyscraperEmissiveMap: THREE.CanvasTexture;
  artDecoMap: THREE.CanvasTexture;
  sandMap: THREE.CanvasTexture;
  containerMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.min(maxAnisotropy || 4, 16);

  // 1. Wet Vice City Asphalt Albedo
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rctx = roadCanvas.getContext('2d')!;
  rctx.fillStyle = '#1b1f28';
  rctx.fillRect(0, 0, 512, 512);
  // Subtle aggregate grain
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 22 + Math.floor(Math.random() * 24);
    rctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    rctx.fillRect(x, y, 2, 2);
  }
  // White edge lines
  rctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
  rctx.fillRect(18, 0, 8, 512);
  rctx.fillRect(486, 0, 8, 512);
  // Double amber center line
  rctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
  rctx.fillRect(247, 0, 6, 512);
  rctx.fillRect(259, 0, 6, 512);
  // Dashed lane dividers
  rctx.fillStyle = 'rgba(241, 245, 249, 0.6)';
  for (let y = 16; y < 512; y += 64) {
    rctx.fillRect(132, y, 5, 32);
    rctx.fillRect(375, y, 5, 32);
  }
  const asphaltMap = new THREE.CanvasTexture(roadCanvas);
  asphaltMap.colorSpace = THREE.SRGBColorSpace;
  asphaltMap.wrapS = THREE.RepeatWrapping;
  asphaltMap.wrapT = THREE.RepeatWrapping;
  asphaltMap.anisotropy = aniso;

  // 2. Asphalt Puddle Roughness Map (linear data texture)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rgctx = roughCanvas.getContext('2d')!;
  rgctx.fillStyle = '#a8a8a8';
  rgctx.fillRect(0, 0, 256, 256);
  // Glossy wet puddles (darker = smoother/more reflective)
  for (let i = 0; i < 18; i++) {
    const px = Math.random() * 256;
    const py = Math.random() * 256;
    const pr = 18 + Math.random() * 44;
    const grad = rgctx.createRadialGradient(px, py, 2, px, py, pr);
    grad.addColorStop(0, 'rgba(30, 30, 30, 0.85)');
    grad.addColorStop(0.7, 'rgba(70, 70, 70, 0.45)');
    grad.addColorStop(1, 'rgba(168, 168, 168, 0)');
    rgctx.fillStyle = grad;
    rgctx.beginPath();
    rgctx.arc(px, py, pr, 0, Math.PI * 2);
    rgctx.fill();
  }
  const asphaltRoughnessMap = new THREE.CanvasTexture(roughCanvas);
  asphaltRoughnessMap.wrapS = THREE.RepeatWrapping;
  asphaltRoughnessMap.wrapT = THREE.RepeatWrapping;
  asphaltRoughnessMap.anisotropy = aniso;

  // 3. Promenade Sidewalk Tiles
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 256;
  swCanvas.height = 256;
  const swctx = swCanvas.getContext('2d')!;
  swctx.fillStyle = '#b9b4ab';
  swctx.fillRect(0, 0, 256, 256);
  swctx.strokeStyle = 'rgba(71, 85, 105, 0.25)';
  swctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    swctx.beginPath();
    swctx.moveTo(i, 0);
    swctx.lineTo(i, 256);
    swctx.stroke();
    swctx.beginPath();
    swctx.moveTo(0, i);
    swctx.lineTo(256, i);
    swctx.stroke();
  }
  const sidewalkMap = new THREE.CanvasTexture(swCanvas);
  sidewalkMap.colorSpace = THREE.SRGBColorSpace;
  sidewalkMap.wrapS = THREE.RepeatWrapping;
  sidewalkMap.wrapT = THREE.RepeatWrapping;
  sidewalkMap.anisotropy = aniso;

  // 4. Downtown Skyscraper Glass & Emissive Windows
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 256;
  skyCanvas.height = 512;
  const skctx = skyCanvas.getContext('2d')!;
  skctx.fillStyle = '#0f172a';
  skctx.fillRect(0, 0, 256, 512);

  const emCanvas = document.createElement('canvas');
  emCanvas.width = 256;
  emCanvas.height = 512;
  const emctx = emCanvas.getContext('2d')!;
  emctx.fillStyle = '#000000';
  emctx.fillRect(0, 0, 256, 512);

  const cols = 8;
  const rows = 20;
  const cw = 256 / cols;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = Math.random();
      const padX = 4;
      const padY = 4;
      skctx.fillStyle = lit > 0.35 ? '#1e3a5f' : '#16243b';
      skctx.fillRect(c * cw + padX, r * rh + padY, cw - padX * 2, rh - padY * 2);

      if (lit > 0.58) {
        const warm = lit > 0.82 ? '#fbbf24' : lit > 0.7 ? '#38bdf8' : '#fef3c7';
        emctx.fillStyle = warm;
        emctx.fillRect(c * cw + padX, r * rh + padY, cw - padX * 2, rh - padY * 2);
      }
    }
  }
  const skyscraperGlassMap = new THREE.CanvasTexture(skyCanvas);
  skyscraperGlassMap.colorSpace = THREE.SRGBColorSpace;
  skyscraperGlassMap.wrapS = THREE.RepeatWrapping;
  skyscraperGlassMap.wrapT = THREE.RepeatWrapping;
  skyscraperGlassMap.anisotropy = aniso;

  const skyscraperEmissiveMap = new THREE.CanvasTexture(emCanvas);
  skyscraperEmissiveMap.colorSpace = THREE.SRGBColorSpace;
  skyscraperEmissiveMap.wrapS = THREE.RepeatWrapping;
  skyscraperEmissiveMap.wrapT = THREE.RepeatWrapping;
  skyscraperEmissiveMap.anisotropy = aniso;

  // 5. Art Deco Ocean Beach Facade
  const decoCanvas = document.createElement('canvas');
  decoCanvas.width = 256;
  decoCanvas.height = 256;
  const dctx = decoCanvas.getContext('2d')!;
  dctx.fillStyle = '#f8e9dc';
  dctx.fillRect(0, 0, 256, 256);
  dctx.fillStyle = '#f43f5e';
  dctx.fillRect(0, 18, 256, 10);
  dctx.fillStyle = '#2dd4bf';
  dctx.fillRect(0, 32, 256, 6);
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 6; c++) {
      dctx.fillStyle = '#1e293b';
      dctx.fillRect(14 + c * 40, 56 + r * 38, 24, 24);
      dctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
      dctx.fillRect(16 + c * 40, 58 + r * 38, 20, 20);
    }
  }
  const artDecoMap = new THREE.CanvasTexture(decoCanvas);
  artDecoMap.colorSpace = THREE.SRGBColorSpace;
  artDecoMap.wrapS = THREE.RepeatWrapping;
  artDecoMap.wrapT = THREE.RepeatWrapping;
  artDecoMap.anisotropy = aniso;

  // 6. Vice Beach Golden Sand
  const sandCanvas = document.createElement('canvas');
  sandCanvas.width = 256;
  sandCanvas.height = 256;
  const sctx = sandCanvas.getContext('2d')!;
  sctx.fillStyle = '#e7cfa6';
  sctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const shade = 200 + Math.floor(Math.random() * 45);
    sctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.88)}, ${Math.floor(shade * 0.68)})`;
    sctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const sandMap = new THREE.CanvasTexture(sandCanvas);
  sandMap.colorSpace = THREE.SRGBColorSpace;
  sandMap.wrapS = THREE.RepeatWrapping;
  sandMap.wrapT = THREE.RepeatWrapping;
  sandMap.anisotropy = aniso;

  // 7. Corrugated Shipping Container Texture
  const contCanvas = document.createElement('canvas');
  contCanvas.width = 256;
  contCanvas.height = 128;
  const cctx = contCanvas.getContext('2d')!;
  cctx.fillStyle = '#ffffff';
  cctx.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 12) {
    cctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    cctx.fillRect(x, 0, 5, 128);
  }
  cctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  cctx.lineWidth = 6;
  cctx.strokeRect(3, 3, 250, 122);
  const containerMap = new THREE.CanvasTexture(contCanvas);
  containerMap.colorSpace = THREE.SRGBColorSpace;
  containerMap.anisotropy = aniso;

  // 8. Soft Radial Contact Shadow Map
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shctx = shCanvas.getContext('2d')!;
  const shGrad = shctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  shGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shctx.fillStyle = shGrad;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;

  return {
    asphaltMap,
    asphaltRoughnessMap,
    sidewalkMap,
    skyscraperGlassMap,
    skyscraperEmissiveMap,
    artDecoMap,
    sandMap,
    containerMap,
    contactShadowMap,
    dispose: () => {
      asphaltMap.dispose();
      asphaltRoughnessMap.dispose();
      sidewalkMap.dispose();
      skyscraperGlassMap.dispose();
      skyscraperEmissiveMap.dispose();
      artDecoMap.dispose();
      sandMap.dispose();
      containerMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
