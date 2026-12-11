import * as churchApi from '../app/api/[...path]/route';
import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";
import {dataProtection} from '../app/data-protection';
import {secureResponse} from '../app/security-headers';

let migrating=false,migrationComplete=false,lastMigration=0;

const worker = {
  fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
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
    if(new URL(request.url).pathname.startsWith('/api/')&&env.DATA_ENCRYPTION_KEYS&&env.DB&&!migrationComplete&&!migrating&&Date.now()-lastMigration>10000){
      migrating=true;lastMigration=Date.now();
      ctx.waitUntil((async()=>{try{const protection=dataProtection(env.DATA_ENCRYPTION_KEYS);for(let i=0;i<5;i++){const result=await protection.migrate(env.DB,env.BUCKET,8);if(result.completed){migrationComplete=true;break;}}}catch{console.error('CHURCH SECURITY: migration pending');}finally{migrating=false;}})());
    }
    return runWithConnectorBinding(binding, async () => {
      const path=new URL(request.url).pathname;
      // API endpoints do not need the page renderer or its patched fetch/cache layer.
      if(path.startsWith('/api/')){const endpoint=(churchApi as Record<string,any>)[request.method];return secureResponse(endpoint?await endpoint(request):new Response('Método não permitido.',{status:405}),request);}
      return secureResponse(await handler.fetch(request, env, ctx),request);
    });
  },
};

export default worker;
