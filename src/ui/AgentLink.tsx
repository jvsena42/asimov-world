import { useEffect, useState } from 'react';
import { useAtlas } from '../state/store';

/** How long the panel names an agent's last tool call. */
const SHOW_CALL_MS = 4000;

/** "show_world" → "show world" */
function toolLabel(tool: string): string {
  return tool.replace(/_/g, ' ');
}

/**
 * The WebMCP lamp on the nameplate (docs/DESIGN.md §3.7): it tells the reader that AI agents
 * can use the atlas, lights up when this browser offers them the tools, and names each tool an
 * agent calls for a moment, so the reader always knows when the map is moving for someone else.
 */
export function AgentLink() {
  const link = useAtlas((s) => s.agentLink);
  const call = useAtlas((s) => s.agentCall);
  // The call stays named until its timer runs out (a newer call starts a new timer).
  const [expired, setExpired] = useState<number | null>(null);

  useEffect(() => {
    if (!call) return;
    const timer = setTimeout(() => setExpired(call.nonce), SHOW_CALL_MS);
    return () => clearTimeout(timer);
  }, [call]);

  const busy = !!call && call.nonce !== expired;
  const ready = link === 'ready';
  const title = ready
    ? 'WebMCP is on: AI agents in this browser can search the atlas and move the map for you.'
    : 'This atlas offers WebMCP tools for AI agents. This browser does not support WebMCP.';

  return (
    <p className={`agent-link${ready ? ' is-ready' : ''}${busy ? ' is-busy' : ''}`} title={title}>
      <span className={`lamp${ready ? ' lamp--on' : ''}`} aria-hidden="true" />
      <span className="agent-link__text" role="status">
        {busy && call ? (
          <>
            Agent: <strong>{toolLabel(call.tool)}</strong>
          </>
        ) : (
          <>
            WebMCP: <strong className="agent-link__state">{ready ? 'Ready' : 'Not in this browser'}</strong>
          </>
        )}
      </span>
    </p>
  );
}
