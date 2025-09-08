import { useMemo, useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Copy, Check, Link2, ArrowRight, CalendarIcon, LogOut, LogIn } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { WORDS } from "@/data/words";
import { LANGUAGES, WORD_LISTS, LanguageCode } from "@/data/wordLists";
import { scoreWord } from "@/lib/word-utils";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import type { User } from "@supabase/supabase-js";

const BLACKLIST_KEY = "wlx:blacklist";

type RecentItem = { 
  word: string; 
  url: string; 
  created_at: string; 
  visibility: string;
  expiry_date: string;
};

interface IndexProps {
  user: User | null;
}

const Index = ({ user }: IndexProps) => {
  const [url, setUrl] = useState("");
  const [word, setWord] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [resWord, setResWord] = useState("");
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const [visibility, setVisibility] = useState<"public" | "private" | "">("");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [customWord, setCustomWord] = useState("");
  const [advOpen, setAdvOpen] = useState(false);
  const [expiryDate, setExpiryDate] = useState<Date>();
  
  const [blacklist, setBlacklist] = useState<Set<string>>(new Set());
  const [blacklistText, setBlacklistText] = useState("");
  const origin = useMemo(() => window.location.origin, []);

  const loadRecent = async () => {
    try {
      const { data, error } = await supabase
        .rpc("get_recent_public_words", { p_limit: 10 });
      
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
        .rpc("find_public_word_by_url", { p_url: normalizedUrl });
      
      if (error) {
        return null;
      }
      
      return data;
    } catch (error) {
      console.error("Error finding existing word:", error);
      return null;
    }
  };

  const isWordUsed = async (word: string, checkVisibility?: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .rpc("is_word_used", { 
          p_word: word, 
          p_visibility: checkVisibility || visibility || "public",
          p_user_id: user?.id || null
        });
      
      if (error) {
        console.error("Error checking word:", error);
        return false;
      }
      
      return data === true;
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


  const updateBlacklist = () => {
    const words = blacklistText
      .split(/[,\\n\\t]/)
      .map((w) => w.trim().toLowerCase())
      .filter((w) => w.length > 0);
    
    setBlacklist(new Set(words));
    localStorage.setItem(BLACKLIST_KEY, JSON.stringify(words));
    toast({ title: "Blacklist updated", description: `${words.length} words blacklisted` });
  };

  const generateAnonymousWord = (wordList: string[]): string => {
    // For anonymous users: generate combination of 2-3 words with spaces, no numbers
    const filtered = wordList.filter((w) => !blacklist.has(w.toLowerCase()) && !/\d/.test(w));
    const numWords = Math.floor(Math.random() * 2) + 2; // 2 or 3 words
    const selectedWords: string[] = [];
    
    for (let i = 0; i < numWords; i++) {
      if (filtered.length === 0) break;
      const randomIndex = Math.floor(Math.random() * filtered.length);
      selectedWords.push(filtered[randomIndex]);
      filtered.splice(randomIndex, 1); // Remove to avoid duplicates
    }
    
    return selectedWords.join(" ");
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
      const used = await isWordUsed(candidate, visibility);
      if (used) {
        const visibilityText = visibility === "private" ? "by you" : "globally";
        toast({ title: "Word taken", description: `This word is already taken ${visibilityText}. Please choose a different word.` });
        return;
      }
    } else {
      const baseList = WORD_LISTS[language] ?? WORDS;
      
      if (user) {
        // Logged-in users: single word (can include numbers)
        const filtered = baseList.filter((w) => !blacklist.has(w.toLowerCase()));
        const best = await pickMemorable(filtered);
        if (!best) {
          toast({ title: "No words available", description: "All words are taken or blacklisted." });
          return;
        }
        candidate = best;
      } else {
        // Anonymous users: combination of words (no numbers)
        candidate = generateAnonymousWord(baseList);
        // Check if combination is already used
        const used = await isWordUsed(candidate, "public");
        if (used) {
          // Try again with different combination
          candidate = generateAnonymousWord(baseList);
        }
      }
    }
    
    // Calculate expiry date
    const calculatedExpiryDate = user 
      ? (expiryDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)) // 1 year default for logged-in users
      : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days for anonymous users
    
    try {
      const { error } = await supabase.from("word_links").insert({
        user_id: user?.id || null,
        word: candidate,
        url: normalized,
        visibility: visibility as any,
        language: language as any,
        expiry_date: calculatedExpiryDate.toISOString(),
      });
      
      if (error) {
        toast({ title: "Save failed", description: error.message, variant: "destructive" });
        return;
      }
      
      setWord(candidate);
      setCopied(false);
      loadRecent();
      
      const expiryText = user 
        ? `Expires: ${format(calculatedExpiryDate, "PPP")}`
        : "Expires in 7 days";
      
      toast({ 
        title: "Word created", 
        description: `Share this word: ${candidate}. ${expiryText}` 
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

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      toast({ title: "Signed out", description: "You have been signed out successfully" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-100 via-purple-50 to-pink-100 dark:from-gray-900 dark:via-gray-800 dark:to-purple-900 px-4">
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-full max-w-3xl">
          <header className="text-center mb-10">
            <div className="flex justify-between items-start mb-6">
              <div className="flex-1"></div>
              <div className="flex items-center gap-2">
                {user ? (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">
                      Welcome, {user.email}
                    </span>
                    <Button variant="outline" size="sm" onClick={handleSignOut}>
                      <LogOut className="w-4 h-4 mr-1" />
                      Sign Out
                    </Button>
                  </div>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => window.location.href = '/auth'}>
                    <LogIn className="w-4 h-4 mr-1" />
                    Sign In
                  </Button>
                )}
              </div>
            </div>
            <p className="text-lg font-medium text-muted-foreground mb-4">
              wordlink.in (international)
            </p>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-[linear-gradient(135deg,hsl(var(--brand-start)),hsl(var(--brand-end)))] bg-clip-text text-transparent">
              Word Link Exchanger
            </h1>
            <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
              Exchange any URL for a memorable word. Share the word to retrieve the link later.
            </p>
            {user ? (
              <p className="mt-2 text-sm text-green-600 dark:text-green-400">
                ✓ Logged in: Single words with up to 1 year validity
              </p>
            ) : (
              <p className="mt-2 text-sm text-orange-600 dark:text-orange-400">
                Anonymous: Word combinations with 7-day validity
              </p>
            )}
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
                      {user && (
                        <div className="space-y-2">
                          <Label htmlFor="custom-word">Custom word (optional)</Label>
                          <Input
                            id="custom-word"
                            placeholder="myword"
                            value={customWord}
                            onChange={(e) => setCustomWord(e.target.value)}
                          />
                        </div>
                      )}

                      <div className="space-y-2">
                        <Label htmlFor="language">Language</Label>
                        <Select value={language} onValueChange={(v) => setLanguage(v as LanguageCode)}>
                          <SelectTrigger>
                            <SelectValue />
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

                      {user && (
                        <div className="space-y-2">
                          <Label htmlFor="expiry-date">Expiry Date (optional)</Label>
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                id="expiry-date"
                                variant="outline"
                                className={cn(
                                  "w-full justify-start text-left font-normal",
                                  !expiryDate && "text-muted-foreground"
                                )}
                              >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {expiryDate ? format(expiryDate, "PPP") : <span>Pick expiry date (max 1 year)</span>}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={expiryDate}
                                onSelect={setExpiryDate}
                                disabled={(date) =>
                                  date < new Date() || date > new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
                                }
                                initialFocus
                                className={cn("p-3 pointer-events-auto")}
                              />
                            </PopoverContent>
                          </Popover>
                          <p className="text-xs text-muted-foreground">
                            If not set, defaults to 1 year from now
                          </p>
                        </div>
                      )}

                      {user && (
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
                      )}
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
                      {recent.map((item) => {
                        // Anonymous links typically have multiple words (spaces)
                        const isAnonymous = item.word.includes(' ');
                        return (
                          <div key={item.word} className="flex items-center justify-between p-2 hover:bg-muted rounded-md">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{item.word}</p>
                              <p className="text-sm text-muted-foreground truncate">{item.url}</p>
                              <div className="flex flex-col gap-1 mt-1">
                                <p className="text-xs text-muted-foreground">
                                  Created: {format(new Date(item.created_at), "PPp")}
                                </p>
                                {isAnonymous && (
                                  <p className="text-xs text-muted-foreground">
                                    Expires: {format(new Date(item.expiry_date), "PPp")}
                                  </p>
                                )}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => window.open(`/w/${item.word}`, '_blank')}
                            >
                              <ArrowRight className="w-4 h-4" />
                            </Button>
                          </div>
                        );
                      })}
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