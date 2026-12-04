import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { siteContent } from '../src/data/siteContent.js'

test('project evidence links resolve to this repository', () => {
  const repository = new URL(siteContent.repository)
  assert.equal(repository.hostname, 'github.com')
  assert.equal(repository.pathname, '/mihntriet/Portfolio')

  for (const item of siteContent.project.evidence) {
    assert.ok(item.value && item.label && item.href)
    assert.ok(item.href.startsWith(`${siteContent.repository}/`))
  }
})

test('hands-on skills have evidence and learning goals stay separate', () => {
  const practiced = new Set(siteContent.skills.practiced.map((skill) => skill.name))
  const learning = new Set(siteContent.skills.learning.map((skill) => skill.name))

  for (const skill of siteContent.skills.practiced) {
    assert.ok(skill.href?.startsWith(`${siteContent.repository}/`), `${skill.name} needs evidence`)
  }
  assert.ok(practiced.has('Terraform'))
  assert.ok(learning.has('Kubernetes'))
  for (const skill of practiced) assert.ok(!learning.has(skill), `${skill} appears in both groups`)
})

test('the CV linked from the page is a real PDF in public assets', () => {
  assert.match(siteContent.resume, /^\/[\w-]+\.pdf$/)
  const document = readFileSync(new URL(`../public${siteContent.resume}`, import.meta.url))
  assert.equal(document.subarray(0, 5).toString(), '%PDF-')
})
