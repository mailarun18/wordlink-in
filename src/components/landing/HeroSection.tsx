export const HeroSection = () => {
  return (
    <section className="pt-32 md:pt-44 pb-8 md:pb-12">
      <div className="container mx-auto px-4 md:px-6">
        <div className="max-w-4xl">
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-foreground mb-6 animate-fade-in leading-[1.1]" style={{ fontStyle: 'italic' }}>
            A link in bio<br />
            built for you.
          </h1>
          <p className="text-lg md:text-xl text-foreground/80 max-w-2xl mb-2 animate-fade-in" style={{ animationDelay: "0.1s" }}>
            Join creators using WordLink for their link in bio. One memorable word 
            to share everything from your Instagram, TikTok, Twitter, YouTube and other social profiles.
          </p>
        </div>
      </div>
    </section>
  );
};
