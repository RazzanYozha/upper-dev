"use client";

import type { FaceLandmarker, ImageSegmenter } from "@mediapipe/tasks-vision";

/**
 * Lazy, self-hosted MediaPipe loaders. The WASM runtime and models are served from
 * /public/mediapipe, so nothing is fetched from third-party CDNs and no camera data
 * ever leaves the device: inference runs entirely in the browser.
 */
const WASM_PATH = "/mediapipe/wasm";
const FACE_MODEL = "/mediapipe/models/face_landmarker.task";
const HAIR_MODEL = "/mediapipe/models/hair_segmenter.tflite";

let filesetPromise: Promise<{ mod: typeof import("@mediapipe/tasks-vision"); fileset: Awaited<ReturnType<typeof import("@mediapipe/tasks-vision").FilesetResolver.forVisionTasks>> }> | null = null;
let facePromise: Promise<FaceLandmarker> | null = null;
let hairPromise: Promise<ImageSegmenter> | null = null;

function loadFileset() {
  filesetPromise ??= (async () => {
    const mod = await import("@mediapipe/tasks-vision");
    const fileset = await mod.FilesetResolver.forVisionTasks(WASM_PATH);
    return { mod, fileset };
  })().catch((err) => {
    filesetPromise = null;
    throw err;
  });
  return filesetPromise;
}

/** Tries GPU first, then falls back to CPU (older devices / blocked WebGL). */
async function withDelegateFallback<T>(create: (delegate: "GPU" | "CPU") => Promise<T>): Promise<T> {
  try {
    return await create("GPU");
  } catch {
    return create("CPU");
  }
}

export function getFaceLandmarker(): Promise<FaceLandmarker> {
  facePromise ??= (async () => {
    const { mod, fileset } = await loadFileset();
    return withDelegateFallback((delegate) =>
      mod.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: FACE_MODEL, delegate },
        runningMode: "VIDEO",
        numFaces: 1,
        minFaceDetectionConfidence: 0.6,
        minFacePresenceConfidence: 0.6,
        minTrackingConfidence: 0.6,
      }),
    );
  })().catch((err) => {
    facePromise = null;
    throw err;
  });
  return facePromise;
}

export function getHairSegmenter(): Promise<ImageSegmenter> {
  hairPromise ??= (async () => {
    const { mod, fileset } = await loadFileset();
    return withDelegateFallback((delegate) =>
      mod.ImageSegmenter.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: HAIR_MODEL, delegate },
        runningMode: "IMAGE",
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      }),
    );
  })().catch((err) => {
    hairPromise = null;
    throw err;
  });
  return hairPromise;
}

/** Face-oval connections for drawing the outline. */
export async function getFaceOvalConnections() {
  const { mod } = await loadFileset();
  return mod.FaceLandmarker.FACE_LANDMARKS_FACE_OVAL;
}

/**
 * Runs hair segmentation on a canvas and returns the hair probability mask resized
 * to the canvas dimensions.
 */
export async function segmentHair(canvas: HTMLCanvasElement): Promise<{ mask: Float32Array; width: number; height: number } | null> {
  const segmenter = await getHairSegmenter();
  const result = segmenter.segment(canvas);
  try {
    const masks = result.confidenceMasks ?? [];
    if (masks.length === 0) return null;
    const labels = segmenter.getLabels().map((l) => l.toLowerCase());
    let index = labels.findIndex((l) => l.includes("hair"));
    if (index < 0) index = masks.length > 1 ? 1 : 0;
    const m = masks[index];
    return { mask: new Float32Array(m.getAsFloat32Array()), width: m.width, height: m.height };
  } finally {
    result.close();
  }
}
