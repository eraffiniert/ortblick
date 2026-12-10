import {withBackgroundWork} from '../lib/background-work';
import handler from "vinext/server/fetch-handler";
import {shipSocket,shipStreamDiagnostics} from '../lib/ais-stream';
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const worker = {
  fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    if(new URL(request.url).pathname==='/api/health/ships-stream')return shipStreamDiagnostics(request,ctx);
    if(new URL(request.url).pathname==='/api/world/ships-stream')return shipSocket(request,ctx);
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    const action=()=>runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
    return (request.method==='GET'&&['/api/world','/api/world/overlay','/api/world/weather','/api/world/news','/api/world/weather-imagery'].includes(new URL(request.url).pathname)||request.method==='POST'&&new URL(request.url).pathname==='/api/health/news')?withBackgroundWork(work=>ctx.waitUntil(work),action):action();
  },
};

export default worker;
