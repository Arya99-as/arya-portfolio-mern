# MERN Stack Portfolio Application — Arya A. Sutar

A clean, production-ready, and **viva-friendly MERN Stack Application** (MongoDB, Express.js, React 18, Node.js) built for **Arya A. Sutar** (B.Tech Computer Science & Engineering, 2023–2027).

Preserves 100% of the original **IDE / Terminal aesthetic**, design tokens, and animations, backed by a Node.js + Express REST API and a MongoDB database with Mongoose schemas.

---

## 🏛️ MERN Stack Architecture (Viva-Friendly Summary)

1. **React 18 + Vite (Frontend)**: Handles UI rendering, components (`Navbar`, `Hero`, `About`, `Skills`, `Projects`, `Experience`, `Education`, `Achievements`, `Contact`), state management, and user interactions.
2. **Express.js (Server Framework)**: Handles HTTP requests, CORS headers, validation middleware, and REST API routing.
3. **Node.js (Backend Runtime)**: Runs the server application asynchronously.
4. **MongoDB (Database)**: Stores document collections for `projects`, `achievements`, `galleries`, `contacts`, and `admins`.
5. **Mongoose (ODM)**: Provides strict schema definition, field validation, and database query methods.
6. **REST API**: Connects the React client with the Express backend using standardized JSON endpoints (`/api/projects`, `/api/achievements`, `/api/gallery`, `/api/contact`, `/api/stats`).
7. **Contact Form Submission**: On the live site, a Vercel function validates the message and Google Apps Script saves it in a Google Sheet and sends an email.
8. **Content**: The live site shows the projects and achievements built into the React code (`Projects.jsx`, `data/achievements.js`).
9. **Dynamic Portfolio Statistics**: Calculated directly from MongoDB document counts (`Project.countDocuments()`, `Achievement.countDocuments()`, `Gallery.countDocuments()`, `Contact.countDocuments()`).
10. **Environment Variables**: `.env` protects database credentials (`MONGO_URI`), secret keys (`JWT_SECRET`), and server configuration (`PORT=5050`).

---

## 🚀 Live Setup: Vercel + Google Sheets

The live site needs only the `client/` folder:

```text
Visitor → React form → /api/contact (Vercel function) → Google Apps Script → row in your Sheet + email to you
```

The Express and MongoDB code in `server/` is kept for study and is **not used by the live site**.

### 1. Google Sheet
1. Create a Sheet, then open **Extensions > Apps Script**.
2. Replace the code with `google-apps-script/Code.gs` and save.
3. Choose `setup` in the toolbar, click **Run** and allow access. Copy the secret from the log.
4. **Deploy > New deployment > Web app**: execute as **Me**, access **Anyone**. Copy the URL ending in `/exec`.

After changing the script, use **Deploy > Manage deployments > Edit > New version** so the URL stays the same.

### 2. Vercel
Import the repository with **Root Directory** set to `client` and add:

| Key | Value |
| :--- | :--- |
| `APPS_SCRIPT_URL` | The `/exec` URL |
| `APPS_SCRIPT_SECRET` | The secret printed by `setup` |

Never commit these values or give them a `VITE_` prefix. Redeploy after changing them.

---

## 📁 Project Directory Structure

```text
portfolio/
├── client/                      # ⚛️ React 18 + Vite Frontend
│   ├── src/
│   │   ├── components/          # Navbar, Hero, About, Skills, Projects, Achievements, Contact, Footer
│   │   ├── services/            # api.js (Fetch REST API client helper methods)
│   │   ├── data/                # Static fallback datasets
│   │   ├── index.css            # Preserved IDE styling tokens & responsive CSS
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── public/                  # Static assets (/assets/images, /assets/videos, /assets/resume)
│   ├── package.json
│   └── vite.config.js
│
├── server/                      # 🚀 Node.js + Express.js + MongoDB Backend
│   ├── config/
│   │   └── db.js                # MongoDB Mongoose database connection
│   ├── models/
│   │   ├── Project.js           # Mongoose Project Schema
│   │   ├── Achievement.js       # Mongoose Achievement Schema
│   │   ├── Gallery.js           # Mongoose Gallery Schema
│   │   └── Contact.js           # Mongoose Contact Message Schema
│   ├── controllers/
│   │   ├── projectController.js # CRUD REST API logic for Projects
│   │   ├── achievementController.js # CRUD REST API logic for Achievements
│   │   ├── galleryController.js # GET, POST, DELETE REST API logic for Gallery
│   │   ├── contactController.js # POST & GET Contact Messages API
│   │   └── statsController.js   # Dynamic database counts API
│   ├── routes/
│   │   ├── projectRoutes.js     # /api/projects routes
│   │   ├── achievementRoutes.js # /api/achievements routes
│   │   ├── galleryRoutes.js     # /api/gallery routes
│   │   ├── contactRoutes.js     # /api/contact routes
│   │   └── statsRoutes.js       # /api/stats routes
│   ├── middleware/
│   │   ├── errorMiddleware.js   # Centralized error handler
│   │   └── authMiddleware.js    # JWT admin security header middleware
│   ├── services/
│   │   └── emailService.js      # Nodemailer SMTP email service
│   ├── seed.js                  # Pre-populated datasets for Projects, Achievements, Gallery
│   ├── server.js                # Main Express server listener (Port 5050)
│   └── package.json
│
├── .env                         # Environment variables (Mongo URI, Port, Secrets)
├── .env.example
├── .gitignore
└── README.md
```

---

## 🛠️ How to Run & Test locally

### 1. Start Express Backend Server
```bash
cd server
npm install
npm run dev
```

### 2. Start React Frontend Client
```bash
cd client
npm install
npm run dev
```
Runs on `http://localhost:5173`. The contact form needs the Vercel function, so it only works on the deployed site or with `npx vercel dev`.

### 3. Run the contact form tests
```bash
cd client
npm test
```
