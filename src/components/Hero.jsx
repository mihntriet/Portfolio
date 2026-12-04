import { siteContent } from '../data/siteContent'

export default function Hero() {
  return (
    <section className="hero page-container" id="top" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="eyebrow">{siteContent.role} · {siteContent.location}</p>
        <h1 id="hero-title">From a commit to a running service on EC2.</h1>
        <p className="hero-intro">
          I&apos;m Triet, an IT student at {siteContent.university}. This site is my current DevOps lab:
          GitHub Actions verifies and publishes an image, then a reviewed CD job deploys its digest to EC2 through AWS Systems Manager.
        </p>
        <div className="hero-actions">
          <a className="button button-primary" href="#work">Read the case study <span aria-hidden="true">→</span></a>
          <a className="button button-secondary" href={siteContent.resume} target="_blank" rel="noopener noreferrer">
            View CV <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
      <aside className="hero-note" aria-label="Current project status">
        <p className="note-kicker">Current project</p>
        <h2>Portfolio delivery on AWS EC2</h2>
        <p>One project, with the source code and deployment evidence available to inspect.</p>
        <dl>
          <div><dt>Pipeline</dt><dd><a href={siteContent.verifiedRun} target="_blank" rel="noopener noreferrer">Four passing jobs ↗</a></dd></div>
          <div><dt>Release</dt><dd>GHCR image digest</dd></div>
          <div><dt>Deploy</dt><dd>Reviewed CD via SSM</dd></div>
        </dl>
      </aside>
    </section>
  )
}
