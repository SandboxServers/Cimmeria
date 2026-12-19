// FR-67 (AR6.7, AR6.8): a direct cmdRun call from a process that never loads factory/tests/setup.mjs, so no test
// executor is installed and the real executor decides. The run arguments come as JSON in argv[2].
import { cmdRun } from '../../../../cli.mjs';

await cmdRun(JSON.parse(process.argv[2]));
