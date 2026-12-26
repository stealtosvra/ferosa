# OMEGA task agent
Use Node 24 and npm ci. Run npm run build, npm test, npx wrangler login and npm run deploy in this folder. Choose an unused Worker name in wrangler.json before deploying. Initial deployment denies access.
 
Protect the entire Worker hostname with a Cloudflare Access self-hosted application. Enable Managed OAuth and allow only your email. Configure your identity provider and permit the callback URLs requested by your clients. Set vars in wrangler.json and deploy again.
- ISSUER is https://TEAM.cloudflareaccess.com without trailing slash
- AUD is the Access application audience tag
- OWNER is the exact authenticated email

Add https://YOUR-WORKER-HOST/mcp as a remote MCP server in ChatGPT Plugins and Claude Connectors using OAuth where supported. Sign in separately. Verify anonymous requests are blocked. Submit “Write a one-line jewelry care tip” from one client and retrieve its ID with list_tasks and get_task from the other. 
https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/managed-oauth/

AssemblyScript compiles to the included WebAssembly scheduler. JavaScript handles MCP, authentication, storage and Workers AI. No ChatGPT or Claude API keys needed. Shared notes and results persist until overwritten or deleted. Both clients have the same access. Never put credentials in notes. The queue stores up to 32 tasks including completed ones. Repeats run at least 60 minutes apart after completion. Delete to stop. In-flight inference can still incur charges. Three failed attempts stop a job. Delivery may repeat after crashes. Check Workers AI and Durable Objects usage. This version only processes supplied text and cannot browse, edit repositories or change store data.
