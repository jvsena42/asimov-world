/**
 * Offers the atlas's tools to AI agents through WebMCP (docs/DESIGN.md §3.7), where the browser
 * supports it. Two kinds: script tools (./tools.ts) registered here, and the forms in the panel
 * that carry `toolname` attributes, which the browser turns into tools by itself. Browsers
 * without WebMCP are left alone: nothing is polyfilled and the script tools never load.
 */
import type { AgentTool } from './tools';

interface ModelContext {
  registerTool(
    tool: Omit<AgentTool, 'execute'> & {
      execute(input: unknown, options?: { signal?: AbortSignal }): unknown;
    },
    options?: { signal?: AbortSignal },
  ): Promise<void> | void;
  addEventListener?(
    type: 'toolactivated',
    listener: (e: Event) => void,
    options?: { signal?: AbortSignal },
  ): void;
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

interface AgentSubmitEvent extends Event {
  agentInvoked: boolean;
  respondWith(result: Promise<unknown>): void;
}

/** A form submission made by an agent through WebMCP. */
export function isAgentSubmit(e: Event): e is AgentSubmitEvent {
  return (
    'agentInvoked' in e &&
    e.agentInvoked === true &&
    'respondWith' in e &&
    typeof e.respondWith === 'function'
  );
}

/**
 * For a form tool: when an agent submitted the form, send `result()` back as the tool's answer.
 * The form's own change handlers have already done the work by then (the browser fills the
 * fields with ordinary input and change events), so this only reports what happened.
 */
export function answerAgent(e: Event, result: () => unknown): void {
  if (isAgentSubmit(e)) e.respondWith(Promise.resolve().then(result));
}

export interface WebMcpHooks {
  /** The tools are offered. */
  onReady(): void;
  /** An agent called a tool (script or form). */
  onCall(tool: string): void;
}

/** Loads the script tools only when the browser can use them, keeping them out of everyone else's load. */
export async function startWebMcp(signal: AbortSignal, hooks: WebMcpHooks): Promise<void> {
  const ctx = findModelContext(document, navigator);
  if (!ctx) return;
  // Fired for every call, script and form tools alike.
  ctx.addEventListener?.(
    'toolactivated',
    (e) => {
      if ('toolName' in e && typeof e.toolName === 'string') hooks.onCall(e.toolName);
    },
    { signal },
  );
  const { agentTools } = await import('./tools');
  if (signal.aborted) return;
  registerAgentTools(ctx, agentTools, signal);
  hooks.onReady();
}
