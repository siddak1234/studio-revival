package studio.glasshost.android

import android.app.Application
import android.content.pm.ApplicationInfo
import android.util.Log
import org.mozilla.geckoview.GeckoRuntime
import org.mozilla.geckoview.GeckoRuntimeSettings
import java.io.File

/**
 * The app: the host and the engine, made once. GeckoView runs web content in processes of its own,
 * which make this class too, so only the app's own process starts them.
 */
class MirrorApp : Application() {
    lateinit var host: MirrorHost
        private set
    lateinit var runtime: GeckoRuntime
        private set

    override fun onCreate() {
        super.onCreate()
        if (processName() != packageName) return
        host = MirrorHost(this)
        try {
            host.start()
        } catch (e: Exception) {
            // The page shows "Not connected" and keeps trying; the log says why.
            Log.e(TAG, "glass-host could not start", e)
        }
        val debuggable = applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0
        runtime = GeckoRuntime.create(
            this,
            GeckoRuntimeSettings.Builder()
                // The page's console in the log: adb logcat -s GeckoConsole.
                .consoleOutput(true)
                .remoteDebuggingEnabled(debuggable)
                .preferredColorScheme(GeckoRuntimeSettings.COLOR_SCHEME_DARK)
                .build(),
        )
    }

    /** This process's name, from Linux: Android 6 has no API for it. */
    private fun processName(): String =
        File("/proc/self/cmdline").readBytes().takeWhile { it != 0.toByte() }.toByteArray().toString(Charsets.UTF_8)
}
