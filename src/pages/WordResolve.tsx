import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const STORAGE_PREFIX = "wlx:";

const WordResolve = () => {
  const { word } = useParams();
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let canceled = false;
    const fetchLink = async () => {
      if (!word) return;
      const key = `${STORAGE_PREFIX}${word}`;
      const stored = localStorage.getItem(key);
      if (!canceled && stored) {
        setUrl(stored);
        setLoading(false);
        setTimeout(() => {
          try {
            window.location.assign(stored);
          } catch {}
        }, 1500);
        return;
      }

      const { data, error } = await supabase
        .from("word_links")
        .select("url, expiry_date")
        .eq("word", word)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (canceled) return;
      if (error || !data) {
        setError("Word not found or not accessible.");
      } else {
        // Check if link has expired
        const now = new Date();
        const expiryDate = new Date(data.expiry_date);
        
        if (expiryDate < now) {
          setError("This word has expired and is no longer valid.");
        } else {
          setUrl(data.url);
          // Cache locally for faster future resolves
          localStorage.setItem(key, data.url);
          setTimeout(() => {
            try {
              window.location.assign(data.url);
            } catch {}
          }, 1500);
        }
      }
      setLoading(false);
    };
    fetchLink();
    return () => {
      canceled = true;
    };
  }, [word]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="max-w-xl w-full">
        <CardHeader>
          <CardTitle>Resolve a Word</CardTitle>
          <CardDescription>Use a shared word to open the original link.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading && <p className="text-muted-foreground">Looking up mapping…</p>}
          {!loading && error && <p className="text-destructive">{error}</p>}
          {!loading && url && (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-muted-foreground break-all">Destination:</p>
              <a href={url} target="_blank" rel="noopener noreferrer" className="break-all text-primary underline-offset-4 hover:underline">
                {url}
              </a>
              <Button asChild variant="hero" className="mt-2">
                <a href={url} target="_blank" rel="noopener noreferrer">
                  Open Link <ExternalLink />
                </a>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
};

export default WordResolve;
