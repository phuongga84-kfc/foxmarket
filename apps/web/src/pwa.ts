import { ui, client } from './ui'
window.addEventListener('offline', () => ui.setState({ offline: true }))
window.addEventListener('online', () => {
  ui.setState({ offline: false })
  void client.invalidateQueries()
})
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  ui.setState({
    install: () => {
      void (e as Event & { prompt: () => Promise<void> }).prompt()
      ui.setState({ install: undefined })
    },
  })
})
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  let accepted = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (accepted) location.reload()
  })
  navigator.serviceWorker
    .register('/sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      const notify = () => {
        if (reg.waiting && navigator.serviceWorker.controller)
          ui.setState({
            update: () => {
              if (
                ui.getState().busy ||
                !navigator.onLine ||
                !confirm('Tải lại để cập nhật? Hãy lưu bố cục đang chỉnh trước.')
              )
                return
              accepted = true
              reg.waiting?.postMessage({ type: 'SKIP_WAITING' })
            },
          })
      }
      notify()
      reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', notify))
      window.addEventListener('online', () => void reg.update().catch(() => {}))
    })
    .catch(() => {
      document.documentElement.dataset.pwa = 'error'
    })
}
