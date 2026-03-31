/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Terminal } from 'lucide-react';

// --- SYSTEM CONSTANTS ---
const GRID_SIZE = 20;
const CELL_SIZE = 20;
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const GAME_SPEED = 100;

// --- AUDIO PROTOCOLS ---
const TRACKS = [
  { id: 1, title: "SYS.INIT // NEON_DRIFTER", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: 2, title: "MEM.LEAK // CYBER_PULSE", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: 3, title: "NULL.PTR // VOID_WALKER", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" }
];

export default function App() {
  // --- UI STATE ---
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isGameRunning, setIsGameRunning] = useState(false);

  // --- AUDIO STATE ---
  const [currentTrack, setCurrentTrack] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // --- ENGINE REFS (CANVAS & LOOP) ---
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const lastUpdateTimeRef = useRef<number>(0);
  
  const snakeRef = useRef([...INITIAL_SNAKE]);
  const directionRef = useRef({ ...INITIAL_DIRECTION });
  const foodRef = useRef({ x: 5, y: 5 });
  const gameOverRef = useRef(false);
  const isGameRunningRef = useRef(false);
  const scoreRef = useRef(0);

  // --- RENDERING ENGINE ---
  const drawGame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // CLEAR BUFFER
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // DRAW GRID (SCANLINES)
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= CANVAS_SIZE; i += CELL_SIZE) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, CANVAS_SIZE); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(CANVAS_SIZE, i); ctx.stroke();
    }

    // DRAW FOOD (MAGENTA ANOMALY)
    ctx.fillStyle = '#ff00ff';
    ctx.shadowColor = '#ff00ff';
    ctx.shadowBlur = 15;
    ctx.fillRect(foodRef.current.x * CELL_SIZE + 1, foodRef.current.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);

    // DRAW SNAKE (CYAN ENTITY)
    snakeRef.current.forEach((segment, index) => {
      if (index === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 20;
      } else {
        ctx.fillStyle = '#00ffff';
        ctx.shadowColor = '#00ffff';
        ctx.shadowBlur = 10;
      }
      ctx.fillRect(segment.x * CELL_SIZE + 1, segment.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
    });

    ctx.shadowBlur = 0; // RESET
  }, []);

  // --- PHYSICS ENGINE ---
  const updateGame = useCallback((time: number) => {
    if (!isGameRunningRef.current || gameOverRef.current) {
      drawGame();
      requestRef.current = requestAnimationFrame(updateGame);
      return;
    }

    if (time - lastUpdateTimeRef.current > GAME_SPEED) {
      const head = snakeRef.current[0];
      const newHead = { 
        x: head.x + directionRef.current.x, 
        y: head.y + directionRef.current.y 
      };

      // FATAL ERROR: WALL COLLISION
      if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        gameOverRef.current = true;
        isGameRunningRef.current = false;
        setGameOver(true);
        setIsGameRunning(false);
        return;
      }

      // FATAL ERROR: SELF COLLISION
      if (snakeRef.current.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        gameOverRef.current = true;
        isGameRunningRef.current = false;
        setGameOver(true);
        setIsGameRunning(false);
        return;
      }

      const newSnake = [newHead, ...snakeRef.current];

      // DATA ACQUIRED: FOOD
      if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
        scoreRef.current += 10;
        setScore(scoreRef.current);
        
        let nextFood;
        while (true) {
          nextFood = { x: Math.floor(Math.random() * GRID_SIZE), y: Math.floor(Math.random() * GRID_SIZE) };
          // eslint-disable-next-line no-loop-func
          if (!newSnake.some(s => s.x === nextFood.x && s.y === nextFood.y)) break;
        }
        foodRef.current = nextFood;
      } else {
        newSnake.pop(); // DEALLOCATE TAIL
      }

      snakeRef.current = newSnake;
      lastUpdateTimeRef.current = time;
    }

    drawGame();
    requestRef.current = requestAnimationFrame(updateGame);
  }, [drawGame]);

  // --- INITIALIZE ENGINE ---
  useEffect(() => {
    requestRef.current = requestAnimationFrame(updateGame);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [updateGame]);

  // --- INPUT PROTOCOLS ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(e.key)) {
        e.preventDefault();
      }

      if (!isGameRunningRef.current && !gameOverRef.current && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(e.key)) {
         isGameRunningRef.current = true;
         setIsGameRunning(true);
      }

      const { x, y } = directionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (y !== 1) directionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
          if (y !== -1) directionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
          if (x !== 1) directionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
          if (x !== -1) directionRef.current = { x: 1, y: 0 };
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // --- AUDIO CONTROLS ---
  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) audioRef.current.pause();
      else audioRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const nextTrack = () => setCurrentTrack((prev) => (prev + 1) % TRACKS.length);
  const prevTrack = () => setCurrentTrack((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(() => setIsPlaying(false));
    }
  }, [currentTrack]);

  const resetGame = () => {
    snakeRef.current = [...INITIAL_SNAKE];
    directionRef.current = { ...INITIAL_DIRECTION };
    foodRef.current = { x: 5, y: 5 };
    scoreRef.current = 0;
    gameOverRef.current = false;
    isGameRunningRef.current = false;
    
    setScore(0);
    setGameOver(false);
    setIsGameRunning(false);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-cyan-400 font-mono crt flex flex-col items-center justify-center p-4 relative overflow-hidden">
      
      {/* BACKGROUND HEX DUMP NOISE */}
      <div className="absolute inset-0 opacity-10 pointer-events-none text-[10px] leading-none break-all overflow-hidden z-0 select-none text-magenta-500">
        {Array.from({ length: 100 }).map((_, i) => (
          <span key={i}>{Math.random().toString(16).substr(2, 8).toUpperCase()} </span>
        ))}
      </div>

      <div className="z-10 flex flex-col items-center w-full max-w-4xl gap-8">
        
        {/* HEADER */}
        <div className="text-center space-y-2">
          <h1 className="text-5xl md:text-7xl font-bold glitch tracking-widest" data-text="SNAKE.EXE">
            SNAKE.EXE
          </h1>
          <p className="text-magenta-500 text-sm md:text-base tracking-widest animate-pulse">
            [ STATUS: {gameOver ? "SYSTEM FAILURE" : isGameRunning ? "EXECUTING" : "AWAITING INPUT"} ]
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-8 w-full items-start justify-center">
          
          {/* GAME BOARD */}
          <div className="flex flex-col items-center gap-4 w-full md:w-auto">
            <div className="flex justify-between w-full text-4xl md:text-5xl border-b-2 border-cyan-500/50 pb-4 mb-2 tracking-widest">
              <span className="glitch" data-text={`SCORE: ${score.toString().padStart(4, '0')}`}>SCORE: {score.toString().padStart(4, '0')}</span>
              <span className="glitch" style={{ color: '#f0f' }} data-text={`LVL: ${Math.floor(score / 50) + 1}`}>LVL: {Math.floor(score / 50) + 1}</span>
            </div>
            
            <div className="glitch-box bg-black/80 p-1 relative">
              {gameOver && (
                <div className="absolute inset-0 z-20 bg-black/80 flex flex-col items-center justify-center backdrop-blur-sm">
                  <h2 className="text-4xl text-magenta-500 glitch mb-4" data-text="FATAL ERROR">FATAL ERROR</h2>
                  <p className="mb-6 text-cyan-400">SCORE LOGGED: {score}</p>
                  <button 
                    onClick={resetGame}
                    className="px-6 py-2 border-2 border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-black transition-colors uppercase tracking-widest cursor-pointer"
                  >
                    REBOOT_SYSTEM
                  </button>
                </div>
              )}
              
              {/* CANVAS IMPLEMENTATION */}
              <canvas
                ref={canvasRef}
                width={CANVAS_SIZE}
                height={CANVAS_SIZE}
                className="bg-[#111] block"
                style={{
                  width: '100%',
                  maxWidth: '400px',
                  aspectRatio: '1 / 1',
                  objectFit: 'contain'
                }}
              />
            </div>
            <p className="text-xs text-cyan-600 animate-pulse">USE [W A S D] OR ARROWS TO OVERRIDE</p>
          </div>

          {/* AUDIO PLAYER */}
          <div className="w-full md:w-80 flex flex-col gap-4">
            <div className="border-2 border-magenta-500 bg-black/60 p-4 relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-1 bg-magenta-500 origin-left transform scale-x-0 group-hover:scale-x-100 transition-transform duration-1000"></div>
              
              <div className="flex items-center gap-2 mb-4 text-magenta-500 border-b border-magenta-500/30 pb-2">
                <Terminal size={16} />
                <span className="text-sm tracking-widest">AUDIO_SUBSYSTEM</span>
              </div>

              <div className="mb-6">
                <p className="text-xs text-cyan-600 mb-1">CURRENT_TRACK:</p>
                <div className="h-8 overflow-hidden relative">
                  <p className={`text-cyan-400 whitespace-nowrap ${isPlaying ? 'animate-[marquee_5s_linear_infinite]' : ''}`}>
                    &gt; {TRACKS[currentTrack].title}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <button onClick={prevTrack} className="p-2 text-cyan-400 hover:text-magenta-500 hover:bg-cyan-900/20 transition-colors cursor-pointer">
                  <SkipBack size={24} />
                </button>
                <button onClick={togglePlay} className="p-3 border-2 border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-black transition-all shadow-[0_0_10px_rgba(0,255,255,0.5)] cursor-pointer">
                  {isPlaying ? <Pause size={24} /> : <Play size={24} />}
                </button>
                <button onClick={nextTrack} className="p-2 text-cyan-400 hover:text-magenta-500 hover:bg-cyan-900/20 transition-colors cursor-pointer">
                  <SkipForward size={24} />
                </button>
                <button onClick={toggleMute} className="p-2 text-cyan-600 hover:text-cyan-400 transition-colors ml-4 border-l border-cyan-900 pl-4 cursor-pointer">
                  {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                </button>
              </div>

              {/* AUDIO ELEMENT (HIDDEN) */}
              <audio 
                ref={audioRef} 
                src={TRACKS[currentTrack].url} 
                onEnded={nextTrack}
              />
            </div>

            {/* DECORATIVE SYSTEM LOG */}
            <div className="border border-cyan-900/50 bg-black/40 p-3 text-xs text-cyan-700 h-32 overflow-hidden flex flex-col justify-end">
              <p>&gt; INITIALIZING NEURAL LINK...</p>
              <p>&gt; UPLOADING GLITCH PROTOCOLS...</p>
              <p>&gt; AUDIO STREAM CONNECTED.</p>
              {gameOver && <p className="text-magenta-500">&gt; ERR: MEMORY CORRUPTION AT 0x00F4</p>}
              {isGameRunning && <p className="text-cyan-400">&gt; OVERRIDE ACCEPTED. EXECUTING...</p>}
              <p className="animate-pulse">_</p>
            </div>
          </div>

        </div>
      </div>
      
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
      `}</style>
    </div>
  );
}
