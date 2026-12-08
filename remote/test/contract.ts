import schema from '@studio/bridge/contracts/glass.schema.json'
import Ajv2020 from 'ajv/dist/2020.js'

/**
 * The Control protocol as glass.schema.json defines it, so the tests check the remote's side of
 * the contract (plan p. 22: "Contract tests at every boundary").
 */
const ajv = new Ajv2020({ strict: true, allowUnionTypes: true, allErrors: true })
ajv.addSchema(schema)

/** What the remote may send as input. */
export const isInput = ajv.compile({ $ref: 'glass.schema.json#/$defs/Input' })

/** Every message on the remote's socket. */
export const isControlMessage = ajv.compile({ $ref: 'glass.schema.json#/$defs/ControlMessage' })
