// x: 0–1 column, <0 left margin, >1 right margin; y: %
export const canvasGrid = {
  header: {
    lines: [
      { x: 0, y: [0, 100] },
      { x: 1, y: [0, 100] },
      { x: 1.62, y: [0, 100] },
      { x: -0.38, y: [0, 46] },
      { y: 46, x: [-1, 0] },
    ],
    tiles: [{ x: [1, 1.62], y: [0, 100], fill: "ink", shape: "blob" }],
  },
  about: {
    lines: [
      { x: 0, y: [0, 100] },
      { x: 1, y: [0, 100] },
      { x: -0.66, y: [38, 100] },
      { y: 38, x: [-1, 0] },
      { y: 71, x: [1, 2] },
      { x: 1.3, y: [71, 100] },
    ],
    tiles: [{ x: [-1, -0.66], y: [38, 100], fill: "hatch" }],
  },
  stacks: {
    lines: [
      { x: 0, y: [0, 100] },
      { x: 0.5, y: [0, 100] },
      { x: 1, y: [0, 57] },
      { y: 24, x: [1, 2] },
      { x: 1.78, y: [0, 24] },
      { y: 57, x: [1, 2] },
      { x: 1.44, y: [24, 100] },
      { y: 83, x: [-1, 0] },
      { x: -0.5, y: [83, 100] },
    ],
    tiles: [
      { x: [1.44, 2], y: [24, 57], fill: "dots" },
      { x: [-0.5, 0], y: [83, 100], fill: "ink", shape: "half" },
    ],
  },
  contact: {
    lines: [
      { x: 0, y: [0, 64] },
      { x: 1, y: [0, 30] },
      { y: 30, x: [1, 2] },
      { x: 1.55, y: [30, 100] },
      { y: 64, x: [-1, 0] },
      { x: -0.3, y: [64, 100] },
    ],
    tiles: [
      { x: [-1, -0.3], y: [64, 100], fill: "ink", shape: "quarter" },
      { x: [1.55, 2], y: [30, 52], fill: "hatch" },
    ],
  },
};

// [share of margin, share of viewport] per card
export const projectGrid = [
  { left: [0.6, 0.3], right: [0.6, 0.62] },
  { left: [0.3, 0.52], right: [0.3, 0.2] },
  { left: [0.45, 0.78], right: [0.72, 0.38] },
  { left: [0.2, 0.4], right: [0.45, 0.8] },
  { left: [0.62, 0.18], right: [0.22, 0.55] },
  { left: [0.3, 0.66], right: [0.66, 0.28] },
  { left: [0.75, 0.35], right: [0.4, 0.7] },
  { left: [0.4, 0.58], right: [0.7, 0.45] },
];
