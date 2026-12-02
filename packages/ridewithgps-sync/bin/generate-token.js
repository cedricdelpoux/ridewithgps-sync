#! /usr/bin/env node

import {generateToken} from "../index.js"

try {
  process.loadEnvFile()
} catch (e) {
  if (e.code !== "ENOENT") throw e
}

try {
  await generateToken()
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}
