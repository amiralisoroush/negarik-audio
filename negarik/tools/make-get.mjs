#!/usr/bin/env node
// Keep the standalone skill download identical to the CLI.
import { copyFileSync } from "node:fs";
copyFileSync(new URL("../../tools/get.mjs", import.meta.url), new URL("../get.mjs", import.meta.url));
