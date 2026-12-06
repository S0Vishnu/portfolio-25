import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useExperience } from '../experience/useExperience'
import '../styles/PageTransition.css'

type PageTransitionProps = {
  children: ReactNode
}

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1]

const PageTransition = ({ children }: PageTransitionProps) => {
  const { isFlying } = useExperience()

  return (
    <motion.section
      className="page-transition"
      initial={{ opacity: 0, y: isFlying ? 0 : 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{
        opacity: 0,
        y: isFlying ? 0 : -12,
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
      }}
      transition={{ duration: 0.55, ease }}
    >
      <motion.div
        className="page-transition-overlay"
        initial={{ y: '108%' }}
        animate={{ y: '108%' }}
        exit={{ y: '-120%' }}
        transition={{ duration: 0.75, ease: [0.76, 0, 0.24, 1] }}
        aria-hidden="true"
      />
      <main className="page-transition-content">{children}</main>
    </motion.section>
  )
}

export default PageTransition
