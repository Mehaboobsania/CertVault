# CertVault — Smart Achievement Wallet

CertVault is a full-stack web application that discovers, organizes, deduplicates, and stores your certificates from multiple sources — Gmail, LinkedIn, file uploads, and manual entry — in one unified dashboard.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | Node.js + Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT (JSON Web Tokens) |
| Gmail | Google OAuth 2.0 + Gmail API |

---

## Project Structure

```
CertVault/
├── client/                  # React frontend (Vite)
│   ├── src/
│   │   ├── pages/           # All page components
│   │   ├── components/      # Layout + UI components
│   │   ├── context/         # AuthContext (JWT state)
│   │   └── services/        # Axios API service
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── server/                  # Express backend
│   ├── routes/              # Auth, Gmail, Certificates, LinkedIn, Connections
│   ├── models/              # Mongoose: User, Certificate, Connection
│   ├── services/
│   │   ├── dedupService.js          # SHA-256 hash deduplication
│   │   ├── certificateParser.js     # PDF + email NLP extraction
│   │   └── integrations/
│   │       ├── gmailService.js      # Gmail OAuth + fetch
│   │       ├── linkedinService.js   # LinkedIn JSON parser
│   │       └── futurePlatformService.js  # Template for new sources
│   ├── middleware/
│   │   └── auth.js          # JWT middleware
│   ├── index.js             # App entry point
│   ├── check-syntax.js      # `npm run build` syntax check
│   └── .env.example         # Environment variable template
│
└── README.md
```

---

## Setup Instructions

### Prerequisites

- Node.js v18+
- MongoDB (local or MongoDB Atlas)
- Google Cloud project with Gmail API enabled

---

### 1. Clone and install dependencies

```bash
# Install server dependencies
cd CertVault/server
npm install

# Install client dependencies
cd ../client
npm install
```

---

### 2. Configure environment variables

```bash
cd CertVault/server
cp .env.example .env
```

Edit `.env`:

```env
MONGO_URI=mongodb://localhost:27017/certvault
JWT_SECRET=your_super_secret_key_here
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5000/gmail/callback
CLIENT_URL=http://localhost:5173
PORT=5000
```

---

### 3. Set up Google OAuth (for Gmail integration)

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project (or use existing)
3. Enable **Gmail API**
4. Go to **APIs & Services → Credentials**
5. Create **OAuth 2.0 Client ID** (Web application type)
6. Add Authorized redirect URI: `http://localhost:5000/gmail/callback`
7. Copy **Client ID** and **Client Secret** to `.env`

---

### 4. Run the application

**Terminal 1 — Backend:**
```bash
cd CertVault/server
npm run dev
```
Server runs at: `http://localhost:5000`

**Terminal 2 — Frontend:**
```bash
cd CertVault/client
npm run dev
```
App runs at: `http://localhost:5173`

---

### 5. Build for production

**Frontend** (outputs static files to `client/dist/`):
```bash
cd CertVault/client
npm run build
```

**Backend** (no compilation step; `npm run build` runs a syntax check over all server files):
```bash
cd CertVault/server
npm run build
```

Run the built frontend with `npm run preview` (from `client/`) and start the backend with `npm start` (from `server/`).

> Note: the server only starts cleanly with `npm start` when MongoDB is reachable at `MONGO_URI`. A failed MongoDB connection is logged but does not crash the process; routes requiring the database will return errors until it connects.

---

## Testing

There are currently **no automated tests** in this project (no test script in `client/package.json` or `server/package.json`, no test files).

Useful verification without external services:

```bash
cd client && npm run build   # frontend production build
cd ../server && npm run build   # server syntax check
```

Running the app end-to-end requires **MongoDB** (`MONGO_URI`) and, for the Gmail integration, **Google OAuth credentials**. JWT auth works with any `JWT_SECRET`; no Google credentials are needed for register/login, manual entry, LinkedIn JSON import, or file upload.

---

## API Reference

### Auth
| Method | Route | Description |
|---|---|---|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login, returns JWT |
| GET | `/auth/me` | Get current user |

### Gmail
| Method | Route | Description |
|---|---|---|
| GET | `/gmail/connect` | Get Google OAuth URL |
| GET | `/gmail/callback` | OAuth callback handler |
| GET | `/gmail/fetch-certificates` | Sync certificates from Gmail |

### Certificates
| Method | Route | Description |
|---|---|---|
| GET | `/certificates` | List all certificates (filterable) |
| POST | `/certificates/upload` | Upload PDF/image |
| POST | `/certificates/manual` | Manually add certificate |
| DELETE | `/certificates/:id` | Delete certificate |
| GET | `/certificates/export` | Export as JSON or TXT |

### LinkedIn
| Method | Route | Description |
|---|---|---|
| POST | `/linkedin/import` | Import via JSON or form |

### Connections
| Method | Route | Description |
|---|---|---|
| GET | `/connections` | List all platform connections |
| POST | `/connections/connect` | Mark platform as connected |
| POST | `/connections/disconnect` | Disconnect a platform |

---

## Features

### Deduplication
Certificates are hashed using SHA-256 on `normalize(title) + normalize(platform)`. Importing the same certificate from multiple sources stores it **only once**.

### Extensibility
To add a new platform (e.g. Coursera):
1. Create `server/services/integrations/courseraService.js` using `futurePlatformService.js` as a template
2. `'coursera'` is already in the `Connection` model's platform enum; add `'coursera'` to the `Certificate` model's `source` enum if you create certificates with that source
3. Add a route in `server/routes/connections.js`
4. Add UI card in `client/src/pages/ConnectionsPage.jsx`

---

## Environment Variables Reference

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key for JWT signing |
| `GOOGLE_CLIENT_ID` | Google OAuth app client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth app client secret |
| `GOOGLE_REDIRECT_URI` | Must match Google Console setting |
| `CLIENT_URL` | Frontend URL for OAuth redirects |
| `PORT` | Server port (default: 5000) |
