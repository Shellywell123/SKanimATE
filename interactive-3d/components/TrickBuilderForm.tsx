import React, { useState } from 'react';
import type { TrickComponents } from '../types';
import {
  Stance,
  Pop,
  Flip,
  FlipCount,
  BodyDirection,
  BodyRotation,
  BoardDirection,
  BoardRotation,
} from '../types';

interface TrickBuilderFormProps {
  onBuildTrick: (components: TrickComponents) => void;
  initialComponents?: TrickComponents;
}

export const TrickBuilderForm: React.FC<TrickBuilderFormProps> = ({
  onBuildTrick,
  initialComponents,
}) => {
  const [components, setComponents] = useState<TrickComponents>(
    initialComponents || {
      stance: Stance.NORMAL,
      pop: Pop.OLLIE,
      flip: undefined,
      flipCount: undefined,
      bodyRotation: undefined,
      bodyDirection: undefined,
      boardRotation: undefined,
      boardDirection: undefined,
    }
  );

  const handleChange = (field: keyof TrickComponents, value: any) => {
    setComponents((prev) => {
      const updated = {
        ...prev,
        [field]: value === "" || value === "undefined" ? undefined : value,
      };

      // Reset flipCount if flip is unselected
      if (field === "flip" && (!value || value === "undefined")) {
        updated.flipCount = undefined;
      }

      return updated;
    });
  };

  const handleBuild = (e: React.FormEvent) => {
    e.preventDefault();
    onBuildTrick(components);
  };

  return (
    <form onSubmit={handleBuild} className="bg-gray-900/90 p-4 rounded-xl border border-teal-500/40 space-y-3 text-xs shadow-xl">
      <div className="flex items-center justify-between border-b border-gray-700 pb-2">
        <span className="font-semibold text-teal-300 text-sm tracking-wide flex items-center gap-1.5">
          <svg className="w-4 h-4 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
          </svg>
          Component Builder
        </span>
        <span className="text-[10px] text-teal-400/80 bg-teal-950/60 border border-teal-800/60 px-2 py-0.5 rounded font-mono">Skategen UI</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {/* Stance */}
        <div>
          <label htmlFor="builder-stance" className="block font-medium text-gray-300 mb-1">Stance</label>
          <select
            id="builder-stance"
            value={components.stance || Stance.NORMAL}
            onChange={(e) => handleChange("stance", e.target.value)}
            className="w-full p-1.5 bg-gray-800 border border-gray-600 rounded text-white focus:ring-teal-500 focus:border-teal-500"
          >
            <option value={Stance.NORMAL}>NORMAL</option>
            <option value={Stance.NOLLIE}>NOLLIE</option>
            <option value={Stance.SWITCH}>SWITCH</option>
            <option value={Stance.FAKIE}>FAKIE</option>
          </select>
        </div>

        {/* Pop */}
        <div>
          <label htmlFor="builder-pop" className="block font-medium text-gray-300 mb-1">Pop</label>
          <select
            id="builder-pop"
            value={components.pop || Pop.OLLIE}
            onChange={(e) => handleChange("pop", e.target.value)}
            className="w-full p-1.5 bg-gray-800 border border-gray-600 rounded text-white focus:ring-teal-500 focus:border-teal-500"
          >
            <option value={Pop.OLLIE}>Ollie</option>
            <option value={Pop.POP_SHUV_IT}>Pop Shuv</option>
          </select>
        </div>

        {/* Flip */}
        <div>
          <label htmlFor="builder-flip" className="block font-medium text-gray-300 mb-1">Flip</label>
          <select
            id="builder-flip"
            value={components.flip || ""}
            onChange={(e) => handleChange("flip", e.target.value)}
            className="w-full p-1.5 bg-gray-800 border border-gray-600 rounded text-white focus:ring-teal-500 focus:border-teal-500"
          >
            <option value="">None</option>
            <option value={Flip.KICKFLIP}>Kickflip</option>
            <option value={Flip.HEELFLIP}>Heelflip</option>
          </select>
        </div>

        {/* Flip Count */}
        <div>
          <label htmlFor="builder-flip-count" className="block font-medium text-gray-300 mb-1">Flip Count</label>
          <select
            id="builder-flip-count"
            value={components.flipCount || ""}
            disabled={!components.flip}
            onChange={(e) => handleChange("flipCount", e.target.value)}
            className={`w-full p-1.5 bg-gray-800 border border-gray-600 rounded text-white focus:ring-teal-500 focus:border-teal-500 ${!components.flip ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <option value="">None (Single)</option>
            <option value={FlipCount.DOUBLE}>Double</option>
            <option value={FlipCount.TRIPLE}>Triple</option>
          </select>
        </div>

        {/* Board Direction */}
        <div>
          <label htmlFor="builder-board-direction" className="block font-medium text-gray-300 mb-1">Board Direction</label>
          <select
            id="builder-board-direction"
            value={components.boardDirection || ""}
            onChange={(e) => handleChange("boardDirection", e.target.value)}
            className="w-full p-1.5 bg-gray-800 border border-gray-600 rounded text-white focus:ring-teal-500 focus:border-teal-500"
          >
            <option value="">None</option>
            <option value={BoardDirection.FS}>Frontside (FS)</option>
            <option value={BoardDirection.BS}>Backside (BS)</option>
          </select>
        </div>

        {/* Board Rotation */}
        <div>
          <label htmlFor="builder-board-rotation" className="block font-medium text-gray-300 mb-1">Board Rotation</label>
          <select
            id="builder-board-rotation"
            value={components.boardRotation || ""}
            onChange={(e) => handleChange("boardRotation", e.target.value)}
            className="w-full p-1.5 bg-gray-800 border border-gray-600 rounded text-white focus:ring-teal-500 focus:border-teal-500"
          >
            <option value="">Default (180°)</option>
            <option value={BoardRotation._360}>360°</option>
            <option value={BoardRotation._540}>540°</option>
          </select>
        </div>

        {/* Body Direction */}
        <div>
          <label htmlFor="builder-body-direction" className="block font-medium text-gray-300 mb-1">Body Direction</label>
          <select
            id="builder-body-direction"
            value={components.bodyDirection || ""}
            onChange={(e) => handleChange("bodyDirection", e.target.value)}
            className="w-full p-1.5 bg-gray-800 border border-gray-600 rounded text-white focus:ring-teal-500 focus:border-teal-500"
          >
            <option value="">None</option>
            <option value={BodyDirection.FS}>Frontside (FS)</option>
            <option value={BodyDirection.BS}>Backside (BS)</option>
          </select>
        </div>

        {/* Body Rotation */}
        <div>
          <label htmlFor="builder-body-rotation" className="block font-medium text-gray-300 mb-1">Body Rotation</label>
          <select
            id="builder-body-rotation"
            value={components.bodyRotation || ""}
            onChange={(e) => handleChange("bodyRotation", e.target.value)}
            className="w-full p-1.5 bg-gray-800 border border-gray-600 rounded text-white focus:ring-teal-500 focus:border-teal-500"
          >
            <option value="">None</option>
            <option value={BodyRotation._180}>180°</option>
            <option value={BodyRotation._360}>360°</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        className="w-full mt-2 py-2 px-3 bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white font-semibold rounded-lg shadow-md transition transform active:scale-98 flex items-center justify-center space-x-2"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
        <span>Build & Generate Trick</span>
      </button>
    </form>
  );
};
