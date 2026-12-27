import { BASE_URL, VERSION } from './client.js';
import { runCli } from './local-cli.js';

process.exitCode = await runCli({
  name: 'reviewcensus',
  version: VERSION,
  title: 'Trustpilot data by ReviewCensus',
  mcpUrl: `${BASE_URL}/mcp`,
  usageUrl: `${BASE_URL}/trustpilot/usage`,
  keyHeader: 'x-api-key',
  keyEnv: ['REVIEWCENSUS_KEY'],
  keyUrl: 'https://reviewcensus.com/pricing',
});
