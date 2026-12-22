export function chooseInterviewTurn(session, currentIndex, score) {
  const followUps = session.feedback?.follow_ups || []
  const answered = new Set((session.answers || []).map(item => item.question_index))
  answered.add(currentIndex)
  const followIndices = new Set(followUps.map(item => item.question_index))
  const existing = followUps.find(item => item.based_on_question_index === currentIndex && !answered.has(item.question_index))
  if (existing) return { type: 'question', index: existing.question_index }
  const baseCount = session.questions.length - followIndices.size
  if (!followIndices.has(currentIndex) && !followUps.some(item => item.based_on_question_index === currentIndex)
      && followUps.length < Math.min(2, Math.ceil(baseCount / 3)) && (score < 6 || score >= 8)) {
    return { type: 'followup' }
  }
  const index = session.questions.findIndex((_, i) => !answered.has(i) && !followIndices.has(i))
  return index < 0 ? { type: 'report' } : { type: 'question', index }
}
