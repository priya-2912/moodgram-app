// src/components/MoodModal.tsx
import React from "react";

type MoodModalProps = {
    onPick: (mood: string) => void;
};

const MoodModal: React.FC<MoodModalProps> = ({ onPick }) => {
    const moods = ["happy", "sad", "anxious", "angry", "calm", "excited"];

    return (
        <div className="mood-modal">
            <div className="mood-card">
                <h3>What's your mood today?</h3>
                <div className="mood-grid">
                    {moods.map((m) => (
                        <button
                            key={m}
                            onClick={() => onPick(m)}
                            className="mood-btn"
                        >
                            {m}
                        </button>
                    ))}
                </div>
                <small>You can change this later</small>
            </div>
        </div>
    );
};

export default MoodModal;
