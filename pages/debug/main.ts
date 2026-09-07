import type { HandData, Point3 } from "../../src/core/models";
import { drawHandBones } from "../../src/debug/drawHand";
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


function drawOverlay(hands: HandData[]) {
    overlayContext.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    if (debugMode) {
        for (const hand of hands) drawHandBones(overlayContext, hand);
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
