
import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import SkateboardCanvas from './components/SkateboardCanvas';
import { ControlsPanel } from './components/ControlsPanel';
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

        <ControlsPanel
          viewRotationX={viewRotationX}
          setViewRotationX={setViewRotationX}
          viewRotationY={viewRotationY}
          setViewRotationY={setViewRotationY}
          viewRotationZ={viewRotationZ}
          setViewRotationZ={setViewRotationZ}
          zoom={zoom}
          setZoom={setZoom}
          translationZ={translationZ}
          setTranslationZ={setTranslationZ}
          selectionMode={selectionMode}
          setSelectionMode={setSelectionMode}
          selectedTrickName={selectedTrickName}
          setSelectedTrickName={setSelectedTrickName}
          customTrickData={customTrickData}
          tricks={animationInstance.tricks}
          selectedTrickData={selectedTrickData}
          isPlaying={isPlaying}
          setIsPlaying={setIsPlaying}
          onStop={() => {
            setIsPlaying(false);
            setCurrentFrame(0);
            if (selectedTrickData) {
              updateAnimationParameters(selectedTrickData.frames[0], selectedTrickData.baseAnimationType);
            }
          }}
          loopAnimation={loopAnimation}
          setLoopAnimation={setLoopAnimation}
          autoCenterBoard={autoCenterBoard}
          setAutoCenterBoard={setAutoCenterBoard}
          animationSpeed={animationSpeed}
          setAnimationSpeed={setAnimationSpeed}
          currentFrame={currentFrame}
          setCurrentFrame={setCurrentFrame}
          handleBuildCustomTrick={handleBuildCustomTrick}
          isManualControl={isManualControl}
          currentAnimationType={currentAnimationType}
          setCurrentAnimationType={setCurrentAnimationType}
          currentDThetaX={currentDThetaX}
          setCurrentDThetaX={setCurrentDThetaX}
          currentDThetaY={currentDThetaY}
          setCurrentDThetaY={setCurrentDThetaY}
          currentDThetaZ={currentDThetaZ}
          setCurrentDThetaZ={setCurrentDThetaZ}
          currentThetaH={currentThetaH}
          setCurrentThetaH={setCurrentThetaH}
          currentThetaR={currentThetaR}
          setCurrentThetaR={setCurrentThetaR}
          nVal={nVal}
          setNVal={setNVal}
          handleReset={handleReset}
        />
      </div>
    </div>
  );
};

export default App;
