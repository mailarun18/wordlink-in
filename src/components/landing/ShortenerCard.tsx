import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Copy, Check, Loader2, ArrowRight } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { WORDS } from "@/data/words";
import { WORD_LISTS, LanguageCode } from "@/data/wordLists";
import { scoreWord } from "@/lib/word-utils";
import type { User } from "@supabase/supabase-js";

interface ShortenerCardProps {
  user: User | null;
}

export const ShortenerCard = ({ user }: ShortenerCardProps) => {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedWords, setGeneratedWords] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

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
        setGeneratedWords(existing);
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

      const { error } = await supabase.from("word_links").insert({
        user_id: user?.id || null,
        word: candidate,
        url: normalized,
        visibility: "public",
        language: "en",
        expiry_date: expiryDate.toISOString(),
      });

      if (error) {
        toast({ title: "Error", description: error.message, variant: "destructive" });
        setLoading(false);
        return;
      }

      setGeneratedWords(candidate);
      toast({ title: "Created!", description: `Your word: ${candidate}` });
    } catch (e: any) {
      toast({ title: "Error", description: e?.message || "Please try again.", variant: "destructive" });
    }

    setLoading(false);
  };

  const handleCopy = async () => {
    if (!generatedWords) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/w/${generatedWords}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: "Copied!", description: "Link copied to clipboard" });
    } catch {
      toast({ title: "Copy failed", description: "Please copy manually" });
    }
  };

  return (
    <div className="container mx-auto px-4 md:px-6">
      <div className="max-w-3xl mx-auto">
        <div className="bg-card rounded-2xl shadow-xl p-6 md:p-8 border border-border animate-slide-up" style={{ animationDelay: "0.2s" }}>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Input
                type="url"
                placeholder="Paste your long URL here..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                className="h-14 text-base md:text-lg rounded-xl border-border bg-background px-5 focus-visible:ring-primary"
              />
            </div>
            <Button
              onClick={handleGenerate}
              disabled={loading || !url.trim()}
              className="h-14 px-8 text-base font-semibold rounded-xl bg-primary hover:bg-electric-light text-primary-foreground shadow-elegant transition-all duration-200 hover:scale-[1.02]"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  Generate
                  <ArrowRight className="w-5 h-5 ml-2" />
                </>
              )}
            </Button>
          </div>

          {generatedWords && (
            <div className="mt-6 p-5 bg-muted rounded-xl animate-fade-in">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-muted-foreground mb-1">Your memorable link:</p>
                  <p className="text-xl md:text-2xl font-bold text-primary truncate">
                    {generatedWords}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1 truncate">
                    {window.location.origin}/w/{generatedWords}
                  </p>
                </div>
                <Button
                  onClick={handleCopy}
                  variant="outline"
                  size="icon"
                  className="shrink-0 h-12 w-12 rounded-xl border-border hover:bg-primary hover:text-primary-foreground transition-colors"
                >
                  {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                </Button>
              </div>
            </div>
          )}

          {!user && (
            <p className="text-center text-sm text-muted-foreground mt-4">
              <a href="/auth" className="text-primary hover:underline">Sign up</a> for single-word links with 1-year validity
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
