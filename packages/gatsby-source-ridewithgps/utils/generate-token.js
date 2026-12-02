#! /usr/bin/env node

import("ridewithgps-sync").then(async ({generateToken}) => {
  try {
    await generateToken()

    console.log("")
    console.log("Enjoy `gatsby-source-ridewithgps` plugin")
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }

  process.exit()
})
