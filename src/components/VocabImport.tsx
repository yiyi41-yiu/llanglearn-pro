"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { fetchWordDataBatch } from "@/lib/dictionary-api";
import { Upload, FileText, Check, BookOpen, Database, File, Loader2, Sparkles, Search, ChevronDown, ChevronRight } from "lucide-react";
import { STAGE_CONFIG, type LearningStage } from "@/lib/store";

// Preset word lists with frequency and definitions
// Each list covers core vocabulary for a specific learning stage
// Dictionary API auto-enriches synonyms/antonyms/examples on import
const PRESET_LISTS: Record<string, { name: string; desc: string; icon: string; stage: string; words: Array<{ word: string; phonetic: string; partOfSpeech: string; definition: string; example: string; difficulty: number; frequency: number }> }> = {
  // ═══ 中小学 ═══
  primary: { name: "小学英语核心", desc: "3-6年级课标词汇，约600词", icon: "🎒", stage: "primary", words: [
    { word: "apple", phonetic: "/ˈæpl/", partOfSpeech: "n.", definition: "苹果", example: "I eat an apple every day.", difficulty: 1, frequency: 100 },
    { word: "book", phonetic: "/bʊk/", partOfSpeech: "n.", definition: "书", example: "Please open your book.", difficulty: 1, frequency: 80 },
    { word: "cat", phonetic: "/kæt/", partOfSpeech: "n.", definition: "猫", example: "The cat is sleeping.", difficulty: 1, frequency: 90 },
    { word: "dog", phonetic: "/dɒɡ/", partOfSpeech: "n.", definition: "狗", example: "I have a dog at home.", difficulty: 1, frequency: 85 },
    { word: "family", phonetic: "/ˈfæməli/", partOfSpeech: "n.", definition: "家庭", example: "My family has four people.", difficulty: 1, frequency: 70 },
    { word: "friend", phonetic: "/frend/", partOfSpeech: "n.", definition: "朋友", example: "She is my best friend.", difficulty: 1, frequency: 65 },
    { word: "happy", phonetic: "/ˈhæpi/", partOfSpeech: "adj.", definition: "快乐的", example: "I'm happy to see you.", difficulty: 1, frequency: 55 },
    { word: "school", phonetic: "/skuːl/", partOfSpeech: "n.", definition: "学校", example: "I go to school by bus.", difficulty: 1, frequency: 60 },
    { word: "teacher", phonetic: "/ˈtiːtʃər/", partOfSpeech: "n.", definition: "老师", example: "Our teacher is very kind.", difficulty: 1, frequency: 50 },
    { word: "water", phonetic: "/ˈwɔːtər/", partOfSpeech: "n.", definition: "水", example: "Please give me some water.", difficulty: 1, frequency: 45 },
    { word: "beautiful", phonetic: "/ˈbjuːtɪfl/", partOfSpeech: "adj.", definition: "美丽的", example: "What a beautiful flower!", difficulty: 1, frequency: 200 },
    { word: "breakfast", phonetic: "/ˈbrekfəst/", partOfSpeech: "n.", definition: "早餐", example: "I have breakfast at 7 am.", difficulty: 1, frequency: 300 },
    { word: "classroom", phonetic: "/ˈklɑːsruːm/", partOfSpeech: "n.", definition: "教室", example: "The classroom is clean and bright.", difficulty: 1, frequency: 250 },
    { word: "color", phonetic: "/ˈkʌlər/", partOfSpeech: "n.", definition: "颜色", example: "What color do you like?", difficulty: 1, frequency: 180 },
    { word: "dinner", phonetic: "/ˈdɪnər/", partOfSpeech: "n.", definition: "晚餐", example: "We had dinner together.", difficulty: 1, frequency: 280 },
    { word: "exercise", phonetic: "/ˈeksəsaɪz/", partOfSpeech: "n.", definition: "运动；练习", example: "Doing exercise is good for health.", difficulty: 1, frequency: 350 },
    { word: "favorite", phonetic: "/ˈfeɪvərɪt/", partOfSpeech: "adj.", definition: "最喜欢的", example: "Blue is my favorite color.", difficulty: 1, frequency: 220 },
    { word: "holiday", phonetic: "/ˈhɒlədeɪ/", partOfSpeech: "n.", definition: "假期", example: "We went to the beach last holiday.", difficulty: 1, frequency: 400 },
    { word: "important", phonetic: "/ɪmˈpɔːtnt/", partOfSpeech: "adj.", definition: "重要的", example: "This is an important lesson.", difficulty: 1, frequency: 150 },
    { word: "morning", phonetic: "/ˈmɔːnɪŋ/", partOfSpeech: "n.", definition: "早晨", example: "Good morning, everyone!", difficulty: 1, frequency: 120 },
  ]},
  junior: { name: "初中英语核心", desc: "7-9年级中考词汇，约1500词", icon: "📘", stage: "junior", words: [
    { word: "ability", phonetic: "/əˈbɪləti/", partOfSpeech: "n.", definition: "能力", example: "She has the ability to learn fast.", difficulty: 1, frequency: 800 },
    { word: "achieve", phonetic: "/əˈtʃiːv/", partOfSpeech: "v.", definition: "达到；取得", example: "Work hard to achieve your goals.", difficulty: 1, frequency: 1000 },
    { word: "active", phonetic: "/ˈæktɪv/", partOfSpeech: "adj.", definition: "积极的；活跃的", example: "Stay active and healthy.", difficulty: 1, frequency: 900 },
    { word: "advantage", phonetic: "/ədˈvɑːntɪdʒ/", partOfSpeech: "n.", definition: "优势；优点", example: "What's the advantage of this method?", difficulty: 2, frequency: 2000 },
    { word: "advice", phonetic: "/ədˈvaɪs/", partOfSpeech: "n.", definition: "建议", example: "Can you give me some advice?", difficulty: 1, frequency: 1100 },
    { word: "affect", phonetic: "/əˈfekt/", partOfSpeech: "v.", definition: "影响", example: "Weather affects our mood.", difficulty: 2, frequency: 1800 },
    { word: "ancient", phonetic: "/ˈeɪnʃənt/", partOfSpeech: "adj.", definition: "古代的", example: "They visited ancient temples.", difficulty: 2, frequency: 2500 },
    { word: "attend", phonetic: "/əˈtend/", partOfSpeech: "v.", definition: "参加", example: "Will you attend the meeting?", difficulty: 1, frequency: 1500 },
    { word: "avoid", phonetic: "/əˈvɔɪd/", partOfSpeech: "v.", definition: "避免", example: "Try to avoid making the same mistake.", difficulty: 2, frequency: 2200 },
    { word: "believe", phonetic: "/bɪˈliːv/", partOfSpeech: "v.", definition: "相信", example: "I believe you can do it.", difficulty: 1, frequency: 700 },
    { word: "celebrate", phonetic: "/ˈselɪbreɪt/", partOfSpeech: "v.", definition: "庆祝", example: "We celebrate New Year with family.", difficulty: 2, frequency: 2600 },
    { word: "communicate", phonetic: "/kəˈmjuːnɪkeɪt/", partOfSpeech: "v.", definition: "交流", example: "We communicate by email.", difficulty: 2, frequency: 2400 },
    { word: "compare", phonetic: "/kəmˈpeər/", partOfSpeech: "v.", definition: "比较", example: "Compare the two pictures.", difficulty: 2, frequency: 2800 },
    { word: "complete", phonetic: "/kəmˈpliːt/", partOfSpeech: "v.", definition: "完成", example: "Please complete the form.", difficulty: 1, frequency: 1300 },
    { word: "condition", phonetic: "/kənˈdɪʃn/", partOfSpeech: "n.", definition: "条件；状况", example: "The car is in good condition.", difficulty: 2, frequency: 3000 },
    { word: "connect", phonetic: "/kəˈnekt/", partOfSpeech: "v.", definition: "连接", example: "Connect the wires carefully.", difficulty: 2, frequency: 3200 },
    { word: "consider", phonetic: "/kənˈsɪdər/", partOfSpeech: "v.", definition: "考虑", example: "Please consider my suggestion.", difficulty: 2, frequency: 1900 },
    { word: "continue", phonetic: "/kənˈtɪnjuː/", partOfSpeech: "v.", definition: "继续", example: "Let's continue our discussion.", difficulty: 1, frequency: 1400 },
    { word: "create", phonetic: "/kriˈeɪt/", partOfSpeech: "v.", definition: "创造", example: "Artists create beautiful works.", difficulty: 2, frequency: 1600 },
    { word: "describe", phonetic: "/dɪˈskraɪb/", partOfSpeech: "v.", definition: "描述", example: "Can you describe what you saw?", difficulty: 2, frequency: 2300 },
  ]},
  senior: { name: "高中英语核心", desc: "10-12年级高考词汇，约3500词", icon: "📙", stage: "senior", words: [
    { word: "abandon", phonetic: "/əˈbændən/", partOfSpeech: "v.", definition: "放弃；抛弃", example: "They abandoned the sinking ship.", difficulty: 2, frequency: 1200 },
    { word: "absorb", phonetic: "/əbˈzɔːb/", partOfSpeech: "v.", definition: "吸收；吸引", example: "Plants absorb sunlight.", difficulty: 3, frequency: 3500 },
    { word: "abstract", phonetic: "/ˈæbstrækt/", partOfSpeech: "adj.", definition: "抽象的", example: "The idea is too abstract.", difficulty: 3, frequency: 3000 },
    { word: "academic", phonetic: "/ˌækəˈdemɪk/", partOfSpeech: "adj.", definition: "学术的", example: "She has strong academic skills.", difficulty: 2, frequency: 2000 },
    { word: "accelerate", phonetic: "/əkˈseləreɪt/", partOfSpeech: "v.", definition: "加速", example: "The car accelerated quickly.", difficulty: 3, frequency: 4000 },
    { word: "accomplish", phonetic: "/əˈkʌmplɪʃ/", partOfSpeech: "v.", definition: "完成；实现", example: "We accomplished our mission.", difficulty: 2, frequency: 2500 },
    { word: "accumulate", phonetic: "/əˈkjuːmjəleɪt/", partOfSpeech: "v.", definition: "积累", example: "Dust accumulates over time.", difficulty: 3, frequency: 4800 },
    { word: "accurate", phonetic: "/ˈækjərət/", partOfSpeech: "adj.", definition: "精确的", example: "The data must be accurate.", difficulty: 2, frequency: 2200 },
    { word: "acknowledge", phonetic: "/əkˈnɒlɪdʒ/", partOfSpeech: "v.", definition: "承认", example: "He acknowledged his error.", difficulty: 3, frequency: 3500 },
    { word: "acquire", phonetic: "/əˈkwaɪər/", partOfSpeech: "v.", definition: "获得；习得", example: "She acquired new skills.", difficulty: 2, frequency: 2800 },
    { word: "adequate", phonetic: "/ˈædɪkwət/", partOfSpeech: "adj.", definition: "足够的", example: "The supply is adequate.", difficulty: 2, frequency: 3800 },
    { word: "adjust", phonetic: "/əˈdʒʌst/", partOfSpeech: "v.", definition: "调整", example: "Adjust the seat height.", difficulty: 1, frequency: 2600 },
    { word: "administration", phonetic: "/ədˌmɪnɪˈstreɪʃn/", partOfSpeech: "n.", definition: "管理；行政", example: "The new administration took over.", difficulty: 3, frequency: 3400 },
    { word: "adopt", phonetic: "/əˈdɒpt/", partOfSpeech: "v.", definition: "采用；收养", example: "We adopted a new approach.", difficulty: 2, frequency: 3200 },
    { word: "aggressive", phonetic: "/əˈɡresɪv/", partOfSpeech: "adj.", definition: "侵略的；积极的", example: "The company is very aggressive.", difficulty: 3, frequency: 4200 },
    { word: "allocate", phonetic: "/ˈæləkeɪt/", partOfSpeech: "v.", definition: "分配", example: "Funds were allocated for research.", difficulty: 3, frequency: 4800 },
    { word: "alternative", phonetic: "/ɔːlˈtɜːnətɪv/", partOfSpeech: "n.", definition: "替代方案", example: "We need an alternative plan.", difficulty: 2, frequency: 1800 },
    { word: "ambiguous", phonetic: "/æmˈbɪɡjuəs/", partOfSpeech: "adj.", definition: "模糊的", example: "The statement is ambiguous.", difficulty: 3, frequency: 5500 },
    { word: "analyze", phonetic: "/ˈænəlaɪz/", partOfSpeech: "v.", definition: "分析", example: "Let's analyze the data.", difficulty: 2, frequency: 1500 },
    { word: "anticipate", phonetic: "/ænˈtɪsɪpeɪt/", partOfSpeech: "v.", definition: "预期；预料", example: "We anticipate good results.", difficulty: 3, frequency: 5000 },
  ]},
  // ═══ 大学考试 ═══
  cet4: { name: "大学四级 (CET-4)", desc: "约4500词，高频学术基础词汇", icon: "🎓", stage: "cet4", words: [
    { word: "abandon", phonetic: "/əˈbændən/", partOfSpeech: "v.", definition: "放弃；抛弃", example: "They had to abandon the plan.", difficulty: 2, frequency: 1200 },
    { word: "abstract", phonetic: "/ˈæbstrækt/", partOfSpeech: "adj.", definition: "抽象的", example: "The concept is too abstract.", difficulty: 3, frequency: 3000 },
    { word: "abundant", phonetic: "/əˈbʌndənt/", partOfSpeech: "adj.", definition: "丰富的", example: "The region has abundant resources.", difficulty: 3, frequency: 4500 },
    { word: "academic", phonetic: "/ˌækəˈdemɪk/", partOfSpeech: "adj.", definition: "学术的", example: "She has an impressive academic record.", difficulty: 2, frequency: 2000 },
    { word: "accelerate", phonetic: "/əkˈseləreɪt/", partOfSpeech: "v.", definition: "加速", example: "The car accelerated smoothly.", difficulty: 3, frequency: 4000 },
    { word: "accomplish", phonetic: "/əˈkʌmplɪʃ/", partOfSpeech: "v.", definition: "完成；实现", example: "We accomplished our goal.", difficulty: 2, frequency: 2500 },
    { word: "accurate", phonetic: "/ˈækjərət/", partOfSpeech: "adj.", definition: "准确的", example: "The report needs to be accurate.", difficulty: 2, frequency: 2200 },
    { word: "achieve", phonetic: "/əˈtʃiːv/", partOfSpeech: "v.", definition: "取得；达到", example: "She worked hard to achieve her dreams.", difficulty: 1, frequency: 1000 },
    { word: "acknowledge", phonetic: "/əkˈnɒlɪdʒ/", partOfSpeech: "v.", definition: "承认；确认", example: "He acknowledged his mistake.", difficulty: 3, frequency: 3500 },
    { word: "acquire", phonetic: "/əˈkwaɪər/", partOfSpeech: "v.", definition: "获得；习得", example: "It takes years to acquire fluency.", difficulty: 2, frequency: 2800 },
    { word: "adapt", phonetic: "/əˈdæpt/", partOfSpeech: "v.", definition: "适应；改编", example: "Animals must adapt to change.", difficulty: 2, frequency: 3200 },
    { word: "adequate", phonetic: "/ˈædɪkwət/", partOfSpeech: "adj.", definition: "足够的", example: "The facilities are adequate.", difficulty: 2, frequency: 3800 },
    { word: "adjust", phonetic: "/əˈdʒʌst/", partOfSpeech: "v.", definition: "调整；适应", example: "Adjust the volume with this button.", difficulty: 1, frequency: 2600 },
    { word: "advocate", phonetic: "/ˈædvəkeɪt/", partOfSpeech: "v.", definition: "提倡；拥护", example: "She advocates for better conditions.", difficulty: 3, frequency: 5000 },
    { word: "aggressive", phonetic: "/əˈɡresɪv/", partOfSpeech: "adj.", definition: "侵略的；积极的", example: "An aggressive marketing strategy.", difficulty: 3, frequency: 4200 },
    { word: "allocate", phonetic: "/ˈæləkeɪt/", partOfSpeech: "v.", definition: "分配；拨出", example: "The government allocated funds.", difficulty: 3, frequency: 4800 },
    { word: "alternative", phonetic: "/ɔːlˈtɜːnətɪv/", partOfSpeech: "n.", definition: "替代方案", example: "We need an alternative to fossil fuels.", difficulty: 2, frequency: 1800 },
    { word: "analyze", phonetic: "/ˈænəlaɪz/", partOfSpeech: "v.", definition: "分析", example: "We need to analyze the data.", difficulty: 2, frequency: 1500 },
    { word: "approach", phonetic: "/əˈprəʊtʃ/", partOfSpeech: "n.", definition: "方法；途径", example: "We need a new approach.", difficulty: 2, frequency: 1200 },
    { word: "appropriate", phonetic: "/əˈprəʊpriət/", partOfSpeech: "adj.", definition: "适当的", example: "Is this appropriate for the occasion?", difficulty: 3, frequency: 3600 },
  ]},
  cet6: { name: "大学六级 (CET-6)", desc: "约6000词，学术进阶词汇", icon: "🎓", stage: "cet6", words: [
    { word: "adhere", phonetic: "/ədˈhɪər/", partOfSpeech: "v.", definition: "坚持；遵守", example: "We must adhere to the rules.", difficulty: 4, frequency: 7000 },
    { word: "adjacent", phonetic: "/əˈdʒeɪsnt/", partOfSpeech: "adj.", definition: "邻近的", example: "The two buildings are adjacent.", difficulty: 4, frequency: 8000 },
    { word: "allege", phonetic: "/əˈledʒ/", partOfSpeech: "v.", definition: "声称；指控", example: "He alleged that he was innocent.", difficulty: 4, frequency: 7500 },
    { word: "alleviate", phonetic: "/əˈliːvieɪt/", partOfSpeech: "v.", definition: "减轻；缓解", example: "Medicine can alleviate pain.", difficulty: 4, frequency: 8500 },
    { word: "ambiguous", phonetic: "/æmˈbɪɡjuəs/", partOfSpeech: "adj.", definition: "模棱两可的", example: "The contract language is ambiguous.", difficulty: 3, frequency: 5500 },
    { word: "amend", phonetic: "/əˈmend/", partOfSpeech: "v.", definition: "修改；修正", example: "We need to amend the agreement.", difficulty: 4, frequency: 9000 },
    { word: "analogy", phonetic: "/əˈnælədʒi/", partOfSpeech: "n.", definition: "类比；相似", example: "He drew an analogy between the two.", difficulty: 4, frequency: 9500 },
    { word: "anticipate", phonetic: "/ænˈtɪsɪpeɪt/", partOfSpeech: "v.", definition: "预期；期望", example: "We anticipate strong demand.", difficulty: 3, frequency: 5000 },
    { word: "apparatus", phonetic: "/ˌæpəˈreɪtəs/", partOfSpeech: "n.", definition: "仪器；设备", example: "The laboratory apparatus is expensive.", difficulty: 4, frequency: 10000 },
    { word: "appraise", phonetic: "/əˈpreɪz/", partOfSpeech: "v.", definition: "评估；鉴定", example: "They appraised the property value.", difficulty: 4, frequency: 11000 },
    { word: "articulate", phonetic: "/ɑːˈtɪkjəleɪt/", partOfSpeech: "v.", definition: "清晰表达", example: "She articulated her ideas clearly.", difficulty: 4, frequency: 8800 },
    { word: "ascertain", phonetic: "/ˌæsəˈteɪn/", partOfSpeech: "v.", definition: "查明；确定", example: "We must ascertain the facts.", difficulty: 4, frequency: 10500 },
    { word: "assert", phonetic: "/əˈsɜːt/", partOfSpeech: "v.", definition: "断言；坚持", example: "He asserted his innocence.", difficulty: 3, frequency: 6500 },
    { word: "assess", phonetic: "/əˈses/", partOfSpeech: "v.", definition: "评估；评定", example: "The teacher will assess your progress.", difficulty: 2, frequency: 1800 },
    { word: "consolidate", phonetic: "/kənˈsɒlɪdeɪt/", partOfSpeech: "v.", definition: "巩固；合并", example: "Let's consolidate our gains.", difficulty: 4, frequency: 9200 },
    { word: "contemplate", phonetic: "/ˈkɒntəmpleɪt/", partOfSpeech: "v.", definition: "沉思；考虑", example: "She contemplated her future.", difficulty: 4, frequency: 9800 },
    { word: "deteriorate", phonetic: "/dɪˈtɪəriəreɪt/", partOfSpeech: "v.", definition: "恶化", example: "His health began to deteriorate.", difficulty: 4, frequency: 8700 },
    { word: "elicit", phonetic: "/ɪˈlɪsɪt/", partOfSpeech: "v.", definition: "引出；探出", example: "The question elicited a response.", difficulty: 4, frequency: 10200 },
    { word: "embody", phonetic: "/ɪmˈbɒdi/", partOfSpeech: "v.", definition: "体现；包含", example: "The statue embodies courage.", difficulty: 4, frequency: 9600 },
    { word: "endeavor", phonetic: "/ɪnˈdevər/", partOfSpeech: "v.", definition: "努力；尽力", example: "We endeavor to provide the best service.", difficulty: 4, frequency: 9400 },
  ]},
  tem4: { name: "专四 (TEM-4)", desc: "英语专业四级，约8000词", icon: "📜", stage: "tem4", words: [
    { word: "abolish", phonetic: "/əˈbɒlɪʃ/", partOfSpeech: "v.", definition: "废除", example: "Slavery was abolished long ago.", difficulty: 4, frequency: 8000 },
    { word: "absurd", phonetic: "/əbˈsɜːd/", partOfSpeech: "adj.", definition: "荒谬的", example: "That's an absurd suggestion.", difficulty: 3, frequency: 7000 },
    { word: "acquaint", phonetic: "/əˈkweɪnt/", partOfSpeech: "v.", definition: "使熟悉", example: "Let me acquaint you with the facts.", difficulty: 4, frequency: 9500 },
    { word: "adhere", phonetic: "/ədˈhɪər/", partOfSpeech: "v.", definition: "坚持；粘附", example: "The stamp adheres to the envelope.", difficulty: 4, frequency: 7000 },
    { word: "adolescent", phonetic: "/ˌædəˈlesnt/", partOfSpeech: "n.", definition: "青少年", example: "Adolescents face many pressures.", difficulty: 3, frequency: 5500 },
    { word: "aesthetic", phonetic: "/iːsˈθetɪk/", partOfSpeech: "adj.", definition: "美学的", example: "The design is aesthetically pleasing.", difficulty: 4, frequency: 8500 },
    { word: "affirm", phonetic: "/əˈfɜːm/", partOfSpeech: "v.", definition: "肯定；确认", example: "She affirmed her commitment.", difficulty: 4, frequency: 9000 },
    { word: "aggravate", phonetic: "/ˈæɡrəveɪt/", partOfSpeech: "v.", definition: "加重；恶化", example: "Stress aggravates the condition.", difficulty: 4, frequency: 9500 },
    { word: "alienate", phonetic: "/ˈeɪliəneɪt/", partOfSpeech: "v.", definition: "疏远；离间", example: "His behavior alienated his friends.", difficulty: 4, frequency: 10000 },
    { word: "allege", phonetic: "/əˈledʒ/", partOfSpeech: "v.", definition: "声称", example: "The plaintiff alleged fraud.", difficulty: 4, frequency: 7500 },
    { word: "allude", phonetic: "/əˈluːd/", partOfSpeech: "v.", definition: "暗指；提及", example: "He alluded to the problem.", difficulty: 4, frequency: 10500 },
    { word: "ambiguous", phonetic: "/æmˈbɪɡjuəs/", partOfSpeech: "adj.", definition: "模糊的", example: "The message was ambiguous.", difficulty: 3, frequency: 5500 },
    { word: "amend", phonetic: "/əˈmend/", partOfSpeech: "v.", definition: "修改；改善", example: "We need to amend the law.", difficulty: 4, frequency: 9000 },
    { word: "analogy", phonetic: "/əˈnælədʒi/", partOfSpeech: "n.", definition: "类比", example: "It's a useful analogy.", difficulty: 4, frequency: 9500 },
    { word: "anonymous", phonetic: "/əˈnɒnɪməs/", partOfSpeech: "adj.", definition: "匿名的", example: "The donation was anonymous.", difficulty: 3, frequency: 6000 },
  ]},
  tem8: { name: "专八 (TEM-8)", desc: "英语专业八级，约13000词", icon: "📜", stage: "tem8", words: [
    { word: "aberration", phonetic: "/ˌæbəˈreɪʃn/", partOfSpeech: "n.", definition: "异常；偏差", example: "The incident was an aberration.", difficulty: 5, frequency: 15000 },
    { word: "abrogate", phonetic: "/ˈæbrəɡeɪt/", partOfSpeech: "v.", definition: "废除；取消", example: "The treaty was abrogated.", difficulty: 5, frequency: 18000 },
    { word: "accolade", phonetic: "/ˈækəleɪd/", partOfSpeech: "n.", definition: "荣誉；赞扬", example: "She received many accolades.", difficulty: 5, frequency: 16000 },
    { word: "acquiesce", phonetic: "/ˌækwiˈes/", partOfSpeech: "v.", definition: "默许；勉强同意", example: "He acquiesced to their demands.", difficulty: 5, frequency: 17000 },
    { word: "admonish", phonetic: "/ədˈmɒnɪʃ/", partOfSpeech: "v.", definition: "告诫；警告", example: "The teacher admonished the students.", difficulty: 5, frequency: 16500 },
    { word: "alacrity", phonetic: "/əˈlækrəti/", partOfSpeech: "n.", definition: "欣然；敏捷", example: "She accepted with alacrity.", difficulty: 5, frequency: 19000 },
    { word: "amalgamate", phonetic: "/əˈmælɡəmeɪt/", partOfSpeech: "v.", definition: "合并；混合", example: "The two companies amalgamated.", difficulty: 5, frequency: 17500 },
    { word: "ameliorate", phonetic: "/əˈmiːliəreɪt/", partOfSpeech: "v.", definition: "改善；改良", example: "Steps were taken to ameliorate conditions.", difficulty: 5, frequency: 18500 },
    { word: "anachronism", phonetic: "/əˈnækrənɪzəm/", partOfSpeech: "n.", definition: "时代错误", example: "The film is full of anachronisms.", difficulty: 5, frequency: 20000 },
    { word: "antithesis", phonetic: "/ænˈtɪθəsɪs/", partOfSpeech: "n.", definition: "对立面", example: "Love is the antithesis of hate.", difficulty: 5, frequency: 15500 },
  ]},
  // ═══ 留学 ═══
  ielts: { name: "雅思核心 (IELTS)", desc: "学术+培训类高频词，6.5+目标", icon: "🌍", stage: "ielts", words: [
    { word: "analyze", phonetic: "/ˈænəlaɪz/", partOfSpeech: "v.", definition: "分析", example: "We need to analyze the data.", difficulty: 2, frequency: 1500 },
    { word: "approach", phonetic: "/əˈprəʊtʃ/", partOfSpeech: "n.", definition: "方法；途径", example: "We need a new approach to this problem.", difficulty: 2, frequency: 1200 },
    { word: "assess", phonetic: "/əˈses/", partOfSpeech: "v.", definition: "评估；评定", example: "The teacher will assess your progress.", difficulty: 2, frequency: 1800 },
    { word: "assume", phonetic: "/əˈsjuːm/", partOfSpeech: "v.", definition: "假设；认为", example: "Don't assume everyone agrees.", difficulty: 2, frequency: 2000 },
    { word: "benefit", phonetic: "/ˈbenɪfɪt/", partOfSpeech: "n.", definition: "利益；好处", example: "Exercise has many health benefits.", difficulty: 1, frequency: 1100 },
    { word: "circumstance", phonetic: "/ˈsɜːkəmstəns/", partOfSpeech: "n.", definition: "情况；环境", example: "Under no circumstances open that door.", difficulty: 3, frequency: 3000 },
    { word: "concept", phonetic: "/ˈkɒnsept/", partOfSpeech: "n.", definition: "概念；观念", example: "The concept of time varies.", difficulty: 2, frequency: 2200 },
    { word: "consequence", phonetic: "/ˈkɒnsɪkwəns/", partOfSpeech: "n.", definition: "结果；后果", example: "Climate change has consequences.", difficulty: 2, frequency: 2500 },
    { word: "considerable", phonetic: "/kənˈsɪdərəbl/", partOfSpeech: "adj.", definition: "相当大的", example: "There has been considerable improvement.", difficulty: 3, frequency: 3500 },
    { word: "contribute", phonetic: "/kənˈtrɪbjuːt/", partOfSpeech: "v.", definition: "贡献；促成", example: "Everyone should contribute.", difficulty: 2, frequency: 2000 },
    { word: "debate", phonetic: "/dɪˈbeɪt/", partOfSpeech: "n.", definition: "辩论；争论", example: "There is ongoing debate.", difficulty: 2, frequency: 2400 },
    { word: "demonstrate", phonetic: "/ˈdemənstreɪt/", partOfSpeech: "v.", definition: "展示；证明", example: "The experiment demonstrates the theory.", difficulty: 2, frequency: 2200 },
    { word: "distinction", phonetic: "/dɪˈstɪŋkʃn/", partOfSpeech: "n.", definition: "区别；差别", example: "There's a clear distinction.", difficulty: 3, frequency: 4000 },
    { word: "economic", phonetic: "/ˌiːkəˈnɒmɪk/", partOfSpeech: "adj.", definition: "经济的", example: "The country faces economic challenges.", difficulty: 2, frequency: 1400 },
    { word: "eliminate", phonetic: "/ɪˈlɪmɪneɪt/", partOfSpeech: "v.", definition: "消除；淘汰", example: "We aim to eliminate all errors.", difficulty: 3, frequency: 3800 },
    { word: "emerge", phonetic: "/ɪˈmɜːdʒ/", partOfSpeech: "v.", definition: "出现；浮现", example: "New evidence has emerged.", difficulty: 2, frequency: 2800 },
    { word: "emphasis", phonetic: "/ˈemfəsɪs/", partOfSpeech: "n.", definition: "强调；重点", example: "The course places emphasis on practice.", difficulty: 2, frequency: 2600 },
    { word: "establish", phonetic: "/ɪˈstæblɪʃ/", partOfSpeech: "v.", definition: "建立；确立", example: "The company was established in 1995.", difficulty: 2, frequency: 1900 },
    { word: "evaluate", phonetic: "/ɪˈvæljueɪt/", partOfSpeech: "v.", definition: "评估；评价", example: "We need to evaluate the options.", difficulty: 2, frequency: 2100 },
    { word: "evidence", phonetic: "/ˈevɪdəns/", partOfSpeech: "n.", definition: "证据；迹象", example: "There is no evidence to support this.", difficulty: 2, frequency: 1300 },
  ]},
  toefl: { name: "托福核心 (TOEFL)", desc: "学术英语高频词，100+目标", icon: "🌍", stage: "toefl", words: [
    { word: "accumulate", phonetic: "/əˈkjuːmjəleɪt/", partOfSpeech: "v.", definition: "积累", example: "Wealth accumulates over time.", difficulty: 3, frequency: 4800 },
    { word: "ambiguous", phonetic: "/æmˈbɪɡjuəs/", partOfSpeech: "adj.", definition: "模糊的", example: "The instructions were ambiguous.", difficulty: 3, frequency: 5500 },
    { word: "arbitrary", phonetic: "/ˈɑːbɪtrəri/", partOfSpeech: "adj.", definition: "任意的", example: "The decision seemed arbitrary.", difficulty: 4, frequency: 7500 },
    { word: "comprehensive", phonetic: "/ˌkɒmprɪˈhensɪv/", partOfSpeech: "adj.", definition: "全面的", example: "A comprehensive review is needed.", difficulty: 3, frequency: 4200 },
    { word: "constitute", phonetic: "/ˈkɒnstɪtjuːt/", partOfSpeech: "v.", definition: "构成；组成", example: "Women constitute 60% of the workforce.", difficulty: 3, frequency: 5000 },
    { word: "controversy", phonetic: "/ˈkɒntrəvɜːsi/", partOfSpeech: "n.", definition: "争议", example: "The decision caused controversy.", difficulty: 3, frequency: 4500 },
    { word: "criteria", phonetic: "/kraɪˈtɪəriə/", partOfSpeech: "n.", definition: "标准；准则", example: "What criteria are you using?", difficulty: 3, frequency: 5200 },
    { word: "diminish", phonetic: "/dɪˈmɪnɪʃ/", partOfSpeech: "v.", definition: "减少；缩小", example: "The pain gradually diminished.", difficulty: 4, frequency: 6800 },
    { word: "diverse", phonetic: "/daɪˈvɜːs/", partOfSpeech: "adj.", definition: "多样的", example: "A diverse range of opinions.", difficulty: 3, frequency: 4000 },
    { word: "dominant", phonetic: "/ˈdɒmɪnənt/", partOfSpeech: "adj.", definition: "主导的", example: "The dominant theory in the field.", difficulty: 3, frequency: 4600 },
    { word: "elaborate", phonetic: "/ɪˈlæbərət/", partOfSpeech: "v.", definition: "详细阐述", example: "Can you elaborate on that?", difficulty: 4, frequency: 6200 },
    { word: "enhance", phonetic: "/ɪnˈhɑːns/", partOfSpeech: "v.", definition: "增强；提高", example: "This will enhance your experience.", difficulty: 3, frequency: 3800 },
    { word: "explicit", phonetic: "/ɪkˈsplɪsɪt/", partOfSpeech: "adj.", definition: "明确的", example: "The instructions were explicit.", difficulty: 4, frequency: 7000 },
    { word: "fluctuate", phonetic: "/ˈflʌktʃueɪt/", partOfSpeech: "v.", definition: "波动；变化", example: "Prices fluctuate daily.", difficulty: 4, frequency: 7200 },
    { word: "fundamental", phonetic: "/ˌfʌndəˈmentl/", partOfSpeech: "adj.", definition: "基本的", example: "This is a fundamental principle.", difficulty: 3, frequency: 3500 },
  ]},
  // ═══ 成人 ═══
  adult: { name: "日常交流英语", desc: "旅行、社交、生活高频词汇", icon: "💼", stage: "adult", words: [
    { word: "apologize", phonetic: "/əˈpɒlədʒaɪz/", partOfSpeech: "v.", definition: "道歉", example: "I apologize for the delay.", difficulty: 1, frequency: 2500 },
    { word: "appointment", phonetic: "/əˈpɔɪntmənt/", partOfSpeech: "n.", definition: "预约；约会", example: "I have a doctor's appointment.", difficulty: 1, frequency: 2200 },
    { word: "arrange", phonetic: "/əˈreɪndʒ/", partOfSpeech: "v.", definition: "安排", example: "Can you arrange a meeting?", difficulty: 2, frequency: 2600 },
    { word: "confirm", phonetic: "/kənˈfɜːm/", partOfSpeech: "v.", definition: "确认", example: "Please confirm your reservation.", difficulty: 2, frequency: 2800 },
    { word: "convenient", phonetic: "/kənˈviːniənt/", partOfSpeech: "adj.", definition: "方便的", example: "Is this time convenient for you?", difficulty: 2, frequency: 3200 },
    { word: "delicious", phonetic: "/dɪˈlɪʃəs/", partOfSpeech: "adj.", definition: "美味的", example: "This dish is delicious!", difficulty: 1, frequency: 3500 },
    { word: "destination", phonetic: "/ˌdestɪˈneɪʃn/", partOfSpeech: "n.", definition: "目的地", example: "What's your final destination?", difficulty: 1, frequency: 3000 },
    { word: "direction", phonetic: "/dɪˈrekʃn/", partOfSpeech: "n.", definition: "方向；指引", example: "Could you give me directions?", difficulty: 1, frequency: 2400 },
    { word: "emergency", phonetic: "/ɪˈmɜːdʒənsi/", partOfSpeech: "n.", definition: "紧急情况", example: "Call 911 in an emergency.", difficulty: 2, frequency: 4000 },
    { word: "introduce", phonetic: "/ˌɪntrəˈdjuːs/", partOfSpeech: "v.", definition: "介绍", example: "Let me introduce myself.", difficulty: 1, frequency: 1800 },
    { word: "luggage", phonetic: "/ˈlʌɡɪdʒ/", partOfSpeech: "n.", definition: "行李", example: "How many pieces of luggage?", difficulty: 1, frequency: 4500 },
    { word: "menu", phonetic: "/ˈmenjuː/", partOfSpeech: "n.", definition: "菜单", example: "Can I see the menu, please?", difficulty: 1, frequency: 3800 },
    { word: "passport", phonetic: "/ˈpɑːspɔːt/", partOfSpeech: "n.", definition: "护照", example: "Your passport is valid for 6 months.", difficulty: 1, frequency: 2800 },
    { word: "reservation", phonetic: "/ˌrezəˈveɪʃn/", partOfSpeech: "n.", definition: "预订", example: "I have a reservation under Smith.", difficulty: 2, frequency: 3200 },
    { word: "souvenir", phonetic: "/ˌsuːvəˈnɪər/", partOfSpeech: "n.", definition: "纪念品", example: "I bought a souvenir for you.", difficulty: 2, frequency: 5500 },
  ]},
  business: { name: "商务英语", desc: "会议/邮件/谈判/演示场景词汇", icon: "💼", stage: "business", words: [
    { word: "agenda", phonetic: "/əˈdʒendə/", partOfSpeech: "n.", definition: "议程", example: "Let's go through the agenda.", difficulty: 2, frequency: 3500 },
    { word: "budget", phonetic: "/ˈbʌdʒɪt/", partOfSpeech: "n.", definition: "预算", example: "We need to stay within budget.", difficulty: 1, frequency: 2000 },
    { word: "collaborate", phonetic: "/kəˈlæbəreɪt/", partOfSpeech: "v.", definition: "合作", example: "Our teams will collaborate.", difficulty: 2, frequency: 4000 },
    { word: "deadline", phonetic: "/ˈdedlaɪn/", partOfSpeech: "n.", definition: "截止日期", example: "The deadline is Friday.", difficulty: 1, frequency: 3000 },
    { word: "evaluate", phonetic: "/ɪˈvæljueɪt/", partOfSpeech: "v.", definition: "评估", example: "We need to evaluate the proposal.", difficulty: 2, frequency: 3200 },
    { word: "implement", phonetic: "/ˈɪmplɪment/", partOfSpeech: "v.", definition: "实施", example: "The system will be implemented next month.", difficulty: 2, frequency: 2800 },
    { word: "negotiate", phonetic: "/nɪˈɡəʊʃieɪt/", partOfSpeech: "v.", definition: "谈判", example: "We negotiated a better price.", difficulty: 3, frequency: 4500 },
    { word: "priority", phonetic: "/praɪˈɒrəti/", partOfSpeech: "n.", definition: "优先事项", example: "Safety is our top priority.", difficulty: 1, frequency: 2200 },
    { word: "proposal", phonetic: "/prəˈpəʊzl/", partOfSpeech: "n.", definition: "提案", example: "The client accepted our proposal.", difficulty: 2, frequency: 3600 },
    { word: "revenue", phonetic: "/ˈrevənjuː/", partOfSpeech: "n.", definition: "收入", example: "Revenue increased by 15%.", difficulty: 2, frequency: 2600 },
    { word: "stakeholder", phonetic: "/ˈsteɪkhəʊldər/", partOfSpeech: "n.", definition: "利益相关者", example: "All stakeholders were invited.", difficulty: 3, frequency: 5000 },
    { word: "strategy", phonetic: "/ˈstrætədʒi/", partOfSpeech: "n.", definition: "策略", example: "We need a new strategy.", difficulty: 2, frequency: 2400 },
    { word: "benchmark", phonetic: "/ˈbentʃmɑːk/", partOfSpeech: "n.", definition: "基准；标杆", example: "Set a benchmark for quality.", difficulty: 3, frequency: 6500 },
    { word: "feasibility", phonetic: "/ˌfiːzəˈbɪləti/", partOfSpeech: "n.", definition: "可行性", example: "We studied the feasibility.", difficulty: 3, frequency: 7000 },
    { word: "procurement", phonetic: "/prəˈkjʊəmənt/", partOfSpeech: "n.", definition: "采购", example: "The procurement process takes time.", difficulty: 4, frequency: 8000 },
  ]},
  travel: {
    name: "旅行英语", desc: "出行必备，酒店/机场/餐厅", icon: "✈️", stage: "adult", words: [
    { word: "accommodation", phonetic: "/əˌkɒməˈdeɪʃn/", partOfSpeech: "n.", definition: "住宿", example: "We booked accommodation nearby.", difficulty: 2, frequency: 4000 },
    { word: "boarding", phonetic: "/ˈbɔːdɪŋ/", partOfSpeech: "n.", definition: "登机", example: "Boarding begins in 30 minutes.", difficulty: 1, frequency: 5000 },
    { word: "currency", phonetic: "/ˈkʌrənsi/", partOfSpeech: "n.", definition: "货币", example: "What currency do they use?", difficulty: 2, frequency: 3500 },
    { word: "departure", phonetic: "/dɪˈpɑːtʃər/", partOfSpeech: "n.", definition: "出发", example: "The departure gate is B12.", difficulty: 2, frequency: 3800 },
    { word: "destination", phonetic: "/ˌdestɪˈneɪʃn/", partOfSpeech: "n.", definition: "目的地", example: "Paris is a popular destination.", difficulty: 1, frequency: 3000 },
    { word: "itinerary", phonetic: "/aɪˈtɪnərəri/", partOfSpeech: "n.", definition: "行程", example: "Let me check our itinerary.", difficulty: 3, frequency: 6000 },
    { word: "luggage", phonetic: "/ˈlʌɡɪdʒ/", partOfSpeech: "n.", definition: "行李", example: "How many pieces of luggage?", difficulty: 1, frequency: 4500 },
    { word: "passport", phonetic: "/ˈpɑːspɔːt/", partOfSpeech: "n.", definition: "护照", example: "Make sure your passport is valid.", difficulty: 1, frequency: 2800 },
    { word: "reservation", phonetic: "/ˌrezəˈveɪʃn/", partOfSpeech: "n.", definition: "预订", example: "I have a reservation.", difficulty: 2, frequency: 3200 },
    { word: "sightseeing", phonetic: "/ˈsaɪtsiːɪŋ/", partOfSpeech: "n.", definition: "观光", example: "We spent the day sightseeing.", difficulty: 2, frequency: 5500 },
    { word: "terminal", phonetic: "/ˈtɜːmɪnl/", partOfSpeech: "n.", definition: "航站楼", example: "International flights: Terminal 3.", difficulty: 2, frequency: 5000 },
    { word: "visa", phonetic: "/ˈviːzə/", partOfSpeech: "n.", definition: "签证", example: "You need to apply for a visa.", difficulty: 2, frequency: 4200 },
  ]},
};

export default function VocabImport() {
  const { addWords, addToast, vocabWords, enrichWords, addExpandedWords, user } = useStore();
  const userStage = (user?.learningStage || "cet4") as string;
  const [mode, setMode] = useState<"preset" | "text" | "csv" | "file">("preset");
  const [textInput, setTextInput] = useState("");
  const [csvInput, setCsvInput] = useState("");
  // Auto-select the stage-matching preset
  const [selectedPreset, setSelectedPreset] = useState<string>(userStage);
  const [imported, setImported] = useState(false);
  const [fileName, setFileName] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [fileWords, setFileWords] = useState<Array<{ word: string; phonetic: string; partOfSpeech: string; definition: string; example: string; difficulty: number; frequency: number }> | null>(null);
  const [enriching, setEnriching] = useState(false);
  const [enrichProgress, setEnrichProgress] = useState({ done: 0, total: 0 });
  const [enrichEnabled, setEnrichEnabled] = useState(true);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(STAGE_CONFIG[userStage as LearningStage]?.category || null);

  // Count how many words from a preset are already in the user's vocab
  const getImportStats = (presetKey: string) => {
    const preset = PRESET_LISTS[presetKey];
    if (!preset) return { total: 0, imported: 0 };
    const existing = new Set(vocabWords.map(w => w.word.toLowerCase()));
    const imported = preset.words.filter(w => existing.has(w.word.toLowerCase())).length;
    return { total: preset.words.length, imported };
  };

  // Group presets by category
  const presetsByCategory = Object.entries(PRESET_LISTS).reduce((acc, [key, list]) => {
    const cat = STAGE_CONFIG[list.stage as LearningStage]?.category || "成人";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push({ key, ...list });
    return acc;
  }, {} as Record<string, Array<{ key: string; name: string; desc: string; icon: string; stage: string; words: typeof PRESET_LISTS[string]["words"] }>>);

  // Auto-enrich words from the dictionary API after import
  // Also syncs related words (synonyms/antonyms) as new vocabulary entries
  const autoEnrich = async (wordList: string[]) => {
    if (!enrichEnabled || wordList.length === 0) return;
    setEnriching(true);
    setEnrichProgress({ done: 0, total: wordList.length });
    try {
      // Step 1: Fetch API data for source words
      const results = await fetchWordDataBatch(wordList, (done, total) => {
        setEnrichProgress({ done, total });
      });
      if (results.size === 0) {
        setEnriching(false);
        return;
      }

      // Step 2: Enrich the source words in store
      const data = Array.from(results.entries()).map(([word, enriched]) => ({
        word,
        phonetic: enriched.phonetic,
        synonyms: enriched.synonyms,
        antonyms: enriched.antonyms,
        rootAnalysis: enriched.allMeanings.map(m => `[${m.pos}] ${m.def}`).join("; "),
        example: enriched.examples[0] || undefined,
      }));
      enrichWords(data);

      // Step 3: Collect related words not yet in library
      // Use getState() for the LATEST store state (avoid stale closure)
      const currentWords = useStore.getState().vocabWords;
      const existingWords = new Set(currentWords.map(w => w.word.toLowerCase()));
      const relatedWords = new Set<string>();
      for (const [, enriched] of results) {
        for (const s of enriched.synonyms) {
          if (!existingWords.has(s.toLowerCase())) relatedWords.add(s);
        }
        for (const a of enriched.antonyms) {
          if (!existingWords.has(a.toLowerCase())) relatedWords.add(a);
        }
      }

      // Step 4: Fetch data for related words and add them to library
      if (relatedWords.size > 0) {
        const relatedArr = Array.from(relatedWords);
        addToast(`🔍 正在获取 ${relatedArr.length} 个拓展词数据...`, "info");
        const relatedResults = await fetchWordDataBatch(relatedArr);
        if (relatedResults.size > 0) {
          const entries = Array.from(relatedResults.entries()).map(([w, enriched]) => ({
            word: w,
            phonetic: enriched.phonetic,
            partOfSpeech: enriched.partOfSpeech,
            definition: enriched.definitions[0] || enriched.allMeanings[0]?.def || "",
            example: enriched.examples[0] || "",
            synonyms: enriched.synonyms,
            antonyms: enriched.antonyms,
          }));
          const added = addExpandedWords(entries);
          if (added > 0) {
            addToast(`📚 同步导入 ${added} 个拓展词（近/反义词）到词库`, "success");
          } else {
            addToast(`拓展词已全部在词库中`, "info");
          }
        } else {
          addToast(`拓展词 API 无返回数据（已跳过）`, "info");
        }
      }

      addToast(`✅ 已从词典 API 扩充 ${results.size} 个词的数据`, "success");
    } catch (err) {
      console.error("autoEnrich failed:", err);
      addToast("词典 API 部分请求失败，已导入的数据不受影响", "error");
    }
    setEnriching(false);
  };

  const handlePresetImport = async () => {
    if (!selectedPreset || !PRESET_LISTS[selectedPreset]) return;
    const preset = PRESET_LISTS[selectedPreset];
    const existing = new Set(vocabWords.map(w => w.word.toLowerCase()));
    const newWords = preset.words.filter(w => !existing.has(w.word.toLowerCase()));
    if (newWords.length === 0) {
      addToast("这些词已在词库中", "info");
      return;
    }
    addWords(newWords.map(w => ({ ...w, difficulty: w.difficulty || 2 })));
    addToast(`✓ 已导入 ${newWords.length} 个「${preset.name}」词汇`, "success");
    setImported(true);
    // Auto-enrich with dictionary API
    await autoEnrich(newWords.map(w => w.word));
  };

  const handleTextImport = async () => {
    const lines = textInput.trim().split("\n").filter(Boolean);
    const existing = new Set(vocabWords.map(w => w.word.toLowerCase()));
    const words = lines.map(line => {
      const parts = line.split(/[,\t|]/).map(s => s.trim());
      return {
        word: parts[0] || "",
        phonetic: parts[1] || "",
        partOfSpeech: parts[2] || "n.",
        definition: parts[3] || "",
        example: parts[4] || "",
        difficulty: parseInt(parts[5]) || 2,
        frequency: parseInt(parts[6]) || 5000,
      };
    }).filter(w => w.word && !existing.has(w.word.toLowerCase()));

    if (words.length === 0) {
      addToast("未解析到有效单词，格式: word,phonetic,pos,definition,example", "error");
      return;
    }
    addWords(words);
    addToast(`✓ 已导入 ${words.length} 个词汇`, "success");
    setTextInput("");
    setImported(true);
    await autoEnrich(words.map(w => w.word));
  };

  const handleCsvImport = async () => {
    const lines = csvInput.trim().split("\n").filter(Boolean);
    if (lines.length < 2) { addToast("CSV 至少需要标题行+数据行", "error"); return; }
    const existing = new Set(vocabWords.map(w => w.word.toLowerCase()));
    const words = lines.slice(1).map(line => {
      const cols = line.split(",").map(s => s.trim().replace(/^"|"$/g, ""));
      return {
        word: cols[0] || "",
        phonetic: cols[1] || "",
        partOfSpeech: cols[2] || "n.",
        definition: cols[3] || "",
        example: cols[4] || "",
        difficulty: parseInt(cols[5]) || 2,
        frequency: parseInt(cols[6]) || 5000,
      };
    }).filter(w => w.word && !existing.has(w.word.toLowerCase()));

    if (words.length === 0) { addToast("未解析到新单词", "error"); return; }
    addWords(words);
    addToast(`✓ 已导入 ${words.length} 个词汇`, "success");
    setCsvInput("");
    setImported(true);
    await autoEnrich(words.map(w => w.word));
  };

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setTextInput(text);
      addToast("已从剪贴板粘贴", "info");
    } catch {
      addToast("无法访问剪贴板，请手动粘贴", "error");
    }
  };

  // Simple ZIP local file header parser for reading .docx (which is a ZIP of XML files)
  const extractDocxText = async (buffer: ArrayBuffer): Promise<string> => {
    const view = new DataView(buffer);
    let offset = 0;
    const parts: string[] = [];

    while (offset < buffer.byteLength - 30) {
      const sig = view.getUint32(offset, true);
      if (sig !== 0x04034b50) break; // ZIP local file header signature

      const nameLen = view.getUint16(offset + 26, true);
      const extraLen = view.getUint16(offset + 28, true);
      const compSize = view.getUint32(offset + 18, true);
      const compMethod = view.getUint16(offset + 8, true);

      const nameBytes = new Uint8Array(buffer, offset + 30, nameLen);
      const name = new TextDecoder().decode(nameBytes);

      const dataStart = offset + 30 + nameLen + extraLen;
      const dataBytes = new Uint8Array(buffer, dataStart, compSize);

      if (name === "word/document.xml") {
        // Decompress if needed (method 8 = deflate)
        let xml: string;
        if (compMethod === 8) {
          try {
            const ds = new DecompressionStream("deflate-raw");
            const writer = ds.writable.getWriter();
            writer.write(dataBytes);
            writer.close();
            const result = await new Response(ds.readable).arrayBuffer();
            xml = new TextDecoder().decode(result);
          } catch {
            xml = new TextDecoder().decode(dataBytes);
          }
        } else {
          xml = new TextDecoder().decode(dataBytes);
        }
        // Extract text from <w:t> tags
        const texts = xml.match(/<w:t[^>]*>([^<]+)<\/w:t>/g);
        if (texts) {
          for (const t of texts) {
            const m = t.match(/<w:t[^>]*>([^<]+)<\/w:t>/);
            if (m) parts.push(m[1]);
          }
        }
        // Also try <w:p> paragraph breaks
        const paragraphs = xml.match(/<w:p[ >]/g);
        if (paragraphs && parts.length > 0) {
          // Insert newlines between paragraphs
          let result = "";
          let pi = 0;
          for (let i = 0; i < parts.length; i++) {
            result += parts[i];
            if (i < parts.length - 1) result += " ";
          }
          return result;
        }
        return parts.join(" ");
      }
      offset = dataStart + compSize;
    }
    return parts.length > 0 ? parts.join(" ") : "";
  };

  const parseLines = (text: string) => {
    const existing = new Set(vocabWords.map(w => w.word.toLowerCase()));
    return text
      .split(/[\n\r]+/)
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .map(line => {
        // Try multiple separators: comma, tab, pipe, multiple spaces
        const parts = line.split(/[,\t|]{1}| {2,}/).map(s => s.trim().replace(/^["']|["']$/g, ""));
        return {
          word: parts[0] || "",
          phonetic: parts[1] || "",
          partOfSpeech: parts[2] || "n.",
          definition: parts[3] || "",
          example: parts[4] || "",
          difficulty: parseInt(parts[5]) || 2,
          frequency: parseInt(parts[6]) || 5000,
        };
      })
      .filter(w => w.word.length >= 2 && !existing.has(w.word.toLowerCase()));
  };

  const handleFileUpload = async (file: File) => {
    setFileName(file.name);
    try {
      let text = "";
      if (file.name.endsWith(".txt")) {
        text = await file.text();
      } else if (file.name.endsWith(".docx")) {
        const buffer = await file.arrayBuffer();
        text = await extractDocxText(buffer);
        if (!text.trim()) {
          addToast("无法从 .docx 提取文本，请尝试转换为 .txt 后导入", "error");
          return;
        }
      } else {
        addToast("不支持的文件格式，请使用 .txt 或 .docx", "error");
        return;
      }

      const words = parseLines(text);
      if (words.length === 0) {
        addToast("文件中未解析到有效单词。期望格式：word, 音标, 词性, 释义, 例句（每行一个词）", "error");
        return;
      }
      setFileWords(words);
      addToast(`✓ 已解析 ${words.length} 个词汇`, "success");
    } catch {
      addToast("文件读取失败", "error");
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  const importFile = async () => {
    if (!fileWords || fileWords.length === 0) return;
    addWords(fileWords);
    addToast(`✓ 已导入 ${fileWords.length} 个词汇`, "success");
    const wordNames = fileWords.map(w => w.word);
    setFileName("");
    setFileWords(null);
    setImported(true);
    await autoEnrich(wordNames);
  };

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden animate-fade-in">
      <div className="px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-hover)]/50">
        <div className="flex items-center gap-2">
          <Upload size={18} className="text-[var(--primary)]" />
          <h3 className="font-bold">📥 导入词汇</h3>
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* Tabs */}
        <div className="flex gap-1 bg-[var(--surface-hover)] rounded-lg p-0.5">
          {[
            { id: "preset" as const, label: "预设词库", icon: <Database size={13} /> },
            { id: "text" as const, label: "文本粘贴", icon: <FileText size={13} /> },
            { id: "csv" as const, label: "CSV", icon: <Upload size={13} /> },
            { id: "file" as const, label: "上传文件", icon: <File size={13} /> },
          ].map(t => (
            <button key={t.id} onClick={() => setMode(t.id)}
              className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded text-xs font-medium transition-colors ${mode === t.id ? "bg-[var(--primary)] text-white" : "text-[var(--muted)] hover:text-[var(--foreground)]"}`}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Enrichment toggle + progress */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--accent-blue)]/5 border border-[var(--accent-blue)]/15">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-[var(--accent-blue)]" />
            <span className="text-xs text-[var(--muted)]">导入后自动从词典 API 获取近义词/反义词</span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" checked={enrichEnabled} onChange={e => setEnrichEnabled(e.target.checked)} className="sr-only peer" />
            <div className="w-9 h-5 bg-[var(--border)] peer-focus:ring-1 peer-focus:ring-[var(--primary)]/30 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--accent-blue)]" />
          </label>
        </div>

        {/* Enrichment progress */}
        {enriching && (
          <div className="p-3 rounded-xl bg-[var(--primary)]/5 border border-[var(--primary)]/20 animate-fade-in">
            <div className="flex items-center gap-2 mb-2">
              <Loader2 size={14} className="animate-spin text-[var(--primary)]" />
              <span className="text-xs text-[var(--muted)]">
                正在从词典 API 扩充词汇数据... ({enrichProgress.done}/{enrichProgress.total})
              </span>
            </div>
            <div className="h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${enrichProgress.total > 0 ? (enrichProgress.done / enrichProgress.total) * 100 : 0}%`,
                  background: "linear-gradient(90deg, var(--accent-blue), var(--primary))",
                }}
              />
            </div>
          </div>
        )}

        {mode === "preset" && (
          <div className="space-y-4">
            <p className="text-[10px] text-[var(--muted)] flex items-center gap-2">
              🎯 根据你的学习阶段推荐词库 · 勾选后一键导入 · 自动调用词典 API 扩充
            </p>

            {/* Category-grouped preset browser */}
            {Object.entries(presetsByCategory).map(([category, lists]) => {
              const isExpanded = expandedCategory === category || expandedCategory === null || category === STAGE_CONFIG[userStage as LearningStage]?.category;
              return (
                <div key={category} className="border border-[var(--border)] rounded-xl overflow-hidden">
                  <button
                    onClick={() => setExpandedCategory(isExpanded ? "" : category)}
                    className="w-full flex items-center gap-2 px-4 py-2.5 bg-[var(--surface-hover)]/50 hover:bg-[var(--surface-hover)] transition-colors text-left"
                  >
                    {isExpanded ? <ChevronDown size={14} className="text-[var(--muted)]" /> : <ChevronRight size={14} className="text-[var(--muted)]" />}
                    <span className="text-xs font-semibold text-[var(--muted)]">{category}</span>
                    <span className="text-[10px] text-[var(--muted)] ml-auto">{lists.length} 个词库</span>
                  </button>

                  {isExpanded && (
                    <div className="divide-y divide-[var(--border)]">
                      {lists.map(({ key, name, desc, icon, words }) => {
                        const isStageMatch = key === userStage || key === STAGE_CONFIG[userStage as LearningStage]?.wordLists?.[0];
                        const stats = getImportStats(key);
                        const fullyDone = stats.imported >= stats.total && stats.total > 0;
                        const partiallyDone = stats.imported > 0 && stats.imported < stats.total;
                        return (
                          <button
                            key={key}
                            onClick={() => setSelectedPreset(key)}
                            className={`w-full p-3 text-left transition-all flex items-center gap-3 ${
                              selectedPreset === key
                                ? "bg-[var(--primary)]/5 border-l-2 border-l-[var(--primary)]"
                                : "hover:bg-[var(--surface-hover)] border-l-2 border-l-transparent"
                            }`}
                          >
                            <span className="text-lg flex-shrink-0">{icon}</span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold truncate">{name}</span>
                                {isStageMatch && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[var(--accent-green)]/10 text-[var(--accent-green)] font-medium flex-shrink-0">
                                    {STAGE_CONFIG[userStage as LearningStage]?.icon} 推荐
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] text-[var(--muted)]">{desc}</span>
                                <span className="text-[10px] text-[var(--muted)]">·</span>
                                <span className="text-[10px] text-[var(--muted)]">{words.length} 词</span>
                                {stats.imported > 0 && (
                                  <>
                                    <span className="text-[10px] text-[var(--muted)]">·</span>
                                    <span className={`text-[10px] ${fullyDone ? "text-[var(--accent-green)]" : "text-[var(--primary)]"}`}>
                                      已导入 {stats.imported}/{stats.total}
                                    </span>
                                  </>
                                )}
                              </div>
                              {/* Mini progress bar */}
                              {stats.imported > 0 && (
                                <div className="h-1 bg-[var(--border)] rounded-full mt-1.5 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all ${fullyDone ? "bg-[var(--accent-green)]" : "bg-[var(--primary)]"}`}
                                    style={{ width: `${(stats.imported / stats.total) * 100}%` }}
                                  />
                                </div>
                              )}
                            </div>
                            <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                              selectedPreset === key
                                ? "border-[var(--primary)] bg-[var(--primary)]"
                                : "border-[var(--border)]"
                            }`}>
                              {selectedPreset === key && <Check size={11} className="text-white" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Import button */}
            <button onClick={handlePresetImport} disabled={!selectedPreset}
              className="w-full py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40 flex items-center justify-center gap-2 sticky bottom-0"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
              {imported ? <><Check size={15} /> 已导入</> : `导入「${selectedPreset ? PRESET_LISTS[selectedPreset]?.name : "请选择词库"}」`}
            </button>
          </div>
        )}

        {mode === "text" && (
          <div className="space-y-3">
            <p className="text-xs text-[var(--muted)]">每行一个词，格式：<code className="text-[var(--primary)]">word, 音标, 词性, 释义, 例句</code></p>
            <textarea value={textInput} onChange={e => setTextInput(e.target.value)}
              placeholder={`ubiquitous, /juːˈbɪkwɪtəs/, adj., 无处不在的, Smartphones have become ubiquitous.`}
              className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl p-4 text-xs font-mono resize-y outline-none focus:border-[var(--primary)]" rows={8} />
            <div className="flex gap-2">
              <button onClick={pasteFromClipboard} className="px-4 py-2 rounded-lg border border-[var(--border)] text-xs hover:bg-[var(--surface-hover)]"
              >📋 从剪贴板粘贴</button>
              <button onClick={handleTextImport} disabled={!textInput.trim()}
                className="flex-1 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
                style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>导入</button>
            </div>
          </div>
        )}

        {mode === "csv" && (
          <div className="space-y-3">
            <p className="text-xs text-[var(--muted)]">CSV 格式：word,phonetic,pos,definition,example<br />第一行为标题行（自动跳过）</p>
            <textarea value={csvInput} onChange={e => setCsvInput(e.target.value)}
              placeholder={`word,phonetic,pos,definition,example\nubiquitous,/juːˈbɪkwɪtəs/,adj.,无处不在的,"Smartphones have become ubiquitous."`}
              className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl p-4 text-xs font-mono resize-y outline-none focus:border-[var(--primary)]" rows={8} />
            <button onClick={handleCsvImport} disabled={!csvInput.trim()}
              className="w-full py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
              style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>导入 CSV</button>
          </div>
        )}

        {mode === "file" && (
          <div className="space-y-3">
            <p className="text-xs text-[var(--muted)]">支持 .txt / .docx 文件。拖拽文件到下方区域或点击上传。<br />期望格式：每行 <code className="text-[var(--primary)]">word, 音标, 词性, 释义, 例句</code></p>
            <div
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
                dragOver ? "border-[var(--primary)] bg-[var(--primary)]/5" : "border-[var(--border)] hover:border-[var(--primary)]/40"
              }`}
              onClick={() => {
                const input = document.createElement("input");
                input.type = "file";
                input.accept = ".txt,.docx";
                input.onchange = (e) => {
                  const file = (e.target as HTMLInputElement).files?.[0];
                  if (file) handleFileUpload(file);
                };
                input.click();
              }}
            >
              <Upload size={32} className="mx-auto mb-2 text-[var(--muted)]" />
              <p className="text-sm font-medium text-[var(--muted)]">
                {fileName ? `📄 ${fileName}` : "拖拽 .txt 或 .docx 文件到此处"}
              </p>
              <p className="text-xs text-[var(--muted)] mt-1">或点击选择文件</p>
            </div>

            {fileWords && fileWords.length > 0 && (
              <>
                <div className="flex items-center gap-2 text-xs">
                  <Check size={14} className="text-[var(--accent-green)]" />
                  <span>已解析 {fileWords.length} 个词汇</span>
                </div>
                <div className="max-h-32 overflow-y-auto bg-[var(--background)] rounded-lg p-3 text-xs font-mono space-y-0.5">
                  {fileWords.slice(0, 8).map((w, i) => (
                    <div key={i} className="flex gap-2">
                      <span className="text-[var(--primary)] font-semibold w-24 truncate">{w.word}</span>
                      <span className="text-[var(--muted)]">{w.definition}</span>
                    </div>
                  ))}
                  {fileWords.length > 8 && <p className="text-[var(--muted)]">... 还有 {fileWords.length - 8} 个</p>}
                </div>
                <button onClick={importFile}
                  className="w-full py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90"
                  style={{ background: "linear-gradient(135deg, #5399A0, #3d7a80)" }}>
                  <Check size={13} className="inline mr-1" />确认导入 {fileWords.length} 个词汇
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
