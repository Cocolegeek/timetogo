"use client";

import { EmojiIcon } from "@/components/shared/EmojiIcon";
import { TRIP_CURRENCIES } from "@/lib/currencies";
import { useState, useEffect } from "react";
import { Loader2, Plus, X, Pencil, Check, Infinity, CalendarDays, CalendarRange, ImagePlus, Smile, UtensilsCrossed } from "lucide-react";
import { m as motion, AnimatePresence } from "framer-motion";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { LocationPickerSheet } from "@/components/shared/LocationPickerSheet";
import { DateField } from "@/components/shared/DateTimeFields";
import { AvatarUpload } from "@/components/shared/AvatarUpload";
import { useUserId } from "@/hooks/useUserId";
import { tripEmojiChoices } from "@/lib/trip-emojis";
import { cn } from "@/lib/utils";
import { ParticipantAvatar } from "@/components/shared/ParticipantAvatar";
import { ModulePicker } from "@/components/trips/ModulePicker";
import { SettingsToggle } from "@/components/settings/SettingsList";
import { modulesOf } from "@/lib/trip-features";
import type { Trip, TripModule, Participant } from "@/types";
import { PARTICIPANT_COLORS } from "@/lib/participant-colors";
import { FriendPicker } from "@/components/trips/FriendPicker";
import { useToast } from "@/components/shared/Toaster";
import { useTrip } from "@/hooks/useTrip";
import IdentityDialog from "@/components/trips/IdentityDialog";
import { addFriendsToTrip } from "@/hooks/useFriends";


const EMOJIS = tripEmojiChoices();

interface TripEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trip: Trip;
  onSaveTrip: (data: {
    name: string;
    destination: string;
    emoji: string;
    currency: string;
    startDate?: string | null;
    endDate?: string | null;
    iconUrl?: string | null;
    modules?: TripModule[];
    mealsInPlanning?: boolean;
  }) => Promise<void>;
  onSaveIcon: (iconUrl: string | null) => Promise<void>;
  onAddParticipant: (data: { name: string; color: string }) => Promise<unknown>;
  onUpdateParticipant: (
    id: string,
    data: { name?: string; color?: string }
  ) => Promise<void>;
  onDeleteParticipant: (id: string) => Promise<void>;
}

export function TripEditDialog({
  open,
  onOpenChange,
  trip,
  onSaveTrip,
  onSaveIcon,
  onAddParticipant,
  onUpdateParticipant,
  onDeleteParticipant,
}: TripEditDialogProps) {
  const toast = useToast();
  const { claims, refetch: refetchTrip, refetchClaims } = useTrip(trip.id);
  const [identityOpen, setIdentityOpen] = useState(false);
  type GroupDateMode = "permanent" | "date_fixe" | "creneau";

  function detectGroupDateMode(t: typeof trip): GroupDateMode {
    if (!t.startDate) return "permanent";
    if (!t.endDate || t.startDate === t.endDate) return "date_fixe";
    return "creneau";
  }

  const userId = useUserId();
  const [name, setName] = useState(trip.name);
  const [destination, setDestination] = useState(trip.destination ?? "");
  const [emoji, setEmoji] = useState(trip.emoji);
  const [currency, setCurrency] = useState(trip.currency);
  const [startDate, setStartDate] = useState(trip.startDate ?? "");
  const [endDate, setEndDate] = useState(trip.endDate ?? trip.startDate ?? "");
  const [modules, setModules] = useState<TripModule[]>([...modulesOf(trip)]);
  const [mealsInPlanning, setMealsInPlanning] = useState(trip.mealsInPlanning !== false);
  const [groupDateMode, setGroupDateMode] = useState<GroupDateMode>(detectGroupDateMode(trip));
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [newParticipantName, setNewParticipantName] = useState("");
  const [editingParticipantId, setEditingParticipantId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(trip.name);
      setDestination(trip.destination ?? "");
      setEmoji(trip.emoji);
      setCurrency(trip.currency);
      setStartDate(trip.startDate ?? "");
      setEndDate(trip.endDate ?? trip.startDate ?? "");
      setGroupDateMode(detectGroupDateMode(trip));
      setModules([...modulesOf(trip)]);
      setMealsInPlanning(trip.mealsInPlanning !== false);
      setEmojiPickerOpen(false);
      setEditingParticipantId(null);
      setNewParticipantName("");
    }
  // Ne pas dépendre de `trip` : ajouter une personne le fait changer et effaçait la saisie en cours.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, trip.id]);

  const period = groupDateMode === "date_fixe" ? !!startDate : groupDateMode === "creneau" ? !!startDate && !!endDate && endDate >= startDate : false;
  const savedModules = modules.filter((m) => period || m === "lists");
  const sameModules = (a: TripModule[], b: TripModule[]) => a.length === b.length && a.every((m) => b.includes(m));
  const dateDirty = (() => {
    const origMode = detectGroupDateMode(trip);
    if (origMode !== groupDateMode) return true;
    if (groupDateMode === "date_fixe") return startDate !== (trip.startDate ?? "");
    if (groupDateMode === "creneau") return startDate !== (trip.startDate ?? "") || endDate !== (trip.endDate ?? "");
    return false;
  })();
  const dirty =
    name !== trip.name ||
    emoji !== trip.emoji ||
    currency !== trip.currency ||
    destination.trim() !== (trip.destination ?? "") ||
    !sameModules(savedModules, [...modulesOf(trip)]) ||
    mealsInPlanning !== (trip.mealsInPlanning !== false) ||
    dateDirty;

  const groupDateValid =
    groupDateMode === "permanent" ||
    (groupDateMode === "date_fixe" && !!startDate) ||
    (groupDateMode === "creneau" && !!startDate && !!endDate && endDate >= startDate);
  const formValid = name.trim().length > 0 && groupDateValid;

  const handleSaveTrip = async () => {
    if (!formValid || !dirty) return;
    setSaving(true);
    try {
      let saveStartDate: string | null;
      let saveEndDate: string | null;
      if (groupDateMode === "permanent") {
        saveStartDate = null;
        saveEndDate = null;
      } else if (groupDateMode === "date_fixe") {
        saveStartDate = startDate || null;
        saveEndDate = startDate || null;
      } else {
        saveStartDate = startDate || null;
        saveEndDate = endDate || null;
      }
      await onSaveTrip({
        name: name.trim(),
        destination: destination.trim(),
        emoji,
        currency,
        startDate: saveStartDate,
        endDate: saveEndDate,
        modules: savedModules,
        mealsInPlanning,
      });
      toast({ message: "Modifications enregistrées", tone: "success" });
      await handleDone();
    } finally {
      setSaving(false);
    }
  };

  const handleAddParticipant = async () => {
    const trimmed = newParticipantName.trim();
    if (!trimmed) return true;
    const color =
      PARTICIPANT_COLORS[trip.participants.length % PARTICIPANT_COLORS.length];
    try {
      await onAddParticipant({ name: trimmed, color });
    } catch {
      toast({ message: "Impossible de l'ajouter. Réessaie.", tone: "error" });
      return false;
    }
    setNewParticipantName("");
    toast({ message: `${trimmed} est dans le groupe`, tone: "success" });
    return true;
  };

  /** Le prénom encore dans le champ n'est jamais perdu en fermant. */
  const handleDone = async () => {
    if (await handleAddParticipant()) onOpenChange(false);
  };

  const startEditingParticipant = (p: Participant) => {
    setEditingParticipantId(p.id);
    setEditingName(p.name);
  };

  const confirmEditingParticipant = async () => {
    if (!editingParticipantId) return;
    const trimmed = editingName.trim();
    if (!trimmed) return setEditingParticipantId(null);
    await onUpdateParticipant(editingParticipantId, { name: trimmed });
    setEditingParticipantId(null);
  };

  const handleDeleteParticipant = async (p: Participant) => {
    if (
      !confirm(
        `Retirer ${p.name} du groupe ?\n\nLes dépenses où ${p.name} apparaît resteront mais ne seront plus liées.`
      )
    )
      return;
    await onDeleteParticipant(p.id);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="p-0 flex flex-col overflow-hidden"
        style={{ height: "92dvh" }}
      >
        {/* Header */}
        <div className="shrink-0 px-5 pt-7 pr-16 pb-3">
          <SheetTitle>
            Modifier
          </SheetTitle>
        </div>

        {/* Une seule page : les gens d'abord (enregistrés aussitôt), puis le reste */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
            <section aria-label="Personnes" className="space-y-3">
              <p className="px-1 text-sm font-semibold">Qui est là ({trip.participants.length})</p>
              <div className="overflow-hidden rounded-[1.25rem] bg-secondary">
                {trip.participants.map((p, i) => {
                  const isEditing = editingParticipantId === p.id;
                  return (
                    <div
                      key={p.id}
                      className={cn("flex h-14 items-center gap-3 pr-1.5 pl-3.5", i > 0 && "border-t border-border")}
                    >
                      <ParticipantAvatar participant={p} size="sm" className="ring-secondary" />
                      {isEditing ? (
                        <>
                          <input
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") confirmEditingParticipant();
                              if (e.key === "Escape") setEditingParticipantId(null);
                            }}
                            aria-label={`Renommer ${p.name}`}
                            className="min-w-0 flex-1 border-0 bg-transparent text-[0.95rem] font-medium text-foreground outline-none"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={confirmEditingParticipant}
                            aria-label="Valider le nom"
                            className="flex size-11 items-center justify-center rounded-full text-foreground hover:bg-foreground/[0.06]"
                          >
                            <Check size={18} strokeWidth={2.4} />
                          </button>
                        </>
                      ) : (
                        <>
                          <span className="min-w-0 flex-1 truncate text-[0.95rem] font-medium text-foreground">
                            {p.name}
                            {p.id === trip.myParticipantId && <span className="ml-1.5 text-sm font-normal text-muted-foreground">toi</span>}
                          </span>
                          <button
                            type="button"
                            onClick={() => startEditingParticipant(p)}
                            aria-label={`Renommer ${p.name}`}
                            className="flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteParticipant(p)}
                            aria-label={`Retirer ${p.name}`}
                            className="flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-red-500/10 hover:text-red-400"
                          >
                            <X size={17} />
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <Input
                  value={newParticipantName}
                  onChange={(e) => setNewParticipantName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddParticipant();
                    }
                  }}
                  placeholder="Ajouter un prénom"
                />
                <Button
                  type="button"
                  size="lg"
                  variant={newParticipantName.trim() ? "default" : "secondary"}
                  onClick={() => void handleAddParticipant()}
                  className="shrink-0 gap-1.5 rounded-full px-4"
                >
                  <Plus size={18} aria-hidden="true" />
                  Ajouter
                </Button>
              </div>
              <button
                type="button"
                onClick={() => setIdentityOpen(true)}
                className="min-h-11 px-1 text-sm font-semibold text-muted-foreground underline underline-offset-4"
              >
                {trip.myParticipantId ? "Ce n'est pas moi" : "Qui es-tu ?"}
              </button>
              {identityOpen && <IdentityDialog tripId={trip.id} open={identityOpen} onOpenChange={setIdentityOpen} />}
              <FriendPicker
                selected={[]}
                exclude={claims.map((c) => c.userId)}
                className="pt-1"
                onToggle={async (f) => {
                  try {
                    await addFriendsToTrip(trip.id, [
                      { id: f.id, color: PARTICIPANT_COLORS[trip.participants.length % PARTICIPANT_COLORS.length] },
                    ]);
                    await Promise.all([refetchTrip(), refetchClaims()]);
                    toast({ message: `${f.name?.split(" ")[0] ?? "Ton pote"} est embarqué`, tone: "success" });
                  } catch {
                    toast({ message: "Impossible de l'ajouter. Réessaie.", tone: "error" });
                  }
                }}
              />
            </section>
              <div className="space-y-1.5">
                <Label className="px-1 text-sm font-semibold text-foreground">
                  Nom
                </Label>
                <div className="flex items-stretch gap-2 h-12 rounded-2xl border border-input bg-card transition-[border-color,box-shadow] focus-within:border-primary/60 focus-within:ring-4 focus-within:ring-primary/12 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setEmojiPickerOpen((v) => !v)}
                    className="w-12 h-full flex items-center justify-center text-2xl hover:bg-foreground/[0.06] active:bg-foreground/10 transition-colors shrink-0"
                    aria-label="Changer l'emoji"
                  >
                    {emoji ? <EmojiIcon emoji={emoji} /> : <Smile size={22} className="text-muted-foreground" aria-hidden="true" />}
                  </button>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Road trip en Italie"
                    className="flex-1 bg-transparent border-0 outline-none text-base text-foreground placeholder:text-muted-foreground pr-3"
                  />
                </div>
                <AnimatePresence initial={false}>
                  {emojiPickerOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.15 }}
                      className="overflow-hidden"
                    >
                      <div className="flex max-h-44 flex-wrap gap-1 overflow-y-auto pt-2">
                        {EMOJIS.map((e) => (
                          <button
                            key={e}
                            type="button"
                            onClick={() => {
                              setEmoji(emoji === e ? "" : e);
                            }}
                            className={cn(
                              "w-10 h-10 rounded-lg text-xl transition-all",
                              emoji === e
                                ? "bg-foreground/[0.06] ring-1 ring-foreground/40"
                                : "hover:bg-foreground/[0.06] active:bg-foreground/10"
                            )}
                          >
                            <EmojiIcon emoji={e} />
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="space-y-1.5">
                <Label className="px-1 text-sm font-semibold text-foreground">Lieu</Label>
                <LocationPickerSheet value={destination} onChange={setDestination} placeholder="Ajouter un lieu" />
              </div>

              <div className="space-y-2">
                <Label className="px-1 text-sm font-semibold text-foreground">Quand ?</Label>
                <div className="flex gap-2">
                  {(
                    [
                      { mode: "permanent" as GroupDateMode, label: "Pas encore", icon: Infinity },
                      { mode: "date_fixe" as GroupDateMode, label: "1 jour", icon: CalendarDays },
                      { mode: "creneau" as GroupDateMode, label: "Plusieurs jours", icon: CalendarRange },
                    ] as const
                  ).map(({ mode, label, icon: Icon }) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        if (mode === groupDateMode) return;
                        setGroupDateMode(mode);
                        setStartDate("");
                        setEndDate("");
                      }}
                      className={cn(
                        "flex-1 flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl text-xs font-medium transition-all active:scale-95",
                        groupDateMode === mode
                          ? "bg-primary/10 text-primary ring-1 ring-primary/40"
                          : "bg-secondary text-muted-foreground hover:bg-foreground/[0.08]"
                      )}
                    >
                      <Icon size={16} />
                      {label}
                    </button>
                  ))}
                </div>
                <AnimatePresence initial={false}>
                  {groupDateMode !== "permanent" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.15 }}
                      className="overflow-hidden"
                    >
                      <div className={cn("pt-1", groupDateMode === "creneau" ? "grid grid-cols-2 gap-2" : "")}>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">
                            {groupDateMode === "creneau" ? "Début" : "Date"}
                          </Label>
                          <DateField value={startDate} onChange={setStartDate} label={groupDateMode === "creneau" ? "Début" : "Date"} />
                        </div>
                        {groupDateMode === "creneau" && (
                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Fin</Label>
                            <DateField value={endDate} onChange={setEndDate} label="Fin" min={startDate || undefined} />
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>


              <ModulePicker value={modules} canPlan={period} onChange={setModules} />
              {savedModules.includes("planning") && savedModules.includes("menus") && (
                <div className="overflow-hidden rounded-[1.25rem] bg-secondary">
                  <SettingsToggle
                    icon={UtensilsCrossed}
                    label="Repas dans le planning"
                    checked={mealsInPlanning}
                    onChange={setMealsInPlanning}
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label className="px-1 text-sm font-semibold text-foreground">
                  Devise principale
                </Label>
                <div className="flex gap-2 flex-wrap">
                  {TRIP_CURRENCIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCurrency(c)}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-sm font-medium transition-all active:scale-95",
                        currency === c
                          ? "bg-primary/10 text-primary ring-1 ring-primary/40"
                          : "bg-secondary text-muted-foreground hover:bg-foreground/[0.08]"
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                {currency !== trip.currency && (
                  <p className="rounded-[1.25rem] bg-secondary px-3.5 py-2.5 text-xs text-muted-foreground">
                    Changer la devise ne convertit pas les dépenses existantes.
                  </p>
                )}
              </div>
              {userId && (
                <div className="flex items-center gap-4 rounded-[1.25rem] bg-secondary p-4">
                  <AvatarUpload
                    bucket="trip-icons"
                    path={`${userId}/${trip.id}.webp`}
                    currentUrl={trip.iconUrl ?? null}
                    size={72}
                    ringClass="ring-2 ring-foreground/25"
                    placeholder={<ImagePlus size={26} className="text-muted-foreground" />}
                    dialogTitle="Recadrer la photo de couverture"
                    onUploaded={(url) => onSaveIcon(url)}
                    onRemoved={() => onSaveIcon(null)}
                  />
                  <p className="min-w-0 flex-1 text-[0.95rem] font-semibold">Photo de couverture</p>
                </div>
              )}

        </div>

        {/* Footer: toujours visible */}
        <div
          className="px-5 py-3 border-t border-border bg-popover shrink-0 flex gap-2"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}
        >
          {dirty ? (
            <>
              <Button onClick={() => onOpenChange(false)} variant="secondary" size="lg" className="flex-1">
                Annuler
              </Button>
              <Button onClick={handleSaveTrip} disabled={saving || !formValid} size="lg" className="flex-[2] shadow-section">
                {saving ? <Loader2 size={16} className="animate-spin" /> : "Enregistrer"}
              </Button>
            </>
          ) : (
            <Button onClick={() => void handleDone()} size="lg" className="flex-1">
              Terminé
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
