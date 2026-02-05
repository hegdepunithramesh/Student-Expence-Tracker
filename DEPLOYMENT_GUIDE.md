# 🚀 DEPLOYMENT GUIDE - Student Expense Tracker

## 📦 Part 1: Create GitHub Repository

### Step 1: Initialize Git (if not already done)
```bash
cd "C:\Users\Punith\Desktop\DBMS PROJECT\StudentExpenseTracker-main"
git init
```

### Step 2: Create .gitignore
```bash
# Already exists, but verify it includes:
node_modules/
.env
*.log
dist/
build/
uploads/profiles/*
!uploads/profiles/.gitkeep
```

### Step 3: Create GitHub Repository
1. Go to **https://github.com**
2. Click **"New Repository"** (green button)
3. Repository name: `student-expense-tracker`
4. Description: `Full-stack expense tracking app with budget management`
5. Choose **Public** or **Private**
6. **DON'T** initialize with README (we have code already)
7. Click **"Create Repository"**

### Step 4: Push to GitHub
```bash
# Add all files
git add .

# Commit
git commit -m "Initial commit: Student Expense Tracker with budget refund feature"

# Add remote (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/student-expense-tracker.git

# Push to GitHub
git branch -M main
git push -u origin main
```

---

## ☁️ Part 2: Hosting Options

### 🎯 **OPTION A: Deploy Both Together (EASIEST)**
- **Everything:** Railway or Render
- **Database:** Included
- **Time:** 15 minutes
- **One command deployment!**

### 🎯 **OPTION B: Separate Deployment (More Control)**
- **Frontend:** Vercel or Netlify
- **Backend:** Render or Railway
- **Database:** Railway or PlanetScale

---

## � EASIEST: DEPLOY EVERYTHING TOGETHER

### **Method 1: Railway (ONE-CLICK MONOREPO)**

#### Why Railway for Everything?
✅ Deploy frontend + backend + database together  
✅ One dashboard for everything  
✅ Auto-deploys on git push  
✅ FREE: 500 hours/month  
✅ No separate configurations needed  

#### Steps:

**1. Prepare Your Project Structure**
```bash
# Already good! Your structure:
StudentExpenseTracker-main/
├── frontend/
├── backend/
└── railway.json (we'll create this)
```

**2. Create `railway.json` in root:**
```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS"
  },
  "deploy": {
    "numReplicas": 1,
    "sleepApplication": false,
    "restartPolicyType": "ON_FAILURE"
  }
}
```

**3. Create `Procfile` in root:**
```
web: cd backend && npm start
```

**4. Deploy to Railway:**
1. Go to **https://railway.app**
2. Sign up with **GitHub**
3. Click **"New Project"**
4. Select **"Deploy from GitHub repo"**
5. Choose your `student-expense-tracker` repo
6. Railway auto-detects everything!

**5. Add MySQL Database:**
1. In your Railway project
2. Click **"+ New"**
3. Select **"Database" → "MySQL"**
4. Wait 2 minutes for creation
5. Click on **MySQL** service
6. Go to **"Connect"** → **"Query"**
7. Paste your `COMPLETE_DATABASE_WITH_BUDGET_REFUND.sql`
8. Execute!

**6. Connect Backend to Database:**
1. Click on your **app** service (not MySQL)
2. Go to **"Variables"** tab
3. Click **"+ New Variable"** → **"Reference"**
4. Link these from MySQL:
   - `DB_HOST` → `MYSQLHOST`
   - `DB_PORT` → `MYSQLPORT`
   - `DB_USER` → `MYSQLUSER`
   - `DB_PASSWORD` → `MYSQLPASSWORD`
   - `DB_NAME` → `MYSQLDATABASE`
5. Add manually:
   - `JWT_SECRET` = `your-secret-key-xyz123`
   - `PORT` = `5000`

**7. Build Frontend and Serve:**
Create `backend/public` folder link or modify `backend/index.js`:
```javascript
// Serve frontend in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
  });
}
```

**8. Update Build Command:**
In Railway settings or create `railway.toml`:
```toml
[build]
command = "cd frontend && npm install && npm run build && cd ../backend && npm install"

[deploy]
startCommand = "cd backend && npm start"
```

**DONE!** Your app is live at: `https://your-app.railway.app` 🎉

---

### **Method 2: Render (ONE SERVICE MONOREPO)**

#### Steps:

**1. Create `render.yaml` in root:**
```yaml
services:
  - type: web
    name: student-expense-tracker
    env: node
    region: singapore
    plan: free
    buildCommand: |
      cd frontend && npm install && npm run build
      cd ../backend && npm install
    startCommand: cd backend && npm start
    envVars:
      - key: DB_HOST
        sync: false
      - key: DB_PORT
        value: 3306
      - key: DB_USER
        sync: false
      - key: DB_PASSWORD
        sync: false
      - key: DB_NAME
        value: expense_tracker_db
      - key: JWT_SECRET
        generateValue: true
      - key: PORT
        value: 5000
      - key: NODE_ENV
        value: production

databases:
  - name: expense-tracker-db
    databaseName: expense_tracker_db
    user: expense_user
    region: singapore
    plan: free
```

**2. Update `backend/index.js` to serve frontend:**
```javascript
const path = require('path');

// Serve frontend static files
if (process.env.NODE_ENV === 'production') {
  const frontendPath = path.join(__dirname, '../frontend/dist');
  app.use(express.static(frontendPath));
  
  // Handle React routing
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
  });
}
```

**3. Deploy:**
1. Push to GitHub
2. Go to **https://render.com**
3. **New** → **Blueprint**
4. Connect repository
5. Render reads `render.yaml` and sets up everything!

**DONE!** One URL for everything: `https://student-expense-tracker.onrender.com` 🎉

---

### **Method 3: Vercel (Frontend + Backend Serverless)**

#### Steps:

**1. Create `vercel.json` in root:**
```json
{
  "version": 2,
  "builds": [
    {
      "src": "frontend/package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "dist"
      }
    },
    {
      "src": "backend/index.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "backend/index.js"
    },
    {
      "src": "/(.*)",
      "dest": "frontend/dist/$1"
    }
  ]
}
```

**2. Update `backend/index.js` for serverless:**
```javascript
// Export for Vercel
module.exports = app;

// Only listen in development
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}
```

**3. Deploy:**
1. Go to **https://vercel.com**
2. Import repository
3. Vercel auto-detects and deploys!

**Database:** Still need Railway/PlanetScale for MySQL

**DONE!** `https://student-expense-tracker.vercel.app` 🎉

---

### **Comparison: All-in-One Deployment**

| Method | Difficulty | Free Tier | Database | Best For |
|--------|-----------|-----------|----------|----------|
| **Railway** | ⭐ Easiest | 500 hrs | ✅ Included | Quick deploy |
| **Render Blueprint** | ⭐⭐ Easy | 750 hrs | ✅ Included | Production-ready |
| **Vercel** | ⭐⭐⭐ Medium | Unlimited | ❌ Separate | Serverless fans |

**RECOMMENDATION: Railway** (15 minutes, everything together!)

---

## 🗄️ DATABASE HOSTING (If Deploying Separately)

### **Option 1: Railway (RECOMMENDED - Easy + Free)**

#### Why Railway?
✅ Free tier: 500 hours/month  
✅ Easy MySQL setup  
✅ Automatic backups  
✅ Direct connection string  

#### Steps:
1. Go to **https://railway.app**
2. Sign up with **GitHub**
3. Click **"New Project"**
4. Select **"Provision MySQL"**
5. Wait for database creation (2 mins)
6. Click on **MySQL** service
7. Go to **"Variables"** tab
8. Copy these credentials:
   - `MYSQL_HOST`
   - `MYSQL_PORT`
   - `MYSQL_USER`
   - `MYSQL_PASSWORD`
   - `MYSQL_DATABASE`

#### Import Your Database:
```bash
# Railway gives you a connection string like:
mysql -h containers-us-west-xxx.railway.app -u root -p your_database

# Then run your SQL:
source COMPLETE_DATABASE_WITH_BUDGET_REFUND.sql
```

**OR use Railway's Web Terminal:**
1. Go to MySQL service
2. Click **"Connect"** → **"Query"**
3. Paste your SQL and execute

---

### **Option 2: PlanetScale (Serverless MySQL)**

#### Why PlanetScale?
✅ Free tier: 5GB storage  
✅ Serverless (scales automatically)  
✅ Web-based query interface  
✅ Branch-based database workflow  

#### Steps:
1. Go to **https://planetscale.com**
2. Sign up with **GitHub**
3. Create new database: `expense_tracker_db`
4. Click **"Console"** tab
5. Paste your SQL script
6. Get connection string from **"Connect"** button

---

### **Option 3: Aiven (Free MySQL)**

#### Steps:
1. **https://aiven.io** → Sign up
2. Create **MySQL** service (free tier)
3. Download SSL certificate
4. Connect and import SQL

---

## 🖥️ BACKEND HOSTING

### **Option 1: Render (RECOMMENDED)**

#### Why Render?
✅ Free tier with 750 hours/month  
✅ Automatic deploys from GitHub  
✅ Environment variables support  
✅ HTTPS included  

#### Steps:
1. Go to **https://render.com**
2. Sign up with **GitHub**
3. Click **"New +"** → **"Web Service"**
4. Connect your GitHub repository
5. Configure:
   ```
   Name: expense-tracker-backend
   Region: Singapore (closest to India)
   Branch: main
   Root Directory: backend
   Build Command: npm install
   Start Command: npm start
   ```
6. Add **Environment Variables**:
   ```
   DB_HOST=your-railway-host.railway.app
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your-password
   DB_NAME=expense_tracker_db
   PORT=5000
   JWT_SECRET=your-super-secret-key-change-this
   ```
7. Click **"Create Web Service"**
8. Wait 5-10 minutes for deployment
9. Copy your backend URL: `https://expense-tracker-backend.onrender.com`

---

### **Option 2: Railway (All-in-One)**

#### Steps:
1. In Railway dashboard
2. Click **"New Project"** → **"Deploy from GitHub"**
3. Select your repository
4. It auto-detects Node.js
5. Add environment variables (same as above)
6. Deploy!

---

## 🎨 FRONTEND HOSTING

### **Option 1: Vercel (RECOMMENDED - Best for React)**

#### Why Vercel?
✅ Free unlimited deployments  
✅ Auto-deploys on git push  
✅ Super fast CDN  
✅ Perfect for Vite/React  

#### Steps:
1. Go to **https://vercel.com**
2. Sign up with **GitHub**
3. Click **"Add New Project"**
4. Import your repository
5. Configure:
   ```
   Framework Preset: Vite
   Root Directory: frontend
   Build Command: npm run build
   Output Directory: dist
   ```
6. Add **Environment Variable**:
   ```
   VITE_API_URL=https://expense-tracker-backend.onrender.com
   ```
7. Click **"Deploy"**
8. Your app: `https://student-expense-tracker.vercel.app`

---

### **Option 2: Netlify**

#### Steps:
1. **https://netlify.com** → Sign up with GitHub
2. **"Add new site"** → **"Import from Git"**
3. Select repository
4. Configure:
   ```
   Base directory: frontend
   Build command: npm run build
   Publish directory: frontend/dist
   ```
5. Environment variables:
   ```
   VITE_API_URL=https://your-backend-url.onrender.com
   ```
6. Deploy!

---

## 🔧 UPDATE YOUR CODE FOR DEPLOYMENT

### 1. Update Frontend API Configuration
Edit: `frontend/src/config/apiConfig.js`

```javascript
const API_BASE_URL = import.meta.env.VITE_API_URL || 
                     import.meta.env.DEV 
                     ? 'http://localhost:5000' 
                     : 'https://expense-tracker-backend.onrender.com';

export default API_BASE_URL;
```

### 2. Update Backend CORS
Edit: `backend/index.js`

```javascript
const cors = require('cors');

app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    'https://student-expense-tracker.vercel.app', // Your Vercel URL
  ],
  credentials: true
}));
```

### 3. Create Production Environment File
Create: `backend/.env.production`

```env
# Railway/Render will override these with their variables
DB_HOST=your-railway-host.railway.app
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your-db-password
DB_NAME=expense_tracker_db
PORT=5000
JWT_SECRET=super-secret-production-key-change-this-xyz123
NODE_ENV=production
```

### 4. Update package.json scripts
Edit: `backend/package.json`

```json
{
  "scripts": {
    "start": "node index.js",
    "dev": "nodemon index.js",
    "prod": "NODE_ENV=production node index.js"
  }
}
```

---

## 📝 DEPLOYMENT CHECKLIST

### Before Deploying:
- [ ] Create `.gitignore` (exclude `node_modules/`, `.env`)
- [ ] Push code to GitHub
- [ ] Create Railway MySQL database
- [ ] Import SQL schema to Railway
- [ ] Get database connection details

### Backend Deployment:
- [ ] Deploy backend to Render
- [ ] Add all environment variables
- [ ] Test backend URL: `https://your-backend.onrender.com/api/health`
- [ ] Check logs for errors

### Frontend Deployment:
- [ ] Update API URL in code
- [ ] Deploy frontend to Vercel
- [ ] Add environment variable: `VITE_API_URL`
- [ ] Test the live website

### Final Testing:
- [ ] Register new account
- [ ] Create wallet
- [ ] Add transaction
- [ ] Check if data saves to Railway database
- [ ] Test budget refund feature

---

## 🎯 COMPLETE SETUP EXAMPLE

### Example URLs:
```
Frontend:  https://student-expense-tracker.vercel.app
Backend:   https://expense-tracker-backend.onrender.com
Database:  containers-us-west-123.railway.app:3306
```

### Example Environment Variables (Render):
```
DB_HOST=containers-us-west-123.railway.app
DB_PORT=3306
DB_USER=root
DB_PASSWORD=abc123xyz
DB_NAME=railway
PORT=5000
JWT_SECRET=my-super-secret-jwt-key-change-this
NODE_ENV=production
```

---

## 💰 COST BREAKDOWN (FREE TIER)

| Service | Free Tier | Cost After |
|---------|-----------|------------|
| Railway MySQL | 500 hrs/month | $5/month |
| Render Backend | 750 hrs/month | $7/month |
| Vercel Frontend | Unlimited | Free forever |
| **Total** | **FREE** | **$12/month** |

---

## 🚨 COMMON ISSUES & FIXES

### Issue 1: Backend not connecting to database
```
Error: connect ETIMEDOUT
```
**Fix:** Check Railway database is running and IP whitelist allows all IPs

### Issue 2: CORS error on frontend
```
Access-Control-Allow-Origin error
```
**Fix:** Add your Vercel URL to CORS whitelist in backend

### Issue 3: Environment variables not loading
**Fix:** 
- Render: Restart service after adding variables
- Vercel: Redeploy after adding variables

### Issue 4: 404 on React routes
**Fix:** Add `vercel.json` in frontend:
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

---

## 📚 HELPFUL COMMANDS

### Check Railway Database:
```bash
# Connect to Railway MySQL
mysql -h your-host.railway.app -u root -p

# Show databases
SHOW DATABASES;

# Use your database
USE railway;

# Show tables
SHOW TABLES;
```

### Check Render Logs:
1. Go to Render dashboard
2. Click your service
3. Click "Logs" tab
4. See real-time logs

### Redeploy:
```bash
# Just push to GitHub
git add .
git commit -m "Update"
git push

# Vercel and Render auto-deploy!
```

---

## ✅ FINAL RESULT

After deployment, you'll have:
- ✅ **Live website** accessible from anywhere
- ✅ **Cloud database** always available
- ✅ **Auto-deployments** on every git push
- ✅ **HTTPS** security enabled
- ✅ **Professional portfolio** piece

---

## 🎉 SUCCESS!

Your app is now live! Share the link:
```
https://student-expense-tracker.vercel.app
```

**Perfect for:**
- Portfolio projects
- Resume
- College projects
- Sharing with friends
