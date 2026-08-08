"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { formatRelativeTime } from "@/lib/utils";


export default function CreditsPage() {
  const balance = useQuery(api.credits.getMyBalance);
  const transactions = useQuery(api.credits.getMyTransactions);

  if (balance === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
      <div className="mb-8 border-b border-[var(--border)] pb-4">
        <div className="relative">
          {}
          <div className="absolute -left-4 top-1/2 w-2 h-px bg-[var(--color-navy)] -translate-y-1/2 hidden sm:block" />
          <h1 
            className="text-2xl font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight"
            style={{ textShadow: "2px 2px 0px var(--color-coral)" }}
          >
            CIRCLE KARMA
          </h1>
          <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mt-1 tracking-widest uppercase">
            [ INTERNAL KARMA BALANCE ]
          </p>
        </div>
      </div>

      {}
      <Card className="mb-6">
        <CardContent className="pt-10 pb-10 text-center relative overflow-hidden">
          {}
          <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: "linear-gradient(#1A2F4C 1px, transparent 1px), linear-gradient(90deg, #1A2F4C 1px, transparent 1px)", backgroundSize: "20px 20px" }}></div>
          
          <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mb-2 tracking-widest uppercase relative z-10">CURRENT BALANCE</p>
          <p className={`text-6xl font-mono font-bold relative z-10 ${
            (balance?.balance ?? 0) < 0
              ? "text-[var(--color-danger)]"
              : (balance?.balance ?? 0) > 0
                ? "text-[var(--color-navy)]"
                : "text-[var(--color-navy)]"
          }`}>
            {(balance?.balance ?? 0).toFixed(1)}
          </p>
          <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mt-2 tracking-widest uppercase relative z-10">KARMA</p>

          {}
          <div className="max-w-xs mx-auto mt-8 relative z-10">
            <div className="flex justify-between font-mono text-[10px] font-bold text-[var(--color-navy-light)] mb-1 uppercase tracking-wider">
              <span>DEBT LIMIT: {balance?.debtCeiling ?? -1}</span>
              <span>ZERO</span>
            </div>
            <div className="h-4 border border-[var(--color-navy-light)] flex overflow-hidden">
              <div
                className="h-full bg-[var(--color-navy)] transition-all duration-500"
                style={{
                  width: `${Math.max(5, Math.min(100, ((balance?.balance ?? 0) - (balance?.debtCeiling ?? -2)) / (2 - (balance?.debtCeiling ?? -2)) * 100))}%`,
                }}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 font-mono text-[10px] font-bold text-[var(--color-navy-light)] uppercase tracking-wider relative z-10">
            <span>COMPLETED TRADES: {balance?.completedTrades ?? 0}</span>
            <span>CEILING GROWS AT 1 COMPLETED TRADE</span>
          </div>
        </CardContent>
      </Card>

      {}
      <Card>
        <CardHeader>
          <CardTitle>TRANSACTION HISTORY</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions === undefined ? (
            <div className="flex justify-center p-8"><Spinner /></div>
          ) : transactions.length === 0 ? (
            <p className="font-sans text-sm text-[var(--color-navy-light)] text-center py-8">
              No transactions yet. Karma is earned and spent through open chain trades.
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
