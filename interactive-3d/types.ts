
export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface SkateboardPartData {
  grids: Point3D[][][]; // Array of grids, each grid is Point3D[][]
  color: string;
  wireframe?: boolean; // Optional: default to filled polygons
}

export interface BoltData {
  center: Point3D;
  color: string;
  radius: number; // For rendering
}

export type AnimationType = 'none' | 'ollie' | 'nollie';

export interface TrickFrameParameters {
  dThetaX: number; // degrees
  dThetaY: number; // degrees
  dThetaZ: number; // degrees
  thetaH: number;  // degrees (for height phase)
  thetaR: number;  // degrees (for pitch/roll in ollie/nollie)
}

export interface PredefinedTrick {
  name: string;
  totalFrames: number;
  baseAnimationType: AnimationType; // 'ollie' or 'nollie' for selecting the motion
  frames: TrickFrameParameters[];
}
