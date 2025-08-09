import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Copy, Check, Link2, ArrowRight } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { WORDS } from "@/data/words";

const STORAGE_PREFIX = "wlx:";

const Index = () => {
  const [url, setUrl] = useState("");
  const [word, setWord] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [resWord, setResWord] = useState("");

  const origin = useMemo(() => window.location.origin, []);

  const normalizeUrl = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return "";
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  const validateUrl = (value: string) => {
    try {
      const candidate = normalizeUrl(value);
      const u = new URL(candidate);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  };

  const getRandomWord = (): string => {
    return WORDS[Math.floor(Math.random() * WORDS.length)];
  };

  const generateMapping = async () => {
    const isValid = validateUrl(url);
    if (!isValid) {
      toast({ title: "Invalid URL", description: "Please enter a valid http(s) URL." });
      return;
    }
    const normalized = normalizeUrl(url);
    let attempts = 0;
    let candidate = getRandomWord();
    while (localStorage.getItem(`${STORAGE_PREFIX}${candidate}`) && attempts < 10) {
      attempts++;
      candidate = getRandomWord();
    }
    if (localStorage.getItem(`${STORAGE_PREFIX}${candidate}`)) {
      toast({ title: "Try again", description: "Couldn't find a free word. Please try again." });
      return;
    }
    localStorage.setItem(`${STORAGE_PREFIX}${candidate}`, normalized);
    setWord(candidate);
    setCopied(false);
    toast({ title: "Word created", description: `Share this word: ${candidate}` });
  };

  const copyWord = async () => {
    if (!word) return;
    await navigator.clipboard.writeText(word);
    setCopied(true);
    toast({ title: "Copied", description: `\"${word}\" copied to clipboard.` });
    setTimeout(() => setCopied(false), 1500);
  };

  const goResolve = () => {
    if (!resWord.trim()) return;
    window.location.href = `/w/${encodeURIComponent(resWord.trim())}`;
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-3xl">
        <header className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-[linear-gradient(135deg,hsl(var(--brand-start)),hsl(var(--brand-end)))] bg-clip-text text-transparent">
            Word Link Exchanger
          </h1>
          <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
            Exchange any URL for a memorable word. Share the word to retrieve the link later.
          </p>
        </header>

        <section className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Create a word</CardTitle>
              <CardDescription>Paste a URL and get a word back.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="example.com/some/long/link"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  aria-label="URL"
                />
                <Button variant="hero" onClick={generateMapping} aria-label="Generate word">
                  Generate
                </Button>
              </div>

              {word && (
                <div className="flex items-center justify-between rounded-md border p-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Your word</p>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-semibold select-all">{word}</span>
                      <button
                        aria-label="Copy word"
                        onClick={copyWord}
                        className="inline-flex items-center justify-center rounded-md border px-2 py-1 text-sm hover:bg-accent transition-colors"
                      >
                        {copied ? <Check /> : <Copy />}
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2 break-all">
                      Shareable resolver link: <span className="font-medium">{origin}/w/{word}</span>
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Resolve a word</CardTitle>
              <CardDescription>Open the original link from a word.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter word"
                  value={resWord}
                  onChange={(e) => setResWord(e.target.value)}
                  aria-label="Word"
                />
                <Button variant="outline" onClick={goResolve} aria-label="Resolve word">
                  Go <ArrowRight />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-2">
                <Link2 className="h-4 w-4" /> Anyone with the word can retrieve the link on this device.
              </p>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
};

export default Index;

