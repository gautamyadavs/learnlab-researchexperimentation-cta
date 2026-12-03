import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { loadTs } from './helpers.mjs'

const {
  MAILING_LIST_SIGNUP_COPY,
  composeCourseAnnouncementEmail,
  normalizeSubscriberEmail,
} = loadTs('lib/mailing-list-copy.ts')

test('normalizeSubscriberEmail validates addresses and blocks CRLF header injection', () => {
  assert.equal(normalizeSubscriberEmail('  Learner.Name+1@Andrew.CMU.edu '), 'learner.name+1@andrew.cmu.edu')
  assert.equal(normalizeSubscriberEmail('invalid-email'), null)
  assert.equal(normalizeSubscriberEmail('attacker@example.com\r\nBcc: victim@example.com'), null)
  assert.equal(normalizeSubscriberEmail('spaces inside@example.com'), null)
  assert.equal(normalizeSubscriberEmail(''), null)
})

test('composeCourseAnnouncementEmail matches IRB Theoretical CTA completed example and generalizes across studies', () => {
  const cta = composeCourseAnnouncementEmail({
    learningTopic: 'Theoretical Cognitive Task Analysis',
    seatLimit: 1000,
    hasBackgroundCheck: true,
    isNativeCourse: true,
    certificateThresholdPct: 80,
    postTestQuestionCount: 10,
    hasOpenEndedPostTestItems: false,
    portalUrl: 'https://learnlab.org/researchexperimentation',
    unsubscribeUrl: 'https://learnlab.org/researchexperimentation/mailing-list/unsubscribe?token=abc123',
  })

  assert.equal(
    cta.subject,
    'New free LearnLab research course on Theoretical Cognitive Task Analysis (1,000 seats)'
  )
  assert.match(cta.text, /You asked LearnLab to let you know when a free research course opens\./)
  assert.match(
    cta.text,
    /In this online course, you’ll learn to identify the knowledge and decisions involved in performing a task\./
  )
  assert.match(cta.text, /Up to 1,000 adults may enroll\./)
  assert.match(
    cta.text,
    /You qualify for a free LearnLab certificate if you score 80% or higher on any attempt at the automatically scored, 10-question post-test, including a retake\./
  )
  assert.match(cta.text, /You receive the certificate only after you finish the study and submit the post-study survey\./)
  assert.match(cta.text, /Eligibility screening follows consent\. This course takes place on LearnLab\./)
  assert.match(cta.text, /https:\/\/learnlab\.org\/researchexperimentation\/mailing-list\/unsubscribe\?token=abc123/)
  assert.match(cta.text, /gyadav@andrew\.cmu\.edu/)

  // Generalization to AI-graded open-ended post-test items and OLI external delivery
  const openEndedOli = composeCourseAnnouncementEmail({
    learningTopic: 'Quantitative Cognitive Task Analysis',
    description: 'Learn to design and analyze a Difficulty Factors Assessment to uncover hidden learning bottlenecks.',
    seatLimit: 600,
    hasBackgroundCheck: false,
    isNativeCourse: false,
    certificateThresholdPct: 80,
    postTestQuestionCount: 10,
    hasOpenEndedPostTestItems: true,
  })
  assert.equal(
    openEndedOli.subject,
    'New free LearnLab research course on Quantitative Cognitive Task Analysis (600 seats)'
  )
  assert.match(openEndedOli.text, /automatically evaluated, 10-question post-test/)
  assert.match(openEndedOli.text, /Study activities follow consent\./)
  assert.match(openEndedOli.text, /Open Learning Initiative \(OLI\) platform/)

  // Regression: canonical study.description containing preConsentText must never leak into p1
  const withPreConsentDesc = composeCourseAnnouncementEmail({
    learningTopic: 'Worked Examples in Limits',
    description:
      'Learning topic: Worked Examples in Limits\nExpected active study time: 60 minutes\nNumber of sessions: 1\nLearning materials available for: 1 month after enrollment.',
    seatLimit: 400,
    hasBackgroundCheck: true,
    isNativeCourse: true,
  })
  assert.doesNotMatch(withPreConsentDesc.text, /Learning topic:|Expected active study time:/i)
  assert.match(
    withPreConsentDesc.text,
    /In this online course, you’ll explore core concepts and practical methods in Worked Examples in Limits\./
  )
})

test('Migration 014 keeps mailing list strictly isolated from student/participant research tables and homepage mounts optional signup', () => {
  const sql = fs.readFileSync('mysql/migrations/014_course_mailing_list.sql', 'utf8')
  assert.match(sql, /CREATE TABLE course_mailing_list_subscribers/)
  assert.match(sql, /email_sha256 char\(64\) NOT NULL UNIQUE/)
  assert.match(sql, /email_encrypted text NULL/)
  assert.doesNotMatch(
    sql,
    /REFERENCES\s+(students|participants|auth_user|study_consents)\b/i,
    'Mailing list tables must never foreign-key link to student or participant research records'
  )
  assert.match(sql, /CREATE TRIGGER course_mailing_list_broadcasts_no_delete/)
  assert.match(sql, /CREATE TRIGGER course_mailing_list_broadcasts_no_update/)

  const pageEntry = fs.readFileSync('app/page.tsx', 'utf8')
  assert.match(pageEntry, /HomeLandingContent/)
  const homepage = fs.readFileSync('components/HomeLandingContent.tsx', 'utf8')
  assert.match(homepage, /CourseMailingListSignup/)
  const signupComp = fs.readFileSync('components/CourseMailingListSignup.tsx', 'utf8')
  assert.ok(signupComp.includes('MAILING_LIST_SIGNUP_COPY'))
  assert.equal(MAILING_LIST_SIGNUP_COPY.heading, 'Sign up for our mailing list')
  assert.equal(MAILING_LIST_SIGNUP_COPY.buttonLabel, 'Subscribe')
  assert.equal(
    MAILING_LIST_SIGNUP_COPY.successMessage,
    'You’re on the list. We’ll email you when a new LearnLab research course opens.'
  )
})
