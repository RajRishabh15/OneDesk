import { GoogleGenAI } from '@google/genai';

const MODEL_ID = 'gemini-4-hydrogen';

const ODEE_TOOLS = [
  {
    type: 'function',
    name: 'change_workspace_theme',
    description: 'Change the OneDesk app visual theme or Notebook paper mode.',
    parameters: {
      type: 'object',
      properties: {
        themeId: {
          type: 'string',
          description:
            'Exact theme ID: light (Daylight), dark (Midnight), sky-mint, sky-mint-dark, peach-bloom, peach-bloom-dark, cotton-candy, cotton-candy-dark, sunny-citrus, sunny-citrus-dark, matcha-frost, matcha-frost-dark, pearl-rose, pearl-rose-dark, aurora-ice, aurora-ice-dark, notebook-light.',
        },
      },
      required: ['themeId'],
    },
  },
  {
    type: 'function',
    name: 'toggle_dark_mode',
    description: 'Turn Dark Mode on or off for the currently applied OneDesk theme (for example converting Sky Mint to Sky Mint Dark and back, or Daylight to Midnight).',
    parameters: {
      type: 'object',
      properties: {
        enabled: {
          type: 'boolean',
          description: 'True to enable dark mode for the active theme, false to switch back to light mode.',
        },
      },
      required: ['enabled'],
    },
  },
  {
    type: 'function',
    name: 'change_odee_look',
    description: "Rename Odee buddy or switch Odee's glowing pastel orb palette.",
    parameters: {
      type: 'object',
      properties: {
        odeeName: {
          type: 'string',
          description: 'New short companion name (1 to 18 characters).',
        },
        odeeTheme: {
          type: 'string',
          description:
            'Odee orb palette ID: sky-mint, peach-bloom, cotton-candy, sunny-citrus, matcha-frost, pearl-rose, aurora-ice.',
        },
      },
    },
  },
  {
    type: 'function',
    name: 'add_task',
    description: 'Create a new task in the signed-in user workspace.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Concise task title.' },
        priority: {
          type: 'string',
          enum: ['High', 'Medium', 'Low'],
          description: 'Task priority level (defaults to Medium).',
        },
        dueDate: {
          type: 'string',
          description: 'Due date in YYYY-MM-DD format.',
        },
        category: {
          type: 'string',
          description: 'Short category like General, Work, Study, or Personal.',
        },
      },
      required: ['title'],
    },
  },
  {
    type: 'function',
    name: 'complete_task',
    description: 'Mark an existing pending task as completed by matching its title.',
    parameters: {
      type: 'object',
      properties: {
        titleQuery: {
          type: 'string',
          description: 'Part of the pending task title to match and mark done.',
        },
      },
      required: ['titleQuery'],
    },
  },
  {
    type: 'function',
    name: 'add_note',
    description: 'Create and save a note inside OneDesk Notes.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Note heading.' },
        description: {
          type: 'string',
          description: 'Note content body (lines starting with "- [ ] " render as interactive checkboxes).',
        },
        category: { type: 'string', description: 'Note category like Personal, Work, or Ideas.' },
      },
      required: ['title', 'description'],
    },
  },
  {
    type: 'function',
    name: 'schedule_event',
    description: 'Schedule an event onto the OneDesk Calendar.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Event title.' },
        date: { type: 'string', description: 'Event date in YYYY-MM-DD format.' },
        time: { type: 'string', description: '24-hour time like 09:30 or 16:00.' },
        category: {
          type: 'string',
          enum: ['work', 'meeting', 'personal', 'urgent'],
          description: 'Event category.',
        },
      },
      required: ['title', 'date'],
    },
  },
  {
    type: 'function',
    name: 'toggle_setting',
    description: 'Toggle an interactive OneDesk visual or audio preference.',
    parameters: {
      type: 'object',
      properties: {
        key: {
          type: 'string',
          enum: ['topBarQuotes', 'soundEffects', 'ghostFibers', 'bouncyAnimations', 'dueTaskBadges'],
          description: 'Setting key to update.',
        },
        value: { type: 'boolean', description: 'True to enable, false to disable.' },
      },
      required: ['key', 'value'],
    },
  },
  {
    type: 'function',
    name: 'navigate_page',
    description: 'Navigate the user to another page inside OneDesk.',
    parameters: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          enum: [
            '/',
            '/tasks',
            '/notes',
            '/calendar',
            '/fun-zone',
            '/fun-zone/bubble-pop',
            '/fun-zone/one-stroke',
            '/fun-zone/echo-grid',
            '/fun-zone/reaction-speed',
            '/settings',
            '/settings/appearance',
            '/settings/odee',
            '/login',
            '/signup',
            '/landing',
          ],
          description: 'Target route path inside OneDesk.',
        },
      },
      required: ['path'],
    },
  },
];

function buildOdeeTools(isMobile) {
  if (!isMobile) return ODEE_TOOLS;
  return ODEE_TOOLS.map((tool) => {
    if (tool.name !== 'toggle_setting') return tool;
    return {
      ...tool,
      parameters: {
        ...tool.parameters,
        properties: {
          ...tool.parameters.properties,
          key: {
            ...tool.parameters.properties.key,
            enum: ['soundEffects', 'ghostFibers', 'bouncyAnimations', 'dueTaskBadges'],
          },
        },
      },
    };
  });
}

function buildSystemInstruction(buddyName, context) {
  return [
    `You are ${buddyName}, the helpful, warm, concise floating AI companion inside OneDesk (a personal workspace app for Tasks, Notes, Calendar, Themes, and Fun Zone break games).`,
    `Talk like a friendly human assistant (never robotic or overly verbose). Answer general questions, give productivity advice, summarize the user's day from the workspace snapshot, and use the provided tools whenever the user wants an action inside OneDesk.`,
    `If the user is NOT signed in (isAuthenticated: false), still chat helpfully and allow theme/odee/public navigation (/login, /signup, /landing), and politely ask them to sign in before saving personal tasks, notes, or calendar events.`,
    `OneDesk has unified themes with a Dark Mode switch: Midnight, Daylight, Sky Mint, Peach Bloom, Cotton Candy, Sunny Citrus, Matcha Frost, Pearl Rose, Aurora Ice, and Notebook Light (Notebook Dark is coming soon). If the user asks to turn dark mode or light mode on/off, call toggle_dark_mode so their active color theme converts cleanly instead of resetting to Midnight. If they name a color theme while already in dark mode (and do not specify light), choose its -dark variant.`,
    ...(context.isMobile
      ? [
          `The user is on a phone/mobile screen (< 768px) where the desktop split top navbar and Top Bar Hourly Quotes option are not shown. Do NOT toggle topBarQuotes; if they ask to split the top navbar or toggle top bar quotes, kindly explain that it is a desktop-only feature and phones use the bottom navigation dock instead.`,
        ]
      : []),
    `Today's date is ${context.todayIso || 'unknown'}. Current app theme: ${context.theme || 'unknown'}.`,
    `Workspace snapshot: ${JSON.stringify(context)}`,
  ].join('\n');
}

function buildStepsWithHistory(message, history) {
  const cleanHistory = Array.isArray(history)
    ? history
        .filter((m) => m && typeof m.text === 'string' && m.text.trim())
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'User' : 'Odee'}: ${m.text.trim()}`)
        .join('\n')
    : '';

  const text = cleanHistory
    ? `Recent chat:\n${cleanHistory}\n\nLatest user message:\n${message}`
    : message;

  return [{ type: 'user_input', content: [{ type: 'text', text }] }];
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = globalThis.process?.env?.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({ fallback: true, error: 'GEMINI_API_KEY is not configured' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
  }

  const {
    message = '',
    buddyName = 'Odee',
    context = {},
    history = [],
    interactionId = null,
  } = body || {};

  const trimmed = String(message || '').trim();
  if (!trimmed) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const ai = new GoogleGenAI({ apiKey });
  const systemInstruction = buildSystemInstruction(buddyName, context);
  const tools = buildOdeeTools(Boolean(context.isMobile));

  try {
    let response;
    let usedSteps;

    if (interactionId) {
      try {
        usedSteps = [{ type: 'user_input', content: [{ type: 'text', text: trimmed }] }];
        response = await ai.interactions.create({
          model: MODEL_ID,
          previous_interaction_id: interactionId,
          system_instruction: systemInstruction,
          input: usedSteps,
          tools,
        });
      } catch {
        // Fall back seamlessly to local history if previous interaction expired
        usedSteps = buildStepsWithHistory(trimmed, history);
        response = await ai.interactions.create({
          model: MODEL_ID,
          system_instruction: systemInstruction,
          input: usedSteps,
          tools,
        });
      }
    } else {
      usedSteps = buildStepsWithHistory(trimmed, history);
      response = await ai.interactions.create({
        model: MODEL_ID,
        system_instruction: systemInstruction,
        input: usedSteps,
        tools,
      });
    }

    const actions = [];
    const functionResults = [];

    for (const step of response.steps || []) {
      if (step.type === 'function_call') {
        const args = step.arguments || {};
        actions.push({ name: step.name, args });

        const requiresAuth = ['add_task', 'complete_task', 'add_note', 'schedule_event'].includes(step.name);
        const toolResult =
          requiresAuth && !context.isAuthenticated
            ? 'User is not signed in yet. Tell them politely to sign in first.'
            : `Tool ${step.name} queued cleanly for client execution.`;

        functionResults.push({
          type: 'function_result',
          name: step.name,
          call_id: step.id,
          result: toolResult,
        });
      }
    }

    let reply = (response.output_text || '').trim();
    let finalInteractionId = response.id || null;

    if (functionResults.length > 0 && !reply) {
      try {
        const followup = await ai.interactions.create({
          model: MODEL_ID,
          system_instruction: systemInstruction,
          tools,
          input: [...usedSteps, ...(response.steps || []), ...functionResults],
        });
        reply = (followup.output_text || '').trim() || 'All set!';
        finalInteractionId = followup.id || finalInteractionId;
      } catch {
        reply = 'All set!';
      }
    }

    const mood = actions.length > 0 ? 'excited' : 'happy';
    return res.status(200).json({
      reply: reply || 'Done!',
      mood,
      actions,
      interactionId: finalInteractionId,
    });
  } catch (err) {
    console.error('Odee Gemini API error:', err);
    return res.status(502).json({
      fallback: true,
      error: err?.message || 'Gemini request failed',
    });
  }
}
