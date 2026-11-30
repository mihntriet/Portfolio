import { siteContent } from '../data/siteContent'

export default function Contact() {
  return (
    <section className="section section-contact" id="contact" aria-labelledby="contact-title">
      <div className="page-container contact-grid">
        <div>
          <p className="eyebrow">04 / Contact</p>
          <h2 id="contact-title">Get in touch</h2>
          <p>I&apos;m open to DevOps internship opportunities. Email is the best way to reach me.</p>
        </div>
        <div className="contact-links">
          <a href={`mailto:${siteContent.email}`}><span>Email</span><strong>{siteContent.email}</strong><span aria-hidden="true">↗</span></a>
          <a href={siteContent.github} target="_blank" rel="noopener noreferrer"><span>GitHub</span><strong>mihntriet</strong><span aria-hidden="true">↗</span></a>
          <a href={siteContent.linkedin} target="_blank" rel="noopener noreferrer"><span>LinkedIn</span><strong>Doan Minh Triet</strong><span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </section>
  )
}
