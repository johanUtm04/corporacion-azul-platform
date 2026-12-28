import HomeHero from '../../features/corporate/HomeHero'
import FeaturedBrands from '../../features/brands/FeaturedBrands'
import ContactCTA from '../../features/contact/ContactCTA'
import BrandDivider from '../../components/ui/BrandDivider/BrandDivider'

export default function HomePage() {
  return (
    <>
      <HomeHero />
      <BrandDivider variant="seam" />
      <FeaturedBrands />
      <ContactCTA />
    </>
  )
}