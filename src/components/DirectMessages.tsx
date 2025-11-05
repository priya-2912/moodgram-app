// src/components/DirectMessages.tsx
import React, { useEffect, useState } from "react";
import API from "../services/api";
import { User } from "../App";

type Props = { user: User; accounts: any[]; };

const DirectMessages: React.FC<Props> = ({ user, accounts }) => {
    const [activeId, setActiveId] = useState<string | null>(null);
    const [conv, setConv] = useState<any[]>([]);
    const [text, setText] = useState("");

    useEffect(() => {
        if (activeId) {
            loadConv(activeId);
            const t = setInterval(() => loadConv(activeId), 2000);
            return () => clearInterval(t);
        } else {
            setConv([]);
        }
    }, [activeId]);

    const loadConv = async (otherId: string) => {
        try {
            const res = await API.get(`/messages/${user.id}/${otherId}`);
            setConv(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const send = async () => {
        if (!activeId || !text.trim()) return;
        await API.post("/messages/send", { from: user.id, to: activeId, text });
        setText("");
        loadConv(activeId);
    };

    return (
        <div className="dm-wrap dm-float">
            <div className="dm-sidebar">
                <h4>Messages</h4>
                {accounts.filter(a => a.id !== user.id).map(a => (
                    <div key={a.id} className={`dm-user ${activeId === a.id ? "active" : ""}`} onClick={() => setActiveId(a.id)}>
                        <div>{a.displayName}</div>
                        <small>@{a.username}</small>
                    </div>
                ))}
            </div>

            <div className="dm-panel">
                {!activeId ? <div className="dm-empty">Select a conversation</div> : (
                    <>
                        <div className="dm-messages">
                            {conv.map(m => (
                                <div key={m.id} className={`dm-msg ${m.from === user.id ? "me" : "them"}`}>
                                    <div className="dm-text">{m.text}</div>
                                    <div className="dm-time">{new Date(m.createdAt).toLocaleString()}</div>
                                </div>
                            ))}
                        </div>
                        <div className="dm-input">
                            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message..." />
                            <button onClick={send}>Send</button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default DirectMessages;
