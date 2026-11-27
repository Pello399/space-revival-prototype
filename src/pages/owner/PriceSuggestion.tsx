import StubPage from '../../components/StubPage'

// TODO(prototype): replace this stub with the real screen. See PLAN.md.
export default function PriceSuggestion() {
  return (
    <StubPage
      journey="Owner"
      step={2}
      title="Suggested price"
      mustShow={["Recommended hourly and daily rates (AI price suggestions, Lead feature)", "Reasons: season (cooler months busier), demand, similar sample spaces", "Owner can accept or adjust"]}
      next={{ to: "/owner/availability", label: "Set availability" }}
    />
  )
}
