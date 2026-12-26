# 💬 PingTalk

A full-stack, real-time chat application inspired by WhatsApp, built with the MERN stack, Socket.io and WebRTC.

**Live demo:** https://ping-talk-rho.vercel.app

> **Note:** The backend is self-hosted on a personal machine and exposed through ngrok. Login and messaging work only while that machine is online.

## ✨ Features

**Accounts**
- Signup with a 6-digit email OTP (sent through Resend)
- JWT authentication with bcrypt password hashing
- Protected routes and profile picture upload

**Messaging**
- Real-time text, image and voice messages
- Typing indicator and online/offline presence
- Read receipts and unread message counts
- User search

**Status**
- Text, photo and video statuses that expire automatically
- Viewers list and status replies

**Calls**
- One-to-one voice calls over WebRTC
- Call history

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Axios, Lucide Icons, React Hot Toast |
| Backend | Node.js, Express 5, Socket.io |
| Database | MongoDB Atlas with Mongoose |
| Auth | JSON Web Tokens, bcryptjs |
| Services | Cloudinary (media), Resend (email) |
| Hosting | Vercel (frontend), self-hosted + ngrok (backend) |

## 🏗️ Architecture

```mermaid
flowchart LR
    U[Browser] --> V[Vercel: React app]
    V -- "/api rewrite" --> N[ngrok tunnel]
    U -- "Socket.io (WebSocket)" --> N
    N --> B[Express server]
    B --> M[(MongoDB Atlas)]
    B --> R[Resend]
    U -- media upload --> C[Cloudinary]
    U <-. "WebRTC voice call" .-> U2[Other user]
```

## 📁 Project Structure

```
PingTalk/
├── backend/
│   ├── config/         # Database connection
│   ├── controllers/    # Auth, users, messages, status, calls
│   ├── middleware/     # JWT verification
│   ├── models/         # User, Message, Status, StatusReply, Call
│   ├── routes/         # REST routes
│   ├── utils/          # Email sender
│   └── server.js       # Express app and Socket.io events
└── frontend/
    ├── src/
    │   ├── api/        # Axios instance, Cloudinary upload
    │   ├── components/ # Chat window, sidebar, call overlay, status viewer
    │   ├── context/    # Auth and call state
    │   ├── pages/      # Login, signup, OTP, chat, status, profile
    │   └── utils/      # Offline cache helper
    └── vercel.json     # API rewrite to the backend
```

## 🚀 Getting Started

### Prerequisites

- Node.js (a current LTS release)
- A MongoDB Atlas cluster
- A Resend API key
- A Cloudinary account with an unsigned upload preset
- ngrok (only to expose your local backend)

### 1. Clone and install

```bash
git clone https://github.com/abdulhaleem4722/PingTalk.git
cd PingTalk
cd backend && npm install
cd ../frontend && npm install
```

### 2. Environment variables

Create `backend/.env`:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_string
RESEND_API_KEY=your_resend_api_key
PORT=5000
```

### 3. Project-specific settings

These values are currently set in code, so change them for your own deployment:

| File | What to change |
|---|---|
| `backend/server.js` | Allowed frontend origin (CORS, two places) |
| `backend/utils/sendEmail.js` | Sender address |
| `frontend/vercel.json` | Backend URL for `/api` |
| `frontend/src/context/AuthContext.jsx` | Backend URL for Socket.io |
| `frontend/src/api/cloudinary.js` | Cloud name and upload preset |

### 4. Run the backend and expose it

```bash
cd backend
npm start
```

In a second terminal:

```bash
ngrok http 5000
```

### 5. Deploy the frontend

Import the repository into Vercel and set the **Root Directory** to `frontend`.

> **Local frontend development:** `npm run dev` starts Vite, but API calls need a `/api` proxy in `vite.config.js`, and the backend CORS origin must include your local URL.

## 🔌 API Overview

All routes marked 🔒 require a `Bearer` token.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/signup` | Create account and send OTP |
| POST | `/api/auth/verify-otp` | Verify email |
| POST | `/api/auth/resend-otp` | Send a new OTP |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` 🔒 | Current user |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/users` 🔒 | Sidebar users |
| GET | `/api/users/search` 🔒 | Search users |
| PUT | `/api/users/profile` 🔒 | Update profile picture |
| GET / POST | `/api/messages/:receiverId` 🔒 | Read or send messages |
| PUT | `/api/messages/read/:senderId` 🔒 | Mark as read |
| GET / POST | `/api/status` 🔒 | List or create statuses |
| PUT | `/api/status/:statusId/view` 🔒 | Record a view |
| GET | `/api/status/:statusId/viewers` 🔒 | List viewers |
| DELETE | `/api/status/:statusId` 🔒 | Delete a status |
| POST | `/api/calls` 🔒 | Log a call |
| GET | `/api/calls/:otherUserId` 🔒 | Call history |

## 🗺️ Roadmap

- [ ] Authenticate Socket.io connections with the JWT
- [ ] Rate-limit OTP attempts
- [ ] "Delivered" message state
- [ ] TURN server for calls on restrictive networks
- [ ] Environment variables for URLs and origins
- [ ] Support multiple tabs or devices per user

## 👤 Author

**Abdul Haleem**: [@abdulhaleem4722](https://github.com/abdulhaleem4722)