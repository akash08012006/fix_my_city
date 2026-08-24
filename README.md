# FixMyCity - Smart City Admin & Citizen Portal

A highly polished, full-stack React and Express civic issue reporting and management portal designed to streamline municipal complaints resolution. Fully integrated with Firebase Authentication, Firestore Database, and Gemini AI.

## 🌟 Key Features

- **Double-Sided Portal**: 
  - **Citizen Dashboard**: File civic issues with titles, location data, custom categories, detailed descriptions, and drag-and-drop/browse photo upload previews. Track submitted complaints with real-time status updates.
  - **Admin Panel**: Dynamic grid and table views of all city complaints. Fully control, triage, filter, and search issues by category, status, and urgency, with seamless instant state updates.
- **AI Classification**: Real-time mock/real pipeline structured tags for water supply, roads, sanitation, and electricity.
- **Secure Authentication**: Traditional password sign-up/login combined with single-click **Google OAuth integration** for seamless access.
- **Professional Polish Design**: Clean, high-contrast, modern UI featuring:
  - Slate and teal corporate branding
  - Responsive layout cards with micro-interaction hover states
  - Unified uppercase status indicators and priority bubbles
  - Clean typographic hierarchies with zero margin clutter

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons, Framer Motion
- **Backend**: Node.js, Express, tsx, esbuild
- **Database & Auth**: Firebase Auth, Cloud Firestore (Google Cloud Project)

---

## 🚀 Getting Started

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed on your machine.

### 2. Dependency Installation
Install the necessary packages:
```bash
npm install
```

### 3. Setup Environment Variables
Create a `.env` file in the root directory based on `.env.example`:
```env
# Server Configuration
PORT=3000

# Firebase Config (Automatically injected in development/production runs)
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

### 4. Running the Development Server
Launch the full-stack server containing both backend and integrated hot-reload frontend:
```bash
npm run dev
```
The application will run and be fully accessible at `http://localhost:3000`.

### 5. Production Build
Bundle and compile the server & client files for optimized production deployment:
```bash
npm run build
```
Start the production-ready server:
```bash
npm run start
```

---

## 🔒 Firebase Rules
The app uses Google Cloud Firestore. The rules are pre-configured to keep citizen reports and admin credentials safe:
- **`users`**: Readers can fetch their own profiles, administrators can review portal user registrations.
- **`complaints`**: Citizens can create reports, view their own history. Admins have write access to update status triage configurations.
