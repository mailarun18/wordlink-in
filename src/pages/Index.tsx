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

const LIST_KEY = "wlx:list";
const BLACKLIST_KEY = "wlx:blacklist";

type RecentItem = { 
  word: string; 
  url: string; 
  created_at: string; 
  visibility: string; 
  user_id?: string;
};

const Index = () => {
  const [url, setUrl] = useState("");
  const [word, setWord] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [resWord, setResWord] = useState("");
  const [recent, setRecent] = useState<RecentItem[]>([]);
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

  const loadRecent = async () => {
    try {
      const { data, error } = await supabase
        .from("word_links")
        .select("word, url, created_at, visibility, user_id")
        .eq("visibility", "public")
        .order("created_at", { ascending: false })
        .limit(10);
      
      if (error) {
        console.error("Error loading recent words:", error);
        return;
      }
      
      setRecent(data || []);
    } catch (error) {
      console.error("Error loading recent words:", error);
    }
  };

  useEffect(() => {
    // Load recent words on component mount
    loadRecent();
    
    // Check auth status
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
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

  const findExistingByUrl = async (normalizedUrl: string): Promise<string | null> => {
    try {
      const { data, error } = await supabase
        .from("word_links")
        .select("word")
        .eq("url", normalizedUrl)
        .limit(1);
      
      if (error || !data || data.length === 0) {
        return null;
      }
      
      return data[0].word;
    } catch (error) {
      console.error("Error finding existing word:", error);
      return null;
    }
  };

  const isWordUsed = async (word: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from("word_links")
        .select("word")
        .eq("word", word)
        .limit(1);
      
      if (error) {
        console.error("Error checking word:", error);
        return false;
      }
      
      return data && data.length > 0;
    } catch (error) {
      console.error("Error checking word:", error);
      return false;
    }
  };

  const pickMemorable = async (wordList: string[]): Promise<string | null> => {
    const scored = wordList.map((word) => ({
      word,
      score: scoreWord(word),
    }));
    scored.sort((a, b) => b.score - a.score);
    
    // Try words starting from highest score
    for (const { word } of scored) {
      const used = await isWordUsed(word);
      if (!used) {
        return word;
      }
    }
    
    return null;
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
    
    // Check if URL already has a word in database
    const existing = await findExistingByUrl(normalized);
    if (existing) {
      setWord(existing);
      setCopied(false);
      loadRecent();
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
      const used = await isWordUsed(candidate);
      if (used) {
        toast({ title: "Word taken", description: "Please choose a different word." });
        return;
      }
    } else {
      const baseList = (customList.length ? customList : (WORD_LISTS[language] ?? WORDS));
      const filtered = baseList.filter((w) => !blacklist.has(w.toLowerCase()));
      const best = await pickMemorable(filtered);
      if (!best) {
        toast({ title: "No words available", description: "All words are taken or blacklisted." });
        return;
      }
      candidate = best;
    }
    
    try {
      // Save to database for all users (anonymous and authenticated)
      const { error } = await supabase.from("word_links").insert({
        user_id: user?.id || null,
        word: candidate,
        url: normalized,
        visibility: visibility as any,
        language: language as any,
      });
      
      if (error) {
        toast({ title: "Save failed", description: error.message, variant: "destructive" });
        return;
      }
      
      setWord(candidate);
      setCopied(false);
      loadRecent();
      
      const userType = user ? "authenticated user" : "anonymous user";
      toast({ 
        title: "Word created", 
        description: `Share this word: ${candidate} (saved as ${userType})${!user ? " - Sign in to edit later" : ""}` 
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
                    <CardDescription>Recently created public words</CardDescription>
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