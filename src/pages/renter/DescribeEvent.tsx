import StubPage from '../../components/StubPage'

// TODO(prototype): replace this stub with the real screen. See PLAN.md.
export default function DescribeEvent() {
  return (
    <StubPage
      journey="Renter"
      step={1}
      title="Describe your event"
      mustShow={["Event type, guest count, city, date and budget", "OR a free-text description (\"a product launch for 80 people in Khobar next month\")", "Coral button: Find my spaces (the one primary action)"]}
      next={{ to: "/matches", label: "Find my spaces" }}
    />
  )
}
