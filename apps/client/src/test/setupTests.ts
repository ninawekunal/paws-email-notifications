import "@testing-library/jest-dom";
import { cleanup } from "@testing-library/react";

process.env.TZ = "UTC";

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: jest.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    addListener: jest.fn(),
    removeListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

Object.defineProperty(window.HTMLElement.prototype, "scrollIntoView", {
  configurable: true,
  value: jest.fn(),
});

class ResizeObserverMock {
  disconnect() {}

  observe() {}

  unobserve() {}
}

class IntersectionObserverMock {
  disconnect() {}

  observe() {}

  unobserve() {}

  takeRecords() {
    return [];
  }
}

Object.defineProperty(globalThis, "ResizeObserver", {
  configurable: true,
  value: ResizeObserverMock,
});

Object.defineProperty(globalThis, "IntersectionObserver", {
  configurable: true,
  value: IntersectionObserverMock,
});
