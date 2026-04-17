import React, { useState, useEffect, useRef, useCallback } from 'react';

const GRID_SIZE = 20;
const INITIAL_SPEED = 100;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };

const TRACKS = [
  { id: 1, title: '0x00A1_MEM_DUMP', artist: 'SYS.DAEMON', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: '0x00B2_CYCLE_FAULT', artist: 'ROOT_ACCESS', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: '0x00C3_NULL_ROUTINE', artist: 'KERNEL_PANIC', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

const generateFood = (snake: { x: number; y: number }[]) => {
  let newFood;
  while (true) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    if (!snake.some(s => s.x === newFood.x && s.y === newFood.y)) {
      break;
    }
  }
  return newFood;
};

export default function App() {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const directionRef = useRef(INITIAL_DIRECTION);
  const turnsQueue = useRef<{ x: number; y: number }[]>([]);

  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00';
    const m = Math.floor(time / 60);
    const s = Math.floor(time % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(e => console.error("Audio error:", e));
    }
    setIsPlaying(!isPlaying);
  };

  const skipForward = useCallback(() => {
    setCurrentTrackIndex(prev => (prev + 1) % TRACKS.length);
  }, []);

  const skipBack = () => {
    setCurrentTrackIndex(prev => (prev - 1 + TRACKS.length) % TRACKS.length);
  };

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(e => console.error("Audio error:", e));
    }
  }, [currentTrackIndex, isPlaying]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
      if (!gameStarted || gameOver) return;
      const lastPendingDir = turnsQueue.current.length > 0 
        ? turnsQueue.current[turnsQueue.current.length - 1] 
        : directionRef.current;
      let newDir = null;
      const key = e.key.toLowerCase();
      if ((key === 'arrowup' || key === 'w') && lastPendingDir.y !== 1) newDir = { x: 0, y: -1 };
      else if ((key === 'arrowdown' || key === 's') && lastPendingDir.y !== -1) newDir = { x: 0, y: 1 };
      else if ((key === 'arrowleft' || key === 'a') && lastPendingDir.x !== 1) newDir = { x: -1, y: 0 };
      else if ((key === 'arrowright' || key === 'd') && lastPendingDir.x !== -1) newDir = { x: 1, y: 0 };
      if (newDir) turnsQueue.current.push(newDir);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, gameOver]);

  const moveSnake = useCallback(() => {
    setSnake(prevSnake => {
      const head = prevSnake[0];
      const currentDir = turnsQueue.current.length > 0 ? turnsQueue.current.shift()! : directionRef.current;
      directionRef.current = currentDir;
      setDirection(currentDir);
      const newHead = { x: head.x + currentDir.x, y: head.y + currentDir.y };

      if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE || prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setGameOver(true);
        setHighScore(prev => Math.max(prev, score));
        return prevSnake;
      }
      const newSnake = [newHead, ...prevSnake];
      setFood(prevFood => {
        if (newHead.x === prevFood.x && newHead.y === prevFood.y) {
          setScore(s => s + 10);
          return generateFood(newSnake);
        } else {
          newSnake.pop();
          return prevFood;
        }
      });
      return newSnake;
    });
  }, [score]);

  useEffect(() => {
    if (!gameStarted || gameOver) return;
    const speed = Math.max(40, INITIAL_SPEED - Math.floor(score / 50) * 4);
    const interval = setInterval(moveSnake, speed);
    return () => clearInterval(interval);
  }, [gameStarted, gameOver, moveSnake, score]);

  const rebootGame = () => {
    setSnake(INITIAL_SNAKE);
    directionRef.current = INITIAL_DIRECTION;
    turnsQueue.current = [];
    setDirection(INITIAL_DIRECTION);
    setGameOver(false);
    setScore(0);
    setFood(generateFood(INITIAL_SNAKE));
    setGameStarted(true);
  };

  return (
    <div className="min-h-screen bg-black text-[#00FFFF] font-mono flex flex-col items-center justify-center p-4 relative overflow-hidden screen-tear selection:bg-[#FF00FF] selection:text-black">
      <div className="static-noise"></div>
      <div className="vhs-line"></div>
      <header className="absolute top-4 left-4 z-20 text-xs tracking-[0.2em] opacity-50 flex flex-col gap-1">
        <span className="glitch text-[#FF00FF]" data-text="REC //">REC //</span>
        <span className="glitch" data-text="SYS.VER.8.2.1">SYS.VER.8.2.1</span>
      </header>
      <div className="z-10 w-full max-w-5xl mx-auto flex flex-col lg:flex-row gap-8 items-start justify-center relative">
        <div className="w-full lg:w-[400px] bg-black border-[3px] border-[#FF00FF] p-6 flex flex-col relative uppercase block-shadow-magenta mt-8 lg:mt-0">
          <div className="absolute top-0 left-0 w-full h-8 bg-[#FF00FF] text-black font-bold flex items-center px-4" style={{marginTop: '-2px', marginLeft: '-2px', width: 'calc(100% + 4px)'}}>
            <span className="glitch" data-text="PROCESS_ID::9042 // AUDIO_STREAM">PROCESS_ID::9042 // AUDIO_STREAM</span>
          </div>
          <div className="mt-10 mb-2 text-2xl text-white break-all glitch font-bold" data-text={`TRACK: ${TRACKS[currentTrackIndex].title}`}>
            TRACK: {TRACKS[currentTrackIndex].title}
          </div>
          <div className="text-sm text-[#00FFFF] mb-8 bg-[#FF00FF]/20 px-2 py-1 inline-block border-l-4 border-[#00FFFF]">
            EXEC: {TRACKS[currentTrackIndex].artist}
          </div>
          <div className="w-full flex items-center gap-4 text-xl mb-8 font-bold">
            <span className="w-12 text-right">{formatTime(progress)}</span>
            <div className="flex-1 h-6 border-2 border-[#00FFFF] bg-black relative p-0.5">
              <div className="absolute top-0.5 left-0.5 bottom-0.5 bg-[#FF00FF] transition-all" style={{ width: `calc(${(progress / duration) * 100}% - 4px)` }} />
              <div className="absolute top-0 right-[20%] w-1 h-full bg-[#00FFFF] opacity-50"></div>
              <div className="absolute top-0 right-[40%] w-1 h-full bg-[#00FFFF] opacity-50"></div>
            </div>
            <span className="w-12">{formatTime(duration)}</span>
          </div>
          <div className="flex items-center justify-between border-t-[3px] border-[#00FFFF] pt-6">
            <button onClick={skipBack} className="hover:bg-[#FF00FF] hover:text-black px-4 py-2 border-2 border-transparent hover:border-[#00FFFF] transition-none text-xl font-bold bg-[#FF00FF]/10 cursor-pointer z-50 relative">[ &lt;&lt; ]</button>
            <button onClick={togglePlay} className="hover:bg-[#00FFFF] hover:text-black px-6 py-2 border-2 border-[#00FFFF] hover:border-[#FF00FF] transition-none font-black text-2xl bg-[#00FFFF]/20 cursor-pointer z-50 relative">
              {isPlaying ? 'PAUSE' : 'PLAY'}
            </button>
            <button onClick={skipForward} className="hover:bg-[#FF00FF] hover:text-black px-4 py-2 border-2 border-transparent hover:border-[#00FFFF] transition-none text-xl font-bold bg-[#FF00FF]/10 cursor-pointer z-50 relative">[ &gt;&gt; ]</button>
          </div>
          <audio ref={audioRef} src={TRACKS[currentTrackIndex].url} onEnded={skipForward} onTimeUpdate={() => setProgress(audioRef.current?.currentTime || 0)} onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)} />
        </div>
        <div className="flex flex-col items-center bg-black border-[3px] border-[#00FFFF] p-1 relative w-full max-w-[500px] block-shadow-cyan">
           <div className="absolute top-0 left-0 w-full h-8 bg-[#00FFFF] text-black font-bold flex justify-between items-center px-4" style={{marginTop: '-2px', marginLeft: '-2px', width: 'calc(100% + 4px)', zIndex: 10}}>
              <span className="glitch" data-text="APP.EXE // KERNEL">APP.EXE // KERNEL</span>
              <span className="animate-pulse">MEM_ALLOC</span>
           </div>
           <div className="mt-10 px-4 w-full flex justify-between items-end mb-4 border-b-2 border-[#FF00FF] border-dashed pb-2">
              <div className="text-xl">
                 <span className="text-white">STATUS: </span>
                 {gameOver ? (
                   <span className="text-[#FF00FF] glitch font-bold" data-text="CRITICAL_FAIL">CRITICAL_FAIL</span>
                 ) : gameStarted ? (
                   <span className="text-[#00FFFF] animate-pulse">RUNNING</span>
                 ) : (
                   <span className="text-[#00FFFF] opacity-50">IDLE</span>
                 )}
              </div>
              <div className="text-right text-lg">
                 <div>PEAK_LEAK: <span className="text-[#FF00FF] font-bold">{highScore}</span></div>
                 <div>CURR_LEAK: <span className="text-black bg-[#00FFFF] px-2 font-bold">{score}</span></div>
              </div>
           </div>
           <div className="relative p-1 bg-black border-2 border-[#FF00FF] mx-auto overflow-hidden">
             <div className="bg-black relative" style={{ width: GRID_SIZE * 20, height: GRID_SIZE * 20, display: 'grid', gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`, gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)` }}>
                <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#00FFFF 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
                <div className="bg-[#00FFFF] z-10" style={{ gridColumnStart: food.x + 1, gridRowStart: food.y + 1, boxShadow: '0 0 10px #00FFFF', animation: 'pulse 0.5s infinite alternate' }} />
                {snake.map((segment, index) => {
                  const isHead = index === 0;
                  return (
                    <div key={`${segment.x}-${segment.y}-${index}`} className={`${isHead ? 'bg-white z-30 opacity-100' : 'bg-[#FF00FF] z-20 opacity-80'} ${index % 2 === 0 && !isHead ? 'border-[1px] border-black' : ''}`} style={{ gridColumnStart: segment.x + 1, gridRowStart: segment.y + 1, transform: isHead ? 'scale(1.1)' : 'scale(0.9)' }} />
                  );
                })}
                {!gameStarted && !gameOver && (
                  <div className="absolute inset-0 bg-black/80 z-40 flex flex-col items-center justify-center p-4 border-2 border-[#00FFFF] m-2">
                     <div className="glitch text-3xl text-[#FF00FF] mb-6 text-center font-black" data-text="EXECUTE_ROOT?">EXECUTE_ROOT?</div>
                     <button onClick={rebootGame} className="px-8 py-3 text-2xl bg-[#FF00FF] text-black font-black hover:bg-[#00FFFF] hover:text-black cursor-pointer transition-none relative z-50">
                       [ CONFIRM ]
                     </button>
                  </div>
                )}
                {gameOver && (
                   <div className="absolute inset-0 bg-black/90 z-50 flex flex-col items-center justify-center p-4 border-4 border-[#FF00FF] m-2">
                     <div className="glitch text-5xl text-[#00FFFF] mb-2 font-black" data-text="FATAL_ERR">FATAL_ERR</div>
                     <div className="text-[#FF00FF] mb-8 bg-black/50 p-2 font-bold text-center">0x0000000_CORE_DUMP<br/>--<br/>LEAK VOLUME: {score}</div>
                     <button onClick={rebootGame} className="px-8 py-3 text-2xl bg-[#00FFFF] text-black font-bold hover:bg-[#FF00FF] cursor-pointer transition-none relative z-50">
                       [ REBOOT_SEQ ]
                     </button>
                   </div>
                )}
             </div>
           </div>
           <div className="w-full mt-6 mb-2 text-center text-sm font-bold tracking-[0.3em] text-[#00FFFF] opacity-80 border-t-2 border-[#FF00FF] border-dashed pt-4">
             [W] [A] [S] [D]  --  AVOID_SELF_OVERWRITE
           </div>
        </div>
      </div>
    </div>
  );
}
