import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink } from "lucide-react";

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
      if (canceled) return;
      if (stored) {
        setUrl(stored);
        // Optional: Auto-redirect after a short delay
        setTimeout(() => {
          try {
            window.location.assign(stored);
          } catch (e) {
            // ignore
          }
        }, 1500);
      } else {
        setError("We couldn't find that word on this device.");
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
