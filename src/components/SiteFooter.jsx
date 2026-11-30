import { siteContent } from '../data/siteContent'

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="page-container footer-inner">
        <p>© {new Date().getFullYear()} {siteContent.name}</p>
        <p>Built with React. Verified in CI. Deployed on EC2.</p>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  )
}
