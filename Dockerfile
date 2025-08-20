# Multi-stage Dockerfile for Music DJ App

# Stage 1: Build frontend
FROM node:18-alpine as frontend-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: Build backend
FROM node:18-alpine as backend-builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . ./
RUN npm run build

# Stage 3: Python dependencies
FROM python:3.9-slim as python-deps
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Stage 4: Production image
FROM node:18-alpine

# Install Python and system dependencies
RUN apk add --no-cache python3 py3-pip ffmpeg

# Create app directory
WORKDIR /app

# Copy Node.js dependencies and built application
COPY --from=backend-builder /app/node_modules ./node_modules
COPY --from=backend-builder /app/dist ./dist
COPY --from=backend-builder /app/package*.json ./

# Copy Python dependencies
COPY --from=python-deps /usr/local/lib/python3.9/site-packages /usr/local/lib/python3.9/site-packages

# Copy frontend build
COPY --from=frontend-builder /app/client/dist ./client/dist

# Copy Python files and models
COPY server/audioProcessor.py ./server/
COPY server/utils.py ./server/
COPY pretrained_models ./pretrained_models/

# Create necessary directories
RUN mkdir -p uploads results logs

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV PYTHONPATH=/app/server

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Start application
CMD ["node", "dist/index.js"]
