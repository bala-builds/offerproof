// Cloudflare Workers deploy config for OfferProof.
// Build with: npx @opennextjs/cloudflare build   (or `opennextjs-cloudflare build`)
// The adapter and wrangler are dev dependencies of the deploy step, not of the app itself.
import { defineCloudflareConfig } from '@opennextjs/cloudflare';

export default defineCloudflareConfig();
