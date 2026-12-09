// glass-host, the Android app (Phase 2, ../../README.md): the HOME app that runs the core and shows
// the home view in GeckoView (decision 1).
plugins {
    id("com.android.application")
}

/** The repository's root, whose web bundles and app manifests the app carries. */
val repository: File = rootDir.resolve("../../..").canonicalFile

/**
 * The GeckoView build the app carries (decision 1): 144, or 143 if 144 fails on the Mirror, chosen
 * with `-PglassHostGeckoView=143` or that line in ~/.gradle/gradle.properties.
 */
val geckoViewBuilds = mapOf("144" to "144.0.20251027123126", "143" to "143.0.20251003115653")
val geckoViewLine: String = providers.gradleProperty("glassHostGeckoView").getOrElse("144")
val geckoView: String = checkNotNull(geckoViewBuilds[geckoViewLine]) {
    "glassHostGeckoView is \"$geckoViewLine\"; it must be one of ${geckoViewBuilds.keys}"
}

android {
    namespace = "studio.glasshost.android"
    compileSdk = 36

    defaultConfig {
        applicationId = "studio.glasshost"
        // Android 6, the Mirror's (Phase 1). GeckoView 144 and 143 declare Android 5 (AND-09, AND-13).
        minSdk = 23
        // A target only changes behaviour on an Android at least as new, so on the Mirror's Android 6
        // the app behaves as an Android 6 app whatever this is.
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0"
        // The Mirror's processor runs one of the two ARM ABIs, which Phase 1 reads off the unit
        // (AND-15); until then the app carries both, and the emulator on an Apple Mac runs arm64.
        ndk { abiFilters += listOf("armeabi-v7a", "arm64-v8a") }
    }

    signingConfigs {
        // The owner's key, from outside the repository (plan p. 9: "Keys live outside version
        // control"): ~/.gradle/gradle.properties names it. Without it a release build is unsigned.
        val keystore = providers.gradleProperty("glassHostKeystore").orNull
        if (keystore != null) {
            create("owner") {
                storeFile = file(keystore)
                storePassword = providers.gradleProperty("glassHostKeystorePassword").get()
                keyAlias = providers.gradleProperty("glassHostKeyAlias").get()
                keyPassword = providers.gradleProperty("glassHostKeyPassword").get()
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("owner")
        }
    }

    lint {
        // GeckoView's copy of ExoPlayer can post notifications, which Android 13 and later gate; the
        // app never calls it, and the Mirror runs Android 6, which has no such permission.
        disable += "NotificationPermission"
        // The app runs on the Mirror, never on ChromeOS.
        disable += "ChromeOsAbiSupport"
    }

    // GeckoView uses Java 17 APIs, and asks its apps for Java 17 (AND-16).
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

}

/**
 * The web the app serves, copied from the repository's builds into the APK's assets: the home view's
 * bundle (apps/home) under www/home, the phone remote's (remote) under www/remote, and each app's
 * manifest under manifests, which the host reads to gate requests. Run `pnpm build` and
 * `pnpm --filter @studio/remote build` first.
 */
abstract class CopyWeb : DefaultTask() {
    @get:InputFiles
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val home: ConfigurableFileCollection

    @get:InputFiles
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val remote: ConfigurableFileCollection

    @get:InputFiles
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val manifests: ConfigurableFileCollection

    @get:OutputDirectory
    abstract val outputDir: DirectoryProperty

    /** The launcher icon, the remote's own (remote/public/icon.svg's 192-pixel rendering). */
    @get:InputFile
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val icon: RegularFileProperty

    @get:OutputDirectory
    abstract val resDir: DirectoryProperty

    @get:Inject
    abstract val files: FileSystemOperations

    @TaskAction
    fun copy() {
        for (bundle in listOf(home, remote)) {
            check(bundle.files.any { it.name == "index.html" }) {
                "a web bundle has no build: run `pnpm build` and `pnpm --filter @studio/remote build` first"
            }
        }
        files.sync {
            into(outputDir)
            from(home) { into("www/home") }
            from(remote) { into("www/remote") }
            from(manifests) { eachFile { path = "manifests/${file.parentFile.name}.json" } }
        }
        // Shown where Android lists HOME apps, as when the HOME app is chosen.
        files.sync {
            into(resDir)
            from(icon) { into("mipmap-xxxhdpi").rename { "ic_launcher.png" } }
        }
    }
}

val web = tasks.register<CopyWeb>("web") {
    home.from(fileTree(repository.resolve("apps/home/dist")))
    remote.from(fileTree(repository.resolve("remote/dist")))
    manifests.from(fileTree(repository.resolve("apps")) { include("*/app.manifest.json") })
    icon.set(repository.resolve("remote/public/icon-192.png"))
}

androidComponents {
    onVariants { variant ->
        variant.sources.assets?.addGeneratedSourceDirectory(web, CopyWeb::outputDir)
        variant.sources.res?.addGeneratedSourceDirectory(web, CopyWeb::resDir)
    }
}

dependencies {
    implementation("studio.glasshost:core")
    implementation("org.mozilla.geckoview:geckoview:$geckoView")
    testImplementation("junit:junit:4.13.2")
}
