# 🔧 Fix Database Connection Issue

## ❌ **Current Problem**
The Neon database server is unreachable:
```
Can't reach database server at `ep-silent-waterfall-ad73lqdj-pooler.c-2.us-east-1.aws.neon.tech:5432`
```

This happens when:
- Network connection issues
- Neon database is paused (free tier auto-pauses after inactivity)
- Database credentials expired

## ✅ **Quick Fix Options**

### **Option 1: Wake Up Neon Database (Fastest)**
1. Go to https://console.neon.tech
2. Login to your account
3. Find your project: `ep-silent-waterfall-ad73lqdj`
4. Click on the database to wake it up
5. Wait 10-20 seconds for it to start
6. Restart the server: `cd server && npm start`

### **Option 2: Use Local PostgreSQL with Docker (Recommended)**

#### **Step 1: Start Docker Desktop**
```bash
# Open Docker Desktop application
# Wait for it to start (you'll see the whale icon in menu bar)
```

#### **Step 2: Start PostgreSQL Container**
```bash
# Start PostgreSQL in Docker
docker run --name ai-language-db \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_DB=ai_language_tutor \
  -p 5432:5432 \
  -d postgres:15

# Verify it's running
docker ps
```

#### **Step 3: Update .env File**
Edit `server/.env`:
```env
# Replace the DATABASE_URL with local connection
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ai_language_tutor?schema=public"
```

#### **Step 4: Run Database Migrations**
```bash
cd server
npx prisma db push
npx prisma db seed  # If you have seed data
```

#### **Step 5: Restart Server**
```bash
npm start
```

### **Option 3: Install PostgreSQL Locally**

#### **For macOS (using Homebrew)**
```bash
# Install PostgreSQL
brew install postgresql@15

# Start PostgreSQL service
brew services start postgresql@15

# Create database
createdb ai_language_tutor

# Update .env
DATABASE_URL="postgresql://$(whoami)@localhost:5432/ai_language_tutor?schema=public"

# Run migrations
cd server
npx prisma db push
```

#### **For Windows**
1. Download PostgreSQL from https://www.postgresql.org/download/windows/
2. Install with default settings
3. Remember the password you set
4. Update `.env` with your credentials
5. Run migrations

## 🧪 **Test Database Connection**

After setting up the database, test it:

```bash
cd server
node test-db-connection.js
```

Expected output:
```
✅ Database connected successfully!
✅ Found X users in database
✅ Found X lessons in database
```

## 🔄 **Restart Everything**

Once database is working:

```bash
# Terminal 1: Backend
cd server
npm start

# Terminal 2: Frontend  
cd client
npm run dev
```

## 📊 **Verify It's Working**

1. Backend should show:
   ```
   📊 Connected to PostgreSQL database
   ```

2. Test API:
   ```bash
   curl http://localhost:4000/api/health
   ```

3. Test login at http://localhost:3001

## 🆘 **Still Having Issues?**

### **Check Database Connection**
```bash
# Test if database is reachable
cd server
npx prisma db pull
```

### **Check Logs**
```bash
# Backend logs
cd server
npm start
# Look for database connection errors
```

### **Reset Database**
```bash
cd server
npx prisma migrate reset
npx prisma db push
```

## 💡 **Recommended Setup for Development**

Use **Docker** for local development:

**Advantages:**
- ✅ Easy to start/stop
- ✅ Isolated from system
- ✅ Same environment as production
- ✅ No installation needed
- ✅ Easy to reset

**docker-compose.yml** (already in project):
```yaml
services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: ai_language_tutor
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

**Start with:**
```bash
docker-compose up -d postgres
```

## 🎯 **Quick Recovery Steps**

1. **Start Docker Desktop** (if using Docker)
2. **Start database**: `docker-compose up -d postgres`
3. **Update .env**: Use local DATABASE_URL
4. **Run migrations**: `cd server && npx prisma db push`
5. **Restart server**: `npm start`
6. **Test**: `curl http://localhost:4000/api/health`

Your database will be ready in under 2 minutes! 🚀