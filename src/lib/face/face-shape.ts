/**
 * Face-shape estimation from MediaPipe Face Landmarker points (canonical 468/478 mesh).
 *
 * This is a geometric heuristic, not a medical or biometric measurement: it compares
 * a few proportions of the face outline against prototype ratios for each shape and
 * returns soft scores. Results are presented to customers as an estimate.
 */

export type FaceShape = "oval" | "round" | "square" | "oblong" | "heart";
export const FACE_SHAPES_ORDER: FaceShape[] = ["oval", "round", "square", "oblong", "heart"];

export interface Point {
  x: number;
  y: number;
}

/** Mesh landmark indices used for the measurements. */
export const LM = {
  foreheadTop: 10,
  chin: 152,
  cheekLeft: 234,
  cheekRight: 454,
  jawLeft: 172,
  jawRight: 397,
  foreheadLeft: 54,
  foreheadRight: 284,
  chinLeft: 176,
  chinRight: 400,
  noseTip: 1,
} as const;

export interface FaceMetrics {
  /** Face length ÷ cheekbone width. */
  lengthRatio: number;
  /** Jaw width ÷ cheekbone width. */
  jawRatio: number;
  /** Forehead width ÷ cheekbone width. */
  foreheadRatio: number;
  /** Chin width ÷ cheekbone width. */
  chinRatio: number;
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Computes proportions. Landmarks are normalised (0–1), so x/y are scaled by the
 * frame size first to keep distances isotropic.
 */
export function measureFace(landmarks: Point[], width: number, height: number): FaceMetrics | null {
  if (landmarks.length < 455) return null;
  const p = (i: number): Point => ({ x: landmarks[i].x * width, y: landmarks[i].y * height });
  const cheek = dist(p(LM.cheekLeft), p(LM.cheekRight));
  if (cheek <= 0) return null;
  return {
    lengthRatio: dist(p(LM.foreheadTop), p(LM.chin)) / cheek,
    jawRatio: dist(p(LM.jawLeft), p(LM.jawRight)) / cheek,
    foreheadRatio: dist(p(LM.foreheadLeft), p(LM.foreheadRight)) / cheek,
    chinRatio: dist(p(LM.chinLeft), p(LM.chinRight)) / cheek,
  };
}

/**
 * Prototype proportions per shape, expressed on the mesh (whose top point sits below
 * the real hairline, so length ratios are lower than tape-measure ratios).
 */
const PROTOTYPES: Record<FaceShape, FaceMetrics> = {
  // Calibrated on MediaPipe mesh measurements (an oval reference face measures ≈ 1.24 / 0.82 / 0.83 / 0.34).
  oval: { lengthRatio: 1.24, jawRatio: 0.82, foreheadRatio: 0.82, chinRatio: 0.34 },
  round: { lengthRatio: 1.08, jawRatio: 0.84, foreheadRatio: 0.82, chinRatio: 0.37 },
  square: { lengthRatio: 1.12, jawRatio: 0.92, foreheadRatio: 0.86, chinRatio: 0.4 },
  oblong: { lengthRatio: 1.4, jawRatio: 0.83, foreheadRatio: 0.83, chinRatio: 0.35 },
  heart: { lengthRatio: 1.22, jawRatio: 0.75, foreheadRatio: 0.88, chinRatio: 0.3 },
};

/** How strongly each proportion separates the shapes. */
const WEIGHTS: FaceMetrics = { lengthRatio: 9, jawRatio: 14, foreheadRatio: 11, chinRatio: 9 };

export type ShapeScores = Record<FaceShape, number>;

/** Soft scores (sum to 1) via a softmax over weighted distances to each prototype. */
export function classifyFace(m: FaceMetrics): ShapeScores {
  const keys = Object.keys(WEIGHTS) as Array<keyof FaceMetrics>;
  const logits = FACE_SHAPES_ORDER.map((shape) => {
    const proto = PROTOTYPES[shape];
    const d2 = keys.reduce((sum, k) => sum + (WEIGHTS[k] * (m[k] - proto[k])) ** 2, 0);
    return -d2;
  });
  const max = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - max));
  const total = exps.reduce((a, b) => a + b, 0);
  return Object.fromEntries(FACE_SHAPES_ORDER.map((s, i) => [s, exps[i] / total])) as ShapeScores;
}

export function topShape(scores: ShapeScores): { shape: FaceShape; confidence: number } {
  let best: FaceShape = "oval";
  for (const s of FACE_SHAPES_ORDER) if (scores[s] > scores[best]) best = s;
  return { shape: best, confidence: scores[best] };
}

/** Exponential smoothing of metrics across video frames for a stable live reading. */
export function smoothMetrics(prev: FaceMetrics | null, next: FaceMetrics, alpha = 0.15): FaceMetrics {
  if (!prev) return next;
  const mix = (a: number, b: number) => a + (b - a) * alpha;
  return {
    lengthRatio: mix(prev.lengthRatio, next.lengthRatio),
    jawRatio: mix(prev.jawRatio, next.jawRatio),
    foreheadRatio: mix(prev.foreheadRatio, next.foreheadRatio),
    chinRatio: mix(prev.chinRatio, next.chinRatio),
  };
}

export type GuidanceIssue = "no-face" | "too-far" | "too-close" | "off-center" | "turn" | "tilt" | "dark";

export const GUIDANCE_TEXT: Record<GuidanceIssue, string> = {
  "no-face": "Position your face inside the frame",
  "too-far": "Move a little closer",
  "too-close": "Move back slightly",
  "off-center": "Centre your face in the frame",
  turn: "Look straight at the camera",
  tilt: "Keep your head level",
  dark: "Find brighter, even light",
};

/** Pose and framing checks. Landmarks are normalised; aspect = width / height. */
export function checkPose(landmarks: Point[], aspect: number): GuidanceIssue[] {
  const issues: GuidanceIssue[] = [];
  const l = landmarks[LM.cheekLeft];
  const r = landmarks[LM.cheekRight];
  const nose = landmarks[LM.noseTip];
  const top = landmarks[LM.foreheadTop];
  const chin = landmarks[LM.chin];

  const faceWidth = Math.abs(r.x - l.x); // fraction of frame width
  if (faceWidth < 0.24) issues.push("too-far");
  else if (faceWidth > 0.62) issues.push("too-close");

  const cx = (l.x + r.x) / 2;
  const cy = (top.y + chin.y) / 2;
  if (Math.abs(cx - 0.5) > 0.16 || Math.abs(cy - 0.5) > 0.2) issues.push("off-center");

  const yaw = (nose.x - cx) / Math.max(faceWidth, 1e-3);
  if (Math.abs(yaw) > 0.09) issues.push("turn");

  const rollDeg = (Math.atan2((r.y - l.y) / aspect, r.x - l.x) * 180) / Math.PI;
  if (Math.abs(rollDeg) > 8) issues.push("tilt");

  return issues;
}
