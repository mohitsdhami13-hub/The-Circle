"use client";

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { computeEffortValue, formatRelativeTime } from "@/lib/utils";

export default function CreditsPage() {
  const currentUser = useQuery(api.users.currentUser);
  const balance = useQuery(api.credits.getMyBalance);
  const transactions = useQuery(api.credits.getMyTransactions);
  const myChains = useQuery(api.chains.listMyChains);
  const openOffers = useQuery(api.offers.listAllUnlocked);

  const createOpenChain = useMutation(api.chains.createOpenChain);
  const fulfillChain = useMutation(api.chains.fulfillChain);
  const cancelChain = useMutation(api.chains.cancelChain);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  if (balance === undefined || myChains === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  const currentBalance = balance?.balance ?? 0;
  const debtCeiling = balance?.debtCeiling ?? -1;

  const handleClaimOffer = async (offerId: Id<"offers">) => {
    if (!currentUser) return;
    setError("");
    setNotice("");
    setBusyId(offerId);
    try {
      await createOpenChain({ offerId, receiverUserId: currentUser._id });
      setNotice("Open Karma chain created. Coordinate with the giver and mark fulfilled when done.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not create open chain");
    } finally {
      setBusyId(null);
    }
  };

  const handleFulfill = async (chainId: Id<"chains">) => {
    setError("");
    setNotice("");
    setBusyId(chainId);
    try {
      await fulfillChain({ chainId });
      setNotice("Chain fulfilled — Karma balances updated.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not fulfill chain");
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (chainId: Id<"chains">) => {
    setError("");
    setNotice("");
    setBusyId(chainId);
    try {
      await cancelChain({ chainId });
      setNotice("Chain cancelled and offer returned to the campus pool.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not cancel chain");
    } finally {
      setBusyId(null);
    }
  };

  const progressWidth = Math.max(
    5,
    Math.min(100, ((currentBalance - debtCeiling) / (Math.max(2, currentBalance) - debtCeiling)) * 100)
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
      <div className="mb-8 border-b border-[var(--border)] pb-4">
        <div className="relative">
          <div className="absolute -left-4 top-1/2 w-2 h-px bg-[var(--color-navy)] -translate-y-1/2 hidden sm:block" />
          <h1
            className="text-2xl font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight"
            style={{ textShadow: "2px 2px 0px var(--color-coral)" }}
          >
            CIRCLE KARMA
          </h1>
          <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mt-1 tracking-widest uppercase">
            [ OPEN-CHAIN KARMA LEDGER & DEBT CEILING ]
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 bg-[var(--background-card)] border-2 border-[var(--color-danger)] px-4 py-3 text-sm font-mono text-[var(--color-danger)] tech-shadow">
          {error}
        </div>
      )}

      {notice && (
        <div className="mb-6 bg-[var(--background-card)] border-2 border-[var(--color-teal)] px-4 py-3 text-sm font-mono text-[var(--color-navy)] tech-shadow">
          {notice}
        </div>
      )}

      <Card className="mb-6">
        <CardContent className="pt-10 pb-10 text-center relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-10 pointer-events-none"
            style={{
              backgroundImage:
                "linear-gradient(#1A2F4C 1px, transparent 1px), linear-gradient(90deg, #1A2F4C 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />

          <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mb-2 tracking-widest uppercase relative z-10">
            CURRENT BALANCE
          </p>
          <p
            className={`text-6xl font-mono font-bold relative z-10 ${
              currentBalance < 0 ? "text-[var(--color-danger)]" : "text-[var(--color-navy)]"
            }`}
          >
            {currentBalance.toFixed(1)}
          </p>
          <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mt-2 tracking-widest uppercase relative z-10">
            KARMA
          </p>

          <div className="max-w-xs mx-auto mt-8 relative z-10">
            <div className="flex justify-between font-mono text-[10px] font-bold text-[var(--color-navy-light)] mb-1 uppercase tracking-wider">
              <span>DEBT LIMIT: {debtCeiling}</span>
              <span>ZERO</span>
            </div>
            <div className="h-4 border border-[var(--color-navy-light)] flex overflow-hidden">
              <div
                className="h-full bg-[var(--color-navy)] transition-all duration-500"
                style={{ width: `${progressWidth}%` }}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 font-mono text-[10px] font-bold text-[var(--color-navy-light)] uppercase tracking-wider relative z-10">
            <span>COMPLETED TRADES: {balance?.completedTrades ?? 0}</span>
            <span>CEILING EXPANDS TO -2 AFTER 1 COMPLETED TRADE</span>
          </div>
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>MY OPEN KARMA CHAINS ({myChains.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {myChains.length === 0 ? (
            <p className="font-sans text-sm text-[var(--color-navy-light)] text-center py-6">
              No open chains yet. Claim an open campus offer below when you can&apos;t form a direct loop.
            </p>
          ) : (
            <div className="space-y-3">
              {myChains.map((chain) => {
                const link = chain.links[0];
                if (!link) return null;
                const isGiver = currentUser?._id === link.giverId;

                return (
                  <div
                    key={chain._id}
                    className="p-4 border-[1.5px] border-[var(--border)] bg-[var(--background-offset)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-mono font-bold text-sm uppercase text-[var(--color-navy)]">
                          {link.skillName}
                        </span>
                        <Badge
                          variant={
                            chain.status === "fulfilled"
                              ? "success"
                              : chain.status === "expired"
                                ? "danger"
                                : "warning"
                          }
                        >
                          {chain.status}
                        </Badge>
                        <Badge variant={isGiver ? "success" : "info"}>
                          {isGiver ? `+${link.effortValue} KARMA` : `-${link.effortValue} KARMA`}
                        </Badge>
                      </div>
                      <p className="font-mono text-xs text-[var(--color-navy-light)]">
                        {link.giverName} → {link.receiverName} · {formatRelativeTime(chain.createdAt)}
                      </p>
                      {link.description && (
                        <p className="text-sm text-[var(--color-navy)] mt-1">{link.description}</p>
                      )}
                    </div>

                    {chain.status === "open" && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {isGiver ? (
                          <Badge variant="default">AWAITING RECEIVER</Badge>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handleFulfill(chain._id)}
                            isLoading={busyId === chain._id}
                          >
                            [ CONFIRM RECEIVED ]
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleCancel(chain._id)}
                          disabled={busyId === chain._id}
                          className="text-[var(--color-danger)]"
                        >
                          [ CANCEL ]
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>REQUEST AN OPEN OFFER WITH KARMA</CardTitle>
        </CardHeader>
        <CardContent>
          {openOffers === undefined ? (
            <div className="flex justify-center p-6"><Spinner /></div>
          ) : openOffers.length === 0 ? (
            <p className="font-sans text-sm text-[var(--color-navy-light)] text-center py-6">
              No open campus offers available right now.
            </p>
          ) : (
            <div className="space-y-3">
              {openOffers.slice(0, 10).map((offer) => {
                const cost = computeEffortValue(offer.effortUnits, offer.tier);
                const canAfford = currentBalance - cost >= debtCeiling - 1e-9;

                return (
                  <div
                    key={offer._id}
                    className="p-4 border-[1.5px] border-[var(--border)] bg-[var(--background-offset)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-mono font-bold text-sm uppercase text-[var(--color-navy)]">
                          {offer.skill.name}
                        </span>
                        <Badge variant="default">{cost} KARMA</Badge>
                        <span className="font-mono text-xs text-[var(--color-navy-light)]">
                          by {offer.owner.nickname || offer.owner.name}
                        </span>
                      </div>
                      <p className="text-sm text-[var(--color-navy-light)]">{offer.description}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={canAfford ? "primary" : "secondary"}
                      disabled={!canAfford || busyId === offer._id}
                      isLoading={busyId === offer._id}
                      onClick={() => handleClaimOffer(offer._id)}
                      className="shrink-0"
                    >
                      {canAfford ? "[ CLAIM WITH KARMA ]" : "[ OVER DEBT LIMIT ]"}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>TRANSACTION HISTORY</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions === undefined ? (
            <div className="flex justify-center p-8"><Spinner /></div>
          ) : transactions.length === 0 ? (
            <p className="font-sans text-sm text-[var(--color-navy-light)] text-center py-8">
              No transactions yet. Karma is earned and spent when open chains are fulfilled.
            </p>
          ) : (
            <div className="space-y-2">
              {transactions.map((tx) => (
                <div
                  key={tx._id}
                  className="flex items-center justify-between p-3 border-b border-[var(--border)] last:border-0"
                >
                  <div>
                    <p className="font-sans text-sm text-[var(--color-navy)]">{tx.reason}</p>
                    <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] uppercase mt-1">
                      {formatRelativeTime(tx.createdAt)}
                    </p>
                  </div>
                  <Badge variant={tx.amount >= 0 ? "success" : "danger"} size="md">
                    {tx.amount >= 0 ? "+" : ""}{tx.amount}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
