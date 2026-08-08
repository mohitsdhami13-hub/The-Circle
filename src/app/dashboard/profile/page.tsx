"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { ReputationStars } from "@/components/ReputationStars";
import { Id } from "../../../../convex/_generated/dataModel";

const EMOJI_OPTIONS = [
  "🧑‍💻", "🎓", "🎨", "📸", "🎵", "⚡", "🔬", "📚",
  "🏋️", "🧘", "🌱", "🎮", "✍️", "🎭", "🛠️", "🧠",
  "🦊", "🐱", "🐶", "🦄", "🐼", "🦁", "🐸", "🦉",
];

const CATEGORY_COLORS: Record<string, string> = {
  academic: "var(--color-teal)",
  creative: "var(--color-coral)",
  technical: "var(--color-amber)",
  physical: "var(--color-navy)",
  misc: "var(--color-navy-light)",
};

export default function ProfilePage() {
  const currentUser = useQuery(api.users.currentUser);
  const allSkills = useQuery(api.skills.list, {});
  const updateProfile = useMutation(api.users.updateProfile);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [bio, setBio] = useState("");
  const [contact, setContact] = useState("");
  const [avatarEmoji, setAvatarEmoji] = useState("🧑‍💻");
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [skillSearch, setSkillSearch] = useState("");

  const startEditing = () => {
    setName(currentUser?.name ?? "");
    setNickname(currentUser?.nickname ?? "");
    setBio(currentUser?.bio ?? "");
    setContact(currentUser?.contact ?? "");
    setAvatarEmoji(currentUser?.avatarEmoji ?? "🧑‍💻");
    setSelectedSkillIds((currentUser?.profileSkillIds as string[]) ?? []);
    setIsEditing(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateProfile({
        name,
        contact,
        nickname,
        avatarEmoji,
        bio,
        profileSkillIds: selectedSkillIds as Id<"skills">[],
      });
      setIsEditing(false);
      setShowEmojiPicker(false);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleSkill = (skillId: string) => {
    setSelectedSkillIds((prev) =>
      prev.includes(skillId)
        ? prev.filter((id) => id !== skillId)
        : [...prev, skillId]
    );
  };

  if (currentUser === undefined || allSkills === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  const filteredSkills = allSkills?.filter((s) =>
    s.name.toLowerCase().includes(skillSearch.toLowerCase())
  );

  
  const skillsByCategory = new Map<string, typeof allSkills>();
  for (const skill of filteredSkills ?? []) {
    const cat = skill.category;
    if (!skillsByCategory.has(cat)) skillsByCategory.set(cat, []);
    skillsByCategory.get(cat)!.push(skill);
  }

  
  const profileSkillNames = (currentUser?.profileSkillIds ?? []).map((id) => {
    const skill = allSkills?.find((s) => s._id === id);
    return skill ? { name: skill.name, category: skill.category } : null;
  }).filter(Boolean) as { name: string; category: string }[];

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
      <div className="mb-8 border-b border-[var(--border)] pb-4">
        <div className="relative">
          <div className="absolute -left-4 top-1/2 w-2 h-px bg-[var(--color-navy)] -translate-y-1/2 hidden sm:block" />
          <h1
            className="text-2xl font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight"
            style={{ textShadow: "2px 2px 0px var(--color-teal)" }}
          >
            OPERATOR PROFILE
          </h1>
          <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] mt-1 tracking-widest uppercase">
            [ IDENTITY & REPUTATION METRICS ]
          </p>
        </div>
      </div>

      {}
      <Card className="mb-6">
        <CardContent className="pt-8 relative">
          {isEditing ? (
            
            <div className="space-y-6">
              {}
              <div className="flex flex-col items-center gap-3">
                <button
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className="h-24 w-24 bg-[var(--color-blue-soft)] border-2 border-[var(--color-navy)] flex items-center justify-center text-5xl hover:border-[var(--color-teal)] transition-colors relative group"
                >
                  {avatarEmoji}
                  <span className="absolute -bottom-1 -right-1 w-6 h-6 bg-[var(--color-teal)] border-2 border-[var(--color-navy)] flex items-center justify-center text-[10px] text-[var(--background)] font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                    ✎
                  </span>
                </button>
                {showEmojiPicker && (
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 p-3 border-2 border-[var(--border)] bg-[var(--background)] max-w-sm">
                    {EMOJI_OPTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => {
                          setAvatarEmoji(emoji);
                          setShowEmojiPicker(false);
                        }}
                        className={`w-9 h-9 flex items-center justify-center text-xl border-2 hover:border-[var(--color-teal)] transition-colors ${
                          avatarEmoji === emoji
                            ? "border-[var(--color-teal)] bg-[var(--color-blue-soft)]"
                            : "border-transparent"
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
                <p className="font-mono text-[10px] text-[var(--color-navy-light)] uppercase tracking-widest">
                  Click to change icon
                </p>
              </div>

              <div className="max-w-sm mx-auto space-y-4">
                <Input
                  id="edit-name"
                  label="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <Input
                  id="edit-nickname"
                  label="Nickname / Handle"
                  placeholder="e.g. CodeWizard42"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                />
                <div>
                  <label
                    htmlFor="edit-bio"
                    className="block text-sm font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight mb-1"
                  >
                    Bio
                  </label>
                  <textarea
                    id="edit-bio"
                    className="w-full px-3 py-2 border-2 border-[var(--border)] bg-[var(--background)] text-sm font-sans text-[var(--color-navy)] focus:border-[var(--color-teal)] focus:outline-none resize-none"
                    rows={3}
                    maxLength={200}
                    placeholder="Tell others about yourself..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                  <p className="text-right font-mono text-[10px] text-[var(--color-navy-light)] mt-0.5">
                    {bio.length}/200
                  </p>
                </div>
                <Input
                  id="edit-contact"
                  label="Preferred Contact"
                  placeholder="Discord, phone, etc."
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </div>

              {}
              <div>
                <label className="block text-sm font-mono font-bold text-[var(--color-navy)] uppercase tracking-tight mb-2">
                  Your Skills
                </label>
                <p className="text-xs text-[var(--color-navy-light)] mb-3">
                  Select skills you can offer. Requests matching these skills will be routed to you.
                </p>
                <Input
                  id="skill-search"
                  label=""
                  placeholder="Search skills..."
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                />
                <div className="mt-3 max-h-48 overflow-y-auto border-2 border-[var(--border)] p-2 space-y-2">
                  {Array.from(skillsByCategory.entries()).map(([category, skills]) => (
                    <div key={category}>
                      <p
                        className="font-mono text-[10px] font-bold uppercase tracking-widest mb-1 px-1"
                        style={{ color: CATEGORY_COLORS[category] }}
                      >
                        {category}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {skills.map((skill) => {
                          const isSelected = selectedSkillIds.includes(skill._id);
                          return (
                            <button
                              key={skill._id}
                              onClick={() => toggleSkill(skill._id)}
                              className={`px-2.5 py-1 text-xs font-mono font-bold border-2 transition-all ${
                                isSelected
                                  ? "border-[var(--color-navy)] bg-[var(--color-navy)] text-[var(--background)]"
                                  : "border-[var(--border)] bg-[var(--background)] text-[var(--color-navy)] hover:border-[var(--color-navy)]"
                              }`}
                            >
                              {isSelected ? "✓ " : ""}
                              {skill.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  {filteredSkills?.length === 0 && (
                    <p className="text-xs text-[var(--color-navy-light)] font-mono text-center py-2">
                      No skills match your search.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button onClick={handleSave} isLoading={isSaving} className="flex-1">
                  [SAVE]
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setIsEditing(false);
                    setShowEmojiPicker(false);
                  }}
                >
                  [CANCEL]
                </Button>
              </div>
            </div>
          ) : (
            
            <div className="text-center">
              <div className="h-24 w-24 mx-auto bg-[var(--color-blue-soft)] border-2 border-[var(--color-navy)] flex items-center justify-center text-5xl mb-4">
                {currentUser?.avatarEmoji || currentUser?.name?.[0]?.toUpperCase() || "?"}
              </div>

              <h2 className="text-xl font-bold font-mono text-[var(--color-navy)] uppercase tracking-tight">
                {currentUser?.nickname || currentUser?.name || "UNKNOWN"}
              </h2>
              {currentUser?.nickname && (
                <p className="text-sm font-sans text-[var(--color-navy-light)] mt-0.5">
                  {currentUser.name}
                </p>
              )}
              <p className="text-sm font-sans text-[var(--color-navy-light)] mt-1">
                {currentUser?.email}
              </p>

              {currentUser?.bio && (
                <p className="text-sm text-[var(--color-navy)] mt-3 max-w-sm mx-auto italic">
                  "{currentUser.bio}"
                </p>
              )}

              {currentUser?.contact && (
                <p className="text-sm font-mono font-bold text-[var(--color-navy)] mt-3">
                  [CONTACT]: {currentUser.contact}
                </p>
              )}

              {}
              {profileSkillNames.length > 0 && (
                <div className="mt-4">
                  <p className="font-mono text-[10px] font-bold text-[var(--color-navy-light)] uppercase tracking-widest mb-2">
                    Skills
                  </p>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {profileSkillNames.map((skill, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 text-xs font-mono font-bold border-2 border-[var(--color-navy)]"
                        style={{
                          backgroundColor: CATEGORY_COLORS[skill.category] + "18",
                          borderColor: CATEGORY_COLORS[skill.category],
                          color: CATEGORY_COLORS[skill.category],
                        }}
                      >
                        {skill.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <Button variant="secondary" size="sm" onClick={startEditing} className="mt-6">
                [EDIT PROFILE]
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-2xl font-mono font-bold text-[var(--color-navy)]">
              {currentUser?.completedTrades ?? 0}
            </p>
            <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] uppercase tracking-tight mt-1">
              COMPLETED
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center flex flex-col items-center">
            <ReputationStars
              score={currentUser?.reputation ?? 5.0}
              totalRatings={currentUser?.totalRatings ?? 0}
              size="md"
              userId={currentUser?._id}
            />
            <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] uppercase tracking-tight mt-1">
              REPUTATION
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="text-2xl font-mono font-bold text-[var(--color-navy)]">
              {currentUser?.totalRatings ?? 0}
            </p>
            <p className="font-mono text-xs font-bold text-[var(--color-navy-light)] uppercase tracking-tight mt-1">
              RATINGS
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
