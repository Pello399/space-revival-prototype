import StubPage from '../../components/StubPage'

// TODO(prototype): replace this stub with the real screen. See PLAN.md.
export default function Matches() {
  return (
    <StubPage
      journey="Renter"
      step={2}
      title="Your matched spaces"
      mustShow={["Three to five best spaces from the sample data, ranked", "A short \"why it fits\" line for each (AI venue matching, Lead feature)", "Price from, capacity, city, Vetted / Permit-ready badges, Example badge"]}
      next={{ to: "/space/rakah-warehouse", label: "Open a space" }}
    />
  )
}
