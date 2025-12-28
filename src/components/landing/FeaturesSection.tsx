import { Palette, Share2, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: Palette,
    title: "Create and customize your WordLink in minutes",
    description: "Connect all your content across social media, websites, stores and more in one link. Customize every detail to match your brand and drive more clicks.",
    cta: "Get started for free",
  },
  {
    icon: Share2,
    title: "Share your WordLink anywhere you like!",
    description: "Add your unique WordLink URL to all the platforms and places you find your audience. Then use your QR code to drive your offline traffic back to your link.",
    cta: "Get started for free",
  },
  {
    icon: BarChart3,
    title: "Analyze your audience and keep them engaged",
    description: "Track your engagement over time, monitor revenue and learn what's converting your audience. Make informed updates on the fly to keep them coming back.",
    cta: "Get started for free",
  },
];

export const FeaturesSection = () => {
  return (
    <section className="py-16 md:py-24">
      <div className="container mx-auto px-4 md:px-6">
        <div className="space-y-16 md:space-y-24">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className={`flex flex-col ${index % 2 === 1 ? 'md:flex-row-reverse' : 'md:flex-row'} gap-8 md:gap-16 items-center`}
            >
              {/* Text content */}
              <div className="flex-1 space-y-6">
                <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground leading-tight">
                  {feature.title}
                </h2>
                <p className="text-lg text-foreground/80 max-w-lg">
                  {feature.description}
                </p>
                <Button
                  className="rounded-full px-8 py-6 text-base font-semibold bg-primary hover:bg-forest text-primary-foreground"
                  onClick={() => (window.location.href = "/auth")}
                >
                  {feature.cta}
                </Button>
              </div>
              
              {/* Image placeholder - rounded card */}
              <div className="flex-1 w-full">
                <div className="aspect-[4/3] bg-card rounded-3xl shadow-xl flex items-center justify-center overflow-hidden">
                  <div className="w-24 h-24 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <feature.icon className="w-12 h-12 text-primary" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
