
import type { Point3D, SkateboardPartData, BoltData } from '../types';

// Helper: linspace
function linspace(start: number, stop: number, num: number): number[] {
  if (num <= 0) return [];
  if (num === 1) return [start];
  const step = (stop - start) / (num - 1);
  return Array.from({ length: num }, (_, i) => start + i * step);
}

// Helper: arange
function arange(start: number, stop: number, step: number): number[] {
  const result: number[] = [];
  for (let val = start; val < stop; val += step) {
    result.push(val);
  }
  return result;
}

// Helper: outer product
function outer(a: number[], b: number[]): number[][] {
  return a.map(valA => b.map(valB => valA * valB));
}

// Helper: meshgrid
function meshgrid(x: number[], y: number[]): { X: number[][]; Y: number[][] } {
  const X: number[][] = y.map(() => [...x]);
  const Y: number[][] = y.map(valY => Array(x.length).fill(valY));
  return { X, Y };
}

// Helper: matrix scalar operation
function matrixScalarOp(matrix: number[][], scalar: number, op: (val: number, s: number) => number): number[][] {
  return matrix.map(row => row.map(val => op(val, scalar)));
}

// Helper: matrix element-wise operation with another matrix
function matrixElementWiseOp(matrixA: number[][], matrixB: number[][], op: (valA: number, valB: number) => number): number[][] {
    return matrixA.map((row, i) => row.map((val, j) => op(val, matrixB[i][j])));
}

// Helper: create a matrix filled with a value
function createMatrix(rows: number, cols: number, value: number): number[][] {
  return Array(rows).fill(null).map(() => Array(cols).fill(value));
}

// Helper: convert x,y,z matrices to a grid of Point3D
function xyzMatricesToPointGrid(x: number[][], y: number[][], z: number[][]): Point3D[][] {
  const rows = x.length;
  const cols = x[0].length;
  const grid: Point3D[][] = [];
  for (let i = 0; i < rows; i++) {
    const rowPoints: Point3D[] = [];
    for (let j = 0; j < cols; j++) {
      rowPoints.push({ x: x[i][j], y: y[i][j], z: z[i][j] });
    }
    grid.push(rowPoints);
  }
  return grid;
}


export class SkateboardGeometry {
  private board_width: number;
  private board_mid_length: number;
  // private board_nose_tail_length: number; // Not directly used in calculations shown
  private truck_width: number;
  private truck_position: number;
  private axel_radius: number;
  private truck_height: number;
  private wheel_radius: number;
  private wheel_width: number;

  constructor() {
    this.board_width = 8;
    this.board_mid_length = 22;
    // this.board_nose_tail_length = 5;
    this.truck_width = 6;
    this.truck_position = 18;
    this.axel_radius = 0.5;
    this.truck_height = 1;
    this.wheel_radius = 1;
    this.wheel_width = 2;
  }

  public generateBoard(): SkateboardPartData[] {
    const boardData: { x: number[][]; y: number[][]; z: number[][] }[] = [];
    const numPointsAngle = 15; // For nose/tail u-linspace
    const numPointsRadius = 15; // For nose/tail r-linspace selections

    // Nose
    const r_max_nose = this.board_width / 2;
    const u_nose_values = linspace(0, Math.PI, numPointsAngle);
    const r_nose_base = linspace(0, r_max_nose, 2); // [0, r_max_nose]
    const r_nose_indices = linspace(0, 1, numPointsRadius).map(v => Math.round(v)); // Selects 0 or 1
    const r_nose_selected_values = r_nose_indices.map(idx => r_nose_base[idx]);

    let x_nose = outer(r_nose_selected_values, u_nose_values.map(val => Math.cos(val)));
    let y_nose = outer(r_nose_selected_values, u_nose_values.map(val => Math.sin(val)));
    y_nose = matrixScalarOp(y_nose, this.board_mid_length / 2, (a, b) => a + b);
    
    let z_nose = matrixScalarOp(y_nose, 0.5, (a,b) => a * b);
    z_nose = matrixScalarOp(z_nose, -this.board_mid_length / 4 + 1, (a,b) => a + b);
    z_nose = matrixScalarOp(z_nose, this.wheel_radius, (a, b) => a + b);
    boardData.push({ x: x_nose, y: y_nose, z: z_nose });

    // Deck Body
    const x_body_range = arange(-this.board_width / 2, this.board_width / 2 + 0.1, 2); // +0.1 to include endpoint with float issues
    const y_body_range = [-this.board_mid_length / 2, this.board_mid_length / 2];
    const body_meshgrid = meshgrid(x_body_range, y_body_range);
    const x_body = body_meshgrid.X;
    const y_body = body_meshgrid.Y;
    const z_body = createMatrix(y_body.length, x_body_range.length, 1 + this.wheel_radius);
    boardData.push({ x: x_body, y: y_body, z: z_body });

    // Tail
    const r_max_tail = this.board_width / 2;
    const u_tail_values = linspace(0, -Math.PI, numPointsAngle);
    // r_tail_base and r_tail_selected_values are same as nose
    const r_tail_base = linspace(0, r_max_tail, 2);
    const r_tail_selected_values = r_nose_indices.map(idx => r_tail_base[idx]);


    let x_tail = outer(r_tail_selected_values, u_tail_values.map(val => Math.cos(val)));
    let y_tail = outer(r_tail_selected_values, u_tail_values.map(val => Math.sin(val)));
    y_tail = matrixScalarOp(y_tail, -this.board_mid_length / 2, (a, b) => a + b);

    let z_tail = matrixScalarOp(y_tail, -0.5, (a,b) => a * b); // -y*0.5
    z_tail = matrixScalarOp(z_tail, -this.board_mid_length / 4 + 1, (a,b) => a + b);
    z_tail = matrixScalarOp(z_tail, this.wheel_radius, (a, b) => a + b);
    boardData.push({ x: x_tail, y: y_tail, z: z_tail });
    
    return [{
        grids: boardData.map(pd => xyzMatricesToPointGrid(pd.x, pd.y, pd.z)),
        color: '#A0522D', // Sienna brown
    }];
  }

  public generateWheels(): SkateboardPartData[] {
    const wheelsData: { x: number[][]; y: number[][]; z: number[][] }[] = [];
    const numPointsTheta = 30; // Reduced for performance
    const numPointsX = 10;   // Reduced for performance

    // Cylindrical part of wheels
    for (const center_x of [-this.truck_width / 2, this.truck_width / 2]) {
      for (const center_y of [-this.truck_position / 2, this.truck_position / 2]) {
        const x_linspace = linspace(-this.wheel_width / 2, this.wheel_width / 2, numPointsX).map(val => val + center_x);
        const theta_linspace = linspace(0, 2 * Math.PI, numPointsTheta);
        
        const wheel_meshgrid = meshgrid(theta_linspace, x_linspace); // x_linspace for rows, theta_linspace for columns
        const theta_grid = wheel_meshgrid.X; // Values from theta_linspace
        const x_grid = wheel_meshgrid.Y;     // Values from x_linspace

        const z_grid = matrixScalarOp(theta_grid, this.wheel_radius, (val, r) => r * Math.cos(val));
        const z_grid_offset = matrixScalarOp(z_grid, -this.truck_height + this.wheel_radius, (a,b)=> a+b);

        const y_grid_base = matrixScalarOp(theta_grid, this.wheel_radius, (val, r) => r * Math.sin(val));
        const y_grid = matrixScalarOp(y_grid_base, center_y, (a,b)=> a+b);

        wheelsData.push({ x: x_grid, y: y_grid, z: z_grid_offset });
      }
    }

    // Wheel sides (flat circular faces)
    const numPointsSideAngle = 15;
    const numPointsSideRadius = 15; // For r-linspace selections (like board nose/tail)

    for (const nose_or_tail of [this.truck_position / 2, -this.truck_position / 2]) {
      for (const left_or_right of [this.truck_width / 2, -this.truck_width / 2]) {
        for (const inner_or_outer of [this.wheel_width / 2, -this.wheel_width / 2]) {
          const u_side_values = linspace(0, 2 * Math.PI, numPointsSideAngle);
          const r_side_base = linspace(0, this.wheel_radius, 2); // [0, wheel_radius]
          const r_side_indices = linspace(0, 1, numPointsSideRadius).map(v => Math.round(v));
          const r_side_selected_values = r_side_indices.map(idx => r_side_base[idx]);

          let z_side = outer(r_side_selected_values, u_side_values.map(val => Math.cos(val)));
          z_side = matrixScalarOp(z_side, -this.truck_height + this.wheel_radius, (a,b)=> a+b); // Adjust height

          let y_side = outer(r_side_selected_values, u_side_values.map(val => Math.sin(val)));
          y_side = matrixScalarOp(y_side, nose_or_tail, (a, b) => a + b);
          
          const x_side_val = left_or_right + inner_or_outer;
          const x_side = createMatrix(r_side_selected_values.length, u_side_values.length, x_side_val);
          
          wheelsData.push({ x: x_side, y: y_side, z: z_side });
        }
      }
    }
    
    return [{
        grids: wheelsData.map(wd => xyzMatricesToPointGrid(wd.x, wd.y, wd.z)),
        color: '#333333', // Dark Gray
    }];
  }

  public generateTrucks(): SkateboardPartData[] {
    const trucksData: { x: number[][]; y: number[][]; z: number[][] }[] = [];
    const numPointsTheta = 20; // Reduced
    const numPointsX = 10;    // Reduced

    for (const center_y of [-this.truck_position / 2, this.truck_position / 2]) {
      const x_linspace = linspace(-this.truck_width / 2, this.truck_width / 2, numPointsX);
      const theta_linspace = linspace(0, 2 * Math.PI, numPointsTheta);

      const truck_meshgrid = meshgrid(theta_linspace, x_linspace); // x_linspace for rows, theta_linspace for columns
      const theta_grid = truck_meshgrid.X;
      const x_grid = truck_meshgrid.Y;

      let z_grid = matrixScalarOp(theta_grid, this.axel_radius, (val, r) => r * Math.cos(val));
      z_grid = matrixScalarOp(z_grid, -this.truck_height + this.wheel_radius, (a,b)=>a+b);

      let y_grid = matrixScalarOp(theta_grid, this.axel_radius, (val, r) => r * Math.sin(val));
      y_grid = matrixScalarOp(y_grid, center_y, (a,b)=>a+b);

      trucksData.push({ x: x_grid, y: y_grid, z: z_grid });
    }
    
    return [{
        grids: trucksData.map(td => xyzMatricesToPointGrid(td.x, td.y, td.z)),
        color: '#C0C0C0', // Silver
    }];
  }

  public generateBolts(): BoltData[] {
    const bolts: Point3D[] = [];
    const bolt_z = 1.5 + this.wheel_radius; // Height of bolts on the deck
    const bolt_positions_x = [2, -2];
    const bolt_offsets_y = [-1, 1]; // Relative to truck center

    for (const truck_center_y of [this.truck_position / 2, -this.truck_position / 2]) {
      for (const x of bolt_positions_x) {
        for (const y_offset of bolt_offsets_y) {
          bolts.push({ x, y: y_offset + truck_center_y, z: bolt_z });
        }
      }
    }
    
    return bolts.map(b => ({
        center: b,
        color: '#A9A9A9', // DarkGray
        radius: 0.25 
    }));
  }
}
    