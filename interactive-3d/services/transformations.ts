
import type { Point3D } from '../types';

const MAX_OLLIE_HEIGHT = 35;
const CRUISE_ORIGIN_ADJUST = 7;

/**
 * Rotates a point around the X-axis (counter-clockwise).
 * @param point The point to rotate.
 * @param radians The angle of rotation in radians.
 * @returns The new rotated point.
 */
export function rotateX(point: Point3D, radians: number): Point3D {
  const cosA = Math.cos(radians);
  const sinA = Math.sin(radians);
  return {
    x: point.x,
    y: point.y * cosA - point.z * sinA,
    z: point.y * sinA + point.z * cosA,
  };
}

/**
 * Rotates a point around the Y-axis (counter-clockwise).
 * @param point The point to rotate.
 * @param radians The angle of rotation in radians.
 * @returns The new rotated point.
 */
export function rotateY(point: Point3D, radians: number): Point3D {
  const cosA = Math.cos(radians);
  const sinA = Math.sin(radians);
  return {
    x: point.x * cosA + point.z * sinA,
    y: point.y,
    z: -point.x * sinA + point.z * cosA,
  };
}

/**
 * Rotates a point around the Z-axis (counter-clockwise).
 * @param point The point to rotate.
 * @param radians The angle of rotation in radians.
 * @returns The new rotated point.
 */
export function rotateZ(point: Point3D, radians: number): Point3D {
  const cosA = Math.cos(radians);
  const sinA = Math.sin(radians);
  return {
    x: point.x * cosA - point.y * sinA,
    y: point.x * sinA + point.y * cosA,
    z: point.z,
  };
}

/**
 * Applies ollie motion transformation to a point.
 * @param point The point to transform.
 * @param theta_h_rad Angle for height calculation (phase of ollie).
 * @param theta_r_rad Angle for X-axis rotation (pitch of board).
 * @returns Transformed point.
 */
export function ollieMotion(point: Point3D, theta_h_rad: number, theta_r_rad: number): Point3D {
  let p = rotateX({ ...point }, theta_r_rad);
  const currentHeight = MAX_OLLIE_HEIGHT * Math.sin(theta_h_rad);
  p.z += currentHeight;
  return p;
}

/**
 * Applies nollie motion transformation to a point.
 * @param point The point to transform.
 * @param theta_h_rad Angle for height calculation (phase of nollie).
 * @param theta_r_rad Angle for X-axis rotation (pitch of board, applied negatively).
 * @returns Transformed point.
 */
export function nollieMotion(point: Point3D, theta_h_rad: number, theta_r_rad: number): Point3D {
  let p = rotateX({ ...point }, -theta_r_rad); // Note: anticlockwise X rotation
  const currentHeight = MAX_OLLIE_HEIGHT * Math.sin(theta_h_rad); // MAX_NOLLIE_HEIGHT is same as OLLIE
  p.z += currentHeight;
  return p;
}

/**
 * Applies cruise motion transformation to a point.
 * @param point The point to transform.
 * @param n Parameter controlling the shift amount.
 * @returns Transformed point.
 */
export function cruiseMotion(point: Point3D, n: number): Point3D {
  return {
    ...point,
    y: point.y + (0.5 * n) - CRUISE_ORIGIN_ADJUST,
  };
}
