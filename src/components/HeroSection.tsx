import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-fashion.jpg";

const HeroSection = () => {
  return (
    <section className="relative overflow-hidden bg-secondary">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-8 items-center min-h-[500px] lg:min-h-[600px] py-12">
          {/* Content */}
          <div className="relative z-10 space-y-6 text-center lg:text-left">
            <div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium animate-fade-in"
              style={{ animationDelay: "0.1s" }}
            >
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              Cyprus's #1 Second-Hand Fashion
            </div>

            <h1
              className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight animate-fade-in"
              style={{ animationDelay: "0.2s" }}
            >
              Give Your Clothes{" "}
              <span className="text-primary">A New Home</span>
            </h1>

            <p
              className="text-lg md:text-xl text-muted-foreground max-w-lg mx-auto lg:mx-0 animate-fade-in"
              style={{ animationDelay: "0.3s" }}
            >
              Join thousands of people buying and selling preloved fashion.
              Sustainable, affordable, and stylish.
            </p>

            <div
              className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start animate-fade-in"
              style={{ animationDelay: "0.4s" }}
            >
              <Link to="/sell">
                <Button variant="hero" size="xl">
                  Start Selling
                  <ArrowRight className="w-5 h-5 ml-1" />
                </Button>
              </Link>
              <Link to="/search">
                <Button variant="outline" size="xl">
                  Browse Items
                </Button>
              </Link>
            </div>

            {/* Stats */}
            <div
              className="flex items-center justify-center lg:justify-start gap-8 pt-6 animate-fade-in"
              style={{ animationDelay: "0.5s" }}
            >
              <div>
                <p className="text-2xl md:text-3xl font-bold text-foreground">50K+</p>
                <p className="text-sm text-muted-foreground">Active Sellers</p>
              </div>
              <div className="w-px h-12 bg-border" />
              <div>
                <p className="text-2xl md:text-3xl font-bold text-foreground">200K+</p>
                <p className="text-sm text-muted-foreground">Items Listed</p>
              </div>
              <div className="w-px h-12 bg-border" />
              <div>
                <p className="text-2xl md:text-3xl font-bold text-foreground">100%</p>
                <p className="text-sm text-muted-foreground">Local</p>
              </div>
            </div>
          </div>

          {/* Image */}
          <div className="relative hidden lg:block animate-scale-in" style={{ animationDelay: "0.3s" }}>
            <div className="relative rounded-3xl overflow-hidden shadow-2xl">
              <img
                src={heroImage}
                alt="Stylish vintage clothing flat lay with denim jacket, colorful dress, sandals and straw hat"
                className="w-full h-auto object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/10 to-transparent" />
            </div>

            {/* Floating badge */}
            <div className="absolute -bottom-4 -left-4 bg-card rounded-2xl p-4 shadow-card-hover animate-slide-up" style={{ animationDelay: "0.6s" }}>
              <p className="text-sm text-muted-foreground">Last sale</p>
              <p className="text-lg font-semibold text-foreground">€35 saved</p>
              <p className="text-xs text-primary">vs. retail price</p>
            </div>
          </div>
        </div>
      </div>

      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-primary/5 to-transparent pointer-events-none" />
    </section>
  );
};

export default HeroSection;