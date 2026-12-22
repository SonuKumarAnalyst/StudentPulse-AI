import test from 'node:test'
import assert from 'node:assert/strict'
import { chooseInterviewTurn } from './src/features/interviews/interviewConversation.js'

const session = { questions: ['One', 'Two', 'Three'], answers: [], feedback: { follow_ups: [] } }

test('requests a bounded follow-up for a weak or strong answer', () => {
  assert.deepEqual(chooseInterviewTurn(session, 0, 4), { type: 'followup' })
  assert.deepEqual(chooseInterviewTurn(session, 0, 9), { type: 'followup' })
  assert.deepEqual(chooseInterviewTurn(session, 0, 7), { type: 'question', index: 1 })
})
test('continues to the next base question after a follow-up', () => {
  const withFollowUp = { questions: [...session.questions, 'Why?'], answers: [{ question_index: 0 }],
    feedback: { follow_ups: [{ question_index: 3, based_on_question_index: 0 }] } }
  assert.deepEqual(chooseInterviewTurn(withFollowUp, 0, 4), { type: 'question', index: 3 })
  assert.deepEqual(chooseInterviewTurn(withFollowUp, 3, 4), { type: 'question', index: 1 })
})

test('finishes when all base questions are answered', () => {
  const done = { ...session, answers: [{ question_index: 0 }, { question_index: 1 }] }
  assert.deepEqual(chooseInterviewTurn(done, 2, 7), { type: 'report' })
})
