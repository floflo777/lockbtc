import './style.css'
import { initApp } from './app'
import { renderHowPage } from './pages/how'
import { renderVerifyPage } from './pages/verify'

// Simple client-side router
function router() {
  const path = window.location.pathname

  if (path === '/how') {
    renderHowPage()
  } else if (path === '/verify') {
    renderVerifyPage()
  } else {
    initApp()
  }
}

// Handle navigation
window.addEventListener('popstate', router)

// Handle link clicks
document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement
  const anchor = target.closest('a')

  if (anchor && anchor.getAttribute('href')?.startsWith('/')) {
    e.preventDefault()
    const href = anchor.getAttribute('href')!
    window.history.pushState({}, '', href)
    router()
  }
})

// Initial render
router()
