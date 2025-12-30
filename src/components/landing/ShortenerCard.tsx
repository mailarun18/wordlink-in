import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { WORDS } from "@/data/words";
import { WORD_LISTS, LanguageCode } from "@/data/wordLists";
import { scoreWord } from "@/lib/word-utils";
import type { User } from "@supabase/supabase-js";
import { RetrieveSection } from "./RetrieveSection";
import { LinkCounter } from "./LinkCounter";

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
      const baseList = WORD_LISTS["en" as LanguageCode] ?? WORDS;

      if (user) {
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

      const expiryDate = user
        ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const finalVisibility = user ? visibility : "public";

      const { error } = await supabase.from("word_links").insert({
        user_id: user?.id || null,
        word: candidate,
        url: normalized,
        visibility: finalVisibility,
        language: "en",
        expiry_date: expiryDate.toISOString(),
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

  return (
    <div className="px-4 pb-16">
      <LinkCounter />
      <div className="max-w-3xl mx-auto bg-card rounded-3xl shadow-2xl overflow-hidden border border-border">
        {/* Tabs */}
        <div className="flex text-lg font-bold border-b border-border bg-background/20">
          <button
            onClick={() => setActiveTab("create")}
            className={`flex-1 py-6 transition-all duration-300 ${
              activeTab === "create" ? "tab-active" : "tab-inactive hover:text-foreground"
            }`}
          >
            Create Link
          </button>
          <button
            onClick={() => setActiveTab("retrieve")}
            className={`flex-1 py-6 transition-all duration-300 ${
              activeTab === "retrieve" ? "tab-active" : "tab-inactive hover:text-foreground"
            }`}
          >
            Retrieve Link
          </button>
        </div>

        {/* Create Tab */}
        {activeTab === "create" && (
          <div className="p-6 md:p-10 text-left">
            <div className="flex items-center justify-between mb-6">
              <label className="block text-primary text-sm font-bold uppercase tracking-wider">
                Paste your long URL
              </label>
              {user && (
                <RadioGroup
                  value={visibility}
                  onValueChange={(val) => setVisibility(val as "public" | "private")}
                  className="flex gap-4"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="public" id="public" />
                    <Label htmlFor="public" className="text-sm text-muted-foreground cursor-pointer">
                      Public
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="private" id="private" />
                    <Label htmlFor="private" className="text-sm text-muted-foreground cursor-pointer">
                      Private
                    </Label>
                  </div>
                </RadioGroup>
              )}
            </div>
            <div className="flex flex-col md:flex-row gap-4">
              <Input
                type="text"
                placeholder="https://youtube.com/watch?v=very-long-id..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                className="flex-1 px-6 py-5 rounded-full bg-input text-foreground placeholder:text-muted-foreground outline-none border-2 border-transparent focus:border-primary transition text-lg h-auto"
              />
              <Button
                onClick={handleGenerate}
                disabled={loading || !url.trim()}
                className="bg-primary text-primary-foreground px-10 py-5 rounded-full font-extrabold text-lg hover:brightness-110 hover:shadow-neon transition transform active:scale-95 h-auto w-full md:w-auto"
              >
                {loading ? "Creating..." : "Generate"}
              </Button>
            </div>

            {generatedWord && (
              <div className="mt-8 p-6 bg-background/30 rounded-2xl border-2 border-primary/50 backdrop-blur-sm">
                <p className="text-muted-foreground text-sm mb-2 uppercase tracking-widest">Your new WordLink:</p>
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <span className="text-2xl md:text-3xl font-black text-foreground tracking-tight break-all">
                    wordlink.in/{generatedWord}
                  </span>
                  <Button
                    onClick={handleCopy}
                    variant="ghost"
                    className="bg-foreground/10 hover:bg-foreground/20 text-primary px-6 py-3 rounded-full font-bold transition whitespace-nowrap"
                  >
                    {copied ? "✅ Copied!" : "📋 Copy Link"}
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