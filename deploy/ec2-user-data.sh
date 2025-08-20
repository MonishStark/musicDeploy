#!/bin/bash

# EC2 User Data Script for Music DJ App Deployment
# This script runs when the EC2 instance starts

# Update system packages
sudo yum update -y

# Install Node.js 18.x
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# Install Python 3.9 and pip
sudo yum install -y python3 python3-pip

# Install required system packages for audio processing
sudo yum install -y ffmpeg
sudo yum install -y libsndfile1-dev
sudo yum install -y libasound2-dev

# Install PM2 for process management
sudo npm install -g pm2

# Create application directory
sudo mkdir -p /opt/music-dj
sudo chown ec2-user:ec2-user /opt/music-dj

# Create uploads and results directories
sudo mkdir -p /opt/music-dj/uploads
sudo mkdir -p /opt/music-dj/results
sudo mkdir -p /opt/music-dj/pretrained_models
sudo chown -R ec2-user:ec2-user /opt/music-dj

# Install PostgreSQL client (if using RDS)
sudo yum install -y postgresql

# Setup log directories
sudo mkdir -p /var/log/music-dj
sudo chown ec2-user:ec2-user /var/log/music-dj

echo "EC2 setup completed successfully!"
