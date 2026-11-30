import { siteContent } from '../data/siteContent'

export default function Skills() {
  return (
    <section className="section" id="skills" aria-labelledby="skills-title">
      <div className="page-container">
        <div className="section-heading compact-heading">
          <p className="eyebrow">02 / Skills & evidence</p>
          <h2 id="skills-title">What I have worked with</h2>
          <p>Each hands-on area points to code or a recorded run. I keep topics I have only studied separate.</p>
        </div>
        <div className="skills-columns">
          <div>
            <h3 className="column-title">Hands-on</h3>
            <ul className="skill-list">
              {siteContent.skills.practiced.map((skill) => (
                <li key={skill.name}>
                  <div><h4>{skill.name}</h4><p>{skill.detail}</p></div>
                  <a href={skill.href} target="_blank" rel="noopener noreferrer" aria-label={`View evidence for ${skill.name}`}>Evidence ↗</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="column-title">Learning next</h3>
            <ul className="skill-list learning-list">
              {siteContent.skills.learning.map((skill) => (
                <li key={skill.name}>
                  <div><h4>{skill.name}</h4><p>{skill.detail}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
