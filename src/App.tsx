// src/App.tsx
import React, { useEffect, useState } from "react";
import "./App.css";
import API from "./services/api";
import Feed from "./components/Feed";
import Login from "./components/Login";
import MoodModal from "./components/MoodModal";
import Chatbot from "./components/Chatbot";
import DirectMessages from "./components/DirectMessages";

export type User = {
    id: string;
    username: string;
    displayName: string;
};

function App() {
    const [user, setUser] = useState<User | null>(() => {
        const raw = localStorage.getItem("mg_user");
        return raw ? JSON.parse(raw) : null;
    });
    const [mood, setMood] = useState<string | null>(() => localStorage.getItem("mg_mood"));
    const [notifications, setNotifications] = useState<any[]>([]);
    const [accounts, setAccounts] = useState<any[]>([]);
    const [showDM, setShowDM] = useState(false);

    useEffect(() => {
        if (user) {
            // initial load accounts
            API.get("/accounts").then((r) => setAccounts(r.data)).catch(() => { });
            // start polling notifications
            const poll = async () => {
                try {
                    const res = await API.get(`/notifications/${user.id}`);
                    setNotifications(res.data || []);
                } catch (err) {
                    console.error(err);
                }
            };
            poll();
            const t = setInterval(poll, 4000);
            return () => clearInterval(t);
        }
    }, [user]);

    useEffect(() => {
        if (mood) localStorage.setItem("mg_mood", mood);
    }, [mood]);

    if (!user) {
        return <Login onLogin={(u) => {
            setUser(u);
            localStorage.setItem("mg_user", JSON.stringify(u));
            setMood(null);                     
            localStorage.removeItem("mg_mood");
        }} />

    }

    return (
        <div className="App">
            {!mood && <MoodModal onPick={(m: string) => setMood(m)} />}

            <header className="app-header">
                <div className="logo">Moodgram</div>
                <div className="header-right">
                    <button onClick={() => setShowDM((s) => !s)}>Messages</button>
                    <div className="username">Hi, {user.displayName}</div>
                    <button
                        className="logout"
                        onClick={() => {
                            setUser(null);
                            localStorage.removeItem("mg_user");
                        }}
                    >
                        Logout
                    </button>
                </div>
            </header>

            <main style={{ display: "flex", gap: 20 }}>
                <Feed user={user} mood={mood || "happy"} onNotifications={(n) => setNotifications(n)} />
                {showDM && <DirectMessages user={user} accounts={accounts} />}
            </main>

            <Chatbot notifications={notifications} currentUserId={user.id} onMarkRead={(id) => {
                API.post("/notifications/read", { id }).then(() => {
                    setNotifications((s) => s.filter((x) => x.id !== id));
                });
            }} />
        </div>
    );
}

export default App;
