"use client";

import { useState } from "react";
import Link from "next/link";
import { m as motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ChevronDown, ChevronRight, Check, Loader2 } from "lucide-react";
import { formatCurrency, currencySymbol } from "@/lib/format-currency";
import { ParticipantAvatar } from "@/components/shared/ParticipantAvatar";
import { ParticipantPaymentSheet } from "./ParticipantPaymentSheet";
import { AllSettledEmpty } from "./AllSettledEmpty";
import { IAmSettledEmpty } from "./IAmSettledEmpty";
import { usePaymentInfo } from "@/hooks/usePaymentInfo";
import { formatIban, sharePaymentInfo, canNativeShare } from "@/lib/payment-links";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SectionLabel } from "@/components/shared/SectionLabel";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { EASE_OUT, spring } from "@/lib/motion";
import type { Balance, Participant, Settlement } from "@/types";

interface BalancesViewProps {
  myId: string | null;
  balances: Balance[];
  settlements: Settlement[];
  participants: Participant[];
  currency: string;
  onSettle: (settlement: Settlement) => Promise<void>;
  hasExpenses: boolean;
}

export function BalancesView({
  myId,
  balances,
  settlements,
  participants,
  currency,
  onSettle,
  hasExpenses,
}: BalancesViewProps) {
  const [openParticipant, setOpenParticipant] = useState<Participant | null>(null);
  const [othersOpen, setOthersOpen] = useState(false);
  const [allOpen, setAllOpen] = useState(!myId);
  const [debtTarget, setDebtTarget] = useState<Settlement | null>(null);

  if (settlements.length === 0) {
    return <AllSettledEmpty empty={!hasExpenses} />;
  }

  const myBalance = myId ? balances.find((b) => b.participantId === myId) : null;
  const meSettled = myBalance ? Math.abs(myBalance.net) < 0.005 : false;

  const theyOweMe = myId
    ? settlements.filter((s) => s.toId === myId)
    : [];
  const iOweThem = myId
    ? settlements.filter((s) => s.fromId === myId)
    : [];
  const otherSettlements = myId
    ? settlements.filter((s) => s.fromId !== myId && s.toId !== myId)
    : settlements;

  const participantBy = (id: string) => participants.find((p) => p.id === id);

  const formatMoney = (n: number) => formatCurrency(n, currency);

  return (
    <Stagger step={0.05} className="space-y-6">
      {meSettled && (
        <StaggerItem>
          <div className="rounded-[1.75rem] bg-card p-5 shadow-card">
            <IAmSettledEmpty />
          </div>
        </StaggerItem>
      )}

      {iOweThem.length > 0 && (
        <StaggerItem>
          <SectionLabel>Tu dois</SectionLabel>
          <ul className="overflow-hidden rounded-[1.5rem] bg-card shadow-card">
            {iOweThem.map((s, i) => {
              const to = participantBy(s.toId);
              if (!to) return null;
              return (
                <BalanceRow
                  key={`${s.fromId}-${s.toId}`}
                  participant={to}
                  amount={formatMoney(s.amount)}
                  tone="negative"
                  first={i === 0}
                  onClick={() => setDebtTarget(s)}
                  action="Régler"
                />
              );
            })}
          </ul>
        </StaggerItem>
      )}

      {theyOweMe.length > 0 && (
        <StaggerItem>
          <SectionLabel>On te doit</SectionLabel>
          <ul className="overflow-hidden rounded-[1.5rem] bg-card shadow-card">
            {theyOweMe.map((s, i) => {
              const from = participantBy(s.fromId);
              if (!from) return null;
              return (
                <BalanceRow
                  key={`${s.fromId}-${s.toId}`}
                  participant={from}
                  amount={formatMoney(s.amount)}
                  tone="positive"
                  first={i === 0}
                  onClick={() => setDebtTarget(s)}
                  action="Reçu ?"
                />
              );
            })}
          </ul>
        </StaggerItem>
      )}

      {otherSettlements.length > 0 && (
        <StaggerItem>
          <div className="overflow-hidden rounded-[1.5rem] bg-card shadow-card">
            <button
              type="button"
              onClick={() => setOthersOpen((v) => !v)}
              aria-expanded={othersOpen}
              className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-foreground/[0.03]"
            >
              <span className="flex items-center gap-2 font-semibold">
                {myId ? "Entre les autres" : "Remboursements"}
                <span className="tabular rounded-full bg-foreground/[0.07] px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                  {otherSettlements.length}
                </span>
              </span>
              <motion.span animate={{ rotate: othersOpen ? 180 : 0 }} transition={spring}>
                <ChevronDown size={18} className="text-muted-foreground" />
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {othersOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.35, ease: EASE_OUT }}
                  className="overflow-hidden"
                >
                  <ul className="border-t border-border">
                    {otherSettlements.map((s, i) => {
                      const from = participantBy(s.fromId);
                      const to = participantBy(s.toId);
                      if (!from || !to) return null;
                      return (
                        <ThirdPartyRow
                          key={`${s.fromId}-${s.toId}`}
                          from={from}
                          to={to}
                          amount={s.amount}
                          currency={currency}
                          first={i === 0}
                          onSettle={() => onSettle(s)}
                        />
                      );
                    })}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </StaggerItem>
      )}

      {balances.length > 0 && (
        <StaggerItem>
          <button
            type="button"
            onClick={() => setAllOpen((v) => !v)}
            aria-expanded={allOpen}
            className="mb-2.5 flex min-h-11 w-full items-center justify-between rounded-full px-1 font-semibold"
          >
            Détail de chacun
            <ChevronDown size={18} className={cn("text-muted-foreground transition-transform", allOpen && "rotate-180")} aria-hidden="true" />
          </button>
          {allOpen && (() => {
            const max = Math.max(...balances.map((b) => Math.abs(b.net)), 0.01);
            const sorted = [...balances].sort((a, b) => b.net - a.net);
            return (
              <div className="overflow-hidden rounded-[1.5rem] bg-card shadow-card">
                {sorted.map((balance, i) => {
                  const p = participantBy(balance.participantId);
                  if (!p) return null;
                  const isCreditor = balance.net > 0.005;
                  const isDebtor = balance.net < -0.005;
                  const width = `${(Math.abs(balance.net) / max) * 100}%`;
                  return (
                    <button
                      key={balance.participantId}
                      type="button"
                      onClick={() => setOpenParticipant(p)}
                      disabled={p.id === myId}
                      className={cn(
                        "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-foreground/[0.03]",
                        i > 0 && "border-t border-border"
                      )}
                    >
                      <ParticipantAvatar participant={p} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="truncate text-[0.95rem] font-medium">
                            {p.name}
                            {p.id === myId && <span className="ml-1.5 text-sm font-normal text-muted-foreground">toi</span>}
                          </span>
                          <span
                            className={cn(
                              "tabular shrink-0 text-sm font-semibold",
                              isCreditor ? "text-positive" : isDebtor ? "text-negative" : "text-muted-foreground"
                            )}
                          >
                            {isCreditor ? "+" : isDebtor ? "−" : ""}
                            {formatMoney(Math.abs(balance.net))}
                          </span>
                        </span>
                        {/* Diverging bar from the centre: left = owes the group, right = is owed. */}
                        <span aria-hidden="true" className="relative mt-2 flex h-1.5 items-center rounded-full bg-foreground/[0.06]">
                          <span className="absolute -inset-y-1 left-1/2 w-px bg-foreground/20" />
                          <span className="flex h-full w-1/2 justify-end">
                            {isDebtor && (
                              <motion.span
                                initial={{ width: 0 }}
                                animate={{ width }}
                                transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.1 + i * 0.04 }}
                                className="h-full rounded-l-full bg-rose-500"
                              />
                            )}
                          </span>
                          <span className="flex h-full w-1/2">
                            {isCreditor && (
                              <motion.span
                                initial={{ width: 0 }}
                                animate={{ width }}
                                transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.1 + i * 0.04 }}
                                className="h-full rounded-r-full bg-emerald-500"
                              />
                            )}
                          </span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </StaggerItem>
      )}

      <ParticipantPaymentSheet
        open={!!openParticipant}
        onOpenChange={(open) => { if (!open) setOpenParticipant(null); }}
        participant={openParticipant}
      />

      <SettleDebtDialog
        settlement={debtTarget}
        from={debtTarget ? participantBy(debtTarget.fromId) ?? null : null}
        to={debtTarget ? participantBy(debtTarget.toId) ?? null : null}
        currency={currency}
        incoming={!!myId && debtTarget?.toId === myId}
        onClose={() => setDebtTarget(null)}
        onSettle={onSettle}
      />
    </Stagger>
  );
}

// ─── BalanceRow ───────────────────────────────────────────────────────────────

function BalanceRow({
  participant,
  amount,
  tone,
  first,
  onClick,
  action,
}: {
  participant: Participant;
  amount: string;
  tone: "positive" | "negative";
  first?: boolean;
  onClick: () => void;
  action?: string;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center gap-3.5 px-4 text-left transition-colors active:bg-secondary"
      >
        <ParticipantAvatar participant={participant} size="md" />
        <span className={cn("flex min-w-0 flex-1 items-center gap-3 py-3.5", !first && "border-t border-border")}>
          <span className="min-w-0 flex-1 truncate font-semibold">{participant.name}</span>
          <span
            className={cn(
              "tabular shrink-0 font-display text-[1.0625rem] font-bold",
              tone === "positive" ? "text-positive" : "text-negative"
            )}
          >
            {amount}
          </span>
          {action ? (
            <span className="shrink-0 rounded-full bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground">{action}</span>
          ) : (
            <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
          )}
        </span>
      </button>
    </li>
  );
}

// ─── ThirdPartyRow (used inside "Entre les autres" collapsible) ───────────────

function ThirdPartyRow({
  from,
  to,
  amount,
  currency,
  first,
  onSettle,
}: {
  from: Participant;
  to: Participant;
  amount: number;
  currency: string;
  first?: boolean;
  onSettle: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onSettle();
      setConfirming(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <li>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="flex w-full items-center px-4 text-left transition-colors active:bg-secondary"
        >
          <span className={cn("flex min-w-0 flex-1 items-center gap-2.5 py-3.5", !first && "border-t border-border")}>
            <ParticipantAvatar participant={from} size="xs" />
            <span className="truncate text-[0.95rem] font-medium">{from.name}</span>
            <ArrowRight size={14} className="shrink-0 text-muted-foreground" />
            <ParticipantAvatar participant={to} size="xs" />
            <span className="min-w-0 flex-1 truncate text-[0.95rem] font-medium">{to.name}</span>
            <span className="tabular shrink-0 font-semibold">{formatCurrency(amount, currency)}</span>
          </span>
        </button>
      </li>

      <Dialog open={confirming} onOpenChange={(o) => { if (!o && !loading) setConfirming(false); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Marquer comme réglé ?</DialogTitle>
          </DialogHeader>
          <p className="text-[0.95rem] text-muted-foreground">
            {from.name} a remboursé {to.name} de{" "}
            <span className="tabular font-semibold text-foreground">
              {formatCurrency(amount, currency)}
            </span>
            .
          </p>
          <DialogFooter className="gap-2">
            <Button variant="secondary" onClick={() => setConfirming(false)} disabled={loading}>
              Annuler
            </Button>
            <Button onClick={handleConfirm} disabled={loading}>
              {loading ? <Loader2 size={15} className="animate-spin" /> : "Régler"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── SettleDebtDialog ─────────────────────────────────────────────────────────

function SettleDebtDialog({
  settlement,
  from,
  to,
  currency,
  incoming,
  onClose,
  onSettle,
}: {
  /** L'argent vient vers moi : je confirme l'avoir reçu et je peux relancer avec MES infos. */
  incoming: boolean;
  settlement: Settlement | null;
  from: Participant | null;
  to: Participant | null;
  currency: string;
  onClose: () => void;
  onSettle: (s: Settlement) => Promise<void>;
}) {
  const { info, loading: loadingInfo } = usePaymentInfo(to?.id ?? null);
  const [loading, setLoading] = useState(false);
  const [shared, setShared] = useState<null | "shared" | "copied">(null);

  const handleConfirm = async () => {
    if (!settlement) return;
    setLoading(true);
    try {
      await onSettle(settlement);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (!to || !settlement) return;
    const result = await sharePaymentInfo({
      recipientName: to.name,
      iban: info?.iban ?? null,
      phone: info?.phone ?? null,
      amount: settlement.amount,
      currencyLabel: currencySymbol(currency),
    });
    if (result !== "cancelled") {
      setShared(result);
      setTimeout(() => setShared(null), 1800);
    }
  };

  return (
    <Dialog
      open={!!settlement}
      onOpenChange={(o) => { if (!o && !loading) onClose(); }}
    >
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{incoming ? "Remboursement reçu ?" : "Rembourser"}</DialogTitle>
        </DialogHeader>

        {settlement && from && to && (
          <div className="space-y-4">
            <div className="rounded-[1.25rem] bg-secondary px-4 py-5 text-center">
              <div className="flex items-center justify-center gap-2">
                <ParticipantAvatar participant={from} size="sm" />
                <ArrowRight size={16} className="text-muted-foreground" />
                <ParticipantAvatar participant={to} size="sm" />
              </div>
              <p className="tabular mt-3 font-display text-[2.25rem] leading-none font-extrabold tracking-tight">
                {formatCurrency(settlement.amount, currency)}
              </p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {incoming ? `${from.name} te doit` : `Tu dois à ${to.name}`}
              </p>
            </div>

            {loadingInfo ? (
              <div className="flex items-center justify-center py-2">
                <Loader2 size={16} className="animate-spin text-muted-foreground" />
              </div>
            ) : info && (info.iban || info.phone) ? (
              <div className="space-y-2">
                <p className="px-1 text-sm font-semibold text-muted-foreground">{incoming ? "Tes infos de paiement" : `Infos de ${to.name}`}</p>
                {info.iban && (
                  <CopyRow label="IBAN" display={formatIban(info.iban)} raw={info.iban} mono />
                )}
                {info.phone && (
                  <CopyRow label="Téléphone" display={info.phone} raw={info.phone} />
                )}
                <CopyRow
                  label="Montant"
                  display={formatCurrency(settlement.amount, currency)}
                  raw={settlement.amount.toFixed(2)}
                  mono
                />
                <button
                  type="button"
                  onClick={handleShare}
                  className="pressable flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary/10 text-sm font-semibold text-primary transition-colors hover:bg-primary/15"
                >
                  {shared === "shared" ? <><Check size={14} /> Partagé</>
                    : shared === "copied" ? <><Check size={14} /> Copié</>
                    : incoming ? `Relancer ${from.name}`
                    : canNativeShare() ? "Partager pour rembourser"
                    : "Copier toutes les infos"}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  {incoming ? (
                    <>
                      Ajoute ton IBAN pour qu&apos;on puisse te payer :{" "}
                      <Link href="/settings/payments" className="font-semibold text-foreground underline underline-offset-4">Réglages</Link>
                    </>
                  ) : (
                    `${to.name} n'a pas renseigné ses infos de paiement.`
                  )}
                </p>
                {incoming && (
                  <button
                    type="button"
                    onClick={handleShare}
                    className="pressable flex h-11 w-full items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
                  >
                    {shared ? "Envoyé" : `Relancer ${from.name}`}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button onClick={handleConfirm} disabled={loading}>
            {loading ? <Loader2 size={15} className="animate-spin" /> : incoming ? "Oui, reçu" : "C'est payé"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CopyRow({
  label,
  display,
  raw,
  mono = false,
}: {
  label: string;
  display: string;
  raw: string;
  mono?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(raw);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* */
    }
  };
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-secondary px-4 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className={cn("text-[0.95rem] text-foreground", mono ? "font-mono tracking-wide break-all" : "truncate")}>
          {display}
        </p>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className="flex h-9 min-w-16 items-center justify-center rounded-full px-3 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
      >
        {copied ? <Check size={14} className="text-positive" /> : "Copier"}
      </button>
    </div>
  );
}
