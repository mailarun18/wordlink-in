export const SocialProof = () => {
  const logos = [
    { name: "Company 1", placeholder: "Logo" },
    { name: "Company 2", placeholder: "Logo" },
    { name: "Company 3", placeholder: "Logo" },
    { name: "Company 4", placeholder: "Logo" },
    { name: "Company 5", placeholder: "Logo" },
  ];

  return (
    <section className="py-16 md:py-20 bg-muted/50">
      <div className="container mx-auto px-4 md:px-6">
        <p className="text-center text-sm font-medium text-muted-foreground uppercase tracking-wider mb-8">
          Trusted by creators worldwide
        </p>
        <div className="flex flex-wrap items-center justify-center gap-8 md:gap-12">
          {logos.map((logo, index) => (
            <div
              key={index}
              className="w-24 h-10 bg-muted rounded-lg flex items-center justify-center"
            >
              <span className="text-xs text-muted-foreground font-medium">
                {logo.placeholder}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
