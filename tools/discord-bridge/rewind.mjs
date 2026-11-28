// node rewind.mjs <cursor>: put the watcher cursor back so a failed agent turn is retried.
import { snowflake } from './discord.mjs';
import { writeCursor } from './watch-lib.mjs';

const [cursor] = process.argv.slice(2);
if (!cursor || !snowflake.test(cursor) || !process.env.DISCORD_WATCH_STATE) {
  console.error('usage: DISCORD_WATCH_STATE=<file> node rewind.mjs <snowflake>');
  process.exit(64);
}
writeCursor(process.env.DISCORD_WATCH_STATE, cursor);
console.log('rewound');
