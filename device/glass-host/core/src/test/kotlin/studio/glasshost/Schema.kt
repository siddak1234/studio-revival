package studio.glasshost

import com.networknt.schema.InputFormat
import com.networknt.schema.SchemaLocation
import com.networknt.schema.SchemaRegistry
import com.networknt.schema.SchemaRegistryConfig
import com.networknt.schema.SpecificationVersion
import com.networknt.schema.regex.JoniRegularExpressionFactory
import java.io.File
import com.networknt.schema.Schema as JsonSchema

/**
 * packages/bridge/contracts/glass.schema.json, checked by a JVM JSON Schema 2020-12 validator with
 * ECMA-262 regular expressions, as JSON Schema specifies and as ajv checks it on the TypeScript side.
 * It is the oracle the conformance tests hold the Kotlin side to.
 */
object Schema {
    // The schema's $id is relative; this base gives it a fixed absolute IRI that is never fetched.
    private const val BASE = "https://glass.invalid/glass.schema.json"

    val file = File(System.getProperty("glass.schema") ?: error("run the tests with ./gradlew test"))

    private val registry = SchemaRegistry.withDefaultDialect(SpecificationVersion.DRAFT_2020_12) { builder ->
        builder
            .schemaRegistryConfig(
                SchemaRegistryConfig.builder()
                    .regularExpressionFactory(JoniRegularExpressionFactory.getInstance())
                    .build(),
            )
            .schemas(mapOf(BASE to file.readText()))
    }

    private val capability = registry.getSchema(SchemaLocation.of("$BASE#/\$defs/CapabilityMessage"))
    private val control = registry.getSchema(SchemaLocation.of("$BASE#/\$defs/ControlMessage"))

    /** Why a /ui message breaks the contract; empty when it is valid. Text that is not JSON breaks it too. */
    fun capabilityErrors(text: String): List<String> = errors(capability, text)

    /** Why a /remote message breaks the contract; empty when it is valid. */
    fun controlErrors(text: String): List<String> = errors(control, text)

    /** Why [text] is not a value of the schema's definition [name], such as RequestId; empty when it is one. */
    fun definitionErrors(name: String, text: String): List<String> =
        errors(registry.getSchema(SchemaLocation.of("$BASE#/\$defs/$name")), text)

    private fun errors(schema: JsonSchema, text: String): List<String> = try {
        schema.validate(text, InputFormat.JSON).map { it.toString() }
    } catch (e: Exception) {
        listOf("not JSON: ${e.message}")
    }
}
