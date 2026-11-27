import StubPage from '../../components/StubPage'

// TODO(prototype): replace this stub with the real screen. See PLAN.md.
export default function Confirmation() {
  return (
    <StubPage
      journey="Renter"
      step={5}
      title="Booking confirmed"
      mustShow={["Booking summary with the price breakdown", "Next steps (permit check, setup, day-of contact)", "Coordinator contact (sample WhatsApp)"]}
      next={{ to: "/", label: "Back to home" }}
    />
  )
}
