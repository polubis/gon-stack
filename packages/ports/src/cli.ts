#!/usr/bin/env node
import { run } from './run.js';

process.exit(run(process.argv.slice(2), process.cwd()));
