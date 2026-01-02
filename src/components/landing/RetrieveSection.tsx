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
    <div className="p-8 md:p-12 space-y-8 text-center">
      <h3 className="text-xl font-bold text-foreground">Enter your 3-word combination</h3>
      <div className="flex gap-3 justify-center">
        <Input
          type="text"
          placeholder="Word 1"
          value={word1}
          onChange={(e) => setWord1(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-1/3 bg-foreground/10 border border-foreground/10 rounded-xl p-5 text-center font-bold focus:border-primary outline-none h-auto placeholder:text-muted-foreground"
        />
        <Input
          type="text"
          placeholder="Word 2"
          value={word2}
          onChange={(e) => setWord2(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-1/3 bg-foreground/10 border border-foreground/10 rounded-xl p-5 text-center font-bold focus:border-primary outline-none h-auto placeholder:text-muted-foreground"
        />
        <Input
          type="text"
          placeholder="Word 3"
          value={word3}
          onChange={(e) => setWord3(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-1/3 bg-foreground/10 border border-foreground/10 rounded-xl p-5 text-center font-bold focus:border-primary outline-none h-auto placeholder:text-muted-foreground"
        />
      </div>
      <Button
        onClick={handleRetrieve}
        disabled={!word1 && !word2 && !word3}
        className="w-full bg-foreground text-background py-5 rounded-2xl font-black text-xl hover:bg-foreground/90 transition active:scale-95 h-auto"
      >
        GO TO DESTINATION 🚀
      </Button>
    </div>
  );
};
