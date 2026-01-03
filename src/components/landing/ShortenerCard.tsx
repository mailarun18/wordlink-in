import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { WORDS } from "@/data/words";
import { WORD_LISTS, LANGUAGES, LanguageCode } from "@/data/wordLists";
import { scoreWord } from "@/lib/word-utils";
import type { User } from "@supabase/supabase-js";
import { RetrieveSection } from "./RetrieveSection";
import { ClipboardPaste, ChevronDown, ChevronUp, CalendarIcon } from "lucide-react";
import { LinkCounter } from "./LinkCounter";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ShortenerCardProps {
  user: User | null;
}

export const ShortenerCard = ({ user }: ShortenerCardProps) => {
  const [activeTab, setActiveTab] = useState<"create" | "retrieve">("create");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedWord, setGeneratedWord] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customWord, setCustomWord] = useState("");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [expiryDate, setExpiryDate] = useState<Date | undefined>(undefined);

  const normalizeUrl = (input: string): string => {
    if (!input.includes("://")) {
      return `https://${input}`;
    }
    return input;
  };

  const validateUrl = (input: string): boolean => {
    try {
      new URL(input);
      return true;
    } catch {
      return false;
    }
  };

  const findExistingByUrl = async (normalizedUrl: string): Promise<string | null> => {
    try {
      const { data, error } = await supabase.rpc("find_public_word_by_url", {
        p_url: normalizedUrl,
      });
      if (error) return null;
      return data;
    } catch {
      return null;
    }
  };

  const isWordUsed = async (word: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase.rpc("is_word_used", {
        p_word: word,
        p_visibility: "public",
        p_user_id: user?.id || null,
      });
      if (error) return false;
      return data === true;
    } catch {
      return false;
    }
  };

  const pickMemorable = async (wordList: string[]): Promise<string | null> => {
    const scored = wordList.map((word) => ({ word, score: scoreWord(word) }));
    scored.sort((a, b) => b.score - a.score);
    for (const { word } of scored) {
      const used = await isWordUsed(word);
      if (!used) return word;
    }
    return null;
  };

  const generateAnonymousWord = (wordList: string[]): string => {
    const filtered = wordList.filter((w) => !/\d/.test(w));
    const numWords = 3;
    const selectedWords: string[] = [];
    const available = [...filtered];

    for (let i = 0; i < numWords && available.length > 0; i++) {
      const randomIndex = Math.floor(Math.random() * available.length);
      selectedWords.push(available[randomIndex]);
      available.splice(randomIndex, 1);
    }

    return selectedWords.join("-");
  };

  const handleGenerate = async () => {
    if (!url.trim()) {
      toast({ title: "Missing URL", description: "Please enter a URL first." });
      return;
    }

    const normalized = normalizeUrl(url.trim());
    if (!validateUrl(normalized)) {
      toast({ title: "Invalid URL", description: "Please enter a valid URL." });
      return;
    }

    setLoading(true);

    try {
      const existing = await findExistingByUrl(normalized);
      if (existing) {
        setGeneratedWord(existing);
        toast({ title: "Found existing", description: `Reusing: ${existing}` });
        setLoading(false);
        return;
      }

      let candidate = "";
      const baseList = WORD_LISTS[language] ?? WORDS;

      // Use custom word if provided and user is logged in
      if (user && customWord.trim()) {
        const customWordTrimmed = customWord.trim().toLowerCase().replace(/\s+/g, "-");
        const used = await isWordUsed(customWordTrimmed);
        if (used) {
          toast({ title: "Word taken", description: "This word is already in use. Try another.", variant: "destructive" });
          setLoading(false);
          return;
        }
        candidate = customWordTrimmed;
      } else if (user) {
        const best = await pickMemorable(baseList);
        if (!best) {
          toast({ title: "No words available", description: "All words are taken." });
          setLoading(false);
          return;
        }
        candidate = best;
      } else {
        candidate = generateAnonymousWord(baseList);
        const used = await isWordUsed(candidate);
        if (used) {
          candidate = generateAnonymousWord(baseList);
        }
      }

      // Use custom expiry date if set, otherwise default
      const finalExpiryDate = expiryDate 
        ? expiryDate 
        : user
          ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
          : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const finalVisibility = user ? visibility : "public";

      const { error } = await supabase.from("word_links").insert({
        user_id: user?.id || null,
        word: candidate,
        url: normalized,
        visibility: finalVisibility,
        language: language,
        expiry_date: finalExpiryDate.toISOString(),
      });

      if (error) {
        toast({ title: "Error", description: error.message, variant: "destructive" });
        setLoading(false);
        return;
      }

      setGeneratedWord(candidate);
      toast({ title: "Created!", description: `Your word: ${candidate}` });
    } catch (e: any) {
      toast({ title: "Error", description: e?.message || "Please try again.", variant: "destructive" });
    }

    setLoading(false);
  };

  const handleCopy = async () => {
    if (!generatedWord) return;
    try {
      await navigator.clipboard.writeText(`wordlink.in/${generatedWord}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: "Copied!", description: "Link copied to clipboard" });
    } catch {
      toast({ title: "Copy failed", description: "Please copy manually" });
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setUrl(text);
      toast({ title: "Pasted!", description: "Link pasted from clipboard" });
    } catch {
      toast({ title: "Paste failed", description: "Please paste manually", variant: "destructive" });
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-6 pb-16">
      <LinkCounter />
      
      {/* Glass Panel Card */}
      <div className="rounded-[2rem] overflow-hidden shadow-2xl bg-foreground/5 backdrop-blur-xl border border-foreground/10">
        {/* Tabs */}
        <div className="flex bg-background/20 border-b border-foreground/10">
          <button
            onClick={() => setActiveTab("create")}
            className={`flex-1 py-6 text-lg transition-all uppercase tracking-wide ${
              activeTab === "create" 
                ? "border-b-4 border-primary text-primary font-extrabold" 
                : "border-b-4 border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Create WordLink
          </button>
          <button
            onClick={() => setActiveTab("retrieve")}
            className={`flex-1 py-6 text-lg transition-all uppercase tracking-wide ${
              activeTab === "retrieve" 
                ? "border-b-4 border-primary text-primary font-extrabold" 
                : "border-b-4 border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Retrieve Link
          </button>
        </div>

        {/* Create Tab */}
        {activeTab === "create" && (
          <div className="p-8 md:p-12 text-left space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest">
                  Destination URL
                </label>
                {user && (
                  <RadioGroup
                    value={visibility}
                    onValueChange={(val) => setVisibility(val as "public" | "private")}
                    className="flex gap-4"
                  >
                    <div className="flex items-center gap-2">
                      <RadioGroupItem value="public" id="public" />
                      <Label htmlFor="public" className="text-xs text-muted-foreground cursor-pointer uppercase">
                        Public
                      </Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <RadioGroupItem value="private" id="private" />
                      <Label htmlFor="private" className="text-xs text-muted-foreground cursor-pointer uppercase">
                        Private
                      </Label>
                    </div>
                  </RadioGroup>
                )}
              </div>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Input
                    type="text"
                    placeholder="https://paste-long-link.com/..."
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                    className="w-full bg-foreground/10 border border-foreground/10 rounded-2xl px-6 py-5 pr-14 text-lg outline-none focus:border-primary transition h-auto placeholder:text-muted-foreground"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handlePaste}
                    className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 text-muted-foreground hover:text-primary hover:bg-foreground/10 rounded-xl"
                    title="Paste from clipboard"
                  >
                    <ClipboardPaste className="h-5 w-5" />
                  </Button>
                </div>
                <Button
                  onClick={handleGenerate}
                  disabled={loading || !url.trim()}
                  className="bg-primary text-primary-foreground font-black text-lg px-10 py-5 rounded-2xl hover:brightness-110 active:scale-95 transition h-auto"
                >
                  {loading ? "CREATING..." : "GENERATE"}
                </Button>
              </div>
            </div>

            {/* Advanced Options */}
            {user && (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="flex items-center gap-2 text-xs font-black text-muted-foreground uppercase tracking-widest hover:text-primary transition"
                >
                  Advanced Options
                  {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
                
                {showAdvanced && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-foreground/5 rounded-xl border border-foreground/10">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                        Custom Word
                      </label>
                      <Input
                        type="text"
                        placeholder="my-custom-word"
                        value={customWord}
                        onChange={(e) => setCustomWord(e.target.value)}
                        className="bg-foreground/10 border border-foreground/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-primary transition h-auto placeholder:text-muted-foreground"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                        Language
                      </label>
                      <Select value={language} onValueChange={(val) => setLanguage(val as LanguageCode)}>
                        <SelectTrigger className="bg-foreground/10 border border-foreground/10 rounded-xl px-4 py-3 h-auto text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-background border border-foreground/10">
                          {LANGUAGES.map((lang) => (
                            <SelectItem key={lang.code} value={lang.code}>
                              {lang.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                        Expiry Date
                      </label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal bg-foreground/10 border border-foreground/10 rounded-xl px-4 py-3 h-auto text-sm hover:bg-foreground/15",
                              !expiryDate && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {expiryDate ? format(expiryDate, "PPP") : <span>Pick a date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 bg-background border border-foreground/10" align="start">
                          <Calendar
                            mode="single"
                            selected={expiryDate}
                            onSelect={setExpiryDate}
                            disabled={(date) => date < new Date()}
                            initialFocus
                            className={cn("p-3 pointer-events-auto")}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                )}
              </div>
            )}

            {generatedWord && (
              <div className="animate-fade-in mt-8 bg-foreground/5 border-2 border-primary/30 p-6 rounded-2xl">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                  <div>
                    <p className="text-[10px] font-black text-primary uppercase mb-1">Your new memorable link</p>
                    <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
                      wordlink.in/{generatedWord}
                    </h2>
                  </div>
                  <Button
                    onClick={handleCopy}
                    variant="ghost"
                    className={`w-full md:w-auto px-8 py-4 rounded-xl font-bold transition ${
                      copied 
                        ? "bg-primary/20 text-primary" 
                        : "bg-foreground/10 text-foreground hover:bg-foreground/20"
                    }`}
                  >
                    {copied ? "✅ COPIED" : "Copy Link"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Retrieve Tab */}
        {activeTab === "retrieve" && <RetrieveSection />}
      </div>
    </div>
  );
};
