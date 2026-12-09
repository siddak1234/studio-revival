// glass-host's Android app (Phase 2): a build of its own, so the core's build, and its CI job, need
// no Android SDK. It takes the core from the build above, as studio.glasshost:core.
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode = RepositoriesMode.FAIL_ON_PROJECT_REPOS
    repositories {
        google()
        mavenCentral()
        // GeckoView (decision 1), and only it, from Mozilla's own repository (AND-14).
        maven("https://maven.mozilla.org/maven2/") {
            content { includeGroup("org.mozilla.geckoview") }
        }
    }
}

rootProject.name = "glass-host-android"

includeBuild("..")
include(":app")
