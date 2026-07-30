import { FilesetResolver, HandLandmarker, type HandLandmarkerResult, type NormalizedLandmark } from "@mediapipe/tasks-vision";
import { LandmarkFilter } from "./LandmarkFilter";

import "./style.css";

const videoCanvas = document.querySelector<HTMLCanvasElement>("#video-canvas")!;
if (!videoCanvas) throw new Error("Video canvas not found");
const videoContext = videoCanvas.getContext("2d", { desynchronized: true });
if (!videoContext) throw new Error("Not possible to acquire video 2D context");

const landmarkCanvas = document.querySelector<HTMLCanvasElement>("#landmark-canvas")!;
if (!landmarkCanvas) throw new Error("Landmark");
const landmarkContext = landmarkCanvas.getContext("2d", { desynchronized: true });
if (!landmarkContext) throw new Error("Not possible to acquire landmark canvas 2D context");

const video = document.querySelector<HTMLCanvasElement>("#video")!;
if (!video) throw new Error("Video element not found");

video.autoplay = true;
video.playsInline = true;
video.muted = true;

const landmarkFilterLeft = new LandmarkFilter(0.1, 0.9, 0.02);
const landmarkFilterRight = new LandmarkFilter(0.1, 0.9, 0.02);

async function createHandLandmarker() {
	const vision = await FilesetResolver.forVisionTasks("/wasm");

	return HandLandmarker.createFromOptions(vision, {
		baseOptions: {
			modelAssetPath: "/models/hand_landmarker.task",
			delegate: "GPU",
		},

		runningMode: "VIDEO",

		numHands: 2,

		minHandDetectionConfidence: 0.5,
		minHandPresenceConfidence: 0.5,
		minTrackingConfidence: 0.5,
	});
}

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

function resizeCanvas() {
	const width = video.videoWidth;
	const height = video.videoHeight;

	if (width === 0 || height === 0) return;

	if (landmarkCanvas.width !== width || landmarkCanvas.height !== height) {
		videoCanvas.width = width;
		videoCanvas.height = height;

		landmarkCanvas.width = width;
		landmarkCanvas.height = height;
	}
}

const HAND_CONNECTIONS: readonly [number, number][] = [
	// Thumb
	[0, 1],
	[1, 2],
	[2, 3],
	[3, 4],

	// Index
	[1, 5],
	[5, 6],
	[6, 7],
	[7, 8],

	// Middle
	[5, 9],
	[9, 10],
	[10, 11],
	[11, 12],

	// Ring
	[9, 13],
	[13, 14],
	[14, 15],
	[15, 16],

	// Pinky
	[13, 17],
	[17, 18],
	[18, 19],
	[19, 20],

	// Palm
	[0, 17],
];

function toCanvasPosition(point: NormalizedLandmark) {
	return {
		x: point.x * landmarkCanvas.width,
		y: point.y * landmarkCanvas.height,
	};
}

function getHandCenter(landmarks: readonly NormalizedLandmark[]) {
	const indices = [0, 5, 9, 13, 17];

	let x = 0;
	let y = 0;

	for (const index of indices) {
		x += landmarks[index].x;
		y += landmarks[index].y;
	}

	return {
		x: x / indices.length,
		y: y / indices.length,
	};
}

function drawVideo() {
	const width = videoCanvas.width;
	const height = videoCanvas.height;

	videoContext.save();

	videoContext.translate(width, 0);
	videoContext.scale(-1, 1);

	videoContext.drawImage(video, 0, 0, width, height);

	videoContext.restore();
}

function drawHand(landmarks: readonly NormalizedLandmark[], handedness: string) {
	landmarkContext.strokeStyle = "#00ff88";
	landmarkContext.fillStyle = "#ff3355";
	landmarkContext.lineWidth = 3;
	landmarkContext.lineCap = "round";
	landmarkContext.lineJoin = "round";

	// Conections
	landmarkContext.beginPath();
	for (const [a, b] of HAND_CONNECTIONS) {
		const first = toCanvasPosition(landmarks[a]);
		const second = toCanvasPosition(landmarks[b]);

		landmarkContext.moveTo(first.x, first.y);
		landmarkContext.lineTo(second.x, second.y);
	}
	landmarkContext.stroke();

	// Points
	landmarkContext.beginPath();
	for (let i = 0; i < landmarks.length; i++) {
		const point = toCanvasPosition(landmarks[i]);
		const radius = i === 0 ? 7 : 5;

		landmarkContext.moveTo(point.x + radius, point.y);
		landmarkContext.arc(point.x, point.y, radius, 0, Math.PI * 2);
	}
	landmarkContext.fill();

	// Indicies
	landmarkContext.fillStyle = "#ffffff";
	landmarkContext.font = "bold 14px sans-serif";
	landmarkContext.textAlign = "center";
	landmarkContext.textBaseline = "middle";

	for (let i = 0; i < landmarks.length; i++) {
		const point = toCanvasPosition(landmarks[i]);

		landmarkContext.fillText(String(i), point.x, point.y - 12);
	}

	// Center
	const center = getHandCenter(landmarks);
	const centerPosition = toCanvasPosition(center);

	landmarkContext.fillStyle = "#00aaff";

	landmarkContext.beginPath();
	landmarkContext.arc(
		centerPosition.x,
		centerPosition.y,
		9,
		0,
		Math.PI * 2,
	);
	landmarkContext.fill();

	// HandnessText
	landmarkContext.fillStyle = "#ffffff";
	landmarkContext.font = "bold 18px sans-serif";
	landmarkContext.textAlign = "left";
	landmarkContext.textBaseline = "middle";

	landmarkContext.fillText(
		handedness,
		centerPosition.x + 15,
		centerPosition.y,
	);
}

function drawResults(result: HandLandmarkerResult) {
	landmarkContext.clearRect(
		0,
		0,
		landmarkCanvas.width,
		landmarkCanvas.height,
	);

	for (let i = 0; i < result.landmarks.length; i++) {
		const handedness = result.handedness[i][0]?.categoryName ?? "Unknown";
		
		let filter: LandmarkFilter = undefined;
		switch (handedness) {
			case 'Left': filter = landmarkFilterLeft; break;
			case 'Right': filter = landmarkFilterRight; break;
			default: break;
		}
		
		const landmarks = filter.filter(result.landmarks[i]);

		drawHand(landmarks, handedness);
	}
}

function scheduleNextFrame(handLandmarker: HandLandmarker) {
	if (typeof video.requestVideoFrameCallback === "function") {
		video.requestVideoFrameCallback(() => processFrame(handLandmarker));
	} else {
		requestAnimationFrame(() => processFrame(handLandmarker));
	}
}

function processFrame(handLandmarker: HandLandmarker) {
	if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
		resizeCanvas();
		drawVideo();

		const timestamp = performance.now();
		const result = handLandmarker.detectForVideo(videoCanvas, timestamp);

		drawResults(result);
	}

	scheduleNextFrame(handLandmarker);
}

async function main() {
	console.log("Initializing camera...");
	await createCamera();

	resizeCanvas();

	console.log("Initializing MediaPipe...");
	const handLandmarker = await createHandLandmarker();

	console.log("Hand tracking initialized");
	scheduleNextFrame(handLandmarker);
}

main().catch((error) => {
	console.error("Erro ao inicializar:", error);
});

