/** Required on every sample space, owner and review (handoff: "Label them clearly as examples"). */
export default function ExampleBadge({ label = 'Example' }: { label?: string }) {
  return <span className="badge-example" title="Sample data for the alpha prototype">{label}</span>
}
