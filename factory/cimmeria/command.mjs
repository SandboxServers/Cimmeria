// The /factory comment commands (D-SC2 option A, D-FW46): parse the first line, and the reply texts.
const MARK = (kind) => `<!-- cimmeria-factory:${kind} -->`;

export function parseCommand(body) {
  const first = String(body ?? '').replace(/\r\n/g, '\n').split('\n')[0].trim();
  if (!/^\/factory(\s|$)/i.test(first)) return null;
  const m = /^\/factory\s+(pause|resume)\s*$/i.exec(first);
  return m ? { verb: m[1].toLowerCase() } : { verb: null, text: first.slice(0, 80) };
}

export function replyBody(kind, d = {}) {
  const text = {
    done: `Done: FACTORY_PAUSED is now ${d.value}.`,
    already: `FACTORY_PAUSED is already ${d.value}; nothing changed.`,
    refused: 'Refused: only an approver can run factory commands.',
    'resume-refused': 'Only a repository admin can resume the factory. FACTORY_PAUSED is unchanged.',
    unknown: 'Unknown factory command. The commands are `/factory pause` and `/factory resume`.',
    manual: `This run cannot change FACTORY_PAUSED (the variables token is missing or was refused). An owner sets FACTORY_PAUSED=${d.value} by hand under Settings, Secrets and variables, Actions.`,
  }[kind];
  if (!text) throw new Error(`unknown reply kind ${kind}`);
  return `${text}\n${MARK('command-reply')}`;
}
