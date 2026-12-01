import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { getCoursePackage } from '../lib/courses/registry'
import {
  buildAllowedCatalogSets,
  clampDataShopText,
  formatDataShopLearnerInput,
  serializeDataShopTutorMessageXmlV4,
} from '../lib/courses/datashop-xml'

function validateAgainstLocalXsdIfAvailable(xml: string) {
  const xsdPath = '/tmp/cta_research/tutor_message_v4.xsd'
  if (!fs.existsSync(xsdPath)) return
  const tmpXml = path.join(os.tmpdir(), `datashop-v4-check-${process.pid}-${Date.now()}.xml`)
  fs.writeFileSync(tmpXml, xml, 'utf8')
  try {
    execFileSync('xmllint', ['--noout', '--schema', xsdPath, tmpXml], { stdio: 'pipe' })
  } finally {
    fs.rmSync(tmpXml, { force: true })
  }
}

test('DataShop XML v4 serializer matches OLI Torus tutor_message_v4.xsd structure and chunk_0.xml conventions', () => {
  const pkg = getCoursePackage('theoretical_cta_v1')!
  assert.ok(pkg)
  const { allowedActivityIds, allowedSkillLabels } = buildAllowedCatalogSets(pkg)

  const xml = serializeDataShopTutorMessageXmlV4(
    [
      // Multi-attempt tutor item (T01 attempt 1 wrong -> attempt 2 right share context_message_id)
      {
        userId: 'Stu_01a2b3c4d5',
        occurredAt: '2026-11-23T18:10:05.123000Z',
        containerLabel: 'Active Emphasis',
        pageLabel: 'Topic 1: Build a Task Model (Guided Practice)',
        activityId: 'T01',
        partId: '1',
        activitySubtype: 'oli_multiple_choice',
        tutorFlag: 'tutor',
        contextMessageId: 'T01-part1-AbCdEf12',
        transactionId: 'T01-part1-Tx000001',
        attemptNumberOnItem: 1,
        learnerInputText: 'A general list of statistics concepts',
        isCorrect: false,
        feedbackShownText: 'Not quite. Focus on a concrete performance task.',
        kcLabels: pkg.activities.T01.kcLabels,
      },
      {
        userId: 'Stu_01a2b3c4d5',
        occurredAt: '2026-11-23T18:10:19.450000Z',
        containerLabel: 'Active Emphasis',
        pageLabel: 'Topic 1: Build a Task Model (Guided Practice)',
        activityId: 'T01',
        partId: '1',
        activitySubtype: 'oli_multiple_choice',
        tutorFlag: 'tutor',
        contextMessageId: 'T01-part1-AbCdEf12',
        transactionId: 'T01-part1-Tx000002',
        attemptNumberOnItem: 2,
        learnerInputText: 'A specific task with explicit initial & goal states',
        isCorrect: true,
        feedbackShownText: 'Correct. Task endpoints anchor the CTA.',
        kcLabels: pkg.activities.T01.kcLabels,
      },
      // Ordering activity T04
      {
        userId: 'Stu_01a2b3c4d5',
        occurredAt: '2026-11-23T18:12:00.000000Z',
        containerLabel: 'Active Emphasis',
        pageLabel: 'Topic 1: Build a Task Model (Guided Practice)',
        activityId: 'T04',
        partId: '1',
        activitySubtype: 'oli_ordering',
        tutorFlag: 'tutor',
        contextMessageId: 'T04-part1-OrdCtx01',
        transactionId: 'T04-part1-OrdTx001',
        attemptNumberOnItem: 1,
        learnerInputText: 'Step 1 → Step 2 → Step 3',
        isCorrect: true,
        feedbackShownText: 'Correct sequence.',
        kcLabels: pkg.activities.T04.kcLabels,
      },
      // Quiz test item (CTA-Q01A)
      {
        userId: 'Stu_01a2b3c4d5',
        occurredAt: '2026-11-23T18:25:44.000000Z',
        containerLabel: 'Active Emphasis (Guided Practice + Optional Video Review)',
        pageLabel: 'Quiz (Form A, Attempt 1)',
        activityId: 'CTA-Q01A',
        partId: '1',
        activitySubtype: 'oli_multiple_choice',
        tutorFlag: 'test',
        contextMessageId: 'CTA-Q01A-part1-QzCtx001',
        transactionId: 'CTA-Q01A-part1-QzTx0001',
        attemptNumberOnItem: 1,
        learnerInputText: 'Written numeral presented → the whole number named aloud',
        isCorrect: true,
        feedbackShownText: 'Correct.',
        kcLabels: pkg.activities['CTA-Q01A'].kcLabels,
      },
    ],
    {
      datasetName: pkg.datasetName,
      includeCustomFields: false,
      allowedActivityIds,
      allowedSkillLabels,
    }
  )

  validateAgainstLocalXsdIfAvailable(xml)

  // Verify XML header & root element match tutor_message_v4.xsd
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/)
  assert.match(
    xml,
    /<tutor_related_message_sequence version_number="4" xmlns:xsi="http:\/\/www\.w3\.org\/2001\/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http:\/\/pslcdatashop\.org\/dtd\/tutor_message_v4\.xsd">/
  )
  assert.match(xml, /<\/tutor_related_message_sequence>\s*$/)

  // 3 distinct problems -> 3 START_PROBLEM context_messages, 4 tool_messages, 4 tutor_messages
  assert.equal((xml.match(/<context_message /g) ?? []).length, 3)
  assert.equal((xml.match(/<tool_message /g) ?? []).length, 4)
  assert.equal((xml.match(/<tutor_message /g) ?? []).length, 4)

  // Verify tutorFlag="tutor" on practice/formative and tutorFlag="test" on quiz
  assert.match(xml, /<problem tutorFlag="tutor"><name>Activity T01, Part 1<\/name><\/problem>/)
  assert.match(xml, /<problem tutorFlag="test"><name>Activity CTA-Q01A, Part 1<\/name><\/problem>/)

  // Verify Ordering submission vs Multiple choice submission
  assert.match(xml, /<action>Multiple choice submission<\/action>/)
  assert.match(xml, /<action>Ordering submission<\/action>/)

  // Verify XML escaping (& -> &amp;) and GMT formatting
  assert.match(xml, /initial &amp; goal states/)
  assert.match(xml, /<time>2026-11-23 18:10:05\.123<\/time><time_zone>GMT<\/time_zone>/)
  assert.match(xml, /<session_id>2026-11-23-Stu_01a2b3c4d5<\/session_id>/)

  // If reference chunk_0.xml is present in /tmp, verify exact tag-vocabulary parity
  if (fs.existsSync('/tmp/sample_datashop_chunk_0.xml')) {
    const refXml = fs.readFileSync('/tmp/sample_datashop_chunk_0.xml', 'utf8')
    const extractTagNames = (s: string) =>
      new Set([...s.matchAll(/<\/?([a-zA-Z_][a-zA-Z0-9_]*)/g)].map(m => m[1]))
    assert.deepEqual(extractTagNames(xml), extractTagNames(refXml))
  }

  // Verify allowlist blocks unreviewed activity IDs or skill strings (preventing PII leakage)
  assert.throws(
    () =>
      serializeDataShopTutorMessageXmlV4(
        [
          {
            userId: 'Stu_01a2b3c4d5',
            occurredAt: '2026-11-23T18:10:05Z',
            containerLabel: 'Active Emphasis',
            pageLabel: 'Page',
            activityId: 'learner@example.edu',
            partId: '1',
            activitySubtype: 'oli_multiple_choice',
            tutorFlag: 'tutor',
            contextMessageId: 'ctx',
            transactionId: 'tx',
            attemptNumberOnItem: 1,
            learnerInputText: 'x',
            isCorrect: false,
            feedbackShownText: 'y',
            kcLabels: [],
          },
        ],
        {
          datasetName: pkg.datasetName,
          allowedActivityIds,
          allowedSkillLabels,
        }
      ),
    /Unrecognized activity identifier blocked/
  )
})

test('DataShop XML v4 serializer produces XSD-valid output for empty studies and clamps >255-char <input> elements', () => {
  const pkg = getCoursePackage('theoretical_cta_v1')!
  const { allowedActivityIds, allowedSkillLabels } = buildAllowedCatalogSets(pkg)

  // 1. Empty study (0 interactions) must satisfy minOccurs="1" without creating student transactions
  const emptyXml = serializeDataShopTutorMessageXmlV4([], {
    datasetName: pkg.datasetName,
    includeCustomFields: true,
    allowedActivityIds,
    allowedSkillLabels,
  })
  assert.match(emptyXml, /<message><property name="dataset"><entry>theoretical_cta_emphasis_study_v1<\/entry><\/property><property name="status"><entry>0 participant interactions recorded<\/entry><\/property><\/message>/)
  assert.equal((emptyXml.match(/<context_message /g) ?? []).length, 0)
  assert.equal((emptyXml.match(/<tool_message /g) ?? []).length, 0)
  validateAgainstLocalXsdIfAvailable(emptyXml)

  // 2. 7-step ordering input (>255 chars) & multi-paragraph feedback (>500 chars)
  const longOrdering =
    'Translate the question into statistical terms → Identify relevant variables → Characterize the problem (including variable types) → Select an appropriate analysis → Conduct the analysis → Interpret the results → Evaluate the evidence relative to the question'
  assert.ok(longOrdering.length > 255)
  const compactOrdering = formatDataShopLearnerInput(longOrdering, 'oli_ordering')
  assert.ok(compactOrdering.length <= 255)
  assert.equal(compactOrdering.split(' → ').length, 7, 'All 7 ordered positions are preserved')

  const longFeedback =
    'The proposed flow is: Translate the question into statistical terms → Identify relevant variables → Characterize the problem (including variable types) → Select an appropriate analysis → Conduct the analysis → Interpret the results → Evaluate the evidence relative to the question. Selecting an analysis, conducting it, interpreting its result, and judging evidential support are separate subgoals.'
  assert.ok(longFeedback.length > 350)
  assert.ok(clampDataShopText(longFeedback, 255).length <= 255)

  const populatedXml = serializeDataShopTutorMessageXmlV4(
    [
      {
        userId: 'Stu_3c15f47b45',
        occurredAt: '2026-11-24T21:34:49Z',
        containerLabel: 'Active Emphasis',
        pageLabel: 'Topic 1: Build a Task Model',
        activityId: 'T04',
        partId: '1',
        activitySubtype: 'oli_ordering',
        tutorFlag: 'tutor',
        contextMessageId: 'T04-part1-ezLtZDhe',
        transactionId: 'T04-part1-PfKbcToN',
        attemptNumberOnItem: 1,
        learnerInputText: longOrdering,
        isCorrect: true,
        feedbackShownText: longFeedback,
        kcLabels: pkg.activities.T04.kcLabels,
        conditionVariant: 'active_emphasis',
        routeKind: 'a1',
      },
    ],
    {
      datasetName: pkg.datasetName,
      includeCustomFields: true,
      allowedActivityIds,
      allowedSkillLabels,
    }
  )

  for (const m of populatedXml.matchAll(/<input>([\s\S]*?)<\/input>/g)) {
    const unescaped = m[1]
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&amp;/g, '&')
    assert.ok(unescaped.length <= 255, `<input> exceeded 255 chars (${unescaped.length}): ${unescaped}`)
  }
  assert.match(populatedXml, /<tutor_advice>The proposed flow is:/)
  validateAgainstLocalXsdIfAvailable(populatedXml)
})

