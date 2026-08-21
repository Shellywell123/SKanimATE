
import React, { useRef, useEffect, useCallback } from 'react';
import type { Point3D, SkateboardPartData, BoltData, AnimationType } from '../types';
import { rotateX, rotateY, rotateZ, ollieMotion, nollieMotion, cruiseMotion } from '../services/transformations';

interface SkateboardCanvasProps {
  parts: SkateboardPartData[];
  bolts: BoltData[];
  // View transformations
  viewRotationX: number; // Radians
  viewRotationY: number; // Radians
  viewRotationZ: number; // Radians
  zoom: number;
  translationZ: number; // Vertical screen offset for view
  // Model animation transformations
  animationType: AnimationType;
  dThetaX: number;       // Model rotation X (radians)
  dThetaY: number;       // Model rotation Y (radians)
  dThetaZ: number;       // Model rotation Z (radians)
  thetaH: number;        // Ollie/Nollie height phase (radians)
  thetaR: number;        // Ollie/Nollie rotation component (radians)
  nVal: number;          // Cruise motion parameter
  autoCenterBoard?: boolean; // Motion tracking toggle
}

const SkateboardCanvas: React.FC<SkateboardCanvasProps> = ({
  parts,
  bolts,
  viewRotationX,
  viewRotationY,
  viewRotationZ,
  zoom,
  translationZ,
  animationType,
  dThetaX,
  dThetaY,
  dThetaZ,
  thetaH,
  thetaR,
  nVal,
  autoCenterBoard = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const processPoint = useCallback((
    rawPoint: Point3D,
    canvasWidth: number,
    canvasHeight: number
  ): { x: number; y: number; depth: number } => {
    let p = { ...rawPoint };

    // 1. Apply model-specific transformations (animation)
    // Order from Python's customflip: Y, then Z, then X for dTheta rotations
    if (dThetaY !== 0) p = rotateY(p, dThetaY);
    if (dThetaZ !== 0) p = rotateZ(p, dThetaZ);
    if (dThetaX !== 0) p = rotateX(p, dThetaX);

    if (animationType === 'ollie') {
      p = ollieMotion(p, thetaH, thetaR);
    } else if (animationType === 'nollie') {
      p = nollieMotion(p, thetaH, thetaR);
    }
    
    p = cruiseMotion(p, nVal);

    // 2. Apply view transformations
    p = rotateX(p, viewRotationX);
    p = rotateY(p, viewRotationY);
    p = rotateZ(p, viewRotationZ);

    // 3. Project to 2D screen coordinates
    const projectedX = p.x * zoom + canvasWidth / 2;
    const projectedY = -p.z * zoom + canvasHeight / 2 - translationZ; // -p.z because canvas Y is down, translationZ is screen offset
    
    return { x: projectedX, y: projectedY, depth: p.y }; // Use Y of fully transformed point for depth sorting
  }, [
    dThetaX, dThetaY, dThetaZ, animationType, thetaH, thetaR, nVal, // Model anim params
    viewRotationX, viewRotationY, viewRotationZ, zoom, translationZ // View params
    // Transformation functions (ollieMotion etc.) are stable if defined outside or via useMemo if complex
  ]);

  const transformViewOnly = useCallback((
    rawPoint: Point3D,
    canvasWidth: number,
    canvasHeight: number
  ) : { x: number; y: number; depth: number } => {
    let p = { ...rawPoint };
    p = rotateX(p, viewRotationX);
    p = rotateY(p, viewRotationY);
    p = rotateZ(p, viewRotationZ);

    const projectedX = p.x * zoom + canvasWidth / 2;
    const projectedY = -p.z * zoom + canvasHeight / 2 - translationZ;
    return { x: projectedX, y: projectedY, depth: p.y };
  }, [viewRotationX, viewRotationY, viewRotationZ, zoom, translationZ]);


  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvas.getBoundingClientRect();
    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }
    
    // Clear canvas and fill blue background (#0071f38c)
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#0071f38c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 1. Calculate board screen centroid for dynamic auto-centering (Motion Tracking)
    let centerOffsetX = 0;
    let centerOffsetY = 0;

    if (autoCenterBoard) {
      let sumX = 0;
      let sumY = 0;
      let pointCount = 0;

      parts.forEach(part => {
        part.grids.forEach(grid => {
          grid.forEach(row => {
            row.forEach(rawPoint => {
              const p = processPoint(rawPoint, canvas.width, canvas.height);
              sumX += p.x;
              sumY += p.y;
              pointCount++;
            });
          });
        });
      });

      const boardCenterX = pointCount > 0 ? sumX / pointCount : canvas.width / 2;
      const boardCenterY = pointCount > 0 ? sumY / pointCount : canvas.height / 2;

      centerOffsetX = (canvas.width / 2) - boardCenterX;
      centerOffsetY = (canvas.height / 2) - boardCenterY;
    }

    // Ground & Road Lines (Dark Grey Lines)
    const groundLevelZ = -2; // Slightly below wheel radius to prevent clipping
    const groundLineWidth = 80;
    const numGroundLines = 50;
    
    const projectedGroundLines: {p1: {x:number, y:number}, p2: {x:number,y:number}, color: string, depth: number, width?: number}[] = [];

    // Longitudinal road lines (parallel to movement axis)
    const laneOffsets = [-20, -10, 0, 10, 20];
    laneOffsets.forEach(xOffset => {
      const p1_model = { x: xOffset, y: -numGroundLines * 2.5 - nVal, z: groundLevelZ };
      const p2_model = { x: xOffset, y: numGroundLines * 2.5 - nVal, z: groundLevelZ };

      const p1_view = transformViewOnly(p1_model, canvas.width, canvas.height);
      const p2_view = transformViewOnly(p2_model, canvas.width, canvas.height);

      projectedGroundLines.push({
        p1: { x: p1_view.x + centerOffsetX, y: p1_view.y + centerOffsetY },
        p2: { x: p2_view.x + centerOffsetX, y: p2_view.y + centerOffsetY },
        color: xOffset === 0 ? '#111827' : '#374151',
        depth: (p1_view.depth + p2_view.depth) / 2,
        width: xOffset === 0 ? 2 : 1
      });
    });

    // Transverse road grid lines
    for (let i = -numGroundLines; i <= numGroundLines; i++) {
        const yBase = i * 2.5;
        const yPos = yBase - nVal; // Ground moves opposite to cruise motion

        const p1_model = { x: -groundLineWidth / 2, y: yPos, z: groundLevelZ };
        const p2_model = { x:  groundLineWidth / 2, y: yPos, z: groundLevelZ };

        const p1_view = transformViewOnly(p1_model, canvas.width, canvas.height);
        const p2_view = transformViewOnly(p2_model, canvas.width, canvas.height);
        
        let color = '#4b5563'; // Dark grey road line
        if (i % 4 === 0) {
          color = '#1f2937'; // Major road line
        } else if (i % 2 === 0) {
          color = '#374151'; // Dark grey
        }

        projectedGroundLines.push({
            p1: { x: p1_view.x + centerOffsetX, y: p1_view.y + centerOffsetY },
            p2: { x: p2_view.x + centerOffsetX, y: p2_view.y + centerOffsetY },
            color: color,
            depth: (p1_view.depth + p2_view.depth) / 2
        });
    }
    
    projectedGroundLines.sort((a,b) => a.depth - b.depth);

    projectedGroundLines.forEach(line => {
        ctx.beginPath();
        ctx.moveTo(line.p1.x, line.p1.y);
        ctx.lineTo(line.p2.x, line.p2.y);
        ctx.strokeStyle = line.color;
        ctx.lineWidth = Math.max(1, zoom * (line.width ? line.width * 0.15 : 0.15));
        ctx.stroke();
    });

    // Skateboard Parts
    const allProjectedPolygons: { points: { x: number; y: number }[]; avgDepth: number; color: string, wireframe?: boolean }[] = [];

    parts.forEach(part => {
      part.grids.forEach(grid => {
        if (grid.length < 2 || grid[0].length < 2) return;

        for (let i = 0; i < grid.length - 1; i++) {
          for (let j = 0; j < grid[i].length - 1; j++) {
            const p1_raw = grid[i][j];
            const p2_raw = grid[i + 1][j];
            const p3_raw = grid[i + 1][j + 1];
            const p4_raw = grid[i][j + 1];

            const p1_processed = processPoint(p1_raw, canvas.width, canvas.height);
            const p2_processed = processPoint(p2_raw, canvas.width, canvas.height);
            const p3_processed = processPoint(p3_raw, canvas.width, canvas.height);
            const p4_processed = processPoint(p4_raw, canvas.width, canvas.height);
            
            const avgDepth = (p1_processed.depth + p2_processed.depth + p3_processed.depth + p4_processed.depth) / 4;
            allProjectedPolygons.push({
              points: [p1_processed, p2_processed, p3_processed, p4_processed].map(p => ({
                x: p.x + centerOffsetX,
                y: p.y + centerOffsetY
              })),
              avgDepth,
              color: part.color,
              wireframe: part.wireframe
            });
          }
        }
      });
    });

    allProjectedPolygons.sort((a, b) => a.avgDepth - b.avgDepth);

    allProjectedPolygons.forEach(poly => {
      ctx.beginPath();
      ctx.moveTo(poly.points[0].x, poly.points[0].y);
      for (let k = 1; k < poly.points.length; k++) {
        ctx.lineTo(poly.points[k].x, poly.points[k].y);
      }
      ctx.closePath();
      
      if (poly.wireframe) {
        ctx.strokeStyle = poly.color;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      } else {
        ctx.fillStyle = poly.color;
        ctx.fill();
      }
    });

    // Bolts
    const projectedBolts: { x: number; y: number; depth: number; color: string; radius: number }[] = [];
    bolts.forEach(bolt => {
      const processed = processPoint(bolt.center, canvas.width, canvas.height);
      projectedBolts.push({
        ...processed,
        x: processed.x + centerOffsetX,
        y: processed.y + centerOffsetY,
        color: bolt.color,
        radius: bolt.radius * zoom * 0.2
      });
    });

    projectedBolts.sort((a,b) => a.depth - b.depth);

    projectedBolts.forEach(bolt => {
        ctx.beginPath();
        ctx.arc(bolt.x, bolt.y, Math.max(1, bolt.radius), 0, 2 * Math.PI);
        ctx.fillStyle = bolt.color;
        ctx.fill();
    });

  }, [parts, bolts, processPoint, transformViewOnly, nVal]); // Dependencies updated

  useEffect(() => {
    draw();
  }, [draw]); // draw depends on all relevant props now

   useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resizeObserver = new ResizeObserver(() => {
      draw();
    });
    resizeObserver.observe(canvas);
    return () => resizeObserver.disconnect();
  }, [draw]);

  return <canvas ref={canvasRef} className="w-full h-full" aria-label="3D Skateboard Model View" role="img" />;
};

export default SkateboardCanvas;
