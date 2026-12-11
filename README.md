# Real-Time Collaborative Code Editor

A real-time collaborative code editor that allows multiple users to join the same room and write code together. Code changes and programming language selections are synchronized across connected users using Socket.IO.

## Live Demo

- **Frontend:** [Code Editor Application](https://code-editor-application-ten.vercel.app/)
- **Backend:** [Backend Server](https://code-editor-application.onrender.com/)

## Features

- Real-time collaborative code editing
- Join rooms using a unique Room ID
- Multiple users can collaborate in the same room
- Live code synchronization
- Synchronized programming language selection
- Displays active users in each room
- Prevents duplicate usernames within a room
- Monaco Editor for a VS Code-like editing experience
- Real-time typing indicator
- Session persistence using `sessionStorage`
- Form validation using Zod
- Toast notifications for user feedback
- Responsive editor interface

## Tech Stack

### Frontend
- React.js
- Vite
- JavaScript
- Monaco Editor
- Socket.IO Client
- Zod
- React Hot Toast
- React Icons
- CSS

### Backend
- Node.js
- Express.js
- Socket.IO
- CORS
- dotenv

## How It Works

1. A user enters their username and Room ID.
2. The frontend establishes a connection with the Socket.IO server.
3. The user joins the requested room.
4. The backend maintains room information, including connected users, code, and selected programming language.
5. Code changes are broadcast to other users in the same room.
6. Programming language changes are synchronized across all users in the room.
7. The active user list updates when users join or leave.
8. Typing activity is communicated to other users in real time.

## Project Structure

```text
Code-Editor-Application/
│
├── Backend/
│   ├── index.js
│   ├── package.json
│   └── package-lock.json
│
├── Frontend/
│   ├── src/
│   │   ├── assets/
│   │   │   └── App.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── package-lock.json
│
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Nandinigoyal01/Code-Editor-Application.git

cd Code-Editor-Application
```

### 2. Backend Setup

```bash
cd Backend
npm install
```

Create a `.env` file inside the `Backend` folder:

```env
PORT=5000
FRONTEND_URL=http://localhost:5173
```

Start the backend server:

```bash
npm start
```

The backend will run at:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open another terminal:

```bash
cd Frontend
npm install
```

Create the following environment files inside the `Frontend` folder.

**.env.development**

```env
VITE_SOCKET_URL=http://localhost:5000
```

**.env.production**

```env
VITE_SOCKET_URL=https://code-editor-application.onrender.com
```

Replace the production URL with your actual deployed backend URL if different.

Start the frontend:

```bash
npm run dev
```

The application will normally be available at:

```text
http://localhost:5173
```

## Environment Configuration

The application uses separate environment configurations for local development and production.

| Environment | Socket.IO Server |
|---|---|
| Development | `http://localhost:5000` |
| Production | `https://code-editor-application.onrender.com` |

Vite automatically loads `.env.development` during development and `.env.production` during production builds.

The backend CORS configuration allows connections from both the local frontend and deployed frontend.

### Backend Production Environment Variables

Configure the following environment variable in the Render dashboard:

```env
PORT=5000
FRONTEND_URL=https://code-editor-application-ten.vercel.app
```

## Deployment

The application is deployed using:

- **Frontend:** Vercel
- **Backend:** Render
- **Version Control:** GitHub

### Production Deployment Steps

1. Push the latest code to GitHub.
2. Deploy the frontend using Vercel.
3. Deploy the backend using Render.
4. Configure the production environment variables.
5. Add the deployed frontend URL to the backend's allowed CORS origins.
6. Verify the Socket.IO connection between the frontend and backend.

## Future Improvements

- User authentication and authorization
- Database integration for persistent room storage
- Support for additional programming languages
- Integrated code execution
- File and folder management
- Improved conflict handling for simultaneous edits
- Persistent room history

## Author

**Nandini Goyal**

B.Tech Computer Science & Engineering

- **GitHub:** [Nandinigoyal01](https://github.com/Nandinigoyal01)
