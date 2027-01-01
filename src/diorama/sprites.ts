import {
  CHARACTER_IDLE_ASSET,
  CHARACTER_ROLL_ASSET,
  CREATION_META,
  CREATION_TYPES,
  PUPPY_SITTING_ASSET,
  PUPPY_STANDING_ASSET,
  SCENE_ORDER,
  SCENES,
} from './sceneConfig';
import { CreationType, SceneId, SpriteAsset } from './types';

export interface LoadedAssets {
  backgrounds: Record<SceneId, HTMLImageElement>;
  charIdle: SpriteAsset;
  charRoll: SpriteAsset;
  puppyStanding: SpriteAsset;
  puppySitting: SpriteAsset;
  creations: Record<CreationType, SpriteAsset>;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load asset: ${src}`));
    img.src = src;
  });
}

/**
 * Computes the tight non-transparent bounding box of a PNG sprite and caches
 * a crisp trimmed offscreen canvas (max 640px) for fast 60fps canvas rendering
 * and exact feet/base alignment.
 */
function trimAndCacheSprite(img: HTMLImageElement, maxDim = 640): SpriteAsset {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  const scanScale = Math.min(1, 256 / Math.max(srcW, srcH));
  const scanW = Math.max(1, Math.round(srcW * scanScale));
  const scanH = Math.max(1, Math.round(srcH * scanScale));

  const scanCanvas = document.createElement('canvas');
  scanCanvas.width = scanW;
  scanCanvas.height = scanH;
  const sctx = scanCanvas.getContext('2d', { willReadFrequently: true });

  let minX = 0;
  let minY = 0;
  let maxX = srcW - 1;
  let maxY = srcH - 1;

  if (sctx) {
    sctx.drawImage(img, 0, 0, scanW, scanH);
    const data = sctx.getImageData(0, 0, scanW, scanH).data;
    let found = false;
    let tMinX = scanW;
    let tMinY = scanH;
    let tMaxX = 0;
    let tMaxY = 0;

    for (let y = 0; y < scanH; y++) {
      for (let x = 0; x < scanW; x++) {
        const a = data[(y * scanW + x) * 4 + 3];
        if (a > 24) {
          if (!found) found = true;
          if (x < tMinX) tMinX = x;
          if (x > tMaxX) tMaxX = x;
          if (y < tMinY) tMinY = y;
          if (y > tMaxY) tMaxY = y;
        }
      }
    }

    if (found) {
      const pad = 2;
      minX = Math.max(0, Math.floor((tMinX - pad) / scanScale));
      minY = Math.max(0, Math.floor((tMinY - pad) / scanScale));
      maxX = Math.min(srcW - 1, Math.ceil((tMaxX + pad) / scanScale));
      maxY = Math.min(srcH - 1, Math.ceil((tMaxY + pad) / scanScale));
    }
  }

  const cropW = Math.max(1, maxX - minX + 1);
  const cropH = Math.max(1, maxY - minY + 1);

  const outScale = Math.min(1, maxDim / Math.max(cropW, cropH));
  const outW = Math.max(1, Math.round(cropW * outScale));
  const outH = Math.max(1, Math.round(cropH * outScale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const octx = outCanvas.getContext('2d');
  if (octx) {
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(img, minX, minY, cropW, cropH, 0, 0, outW, outH);
  }

  return {
    canvas: outCanvas,
    width: outW,
    height: outH,
    aspect: outW / outH,
  };
}

export async function loadAllDioramaAssets(): Promise<LoadedAssets> {
  const [
    bgImgs,
    idleImg,
    rollImg,
    puppyStandingImg,
    puppySittingImg,
    ...creationImgs
  ] = await Promise.all([
    Promise.all(SCENE_ORDER.map((id) => loadImage(SCENES[id].assetPath))),
    loadImage(CHARACTER_IDLE_ASSET),
    loadImage(CHARACTER_ROLL_ASSET),
    loadImage(PUPPY_STANDING_ASSET),
    loadImage(PUPPY_SITTING_ASSET),
    ...CREATION_TYPES.map((t) => loadImage(CREATION_META[t].assetPath)),
  ]);

  const backgrounds = {} as Record<SceneId, HTMLImageElement>;
  SCENE_ORDER.forEach((id, idx) => {
    backgrounds[id] = bgImgs[idx];
  });

  const creations = {} as Record<CreationType, SpriteAsset>;
  CREATION_TYPES.forEach((t, idx) => {
    // Allow slightly sharper cache for the grand snow castle
    creations[t] = trimAndCacheSprite(creationImgs[idx], t === 'snowcastle' ? 768 : 640);
  });

  return {
    backgrounds,
    charIdle: trimAndCacheSprite(idleImg, 512),
    charRoll: trimAndCacheSprite(rollImg, 560),
    puppyStanding: trimAndCacheSprite(puppyStandingImg, 440),
    puppySitting: trimAndCacheSprite(puppySittingImg, 440),
    creations,
  };
}
