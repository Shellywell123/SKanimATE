
import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import SkateboardCanvas from './components/SkateboardCanvas';
import { TrickBuilderForm } from './components/TrickBuilderForm';
import { SkateboardGeometry } from './services/skateboardGeometry';
import { AnimationDataGenerator } from './services/animationData';
import type { SkateboardPartData, BoltData, AnimationType, TrickFrameParameters, TrickComponents, PredefinedTrick } from './types';
import { Pop } from './types';

const BASE_ANIMATION_FRAMES = 120; // Default number of frames for generated trick data

const App: React.FC = () => {
  // View Controls
  const [viewRotationX, setViewRotationX] = useState<number>(-15);
  const [viewRotationY, setViewRotationY] = useState<number>(-15);
  const [viewRotationZ, setViewRotationZ] = useState<number>(-40);
  const [zoom, setZoom] = useState<number>(10);
  const [translationZ, setTranslationZ] = useState<number>(-150);

  // Animation Parameters (can be manually controlled or driven by predefined tricks)
  const [currentAnimationType, setCurrentAnimationType] = useState<AnimationType>('none');
  const [currentDThetaX, setCurrentDThetaX] = useState<number>(0);
  const [currentDThetaY, setCurrentDThetaY] = useState<number>(0);
  const [currentDThetaZ, setCurrentDThetaZ] = useState<number>(0);
  const [currentThetaH, setCurrentThetaH] = useState<number>(0);
  const [currentThetaR, setCurrentThetaR] = useState<number>(0);
  const [nVal, setNVal] = useState<number>(0); // Cruise motion, always manual for now

  // Predefined Trick Animation State
  const animationInstance = useMemo(() => new AnimationDataGenerator(BASE_ANIMATION_FRAMES), []);
  const [selectionMode, setSelectionMode] = useState<'preset' | 'builder'>('preset');
  const [selectedTrickName, setSelectedTrickName] = useState<string>("Kickflip");
  const [customTrickData, setCustomTrickData] = useState<PredefinedTrick | null>(null);
  const [currentFrame, setCurrentFrame] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [animationSpeed, setAnimationSpeed] = useState<number>(30); // FPS for animation playback
  const [loopAnimation, setLoopAnimation] = useState<boolean>(true);
  const [autoCenterBoard, setAutoCenterBoard] = useState<boolean>(true);

  const requestRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  const selectedTrickData = useMemo(() => {
    if (selectedTrickName === "Manual Control") return null;
    if (customTrickData && customTrickData.name === selectedTrickName) return customTrickData;
    return animationInstance.tricks.find(t => t.name === selectedTrickName) || null;
  }, [selectedTrickName, animationInstance, customTrickData]);

  const handleBuildCustomTrick = useCallback((components: TrickComponents) => {
    const parts: string[] = [];
    if (components.stance && components.stance !== 'NORMAL') parts.push(components.stance);
    if (components.boardDirection) parts.push(components.boardDirection);
    if (components.boardRotation) parts.push(components.boardRotation.replace('_', ''));
    if (components.flipCount) parts.push(components.flipCount);
    if (components.flip) parts.push(components.flip);
    if (components.pop === Pop.POP_SHUV_IT && !components.flip) parts.push("Pop Shuvit");
    if (parts.length === 0) parts.push("Custom Trick");

    const name = `Custom: ${parts.join(" ")}`;
    const newTrick = animationInstance.generateTrickFromComponents(name, components);

    setCustomTrickData(newTrick);
    setSelectedTrickName(newTrick.name);
    setCurrentFrame(0);
    setIsPlaying(true);

    if (newTrick.frames.length > 0) {
      const f0 = newTrick.frames[0];
      setCurrentDThetaX(f0.dThetaX);
      setCurrentDThetaY(f0.dThetaY);
      setCurrentDThetaZ(f0.dThetaZ);
      setCurrentThetaH(f0.thetaH);
      setCurrentThetaR(f0.thetaR);
      setCurrentAnimationType(newTrick.baseAnimationType);
    }
  }, [animationInstance]);

  const geometry = useMemo(() => new SkateboardGeometry(), []);
  const boardParts: SkateboardPartData[] = useMemo(() => geometry.generateBoard(), [geometry]);
  const wheelParts: SkateboardPartData[] = useMemo(() => geometry.generateWheels(), [geometry]);
  const truckParts: SkateboardPartData[] = useMemo(() => geometry.generateTrucks(), [geometry]);
  const boltParts: BoltData[] = useMemo(() => geometry.generateBolts(), [geometry]);

  const allParts = useMemo(() => [
    ...boardParts,
    ...wheelParts,
    ...truckParts,
  ], [boardParts, wheelParts, truckParts]);

  const updateAnimationParameters = (params: TrickFrameParameters, type: AnimationType) => {
    setCurrentDThetaX(params.dThetaX);
    setCurrentDThetaY(params.dThetaY);
    setCurrentDThetaZ(params.dThetaZ);
    setCurrentThetaH(params.thetaH);
    setCurrentThetaR(params.thetaR);
    setCurrentAnimationType(type);
  };

  // Animation Loop
  const animate = useCallback((time: number) => {
    if (lastTimeRef.current === undefined) {
      lastTimeRef.current = time;
    }
    const deltaTime = time - lastTimeRef.current;
    const frameInterval = 1000 / animationSpeed;

    if (deltaTime > frameInterval) {
      lastTimeRef.current = time - (deltaTime % frameInterval);
      setCurrentFrame(prevFrame => {
        if (!selectedTrickData) {
          setIsPlaying(false);
          return 0;
        }
        let nextFrame = prevFrame + 1;
        if (nextFrame >= selectedTrickData.totalFrames) {
          if (loopAnimation) {
            nextFrame = 0;
          } else {
            setIsPlaying(false);
            return selectedTrickData.totalFrames - 1; // Stay on last frame
          }
        }
        const frameParams = selectedTrickData.frames[nextFrame];
        if (frameParams) {
          updateAnimationParameters(frameParams, selectedTrickData.baseAnimationType);
        }
        return nextFrame;
      });
    }
    if (isPlaying) {
      requestRef.current = requestAnimationFrame(animate);
    }
  }, [isPlaying, animationSpeed, loopAnimation, selectedTrickData]);

  useEffect(() => {
    if (isPlaying) {
      lastTimeRef.current = performance.now(); // Reset timer when play starts
      requestRef.current = requestAnimationFrame(animate);
    } else {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    }
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isPlaying, animate]);

  // Update params when currentFrame changes (e.g., via slider)
  useEffect(() => {
    if (selectedTrickData && !isPlaying) { // Only apply if paused and trick selected
      const frameParams = selectedTrickData.frames[currentFrame];
      if (frameParams) {
        updateAnimationParameters(frameParams, selectedTrickData.baseAnimationType);
      }
    }
  }, [currentFrame, selectedTrickData, isPlaying]);


  // Handle trick selection
  useEffect(() => {
    // setIsPlaying(true); // Stop animation when trick changes
    if (selectedTrickData) {
      setCurrentFrame(0);
      const firstFrameParams = selectedTrickData.frames[0];
      if (firstFrameParams) {
        updateAnimationParameters(firstFrameParams, selectedTrickData.baseAnimationType);
      }
    } else { // Manual Control
      // Optionally reset to manual defaults or keep last state
      setCurrentAnimationType('none'); // Default for manual
    }
  }, [selectedTrickData]);


  const handleReset = () => {
    setViewRotationX(-25);
    setViewRotationY(-35);
    setViewRotationZ(0);
    setZoom(8);
    setTranslationZ(0);
    setNVal(0);

    setSelectedTrickName("Manual Control");
    setIsPlaying(false);
    setCurrentFrame(0);
    // Reset manual animation params
    setCurrentAnimationType('none');
    setCurrentDThetaX(0);
    setCurrentDThetaY(0);
    setCurrentDThetaZ(0);
    setCurrentThetaH(0);
    setCurrentThetaR(0);
  };

  const toRadians = (degrees: number) => degrees * (Math.PI / 180);
  const isManualControl = selectedTrickName === "Manual Control";

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-white select-none">
      <header className="p-4 bg-gray-800 shadow-lg text-center">
        <h1 className="text-2xl font-bold tracking-tight">Interactive 3D Skateboard Animator</h1>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 relative flex items-center justify-center p-4" style={{ backgroundColor: '#0071f38c' }}>
          <div className="w-full h-full max-w-[85vh] max-h-[85vh] aspect-square relative shadow-2xl rounded-2xl overflow-hidden border border-white/20">
            <SkateboardCanvas
              parts={allParts}
              bolts={boltParts}
              viewRotationX={toRadians(viewRotationX)}
              viewRotationY={toRadians(viewRotationY)}
              viewRotationZ={toRadians(viewRotationZ)}
              zoom={zoom}
              translationZ={translationZ}
              animationType={currentAnimationType}
              dThetaX={toRadians(currentDThetaX)}
              dThetaY={toRadians(currentDThetaY)}
              dThetaZ={toRadians(currentDThetaZ)}
              thetaH={toRadians(currentThetaH)}
              thetaR={toRadians(currentThetaR)}
              nVal={nVal}
              autoCenterBoard={autoCenterBoard}
            />
          </div>
        </main>

        <aside className="w-96 bg-gray-800 p-6 space-y-3 overflow-y-auto shadow-md">
          <h2 className="text-lg font-semibold text-sky-400 border-b border-gray-700 pb-2">View Controls</h2>
          {/* View Sliders: X, Y, Z, Zoom, Vertical Position */}
          <div><label htmlFor="viewRotationX" className="block text-sm font-medium text-gray-300 mb-1">View X: {viewRotationX.toFixed(0)}°</label><input type="range" id="viewRotationX" min="-180" max="180" value={viewRotationX} onChange={(e) => setViewRotationX(parseFloat(e.target.value))} className="w-full h-2 bg-gray-600 rounded-lg उपस्थिति-none cursor-pointer accent-sky-500" aria-label="View Rotation X" /></div>
          <div><label htmlFor="viewRotationY" className="block text-sm font-medium text-gray-300 mb-1">View Y: {viewRotationY.toFixed(0)}°</label><input type="range" id="viewRotationY" min="-180" max="180" value={viewRotationY} onChange={(e) => setViewRotationY(parseFloat(e.target.value))} className="w-full h-2 bg-gray-600 rounded-lg उपस्थिति-none cursor-pointer accent-sky-500" aria-label="View Rotation Y" /></div>
          <div><label htmlFor="viewRotationZ" className="block text-sm font-medium text-gray-300 mb-1">View Z: {viewRotationZ.toFixed(0)}°</label><input type="range" id="viewRotationZ" min="-180" max="180" value={viewRotationZ} onChange={(e) => setViewRotationZ(parseFloat(e.target.value))} className="w-full h-2 bg-gray-600 rounded-lg उपस्थिति-none cursor-pointer accent-sky-500" aria-label="View Rotation Z" /></div>
          <div><label htmlFor="zoom" className="block text-sm font-medium text-gray-300 mb-1">Zoom: {zoom.toFixed(1)}x</label><input type="range" id="zoom" min="1" max="30" step="0.5" value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))} className="w-full h-2 bg-gray-600 rounded-lg उपस्थिति-none cursor-pointer accent-sky-500" aria-label="Zoom" /></div>
          <div><label htmlFor="translationZ" className="block text-sm font-medium text-gray-300 mb-1">Vertical Pos: {translationZ.toFixed(0)}</label><input type="range" id="translationZ" min="-150" max="150" step="1" value={translationZ} onChange={(e) => setTranslationZ(parseFloat(e.target.value))} className="w-full h-2 bg-gray-600 rounded-lg उपस्थिति-none cursor-pointer accent-sky-500" aria-label="Vertical Position" /></div>

          <h2 className="text-lg font-semibold text-teal-400 border-b border-gray-700 pb-2 pt-2 flex items-center justify-between">
            <span>Animation Controls</span>
          </h2>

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
                <label htmlFor="selectedTrick" className="block text-sm font-medium text-gray-300 mb-1">Select Trick:</label>
                <select id="selectedTrick" value={selectedTrickName} onChange={(e) => setSelectedTrickName(e.target.value)} className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md shadow-sm focus:ring-teal-500 focus:border-teal-500 text-white">
                  <option value="Manual Control">Manual Control</option>
                  {customTrickData && <option value={customTrickData.name}>{customTrickData.name}</option>}
                  {animationInstance.tricks.map(trick => <option key={trick.name} value={trick.name}>{trick.name}</option>)}
                </select>
              </div>

              {selectedTrickData?.components && (
                <div className="bg-gray-900/80 p-3 rounded-lg border border-gray-700 space-y-1.5 text-xs">
                  <div className="text-xs font-semibold text-teal-300 uppercase tracking-wider mb-1">Active Components</div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-sky-900/70 text-sky-200 border border-sky-700">
                      Stance: {selectedTrickData.components.stance || "NORMAL"}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-indigo-900/70 text-indigo-200 border border-indigo-700">
                      Pop: {selectedTrickData.components.pop || "OLLIE"}
                    </span>
                    {selectedTrickData.components.flip && (
                      <span className="px-2 py-0.5 rounded bg-purple-900/70 text-purple-200 border border-purple-700">
                        Flip: {selectedTrickData.components.flip}{selectedTrickData.components.flipCount ? ` (${selectedTrickData.components.flipCount})` : ''}
                      </span>
                    )}
                    {(selectedTrickData.components.boardDirection || selectedTrickData.components.boardRotation) && (
                      <span className="px-2 py-0.5 rounded bg-emerald-900/70 text-emerald-200 border border-emerald-700">
                        Shuvit: {selectedTrickData.components.boardDirection || ''} {selectedTrickData.components.boardRotation || '180°'}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <TrickBuilderForm onBuildTrick={handleBuildCustomTrick} />
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button onClick={() => setIsPlaying(!isPlaying)} disabled={selectedTrickName === "Manual Control"} className={`w-full px-3 py-1.5 text-sm font-semibold rounded-md shadow-sm transition ${selectedTrickName === "Manual Control" ? 'bg-gray-500 cursor-not-allowed' : isPlaying ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-green-500 hover:bg-green-600'} text-white`}>{isPlaying ? 'Pause' : 'Play'}</button>
            <button onClick={() => { setIsPlaying(false); setCurrentFrame(0); if (selectedTrickData) { updateAnimationParameters(selectedTrickData.frames[0], selectedTrickData.baseAnimationType); } }} disabled={selectedTrickName === "Manual Control"} className={`w-full px-3 py-1.5 text-sm font-semibold rounded-md shadow-sm transition ${selectedTrickName === "Manual Control" ? 'bg-gray-500 cursor-not-allowed' : 'bg-red-500 hover:bg-red-600'} text-white`}>Stop</button>
          </div>
          <div className="flex items-center justify-between pt-1 text-sm font-medium text-gray-300">
            <div className="flex items-center space-x-2">
              <input type="checkbox" id="loopAnimation" checked={loopAnimation} onChange={(e) => setLoopAnimation(e.target.checked)} className="h-4 w-4 text-teal-600 border-gray-500 rounded focus:ring-teal-500 accent-teal-500" />
              <label htmlFor="loopAnimation">Loop</label>
            </div>
            <div className="flex items-center space-x-2">
              <input type="checkbox" id="autoCenterBoard" checked={autoCenterBoard} onChange={(e) => setAutoCenterBoard(e.target.checked)} className="h-4 w-4 text-teal-600 border-gray-500 rounded focus:ring-teal-500 accent-teal-500" />
              <label htmlFor="autoCenterBoard">Motion Tracking</label>
            </div>
          </div>
          <div><label htmlFor="animationSpeed" className="block text-sm font-medium text-gray-300 mb-1">Speed: {animationSpeed} FPS</label><input type="range" id="animationSpeed" min="1" max="120" value={animationSpeed} onChange={(e) => setAnimationSpeed(parseFloat(e.target.value))} className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-teal-500" aria-label="Animation Speed" /></div>
          {selectedTrickData && (
            <div><label htmlFor="currentFrame" className="block text-sm font-medium text-gray-300 mb-1">Frame: {currentFrame}/{selectedTrickData.totalFrames - 1}</label><input type="range" id="currentFrame" min="0" max={selectedTrickData.totalFrames - 1} value={currentFrame} onChange={(e) => { if (!isPlaying) setCurrentFrame(parseFloat(e.target.value)) }} className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-teal-500" aria-label="Current Frame" /></div>
          )}

          <h2 className="text-lg font-semibold text-pink-400 border-b border-gray-700 pb-2 pt-2">Model Parameters {isManualControl ? "(Manual)" : "(From Animation)"}</h2>
          <div>
            <label htmlFor="animationTypeCtrl" className="block text-sm font-medium text-gray-300 mb-1">Base Motion:</label>
            <select id="animationTypeCtrl" value={currentAnimationType} onChange={(e) => setCurrentAnimationType(e.target.value as AnimationType)} disabled={!isManualControl} className={`w-full p-2 bg-gray-700 border border-gray-600 rounded-md shadow-sm text-white ${!isManualControl ? 'opacity-70 cursor-not-allowed' : 'focus:ring-pink-500 focus:border-pink-500'}`}>
              <option value="none">None</option><option value="ollie">Ollie Motion</option><option value="nollie">Nollie Motion</option>
            </select>
          </div>
          {/* Parameter Sliders: dThetaX, Y, Z, ThetaH, ThetaR */}
          <div><label htmlFor="dThetaXCtrl" className="block text-sm font-medium text-gray-300 mb-1">Model X (dθx): {currentDThetaX.toFixed(0)}°</label><input type="range" id="dThetaXCtrl" min="-360" max="360" value={currentDThetaX} onChange={(e) => { if (isManualControl) setCurrentDThetaX(parseFloat(e.target.value)) }} disabled={!isManualControl} className={`w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer ${!isManualControl ? 'opacity-70 cursor-not-allowed accent-gray-500' : 'accent-pink-500'}`} /></div>
          <div><label htmlFor="dThetaYCtrl" className="block text-sm font-medium text-gray-300 mb-1">Model Y (dθy): {currentDThetaY.toFixed(0)}°</label><input type="range" id="dThetaYCtrl" min="-360" max="360" value={currentDThetaY} onChange={(e) => { if (isManualControl) setCurrentDThetaY(parseFloat(e.target.value)) }} disabled={!isManualControl} className={`w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer ${!isManualControl ? 'opacity-70 cursor-not-allowed accent-gray-500' : 'accent-pink-500'}`} /></div>
          <div><label htmlFor="dThetaZCtrl" className="block text-sm font-medium text-gray-300 mb-1">Model Z (dθz): {currentDThetaZ.toFixed(0)}°</label><input type="range" id="dThetaZCtrl" min="-360" max="360" value={currentDThetaZ} onChange={(e) => { if (isManualControl) setCurrentDThetaZ(parseFloat(e.target.value)) }} disabled={!isManualControl} className={`w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer ${!isManualControl ? 'opacity-70 cursor-not-allowed accent-gray-500' : 'accent-pink-500'}`} /></div>
          <div><label htmlFor="thetaHCtrl" className="block text-sm font-medium text-gray-300 mb-1">Height Phase (θh): {currentThetaH.toFixed(0)}°</label><input type="range" id="thetaHCtrl" min="0" max="180" value={currentThetaH} onChange={(e) => { if (isManualControl) setCurrentThetaH(parseFloat(e.target.value)) }} disabled={!isManualControl || currentAnimationType === 'none'} className={`w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer ${(!isManualControl || currentAnimationType === 'none') ? 'opacity-70 cursor-not-allowed accent-gray-500' : 'accent-pink-500'}`} /></div>
          <div><label htmlFor="thetaRCtrl" className="block text-sm font-medium text-gray-300 mb-1">Pitch (θr): {currentThetaR.toFixed(0)}°</label><input type="range" id="thetaRCtrl" min="-90" max="90" value={currentThetaR} onChange={(e) => { if (isManualControl) setCurrentThetaR(parseFloat(e.target.value)) }} disabled={!isManualControl || currentAnimationType === 'none'} className={`w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer ${(!isManualControl || currentAnimationType === 'none') ? 'opacity-70 cursor-not-allowed accent-gray-500' : 'accent-pink-500'}`} /></div>

          <div><label htmlFor="nValCtrl" className="block text-sm font-medium text-gray-300 mb-1">Cruise (n): {nVal.toFixed(0)}</label><input type="range" id="nValCtrl" min="-100" max="100" value={nVal} onChange={(e) => setNVal(parseFloat(e.target.value))} className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-indigo-500" /></div>

          <button onClick={handleReset} className="w-full mt-3 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-lg shadow-md transition">Reset All</button>
        </aside>
      </div>
    </div>
  );
};

export default App;
