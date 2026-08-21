import React from 'react';
import { TrickBuilderForm } from './TrickBuilderForm';
import type { AnimationType, TrickComponents, PredefinedTrick } from '../types';

interface ControlsPanelProps {
  // View Controls
  viewRotationX: number;
  setViewRotationX: (val: number) => void;
  viewRotationY: number;
  setViewRotationY: (val: number) => void;
  viewRotationZ: number;
  setViewRotationZ: (val: number) => void;
  zoom: number;
  setZoom: (val: number) => void;
  translationZ: number;
  setTranslationZ: (val: number) => void;

  // Animation Controls
  selectionMode: 'preset' | 'builder';
  setSelectionMode: (mode: 'preset' | 'builder') => void;
  selectedTrickName: string;
  setSelectedTrickName: (name: string) => void;
  customTrickData: PredefinedTrick | null;
  tricks: PredefinedTrick[];
  selectedTrickData: PredefinedTrick | null;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  onStop: () => void;
  loopAnimation: boolean;
  setLoopAnimation: (loop: boolean) => void;
  autoCenterBoard: boolean;
  setAutoCenterBoard: (center: boolean) => void;
  animationSpeed: number;
  setAnimationSpeed: (speed: number) => void;
  currentFrame: number;
  setCurrentFrame: (frame: number) => void;
  handleBuildCustomTrick: (components: TrickComponents) => void;

  // Model Parameters Controls
  isManualControl: boolean;
  currentAnimationType: AnimationType;
  setCurrentAnimationType: (type: AnimationType) => void;
  currentDThetaX: number;
  setCurrentDThetaX: (val: number) => void;
  currentDThetaY: number;
  setCurrentDThetaY: (val: number) => void;
  currentDThetaZ: number;
  setCurrentDThetaZ: (val: number) => void;
  currentThetaH: number;
  setCurrentThetaH: (val: number) => void;
  currentThetaR: number;
  setCurrentThetaR: (val: number) => void;
  nVal: number;
  setNVal: (val: number) => void;
  handleReset: () => void;
}

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  viewRotationX,
  setViewRotationX,
  viewRotationY,
  setViewRotationY,
  viewRotationZ,
  setViewRotationZ,
  zoom,
  setZoom,
  translationZ,
  setTranslationZ,

  selectionMode,
  setSelectionMode,
  selectedTrickName,
  setSelectedTrickName,
  customTrickData,
  tricks,
  selectedTrickData,
  isPlaying,
  setIsPlaying,
  onStop,
  loopAnimation,
  setLoopAnimation,
  autoCenterBoard,
  setAutoCenterBoard,
  animationSpeed,
  setAnimationSpeed,
  currentFrame,
  setCurrentFrame,
  handleBuildCustomTrick,

  isManualControl,
  currentAnimationType,
  setCurrentAnimationType,
  currentDThetaX,
  setCurrentDThetaX,
  currentDThetaY,
  setCurrentDThetaY,
  currentDThetaZ,
  setCurrentDThetaZ,
  currentThetaH,
  setCurrentThetaH,
  currentThetaR,
  setCurrentThetaR,
  nVal,
  setNVal,
  handleReset,
}) => {
  return (
    <aside className="w-96 bg-gray-800 p-6 space-y-3 overflow-y-auto shadow-md">
      <h2 className="text-lg font-semibold text-sky-400 border-b border-gray-700 pb-2">
        View Controls
      </h2>

      {/* View Sliders: X, Y, Z, Zoom, Vertical Position */}
      <div>
        <label htmlFor="viewRotationX" className="block text-sm font-medium text-gray-300 mb-1">
          View X: {viewRotationX.toFixed(0)}°
        </label>
        <input
          type="range"
          id="viewRotationX"
          min="-180"
          max="180"
          value={viewRotationX}
          onChange={(e) => setViewRotationX(parseFloat(e.target.value))}
          className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-sky-500"
          aria-label="View Rotation X"
        />
      </div>

      <div>
        <label htmlFor="viewRotationY" className="block text-sm font-medium text-gray-300 mb-1">
          View Y: {viewRotationY.toFixed(0)}°
        </label>
        <input
          type="range"
          id="viewRotationY"
          min="-180"
          max="180"
          value={viewRotationY}
          onChange={(e) => setViewRotationY(parseFloat(e.target.value))}
          className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-sky-500"
          aria-label="View Rotation Y"
        />
      </div>

      <div>
        <label htmlFor="viewRotationZ" className="block text-sm font-medium text-gray-300 mb-1">
          View Z: {viewRotationZ.toFixed(0)}°
        </label>
        <input
          type="range"
          id="viewRotationZ"
          min="-180"
          max="180"
          value={viewRotationZ}
          onChange={(e) => setViewRotationZ(parseFloat(e.target.value))}
          className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-sky-500"
          aria-label="View Rotation Z"
        />
      </div>

      <div>
        <label htmlFor="zoom" className="block text-sm font-medium text-gray-300 mb-1">
          Zoom: {zoom.toFixed(1)}x
        </label>
        <input
          type="range"
          id="zoom"
          min="1"
          max="30"
          step="0.5"
          value={zoom}
          onChange={(e) => setZoom(parseFloat(e.target.value))}
          className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-sky-500"
          aria-label="Zoom"
        />
      </div>

      <div>
        <label htmlFor="translationZ" className="block text-sm font-medium text-gray-300 mb-1">
          Vertical Pos: {translationZ.toFixed(0)}
        </label>
        <input
          type="range"
          id="translationZ"
          min="-150"
          max="150"
          step="1"
          value={translationZ}
          onChange={(e) => setTranslationZ(parseFloat(e.target.value))}
          className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-sky-500"
          aria-label="Vertical Position"
        />
      </div>

      <h2 className="text-lg font-semibold text-teal-400 border-b border-gray-700 pb-2 pt-2 flex items-center justify-between">
        <span>Animation Controls</span>
      </h2>

      {/* Mode Switcher */}
      <div className="flex bg-gray-900/60 p-1 rounded-lg border border-gray-700">
        <button
          onClick={() => setSelectionMode('preset')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${selectionMode === 'preset' ? 'bg-teal-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
        >
          Select Preset
        </button>
        <button
          onClick={() => setSelectionMode('builder')}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition ${selectionMode === 'builder' ? 'bg-teal-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
        >
          Trick Builder
        </button>
      </div>

      {selectionMode === 'preset' ? (
        <>
          <div>
            <label htmlFor="selectedTrick" className="block text-sm font-medium text-gray-300 mb-1">
              Select Trick:
            </label>
            <select
              id="selectedTrick"
              value={selectedTrickName}
              onChange={(e) => setSelectedTrickName(e.target.value)}
              className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md shadow-sm focus:ring-teal-500 focus:border-teal-500 text-white"
            >
              <option value="Manual Control">Manual Control</option>
              {customTrickData && <option value={customTrickData.name}>{customTrickData.name}</option>}
              {tricks.map((trick) => (
                <option key={trick.name} value={trick.name}>
                  {trick.name}
                </option>
              ))}
            </select>
          </div>

          {selectedTrickData?.components && (
            <div className="bg-gray-900/80 p-3 rounded-lg border border-gray-700 space-y-1.5 text-xs">
              <div className="text-xs font-semibold text-teal-300 uppercase tracking-wider mb-1">
                Active Components
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="px-2 py-0.5 rounded bg-sky-900/70 text-sky-200 border border-sky-700">
                  Stance: {selectedTrickData.components.stance || 'NORMAL'}
                </span>
                <span className="px-2 py-0.5 rounded bg-indigo-900/70 text-indigo-200 border border-indigo-700">
                  Pop: {selectedTrickData.components.pop || 'OLLIE'}
                </span>
                {selectedTrickData.components.flip && (
                  <span className="px-2 py-0.5 rounded bg-purple-900/70 text-purple-200 border border-purple-700">
                    Flip: {selectedTrickData.components.flip}
                    {selectedTrickData.components.flipCount ? ` (${selectedTrickData.components.flipCount})` : ''}
                  </span>
                )}
                {(selectedTrickData.components.boardDirection || selectedTrickData.components.boardRotation) && (
                  <span className="px-2 py-0.5 rounded bg-emerald-900/70 text-emerald-200 border border-emerald-700">
                    Shuvit: {selectedTrickData.components.boardDirection || ''}{' '}
                    {selectedTrickData.components.boardRotation || '180°'}
                  </span>
                )}
              </div>
            </div>
          )}
        </>
      ) : (
        <TrickBuilderForm onBuildTrick={handleBuildCustomTrick} />
      )}

      {/* Play/Stop controls */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          onClick={() => setIsPlaying(!isPlaying)}
          disabled={selectedTrickName === 'Manual Control'}
          className={`w-full px-3 py-1.5 text-sm font-semibold rounded-md shadow-sm transition ${
            selectedTrickName === 'Manual Control'
              ? 'bg-gray-500 cursor-not-allowed'
              : isPlaying
              ? 'bg-yellow-500 hover:bg-yellow-600'
              : 'bg-green-500 hover:bg-green-600'
          } text-white`}
        >
          {isPlaying ? 'Pause' : 'Play'}
        </button>
        <button
          onClick={onStop}
          disabled={selectedTrickName === 'Manual Control'}
          className={`w-full px-3 py-1.5 text-sm font-semibold rounded-md shadow-sm transition ${
            selectedTrickName === 'Manual Control'
              ? 'bg-gray-500 cursor-not-allowed'
              : 'bg-red-500 hover:bg-red-600'
          } text-white`}
        >
          Stop
        </button>
      </div>

      {/* Checkboxes: Loop & Motion Tracking */}
      <div className="flex items-center justify-between pt-1 text-sm font-medium text-gray-300">
        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            id="loopAnimation"
            checked={loopAnimation}
            onChange={(e) => setLoopAnimation(e.target.checked)}
            className="h-4 w-4 text-teal-600 border-gray-500 rounded focus:ring-teal-500 accent-teal-500"
          />
          <label htmlFor="loopAnimation">Loop</label>
        </div>
        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            id="autoCenterBoard"
            checked={autoCenterBoard}
            onChange={(e) => setAutoCenterBoard(e.target.checked)}
            className="h-4 w-4 text-teal-600 border-gray-500 rounded focus:ring-teal-500 accent-teal-500"
          />
          <label htmlFor="autoCenterBoard">Motion Tracking</label>
        </div>
      </div>

      {/* Speed Slider */}
      <div>
        <label htmlFor="animationSpeed" className="block text-sm font-medium text-gray-300 mb-1">
          Speed: {animationSpeed} FPS
        </label>
        <input
          type="range"
          id="animationSpeed"
          min="1"
          max="120"
          value={animationSpeed}
          onChange={(e) => setAnimationSpeed(parseFloat(e.target.value))}
          className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-teal-500"
          aria-label="Animation Speed"
        />
      </div>

      {/* Frame Scrubbing Slider */}
      {selectedTrickData && (
        <div>
          <label htmlFor="currentFrame" className="block text-sm font-medium text-gray-300 mb-1">
            Frame: {currentFrame}/{selectedTrickData.totalFrames - 1}
          </label>
          <input
            type="range"
            id="currentFrame"
            min="0"
            max={selectedTrickData.totalFrames - 1}
            value={currentFrame}
            onChange={(e) => {
              if (!isPlaying) setCurrentFrame(parseFloat(e.target.value));
            }}
            className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-teal-500"
            aria-label="Current Frame"
          />
        </div>
      )}

      {/* Model Parameters (Manual Control) */}
      <h2 className="text-lg font-semibold text-pink-400 border-b border-gray-700 pb-2 pt-2">
        Model Parameters {isManualControl ? '(Manual)' : '(From Animation)'}
      </h2>
      <div>
        <label htmlFor="animationTypeCtrl" className="block text-sm font-medium text-gray-300 mb-1">
          Base Motion:
        </label>
        <select
          id="animationTypeCtrl"
          value={currentAnimationType}
          onChange={(e) => setCurrentAnimationType(e.target.value as AnimationType)}
          disabled={!isManualControl}
          className={`w-full p-2 bg-gray-700 border border-gray-600 rounded-md shadow-sm text-white ${
            !isManualControl ? 'opacity-70 cursor-not-allowed' : 'focus:ring-pink-500 focus:border-pink-500'
          }`}
        >
          <option value="none">None</option>
          <option value="ollie">Ollie Motion</option>
          <option value="nollie">Nollie Motion</option>
        </select>
      </div>

      <div>
        <label htmlFor="dThetaXCtrl" className="block text-sm font-medium text-gray-300 mb-1">
          Model X (dθx): {currentDThetaX.toFixed(0)}°
        </label>
        <input
          type="range"
          id="dThetaXCtrl"
          min="-360"
          max="360"
          value={currentDThetaX}
          onChange={(e) => {
            if (isManualControl) setCurrentDThetaX(parseFloat(e.target.value));
          }}
          disabled={!isManualControl}
          className={`w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer ${
            !isManualControl ? 'opacity-70 cursor-not-allowed accent-gray-500' : 'accent-pink-500'
          }`}
        />
      </div>

      <div>
        <label htmlFor="dThetaYCtrl" className="block text-sm font-medium text-gray-300 mb-1">
          Model Y (dθy): {currentDThetaY.toFixed(0)}°
        </label>
        <input
          type="range"
          id="dThetaYCtrl"
          min="-360"
          max="360"
          value={currentDThetaY}
          onChange={(e) => {
            if (isManualControl) setCurrentDThetaY(parseFloat(e.target.value));
          }}
          disabled={!isManualControl}
          className={`w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer ${
            !isManualControl ? 'opacity-70 cursor-not-allowed accent-gray-500' : 'accent-pink-500'
          }`}
        />
      </div>

      <div>
        <label htmlFor="dThetaZCtrl" className="block text-sm font-medium text-gray-300 mb-1">
          Model Z (dθz): {currentDThetaZ.toFixed(0)}°
        </label>
        <input
          type="range"
          id="dThetaZCtrl"
          min="-360"
          max="360"
          value={currentDThetaZ}
          onChange={(e) => {
            if (isManualControl) setCurrentDThetaZ(parseFloat(e.target.value));
          }}
          disabled={!isManualControl}
          className={`w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer ${
            !isManualControl ? 'opacity-70 cursor-not-allowed accent-gray-500' : 'accent-pink-500'
          }`}
        />
      </div>

      <div>
        <label htmlFor="thetaHCtrl" className="block text-sm font-medium text-gray-300 mb-1">
          Height Phase (θh): {currentThetaH.toFixed(0)}°
        </label>
        <input
          type="range"
          id="thetaHCtrl"
          min="0"
          max="180"
          value={currentThetaH}
          onChange={(e) => {
            if (isManualControl) setCurrentThetaH(parseFloat(e.target.value));
          }}
          disabled={!isManualControl || currentAnimationType === 'none'}
          className={`w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer ${
            !isManualControl || currentAnimationType === 'none'
              ? 'opacity-70 cursor-not-allowed accent-gray-500'
              : 'accent-pink-500'
          }`}
        />
      </div>

      <div>
        <label htmlFor="thetaRCtrl" className="block text-sm font-medium text-gray-300 mb-1">
          Pitch (θr): {currentThetaR.toFixed(0)}°
        </label>
        <input
          type="range"
          id="thetaRCtrl"
          min="-90"
          max="90"
          value={currentThetaR}
          onChange={(e) => {
            if (isManualControl) setCurrentThetaR(parseFloat(e.target.value));
          }}
          disabled={!isManualControl || currentAnimationType === 'none'}
          className={`w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer ${
            !isManualControl || currentAnimationType === 'none'
              ? 'opacity-70 cursor-not-allowed accent-gray-500'
              : 'accent-pink-500'
          }`}
        />
      </div>

      <div>
        <label htmlFor="nValCtrl" className="block text-sm font-medium text-gray-300 mb-1">
          Cruise (n): {nVal.toFixed(0)}
        </label>
        <input
          type="range"
          id="nValCtrl"
          min="-100"
          max="100"
          value={nVal}
          onChange={(e) => setNVal(parseFloat(e.target.value))}
          className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-indigo-500"
        />
      </div>

      <button
        onClick={handleReset}
        className="w-full mt-3 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-lg shadow-md transition"
      >
        Reset All
      </button>
    </aside>
  );
};
