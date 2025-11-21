# ⚡ Quick Database Fix

## 🔴 **Problem**
Database connection failed: `Can't reach database server`

## ✅ **Quick Fix (2 minutes)**

### **Step 1: Start Docker Desktop**
Open Docker Desktop application and wait for it to start.

### **Step 2: Start Local Database**
```bash
# Run this command in the project root
./start-local-db.sh
```

**OR manually:**
```bash
# Start PostgreSQL
docker-compose up -d postgres

# Wait 5 seconds
sleep 5

# Update database URL in server/.env
# Change this line:
# DATABASE_URL="postgresql://neondb_owner:...@ep-silent-waterfall..."
# To this:
DATABASE_URL="postgresql://postgres:password@localhost:5432/ai_language_tutor?schema=public"

# Run migrations
cd server
npx prisma db push
```

### **Step 3: Restart Server**
```bash
cd server
npm start
```

### **Step 4: Test**
```bash
# Should show: ✅ Database connected successfully!
node test-db-connection.js
```

## 🎯 **That's It!**

Your local database is now running and the app should work perfectly.

## 🔄 **To Stop Database Later**
```bash
docker-compose down
```

## 🚀 **To Start Again**
```bash
docker-compose up -d postgres
cd server && npm start
```

---

## 🆘 **If Docker Desktop is Not Installed**

### **Option A: Install Docker Desktop**
1. Download from: https://www.docker.com/products/docker-desktop
2. Install and start it
3. Run the steps above

### **Option B: Wake Up Neon Database**
1. Go to: https://console.neon.tech
2. Login and find your project
3. Click on the database to wake it up
4. Wait 20 seconds
5. Restart server: `cd server && npm start`

---

**Need help? Check FIX_DATABASE_CONNECTION.md for detailed instructions.**