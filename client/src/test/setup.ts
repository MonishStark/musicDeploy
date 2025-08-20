/** @format */

import "@testing-library/jest-dom";
import { configure } from "@testing-library/react";

// Configure testing library
configure({
	testIdAttribute: "data-testid",
});

// Mock environment variables
Object.defineProperty(process.env, "NODE_ENV", {
	value: "test",
	writable: true,
});

// Mock fetch globally
global.fetch = jest.fn();

// Mock IntersectionObserver
class MockIntersectionObserver {
	observe = jest.fn();
	disconnect = jest.fn();
	unobserve = jest.fn();
}

Object.defineProperty(window, "IntersectionObserver", {
	writable: true,
	configurable: true,
	value: MockIntersectionObserver,
});

Object.defineProperty(global, "IntersectionObserver", {
	writable: true,
	configurable: true,
	value: MockIntersectionObserver,
});

// Mock ResizeObserver
class MockResizeObserver {
	observe = jest.fn();
	disconnect = jest.fn();
	unobserve = jest.fn();
}

Object.defineProperty(window, "ResizeObserver", {
	writable: true,
	configurable: true,
	value: MockResizeObserver,
});

// Mock matchMedia
Object.defineProperty(window, "matchMedia", {
	writable: true,
	value: jest.fn().mockImplementation((query) => ({
		matches: false,
		media: query,
		onchange: null,
		addListener: jest.fn(), // deprecated
		removeListener: jest.fn(), // deprecated
		addEventListener: jest.fn(),
		removeEventListener: jest.fn(),
		dispatchEvent: jest.fn(),
	})),
});

// Mock URL.createObjectURL
global.URL.createObjectURL = jest.fn(() => "mocked-url");
global.URL.revokeObjectURL = jest.fn();

// Mock File and FileReader
global.File = class MockFile {
	constructor(
		public bits: BlobPart[],
		public filename: string,
		public options?: FilePropertyBag
	) {}

	get name() {
		return this.filename;
	}

	get size() {
		return this.bits.reduce((total, bit) => {
			if (typeof bit === "string") return total + bit.length;
			if (bit instanceof ArrayBuffer) return total + bit.byteLength;
			return total;
		}, 0);
	}

	get type() {
		return this.options?.type || "";
	}
};

global.FileReader = class MockFileReader {
	result: string | ArrayBuffer | null = null;
	error: DOMException | null = null;
	readyState: number = 0;
	onload: ((this: FileReader, ev: ProgressEvent<FileReader>) => any) | null =
		null;
	onerror: ((this: FileReader, ev: ProgressEvent<FileReader>) => any) | null =
		null;
	onabort: ((this: FileReader, ev: ProgressEvent<FileReader>) => any) | null =
		null;
	onloadstart:
		| ((this: FileReader, ev: ProgressEvent<FileReader>) => any)
		| null = null;
	onloadend: ((this: FileReader, ev: ProgressEvent<FileReader>) => any) | null =
		null;
	onprogress:
		| ((this: FileReader, ev: ProgressEvent<FileReader>) => any)
		| null = null;

	readAsDataURL = jest.fn().mockImplementation(() => {
		this.readyState = 2;
		this.result = "data:audio/mp3;base64,mockdata";
		setTimeout(() => this.onload?.(new ProgressEvent("load")), 0);
	});

	readAsText = jest.fn();
	readAsArrayBuffer = jest.fn();
	abort = jest.fn();
	addEventListener = jest.fn();
	removeEventListener = jest.fn();
	dispatchEvent = jest.fn();

	static readonly EMPTY = 0;
	static readonly LOADING = 1;
	static readonly DONE = 2;
};

// Console overrides for cleaner test output
const originalError = console.error;
const originalWarn = console.warn;

beforeAll(() => {
	console.error = (...args: any[]) => {
		// Suppress specific React warnings in tests
		if (
			typeof args[0] === "string" &&
			(args[0].includes("Warning: ReactDOM.render is deprecated") ||
				args[0].includes("Warning: validateDOMNesting"))
		) {
			return;
		}
		originalError.call(console, ...args);
	};

	console.warn = (...args: any[]) => {
		// Suppress specific warnings in tests
		if (
			typeof args[0] === "string" &&
			args[0].includes("componentWillReceiveProps has been renamed")
		) {
			return;
		}
		originalWarn.call(console, ...args);
	};
});

afterAll(() => {
	console.error = originalError;
	console.warn = originalWarn;
});

// Clean up after each test
afterEach(() => {
	jest.clearAllMocks();
});
