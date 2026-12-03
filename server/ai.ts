import { GoogleGenAI, Type } from '@google/genai';
import type {
  AgentActionLink,
  CareerPathRecommendation,
  ProjectIdea,
  RoadmapStage,
  StudentWorkspace,
} from '../src/types/career';
import { OPPORTUNITY_CATALOG, COURSE_CATALOG } from '../src/data/careerCatalog';

const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || i === retries) {
        break;
      }
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw lastError;
}

function buildStudentContextSummary(ws: StudentWorkspace): string {
  const skillsStr =
    ws.skills.map((s) => `${s.name} (${s.level}%)`).join(', ') || 'None specified yet';
  const projectsStr =
    ws.projects.map((p) => `${p.title} [${p.status}]`).join(', ') || 'No portfolio projects yet';
  const completedCourses = COURSE_CATALOG.filter((c) => ws.completedCourseIds.includes(c.id))
    .map((c) => c.title)
    .join(', ');
  const savedOpps = OPPORTUNITY_CATALOG.filter((o) => ws.savedOpportunityIds.includes(o.id))
    .map((o) => `${o.title} (deadline ${o.deadline})`)
    .join(', ');
  const apps = ws.applications
    .map((a) => `${a.title} at ${a.company} (${a.status})`)
    .join(', ');

  return [
    `Student: ${ws.user.name}`,
    `Education: ${ws.education.degree} ${ws.education.major ? `in ${ws.education.major}` : ''} at ${ws.education.university || 'University'} (Class of ${ws.education.graduationYear})`,
    `Career Goal: ${ws.careerGoal}`,
    `Skill Level: ${ws.skillLevel}`,
    `Interests: ${ws.interests.join(', ') || 'Not specified'}`,
    `Current Skills: ${skillsStr}`,
    `Missing / Low Skills (<60%): ${ws.readiness.missingSkills.join(', ') || 'None'}`,
    `Career Readiness Score: ${ws.readiness.overall}% (Skills ${ws.readiness.skillsScore}%, Roadmap ${ws.readiness.roadmapScore}%, Projects ${ws.readiness.projectsScore}%, Learning ${ws.readiness.learningScore}%)`,
    `Completed Courses: ${completedCourses || 'None yet'}`,
    `Portfolio Projects: ${projectsStr}`,
    `Saved Opportunities: ${savedOpps || 'None'}`,
    `Job Applications: ${apps || 'None'}`,
    `Next Roadmap Action: ${ws.roadmap.nextRecommendedAction}`,
  ].join('\n');
}

export async function generateCareerDiscovery(
  ws: StudentWorkspace,
  answers: Record<string, string>
): Promise<{ summary: string; recommendedPaths: CareerPathRecommendation[] }> {
  const ai = getAiClient();
  const prompt = [
    'Analyze this college student profile and career assessment quiz responses.',
    'Recommend the top 3 concrete career paths tailored to their strengths, interests, and skills.',
    'Student Context:',
    buildStudentContextSummary(ws),
    'Assessment Answers:',
    JSON.stringify(answers, null, 2),
  ].join('\n\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are CareerOS Discovery Advisor. Provide practical, realistic career recommendations for college students and fresh graduates.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: '2-3 sentence synthesis of the student profile and career inclinations.',
            },
            recommendedPaths: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  matchPercent: { type: Type.INTEGER },
                  summary: { type: Type.STRING },
                  requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                  futureOutlook: { type: Type.STRING },
                  firstStep: { type: Type.STRING },
                },
                required: [
                  'title',
                  'matchPercent',
                  'summary',
                  'requiredSkills',
                  'futureOutlook',
                  'firstStep',
                ],
              },
            },
          },
          required: ['summary', 'recommendedPaths'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    summary: string;
    recommendedPaths: CareerPathRecommendation[];
  };
  return {
    summary: parsed.summary || 'Career alignment profile generated.',
    recommendedPaths: (parsed.recommendedPaths || []).slice(0, 3),
  };
}

export async function generateCustomRoadmap(
  ws: StudentWorkspace,
  focusNotes?: string
): Promise<{ stages: RoadmapStage[]; nextRecommendedAction: string }> {
  const ai = getAiClient();
  const prompt = [
    `Generate a personalized 3-stage career roadmap (Beginner, Intermediate, Advanced) for the career goal: "${ws.careerGoal}".`,
    'Include 2-3 actionable milestones per stage, mixing Weekly and Monthly cadences, tailored around what the student already knows vs what is missing.',
    focusNotes ? `Additional student preferences: ${focusNotes}` : '',
    'Student Context:',
    buildStudentContextSummary(ws),
  ]
    .filter(Boolean)
    .join('\n\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are CareerOS Roadmap Architect. Return concrete, measurable milestones that students can complete week by week and month by month.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            nextRecommendedAction: { type: Type.STRING },
            stages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stage: { type: Type.STRING, enum: ['Beginner', 'Intermediate', 'Advanced'] },
                  focus: { type: Type.STRING },
                  milestones: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                        cadence: { type: Type.STRING, enum: ['Weekly', 'Monthly'] },
                        timeframe: { type: Type.STRING },
                        skills: { type: Type.ARRAY, items: { type: Type.STRING } },
                      },
                      required: ['id', 'title', 'description', 'cadence', 'timeframe', 'skills'],
                    },
                  },
                },
                required: ['stage', 'focus', 'milestones'],
              },
            },
          },
          required: ['nextRecommendedAction', 'stages'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    nextRecommendedAction?: string;
    stages?: Array<{
      stage: 'Beginner' | 'Intermediate' | 'Advanced';
      focus: string;
      milestones: Array<{
        id: string;
        title: string;
        description: string;
        cadence: 'Weekly' | 'Monthly';
        timeframe: string;
        skills: string[];
      }>;
    }>;
  };

  const stages: RoadmapStage[] = (parsed.stages || []).map((st, sIdx) => ({
    stage: st.stage,
    focus: st.focus,
    milestones: (st.milestones || []).map((m, mIdx) => ({
      id: m.id || `ai-${sIdx}-${mIdx}-${Date.now()}`,
      title: m.title,
      description: m.description,
      cadence: m.cadence === 'Monthly' ? 'Monthly' : 'Weekly',
      timeframe: m.timeframe,
      skills: m.skills || [],
      completed: false,
    })),
  }));

  return {
    stages,
    nextRecommendedAction:
      parsed.nextRecommendedAction || 'Begin with the first milestone in your Beginner stage.',
  };
}

export async function solveLearningDoubt(
  ws: StudentWorkspace,
  topic: string,
  question: string
): Promise<string> {
  const ai = getAiClient();
  const prompt = [
    `Topic / Skill: ${topic}`,
    `Student Question: ${question}`,
    'Student Context:',
    buildStudentContextSummary(ws),
  ].join('\n\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are CareerOS Doubt-Solving Tutor. Explain concepts clearly with step-by-step intuition, a concise practical example, and one quick practice check. Keep responses focused and under 350 words.',
      },
    })
  );

  return (response.text ?? '').trim();
}

export async function generateProjectCopy(
  ws: StudentWorkspace,
  title: string,
  description: string,
  techStack: string[]
): Promise<{ resumeBullets: string[]; linkedinSummary: string }> {
  const ai = getAiClient();
  const prompt = [
    `Project Title: ${title}`,
    `Description: ${description}`,
    `Tech Stack: ${techStack.join(', ')}`,
    `Target Career Goal: ${ws.careerGoal}`,
    'Generate 3 strong action-verb resume bullet points and a crisp 2-sentence LinkedIn project summary.',
  ].join('\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            resumeBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
            linkedinSummary: { type: Type.STRING },
          },
          required: ['resumeBullets', 'linkedinSummary'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    resumeBullets?: string[];
    linkedinSummary?: string;
  };
  return {
    resumeBullets: parsed.resumeBullets || [],
    linkedinSummary: parsed.linkedinSummary || '',
  };
}

export async function generateProjectIdeas(ws: StudentWorkspace): Promise<ProjectIdea[]> {
  const ai = getAiClient();
  const prompt = [
    'Suggest 3 tailored portfolio project ideas that directly close the student missing skills and impress hiring managers.',
    buildStudentContextSummary(ws),
  ].join('\n\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              difficulty: { type: Type.STRING, enum: ['Beginner', 'Intermediate', 'Advanced'] },
              techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
              estimatedTime: { type: Type.STRING },
            },
            required: ['id', 'title', 'description', 'difficulty', 'techStack', 'estimatedTime'],
          },
        },
      },
    })
  );

  const items = JSON.parse((response.text ?? '[]').trim()) as Array<Omit<ProjectIdea, 'relevantGoals'>>;
  return items.slice(0, 3).map((item, idx) => ({
    ...item,
    id: item.id || `ai-idea-${Date.now()}-${idx}`,
    relevantGoals: [ws.careerGoal],
  }));
}

export async function generateIdentityAssets(ws: StudentWorkspace): Promise<{
  headline: string;
  bio: string;
  resumeSummary: string;
  linkedinSuggestions: string[];
}> {
  const ai = getAiClient();
  const prompt = [
    'Generate polished personal branding copy for this student based on their verified profile, projects, and career goal.',
    buildStudentContextSummary(ws),
  ].join('\n\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING, description: 'Concise LinkedIn headline under 110 characters.' },
            bio: { type: Type.STRING, description: 'First-person professional bio (3-4 sentences).' },
            resumeSummary: { type: Type.STRING, description: 'ATS-friendly 2-3 sentence resume summary.' },
            linkedinSuggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 specific, actionable LinkedIn profile improvements.',
            },
          },
          required: ['headline', 'bio', 'resumeSummary', 'linkedinSuggestions'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    headline?: string;
    bio?: string;
    resumeSummary?: string;
    linkedinSuggestions?: string[];
  };

  return {
    headline: parsed.headline || ws.identity.headline,
    bio: parsed.bio || ws.identity.bio,
    resumeSummary: parsed.resumeSummary || ws.identity.resumeSummary,
    linkedinSuggestions: parsed.linkedinSuggestions || [],
  };
}

export async function generateInterviewPrep(
  ws: StudentWorkspace,
  roleTitle: string,
  companyName: string,
  requiredSkills: string[]
): Promise<{
  technicalQuestions: { question: string; focusArea: string; hint: string }[];
  hrQuestions: { question: string; whatInterviewersLookFor: string }[];
  resumeFeedback: string[];
}> {
  const ai = getAiClient();
  const prompt = [
    `Target Role: ${roleTitle} at ${companyName}`,
    `Role Required Skills: ${requiredSkills.join(', ')}`,
    'Generate 3 tailored technical interview questions, 2 HR/behavioral questions, and 3 concrete resume feedback points comparing the student profile to this role.',
    'Student Context:',
    buildStudentContextSummary(ws),
  ].join('\n\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            technicalQuestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  focusArea: { type: Type.STRING },
                  hint: { type: Type.STRING },
                },
                required: ['question', 'focusArea', 'hint'],
              },
            },
            hrQuestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  whatInterviewersLookFor: { type: Type.STRING },
                },
                required: ['question', 'whatInterviewersLookFor'],
              },
            },
            resumeFeedback: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['technicalQuestions', 'hrQuestions', 'resumeFeedback'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    technicalQuestions?: { question: string; focusArea: string; hint: string }[];
    hrQuestions?: { question: string; whatInterviewersLookFor: string }[];
    resumeFeedback?: string[];
  };

  return {
    technicalQuestions: parsed.technicalQuestions || [],
    hrQuestions: parsed.hrQuestions || [],
    resumeFeedback: parsed.resumeFeedback || [],
  };
}

export async function evaluateInterviewAnswer(
  ws: StudentWorkspace,
  question: string,
  studentAnswer: string
): Promise<{ strengths: string; improvements: string; revisedSample: string }> {
  const ai = getAiClient();
  const prompt = [
    `Career Goal: ${ws.careerGoal}`,
    `Interview Question: ${question}`,
    `Student Practice Answer: ${studentAnswer}`,
    'Provide structured interview coaching: what worked well, what to tighten, and an improved sample structure.',
  ].join('\n\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strengths: { type: Type.STRING },
            improvements: { type: Type.STRING },
            revisedSample: { type: Type.STRING },
          },
          required: ['strengths', 'improvements', 'revisedSample'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    strengths?: string;
    improvements?: string;
    revisedSample?: string;
  };
  return {
    strengths: parsed.strengths || '',
    improvements: parsed.improvements || '',
    revisedSample: parsed.revisedSample || '',
  };
}

export async function askCareerAgent(
  ws: StudentWorkspace,
  userMessage: string
): Promise<{ reply: string; linkedActions: AgentActionLink[] }> {
  const ai = getAiClient();
  const recentHistory = ws.agentHistory
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Student' : 'CareerOS Agent'}: ${m.content}`)
    .join('\n');

  const prompt = [
    'Live Student Ecosystem State:',
    buildStudentContextSummary(ws),
    '',
    'Recent Conversation:',
    recentHistory || 'None',
    '',
    `New Student Message: ${userMessage}`,
  ].join('\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: `You are the CareerOS AI Career Agent, the central intelligence connecting Discovery, Roadmap, Learning Hub, Project Studio, Opportunities Hub, Professional Profile, and Job Preparation.
Always reference the student's actual career goal, current skills, missing skills, projects, and readiness metrics rather than generic advice.
Return JSON with:
- "reply": crisp, high-signal, encouraging guidance (max ~220 words, structured cleanly with short paragraphs or numbered steps).
- "linkedActions": 1 to 3 relevant CareerOS page deep links using ONLY valid targetPage values from: "dashboard", "discover", "roadmap", "learning", "projects", "opportunities", "profile", "jobs".`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            linkedActions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  targetPage: {
                    type: Type.STRING,
                    enum: [
                      'dashboard',
                      'discover',
                      'roadmap',
                      'learning',
                      'projects',
                      'opportunities',
                      'profile',
                      'jobs',
                    ],
                  },
                },
                required: ['label', 'targetPage'],
              },
            },
          },
          required: ['reply', 'linkedActions'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    reply?: string;
    linkedActions?: AgentActionLink[];
  };

  return {
    reply: parsed.reply || 'Here is your next recommended step in CareerOS.',
    linkedActions: (parsed.linkedActions || []).slice(0, 3),
  };
}
