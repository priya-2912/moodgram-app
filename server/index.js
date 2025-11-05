// server/index.js
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "db.json");
const PORT = 5000;

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "..", "public"))); // serve uploads

function readDb() {
    const raw = fs.readFileSync(DB_PATH, "utf8");
    return JSON.parse(raw);
}
function writeDb(db) {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

function recordActivity(db, userId, type, detail) {
    db.activity = db.activity || [];
    db.activity.push({ id: "act" + Date.now(), userId, type, detail, createdAt: new Date().toISOString() });
}

// simple login (username + password)
// simple login: works with username+password OR username-only (demo)
app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    const db = readDb();

    // allow username-only (for your dropdown screen)
    let user = db.accounts.find(a => a.username === username);

    // if a password was provided, require it to match
    if (password !== undefined) {
        user = db.accounts.find(a => a.username === username && a.password === password);
    }

    if (!user) return res.status(401).json({ error: "invalid credentials" });

    const safeUser = { ...user };
    delete safeUser.password;
    return res.json({ user: safeUser });
});
    

app.get("/api/accounts", (req, res) => {
    const db = readDb();
    const accountsSafe = db.accounts.map((a) => {
        const copy = { ...a };
        delete copy.password;
        return copy;
    });
    res.json(accountsSafe);
});

app.get("/api/posts", (req, res) => {
    const db = readDb();
    const posts = db.posts.map((p) => {
        const owner = db.accounts.find((a) => a.id === p.ownerId) || {};
        return { ...p, owner: { id: owner.id, username: owner.username, displayName: owner.displayName, bio: owner.bio } };
    });
    res.json(posts);
});

// follow/unfollow
app.post("/api/follow", (req, res) => {
    const { followerId, followId } = req.body;
    const db = readDb();
    const follower = db.accounts.find((a) => a.id === followerId);
    const follow = db.accounts.find((a) => a.id === followId);
    if (!follower || !follow) return res.status(404).json({ error: "account not found" });
    if (!follower.following.includes(followId)) follower.following.push(followId);
    if (!follow.followers.includes(followerId)) follow.followers.push(followerId);
    writeDb(db);
    res.json({ success: true });
});

app.post("/api/unfollow", (req, res) => {
    const { followerId, followId } = req.body;
    const db = readDb();
    const follower = db.accounts.find((a) => a.id === followerId);
    const follow = db.accounts.find((a) => a.id === followId);
    if (!follower || !follow) return res.status(404).json({ error: "account not found" });
    follower.following = follower.following.filter((id) => id !== followId);
    follow.followers = follow.followers.filter((id) => id !== followerId);
    writeDb(db);
    res.json({ success: true });
});

// comment on post
app.post("/api/comment", (req, res) => {
    const { postId, userId, text } = req.body;
    if (!postId || !userId || !text) return res.status(400).json({ error: "postId, userId, text required" });
    const db = readDb();
    const post = db.posts.find((p) => p.id === postId);
    if (!post) return res.status(404).json({ error: "post not found" });

    const comment = { id: "c" + Date.now(), userId, text, createdAt: new Date().toISOString() };
    post.comments.push(comment);

    // record activity
    recordActivity(db, userId, "comment", { postId, text });

    // AI assistant trigger rules (comments)
    const distressKeywords = ["sad", "depressed", "suicidal", "help", "anxious", "lonely", "hurt", "cry"];
    const textLower = text.toLowerCase();
    let notify = null;
    for (let k of distressKeywords) {
        if (textLower.includes(k)) {
            notify = {
                id: "n" + Date.now(),
                userId,
                message: "Hey — I noticed your recent comments and I just wanted to check in. Are you doing okay? Would you like to talk to a human counselor?",
                createdAt: new Date().toISOString(),
                read: false
            };
            break;
        }
    }

    const userCommentsOnThis = post.comments.filter((c) => c.userId === userId);
    if (!notify && userCommentsOnThis.length >= 3) {
        notify = {
            id: "n" + Date.now(),
            userId,
            message: "I've seen that you're commenting frequently. Would you like some support?",
            createdAt: new Date().toISOString(),
            read: false
        };
    }

    if (notify) db.notifications.push(notify);
    writeDb(db);
    res.json({ success: true, post, notification: notify });
});

// messages: send
app.post("/api/messages/send", (req, res) => {
    const { from, to, text } = req.body;
    if (!from || !to || !text) return res.status(400).json({ error: "from,to,text required" });
    const db = readDb();
    const sender = db.accounts.find((a) => a.id === from);
    const recipient = db.accounts.find((a) => a.id === to);
    if (!sender || !recipient) return res.status(404).json({ error: "account not found" });

    const msg = { id: "m" + Date.now(), from, to, text, createdAt: new Date().toISOString() };
    db.messages = db.messages || [];
    db.messages.push(msg);

    // record activity
    recordActivity(db, from, "message_sent", { to, text });

    // AI assistant rule: if message contains distress keywords -> notify sender
    const distressKeywords = ["sad", "depressed", "suicidal", "help", "anxious", "lonely", "hurt", "cry"];
    const tLower = text.toLowerCase();
    let notify = null;
    for (let k of distressKeywords) {
        if (tLower.includes(k)) {
            notify = {
                id: "n" + Date.now(),
                userId: from,
                message: "I noticed your message. Are you okay? Do you want to talk to someone?",
                createdAt: new Date().toISOString(),
                read: false
            };
            break;
        }
    }
    if (notify) db.notifications.push(notify);

    writeDb(db);
    res.json({ success: true, msg, notification: notify });
});

// messages: fetch conversation (between two users)
app.get("/api/messages/:userA/:userB", (req, res) => {
    const { userA, userB } = req.params;
    const db = readDb();
    const conv = (db.messages || []).filter((m) =>
        (m.from === userA && m.to === userB) || (m.from === userB && m.to === userA)
    );
    res.json(conv);
});

// get notifications for a user
app.get("/api/notifications/:userId", (req, res) => {
    const { userId } = req.params;
    const db = readDb();
    const notifs = (db.notifications || []).filter((n) => n.userId === userId);
    res.json(notifs);
});

app.post("/api/notifications/read", (req, res) => {
    const { id } = req.body;
    const db = readDb();
    const n = (db.notifications || []).find((x) => x.id === id);
    if (n) n.read = true;
    writeDb(db);
    res.json({ success: true });
});

app.listen(PORT, () => {
    console.log(`Moodgram server running on http://localhost:${PORT}`);
});
