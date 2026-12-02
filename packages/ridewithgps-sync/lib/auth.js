import {Writable} from "node:stream"
import {createInterface} from "node:readline/promises"

import {createAuthToken} from "./client.js"
import {writeToEnvFile} from "./env.js"

const isFilled = (input) => input.trim() !== ""

/** A terminal that echoes what is typed, except while `muted`. */
const createPrompt = () => {
  let muted = false
  const output = new Writable({
    write(chunk, encoding, callback) {
      if (!muted) process.stdout.write(chunk, encoding)

      callback()
    },
  })
  const readline = createInterface({
    input: process.stdin,
    output,
    terminal: true,
  })

  return {
    /** @param {string} question @param {{secret?: boolean, defaultValue?: string}} [options] */
    async ask(question, {secret = false, defaultValue = undefined} = {}) {
      for (;;) {
        const label = defaultValue
          ? `${question} (${defaultValue}) `
          : `${question} `
        const answer = readline.question(label)

        muted = secret

        const value = (await answer).trim() || defaultValue || ""

        muted = false

        if (secret) process.stdout.write("\n")
        if (isFilled(value)) return value
      }
    },
    close: () => readline.close(),
  }
}

/**
 * Ask for the API key of your RideWithGPS API client, your email and your
 * password, create an authentication token and write RWGPS_API_KEY and
 * RWGPS_AUTH_TOKEN to the `.env` file. The password is only sent to
 * RideWithGPS, never stored.
 */
export const generateToken = async () => {
  console.log("Create a RideWithGPS API client at")
  console.log("https://ridewithgps.com/api/api_clients")
  console.log("")

  const prompt = createPrompt()
  let apiKey
  let email
  let password

  try {
    apiKey = await prompt.ask("RideWithGPS API key:", {
      defaultValue: process.env.RWGPS_API_KEY,
    })
    email = await prompt.ask("RideWithGPS email:")
    password = await prompt.ask("RideWithGPS password:", {secret: true})
  } finally {
    prompt.close()
  }

  const authToken = await createAuthToken({apiKey, email, password})

  writeToEnvFile("RWGPS_API_KEY", apiKey)
  writeToEnvFile("RWGPS_AUTH_TOKEN", authToken)

  console.log("")
  console.log("RWGPS_API_KEY and RWGPS_AUTH_TOKEN added to your .env file")
}
