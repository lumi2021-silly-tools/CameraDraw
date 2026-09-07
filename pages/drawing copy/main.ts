import "./style.css";
import type { HandData, Point3 } from "../../src/core/models";
import { HandTrackingEngine } from "../../src/engine/HandEngine";

const videoCanvas = document.querySelector<HTMLCanvasElement>("#video-canvas")!;
if (!videoCanvas) throw new Error("Video canvas not found");
const videoContext = videoCanvas.getContext("2d", { desynchronized: true })!;

const overlayCanvas = document.querySelector<HTMLCanvasElement>("#overlay-canvas")!;
if (!overlayCanvas) throw new Error("Overlay canvas not found");
const overlayContext = overlayCanvas.getContext("2d", { desynchronized: true })!;

const video = document.querySelector<HTMLVideoElement>("#video")!;
if (!video) throw new Error("Video element not found");
video.autoplay = true;
video.playsInline = true;
video.muted = true;

const toggleDebugModeButton = document.querySelector<HTMLButtonElement>("#toggle-debug-mode")!;
if (!toggleDebugModeButton) throw new Error("Debug mode button not found");

let debugMode = false;
toggleDebugModeButton.addEventListener("click", () => debugMode = !debugMode);

const engine = new HandTrackingEngine();

async function createCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({
        video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
        },
        audio: false,
    });
    video.srcObject = stream;
    await video.play();
}

function getVideoSize() {
    return { width: video.videoWidth, height: video.videoHeight };
}

function resizeCanvas() {
    const { width, height } = getVideoSize();
    if (width === 0 || height === 0) return;

    if (overlayCanvas.width !== width || overlayCanvas.height !== height) {
        videoCanvas.width = width;
        videoCanvas.height = height;
        overlayCanvas.width = width;
        overlayCanvas.height = height;
    }
}

function drawVideo() {
    const { width, height } = getVideoSize();
    videoContext.save();
    videoContext.translate(width, 0);
    videoContext.scale(-1, 1);
    videoContext.drawImage(video, 0, 0, width, height);
    videoContext.restore();
}

const HAND_CONNECTIONS: readonly [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [1, 5], [5, 6], [6, 7], [7, 8],
    [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16],
    [13, 17], [17, 18], [18, 19], [19, 20],
    [0, 17],
];

function toCanvasPosition(point: Point3) {
    return {
        x: point.x * overlayCanvas.width,
        y: point.y * overlayCanvas.height,
    };
}

function getHandCenter(landmarks: readonly Point3[]): Point3 {
    const indices = [0, 5, 9, 13, 17];
    let x = 0, y = 0;
    for (const index of indices) {
        x += landmarks[index].x;
        y += landmarks[index].y;
    }
    return { x: x / indices.length, y: y / indices.length, z: 0 };
}

function drawHandBones(hand: HandData) {
    const { landmarks, handedness, gesture, fingerCount } = hand;

    overlayContext.strokeStyle = "#00ff88";
    overlayContext.fillStyle = "#ff3355";
    overlayContext.lineWidth = 3;
    overlayContext.lineCap = "round";
    overlayContext.lineJoin = "round";

    // Conexões
    overlayContext.beginPath();
    for (const [a, b] of HAND_CONNECTIONS) {
        const first = toCanvasPosition(landmarks[a]);
        const second = toCanvasPosition(landmarks[b]);
        overlayContext.moveTo(first.x, first.y);
        overlayContext.lineTo(second.x, second.y);
    }
    overlayContext.stroke();

    // Pontos
    overlayContext.beginPath();
    for (let i = 0; i < landmarks.length; i++) {
        const point = toCanvasPosition(landmarks[i]);
        const radius = i === 0 ? 7 : 5;
        overlayContext.moveTo(point.x + radius, point.y);
        overlayContext.arc(point.x, point.y, radius, 0, Math.PI * 2);
    }
    overlayContext.fill();

    // Índices
    overlayContext.fillStyle = "#ffffff";
    overlayContext.font = "bold 14px sans-serif";
    overlayContext.textAlign = "center";
    overlayContext.textBaseline = "middle";
    for (let i = 0; i < landmarks.length; i++) {
        const point = toCanvasPosition(landmarks[i]);
        overlayContext.fillText(String(i), point.x, point.y - 12);
    }

    // Centro e Textos
    const center = getHandCenter(landmarks);
    const centerPosition = toCanvasPosition(center);

    overlayContext.fillStyle = "#00aaff";
    overlayContext.beginPath();
    overlayContext.arc(centerPosition.x, centerPosition.y, 9, 0, Math.PI * 2);
    overlayContext.fill();

    overlayContext.fillStyle = "#ffffff";
    overlayContext.font = "bold 18px sans-serif";
    overlayContext.textAlign = "left";

    overlayContext.fillText(handedness, centerPosition.x + 15, centerPosition.y);
    overlayContext.fillText(gesture, centerPosition.x + 15, centerPosition.y + 15);
    overlayContext.fillText(fingerCount.toString(), centerPosition.x + 15, centerPosition.y + 30);
}

function drawOverlay(hands: HandData[]) {
    overlayContext.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    if (debugMode) {
        for (const hand of hands) drawHandBones(hand);
    }
}

function gameLoop() {
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        resizeCanvas();
        drawVideo();

        const timestamp = performance.now();
        engine.processFrame(videoCanvas, timestamp);
    }

    if (typeof video.requestVideoFrameCallback === "function") {
        video.requestVideoFrameCallback(gameLoop);
    } else {
        requestAnimationFrame(gameLoop);
    }
}

async function main() {
    console.log("Inicializando câmera...");
    await createCamera();
    resizeCanvas();

    console.log("Inicializando MediaPipe...");
    await engine.initialize();
    
    engine.onHandsDetected = (hands) => {
        drawOverlay(hands);
    };

    console.log("Rastreamento de mãos iniciado");
    gameLoop();
}

main().catch((error) => {
    console.error("Erro ao inicializar:", error);
});
