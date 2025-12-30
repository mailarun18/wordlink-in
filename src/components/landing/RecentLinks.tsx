import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ExternalLink } from "lucide-react";

interface RecentLink {
  word: string;
  url: string;
  created_at: string;
}

export const RecentLinks = () => {
  const [links, setLinks] = useState<RecentLink[]>([]);

  const fetchLinks = async () => {
    const { data, error } = await supabase.rpc("get_recent_public_words", {
      p_limit: 5,
    });

    if (!error && data) {
      setLinks(data as RecentLink[]);
    }
  };

  useEffect(() => {
    fetchLinks();

    // Subscribe to realtime changes
    const channel = supabase
      .channel("recent_links")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "word_links",
        },
        () => {
          fetchLinks();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  if (links.length === 0) return null;

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  return (
    <section className="py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <h3 className="text-xl font-bold text-foreground mb-6 text-center">
          Recently Created Links
        </h3>
        <div className="space-y-3">
          {links.map((link) => (
            <div
              key={link.word}
              className="flex items-center justify-between p-4 bg-card rounded-xl border border-border hover:border-primary/50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <ExternalLink className="text-primary flex-shrink-0" size={18} />
                <span className="font-bold text-foreground truncate">
                  wordlink.in/{link.word}
                </span>
              </div>
              <span className="text-muted-foreground text-sm flex-shrink-0 ml-4">
                {formatTime(link.created_at)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
