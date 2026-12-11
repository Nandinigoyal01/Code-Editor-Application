
import { useState, useEffect, useRef } from "react";
import { z } from "zod";
import toast from "react-hot-toast";
import { io } from "socket.io-client";
import Editor from "@monaco-editor/react";
import { BsEmojiSmileFill } from "react-icons/bs";

import "./assets/App.css";

const socket = io(import.meta.env.VITE_SOCKET_URL, {
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000
});

// A stable ID identifies this browser tab across page refreshes.
const getClientId = () => {
    let clientId = sessionStorage.getItem("clientId");

    if (!clientId) {
        clientId = crypto.randomUUID();
        sessionStorage.setItem("clientId", clientId);
    }

    return clientId;
};

function App() {

    const [name, setName] = useState(
        sessionStorage.getItem("name") || ""
    );

    const [roomid, setRoomId] = useState(
        sessionStorage.getItem("roomid") || ""
    );

    const [isjoined, setIsJoined] = useState(
        sessionStorage.getItem("isjoined") === "true"
    );

    const [language, setLanguage] = useState("javascript");
    const [users, setUsers] = useState([]);
    const [code, setCode] = useState("//start your code here");
    const [copySuccess, setCopySuccess] = useState("");
    const [typing, setTyping] = useState("");

    const pendingJoinRef = useRef(null);

    // Register Socket.IO listeners and handle automatic reconnection.
    useEffect(() => {

        const handleConnect = () => {
            console.log("Socket connected:", socket.id);

            // A user may have submitted the form before connecting.
            if (pendingJoinRef.current) {
                socket.emit("joined", pendingJoinRef.current);
                pendingJoinRef.current = null;
                return;
            }

            // Restore the previous room after refresh or reconnection.
            const savedJoined = sessionStorage.getItem("isjoined");
            const savedRoomId = sessionStorage.getItem("roomid");
            const savedUserName = sessionStorage.getItem("name");

            if (
                savedJoined === "true" &&
                savedRoomId &&
                savedUserName
            ) {
                socket.emit("joined", {
                    name: savedUserName,
                    roomid: savedRoomId,
                    clientId: getClientId()
                });
            }
        };

        const handleConnectError = (error) => {
            console.error("Socket connection error:", error.message);
        };

        const handleDisconnect = (reason) => {
            console.log("Socket disconnected:", reason);
        };

        const handleLanguageChanged = (newLanguage) => {
            setLanguage(newLanguage);
        };

        const handleUserUpdate = (updatedUsers) => {
            setUsers(updatedUsers);
        };

        const handleUserTyping = (userName) => {
            setTyping(`${userName.slice(0, 8)}... is Typing`);

            setTimeout(() => {
                setTyping("");
            }, 2000);
        };

        const handleCodeUpdated = (updatedCode) => {
            setCode(updatedCode);
        };

        const handleUserError = (message) => {
            toast.error(message);

            setIsJoined(false);
            setUsers([]);

            sessionStorage.removeItem("isjoined");
        };

        const handleJoinSuccess = ({ name, roomid }) => {
            setIsJoined(true);

            setName(name);
            setRoomId(roomid);

            sessionStorage.setItem("name", name);
            sessionStorage.setItem("roomid", roomid);
            sessionStorage.setItem("isjoined", "true");

            toast.success("Joined room successfully!");
        };

        // Register listeners before attempting to rejoin.
        socket.on("connect", handleConnect);
        socket.on("connect_error", handleConnectError);
        socket.on("disconnect", handleDisconnect);

        socket.on("languagechanged", handleLanguageChanged);
        socket.on("userupdate", handleUserUpdate);
        socket.on("usertyping", handleUserTyping);
        socket.on("codeupdated", handleCodeUpdated);
        socket.on("usererror", handleUserError);
        socket.on("joinsuccess", handleJoinSuccess);

        // If already connected, restore the room immediately.
        if (socket.connected) {
            handleConnect();
        }

        return () => {
            socket.off("connect", handleConnect);
            socket.off("connect_error", handleConnectError);
            socket.off("disconnect", handleDisconnect);

            socket.off("languagechanged", handleLanguageChanged);
            socket.off("userupdate", handleUserUpdate);
            socket.off("usertyping", handleUserTyping);
            socket.off("codeupdated", handleCodeUpdated);
            socket.off("usererror", handleUserError);
            socket.off("joinsuccess", handleJoinSuccess);
        };

    }, []);

    // Form validation.
    const formSchema = z.object({
        roomid: z.string().trim().min(1, "Please enter a room ID"),

        name: z.string()
            .trim()
            .min(3, "Username must be at least 3 characters")
            .max(20, "Username cannot exceed 20 characters")
            .regex(
                /^[a-zA-Z0-9_ ]+$/,
                "Username can only contain letters, numbers, spaces and _"
            )
    });

    // Join room.
    const handlesubmit = (e) => {
        e.preventDefault();

        const result = formSchema.safeParse({
            name,
            roomid
        });

        if (!result.success) {
            toast.error(result.error.issues[0].message);
            return;
        }

        const joinData = {
            name: result.data.name,
            roomid: result.data.roomid,
            clientId: getClientId()
        };

        if (socket.connected) {
            socket.emit("joined", joinData);
        } else {
            pendingJoinRef.current = joinData;

            toast.loading("Connecting to server...");

            socket.connect();
        }
    };

    // Copy room ID.
    const handleclick = async () => {
        try {
            await navigator.clipboard.writeText(roomid);

            setCopySuccess("Copied!");

            setTimeout(() => {
                setCopySuccess("");
            }, 2000);

        } catch (error) {
            toast.error("Unable to copy room ID.");
        }
    };

    // Leave room.
    const handleleave = () => {
        socket.emit("leave");

        pendingJoinRef.current = null;

        setName("");
        setRoomId("");
        setIsJoined(false);
        setUsers([]);
        setCode("//start your code here");
        setLanguage("javascript");

        sessionStorage.removeItem("name");
        sessionStorage.removeItem("roomid");
        sessionStorage.removeItem("isjoined");
    };

    // Update code.
    const handleCodeChange = (newcode) => {
        if (newcode === undefined) return;

        setCode(newcode);

        if (socket.connected && isjoined) {
            socket.emit("codechange", {
                roomid,
                code: newcode
            });

            socket.emit("typing", {
                roomid,
                name
            });
        }
    };

    // Change programming language.
    const handlelanguage = (e) => {
        const newlanguage = e.target.value;

        setLanguage(newlanguage);

        if (socket.connected && isjoined) {
            socket.emit("languagechange", {
                roomid,
                language: newlanguage
            });
        }
    };

    // Join form.
    if (!isjoined) {
        return (
            <>
                <form onSubmit={handlesubmit}>
                    <h1>
                        Let's code!!! <BsEmojiSmileFill />
                    </h1>

                    <div>
                        <label>Name:</label>

                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>

                    <div>
                        <label>Room Id:</label>

                        <input
                            type="text"
                            value={roomid}
                            onChange={(e) => setRoomId(e.target.value)}
                        />
                    </div>

                    <button type="submit">
                        Enter the room
                    </button>
                </form>
            </>
        );
    }

    // Editor page.
    return (
        <>
            <div className="editor-page">

                <div className="sidebar">

                    <h1>welcome to editor page!!!</h1>

                    <h1>your roomid: {roomid}</h1>

                    <button onClick={handleclick}>
                        copy roomId
                    </button>

                    {copySuccess && (
                        <span className="copy-success">
                            {copySuccess}
                        </span>
                    )}

                    <h3>Users in Room:</h3>

                    <ul>
                        {users.map((user, index) => (
                            <li key={index}>
                                {user.slice(0, 8)}...
                            </li>
                        ))}
                    </ul>

                    <p className="typing-indicator">
                        {typing}
                    </p>

                    <select
                        className="language-selector"
                        value={language}
                        onChange={handlelanguage}
                    >
                        <option value="javascript">JavaScript</option>
                        <option value="cpp">C++</option>
                        <option value="python">Python</option>
                        <option value="java">Java</option>
                    </select>

                    <button onClick={handleleave}>
                        leave the room
                    </button>

                </div>

                <div className="editor-wrapper">

                    <Editor
                        height="100%"
                        defaultLanguage={language}
                        language={language}
                        value={code}
                        onChange={handleCodeChange}
                        theme="vs-dark"
                        options={{
                            minimap: {
                                enabled: false
                            },
                            fontSize: 14
                        }}
                    />

                </div>

            </div>
        </>
    );
}

export default App;
