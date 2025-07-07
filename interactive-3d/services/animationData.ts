import type {
  PredefinedTrick,
  TrickFrameParameters,
  AnimationType,
} from "../types";

// Helper: linspace
function linspace(start: number, stop: number, num: number): number[] {
  if (num <= 0) return [];
  if (num === 1) return [start];
  const step = (stop - start) / (num - 1);
  return Array.from({ length: num }, (_, i) => start + i * step);
}

const degreesToRadians = (degrees: number) => degrees * (Math.PI / 180);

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

    // Height of trick
    this.d_theta_h_values = linspace(0, 180, this.baseNumFrames);

    this.d_theta_r_ollie_values = this.calculate_d_theta_r(false, true);
    this.d_theta_r_ollie_no_bone_values = this.calculate_d_theta_r(false, false);
    this.d_theta_r_nollie_values = this.calculate_d_theta_r(true, true);
    this.d_theta_r_nollie_no_bone_values = this.calculate_d_theta_r(true, false);

    this.tricks = this.defineAllTricks();
  }

  private calculate_d_theta_r(
      isNollie: boolean,
      useBone: boolean,
    ): number[] {

       // Lean angle calculations
    const pop_lean_max = 45;
    const bone_angle_deg = 0; // it's zero becuase bones are glitchy
    // Python's bone_angle_per was (self.bone_angle/self.pop_lean_max)*90
    // This seems to scale bone_angle relative to 90 degrees if pop_lean_max is different.
    // Let's use a direct interpretation or stick to the 20deg bone_angle.
    // The Python code `bone_angle_per = (self.bone_angle/self.pop_lean_max)*90` is a bit obscure.
    // If bone_angle is 20 and pop_lean_max is 60, then (20/60)*90 = 30.
    // This `bone_angle_per` is then used in `np.sin(np.pi + self.bone_angle_rad)` where `bone_angle_rad` is `tf.degrees_to_radians(self.bone_angle_per)`.
    // It seems to be an offset to the PI phase.
    // Let's simplify and assume bone_angle_deg is the actual max angle for the "bone" part.
    // The original python calculated `bone_angle_per` which was then converted to `bone_angle_rad` and added to `np.pi`.
    // Example: pop_lean_max = 60, bone_angle = 20. bone_angle_per = (20/60)*90 = 30 degrees.
    // This 30 degrees is used as an angular offset in the linspace for the pop phase.

    const peak_frame = Math.floor(0.5 * this.baseNumFrames);
    const stomp_duration = this.baseNumFrames - peak_frame;

      const result: number[] = [];
      const current_bone_angle_deg = useBone ? bone_angle_deg : 0;
      // This is tricky: Python uses `pop_lean_max * np.sin(phase)` where phase goes up to `np.pi + bone_angle_rad` or `np.pi - bone_angle_rad`.
      // The `bone_angle_rad` itself was `(bone_angle_deg / pop_lean_max) * 90_deg_in_rad`.
      // This means the effective "extra travel" in the sine wave phase is scaled.

      // Let's try to match the shape:
      // Phase 1: Pop to peak (potential bone)
      // Ollie: 0 to pop_lean_max (at midpoint of this phase), then down to current_bone_angle_deg (at peak_frame)
      // Nollie: 0 to -pop_lean_max, then up to -current_bone_angle_deg

      const pop_phase_angles = linspace(0, Math.PI, peak_frame); // Basic phase for pop

      for (let i = 0; i < peak_frame; i++) {
        // Simplified: ramp up to pop_lean_max, then down to bone_angle at peak.
        // This is a complex curve in Python. For now, a simpler version:
        // Ollie: starts at 0, peaks at pop_lean_max, ends at bone_angle_deg by peak_frame.
        // Nollie: starts at 0, dips to -pop_lean_max, ends at -bone_angle_deg by peak_frame.
        // The Python version `self.pop_lean_max*np.sin(self.board_angle1[i])` makes it sinusoidal.
        // where board_angle1 goes from 0 to pi + scaled_bone_rad

        // Python's `board_angle1` for ollie with bone: `linspace(0, np.pi + degreesToRadians((bone_angle_deg/pop_lean_max)*90), peak_frame)`
        const bone_scale_factor_rad = useBone
          ? degreesToRadians((bone_angle_deg / pop_lean_max) * 90)
          : 0;
        const current_board_angle1_phase = linspace(
          0,
          Math.PI + (isNollie ? -bone_scale_factor_rad : bone_scale_factor_rad),
          peak_frame
        );

        result.push(
          isNollie
            ? -1 * pop_lean_max * Math.sin(current_board_angle1_phase[i])
            : pop_lean_max * Math.sin(current_board_angle1_phase[i])
        );
      }

      // Phase 2: Stomp / Landing
      const stomp_phase_angles = linspace(0, Math.PI / 2, stomp_duration); // 0 to 90 degrees
      for (let i = 0; i < stomp_duration; i++) {
        // Ollie: from bone_angle_deg to 0. `cos` goes from 1 to 0.
        // Nollie: from -bone_angle_deg to 0.
        const val =
          (isNollie ? current_bone_angle_deg : current_bone_angle_deg) *
          Math.cos(stomp_phase_angles[i]);
        result.push(useBone ? val : 0); // If no bone, it's flat during stomp in python.
      }

      // Nollie values are typically inverted for pitch.
      return isNollie ? result.map((v) => -v) : result;
    };

  private generateRotationSequence(
    targetAngleDeg: number,
    isFlipTrick: boolean = true // Most rotations are for flips with catch logic
  ): number[] {
    if (targetAngleDeg === 0 && !isFlipTrick) return [...this.list_of_zeros]; // Optimization for no rotation

    const frame_of_catch = Math.floor((this.baseNumFrames * Math.PI) / 10);
    const rotationPart = linspace(0, targetAngleDeg, frame_of_catch);

    const remainingFrames = this.baseNumFrames - frame_of_catch;
    // Python's `catch_and_land` was `[0]*N`. This means rotation snaps back to 0.
    const landingPart = Array(remainingFrames).fill(0);

    return [...rotationPart, ...landingPart];
  }

  private defineAllTricks(): PredefinedTrick[] {
    const allTrickData: {
      name: string;
      x: number[];
      y: number[];
      z: number[];
      h: number[];
      r: number[];
      type: AnimationType;
    }[] = [
      {
        name: "Ollie",
        x: this.list_of_zeros,
        y: this.list_of_zeros,
        z: this.list_of_zeros,
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_values,
        type: "ollie",
      },
      {
        name: "Nollie",
        x: this.list_of_zeros,
        y: this.list_of_zeros,
        z: this.list_of_zeros,
        h: this.d_theta_h_values,
        r: this.d_theta_r_nollie_values,
        type: "nollie",
      },

      {
        name: "Kickflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(-360),
        z: this.list_of_zeros,
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_values,
        type: "ollie",
      },
      {
        name: "Nollie Kickflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(-360),
        z: this.list_of_zeros,
        h: this.d_theta_h_values,
        r: this.d_theta_r_nollie_values,
        type: "nollie",
      },
      {
        name: "Heelflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(360),
        z: this.list_of_zeros,
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_values,
        type: "ollie",
      },
      {
        name: "Nollie Heelflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(360),
        z: this.list_of_zeros,
        h: this.d_theta_h_values,
        r: this.d_theta_r_nollie_values,
        type: "nollie",
      },

      {
        name: "BS Pop Shuvit",
        x: this.list_of_zeros,
        y: this.list_of_zeros,
        z: this.generateRotationSequence(-180),
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_values,
        type: "ollie",
      },
      {
        name: "BS 360 Pop Shuvit",
        x: this.list_of_zeros,
        y: this.list_of_zeros,
        z: this.generateRotationSequence(-360),
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_values,
        type: "ollie",
      },
      {
        name: "Nollie BS 360 Pop Shuvit",
        x: this.list_of_zeros,
        y: this.list_of_zeros,
        z: this.generateRotationSequence(-360),
        h: this.d_theta_h_values,
        r: this.d_theta_r_nollie_values,
        type: "nollie",
      }, // Nollie BS Shuv rotates same as FS Shuv for board
      {
        name: "FS 360 Pop Shuvit",
        x: this.list_of_zeros,
        y: this.list_of_zeros,
        z: this.generateRotationSequence(360),
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_values,
        type: "ollie",
      },
      {
        name: "Nollie FS 360 Pop Shuvit",
        x: this.list_of_zeros,
        y: this.list_of_zeros,
        z: this.generateRotationSequence(360),
        h: this.d_theta_h_values,
        r: this.d_theta_r_nollie_values,
        type: "nollie",
      },

      {
        name: "Back Foot Impossible",
        x: this.generateRotationSequence(360),
        y: this.list_of_zeros,
        z: this.list_of_zeros,
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_no_bone_values,
        type: "ollie",
      },
      {
        name: "Nollie Back Foot Impossible",
        x: this.generateRotationSequence(360),
        y: this.list_of_zeros,
        z: this.list_of_zeros,
        h: this.d_theta_h_values,
        r: this.d_theta_r_nollie_no_bone_values,
        type: "nollie",
      },
      {
        name: "Front Foot Impossible",
        x: this.generateRotationSequence(-360),
        y: this.list_of_zeros,
        z: this.list_of_zeros,
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_no_bone_values,
        type: "ollie",
      },
      {
        name: "Nollie Front Foot Impossible",
        x: this.generateRotationSequence(-360),
        y: this.list_of_zeros,
        z: this.list_of_zeros,
        h: this.d_theta_h_values,
        r: this.d_theta_r_nollie_no_bone_values,
        type: "nollie",
      },

      {
        name: "Treflip (360 Flip)",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(-360),
        z: this.generateRotationSequence(-360),
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_values,
        type: "ollie",
      },
      {
        name: "Nollie Treflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(-360),
        z: this.generateRotationSequence(360),
        h: this.d_theta_h_values,
        r: this.d_theta_r_nollie_values,
        type: "nollie",
      },
      {
        name: "Lazerflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(360),
        z: this.generateRotationSequence(360),
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_values,
        type: "ollie",
      },
      {
        name: "Nollie Lazerflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(-360),
        z: this.generateRotationSequence(-360),
        h: this.d_theta_h_values,
        r: this.d_theta_r_nollie_values,
        type: "nollie",
      },

      {
        name: "Hardflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(-360),
        z: this.generateRotationSequence(180),
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_values,
        type: "ollie",
      },
      {
        name: "Nollie Hardflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(-360),
        z: this.generateRotationSequence(-180),
        h: this.d_theta_h_values,
        r: this.d_theta_r_nollie_values,
        type: "nollie",
      },
      {
        name: "Inward Heelflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(360),
        z: this.generateRotationSequence(-180),
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_values,
        type: "ollie",
      },
      {
        name: "Nollie Inward Heelflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(360),
        z: this.generateRotationSequence(180),
        h: this.d_theta_h_values,
        r: this.d_theta_r_nollie_values,
        type: "nollie",
      },

      {
        name: "Varial Heelflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(360),
        z: this.generateRotationSequence(180),
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_values,
        type: "ollie",
      },
      {
        name: "Nollie Varial Heelflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(360),
        z: this.generateRotationSequence(-180),
        h: this.d_theta_h_values,
        r: this.d_theta_r_nollie_values,
        type: "nollie",
      },
      {
        name: "Varial Kickflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(-360),
        z: this.generateRotationSequence(-180),
        h: this.d_theta_h_values,
        r: this.d_theta_r_ollie_values,
        type: "ollie",
      },
      {
        name: "Nollie Varial Kickflip",
        x: this.list_of_zeros,
        y: this.generateRotationSequence(-360),
        z: this.generateRotationSequence(180),
        h: this.d_theta_h_values,
        r: this.d_theta_r_nollie_values,
        type: "nollie",
      },
    ];

    return allTrickData.map((data) => ({
      name: data.name,
      totalFrames: this.baseNumFrames,
      baseAnimationType: data.type,
      frames: Array.from({ length: this.baseNumFrames }, (_, i) => ({
        dThetaX: data.x[i],
        dThetaY: data.y[i],
        dThetaZ: data.z[i],
        thetaH: data.h[i],
        thetaR: data.r[i],
      })),
    }));
  }
}
