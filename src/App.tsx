import { Navigate, Route, Routes } from 'react-router-dom'
import BrandSplash from './components/BrandSplash'
import Layout from './components/Layout'
import Assistant from './pages/Assistant'
import Privacy from './pages/Privacy'
import Home from './pages/Home'
import { LabIndex, LabOption } from './pages/lab/Lab'
import Availability from './pages/owner/Availability'
import Earnings from './pages/owner/Earnings'
import ListSpace from './pages/owner/ListSpace'
import ListingLive from './pages/owner/ListingLive'
import PayoutsAgreement from './pages/owner/PayoutsAgreement'
import PriceSuggestion from './pages/owner/PriceSuggestion'
import VerifyOwner from './pages/owner/VerifyOwner'
import Book from './pages/renter/Book'
import Confirmation from './pages/renter/Confirmation'
import DescribeEvent from './pages/renter/DescribeEvent'
import Matches from './pages/renter/Matches'
import OwnerProfile from './pages/renter/OwnerProfile'
import SpacePage from './pages/renter/SpacePage'
import TourPage from './pages/tour/TourPage'

/**
 * Route map. Renter journey (Must): /find → /matches → /space/:id → /book/:id → /confirmation
 * Owner journey (Should): /owner/list → /owner/price → /owner/availability → /owner/earnings
 */
export default function App() {
  return (
    <>
      <BrandSplash />
      <Routes>
      <Route path="space/:id/tour" element={<TourPage />} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="find" element={<DescribeEvent />} />
        <Route path="matches" element={<Matches />} />
        <Route path="space/:id" element={<SpacePage />} />
        <Route path="owners/:id" element={<OwnerProfile />} />
        <Route path="book/:id" element={<Book />} />
        <Route path="confirmation" element={<Confirmation />} />
        <Route path="owner" element={<Navigate to="/owner/list" replace />} />
        <Route path="owner/list" element={<ListSpace />} />
        <Route path="owner/verify" element={<VerifyOwner />} />
        <Route path="owner/price" element={<PriceSuggestion />} />
        <Route path="owner/availability" element={<Availability />} />
        <Route path="owner/earnings" element={<Earnings />} />
        <Route path="owner/payouts" element={<PayoutsAgreement />} />
        <Route path="owner/live" element={<ListingLive />} />
        <Route path="assistant" element={<Assistant />} />
        <Route path="privacy" element={<Privacy />} />
        {/* Hidden design lab: options awaiting the user's pick. Never linked from the app. */}
        <Route path="lab" element={<LabIndex />} />
        <Route path="lab/:screen/:option" element={<LabOption />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </>
  )
}
