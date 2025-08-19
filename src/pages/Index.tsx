import { useMemo, useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Copy, Check, Link2, ArrowRight, LogIn, LogOut } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { WORDS } from "@/data/words";
import { LANGUAGES, WORD_LISTS, LanguageCode } from "@/data/wordLists";
import { scoreWord, parseWordList } from "@/lib/word-utils";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
const STORAGE_PREFIX = "wlx:";
const META_PREFIX = "wlx-meta:";
const LIST_KEY = "wlx:list";
const BLACKLIST_KEY = "wlx:blacklist";

type RecentItem = { word: string; url: string; createdAt?: number };

const loadRecent = (): RecentItem[] => {
  const items: RecentItem[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)!;
    if (key.startsWith(STORAGE_PREFIX)) {
      const word = key.slice(STORAGE_PREFIX.length);
      const url = localStorage.getItem(key) || "";
      if (!url) continue;
      let createdAt: number | undefined;
      let visibility: "public" | "private" | undefined;
      const metaRaw = localStorage.getItem(`${META_PREFIX}${word}`);
      if (metaRaw) {
        try {
          const meta = JSON.parse(metaRaw);
          if (typeof meta.createdAt === "number") createdAt = meta.createdAt;
          if (meta.visibility === "public" || meta.visibility === "private") visibility = meta.visibility;
        } catch {}
      }
      // Default to public if not specified
      if (visibility === "private") continue;
      items.push({ word, url, createdAt });
    }
  }
  items.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  return items.slice(0, 10);
};

const Index = () => {
  const [url, setUrl] = useState("");
  const [word, setWord] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [resWord, setResWord] = useState("");
  const [recent, setRecent] = useState<RecentItem[]>(loadRecent());
const [visibility, setVisibility] = useState<"public" | "private" | "">("");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [customWord, setCustomWord] = useState("");
  const [advOpen, setAdvOpen] = useState(false);
  const [customList, setCustomList] = useState<string[]>([]);
  const [blacklist, setBlacklist] = useState<Set<string>>(new Set());
  const [blacklistText, setBlacklistText] = useState("");
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();
  const origin = useMemo(() => window.location.origin, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!e.key) return;
      if (e.key.startsWith(STORAGE_PREFIX) || e.key.startsWith(META_PREFIX)) {
        setRecent(loadRecent());
      }
    };
    window.addEventListener("storage", onStorage);
    
    // Check auth status
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      window.removeEventListener("storage", onStorage);
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      const listRaw = localStorage.getItem(LIST_KEY);
      if (listRaw) {
        const arr = JSON.parse(listRaw);
        if (Array.isArray(arr)) setCustomList(arr as string[]);
      }
      const blRaw = localStorage.getItem(BLACKLIST_KEY);
      if (blRaw) {
        const arr = JSON.parse(blRaw);
        if (Array.isArray(arr)) {
          setBlacklist(new Set(arr as string[]));
          setBlacklistText((arr as string[]).join(", "));
        }
      }
    } catch {}
  }, []);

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

  const saveCustomList = (list: string[]) => {
    setCustomList(list);
    localStorage.setItem(LIST_KEY, JSON.stringify(list));
  };

  const handleListUpload = async (file?: File | null) => {
    if (!file) return;
    const text = await file.text();
    const list = parseWordList(text);
    if (!list.length) {
      toast({ title: "Invalid list", description: "No valid words found in file." });
      return;
    }
    saveCustomList(list);
    toast({ title: "List uploaded", description: `${list.length} words loaded.` });
  };

  const clearCustomList = () => {
    setCustomList([]);
    localStorage.removeItem(LIST_KEY);
    toast({ title: "List cleared" });
  };

  const handleBlacklistTextChange = (val: string) => {
    setBlacklistText(val);
    const list = parseWordList(val);
    setBlacklist(new Set(list));
    localStorage.setItem(BLACKLIST_KEY, JSON.stringify(list));
  };

  const findExistingByUrl = (target: string): string | null => {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)!;
      if (key.startsWith(STORAGE_PREFIX)) {
        const stored = localStorage.getItem(key);
        if (stored === target) {
          return key.slice(STORAGE_PREFIX.length);
        }
      }
    }
    return null;
  };

  const isWordUsed = (w: string) => !!localStorage.getItem(`${STORAGE_PREFIX}${w}`);

  const pickMemorable = (candidates: string[]): string | null => {
    let best: string | null = null;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const w of candidates) {
      const lw = w.toLowerCase();
      if (blacklist.has(lw)) continue;
      if (isWordUsed(lw)) continue;
      const s = scoreWord(lw);
      if (s < bestScore) {
        best = lw;
        bestScore = s;
        if (s <= 4) break;
      }
    }
    return best;
  };

  const generateMapping = async () => {
    if (!visibility) {
      toast({ title: "Select visibility", description: "Choose Private or Public to continue." });
      return;
    }
    const isValid = validateUrl(url);
    if (!isValid) {
      toast({ title: "Invalid URL", description: "Please enter a valid http(s) URL." });
      return;
    }
    const normalized = normalizeUrl(url);
    const existing = findExistingByUrl(normalized);
    if (existing) {
      setWord(existing);
      setCopied(false);
      setRecent(loadRecent());
      toast({ title: "Existing mapping", description: `Reusing word: ${existing}` });
      return;
    }
    let candidate = "";
    if (customWord.trim()) {
      candidate = customWord.trim().toLowerCase();
      if (blacklist.has(candidate)) {
        toast({ title: "Blacklisted word", description: "Please choose a different word." });
        return;
      }
      if (localStorage.getItem(`${STORAGE_PREFIX}${candidate}`)) {
        toast({ title: "Word taken", description: "Please choose a different word." });
        return;
      }
    } else {
      const baseList = (customList.length ? customList : (WORD_LISTS[language] ?? WORDS));
      const filtered = baseList.filter((w) => !blacklist.has(w.toLowerCase()));
      const best = pickMemorable(filtered);
      if (!best) {
        toast({ title: "Try again", description: "Couldn't find a free word. Please try again." });
        return;
      }
      candidate = best;
    }
    try {
      if (!user) {
        toast({ title: "Not signed in", description: "Please sign in to save your word.", variant: "destructive" });
        return;
      }
      const { error } = await supabase.from("word_links").insert({
        user_id: user.id,
        word: candidate,
        url: normalized,
        visibility: visibility as any,
        language: language as any,
      });
      if (error) {
        toast({ title: "Save failed", description: error.message, variant: "destructive" });
        return;
      }
      localStorage.setItem(`${STORAGE_PREFIX}${candidate}`, normalized);
      localStorage.setItem(`${META_PREFIX}${candidate}`, JSON.stringify({ createdAt: Date.now(), visibility, language }));
      setWord(candidate);
      setCopied(false);
      setRecent(loadRecent());
      toast({ title: "Word created", description: `Share this word: ${candidate} (${visibility})` });
    } catch (e: any) {
      toast({ title: "Unexpected error", description: e?.message || "Please try again.", variant: "destructive" });
    }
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

  const handleAuth = async () => {
    if (user) {
      await supabase.auth.signOut();
    } else {
      navigate('/auth');
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100 dark:from-gray-900 dark:to-gray-800 px-4">
      <div className="flex justify-end pt-4 pb-2">
        <Button onClick={handleAuth} variant="outline" className="flex items-center gap-2">
          {user ? <LogOut className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
          {user ? 'Sign Out' : 'Sign In'}
        </Button>
      </div>
      
      <div className="flex items-center justify-center min-h-[calc(100vh-80px)]">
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
              <div className="space-y-2">
                <Label>Visibility</Label>
                <RadioGroup
                  value={visibility}
                  onValueChange={(v) => setVisibility(v as "public" | "private")}
                  className="flex items-center gap-6"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="public" id="vis-public" />
                    <Label htmlFor="vis-public">Public</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="private" id="vis-private" />
                    <Label htmlFor="vis-private">Private</Label>
                  </div>
                </RadioGroup>
                <p className="text-xs text-muted-foreground">Select one. Private words won’t appear in Recent.</p>
              </div>

              <Collapsible open={advOpen} onOpenChange={setAdvOpen}>
                <CollapsibleTrigger asChild>
                  <Button variant="outline" className="mt-2" aria-expanded={advOpen}>
                    Advanced options
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-4 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="custom-word">Custom word</Label>
                    <Input
                      id="custom-word"
                      placeholder="Type your own word (optional)"
                      value={customWord}
                      onChange={(e) => setCustomWord(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select value={language} onValueChange={(v) => setLanguage(v as LanguageCode)}>
                      <SelectTrigger id="language" className="w-full">
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        {LANGUAGES.map((lang) => (
                          <SelectItem key={lang.code} value={lang.code}>
                            {lang.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="word-list">Upload custom word list (.txt or .csv)</Label>
                    <input
                      id="word-list"
                      type="file"
                      accept=".txt,.csv"
                      onChange={(e) => handleListUpload(e.target.files?.[0])}
                      className="block w-full text-sm"
                    />
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-muted-foreground">
                        {customList.length ? `Using uploaded list (${customList.length} words)` : "No custom list uploaded"}
                      </p>
                      {customList.length > 0 && (
                        <Button variant="ghost" size="sm" onClick={clearCustomList}>
                          Clear
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="blacklist">Word blacklist (comma or newline separated)</Label>
                    <Textarea
                      id="blacklist"
                      placeholder="e.g., test, sample, demo"
                      value={blacklistText}
                      onChange={(e) => handleBlacklistTextChange(e.target.value)}
                      className="min-h-[90px]"
                    />
                  </div>
                </CollapsibleContent>
              </Collapsible>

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

        <section aria-live="polite" className="mt-10">
          <h2 className="text-lg font-semibold mb-3">Recent words</h2>
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No words yet. Create one above!</p>
          ) : (
            <ul className="divide-y border rounded-md">
              {recent.map((item) => (
                <li key={item.word} className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <a href={`/w/${encodeURIComponent(item.word)}`} className="font-medium text-primary underline-offset-4 hover:underline">
                        {item.word}
                      </a>
                      <span className="text-xs text-muted-foreground">{item.createdAt ? new Date(item.createdAt).toLocaleTimeString() : ""}</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{item.url}</p>
                  </div>
                  <a
                    href={`/w/${encodeURIComponent(item.word)}`}
                    className="shrink-0 inline-flex items-center justify-center rounded-md border px-2 py-1 text-sm hover:bg-accent transition-colors"
                    aria-label={`Open link for ${item.word}`}
                  >
                    Open
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
        </div>
      </div>
    </main>
  );
};

export default Index;

