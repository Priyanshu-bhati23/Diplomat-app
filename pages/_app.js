import '../styles/globals.css'
import '../styles/anim.css'
import ErrorBoundary from '../components/ErrorBoundary'
import { useEffect } from 'react'

export default function App({ Component, pageProps }) {
  useEffect(() => {
    // Suppress MetaMask / browser extension errors from hijacking Next.js overlay
    const handleRejection = (event) => {
      const msg = event?.reason?.message || ''
      if (
        msg.includes('MetaMask') ||
        msg.includes('chrome-extension') ||
        msg.includes('ethereum') ||
        msg.includes('Failed to connect') ||
        msg.includes('web3')
      ) {
        event.preventDefault()
        return false
      }
    }
    const handleError = (event) => {
      const msg = event?.message || ''
      if (
        msg.includes('MetaMask') ||
        msg.includes('chrome-extension') ||
        msg.includes('ethereum') ||
        msg.includes('Failed to connect')
      ) {
        event.preventDefault()
        return false
      }
    }
    window.addEventListener('unhandledrejection', handleRejection)
    window.addEventListener('error', handleError)
    return () => {
      window.removeEventListener('unhandledrejection', handleRejection)
      window.removeEventListener('error', handleError)
    }
  }, [])

  return (
    <ErrorBoundary>
      <Component {...pageProps} />
    </ErrorBoundary>
  )
}
