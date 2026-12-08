import type { AppProps, CapabilityClient, Photo } from '@studio/bridge'
import { usePlaceZone } from '@studio/data/react'
import { jpegUrl } from '@studio/media'
import { useEffect, useRef, useState } from 'react'
import { atRest, type Browse, browse, rowsToLoad } from './library.ts'
import { Photos, ROWS_SHOWN } from './Photos.tsx'
import { libraryDate, photoDay, photoTime } from './when.ts'

/** How long what Share did stays on the screen. */
const TOAST_MS = 3000

/**
 * Photos, opened from the home view's Gallery icon (owner, 2026-12-08): the photos kept on the
 * mirror, from the phone remote and the Camera app, in the iPhone app's grid, and one at a time.
 * Share sends the open photo to the paired phones over Wi-Fi (glass.schema.json, photos.send).
 */
export default function PhotosApp({ onInput, client }: AppProps) {
  const zone = usePlaceZone()
  const { photos, loaded } = usePhotos(client)
  const [state, setState] = useState<Browse>(atRest)
  const [toast, setToast] = useState<string | null>(null)
  // The latest state and photos, for input that arrives before React draws the last.
  const latest = useRef({ state, photos, client })
  latest.current = { state, photos, client }

  useEffect(
    () =>
      onInput((input) => {
        const { state, photos, client } = latest.current
        const ids = photos.map((photo) => photo.id)
        const { next, send } = browse(state, input.action, ids, ROWS_SHOWN)
        latest.current.state = next
        setState(next)
        if (send !== null && client !== null) {
          client.photos.send(send).then(
            (phones) =>
              setToast(
                phones === 0
                  ? 'No phone is connected'
                  : phones === 1
                    ? 'Sent to your phone'
                    : `Sent to ${phones} phones`,
              ),
            (error: unknown) => {
              console.error('The photo could not be sent:', error)
              setToast('The photo could not be sent')
            },
          )
        }
      }),
    [onInput],
  )
  useEffect(() => {
    if (toast === null) return
    const timer = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])
  // A photo that arrives above the focused one moves it down: the focus follows its photo, whose
  // id is noted each time the focus moves, before the list can change under it.
  const focusedId = useRef<string | null>(null)
  useEffect(() => {
    const id = focusedId.current
    const at = id === null ? -1 : photos.findIndex((photo) => photo.id === id)
    if (at !== -1) setState((s) => (s.focus === at ? s : { ...s, focus: at }))
  }, [photos])
  // biome-ignore lint/correctness/useExhaustiveDependencies: the id is noted as the focus moves.
  useEffect(() => {
    focusedId.current = state.focus === null ? null : (photos[state.focus]?.id ?? null)
  }, [state.focus])

  const range = rowsToLoad(state.first, ROWS_SHOWN, photos.length)
  const thumbnails = useThumbnails(client, photos.slice(range.start, range.end))
  const viewing = photos.find((photo) => photo.id === state.viewing)
  const full = useFull(client, viewing?.id ?? null)
  const newest = photos[0]
  return (
    <Photos
      view={
        viewing === undefined
          ? {
              kind: 'library',
              photos,
              thumbnails,
              focus: state.focus,
              first: state.first,
              date: newest === undefined ? null : libraryDate(newest.taken, zone),
              loaded,
            }
          : {
              kind: 'viewer',
              photo: viewing,
              url: full,
              day: photoDay(viewing.taken, new Date(), zone),
              time: photoTime(viewing.taken, zone),
              shareFocused: state.share,
              toast,
            }
      }
    />
  )
}

/** Newest first, as the host lists them: by when each was taken, then the one kept last. */
const byNewest = (a: Photo, b: Photo) => (a.taken === b.taken ? 0 : a.taken < b.taken ? 1 : -1)

/**
 * The photos on the mirror, through the app's own connection: listed when it connects, and each
 * new one added as the host tells of it (PhotosEvent).
 */
function usePhotos(client: CapabilityClient | null) {
  const [list, setList] = useState<{ photos: Photo[]; loaded: boolean }>({
    photos: [],
    loaded: false,
  })
  useEffect(() => {
    if (client === null) return
    let live = true
    client.photos.list().then(
      (photos) => {
        if (live) setList({ photos, loaded: true })
      },
      (error: unknown) => console.error('The photos could not be listed:', error),
    )
    const off = client.on('photos', (photo) =>
      setList(({ photos, loaded }) => ({
        // Sorting is stable, so a photo taken at the same second as others goes first, as kept last.
        photos: [photo, ...photos.filter((p) => p.id !== photo.id)].sort(byNewest),
        loaded,
      })),
    )
    return () => {
      live = false
      off()
    }
  }, [client])
  return list
}

/**
 * The thumbnails of `wanted`, by id: each fetched once, one at a time, so a long library does not
 * swamp the host, and kept while the app is open.
 */
function useThumbnails(client: CapabilityClient | null, wanted: readonly Photo[]) {
  const [urls, setUrls] = useState<ReadonlyMap<string, string>>(new Map())
  const cache = useRef(new Map<string, string>())
  const asked = useRef(new Set<string>())
  const missing = wanted.map((photo) => photo.id).filter((id) => !asked.current.has(id))
  const key = missing.join(' ')
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for `missing`.
  useEffect(() => {
    if (client === null || missing.length === 0) return
    for (const id of missing) asked.current.add(id)
    void (async () => {
      for (const id of missing) {
        try {
          cache.current.set(id, jpegUrl(await client.photos.get(id, 'thumbnail')))
          setUrls(new Map(cache.current))
        } catch (error) {
          // Asked again when the photo comes back into view.
          asked.current.delete(id)
          console.error(`The thumbnail of photo ${id} could not be loaded:`, error)
        }
      }
    })()
  }, [client, key])
  return urls
}

/** The full picture of the photo `id`, once it has loaded; null before, and for none. */
function useFull(client: CapabilityClient | null, id: string | null) {
  const [loaded, setLoaded] = useState<{ id: string; url: string } | null>(null)
  useEffect(() => {
    if (client === null || id === null) return
    let live = true
    client.photos.get(id, 'full').then(
      (jpeg) => {
        if (live) setLoaded({ id, url: jpegUrl(jpeg) })
      },
      (error: unknown) => console.error(`Photo ${id} could not be loaded:`, error),
    )
    return () => {
      live = false
    }
  }, [client, id])
  return loaded !== null && loaded.id === id ? loaded.url : null
}
