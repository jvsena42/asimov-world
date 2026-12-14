/**
 * Offers the atlas's tools to AI agents through WebMCP (docs/DESIGN.md §3.7), where the browser
 * supports it. Browsers without it are left alone: nothing is polyfilled and nothing loads.
 */
import type { AgentTool } from './tools';

interface ModelContext {
  registerTool(
    tool: Omit<AgentTool, 'execute'> & {
      execute(input: unknown, options?: { signal?: AbortSignal }): unknown;
    },
    options?: { signal?: AbortSignal },
  ): Promise<void> | void;
}

/** `document.modelContext`, or `navigator.modelContext` in browsers from before it moved. */
export function findModelContext(doc: object, nav: object): ModelContext | undefined {
  const isContext = (x: unknown): x is ModelContext =>
    typeof x === 'object' && x !== null && typeof (x as Partial<ModelContext>).registerTool === 'function';
  const fromDoc: unknown = 'modelContext' in doc ? doc.modelContext : undefined;
  if (isContext(fromDoc)) return fromDoc;
  const fromNav: unknown = 'modelContext' in nav ? nav.modelContext : undefined;
  return isContext(fromNav) ? fromNav : undefined;
}

/**
 * Registers every tool; aborting `signal` unregisters them. A tool that fails to register
 * (a name taken by an extension, say) is logged and skipped, so the others still work.
 */
export function registerAgentTools(ctx: ModelContext, tools: AgentTool[], signal: AbortSignal): void {
  for (const t of tools) {
    const registered = (async () => ctx.registerTool(t, { signal }))();
    registered.catch((err: unknown) => console.warn(`WebMCP: could not register ${t.name}`, err));
  }
}

/** Loads the tools only when the browser can use them, keeping them out of everyone else's load. */
export async function startWebMcp(signal: AbortSignal): Promise<void> {
  const ctx = findModelContext(document, navigator);
  if (!ctx) return;
  const { agentTools } = await import('./tools');
  if (!signal.aborted) registerAgentTools(ctx, agentTools, signal);
}
