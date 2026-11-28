// Prints the .env.discord path the bridge reads (the rule is in root-lib.mjs and README.md, "One root
// rule"). watch.ps1 calls it once at start, so the poll, the agent's MCP config and the setup warnings
// all read the same file.
import { envFilePath } from './root-lib.mjs';

console.log(envFilePath());
