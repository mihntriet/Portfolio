import { siteContent } from '../data/siteContent'

export default function About() {
  return (
    <section className="section section-about" id="about" aria-labelledby="about-title">
      <div className="page-container about-grid">
        <div>
          <p className="eyebrow">03 / About</p>
          <h2 id="about-title">A student building practical infrastructure experience.</h2>
        </div>
        <div className="about-copy">
          <p>
            I study Information Technology at {siteContent.university}. My current work focuses on Linux,
            containers, automation, and making deployments repeatable.
          </p>
          <p>
            I document the result of each lab, including what passed and what is still unfinished.
            I completed a separate Terraform EC2 lifecycle lab; this site&apos;s EC2 was set up manually.
            Kubernetes remains a theory-only learning goal.
          </p>
          <a className="text-link" href={siteContent.resume} target="_blank" rel="noopener noreferrer">Read my CV ↗</a>
        </div>
      </div>
    </section>
  )
}
