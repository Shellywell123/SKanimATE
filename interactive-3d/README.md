# SKanimATE — Interactive 3D Skateboard Viewer & Component-Driven Generator

A real-time, interactive 3D web application for generating, simulating, and visualizing flatground skateboard trick physics and rotational kinematics.

---

## 📌 Project Overview & Evolution

This project is a modern web-based evolution of **[SKanimATE Python]../python)**, an offline Python 3 simulation that rendered flatground skateboard tricks as animated GIFs using Cartesian rotational transformations in Matplotlib.

While the original Python project generated pre-rendered GIFs, **SKanimATE Interactive 3D** brings the physics to life in real-time within the browser using React, HTML5 Canvas 3D projection, and TypeScript.

---

## 🚀 Key Accomplishments & Innovations

### 1. Component-Driven Animation Engine (`Skategen` Architecture)
We transitioned from hardcoded 60-frame keyframe arrays to a **dynamic mathematical generator** (`generateTrickFromComponents`). The engine derives 3D rotation parameters at runtime from high-level semantic components:

- **Roll / Flip ($d\theta_y$)**: Dynamically generated from `Flip` (`KICKFLIP` vs `HEELFLIP`) and `FlipCount` (`DOUBLE`, `TRIPLE`).
- **Yaw / Shuvit ($d\theta_z$)**: Derived from `BoardDirection` (`FS` vs `BS`), `BoardRotation` (`_180`, `_360`, `_540`), and stance orientation rules.
- **Pitch Wrap ($d\theta_x$)**: Derived for longitudinal foot-wrap archetypes (e.g. Back Foot and Front Foot Impossibles).
- **Pitch Lean Curve ($\theta_r$)**: Sinusoidal pop and stomp lean profiles mapped according to `Stance` (`NORMAL`, `NOLLIE`, `SWITCH`, `FAKIE`).
- **Height Trajectory ($\theta_h$)**: Smooth elevation phase across trick lifecycle ($0^\circ \rightarrow 180^\circ$).

### 2. Interactive Trick Component Builder (Skategen UI)
Users can toggle between pre-configured preset tricks and a live **Trick Component Builder** form. The builder allows real-time customization of:
- **Stance**: `NORMAL`, `NOLLIE`, `SWITCH`, `FAKIE`
- **Pop**: `OLLIE`, `POP_SHUV_IT`
- **Flip Type & Count**: `KICKFLIP`, `HEELFLIP` + `DOUBLE`, `TRIPLE`
- **Board Direction & Rotation**: `FS`, `BS` + `180°`, `360°`, `540°`
- **Body Direction & Rotation**: `FS`, `BS` + `180°`, `360°`

Clicking **Build & Generate Trick** calculates the entire sequence of 3D frame parameters on the fly and immediately plays the resulting animation.

### 3. Full 3D Perspective Canvas & Controls
- **3D Camera View Sliders**: Adjust View X, View Y, View Z rotation, Zoom (1x to 30x), and Vertical position.
- **Playback Controls**: Play, pause, stop, frame scrubbing slider, speed control (1 to 120 FPS), and looping toggle.
- **Manual Control Mode**: Individual sliders for model angles ($d\theta_x, d\theta_y, d\theta_z$), height phase, pitch tilt, and cruise motion ($n$).

---

## 🛠️ Project Structure

```
interactive-3d/
├── components/
│   ├── SkateboardCanvas.tsx     # 3D projection & canvas renderer for board, trucks, wheels & bolts
│   └── TrickBuilderForm.tsx     # Skategen component selector form UI
├── services/
│   ├── animationData.ts         # AnimationDataGenerator & dynamic component parameter generator
│   ├── skateboardGeometry.ts   # 3D procedural grid math for deck, trucks, wheels, and bolts
│   └── tricksComponentsMapped.json # Reference semantic trick component definitions
├── types.ts                     # TypeScript definitions & Skategen enums (Stance, Pop, Flip, etc.)
├── App.tsx                      # Main application UI, sidebar controls & animation loop
└── README.md
```

---

## 💻 Getting Started

### Prerequisites
- **Node.js** (v16+ recommended)
- **npm**

### Installation & Run

1. Clone the repository and navigate to `interactive-3d`:
   ```bash
   cd interactive-3d
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the local Vite development server:
   ```bash
   npm run dev
   ```

4. Open your browser at `http://localhost:5173/` (or the port specified in terminal).

---

## 🧪 Tech Stack

- **Framework**: React 18
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Build Tool**: Vite
- **Math & Physics**: Custom 3D Cartesian matrix projection & sinusoidal interpolation engine