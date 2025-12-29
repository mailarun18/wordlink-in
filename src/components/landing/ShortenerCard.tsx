import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { WORDS } from "@/data/words";
import { WORD_LISTS, LanguageCode } from "@/data/wordLists";
import { scoreWord } from "@/lib/word-utils";
import type { User } from "@supabase/supabase-js";
import { RetrieveSection } from "./RetrieveSection";

interface ShortenerCardProps {
  user: User | null;
}

export const ShortenerCard = ({ user }: ShortenerCardProps) => {
  const [activeTab, setActiveTab] = useState<"create" | "retrieve">("create");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedWord, setGeneratedWord] = useState<string | null>(null);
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
    <div className="gradient-bg px-4 pb-16">
      <div className="max-w-2xl mx-auto bg-card rounded-3xl shadow-2xl overflow-hidden text-card-foreground">
        {/* Tabs */}
        <div className="flex border-b border-border">
          <button
            onClick={() => setActiveTab("create")}
            className={`flex-1 py-5 text-lg transition font-medium ${
              activeTab === "create"
                ? "border-b-4 border-secondary text-primary font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Create a WordLink
          </button>
          <button
            onClick={() => setActiveTab("retrieve")}
            className={`flex-1 py-5 text-lg transition font-medium ${
              activeTab === "retrieve"
                ? "border-b-4 border-secondary text-primary font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Retrieve a Link
          </button>
        </div>

        {/* Create Tab */}
        {activeTab === "create" && (
          <div className="p-8">
            <p className="text-left text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
              Enter your long URL
            </p>
            <div className="flex flex-col md:flex-row gap-3">
              <Input
                type="text"
                placeholder="https://youtube.com/watch?v=..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                className="flex-1 px-6 py-4 bg-muted border-2 border-border rounded-2xl outline-none focus:border-secondary transition text-lg h-auto"
              />
              <Button
                onClick={handleGenerate}
                disabled={loading || !url.trim()}
                className="bg-secondary text-secondary-foreground px-8 py-4 rounded-2xl font-bold hover:bg-secondary/90 transition h-auto text-base"
              >
                {loading ? "Creating..." : "WordLink It"}
              </Button>
            </div>

            {generatedWord && (
              <div className="mt-6 p-5 bg-secondary/10 rounded-2xl border border-secondary/20">
                <p className="text-secondary font-bold text-sm mb-2 uppercase">
                  Success! Your WordLink is:
                </p>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xl font-extrabold text-primary">
                    wordlink.in/{generatedWord}
                  </span>
                  <button
                    onClick={handleCopy}
                    className="text-secondary font-bold underline hover:text-secondary/80 transition"
                  >
                    {copied ? "Copied!" : "Copy"}
                  </button>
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
