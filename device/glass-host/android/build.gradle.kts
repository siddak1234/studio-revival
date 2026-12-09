// The plugins the app builds with, at the versions below. AGP 9 builds Kotlin itself: the Kotlin
// plugin is named here, not applied, so that it builds with the core's Kotlin, 2.5.0, and reads the
// core's classes as they were compiled.
plugins {
    id("com.android.application") version "9.5.3" apply false
    id("org.jetbrains.kotlin.android") version "2.5.0" apply false
}
