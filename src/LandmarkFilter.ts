import type { NormalizedLandmark } from "@mediapipe/tasks-vision";

interface Point3 {
	x: number;
	y: number;
	z: number;
}

export class LandmarkFilter {
	private previous: Point3[] | null = null;

	constructor(
		private minAlpha = 0.1,
		private maxAlpha = 0.9,
		private distanceScale = 0.03,
	) {}

	filter(landmarks: readonly NormalizedLandmark[]): Point3[] {
		if (!this.previous) {
			this.previous = landmarks.map((p) => ({
				x: p.x,
				y: p.y,
				z: p.z,
			}));

			return this.previous;
		}

		const result: Point3[] = [];

		for (let i = 0; i < landmarks.length; i++) {
			const current = landmarks[i];
			const previous = this.previous[i];

			const dx = current.x - previous.x;
			const dy = current.y - previous.y;
			const dz = current.z - previous.z;

			const distance = Math.sqrt(
				dx * dx +
				dy * dy +
				dz * dz,
			);

			const response = 1 - Math.exp(-distance / this.distanceScale);
			const alpha = this.minAlpha + (this.maxAlpha - this.minAlpha) * response;

			const filtered = {
				x: previous.x + dx * alpha,
				y: previous.y + dy * alpha,
				z: previous.z + dz * alpha,
			};

			result.push(filtered);
		}

		this.previous = result;
		return result;
	}


	reset() {
		this.previous = null;
	}
}