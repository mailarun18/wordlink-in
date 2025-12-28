import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight } from "lucide-react";

export const RetrieveSection = () => {
  const [word1, setWord1] = useState("");
  const [word2, setWord2] = useState("");
  const [word3, setWord3] = useState("");

  const handleRetrieve = () => {
    const words = [word1, word2, word3].filter(Boolean).join("-");
    if (words) {
      window.location.href = `/w/${encodeURIComponent(words)}`;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleRetrieve();
  };

  return (
    <section className="py-16 md:py-24">
      <div className="container mx-auto px-4 md:px-6">
        <div className="max-w-3xl mx-auto">
          <div className="bg-card rounded-3xl p-8 md:p-12 shadow-xl">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3 text-center">
              Retrieve a Link
            </h2>
            <p className="text-foreground/70 mb-8 text-center">
              Enter the three words to get your original URL
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
              <div className="flex gap-2 w-full sm:w-auto">
                <Input
                  placeholder="first"
                  value={word1}
                  onChange={(e) => setWord1(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="h-12 rounded-full text-center font-medium w-full sm:w-32 border-0 bg-muted"
                />
                <span className="hidden sm:flex items-center text-foreground/50 font-bold">-</span>
                <Input
                  placeholder="second"
                  value={word2}
                  onChange={(e) => setWord2(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="h-12 rounded-full text-center font-medium w-full sm:w-32 border-0 bg-muted"
                />
                <span className="hidden sm:flex items-center text-foreground/50 font-bold">-</span>
                <Input
                  placeholder="third"
                  value={word3}
                  onChange={(e) => setWord3(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="h-12 rounded-full text-center font-medium w-full sm:w-32 border-0 bg-muted"
                />
              </div>
              <Button
                onClick={handleRetrieve}
                disabled={!word1 && !word2 && !word3}
                className="h-12 px-6 rounded-full bg-primary hover:bg-forest text-primary-foreground transition-all"
              >
                Go
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>

            <p className="text-sm text-foreground/60 mt-6 text-center">
              Or enter a single word if you have a premium link
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
