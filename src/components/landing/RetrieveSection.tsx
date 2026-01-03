import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";
import { Plus, Minus } from "lucide-react";

export const RetrieveSection = () => {
  const [words, setWords] = useState<string[]>([""]);
  const navigate = useNavigate();

  const handleRetrieve = () => {
    const combined = words.filter(Boolean).join("-");
    if (combined) {
      navigate(`/w/${combined}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleRetrieve();
    }
  };

  const handleWordChange = (index: number, value: string) => {
    const newWords = [...words];
    newWords[index] = value;
    setWords(newWords);
  };

  const addWordBox = () => {
    if (words.length < 3) {
      setWords([...words, ""]);
    }
  };

  const removeWordBox = () => {
    if (words.length > 1) {
      setWords(words.slice(0, -1));
    }
  };

  const canAdd = words.length < 3;
  const canRemove = words.length > 1;

  return (
    <div className="p-8 md:p-12 space-y-8 text-center">
      <h3 className="text-xl font-bold text-foreground">Enter your word combination</h3>
      <div className="flex gap-3 justify-center items-center">
        {words.map((word, index) => (
          <Input
            key={index}
            type="text"
            placeholder={`Word ${index + 1}`}
            value={word}
            onChange={(e) => handleWordChange(index, e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full max-w-[150px] bg-foreground/10 border border-foreground/10 rounded-xl p-5 text-center font-bold focus:border-primary outline-none h-auto placeholder:text-muted-foreground"
          />
        ))}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={canAdd ? addWordBox : removeWordBox}
          className="h-12 w-12 rounded-xl bg-foreground/10 hover:bg-foreground/20 text-foreground border border-foreground/10"
          title={canAdd ? "Add word" : "Remove word"}
        >
          {canAdd ? <Plus className="h-5 w-5" /> : <Minus className="h-5 w-5" />}
        </Button>
      </div>
      <Button
        onClick={handleRetrieve}
        disabled={!words.some(Boolean)}
        className="w-full bg-foreground text-background py-5 rounded-2xl font-black text-xl hover:bg-foreground/90 transition active:scale-95 h-auto"
      >
        GO TO DESTINATION 🚀
      </Button>
    </div>
  );
};
