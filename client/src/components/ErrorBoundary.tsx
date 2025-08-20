/** @format */

import React, { Component, ErrorInfo, ReactNode } from "react";
import { logger } from "../../../shared/logger";

interface Props {
	children: ReactNode;
	fallback?: (error: Error) => ReactNode;
}

interface State {
	hasError: boolean;
	error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
	constructor(props: Props) {
		super(props);
		this.state = { hasError: false, error: null };
	}

	static getDerivedStateFromError(error: Error): State {
		// Update state so the next render will show the fallback UI
		return { hasError: true, error };
	}

	componentDidCatch(error: Error, errorInfo: ErrorInfo) {
		// Log the error with detailed context
		logger.error("React Error Boundary caught an error", error, {
			componentStack: errorInfo.componentStack,
			errorBoundary: "ErrorBoundary",
			timestamp: new Date().toISOString(),
			userAgent: navigator.userAgent,
			url: window.location.href,
		});

		// You could also send this to an error reporting service
		// reportErrorToService(error, errorInfo);
	}

	private handleRetry = () => {
		this.setState({ hasError: false, error: null });
	};

	render() {
		if (this.state.hasError) {
			// Custom fallback UI
			if (this.props.fallback && this.state.error) {
				return this.props.fallback(this.state.error);
			}

			// Default error UI
			return (
				<div className='min-h-screen flex items-center justify-center bg-gray-50'>
					<div className='max-w-md w-full bg-white shadow-lg rounded-lg p-6'>
						<div className='flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4'>
							<span className='material-icons text-red-600'>error</span>
						</div>
						<h1 className='text-xl font-semibold text-gray-900 text-center mb-2'>
							Something went wrong
						</h1>
						<p className='text-gray-600 text-center mb-6'>
							An unexpected error occurred. Please try refreshing the page or
							contact support if the problem persists.
						</p>
						<div className='flex space-x-3'>
							<button
								onClick={this.handleRetry}
								className='flex-1 bg-primary text-white py-2 px-4 rounded-md hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2'>
								Try Again
							</button>
							<button
								onClick={() => window.location.reload()}
								className='flex-1 bg-gray-200 text-gray-900 py-2 px-4 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2'>
								Refresh Page
							</button>
						</div>
						{process.env.NODE_ENV === "development" && this.state.error && (
							<details className='mt-6'>
								<summary className='cursor-pointer text-sm text-gray-500 hover:text-gray-700'>
									Error Details (Development)
								</summary>
								<pre className='mt-2 text-xs bg-gray-100 p-3 rounded overflow-auto'>
									{this.state.error.message}
									{"\n\n"}
									{this.state.error.stack}
								</pre>
							</details>
						)}
					</div>
				</div>
			);
		}

		return this.props.children;
	}
}

export default ErrorBoundary;
