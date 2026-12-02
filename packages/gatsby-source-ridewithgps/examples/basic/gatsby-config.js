const {existsSync} = require("fs")

if (existsSync(".env")) process.loadEnvFile()

module.exports = {
  plugins: [
    {
      resolve: require.resolve(`../..`),
      options: {
        apiKey: process.env.RWGPS_API_KEY,
        authToken: process.env.RWGPS_AUTH_TOKEN,
        debug: true,
      },
    },
  ],
}
