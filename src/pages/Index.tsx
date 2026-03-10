import Header from "@/components/Header";
import CategoryFilterBar from "@/components/CategoryFilterBar";
import HeroSection from "@/components/HeroSection";
import CategorySection from "@/components/CategorySection";
import FeaturedProducts from "@/components/FeaturedProducts";
import SellCTA from "@/components/SellCTA";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <CategoryFilterBar />
      <main className="overflow-visible">
        <HeroSection />
        <CategorySection />
        <FeaturedProducts />
        <SellCTA />
      </main>
      <Footer />
    </div>
  );
};

export default Index;

