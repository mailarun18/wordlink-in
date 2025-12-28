import { Brain, Youtube, BarChart3 } from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "Memorable Sharing",
    description: "Replace ugly URLs with words people can actually remember. Perfect for podcasts, print, and verbal sharing.",
  },
  {
    icon: Youtube,
    title: "Creator Friendly",
    description: "Ideal for YouTube Shorts, TikTok bios, and Instagram. Share links in seconds without worrying about character limits.",
  },
  {
    icon: BarChart3,
    title: "Enterprise Analytics",
    description: "Track clicks, geographic data, and referral sources. Get insights that matter for your business.",
  },
];

export const FeaturesSection = () => {
  return (
    <section className="py-16 md:py-24">
      <div className="container mx-auto px-4 md:px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Why WordLink?
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            The smarter way to share links across any platform
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 md:gap-8 max-w-5xl mx-auto">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="group bg-card rounded-2xl p-6 md:p-8 border border-border hover:border-primary/50 hover:shadow-lg transition-all duration-300 animate-slide-up"
              style={{ animationDelay: `${0.1 * (index + 1)}s` }}
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-5 group-hover:bg-primary/20 transition-colors">
                <feature.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-3">
                {feature.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
