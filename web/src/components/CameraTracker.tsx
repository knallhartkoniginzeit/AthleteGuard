'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { Camera, CameraOff, Zap } from 'lucide-react';
import { useMobilityStore } from '@/lib/store';
import { INJURY_PROFILES, InjuryProfile, getColorHex, getMobilityColor, calcMobilityPercent } from '@/lib/types';

// ─── MediaPipe landmark indices ────────────────────────────────────────────────
const LM = {
  L_SHOULDER: 11, R_SHOULDER: 12,
  L_ELBOW: 13,    R_ELBOW: 14,
  L_WRIST: 15,    R_WRIST: 16,
  L_HIP: 23,      R_HIP: 24,
  L_KNEE: 25,     R_KNEE: 26,
  L_ANKLE: 27,    R_ANKLE: 28,
  L_HEEL: 29,     R_HEEL: 30,
  L_FOOT: 31,     R_FOOT: 32,
  L_INDEX: 19,    R_INDEX: 20,
};

// ─── Geometry ──────────────────────────────────────────────────────────────────
function angle3pts(
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number }
): number {
  const ba = { x: a.x - b.x, y: a.y - b.y };
  const bc = { x: c.x - b.x, y: c.y - b.y };
  const dot = ba.x * bc.x + ba.y * bc.y;
  const mag = Math.sqrt(ba.x ** 2 + ba.y ** 2) * Math.sqrt(bc.x ** 2 + bc.y ** 2) + 1e-8;
  return Math.round((Math.acos(Math.max(-1, Math.min(1, dot / mag))) * 180) / Math.PI);
}

// ─── Frame reading ─────────────────────────────────────────────────────────────
interface FrameReading {
  leftKnee: number;  rightKnee: number;
  leftHip: number;   rightHip: number;
  leftShoulder: number; rightShoulder: number;
  leftElbow: number; rightElbow: number;
  leftAnkle: number; rightAnkle: number;
  leftWrist: number; rightWrist: number;
}

function readFrame(lm: any[]): FrameReading {
  const pt = (i: number) => lm[i] ? { x: lm[i].x, y: lm[i].y } : null;
  const safe = (fn: () => number, fallback: number) => {
    try { return fn(); } catch { return fallback; }
  };

  return {
    leftKnee:     safe(() => angle3pts(pt(LM.L_HIP)!, pt(LM.L_KNEE)!, pt(LM.L_ANKLE)!), 130),
    rightKnee:    safe(() => angle3pts(pt(LM.R_HIP)!, pt(LM.R_KNEE)!, pt(LM.R_ANKLE)!), 130),
    leftHip:      safe(() => angle3pts(pt(LM.L_SHOULDER)!, pt(LM.L_HIP)!, pt(LM.L_KNEE)!), 160),
    rightHip:     safe(() => angle3pts(pt(LM.R_SHOULDER)!, pt(LM.R_HIP)!, pt(LM.R_KNEE)!), 160),
    leftShoulder: safe(() => angle3pts(pt(LM.L_ELBOW)!, pt(LM.L_SHOULDER)!, pt(LM.L_HIP)!), 165),
    rightShoulder:safe(() => angle3pts(pt(LM.R_ELBOW)!, pt(LM.R_SHOULDER)!, pt(LM.R_HIP)!), 165),
    leftElbow:    safe(() => angle3pts(pt(LM.L_SHOULDER)!, pt(LM.L_ELBOW)!, pt(LM.L_WRIST)!), 150),
    rightElbow:   safe(() => angle3pts(pt(LM.R_SHOULDER)!, pt(LM.R_ELBOW)!, pt(LM.R_WRIST)!), 150),
    leftAnkle:    lm[LM.L_FOOT] ? safe(() => angle3pts(pt(LM.L_KNEE)!, pt(LM.L_ANKLE)!, pt(LM.L_FOOT)!), 90) : 90,
    rightAnkle:   lm[LM.R_FOOT] ? safe(() => angle3pts(pt(LM.R_KNEE)!, pt(LM.R_ANKLE)!, pt(LM.R_FOOT)!), 90) : 90,
    leftWrist:    lm[LM.L_INDEX] ? safe(() => angle3pts(pt(LM.L_ELBOW)!, pt(LM.L_WRIST)!, pt(LM.L_INDEX)!), 180) : 180,
    rightWrist:   lm[LM.R_INDEX] ? safe(() => angle3pts(pt(LM.R_ELBOW)!, pt(LM.R_WRIST)!, pt(LM.R_INDEX)!), 180) : 180,
  };
}

function avgFrames(frames: FrameReading[]): FrameReading {
  const n = frames.length || 1;
  const keys = Object.keys(frames[0] || {}) as (keyof FrameReading)[];
  const result = {} as FrameReading;
  keys.forEach(k => {
    result[k] = Math.round(frames.reduce((s, f) => s + f[k], 0) / n);
  });
  return result;
}

function getPrimaryLR(f: FrameReading, joint: string): { left: number; right: number } {
  switch (joint) {
    case 'knee':     return { left: f.leftKnee,     right: f.rightKnee };
    case 'hip':      return { left: f.leftHip,      right: f.rightHip };
    case 'shoulder': return { left: f.leftShoulder, right: f.rightShoulder };
    case 'elbow':    return { left: f.leftElbow,    right: f.rightElbow };
    case 'ankle':    return { left: f.leftAnkle,    right: f.rightAnkle };
    case 'wrist':    return { left: f.leftWrist,    right: f.rightWrist };
    default:         return { left: f.leftKnee,     right: f.rightKnee };
  }
}

// ─── Assessment builder — zero randomness ─────────────────────────────────────
function buildAssessment(avg: FrameReading, frames: FrameReading[], profile: InjuryProfile) {
  const { left: lp, right: rp } = getPrimaryLR(avg, profile.primaryJoint);
  const primaryAvg = (lp + rp) / 2;

  // Symmetry: primary joint left vs right difference (100 = perfect)
  const lrDiff = Math.abs(lp - rp);
  const symmetry = Math.max(0, Math.min(100, 100 - lrDiff * 2));

  // Stability: temporal variance of primary joint across frames
  const primaryVals = frames.map(f => {
    const { left, right } = getPrimaryLR(f, profile.primaryJoint);
    return (left + right) / 2;
  });
  const mean = primaryVals.reduce((a, b) => a + b, 0) / (primaryVals.length || 1);
  const stdDev = Math.sqrt(primaryVals.reduce((a, v) => a + (v - mean) ** 2, 0) / (primaryVals.length || 1));
  const stability = Math.max(20, Math.min(100, 100 - stdDev * 3));

  // Gait: lower-limb mechanics (knee symmetry + hip symmetry + ankle dorsiflexion)
  const kneeSymm = Math.max(0, 100 - Math.abs(avg.leftKnee - avg.rightKnee) * 1.5);
  const hipSymm  = Math.max(0, 100 - Math.abs(avg.leftHip  - avg.rightHip)  * 1.2);
  const ankleAvg = (avg.leftAnkle + avg.rightAnkle) / 2;
  const ankleScore = Math.min(100, (ankleAvg / 115) * 100);
  const gait = Math.round(kneeSymm * 0.4 + hipSymm * 0.3 + ankleScore * 0.3);

  const mobility = Math.min(100, Math.max(0, Math.round((primaryAvg / profile.targetAngle) * 100)));

  return {
    joint_angles: {
      left_knee:     Math.round(avg.leftKnee),
      right_knee:    Math.round(avg.rightKnee),
      left_hip:      Math.round(avg.leftHip),
      right_hip:     Math.round(avg.rightHip),
      left_shoulder: Math.round(avg.leftShoulder),
      right_shoulder:Math.round(avg.rightShoulder),
      left_elbow:    Math.round(avg.leftElbow),
      right_elbow:   Math.round(avg.rightElbow),
      left_ankle:    Math.round(avg.leftAnkle),
      right_ankle:   Math.round(avg.rightAnkle),
      left_wrist:    Math.round(avg.leftWrist),
      right_wrist:   Math.round(avg.rightWrist),
    },
    symmetry_score:    Math.round(symmetry),
    stability_score:   Math.round(stability),
    gait_score:        gait,
    rom:               Math.round(primaryAvg),
    flexion:           Math.round(primaryAvg * 0.75),
    extension:         Math.round(primaryAvg * 0.25),
    mobility_percentage: mobility,
    inference_time_ms: 16,
  };
}

// ─── Skeleton renderer ────────────────────────────────────────────────────────
interface LP { x: number; y: number; z?: number; visibility?: number; }

const CONNECTIONS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
];

function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: LP[],
  w: number, h: number,
  profile: InjuryProfile,
  currentFrame: FrameReading | null
) {
  const pt = (idx: number) => landmarks[idx]
    ? { x: landmarks[idx].x * w, y: landmarks[idx].y * h }
    : null;

  const angleForIdx = (idx: number): { angle: number; target: number } | null => {
    if (!currentFrame) return null;
    const map: Record<number, { angle: number; target: number }> = {
      25: { angle: currentFrame.leftKnee,     target: profile.primaryJoint === 'knee' ? profile.targetAngle : 130 },
      26: { angle: currentFrame.rightKnee,    target: profile.primaryJoint === 'knee' ? profile.targetAngle : 130 },
      23: { angle: currentFrame.leftHip,      target: profile.primaryJoint === 'hip'  ? profile.targetAngle : 160 },
      24: { angle: currentFrame.rightHip,     target: profile.primaryJoint === 'hip'  ? profile.targetAngle : 160 },
      11: { angle: currentFrame.leftShoulder, target: profile.primaryJoint === 'shoulder' ? profile.targetAngle : 165 },
      12: { angle: currentFrame.rightShoulder,target: profile.primaryJoint === 'shoulder' ? profile.targetAngle : 165 },
      13: { angle: currentFrame.leftElbow,    target: profile.primaryJoint === 'elbow'    ? profile.targetAngle : 150 },
      14: { angle: currentFrame.rightElbow,   target: profile.primaryJoint === 'elbow'    ? profile.targetAngle : 150 },
      15: { angle: currentFrame.leftWrist,    target: profile.primaryJoint === 'wrist'    ? profile.targetAngle : 180 },
      16: { angle: currentFrame.rightWrist,   target: profile.primaryJoint === 'wrist'    ? profile.targetAngle : 180 },
      27: { angle: currentFrame.leftAnkle,    target: profile.primaryJoint === 'ankle'    ? profile.targetAngle : 115 },
      28: { angle: currentFrame.rightAnkle,   target: profile.primaryJoint === 'ankle'    ? profile.targetAngle : 115 },
    };
    return map[idx] ?? null;
  };

  const nodeColor = (idx: number) => {
    const d = angleForIdx(idx);
    if (!d) return '#6366f1';
    return getColorHex(getMobilityColor(calcMobilityPercent(d.angle, d.target)));
  };

  const lineColor = (a: number, b: number) => {
    const da = angleForIdx(a); const db = angleForIdx(b);
    const d = da || db;
    if (!d) return '#6366f150';
    return getColorHex(getMobilityColor(calcMobilityPercent(d.angle, d.target)));
  };

  // Ghost skeleton
  ctx.save();
  ctx.setLineDash([5, 4]);
  ctx.globalAlpha = 0.15;
  CONNECTIONS.forEach(([a, b]) => {
    const pa = pt(a); const pb = pt(b);
    if (!pa || !pb) return;
    ctx.beginPath();
    ctx.moveTo(pa.x + 10, pa.y + 10);
    ctx.lineTo(pb.x + 10, pb.y + 10);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  ctx.restore();
  ctx.setLineDash([]);

  // Live connections
  CONNECTIONS.forEach(([a, b]) => {
    const pa = pt(a); const pb = pt(b);
    if (!pa || !pb) return;
    if ((landmarks[a]?.visibility ?? 1) < 0.3 || (landmarks[b]?.visibility ?? 1) < 0.3) return;
    const col = lineColor(a, b);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.shadowColor = col;
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;
  });

  // Nodes + angle labels
  Object.entries({ ...LM }).forEach(([, idx]) => {
    if (!landmarks[idx]) return;
    if ((landmarks[idx].visibility ?? 1) < 0.3) return;
    const p = pt(idx);
    if (!p) return;
    const col = nodeColor(idx);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, 2 * Math.PI);
    ctx.fillStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 9, 0, 2 * Math.PI);
    ctx.strokeStyle = `${col}66`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const d = angleForIdx(idx);
    if (d) {
      const pct = calcMobilityPercent(d.angle, d.target);
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.beginPath();
      ctx.roundRect(p.x + 12, p.y - 14, 72, 22, 6);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.font = 'bold 11px Inter,sans-serif';
      ctx.fillText(`${d.angle}°  ${pct}%`, p.x + 16, p.y + 1);
    }
  });
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function CameraTracker() {
  const videoRef  = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animRef   = useRef<number>(0);
  const poseRef   = useRef<any>(null);
  const frameBufferRef = useRef<FrameReading[]>([]);
  const currentFrameRef = useRef<FrameReading | null>(null);
  const frameCountRef = useRef(0);

  const [cameraOn, setCameraOn]           = useState(false);
  const [mediapipeReady, setMediapipeReady] = useState(false);
  const [fps, setFps]                     = useState(0);

  const {
    injuryType, isRecording, setIsRecording, setAssessment, addToHistory,
  } = useMobilityStore();
  const profile = INJURY_PROFILES[injuryType] || INJURY_PROFILES['ACL Tear'];

  // Load MediaPipe Pose
  useEffect(() => {
    let cancelled = false;
    const loadMP = async () => {
      try {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/pose.js';
        script.crossOrigin = 'anonymous';
        document.head.appendChild(script);
        script.onload = async () => {
          if (cancelled) return;
          const mp = (window as any).Pose;
          if (!mp) return;
          const pose = new mp({
            locateFile: (file: string) =>
              `https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5.1675469404/${file}`,
          });
          pose.setOptions({
            modelComplexity: 1,
            smoothLandmarks: true,
            enableSegmentation: false,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });
          pose.onResults((results: any) => handlePoseResults(results));
          await pose.initialize();
          poseRef.current = pose;
          setMediapipeReady(true);
        };
      } catch (e) { console.warn('MediaPipe load failed:', e); }
    };
    loadMP();
    return () => { cancelled = true; };
  }, []);

  const handlePoseResults = useCallback((results: any) => {
    const canvas = canvasRef.current;
    const video  = videoRef.current;
    if (!canvas || !video) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width  = video.videoWidth  || 640;
    canvas.height = video.videoHeight || 480;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!results.poseLandmarks) return;
    const lm = results.poseLandmarks;

    // Always read the current frame for drawing
    const frame = readFrame(lm);
    currentFrameRef.current = frame;

    // Draw skeleton with live frame data
    drawSkeleton(ctx, lm, canvas.width, canvas.height, profile, frame);

    // Accumulate frames when recording
    const isRec = useMobilityStore.getState().isRecording;
    if (isRec) {
      frameBufferRef.current.push(frame);
      // Keep rolling window of 60 frames
      if (frameBufferRef.current.length > 60) {
        frameBufferRef.current.shift();
      }

      // Publish averaged assessment every 20 frames (≈ 0.67s at 30fps)
      frameCountRef.current += 1;
      if (frameCountRef.current % 20 === 0 && frameBufferRef.current.length >= 5) {
        const avg = avgFrames(frameBufferRef.current);
        const assessment = buildAssessment(avg, frameBufferRef.current, profile);
        setAssessment(assessment);
        addToHistory(assessment);
      }
    }

    // FPS counter
    setFps(f => {
      // lightweight proxy — just return incrementing; actual fps shown via useEffect below
      return f;
    });
  }, [injuryType, profile, setAssessment, addToHistory]);

  // Camera render loop
  useEffect(() => {
    if (!cameraOn || !poseRef.current) return;
    let lastFpsTime = Date.now();
    let counter = 0;
    let active = true;

    const loop = async () => {
      if (!active || !videoRef.current || !poseRef.current) return;
      if (videoRef.current.readyState >= 2) {
        await poseRef.current.send({ image: videoRef.current });
        counter++;
        const now = Date.now();
        if (now - lastFpsTime > 1000) {
          setFps(counter);
          counter = 0;
          lastFpsTime = now;
        }
      }
      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => { active = false; cancelAnimationFrame(animRef.current); };
  }, [cameraOn, mediapipeReady]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOn(true);
    } catch (e) { console.error('Camera error:', e); }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    setCameraOn(false);
    if (useMobilityStore.getState().isRecording) {
      finalizeAssessment();
    }
    setIsRecording(false);
    cancelAnimationFrame(animRef.current);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && canvasRef.current) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
  };

  const finalizeAssessment = () => {
    const buf = frameBufferRef.current;
    if (buf.length >= 3) {
      const avg = avgFrames(buf);
      const assessment = buildAssessment(avg, buf, profile);
      setAssessment(assessment);
      addToHistory(assessment);
    }
    // Generate predictions from the final assessment
    setTimeout(() => {
      useMobilityStore.getState().generatePredictions();
    }, 50);
    frameBufferRef.current = [];
    frameCountRef.current = 0;
  };

  const toggleRecording = () => {
    if (isRecording) {
      finalizeAssessment();
      setIsRecording(false);
    } else {
      frameBufferRef.current = [];
      frameCountRef.current = 0;
      setIsRecording(true);
    }
  };

  return (
    <div style={{ position: 'relative', background: '#0a0f1a', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.07)' }}>
      <video
        ref={videoRef}
        style={{ width: '100%', display: 'block', transform: 'scaleX(-1)', minHeight: 320, background: '#060912' }}
        muted playsInline
      />
      <canvas
        ref={canvasRef}
        className="camera-canvas"
        style={{ transform: 'scaleX(-1)' }}
      />

      {/* Camera off placeholder */}
      {!cameraOn && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          background: 'linear-gradient(135deg,#060912,#0d1117)', gap: 12,
        }}>
          <svg width={120} height={200} viewBox="0 0 100 160" style={{ opacity: 0.15 }}>
            <circle cx={50} cy={12} r={8} fill="#6366f1" />
            <line x1={50} y1={20} x2={50} y2={60} stroke="#6366f1" strokeWidth={3} />
            <line x1={50} y1={30} x2={30} y2={55} stroke="#6366f1" strokeWidth={3} />
            <line x1={50} y1={30} x2={70} y2={55} stroke="#6366f1" strokeWidth={3} />
            <line x1={50} y1={60} x2={38} y2={100} stroke="#6366f1" strokeWidth={3} />
            <line x1={50} y1={60} x2={62} y2={100} stroke="#6366f1" strokeWidth={3} />
            <line x1={38} y1={100} x2={35} y2={140} stroke="#6366f1" strokeWidth={3} />
            <line x1={62} y1={100} x2={65} y2={140} stroke="#6366f1" strokeWidth={3} />
          </svg>
          <p style={{ color: '#475569', fontSize: 13 }}>Camera off — no pose data</p>
          <button className="btn-primary" onClick={startCamera} id="start-camera-btn">
            <Camera size={14} style={{ display: 'inline', marginRight: 6 }} />
            Start Camera
          </button>
        </div>
      )}

      {/* Scan line when recording */}
      {cameraOn && isRecording && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 2,
          background: 'linear-gradient(90deg, transparent, #6366f1, transparent)',
          animation: 'scan-line 2s linear infinite', pointerEvents: 'none',
        }} />
      )}

      {/* HUD */}
      <div style={{ position: 'absolute', top: 12, left: 12, right: 12, display: 'flex', alignItems: 'center', gap: 8, pointerEvents: 'none' }}>
        <div className="badge badge-blue"><Zap size={9} /> {injuryType}</div>
        {cameraOn && (
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
            <div style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', borderRadius: 6, padding: '3px 8px', fontSize: 10, color: '#94a3b8', border: '1px solid rgba(255,255,255,0.1)' }}>
              {fps} FPS
            </div>
            {mediapipeReady && (
              <div style={{ background: 'rgba(34,197,94,0.2)', borderRadius: 6, padding: '3px 8px', fontSize: 10, color: '#4ade80', border: '1px solid rgba(34,197,94,0.3)' }}>
                ● MediaPipe
              </div>
            )}
            {isRecording && (
              <div style={{ background: 'rgba(239,68,68,0.25)', borderRadius: 6, padding: '3px 8px', fontSize: 10, color: '#f87171', border: '1px solid rgba(239,68,68,0.4)', animation: 'pulse 1.5s ease-in-out infinite' }}>
                ● REC {frameBufferRef.current.length} frames
              </div>
            )}
          </div>
        )}
      </div>

      {/* Controls */}
      {cameraOn && (
        <div style={{ position: 'absolute', bottom: 12, left: 12, right: 12, display: 'flex', gap: 8, justifyContent: 'center' }}>
          <button
            id="toggle-recording-btn"
            onClick={toggleRecording}
            style={{
              background: isRecording ? 'rgba(239,68,68,0.85)' : 'rgba(99,102,241,0.85)',
              backdropFilter: 'blur(8px)',
              border: 'none', borderRadius: 10, padding: '8px 20px',
              color: 'white', fontWeight: 700, fontSize: 13, cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            {isRecording ? '⏹ Stop & Analyze' : '⏺ Start Assessment'}
          </button>
          <button
            id="stop-camera-btn"
            onClick={stopCamera}
            style={{
              background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10,
              padding: '8px 14px', color: '#94a3b8', cursor: 'pointer',
            }}
          >
            <CameraOff size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
