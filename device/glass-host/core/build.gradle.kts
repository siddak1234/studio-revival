// The engine-independent core of glass-host, a JVM library. See ../README.md.
plugins {
    kotlin("jvm") version "2.5.0"
}

// The coordinates the Android app's build takes the core by (android/settings.gradle.kts).
group = "studio.glasshost"

kotlin {
    jvmToolchain(17)
}

/**
 * The dev host (../README.md, "The dev host"): this core run on the Mac with fake device ports, in
 * place of the preview's mock host. A source set of its own, so none of it is in main, the code the
 * Android module will build on; it sees main's internals, as the tests do. The tests run the core
 * against its fake ports, and test the dev host itself.
 */
val devHost: SourceSet = sourceSets.create("devHost") {
    compileClasspath += sourceSets.main.get().output
    runtimeClasspath += sourceSets.main.get().output
}
configurations[devHost.implementationConfigurationName].extendsFrom(configurations.implementation.get())
configurations[devHost.runtimeOnlyConfigurationName].extendsFrom(configurations.runtimeOnly.get())
kotlin.target.compilations.getByName(devHost.name).associateWith(kotlin.target.compilations.getByName("main"))
sourceSets.test {
    compileClasspath += devHost.output
    runtimeClasspath += devHost.output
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
val calendarLinks: File = repository.resolve("packages/bridge/test/calendar-links.json")
val pairingLinks: File = repository.resolve("packages/bridge/test/pairing-links.json")
val appManifests = fileTree(repository.resolve("apps")) { include("*/app.manifest.json") }

// The ports come from packages/config/vite/dev-ports.ts, through the caller: tooling/preview's
// playwright.glass-host.config.ts gives them, and so does whoever runs it by hand (../README.md).
tasks.register<JavaExec>("runDevHost") {
    group = "application"
    description = "Runs this core on the Mac as the preview's host: --args=\"--ui-port <port> --remote-port <port>\"."
    classpath = devHost.runtimeClasspath
    mainClass = "studio.glasshost.dev.DevHostKt"
    // A provider, so that --args, which replaces the task's args, keeps the repository's apps folder.
    val apps = repository.resolve("apps").path
    argumentProviders.add(CommandLineArgumentProvider { listOf("--apps", apps) })
}

tasks.test {
    useJUnitPlatform()
    // The test reruns when the contract, the calendar or pairing links, an app manifest or the signature changes.
    inputs.file(schema).withPropertyName("glassSchema").withPathSensitivity(PathSensitivity.RELATIVE)
    inputs.file(calendarLinks).withPropertyName("calendarLinks").withPathSensitivity(PathSensitivity.RELATIVE)
    inputs.file(pairingLinks).withPropertyName("pairingLinks").withPathSensitivity(PathSensitivity.RELATIVE)
    inputs.files(appManifests).withPropertyName("appManifests").withPathSensitivity(PathSensitivity.RELATIVE)
    inputs.files(androidApi23).withPropertyName("androidApi23").withPathSensitivity(PathSensitivity.NONE)
    val main = sourceSets.main.get()
    systemProperty("glass.schema", schema.path)
    systemProperty("glass.calendarLinks", calendarLinks.path)
    systemProperty("glass.pairingLinks", pairingLinks.path)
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
