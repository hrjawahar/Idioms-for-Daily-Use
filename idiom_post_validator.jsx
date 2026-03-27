import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Search, RotateCcw, CheckCircle2, AlertTriangle, XCircle, Info } from "lucide-react";

const criteria = [
  {
    key: "uniqueness",
    label: "Uniqueness",
    hint: "Is it fresh, uncommon, or framed in a less-heard way?",
    low: "Overused or cliché",
    high: "Feels fresh and distinctive",
  },
  {
    key: "relatability",
    label: "Relatability",
    hint: "Can people connect it to work, home, friendship, or daily life?",
    low: "Abstract or niche",
    high: "Instantly relatable",
  },
  {
    key: "memorability",
    label: "Memorability",
    hint: "Is the image, phrasing, or contrast easy to remember?",
    low: "Forgettable",
    high: "Sticky and repeatable",
  },
  {
    key: "storyDepth",
    label: "Depth / Layering",
    hint: "Does it offer more than a surface moral — multiple perspectives, tension, or nuance?",
    low: "Flat moral only",
    high: "Rich and thought-provoking",
  },
  {
    key: "everydayUse",
    label: "Everyday Usability",
    hint: "Can someone use this in a meeting, chat, coaching, or conversation?",
    low: "Hard to apply in real life",
    high: "Easy to use in daily context",
  },
  {
    key: "clarity",
    label: "Clarity",
    hint: "Can the meaning be explained simply without losing value?",
    low: "Too complex or confusing",
    high: "Clear in simple language",
  },
  {
    key: "visualPotential",
    label: "Visual Potential",
    hint: "Can it become a strong carousel, reel, or quote card?",
    low: "Dull visually",
    high: "Visually strong",
  },
  {
    key: "crossCulture",
    label: "Cross-Context Fit",
    hint: "Will it make sense across age groups, professions, and social contexts?",
    low: "Too context-bound",
    high: "Broadly usable",
  },
];

const defaultScores = Object.fromEntries(criteria.map((c) => [c.key, 3]));

function recommendationFromScore(score) {
  if (score >= 85) {
    return {
      label: "Post now",
      tone: "strong",
      icon: CheckCircle2,
      color: "bg-green-100 text-green-700 border-green-200",
      note: "High-quality content candidate. Strong enough to publish with light refinement.",
    };
  }
  if (score >= 70) {
    return {
      label: "Post after polishing",
      tone: "medium",
      icon: AlertTriangle,
      color: "bg-amber-100 text-amber-700 border-amber-200",
      note: "Good potential, but improve one or two weak dimensions before posting.",
    };
  }
  return {
    label: "Do not post yet",
    tone: "low",
    icon: XCircle,
    color: "bg-red-100 text-red-700 border-red-200",
    note: "Needs stronger uniqueness, usability, or clarity before it is worth publishing.",
  };
}

function weaknessAdvice(scores) {
  const sorted = [...criteria]
    .map((c) => ({ ...c, score: scores[c.key] }))
    .sort((a, b) => a.score - b.score)
    .slice(0, 3);

  return sorted.map((item) => {
    const map = {
      uniqueness: "Find a rarer version, sharper origin story, or unexpected angle.",
      relatability: "Add one work example and one home example to make it connect faster.",
      memorability: "Rewrite the hook with a stronger image, contrast, or phrase.",
      storyDepth: "Add the hidden tension, multiple viewpoints, or second-layer meaning.",
      everydayUse: "Include a ‘Use this when...’ line for meetings, parenting, or friendships.",
      clarity: "Simplify the wording. If it needs too much explanation, it will underperform.",
      visualPotential: "Turn it into a clear scene, object, or metaphor that works in a carousel/reel.",
      crossCulture: "Remove context-heavy language and make the lesson universal.",
    };
    return `${item.label}: ${map[item.key]}`;
  });
}

function scoreFromHeuristics(text) {
  const lower = text.toLowerCase();
  const length = text.trim().length;
  const hasColon = lower.includes(":");
  const hasBulletLike = lower.includes("•") || lower.includes("-") || lower.includes("1.");
  const hasWork = /work|meeting|office|boss|team|manager|career/.test(lower);
  const hasHome = /home|family|friend|parent|child|marriage|relationship/.test(lower);
  const hasMoral = /moral|lesson|teaches|means|takeaway|reminds us/.test(lower);
  const hasStory = /once|parable|story|blind|king|farmer|monk|elephant|fox|tree|river|horse|sword/.test(lower);
  const visualWords = (lower.match(/tree|rope|snake|fan|wall|river|mountain|fire|seed|mirror|shadow|elephant|bridge|boat|sword|arrow|stone/g) || []).length;
  const sentences = text.split(/[.!?]+/).filter(Boolean).length;

  return {
    uniqueness: Math.max(1, Math.min(5, hasStory ? 4 : 3)),
    relatability: Math.max(1, Math.min(5, 2 + (hasWork ? 1 : 0) + (hasHome ? 1 : 0))),
    memorability: Math.max(1, Math.min(5, 2 + (visualWords >= 2 ? 2 : visualWords >= 1 ? 1 : 0))),
    storyDepth: Math.max(1, Math.min(5, 2 + (hasStory ? 1 : 0) + (hasMoral ? 1 : 0) + (hasColon || hasBulletLike ? 1 : 0))),
    everydayUse: Math.max(1, Math.min(5, 2 + (hasWork ? 1 : 0) + (hasHome ? 1 : 0) + (hasMoral ? 1 : 0))),
    clarity: Math.max(1, Math.min(5, length < 80 ? 2 : length < 250 ? 4 : length < 700 ? 5 : 3)),
    visualPotential: Math.max(1, Math.min(5, 2 + (visualWords >= 3 ? 2 : visualWords >= 1 ? 1 : 0))),
    crossCulture: Math.max(1, Math.min(5, 2 + (hasMoral ? 1 : 0) + (hasWork || hasHome ? 1 : 0))),
  };
}

export default function IdiomPostValidator() {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [scores, setScores] = useState(defaultScores);
  const [mode, setMode] = useState("manual");

  const total = useMemo(() => Object.values(scores).reduce((a, b) => a + b, 0), [scores]);
  const maxScore = criteria.length * 5;
  const normalized = Math.round((total / maxScore) * 100);
  const rec = recommendationFromScore(normalized);
  const weakAreas = weaknessAdvice(scores);
  const RecIcon = rec.icon;

  const handleSlider = (key, value) => {
    setMode("manual");
    setScores((prev) => ({ ...prev, [key]: Number(value) }));
  };

  const handleAutoScore = () => {
    const auto = scoreFromHeuristics(`${title}\n${text}`);
    setScores(auto);
    setMode("auto");
  };

  const handleReset = () => {
    setTitle("");
    setText("");
    setScores(defaultScores);
    setMode("manual");
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-6">
          <Card className="rounded-3xl shadow-sm border-0">
            <CardHeader>
              <CardTitle className="text-2xl md:text-3xl">Idiom Post Validator</CardTitle>
              <CardDescription className="text-base">
                Score any proverb, idiom, parable, or wisdom post before publishing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium">Idiom / Post Title</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder='Example: The 6 Blind Men and the Elephant'
                  className="rounded-2xl"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium">Paste the content to evaluate</label>
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Paste your explanation, story, moral, and real-life application here..."
                  className="min-h-[240px] rounded-2xl"
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <Button onClick={handleAutoScore} className="rounded-2xl gap-2">
                  <Search className="h-4 w-4" /> Auto-score draft
                </Button>
                <Button variant="outline" onClick={handleReset} className="rounded-2xl gap-2">
                  <RotateCcw className="h-4 w-4" /> Reset
                </Button>
                <Badge variant="secondary" className="rounded-full px-3 py-1 text-sm">
                  Mode: {mode === "auto" ? "Auto-score" : "Manual review"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl shadow-sm border-0">
            <CardHeader>
              <CardTitle className="text-xl">Scoring Criteria</CardTitle>
              <CardDescription>
                Score each dimension from 1 to 5. Use auto-score first, then refine manually.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {criteria.map((item) => (
                <div key={item.key} className="rounded-2xl border bg-white p-4">
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-base font-semibold">
                        {item.label}
                        <Info className="h-4 w-4 text-slate-400" />
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{item.hint}</p>
                    </div>
                    <Badge className="rounded-full">{scores[item.key]}/5</Badge>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={scores[item.key]}
                    onChange={(e) => handleSlider(item.key, e.target.value)}
                    className="w-full"
                  />
                  <div className="mt-2 flex justify-between text-xs text-slate-500">
                    <span>{item.low}</span>
                    <span>{item.high}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Card className="rounded-3xl shadow-sm border-0 sticky top-6">
            <CardHeader>
              <CardTitle className="text-xl">Decision Summary</CardTitle>
              <CardDescription>Use this to decide whether the post is worth publishing.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="rounded-2xl bg-slate-100 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm text-slate-600">Overall score</span>
                  <span className="text-2xl font-bold">{normalized}/100</span>
                </div>
                <Progress value={normalized} className="h-3" />
                <p className="mt-3 text-sm text-slate-600">
                  Raw score: {total} / {maxScore}
                </p>
              </div>

              <div className={`rounded-2xl border p-4 ${rec.color}`}>
                <div className="flex items-center gap-2 font-semibold text-base">
                  <RecIcon className="h-5 w-5" /> {rec.label}
                </div>
                <p className="mt-2 text-sm leading-6">{rec.note}</p>
              </div>

              <div>
                <h3 className="mb-3 text-base font-semibold">Quick publishing rule</h3>
                <div className="space-y-2 text-sm text-slate-700">
                  <div className="rounded-xl border p-3">85+ = strong enough to publish</div>
                  <div className="rounded-xl border p-3">70–84 = improve before posting</div>
                  <div className="rounded-xl border p-3">Below 70 = hold back</div>
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-base font-semibold">Weakest areas to fix</h3>
                <div className="space-y-2">
                  {weakAreas.map((tip, idx) => (
                    <div key={idx} className="rounded-xl border p-3 text-sm text-slate-700">
                      {tip}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-base font-semibold">Recommended post structure</h3>
                <div className="rounded-2xl border p-4 text-sm leading-6 text-slate-700">
                  1. Hook title<br />
                  2. Short origin/story<br />
                  3. What each element means<br />
                  4. Daily-life application<br />
                  5. One-line takeaway<br />
                  6. “Use this when...” line
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
