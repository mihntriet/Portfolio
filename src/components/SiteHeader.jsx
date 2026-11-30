import { siteContent } from '../data/siteContent'

const navigation = [
  { href: '#work', label: 'Work' },
  { href: '#skills', label: 'Skills' },
  { href: '#about', label: 'About' },
  { href: '#contact', label: 'Contact' },
]

export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="page-container header-inner">
        <a className="wordmark" href="#top" aria-label={`${siteContent.name}, back to top`}>
          {siteContent.name}
        </a>
        <nav className="site-nav" aria-label="Main navigation">
          {navigation.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}
        </nav>
        <a className="header-resume" href={siteContent.resume} target="_blank" rel="noopener noreferrer">
          View CV <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  )
}
