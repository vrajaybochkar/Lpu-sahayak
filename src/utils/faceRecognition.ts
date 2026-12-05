import * as faceapi from '@vladmandic/face-api';

const MODEL_BASE_URL = '/models';

let modelsLoadPromise: Promise<void> | null = null;

export const FACE_MATCH_THRESHOLD = 0.48;

export interface EyeBoxNormalized {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FaceAndEyeBiometrics {
  descriptor: number[];
  score: number;
  eyeGeometry: number[];
  eyeSnapshotUrl: string;
  leftEyeBox: EyeBoxNormalized;
  rightEyeBox: EyeBoxNormalized;
  avgEAR: number;
  eyesOpen: boolean;
}

export interface LiveEyeTrackingFrame {
  leftEyeBox: EyeBoxNormalized;
  rightEyeBox: EyeBoxNormalized;
  faceBox: EyeBoxNormalized;
  eyesOpen: boolean;
  avgEAR: number;
}

export async function ensureFaceModelsLoaded(): Promise<void> {
  if (!modelsLoadPromise) {
    modelsLoadPromise = (async () => {
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_BASE_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_BASE_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_BASE_URL),
      ]);
    })();
  }
  try {
    await modelsLoadPromise;
  } catch (err) {
    modelsLoadPromise = null;
    throw err;
  }
}

export async function waitForVideoFrameReady(
  video: HTMLVideoElement,
  timeoutMs: number = 3500
): Promise<boolean> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
      return true;
    }
    await new Promise<void>((resolve) => window.setTimeout(resolve, 65));
  }
  return video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0;
}

export function captureSquareCanvasFromVideo(
  video: HTMLVideoElement,
  size: number = 360,
  mirror: boolean = true
): HTMLCanvasElement | null {
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const side = Math.min(vw, vh);
  const sx = Math.floor((vw - side) / 2);
  const sy = Math.floor((vh - side) / 2);

  ctx.save();
  if (mirror) {
    ctx.translate(size, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, sx, sy, side, side, 0, 0, size, size);
  ctx.restore();
  return canvas;
}

export function captureSquareCanvasFromImage(
  img: HTMLImageElement,
  size: number = 360
): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const iw = img.naturalWidth || img.width || size;
  const ih = img.naturalHeight || img.height || size;
  const side = Math.min(iw, ih);
  const sx = Math.floor((iw - side) / 2);
  const sy = Math.floor((ih - side) / 2);

  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
  return canvas;
}

function pointDistance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function computeEyeAspectRatio(pts: Array<{ x: number; y: number }>): number {
  if (pts.length < 6) return 0;
  const verticalA = pointDistance(pts[1], pts[5]);
  const verticalB = pointDistance(pts[2], pts[4]);
  const horizontal = Math.max(1, pointDistance(pts[0], pts[3]));
  return (verticalA + verticalB) / (2 * horizontal);
}

function computeEyeCenter(pts: Array<{ x: number; y: number }>): { x: number; y: number } {
  if (!pts.length) return { x: 0, y: 0 };
  const sum = pts.reduce(
    (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }),
    { x: 0, y: 0 }
  );
  return { x: sum.x / pts.length, y: sum.y / pts.length };
}

function computeBounds(pts: Array<{ x: number; y: number }>): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

function normalizeBox(
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  srcW: number,
  srcH: number,
  padPx: number = 8
): EyeBoxNormalized {
  const x = Math.max(0, minX - padPx);
  const y = Math.max(0, minY - padPx);
  const w = Math.min(srcW - x, maxX - minX + padPx * 2);
  const h = Math.min(srcH - y, maxY - minY + padPx * 2);
  return {
    x: x / Math.max(1, srcW),
    y: y / Math.max(1, srcH),
    w: w / Math.max(1, srcW),
    h: h / Math.max(1, srcH),
  };
}

function cropEyeStripDataUrl(
  source: HTMLCanvasElement | HTMLImageElement | HTMLVideoElement,
  leftEye: Array<{ x: number; y: number }>,
  rightEye: Array<{ x: number; y: number }>,
  srcW: number,
  srcH: number
): string {
  const allPts = [...leftEye, ...rightEye];
  const bounds = computeBounds(allPts);
  const spanW = Math.max(24, bounds.maxX - bounds.minX);
  const spanH = Math.max(12, bounds.maxY - bounds.minY);
  const padX = Math.round(spanW * 0.22);
  const padY = Math.round(Math.max(14, spanH * 0.85));

  const sx = Math.max(0, Math.floor(bounds.minX - padX));
  const sy = Math.max(0, Math.floor(bounds.minY - padY));
  const sw = Math.min(srcW - sx, Math.ceil(spanW + padX * 2));
  const sh = Math.min(srcH - sy, Math.ceil(spanH + padY * 2));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = 200;
  outCanvas.height = 68;
  const ctx = outCanvas.getContext('2d');
  if (!ctx || sw <= 0 || sh <= 0) return '';

  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, outCanvas.width, outCanvas.height);

  // Subtle biometric eye crosshair ticks on the corners
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, outCanvas.width - 2, outCanvas.height - 2);

  return outCanvas.toDataURL('image/jpeg', 0.9);
}

const DETECTOR_SCALES = [
  { inputSize: 416, scoreThreshold: 0.22 },
  { inputSize: 320, scoreThreshold: 0.2 },
  { inputSize: 224, scoreThreshold: 0.18 },
];

export async function extractFaceAndEyeBiometricsFromSource(
  input: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement
): Promise<FaceAndEyeBiometrics | null> {
  await ensureFaceModelsLoaded();

  let detection:
    | faceapi.WithFaceDescriptor<
        faceapi.WithFaceLandmarks<{ detection: faceapi.FaceDetection }, faceapi.FaceLandmarks68>
      >
    | undefined;

  for (const cfg of DETECTOR_SCALES) {
    detection = await faceapi
      .detectSingleFace(input, new faceapi.TinyFaceDetectorOptions(cfg))
      .withFaceLandmarks()
      .withFaceDescriptor();
    if (detection) break;
  }

  if (!detection) {
    return null;
  }

  const srcW =
    input instanceof HTMLVideoElement
      ? input.videoWidth
      : input instanceof HTMLImageElement
      ? input.naturalWidth || input.width
      : input.width;
  const srcH =
    input instanceof HTMLVideoElement
      ? input.videoHeight
      : input instanceof HTMLImageElement
      ? input.naturalHeight || input.height
      : input.height;

  const leftEye = detection.landmarks.getLeftEye();
  const rightEye = detection.landmarks.getRightEye();

  const leftEAR = computeEyeAspectRatio(leftEye);
  const rightEAR = computeEyeAspectRatio(rightEye);
  const avgEAR = Number(((leftEAR + rightEAR) / 2).toFixed(4));
  const eyesOpen = leftEAR >= 0.115 && rightEAR >= 0.115 && avgEAR >= 0.135;

  const leftCenter = computeEyeCenter(leftEye);
  const rightCenter = computeEyeCenter(rightEye);
  const faceWidth = Math.max(1, detection.detection.box.width);
  const interEyeDist = pointDistance(leftCenter, rightCenter);
  const leftEyeWidth = pointDistance(leftEye[0], leftEye[3]);
  const rightEyeWidth = pointDistance(rightEye[0], rightEye[3]);

  const eyeGeometry = [
    Number((interEyeDist / faceWidth).toFixed(4)),
    Number((leftEyeWidth / faceWidth).toFixed(4)),
    Number((rightEyeWidth / faceWidth).toFixed(4)),
    avgEAR,
  ];

  const leftBounds = computeBounds(leftEye);
  const rightBounds = computeBounds(rightEye);

  const leftEyeBox = normalizeBox(
    leftBounds.minX,
    leftBounds.minY,
    leftBounds.maxX,
    leftBounds.maxY,
    srcW,
    srcH,
    10
  );
  const rightEyeBox = normalizeBox(
    rightBounds.minX,
    rightBounds.minY,
    rightBounds.maxX,
    rightBounds.maxY,
    srcW,
    srcH,
    10
  );

  const eyeSnapshotUrl = cropEyeStripDataUrl(input, leftEye, rightEye, srcW, srcH);

  return {
    descriptor: Array.from(detection.descriptor),
    score: detection.detection.score,
    eyeGeometry,
    eyeSnapshotUrl,
    leftEyeBox,
    rightEyeBox,
    avgEAR,
    eyesOpen,
  };
}

export async function extractFaceAndEyeBiometricsFromDataUrl(
  dataUrl: string
): Promise<FaceAndEyeBiometrics | null> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to decode face snapshot image.'));
    el.src = dataUrl;
  });

  return extractFaceAndEyeBiometricsFromSource(img);
}

export async function detectLiveEyeOverlay(
  video: HTMLVideoElement,
  mirror: boolean = true
): Promise<LiveEyeTrackingFrame | null> {
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }

  await ensureFaceModelsLoaded();

  const detection = await faceapi
    .detectSingleFace(
      video,
      new faceapi.TinyFaceDetectorOptions({
        inputSize: 224,
        scoreThreshold: 0.22,
      })
    )
    .withFaceLandmarks();

  if (!detection) return null;

  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const side = Math.min(vw, vh);
  const cropX = (vw - side) / 2;
  const cropY = (vh - side) / 2;

  const mapBox = (minX: number, minY: number, maxX: number, maxY: number, pad: number) => {
    const nx1 = (minX - pad - cropX) / side;
    const nx2 = (maxX + pad - cropX) / side;
    const ny1 = Math.max(0, (minY - pad - cropY) / side);
    const ny2 = Math.min(1, (maxY + pad - cropY) / side);
    const xStart = mirror ? 1 - nx2 : nx1;
    const xEnd = mirror ? 1 - nx1 : nx2;
    const clampedX = Math.max(0, xStart);
    const clampedW = Math.max(0.02, Math.min(1, xEnd) - clampedX);
    return {
      x: clampedX,
      y: ny1,
      w: clampedW,
      h: Math.max(0.02, ny2 - ny1),
    };
  };

  const leftEye = detection.landmarks.getLeftEye();
  const rightEye = detection.landmarks.getRightEye();
  const leftEAR = computeEyeAspectRatio(leftEye);
  const rightEAR = computeEyeAspectRatio(rightEye);
  const avgEAR = Number(((leftEAR + rightEAR) / 2).toFixed(4));
  const eyesOpen = leftEAR >= 0.115 && rightEAR >= 0.115 && avgEAR >= 0.135;

  const lb = computeBounds(leftEye);
  const rb = computeBounds(rightEye);
  const fb = detection.detection.box;

  return {
    leftEyeBox: mapBox(lb.minX, lb.minY, lb.maxX, lb.maxY, 8),
    rightEyeBox: mapBox(rb.minX, rb.minY, rb.maxX, rb.maxY, 8),
    faceBox: mapBox(fb.x, fb.y, fb.x + fb.width, fb.y + fb.height, 4),
    eyesOpen,
    avgEAR,
  };
}

export function compareFaceAndEyes(
  savedDescriptor: number[],
  savedEyeGeometry: number[] | undefined,
  live: FaceAndEyeBiometrics
): {
  matched: boolean;
  faceMatched: boolean;
  eyeMatched: boolean;
  distance: number;
  eyeMatchScore: number;
} {
  if (!savedDescriptor.length || !live.descriptor.length) {
    return {
      matched: false,
      faceMatched: false,
      eyeMatched: false,
      distance: 1,
      eyeMatchScore: 0,
    };
  }

  const distance = faceapi.euclideanDistance(savedDescriptor, live.descriptor);
  const faceMatched = distance < FACE_MATCH_THRESHOLD;

  let eyeMatchScore = 100;
  let eyeMatched = live.eyesOpen;

  if (savedEyeGeometry && savedEyeGeometry.length >= 3 && live.eyeGeometry.length >= 3) {
    const interEyeDiff = Math.abs(savedEyeGeometry[0] - live.eyeGeometry[0]);
    const leftRatioDiff = Math.abs(savedEyeGeometry[1] - live.eyeGeometry[1]);
    const rightRatioDiff = Math.abs(savedEyeGeometry[2] - live.eyeGeometry[2]);
    const avgRatioDiff = (leftRatioDiff + rightRatioDiff) / 2;

    const penalty = interEyeDiff * 180 + avgRatioDiff * 240;
    eyeMatchScore = Math.max(0, Math.min(99, Math.round(100 - penalty)));
    eyeMatched = live.eyesOpen && interEyeDiff < 0.13 && avgRatioDiff < 0.085;
  }

  return {
    matched: faceMatched && eyeMatched,
    faceMatched,
    eyeMatched,
    distance,
    eyeMatchScore,
  };
}
