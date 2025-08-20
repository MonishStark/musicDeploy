/** @format */

import rateLimit from "express-rate-limit";
import type { Request, Response } from "express";
import { logger } from "../shared/logger";

// Rate limiting configurations for different endpoints
export const generalRateLimit = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	max: 100, // Limit each IP to 100 requests per windowMs
	message: {
		error: "Too many requests from this IP, please try again later.",
		retryAfter: "15 minutes",
	},
	standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
	legacyHeaders: false, // Disable the `X-RateLimit-*` headers
	handler: (req: Request, res: Response) => {
		logger.warn("Rate limit exceeded", {
			ip: req.ip,
			userAgent: req.get("User-Agent"),
			path: req.path,
			method: req.method,
		});

		res.status(429).json({
			error: "Too many requests from this IP, please try again later.",
			retryAfter: "15 minutes",
		});
	},
});

// Stricter rate limiting for audio processing endpoints
export const audioProcessingRateLimit = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	max: 10, // Limit each IP to 10 audio processing requests per windowMs
	message: {
		error:
			"Too many audio processing requests. Please wait before uploading more files.",
		retryAfter: "15 minutes",
	},
	standardHeaders: true,
	legacyHeaders: false,
	handler: (req: Request, res: Response) => {
		logger.warn("Audio processing rate limit exceeded", {
			ip: req.ip,
			userAgent: req.get("User-Agent"),
			path: req.path,
			method: req.method,
			fileSize: req.get("content-length"),
		});

		res.status(429).json({
			error:
				"Too many audio processing requests. Please wait before uploading more files.",
			retryAfter: "15 minutes",
		});
	},
});

// Very strict rate limiting for file uploads
export const uploadRateLimit = rateLimit({
	windowMs: 10 * 60 * 1000, // 10 minutes
	max: 5, // Limit each IP to 5 uploads per windowMs
	message: {
		error: "Upload limit exceeded. Please wait before uploading more files.",
		retryAfter: "10 minutes",
	},
	standardHeaders: true,
	legacyHeaders: false,
	skip: (req: Request) => {
		// Skip rate limiting for health checks and static files
		return (
			req.path.startsWith("/health") ||
			req.path.startsWith("/alive") ||
			req.path.startsWith("/ready") ||
			req.path.startsWith("/static")
		);
	},
	handler: (req: Request, res: Response) => {
		logger.warn("Upload rate limit exceeded", {
			ip: req.ip,
			userAgent: req.get("User-Agent"),
			path: req.path,
			method: req.method,
			fileSize: req.get("content-length"),
		});

		res.status(429).json({
			error: "Upload limit exceeded. Please wait before uploading more files.",
			retryAfter: "10 minutes",
		});
	},
});

// Burst protection for API endpoints
export const apiBurstProtection = rateLimit({
	windowMs: 1 * 60 * 1000, // 1 minute
	max: 20, // Limit each IP to 20 requests per minute
	message: {
		error: "Too many requests in short time. Please slow down.",
		retryAfter: "1 minute",
	},
	standardHeaders: true,
	legacyHeaders: false,
	handler: (req: Request, res: Response) => {
		logger.warn("API burst protection triggered", {
			ip: req.ip,
			userAgent: req.get("User-Agent"),
			path: req.path,
			method: req.method,
		});

		res.status(429).json({
			error: "Too many requests in short time. Please slow down.",
			retryAfter: "1 minute",
		});
	},
});

// Custom rate limiter that tracks by user session if available
export const createUserRateLimit = (windowMs: number, max: number) => {
	return rateLimit({
		windowMs,
		max,
		keyGenerator: (req: Request) => {
			// Use IP as the key for rate limiting
			return req.ip || "unknown";
		},
		message: {
			error: "Rate limit exceeded for your session.",
			retryAfter: `${Math.ceil(windowMs / 60000)} minutes`,
		},
		standardHeaders: true,
		legacyHeaders: false,
		handler: (req: Request, res: Response) => {
			logger.warn("User session rate limit exceeded", {
				ip: req.ip,
				userAgent: req.get("User-Agent"),
				path: req.path,
				method: req.method,
			});

			res.status(429).json({
				error: "Rate limit exceeded for your session.",
				retryAfter: `${Math.ceil(windowMs / 60000)} minutes`,
			});
		},
	});
};

// Progressive rate limiting based on request size
export const createSizeBasedRateLimit = (
	baseMax: number,
	maxFileSize: number
) => {
	return rateLimit({
		windowMs: 15 * 60 * 1000, // 15 minutes
		max: (req: Request) => {
			const contentLength = parseInt(req.get("content-length") || "0", 10);
			if (contentLength === 0) return baseMax;

			// Reduce allowed requests for larger files
			const sizeFactor = Math.min(contentLength / maxFileSize, 1);
			const adjustedMax = Math.max(
				1,
				Math.floor(baseMax * (1 - sizeFactor * 0.8))
			);

			logger.debug("Size-based rate limit calculated", {
				contentLength,
				sizeFactor,
				baseMax,
				adjustedMax,
				ip: req.ip,
			});

			return adjustedMax;
		},
		message: {
			error: "Rate limit based on file size exceeded.",
			retryAfter: "15 minutes",
		},
		standardHeaders: true,
		legacyHeaders: false,
	});
};
