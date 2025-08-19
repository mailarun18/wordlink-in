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
  const keys = Object.keys(localStorage);
  for (const key of keys) {
    if (!key.startsWith(STORAGE_PREFIX)) continue;
    const word = key.slice(STORAGE_PREFIX.length);
    if (!word) continue;
    const url = localStorage.getItem(key);
    if (!url) continue;
    
    let createdAt = Date.now();
    let visibility: "public" | "private" = "public";
    const metaKey = `${META_PREFIX}${word}`;
    const metaRaw = localStorage.getItem(metaKey);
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

  const findExistingByUrl = (normalizedUrl: string): string | null => {
    const keys = Object.keys(localStorage);
    for (const key of keys) {
      if (!key.startsWith(STORAGE_PREFIX)) continue;
      const value = localStorage.getItem(key);
      if (value === normalizedUrl) {
        return key.slice(STORAGE_PREFIX.length);
      }
    }
    return null;
  };

  const isWordUsed = (word: string): boolean => {
    return localStorage.getItem(`${STORAGE_PREFIX}${word}`) !== null;
  };

  const pickMemorable = (wordList: string[]): string | null => {
    const available = wordList.filter((w) => !isWordUsed(w));
    if (available.length === 0) return null;
    
    const scored = available.map((word) => ({
      word,
      score: scoreWord(word),
    }));
    scored.sort((a, b) => b.score - a.score);
    
    const topTier = scored.slice(0, Math.min(10, Math.ceil(scored.length * 0.1)));
    const randomIndex = Math.floor(Math.random() * topTier.length);
    return topTier[randomIndex].word;
  };

  useEffect(() => {
    const saved = localStorage.getItem(LIST_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCustomList(parsed);
      } catch {}
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(BLACKLIST_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setBlacklist(new Set(parsed));
          setBlacklistText(parsed.join(", "));
        }
      } catch {}
    }
  }, []);

  const uploadCustomList = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (!content) return;
      
      const words = parseWordList(content);
      setCustomList(words);
      localStorage.setItem(LIST_KEY, JSON.stringify(words));
      toast({ title: "Custom list uploaded", description: `Loaded ${words.length} words` });
    };
    reader.readAsText(file);
  };

  const updateBlacklist = () => {
    const words = blacklistText
      .split(/[,\\n\\t]/)
      .map((w) => w.trim().toLowerCase())
      .filter((w) => w.length > 0);
    
    setBlacklist(new Set(words));
    localStorage.setItem(BLACKLIST_KEY, JSON.stringify(words));
    toast({ title: "Blacklist updated", description: `${words.length} words blacklisted` });
  };

  const generateMapping = async () => {
    if (!url.trim()) {
      toast({ title: "Missing URL", description: "Please enter a URL first." });
      return;
    }
    
    const normalized = normalizeUrl(url.trim());
    if (!validateUrl(normalized)) {
      toast({ title: "Invalid URL", description: "Please enter a valid URL." });
      return;
    }
    
    // Check if URL already has a word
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
        toast({ title: "No words available", description: "All words are taken or blacklisted." });
        return;
      }
      candidate = best;
    }
    
    try {
      // Save to database if user is authenticated
      if (user) {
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
      }
      
      // Always save to localStorage for local access
      localStorage.setItem(`${STORAGE_PREFIX}${candidate}`, normalized);
      localStorage.setItem(`${META_PREFIX}${candidate}`, JSON.stringify({ createdAt: Date.now(), visibility, language }));
      setWord(candidate);
      setCopied(false);
      setRecent(loadRecent());
      
      const saveLocation = user ? "database and locally" : "locally only";
      toast({ 
        title: "Word created", 
        description: `Share this word: ${candidate} (saved ${saveLocation})${!user ? " - Sign in to edit later" : ""}` 
      });
    } catch (e: any) {
      toast({ title: "Unexpected error", description: e?.message || "Please try again.", variant: "destructive" });
    }
  };

  const copyWord = async () => {
    if (!word) return;
    try {
      await navigator.clipboard.writeText(word);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: "Copied!", description: `"${word}" copied to clipboard` });
    } catch {
      toast({ title: "Copy failed", description: "Please copy manually" });
    }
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

          <div className="grid gap-8 lg:grid-cols-2">
            {/* Create a word */}
            <section>
              <Card className="h-fit">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Link2 className="w-5 h-5" />
                    Create a word
                  </CardTitle>
                  <CardDescription>
                    Transform your long URL into a memorable word
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="url">URL</Label>
                    <Input
                      id="url"
                      type="url"
                      placeholder="https://example.com/very/long/path"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && generateMapping()}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Visibility</Label>
                    <RadioGroup value={visibility} onValueChange={(value) => setVisibility(value as "public" | "private" | "")}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="public" id="public" />
                        <Label htmlFor="public">Public (appears in recent words)</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="private" id="private" />
                        <Label htmlFor="private">Private (only you can see it)</Label>
                      </div>
                    </RadioGroup>
                  </div>

                  <Collapsible open={advOpen} onOpenChange={setAdvOpen}>
                    <CollapsibleTrigger asChild>
                      <Button variant="ghost" size="sm" className="w-full justify-between">
                        Advanced options
                        <ArrowRight className={`w-4 h-4 transition-transform ${advOpen ? "rotate-90" : ""}`} />
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="custom-word">Custom word (optional)</Label>
                        <Input
                          id="custom-word"
                          placeholder="myword"
                          value={customWord}
                          onChange={(e) => setCustomWord(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="language">Language</Label>
                        <Select value={language} onValueChange={(v) => setLanguage(v as LanguageCode)}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(LANGUAGES).map(([code, name]) => (
                              <SelectItem key={code} value={code}>
                                {String(name)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="custom-list">Upload custom word list (optional)</Label>
                        <Input
                          id="custom-list"
                          type="file"
                          accept=".txt,.csv"
                          onChange={uploadCustomList}
                        />
                        <p className="text-xs text-muted-foreground">
                          {customList.length > 0 ? `Using ${customList.length} custom words` : "Using default word list"}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="blacklist">Blacklist (comma-separated)</Label>
                        <Textarea
                          id="blacklist"
                          placeholder="word1, word2, word3"
                          value={blacklistText}
                          onChange={(e) => setBlacklistText(e.target.value)}
                          className="h-20"
                        />
                        <Button size="sm" variant="outline" onClick={updateBlacklist}>
                          Update blacklist ({blacklist.size} words)
                        </Button>
                      </div>
                    </CollapsibleContent>
                  </Collapsible>

                  <Button onClick={generateMapping} className="w-full" disabled={!url.trim() || !visibility}>
                    Generate word
                  </Button>

                  {word && (
                    <div className="mt-4 p-4 bg-muted rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Your word:</p>
                          <p className="text-2xl font-bold">{word}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Share: {origin}/w/{word}
                          </p>
                        </div>
                        <Button onClick={copyWord} variant="outline" size="icon">
                          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>

            {/* Resolve a word */}
            <section>
              <Card className="h-fit">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ArrowRight className="w-5 h-5" />
                    Resolve a word
                  </CardTitle>
                  <CardDescription>
                    Enter a word to get its original URL
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="word-input">Word</Label>
                    <Input
                      id="word-input"
                      placeholder="myword"
                      value={resWord}
                      onChange={(e) => setResWord(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && goResolve()}
                    />
                  </div>
                  <Button onClick={goResolve} className="w-full" disabled={!resWord.trim()}>
                    Go to URL
                  </Button>
                </CardContent>
              </Card>

              {/* Recent words */}
              {recent.length > 0 && (
                <Card className="mt-8">
                  <CardHeader>
                    <CardTitle>Recent words</CardTitle>
                    <CardDescription>Your recently created public words</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {recent.map((item) => (
                        <div key={item.word} className="flex items-center justify-between p-2 hover:bg-muted rounded-md">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{item.word}</p>
                            <p className="text-sm text-muted-foreground truncate">{item.url}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(`/w/${item.word}`, '_blank')}
                          >
                            <ArrowRight className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Index;
