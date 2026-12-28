import React, { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Film,
  Download,
  Volume2,
  VolumeX,
  Sparkles,
  Check,
  Edit3,
  Mic,
  MicOff,
} from "lucide-react";
import { AnimeSceneClient, AnimeStoryboardClient } from "../services/geminiService";

interface AnimeVideoStudioProps {
  storyboard: AnimeStoryboardClient;
  onUpdateStoryboard: (next: AnimeStoryboardClient) => void;
  onNotify?: (message: string, type?: "success" | "error" | "info") => void;
}

const TOTAL_DURATION = 60; // 1 minute (4 scenes x 15s)
const SCENE_DURATION = 15;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

function createParticles(count: number): Particle[] {
  return Array.from({ length: count }, (_, i) => ({
    x: (i * 97) % 1280,
    y: (i * 173) % 720,
    vx: ((i % 7) - 3) * 0.6,
    vy: 0.8 + (i % 5) * 0.55,
    size: 2 + (i % 6),
    alpha: 0.35 + ((i % 5) * 0.12),
    phase: i * 0.7,
  }));
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function drawAnimeFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  storyboard: AnimeStoryboardClient,
  particles: Particle[]
) {
  const clampedTime = Math.max(0, Math.min(TOTAL_DURATION - 0.01, timeSec));
  const sceneIdx = Math.min(
    storyboard.scenes.length - 1,
    Math.floor(clampedTime / SCENE_DURATION)
  );
  const scene = storyboard.scenes[sceneIdx] || storyboard.scenes[0];
  if (!scene) return;

  const localTime = clampedTime - sceneIdx * SCENE_DURATION;
  const localProgress = localTime / SCENE_DURATION;

  ctx.save();
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  if (scene.cameraMotion === "zoom_in") {
    scale = 1 + localProgress * 0.12;
  } else if (scene.cameraMotion === "pan_left") {
    scale = 1.08;
    offsetX = -localProgress * 55;
  } else if (scene.cameraMotion === "float_up") {
    scale = 1.06;
    offsetY = -localProgress * 30;
  } else {
    scale = 1.03 + Math.sin(localTime * 6) * 0.015;
  }

  ctx.translate(w / 2 + offsetX, h / 2 + offsetY);
  ctx.scale(scale, scale);
  ctx.translate(-w / 2, -h / 2);

  // 1. Sky / Backdrop by mood
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (scene.mood === "cyberpunk_tokyo") {
    skyGrad.addColorStop(0, "#09061a");
    skyGrad.addColorStop(0.55, "#1e1142");
    skyGrad.addColorStop(1, "#4c1d95");
  } else if (scene.mood === "sakura_sunset") {
    skyGrad.addColorStop(0, "#1f1035");
    skyGrad.addColorStop(0.45, "#9d174d");
    skyGrad.addColorStop(0.85, "#f97316");
    skyGrad.addColorStop(1, "#fde047");
  } else if (scene.mood === "shonen_lightning") {
    skyGrad.addColorStop(0, "#050b1f");
    skyGrad.addColorStop(0.5, "#0f2859");
    skyGrad.addColorStop(1, "#1d4ed8");
  } else {
    skyGrad.addColorStop(0, "#020617");
    skyGrad.addColorStop(0.6, "#0b1938");
    skyGrad.addColorStop(1, "#0e7490");
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-60, -60, w + 120, h + 120);

  // 2. Celestial body
  if (scene.mood === "sakura_sunset") {
    const sunGrad = ctx.createRadialGradient(w * 0.52, h * 0.52, 20, w * 0.52, h * 0.52, 190);
    sunGrad.addColorStop(0, "rgba(254, 240, 138, 0.95)");
    sunGrad.addColorStop(0.6, "rgba(251, 146, 60, 0.55)");
    sunGrad.addColorStop(1, "rgba(249, 115, 22, 0)");
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(w * 0.52, h * 0.52, 190, 0, Math.PI * 2);
    ctx.fill();
  } else if (scene.mood === "cyberpunk_tokyo") {
    ctx.fillStyle = "rgba(224, 231, 255, 0.9)";
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.24, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(192, 132, 252, 0.2)";
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.24, 110, 0, Math.PI * 2);
    ctx.fill();
  } else if (scene.mood === "mecha_orbit") {
    ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 1.45, h * 1.02, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // 3. Scenery Layers
  if (scene.mood === "cyberpunk_tokyo") {
    const buildings = [
      { x: 40, bw: 95, bh: 260, neon: "#22d3ee" },
      { x: 150, bw: 120, bh: 340, neon: "#f472b6" },
      { x: 290, bw: 80, bh: 220, neon: "#a855f7" },
      { x: 390, bw: 140, bh: 390, neon: "#22d3ee" },
      { x: 560, bw: 95, bh: 270, neon: "#f472b6" },
      { x: 680, bw: 130, bh: 350, neon: "#38bdf8" },
      { x: 840, bw: 110, bh: 310, neon: "#ec4899" },
      { x: 980, bw: 145, bh: 410, neon: "#22d3ee" },
      { x: 1140, bw: 110, bh: 280, neon: "#c084fc" },
    ];
    for (const b of buildings) {
      const topY = h - b.bh - 60;
      ctx.fillStyle = "#090916";
      ctx.fillRect(b.x, topY, b.bw, b.bh + 120);
      ctx.strokeStyle = b.neon;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x + 2, topY + 2, b.bw - 4, b.bh);
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = b.neon;
      for (let wy = topY + 22; wy < h - 100; wy += 26) {
        for (let wx = b.x + 14; wx < b.x + b.bw - 18; wx += 22) {
          if ((wx + wy) % 3 !== 0) {
            ctx.fillRect(wx, wy, 10, 12);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
  } else if (scene.mood === "sakura_sunset") {
    ctx.fillStyle = "#2e1035";
    ctx.beginPath();
    ctx.moveTo(0, h - 140);
    ctx.lineTo(260, h - 240);
    ctx.lineTo(520, h - 180);
    ctx.lineTo(740, h - 350);
    ctx.lineTo(960, h - 190);
    ctx.lineTo(1280, h - 230);
    ctx.lineTo(1280, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#1a081e";
    ctx.fillRect(920, h - 280, 18, 220);
    ctx.fillRect(1040, h - 280, 18, 220);
    ctx.fillRect(890, h - 285, 198, 20);
    ctx.fillRect(905, h - 245, 168, 12);
  } else if (scene.mood === "shonen_lightning") {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.46);
    for (let i = 0; i < 42; i++) {
      const ang = (i / 42) * Math.PI * 2 + timeSec * 0.35;
      const innerR = 190 + ((i * 23 + Math.floor(timeSec * 12)) % 80);
      ctx.strokeStyle = i % 3 === 0 ? "rgba(250, 204, 21, 0.35)" : "rgba(147, 197, 253, 0.25)";
      ctx.lineWidth = i % 4 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * innerR, Math.sin(ang) * innerR);
      ctx.lineTo(Math.cos(ang) * 900, Math.sin(ang) * 900);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Anime Protagonist Silhouette
  const heroX = w * 0.28 + Math.sin(timeSec * 1.4) * 14;
  const heroY = h * 0.56 + Math.cos(timeSec * 2.2) * 8;
  const auraColor =
    scene.mood === "cyberpunk_tokyo"
      ? "#22d3ee"
      : scene.mood === "sakura_sunset"
      ? "#fb7185"
      : scene.mood === "shonen_lightning"
      ? "#facc15"
      : "#38bdf8";

  const aura = ctx.createRadialGradient(heroX, heroY, 10, heroX, heroY, 150);
  aura.addColorStop(0, `${auraColor}55`);
  aura.addColorStop(1, `${auraColor}00`);
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(heroX, heroY, 150, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = auraColor;
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(heroX - 10, heroY + 12);
  ctx.bezierCurveTo(
    heroX - 95,
    heroY - 10 + Math.sin(timeSec * 5) * 26,
    heroX - 170,
    heroY + 30 + Math.cos(timeSec * 4.5) * 24,
    heroX - 245,
    heroY + Math.sin(timeSec * 6) * 32
  );
  ctx.stroke();

  ctx.fillStyle = "#09090b";
  ctx.beginPath();
  ctx.moveTo(heroX - 42, h);
  ctx.lineTo(heroX - 26, heroY + 12);
  ctx.lineTo(heroX + 34, heroY + 12);
  ctx.lineTo(heroX + 54, h);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.arc(heroX + 4, heroY - 26, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(heroX - 28, heroY - 28);
  ctx.lineTo(heroX - 44, heroY - 52);
  ctx.lineTo(heroX - 14, heroY - 48);
  ctx.lineTo(heroX - 18, heroY - 70);
  ctx.lineTo(heroX + 10, heroY - 54);
  ctx.lineTo(heroX + 28, heroY - 68);
  ctx.lineTo(heroX + 32, heroY - 36);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = auraColor;
  ctx.fillRect(heroX + 12, heroY - 30, 12, 4);

  // 5. Atmospheric Particles
  for (const p of particles) {
    const px = ((p.x + timeSec * p.vx * 45) % w + w) % w;
    const py = ((p.y + timeSec * p.vy * 60) % h + h) % h;
    ctx.globalAlpha = p.alpha;
    if (scene.mood === "sakura_sunset") {
      ctx.fillStyle = "#fda4af";
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(timeSec * 2 + p.phase);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.6, p.size * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (scene.mood === "cyberpunk_tokyo") {
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 4, py + 18);
      ctx.stroke();
    } else {
      ctx.fillStyle = auraColor;
      ctx.beginPath();
      ctx.arc(px, py, p.size * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // 6. Cinematic Letterbox Bars
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, w, 64);
  ctx.fillRect(0, h - 116, w, 116);

  // 7. Top Brand + Commercial Scene HUD
  const brandBadge = (storyboard.brandName || storyboard.episodeTitle).toUpperCase();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = "bold 16px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText(`${brandBadge} // ${storyboard.episodeTitle.toUpperCase()}`, 36, 40);
  ctx.fillStyle = auraColor;
  ctx.textAlign = "right";
  ctx.fillText(
    `ACT 0${sceneIdx + 1} • ${scene.timeRange} • ${scene.japaneseTag}`,
    w - 36,
    40
  );
  ctx.textAlign = "left";

  // 8. Commercial On-Screen Super (persistent top-right kinetic callout)
  if (scene.onScreenSuper) {
    ctx.save();
    ctx.font = "900 22px Inter, system-ui, sans-serif";
    const superText = scene.onScreenSuper.toUpperCase();
    const textW = Math.min(540, ctx.measureText(superText).width + 44);
    const boxX = w - textW - 36;
    const boxY = 86;
    ctx.fillStyle = "rgba(9, 9, 11, 0.78)";
    ctx.fillRect(boxX, boxY, textW, 48);
    ctx.fillStyle = auraColor;
    ctx.fillRect(boxX, boxY, 6, 48);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(superText, boxX + 22, boxY + 31, textW - 36);
    ctx.restore();
  }

  // 9. Act Opening Title Card Overlay (first 2.2s of each 15s scene)
  if (localTime < 2.2) {
    const fade = localTime < 0.35 ? localTime / 0.35 : localTime > 1.75 ? (2.2 - localTime) / 0.45 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, fade));
    ctx.fillStyle = "rgba(9, 9, 11, 0.74)";
    ctx.fillRect(w * 0.5 - 320, h * 0.34, 640, 120);
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.5 - 320, h * 0.34, 640, 120);

    ctx.fillStyle = auraColor;
    ctx.font = "bold 15px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(`ACT ${scene.sceneNumber} // ${scene.japaneseTag}`, w * 0.5, h * 0.34 + 42);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px Inter, system-ui, sans-serif";
    ctx.fillText(scene.title, w * 0.5, h * 0.34 + 86);
    ctx.restore();
    ctx.textAlign = "left";
  }

  // 10. Final 5-second Commercial CTA End Card (0:55 - 1:00)
  if (clampedTime >= 55) {
    const ctaText = scene.ctaText || storyboard.ctaLabel || "Get Started Today";
    ctx.save();
    ctx.fillStyle = "rgba(9, 9, 11, 0.85)";
    ctx.fillRect(w * 0.5 - 290, h * 0.56, 580, 96);
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(w * 0.5 - 290, h * 0.56, 580, 96);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 26px Inter, system-ui, sans-serif";
    ctx.fillText(brandBadge, w * 0.5, h * 0.56 + 38);
    ctx.fillStyle = auraColor;
    ctx.font = "bold 18px Inter, system-ui, sans-serif";
    ctx.fillText(`▶  ${ctaText.toUpperCase()}`, w * 0.5, h * 0.56 + 72);
    ctx.restore();
    ctx.textAlign = "left";
  }

  // 11. Bottom Synced Subtitles / Voiceover
  ctx.font = "bold 25px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  const lines = wrapLines(ctx, scene.caption, w - 160);
  const startY = h - 78 - (lines.length - 1) * 14;
  lines.forEach((line, idx) => {
    const ly = startY + idx * 32;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#000000";
    ctx.strokeText(line, w / 2, ly);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(line, w / 2, ly);
  });
  ctx.textAlign = "left";
}

export const AnimeVideoStudio: React.FC<AnimeVideoStudioProps> = ({
  storyboard,
  onUpdateStoryboard,
  onNotify,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>(createParticles(55));
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [voiceoverEnabled, setVoiceoverEnabled] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [editingSceneIdx, setEditingSceneIdx] = useState<number | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioTimerRef = useRef<number | null>(null);
  const exportAbortRef = useRef(false);
  const lastSpokenSceneRef = useRef<number>(-1);

  const activeSceneIdx = Math.min(
    storyboard.scenes.length - 1,
    Math.floor(Math.min(TOTAL_DURATION - 0.01, currentTime) / SCENE_DURATION)
  );

  // Playback animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      setCurrentTime((prev) => {
        const next = isPlaying ? (prev + dt >= TOTAL_DURATION ? 0 : prev + dt) : prev;
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            drawAnimeFrame(ctx, canvas.width, canvas.height, next, storyboard, particlesRef.current);
          }
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, storyboard]);

  // Optional Browser SpeechSynthesis Voiceover synced to scene changes
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (!voiceoverEnabled || !isPlaying) {
      window.speechSynthesis.cancel();
      lastSpokenSceneRef.current = -1;
      return;
    }

    if (lastSpokenSceneRef.current !== activeSceneIdx) {
      lastSpokenSceneRef.current = activeSceneIdx;
      const scene = storyboard.scenes[activeSceneIdx];
      if (scene?.caption) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(scene.caption);
        utter.rate = 1.02;
        utter.pitch = 1.0;
        window.speechSynthesis.speak(utter);
      }
    }
  }, [voiceoverEnabled, isPlaying, activeSceneIdx, storyboard.scenes]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Optional Web Audio anime synth pulse
  useEffect(() => {
    if (!audioEnabled || !isPlaying) {
      if (audioTimerRef.current) {
        window.clearInterval(audioTimerRef.current);
        audioTimerRef.current = null;
      }
      return;
    }

    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtor();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const notes = [261.63, 329.63, 392.0, 493.88, 523.25, 392.0];
    let step = 0;
    const playNote = () => {
      if (!audioCtxRef.current) return;
      const now = audioCtxRef.current.currentTime;
      const osc = audioCtxRef.current.createOscillator();
      const gain = audioCtxRef.current.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(notes[step % notes.length], now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(gain);
      gain.connect(audioCtxRef.current.destination);
      osc.start(now);
      osc.stop(now + 0.5);
      step += 1;
    };

    playNote();
    audioTimerRef.current = window.setInterval(playNote, 480);

    return () => {
      if (audioTimerRef.current) {
        window.clearInterval(audioTimerRef.current);
        audioTimerRef.current = null;
      }
    };
  }, [audioEnabled, isPlaying]);

  const formatTime = (sec: number) => {
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem.toString().padStart(2, "0")}`;
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === "undefined" || !canvas.captureStream) {
      onNotify?.("Your browser does not support WebM video recording.", "error");
      return;
    }

    setIsExporting(true);
    exportAbortRef.current = false;
    setExportProgress(0);
    setCurrentTime(0);
    setIsPlaying(true);

    const stream = canvas.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: Blob[] = [];

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      setIsExporting(false);
      if (exportAbortRef.current) {
        onNotify?.("Video export cancelled.", "info");
        return;
      }
      const blob = new Blob(chunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${storyboard.episodeTitle.toLowerCase().replace(/\s+/g, "-")}-commercial-1min.webm`;
      a.click();
      URL.revokeObjectURL(url);
      onNotify?.("1-minute commercial video (.webm) downloaded!", "success");
    };

    recorder.start(500);
    onNotify?.("Recording 1-minute commercial reel...", "info");

    const startMs = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = (performance.now() - startMs) / 1000;
      setExportProgress(Math.min(100, Math.round((elapsed / TOTAL_DURATION) * 100)));
      if (exportAbortRef.current || elapsed >= TOTAL_DURATION) {
        window.clearInterval(timer);
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      }
    }, 250);
  };

  const updateSceneField = (idx: number, patch: Partial<AnimeSceneClient>) => {
    const updatedScenes = storyboard.scenes.map((sc, i) => (i === idx ? { ...sc, ...patch } : sc));
    onUpdateStoryboard({ ...storyboard, scenes: updatedScenes });
  };

  return (
    <div className="space-y-5">
      {/* Player Frame */}
      <div className="bg-black border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="aspect-video w-full relative">
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            className="w-full h-full object-contain block"
          />
          {isExporting && (
            <div className="absolute top-4 right-4 px-3 py-1.5 bg-red-600/90 text-white rounded-full text-xs font-bold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-white animate-ping" />
              Recording 1:00 Commercial • {exportProgress}%
              <button
                type="button"
                onClick={() => {
                  exportAbortRef.current = true;
                }}
                className="ml-1 underline"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Controls Bar */}
        <div className="p-4 bg-zinc-900 border-t border-zinc-800 space-y-3">
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono text-zinc-400 w-10">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={TOTAL_DURATION - 0.1}
              step={0.1}
              value={currentTime}
              onChange={(e) => setCurrentTime(Number(e.target.value))}
              className="flex-1 accent-purple-500 cursor-pointer"
            />
            <span className="text-[11px] font-mono text-zinc-400 w-10 text-right">1:00</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="px-3.5 py-2 bg-purple-500 hover:bg-purple-400 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                {isPlaying ? "Pause" : "Play 1:00 Ad"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentTime(0);
                  setIsPlaying(true);
                  lastSpokenSceneRef.current = -1;
                }}
                className="p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl transition-all"
                title="Restart"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setAudioEnabled((a) => !a)}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                  audioEnabled
                    ? "bg-purple-500/20 border-purple-500/40 text-purple-300"
                    : "bg-zinc-800 border-zinc-700 text-zinc-400"
                }`}
              >
                {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                Music
              </button>
              <button
                type="button"
                onClick={() => setVoiceoverEnabled((v) => !v)}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                  voiceoverEnabled
                    ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                    : "bg-zinc-800 border-zinc-700 text-zinc-400"
                }`}
              >
                {voiceoverEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                Voiceover
              </button>
            </div>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportVideo}
              className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              {isExporting ? `Recording ${exportProgress}%` : "Export 1-Min Ad (.webm)"}
            </button>
          </div>
        </div>
      </div>

      {/* 4-Act Commercial Storyboard */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Film className="w-4 h-4 text-purple-400" />
            4-Act 60s Commercial Beat Sheet
          </h4>
          <span className="text-[11px] text-zinc-500 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            {storyboard.animeStyle}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {storyboard.scenes.map((scene, idx) => {
            const isActive = idx === activeSceneIdx;
            const isEditing = editingSceneIdx === idx;
            return (
              <div
                key={scene.sceneNumber + idx}
                className={`p-4 rounded-2xl border transition-all space-y-2 ${
                  isActive
                    ? "bg-purple-500/10 border-purple-500/40"
                    : "bg-zinc-900/70 border-zinc-800 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentTime(idx * SCENE_DURATION + 0.05);
                      setIsPlaying(true);
                    }}
                    className="text-left flex items-center gap-2"
                  >
                    <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-[10px] font-mono font-bold text-purple-400">
                      {scene.timeRange}
                    </span>
                    <span className="text-xs font-bold text-white">{scene.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingSceneIdx(isEditing ? null : idx)}
                    className="p-1.5 rounded-lg bg-zinc-950 text-zinc-400 hover:text-white"
                    title="Edit beat"
                  >
                    {isEditing ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Edit3 className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {isEditing ? (
                  <div className="space-y-2 pt-1">
                    <input
                      type="text"
                      value={scene.title}
                      onChange={(e) => updateSceneField(idx, { title: e.target.value })}
                      placeholder="Scene Title"
                      className="w-full px-2.5 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-white"
                    />
                    <input
                      type="text"
                      value={scene.onScreenSuper || ""}
                      onChange={(e) => updateSceneField(idx, { onScreenSuper: e.target.value })}
                      placeholder="On-screen kinetic headline..."
                      className="w-full px-2.5 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-white"
                    />
                    <textarea
                      rows={2}
                      value={scene.caption}
                      onChange={(e) => updateSceneField(idx, { caption: e.target.value })}
                      placeholder="Voiceover / Subtitle script..."
                      className="w-full px-2.5 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-white resize-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={scene.mood}
                        onChange={(e) =>
                          updateSceneField(idx, {
                            mood: e.target.value as AnimeSceneClient["mood"],
                          })
                        }
                        className="px-2 py-1 bg-zinc-950 border border-zinc-800 rounded-lg text-[11px] text-white"
                      >
                        <option value="cyberpunk_tokyo">Cyberpunk Tokyo</option>
                        <option value="sakura_sunset">Sakura Sunset</option>
                        <option value="shonen_lightning">Shonen Lightning</option>
                        <option value="mecha_orbit">Mecha Orbit</option>
                      </select>
                      <select
                        value={scene.cameraMotion}
                        onChange={(e) =>
                          updateSceneField(idx, {
                            cameraMotion: e.target.value as AnimeSceneClient["cameraMotion"],
                          })
                        }
                        className="px-2 py-1 bg-zinc-950 border border-zinc-800 rounded-lg text-[11px] text-white"
                      >
                        <option value="zoom_in">Zoom In</option>
                        <option value="pan_left">Pan Left</option>
                        <option value="speed_lines">Speed Burst</option>
                        <option value="float_up">Float Up</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <>
                    {scene.onScreenSuper && (
                      <div className="inline-block px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-[10px] font-bold text-emerald-400">
                        SUPER: {scene.onScreenSuper}
                      </div>
                    )}
                    <p className="text-[11px] text-zinc-400 italic">{scene.visualDirection}</p>
                    <p className="text-xs text-zinc-200 leading-relaxed">"{scene.caption}"</p>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
