import type { FingerData, FingerName, GestureRule, Point3, PointRef } from "../core/models";
import { fingers_threshhold, gesture_catalog } from "./gestureCatalog";

const FINGER_LANDMARKS: Record<Exclude<FingerName, "Thumb">, readonly [number, number, number, number]> = {
	Index: [5, 6, 7, 8],
	Middle: [9, 10, 11, 12],
	Ring: [13, 14, 15, 16],
	Pinky: [17, 18, 19, 20],
};

function distance(
	a: Point3,
	b: Point3,
): number {
	const dx = a.x - b.x;
	const dy = a.y - b.y;
	const dz = a.z - b.z;

	return Math.sqrt(
		dx * dx +
		dy * dy +
		dz * dz,
	);
}

function angle(
	a: Point3,
	b: Point3,
	c: Point3,
): number {
	const ab = {
		x: a.x - b.x,
		y: a.y - b.y,
		z: a.z - b.z,
	};

	const cb = {
		x: c.x - b.x,
		y: c.y - b.y,
		z: c.z - b.z,
	};

	const dot =
		ab.x * cb.x +
		ab.y * cb.y +
		ab.z * cb.z;

	const abLength = Math.sqrt(
		ab.x ** 2 +
		ab.y ** 2 +
		ab.z ** 2,
	);

	const cbLength = Math.sqrt(
		cb.x ** 2 +
		cb.y ** 2 +
		cb.z ** 2,
	);

	if (abLength === 0 || cbLength === 0)
		return 0;

	const cosine = Math.max(
		-1,
		Math.min(1, dot / (abLength * cbLength)),
	);

	return Math.acos(cosine) * 180 / Math.PI;
}

function handOrientation(landmarks: Point3[], handedness: 'left' | 'right'): "palm" | "back" {
    const wrist = landmarks[0];
    const indexMcp = landmarks[5];
    const pinkyMcp = landmarks[17];

    const v1 = {
        x: indexMcp.x - wrist.x,
        y: indexMcp.y - wrist.y
    };

    const v2 = {
        x: pinkyMcp.x - wrist.x,
        y: pinkyMcp.y - wrist.y
    };

    const crossProductZ = (v1.x * v2.y) - (v1.y * v2.x);

	console.log(handedness, crossProductZ);
    if (handedness == 'right') {
		return crossProductZ < 0 ? "palm" : "back";
    } else {
        return crossProductZ > 0 ? "palm" : "back";
    }
}

export class FingerAnalyzer {
	private readonly landmarks: readonly Point3[];

	constructor(landmarks: readonly Point3[]) {
		if (landmarks.length < 21) { throw new Error(`Expected 21 hand landmarks, got ${landmarks.length}`); }
		this.landmarks = landmarks;
	}

	get(name: FingerName): FingerData {
		if (name === "Thumb") return this.getThumb();
		return this.getFinger(name);
	}

	getAll(): Record<FingerName, FingerData> {
		return {
			Index: this.get("Index"),
			Middle: this.get("Middle"),
			Ring: this.get("Ring"),
			Pinky: this.get("Pinky"),
			Thumb: this.get("Thumb"),
		};
	}

	private getFinger(name: Exclude<FingerName, "Thumb">): FingerData {
		const [
			mcpIndex,
			pipIndex,
			dipIndex,
			tipIndex,
		] = FINGER_LANDMARKS[name];
		const thresholds = fingers_threshhold[name];

		const mcp = this.landmarks[mcpIndex];
		const pip = this.landmarks[pipIndex];
		const dip = this.landmarks[dipIndex];
		const tip = this.landmarks[tipIndex];

		const pipAngle = angle(mcp, pip, dip);
		const dipAngle = angle(pip, dip, tip);

		const length =
			distance(mcp, pip) +
			distance(pip, dip) +
			distance(dip, tip);

		const tipDistanceFromWrist =
		    distance(this.landmarks[0], tip);

		const isExtended =
			pipAngle > thresholds.pipOpenMin &&
			dipAngle > thresholds.dipOpenMin;

		return {
			name,
			landmarks: [
				mcpIndex,
				pipIndex,
				dipIndex,
				tipIndex,
			],

			pipAngle,
			dipAngle,

			length,
			tipDistanceFromWrist,

			extended: isExtended,

			tip,
			mcp,
		};
	}

	private getThumb(): FingerData {
		const thresholds = fingers_threshhold["Thumb"];

		const mcpIndex = 1;
		const pipIndex = 2;
		const dipIndex = 3;
		const tipIndex = 4;

		const mcp = this.landmarks[mcpIndex];
		const pip = this.landmarks[pipIndex];
		const dip = this.landmarks[dipIndex];
		const tip = this.landmarks[tipIndex];

		const pipAngle = angle(mcp, pip, dip);
		const dipAngle = angle(pip, dip, tip);

		const length =
			distance(mcp, pip) +
			distance(pip, dip) +
			distance(dip, tip);

		const tipDistanceFromWrist =
			distance(this.landmarks[0], tip);

		const pinkyMcp = this.landmarks[17];
        const tipToOppositeSide = distance(tip, pinkyMcp);
        const baseToOppositeSide = distance(mcp, pinkyMcp);
        const isNotCrossedOverPalm = tipToOppositeSide > baseToOppositeSide;

		return {
			name: "Thumb",

			landmarks: [
				mcpIndex,
				pipIndex,
				dipIndex,
				tipIndex,
			],

			pipAngle,
			dipAngle,

			length,
			tipDistanceFromWrist,

			extended:
				pipAngle > thresholds.pipOpenMin &&
				dipAngle > thresholds.dipOpenMin &&
				isNotCrossedOverPalm,

			tip,
			mcp,
		};
	}
}



function resolvePoint(
    ref: PointRef, 
    fingers: Record<FingerName, FingerData>, 
    landmarks: Point3[]
): Point3 {
    if (ref === "Wrist") return landmarks[0];

    const [fingerName, jointName] = ref.split(".") as [FingerName, keyof FingerData];
    return fingers[fingerName][jointName] as Point3;
}

export interface GestureResult {
    gesture: string;
	fingers:  Record<FingerName, FingerData>;
    fingerCount: number;
	orientation: string;
}

export function detectGesture(landmarks: Point3[], handedness: string): GestureResult {
	const catalog: GestureRule[] = gesture_catalog;

    const analyzer = new FingerAnalyzer(landmarks);
    const fingers = analyzer.getAll();

    const activeFingersList = [
		fingers.Index.extended,
        fingers.Middle.extended,
		fingers.Ring.extended,
		fingers.Pinky.extended,
        fingers.Thumb.extended,
    ];
    const fingerCount = activeFingersList.filter(Boolean).length;
	const orientation = handOrientation(landmarks, handedness as 'left' | 'right');
	
    for (const rule of catalog) {
        let isMatch = true;

        for (const fingerName of ["Index", "Middle", "Ring", "Pinky", "Thumb"] as FingerName[]) {
            const expectedState = rule.fingers[fingerName];
            if (expectedState !== "any" && expectedState !== fingers[fingerName].extended) {
                isMatch = false;
                break;
            }
        }

        if (isMatch && rule.constraints) {
            for (const constraint of rule.constraints) {
                const p1 = resolvePoint(constraint.p1, fingers, landmarks);
                const p2 = resolvePoint(constraint.p2, fingers, landmarks);
                
                let val = 0;
                
                if (constraint.type === "distance") {
                    val = distance(p1, p2);
                } else if (constraint.type === "y_difference") {
                    val = p1.y - p2.y;
                } else if (constraint.type === "x_difference") {
                    val = p1.x - p2.x;
                }

                const passed = constraint.operator === "<" 
                    ? val < constraint.threshold 
                    : val > constraint.threshold;

                if (!passed) {
                    isMatch = false;
                    break;
                }
            }
        }

        if (isMatch) return {
			gesture: rule.name,
			fingers: fingers,
			fingerCount: fingerCount,
			orientation: orientation,
		};
    }

    return {
		gesture: "unknown",
		fingers: fingers,
		fingerCount: fingerCount,
		orientation: orientation,
	};
}

