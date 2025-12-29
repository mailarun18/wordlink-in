import { Check } from "lucide-react";

const features = [
  {
    title: "Verbal Sharing",
    description: "Tell people your link over a phone call or in person.",
  },
  {
    title: "YouTube Comments",
    description: "Bypass unclickable links by sharing simple words.",
  },
  {
    title: "Clean Branding",
    description: "wordlink.in/apple-sunset looks better than a random code.",
  },
];

export const FeaturesSection = () => {
  return (
    <section id="features" className="py-20 px-8 bg-card">
      <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-16 items-center">
        <div>
          <h2 className="text-3xl font-bold mb-6 text-foreground">Why use WordLinks?</h2>
          <ul className="space-y-4 text-muted-foreground text-lg">
            {features.map((feature) => (
              <li key={feature.title} className="flex items-start">
                <Check className="text-secondary mr-3 mt-1 flex-shrink-0" size={20} />
                <span>
                  <strong className="text-foreground">{feature.title}:</strong> {feature.description}
                </span>
              </li>
            ))}
          </ul>
        </div>
        
        <div className="bg-muted p-8 rounded-3xl text-center border-2 border-dashed border-border">
          <p className="text-muted-foreground font-medium italic">
            "The best tool for my command center team. We never lose a documentation link again."
          </p>
          <p className="mt-4 font-bold text-foreground">— IT Support Manager</p>
        </div>
      </div>
    </section>
  );
};
