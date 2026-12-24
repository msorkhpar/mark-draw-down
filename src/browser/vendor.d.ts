// The libraries the page loads before MarkDrawDown (dist/vendor/), as globals.
declare const marked: typeof import("marked");
declare const Prism: { languages: Record<string, unknown>; highlight(code: string, grammar: unknown, id: string): string };
declare const katex: { renderToString(tex: string, options?: Record<string, unknown>): string };
declare const mermaid: { initialize(config: Record<string, unknown>): void; render(id: string, src: string): Promise<{ svg: string }> };
