package studio.glasshost.android

import android.app.Activity
import android.content.Context
import android.content.pm.PackageManager
import android.content.res.AssetManager
import android.media.AudioManager
import android.os.Handler
import android.os.Looper
import android.util.DisplayMetrics
import android.view.WindowManager
import studio.glasshost.AppManifests
import studio.glasshost.DisplayPort
import studio.glasshost.PageSource
import studio.glasshost.PermissionPort
import studio.glasshost.SpeakerPort
import studio.glasshost.contract.DisplayInfo
import studio.glasshost.contract.DisplayInfoOrientation
import studio.glasshost.contract.KeepAwake
import studio.glasshost.contract.PermissionStatus
import studio.glasshost.contract.PermissionStatusPermission
import studio.glasshost.contract.Volume
import studio.glasshost.parseManifest
import java.io.FileNotFoundException
import java.io.InputStream
import java.lang.ref.WeakReference
import kotlin.math.roundToInt

// The device's side of the core's ports (studio.glasshost.Ports) that need Android. The ones that
// do not, storage, photos, the feed and pairing, are the core's own and are tested on the Mac.

/** The activity in front, for the ports that need its window; set while it is. */
object Front {
    @Volatile
    var activity: WeakReference<Activity>? = null
}

/**
 * The camera or the mics, as Android grants them to this app: available when the device has the
 * hardware, granted when the app holds [permission]. The host never asks: Android's question needs a
 * touch the glass does not have, so the permissions are granted at install (`adb install -g`), and
 * one that was not reads as denied, never as a question.
 */
class AndroidPermission(
    private val context: Context,
    private val permission: String,
    private val feature: String,
) : PermissionPort {
    override fun status() = PermissionStatus(
        available = context.packageManager.hasSystemFeature(feature),
        permission = if (context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED) {
            PermissionStatusPermission.GRANTED
        } else {
            PermissionStatusPermission.DENIED
        },
    )

    override fun request() = status()
}

/**
 * The panel as Android reports it, after the host's rotation to portrait, with its density; and
 * keep-awake, which keeps the activity's window on while it is.
 */
class AndroidDisplay(private val context: Context) : DisplayPort {
    private val main = Handler(Looper.getMainLooper())

    @Volatile
    private var awake = false

    override fun info(): DisplayInfo {
        val metrics = DisplayMetrics()
        @Suppress("DEPRECATION") // WindowManager.getDefaultDisplay is Android 6's way.
        (context.getSystemService(Context.WINDOW_SERVICE) as WindowManager).defaultDisplay.getRealMetrics(metrics)
        val portrait = metrics.heightPixels >= metrics.widthPixels
        return DisplayInfo(
            metrics.widthPixels,
            metrics.heightPixels,
            metrics.densityDpi.toDouble(),
            if (portrait) DisplayInfoOrientation.PORTRAIT else DisplayInfoOrientation.LANDSCAPE,
        )
    }

    override fun keepAwake(args: KeepAwake): KeepAwake {
        awake = args.on
        main.post { applyTo(Front.activity?.get()) }
        return KeepAwake(awake)
    }

    /** Keeps [activity]'s window on, or not, as keep-awake is: at each change, and as it comes to the front. */
    fun applyTo(activity: Activity?) {
        val window = activity?.window ?: return
        if (awake) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }
}

/** The speaker's level: Android's media volume, in its own steps, as a level from 0 to 1. */
class AndroidSpeaker(context: Context) : SpeakerPort {
    private val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private val steps get() = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC)

    override fun getVolume() = Volume(audio.getStreamVolume(AudioManager.STREAM_MUSIC).toDouble() / steps)

    override fun setVolume(args: Volume): Volume {
        audio.setStreamVolume(AudioManager.STREAM_MUSIC, (args.level * steps).roundToInt(), 0)
        return getVolume()
    }
}

/** A web bundle in the APK's assets, under [folder] (build.gradle.kts, the `web` task). */
class AssetPages(private val assets: AssetManager, private val folder: String) : PageSource {
    override fun open(path: String): InputStream? = try {
        assets.open("$folder/$path")
    } catch (e: FileNotFoundException) {
        null
    }
}

/**
 * The app manifests the APK carries (the `web` task), read as the dev host reads the repository's
 * (parseManifest), once: they change only with the app.
 */
fun assetManifests(assets: AssetManager): AppManifests {
    val manifests = (assets.list("manifests") ?: emptyArray()).sorted().map { name ->
        val text = assets.open("manifests/$name").use { it.readBytes().toString(Charsets.UTF_8) }
        parseManifest(text, "manifests/$name")
    }
    return AppManifests { manifests }
}
