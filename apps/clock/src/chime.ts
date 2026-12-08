/**
 * The timer's chime: two rising notes each second, made in the engine (Web Audio, no sound file),
 * until the returned function stops it or a minute passes. Where the engine has no Web Audio it is
 * silent. GeckoView may hold back sound a page starts without a touch; the host allows it there
 * (Phase 2).
 */
export function startChime(): () => void {
  const Context = (globalThis as { AudioContext?: typeof AudioContext }).AudioContext
  if (Context === undefined) return () => {}
  const audio = new Context()
  const notes: ReadonlyArray<readonly [delay: number, frequency: number]> = [
    [0, 880],
    [0.18, 1175],
  ]
  const ring = () => {
    const at = audio.currentTime
    for (const [delay, frequency] of notes) {
      const tone = audio.createOscillator()
      const volume = audio.createGain()
      tone.frequency.value = frequency
      volume.gain.setValueAtTime(0.0001, at + delay)
      volume.gain.exponentialRampToValueAtTime(0.3, at + delay + 0.02)
      volume.gain.exponentialRampToValueAtTime(0.0001, at + delay + 0.16)
      tone.connect(volume).connect(audio.destination)
      tone.start(at + delay)
      tone.stop(at + delay + 0.17)
    }
  }
  ring()
  const repeat = setInterval(ring, 1000)
  const limit = setTimeout(stop, 60_000)
  let stopped = false
  function stop() {
    if (stopped) return
    stopped = true
    clearInterval(repeat)
    clearTimeout(limit)
    void audio.close()
  }
  return stop
}
