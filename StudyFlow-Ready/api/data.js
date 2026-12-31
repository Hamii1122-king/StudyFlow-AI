import os from 'node:os';
import path from 'node:path';
import { createDataHandler } from '../server/data.js';

const handler = createDataHandler({
  filePath: path.join(os.tmpdir(), 'studyflow.db'),
});

export default handler;
