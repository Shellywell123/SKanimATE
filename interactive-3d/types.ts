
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

// --- Component Enums & Interfaces (Skategen Architecture) ---

export enum Stance {
  NORMAL = "NORMAL",
  NOLLIE = "NOLLIE",
  SWITCH = "SWITCH",
  FAKIE = "FAKIE",
}

export enum Pop {
  OLLIE = "OLLIE",
  POP_SHUV_IT = "POP_SHUV_IT",
}

export enum Flip {
  KICKFLIP = "KICKFLIP",
  HEELFLIP = "HEELFLIP",
}

export enum FlipCount {
  DOUBLE = "DOUBLE",
  TRIPLE = "TRIPLE",
}

export enum BodyDirection {
  FS = "FS",
  BS = "BS",
}

export enum BodyRotation {
  _180 = "_180",
  _360 = "_360",
}

export enum BoardDirection {
  FS = "FS",
  BS = "BS",
}

export enum BoardRotation {
  _180 = "_180",
  _360 = "_360",
  _540 = "_540",
}

export interface TrickComponents {
  stance?: Stance | string | null;
  pop?: Pop | string | null;
  flip?: Flip | string | null;
  flipCount?: FlipCount | string | null;
  boardDirection?: BoardDirection | string | null;
  boardRotation?: BoardRotation | string | null;
  bodyRotation?: BodyRotation | string | null;
  bodyDirection?: BodyDirection | string | null;
  isManual?: boolean;
  manual?: boolean; // compatibility field with mapped JSON
  genName?: string | null;
}

export interface PredefinedTrick {
  name: string;
  totalFrames: number;
  baseAnimationType: AnimationType; // 'ollie' or 'nollie' for selecting the motion
  frames: TrickFrameParameters[];
  components?: TrickComponents;
}

