
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");
const http = require("http");

const app = express();

const allowedOrigins = [
    "http://localhost:5173",
    "https://code-editor-application-ten.vercel.app"
];

if (process.env.FRONTEND_URL) {
    const productionOrigin = process.env.FRONTEND_URL.replace(/\/$/, "");

    if (!allowedOrigins.includes(productionOrigin)) {
        allowedOrigins.push(productionOrigin);
    }
}

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

app.use(express.json());

app.get("/", (req, res) => {
    res.send("backend is running");
});

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"],
        credentials: true
    }
});

console.log("PORT:", process.env.PORT);
console.log("Allowed frontend origins:", allowedOrigins);

// Each room stores its code, language, users and their active sockets.
const rooms = new Map();

io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    let currentuser = null;
    let currentroom = null;

    socket.on("joined", ({ name, roomid, clientId } = {}) => {

        name = typeof name === "string" ? name.trim() : "";
        roomid = typeof roomid === "string" ? roomid.trim() : "";
        clientId = typeof clientId === "string" ? clientId : "";

        if (!name || !roomid || !clientId) {
            socket.emit("usererror", "Invalid username or room information.");
            return;
        }

        // Create the room if it does not exist.
        if (!rooms.has(roomid)) {
            rooms.set(roomid, {
                Users: new Set(),
                userSockets: new Map(),
                code: "//start from here",
                language: "javascript"
            });
        }

        const room = rooms.get(roomid);

        // Check whether this username belongs to another browser session.
        const existingUser = room.userSockets.get(name);

        if (existingUser && existingUser.clientId !== clientId) {
            socket.emit("usererror", "User already exists!!!");
            return;
        }

        // Replace the previous socket if this is the same browser session
        // reconnecting after a page refresh.
        if (existingUser && existingUser.socketId !== socket.id) {
            const previousSocket = io.sockets.sockets.get(
                existingUser.socketId
            );

            if (previousSocket) {
                previousSocket.data.replaced = true;
                previousSocket.leave(roomid);
                previousSocket.disconnect(true);
            }
        }

        // Remove this socket from its previous room, if necessary.
        if (currentroom && currentuser) {
            const oldroom = rooms.get(currentroom);

            if (
                oldroom &&
                oldroom.userSockets.get(currentuser)?.socketId === socket.id
            ) {
                oldroom.userSockets.delete(currentuser);
                oldroom.Users.delete(currentuser);

                io.to(currentroom).emit(
                    "userupdate",
                    Array.from(oldroom.Users)
                );
            }

            socket.leave(currentroom);
        }

        // Register the current socket.
        currentuser = name;
        currentroom = roomid;

        room.userSockets.set(name, {
            socketId: socket.id,
            clientId: clientId
        });

        room.Users.add(name);

        socket.join(roomid);

        console.log(`${name} joined room ${roomid}`);

        // Confirm joining and restore the editor state.
        socket.emit("joinsuccess", { name, roomid });

        socket.emit("codeupdated", room.code);
        socket.emit("languagechanged", room.language);

        // Update the user list for everyone in the room.
        io.to(roomid).emit(
            "userupdate",
            Array.from(room.Users)
        );
    });

    socket.on("languagechange", ({ roomid, language } = {}) => {
        const room = rooms.get(roomid);

        if (!room || currentroom !== roomid) return;

        room.language = language;

        io.to(roomid).emit("languagechanged", language);
    });

    socket.on("codechange", ({ roomid, code } = {}) => {
        const room = rooms.get(roomid);

        if (!room || currentroom !== roomid) return;

        room.code = code;

        socket.to(roomid).emit("codeupdated", code);
    });

    socket.on("typing", ({ roomid, name } = {}) => {
        if (currentroom !== roomid) return;

        socket.to(roomid).emit("usertyping", name);
    });

    socket.on("leave", () => {
        if (!currentroom || !currentuser) return;

        const room = rooms.get(currentroom);

        if (
            room &&
            room.userSockets.get(currentuser)?.socketId === socket.id
        ) {
            room.userSockets.delete(currentuser);
            room.Users.delete(currentuser);

            io.to(currentroom).emit(
                "userupdate",
                Array.from(room.Users)
            );
        }

        socket.leave(currentroom);

        currentroom = null;
        currentuser = null;
    });

    socket.on("disconnect", () => {
        // Do not remove a user when an old socket was replaced by a refresh.
        if (socket.data.replaced) return;

        if (!currentroom || !currentuser) return;

        const room = rooms.get(currentroom);

        // Only the currently registered socket can remove this user.
        if (
            room &&
            room.userSockets.get(currentuser)?.socketId === socket.id
        ) {
            room.userSockets.delete(currentuser);
            room.Users.delete(currentuser);

            io.to(currentroom).emit(
                "userupdate",
                Array.from(room.Users)
            );
        }

        console.log("User disconnected:", socket.id);
    });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
