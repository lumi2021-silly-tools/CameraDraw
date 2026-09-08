import type { HandData, Point3 } from "../../src/core/models";
import { drawHandBones } from "../../src/debug/drawHand";
import { HandTrackingEngine } from "../../src/engine/HandEngine";

const videoCanvas = document.querySelector<HTMLCanvasElement>("#video-canvas")!;
const videoContext = videoCanvas.getContext("2d", { desynchronized: true })!;

const overlayCanvas = document.querySelector<HTMLCanvasElement>("#overlay-canvas")!;
const overlayContext = overlayCanvas.getContext("2d", { desynchronized: true })!;

const drawingCanvas = document.querySelector<HTMLCanvasElement>("#drawing-canvas")!;
const drawingContext = drawingCanvas.getContext("2d", { desynchronized: true })!;

const video = document.querySelector<HTMLVideoElement>("#video")!;
video.autoplay = true;
video.playsInline = true;
video.muted = true;

const toggleDebugModeButton = document.querySelector<HTMLButtonElement>("#toggle-debug-mode")!;
let debugMode = false;
toggleDebugModeButton.addEventListener("click", () => debugMode = !debugMode);

const clearButton = document.querySelector<HTMLButtonElement>("#clear-button");
clearButton?.addEventListener("click", () => {
    drawingContext.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
});

const engine = new HandTrackingEngine();

async function createCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
    });
    video.srcObject = stream;
    await video.play();
}

function resizeCanvas() {
    const width = video.videoWidth;
    const height = video.videoHeight;
    if (width === 0 || height === 0) return;

    if (overlayCanvas.width !== width || overlayCanvas.height !== height) {
        videoCanvas.width = width;
        videoCanvas.height = height;
        overlayCanvas.width = width;
        overlayCanvas.height = height;
        drawingCanvas.width = width;
        drawingCanvas.height = height;
    }
}

function drawVideo() {
    const width = video.videoWidth;
    const height = video.videoHeight;
    videoContext.save();
    videoContext.translate(width, 0);
    videoContext.scale(-1, 1);
    videoContext.drawImage(video, 0, 0, width, height);
    videoContext.restore();
}

function toCanvasPosition(point: Point3) {
    return {
        x: (1 - point.x) * overlayCanvas.width, 
        y: point.y * overlayCanvas.height,
    };
}

function getDistance2D(p1: {x: number, y: number}, p2: {x: number, y: number}) {
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    return Math.sqrt(dx * dx + dy * dy);
}

let fingersData: any = {
    "left": {
        'Index': { lastPoint: undefined, color: "#ff0000" },
        'Middle': { lastPoint: undefined, color: "#00ff00" },
        'Ring': { lastPoint: undefined, color: "#0000ff" },
        'Pinky': { lastPoint: undefined, color: "#ffff00" },
        'Thumb': { lastPoint: undefined, color: "#ff00ff" }
    },
    "right": {
        'Index': { lastPoint: undefined, color: "#ff0000" },
        'Middle': { lastPoint: undefined, color: "#00ff00" },
        'Ring': { lastPoint: undefined, color: "#0000ff" },
        'Pinky': { lastPoint: undefined, color: "#ffff00" },
        'Thumb': { lastPoint: undefined, color: "#ff00ff" }
    }
};
let eraserLastPoint: {x: number, y: number} | undefined = undefined;
let isErasingThisFrame = false;

function handleDrawing(hands: HandData[]) {
    for (let i = 0; i < hands.length; i ++) {
        const hand = hands[i]; 
        const handedness = hand.handedness;

        if (hand.orientation === 'palm') {
            for (const [name, finger] of Object.entries(hand.fingers)) {
                const isUp = finger.extended;
                const lastPoint = fingersData[handedness][name].lastPoint;

                if (isUp) {
                    const pos = toCanvasPosition(finger.tip);

                    if (lastPoint) {
                        drawingContext.save();
                        drawingContext.translate(drawingContext.canvas.width, 0);
                        drawingContext.scale(-1, 1);

                        drawingContext.beginPath();
                        drawingContext.moveTo(lastPoint.x, lastPoint.y);
                        drawingContext.lineTo(pos.x, pos.y);
                        drawingContext.strokeStyle = fingersData[handedness][name].color;
                        drawingContext.lineWidth = 6;
                        drawingContext.lineCap = "round";
                        drawingContext.stroke();

                        drawingContext.restore();
                    }

                    fingersData[handedness][name].lastPoint = pos;
                } else {
                    fingersData[handedness][name].lastPoint = undefined;
                }
            }
        }
        else {
            for (const name in fingersData) {
                fingersData[name].lastPoint = undefined;
            }

            const isFist = hand.gesture == 'closed_fist';

            if (isFist) {
                isErasingThisFrame = true;
                
                const pos = toCanvasPosition(hand.fingers.Middle.mcp);

                const indexMcpPos = toCanvasPosition(hand.fingers.Index.mcp);
                const pinkyMcpPos = toCanvasPosition(hand.fingers.Pinky.mcp);
                const visualFistWidth = getDistance2D(indexMcpPos, pinkyMcpPos);

                const eraserRadius = visualFistWidth * 1.5; 
                const eraserLineWidth = eraserRadius;

                drawingContext.save();
                drawingContext.translate(drawingContext.canvas.width, 0);
                drawingContext.scale(-1, 1);

                drawingContext.globalCompositeOperation = "destination-out";
                drawingContext.beginPath();

                if (eraserLastPoint) {
                    drawingContext.moveTo(eraserLastPoint.x, eraserLastPoint.y);
                    drawingContext.lineTo(pos.x, pos.y);
                    drawingContext.lineWidth = eraserLineWidth;
                    drawingContext.lineCap = "round";
                    drawingContext.stroke();
                } else {
                    drawingContext.arc(pos.x, pos.y, 40, 0, Math.PI * 2);
                    drawingContext.fill();
                }

                drawingContext.restore();
                
                eraserLastPoint = pos;
            }
        }
    }
}

function drawOverlay(hands: HandData[]) {
    overlayContext.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    if (debugMode && hands && hands.length > 0) {
        for (const hand of hands) {
            drawHandBones(overlayContext, hand);
        }
    }
}

function gameLoop() {
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        resizeCanvas();
        drawVideo();

        const timestamp = performance.now();
        engine.processFrame(videoCanvas, timestamp);
    }

    requestAnimationFrame(gameLoop);
}

async function main() {
    await createCamera();
    resizeCanvas();
    await engine.initialize();
    
    engine.onHandsDetected = (hands) => {
        drawOverlay(hands);
        handleDrawing(hands);
    };

    gameLoop();
}

main();