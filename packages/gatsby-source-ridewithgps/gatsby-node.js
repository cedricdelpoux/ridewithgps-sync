const {types} = require("./utils/types.js")
const {sourceNodes} = require("./utils/source-nodes.js")

exports.createSchemaCustomization = ({actions}) => {
  actions.createTypes(types)
}
exports.sourceNodes = sourceNodes
