const music = document.getElementById('music')
const toggle = document.getElementById('music-toggle')

if (music.getAttribute('src')) {
  const firstGesture = new AbortController()

  function updateButton() {
    toggle.setAttribute('aria-pressed', String(!music.paused))
    toggle.title = music.paused ? 'Включить музыку' : 'Поставить музыку на паузу'
  }

  async function start() {
    try {
      await music.play()
      firstGesture.abort()
    } catch (error) {
      // Autoplay may be blocked until a trusted gesture. Leave the play control available.
      if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') firstGesture.abort()
    }
    updateButton()
  }

  music.addEventListener('play', updateButton)
  music.addEventListener('pause', updateButton)
  toggle.addEventListener('click', () => {
    firstGesture.abort()
    if (music.paused) start()
    else {
      music.pause()
      updateButton()
    }
  })

  function startOnGesture(event) {
    if (!event.isTrusted || toggle.contains(event.target) || event.key === 'Escape') return
    start()
  }

  for (const type of ['click', 'keydown']) {
    document.addEventListener(type, startOnGesture, { signal: firstGesture.signal })
  }
  toggle.hidden = false
  start()
}
