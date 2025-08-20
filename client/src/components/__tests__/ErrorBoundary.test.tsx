/** @format */

import { render } from "@testing-library/react";
import { screen, fireEvent, waitFor } from "@testing-library/dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ErrorBoundary from "../ErrorBoundary";

// Mock the logger
jest.mock("../../shared/logger", () => ({
	logger: {
		error: jest.fn(),
		info: jest.fn(),
		warn: jest.fn(),
		debug: jest.fn(),
	},
}));

// Test component that throws an error
const ThrowError = ({ shouldThrow }: { shouldThrow: boolean }) => {
	if (shouldThrow) {
		throw new Error("Test error");
	}
	return <div>No error</div>;
};

const createQueryClient = () =>
	new QueryClient({
		defaultOptions: {
			queries: {
				retry: false,
			},
		},
	});

const renderWithQueryClient = (component: React.ReactElement) => {
	const queryClient = createQueryClient();
	return render(
		<QueryClientProvider client={queryClient}>{component}</QueryClientProvider>
	);
};

describe("ErrorBoundary", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		// Mock console.error to avoid noise in test output
		jest.spyOn(console, "error").mockImplementation(() => undefined);
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	it("renders children when there is no error", () => {
		renderWithQueryClient(
			<ErrorBoundary>
				<ThrowError shouldThrow={false} />
			</ErrorBoundary>
		);

		expect(screen.getByText("No error")).toBeInTheDocument();
	});

	it("renders error fallback when child component throws", () => {
		renderWithQueryClient(
			<ErrorBoundary>
				<ThrowError shouldThrow={true} />
			</ErrorBoundary>
		);

		expect(screen.getByText("Something went wrong")).toBeInTheDocument();
		expect(
			screen.getByText(/We're sorry, but an unexpected error occurred/)
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: /try again/i })
		).toBeInTheDocument();
	});

	it("resets error state when retry button is clicked", async () => {
		const { rerender } = renderWithQueryClient(
			<ErrorBoundary>
				<ThrowError shouldThrow={true} />
			</ErrorBoundary>
		);

		// Error state should be shown
		expect(screen.getByText("Something went wrong")).toBeInTheDocument();

		// Click retry button
		const retryButton = screen.getByRole("button", { name: /try again/i });
		fireEvent.click(retryButton);

		// Re-render with no error
		rerender(
			<QueryClientProvider client={createQueryClient()}>
				<ErrorBoundary>
					<ThrowError shouldThrow={false} />
				</ErrorBoundary>
			</QueryClientProvider>
		);

		await waitFor(() => {
			expect(screen.getByText("No error")).toBeInTheDocument();
		});
	});

	it("shows error details in development mode", () => {
		const originalEnv = process.env.NODE_ENV;
		process.env.NODE_ENV = "development";

		renderWithQueryClient(
			<ErrorBoundary>
				<ThrowError shouldThrow={true} />
			</ErrorBoundary>
		);

		expect(screen.getByText(/error details/i)).toBeInTheDocument();
		expect(screen.getByText("Test error")).toBeInTheDocument();

		process.env.NODE_ENV = originalEnv;
	});

	it("hides error details in production mode", () => {
		const originalEnv = process.env.NODE_ENV;
		process.env.NODE_ENV = "production";

		renderWithQueryClient(
			<ErrorBoundary>
				<ThrowError shouldThrow={true} />
			</ErrorBoundary>
		);

		expect(screen.queryByText(/error details/i)).not.toBeInTheDocument();
		expect(screen.queryByText("Test error")).not.toBeInTheDocument();

		process.env.NODE_ENV = originalEnv;
	});
});
