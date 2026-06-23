"use client";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useStore, STAGE_CONFIG, getStageGrammarPriority, isGrammarPointAppropriate, type LearningStage } from "@/lib/store";
import { useRouter } from "next/navigation";
import { MessageCircle, Send, Sparkles, Check, X, GitBranch, Columns2, Clock4, Zap, FileText, AlertTriangle, Lightbulb, Star, Brain, Shuffle, Target, Loader2 } from "lucide-react";
import GrammarTree from "@/components/GrammarTree";
import TenseTimeline from "@/components/TenseTimeline";
import IrregularVerbTrainer from "@/components/IrregularVerbTrainer";
import GrammarFormulas from "@/components/GrammarFormulas";
import GrammarDiscovery from "@/components/GrammarDiscovery";
import GrammarLadder from "@/components/GrammarLadder";
import GrammarReview from "@/components/GrammarReview";
import GrammarPlacementTest from "@/components/GrammarPlacementTest";
import InterleavedQuiz from "@/components/InterleavedQuiz";

interface GrammarPoint {
  id: string;
  title: string;
  level: string;
  category: string;
  rule: string;
  examples: Array<{ correct: string; explanation: string }>;
  mistakes: string[];
  exercises: Array<{ q: string; options: string[]; correct: number; explanation: string }>;
}

const GRAMMAR_DATA: GrammarPoint[] = [
  // ── A1 基础 ──
  {
    id: "be-verb",
    title: "Be 动词 (Verb 'to be')",
    level: "A1",
    category: "词法",
    rule: "Be 动词是最基础的英语动词，表示「是」「在」「处于」等状态。现在时：I am / You are / He/She/It is / We are / They are。过去时：I/He/She/It was / You/We/They were。否定直接在 be 后加 not，疑问将 be 提到主语前。",
    examples: [
      { correct: "I <strong>am</strong> a student.", explanation: "第一人称单数用 am" },
      { correct: "She <strong>is</strong> from Beijing.", explanation: "第三人称单数用 is" },
      { correct: "They <strong>were</strong> at the party yesterday.", explanation: "过去时复数用 were" },
    ],
    mistakes: [
      "❌ I is happy. → ✓ I am happy.",
      "❌ She are a teacher. → ✓ She is a teacher.",
      "❌ He don't is here. → ✓ He isn't here.",
    ],
    exercises: [
      { q: "She ___ a doctor.", options: ["am", "is", "are", "be"], correct: 1, explanation: "第三人称单数用 is" },
      { q: "They ___ very happy yesterday.", options: ["was", "were", "are", "is"], correct: 1, explanation: "过去时复数用 were" },
      { q: "___ you from London?", options: ["Is", "Am", "Are", "Be"], correct: 2, explanation: "第二人称用 Are" },
      { q: "I ___ not tired.", options: ["is", "are", "be", "am"], correct: 3, explanation: "第一人称否定: I am not" },
    ],
  },
  {
    id: "there-be",
    title: "There be 句型",
    level: "A1",
    category: "句式",
    rule: "There be 表示「某处存在某物」。There is + 单数/不可数名词；There are + 复数名词。就近原则：离 be 动词最近的名词决定单复数。过去时用 There was/were。",
    examples: [
      { correct: "<strong>There is</strong> a book on the table.", explanation: "单数名词用 is" },
      { correct: "<strong>There are</strong> three people in the room.", explanation: "复数名词用 are" },
      { correct: "<strong>There is</strong> a pen and two pencils.", explanation: "就近原则，离 be 最近的是 a pen (单数)" },
    ],
    mistakes: [
      "❌ There have a book. → ✓ There is a book.",
      "❌ There is three students. → ✓ There are three students.",
    ],
    exercises: [
      { q: "___ a cat under the table.", options: ["There is", "There are", "There have", "It is"], correct: 0, explanation: "单数用 There is" },
      { q: "___ many people at the concert.", options: ["There is", "There was", "There were", "There has"], correct: 2, explanation: "过去时复数用 There were" },
      { q: "___ any milk in the fridge?", options: ["Are there", "Is there", "Has there", "Were there"], correct: 1, explanation: "不可数名词 milk 用 is" },
    ],
  },
  // ── A2 基础 ──
  {
    id: "tenses",
    title: "时态总览 (Tense Review)",
    level: "A2",
    category: "时态",
    rule: "英语有 12 种核心时态。最常用的 6 种：一般现在时（习惯/事实）、现在进行时（此刻正在）、现在完成时（过去对现在的影响）、一般过去时（过去动作）、过去进行时（过去某刻正在）、一般将来时（will + 动词原形）。状态动词 (like, know, believe) 通常不用进行时。",
    examples: [
      { correct: "She <strong>works</strong> at a bank.", explanation: "一般现在时 — 习惯性动作" },
      { correct: "She <strong>is working</strong> right now.", explanation: "现在进行时 — 此刻正在发生" },
      { correct: "She <strong>has worked</strong> there for 5 years.", explanation: "现在完成时 — 从过去持续到现在" },
      { correct: "I <strong>will call</strong> you tomorrow.", explanation: "一般将来时 — will + 动词原形" },
    ],
    mistakes: [
      "❌ I am knowing him. → ✓ I know him.",
      "❌ She work at a bank. → ✓ She works at a bank.",
      "❌ I have seen him yesterday. → ✓ I saw him yesterday. (有具体过去时间用一般过去时)",
    ],
    exercises: [
      { q: "Look! It ___ outside.", options: ["rains", "is raining", "rained", "has rained"], correct: 1, explanation: "Look! 提示此刻正在发生，用现在进行时" },
      { q: "I ___ my homework yet.", options: ["don't finish", "didn't finish", "haven't finished", "won't finish"], correct: 2, explanation: "yet 提示现在完成时" },
      { q: "She ___ to Paris last summer.", options: ["goes", "has gone", "went", "is going"], correct: 2, explanation: "last summer 是过去时间，用一般过去时" },
      { q: "He ___ TV when I arrived.", options: ["watches", "watched", "was watching", "has watched"], correct: 2, explanation: "arrived 时正在看，用过去进行时" },
    ],
  },
  {
    id: "articles",
    title: "冠词 (Articles)",
    level: "A2",
    category: "词法",
    rule: "不定冠词 a/an：首次提到的单数可数名词（a + 辅音开头，an + 元音开头）。定冠词 the：特指、双方都知道、上文提到过、独一无二的事物。零冠词：复数泛指、不可数名词泛指、专有名词、三餐/球类/学科。",
    examples: [
      { correct: "I saw <strong>a</strong> dog. <strong>The</strong> dog was brown.", explanation: "首次用 a，再次提及用 the" },
      { correct: "She is <strong>an</strong> honest person.", explanation: "honest 以元音音素开头，用 an" },
      { correct: "<strong>The</strong> sun rises in the east.", explanation: "独一无二的事物用 the" },
    ],
    mistakes: [
      "❌ She is teacher. → ✓ She is a teacher.",
      "❌ I like the music. (泛指) → ✓ I like music.",
      "❌ Sun is bright. → ✓ The sun is bright.",
    ],
    exercises: [
      { q: "She is ___ university student.", options: ["a", "an", "the", "—"], correct: 0, explanation: "university 以 /juː/ 辅音开头，用 a" },
      { q: "___ moon is very bright tonight.", options: ["A", "An", "The", "—"], correct: 2, explanation: "独一无二的事物用 the" },
      { q: "I like ___ coffee. (泛指)", options: ["a", "an", "the", "—"], correct: 3, explanation: "不可数名词泛指用零冠词" },
    ],
  },
  {
    id: "comparative",
    title: "比较级与最高级",
    level: "A2",
    category: "词法",
    rule: "单音节形容词 +er/est（tall → taller → tallest）。以 e 结尾 +r/st。辅音+元音+辅音 双写末尾字母+er/est（big → bigger → biggest）。多音节用 more/most + 原级。不规则：good → better → best, bad → worse → worst, far → farther/further, little → less → least。",
    examples: [
      { correct: "This is <strong>easier</strong> than I thought.", explanation: "单音节+e结尾，+r" },
      { correct: "She is the <strong>most intelligent</strong> student in class.", explanation: "多音节用 most" },
      { correct: "This is <strong>better</strong> than that one.", explanation: "good 的不规则比较级" },
    ],
    mistakes: [
      "❌ more easier → ✓ easier",
      "❌ She is the more beautiful. → ✓ She is the most beautiful.",
      "❌ This is gooder. → ✓ This is better.",
    ],
    exercises: [
      { q: "This test is ___ than the last one.", options: ["more easy", "easy", "easier", "easiest"], correct: 2, explanation: "easy → easier (y→i+er)" },
      { q: "He is the ___ person I know.", options: ["kind", "kinder", "kindest", "most kind"], correct: 2, explanation: "单音节 +est" },
      { q: "This is ___ movie I've ever seen.", options: ["bad", "worse", "baddest", "the worst"], correct: 3, explanation: "bad → worst，最高级要 the" },
    ],
  },
  // ── B1 中级 ──
  {
    id: "relative",
    title: "关系从句 (Relative Clauses)",
    level: "B1",
    category: "从句",
    rule: "关系从句用来修饰名词。限定性（不用逗号）提供必要信息，非限定性（用逗号）提供额外信息。who(m) 指人，which 指物，that 可指人或物（仅限限定性），whose 表所属，where/when/why 分别指地点/时间/原因。",
    examples: [
      { correct: 'The book <strong>that</strong> I borrowed is fascinating.', explanation: "限定性关系从句，修饰 the book" },
      { correct: 'My sister, <strong>who</strong> lives in London, is a doctor.', explanation: "非限定性关系从句，提供额外信息（有逗号）" },
      { correct: 'The man <strong>whose</strong> car was stolen called the police.', explanation: "whose 表示所属关系" },
    ],
    mistakes: [
      "❌ The man which lives next door. → ✓ The man who lives next door.",
      "❌ My car, that is red, is parked outside. → ✓ My car, which is red, ...",
      "❌ The city where I was born there. → ✓ The city where I was born.",
    ],
    exercises: [
      { q: "The woman ___ called you is my boss.", options: ["which", "whom", "who", "what"], correct: 2, explanation: "修饰人用 who" },
      { q: "I like books ___ have happy endings.", options: ["who", "which", "what", "whose"], correct: 1, explanation: "修饰物用 which/that" },
      { q: "This is the restaurant ___ we first met.", options: ["which", "that", "where", "who"], correct: 2, explanation: "指地点用 where" },
      { q: "The girl ___ father is a pilot joined our class.", options: ["who", "which", "whose", "whom"], correct: 2, explanation: "表示所属关系用 whose" },
    ],
  },
  {
    id: "passive",
    title: "被动语态 (Passive Voice)",
    level: "B1",
    category: "语态",
    rule: "构成：be + 过去分词（done）。当动作执行者不明确或不重要时使用。主动语态的宾语 → 被动语态的主语。by + 执行者 可省略。不同时态的被动：is/are done (现在), was/were done (过去), has/have been done (完成), is being done (进行), will be done (将来)。",
    examples: [
      { correct: "The email <strong>was sent</strong> yesterday.", explanation: "一般过去时的被动" },
      { correct: "Mistakes <strong>have been made</strong>.", explanation: "现在完成时的被动" },
      { correct: "English <strong>is spoken</strong> worldwide.", explanation: "一般现在时，不强调谁说的" },
    ],
    mistakes: [
      "❌ The letter was send yesterday. → ✓ The letter was sent yesterday. (send→sent→sent)",
      "❌ The house is build in 1990. → ✓ The house was built in 1990.",
    ],
    exercises: [
      { q: "The window ___ by the wind.", options: ["broke", "was broken", "is break", "broken"], correct: 1, explanation: "过去时被动: was + 过去分词" },
      { q: "English ___ all over the world.", options: ["speaks", "is spoken", "spoke", "has spoken"], correct: 1, explanation: "现在时被动: is + 过去分词" },
      { q: "The report ___ by Friday.", options: ["will finish", "will be finished", "finishes", "is finishing"], correct: 1, explanation: "将来时被动: will be done" },
    ],
  },
  {
    id: "modals",
    title: "情态动词 (Modal Verbs)",
    level: "B1",
    category: "词法",
    rule: "情态动词表能力(can/could)、许可(may/might/can)、义务(must/have to)、建议(should/ought to)。特点：后接动词原形、无人称变化、不加 to（除 ought to）、疑问直接提前、否定直接加 not。过去式：can→could, may→might, must→had to, will→would。",
    examples: [
      { correct: "You <strong>must</strong> wear a seatbelt.", explanation: "must 表强制义务" },
      { correct: "You <strong>should</strong> see a doctor.", explanation: "should 表建议" },
      { correct: "She <strong>can</strong> speak three languages.", explanation: "can 表能力" },
    ],
    mistakes: [
      "❌ You must to go. → ✓ You must go.",
      "❌ He cans swim. → ✓ He can swim.",
      "❌ I musted leave early. → ✓ I had to leave early.",
    ],
    exercises: [
      { q: "You ___ smoke here. It's prohibited.", options: ["mustn't", "don't have to", "shouldn't", "can't"], correct: 0, explanation: "mustn't 表禁止" },
      { q: "She ___ play the piano when she was five.", options: ["can", "could", "should", "must"], correct: 1, explanation: "过去的能力用 could" },
      { q: "We ___ hurry, or we'll miss the train.", options: ["can", "would", "had better", "may"], correct: 2, explanation: "had better 表紧迫的建议" },
    ],
  },
  {
    id: "reported",
    title: "间接引语 (Reported Speech)",
    level: "B1",
    category: "句式",
    rule: "转述别人说过的话时，时态后退一步：现在→过去，现在完成→过去完成，will→would, can→could, may→might。时间状语调整：now→then, today→that day, tomorrow→the next day, yesterday→the day before。人称代词和物主代词根据语境调整。",
    examples: [
      { correct: 'She said (that) she <strong>was</strong> tired.', explanation: "am → was，时态后退" },
      { correct: 'He said he <strong>would</strong> call me the next day.', explanation: "will → would, tomorrow → the next day" },
      { correct: 'They told me they <strong>had finished</strong> the work.', explanation: "现在完成 → 过去完成" },
    ],
    mistakes: [
      "❌ She said she is tired. → ✓ She said she was tired.",
      "❌ He told me he will come. → ✓ He told me he would come.",
    ],
    exercises: [
      { q: "He said he ___ to Paris the previous year.", options: ["went", "goes", "had gone", "has gone"], correct: 2, explanation: "一般过去 → 过去完成" },
      { q: "She asked me if I ___ help her.", options: ["can", "will", "could", "should"], correct: 2, explanation: "can → could" },
      { q: "Tom said he ___ busy that day.", options: ["is", "was", "has been", "will be"], correct: 1, explanation: "现在→过去, today→that day" },
    ],
  },
  {
    id: "prepositions",
    title: "介词搭配",
    level: "B1",
    category: "词法",
    rule: "时间介词：at + 时刻/节日 (at 3pm, at Christmas)；on + 具体某天 (on Monday, on May 1st)；in + 月/季/年/时段 (in July, in 2024, in the morning)。地点介词：at + 点 (at the bus stop)；on + 面/街 (on the table, on Main Street)；in + 空间/城市/国家 (in the room, in Beijing)。动词+介词搭配需逐个记忆：depend on, believe in, listen to, arrive at/in, look at/for/after, apply for, belong to, care about, wait for。",
    examples: [
      { correct: "It depends <strong>on</strong> the weather.", explanation: "depend + on" },
      { correct: "I arrived <strong>at</strong> the airport at 6pm.", explanation: "arrive at + 小地点" },
      { correct: "She is interested <strong>in</strong> music.", explanation: "interested + in" },
    ],
    mistakes: [
      "❌ It depends of... → ✓ It depends on...",
      "❌ I arrived to London. → ✓ I arrived in London.",
      "❌ She is good in English. → ✓ She is good at English.",
    ],
    exercises: [
      { q: "I'm looking ___ my keys.", options: ["at", "for", "to", "on"], correct: 1, explanation: "look for = 寻找" },
      { q: "She arrived ___ the station at noon.", options: ["to", "in", "at", "on"], correct: 2, explanation: "arrive at + 小地点" },
      { q: "He apologized ___ being late.", options: ["to", "at", "on", "for"], correct: 3, explanation: "apologize for" },
    ],
  },
  // ── B2 中高级 ──
  {
    id: "subjunctive",
    title: "虚拟语气 (Subjunctive Mood)",
    level: "B2",
    category: "句式",
    rule: '虚拟语气表达与事实相反的假设、愿望或建议。与现在相反：If + 过去时, would/could/might + 动词原形（be 用 were）。与过去相反：If + had done, would have done。与将来相反：If + were to/should, would + 动词原形。wish/as if/as though/if only 从句中用过去时表现在愿望，过去完成时表过去遗憾。',
    examples: [
      { correct: "If I <strong>were</strong> you, I would accept the offer.", explanation: "与现在事实相反，be 用 were" },
      { correct: "If she <strong>had studied</strong> harder, she would have passed.", explanation: "与过去事实相反，从句用 had done" },
      { correct: "I wish I <strong>could</strong> fly.", explanation: "wish 后接虚拟语气表愿望" },
    ],
    mistakes: [
      "❌ If I was you, I would go. → ✓ If I were you, I would go.",
      "❌ I wish I am taller. → ✓ I wish I were taller.",
      "❌ If he would have known... → ✓ If he had known...",
    ],
    exercises: [
      { q: "If I ___ you, I would take that job.", options: ["am", "was", "were", "will be"], correct: 2, explanation: "虚拟语气与现在相反，be 用 were" },
      { q: "I wish I ___ more time to travel.", options: ["have", "had", "will have", "having"], correct: 1, explanation: "wish + 过去时表现在愿望" },
      { q: "If we ___ earlier, we wouldn't have missed the train.", options: ["left", "had left", "would leave", "leave"], correct: 1, explanation: "与过去相反，从句用 had done" },
    ],
  },
  {
    id: "conditionals",
    title: "条件句 (Conditionals)",
    level: "B2",
    category: "句式",
    rule: "零条件（普遍事实）：If + 现在时, 现在时。第一条件（真实可能）：If + 现在时, will + 动词原形。第二条件（现在假设）：If + 过去时, would + 动词原形。第三条件（过去假设）：If + had done, would have done。混合条件：从句与主句可以属于不同时间（如 If I had studied harder, I would be rich now）。unless = if not。",
    examples: [
      { correct: "If water <strong>reaches</strong> 100°C, it <strong>boils</strong>.", explanation: "零条件 — 科学事实" },
      { correct: "If it <strong>rains</strong>, I <strong>will stay</strong> home.", explanation: "第一条件 — 真实可能" },
      { correct: "If I <strong>were</strong> rich, I <strong>would travel</strong> the world.", explanation: "第二条件 — 与现在相反的假设" },
      { correct: "If you <strong>had asked</strong>, I <strong>would have helped</strong>.", explanation: "第三条件 — 与过去相反的假设" },
    ],
    mistakes: [
      "❌ If I will see him, I will tell him. → ✓ If I see him, I will tell him.",
      "❌ If I would have money, I would buy it. → ✓ If I had money, I would buy it.",
    ],
    exercises: [
      { q: "If it ___ tomorrow, we'll cancel the picnic.", options: ["rains", "rained", "will rain", "would rain"], correct: 0, explanation: "第一条件：从句用现在时" },
      { q: "If I ___ enough money, I would buy a house.", options: ["have", "had", "would have", "will have"], correct: 1, explanation: "第二条件：从句用过去时" },
      { q: "She ___ angry if you had told her the truth.", options: ["is", "was", "would be", "would have been"], correct: 3, explanation: "第三条件：主句 would have done" },
    ],
  },
  {
    id: "gerund",
    title: "动名词与不定式",
    level: "B2",
    category: "词法",
    rule: "动名词 (V-ing) 作宾语：enjoy/mind/suggest/avoid/finish/consider/practice/risk + doing。不定式 (to do) 作宾语：want/decide/plan/hope/promise/refuse/agree/learn + to do。两者皆可但意义不同：stop doing (停止做) vs stop to do (停下来去做)；remember doing (记得做过) vs remember to do (记得要做)；try doing (尝试做) vs try to do (努力做)。介词后面永远用 doing。",
    examples: [
      { correct: "I <strong>enjoy swimming</strong>.", explanation: "enjoy + 动名词" },
      { correct: "He stopped <strong>smoking</strong> last year.", explanation: "stop doing = 停止做某事（戒了）" },
      { correct: "He stopped <strong>to smoke</strong>.", explanation: "stop to do = 停下来去做某事" },
    ],
    mistakes: [
      "❌ I enjoy to swim. → ✓ I enjoy swimming.",
      "❌ I'm looking forward to see you. → ✓ I'm looking forward to seeing you. (to 是介词)",
    ],
    exercises: [
      { q: "I enjoy ___ books in my free time.", options: ["read", "to read", "reading", "reads"], correct: 2, explanation: "enjoy + doing" },
      { q: "She suggested ___ earlier.", options: ["leave", "to leave", "leaving", "left"], correct: 2, explanation: "suggest + doing" },
      { q: "I remember ___ the door before I left.", options: ["lock", "to lock", "locking", "locked"], correct: 2, explanation: "remember doing = 记得做过" },
      { q: "Don't forget ___ the report.", options: ["submit", "submitting", "to submit", "submitted"], correct: 2, explanation: "forget to do = 别忘了要做" },
    ],
  },
  // ── C1 高级 ──
  {
    id: "inversion",
    title: "倒装句 (Inversion)",
    level: "C1",
    category: "句式",
    rule: "倒装句将助动词或情态动词放在主语之前，用于正式/文学语境或强调。否定副词/短语置句首时需倒装：never, rarely, seldom, hardly, not only, no sooner, under no circumstances。Only + 状语置句首时倒装。So + adj + be + subject + that... / Such + be + noun + that... 也倒装。",
    examples: [
      { correct: '<strong>Not only</strong> did she finish, but she also exceeded expectations.', explanation: "Not only 在句首，主句部分倒装" },
      { correct: '<strong>Rarely</strong> have I seen such dedication.', explanation: "rarely 在句首引发倒装" },
      { correct: '<strong>Under no circumstances</strong> should you open this door.', explanation: "否定短语置句首，倒装" },
    ],
    mistakes: [
      "❌ Never I have been so embarrassed. → ✓ Never have I been so embarrassed.",
      "❌ Only then I realized my mistake. → ✓ Only then did I realize my mistake.",
    ],
    exercises: [
      { q: "Not only ___ the test, but he also got the highest score.", options: ["he passed", "did he pass", "he did pass", "passed he"], correct: 1, explanation: "Not only 句首，did + 主语 + 动词原形" },
      { q: "___ had I sat down when the phone rang.", options: ["No sooner", "No sooner than", "Hardly", "Not only"], correct: 0, explanation: "No sooner had I... than..." },
      { q: "So beautiful ___ that everyone stopped to look.", options: ["she was", "was she", "she is", "is she"], correct: 1, explanation: "So + adj 句首倒装" },
    ],
  },
  {
    id: "cleft",
    title: "强调句 / 分裂句 (Cleft Sentences)",
    level: "C1",
    category: "句式",
    rule: "分裂句用于强调句子中的某个成分。It-cleft：It is/was + 被强调部分 + that/who + 其余部分。可强调主语、宾语、状语。What-cleft (伪分裂句)：What + 从句 + is/was + 强调部分。All-cleft：All + 从句 + is/was + 强调部分。",
    examples: [
      { correct: "<strong>It was John</strong> who broke the window.", explanation: "It-cleft 强调主语 John" },
      { correct: "<strong>It was yesterday</strong> that I met her.", explanation: "It-cleft 强调时间状语" },
      { correct: "<strong>What I need</strong> is a good night's sleep.", explanation: "What-cleft 强调宾语" },
    ],
    mistakes: [
      "❌ It was John which broke it. → ✓ It was John who broke it. (强调人用 who)",
      "❌ What I need is to sleep. → ✓ What I need is a good night's sleep. (what 从句后接名词性成分)",
    ],
    exercises: [
      { q: "___ was the manager who made the decision.", options: ["That", "What", "It", "This"], correct: 2, explanation: "分裂句以 It is/was 开头" },
      { q: "___ I enjoy most is spending time with family.", options: ["That", "What", "It", "Which"], correct: 1, explanation: "What-cleft: What + 从句" },
    ],
  },
  {
    id: "nouns",
    title: "名词（可数/不可数/单复数）",
    level: "A2",
    category: "词法",
    rule: "可数名词有单复数：book→books, child→children, mouse→mice, phenomenon→phenomena。不可数名词无复数形式：information, advice, furniture, equipment, luggage, news（注意 news 不可数但以 s 结尾，谓语用单数）。集体名词可单可复：team/family/committee 指整体时用单数，指成员时用复数。",
    examples: [
      { correct: "I need some <strong>information</strong>.", explanation: "information 不可数，不能说 informations" },
      { correct: "The team <strong>is</strong> winning. (整体)", explanation: "team 作为整体，谓语单数" },
      { correct: "The team <strong>are</strong> arguing. (成员)", explanation: "team 指成员个体，谓语复数 (英式用法)" },
    ],
    mistakes: [
      "❌ I have many informations. → ✓ I have a lot of information.",
      "❌ Can you give me an advice? → ✓ Can you give me some advice?",
    ],
    exercises: [
      { q: "I need to buy some ___ .", options: ["furnitures", "furniture", "a furniture", "the furnitures"], correct: 1, explanation: "furniture 不可数" },
      { q: "The police ___ investigating the case.", options: ["is", "are", "was", "has been"], correct: 1, explanation: "police 是集合名词，谓语用复数" },
    ],
  },
  {
    id: "conjunctions",
    title: "连词（并列/从属）",
    level: "B1",
    category: "词法",
    rule: "并列连词连接对等结构：and/but/or/nor/so/yet/for。从属连词引导状语从句：时间(when/while/as soon as/until)、原因(because/since/as)、让步(although/though/even though)、条件(if/unless/as long as)、目的(so that/in order that)、结果(so...that/such...that)。注意 although 不能与 but 连用，because 不能与 so 连用。",
    examples: [
      { correct: "<strong>Although</strong> it was raining, we went out.", explanation: "although 引导让步状语从句" },
      { correct: "She was tired, <strong>so</strong> she went to bed.", explanation: "so 连接因果并列句" },
      { correct: "I'll call you <strong>as soon as</strong> I arrive.", explanation: "as soon as 引导时间状语从句" },
    ],
    mistakes: [
      "❌ Although he is rich, but he is unhappy. → ✓ Although he is rich, he is unhappy.",
      "❌ Because I was tired, so I went home. → ✓ Because I was tired, I went home.",
    ],
    exercises: [
      { q: "___ it was expensive, we decided to buy it.", options: ["Because", "Although", "So", "Unless"], correct: 1, explanation: "让步关系用 Although" },
      { q: "I'll wait ___ you're ready.", options: ["because", "so", "until", "although"], correct: 2, explanation: "时间状语从句用 until" },
    ],
  },
];

export default function GrammarPage() {
  const {
    isLoggedIn, addToast, customLLM, user, updateStats, addMistake, checkAchievements,
    grammarMastery, updateGrammarMastery, getGrammarMasteryWithDecay,
    grammarReviewLog, updateGrammarReviewLog,
  } = useStore();
  const router = useRouter();
  const [selectedGrammar, setSelectedGrammar] = useState<GrammarPoint>(GRAMMAR_DATA[0]);
  const [exerciseAnswers, setExerciseAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState<Array<{ role: "user" | "ai"; text: string }>>([]);
  const [showTree, setShowTree] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);
  const [showVerbTrainer, setShowVerbTrainer] = useState(false);
  const [showFormulas, setShowFormulas] = useState(false);
  const [showDiscovery, setShowDiscovery] = useState(false);
  const [showLadder, setShowLadder] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showInterleaved, setShowInterleaved] = useState(false);
  const [showPlacement, setShowPlacement] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareId, setCompareId] = useState<string | null>(null);
  // mastery and reviewLog now persisted in Zustand store via grammarMastery / grammarReviewLog
  const mastery = grammarMastery;
  const reviewLog = grammarReviewLog;
  const [exerciseMode, setExerciseMode] = useState<"choice" | "error">("choice");
  const [errorIdx, setErrorIdx] = useState(0);
  const [errorInput, setErrorInput] = useState("");
  const [errorSubmitted, setErrorSubmitted] = useState(false);
  const [errorScore, setErrorScore] = useState(0);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const userLevel = user?.level || "B2";

  useEffect(() => { if (!isLoggedIn) router.push("/login"); }, [isLoggedIn, router]);
  if (!isLoggedIn) return null;

  // Auto-scroll chat to bottom when new messages arrive
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, aiLoading]);

  const handleAnswer = (qIdx: number, optIdx: number) => {
    if (submitted) return;
    setExerciseAnswers({ ...exerciseAnswers, [qIdx]: optIdx });
  };

  const checkAnswers = () => {
    setSubmitted(true);
    const exercises = selectedGrammar.exercises;
    const correct = exercises.filter((ex, i) => exerciseAnswers[i] === ex.correct).length;
    // Record mistakes
    exercises.forEach((ex, i) => {
      if (exerciseAnswers[i] !== undefined && exerciseAnswers[i] !== ex.correct) {
        addMistake({
          module: "语法",
          question: ex.q,
          answer: ex.options[exerciseAnswers[i]],
          correctAnswer: ex.options[ex.correct],
          tags: [selectedGrammar.id, selectedGrammar.level],
        });
      }
    });
    // Update progress and mastery
    const pct = correct / exercises.length;
    const masteryGain = pct >= 1 ? 25 : pct >= 0.5 ? 15 : 5;
    updateMastery(selectedGrammar.id, masteryGain);
    updateStats({ grammarProgress: Math.min(100, (useStore.getState().learningStats.grammarProgress || 0) + 5) });
    checkAchievements();

    if (correct === exercises.length) addToast("全部答对！太棒了 🎉", "success");
    else if (correct >= exercises.length / 2) addToast(`答对 ${correct}/${exercises.length}，继续加油！`, "info");
    else addToast(`答对 ${correct}/${exercises.length}，需要多练习哦`, "error");
  };

  const resetExercises = () => {
    setSubmitted(false);
    setExerciseAnswers({});
    setErrorIdx(0);
    setErrorInput("");
    setErrorSubmitted(false);
    setErrorScore(0);
    setDynamicErrors([]);
  };

  const askAI = async () => {
    if (!aiQuestion.trim()) return;
    setAiLoading(true);
    const userMsg = { role: "user" as const, text: aiQuestion };
    const newHistory = [...chatHistory, userMsg];
    setChatHistory(newHistory);
    setAiQuestion("");
    try {
      // Build messages with conversation history for context
      const apiMessages = [
        ...chatHistory.map(m => ({ role: m.role === "ai" ? "assistant" as const : "user" as const, content: m.text })),
        { role: "user" as const, content: aiQuestion },
      ];
      const resp = await fetch("/api/grammar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: aiQuestion,
          grammarPoint: selectedGrammar.title,
          userLevel,
          history: apiMessages,
          config: useStore.getState().getActiveLLM(),
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.error) {
          setChatHistory([...newHistory, { role: "ai", text: `错误: ${data.error}` }]);
        } else {
          setChatHistory([...newHistory, { role: "ai", text: data.reply }]);
        }
      } else {
        const err = await resp.json().catch(() => ({ error: "请求失败" }));
        setChatHistory([...newHistory, { role: "ai", text: err.error || "AI 服务暂不可用，请检查 API 配置" }]);
      }
    } catch {
      setChatHistory([...newHistory, { role: "ai", text: "网络错误，请稍后重试。" }]);
    }
    setAiLoading(false);
  };

  const updateMastery = (grammarId: string, score: number) => {
    updateGrammarMastery(grammarId, score);
    // Track review for spaced repetition
    const current = reviewLog[grammarId] || { ts: 0, lvl: 0 };
    updateGrammarReviewLog(grammarId, current.lvl + 1);
  };

  // Resolve mastery with decay for display
  const getMastery = (grammarId: string): number => {
    return getGrammarMasteryWithDecay(grammarId);
  };

  const handleSelectGrammar = (grammarId: string) => {
    const gp = GRAMMAR_DATA.find(g => g.id === grammarId);
    if (gp) {
      setSelectedGrammar(gp);
      setSubmitted(false);
      setExerciseAnswers({});
      setChatHistory([]);
      // Close all overlay views when selecting from ladder/tree
      setShowTree(false);
      setShowLadder(false);
      setShowTimeline(false);
      setShowVerbTrainer(false);
      setShowFormulas(false);
      setShowDiscovery(false);
      setShowReview(false);
      setShowInterleaved(false);
      updateMastery(grammarId, 0); // mark as visited
      // Scroll to content area
      setTimeout(() => {
        document.getElementById("grammar-detail-area")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  };

  const selectGrammarPoint = (gp: GrammarPoint) => {
    setSelectedGrammar(gp);
    setSubmitted(false);
    setExerciseAnswers({});
    setChatHistory([]);
    updateMastery(gp.id, 0);
  };

  // Computed mastery map with decay applied (for stats display & child components)
  const decayedMastery = useMemo(() => {
    const map: Record<string, number> = {};
    GRAMMAR_DATA.forEach(g => { map[g.id] = getGrammarMasteryWithDecay(g.id); });
    return map;
  }, [grammarMastery, getGrammarMasteryWithDecay]);

  // Stage-aware grammar list
  const stage: LearningStage = (user?.learningStage || "cet4") as LearningStage;
  const stagePriority = getStageGrammarPriority(stage);
  const stageMaxLevel = STAGE_CONFIG[stage]?.cefrLevel?.split("-").slice(-1)[0] || "B2";
  const levelOrder: Record<string, number> = { A1: 0, A2: 1, B1: 2, B2: 3, C1: 4 };

  // Sort: priority items first, then by level, filter out too-advanced grammar
  const sortedGrammar = useMemo(() => {
    return [...GRAMMAR_DATA]
      .filter(g => {
        const gLevel = levelOrder[g.level] ?? 2;
        const maxLevel = levelOrder[stageMaxLevel] ?? 3;
        // Allow up to 1 level above the stage's max
        return gLevel <= maxLevel + 1;
      })
      .sort((a, b) => {
        const aPriority = stagePriority.indexOf(a.id);
        const bPriority = stagePriority.indexOf(b.id);
        if (aPriority !== -1 && bPriority !== -1) return aPriority - bPriority;
        if (aPriority !== -1) return -1;
        if (bPriority !== -1) return 1;
        return (levelOrder[a.level] ?? 2) - (levelOrder[b.level] ?? 2);
      });
  }, [stage, stagePriority, stageMaxLevel]);

  // Dynamic error correction — generate wrong sentences via LLM
  const [errorGenLoading, setErrorGenLoading] = useState(false);
  const [dynamicErrors, setDynamicErrors] = useState<Array<{ wrong: string; correct: string }>>([]);
  const generateDynamicErrors = async () => {
    setErrorGenLoading(true);
    try {
      if (customLLM.enabled && customLLM.apiKey) {
        const correctSentences = selectedGrammar.examples.map(e => e.correct.replace(/<[^>]+>/g, ""));
        const resp = await fetch("/api/grammar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: `For each correct English sentence below, generate one common learner error version that a Chinese ESL student might make. Return ONLY a JSON array: [{"wrong":"...", "correct":"..."}, ...]. Sentences: ${JSON.stringify(correctSentences)}`,
            grammarPoint: selectedGrammar.title,
            userLevel,
            config: useStore.getState().getActiveLLM(),
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data.reply) {
            const match = data.reply.match(/\[[\s\S]*\]/);
            if (match) {
              const errors = JSON.parse(match[0]);
              setDynamicErrors(errors);
              addToast(`✅ AI 生成了 ${errors.length} 道改错题`, "success");
            }
          }
        }
      }
      if (dynamicErrors.length === 0) {
        // Fallback: rule-based error generation from mistakes
        const errors = selectedGrammar.mistakes.map(m => {
          const parts = m.match(/❌ (.+) → ✓ (.+)/);
          return parts ? { wrong: parts[1], correct: parts[2] } : { wrong: m.replace("❌ ", ""), correct: "" };
        }).filter(e => e.correct);
        setDynamicErrors(errors);
      }
    } catch { /* fallback below */ }
    if (dynamicErrors.length === 0) {
      const errors = selectedGrammar.mistakes.map(m => {
        const parts = m.match(/❌ (.+) → ✓ (.+)/);
        return parts ? { wrong: parts[1], correct: parts[2] } : { wrong: m, correct: "" };
      }).filter(e => e.correct);
      setDynamicErrors(errors);
    }
    setErrorGenLoading(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-extrabold mb-1">语法学习
        <span className="ml-2 text-xs font-normal text-[var(--muted)] bg-[var(--surface-hover)] px-2 py-0.5 rounded-lg transition-all">
          {STAGE_CONFIG[stage].icon} {STAGE_CONFIG[stage].label}
        </span>
      </h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setShowTimeline(!showTimeline); if (showTree) setShowTree(false); }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              showTimeline
                ? "bg-[var(--accent-blue)]/15 text-[var(--accent-blue)] border border-[var(--accent-blue)]/30"
                : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <Clock4 size={13} /> 时态线
          </button>
          <button
            onClick={() => { setShowTree(!showTree); if (showTimeline) setShowTimeline(false); }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              showTree
                ? "bg-[var(--primary)]/15 text-[var(--primary-light)] border border-[var(--primary)]/30"
                : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <GitBranch size={13} /> {showTree ? "详情" : "语法树"}
          </button>
          <button
            onClick={() => setCompareMode(!compareMode)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              compareMode
                ? "bg-[var(--primary)]/15 text-[var(--primary-light)] border border-[var(--primary)]/30"
                : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <Columns2 size={13} /> 对比
          </button>
          <button
            onClick={() => { setShowVerbTrainer(!showVerbTrainer); if (showVerbTrainer) return; }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              showVerbTrainer
                ? "bg-[var(--accent-red)]/15 text-[var(--accent-red)] border border-[var(--accent-red)]/30"
                : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <Zap size={13} /> 动词
          </button>
          <button
            onClick={() => { setShowFormulas(!showFormulas); if (showFormulas) return; }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              showFormulas
                ? "bg-[var(--accent-purple)]/15 text-[var(--accent-purple)] border border-[var(--accent-purple)]/30"
                : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <FileText size={13} /> 公式
          </button>
          <button
            onClick={() => { setShowDiscovery(!showDiscovery); if (showDiscovery) return; }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              showDiscovery
                ? "bg-[var(--primary)]/15 text-[var(--primary-light)] border border-[var(--primary)]/30"
                : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <Lightbulb size={13} /> 发现
          </button>
          <button
            onClick={() => { setShowLadder(!showLadder); if (showLadder) return; }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              showLadder
                ? "bg-[var(--primary)]/15 text-[var(--primary-light)] border border-[var(--primary)]/30"
                : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <Star size={13} /> 路线
          </button>
          <button
            onClick={() => { setShowReview(!showReview); if (showReview) return; }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              showReview
                ? "bg-[var(--accent-purple)]/15 text-[var(--accent-purple)] border border-[var(--accent-purple)]/30"
                : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <Brain size={13} /> 复习
          </button>
          <button
            onClick={() => { setShowPlacement(!showPlacement); if (showPlacement) return; }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              showPlacement
                ? "bg-[var(--accent-green)]/15 text-[var(--accent-green)] border border-[var(--accent-green)]/30"
                : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <Target size={13} /> 诊断
          </button>
          <button
            onClick={() => { setShowInterleaved(!showInterleaved); if (showInterleaved) return; }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
              showInterleaved
                ? "bg-[var(--primary)]/15 text-[var(--primary-light)] border border-[var(--primary)]/30"
                : "border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <Shuffle size={13} /> 混合
          </button>
        </div>
      </div>

      {/* Grammar Stats Overview */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {[
          { label: "语法点", value: GRAMMAR_DATA.length, unit: "个", color: "var(--accent-blue)" },
          { label: "已掌握", value: Object.values(decayedMastery).filter(v => v >= 80).length, unit: "", color: "var(--accent-green)" },
          { label: "学习中", value: Object.values(decayedMastery).filter(v => v > 0 && v < 80).length, unit: "", color: "var(--primary)" },
          { label: "当前等级", value: userLevel, unit: "", color: "var(--accent-purple)" },
        ].map(s => (
          <div key={s.label} className="glass rounded-xl p-3 hover-glow card-lift">
            <div className="text-lg font-extrabold" style={{ color: s.color }}>{s.value}<span className="text-xs text-[var(--muted)] ml-0.5">{s.unit}</span></div>
            <div className="text-[10px] text-[var(--muted)]">{s.label}</div>
          </div>
        ))}
      </div>

      <p className="text-sm text-[var(--muted)] mb-8">系统化学习语法知识点 · AI个性化答疑 · 当前等级: {userLevel}</p>

      {/* Grammar Tree View */}
      {showTree && (
        <div className="mb-8">
          <GrammarTree onSelectGrammar={handleSelectGrammar} onClose={() => setShowTree(false)} mastery={decayedMastery} />
        </div>
      )}

      {/* Tense Timeline View */}
      {showTimeline && (
        <div className="mb-8">
          <TenseTimeline onClose={() => setShowTimeline(false)} />
        </div>
      )}

      {/* Irregular Verb Trainer */}
      {showVerbTrainer && (
        <div className="mb-8">
          <IrregularVerbTrainer onClose={() => setShowVerbTrainer(false)} />
        </div>
      )}

      {/* Grammar Formula Wall */}
      {showFormulas && (
        <div className="mb-8">
          <GrammarFormulas onClose={() => setShowFormulas(false)} />
        </div>
      )}

      {/* Grammar Discovery */}
      {showDiscovery && (
        <div className="mb-8">
          <GrammarDiscovery onClose={() => setShowDiscovery(false)} />
        </div>
      )}

      {/* Grammar Learning Ladder */}
      {showLadder && (
        <div className="mb-8">
          <GrammarLadder onSelect={handleSelectGrammar} mastery={decayedMastery} onClose={() => setShowLadder(false)} />
        </div>
      )}

      {/* Grammar Placement Diagnostic Test */}
      {showPlacement && (
        <div className="mb-8">
          <GrammarPlacementTest onSelectGrammar={handleSelectGrammar} onClose={() => setShowPlacement(false)} />
        </div>
      )}

      {/* Spaced Repetition Review */}
      {showReview && (
        <div className="mb-8">
          <GrammarReview
            grammarData={GRAMMAR_DATA.map(g => ({ id: g.id, title: g.title, level: g.level }))}
            mastery={decayedMastery}
            reviewLog={reviewLog}
            onReview={handleSelectGrammar}
            onUpdateLog={updateGrammarReviewLog}
          />
        </div>
      )}

      {/* Interleaved Mixed Quiz */}
      {showInterleaved && (
        <div className="mb-8">
          <InterleavedQuiz
            grammarData={GRAMMAR_DATA}
            mastery={decayedMastery}
            onClose={() => setShowInterleaved(false)}
          />
        </div>
      )}

      {/* Grammar Point Selector + Detail */}
      {!showTree && (
      <>
      <div className="flex gap-3 mb-8 overflow-x-auto pb-2">
        {sortedGrammar.map((gp) => (
          <button
            key={gp.id}
            onClick={() => selectGrammarPoint(gp)}
            className={`px-4 py-3 rounded-xl border text-left transition-all flex-shrink-0 ${
              selectedGrammar.id === gp.id
                ? "border-[var(--primary)]/40 bg-[var(--primary)]/10"
                : "border-[var(--border)] hover:border-[var(--primary)]/30 hover:bg-[var(--surface-hover)]"
            }`}
          >
            <div className="text-xs text-[var(--primary)] font-semibold">{gp.level} · {gp.category}</div>
            <div className="text-sm font-semibold mt-0.5 max-w-[160px] truncate">{gp.title}</div>
          </button>
        ))}
      </div>

      {/* Comparison mode: select second grammar point */}
      {compareMode && (
        <div className="mb-6 p-4 rounded-xl bg-[var(--surface)] border border-dashed border-[var(--primary)]/40 animate-fade-in">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[var(--muted)] flex items-center gap-1"><Columns2 size={13} /> 对比:</span>
            <span className="text-sm font-bold text-[var(--primary)]">{selectedGrammar.title}</span>
            <span className="text-xs text-[var(--muted)]">vs</span>
            <select
              value={compareId || ""}
              onChange={(e) => setCompareId(e.target.value || null)}
              className="bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-1.5 text-xs outline-none focus:border-[var(--primary)] transition-all duration-200"
            >
              <option value="">选择对比语法点...</option>
              {GRAMMAR_DATA.filter(g => g.id !== selectedGrammar.id).map(g => (
                <option key={g.id} value={g.id}>{g.level} · {g.title}</option>
              ))}
            </select>
            {compareId && (
              <button onClick={() => setCompareId(null)} className="text-xs text-[var(--muted)] hover:text-[var(--accent-red)] transition-all duration-200">✕ 清除</button>
            )}
          </div>
        </div>
      )}

      {/* Comparison view: two-column side-by-side */}
      {compareMode && compareId ? (
        <div className="grid lg:grid-cols-2 gap-6 mb-8 animate-fade-in">
          {[selectedGrammar, GRAMMAR_DATA.find(g => g.id === compareId)!].filter(Boolean).map((gp, idx) => (
            <div key={gp.id} className={`bg-[var(--surface)] border rounded-2xl p-6 ${idx === 0 ? "border-[var(--primary)]/30" : "border-[var(--accent-blue)]/30"}`}>
              <div className="flex items-center gap-2 mb-4">
                <h3 className="font-bold text-base">{idx === 0 ? "🅰" : "🅱"} {gp.title}</h3>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                  gp.level === "C1" ? "bg-[var(--accent-red)]/10 text-[var(--accent-red)]" :
                  gp.level === "B2" || gp.level === "B1" ? "bg-[var(--primary)]/10 text-[var(--primary-light)]" :
                  "bg-[var(--accent-green)]/10 text-[var(--accent-green)]"
                }`}>{gp.level}</span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--muted)] mb-4">{gp.rule}</p>
              <h4 className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mb-2">例句</h4>
              <div className="space-y-2">
                {gp.examples.map((ex, i) => (
                  <div key={i} className="bg-[var(--surface-hover)] rounded-xl p-2.5 text-xs">
                    <p dangerouslySetInnerHTML={{ __html: ex.correct }} />
                    <p className="text-[10px] text-[var(--muted)] mt-1">{ex.explanation}</p>
                  </div>
                ))}
              </div>
              <h4 className="text-[10px] font-semibold text-[var(--muted)] uppercase tracking-wider mt-4 mb-2">常见错误</h4>
              <div className="space-y-1.5">
                {gp.mistakes.map((m, i) => (
                  <p key={i} className="text-[10px] text-[var(--accent-red)]">{m}</p>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
      <div id="grammar-detail-area" className="grid lg:grid-cols-2 gap-8">
        {/* Left: Content */}
        <div className="space-y-6">
          {/* Rule Card */}
          <div className="glass rounded-2xl p-6 hover-glow">
            <div className="flex items-center gap-2 mb-4">
              <h3 className="font-bold text-lg">📖 语法讲解</h3>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                selectedGrammar.level === "C1" ? "bg-[var(--accent-red)]/10 text-[var(--accent-red)]" :
                selectedGrammar.level === "B2" || selectedGrammar.level === "B1" ? "bg-[var(--primary)]/10 text-[var(--primary-light)]" :
                "bg-[var(--accent-green)]/10 text-[var(--accent-green)]"
              }`}>{selectedGrammar.level}</span>
            </div>
            <p className="text-sm leading-relaxed text-[var(--foreground)] mb-4">{selectedGrammar.rule}</p>

            <h4 className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">例句</h4>
            <div className="space-y-3">
              {selectedGrammar.examples.map((ex, i) => (
                <div key={i} className="bg-[var(--surface-hover)] rounded-xl p-3 text-sm">
                  <p dangerouslySetInnerHTML={{ __html: ex.correct }} />
                  <p className="text-xs text-[var(--muted)] mt-1">{ex.explanation}</p>
                </div>
              ))}
            </div>

            <h4 className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider mt-4 mb-2">常见错误</h4>
            <div className="space-y-2">
              {selectedGrammar.mistakes.map((m, i) => (
                <p key={i} className="text-xs text-[var(--accent-red)]">{m}</p>
              ))}
            </div>
          </div>

          {/* Exercise Card — per grammar point */}
          <div className="glass rounded-2xl p-6 hover-glow">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">✏️ 练习题</h3>
              {/* Exercise mode tabs */}
              <div className="flex gap-1 bg-[var(--surface-hover)] rounded-xl p-0.5">
                <button
                  onClick={() => { setExerciseMode("choice"); setSubmitted(false); setExerciseAnswers({}); setErrorSubmitted(false); }}
                  className={`px-3 py-1 rounded-xl text-xs font-medium transition-all duration-200 ${exerciseMode === "choice" ? "bg-[var(--primary)] text-white" : "text-[var(--muted)] hover:text-[var(--foreground)]"}`}
                >选择题</button>
                <button
                  onClick={() => { setExerciseMode("error"); setSubmitted(false); setErrorSubmitted(false); setErrorInput(""); }}
                  className={`px-3 py-1 rounded-xl text-xs font-medium transition-all duration-200 ${exerciseMode === "error" ? "bg-[var(--accent-red)] text-white" : "text-[var(--muted)] hover:text-[var(--foreground)]"}`}
                >
                  <AlertTriangle size={11} className="inline mr-0.5" />改错题
                </button>
              </div>
            </div>

            {/* Multiple Choice Mode */}
            {exerciseMode === "choice" && (
            <>
            <div className="space-y-5">
              {selectedGrammar.exercises.map((ex, qi) => (
                <div key={qi}>
                  <p className="text-sm font-medium mb-2">{qi + 1}. {ex.q}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {ex.options.map((opt, oi) => {
                      const isSelected = exerciseAnswers[qi] === oi;
                      const isCorrect = oi === ex.correct;
                      let borderClass = "border-[var(--border)]";
                      if (submitted && isSelected) borderClass = isCorrect ? "border-[var(--accent-green)] bg-[var(--accent-green)]/5" : "border-[var(--accent-red)] bg-[var(--accent-red)]/5";
                      else if (isSelected) borderClass = "border-[var(--primary)]/40 bg-[var(--primary)]/5";
                      return (
                        <button
                          key={oi}
                          onClick={() => handleAnswer(qi, oi)}
                          className={`p-3 rounded-xl border text-sm text-left transition-all ${borderClass}`}
                        >
                          {opt}
                          {submitted && isSelected && (isCorrect ? <Check size={14} className="inline ml-1 text-[var(--accent-green)]" /> : <X size={14} className="inline ml-1 text-[var(--accent-red)]" />)}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && exerciseAnswers[qi] !== undefined && exerciseAnswers[qi] !== ex.correct && (
                    <p className="text-xs text-[var(--muted)] mt-1">{ex.explanation}</p>
                  )}
                </div>
              ))}
            </div>
            {!submitted && (
              <button onClick={checkAnswers} className="mt-6 w-full py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 transition-all duration-200"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>提交答案</button>
            )}
            {submitted && (
              <button onClick={resetExercises} className="mt-4 w-full py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-hover)] transition-all duration-200">重新练习</button>
            )}
            </>
            )}

            {/* Error Correction Mode */}
            {exerciseMode === "error" && (() => {
              const allErrors = dynamicErrors.length > 0 ? dynamicErrors : selectedGrammar.mistakes.map(m => {
                const parts = m.match(/❌ (.+) → ✓ (.+)/);
                return parts ? { wrong: parts[1], correct: parts[2] } : { wrong: m, correct: "" };
              }).filter(e => e.correct);
              const m = allErrors[errorIdx];
              if (!m) return (
                <div className="text-center py-4">
                  <p className="text-xs text-[var(--muted)] mb-3">该语法点暂无改错题</p>
                  <button onClick={generateDynamicErrors} disabled={errorGenLoading}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-white hover:scale-105 active:scale-95 disabled:opacity-50 transition-all duration-200"
                    style={{ background: "linear-gradient(135deg, #8b5cf6, #7c3aed)" }}>
                    <Sparkles size={12} className="inline mr-1" />
                    {errorGenLoading ? "AI 生成中..." : "AI 生成改错题"}
                  </button>
                </div>
              );
              const wrong = m.wrong;
              const correct = m.correct;
              const isCorrect = errorInput.trim().toLowerCase() === correct.toLowerCase();

              return (
            <>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <p className="text-xs text-[var(--muted)]">找出错误并改正 · {errorIdx + 1}/{allErrors.length}</p>
                {dynamicErrors.length > 0 && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-lg bg-[var(--accent-purple)]/10 text-[var(--accent-purple)] transition-all">AI 生成</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {errorScore > 0 && <p className="text-xs text-[var(--accent-green)]">✓ {errorScore}</p>}
                <button onClick={generateDynamicErrors} disabled={errorGenLoading}
                  className="text-[10px] px-2 py-1 rounded-lg border border-[var(--accent-purple)]/30 text-[var(--accent-purple)] hover:bg-[var(--accent-purple)]/10 disabled:opacity-50 flex items-center gap-1 transition-all">
                  {errorGenLoading ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={10} />}
                  {dynamicErrors.length > 0 ? "重新生成" : "AI 生成更多"}
                </button>
              </div>
            </div>
            <div className="bg-[var(--surface-hover)] rounded-xl p-5 mb-4">
              <p className="text-sm mb-4">
                <span className="text-[var(--accent-red)] font-semibold">#{errorIdx + 1}</span>
                {" "}修正: <span className="text-[var(--accent-red)] line-through decoration-dashed">{wrong}</span>
              </p>
              {!errorSubmitted ? (
                <input
                  type="text"
                  value={errorInput}
                  onChange={e => setErrorInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") {
                    setErrorSubmitted(true);
                    const ok = errorInput.trim().toLowerCase() === correct.toLowerCase();
                    if (ok) { setErrorScore(s => s + 1); updateMastery(selectedGrammar.id, 10); }
                  }}}
                  placeholder="输入正确的句子..."
                  className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200"
                  autoFocus
                />
              ) : (
                <div className={`p-4 rounded-xl text-sm ${isCorrect ? "bg-[var(--accent-green)]/10 text-[var(--accent-green)]" : "bg-[var(--accent-red)]/10 text-[var(--accent-red)]"}`}>
                  <p className="font-semibold mb-1">{isCorrect ? <><Check size={14} className="inline mr-1" /> 正确！</> : <><X size={14} className="inline mr-1" /> 不正确</>}</p>
                  {!isCorrect && <p>正确答案: <span className="font-bold">{correct}</span></p>}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              {!errorSubmitted ? (
                <button onClick={() => {
                  setErrorSubmitted(true);
                  const ok = errorInput.trim().toLowerCase() === correct.toLowerCase();
                  if (ok) { setErrorScore(s => s + 1); updateMastery(selectedGrammar.id, 10); }
                }} disabled={!errorInput.trim()}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 disabled:opacity-50 transition-all duration-200"
                  style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>检查答案</button>
              ) : (
                errorIdx + 1 < allErrors.length ? (
                  <button onClick={() => { setErrorIdx(i => i + 1); setErrorSubmitted(false); setErrorInput(""); }}
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white shine-hover hover:scale-105 active:scale-95 transition-all duration-200"
                    style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>下一题 →</button>
                ) : (
                  <button onClick={() => {
                    addToast(`改错完成！得分 ${errorScore + (isCorrect ? 1 : 0)}/${allErrors.length}`, "success");
                    updateMastery(selectedGrammar.id, 20);
                    setErrorIdx(0); setErrorSubmitted(false); setErrorInput(""); setErrorScore(0);
                  }}
                    className="flex-1 py-2.5 rounded-xl border border-[var(--border)] text-sm font-semibold hover:bg-[var(--surface-hover)] transition-all duration-200">完成，重新来</button>
                )
              )}
            </div>
            </>
              );
            })()}
          </div>
        </div>

        {/* Right: AI Chat */}
        <div className="space-y-6">
          <div className="glass rounded-2xl p-6 hover-glow flex flex-col" style={{ minHeight: "500px" }}>
            <div className="flex items-center gap-2 mb-4">
              <MessageCircle size={18} className="text-[var(--primary)]" />
              <h3 className="font-bold">AI 语法答疑</h3>
              <span className="text-[10px] px-2 py-0.5 rounded-lg bg-[var(--primary)]/10 text-[var(--primary-light)] transition-all">GPT</span>
            </div>

            {/* Chat messages */}
            <div className="flex-1 space-y-3 mb-4 overflow-y-auto max-h-[350px] lg:max-h-[400px]">
              {chatHistory.length === 0 && (
                <div className="text-center py-12">
                  <Sparkles size={32} className="mx-auto mb-3 text-[var(--muted)]" />
                  <p className="text-sm text-[var(--muted)]">对语法点有疑问？</p>
                  <p className="text-xs text-[var(--muted)] mt-1">输入你的问题，AI 将结合上下文解答</p>
                </div>
              )}
              {chatHistory.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${
                    msg.role === "user"
                      ? "bg-[var(--primary)] text-white rounded-br-md"
                      : "bg-[var(--surface-hover)] rounded-bl-md"
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {aiLoading && (
                <div className="flex justify-start">
                  <div className="bg-[var(--surface-hover)] rounded-xl rounded-bl-md px-4 py-3 text-sm">
                    <span className="flex gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--muted)] animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--muted)] animate-bounce" style={{ animationDelay: "0.1s" }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--muted)] animate-bounce" style={{ animationDelay: "0.2s" }} />
                    </span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") askAI(); }}
                placeholder={`关于"${selectedGrammar.title}"有什么疑问？`}
                className="flex-1 bg-[var(--background)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm outline-none focus:border-[var(--primary)] transition-all duration-200"
              />
              <button
                onClick={askAI}
                disabled={aiLoading || !aiQuestion.trim()}
                className="px-4 py-2.5 rounded-xl text-white disabled:opacity-40 shine-hover hover:scale-105 active:scale-95 transition-all duration-200"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
      )}
      </>
      )}
    </div>
  );
}
