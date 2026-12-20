// D-FW9: the committed fake model. The executor runs it in place of `claude -p` when FACTORY_FAKE_MODEL=1 (no model
// credential present). It ignores its arguments, reads the prompt from stdin and prints one fixed triage result in the
// `claude -p --output-format json` shape that finishRun accepts. It logs its arguments and the names of its environment
// variables to stderr, never an environment value. Run it as node factory/cimmeria/fake-model.mjs (it reads stdin to the end).

/** FIXED_RESULT: the triage output the fake model always gives. It passes factory/schemas/triage.json. */
const FIXED_RESULT = {
  kind: 'chore',
  labels: ['factory-fake'],
  duplicate_of: null,
  needs_spec: false,
  summary: 'Fake model result: no model was called.',
};

// The arguments are logged as given; the environment is logged by name only.
process.stderr.write(`fake-model: ${JSON.stringify({ argv: process.argv.slice(2), envNames: Object.keys(process.env).sort() })}\n`);

// Drain the prompt so the parent's stdin write never meets a closed pipe.
process.stdin.resume();
process.stdin.on('data', () => {});
process.stdin.on('end', () => {
  const envelope = [
    { type: 'system', subtype: 'init' },
    { type: 'result', subtype: 'success', is_error: false, num_turns: 1, structured_output: FIXED_RESULT },
  ];
  process.stdout.write(JSON.stringify(envelope));
  process.exitCode = 0;
});
