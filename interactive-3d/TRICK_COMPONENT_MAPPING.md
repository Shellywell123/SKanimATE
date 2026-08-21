# Skateboard Trick Animation: Component Mapping & Insights

This document provides a human-readable analysis comparing `tricksComponentsMapped.json` with the animation frame generator in `animationData.ts` (`allTrickData`). It explains which semantic trick components control which 3D parameters **$(x, y, z, r, h)$** and outlines the configuration model for generating trick animations dynamically.

---

## 1. Executive Summary

In `animationData.ts`, each trick frame is defined by 5 core parameters:
- **$x$ (`dThetaX`)**: Pitch Wrap / End-Over-End Rotation (longitudinal flip)
- **$y$ (`dThetaY`)**: Roll / Flip Rotation (side-to-side flip)
- **$z$ (`dThetaZ`)**: Yaw / Shuvit Rotation (flat board spin)
- **$r$ (`thetaR`)**: Pitch / Pop Lean Angle (nose/tail tilt profile)
- **$h$ (`thetaH`)**: Jump Elevation / Height Trajectory

`tricksComponentsMapped.json` decomposes skateboard tricks into high-level human concepts (`stance`, `pop`, `flip`, `boardDirection`, `boardRotation`, etc.). **There is a clean, 1-to-1 orthogonal relationship between these components and the 5 motion parameters.**

---

## 2. Parameter Control Matrix

| Parameter | Motion Axis | Controlled By (JSON Component) | Value Mapping Logic |
| :--- | :--- | :--- | :--- |
| **`y`** (`dThetaY`) | **Roll / Flip Axis**<br>*(Rotation around board length)* | `components.flip`<br>`components.flipCount` | • `KICKFLIP` $\rightarrow -360^\circ$ (Counter-Clockwise)<br>• `HEELFLIP` $\rightarrow +360^\circ$ (Clockwise)<br>• `null` $\rightarrow 0^\circ$<br>• Multiplied by `flipCount` (e.g., Double Flip = $-720^\circ$) |
| **`z`** (`dThetaZ`) | **Yaw / Spin Axis**<br>*(Rotation around vertical Z-axis)* | `components.boardDirection`<br>`components.boardRotation`<br>`components.pop` | • Direction: `BS` $\rightarrow -$, `FS` $\rightarrow +$<br>• Magnitude: `POP_SHUV_IT` $\rightarrow 180^\circ$, `_360` $\rightarrow 360^\circ$<br>• *Example*: `BS` + `_360` = $-360^\circ$; `FS` + `null` = $+180^\circ$ |
| **`x`** (`dThetaX`) | **Pitch Wrap Axis**<br>*(End-over-end foot wrap)* | Trick Archetype<br>*(Impossibles / Wraps)* | • `Back Foot Impossible` $\rightarrow +360^\circ$<br>• `Front Foot Impossible` $\rightarrow -360^\circ$<br>• Standard flips/shuvits $\rightarrow 0^\circ$ |
| **`r`** (`thetaR`) | **Pop & Stomp Lean Angle**<br>*(Board nose/tail pitch curve)* | `components.stance`<br>`components.pop`<br>Trick Class | • `stance: NORMAL` $\rightarrow$ Uses `d_theta_r_ollie_values` (tail pops down to $\sim 45^\circ$, levels out, landing stomp)<br>• `stance: NOLLIE` $\rightarrow$ Uses `d_theta_r_nollie_values` (inverted pitch curve)<br>• `Impossible` variants $\rightarrow$ Uses `no_bone` tilt profile (`d_theta_r_ollie_no_bone_values`) |
| **`h`** (`thetaH`) | **Height Trajectory**<br>*(Elevation progress)* | Jump Lifecycle | • Standard parabolic arc from $0^\circ \rightarrow 180^\circ$ across all frames (`linspace(0, 180, totalFrames)`) |

---

## 3. Comparative Deep-Dive & Real Examples

### Case 1: Pure Flips
* **Kickflip**:
  * JSON: `flip: "KICKFLIP"`, `boardDirection: null`
  * Frame output: $y = -360^\circ$, $z = 0^\circ$, $x = 0^\circ$
* **Heelflip**:
  * JSON: `flip: "HEELFLIP"`, `boardDirection: null`
  * Frame output: $y = +360^\circ$, $z = 0^\circ$, $x = 0^\circ$

### Case 2: Pure Shuvits
* **BS Pop Shuv-it**:
  * JSON: `pop: "POP_SHUV_IT"`, `boardDirection: "BS"`, `boardRotation: null`
  * Frame output: $y = 0^\circ$, $z = -180^\circ$, $x = 0^\circ$
* **FS 360 Pop Shuv-it**:
  * JSON: `pop: "POP_SHUV_IT"`, `boardDirection: "FS"`, `boardRotation: "_360"`
  * Frame output: $y = 0^\circ$, $z = +360^\circ$, $x = 0^\circ$

### Case 3: Combination Flips
Combination tricks simply sum their component rotations orthogonally:
* **Treflip (360 Flip)**:
  * JSON: `flip: "KICKFLIP"`, `boardDirection: "BS"`, `boardRotation: "_360"`
  * Frame output: $y = -360^\circ$ (Kickflip) + $z = -360^\circ$ (BS 360 Shuv)
* **Hardflip**:
  * JSON: `flip: "KICKFLIP"`, `boardDirection: "FS"`, `boardRotation: null`
  * Frame output: $y = -360^\circ$ (Kickflip) + $z = +180^\circ$ (FS Shuv)
* **Varial Heelflip**:
  * JSON: `flip: "HEELFLIP"`, `boardDirection: "FS"`, `boardRotation: null`
  * Frame output: $y = +360^\circ$ (Heelflip) + $z = +180^\circ$ (FS Shuv)

### Case 4: Special Trajectories (Impossibles)
* **Back Foot Impossible**:
  * JSON: `pop: "POP_SHUV_IT"`, `boardDirection: "BS"`, `boardRotation: "_360"`
  * Frame output: $x = +360^\circ$ (End-over-end wrap around foot), $y = 0^\circ$, $z = 0^\circ$, with $r$ set to `d_theta_r_ollie_no_bone_values` (since foot wrap prevents standard board leveling bone).

---

## 4. Stance Modulation (Normal vs. Nollie)

When a trick is executed in `NOLLIE` stance:
1. **Pitch Curve ($r$)**: Inverts sign and trajectory. Tail pops up instead of nose popping up.
2. **Shuvit Axis ($z$)**: In certain flip-shuv combinations (e.g. Nollie Treflip, Nollie Hardflip), the board yaw direction aligns with Nollie momentum.

---

## 5. Ideal Dynamic Trick Generator Model

Instead of maintaining hundreds of hardcoded frame arrays, the application can use a component-driven generator:

### 5.1 Configuration Interface
```typescript
export interface TrickComponentConfig {
  name: string;
  totalFrames?: number;
  baseAnimationType: 'ollie' | 'nollie' | 'fakie' | 'switch';
  components: {
    stance: 'NORMAL' | 'NOLLIE' | 'FAKIE' | 'SWITCH';
    pop: 'OLLIE' | 'POP_SHUV_IT';
    flip: 'KICKFLIP' | 'HEELFLIP' | null;
    flipCount?: '_1' | '_2' | '_3' | null;
    boardDirection: 'BS' | 'FS' | null;
    boardRotation: '_180' | '_360' | null;
    bodyRotation?: '_180' | '_360' | null;
    bodyDirection?: 'BS' | 'FS' | null;
    manual?: boolean;
  };
}
```

### 5.2 Dynamic Parameter Generator Function
```typescript
export function calculateTrickAngles(config: TrickComponentConfig) {
  const { stance, pop, flip, flipCount, boardDirection, boardRotation } = config.components;

  // 1. Calculate Y (Roll / Flip)
  let y = 0;
  if (flip === 'KICKFLIP') y = -360;
  if (flip === 'HEELFLIP') y = 360;
  if (flipCount === '_2') y *= 2;
  if (flipCount === '_3') y *= 3;

  // 2. Calculate Z (Yaw / Shuvit)
  let z = 0;
  if (pop === 'POP_SHUV_IT' || boardRotation) {
    const magnitude = boardRotation === '_360' ? 360 : 180;
    const direction = boardDirection === 'BS' ? -1 : 1;
    z = magnitude * direction;
  }

  // 3. Calculate X (Pitch Wrap / Impossibles)
  let x = 0;
  const nameLower = config.name.toLowerCase();
  if (nameLower.includes('back foot impossible')) x = 360;
  if (nameLower.includes('front foot impossible')) x = -360;

  // 4. Select Pitch Profile (R)
  const isNollie = stance === 'NOLLIE';
  const isImpossible = x !== 0;

  return {
    targetX: x,
    targetY: y,
    targetZ: z,
    stance: isNollie ? 'nollie' : 'ollie',
    useBone: !isImpossible
  };
}
```

---

## 6. Summary Conclusion

- **`tricksComponentsMapped.json`** acts as the high-level semantic domain definition of skateboard tricks.
- **`animationData.ts`** acts as the low-level 3D physics keyframe renderer.
- Mapping between the two is **deterministic and modular**:
  - `flip` $\rightarrow$ $y$
  - `boardDirection` + `boardRotation` $\rightarrow$ $z$
  - `stance` + `pop` $\rightarrow$ $r$
  - Wrap archetype $\rightarrow$ $x$
  - Pop height $\rightarrow$ $h$
