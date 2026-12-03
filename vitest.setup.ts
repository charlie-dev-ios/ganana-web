import "@testing-library/jest-dom";

// recharts の ResponsiveContainer は ResizeObserver を利用するが、
// jsdom には実装されていないため最小限のスタブを用意する。
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// shadcn sidebar の useIsMobile は window.matchMedia を利用するが、
// jsdom には実装されていないため最小限のスタブを用意する。
// Route Handler などのテストは node 環境で動くため window がない場合は何もしない。
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
}
