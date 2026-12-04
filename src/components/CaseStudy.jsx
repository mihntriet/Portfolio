import { siteContent } from '../data/siteContent'

const { project } = siteContent

export default function CaseStudy() {
  return (
    <section className="section section-work" id="work" aria-labelledby="work-title">
      <div className="page-container">
        <div className="section-heading">
          <p className="eyebrow">01 / Selected work</p>
          <h2 id="work-title">{project.title}</h2>
          <p>{project.summary}</p>
        </div>

        <div className="case-links" aria-label="Project links">
          <a href={siteContent.repository} target="_blank" rel="noopener noreferrer">Source repository ↗</a>
          <a href={siteContent.caseStudy} target="_blank" rel="noopener noreferrer">Full deployment case study ↗</a>
          <a href={siteContent.verifiedRun} target="_blank" rel="noopener noreferrer">GitHub Actions run ↗</a>
        </div>

        <div className="case-grid">
          <div>
            <h3 className="column-title">Delivery path</h3>
            <ol className="process-list">
              {project.stages.map((stage, index) => (
                <li key={stage.name}>
                  <span className="process-number">{String(index + 1).padStart(2, '0')}</span>
                  <div><h4>{stage.name}</h4><p>{stage.detail}</p></div>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3 className="column-title">Recorded evidence</h3>
            <div className="evidence-list">
              {project.evidence.map((item) => (
                <div className="evidence-item" key={item.value}>
                  <p className="evidence-value">{item.value}</p>
                  <p>{item.label}</p>
                  <a href={item.href} target="_blank" rel="noopener noreferrer">{item.linkText} ↗</a>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="case-footer">
          <div className="tech-list" aria-label="Technologies used">
            {project.technologies.map((technology) => <span key={technology}>{technology}</span>)}
          </div>
          <p><strong>Current limits.</strong> {project.limits}</p>
        </div>

        <article className="lab-summary" aria-labelledby="terraform-lab-title">
          <div>
            <p className="eyebrow">Infrastructure lab</p>
            <h3 id="terraform-lab-title">{siteContent.terraformLab.title}</h3>
            <p>{siteContent.terraformLab.summary}</p>
            <p className="lab-result">{siteContent.terraformLab.result}</p>
          </div>
          <a href={siteContent.terraformCaseStudy} target="_blank" rel="noopener noreferrer">Read the Terraform case study ↗</a>
        </article>
      </div>
    </section>
  )
}
