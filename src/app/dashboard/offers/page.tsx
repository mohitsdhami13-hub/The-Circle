"use client";

import { useState, Suspense } from "react";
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
import { useSearchParams } from "next/navigation";

type SkillCategory = "academic" | "creative" | "technical" | "physical" | "misc";
type Tier = "general" | "skilled" | "custom";

function OffersRouteWrapper() {
  const searchParams = useSearchParams();
  const prefillSkill = searchParams.get("prefillSkill");
  const prefillDescription = searchParams.get("prefillDescription");
  const prefillKey = `${prefillSkill ?? ""}|${prefillDescription ?? ""}`;

  return (
    <OffersContent
      key={prefillKey}
      prefillSkill={prefillSkill}
      prefillDescription={prefillDescription}
    />
  );
}

function OffersContent({
  prefillSkill,
  prefillDescription,
}: {
  prefillSkill: string | null;
  prefillDescription: string | null;
}) {
  const myOffers = useQuery(api.offers.listMine);
  const skills = useQuery(api.skills.list, {});
  const createOffer = useMutation(api.offers.create);
  const removeOffer = useMutation(api.offers.remove);
  const runMatching = useMutation(api.tradeLoops.runMatching);
  const createSkill = useMutation(api.skills.create);
  const generateUploadUrl = useMutation(api.offers.generateUploadUrl);

  const [showForm, setShowForm] = useState(Boolean(prefillSkill));
  const [skillId, setSkillId] = useState(prefillSkill || "");
  const [customSkillName, setCustomSkillName] = useState("");
  const [customSkillCategory, setCustomSkillCategory] = useState<SkillCategory>("academic");
  const [effortUnits, setEffortUnits] = useState(2);
  const [tier, setTier] = useState<Tier>("general");
  const [description, setDescription] = useState(prefillDescription || "");
  const [image, setImage] = useState<File | null>(null);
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

      let imageId: Id<"_storage"> | undefined = undefined;
      if (image) {
        const postUrl = await generateUploadUrl({});
        const result = await fetch(postUrl, {
          method: "POST",
          headers: { "Content-Type": image.type },
          body: image,
        });
        if (!result.ok) {
          throw new Error("Image upload failed. Please try a smaller image.");
        }
        const { storageId } = (await result.json()) as { storageId: Id<"_storage"> };
        imageId = storageId;
      }

      await createOffer({
        skillId: finalSkillId as Id<"skills">,
        effortUnits,
        tier,
        description,
        ...(imageId ? { imageId } : {}),
      });

      await runMatching({});

      setSkillId("");
      setCustomSkillName("");
      setCustomSkillCategory("academic");
      setEffortUnits(2);
      setTier("general");
      setDescription("");
      setImage(null);
      setShowForm(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create offer");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (offerId: Id<"offers">) => {
    try {
      await removeOffer({ offerId });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete offer");
    }
  };

  const skillOptions = [
    ...(skills?.map((s) => ({
      value: s._id,
      label: `${s.name} (${CATEGORY_CONFIG[s.category]?.label ?? s.category})`,
    })) ?? []),
    { value: "new", label: "+ Add custom skill..." },
  ];

  if (myOffers === undefined) {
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
            className="text-2xl font-mono font-bold text-[var(--color-navy)] uppercase drop-shadow-[2px_2px_0px_var(--color-coral)]"
          >
            MY OFFERS
          </h1>
          <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mt-1 tracking-widest uppercase">
            [ SKILLS AND FAVORS YOU CAN GIVE ]
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? "[CANCEL]" : "[+ NEW OFFER]"}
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
            <CardTitle>CREATE NEW OFFER</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <Select
                id="offer-skill"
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
                    placeholder="e.g. 3D Modeling"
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
                  id="offer-tier"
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
                id="offer-description"
                label="Description"
                placeholder="Describe what you can offer..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />

              <div className="space-y-1.5">
                <label className="block font-mono text-sm font-bold uppercase tracking-wider text-[var(--color-navy)]">
                  Offer Image (Optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImage(e.target.files?.[0] || null)}
                  className="w-full bg-[var(--background)] border-[1.5px] border-[var(--color-navy)] px-3 py-2 font-mono text-sm"
                />
              </div>

              {error && (
                <div className="bg-[var(--background-card)] border-2 border-[var(--color-danger)] px-4 py-3 text-sm font-mono text-[var(--color-danger)] tech-shadow">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-4 font-bold tracking-widest text-sm uppercase bg-[var(--color-navy)] text-[var(--background)] hover:bg-[var(--color-navy-light)] border-2 border-transparent hover:border-current transition-all"
              >
                {isSubmitting ? <Spinner size="sm" /> : "CREATE OFFER"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="mb-8 font-mono text-xs font-bold tracking-widest uppercase opacity-60 border-b border-current pb-2">
        YOUR OFFERS
      </div>

      {myOffers.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <div className="inline-flex h-16 w-16 mb-4 items-center justify-center bg-[var(--color-blue-soft)] border-[1.5px] border-[var(--color-navy)] text-[var(--color-navy)]">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <h3 className="text-xl font-mono font-bold text-[var(--color-navy)] tracking-tight mb-2 uppercase">NO OFFERS DETECTED</h3>
            <p className="font-sans text-[var(--color-navy-light)]">
              You haven&apos;t created any offers yet. Click &quot;[+ NEW OFFER]&quot; to get started.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {myOffers.map((offer) => (
            <Card key={offer._id} className="hover:-translate-y-0.5 transition-transform">
              <CardContent className="py-5">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <h3 className="font-bold font-mono text-lg text-[var(--color-navy)] tracking-tight uppercase">
                        {offer.skill?.name ?? "Unknown Skill"}
                      </h3>
                      {offer.status === "locked" && <Badge variant="warning">LOCKED</Badge>}
                      {offer.status === "fulfilled" && <Badge variant="success">FULFILLED</Badge>}
                      {offer.skill?.category && (
                        <span className={`inline-flex items-center font-mono font-bold uppercase tracking-tight rounded-sm px-2 py-0.5 text-xs ${CATEGORY_CONFIG[offer.skill.category]?.color}`}>
                          {CATEGORY_CONFIG[offer.skill.category]?.label}
                        </span>
                      )}
                      <span className={`inline-flex items-center font-mono font-bold uppercase tracking-tight rounded-sm px-2 py-0.5 text-xs ${TIER_CONFIG[offer.tier]?.color}`}>
                        {TIER_CONFIG[offer.tier]?.label}
                      </span>
                    </div>
                    <p className="text-sm font-sans text-[var(--color-navy-light)] mb-3">{offer.description}</p>

                    {offer.imageUrl && (
                      <div className="mb-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={offer.imageUrl}
                          alt="Offer preview"
                          className="max-h-48 rounded border border-[var(--border)] object-contain bg-[var(--background-offset)]"
                        />
                      </div>
                    )}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs font-mono font-bold text-[var(--color-navy-light)]">
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        EFFORT: {formatEffort(offer.effortUnits)}
                      </span>
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                        VALUE: {computeEffortValue(offer.effortUnits, offer.tier)} HRS
                      </span>
                    </div>
                  </div>
                  {offer.status === "open" && !offer.locked && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(offer._id)}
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

export default function OffersPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-20"><Spinner size="lg" /></div>}>
      <OffersRouteWrapper />
    </Suspense>
  );
}
