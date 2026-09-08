import type { FingerAngleThreshold, FingerName, GestureRule } from "../core/models";

export let fingers_threshhold: Record<FingerName, FingerAngleThreshold> = {
    Thumb: { pipClosedMax: 135, dipClosedMax: 135, pipOpenMin: 135, dipOpenMin: 135 },
    Index: { pipClosedMax: 140, dipClosedMax: 140, pipOpenMin: 155, dipOpenMin: 155 },
    Middle: { pipClosedMax: 140, dipClosedMax: 140, pipOpenMin: 155, dipOpenMin: 155 },
    Ring: { pipClosedMax: 140, dipClosedMax: 140, pipOpenMin: 155, dipOpenMin: 155 },
    Pinky: { pipClosedMax: 135, dipClosedMax: 135, pipOpenMin: 150, dipOpenMin: 150 },
};
export let gesture_catalog: GestureRule[] = [
    {
        name: "open_hand",
        fingers: { 
            Thumb: true, Index: true, Middle: true, Ring: true, Pinky: true 
        }
    },

    {
        name: "closed_fist",
        fingers: { 
            Thumb: false, Index: false, Middle: false, Ring: false, Pinky: false 
        }
    },

    {
        name: "closed_fist",
        fingers: { 
            Thumb: false, Index: false, Middle: false, Ring: false, Pinky: false 
        },
        constraints: [
            {
                type: "distance",
                p1: "Thumb.tip",
                p2: "Pinky.mcp",
                operator: "<",
                threshold: 0.55
            }
        ]
    },  

    {
        name: "thumbs_up",
        fingers: { 
            Thumb: true, Index: false, Middle: false, Ring: false, Pinky: false 
        },
        constraints: [
            {
                type: "distance",
                p1: "Thumb.tip",
                p2: "Pinky.mcp",
                operator: ">",
                threshold: 0.55
            },
            {
                type: "y_difference",
                p1: "Thumb.tip",
                p2: "Wrist",
                operator: "<",
                threshold: 0
            }
        ]
    },

        {
        name: "thumbs_down",
        fingers: { 
            Thumb: true, Index: false, Middle: false, Ring: false, Pinky: false 
        },
        constraints: [
            {
                type: "distance",
                p1: "Thumb.tip",
                p2: "Pinky.mcp",
                operator: ">",
                threshold: 0.55
            },
            {
                type: "y_difference",
                p1: "Thumb.tip",
                p2: "Wrist",
                operator: ">",
                threshold: 0
            }
        ]
    },

    {
        name: "peace_sign",
        fingers: { 
            Thumb: false, Index: true, Middle: true, Ring: false, Pinky: false 
        }
    },

    {
        name: "ok_sign",
        fingers: { 
            Thumb: "any", Index: "any", Middle: true, Ring: true, Pinky: true 
        },
        constraints: [
            {
                type: "distance",
                p1: "Thumb.tip",
                p2: "Index.tip",
                operator: "<",
                threshold: 0.10
            }
        ]
    },

    {
        name: "point",
        fingers: { 
            Thumb: "any", Index: true, Middle: false, Ring: false, Pinky: false 
        }
    },

    {
        name: "rock_on",
        fingers: { 
            Thumb: false, Index: true, Middle: false, Ring: false, Pinky: true 
        }
    },

    {
        name: "call_me",
        fingers: { 
            Thumb: true, Index: false, Middle: false, Ring: false, Pinky: true 
        }
    },

    {
        name: "i_love_you",
        fingers: { 
            Thumb: true, Index: true, Middle: false, Ring: false, Pinky: true 
        }
    },

    {
        name: "middle_finger",
        fingers: { 
            Thumb: "any", Index: false, Middle: true, Ring: false, Pinky: false 
        }
    }
];
