// src/components/Feed.tsx
import React, { useCallback, useEffect, useState } from "react";
import API from "../services/api";
import PostCard from "./PostCard";
import { User } from "../App";

type Props = {
    user: User;
    mood: string;
    onNotifications: (n: any[]) => void;
};

const Feed: React.FC<Props> = ({ user, mood, onNotifications }) => {
    const [posts, setPosts] = useState<any[]>([]);
    const [accounts, setAccounts] = useState<any[]>([]);

    // fetchAll wrapped in useCallback so it can be safely used in useEffect deps
    const fetchAll = useCallback(async () => {
        try {
            const postsRes = await API.get("/posts");
            setPosts((postsRes.data as any[]).reverse());

            const accountsRes = await API.get("/accounts");
            setAccounts(accountsRes.data as any[]);

            const notifsRes = await API.get(`/notifications/${user.id}`);
            onNotifications(notifsRes.data as any[]);
        } catch (err) {
            console.error("fetchAll error", err);
        }
    }, [user.id, onNotifications]); // include dependencies used inside

    useEffect(() => {
        // initial load
        fetchAll();

        // periodically refresh (e.g., notifications/comments) — clean up on unmount
        const t = setInterval(fetchAll, 5000);
        return () => clearInterval(t);
    }, [fetchAll]); // use fetchAll as dependency

    const handleFollow = async (followId: string) => {
        try {
            await API.post("/follow", { followerId: user.id, followId });
            fetchAll();
        } catch (err) {
            console.error("follow error", err);
        }
    };

    const handleUnfollow = async (followId: string) => {
        try {
            await API.post("/unfollow", { followerId: user.id, followId });
            fetchAll();
        } catch (err) {
            console.error("unfollow error", err);
        }
    };

    return (
        <div className="feed-wrap">
            <aside className="sidebar">
                <h4>Profiles</h4>
                <div>
                    {accounts.map((a) => (
                        <div key={a.id} className="profile-row">
                            <div className="profile-name">
                                {a.displayName} <small>@{a.username}</small>
                            </div>
                            {a.id !== user.id && (a.followers.includes(user.id) ? (
                                <button onClick={() => handleUnfollow(a.id)} className="unfollow-btn">Unfollow</button>
                            ) : (
                                <button onClick={() => handleFollow(a.id)} className="follow-btn">Follow</button>
                            ))}
                        </div>
                    ))}
                </div>
            </aside>

            <section className="posts">
                {posts.map((p) => (
                    <PostCard key={p.id} post={p} currentUser={user} mood={mood} onCommentSaved={() => fetchAll()} />
                ))}
            </section>
        </div>
    );
};

export default Feed;
