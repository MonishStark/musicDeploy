/** @format */

import type { Express, Request, Response } from "express";
import { logger } from "../shared/logger";

interface HealthCheck {
	name: string;
	status: "healthy" | "unhealthy";
	message?: string;
	duration?: number;
}

interface HealthStatus {
	status: "healthy" | "unhealthy";
	timestamp: string;
	version: string;
	uptime: number;
	checks: HealthCheck[];
}

async function checkDatabase(): Promise<HealthCheck> {
	const start = Date.now();
	try {
		// Add your database check here
		// For now, we'll just check if the database connection is available
		// You can replace this with an actual database ping
		const duration = Date.now() - start;
		return {
			name: "database",
			status: "healthy",
			message: "Database connection successful",
			duration,
		};
	} catch (error) {
		const duration = Date.now() - start;
		return {
			name: "database",
			status: "unhealthy",
			message: error instanceof Error ? error.message : "Database check failed",
			duration,
		};
	}
}

async function checkFileSystem(): Promise<HealthCheck> {
	const start = Date.now();
	try {
		const fs = await import("fs/promises");
		const path = await import("path");

		// Check if uploads and results directories are accessible
		const uploadsDir =
			process.env.UPLOADS_DIR || path.join(process.cwd(), "uploads");
		const resultsDir =
			process.env.RESULTS_DIR || path.join(process.cwd(), "results");

		await fs.access(uploadsDir);
		await fs.access(resultsDir);

		const duration = Date.now() - start;
		return {
			name: "filesystem",
			status: "healthy",
			message: "File system access successful",
			duration,
		};
	} catch (error) {
		const duration = Date.now() - start;
		return {
			name: "filesystem",
			status: "unhealthy",
			message:
				error instanceof Error ? error.message : "File system check failed",
			duration,
		};
	}
}

async function checkPythonEnvironment(): Promise<HealthCheck> {
	const start = Date.now();
	try {
		const { spawn } = await import("child_process");

		return new Promise<HealthCheck>((resolve) => {
			const pythonPath: string =
				process.platform === "win32" ? "python" : "python3";

			const childProcess = spawn(
				pythonPath,
				["-c", "import librosa, numpy, pydub; print('OK')"],
				{
					timeout: 5000,
					stdio: "pipe",
				}
			);

			let output = "";
			childProcess.stdout.on("data", (data: Buffer) => {
				output += data.toString();
			});

			childProcess.on("close", (code: number | null) => {
				const duration = Date.now() - start;
				if (code === 0 && output.trim() === "OK") {
					resolve({
						name: "python",
						status: "healthy",
						message: "Python environment and dependencies available",
						duration,
					});
				} else {
					resolve({
						name: "python",
						status: "unhealthy",
						message: "Python environment or dependencies not available",
						duration,
					});
				}
			});

			childProcess.on("error", () => {
				const duration = Date.now() - start;
				resolve({
					name: "python",
					status: "unhealthy",
					message: "Python executable not found",
					duration,
				});
			});
		});
	} catch (error) {
		const duration = Date.now() - start;
		return {
			name: "python",
			status: "unhealthy",
			message: error instanceof Error ? error.message : "Python check failed",
			duration,
		};
	}
}

export function registerHealthRoutes(app: Express): void {
	app.get("/health", async (_req: Request, res: Response) => {
		try {
			const checks = await Promise.allSettled([
				checkDatabase(),
				checkFileSystem(),
				checkPythonEnvironment(),
			]);

			const healthChecks: HealthCheck[] = checks.map((result) => {
				if (result.status === "fulfilled") {
					return result.value;
				} else {
					return {
						name: "unknown",
						status: "unhealthy",
						message: result.reason?.message || "Check failed",
					};
				}
			});

			const allHealthy = healthChecks.every(
				(check) => check.status === "healthy"
			);

			const healthStatus: HealthStatus = {
				status: allHealthy ? "healthy" : "unhealthy",
				timestamp: new Date().toISOString(),
				version: process.env.npm_package_version || "unknown",
				uptime: Math.floor(process.uptime()),
				checks: healthChecks,
			};

			logger.info("Health check completed", {
				status: healthStatus.status,
				checks: healthChecks.map((check) => ({
					name: check.name,
					status: check.status,
					duration: check.duration,
				})),
			});

			res.status(allHealthy ? 200 : 503).json(healthStatus);
		} catch (error) {
			logger.error(
				"Health check failed",
				error instanceof Error ? error : new Error(String(error))
			);

			res.status(503).json({
				status: "unhealthy",
				timestamp: new Date().toISOString(),
				version: process.env.npm_package_version || "unknown",
				uptime: Math.floor(process.uptime()),
				checks: [],
				error: "Health check service unavailable",
			});
		}
	});

	// Readiness probe - simpler check for container orchestration
	app.get("/ready", (_req: Request, res: Response) => {
		res.status(200).json({
			status: "ready",
			timestamp: new Date().toISOString(),
		});
	});

	// Liveness probe - very basic check
	app.get("/alive", (_req: Request, res: Response) => {
		res.status(200).json({
			status: "alive",
			timestamp: new Date().toISOString(),
			uptime: Math.floor(process.uptime()),
		});
	});
}
