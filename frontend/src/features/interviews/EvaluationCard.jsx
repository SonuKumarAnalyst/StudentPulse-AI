export default function EvaluationCard({ evaluation }) {
  return <section className="mt-5 rounded-2xl border border-kiet-teal/20 bg-teal-50/40 p-4 sm:p-5" aria-label="Answer evaluation">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><p className="text-xs font-semibold uppercase tracking-wide text-kiet-teal">Answer feedback</p>
        <h3 className="mt-1 text-lg font-bold text-kiet-navy">Practice evaluation</h3></div>
      <span className="rounded-full bg-white px-3 py-1.5 text-sm font-bold text-kiet-teal">{evaluation.score}/10</span>
    </div>
    <div className="mt-3 h-2 overflow-hidden rounded-full bg-teal-100" role="meter" aria-label="Answer score" aria-valuemin={0} aria-valuemax={10} aria-valuenow={evaluation.score}>
      <div className="h-full rounded-full bg-kiet-teal" style={{ width: evaluation.score * 10 + '%' }} />
    </div>
    <p className="mt-4 text-sm leading-6 text-slate-700">{evaluation.overall_feedback}</p>
    {evaluation.behavioral_rubric ? <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {Object.entries(evaluation.behavioral_rubric).map(([key, value]) => <div key={key} className="rounded-xl bg-white p-3">
        <p className="text-xs capitalize text-slate-600">{key}</p><p className="mt-1 font-bold text-kiet-navy">{value}/10</p>
      </div>)}
    </div> : <p className="mt-3 text-sm leading-6 text-slate-700"><strong>Technical accuracy:</strong> {evaluation.technical_accuracy}</p>}
    <div className="mt-4 grid gap-3 md:grid-cols-2">
      <FeedbackList title="Mistakes to review" items={evaluation.explanation_of_mistakes} />
      <FeedbackList title="Missing concepts" items={evaluation.missing_concepts} />
      <FeedbackList title="Suggested improvements" items={evaluation.suggested_improvements} />
      <FeedbackList title="Related skills" items={evaluation.relevant_skills} />
    </div>
    <details className="mt-4 rounded-xl bg-white p-3">
      <summary className="cursor-pointer text-sm font-semibold text-kiet-teal">View improved sample answer</summary>
      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">{evaluation.improved_sample_answer}</p>
    </details>
    <p className="mt-3 text-xs text-slate-500">Educational practice guidance. This is not an official hiring assessment.</p>
  </section>
}
function FeedbackList({ title, items }) {
  if (!items?.length) return null
  return <div className="rounded-xl bg-white p-3">
    <h4 className="text-xs font-bold text-kiet-navy">{title}</h4>
    <ul className="mt-2 list-disc space-y-1 pl-4 text-sm leading-5 text-slate-700">{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
  </div>
}
