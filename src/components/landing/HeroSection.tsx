export const HeroSection = () => {
  return (
    <section className="pt-32 md:pt-40 pb-16 md:pb-24">
      <div className="container mx-auto px-4 md:px-6 text-center">
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground mb-6 animate-fade-in">
          Links made for{" "}
          <span className="text-gradient">Humans</span>,<br />
          not Robots.
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8 animate-fade-in" style={{ animationDelay: "0.1s" }}>
          Turn long, messy URLs into memorable word sequences.
          Share links that people can actually remember.
        </p>
      </div>
    </section>
  );
};
