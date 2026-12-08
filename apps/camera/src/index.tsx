import { type AppProps, type CapabilityClient, type Photo, timestamp } from '@studio/bridge'
import { encodePhoto, jpegUrl } from '@studio/media'
import { useEffect, useRef, useState } from 'react'
import { Camera, type CameraMode, nextMode } from './Camera.tsx'

/** How long what the shutter did stays on the screen. */
const TOAST_MS = 2500

/** How long the flash stays full before it fades. */
const FLASH_MS = 120

/**
 * Camera (owner, 2026-12-08): a plain photo camera on the mirror's one front camera, in a visionOS
 * window. Left and right move between Video and Photo; it opens in Photo, where Select takes a
 * photo and keeps it in Photos. The engine captures the picture itself, and the host gives the
 * permission (glass.schema.json, CapabilityRequest); a photo crosses to the host as one file.
 */
export default function CameraApp({ onInput, client }: AppProps) {
  const [mode, setMode] = useState<CameraMode>('PHOTO')
  const { stream, problem } = useCamera(client)
  const lastPhoto = useLastPhoto(client)
  const [flash, setFlash] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const video = useRef<HTMLVideoElement | null>(null)
  const taking = useRef(false)
  // The latest mode and connection, for input that arrives before React draws the last.
  const latest = useRef({ mode, client, stream })
  latest.current = { mode, client, stream }

  useEffect(() => {
    /** Takes a photo of the picture as it is, and keeps it on the mirror. */
    const take = async (client: CapabilityClient, element: HTMLVideoElement) => {
      taking.current = true
      setFlash(true)
      setTimeout(() => setFlash(false), FLASH_MS)
      try {
        const photo = await encodePhoto(element, element.videoWidth, element.videoHeight)
        await client.photos.add({ ...photo, taken: timestamp(new Date()) })
        setToast('Saved to Photos')
      } catch (error) {
        console.error('The photo could not be kept:', error)
        setToast('The photo could not be saved')
      } finally {
        taking.current = false
      }
    }
    return onInput((input) => {
      const next = nextMode(latest.current.mode, input)
      latest.current.mode = next
      setMode(next)
      if (input.action !== 'select') return
      const { client, stream } = latest.current
      if (next === 'VIDEO') {
        setToast('Recording video is not built yet')
        return
      }
      const element = video.current
      if (client === null || stream === null || element === null || taking.current) return
      void take(client, element)
    })
  }, [onInput])
  useEffect(() => {
    if (toast === null) return
    const timer = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])
  return (
    <Camera
      mode={mode}
      stream={stream}
      problem={problem}
      videoRef={video}
      lastPhoto={lastPhoto}
      flash={flash}
      toast={toast}
    />
  )
}

/**
 * The front camera's picture, once the host allows the camera (camera.status, then
 * camera.request if it asks) and the engine opens it; or why there is none. The camera is
 * stopped when the app closes.
 */
function useCamera(client: CapabilityClient | null) {
  const [camera, setCamera] = useState<{ stream: MediaStream | null; problem: string | null }>({
    stream: null,
    problem: null,
  })
  useEffect(() => {
    if (client === null) return
    let live = true
    let stream: MediaStream | null = null
    const stop = (s: MediaStream) => {
      for (const track of s.getTracks()) track.stop()
    }
    void (async () => {
      try {
        let status = await client.camera.status()
        if (!status.available) {
          if (live) setCamera({ stream: null, problem: 'This mirror has no camera.' })
          return
        }
        if (status.permission === 'prompt') status = await client.camera.request()
        if (status.permission !== 'granted') {
          if (live)
            setCamera({ stream: null, problem: 'The camera is not allowed on this mirror.' })
          return
        }
        const opened = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        })
        if (!live) return stop(opened)
        stream = opened
        setCamera({ stream: opened, problem: null })
      } catch (error) {
        console.error('The camera could not start:', error)
        if (live) setCamera({ stream: null, problem: 'The camera is not available.' })
      }
    })()
    return () => {
      live = false
      if (stream !== null) stop(stream)
    }
  }, [client])
  return camera
}

/**
 * The newest photo's thumbnail, for the corner: the newest listed when the app connects, then
 * each photo the host tells of as it keeps it, this app's own among them.
 */
function useLastPhoto(client: CapabilityClient | null) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (client === null) return
    let live = true
    let shown: string | null = null
    const show = async (photo: Photo) => {
      shown = photo.id
      try {
        const jpeg = await client.photos.get(photo.id, 'thumbnail')
        if (live && shown === photo.id) setUrl(jpegUrl(jpeg))
      } catch (error) {
        console.error(`The thumbnail of photo ${photo.id} could not be loaded:`, error)
      }
    }
    client.photos.list().then(
      (photos) => {
        const newest = photos[0]
        if (live && shown === null && newest !== undefined) void show(newest)
      },
      (error: unknown) => console.error('The photos could not be listed:', error),
    )
    const off = client.on('photos', (photo) => void show(photo))
    return () => {
      live = false
      off()
    }
  }, [client])
  return url
}
