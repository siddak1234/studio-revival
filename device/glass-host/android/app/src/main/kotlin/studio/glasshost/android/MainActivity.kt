package studio.glasshost.android

import android.app.Activity
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.View
import org.mozilla.geckoview.AllowOrDeny
import org.mozilla.geckoview.GeckoResult
import org.mozilla.geckoview.GeckoSession
import org.mozilla.geckoview.GeckoSession.PermissionDelegate.ContentPermission
import org.mozilla.geckoview.GeckoSessionSettings
import org.mozilla.geckoview.GeckoView
import java.lang.ref.WeakReference

/**
 * The HOME activity: the home view, full-screen in GeckoView (plan p. 6), in portrait (the manifest).
 * The page loads from the host's own pages and talks to the host over the Capability API; the
 * engine is asked for nothing else. The Mirror has no buttons of Android's: the phone remote is its
 * input, and the remote's Back is the home view's.
 */
class MainActivity : Activity() {
    private lateinit var view: GeckoView
    private var session: GeckoSession? = null
    private val main = Handler(Looper.getMainLooper())

    private val app get() = application as MirrorApp

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        view = GeckoView(this)
        setContentView(view)
        open()
    }

    override fun onResume() {
        super.onResume()
        Front.activity = WeakReference(this)
        app.host.display.applyTo(this)
        immerse()
    }

    override fun onPause() {
        if (Front.activity?.get() === this) Front.activity = null
        super.onPause()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) immerse()
    }

    override fun onDestroy() {
        session?.close()
        session = null
        super.onDestroy()
    }

    /** A new session on the home view, whose engine content can end, as a crash does, and be opened again. */
    private fun open() {
        session?.close()
        val next = GeckoSession(
            GeckoSessionSettings.Builder()
                .viewportMode(GeckoSessionSettings.VIEWPORT_MODE_MOBILE)
                .build(),
        )
        next.permissionDelegate = permissions
        next.navigationDelegate = navigation
        next.contentDelegate = content
        next.progressDelegate = progress
        next.open(app.runtime)
        view.setSession(next)
        next.loadUri(app.host.homeView)
        session = next
    }

    /** Hides Android's bars: the glass shows only the home view. */
    @Suppress("DEPRECATION") // The system UI flags are Android 6's way.
    private fun immerse() {
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_FULLSCREEN or
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
            View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or
            View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
    }

    private val homeOrigin get() = app.host.homeView.substringBefore("/?")

    /** Only the home view's own pages: the engine follows no link away from them. */
    private val navigation = object : GeckoSession.NavigationDelegate {
        override fun onLoadRequest(
            session: GeckoSession,
            request: GeckoSession.NavigationDelegate.LoadRequest,
        ): GeckoResult<AllowOrDeny> =
            if (request.uri.startsWith("$homeOrigin/")) GeckoResult.allow() else GeckoResult.deny()
    }

    /**
     * What the engine asks of the device. The camera and the mics go to the home view's pages when
     * Android has granted them (at install, as the glass cannot be asked); sound may play without a
     * tap, since the glass is never tapped; nothing else is given.
     */
    private val permissions = object : GeckoSession.PermissionDelegate {
        override fun onAndroidPermissionsRequest(
            session: GeckoSession,
            permissions: Array<out String>?,
            callback: GeckoSession.PermissionDelegate.Callback,
        ) {
            val granted = permissions.orEmpty().all { checkSelfPermission(it) == android.content.pm.PackageManager.PERMISSION_GRANTED }
            if (granted) callback.grant() else callback.reject()
        }

        override fun onContentPermissionRequest(
            session: GeckoSession,
            perm: ContentPermission,
        ): GeckoResult<Int> {
            val sound = perm.permission == GeckoSession.PermissionDelegate.PERMISSION_AUTOPLAY_AUDIBLE ||
                perm.permission == GeckoSession.PermissionDelegate.PERMISSION_AUTOPLAY_INAUDIBLE
            return GeckoResult.fromValue(
                if (sound && perm.uri.startsWith("$homeOrigin/")) ContentPermission.VALUE_ALLOW else ContentPermission.VALUE_DENY,
            )
        }

        override fun onMediaPermissionRequest(
            session: GeckoSession,
            uri: String,
            video: Array<out GeckoSession.PermissionDelegate.MediaSource>?,
            audio: Array<out GeckoSession.PermissionDelegate.MediaSource>?,
            callback: GeckoSession.PermissionDelegate.MediaCallback,
        ) {
            if (!uri.startsWith("$homeOrigin/")) return callback.reject()
            callback.grant(video?.firstOrNull(), audio?.firstOrNull())
        }
    }

    /** Opens the home view again when the engine's content ends: it crashed, or Android took its memory. */
    private val content = object : GeckoSession.ContentDelegate {
        override fun onCrash(session: GeckoSession) = reopen("crashed")

        override fun onKill(session: GeckoSession) = reopen("was ended")
    }

    /** Loads the home view again a second after a load that failed, as before the host listened. */
    private val progress = object : GeckoSession.ProgressDelegate {
        override fun onPageStop(session: GeckoSession, success: Boolean) {
            if (!success) main.postDelayed({ if (session === this@MainActivity.session) session.loadUri(app.host.homeView) }, RETRY_MILLIS)
        }
    }

    private fun reopen(why: String) {
        Log.w(TAG, "the home view's content $why: opening it again")
        main.post { if (!isDestroyed) open() }
    }

    private companion object {
        const val RETRY_MILLIS = 1_000L
    }
}
