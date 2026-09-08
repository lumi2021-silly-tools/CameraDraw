import type { HandData, Point3 } from "../core/models";

const HAND_CONNECTIONS: readonly [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [1, 5], [5, 6], [6, 7], [7, 8],
    [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16],
    [13, 17], [17, 18], [18, 19], [19, 20],
    [0, 17],
];

function toCanvasPosition(ctx: CanvasRenderingContext2D, point: Point3) {
    let c = ctx.canvas;
    return {
        x: point.x * c.width,
        y: point.y * c.height,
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

export function drawHandBones(ctx: CanvasRenderingContext2D, hand: HandData) {
    const { landmarks, handedness, orientation, gesture, fingers } = hand;

    ctx.strokeStyle = "#00ff88";
    ctx.fillStyle = "#ff3355";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Conexões
    ctx.beginPath();
    for (const [a, b] of HAND_CONNECTIONS) {
        const first = toCanvasPosition(ctx, landmarks[a]);
        const second = toCanvasPosition(ctx, landmarks[b]);
        ctx.moveTo(first.x, first.y);
        ctx.lineTo(second.x, second.y);
    }
    ctx.stroke();

    // Pontos
    ctx.beginPath();
    for (let i = 0; i < landmarks.length; i++) {
        const point = toCanvasPosition(ctx, landmarks[i]);
        const radius = i === 0 ? 7 : 5;
        ctx.moveTo(point.x + radius, point.y);
        ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    }
    ctx.fill();

    // Índices
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < landmarks.length; i++) {
        const point = toCanvasPosition(ctx, landmarks[i]);
        ctx.fillText(String(i), point.x, point.y - 12);
    }

    // Centro e Textos
    const center = getHandCenter(landmarks);
    const centerPosition = toCanvasPosition(ctx, center);

    ctx.fillStyle = "#00aaff";
    ctx.beginPath();
    ctx.arc(centerPosition.x, centerPosition.y, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "left";

    ctx.fillText(handedness, centerPosition.x + 15, centerPosition.y);
    ctx.fillText(orientation, centerPosition.x + 15, centerPosition.y + 15);
    ctx.fillText(gesture, centerPosition.x + 15, centerPosition.y + 30);
    ctx.fillText(
        (fingers.Thumb.extended ? "T" : '-')
        + (fingers.Index.extended ? "I" : '-')
        + (fingers.Middle.extended ? "M" : '-')
        + (fingers.Ring.extended ? "R" : '-')
        + (fingers.Pinky.extended ? "P" : '-')
        , centerPosition.x + 15, centerPosition.y + 45);
}
