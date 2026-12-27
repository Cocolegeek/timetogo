"use client";

import { useState } from "react";
import { Copy, Check, Share, Link2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { TripCover } from "@/components/trips/TripCover";
import { Button } from "@/components/ui/button";
import type { Trip } from "@/types";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://voyou.app";

interface ShareModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trip: Trip;
}

export function ShareModal({ open, onOpenChange, trip }: ShareModalProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);

  const shareUrl = `${SITE_URL}/join?code=${trip.shareCode}`;

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      el.style.cssText = "position:fixed;opacity:0;pointer-events:none";
      document.body.appendChild(el);
      el.focus();
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
  };

  const copyUrl = async () => {
    await copyToClipboard(shareUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const nativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: "Voyou · Rejoins la bande",
        text: `Rejoins la bande sur Voyou pour "${trip.name}" 🎒`,
        url: shareUrl,
      });
    } catch (e) {
      if (e instanceof Error && e.name !== "AbortError") throw e;
    }
  };

  const canShare = typeof navigator !== "undefined" && !!navigator.share;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] w-[calc(100vw-2rem)] max-w-md flex-col gap-0 overflow-hidden p-0">
        <TripCover seed={trip.id} className="h-28 shrink-0" />

        <div className="flex-1 space-y-6 overflow-y-auto px-6 pt-5 pb-6">
          <div>
            <DialogTitle className="text-2xl">Invite tes potes</DialogTitle>
            <p className="mt-1 text-[0.95rem] text-muted-foreground">
              Ils ouvrent le lien et touchent leur prénom.
            </p>
          </div>

          <div className="space-y-2">
            <p className="px-1 text-sm font-semibold text-muted-foreground">Lien d&apos;invitation</p>
            <button
              type="button"
              onClick={copyUrl}
              className="pressable flex w-full items-center gap-3 rounded-2xl bg-secondary px-4 py-3 text-left"
            >
              <Link2 size={17} className="shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate text-[0.95rem]">{shareUrl.replace(/^https?:\/\//, "")}</span>
              <span className="shrink-0 text-sm font-semibold text-primary">{copiedUrl ? "Copié" : "Copier"}</span>
            </button>
          </div>
        </div>

        <div className="flex shrink-0 gap-2 border-t border-border px-5 pt-3 pb-4">
          <Button variant="secondary" size="lg" onClick={() => onOpenChange(false)} className="flex-1">
            Fermer
          </Button>
          {canShare ? (
            <Button size="lg" onClick={nativeShare} className="flex-[2] shadow-section">
              <Share size={17} />
              Partager le lien
            </Button>
          ) : (
            <Button size="lg" onClick={copyUrl} className="flex-[2] shadow-section">
              {copiedUrl ? <Check size={17} /> : <Copy size={17} />}
              {copiedUrl ? "Lien copié" : "Copier le lien"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
