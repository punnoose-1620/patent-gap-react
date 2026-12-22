import Navbar from '../../components/layout/Navbar'
import HeroSection from '../../components/layout/HeroSection'
import Footer from '../../components/layout/Footer'
import OpportunitySection from '../../components/landing/OpportunitySection'
import HowItWorksSection from '../../components/landing/HowItWorksSection'
import AttorneySection from '../../components/landing/AttorneySection'
import PlatformSection from '../../components/landing/PlatformSection'
import PartnerSection from '../../components/landing/PartnerSection'
import TestimonialsCarousel from './TestimonialsCarousel'

export default function HomePage() {
  return (
    <div className="relative">
      <Navbar />
      <HeroSection />
      <OpportunitySection />
      <HowItWorksSection />
      <AttorneySection />
      <PlatformSection />
      <TestimonialsCarousel />
      <PartnerSection />
      <Footer />
    </div>
  )
}
