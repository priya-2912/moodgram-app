import React, { useEffect, useState } from "react";
import API from "../services/api";

type Props = { onLogin: (user: any) => void; };

const Login: React.FC<Props> = ({ onLogin }) => {
    const [accounts, setAccounts] = useState<any[]>([]);
    const [selected, setSelected] = useState<string>("");

    useEffect(() => {
        API.get("/accounts").then((r) => setAccounts(r.data));
    }, []);

    const submit = async () => {
        if (!selected) return alert("Pick an account");
        const res = await API.post("/login", { username: selected });
        if (res.data.user) onLogin(res.data.user);
    };

    return (
        <div className="login-wrap">
            <div className="login-card">
                <h2>Welcome to Moodgram</h2>
                <p>Select an account to login</p>
                <select value={selected} onChange={(e) => setSelected(e.target.value)}>
                    <option value="">-- choose account --</option>
                    {accounts.map((a) => <option key={a.id} value={a.username}>{a.displayName} (@{a.username})</option>)}
                </select>
                <button onClick={submit}>Login</button>
            </div>
        </div>
    );
};

export default Login;
