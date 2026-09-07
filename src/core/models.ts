export type FingerName =
	| "Index"
	| "Middle"
	| "Ring"
	| "Pinky"
	| "Thumb";

export type PointRef = "Wrist" | `${FingerName}.${"tip" | "mcp" | "pip" | "dip"}`;
export type FingerExpectedState = boolean | "any";


export interface Point3 {
	x: number;
	y: number;
	z: number;
}

export interface HandData {
	index: number;
    handedness: string;
	orientation: string;
	gesture: string;
	fingerCount: number;
	fingers:  Record<FingerName, FingerData>;
    landmarks: readonly Point3[];
}

export interface FingerData {
	name: FingerName;

	landmarks: readonly [
		mcp: number,
		pip: number,
		dip: number,
		tip: number
	];

	pipAngle: number;
	dipAngle: number;
	length: number;
	tipDistanceFromWrist: number;
	extended: boolean;
	tip: Point3;
	mcp: Point3;
}

export interface GestureRule {
	name: string;
	fingers: Record<FingerName, FingerExpectedState>;
	constraints?: GestureConstraint[];
}

export interface GestureConstraint {
	type: "distance" | "y_difference" | "x_difference";
	p1: PointRef;
	p2: PointRef;
	operator: "<" | ">";
	threshold: number;
}

export interface FingerAngleThreshold {
    pipClosedMax: number;
    dipClosedMax: number;
    pipOpenMin: number;
    dipOpenMin: number;
}
