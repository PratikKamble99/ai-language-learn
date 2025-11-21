#!/bin/bash

echo "🚀 Starting Local Database Setup..."
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running!"
    echo "Please start Docker Desktop and try again."
    echo ""
    echo "On macOS: Open Docker Desktop from Applications"
    exit 1
fi

echo "✅ Docker is running"
echo ""

# Start PostgreSQL
echo "📊 Starting PostgreSQL database..."
docker-compose up -d postgres

# Wait for database to be ready
echo "⏳ Waiting for database to be ready..."
sleep 5

# Check if database is running
if docker ps | grep -q ai-language-db; then
    echo "✅ PostgreSQL is running!"
    echo ""
    
    # Update .env file
    echo "📝 Updating .env file..."
    cd server
    
    # Backup current .env
    cp .env .env.backup
    
    # Update DATABASE_URL
    if grep -q "DATABASE_URL=" .env; then
        # Comment out old DATABASE_URL
        sed -i.bak 's/^DATABASE_URL=/#DATABASE_URL=/' .env
        # Add new local DATABASE_URL
        echo "" >> .env
        echo "# Local PostgreSQL Database" >> .env
        echo 'DATABASE_URL="postgresql://postgres:password@localhost:5432/ai_language_tutor?schema=public"' >> .env
        rm .env.bak
        echo "✅ .env file updated"
    fi
    
    echo ""
    echo "🔧 Running database migrations..."
    npx prisma db push
    
    echo ""
    echo "🎉 Database setup complete!"
    echo ""
    echo "📊 Database Info:"
    echo "   Host: localhost"
    echo "   Port: 5432"
    echo "   Database: ai_language_tutor"
    echo "   User: postgres"
    echo "   Password: password"
    echo ""
    echo "🚀 Next steps:"
    echo "   1. cd server && npm start"
    echo "   2. cd client && npm run dev"
    echo ""
    echo "🧪 Test database:"
    echo "   node test-db-connection.js"
    
else
    echo "❌ Failed to start PostgreSQL"
    echo "Check Docker logs: docker-compose logs postgres"
fi