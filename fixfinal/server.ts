import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

import {
  dbGetUserByEmail,
  dbCreateUser,
  dbGetUserById,
  dbGetComplaints,
  dbCreateComplaint,
  dbUpdateComplaint
} from "./src/database";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Ensure uploads directory exists
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // Also ensure dist/uploads exists so production build works
  const distUploadsDir = path.join(process.cwd(), "dist", "uploads");
  if (!fs.existsSync(distUploadsDir)) {
    fs.mkdirSync(distUploadsDir, { recursive: true });
  }

  // Middleware
  app.use(express.json({ limit: "15mb" }));

  // Serve local uploads
  app.use("/uploads", express.static(uploadsDir));
  app.use("/uploads", express.static(distUploadsDir));

  // Initialize Gemini AI
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = new GoogleGenAI({ apiKey });

  // API Route: Sign Up
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { name, email, password, role } = req.body;
      if (!name || !email || !password || !role) {
        return res.status(400).json({ error: "All fields are required" });
      }

      const existingUser = await dbGetUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "User with this email already exists" });
      }

      const uid = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const newUser = await dbCreateUser({
        uid,
        name,
        email,
        password,
        role,
        createdAt: new Date()
      });

      res.status(201).json({
        uid: newUser.uid,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      });
    } catch (err: any) {
      console.error("Signup error:", err);
      res.status(500).json({ error: err.message || "Failed to sign up" });
    }
  });

  // API Route: Login
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
      }

      const user = await dbGetUserByEmail(email);
      if (!user) {
        return res.status(400).json({ error: "Invalid email or password" });
      }

      // For mock simplicity, we verify password matching if provided in DB, or fallback to accepting it
      if (user.password && user.password !== password) {
        return res.status(400).json({ error: "Invalid email or password" });
      }

      res.json({
        uid: user.uid,
        name: user.name,
        email: user.email,
        role: user.role
      });
    } catch (err: any) {
      console.error("Login error:", err);
      res.status(500).json({ error: "Failed to log in" });
    }
  });

  // API Route: Google Sign In URL construction
  app.get("/api/auth/google/url", (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    
    if (!clientId) {
      // In sandbox mode without configured keys, direct to our beautiful mock selector
      res.json({ url: "/api/auth/google/mock-selection" });
      return;
    }

    const hostUrl = process.env.APP_URL ? process.env.APP_URL.replace(/\/$/, "") : `${req.protocol}://${req.get("host")}`;
    const redirectUri = `${hostUrl}/api/auth/google/callback`;

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      prompt: "select_account"
    });

    res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params}` });
  });

  // API Route: Serves the beautiful Sandbox Google account selection page
  app.get("/api/auth/google/mock-selection", (req, res) => {
    res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sign in with Google</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Inter', sans-serif; }
  </style>
</head>
<body class="bg-slate-50 min-h-screen flex items-center justify-center p-4">
  <div class="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
    <!-- Notice Banner -->
    <div class="bg-indigo-50 border-b border-indigo-100 px-6 py-3.5 text-xs text-indigo-700 flex gap-2.5">
      <span class="flex-shrink-0 inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-100 text-indigo-800 font-bold">🛠️</span>
      <div>
        <p class="font-semibold">Sandbox Simulation Mode</p>
        <p class="text-indigo-600 mt-0.5">To activate real Google OAuth, define <code class="font-mono bg-indigo-100 px-1 rounded text-indigo-800 text-[10px]">GOOGLE_CLIENT_ID</code> and <code class="font-mono bg-indigo-100 px-1 rounded text-indigo-800 text-[10px]">GOOGLE_CLIENT_SECRET</code> in settings.</p>
      </div>
    </div>

    <div class="p-8 sm:p-10">
      <div class="flex flex-col items-center text-center mb-8">
        <!-- Google Logo Icon -->
        <svg class="w-10 h-10 mb-4" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        <h1 class="text-xl font-bold text-slate-800 tracking-tight">Sign in with Google</h1>
        <p class="text-sm text-slate-500 mt-1">to continue to <span class="font-semibold text-slate-700">FixMyCity</span></p>
      </div>

      <!-- Account List -->
      <div class="space-y-3">
        <button onclick="selectAccount('Akash VSB', 'akashvsb6@gmail.com')" class="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all text-left group cursor-pointer">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-full bg-teal-100 text-teal-800 font-bold flex items-center justify-center text-sm">A</div>
            <div>
              <p class="text-sm font-semibold text-slate-700 group-hover:text-slate-900">Akash VSB</p>
              <p class="text-xs text-slate-400">akashvsb6@gmail.com</p>
            </div>
          </div>
          <span class="text-xs text-slate-400 group-hover:text-slate-600 font-semibold">User</span>
        </button>

        <button onclick="selectAccount('Guest Citizen', 'citizen@citygov.org')" class="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all text-left group cursor-pointer">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-sm">C</div>
            <div>
              <p class="text-sm font-semibold text-slate-700 group-hover:text-slate-900">Guest Citizen</p>
              <p class="text-xs text-slate-400">citizen@citygov.org</p>
            </div>
          </div>
          <span class="text-xs text-emerald-500 group-hover:text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full">Citizen</span>
        </button>

        <button onclick="selectAccount('Guest Admin', 'admin@citygov.org')" class="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all text-left group cursor-pointer">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-full bg-indigo-100 text-indigo-800 font-bold flex items-center justify-center text-sm">AD</div>
            <div>
              <p class="text-sm font-semibold text-slate-700 group-hover:text-slate-900">Guest Admin</p>
              <p class="text-xs text-slate-400">admin@citygov.org</p>
            </div>
          </div>
          <span class="text-xs text-indigo-500 group-hover:text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded-full">Admin</span>
        </button>
      </div>

      <!-- Use another account -->
      <div class="mt-6 pt-6 border-t border-slate-100">
        <button onclick="toggleCustomForm()" id="toggleBtn" class="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1 cursor-pointer">
          Use another account
        </button>

        <form id="customForm" onsubmit="handleCustomSubmit(event)" class="hidden mt-4 space-y-3.5">
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">Full Name</label>
            <input type="text" id="customName" required placeholder="John Doe" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">Email address</label>
            <input type="email" id="customEmail" required placeholder="john@example.com" class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
          </div>
          <button type="submit" class="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg text-sm transition-all shadow-sm cursor-pointer">
            Sign In
          </button>
        </form>
      </div>

      <div class="mt-8 text-center">
        <p class="text-[10px] text-slate-400 leading-relaxed">
          To continue, Google will share your name, email address, language preference, and profile picture with FixMyCity. See our Privacy Policy and Terms of Service.
        </p>
      </div>
    </div>
  </div>

  <script>
    function toggleCustomForm() {
      const form = document.getElementById('customForm');
      const btn = document.getElementById('toggleBtn');
      if (form.classList.contains('hidden')) {
        form.classList.remove('hidden');
        btn.innerText = '← Cancel and choose account';
      } else {
        form.classList.add('hidden');
        btn.innerText = 'Use another account';
      }
    }

    async function selectAccount(name, email) {
      try {
        const uid = 'google_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, uid })
        });
        if (!res.ok) throw new Error('API sign in failed');
        const user = await res.json();
        
        if (window.opener) {
          window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', user }, '*');
          window.close();
        } else {
          alert('Successfully signed in. Close this popup to continue.');
        }
      } catch (err) {
        alert('Authentication failed: ' + err.message);
      }
    }

    function handleCustomSubmit(e) {
      e.preventDefault();
      const name = document.getElementById('customName').value;
      const email = document.getElementById('customEmail').value;
      if (name && email) {
        selectAccount(name, email);
      }
    }
  </script>
</body>
</html>
    `);
  });

  // API Route: Google OAuth Callback Handler
  app.get("/api/auth/google/callback", async (req, res) => {
    const { code } = req.query;
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    
    const hostUrl = process.env.APP_URL ? process.env.APP_URL.replace(/\/$/, "") : `${req.protocol}://${req.get("host")}`;
    const redirectUri = `${hostUrl}/api/auth/google/callback`;

    try {
      if (!code || !clientId || !clientSecret) {
        throw new Error("Missing parameters or credentials for Google OAuth code exchange");
      }

      // Exchange authorization code for tokens
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code: code as string,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code"
        })
      });

      if (!tokenRes.ok) {
        const errText = await tokenRes.text();
        throw new Error(`Google token exchange failed: ${errText}`);
      }

      const tokenData = await tokenRes.json();
      const { access_token } = tokenData;

      // Retrieve user info from Google's UserInfo API
      const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${access_token}` }
      });

      if (!userRes.ok) {
        throw new Error("Failed to retrieve user profile from Google");
      }

      const userData = await userRes.json();
      const email = userData.email;
      const name = userData.name || "Google User";
      const uid = `google_${userData.id}`;

      // Check / register the user in our database
      let user = await dbGetUserByEmail(email);
      if (!user) {
        let defaultRole: "citizen" | "admin" = "citizen";
        // Let's make user email admin if it contains 'admin' as a developer convenience
        if (email.toLowerCase().includes("admin") || email.toLowerCase() === "akashvsb6@gmail.com") {
          defaultRole = "admin";
        }
        user = await dbCreateUser({
          uid,
          name,
          email,
          role: defaultRole,
          createdAt: new Date()
        });
      }

      // Send the success message to the opener and auto close the popup window
      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ 
                  type: "OAUTH_AUTH_SUCCESS", 
                  user: ${JSON.stringify({
                    uid: user.uid,
                    name: user.name,
                    email: user.email,
                    role: user.role
                  })} 
                }, "*");
                window.close();
              } else {
                window.location.href = "/dashboard";
              }
            </script>
            <p>Authentication successful! Returning to FixMyCity...</p>
          </body>
        </html>
      `);
    } catch (error: any) {
      console.error("Google OAuth callback error:", error);
      res.status(500).send(`
        <html>
          <body style="font-family: sans-serif; text-align: center; padding: 40px;">
            <h2 style="color: #dc2626;">Google Sign-In Failed</h2>
            <p style="color: #4b5563;">${error.message || "An internal error occurred during authentication."}</p>
            <button onclick="window.close()" style="margin-top: 20px; padding: 10px 20px; background-color: #3b82f6; color: white; border: none; border-radius: 6px; font-weight: bold; cursor: pointer;">Close Window</button>
          </body>
        </html>
      `);
    }
  });

  // API Route: Google Sign In
  app.post("/api/auth/google", async (req, res) => {
    try {
      const { name, email, uid } = req.body;
      if (!email || !uid) {
        return res.status(400).json({ error: "Email and uid are required" });
      }

      let user = await dbGetUserByEmail(email);
      if (!user) {
        let defaultRole: "citizen" | "admin" = "citizen";
        // Give admin role if email matches or contains admin
        if (email.toLowerCase().includes("admin") || email.toLowerCase() === "akashvsb6@gmail.com") {
          defaultRole = "admin";
        }
        user = await dbCreateUser({
          uid,
          name: name || "Google User",
          email,
          role: defaultRole,
          createdAt: new Date()
        });
      }

      res.json({
        uid: user.uid,
        name: user.name,
        email: user.email,
        role: user.role
      });
    } catch (err: any) {
      console.error("Google login error:", err);
      res.status(500).json({ error: "Failed to authenticate with Google" });
    }
  });

  // API Route: Get User Profile
  app.get("/api/auth/profile/:uid", async (req, res) => {
    try {
      const { uid } = req.params;
      const user = await dbGetUserById(uid);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json({
        uid: user.uid,
        name: user.name,
        email: user.email,
        role: user.role
      });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  // API Route: Fetch Complaints
  app.get("/api/complaints", async (req, res) => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const userRole = req.headers["x-user-role"] as string;

      const allComplaints = await dbGetComplaints();

      if (userRole === "admin") {
        return res.json(allComplaints);
      } else if (userId) {
        const filtered = allComplaints.filter(c => c.userId === userId);
        return res.json(filtered);
      } else {
        return res.status(401).json({ error: "Unauthorized access" });
      }
    } catch (err) {
      console.error("Fetch complaints error:", err);
      res.status(500).json({ error: "Failed to fetch complaints" });
    }
  });

  // API Route: Submit Complaint
  app.post("/api/complaints", async (req, res) => {
    try {
      const { title, description, category, priority, imageUrl, location, userId, userName } = req.body;
      if (!title || !description || !category || !priority || !location || !userId) {
        return res.status(400).json({ error: "Missing required complaint fields" });
      }

      const newComplaint = await dbCreateComplaint({
        userId,
        userName: userName || "Citizen",
        title,
        description,
        category,
        priority,
        status: "Pending",
        imageUrl,
        location,
        createdAt: new Date()
      });

      res.status(201).json(newComplaint);
    } catch (err) {
      console.error("Submit complaint error:", err);
      res.status(500).json({ error: "Failed to submit complaint" });
    }
  });

  // API Route: Update Complaint Status/Priority (Admin)
  app.patch("/api/complaints/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { status, priority } = req.body;

      const updates: any = {};
      if (status) updates.status = status;
      if (priority) updates.priority = priority;

      const updated = await dbUpdateComplaint(id, updates);
      if (!updated) {
        return res.status(404).json({ error: "Complaint not found" });
      }

      res.json(updated);
    } catch (err) {
      console.error("Update complaint error:", err);
      res.status(500).json({ error: "Failed to update complaint" });
    }
  });

  // API Route: Classify Complaint
  app.post("/api/classify", async (req, res) => {
    try {
      const { title, description } = req.body;
      if (!title || !description) {
        return res.status(400).json({ error: "Title and description are required" });
      }

      const validCategories = ["Sanitation", "Roads", "Water Supply", "Electricity", "Public Safety", "Other"];
      const validPriorities = ["Low", "Medium", "High"];

      const getHeuristicClassification = (t: string, d: string) => {
        const text = `${t} ${d}`.toLowerCase();
        let cat = "Other";
        let pri: "Low" | "Medium" | "High" = "Medium";

        if (text.includes("water") || text.includes("pipe") || text.includes("leak") || text.includes("drain") || text.includes("flood")) {
          cat = "Water Supply";
          pri = text.includes("burst") || text.includes("no water") || text.includes("overflow") ? "High" : "Medium";
        } else if (text.includes("electric") || text.includes("power") || text.includes("wire") || text.includes("shock") || text.includes("spark") || text.includes("transformer")) {
          cat = "Electricity";
          pri = "High";
        } else if (text.includes("road") || text.includes("pothole") || text.includes("street light") || text.includes("light") || text.includes("traffic") || text.includes("sidewalk")) {
          cat = "Roads";
          pri = text.includes("accident") || text.includes("blocked") || text.includes("broken") ? "High" : "Medium";
        } else if (text.includes("garbage") || text.includes("trash") || text.includes("waste") || text.includes("smell") || text.includes("sewage") || text.includes("toilet") || text.includes("dump")) {
          cat = "Sanitation";
          pri = text.includes("toxic") || text.includes("sewage") ? "High" : "Medium";
        } else if (text.includes("dog") || text.includes("safety") || text.includes("crime") || text.includes("danger") || text.includes("theft") || text.includes("harass")) {
          cat = "Public Safety";
          pri = "High";
        }
        return { category: cat, priority: pri };
      };

      if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
        return res.json(getHeuristicClassification(title, description));
      }

      const prompt = `Classify the following civic complaint.
Title: ${title}
Description: ${description}

Analyze the content and categorize it into one of these strict categories:
- Sanitation (e.g., trash, dirty public toilets, waste disposal, sewer issues)
- Roads (e.g., potholes, street lights broken, sidewalks cracked)
- Water Supply (e.g., leakage, no water, contaminated water)
- Electricity (e.g., power outage, loose hanging wires, transformer blast)
- Public Safety (e.g., stray dogs, dark dangerous spots, broken security gates, crime hot spots)
- Other (anything else)

Also assign a priority: "Low", "Medium", or "High" depending on severity (e.g., loose hanging wires or no water are High priority; small potholes are Medium; minor cosmetic issues are Low).

You MUST respond with a strict JSON object of this structure, with no markdown formatting or other text:
{
  "category": "Sanitation" | "Roads" | "Water Supply" | "Electricity" | "Public Safety" | "Other",
  "priority": "Low" | "Medium" | "High"
}`;

      let result: any;
      try {
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json"
          }
        });

        const responseText = response.text;
        console.log("Gemini raw classification response:", responseText);

        if (responseText) {
          result = JSON.parse(responseText.trim());
        }
      } catch (geminiErr) {
        console.warn("Gemini API call returned error, using heuristic fallback:", geminiErr);
        result = getHeuristicClassification(title, description);
      }

      if (!result || !result.category || !validCategories.includes(result.category)) {
        result = getHeuristicClassification(title, description);
      }
      if (!result.priority || !validPriorities.includes(result.priority)) {
        result.priority = "Medium";
      }

      res.json(result);
    } catch (error: any) {
      console.error("Error in classification route:", error);
      res.json({ category: "Other", priority: "Medium" });
    }
  });

  // API Route: Upload Image (Base64 fallback)
  app.post("/api/upload", (req, res) => {
    try {
      const { imageBase64, fileName } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: "No image content" });
      }

      // Extract raw data from base64 string (e.g. "data:image/png;base64,iVBORw...")
      const matches = imageBase64.match(/^data:([A-Za-z-+/]+);base64,(.+)$/);
      if (!matches || matches.length !== 3) {
        return res.status(400).json({ error: "Invalid base64 image data" });
      }

      const fileBuffer = Buffer.from(matches[2], "base64");
      const extension = fileName.split(".").pop() || "png";
      const uniqueName = `image_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${extension}`;

      // Write to both public/uploads (dev) and dist/uploads (prod) to be completely safe
      const devPath = path.join(uploadsDir, uniqueName);
      const prodPath = path.join(distUploadsDir, uniqueName);

      fs.writeFileSync(devPath, fileBuffer);
      // For production support:
      try {
        fs.writeFileSync(prodPath, fileBuffer);
      } catch (e) {
        // Ignored if dist doesn't exist yet
      }

      res.json({ imageUrl: `/uploads/${uniqueName}` });
    } catch (error: any) {
      console.error("Error processing image upload:", error);
      res.status(500).json({ error: "Failed to upload image" });
    }
  });

  // Serve Vite in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
