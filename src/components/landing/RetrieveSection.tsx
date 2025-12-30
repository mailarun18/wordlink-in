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
    <div className="p-6 md:p-10 text-left">
      <label className="block text-primary text-sm font-bold uppercase tracking-wider mb-3">
        Enter the 3 words
      </label>
      <div className="flex flex-col md:flex-row gap-3 mb-8">
        <Input
          type="text"
          placeholder="Word 1"
          value={word1}
          onChange={(e) => setWord1(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 p-5 rounded-2xl bg-input text-foreground text-center font-bold placeholder:text-muted-foreground outline-none border-2 border-transparent focus:border-primary transition h-auto"
        />
        <Input
          type="text"
          placeholder="Word 2"
          value={word2}
          onChange={(e) => setWord2(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 p-5 rounded-2xl bg-input text-foreground text-center font-bold placeholder:text-muted-foreground outline-none border-2 border-transparent focus:border-primary transition h-auto"
        />
        <Input
          type="text"
          placeholder="Word 3"
          value={word3}
          onChange={(e) => setWord3(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 p-5 rounded-2xl bg-input text-foreground text-center font-bold placeholder:text-muted-foreground outline-none border-2 border-transparent focus:border-primary transition h-auto"
        />
      </div>
      <Button
        onClick={handleRetrieve}
        disabled={!word1 && !word2 && !word3}
        className="w-full bg-foreground text-background py-5 rounded-full font-extrabold text-lg hover:bg-foreground/90 transition transform active:scale-95 h-auto"
      >
        Find My Link 🚀
      </Button>
    </div>
  );
};