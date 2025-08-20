/** @format */

import request from "supertest";
import express from "express";
import { registerHealthRoutes } from "../health-routes";

describe("Health Routes", () => {
	let app: express.Application;

	beforeEach(() => {
		app = express();
		registerHealthRoutes(app);
	});

	describe("GET /health", () => {
		it("should return health status", async () => {
			const response = await request(app)
				.get("/health")
				.expect("Content-Type", /json/);

			expect(response.status).toBeGreaterThanOrEqual(200);
			expect(response.status).toBeLessThan(600);
			expect(response.body).toHaveProperty("status");
			expect(response.body).toHaveProperty("timestamp");
			expect(response.body).toHaveProperty("version");
			expect(response.body).toHaveProperty("uptime");
			expect(response.body).toHaveProperty("checks");
			expect(Array.isArray(response.body.checks)).toBe(true);
		});

		it("should include database check", async () => {
			const response = await request(app).get("/health");

			const databaseCheck = response.body.checks.find(
				(check: any) => check.name === "database"
			);
			expect(databaseCheck).toBeDefined();
			expect(databaseCheck).toHaveProperty("status");
			expect(databaseCheck).toHaveProperty("duration");
		});

		it("should include filesystem check", async () => {
			const response = await request(app).get("/health");

			const filesystemCheck = response.body.checks.find(
				(check: any) => check.name === "filesystem"
			);
			expect(filesystemCheck).toBeDefined();
			expect(filesystemCheck).toHaveProperty("status");
			expect(filesystemCheck).toHaveProperty("duration");
		});

		it("should include python environment check", async () => {
			const response = await request(app).get("/health");

			const pythonCheck = response.body.checks.find(
				(check: any) => check.name === "python"
			);
			expect(pythonCheck).toBeDefined();
			expect(pythonCheck).toHaveProperty("status");
			expect(pythonCheck).toHaveProperty("duration");
		});
	});

	describe("GET /ready", () => {
		it("should return readiness status", async () => {
			const response = await request(app)
				.get("/ready")
				.expect(200)
				.expect("Content-Type", /json/);

			expect(response.body).toHaveProperty("status", "ready");
			expect(response.body).toHaveProperty("timestamp");
			expect(typeof response.body.timestamp).toBe("string");
		});
	});

	describe("GET /alive", () => {
		it("should return liveness status", async () => {
			const response = await request(app)
				.get("/alive")
				.expect(200)
				.expect("Content-Type", /json/);

			expect(response.body).toHaveProperty("status", "alive");
			expect(response.body).toHaveProperty("timestamp");
			expect(response.body).toHaveProperty("uptime");
			expect(typeof response.body.timestamp).toBe("string");
			expect(typeof response.body.uptime).toBe("number");
			expect(response.body.uptime).toBeGreaterThanOrEqual(0);
		});
	});
});
