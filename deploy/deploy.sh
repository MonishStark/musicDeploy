#!/bin/bash

# Deployment script for Music DJ App on EC2

set -e

# Configuration
APP_DIR="/opt/music-dj"
REPO_URL="https://github.com/yourusername/music-dj.git"  # Update with your repo URL
BRANCH="main"

echo "🚀 Starting deployment of Music DJ App..."

# Navigate to app directory
cd $APP_DIR

# Stop the application
echo "⏹️  Stopping application..."
pm2 stop music-dj-server || echo "App not running"

# Backup current version
if [ -d "$APP_DIR/current" ]; then
    echo "📦 Creating backup..."
    mv current backup-$(date +%Y%m%d-%H%M%S) || true
fi

# Clone or pull latest code
if [ ! -d "$APP_DIR/.git" ]; then
    echo "📥 Cloning repository..."
    git clone $REPO_URL current
    cd current
    git checkout $BRANCH
else
    echo "📥 Pulling latest changes..."
    cd current
    git fetch origin
    git reset --hard origin/$BRANCH
fi

# Install dependencies
echo "📦 Installing Node.js dependencies..."
npm ci --production

# Install Python dependencies
echo "🐍 Installing Python dependencies..."
cd $APP_DIR/current
pip3 install --user -r requirements.txt

# Build the application
echo "🔨 Building application..."
npm run build

# Copy environment file
if [ -f "$APP_DIR/.env" ]; then
    cp $APP_DIR/.env $APP_DIR/current/.env
else
    echo "⚠️  Warning: No .env file found. Please create one."
fi

# Copy pretrained models if they exist
if [ -d "$APP_DIR/pretrained_models" ]; then
    echo "🤖 Copying pretrained models..."
    cp -r $APP_DIR/pretrained_models $APP_DIR/current/
fi

# Set permissions
chmod +x $APP_DIR/current/deploy/*.sh

# Start the application
echo "▶️  Starting application..."
cd $APP_DIR/current
pm2 start deploy/ecosystem.config.json

# Save PM2 configuration
pm2 save
pm2 startup

echo "✅ Deployment completed successfully!"
echo "📊 Application status:"
pm2 status
