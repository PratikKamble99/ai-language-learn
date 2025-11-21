# 🚀 Deployment Guide

> Complete deployment instructions for production environments

## Overview

This guide covers deploying the AI Language Learning Assistant to production using modern cloud platforms. The recommended stack includes Vercel for the frontend, Railway for the backend, and Neon for the database.

## Architecture Overview

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Vercel    │────│   Railway   │────│    Neon     │
│  (Frontend) │    │  (Backend)  │    │ (Database)  │
│             │    │             │    │             │
│ React App   │    │ Node.js API │    │ PostgreSQL  │
└─────────────┘    └─────────────┘    └─────────────┘
       │                   │                   │
       └───────────────────┼───────────────────┘
                           │
                  ┌─────────────┐
                  │   OpenAI    │
                  │     API     │
                  └─────────────┘
```

## Prerequisites

- GitHub repository with your code
- Domain name (optional but recommended)
- OpenAI API key
- Stripe account (for payments)

## Database Deployment (Neon)

### 1. Create Neon Database

1. Go to [Neon Console](https://console.neon.tech)
2. Sign up/login and create a new project
3. Choose your region (closest to your backend deployment)
4. Note down the connection string

### 2. Configure Database

```bash
# Set your production database URL
DATABASE_URL="postgresql://username:password@host/database?sslmode=require"

# Run migrations
cd server
npx prisma migrate deploy

# Seed the database
npm run db:seed
```

### 3. Database Security

```sql
-- Create read-only user for analytics
CREATE USER analytics_user WITH PASSWORD 'secure_password';
GRANT CONNECT ON DATABASE your_db TO analytics_user;
GRANT USAGE ON SCHEMA public TO analytics_user;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO analytics_user;

-- Enable row level security
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Conversation" ENABLE ROW LEVEL SECURITY;
```

## Backend Deployment (Railway)

### 1. Prepare for Deployment

Create a `Dockerfile` in the server directory:

```dockerfile
# server/Dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build TypeScript
RUN npm run build

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:5000/api/health || exit 1

# Start the application
CMD ["npm", "start"]
```

### 2. Deploy to Railway

1. Go to [Railway](https://railway.app)
2. Connect your GitHub repository
3. Select the server directory as the root
4. Configure environment variables:

```env
NODE_ENV=production
PORT=5000
DATABASE_URL=${{Neon.DATABASE_URL}}
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
OPENAI_API_KEY=sk-your-openai-api-key
STRIPE_SECRET_KEY=sk_live_your-stripe-secret-key
CLIENT_URL=https://your-frontend-domain.vercel.app
```

### 3. Custom Start Script

Update `server/package.json`:

```json
{
  "scripts": {
    "start": "node dist/index.js",
    "build": "tsc",
    "postbuild": "npx prisma generate",
    "deploy": "npx prisma migrate deploy && npm start"
  }
}
```

### 4. Railway Configuration

Create `railway.toml`:

```toml
[build]
builder = "DOCKERFILE"
dockerfilePath = "Dockerfile"

[deploy]
healthcheckPath = "/api/health"
healthcheckTimeout = 100
restartPolicyType = "ON_FAILURE"
restartPolicyMaxRetries = 10
```

## Frontend Deployment (Vercel)

### 1. Prepare Frontend

Update `client/.env.production`:

```env
VITE_API_URL=https://your-backend.railway.app/api
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_your-stripe-publishable-key
```

### 2. Vercel Configuration

Create `vercel.json` in the client directory:

```json
{
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "installCommand": "npm install",
  "functions": {
    "app/api/**/*.ts": {
      "runtime": "nodejs18.x"
    }
  },
  "rewrites": [
    {
      "source": "/api/(.*)",
      "destination": "https://your-backend.railway.app/api/$1"
    }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-XSS-Protection",
          "value": "1; mode=block"
        }
      ]
    }
  ]
}
```

### 3. Deploy to Vercel

1. Go to [Vercel](https://vercel.com)
2. Import your GitHub repository
3. Select the client directory as the root
4. Configure environment variables
5. Deploy

## Alternative Deployment Options

### AWS Deployment

#### Backend (AWS ECS + RDS)

```yaml
# docker-compose.prod.yml
version: '3.8'
services:
  api:
    build: ./server
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${RDS_DATABASE_URL}
      - JWT_SECRET=${JWT_SECRET}
    depends_on:
      - db
  
  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=ai_language_tutor
      - POSTGRES_USER=${DB_USER}
      - POSTGRES_PASSWORD=${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

#### Frontend (AWS S3 + CloudFront)

```bash
# Build and deploy to S3
npm run build
aws s3 sync dist/ s3://your-bucket-name --delete
aws cloudfront create-invalidation --distribution-id YOUR_DISTRIBUTION_ID --paths "/*"
```

### Google Cloud Platform

#### Backend (Cloud Run)

```yaml
# cloudbuild.yaml
steps:
  - name: 'gcr.io/cloud-builders/docker'
    args: ['build', '-t', 'gcr.io/$PROJECT_ID/ai-language-tutor-api', './server']
  - name: 'gcr.io/cloud-builders/docker'
    args: ['push', 'gcr.io/$PROJECT_ID/ai-language-tutor-api']
  - name: 'gcr.io/cloud-builders/gcloud'
    args: [
      'run', 'deploy', 'ai-language-tutor-api',
      '--image', 'gcr.io/$PROJECT_ID/ai-language-tutor-api',
      '--region', 'us-central1',
      '--platform', 'managed',
      '--allow-unauthenticated'
    ]
```

## Environment Configuration

### Production Environment Variables

#### Backend (.env.production)
```env
# Server Configuration
NODE_ENV=production
PORT=5000

# Database
DATABASE_URL=postgresql://user:password@host:5432/database?sslmode=require

# Authentication
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters-long

# OpenAI Integration
OPENAI_API_KEY=sk-your-openai-api-key

# Stripe Payments
STRIPE_SECRET_KEY=sk_live_your-stripe-secret-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret

# CORS
CLIENT_URL=https://your-frontend-domain.com

# Logging
LOG_LEVEL=info
```

#### Frontend (.env.production)
```env
# API Configuration
VITE_API_URL=https://your-backend-domain.com/api

# Stripe
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_your-stripe-publishable-key

# Analytics (optional)
VITE_GA_TRACKING_ID=G-XXXXXXXXXX
```

## SSL/TLS Configuration

### Let's Encrypt (if self-hosting)

```bash
# Install Certbot
sudo apt-get install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d your-domain.com -d api.your-domain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

### Nginx Configuration

```nginx
# /etc/nginx/sites-available/ai-language-tutor
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    # Frontend
    location / {
        root /var/www/ai-language-tutor/client/dist;
        try_files $uri $uri/ /index.html;
    }

    # API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Monitoring and Logging

### Application Monitoring

#### Backend Monitoring (Winston + Sentry)

```typescript
// src/config/monitoring.ts
import winston from 'winston';
import * as Sentry from '@sentry/node';

// Initialize Sentry
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});

// Configure Winston
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}
```

#### Health Check Endpoint

```typescript
// src/routes/health.ts
import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

router.get('/health', async (req, res) => {
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`;
    
    // Check OpenAI API (optional)
    const openaiStatus = process.env.OPENAI_API_KEY ? 'configured' : 'not configured';
    
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'connected',
        openai: openaiStatus
      }
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

export default router;
```

### Performance Monitoring

#### Frontend (Vercel Analytics)

```typescript
// client/src/main.tsx
import { Analytics } from '@vercel/analytics/react';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
    <Analytics />
  </React.StrictMode>
);
```

## Security Considerations

### Production Security Checklist

- [ ] Enable HTTPS everywhere
- [ ] Set secure HTTP headers
- [ ] Implement rate limiting
- [ ] Use environment variables for secrets
- [ ] Enable database SSL
- [ ] Implement CORS properly
- [ ] Use secure session configuration
- [ ] Enable audit logging
- [ ] Regular security updates
- [ ] Implement CSP headers

### Security Headers

```typescript
// src/middleware/security.ts
import helmet from 'helmet';

export const securityMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", "https://api.openai.com"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
});
```

## Backup and Disaster Recovery

### Database Backups

```bash
# Automated backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="backup_${DATE}.sql"

# Create backup
pg_dump $DATABASE_URL > $BACKUP_FILE

# Upload to S3
aws s3 cp $BACKUP_FILE s3://your-backup-bucket/database/

# Clean up local file
rm $BACKUP_FILE

# Keep only last 30 days of backups
aws s3 ls s3://your-backup-bucket/database/ | while read -r line; do
  createDate=$(echo $line | awk '{print $1" "$2}')
  createDate=$(date -d "$createDate" +%s)
  olderThan=$(date -d "30 days ago" +%s)
  if [[ $createDate -lt $olderThan ]]; then
    fileName=$(echo $line | awk '{print $4}')
    aws s3 rm s3://your-backup-bucket/database/$fileName
  fi
done
```

### Disaster Recovery Plan

1. **Database Recovery**: Restore from latest backup
2. **Application Recovery**: Redeploy from Git repository
3. **DNS Failover**: Update DNS to backup infrastructure
4. **Data Validation**: Verify data integrity after recovery

## Cost Optimization

### Estimated Monthly Costs

| Service | Tier | Cost |
|---------|------|------|
| Vercel | Pro | $20/month |
| Railway | Hobby | $5/month |
| Neon | Free/Pro | $0-19/month |
| OpenAI API | Usage-based | $10-50/month |
| **Total** | | **$35-94/month** |

### Cost Reduction Tips

1. **Optimize API calls**: Cache OpenAI responses
2. **Database optimization**: Use connection pooling
3. **CDN usage**: Serve static assets from CDN
4. **Monitoring**: Set up billing alerts
5. **Auto-scaling**: Use serverless functions where possible

## Troubleshooting

### Common Deployment Issues

#### Database Connection Issues
```bash
# Test database connection
psql $DATABASE_URL -c "SELECT version();"

# Check Prisma connection
npx prisma db pull
```

#### CORS Issues
```typescript
// Fix CORS configuration
app.use(cors({
  origin: [
    'https://your-domain.com',
    'https://www.your-domain.com'
  ],
  credentials: true
}));
```

#### Environment Variable Issues
```bash
# Verify environment variables
echo $DATABASE_URL
echo $OPENAI_API_KEY

# Check in application
console.log('Environment check:', {
  nodeEnv: process.env.NODE_ENV,
  hasDbUrl: !!process.env.DATABASE_URL,
  hasOpenAI: !!process.env.OPENAI_API_KEY
});
```

This deployment guide provides a comprehensive approach to getting your AI Language Learning Assistant running in production with proper security, monitoring, and scalability considerations.