"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { formatEffort, computeEffortValue, CATEGORY_CONFIG, TIER_CONFIG } from "@/lib/utils";
import { Id } from "../../../../convex/_generated/dataModel";

type SkillCategory = "academic" | "creative" | "technical" | "physical" | "misc";
type Tier = "general" | "skilled" | "custom";

const VALID_CATEGORIES = new Set<SkillCategory>([
  "academic",
  "creative",
  "technical",
  "physical",
  "misc",
]);

export default function WantsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-[60vh]"><Spinner size="lg" /></div>}>
      <WantsRouteWrapper />
    </Suspense>
  );
}

function WantsRouteWrapper() {
  const searchParams = useSearchParams();
  const prefillSkill = searchParams.get("prefillSkill");
  const prefillDescription = searchParams.get("prefillDescription");
  const prefillText = searchParams.get("prefillText");
  const prefillCategory = searchParams.get("prefillCategory");
  const prefillKey = `${prefillSkill ?? ""}|${prefillDescription ?? ""}|${prefillText ?? ""}|${prefillCategory ?? ""}`;

  return (
    <WantsContent
      key={prefillKey}
      prefillSkill={prefillSkill}
      prefillDescription={prefillDescription}
      prefillText={prefillText}
      prefillCategory={prefillCategory}
    />
  );
}

function WantsContent({
  prefillSkill,
  prefillDescription,
  prefillText,
  prefillCategory,
}: {
  prefillSkill: string | null;
  prefillDescription: string | null;
  prefillText: string | null;
  prefillCategory: string | null;
}) {
  const myWants = useQuery(api.wants.listMine);
  const skills = useQuery(api.skills.list, {});
  const createWant = useMutation(api.wants.create);
  const removeWant = useMutation(api.wants.remove);
  const runMatching = useMutation(api.tradeLoops.runMatching);
  const createSkill = useMutation(api.skills.create);

  const [showForm, setShowForm] = useState(
    Boolean(prefillSkill || prefillDescription || prefillText)
  );
  const [skillId, setSkillId] = useState(prefillSkill || (prefillText ? "new" : ""));
  const [customSkillName, setCustomSkillName] = useState("");
  const [customSkillCategory, setCustomSkillCategory] = useState<SkillCategory>(
    prefillCategory && VALID_CATEGORIES.has(prefillCategory as SkillCategory)
      ? (prefillCategory as SkillCategory)
      : "academic"
  );
  const [effortUnits, setEffortUnits] = useState(2);
  const [tier, setTier] = useState<Tier>("general");
  const [description, setDescription] = useState(prefillDescription || prefillText || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillId) return;
    if (skillId === "new" && !customSkillName.trim()) {
      setError("Please enter a name for your custom skill");
      return;
    }
    setIsSubmitting(true);
    setError("");

    try {
      let finalSkillId = skillId;

      if (skillId === "new") {
        finalSkillId = await createSkill({
          name: customSkillName.trim(),
          category: customSkillCategory,
        });
      }

      await createWant({
        skillId: finalSkillId as Id<"skills">,
        effortUnits,
        tier,
        description,
      });

      await runMatching({});

      setSkillId("");
      setCustomSkillName("");
      setCustomSkillCategory("academic");
      setEffortUnits(2);
      setTier("general");
      setDescription("");
      setShowForm(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create want");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (wantId: Id<"wants">) => {
    try {
      await removeWant({ wantId });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete want");
    }
  };

  const skillOptions = [
    ...(skills?.map((s) => ({
      value: s._id,
      label: `${s.name} (${CATEGORY_CONFIG[s.category]?.label ?? s.category})`,
    })) ?? []),
    { value: "new", label: "+ Add custom skill..." },
  ];

  if (myWants === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
      <div className="flex items-center justify-between mb-8 border-b border-[var(--border)] pb-4">
        <div className="relative">
          <div className="absolute -left-4 top-1/2 w-2 h-px bg-[var(--color-navy)] -translate-y-1/2 hidden sm:block" />
          <h1
            className="text-2xl font-mono font-bold text-[var(--color-navy)] uppercase drop-shadow-[2px_2px_0px_var(--color-teal)]"
          >
            MY REQUESTS
          </h1>
          <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mt-1 tracking-widest uppercase">
            [ SKILLS AND FAVORS YOU&apos;RE LOOKING FOR ]
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? "[CANCEL]" : "[+ NEW REQUEST]"}
        </Button>
      </div>

      {error && !showForm && (
        <div className="mb-6 bg-[var(--background-card)] border-2 border-[var(--color-danger)] px-4 py-3 text-sm font-mono text-[var(--color-danger)] tech-shadow">
          {error}
        </div>
      )}

      {showForm && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>WHAT DO YOU NEED?</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <Select
                id="want-skill"
                label="Skill"
                options={skillOptions}
                placeholder="Select a skill..."
                value={skillId}
                onChange={(e) => setSkillId(e.target.value)}
                required
              />

              {skillId === "new" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded border-2 border-dashed border-[var(--border)] p-4 bg-[var(--background-offset)]">
                  <Input
                    id="custom-skill-name"
                    label="New Skill Name"
                    placeholder="e.g. Graphic Design"
                    value={customSkillName}
                    onChange={(e) => setCustomSkillName(e.target.value)}
                    required
                  />
                  <Select
                    id="custom-skill-cat"
                    label="Category"
                    options={[
                      { value: "academic", label: "Academic" },
                      { value: "creative", label: "Creative" },
                      { value: "technical", label: "Technical" },
                      { value: "physical", label: "Physical / Labor" },
                      { value: "misc", label: "Miscellaneous" },
                    ]}
                    value={customSkillCategory}
                    onChange={(e) => setCustomSkillCategory(e.target.value as SkillCategory)}
                    required
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block font-mono text-sm font-bold uppercase tracking-wider text-[var(--color-navy)]">
                    Effort ({formatEffort(effortUnits)})
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="8"
                    value={effortUnits}
                    onChange={(e) => setEffortUnits(parseInt(e.target.value, 10))}
                    className="w-full accent-[var(--color-navy)]"
                  />
                  <div className="flex justify-between text-xs font-mono font-bold text-[var(--color-navy-light)]">
                    <span>30 MIN</span>
                    <span>4 HRS</span>
                  </div>
                </div>

                <Select
                  id="want-tier"
                  label="Tier"
                  options={[
                    { value: "general", label: "General (1×)" },
                    { value: "skilled", label: "Skilled (1.5×)" },
                    { value: "custom", label: "Custom (2×)" },
                  ]}
                  value={tier}
                  onChange={(e) => setTier(e.target.value as Tier)}
                />
              </div>

              <div className="text-sm font-mono text-[var(--color-navy-light)] font-bold">
                EFFECTIVE EFFORT VALUE:{" "}
                <span className="font-bold text-[var(--color-navy)] bg-[var(--background-offset)] border border-[var(--border)] px-2 py-0.5 rounded-sm">
                  {computeEffortValue(effortUnits, tier)} HRS
                </span>
              </div>

              <Input
                id="want-description"
                label="Description"
                placeholder="Describe what you need..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />

              {error && (
                <div className="bg-[var(--background-card)] border-2 border-[var(--color-danger)] px-4 py-3 text-sm font-mono text-[var(--color-danger)] tech-shadow">
                  {error}
                </div>
              )}

              <Button type="submit" isLoading={isSubmitting} className="w-full mt-4">
                CREATE REQUEST
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {myWants.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <div className="inline-flex h-16 w-16 mb-4 items-center justify-center bg-[var(--color-blue-soft)] border-[1.5px] border-[var(--color-navy)] text-[var(--color-navy)]">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <h3 className="text-xl font-mono font-bold text-[var(--color-navy)] tracking-tight mb-2 uppercase">NO REQUESTS DETECTED</h3>
            <p className="font-sans text-[var(--color-navy-light)]">
              You haven&apos;t listed any requests yet. Click &quot;[+ NEW REQUEST]&quot; to tell others what you need!
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {myWants.map((want) => (
            <Card key={want._id} className="hover:-translate-y-0.5 transition-transform">
              <CardContent className="py-5">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <h3 className="font-bold font-mono text-lg text-[var(--color-navy)] tracking-tight uppercase">
                        {want.skill?.name ?? "Unknown Skill"}
                      </h3>
                      {want.status === "locked" && <Badge variant="warning">LOCKED</Badge>}
                      {want.status === "fulfilled" && <Badge variant="success">FULFILLED</Badge>}
                      {want.skill?.category && (
                        <span className={`inline-flex items-center font-mono font-bold uppercase tracking-tight rounded-sm px-2 py-0.5 text-xs ${CATEGORY_CONFIG[want.skill.category]?.color}`}>
                          {CATEGORY_CONFIG[want.skill.category]?.label}
                        </span>
                      )}
                      <span className={`inline-flex items-center font-mono font-bold uppercase tracking-tight rounded-sm px-2 py-0.5 text-xs ${TIER_CONFIG[want.tier]?.color}`}>
                        {TIER_CONFIG[want.tier]?.label}
                      </span>
                    </div>
                    <p className="text-sm font-sans text-[var(--color-navy-light)] mb-3">{want.description}</p>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs font-mono font-bold text-[var(--color-navy-light)]">
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        EFFORT: {formatEffort(want.effortUnits)}
                      </span>
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                        VALUE: {computeEffortValue(want.effortUnits, want.tier)} HRS
                      </span>
                    </div>
                  </div>
                  {want.status === "open" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(want._id)}
                      className="text-[var(--color-danger)] hover:bg-[#F8D7DA]"
                    >
                      [DELETE]
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
