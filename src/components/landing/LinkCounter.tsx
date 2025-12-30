import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const LinkCounter = () => {
  const [count, setCount] = useState<number | null>(null);

  const fetchCount = async () => {
    const { count: totalCount, error } = await supabase
      .from("word_links")
      .select("*", { count: "exact", head: true });
    
    if (!error && totalCount !== null) {
      setCount(totalCount);
    }
  };

  useEffect(() => {
    fetchCount();

    // Subscribe to realtime changes
    const channel = supabase
      .channel("word_links_count")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "word_links",
        },
        () => {
          fetchCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  if (count === null) return null;

  return (
    <div className="text-center mb-6">
      <p className="text-muted-foreground text-sm uppercase tracking-widest mb-1">
        Links created
      </p>
      <p className="text-4xl md:text-5xl font-black text-primary tabular-nums">
        {count.toLocaleString()}
      </p>
    </div>
  );
};
