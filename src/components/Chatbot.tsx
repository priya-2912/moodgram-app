// src/components/Chatbot.tsx
import React, { useEffect, useState } from "react";
import API from "../services/api";

type Props = {
    notifications: any[];
    currentUserId?: string | null;
    onMarkRead?: (id: string) => void;
};

const Chatbot: React.FC<Props> = ({ notifications, currentUserId, onMarkRead }) => {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (notifications && notifications.length > 0) {
            setOpen(true);
        }
    }, [notifications]);

    if (!notifications || notifications.length === 0) return null;
    const n = notifications[notifications.length - 1];

    const handleConnect = () => {
        alert("Simulated: connecting you to a counselor (demo).");
        if (onMarkRead) onMarkRead(n.id);
        setOpen(false);
    };
    const handleImOk = () => {
        if (onMarkRead) onMarkRead(n.id);
        setOpen(false);
    };

    if (!open) return null;
    return (
        <div className="chatbot" style={{ zIndex: 120000 }}>
            <div className="chatbot-header">Assistant</div>
            <div className="chatbot-body">
                <p>{n.message}</p>
                <div className="chatbot-actions">
                    <button onClick={handleConnect}>Connect me</button>
                    <button onClick={handleImOk}>I'm okay</button>
                </div>
            </div>
        </div>
    );
};

export default Chatbot;
