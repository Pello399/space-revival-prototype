import StubPage from '../../components/StubPage'

// TODO(prototype): replace this stub with the real screen. See PLAN.md.
export default function ListSpace() {
  return (
    <StubPage
      journey="Owner"
      step={1}
      title="List your space"
      mustShow={["Space type, location (city + district), size", "Photos (upload mock is fine), what it is available for", "\"Free photos and listing. Commission only.\""]}
      next={{ to: "/owner/price", label: "Get a suggested price" }}
    />
  )
}
