import { useState, useEffect } from "react";

const userTypes = [
  "creators",
  "influencers", 
  "small businesses",
  "athletes",
  "models",
  "monetizers",
  "health educators",
  "streamers",
  "vloggers",
  "fitness coaches",
  "ecommerce sellers",
  "retailers",
];

export const SocialProof = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % userTypes.length);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="py-20 md:py-32">
      <div className="container mx-auto px-4 md:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight">
            The only link in bio<br />
            trusted by 10K+
          </h2>
          <div className="mt-6 h-16 flex items-center justify-center">
            <span 
              key={currentIndex}
              className="text-3xl md:text-4xl lg:text-5xl font-bold text-primary animate-fade-in"
            >
              {userTypes[currentIndex]}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
