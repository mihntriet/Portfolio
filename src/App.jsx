import SiteHeader from './components/SiteHeader'
import Hero from './components/Hero'
import CaseStudy from './components/CaseStudy'
import Skills from './components/Skills'
import About from './components/About'
import Contact from './components/Contact'
import SiteFooter from './components/SiteFooter'

export default function App() {
  return (
    <div className="site-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <SiteHeader />
      <main id="main">
        <Hero />
        <CaseStudy />
        <Skills />
        <About />
        <Contact />
      </main>
      <SiteFooter />
    </div>
  )
}
