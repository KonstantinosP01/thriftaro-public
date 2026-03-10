import { Button } from "@/components/ui/button";
import { Camera, Banknote, Leaf, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const steps = [
  {
    icon: Camera,
    title: "Snap a Photo",
    description: "Take a quick photo of your item with your phone",
  },
  {
    icon: Banknote,
    title: "Set Your Price",
    description: "Choose your price and list in under 60 seconds",
  },
  {
    icon: Leaf,
    title: "Sell & Earn",
    description: "Get paid safely and give clothes a second life",
  },
];

const SellCTA = () => {
  return (
    <section className="py-20 bg-primary text-primary-foreground">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Turn Your Closet Into Cash
          </h2>
          <p className="text-primary-foreground/80 text-lg">
            Selling on Vintaged is free and takes less than a minute.
            Join thousands of people making money from fashion they no longer wear.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-12">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="text-center animate-fade-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="w-16 h-16 rounded-2xl bg-primary-foreground/10 backdrop-blur-sm flex items-center justify-center mx-auto mb-4">
                <step.icon className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
              <p className="text-primary-foreground/70">{step.description}</p>
            </div>
          ))}
        </div>

        <div className="text-center">
          <Link to="/sell">
            <Button
              variant="secondary"
              size="xl"
              className="bg-card text-foreground hover:bg-card/90 shadow-lg"
            >
              Start Selling Now
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default SellCTA;
