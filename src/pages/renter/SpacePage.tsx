import StubPage from '../../components/StubPage'

// TODO(prototype): replace this stub with the real screen. See PLAN.md.
export default function SpacePage() {
  return (
    <StubPage
      journey="Renter"
      step={3}
      title="Space page"
      mustShow={["Photos, capacity, size, hourly and daily price in SAR", "\"Vetted\" and \"Permit-ready\" badges, Example badge", "Event preview of the raw space set up for this event, labelled \"Concept preview, not a photo\" (Lead feature)", "Likely permit steps, with \"The team confirms permits; this is not final advice\""]}
      next={{ to: "/book/rakah-warehouse", label: "Book this space" }}
    />
  )
}
