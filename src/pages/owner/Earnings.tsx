import StubPage from '../../components/StubPage'

// TODO(prototype): replace this stub with the real screen. See PLAN.md.
export default function Earnings() {
  return (
    <StubPage
      journey="Owner"
      step={4}
      title="Earnings"
      mustShow={["Sample bookings and income", "Commission shown on every booking (COMMISSION_RATE, test value)", "Payout after commission"]}
    />
  )
}
