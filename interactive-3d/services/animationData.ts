import type {
  PredefinedTrick,
  TrickFrameParameters,
  AnimationType,
  TrickComponents,
} from "../types";
import {
  Stance,
  Pop,
  Flip,
  FlipCount,
  BoardDirection,
  BoardRotation,
} from "../types";
import mappedTricksJson from "./tricksComponentsMapped.json";

// Helper: linspace
function linspace(start: number, stop: number, num: number): number[] {
  if (num <= 0) return [];
  if (num === 1) return [start];
  const step = (stop - start) / (num - 1);
  return Array.from({ length: num }, (_, i) => start + i * step);
}

const degreesToRadians = (degrees: number) => degrees * (Math.PI / 180);

// Title case trick names for display (e.g. "bs pop shuv-it" -> "BS Pop Shuvit")
function formatTrickName(name: string): string {
  if (!name) return "";
  const titleMap: Record<string, string> = {
    ollie: "Ollie",
    nollie: "Nollie",
    kickflip: "Kickflip",
    "nollie kickflip": "Nollie Kickflip",
    heelflip: "Heelflip",
    "nollie heelflip": "Nollie Heelflip",
    "bs pop shuv-it": "BS Pop Shuvit",
    "bs 360 pop shuv-it": "BS 360 Pop Shuvit",
    "nollie bs 360 pop shuv-it": "Nollie BS 360 Pop Shuvit",
    "fs 360 pop shuv-it": "FS 360 Pop Shuvit",
    "nollie fs 360 pop shuv-it": "Nollie FS 360 Pop Shuvit",
    impossible: "Back Foot Impossible",
    "nollie impossible": "Nollie Back Foot Impossible",
    "back foot impossible": "Back Foot Impossible",
    "nollie back foot impossible": "Nollie Back Foot Impossible",
    "front foot impossible": "Front Foot Impossible",
    "nollie front foot impossible": "Nollie Front Foot Impossible",
    "360 kickflip": "Treflip (360 Flip)",
    "nollie 360 kickflip": "Nollie Treflip",
    "360 heelflip": "Lazerflip",
    "nollie 360 heelflip": "Nollie Lazerflip",
    hardflip: "Hardflip",
    "nollie hardflip": "Nollie Hardflip",
    "inward heelflip": "Inward Heelflip",
    "nollie inward heelflip": "Nollie Inward Heelflip",
    "varial heelflip": "Varial Heelflip",
    "nollie varial heelflip": "Nollie Varial Heelflip",
    "varial kickflip": "Varial Kickflip",
    "nollie varial kickflip": "Nollie Varial Kickflip",
  };

  const lower = name.toLowerCase().trim();
  if (titleMap[lower]) return titleMap[lower];

  return name
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export class AnimationDataGenerator {
  public tricks: PredefinedTrick[];
  private baseNumFrames: number;

  // Calculated intermediate arrays (degrees)
  private d_theta_h_values: number[];
  private d_theta_r_ollie_values: number[];
  private d_theta_r_ollie_no_bone_values: number[];
  private d_theta_r_nollie_values: number[];
  private d_theta_r_nollie_no_bone_values: number[];
  private list_of_zeros: number[];

  constructor(baseNumFrames: number = 60) {
    this.baseNumFrames = baseNumFrames;
    this.list_of_zeros = Array(this.baseNumFrames).fill(0);

    // Height of trick trajectory (0 -> 180 degrees)
    this.d_theta_h_values = linspace(0, 180, this.baseNumFrames);

    this.d_theta_r_ollie_values = this.calculate_d_theta_r(false, true);
    this.d_theta_r_ollie_no_bone_values = this.calculate_d_theta_r(false, false);
    this.d_theta_r_nollie_values = this.calculate_d_theta_r(true, true);
    this.d_theta_r_nollie_no_bone_values = this.calculate_d_theta_r(true, false);

    this.tricks = this.defineAllTricks();
  }

  private calculate_d_theta_r(isNollie: boolean, useBone: boolean): number[] {
    const pop_lean_max = 32; // Degree pitch angle during pop snap
    const result: number[] = [];

    // Exact phase boundaries (% of total jump time up to peak height at 50%):
    // 0% - 12.5%: Ollie Pop Snap (1/4 of the way to peak height at 50%)
    // 12.5% - 50%: Leveling to Peak (remaining 3/4 of the way to peak height at 50%)
    // 50% - 100%: Catch & Landing Stomp (held flat through descent)
    const snapFrames = Math.floor(this.baseNumFrames * 0.125);  // Ollie pop phase (1/4 of ascent)
    const apexFrames = Math.floor(this.baseNumFrames * 0.375);  // Leveling phase (3/4 of ascent)
    const catchFrames = Math.floor(this.baseNumFrames * 0.20);   // Catch phase
    const stompFrames = this.baseNumFrames - (snapFrames + apexFrames + catchFrames); // Stomp phase

    const dir = isNollie ? -1 : 1;
    const boneAngle = useBone ? -4 : 0;

    // 1. Ollie Pop Phase (0% - 12.5%): Pitch up as tail snaps ground
    for (let i = 0; i < snapFrames; i++) {
      const t = i / (snapFrames - 1 || 1);
      const angle = dir * pop_lean_max * Math.sin((Math.PI / 2) * t);
      result.push(angle);
    }

    // 2. Leveling Phase (12.5% - 50%): Board levels out flat right at peak height
    for (let i = 0; i < apexFrames; i++) {
      const t = i / (apexFrames - 1 || 1);
      const startAngle = dir * pop_lean_max;
      const endAngle = dir * boneAngle;
      const ease = 0.5 * (1 - Math.cos(Math.PI * t));
      const angle = startAngle + (endAngle - startAngle) * ease;
      result.push(angle);
    }

    // 3. Catch Phase (50% - 70%): Returns flat in mid-air
    for (let i = 0; i < catchFrames; i++) {
      const t = i / (catchFrames - 1 || 1);
      const startAngle = dir * boneAngle;
      const ease = t * t * (3 - 2 * t);
      const angle = startAngle * (1 - ease);
      result.push(angle);
    }

    // 4. Stomp & Ride Away (70% - 100%): Flat 0 degrees
    for (let i = 0; i < stompFrames; i++) {
      result.push(0);
    }

    return result;
  }

  public generateRotationSequence(
    targetAngleDeg: number,
    isShuvit: boolean = false
  ): number[] {
    if (targetAngleDeg === 0) return [...this.list_of_zeros];

    // Shuvit rotation starts right at pop (~2% of jump, actively spinning at 12.5% [1/4 of ascent])
    // Flip rotation starts 1/4 of the way to peak height (12.5%) and combines over remaining 3/4 up to 50%
    // Both rotations reach 100% completion right at pop peak height (50%)
    const startRatio = isShuvit ? 0.02 : 0.125;
    const popStartFrame = Math.floor(this.baseNumFrames * startRatio);
    const catchFrame = Math.floor(this.baseNumFrames * 0.50); // Completes at 50% (pop peak height)
    const rotationPart: number[] = [];

    for (let i = 0; i < catchFrame; i++) {
      if (i < popStartFrame) {
        rotationPart.push(0);
      } else {
        const progress = (i - popStartFrame) / (catchFrame - popStartFrame - 1 || 1);
        // Smooth sine ease-in-out curve for silky rotation up to peak height
        const easedProgress = 0.5 * (1 - Math.cos(Math.PI * progress));
        rotationPart.push(targetAngleDeg * easedProgress);
      }
    }

    // Hold completed target rotation solid through landing stomp (50% -> 100%)
    const remainingFrames = this.baseNumFrames - catchFrame;
    const landingPart = Array(remainingFrames).fill(targetAngleDeg);

    return [...rotationPart, ...landingPart];
  }

  /**
   * DYNAMIC PARAMETER GENERATOR FUNCTION
   * Derives frame parameters (dThetaX, dThetaY, dThetaZ, thetaH, thetaR)
   * directly from a semantic TrickComponents definition.
   */
  public generateTrickFromComponents(
    name: string,
    components: TrickComponents,
    customFrames?: TrickFrameParameters[]
  ): PredefinedTrick {
    const formattedName = formatTrickName(name);

    // If custom keyframes are provided in JSON (e.g. pre-calculated keyframe animation)
    if (customFrames && customFrames.length > 0) {
      const isNollie =
        components.stance === Stance.NOLLIE || components.stance === "NOLLIE";
      return {
        name: formattedName,
        totalFrames: this.baseNumFrames,
        baseAnimationType: isNollie ? "nollie" : "ollie",
        frames: this.resampleFrames(customFrames, this.baseNumFrames),
        components,
      };
    }

    const stance = components.stance;
    const isNollie = stance === Stance.NOLLIE || stance === "NOLLIE";
    const baseAnimationType: AnimationType = isNollie ? "nollie" : "ollie";

    // --- 1. Calculate Y Rotation (Roll / Flip Axis) ---
    let yTarget = 0;
    const flip = components.flip;
    if (flip === Flip.KICKFLIP || flip === "KICKFLIP") {
      yTarget = -360;
    } else if (flip === Flip.HEELFLIP || flip === "HEELFLIP") {
      yTarget = 360;
    }

    const flipCount = components.flipCount;
    if (flipCount === FlipCount.DOUBLE || flipCount === "DOUBLE") {
      yTarget *= 2;
    } else if (flipCount === FlipCount.TRIPLE || flipCount === "TRIPLE") {
      yTarget *= 3;
    }

    // --- 2. Calculate Z Rotation (Yaw / Shuvit Axis) ---
    let zTarget = 0;
    const dir = components.boardDirection;
    const rot = components.boardRotation;
    const pop = components.pop;

    if (pop === Pop.POP_SHUV_IT || pop === "POP_SHUV_IT" || dir || rot) {
      let magnitude = 180;
      if (rot === BoardRotation._360 || rot === "_360") magnitude = 360;
      else if (rot === BoardRotation._540 || rot === "_540") magnitude = 540;
      else if (rot === BoardRotation._180 || rot === "_180") magnitude = 180;

      let directionMultiplier = dir === BoardDirection.FS || dir === "FS" ? 1 : -1;

      // Nollie stance shuvit direction adjustments for composite flips
      const isHardflipOrVarialHeel =
        (flip === Flip.KICKFLIP || flip === "KICKFLIP") &&
        (dir === BoardDirection.FS || dir === "FS");
      const isInwardHeelOrVarialKick =
        (flip === Flip.HEELFLIP || flip === "HEELFLIP") &&
        (dir === BoardDirection.BS || dir === "BS");

      if (isNollie && (isHardflipOrVarialHeel || isInwardHeelOrVarialKick)) {
        // Reverse direction multiplier for Nollie Hardflip / Inward Heelflip to match skateboard physics
        directionMultiplier *= -1;
      }

      // Special handling for Nollie Treflip / Lazerflip Z orientation
      if (isNollie && rot === "_360") {
        if (flip === Flip.KICKFLIP || flip === "KICKFLIP") directionMultiplier = 1;
        if (flip === Flip.HEELFLIP || flip === "HEELFLIP") directionMultiplier = -1;
      }

      zTarget = magnitude * directionMultiplier;
    }

    // --- 3. Calculate X Rotation (Longitudinal Wrap / Impossible Axis) ---
    let xTarget = 0;
    const lowerName = formattedName.toLowerCase();
    if (lowerName.includes("back foot impossible") || (lowerName.includes("impossible") && !lowerName.includes("front foot"))) {
      xTarget = 360;
    } else if (lowerName.includes("front foot impossible")) {
      xTarget = -360;
    }

    // --- 4. Select Pitch Lean Curve (r) & Elevation (h) ---
    const isImpossible = xTarget !== 0;
    let rValues: number[];
    if (isNollie) {
      rValues = isImpossible ? this.d_theta_r_nollie_no_bone_values : this.d_theta_r_nollie_values;
    } else {
      rValues = isImpossible ? this.d_theta_r_ollie_no_bone_values : this.d_theta_r_ollie_values;
    }

    const xValues = xTarget !== 0 ? this.generateRotationSequence(xTarget, false) : this.list_of_zeros;
    const yValues = yTarget !== 0 ? this.generateRotationSequence(yTarget, false) : this.list_of_zeros;
    const zValues = zTarget !== 0 ? this.generateRotationSequence(zTarget, true)  : this.list_of_zeros;

    const frames: TrickFrameParameters[] = Array.from({ length: this.baseNumFrames }, (_, i) => ({
      dThetaX: xValues[i],
      dThetaY: yValues[i],
      dThetaZ: zValues[i],
      thetaH: this.d_theta_h_values[i],
      thetaR: rValues[i],
    }));

    return {
      name: formattedName,
      totalFrames: this.baseNumFrames,
      baseAnimationType,
      frames,
      components,
    };
  }

  private resampleFrames(
    originalFrames: TrickFrameParameters[],
    targetLength: number
  ): TrickFrameParameters[] {
    if (originalFrames.length === targetLength) return originalFrames;
    const resampled: TrickFrameParameters[] = [];
    const sourceLen = originalFrames.length;
    for (let i = 0; i < targetLength; i++) {
      const progress = i / (targetLength - 1);
      const srcIndex = progress * (sourceLen - 1);
      const indexLow = Math.floor(srcIndex);
      const indexHigh = Math.min(Math.ceil(srcIndex), sourceLen - 1);
      const t = srcIndex - indexLow;

      const fLow = originalFrames[indexLow];
      const fHigh = originalFrames[indexHigh];

      resampled.push({
        dThetaX: fLow.dThetaX + (fHigh.dThetaX - fLow.dThetaX) * t,
        dThetaY: fLow.dThetaY + (fHigh.dThetaY - fLow.dThetaY) * t,
        dThetaZ: fLow.dThetaZ + (fHigh.dThetaZ - fLow.dThetaZ) * t,
        thetaH: fLow.thetaH + (fHigh.thetaH - fLow.thetaH) * t,
        thetaR: fLow.thetaR + (fHigh.thetaR - fLow.thetaR) * t,
      });
    }
    return resampled;
  }

  /**
   * Initializes predefined tricks by generating keyframes dynamically from
   * component definitions referenced in tricksComponentsMapped.json.
   */
  private defineAllTricks(): PredefinedTrick[] {
    const trickMap = new Map<string, PredefinedTrick>();

    // Process all tricks from tricksComponentsMapped.json reference data
    for (const jsonEntry of mappedTricksJson as any[]) {
      if (!jsonEntry.name) continue;
      const formattedName = formatTrickName(jsonEntry.name);

      // Skip duplicates if already processed
      if (trickMap.has(formattedName)) continue;

      const components: TrickComponents = jsonEntry.components || {
        stance: jsonEntry.baseAnimationType === "nollie" ? Stance.NOLLIE : Stance.NORMAL,
        pop: Pop.OLLIE,
        flip: null,
        flipCount: null,
        boardDirection: null,
        boardRotation: null,
        bodyRotation: null,
        bodyDirection: null,
        isManual: false,
        genName: jsonEntry.name,
      };

      const predefinedTrick = this.generateTrickFromComponents(formattedName, components);

      trickMap.set(formattedName, predefinedTrick);
    }

    // Ensure all standard fallback trick definitions exist if not present in JSON
    const standardTricksFallback: { name: string; components: TrickComponents }[] = [
      { name: "Ollie", components: { stance: Stance.NORMAL, pop: Pop.OLLIE } },
      { name: "Nollie", components: { stance: Stance.NOLLIE, pop: Pop.OLLIE } },
      { name: "Kickflip", components: { stance: Stance.NORMAL, pop: Pop.OLLIE, flip: Flip.KICKFLIP } },
      { name: "Nollie Kickflip", components: { stance: Stance.NOLLIE, pop: Pop.OLLIE, flip: Flip.KICKFLIP } },
      { name: "Heelflip", components: { stance: Stance.NORMAL, pop: Pop.OLLIE, flip: Flip.HEELFLIP } },
      { name: "Nollie Heelflip", components: { stance: Stance.NOLLIE, pop: Pop.OLLIE, flip: Flip.HEELFLIP } },
      { name: "BS Pop Shuvit", components: { stance: Stance.NORMAL, pop: Pop.POP_SHUV_IT, boardDirection: BoardDirection.BS } },
      { name: "BS 360 Pop Shuvit", components: { stance: Stance.NORMAL, pop: Pop.POP_SHUV_IT, boardDirection: BoardDirection.BS, boardRotation: BoardRotation._360 } },
      { name: "Nollie BS 360 Pop Shuvit", components: { stance: Stance.NOLLIE, pop: Pop.POP_SHUV_IT, boardDirection: BoardDirection.BS, boardRotation: BoardRotation._360 } },
      { name: "FS 360 Pop Shuvit", components: { stance: Stance.NORMAL, pop: Pop.POP_SHUV_IT, boardDirection: BoardDirection.FS, boardRotation: BoardRotation._360 } },
      { name: "Nollie FS 360 Pop Shuvit", components: { stance: Stance.NOLLIE, pop: Pop.POP_SHUV_IT, boardDirection: BoardDirection.FS, boardRotation: BoardRotation._360 } },
      { name: "Back Foot Impossible", components: { stance: Stance.NORMAL, pop: Pop.POP_SHUV_IT, boardDirection: BoardDirection.BS, boardRotation: BoardRotation._360 } },
      { name: "Nollie Back Foot Impossible", components: { stance: Stance.NOLLIE, pop: Pop.POP_SHUV_IT, boardDirection: BoardDirection.BS, boardRotation: BoardRotation._360 } },
      { name: "Front Foot Impossible", components: { stance: Stance.NORMAL, pop: Pop.POP_SHUV_IT, boardDirection: BoardDirection.FS, boardRotation: BoardRotation._360 } },
      { name: "Nollie Front Foot Impossible", components: { stance: Stance.NOLLIE, pop: Pop.POP_SHUV_IT, boardDirection: BoardDirection.FS, boardRotation: BoardRotation._360 } },
      { name: "Treflip (360 Flip)", components: { stance: Stance.NORMAL, pop: Pop.POP_SHUV_IT, flip: Flip.KICKFLIP, boardDirection: BoardDirection.BS, boardRotation: BoardRotation._360 } },
      { name: "Nollie Treflip", components: { stance: Stance.NOLLIE, pop: Pop.POP_SHUV_IT, flip: Flip.KICKFLIP, boardDirection: BoardDirection.BS, boardRotation: BoardRotation._360 } },
      { name: "Lazerflip", components: { stance: Stance.NORMAL, pop: Pop.POP_SHUV_IT, flip: Flip.HEELFLIP, boardDirection: BoardDirection.FS, boardRotation: BoardRotation._360 } },
      { name: "Nollie Lazerflip", components: { stance: Stance.NOLLIE, pop: Pop.POP_SHUV_IT, flip: Flip.HEELFLIP, boardDirection: BoardDirection.FS, boardRotation: BoardRotation._360 } },
      { name: "Hardflip", components: { stance: Stance.NORMAL, pop: Pop.POP_SHUV_IT, flip: Flip.KICKFLIP, boardDirection: BoardDirection.FS } },
      { name: "Nollie Hardflip", components: { stance: Stance.NOLLIE, pop: Pop.POP_SHUV_IT, flip: Flip.KICKFLIP, boardDirection: BoardDirection.FS } },
      { name: "Inward Heelflip", components: { stance: Stance.NORMAL, pop: Pop.POP_SHUV_IT, flip: Flip.HEELFLIP, boardDirection: BoardDirection.BS } },
      { name: "Nollie Inward Heelflip", components: { stance: Stance.NOLLIE, pop: Pop.POP_SHUV_IT, flip: Flip.HEELFLIP, boardDirection: BoardDirection.BS } },
      { name: "Varial Heelflip", components: { stance: Stance.NORMAL, pop: Pop.POP_SHUV_IT, flip: Flip.HEELFLIP, boardDirection: BoardDirection.FS } },
      { name: "Nollie Varial Heelflip", components: { stance: Stance.NOLLIE, pop: Pop.POP_SHUV_IT, flip: Flip.HEELFLIP, boardDirection: BoardDirection.FS } },
      { name: "Varial Kickflip", components: { stance: Stance.NORMAL, pop: Pop.POP_SHUV_IT, flip: Flip.KICKFLIP, boardDirection: BoardDirection.BS } },
      { name: "Nollie Varial Kickflip", components: { stance: Stance.NOLLIE, pop: Pop.POP_SHUV_IT, flip: Flip.KICKFLIP, boardDirection: BoardDirection.BS } },
    ];

    for (const fallback of standardTricksFallback) {
      if (!trickMap.has(fallback.name)) {
        trickMap.set(fallback.name, this.generateTrickFromComponents(fallback.name, fallback.components));
      }
    }

    return Array.from(trickMap.values());
  }
}

