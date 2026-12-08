// glass-host (plan p. 10: "Native Android HOME app: bundles the engine, owns the Capability API,
// sets default HOME"). Only the engine-independent core is built so far; see README.md.
pluginManagement {
    repositories {
        gradlePluginPortal()
        mavenCentral()
    }
}

dependencyResolutionManagement {
    repositoriesMode = RepositoriesMode.FAIL_ON_PROJECT_REPOS
    repositories {
        mavenCentral()
    }
}

rootProject.name = "glass-host"

include(":core")
