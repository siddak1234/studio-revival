// The engine-independent core of glass-host, a JVM library. See ../README.md.
plugins {
    kotlin("jvm") version "2.5.0"
}

kotlin {
    jvmToolchain(17)
}

/** An Android API 23 signature for the API-level test: the calls Android 6.0 has, plus those D8 backports. */
val androidApi23: Configuration = configurations.create("androidApi23")

dependencies {
    implementation("org.java-websocket:Java-WebSocket:1.6.0")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.13.0")

    testImplementation(platform("org.junit:junit-bom:6.1.3"))
    testImplementation("org.junit.jupiter:junit-jupiter")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
    testImplementation("com.networknt:json-schema-validator:3.0.9")
    testImplementation("org.jruby.joni:joni:2.2.6")
    testImplementation("org.codehaus.mojo:animal-sniffer:1.29.2")
    androidApi23("com.toasttab.android:gummy-bears-api-23:0.16.0@signature")
}

val repository: File = rootDir.resolve("../..").canonicalFile
val schema: File = repository.resolve("packages/bridge/contracts/glass.schema.json")
val appManifests = fileTree(repository.resolve("apps")) { include("*/app.manifest.json") }

tasks.test {
    useJUnitPlatform()
    // The test reruns when the contract, an app manifest or the signature changes.
    inputs.file(schema).withPropertyName("glassSchema").withPathSensitivity(PathSensitivity.RELATIVE)
    inputs.files(appManifests).withPropertyName("appManifests").withPathSensitivity(PathSensitivity.RELATIVE)
    inputs.files(androidApi23).withPropertyName("androidApi23").withPathSensitivity(PathSensitivity.NONE)
    val main = sourceSets.main.get()
    systemProperty("glass.schema", schema.path)
    systemProperty("glass.apps", repository.resolve("apps").path)
    jvmArgumentProviders.add(
        CommandLineArgumentProvider {
            listOf(
                "-Dandroid.signature=${androidApi23.singleFile.path}",
                "-Dandroid.classes=${main.output.classesDirs.asPath}",
                "-Dandroid.classpath=${main.runtimeClasspath.asPath}",
            )
        },
    )
}
