import StubPage from '../../components/StubPage'

// TODO(prototype): replace this stub with the real screen. See PLAN.md.
export default function Book() {
  return (
    <StubPage
      journey="Renter"
      step={4}
      title="Book"
      mustShow={["Date and hours (or full day)", "Add-ons: furniture, lighting, AV, cleaning, security", "Live price breakdown from lib/pricing.ts (space, add-ons, VAT, total)", "PDPL consent checkbox before confirming"]}
      next={{ to: "/confirmation", label: "Confirm booking" }}
    />
  )
}
