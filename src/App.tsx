import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom'
import { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ExperienceProvider } from './experience/Experience'

const Home = lazy(() => import('./pages/Home'))
const Works = lazy(() => import('./pages/Works'))
const Project = lazy(() => import('./pages/Works/Project'))
const ChapterPage = lazy(() => import('./pages/Works/Chapter'))
const NotFound = lazy(() => import('./pages/NotFound'))
import './styles/App.css'
import Cursor from './components/Cursor'
import Footer from './components/Footer'
import PageTransition from './components/PageTransition'
import FixedContents from './components/FixedContents'
import ErrorBoundary from './components/ErrorBoundary'
import { APP_CONFIG, ANIMATION_DURATION } from './constants'

const AnimatedRouter = () => {
  const location = useLocation()
  const [copied, setCopied] = useState(false)

  // Reset scroll to top when route changes
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  const handleContactClick = async (e: React.MouseEvent) => {
    e.preventDefault()
    const email = APP_CONFIG.CONTACT_EMAIL
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
      setTimeout(() => {
        setCopied(false)
      }, ANIMATION_DURATION.COPY_FEEDBACK)
    } catch (err) {
      console.error('Failed to copy email:', err)
    }
  }

  return (
    <>
      <FixedContents />
      <nav>
        <Link to="/">Home</Link> | <Link to="/works">Works</Link> |{' '}
        <button 
          className="contact-me-btn" 
          onClick={handleContactClick}
          aria-label="Copy email to clipboard"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={copied ? 'copied' : 'contact'}
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 5 }}
              transition={{ duration: 0.2 }}
            >
              {copied ? 'Email Copied!' : 'Contact Me'}
            </motion.span>
          </AnimatePresence>
        </button>
      </nav>
      <div className="page-stage">
        <AnimatePresence mode="popLayout" initial={false}>
          <PageTransition key={location.pathname}>
            <Suspense fallback={null}>
              <Routes location={location}>
                <Route path="/" element={<Home />} />
                <Route path="/works" element={<Works />} />
                <Route path="/works/:project" element={<Project />} />
                <Route path="/works/:project/:chapter" element={<ChapterPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </PageTransition>
        </AnimatePresence>
      </div>
    </>
  )
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ExperienceProvider>
          <Cursor />
          <AnimatedRouter />
        </ExperienceProvider>
      </BrowserRouter>
      <Footer />
    </ErrorBoundary>
  )
}

export default App
