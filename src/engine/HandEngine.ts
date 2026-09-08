import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { LandmarkFilter } from "./LandmarkFilter";
import { detectGesture } from "./FingerAnalyzer";
import type { HandData } from "../core/models";

export class HandTrackingEngine {
    private handLandmarker: HandLandmarker | null = null;
    private landmarkFilters = [
        new LandmarkFilter(0.1, 0.9, 0.02),
        new LandmarkFilter(0.1, 0.9, 0.02),
    ];

    public onHandsDetected?: (hands: HandData[]) => void;

    async initialize() {
        const vision = await FilesetResolver.forVisionTasks("/wasm");

        this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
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

    processFrame(videoSource: HTMLVideoElement | HTMLCanvasElement, timestamp: number): HandData[] {
        if (!this.handLandmarker) return [];

        const result = this.handLandmarker.detectForVideo(videoSource, timestamp);
        const handData: HandData[] = [];

        if (result.landmarks.length > 0) {
            for (let i = 0; i < 2 && i < result.landmarks.length; i++) {
                const landmarks = result.landmarks[i];

                const filter = this.landmarkFilters[i];
                const filteredLandmarks = filter.filter(landmarks);
                const handedness = result.handedness[i][0].categoryName.toLowerCase();
                const gesture = detectGesture(filteredLandmarks, handedness);

                handData.push({
                    index: i,
                    landmarks: filteredLandmarks,
                    handedness: handedness,
                    gesture: gesture.gesture,
					fingers: gesture.fingers,
                    orientation: gesture.orientation,
                    fingerCount: gesture.fingerCount,
                });
            }
        }

        if (this.onHandsDetected) this.onHandsDetected(handData);
        return handData;
    }
}
