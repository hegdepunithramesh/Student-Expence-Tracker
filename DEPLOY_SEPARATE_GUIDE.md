# 🚀 SEPARATE DEPLOYMENT GUIDE
## Deploy Frontend, Backend, and Database Individually

---

## ✅ **STEP 1: DEPLOY DATABASE (Railway)**

### Why Railway for Database?
- ✅ Free 500 hours/month
- ✅ Easy MySQL setup
- ✅ No credit card needed
- ✅ Takes 5 minutes

### Instructions:

**1. Go to Railway**
- Visit: **https://railway.app**
- Click **"Login with GitHub"**

**2. Create MySQL Database**
- Click **"New Project"**
- Select **"Provision MySQL"**
- Wait 2 minutes for database creation

**3. Import Your Database Schema**
- Click on the **MySQL** service
- Click **"Connect"** tab
- Copy the **connection command**:
  ```
  mysql -h containers-us-west-xxx.railway.app -u root -p
  ```
- Or click **"Query"** tab to paste SQL directly

**4. Paste Your SQL in Query Tab:**
- Copy all content from: `COMPLETE_DATABASE_WITH_BUDGET_REFUND.sql`
- Paste in Query tab
- Click **"Execute"**
- Wait 30 seconds
- ✅ Database created!

**5. Save Your Database Credentials:**
- Go to **"Variables"** tab
- Copy these (you'll need them for backend):
  ```
  MYSQLHOST = containers-us-west-xxx.railway.app
  MYSQLPORT = 3306
  MYSQLUSER = root
  MYSQLPASSWORD = abc123xyz (your password)
  MYSQLDATABASE = railway
  ```

**✅ DONE! Database is live!**

---

## ✅ **STEP 2: DEPLOY BACKEND (Render)**

### Why Render for Backend?
- ✅ Free 750 hours/month
- ✅ Auto-deploy from GitHub
- ✅ Environment variables support
- ✅ HTTPS included

### Instructions:

**1. Push Code to GitHub First**
```bash
cd "C:\Users\Punith\Desktop\DBMS PROJECT\StudentExpenseTracker-main"

# Initialize git (if not done)
git init

# Add all files
git add .

# Commit
git commit -m "Add student expense tracker with budget refund"

# Create repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/student-expense-tracker.git
git branch -M main
git push -u origin main
```

**2. Go to Render**
- Visit: **https://render.com**
- Click **"Get Started"**
- Click **"Sign up with GitHub"**

**3. Create Web Service**
- Click **"New +"** → **"Web Service"**
- Click **"Connect a repository"**
- Select your `student-expense-tracker` repo
- Click **"Connect"**

**4. Configure Service**
Fill in these settings:
```
Name: expense-tracker-backend
Region: Singapore (closest to India)
Branch: main
Root Directory: backend
Runtime: Node
Build Command: npm install
Start Command: npm start
```

**5. Select Free Plan**
- Choose **"Free"** plan
- Click **"Advanced"**

**6. Add Environment Variables**
Click **"Add Environment Variable"** for each:

```
DB_HOST = containers-us-west-xxx.railway.app (from Railway)
DB_PORT = 3306
DB_USER = root (from Railway)
DB_PASSWORD = abc123xyz (from Railway)
DB_NAME = railway (from Railway)
PORT = 5000
JWT_SECRET = your-super-secret-key-change-this-xyz123
NODE_ENV = production
```

**7. Deploy!**
- Click **"Create Web Service"**
- Wait 5-10 minutes for deployment
- Check **"Logs"** tab to see progress

**8. Test Your Backend**
- Go to **"Dashboard"**
- Copy your backend URL: `https://expense-tracker-backend.onrender.com`
- Visit: `https://expense-tracker-backend.onrender.com/health`
- Should see: `{"success": true, "message": "Server is running"}`

**✅ DONE! Backend is live!**

---

## ✅ **STEP 3: DEPLOY FRONTEND (Vercel)**

### Why Vercel for Frontend?
- ✅ Best for React/Vite
- ✅ Unlimited free deployments
- ✅ Super fast CDN
- ✅ Auto-deploy on push

### Instructions:

**1. Update Frontend to Use Your Backend**

Edit: `frontend/src/config/apiConfig.js`

**Replace with:**
```javascript
// Use your Render backend URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 
                     'https://expense-tracker-backend.onrender.com'; // Your Render URL

export default API_BASE_URL;
```

**Commit and push:**
```bash
git add .
git commit -m "Update API URL for production"
git push
```

**2. Go to Vercel**
- Visit: **https://vercel.com**
- Click **"Sign Up"**
- Choose **"Continue with GitHub"**

**3. Import Project**
- Click **"Add New..."** → **"Project"**
- Select your `student-expense-tracker` repo
- Click **"Import"**

**4. Configure Project**
```
Framework Preset: Vite
Root Directory: frontend
Build Command: npm run build
Output Directory: dist
Install Command: npm install
```

**5. Add Environment Variable**
- Click **"Environment Variables"**
- Add:
  ```
  Name: VITE_API_URL
  Value: https://expense-tracker-backend.onrender.com
  ```

**6. Deploy!**
- Click **"Deploy"**
- Wait 2-3 minutes
- ✅ Your app is live!

**7. Get Your Live URL**
- Vercel gives you: `https://student-expense-tracker.vercel.app`
- Click to open your app!

**✅ DONE! Frontend is live!**

---

## 🔧 **STEP 4: UPDATE BACKEND CORS**

Your frontend URL needs to be allowed in backend CORS.

**1. Update Backend Code**

Edit: `backend/index.js`

Find the CORS section and update:
```javascript
app.use(cors((req, callback) => {
    const origin = req.get('origin');
    const isLocalhost = /^http:\/\/localhost:\d+$/.test(origin);
    
    // Add your Vercel URL here
    const allowedOrigins = [
        'http://localhost:5173',
        'http://localhost:5174',
        'https://student-expense-tracker.vercel.app' // Add your Vercel URL
    ];
    
    const isAllowed = isLocalhost || allowedOrigins.includes(origin);
    
    callback(null, {
        origin: isAllowed ? origin : false,
        credentials: true,
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
        allowedHeaders: ["Content-Type", "Authorization"]
    });
}));
```

**2. Push Changes**
```bash
git add .
git commit -m "Update CORS for Vercel"
git push
```

**3. Render Auto-Deploys!**
- Render detects the push
- Auto-deploys in 2-3 minutes
- Check logs in Render dashboard

**✅ DONE! Everything connected!**

---

## 🎯 **FINAL SETUP SUMMARY**

### Your Live URLs:
```
Frontend:  https://student-expense-tracker.vercel.app
Backend:   https://expense-tracker-backend.onrender.com
Database:  containers-us-west-xxx.railway.app:3306
```

### Environment Variables Used:

**Railway (Database):**
- Auto-generated MySQL credentials

**Render (Backend):**
```env
DB_HOST=containers-us-west-xxx.railway.app
DB_PORT=3306
DB_USER=root
DB_PASSWORD=xyz123
DB_NAME=railway
PORT=5000
JWT_SECRET=your-secret-key
NODE_ENV=production
```

**Vercel (Frontend):**
```env
VITE_API_URL=https://expense-tracker-backend.onrender.com
```

---

## ✅ **TEST YOUR DEPLOYED APP**

1. **Visit:** `https://student-expense-tracker.vercel.app`
2. **Click Register**
3. **Create account** with email/password
4. **Create wallet** with initial balance
5. **Add transaction** → Check if it saves!
6. **Add budget** → Test budget refund feature!

If everything works → **🎉 CONGRATULATIONS!** Your app is live!

---

## 🐛 **TROUBLESHOOTING**

### Problem: Frontend can't connect to backend
**Error:** Network Error or CORS error

**Fix:**
1. Check backend URL is correct in `apiConfig.js`
2. Verify backend is running (visit `/health` endpoint)
3. Check CORS settings include your Vercel URL

---

### Problem: Backend can't connect to database
**Error:** `connect ETIMEDOUT`

**Fix:**
1. Verify database is running in Railway
2. Check environment variables are correct
3. Railway might be sleeping - visit it to wake up

---

### Problem: "Cannot GET /" on backend URL
**This is normal!** Backend doesn't have a root route.
**Test instead:** `https://your-backend.onrender.com/health`

---

### Problem: Vercel build fails
**Error:** `Command failed: npm run build`

**Fix:**
1. Check `Root Directory` is set to `frontend`
2. Verify `package.json` has `build` script
3. Check build logs for specific error

---

## 💰 **COST BREAKDOWN**

| Service | Free Tier | Limits |
|---------|-----------|--------|
| Railway MySQL | 500 hrs/month | 1GB storage |
| Render Backend | 750 hrs/month | Sleeps after 15 min inactive |
| Vercel Frontend | Unlimited | 100GB bandwidth/month |
| **TOTAL** | **FREE!** | **More than enough for portfolio** |

---

## 🔄 **FUTURE UPDATES**

To update your deployed app:

```bash
# Make changes to your code
# Then:
git add .
git commit -m "Your update message"
git push

# That's it! 
# - Vercel auto-deploys frontend (2 mins)
# - Render auto-deploys backend (5 mins)
```

---

## 📝 **DEPLOYMENT CHECKLIST**

### Pre-Deployment:
- [x] Code pushed to GitHub
- [x] `.gitignore` excludes `node_modules/` and `.env`
- [x] Database SQL script ready

### Database (Railway):
- [ ] Railway account created
- [ ] MySQL database provisioned
- [ ] SQL schema imported
- [ ] Connection details saved

### Backend (Render):
- [ ] Render account created
- [ ] Web service created
- [ ] Environment variables added
- [ ] Deployment successful
- [ ] `/health` endpoint working

### Frontend (Vercel):
- [ ] API URL updated in code
- [ ] Vercel account created
- [ ] Project imported
- [ ] Environment variable added
- [ ] Deployment successful

### Final Testing:
- [ ] Can register new account
- [ ] Can login
- [ ] Can create wallet
- [ ] Can add transaction
- [ ] Budget refund feature works

---

## 🎉 **SUCCESS!**

Your Student Expense Tracker is now:
- ✅ **Live on the internet**
- ✅ **Accessible from anywhere**
- ✅ **Free to host**
- ✅ **Auto-deploys on updates**
- ✅ **Perfect for portfolio/resume**

**Share your app:** `https://student-expense-tracker.vercel.app`

---

## 📞 **NEED HELP?**

Common issues and fixes are in the Troubleshooting section above.

For more details, check: `DEPLOYMENT_GUIDE.md`
