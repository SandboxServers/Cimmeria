// D-FW64: the shape of a denied tool call, for the run log. Only the tool name (when it is a plain
// word), the program names of the first six pipeline parts (from a fixed list) and the command's
// length ever reach the log. Arguments, paths, issue text and tokens never do.

const PROGRAMS = new Set([
  'awk', 'cargo', 'cat', 'cd', 'curl', 'echo', 'find', 'gh', 'git', 'grep', 'head', 'jq', 'ls',
  'node', 'python3', 'rg', 'sed', 'sort', 'tail', 'wc', 'wget', 'xargs',
]);
const TOOL_NAME = /^[A-Za-z][A-Za-z0-9_-]{0,39}$/;
const PIPELINE = /\|\||&&|[|;\n]/;

/**
 * One log line's worth of a `permission_denials` entry, e.g. `Bash [grep, head] 32 chars`.
 * Never throws: a missing, null or malformed entry gives `unknown tool` or just the tool name.
 */
export function denialShape(denial) {
  const tool = typeof denial?.tool_name === 'string' && TOOL_NAME.test(denial.tool_name) ? denial.tool_name : 'unknown tool';
  const command = denial?.tool_input?.command;
  if (typeof command !== 'string') return tool;
  const programs = command.split(PIPELINE).slice(0, 6).map((part) => {
    const word = part.trim().split(/\s+/)[0];
    return PROGRAMS.has(word) ? word : 'other';
  });
  return `${tool} [${programs.join(', ')}] ${command.length} chars`;
}
