import StubPage from '../../components/StubPage'

// TODO(prototype): replace this stub with the real screen. See PLAN.md.
export default function Availability() {
  return (
    <StubPage
      journey="Owner"
      step={3}
      title="Availability"
      mustShow={["Calendar where the owner opens or blocks dates", "Owner keeps control of which dates are open"]}
      next={{ to: "/owner/earnings", label: "See earnings" }}
    />
  )
}
