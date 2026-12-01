/**
 * Demonstration content for the AI Studio UI prototype. These are illustrative
 * example results — no face analysis is performed anywhere in this application.
 */
export type FaceShape = "oval" | "round" | "square" | "oblong" | "heart";

export const FACE_SHAPES: Record<
  FaceShape,
  { label: string; summary: string; traits: string[]; path: string }
> = {
  oval: {
    label: "Oval",
    summary: "Balanced proportions with a gently rounded jaw. Most cuts sit naturally on an oval face.",
    traits: ["Face length slightly greater than width", "Softly rounded jawline", "Forehead a touch wider than the chin"],
    path: "M60 10c27 0 44 26 44 60s-19 70-44 70S16 104 16 70 33 10 60 10z",
  },
  round: {
    label: "Round",
    summary: "Similar width and length with soft angles. Height on top and clean sides add definition.",
    traits: ["Width and length nearly equal", "Full cheeks", "Soft, rounded jawline"],
    path: "M60 18c30 0 48 24 48 56s-20 58-48 58-48-26-48-58 18-56 48-56z",
  },
  square: {
    label: "Square",
    summary: "A strong, angular jaw and broad forehead. Both classic and textured styles work well.",
    traits: ["Strong, defined jawline", "Forehead and jaw similar in width", "Angular contours"],
    path: "M24 22c10-10 62-10 72 0 8 14 10 60 4 86-6 22-26 30-40 30s-34-8-40-30c-6-26-4-72 4-86z",
  },
  oblong: {
    label: "Oblong",
    summary: "A longer face with a straight cheek line. Fringes and side volume help balance length.",
    traits: ["Face noticeably longer than wide", "Straight cheek line", "Long chin"],
    path: "M60 4c22 0 38 22 38 62s-14 78-38 78-38-38-38-78S38 4 60 4z",
  },
  heart: {
    label: "Heart",
    summary: "A wider forehead tapering to a narrower chin. Medium length and softness on top suit it well.",
    traits: ["Broad forehead", "High cheekbones", "Narrow, defined chin"],
    path: "M60 12c30 0 50 18 48 46-2 30-26 72-48 84-22-12-46-54-48-84-2-28 18-46 48-46z",
  },
};

export const FACE_SHAPE_ORDER: FaceShape[] = ["oval", "round", "square", "oblong", "heart"];
