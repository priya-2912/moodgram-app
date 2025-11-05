// src/components/PostCard.tsx
import React, { useState } from "react";
import API from "../services/api";
import { User } from "../App";

type Props = {
    post: any;
    currentUser: User;
    mood: string;
    onCommentSaved: () => void;
};

const PostCard: React.FC<Props> = ({ post, currentUser, mood, onCommentSaved }) => {
    const [comment, setComment] = useState("");
    const isSensitive = post.moodTag !== mood;

    const submitComment = async () => {
        if (!comment.trim()) return;
        await API.post("/comment", { postId: post.id, userId: currentUser.id, text: comment });
        setComment("");
        onCommentSaved();
    };

    const owner = post.owner || {};

    return (
        <div className="post-card">
            {/* Post Header */}
            <div className="post-header">
                <div className="post-user-info">
                    <strong>{owner.displayName}</strong> @{owner.username}
                </div>
                <span className="post-mood-tag">{post.moodTag}</span>
            </div>

            {/* Image */}
            <div className={`post-image-wrap ${isSensitive ? "blurred" : ""}`}>
                <img src={post.image} alt={post.caption} className="post-image" />
                {isSensitive && (
                    <div className="sensitive-overlay">
                        <p>Sensitive content</p>
                        <button onClick={() => (document.querySelector(`#p${post.id}`)?.classList.remove("blurred"))}>
                            View anyway
                        </button>
                    </div>
                )}
            </div>

            {/* Actions */}
            <div className="post-actions">
                ??  Comment
            </div>

            {/* Caption */}
            <div className="post-caption">
                <strong>{owner.displayName}</strong> {post.caption}
            </div>

            {/* Comments */}
            <div className="post-comments">
                {post.comments.map((c: any) => (
                    <div key={c.id}>
                        <strong>{c.userId}</strong> {c.text}
                    </div>
                ))}
            </div>

            {/* Add a comment */}
            <div className="post-comment-box">
                <input
                    placeholder="Add a comment..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                />
                <button onClick={submitComment}>Post</button>
            </div>
        </div>
    );
};

export default PostCard;
