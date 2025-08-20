<!-- @format -->

# 🚀 AWS Deployment Guide for Music DJ App

This guide will help you deploy your Music DJ application to AWS using the free tier resources.

## 📋 Prerequisites

1. **AWS Account** with free tier access
2. **AWS CLI** installed and configured
3. **Git repository** (GitHub/GitLab) with your code
4. **Domain name** (optional, but recommended)

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   AWS Amplify   │    │    EC2 t2.micro │    │  RDS PostgreSQL │
│   (Frontend)    │────│   (Backend +    │────│   (Database)    │
│   React App     │    │   Python ML)    │    │   Free Tier     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                       ┌─────────────────┐
                       │   Amazon S3     │
                       │ (File Storage)  │
                       │   Free Tier     │
                       └─────────────────┘
```

## 🚀 Step-by-Step Deployment

### Step 1: Prepare Your Code

1. **Push your code to GitHub**:

   ```bash
   git add .
   git commit -m "Prepare for AWS deployment"
   git push origin main
   ```

2. **Create environment file**:
   ```bash
   cp .env.example .env
   # Edit .env with your production values
   ```

### Step 2: Deploy Infrastructure with CloudFormation

1. **Open AWS CloudFormation Console**
2. **Create Stack** → Upload template: `deploy/cloudformation-template.yaml`
3. **Fill parameters**:

   - KeyName: Your EC2 key pair name
   - DBUsername: `musicdjuser`
   - DBPassword: Strong password (min 8 chars)

4. **Wait for stack creation** (~10-15 minutes)

### Step 3: Configure EC2 Instance

1. **SSH into your EC2 instance**:

   ```bash
   ssh -i your-key.pem ec2-user@your-ec2-public-ip
   ```

2. **Clone and deploy your application**:

   ```bash
   cd /opt/music-dj
   git clone https://github.com/yourusername/music-dj.git current
   cd current
   chmod +x deploy/*.sh
   ```

3. **Create production environment file**:

   ```bash
   nano .env
   ```

   Update with your actual values:

   ```env
   DATABASE_URL=postgresql://musicdjuser:yourpassword@your-rds-endpoint:5432/musicdjdb
   PORT=3000
   NODE_ENV=production
   AWS_REGION=us-east-1
   S3_BUCKET_NAME=your-s3-bucket-name
   SESSION_SECRET=your-super-secure-session-secret
   ALLOWED_ORIGINS=https://your-amplify-domain.com
   ```

4. **Install dependencies and build**:

   ```bash
   npm ci
   pip3 install --user -r requirements.txt
   npm run build
   ```

5. **Start the application**:
   ```bash
   pm2 start deploy/ecosystem.config.json
   pm2 save
   pm2 startup
   ```

### Step 4: Deploy Frontend to AWS Amplify

1. **Open AWS Amplify Console**
2. **Connect your GitHub repository**
3. **Configure build settings**:

   - Build command: `npm run build`
   - Build output directory: `client/dist`
   - Amplify will use the `amplify.yml` file automatically

4. **Set environment variables** in Amplify:

   ```
   VITE_API_URL=http://your-ec2-public-ip:3000
   ```

5. **Deploy** and get your Amplify URL

### Step 5: Configure Database

1. **SSH to EC2 and run migrations**:
   ```bash
   cd /opt/music-dj/current
   npm run db:push
   ```

### Step 6: Set up S3 for File Storage

1. **Update your backend code** to use S3 instead of local storage
2. **Configure CORS** on your S3 bucket (already done in CloudFormation)

## 🔧 Configuration Details

### Environment Variables

Create these environment variables in your EC2 `.env` file:

```env
# Database
DATABASE_URL=postgresql://username:password@rds-endpoint:5432/dbname

# Server
PORT=3000
NODE_ENV=production

# AWS
AWS_REGION=us-east-1
S3_BUCKET_NAME=your-bucket-name

# Security
SESSION_SECRET=generate-a-secure-random-string

# CORS
ALLOWED_ORIGINS=https://your-amplify-domain.com,http://localhost:3000
```

### Free Tier Limits

- **EC2 t2.micro**: 750 hours/month (always on)
- **RDS db.t3.micro**: 750 hours/month, 20GB storage
- **S3**: 5GB storage, 20,000 GET requests, 2,000 PUT requests
- **Amplify**: 1000 build minutes, 15GB storage

## 🚀 Automated Deployment Script

Use the deployment script for updates:

```bash
# On your EC2 instance
cd /opt/music-dj
./current/deploy/deploy.sh
```

## 🔍 Monitoring and Maintenance

### Check Application Status

```bash
pm2 status
pm2 logs music-dj-server
```

### Monitor Resource Usage

```bash
htop
df -h
free -h
```

### Database Backups

- RDS automatically creates daily backups (7-day retention)
- For manual backup: Use RDS console to create snapshots

## 🛠️ Troubleshooting

### Common Issues

1. **Port 3000 not accessible**:

   - Check EC2 security group allows port 3000
   - Verify application is running: `pm2 status`

2. **Database connection failed**:

   - Check DATABASE_URL in .env
   - Verify RDS security group allows connections from EC2

3. **Python dependencies failed**:

   - Install system packages: `sudo yum install python3-dev`
   - Try installing with conda instead of pip

4. **File upload issues**:
   - Check S3 permissions
   - Verify AWS credentials on EC2

### Performance Optimization

1. **Enable gzip compression** in Express
2. **Use CloudFront** for global CDN (additional cost)
3. **Optimize Python dependencies** - only install what you need
4. **Monitor memory usage** - t2.micro has only 1GB RAM

## 💰 Cost Estimation

With free tier:

- **EC2 t2.micro**: Free for 750 hours/month
- **RDS db.t3.micro**: Free for 750 hours/month
- **S3**: Free for 5GB storage
- **Amplify**: Free for basic usage

**After free tier expires**:

- EC2 t2.micro: ~$8.50/month
- RDS db.t3.micro: ~$13/month
- S3: ~$0.23/GB/month
- **Total**: ~$22-25/month

## 🔒 Security Best Practices

1. **Use environment variables** for secrets
2. **Enable CloudTrail** for API logging
3. **Set up CloudWatch** for monitoring
4. **Use HTTPS** with SSL certificates
5. **Regular security updates** on EC2

## 📈 Scaling Considerations

When you outgrow free tier:

1. **Load Balancer** + multiple EC2 instances
2. **RDS Multi-AZ** for high availability
3. **Redis/ElastiCache** for session storage
4. **CloudFront CDN** for global performance
5. **Auto Scaling Groups** for traffic spikes

## 🚀 Next Steps

1. **Set up monitoring** with CloudWatch
2. **Configure domain name** with Route 53
3. **Add SSL certificate** with Certificate Manager
4. **Set up CI/CD pipeline** with GitHub Actions
5. **Implement logging** with CloudWatch Logs

## 📞 Support

- AWS Documentation: https://docs.aws.amazon.com/
- AWS Free Tier: https://aws.amazon.com/free/
- Community Support: AWS forums and Reddit

Good luck with your deployment! 🎵
