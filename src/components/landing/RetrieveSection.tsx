import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";

export const RetrieveSection = () => {
  const [word1, setWord1] = useState("");
  const [word2, setWord2] = useState("");
  const [word3, setWord3] = useState("");
  const navigate = useNavigate();

  const handleRetrieve = () => {
    const combined = [word1, word2, word3].filter(Boolean).join("-");
    if (combined) {
      navigate(`/w/${combined}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleRetrieve();
    }
  };

  return (
    <div className="p-8">
      <p className="text-left text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
        Enter the 3 words
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
        <Input
          type="text"
          placeholder="First Word"
          value={word1}
          onChange={(e) => setWord1(e.target.value)}
          onKeyDown={handleKeyDown}
          className="p-4 bg-muted border-2 border-border rounded-xl text-center font-medium outline-none focus:border-secondary h-auto"
        />
        <Input
          type="text"
          placeholder="Second Word"
          value={word2}
          onChange={(e) => setWord2(e.target.value)}
          onKeyDown={handleKeyDown}
          className="p-4 bg-muted border-2 border-border rounded-xl text-center font-medium outline-none focus:border-secondary h-auto"
        />
        <Input
          type="text"
          placeholder="Third Word"
          value={word3}
          onChange={(e) => setWord3(e.target.value)}
          onKeyDown={handleKeyDown}
          className="p-4 bg-muted border-2 border-border rounded-xl text-center font-medium outline-none focus:border-secondary h-auto"
        />
      </div>
      <Button
        onClick={handleRetrieve}
        disabled={!word1 && !word2 && !word3}
        className="w-full bg-primary text-primary-foreground py-4 rounded-2xl font-bold hover:bg-primary/90 transition text-lg h-auto"
      >
        Go to Link
      </Button>
    </div>
  );
};
